/* The menus of the riding and flying kits — tank, car, motorcycle, bicycle, airplane — in the box builder's look (kd-dock.js; owner, Dec 22 2026:
   «должно быть все у нас, как мы сделали по образу и подобию коробочка»). One builder = one entry of KDDockBox, like kd-ship-menu.js:
     tabs   [id, icon path, {names}, [fields]] · icon(field, value, params) → svg inside a 48×48 box · inside(model) → the parts seen in «Inside» · tap = the hint
   Drawings: side views look to the right like the models in 3D; bodies are cut out round the wheels, so no line crosses another one. */
(function(root){
"use strict";
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), p = (d, c) => `<path${c ? ` class="${c}"` : ""} d="${d}"/>`, l = d => p(d, "l"), k = d => p(d, "k"), o = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const n1 = v => +v.toFixed(2), box = (x, y, w, h, r = 1) => p(`M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`);
const ray = (x, y, a, r1, r2) => { const c = Math.cos(a), s = Math.sin(a); return `M${n1(x + c * r1)} ${n1(y + s * r1)}L${n1(x + c * r2)} ${n1(y + s * r2)}`; };
const rays = (x, y, m, r1, r2, a0 = 0) => Array.from({length:m}, (_, i) => ray(x, y, a0 + i * Math.PI * 2 / m, r1, r2)).join("");
const star = (x, y, r) => k("M" + Array.from({length:10}, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; return n1(x + Math.cos(a) * q) + " " + n1(y + Math.sin(a) * q); }).join("L") + "Z");
const TX = {size:'<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>', name:'<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'};
const SIZE = f => ["size", TX.size, N("Size", "Koko", "Размер", "Розмір"), f], NAME = ["name", TX.name, N("Name", "Nimi", "Имя", "Ім’я"), ["text"]];

/* ---------- tanks ---------- */
/* a track: flat bottom, both ends lifted; m road wheels of radius r (smaller when they would touch) */
function track(a, b, T, B, c, m, r){
  r = n1(Math.min(r, (b - a - 2 * c + 1.2 - (m - 1) * 2) / 2 / m)); const y = n1(B - r - 1.8), x0 = a + c + r - .6, x1 = b - c - r + .6, H = B - T, e = Math.min(3.4, H * .3);
  let s = p(`M${a + e} ${T}H${b - e}Q${b} ${T} ${b} ${T + e}Q${b} ${T + e * 1.5} ${b - .9} ${T + e * 1.9}L${b - c + .8} ${B - 1.1}Q${b - c} ${B} ${b - c - 1.6} ${B}H${a + c + 1.6}Q${a + c} ${B} ${a + c - .8} ${B - 1.1}L${a + .9} ${T + e * 1.9}Q${a} ${T + e * 1.5} ${a} ${T + e}Q${a} ${T} ${a + e} ${T}Z`);
  for(let i = 0; i < m; i++){ const x = n1(x0 + (x1 - x0) * i / (m - 1)); s += o(x, y, r) + (r > 2.5 ? o(x, y, .7) : ""); }
  return s; }
/* the same track behind armour plates: q plates from T to M, below them the lower halves of m wheels */
function skirted(a, b, T, M, B, m, r, q){
  const x0 = a + 5.5 + r, x1 = b - 5.5 - r, w = (b - a) / q; let s = p(`M${a} ${T}H${b}V${M}H${a}Z`) + p(`M${a + 2.5} ${M}L${a + 4.5} ${B - 1}Q${a + 5} ${B} ${a + 6} ${B}H${b - 6}Q${b - 5} ${B} ${b - 4.5} ${B - 1}L${b - 2.5} ${M}Z`), d = "";
  for(let i = 1; i < q; i++) d += `M${n1(a + w * i)} ${T}V${M}`;
  for(let i = 0; i < m; i++){ const x = x0 + (x1 - x0) * i / (m - 1); d += `M${n1(x - r)} ${M}A${r} ${r} 0 0 0 ${n1(x + r)} ${M}`; }
  return s + l(d); }
