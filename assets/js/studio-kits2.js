/* Karlo_design — Workshop studio: plywood KITS, part 2 — night lights, dinosaurs, airplanes and Christmas trees, ten of each.
   Built like the fire truck: plates of 3 or 2 mm plywood on tabs and slots, engraving on the faces (marks), moving parts.
   Plywood only — no round rods: a shaft is a strip of one layer (6 mm × t); a part that turns with the shaft has a
   rectangular hole, a plate it turns in has a round hole. Hinges are like the box lid: a square tongue in a round hole.
   Model mm: X along (0 = rear / left), Y up, Z across (+Z = right side / front). Loaded after studio-kits.js;
   STM.build() uses window.STK for the kinds it has. */
(() => {
"use strict";
const STM = window.STM, PC = window.polygonClipping; if(!STM || !PC) return;
const {arc, circle, rect, rrect, star} = STM.geo, PI = Math.PI;
const V = [0, PI / 2, 0], H = [-PI / 2, 0, 0];
const SW = 6;                                         /* shaft strip width */
const holeS = t => Math.hypot(SW, t) / 2 + .3;        /* round hole a shaft strip turns in */
const holeT = t => Math.hypot(5, t) / 2 + .25;        /* round hole a 5 mm hinge tongue turns in */
const RQ = 7.5, RO = 7.8;                             /* 4 mm of wood round a square strip hole (RQ) and round a shaft's round hole (RO) */

/* ---------- polygons ---------- */
const isRing = g => typeof g[0][0] === "number";
const closeR = r => { const a = r[0], b = r[r.length - 1]; return a[0] === b[0] && a[1] === b[1] ? r : r.concat([a]); };
const openR = r => { const a = r[0], b = r[r.length - 1]; return r.length > 1 && a[0] === b[0] && a[1] === b[1] ? r.slice(0, -1) : r; };
const toMP = g => isRing(g) ? [[closeR(g)]] : g;
const ok = g => g && g.length;
/* polygon-clipping can fail on nearly touching edges: retry on coordinates snapped to a fine grid, then one by one */
const snap = (g, q) => toMP(g).map(pl => pl.map(r => { const o = []; r.forEach(([x, y]) => { const p = [Math.round(x / q) * q, Math.round(y / q) * q], l = o[o.length - 1]; if(!l || l[0] !== p[0] || l[1] !== p[1]) o.push(p); }); return o; }).filter(r => r.length > 3));
const safe = (op, gs) => {
  try{ return PC[op](...gs.map(toMP)); }catch(e){}
  for(const q of [.001, .01, .05]){ try{ return PC[op](...gs.map(g => snap(g, q))); }catch(e){} }
  let acc = snap(gs[0], .05); for(let i = 1; i < gs.length; i++){ try{ acc = PC[op](acc, snap(gs[i], .05)); }catch(e){ try{ acc = PC[op](snap(acc, .1), snap(gs[i], .1)); }catch(e2){} } } return acc;
};
const U = (...gs) => { gs = gs.filter(ok); return gs.length ? safe("union", gs) : []; };
const D = (a, ...bs) => { bs = bs.filter(ok); if(!ok(a)) return []; return bs.length ? safe("difference", [a, ...bs]) : toMP(a); };
const I = (a, b) => ok(a) && ok(b) ? safe("intersection", [a, b]) : [];
const area = r => { let s = 0; for(let i = 0; i < r.length; i++){ const [x0, y0] = r[i], [x1, y1] = r[(i + 1) % r.length]; s += x0 * y1 - x1 * y0; } return s / 2; };
const main = mp => { mp = toMP(mp); let best = null, ba = -1; mp.forEach(pl => { const a = Math.abs(area(pl[0])); if(a > ba){ ba = a; best = pl; } }); return best ? {outer:openR(best[0]), holes:best.slice(1).map(openR)} : {outer:[[0, 0], [1, 0], [0, 1]], holes:[]}; };
const outerOf = g => main(g).outer;
const rings = mp => toMP(mp).map(pl => openR(pl[0])).filter(r => Math.abs(area(r)) > .5);
const bb = g => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; toMP(g).forEach(pl => pl[0].forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); })); return {x0:a, y0:b, x1:c, y1:d}; };
const ell = (cx, cy, rx, ry, rot, n) => { rot = rot || 0; n = n || 40; return Array.from({length:n}, (_, i) => { const a = i / n * 2 * PI, x = rx * Math.cos(a), y = ry * Math.sin(a); return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; }); };
function hull(pts){
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  p.forEach(q => { while(lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
  p.slice().reverse().forEach(q => { while(up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const tap = (a, ra, b, rb) => hull([...ell(a[0], a[1], ra, ra, 0, 24), ...ell(b[0], b[1], rb, rb, 0, 24)]);
const shift = (r, dx, dy) => r.map(([x, y]) => [x + dx, y + dy]);
const rotP = (r, cx, cy, a) => r.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
/* a crude outward offset: the shape moved a little in eight directions */
const grow = (g, d) => U(...rings(g).flatMap(r => [r, ...Array.from({length:8}, (_, i) => shift(r, d * Math.cos(i * PI / 4), d * Math.sin(i * PI / 4)))]));
const inPoly = (pt, r) => { let c = false; for(let i = 0, j = r.length - 1; i < r.length; j = i++){ const [xi, yi] = r[i], [xj, yj] = r[j]; if((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
const edgeD = (p, r) => { let m = 1e9; for(let i = 0; i < r.length; i++) m = Math.min(m, segD(p, r[i], r[(i + 1) % r.length])); return m; };
const inside = (p, part, m) => inPoly(p, part.outer) && edgeD(p, part.outer) >= m && part.holes.every(h => !inPoly(p, h) && edgeD(p, h) >= m);
const polyD = (A, B) => Math.min(...A.map(p => edgeD(p, B)), ...B.map(p => edgeD(p, A)));
/* a band d wide inside along the ring r: subtracting it keeps d of wood round what is cut */
const cap = (a, b, d) => { d /= Math.cos(PI / 12); return hull([...ell(a[0], a[1], d, d, 0, 12), ...ell(b[0], b[1], d, d, 0, 12)]); };
const band = (r, d) => U(...r.map((a, i) => cap(a, r[(i + 1) % r.length], d)));
/* a true offset (a round pen d wide drawn round every outline), so even thin bits come out 2d wider */
/* holes closer than d to each other: a tiny one is dropped, bigger ones join through the thin wood between them */
const near2 = (A, B) => { let best = [null, null, 1e9]; [[A, B, 0], [B, A, 1]].forEach(([P, Q, sw]) => P.forEach(p => Q.forEach((a, j) => { const b = Q[(j + 1) % Q.length], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0, q = [a[0] + u * dx, a[1] + u * dy], e = Math.hypot(p[0] - q[0], p[1] - q[1]); if(e < best[2]) best = sw ? [q, p, e] : [p, q, e]; }))); return best; };
function joinNear(holes, within, d){
  holes = holes.slice();
  for(let it = 0; it < 60; it++){
    let hit = null;
    for(let i = 0; i < holes.length && !hit; i++) for(let j = i + 1; j < holes.length && !hit; j++){ const n = near2(holes[i], holes[j]); if(n[2] < d) hit = [i, j, n]; }
    if(!hit) break;
    const [i, j, [p, q]] = hit, ai = Math.abs(area(holes[i])), aj = Math.abs(area(holes[j]));
    if(Math.min(ai, aj) < d * d * 2){ holes.splice(ai < aj ? i : j, 1); continue; }
    const m = rings(I(U(holes[i], holes[j], cap(p, q, d / 2 + .2)), within));
    holes = holes.filter((_, k) => k !== i && k !== j).concat(m);
  }
  return holes;
}
const dilate = (g, d) => U(g, ...toMP(g).flatMap(pl => pl.map(openR).map(r => band(r, d))));
/* keep a hole only where d of wood stays round it: to the edge, to the holes already there and to the ones kept before it */
const spaced = (cand, outer, fixed, d) => { const kept = []; cand.forEach(h => { if(h.every(p => inPoly(p, outer)) && polyD(h, outer) >= d && fixed.concat(kept).every(g => !inPoly(h[0], g) && !inPoly(g[0], h) && polyD(h, g) >= d)) kept.push(h); }); return kept; };
/* scaled drawing helpers: a model is drawn in units (100 = its length) and built in mm */
const Z = s => ({
  s, v:x => x * s, p:a => [a[0] * s, a[1] * s], P:pts => pts.map(([x, y]) => [x * s, y * s]),
  E:(x, y, rx, ry, r) => ell(x * s, y * s, rx * s, ry * s, r),
  T:(a, ra, b, rb) => tap([a[0] * s, a[1] * s], ra * s, [b[0] * s, b[1] * s], rb * s),
  C:(a, b, r) => tap([a[0] * s, a[1] * s], r * s, [b[0] * s, b[1] * s], r * s)
});
function rng(seed){ let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; }
const heart = (cx, cy, r) => { const p = []; for(let i = 0; i < 36; i++){ const a = i / 36 * 2 * PI, x = 16 * Math.pow(Math.sin(a), 3), y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); p.push([cx + x * r / 17, cy + y * r / 17]); } return p; };
const crescent = (cx, cy, r) => outerOf(D(circle(cx, cy, r, 40), circle(cx + r * .45, cy + r * .2, r * .85, 40)));

/* ---------- shafts and the parts on them ---------- */
const stripZ = (name, x, y, z0, z1, t, move) => ({name, outer:rect(x - SW / 2, -z1, SW, z1 - z0), holes:[], t, pos:[0, y - t / 2, 0], rot:H, mat:"wood2", move});
const stripX = (name, x0, x1, y, z, t, move) => ({name, outer:rect(x0, -z - SW / 2, x1 - x0, SW), holes:[], t, pos:[0, y - t / 2, 0], rot:H, mat:"wood2", move});
const stripY = (name, x, z, y0, y1, t, move) => ({name, outer:rect(-z - SW / 2, y0, SW, y1 - y0), holes:[], t, pos:[x - t / 2, 0, 0], rot:V, mat:"wood2", move});
const sqZ = (x, y, t) => rect(x - SW / 2, y - t / 2, SW, t);           /* in an XY plate, for a z strip */
const sqX = (z, y, t) => rect(-z - SW / 2, y - t / 2, SW, t);          /* in a YZ plate, for an x strip */
const sqY = (x, z, t) => rect(x - t / 2, -z - SW / 2, t, SW);          /* in an XZ plate, for a y strip */
const rimMarks = (cx, cy, r, n) => { const m = [{k:"circle", x:cx, y:cy, r:r * .78, lw:.5}]; for(let j = 0; j < (n || 12); j++){ const q = j * 2 * PI / (n || 12); m.push({k:"line", pts:[[cx + Math.cos(q) * r * .8, cy + Math.sin(q) * r * .8], [cx + Math.cos(q) * r * .95, cy + Math.sin(q) * r * .95]], lw:.6}); } return m; };
function wheelPair(parts, moves, key, x, r, zIn, t){
  /* two wheels outside zIn on a z strip: (x, r) is the axle, the wheels touch the ground */
  const z1 = zIn + t + .6;
  [[z1, "r"], [-z1 - t, "l"]].forEach(([zp, sd]) => parts.push({name:"WH" + key + sd, outer:circle(0, 0, r, 40), holes:[sqZ(0, 0, t)], t, pos:[x, r, zp], mat:"wheel",
    marks:[...rimMarks(0, 0, r, 16), {k:"circle", x:0, y:0, r:r * .35, lw:.5}], move:key}));
  parts.push(stripZ("AX" + key, x, r, -z1 - t - 1.5, z1 + t + 1.5, t, key));
  moves[key] = {origin:[x, r, 0], axis:"z", spin:true};
}
/* a plate hung under (or standing on) a horizontal mount plate, held by tabs through it; zp = its z (it fills zp .. zp + t) */
function hang(mount, name, shape, tabs, zp, t, extra){
  /* the part stops under the mount plate: only its tabs go up through the plate's slots */
  const my = mount.y, out = outerOf(U(I(shape, rect(-1e4, -1e4, 2e4, my + 1e4)), ...tabs.map(([a, b]) => rect(a, my - 1, b - a, t + 1))));
  tabs.forEach(([a, b]) => mount.part.holes.push(rect(a - .1, -zp - t - .1, b - a + .2, t + .2)));
  return Object.assign({name, outer:out, holes:[], t, pos:[0, 0, zp], mat:"wood"}, extra || {});
}
const word = (o, w) => (w[o.lang] || w.en);
const textSize = (txt, w, max) => Math.min(max, w * 1.6 / Math.max(3, (txt || "").length));

/* ================================ DINOSAURS ================================ */
/* the body is one plate (union of round shapes, in units of L/100); legs hang on both sides on shaft strips;
   jaw and tail sit in the body's plane and turn on a strip between two cheek plates fixed to the body */
const leg = (z, h, k, a, toe, r) => [z.T(h, r[0], k, r[1]), z.T(k, r[1], a, r[2]), z.T(a, r[2], toe, r[2] * .8)];
const DINO = {
  rex:{
    body:z => [z.E(48, 46, 21, 13, -.15), z.C([62, 50], [72, 58], 8), z.E(80, 63, 10, 8, .1), z.T([80, 64], 7.5, [95, 62], 5), z.C([64, 41], [70, 35], 2.2), z.C([70, 35], [73, 36.5], 1.5)],
    eye:[85, 66, 1.7], nose:[94, 64],
    jaw:{p:[77, 57], f:[78, 66], shape:z => [z.T([77, 57], 4.5, [94, 55.5], 3)], teeth:true},
    tail:{p:[30, 49], f:[38, 56], shape:z => [z.T([30, 49], 9, [2, 58], 1.4)]},
    legs:[{key:"legB", h:[48, 40], k:[54, 25], a:[45, 4], toe:[57, 3.2], r:[9.5, 5, 4], open:-.35}],
    ribs:[59], pat:"stripes", tc:[47, 46]
  },
  tricera:{
    body:z => [z.E(48, 36, 24, 14), z.E(73, 45, 8, 14, -.45), z.E(80, 36, 10, 8), z.T([82, 37], 6, [94, 32], 2.5), z.T([80, 42], 2.2, [97, 51], .7), z.T([90, 38], 1.8, [96, 44], .6)],
    eye:[83, 40, 1.5], nose:[92, 35],
    jaw:{p:[81, 31], f:[74, 38], shape:z => [z.T([81, 31], 3.8, [93, 28], 2)]},
    tail:{p:[27, 38], f:[34, 44], shape:z => [z.T([27, 38], 7, [5, 31], 1.4)]},
    legs:[{key:"legB", h:[40, 30], k:[42, 16], a:[39, 4], toe:[45, 3.2], r:[8, 6, 4], open:-.3}, {key:"legF", h:[64, 28], k:[65, 15], a:[64, 4], toe:[69, 3.2], r:[6.5, 5, 4], open:.3}],
    ribs:[52], pat:"frill", tc:[49, 37]
  },
  stego:{
    body:z => { const ps = [z.E(48, 38, 24, 14), z.C([68, 36], [79, 29], 5), z.E(82, 28, 6.5, 4.5)];
      [[30, 47, 7], [38, 52, 9], [46, 54, 10], [54, 53, 9], [62, 48, 7]].forEach(([x, y, h]) => ps.push(z.P([[x - 4.5, y - 6], [x, y + h - 2], [x + 4.5, y - 6]]))); return ps; },
    eye:[83, 29.5, 1.2], nose:[87, 28],
    tail:{p:[27, 36], f:[35, 42], shape:z => [z.T([27, 36], 7.5, [4, 30], 1.6), z.P([[13, 31], [7, 41], [10, 31]]), z.P([[9, 30], [2, 38], [6, 29.5]]), z.P([[13, 31.5], [10, 22], [9, 31]])]},
    legs:[{key:"legB", h:[39, 30], k:[41, 17], a:[37, 4], toe:[43, 3.2], r:[8, 6, 4], open:-.3}, {key:"legF", h:[63, 28], k:[64, 15], a:[63, 4], toe:[68, 3.2], r:[6, 5, 4], open:.3}],
    ribs:[50], pat:"plates", tc:[49, 38]
  },
  brachio:{
    body:z => [z.E(46, 41, 20, 13), z.T([58, 47], 7, [73, 86], 4), z.E(78, 89, 7, 4.5, .2)],
    eye:[79, 91, 1.2], nose:[84, 91],
    tail:{p:[28, 41], f:[36, 48], shape:z => [z.T([28, 41], 7, [3, 30], 1.4)]},
    legs:[{key:"legB", h:[39, 33.5], k:[38, 18], a:[36, 4], toe:[41, 3.2], r:[7.5, 5.5, 4], open:-.3}, {key:"legF", h:[58, 37], k:[59, 19], a:[58, 4], toe:[63, 3.2], r:[7, 5, 4], open:.3}],
    ribs:[47], pat:"spots", tc:[46, 41]
  },
  raptor:{
    body:z => [z.E(50, 44, 16, 8.5, -.25), z.C([62, 47], [71, 55], 4.5), z.T([71, 58], 5.5, [86, 56.5], 3), z.C([60, 41], [66, 35], 1.6), z.C([66, 35], [69, 36], 1.2)],
    eye:[76, 60, 1.3], nose:[85, 58],
    jaw:{p:[72, 54], f:[70, 60], shape:z => [z.T([72, 54], 3.4, [85, 53], 1.8)], teeth:true},
    tail:{p:[36, 48], f:[43, 52], shape:z => [z.T([36, 48], 6, [2, 56], 1.2)]},
    legs:[{key:"legB", h:[50, 40], k:[56, 25], a:[47, 9], toe:[58, 3], r:[6.5, 4, 3], open:-.35}],
    ribs:[], pat:"feathers", tc:[50, 44]
  },
  ptero:{
    body:z => [z.E(50, 44, 13, 8), z.C([58, 48], [64, 56], 3.8), z.T([64, 58], 4.8, [91, 56], 1.4), z.T([63, 61], 3, [48, 70], 1.2)],
    eye:[67, 60, 1.2], nose:[86, 57],
    jaw:{p:[66, 54.5], f:[65, 62], shape:z => [z.T([66, 54.5], 2.6, [87, 53.5], 1.1)]},
    wings:{x0:44, x1:56, y:46, span:66},
    legs:[{key:"legB", h:[46, 39], k:[49, 24], a:[45, 4], toe:[50, 3], r:[5, 3.5, 3], open:-.3}],
    ribs:[], pat:"wing", tc:[50, 43]
  },
  ankylo:{
    body:z => { const ps = [z.E(48, 30, 25, 12), z.E(77, 27, 7.5, 5.5), z.T([80, 26], 5, [86, 24], 3)];
      [26, 33, 40, 47, 54, 61, 68].forEach((x, i) => ps.push(z.E(x, 30 + 12 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 48) / 25, 2))) - .5, 3.2, 2.6)));
      [32, 44, 56].forEach(x => ps.push(z.P([[x - 3, 21], [x, 15.5], [x + 3, 21]]))); return ps; },
    eye:[79, 29, 1.2], nose:[85, 25],
    tail:{p:[25, 30], f:[33, 34], shape:z => [z.T([25, 30], 6, [7, 25], 2.4), z.E(6, 25, 5.5, 4.2)]},
    legs:[{key:"legB", h:[36, 23], k:[37, 12], a:[36, 3.6], toe:[40, 3], r:[6, 5, 3.6], open:-.3}, {key:"legF", h:[63, 23], k:[64, 12], a:[63, 3.6], toe:[67, 3], r:[5.5, 4.5, 3.6], open:.3}],
    ribs:[50], pat:"armor", tc:[49, 31]
  },
  spino:{
    body:z => [z.E(48, 42, 19, 11, -.1), z.P([[33, 46], [36, 64], [42, 74], [50, 77], [58, 72], [63, 60], [65, 48]]), z.C([62, 47], [70, 53], 6), z.T([70, 55], 6, [94, 53], 2.8)],
    eye:[75, 58, 1.4], nose:[92, 55],
    jaw:{p:[72, 50], f:[68, 57], shape:z => [z.T([72, 50], 3.6, [92, 49.5], 2)], teeth:true},
    tail:{p:[31, 44], f:[39, 50], shape:z => [z.T([31, 44], 7.5, [2, 40], 1.4), z.P([[24, 44], [16, 52], [8, 47], [6, 41]])]},
    legs:[{key:"legB", h:[47, 36], k:[52, 22], a:[44, 4], toe:[55, 3.2], r:[8.5, 5, 4], open:-.35}],
    ribs:[], pat:"sail", tc:[47, 42]
  },
  parasaur:{
    body:z => [z.E(47, 40, 20, 12, -.1), z.C([61, 46], [71, 58], 6), z.T([71, 61], 6, [86, 57], 3.8), z.T([70, 63], 3, [52, 77], 2.2)],
    eye:[75, 63, 1.3], nose:[85, 59],
    jaw:{p:[74, 56], f:[70, 62], shape:z => [z.T([74, 56], 3, [86, 54], 2.2)]},
    tail:{p:[29, 42], f:[37, 48], shape:z => [z.T([29, 42], 8, [3, 47], 1.4)]},
    legs:[{key:"legB", h:[44, 34], k:[50, 20], a:[43, 4], toe:[53, 3.2], r:[8.5, 5.5, 4], open:-.35}, {key:"legF", h:[62, 35], k:[63, 18], a:[62, 3.4], toe:[66, 3], r:[4.2, 3.6, 3.2], open:.3}],
    ribs:[54], pat:"scales", tc:[46, 40]
  },
  diplo:{
    body:z => [z.E(46, 35, 17, 10), z.T([58, 39], 6, [80, 60], 3.2), z.E(83, 61.5, 5, 3.4, .1)],
    eye:[84, 62.5, 1], nose:[87, 62],
    tail:{p:[29, 36], f:[37, 42], shape:z => [z.T([29, 36], 6, [0, 33], .9)]},
    legs:[{key:"legB", h:[40, 30], k:[38, 16], a:[37, 4], toe:[41, 3.2], r:[6, 5, 4], open:-.3}, {key:"legF", h:[56, 30], k:[57, 16], a:[56, 4], toe:[60, 3.2], r:[5.5, 4.5, 4], open:.3}],
    ribs:[47], pat:"diamonds", tc:[46, 35]
  }
};
const DALIAS = {trike:"tricera"};
function patternMarks(kind, part, t, s, avoid){
  const m = [], b = bb(part.outer), g = Math.max(5, 7 * s / 2.2), r = rng(kind.length * 977 + 13);
  const okp = p => inside(p, part, 3) && avoid.every(([x, y, rr]) => Math.hypot(p[0] - x, p[1] - y) > rr);
  for(let y = b.y0 + g / 2; y < b.y1; y += g * .86) for(let x = b.x0 + g / 2 + ((Math.round((y - b.y0) / g) % 2) ? g / 2 : 0); x < b.x1; x += g){
    const p = [x + (r() - .5) * g * .25, y + (r() - .5) * g * .25]; if(!okp(p)) continue;
    const q = g * .3;
    if(kind === "scales" || kind === "frill") m.push({k:"line", pts:arc(p[0], p[1], q, PI * 1.1, PI * 1.9, 6), lw:.5});
    else if(kind === "spots"){ if(r() < .45) m.push({k:"circle", x:p[0], y:p[1], r:q * (.5 + r() * .6), fill:true}); }
    else if(kind === "diamonds") m.push({k:"poly", pts:[[p[0] - q, p[1]], [p[0], p[1] + q * .8], [p[0] + q, p[1]], [p[0], p[1] - q * .8]], lw:.5});
    else if(kind === "armor") m.push({k:"poly", pts:Array.from({length:6}, (_, i) => [p[0] + Math.cos(i * PI / 3) * q * 1.2, p[1] + Math.sin(i * PI / 3) * q * 1.2]), lw:.6});
    else if(kind === "feathers") m.push({k:"line", pts:[[p[0] + q, p[1] + q * .2], [p[0] - q, p[1]], [p[0] + q, p[1] - q * .2]], lw:.5});
    else if(kind === "stripes"){ if(Math.round((x - b.x0) / g) % 2 === 0) m.push({k:"line", pts:[[p[0] - q * .3, p[1] + q * 1.2], [p[0] + q * .3, p[1] - q * 1.2]], lw:.9}); }
    else if(kind === "plates" || kind === "sail" || kind === "wing") m.push({k:"circle", x:p[0], y:p[1], r:q * .35, lw:.5});
  }
  return m;
}
function kitDino(o){
  const t = +o.ply || 3, L = +o.L || 200, s = L / 100, z = Z(s), sp = DINO[DALIAS[o.type] || o.type] || DINO.rex;
  const parts = [], moves = {}, bodyHoles = [], avoid = [], legsAt = [];
  const zs = t / 2 + .5, zEnd = zs + t + 1.8;      /* side plates: right z ∈ [zs, zs+t], left [−zs−t, −zs] */
  let body = U(...sp.body(z));
  /* legs on both sides, turning together with their strip in a round hole of the body */
  (sp.legs || []).forEach((lg, i) => {
    const [hx, hy] = z.p(lg.h);
    const shape = outerOf(U(...leg(z, lg.h, lg.k, lg.a, lg.toe, lg.r), circle(hx, hy, Math.max(RQ, lg.r[0] * s), 28)));
    const marks = [{k:"circle", x:hx, y:hy, r:Math.max(5, lg.r[0] * s * .7), lw:.5}];
    const [ax, ay] = z.p(lg.a), [tx, ty] = z.p(lg.toe), cl = Math.max(1.2, lg.r[2] * s * .35);
    [-1, 0, 1].forEach(j => marks.push({k:"line", pts:[[tx + (j + 1.5) * cl * .9, ty - lg.r[2] * s * .55], [tx + (j + 1.5) * cl * .9 + cl, ty - lg.r[2] * s * .55 + cl * .2]], lw:.6}));
    parts.push({name:"LG" + i + "r", outer:shape, holes:[sqZ(hx, hy, t)], t, pos:[0, 0, zs], mat:"wood", marks, move:lg.key});
    parts.push({name:"LG" + i + "l", outer:shape, holes:[sqZ(hx, hy, t)], t, pos:[0, 0, -zs - t], mat:"wood", move:lg.key});
    parts.push(stripZ("SL" + i, hx, hy, -zEnd, zEnd, t, lg.key));
    parts[parts.length - 1].axle = parts[parts.length - 3].axle = "hip" + i;   /* the right leg goes up to its step on the table: the body would be in the way later */
    body = U(body, circle(hx, hy, RO, 24)); bodyHoles.push(circle(hx, hy, holeS(t), 20)); avoid.push([hx, hy, Math.max(RQ, lg.r[0] * s) + 2]);
    moves[lg.key] = {origin:[hx, hy, 0], axis:"z", open:lg.open}; legsAt.push([hx, hy, Math.max(RQ, lg.r[0] * s)]);
  });
  /* jaw and tail: a piece in the body's plane on a strip between two cheeks; the cheeks hang on a fixed strip in the body */
  const joint = (key, J, open, cut, mat) => {
    const P = z.p(J.p); let F = z.p(J.f); const d = Math.hypot(F[0] - P[0], F[1] - P[1]), need = 17;
    if(d < need) F = [P[0] + (F[0] - P[0]) / d * need, P[1] + (F[1] - P[1]) / d * need];
    const rp = RO;
    const piece = U(...J.shape(z), circle(P[0], P[1], rp, 28)), po = outerOf(piece);
    /* the fixed strip goes where 4 mm of body stays round it, clear of the turning piece */
    for(let k = 0; k < 40 && (inPoly(F, po) || edgeD(F, po) < RQ + 1.2); k++){ const e = Math.hypot(F[0] - P[0], F[1] - P[1]); F = [P[0] + (F[0] - P[0]) / e * (e + 1), P[1] + (F[1] - P[1]) / e * (e + 1)]; }
    /* the cheeks stand beside the body like the legs: they keep clear of every leg's hip disc (a leg turns there) */
    const legC = legsAt.slice(), segD = (A, B, q) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((q[0] - A[0]) * dx + (q[1] - A[1]) * dy) / l)); return Math.hypot(q[0] - A[0] - k * dx, q[1] - A[1] - k * dy); };
    const clear = Fq => legC.every(([x, y, r]) => segD(P, Fq, [x, y]) >= rp + r + .8);
    if(!clear(F)){ const bo = outerOf(body), a0 = Math.atan2(F[1] - P[1], F[0] - P[0]), d0 = Math.hypot(F[0] - P[0], F[1] - P[1]); let best = null;
      for(let da = 0; da <= PI && !best; da += PI / 36) for(const a of da ? [a0 + da, a0 - da] : [a0]) for(let e = Math.max(need, d0); e <= d0 + 14 && !best; e += 1){
        const q = [P[0] + Math.cos(a) * e, P[1] + Math.sin(a) * e];
        if(clear(q) && inPoly(q, bo) && edgeD(q, bo) >= RQ - rp + 4 && !inPoly(q, po) && edgeD(q, po) >= RQ + 1.2) best = q; }
      if(best) F = best; }
    /* still touching (the pivot itself is next to a hip): the cheeks stand outside the legs instead */
    const zc = clear(F) ? zs : zs + t + .6, zE = zc + t + 1.8;
    body = D(body, grow(piece, .9));
    if(cut) body = D(body, cut(P));
    body = U(body, circle(F[0], F[1], rp, 24));
    body = D(body, grow(piece, .9));
    const pc = outerOf(piece), marks = [];
    if(J.teeth){ const b = bb(pc), n = Math.max(3, Math.round((b.x1 - P[0] - rp) / 4.5)); for(let i = 0; i < n; i++){ const x = P[0] + rp + i * 4.5 + 1; const top = b.y1 - .2; if(x < b.x1 - 3) marks.push({k:"poly", pts:[[x, top - .3], [x + 1.6, top - 2.6], [x + 3.2, top - .3]], lw:.5}); } }
    parts.push({name:key.toUpperCase(), outer:pc, holes:[sqZ(P[0], P[1], t)], t, pos:[0, 0, -t / 2], mat:mat || "wood", marks, move:key});
    const ch = outerOf(tap(F, rp, P, rp));
    [[zc, "r"], [-zc - t, "l"]].forEach(([zp, sd]) => parts.push({name:"CH" + key + sd, outer:ch, holes:[sqZ(F[0], F[1], t), circle(P[0], P[1], holeS(t), 20)], t, pos:[0, 0, zp], mat:"wood2"}));
    parts.push(stripZ("SF" + key, F[0], F[1], -zE, zE, t));
    parts.push(stripZ("SP" + key, P[0], P[1], -zE, zE, t, key));
    bodyHoles.push(sqZ(F[0], F[1], t)); avoid.push([F[0], F[1], rp + 2], [P[0], P[1], rp + 3]);
    moves[key] = {origin:[P[0], P[1], 0], axis:"z", open};
  };
  if(sp.jaw) joint("jaw", sp.jaw, -.32);
  if(sp.tail) joint("tail", sp.tail, -.28, P => rect(P[0] - 400, -400, 400, 900), "wood");
  /* ribs across the body: an oval plate with a slot from the top, the body has one from the bottom */
  const ribs = [];
  (sp.ribs || []).forEach((rx, i) => {
    const x = rx * s, sl = bb(main(I(body, rect(x, -1e3, t, 2e3))).outer);   /* the trunk only: a crest over it (parasaurolophus) is not part of the rib */ if(sl.y1 - sl.y0 < 12) return;
    const yc = (sl.y0 + sl.y1) / 2, ry = (sl.y1 - sl.y0) * .42, rz = Math.max(9, (sl.y1 - sl.y0) * .5);
    ribs.push({name:"RB" + i, outer:outerOf(D(ell(0, yc, rz, ry, 0, 36), rect(-t / 2 - .05, yc, t + .1, ry + 3))), holes:[], t, pos:[x, 0, 0], rot:V, mat:"wood2",
      marks:[{k:"line", pts:arc(0, yc, rz * .72, PI * 1.15, PI * 1.85, 10), lw:.5}]});
    body = D(body, rect(x - .05, sl.y0 - 5, t + .1, yc - sl.y0 + 5)); avoid.push([x + t / 2, yc, 6]);
  });
  /* pterosaur wings: they flap on tongues in round holes of two shoulder plates set across the body */
  if(sp.wings){
    const W = sp.wings, x0 = W.x0 * s, x1 = W.x1 * s, wy = W.y * s, zr = zs + t + 1, span = W.span * s, ext = .8 + t + 1.2, cy = wy + t / 2;
    const half = [[x0, zr], [x1, zr], [x1 + span * .12, zr + span * .45], [x1 + span * .18, zr + span], [x1 - span * .06, zr + span * .86], [x0 + (x1 - x0) * .2, zr + span * .5], [x0 - span * .04, zr + span * .25]];
    /* the wing root keeps out of the shoulder plates (only its tongue goes through them), whatever its flap */
    const hwS = zr + 2.5 + holeT(t) + 4.4;
    const wing = outerOf(U(D(half, rect(x1 + .3, zr + 4.6, 60, hwS - zr - 4.6 + 1), rect(x0 - .3 - 60, zr + 4.6, 60, hwS - zr - 4.6 + 1)), rect(x0 - ext, zr, x1 - x0 + 2 * ext, 5)));
    const fing = [{k:"line", pts:[[x1, zr + 2], [x1 + span * .12, zr + span * .45], [x1 + span * .17, zr + span * .97]], lw:.7}, {k:"line", pts:[[x0 + (x1 - x0) * .5, zr + 4], [x1 - span * .02, zr + span * .7]], lw:.5}];
    ["R", "L"].forEach((sd, j) => {
      const sg = j ? -1 : 1;
      /* local b = −z: the right wing is drawn with b = −z, the left with b = +z */
      parts.push({name:"WI" + sd, outer:wing.map(([x, q]) => [x, -sg * q]), holes:[], t, pos:[0, wy, 0], rot:H, mat:"wood2", marks:fing.map(k => Object.assign({}, k, {pts:k.pts.map(([x, q]) => [x, -sg * q])})), move:"wing" + sd});
      moves["wing" + sd] = {origin:[0, cy, sg * (zr + 2.5)], axis:"x", open:-sg * .45};
    });
    /* shoulders: YZ plates front and back of the wing roots, crossing the body */
    [[x1 + .8, "f"], [x0 - .8 - t, "b"]].forEach(([xs, sd]) => {
      const sl = bb(I(body, rect(xs, -1e3, t, 2e3))), hw = hwS;
      /* the shoulder stops above the hip discs of the legs it would cross; it is half-lapped with the body (slot from below,
         the body's from above) or, too short for that, stands in the body's slot */
      let y0 = sl.y0 + 2; legsAt.forEach(([x, y, r]) => { const dx = Math.max(0, xs - x, x - xs - t); if(dx < r + .8) y0 = Math.max(y0, y + Math.sqrt(Math.max(0, (r + .8) ** 2 - dx * dx)) + .6); });
      let ym = Math.min(cy - 5, (sl.y0 + sl.y1) / 2); const lap = ym - 6 >= y0;
      /* too little wood under the round holes of the tongues: the ends of the plate, outside the legs, reach further down */
      const yEar = cy - holeT(t) - 2.4, ears = !lap && y0 > yEar + .4; if(ears) y0 -= .8;
      if(!lap) ym = y0;
      const yb = lap ? Math.min(y0, ym - 6) : y0, ze = zs + t + .4;
      const sh = outerOf(lap ? D(rrect(-hw, yb, 2 * hw, cy + 7 - yb, 4), rect(-t / 2 - .05, yb - 1, t + .1, ym - yb + 1)) : ears ? U(rrect(-hw, yb, 2 * hw, cy + 7 - yb, 4), rrect(ze, yEar, hw - ze, cy + 7 - yEar, 2), rrect(-hw, yEar, hw - ze, cy + 7 - yEar, 2)) : rrect(-hw, yb, 2 * hw, cy + 7 - yb, 4));
      parts.push({name:"SH" + sd, outer:sh, holes:[circle(-(zr + 2.5), cy, holeT(t), 18), circle(zr + 2.5, cy, holeT(t), 18)], t, pos:[xs, 0, 0], rot:V, mat:"wood"});
      body = D(body, rect(xs - .05, ym, t + .1, 400));
    });
  }
  const bm = main(body), bodyPart = {name:"BD", outer:bm.outer, holes:bodyHoles, t, pos:[0, 0, -t / 2], mat:"wood", marks:[]};
  /* engraving: eye, nostril, mouth, the pattern of the kind, the name */
  const [ex, ey] = z.p(sp.eye), er = Math.max(2.2, sp.eye[2] * s);
  avoid.push([ex, ey, er + 3]);
  const tc = z.p(sp.tc), txt = o.text || "", ts = txt ? Math.min(textSize(txt, L * .3, 9), 9) : 0;
  if(txt) avoid.push([tc[0], tc[1], Math.max(ts * txt.length * .32, 6)]);
  bodyPart.marks.push({k:"circle", x:ex, y:ey, r:er, lw:.7}, {k:"circle", x:ex + er * .2, y:ey, r:er * .45, fill:true}, {k:"line", pts:arc(ex, ey, er * 1.6, PI * .2, PI * .8, 6), lw:.5});
  if(sp.nose){ const [nx, ny] = z.p(sp.nose); bodyPart.marks.push({k:"circle", x:nx, y:ny, r:Math.max(.7, .5 * s), fill:true}); }
  bodyPart.marks.push(...patternMarks(sp.pat, bodyPart, t, s, avoid));
  if(txt) bodyPart.engrave = {text:txt, x:tc[0], y:tc[1], size:ts};
  parts.unshift(bodyPart); parts.push(...ribs);
  const box = bb(bm.outer), wz = sp.wings ? 2 * (zs + t + 1 + sp.wings.span * s) : 2 * Math.max(zEnd, ...ribs.map(r => bb(r.outer).x1));
  STM.mech.seat({parts}, parts.filter(p => /^S[LP](\d|jaw|tail)$/.test(p.name)).map(p => p.name));
  return {parts, extras:[], moves, light:null, size:{w:box.x1 - box.x0, h:box.y1, d:wz}, cam:{}};
}

/* ================================ AIRPLANES ================================ */
/* X from the tail (0) to the nose, Y up from the ground. The fuselage is one plate; wings and stabilisers go through slots;
   the elevator is one piece turning on a 5 mm neck in a round hole (it slides in through a slot from the tail);
   a propeller turns on a strip in a nose plate; wheels turn on strips through their legs */
const half = pts => pts;    /* wing halves are drawn (x, z ≥ 0) from the root's trailing edge out and back to the root's leading edge */
const PLANE = {
  bi:{
    fus:z => [z.P([[4, 22], [22, 17], [52, 14], [76, 14], [90, 18], [90, 34], [80, 36], [64, 36], [62, 40], [54, 40], [50, 36], [22, 32], [4, 30]]), z.P([[2, 24], [2, 44], [9, 47], [16, 30]]), z.P([[8, 24], [9, 3], [13, 3], [17, 22]])],
    prop:{x:90, y:26, R:21, n:2},
    wings:[{y:16, thru:true, half:z => z.P([[58, 0], [58, 40], [61, 44], [73, 44], [76, 40], [76, 0]])}, {y:47, half:z => z.P([[60, 0], [60, 42], [63, 46], [77, 46], [80, 42], [80, 0]])}],
    struts:[{x0:64, x1:72, z:8}, {x0:64, x1:72, z:34}],
    stab:{px:8, py:27, x0:1, x1:16, span:17},
    gear:{type:"legs", mount:0, x:72, zg:14, r:8},
    look:"bi", tx:[36, 25]
  },
  mono:{
    fus:z => [z.P([[4, 26], [30, 20], [60, 16], [84, 18], [92, 22], [92, 36], [84, 38], [72, 40], [66, 48], [52, 48], [46, 40], [20, 36], [4, 34]]), z.P([[2, 28], [3, 49], [9, 52], [18, 36]]), z.P([[8, 28], [9, 3], [13, 3], [17, 26]])],
    prop:{x:92, y:29, R:22, n:2},
    wings:[{y:18, thru:true, half:z => z.P([[56, 0], [60, 42], [63, 46], [71, 46], [74, 42], [78, 0]])}],
    stab:{px:8, py:31, x0:1, x1:17, span:18},
    gear:{type:"legs", mount:0, x:72, zg:14, r:8},
    look:"mono", tx:[34, 28]
  },
  jet:{
    fus:z => [z.T([12, 30], 6, [84, 28], 9), z.T([84, 28], 9, [98, 25], 2.5), z.P([[5, 33], [9, 62], [19, 62], [24, 34]]), z.P([[83, 22], [83, 5], [88, 5], [88, 22]])],
    pods:z => [z.T([22, 39], 5, [42, 38], 5)],
    wings:[{y:20, thru:true, half:z => z.P([[44, 0], [44, 10], [46, 42], [52, 44], [56, 42], [72, 0]])}],
    stab:{px:13, py:60, x0:4, x1:22, span:16},
    gear:{type:"legs", mount:0, x:56, zg:10, r:6.5}, nose:{x:85.5, r:5},
    look:"jet", tx:[52, 33]
  },
  liner:{
    fus:z => [z.T([10, 34], 5, [86, 30], 11), z.T([86, 30], 11, [99, 26], 4), z.P([[3, 36], [7, 66], [17, 66], [28, 40]])],
    wings:[{y:21, thru:true, half:z => z.P([[40, 0], [40, 12], [42, 46], [46, 48], [50, 46], [72, 0]])}],
    engines:{x0:50, x1:66, z:19, y:15, r:5, tab:[52, 57]},
    stab:{px:9, py:36, x0:1, x1:19, span:20},
    gear:{type:"legs", mount:0, x:58, zg:8, r:6.5}, nose:{x:89, r:5},
    look:"liner", tx:[30, 31]
  },
  sea:{
    fus:z => [z.P([[4, 40], [30, 34], [60, 32], [86, 34], [92, 38], [92, 54], [80, 60], [50, 60], [20, 52], [4, 48]]), z.P([[2, 42], [3, 66], [10, 68], [18, 52]])],
    prop:{x:92, y:46, R:22, n:3},
    wings:[{y:56, thru:true, half:z => z.P([[52, 0], [52, 46], [55, 50], [71, 50], [74, 46], [74, 0]])}],
    stub:{y:34, x0:54, x1:80, w:22},
    floats:{z:16, x0:38, x1:92, y:4, r:4.5, tabs:[[56, 60], [74, 78]]},
    stab:{px:8, py:46, x0:1, x1:16, span:18},
    look:"sea", tx:[34, 44]
  },
  glider:{
    fus:z => [z.T([8, 25], 2.5, [70, 22], 6), z.T([70, 22], 7, [95, 18], 3.5), z.E(78, 26, 12, 5, -.1), z.P([[2, 25], [6, 46], [14, 46], [16, 26]]), z.P([[64, 18], [64, 5], [70, 5], [70, 18]])],
    wings:[{y:26, thru:true, half:z => z.P([[57, 0], [58, 54], [60, 60], [64, 60], [66, 54], [70, 0]])}],
    stab:{px:9, py:44, x0:3, x1:16, span:14},
    gear:{type:"center", x:67, r:5},
    look:"glider", tx:[40, 23]
  },
  heli:{
    fus:z => [z.E(66, 28, 21, 15), z.T([50, 32], 6, [8, 38], 2.6), z.P([[2, 36], [3, 54], [10, 56], [14, 38]])],
    heli:{mx:62, yr:40, ytop:50, R:44, tail:[7, 47], tr:9},
    stub:{y:15, x0:54, x1:78, w:16},
    skids:{z:13, x0:42, x1:88, tabs:[[56, 60], [72, 76]]},
    look:"heli", tx:[66, 24]
  },
  freighter:{
    fus:z => [z.P([[3, 40], [20, 32], [40, 17], [84, 16], [94, 22], [97, 30], [92, 40], [80, 46], [36, 48], [8, 48]]), z.P([[2, 42], [5, 70], [15, 70], [22, 46]])],
    wings:[{y:45, thru:true, half:z => z.P([[50, 0], [50, 47], [52, 50], [68, 50], [70, 47], [70, 0]])}],
    wprops:{x:70, z:[17, 35], R:8},
    stub:{y:18, x0:52, x1:72, w:18},
    gear:{type:"legs", mount:"stub", x:62, zg:9, r:6.5},
    stab:{px:8, py:44, x0:1, x1:18, span:19},
    look:"freighter", tx:[50, 34]
  },
  fighter:{
    fus:z => [z.T([8, 30], 5, [80, 28], 7), z.T([80, 28], 7, [99, 26], 1.5), z.E(72, 34, 10, 4.5), z.P([[4, 32], [8, 58], [16, 58], [30, 34]]), z.P([[84, 23], [84, 5], [89, 5], [89, 23]])],
    wings:[{y:24, thru:true, half:z => z.P([[20, 0], [20, 30], [24, 38], [30, 38], [64, 0]])}],
    missiles:{z:30, x0:22, x1:40, y:19, r:2.5, tab:[25, 30]},
    stab:{px:8, py:28, x0:1, x1:17, span:20},
    gear:{type:"legs", mount:0, x:40, zg:12, r:6.5}, nose:{x:86.5, r:5},
    look:"fighter", tx:[44, 29]
  },
  stunt:{
    fus:z => [z.P([[4, 28], [28, 22], [66, 20], [88, 24], [92, 26], [92, 38], [84, 40], [70, 42], [64, 48], [52, 48], [46, 42], [22, 38], [4, 36]]), z.P([[2, 30], [2, 58], [10, 60], [18, 40]]), z.P([[8, 30], [9, 3], [13, 3], [17, 28]])],
    prop:{x:92, y:32, R:23, n:3},
    wings:[{y:27, thru:true, half:z => z.P([[56, 0], [56, 40], [60, 44], [74, 44], [78, 40], [78, 0]])}],
    stab:{px:8, py:33, x0:1, x1:17, span:22},
    gear:{type:"legs", mount:0, x:72, zg:13, r:8},
    look:"stunt", tx:[34, 31]
  }
};
function kitPlane(o){
  const t = +o.ply || 3, L = +o.L || 200, s = L / 100, z = Z(s), sp = PLANE[o.type] || PLANE.bi;
  const parts = [], moves = {}, fholes = [], fmarks = [];
  let fus = U(...sp.fus(z));
  /* THE LANDING GEAR (owner, Dec 30, seaplane and others in wood: «минимум с 2 слоев и добавить ограничители. Иначе рычаг, который держит ось, проходит через отверстие насквозь выше, самолётик стоит криво»):
     a leg is a stack of 2–3 plates on toothpicks; one plate has the tab, and both its own shoulders (≥ 4 mm each side) and the plates beside it end square under the mount plate: it cannot go through.
     Everything hangs outside the slices of the body (they end at zB) */
  const zB = 2 * (t + Math.max(5, 2.4 * s)) + t / 2 + 1, zGr = sp.gear && sp.gear.zg ? Math.max(sp.gear.zg * s, zB) : 0, zSk = sp.skids ? Math.max(sp.skids.z * s, zB) : 0, zFl = sp.floats ? Math.max(sp.floats.z * s, zB + 10 + t) : 0;
  const pins = (pts, z0, n, ...ps) => { ps.forEach(p => pts.forEach(([x, y]) => p.holes.push(circle(x, y, STM.mech.TOOTHPICK_HOLE / 2, 12)))); ps[0].sticks = pts.map(([x, y]) => ({x, y, z0, z1:z0 + n * t})); };
  /* a post cx, half a width wide, up to the mount plate at y1, with a foot of half a width F there */
  const post = (cx, y0, y1, half, F) => U(rect(cx - half, y0, 2 * half, y1 - y0 + .5), hull([[cx - F, y1 + .5], [cx - F, y1 - 6.5], [cx - half, y1 - 6.5 - (F - half) * 1.6], [cx + half, y1 - 6.5 - (F - half) * 1.6], [cx + F, y1 - 6.5], [cx + F, y1 + .5]]));
  const TB = 4;   /* half a tab */
  /* wings: a horizontal plate (local b = −z); one that goes through the fuselage needs a slot as long as its root chord */
  const wings = (sp.wings || []).map((w, i) => {
    const h0 = w.half(z), hz = Math.max(...h0.map(p => p[1])), hk = Math.round(hz * 2) / 2 / hz, hp = h0.map(([x, q]) => [x, q * hk]), full = [...hp, ...hp.slice(1, -1).reverse().map(([x, q]) => [x, -q])];
    const wy = w.y * s, x0 = hp[0][0], x1 = hp[hp.length - 1][0];
    const part = {name:"WG" + i, outer:full, holes:[], t, pos:[0, wy, 0], rot:H, mat:"wood", marks:[]};
    if(w.thru){ fholes.push(rect(x0 - .2, wy - .1, x1 - x0 + .4, t + .2)); fus = U(fus, rect(x0 - 4.5, wy - 4.5, x1 - x0 + 9, t + 9)); }
    parts.push(part); return {part, y:wy, x0, x1, hp};
  });
  const stubOf = st => {
    const zr = sp.floats ? zFl : sp.skids ? zSk : zGr;   /* tabs hung from it */
    const y = st.y * s, x0 = st.x0 * s - 4, x1 = st.x1 * s + 4, hw = Math.max(st.w * s / 2, zr) + t + 4.6;
    const part = {name:"ST", outer:rrect(x0, -hw, x1 - x0, 2 * hw, 3), holes:[], t, pos:[0, y, 0], rot:H, mat:"wood2", marks:[]};
    fholes.push(rect(x0 - .2, y - .1, x1 - x0 + .4, t + .2)); fus = U(fus, rect(x0 - 4.5, y - 4.5, x1 - x0 + 9, t + 9));
    parts.push(part); return {part, y};
  };
  const stub = sp.stub ? stubOf(sp.stub) : null;
  /* struts between the two wings of a biplane */
  (sp.struts || []).forEach((st, i) => {
    const lo = wings[0], hi = wings[1], x0 = st.x0 * s, x1 = st.x1 * s, zz = st.z * s, w = x1 - x0, ta = [x0 + w * .25, x1 - w * .25];
    [[zz, "r"], [-zz - t, "l"]].forEach(([zp, sd]) => {
      const sh = outerOf(U(rect(x0, lo.y + t, w, hi.y - lo.y - t), rect(ta[0], lo.y, ta[1] - ta[0], hi.y - lo.y + t)));
      [lo, hi].forEach(m => m.part.holes.push(rect(ta[0] - .1, -zp - t - .1, ta[1] - ta[0] + .2, t + .2)));
      parts.push({name:"SR" + i + sd, outer:sh, holes:[], t, pos:[0, 0, zp], mat:"wood2"});
    });
  });
  /* landing gear */
  const g = sp.gear;
  if(g && g.type === "legs"){
    const m = g.mount === "stub" ? stub : wings[g.mount || 0], x = g.x * s, r = legR(g.r * s, m.y), zg = zGr;
    const dx = g.mount === "stub" ? 0 : Math.min(0, m.x1 - 4.6 - x - TB);   /* the slot keeps its wood at the front edge of a small wing */
    /* the leg with the tab inside, its cheek outside: both carry the axle, the toothpicks stand beside the tab */
    const sh = U(circle(x, r, RO + 1, 32), hull([...circle(x, r, 6.5, 24), [x - 6.5, m.y - 7], [x + 6.5, m.y - 7]]), post(x, r, m.y, 6.5, 12)), pt = [[x - 7.6, m.y - 4.6], [x + 7.6, m.y - 4.6]];
    [["r", 1], ["l", -1]].forEach(([sd, sg]) => {
      const zp = sg > 0 ? zg : -zg - t, a = hang(m, "GL" + sd, sh, [[x - TB + dx, x + TB + dx]], zp, t, {holes:[circle(x, r, holeS(t), 20)], mat:"wood2"});
      const c = {name:"GC" + sd, outer:outerOf(I(sh, rect(-1e4, -1e4, 2e4, m.y + 1e4))), holes:[circle(x, r, holeS(t), 20)], t, pos:[0, 0, zp + sg * t], mat:"wood"};
      pins(pt, sg > 0 ? 0 : -t, 2, a, c); parts.push(a, c);
    });
    wheelPair(parts, moves, "wheels", x, r, zg + t, t);
  }
  /* a leg that is one with the keel (nose wheel, the wheel of the glider): a cheek on each side of it, on toothpicks */
  const cheeks = (nm, x, r, y0, top, half) => { const sh = outerOf(U(circle(x, r, RO + 1, 32), hull([...circle(x, r, 6, 24), ...rrect(x - half, y0, 2 * half, top - y0, 3)]))), pt = [[x - half + 4.4, (y0 + top) / 2], [x + half - 4.4, (y0 + top) / 2]];
    const C = [[t / 2, "r"], [-t / 2 - t, "l"]].map(([zp, sd]) => ({name:nm + sd, outer:sh, holes:[circle(x, r, holeS(t), 20)], t, pos:[0, 0, zp], mat:"wood2"})), k = {holes:fholes}; pins(pt, 0, 1, C[1], C[0], k); C[1].sticks.forEach(q => { q.z1 = 3 * t; }); parts.push(...C); };
  if(g && g.type === "center"){ const x = g.x * s, r = Math.max(8, g.r * s), w = wings[0], top = w.y - 1.2, y0 = Math.max(top - 9.5, r + RO + .5); fus = U(fus, circle(x, r, RO, 28), rect(x - 6, r, 12, 20 * s), rrect(x - 11, y0 - 1, 22, 11, 3)); fholes.push(circle(x, r, holeS(t), 20)); cheeks("CC", x, r, y0, top, 10); wheelPair(parts, moves, "wheels", x, r, t / 2 + t, t); }
  let noseLeg = null;
  if(sp.nose){ const x = sp.nose.x * s, r = Math.max(7.5, sp.nose.r * s), fr = bb(I(fus, rect(x + 2.5 * s + 1, -1e3, 1, 2e3)));   /* the fuselage just in front of the leg: the leg ends inside it */
    noseLeg = rect(x - 2.5 * s - 6, -1e3, 5 * s + 7.5, fr.y0 + 1e3);
    fus = U(fus, circle(x, r, RO, 28), rect(x - 5, r, 10, (fr.y0 + fr.y1) / 2 - r));   /* a nose leg joins the wheel boss to the body */ fholes.push(circle(x, r, holeS(t), 20));
    cheeks("NC", x, r, Math.max((fr.y0 + fr.y1) / 2 - 5, r + RO + .5), Math.max((fr.y0 + fr.y1) / 2 - 5, r + RO + .5) + 9.5, 9.5); wheelPair(parts, moves, "wheelsN", x, r, t / 2 + t, t); }
  /* floats and skids hang from a stub through the fuselage */
  if(sp.floats){
    /* a float = the middle plate with the posts between two cheeks; on every post a piece on each side stands on the cheek and ends under the plate ST: the stop (owner: «добавить 2 слоя… кусками сверху, на опоры… и ограничители снизу»);
       a partition PW between the floats goes up to ST too: the floats stay parallel and nothing leans sideways («поставить перегородку») */
    const f = sp.floats, x0 = f.x0 * s, x1 = f.x1 * s, ln = x1 - x0, h = Math.max(14, 8.5 * s), my = stub.y, C = f.tabs.map(([a, b]) => (a + b) / 2 * s), xp = (C[0] + C[1]) / 2;
    const bow = Array.from({length:9}, (_, i) => { const a = i / 8 * PI / 2; return [x1 - ln * .27 + ln * .27 * Math.sin(a), h * .78 * (1 - Math.cos(a))]; });
    const boat = [[x0, h * .55], [x0 + ln * .13, 0], ...bow, [x1 - ln * .015, h * .93], [x1 - ln * .06, h], [x0 + ln * .03, h], [x0, h * .9]];
    const thin = outerOf(I(D([boat], band(boat, 1.4)), rect(-1e3, -1e3, 2e4, 1e3 + h - 1.4))), hc = h - 1.4;
    const slot = rect(xp - t / 2 - .1, h / 2 - 3.1, t + .2, 6.2), low = [[x0 + ln * .14, h * .53], [C[0], h / 2], [C[1], h / 2], [x1 - ln * .13, h * .6]], up = [hc + 6.5, my - 5];
    [["r", 1], ["l", -1]].forEach(([sd, sg]) => {
      const zp = sg > 0 ? zFl : -zFl - t, mid = hang(stub, "FL" + sd, U([boat], ...C.map(c => post(c, h * .5, my, 5.6, 9))), C.map(c => [c - TB, c + TB]), zp, t, {holes:[slot.slice()], mat:"wood2"});
      const side = (o, nm) => ({name:nm, outer:thin, holes:o > 0 ? [] : [slot.slice()], t, pos:[0, 0, zp + sg * o * t], mat:"wood", marks:o > 0 ? [{k:"line", pts:[[x0 + ln * .1, h * .3], [x1 - ln * .16, h * .3]], lw:.6}] : []});
      const O = side(1, "FO" + sd), N = side(-1, "FI" + sd), all = [mid, O, N];
      const ds = C.flatMap((c, i) => [1, -1].map(o => { const p = {name:"FP" + i + (o > 0 ? "o" : "i") + sd, outer:outerOf(I(post(c, hc, my, 5.6, 9), rect(-1e3, hc, 2e4, my - hc))), holes:[], t, pos:[0, 0, zp + sg * o * t], mat:"wood", sharp:true, dowel:"FL" + sd}; up.forEach(y => p.holes.push(circle(c, y, STM.mech.TOOTHPICK_HOLE / 2, 12))); return p; }));
      pins(low, -t, 3, mid, O, N); const st = mid.sticks; pins(C.flatMap(c => up.map(y => [c, y])), -t, 3, mid); mid.sticks = st.concat(mid.sticks);
      [...all, ...ds].forEach(p => { p.axle = "float" + sd; });   /* a whole float is built on the table (kd-plan.js: a unit inside the unit) */ parts.push(...all, ...ds);
    });
    /* the partition: tabs through the inner cheek into the middle plate, two tabs up into ST beside the slices of the body; its middle stays under the body */
    const zi = zFl - t, zt = (zB + zi) / 2, y0 = 2, wb = Math.min(6, (zi - zB) / 2 - .6), body = rect(-zB - .6, my - 7.5, 2 * zB + 1.2, 1e3), rim = 7, win = rrect(-zi + rim + 1.5, h + 1, 2 * (zi - rim - 1.5), my - 7.5 - rim - h - 1, 6);
    const pw = outerOf(U(D(rect(-zi, y0, 2 * zi, my - y0), body), rect(-zi - 2 * t, h / 2 - 3, 2 * (zi + 2 * t), 6), ...[1, -1].map(g => rect(g * zt - wb / 2 * 1.0, my - 1, wb, t + 1))));
    [1, -1].forEach(g => stub.part.holes.push(rect(xp - t / 2 - .1, g * zt - wb / 2 - .1, t + .2, wb + .2)));
    parts.push({name:"PW", outer:pw, holes:my - 7.5 - rim - h - 1 > 12 ? [win] : [], t, pos:[xp - t / 2, 0, 0], rot:V, mat:"wood2"});
  }
  if(sp.skids){
    /* two layers: the runner with the tabs and its cheek, which ends under the plate ST */
    const f = sp.skids, x0 = f.x0 * s, x1 = f.x1 * s, r = 4.9, my = stub.y, C = f.tabs.map(([a, b]) => (a + b) / 2 * s), sh = U(tap([x0, r + 1.5], r - .6, [x1, r], r), tap([x1, r], r, [x1 + 7, r + 7], 2.6), ...C.map(c => post(c, r, my, 5.6, 8.5)));
    const pt = [[x0 + 2, r + 1.4], [x1 - 2, r], ...C.map(c => [c, my - r > 14 ? my - 5 : r + 1])];
    [["r", 1], ["l", -1]].forEach(([sd, sg]) => {
      const zp = sg > 0 ? zSk : -zSk - t, a = hang(stub, "SK" + sd, sh, C.map(c => [c - TB, c + TB]), zp, t, {mat:"wood2"}), c = {name:"SC" + sd, outer:outerOf(I(sh, rect(-1e4, -1e4, 2e4, my + 1e4))), holes:[], t, pos:[0, 0, zp + sg * t], mat:"wood"};
      pins(pt, sg > 0 ? 0 : -t, 2, a, c); parts.push(a, c);
    });
  }
  /* engines under the wings (airliner) and missiles (fighter): plates hung on tabs */
  const hangUnder = (e, nm, mat, marksF) => {
    const w = wings[0], x0 = e.x0 * s, x1 = e.x1 * s, y = e.y * s, r = Math.max(6, e.r * s), ta = [e.tab[0] * s, e.tab[1] * s], ez = Math.max(e.z * s, zGr + 3 * t + 5);   /* outside the wheels */
    [[ez, "r"], [-ez - t, "l"]].forEach(([zp, sd]) => {
      const sh = U(tap([x0, y], r * .8, [x1, y], r), rect(ta[0] - 3, y, ta[1] - ta[0] + 6, w.y - y + .5));
      parts.push(hang(w, nm + sd, sh, [ta], zp, t, {mat, marks:marksF(x0, x1, y, r)}));
    });
  };
  if(sp.engines) hangUnder(sp.engines, "EN", "wood2", (x0, x1, y, r) => [{k:"circle", x:x1 - r * .2, y, r:r * .65, lw:.6}, {k:"line", pts:[[x0 + r, y - r * .5], [x1 - r * 1.4, y - r * .5]], lw:.5}]);
  if(sp.missiles) hangUnder(sp.missiles, "MS", "wood2", (x0, x1, y, r) => [{k:"line", pts:[[x0 + r, y], [x1 - r, y]], lw:.5}]);
  /* the nose propeller: nose plate, strip, washer in a notch of the fuselage, propeller and spinner */
  if(sp.prop){
    const xn = sp.prop.x * s, cy = sp.prop.y * s, nh = RQ + .6, nd = t + 2.4, R = Math.max(14, sp.prop.R * s);   /* the notch is taller than the washer that turns in it */
    /* the nose plate carries the whole propeller (owner, Dec 29: «на девятой детальке хитрые отверстия… эта деталька должна держаться»): two tongues, a springy finger at each */
    const n0 = nh + 2.2, n1 = n0 + 5; fus = U(fus, rect(xn - 18, cy - n1 - 2.5, 18, 2 * n1 + 5));
    fus = I(fus, rect(-1e3, -1e3, xn + 1e3, 2e3));
    fus = U(fus, rect(xn - 1, cy + n0, t + 1, 5), rect(xn - 1, cy - n1, t + 1, 5));
    fus = D(fus, rect(xn - nd, cy - nh, nd + 2, 2 * nh));
    const nz = [1, -1].map(g => { const c = [0, cy + g * (n0 + n1) / 2], th = t / 2 - .1, f = 2.55, F = springy(c, [0, -g], [1, 0], f, th, 2.3); return outerOf(D(U(rect(-th, c[1] - f, 2 * th, 2 * f), ...F.cut), F.bump)); });
    parts.push({name:"NP", outer:circle(0, cy, n1 + 4, 40), holes:[...nz, circle(0, cy, holeS(t), 20)], t, pos:[xn, 0, 0], rot:V, mat:"wood2", hard:true, keep:true, marks:[{k:"circle", x:0, y:cy, r:n1 + 2, lw:.5}]});
    propUnit(parts, moves, "prop", xn + t + .6, xn - t - .6, cy, 0, R, sp.prop.n, t);
  }
  /* propellers on the wing (freighter): an engine plate on a tab of the wing's leading edge */
  if(sp.wprops){
    /* the plate sits in a notch of the leading edge, on a tongue as long as the edge itself: nothing sticks out, the wing slides through the body */
    const w = wings[0], xl = sp.wprops.x * s - t, cy = w.y + t + 8.5, R = Math.max(13, sp.wprops.R * s);
    /* neighbouring propellers stand far enough apart that their blades never meet */
    const zs = []; sp.wprops.z.forEach((zu, i) => zs.push(i ? Math.max(zu * s, zs[i - 1] + 2 * R + 2) : Math.max(zu * s, 2 * (t + Math.max(5, 2.4 * s)) + t / 2 + 9.2)));   /* and beside the outer slice of the body */
    zs.forEach((zu, i) => [1, -1].forEach(sg => {
      const ze = sg * zu, key = "prop" + i + (sg > 0 ? "r" : "l");
      w.part.outer = outerOf(D(w.part.outer, rect(xl - .1, -ze - 9, t + 1, 5), rect(xl - .1, -ze + 4, t + 1, 5)));
      parts.push({name:"EP" + key, outer:rrect(-ze - 8.5, w.y - 7, 17, cy + 8.5 - (w.y - 7), 4), holes:[rect(-ze - 4.1, w.y - .1, 8.2, t + .2), circle(-ze, cy, holeS(t), 20)], t, pos:[xl, 0, 0], rot:V, mat:"wood2"});
      propUnit(parts, moves, key, xl + t + .6, xl - t - .6, cy, ze, R, 3, t);
    }));
  }
  /* helicopter: a mast strip in a round hole of a roof plate, rotor on top, tail rotor on a strip through the boom */
  if(sp.heli){
    const h = sp.heli, mx = h.mx * s, yr = h.yr * s, yt = Math.max(h.ytop * s, yr + 3 * t + 8), R = h.R * s;
    const roof = {name:"RF", outer:rrect(mx - 18, -10, 32, 20, 4), holes:[circle(mx, 0, holeS(t), 20)], t, pos:[0, yr, 0], rot:H, mat:"wood2"};
    fus = U(fus, rect(mx - 21, yr - t - 6, 38, 2 * t + 10));
    fus = D(fus, U(rect(mx - 18.2, yr - .1, 32.4, t + .2), rect(mx - RQ - .8, yr - t - 2.4, 2 * RQ + 1.6, 500)));
    parts.push(roof);
    parts.push({name:"WS", outer:circle(mx, 0, RQ, 24), holes:[sqY(mx, 0, t)], t, pos:[0, yr - t - .6, 0], rot:H, mat:"wood", move:"rotor"});
    parts.push({name:"RT", outer:outerOf(U(tap([mx, 0], 5.5, [mx + R, 0], 3.5), tap([mx, 0], 5.5, [mx - R, 0], 3.5), circle(mx, 0, 9, 28))), holes:[sqY(mx, 0, t)], t, pos:[0, yt, 0], rot:H, mat:"wood2",
      marks:[{k:"line", pts:[[mx + 12, 0], [mx + R - 4, 0]], lw:.5}, {k:"line", pts:[[mx - 12, 0], [mx - R + 4, 0]], lw:.5}], move:"rotor"});
    parts.push({name:"HB", outer:circle(mx, 0, RQ, 24), holes:[sqY(mx, 0, t)], t, pos:[0, yt + t, 0], rot:H, mat:"wood", move:"rotor"});
    parts.push(stripY("MS", mx, 0, yr - t - 1.8, yt + 2 * t + 1.6, t, "rotor"));
    moves.rotor = {origin:[mx, 0, 0], axis:"y", spin:true};
    const [xt, ytl] = z.p(h.tail), rt = Math.max(13, h.tr * s);
    fus = U(fus, circle(xt, ytl, RO, 28)); fholes.push(circle(xt, ytl, holeS(t), 20));
    parts.push({name:"TR", outer:outerOf(U(tap([xt, ytl], 3.8, [xt, ytl + rt], 2.4), tap([xt, ytl], 3.8, [xt, ytl - rt], 2.4), circle(xt, ytl, RQ, 24))), holes:[sqZ(xt, ytl, t)], t, pos:[0, 0, t / 2 + .6], mat:"wood2", move:"tail"});
    parts.push({name:"TW", outer:circle(xt, ytl, RQ, 24), holes:[sqZ(xt, ytl, t)], t, pos:[0, 0, -t / 2 - .6 - t], mat:"wood", move:"tail"});
    parts.push(stripZ("TS", xt, ytl, -t / 2 - t - 2.5, t / 2 + t + 2.5, t, "tail"));
    moves.tail = {origin:[xt, ytl, 0], axis:"z", spin:true};
  }
  /* the elevator: one piece on a 5 mm neck in a round hole, slid in through a slot from the tail */
  if(sp.stab){
    const st = sp.stab, px = st.px * s, py = st.py * s, x0 = st.x0 * s, x1 = st.x1 * s, span = st.span * s, zn = t / 2 + .35;
    const hp = [[px - 2.5, 0], [px - 2.5, zn], [x0, zn], [x0 + (x1 - x0) * .25, span], [x1 - (x1 - x0) * .25, span], [x1, zn], [px + 2.5, zn], [px + 2.5, 0]];
    const full = [...hp, ...hp.slice(1, -1).reverse().map(([x, q]) => [x, -q])];
    parts.push({name:"EL", outer:full, holes:[], t, pos:[0, py - t / 2, 0], rot:H, mat:"wood", marks:[{k:"line", pts:[[x1 - (x1 - x0) * .3, zn + 2], [x1 - (x1 - x0) * .3, span - 2]], lw:.5}, {k:"line", pts:[[x1 - (x1 - x0) * .3, -zn - 2], [x1 - (x1 - x0) * .3, -span + 2]], lw:.5}], move:"elev"});
    fus = U(fus, circle(px, py, holeT(t) + 3.6, 28));
    /* it tilts, but does not flap or slip out (owner, Dec 29: «деталька 26… очень сильно болтается»): a springy finger of the keel lies on its flat neck and has a low tooth behind it;
       the slit over the finger is .8 mm: it cannot be bent further than it bears */
    const eR = Math.hypot(5, t) / 2 + .05, e0 = py + t / 2 - .25, eH = 1.4, ex = px + 14.5, eU = e0 + eH;
    fus = U(fus, rect(px, py - 5.5, 17, 5.5 + eU - py + 3.2));
    fus = D(fus, U(D(circle(px, py, eR, 24), rect(px - 9, e0, 18, 9)), rect(-50, py - (t + .3) / 2, px + 48, t + .3), rect(px, e0 - .5, ex - px, .5), rect(px - 4.1, eU, ex - px + 4.1, .8), rect(px - 4.1, py, .6, eU - py + .8), rect(px - 4, py + t / 2 - .4, 1.4, 1)));
    fus = U(fus, [[px - 3.5, eU], [px - 3.5, e0 + .5], [px - 3.1, e0 - .1], [px - 2.75, e0 - .1], [px - 2.5, e0 + .12], [px - 2.5, eU]], rect(px - 2.55, e0, 5, eH));
    moves.elev = {origin:[px, py, 0], axis:"z", open:.15, hold:["FU", "FUa", "FUb"]};
  }
  /* VOLUME (owner: «самолёт плоский — сделай объёмный», then «слои раздвинуть и добавить корпус»): a SLICEFORM body —
     the keel in the middle (every slot and mechanism), 1–2 slices each side standing apart (a gap of ≥ 5 mm), each an inward
     offset of the keel so the body narrows like a real fuselage, and BULKHEADS across them: every slice and the keel is slotted
     from the top, each bulkhead from the bottom, half-way, press fit — an egg-crate that holds itself, no glue, no toothpicks.
     Slices and bulkheads keep clear of what turns or hangs at the keel (tail, nose propeller, rotor mast, wheels beside the keel,
     biplane struts); the wings and the stub go through the slices too, so every slice rests on ≥ 2 supports. */
  const layers = [];
  {
    const FP = STM.mech.FIT_PRESS, sw = t - 2 * FP, body0 = main(fus).outer, B0 = bb(body0), len = B0.x1 - B0.x0;
    const slots = [...wings.map(w => ({x0:w.x0, x1:w.x1, y:w.y})), ...(stub ? [{x0:sp.stub.x0 * s - 4, x1:sp.stub.x1 * s + 4, y:stub.y}] : [])];
    const keep = [], busy = [];
    if(sp.stab){ keep.push(rect(-1e3, -1e3, Math.max(sp.stab.x1, sp.stab.px) * s + 6 + 1e3, 2e3)); busy.push([-1e4, Math.max(sp.stab.x1, sp.stab.px) * s + 7]); }
    if(sp.prop){ keep.push(rect(sp.prop.x * s - 22, -1e3, 1e3, 2e3)); busy.push([sp.prop.x * s - 24, 1e4]); }
    if(sp.heli){ const mx = sp.heli.mx * s, yr = sp.heli.yr * s; keep.push(rect(mx - 24, yr - 2 * t - 8, 46, 1e3)); busy.push([mx - 26, mx + 22]);
      const xtR = z.p(sp.heli.tail)[0], rtR = Math.max(13, sp.heli.tr * s); busy.push([xtR - rtR - 3, xtR + rtR + 3]);   /* the tail rotor turns there */
      const [xt, yt] = z.p(sp.heli.tail); keep.push(circle(xt, yt, 15, 24)); busy.push([xt - 14, xt + 14]); }
    const wheelKeep = (x, r) => { keep.push(circle(x, r, r + 3.5, 28)); busy.push([x - r - 4, x + r + 4]); };
    if(sp.nose){ wheelKeep(sp.nose.x * s, Math.max(7.5, sp.nose.r * s)); keep.push(noseLeg); }   /* only the keel has the leg */
    if(g && g.type === "center") wheelKeep(g.x * s, Math.max(8, g.r * s));
    wings.forEach(w => busy.push([w.x0 - 6, w.x1 + 6]));
    if(g && g.type === "legs"){ const m = g.mount === "stub" ? stub : wings[g.mount || 0], x = g.x * s, r = legR(g.r * s, m.y);   /* legs and wheels under the wing */
      keep.push(rect(x - r - 5, -1e3, 2 * r + 10, m.y + 1e3)); busy.push([x - r - 6, x + r + 6]); }
    if(sp.stub) busy.push([sp.stub.x0 * s - 10, sp.stub.x1 * s + 10]);
    fholes.forEach(h => { const b = bb(h); busy.push([b.x0 - 4, b.x1 + 4]); if(b.x1 - b.x0 < 2.5) return;   /* a toothpick of the cheeks: the slices stand further out */
      if(!slots.some(q => Math.abs(b.x0 + .2 - q.x0) < 1 && Math.abs(b.y0 + .1 - q.y) < 1)) keep.push(rect(b.x0 - 5, b.y0 - 5, b.x1 - b.x0 + 10, b.y1 - b.y0 + 10)); });
    /* the inside of an outline on a vertical line: the longest stretch */
    const spanOf = (poly, x) => { const ys = []; for(let i = 0; i < poly.length; i++){ const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
        if((x0 <= x) !== (x1 <= x)) ys.push(y0 + (x - x0) / (x1 - x0) * (y1 - y0)); }
      ys.sort((p, q) => p - q); let best = null; for(let i = 0; i + 1 < ys.length; i += 2) if(!best || ys[i + 1] - ys[i] > best[1] - best[0]) best = [ys[i], ys[i + 1]]; return best; };
    const span2 = (poly, x) => { const a = spanOf(poly, x + .2), c = spanOf(poly, x + t - .2); if(!a || !c) return null; const lo = Math.max(a[0], c[0]), hi = Math.min(a[1], c[1]); return hi - lo > 0 ? [lo, hi] : null; };
    let hh = 0; for(let f = .3; f <= .7; f += .1){ const q = spanOf(body0, B0.x0 + len * f); if(q) hh = Math.max(hh, (q[1] - q[0]) / 2); }
    const G = Math.max(5, 2.4 * s), P = t + G;                         /* gap between slices and their pitch */
    let zLim = 1e9; (sp.struts || []).forEach(st => { zLim = Math.min(zLim, st.z * s - 1.5); });
    let n = hh >= 16 ? 2 : hh >= 9 ? 1 : 0; while(n && n * P + t / 2 > zLim) n--;
    const areaOf = gg => !ok(gg) ? 0 : toMP(gg).reduce((A, pl) => A + Math.abs(area(openR(pl[0]))), 0);
    const sl = [];        /* slice k: {k, z, outer, holes} */
    let prev = null;
    for(let k = 1; k <= n; k++){
      const q0 = k * P / (n * P + P * .9), inset = hh * (1 - Math.sqrt(1 - q0 * q0)) + k * 1.2;
      let L = D([body0], band(body0, inset), ...keep);
      slots.forEach(q => { if(areaOf(I(L, rect(q.x0 - .5, q.y - .5, q.x1 - q.x0 + 1, t + 1))) > 4) L = U(L, I(rect(q.x0 - 4, q.y - 4, q.x1 - q.x0 + 8, t + 8), U([body0], rect(q.x0 - 4.5, q.y - 4.5, q.x1 - q.x0 + 9, t + 9)))); });
      if(prev) L = I(L, [prev]);
      if(k === 1 && sp.pods) L = U(L, D(U(...sp.pods(z)), ...keep));     /* the jet's engine pods are part of the first slice; the wood round the wing slot stays */
      if(!ok(L)) break;
      const m = main(L); if(!m.outer || Math.abs(area(m.outer)) < 400) break;
      const hl = slots.filter(q => areaOf(I([m.outer], rect(q.x0 - .2, q.y - .1, q.x1 - q.x0 + .4, t + .2))) > 1).map(q => rect(q.x0 - .2, q.y - .1, q.x1 - q.x0 + .4, t + .2));
      sl.push({k, z:k * P, outer:m.outer, holes:hl, wings:hl.length}); prev = m.outer;
    }
    /* bulkhead stations: clear of everything busy, ≥ 16 mm apart; each one crosses the keel and the slices it meets */
    const stations = [], step = Math.max(16, 13 * s);
    for(let x = B0.x0 + len * .1; x < B0.x1 - len * .05 - t; x += 1){
      if(stations.length && x - stations[stations.length - 1].x < step) continue;
      if(busy.some(([a0, c0]) => x + t > a0 && x < c0)) continue;
      const k0 = span2(body0, x); if(!k0 || k0[1] - k0[0] < 14) continue;
      const sp2 = [k0]; let sliver = false;
      for(const L of sl){ const q = span2(L.outer, x); if(!q || q[1] - q[0] < 10) break; sp2.push(q);
        if([x - 2.2, x + t + 2.2].some(d => { const e = spanOf(L.outer, d); return !e || e[1] - e[0] < 4; })) sliver = true; }
      if(sliver) continue;                                              /* no thin strip of wood between the slot and the end of a slice */
      stations.push({x, spans:sp2});
    }
    /* a slice stays only if it has two supports (bulkheads or wing slots), and so do all slices inside it */
    let keepN = 0; for(const L of sl){ const sup = stations.filter(st => st.spans.length > L.k).length + L.wings; if(sup >= 2 && stations.some(st => st.spans.length > L.k)) keepN = L.k; else break; }
    const used = sl.slice(0, keepN);
    if(used.length){
      stations.filter(st => st.spans.length > 1).forEach((st, i) => {
        const m = Math.min(st.spans.length - 1, keepN), x = st.x, pts = [], mid = j => (st.spans[j][0] + st.spans[j][1]) / 2;
        for(let j = 0; j <= m; j++){ const zj = j * P, [lo, hi] = st.spans[j];
          [zj - t / 2 - 1.5, zj + t / 2 + 1.5].forEach(zz => [1, -1].forEach(sg => pts.push([sg * zz, hi + 2.5], [sg * zz, lo - 2.5]))); }
        const ze = m * P + t / 2 + 3; pts.push([ze, mid(m)], [-ze, mid(m)]);
        let shape = [hull(pts)];
        const ylo = Math.min(...pts.map(p => p[1])) - 5;
        for(let j = -m; j <= m; j++){ const zj = j * P, yc = mid(Math.abs(j)); shape = D(shape, rect(zj - sw / 2, ylo, sw, yc - ylo)); }
        const o = main(shape);
        parts.push({name:"BH" + i, outer:o.outer, holes:o.holes, t, pos:[x, 0, 0], rot:V, mat:"wood", marks:[]});
        /* the keel and each slice met here: a slot from the top down to the middle */
        fus = D(fus, rect(x + FP, mid(0), sw, 1e3));
        for(let j = 1; j <= m; j++){ const L = used[j - 1]; L.outer = main(D([L.outer], rect(x + FP, mid(j), sw, 1e3))).outer; }
      });
      used.forEach(L => { layers.push(L); [[L.z - t / 2, "r"], [-L.z - t / 2, "l"]].forEach(([zp, sd]) => parts.push({name:"LY" + L.k + sd, outer:L.outer, holes:L.holes.slice(), t, pos:[0, 0, zp], mat:L.k % 2 ? "wood2" : "wood", marks:[], layer:true})); });
    }
  }
  /* engraving on the fuselage: windows, panels, the name */
  const fm = main(fus), fpart = {name:"FU", outer:fm.outer, holes:[...fm.holes, ...fholes], t, pos:[0, 0, -t / 2], mat:"wood", marks:fmarks};
  const box = bb(fm.outer), lk = sp.look;
  const okp = (x, y, m) => inside([x, y], fpart, m || 2.5);
  const winRow = (xa, xb, y, r, gap) => { for(let x = xa; x <= xb; x += gap) if(okp(x, y, r + 2)) fmarks.push({k:"rect", x:x - r, y:y - r, w:2 * r, h:2 * r * 1.2, r:r, fill:true}); };
  if(lk === "liner" || lk === "jet") winRow(30 * s, 84 * s, (lk === "jet" ? 31 : 33) * s, Math.max(1.4, .9 * s), Math.max(4.5, 3.4 * s));
  if(lk === "liner") fmarks.push({k:"line", pts:[[6 * s, 28 * s], [96 * s, 28 * s]], lw:.9});
  if(lk === "freighter"){ winRow(84 * s, 92 * s, 34 * s, Math.max(1.5, 1.1 * s), Math.max(5, 3 * s)); fmarks.push({k:"poly", pts:[[22 * s, 34 * s], [38 * s, 20 * s], [44 * s, 20 * s], [30 * s, 38 * s]], lw:.7}); }
  if(lk === "heli"){ fmarks.push({k:"poly", pts:arc(66 * s, 28 * s, 15 * s, -.4, 1.3, 10).concat([[66 * s, 28 * s]]), lw:.8}); }
  if(lk === "glider" || lk === "fighter") { const [cx, cy, cr] = lk === "glider" ? [78 * s, 26 * s, 9 * s] : [72 * s, 34 * s, 8 * s]; fmarks.push({k:"line", pts:[[cx - cr, cy], [cx + cr, cy]], lw:.7}, {k:"line", pts:[[cx + cr * .45, cy], [cx + cr * .2, cy + cr]], lw:.6}); }   /* the canopy: its lower edge and one frame, on the wood */
  if(lk === "bi" || lk === "mono" || lk === "stunt" || lk === "sea"){
    const cx = (lk === "sea" ? 70 : 58) * s, cy = (lk === "sea" ? 50 : 43) * s;
    fmarks.push({k:"line", pts:[[cx - 6 * s, cy - 2 * s], [cx + 6 * s, cy - 2 * s]], lw:.6});
    if(lk === "sea") winRow(60 * s, 80 * s, 50 * s, Math.max(1.6, 1.3 * s), Math.max(6, 5 * s));
  }
  if(lk === "stunt"){ const y0 = 26 * s, y1 = 30 * s; for(let x = 24 * s; x < 84 * s; x += 2 * Math.max(3, 2.5 * s)) if(okp(x, y0) && okp(x, y1)) fmarks.push({k:"rect", x, y:y0, w:Math.max(3, 2.5 * s), h:y1 - y0, fill:true}); }
  /* a star or a roundel on the wings, ribs on fabric wings */
  wings.forEach((w, i) => {
    const zt = w.hp.reduce((m, p) => Math.max(m, p[1]), 0), want = Math.min((w.x1 - w.x0) * .3, 10 * s), O = w.part.outer;
    /* the roundel stands where the wing has room for it (a delta wing: nearer to the body and to the tail), smaller if need be */
    const E = [O, ...w.part.holes].flatMap(R => R.map((a, k) => [a, R[(k + 1) % R.length]])), dist = (x, q) => Math.min(...E.map(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], v = Math.max(0, Math.min(1, ((x - a[0]) * dx + (q - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - v * dx, q - a[1] - v * dy); }));
    let best = null; for(let f = .62; f > .3; f -= .04) for(let j = 0; j <= 20; j++){ const x = w.x0 + (w.x1 - w.x0) * (.5 + (j % 2 ? -1 : 1) * Math.ceil(j / 2) / 24), q = zt * f; if(!inside([x, q], w.part, 1)) continue; const r = Math.min(want, dist(x, q) - 1.6); if(!best || r > best.r + .3) best = {x, q, r}; }
    const xc = best ? best.x : (w.x0 + w.x1) / 2, zc = best ? best.q : zt * .62, rr = best ? best.r : want;
    [1, -1].forEach(sg => { w.part.marks.push({k:"circle", x:xc, y:sg * zc, r:rr, lw:.6}, {k:"circle", x:xc, y:sg * zc, r:rr * .45, fill:lk !== "stunt"}); });
    if(lk === "bi" || lk === "mono" || lk === "sea" || lk === "glider") for(let q = 8 * s; q < zc * 1.5; q += 7 * s) [1, -1].forEach(sg => w.part.marks.push({k:"line", pts:[[w.x0 + 2, sg * q], [w.x1 - 2, sg * q]], lw:.4}));
    if(lk === "stunt") for(let q = 6 * s; q < zc * 1.5; q += 6 * s) [1, -1].forEach(sg => w.part.marks.push({k:"line", pts:[[w.x0 + 2, sg * q], [w.x1 - 2, sg * q]], lw:1.2}));
  });
  if(sp.pods && !layers.length){ const pod = outerOf(U(...sp.pods(z))); [[t / 2, "r"], [-t / 2 - t, "l"]].forEach(([zp, sd]) => parts.push({name:"PD" + sd, outer:pod, holes:[], t, pos:[0, 0, zp], mat:"wood2", marks:[{k:"circle", x:42 * s - 4, y:38.5 * s, r:4 * s, lw:.6}]})); }
  const txt = o.text || "";
  if(txt){ const [x, y] = z.p(sp.tx); fpart.engrave = {text:txt, x, y, size:Math.min(textSize(txt, 30 * s, 8), 8)}; }
  parts.unshift(fpart);
  /* a layered body: the engraving the keel would hide (windows, panels) goes on the outside layers, where it is seen */
  if(layers.length){
    const ptsOf = m => m.pts || m.rings && m.rings[0] || (m.k === "rect" ? [[m.x, m.y], [m.x + m.w, m.y + m.h]] : [[m.x, m.y]]);
    /* each mark goes to the outermost layer that holds all of it (both sides) */
    fpart.marks = fpart.marks.filter(m => {
      for(let k = layers[layers.length - 1].k; k >= 1; k--){
        const outs = parts.filter(p => p.layer && p.name.startsWith("LY" + k));
        if(outs.length && ptsOf(m).every(p => inside(p, outs[0], .8))){ outs.forEach(p => p.marks.push(Object.assign({}, m))); return false; }
      }
      return true;
    });
    if(sp.pods) parts.filter(p => p.layer && p.name.startsWith("LY1")).forEach(p => p.marks.push({k:"circle", x:42 * s - 4, y:38.5 * s, r:4 * s, lw:.6}));
  }
  let spanW = 0; parts.forEach(p => { if(p.rot === H) spanW = Math.max(spanW, ...p.outer.map(q => Math.abs(q[1]))); });
  /* a keel or a wing longer than the sheet: two pieces joined by a dovetail key */
  STM.mech.seat({parts}, parts.filter(p => /^(SXprop.*|AXwheelsN?|MS|TS)$/.test(p.name) && p.outer.length === 4).map(p => p.name));
  Object.keys(moves).filter(k => /^prop/.test(k)).forEach(k => { const p = parts.find(p => p.name === "SN" + k); lock(parts, "SX" + k, 0, 1, p.pos[0] + t, "SN" + k, ["PR" + k, "WS" + k, "HUSX" + k + "*"]); });
  if(sp.heli){ lock(parts, "MS", 1, 1, parts.find(p => p.name === "HB").pos[1] + t, "HB", ["RT", "WS", "HUMS*"]); lock(parts, "TS", 1, 1, -parts.find(p => p.name === "TW").pos[2], "TW", ["TR", "HUTS*"]); }
  return {parts:STM.sheetSplit(parts), extras:[], moves, light:null, size:{w:box.x1 - box.x0, h:box.y1 + (sp.heli ? 20 : 0), d:2 * spanW}, cam:{}};
}
/* a wheel under a wing keeps 3 mm of air (owner, Dec 29, the biplane: «колёса упираются в крыло нижнее»): r = its radius, y = the underside it hangs from */
const legR = (r, y) => Math.min(Math.max(9, r), Math.max(8.4, (y - 3) / 2));
/* THE LAST PART OF A UNIT HOLDS IT ALL (owner, Dec 29, building the propeller: «последняя деталька 11… фиксирует между собой всю конструкцию… хитрый прорез, пружинистый, чтобы когда засунул, оно зажалось», then
   «крайнюю детальку тугую посадку, а остальные делаем мягкие» — for every kit). Two springy fingers of the washer itself lie at the narrow ends of its slot and press on the edges of the shaft;
   the end of the shaft has two low teeth: going on they push the fingers apart, behind the washer the fingers close again. A firm pull takes it off.
   lock(parts, shaft, axis, dir, face, last, soft): axis 0|1 = along the shaft in its own drawing, dir = to which end, face = the outer face of the last part there; soft = the names of the others on the shaft */
const SPR = {R:12.6, H:1.6, slit:.5, root:9, bump:2.8, tooth:.25};
/* one springy finger at the end u of a slot (c = its middle, half = half its length, th = half its width); v = the way its root lies; bump = how far from c it stands and presses */
function springy(c, u, v, half, th, bump){
  const S = SPR.slit, top = th + .4, box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => [c[0] + u[0] * a - v[0] * b, c[1] + u[1] * a - v[1] * b]);
  return {cut:[box(half - S, -SPR.root, half, top), box(half + SPR.H, -SPR.root, half + SPR.H + S, top + S), box(half - S, top, half + SPR.H + S, top + S)], bump:box(bump, th - 1.3, half + .3, th - .1)};
}
function lock(parts, shaft, axis, dir, face, last, soft){
  const A = parts.find(p => p.name === shaft), B = parts.find(p => p.name === last); if(!A || !B) return; const q = 1 - axis, h = SW / 2, E = Math.max(...A.outer.map(v => v[axis] * dir)), mid = (Math.max(...A.outer.map(v => v[q])) + Math.min(...A.outer.map(v => v[q]))) / 2;
  const tip = [[.1, h], [.3, h + SPR.tooth], [.8, h + SPR.tooth], [2.6, h - 1]], at = ([a, b], s) => { const v = [0, 0]; v[axis] = dir * (dir * face + a); v[q] = mid + s * b; return v; }, i = A.outer.findIndex((v, k) => { const w = A.outer[(k + 1) % A.outer.length]; return Math.abs(v[axis] * dir - E) < 1e-6 && Math.abs(w[axis] * dir - E) < 1e-6; });
  const s = Math.sign(A.outer[i][q] - mid), n = A.outer.length, rest = Array.from({length:n - 2}, (_, k) => A.outer[(i + 2 + k) % n]); A.outer = rest.concat(tip.map(v => at(v, s)), tip.slice().reverse().map(v => at(v, -s)));
  const H = B.holes[0], X = H.map(v => v[0]), Y = H.map(v => v[1]), c = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2], along = Math.max(...X) - Math.min(...X) > Math.max(...Y) - Math.min(...Y), th = Math.min(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) / 2;
  const f = h - .05, u = along ? [1, 0] : [0, 1], v = along ? [0, 1] : [-1, 0], neg = a => a.map(x => -x), F = [springy(c, u, neg(v), f, th, SPR.bump), springy(c, neg(u), neg(v), f, th, SPR.bump)] /* both fingers have their roots on the same side: turned round a point they drew a sign like a rune on the nose of a children's plane */;
  const slot = along ? rect(c[0] - f, c[1] - th, 2 * f, 2 * th) : rect(c[0] - th, c[1] - f, 2 * th, 2 * f);
  B.holes = [outerOf(D(U(slot, ...F.flatMap(q => q.cut)), ...F.map(q => q.bump)))]; B.outer = circle(c[0], c[1], SPR.R, 40); B.hard = true; B.spring = true; A.bare = true;
  parts.filter(p => p.name !== last && soft.some(n => p.name === n || n.endsWith("*") && p.name.startsWith(n.slice(0, -1)))).forEach(p => { p.ease = .2; p.grip = "-"; /* grips nowhere */ p.holes = p.holes.map(g => { const x = g.map(v => v[0]), y = g.map(v => v[1]), w = Math.max(...x) - Math.min(...x), k = Math.max(...y) - Math.min(...y); if(g.length !== 4 || Math.abs(Math.max(w, k) - SW) > .05) return g; const e = w > k ? 0 : 1, m = (Math.min(...(e ? y : x)) + Math.max(...(e ? y : x))) / 2;
    return g.map(v => { const o = v.slice(); o[e] += Math.sign(v[e] - m) * .25; return o; }); }); });   /* they pass over the teeth */
}
/* a propeller on an x strip: the strip turns in the plate in front of xw (its washer is at xw), the propeller and the spinner sit at xp */
function propUnit(parts, moves, key, xp, xw, cy, ze, R, n, t){
  const blades = Array.from({length:n}, (_, i) => { const a = PI / 2 + i * 2 * PI / n; return tap([-ze, cy], 4.5, [-ze + R * Math.cos(a), cy + R * Math.sin(a)], 2.6); });
  parts.push({name:"PR" + key, outer:outerOf(U(...blades, circle(-ze, cy, RQ + .8, 28))), holes:[sqX(ze, cy, t)], t, pos:[xp, 0, 0], rot:V, mat:"wood2", marks:[{k:"circle", x:-ze, y:cy, r:RQ - .5, lw:.5}], move:key});
  parts.push({name:"SN" + key, outer:circle(-ze, cy, RQ, 24), holes:[sqX(ze, cy, t)], t, pos:[xp + t, 0, 0], rot:V, mat:"wood", move:key});
  parts.push({name:"WS" + key, outer:circle(-ze, cy, RQ, 24), holes:[sqX(ze, cy, t)], t, pos:[xw, 0, 0], rot:V, mat:"wood", move:key});
  parts.push(stripX("SX" + key, xw - 1.2, xp + 2 * t + 2.4, cy, ze, t, key));
  moves[key] = {origin:[0, cy, ze], axis:"x", spin:true};
}

/* ================================ NIGHT LIGHTS ================================ */
/* a frame of scene layers standing in the slots of a base (two cheeks, a top, two skirts); the back layer glows;
   a name board in front hinges down on two tongues in round holes of the cheeks */
function frame(kind, W){
  const hw = W / 2, m = Math.max(6, W * .07), mb = Math.max(9, W * .12), plinth = rect(-W * .32, 0, W * .64, mb + 2);
  const archF = (w, h, y0) => [[-w / 2, y0], [w / 2, y0], ...arc(0, h - w / 2, w / 2, 0, PI, 24)];
  let Hf, outer, win;
  switch(kind){
    case "gothic": {
      Hf = W * 1.35; const pt = (w, y0, top) => { const sh = top - w * .75, h = top - sh, R = ((w / 2) * (w / 2) + h * h) / w; const ar = arc(w / 2 - R, sh, R, 0, Math.atan2(h, R - w / 2), 14), al = arc(-w / 2 + R, sh, R, PI - Math.atan2(h, R - w / 2), PI, 14); return [[-w / 2, y0], [w / 2, y0], ...ar, ...al]; };
      outer = pt(W, 0, Hf); win = pt(W - 2 * m, mb, Hf - m * 1.6); break; }
    case "round": Hf = W; outer = outerOf(U(circle(0, hw, hw, 64), plinth)); win = circle(0, hw + mb * .3, hw - m - mb * .3, 56); break;
    case "rect": Hf = W * 1.2; outer = rrect(-hw, 0, W, Hf, 6); win = rrect(-hw + m, mb, W - 2 * m, Hf - mb - m, 3); break;
    case "rocket": {
      Hf = W * 1.45; const bw = W * .72;
      outer = outerOf(U(rect(-bw / 2, 0, bw, Hf * .62), ...arc(0, 0, 1, 0, 1, 1).slice(0, 0), [[-bw / 2, Hf * .62 - .5], [bw / 2, Hf * .62 - .5], [bw * .3, Hf * .86], [0, Hf], [-bw * .3, Hf * .86]],
        [[-bw / 2 + .5, Hf * .3], [-hw, 0], [-bw / 2 + .5, 0]], [[bw / 2 - .5, Hf * .3], [hw, 0], [bw / 2 - .5, 0]]));
      win = circle(0, Hf * .5, bw / 2 - m, 48); break; }
    case "castle": {
      Hf = W * 1.15; const n = 5, cw = W / (2 * n - 1), p = [[-hw, 0], [hw, 0]];
      for(let i = 2 * n - 2; i >= 0; i--){ const x0 = -hw + i * cw, top = i % 2 ? Hf - cw * .8 : Hf; p.push([x0 + cw, top], [x0, top]); }
      outer = p; win = archF(W - 2 * m, Hf - cw - m * .6, mb); break; }
    case "house": Hf = W * 1.2; outer = [[-hw, 0], [hw, 0], [hw, Hf * .62], [0, Hf], [-hw, Hf * .62]];
      win = [[-hw + m, mb], [hw - m, mb], [hw - m, Hf * .62 - m * .3], [0, Hf - m * 1.5], [-hw + m, Hf * .62 - m * .3]]; break;
    case "hex": { Hf = W * .95; const R = hw, cy = Hf / 2, hx = (r, c) => Array.from({length:6}, (_, i) => [Math.cos(i * PI / 3) * r, c + Math.sin(i * PI / 3) * r * (Hf / W)]);
      outer = outerOf(U(hx(R, cy), plinth)); win = hx(R - m * 1.25, cy + mb * .25); break; }
    case "oval": Hf = W * 1.2; outer = outerOf(U(ell(0, Hf / 2, hw, Hf / 2, 0, 64), plinth)); win = ell(0, Hf / 2 + mb * .3, hw - m, Hf / 2 - m - mb * .3, 0, 56); break;
    case "spikes": {
      Hf = W * 1.25; const base = archF(W, Hf, 0), sp = [];
      for(let i = 1; i < 8; i++){ const a = PI * i / 8, c = [Math.cos(a) * hw, Hf - hw + Math.sin(a) * hw], q = W * .05;
        sp.push([[c[0] - Math.sin(a) * q - Math.cos(a), c[1] + Math.cos(a) * q - Math.sin(a)], [c[0] + Math.cos(a) * q * 2.4, c[1] + Math.sin(a) * q * 2.4], [c[0] + Math.sin(a) * q - Math.cos(a), c[1] - Math.cos(a) * q - Math.sin(a)]]); }
      outer = outerOf(U(base, ...sp)); win = archF(W - 2 * m, Hf - m, mb); Hf = Hf + W * .12; break; }
    default: Hf = W * 1.25; outer = archF(W, Hf, 0); win = archF(W - 2 * m, Hf - m, mb);
  }
  return {Hf, outer, win, m, mb};
}
/* scene pieces, in window units: X 0..1 across the window, Y up from its bottom (the same unit) */
const ridge = (r, h, amp, n, sharp) => { const p = [[-.1, -.3]]; for(let i = 0; i <= n; i++){ const x = -.05 + i * 1.1 / n; p.push([x, h + (i % 2 ? amp * (.6 + r() * .5) : amp * r() * .25) * (sharp ? 1 : .6)]); } p.push([1.1, -.3]); return p; };
const wave = (h, amp, ph, k) => { const p = [[-.1, -.3]]; for(let i = 0; i <= 40; i++){ const x = -.05 + i * 1.1 / 40; p.push([x, h + amp * Math.sin(ph + x * k * 2 * PI)]); } p.push([1.1, -.3]); return p; };
const pine = (x, y, h, w) => [[x - w * .08, y - .05], [x + w * .08, y - .05], [x + w * .08, y + h * .12], [x + w / 2, y + h * .12], [x + w * .22, y + h * .45], [x + w * .36, y + h * .45], [x + w * .12, y + h * .75], [x + w * .22, y + h * .75], [x, y + h], [x - w * .22, y + h * .75], [x - w * .12, y + h * .75], [x - w * .36, y + h * .45], [x - w * .22, y + h * .45], [x - w / 2, y + h * .12], [x - w * .08, y + h * .12]];
const roundTree = (x, y, h, w) => [rect(x - w * .07, y - .05, w * .14, h * .5), ell(x, y + h * .62, w / 2, h * .38, 0, 24)];
const house = (x, y, w, h) => [[x - w / 2, y - .05], [x + w / 2, y - .05], [x + w / 2, y + h], [x, y + h + w * .45], [x - w / 2, y + h]];
const SCENES = {
  mountains:{frame:"arch", sky:"moon", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.08 + .36 * d);
    const out = [ridge(r, h, A * (.12 + .18 * d), 5 + Math.round(r() * 3), true)];
    if(k === 0){ out.push(pine(.12, h * .5, A * .3, .14), pine(.86, h * .5, A * .36, .16), pine(.75, h * .4, A * .22, .1)); }
    if(k === n - 1) out.push(...[.3, .62].map(x => [[x - .07, h + A * .2], [x, h + A * .36], [x + .07, h + A * .2]]).map(p => [[p[0][0], -.3], ...p, [p[2][0], -.3]]));
    return out; }},
  forest:{frame:"gothic", sky:"moon", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.06 + .14 * d), out = [wave(h, .015, r() * 6, 1.5)];
    const cnt = 2 + Math.round(d * 4), tH = A * (.55 - .25 * d);
    for(let i = 0; i < cnt; i++){ const x = (i + .5) / cnt + (r() - .5) * .08; if(k === 0 && x > .3 && x < .7) continue; out.push(pine(x, h, tH * (.8 + r() * .35), .2 - .08 * d)); }
    if(k === 0) out.push(...deer(.5, h, .22));
    return out; }},
  sea:{frame:"round", sky:"moon", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.1 + .2 * d), out = [wave(h, .02 + .01 * (1 - d), r() * 6, 3 + k)];
    if(k === Math.min(1, n - 1)) out.push([[.3, h + .02], [.52, h + .02], [.48, h - .04], [.34, h - .04]], [[.41, h + .02], [.41, h + .3], [.43, h + .3], [.43, h + .02]], [[.4, h + .06], [.4, h + .28], [.28, h + .07]], [[.44, h + .07], [.44, h + .24], [.53, h + .08]]);
    if(k === n - 1) out.push([[.72, h - .1], [.88, h - .1], [.86, h + .05], [.74, h + .05]], [[.77, h], [.83, h], [.815, h + .3], [.785, h + .3]], [[.775, h + .3], [.825, h + .3], [.8, h + .35]]);
    return out; }},
  city:{frame:"rect", sky:"moon", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.04 + .08 * d), out = [rect(-.1, -.3, 1.2, h + .3)];
    if(k === 0){ out.push(...roundTree(.12, h, A * .25, .14), ...roundTree(.88, h, A * .3, .16), rect(.48, h - .05, .02, A * .3), ell(.49, h + A * .3, .04, .025)); return out; }
    let x = -.05; while(x < 1.05){ const w = .1 + r() * .12, bh = A * (.25 + .45 * d) * (.6 + r() * .6); let b = rect(x, -.1, w, bh + h + .1);
      const wins = []; for(let yy = h + .05; yy < h + bh - .06; yy += .07) for(let xx = x + .025; xx < x + w - .04; xx += .045) if(r() < .55) wins.push(rect(xx, yy, .022, .035));
      out.push(outerOf(b)); if(wins.length) out.wins = (out.wins || []).concat(wins); x += w + .015; }
    return out; }},
  space:{frame:"rocket", sky:"stars", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.06 + .16 * d);
    const out = [D(wave(h, .015, r() * 5, 2), ...[.25, .7].map(x => ell(x, h + .01, .07, .025)))];
    if(k === 0) out.push(...rocket(.72, h, A * .38));
    if(k === Math.min(1, n - 1) && n > 1) out.push(...astro(.25, h, A * .2));
    if(k === n - 1) out.push(circle(.3, h + .02, .16, 36), [[.05, h + .05], [.55, h + .12], [.55, h + .09], [.05, h + .02]]);
    return out.map(g => isRing(g) ? g : outerOf(g)); }},
  castle:{frame:"castle", sky:"moon", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.06 + .2 * d), out = [wave(h, .03, r() * 6, 1)];
    if(k === 0) out.push(ell(.1, h, .12, .08), ell(.9, h, .14, .1), ell(.25, h - .02, .1, .06));
    if(k === Math.min(1, n - 1)) out.push(...castle(.5, h + .02, .5, A * .45));
    return out; }},
  farm:{frame:"house", sky:"moon", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.05 + .2 * d), out = [wave(h, .02, r() * 6, 1)];
    if(k === 0){ for(let x = .04; x < 1; x += .12) out.push(rect(x, -.1, .03, h + .2)); out.push(rect(-.1, h + .06, 1.2, .025), rect(-.1, h + .13, 1.2, .025)); }
    if(k === Math.min(1, n - 1)){ out.push(house(.38, h, .3, .18), rect(.58, h - .05, .1, .34), ell(.63, h + .29, .05, .05)); }
    if(k === n - 1 && n > 2){ out.push(rect(.84, h - .05, .03, .3), ...[0, 1, 2, 3].map(i => rotP([[.855, h + .29], [.855 + .14, h + .31], [.855 + .14, h + .27]], .855, h + .29, i * PI / 2 + .3))); }
    return out; }},
  winter:{frame:"hex", sky:"snow", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.07 + .2 * d), out = [wave(h, .025, r() * 6, 1.2)];
    if(k === 0) out.push(circle(.24, h + .07, .1, 30), circle(.24, h + .22, .07, 26), circle(.24, h + .32, .05, 22), [[.18, h + .23], [.06, h + .3], [.07, h + .32], [.2, h + .26]]);
    if(k > 0 || n === 1) for(let i = 0; i < 2 + k; i++) out.push(pine(.55 + i * .15 * (1 - d * .4) - d * .2, h, A * (.4 - .15 * d), .18 - .05 * d));
    return out; }},
  safari:{frame:"oval", sky:"sun", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.05 + .14 * d), out = [wave(h, .012, r() * 6, 1)];
    if(k === 0) for(let x = .02; x < 1; x += .06) out.push([[x, h - .02], [x + .015, h + .06 + r() * .05], [x + .03, h - .02]]);
    if(k === Math.min(1, n - 1)) out.push(...giraffe(.32, h, A * .5));
    if(k === n - 1){ out.push(rect(.7, h - .05, .025, A * .3), ell(.71, h + A * .32, .2, .045), ell(.6, h + A * .3, .1, .03)); }
    return out; }},
  dino:{frame:"spikes", sky:"sun", layer:(k, n, r, A) => { const d = n > 1 ? k / (n - 1) : 0, h = A * (.05 + .14 * d), out = [wave(h, .02, r() * 6, 1)];
    if(k === 0){ out.push(...fern(.1, h, .25), ...fern(.88, h, .3)); }
    if(k === Math.min(1, n - 1)) out.push(...sauro(.45, h, .5));
    if(k === n - 1){ out.push([[.55, h - .05], [.72, h + A * .38], [.8, h + A * .38], [1.05, h - .05]], ell(.8, h + A * .48, .06, .05), ell(.86, h + A * .56, .07, .055)); }
    return out; }}
};
function deer(x, y, s){ return [ell(x, y + s * .55, s * .32, s * .16), rect(x - s * .25, y - .05, s * .06, s * .55), rect(x + s * .18, y - .05, s * .06, s * .55), tap([x + s * .25, y + s * .62], s * .06, [x + s * .38, y + s * .95], s * .05), ell(x + s * .45, y + s * .97, s * .1, s * .06), [[x + s * .38, y + s], [x + s * .3, y + s * 1.35], [x + s * .34, y + s * 1.35], [x + s * .42, y + s * 1.04]], [[x + s * .44, y + s], [x + s * .5, y + s * 1.3], [x + s * .54, y + s * 1.3], [x + s * .48, y + s]]]; }
function rocket(x, y, h){ const w = h * .28; return [rect(x - w / 2, y - .05, w, h * .72), [[x - w / 2, y + h * .7], [x + w / 2, y + h * .7], [x, y + h]], [[x - w / 2, y + h * .25], [x - w * 1.1, y - .03], [x - w / 2, y - .03]], [[x + w / 2, y + h * .25], [x + w * 1.1, y - .03], [x + w / 2, y - .03]]]; }
function astro(x, y, h){ return [circle(x, y + h * .82, h * .18, 24), rrect(x - h * .2, y + h * .3, h * .4, h * .4, h * .08), rect(x - h * .18, y - .05, h * .14, h * .4), rect(x + h * .04, y - .05, h * .14, h * .4), rect(x - h * .38, y + h * .42, h * .2, h * .1)]; }
function castle(x, y, w, h){ const p = [rect(x - w * .3, y - .1, w * .6, h * .55)];
  [[-.36, .85], [.36, .85], [0, 1]].forEach(([dx, hh]) => { const cx = x + dx * w, tw = w * .16; p.push(rect(cx - tw / 2, y - .1, tw, h * hh), [[cx - tw * .7, y + h * hh - .01], [cx + tw * .7, y + h * hh - .01], [cx, y + h * hh + tw * 1.3]]); });
  p.push(rect(x - .004, y + h + w * .2, .008, h * .15), [[x + .004, y + h * 1.13 + w * .2], [x + .07, y + h * 1.09 + w * .2], [x + .004, y + h * 1.05 + w * .2]]);
  return [outerOf(D(U(...p), archG(x, y - .1, w * .14, h * .32)))]; }
