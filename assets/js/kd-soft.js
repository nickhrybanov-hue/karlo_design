/* Karlo_design — KDSoft: every tab, shaft end, key and slot gets its rounding, so a part finds its place by hand
   (owner, Dec 28: «на всех пазах, во всех конструкциях, во всех механизмах мы используем скругление… особенно если это отверстия… чтобы хорошо деталька входила»).
   KDSoft.use(model) → the same kit, only for the cutting files, after KDTight and KDClick:
   · TAB, SHAFT, KEY: the corners of the end that comes out of the slot are round (up to R mm). Inside the slot the wood keeps its full width, the grip does not change;
   · OPEN SLOT (two plates pushed into each other): the corners of its mouth are round, it works like a funnel;
   · CLOSED SLOT: its two short ends are arcs OUTWARDS, like a keyway. Never inwards: the tab is a rectangle, a corner rounded inwards would hold it back. So nothing rubs in the corners;
     the long walls, which hold the part, stay straight. The wood round the slot stays ≥ WOOD mm, else the arc is flatter or left out.
   Gear teeth, pawls, notches and hooks are not touched: only what goes through a slot. part.hard = true: leave a part alone.
   KDSoft.poly(points, t) and KDSoft.hole(points, t) = the same for the fingers and slots of a box (box.js), without a model. */
