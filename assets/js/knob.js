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

/* ---- sound ----
   Short WAV files are synthesised here once and played through <audio> elements: that works in every browser
   (Android, iPhone, computers), and on an iPhone <audio> plays even with the silent switch on.
   Browsers allow sound only after a touch or a click, so the first touch «unlocks» every player silently. */
const RATE = 22050;
function wav(len, fn){
  const n = Math.floor(RATE * len), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, t) => { for(let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
  for(let i = 0; i < n; i++){ const x = Math.max(-1, Math.min(1, fn(i / RATE, i / n))); v.setInt16(44 + i * 2, x * 32000, true); }
  return URL.createObjectURL(new Blob([buf], {type:"audio/wav"}));
}
/* the click: a dry crackle (filtered noise) and a short wooden «tock» */
let lp = 0;
const CLICK = wav(.07, (t, p) => {
  const w = Math.random() * 2 - 1; lp += (w - lp) * .55; const crack = (w - lp) * Math.exp(-t * 140) * 1.1;
  const tock = Math.sin(2 * Math.PI * (900 - 500 * p) * t) * Math.exp(-t * 90) * .55;
  return crack + tock;
});
/* the «vibration» for devices that cannot vibrate (computers, iPhone): a short buzzing rumble */
const BUZZ = wav(.11, (t, p) => {
  const env = Math.sin(Math.PI * p) * (1 - p * .3);
  const f = 140, sq = Math.sign(Math.sin(2 * Math.PI * f * t)) * .35 + Math.sin(2 * Math.PI * f * t) * .4 + Math.sin(2 * Math.PI * f * 2 * t) * .2;
  return sq * env * (.75 + .25 * Math.sin(2 * Math.PI * 32 * t)) * .7;
});
function pool(src, n){ return Array.from({length:n}, () => { const a = new Audio(src); a.preload = "auto"; a.setAttribute("playsinline", ""); return a; }); }
const clicks = pool(CLICK, 6), buzzes = pool(BUZZ, 4); let ci = 0, bi = 0, unlocked = false;
function play(list, i){ const a = list[i % list.length]; try{ a.currentTime = 0; const p = a.play(); if(p) p.catch(() => {}); }catch(e){} }
function unlock(){
  if(unlocked) return; unlocked = true;
  try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch(e){}
  clicks.concat(buzzes).forEach(a => { a.muted = true; const p = a.play(); const done = () => { a.pause(); a.currentTime = 0; a.muted = false; };
    if(p && p.then) p.then(done, () => { a.muted = false; unlocked = false; }); else done(); });
}
["touchstart", "touchend", "pointerdown", "mousedown", "click", "keydown", "wheel"].forEach(ev => document.addEventListener(ev, unlock, {passive:true, capture:true}));
const click = () => play(clicks, ci++);

/* vibration: Android vibrates; an iPhone (iOS 18+) gives a haptic tick when a «switch» checkbox is toggled;
   where nothing can vibrate (computers, older iPhones) a short buzz sound plays instead */
const canVibrate = typeof navigator.vibrate === "function" && /Android/i.test(navigator.userAgent);
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let hap = null;
if(isIOS){
  hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
  hap.style.cssText = "position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
  const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; hap.appendChild(i); document.body.appendChild(hap);
}
function buzz(){
  if(canVibrate){ try{ navigator.vibrate(18); }catch(e){} return; }
  if(hap) try{ hap.click(); }catch(e){}
  play(buzzes, bi++);
}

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
    show(((step % N) + N) % N); click(); buzz();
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
  unlock(); drag = {a:ang(e)}; knob.setPointerCapture(e.pointerId); knob.classList.add("grab"); e.preventDefault();
});
knob.addEventListener("pointermove", e => {
  if(!drag) return;
  const a = ang(e); let d = a - drag.a; if(d > 180) d -= 360; if(d < -180) d += 360; drag.a = a; turn(d);
});
const end = () => { if(!drag) return; drag = null; knob.classList.remove("grab"); snap(); };
knob.addEventListener("pointerup", end); knob.addEventListener("pointercancel", end);
/* wheel and keys: one click each */
knob.addEventListener("wheel", e => { e.preventDefault(); unlock(); turn(Math.sign(e.deltaY || e.deltaX) * STEP); snap(); }, {passive:false});
knob.addEventListener("keydown", e => {
  const k = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key]; if(!k) return;
  e.preventDefault(); unlock(); turn(k * STEP); snap();
});
show(0); render();
})();
