/* Karlo_design — home page «Quick service choice»: a joystick in the middle of a molecular neural net.
   Pull the knob towards a service: its synapse and atom light up (tick sound + vibration) and the row in the list glows.
   Release (or tap a row / Enter) — the order window opens with that service filled in.
   Service names are sj_l (same as prod_l on the Production page); the owner gets the Russian name in the request «source». */
(() => {
"use strict";
const root = document.getElementById("sj"); if(!root || !window.KD) return;
const $ = (s, el) => (el || root).querySelector(s);
const RU = ["Изделия ручной работы","Лазерная гравировка","Лазерная резка","Индивидуальный дизайн","Персональные подарки","Оригинальные деревянные конструкции","Дизайн и прототипирование"];
const N = RU.length;

KD.page({
  en:{sj_l:["Handmade products","Laser engraving","Laser cutting","Custom designs","Personalised gifts","Original wooden constructions","Design & prototyping"], sj_k:"Quick choice", sj_t:"Choose a service <em>with the joystick</em>", sj_d:"Pull the knob towards a service — the neural link lights it up. Let go — the order form opens.",
      sj_knob:"Joystick: arrows choose a service, Enter orders it", sj_sel:"Chosen:", sj_hint:"or tap a line"},
  fi:{sj_l:["Käsintehdyt tuotteet","Laserkaiverrus","Laserleikkaus","Yksilölliset suunnitelmat","Personoidut lahjat","Omaperäiset puurakenteet","Suunnittelu ja prototyypit"], sj_k:"Nopea valinta", sj_t:"Valitse palvelu <em>ohjaimella</em>", sj_d:"Vedä nuppia kohti palvelua — hermoyhteys sytyttää sen. Päästä irti — tilauslomake aukeaa.",
      sj_knob:"Ohjain: nuolet valitsevat palvelun, Enter tilaa", sj_sel:"Valittu:", sj_hint:"tai napauta riviä"},
  ru:{sj_l:["Изделия ручной работы","Лазерная гравировка","Лазерная резка","Индивидуальный дизайн","Персональные подарки","Оригинальные деревянные конструкции","Дизайн и прототипирование"], sj_k:"Быстрый выбор", sj_t:"Выберите услугу <em>джойстиком</em>", sj_d:"Потяните ручку к услуге — нейронная связь подсветит её. Отпустите — откроется оформление заказа.",
      sj_knob:"Джойстик: стрелки выбирают услугу, Enter — заказать", sj_sel:"Выбрано:", sj_hint:"или нажмите на строку"},
  uk:{sj_l:["Вироби ручної роботи","Лазерне гравіювання","Лазерне різання","Індивідуальний дизайн","Персональні подарунки","Оригінальні дерев'яні конструкції","Дизайн і прототипування"], sj_k:"Швидкий вибір", sj_t:"Оберіть послугу <em>джойстиком</em>", sj_d:"Потягніть ручку до послуги — нейронний зв'язок підсвітить її. Відпустіть — відкриється оформлення замовлення.",
      sj_knob:"Джойстик: стрілки обирають послугу, Enter — замовити", sj_sel:"Обрано:", sj_hint:"або натисніть на рядок"}
});

const stage = $(".sj-stage"), cv = $("canvas", stage), cx = cv.getContext("2d");
const knob = $(".sj-knob"), labs = $(".sj-labs"), list = $(".sj-list"), sel = $(".sj-sel"), go = $(".sj-go");
const names = () => { const l = KD.t("sj_l"); return Array.isArray(l) && l.length === N ? l : RU; };
const ang = i => -Math.PI / 2 + i * 2 * Math.PI / N;

/* --- labels on the ring and the list --- */
function render(){
  const nm = names();
  labs.innerHTML = nm.map((_, i) => `<span class="sj-n" data-i="${i}">${String(i + 1).padStart(2, "0")}</span>`).join("");
  list.innerHTML = nm.map((n, i) => `<li><button type="button" data-i="${i}"><i>${String(i + 1).padStart(2, "0")}</i><span>${n.replace(/[&<>]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;"})[c])}</span></button></li>`).join("");
  knob.setAttribute("aria-label", KD.t("sj_knob"));
  place(); mark();
}
let S = 300;
function place(){
  S = stage.clientWidth || 300;
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  labs.querySelectorAll(".sj-n").forEach(el => { const i = +el.dataset.i, r = S * .41;
    el.style.left = (S / 2 + Math.cos(ang(i)) * r) + "px"; el.style.top = (S / 2 + Math.sin(ang(i)) * r) + "px"; });
}

/* --- the molecular lattice: atoms on a slowly turning sphere, bonds between neighbours --- */
const atoms = [];
{ let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for(let k = 0; k < 46; k++){ const u = rnd() * 2 - 1, p = rnd() * Math.PI * 2, q = Math.sqrt(1 - u * u), r = .55 + rnd() * .45;
    atoms.push([q * Math.cos(p) * r, u * r, q * Math.sin(p) * r]); } }
const bonds = [];
for(let a = 0; a < atoms.length; a++) for(let b = a + 1; b < atoms.length; b++){
  const d = Math.hypot(atoms[a][0] - atoms[b][0], atoms[a][1] - atoms[b][1], atoms[a][2] - atoms[b][2]); if(d < .42) bonds.push([a, b]); }

let cur = -1, chosen = -1, kx = 0, ky = 0, t0 = performance.now(), glow = new Array(N).fill(0);
function draw(now){
  const t = (now - t0) / 1000, c = S / 2, R = S * .3, rot = KD.reduce ? .6 : t * .12;
  cx.clearRect(0, 0, S, S);
  const cs = Math.cos(rot), sn = Math.sin(rot), tilt = .35, ct = Math.cos(tilt), st = Math.sin(tilt);
  const P = atoms.map(([x, y, z]) => { const X = x * cs + z * sn, Z = -x * sn + z * cs, Y = y * ct - Z * st, Z2 = y * st + Z * ct;
    const f = 1 / (1.9 - Z2 * .5); return [c + X * R * f * 1.6, c + Y * R * f * 1.6, Z2]; });
  cx.lineWidth = 1;
  for(const [a, b] of bonds){ const z = (P[a][2] + P[b][2]) / 2;
    cx.strokeStyle = `rgba(212,168,92,${.08 + .16 * (z + 1) / 2})`; cx.beginPath(); cx.moveTo(P[a][0], P[a][1]); cx.lineTo(P[b][0], P[b][1]); cx.stroke(); }
  for(const p of P){ const k = (p[2] + 1) / 2; cx.fillStyle = `rgba(236,200,130,${.25 + .55 * k})`;
    cx.beginPath(); cx.arc(p[0], p[1], 1.2 + 2 * k, 0, 7); cx.fill(); }
  /* synapses: from the knob to every service atom, the chosen one bright with travelling pulses */
  const kxp = c + kx, kyp = c + ky, rr = S * .41;
  for(let i = 0; i < N; i++){
    glow[i] += ((i === cur || i === chosen ? 1 : 0) - glow[i]) * .18;
    const g = glow[i], x = c + Math.cos(ang(i)) * rr, y = c + Math.sin(ang(i)) * rr;
    const mx = c + Math.cos(ang(i) + .35) * rr * .55, my = c + Math.sin(ang(i) + .35) * rr * .55;
    cx.strokeStyle = `rgba(232,186,96,${.14 + .76 * g})`; cx.lineWidth = 1 + 2.2 * g;
    cx.beginPath(); cx.moveTo(kxp, kyp); cx.quadraticCurveTo(mx, my, x, y); cx.stroke();
    const n = g > .3 ? 3 : 1, sp = g > .3 ? 1.1 : .25;
    for(let k = 0; k < n; k++){ const u = KD.reduce ? .5 : ((t * sp + k / n + i * .13) % 1), v = 1 - u;
      const px = v * v * kxp + 2 * v * u * mx + u * u * x, py = v * v * kyp + 2 * v * u * my + u * u * y;
      cx.fillStyle = `rgba(255,226,160,${.35 + .65 * g})`; cx.beginPath(); cx.arc(px, py, 1.6 + 1.6 * g, 0, 7); cx.fill(); }
    /* service atom: nucleus + electron orbits when lit */
    cx.fillStyle = g > .05 ? `rgba(255,214,130,${.5 + .5 * g})` : "rgba(120,90,50,.9)";
    cx.beginPath(); cx.arc(x, y, 5 + 4 * g, 0, 7); cx.fill();
    if(g > .05){ cx.strokeStyle = `rgba(255,214,130,${.55 * g})`; cx.lineWidth = 1;
      for(let o = 0; o < 2; o++){ cx.beginPath(); cx.ellipse(x, y, 17 + 3 * g, 7, (o ? 1 : -1) * .8 + (KD.reduce ? 0 : t * .6), 0, 7); cx.stroke();
        const e = (KD.reduce ? 1 : t * 3.2) + o * 3; const ex = Math.cos(e) * 17, ey = Math.sin(e) * 7, ro = (o ? 1 : -1) * .8 + (KD.reduce ? 0 : t * .6);
        cx.fillStyle = "#ffe6a8"; cx.beginPath(); cx.arc(x + ex * Math.cos(ro) - ey * Math.sin(ro), y + ex * Math.sin(ro) + ey * Math.cos(ro), 2.2, 0, 7); cx.fill(); } }
  }
  knob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
  if(!vis && !drag){ raf = 0; return; }
  raf = requestAnimationFrame(draw);
}
let raf = 0, vis = false, drag = false;
const run = () => { if(!raf) raf = requestAnimationFrame(draw); };
new IntersectionObserver(es => { vis = es[0].isIntersecting; if(vis) run(); }).observe(stage);

/* --- feedback: a short wooden tick and a vibration (iPhone: hidden switch) --- */
let ac = null, hap = null;
function tick(i, big){
  try{ if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(!C) return; ac = new C(); }
    if(ac.state !== "running") ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
    o.type = "triangle"; o.frequency.value = (big ? 330 : 520) * Math.pow(2, i / 12);
    g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(big ? .22 : .12, n + .005); g.gain.exponentialRampToValueAtTime(.0001, n + (big ? .35 : .09));
    o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + .4);
  }catch(e){}
  try{ if(navigator.vibrate){ navigator.vibrate(big ? 30 : 12); return; }
    if(!matchMedia("(pointer:coarse)").matches) return;
    if(!hap){ hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
      hap.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0";
      hap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hap); }
    hap.click();
  }catch(e){}
}

