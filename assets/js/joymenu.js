/* Karlo_design — main menu as a joystick.
   The menu button (three dots) lowers a shade; a round joystick appears with four sections around it.
   Drag or turn the joystick (finger or mouse): the section under it lights up with a click sound and a short vibration
   (iPhone: haptic tick via a hidden switch, iOS 18+). Releasing on a section opens its window; a tap on a section does the same.
   Esc, the menu button or a tap outside closes everything and the shade goes back up.
   Sounds are made with the Web Audio API — no files. Texts in EN / FI / RU / UK.
   Games: add an entry to GAMES and it appears as a card in the «Game» window. */
(function(){
"use strict";
if(!window.KD || window.KDJoy) return;
const KD = window.KD, $ = (s, r) => (r || document).querySelector(s);
const here = location.pathname.split("/").pop() || "index.html";
const reduce = () => KD.reduce && KD.reduce.matches;

const TX = {
  en:{hint:"Turn the joystick — release on a section, or tap it", back:"Back", close:"Close menu", overview:"Overview", more:"More games are coming", play:"Play", now:"You are here", dlg:"Main menu",
    d_ws:"Woodworking classes for children · 2 h", d_st:"Student room: 3D plywood kits", d_lab:"Media classes for children · 1.5 h", d_prod:"Laser cutting and engraving to order",
    d_karlo:"Who makes it all — and his 3D models", d_rev:"What parents and clients say", d_contact:"Keskustori 4, Tampere",
    d_kc:"Design your own keychain", d_box:"Design a box with a lid", d_kh:"Design a key holder", d_ov:"All builders in one place"},
  fi:{hint:"Käännä ohjainta — päästä irti osion kohdalla tai napauta sitä", back:"Takaisin", close:"Sulje valikko", overview:"Yleiskatsaus", more:"Lisää pelejä on tulossa", play:"Pelaa", now:"Olet täällä", dlg:"Päävalikko",
    d_ws:"Puutyökurssit lapsille · 2 h", d_st:"Oppilaan huone: 3D-vanerisarjat", d_lab:"Mediakurssit lapsille · 1,5 h", d_prod:"Laserleikkaus ja -kaiverrus tilauksesta",
    d_karlo:"Kuka kaiken tekee — ja hänen 3D-mallinsa", d_rev:"Mitä vanhemmat ja asiakkaat sanovat", d_contact:"Keskustori 4, Tampere",
    d_kc:"Suunnittele oma avaimenperä", d_box:"Suunnittele kannellinen laatikko", d_kh:"Suunnittele avainteline", d_ov:"Kaikki suunnittelutyökalut yhdessä paikassa"},
  ru:{hint:"Крутите джойстик — отпустите на разделе или нажмите на него", back:"Назад", close:"Закрыть меню", overview:"Обзор", more:"Скоро будут новые игры", play:"Играть", now:"Вы здесь", dlg:"Главное меню",
    d_ws:"Столярные занятия для детей · 2 ч", d_st:"Комната ученика: 3D-наборы из фанеры", d_lab:"Медиа-занятия для детей · 1,5 ч", d_prod:"Лазерная резка и гравировка на заказ",
    d_karlo:"Кто всё делает — и его 3D-модели", d_rev:"Что говорят родители и клиенты", d_contact:"Keskustori 4, Тампере",
    d_kc:"Создайте свой брелок", d_box:"Создайте коробочку с крышкой", d_kh:"Создайте ключницу", d_ov:"Все конструкторы в одном месте"},
  uk:{hint:"Крутіть джойстик — відпустіть на розділі або натисніть на нього", back:"Назад", close:"Закрити меню", overview:"Огляд", more:"Незабаром будуть нові ігри", play:"Грати", now:"Ви тут", dlg:"Головне меню",
    d_ws:"Столярні заняття для дітей · 2 год", d_st:"Кімната учня: 3D-набори з фанери", d_lab:"Медіа-заняття для дітей · 1,5 год", d_prod:"Лазерне різання та гравіювання на замовлення",
    d_karlo:"Хто все робить — і його 3D-моделі", d_rev:"Що кажуть батьки та клієнти", d_contact:"Keskustori 4, Тампере",
    d_kc:"Створіть свій брелок", d_box:"Створіть коробочку з кришкою", d_kh:"Створіть ключницю", d_ov:"Усі конструктори в одному місці"},
};
const tx = k => (TX[KD.lang] || TX.en)[k];
const t = k => KD.t(k) || k;

/* games shown as cards; add new ones here */
/* the games list lives in games.js (window.KD_GAMES): a new game is one entry there */
const GAMES = window.KD_GAMES || [];

const contact = document.getElementById("contact") ? "#contact" : "about.html#contact";
const local = h => here === "index.html" && h.indexOf("index.html#") === 0 ? h.slice(10) : h;
/* the four sections, clockwise from the top left */
const SECTIONS = [
  {k:"n_3w", pages:["production.html", "medialab.html", "workshop.html", "studio.html"], items:[
    {href:"workshop.html", k:"n_ws", d:"ws"}, {href:"studio.html", k:"n_st", d:"st"}, {href:"medialab.html", k:"n_lab", d:"lab", ml:true}, {href:"production.html", k:"n_prod", d:"prod"}]},
  {k:"n_about", pages:["about.html"], items:[
    {href:"about.html#karlo", k:"n_karlo", d:"karlo"}, {href:local("index.html#reviews"), k:"n_rev", d:"rev"}, {href:contact, k:"n_contact", d:"contact"}]},
  {k:"n_cr", pages:["creator.html", "constructor.html", "box.html", "keyholder.html"], items:[
    {href:"constructor.html", k:"dd_kc", d:"kc"}, {href:"box.html", k:"dd_box", d:"box"}, {href:"keyholder.html", k:"n_kh", d:"kh"}, {href:"creator.html", tk:"overview", d:"ov"}]},
  {k:"n_game", pages:["game.html"], games:true},
];
const CUR = SECTIONS.findIndex(s => s.pages.includes(here));

/* ---------- sound (Web Audio, generated) and vibration ---------- */
let ac = null;
function audio(){
  try{
    if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(!C) return null;
      try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch(e){}   /* like the Workshop strip: plays with the ring switch off */
      ac = new C(); }
    if(ac.state !== "running"){ const r = ac.resume(); r && r.catch && r.catch(() => {}); }   /* "suspended" or iOS "interrupted" */
    return ac;
  }catch(e){ return null; }
}
/* the first real tap anywhere unlocks sound: iOS allows it only on touchend / click, not on touchstart */
function unlock(){
  const a = audio(); if(!a) return;
  try{ const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); }catch(e){}
  if(a.state === "running") ["touchend", "click", "keydown"].forEach(t => removeEventListener(t, unlock, true));
}
["touchend", "click", "keydown"].forEach(t => addEventListener(t, unlock, {capture:true, passive:true}));
/* the same «Karlo tock» as the Workshop photo strip (knob.js): a soft wooden knock plus a marimba note
   from the A-major pentatonic. Each section has its own note (A, C#, E, F#); opening a window rings the
   note «home» with its octave and fifth — the menu plays the site's melody. */
