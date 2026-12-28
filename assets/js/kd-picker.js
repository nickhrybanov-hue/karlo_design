/* Karlo_design — the menu of the builders (owner, Dec 25 2026: «список может быть бесконечным. Управление джойстиком… группы, подгруппы… чтобы интуитивно было понятно»).
   One strip instead of a wall of tiles: one piece big in the middle, its neighbours beside it. Groups and subgroups above; a joystick below: ← → a piece, ↑ ↓ a group, a press = choose.
   «All pieces» unfolds everything by groups with a search. The tabs themselves (.st-tab in .st-tabs) stay the same elements: studio.js, kd-kids.js, kd-studio-box.js, kd-levels.js work with them as before.
   A NEW BUILDER: write its kind into GROUPS below. Forgotten → it stands in «Other» at the end, nothing is lost. Loaded before studio.js and kd-studio-box.js. */
(() => {
"use strict";
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const GROUPS = [
  {id:"go", n:N("Vehicles", "Ajoneuvot", "Транспорт", "Транспорт"), i:'<path d="M3 16v-4l2.500-5h10l3.500 5h2v4h-2M8.500 16h6M3 16h1"/><circle cx="6.500" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/>', s:[
    [N("On the road", "Tiellä", "На дороге", "На дорозі"), ["car", "moto", "bike"]], [N("On rails", "Raiteilla", "На рельсах", "На рейках"), ["loco"]], [N("In the sky", "Taivaalla", "В небе", "У небі"), ["plane"]], [N("On water", "Vesillä", "На воде", "На воді"), ["ship"]], [N("Tanks", "Panssarit", "Танки", "Танки"), ["tank", "track"]]]},
  {id:"build", n:N("Buildings", "Rakennukset", "Постройки", "Будівлі"), i:'<path d="M3 11l9-7 9 7M5.500 9.500V20h13V9.500M10 20v-6h4v6"/>', s:[
    [N("Houses and rooms", "Talot ja huoneet", "Дома и комнаты", "Будинки й кімнати"), ["house", "room"]], [N("Stadiums and parks", "Stadionit ja puistot", "Стадионы и парки", "Стадіони й парки"), ["stadium", "park"]]]},
  {id:"mech", n:N("Mechanics", "Mekaniikka", "Механика", "Механіка"), i:'<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>', s:[
    [N("Secrets and gears", "Salat ja rattaat", "Тайны и шестерни", "Таємниці й шестерні"), ["cryptex", "gears", "vinci", "beat", "flyer"]], [N("Games", "Pelit", "Игры", "Ігри"), ["blaster", "puzzle"]]]},
  {id:"fig", n:N("Figures", "Hahmot", "Фигуры", "Фігури"), i:'<path d="M12 3l2.600 5.700 6.200.700-4.600 4.200 1.300 6.100L12 16.600 6.500 19.700l1.300-6.100L3.200 9.400l6.200-.700z"/>', s:[
    [N("Animals", "Eläimet", "Звери", "Звірі"), ["dino", "figure"]], [N("Shapes and holidays", "Muodot ja juhlat", "Формы и праздник", "Форми й свято"), ["orb", "tree"]]]},
  {id:"home", n:N("For home", "Kotiin", "Для дома", "Для дому"), i:'<path d="M8 3h8l3 8H5zM12 11v7M8 21h8M12 18v3"/>', s:[
    [N("Boxes and light", "Rasiat ja valo", "Шкатулки и свет", "Скриньки й світло"), ["box", "lamp"]], [N("On the table", "Pöydälle", "На стол", "На стіл"), ["stand", "tray", "frame"]], [N("On the wall", "Seinälle", "На стену", "На стіну"), ["shelf", "keyholder"]], [N("Garden", "Puutarha", "В сад", "У сад"), ["feeder"]]]}
];
const OTHER = {id:"other", n:N("Other", "Muut", "Другое", "Інше"), i:'<circle cx="5" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="19" cy="12" r="1.500"/>', s:[[N("Other", "Muut", "Другое", "Інше"), []]]};
const PLACE = {}; let nr = 0; GROUPS.concat(OTHER).forEach((g, gi) => g.s.forEach((s, si) => s[1].forEach(k => { PLACE[k] = {g, gi, s, si, o:nr++}; }))); PLACE.chest = PLACE.box;
const place = k => PLACE[k] || {g:OTHER, gi:GROUPS.length, s:OTHER.s[0], si:0, o:999};
const lang = () => (window.KD && KD.lang) || "en", L = n => n[lang()] || n.en;
window.KDPick = {place, name:k => L(place(k).g.n), order:k => place(k).o, groups:GROUPS};
const tabs = document.querySelector(".st-tabs"); if(!tabs || !window.KD) return;

const TX = {
  en:{all:"All pieces", less:"Back to the strip", find:"Find a piece", none:"Nothing found. Try another word.", go:"Choose", on:"Open below", stick:"Joystick: left and right — a piece, up and down — a group, press — choose", hint:"← → piece · ↑ ↓ group · press to choose", prev:"Previous piece", next:"Next piece", groups:"Groups"},
  fi:{all:"Kaikki työt", less:"Takaisin nauhaan", find:"Etsi työ", none:"Ei löytynyt. Kokeile toista sanaa.", go:"Valitse", on:"Auki alla", stick:"Ohjain: vasen ja oikea — työ, ylös ja alas — ryhmä, paina — valitse", hint:"← → työ · ↑ ↓ ryhmä · paina ja valitse", prev:"Edellinen työ", next:"Seuraava työ", groups:"Ryhmät"},
  ru:{all:"Все изделия", less:"Свернуть", find:"Найти изделие", none:"Ничего не нашлось. Попробуй другое слово.", go:"Выбрать", on:"Открыто ниже", stick:"Джойстик: влево и вправо — изделие, вверх и вниз — группа, нажать — выбрать", hint:"← → изделие · ↑ ↓ группа · нажми — выбрать", prev:"Предыдущее изделие", next:"Следующее изделие", groups:"Группы"},
  uk:{all:"Усі вироби", less:"Згорнути", find:"Знайти виріб", none:"Нічого не знайшлося. Спробуй інше слово.", go:"Вибрати", on:"Відкрито нижче", stick:"Джойстик: ліворуч і праворуч — виріб, угору й униз — група, натиснути — вибрати", hint:"← → виріб · ↑ ↓ група · натисни — вибрати", prev:"Попередній виріб", next:"Наступний виріб", groups:"Групи"}};
const t = k => (TX[lang()] || TX.en)[k], calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches, esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");

/* ---------- the frame round the tabs ---------- */
const box = document.createElement("div"); box.className = "pk";
box.innerHTML = `<div class="pk-gr" role="group"></div><div class="pk-sub" role="group"></div>
<div class="pk-find" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg><input type="search" autocomplete="off" enterkeyhint="search"></div>
<div class="pk-view"></div><p class="pk-none" role="status" hidden></p>
<div class="pk-foot"><button type="button" class="pk-all"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg><span></span></button>
<button type="button" class="pk-joy"><i class="u"></i><i class="r"></i><i class="d"></i><i class="l"></i><span class="pk-stick"></span></button>
<button type="button" class="btn pri pk-go"></button></div><p class="pk-hint"></p>`;
tabs.before(box); const $ = s => box.querySelector(s), view = $(".pk-view"); view.append(tabs);
const GR = $(".pk-gr"), SUB = $(".pk-sub"), FIND = $(".pk-find"), INP = $("input"), NONE = $(".pk-none"), JOY = $(".pk-joy"), STICK = $(".pk-stick"), GO = $(".pk-go"), ALL = $(".pk-all");
const kind = b => b.dataset.k || "box";
let list = [], cur = 0, open = false, only = null, wasOn = null;

/* the tabs in the order of the groups; new ones (kd-kids.js adds them later) come to their place */
function sort(){
  const old = list[cur]; list = [...tabs.querySelectorAll(".st-tab")]; const want = list.slice().sort((a, b) => place(kind(a)).o - place(kind(b)).o);
  if(want.some((b, i) => b !== list[i])) want.forEach(b => tabs.append(b)); list = want;
  cur = Math.max(0, list.indexOf(old)); heads(); bars(); if(!open) to(cur, true);
}
const have = () => GROUPS.concat(OTHER).filter(g => list.some(b => place(kind(b)).g === g));
function heads(){ tabs.querySelectorAll(".pk-h").forEach(h => h.remove()); if(!open) return; let g = null; list.forEach(b => { const p = place(kind(b)); if(p.g === g || b.hidden) return; g = p.g; const h = document.createElement("p"); h.className = "pk-h"; h.setAttribute("role", "presentation"); h.textContent = L(g.n); b.before(h); }); }
/* the bars above: groups, and the subgroups of the group on show */
function bars(){
  const G = have(), p = list[cur] ? place(kind(list[cur])) : null, g = open ? only : p && p.g;
  GR.setAttribute("aria-label", t("groups")); GR.hidden = G.length < 2;
  const sig = G.map(x => x.id).join() + lang(); if(GR.dataset.s !== sig){ GR.dataset.s = sig; GR.innerHTML = G.map(x => `<button type="button" data-g="${x.id}">${I(x.i)}<span>${esc(L(x.n))}</span></button>`).join(""); }
  GR.querySelectorAll("button").forEach(b => { const on = !!g && b.dataset.g === g.id; if(on !== b.classList.contains("on")){ b.classList.toggle("on", on); if(on) near(GR, b); } b.setAttribute("aria-pressed", on); });
  const mine = p ? list.filter(b => place(kind(b)).g === p.g) : [], S = p ? p.g.s.filter(s => mine.some(b => place(kind(b)).s === s)) : []; SUB.hidden = open;
  const sg = p ? p.g.id + S.length + lang() : ""; if(SUB.dataset.s !== sg){ SUB.dataset.s = sg; SUB.innerHTML = S.map(s => { const n = mine.filter(b => place(kind(b)).s === s).length; return `<button type="button" data-s="${p.g.s.indexOf(s)}">${esc(L(s[0]))}${n > 1 ? ` <small>${n}</small>` : ""}</button>`; }).join(""); SUB.scrollLeft = 0; }
  SUB.querySelectorAll("button").forEach(b => { const on = !!p && +b.dataset.s === p.si; if(on !== b.classList.contains("on")){ b.classList.toggle("on", on); if(on) near(SUB, b); } b.setAttribute("aria-pressed", on); });
  const on = list[cur] && list[cur].classList.contains("on"); GO.textContent = on ? t("on") + " ↓" : t("go"); GO.classList.toggle("is", !!on);
  ALL.querySelector("span").textContent = open ? t("less") : t("all") + "\u00a0· " + list.length; ALL.setAttribute("aria-expanded", open);
  JOY.setAttribute("aria-label", t("stick") + (list[cur] ? ". " + title(list[cur]) : "")); $(".pk-hint").textContent = t("hint"); INP.placeholder = t("find"); INP.setAttribute("aria-label", t("find")); NONE.textContent = t("none");
}
const near = (row, b) => row.scrollTo({left:b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior:calm() ? "auto" : "smooth"}), title = b => (b.querySelector("b") || b).textContent.trim();

/* ---------- the strip ---------- */
const midOf = b => b.offsetLeft + b.offsetWidth / 2 - tabs.clientWidth / 2;
let aim = null, fly = 0, raf = 0;   /* aim: the strip is running there by itself, what passes the middle on the way does not count */
const free = () => { if(aim === null) return; aim = null; cancelAnimationFrame(fly); tabs.style.scrollSnapType = ""; };
/* its own run: a browser breaks its «smooth» scroll off and snaps back whenever a picture of the strip has just been loaded */
function glide(i, still){ cancelAnimationFrame(fly); aim = i; tabs.style.scrollSnapType = "none"; const from = tabs.scrollLeft, t0 = performance.now(), go = now => { const k = still ? 1 : Math.min(1, Math.max(0, now - t0) / 340), x = list[i] ? midOf(list[i]) : from; tabs.scrollLeft = from + (x - from) * (1 - (1 - k) ** 3); shape(); if(k < 1) fly = requestAnimationFrame(go); else fly = requestAnimationFrame(() => { fly = requestAnimationFrame(free); }); }; go(t0); }
function shape(){ raf = 0; if(open) return; const x = tabs.scrollLeft; list.forEach(b => { const d = Math.min(1, Math.abs(midOf(b) - x) / (b.offsetWidth || 1)), s = d > .985 ? 1 : Math.round(d * 50) / 50; if(b.pkS === s) return; b.pkS = s; b.style.transform = s ? `scale(${1 - .16 * s})` : ""; b.style.opacity = s ? 1 - .5 * s : ""; }); }
const seen = () => { if(!raf) raf = requestAnimationFrame(shape); };
function to(i, still){
  if(!list.length || open) return; i = Math.max(0, Math.min(list.length - 1, i)); const ch = i !== cur; cur = i; bars();
  glide(i, still || calm()); if(ch && !still) tick(i);
}
tabs.addEventListener("scroll", () => { if(open) return; seen(); const x = tabs.scrollLeft; if(aim !== null) return; let b = 0, d = 1e9; list.forEach((q, i) => { const e = Math.abs(midOf(q) - x); if(e < d){ d = e; b = i; } }); if(b !== cur){ cur = b; bars(); tick(b); } }, {passive:true});
["touchstart", "wheel", "pointerdown"].forEach(e => tabs.addEventListener(e, free, {passive:true}));
/* a group up or down, round and round */
function group(d){ const G = have(), g = place(kind(list[cur])).g, n = G[(G.indexOf(g) + d + G.length) % G.length]; to(list.findIndex(b => place(kind(b)).g === n)); }
function step(x, y){ if(y) group(y); else if(x) to(cur + x); }

/* chosen: the tab does what it always did, then the builder comes to the eyes */
function choose(b){
  b = b || list[cur]; if(!b) return; const was = b.classList.contains("on"); if(open) fold(false); cur = list.indexOf(b); to(cur, true); tick(cur, true);
  if(!was) b.click(); if(b.dataset.k && window.KD3D) KD3D.load().catch(() => 0);
  setTimeout(() => { bars(); show(3); }, 80);
}
/* the builder under the header; the page still grows while the piece is being built: look again, unless the person has moved it */
let mine = 0; ["pointerdown", "wheel", "touchstart", "keydown"].forEach(e => window.addEventListener(e, () => { mine++; }, {passive:true, capture:true}));
function show(n){ const m = mine, inn = document.documentElement.classList.contains("embed"), f = document.querySelector(".st-boxf:not([hidden])"), way = document.querySelector(".skm-way"), q = f || (way && way.offsetHeight ? way : document.getElementById("stBuilder")), hd = document.querySelector(".hdr"); if(!q) return;
  const y = q.getBoundingClientRect().top - (inn || !hd ? 0 : hd.offsetHeight + (parseFloat(getComputedStyle(hd).top) || 0)) - 10; if(n < 3 && !inn && Math.abs(y) < 40) return;
  window.scrollTo({top:y + (inn ? 0 : scrollY), behavior:calm() ? "auto" : "smooth"}); if(n > 1 && !inn) setTimeout(() => { if(m === mine) show(n - 1); }, 900); }
/* before every other listener: a tap on a neighbour only brings it to the middle */
window.addEventListener("click", e => { if(!e.isTrusted || !e.target.closest) return; const b = e.target.closest(".pk .st-tab"); if(!b) return; e.preventDefault(); e.stopImmediatePropagation(); const i = list.indexOf(b); if(open || i === cur) choose(b); else to(i); }, true);
window.addEventListener("keydown", e => { const b = e.target.closest && e.target.closest(".pk .st-tab,.pk-joy"); if(!b || e.ctrlKey || e.metaKey || e.altKey) return; const m = {ArrowRight:[1, 0], ArrowLeft:[-1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[e.key]; if(!m || open) return; e.preventDefault(); e.stopImmediatePropagation(); step(...m); if(b !== JOY) list[cur].focus({preventScroll:true}); }, true);

/* ---------- the joystick: the further it is pushed, the faster it runs ---------- */
let hold = null, timer = 0;
const MAX = 26, dirOf = (x, y) => Math.hypot(x, y) < 13 ? null : Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)];
function run(){ clearTimeout(timer); if(!hold || !hold.d) return; step(...hold.d); hold.n++; const far = Math.min(1, hold.len / 60), w = hold.d[1] ? 620 : hold.n < 2 ? 430 : 380 - 230 * far; timer = setTimeout(run, w); }
function pull(e){ const x = e.clientX - hold.x, y = e.clientY - hold.y, l = Math.hypot(x, y), k = l > MAX ? MAX / l : 1, d = dirOf(x, y), was = hold.d; hold.len = l; hold.far = Math.max(hold.far, l); hold.d = d; STICK.style.transform = `translate(${(x * k).toFixed(1)}px,${(y * k).toFixed(1)}px)`;
  JOY.dataset.d = d ? d[0] > 0 ? "r" : d[0] < 0 ? "l" : d[1] > 0 ? "d" : "u" : ""; if(String(d) !== String(was)){ hold.n = 0; clearTimeout(timer); if(d) run(); } }
JOY.addEventListener("pointerdown", e => { if(open || e.button) return; const r = JOY.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, out = Math.hypot(e.clientX - cx, e.clientY - cy) > r.width * .3; hold = {x:out ? cx : e.clientX, y:out ? cy : e.clientY, far:0, n:0, d:null, len:0}; try{ JOY.setPointerCapture(e.pointerId); }catch(x){} JOY.classList.add("hold"); if(out) pull(e); });
JOY.addEventListener("pointermove", e => { if(hold) pull(e); });
const drop = tap => { if(!hold) return; const press = tap && hold.far < 8; hold = null; clearTimeout(timer); JOY.classList.remove("hold"); JOY.dataset.d = ""; STICK.style.transform = ""; if(press) choose(); };
JOY.addEventListener("pointerup", () => drop(true)); JOY.addEventListener("pointercancel", () => drop(false)); JOY.addEventListener("lostpointercapture", () => drop(false));
JOY.addEventListener("click", e => { if(!e.detail) choose(); });   /* keyboard and screen reader */
JOY.addEventListener("contextmenu", e => e.preventDefault());

/* ---------- all pieces and the search ---------- */
const plain = s => s.toLowerCase().replace(/ё/g, "е").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/* what a piece is found by: its name, its line, its groups and its models («Колизей» → the stadium), in the language of the page */
function words(b){ const k = kind(b), p = place(k), K = window.STM && STM.KINDS && STM.KINDS[k], D = window.STUDIO_DICT || {}, d = Object.assign({}, D.en, D[lang()]), w = [b.textContent, L(p.g.n), L(p.s[0]), k]; for(const f of ["type", "scene", "style", "shape"]) if(K && Array.isArray(K[f])) K[f].forEach(v => { const a = `ty_${k}_${v}`, pre = {type:"ty_", scene:"sc_", style:"sy_", shape:"ob_"}[f] + v, s = d[a] || d[pre] || (KD.t(pre) !== pre ? KD.t(pre) : ""); if(s) w.push(s); }); return " " + plain(w.join(" ")).replace(/[^\p{L}\p{N}]+/gu, " "); }
function filter(){ const q = plain(INP.value.trim()).split(/\s+/).filter(Boolean); let n = 0; list.forEach(b => { const w = q.length ? words(b) : "", ok = open ? (!only || place(kind(b)).g === only) && q.every(x => w.includes(" " + x)) : true; b.hidden = !ok; n += ok; }); NONE.hidden = !open || n > 0; heads(); }
function fold(on){ open = on; only = null; INP.value = ""; FIND.hidden = !on; box.classList.toggle("wide", on); if(on) list.forEach(b => { b.style.transform = b.style.opacity = ""; b.pkS = 0; }); filter(); bars(); if(!on) to(cur, true); }
ALL.addEventListener("click", () => { fold(!open); tick(0); }); INP.addEventListener("input", () => { if(INP.value.trim() && only){ only = null; bars(); } filter(); }); INP.addEventListener("keydown", e => { if(e.key === "Escape") fold(false); if(e.key === "Enter"){ e.preventDefault(); const v = list.filter(b => !b.hidden); if(v.length && INP.value.trim()) choose(v[0]); } });
GR.addEventListener("click", e => { const b = e.target.closest("[data-g]"); if(!b) return; const g = have().find(x => x.id === b.dataset.g); if(open){ only = only === g ? null : g; INP.value = ""; filter(); bars(); } else to(list.findIndex(q => place(kind(q)).g === g)); });
SUB.addEventListener("click", e => { const b = e.target.closest("[data-s]"); if(!b) return; const g = place(kind(list[cur])).g; to(list.findIndex(q => place(kind(q)).g === g && place(kind(q)).si === +b.dataset.s)); });
GO.addEventListener("click", () => choose());

/* a short wooden tick and a vibration (iPhone: the hidden switch), as on the home page */
let ac = null, hap = null;
function tick(i, big){
  try{ if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(C) ac = new C(); }
    if(ac){ if(ac.state !== "running") ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = "triangle"; o.frequency.value = (big ? 330 : 520) * Math.pow(2, i % 12 / 12); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(big ? .22 : .1, n + .005); g.gain.exponentialRampToValueAtTime(.0001, n + (big ? .35 : .08)); o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + .4); } }catch(e){}
  try{ if(navigator.vibrate){ navigator.vibrate(big ? 30 : 10); return; } if(!matchMedia("(pointer:coarse)").matches) return;
    if(!hap){ hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true"); hap.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0"; hap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hap); } hap.click(); }catch(e){}
}

/* ---------- keeping up with the page ---------- */
let later = 0; const again = () => { clearTimeout(later); later = setTimeout(() => { if([...tabs.querySelectorAll(".st-tab")].some((b, i) => b !== list[i]) || tabs.querySelectorAll(".st-tab").length !== list.length) sort(); follow(); }, 30); };
/* another builder was opened from elsewhere (a saved work, a link): the strip shows it */
function follow(){ const on = tabs.querySelector(".st-tab.on"); if(on && on !== wasOn){ wasOn = on; const i = list.indexOf(on); if(i >= 0 && !open) to(i, true); } bars(); }
new MutationObserver(again).observe(tabs, {childList:true, subtree:true, attributes:true, attributeFilter:["class"]});
let width = 0; new ResizeObserver(() => { if(tabs.clientWidth !== width){ width = tabs.clientWidth; if(!open) to(cur, true); } }).observe(tabs);
KD.onLang(() => { heads(); bars(); if(open) filter(); else to(cur, true); }); sort();
})();
