/* Karlo_design — «Карло админ»: the blocks of the master's page (master.html): «Обзор» (#overview), «Настройки» (#settings),
   «Инструменты» (#tools) — kd-admin.js; and: «Заказы мастерской» (#orders, kd-orders.js),
   «Мои ученики» (#students, master.js — also #u=<uid>), «Лаборатория Карло» (#lab, kd-master-ai.js frames lab.html).
   Shown to the master only (KDC.admin); the sign-in screens stay as they were. The chosen tab: html class mt-<tab>, event «mt:tab». */
(() => {
"use strict";
const TABS = ["overview", "visits", "scout", "photos", "orders", "students", "lab", "check", "helpers", "pages", "settings", "tools", "safe"], H = document.documentElement;
let tab = "";
function fromHash(){
  const h = location.hash.slice(1);
  if(/^u=/.test(h) || h === "students") return "students";
  if(h === "lab" || h === "ai") return "lab";
  if(TABS.includes(h)) return h;
  return "";
}
function set(t, push){
  if(!TABS.includes(t)) t = "overview";
  tab = t;
  TABS.forEach(x => H.classList.toggle("mt-" + x, x === t));
  document.querySelectorAll("#mtTabs .mt-tab").forEach(a => { const on = a.dataset.t === t; a.classList.toggle("on", on); if(on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  try{ localStorage.setItem("kd_mt_tab", t); }catch(e){}
  if(push && fromHash() !== t) history.pushState(null, "", "#" + t);
  document.dispatchEvent(new CustomEvent("mt:tab", {detail:t}));
}
function show(){
  const ok = !!(window.KDC && KDC.user && KDC.admin), nav = document.getElementById("mtTabs");
  if(nav) nav.hidden = !ok;
  H.classList.toggle("mt-on", ok);
  if(ok){ let s = ""; try{ s = localStorage.getItem("kd_mt_tab") || ""; }catch(e){} set(fromHash() || s || "overview"); }
}
document.addEventListener("click", e => {
  const a = e.target.closest("#mtTabs .mt-tab"); if(!a) return;
  e.preventDefault(); set(a.dataset.t, true); top();
});
const follow = () => { const t = fromHash(); if(H.classList.contains("mt-on") && t && t !== tab){ set(t); top(); } };
addEventListener("popstate", follow); addEventListener("hashchange", follow);
/* a new block starts at the top of the content, not where the last one was scrolled to */
function top(){ const k = document.getElementById("ka"); if(k && k.getBoundingClientRect().top < 0) k.scrollIntoView({block:"start"}); }
document.addEventListener("kdc:change", show);
document.addEventListener("DOMContentLoaded", () => { show(); if(window.KDC && KDC.ready) KDC.ready.then(show); });
})();
