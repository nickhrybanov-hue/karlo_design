/* Karlo_design — THE FLYING MACHINE (owner, Dec 28 2026: «теперь давай добавим летающую машину 10 вариантов»; from the eight ideas of docs/ideas/leonardo-workshop.jpg).
   Leonardo's ornithopter on a stand: turn the handle and the wings really beat. Flat 3 mm birch, no glue. z = from the tail to the nose, x = along the wings, y = up.
     HANDLE  → two gears (20 : 14) → the main shaft along the hull; on its nose turns the propeller.
     ECCENTRIC a round disc sitting off its middle by E turns in a wide window of the SLIDE: the slide only goes up and down, its edges run along the two walls of the hull.
     WINGS   two notches of the slide hold the round heads of the wing levers: slide up = wings down. No pins, no strings; both wings always beat alike.
   Nothing on a shaft is placed by eye: every strip has steps (.6 mm a side, G.ST) and every part goes up to its step or to its neighbour. G.OUT = air beside a wall, G.HR = round hub.
   Every wing = a shaft strip on hubs in two frames, two ribs pressed on it, the wing plate pressed on the ribs. Ten bodies with one tested mechanism.
   Proof: tests/kits/flyer.cjs. Texts: kd-flyer-text.js, menu: kd-flyer-menu.js. */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.mech) return;
const M = STM.mech, {circle} = STM.geo, PI = Math.PI, FP = M.FIT_PRESS, TURN = M.FIT_TURN, HP = [-PI / 2, 0, 0], VB = [0, -PI / 2, 0];
const range = (n, f) => Array.from({length:n}, (_, i) => f(i)), box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], pt = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], disc = (c, r, n) => circle(c[0], c[1], r, n || Math.max(28, Math.round(r * 3)));
const PC = () => root.polygonClipping, cl = r => [...r, r[0]], sar = r => { let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a / 2; }, ar = r => Math.abs(sar(r));
const polys = mp => mp.map(g => g.map(r => r.slice(0, -1))), big = mp => polys(mp).sort((a, b) => ar(b[0]) - ar(a[0]))[0], uni = (...a) => big(PC().union(...a.map(r => [cl(r)])))[0], cut = (o, ...h) => big(PC().difference([cl(o)], ...h.map(r => [cl(r)])))[0];
const flip = r => r.map(p => [-p[0], p[1]]).reverse(), at = (c, O) => O.map(p => [p[0] + c[0], p[1] + c[1]]);
const seg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - u * x, p[1] - a[1] - u * y); }, far = (O, p) => { let d = 1e9; for(let i = 0; i < O.length; i++) d = Math.min(d, seg(p, O[i], O[(i + 1) % O.length])); return d; }, inn = (P, p) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, gap = (A, B) => Math.min(...A.map(p => far(B, p)), ...B.map(p => far(A, p)));

/* ---------- the numbers of the mechanism ---------- */
const G = {YH:34, YC:76.5, A:23.5, YN:113.5, I:17, E:7, RE:15, HB:28.3, HS:28, FZ:18, TOP:101.5, LIFT:10 * PI / 180, UP:6.5, U0:17, Z1:20, Z2:14, MO:2.5, ZN:60, ZP:36, ZB:-68, ST:1.2, OUT:.3, HR:8.4};

/* ---------- wings: seen from above, u = away from the hull, w = towards the nose. {O: [shapes to join], H: [windows], L: [engraved lines]} ---------- */
const ell = (u, w, a, b, r) => range(48, i => { const x = a * Math.cos(i * PI / 24), y = b * Math.sin(i * PI / 24), c = Math.cos(r || 0), s = Math.sin(r || 0); return [u + x * c - y * s, w + x * s + y * c]; });
const cap = (p, q, r, r2) => { const a = Math.atan2(q[1] - p[1], q[0] - p[0]), e = r2 || r; return [...range(13, i => pt(q, e, a - PI / 2 + PI * i / 12)), ...range(13, i => pt(p, r, a + PI / 2 + PI * i / 12))]; };
/* the same shape, smaller: its nearest edge moves in by d */
const mid = P => { let a = 0, x = 0, y = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], k = p[0] * q[1] - q[0] * p[1]; a += k; x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k; }); return [x / 3 / a, y / 3 / a]; };
const small = (P, d) => { const c = mid(P), r = far(P, c), s = 1 - d / r; return s > .25 && inn(P, c) ? P.map(p => [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s]) : null; };
const arc = (a, b, k, n) => range(n || 9, i => { const u = (i + 1) / ((n || 9) + 1), s = 4 * k * u * (1 - u), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx * u - dy / l * s, a[1] + dy * u + dx / l * s]; });
/* skin between fingers that start at the wrist (bats, dragons, Leonardo): tips from the front to the back, scallops of depth k between them */
function skin(U, wrist, tips, k){ const T = tips.map(([a, b]) => [a * U, b]), W = [wrist[0] * U, wrist[1]], R0 = [G.U0, 27], O = [R0, ...arc(R0, W, -2), W, ...arc(W, T[0], -3), T[0]]; T.forEach((p, i) => { if(i) O.push(...arc(T[i - 1], p, -k), p); }); const cells = T.slice(1).map((p, i) => [W, T[i], ...arc(T[i], p, -k), p]); return {O:[O, ...T.slice(0, -1).map(p => disc(p, 2.4, 20))], H:cells.map(c => small(c, 2.6)), L:T.slice(0, -1).map(p => [W, [p[0] + (W[0] - p[0]) * .12, p[1] + (W[1] - p[1]) * .12]])}; }
/* feathers in a fan along the front edge */
function plumes(U, n, len, r, hole){ const F = range(n, i => { const u = i / (n - 1), p = [G.U0 + 8 + (U * .62 - G.U0 - 8) * u, 20 + 8 * Math.sin(u * PI)], a = (-96 + 84 * u ** 1.25) * PI / 180, l = len[0] + (len[1] - len[0]) * u, q = u > .5 ? Math.min(l, (U - r - p[0]) / Math.max(.2, Math.cos(a))) : l; return [p, pt(p, q, a)]; });
  return {O:[...F.map(([p, q]) => cap(p, q, r)), cap(F[0][0], F[n - 1][0], 8)], H:F.map(([p, q]) => { const m = s => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]; return hole ? hole(m(.84), r) : cap(m(.62), m(.92), r * .3); }), L:F.map(([p, q]) => [p, [p[0] + (q[0] - p[0]) * .5, p[1] + (q[1] - p[1]) * .5]])}; }
