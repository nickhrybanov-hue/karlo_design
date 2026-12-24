/* the box builder: the picture stays while the settings move (kd-stick.js) */
(() => {
if(!window.KDStick) return; const $ = q => document.querySelector(q), c = $(".bx-ctrl"), p = document.getElementById("bxPanes");
const s = KDStick({stage:document.getElementById("bxStage"), tabs:$(".bx-tabs"), ctrl:c, off:() => document.body.classList.contains("bx-editor")});
c.addEventListener("click", e => { if(e.target.closest(".bx-tabs button,.bx-step button")) setTimeout(() => s.toPanel(p), 60); });
})();
