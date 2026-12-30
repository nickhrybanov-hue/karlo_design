/* Karlo_design — the site's side of Karlo Core (core/): our own servers, several copies with the same data.
   window.KD_CORES (core-config.js) lists the cores; the site uses the first one that answers and moves on to the
   next when it stops answering — the student does not notice. Gives window.KDC with the same calls as
   kd-account.js (KDA.pw, KDA.student), so the cabinet and the admin work with either. Event: «kdc:change».
   Cabinet works: KDC.works.list() / put(work) / remove(id) (pictures as URLs, fingerprints in thumbHash / photoHash);
   the master: KDC.student.all() (works + stars), setStars(uid, count); KDC.picture(hash) → a URL for <img>. */
(() => {
"use strict";
const CORES = (window.KD_CORES || []).filter(u => /^https?:\/\//.test(u)).map(u => u.replace(/\/+$/, ""));
const TK = "kd_core_tok", CK = "kd_core_at";
const fire = () => document.dispatchEvent(new CustomEvent("kdc:change", {detail:KDC}));
let cur = Math.min(+(sessionStorage.getItem(CK) || 0) || 0, Math.max(0, CORES.length - 1));
let tok = ""; try{ tok = localStorage.getItem(TK) || ""; }catch(e){}

const err = code => Object.assign(new Error(code), {code});
const MAP = {exists:"auth/email-already-in-use", "bad-login":"auth/invalid-credential", "too-many":"auth/too-many-requests",
  "weak-password":"auth/weak-password", contact:"kd/contact", auth:"kd/auth", "not-started":"kd/not-started", age:"kd/age", unfinished:"kd/unfinished", week:"kd/week"};
/* Google cores (Apps Script web apps, address …/macros/s/<id>/exec) cannot read headers or answer with a status code:
   the token goes in the address or the body, a DELETE becomes POST …/delete, errors come as {"error":…} */
const isGas = u => /\/macros\/s\/[^/]+\/exec$/.test(u);
const RETRY = {"not-yet":1, busy:1, server:1, unavailable:1};   /* this core cannot help right now: ask the next one */
/* one call, tried on every core in turn, starting with the one that answered last */
async function call(path, opt = {}){
  let last = null;
  const method = opt.method || (opt.body ? "POST" : "GET");
  /* a call that may safely be asked twice (reading, signing in) is repeated by itself when the server or the phone's network
     drops it; after a long silence (a timeout) only once more. Writing is never repeated here. */
  const again = opt.again || (method === "GET" ? 3 : 1);
  let slowOnes = 0;
  for(let i = 0; i < CORES.length * again; i++){
    if(i && i % CORES.length === 0) await new Promise(r => setTimeout(r, 250 * (i / CORES.length)));
    const n = (cur + i) % CORES.length, base = CORES[n], gas = isGas(base);
    try{
      let r;
      if(gas){
        const p = method === "DELETE" ? path + "/delete" : path;
        r = method === "GET"
          ? await fetch(base + p + (p.includes("?") ? "&" : "?") + "t=" + encodeURIComponent(tok), {signal:AbortSignal.timeout(30000)})
          : await fetch(base + p, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"},   /* a «simple» request: no preflight */
              body:JSON.stringify(Object.assign({}, opt.body || {}, {t:tok})), signal:AbortSignal.timeout(45000)});
      }else r = await fetch(base + path, {method, headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}),
          body:opt.body ? JSON.stringify(opt.body) : undefined, signal:AbortSignal.timeout(opt.slow ? 30000 : slowOnes ? 20000 : 8000)});
      if(r.status >= 500) throw err("unavailable");          /* 503 «not-yet» too: this core has not caught up, try the next */
      if(/text\/html/.test(r.headers.get("content-type") || "")) throw err("blocked");   /* not our answer but a page of an office filter in between */
      const j = await r.json().catch(() => ({}));
      if(j.error && RETRY[j.error]) throw err("unavailable");
      if(n !== cur){ cur = n; try{ sessionStorage.setItem(CK, String(n)); }catch(e){} }
      if(!r.ok || j.error){
        if(j.error === "auth" && tok){ setTok(""); KDC.user = null; fire(); }
        throw Object.assign(err(MAP[j.error] || "kd/" + (j.error || r.status)), {final:true});
      }
      return j;
    }catch(e){ if(e.final) throw e; last = e; if(e.code === "blocked" && method !== "GET") break; if(e.name === "TimeoutError" && ++slowOnes > CORES.length) break; }
  }
  throw err(last && last.code === "unavailable" ? "unavailable" : "auth/network-request-failed");
}
function setTok(t){ tok = t; try{ t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); }catch(e){} }
/* photos: fetched with the token (never in the address of a normal core) and shown from memory */
const pics = new Map();
async function picture(h){
  if(!h || !/^[0-9a-f]{64}$/.test(h)) return h || "";
  if(pics.has(h)) return pics.get(h);
  for(let i = 0; i < CORES.length; i++){
    const base = CORES[(cur + i) % CORES.length];
    try{
      let url = "";
      if(isGas(base)){
        const j = await (await fetch(`${base}/api/img/${h}?t=${encodeURIComponent(tok)}`, {signal:AbortSignal.timeout(30000)})).json();
        if(j.b64) url = `data:${j.type || "image/jpeg"};base64,${j.b64}`;
      }else{
        const r = await fetch(`${base}/api/img/${h}`, {headers:{authorization:"Bearer " + tok}, signal:AbortSignal.timeout(15000)});
        if(r.ok) url = URL.createObjectURL(await r.blob());
      }
      if(url){ pics.set(h, url); return url; }
    }catch(e){}
  }
  return "";
}
/* cabinet works: pictures resolved for <img>, the fingerprints kept in thumbHash / photoHash */
const HASH = /^[0-9a-f]{64}$/, PIC = ["thumb", "photo"];
const WORK_KEYS = ["name", "kind", "design", "specs", "sheets", "status", "created", "notified", "paid", "cost", "done", "payRef", "payDemo", "hidden"];
const workPub = async w => Object.assign({}, w, {thumbHash:w.thumb || "", photoHash:w.photo || "", thumb:await picture(w.thumb), photo:await picture(w.photo)});
/* what to send for a picture: a new data URL; the fingerprint when it did not change; "" to remove it; nothing when unknown */
function picOut(w, k){
  const v = w[k], h = w[k + "Hash"];
  if(typeof v === "string" && /^data:image\//.test(v)) return v;
  if(typeof v === "string" && HASH.test(v)) return v;
  if(h && HASH.test(h) && (v === undefined || v === h || v === pics.get(h))) return h;
  if(v === "" || v === null) return "";
  return undefined;
}
const pub = async me => me ? Object.assign({}, me, {photo:await picture(me.photo)}) : null;
let cache = null;                               /* /api/me answer, so one page load asks once */
async function mine(force){ if(!cache || force) cache = await call("/api/me"); return cache; }

/* same rules as the core: e-mail, or a phone with the country code (0… means Finland) */
function login(contact){
  const c = String(contact || "").trim();
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return {kind:"email", contact:c.toLowerCase()};
  let d = c.replace(/[\s()\-.]/g, "");
  if(!/^(\+|00)?\d{6,16}$/.test(d)) return null;
  d = d.replace(/^\+/, "").replace(/^00/, ""); if(/^0/.test(d)) d = "358" + d.slice(1);
  return d.length >= 8 && d.length <= 15 ? {kind:"phone", contact:"+" + d} : null;
}
/* what the master switched off for this student: payment (nopay), parental control (nopc) */
const rule = m => { KDC.nopay = !!m.nopay; KDC.nopc = !!m.nopc; KDC.adult = !!m.adult; };
async function signedIn(j){ setTok(j.token); cache = null; KDC.user = {uid:j.me.uid, name:[j.me.first, j.me.last].filter(Boolean).join(" ")}; KDC.admin = !!j.me.admin; KDC.wait = +j.me.wait || 0; rule(j.me); fire(); }

let codeP = null;
const codeWindow = () => codeP || (codeP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "assets/js/kd-code.js?v=gd1"; s.onload = () => res(window.KDCode); s.onerror = () => { codeP = null; rej(err("auth/network-request-failed")); }; document.head.append(s); }));

