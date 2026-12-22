/* The ship's own menu for the box-style panel (kd-dock.js; owner, Dec 22 2026: the settings look like the box builder's, «только разный
   функционал в каждом конструкторе. Пока только в корабль»). A builder that registers itself in KDDockBox gets that look:
     tabs   [id, icon path, {names}, [fields]] in order · icon(field, value, params) → svg inside a 48×48 box · inside(model) → the parts seen in «Inside» */
(function(root){
"use strict";
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), p = (d, c) => `<path${c ? ` class="${c}"` : ""} d="${d}"/>`, o = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const HULL = "M5 31H43L38 41H11Z", sq = (x, y, w, h) => `M${x} ${y}H${x + w}Q${x + w + 3} ${y + h / 2} ${x + w} ${y + h}H${x}Q${x + 3} ${y + h / 2} ${x} ${y}Z`;
const TYPE = {
  viking:p("M9 30C12 40 36 40 39 30Z") + p("M39 30C43 25 42 18 38 17L34 19M9 30C5 25 5 19 9 18Q13 18 11 22", "l") + p(sq(14, 9, 19, 16)) + p("M24 5V30M20 9V25M28 9V25", "l"),
  galley:p("M7 30H37L45 36L35 38H12Z") + p("M7 30C3 25 5 19 10 20M14 38L10 44M20 38L16 44M26 38L22 44M32 38L28 44", "l") + p(sq(14, 9, 18, 15)) + p("M24 5V30", "l"),
  junk:p("M4 26L10 31H38L45 27L38 41H11Z") + p("M12 27V9L24 6L25 27ZM28 27V12L38 10L39 27Z") + p("M12 15L24 13M12 21L25 20M28 18L38 17M28 23L39 22", "l"),
  caravel:p("M4 27L10 31H43L37 41H11Z") + p("M20 28C14 26 11 22 10 18L25 6C24 15 23 22 20 28ZM36 28C31 26 28 23 27 20L40 9C39 17 38 23 36 28Z") + p("M18 31V8M34 31V11", "l"),
  galleon:p("M4 22H13V27H36L39 25H44L38 41H8Z") + p(sq(9, 9, 8, 9) + sq(20, 5, 9, 9) + sq(20, 16, 9, 8) + sq(33, 9, 7, 11)) + p("M10 33H36", "l"),
  pirate:p("M4 23H13V29H43L37 41H9Z") + p(sq(11, 8, 21, 17)) + p("M22 4V29M19 20L26 24M26 20L19 24", "l") + o(23.5, 15, 3.6),
  clipper:p("M3 32H40L47 28L38 40H10Z") + p(sq(7, 18, 8, 10) + sq(8, 8, 6, 7) + sq(19, 16, 9, 12) + sq(20, 5, 7, 8) + sq(32, 18, 7, 10) + sq(32, 8, 6, 7)),
  yacht:p("M6 34H43L36 41H12Z") + p("M25 5V31H42C38 22 32 12 25 5ZM21 10V31H9C14 26 18 18 21 10Z"),
  steamer:p("M4 29H44L39 40H9Z") + p("M12 29V22H36V29") + p("M17 22V9H22V22M27 22V9H32V22") + p("M19 5Q14 2 9 5M29 5Q24 2 21 4", "l") + o(24, 33, 7) + p("M24 26V40M17 33H31", "l"),
  trawler:p("M4 28L10 31H38L45 24L38 41H11Z") + p("M25 31V17H36V29") + p("M28 21H33V25H28ZM17 31V8L6 21M17 10L25 17", "l")};
const MAST = n => p(HULL) + p(({1:[24], 2:[17, 31], 3:[13, 24, 35]}[n] || []).map(x => `M${x} 31V7M${x - 4} 12H${x + 4}`).join(""), "l");
const SAIL = {square:p(sq(11, 10, 24, 24)) + p("M24 5V43M8 10H38M10 34H38", "l"), lateen:p("M38 6C35 20 32 30 27 38C17 35 11 28 9 23Z") + p("M22 10V43", "l"), junk:p("M12 38V13L34 7L37 38Z") + p("M12 19L35 14M12 26L36 21M12 32L36 29M24 5V44", "l"),
  yacht:p("M25 5V38H41C37 24 31 13 25 5ZM21 12V38H8C14 30 18 21 21 12Z") + p("M23 4V44", "l"), none:p("M24 5V43M12 12H36M15 24H33", "l")};
const SIDE = {shields:o(12, 24, 7) + o(24, 24, 7) + o(36, 24, 7) + [12, 24, 36].map(x => o(x, 24, 2)).join(""), oars:p("M4 14H44V24H4Z") + p("M12 19L6 38M22 19L16 38M32 19L26 38M42 19L36 38", "l"),
  both:p("M4 26L44 26", "l") + o(12, 17, 6) + o(24, 17, 6) + o(36, 17, 6) + p("M12 27L7 42M24 27L19 42M36 27L31 42", "l"), cannons:p("M4 14H44V34H4Z") + p("M9 20H17V28H9ZM21 20H29V28H21ZM33 20H41V28H33Z") + o(13, 24, 2) + o(25, 24, 2) + o(37, 24, 2), none:p("M4 14H44V34H4Z") + p("M4 21H44M4 27H44", "l")};
const TIER = n => p("M4 34H44L39 43H9Z") + p([0, 1, 2].slice(0, n - 1).map(i => `M${7} ${27 - i * 8}H${27 - i * 6}V${34 - i * 8}H7Z`).join("") || "M8 34H40", "") + (n === 1 ? p("M24 34V12", "l") : "");
const YES = {fore:p("M4 33H44L38 42H9Z") + p("M30 24H45L44 33H30Z"), nest:p("M16 14H32L30 24H18Z") + p("M24 4V44", "l"), flag:p("M14 8H38L32 15L38 22H14Z") + p("M14 5V44", "l"), sea:p("M12 28H36L32 35H16Z") + p("M3 40Q8 35 13 40T23 40T33 40T45 40M24 28V12", "l")};
/* outlines of the real figures and pictures of the kit, so a card shows exactly what will be cut */
const fit = (polys, pad) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; polys.forEach(q => q.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); })); const k = (48 - 2 * pad) / Math.max(c - a, d - b), f = v => v.toFixed(1);
  return q => "M" + q.map(([x, y]) => f(24 + (x - (a + c) / 2) * k) + " " + f(24 - (y - (b + d) / 2) * k)).join("L"); };
