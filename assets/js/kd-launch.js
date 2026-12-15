/* Karlo_design — «My workshop» before the start (studio.html, box.html, lab.html). A student registered from 15.12.2026 on
   (KDC.wait = the launch time, sent by the core) may sign in and LOOK at everything — cabinet, stars, builders, 3D — but
   cannot save, choose, download, send or change the profile until the launch: those buttons are dimmed, a tap shows why,
   and the core refuses such changes anyway (core/app.mjs). A plaque with a countdown sits on top of the cabinet.
   The master and the older accounts are never held. Everything opens by itself on the launch day. */
(() => {
"use strict";
const D = {
en:{ln_t:"You are registered!",ln_d:"Your cabinet opens on 15 February 2027 — we will let you know when we start. Until then you can look around and try the builders.",
  ln_n:"{n} days to the start",ln_1:"1 day to the start",ln_lock:"This opens on 15 February 2027."},
fi:{ln_t:"Olet rekisteröitynyt!",ln_d:"Kabinettisi avautuu 15.2.2027 — ilmoitamme, kun aloitamme. Siihen asti voit katsella ja kokeilla suunnittelutyökaluja.",
  ln_n:"{n} päivää alkuun",ln_1:"1 päivä alkuun",ln_lock:"Tämä avautuu 15.2.2027."},
ru:{ln_t:"Ты зарегистрирован!",ln_d:"Кабинет откроется 15 февраля 2027 — мы сообщим тебе о старте. А пока можно всё посмотреть и покрутить модели в конструкторах.",
  ln_n:"До старта: {n} дн.",ln_1:"До старта: 1 день",ln_lock:"Это откроется 15 февраля 2027."},
uk:{ln_t:"Ти зареєстрований!",ln_d:"Кабінет відкриється 15 лютого 2027 — ми повідомимо тебе про старт. А поки можна все роздивитися й покрутити моделі в конструкторах.",
  ln_n:"До старту: {n} дн.",ln_1:"До старту: 1 день",ln_lock:"Це відкриється 15 лютого 2027."}
};
/* the actions a waiting student cannot take (studio.html, box.html in the frame, the wish window) */
const LOCK = ["#stSave", "#stPick", "#stSvg", "#stDxf", "#stWa", "#skmAdd", ".skm-add", ".sc-add", "#scPhotoB", "#scPhoto", ".sc-ready", "#kcSend", "#bxOrder", "[data-launch-lock]"].join(",");
const lang = () => (window.KD && KD.lang) || "en";
const t = k => (D[lang()] || D.en)[k] || D.en[k];
const root = document.documentElement;
let tip = null, plaque = null, timer = 0;
const waiting = () => { const w = window.KDC && KDC.user && !KDC.admin && +KDC.wait; return w && Date.now() < w ? w : 0; };
function days(w){ return Math.max(1, Math.ceil((w - Date.now()) / 864e5)); }
function show(){
  const w = waiting();
  root.classList.toggle("kd-wait", !!w);
  clearTimeout(timer);
  if(!w){ if(plaque) plaque.remove(); plaque = null; return; }
  if(window.self !== window.top) return;                    /* box.html in the studio's frame: the studio shows the plaque */
  const host = document.querySelector("#me .wrap") || document.querySelector("#build .wrap") || document.querySelector("main");
  if(!host) return;
  if(!plaque){ plaque = document.createElement("section"); plaque.className = "kl-plq"; plaque.setAttribute("role", "status"); }
  const n = days(w);
  plaque.innerHTML = `<div class="kl-ic" aria-hidden="true">★</div><div class="kl-tx"><b></b><p></p></div><span class="kl-n"></span>`;
  plaque.querySelector("b").textContent = t("ln_t");
  plaque.querySelector("p").textContent = t("ln_d");
  plaque.querySelector(".kl-n").textContent = n === 1 ? t("ln_1") : t("ln_n").replace("{n}", n);
  const scc = host.querySelector("#scc");
  if(plaque.parentNode !== host) (scc ? scc.after(plaque) : host.prepend(plaque));
  else if(scc && plaque.previousElementSibling !== scc) scc.after(plaque);
  timer = setTimeout(show, Math.min(36e5, w - Date.now() + 500));   /* opens by itself at the launch moment */
}
function say(el){
  if(!tip){ tip = document.createElement("div"); tip.className = "kl-tip"; tip.setAttribute("role", "status"); document.body.append(tip); }
  tip.textContent = t("ln_lock");
  const r = el.getBoundingClientRect();
  tip.style.left = Math.max(12, Math.min(innerWidth - 292, r.left + r.width / 2 - 140)) + "px";
  tip.style.top = Math.max(12, r.top - 56) + "px";
  tip.classList.add("on"); clearTimeout(say.t); say.t = setTimeout(() => tip.classList.remove("on"), 2600);
}
/* capture phase: runs before the page's own handlers */
["click", "change", "submit"].forEach(ev => document.addEventListener(ev, e => {
  if(!waiting()) return;
  const el = e.target.closest && e.target.closest(LOCK); if(!el) return;
  e.preventDefault(); e.stopImmediatePropagation(); say(el);
}, true));
document.addEventListener("kdc:change", show);
document.addEventListener("DOMContentLoaded", show);
if(window.KD && KD.onLang) KD.onLang(show); else document.addEventListener("DOMContentLoaded", () => { if(window.KD && KD.onLang) KD.onLang(show); });
/* the cabinet is drawn again after loading: keep the plaque on top */
new MutationObserver(() => { if(waiting() && plaque && !plaque.isConnected) show(); }).observe(document.documentElement, {childList:true, subtree:true});
})();