const TANK = {
  medium:track(3, 40, 28, 42, 5, 5, 2.9) + p("M5 28V25.5Q5 24 6.5 24H30L38 28Z") + p("M12 24L13.6 17Q14 15.5 15.6 15.5H25Q26.5 15.5 27 17L28.8 24Z") + p("M15.5 15.5V12.5H21.5V15.5Z") + p("M27.6 18.3H45V20.7H28Z"),
  heavy:track(1.5, 41, 27, 44, 4, 6, 2.9) + p("M2.5 27V22H33L39.5 27Z") + p("M5 22L6 11.5Q6.2 10 7.8 10H26Q27.6 10 28.2 11.5L31 22Z") + p("M9 10V6.5H16.5V10Z") + p("M29 13.5H40V17.5H30Z") + p("M40 12H42.5V19H40ZM43.7 12H46.2V19H43.7Z") + l("M9 14.5H24M6 32H36.5"),
  light:track(4, 41, 29, 43, 5, 4, 3.4) + p("M6 29V26H31L39 29Z") + p("M14 26L16.5 18.5H25.5L28 26Z") + p("M18 18.5V16H23V18.5Z") + l("M27 21.5H40"),
  classic:track(3, 42, 28.5, 42, 4.5, 5, 3.5) + p("M6 28.5L10 23.5H31L40 28.5Z") + p("M17.5 23.5C17.5 16.5 21 14 25 14C30 14 33.5 17 34 23.5Z") + p("M22 14V11.5H28V14") + p("M34 18H46V20.4H34Z") + star(25.7, 19.3, 3) + o(8, 20, 2.6),
  modern:skirted(1.5, 43, 28, 35.5, 42, 6, 2.7, 5) + p("M2.5 28L4 24.5H33L43 28Z") + p("M4.5 24.5L6.5 18H22.5L34 22L32 24.5Z") + p("M12.5 18V15.5H18.5V18Z") + p("M29.6 18.7H37.5V21.4H33.5") + p("M37.5 17.4H41.5V22.7H37.5Z") + p("M41.5 18.7H46.5V21.4H41.5Z") + l("M8.5 18V9.5"),
  destroyer:track(3, 40, 29, 42, 5, 5, 2.8) + p("M4 29V25H31L38.5 29Z") + p("M4 25L7 14H18.5L28.5 25Z") + p("M22.5 18H41.5V20.5H24.6Z") + p("M41.5 16.7H45.5V21.8H41.5Z") + l("M8.5 18H15.5"),
  antiair:track(3, 40, 30, 43, 5, 5, 2.7) + p("M5 30V26.5H32L38.5 30Z") + p("M9 26.5V17.5H20.5L26.5 22V26.5Z") + p("M20.5 17.5L38.2 5.2L39.7 7.3L23.3 18.8Z") + p("M24.8 20.7L42 8.6L43.5 10.7L26.5 22.6Z") + o(14.5, 22, 2.4),
  rocket:track(3, 40, 30, 43, 5, 5, 2.7) + p("M5 30V26.5H32L38.5 30Z") + p("M15 26.5L17.5 20.4L22 17.8L26.5 26.5Z") + p("M8 15.5L27 4.5L31.5 12.3L12.5 23.3Z") + l("M10.250 19.4L29.250 8.4") + p("M27 4.5L32.9 3.2L29.250 8.4ZM29.250 8.4L35.2 7.1L31.5 12.3Z"),
  recon:track(5, 38, 31, 43, 6, 4, 2.8) + p("M7 31L10.5 26.5H29L38 31Z") + p("M14 26.5L16.5 19.5H25L27.5 26.5Z") + p("M26.6 22.3H36V24.7H27.1Z") + l("M17.5 19.5V4.5M23 19.5V15H27.5") + p("M17.5 4.5L25 7L17.5 9.5Z"),
  cartoon:track(5, 41, 30, 44, 4, 4, 3.4) + p("M8 30V27H36L39 30Z") + p("M9.5 27C8.5 16 14 9.5 20.5 9.5C27 9.5 32 16 31.5 27Z") + p("M31 17.5H39V24H31.6Z") + p("M39 15.5H43.5V26H39Z") + p("M17 9.7V6.5H24V9.7") + star(20.5, 19, 3.8)};
const RW = m => track(1.5, 46.5, 17, 36, 4, m, {3:4.8, 4:4.2, 5:3.7, 6:3, 7:2.6}[m]) + [7, 15.5, 24, 32.5, 41].map(x => o(x, 21.7, 1.5)).join("");
/* the turret from above, one or two barrels */
const GUNS = m => p("M5 18L10 12H22L28 17V31L22 36H10L5 30Z") + o(14, 24, 5) + (m > 1 ? [18.5, 26.5] : [22.5]).map(y => p(`M28 ${y}H44V${y + 3}H28Z`)).join("");
const BARREL = on => p("M3 13H12L16 17V31L12 35H3Z") + p(`M16 21H${on ? 34 : 45}V27H16Z`) + (on ? p("M34 17.5H37.5V30.5H34ZM40.5 17.5H44V30.5H40.5Z") + l("M37.5 22H40.5M37.5 26H40.5") : l("M42 21V27"));
const CUP = on => p("M5 38L9 22Q9.5 20 11.5 20H29Q31 20 32 22L38 38Z") + p("M34.5 27H46V31H36Z") + l("M3 38H41") + (on ? p("M13 20V14.5H26V20Z") + p("M12 14.5V11.5H27V14.5Z") + l("M17 14.5V20M22 14.5V20") : l("M15 20Q19.5 17.5 24 20"));
const BOXES = on => track(3, 45, 29, 42, 5, 6, 2.6) + p("M3 29V26H45V29Z") + (on ? box(6, 14, 16, 12) + box(26, 14, 16, 12) + l("M6 18H22M26 18H42M12 18V21H16V18M32 18V21H36V18") : p("M8 26L11 18H36L42 26Z") + l("M13 22H32"));
const SKIRT = on => on ? skirted(2, 46, 13, 28, 37, 5, 3.6, 5) : track(2, 46, 14, 37, 5, 5, 4.2) + [7.5, 18.5, 29.5, 40.5].map(x => o(x, 19.5, 2)).join("") ;
function tankIcon(f, v, P){
  if(f === "type") return TANK[v]; const K = root.KDDockBox.track; if(f === "disc" || f === "tread") return v === "auto" ? p("M14 6L24 12L34 6", "l") + TANK[P.type] : K ? K.icon(f, v) : ""; if(v === "auto") return TANK[P.type];
  return f === "rw" ? RW(+v) : f === "guns" ? GUNS(+v) : f === "brake" ? BARREL(v === "on") : f === "cup" ? CUP(v === "on") : f === "boxes" ? BOXES(v === "on") : f === "skirt" ? SKIRT(v === "on") : ""; }

