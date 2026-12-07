/* Karlo_design — the Workshop poster surfaces softly when the page opens.
   The picture rises out of a warm haze from the bottom up: a wide feathered edge travels upward, the blur melts away
   as it passes, so the picture and the lettering in it come into focus together. A few fine motes of wood dust
   drift up along the edge and fade, and a very quiet airy chime plays if the browser allows sound. ~2.4 s, once. */
(() => {
"use strict";
const main = document.querySelector("#workshop .main.poster"), img = main && main.querySelector("img");
if(!img || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
const DUR = 2400;
main.classList.add("sd-wait");                      /* hidden until the picture is decoded */
let started = false;
const cleanup = () => { main.classList.remove("sd-wait", "sd-run"); const c = main.querySelector(".sd-cv"); c && c.remove(); };

function chime(){
  try{
    const A = window.AudioContext || window.webkitAudioContext; if(!A) return;
    const a = new A(); if(a.state !== "running"){ a.close && a.close(); return; }   /* no sound without a tap — that is fine */
    const t0 = a.currentTime + .05, out = a.createGain(); out.gain.value = .5; out.connect(a.destination);
    /* air: soft filtered noise that swells and fades */
    const n = Math.floor(a.sampleRate * 2.2), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); let lp = 0;
    for(let i = 0; i < n; i++){ lp += ((Math.random() * 2 - 1) - lp) * .2; d[i] = lp; }
    const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(); f.type = "bandpass"; f.Q.value = .6;
    f.frequency.setValueAtTime(500, t0); f.frequency.exponentialRampToValueAtTime(2400, t0 + 1.6);
    const g = a.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.08, t0 + .9); g.gain.exponentialRampToValueAtTime(.0001, t0 + 2.2);
    s.connect(f); f.connect(g); g.connect(out); s.start(t0);
    /* two soft bell tones from the site's pentatonic (E and A), late, as the picture settles */
    [[1318.5, 1.3], [1760, 1.65]].forEach(([fr, at]) => {
      const o = a.createOscillator(), og = a.createGain(); o.type = "sine"; o.frequency.value = fr;
      og.gain.setValueAtTime(.0001, t0 + at); og.gain.exponentialRampToValueAtTime(.035, t0 + at + .02); og.gain.exponentialRampToValueAtTime(.0001, t0 + at + 1.4);
      o.connect(og); og.connect(out); o.start(t0 + at); o.stop(t0 + at + 1.5);
    });
    setTimeout(() => a.close && a.close(), 4200);
  }catch(e){}
}

function start(){
  if(started) return; started = true;
  const W = main.clientWidth, H = main.clientHeight;
  main.classList.remove("sd-wait"); main.classList.add("sd-run");
  setTimeout(cleanup, DUR + 400);
  chime();
  if(!W || !H) return;
  /* fine motes along the rising edge */
  const cv = document.createElement("canvas"); cv.className = "sd-cv"; cv.setAttribute("aria-hidden", "true");
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; main.appendChild(cv);
  const c = cv.getContext("2d"); c.scale(dpr, dpr);
  const motes = []; let t0 = 0;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function frame(now){
    if(!t0) t0 = now; const t = Math.min(1, (now - t0) / DUR), edge = H * (1.08 - 1.2 * ease(t));
    if(t < .92) for(let k = 0; k < 2; k++) motes.push({x:Math.random() * W, y:edge + (Math.random() - .3) * H * .08, r:.6 + Math.random() * 1.6,
      vx:(Math.random() - .5) * .25, vy:-.25 - Math.random() * .5, life:0, max:60 + Math.random() * 60});
    c.clearRect(0, 0, W, H);
    for(let i = motes.length - 1; i >= 0; i--){
      const m = motes[i]; m.life++; m.x += m.vx; m.y += m.vy;
      const a = Math.sin(Math.PI * m.life / m.max) * .55; if(m.life >= m.max){ motes.splice(i, 1); continue; }
      c.beginPath(); c.fillStyle = `rgba(255,228,176,${a.toFixed(3)})`; c.shadowColor = "rgba(255,210,140,.8)"; c.shadowBlur = 6;
      c.arc(m.x, m.y, m.r, 0, Math.PI * 2); c.fill();
    }
    if(t < 1 || motes.length) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
/* start only once the page curtain has lifted and the poster is in view (site.js adds "vis"), so nothing plays unseen */
const whenVisible = f => {
  if(main.classList.contains("vis") || !main.classList.contains("reveal")) return setTimeout(f, 250);
  const mo = new MutationObserver(() => { if(main.classList.contains("vis")){ mo.disconnect(); setTimeout(f, 250); } });
  mo.observe(main, {attributes:true, attributeFilter:["class"]});
};
const go = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => whenVisible(() => requestAnimationFrame(start)));
if(img.complete && img.naturalWidth) go(); else { img.addEventListener("load", go, {once:true}); img.addEventListener("error", cleanup, {once:true}); }
setTimeout(() => { if(!started) cleanup(); }, 9000);   /* never leave the picture hidden */
})();
