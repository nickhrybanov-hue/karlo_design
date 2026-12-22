/* Karlo_design — the app (owner, Dec 22 2026: «чтобы они лично его скачивали с сайта», «такие же интерфейсы»).
   The app IS the site: the same pages, the same account, orders come to the master as before. This file
     · starts the service worker (sw.js) · in the app shows the tab bar (My room, Create, Classes, Games) instead of the site's dock
     · on a phone's browser offers the app on the pages of the children (app.html explains the rest).
   In the app = installed icon (display-mode: standalone), the Android file (referrer android-app://) or ?app=preview for a look. */
(() => {
"use strict";
if(!window.KD || window.top !== window) return;
const root = document.documentElement, $ = s => document.querySelector(s), page = location.pathname.split("/").pop() || "index.html", ss = {get(k){ try{ return sessionStorage.getItem(k); }catch(e){ return ""; } }, set(k, v){ try{ sessionStorage.setItem(k, v); }catch(e){} }};
if("serviceWorker" in navigator && isSecureContext) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
const inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true || /^android-app:\/\/com\.karloworld/.test(document.referrer) || /[?&]app=preview\b/.test(location.search) || ss.get("kd_app") === "1";
if(inApp) ss.set("kd_app", "1");
const UA = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), droid = /Android/.test(UA);
const T = {
  en:{me:"My room", make:"Create", cls:"Classes", game:"Games", nav:"App", games:"Games", close:"Close", card:"Karlo app", card_d:"Put Karlo on your phone: it opens with one tap.", get:"Get the app", foot:"App"},
  fi:{me:"Oma tila", make:"Luo", cls:"Tunnit", game:"Pelit", nav:"Sovellus", games:"Pelit", close:"Sulje", card:"Karlo-sovellus", card_d:"Lisää Karlo puhelimeen: se aukeaa yhdellä napautuksella.", get:"Hae sovellus", foot:"Sovellus"},
  ru:{me:"Кабинет", make:"Создать", cls:"Занятия", game:"Игры", nav:"Приложение", games:"Игры", close:"Закрыть", card:"Приложение Karlo", card_d:"Поставь Karlo на телефон: открывается одним касанием.", get:"Скачать", foot:"Приложение"},
  uk:{me:"Кабінет", make:"Створити", cls:"Заняття", game:"Ігри", nav:"Застосунок", games:"Ігри", close:"Закрити", card:"Застосунок Karlo", card_d:"Постав Karlo на телефон: відкривається одним дотиком.", get:"Завантажити", foot:"Застосунок"}};
const t = k => (T[KD.lang] || T.en)[k];
let ask = null; const waits = [];
addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; waits.forEach(f => f()); });
window.KDApp = {inApp, ios, droid, get ready(){ return !!ask; }, onReady:f => waits.push(f), async install(){ if(!ask) return false; const a = ask; ask = null; a.prompt(); const r = await a.userChoice; waits.forEach(f => f()); return r.outcome === "accepted"; }};
/* a link to the app in every footer */
const fn = $('nav[aria-label="Footer"]'); let fa = null; if(fn && !inApp && page !== "app.html"){ fa = document.createElement("a"); fa.href = "app.html"; fn.prepend(fa); }
/* the card on the children's pages, phones only; «close» hides it for good */
let card = null; const host = page === "studio.html" ? $("#top .wrap") : page === "workshop.html" ? $("#schedule .wrap") || $("#schedule") : page === "cabinet.html" ? $("#top .wrap") : null;
let gone = false; try{ gone = localStorage.getItem("kd_app_card") === "0"; }catch(e){}
if(host && !inApp && (ios || droid) && !gone){ card = document.createElement("div"); card.className = "ka-card"; card.innerHTML = '<img src="assets/app/icon-192.png" width="52" height="52" alt=""><span><b></b><small></small></span><a class="ka-get" href="app.html"></a><button type="button" class="ka-x">×</button>'; host.appendChild(card);
  card.querySelector(".ka-x").addEventListener("click", () => { card.remove(); try{ localStorage.setItem("kd_app_card", "0"); }catch(e){} }); }