/* ---------- cars ---------- */
/* a body with round openings over its wheels: the top line goes from the lower rear corner to the lower front one */
const car = (top, w, y = 36, r = 4.8) => p(top + w.slice().reverse().map(x => `H${n1(x + r + 1.6)}A${n1(r + 1.6)} ${n1(r + 1.6)} 0 0 0 ${n1(x - r - 1.6)} ${y}`).join("") + "Z") + w.map(x => wheel(x, y, r)).join("");
const wheel = (x, y, r) => o(x, y, r) + o(x, y, n1(r * .42));
const lugs = (x, y, r, m) => l(rays(x, y, m, r, r + 1.5));
const SEDAN = "M3 36V28.5Q3 26.5 5 26.2L11.5 25L17 18.2Q18 17 19.6 17H27.4Q28.8 17 29.8 18L36.5 25L42.8 26.6Q45 27.2 45 29.5V36", SEDANW = p("M15.3 25L19.3 20H23V25Z") + p("M25.5 20H27.6L32.3 25H25.5Z");
const CAR = {
  fire:car("M2.5 36V18.5H31V14H40.5Q42 14 42.4 15.5L45.5 26V36", [11.5, 36.5]) + p("M34 17.5H39.8L41.8 24.5H34Z") + box(6, 21.5, 9.5, 5.6, .6) + box(18, 21.5, 9.5, 5.6, .6) + l("M6 24.3H15.5M18 24.3H27.5M2.5 7.5H38M2.5 12H38M7 7.5V12M12 7.5V12M17 7.5V12M22 7.5V12M27 7.5V12M32 7.5V12M8 12V18.5M28 12V18.5"),
  police:car(SEDAN, [12, 36]) + SEDANW + p("M19 13H28V17H19Z") + l("M23.5 13V17M23.5 9.5V6.5M17 10.5L14.8 8.3M30 10.5L32.2 8.3M20.5 30.5H27.5"),
  ambulance:car("M2.5 36V13.5Q2.5 12 4 12H29.5Q31.2 12 32 13.4L37.5 23.5L43.5 25.5Q45.5 26.2 45.5 28V36", [11.5, 36]) + p("M27 16H30L34 23.5H27Z") + p("M12.5 15.5H16.5V19H20V23H16.5V26.5H12.5V23H9V19H12.5Z") + p("M22.5 8.5H29V12H22.5Z") + l("M2.5 30H5.5M17.6 30H29.8"),
  bus:car("M1.5 37V12.5Q1.5 10 4 10H42Q44.5 10 45 12.5L46.5 24V37", [11, 35], 37, 4.2) + [4.5, 12, 19.5].map(x => box(x, 14, 5.7, 8, .6)).join("") + box(27, 14, 5.5, 15.5, .6) + p("M35.5 14H42L43.2 22H35.5Z") + l("M29.75 14V29.5M1.5 27H27"),
  taxi:car(SEDAN, [12, 36]) + SEDANW + p("M18.5 17L20 12.5H27L28.5 17Z") + k("M18.5 28H21V30.5H18.5ZM23.5 28H26V30.5H23.5ZM28.5 28H29.8V30.5H28.5ZM21 30.5H23.5V33H21ZM26 30.5H28.5V33H26Z") + l("M18.5 28H29.5M18.5 33H29.5"),
  jeep:car("M5 35V13.5Q5 12 6.5 12H26.5L30.5 21.5H43Q45 21.5 45 23.5V35", [13, 36.5], 35, 6) + box(8, 15.5, 7, 6, .5) + p("M18 15.5H24.3L26.8 21.5H18Z") + box(1, 18, 4, 9.5, 1.5) + l("M6 8H27M8.5 8V12M16 8V12M24.5 8V12M40 25.5H45"),
  pickup:car("M2.5 35V22.5H20.5V14.5Q20.5 13 22 13H28.5Q30 13 31 14.2L36.5 22L43 23.5Q45.5 24.2 45.5 26.5V35", [12, 36.5], 35, 5.2) + p("M23.5 16.5H28L32 22H23.5Z") + l("M2.5 26H20.5M20.5 22.5V31M23.5 26H26.5"),
  dump:p("M4 28L27.5 15.5L23.8 7.8L1.5 17.5Z") + l("M10.5 24.5L7.9 14.7M17.6 20.7L14.9 11.7M14.5 32L20.5 19.3") + car("M4 36V32H29V14.5H40Q41.7 14.5 42.2 16L45.5 26V36", [11.5, 36.5]) + p("M32.5 18H39.3L41.3 24.5H32.5Z"),
  tractor:p("M8 20.7V8H22.5L24.5 19.5H42Q43.5 19.5 43.5 21V31H41.4A8 8 0 0 0 30.6 31H26.4A13 13 0 0 0 8 20.7Z") + p("M11.5 11.5H19.7L21 19.5H11.5Z") + l("M36 19.5V9.5M33.5 24H40M33.5 27H40") + o(13.5, 32.5, 10) + o(13.5, 32.5, 4) + l(rays(13.5, 32.5, 14, 10, 11.7)) + wheel(36, 37, 5) + lugs(36, 37, 5, 10),
  race:car("M2.5 35V26L15 24L20 19Q21 18 22.5 18H26Q27.5 18 29 19L34.5 24L46 30.5V35", [11, 36.5], 35, 5) + p("M19 24L22 20.7H26L30 24Z") + p("M1.5 13H12V16H1.5Z") + l("M4.5 16V25.6M9 16V25M43 35H47") + o(24, 29.5, 2.7)};