const archG = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], ...arc(x, y + h - w / 2, w / 2, 0, PI, 12)];
function giraffe(x, y, h){ const s = h; return [ell(x, y + s * .5, s * .22, s * .1, .1), rect(x - s * .18, y - .05, s * .04, s * .5), rect(x - s * .1, y - .05, s * .04, s * .48), rect(x + s * .08, y - .05, s * .04, s * .48), rect(x + s * .15, y - .05, s * .04, s * .48), tap([x + s * .15, y + s * .55], s * .05, [x + s * .3, y + s * .95], s * .035), ell(x + s * .34, y + s * .96, s * .08, s * .035, -.3), rect(x + s * .28, y + s * .99, s * .015, s * .06)]; }
function fern(x, y, h){ const p = [tap([x, y - .05], .01, [x + h * .2, y + h], .006)]; for(let i = 1; i < 6; i++){ const q = i / 6, cx = x + h * .2 * q, cy = y + h * q; p.push(tap([cx, cy], .008, [cx - h * .3 * (1 - q * .6), cy + h * .05], .005), tap([cx, cy], .008, [cx + h * .28 * (1 - q * .6), cy + h * .12], .005)); } return p; }
function sauro(x, y, w){ return [ell(x, y + w * .3, w * .3, w * .15), tap([x + w * .2, y + w * .35], w * .07, [x + w * .42, y + w * .85], w * .04), ell(x + w * .46, y + w * .87, w * .07, w * .04), tap([x - w * .2, y + w * .3], w * .08, [x - w * .7, y + w * .15], w * .015), rect(x - w * .2, y - .05, w * .08, w * .3), rect(x + w * .14, y - .05, w * .08, w * .3)]; }
function sky(kind, A, r){
  const h = [], top = A * .9;
  if(kind === "moon" || kind === "snow") h.push(crescent(.78, top - .12, .09));
  if(kind === "sun") h.push(circle(.72, top - .2, .13, 40));
  const n = kind === "stars" ? 9 : 5;
  for(let i = 0; i < n; i++){ const x = .1 + r() * .55, y = top - .05 - r() * A * .25; h.push(kind === "snow" ? star(x, y, .03, .012, 6, 0) : star(x, y, .028, .012, 5, PI / 2)); }
  if(kind === "stars") h.push(circle(.75, top - .15, .08, 30));
  return h;
}
function kitLamp(o){
  const t = +o.ply || 3, W = +o.W || 100, n = Math.max(3, Math.min(6, +o.layers || 3)), sc = SCENES[o.scene] || SCENES.mountains;
  const F = frame(sc.frame, W), parts = [], moves = {}, r = rng((o.scene || "m").length * 131 + n);
  const g = Math.max(4.4, W * .045), wb = bb(F.win), ww = wb.x1 - wb.x0, A = (wb.y1 - wb.y0) / ww;
  const toMM = p => p.map(([x, y]) => [wb.x0 + x * ww, wb.y0 + y * ww]);
  const tabX = Math.min(W * .2, W / 2 - 8), tabs = [[-tabX - 4, -tabX + 4], [tabX - 4, tabX + 4]];
  const outer = outerOf(U(F.outer, ...tabs.map(([a, b]) => rect(a, -t, b - a, t + .5))));
  const zFront = 0, zOf = k => zFront - k * (t + g);
  const slots = [], WD = 4.3;   /* wood kept round every cut */
  const winS = D(F.win, band(outer, WD));
  /* scene layers, front (k = 0) to back; the last plate glows with the sky cut out of it */
  for(let k = 0; k <= n; k++){
    const zk = zOf(k), back = k === n;
    let holes;
    if(back) holes = spaced(sky(sc.sky, A, r).map(toMM).filter(h => bb(h).y1 < wb.y1 - 2 && bb(h).x0 > wb.x0 + 2 && bb(h).x1 < wb.x1 - 2), outer, [], WD);
    else {
      /* the scene's silhouettes grow by half the wood width, so thin bits (trunks, legs, masts) stay at least WD wide */
      const sol = sc.layer(k, n, r, A), wins = sol.wins || [];
      holes = joinNear(rings(D(winS, dilate(U(...sol.map(toMM)), WD / 2 + .05))), winS, WD);
      if(wins.length) holes = holes.concat(spaced(wins.map(toMM).filter(h => h.every(p => inPoly(p, F.win))), outer, holes, WD));
    }
    parts.push({name:back ? "GL" : "LY" + k, outer, holes, t, pos:[0, 0, zk], mat:back ? "glow" : (k % 2 ? "wood2" : "wood"), marks:[]});
    tabs.forEach(([a, b]) => slots.push(rect(a - .1, -zk - t - .1, b - a + .2, t + .2)));
  }
  /* the base: top plate between two cheeks, skirts front and back; the name board hinges at the front */
  const hx = W / 2 + 1.5, zBack = zOf(n) - t - WD, zp = zFront + t + 2, zFr = zp + t + 5, bh = Math.max(14, W * .13), yh = 3.5;
  const D0 = zFr - zBack, zf1 = Math.min(zFr - D0 * .2, zp + t / 2 - holeT(t) - WD - .2), ct = [[zBack + t + WD + .2, zBack + t + WD + 8.2], [zf1 - 8, zf1]];   /* the top's tabs clear of the skirts and the hinge */
  const top = {name:"TP", outer:outerOf(U(rect(-hx, -zFr + t, 2 * hx, D0 - 2 * t), ...ct.map(([a, b]) => rect(-hx - t, -b, 2 * hx + 2 * t, b - a)))), holes:slots, t, pos:[0, -t, 0], rot:H, mat:"wood2"};
  parts.push(top);
  const skirt = z0 => outerOf(U(rect(-hx, -bh, 2 * hx, bh - t - .4), rect(-hx - t, -bh * .7, 2 * hx + 2 * t, bh * .35)));
  const chHoles = [...ct.map(([a, b]) => rect(-b - .1, -t - .1, b - a + .2, t + .2)), ...[zFr - t, zBack].map(zz => rect(-zz - t - .1, -bh * .7 - .1, t + .2, bh * .35 + .2)), circle(-(zp + t / 2), yh, holeT(t), 18)];
  const chFront = yh + holeT(t) + 4;
  const cE = WD, cw = Math.min(D0 * .45, 20) + cE;   /* the cheeks reach cE past the skirts, so the skirts' slots are closed holes */
  const cheek = outerOf(U(rect(-zFr - cE, -bh, D0 + 2 * cE, bh + WD),   /* a lip WD above the top keeps its slots closed */
    rrect(-zFr - cE, -bh, cw, bh + chFront, 3), [[-zFr - cE + cw - 1, 0], [-zFr - cE + cw - 1, chFront - 2], [-zFr - cE + cw + 8, 0]]));
  const nameTxt = o.text || word(o, LAMPWORD[o.scene] || LAMPWORD.mountains);
  [[hx, "r"], [-hx - t, "l"]].forEach(([x, sd]) => parts.push({name:"CK" + sd, outer:cheek, holes:chHoles, t, pos:[x, 0, 0], rot:V, mat:"wood"}));
  parts.push({name:"SF", outer:skirt(), holes:[], t, pos:[0, 0, zFr - t], mat:"wood", marks:[{k:"line", pts:[[-hx + 4, -bh * .5], [hx - 4, -bh * .5]], lw:.4}]});
  parts.push({name:"SB", outer:outerOf(D(skirt(), rect(-3.5, -bh - 1, 7, 7))), holes:[], t, pos:[0, 0, zBack], mat:"wood"});
  /* the name board: hangs on two 5 mm tongues in the cheeks, folds down forward */
  const ph = Math.max(F.mb + 6, W * .2), pw = W - 1;
  const board = outerOf(U(rrect(-pw / 2, 1, pw, ph, 3), rect(-hx - t - 1, 1, 2 * (hx + t + 1), 5)));
  parts.push({name:"NB", outer:board, holes:[], t, pos:[0, 0, zp], mat:"wood2",
    marks:[{k:"rect", x:-pw / 2 + 2.5, y:3.5, w:pw - 5, h:ph - 5, r:2, lw:.5}], engrave:{text:nameTxt, x:0, y:1 + ph / 2 + .5, size:textSize(nameTxt, pw * .62, ph * .45)}, move:"board"});
  moves.board = {origin:[0, yh, zp + t / 2], axis:"x", open:1.35};
  const glow = {warm:0xffb35c, moon:0xbcd6ff, rose:0xff9ab8, mint:0x9fffd6}[o.light] || 0xffb35c;
  return {parts, extras:[], moves, light:{color:glow, pos:[0, F.Hf * .35, zOf(n) + t + g * .5]}, size:{w:W + 2 * t + 3, h:F.Hf + bh, d:D0 + 8}, cam:{}};
}
const LAMPWORD = {
  mountains:{en:"MOUNTAINS", fi:"VUORET", ru:"ГОРЫ", uk:"ГОРИ"}, forest:{en:"FOREST", fi:"METSÄ", ru:"ЛЕС", uk:"ЛІС"}, sea:{en:"SEA", fi:"MERI", ru:"МОРЕ", uk:"МОРЕ"},
  city:{en:"CITY", fi:"KAUPUNKI", ru:"ГОРОД", uk:"МІСТО"}, space:{en:"SPACE", fi:"AVARUUS", ru:"КОСМОС", uk:"КОСМОС"}, castle:{en:"CASTLE", fi:"LINNA", ru:"ЗАМОК", uk:"ЗАМОК"},
  farm:{en:"FARM", fi:"MAATILA", ru:"ФЕРМА", uk:"ФЕРМА"}, winter:{en:"WINTER", fi:"TALVI", ru:"ЗИМА", uk:"ЗИМА"}, safari:{en:"SAFARI", fi:"SAFARI", ru:"САФАРИ", uk:"САФАРІ"},
  dino:{en:"DINO", fi:"DINO", ru:"ДИНО", uk:"ДИНО"}
};

