/* The menu of the flying machine for the box-style panel (kd-dock.js). The icons are the real outlines: wings, windscreens and propellers from kd-flyer.js. */
(function(root){
"use strict";
const KF = root.KDFlyer; if(!KF) return;
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), p = d => `<path d="${d}"/>`, n1 = v => +v.toFixed(1), ln = (P, f) => "M" + P.map(q => { const [x, y] = f(q); return n1(x) + " " + n1(y); }).join("L") + "Z";
/* a drawing fitted into the card */
const fit = (Rs, w, h) => { const X = Rs.flat().map(q => q[0]), Y = Rs.flat().map(q => q[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), s = Math.min(w / (b - a), h / (d - c)); return q => [24 + (q[0] - (a + b) / 2) * s, 24 - (q[1] - (c + d) / 2) * s]; };
const memo = {}, wings = v => memo[v] || (memo[v] = (() => { const W = KF.wing(v, 110, [16.5, -22.5], 72, []), m = r => r.map(q => [-q[0], q[1]]), O = [W.O, m(W.O)], f = fit(O, 45, 30), body = [[-9, 34], [9, 34], [9, -40], [-9, -40]]; return `<path fill-rule="evenodd" d="${[...O, ...W.H, ...W.H.map(m), body].map(r => ln(r, f)).join("")}"/>`; })());
const auto = '<path class="l" d="M24 8l4.500 10.500L40 20l-8.500 7.500L34 39l-10-6-10 6 2.500-11.500L8 20l11.500-1.500Z"/>';
const scr = v => { if(v === "auto") return auto; const q = KF.SCREENS[v](), f = fit([q.o], 38, 32); return `<path fill-rule="evenodd" d="${[q.o, ...q.h].map(r => ln(r, f)).join("")}"/>`; }, spin = v => { if(v === "auto") return auto; const O = KF.SPIN[v](34); return p(ln(O, fit([O], 40, 40)) + "M20.500 24a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0Z"); };
const icon = (f, v) => f === "type" ? wings(v) : f === "fscr" ? scr(v) : f === "fspin" ? spin(v) : "";
root.KDDockBox = Object.assign(root.KDDockBox || {}, {flyer:{icon, big:["type"], tap:N("Tap the handle: the wings beat", "Napauta kampea: siivet räpyttävät", "Нажми на ручку: крылья замашут", "Натисни на ручку: крила замахають"),
  tabs:[["wings", '<path d="M12 9c-3-4-7-5-10-4 1 5 4 8 10 8 6 0 9-3 10-8-3-1-7 0-10 4z"/><path d="M12 7v12"/>', N("Wings", "Siivet", "Крылья", "Крила"), ["type"]],
    ["cabin", '<path d="M4 19v-5a8 8 0 0 1 16 0v5z"/><path d="M9.500 19V7M14.500 19V7"/>', N("Cockpit", "Ohjaamo", "Кабина", "Кабіна"), ["fscr"]],
    ["prop", '<circle cx="12" cy="12" r="2"/><path d="M12 10c-3-3-3-6 0-8 3 2 3 5 0 8zM13.700 13c4-1 6.700.500 7 4-3.500 1.500-6-.500-7-4zM10.300 13c-1 3.500-3.500 5.500-7 4 .300-3.500 3-5 7-4z"/>', N("Propeller", "Potkuri", "Пропеллер", "Пропелер"), ["fspin"]],
    ["size", '<path d="M3 12h18M3 12l3.500-3.500M3 12l3.500 3.500M21 12l-3.500-3.500M21 12l-3.500 3.500"/>', N("Size", "Koko", "Размер", "Розмір"), ["W"]],
    ["name", '<path d="M4 6h16v12H4z"/><path d="M8 15V9h3.500M8 12h3M14 9v6M17 9v6"/>', N("Name", "Nimi", "Имя", "Ім'я"), ["text"]]],
  /* without the side towards you, the nose and the front frame: the eccentric, the slide and the levers */
  inside:m => Object.assign({}, m, {parts:m.parts.filter(q => !/^(hullR|frameF|nose|prop|spacer|screen|capF|bossF|hubF|washF|hubH|washH)/.test(q.name))})}});
})(window);
