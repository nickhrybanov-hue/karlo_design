/* Drawings of the rooms (kd-room.js). The FIGURES are professional illustrations turned into parts by tools/art (KDArt, kd-art.js; owner, Dec 22 2026:
   «раз и навсегда… правильные, качественные иллюстрации») — never drawn by hand coordinates here. Here are only plain geometry and the small helpers.
   ROOMFIG.FIG[name]() → {o:[outlines, joined into one], h:[holes], m:[engraving], f:[x0, x1] = the flat foot (its tab goes into a slot)}
   ROOMFIG.PIC[name]() → engraving of a framed picture, centred. mm, y up. */
(function(root){
"use strict";
const PI = Math.PI, S = root.SHIPFIG, A = root.KDArt; if(!S || !A) return;
const P = S.path, B = (a, w) => S.brush(typeof a === "string" ? P(a) : a, w || .5), D = S.dot;
const Q = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], E = (x, y, a) => Array.from({length:24}, (_, i) => [x + a * Math.cos(i * PI / 12), y + a * Math.sin(i * PI / 12)]);
const star = (x, y, r, n, k) => Array.from({length:2 * (n || 5)}, (_, i) => { const a = PI / 2 + i * PI / (n || 5), q = i % 2 ? r * (k || ((n || 5) === 4 ? .32 : .42)) : r; return [x + q * Math.cos(a), y + q * Math.sin(a)]; });
const FIG = {}, PIC = {}; A.names.forEach(n => { const g = () => { const a = A.get(n); return {o:[a.o], h:a.h, m:a.m, f:a.f, art:1}; }; if(n.startsWith("p_")) PIC[n.slice(2)] = () => A.get(n).m; else FIG[n] = g; });
/* an open rail: posts with balls and two bars */
FIG.rail = () => { const xs = [-28, -9.300, 9.300, 28]; return {o:[Q(-31, 0, 62, 4.300), Q(-31, 9.500, 62, 4.300), Q(-31, 18, 62, 4.300), ...xs.map(x => Q(x - 2.300, 0, 4.600, 22)), ...xs.map(x => E(x, 23.500, 3))], m:[...xs.flatMap(x => [{k:"circle", x, y:23.500, r:1.500, lw:.45}, D(x, 11.650, .7), D(x, 2.100, .7)]), ...[0, 1, 2].flatMap(i => [20.150, 11.650].map(y => B([[xs[i] + 3.500, y], [xs[i + 1] - 3.500, y]], .4)))], f:[-29, 29]}; };
root.ROOMFIG = {FIG, PIC, star, B, P};
})(window);
