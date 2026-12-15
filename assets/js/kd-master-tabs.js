/* Karlo_design — the three parts of the master's cabinet (master.html): «Заказы мастерской» (#orders, kd-orders.js),
   «Мои ученики» (#students, master.js — also #u=<uid>), «Лаборатория Карло» (#lab, kd-master-ai.js frames lab.html).
   Shown to the master only (KDC.admin); the sign-in screens stay as they were. The chosen tab: html class mt-<tab>, event «mt:tab». */
(() => {
"use strict";
const TABS = ["orders", "students", "lab"], H = document.documentElement;
let tab = "";
function fromHash(){
  const h = location.hash.slice(1);
  if(/^u=/.test(h) || h === "students") return "students";
  if(h === "lab" || h === "ai") return "lab";
  if(h === "orders") return "orders";
  return "";
}
function set(t, push){
  if(!TABS.includes(t)) t = "orders";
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
  if(ok){ let s = ""; try{ s = localStorage.getItem("kd_mt_tab") || ""; }catch(e){} set(fromHash() || s || "orders"); }
}
document.addEventListener("click", e => {
  const a = e.target.closest("#mtTabs .mt-tab"); if(!a) return;
  e.preventDefault(); set(a.dataset.t, true);
});
addEventListener("popstate", () => { const t = fromHash(); if(H.classList.contains("mt-on") && t && t !== tab) set(t); });
document.addEventListener("kdc:change", show);
document.addEventListener("DOMContentLoaded", () => { show(); if(window.KDC && KDC.ready) KDC.ready.then(show); });
})();
