/* The track's menu for the box-style panel (kd-dock.js). Icons = the real parts in small. */
(function(root){
"use strict";
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), p = (d, c) => `<path${c ? ` class="${c}"` : ""} d="${d}"/>`, o = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`, f1 = v => v.toFixed(1), ring = (n, f) => Array.from({length:n}, (_, i) => f(i * 2 * Math.PI / n)).join("");
const SHOE = p("M6 10H42V20H6Z") + p("M6 28H42V38H6Z"), D = o(24, 24, 20), HUB = p("M21 22H27V26H21Z", "k");
const TREAD = {chevron:SHOE + p("M10 18L15 12M18 18L23 12M26 12L31 18M34 12L39 18M10 36L15 30M18 36L23 30M26 30L31 36M34 30L39 36", "l"), bars:SHOE + p("M9 13H20M9 17H20M28 13H39M28 17H39M9 31H20M9 35H20M28 31H39M28 35H39", "l"), dots:SHOE + [11, 18, 30, 37].map(x => o(x, 15, 2) + o(x, 33, 2)).join(""), plain:SHOE};
const wedge = (a, h, k) => { const q = (r, w) => [24 + r * Math.cos(a + w), 24 + r * Math.sin(a + w)].map(f1).join(" "); return `M${q(8, -h * k)}L${q(16.5, -h)}L${q(17.2, 0)}L${q(16.5, h)}L${q(8, h * k)}Z`; };
const DISC = {spokes:D + p(ring(6, a => wedge(a, .4, .8)), "k") + HUB, star:D + p(ring(5, a => wedge(a, .46, .35)), "k") + HUB, holes:D + ring(7, a => o(f1(24 + 12.5 * Math.cos(a)), f1(24 + 12.5 * Math.sin(a)), 3.8)) + HUB, plain:D + HUB};
const WHEELS = n => p("M8 12H40A9 9 0 0 1 40 36H8A9 9 0 0 1 8 12Z") + Array.from({length:n}, (_, i) => o(f1(24 + (i - (n - 1) / 2) * 33 / n), 28, f1(Math.min(6, 14 / n + 1.6)))).join("");
const icon = (f, v) => f === "tread" ? TREAD[v] || "" : f === "disc" ? DISC[v] || "" : f === "rw" ? (v === "auto" ? WHEELS(4) + p("M18 5L24 9L30 5", "l") : WHEELS(+v)) : "";
root.KDDockBox = Object.assign(root.KDDockBox || {}, {track:{icon, big:["tread", "disc"], tap:N("Tap the track: it runs or stops", "Napauta telaa: se lähtee tai pysähtyy", "Нажми на гусеницу: она поедет или остановится", "Натисни на гусеницю: вона поїде або зупиниться"),
  tabs:[["size", '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>', N("Length", "Pituus", "Длина", "Довжина"), ["L"]],
    ["wheels", '<circle cx="7" cy="14" r="4"/><circle cx="17" cy="14" r="4"/><path d="M5 8h14a6 6 0 0 1 0 12H5A6 6 0 0 1 5 8z"/>', N("Road wheels", "Telapyörät", "Катки", "Котки"), ["rw"]],
    ["disc", '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>', N("Wheels", "Pyörät", "Колёса", "Колеса"), ["disc"]],
    ["tread", '<path d="M3 6h18v5H3zM3 14h18v5H3zM7 10l3-3M14 7l3 3M7 18l3-3M14 15l3 3"/>', N("Shoes", "Kengät", "Башмаки", "Башмаки"), ["tread"]],
    ["name", '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', N("Name", "Nimi", "Имя", "Ім’я"), ["text"]]],
  /* only the machine: without the front discs you see how the teeth take the pins */
  inside:m => Object.assign({}, m, {parts:m.parts.filter(q => !/^(SPf|R\df|T\df|If|Ifh|Ic|F)$/.test(q.name))})}});
})(window);