const star = (c, r, q, n) => range(2 * n, i => pt(c, i % 2 ? r * q : r, PI / 2 + i * PI / n));
const WINGS = {
  leonardo:U => skin(U, [.42, 40], [[1, 14], [.86, -24], [.62, -45], [.36, -50], [.155, -36]], 7), dragon:U => skin(U, [.5, 44], [[1, 30], [.97, -8], [.8, -36], [.58, -40], [.36, -48], [.155, -34]], 5),
  swan:U => plumes(U, 9, [44, 62], 7.5), owl:U => plumes(U, 7, [48, 52], 9.5, (c, r) => disc(c, r * .42)), winter:U => plumes(U, 7, [46, 52], 9.5, (c, r) => star(c, r * .58, .5, 6)),
  butterfly:U => { const a = ell(U * .62, 24, U * .4, 25, .28), b = ell(U * .48, -30, U * .32, 22, -.38); return {O:[a, b], H:[ell(U * .8, 34, U * .13, 9, .28), ell(U * .56, 34, 9, 6, .28), ell(U * .57, -39, U * .13, 8.5, -.38), disc([U * .92, 17], 3.2), disc([U * .78, 14], 3)], L:[]}; },
  dragonfly:U => ({O:[ell(U * .56, 19, U * .44, 13, .09), ell(U * .52, -24, U * .4, 13.5, -.1)], H:[...range(3, i => ell(U * (.69 + i * .105), 20 + i * 1.6, U * .042, 7.4 - i * 1.5, .09)), ...range(3, i => ell(U * (.64 + i * .1), -26 - i * 1.4, U * .04, 7.6 - i * 1.5, -.1))], L:[]}),
  bee:U => ({O:[ell(U * .58, 17, U * .42, 21, .2), ell(U * .44, -24, U * .29, 16, -.2)], H:range(9, i => [U * (.5 + .14 * (i % 3)) + (Math.floor(i / 3) % 2) * U * .07, 32 - 11.5 * Math.floor(i / 3)]).map(c => range(6, k => pt(c, 5.2, k * PI / 3 + PI / 6))), L:[]}),
  steam:U => { const o = [[G.U0, 30], [U - 14, 34], ...range(7, i => pt([U - 14, 20], 14, PI / 2 - PI * i / 6 * .5)), ...range(7, i => pt([U - 20, -22], 20, -PI * i / 12)), [G.U0, -36]], n = 4, w = (U - 14 - G.U0) / n; return {O:[o], H:[...range(n, i => box(G.U0 + 5 + i * w, G.U0 + i * w + w - 1, -13, 7)), ...range(n - 1, i => box(G.U0 + 5 + i * w, G.U0 + i * w + w - 1, -35.5, -30))], L:[]}; },
  space:U => { const o = [[G.U0, 30], [U * .5, 22], [U * .96, -14], [U, -20], [U, -44], [U * .93, -44], [U * .86, -34], [U * .3, -40], [G.U0, -34]]; return {O:[o], H:[small([[U * .5, 9], [U * .88, -17], [U * .5, -17]], 2.4), disc([G.U0 + 17, -3], 7.5), disc([G.U0 + 33, -3], 5)], L:[]}; }
};
const RIB = [G.FZ - 1.5, -G.FZ - 4.5];   /* the ribs' middles when the plywood is 3 mm */
/* the plate of a wing: shapes joined with a band over each rib; the windows keep clear of the bands and of every edge */
function wing(id, U, zr, La, slots){ const D = WINGS[id](U), band = zr.map(w => cap([G.U0 + 7, w], [La, w], 7)), O = cut(uni(...D.O, ...band, box(G.U0, G.U0 + 12, zr[1] - 7, zr[0] + 7)), box(-40, G.U0, -90, 90)), H = [];   /* nothing nearer to the frames than U0 */
  D.H.filter(Boolean).forEach(h => polys(PC().difference([cl(h)], ...band.map(b => [cl(b)]))).forEach(g => { let r = g[0].filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .05; }); if(r.length < 3) return; let per = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; per += Math.hypot(p[0] - q[0], p[1] - q[1]); }); if(ar(r) < 22 || 4 * ar(r) / per < 3) return; if(sar(r) < 0) r = r.reverse();
    if(r.every(p => inn(O, p)) && gap(r, O) > 2.6 && [...H, ...slots].every(q => gap(q, r) > 2.6 && !inn(q, r[0]))) H.push(r); }));
  const L = D.L.map(l => { const P = []; for(let i = 0; i <= 40; i++){ const p = [l[0][0] + (l[1][0] - l[0][0]) * i / 40, l[0][1] + (l[1][1] - l[0][1]) * i / 40]; if(inn(O, p) && far(O, p) > 1.6 && [...H, ...slots].every(h => !inn(h, p) && far(h, p) > 1.2)) P.push(p); else if(P.length) break; } return P; }).filter(p => p.length > 5).map(p => [p[0], p[p.length - 1]]);
  return {O, H, L}; }

