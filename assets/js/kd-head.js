/* Karlo_design — the person icon in the header (site.js .acc-link) opens a small panel on every page:
   signed out → «Sign in / Register» (the workshop cabinet, studio.html#me); signed in → the name, «My cabinet», «Sign out»;
   the master (Karlo Core admin) → also «Master panel» (master.html) and «Karlo's lab» (lab.html). «Purchases and cart»
   (account.html) stays reachable. Karlo Core (core-config.js + kd-core.js) is loaded here when the page has not loaded it. */
(() => {
"use strict";
if(window.KDHead) return;
const T = {
  en:{own:"Owner's sign-in", t:"My account", out_t:"You are not signed in", in:"Sign in / Register", cab:"My cabinet", shop:"Purchases and cart", exit:"Sign out", load:"Loading…", hi:"Signed in", close:"Close"},
  fi:{own:"Omistajan kirjautuminen", t:"Oma tili", out_t:"Et ole kirjautunut", in:"Kirjaudu / Rekisteröidy", cab:"Oma kabinetti", shop:"Ostokset ja ostoskori", exit:"Kirjaudu ulos", load:"Ladataan…", hi:"Kirjautunut", close:"Sulje"},
  ru:{own:"Вход для владельца", t:"Личный кабинет", out_t:"Вы не вошли", in:"Войти / Регистрация", cab:"Мой кабинет", shop:"Покупки и корзина", exit:"Выйти", load:"Загрузка…", hi:"Вы вошли", close:"Закрыть"},
  uk:{own:"Вхід для власника", t:"Особистий кабінет", out_t:"Ви не увійшли", in:"Увійти / Реєстрація", cab:"Мій кабінет", shop:"Покупки й кошик", exit:"Вийти", load:"Завантаження…", hi:"Ви увійшли", close:"Закрити"}
};
const t = k => (T[(window.KD && KD.lang) || "en"] || T.en)[k];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const V = "kc6";
function script(src){ return new Promise(res => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); }); }
let coreP = null;
function core(){
  if(window.KDC) return Promise.resolve(window.KDC);
  if(!coreP) coreP = (window.KD_CORES ? Promise.resolve() : script("assets/js/core-config.js?v=kc2")).then(() => script("assets/js/kd-core.js?v=" + V)).then(() => window.KDC);
  return coreP;
}
const IC = {
  in:'<path d="M10 17l5-5-5-5M15 12H3M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5"/>',
  cab:'<path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.8 6.3 20l1.4-6.3L2.9 9.4l6.4-.7z"/>',
  master:'<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  lab:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>',
  shop:'<path d="M5 7h14l-1.5 12h-11zM9 7a3 3 0 0 1 6 0"/>',
  exit:'<path d="M14 17l5-5-5-5M19 12H8M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5"/>'
};
const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
let pane = null, anchor = null;
function css(){
  if(document.getElementById("kdHeadCss")) return;
  const s = document.createElement("style"); s.id = "kdHeadCss";
  s.textContent = `.kdh{position:fixed;z-index:9000;top:70px;right:12px;width:min(320px,calc(100vw - 24px));padding:16px;border-radius:20px;border:1px solid rgba(217,164,65,.4);
    background:radial-gradient(120% 90% at 0% 0%,rgba(217,164,65,.12),transparent 60%),#17130f;box-shadow:0 24px 60px rgba(0,0,0,.6);color:#f5f1e9;font-family:var(--fb,Manrope,sans-serif)}
  .kdh[hidden]{display:none}.kdh-hd{display:flex;align-items:center;gap:10px;margin:0 0 12px}
  .kdh-hd b{font:500 22px/1.15 var(--fd,serif);color:#f5e2b0;flex:1}.kdh-x{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:none;color:inherit;font-size:22px;cursor:pointer}
  .kdh-who{margin:0 0 12px;font-size:13.5px;color:#a7a29b}.kdh-who b{display:block;color:#f5f1e9;font-size:15px;margin-top:2px}
  .kdh-l{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
  .kdh-l a,.kdh-l button{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:0 14px;border-radius:14px;border:1px solid rgba(255,255,255,.12);
    background:rgba(255,255,255,.03);color:inherit;font:600 14px/1.2 var(--fb,Manrope,sans-serif);text-decoration:none;cursor:pointer;text-align:left}
  .kdh-l a:hover,.kdh-l button:hover{border-color:#d9a441}.kdh-l .pri{background:#d9a441;color:#15120f;border-color:#d9a441}
  .kdh-l .ms{border-color:rgba(217,164,65,.55);background:rgba(217,164,65,.09)}
  .kdh-l svg{width:20px;height:20px;flex:none}.kdh a:focus-visible,.kdh button:focus-visible{outline:2px solid #d9a441;outline-offset:2px}
  .kdh-load{color:#a7a29b;font-size:14px;margin:4px 0}`;
  document.head.appendChild(s);
}
function place(){
  if(!pane || !anchor) return;
  const r = anchor.getBoundingClientRect();
  pane.style.top = Math.round(r.bottom + 10) + "px";
  pane.style.right = Math.max(12, Math.min(Math.round(innerWidth - r.right - 8), innerWidth - Math.min(320, innerWidth - 24) - 12)) + "px";
}
function draw(){
  if(!pane) return;
  const K = window.KDC, u = K && K.user;
  let list;
  if(!K) list = `<p class="kdh-load">${esc(t("load"))}</p>`;
  else if(!u) list = `<p class="kdh-who">${esc(t("out_t"))}</p><ul class="kdh-l">
      <li><a class="pri" href="studio.html#me" data-kdh-go>${ic("in")}<span>${esc(t("in"))}</span></a></li>
      <li><a href="account.html">${ic("shop")}<span>${esc(t("shop"))}</span></a></li></ul>`;   /* no owner link here (owner, Dec 23): children see only their own page; the master signs in on studio.html like everybody */
  else list = `<p class="kdh-who">${esc(t("hi"))}<b>${esc(u.name || "")}${K.admin ? " · мастер" : ""}</b></p><ul class="kdh-l">
      ${K.admin ? `<li><a class="pri" href="master.html">${ic("master")}<span>Панель мастера: ученики, звёзды, работы</span></a></li>
      <li><a class="ms" href="lab.html">${ic("lab")}<span>Лаборатория Карло</span></a></li>` : ""}
      <li><a${K.admin ? "" : ' class="pri"'} href="studio.html#me" data-kdh-go>${ic("cab")}<span>${esc(t("cab"))}</span></a></li>
      <li><a href="account.html">${ic("shop")}<span>${esc(t("shop"))}</span></a></li>
      <li><button type="button" data-kdh-out>${ic("exit")}<span>${esc(t("exit"))}</span></button></li></ul>`;
  pane.innerHTML = `<div class="kdh-hd"><b id="kdhT">${esc(t("t"))}</b><button type="button" class="kdh-x" aria-label="${esc(t("close"))}">×</button></div>${list}`;
}
function open(a){
  anchor = a; css();
  if(!pane){
    pane = document.createElement("div"); pane.className = "kdh"; pane.setAttribute("role", "dialog"); pane.setAttribute("aria-labelledby", "kdhT"); pane.hidden = true;
    document.body.appendChild(pane);
    pane.addEventListener("click", async e => {
      if(e.target.closest(".kdh-x")) return close();
      if(e.target.closest("[data-kdh-out]")){ try{ await KDC.signOut(); }catch(x){} draw(); return; }
      const g = e.target.closest("[data-kdh-go]");
      /* already on «My workshop»: a hash link does not reload, so close and scroll */
      if(g && /studio\.html$/.test(location.pathname)){ e.preventDefault(); close(); const me = document.getElementById("me"); if(me) me.scrollIntoView({behavior:"smooth", block:"start"}); }
    });
    document.addEventListener("click", e => { if(!pane.hidden && !pane.contains(e.target) && !e.target.closest(".acc-link")) close(); });
    document.addEventListener("keydown", e => { if(e.key === "Escape" && !pane.hidden){ close(); if(anchor) anchor.focus(); } });
    document.addEventListener("kdc:change", draw);
    addEventListener("resize", place);
    if(window.KD && KD.onLang) KD.onLang(draw);
  }
  draw(); place(); pane.hidden = false; anchor.setAttribute("aria-expanded", "true");
  core().then(K => { if(K && K.ready) K.ready.then(draw); draw(); });
  setTimeout(() => { const f = pane.querySelector("a, button:not(.kdh-x)") || pane.querySelector(".kdh-x"); if(f) f.focus({preventScroll:true}); }, 30);
}
function close(){ if(pane){ pane.hidden = true; } if(anchor) anchor.setAttribute("aria-expanded", "false"); }
window.KDHead = {open, close, toggle(a){ if(pane && !pane.hidden) close(); else open(a); }};
})();
