/* Karlo_design — Cloud Functions: games, certificates, orders, account deletion.
   Everything that gives a discount is decided here, not in the browser:
   - startPlay: one play per account per game per 14 days, one per IP address (stored only as a hash), at most 2 active certificates;
   - beginGame / finishGame: the room of three; the places give certificates 50 / 30 / 20 %, valid 30 days, one order each;
   - placeOrder: checks the certificate, counts the total, sends the order to the Apps Script (files, owner's e-mail) and keeps it here;
   - deleteAccount: removes the person's data (orders stay, as bookkeeping law requires).
   E-mails go through the Apps Script (apps-script/Code.gs), protected by the shared secret APPS_SECRET. */
const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {defineSecret, defineString} = require("firebase-functions/params");
const {setGlobalOptions} = require("firebase-functions/v2");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();
const db = admin.firestore();
const {FieldValue, Timestamp} = require("firebase-admin/firestore");

setGlobalOptions({region: "europe-west1", maxInstances: 10});
const APPS_SECRET = defineSecret("APPS_SECRET");
const IP_SALT = defineSecret("IP_SALT");
const APPS_URL = defineString("APPS_URL", {default: ""});
const SITE = defineString("SITE_URL", {default: "https://nickhrybanov-hue.github.io/karlo_design/"});

const DAY = 864e5;
const LIMIT_DAYS = 14, CERT_DAYS = 30, MAX_ACTIVE = 2, NP = 3, IP_MAX = 1;
const PRIZE = [50, 30, 20];
/* the games: key → code in the certificate (KARLO-SNK-7Q4X) and the minimum points for a prize */
const GAMES = {
  snake: {code: "SNK", min: 5, minSec: 60}
};
const PRICE_KEYCHAIN = 2, WOOD_EXTRA = {walnut: 4};
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const need = (req) => { if(!req.auth) throw new HttpsError("unauthenticated", "sign-in"); return req.auth.uid; };
const s = (v, n) => String(v === undefined || v === null ? "" : v).trim().slice(0, n);
const rnd = (n) => Array.from(crypto.randomBytes(n), (b) => ALPH[b % 32]).join("");
const ipOf = (req) => {
  const h = req.rawRequest && req.rawRequest.headers || {};
  const xf = String(h["x-forwarded-for"] || "").split(",")[0].trim();
  return xf || (req.rawRequest && req.rawRequest.ip) || "";
};
const ipHash = (req) => crypto.createHash("sha256").update(IP_SALT.value() + "|" + ipOf(req)).digest("hex").slice(0, 32);
const ms = (t) => t && t.toMillis ? t.toMillis() : Number(t) || 0;
/* a play counts when it finished, or while it is running (for one hour) */
const counts = (p, now) => p.status === "done" ? now - ms(p.at) < LIMIT_DAYS * DAY : p.status === "pending" && now - ms(p.at) < 3600e3;

async function apps(body){
  const url = APPS_URL.value();
  if(!url) return {ok: false, error: "no APPS_URL"};
  const r = await fetch(url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"},
    body: JSON.stringify(Object.assign({secret: APPS_SECRET.value()}, body)), redirect: "follow"});
  try{ return await r.json(); }catch(e){ return {ok: false, error: "bad answer " + r.status}; }
}
async function profile(uid){
  const d = await db.doc("users/" + uid).get();
  if(!d.exists) throw new HttpsError("failed-precondition", "no-profile");
  return d.data();
}
async function activeCerts(uid, now){
  const q = await db.collection("certs").where("uid", "==", uid).where("status", "==", "active").get();
  return q.docs.filter((d) => ms(d.get("expiresAt")) > now).length;
}