/* ---------- motorcycles ---------- */
const spk = (x, y, r, m) => o(x, y, r) + o(x, y, 1.5) + l(rays(x, y, m, 1.5, r, Math.PI / m)), rim = (x, y, r) => o(x, y, r) + o(x, y, n1(r * .66)) + o(x, y, 1.2), knob = (x, y, r) => o(x, y, r) + l(rays(x, y, 16, r, r + 1.6)) + o(x, y, n1(r * .6)) + o(x, y, 1.2);
const MOTO = {
  sport:rim(10, 34, 7.5) + rim(38, 34, 7.5) + p("M2.5 16L13 18.5L17.5 21.5L22 17L29.5 16L35 11.5L40 20.5L36 24.5L29 26L27 35.5H18.5L17.5 27L12 23.5Z") + l("M35 11.5L31.5 17M36 24.5L38 34M10 34L18 30M20.5 30.5H27.5"),
  chopper:spk(9.5, 34.5, 7) + rim(9.5, 34.5, 7) + spk(40, 34.5, 7, 8) + p("M13 24.5Q20 25.5 22 22.5Q26 17.5 31 21L28 26.5H15Z") + p("M5 23Q8 20 14 24.5") + o(21, 32, 4) + l("M40 34.5L29.5 13.5M30 14.5L27 7L22.5 8.5M9.5 34.5L17.5 33.5M25 32.5L29 26M7 24V15.5") + o(33.5, 17.5, 2),
  cross:knob(9.5, 33.5, 7) + knob(38.5, 33.5, 7) + p("M4 15.5L19 17.5L26 15.5L31 17L28 25L18 24Z") + p("M18.5 27H27V33.5H20Z") + l("M38.5 33.5L31 11M27.5 11.5H33.5M9.5 33.5L18 28") + p("M31.5 19.5Q38 17 45 21.5L33 22.5Z") + p("M31 12.5L35.5 17.5L33 19.5Z"),
  scooter:rim(10.5, 36, 5.5) + rim(38.5, 36, 5.5) + p("M3.5 30Q3.5 21 11 21H20.5Q22 27 23.5 31H29.5L32.5 14H36L37.5 25Q44 26 45 32Q38 28 33 36H17.5Q17 28.5 10.5 28.5Q5 28.5 3.5 30Z") + p("M5 17.5H20Q21.5 17.5 21.5 19.5V21H5Z") + l("M34 14V9H29.5") + o(37.7, 17.5, 1.8),
  cruiser:rim(9.5, 34, 7.5) + rim(39, 34, 7.5) + p("M4 24.5Q8 21 13 23Q19 25.5 22 22Q26 17 32 20.5L29.5 27H17Z") + p("M18 29H28L26.5 36H19Z") + p("M31 26.5Q37 23.5 45 28L43.5 25.5Q38 21.5 32 24Z") + l("M39 34L32 14.5M32 14.5Q29 12 25 14.5M18.5 32.5H27") + o(36, 18.5, 2.4),
  touring:rim(9.5, 35, 7) + rim(39, 35, 7) + p("M20.5 20.5Q26 16 31 18.5L33 11Q38 13 39.5 20.5L36.5 26L29 28V36H19V27H16.5V22.5Z") + p("M33 11L31.5 5.5Q36.5 7.5 39 14.5") + box(3, 20.5, 12.5, 9) + box(3, 11.5, 9, 7.5) + l("M3 24H15.5M3 14H12M39 35L37 26M22 31H26M12 19V20.5") + o(36.5, 18, 1.8),
  cafe:spk(10, 34, 7.5, 10) + spk(38.5, 34, 7.5, 10) + p("M4.5 17.5Q6 15.5 9 17.5L20 20.5Q24 15.5 32 18L30.5 23.5H19L7 21.5Q4.5 20.5 4.5 17.5Z") + p("M18.5 26.5H28.5L27.5 34.5H20Z") + l("M18.5 29H28M18.5 31.5H28M38.5 34L32.5 16M33 18.5L30 20.5M10 34L18.5 24M6 37.5") + o(36.5, 19.5, 2.8),
  enduro:knob(9.5, 34, 6.8) + knob(38.5, 34, 6.8) + p("M10 19H20L24.5 14.5Q30 13.5 33.5 17L29 26H18.5Z") + p("M33 17L31.5 8.5L37 12.5L38.5 19Z") + p("M34.5 21.5Q40 20 45 23.5L43.5 24.5Q39 22.5 35.5 23.5Z") + p("M18.5 28.5H28L26 35H20Z") + p("M2.5 13.5H11V19H2.5Z") + l("M38.5 34L34 20M31.5 11.5H27M9.5 34L18.5 29") + o(35, 16, 1.5),
  mpolice:rim(9.5, 35, 7) + rim(39, 35, 7) + p("M16.5 21.5L21 20.5Q26 16 31 18.5L33 13Q38 14 39.5 20.5L36.5 26L29 28V36H19V27H16.5Z") + p("M33 13L30.5 6Q36.5 8 38.5 15.5") + box(3, 21, 12.5, 9) + l("M6 21V11M39 35L37 26M6 6.5V4M2.5 8L1 6.5M9.5 8L11 6.5") + p("M3.5 8.5H8.5V12.5H3.5Z") + star(9.25, 25.5, 3) + star(24, 26.5, 3.2),
  sidecar:box(10.5, 25, 6, 17, 2.8) + o(13.5, 16.5, 4) + l("M3 12.5Q6 10 9.5 12H17.5Q21 10 24 12.5M9.8 19.5L8 33.5M17.2 19.5L19 33.5M8 33.5H10.5M16.5 33.5H22.8") + p("M23 26Q23 20.5 31 20.5Q39 20.5 39 26L37.5 34Q37 36 35 36H27Q25 36 24.5 34Z") + p("M26 20.9Q27 15 31 15Q35 15 36 20.9Q31 20 26 20.9Z") + l("M27.5 26.5H34.5M38.2 31H41.5") + box(41.5, 25.5, 5, 14, 2.3)};

