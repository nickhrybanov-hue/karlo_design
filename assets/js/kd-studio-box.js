/* Karlo_design — the box builder inside «My workshop» (studio.html): the «Box» tab shows box.html in embedded mode
   (box.html?embed=1: only its builder, see the head of box.html) in place of the studio builder, so the child never
   leaves the page. box.html itself stays the same in «I'm a creator». The frame reports its height (kd-box-h) and a
   saved work (kd-box-added); the work was written by the frame into the same storage, so the page reloads at #me. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
let frame = null, on = false;
function host(){
  if(frame) return frame;
  frame = document.createElement("iframe");
  frame.className = "st-boxf"; frame.title = "Box"; frame.setAttribute("loading", "eager");
  const b = $("#stBuilder"); b.after(frame);
  return frame;
}
/* hash: "#s=…" to reopen a saved box (the parent's «Change»), else a new box */
function open(hash){
  const f = host(), lang = (window.KD && KD.lang) || "en";
  const src = "box.html?embed=1&lang=" + encodeURIComponent(lang) + (hash || "");
  if(!on || hash || !f.src) f.src = src;
  on = true;
  $("#stBuilder").hidden = true; f.hidden = false;
  document.querySelectorAll(".st-tab").forEach(t => { const me = t.classList.contains("st-tab-go"); t.classList.toggle("on", me); t.setAttribute("aria-selected", me); });
  const mk = $("#make"); if(mk) mk.scrollIntoView({behavior:window.KD && KD.reduce && KD.reduce.matches ? "auto" : "smooth", block:"start"});
}
function close(){
  if(!on) return; on = false;
  $("#stBuilder").hidden = false; if(frame) frame.hidden = true;
  const g = $(".st-tab-go"); if(g){ g.classList.remove("on"); g.setAttribute("aria-selected", "false"); }
}
/* capture: before the page-transition handler of site.js takes the link away to box.html */
document.addEventListener("click", e => {
  if(e.target.closest(".st-tab-go")){ e.preventDefault(); e.stopImmediatePropagation(); open(); return; }
  if(e.target.closest(".st-tab[data-k]")) close();
}, true);
addEventListener("message", e => {
  if(e.origin !== location.origin || !frame || e.source !== frame.contentWindow || !e.data) return;
  if(e.data.kd === "box-h") frame.style.height = Math.max(480, Math.min(4000, +e.data.h || 0)) + "px";
  if(e.data.kd === "box-added"){ location.hash = "me"; location.reload(); }
});
window.KDStudioBox = {open, close};
})();
