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
  en:{hint:"Drag the joystick to a section — or tap it", back:"Back", close:"Close menu", overview:"Overview", more:"More games are coming", play:"Play", now:"You are here", dlg:"Main menu"},
  fi:{hint:"Vedä ohjain osioon — tai napauta sitä", back:"Takaisin", close:"Sulje valikko", overview:"Yleiskatsaus", more:"Lisää pelejä on tulossa", play:"Pelaa", now:"Olet täällä", dlg:"Päävalikko"},
  ru:{hint:"Потяните джойстик к разделу — или нажмите на него", back:"Назад", close:"Закрыть меню", overview:"Обзор", more:"Скоро будут новые игры", play:"Играть", now:"Вы здесь", dlg:"Главное меню"},
  uk:{hint:"Потягніть джойстик до розділу — або натисніть на нього", back:"Назад", close:"Закрити меню", overview:"Огляд", more:"Незабаром будуть нові ігри", play:"Грати", now:"Ви тут", dlg:"Головне меню"},
};
const tx = k => (TX[KD.lang] || TX.en)[k];
const t = k => KD.t(k) || k;

/* games shown as cards; add new ones here */
const GAMES = [
  {href:"game.html#play", icon:"snake",
   title:{en:"Snake for three", fi:"Matopeli kolmelle", ru:"Змейка на троих", uk:"Змійка на трьох"},
   desc:{en:"Gather two friends, play a live round of snake on your phones and win a discount on your order.",
         fi:"Kokoa kaksi kaveria, pelatkaa matopeliä puhelimilla ja voita alennus tilaukseen.",
         ru:"Собери двух друзей, сыграйте вживую в змейку на телефонах и выиграй скидку на заказ.",
         uk:"Збери двох друзів, зіграйте наживо в змійку на телефонах і виграй знижку на замовлення."}},
];

const contact = document.getElementById("contact") ? "#contact" : "about.html#contact";
const local = h => here === "index.html" && h.indexOf("index.html#") === 0 ? h.slice(10) : h;
/* the four sections, clockwise from the top left */
const SECTIONS = [
  {k:"n_3w", pages:["production.html", "medialab.html", "workshop.html"], items:[
    {href:"workshop.html", k:"n_ws"}, {href:"medialab.html", k:"n_lab", ml:true}, {href:"production.html", k:"n_prod"}]},
  {k:"n_about", pages:["about.html"], items:[
    {href:"about.html#karlo", k:"n_karlo"}, {href:local("index.html#reviews"), k:"n_rev"}, {href:contact, k:"n_contact"}]},
  {k:"n_cr", pages:["creator.html", "constructor.html", "box.html"], items:[
    {href:"constructor.html", k:"dd_kc"}, {href:"box.html", k:"dd_box"}, {href:"creator.html", tk:"overview"}]},
  {k:"n_game", pages:["game.html"], games:true},
];
const CUR = SECTIONS.findIndex(s => s.pages.includes(here));

