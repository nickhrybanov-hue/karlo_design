/* The menu of the drum machine for the box-style panel (kd-dock.js) and its sound. A melody's picture = its notes on a strip, worked out from KDBeat.song: the same table that cuts the discs.
   «Listen» turns the machine and sounds a note at the very moment its hammer falls in the 3D view; without the 3D it keeps the time itself. Web Audio, no files, only after a tap. */
(function(root){
"use strict";
const KB = root.KDBeat, doc = root.document; if(!KB) return;
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), p = d => `<path d="${d}"/>`, l = d => `<path class="l" d="${d}"/>`, k = d => `<path class="k" d="${d}"/>`, n1 = v => +v.toFixed(1), pl = (P, f) => "M" + P.map(q => { const [x, y] = f(q); return n1(x) + " " + n1(y); }).join("L") + "Z";
const ring = (x, y, r) => `M${n1(x - r)} ${n1(y)}a${r} ${r} 0 1 0 ${n1(2 * r)} 0a${r} ${r} 0 1 0 ${n1(-2 * r)} 0Z`;
/* the look: the outline of the stage with its picture */
const look = v => { const Y = KB.TYPES[v], w = 62; if(!Y) return ""; const s = 34 / (2 * w), f = ([x, y]) => [24 + x * s, 45 - (y - 92) * .46], A = KB.getArt(Y.art); let h = p(pl(KB.TOP[Y.top](w), f)); if(A){ const X = A.o.map(q => q[0]), Q = A.o.map(q => q[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Q), d = Math.max(...Q), z = Math.min(20 / (b - a), 18 / (d - c)); h += k(pl(A.o, q => [24 + (q[0] - (a + b) / 2) * z, 34 - (q[1] - c) * z])); } return h; };
const notes = o => { const S = KB.song(o), F = {0:0, 2:1, 4:2, 5:3, 7:4, 9:5}, lo = Math.min(...S.notes.map(q => q[1])), y = v => 38 - (F[v] === undefined ? v : F[v]) * 5.4; return l([0, 1, 2, 3].map(i => `M3 ${38 - i * 9}H45`).join("")) + k(S.notes.map(([i, v]) => ring(4.5 + 39 * i / S.n, y(v), 2)).join("")); };
const drum = v => { const B = KB.BEATS[v]; if(!B) return ""; return l("M3 17H45M3 33H45") + k(B[0].map(i => ring(7 + i * 5, 33, 4)).join("") + B[1].map(i => ring(7 + i * 5, 17, 2.8)).join("")); };
const icon = (f, v, P) => f === "type" ? look(v) : f === "mel" ? notes({mel:v, text:(P || {}).text}) : f === "beat" ? drum(v) : "";
root.KDDockBox = Object.assign(root.KDDockBox || {}, {beat:{icon, big:["type", "mel"], tap:N("Press «Listen»: the hammers play your melody", "Paina «Kuuntele»: vasarat soittavat sävelmäsi", "Нажми «Послушать»: молоточки сыграют твою мелодию", "Натисни «Послухати»: молоточки зіграють твою мелодію"),
  tabs:[["song", '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>', N("Melody", "Sävelmä", "Мелодия", "Мелодія"), ["mel", "text"]],
    ["look", '<path d="M4 20V10l8-6 8 6v10z"/><path d="M9.500 20v-6h5v6"/>', N("Look", "Ulkoasu", "Вид", "Вигляд"), ["type"]],
    ["drum", '<ellipse cx="12" cy="9" rx="8" ry="3"/><path d="M4 9v8c0 1.700 3.600 3 8 3s8-1.300 8-3V9M7 11.500l3 8M17 11.500l-3 8"/>', N("Rhythm", "Rytmi", "Ритм", "Ритм"), ["beat"]],
    ["bars", '<path d="M4 5h3v14H4zM10.500 7h3v10h-3zM17 9h3v6h-3z"/>', N("Bars", "Laatat", "Пластинки", "Пластинки"), ["L"]]],
  /* without the side towards you, the front wall and the scenery: the discs, the hammers and the bars */
  inside:m => Object.assign({}, m, {parts:m.parts.filter(q => !/^(sideR|front|hubR|washR|crank|grip|knob|wheel.R|nut.R|ring..R|bush.R)/.test(q.name))})}});
if(!doc) return;

/* ---------- sound ---------- */
let ac = null, out = null, noise = null; const T2 = 2 * Math.PI;
function wake(){ try{ if(!ac){ const C = root.AudioContext || root.webkitAudioContext; if(!C) return false; ac = new C(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate); const d = noise.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if(ac.state === "suspended") ac.resume(); return true; }catch(e){ return false; } }
function tone(f, g, len, type, to){ const t = ac.currentTime, o = ac.createOscillator(), a = ac.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if(to) o.frequency.exponentialRampToValueAtTime(to, t + len * .6); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .002); a.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(a).connect(out); o.start(t); o.stop(t + len + .02); }
function knock(g, hz, len){ const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; f.type = "bandpass"; f.frequency.value = hz; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f).connect(a).connect(out); s.start(t); s.stop(t + len); }
/* a free wooden bar: its second tone is 2.76 times higher and dies at once. 3 mm birch, 100 mm long: about 1180 Hz by calculation */
const bar = len => { const f = 1180 * (100 / len) ** 2; tone(f, .34, .34); tone(f * 2.756, .09, .07); knock(.12, 2600, .02); };
const beat = low => { tone(low ? 190 : 270, low ? .5 : .28, .14, "sine", low ? 110 : 190); knock(low ? .3 : .24, low ? 700 : 1500, .06); };

/* ---------- the button and the time ---------- */
const D = () => ((root.STUDIO_DICT || {})[root.KD && KD.lang] || (root.STUDIO_DICT || {}).en || {}), stage = doc.getElementById("stStage"); if(!stage) return;
const css = doc.createElement("style"); css.textContent = ".bt-play{position:absolute;left:14px;bottom:44px;z-index:6;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px 0 14px;border-radius:22px;border:1px solid var(--gold,#d9a441);background:rgba(28,20,12,.86);color:#fff4dc;font:600 15px Manrope,sans-serif;cursor:pointer}.bt-play[hidden]{display:none}.bt-play svg{width:18px;height:18px;fill:var(--gold,#d9a441)}.bt-play[aria-pressed=true]{background:var(--gold,#d9a441);color:#23170b}.bt-play[aria-pressed=true] svg{fill:#23170b}.bt-play:focus-visible{outline:3px solid #fff;outline-offset:2px}.dk-sheet .bt-play{display:none}"; doc.head.append(css);
const b = doc.createElement("button"); b.type = "button"; b.className = "bt-play"; b.hidden = true; stage.append(b);
["pointerdown", "touchstart", "dblclick"].forEach(v => b.addEventListener(v, e => e.stopPropagation(), {passive:true}));
let on = false, last = 0, own = 0, was = 0, raf = 0;
const mine = () => root.STUDIO && STUDIO.kind === "beat";
function draw(){ const s = D(); b.hidden = !mine(); b.setAttribute("aria-pressed", on); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? "M6 6h12v12H6z" : "M7 4l13 8-13 8z"}"/></svg><span>${on ? s.be_stop : s.be_play}</span>`; }
const st = () => root.ST3D && ST3D.state ? ST3D.state("crank") : null, SPEED = 4.2 * .19;   /* as studio3d.js turns it */
let data = null;   /* what sounds in one turn: from the settings, so it is there before the parts are */
function plan(){ const P = STUDIO.params, S = KB.song(P), L = +P.L || 88; data = {n:S.n, ev:S.notes.map(([i, v]) => [i, () => bar(L * Math.pow(2, -v / 24))]).concat(KB.drums(P, S.n).flatMap((h, j) => h.map(i => [i, () => beat(!j)])))}; }
function tick(now){ if(!on) return; if(!mine() || doc.hidden){ stop(); return; } raf = requestAnimationFrame(tick); const q = st(); own += Math.min(.1, (now - was) / 1000) * SPEED; was = now;
  if(q && !q.on) ST3D.toggle("crank");   /* the 3D stops by itself after a while */
  const a = q ? -q.cur : own, d = data; let s0 = last / T2 * d.n, s1 = a / T2 * d.n; last = a; if(s1 < s0 || s1 - s0 > 4) return;   /* a new model begins again */
  for(const [i, f] of d.ev){ const h = i + .82; if(Math.floor((s1 - h) / d.n) > Math.floor((s0 - h) / d.n)) f(); } }
function start(){ if(!wake()) return; plan(); on = true; own = 0; was = performance.now(); const q = st(); last = q ? -q.cur : 0; if(q && !q.on) ST3D.toggle("crank"); draw(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
function stop(){ if(!on) return; on = false; cancelAnimationFrame(raf); const q = st(); if(q && q.on) ST3D.toggle("crank"); draw(); }
b.addEventListener("click", e => { e.stopPropagation(); on ? stop() : start(); });
doc.addEventListener("st:model", () => { if(on){ if(mine()) plan(); else stop(); } draw(); });
doc.addEventListener("visibilitychange", () => { if(doc.hidden) stop(); });
if(root.KD && KD.onLang) KD.onLang(draw); draw();
/* who types digits wants their own melody: choose it for them */
const ctl = doc.getElementById("stCtl"); if(ctl) ctl.addEventListener("input", e => { if(!mine() || e.target.name !== "text" || !/[1-6]/.test(e.target.value)) return; const r = ctl.querySelector('input[name="mel"][value="own"]'); if(r && !r.checked){ r.checked = true; r.dispatchEvent(new Event("input", {bubbles:true})); } });
root.KDBeatSound = {start, stop, get on(){ return on; }};
})(typeof window !== "undefined" ? window : globalThis);
