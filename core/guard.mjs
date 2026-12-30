/* Karlo Core: the second check when the master signs in (owner, Dec 30 2026: «как минимум должно быть две проверки: пароль и проверочный код»).
   After the right password an account of ADMINS with the check switched on gets no token but a ticket (10 minutes); the token comes for a code:
     app   — Google Authenticator or any other (TOTP, RFC 6238: SHA-1, 6 digits, 30 s; one step of slack; a code works once)
     mail  — 6 digits by e-mail, 10 minutes. The core has no mail of its own: the workshop's mail script (MAIL_ENDPOINT, apps-script/Code.gs, kind «code»)
             gets only a random number and fetches the letter HERE (/api/mailbox/<number>, once, 2 minutes), so nobody else can make it send anything
     spare — ten one-time codes on paper
   Kept in the journal (event acc.tfa, accounts.ts «tfa»): the app's secret and the address encrypted with a key made from TOKEN_KEY, spare codes as HMAC.
   So a copy of the journal does not let anyone in. Short-lived things (tries, codes on the way, the list of entries) are in the table «guard», not in the journal.
   Every token of the master carries the number «e» of the moment the check was set; a new number = signed out everywhere.
   Locked out for good: the variable KARLO_TFA_OFF=yes in the deploy settings (only the owner of the hosting can set it) switches the check off. */
export const GUARD_SCHEMA = `
CREATE TABLE IF NOT EXISTS guard(k TEXT PRIMARY KEY, v TEXT DEFAULT '', n INTEGER DEFAULT 0, at INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS guard_log(at INTEGER, uid TEXT, what TEXT, country TEXT, device TEXT);
`;
const te = new TextEncoder(), td = new TextDecoder(), MIN = 60000, B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const digits = s => String(s || "").replace(/\D/g, ""), plain = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export function b32(bytes){ let o = "", v = 0, n = 0; for(const b of bytes){ v = v << 8 | b; n += 8; while(n >= 5){ n -= 5; o += B32[v >> n & 31]; v &= (1 << n) - 1; } } return n ? o + B32[v << 5 - n & 31] : o; }
function un32(s){ const o = []; let v = 0, n = 0; for(const c of s){ v = v << 5 | B32.indexOf(c); n += 5; if(n >= 8){ n -= 8; o.push(v >> n & 255); v &= (1 << n) - 1; } } return new Uint8Array(o); }
export async function totp(secret, step){
  const m = new DataView(new ArrayBuffer(8)); m.setUint32(0, Math.floor(step / 2 ** 32)); m.setUint32(4, step >>> 0);
  const k = await crypto.subtle.importKey("raw", un32(secret), {name:"HMAC", hash:"SHA-1"}, false, ["sign"]), h = new Uint8Array(await crypto.subtle.sign("HMAC", k, m.buffer)), i = h[19] & 15;
  return String((((h[i] & 127) << 24 | h[i + 1] << 16 | h[i + 2] << 8 | h[i + 3]) >>> 0) % 1e6).padStart(6, "0");
}
const mask = m => { const [a, d] = m.split("@"); return a.slice(0, a.length > 3 ? 2 : 1) + "•••@" + d; };
const MAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

