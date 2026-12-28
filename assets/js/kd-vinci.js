/* Karlo_design — LEONARDO'S CART (owner, Dec 28 2026: «добавляйте изделие в лабораторию», number 2 of docs/ideas/leonardo-carts.jpg: the peg disc sets the route).
   Our own mechanism of flat 3 mm birch, no glue. x = forward, y = up, z = to the right; everything is worked out from t.
     DRIVE    two rubber bands linked in a chain pull on a hook of the drum (rear axle). Turn the wheels backwards = wind it up; the band slips off the hook at the end.
     COUNTER  two fingers on the axle push a star with 16 slots lying above it: one turn of the wheel = two slots = 1/8 of the disc.
     PROGRAM  8 places on the disc: a high petal, a middle petal or none. A slide with a round shoe (rho) leans on them: 6 mm out, 0, 6 mm in.
     STEERING the slide holds the round nose of the tiller: about ±16° → left, straight on, right. One rubber band pulls the slide back to the disc.
   The left wheel turns freely on its hub, so the cart can go round a bend. Motion = tables over one turn of the disc (8 turns of the wheel), worked out here from the real
   outlines (steps, lift): studio3d.js and kd-fit.js read them. Proof: tests/kits/vinci.cjs. Texts: kd-vinci-text.js, menu: kd-vinci-menu.js. */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.mech) return;
const M = STM.mech, {circle} = STM.geo, PI = Math.PI, FP = M.FIT_PRESS, TH = M.TOOTHPICK_HOLE / 2, HP = [-PI / 2, 0, 0], VB = [0, -PI / 2, 0];
const range = (n, f) => Array.from({length:n}, (_, i) => f(i)), box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], pt = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], disc = (c, r, n) => circle(c[0], c[1], r, n || Math.max(32, Math.round(r * 3)));
const PC = () => root.polygonClipping, cl = r => [...r, r[0]], ar = r => { let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(a / 2); };
const big = mp => mp.map(g => g.map(r => r.slice(0, -1))).sort((a, b) => ar(b[0]) - ar(a[0]))[0], uni = (...a) => big(PC().union(...a.map(r => [cl(r)])))[0], cut = (o, ...h) => big(PC().difference([cl(o)], ...h.map(r => [cl(r)])))[0];
/* the routes: what lies on places 1…8. H = high petal = left, M = middle = straight on, L = empty = right. Place 1 is always M (the start; the parts are drawn in this pose),
   and between H and L there is always an M: a step of 12 mm at once would be too steep for the shoe */
const ROUTES = {snake:"MHMLMHML", circle:"MHHHHHHH", ess:"MHHHMLLL", uturn:"MMHHHHMM", line:"MMMMMMMM"};
const G = {XA:-70, R:45, XF:40, RF:22, RS:62, RD:43, RL:44, RM:50, RH:56, RHO:20, ARM:22, NOSE:5, HW:17, FING:23.5, ZF:55.5, ZI:66, YA:45};
/* the star: 16 slots open to the rim; b = turned by */
const SLOT = {r:50.5, w:15.6, n:16};
const starAt = b => { const n = SLOT.n, o = []; range(n, i => { const m = b + (i + .5) * 2 * PI / n, h = SLOT.w / 2, d0 = Math.sqrt(SLOT.r ** 2 - h * h), d1 = Math.sqrt(G.RS ** 2 - h * h), e = (d, s) => [d * Math.cos(m) - s * Math.sin(m), d * Math.sin(m) + s * Math.cos(m)]; o.push(e(d1, -h), e(d0, -h), e(d0, h), e(d1, h)); const a0 = m + Math.asin(h / G.RS), a1 = m + 2 * PI / n - Math.asin(h / G.RS); o.push(...range(2, k => pt([0, 0], G.RS, a0 + (a1 - a0) * (k + 1) / 3))); }); return o; };
/* the two fingers on the axle, home = lying flat */
const FINGER = () => { const f = s => [[s * 6, -4.2], [s * (G.FING - 3), -3.4], [s * (G.FING - .6), -1.8], [s * G.FING, 0], [s * (G.FING - .6), 1.8], [s * (G.FING - 3), 3.4], [s * 6, 4.2]]; return uni(disc([0, 0], 10), f(1), f(-1)); };
const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/* x from … to of an outline turned by a, between two heights */
function span(P, a, lo, hi){ const c = Math.cos(a), s = Math.sin(a), Q = P.map(([x, y]) => [x * c - y * s, x * s + y * c]); let m = 1e9, n = -1e9; const put = x => { m = Math.min(m, x); n = Math.max(n, x); };
  Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; if(p[1] > lo && p[1] < hi) put(p[0]); [lo, hi].forEach(y => { if((p[1] - y) * (q[1] - y) < 0) put(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); }); }); return n < m ? null : [m, n]; }
