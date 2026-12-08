/* Karlo_design — the menu button (#mbtn): its life, its press and its click.
   Loaded on every page after site.js; the click itself opens the joystick menu (site.js → KDJoy.toggle).
   - Press: the button squashes like a real key, a ripple of gold light spreads from the finger, a crisp
     iPhone-like tick sounds right away (Web Audio, no files) and the phone gives a short haptic tick
     (Android: navigator.vibrate; iPhone iOS 18+: a hidden «switch» checkbox, the same trick as knob.js).
     The joystick menu then answers on release with its own wooden «tock» — press tick + release tock, like a real switch.
   - Idle: the lines breathe one after another and a small spark runs round the rim (not with reduced motion).
   - Mouse: the button leans towards the pointer (magnetic), springs back when it leaves.
   - Open: when html gets .jm-open the lines turn into a cross with a spring; back again on close (menu-btn.css). */
(function(){
"use strict";
const btn = document.getElementById("mbtn");
if(!btn) return;
const reduce = () => !!(window.KD && KD.reduce ? KD.reduce.matches : matchMedia("(prefers-reduced-motion: reduce)").matches);

/* the spark on the rim and the layer for ripples */
const orb = document.createElement("i"); orb.className = "mb-orb"; orb.setAttribute("aria-hidden", "true");
const fx = document.createElement("i"); fx.className = "mb-fx"; fx.setAttribute("aria-hidden", "true");
btn.append(orb, fx);
btn.classList.add("mb-live");

/* ---------- sound: a short, crisp tick (a tiny wooden-plastic «tk», like the iOS keyboard / switch) ---------- */
const RATE = 44100;
function tickData(){
  const L = .045, n = Math.floor(RATE * L), d = new Float32Array(n);
  let r = 12345; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647 * 2 - 1;
  let hp = 0, prev = 0;
  for(let i = 0; i < n; i++){
    const t = i / RATE;
    /* a very short noise snap, high-passed: the «t» */
    const w = rnd(); hp = .82 * (hp + w - prev); prev = w;
    let x = hp * Math.exp(-t * 1400) * .9;
    /* a tiny resonant body: two quick partials, gone in ~15 ms — the «k» */
    x += Math.sin(2 * Math.PI * 1850 * t) * Math.exp(-t * 320) * .42;
    x += Math.sin(2 * Math.PI * 3600 * t) * Math.exp(-t * 520) * .16;
    const att = Math.min(1, t / .0004), tail = Math.min(1, (L - t) / .006);
    d[i] = x * att * tail * .55;
  }
  return d;
}
let ac = null, buf = null;
function audio(){
  try{
    if(!ac){
      const C = window.AudioContext || window.webkitAudioContext; if(!C) return null;
      try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch(e){}   /* plays with the ring switch off, like the rest of the site */
      try{ ac = new C({latencyHint:"interactive"}); }catch(e){ ac = new C(); }
      buf = ac.createBuffer(1, Math.floor(RATE * .045), RATE); buf.getChannelData(0).set(tickData());
    }
    if(ac.state !== "running"){ const p = ac.resume(); p && p.catch && p.catch(() => {}); }
    return ac;
  }catch(e){ return null; }
}
/* iOS lets audio start only from touchend / click: the first real tap anywhere unlocks it */
function unlock(){
  const a = audio(); if(!a) return;
  try{ const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); }catch(e){}
  if(a.state === "running") ["touchend", "click", "keydown"].forEach(t => removeEventListener(t, unlock, true));
}
["touchend", "click", "keydown"].forEach(t => addEventListener(t, unlock, {capture:true, passive:true}));
let lastTick = 0;
function tick(){
  const now = performance.now(); if(now - lastTick < 60) return false;
  const a = audio(); if(!a || a.state !== "running") return false;
  lastTick = now;
  try{
    const g = a.createGain(); g.gain.value = .9; g.connect(a.destination);
    const s = a.createBufferSource(); s.buffer = buf; s.playbackRate.value = .98 + Math.random() * .04; s.connect(g); s.start();
  }catch(e){ return false; }
  return true;
}

/* ---------- haptics ---------- */
const canVibrate = typeof navigator.vibrate === "function" && /Android/i.test(navigator.userAgent);
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let hap = null;
if(isIOS){
  hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
  hap.style.cssText = "position:fixed;left:0;top:0;display:block;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none;z-index:-1";
  const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; hap.appendChild(i); document.body.appendChild(hap);
}
function buzz(){
  if(canVibrate){ try{ navigator.vibrate(8); }catch(e){} }
  else if(hap){ try{ hap.click(); }catch(e){} }
}

/* ---------- press: squash, ripple, tick ---------- */
let pressed = false, owed = false;
function ripple(x, y){
  if(reduce()) return;
  const r = btn.getBoundingClientRect();
  const w = document.createElement("i"); w.className = "mb-wave";
  w.style.left = (x == null ? r.width / 2 : x - r.left) + "px"; w.style.top = (y == null ? r.height / 2 : y - r.top) + "px";
  fx.appendChild(w); setTimeout(() => w.remove(), 700);
}
function press(x, y){
  if(pressed) return; pressed = true;
  btn.classList.remove("mb-up"); btn.classList.add("mb-down");
  ripple(x, y);
  owed = !tick();          /* sound not unlocked yet (first tap on iOS): it plays on release instead */
  buzz();
}
function release(){
  if(!pressed) return; pressed = false;
  if(owed){ owed = false; audio(); tick(); }
  btn.classList.remove("mb-down"); btn.classList.add("mb-up");
  clearTimeout(btn._mbUp); btn._mbUp = setTimeout(() => btn.classList.remove("mb-up"), 520);
}
btn.addEventListener("pointerdown", e => { if(e.button > 0) return; press(e.clientX, e.clientY); });
["pointerup", "pointercancel", "pointerleave"].forEach(ev => btn.addEventListener(ev, release));
btn.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ if(!e.repeat) press(); } });
btn.addEventListener("keyup", e => { if(e.key === "Enter" || e.key === " ") release(); });
btn.addEventListener("blur", release);

/* ---------- magnetic lean towards the mouse ---------- */
let rq = 0, mx = 0, my = 0;
btn.addEventListener("pointermove", e => {
  if(e.pointerType !== "mouse" || reduce()) return;
  const r = btn.getBoundingClientRect();
  mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
  if(!rq) rq = requestAnimationFrame(() => { rq = 0; btn.style.setProperty("--mbx", (mx * 8).toFixed(2) + "px"); btn.style.setProperty("--mby", (my * 8).toFixed(2) + "px"); });
});
btn.addEventListener("mouseleave", () => { btn.style.setProperty("--mbx", "0px"); btn.style.setProperty("--mby", "0px"); });
})();
