/* Karlo_design — the AI design search inside the master's cabinet (master.html).
   Shown only to the master (KDC.admin): the same search as «Лаборатория Карло» (lab.html), embedded as lab.html?embed=1
   (only the search and the editor). The frame reports its height (kd lab-h); lab.html stays a page of its own too. */
(() => {
"use strict";
let frame = null;
function show(){
  const sec = document.getElementById("ai"), box = document.getElementById("msAiF"); if(!sec || !box) return;
  const ok = !!(window.KDC && KDC.user && KDC.admin);
  sec.hidden = !ok;
  if(ok && !frame && document.documentElement.classList.contains("mt-lab")){   /* the heavy lab loads only when its tab is opened */
    frame = document.createElement("iframe"); frame.allow = "fullscreen; camera; xr-spatial-tracking";
    frame.title = "Поиск с ИИ: 10 вариантов"; frame.loading = "eager";
    frame.src = "lab.html?embed=1&lang=ru";
    box.appendChild(frame);
  }
  if(!ok && frame){ frame.remove(); frame = null; }
}
addEventListener("message", e => {
  if(e.origin !== location.origin || !frame || e.source !== frame.contentWindow || !e.data || e.data.kd !== "lab-h") return;
  frame.style.height = Math.max(520, Math.min(9000, +e.data.h || 0)) + "px";
});
document.addEventListener("kdc:change", show);
document.addEventListener("mt:tab", show);
document.addEventListener("DOMContentLoaded", () => { show(); if(window.KDC && KDC.ready) KDC.ready.then(show); });
})();