const RATE = 44100, DEG = [0, 4, 7, 9];
const NOTE = DEG.map(d => 440 * Math.pow(2, d / 12));
function tockData(f, home, seed){
  const L = home ? .62 : .36, n = Math.floor(RATE * L), d = new Float32Array(n);
  let r = seed * 7919 + 104729; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280 * 2 - 1;
  let lp = 0, lp2 = 0;
  for(let i = 0; i < n; i++){
    const t = i / RATE;
    const w = rnd(); lp += (w - lp) * .28; lp2 += (lp - lp2) * .28;
    let x = lp2 * Math.exp(-t * 520) * 2.2;                                         /* felt-damped detent tick */
    const fb = 120 + 110 * Math.exp(-t * 90);
    x += Math.sin(2 * Math.PI * fb * t) * Math.exp(-t * 60) * .55;                  /* wooden thock */
    const att = Math.min(1, t / .0015);
    x += att * (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (home ? 6.5 : 11)) * .42   /* marimba */
              + Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t * 38) * .12
              + Math.sin(2 * Math.PI * f * 10 * t) * Math.exp(-t * 90) * .03);
    if(home) x += att * (Math.sin(2 * Math.PI * f * 2 * t) * .16 + Math.sin(2 * Math.PI * f * 1.5 * t) * .12) * Math.exp(-t * 5.5);
    d[i] = x * .62 * Math.min(1, (L - t) / .03);
  }
  return d;
}
let bufs = null, lastT = 0;
function sound(note, home){
  const a = audio(); if(!a) return;
  const go = () => {
    if(!bufs) bufs = {};
    const key = note + (home ? "h" : "");
    if(!bufs[key]){ const d = tockData(NOTE[note] * (home === 2 ? .5 : 1), !!home, note + 1); const b = a.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); bufs[key] = b; }
    const now = performance.now(), dt = now - lastT; if(dt < 38) return; lastT = now;
    const g = a.createGain(); g.gain.value = .6 + .4 * Math.min(1, dt / 160); g.connect(a.destination);
    const s = a.createBufferSource(); s.buffer = bufs[key]; s.playbackRate.value = .997 + Math.random() * .006; s.connect(g); s.start();
  };
  try{
    if(a.state === "running") go();
    else{ const r = a.resume(); r && r.then && r.then(() => { try{ go(); }catch(e){} }, () => {}); }
  }catch(e){}
}
/* a soft wave: filtered noise that swells and recedes, like water on a shore — under the menu and its windows */
let waveBuf = null;
function wave(strength, dur){
  const a = audio(); if(!a) return;
  const go = () => {
    if(!waveBuf){ const n = Math.floor(a.sampleRate * 1.6), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); let lp = 0;
      for(let i = 0; i < n; i++){ lp += ((Math.random() * 2 - 1) - lp) * .35; d[i] = lp; } waveBuf = b; }
    const t0 = a.currentTime + .01, D = dur || 1.2, k = strength || 1;
    const src = a.createBufferSource(); src.buffer = waveBuf;
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.Q.value = .7;
    f.frequency.setValueAtTime(260, t0); f.frequency.exponentialRampToValueAtTime(1500, t0 + D * .35); f.frequency.exponentialRampToValueAtTime(320, t0 + D);
    const g = a.createGain(); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.2 * k, t0 + D * .32); g.gain.exponentialRampToValueAtTime(.0001, t0 + D);
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(t0); src.stop(t0 + D + .05);
  };
  try{ if(a.state === "running") go(); else{ const r = a.resume(); r && r.then && r.then(() => { try{ go(); }catch(e){} }, () => {}); } }catch(e){}
}
/* kinds: "tick" — a section lit (its note); "open" — its window opens (the note, home); "tap" — menu / back / link */
function click(kind, i){
  if(kind === "tick") sound(i, 0);
  else if(kind === "open") sound(i, 1);
  else sound(i == null ? 0 : i, 2);
}
/* vibration: Android — navigator.vibrate; iPhone (iOS 18+) has no vibrate, but toggling a hidden
   <input type="checkbox" switch> gives the system haptic tick */
let hap = null;
function buzz(){
  try{
    if(navigator.vibrate){ navigator.vibrate(15); return; }
    if(!matchMedia("(pointer:coarse)").matches) return;
    if(!hap){
      hap = document.createElement("label");
      hap.setAttribute("aria-hidden", "true");
      hap.style.cssText = "position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0";
      hap.innerHTML = '<input type="checkbox" switch tabindex="-1">';
      document.body.appendChild(hap);
    }
    const f = document.activeElement; hap.click();
    if(f && f !== document.activeElement && f.focus) f.focus({preventScroll:true});
  }catch(e){}
}

