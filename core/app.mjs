import {makeHelper} from "./helper.mjs";
import {makeBackup} from "./backup.mjs";
import {makeStats, STAT_SCHEMA} from "./stats.mjs";
import {makeScout, SCOUT_SCHEMA} from "./scout.mjs";
import {makePublisher} from "./publisher.mjs";
import {makeGuard, GUARD_SCHEMA} from "./guard.mjs";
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

export const VERSION = "1.1.0";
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
CREATE TABLE IF NOT EXISTS works(uid TEXT NOT NULL, id TEXT NOT NULL, f TEXT DEFAULT '{}', ts TEXT DEFAULT '{}', status TEXT DEFAULT '',
  thumb TEXT DEFAULT '', photo TEXT DEFAULT '', created INTEGER DEFAULT 0, at INTEGER DEFAULT 0, gone INTEGER DEFAULT 0, PRIMARY KEY(uid, id));
CREATE INDEX IF NOT EXISTS works_thumb ON works(thumb);
CREATE INDEX IF NOT EXISTS works_photo ON works(photo);
CREATE TABLE IF NOT EXISTS orders(k TEXT PRIMARY KEY, f TEXT DEFAULT '{}', ts TEXT DEFAULT '{}', at INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS site(k TEXT PRIMARY KEY, v TEXT DEFAULT 'null', at INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS site_img(h TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS peers(url TEXT PRIMARY KEY, cursor INTEGER DEFAULT 0, seen INTEGER DEFAULT 0, err TEXT DEFAULT '');
${STAT_SCHEMA}${SCOUT_SCHEMA}${GUARD_SCHEMA}`;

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

/* the keys of the site's settings: «price», «text:index:hero_t:ru», «order:index», «img:about:hero» … */
export const siteKey = k => typeof k === "string" && /^[a-z0-9][a-z0-9_.:\-]{0,95}$/i.test(k) ? k : "";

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

/* ---------- cabinet works ---------- */
export const WORK_FIELDS = ["name", "kind", "design", "specs", "sheets", "status", "created", "notified", "paid", "cost", "done", "thumb", "photo", "payRef", "payDemo", "hidden"];
const WORK_STATUS = ["parent", "task", "done"];
/* one finished work = one star, with an id every core computes the same way (so retries and replication never give two) */
export const workStarId = async (uid, id) => (await sha("work:" + uid + ":" + id)).slice(0, 20);
const cmp = v => JSON.stringify(v === undefined ? null : v);
const wins = (at, v, tOld, vOld) => tOld === undefined || at > tOld || (at === tOld && cmp(v) > cmp(vOld));
const LANGS4 = ["en", "fi", "ru", "uk"];
/* a text: a string, or {en,fi,ru,uk}; returns undefined when it is neither */
function text4(v, n){
  if(typeof v === "string" || typeof v === "number") return str(v, n);
  if(v && typeof v === "object" && !Array.isArray(v)){ const o = {}; for(const l of LANGS4) if(l in v) o[l] = str(v[l], n); return o; }
  return undefined;
}
const when = v => v === true ? Date.now() : Math.max(0, Math.min(Date.now() + 864e5, Math.round(+v) || 0));
/* from which level a student may take a piece (owner, Dec 25 2026): the setting level:<kind> of «Карло админ», else NEED, else 1.
   LEVEL_STARS and NEED = levels / need of assets/js/kd-student-config.js: keep them the same (also in core.gs) */
const LEVEL_STARS = [7, 9, 11, 13, 15], NEED = {tank:5, park:3};
export const levelOf = n => { let l = 1; for(const s of LEVEL_STARS.slice(0, -1)){ if(n < s) break; n -= s; l++; } return l; };
/* what a work is: its own word and the word inside its design, so that one cannot hide the other */
export const kindsOf = w => { const d = (w && w.design) || {}; return [...new Set([w && w.kind, d.go === "box" ? "box" : d.kind].filter(Boolean).map(k => k === "chest" ? "box" : String(k)))]; };
export const needOf = (k, set) => { const n = Math.round(+(set == null ? (Object.hasOwn(NEED, k) ? NEED[k] : 1) : set)) || 1; return Math.max(1, Math.min(LEVEL_STARS.length, n)); };
/* one piece at a time, one a week (owner, Dec 30 2026: «если в его работах висит изделие и оно не законченное, нет фотографии, то он не может следующее добавить»,
   «один раз в неделю, не чаще»). works = the student's other works; → "unfinished" | "week" | "". A deleted work does not count, one taken off the cabinet (hidden) does.
   The site counts whole days (kd-week.js: 7), the core lets a few hours pass, so that nobody is refused at the same class a week later. The same in core.gs */
const WEEK = 6 * 864e5;
export const tooSoon = (works, now) => works.some(w => (w.status || "parent") !== "done") ? "unfinished" : works.some(w => now - (+w.created || 0) < WEEK) ? "week" : "";
/* checks and clamps the fields of a work sent by the site (pictures are handled by the caller) */
export function cleanWork(b){
  const f = {}, bad = k => Object.assign(new Error("work"), {code:"work-" + k});
  if("name" in b){ f.name = text4(b.name, 80); if(f.name === undefined) throw bad("name"); }
  if("kind" in b) f.kind = str(b.kind, 40).replace(/[^\w.-]/g, "");
  if("design" in b){
    const v = b.design == null ? {} : b.design;
    if(typeof v !== "object" || Array.isArray(v) || JSON.stringify(v).length > 20480) throw bad("design");
    f.design = v;
  }
  if("specs" in b){
    if(!Array.isArray(b.specs) || b.specs.length > 40) throw bad("specs");
    f.specs = b.specs.map(r => { if(!Array.isArray(r)) throw bad("specs"); const l = text4(r[0], 120), v = text4(r[1], 120); if(l === undefined || v === undefined) throw bad("specs"); return [l, v]; });
  }
  if("sheets" in b) f.sheets = Math.max(0, Math.min(50, Math.round(+b.sheets) || 0));
  if("status" in b){ if(!WORK_STATUS.includes(b.status)) throw bad("status"); f.status = b.status; }
  for(const k of ["created", "notified", "paid", "done"]) if(k in b) f[k] = when(b[k]);
  if("cost" in b){
    const v = b.cost;
    if(v == null || v === "") f.cost = null;
    else if(typeof v === "number") f.cost = Math.max(0, Math.min(1e6, Math.round(v * 100) / 100));
    else if(typeof v === "object" && !Array.isArray(v) && JSON.stringify(v).length <= 2048) f.cost = v;
    else throw bad("cost");
  }
  if("payRef" in b) f.payRef = str(b.payRef, 80);
  if("payDemo" in b) f.payDemo = !!b.payDemo;
  if("hidden" in b) f.hidden = !!b.hidden;                    /* taken off the student's cabinet; the star and the master's order stay */
  return f;
}
/* the master's workshop orders (master.html «Заказы мастерской»): the plywood thickness measured for all works ("_all") or for one
   work ("uid/id"), notes on the cutting sheet, own part names, the assembly guide re-ordered / re-worded. Last writer wins, field by field. */
export const ORDER_FIELDS = ["ply", "kerf", "peg", "sheet", "note", "names", "steps", "state"];
const ORDER_STATE = ["new", "ready", "sent"];
export const orderKey = k => { k = String(k || ""); return k === "_all" || /^[\w-]{1,40}\/[\w-]{1,80}$/.test(k) ? k : ""; };
export function cleanOrder(b){
  const f = {}, bad = k => Object.assign(new Error("order"), {code:"order-" + k});
  if(!b || typeof b !== "object" || Array.isArray(b) || JSON.stringify(b).length > 40960) throw bad("size");
  if("ply" in b){ const v = b.ply; if(v == null || v === "") f.ply = null; else { const n = Math.round(+v * 100) / 100; if(!(n >= 1 && n <= 8)) throw bad("ply"); f.ply = n; } }
  if("kerf" in b){ const v = b.kerf; if(v == null || v === "") f.kerf = null; else { const n = Math.round(+v * 100) / 100; if(!(n >= .05 && n <= .4)) throw bad("kerf"); f.kerf = n; } }   /* what the laser beam takes, mm (for "_all") */
  if("peg" in b){ const v = b.peg; if(v == null || v === "") f.peg = null; else { const d = Math.round(+v.d * 100) / 100, z = Math.round(+(v.z || 2.2) * 100) / 100; if(!["star", "round"].includes(v.f) || !(d >= 1 && d <= 2.2) || !(z >= 1.8 && z <= 2.3)) throw bad("peg"); f.peg = {f:v.f, d, z}; } }   /* the hole for a toothpick: shape, width, the thickest toothpick, mm */
  if("sheet" in b){ const v = b.sheet; if(v == null || v === "") f.sheet = null; else { if(!Array.isArray(v) || v.length !== 2 || !v.every(n => +n >= 100 && +n <= 3000)) throw bad("sheet"); f.sheet = v.map(n => Math.round(+n)); } }   /* the plywood sheet, mm: [across, up] */
  if("note" in b) f.note = str(b.note, 2000);
  if("names" in b){
    const v = b.names || {}; if(typeof v !== "object" || Array.isArray(v) || Object.keys(v).length > 400) throw bad("names");
    f.names = {}; for(const k in v) if(/^\d{1,3}$/.test(k) && str(v[k], 60)) f.names[k] = str(v[k], 60);
  }
  if("steps" in b){
    const v = b.steps; if(v != null && !Array.isArray(v) || (v || []).length > 120) throw bad("steps");
    f.steps = v == null ? null : v.map(s => { const i = Math.round(+(s && s.i)); if(!(i >= 0 && i < 1000)) throw bad("steps"); const o = {i}; if(s.tx != null) o.tx = str(s.tx, 800); if(s.title != null) o.title = str(s.title, 120); return o; });
  }
  if("state" in b){ if(!ORDER_STATE.includes(b.state)) throw bad("state"); f.state = b.state; }
  return f;
}
const DEF = {name:"", kind:"", design:{}, specs:[], sheets:0, status:"parent", created:0, notified:0, paid:0, cost:null, done:0, thumb:"", photo:"", payRef:"", payDemo:false, hidden:false};
const workOut = w => Object.assign({id:w.id}, DEF, JSON.parse(w.f || "{}"), {updated:w.at || 0});
const workSum = w => { const o = workOut(w); return {id:o.id, name:o.name, kind:o.kind, status:o.status, sheets:o.sheets, created:o.created, done:o.done, thumb:o.thumb, photo:o.photo}; };

const FRONT = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Karlo_design — server of karloworld.com</title><meta name="description" content="Sign-in and student cabinets of karloworld.com, a woodworking studio in Tampere, Finland."><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c0b0a;color:#f5f1e9;font:17px/1.6 system-ui,sans-serif}main{max-width:460px;padding:24px}a{color:#d9a441}</style></head><body><main><h1>Karlo_design</h1><p>This is the server of <a href="https://karloworld.com/">karloworld.com</a>: sign-in and student cabinets of our woodworking studio in Tampere, Finland. There is nothing to open or download here.</p><p>Keskustori 4, 33100 Tampere · <a href="tel:+358415778406">+358 41 577 8406</a></p></main></body></html>`;

/* ---------- the core ---------- */
export function makeCore({store, blobs, copy, env, log = console.log}){
  const NODE = str(env.NODE_NAME || "core", 40);
  const CORE_KEY = env.CORE_KEY || "", TOKEN_KEY = env.TOKEN_KEY || "";
  const PEERS = String(env.PEERS || "").split(/[\s,]+/).filter(u => /^https?:\/\//.test(u)).map(u => u.replace(/\/+$/, ""));
  const ORIGINS = String(env.ALLOWED_ORIGINS || "").split(/[\s,]+/).filter(Boolean);
  const ADMINS = new Set(String(env.ADMINS || "").split(/[\s,]+/).filter(Boolean).map(c => (loginOf(c) || {}).login).filter(Boolean));
  const DAY = 864e5;
  const helper = makeHelper({store, env});   /* the master's helpers in «Карло админ» (core/helper.mjs) */
  /* the start of «My workshop» (owner, Dec 15 2026): accounts made from WAIT_FROM on may sign in and look at their cabinet,
     but change nothing until LAUNCH (the master and the older accounts are not held). Gift: a star for every account made
     through the QR code of the printed banner (src «banner») before the launch day ends. */
  const LAUNCH = Date.parse(env.LAUNCH || "2027-02-15T00:00:00+02:00"), WAIT_FROM = Date.parse(env.WAIT_FROM || "2026-12-15T00:00:00+02:00");
  /* the master may let one student in before the launch (event acc.open, kept in the account's ts as «early») */
  const early = a => { try{ return !!JSON.parse(a.ts || "{}").early; }catch(e){ return false; } };
  /* child or adult and the child's age (event acc.who, asked at the registration); what the master switched off for one student (event acc.rule, kept in ts): nopay = no payment, nopc = no parental control */
  const rules = a => { try{ const t = JSON.parse(a.ts || "{}"); return Object.assign({}, t.nopay ? {nopay:1} : {}, t.nopc ? {nopc:1} : {}, t.who === "adult" ? {adult:1} : {}, t.age ? {age:t.age} : {}); }catch(e){ return {}; } };
  const held = a => !!a && !a.admin && (+a.created || 0) >= WAIT_FROM && Date.now() < LAUNCH, waiting = a => held(a) && !early(a);
  let ready = false;

  /* NEVER keep a promise of one request for the others (Cloudflare Workers): when the phone drops that request, its promise never
     ends and every later request of this worker hangs or falls with 500 (the owner could not sign in, Dec 24 2026).
     So: only a plain «done» flag is shared; every request that finds it unset does the work itself. A ready database is one quick question. */
  async function init(){
    if(ready) return;
    const mark = await sha(SCHEMA + PEERS.join(" "));
    const was = await store.first("SELECT v FROM core_ready WHERE k='schema'").catch(() => null);
    if(!was || was.v !== mark){
      for(const q of SCHEMA.split(";").map(s => s.trim()).filter(Boolean)) await store.run(q);
      for(const u of PEERS) await store.run("INSERT OR IGNORE INTO peers(url) VALUES(?)", u);
      await store.run("CREATE TABLE IF NOT EXISTS core_ready(k TEXT PRIMARY KEY, v TEXT)");
      await store.run("INSERT OR REPLACE INTO core_ready(k,v) VALUES('schema',?)", mark);
    }
    ready = true;
  }

  /* ----- journal ----- */
  const eventId = e => sha(JSON.stringify([e.at, e.node, e.type, e.data, e.nonce]));
  /* The chain never forks: a record goes in only while the last record is still the one it was chained to (the database itself
     checks it in one step); somebody was quicker → take the new end and try again. No queue shared between requests (see init). */
  async function append(e){                     /* e has id already; returns true when it is new here */
    for(let i = 0; i < 40; i++){
      if(await store.first("SELECT 1 AS x FROM events WHERE id=?", e.id)) return false;
      const head = await store.first("SELECT hash FROM events ORDER BY seq DESC LIMIT 1");
      const prev = head ? head.hash : "genesis", hash = await sha(prev + e.id);
      const r = await store.run(`INSERT OR IGNORE INTO events(id,at,node,type,data,nonce,prev,hash) SELECT ?,?,?,?,?,?,?,?
        WHERE COALESCE((SELECT hash FROM events ORDER BY seq DESC LIMIT 1),'genesis')=?`, e.id, e.at, e.node, e.type, e.data, e.nonce, prev, hash, prev);
      if(r.changes){ await apply(e.type, JSON.parse(e.data), e.at); return true; }
      await new Promise(ok => setTimeout(ok, 5 + Math.random() * 30 * Math.min(i + 1, 6)));
    }
    throw new Error("journal is busy");
  }
  async function emit(type, data){
    const e = {at:Date.now(), node:NODE, type, data:JSON.stringify(data), nonce:rnd(8)};
    e.id = await eventId(e);
    await append(e);
    return e;
  }
  const stats = makeStats({store, env, sha, rnd, emit, NODE});   /* visits of the site (core/stats.mjs) */
  const scout = makeScout({store, env, emit, stats});   /* the trend scout (core/scout.mjs) */
  const publisher = makePublisher({store, emit, storeImg, rnd});   /* the photo agent (core/publisher.mjs) */
  async function apply(type, d, at){
    switch(type){
      case "stat.day": await stats.apply(d); break;
      case "scout.report": case "scout.used": await scout.apply(type, d); break;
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
      case "acc.open":{                         /* let in before the launch: last writer wins */
        await store.run("INSERT OR IGNORE INTO accounts(uid,ts) VALUES(?,'{}')", d.uid);
        const t = JSON.parse((await store.first("SELECT ts FROM accounts WHERE uid=?", d.uid)).ts || "{}"); if(at >= (t.earlyAt || 0)){ t.early = d.on ? 1 : 0; t.earlyAt = at; await store.run("UPDATE accounts SET ts=? WHERE uid=?", JSON.stringify(t), d.uid); } break;
      }
      case "acc.who":{
        await store.run("INSERT OR IGNORE INTO accounts(uid,ts) VALUES(?,'{}')", d.uid);
        const t = JSON.parse((await store.first("SELECT ts FROM accounts WHERE uid=?", d.uid)).ts || "{}"); if(at >= (t.whoAt || 0)){ t.who = d.who === "adult" ? "adult" : "child"; t.age = +d.age || 0; t.whoAt = at; await store.run("UPDATE accounts SET ts=? WHERE uid=?", JSON.stringify(t), d.uid); } break;
      }
      case "acc.rule":{
        if(d.k !== "nopay" && d.k !== "nopc") break; await store.run("INSERT OR IGNORE INTO accounts(uid,ts) VALUES(?,'{}')", d.uid);
        const t = JSON.parse((await store.first("SELECT ts FROM accounts WHERE uid=?", d.uid)).ts || "{}"); if(at >= (t[d.k + "At"] || 0)){ t[d.k] = d.on ? 1 : 0; t[d.k + "At"] = at; await store.run("UPDATE accounts SET ts=? WHERE uid=?", JSON.stringify(t), d.uid); } break;
      }
      case "acc.tfa":{   /* the second check of the master's sign-in (core/guard.mjs) */
        await store.run("INSERT OR IGNORE INTO accounts(uid,ts) VALUES(?,'{}')", d.uid);
        const t = JSON.parse((await store.first("SELECT ts FROM accounts WHERE uid=?", d.uid)).ts || "{}"); if(at >= (t.tfaAt || 0)){ t.tfa = d.tfa || {}; t.tfaAt = at; await store.run("UPDATE accounts SET ts=? WHERE uid=?", JSON.stringify(t), d.uid); } break;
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
        await store.run(`INSERT INTO stars(id,uid,note,at) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET uid=excluded.uid,note=excluded.note,
          at=CASE WHEN stars.at IS NULL OR excluded.at<stars.at THEN excluded.at ELSE stars.at END`, d.id, d.uid, d.note, at); break;
      case "star.del":
        await store.run("INSERT INTO stars(id,gone) VALUES(?,1) ON CONFLICT(id) DO UPDATE SET gone=1", d.id); break;
      case "work.set":{                         /* a cabinet work: last writer wins, field by field (ties: the bigger value) */
        if(!d.uid || !d.id || !d.f || typeof d.f !== "object") break;
        await store.run("INSERT OR IGNORE INTO works(uid,id) VALUES(?,?)", d.uid, d.id);
        const row = await store.first("SELECT f, ts, at FROM works WHERE uid=? AND id=?", d.uid, d.id);
        const f = JSON.parse(row.f || "{}"), ts = JSON.parse(row.ts || "{}");
        let ch = false;
        for(const k of WORK_FIELDS) if(k in d.f && wins(at, d.f[k], ts[k], f[k])){ f[k] = d.f[k]; ts[k] = at; ch = true; }
        if(ch) await store.run("UPDATE works SET f=?, ts=?, status=?, thumb=?, photo=?, created=?, at=? WHERE uid=? AND id=?", JSON.stringify(f), JSON.stringify(ts),
          String(f.status || ""), String(f.thumb || ""), String(f.photo || ""), +f.created || 0, Math.max(+row.at || 0, at), d.uid, d.id);
        break;
      }
      case "ord.set":{                          /* a workshop order of the master: last writer wins, field by field */
        if(!d.k || !d.f || typeof d.f !== "object") break;
        await store.run("INSERT OR IGNORE INTO orders(k) VALUES(?)", d.k);
        const row = await store.first("SELECT f, ts, at FROM orders WHERE k=?", d.k);
        const f = JSON.parse(row.f || "{}"), ts = JSON.parse(row.ts || "{}");
        let ch = false;
        for(const k of ORDER_FIELDS) if(k in d.f && wins(at, d.f[k], ts[k], f[k])){ f[k] = d.f[k]; ts[k] = at; ch = true; }
        if(ch) await store.run("UPDATE orders SET f=?, ts=?, at=? WHERE k=?", JSON.stringify(f), JSON.stringify(ts), Math.max(+row.at || 0, at), d.k);
        break;
      }
      case "site.set":{                         /* a setting of the site («Карло админ»): last writer wins (ties: the bigger value) */
        if(!siteKey(d.k)) break;
        const v = JSON.stringify(d.v === undefined ? null : d.v), row = await store.first("SELECT v, at FROM site WHERE k=?", d.k);
        if(!row || at > row.at || (at === row.at && v > row.v)){
          await store.run("INSERT INTO site(k,v,at) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, at=excluded.at", d.k, v, at);
          for(const h of v.match(/[0-9a-f]{64}/g) || []) await store.run("INSERT OR IGNORE INTO site_img(h) VALUES(?)", h);
        }
        break;
      }
      case "work.del":                          /* a tombstone; the work's own star goes with it */
        await store.run("INSERT INTO works(uid,id,gone) VALUES(?,?,1) ON CONFLICT(uid,id) DO UPDATE SET gone=1", d.uid, d.id);
        await store.run("INSERT INTO stars(id,gone) VALUES(?,1) ON CONFLICT(id) DO UPDATE SET gone=1", await workStarId(d.uid, d.id)); break;
    }
  }
  /* the oldest account wins a login if two cores created the same one while cut off */
  const byLogin = login => store.first("SELECT * FROM accounts WHERE login=? ORDER BY created ASC, uid ASC LIMIT 1", login);

  /* ----- tokens ----- */
  const guard = makeGuard({store, env, hmac, same, rnd, emit:(type, data) => emit(type, data), log});
  /* a: the master's account → «e» (the number of the second check) and «f» (just proved who he is); with the check on it lasts 7 days */
  async function token(uid, a){ const on = a && guard.isOn(a), p = b64u(JSON.stringify(Object.assign({uid, exp:Date.now() + (on ? 7 : 30) * DAY}, a && a.admin ? {f:Date.now()} : {}, on ? {e:guard.epoch(a)} : {}))); return p + "." + await hmac(TOKEN_KEY, p); }
  async function who(req, url){
    const h = req.headers.get("authorization") || "", t = h.startsWith("Bearer ") ? h.slice(7) : (url.searchParams.get("t") || "");
    const [p, s] = t.split("."); if(!p || !s || !TOKEN_KEY) return null;
    if(!same(s, await hmac(TOKEN_KEY, p))) return null;
    let o; try{ o = JSON.parse(unb64u(p)); }catch(e){ return null; }
    if(!o || o.exp < Date.now()) return null;
    const a = await store.first("SELECT * FROM accounts WHERE uid=?", o.uid);
    if(!a || !a.login) return {notYet:true};      /* a real token, but this core has not received the account yet */
    Object.assign(a, {admin:ADMINS.has(a.login), fresh:Date.now() - (o.f || 0) < 15 * 60000});
    return guard.isOn(a) && o.e !== guard.epoch(a) ? null : a;      /* the master's old token, from before the second check */
  }

  /* ----- best-effort brake for password guessing (per copy of the core) ----- */
  const tries = new Map();
  function slow(ip){
    const now = Date.now(), r = (tries.get(ip) || []).filter(t => now - t < 600000);
    r.push(now); tries.set(ip, r); if(tries.size > 5000) tries.clear();
    return r.length > 20;
  }

  const slowHere = uid => slow("prove:" + uid);
  /* for the list «who came in»: the country and the kind of device, never the address */
  const from = req => { const u = req.headers.get("user-agent") || ""; return {country:str((req.cf && req.cf.country) || req.headers.get("cf-ipcountry") || "", 4),
    device:(/iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac OS/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "?") + " · " + (/Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Firefox\//.test(u) ? "Firefox" : /Chrome\/|CriOS/.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "?")}; };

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
        if(got) await workStars();
        out.push({peer:p.url, got});
      }catch(err){
        await store.run("UPDATE peers SET err=? WHERE url=?", String(err.message || err).slice(0, 200), p.url);
        out.push({peer:p.url, err:String(err.message || err)});
      }
    }
    return out;
  }
  /* every photo the workshop uses now */
  async function used(){
    const list = await store.all(`SELECT img AS h FROM posts WHERE gone=0 AND img<>'' UNION SELECT photo AS h FROM accounts WHERE photo<>''
      UNION SELECT thumb AS h FROM works WHERE gone=0 AND thumb<>'' UNION SELECT photo AS h FROM works WHERE gone=0 AND photo<>'' UNION SELECT h FROM site_img`);
    return list.map(r => r.h).filter(h => /^[0-9a-f]{64}$/.test(h));
  }
  const backup = makeBackup({store, blobs, copy, sha, rnd, append, eventId, used, log});   /* copies: core/backup.mjs */
  async function fetchBlobs(peer){
    for(const h of await used()){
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

  /* ----- a finished work (done + photo) gives its star; the id is the same on every core, so it is given once ----- */
  async function workStar(uid, id){
    const w = await store.first("SELECT status, photo, gone FROM works WHERE uid=? AND id=?", uid, id);
    if(!w || w.gone || w.status !== "done" || !w.photo) return false;
    const sid = await workStarId(uid, id);
    if(await store.first("SELECT 1 AS x FROM stars WHERE id=?", sid)) return false;   /* given already, or taken away by the master */
    await emit("star.new", {id:sid, uid, note:"work:" + id}); return true;
  }
  /* after replication: a work may have become finished from two halves written on two cores */
  async function workStars(){
    for(const w of await store.all("SELECT uid, id FROM works WHERE gone=0 AND status='done' AND photo<>''")) await workStar(w.uid, w.id);
  }

  /* ----- HTTP ----- */
  function cors(req){
    const o = req.headers.get("origin") || "";
    const ok = ORIGINS.includes("*") || ORIGINS.includes(o) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
    return ok ? {"access-control-allow-origin":o, "access-control-allow-headers":"authorization,content-type", "access-control-allow-methods":"GET,POST,PUT,DELETE,OPTIONS", "vary":"origin"} : {};
  }
  /* what office filters and browsers look for: only https, no guessing of types */
  const SAFE = {"strict-transport-security":"max-age=31536000", "x-content-type-options":"nosniff", "referrer-policy":"no-referrer"};
  const json = (req, o, status = 200) => new Response(JSON.stringify(o), {status, headers:Object.assign({"content-type":"application/json; charset=utf-8", "cache-control":"no-store"}, SAFE, cors(req))});
  const fail = (req, code, status = 400) => json(req, {error:code}, status);
  async function body(req){
    const len = +(req.headers.get("content-length") || 0); if(len > 1500000) throw Object.assign(new Error("big"), {code:"too-big"});
    const t = await req.text(); if(t.length > 1500000) throw Object.assign(new Error("big"), {code:"too-big"});
    try{ return JSON.parse(t || "{}"); }catch(e){ throw Object.assign(new Error("json"), {code:"bad-json"}); }
  }
  const card = a => Object.assign({uid:a.uid, first:a.first, last:a.last, contact:a.contact, kind:a.kind, photo:a.photo, motto:a.motto, lang:a.lang, createdAt:a.created, admin:!!a.admin},
    waiting(a) ? {wait:LAUNCH} : {}, rules(a));
  const postOut = p => ({id:p.id, img:p.img, title:p.title, text:p.text, day:p.day, at:p.at});
  const owns = (uid, h) => store.first(`SELECT 1 AS x FROM posts WHERE img=? AND uid=? UNION SELECT 1 FROM accounts WHERE photo=? AND uid=?
    UNION SELECT 1 FROM works WHERE thumb=? AND uid=? UNION SELECT 1 FROM works WHERE photo=? AND uid=?`, h, uid, h, uid, h, uid, h, uid);
  const worksOf = uid => store.all("SELECT * FROM works WHERE uid=? AND gone=0 ORDER BY created DESC, at DESC, id", uid);
  async function storeImg(dataUrl, max){
    const p = photoBytes(dataUrl, max); if(!p) return null;
    const h = await sha(p.bytes); if(!(await blobs.has(h))) await blobs.put(h, p.bytes); return h;
  }

  async function readBackup(req, path, url){
    const r = await backup.read(path, url.searchParams);
    if(!r) return fail(req, "not-found", 404);
    return r instanceof Uint8Array ? new Response(r, {headers:Object.assign({"content-type":imgType(r), "cache-control":"no-store"}, cors(req))}) : json(req, r);
  }
  async function handle(req){
    await init();
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "") || "/", m = req.method;
    /* a person or an office filter opens the bare address: say whose server it is */
    if(path === "/" && (m === "GET" || m === "HEAD")) return new Response(FRONT, {headers:Object.assign({"content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=3600", "content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"}, SAFE)});
    if(m === "OPTIONS") return new Response(null, {status:204, headers:cors(req)});
    try{
      /* ---- for the other cores ---- */
      if(path.startsWith("/core/")){
        if(path === "/core/health"){
          const head = await store.first("SELECT seq, hash FROM events ORDER BY seq DESC LIMIT 1") || {seq:0, hash:"genesis"};
          const n = await store.first("SELECT COUNT(*) AS c FROM accounts WHERE login IS NOT NULL");
          return json(req, {karlo:"core", version:VERSION, node:NODE, seq:head.seq, head:head.hash, accounts:n.c, copy:await backup.health().catch(e => ({err:"copy database: " + str(e.message, 80)})), scout:await scout.health().catch(() => null), time:Date.now()});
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
      const bk = req.headers.get("x-backup-key");   /* the owner's Google script: may only read a copy and say «done» */
      if(bk && path.startsWith("/api/backup/")){
        if(!(await backup.keyOk(bk))) return fail(req, "backup-key", 403);
        if(path === "/api/backup/done" && m === "POST") return json(req, await backup.done("google", await body(req)));
        return m === "GET" ? readBackup(req, path, url) : fail(req, "not-found", 404);
      }
      if(path === "/api/join" && m === "POST"){
        if(slow(ip)) return fail(req, "too-many", 429);
        const b = await body(req), l = loginOf(b.contact);
        if(!l) return fail(req, "contact");
        const first = str(b.first, 40), last = str(b.last, 40), pw = String(b.password || "");
        if(!first) return fail(req, "first");
        if(pw.length < 6 || pw.length > 200) return fail(req, "weak-password");
        if(b.consent !== true) return fail(req, "consent");
        const who = b.who === "adult" || b.who === "child" ? b.who : "", age = Math.round(+b.age) || 0;
        if(who === "child" && !(age >= 3 && age <= 17)) return fail(req, "age");
        if(await byLogin(l.login)) return fail(req, "exists", 409);
        const uid = rnd(12), salt = rnd(16);
        await emit("acc.new", {uid, login:l.login, first, last, contact:l.contact, kind:l.kind, lang:str(b.lang, 5), salt, pw:await pwHash(pw, salt)});
        if(who) await emit("acc.who", {uid, who, age:who === "child" ? age : 0});
        if(who === "adult") await emit("acc.rule", {uid, k:"nopc", on:1});   /* an adult answers for themselves */
        if(b.src === "banner" && Date.now() < LAUNCH + DAY)                  /* the banner's gift: one star, given once */
          await emit("star.new", {id:(await sha("gift:banner:" + uid)).slice(0, 20), uid, note:"gift:banner"});
        const a = await store.first("SELECT * FROM accounts WHERE uid=?", uid); a.admin = ADMINS.has(a.login);
        return json(req, {token:await token(uid), me:card(a)});
      }
      if(path === "/api/login" && m === "POST"){
        if(slow(ip)) return fail(req, "too-many", 429);
        const b = await body(req), l = loginOf(b.contact);
        const a = l && await byLogin(l.login);
        /* the same work for an unknown login: the answer time does not tell who has an account */
        const h = await pwHash(String(b.password || ""), (a && a.salt) || "nobody");
        if(!a || !a.pw || !same(a.pw, h)) return fail(req, "bad-login", 401);
        a.admin = ADMINS.has(a.login);
        if(guard.isOn(a)) return json(req, await guard.ticket(a));      /* the password is right: now the code */
        if(a.admin) await guard.note(a, "pw", from(req));
        return json(req, {token:await token(a.uid, a), me:card(a)});
      }
      if((path === "/api/login/code" || path === "/api/login/mail") && m === "POST"){
        if(slow(ip)) return fail(req, "too-many", 429);
        const b = await body(req), a = await guard.account(b.ticket); if(!a) return fail(req, "ticket", 401);
        a.admin = ADMINS.has(a.login); if(!guard.isOn(a)) return fail(req, "ticket", 401);
        const e = path === "/api/login/mail" ? await guard.mail(a, str(b.lang, 5)) : await guard.check(a, str(b.way, 8), str(b.code, 40), from(req));
        if(e) return fail(req, e, e === "too-many" ? 429 : 400);
        return json(req, path === "/api/login/mail" ? {ok:true} : {token:await token(a.uid, a), me:card(a)});
      }
      /* the mail script fetches the letter with a code: a random number, once, two minutes (core/guard.mjs) */
      const mb = /^\/api\/mailbox\/([0-9a-f]{48})$/.exec(path);
      if(mb && m === "GET"){ const l = await guard.letter(mb[1]); return l ? json(req, l) : fail(req, "not-found", 404); }
      /* public feed of students' works on «My workshop»: random works with a drawn thumbnail (made by the site from the
         design) — never photos (they may show children), never names or accounts */
      if(path === "/api/feed" && m === "GET"){
        const rows = await store.all("SELECT f, status FROM works WHERE gone=0 AND thumb<>'' ORDER BY RANDOM() LIMIT 30");
        return json(req, {works:rows.map(w => { const o = JSON.parse(w.f || "{}"); return {name:o.name || "", kind:o.kind || "", done:w.status === "done", pic:o.thumb}; })});
      }
      const fi = /^\/api\/feed\/img\/([0-9a-f]{64})$/.exec(path);
      if(fi && m === "GET"){
        if(!(await store.first("SELECT 1 AS x FROM works WHERE gone=0 AND thumb=?", fi[1]))) return fail(req, "not-found", 404);
        const b = await blobs.get(fi[1]);
        return b ? new Response(b, {headers:Object.assign({"content-type":imgType(b), "cache-control":"public, max-age=86400"}, cors(req))}) : fail(req, "no-blob", 404);
      }
      /* a page was opened (site.js): counted without cookies or names; only from our own pages, never the master himself */
      if(path === "/api/hit" && m === "POST"){
        const none = () => new Response(null, {status:204, headers:cors(req)}); if(!cors(req)["access-control-allow-origin"]) return none();
        const b = await body(req), w = req.headers.get("authorization") ? await who(req, url) : null; if(!(w && w.admin)) await stats.hit({ip, ua:req.headers.get("user-agent") || "", country:(req.cf && req.cf.country) || req.headers.get("cf-ipcountry") || "", b});
        return none();
      }
      /* the site's own settings («Карло админ»): public, every page reads them; photos only when a setting uses them */
      if(path === "/api/site" && m === "GET"){
        const site = {}; let last = 0;
        for(const r of await store.all("SELECT k, v, at FROM site WHERE k NOT LIKE 'cat.%' AND k NOT LIKE 'catd.%'")){ const v = JSON.parse(r.v); if(v !== null) site[r.k] = v; last = Math.max(last, r.at); }
        return json(req, {site, at:last, hot:await scout.hot().catch(() => [])});
      }
      if(path === "/api/catalog" && m === "GET") return json(req, await publisher.catalog());   /* pieces published by the photo agent */
      const sim = /^\/api\/site\/img\/([0-9a-f]{64})$/.exec(path);
      if(sim && m === "GET"){
        if(!(await store.first("SELECT 1 AS x FROM site_img WHERE h=?", sim[1]))) return fail(req, "not-found", 404);
        const b = await blobs.get(sim[1]);
        return b ? new Response(b, {headers:Object.assign({"content-type":imgType(b), "cache-control":"public, max-age=31536000, immutable"}, cors(req))}) : fail(req, "no-blob", 404);
      }
      const me0 = await who(req, url);
      if(me0 && me0.notYet) return fail(req, "not-yet", 503);   /* the site will ask another core */
      const me = me0;
      const im = /^\/api\/img\/([0-9a-f]{64})$/.exec(path);
      if(im){                                    /* photos: only to their owner and to the master */
        if(!me) return fail(req, "auth", 401);
        if(!me.admin && !(await owns(me.uid, im[1]))) return fail(req, "forbidden", 403);
        const b = await blobs.get(im[1]);
        return b ? new Response(b, {headers:Object.assign({"content-type":imgType(b), "cache-control":"private, max-age=31536000, immutable"}, cors(req))}) : fail(req, "no-blob", 404);
      }
      if(!me) return fail(req, "auth", 401);
      /* before the launch a new student only looks: every change is refused here, not only hidden on the site */
      if(waiting(me) && m !== "GET" && !path.startsWith("/api/admin/")) return fail(req, "not-started", 403);
      if(path === "/api/me" && m === "GET"){
        const [posts, stars, works] = await Promise.all([
          store.all("SELECT * FROM posts WHERE uid=? AND gone=0 ORDER BY at DESC", me.uid),
          store.all("SELECT id, note, at FROM stars WHERE uid=? AND gone=0 ORDER BY at", me.uid), worksOf(me.uid)]);
        return json(req, {me:card(me), posts:posts.map(postOut), stars, works:works.map(workOut)});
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
      /* ---- cabinet works: the id is chosen by the site ---- */
      const wm = /^\/api\/works\/([a-z0-9]{4,32})$/.exec(path);
      if(wm && m === "PUT"){
        const b = await body(req), id = wm[1], f = cleanWork(b);
        const cur = await store.first("SELECT * FROM works WHERE uid=? AND id=?", me.uid, id);
        if(cur && cur.gone) return fail(req, "gone", 410);                        /* a deleted id is not used again */
        if(!cur || !cur.f || cur.f === "{}"){
          const n = await store.first("SELECT COUNT(*) AS c FROM works WHERE uid=? AND gone=0", me.uid);
          if(n.c >= 500) return fail(req, "too-many-works");
        }
        const old = cur ? JSON.parse(cur.f || "{}") : {};
        if(!me.admin){                                                              /* a new piece, or a work turned into another piece */
          const was = kindsOf(old), fresh = kindsOf(Object.assign({}, old, f)).filter(k => !was.includes(k)).slice(0, 2);
          let top = 1;
          for(const k of fresh){ const s = await store.first("SELECT v FROM site WHERE k=?", "level:" + k); top = Math.max(top, needOf(k, s ? JSON.parse(s.v) : null)); }
          if(top > 1 && levelOf((await store.first("SELECT COUNT(*) AS c FROM stars WHERE uid=? AND gone=0", me.uid)).c) < top) return fail(req, "level", 403);
        }
        if(!me.admin && env.WORK_RULE !== "off" && (f.status || old.status || "parent") !== "done" && (!old.status || old.status === "done")){   /* a work is begun */
          const no = tooSoon((await store.all("SELECT id, f FROM works WHERE uid=? AND gone=0", me.uid)).filter(w => w.id !== id && w.f && w.f !== "{}").map(w => JSON.parse(w.f)), Date.now());
          if(no) return fail(req, no, 403);
        }
        for(const [k, max] of [["thumb", 60000], ["photo", 700000]]) if(k in b){
          const v = b[k];
          if(v == null || v === "") f[k] = "";
          else if(/^[0-9a-f]{64}$/.test(v)){                                       /* sent back unchanged */
            if(v !== old[k] && !(await owns(me.uid, v) && await blobs.has(v))) return fail(req, "work-" + k);
            f[k] = v;
          }else{ const h = await storeImg(v, max); if(!h) return fail(req, "work-" + k); f[k] = h; }
        }
        if(!cur && !("created" in f)) f.created = Date.now();
        if(f.status === "done" && !f.done && !old.done) f.done = Date.now();
        const R = rules(me); if(R.nopay && R.nopc && (f.status || old.status || "parent") === "parent") Object.assign(f, {status:"task", paid:Date.now(), payRef:"free", cost:0, payDemo:false});   /* nobody to ask: a task at once */
        for(const k of Object.keys(f)) if(cmp(f[k]) === cmp(old[k])) delete f[k];   /* the journal keeps only what changed */
        if(Object.keys(f).length) await emit("work.set", {uid:me.uid, id, f});
        await workStar(me.uid, id);
        return json(req, {work:workOut(await store.first("SELECT * FROM works WHERE uid=? AND id=?", me.uid, id))});
      }
      if(wm && m === "DELETE"){
        const cur = await store.first("SELECT gone FROM works WHERE uid=? AND id=?", me.uid, wm[1]);
        if(!cur || cur.gone) return fail(req, "not-found", 404);
        await emit("work.del", {uid:me.uid, id:wm[1]}); return json(req, {ok:true});
      }

      /* ---- the master ---- */
      if(path.startsWith("/api/backup/")){          /* the master takes a copy (the Google script comes in earlier, with its key) */
        if(!me.admin) return fail(req, "forbidden", 403);
        if(path === "/api/backup/done" && m === "POST") return json(req, await backup.done("file", await body(req)));
        return m === "GET" ? readBackup(req, path, url) : fail(req, "not-found", 404);
      }
      if(path.startsWith("/api/admin/")){
        if(!me.admin) return fail(req, "forbidden", 403);
        if(path === "/api/admin/guard"){
          if(m === "GET") return json(req, await guard.state(me, me.fresh));
          const b = await body(req);
          if(b.a === "prove"){      /* «it is me»: the password while there is no second check, a code when there is */
            if(await slowHere(me.uid)) return fail(req, "too-many", 429);
            if(guard.isOn(me)){ const e = await guard.check(me, str(b.way, 8), str(b.code, 40), from(req)); if(e) return fail(req, e, e === "too-many" ? 429 : 400); }
            else if(!same(me.pw, await pwHash(String(b.password || ""), me.salt))) return fail(req, "password");
            return json(req, {token:await token(me.uid, me)});
          }
          if(b.a === "send"){ const e = await guard.mail(me, "ru"); return e ? fail(req, e, e === "too-many" ? 429 : 400) : json(req, {ok:true}); }
          if(!me.fresh) return fail(req, "prove", 403);
          if(b.a === "fresh") return json(req, {ok:true});
          if(b.a === "pw"){ const pw = String(b.password || ""); if(pw.length < 10 || pw.length > 200) return fail(req, "weak-password");
            const salt = rnd(16); await emit("acc.pw", {uid:me.uid, salt, pw:await pwHash(pw, salt)}); await guard.note(me, "set-pw", from(req)); return json(req, {ok:true}); }
          const r = await guard.act(me, b, from(req)); if(r.error) return fail(req, r.error, r.status || 400);
          if(r.renew){ r.token = await token(me.uid, me); delete r.renew; } return json(req, r);
        }
        if(path === "/api/admin/visits" && m === "GET") return json(req, await stats.read(+url.searchParams.get("days") || 30));
        if(path === "/api/admin/photo") { if(m === "GET") return json(req, await publisher.read()); const r = await publisher.act(await body(req)); return r.error ? fail(req, r.error, r.status || 400) : json(req, r); }
        if(path === "/api/admin/scout") { if(m === "GET") return json(req, await scout.read(url.searchParams.get("w") || "")); const r = await scout.act(await body(req)); return r.error ? fail(req, r.error, r.status || 400) : json(req, r); }
        if(path === "/api/admin/backup" && m === "GET") return json(req, await backup.state());
        if(path === "/api/admin/backup/key" && m === "POST") return json(req, await backup.newKey());
        if(path === "/api/admin/backup/restore" && m === "POST"){ const r = await backup.restore(await body(req)); return r.error ? fail(req, r.error) : json(req, r); }
        if(path === "/api/admin/helper"){            /* {who, text, facts} → the helper's reply; GET ?who= → chat + tasks */
          if(m === "GET") return json(req, await helper.list(url.searchParams.get("who")));
          const r = await helper.chat(await body(req)); return r.error ? fail(req, r.error, r.status || 400) : json(req, r);
        }
        if(path === "/api/admin/helper/task" && m === "POST"){ const r = await helper.task(await body(req)); return r.error ? fail(req, r.error) : json(req, r); }
        if(path === "/api/admin/helper/forget" && m === "POST"){ const b = await body(req); return json(req, await helper.forget(b.who)); }
        if(path === "/api/admin/students" && m === "GET"){
          const rows = await store.all(`SELECT a.*, (SELECT COUNT(*) FROM stars s WHERE s.uid=a.uid AND s.gone=0) AS nstars,
            (SELECT COUNT(*) FROM posts p WHERE p.uid=a.uid AND p.gone=0) AS nposts FROM accounts a WHERE a.login IS NOT NULL ORDER BY a.created DESC`);
          const stars = await store.all("SELECT id, uid, note, at FROM stars WHERE gone=0 ORDER BY at");
          const works = await store.all("SELECT * FROM works WHERE gone=0 ORDER BY created DESC, at DESC, id");
          return json(req, {students:rows.map(a => Object.assign(card(a), held(a) && early(a) ? {early:1} : {}, {posts:a.nposts,
            stars:stars.filter(s => s.uid === a.uid).map(s => ({id:s.id, note:s.note, at:s.at})),
            works:works.filter(w => w.uid === a.uid).map(workSum)}))});
        }
        if(path === "/api/admin/stars" && m === "POST"){   /* the master sets the total: adds «мастер» stars or takes the newest master stars away */
          const b = await body(req), uid = str(b.uid, 40), count = Math.round(+b.count);
          if(!Number.isFinite(count) || count < 0 || count > 1000) return fail(req, "count");
          if(!(await store.first("SELECT 1 AS x FROM accounts WHERE uid=? AND login IS NOT NULL", uid))) return fail(req, "not-found", 404);
          const have = await store.all("SELECT id, note, at FROM stars WHERE uid=? AND gone=0 ORDER BY at DESC, id DESC", uid);
          if(count > have.length) for(let i = have.length; i < count; i++) await emit("star.new", {id:rnd(10), uid, note:"мастер"});
          else if(count < have.length){
            const master = have.filter(s => !/^work:/.test(s.note || "")), work = have.filter(s => /^work:/.test(s.note || ""));
            for(const s of master.concat(work).slice(0, have.length - count)) await emit("star.del", {id:s.id});
          }
          return json(req, {stars:await store.all("SELECT id, note, at FROM stars WHERE uid=? AND gone=0 ORDER BY at", uid)});
        }
        if(path === "/api/admin/star" && m === "POST"){
          const b = await body(req);
          if(!(await store.first("SELECT 1 AS x FROM accounts WHERE uid=?", str(b.uid, 40)))) return fail(req, "not-found", 404);
          const id = rnd(10); await emit("star.new", {id, uid:str(b.uid, 40), note:str(b.note, 120)}); return json(req, {id});
        }
        const sd = /^\/api\/admin\/star\/([0-9a-f]{20})$/.exec(path);
        if(sd && m === "DELETE"){ await emit("star.del", {id:sd[1]}); return json(req, {ok:true}); }
        if(path === "/api/admin/open" && m === "POST"){   /* {uid, on}: let a student in before the launch, or close again */
          const b = await body(req); if(!(await store.first("SELECT 1 AS x FROM accounts WHERE uid=? AND login IS NOT NULL", str(b.uid, 40)))) return fail(req, "not-found", 404);
          await emit("acc.open", {uid:str(b.uid, 40), on:b.on ? 1 : 0}); return json(req, {ok:true});
        }
        if(path === "/api/admin/rule" && m === "POST"){   /* {uid, k:"nopay"|"nopc", on}: payment / parental control off (or on again) for one student */
          const b = await body(req), uid = str(b.uid, 40), k = str(b.k, 10); if(k !== "nopay" && k !== "nopc") return fail(req, "k");
          if(!(await store.first("SELECT 1 AS x FROM accounts WHERE uid=? AND login IS NOT NULL", uid))) return fail(req, "not-found", 404);
          await emit("acc.rule", {uid, k, on:b.on ? 1 : 0}); const r = rules(await store.first("SELECT * FROM accounts WHERE uid=?", uid));
          if(r.nopay && r.nopc) for(const w of await store.all("SELECT id, f FROM works WHERE uid=? AND gone=0", uid)){ const f = JSON.parse(w.f || "{}"); if((f.status || "parent") === "parent") await emit("work.set", {uid, id:w.id, f:{status:"task", paid:Date.now(), payRef:"free", cost:0}}); }   /* what already waits becomes a task */
          return json(req, r);
        }
        if(path === "/api/admin/password" && m === "POST"){   /* the master sets a new password for a student who forgot it */
          const b = await body(req), pw = String(b.password || "");
          if(pw.length < 6) return fail(req, "weak-password");
          if(str(b.uid, 40) === me.uid) return fail(req, "own-password", 403);      /* his own: only in «Безопасность», after a proof */
          if(!(await store.first("SELECT 1 AS x FROM accounts WHERE uid=?", str(b.uid, 40)))) return fail(req, "not-found", 404);
          const salt = rnd(16); await emit("acc.pw", {uid:str(b.uid, 40), salt, pw:await pwHash(pw, salt)}); return json(req, {ok:true});
        }
        if(path === "/api/admin/orders" && m === "GET"){   /* every work of every student, with its design, and the master's order settings */
          const acc = await store.all("SELECT uid, first, last FROM accounts WHERE login IS NOT NULL");
          const who = Object.fromEntries(acc.map(a => [a.uid, [a.first, a.last].filter(Boolean).join(" ")]));
          const works = await store.all("SELECT * FROM works WHERE gone=0 ORDER BY created DESC, at DESC, id");
          const ord = Object.fromEntries((await store.all("SELECT k, f, at FROM orders")).map(o => [o.k, Object.assign(JSON.parse(o.f || "{}"), {at:o.at})]));
          return json(req, {all:ord._all || {}, works:works.filter(w => w.uid in who && w.f && w.f !== "{}").map(w => Object.assign(workOut(w), {uid:w.uid, who:who[w.uid], order:ord[w.uid + "/" + w.id] || {}}))});
        }
        if(path === "/api/admin/order" && m === "POST"){
          const b = await body(req), k = orderKey(b.k); if(!k) return fail(req, "order-key");
          const f = cleanOrder(b.f); if(Object.keys(f).length) await emit("ord.set", {k, f});
          const o = await store.first("SELECT f, at FROM orders WHERE k=?", k);
          return json(req, {k, order:o ? Object.assign(JSON.parse(o.f || "{}"), {at:o.at}) : {}});
        }
        if(path === "/api/admin/site" && m === "POST"){   /* {set:[{k, v}]} — v null puts the site's own value back */
          const b = await body(req), list = Array.isArray(b.set) ? b.set : [{k:b.k, v:b.v}];
          if(!list.length || list.length > 60) return fail(req, "site-count");
          for(const it of list){
            if(!it || !siteKey(it.k)) return fail(req, "site-key");
            if(JSON.stringify(it.v === undefined ? null : it.v).length > 60000) return fail(req, "site-size");
          }
          const n = await store.first("SELECT COUNT(*) AS c FROM site");
          if(n.c + list.length > 5000) return fail(req, "site-full");
          for(const it of list) await emit("site.set", {k:it.k, v:it.v === undefined ? null : it.v});
          return json(req, {ok:true});
        }
        if(path === "/api/admin/site/img" && m === "POST"){   /* a photo for the site: stored now, public once a setting uses it */
          const h = await storeImg((await body(req)).img, 1400000); if(!h) return fail(req, "photo");
          return json(req, {h});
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

  return {handle, syncOnce, init, closeDay:async () => { await init(); return stats.close(); }, scoutTick:async () => { await init(); return scout.tick(); }, node:NODE, keepCopy:async () => { await init(); return backup.keepCopy(); }};
}
