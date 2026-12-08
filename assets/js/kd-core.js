/* Karlo_design — the site's side of Karlo Core (core/): our own servers, several copies with the same data.
   window.KD_CORES (core-config.js) lists the cores; the site uses the first one that answers and moves on to the
   next when it stops answering — the student does not notice. Gives window.KDC with the same calls as
   kd-account.js (KDA.pw, KDA.student), so the cabinet and the admin work with either. Event: «kdc:change». */
(() => {
"use strict";
const CORES = (window.KD_CORES || []).filter(u => /^https?:\/\//.test(u)).map(u => u.replace(/\/+$/, ""));
const TK = "kd_core_tok", CK = "kd_core_at";
const fire = () => document.dispatchEvent(new CustomEvent("kdc:change", {detail:KDC}));
let cur = Math.min(+(sessionStorage.getItem(CK) || 0) || 0, Math.max(0, CORES.length - 1));
let tok = ""; try{ tok = localStorage.getItem(TK) || ""; }catch(e){}

const err = code => Object.assign(new Error(code), {code});
const MAP = {exists:"auth/email-already-in-use", "bad-login":"auth/invalid-credential", "too-many":"auth/too-many-requests",
  "weak-password":"auth/weak-password", contact:"kd/contact", auth:"kd/auth"};
/* Google cores (Apps Script web apps, address …/macros/s/<id>/exec) cannot read headers or answer with a status code:
   the token goes in the address or the body, a DELETE becomes POST …/delete, errors come as {"error":…} */
const isGas = u => /\/macros\/s\/[^/]+\/exec$/.test(u);
const RETRY = {"not-yet":1, busy:1, server:1, unavailable:1};   /* this core cannot help right now: ask the next one */
/* one call, tried on every core in turn, starting with the one that answered last */
async function call(path, opt = {}){
  let last = null;
  const method = opt.method || (opt.body ? "POST" : "GET");
  for(let i = 0; i < CORES.length; i++){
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
          body:opt.body ? JSON.stringify(opt.body) : undefined, signal:AbortSignal.timeout(opt.slow ? 30000 : 8000)});
      if(r.status >= 500) throw err("unavailable");          /* 503 «not-yet» too: this core has not caught up, try the next */
      const j = await r.json().catch(() => ({}));
      if(j.error && RETRY[j.error]) throw err("unavailable");
      if(n !== cur){ cur = n; try{ sessionStorage.setItem(CK, String(n)); }catch(e){} }
      if(!r.ok || j.error){
        if(j.error === "auth" && tok){ setTok(""); KDC.user = null; fire(); }
        throw Object.assign(err(MAP[j.error] || "kd/" + (j.error || r.status)), {final:true});
      }
      return j;
    }catch(e){ if(e.final) throw e; last = e; }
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
async function signedIn(j){ setTok(j.token); cache = null; KDC.user = {uid:j.me.uid, name:[j.me.first, j.me.last].filter(Boolean).join(" ")}; KDC.admin = !!j.me.admin; fire(); }

const KDC = window.KDC = {
  configured:CORES.length > 0, core:true, cores:CORES, user:null, admin:false, ready:null, login,
  now:() => CORES[cur],
  signOut(){ setTok(""); cache = null; KDC.user = null; KDC.admin = false; fire(); return Promise.resolve(); },
  pw:{
    async join(contact, password, first, last){
      await signedIn(await call("/api/join", {body:{contact, password, first, last, consent:true, lang:(window.KD && KD.lang) || ""}}));
    },
    async login(contact, password){ await signedIn(await call("/api/login", {body:{contact, password}})); },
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
    async all(){ return (await call("/api/admin/students")).students.map(s => Object.assign({}, s, {id:s.uid})); },
    async give(uid, note){ await call("/api/admin/star", {body:{uid, note}}); },
    async take(uid, id){ await call("/api/admin/star/" + id, {method:"DELETE"}); },
    async password(uid, password){ await call("/api/admin/password", {body:{uid, password}}); },
    async cores(){ return Promise.all(CORES.map(async u => { try{ const r = await fetch(u + "/core/health", {signal:AbortSignal.timeout(isGas(u) ? 30000 : 6000)}); const j = await r.json(); return Object.assign({url:u, up:r.ok && !j.error}, j); }catch(e){ return {url:u, up:false}; } })); }
  }
};
KDC.ready = (async () => {
  if(!KDC.configured || !tok){ setTimeout(fire); return; }
  try{ const j = await mine(true); KDC.user = {uid:j.me.uid, name:[j.me.first, j.me.last].filter(Boolean).join(" ")}; KDC.admin = !!j.me.admin; }
  catch(e){ if(e.code === "kd/auth") setTok(""); }
  fire();
})();
})();
