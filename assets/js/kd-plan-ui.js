/* Karlo_design — «📐 Cutting sheet with numbers and assembly guide» under the studio 3D view (studio.html, lab.html).
   Folded by default (phones): opened → the sheets with big blue part numbers, then one card per step: a picture of the model
   built so far with the new parts glowing gold and their numbers on them, and one or two short sentences a child can follow. */
(() => {
"use strict";
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
let box = null, gen = 0, tmr = 0;
function mount(){
  if(box || !$("#stPrice")) return box;
  box = document.createElement("details"); box.className = "kp"; box.id = "kpPlan";
  box.innerHTML = `<summary class="kp-sum"></summary><div class="kp-in"><h3 class="kp-h kp-sh"></h3><p class="kp-note"></p><div class="kp-sheets"></div><h3 class="kp-h kp-st"></h3><ol class="kp-steps"></ol></div>`;
  $("#stPrice").after(box);
  box.addEventListener("toggle", () => { if(box.open) draw(); });
  return box;
}
function draw(){
  const m = window.STUDIO && STUDIO.model; if(!mount() || !m || !window.KDPlan) return;
  const L = KDPlan.TX[KD.lang] || KDPlan.TX.en;
  $(".kp-sum", box).textContent = L.sum;
  if(!box.open) return;
  const my = ++gen, pl = KDPlan.plan(m, KD.lang);
  $(".kp-sh", box).textContent = L.sheet; $(".kp-st", box).textContent = L.title; $(".kp-note", box).textContent = L.note;
  const sv = STUDIO.sheetSvg ? STUDIO.sheetSvg() : [];
  $(".kp-sheets", box).innerHTML = (Array.isArray(sv) ? sv : [sv]).map(s => `<figure class="kp-sheet">${s}</figure>`).join("");
  const done = [];
  $(".kp-steps", box).innerHTML = pl.steps.map((s, k) => {
    const nos = [...new Set(s.parts.map(i => pl.no[i]))].sort((a, b) => a - b);
    return `<li class="kp-step${s.kind === "done" ? " kp-done" : ""}" data-k="${k}"><div class="kp-pic"><span class="kp-wait">${esc(L.wait)}</span></div>
      <div class="kp-tx"><b>${esc(L.step.replace("{n}", k + 1))}${s.unit ? " · " + esc(L.unit) : ""}</b><p>${esc(s.text)}</p>
      ${nos.length ? `<div class="kp-nos" aria-label="${esc(L.parts)}">${nos.map(n => `<i>${n}</i>`).join("")}</div>` : ""}</div></li>`;
  }).join("");
  if(!window.KDR || !KDR.ok || !KDR.shot) return;
  const look = STUDIO.look || {}, all = m.parts.map((p, i) => i);
  /* the pictures one after another, newest model only: a slider moved meanwhile starts a new round */
  (async () => {
    for(let k = 0; k < pl.steps.length; k++){
      if(my !== gen) return;
      const s = pl.steps[k], show = s.kind === "done" ? all : done.slice(), hl = s.kind === "done" ? [] : s.parts;
      let r = null; try{ r = await KDR.shot(m, {show, hl, w:640, h:440, wood:look.wood, wheel:look.wheel}); }catch(e){ r = null; }
      s.parts.forEach(i => done.push(i));
      if(my !== gen) return;
      const pic = $(`.kp-step[data-k="${k}"] .kp-pic`, box); if(!pic) continue;
      pic.innerHTML = r ? `<img src="${r.url}" alt="" width="${r.w}" height="${r.h}">` + r.pts.map(p => `<span class="kp-n" style="left:${(p.x / r.w * 100).toFixed(1)}%;top:${(p.y / r.h * 100).toFixed(1)}%">${pl.no[p.i]}</span>`).join("") : "";
    }
  })();
}
const later = () => { clearTimeout(tmr); tmr = setTimeout(draw, 500); };
document.addEventListener("st:model", () => { mount(); later(); });
if(window.KD && KD.onLang) KD.onLang(later);
})();
