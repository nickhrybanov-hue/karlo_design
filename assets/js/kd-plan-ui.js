/* Karlo_design — «📐 Cutting sheet with numbers and assembly guide» under the studio 3D view (studio.html, lab.html).
   Folded by default (phones): opened → the sheets with big blue part numbers, then one card per step: a picture of the model
   built so far with the new parts glowing gold and their numbers on them, and one or two short sentences a child can follow. */
(() => {
"use strict";
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
let box = null, gen = 0, tmr = 0, fitM = null, fitR = null;
/* the assembly check (kd-fit.js): every part's wood against every other part, at rest and with each moving unit turned */
const FT = {
  ru:{and:"и", ok:"🔍 Проверка сборки: деталей {n}, все сходятся, ничего не заходит друг в друга ✓", bad:"⚠️ Проверка сборки: детали {l} заходят друг в друга — покажи мастеру, он поправит", ok_s:"✓ проверено"},
  uk:{and:"і", ok:"🔍 Перевірка збирання: деталей {n}, усі сходяться, ніщо не заходить одне в одне ✓", bad:"⚠️ Перевірка збирання: деталі {l} заходять одна в одну — покажи майстрові, він виправить", ok_s:"✓ перевірено"},
  en:{and:"and", ok:"🔍 Assembly check: all {n} parts fit, nothing goes into anything else ✓", bad:"⚠️ Assembly check: parts {l} go into each other — show the master, he will fix it", ok_s:"✓ checked"},
  fi:{and:"ja", ok:"🔍 Kokoamistarkistus: kaikki {n} osaa sopivat, mikään ei mene toisen sisään ✓", bad:"⚠️ Kokoamistarkistus: osat {l} menevät toistensa sisään — näytä mestarille, hän korjaa", ok_s:"✓ tarkistettu"}
};
function poses(m){   /* at rest, and with every door/lid open and every wheel turned */
  const all = {}, mv = m.moves || {};
  Object.keys(mv).forEach(k => { const v = mv[k]; if(v.spin) all[k] = Math.PI / 3 * (typeof v.spin === "number" ? v.spin : 1); else if(typeof v.open === "number") all[k] = v.open; });
  return Object.keys(all).length ? [{}, all] : [{}];
}
/* the check runs in the background thread (kd-work.js); null = not known yet, the line appears when it is */
let asked = null;
function fit(m, no){
  if(fitM === m) return fitR && {n:fitR.n, bad:fitR.pairs.map(([a, b]) => [no(a), no(b)].sort((u, v) => u - v)).filter((x, i, A) => A.findIndex(y => y.join() === x.join()) === i)};
  if(asked === m || !window.KDFit) return null; asked = m;
  const here = () => { const bad = []; poses(m).forEach(ps => KDFit.check(m, {poses:ps, step:1}).clashes.forEach(c => { const a = m.parts.findIndex(p => p.name === c.a), b = m.parts.findIndex(p => p.name === c.b); if(a >= 0 && b >= 0) bad.push([a, b]); })); return {n:m.parts.length, bad}; };
  const S = STUDIO, W = window.KDWork, put = r => { if(!r || STUDIO.model !== m) return; fitM = m; fitR = {n:r.n, pairs:r.bad}; line(); };
  if(W && W.ok(S.kind)) W.fit(S.kind, Object.assign({}, S.params, {lang:KD.lang})).then(put, () => { try{ put(here()); }catch(e){} });
  else setTimeout(() => { if(STUDIO.model === m) try{ put(here()); }catch(e){} }, 300);
  return null;
}
function mount(){
  if(box || !$("#stPrice")) return box;
  box = document.createElement("details"); box.className = "kp"; box.id = "kpPlan";
  box.innerHTML = `<summary class="kp-sum"></summary><div class="kp-in"><h3 class="kp-h kp-sh"></h3><p class="kp-note"></p><p class="kp-fit" hidden></p><div class="kp-sheets"></div><h3 class="kp-h kp-st"></h3><ol class="kp-steps"></ol></div>`;
  $("#stPrice").after(box);
  box.addEventListener("toggle", () => { if(box.open) draw(); });
  return box;
}
function line(){
  const m = window.STUDIO && STUDIO.model; if(!box || !m) return; let nos = null;
  const L = KDPlan.TX[KD.lang] || KDPlan.TX.en, F = FT[KD.lang] || FT.en, fr = fit(m, i => (nos = nos || KDPlan.plan(m, KD.lang).no)[i]);
  $(".kp-sum", box).textContent = L.sum + (fr && !fr.bad.length ? " · " + F.ok_s : "");
  const fe = $(".kp-fit", box);
  if(fe){ /* a found clash is for the master (lab): the children see the line only when everything fits */
    const lab = /lab(\.html)?$/.test(location.pathname); fe.hidden = !fr || (!!fr.bad.length && !lab); if(fr){ fe.classList.toggle("kp-bad", !!fr.bad.length);
    fe.textContent = fr.bad.length ? F.bad.replace("{l}", fr.bad.slice(0, 4).map(x => x.join(" " + (F.and || "&") + " ")).join(", ")) : F.ok.replace("{n}", fr.n); } }
}
function draw(){
  const m = window.STUDIO && STUDIO.model; if(!mount() || !m || !window.KDPlan) return;
  const L = KDPlan.TX[KD.lang] || KDPlan.TX.en; line();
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
      let r = null; try{ r = await KDR.shot(m, {show, hl, w:640, h:440, pad:64, wood:look.wood, wheel:look.wheel}); }catch(e){ r = null; }
      s.parts.forEach(i => done.push(i));
      if(my !== gen) return;
      const pic = $(`.kp-step[data-k="${k}"] .kp-pic`, box); if(!pic) continue;
      pic.innerHTML = r ? `<img src="${r.url}" alt="" width="${r.w}" height="${r.h}">` + KDR.callouts(r, i => pl.no[i]) : "";
    }
  })();
}
const later = () => { clearTimeout(tmr); tmr = setTimeout(draw, 500); };
document.addEventListener("st:model", () => { mount(); later(); });
document.addEventListener("kdr:ready", () => { if(box && box.open) draw(); });   /* the 3D came after the guide was opened (kd-3d.js) */
if(window.KD && KD.onLang) KD.onLang(later);
})();