/* ---------- sound (Web Audio, generated) and vibration ---------- */
let ac = null, noise = null;
function audio(){
  try{
    if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(!C) return null; ac = new C(); }
    if(ac.state !== "running"){ const r = ac.resume(); r && r.catch && r.catch(() => {}); }   /* "suspended" or iOS "interrupted" */
    if(!noise){ const n = Math.floor(ac.sampleRate * .02); noise = ac.createBuffer(1, n, ac.sampleRate); const d = noise.getChannelData(0); for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); }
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
/* a short dry «tock», like the iPhone keyboard / picker: a filtered noise burst plus a tiny falling tone */
function play(a, hi){
  const t0 = a.currentTime + .005;
  const src = a.createBufferSource(); src.buffer = noise;
  const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = hi ? 3000 : 2200; bp.Q.value = 1.1;
  const g = a.createGain(); g.gain.value = hi ? .9 : 1;
  src.connect(bp); bp.connect(g); g.connect(a.destination); src.start(t0);
  const o = a.createOscillator(), og = a.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(hi ? 1500 : 1000, t0); o.frequency.exponentialRampToValueAtTime(420, t0 + .035);
  og.gain.setValueAtTime(hi ? .22 : .3, t0); og.gain.exponentialRampToValueAtTime(.0001, t0 + .04);
  o.connect(og); og.connect(a.destination); o.start(t0); o.stop(t0 + .05);
}
function click(kind){
  const a = audio(); if(!a) return;
  try{
    if(a.state === "running") play(a, kind === "tick");
    else{ const r = a.resume(); r && r.then && r.then(() => { try{ play(a, kind === "tick"); }catch(e){} }, () => {}); }
  }catch(e){}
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
<div class="jm-shade"></div>
<div class="jm-stage" role="dialog" aria-modal="true">
  <div class="jm-pad">
    <div class="jm-ring">
      <svg class="jm-svg" viewBox="-100 -100 200 200" aria-hidden="true"><defs>
        <radialGradient id="jmLit" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse"><stop offset=".3" stop-color="#D9A441" stop-opacity=".08"/><stop offset="1" stop-color="#D9A441" stop-opacity=".34"/></radialGradient>
      </defs><g class="jm-secs"></g><g class="jm-divs"></g><circle class="jm-track" r="27"/></svg>
      <div class="jm-labels"></div>
      <div class="jm-knob" aria-hidden="true"><i class="jm-nub"></i><span></span></div>
    </div>
    <p class="jm-hint"></p>
  </div>
  <div class="jm-panel" hidden>
    <div class="jm-ph"><button type="button" class="jm-ib jm-back">${ICON.back}</button><h2 class="jm-pt"></h2><button type="button" class="jm-ib jm-x">${ICON.close}</button></div>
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
  const p = document.createElementNS(SVGNS, "path");
  p.setAttribute("d", arc(CENTER[i] - 45 + GAP, CENTER[i] + 45 - GAP)); p.setAttribute("class", "jm-sec" + (i === CUR ? " here" : ""));
  secs.appendChild(p);
  const b = document.createElement("button");
  b.type = "button"; b.className = "jm-lab" + (i === CUR ? " here" : ""); b.dataset.i = i;
  const [x, y] = P((R0 + R1) / 2 + 7, CENTER[i]);
  b.style.setProperty("--x", (x / 2) + "%"); b.style.setProperty("--y", (y / 2) + "%"); b.style.setProperty("--xn", x / 2); b.style.setProperty("--yn", y / 2);
  b.innerHTML = `<small>0${i + 1}</small><b></b>${i === CUR ? '<em class="jm-now"></em>' : ""}`;
  labels.appendChild(b);
});
[0, 90, 180, 270].forEach(a => {                   /* visible dividers between the sections */
  const l = document.createElementNS(SVGNS, "line"), [x0, y0] = P(R0 + 2, a), [x1, y1] = P(R1 + 2, a);
  l.setAttribute("x1", x0); l.setAttribute("y1", y0); l.setAttribute("x2", x1); l.setAttribute("y2", y1); divs.appendChild(l);
});
const secEls = Array.from(secs.children), labEls = Array.from(labels.children);

function texts(){
  labEls.forEach((b, i) => { $("b", b).textContent = t(SECTIONS[i].k); const n = $(".jm-now", b); if(n) n.textContent = tx("now"); });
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
  if(i >= 0 && !quiet){ click("tick"); buzz(); }
}
const sectorOf = deg => Math.floor((((deg + 180) % 360) + 360) % 360 / 90) % 4;