/* ---------- bicycles ---------- */
const crank = (x, y, r = 2.8) => o(x, y, r) + l(`M${x} ${y}L${x + 3.5} ${y + 5}M${x + 1.5} ${y + 5}H${x + 5.5}M${x} ${y}L${x - 3.5} ${y - 5}M${x - 5.5} ${y - 5}H${x - 1.5}`), tyre = (x, y, r) => o(x, y, r) + o(x, y, 1.2), saddle = (x, y, w = 7) => p(`M${x - w / 2} ${y}H${x + w / 2}Q${x + w / 2} ${y + 1.8} ${x} ${y + 2.2}Q${x - w / 2} ${y + 2.4} ${x - w / 2} ${y}Z`);
const spokes = (x, y, r) => tyre(x, y, r) + p(rays(x, y, 8, 1.2, r, .2), "l b");
const BIKE = {
  city:spokes(10, 34, 8) + spokes(38, 34, 8) + crank(22, 34) + saddle(17, 15.5) + l("M22 34L17.5 18M10 34H19.2M10 34L18.6 22M22 31.2Q24 26 33 21.5M20 27Q25 24 32 18M38 34L31.5 13.5M31.5 13.5Q29.5 11 26 12.5M.8 31.5Q2 24.5 10 24.5M29 31.5Q30 24.5 38 24.5Q43 24.5 45.5 28") + p("M35 14H44.5L43 21.5H36.5Z") + l("M35.5 17.5H44"),
  mtb:knob(9.5, 33, 7) + knob(38.5, 33, 7) + crank(22, 33) + saddle(16.5, 14.5) + p("M18.5 22L31.5 18.5L32.5 22L23 30.3Z") + l("M22 33L17 17M9.5 33H19.2M9.5 33L18.5 22M38.5 33L36 25.5M31.5 18.5L30 13.5M27 13H33.5") + p("M31.8 20L34 19.3L36.7 26.8L34.5 27.5Z"),
  bmx:tyre(10.5, 35, 6.5) + o(10.5, 35, 4.3) + tyre(37.5, 35, 6.5) + o(37.5, 35, 4.3) + crank(22.5, 34, 3.5) + saddle(17, 21.5, 6) + l("M22.5 30.5L17.5 24M10.5 35H19M10.5 35L18.5 25.5L31.5 23.5L24.5 31.3M37.5 35L31 20.5M31 20.5L29.5 9.5M29.5 9.5H24.5M30.5 15.5H27") + k("M8.5 34H12.5V36H8.5ZM35.5 34H39.5V36H35.5Z"),
  road:tyre(9.5, 33, 8.3) + tyre(38.5, 33, 8.3) + crank(22, 33, 3.2) + saddle(16.5, 12) + l("M22 29.8L17 14.3M9.5 33H18.8M9.5 33L18.5 19.5H32L24 30.5M38.5 33L31.5 15.5M31.5 15.5H36.5Q41 15.5 40.5 19Q40 22 36 21.5") + p("M24.5 27L26.7 23.9L29 25.5L26.8 28.6Z"),
  balance:tyre(10, 34, 7.5) + o(10, 34, 5) + tyre(38, 34, 7.5) + o(38, 34, 5) + p("M10 34L17.5 22.5H31L33.5 27L22 29.5Z") + saddle(19, 16.5, 9) + l("M19 19V22.5M38 34L30.5 13.5M26.5 13.5H32.5"),
  tandem:tyre(7.5, 35, 6.5) + tyre(40.5, 35, 6.5) + crank(17.5, 35, 2.4) + crank(29, 35, 2.4) + saddle(13.5, 17, 6) + saddle(25, 17, 6) + l("M17.5 32.6L14 19M29 32.6L25.5 19M7.5 35H15M7.5 35L15 24H34.5L30.5 33.2M15 24L27 33.7M19.9 35H26.6M40.5 35L34 18.5M31 17H36M25.9 21H21L19.3 16.8"),
  cargo:tyre(8, 34, 7) + tyre(41.5, 36, 5) + crank(16.5, 34, 2.5) + saddle(11.5, 14.5, 6) + p("M21 20.5H38L36 32H22.5Z") + l("M16.5 31.5L12 17M8 34H14M8 34L13.5 23L19.5 24L18.5 32.5M19 34H33L38.5 27.5L41.5 36M19.5 24L18 12.5M18 12.5H14.5M27 20.5V32M32.5 20.5V32"),
  fatbike:o(10, 33, 8.5) + o(10, 33, 4.8) + o(10, 33, 1.2) + l(rays(10, 33, 18, 7.3, 8.5)) + o(38, 33, 8.5) + o(38, 33, 4.8) + o(38, 33, 1.2) + l(rays(38, 33, 18, 7.3, 8.5)) + crank(23.2, 33, 2.5) + saddle(17, 14) + l("M23.2 30.5L17.5 16.5M10 33H20.7M10 33L19.5 21.5L31.5 18L25 31.2M38 33L30.5 13M27 12.5H33.5"),
  beach:tyre(10, 34, 8) + o(10, 34, 6) + tyre(38, 34, 8) + o(38, 34, 6) + crank(22, 34) + saddle(16, 16.5, 9) + l("M22 31.2L17 19M10 34H19.2M10 34Q12 24 19 24Q27 24 32.5 18.5M23.5 31.5Q31 29 33.5 21.5M38 34L31 14.5M31 14.5Q27 9.5 22.5 13.5M29 31.5Q30 24.8 38 24.5Q43.5 24.8 46 29"),
  trike:o(36, 31, 10) + o(36, 31, 7.4) + crank(36, 31, 2) + o(9.5, 36, 6.5) + o(9.5, 36, 4) + o(9.5, 36, .8) + l("M9.8 29.5A6.5 6.5 0 1 1 13.7 41M14 29.3L16.5 18.5M15.5 23.5L31.5 18.5M36 31L31 12M26.5 12H33.5") + saddle(16.5, 16, 9)};