/* ---------- markup ---------- */
const SVGNS = "http://www.w3.org/2000/svg";
const ICON = {
  arrow:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8h14M9 2l6 6-6 6"/></svg>',
  back:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M15 8H1M7 2 1 8l6 6"/></svg>',
  close:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2 2 14"/></svg>',
  snake:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 46h18a8 8 0 0 0 0-16H22a8 8 0 0 1 0-16h22" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="14" r="5" fill="currentColor"/><circle cx="52" cy="44" r="3.5" fill="#D9A441"/></svg>',
};
const root = document.createElement("div");
root.className = "jm"; root.id = "jm"; root.hidden = true;
root.innerHTML = `
<div class="jm-shade"><canvas class="jm-water" aria-hidden="true"></canvas><i class="jm-rail" aria-hidden="true"></i></div>
<div class="jm-stage" role="dialog" aria-modal="true">
  <div class="jm-pad">
    <div class="jm-ring">
      <svg class="jm-svg" viewBox="-100 -100 200 200" aria-hidden="true"><defs>
        <pattern id="jmPly" patternUnits="userSpaceOnUse" x="-100" y="-100" width="200" height="200"><rect width="200" height="200" fill="#e6d1a6"/><image class="jm-tx-ply" width="200" height="200" preserveAspectRatio="none"/></pattern>
        <pattern id="jmWal" patternUnits="userSpaceOnUse" x="-100" y="-100" width="200" height="200"><rect width="200" height="200" fill="#5a3820"/><image class="jm-tx-wal" width="200" height="200" preserveAspectRatio="none"/></pattern>
        <pattern id="jmEdge" patternUnits="userSpaceOnUse" width="10" height="1.3"><rect width="10" height="1.3" fill="#e9d3a4"/><rect y=".78" width="10" height=".52" fill="#9a7448"/></pattern>
        <radialGradient id="jmSheen" cx="-30" cy="-60" r="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a2410" stop-opacity=".18"/></radialGradient>
        <radialGradient id="jmWell" cx="0" cy="0" r="34" gradientUnits="userSpaceOnUse"><stop offset=".55" stop-color="#1c130c"/><stop offset=".86" stop-color="#3b2716"/><stop offset="1" stop-color="#7a5a36"/></radialGradient>
        <linearGradient id="jmChrome" gradientUnits="userSpaceOnUse" x1="-70" y1="0" x2="70" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="#c9d1d6"/><stop offset=".38" stop-color="#fff"/><stop offset=".5" stop-color="#8d969c"/><stop offset=".62" stop-color="#fff"/><stop offset=".8" stop-color="#dfe5e8"/><stop offset="1" stop-color="#fff"/></linearGradient>
        <linearGradient id="jmSweep" gradientUnits="userSpaceOnUse" x1="-60" y1="-40" x2="60" y2="40"><stop offset="0" stop-color="#ffe9c4" stop-opacity="0"/><stop offset=".44" stop-color="#ffe9c4" stop-opacity="0"/><stop offset=".5" stop-color="#fff4de" stop-opacity=".34"/><stop offset=".56" stop-color="#ffe9c4" stop-opacity="0"/><stop offset="1" stop-color="#ffe9c4" stop-opacity="0"/>
          <animateTransform class="jm-sweep" attributeName="gradientTransform" type="translate" values="-170 0;170 0;170 0" keyTimes="0;.62;1" calcMode="spline" keySplines=".45 0 .25 1;0 0 1 1" dur="4.4s" repeatCount="indefinite"/></linearGradient>
        <filter id="jmBurn" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation=".7"/></filter>
        <filter id="jmGlow" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="b"/><feFlood flood-color="#fff" flood-opacity=".75"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs><g class="jm-secs"></g><g class="jm-divs"></g><circle class="jm-track" r="33.2"/></svg>
      <svg class="jm-wsvg" viewBox="-100 -100 200 200" aria-hidden="true"><defs><clipPath id="jmClip"></clipPath>
        <radialGradient id="jmFilm" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset=".72" stop-color="#e6eef2" stop-opacity="0"/><stop offset=".9" stop-color="#eef4f6" stop-opacity=".22"/><stop offset="1" stop-color="#f6fafb" stop-opacity=".42"/></radialGradient></defs>
        <g class="jm-wash" clip-path="url(#jmClip)"><path class="wet"/><path class="film"/><path class="foam"/></g></svg>
      <i class="jm-drift" aria-hidden="true"></i>
      <div class="jm-fx" aria-hidden="true"></div>
      <div class="jm-labels"></div>
      <div class="jm-knob" aria-hidden="true"><i class="jm-nub"></i><span></span></div>
    </div>
    <p class="jm-hint"></p>
  </div>
  <div class="jm-panel" hidden>
    <div class="jm-ph"><button type="button" class="jm-ib jm-back">${ICON.back}</button><h2 class="jm-pt"><svg class="jm-pq" viewBox="-10 -10 20 20" aria-hidden="true"></svg><span></span></h2><button type="button" class="jm-ib jm-x">${ICON.close}</button></div>
    <div class="jm-pb"></div>
  </div>
  <div class="jm-foot"></div>
</div>`;
document.body.appendChild(root);

const ring = $(".jm-ring", root), secs = $(".jm-secs", root), divs = $(".jm-divs", root), labels = $(".jm-labels", root);
const knob = $(".jm-knob", root), panel = $(".jm-panel", root), pb = $(".jm-pb", root), stage = $(".jm-stage", root);
/* the language switch and social links move here from the old menu, keeping their handlers */
const oldFoot = document.querySelector("#mnav .mfoot"); if(oldFoot) $(".jm-foot", root).appendChild(oldFoot);
const oldNav = document.getElementById("mnav"); if(oldNav){ oldNav.hidden = true; oldNav.inert = true; }

const R1 = 96, R0 = 34, GAP = 3;     /* sector radii in the 200×200 viewBox; gap in degrees between sectors */
const P = (r, deg) => { const a = deg * Math.PI / 180; return [(r * Math.cos(a)).toFixed(2), (r * Math.sin(a)).toFixed(2)]; };
function arc(a0, a1){
  const [x0, y0] = P(R1, a0), [x1, y1] = P(R1, a1), [x2, y2] = P(R0, a1), [x3, y3] = P(R0, a0);
  return `M${x0} ${y0}A${R1} ${R1} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${R0} ${R0} 0 0 0 ${x3} ${y3}Z`;
}
const CENTER = [-135, -45, 45, 135];              /* screen angles (y down) of the four section centres */
SECTIONS.forEach((s, i) => {
  /* a plywood piece: its layered edge below, the birch face, the walnut veneer (shown when lit), a sheen of light */
  const g = document.createElementNS(SVGNS, "g"), d = arc(CENTER[i] - 45 + GAP, CENTER[i] + 45 - GAP);
  g.setAttribute("class", "jm-sec" + (i === CUR ? " here" : ""));
  g.innerHTML = `<path class="e" d="${d}"/><g class="top"><path class="f" d="${d}"/><path class="w" d="${d}"/><path class="s" d="${d}"/><path class="sw" d="${d}"/><g class="t"></g><path class="fr" d="${d}"/></g>`;
  secs.appendChild(g);
  const c = document.createElementNS(SVGNS, "path"); c.setAttribute("d", d); $("#jmClip", root).appendChild(c);
  const b = document.createElement("button");
  b.type = "button"; b.className = "jm-lab" + (i === CUR ? " here" : ""); b.dataset.i = i;
  const [x, y] = P((R0 + R1) / 2 + 7, CENTER[i]);
  b.style.setProperty("--x", (x / 2) + "%"); b.style.setProperty("--y", (y / 2) + "%"); b.style.setProperty("--xn", x / 2); b.style.setProperty("--yn", y / 2);
  b.innerHTML = `<small>0${i + 1}</small><b></b>${i === CUR ? '<em class="jm-now"></em>' : ""}`;   /* hidden: the visible text is engraved in the SVG */
  labels.appendChild(b);
});
/* visible dividers: a burnt groove with a light lip, a brass pin at the outer end and a spark that runs
   along the two grooves around the lit piece. Groove k lies between sections k-1 and k (clockwise). */
const DIV = [-90, 0, 90, 180];
DIV.forEach((a, k) => {
  const g = document.createElementNS(SVGNS, "g"), [x0, y0] = P(R0 + 1, a), [x1, y1] = P(R1 - 1, a), [px, py] = P(R1 - 5, a);
  g.setAttribute("class", "jm-dv");
  const ln = c => `<line class="${c}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`;
  g.innerHTML = ln("g") + ln("l") + ln("sp") + `<circle class="rv" cx="${px}" cy="${py}" r="1.9"/><circle class="rh" cx="${(+px - .5).toFixed(2)}" cy="${(+py - .55).toFixed(2)}" r=".6"/>`;
  divs.appendChild(g);
});
const divEls = Array.from(divs.children);
const secEls = Array.from(secs.children), labEls = Array.from(labels.children);