/* ---------- can I play? (also used to show «next try in N days») ---------- */
async function limits(uid, game, ih, now){
  const mine = (await db.collection("plays").where("uid", "==", uid).get()).docs.map((d) => d.data())
    .filter((p) => p.game === game && counts(p, now));
  const ipn = ih ? (await db.collection("plays").where("ipHash", "==", ih).get()).docs.map((d) => d.data())
    .filter((p) => p.game === game && p.uid !== uid && counts(p, now)) : [];
  const next = (list) => list.reduce((m, p) => Math.max(m, ms(p.at) + (p.status === "done" ? LIMIT_DAYS * DAY : 3600e3)), 0);
  if(mine.length) return {ok: false, why: "account", nextAt: next(mine)};
  if(ipn.length >= IP_MAX) return {ok: false, why: "ip", nextAt: next(ipn)};
  if(await activeCerts(uid, now) >= MAX_ACTIVE) return {ok: false, why: "certs"};
  return {ok: true};
}
exports.canPlay = onCall({secrets: [IP_SALT]}, async (req) => {
  const uid = need(req), game = s(req.data && req.data.game, 20);
  if(!GAMES[game]) throw new HttpsError("invalid-argument", "game");
  return limits(uid, game, ipHash(req), Date.now());
});

/* ---------- a room of three ---------- */
exports.startPlay = onCall({secrets: [IP_SALT]}, async (req) => {
  const uid = need(req), d = req.data || {}, game = s(d.game, 20), room = s(d.room, 12).toUpperCase();
  if(!GAMES[game]) throw new HttpsError("invalid-argument", "game");
  if(!/^[A-Z0-9]{5,12}$/.test(room)) throw new HttpsError("invalid-argument", "room");
  const prof = await profile(uid), now = Date.now(), ih = ipHash(req);
  const ref = db.doc("rooms/" + room), pref = db.doc(`plays/${room}_${uid}`);
  const rs = await ref.get();
  const already = rs.exists && (rs.get("players") || []).some((p) => p.uid === uid);
  if(!already){ const l = await limits(uid, game, ih, now); if(!l.ok) return l; }
  return db.runTransaction(async (tx) => {
    const r = await tx.get(ref);
    const name = s(d.name || prof.name, 16) || "?";
    let players;
    if(!r.exists){
      players = [{uid, name}];
      tx.set(ref, {game, host: uid, players, status: "open", createdAt: Timestamp.now()});
    }else{
      const R = r.data();
      if(R.game !== game) throw new HttpsError("failed-precondition", "game");
      players = R.players || [];
      if(!players.some((p) => p.uid === uid)){
        if(R.status !== "open") return {ok: false, why: "started"};
        if(players.length >= NP) return {ok: false, why: "full"};
        players = players.concat({uid, name});
        tx.update(ref, {players});
      }
    }
    if(!already) tx.set(pref, {uid, game, room, at: Timestamp.now(), status: "pending", ipHash: ih, name});
    return {ok: true, room, host: r.exists ? r.get("host") : uid, players};
  });
});

/* the creator starts: the room closes, the clock for the minimum game time starts */
exports.beginGame = onCall(async (req) => {
  const uid = need(req), room = s(req.data && req.data.room, 12).toUpperCase(), ref = db.doc("rooms/" + room);
  return db.runTransaction(async (tx) => {
    const r = await tx.get(ref);
    if(!r.exists || r.get("host") !== uid) throw new HttpsError("permission-denied", "host");
    if((r.get("players") || []).length !== NP) throw new HttpsError("failed-precondition", "players");
    if(r.get("status") === "open") tx.update(ref, {status: "playing", startedAt: Timestamp.now()});
    return {ok: true};
  });
});

