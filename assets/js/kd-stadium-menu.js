/* The stadiums' menu for the box-style panel (kd-dock.js). Icons = the outline of each arena from the side, the façades and roofs as they are cut. */
(function(root){
"use strict";
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), p = (d, c) => `<path${c ? ` class="${c}"` : ""} d="${d}"/>`, l = d => p(d, "l"), k = d => p(d, "k"), o = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, n1 = v => +v.toFixed(1), R = (n, f) => Array.from({length:n}, (_, i) => f(i)).join("");
const arches = (n, x0, x1, y, h, w) => R(n, i => { const x = n1(x0 + (x1 - x0) * (i + .5) / n); return `M${n1(x - w / 2)} ${y}V${n1(y - h + w / 2)}A${w / 2} ${w / 2} 0 0 1 ${n1(x + w / 2)} ${n1(y - h + w / 2)}V${y}Z`; }), bars = (n, x0, x1, y0, y1) => R(n, i => `M${n1(x0 + (x1 - x0) * i / (n - 1))} ${y0}V${y1}`);
const mast = x => l(`M${x} 23V9M${x - 3.5} 23L${x} 10L${x + 3.5} 23`), tower = (x, y) => p(`M${x - 2.5} 40V${y}H${x + 2.5}V40Z`) + l(R(5, i => `M${x - 3.6} ${n1(y + 3 + i * (36 - y) / 5)}H${x + 3.6}`));
const TYPE = {
  rome:p("M4 40V24H20L26 12H44V40Z") + k(arches(6, 5, 43, 38.5, 6.5, 4)) + k(arches(6, 5, 43, 29.5, 5, 3.6)) + k(arches(3, 27, 43, 21.5, 5, 3.2)),
  london:l("M7 26C9 2 39 2 41 26M10 26C12 6 36 6 38 26") + p("M4 40V27Q24 22 44 27V40Z") + l(bars(9, 8, 40, 29, 36)),
  beijing:p("M6 40L3 20Q14 28 24 28Q34 28 45 20L42 40Z") + l("M5 24L16 40M12 26L6 36M12 27L26 40M24 28L12 40M24 28L36 40M36 27L22 40M43 24L31 40M36 26L42 36"),
  munich:p("M10 40Q2 34 4 26Q7 18 24 18Q41 18 44 26Q46 34 38 40Z") + l("M4 28H44M4.5 33H43.5M7 23H41M10 19.6L17 28L10 38M17 18.3L24 28L17 40M31 18.3L24 28L31 40M38 19.6L31 28L38 38"),
  milan:p("M9 40V22H39V40Z") + l("M9 26.5H39M9 31H39M9 35.5H39") + tower(6, 14) + tower(42, 14) + p("M2 10H46V14H2Z") + l("M6 14L10 10L14 14L18 10L22 14L26 10L30 14L34 10L38 14L42 10"),
  rio:p("M2 22Q24 16 46 22V26H2Z") + p("M5 26H43L41 40H7Z") + l(bars(8, 8, 40, 26, 40)),
  barcelona:p("M8 40L3 18Q24 25 45 18L40 40Z") + l("M4.5 24Q24 31 43.5 24M6 31Q24 37 42 31") + p("M26 9H45V12.5H26Z") + l("M31 12.5V21M40 12.5V19"),
  paris:p("M1.5 21Q24 17 46.5 21V24.5H1.5Z") + p("M8 40V29H40V40Z") + l(bars(7, 6, 42, 8, 21) + bars(7, 8, 40, 24.5, 29)),
  dortmund:p("M3 24H45V28H3Z") + p("M6 28H42V40H6Z") + mast(9) + mast(19) + mast(29) + mast(39) + l("M10 32H38M10 36H38"),
  helsinki:p("M8 40V4H14V40Z") + l("M11 8V30") + p("M14 40V28Q30 24 46 28V40Z") + l("M17 32H43M17 36H43") + p("M27 20H42V22.500H27Z") + l("M30 22.5V26M39 22.5V26")};
const PLATE = p("M7 6H41V42H7Z"), WALL = {arches:PLATE + k(arches(2, 9, 39, 22, 12, 9) + arches(2, 9, 39, 39, 13, 9)), columns:PLATE + k(arches(3, 9, 39, 39, 30, 6.5)), windows:PLATE + k(R(9, i => `M${11 + i % 3 * 9.5} ${10 + (i / 3 | 0) * 10}h7v7h-7Z`)), glass:PLATE + k("M11 10H17.500V24H11ZM20.7 10H27.3V24H20.7ZM30.5 10H37V24H30.5Z"),
  nest:PLATE + l("M7 14L41 30M7 34L41 12M14 6L26 42M34 6L18 42M7 24L28 42M20 6L41 20"), diamonds:PLATE + l("M7 6L41 42M41 6L7 42M24 6L7 24L24 42L41 24Z"), ramps:PLATE + l("M9 17L39 11M9 24L39 18M9 31L39 25M9 38L39 32"), slats:PLATE + l("M10 20H38M10 25H38M10 30H38M10 35H38") + k("M11 10H22.5V15H11ZM25.5 10H37V15H25.5Z"), plain:PLATE};
const oval = (a, b) => `M${24 - a} 24A${a} ${b} 0 1 0 ${24 + a} 24A${a} ${b} 0 1 0 ${24 - a} 24Z`, ROOF = {open:p(oval(21, 16)) + k(oval(18.5, 13.5)), ring:p(oval(21, 16)) + k(oval(14, 9.5)), wide:p(oval(21, 16)) + k(oval(8.5, 5))};
const FIELD = {ball:p("M4 11H44V37H4Z") + l("M24 11V37M4 18H10V30H4M44 18H38V30H44") + o(24, 24, 5), track:p(oval(21, 16)) + l(oval(18, 13) + oval(15, 10)) + l("M15 19H33V29H15Z"), arena:p(oval(21, 16)) + l(oval(17.5, 12.5) + "M10 21H38M10 27H38M22 13V35M26 13V35M15 17H33M15 31H33")};
const step = n => p("M6 42" + R(n, i => `V${n1(42 - 34 * (i + 1) / n)}H${n1(6 + 36 * (i + 1) / n)}`) + "V42Z"), SEAT = {lines:p("M4 14H44V34H4Z") + l("M4 19H44M10 21V32M17 21V32M24 21V32M31 21V32M38 21V32"), dots:p("M4 14H44V34H4Z") + [9, 16.5, 24, 31.5, 39].map(x => o(x, 24, 2.4)).join(""), plain:p("M4 14H44V34H4Z")};
const gear = (x, y, r, m) => p("M" + Array.from({length:m * 4}, (_, i) => { const a = i * Math.PI / 2 / m, q = i % 4 < 2 ? r : r - 3; return n1(x + q * Math.cos(a)) + " " + n1(y + q * Math.sin(a)); }).join("L") + "Z") + o(x, y, 2.4);
const YES = {smech:gear(17, 27, 13, 9) + gear(35, 14, 9.5, 7), sflag:l("M12 42V6") + p("M12 7H36L30 14L36 21H12Z"), slight:p("M12 7H36V19H12Z") + o(18, 13, 2.6) + o(30, 13, 2.6) + l("M24 19V42M17 42H31")}, NO = l("M9 9L39 39");
const icon = (f, v, P) => f === "type" ? TYPE[v] || "" : f === "swall" ? WALL[v === "auto" ? AUTO(P, "wall") : v] || "" : f === "sroof" ? ROOF[v === "auto" ? AUTO(P, "roof") : v] || "" : f === "sfield" ? FIELD[v === "auto" ? AUTO(P, "field") || "ball" : v] || "" : f === "sseat" ? SEAT[v] || "" : f === "srows" ? step(v === "auto" ? AUTO(P, "rows") : +v) : YES[f] ? YES[f] + (v === "off" ? NO : "") : "";
const AUTO = (P, q) => ((root.KDStadium || {TYPES:{}}).TYPES[(P || {}).type] || {})[q];
root.KDDockBox = Object.assign(root.KDDockBox || {}, {stadium:{icon, big:["type"], tap:N("Tap the wheel in front: the figures run", "Napauta edessä olevaa pyörää: hahmot juoksevat", "Нажми на колесо спереди: фигурки побегут", "Натисни на колесо спереду: фігурки побіжать"),
  tabs:[["model", '<ellipse cx="12" cy="13" rx="10" ry="6.500"/><ellipse cx="12" cy="13" rx="5" ry="2.8"/><path d="M4 9C6 1 18 1 20 9"/>', N("Stadium", "Stadion", "Стадион", "Стадіон"), ["type"]],
    ["size", '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>', N("Size", "Koko", "Размер", "Розмір"), ["L", "ht"]],
    ["mech", '<circle cx="12" cy="12" r="4"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.600 5.600l2.800 2.800M15.600 15.600l2.800 2.800M18.400 5.600l-2.800 2.800M8.400 15.600l-2.800 2.800"/>', N("Gears", "Rattaat", "Механика", "Механіка"), ["smech"]],
    ["wall", '<path d="M4 20V5h16v15z"/><path d="M8 20v-7a4 4 0 0 1 8 0v7"/>', N("Façade", "Julkisivu", "Фасад", "Фасад"), ["swall"]],
    ["roof", '<ellipse cx="12" cy="12" rx="10" ry="7"/><ellipse cx="12" cy="12" rx="5.500" ry="3.200"/>', N("Roof", "Katto", "Крыша", "Дах"), ["sroof", "sflag", "slight"]],
    ["seat", '<path d="M3 20h18V5h-5v5h-5v5H6v5"/>', N("Stands", "Katsomot", "Трибуны", "Трибуни"), ["srows", "sseat"]],
    ["field", '<path d="M3 6h18v12H3z"/><path d="M12 6v12M3 10h3v4H3M21 10h-3v4h3"/><circle cx="12" cy="12" r="2.200"/>', N("Pitch", "Kenttä", "Поле", "Поле"), ["sfield"]],
    ["name", '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', N("Name", "Nimi", "Надпись", "Напис"), ["text"]]],
  /* without walls, stands and roof: how the wheel drives the pitch */
  inside:m => Object.assign({}, m, {parts:m.parts.filter(q => m.auto ? !/^(base|rib|row|wall|bal|crown|up\d|arc|arch|rung|mast|lamp|flag|t[ABd]\d|g[xy]\d|tw[FSC]|goal)/.test(q.name) : !/^(wall|bal|crown|up\d|arc|arch|rung|mast|lamp|flag|g[xy]\d)/.test(q.name))})}});
})(window);