export function makeGuard({store, env, hmac, same, rnd, emit, log}){
  const KEY = env.TOKEN_KEY || "", OFF = String(env.TFA_OFF || "").toLowerCase() === "yes";
  const mac = (kind, s) => hmac(KEY, "guard." + kind + "." + s);
  let box; const key = () => box || (box = null, crypto.subtle.digest("SHA-256", te.encode("guard.box." + KEY)).then(h => crypto.subtle.importKey("raw", h, "AES-GCM", false, ["encrypt", "decrypt"])));
  async function lock(s){ const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + "." + b64(await crypto.subtle.encrypt({name:"AES-GCM", iv}, await key(), te.encode(s))); }
  async function open(s){ const [iv, d] = String(s).split("."); return td.decode(await crypto.subtle.decrypt({name:"AES-GCM", iv:un64(iv)}, await key(), un64(d))); }
  const conf = a => { try{ return JSON.parse(a.ts || "{}").tfa || {}; }catch(e){ return {}; } };
  const isOn = a => !OFF && !!a.admin && !!(conf(a).app || conf(a).mail);
  const epoch = a => conf(a).e || 0;
  const ways = a => { const c = conf(a); return [c.app && "app", c.mail && "mail", (c.spare || []).length && "spare"].filter(Boolean); };
  const put = (k, v, n, at) => store.run("INSERT INTO guard(k,v,n,at) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, n=excluded.n, at=excluded.at", k, v, n, at);
  const take = (k, v) => store.first("DELETE FROM guard WHERE k=? AND v=? AND at>? RETURNING k", k, v, Date.now());
  const read = async k => { const r = await store.first("SELECT v, at FROM guard WHERE k=?", k); return r && r.at > Date.now() ? r.v : ""; };
  /* one step in the database, before the answer is looked at: many tries at the same moment are all counted */
  async function brake(k, max, span){ const now = Date.now(), r = await store.first("INSERT INTO guard(k,n,at) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN at<? THEN 1 ELSE n+1 END, at=CASE WHEN at<? THEN excluded.at ELSE at END RETURNING n", k, now + span, now, now); return r.n > max; }
  async function note(a, what, from){ await store.run("INSERT INTO guard_log(at,uid,what,country,device) VALUES(?,?,?,?,?)", Date.now(), a.uid, what, from.country || "", from.device || "");
    await store.run("DELETE FROM guard_log WHERE at<?", Date.now() - 90 * 864e5); await store.run("DELETE FROM guard WHERE at<?", Date.now() - 864e5); }
  const save = (a, c) => { const t = JSON.parse(a.ts || "{}"); t.tfa = c; a.ts = JSON.stringify(t); return emit("acc.tfa", {uid:a.uid, tfa:c}); };

  async function appOk(uid, secret, code){
    const c = digits(code), now = Math.floor(Date.now() / 30000); if(c.length !== 6) return false;
    for(const s of [now, now - 1, now + 1]) if(same(await totp(secret, s), c))
      return !!(await store.first("INSERT INTO guard(k,n,at) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, at=excluded.at WHERE excluded.n>guard.n RETURNING n", "step:" + uid, s, Date.now() + 864e5));
    return false;
  }
  async function good(a, way, code){
    const c = conf(a);
    if(way === "app" && c.app) return appOk(a.uid, await open(c.app), code);
    if(way === "mail" && c.mail) return digits(code).length === 6 && !!(await take("mail:" + a.uid, await mac("mail", a.uid + digits(code))));
    if(way === "spare"){ const h = await mac("spare", a.uid + plain(code)); if(!(c.spare || []).includes(h)) return false;
      if(!(await store.first("INSERT INTO guard(k,at) VALUES(?,?) ON CONFLICT(k) DO NOTHING RETURNING k", "used:" + h, Date.now() + 864e5))) return false;
      await save(a, Object.assign({}, c, {spare:c.spare.filter(x => x !== h)})); return true; }
    return false;
  }
  async function send(a, to, k, lang){
    if(!env.MAIL_ENDPOINT) return "mail-off";
    if(await brake("sent:" + a.uid, 5, 60 * MIN)) return "too-many";
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0"), id = rnd(24), till = Date.now() + 10 * MIN;
    await put(k, await mac("mail", a.uid + code), 0, till);
    await put("box:" + id, await lock(JSON.stringify({to, code, lang:lang || a.lang || "ru"})), 0, Date.now() + 2 * MIN);
    try{ const r = await fetch(env.MAIL_ENDPOINT, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"}, body:JSON.stringify({kind:"code", id, website:""}), signal:AbortSignal.timeout(25000)}), j = await r.json();
      if(j && j.ok && j.mailed) return ""; }catch(e){ log("guard mail", e && e.name); }
    await store.run("DELETE FROM guard WHERE k IN (?,?)", k, "box:" + id); return "mail-off";   /* an old copy of the script, or no answer */
  }
  async function newSpare(a){ const L = Array.from({length:10}, () => b32(crypto.getRandomValues(new Uint8Array(7))).slice(0, 10)); return {show:L.map(x => x.slice(0, 5) + "-" + x.slice(5)), keep:await Promise.all(L.map(x => mac("spare", a.uid + x)))}; }

  return {
    isOn, epoch, conf,
    /* what the site gets instead of a token after the right password */
    async ticket(a){ const p = btoa(JSON.stringify({u:a.uid, x:Date.now() + 10 * MIN, w:String(a.pw_at || 0), r:rnd(8)})).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); const c = conf(a);
      return {need:"code", ticket:p + "." + await mac("ticket", p), ways:ways(a), mail:c.mail ? mask(await open(c.mail)) : ""}; },
    async account(ticket){ const [p, s] = String(ticket || "").split("."); if(!p || !s || !same(s, await mac("ticket", p))) return null;
      let o; try{ o = JSON.parse(atob(p.replace(/-/g, "+").replace(/_/g, "/"))); }catch(e){ return null; } if(o.x < Date.now()) return null;
      const a = await store.first("SELECT * FROM accounts WHERE uid=?", o.u); return a && String(a.pw_at || 0) === o.w ? a : null; },
    async check(a, way, code, from){ if(await brake("try:" + a.uid, 10, 15 * MIN)) return "too-many";
      if(!(await good(a, way, code))){ await note(a, "bad", from); return "code"; } await store.run("DELETE FROM guard WHERE k=?", "try:" + a.uid); await note(a, way, from); return ""; },
    async mail(a, lang){ const c = conf(a); return c.mail ? send(a, await open(c.mail), "mail:" + a.uid, lang) : "mail-off"; },
    async letter(id){ const r = await store.first("DELETE FROM guard WHERE k=? AND at>? RETURNING v", "box:" + id, Date.now()); return r ? JSON.parse(await open(r.v)) : null; },
    note,
    async state(a, fresh){ const c = conf(a); return {on:isOn(a), off:OFF, app:!!c.app, mail:c.mail ? mask(await open(c.mail)) : "", spare:(c.spare || []).length, fresh, own:a.kind === "email" ? a.contact : "",
      log:await store.all("SELECT at, what, country, device FROM guard_log WHERE uid=? ORDER BY at DESC LIMIT 20", a.uid)}; },
    /* changes of the check itself: only shortly after a password or a code (fresh) → {error} or {epoch: a new number → a new token} */
    async act(a, b, from){
      const c = conf(a), was = !!(c.app || c.mail), out = {}, now = Date.now();
      const set = async (n, what, bump) => { if(!was && (n.app || n.mail)){ const s = await newSpare(a); n.spare = s.keep; out.spare = s.show; bump = true; } if(!n.app && !n.mail){ n = {}; bump = true; }
        n.e = bump ? now : c.e || now; await save(a, n); await note(a, what, from); out.renew = true; return out; };
      if(b.a === "app"){ const s = b32(crypto.getRandomValues(new Uint8Array(20))); await put("app:" + a.uid, await lock(s), 0, now + 20 * MIN);
        return {secret:s, uri:"otpauth://totp/" + encodeURIComponent("Karlo_design:" + (a.contact || "master")) + "?secret=" + s + "&issuer=Karlo_design&algorithm=SHA1&digits=6&period=30"}; }
      if(b.a === "app-ok" || b.a === "mail-ok"){ if(await brake("try:" + a.uid, 10, 15 * MIN)) return {error:"too-many", status:429}; }
      if(b.a === "app-ok"){ const v = await read("app:" + a.uid); if(!v) return {error:"old"}; const s = await open(v);
        await store.run("DELETE FROM guard WHERE k=?", "step:" + a.uid);
        if(!(await appOk(a.uid, s, b.code))) return {error:"code"}; await store.run("DELETE FROM guard WHERE k IN (?,?)", "app:" + a.uid, "try:" + a.uid);
        return set(Object.assign({}, c, {app:await lock(s)}), "set-app"); }
      if(b.a === "mail"){ const to = String(b.to || "").trim().toLowerCase(); if(!MAIL.test(to) || to.length > 120) return {error:"address"};
        const e = await send(a, to, "mnew:" + a.uid, b.lang); if(e) return {error:e}; await put("maddr:" + a.uid, await lock(to), 0, now + 10 * MIN); return {sent:mask(to)}; }
      if(b.a === "mail-ok"){ const v = await read("maddr:" + a.uid); if(!v) return {error:"old"};
        if(digits(b.code).length !== 6 || !(await take("mnew:" + a.uid, await mac("mail", a.uid + digits(b.code))))) return {error:"code"}; await store.run("DELETE FROM guard WHERE k IN (?,?)", "maddr:" + a.uid, "try:" + a.uid);
        return set(Object.assign({}, c, {mail:v}), "set-mail"); }
      if(b.a === "app-off"){ const n = Object.assign({}, c); delete n.app; return set(n, "off-app"); }
      if(b.a === "mail-off"){ const n = Object.assign({}, c); delete n.mail; return set(n, "off-mail"); }
      if(b.a === "spare" && was){ const s = await newSpare(a); out.spare = s.show; return set(Object.assign({}, c, {spare:s.keep}), "spare"); }
      if(b.a === "out" && was) return set(Object.assign({}, c), "out", true);
      return {error:"a"};
    }
  };
}
