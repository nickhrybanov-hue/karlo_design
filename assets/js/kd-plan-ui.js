/* Karlo_design — «📐 Cutting sheet with numbers and assembly guide» under the studio 3D view (studio.html, lab.html).
   Folded by default (phones): opened → the sheets with big blue part numbers, then one card per step: a picture of the model
   built so far, the new part flying to its place, its number beside it, and one or two short sentences a child can follow.
   One step at a time with big buttons; the step is remembered; «All steps» is the list by units. */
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
const poses = m => KDFit.phases(m, 4);   /* at rest, every door open and every wheel turned; machines with rods: four places of one turn */
/* the check runs in the background thread (kd-work.js); null = not known yet, the line appears when it is */
let asked = null;
function fit(m, no){
  if(fitM === m) return fitR && {n:fitR.n, bad:fitR.pairs.map(([a, b]) => [no(a), no(b)].sort((u, v) => u - v)).filter((x, i, A) => A.findIndex(y => y.join() === x.join()) === i)};
  if(asked === m || !window.KDFit) return null; asked = m;
  const here = () => { const bad = []; poses(m).forEach(ps => KDFit.check(m, {poses:ps, step:1, only:KDFit.movers(m, ps)}).clashes.forEach(c => { const a = m.parts.findIndex(p => p.name === c.a), b = m.parts.findIndex(p => p.name === c.b); if(a >= 0 && b >= 0) bad.push([a, b]); })); return {n:m.parts.length, bad}; };
  const S = STUDIO, W = window.KDWork, put = r => { if(!r || STUDIO.model !== m) return; fitM = m; fitR = {n:r.n, pairs:r.bad}; line(); };
  if(W && W.ok(S.kind)) W.fit(S.kind, Object.assign({}, S.params, {lang:KD.lang})).then(put, () => { try{ put(here()); }catch(e){} });
  else setTimeout(() => { if(STUDIO.model === m) try{ put(here()); }catch(e){} }, 300);
  return null;
}
function mount(){
  if(box || !$("#stPrice")) return box;
  box = document.createElement("details"); box.className = "kp"; box.id = "kpPlan";
  box.innerHTML = `<summary class="kp-sum"></summary><div class="kp-in"><h3 class="kp-h kp-sh"></h3><p class="kp-note"></p><p class="kp-fit" hidden></p><div class="kp-sheets"></div><h3 class="kp-h kp-st"></h3><div class="kp-steps"></div></div>`;
  $("#stPrice").after(box);
  box.addEventListener("toggle", () => { if(box.open) draw(); else { stop(); document.body.classList.remove("kp-on"); } });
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
/* ---------- the guide, one step on the screen at a time: the part flies to its place, big «Next» ---------- */
let pl = null, sess = null, at = 0, play = 0, shown = null, lang = "", want = null, eye = null;
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches, LS = m => "kd_step_" + (m.kind || "") + "_" + m.parts.length + "_u2";
function sheets(){ if(!box || !window.STUDIO || !STUDIO.model) return;
  /* the laboratory: the same sheets as the plan and the files (its ply, sheet size, close layout), or «sheet 5» here is sheet 4 there */
  const C = window.KDCut && KDCut.lab, cm = C && C.model(), sv = cm ? KDSheet.svg(cm, {preview:true, sheet:C.size(), kind:STUDIO.kind}) : STUDIO.sheetSvg ? STUDIO.sheetSvg() : [];
  $(".kp-sheets", box).innerHTML = (Array.isArray(sv) ? sv : [sv]).map(s => `<figure class="kp-sheet">${s}</figure>`).join("");
  if(window.KDPartFind){ if(!box.kdFind) $(".kp-sheets", box).before(box.kdFind = KDPartFind.bar({root:() => $(".kp-sheets", box)})); box.kdFind.kdDraw(); }
}
/* the ply, the sheet or the close layout was changed in the card of the files */
let st = 0; const again = () => { clearTimeout(st); st = setTimeout(() => { if(box && box.open && shown) sheets(); }, 250); };
document.addEventListener("kd:cut", again); document.addEventListener("change", e => { if(e.target.closest && e.target.closest(".kcut")) again(); });
function draw(){
  const m = window.STUDIO && STUDIO.model; if(!mount() || !m || !window.KDPlan) return;
  const L = KDPlan.TX[KD.lang] || KDPlan.TX.en; line();
  if(!box.open){ stop(); document.body.classList.remove("kp-on"); return; }
  /* the order is worked out in the background thread: a phone needs seconds for a big machine */
  if(!KDPlan.ready(m) && window.KDWork && KDWork.guide && KDWork.ok(STUDIO.kind)){ if(want === m) return; want = m; stop(); $(".kp-steps", box).innerHTML = `<p class="kp-load">${esc(L.wait)}</p>`;
    KDWork.guide(STUDIO.kind, Object.assign({}, STUDIO.params, {lang:KD.lang})).then(r => { if(r && r.n === m.parts.length) KDPlan.prime(m, r.b); }).catch(() => 0).then(() => { if(want === m) want = null; if(!KDPlan.ready(m)) KDPlan.build(m); if(STUDIO.model === m) draw(); }); return; }
  if(sess && shown === m && lang === KD.lang && $(".kp-one", box)){ if(!play) show(); return; }   /* the same model told again: the child stays where they are */
  lang = KD.lang; const my = ++gen; stop(); pl = KDPlan.plan(m, KD.lang); if(shown !== m){ shown = m; at = 0; try{ at = Math.min(pl.steps.length - 1, +localStorage.getItem(LS(m)) || 0); }catch(e){} }
  $(".kp-sh", box).textContent = L.sheet; $(".kp-st", box).textContent = L.title; $(".kp-note", box).textContent = L.note;
  sheets();
  $(".kp-steps", box).innerHTML = `<div class="kp-one">
      <div class="kp-hd"><b class="kp-t"></b><span class="kp-c"></span></div>
      <div class="kp-bar" aria-hidden="true"><i></i></div>
      <div class="kp-pic"><canvas width="960" height="660" aria-hidden="true"></canvas><div class="kp-ov"></div><span class="kp-wait">${esc(L.wait)}</span></div>
      <div class="kp-piles" hidden></div>
      <div class="kp-go"><button type="button" class="kp-b" data-go="-1">${esc(L.prev)}</button><button type="button" class="kp-b kp-re" data-go="0" aria-label="${esc(L.again)}" title="${esc(L.again)}">↻</button><button type="button" class="kp-b kp-nx" data-go="1">${esc(L.next)}</button></div>
      <div class="kp-tx" aria-live="polite"><p></p><div class="kp-nos" aria-label="${esc(L.parts)}"></div></div>
      <p class="kp-hint">${esc(L.hint)}</p></div>
    <details class="kp-all"><summary>${esc(L.all)}: ${pl.steps.length}</summary><ol></ol></details>`;
  let last = null, h = ""; pl.steps.forEach((s, k) => { if(s.title !== last){ last = s.title; if(s.title) h += `<li class="kp-g">${esc(s.title)}${s.sub ? " · " + esc(s.sub) : ""}</li>`; } h += `<li><button type="button" data-step="${k}"><i>${k + 1}</i><span>${esc(s.text)}</span></button></li>`; });
  $(".kp-all ol", box).innerHTML = h;
  /* while the guide fills the screen, the page's floating menu and helper step aside: they lay over the words on a phone */
  if(eye) eye.disconnect(); if(window.IntersectionObserver){ eye = new IntersectionObserver(e => document.body.classList.toggle("kp-on", e[e.length - 1].isIntersecting && box.open), {rootMargin:"-45% 0px -45% 0px"}); eye.observe($(".kp-one", box)); }
  step(at, true); document.dispatchEvent(new CustomEvent("kp:draw"));   /* the camera helper (kd-finder.js) puts its button here */
  const old = sess; sess = null; if(old) old.drop();
  if(!window.KDR || !KDR.ok || !KDR.guide) return;
  const look = STUDIO.look || {};
  KDR.guide(m, {wood:look.wood, wheel:look.wheel}).then(g => { if(my !== gen || !box.open){ g.drop(); return; } sess = g; show(); }, () => {});
}
function stop(){ cancelAnimationFrame(play); play = 0; }
function step(k, quiet){
  if(!pl) return; at = Math.max(0, Math.min(pl.steps.length - 1, k)); const L = pl.tx, s = pl.steps[at]; try{ localStorage.setItem(LS(STUDIO.model), at); }catch(e){}
  const nos = [...new Set(s.parts.map(i => pl.no[i]))].sort((a, b) => a - b), p = $(".kp-one", box);
  $(".kp-t", p).textContent = s.title || L.step.replace("{n}", at + 1); $(".kp-c", p).textContent = L.step.replace("{n}", L.of.replace("{a}", at + 1).replace("{b}", pl.steps.length));
  $(".kp-bar i", p).style.width = (at + 1) / pl.steps.length * 100 + "%"; $(".kp-tx p", p).textContent = s.text; $(".kp-nos", p).innerHTML = nos.map(n => `<i>${n}</i>`).join("");
  p.classList.toggle("kp-unit", !!s.node); p.classList.toggle("kp-done", s.kind === "done"); $("[data-go='-1']", p).disabled = !at; $("[data-go='1']", p).disabled = at === pl.steps.length - 1; $(".kp-hint", p).hidden = ["done", "base", "scheme", "sort"].includes(s.kind);
  const pil = $(".kp-piles", p), so = s.kind === "sort" && !!window.KDPiles; pil.hidden = !so; $(".kp-pic", p).hidden = so; p.classList.toggle("kp-sort", so); pil.innerHTML = so ? `<p class="kp-plt">${esc(s.text)}</p>` + KDPiles.html(STUDIO.model, pl, s) : "";
  box.querySelectorAll(".kp-all [data-step]").forEach(b => b.classList.toggle("on", +b.dataset.step === at));
  if(!quiet) show();
}
/* hold with numbers and the arrow → the part goes in → hold; three times, then it waits with the arrow */
function show(){
  stop(); if(!sess || !pl) return; const s = pl.steps[at]; if(s.kind === "sort") return; const cv = $(".kp-pic canvas", box), ov = $(".kp-ov", box), cx = cv.getContext("2d"), r = sess.set(s, 960, 660, 92); $(".kp-wait", box).hidden = true;
  ov.innerHTML = sess.over(r, i => pl.no[i]); ov.style.opacity = 1; sess.draw(cx, r.arrows.length || s.fan ? 0 : 1); if(!r.arrows.length || calm()) return;
  const t0 = performance.now(), A = 1700, B = 1300, C = 1100, T = A + B + C; let was = 0;
  const tick = now => { if(!sess || !box.open) return; const e = now - t0, n = Math.floor(e / T), u = e % T; if(n > 2){ sess.draw(cx, 0); ov.style.opacity = 1; play = 0; return; }
    const v = u < A ? 0 : u < A + B ? (u - A) / B : 1; ov.style.opacity = v ? 0 : 1; if(v !== was){ sess.draw(cx, v); was = v; } play = requestAnimationFrame(tick); };
  play = requestAnimationFrame(tick);
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("#kpPlan [data-go], #kpPlan [data-step]"); if(!b) return; const go = b.dataset.go;
  if(go === "0") show(); else if(go) step(at + +go); else { step(+b.dataset.step); }
  const o = $(".kp-one", box), y = o.getBoundingClientRect(); if(b.dataset.step || y.top < 60 || y.top > innerHeight * .5) o.scrollIntoView({block:"start", behavior:calm() ? "auto" : "smooth"}); });
