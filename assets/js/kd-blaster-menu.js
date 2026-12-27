/* The menu of the rubber-band shooters for the box-style panel (kd-dock.js), like kd-park-menu.js. A toy shows only the settings it has (KDBlaster.FIELDS).
   Cards of the toys: photos of the real model (assets/img/kits/blaster/, tests/kits/pictures.cjs blaster). */
(function(root){
"use strict";
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), p = (d, c) => `<path${c ? ` class="${c}"` : ""} d="${d}"/>`, o = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, f1 = v => v.toFixed(1), R = (n, f) => Array.from({length:n}, (_, i) => f(i));
const NO = s => `<g opacity=".35">${s}</g>` + p("M9 9L39 39", "l");
const heart = (x, y, r) => "M" + R(25, i => { const t = i * Math.PI / 12; return f1(x + r * Math.pow(Math.sin(t), 3)) + " " + f1(y - r / 16 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))); }).join("L") + "Z";
const star = (x, y, r) => "M" + R(10, i => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; return f1(x + q * Math.cos(a)) + " " + f1(y - q * Math.sin(a)); }).join("L") + "Z";
const GRIP = p("M16 5H36L30 43H10Z"), BAR = p("M3 16H45V32H3Z"), row = fn => [11, 24, 37].map(x => fn(x, 24)).join("");
const INK = {grid:GRIP + p("M16 14L31 30M14 24L28 40M20 8L33 21M33 10L14 30M31 24L15 40M26 7L17 16", "l"), lines:GRIP + p("M16 12H33M15 18H32M14 24H31M13 30H30M12 36H29", "l"), waves:GRIP + p("M16 14A4 4 0 0 0 24 14A4 4 0 0 0 32 14M14 23A4 4 0 0 0 22 23A4 4 0 0 0 30 23M13 32A4 4 0 0 0 21 32A4 4 0 0 0 29 32", "l"), stars:GRIP + p(star(25, 14, 5) + star(22, 25, 5) + star(19, 36, 5), "k"), hearts:GRIP + p(heart(25, 14, 4.5) + heart(22, 25, 4.5) + heart(19, 36, 4.5), "k"), none:GRIP};
const LACE = {round:BAR + row((x, y) => o(x, y, 4)), slots:BAR + p([11, 24, 37].map(x => `M${x - 3} 21H${x + 3}A3 3 0 0 1 ${x + 3} 27H${x - 3}A3 3 0 0 1 ${x - 3} 21Z`).join(""), "k"), stars:BAR + p([11, 24, 37].map(x => star(x, 24, 5)).join(""), "k"), hearts:BAR + p([11, 24, 37].map(x => heart(x, 24, 4.5)).join(""), "k"), none:BAR};
const STOCK = p("M44 14H26L8 12V38L26 24H44Z"), SCOPE = p("M4 14H12V11H30V8H44V26H30V23H12V20H4Z") + p("M18 23H28V36H18Z") + p("M4 36H44", "l"), IRON = p("M4 26H44V36H4Z") + p("M36 26V16H41V26Z") + p("M7 26V18H16V26Z"), LEGS = p("M20 6H28L42 42H35L24 16L13 42H6Z");
const MAG = {box:p("M16 5H32V40L16 43Z") + p("M17 14H31M17 22H31M17 30H31", "l"), curved:p("M10 5H26Q28 24 40 36L28 45Q12 30 10 5Z") + p("M12 14L26 12M14 22L28 19M18 30L32 26", "l"), drum:p("M17 4H31V14H17Z") + o(24, 28, 16) + o(24, 28, 4) + p("M24 20V14M24 36V42M16 28H10M32 28H38", "l")};
/* much detail = a body with ribs, screws, a magazine; little = the bare outline */
const BODY = p("M3 14H45V24H30V28H24L20 42H10L14 28H3Z"), DET = {rich:BODY + p("M6 17H26V21H6ZM31 17H42M31 20H42M16 31H20M15 35H19", "l") + o(29, 19, 1.6) + p("M31 24H38L41 40H33Z") + p("M33 29H38M34 34H39", "l"), simple:BODY};
/* the bow from above: two limbs on a short stock */
const BW = {recurve:"M4 12Q6 20 12 22Q20 26 24 32Q28 26 36 22Q42 20 44 12L47 13Q46 26 37 30Q28 33 26 40H22Q20 33 11 30Q2 26 1 13Z", classic:"M2 34Q8 18 24 16Q40 18 46 34L43 36Q36 25 24 24Q12 25 5 36Z", wings:"M1 32Q8 14 24 14Q40 14 47 32L41 29L38 39L33 28L29 38L24 25L19 38L15 28L10 39L7 29Z", wheels:"M9 28Q14 17 24 16Q34 17 39 28L34 31Q31 25 24 24Q17 25 14 31Z"}, bow = v => p(BW[v]) + p("M22 6H26V46H22Z") + (v === "wheels" ? o(9, 32, 7) + o(39, 32, 7) + o(9, 32, 2) + o(39, 32, 2) : "");
const cache = {};
function icon(f, v, P){ const key = f + v + (f === "mag" ? P.type : ""); if(cache[key]) return cache[key]; let s = "";
  if(f === "type") s = `<image href="assets/img/kits/blaster/${v}.webp?v=5" x="0" y="0" width="48" height="48"/>`;
  else if(f === "n") s = p("M" + R(+v * 4, i => { const a = Math.PI * 2 * (Math.floor(i / 4) + [.18, .32, .68, .82][i % 4]) / v, r = i % 4 === 1 || i % 4 === 2 ? 20 : 13; return f1(24 + r * Math.sin(a)) + " " + f1(24 - r * Math.cos(a)); }).join("L") + "Z") + p("M21 21H27V27H21Z", "k");
  else if(f === "bow") s = bow(v); else if(f === "detail") s = DET[v]; else if(f === "ink") s = INK[v]; else if(f === "lace") s = LACE[v]; else if(f === "stock") s = v === "on" ? STOCK : NO(STOCK); else if(f === "sight") s = v === "scope" ? SCOPE : IRON; else if(f === "bipod") s = v === "on" ? LEGS : NO(LEGS);
  else if(f === "mag") s = v === "none" ? NO(MAG.box) : MAG[v] || MAG[{smg:"box", mgun:"drum"}[P.type] || "curved"];
  return (cache[key] = s || ""); }
