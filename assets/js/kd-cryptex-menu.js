/* The cryptex' menu for the box-style panel (kd-dock.js). Icons = the cryptex lying on its side: two caps, five letter rings between them, the look's own caps and signs. */
(function(root){
"use strict";
const N = (en, fi, ru, uk) => ({en, fi, ru, uk}), p = (d, c) => `<path${c ? ` class="${c}"` : ""} d="${d}"/>`, l = d => p(d, "l"), k = d => p(d, "k"), n1 = v => +v.toFixed(2), R = (n, f) => Array.from({length:n}, (_, i) => f(i)).join("");
const ring = (x, y, r) => `M${n1(x - r)} ${n1(y)}a${r} ${r} 0 1 0 ${n1(2 * r)} 0a${r} ${r} 0 1 0 ${n1(-2 * r)} 0Z`, box = (x0, y0, x1, y1) => `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
const at = (x, y, r, a) => n1(x + r * Math.cos(a)) + " " + n1(y + r * Math.sin(a)), T = 2 * Math.PI, rays = (x, y, a, b, n, t) => R(n, i => `M${at(x, y, a, (t || 0) + i * T / n)}L${at(x, y, b, (t || 0) + i * T / n)}`);
/* a closed line round (x, y): f(i) = radius of point i of n */
const round = (x, y, n, f, t) => "M" + Array.from({length:n}, (_, i) => at(x, y, f(i), (t || 0) + i * T / n)).join("L") + "Z";
const star = (x, y, r, n) => round(x, y, 2 * (n || 5), i => i % 2 ? r * .42 : r, -T / 4), poly = (x, y, r, n) => round(x, y, n, () => r, T / 4 + T / n / 2);
const gear = (x, y, r, n) => "M" + Array.from({length:n}, (_, i) => { const a = i * T / n, s = T / n; return [[r * .8, -.3], [r, -.17], [r, .17], [r * .8, .3]].map(q => at(x, y, q[0], a + q[1] * s)).join("L"); }).join("L") + "Z";
const wave = (x, y, r, n) => { const s = T / n; return "M" + at(x, y, r * .86, 0) + R(n, i => `Q${at(x, y, r * 1.2, (i + .5) * s)} ${at(x, y, r * .86, (i + 1) * s)}`) + "Z"; };
/* ---------- the eight looks: rings from x = 11 to x = 37, axis at y = 24 ---------- */
const X0 = 11, W = 5.2, seam = (a, b) => l(R(4, i => `M${n1(X0 + W * (i + 1))} ${a}V${b}`)), tube = (a, b) => p(box(X0, a, 37, b)) + seam(a, b), mid = i => n1(X0 + W * (i + .5));
/* the word on the reading line: K A R L O as strokes */
const WORD = l("M12.600 21V27M14.800 21L12.600 24L14.800 27M17.600 27L18.800 21L20 27M18 25H19.600M23 27V21H24.200a1.500 1.500 0 0 1 0 3H23M24.200 24L25.400 27M28.400 21V27H30.400") + l("M34.400 21a1.500 3 0 0 1 0 6a1.500 3 0 0 1 0-6Z");
const both = f => f(1) + f(-1), X = (s, x) => n1(24 + s * x);   /* the same thing on the left (−1) and on the right (1) */
const cap = (a, b, h) => both(s => p(box(X(s, a), 24 - h, X(s, b), 24 + h)));
const TYPE = {
  /* turned caps in three steps, a knob at each end */
  davinci:tube(14, 34) + WORD + cap(13, 16.5, 13) + cap(16.5, 19, 10) + cap(19, 21, 6) + both(s => p(ring(X(s, 22.4), 24, 1.6))) + l("M11 17H37M11 31H37"),
  /* toothed caps, rivets, a pipe with a valve wheel */
  steam:tube(15, 33) + WORD + both(s => p(`M${X(s, 13)} 12H${X(s, 15)}V9.500H${X(s, 18)}V12H${X(s, 20)}V36H${X(s, 18)}V38.500H${X(s, 15)}V36H${X(s, 13)}Z`) + l(R(7, i => `M${X(s, 13)} ${n1(15 + i * 3)}H${X(s, 20)}`))) + k(R(5, i => ring(mid(i), 17.3, .7) + ring(mid(i), 30.7, .7))) + l("M24 15V9.500") + p(ring(24, 6.5, 3)) + l(rays(24, 6.5, 0, 3, 4, T / 8)),
  /* ship's wheels seen from the edge, a rope round the rings, an anchor under them */
  pirate:tube(14, 31) + l(R(9, i => `M${n1(11.500 + i * 2.9)} 17L${n1(13.300 + i * 2.9)} 14`) + "M11 17H37") + WORD + cap(13, 17, 11) + both(s => l(R(4, i => `M${X(s, 17)} ${n1(15 + i * 6)}H${X(s, 20.5)}`)) + k(R(4, i => ring(X(s, 21.3), 15 + i * 6, 1.1))) + l(`M${X(s, 15)} 13V9M${X(s, 15)} 35V39`)) + p(ring(24, 34.2, 1.4)) + l("M24 35.600V44M21.500 37.700H26.500M18.500 40.500Q19.500 44.500 24 44.500Q28.500 44.500 29.500 40.500"),
  /* battlements on both caps, stones and a gate */
  castle:tube(15, 33) + WORD + both(s => p(`M${X(s, 13)} 38V9H${X(s, 15)}V12H${X(s, 16.8)}V9H${X(s, 19)}V12H${X(s, 20.8)}V9H${X(s, 22.8)}V38Z`) + l(`M${X(s, 13)} 17H${X(s, 22.8)}M${X(s, 13)} 32H${X(s, 22.8)}`) + p(`M${X(s, 16)} 28V23Q${X(s, 18)} 19.500 ${X(s, 20)} 23V28Z`)) + p("M15 15V11.500H18V13H21V11.500H27V13H30V11.500H33V15Z"),
  /* a rocket: nose, fins, flame, stars */
  space:tube(15, 33) + WORD + p("M37 15L47.500 24L37 33Z") + l("M41 18.500V29.500") + p("M20 15L10 5H6L11 15Z") + p("M20 33L10 43H6L11 33Z") + p("M11 18L7 16V32L11 30Z") + l("M5 20L1 19M5 24H.500M5 28L1 29") + k(star(27, 7, 3.2) + star(31, 40, 3.2) + star(37, 9, 1.8) + star(23, 41, 1.8)),
  /* wands of stars, a moon, wavy caps */
  magic:tube(15, 33) + WORD + both(s => p(`M${X(s, 13)} 12Q${X(s, 21)} 13 ${X(s, 17.5)} 18Q${X(s, 24)} 24 ${X(s, 17.5)} 30Q${X(s, 21)} 35 ${X(s, 13)} 36Z`)) + p("M26 3.500a5 5 0 1 0 3.500 8a4.300 4.300 0 0 1-3.500-8Z") + k(star(13, 8, 2.6, 4) + star(37, 7, 3.4, 4) + star(16, 41, 3.4, 4) + star(33, 41, 2.6, 4)) + l("M11 18H37M11 30H37"),
  /* columns with lotus flowers, pyramids, the sun */
  pharaoh:tube(17, 33) + WORD + both(s => p(`M${X(s, 13)} 13Q${X(s, 15)} 9 ${X(s, 21)} 9Q${X(s, 19)} 24 ${X(s, 21)} 39Q${X(s, 15)} 39 ${X(s, 13)} 35Z`) + l(`M${X(s, 14.800)} 11Q${X(s, 16.500)} 24 ${X(s, 14.800)} 37M${X(s, 17.500)} 9.500Q${X(s, 18)} 24 ${X(s, 17.500)} 38.500`)) + p("M13 17L19.500 8L26 17Z") + p("M23.500 17L28.500 10.500L33.500 17Z") + p(ring(31.5, 5.5, 2)) + l("M11 30H37" + R(8, i => `M${n1(13 + i * 3.1)} 33V30`)),
  /* log ends with bark, leaves and a mushroom on top */
  forest:tube(17, 34) + WORD + both(s => p(`M${X(s, 13)} 14Q${X(s, 17)} 12.500 ${X(s, 21)} 14Q${X(s, 19.500)} 19 ${X(s, 21)} 25Q${X(s, 19.500)} 31 ${X(s, 21)} 37Q${X(s, 17)} 38.500 ${X(s, 13)} 37Z`) + l(`M${X(s, 15.500)} 17V25M${X(s, 17.800)} 21V32M${X(s, 15.200)} 29V34`)) + p("M15 17Q12 9 20 5.500Q23 13 15 17Z") + l("M15 17L18.800 8.500") + p("M29 17V12.500H32V17Z") + p("M25 12.500Q25.500 6.500 30.500 6.500Q35.500 6.500 36 12.500Z") + k(ring(29, 9.8, .9) + ring(32.5, 10.4, .9))};
/* ---------- the caps, seen from the end ---------- */
const RIM = {round:p(ring(24, 24, 19)), gear:p(gear(24, 24, 20.5, 14)), scallop:p(wave(24, 24, 20, 10)), poly:p(poly(24, 24, 20.5, 8))}, IN = l(ring(24, 24, 12.5)) + p(ring(24, 24, 4.5));
const owl = p("M14 15L15 9L20 12.500Q24 11 28 12.500L33 9L34 15V28Q33 38 24 39Q15 38 14 28Z") + p(ring(19.5, 19, 4)) + p(ring(28.5, 19, 4)) + k(ring(19.5, 19, 1.5) + ring(28.5, 19, 1.5) + "M22.500 22.500H25.500L24 26Z") + l("M18 30q2 2.500 4 0q2 2.500 4 0q2 2.500 4 0M20 34.500q2 2 4 0q2 2 4 0");
const DISC = l(ring(24, 24, 20.5)), ART = {none:DISC, flower:DISC + l(ring(24, 24, 8.5) + R(6, i => { const a = i * T / 6; return ring(24 + 8.5 * Math.cos(a), 24 + 8.5 * Math.sin(a), 8.5); })), compass:DISC + l(ring(24, 24, 15.5) + rays(24, 24, 15.5, 18.5, 12)) + p("M24 10.500L27.500 24H20.500Z") + k("M20.500 24H27.500L24 37.500Z"),
  rose:DISC + R(6, i => { const a = i * T / 6; return p(`M24 24Q${at(24, 24, 13, a - .55)} ${at(24, 24, 17, a)}Q${at(24, 24, 13, a + .55)} 24 24Z`); }) + p(ring(24, 24, 3.6)), sun:DISC + p(ring(24, 24, 7.5)) + l(rays(24, 24, 10.5, 16.5, 12)) + k(ring(21.5, 23, 1) + ring(26.5, 23, 1)) + l("M21 26.300Q24 29 27 26.300"),
  gear:DISC + p(gear(24, 24, 15, 9)) + p(ring(24, 24, 4.5)), star:DISC + p(star(24, 25, 16)), owl};
/* the drawer half out of the tube, with the handle at its end */
const PULL = p("M2 13H20V35H2Z") + l("M8 13V35M14 13V35") + p("M20 10H24V38H20Z") + p("M24 19H33V29H24Z") + l("M27 22H33"), GRIP = {rings:p(box(33, 13, 36, 35)) + p(box(37.5, 16, 40.5, 32)) + p(box(42, 19, 45, 29)) + l("M36 24H42"), cross:p("M37 12H42V21H47V27H42V36H37V27H33V21H37Z"), star:p(star(39.5, 24.5, 9.5)) + l("M33 24H34.500")};
const LIE = p(box(11, 12, 37, 28)) + l(R(4, i => `M${n1(16.2 + i * 5.2)} 12V28`)) + p(box(5, 9, 11, 31)) + p(box(37, 9, 43, 31)), STAND = {cradle:LIE + p("M13 28V33H9V40H39V33H35V28L31 31.500H17Z") + l("M9 36.500H39"), none:LIE + l("M3 32.500H45")};
/* so many symbols on one ring: a ring from its end with as many marks */
const SYM = n => p(ring(24, 24, 20.5)) + p(ring(24, 24, 9.5)) + l(rays(24, 24, 9.5, 20.5, n, T / 4 + T / n / 2)) + k(R(n, i => { const a = -T / 4 + i * T / n; return ring(24 + 15 * Math.cos(a), 24 + 15 * Math.sin(a), i ? 1.1 : 2.1); }));
/* one deep gate at the bottom and so many shallow false ones */
const TRAP = n => { const G = [[T / 4, 6], [-.35, 3], [-T / 4 - .5, 3], [T / 2 + .1, 3]].slice(0, n + 1), r = 11, w = .2, P = []; for(let i = 0; i < 180; i++){ const a = i * T / 180, g = G.find(q => Math.abs(Math.atan2(Math.sin(a - q[0]), Math.cos(a - q[0]))) < w); P.push(at(24, 24, r + (g ? g[1] : 0), a)); } return p(ring(24, 24, 20.5)) + p("M" + P.join("L") + "Z") + k(ring(24, 44.5, 1.6)); };
/* what «as the model» means for each look */
const AUTO = {davinci:["round", "flower", "rings"], steam:["gear", "gear", "cross"], pirate:["scallop", "compass", "cross"], castle:["poly", "rose", "cross"], space:["round", "star", "star"], magic:["scallop", "owl", "star"], pharaoh:["poly", "sun", "rings"], forest:["scallop", "rose", "rings"]};
const own = (P, i) => (AUTO[(P || {}).type] || AUTO.davinci)[i], MARK = k("M42 .500l1.500 3.200 3.500.450-2.600 2.450.700 3.500-3.100-1.700-3.100 1.700.700-3.500-2.600-2.450 3.500-.450Z");
const auto = (v, i, P, f) => v === "auto" ? f(own(P, i)) + MARK : f(v);
const icon = (f, v, P) => f === "type" ? TYPE[v] || "" : f === "csym" ? SYM(+v) : f === "ctrap" ? TRAP(+v) : f === "crim" ? auto(v, 0, P, q => RIM[q] ? RIM[q] + IN : "") : f === "cart" ? auto(v, 1, P, q => ART[q] || "") : f === "cgrip" ? auto(v, 2, P, q => GRIP[q] ? PULL + GRIP[q] : "") : f === "cstand" ? STAND[v] || "" : "";
root.KDDockBox = Object.assign(root.KDDockBox || {}, {cryptex:{icon, big:["type"], tap:N("Tap the rings: each tap is the next letter. Make the word and tap the handle", "Napauta renkaita: jokainen napautus on seuraava kirjain. Kokoa sana ja napauta kahvaa", "Нажимай на кольца: каждое нажатие — следующая буква. Собери слово и нажми на ручку", "Натискай на кільця: кожне натискання — наступна літера. Склади слово й натисни на ручку"),
  tabs:[["look", '<path d="M6 7h12v10H6zM3 5h3v14H3zM18 5h3v14h-3zM10 7v10M14 7v10"/>', N("Look", "Tyyli", "Вид", "Вигляд"), ["type"]],
    ["code", '<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/><path d="M9 16h.01M12 16h.01M15 16h.01"/>', N("Word", "Sana", "Слово", "Слово"), ["text", "csym", "ctrap"]],
    ["size", '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>', N("Size", "Koko", "Размер", "Розмір"), ["W"]],
    ["caps", '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.500"/><path d="M12 8.500l1.200 2.300 2.500.400-1.800 1.800.400 2.500-2.300-1.200-2.300 1.200.400-2.500-1.800-1.800 2.500-.400z"/>', N("Caps", "Päädyt", "Крышки", "Кришки"), ["crim", "cart"]],
    ["handle", '<path d="M3 7h9v10H3zM12 10h4v4h-4zM16 6h2v12h-2zM20 8v8"/>', N("Handle", "Kahva", "Ручка", "Ручка"), ["cgrip"]],
    ["stand", '<path d="M6 4h12v9H6zM4 20v-4h2l3-3h6l3 3h2v4z"/>', N("Stand", "Teline", "Подставка", "Підставка"), ["cstand"]]],
  /* without the drum rings and the hubs: the rails, the drawer with its comb and the caps */
  inside:m => Object.assign({}, m, {parts:m.parts.filter(q => !/^(drA|drB|tile|sp|hub|bridge)/.test(q.name))})}});
})(window);