/* ================================ CHRISTMAS TREES ================================ */
/* two halves slotted across each other; their cross-shaped trunk turns in a round hole of the stand, held below by a washer with a cross hole;
   a star on a post of the back half glows with the light */
function treeOutline(style, n, ht, wt, y0, tw, r){
  const p = [], hwb = wt / 2, dy = ht / (n + .35);
  if(style === "modern") return [[-tw / 2, y0 - 1], [-hwb, y0], [0, y0 + ht], [hwb, y0], [tw / 2, y0 - 1]];
  /* right side going up, tier by tier, then the left side mirrored */
  const right = [];
  for(let i = 0; i < n; i++){
    const yb = y0 + i * dy, w = hwb * (1 - i / (n + .55)), wi = w * (style === "pine" ? .5 : .58);
    const wn = hwb * (1 - (i + 1) / (n + .55)) * (style === "pine" ? .5 : .58);
    if(style === "pine"){ const k = 4; for(let j = 0; j <= k; j++){ const q = j / k; right.push([w - (w - wn) * q + (j % 2 ? -w * .08 : 0), yb + dy * q * .9 + (j % 2 ? dy * .1 : 0)]); } }
    else if(style === "spiral"){ const sh = (i % 2 ? .08 : -.04) * hwb; right.push([w + sh, yb], [w * .78 + sh, yb + dy * .2], [wi, yb + dy * .45]); }
    else if(style === "hearts" || style === "garland"){ right.push(...arc(w - dy * .18, yb + dy * .18, dy * .18, -PI / 2, PI * .1, 5), [wi, yb + dy * .55]); }
    else if(style === "candles"){ right.push([w, yb], [w, yb + dy * .12], [w - 1.5, yb + dy * .12], [w - 1.5, yb + dy * .28], [w - 4.5, yb + dy * .28], [w - 4.5, yb + dy * .12], [w * .85, yb + dy * .1], [wi, yb + dy * .5]); }
    else right.push([w, yb], [w * .9, yb + dy * .08], [wi, yb + dy * .5]);
    if(i === n - 1) right.push([0, y0 + ht]);
  }
  const rp = [[tw / 2, y0 - 1], [tw / 2, y0], ...right.filter(q => q[0] > 0)];
  return [...rp, [0, y0 + ht], ...rp.slice().reverse().map(([x, y]) => [-x, y])].filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > .05);
}
function kitTree(o){
  const t = +o.ply || 3, Ht = +o.H || 200, n = Math.max(3, Math.min(6, +o.tiers || 4)), style = o.style || "balls", r = rng(style.length * 71 + n);
  const tw = Math.max(13, Ht * .07), Bh = Math.max(24, Ht * .13), R = Math.max(12, Ht * .075), hp = 11;
  const ytp = Bh - 2 * t - 1, yTb = Bh + 5, ht = Ht - yTb - R * 1.6 - hp * .5, wt = ht * .72, ytip = yTb + ht;
  const yTrunk0 = ytp - t - 1 - 3.5, tn = tw - 1.2, yHub = ytp - .8, rHub = Math.hypot(tn / 2, t / 2) + 2.5;
  const parts = [], moves = {};
  let shape = U(treeOutline(style, n, ht, wt, yTb, tw, r), rect(-tn / 2, yTrunk0, tn, yTb - yTrunk0 + 2), rect(-tw / 2, yHub + t, tw, yTb - yHub - t + 2), rect(-tw / 2 - 6, ytp + t, tw + 12, yTb - ytp - t + 1));   /* a shoulder rests on the stand's top; .6 mm a side narrower under the round hub: the hub goes up to that step, the ring up to the hub */
  const yMid = (yTrunk0 + ytip) / 2;
  /* ornaments: holes (lights shine through) and engraving */
  const base = main(shape), testPart = {outer:base.outer, holes:[]};
  const orn = [], mk = [];
  const free = (x, y, rr) => { const re = rr * 1.35, w = 4.4;   /* 4 mm of wood round every ornament (stars and snowflakes reach 1.35 r) */
    return Math.abs(x) > t / 2 + .1 + re + w && inside([x, y], testPart, re + w) && orn.every(q => Math.hypot(q[0] - x, q[1] - y) > q[2] * 1.35 + re + w); };
  const ornR = Math.max(3, ht * .025), dy = ht / (n + .35);
  for(let i = 0; i < n; i++){
    const yb = yTb + i * dy, w = wt / 2 * (1 - i / (n + .55));
    for(const fx of [.62, .3, -.3, -.62]){
      const x = fx * w, y = yb + dy * (.25 + r() * .3);
      if(free(x, y, ornR)) orn.push([x, y, ornR]);
    }
  }
  const holeOf = (x, y, rr, j) => style === "stars" ? star(x, y, rr * 1.35, rr * .6, 5, PI / 2) : style === "hearts" ? heart(x, y, rr * 1.2) : style === "snow" ? star(x, y, rr * 1.3, rr * .45, 6, 0)
    : style === "modern" ? (j % 2 ? [[x - rr, y - rr * .8], [x + rr, y - rr * .8], [x, y + rr]] : [[x - rr * .9, y], [x, y - rr * .9], [x + rr * .9, y], [x, y + rr * .9]])
    : style === "deer" ? (j % 3 ? circle(x, y, rr * .7, 16) : star(x, y, rr * 1.3, rr * .55, 5, PI / 2)) : circle(x, y, rr, 20);
  const holes = orn.map(([x, y, rr], j) => holeOf(x, y, rr, j));
  /* engraved garlands, snow caps, spiral, candles' flames */
  for(let i = 0; i < n; i++){
    const yb = yTb + i * dy, w = wt / 2 * (1 - i / (n + .55)), wi = w * .58;
    if(style === "garland" || style === "balls"){ const pts = []; for(let j = 0; j <= 12; j++){ const q = j / 12, x = -wi + 2 * wi * q; pts.push([x, yb + dy * .5 - Math.sin(q * PI) * dy * .22]); } mk.push({k:"line", pts, lw:style === "garland" ? .9 : .5}); if(style === "garland") pts.filter((_, j) => j % 3 === 1).forEach(([x, y]) => mk.push({k:"circle", x, y, r:1.4, fill:true})); }
    if(style === "snow"){ mk.push({k:"line", pts:[[-w * .85, yb + dy * .1], [-w * .5, yb + dy * .16], [-w * .2, yb + dy * .08], [w * .2, yb + dy * .16], [w * .55, yb + dy * .08], [w * .85, yb + dy * .1]], lw:.8}); }
    if(style === "candles") [1, -1].forEach(sg => { const x = sg * (w - 3), y = yb + dy * .28; mk.push({k:"poly", pts:[[x - 1.2, y + 1], [x, y + 4.5], [x + 1.2, y + 1]], fill:true}); });
    if(style === "pine") mk.push({k:"line", pts:[[0, yb + dy * .1], [-w * .5, yb + dy * .4]], lw:.5}, {k:"line", pts:[[0, yb + dy * .1], [w * .5, yb + dy * .4]], lw:.5});
  }
  if(style === "spiral"){ const pts = []; for(let j = 0; j <= 60; j++){ const q = j / 60, y = yTb + ht * q * .92, w = wt / 2 * (1 - q) * .8; pts.push([Math.sin(q * PI * 2 * (n - .5)) * w, y + Math.cos(q * PI * 2 * (n - .5)) * 2]); } mk.push({k:"line", pts, lw:.9}); }
  if(style === "modern") mk.push({k:"line", pts:[[-wt * .35, yTb + ht * .3], [wt * .3, yTb + ht * .45]], lw:.6}, {k:"line", pts:[[-wt * .2, yTb + ht * .62], [wt * .18, yTb + ht * .7]], lw:.6});
  if(style === "deer"){ const s = Math.min(wt * .14, 18); mk.push(...deerMarks(wt * .18, yTb + dy * .2, s), ...deerMarks(-wt * .18, yTb + dy * .2, -s)); }
  mk.push({k:"line", pts:[[0, yTb - 1], [0, yTrunk0 + 2]], lw:.4});
  /* A (front-back plate, XY) has a slot from the top, B (YZ) from the bottom; B carries the star's post */
  const outerA = outerOf(D(base.outer, rect(-t / 2 - .05, yMid, t + .1, 1e3)));
  const outerB = outerOf(D(U(base.outer, rect(-6, ytip - 4, 12, hp + 4)), rect(-t / 2 - .05, yMid - 1e3, t + .1, 1e3), rect(-t / 2 - .05, ytip + hp / 2, t + .1, 1e3)));
  const holesB = holes.map(h => h.map(([x, y]) => [-x, y])).filter(h => h.every(([x]) => Math.abs(x) > t / 2 + 2));
  parts.push({name:"TA", outer:outerA, holes:holes.filter(h => h.every(([x, y]) => !(Math.abs(x) < t / 2 + 2 && y > yMid))), t, pos:[0, 0, -t / 2], mat:"wood", marks:mk, move:"turn"});
  parts.push({name:"TB", outer:outerB, holes:holesB, t, pos:[-t / 2, 0, 0], rot:V, mat:"wood", marks:mk.map(q => Object.assign({}, q, q.pts ? {pts:q.pts.map(([x, y]) => [-x, y])} : {}, q.x !== undefined ? {x:-q.x} : {})), move:"turn"});
  /* the star: slotted from below onto B's post */
  const yc = ytip + hp / 2 + R * .5;
  const starO = outerOf(D(U(star(0, yc, R, R * .48, 5, PI / 2), rect(-5, ytip + hp / 2, 10, yc - ytip - hp / 2)), rect(-t / 2 - .05, yc - R - 2, t + .1, ytip + hp / 2 - (yc - R - 2))));
  parts.push({name:"SR", outer:starO, holes:[], t, pos:[0, 0, -t / 2], mat:"glow", marks:[{k:"poly", pts:star(0, yc, R * .62, R * .3, 5, PI / 2), lw:.5}], move:"turn"});
  /* the washer under the stand's top: a cross hole */
  const cross = outerOf(U(rect(-tn / 2 - .1, -t / 2 - .15, tn + .2, t + .3), rect(-t / 2 - .15, -tn / 2 - .1, t + .3, tn + .2)));
  parts.push({name:"HU", outer:circle(0, 0, rHub, 32), holes:[cross], t, pos:[0, yHub, 0], rot:H, mat:"wood", move:"turn"});
  parts.push({name:"WS", outer:circle(0, 0, rHub + 4, 32), holes:[cross.map(q => q.slice())], t, pos:[0, yHub - t, 0], rot:H, mat:"wood2", move:"turn"});
  moves.turn = {origin:[0, 0, 0], axis:"y", spin:true};
  /* the stand: front and back walls (XY), side walls between them on tabs through slots of the front and back (set one layer in),
     the top between the side walls, recessed by one layer, on tabs through slots of the side walls */
  const Bw = Math.max(tw + 34, wt * .5), Bd = Bw, hx = Bw / 2, hz = Bd / 2, xs = hx - t - 4.2;   /* side walls set in: 4 mm of wood outside their slots */
  const tc = Math.min(hz * .5, hz - t - 9.4), tz = [[-tc - 5, -tc + 5], [tc - 5, tc + 5]], ty = [[4.3, 9.3], [Bh - 9.3, Bh - 4.3]];
  const topP = outerOf(U(rect(-xs, -hz + t, 2 * xs, Bd - 2 * t), ...tz.map(([a, b]) => rect(-xs - t, a, 2 * (xs + t), b - a))));
  parts.push({name:"BT", outer:topP, holes:[circle(0, 0, rHub + .25, 32)], t, pos:[0, ytp, 0], rot:H, mat:"wood2"});
  const sideOuter = outerOf(U(rect(-hz + t, 0, Bd - 2 * t, Bh), ...ty.map(([a, b]) => rect(-hz, a, Bd, b - a))));
  const sideHoles = tz.map(([a, b]) => rect(a - .1, ytp - .1, b - a + .2, t + .2));
  [[xs, "r"], [-xs - t, "l"]].forEach(([x, sd]) => parts.push({name:"BS" + sd, outer:sideOuter, holes:sideHoles.map(h => h.slice()), t, pos:[x, 0, 0], rot:V, mat:"wood"}));
  const fbHoles = () => [...ty.map(([a, b]) => rect(xs - .1, a - .1, t + .2, b - a + .2)), ...ty.map(([a, b]) => rect(-xs - t - .1, a - .1, t + .2, b - a + .2))];
  const txt = o.text || word(o, {en:"MERRY XMAS", fi:"HYVÄÄ JOULUA", ru:"С НОВЫМ ГОДОМ", uk:"З НОВИМ РОКОМ"});
  const frontMarks = [{k:"rect", x:-xs + t, y:3, w:2 * (xs - t), h:Bh - 6, r:2, lw:.5}];
  if(style === "deer") frontMarks.push(...deerMarks(-hx * .5, 4, Math.min(Bh * .55, 14)));
  parts.push({name:"BF", outer:rect(-hx, 0, Bw, Bh), holes:fbHoles(), t, pos:[0, 0, hz - t], mat:"wood", marks:frontMarks,
    engrave:{text:txt, x:style === "deer" ? hx * .12 : 0, y:Bh / 2, size:textSize(txt, (xs - t) * 2 * (style === "deer" ? .62 : .85), Bh * .3)}});
  parts.push({name:"BK", outer:rect(-hx, 0, Bw, Bh), holes:[...fbHoles(), circle(0, Bh * .35, 4, 18)], t, pos:[0, 0, -hz], mat:"wood"});
  const glow = {warm:0xffb35c, moon:0xbcd6ff, rose:0xff9ab8, mint:0x9fffd6}[o.light] || 0xffb35c;
  return {parts, extras:[], moves, light:{color:glow, pos:[0, yc, R * .8]}, size:{w:Math.max(wt, Bw), h:yc + R, d:Math.max(wt, Bd)}, cam:{}};
}
function deerMarks(x, y, s){ const k = Math.sign(s) || 1; s = Math.abs(s); const X = v => x + k * v;
  return [{k:"line", pts:[[X(-s * .4), y], [X(-s * .35), y + s * .45], [X(s * .3), y + s * .45], [X(s * .35), y]], lw:.7}, {k:"line", pts:[[X(-s * .1), y], [X(-s * .12), y + s * .4]], lw:.7}, {k:"line", pts:[[X(s * .1), y], [X(s * .12), y + s * .4]], lw:.7},
    {k:"line", pts:[[X(s * .3), y + s * .45], [X(s * .45), y + s * .8], [X(s * .6), y + s * .78]], lw:.7}, {k:"line", pts:[[X(s * .45), y + s * .8], [X(s * .4), y + s * 1.05], [X(s * .3), y + s * 1.15]], lw:.6}, {k:"line", pts:[[X(s * .4), y + s * 1.05], [X(s * .55), y + s * 1.2]], lw:.6}]; }

