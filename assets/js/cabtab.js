/* Karlo_design — Workshop: the side tab «My achievements» that leads to the student's cabinet (cabinet.html) */
(() => {
"use strict";
const box = document.getElementById("cbt"); if(!box) return;
const btn = document.getElementById("cbtBtn"), pop = document.getElementById("cbtPop");
const set = open => { pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); box.classList.toggle("open", open); };
btn.addEventListener("click", e => { e.stopPropagation(); set(pop.hidden); });
document.addEventListener("click", e => { if(!box.contains(e.target)) set(false); });
document.addEventListener("keydown", e => { if(e.key === "Escape" && !pop.hidden){ set(false); btn.focus(); } });
setTimeout(() => box.classList.add("in"), 1400);   /* slides in after the page curtain */
})();