/* ---------- engraving: each title is burnt into its plywood piece ----------
   It sits in the wood (lifts with the piece, the grain shows through the burn). Four copies make the engraving:
   a light lower lip, a soft scorched halo, the dark burn (multiplied with the grain) and a reflective white
   inlay that appears when the piece turns walnut. */
/* typography: titles are laser-engraved capitals in Manrope with open tracking (sign-maker's lettering);
   the number above is a Cormorant italic old-style figure between two hairlines — a quiet serif accent */
const TRACK = .14;                                   /* letter-spacing of the titles, in em */
function lines(raw){
  const t = raw.replace(/'/g, "\u2019");
  if(t.length <= 11 || !t.includes(" ")) return [t];
  const w = t.split(" "); let best = [t], bd = 1e9;
  for(let k = 1; k < w.length; k++){
    const a = w.slice(0, k).join(" "), b = w.slice(k).join(" ");
    if(/^[—–-]$/.test(w[k - 1]) || /^[—–-]$/.test(w[k])) continue;          /* never leave a dash hanging at a line end or start */
    const d = Math.max(a.length, b.length); if(d < bd){ bd = d; best = [a, b]; }
  }
  return best;
}
const ENG = ["hl", "halo", "bn", "cr"];
function engrave(){
  const loc = {uk:"uk", ru:"ru", fi:"fi"}[KD.lang] || "en";
  secEls.forEach((g, i) => {
    const [cx, cy] = P((R0 + R1) / 2 + 6, CENTER[i]).map(Number), ln = lines(t(SECTIONS[i].k)).map(x => x.toLocaleUpperCase(loc));
    const fs = ln.length === 1 ? 7.4 : 6.8, lh = fs * 1.32, top = cy - (ln.length - 1) * lh / 2 + (i === CUR ? -.6 : 2.4), ls = fs * TRACK;   /* «you are here» below: lift the block */
    const rows = ln.map((txt, k) => ({txt, x:cx + ls / 2, y:top + k * lh + fs * .36, cls:"jttl", fs, ls}));
    const ny = top - fs * 1.32;
    rows.push({txt:"0" + (i + 1), x:cx, y:ny, cls:"jnum", fs:8.2});
    if(i === CUR) rows.push({txt:tx("now").toLocaleUpperCase(loc), x:cx + .3, y:top + (ln.length - 1) * lh + fs * 1.5, cls:"jnow", fs:3.7, ls:.7});
    /* drawn 4× larger and scaled down: browsers keep a minimum font size, which would blow up the small numbers */
    const rule = (x1, x2) => `<line class="jrule" x1="${(x1 * 4).toFixed(1)}" y1="${((ny - 2.6) * 4).toFixed(1)}" x2="${(x2 * 4).toFixed(1)}" y2="${((ny - 2.6) * 4).toFixed(1)}"/>`;
    $(".t", g).innerHTML = `<g transform="scale(.25)">` + rule(cx - 13, cx - 6) + rule(cx + 6, cx + 13) + rows.map(r => ENG.map(k => (r.cls === "jnow" && (k === "hl" || k === "halo")) ? "" :
      `<text class="${k} ${r.cls}" x="${(r.x * 4).toFixed(1)}" y="${(r.y * 4).toFixed(1)}" font-size="${r.fs * 4}"${r.ls ? ` style="letter-spacing:${(r.ls * 4).toFixed(2)}px"` : ""} text-anchor="middle">${KD.esc(r.txt)}</text>`).join("")).join("") + `</g>`;
  });
  fit();
}
/* shrink a title that would not fit across its piece (measured once the menu is visible) */
function fit(){
  if(root.hidden) return;
  secEls.forEach(g => {
    let k = 1;
    g.querySelectorAll(".bn.jttl").forEach(el => { const w = el.getComputedTextLength(), max = 196; if(w > max) k = Math.min(k, max / w); });
    g.querySelectorAll(".bn.jnow").forEach(el => {                       /* «you are here» stays inside the piece too */
      const w = el.getComputedTextLength(), max = 150;
      if(w > max) g.querySelectorAll("text.jnow").forEach(t2 => { const f = +t2.getAttribute("font-size"); t2.setAttribute("font-size", (f * max / w).toFixed(2)); t2.style.letterSpacing = (parseFloat(t2.style.letterSpacing) * max / w).toFixed(2) + "px"; });
    });
    if(k < 1) g.querySelectorAll("text.jttl").forEach(t2 => {        /* one size for both lines of a piece */
      const fs = +t2.dataset.fs || +t2.getAttribute("font-size"); t2.dataset.fs = fs;
      t2.setAttribute("font-size", (fs * k).toFixed(2)); t2.style.letterSpacing = (fs * k * TRACK).toFixed(2) + "px";
    });
  });
}
let shine = -30; const chromeEl = $("#jmChrome", root);                                   /* direction of the light on the inlay, follows the joystick */

/* ---------- wood: birch plywood and walnut veneer, drawn once in a canvas (no image files) ---------- */
function woodTex(kind){
  const N = 384, cv = document.createElement("canvas"); cv.width = cv.height = N;
  const c = cv.getContext("2d"), im = c.createImageData(N, N), D = im.data;
  let sd = kind === "ply" ? 11 : 29; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const G = 64, g = new Float32Array(G * G).map(rnd);
  const sm = t => t * t * (3 - 2 * t);
  const noise = (u, v) => { const x = ((u % G) + G) % G, y = ((v % G) + G) % G, xi = x | 0, yi = y | 0, fx = sm(x - xi), fy = sm(y - yi), x1 = (xi + 1) % G, y1 = (yi + 1) % G;
    const a = g[yi * G + xi], b = g[yi * G + x1], cc = g[y1 * G + xi], d = g[y1 * G + x1]; return a + (b - a) * fx + (cc - a) * fy + (a - b - cc + d) * fx * fy; };
  const fbm = (u, v) => noise(u, v) * .55 + noise(u * 2.1, v * 2.1) * .28 + noise(u * 4.3, v * 4.3) * .17;
  for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){
    const u = x / N * G, v = y / N * G, i = (y * N + x) * 4;
    let r, gg, b;
    if(kind === "ply"){            /* birch: pale, soft rotary-cut bands, fine straight fibres */
      const band = .5 + .5 * Math.sin(v * 1.2 + fbm(u * .12, v * .3) * 5);
      const fib = noise(u * .22, v * 16), fib2 = noise(u * .5 + 9, v * 30), fl = fbm(u * .4, v * .2);
      const k = Math.pow(band, 4) * .3 + fib * .26 + fib2 * .12 + fl * .22;
      r = 241 - k * 36; gg = 224 - k * 42; b = 188 - k * 54;
    }else{                         /* walnut: deep brown, wavy cathedral grain, dark pores, a warm glow */
      const wav = v * 3.4 + fbm(u * .1, v * .4) * 9 + fbm(u * .8, v * 2.4) * 1.1;
      const line = Math.pow(.5 + .5 * Math.sin(wav), 3), fine = noise(u * .3, v * 26), pore = noise(u * 1.4, v * 48) > .8 ? .35 : 0;
      const glow = fbm(u * .2 + 7, v * .08);
      const k = line * .45 + fine * .2 + pore - glow * .3;
      r = 118 - k * 62; gg = 74 - k * 42; b = 43 - k * 27;
    }
    D[i] = r; D[i + 1] = gg; D[i + 2] = b; D[i + 3] = 255;
  }
  c.putImageData(im, 0, 0);
  return cv.toDataURL("image/jpeg", .86);
}
let woodDone = false;
function wood(){
  if(woodDone) return; woodDone = true;
  const ply = woodTex("ply"), wal = woodTex("wal");
  $(".jm-tx-ply", root).setAttribute("href", ply); $(".jm-tx-wal", root).setAttribute("href", wal);
  root.style.setProperty("--jmPly", `url(${ply})`); root.style.setProperty("--jmWal", `url(${wal})`);
}