/* --- selection --- */
function mark(){
  list.querySelectorAll("button").forEach(b => { const i = +b.dataset.i; b.classList.toggle("on", i === cur || i === chosen); b.setAttribute("aria-current", i === chosen ? "true" : "false"); });
  labs.querySelectorAll(".sj-n").forEach(el => el.classList.toggle("on", +el.dataset.i === cur || +el.dataset.i === chosen));
  const i = chosen >= 0 ? chosen : cur;
  sel.innerHTML = i >= 0 ? `<b>${KD.t("sj_sel")}</b> ${names()[i]}` : `<span>${KD.t("sj_hint")}</span>`;
}
function hover(i){ if(i === cur) return; cur = i; if(i >= 0) tick(i); mark(); run(); }
let goT = 0;
function choose(i){
  if(i < 0) return; chosen = i; cur = i; tick(i, true); mark(); run();
  root.classList.add("picked"); clearTimeout(goT);
  goT = setTimeout(() => { root.classList.remove("picked");
    go.dataset.svc = RU[i]; go.dataset.svcl = names()[i]; go.click(); }, KD.reduce ? 150 : 650);
}

/* --- the joystick --- */
function at(e){ const r = stage.getBoundingClientRect(); let x = e.clientX - r.left - S / 2, y = e.clientY - r.top - S / 2;
  const m = S * .2, d = Math.hypot(x, y); if(d > m){ x *= m / d; y *= m / d; }
  kx = x; ky = y;
  if(Math.hypot(x, y) < m * .45) return hover(-1);
  let a = Math.atan2(y, x) + Math.PI / 2; a = (a + Math.PI * 4) % (Math.PI * 2);
  hover(Math.round(a / (Math.PI * 2 / N)) % N);
}
knob.addEventListener("pointerdown", e => { e.preventDefault(); drag = true; chosen = -1; knob.setPointerCapture(e.pointerId); root.classList.add("drag"); at(e); run(); });
knob.addEventListener("pointermove", e => { if(drag) at(e); });
const up = () => { if(!drag) return; drag = false; root.classList.remove("drag");
  const i = cur; kx = 0; ky = 0; run(); if(i >= 0) choose(i); else mark(); };
knob.addEventListener("pointerup", up); knob.addEventListener("pointercancel", () => { cur = -1; up(); });
knob.addEventListener("keydown", e => {
  const k = e.key;
  if(k === "ArrowRight" || k === "ArrowDown"){ e.preventDefault(); chosen = -1; hover((cur + 1 + N) % N); }
  else if(k === "ArrowLeft" || k === "ArrowUp"){ e.preventDefault(); chosen = -1; hover(cur < 0 ? N - 1 : (cur - 1 + N) % N); }
  else if((k === "Enter" || k === " ") && cur >= 0){ e.preventDefault(); choose(cur); }
});
list.addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if(b) choose(+b.dataset.i); });
list.addEventListener("pointerover", e => { const b = e.target.closest("button[data-i]"); if(b && !drag && e.pointerType === "mouse") hover(+b.dataset.i); });
list.addEventListener("pointerleave", () => { if(chosen < 0 && !drag){ cur = -1; mark(); run(); } });

addEventListener("resize", () => { place(); run(); });
KD.onLang(render);
render(); run();
})();
