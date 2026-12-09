/* Karlo_design — home page «Quick service choice» as a slider.
   One service per slide (swipe, arrows, or the joystick rail: drag the knob left/right — the further, the faster it flips),
   a molecular neural net glows behind and flashes on each change (tick + vibration).
   «Order» (or a tap on the slide) opens the order window with the service filled in; the owner gets the Russian name. */
(() => {
"use strict";
const root = document.getElementById("sj"); if(!root || !window.KD) return;
const $ = (s, el) => (el || root).querySelector(s);
const RU = ["Изделия ручной работы","Лазерная гравировка","Лазерная резка","Индивидуальный дизайн","Персональные подарки","Оригинальные деревянные конструкции","Дизайн и прототипирование"];
const N = RU.length;
KD.page({
  en:{sj_l:["Handmade products","Laser engraving","Laser cutting","Custom designs","Personalised gifts","Original wooden constructions","Design & prototyping"], sj_k:"Quick choice", sj_t:"Choose a <em>service</em>", sj_d:"Swipe or turn the joystick — then order.", sj_go:"Order", sj_prev:"Previous", sj_next:"Next", sj_knob:"Joystick: drag left or right, arrows also work"},
  fi:{sj_l:["Käsintehdyt tuotteet","Laserkaiverrus","Laserleikkaus","Yksilölliset suunnitelmat","Personoidut lahjat","Omaperäiset puurakenteet","Suunnittelu ja prototyypit"], sj_k:"Nopea valinta", sj_t:"Valitse <em>palvelu</em>", sj_d:"Pyyhkäise tai käännä ohjainta — ja tilaa.", sj_go:"Tilaa", sj_prev:"Edellinen", sj_next:"Seuraava", sj_knob:"Ohjain: vedä vasemmalle tai oikealle, myös nuolet toimivat"},
  ru:{sj_l:["Изделия ручной работы","Лазерная гравировка","Лазерная резка","Индивидуальный дизайн","Персональные подарки","Оригинальные деревянные конструкции","Дизайн и прототипирование"], sj_k:"Быстрый выбор", sj_t:"Выберите <em>услугу</em>", sj_d:"Листайте пальцем или джойстиком — и оформляйте.", sj_go:"Оформить заказ", sj_prev:"Назад", sj_next:"Вперёд", sj_knob:"Джойстик: тяните влево или вправо, стрелки тоже работают"},
  uk:{sj_l:["Вироби ручної роботи","Лазерне гравіювання","Лазерне різання","Індивідуальний дизайн","Персональні подарунки","Оригінальні дерев'яні конструкції","Дизайн і прототипування"], sj_k:"Швидкий вибір", sj_t:"Оберіть <em>послугу</em>", sj_d:"Гортайте пальцем або джойстиком — і оформлюйте.", sj_go:"Оформити замовлення", sj_prev:"Назад", sj_next:"Вперед", sj_knob:"Джойстик: тягніть ліворуч або праворуч, стрілки теж працюють"}
});

const view = $(".sj-view"), cv = $("canvas", view), cx = cv.getContext("2d"), track = $(".sj-track");
const rail = $(".sj-rail"), knob = $(".sj-knob"), dots = $(".sj-dots"), go = $(".sj-go"), order = $(".sj-order");
const names = () => { const l = KD.t("sj_l"); return Array.isArray(l) && l.length === N ? l : RU; };
const esc = t => String(t).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const num = i => String(i + 1).padStart(2, "0");
let cur = 0;

function render(){
  track.innerHTML = names().map((n, i) => `<button type="button" class="sj-slide" data-i="${i}" aria-label="${esc(n)} — ${esc(KD.t("sj_go"))}"><i>${num(i)} <s>/ ${num(N - 1)}</s></i><b>${esc(n)}</b></button>`).join("");
  dots.innerHTML = names().map((n, i) => `<button type="button" data-i="${i}" aria-label="${esc(n)}"></button>`).join("");
  $(".sj-prev").setAttribute("aria-label", KD.t("sj_prev")); $(".sj-next").setAttribute("aria-label", KD.t("sj_next"));
  knob.setAttribute("aria-label", KD.t("sj_knob"));
  mark(); requestAnimationFrame(() => to(cur, true));
}
function mark(){
  track.querySelectorAll(".sj-slide").forEach(b => b.classList.toggle("on", +b.dataset.i === cur));
  dots.querySelectorAll("button").forEach(b => b.setAttribute("aria-current", +b.dataset.i === cur ? "true" : "false"));
}
function slideX(i){ const s = track.children[i]; return s ? s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2 : 0; }
let quiet = false, qT = 0;
function to(i, instant){
  i = (i + N) % N; const ch = i !== cur; cur = i; mark();
  quiet = true; clearTimeout(qT); qT = setTimeout(() => quiet = false, instant ? 50 : 450);
  track.scrollTo({left:slideX(i), behavior: instant || KD.reduce ? "auto" : "smooth"});
  if(ch){ tick(i); flash = 1; run(); }
}
track.addEventListener("scroll", () => { if(quiet) return;
  let best = 0, bd = 1e9; for(let i = 0; i < N; i++){ const d = Math.abs(slideX(i) - track.scrollLeft); if(d < bd){ bd = d; best = i; } }
  if(best !== cur){ cur = best; mark(); tick(best); flash = 1; run(); }
}, {passive:true});
track.addEventListener("click", e => { const b = e.target.closest(".sj-slide"); if(!b) return; const i = +b.dataset.i; if(i !== cur) to(i); else choose(); });
dots.addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if(b) to(+b.dataset.i); });
$(".sj-prev").addEventListener("click", () => to(cur - 1));
$(".sj-next").addEventListener("click", () => to(cur + 1));
order.addEventListener("click", () => choose());

