/* Karlo_design — the Workshop gallery turned by a rotary knob, like the volume knob in a car.
   Drag it round (or scroll / arrow keys): every 30° it clicks like a ratchet, the phone vibrates and the next photo shows.
   Smooth when spun fast: the drag only stores the angle, the drawing happens once per frame, and the clicks are
   limited to what an ear can hear (a fast spin gives a quick «trrr», not a jam of sounds). */
(() => {
"use strict";
/* every knob gallery on the page (Workshop photos, Karlo's 3D models) works the same way */
document.querySelectorAll(".knob-gal").forEach(init);
function init(root){
const knob = root.querySelector(".knob"), rotor = root.querySelector(".knob-rotor"), figs = Array.from(root.querySelectorAll(".kg-stage figure"));
const cur = root.querySelector(".kg-cur"), ticks = root.querySelector(".knob-ticks");
const N = figs.length, STEP = 30, pad = n => String(n).padStart(2, "0");
root.querySelector(".kg-all").textContent = pad(N); root.querySelector(".knob").setAttribute("aria-valuemax", N);
for(let i = 0; i < 360 / STEP * 3; i++){
  const t = document.createElement("i"); t.style.transform = `rotate(${i * STEP / 3}deg)`; if(i % 3 === 0) t.className = "big"; ticks.appendChild(t);
}
const marks = Array.from(ticks.querySelectorAll(".big"));

/* ---------- the signature sound: «Karlo tock» ----------
   What people of every age find pleasant to turn (camera dials, hi-fi volume knobs, «thocky» keyboards,
   wood-block ASMR): a soft, low, woody knock — no harsh highs — plus a short musical ring.
   Each detent is three layers:
     1) a muffled detent tick (the finger «feels» it),
     2) a low wooden «thock» body with a quick pitch drop (weight, quality),
     3) a small marimba note — a different note for every photo, all from one pentatonic scale (A major),
        so a fast spin plays a soft melody that never sounds wrong, and the same five notes become «the» sound
        of the site. Coming back to the first photo adds a warm octave and fifth — the motif «comes home». */
const RATE = 44100;
const canVibrate = typeof navigator.vibrate === "function" && /Android/i.test(navigator.userAgent);
/* The melody follows the number of photos by itself: up to 6 photos the notes climb the A-major pentatonic
   (A B C# E F# A); with more photos one full turn becomes an arc — up to the middle photo and back down,
   so the phrase always returns home to photo 1. */
const DEG = [0, 2, 4, 7, 9];
const noteOf = i => N <= 6 ? i : (i <= N / 2 ? i : N - i);
const MAXK = Math.max(...Array.from({length:N}, (_, i) => noteOf(i)));
const NOTES = Array.from({length:MAXK + 1}, (_, k) => 440 * Math.pow(2, (DEG[k % 5] + 12 * Math.floor(k / 5)) / 12));
function tock(f, home, body, seed){
  const L = home ? .62 : .36, n = Math.floor(RATE * L), d = new Float32Array(n);
  let r = seed * 7919 + 104729; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280 * 2 - 1;
  let lp = 0, lp2 = 0;
  for(let i = 0; i < n; i++){
    const t = i / RATE;
    /* 1) detent tick: noise through two low-pass stages — soft, rounded, like a felt-damped ratchet */
    const w = rnd(); lp += (w - lp) * .28; lp2 += (lp - lp2) * .28;
    let x = lp2 * Math.exp(-t * 520) * 2.2;
    /* 2) wooden thock: 230 Hz falling to 120 Hz, gone in ~40 ms */
    const fb = 120 + 110 * Math.exp(-t * 90);
    x += Math.sin(2 * Math.PI * fb * t) * Math.exp(-t * (body ? 48 : 70)) * (body ? .75 : .45);
    /* 3) marimba: fundamental + the tuned 4th partial + a whisper of the 10th, soft attack (1.5 ms) */
    const att = Math.min(1, t / .0015);
    x += att * (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (home ? 6.5 : 11)) * .42
              + Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t * 38) * .12
              + Math.sin(2 * Math.PI * f * 10 * t) * Math.exp(-t * 90) * .03);
    if(home) x += att * (Math.sin(2 * Math.PI * f * 2 * t) * .16 + Math.sin(2 * Math.PI * f * 1.5 * t) * .12) * Math.exp(-t * 5.5);
    /* gentle fade-out so nothing clicks at the end */
    const tail = Math.min(1, (L - t) / .03);
    d[i] = x * .62 * tail;
  }
  return d;
}
const SOUNDS = NOTES.map((f, k) => tock(f, k === 0, !canVibrate, k + 1));

/* WebAudio: lowest latency. Fallback: <audio> players with the same sound as WAV. */
let ac = null, bufs = null;
function ctx(){
  if(ac) return ac;
  const A = window.AudioContext || window.webkitAudioContext; if(!A) return null;
  try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch(e){}
  try{ ac = new A({latencyHint:"interactive"}); }catch(e){ try{ ac = new A(); }catch(e2){ return null; } }
  bufs = SOUNDS.map(d => { const b = ac.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); return b; });
  return ac;
}
function wav(d){
  const n = d.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const s = (o, t) => { for(let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  s(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, n * 2, true);
  for(let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32000, true);
  return URL.createObjectURL(new Blob([buf], {type:"audio/wav"}));
}
const players = SOUNDS.map(wav).flatMap((u, k) => [0, 1].map(() => { const a = new Audio(u); a.preload = "auto"; a.note = k; return a; }));
let pi = 0, unlockedTags = false;
function unlock(){
  const a = ctx();
  if(a && a.state !== "running"){
    a.resume().catch(() => {});
    try{ const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); }catch(e){}
  }
  if(!unlockedTags){ unlockedTags = true;
    players.forEach(p => { p.muted = true; const r = p.play(); const done = () => { p.pause(); p.currentTime = 0; p.muted = false; };
      r && r.then ? r.then(done, () => { p.muted = false; unlockedTags = false; }) : done(); });
  }
}
["touchstart", "touchend", "pointerdown", "pointerup", "mousedown", "click", "keydown"].forEach(ev => document.addEventListener(ev, unlock, {passive:true, capture:true}));

/* Sounds never queue up: a click that cannot start right now is skipped, and letting go of the knob
   silences everything at once — no tail of late clicks after the hand stops. */
let lastClick = 0, epoch = 0;
const live = new Set();
players.forEach(p => { p.busy = false; p.addEventListener("ended", () => { p.busy = false; }); });
function click(note){
  const now = performance.now();
  const web = ac && ac.state === "running";
  const dt = now - lastClick;
  if(dt < (web ? 38 : 75)) return;           /* fast spin: at most one click per 38 ms (75 ms on the fallback) */
  lastClick = now;
  if(web){
    /* a fast spin plays softer, a slow deliberate turn rings out fully */
    const g = ac.createGain(); g.gain.value = .55 + .45 * Math.min(1, dt / 160); g.connect(ac.destination);
    const s = ac.createBufferSource(); s.buffer = bufs[note]; s.playbackRate.value = .997 + Math.random() * .006;
    s.connect(g); s.g = g; s.at = now; s.onended = () => live.delete(s); live.add(s); s.start(); return;
  }
  const p = players.find(x => x.note === note && (!x.busy || now - (x.reqAt || 0) > 600)); if(!p) return;    /* busy: skip, never queue */
  const my = epoch; p.busy = true; p.reqAt = now;
  try{
    p.currentTime = 0; const r = p.play();
    const late = setTimeout(() => { if(p.busy && p.paused){ p.busy = false; } }, 160);
    if(r && r.then) r.then(() => { clearTimeout(late); if((my !== epoch && now < quietFrom - 300) || performance.now() - now > 400){ p.pause(); p.currentTime = 0; p.busy = false; } else setTimeout(() => { p.busy = false; }, 70); },
                         () => { clearTimeout(late); p.busy = false; });
  }catch(e){ p.busy = false; }
}
let quietFrom = 0;
function silence(){
  epoch++; const now = performance.now(); quietFrom = now;
  /* the click of the very last step (asked < 300 ms ago) may finish; everything older is cut */
  let newest = null; live.forEach(s => { if(!newest || s.at > newest.at) newest = s; });
  live.forEach(s => { if(s !== newest && now - s.at > 60){ try{ s.g.gain.setTargetAtTime(0, ac.currentTime, .012); s.stop(ac.currentTime + .07); }catch(e){} live.delete(s); } });
  players.forEach(p => { if(now - (p.reqAt || 0) > 300){ if(!p.paused){ try{ p.pause(); p.currentTime = 0; }catch(e){} } p.busy = false; } });
  try{ if(canVibrate) navigator.vibrate(0); }catch(e){}
}
/* vibration: Android; an iPhone with iOS 18+ ticks when a «switch» checkbox flips */
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let hap = null, lastBuzz = 0;
if(isIOS){
  hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
  hap.style.cssText = "position:fixed;left:0;top:0;display:block;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none;z-index:-1";
  const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; hap.appendChild(i); document.body.appendChild(hap);
}
function buzz(){
  const now = performance.now(); if(now - lastBuzz < 60) return; lastBuzz = now;
  if(canVibrate){ try{ navigator.vibrate(10); }catch(e){} }
  else if(hap){ try{ hap.click(); }catch(e){} }
}

/* ---------- state, drawn once per frame ---------- */
let angle = 0, step = 0, shown = -1, lit = -1, raf = 0, drag = null, snapT = 0, center = null, quiet = null;
const stage = root.querySelector(".kg-stage");
function show(i, dir){
  if(i === shown) return;
  if(dir) stage.style.setProperty("--d", dir);            /* photos turn the way the knob turns */
  figs.forEach(f => f.classList.remove("out"));
  if(shown >= 0){ const o = figs[shown]; o.classList.remove("on"); o.classList.add("out"); o.setAttribute("aria-hidden", "true"); }
  figs[i].classList.add("on"); figs[i].setAttribute("aria-hidden", "false");
  shown = i; cur.textContent = pad(i + 1); knob.setAttribute("aria-valuenow", i + 1);
}
function frame(){
  raf = 0;
  rotor.style.transform = `rotate(${angle.toFixed(2)}deg)`;
  const s = Math.round(angle / STEP);
  const dir = Math.sign(s - step);
  if(s !== step){ step = s; if(quiet === null) { click(noteOf(((s % N) + N) % N)); buzz(); } }
  quiet = null;
  show(((step % N) + N) % N, dir);
  const l = ((step % marks.length) + marks.length) % marks.length;
  if(l !== lit){ if(lit >= 0) marks[lit].classList.remove("lit"); marks[l].classList.add("lit"); lit = l; }
}
const draw = () => { if(!raf) raf = requestAnimationFrame(frame); };
function snap(){
  knob.classList.add("snap"); angle = Math.round(angle / STEP) * STEP; draw();
  clearTimeout(snapT); snapT = setTimeout(() => knob.classList.remove("snap"), 260);
}
const turn = d => { if(knob.classList.contains("snap")) knob.classList.remove("snap"); angle += d; draw(); };

/* ---------- input ---------- */
const ang = e => Math.atan2(e.clientY - center.y, e.clientX - center.x) * 180 / Math.PI;
knob.addEventListener("pointerdown", e => {
  unlock(); const r = knob.getBoundingClientRect(); center = {x:r.left + r.width / 2, y:r.top + r.height / 2};
  drag = {a:ang(e)}; knob.setPointerCapture(e.pointerId); knob.classList.add("grab"); e.preventDefault();
});
knob.addEventListener("pointermove", e => {
  if(!drag) return;
  const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for(const p of (list.length ? list : [e])){ const a = ang(p); let d = a - drag.a; if(d > 180) d -= 360; if(d < -180) d += 360; drag.a = a; angle += d; }
  if(knob.classList.contains("snap")) knob.classList.remove("snap");
  draw();
});
const end = () => { if(!drag) return; drag = null; knob.classList.remove("grab"); silence(); const was = step; snap(); quiet = was; };
knob.addEventListener("pointerup", end); knob.addEventListener("pointercancel", end);
knob.addEventListener("wheel", e => { e.preventDefault(); unlock(); turn(Math.sign(e.deltaY || e.deltaX) * STEP); snap(); }, {passive:false});
knob.addEventListener("keydown", e => {
  const k = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key]; if(!k) return;
  e.preventDefault(); unlock(); turn(k * STEP); snap();
});
/* ---------- depth: the photo tilts with the pointer (computers) or the scroll (phones) ---------- */
(() => {
  let rq = 0, hover = false;
  const set = (x, y) => { stage.style.setProperty("--px", x.toFixed(3)); stage.style.setProperty("--py", y.toFixed(3)); };
  stage.addEventListener("pointermove", e => { if(e.pointerType !== "mouse") return; hover = true; const r = stage.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width - .5) * 2, ((e.clientY - r.top) / r.height - .5) * 2); });
  stage.addEventListener("pointerleave", () => { hover = false; onScroll(); });
  function onScroll(){ if(rq || hover) return; rq = requestAnimationFrame(() => { rq = 0; const r = stage.getBoundingClientRect();
    const p = Math.max(-1, Math.min(1, ((r.top + r.height / 2) - innerHeight / 2) / (innerHeight / 2 + r.height / 2))); set(0, p * .8); }); }
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches){ addEventListener("scroll", onScroll, {passive:true}); onScroll(); }
})();
show(0); frame();
}
})();