/* for other helpers (the camera that finds a part): open the guide at a step; which step is on the screen */
window.KDGuide = {go(k){ if(!mount()) return; at = k; if(!box.open) box.open = true; else step(k); const o = $(".kp-one", box); if(o) o.scrollIntoView({block:"start"}); try{ localStorage.setItem(LS(STUDIO.model), k); }catch(e){} }, open(){ if(!mount()) return; const see = () => { const o = $(".kp-one", box); if(o) o.scrollIntoView({block:"start"}); }; if(shown === STUDIO.model && $(".kp-one", box)){ box.open = true; see(); } else { document.addEventListener("kp:draw", () => setTimeout(see, 60), {once:true}); if(box.open) draw(); else box.open = true; } },   /* at the step the child stopped at */
  get at(){ return at; }, get plan(){ return pl; }, get box(){ return box; }};
document.addEventListener("visibilitychange", () => { if(document.hidden) stop(); });
const later = () => { clearTimeout(tmr); tmr = setTimeout(draw, 500); };
document.addEventListener("st:model", () => { mount(); later(); });
document.addEventListener("kdr:ready", () => { if(box && box.open) draw(); });   /* the 3D came after the guide was opened (kd-3d.js) */
if(window.KD && KD.onLang) KD.onLang(later);
})();
