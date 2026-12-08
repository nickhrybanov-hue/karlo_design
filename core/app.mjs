/* Karlo Core — one copy of the workshop's own server. Many copies (cores) run in different places and keep the
   same data: when one dies, the site goes to the next, and a new empty core is born by downloading everything
   from any living one.

   How:
   - The JOURNAL is the truth. Every change is an event {id, at, node, type, data, nonce}; id = sha256 of the event,
     so an event cannot be changed on the way (a core checks the id of every event it receives).
     Each core also chains its own journal: hash = sha256(prev hash + id) — the history cannot be rewritten unnoticed.
   - The state (accounts, reports, stars) is built from the journal. Every event type is order-independent
     (create-if-missing, last-writer-wins per field, deletes as tombstones), so cores that were cut off from each
     other and wrote on their own still end up identical after they meet again.
   - Photos are BLOBS addressed by their sha256: a core asks its peers for the blobs it lacks and checks each one.
   - Cores pull events from each other (/core/pull) with a shared CORE_KEY. Sign-in tokens are signed with the
     shared TOKEN_KEY, so a student stays signed in when the site switches to another core.

   Platform-neutral: node.mjs runs it with SQLite + files (any server, a mini-PC in the workshop),
   worker.mjs runs it on Cloudflare (D1 + R2). The store gives: exec(sql), all(sql,...a), first(sql,...a), run(sql,...a);
   blobs give: has(h), get(h) → Uint8Array|null, put(h, bytes). */