const KDC = window.KDC = {
  configured:CORES.length > 0, core:true, cores:CORES, user:null, admin:false, ready:null, login,
  /* the launch time when this account may only look (a new student before the start of «My workshop»), else 0 */
  wait:0,
  now:() => CORES[cur],
  signOut(){ setTok(""); cache = null; KDC.user = null; KDC.admin = false; KDC.wait = 0; rule({}); fire(); return Promise.resolve(); },
  /* after a registration: the workshop's mail script (KD_MAIL_ENDPOINT, Google Apps Script) checks the token with the core and
     writes to the new student (welcome letter; the start letter later). The address for the banner's medallion goes there only,
     never into the core. Best effort: a failure here never stops the cabinet. */
  async welcome(extra){
    const u = window.KD_MAIL_ENDPOINT; if(!u || !tok) return false;
    try{
      const r = await fetch(u, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"},
        body:JSON.stringify(Object.assign({kind:"welcome", token:tok, core:CORES[cur] || "", lang:(window.KD && KD.lang) || ""}, extra || {})), signal:AbortSignal.timeout(30000)});
      return !!(await r.json()).ok;
    }catch(e){ return false; }
  },
  pw:{
    async join(contact, password, first, last, extra){
      const src = extra && extra.src === "banner" ? "banner" : undefined;
      await signedIn(await call("/api/join", {body:{contact, password, first, last, who:extra && extra.who, age:extra && extra.age, consent:true, lang:(window.KD && KD.lang) || "", src}}));
    },
    async login(contact, password){
      let j = await call("/api/login", {body:{contact, password}, again:6});
      if(j.need === "code") j = await (await codeWindow()).ask(j, (path, body) => call(path, {body, slow:true}));   /* the master: a second check (kd-code.js) */
      await signedIn(j);
    },
    async reset(){ throw err("kd/reset-phone"); }        /* the master sets a new password in the admin */
  },
  student:{
    async get(){ return pub((await mine()).me); },
    async save(d){ const o = {}; ["first", "last", "motto", "photo"].forEach(k => { if(k in d) o[k] = d[k]; }); await call("/api/me", {body:o, slow:"photo" in o}); cache = null; },
    async posts(){ return Promise.all((await mine()).posts.map(async p => Object.assign({}, p, {img:await picture(p.img)}))); },
    async stars(){ return (await mine()).stars; },
    async addPost(p){ await call("/api/posts", {body:p, slow:true}); cache = null; },
    async removePost(id){ await call("/api/posts/" + id, {method:"DELETE"}); cache = null; },
    /* the master */
    /* every student with works (summary; thumb/photo are fingerprints → KDC.picture(hash)) and stars [{id, note, at}] */
    async all(){ return (await call("/api/admin/students", {slow:true})).students.map(s => Object.assign({}, s, {id:s.uid, works:s.works || [], stars:s.stars || []})); },
    async give(uid, note){ await call("/api/admin/star", {body:{uid, note}}); cache = null; },
    async take(uid, id){ await call("/api/admin/star/" + id, {method:"DELETE"}); cache = null; },
    async letIn(uid, on){ await call("/api/admin/open", {body:{uid, on:!!on}}); cache = null; },
    async rule(uid, k, on){ await call("/api/admin/rule", {body:{uid, k, on:!!on}}); cache = null; },
    async password(uid, password){ await call("/api/admin/password", {body:{uid, password}}); },
    /* sets the student's total: adds «мастер» stars or takes the newest master stars away (work stars only below their number) */
    async setStars(uid, count){ const j = await call("/api/admin/stars", {body:{uid, count}}); cache = null; return j.stars; },
    /* the workshop orders (master.html «Заказы мастерской»): every work with its design + the master's settings {ply, note, names, steps, state};
       key "_all" = settings for all works, "uid/id" = one work */
    async orders(){ const j = await call("/api/admin/orders", {slow:true}); return {all:j.all || {}, works:j.works || []}; },
    async order(k, f){ return (await call("/api/admin/order", {body:{k, f}})).order || {}; },
    async cores(){ return Promise.all(CORES.map(async u => { try{ const r = await fetch(u + "/core/health", {signal:AbortSignal.timeout(isGas(u) ? 30000 : 15000)}); const j = await r.json(); return Object.assign({url:u, up:r.ok && !j.error}, j); }catch(e){ return {url:u, up:false}; } })); }
  }
};
/* the student's own works, kept in the core (id: 4–32 of a–z 0–9, chosen by the site) */
KDC.picture = picture;
KDC.refresh = () => { cache = null; };
/* the master's helpers in «Карло админ» → «Мои помощники» (core/helper.mjs, Workers AI of our own core) */
KDC.helper = {
  async list(who){ return call("/api/admin/helper?who=" + encodeURIComponent(who), {slow:true}); },
  async say(who, text, facts){ return call("/api/admin/helper", {body:{who, text, facts}, slow:true}); },
  async task(id, state){ return (await call("/api/admin/helper/task", {body:{id, state}})).tasks || []; },
  async forget(who){ return call("/api/admin/helper/forget", {body:{who}}); }
};            /* ask the core again on the next read (e.g. the master changed something) */
KDC.works = {
  async list(){ return Promise.all(((await mine()).works || []).map(workPub)); },
  async put(w){
    const id = String((w && w.id) || "");
    if(!/^[a-z0-9]{4,32}$/.test(id)) throw err("kd/work-id");
    const o = {}; WORK_KEYS.forEach(k => { if(w[k] !== undefined) o[k] = w[k]; });
    PIC.forEach(k => { const v = picOut(w, k); if(v !== undefined) o[k] = v; });
    const j = await call("/api/works/" + id, {method:"PUT", body:o, slow:PIC.some(k => /^data:/.test(o[k] || ""))});
    cache = null;
    PIC.forEach(k => { if(/^data:/.test(o[k] || "") && HASH.test(j.work[k] || "")) pics.set(j.work[k], o[k]); });   /* shown at once, no download */
    return workPub(j.work);
  },
  async remove(id){ await call("/api/works/" + id, {method:"DELETE"}); cache = null; }
};
/* copies of the workshop («Карло админ» → «Копии мастерской», core/backup.mjs); src "copy" reads the second database */
KDC.backup = {
  base:() => CORES[cur],
  state:() => call("/api/admin/backup", {slow:true}),
  async key(){ return (await call("/api/admin/backup/key", {body:{}})).key; },
  pull:(after, src) => call(`/api/backup/pull?limit=300&after=${after}${src ? "&src=" + src : ""}`, {slow:true}),
  async pics(src){ return (await call("/api/backup/pics" + (src ? "?src=" + src : ""), {slow:true})).pics || []; },
  async pic(h, src){ const r = await fetch(`${CORES[cur]}/api/backup/pic/${h}${src ? "?src=" + src : ""}`, {headers:{authorization:"Bearer " + tok}, signal:AbortSignal.timeout(30000)}); if(!r.ok) throw err("unavailable"); return r.blob(); },
  done:f => call("/api/backup/done", {body:f}),
  restore:b => call("/api/admin/backup/restore", {body:b, slow:true})
};
/* visits of the site (core/stats.mjs), for the master only */
/* the photo agent (core/publisher.mjs) */
KDC.photo = {read:() => call("/api/admin/photo", {slow:true}), act:b => call("/api/admin/photo", {body:b, slow:true})};
/* the second check of the master's sign-in (core/guard.mjs); a new token comes when the check changes */
KDC.guard = {read:() => call("/api/admin/guard", {slow:true}), async act(b){ const j = await call("/api/admin/guard", {body:b, slow:true}); if(j.token) setTok(j.token); return j; }};
/* the trend scout (core/scout.mjs) */
KDC.scout = {read:w => call("/api/admin/scout" + (w ? "?w=" + encodeURIComponent(w) : ""), {slow:true}), act:b => call("/api/admin/scout", {body:b, slow:true})};
KDC.visits = days => call("/api/admin/visits?days=" + days, {slow:true});
/* the site's own settings («Карло админ»): everyone reads, only the master writes (the core checks); photos become public once used */
KDC.site = {
  async all(){ return (await call("/api/site")).site || {}; },
  async set(list){ for(let i = 0; i < list.length; i += 60) await call("/api/admin/site", {body:{set:list.slice(i, i + 60)}}); },
  async img(dataUrl){ return (await call("/api/admin/site/img", {body:{img:dataUrl}, slow:true})).h; }
};
KDC.ready = (async () => {
  if(!KDC.configured || !tok){ setTimeout(fire); return; }
  try{ const j = await mine(true); KDC.user = {uid:j.me.uid, name:[j.me.first, j.me.last].filter(Boolean).join(" ")}; KDC.admin = !!j.me.admin; KDC.wait = +j.me.wait || 0; rule(j.me); }
  catch(e){ if(e.code === "kd/auth") setTok(""); }
  fire();
})();
})();
