/* Karlo_design — pictures on the studio choices (owner: «больше визуала»): every builder tab and every «type / scene / style» chip
   shows a small 3D render of that very model (KDR.render, the same parts as the laser file), drawn one after another in the
   background and cached; the chips stay plain text until their picture is there (and when there is no WebGL). */
(() => {
"use strict";
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const FIELDS = ["type", "scene", "style", "shape"];
const READY = ["lamp", "car", "moto", "bike", "dino", "plane", "tree", "house", "tank", "ship", "room", "park", "blaster", "track", "stadium", "loco", "cryptex", "vinci", "beat", "flyer", "stand", "shelf", "feeder", "tray", "figure", "keyholder", "frame", "puzzle", "gears", "orb"];   /* pictures made beforehand: tests/kits/pictures.cjs */
let round = 0, tmr = 0;
const defaults = k => (window.STM && STM.defaults) ? STM.defaults(k) : {};
async function paint(){
  $$(".st-tab[data-k]").forEach(b => { if(b.querySelector(".cp-img") || !READY.includes(b.dataset.k)) return; const im = new Image(); im.className = "cp-img"; im.alt = ""; im.width = 220; im.height = 165; im.decoding = "async"; im.loading = "lazy"; im.sizes = "250px"; im.srcset = `assets/img/kits/${b.dataset.k}-s.webp 220w, assets/img/kits/${b.dataset.k}.webp 900w`; im.src = `assets/img/kits/${b.dataset.k}-s.webp`; b.classList.add("cp-has"); b.prepend(im); });
  if(!window.KDR || !KDR.ok || !window.STUDIO || !window.STM) return;
  const my = ++round, kind = STUDIO.kind, P = STUDIO.params || {}, jobs = [];
  $$(".st-tab[data-k]").forEach(b => { if(!b.querySelector(".cp-img") && STM.KINDS[b.dataset.k]) jobs.push({el:b, kind:b.dataset.k, params:defaults(b.dataset.k), tab:true}); });
  if(!document.documentElement.classList.contains("dk-box")) FIELDS.forEach(f => $$(`#stCtl [data-f="${f}"] input[type=radio]`).forEach(inp => {
    const lab = inp.closest("label"); if(!lab || lab.querySelector(".cp-img")) return;
    jobs.push({el:lab, kind, params:Object.assign(defaults(kind), {wood:P.wood, wheel:P.wheel, [f]:inp.value})});
  }));
  for(const j of jobs){
    if(my !== round) return;
    const key = "cp|" + j.kind + "|" + JSON.stringify(j.params);
    let url = null; try{ url = await KDR.render({go:"kit", kind:j.kind, params:j.params, key}, {w:220, h:165}); }catch(e){ url = null; }
    if(!url || my !== round || !j.el.isConnected || j.el.querySelector(".cp-img")) continue;
    const im = new Image(); im.className = "cp-img"; im.alt = ""; im.width = 220; im.height = 165; im.src = url; im.decoding = "async";
    j.el.classList.add("cp-has"); j.el.prepend(im);
  }
}
const later = () => { clearTimeout(tmr); tmr = setTimeout(paint, 700); };
document.addEventListener("st:model", later);
document.addEventListener("kdr:ready", later); paint();
})();