/* drag / turn: the knob follows the finger inside the ring; the direction chooses the section */
let drag = null;
function geo(){ const r = ring.getBoundingClientRect(); return {cx:r.left + r.width / 2, cy:r.top + r.height / 2, R:r.width / 2}; }
function track(e){
  const g = drag.g, dx = e.clientX - g.cx, dy = e.clientY - g.cy, d = Math.hypot(dx, dy);
  const max = g.R * .27, k = d > max ? max / d : 1;
  knob.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`;
  const deg = Math.atan2(dy, dx) * 180 / Math.PI;
  knob.style.setProperty("--a", (deg + 90) + "deg");
  if(Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
  const onKnob = d < g.R * .2;
  select(onKnob ? -1 : sectorOf(deg));
}
ring.addEventListener("pointerdown", e => {
  if(!isOpen || busy || e.button > 0) return;
  e.preventDefault();
  audio();                                           /* unlocks sound inside the gesture (iOS) */
  try{ ring.setPointerCapture(e.pointerId); }catch(x){}
  drag = {id:e.pointerId, x:e.clientX, y:e.clientY, moved:false, g:geo()};
  ring.classList.add("drag"); track(e);
});
ring.addEventListener("pointermove", e => { if(drag && e.pointerId === drag.id) track(e); });
function release(e, cancel){
  if(!drag || e.pointerId !== drag.id) return;
  drag = null; ring.classList.remove("drag");
  knob.style.transform = "";
  if(!cancel && sel >= 0) openPanel(sel); else select(-1, true);
}
ring.addEventListener("pointerup", e => release(e, false));
ring.addEventListener("pointercancel", e => release(e, true));
/* keyboard: Tab to a section and Enter; arrows turn the joystick */
labEls.forEach(b => {
  b.addEventListener("click", e => { if(e.detail === 0){ select(+b.dataset.i, true); openPanel(+b.dataset.i); } });   /* keyboard «click» only */
  b.addEventListener("focus", () => select(+b.dataset.i, true));
});
stage.addEventListener("keydown", e => {
  if(!panel.hidden || !isOpen) return;
  const m = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[e.key];
  if(m){ e.preventDefault(); const i = ((sel < 0 ? (m > 0 ? -1 : 0) : sel) + m + 4) % 4; select(i); labEls[i].focus(); }
});

/* ---------- windows ---------- */
function opt(href, title, n, ml){
  return `<a class="jm-opt" href="${KD.esc(href)}"${ml ? " data-jml" : ""}${href.split("#")[0] === here && href.indexOf("#") < 0 ? ' aria-current="page"' : ""}><small>0${n}</small><b>${KD.esc(title)}</b><i>${ICON.arrow}</i></a>`;
}
function fillPanel(i){
  const s = SECTIONS[i], L = KD.lang;
  $(".jm-pt", root).textContent = t(s.k);
  if(s.games){
    pb.innerHTML = `<div class="jm-cards">` + GAMES.map(g => `<a class="jm-card" href="${KD.esc(g.href)}"><span class="jm-ic">${ICON[g.icon] || ""}</span>
      <b>${KD.esc(g.title[L] || g.title.en)}</b><p>${KD.esc(g.desc[L] || g.desc.en)}</p><span class="jm-play">${KD.esc(tx("play"))} ${ICON.arrow}</span></a>`).join("") +
      `<div class="jm-card soon" aria-hidden="true"><span class="jm-ic">+</span><p>${KD.esc(tx("more"))}</p></div></div>`;
  }else pb.innerHTML = `<div class="jm-opts">` + s.items.map((it, n) => opt(it.href, it.tk ? tx(it.tk) : t(it.k), n + 1, it.ml)).join("") + `</div>`;
}
function openPanel(i){
  if(busy) return;
  click("tap"); buzz(); openSec = i; fillPanel(i);
  root.classList.add("sub"); panel.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add("in")));
  setTimeout(() => { const f = $(".jm-opt, .jm-card", panel); f && f.focus({preventScroll:true}); }, reduce() ? 60 : 380);
}
function closePanel(){
  if(openSec < 0) return;
  const i = openSec; openSec = -1;
  panel.classList.remove("in"); root.classList.remove("sub"); select(-1, true);
  setTimeout(() => { if(openSec < 0) panel.hidden = true; }, reduce() ? 120 : 420);
  labEls[i] && labEls[i].focus({preventScroll:true});
}
$(".jm-back", root).addEventListener("click", () => { click("tap"); closePanel(); });
$(".jm-x", root).addEventListener("click", () => close());
/* following a link: close the menu, then go (Media Lab keeps its camera-flash transition) */
panel.addEventListener("click", e => {
  const a = e.target.closest("a[href]"); if(!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
  e.preventDefault(); click("tap");
  const href = a.getAttribute("href"), u = new URL(href, location.href);
  const samePage = u.pathname === location.pathname && u.hash;
  close(true);
  if(a.hasAttribute("data-jml") && KD.flashTo){ KD.flashTo(u.href, e.clientX, e.clientY); return; }
  if(samePage){ setTimeout(() => { const el = document.getElementById(u.hash.slice(1)); el ? el.scrollIntoView({behavior:reduce() ? "auto" : "smooth"}) : location.hash = u.hash; }, reduce() ? 80 : 450); return; }
  KD.leave ? KD.leave(u.href) : (location.href = u.href);
});

/* ---------- open / close ---------- */
const mbtn = document.getElementById("mbtn"), hdr = document.getElementById("hdr"), html = document.documentElement;
if(mbtn){ mbtn.setAttribute("aria-controls", "jm"); mbtn.setAttribute("aria-expanded", "false"); }
let lastFocus = null, closeT = 0;
function open(){
  if(isOpen) return;
  isOpen = true; busy = true; clearTimeout(closeT);
  lastFocus = document.activeElement;
  texts(); select(-1, true);
  root.hidden = false; root.classList.remove("out");
  html.classList.add("jm-open"); document.body.classList.add("locked");
  hdr && hdr.classList.remove("hide");
  mbtn && mbtn.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("in")));
  setTimeout(() => { busy = false; }, reduce() ? 150 : 900);
}
function close(fast){
  if(!isOpen) return;
  isOpen = false; drag = null;
  root.classList.remove("in"); root.classList.add("out");
  html.classList.remove("jm-open"); mbtn && mbtn.setAttribute("aria-expanded", "false");
  const d = reduce() || fast ? 250 : 800;
  closeT = setTimeout(() => {
    root.hidden = true; root.classList.remove("out", "sub"); panel.classList.remove("in"); panel.hidden = true; openSec = -1;
    document.body.classList.remove("locked");
  }, d);
  if(!fast && lastFocus && lastFocus.focus) lastFocus.focus({preventScroll:true});
}
function toggle(){ click("tap"); buzz(); isOpen ? close() : open(); }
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