/* the counter, step by step: the wheel rolls forward (its top goes to +x), the finger pushes a tooth. θ = turn of the star about +y; in plan (x, z) a point of angle g (x = r sin g, z = r cos g) goes to g + θ */
const memo = {};
function count(t){ if(memo[t]) return memo[t];
  const F = FINGER(), lo = G.YTOP + t - G.YA, hi = lo + t, N = 360, P = 2 * PI / SLOT.n, S = starAt(0), hit = (x, th) => { const c = Math.cos(th), s = Math.sin(th);
    /* star drawing (u, v) lies as x = u, z = −v; turned by θ about y: x' = x c + z s, z' = −x s + z c */
    for(const z of [0, .5, 1].map(k => G.ZF + k * t)) for(let k = 0; k <= 6; k++){ const X = x[0] + (x[1] - x[0]) * k / 6, a = X * c - z * s, b = X * s + z * c; if(inP(S, a, -b)) return true; } return false; };
  let th = 0, ok = true; const run = [], turns = 4;
  for(let i = 0; i <= N * turns; i++){ const x = span(F, -2 * PI * i / N, lo, hi); if(x){ let n = 0; while(hit(x, th) && n++ < 400) th += .002; if(n > 60 && i > N) ok = false; } run.push(th); }
  const a = run.slice(N * 2, N * 3 + 1), step = a[N] - a[0]; if(Math.abs(step - 2 * P) > .01) ok = false;
  return memo[t] = {ok, step, rest:a[0], turn:a.map(v => (v - a[0]) * 2 * P / step), P}; }
/* a petal on place i (0 = in front; the next places stand clockwise seen from above, for the disc turns the other way and brings them to the front one by one): a sector with cut corners */
const petal = (R, i) => { const h = PI / 8, m = -i * 2 * PI / 8, q = (r, d) => { const a = Math.asin(d / r); return a; }, g = .35, o = [], k = 3, a1 = h - q(R, g), a2 = h - q(R, g + k);
  o.push(pt([0, 0], 15.5, m - h + q(15.5, g)), pt([0, 0], R - k, m - h + q(R - k, g)), ...range(9, j => pt([0, 0], R, m - a2 + 2 * a2 * j / 8)), pt([0, 0], R - k, m + h - q(R - k, g)), ...range(5, j => pt([0, 0], 15.5, m + h - q(15.5, g) - 2 * (h - q(15.5, g)) * j / 5))); return o; };
/* the slide against the petals: how far the shoe is pushed out of its middle place, and how steep the push is */
function lift(prog, th){ let x = G.RL + G.RHO, s = 0; prog.split("").forEach((c, i) => { if(c === "L") return; const P = petal(c === "H" ? G.RH : G.RM, i), n = P.length, cs = Math.cos(th), sn = Math.sin(th);
    /* turned by th about +y a drawing (u, v) with x = u, z = −v turns by +th */
    for(let k = 0; k < n; k++) for(let j = 0; j < 6; j++){ const a = P[k], b = P[(k + 1) % n], u = a[0] + (b[0] - a[0]) * j / 6, v = a[1] + (b[1] - a[1]) * j / 6, X = u * cs - v * sn, V = u * sn + v * cs; if(X > 0 && Math.abs(V) < G.HW - 1){ const c0 = X + Math.sqrt(G.RHO ** 2 - V * V); if(c0 > x){ x = c0; s = Math.asin(Math.abs(V) / G.RHO); } } } });
  return {d:x - G.RM - G.RHO, steep:s}; }
const progOf = o => ROUTES[o.type] || ROUTES.snake;
/* where it goes: points of the way, one per step/24 */
function way(prog, R = 45){ const W = G.XF - G.XA, per = 2 * PI * (R + .5), out = [[0, 0, 0]]; let x = 0, y = 0, h = 0; prog.split("").forEach(c => { const d = Math.asin((c === "H" ? 1 : c === "L" ? -1 : 0) * 6 / G.ARM), n = 24; for(let i = 0; i < n; i++){ h += per / n * Math.tan(d) / W; x += per / n * Math.cos(h); y += per / n * Math.sin(h); out.push([x, y, h]); } }); return out; }