function figure(n){ const F = root.SHIPFIG && root.SHIPFIG.FIG, f = F && F[n] && F[n](); if(!f) return ""; const to = fit([...f.mid, ...f.side], 1);
  return p(f.mid.map(q => to(q) + "Z").join(""), "b") + p(f.side.map(q => to(q) + "Z").join("")) + p((f.marks || []).filter(m => m.k === "poly" && m.fill && m.pts).map(m => to(m.pts) + "Z").join(""), "k"); }
function emblem(n){ const E = root.SHIPART && root.SHIPART[n]; if(!E) return ""; const q = E(); return p(q.map(fit(q, 7)).join(""), "l"); }
const cache = {};
function icon(f, v, P){
  const key = f + v + (v === "auto" ? P.type : ""); if(cache[key]) return cache[key];
  let s = "";
  if(f === "type") s = TYPE[v]; else if(v === "auto") s = TYPE[P.type]; else if(f === "tiers") s = TIER(+v); else if(f === "masts") s = MAST(+v); else if(f === "sail") s = SAIL[v]; else if(f === "side") s = SIDE[v];
  else if(f === "sc") s = +v === 2 ? p(sq(15, 7, 17, 13) + sq(12, 24, 23, 15)) + p("M24 3V45", "l") : p(sq(12, 12, 23, 24)) + p("M24 5V45", "l");
  else if(f === "emb") s = v === "stripes" ? p(sq(10, 10, 27, 28)) + p("M17 10V38M24 10V38M31 10V38", "l") : v === "none" ? p(sq(10, 10, 27, 28)) : emblem(v);
  else if(f === "fig") s = figure(v); else if(YES[f]) s = v === "on" ? YES[f] : `<g opacity=".35">${YES[f]}</g>` + p("M9 9L39 39", "l");
  return (cache[key] = s || TYPE[P.type]); }