(function(root){
"use strict";
const R = 1, BOW = .5, WOOD = 1.55, SLIM = 1.95, STEP = 4;   /* SLIM = beside a slot in a strip, a shaft with the slot of its key: there every tenth counts */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = v => Math.hypot(v[0], v[1]), area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const away = (P, x, y) => { let m = 1e9; P.forEach((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy)); }); return m; };
const clean = P => P.filter((p, i) => len(sub(p, P[(i + 1) % P.length])) > 1e-4);
/* is point i a square corner where the wood stands out (s = sign of the area)? */
const square = (P, i, s) => { const n = P.length, u = sub(P[i], P[(i + n - 1) % n]), v = sub(P[(i + 1) % n], P[i]), l = len(u) * len(v); return l > 1e-9 && s * (u[0] * v[1] - u[1] * v[0]) / l > .96; };
/* round the corners of the set I, each with the radius r(i); two on one short edge share it */
function cutCorners(P, I, r){
  const n = P.length, out = [];
  P.forEach((p, i) => { if(!I.has(i)){ out.push(p); return; } const a = P[(i + n - 1) % n], b = P[(i + 1) % n], la = len(sub(p, a)), lb = len(sub(p, b)), q = Math.min(r, la * (I.has((i + n - 1) % n) ? .4 : .8), lb * (I.has((i + 1) % n) ? .4 : .8)); if(q < .15){ out.push(p); return; }
    const u = sub(a, p).map(v => v / la), v = sub(b, p).map(x => x / lb), c = [p[0] + (u[0] + v[0]) * q, p[1] + (u[1] + v[1]) * q]; for(let k = 0; k <= STEP; k++){ const g = k * Math.PI / 2 / STEP; out.push([c[0] - v[0] * q * Math.cos(g) - u[0] * q * Math.sin(g), c[1] - v[1] * q * Math.cos(g) - u[1] * q * Math.sin(g)]); } });
  return out;
}
/* the edge i → i + 1 of the hole H becomes an arc outwards; others = outlines that must stay `wood` away */
function bow(H, i, others, wood){
  const a = H[i], b = H[(i + 1) % H.length], e = sub(b, a), l = len(e), s = area(H) > 0 ? 1 : -1, n = [s * e[1] / l, -s * e[0] / l], at = (k, h) => { const x = k * 2 - 1; return [a[0] + e[0] * k + n[0] * h * (1 - x * x), a[1] + e[1] * k + n[1] * h * (1 - x * x)]; };
  let h = Math.min(BOW, l * .2); for(; h >= .15; h -= .05) if([1, 2, 3, 4, 5].every(k => { const v = at(k / 6, h); return others.every(O => away(O, v[0], v[1]) >= wood); })) break; if(h < .15) return null;
  return [1, 2, 3, 4, 5].map(k => at(k / 6, h));
}
function insert(H, add){ return H.flatMap((p, i) => add.has(i) ? [p, ...add.get(i)] : [p]); }
/* the fingers of an outline: an end between two edges one plate deep → [corner, corner, a point in the middle of the finger] */
function fingers(P, s, t){
  const n = P.length, out = [], deep = l => Math.abs(l - t) < .35;
  P.forEach((p, i) => { const j = (i + 1) % n, b = P[j], w = len(sub(b, p)); if(w < 3 || !square(P, i, s) || !square(P, j, s)) return; const a = P[(i + n - 1) % n], c = P[(j + 1) % n]; if(deep(len(sub(p, a))) && deep(len(sub(b, c)))) out.push([i, j, [(a[0] + p[0] + b[0] + c[0]) / 4, (a[1] + p[1] + b[1] + c[1]) / 4]]); });
  return out;
}
function use(m){
  if(!m || !m.parts || !root.KDTight || m.soft) return m;
  const J = root.KDTight.check(m, {deep:true}).joints, C = new Map(), H = new Map(), mark = (M, k, i) => { if(!M.has(k)) M.set(k, new Set()); M.get(k).add(i); }, O = new Map(m.parts.map(p => { const P = clean(p.outer); return [p, {P, s:area(P) > 0 ? 1 : -1}]; }));
  J.forEach(j => {
    /* the part that goes in: square corners on the two side lines of its tab, on either side of the slotted plate */
    if(!j.A.hard && O.has(j.A)){ const {P, s} = O.get(j.A), d = j.along, l = len(d), D = [d[0] / l, d[1] / l], h = j.B.t || 3; P.forEach((q, i) => { const v = sub(q, j.at), u = v[0] * D[0] + v[1] * D[1], w = v[1] * D[0] - v[0] * D[1]; if(Math.abs(Math.abs(u) - j.len / 2) >= .3 || Math.abs(w) <= h / 2 - .45 || !square(P, i, s)) return; for(const o of [P[(i + 1) % P.length], P[(i + P.length - 1) % P.length]]){ const z = sub(o, j.at), a = z[0] * D[0] + z[1] * D[1], b = z[1] * D[0] - z[0] * D[1]; if(Math.abs(a - u) < .06 && Math.min(b, w) < .1 && Math.max(b, w) > -.1){ mark(C, j.A, i); break; } } }); }   /* its side line runs through the slot */
    if(j.B.hard || !O.has(j.B)) return;
    const N = j.nA, T = [-N[1], N[0]], [c, l, r] = j.hit[0], off = q => (q[0] - c[0]) * N[0] + (q[1] - c[1]) * N[1], up = q => (q[0] - j.spot[0]) * T[0] + (q[1] - j.spot[1]) * T[1], hi = (j.B.holes || []).findIndex(q => inP(q, j.spot[0], j.spot[1]));
    if(hi < 0){ const {P, s} = O.get(j.B), n = P.length, wall = q => Math.abs(off(q) - l) < .06 || Math.abs(off(q) - r) < .06;   /* the mouth of an open slot */
      P.forEach((q, i) => { if(!wall(q) || !square(P, i, s)) return; for(const o of [P[(i + 1) % n], P[(i + n - 1) % n]]) if(Math.abs(off(o) - off(q)) < .06 && Math.min(up(o), up(q)) < .1 && Math.max(up(o), up(q)) > -.1) mark(C, j.B, i); }); }
    else { const Q = j.B.holes[hi], n = Q.length, s = area(Q) > 0 ? 1 : -1; const T0 = Q.map(up); if(n > 24 || r - l > (j.A.t || 3) + 1.5 && Math.max(...T0) - Math.min(...T0) > j.len + 1.2) return;   /* a wide opening something only passes through is no slot */   /* the short ends of a closed slot */
      Q.forEach((q, i) => { const o = Q[(i + 1) % n]; if(Math.abs(up(q) - up(o)) > .02 || Math.abs(off(q) - off(o)) < 1 || Math.abs(off(q) - off(o)) > 4.2 * (j.A.t || 3)) return; if(square(Q, i, s) && square(Q, (i + 1) % n, s) && len(sub(q, Q[(i + n - 1) % n])) > 1 && len(sub(o, Q[(i + 2) % n])) > 1){ if(!H.has(j.B)) H.set(j.B, new Map()); mark(H.get(j.B), hi, i); } }); }
  });
  /* corners of two walls: the fingers of one stand in the gaps of the other */
  const mat = root.KDFit.partMat, W = m.parts.filter(p => !p.bend && p.pos).map(p => ({p, M:mat(p), t:p.t || 3, o:O.get(p)})), box = P => [0, 1].map(k => [Math.min(...P.map(q => q[k])), Math.max(...P.map(q => q[k]))]); W.forEach(w => { w.b = box(w.o.P); });
  W.forEach(A => { if(A.p.hard) return; fingers(A.o.P, A.o.s, A.t).forEach(([i, k, c]) => { const v = [c[0], c[1], A.t / 2], w = [0, 1, 2].map(r => A.M[r][0] * v[0] + A.M[r][1] * v[1] + A.M[r][2] * v[2] + A.p.pos[r]);
    if(W.some(B => { if(B === A || (B.p.move || "") !== (A.p.move || "") || Math.abs([0, 1, 2].reduce((x, r) => x + A.M[r][2] * B.M[r][2], 0)) > .02) return false; const d = w.map((x, r) => x - B.p.pos[r]), q = [0, 1, 2].map(r => B.M[0][r] * d[0] + B.M[1][r] * d[1] + B.M[2][r] * d[2]); return q[2] > 0 && q[2] < B.t && q[0] > B.b[0][0] - .5 && q[0] < B.b[0][1] + .5 && q[1] > B.b[1][0] - .5 && q[1] < B.b[1][1] + .5; })){ mark(C, A.p, i); mark(C, A.p, k); } }); });
  let tabs = 0, slots = 0; /* a low step of a shaft (under 1.6 mm) is a stop for the part that is pushed up to it: its corner stays sharp */
  C.forEach((I, p) => { const o = O.get(p); if(!o) return; const {P, s} = o, n = P.length, turn = i => { const u = sub(P[i], P[(i + n - 1) % n]), v = sub(P[(i + 1) % n], P[i]); return s * (u[0] * v[1] - u[1] * v[0]); }; [...I].forEach(i => { if([(i + 1) % n, (i + n - 1) % n].some(k => len(sub(P[k], P[i])) < 1.6 && turn(k) < -1e-6)) I.delete(i); }); if(!I.size) C.delete(p); });
  const parts = m.parts.map(p => { const c = C.get(p), h = H.get(p); if(!c && !h) return p; const q = Object.assign({}, p, {firm:p.firm || p}), o = O.get(p); delete q._sh;
    if(c){ q.outer = cutCorners(o.P, c, Math.min(R, (p.t || 3) * .35)); tabs += c.size; }
    if(h){ q.holes = p.holes.slice(); h.forEach((I, k) => { const add = new Map(); I.forEach(i => { const b = bow(p.holes[k], i, [p.outer].concat(q.holes.filter((_, n) => n !== k)), p.outer.length > 20 ? WOOD : SLIM); if(b) add.set(i, b); }); if(add.size){ q.holes[k] = insert(p.holes[k], add); slots += add.size; } }); }
    return q; });
  return Object.assign({}, m, {raw:m.raw || m, parts, soft:{tabs, slots}});
}
/* boxes: a finger or a tab = an end between two edges one plate deep; a slot = a rectangle one plate wide */
function poly(pts, t){
  const P = clean(pts), I = new Set(fingers(P, area(P) > 0 ? 1 : -1, t).flatMap(f => f.slice(0, 2)));
  return I.size ? cutCorners(P, I, Math.min(.8, t * .27)) : pts;
}
function hole(h, t, others){
  const P = clean(h); if(P.length !== 4) return h; const s = area(P) > 0 ? 1 : -1, L = P.map((p, i) => len(sub(P[(i + 1) % 4], p))); if(!P.every((_, i) => square(P, i, s))) return h; const w = Math.min(...L); if(Math.abs(w - t) > .6 || Math.max(...L) < w * 1.4) return h;
  const add = new Map(); L.forEach((l, i) => { if(l < w + .01){ const b = bow(P, i, others || [], SLIM); if(b) add.set(i, b); } }); return add.size ? insert(P, add) : h;
}
root.KDSoft = {use, poly, hole, R, BOW, WOOD};
})(typeof window !== "undefined" ? window : globalThis);