/* ---------- ten machines: windscreen, tail, propeller, prow, stand, windows of the hull ---------- */
const TYPES = {
  leonardo:{scr:"gothic", tail:"bat", spin:"mill", prow:"scroll", foot:"round", win:"oval"}, swan:{scr:"arch", tail:"fan", spin:"flower", prow:"scroll", foot:"wave", win:"drop"}, butterfly:{scr:"round", tail:"heart", spin:"flower", prow:"round", foot:"cloud", win:"heart"},
  dragonfly:{scr:"round", tail:"long", spin:"blade", prow:"round", foot:"wave", win:"ring"}, dragon:{scr:"gothic", tail:"bat", spin:"star", prow:"scroll", foot:"rock", win:"dia"}, bee:{scr:"arch", tail:"round", spin:"flower", prow:"round", foot:"cloud", win:"hex"},
  owl:{scr:"rays", tail:"fan", spin:"blade", prow:"scroll", foot:"round", win:"drop"}, steam:{scr:"low", tail:"plane", spin:"mill", prow:"blunt", foot:"round", win:"ring"}, space:{scr:"low", tail:"plane", spin:"star", prow:"blunt", foot:"rock", win:"ring"}, winter:{scr:"rays", tail:"fan", spin:"snow", prow:"sleigh", foot:"cloud", win:"star"}};
/* the windscreen of the cockpit, standing on y = 0: {o outline, h panes}. Owner, Dec 28 2026: flat animal figures in front «вообще не смотрится» — no figures here */
const half = (w, h, y) => [[w, 0], ...range(25, i => [w * Math.cos(PI * i / 24), y + (h - y) * Math.sin(PI * i / 24)]), [-w, 0]], lens = (R, H, y0, y1, a, b) => { const g = PC().intersection([cl(half(R, H, 8))], [cl(box(a, b, y0, y1))]); return big(g)[0]; };
const SCREENS = {arch:() => ({o:half(25, 27, 9), h:[lens(21, 23, 4, 40, -21, -8.2), lens(21, 23, 4, 40, -5.2, 5.2), lens(21, 23, 4, 40, 8.2, 21)]}),
  rays:() => ({o:[[25, 0], ...range(25, i => [25 * Math.cos(PI * i / 24), 3 + 25 * Math.sin(PI * i / 24)]), [-25, 0]], h:range(5, i => { const a = PI * i / 5 + .07, b = PI * (i + 1) / 5 - .07, q = .06; return [...range(7, k => pt([0, 4], 21, a + (b - a) * k / 6)), ...range(4, k => pt([0, 4], 10.5, b - q - (b - a - 2 * q) * k / 3))]; })}),
  round:() => ({o:uni(disc([-12.5, 13], 13), disc([12.5, 13], 13), box(-22, 22, 0, 9)), h:[disc([-12.5, 13], 8.8), disc([12.5, 13], 8.8)]}),
  gothic:() => { const g = (w, h, y) => [[w, y], ...range(11, i => { const u = (i + 1) / 11; return [w * (1 - u ** 1.7), y + (h - y) * (.42 * u + .58 * Math.sin(u * PI / 2))]; }), ...range(10, i => { const u = (10 - i) / 11; return [-w * (1 - u ** 1.7), y + (h - y) * (.42 * u + .58 * Math.sin(u * PI / 2))]; }), [-w, y]], sh = (R, x) => R.map(p => [p[0] + x, p[1]]); return {o:[[24, 0], ...g(24, 31, 5), [-24, 0]], h:[sh(g(7.2, 17, 4), 9), sh(g(7.2, 17, 4), -9), disc([0, 21], 4.4)]}; },
  low:() => ({o:[[25, 0], [25, 5], [17, 20], [-17, 20], [-25, 5], [-25, 0]], h:[[[2, 4], [20.5, 4], [20.5, 6], [14.8, 16.4], [2, 16.4]], [[-2, 16.4], [-14.8, 16.4], [-20.5, 6], [-20.5, 4], [-2, 4]]]})};
