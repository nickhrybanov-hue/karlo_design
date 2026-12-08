/* Karlo_design — DEMO of the student cabinet (cabinet-demo.html). Works with no server at all:
   the same calls as kd-core.js (window.KDC), but everything is kept in this browser (localStorage «kd_demo»).
   For trying and designing the interface only: nothing is sent anywhere, another browser sees other data.
   Ready accounts: student demo@karlo.fi / demo123, master master@karlo.fi / master1. */
(() => {
"use strict";
const SK = "kd_demo", UK = "kd_demo_me";
const fire = () => document.dispatchEvent(new CustomEvent("kdc:change", {detail:KDC}));
const id = () => Math.random().toString(16).slice(2, 12) + Math.random().toString(16).slice(2, 12);
const err = code => Object.assign(new Error(code), {code});
const DAY = 864e5, now = Date.now();

function seed(){
  const mi = {uid:"demo-misha", first:"Миша", last:"Иванов", contact:"demo@karlo.fi", kind:"email", pw:"demo123", photo:"", motto:"Делаю сам!", lang:"ru", createdAt:now - 60 * DAY};
  const ma = {uid:"demo-master", first:"Карло", last:"", contact:"master@karlo.fi", kind:"email", pw:"master1", photo:"", motto:"", lang:"ru", createdAt:now - 400 * DAY, admin:true};
  const ol = {uid:"demo-olya", first:"Оля", last:"Петрова", contact:"+358401112233", kind:"phone", pw:"olya123", photo:"", motto:"", lang:"ru", createdAt:now - 20 * DAY};
  const post = (uid, img, title, text, d) => ({id:id(), uid, img, title, text, day:new Date(now - d * DAY).toISOString().slice(0, 10), at:now - d * DAY});
  const star = (uid, note, d) => ({id:id(), uid, note, at:now - d * DAY});
  return {
    acc:[mi, ma, ol],
    posts:[post("demo-misha", "assets/img/cr-keyholder.webp", "Ключница", "Собрал ключницу с фермой, сам покрасил.", 3),
           post("demo-misha", "assets/img/cr-box.webp", "Шкатулка", "Первая шкатулка с крышкой на петлях.", 17),
           post("demo-misha", "assets/img/kc-bear.webp", "Брелок-мишка", "", 40),
           post("demo-olya", "assets/img/kc-heart.webp", "Брелок-сердце", "", 5)],
    stars:[star("demo-misha", "Ключница", 3), star("demo-misha", "Шкатулка", 17), star("demo-misha", "Аккуратная работа", 30),
           star("demo-misha", "Первое занятие", 58), star("demo-olya", "Первое занятие", 19)]
  };
}
const load = () => { try{ const d = JSON.parse(localStorage.getItem(SK)); if(d && d.acc) return d; }catch(e){} const d = seed(); save(d); return d; };
function save(d){ try{ localStorage.setItem(SK, JSON.stringify(d)); }catch(e){ throw err("kd/quota"); } }
const wait = () => new Promise(r => setTimeout(r, 250));   /* a little pause, so the interface shows its «loading» states */

/* same rules as the core: e-mail, or a phone with the country code (0… means Finland) */
function login(contact){
  const c = String(contact || "").trim();
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return {kind:"email", contact:c.toLowerCase()};
  let d = c.replace(/[\s()\-.]/g, "");
  if(!/^(\+|00)?\d{6,16}$/.test(d)) return null;
  d = d.replace(/^\+/, "").replace(/^00/, ""); if(/^0/.test(d)) d = "358" + d.slice(1);
  return d.length >= 8 && d.length <= 15 ? {kind:"phone", contact:"+" + d} : null;
}
const meRow = () => { const u = localStorage.getItem(UK); return u ? load().acc.find(a => a.uid === u) : null; };
function signedIn(a){
  localStorage.setItem(UK, a.uid);
  KDC.user = {uid:a.uid, name:[a.first, a.last].filter(Boolean).join(" ")}; KDC.admin = !!a.admin; fire();
}
const card = a => ({uid:a.uid, first:a.first, last:a.last, contact:a.contact, kind:a.kind, photo:a.photo, motto:a.motto, lang:a.lang, createdAt:a.createdAt, admin:!!a.admin});
const mine = () => { const a = meRow(); if(!a) throw err("kd/auth"); return a; };

const KDC = window.KDC = {
  configured:true, core:true, demo:true, cores:["demo"], user:null, admin:false, ready:null, login,
  now:() => "demo",
  signOut(){ localStorage.removeItem(UK); KDC.user = null; KDC.admin = false; fire(); return Promise.resolve(); },
  reset(){ localStorage.removeItem(SK); localStorage.removeItem(UK); location.reload(); },
  as(contact){ const a = load().acc.find(x => x.contact === contact); if(a) signedIn(a); },
  pw:{
    async join(contact, password, first, last){
      await wait(); const l = login(contact); if(!l) throw err("kd/contact");
      if(String(password || "").length < 6) throw err("auth/weak-password");
      const d = load(); if(d.acc.some(a => a.contact === l.contact)) throw err("auth/email-already-in-use");
      const a = {uid:"u-" + id(), first:String(first || "").slice(0, 40), last:String(last || "").slice(0, 40), contact:l.contact, kind:l.kind, pw:password, photo:"", motto:"", lang:(window.KD && KD.lang) || "ru", createdAt:Date.now()};
      d.acc.push(a); save(d); signedIn(a);
    },
    async login(contact, password){
      await wait(); const l = login(contact), a = l && load().acc.find(x => x.contact === l.contact);
      if(!a || a.pw !== password) throw err("auth/invalid-credential");
      signedIn(a);
    },
    async reset(){ throw err("kd/reset-phone"); }
  },
  student:{
    async get(){ await wait(); return card(mine()); },
    async save(o){ const d = load(), a = d.acc.find(x => x.uid === mine().uid); ["first", "last", "motto", "photo"].forEach(k => { if(k in o) a[k] = o[k]; }); save(d); },
    async posts(){ const u = mine().uid; return load().posts.filter(p => p.uid === u).sort((a, b) => b.at - a.at); },
    async stars(){ const u = mine().uid; return load().stars.filter(s => s.uid === u).sort((a, b) => a.at - b.at); },
    async addPost(p){ await wait(); const d = load(); d.posts.push({id:id(), uid:mine().uid, img:p.img, title:String(p.title || "").slice(0, 80), text:String(p.text || "").slice(0, 1000), day:p.day || new Date().toISOString().slice(0, 10), at:Date.now()}); save(d); },
    async removePost(pid){ const d = load(); d.posts = d.posts.filter(p => p.id !== pid || p.uid !== mine().uid); save(d); },
    /* the master */
    async all(){ if(!mine().admin) throw err("kd/forbidden"); const d = load();
      return d.acc.map(a => Object.assign(card(a), {id:a.uid, posts:d.posts.filter(p => p.uid === a.uid).length, stars:d.stars.filter(s => s.uid === a.uid)})).sort((a, b) => b.createdAt - a.createdAt); },
    async give(uid, note){ const d = load(); d.stars.push({id:id(), uid, note:String(note || "").slice(0, 120), at:Date.now()}); save(d); },
    async take(uid, sid){ const d = load(); d.stars = d.stars.filter(s => s.id !== sid); save(d); },
    async password(uid, password){ const d = load(), a = d.acc.find(x => x.uid === uid); if(a) a.pw = password; save(d); },
    async cores(){ return [{url:"этот браузер (демо)", node:"Демо-ядро", up:true, seq:load().posts.length + load().stars.length, accounts:load().acc.length}]; }
  }
};
KDC.ready = (async () => { const a = meRow(); if(a){ KDC.user = {uid:a.uid, name:[a.first, a.last].filter(Boolean).join(" ")}; KDC.admin = !!a.admin; } setTimeout(fire); })();
})();