function vinci(o){
  const t = +o.ply || 3, RW = (+o.W || 90) / 2, e = RW - 45, D0 = 57 + e, D1 = D0 + t; G.R = G.YA = RW; const parts = [], moves = {}, XA = G.XA, YA = G.YA, prog = progOf(o), look = o.vwheel || "spokes", YL = k => D1 + k * t;   /* YL(k) = the layer k above the deck */
  G.YTOP = D1; const C = count(t), key = (c, w = 6) => [box(c[0] - w / 2 + FP, c[0] + w / 2 - FP, c[1] - t / 2 + FP, c[1] + t / 2 - FP)];
  /* NOTHING ON A SHAFT IS PLACED BY EYE (owner, Dec 28): every strip has steps (≥ .6 mm a side), widest in the middle; a part goes on from its end up to its step or its neighbour.
     strip = its outline: [[from, to, width], …] along the shaft; PLAY = air at every wall, set by the steps, not by hand */
  const PLAY = .3, strip = (x, L) => { const q = L.flatMap(([a, b, w]) => [[w / 2, a], [w / 2, b]]); return q.map(([u, v]) => [x + u, v]).concat(q.slice().reverse().map(([u, v]) => [x - u, v])).filter((p, i, a) => { const m = a[(i + 1) % a.length]; return p[0] !== m[0] || p[1] !== m[1]; }); }, along = (x, L) => strip(x, L.map(([a, b, w]) => [-b, -a, w]).reverse());   /* along: L in z */
  const put = (name, outer, holes, pos, rot, q) => { const p = Object.assign({name, outer, holes:holes || [], t, pos, rot, mat:"wood", marks:[]}, q); parts.push(p); return p; };
  const side = (n, z, O, H, q) => put(n, O, H, [0, 0, z], null, q), lie = (n, y, O, H, q) => put(n, O, H, [0, y, 0], HP, q);      /* lie: drawing (x, v), z = −v */
  const across = (n, x, O, H, q) => put(n, O, H, [x, 0, 0], VB, q);                                                             /* across: drawing (z, y), wood from x − t to x */
  const at = (c, O) => O.map(p => [p[0] + c[0], p[1] + c[1]]), ring = (c, r, lw) => ({k:"circle", x:c[0], y:c[1], r, lw:lw || .7}), dot = (c, r) => ({k:"circle", x:c[0], y:c[1], r:r || .8, fill:true}), lineM = (pts, lw) => ({k:"line", pts, lw:lw || .7});
  const A = [XA, YA], F0 = [G.XF, 0], S0 = [XA, 0];

  /* ---------- 1. the deck ---------- */
  const fw = Math.sqrt((G.FING + 1.2) ** 2 - (D0 - YA) ** 2) + 1.5, dz = -30, dr = 16, dw = Math.sqrt((dr + 1.2) ** 2 - (D0 - YA) ** 2) + 1.5, ZI = G.ZI, tabX = [-88, -30, 14, 62];
  const X0 = -104, X1 = 86, gx = [-2, 75], gz = [29, 20], P = o.vpal && o.vpal !== "none" && root.KDParkArt ? root.KDParkArt.get(o.vpal) : null, pk = P ? Math.min(1.5, 44 / Math.max(...P.o.map(p => p[1]))) : 1, px = 40, pz = 50;
  const deckO = uni(box(X0, X1, -ZI, ZI), ...tabX.flatMap(x => [box(x - 8, x + 8, ZI - 1, ZI + t), box(x - 8, x + 8, -ZI - t, -ZI + 1)]));
  const slotG = i => [1, -1].map(s => box(gx[i] - t + FP, gx[i] - FP, s * gz[i] - 5 + FP, s * gz[i] + 5 - FP)), bx = [-94, 69];
  const deckH = [disc(S0, 8 + M.FIT_TURN), disc(F0, 14 + M.FIT_TURN), box(XA - fw, XA + fw, -G.ZF - t - 1.6, -G.ZF + 1.6), box(XA - dw, XA + dw, -dz - 4.5 - t - 1.2 * 1, -dz + 4.5 + t + 1.2), ...slotG(0), ...slotG(1), ...bx.flatMap(x => [44, -44].map(z => box(x - t + FP, x - FP, z - 7 + FP, z + 7 - FP)))];
  if(P) [1, -1].forEach(s => deckH.push(box(px - 7 + FP, px + 7 - FP, -s * pz - t / 2 + FP, -s * pz + t / 2 - FP)));
  lie("deck", D0, deckO, deckH, {seq:1, stage:"deck", marks:[ring(F0, 20), ring(F0, 22.5, .5), lineM(box(X0 + 4, X1 - 4, -ZI + 4, ZI - 4).concat([[X0 + 4, -ZI + 4]]), .7)]});
  const nz = [-dz, 1], beam = (n, i, more, q) => across(n, bx[i], uni(box(-ZI, ZI, 40 + e, D0), box(-ZI - t, ZI + t, 43 + e, 52 + e), box(37, 51, D0 - 1, D1), box(-51, -37, D0 - 1, D1)), more, q);
  beam("beamB", 0, [...range(5, i => disc([(i - 2) * 22, 47.5 + e], 5)), ], {seq:2, stage:"beamB", mat:"wood2"});
  { const b = beam("beamF", 1, [], {seq:3, stage:"beamF", mat:"wood2"}); b.outer = cut(b.outer, box(dz - 3.6, dz + 3.6, 30, 48.5 + e)); b.holes = [...[14, -6, 34].map(z => disc([z, 47.5 + e], 4.4))]; }

  /* ---------- 2. the disc with the route: shaft, star, disc, cap; hub and stop from below ---------- */
  const st = {move:"star"}, un2 = Object.assign({unit:"disc"}, st), tp = range(8, i => [24.5, 37].map(r => pt(S0, r, i * PI / 4))).flat(), pin = r => tp.map(p => circle(p[0], p[1], r, 14));
  const yb = D0 - t - PLAY - 1.4;
  put("shaft", strip(XA, [[yb, D0 - PLAY, 6], [D0 - PLAY, D1, 7.4], [D1, YL(4) + 1.4, 6]]), [], [0, 0, -t / 2], null, Object.assign({seq:10, stage:"shaft", sharp:true, mat:"wood2"}, un2));
  lie("wash", YL(0), disc(S0, 12), key(S0), Object.assign({seq:11, stage:"star", mat:"wood2"}, un2));
  const beta = C.rest;   /* the star is drawn so that place 1 stands exactly in front when the fingers lie flat */
  lie("star", YL(1), at(S0, starAt(beta)), [...key(S0), ...pin(TH)], Object.assign({seq:12, stage:"star", sharp:true, marks:range(8, i => { const c = pt(S0, 46.8, -i * PI / 4); return {k:"text", text:String(i + 1), x:c[0], y:c[1], size:5.4}; })}, un2));
  lie("disc", YL(2), disc(S0, G.RD), [...key(S0), ...pin(TH)], Object.assign({seq:13, stage:"disc", mat:"wood2", sticks:tp.map(p => ({x:p[0], y:p[1], z0:-t, z1:2 * t})), marks:[ring(S0, 40.8), ...range(8, i => lineM([pt(S0, 17, (i + .5) * PI / 4), pt(S0, 40, (i + .5) * PI / 4)], .5))]}, un2));
  lie("cap", YL(3), disc(S0, 14), key(S0), Object.assign({seq:14, stage:"cap", marks:[ring(S0, 11.6), ...range(12, i => lineM([pt(S0, 7, i * PI / 6), pt(S0, 10, i * PI / 6)], .6))]}, un2));
  lie("hubD", D0, disc(S0, 8), key(S0, 7.4), Object.assign({seq:20, stage:"hubD", mat:"wood2"}, st));
  lie("stopD", D0 - t - PLAY, disc(S0, 11), key(S0), Object.assign({seq:21, stage:"stopD"}, st));

  /* ---------- 3. the fork with the front wheel ---------- */
  const ci = 1.5 * t + .4, FA = [G.XF, G.RF], fk = {move:"fork"}, un3 = Object.assign({unit:"front"}, fk), wf = {move:"fw", unit:"front"}, neck = [ci, -ci - t], nh = () => neck.map(z => box(G.XF - 6 + FP, G.XF + 6 - FP, -z - t + FP, -z - FP));
  const spoke = (c, r, n, st1) => { const w = r > 30 ? 5.5 : 3.6, r0 = r * .34, r1 = r * .8; return range(n, i => { const m = i * 2 * PI / n, h0 = PI / n - w / 2 / r0, h1 = PI / n - w / 2 / r1;
    if(st1 === "gear") return disc(pt(c, (r0 + r1) / 2, m), Math.min((r1 - r0) / 2, (r0 + r1) / 2 * Math.sin(PI / n) - w / 2), 28);
    if(st1 === "sun") return [pt(c, r0 * 1.12, m - h0 * .55), pt(c, r0 * 1.12, m + h0 * .55), pt(c, r1 * .93, m + h1 * .82), pt(c, r1, m), pt(c, r1 * .93, m - h1 * .82)];
    return [...range(6, k => pt(c, r1, m - h1 + 2 * h1 * k / 5)), ...range(4, k => pt(c, r0, m + h0 - 2 * h0 * k / 3))]; }); };
  const zF = ci + t + .2, wF = {R:6.2, L:7.6, cap:5};
  put("axF", along(G.XF, [[-zF - t - 1.4, -zF, wF.cap], [-zF, -t / 2, wF.L], [-t / 2, zF, wF.R], [zF, zF + t + 1.4, wF.cap]]), [], [0, G.RF - t / 2, 0], HP, Object.assign({seq:30, stage:"axF", sharp:true, mat:"wood2"}, wf));
  side("wheelF", -t / 2, disc(FA, G.RF, 72), [...key(FA, wF.R), ...spoke(FA, G.RF, 6, look)], Object.assign({seq:31, stage:"wheelF", sharp:true, marks:[ring(FA, G.RF - 2), ring(FA, 5.6, .5)]}, wf));
  [1, -1].forEach(s => { const u = s > 0 ? "R" : "L", z = a => s > 0 ? a : -a - t;
    side("stF" + u, z(t / 2), disc(FA, 9), key(FA, wF[u]), Object.assign({seq:32, stage:"stF", mat:"wood2"}, wf));
    side("fork" + u, z(ci), uni(disc(FA, 11.5), [[G.XF - 11.5, G.RF], [G.XF + 11.5, G.RF], [G.XF + 14, D0 - t], [G.XF - 14, D0 - t]], box(G.XF - 6, G.XF + 6, D0 - t - 1, YL(5) + 5)), [disc(FA, 6.5 + M.FIT_TURN), box(G.XF - 3 + FP, G.XF + 3 - FP, YL(4) + .4, YL(5) + .4 - 2 * FP)], Object.assign({seq:33, stage:"fork", marks:[ring(FA, 9.2), dot([G.XF, 40 + e], 1.6), dot([G.XF - 5, 44 + e], 1), dot([G.XF + 5, 44 + e], 1)]}, un3));
    side("hubF" + u, z(ci), disc(FA, 6.5), key(FA, wF[u]), Object.assign({seq:34, stage:"hubF", mat:"wood2"}, wf));
    side("capF" + u, z(ci + t + .2), disc(FA, 10), key(FA, wF.cap), Object.assign({seq:35, stage:"capF", marks:[ring(FA, 7.6)]}, wf)); });
  lie("table", D0 - t, disc(F0, 20), nh(), Object.assign({seq:36, stage:"table", mat:"wood2"}, un3));
  lie("hubT", D0, disc(F0, 14), nh(), Object.assign({seq:37, stage:"hubT"}, fk));
  lie("stopT", YL(0), disc(F0, 19), nh(), Object.assign({seq:40, stage:"stopT", mat:"wood2"}, fk));
  [1, 2].forEach(k => lie("space" + k, YL(k), disc(F0, 14), nh(), Object.assign({seq:40 + k / 10, stage:"space", mat:"wood2"}, fk)));

  /* ---------- 4. the slide in its two bridges ---------- */
  const un4 = {unit:"slide"}, x2 = G.XF, cx = XA + G.RM + G.RHO, rz = v => -v;   /* drawn in its middle place */
  const shoe = range(17, i => { const v = G.HW - 2 * G.HW * i / 16; return [cx - Math.sqrt(G.RHO ** 2 - v * v), v]; });
  let rod = uni([...shoe, [6, -G.HW], [6, G.HW]], box(gx[0] + 6, 64, -35, 24), box(60, 84, -7, 7), [[82, -7], [98, -7], [104, -4], [104, 4], [98, 7], [82, 7]]);
  [89, 95].forEach(x => { rod = cut(rod, box(x, x + 2.4, 3.6, 9), box(x, x + 2.4, -9, -3.6)); });
  rod = cut(rod, box(x2 - 5 - .15, x2 + 5 + .15, -29, -18)); const win = uni(box(x2 - 20.6, x2 + 19.4, -19, 14.6), box(x2 - 5.15, x2 + 5.15, -29.2, -18));
  rod = uni(rod, box(x2 - 8, x2 + 8, -35, -18)); put("slide", rod, [win], [0, YL(3), 0], HP, Object.assign({seq:50, stage:"slide", move:"rod", sharp:true, marks:[lineM([[8, -30], [58, -30]], .6), lineM([[8, 20], [58, 20]], .6), ...[0, 1, 2].map(k => lineM([[66 + k * 2.2, -4.5], [68.5 + k * 2.2, 0], [66 + k * 2.2, 4.5]], .7))]}, un4));
  const by = YL(3) - .2, bt = YL(4) + .3, topB = YL(4) + 10;
  const arch = (w, z1, zt) => uni(box(-w, w, D1, topB - 5), [...range(17, i => [w * Math.cos(PI * i / 16), topB - 5 + 5 * Math.sin(PI * i / 16)])], box(zt - 5, zt + 5, D0, D1 + 1), box(-zt - 5, -zt + 5, D0, D1 + 1));
  { let a = arch(36, 0, gz[0]); a = uni(a, box(-46, -30, D1 + 6, topB - 4)); a = cut(a, box(-41.2, -38.6, topB - 9, topB + 9)); across("bridgeB", gx[0], a, [box(-G.HW - .35, G.HW + .35, by, bt)], Object.assign({seq:51, stage:"bridge", mat:"wood2", marks:[lineM(range(13, i => [28 * Math.cos(PI * (i + 2) / 16), topB - 7 + 4 * Math.sin(PI * (i + 2) / 16)]), .7)]}, un4)); }
  across("bridgeF", gx[1], arch(27, 0, gz[1]), [box(-7.35, 7.35, by, bt)], Object.assign({seq:52, stage:"bridge", mat:"wood2", marks:[ring([18, YL(2)], 3), ring([-18, YL(2)], 3)]}, un4));
  lie("tiller", YL(3), uni(disc(F0, 14), box(x2 - 2.6, x2 + 2.6, -G.ARM, 0), disc([x2, -G.ARM], G.NOSE)), nh(), Object.assign({seq:60, stage:"tiller", sharp:true, mat:"wood"}, fk));
  put("wedge", box(x2 - 3, x2 + 3, -ci - t - 5, ci + t + 5), [], [0, YL(4) + .4 - FP, 0], HP, Object.assign({seq:61, stage:"wedge", mat:"wood2", sharp:true}, fk));

  /* ---------- 5. the rear axle: drum with the hook, fingers ---------- */
  const ax = {move:"ax"}, un5 = Object.assign({unit:"axle"}, ax), WA = {mid:9.8, drum:8.6, wall:7.4, wheel:6.2, cap:5}, ka = w => key(A, WA[w]), ZE = ZI + 5 * t + 2 + PLAY, zS = ZI - t - PLAY, zW = ZI + t + PLAY, zC = ZI + 4 * t + PLAY;
  put("axle", along(XA, [[-ZE - PLAY, -zC - PLAY, WA.cap], [-zC - PLAY, -zW, WA.wheel], [-zW, -zS, WA.wall], [-zS, dz + 2.5 * t, WA.drum], [dz + 2.5 * t, G.ZF, WA.mid], [G.ZF, zS, WA.drum], [zS, zW, WA.wall], [zW, zC - PLAY, WA.wheel], [zC - PLAY, ZE, WA.cap]]), [], [0, YA - t / 2, 0], HP, Object.assign({seq:70, stage:"axle", sharp:true, mat:"wood2"}, un5));
  const hook = at(A, uni(disc([0, 0], 6.8), [[5, 3.5], [3.6, 8.4], [-.6, 11.6], [-6, 12.8], [-3.4, 9.6], [-3.2, 7], [-5, 4]])), dzs = [-1.5, -.5, .5].map(k => dz + k * t);
  /* the step is on the right of the drum: drumB goes on first, then the hooks, drumA last, all from the left */
  side("drumA", dz - 2.5 * t, disc(A, dr), ka("drum"), Object.assign({seq:73, stage:"drum", marks:[ring(A, 13)]}, un5));
  dzs.forEach((z, i) => side("hook" + (i + 1), z, hook, ka("drum"), Object.assign({seq:72 + (2 - i) / 10, stage:"drum", sharp:true, mat:"wood2"}, un5)));
  side("drumB", dz + 1.5 * t, disc(A, dr), ka("drum"), Object.assign({way:[0, 0, -1], seq:71, stage:"drum", marks:[ring(A, 13)]}, un5));
  side("finger", G.ZF, at(A, FINGER()), ka("drum"), Object.assign({seq:74, stage:"finger", sharp:true}, un5));
  [1, -1].forEach(s => side("stopA" + (s > 0 ? "R" : "L"), s > 0 ? zS : -zS - t, disc(A, 11), ka("wall"), Object.assign({seq:75, stage:"stopA", mat:"wood2"}, un5)));

  /* ---------- 6. the sides, the wheels ---------- */
  const yT = D1 + 7, yl = 39 + e, name = String(o.text === undefined ? "" : o.text).trim().slice(0, 12);
  const sideO = uni(box(-104, 78, yl, yT), disc([-104, (yl + yT) / 2], (yT - yl) / 2), disc([78, (yl + yT) / 2], (yT - yl) / 2), disc(A, 17), [[-40, 40 + e], [-24, 31 + e], [40, 31 + e], [58, 40 + e]]);
  [1, -1].forEach(s => { const u = s > 0 ? "R" : "L", mx = p => p, hub = disc(A, 7.5 + M.FIT_TURN);
    const mk = [ring(A, 13.5), ring([-104, (yl + yT) / 2], 9), ring([78, (yl + yT) / 2], 9), dot([-104, (yl + yT) / 2], 2), dot([78, (yl + yT) / 2], 2), lineM(range(25, i => { const x = -44 + 104 * i / 24; return [x, 36 + e + 16 * ((i - 12) / 12) ** 2 - 1.4 + (Math.abs(i - 12) > 9 ? -(Math.abs(i - 12) - 9) * 2.6 : 0)]; }), .8)];
    if(name) mk.push({k:"text", text:name, x:8, y:46 + e, size:Math.min(12, 74 / name.length / .68)}); else [-20, 0, 20, 40].forEach(x => mk.push(ring([x - 2, 47 + e], 5), dot([x - 2, 47 + e], 1.6)));
    const O = s > 0 ? sideO : sideO.map(p => [-p[0], p[1]]).reverse(), flip = s > 0 ? h => h : h => h.map(p => [-p[0], p[1]]).reverse();
    const H = [hub, ...tabX.map(x => box(x - 8 + FP, x + 8 - FP, D0 + FP, D1 - FP)), ...bx.map(x => box(x - t + FP, x - FP, 43 + e + FP, 52 + e - FP))].map(flip);
    const mk2 = s > 0 ? mk : mk.map(k => k.pts ? Object.assign({}, k, {pts:k.pts.map(p => [-p[0], p[1]])}) : Object.assign({}, k, {x:-k.x}));
    put("side" + u, O, H, s > 0 ? [0, 0, ZI] : [0, 0, -ZI], s > 0 ? null : [0, PI, 0], {seq:80, stage:"side", marks:mk2});
    const z = k => { const v = ZI + k * t + (k ? PLAY : 0) + (k === 4 && s < 0 ? PLAY : 0); return s > 0 ? v : -v - t; }, W = Object.assign({}, s > 0 ? ax : {move:"lw"}), wh = disc(A, G.R, 144), free = s < 0, bore = free ? [disc(A, 9 + M.FIT_TURN)] : ka("wheel"), pins = range(4, i => pt(A, G.R * .87, PI / 8 + i * PI / 2));
    side("hubA" + u, z(0), disc(A, 7.5), ka("wall"), Object.assign({seq:82, stage:"hubA", mat:"wood2"}, ax));
    side("washA" + u, z(1), disc(A, 11.5), ka("wheel"), Object.assign({seq:83, stage:"hubA", mat:"wood2"}, ax));
    if(free) [2, 3].forEach(k => side("free" + (k - 1), z(k), disc(A, 9), ka("wheel"), Object.assign({seq:84 + k / 10, stage:"free", mat:"wood2"}, ax)));
    [2, 3].forEach(k => side("wheel" + u + (k - 1), z(k), wh, [...bore.map(h => h.slice()), ...spoke(A, G.R, 8, look), ...pins.map(p => circle(p[0], p[1], TH, 14))], Object.assign({seq:85 + k / 10, stage:free ? "wheelL" : "wheelR", sharp:true, unit:"wheel" + u, mat:k === 3 ? "wood" : "wood2", marks:[ring(A, G.R - 2.4), ring(A, 13.4, .5), ...range(24, i => dot(pt(A, G.R * .87, i * PI / 12 + PI / 24), .9))]}, W, k === 3 ? {sticks:pins.map(p => ({x:p[0], y:p[1], z0:s > 0 ? -t : 0, z1:s > 0 ? t : 2 * t}))} : {})));
    side("capA" + u, z(4), disc(A, 13), ka("cap"), Object.assign({seq:87, stage:"capA", marks:[ring(A, 10.6), ...range(8, i => dot(pt(A, 8, i * PI / 4), .8))]}, ax)); });

  /* ---------- 7. the pin of the rubber band, the petals, two passengers ---------- */
  const tog = across("toggle", bx[1] + t, box(dz - 12, dz + 12, 43.5 + e, 50.5 + e), [], {seq:90, stage:"toggle", mat:"wood2"});
  const Pt = (kind, i, extra) => { const R = kind === "H" ? G.RH : G.RM, a = -i * PI / 4, c = pt([0, 0], 30.5, a), mk = kind === "H" ? [[-5, -4], [0, 5], [5, -4]] : [[-4, 0], [4, 0]], rot = p => { const u = -p[0], v = p[1]; return [S0[0] + c[0] + v * Math.cos(a) - u * Math.sin(a), S0[1] + c[1] + v * Math.sin(a) + u * Math.cos(a)]; };
    return {O:at(S0, petal(R, i)), H:[24.5, 37].map(r => pt(S0, r, a)).map(p => circle(p[0], p[1], TH + .2, 14)), mk:[lineM(mk.map(rot), 1.1), lineM(range(7, j => pt(S0, R - 3.4, a + (j - 3) * .085)), .6)]}; };
  prog.split("").forEach((c, i) => { if(c === "L") return; const q = Pt(c, i); lie("petal" + c + (i + 1), YL(3), q.O, q.H, Object.assign({seq:95 + i / 100, stage:"petal" + c, mat:c === "H" ? "wood" : "wood2", sharp:true, marks:q.mk}, st)); });
  if(P) [1, -1].forEach(s => { const f = p => [px - p[0] * pk, D1 + p[1] * pk], g = r => r.map(f).reverse(); let O = uni(g(P.o), box(px - 9, px + 9, D1, D1 + 4), box(px - 7, px + 7, D0, D1 + 1)); O = cut(O, box(px - 60, px - 7, D0 - 5, D1), box(px + 7, px + 60, D0 - 5, D1));
    side("pal" + (s > 0 ? "R" : "L"), s * pz - t / 2, O, (P.h || []).map(g), {seq:98, stage:"pal", mat:"wood", marks:(P.m || []).map(m => m.rings ? Object.assign({}, m, {rings:m.rings.map(g)}) : m)}); });
  /* the spare petals for the other routes (8 middle, 7 high altogether) on a stand of their own: two toothpicks in a double foot */
  if((o.vset || "yes") !== "no"){ const n = c => prog.split("").filter(q => q === c).length, c0 = [XA + 40, -(ZE + 34)], mv = p => [c0[0] + p[0] - S0[0], c0[1] + p[1] - S0[1] - 0], ce = mv([S0[0] + 34, 0]), us = {unit:"stand"}, holes = (h, d) => [24.5, 37].map(r => mv(pt(S0, r, 0))).map(p => circle(p[0], p[1], h + (d || 0), 14)), all = [...range(7 - n("H"), i => ["H", i]), ...range(8 - n("M"), i => ["M", i])];
    lie("footA", 0, STM.geo.rrect(ce[0] - 34, ce[1] - 25, 68, 50, 8), holes(TH), Object.assign({seq:101, stage:"foot", sharp:true}, us));
    lie("footB", t, STM.geo.rrect(ce[0] - 30, ce[1] - 21, 60, 42, 7), holes(TH), Object.assign({seq:102, stage:"foot", sharp:true, mat:"wood2", sticks:[24.5, 37].map(r => mv(pt(S0, r, 0))).map(p => ({x:p[0], y:p[1], z0:-t, z1:(all.length + 1) * t + 3}))}, us));
    all.forEach(([k, i], j) => { const q = Pt(k, 0); lie("spare" + k + (i + 1), (2 + j) * t, q.O.map(mv), q.H.map(h => h.map(mv)), Object.assign({seq:103 + j / 100, stage:"spare", mat:k === "H" ? "wood" : "wood2", sharp:true, marks:q.mk.map(m => Object.assign({}, m, {pts:m.pts.map(mv)}))}, us)); }); }
  /* rubber bands: bought, only drawn */
  const bw = v => [v[2], v[1], tog.pos[0] - v[0]];   /* drawn with the strip that holds the band: only from that step on they are in the guide */
  tog.cords = [...[1.5, -1.5].map(d => [[XA, YA + 7, dz + d], [bx[1], 48 + e, dz + d]].map(bw)), ...[-1, 1].map(s => [[97, YL(3) + t / 2, s * 3.4], [gx[0] - t / 2, topB - 8, -39.9]].map(bw))];

  /* ---------- 8. motion: tables over one turn of the disc; the view and KDFit turn «forward» by a falling angle ---------- */
  const N = 1920, seg = N / 8, star = [], rx = [], fa = [], seen = new Map(); let steep = 0;
  for(let i = 0; i <= N; i++){ const f = N - i, k = Math.min(7, Math.floor(f / seg)), u = (f - k * seg) / seg, ti = u * (C.turn.length - 1), j = Math.min(C.turn.length - 2, Math.floor(ti)), th = k * PI / 4 + C.turn[j] + (C.turn[j + 1] - C.turn[j]) * (ti - j), kk = Math.round(th * 5e3), L = seen.get(kk) || lift(prog, th); seen.set(kk, L); star.push(th - 2 * PI); rx.push(L.d); fa.push(Math.asin(Math.max(-1, Math.min(1, L.d / G.ARM)))); steep = Math.max(steep, L.steep); }
  star[N] = 0;
  moves.ax = {axis:"z", origin:[XA, YA, 0], spin:1}; moves.lw = {axis:"z", origin:[XA, YA, 0], spin:1};
  moves.star = {axis:"y", origin:[XA, 0, 0], spin:1 / 8, tab:{a:star, x:star.map(() => 0), y:star.map(() => 0)}};
  moves.rod = {axis:"y", origin:[0, 0, 0], spin:1 / 8, tab:{a:rx.map(() => 0), x:rx, y:rx.map(() => 0)}};
  moves.fork = {axis:"y", origin:[G.XF, 0, 0], spin:1 / 8, tab:{a:fa, x:fa.map(() => 0), y:fa.map(() => 0)}};
  moves.fw = {axis:"z", origin:[G.XF, G.RF, 0], spin:G.R / G.RF, parent:"fork"};
  return {parts, moves, extras:[], light:null, auto:"ax", order:true, run:["spare"], solo:true, apart:"stand", cam:{k:1.12, up:.7}, names:root.KDVinci.NAMES, say:root.KDVinci.SAY, size:{w:104 + 15 + 104, d:2 * ZE + ((o.vset || "yes") !== "no" ? 60 : 0), h:P ? D1 + Math.max(...P.o.map(p => p[1])) * pk : Math.max(topB, 2 * G.R)}, vinci:{prog, step:C.step, ok:C.ok, steep, turn:Math.asin(6 / G.ARM), way:way(prog, RW), rx, star}};
}
root.STK = Object.assign(root.STK || {}, {vinci}); root.KDVinci = Object.assign(root.KDVinci || {}, {ROUTES, G, way, lift, count, petal, starAt, FINGER, span, NAMES:undefined, SAY:undefined});
STM.KINDS.vinci = {type:Object.keys(ROUTES), W:[80, 120, 90, 2], vwheel:["spokes", "sun", "gear"], vpal:["pony", "cat", "bear", "rabbit", "dog", "elephant", "none"], vset:["yes", "no"], text:""};
STM.SIZEFIX = Object.assign(STM.SIZEFIX || {}, {vinci:[80, 120]}); STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {vinci:80});   /* W = the big wheel: with it the deck goes up and the way gets longer */
})(typeof window !== "undefined" ? window : globalThis);