const heart = (c, k) => range(36, i => { const a = i * PI / 18; return [c[0] + k * Math.sin(a) ** 3, c[1] + k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + k * .1]; });
const WIN = {oval:(c, r) => ell(c[0], c[1], r * .75, r), drop:(c, r) => range(32, i => { const a = i * PI / 16; return [c[0] + r * .72 * Math.sin(a) * Math.sin(a / 2), c[1] + r * Math.cos(a)]; }), heart:(c, r) => heart(c, r * .82), ring:(c, r) => disc(c, r * .85), dia:(c, r) => [[c[0] - r * .7, c[1]], [c[0], c[1] - r], [c[0] + r * .7, c[1]], [c[0], c[1] + r]], hex:(c, r) => range(6, k => pt(c, r * .95, k * PI / 3)), star:(c, r) => star(c, r, .5, 6)};
/* propellers, radius r */
const SPIN = {mill:r => uni(disc([0, 0], 11), ...range(4, i => { const a = i * PI / 2, c = Math.cos(a), s = Math.sin(a); return [[0, -3.4], [r * .36, -3.4], [r * .42, -7], [r, -7], [r, 5], [0, 4]].map(([x, y]) => [x * c - y * s, x * s + y * c]); })), flower:r => uni(disc([0, 0], 12), ...range(6, i => ell(r * .6 * Math.cos(i * PI / 3), r * .6 * Math.sin(i * PI / 3), r * .4, r * .24, i * PI / 3))), blade:r => uni(disc([0, 0], 11), ...range(3, i => { const a = i * 2 * PI / 3; return ell(r * .55 * Math.cos(a), r * .55 * Math.sin(a), r * .45, r * .17, a + .12); })), star:r => star([0, 0], r, .5, 8), snow:r => uni(disc([0, 0], 11), ...range(6, i => cap([0, 0], pt([0, 0], r - 3, i * PI / 3), 3)), ...range(6, i => { const a = i * PI / 3, p = pt([0, 0], r * .62, a); return [cap(p, pt(p, r * .26, a + 1), 2.4), cap(p, pt(p, r * .26, a - 1), 2.4)]; }).flat())};
/* half a tail (x ≥ 0), w = distance behind its front edge */
const TAIL = {fan:() => range(5, i => cap([4 + i * 3, -14], pt([4 + i * 3, -14], 52 - i * 2, (-88 + i * 14) * PI / 180), 7.5)), bat:() => [[[0, -10], [34, -8], ...arc([34, -8], [50, -44], 3), [50, -44], ...arc([50, -44], [27, -58], -6), [27, -58], ...arc([27, -58], [0, -70], -6), [0, -70]]], heart:() => [heart([0, -40], 34).filter(p => p[0] >= -.01)], long:() => [cap([0, -10], [0, -76], 9), ell(16, -62, 20, 8, -.5)], round:() => [ell(0, -34, 34, 30)], plane:() => [[[0, -8], [30, -12], [56, -36], [56, -52], [0, -52]]]};
const FOOT = {round:() => [ell(0, 0, 66, 58)], wave:() => [ell(0, 0, 60, 54), ...range(12, i => disc([56 * Math.cos(i * PI / 6), 50 * Math.sin(i * PI / 6)], 13))], cloud:() => [ell(0, 0, 56, 46), disc([-46, 14], 24), disc([-24, 34], 26), disc([12, 38], 24), disc([46, 16], 25), disc([38, -28], 25), disc([0, -40], 22), disc([-40, -26], 24)], rock:() => [range(8, i => pt([0, 0], 68, i * PI / 4 + PI / 8))]};

