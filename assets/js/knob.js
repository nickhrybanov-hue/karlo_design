/* Karlo_design — the Workshop gallery turned by a rotary knob, like the volume knob in a car.
   Drag it round (or scroll / arrow keys): every 30° it clicks, the phone buzzes and the next photo shows.
   The click is synthesised with WebAudio (a short crackle of filtered noise and a little thump). */
(() => {
"use strict";
const root = document.querySelector(".knob-gal");
if(!root) return;
const knob = root.querySelector(".knob"), rotor = root.querySelector(".knob-rotor"), figs = Array.from(root.querySelectorAll(".kg-stage figure"));
const cur = root.querySelector(".kg-cur"), ticks = root.querySelector(".knob-ticks");
const N = figs.length, STEP = 30, pad = n => String(n).padStart(2, "0");
root.querySelector(".kg-all").textContent = pad(N);
/* the ring of marks around the knob */
for(let i = 0; i < 360 / STEP * 3; i++){
  const t = document.createElement("i"); t.style.transform = `rotate(${i * STEP / 3}deg)`; if(i % 3 === 0) t.className = "big"; ticks.appendChild(t);
}
const marks = Array.from(ticks.querySelectorAll(".big"));
let angle = 0, step = 0, drag = null, snapT = 0;

/* ---- sound ---- */
let ac = null, noise = null;
function audio(){
  if(ac) return ac;
  const A = window.AudioContext || window.webkitAudioContext; if(!A) return null;
  try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch(e){}   /* iPhone: play even with the silent switch on */
  ac = new A();
  noise = ac.createBuffer(1, ac.sampleRate * .05, ac.sampleRate);
  const d = noise.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  return ac;
}
function click(dir){
  const a = audio(); if(!a) return;
  if(a.state === "suspended") a.resume();
  const t = a.currentTime;
  /* crackle */
  const s = a.createBufferSource(); s.buffer = noise; s.playbackRate.value = .9 + Math.random() * .25;
  const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = dir > 0 ? 3400 : 2900; bp.Q.value = 1.4;
  const g = a.createGain(); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .045);
  s.connect(bp).connect(g).connect(a.destination); s.start(t); s.stop(t + .05);
  /* thump of the detent */
  const o = a.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(60, t + .04);
  const og = a.createGain(); og.gain.setValueAtTime(.6, t); og.gain.exponentialRampToValueAtTime(.001, t + .06);
  o.connect(og).connect(a.destination); o.start(t); o.stop(t + .07);
}
/* vibration: Android has navigator.vibrate; iPhone (iOS 18+) gives a haptic tick when a «switch» checkbox is toggled */
let hap = null;
if(!("vibrate" in navigator)){
  hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
  hap.style.cssText = "position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
  const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; hap.appendChild(i); document.body.appendChild(hap);
}
const buzz = () => { try{ if(navigator.vibrate) navigator.vibrate(14); else if(hap) hap.click(); }catch(e){} };

/* iOS / Safari start audio only inside a real gesture: resume and play a silent sound on every touch */
function unlock(){
  const a = audio(); if(!a) return;
  if(a.state !== "running") a.resume().catch(() => {});
  const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(0);
}
["touchstart", "touchend", "pointerdown", "pointerup", "mousedown", "click", "keydown"].forEach(ev => knob.addEventListener(ev, unlock, {passive:true}));

/* ---- state ---- */
function show(i){
  figs.forEach((f, k) => { f.classList.toggle("on", k === i); f.setAttribute("aria-hidden", k !== i); });
  cur.textContent = pad(i + 1);
  knob.setAttribute("aria-valuenow", i + 1);
}
function render(){
  rotor.style.transform = `rotate(${angle}deg)`;
  const s = Math.round(angle / STEP);
  if(s !== step){
    const dir = Math.sign(s - step); step = s;
    show(((step % N) + N) % N); click(dir); buzz();
    knob.classList.remove("hit"); void knob.offsetWidth; knob.classList.add("hit");
  }
  const lit = (((step % marks.length) + marks.length) % marks.length);
  marks.forEach((m, k) => m.classList.toggle("lit", k === lit));
}
function snap(){
  knob.classList.add("snap"); angle = Math.round(angle / STEP) * STEP; render();
  clearTimeout(snapT); snapT = setTimeout(() => knob.classList.remove("snap"), 260);
}
const turn = d => { knob.classList.remove("snap"); angle += d; render(); };

/* ---- drag round the centre ---- */
const ang = e => { const r = knob.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
knob.addEventListener("pointerdown", e => {
  audio(); drag = {a:ang(e)}; knob.setPointerCapture(e.pointerId); knob.classList.add("grab"); e.preventDefault();
});
knob.addEventListener("pointermove", e => {
  if(!drag) return;
  const a = ang(e); let d = a - drag.a; if(d > 180) d -= 360; if(d < -180) d += 360; drag.a = a; turn(d);
});
const end = () => { if(!drag) return; drag = null; knob.classList.remove("grab"); snap(); };
knob.addEventListener("pointerup", end); knob.addEventListener("pointercancel", end);
/* wheel and keys: one click each */
knob.addEventListener("wheel", e => { e.preventDefault(); audio(); turn(Math.sign(e.deltaY || e.deltaX) * STEP); snap(); }, {passive:false});
knob.addEventListener("keydown", e => {
  const k = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key]; if(!k) return;
  e.preventDefault(); audio(); turn(k * STEP); snap();
});
show(0); render();
})();