root.KDDockBox = Object.assign(root.KDDockBox || {}, {blaster:{icon, big:["type"], tap:N("Tap the parts: trigger, magazine, bolt, lever — whatever this toy has moves. Never aim at faces, people or animals!", "Napauta osia: liipaisin, lipas, lukko, vipu — kaikki mitä mallissa on, liikkuu. Älä koskaan tähtää kasvoihin, ihmisiin tai eläimiin!", "Нажимай на детали: курок, магазин, затвор, рычажок — всё, что есть у модели, двигается. Никогда не целься в лицо, людей и животных!", "Натискай на деталі: курок, магазин, затвор, важіль — усе, що є в моделі, рухається. Ніколи не цілься в обличчя, людей і тварин!"),
  tabs:[["model", '<path d="M2 7h19v5h-9l-1 3H9l-2 5H3l2-8H2z"/>', N("Toy", "Malli", "Модель", "Модель"), ["type", "detail"]],
    ["size", '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>', N("Barrel", "Piippu", "Ствол", "Ствол"), ["L"]],
    ["shots", '<path d="M12 2l3 5h5l-2 5 2 5h-5l-3 5-3-5H4l2-5-2-5h5z"/><circle cx="12" cy="12" r="2"/>', N("Shots", "Laukaukset", "Заряды", "Заряди"), ["n"]],
    ["bow", '<path d="M3 5c6 1 12 5 14 14l-2 1C13 12 9 8 3 7z"/><path d="M3 21L21 3M21 3h-5M21 3v5"/>', N("Bow", "Jousi", "Лук", "Лук"), ["bow"]],
    ["mag", '<path d="M8 2h8c0 8 2 12 5 16l-7 4C9 16 8 10 8 2z"/>', N("Magazine", "Lipas", "Магазин", "Магазин"), ["mag"]],
    ["parts", '<path d="M2 8h6l2-3h9v7h-9l-2-1H2zM11 12v8M15 12l4 8M11 12l-4 8"/>', N("Parts", "Osat", "Детали", "Деталі"), ["stock", "sight", "bipod"]],
    ["lace", '<path d="M2 8h20v8H2z"/><circle cx="7" cy="12" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="17" cy="12" r="1.800"/>', N("Barrel holes", "Piipun aukot", "Вырезы", "Вирізи"), ["lace"]],
    ["ink", '<path d="M12 20C4 14 3 10 5 7s6-2 7 1c1-3 5-4 7-1s1 7-7 13z"/>', N("Pattern", "Kuvio", "Узор", "Візерунок"), ["ink"]],
    ["name", '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', N("Name", "Nimi", "Имя", "Ім’я"), ["text"]]],
  /* only the mechanism: wheel, trigger and the second side */
  inside:m => Object.assign({}, m, {parts:m.parts.filter(q => q.move || /^(P1|Gp1|St1|Mg1|PL|StL|GaL|GbL|S\d+)$/.test(q.name))})}});
})(window);