/* the creator reports the places; every player gets a certificate (if they scored enough and have room for it) */
exports.finishGame = onCall({secrets: [APPS_SECRET]}, async (req) => {
  const uid = need(req), d = req.data || {}, room = s(d.room, 12).toUpperCase(), ref = db.doc("rooms/" + room);
  const ranking = Array.isArray(d.ranking) ? d.ranking.slice(0, NP) : [];
  const out = await db.runTransaction(async (tx) => {
    const r = await tx.get(ref);
    if(!r.exists || r.get("host") !== uid) throw new HttpsError("permission-denied", "host");
    const R = r.data(), G = GAMES[R.game], now = Date.now();
    if(R.status === "done") return {done: R.result || []};
    if(R.status !== "playing") throw new HttpsError("failed-precondition", "not started");
    if(now - ms(R.startedAt) < G.minSec * 1000) throw new HttpsError("failed-precondition", "too short");
    const ids = R.players.map((p) => p.uid);
    const order = ranking.map((x) => s(x && x.uid, 64));
    if(order.length !== ids.length || new Set(order).size !== ids.length || order.some((x) => !ids.includes(x))) throw new HttpsError("invalid-argument", "ranking");
    /* reads first (a transaction needs them before the writes) */
    const profs = {}, act = {};
    for(const id of ids){ profs[id] = (await tx.get(db.doc("users/" + id))).data() || {}; }
    for(const id of ids){ act[id] = (await tx.get(db.collection("certs").where("uid", "==", id).where("status", "==", "active"))).docs.filter((c) => ms(c.get("expiresAt")) > now).length; }
    const result = [];
    order.forEach((id, k) => {
      const score = Math.max(0, Math.min(9999, Number(ranking[k].score) || 0));
      const pl = R.players.find((p) => p.uid === id), place = k + 1;
      const prize = score >= G.min && act[id] < MAX_ACTIVE ? PRIZE[k] : 0;
      let code = "";
      if(prize){
        code = `KARLO-${G.code}-${rnd(4)}`;
        tx.set(db.doc("certs/" + code), {code, uid: id, name: pl.name, email: profs[id].email || "", phone: profs[id].phone || "",
          game: R.game, place, pct: prize, room, createdAt: Timestamp.fromMillis(now), expiresAt: Timestamp.fromMillis(now + CERT_DAYS * DAY),
          status: "active", lang: profs[id].lang || "en"});
      }
      tx.set(db.doc(`plays/${room}_${id}`), {status: "done", place, score, cert: code, pct: prize, at: Timestamp.fromMillis(now)}, {merge: true});
      result.push({uid: id, name: pl.name, place, score, pct: prize, code, why: prize ? "" : score < G.min ? "min" : "certs"});
    });
    tx.update(ref, {status: "done", result: result.map((x) => ({uid: x.uid, name: x.name, place: x.place, score: x.score, pct: x.pct})), doneAt: Timestamp.now()});
    return {result, game: R.game, profs};
  });
  if(out.done) return {ok: true, result: out.done};
  /* the e-mails with the certificates: not a reason to fail the game */
  for(const x of out.result){
    const p = out.profs[x.uid] || {};
    if(!x.code || !p.email) continue;
    try{ await apps({kind: "cert", to: p.email, name: x.name, pct: x.pct, place: x.place, game: out.game, code: x.code,
      until: Date.now() + CERT_DAYS * DAY, lang: p.lang || "en", link: SITE.value() + "account.html#certs"}); }catch(e){ console.warn("cert mail", e); }
  }
  return {ok: true, result: out.result.map(({uid, name, place, score, pct, why}) => ({uid, name, place, score, pct, why}))};
});