root.KDDockBox = Object.assign(root.KDDockBox || {}, {ship:{icon,
  tap:N("Turn and zoom the ship with your finger", "Käännä ja suurenna laivaa sormella", "Крутите и приближайте корабль пальцем", "Крутіть і наближайте корабель пальцем"),
  tabs:[["model", '<path d="M4 15h16l-2.5 5h-11z"/><path d="M12 15V3M12 4.5c4 1.500 5.500 4.500 6 8h-6M10 7c-2.500 1.500-3.500 3.500-4 5.500h4"/>', N("Ship", "Laiva", "Корабль", "Корабель"), ["type"]],
    ["size", '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>', N("Size", "Koko", "Размер", "Розмір"), ["L", "wid", "mh"]],
    ["decks", '<path d="M12 4l9 4.500-9 4.500-9-4.500z"/><path d="M3 12.500l9 4.500 9-4.500M3 16.500l9 4.500 9-4.500"/>', N("Decks", "Kannet", "Ярусы", "Яруси"), ["tiers", "fore"]],
    ["masts", '<path d="M12 3v18M6 21h12M5 7h14M7 13h10"/>', N("Masts", "Mastot", "Мачты", "Щогли"), ["masts", "nest", "flag"]],
    ["sails", '<path d="M6 4h12c2 4 2 9 0 13H6c2-4 2-9 0-13z"/><path d="M12 2v20"/>', N("Sails", "Purjeet", "Паруса", "Вітрила"), ["sail", "sc"]],
    ["art", '<circle cx="12" cy="12" r="2.600"/><path d="M12 3.500c2 2.600 2 4.600 0 6M12 20.500c-2-2.600-2-4.600 0-6M3.500 12c2.600-2 4.600-2 6 0M20.500 12c-2.600 2-4.600 2-6 0"/>', N("Picture", "Kuva", "Рисунок", "Малюнок"), ["emb"]],
    ["bow", '<path d="M7 21c-1-6 1-9 1-12 0-4 3-6 6-6 1 1.500 5 2 6.500 4.500L19 10l-5-.5c1 1.500 2.500 2 4 2.500-2 1.500-4 1-5 .5-.5 3 1 5 1 8.500z"/><path d="M13.500 6.500h.01"/>', N("Figure", "Keulakuva", "Фигура", "Фігура"), ["fig"]],
    ["sides", '<path d="M12 3l7.500 2.500v6c0 4.500-3 7.500-7.500 9.500-4.500-2-7.500-5-7.500-9.500v-6z"/><path d="M12 3v18M4.500 11h15"/>', N("Sides", "Kyljet", "Борта", "Борти"), ["side"]],
    ["stand", '<path d="M2 14c2-2.500 4-2.500 6 0s4 2.500 6 0 4-2.500 6 0M2 19c2-2.500 4-2.500 6 0s4 2.500 6 0 4-2.500 6 0M7 9h10l-2 2.500H9z"/>', N("Stand", "Teline", "Подставка", "Підставка"), ["sea"]],
    ["name", '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', N("Name", "Nimi", "Имя", "Ім’я"), ["text"]]],
  /* without the near side: the ribs, the decks and the joints are seen */
  inside:m => Object.assign({}, m, {parts:m.parts.filter(q => !(/^(sides|shields|oars|cannons|guns|gear)$/.test(q.stage || "") && /r$/.test(q.name) || /^S\d+r$/.test(q.name)))})}});
})(window);