let bar = null, sheet = null;
if(inApp){
  root.classList.add("kd-app");
  const I = {me:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', make:'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/>', cls:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>', game:'<rect x="2.500" y="7" width="19" height="11" rx="5.500"/><path d="M8 10.500v4M6 12.500h4"/><circle cx="16" cy="12.500" r="1.200"/>'};
  bar = document.createElement("nav"); bar.className = "wdock kd-tabs";
  bar.innerHTML = [["me", "studio.html#me"], ["make", "studio.html#make"], ["cls", "workshop.html#schedule"], ["game", ""]].map(([k, h]) => (h ? `<a href="${h}" data-t="${k}">` : `<button type="button" data-t="${k}" aria-haspopup="dialog">`) + `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg><span></span>` + (h ? "</a>" : "</button>")).join("");
  document.body.prepend(bar);
  const guest = () => root.classList.contains("kd-guest"), on = k => bar.querySelectorAll("[data-t]").forEach(x => { x.classList.toggle("on", x.dataset.t === k); x.dataset.t === k ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"); });
  const jump = s => { const el = $(s); if(el) scrollTo({top:s === "#me" ? 0 : el.getBoundingClientRect().top + scrollY - ((($(".hdr") || {}).offsetHeight || 0) + 30), behavior:KD.reduce.matches ? "auto" : "smooth"}); };
  const now = () => page === "studio.html" ? (() => { const m = $("#make"); return m && m.offsetHeight && m.getBoundingClientRect().top < innerHeight * .5 ? "make" : "me"; })() : page === "cabinet.html" || page === "account.html" ? "me" : page === "workshop.html" ? "cls" : /^game/.test(page) ? "game" : /^(box|constructor|keyholder|creator)\.html/.test(page) ? "make" : "";
  on(now()); if(page === "studio.html"){ addEventListener("scroll", () => on(now()), {passive:true}); if("ResizeObserver" in window) new ResizeObserver(() => on(now())).observe(document.body); }
  bar.addEventListener("click", e => { const b = e.target.closest("[data-t]"); if(!b) return; const k = b.dataset.t;
    if(k === "game"){ games(); return; }
    if(page === "studio.html" && (k === "me" || k === "make")){ e.preventDefault(); e.stopPropagation(); if(window.KDStudioBox && KDStudioBox.close) try{ KDStudioBox.close(); }catch(x){} jump(k === "make" && !guest() ? "#make" : "#me"); } });
  /* the app's start is the pupil's room; #make asked from another page: wait until the page has settled */
  if(page === "studio.html" && location.hash === "#make") addEventListener("load", () => setTimeout(() => { if(!guest()) jump("#make"); }, 900));
  function games(){ if(!sheet){ sheet = document.createElement("dialog"); sheet.className = "ka-sheet"; document.body.appendChild(sheet); sheet.addEventListener("click", e => { if(e.target === sheet || e.target.closest("[data-x]")) sheet.close(); }); }
    const L = KD.lang; sheet.innerHTML = `<div class="ka-in"><div class="ka-h"><b>${t("games")}</b><button type="button" class="ka-x" data-x aria-label="${t("close")}">×</button></div>` + (window.KD_GAMES || []).map(g => `<a href="${g.href}"><i>${g.svg || `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 46h28a9 9 0 0 0 0-18H26a8 8 0 0 1 0-16h22" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="52" cy="12" r="3" fill="#D9A441"/></svg>`}</i><span><b>${g.title[L] || g.title.en}</b><small>${g.desc[L] || g.desc.en}</small></span></a>`).join("") + "</div>"; sheet.showModal(); }
}
const txt = () => { if(fa) fa.textContent = t("foot"); if(card){ card.querySelector("b").textContent = t("card"); card.querySelector("small").textContent = t("card_d"); card.querySelector(".ka-get").textContent = t("get"); card.querySelector(".ka-x").setAttribute("aria-label", t("close")); }
  if(bar){ bar.setAttribute("aria-label", t("nav")); bar.querySelectorAll("[data-t]").forEach(x => { x.querySelector("span").textContent = t(x.dataset.t); }); } };
txt(); KD.onLang(txt);
})();