/* ---------- airplanes ---------- */
const mir = d => p(d) + `<g transform="matrix(-1 0 0 1 48 0)">${p(d)}</g>`, mirl = d => l(d) + `<g transform="matrix(-1 0 0 1 48 0)">${l(d)}</g>`;
const PLANE = {
  /* from the front */
  bi:p("M2 11.5H46V14.5H2Z") + p("M4 27.5H18V30.5H4ZM30 27.5H44V30.5H30Z") + o(24, 26, 6.2) + o(24, 26, 1.6) + l("M9 14.5V27.5M39 14.5V27.5M20 14.5L21.5 20.3M28 14.5L26.5 20.3M24 24.4V17M24 27.6V35M20.5 31L15.5 38M27.5 31L32.5 38M15.5 38H32.5") + p("M13.5 35.5H16.5V42H13.5ZM31.5 35.5H34.5V42H31.5Z"),
  mono:p("M4.5 13L9.5 13.5L15 21.5Q19 16 25 16Q29.5 16 31.5 21H37Q42 22 42 26.5Q42 31 37 31.5H20Q9 29 5 24Z") + p("M20.5 21.3Q23 18.5 27 19L28.5 21.3Z") + p("M17 26H33Q34.5 27.5 33 29H19Z") + l("M44 16V37M42 26.5H44M29 31.5L31.5 35.5M2 21.5H9") + wheel(31.5, 38, 3.2) + l("M8 27V30.5"),
  /* from above, the nose up */
  jet:p("M24 2.5Q27 6 27 12V18.5L44.5 28.5V26V32L27 28.5V37.5L25.5 40H22.5L21 37.5V28.5L3.5 32V26V28.5L21 18.5V12Q21 6 24 2.5Z") + mir("M27 30.5H29.5Q31.5 30.5 31.5 32.5V37.5H27Z") + p("M24 39.5L34 42.5V45H14V42.5Z") + l("M22 8.5Q24 6.5 26 8.5M24 40V45"),
  liner:p("M24 2.5Q26.8 5 26.8 10V17.5L46 30V33L26.8 27.5V37L32.5 41.5V44L24 42L15.5 44V41.5L21.2 37V27.5L2 33V30L21.2 17.5V10Q21.2 5 24 2.5Z") + mir("M32.5 16.5Q34.5 15.5 36.5 16.5V22.9L32.5 20.3Z") + l("M22.5 7.5H25.5M24 13V34M24 38V42"),
  sea:p("M3 6.5L8.5 7L14 15.5Q24 13.5 31 14.5L35 18Q41 18.5 41 22Q41 25.5 36 26H20Q8 23 4 17Z") + p("M14.5 9.5H32.5V12H14.5Z") + p("M24 15.5H30L32.5 18.5H24Z") + l("M19 12L20.5 14.3M28 12V14.2M43.5 13V31M41 22H43.5M20 26L17 34M32 26V34") + p("M7.5 34H41Q45 34 46 31.5Q46 39.5 37 39.5H24L22.5 37.5H12Q8.5 37 7.5 34Z") + p("M2 44Q6 41.5 10 44T18 44T26 44T34 44T42 44T46 43", "l b"),
  glider:p("M24 6Q26.2 8.5 26.2 14V17L46.5 20.5V22.5L26.2 23.5L25 38H29.5V41H18.5V38H23L21.8 23.5L1.5 22.5V20.5L21.8 17V14Q21.8 8.5 24 6Z") + l("M22.3 13Q24 11 25.7 13"),
  heli:p("M12 21.5L17 18H30Q40 19 43 28Q43 33.5 36 34H22Q17 33 15 27L6.5 24.5V20.5Z") + p("M31.5 21.5Q37.5 22.5 39.5 28.5H31.5Z") + l("M25 18V12M7 12H43M20 34L18.5 40M34 34L35.5 40M12 40H40Q43.5 40 44.5 37.5M27 21.5V30H21.5V21.5Z") + o(25, 12, 1.6) + l("M0 13L6 22M6 13L0 22"),
  /* from the front: a high wing with four engines */
  freighter:o(24, 26, 8.5) + p("M1.5 14.5H46.5L45 17.8H3Z") + l("M24 14.5V5.5M17.5 6H30.5M18.7 24Q24 20 29.3 24M21 34V38.5M27 34V38.5") + [6.5, 13.5, 34.5, 41.5].map(x => o(x, 19.5, 1.9) + l(`M${x} 17.5V13M${x} 21.5V26`)).join("") + p("M17.5 37.5H20.5V42.5H17.5ZM27.5 37.5H30.5V42.5H27.5Z"),
  fighter:p("M24 2L26.5 11L28 18L42 33V36.5L29 35L28 38L34.5 42.5V45H26.5L24 43L21.5 45H13.5V42.5L20 38L19 35L6 36.5V33L20 18L21.5 11Z") + p("M24 11Q25.8 14 25.8 17.5L24 20.5L22.2 17.5Q22.2 14 24 11Z") + mirl("M36.5 25V22.5M36.5 24V34.5M42 28.5V36.5") + l("M24 25V38"),
  stunt:p("M21 9.5H27V15H43.5Q45 15 45 16.5V23Q45 24.5 43.5 24.5H26.8L25.5 36H31.5V41H16.5V36H22.5L21.2 24.5H4.5Q3 24.5 3 23V16.5Q3 15 4.5 15H21Z") + l("M14 6.5H34M24 6.5V9.5M24 36V43") + p("M22.3 17.5H25.7V23H22.3Z") + mir("M31 15H34.5L31.5 24.5H28Z") + mir("M39 15H42.5L39.5 24.5H36Z")};