export const VERSION = "1.0.0";
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, at INTEGER NOT NULL, node TEXT NOT NULL,
  type TEXT NOT NULL, data TEXT NOT NULL, nonce TEXT NOT NULL, prev TEXT NOT NULL, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS accounts(uid TEXT PRIMARY KEY, login TEXT, first TEXT DEFAULT '', last TEXT DEFAULT '', contact TEXT DEFAULT '',
  kind TEXT DEFAULT '', photo TEXT DEFAULT '', motto TEXT DEFAULT '', lang TEXT DEFAULT '', salt TEXT DEFAULT '', pw TEXT DEFAULT '',
  pw_at INTEGER DEFAULT 0, ts TEXT DEFAULT '{}', created INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS accounts_login ON accounts(login);
CREATE TABLE IF NOT EXISTS posts(id TEXT PRIMARY KEY, uid TEXT, img TEXT, title TEXT, text TEXT, day TEXT, at INTEGER, gone INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS posts_uid ON posts(uid);
CREATE TABLE IF NOT EXISTS stars(id TEXT PRIMARY KEY, uid TEXT, note TEXT, at INTEGER, gone INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS stars_uid ON stars(uid);
CREATE TABLE IF NOT EXISTS peers(url TEXT PRIMARY KEY, cursor INTEGER DEFAULT 0, seen INTEGER DEFAULT 0, err TEXT DEFAULT '');
`;

/* ---------- small tools ---------- */
const te = new TextEncoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
export const sha = async s => hex(await crypto.subtle.digest("SHA-256", typeof s === "string" ? te.encode(s) : s));
const rnd = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)));
const b64u = s => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => atob(s.replace(/-/g, "+").replace(/_/g, "/"));
async function hmac(key, msg){
  const k = await crypto.subtle.importKey("raw", te.encode(key), {name:"HMAC", hash:"SHA-256"}, false, ["sign"]);
  return b64u(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", k, te.encode(msg)))));
}
function same(a, b){ if(typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false; let d = 0; for(let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function pwHash(pw, salt){
  const k = await crypto.subtle.importKey("raw", te.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({name:"PBKDF2", hash:"SHA-256", salt:te.encode(salt), iterations:100000}, k, 256));
}
const str = (v, n) => String(v == null ? "" : v).trim().slice(0, n);

/* e-mail as is (lower case); a phone → digits with the country code (a leading 0 means Finland, 358) */
export function loginOf(contact){
  const c = String(contact || "").trim();
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return {login:c.toLowerCase(), kind:"email", contact:c.toLowerCase()};
  let d = c.replace(/[\s()\-.]/g, "");
  if(!/^(\+|00)?\d{6,16}$/.test(d)) return null;
  d = d.replace(/^\+/, "").replace(/^00/, "");
  if(/^0/.test(d)) d = "358" + d.slice(1);
  if(d.length < 8 || d.length > 15) return null;
  return {login:"tel:" + d, kind:"phone", contact:"+" + d};
}

/* a photo arrives as a data URL; only real JPEG/WebP files are kept */
function photoBytes(dataUrl, max){
  const m = /^data:image\/(jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if(!m) return null;
  const bin = atob(m[2]); if(bin.length > max) return null;
  const b = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const webp = bin.slice(0, 4) === "RIFF" && bin.slice(8, 12) === "WEBP";
  return (m[1] === "jpeg" ? jpeg : webp) ? {bytes:b, type:"image/" + m[1]} : null;
}
const imgType = b => b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : "image/webp";

/* ---------- the core ---------- */
export function makeCore({store, blobs, env, log = console.log}){
  const NODE = str(env.NODE_NAME || "core", 40);
  const CORE_KEY = env.CORE_KEY || "", TOKEN_KEY = env.TOKEN_KEY || "";
  const PEERS = String(env.PEERS || "").split(/[\s,]+/).filter(u => /^https?:\/\//.test(u)).map(u => u.replace(/\/+$/, ""));
  const ORIGINS = String(env.ALLOWED_ORIGINS || "").split(/[\s,]+/).filter(Boolean);
  const ADMINS = new Set(String(env.ADMINS || "").split(/[\s,]+/).filter(Boolean).map(c => (loginOf(c) || {}).login).filter(Boolean));
  const DAY = 864e5;
  let ready = null;

  async function init(){
    if(!ready) ready = (async () => {
      for(const q of SCHEMA.split(";").map(s => s.trim()).filter(Boolean)) await store.run(q);
      for(const u of PEERS) await store.run("INSERT OR IGNORE INTO peers(url) VALUES(?)", u);
    })();
    return ready;
  }

  /* ----- journal ----- */
  const eventId = e => sha(JSON.stringify([e.at, e.node, e.type, e.data, e.nonce]));
  let lock = Promise.resolve();               /* one append at a time, so the chain never forks */
  function append(e){ const r = lock.then(() => appendNow(e)); lock = r.catch(() => {}); return r; }
  async function appendNow(e){                  /* e has id already; returns true when it is new here */
    if(await store.first("SELECT 1 AS x FROM events WHERE id=?", e.id)) return false;
    const head = await store.first("SELECT hash FROM events ORDER BY seq DESC LIMIT 1");
    const prev = head ? head.hash : "genesis", hash = await sha(prev + e.id);
    const r = await store.run("INSERT OR IGNORE INTO events(id,at,node,type,data,nonce,prev,hash) VALUES(?,?,?,?,?,?,?,?)", e.id, e.at, e.node, e.type, e.data, e.nonce, prev, hash);
    if(r && r.changes === 0) return false;
    await apply(e.type, JSON.parse(e.data), e.at);
    return true;
  }
  async function emit(type, data){
    const e = {at:Date.now(), node:NODE, type, data:JSON.stringify(data), nonce:rnd(8)};
    e.id = await eventId(e);
    await append(e);
    return e;
  }
  async function apply(type, d, at){
    switch(type){
      case "acc.new":
        await store.run(`INSERT OR IGNORE INTO accounts(uid,ts) VALUES(?,'{}')`, d.uid);   /* a later edit may have come first */
        await store.run(`UPDATE accounts SET login=?, contact=?, kind=?, created=?,
            first=CASE WHEN json_extract(ts,'$.first') IS NULL THEN ? ELSE first END, last=CASE WHEN json_extract(ts,'$.last') IS NULL THEN ? ELSE last END,
            lang=CASE WHEN json_extract(ts,'$.lang') IS NULL THEN ? ELSE lang END,
            salt=CASE WHEN pw_at<=? THEN ? ELSE salt END, pw=CASE WHEN pw_at<=? THEN ? ELSE pw END, pw_at=MAX(pw_at,?)
          WHERE uid=? AND login IS NULL`, d.login, d.contact, d.kind, at, d.first, d.last, d.lang || "", at, d.salt, at, d.pw, at, d.uid); break;
      case "acc.set":{                          /* last writer wins, field by field */
        let row = await store.first("SELECT ts FROM accounts WHERE uid=?", d.uid);
        if(!row){ await store.run("INSERT OR IGNORE INTO accounts(uid,ts) VALUES(?,'{}')", d.uid); row = {ts:"{}"}; }
        const ts = JSON.parse(row.ts || "{}");
        for(const f of ["first", "last", "photo", "motto", "lang"]) if(f in d && at >= (ts[f] || 0)){
          ts[f] = at; await store.run(`UPDATE accounts SET ${f}=? WHERE uid=?`, String(d[f]), d.uid);
        }
        await store.run("UPDATE accounts SET ts=? WHERE uid=?", JSON.stringify(ts), d.uid); break;
      }
      case "acc.pw":
        await store.run("UPDATE accounts SET salt=?, pw=?, pw_at=? WHERE uid=? AND pw_at<=?", d.salt, d.pw, at, d.uid, at); break;
      case "post.new":
        await store.run(`INSERT INTO posts(id,uid,img,title,text,day,at) VALUES(?,?,?,?,?,?,?)
          ON CONFLICT(id) DO UPDATE SET uid=excluded.uid,img=excluded.img,title=excluded.title,text=excluded.text,day=excluded.day,at=excluded.at`,
          d.id, d.uid, d.img, d.title, d.text, d.day, at); break;
      case "post.del":
        await store.run("INSERT INTO posts(id,gone) VALUES(?,1) ON CONFLICT(id) DO UPDATE SET gone=1", d.id); break;
      case "star.new":
        await store.run(`INSERT INTO stars(id,uid,note,at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET uid=excluded.uid,note=excluded.note,at=excluded.at`, d.id, d.uid, d.note, at); break;
      case "star.del":
        await store.run("INSERT INTO stars(id,gone) VALUES(?,1) ON CONFLICT(id) DO UPDATE SET gone=1", d.id); break;
    }
  }
  /* the oldest account wins a login if two cores created the same one while cut off */
  const byLogin = login => store.first("SELECT * FROM accounts WHERE login=? ORDER BY created ASC, uid ASC LIMIT 1", login);

  /* ----- tokens ----- */
  async function token(uid){ const p = b64u(JSON.stringify({uid, exp:Date.now() + 30 * DAY})); return p + "." + await hmac(TOKEN_KEY, p); }
  async function who(req, url){
    const h = req.headers.get("authorization") || "", t = h.startsWith("Bearer ") ? h.slice(7) : (url.searchParams.get("t") || "");
    const [p, s] = t.split("."); if(!p || !s || !TOKEN_KEY) return null;
    if(!same(s, await hmac(TOKEN_KEY, p))) return null;
    let o; try{ o = JSON.parse(unb64u(p)); }catch(e){ return null; }
    if(!o || o.exp < Date.now()) return null;
    const a = await store.first("SELECT * FROM accounts WHERE uid=?", o.uid);
    if(!a || !a.login) return {notYet:true};      /* a real token, but this core has not received the account yet */
    return Object.assign(a, {admin:ADMINS.has(a.login)});
  }

  /* ----- best-effort brake for password guessing (per copy of the core) ----- */
  const tries = new Map();
  function slow(ip){
    const now = Date.now(), r = (tries.get(ip) || []).filter(t => now - t < 600000);
    r.push(now); tries.set(ip, r); if(tries.size > 5000) tries.clear();
    return r.length > 20;
  }

  /* ----- replication: pull what peers have and we do not ----- */
  /* the Google guardian (Apps Script) cannot read headers: it gets the key in the address (HTTPS only) */
  const viaQuery = u => /\/macros\/s\/[^/]+\/exec$/.test(u);      /* Apps Script web-app addresses end in /macros/s/<id>/exec */
  const peerUrl = (base, p) => base + p + (viaQuery(base) ? (p.includes("?") ? "&" : "?") + "k=" + encodeURIComponent(CORE_KEY) : "");
  async function syncOnce(){
    await init();
    const peers = await store.all("SELECT * FROM peers");
    const out = [];
    for(const p of peers){
      let got = 0;
      try{
        for(let round = 0; round < 50; round++){
          const r = await fetch(peerUrl(p.url, `/core/pull?after=${p.cursor}&limit=300`), {headers:{"x-core-key":CORE_KEY}, signal:AbortSignal.timeout(15000)});
          if(!r.ok) throw new Error("pull " + r.status);
          const j = await r.json();
          if(!Array.isArray(j.events)) throw new Error("pull " + (j.error || "bad answer"));
          for(const e of j.events){
            if(e.id !== await eventId(e)) throw new Error("bad event " + e.id);       /* changed on the way: stop */
            if(await append(e)) got++;
            p.cursor = e.seq;
          }
          await store.run("UPDATE peers SET cursor=?, seen=?, err='' WHERE url=?", p.cursor, Date.now(), p.url);
          if(j.events.length < 300) break;
        }
        await fetchBlobs(p.url);
        out.push({peer:p.url, got});
      }catch(err){
        await store.run("UPDATE peers SET err=? WHERE url=?", String(err.message || err).slice(0, 200), p.url);
        out.push({peer:p.url, err:String(err.message || err)});
      }
    }
    return out;
  }
  async function fetchBlobs(peer){
    const need = await store.all(`SELECT img AS h FROM posts WHERE gone=0 AND img<>'' UNION SELECT photo AS h FROM accounts WHERE photo<>''`);
    for(const {h} of need){
      if(!/^[0-9a-f]{64}$/.test(h) || await blobs.has(h)) continue;
      const r = await fetch(peerUrl(peer, `/core/blob/${h}`), {headers:{"x-core-key":CORE_KEY}, signal:AbortSignal.timeout(20000)}).catch(() => null);
      if(!r || !r.ok) continue;
      let b;
      if(/json/.test(r.headers.get("content-type") || "")){        /* the guardian answers with base64 text */
        const j = await r.json().catch(() => ({})); if(!j.b64) continue;
        const bin = atob(j.b64); b = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      }else b = new Uint8Array(await r.arrayBuffer());
      if(await sha(b) === h) await blobs.put(h, b);
    }
  }

  /* ----- HTTP ----- */
  function cors(req){
    const o = req.headers.get("origin") || "";
    const ok = ORIGINS.includes("*") || ORIGINS.includes(o) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
    return ok ? {"access-control-allow-origin":o, "access-control-allow-headers":"authorization,content-type", "access-control-allow-methods":"GET,POST,DELETE,OPTIONS", "vary":"origin"} : {};
  }
  const json = (req, o, status = 200) => new Response(JSON.stringify(o), {status, headers:Object.assign({"content-type":"application/json; charset=utf-8", "cache-control":"no-store"}, cors(req))});
  const fail = (req, code, status = 400) => json(req, {error:code}, status);
  async function body(req){
    const len = +(req.headers.get("content-length") || 0); if(len > 1500000) throw Object.assign(new Error("big"), {code:"too-big"});
    const t = await req.text(); if(t.length > 1500000) throw Object.assign(new Error("big"), {code:"too-big"});
    try{ return JSON.parse(t || "{}"); }catch(e){ throw Object.assign(new Error("json"), {code:"bad-json"}); }
  }
  const card = a => ({uid:a.uid, first:a.first, last:a.last, contact:a.contact, kind:a.kind, photo:a.photo, motto:a.motto, lang:a.lang, createdAt:a.created, admin:!!a.admin});
  const postOut = p => ({id:p.id, img:p.img, title:p.title, text:p.text, day:p.day, at:p.at});
  async function storeImg(dataUrl, max){
    const p = photoBytes(dataUrl, max); if(!p) return null;
    const h = await sha(p.bytes); if(!(await blobs.has(h))) await blobs.put(h, p.bytes); return h;
  }

  async function handle(req){
    await init();
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "") || "/", m = req.method;
    if(m === "OPTIONS") return new Response(null, {status:204, headers:cors(req)});
    try{
      /* ---- for the other cores ---- */
      if(path.startsWith("/core/")){
        if(path === "/core/health"){
          const head = await store.first("SELECT seq, hash FROM events ORDER BY seq DESC LIMIT 1") || {seq:0, hash:"genesis"};
          const n = await store.first("SELECT COUNT(*) AS c FROM accounts WHERE login IS NOT NULL");
          return json(req, {karlo:"core", version:VERSION, node:NODE, seq:head.seq, head:head.hash, accounts:n.c, time:Date.now()});
        }
        if(!CORE_KEY || !same(req.headers.get("x-core-key") || "", CORE_KEY)) return fail(req, "core-key", 403);
        if(path === "/core/pull"){
          const after = Math.max(0, +url.searchParams.get("after") || 0), lim = Math.min(500, Math.max(1, +url.searchParams.get("limit") || 300));
          return json(req, {node:NODE, events:await store.all("SELECT seq,id,at,node,type,data,nonce FROM events WHERE seq>? ORDER BY seq LIMIT ?", after, lim)});
        }
        const bm = /^\/core\/blob\/([0-9a-f]{64})$/.exec(path);
        if(bm){ const b = await blobs.get(bm[1]); return b ? new Response(b, {headers:{"content-type":imgType(b)}}) : fail(req, "no-blob", 404); }
        if(path === "/core/sync" && m === "POST") return json(req, {sync:await syncOnce()});
        /* the sleeping lizard (core/sleeper.mjs) wakes a new or emptied core: checked records + photos, in batches */
        if(path === "/core/import" && m === "POST"){
          const b = await body(req); let got = 0, pics = 0;
          for(const e of Array.isArray(b.events) ? b.events : []){
            const ev = {at:+e.at, node:String(e.node), type:String(e.type), data:String(e.data), nonce:String(e.nonce)};
            ev.id = await eventId(ev); if(ev.id !== e.id) return fail(req, "bad-event");
            if(await append(ev)) got++;
          }
          for(const [h, b64] of Object.entries(b.blobs || {})){
            if(!/^[0-9a-f]{64}$/.test(h) || await blobs.has(h)) continue;
            const bin = atob(String(b64)), u = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
            if(await sha(u) === h){ await blobs.put(h, u); pics++; }
          }
          return json(req, {ok:true, got, pics});
        }
        if(path === "/core/verify"){            /* walk the whole chain: every id and every link */
          let prev = "genesis", n = 0, after = 0;
          for(;;){
            const rows = await store.all("SELECT * FROM events WHERE seq>? ORDER BY seq LIMIT 500", after);
            for(const e of rows){
              if(e.prev !== prev || e.hash !== await sha(prev + e.id) || e.id !== await eventId(e)) return json(req, {ok:false, at:e.seq});
              prev = e.hash; after = e.seq; n++;
            }
            if(rows.length < 500) break;
          }
          return json(req, {ok:true, events:n, head:prev});
        }
        return fail(req, "not-found", 404);
      }

      /* ---- for the site ---- */
      const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || "ip";
      if(path === "/api/join" && m === "POST"){
        if(slow(ip)) return fail(req, "too-many", 429);
        const b = await body(req), l = loginOf(b.contact);
        if(!l) return fail(req, "contact");
        const first = str(b.first, 40), last = str(b.last, 40), pw = String(b.password || "");
        if(!first) return fail(req, "first");
        if(pw.length < 6 || pw.length > 200) return fail(req, "weak-password");
        if(b.consent !== true) return fail(req, "consent");
        if(await byLogin(l.login)) return fail(req, "exists", 409);
        const uid = rnd(12), salt = rnd(16);
        await emit("acc.new", {uid, login:l.login, first, last, contact:l.contact, kind:l.kind, lang:str(b.lang, 5), salt, pw:await pwHash(pw, salt)});
        const a = await store.first("SELECT * FROM accounts WHERE uid=?", uid); a.admin = ADMINS.has(a.login);
        return json(req, {token:await token(uid), me:card(a)});
      }
      if(path === "/api/login" && m === "POST"){
        if(slow(ip)) return fail(req, "too-many", 429);
        const b = await body(req), l = loginOf(b.contact);
        const a = l && await byLogin(l.login);
        if(!a || !a.pw || !same(a.pw, await pwHash(String(b.password || ""), a.salt))) return fail(req, "bad-login", 401);
        a.admin = ADMINS.has(a.login);
        return json(req, {token:await token(a.uid), me:card(a)});
      }
      const me0 = await who(req, url);
      if(me0 && me0.notYet) return fail(req, "not-yet", 503);   /* the site will ask another core */
      const me = me0;
      const im = /^\/api\/img\/([0-9a-f]{64})$/.exec(path);
      if(im){                                    /* photos: only to their owner and to the master */
        if(!me) return fail(req, "auth", 401);
        if(!me.admin && !(await store.first("SELECT 1 AS x FROM posts WHERE img=? AND uid=? UNION SELECT 1 FROM accounts WHERE photo=? AND uid=?", im[1], me.uid, im[1], me.uid))) return fail(req, "forbidden", 403);
        const b = await blobs.get(im[1]);
        return b ? new Response(b, {headers:Object.assign({"content-type":imgType(b), "cache-control":"private, max-age=31536000, immutable"}, cors(req))}) : fail(req, "no-blob", 404);
      }
      if(!me) return fail(req, "auth", 401);
      if(path === "/api/me" && m === "GET"){
        const [posts, stars] = await Promise.all([
          store.all("SELECT * FROM posts WHERE uid=? AND gone=0 ORDER BY at DESC", me.uid),
          store.all("SELECT id, note, at FROM stars WHERE uid=? AND gone=0 ORDER BY at", me.uid)]);
        return json(req, {me:card(me), posts:posts.map(postOut), stars});
      }
      if(path === "/api/me" && m === "POST"){
        const b = await body(req), d = {uid:me.uid};
        if("first" in b){ d.first = str(b.first, 40); if(!d.first) return fail(req, "first"); }
        if("last" in b) d.last = str(b.last, 40);
        if("motto" in b) d.motto = str(b.motto, 120);
        if("photo" in b){ const h = await storeImg(b.photo, 200000); if(!h) return fail(req, "photo"); d.photo = h; }
        await emit("acc.set", d);
        return json(req, {ok:true, photo:d.photo});
      }
      if(path === "/api/posts" && m === "POST"){
        const b = await body(req), h = await storeImg(b.img, 700000);
        if(!h) return fail(req, "photo");
        const n = await store.first("SELECT COUNT(*) AS c FROM posts WHERE uid=? AND gone=0", me.uid);
        if(n.c >= 500) return fail(req, "too-many-posts");
        const id = rnd(10), day = /^\d{4}-\d{2}-\d{2}$/.test(b.day || "") ? b.day : "";
        await emit("post.new", {id, uid:me.uid, img:h, title:str(b.title, 80), text:str(b.text, 600), day});
        return json(req, {id});
      }
      const pd = /^\/api\/posts\/([0-9a-f]{20})$/.exec(path);
      if(pd && m === "DELETE"){
        const p = await store.first("SELECT uid FROM posts WHERE id=? AND gone=0", pd[1]);
        if(!p || (p.uid !== me.uid && !me.admin)) return fail(req, "not-found", 404);
        await emit("post.del", {id:pd[1]}); return json(req, {ok:true});
      }

      /* ---- the master ---- */
      if(path.startsWith("/api/admin/")){
        if(!me.admin) return fail(req, "forbidden", 403);
        if(path === "/api/admin/students" && m === "GET"){
          const rows = await store.all(`SELECT a.*, (SELECT COUNT(*) FROM stars s WHERE s.uid=a.uid AND s.gone=0) AS nstars,
            (SELECT COUNT(*) FROM posts p WHERE p.uid=a.uid AND p.gone=0) AS nposts FROM accounts a WHERE a.login IS NOT NULL ORDER BY a.created DESC`);
          const stars = await store.all("SELECT id, uid, note, at FROM stars WHERE gone=0 ORDER BY at");
          return json(req, {students:rows.map(a => Object.assign(card(a), {posts:a.nposts, stars:stars.filter(s => s.uid === a.uid)}))});
        }
        if(path === "/api/admin/star" && m === "POST"){
          const b = await body(req);
          if(!(await store.first("SELECT 1 AS x FROM accounts WHERE uid=?", str(b.uid, 40)))) return fail(req, "not-found", 404);
          const id = rnd(10); await emit("star.new", {id, uid:str(b.uid, 40), note:str(b.note, 120)}); return json(req, {id});
        }
        const sd = /^\/api\/admin\/star\/([0-9a-f]{20})$/.exec(path);
        if(sd && m === "DELETE"){ await emit("star.del", {id:sd[1]}); return json(req, {ok:true}); }
        if(path === "/api/admin/password" && m === "POST"){   /* the master sets a new password for a student who forgot it */
          const b = await body(req), pw = String(b.password || "");
          if(pw.length < 6) return fail(req, "weak-password");
          if(!(await store.first("SELECT 1 AS x FROM accounts WHERE uid=?", str(b.uid, 40)))) return fail(req, "not-found", 404);
          const salt = rnd(16); await emit("acc.pw", {uid:str(b.uid, 40), salt, pw:await pwHash(pw, salt)}); return json(req, {ok:true});
        }
        if(path === "/api/admin/cores" && m === "GET"){
          const head = await store.first("SELECT seq, hash FROM events ORDER BY seq DESC LIMIT 1") || {seq:0, hash:"genesis"};
          return json(req, {node:NODE, seq:head.seq, head:head.hash, peers:await store.all("SELECT url, cursor, seen, err FROM peers")});
        }
      }
      return fail(req, "not-found", 404);
    }catch(err){
      if(err && err.code) return fail(req, err.code, 400);
      log("core error", err && err.stack || err);
      return fail(req, "server", 500);
    }
  }

  return {handle, syncOnce, init, node:NODE};
}
