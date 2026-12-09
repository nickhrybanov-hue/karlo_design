/* Karlo_design — home page «Quick service choice» as a slider.
   One service per slide (swipe, or the joystick rail with 7 notches: the service under the knob shows at once),
   a molecular neural net glows behind and flashes on each change (tick + vibration).
   «Order» (or a tap on the slide) opens the order window with the service filled in; the owner gets the Russian name. */
(() => {
"use strict";
const root = document.getElementById("sj"); if(!root || !window.KD) return;
const $ = (s, el) => (el || root).querySelector(s);
const RU = ["Изделия ручной работы","Лазерная гравировка","Лазерная резка","Индивидуальный дизайн","Персональные подарки","Оригинальные деревянные конструкции","Дизайн и прототипирование"];
const N = RU.length;
KD.page({
  en:{sj_l:["Handmade products","Laser engraving","Laser cutting","Custom designs","Personalised gifts","Original wooden constructions","Design & prototyping"], sj_k:"Quick choice", sj_t:"Choose a <em>service</em>", sj_d:"Swipe or turn the joystick — then order.", sj_go:"Karlo, make it for me", sj_prev:"Previous", sj_next:"Next", sj_knob:"Joystick: drag along the line, arrows also work"},
  fi:{sj_l:["Käsintehdyt tuotteet","Laserkaiverrus","Laserleikkaus","Yksilölliset suunnitelmat","Personoidut lahjat","Omaperäiset puurakenteet","Suunnittelu ja prototyypit"], sj_k:"Nopea valinta", sj_t:"Valitse <em>palvelu</em>", sj_d:"Pyyhkäise tai käännä ohjainta — ja tilaa.", sj_go:"Karlo, tee se minulle", sj_prev:"Edellinen", sj_next:"Seuraava", sj_knob:"Ohjain: vedä viivaa pitkin, myös nuolet toimivat"},
  ru:{sj_l:["Изделия ручной работы","Лазерная гравировка","Лазерная резка","Индивидуальный дизайн","Персональные подарки","Оригинальные деревянные конструкции","Дизайн и прототипирование"], sj_k:"Быстрый выбор", sj_t:"Выберите <em>услугу</em>", sj_d:"Листайте пальцем или джойстиком — и оформляйте.", sj_go:"Карло, сделай для меня", sj_prev:"Назад", sj_next:"Вперёд", sj_knob:"Джойстик: ведите по линии, стрелки тоже работают"},
  uk:{sj_l:["Вироби ручної роботи","Лазерне гравіювання","Лазерне різання","Індивідуальний дизайн","Персональні подарунки","Оригінальні дерев'яні конструкції","Дизайн і прототипування"], sj_k:"Швидкий вибір", sj_t:"Оберіть <em>послугу</em>", sj_d:"Гортайте пальцем або джойстиком — і оформлюйте.", sj_go:"Карло, зроби для мене", sj_prev:"Назад", sj_next:"Вперед", sj_knob:"Джойстик: ведіть по лінії, стрілки теж працюють"}
});

const view = $(".sj-view"), cv = $("canvas", view), cx = cv.getContext("2d"), track = $(".sj-track");
const rail = $(".sj-rail"), knob = $(".sj-knob"), notches = $(".sj-notches"), go = $(".sj-go"), order = $(".sj-order");
const names = () => { const l = KD.t("sj_l"); return Array.isArray(l) && l.length === N ? l : RU; };
const esc = t => String(t).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const num = i => String(i + 1).padStart(2, "0");
let cur = 0;

function render(){
  track.innerHTML = names().map((n, i) => `<button type="button" class="sj-slide" data-i="${i}" aria-label="${esc(n)} — ${esc(KD.t("sj_go"))}"><i>${num(i)} <s>/ ${num(N - 1)}</s></i><b>${esc(n)}</b></button>`).join("");
  notches.innerHTML = names().map((n, i) => `<i style="left:${pos(i) * 100}%"></i>`).join("");
  knob.setAttribute("aria-label", KD.t("sj_knob"));
  mark(); requestAnimationFrame(() => to(cur, true));
}
function mark(){
  track.querySelectorAll(".sj-slide").forEach(b => b.classList.toggle("on", +b.dataset.i === cur));
  notches.querySelectorAll("i").forEach((el, i) => el.classList.toggle("on", i === cur));
  knob.setAttribute("aria-valuenow", cur + 1); knob.setAttribute("aria-valuetext", names()[cur]);
  if(!drag) knobAt(pos(cur));
}
function slideX(i){ const s = track.children[i]; return s ? s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2 : 0; }
let quiet = false, qT = 0;
function to(i, instant){
  i = Math.max(0, Math.min(N - 1, i)); const ch = i !== cur; cur = i; mark();
  quiet = true; clearTimeout(qT); qT = setTimeout(() => quiet = false, instant ? 50 : 450);
  track.scrollTo({left:slideX(i), behavior: instant || KD.reduce ? "auto" : "smooth"});
  if(ch){ tick(i); flash = 1; run(); }
}
track.addEventListener("scroll", () => { if(quiet) return;
  let best = 0, bd = 1e9; for(let i = 0; i < N; i++){ const d = Math.abs(slideX(i) - track.scrollLeft); if(d < bd){ bd = d; best = i; } }
  if(best !== cur){ cur = best; mark(); tick(best); flash = 1; run(); }
}, {passive:true});
track.addEventListener("click", e => { const b = e.target.closest(".sj-slide"); if(!b) return; const i = +b.dataset.i; if(i !== cur) to(i); else choose(); });
order.addEventListener("click", () => choose());

function choose(){
  tick(cur, true); flash = 1.6; run(); root.classList.add("picked");
  setTimeout(() => { root.classList.remove("picked"); go.dataset.svc = RU[cur]; go.dataset.svcl = names()[cur]; go.click(); }, KD.reduce ? 80 : 380);
}

/* --- joystick rail: 7 notches; drag the knob — the service under it shows at once; release snaps to the notch; tap the rail jumps --- */
let drag = false;
const pos = i => .06 + .88 * i / (N - 1);                          /* notch position, 0..1 of the rail */
function knobAt(p){ const w = rail.clientWidth - knob.offsetWidth; knob.style.transform = `translateX(${(p - .06) / .88 * w}px)`; }
function railAt(e){ const r = rail.getBoundingClientRect(), k = knob.offsetWidth;
  const p = Math.max(0, Math.min(1, (e.clientX - r.left - k / 2) / (r.width - k)));
  knobAt(.06 + .88 * p); const i = Math.round(p * (N - 1)); if(i !== cur) to(i); }
rail.addEventListener("pointerdown", e => { e.preventDefault(); drag = true; rail.setPointerCapture(e.pointerId); root.classList.add("drag"); railAt(e); });
rail.addEventListener("pointermove", e => { if(drag) railAt(e); });
const up = () => { if(!drag) return; drag = false; root.classList.remove("drag"); knobAt(pos(cur)); };
rail.addEventListener("pointerup", up); rail.addEventListener("pointercancel", up);
knob.addEventListener("keydown", e => {
  if(e.key === "ArrowRight" || e.key === "ArrowUp"){ e.preventDefault(); to(Math.min(N - 1, cur + 1)); }
  else if(e.key === "ArrowLeft" || e.key === "ArrowDown"){ e.preventDefault(); to(Math.max(0, cur - 1)); }
  else if(e.key === "Home"){ e.preventDefault(); to(0); } else if(e.key === "End"){ e.preventDefault(); to(N - 1); }
  else if(e.key === "Enter"){ e.preventDefault(); choose(); }
});

/* --- the molecular net: neurons stream down from the planet above into the current service and shimmer --- */
let W = 0, H = 0, TOP = 0, flash = 0, raf = 0, vis = false;
const streams = [];
{ let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for(let k = 0; k < 6; k++){ const u = k / 5; streams.push({x0:.42 + u * .16, bend:(u - .5) * .5, x1:.18 + u * .64, y1:.5 + .12 * Math.sin(u * 3.1), sp:.16 + rnd() * .1, ph:rnd()}); }
  for(let k = 0; k < 18; k++) streams.push({atom:true, x:rnd(), y:.25 + rnd() * .75, r:rnd(), ph:rnd() * 6.3}); }
function size(){ const c = cv.getBoundingClientRect(); W = c.width; H = c.height; TOP = H - view.clientHeight;
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
function col(a, t, k){ const h = 34 + 10 * Math.sin(t * 1.3 + k); return `hsla(${h},78%,${62 + 10 * Math.sin(t * 2 + k * 1.7)}%,${a})`; }
function draw(now){
  const t = KD.reduce ? 1 : now / 1000, f = Math.min(1, flash), vh = H - TOP;
  cx.clearRect(0, 0, W, H);
  const pts = [];
  for(const s of streams){
    if(s.atom){ const x = s.x * W + Math.sin(t * .5 + s.ph) * 8, y = TOP + s.y * vh * .9 + Math.cos(t * .4 + s.ph) * 6; pts.push([x, y]);
      cx.fillStyle = col(.25 + .4 * s.r + .3 * f, t, s.ph); cx.beginPath(); cx.arc(x, y, 1 + 1.8 * s.r, 0, 7); cx.fill(); continue; }
    const x0 = s.x0 * W, y0 = 0, x1 = s.x1 * W, y1 = TOP + s.y1 * vh, mx = x0 + s.bend * W * .5, my = TOP * .7;
    cx.strokeStyle = col(.05 + .12 * f, t, s.ph * 6); cx.lineWidth = .7;
    cx.beginPath(); cx.moveTo(x0, y0); cx.quadraticCurveTo(mx, my, x1, y1); cx.stroke();
    for(let k = 0; k < 3; k++){ const u = KD.reduce ? (k + 1) / 4 : (t * s.sp + s.ph + k / 3) % 1, v = 1 - u;
      const px = v * v * x0 + 2 * v * u * mx + u * u * x1, py = v * v * y0 + 2 * v * u * my + u * u * y1;
      cx.fillStyle = col(.15 + .7 * u * (.6 + .4 * f), t, s.ph * 6 + k); cx.beginPath(); cx.arc(px, py, .6 + 1.2 * u, 0, 7); cx.fill(); }
    pts.push([x1, y1]);
  }
  cx.lineWidth = .8;
  for(let a = 0; a < pts.length; a++) for(let b = a + 1; b < pts.length; b++){
    const d = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]); if(d > 56) continue;
    cx.strokeStyle = col((1 - d / 56) * (.07 + .2 * f), t, a * .3); cx.beginPath(); cx.moveTo(pts[a][0], pts[a][1]); cx.lineTo(pts[b][0], pts[b][1]); cx.stroke(); }
  flash = Math.max(0, flash - .025);
  if(!vis){ raf = 0; return; } raf = requestAnimationFrame(draw);
}
const run = () => { if(!raf && W) raf = requestAnimationFrame(draw); };
new IntersectionObserver(es => { vis = es[0].isIntersecting; if(vis) run(); }).observe(view);

/* --- feedback: a short wooden tick and a vibration (iPhone: hidden switch) --- */
let ac = null, hap = null;
function tick(i, big){
  try{ if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(C) ac = new C(); }
    if(ac){ if(ac.state !== "running") ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
      o.type = "triangle"; o.frequency.value = (big ? 330 : 520) * Math.pow(2, i / 12);
      g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(big ? .22 : .1, n + .005); g.gain.exponentialRampToValueAtTime(.0001, n + (big ? .35 : .08));
      o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + .4); }
  }catch(e){}
  try{ if(navigator.vibrate){ navigator.vibrate(big ? 30 : 10); return; }
    if(!matchMedia("(pointer:coarse)").matches) return;
    if(!hap){ hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
      hap.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0";
      hap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hap); }
    hap.click();
  }catch(e){}
}

addEventListener("resize", () => { size(); to(cur, true); run(); });
KD.onLang(render);
size(); render(); run();
})();