function choose(){
  tick(cur, true); flash = 1.6; run(); root.classList.add("picked");
  setTimeout(() => { root.classList.remove("picked"); go.dataset.svc = RU[cur]; go.dataset.svcl = names()[cur]; go.click(); }, KD.reduce ? 80 : 380);
}

/* --- joystick rail: hold the knob off-centre and the slides flip; the further, the faster --- */
let drag = false, off = 0, jT = 0, lastFlip = 0;
function railAt(e){ const r = rail.getBoundingClientRect(), m = r.width / 2 - knob.offsetWidth / 2;
  off = Math.max(-m, Math.min(m, e.clientX - r.left - r.width / 2)); knob.style.transform = `translateX(${off}px)`; return off / m; }
function jog(){ if(!drag) return;
  const k = off / (rail.clientWidth / 2 - knob.offsetWidth / 2 || 1), a = Math.abs(k), now = performance.now();
  if(a > .25 && now - lastFlip > 620 - 460 * a){ lastFlip = now; to(cur + (k > 0 ? 1 : -1)); }
  jT = requestAnimationFrame(jog); }
knob.addEventListener("pointerdown", e => { e.preventDefault(); drag = true; knob.setPointerCapture(e.pointerId); root.classList.add("drag"); railAt(e); lastFlip = 0; jog(); });
knob.addEventListener("pointermove", e => { if(drag) railAt(e); });
const up = () => { if(!drag) return; drag = false; cancelAnimationFrame(jT); off = 0; knob.style.transform = ""; root.classList.remove("drag"); };
knob.addEventListener("pointerup", up); knob.addEventListener("pointercancel", up);
knob.addEventListener("keydown", e => {
  if(e.key === "ArrowRight" || e.key === "ArrowDown"){ e.preventDefault(); to(cur + 1); }
  else if(e.key === "ArrowLeft" || e.key === "ArrowUp"){ e.preventDefault(); to(cur - 1); }
  else if(e.key === "Enter" || e.key === " "){ e.preventDefault(); choose(); }
});

/* --- the molecular net behind the slides --- */
const atoms = [];
{ let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for(let k = 0; k < 60; k++) atoms.push([rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]); }
const bonds = [];
for(let a = 0; a < atoms.length; a++) for(let b = a + 1; b < atoms.length; b++){
  const d = Math.hypot(atoms[a][0] - atoms[b][0], atoms[a][1] - atoms[b][1], atoms[a][2] - atoms[b][2]); if(d < .5) bonds.push([a, b]); }
let W = 0, H = 0, flash = 0, raf = 0, vis = false;
function size(){ W = view.clientWidth; H = view.clientHeight; const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
function draw(now){
  const t = now / 1000, rot = KD.reduce ? .5 : t * .1 + cur * .9 * 0;
  cx.clearRect(0, 0, W, H);
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const P = atoms.map(([x, y, z]) => { const X = x * cs + z * sn, Z = -x * sn + z * cs; return [W / 2 + X * W * .55, H / 2 + y * H * .48, Z]; });
  const f = Math.min(1, flash);
  cx.lineWidth = 1;
  for(const [a, b] of bonds){ const z = (P[a][2] + P[b][2]) / 2;
    cx.strokeStyle = `rgba(212,168,92,${(.06 + .12 * (z + 1) / 2) * (1 + 2.5 * f)})`; cx.beginPath(); cx.moveTo(P[a][0], P[a][1]); cx.lineTo(P[b][0], P[b][1]); cx.stroke();
    if(!KD.reduce && (a + b) % 5 === 0){ const u = (t * .5 + a * .07) % 1; cx.fillStyle = `rgba(255,226,160,${.3 + .5 * f})`;
      cx.beginPath(); cx.arc(P[a][0] + (P[b][0] - P[a][0]) * u, P[a][1] + (P[b][1] - P[a][1]) * u, 1.3, 0, 7); cx.fill(); } }
  for(const p of P){ const k = (p[2] + 1) / 2; cx.fillStyle = `rgba(236,200,130,${.2 + .5 * k + .3 * f})`; cx.beginPath(); cx.arc(p[0], p[1], 1 + 1.8 * k, 0, 7); cx.fill(); }
  flash = Math.max(0, flash - .03);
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