/* ---------- water: the shade is a slow warm swell flowing from the dark top into white ----------
   A low-resolution height field (one cell ≈ 6 px, the browser smooths it): a travelling swell plus real ripples
   (wave equation). The joystick pushes the water — a bow wave runs off the board in the direction you push,
   and the swell turns to flow that way. Light from the top-left; the slope bends the background colour like
   looking through water. */
/* ---------- the swell washes over the rim of the pieces ----------
   A thin film of water creeps onto the outer edge of the board and slides back, with a foam line at its front
   and the wood left darker where it was wet. It moves with the background swell; pushing the joystick
   sends a bigger wave over the side you push toward. */
const WN = 120, wetD = new Float32Array(WN);
const washEl = {wet:$(".jm-wash .wet", root), film:$(".jm-wash .film", root), foam:$(".jm-wash .foam", root)};
function wash(ph, push){
  const pa = push ? Math.atan2(push.y, push.x) : 0, pm = push ? Math.min(1, push.m) : 0;
  const pts = [], wpts = [];
  for(let k = 0; k < WN; k++){
    const a = k / WN * Math.PI * 2;
    let d = -1.2 + 6 * Math.pow(.5 + .5 * Math.sin(3 * a - ph * 2.2 + Math.sin(a * 2 + ph) * .8), 3) * (.6 + .4 * Math.sin(a + ph * .7))
          + 3.2 * Math.pow(Math.max(0, Math.sin(5 * a + ph * 3.1)), 2) * (.5 + .5 * Math.sin(ph * 1.7 + a * 2))
          + .7 * Math.sin(17 * a - ph * 4.3) + .4 * Math.sin(29 * a + ph * 5.1);
    if(pm) d += 13 * pm * Math.pow(Math.max(0, Math.cos(a - pa)), 3);
    wetD[k] = Math.max(wetD[k] * .994 - .004, d + 1.2);
    pts.push([(R1 - d) * Math.cos(a), (R1 - d) * Math.sin(a)]); wpts.push([(R1 - wetD[k]) * Math.cos(a), (R1 - wetD[k]) * Math.sin(a)]);
  }
  const ring = "M104 0A104 104 0 1 0 -104 0A104 104 0 1 0 104 0Z";
  const poly = q => "M" + q.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
  washEl.film.setAttribute("d", ring + poly(pts)); washEl.wet.setAttribute("d", ring + poly(wpts)); washEl.foam.setAttribute("d", poly(pts));
}
const water = (() => {
  const cv = $(".jm-water", root), cx = cv.getContext("2d", {alpha:false});
  const S = 6, STOPS = [[0, 13, 11, 9], [.2, 20, 16, 13], [.42, 44, 35, 26], [.6, 112, 91, 66], [.76, 200, 184, 158], [.9, 238, 232, 221], [1, 248, 244, 237]];
  let W = 0, H = 0, A, B, HF, img, base, raf = 0, last = 0, ph = 0, run = false;
  let fx = .26, fy = .97, tx = .26, ty = .97, push = null, spd = 0;
  function size(){
    W = Math.ceil(innerWidth / S) + 2; H = Math.ceil(innerHeight / S) + 2;
    cv.width = W; cv.height = H; A = new Float32Array(W * H); B = new Float32Array(W * H); HF = new Float32Array(W * H);
    img = cx.createImageData(W, H); base = new Float32Array(H * 3);
    for(let y = 0; y < H; y++){
      const t = y / (H - 1); let k = 0; while(k < STOPS.length - 2 && t > STOPS[k + 1][0]) k++;
      const p = STOPS[k], q = STOPS[k + 1], f = Math.min(1, Math.max(0, (t - p[0]) / (q[0] - p[0]))), e = f * f * (3 - 2 * f);
      for(let c = 0; c < 3; c++) base[y * 3 + c] = p[c + 1] + (q[c + 1] - p[c + 1]) * e;
    }
  }
  function drop(gx, gy, amp, rad){
    const r = rad || 2;
    for(let y = -r; y <= r; y++) for(let x = -r; x <= r; x++){
      const X = Math.round(gx) + x, Y = Math.round(gy) + y; if(X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue;
      const d = (x * x + y * y) / (r * r); if(d <= 1) A[Y * W + X] += amp * (1 - d);
    }
  }
  let RC = null;
  function ringC(){ if(RC) return RC; const r = ring.getBoundingClientRect(); return RC = {x:(r.left + r.width / 2) / S + 1, y:(r.top + r.height / 2) / S + 1, R:r.width / 2 / S}; }
  function frame(now){
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    const m = push ? Math.min(1, push.m) : 0;
    if(push){ tx = push.x; ty = push.y; } else { tx = .26; ty = .97; }
    fx += (tx - fx) * .04; fy += (ty - fy) * .04; const fl = Math.hypot(fx, fy) || 1;
    spd += ((push ? 1 + 2.2 * m : 1) - spd) * .06; ph += dt * 1.25 * spd;
    if(push && m > .15){                                     /* bow wave at the board's edge, where the joystick points */
      const c = ringC(); drop(c.x + push.x * (c.R + 2), c.y + push.y * (c.R + 2), -1.6 * m, 3);
    }
    /* ripples: the wave equation */
    for(let y = 1; y < H - 1; y++) for(let x = 1, i = y * W + 1; x < W - 1; x++, i++){
      B[i] = ((A[i - 1] + A[i + 1] + A[i - W] + A[i + W]) * .5 - B[i]) * .982;
    }
    const T = A; A = B; B = T;
    /* swell along the flow + a slower cross wave; plus the ripples */
    const ux = fx / fl, uy = fy / fl, cxg = W / 2, cyg = H / 2;
    for(let y = 0, i = 0; y < H; y++){
      const yy = y - cyg;
      for(let x = 0; x < W; x++, i++){
        const xx = x - cxg, along = xx * ux + yy * uy, across = xx * -uy + yy * ux;
        HF[i] = .95 * Math.sin(along * .11 - ph * 2.2 + Math.sin(across * .07 + ph * .6) * 1.1)
              + .55 * Math.sin(along * .23 - ph * 3.1 + across * .05)
              + .35 * Math.sin(across * .16 + along * .05 + ph * 1.3) + A[i] * .9;
      }
    }
    const d = img.data;
    for(let y = 0, i = 0; y < H; y++) for(let x = 0; x < W; x++, i++){
      const sx = HF[x < W - 1 ? i + 1 : i] - HF[x > 0 ? i - 1 : i], sy = HF[y < H - 1 ? i + W : i] - HF[y > 0 ? i - W : i];
      const ry = Math.max(0, Math.min(H - 1, Math.round(y + sy * 1.5))) * 3;   /* refraction: the gradient bends */
      const L = -(sx * .55 + sy * .85), t = y / H;
      const sh = L * (15 + 12 * t), spec = L > .3 ? Math.min(34, (L - .3) * (L - .3) * 160) : 0;
      const o = i * 4;
      d[o]     = base[ry]     + sh * 1.05 + spec;
      d[o + 1] = base[ry + 1] + sh * .92 + spec * .93;
      d[o + 2] = base[ry + 2] + sh * .72 + spec * .78;
      d[o + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    wash(ph, push);
    if(run) raf = requestAnimationFrame(frame);
  }
  addEventListener("resize", () => { RC = null; if(run || !root.hidden) size(); });
  return {
    start(){ RC = null; if(!W || cv.width !== Math.ceil(innerWidth / S) + 2) size(); run = !reduce(); last = 0; cancelAnimationFrame(raf);
      if(run){ const c = ringC(); drop(c.x, c.y, 10, 4); if(mbtn){ const b = mbtn.getBoundingClientRect(); drop((b.left + b.width / 2) / S + 1, (b.top + b.height / 2) / S + 1, 14, 3); } raf = requestAnimationFrame(frame); } else frame(performance.now()); },
    stop(){ run = false; cancelAnimationFrame(raf); push = null; },
    push(x, y, m){ push = m > 0 ? {x, y, m} : null; },
    kick(i){ if(!run || i < 0) return; const c = ringC(), a = CENTER[i] * Math.PI / 180; drop(c.x + Math.cos(a) * (c.R + 3), c.y + Math.sin(a) * (c.R + 3), 9, 3); }
  };
})();

function texts(){
  labEls.forEach((b, i) => { $("b", b).textContent = t(SECTIONS[i].k); const n = $(".jm-now", b); if(n) n.textContent = tx("now"); b.setAttribute("aria-label", t(SECTIONS[i].k) + (n ? " — " + tx("now") : "")); });
  engrave();
  $(".jm-hint", root).textContent = tx("hint");
  $(".jm-back", root).setAttribute("aria-label", tx("back")); $(".jm-x", root).setAttribute("aria-label", tx("close"));
  stage.setAttribute("aria-label", tx("dlg"));
  if(openSec >= 0) fillPanel(openSec);
}

/* ---------- selection ---------- */
let sel = -1, openSec = -1, isOpen = false, busy = false;
function select(i, quiet){
  if(i === sel) return;
  sel = i;
  secEls.forEach((p, j) => p.classList.toggle("on", j === i));
  labEls.forEach((b, j) => b.classList.toggle("on", j === i));
  divEls.forEach((d, k) => d.classList.toggle("lit", i >= 0 && (k === i || k === (i + 3) % 4)));
  ring.classList.toggle("has", i >= 0);
  if(i >= 0){ restart(secEls[i], "pop"); secEls.forEach(p => p.classList.remove("pk")); }
  if(i >= 0 && !quiet){ click("tick", i); buzz(); water.kick(i); restart(knob, "tk"); dust(i); }
}
/* re-run a one-shot CSS animation */
function restart(el, c){ el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); }
/* sawdust and a few sparks fly off the outer edge of the piece that just clicked in */
const fx = $(".jm-fx", root);
function dust(i){
  if(reduce()) return;
  const a0 = CENTER[i];
  for(let k = 0; k < 9; k++){
    const a = (a0 + (Math.random() - .5) * 70) * Math.PI / 180, r = R1 - 2 - Math.random() * 8;
    const p = document.createElement("i"), spark = k < 3;
    p.className = spark ? "sk" : "ds";
    const out = 14 + Math.random() * 26;
    p.style.cssText = `left:${(50 + r * Math.cos(a) / 2).toFixed(2)}%;top:${(50 + r * Math.sin(a) / 2).toFixed(2)}%;`
      + `--dx:${(Math.cos(a) * out).toFixed(1)}px;--dy:${(Math.sin(a) * out + (spark ? -6 : 10)).toFixed(1)}px;--r:${(Math.random() * 360).toFixed(0)}deg;animation-delay:${(Math.random() * .06).toFixed(2)}s`;
    fx.appendChild(p); setTimeout(() => p.remove(), 1000);
  }
}
/* point the joystick at a section without a finger (keyboard, wheel): the knob leans that way */
function aim(i){
  if(i < 0 || reduce()) return;
  const a = CENTER[i] * Math.PI / 180;
  ring.style.setProperty("--kx", Math.cos(a).toFixed(3)); ring.style.setProperty("--ky", Math.sin(a).toFixed(3)); ring.style.setProperty("--km", .45);
  knob.style.setProperty("--a", (CENTER[i] + 90) + "deg");
  knob.style.transform = `translate(${(Math.cos(a) * 9).toFixed(1)}px, ${(Math.sin(a) * 9).toFixed(1)}px)`;
  clearTimeout(aim.t); aim.t = setTimeout(() => { if(!drag){ knob.style.transform = ""; ring.style.setProperty("--km", 0); } }, 650);
}
/* while nobody touches it, the pieces lift one after another — «turn me» */
let invT = 0, invK = 0;
function invite(on){
  clearInterval(invT); secEls.forEach(p => p.classList.remove("pk"));
  if(!on || reduce()) return;
  invT = setInterval(() => {
    if(!isOpen || drag || sel >= 0 || !panel.hidden){ secEls.forEach(p => p.classList.remove("pk")); return; }
    secEls.forEach((p, j) => p.classList.toggle("pk", j === invK)); invK = (invK + 1) % 4;
  }, 900);
}
const sectorOf = deg => Math.floor((((deg + 180) % 360) + 360) % 360 / 90) % 4;

/* drag / turn: the knob follows the finger inside the ring; the direction chooses the section */
let drag = null;
function geo(){ const r = ring.getBoundingClientRect(); return {cx:r.left + r.width / 2, cy:r.top + r.height / 2, R:r.width / 2}; }
function track(e){
  const g = drag.g, dx = e.clientX - g.cx, dy = e.clientY - g.cy, d = Math.hypot(dx, dy);
  const max = g.R * .2, k = d > max ? max / d : 1;
  knob.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`;
  const deg = Math.atan2(dy, dx) * 180 / Math.PI;
  knob.style.setProperty("--a", (deg + 90) + "deg");
  if(Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
  const onKnob = d < g.R * .2, m = Math.min(1, d / max);
  ring.style.setProperty("--kx", (dx / (d || 1)).toFixed(3)); ring.style.setProperty("--ky", (dy / (d || 1)).toFixed(3)); ring.style.setProperty("--km", m.toFixed(3));
  ring.style.setProperty("--sh", ((deg + 180) / 3.6).toFixed(1) + "%"); shine = deg; chromeEl.setAttribute("gradientTransform", `rotate(${(deg * .6).toFixed(0)})`);
  water.push(dx / (d || 1), dy / (d || 1), m);
  select(onKnob ? -1 : sectorOf(deg));
}
ring.addEventListener("pointerdown", e => {
  if(!isOpen || busy || e.button > 0) return;
  e.preventDefault();
  audio();                                           /* unlocks sound inside the gesture (iOS) */
  try{ ring.setPointerCapture(e.pointerId); }catch(x){}
  hover(-1);
  drag = {id:e.pointerId, x:e.clientX, y:e.clientY, moved:false, g:geo()};
  ring.classList.add("drag"); track(e);
});
ring.addEventListener("pointermove", e => { if(drag && e.pointerId === drag.id) track(e); });
function release(e, cancel){
  if(!drag || e.pointerId !== drag.id) return;
  drag = null; ring.classList.remove("drag");
  knob.style.transform = ""; ring.style.setProperty("--km", 0); water.push(0, 0, 0);
  if(!cancel && sel >= 0) openPanel(sel); else select(-1, true);
}
ring.addEventListener("pointerup", e => release(e, false));
ring.addEventListener("pointercancel", e => release(e, true));
/* keyboard: Tab to a section and Enter; arrows turn the joystick */
labEls.forEach(b => {
  b.addEventListener("click", e => { if(e.detail === 0){ select(+b.dataset.i, true); openPanel(+b.dataset.i); } });   /* keyboard «click» only */
  b.addEventListener("focus", () => { select(+b.dataset.i, true); if(b.matches(":focus-visible")) secEls[+b.dataset.i].classList.add("kf"); });
  b.addEventListener("blur", () => secEls[+b.dataset.i].classList.remove("kf"));
});
/* mouse: hovering a piece lifts it slightly and leans the board a little toward it (no sound until it is chosen) */
let hov = -1;
function hover(i){
  if(i === hov) return; hov = i;
  secEls.forEach((p, j) => p.classList.toggle("hov", j === i));
  if(reduce()) return;
  if(i < 0){ ring.style.setProperty("--km", 0); return; }
  const a = CENTER[i] * Math.PI / 180;
  ring.style.setProperty("--kx", Math.cos(a).toFixed(3)); ring.style.setProperty("--ky", Math.sin(a).toFixed(3)); ring.style.setProperty("--km", .28);
}
ring.addEventListener("pointermove", e => {
  if(drag || e.pointerType !== "mouse" || !isOpen) return;
  const g = geo(), dx = e.clientX - g.cx, dy = e.clientY - g.cy, d = Math.hypot(dx, dy);
  hover(d > g.R * R0 / 100 && d < g.R * R1 / 100 ? sectorOf(Math.atan2(dy, dx) * 180 / Math.PI) : -1);
});
ring.addEventListener("pointerleave", () => { if(!drag) hover(-1); });
/* mouse wheel / trackpad: turning the wheel turns the joystick one click per notch */
let wAcc = 0, wT = 0;
ring.addEventListener("wheel", e => {
  if(!isOpen || busy || !panel.hidden) return;
  e.preventDefault();
  wAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  clearTimeout(wT); wT = setTimeout(() => { wAcc = 0; }, 220);
  if(Math.abs(wAcc) < 40) return;
  const m = wAcc > 0 ? 1 : -1; wAcc = 0;
  const i = ((sel < 0 ? (m > 0 ? -1 : 0) : sel) + m + 4) % 4; select(i); aim(i); labEls[i].focus({preventScroll:true});
}, {passive:false});
stage.addEventListener("keydown", e => {
  if(!panel.hidden || !isOpen) return;
  const m = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[e.key];
  if(m){ e.preventDefault(); const i = ((sel < 0 ? (m > 0 ? -1 : 0) : sel) + m + 4) % 4; select(i); aim(i); labEls[i].focus(); }
});

/* ---------- windows ---------- */
function opt(href, title, n, ml, desc){
  return `<a class="jm-opt" href="${KD.esc(href)}"${ml ? " data-jml" : ""}${href.split("#")[0] === here && href.indexOf("#") < 0 ? ' aria-current="page"' : ""}><small>0${n}</small>`
    + `<span class="jm-ot"><b>${KD.esc(title)}</b>${desc ? `<em>${KD.esc(desc)}</em>` : ""}</span><i>${ICON.arrow}</i></a>`;
}
/* the little joystick in the window's title: which of the four sections this window belongs to */
function quad(i){
  const q = (r, d) => { const a = d * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); };
  return CENTER.map((c, j) => { const a0 = c - 45 + 7, a1 = c + 45 - 7;
    return `<path class="${j === i ? "on" : ""}" d="M${q(9, a0)}A9 9 0 0 1 ${q(9, a1)}L${q(3.8, a1)}A3.8 3.8 0 0 0 ${q(3.8, a0)}Z"/>`; }).join("") + `<circle r="2.2"/>`;
}
function fillPanel(i){
  const s = SECTIONS[i], L = KD.lang;
  $(".jm-pt span", root).textContent = t(s.k); $(".jm-pq", root).innerHTML = quad(i);
  panel.dataset.i = i;
  if(s.games){
    pb.innerHTML = `<div class="jm-cards">` + GAMES.map(g => `<a class="jm-card" href="${KD.esc(g.href)}"><span class="jm-ic">${g.svg || ICON[g.icon] || ""}</span>
      <b>${KD.esc(g.title[L] || g.title.en)}</b><p>${KD.esc(g.desc[L] || g.desc.en)}</p><span class="jm-play">${KD.esc(tx("play"))} ${ICON.arrow}</span></a>`).join("") +
      `<div class="jm-card soon" aria-hidden="true"><span class="jm-ic">+</span><p>${KD.esc(tx("more"))}</p></div></div>`;
  }else pb.innerHTML = `<div class="jm-opts">` + s.items.map((it, n) => opt(it.href, it.tk ? tx(it.tk) : t(it.k), n + 1, it.ml, it.d ? tx("d_" + it.d) : "")).join("") + `</div>`;
}
let openedAt = 0;
function openPanel(i){
  if(busy) return;
  click("open", i); wave(.7, 1.1); buzz(); openSec = i; openedAt = performance.now(); fillPanel(i);
  root.classList.add("sub"); panel.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add("in")));
  setTimeout(() => { const f = $(".jm-opt, .jm-card", panel); f && f.focus({preventScroll:true}); }, reduce() ? 60 : 520);
}
function closePanel(){
  if(openSec < 0) return;
  const i = openSec; openSec = -1;
  panel.classList.remove("in"); root.classList.remove("sub"); select(-1, true);
  setTimeout(() => { if(openSec < 0) panel.hidden = true; }, reduce() ? 120 : 700);
  labEls[i] && labEls[i].focus({preventScroll:true});
}
$(".jm-back", root).addEventListener("click", () => { click("tick", 2); closePanel(); });
$(".jm-x", root).addEventListener("click", () => { click("tap", 2); wave(.6, 1.2); close(); });
/* following a link: close the menu, then go (Media Lab keeps its camera-flash transition) */
panel.addEventListener("click", e => {
  const a = e.target.closest("a[href]"); if(!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
  if(performance.now() - openedAt < 500){ e.preventDefault(); return; }   /* the tap that opened the window must not press a link in it */
  e.preventDefault(); click("tap", 2);
  const href = a.getAttribute("href"), u = new URL(href, location.href);
  const samePage = u.pathname === location.pathname && u.hash;
  if(a.hasAttribute("data-jml") && KD.flashTo){ close(true); KD.flashTo(u.href, e.clientX, e.clientY); return; }
  if(!samePage && KD.leave && !reduce()){ root.classList.add("go"); wave(.6, 1); setTimeout(() => KD.leave(u.href), 260); return; }   /* the window melts, the page curtain follows */
  close(!samePage);
  if(samePage){ setTimeout(() => { const el = document.getElementById(u.hash.slice(1)); el ? el.scrollIntoView({behavior:reduce() ? "auto" : "smooth"}) : location.hash = u.hash; }, reduce() ? 80 : 450); return; }
  KD.leave ? KD.leave(u.href) : (location.href = u.href);
});

/* ---------- open / close ---------- */
const mbtn = document.getElementById("mbtn"), hdr = document.getElementById("hdr"), html = document.documentElement;
if(mbtn){ mbtn.setAttribute("aria-controls", "jm"); mbtn.setAttribute("aria-expanded", "false"); }
let lastFocus = null, closeT = 0;
/* keyboard users: focus goes into the menu and stays there; the page underneath is inert while it is open */
let kbd = false;
addEventListener("keydown", e => { if(e.key === "Tab" || e.key === "Enter" || e.key === " ") kbd = true; }, true);
addEventListener("pointerdown", () => { kbd = false; }, true);
let inerted = [];
function setInert(on){
  if(on){ inerted = [...document.body.children].filter(el => el !== root && !(mbtn && el.contains(mbtn)) && !el.inert && el.tagName !== "SCRIPT"); inerted.forEach(el => { el.inert = true; }); }
  else { inerted.forEach(el => { el.inert = false; }); inerted = []; }
}
const focusables = () => [mbtn, ...root.querySelectorAll("button, a[href]")].filter(el => el && !el.closest("[hidden]") && el.getClientRects().length);
addEventListener("keydown", e => {
  if(e.key !== "Tab" || !isOpen) return;
  const f = focusables(); if(!f.length) return;
  const i = f.indexOf(document.activeElement);
  e.preventDefault();
  f[(i < 0 ? 0 : i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
});
function open(){
  if(isOpen) return;
  isOpen = true; busy = true; clearTimeout(closeT);
  lastFocus = document.activeElement;
  texts(); select(-1, true); wood();
  if(mbtn){ const b = mbtn.getBoundingClientRect(); root.style.setProperty("--ox", (b.left + b.width / 2) + "px"); root.style.setProperty("--oy", (b.top + b.height / 2) + "px"); }
  root.hidden = false; root.classList.remove("out", "go"); fit(); water.start();
  html.classList.add("jm-open"); document.body.classList.add("locked");
  hdr && hdr.classList.remove("hide");
  mbtn && mbtn.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("in")));
  setTimeout(() => { busy = false; }, reduce() ? 150 : 900);
  setInert(true); invite(true);
  if(kbd) setTimeout(() => { if(isOpen && panel.hidden) labEls[Math.max(0, CUR)].focus({preventScroll:true}); }, reduce() ? 60 : 420);
}
/* closing: what floats over the water (the window or the board) turns into a light smoke that rises and thins out */
function smoke(el){
  if(!el || reduce()) return;
  const r = el.getBoundingClientRect(); if(!r.width) return;
  const N = Math.round(Math.min(18, 8 + r.width * r.height / 14000));
  for(let k = 0; k < N; k++){
    const p = document.createElement("i"); p.className = "jm-puff";
    const s = 70 + Math.random() * 90;
    p.style.cssText = `left:${(r.left + Math.random() * r.width - s / 2).toFixed(0)}px;top:${(r.top + Math.random() * r.height - s / 2).toFixed(0)}px;width:${s.toFixed(0)}px;height:${s.toFixed(0)}px;`
      + `--dx:${((Math.random() - .5) * 60).toFixed(0)}px;--dy:${(-40 - Math.random() * 90).toFixed(0)}px;--sc:${(1.8 + Math.random() * 1.4).toFixed(2)};animation-delay:${(Math.random() * .22).toFixed(2)}s`;
    root.appendChild(p); setTimeout(() => p.remove(), 1900);
  }
}
function close(fast){
  if(!isOpen) return;
  isOpen = false; drag = null; invite(false);
  if(!fast) smoke(openSec >= 0 ? panel : ring);
  root.classList.remove("in"); root.classList.add("out");
  html.classList.remove("jm-open"); mbtn && mbtn.setAttribute("aria-expanded", "false"); setInert(false);
  const d = reduce() || fast ? 250 : 1500;
  closeT = setTimeout(() => {
    water.stop(); root.hidden = true; root.classList.remove("out", "sub"); panel.classList.remove("in"); panel.hidden = true; openSec = -1;
    document.body.classList.remove("locked");
  }, d);
  if(!fast && lastFocus && lastFocus.focus) lastFocus.focus({preventScroll:true});
}
function toggle(){ click("tap", isOpen ? 2 : 0); wave(isOpen ? .6 : 1, isOpen ? 1 : 1.4); buzz(); isOpen ? close() : open(); }
/* tap outside the joystick and the window closes the menu */
root.addEventListener("pointerdown", e => {
  if(!isOpen || busy) return;
  if(e.target.closest(".jm-ring, .jm-panel, .jm-foot, .jm-hint")) return;
  close();
});
addEventListener("keydown", e => { if(e.key === "Escape" && isOpen){ e.preventDefault(); close(); mbtn && mbtn.focus(); } });
addEventListener("pageshow", () => { if(isOpen) close(true); });
KD.onLang(texts); texts();

window.KDJoy = {open, close, toggle, get isOpen(){ return isOpen; }, games:GAMES};
})();