const one = T => (f, v, P) => f === "type" ? T[v] : v === "auto" ? T[P.type] : "";
const cut = test => m => Object.assign({}, m, {parts:m.parts.filter(q => !test(q.name, q))});
root.KDDockBox = Object.assign(root.KDDockBox || {}, {
  tank:{icon:tankIcon, tap:N("Tap the tracks: they run. Tap the turret or the gun: they move", "Napauta teloja: ne lähtevät. Napauta tornia tai tykkiä: ne liikkuvat", "Нажми на гусеницу — она поедет. Нажми на башню или пушку — они двигаются", "Натисни на гусеницю — вона поїде. Натисни на башту чи гармату — вони рухаються"), inside:cut(n => /^(Wr|MP|GL|LP.*|EG.*|TR|CU\d|HT\d|RD|BX.*|SKr|DK|DH1|(R\d|T\d|SP|I)fr|Ifhr|Icr|TW[1-4]|SAr|FDr.*|SVr\d|AXr\d|SGr?\d|HR.|LV\d?|PC.*|D[HV].*|EF|VN\d|AN\d|LH\d|MG\d)$/.test(n)),
    tabs:[["model", '<path d="M3 15h16l2 2-2.5 3.5h-13L3 18z"/><path d="M6.5 15l1-5h6l1.5 5M14 12h7M9 10V8h3v2M7.5 18h.01M12 18h.01M16.5 18h.01"/>', N("Tank", "Vaunu", "Танк", "Танк"), ["type"]],
      SIZE(["L"]),
      ["turret", '<path d="M4 17l1.5-7H15l3 7z"/><path d="M8 10V7h4v3M16.5 12.5H21M3 20c5 1.5 13 1.5 18 0M18.5 21.5L21 20l-1.8-2"/>', N("Turret", "Torni", "Башня", "Башта"), ["aim", "cup"]],
      ["gun", '<path d="M2 14.5l3-4 12-5 1.2 3-12 5z"/><path d="M17 4.5l2.5-1 1.9 4.6-2.5 1zM5 14.5V20h7"/>', N("Gun", "Tykki", "Пушка", "Гармата"), ["gun", "elev", "guns", "brake"]],
      ["tracks", '<path d="M6 7h12a4.5 4.5 0 0 1 3 7.5L18.5 17h-13L3 14.5A4.5 4.5 0 0 1 6 7z"/><circle cx="7.5" cy="12.5" r="1.9"/><circle cx="12" cy="13" r="1.9"/><circle cx="16.5" cy="12.5" r="1.9"/>', N("Tracks", "Telat", "Гусеницы", "Гусениці"), ["rw", "disc", "tread"]],
      ["armour", '<path d="M12 3l7.5 2.5v6c0 4.5-3 7.5-7.5 9.5-4.5-2-7.5-5-7.5-9.5v-6z"/><path d="M8.5 9h7M8.5 13h7"/>', N("Armour", "Panssari", "Броня", "Броня"), ["skirt", "boxes"]],
      NAME]},
  car:{icon:one(CAR), tap:N("Tap a door, the hood or a wheel: they move", "Napauta ovea, konepeltiä tai pyörää: ne liikkuvat", "Нажми на дверь, капот или колесо: они двигаются", "Натисни на двері, капот чи колесо: вони рухаються"), inside:cut(n => /^(SR|Dr|D\dr|KD\d?[tb]r|FDr)$/.test(n)),
    tabs:[["model", '<path d="M3 17v-4l3-1 3-4.5h6l3.5 4.5 2.5 1v4h-2M15 17H9M5 17H3"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>', N("Car", "Auto", "Машина", "Машина"), ["type"]], SIZE(["L"]), NAME]},
  moto:{icon:one(MOTO), tap:N("Tap the handlebar, the stand or a wheel: they move", "Napauta ohjaustankoa, seisontatukea tai pyörää: ne liikkuvat", "Нажми на руль, подножку или колесо: они двигаются", "Натисни на кермо, підніжку чи колесо: вони рухаються"), inside:cut(n => /^(FR|ENr|EX|XRr|SCo)$/.test(n)),
    tabs:[["model", '<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16L9 11h6.5M18.5 16L15 7h-2.5M5 10.5h4l2.5 5H14l1.5-4.5"/>', N("Motorcycle", "Moottoripyörä", "Мотоцикл", "Мотоцикл"), ["type"]], SIZE(["L"]), NAME]},
  bike:{icon:one(BIKE), tap:N("Tap the handlebar, the pedals or a wheel: they move", "Napauta ohjaustankoa, polkimia tai pyörää: ne liikkuvat", "Нажми на руль, педали или колесо: они двигаются", "Натисни на кермо, педалі чи колесо: вони рухаються"), inside:cut(n => /^(FR|CH|XR)$/.test(n)),
    tabs:[["model", '<circle cx="5.5" cy="16" r="3.8"/><circle cx="18.5" cy="16" r="3.8"/><path d="M5.5 16l3.5-6.5h6L11.5 16zM11.5 16L8 7M6.5 7h3M18.5 16L14.5 6H17"/>', N("Bicycle", "Polkupyörä", "Велосипед", "Велосипед"), ["type"]], SIZE(["L"]), NAME]},
  plane:{icon:one(PLANE), tap:N("Tap the propeller, a wheel or the tail: they move", "Napauta potkuria, pyörää tai pyrstöä: ne liikkuvat", "Нажми на винт, колесо или хвост: они двигаются", "Натисни на гвинт, колесо чи хвіст: вони рухаються"), inside:cut(n => /^LY\d+r$/.test(n)),
    tabs:[["model", '<path d="M12 2.5c1.2 1 1.5 2.5 1.5 4V9l8 5v2l-8-2.5V18l2.5 2v1.5l-4-1-4 1V20l2.5-2v-4.5l-8 2.5v-2l8-5V6.5c0-1.5.3-3 1.5-4z"/>', N("Airplane", "Lentokone", "Самолёт", "Літак"), ["type"]], SIZE(["L"]), NAME]}});
})(window);