/* ---------- an order from the cart or straight from a builder ---------- */
exports.placeOrder = onCall({secrets: [APPS_SECRET], memory: "512MiB", timeoutSeconds: 120}, async (req) => {
  const uid = need(req), d = req.data || {}, prof = await profile(uid);
  const items = Array.isArray(d.items) ? d.items.slice(0, 10) : [];
  if(!items.length) throw new HttpsError("invalid-argument", "items");
  const c = d.customer || {}, a = c.address || {};
  const customer = {name: s(c.name, 80), phone: s(c.phone, 40), email: prof.email || req.auth.token.email || "",
    address: {street: s(a.street, 120), zip: s(a.zip, 16), city: s(a.city, 60), country: s(a.country, 60)}};
  if(!customer.name || !customer.phone || !customer.address.street || !customer.address.zip || !customer.address.city || !customer.address.country)
    throw new HttpsError("invalid-argument", "customer");
  /* the price: keychains are counted here; a box is priced by the workshop */
  const lines = items.map((it) => {
    const kind = it.kind === "box" ? "box" : "keychain", qty = Math.max(1, Math.min(500, parseInt(it.qty, 10) || 1));
    const unit = kind === "keychain" ? PRICE_KEYCHAIN + (WOOD_EXTRA[it.wood] || 0) : null;
    return {kind, qty, unit, sum: unit === null ? null : unit * qty, desc: s(it.desc, 600), wood: s(it.wood, 20), title: s(it.title, 80)};
  });
  const known = lines.reduce((n, l) => n + (l.sum || 0), 0), hasBox = lines.some((l) => l.kind === "box");
  /* the certificate: checked and taken in one step */
  const code = s(d.cert, 20).toUpperCase();
  let pct = 0;
  if(code){
    pct = await db.runTransaction(async (tx) => {
      const ref = db.doc("certs/" + code), cs = await tx.get(ref);
      if(!cs.exists || cs.get("uid") !== uid) throw new HttpsError("not-found", "cert");
      if(cs.get("status") !== "active") throw new HttpsError("failed-precondition", "cert-used");
      if(ms(cs.get("expiresAt")) < Date.now()) throw new HttpsError("failed-precondition", "cert-expired");
      tx.update(ref, {status: "used", usedOrder: "…", usedAt: Timestamp.now()});
      return cs.get("pct");
    });
  }
  const discount = Math.round(known * pct) / 100, total = Math.round((known - discount) * 100) / 100;
  let res;
  try{
    res = await apps({kind: "order2", lang: s(d.lang, 5), customer, cert: code, pct, subtotal: known, discount, total, hasBox,
      items: items.map((it, i) => Object.assign({}, lines[i], {svg: s(it.svg, 4e6), png: s(it.png, 6e6), dxf: s(it.dxf, 6e6), instr: s(it.instr, 12e6),
        size_mm: s(it.size_mm, 40), font: s(it.font, 40), line1: s(it.line1, 40), line2: s(it.line2, 40), shape: s(it.shape, 40)}))});
  }catch(e){ res = {ok: false, error: String(e)}; }
  if(!res || !res.ok){
    if(code) await db.doc("certs/" + code).update({status: "active", usedOrder: FieldValue.delete(), usedAt: FieldValue.delete()});
    throw new HttpsError("unavailable", "order");
  }
  const num = s(res.order, 20);
  const status = hasBox || total === 0 ? "Новый" : "Ожидает оплаты";
  await db.doc("orders/" + num).set({num, uid, items: lines, cert: code, pct, subtotal: known, discount, total: hasBox ? null : total, knownTotal: total, hasBox,
    customer, status, createdAt: Timestamp.now()});
  if(code) await db.doc("certs/" + code).update({usedOrder: num});
  return {ok: true, order: num, total: hasBox ? null : total, discount, pct, status};
});

/* ---------- «Delete my account and data» ---------- */
exports.deleteAccount = onCall(async (req) => {
  const uid = need(req), batch = db.batch();
  await db.recursiveDelete(db.collection("users/" + uid + "/kids"));   /* students and their stars (subcollections are not deleted with the parent) */
  batch.delete(db.doc("users/" + uid));
  (await db.collection("plays").where("uid", "==", uid).get()).docs.forEach((d) => batch.update(d.ref, {uid: "deleted", name: FieldValue.delete()}));
  (await db.collection("certs").where("uid", "==", uid).get()).docs.forEach((d) => {
    if(d.get("status") === "used") batch.update(d.ref, {uid: "deleted", name: "—", email: FieldValue.delete(), phone: FieldValue.delete()});
    else batch.delete(d.ref);
  });
  await batch.commit();
  await admin.auth().deleteUser(uid).catch(() => {});
  return {ok: true};
});

/* ---------- Workshop studio: a parent removes a student — the profile and the stars are erased for good ---------- */
exports.deleteKid = onCall(async (req) => {
  const uid = need(req), kid = String((req.data && req.data.kid) || "");
  if(!/^[a-z0-9]{4,24}$/.test(kid)) throw new HttpsError("invalid-argument", "kid");
  await db.recursiveDelete(db.doc("users/" + uid + "/kids/" + kid));
  return {ok: true};
});

/* ---------- every night: IP hashes older than 15 days are removed (the privacy policy promises it) ---------- */
const {onSchedule} = require("firebase-functions/v2/scheduler");
exports.dropOldIp = onSchedule({schedule: "every day 03:17", timeZone: "Europe/Helsinki"}, async () => {
  const old = Timestamp.fromMillis(Date.now() - 15 * DAY);
  const q = await db.collection("plays").where("at", "<", old).get();
  let batch = db.batch(), n = 0;
  for(const d of q.docs){ if(d.get("ipHash")){ batch.update(d.ref, {ipHash: FieldValue.delete()}); if(++n % 400 === 0){ await batch.commit(); batch = db.batch(); } } }
  await batch.commit();
});