/* ---------- registration ---------- */
window.STK = Object.assign(window.STK || {}, {dino:kitDino, plane:kitPlane, lamp:kitLamp, tree:kitTree});
STM.KINDS.lamp = {scene:["mountains", "forest", "sea", "city", "space", "castle", "farm", "winter", "safari", "dino"], layers:[3, 6, 3], W:[70, 200, 90, 5], light:["warm", "moon", "rose", "mint"], ply:["3", "2"]};
STM.KINDS.dino = {type:["rex", "tricera", "stego", "brachio", "raptor", "ptero", "ankylo", "spino", "parasaur", "diplo"], L:[140, 320, 200, 10], ply:["3", "2"]};
STM.KINDS.plane = {type:["bi", "mono", "jet", "liner", "sea", "glider", "heli", "freighter", "fighter", "stunt"], L:[140, 320, 200, 10], ply:["3", "2"]};
STM.KINDS.tree = {style:["balls", "stars", "snow", "spiral", "pine", "modern", "hearts", "garland", "candles", "deer"], H:[120, 300, 200, 10], tiers:[3, 6, 4], light:["warm", "moon", "rose", "mint"], ply:["3", "2"]};
/* old saved designs: the triceratops was "trike" (studio.js maps saved params through STM.legacy) */
STM.legacy = Object.assign(STM.legacy || {}, {dino:{type:DALIAS}});
})();