function flyer(o){
  const t = +o.ply || 3, U = +o.W || 110, id = TYPES[o.type] ? o.type : "leonardo", Y = TYPES[id], parts = [], moves = {}, bad = [], scr = SCREENS[o.fscr] ? o.fscr : Y.scr, spn = SPIN[o.fspin] ? o.fspin : Y.spin;
  const C = [0, G.YC], H = [0, G.YH], put = (name, outer, holes, pos, rot, q) => { const p = Object.assign({name, outer, holes:holes || [], t, pos, rot, mat:"wood", marks:[]}, q); parts.push(p); return p; };
  const side = (nm, z, O, h, q) => put(nm, O, h, [0, 0, z], null, q), lie = (nm, y, O, h, q) => put(nm, O, h, [0, y, 0], HP, q);
  const ring = (c, r, lw) => ({k:"circle", x:c[0], y:c[1], r, lw:lw || .7}), dot = (c, r) => ({k:"circle", x:c[0], y:c[1], r:r || .8, fill:true}), line = (pts, lw) => ({k:"line", pts, lw:lw || .7});
  const kB = (c, w) => [at(c, box(-(w || 7) / 2 + FP, (w || 7) / 2 - FP, -t + FP, t - FP))], k1 = (c, w) => [at(c, box(-(w || 6) / 2 + FP, (w || 6) / 2 - FP, -t / 2 + FP, t / 2 - FP))], OUT = G.OUT, w1 = 7 + G.ST, w2 = w1 + G.ST, w3 = w2 + G.ST, w4 = w3 + G.ST, HR = G.HR, F1 = G.FZ, F2 = -G.FZ - t, eng = q => Object.assign({unit:"engine"}, q), zL = F1 - t - OUT / 2, zR = F2 - t - OUT, zr = [zL + t / 2, zR + t / 2], zF = F1 + t + OUT, zB = F2 + 2 * t + OUT, zE = F2 - OUT;   /* zF, zE = steps for what stands outside the two frames, zB = inside behind */
  /* its own rounding (part.hard keeps kd-soft.js off): the two ends R 1, the edge of a step only .2, so that the step stays a flat stop of .4 mm and more */
  const ease = (Q, z1, z0) => Q.flatMap((p, i) => { const a = Q[(i + Q.length - 1) % Q.length], b = Q[(i + 1) % Q.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], end = Math.min(Math.abs(p[1] + z1), Math.abs(p[1] + z0)) < .01, r = end ? 1 : .2;
    return v[0] * u[1] - v[1] * u[0] < 0 ? [p] : range(end ? 7 : 3, k => { const g = k / (end ? 6 : 2) * PI / 2, x = r * (1 - Math.sin(g)), y = r * (1 - Math.cos(g)); return [p[0] + u[0] * x + v[0] * y, p[1] + u[1] * x + v[1] * y]; }); });
  /* a strip with steps: [[z from, z to, width]…] from the tail to the nose, drawn as (x, −z) round x = c */
  const steps = (c, W) => { const e = W.flatMap(([a, b, w]) => [[w / 2, a], [w / 2, b]]), q = e.concat(e.map(([x, z]) => [-x, z]).reverse()).map(([x, z]) => [c + x, -z]).reverse(); return ease(q.filter((p, i) => { const m = q[(i + 1) % q.length]; return Math.hypot(p[0] - m[0], p[1] - m[1]) > 1e-6; }), Math.max(...W.map(w => w[1])), Math.min(...W.map(w => w[0]))); };
  const strip2 = (nm, c, W, q) => [0, 1].forEach(j => put(nm + "AB"[j], steps(0, W), [], [0, c[1] - t + j * t, 0], HP, Object.assign({sharp:true, hard:true, mat:"wood2"}, q, {seq:q.seq + j / 10})));

  /* ---------- 1. the engine: everything that lies on the four shafts between the two frames ---------- */
  const mn = {move:"main"}, hd = {move:"crank"};
  const zk = F1 - 2 * t - OUT, zn = G.ZN, zi = zn - t - OUT, zo = zn + t + OUT;
  strip2("shaft", C, [[zE - t - 1.6, zE, 7], [zE, zB, w1], [zB, zk, w4], [zk, zF, w3], [zF, zi, w2], [zi, zo, w1], [zo, zo + 5 * t + 1.6, 7]], eng({seq:1, stage:"shaft", move:"main"}));
  side("flange", zk, disc(C, 24), [...kB(C, w3), ...range(6, i => disc(pt(C, 15.5, i * PI / 3), 4.6))], eng({seq:2, stage:"ecc", mat:"wood", marks:[ring(C, 22)], ...mn}));
  const ec = [G.E, G.YC]; side("ecc", zk + t, disc(ec, G.RE, 90), kB(C, w3), eng({seq:2.1, stage:"ecc", mat:"wood2", sharp:true, marks:[ring(ec, 13), dot([ec[0] + 9, ec[1]], 1)], ...mn}));
  /* the slide: window for the eccentric, stem with two notches */
  const rh = 3.2, hs = G.HS, st = 9, nw = G.A - G.I;
  const slide = cut(uni(box(-hs, hs, G.YC - 20, G.YC + 20), box(-st, st, G.YC + 10, G.YN + 8)), ...[1, -1].map(s => box(...(s > 0 ? [nw - rh - .4, 20] : [-20, -nw + rh + .4]), G.YN - rh - .15, G.YN + rh + .15)));
  side("slide", zL, slide, [box(-G.RE - G.E - .2, G.RE + G.E + .2, G.YC - G.RE - .12, G.YC + G.RE + .12)], eng({seq:3, stage:"slide", sharp:true, mat:"wood", move:"slide", marks:[line([[-hs + 2.6, G.YC - 17], [-hs + 2.6, G.YC + 17]], .5), line([[hs - 2.6, G.YC - 17], [hs - 2.6, G.YC + 17]], .5)]}));
  /* wing levers and ribs. Right wing drawn, the left one mirrored */
  const La = Math.min(U * .66, 86), cb = Math.cos(G.LIFT), sb = Math.sin(G.LIFT), turn = ([x, y]) => [G.A + x * cb - y * sb, G.YN + x * sb + y * cb], tabs = [[G.U0 + 7, G.U0 + 19], [La - 14, La - 3]];
  const beam = [[0, -7], [12, -5.5], [La * .55, -1.5], [La, 1.6], [La + 2, G.UP], [6, G.UP], [0, 8]], tab = tabs.map(([a, b]) => box(a, b, G.UP - 1, G.UP + t)), lever = [[G.A, G.YN - 6], [G.A, G.YN + 6], [nw + 5, G.YN + 2.1], [nw, G.YN + 2.1], [nw, G.YN - 2.1], [nw + 5, G.YN - 2.1]];
  const lh = range(3, i => { const x = 13 + (La - 20) * (i + .5) / 3.4; return ell(x, G.UP - 5 + i * .6, (La - 20) / 9, 2.2 - i * .3); }).filter((_, i) => i < 2);
  [1, -1].forEach(s => { const u = s > 0 ? "R" : "L", m = s > 0 ? r => r : flip, w = {move:"wing" + u}, P = [s * G.A, G.YN], j = s > 0 ? 0 : .1;
    put("pivot" + u, steps(P[0], [[zR - t - 1.6, zE, 6], [zE, zB, 7.2], [zB, zL, 8.4], [zL, zF, 7.2], [zF, zF + t + 1.6, 6]]), [], [0, P[1] - t / 2, 0], HP, eng({seq:4 + j, stage:"pivot", sharp:true, hard:true, mat:"wood2", ...w}));
    side("lever" + u, zL, m(uni(disc([G.A, G.YN], 8.5), lever, disc([nw, G.YN], rh, 40), beam.map(turn), ...tab.map(r => r.map(turn)))), [...k1(P, 7.2), ...lh.map(r => m(r.map(turn)))], eng({seq:5 + j, stage:"lever", sharp:true, mat:"wood2", marks:[ring(P, 6.6, .5)], ...w}));
    side("bossF" + u, F1, disc(P, 6.5), k1(P, 7.2), eng({seq:7 + j, stage:"boss", mat:"wood2", ...w})); side("capF" + u, zF, disc(P, 9.5), k1(P), eng({seq:7.2 + j, stage:"boss", marks:[ring(P, 7.4)], ...w}));
    side("capB" + u, zB - t, disc(P, 9.5), k1(P, 7.2), eng({seq:10 + j, stage:"stopB", ...w})); side("bossB" + u, F2, disc(P, 6.5), k1(P, 7.2), eng({seq:12 + j, stage:"bossB", mat:"wood2", ...w}));
    side("rib" + u, zR, m(uni(disc([G.A, G.YN], 8.5), beam.map(turn), ...tab.map(r => r.map(turn)))), [...k1(P), ...lh.map(r => m(r.map(turn)))], eng({seq:13 + j, stage:"rib", sharp:true, mat:"wood2", marks:[ring(P, 6.6, .5)], ...w}));
    side("capE" + u, zR - t, disc(P, 8.5), k1(P), eng({seq:14 + j, stage:"rib", marks:[ring(P, 6.4)], ...w})); });
  /* the shaft of the handle goes through the front frame when that one stands; then the disc from behind up to the step in the wall */
  strip2("hand", H, [[zE - t - 1.6, zE, 7], [zE, zB, w1], [zB, F1 - OUT, w2], [F1 - OUT, zF, w3], [zF, zF + 3 * t + 1.6, 7]], eng({seq:6.3, stage:"hand", move:"crank"}));
  side("handC", F1 - t - OUT, disc(H, 11.5), kB(H, w2), eng({seq:6.5, stage:"handC", marks:[ring(H, 9)], ...hd}));
  /* the two frames */
  const HB = G.HB, ty = [[60, 70], [86, 96]], hr = HR + TURN, frame = (() => { const w = 37, y0 = G.TOP + 1.2, lx = range(16, i => { const y = t + (55 - t) * i / 15; return [HB - 9 * Math.sin(PI * i / 15) ** 2, y]; }), leg = [...lx, ...lx.map(p => [-p[0], p[1]]).reverse()]; return uni(box(-HB, HB, 54, y0 + 1), leg, box(-14, 14, 0, t + 1), ...ty.map(([a, b]) => box(-HB - t, HB + t, a, b)), [[-w, y0], [w, y0], [w, G.YN + 4], ...range(15, i => { const a = PI * (i + .5) / 15; return [w * Math.cos(a), G.YN + 4 + 13 * Math.sin(a)]; }), [-w, G.YN + 4]]); })();
  const fh = [disc(C, hr), disc(H, hr), disc([G.A, G.YN], 6.5 + TURN), disc([-G.A, G.YN], 6.5 + TURN), ...[-1, 1].flatMap(s => [ell(s * 20, 59, 4, 8), ell(s * 18.5, 92, 4.6, 6.5)]), WIN[Y.win]([0, 14], 7)], fm = [ring(C, 10.5), ring(H, 10.5), ring([G.A, G.YN], 9), ring([-G.A, G.YN], 9), ring([0, G.YN + 2], 6), dot([0, G.YN + 2], 1.6), ...range(8, i => dot(pt([0, G.YN + 2], 8.2, i * PI / 4), .6)), line([[-HB + 4, 4.9], [HB - 4, 4.9]])];
  side("frameF", F1, frame, fh, eng({seq:6, stage:"frame", mat:"wood", marks:fm}));
  side("hubF", F1, disc(C, HR), kB(C, w3), eng({seq:7.4, stage:"hub", mat:"wood2", ...mn})); side("washF", zF, disc(C, 11.5), kB(C, w2), eng({seq:7.5, stage:"hub", marks:[ring(C, 9)], ...mn}));
  side("hubH", F1, disc(H, HR), kB(H, w3), eng({seq:7.6, stage:"hub", mat:"wood2", ...hd})); side("washH", zF, disc(H, 11.5), kB(H), eng({seq:7.7, stage:"hub", marks:[ring(H, 9)], ...hd}));
  const KG = root.KGear, psi = PI / 2, gh = (c, r, k, q) => range(q, i => disc(pt(c, r, i * 2 * PI / q + psi), k));
  side("gearM", zF + t, KG.gear(G.MO, G.Z2, {x:0, y:G.YC, rot:psi + PI + PI / G.Z2}), kB(C, w2), eng({seq:8, stage:"gearM", sharp:true, marks:[ring(C, 10)], ...mn}));
  side("gearH", zF + t, KG.gear(G.MO, G.Z1, {x:0, y:G.YH, rot:psi}), [...kB(H), ...gh(H, 15, 4.6, 6)], eng({seq:8.1, stage:"gearH", sharp:true, mat:"wood2", marks:[ring(H, 8)], ...hd}));
  side("stopC", zB - t, disc(C, 11.5), kB(C, w1), eng({seq:10.3, stage:"stopB", marks:[ring(C, 9)], ...mn})); side("stopH", zB - t, disc(H, 11.5), kB(H, w1), eng({seq:10.4, stage:"stopB", marks:[ring(H, 9)], ...hd}));
  side("frameB", F2, frame.map(p => p.slice()), fh.map(h => h.slice()), eng({seq:11, stage:"frameB", mat:"wood", marks:[]}));
  side("hubBC", F2, disc(C, HR), kB(C, w1), eng({seq:12.3, stage:"bossB", mat:"wood2", ...mn})); side("endC", zE - t, disc(C, 11.5), kB(C), eng({seq:13.3, stage:"end", ...mn}));
  side("hubBH", F2, disc(H, HR), kB(H, w1), eng({seq:12.4, stage:"bossB", mat:"wood2", ...hd})); side("endH", zE - t, disc(H, 11.5), kB(H), eng({seq:13.4, stage:"end", ...hd}));
  /* the bearing at the nose */
  const nT = [G.YC - 4, G.YC + 14];
  side("noseIn", zi, disc(C, 11.5), kB(C, w1), eng({seq:20, stage:"nose", mat:"wood2", ...mn}));
  side("nose", zn, uni(box(-HB, HB, G.YC - 5, G.TOP - 4), disc(C, 19), box(-HB - t, HB + t, ...nT)), [disc(C, hr)], eng({seq:21, stage:"nose", marks:[ring(C, 10.5), ring(C, 16.5), ...range(12, i => dot(pt(C, 13.5, i * PI / 6), .7))]}));
  side("noseH", zn, disc(C, HR), kB(C, w1), eng({seq:22, stage:"noseH", mat:"wood2", ...mn})); side("noseW", zo, disc(C, 11.5), kB(C), eng({seq:22.1, stage:"noseH", marks:[ring(C, 9)], ...mn}));

  /* ---------- 2. the two walls of the hull (also the guides of the slide), pushed on from both sides ---------- */
  const T0 = G.TOP, rise = {scroll:9, round:0, blunt:0, sleigh:20}[Y.prow], ze = zn + t + 5, zt = -92, pw = 26, zp = G.ZP, zb = G.ZB, low = z => 62 + 24 * ((Math.abs(z) - pw) / (Math.abs(zt) - pw)) ** 2.6;
  const top = z => T0 + (z > zp + t + 4 ? rise * ((z - zp - t - 4) / (ze - zp - t - 4)) ** 2 : 0), tt = [[-62, -50], [-88, -78]], nd = 11;
  const ft0 = range(15, i => { const u = i / 14; return [17 - 6 * Math.sin(PI * Math.min(1, u * 1.35)) * (u < .74 ? 1 : 0) + (u > .45 ? 12 * ((u - .45) / .55) ** 1.8 : 0), t + (60 - t) * u]; });
  let hull = [[-17, t], [17, t], ...ft0.slice(1),  ...range(16, i => { const z = pw + 4 + (ze - pw - 4) * i / 15; return [z, low(z)]; }), ...range(14, i => { const z = ze - (ze - zp - t - 4) * i / 13; return [z, top(z)]; }), [zt + 6, T0], ...range(4, i => pt([zt + 6, T0 - 6], 6, PI / 2 + (i + 1) * PI / 8)), ...range(16, i => { const z = zt + (-pw - 4 - zt) * i / 15; return [z, Math.min(low(z), T0 - 8)]; }), ...ft0.slice(1).map(p => [-p[0], p[1]]).reverse()];
  hull = uni(hull, box(-13, 13, 0, t + 1), ...tt.map(([a, b]) => box(a, b, T0 - 2, T0 + t)), ...(rise ? [disc([ze - 6, top(ze) - 3], 8.5)] : []));
  hull = cut(hull, ...[zp, zb].map(z => box(z + FP, z + t - FP, T0 - nd, T0 + 30)));
  const wr = 9.5, wz = [-54, -34, 47], hh = [...[F1, F2].flatMap(z => ty.map(([a, b]) => box(z + FP, z + t - FP, a + FP, b - FP))), box(zn + FP, zn + t - FP, nT[0] + FP, nT[1] - FP), ...wz.map(z => WIN[Y.win]([z, 81], z === 47 ? 8 : wr)), WIN[Y.win]([-79, 90], 5), WIN[Y.win]([0, 44], 9), ell(0, 77, 11, 11)];
  const nm = String(o.text || "").slice(0, 12), hm = [ring([0, 77], 13.4), line([[-86, T0 - 3.2], [zb - 2, T0 - 3.2]]), line([[zb + t + 2, T0 - 3.2], [zp - 2, T0 - 3.2]]), ...(rise ? [ring([ze - 6, top(ze) - 3], 5.6), ring([ze - 6, top(ze) - 3], 3), dot([ze - 6, top(ze) - 3], 1)] : []), line([[-13, 9], [13, 9]]), ring([0, 26], 4.4), dot([0, 26], 1.2)];
  const mirrorM = k => k.pts ? Object.assign({}, k, {pts:k.pts.map(p => [-p[0], p[1]])}) : Object.assign({}, k, {x:-k.x}), tx = nm ? [{k:"text", text:nm, x:0, y:94, size:Math.min(6, 32 / Math.max(5, nm.length) * 1.5)}] : [];
  put("hullL", hull, hh, [-HB, 0, 0], VB, {seq:30, stage:"hullL", mat:"wood", marks:[...hm, ...tx]});
  put("hullR", flip(hull), hh.map(flip), [HB, 0, 0], [0, PI / 2, 0], {seq:31, stage:"hullR", mat:"wood", marks:[...hm.map(mirrorM), ...tx]});
  /* the stand: slots for the feet of frames and walls */
  lie("base", 0, uni(...FOOT[Y.foot]()), [...[F1, F2].map(z => box(-14 + FP, 14 - FP, -z - t + FP, -z - FP)), box(HB + FP, HB + t - FP, -13 + FP, 13 - FP), box(-HB - t + FP, -HB - FP, -13 + FP, 13 - FP)], {seq:32, stage:"base", mat:"wood2", marks:[...range(24, i => dot(pt([0, 0], 44, i * PI / 12), .8)), ring([0, 0], 41.5)]});

  /* ---------- 3. the windscreen, the bulkhead of the tail, the tail ---------- */
  const lapO = (z, body) => cut(uni(body, box(-HB - t - 5, HB + t + 5, T0 - nd, T0)), ...[1, -1].map(s => s > 0 ? box(HB + FP, HB + t - FP, T0 - 60, T0 - nd / 2) : box(-HB - t + FP, -HB - FP, T0 - 60, T0 - nd / 2)));
  { const q = SCREENS[scr](), up = R => R.map(p => [p[0], p[1] + T0 + 1]), O = lapO(zp, uni(up(q.o), box(-HB + .2, HB - .2, G.YC + 9, T0), box(-20, 20, T0 - 1, T0 + 2)));
    side("screen", zp, O, q.h.map(up), {seq:40, stage:"screen", sharp:true, mat:"wood2", marks:[line([[-HB + 5, T0 - 3.5], [HB - 5, T0 - 3.5]]), ...range(7, i => dot([-18 + i * 6, T0 - 7], .8))]}); }
  side("back", zb, lapO(zb, uni(box(-HB + .2, HB - .2, 76, T0), ell(0, 78, 22, 9))), [WIN[Y.win]([0, 84], 9)], {seq:41, stage:"back", sharp:true, mat:"wood2", marks:[ring([0, 84], 11.4)]});
  { const h = TAIL[Y.tail]().map(r => r.map(p => [p[0], p[1] - 42])), O = uni(...h, ...h.map(flip), box(-HB - t - 5, HB + t + 5, -93, -45)), sl = tt.flatMap(([a, b]) => [box(HB + FP, HB + t - FP, a + FP, b - FP), box(-HB - t + FP, -HB - FP, a + FP, b - FP)]), v = r => r.map(p => [p[0], -p[1]]).reverse(), fin = box(-t / 2 + FP, t / 2 - FP, -84 + FP, -58 - FP), orn = [1, -1].map(s => WIN[Y.win]([s * 15, -70], 8)).concat([[0, -104]].map(c => WIN[Y.win](c, 5.5))).filter(r => r.every(p => inn(O, p)) && gap(r, O) > 3);
    lie("tail", T0, v(O), [...sl, fin, ...orn].map(v), {seq:42, stage:"tail", mat:"wood", marks:[line([[-HB + 2, 49], [HB - 2, 49]])]});
    /* the rudder stands in the tail */
    const R = uni([[-84, 0], [-58, 0], [-58, t + 1], [-84, t + 1]], [[-88, t], [-54, t], ...arc([-54, t], [-86, 40], 6), [-86, 40], ...range(7, i => pt([-90, 36], 6, PI / 2 + PI * i / 7)), [-98, t + 14], [-94, t]]);
    put("rudder", R.map(p => [p[0], p[1] + T0]), [WIN[Y.win]([-83, T0 + 16], 5)], [t / 2, 0, 0], VB, {seq:43, stage:"rudder", mat:"wood2", marks:[]}); }

  /* ---------- 4. the propeller, the handle, the wings ---------- */
  const zs = zo + t; side("spacer", zs, disc(C, 9.5), kB(C), {seq:50, stage:"prop", mat:"wood2", ...mn});
  side("prop", zs + t, at(C, SPIN[spn](34)), kB(C), {seq:51, stage:"prop", sharp:true, mat:"wood", marks:[ring(C, 8)], ...mn}); side("propS", zs + 2 * t, star(C, 17, .72, 8), kB(C), {seq:52, stage:"prop", mat:"wood2", marks:[ring(C, 8.4)], ...mn});
  side("propN", zs + 3 * t, disc(C, 9), kB(C), {seq:53, stage:"prop", marks:[ring(C, 6.8)], ...mn});
  const zc = zF + 2 * t, K = [0, G.YH - 20]; side("crank", zc, uni(disc(H, 11.5), disc(K, 8.5), box(-6, 6, K[1], H[1])), [...kB(H), box(-5 + FP, 5 - FP, K[1] - t / 2 + FP, K[1] + t / 2 - FP)], {seq:55, stage:"crank", mat:"wood", marks:[ring(H, 9)], ...hd});
  put("grip", uni(box(-5, 5, zc, zc + t + 1), box(-6.5, 6.5, zc + t, zc + t + 22)).map(p => [p[0], -p[1]]).reverse(), [], [0, K[1] - t / 2, 0], HP, {seq:56, stage:"grip", mat:"wood2", round:3, ...hd});
  { const sl = zr.flatMap(w => tabs.map(([a, b]) => box(a + FP, b - FP, w - t / 2 + FP, w + t / 2 - FP))), W = wing(id, U, zr, La, sl), v = r => r.map(p => [p[0], -p[1]]).reverse(), hO = v(W.O), hH = [...sl, ...W.H].map(v), lm = W.L.map(l => line(l.map(p => [p[0], -p[1]]), .8));
    [1, -1].forEach(s => { const u = s > 0 ? "R" : "L"; put("wing" + u, s > 0 ? hO : flip(hO), s > 0 ? hH : hH.map(flip), [s * (G.A - G.UP * sb), G.YN + G.UP * cb, 0], [-PI / 2, -s * G.LIFT, 0], {seq:60 + (s > 0 ? 0 : .1), stage:"wing", mat:"wood", round:1, marks:s > 0 ? lm : lm.map(mirrorM), move:"wing" + u}); }); }

  /* ---------- 5. motion ---------- */
  const SP = .3, sm = -SP * G.Z1 / G.Z2, N = 360, dy = range(N + 1, i => G.E * Math.sin(2 * PI * i / N)), al = dy.map(d => Math.asin(d / G.I)), nul = dy.map(() => 0);
  moves.crank = {axis:"z", origin:[0, G.YH, 0], spin:SP}; moves.main = {axis:"z", origin:[0, G.YC, 0], spin:sm};
  moves.slide = {axis:"z", origin:[0, G.YC, 0], spin:sm, tab:{a:nul, x:nul, y:dy}}; moves.wingR = {axis:"z", origin:[G.A, G.YN, 0], spin:sm, tab:{a:al.map(a => -a), x:nul, y:nul}}; moves.wingL = {axis:"z", origin:[-G.A, G.YN, 0], spin:sm, tab:{a:al, x:nul, y:nul}};
  return {parts, moves, extras:[], light:null, auto:"crank", order:true, solo:true, run:[], cam:{k:1.06, up:.62, ph:1.12}, names:root.KDFlyer.NAMES, say:root.KDFlyer.SAY, size:{w:2 * (G.A + U), d:200, h:172}, flyer:{id, U, La, bad}};
}
root.STK = Object.assign(root.STK || {}, {flyer}); root.KDFlyer = Object.assign(root.KDFlyer || {}, {TYPES, WINGS, SPIN, SCREENS, WIN, G, wing});
STM.KINDS.flyer = {type:Object.keys(TYPES), W:[96, 124, 110, 2], fscr:["auto", ...Object.keys(SCREENS)], fspin:["auto", ...Object.keys(SPIN)], text:""};
STM.SIZEFIX = Object.assign(STM.SIZEFIX || {}, {flyer:[96, 124]}); STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {flyer:96});
})(typeof window !== "undefined" ? window : globalThis);
