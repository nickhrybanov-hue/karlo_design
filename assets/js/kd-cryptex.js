/* Karlo_design — CRYPTEX (owner, Dec 25 2026: «давай сделаем Cryptex»). A real mechanism of flat 3 mm birch, no glue: rings with letters on a tube, a drawer inside
   that slides out only when the code word stands on the reading line.
   Model mm: x = along the tube (the drawer comes out to +x), y = up, z = to the viewer. An angle f goes from the top (0) over the front (90°) to the bottom (180°).
   - RAILS   = two long plates; everything fixed is threaded on them. Left: a key bar through both tongues. Right: hooks held by a LOCK DISC that is put on and turned (bayonet).
               The drawer runs through the square hole of that disc, so with the drawer in it cannot turn back: the lock locks itself.
   - CAGE    = hubA + bridges + hubB: two round hubs, one ring turns on them. Between two cages a spacer, wider than the bore: the ring cannot walk along the tube.
   - RING    = drA + one tile per symbol + drB. In both bores, at the bottom when the right letter is on the line, a GATE.
   - DRAWER  = floor, back, two sides that end in the tongues of the handle (a key bar behind the knob: a pull goes straight into the sides), and the COMB below the floor.
               One tooth of the comb stands inside every ring: it passes both discs of a ring only through the gates.
   - The code is made while building: the tile of the right letter goes to the dot inside the ring. Turn the lock disc with the drawer out → take the rings off → a new word.
   - TRAPS   (owner: «думай, как да Винчи думал») = shallow false gates in drB, 0–3 a ring. The teeth have a low step in front: on a trap the drawer gives some millimetres more and
               sticks again (the high step meets the disc), so feeling for the letters by pulling leads the thief astray. Without traps the teeth are full.
   - The handle steps down by the golden section; the Renaissance look is drawn with compasses only and carries Leonardo's motto in mirror writing.
   part.seq / stage / unit = its step in the guide. Moves: r1… (step), box (tab, locks) — see studio3d.js. Texts: kd-cryptex-text.js, menu: kd-cryptex-menu.js. */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.mech) return;
const M = STM.mech, {circle, rect, rrect} = STM.geo, PI = Math.PI, FP = M.FIT_PRESS, VB = [0, PI / 2, 0], VL = [0, -PI / 2, 0], HP = [-PI / 2, 0, 0], hyp = Math.hypot, S = 11, SLIP = .12;
const range = (n, f) => Array.from({length:Math.max(0, n)}, (_, i) => f(i)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), area = Q => Q.reduce((s, p, i) => { const q = Q[(i + 1) % Q.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, ccw = Q => area(Q) < 0 ? Q.slice().reverse() : Q;
const rn = Q => { const r = Q.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]).filter((p, i, a) => { const n = a[(i + 1) % a.length]; return p[0] !== n[0] || p[1] !== n[1]; }); return [[...r, r[0]]]; }, op = (f, Q) => root.polygonClipping[f](...Q.map(rn));
const big = r => { const s = r.slice().sort((a, b) => Math.abs(area(b[0])) - Math.abs(area(a[0])))[0]; return {o:ccw(s[0].slice(0, -1)), h:s.slice(1).map(h => h.slice(0, -1))}; }, uni = (...Q) => big(op("union", Q)).o, cut = (a, ...Q) => big(op("difference", [a, ...Q]));
const inside = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [a, b] = P[i], [d, f] = P[j]; if((b > y) !== (f > y) && x < (d - a) * (y - b) / (f - b) + a) c = !c; } return c; };
const box = (a, b, c, d) => rect(Math.min(a, b), Math.min(c, d), Math.abs(b - a), Math.abs(d - c)), pt = (f, r) => [r * Math.sin(f), r * Math.cos(f)], rot = (Q, a) => Q.map(([z, y]) => [z * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - z * Math.sin(a)]);   /* angle f → f + a */
const quad = (f, r0, r1, w) => [[-w, r0], [w, r0], [w, r1], [-w, r1]].map(([s, r]) => [r * Math.sin(f) + s * Math.cos(f), r * Math.cos(f) - s * Math.sin(f)]), disc = r => circle(0, 0, r, Math.max(36, Math.ceil(r * 2.6)));

/* rim: edge of the end caps, ring: edge of the letter rings, grip: the knob, art: engraving of the caps, pic: two small pictures (KDArt) */
const TYPES = {
  davinci:{rim:"round", ring:"round", grip:"rings", art:"flower", pic:"motto"}, steam:{rim:"gear", ring:"gear", grip:"cross", art:"gear", pic:"p_gear"}, pirate:{rim:"scallop", ring:"round", grip:"cross", art:"compass", pic:"anchor"},
  castle:{rim:"poly", ring:"poly", grip:"cross", art:"rose", pic:"fence"}, space:{rim:"round", ring:"round", grip:"star", art:"star", pic:"p_planet"}, magic:{rim:"scallop", ring:"scallop", grip:"star", art:"owl", pic:"p_moon"},
  pharaoh:{rim:"poly", ring:"round", grip:"rings", art:"sun", pic:"pyramid"}, forest:{rim:"scallop", ring:"scallop", grip:"rings", art:"rose", pic:"p_leaf"}
};
const POOL = [[/[0-9]/, "0123456789+="], [/[А-ЯЁІЇЄҐ]/, "АБВГДЕЖЗИКЛМНОПРСТУФХЧЯ"], [/./, "ABCDEFGHIJKLMNOPRSTUVWYZ"]];
const word = s => { const w = [...String(s || "").toUpperCase()].filter(c => /[0-9A-ZÄÖÅÜА-ЯЁІЇЄҐ]/.test(c)).slice(0, 7); return w.length < 3 ? [..."KARLO"] : w; };
/* the symbols of a ring in the order of the alphabet, the right one first: from outside nothing shows which one it is */
function letters(c, n, seed){ const P = [...POOL.find(p => p[0].test(c))[1]].filter(x => x !== c); let s = seed * 7919 + 17; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, L = [c]; while(L.length < n) L.push(P.splice(Math.floor(rnd() * P.length), 1)[0]); L.sort((a, b) => a < b ? -1 : 1); const i = L.indexOf(c); return L.slice(i).concat(L.slice(0, i)); }

/* the outline of a disc: r = the biggest radius anywhere */
function rim(kind, r, n){
  if(kind === "gear"){ const N = n || 24, k = 2 * PI / N; return range(N, i => [[-.3, r - 2], [-.2, r], [.2, r], [.3, r - 2]].map(([a, q]) => pt((i + a) * k, q))).flat(); }
  if(kind === "scallop"){ const N = n || 18; return range(N * 8, i => pt(i * 2 * PI / N / 8, r - 1.7 * (1 - Math.abs(Math.cos(i * PI / 8))))); }
  if(kind === "poly"){ const N = n || 16; return range(N, i => pt((i + .5) * 2 * PI / N, r)); }
  return disc(r);
}
/* engraving */
const line = (pts, lw) => ({k:"line", pts, lw:lw || .5}), ringM = (r, lw) => ({k:"circle", x:0, y:0, r, lw:lw || .5}), solid = (...rings) => ({k:"rings", rings, fill:true});
function motif(name, r){
  const star = (n, a, b, f0) => range(2 * n, i => pt((f0 || 0) + i * PI / n, i % 2 ? b : a));
  if(name === "compass") return [ringM(r), ringM(r - 2.2), ...range(4, i => solid([[0, 0], pt(i * PI / 2 + PI / 4, r * .2), pt(i * PI / 2, r - 3.2)])), ...range(4, i => line([[0, 0], pt(i * PI / 2 - PI / 4, r * .2), pt(i * PI / 2, r - 3.2)])), ...range(4, i => line([pt(i * PI / 2 + PI / 4 - .32, r * .34), pt(i * PI / 2 + PI / 4, r * .66), pt(i * PI / 2 + PI / 4 + .32, r * .34)])), ...range(32, i => line([pt(i * PI / 16, r - 2.2), pt(i * PI / 16, r)], .4))];
  if(name === "rose") return [ringM(r), ...range(8, i => { const c = pt(i * PI / 4, r * .56); return {k:"circle", x:c[0], y:c[1], r:r * .4, lw:.5}; }), ringM(r * .17), {k:"circle", x:0, y:0, r:r * .08, fill:true}];
  if(name === "sun") return [ringM(r), ringM(r * .4), ringM(r * .32, .4), ...range(16, i => i % 2 ? line([pt(i * PI / 8, r * .47), pt(i * PI / 8, r * .8)], .7) : solid([pt(i * PI / 8 - .16, r * .47), pt(i * PI / 8 + .16, r * .47), pt(i * PI / 8, r - 1.6)]))];
  if(name === "gear") return [ringM(r), {k:"poly", pts:range(12, i => [[-.3, .7], [-.18, .88], [.18, .88], [.3, .7]].map(([a, q]) => pt((i + a) * PI / 6, q * r))).flat(), lw:.6}, ringM(r * .5), ...range(6, i => { const c = pt(i * PI / 3 + PI / 6, r * .34); return {k:"circle", x:c[0], y:c[1], r:r * .1, lw:.5}; })];
  if(name === "star") return [ringM(r), solid(star(5, r * .62, r * .25)), ...range(10, i => solid(star(4, r * (i % 2 ? .1 : .07), .5).map(q => { const c = pt(i * PI / 5 + PI / 10 + (i % 2) * .1, r * (i % 2 ? .8 : .7)); return [q[0] + c[0], q[1] + c[1]]; })))];
  /* 19 equal circles, every one through the middles of its neighbours: one opening of the compasses draws all of it */
  if(name === "flower"){ const q = r / 3, C = []; for(let a = -2; a <= 2; a++) for(let c = -2; c <= 2; c++) if(Math.abs(a + c) <= 2) C.push([(a + c / 2) * q, c * q * Math.sqrt(3) / 2]); const arc = (c, f, d) => range(9, i => { const g = f + d * i / 8; return [c[0] + q * Math.cos(g), c[1] + q * Math.sin(g)]; });
    return [ringM(r, .7), ...C.map(c => ({k:"circle", x:c[0], y:c[1], r:q, lw:.4})), ...range(6, i => { const f = i * PI / 3, a = [q * Math.cos(f - PI / 3), q * Math.sin(f - PI / 3)], b = [q * Math.cos(f + PI / 3), q * Math.sin(f + PI / 3)]; return solid(arc(a, f + PI * 2 / 3, -PI / 3).concat(arc(b, f - PI / 3, -PI / 3))); })]; }
  if(name === "none") return [ringM(r), ringM(r - 2)];
  return [ringM(r), ringM(r - 1.6)];
}
/* letters of single strokes (box 4 × 6) for the motto; (x to the right, y up) */
const STROKE = {O:[[1.2, 0, 0, 1.4, 0, 4.6, 1.2, 6, 2.8, 6, 4, 4.6, 4, 1.4, 2.8, 0, 1.2, 0]], S:[[4, 5, 3, 6, 1, 6, 0, 5, 0, 4, 1, 3.2, 3, 2.8, 4, 2, 4, 1, 3, 0, 1, 0, 0, 1]], T:[[0, 6, 4, 6], [2, 6, 2, 0]], I:[[2, 0, 2, 6]], N:[[0, 0, 0, 6, 4, 0, 4, 6]], A:[[0, 0, 2, 6, 4, 0], [.8, 2.2, 3.2, 2.2]], R:[[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0, 3], [2, 3, 4, 0]], G:[[4, 5, 3, 6, 1.2, 6, 0, 4.6, 0, 1.4, 1.2, 0, 3, 0, 4, 1, 4, 2.8, 2.4, 2.8]], E:[[4, 0, 0, 0, 0, 6, 4, 6], [0, 3, 3, 3]]};
/* Leonardo's own motto («hostinato rigore», stubborn rigour) round a circle. A plate seen from its engraved side turns it over: mirror writing, as he wrote */
function motto(r, h){ const T = [..."OSTINATO RIGORE "], k = h / 6; return T.flatMap((c, i) => (STROKE[c] || []).map(q => { const f = (i - 7) * 2 * PI / T.length; return line(range(q.length / 2, j => { const x = (q[2 * j] - 2) * k, y = r - h / 2 + q[2 * j + 1] * k; return [x * Math.cos(f) + y * Math.sin(f), y * Math.cos(f) - x * Math.sin(f)]; }), .6); })).concat([(() => { const c = pt(8 * 2 * PI / T.length, r); return {k:"circle", x:c[0], y:c[1], r:.8, fill:true}; })()]); }
/* a picture of KDArt as engraving: outline + its own lines, h mm high, in the middle of (x, y) */
function pic(name, x, y, h){ const a = root.KDArt && root.KDArt.get(name); if(!a) return []; const X = a.o.map(p => p[0]), Y = a.o.map(p => p[1]), b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], k = h / Math.max(b[3] - b[1], b[2] - b[0]), f = R => R.map(p => [x + (p[0] - (b[0] + b[2]) / 2) * k, y + (p[1] - (b[1] + b[3]) / 2) * k]);
  return [{k:"poly", pts:f(a.o), lw:.5}, ...(a.h || []).map(q => ({k:"poly", pts:f(q), lw:.4})), ...(a.m || []).filter(q => q.rings).map(q => ({k:"rings", rings:q.rings.map(f), fill:q.fill, lw:.4}))]; }
/* no burning over the edge of a hole: marks are cut back around the holes H */
function keep(marks, H){
  const near = (x, y) => H.some(h => inside(h, x, y)); return marks.flatMap(m => {
    if(m.k === "rings"){ const Q = m.rings.map(r => rn(r)[0]); let d; try{ d = root.polygonClipping.difference(root.polygonClipping.xor(...Q.map(q => [q])), ...H.map(rn)); }catch(e){ return []; } const r = d.flat().map(q => q.slice(0, -1)).filter(q => Math.abs(area(q)) > .15); return r.length ? [Object.assign({}, m, {rings:r})] : []; }
    if(m.k === "circle" && (m.fill || !H.some(h => { let i = 0; range(60, j => i += inside(h, m.x + m.r * Math.cos(j * PI / 30), m.y + m.r * Math.sin(j * PI / 30))); return i; }))) return near(m.x, m.y) ? [] : [m];
    const P = m.k === "circle" ? range(73, i => [m.x + m.r * Math.cos(i * PI / 36), m.y + m.r * Math.sin(i * PI / 36)]) : m.k === "poly" ? m.pts.concat([m.pts[0]]) : m.pts; if(!P) return [m];
    const out = []; let now = [], hit = 0; P.forEach((a, i) => { const b = P[i + 1]; if(!b) return; const n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / .5)); for(let j = i ? 1 : 0; j <= n; j++){ const q = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; if(near(...q)){ hit = 1; if(now.length > 1) out.push(now); now = []; } else { if(j > 1 && j < n && now.length > 1) now.pop(); now.push(q); } } }); if(now.length > 1) out.push(now);
    return hit ? out.map(pts => line(pts, m.lw)) : [m]; });
}

const pick = (v, d) => v === undefined || v === "auto" || v === "" ? d : v;
function cryptex(o){
  const t = +o.ply || 3, T = TYPES[o.type] || TYPES.davinci, R = clamp(+o.W || 80, 76, 92) / 2, W = word(o.text), n = W.length, N = +o.csym || 10, dl = 2 * PI / N, crim = pick(o.crim, T.rim), grip = pick(o.cgrip, T.grip), art = pick(o.cart, T.art), stand = (o.cstand || "cradle") === "cradle", traps = clamp(o.ctrap === undefined ? 2 : +o.ctrap || 0, 0, 3), PHI = (1 + Math.sqrt(5)) / 2;
  const parts = [], put = q => { const p = Object.assign({holes:[], marks:[], t, pos:[0, 0, 0], mat:"wood", sharp:true, noBrand:true}, q); parts.push(p); return p; };
  /* ---- radii ---- */
  const Rd = R - 2, Rg = R - 4, ri = Rd - 3.6 - t, rb = ri - 4.4, rh = rb - .3, tip = ri - .5, k = rh / 26.7, gate = ri + .25, rs = rb + 4.6, yc = stand ? R + 9 : R;
  const hw = 12 * k, hh = 14 * k, zi = hw + .4 + 2.4, zo = zi + t, b = Math.min(13 * k, Math.sqrt((rh - 2.6) ** 2 - zo * zo) - .2), nk = b * .46, sl = t / 2 + .4, by = hh + 2.4, TH = 28 * PI / 180;
  /* ---- along ---- */
  const pitch = 3 * t + S, Len = n * pitch - t, xK = Len + t, xd = Len + 2 * t + .8, fr = PI + (range(N, i => i + .5).sort((p, q) => { const g = v => Math.abs(((PI + v * dl) % (2 * PI)) - 62 * PI / 180); return g(p) - g(q); })[0]) * dl;
  /* plates across the tube: (z, y) from its axis. right = its face looks to +x, left = to −x */
  const at = {pos:[0, yc, 0]}, mir = Q => Q.map(([z, y]) => [-z, y]), mm = marks => marks.map(m => m.pts ? Object.assign({}, m, {pts:mir(m.pts)}) : m.rings ? Object.assign({}, m, {rings:m.rings.map(mir)}) : Object.assign({}, m, {x:-m.x}));
  const across = (name, x, outer, holes, q) => { const H = (holes || []), p = put(Object.assign({name, outer:ccw(mir(outer)), holes:H.map(h => ccw(mir(h))), pos:[x, yc, 0], rot:VB}, q)); p.marks = mm(keep(p.marks, H.map(grow))); return p; };
  const acrossL = (name, x, outer, holes, q) => { const p = put(Object.assign({name, outer:ccw(outer), holes:(holes || []).map(ccw), pos:[x + t, yc, 0], rot:VL}, q)); p.marks = keep(p.marks, (holes || []).map(grow)); return p; };
  const grow = h => { const X = h.map(p => p[0]), Y = h.map(p => p[1]), c = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2]; return h.map(p => { const d = hyp(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + (p[0] - c[0]) / d * 1.2, p[1] + (p[1] - c[1]) / d * 1.2]; }); };
  const side = (name, z, sg, outer, holes, q) => put(Object.assign({name, outer:ccw(outer), holes:holes || [], pos:[0, yc, sg < 0 ? -z - t : z]}, q)), lie = (name, y, outer, holes, q) => { const f = Q => ccw(Q.map(([x, z]) => [x, -z])); return put(Object.assign({name, outer:f(outer), holes:(holes || []).map(f), pos:[0, yc + y, 0], rot:HP}, q)); };
  const two = f => [f(1), f(-1)], g2 = (a, b2, c, d, e) => two(s => box(s * (a - e), s * (b2 + e), c - e, d + e));
  const press = (a, b2, c, d) => two(s => box(s * (a + FP), s * (b2 - FP), c + FP, d - FP)), slip = g2(zi, zo, -b, b, SLIP), hole = box(-hw - .4, hw + .4, -hh, hh), slit = r => box(-sl, sl, -r, -hh + 1), way = (r) => uni(hole, slit(r)), nib = (r0, r1, w) => quad(fr, r0, r1, w).slice(0, 2).concat([pt(fr, r1)]);
  const slipOn = {slip:["rail"]}, ticks = (r0, r1, m) => range(m, i => line([pt(i * 2 * PI / m, r0), pt(i * 2 * PI / m, r1)], .4));

  /* ---------- 1. left end and rails ---------- */
  const pl = .3 + .04 * (3 * n + 3) /* 3n + 3 plates lie between the shoulder and the hooks: each may be a little thicker than the caliper said */, tg = 5.2, kh = 2.6, key = (z0) => { const e = z0 + 3, q = Math.min(4.4, tg); return uni(box(-e, e, -kh + .1, kh - .1), rrect(z0 + .35, -q, 5, 2 * q, 1.6)); };
  two(s => side("rail" + (s > 0 ? "R" : "L"), zi, s, [[-4 * t - 3.2, -tg + 1], [-4 * t - 2.2, -tg], [-2 * t, -tg], [-2 * t, -b], [xK, -b], [xK, -nk], [xK + t + pl, -nk], [xK + t + pl, -b], [xK + t + pl + 2.1, -b], [xK + t + pl + 3.1, -b + 1], [xK + t + pl + 3.1, b - 1], [xK + t + pl + 2.1, b], [xK + t + pl, b], [xK + t + pl, nk], [xK, nk], [xK, b], [-2 * t, b], [-2 * t, tg], [-4 * t - 2.2, tg], [-4 * t - 3.2, tg - 1]], [box(-4 * t + FP, -3 * t - FP, -kh, kh)], {seq:1, stage:s > 0 ? "railR" : "railL", unit:"left"}));
  const capO = uni(rim(crim, R), nib(R - 3, R + 3, 3.4));
  acrossL("capL1", -t, capO, press(zi, zo, -b, b), {seq:2, stage:"capL1", unit:"left", marks:[ringM(R - 3.2), ...ticks(Rg - 2.4, R - 3.2, 40)]});
  acrossL("capL2", -2 * t, disc(Rg), press(zi, zo, -b, b), {seq:3, stage:"capL2", unit:"left", mat:"wood2"});
  const RA = Rg - 3.5, mids = art === "owl" ? ["owl", "owl"] : [];
  acrossL("capL3", -3 * t, disc(RA), press(zi, zo, -tg, tg), {seq:4, stage:"capL3", unit:"left", marks:[...motif(art, RA - 2.2), ...mids.flatMap((a, i) => pic(a, 0, (i ? -1 : 1) * RA * .5, RA * .62))]});
  acrossL("keyL", -4 * t, key(zo), [], {seq:5, stage:"keyL", unit:"left", mat:"wood2"});

  /* ---------- 2. the rings and their cages ---------- */
  const w = 2 * ri * Math.tan(dl / 2) - .5, gw = t / 2 + (N > 10 ? 1.1 : 1.6), tab = Math.min(5, w / 2 - 2.6, (ri * Math.sin(dl / 2) - gw - 2) / Math.cos(dl / 2)), TW = S - .4, phi = i => fr - i * dl, F = i => PI + (i + .5) * dl;
  const ringO = T.ring === "gear" ? range(N * 2, i => [[-.34, Rd - 1.5], [-.27, Rd], [.27, Rd], [.34, Rd - 1.5]].map(([a, q]) => pt(PI + (i + .5 + a) * dl / 2, q))).flat() : T.ring === "poly" ? range(N * 2, i => pt(PI + (i + .5) * dl / 2, Rd)) : range(N * 24, i => { const c = Math.cos(i * 2 * PI / 24); return pt(PI + i * dl / 24, Rd - (T.ring === "scallop" ? 1.5 : .9) * Math.max(0, c) ** (T.ring === "scallop" ? 1 : 6)); });
  const bore = uni(disc(rb), box(-gw, gw, -gate, -rb + 3)), ds = pt(fr, rb + 2.1), moves = {}, lure = {}, low = rb + 1.8;
  /* the false gates of ring j: letters 1…N − 1 on which the drawer gives and sticks again, other ones on every ring */
  const fake = j => { let s = (j + 3) * 6271 + W[j].codePointAt(0); const P = range(N - 1, i => i + 1), L = []; while(L.length < traps){ s = s * 48271 % 2147483647; L.push(P.splice(s % P.length, 1)[0]); } return L; };
  const hubO = cut(disc(rh), way(rh + 3)), spO = cut(uni(disc(rs), quad(fr, rs - 2, Rd - 2.4, 2.6), nib(Rd - 3, Rd + .6, 2.6)), way(rs + 3)), brT = [[-7 * k, 7 * k, by, 0], [sl + 2.4, sl + 2.4 + 7 * k, -by - t, 1], [-sl - 2.4 - 7 * k, -sl - 2.4, -by - t, 2]], brS = brT.map(([a, c, y]) => box(a + 1.2 + FP, c - 1.2 - FP, y + FP, y + t - FP));
  range(n, j => {
    const xs = j * pitch, un = {unit:"ring" + (j + 1)}, key = "r" + (j + 1), L = letters(W[j], N, j + 1), sq = 20 + j; moves[key] = {axis:"x", origin:[0, yc, 0], step:dl, n:N, open:dl};
    const mv = {move:key, stage:"ringA", unit:"ring" + (j + 1)}, H = () => [bore].concat(range(N, i => quad(phi(i), ri + FP, ri + t - FP, tab)));
    across("drA" + (j + 1), xs + .2, ringO, H(), Object.assign({seq:sq, marks:[{k:"circle", x:ds[0], y:ds[1], r:1, fill:true}]}, mv));
    range(N, i => { const f = phi(i), c = L[i], sz = /[MWШЩЮЖМФ]/.test(c) ? 8.4 : 9.6; put(Object.assign({name:"tile" + (j + 1) + "_" + (i + 1), outer:[[0, -w / 2], [TW, -w / 2], [TW, -tab], [TW + t, -tab], [TW + t, tab], [TW, tab], [TW, w / 2], [0, w / 2], [0, tab], [-t, tab], [-t, -tab], [0, -tab]], pos:[xs + .2 + t, yc + ri * Math.cos(f), ri * Math.sin(f)], rot:[f - PI / 2, 0, 0], marks:[{k:"text", text:c, x:TW / 2, y:0, size:Math.min(sz, w * .66)}], seq:sq + .1, mat:i % 2 ? "wood2" : "wood"}, mv, {stage:"tiles"})); });
    lure[key] = fake(j); const HB = H(); if(traps) HB[0] = uni(bore, ...lure[key].map(i => rot(box(-gw, gw, -rb - 2.3, -rb + 3), -i * dl)));
    across("drB" + (j + 1), xs + .2 + t + TW, ringO, HB, Object.assign({seq:sq + .2}, mv, {stage:"ringB"}));
    const cg = Object.assign({stage:"cage"}, un); across("hubA" + (j + 1), xs, hubO.o, [...slip, ...brS], Object.assign({seq:sq + .3}, cg, slipOn));
    brT.forEach(([a, c, y, q]) => lie("bridge" + (j + 1) + "_" + (q + 1), y, [[xs, a + 1.2], [xs + t, a + 1.2], [xs + t, a], [xs + t + S, a], [xs + t + S, a + 1.2], [xs + 2 * t + S, a + 1.2], [xs + 2 * t + S, c - 1.2], [xs + t + S, c - 1.2], [xs + t + S, c], [xs + t, c], [xs + t, c - 1.2], [xs, c - 1.2]], [], Object.assign({seq:sq + .4, mat:"wood2"}, cg, {stage:"bridge"})));
    across("hubB" + (j + 1), xs + t + S, hubO.o, [...slip, ...brS], Object.assign({seq:sq + .5}, cg, slipOn, {stage:"cageB"}));
    if(j < n - 1) across("sp" + (j + 1), xs + 2 * t + S, spO.o, slip.map(h => h.slice()), Object.assign({seq:sq + .8, stage:"spacer", mat:"wood2"}, slipOn));
  });

  /* ---------- 3. right end: the fixed cap and the lock disc ---------- */
  across("capR1", Len, capO, [way(gate + .3), ...slip], Object.assign({seq:40, stage:"capR", marks:[ringM(R - 3.2)]}, slipOn));
  const ent = g2(zi, zo, -b, b, .35), swp = two(s => range(15, i => rot(box(s * (zi - .35), s * (zo + .35), -nk - .35, nk + .35), TH * i / 14))).flat(), LK = cut(disc(Rg), way(gate + .3), ...ent.map(q => rot(q, TH)), ...swp);
  const ar = s => { const q = range(9, i => pt((s > 0 ? 0 : PI) - .35 + i * .7 / 8, Rg - 4)), e = q[8]; return [line(q, .7), line([[e[0] - s * 2.4, e[1] + 2.2], e, [e[0] - s * 3, e[1] - 1.2]], .7)]; };
  across("lock", xK, LK.o, LK.h, Object.assign({seq:41, stage:"lock", twist:true, mat:"wood2", marks:[...ar(1), {k:"text", text:"1", x:-13, y:Rg - 6.5, size:4}]}, slipOn));

  /* ---------- 4. the drawer ---------- */
  const dm = {move:"box", unit:"drawer"}, yF = -hh + 4, yB = -hh + .5, yT = hh - .5, hi = hw - t, xb = 4, xt = xd + 5 * t, ft = Math.max(1, Math.round((xd - 24) / 34)), f1 = range(ft + 1, i => xb + t + 14 + (xd - xb - t - 24) * i / ft), f2 = range(ft, i => (f1[i] + f1[i + 1]) / 2), dy = hh - 5;
  const teeth = range(n, j => j * pitch + t + S / 2).map(x => traps ? [[x - 3, -rh + 4], [x + 3, -rh + 4], [x + 3, -low + .5], [x + 2.5, -low], [x + .4, -low], [x + .4, -tip + .5], [x - .1, -tip], [x - 2.2, -tip], [x - 3, -tip + .8]] : [[x - 3, -rh + 4], [x + 3, -rh + 4], [x + 3, -tip + .8], [x + 2.2, -tip], [x - 2.2, -tip], [x - 3, -tip + .8]]);
  const cb = uni(box(1, xd, -rh + 1.8, yF), ...teeth, box(xd - 1, xd + t, -rh + 4, yF - 4), box(xb + t, xb + t + 5, yF - 1, yF + t + 6), box(xb, xb + t + 1, yF + t + 1.6, yF + t + 6), ...f2.map(x => box(x - 4, x + 4, yF - 1, yF + t)));
  side("comb", -t / 2, 1, cb, [], Object.assign({seq:50, stage:"comb"}, dm));
  { const e = [[xb + t, sl], [xb + t + 5.2, sl], [xb + t + 5.2, -sl], [xb + t, -sl]], f = uni(box(xb + t, xd, -hi, hi), ...f1.map(x => box(x - 5, x + 5, -hw, hw))), c = cut(f, e.map(([x, z]) => [x === xb + t ? x - 1 : x, z])); lie("boxFloor", yF, c.o, f2.map(x => box(x - 4 + FP, x + 4 - FP, -t / 2 + FP, t / 2 - FP)), Object.assign({seq:51, stage:"floor"}, dm)); }
  across("boxBack", xb, uni(box(-hi, hi, yF + .2, yT - 1), box(-hw, hw, dy - 9, dy)), [box(-t / 2 + FP, t / 2 - FP, yF + t + 1.6, yF + t + 6)], Object.assign({seq:52, stage:"back", mat:"wood2"}, dm));
  two(s => side("box" + (s > 0 ? "R" : "L"), hi, s, [[.3, yB], [xd, yB], [xd, -tg], [xt + t + 2.2, -tg], [xt + t + 3.2, -tg + 1], [xt + t + 3.2, tg - 1], [xt + t + 2.2, tg], [xd, tg], [xd, yT], [.3, yT]], [box(xb + FP, xb + t - FP, dy - 9 + FP, dy - FP), ...f1.map(x => box(x - 5 + FP, x + 5 - FP, yF + FP, yF + t - FP)), box(xt + FP, xt + t - FP, -kh, kh)], Object.assign({seq:53, stage:s > 0 ? "sideR" : "sideL"}, dm)));
  const win = g2(zi, zo, -b, b, .5), tong = press(hi, hw, -tg, tg), dn = (i, name, O, H, mk, st, mat) => across(name, xd + i * t, O, H, Object.assign({seq:54 + i, stage:st, marks:mk, mat}, dm));
  dn(0, "capD1", rim(crim, R), [...win, ...tong, box(-t / 2 + FP, t / 2 - FP, -rh + 4 + FP, yF - 4 - FP)], [ringM(R - 3.2)], "capD", "wood");
  dn(1, "capD2", disc(Rg + 1), [...win.map(h => h.slice()), ...tong], [], "capD2", "wood2");
  const kr = R / PHI, pr = (RA + kr) / 2 + .2, ph = Math.min(6.4, RA - kr - 2.4);
  dn(2, "capD3", disc(RA), tong, [ringM(RA - 1.8), ...(T.pic === "motto" ? motto(pr, ph * .8) : [...range(6, i => { const c = pt(i * PI / 3, pr); return pic(T.pic, c[0], c[1], ph); }).flat(), ...range(6, i => { const c = pt(i * PI / 3 + PI / 6, pr); return {k:"circle", x:c[0], y:c[1], r:.8, fill:true}; })])], "capD3", "wood");
  dn(3, "neck", disc(kr / PHI), tong, [], "neck", "wood2");
  const kn = grip === "cross" ? uni(disc(kr * .74), ...range(8, i => quad(i * PI / 4, 4, kr - 2.6, 2.5)), ...range(8, i => { const c = pt(i * PI / 4, kr - 2.8); return circle(c[0], c[1], 3.2, 20); })) : grip === "star" ? range(20, i => pt(i * PI / 10, i % 2 ? kr * .8 : kr + 1)) : rim("scallop", kr, 14);
  dn(4, "knob", kn, tong, art === "owl" ? [ringM(kr * .76), ...pic("owl", 0, kr * .4, kr * .5), ...pic("owl", 0, -kr * .4, kr * .5)] : motif(art, kr * (grip === "rings" ? .88 : .74)), "knob", "wood");
  across("keyD", xt, key(hw), [], Object.assign({seq:60, stage:"keyD", mat:"wood2"}, dm));
  moves.box = {axis:"x", origin:[0, yc, 0], tab:{a:[0, 0], x:[0, Len * .52]}, open:2 * PI * .999, locks:range(n, j => "r" + (j + 1)), lure:traps ? lure : null};

  /* ---------- 5. the cradle ---------- */
  const hiY = yc + R + 3; if(stand){
    const cr = Rg + .4, un = {unit:"stand"}, u = R * .88, q = 58 * PI / 180, zr = R * .6, top = -Math.sqrt((R + .8) ** 2 - zr * zr) - 1.2, y0 = -yc + 5, y1 = Math.min(top, y0 + 9), xs = [-2 * t - .2, xK + .4], cx = PI;
    const horn = [pt(cx - q, cr - 3), pt(cx - q, cr + 5.5), [u * .98, -yc + 15], [u * 1.03, -yc + 4], [u * 1.03, -yc], [u * .62, -yc], [u * .5, -yc + 3.2], [-u * .5, -yc + 3.2], [-u * .62, -yc], [-u * 1.03, -yc], [-u * 1.03, -yc + 4], [-u * .98, -yc + 15], pt(cx + q, cr + 5.5), pt(cx + q, cr - 3)];
    const cup = cut(horn, disc(cr)), yl = -yc + 6, sH = () => [...two(s => box(s * (zr + FP), s * (zr + t - FP), y0 + 1.5 + FP, y1 - 1.5 - FP)), box(-10 + FP, 10 - FP, yl - 1 + FP, yl - 1 + t - FP)];
    acrossL("cupL", xs[0], cup.o, sH(), Object.assign({seq:70, stage:"cupL"}, un)); across("cupR", xs[1] - .2, cup.o, sH(), Object.assign({seq:73, stage:"cupR"}, un)); const xa = xs[0], xe = xs[1] - .2;
    two(s => side("tie" + (s > 0 ? "R" : "L"), zr, s, [[xa, y0 + 1.5], [xa + t, y0 + 1.5], [xa + t, y0], [xe, y0], [xe, y0 + 1.5], [xe + t, y0 + 1.5], [xe + t, y1 - 1.5], [xe, y1 - 1.5], [xe, y1], [xa + t, y1], [xa + t, y1 - 1.5], [xa, y1 - 1.5]], [], Object.assign({seq:71, stage:"tie", marks:s > 0 ? [{k:"text", text:"karlo_design", x:(xa + xe) / 2, y:(y0 + y1) / 2, size:Math.min(5, (y1 - y0) * .62)}] : []}, un)));
    lie("shelf", yl - 1, [[xa, -10], [xa + t, -10], [xa + t, -14], [xe, -14], [xe, -10], [xe + t, -10], [xe + t, 10], [xe, 10], [xe, 14], [xa + t, 14], [xa + t, 10], [xa, 10]], [], Object.assign({seq:72, stage:"shelf", mat:"wood2"}, un));
  }
  const x0 = -4 * t - 3.2, x1 = xt + t + 3.2;
  return {parts, moves, extras:[], light:null, cam:{k:1.2, up:.75, x:Len * .16}, order:true, demo:"box", solo:true, names:unitNames(W, stand), say:said({W, N, lure, v0:Math.round((fr - PI) / dl * 2) / 2, order:range(n, j => letters(W[j], N, j + 1)), stand}), size:{w:x1 - x0, d:2 * R, h:hiY}, cryptex:{word:W.join(""), n, N, dl, R, rb, rh, tip, gate, TH, b, nk, zi, zo, xK, LK, Len, yc, ent}};
}

const N4 = (ru, uk, en, fi) => ({ru, uk, en, fi});
/* The guide (owner, Dec 27, building one: «второй узел… здесь все детальки разные… сначала каждый отдельно узел, а потом общая схема»): model.solo in kd-plan.js.
   Full sentences of our own: {D} = the parts, {Q} = the unit, {L} = number → letter. «stage@unit» = only in that unit, «put@unit» = when the unit goes in. */
const SAY = {
  railR:N4("🛤️ Первый рельс: возьми {D} и положи на стол. Узкий язычок с окошком смотрит влево.", "🛤️ Перша рейка: візьми {D} і поклади на стіл. Вузький язичок з віконцем дивиться ліворуч.", "🛤️ The first rail: take {D} and lay it on the table. The narrow tongue with a window looks to the left.", "🛤️ Ensimmäinen kisko: ota {D} ja laita pöydälle. Kapea ikkunallinen kieleke osoittaa vasemmalle."),
  capL1:N4("🔵 Большой диск со стрелкой: надень {D} на рельс и сдвинь влево, до узкого язычка.", "🔵 Великий диск зі стрілкою: надінь {D} на рейку і зсунь ліворуч, до вузького язичка.", "🔵 The big disc with the arrow: slide {D} onto the rail and move it left, up to the narrow tongue.", "🔵 Iso nuolikiekko: pujota {D} kiskoon ja siirrä vasemmalle, kapeaan kielekkeeseen asti."),
  railL:N4("🛤️ Второй рельс: вставь {D} в свободную прорезь диска. Оба язычка смотрят в одну сторону.", "🛤️ Друга рейка: встав {D} у вільний проріз диска. Обидва язички дивляться в один бік.", "🛤️ The second rail: push {D} into the free slot of the disc. Both tongues look the same way.", "🛤️ Toinen kisko: työnnä {D} kiekon vapaaseen loveen. Molemmat kielekkeet osoittavat samaan suuntaan."),
  capL2:N4("🔵 Средний гладкий диск: надень {D} на оба язычка и прижми к большому диску.", "🔵 Середній гладкий диск: надінь {D} на обидва язички й притисни до великого диска.", "🔵 The plain middle disc: slide {D} over both tongues and press it to the big disc.", "🔵 Keskimmäinen sileä kiekko: pujota {D} molempiin kielekkeisiin ja paina isoa kiekkoa vasten."),
  capL3:N4("🔵 Маленький диск: надень {D} на оба язычка, рисунок наружу.", "🔵 Маленький диск: надінь {D} на обидва язички, малюнок назовні.", "🔵 The small disc: slide {D} over both tongues, the picture outside.", "🔵 Pieni kiekko: pujota {D} molempiin kielekkeisiin, kuva ulospäin."),
  keyL:N4("🔑 Ключ-планка: протолкни {D} сквозь оба окошка. Она держит всю крышку. Узел готов!", "🔑 Ключ-планка: проштовхни {D} крізь обидва віконця. Вона тримає всю кришку. Вузол готовий!", "🔑 The key bar: push {D} through both windows. It holds the whole cap. The unit is ready!", "🔑 Avaintappi: työnnä {D} molempien ikkunoiden läpi. Se pitää kannen paikallaan. Osakokonaisuus on valmis!"),
  ringA:N4("🔤 Диск с точкой: возьми {D} и положи точкой вверх. Такой диск одинаковый во всех кольцах.", "🔤 Диск з крапкою: візьми {D} і поклади крапкою вгору. Такий диск однаковий в усіх кільцях.", "🔤 The disc with a dot: take {D} and lay it with the dot up. This disc is the same in every ring.", "🔤 Pisteellinen kiekko: ota {D} ja laita se piste ylöspäin. Tämä kiekko on samanlainen joka renkaassa."),
  cage:N4("⚙️ Втулка, первый круг: вложи {D} в отверстие кольца и задвинь до диска с точкой. Круги втулки одинаковые во всех кольцах.", "⚙️ Втулка, перше коло: вклади {D} в отвір кільця і засунь до диска з крапкою. Кола втулки однакові в усіх кільцях.", "⚙️ The hub, first disc: put {D} into the hole of the ring and push it as far as the disc with the dot. The hub discs are the same in every ring.", "⚙️ Navan ensimmäinen kiekko: laita {D} renkaan reikään ja työnnä pistekiekkoon asti. Navan kiekot ovat samanlaisia joka renkaassa."),
  bridge:N4("⚙️ Мостики втулки: вставь {D} шипами в прорези круга втулки.", "⚙️ Місточки втулки: встав {D} шипами в прорізи кола втулки.", "⚙️ The bridges of the hub: push the tabs of {D} into the slots of the hub disc.", "⚙️ Navan sillat: työnnä {D} tapeistaan navan kiekon loviin."),
  cageB:N4("⚙️ Закрой втулку: надень {D} на шипы мостиков. Щель напротив щели первого круга. Проверь: кольцо легко крутится на втулке. Узел готов!", "⚙️ Закрий втулку: надінь {D} на шипи місточків. Щілина навпроти щілини першого кола. Перевір: кільце легко крутиться на втулці. Вузол готовий!", "⚙️ Close the hub: put {D} on the tabs of the bridges. Its slit faces the slit of the first disc. Check: the ring turns easily on the hub. The unit is ready!", "⚙️ Sulje napa: paina {D} siltojen tappeihin. Rako ensimmäisen kiekon raon kohdalle. Tarkista: rengas pyörii kevyesti navan päällä. Osakokonaisuus on valmis!"),
  spacer:N4("➖ Разделитель: надень {D} на оба рельса. Зубчик смотрит туда же, куда стрелка левой крышки.", "➖ Роздільник: надінь {D} на обидві рейки. Зубчик дивиться туди ж, куди стрілка лівої кришки.", "➖ The spacer: slide {D} onto both rails. Its nib looks the same way as the arrow of the left cap.", "➖ Välikiekko: pujota {D} molempiin kiskoihin. Nokka samaan suuntaan kuin vasemman kannen nuoli."),
  capR:N4("🔵 Правая крышка с квадратным окном: надень {D} на оба рельса, стрелка к стрелке.", "🔵 Права кришка з квадратним вікном: надінь {D} на обидві рейки, стрілка до стрілки.", "🔵 The right cap with the square window: slide {D} onto both rails, arrow to arrow.", "🔵 Oikea kansi, jossa on neliöikkuna: pujota {D} molempiin kiskoihin, nuoli nuolen kohdalle."),
  lock:N4("🔒 Замок: надень {D} на крючки рельсов и поверни, пока его окно не совпадёт с окном крышки. Чтобы сменить слово, поверни обратно и сними кольца.", "🔒 Замок: надінь {D} на гачки рейок і поверни, доки його вікно не збіжиться з вікном кришки. Щоб змінити слово, поверни назад і зніми кільця.", "🔒 The lock: put {D} over the hooks of the rails and turn it until its window meets the window of the cap. For a new word turn it back and take the rings off.", "🔒 Lukko: pane {D} kiskojen koukkujen yli ja käännä, kunnes ikkunat ovat kohdakkain. Uutta sanaa varten käännä takaisin ja ota renkaat pois."),
  comb:N4("🗝️ Гребёнка: возьми {D} и поставь зубчиками вниз. Её зубчики запирают кольца.", "🗝️ Гребінка: візьми {D} і постав зубчиками вниз. Її зубчики замикають кільця.", "🗝️ The comb: take {D} and hold it with the teeth down. Its teeth lock the rings.", "🗝️ Kampa: ota {D} ja pidä sitä hampaat alaspäin. Hampaat lukitsevat renkaat."),
  floor:N4("📦 Дно ящичка: надень {D} сверху на шипы гребёнки.", "📦 Дно шухлядки: надінь {D} зверху на шипи гребінки.", "📦 The floor of the drawer: put {D} on the tabs of the comb from above.", "📦 Laatikon pohja: paina {D} ylhäältä kamman tappeihin."),
  back:N4("📦 Задняя стенка: надень {D} прорезью на крючок гребёнки.", "📦 Задня стінка: надінь {D} прорізом на гачок гребінки.", "📦 The back: put the slot of {D} on the hook of the comb.", "📦 Takaseinä: pane {D} lovestaan kamman koukkuun."),
  sideR:N4("📦 Первая боковина: прижми {D}, шипы дна и задней стенки входят в её прорези.", "📦 Перша боковина: притисни {D}, шипи дна й задньої стінки входять у її прорізи.", "📦 The first side: press {D} on, the tabs of the floor and the back go into its slots.", "📦 Ensimmäinen sivu: paina {D} paikalleen, pohjan ja takaseinän tapit sen loviin."),
  sideL:N4("📦 Вторая боковина: прижми {D} с другой стороны, все шипы в прорези.", "📦 Друга боковина: притисни {D} з іншого боку, усі шипи в прорізи.", "📦 The second side: press {D} on from the other side, all tabs into the slots.", "📦 Toinen sivu: paina {D} toiselta puolelta, kaikki tapit loviin."),
  capD:N4("🎖️ Большой диск ящичка: надень {D} на оба язычка боковин.", "🎖️ Великий диск шухлядки: надінь {D} на обидва язички боковин.", "🎖️ The big disc of the drawer: slide {D} over both tongues of the sides.", "🎖️ Laatikon iso kiekko: pujota {D} sivujen molempiin kielekkeisiin."),
  capD2:N4("🎖️ Средний гладкий диск: надень {D} следом и прижми.", "🎖️ Середній гладкий диск: надінь {D} слідом і притисни.", "🎖️ The plain middle disc: slide {D} on next and press.", "🎖️ Keskimmäinen sileä kiekko: pujota {D} seuraavaksi ja paina."),
  capD3:N4("🎖️ Диск с рисунком по краю: надень {D}, рисунок наружу.", "🎖️ Диск з малюнком по краю: надінь {D}, малюнок назовні.", "🎖️ The disc with the picture round its edge: slide {D} on, the picture outside.", "🎖️ Kiekko, jonka reunassa on kuva: pujota {D}, kuva ulospäin."),
  neck:N4("✊ Шейка ручки, самый маленький диск: надень {D}.", "✊ Шийка ручки, найменший диск: надінь {D}.", "✊ The neck of the knob, the smallest disc: slide {D} on.", "✊ Nupin kaula, pienin kiekko: pujota {D}."),
  knob:N4("✊ Ручка: надень {D}, рисунок наружу.", "✊ Ручка: надінь {D}, малюнок назовні.", "✊ The knob: slide {D} on, the picture outside.", "✊ Nuppi: pujota {D}, kuva ulospäin."),
  keyD:N4("🔑 Ключ-планка ручки: протолкни {D} сквозь оба окошка. Теперь за ручку можно тянуть. Узел готов!", "🔑 Ключ-планка ручки: проштовхни {D} крізь обидва віконця. Тепер за ручку можна тягнути. Вузол готовий!", "🔑 The key bar of the knob: push {D} through both windows. Now the knob can be pulled. The unit is ready!", "🔑 Nupin avaintappi: työnnä {D} molempien ikkunoiden läpi. Nyt nupista voi vetää. Osakokonaisuus on valmis!"),
  cupL:N4("🏆 Первая опора подставки: возьми {D}.", "🏆 Перша опора підставки: візьми {D}.", "🏆 The first support of the stand: take {D}.", "🏆 Jalustan ensimmäinen tuki: ota {D}."),
  tie:N4("🏆 Планка подставки: вставь {D} шипом в прорезь опоры.", "🏆 Планка підставки: встав {D} шипом у проріз опори.", "🏆 A bar of the stand: push the tab of {D} into the slot of the support.", "🏆 Jalustan lista: työnnä {D} tapistaan tuen loveen."),
  shelf:N4("🏆 Полочка: вставь {D} шипом в прорезь опоры.", "🏆 Поличка: встав {D} шипом у проріз опори.", "🏆 The shelf: push the tab of {D} into the slot of the support.", "🏆 Hylly: työnnä {D} tapistaan tuen loveen."),
  cupR:N4("🏆 Вторая опора: надень {D} на все шипы. Узел готов!", "🏆 Друга опора: надінь {D} на всі шипи. Вузол готовий!", "🏆 The second support: put {D} on all the tabs. The unit is ready!", "🏆 Toinen tuki: paina {D} kaikkiin tappeihin. Osakokonaisuus on valmis!"),
  "put@left":N4("Возьми узел {Q}: рельсы с левой крышкой. Положи перед собой, крышка слева, рельсы смотрят вправо.", "Візьми вузол {Q}: рейки з лівою кришкою. Поклади перед собою, кришка ліворуч, рейки дивляться праворуч.", "Take unit {Q}: the rails with the left cap. Lay it in front of you, the cap on the left, the rails to the right.", "Ota osakokonaisuus {Q}: kiskot ja vasen kansi. Laita se eteesi, kansi vasemmalla, kiskot oikealle."),
  "put@stand":N4("🏆 Возьми узел {Q}: подставка. Положи криптекс канавками на обе опоры.", "🏆 Візьми вузол {Q}: підставка. Поклади криптекс канавками на обидві опори.", "🏆 Take unit {Q}: the stand. Lay the cryptex with its grooves on both supports.", "🏆 Ota osakokonaisuus {Q}: jalusta. Laske kryptex uristaan molempien tukien päälle.")
};
const unitNames = (W, stand) => Object.assign({left:N4("рельсы и левая крышка", "рейки й ліва кришка", "rails and left cap", "kiskot ja vasen kansi"), drawer:N4("ящичек с ручкой", "шухлядка з ручкою", "drawer with the knob", "laatikko ja nuppi")}, stand ? {stand:N4("подставка", "підставка", "stand", "jalusta")} : {}, Object.fromEntries(W.map((c, j) => ["ring" + (j + 1), N4("кольцо " + (j + 1) + " «" + c + "»", "кільце " + (j + 1) + " «" + c + "»", "ring " + (j + 1) + " “" + c + "”", "rengas " + (j + 1) + " ”" + c + "”")])));
/* what is different in every ring: its letters and where its notches are (always between two letters: v0 = half a step) */
function said(q){
  const S = Object.assign({}, SAY), n = q.W.length, w = q.W.join("");
  q.W.forEach((c, j) => { const u = "ring" + (j + 1), L = q.order[j], a = Math.floor(q.v0), gap = i => { const k = ((a + i) % q.N + q.N) % q.N; return L[k] + "|" + L[(k + 1) % q.N]; }, F = (q.lure[key(j)] || []).slice().sort((x, y) => x - y).map(gap).join(", "), G = gap(0);
    S["tiles@" + u] = N4(`🔤 Буквы кольца «${c}»: {L}. Первая, «${c}», встаёт напротив точки. Остальные дальше по кругу, как на картинке. Шип каждой — в прорезь диска.`, `🔤 Літери кільця «${c}»: {L}. Перша, «${c}», стає навпроти крапки. Решта далі по колу, як на малюнку. Шип кожної — у проріз диска.`, `🔤 The letters of ring “${c}”: {L}. The first, “${c}”, goes to the dot. The others follow round the circle, like in the picture. The tab of each goes into a slot of the disc.`, `🔤 Renkaan ”${c}” kirjaimet: {L}. Ensimmäinen, ”${c}”, tulee pisteen kohdalle. Muut jatkuvat ympyrää kuten kuvassa. Jokaisen tappi kiekon loveen.`);
    S["ringB@" + u] = F ? N4(`🔤 Закрой кольцо: {D}. Такие диски легко перепутать, сверь прорези. Глубокая прорезь между буквами ${G}, мелкие обманки: ${F}. Наметь все шипы, потом нажимай по кругу.`, `🔤 Закрий кільце: {D}. Такі диски легко переплутати, звір прорізи. Глибокий проріз між літерами ${G}, мілкі обманки: ${F}. Наміть усі шипи, потім натискай по колу.`, `🔤 Close the ring: {D}. These discs are easy to mix up, check the notches. The deep notch is between the letters ${G}, the shallow false ones: ${F}. Line up all the tabs, then press round the circle.`, `🔤 Sulje rengas: {D}. Nämä kiekot sekoittuvat helposti, tarkista lovet. Syvä lovi on kirjainten ${G} välissä, matalat valelovet: ${F}. Kohdista kaikki tapit ja paina sitten ympäri.`)
      : N4(`🔤 Закрой кольцо: {D}. Прорезь между буквами ${G}, напротив прорези первого диска.`, `🔤 Закрий кільце: {D}. Проріз між літерами ${G}, навпроти прорізу першого диска.`, `🔤 Close the ring: {D}. The notch is between the letters ${G}, facing the notch of the first disc.`, `🔤 Sulje rengas: {D}. Lovi on kirjainten ${G} välissä, ensimmäisen kiekon loven kohdalla.`);
    const i = j + 1; S["put@" + u] = N4(`Возьми узел {Q}: кольцо «${c}», буква ${i} из ${n}. Надень на оба рельса до упора. Буквы стоят, как на картинке${j ? ", щель втулки в ту же сторону, что у первого кольца" : ""}.`, `Візьми вузол {Q}: кільце «${c}», літера ${i} з ${n}. Надінь на обидві рейки до упору. Літери стоять, як на малюнку${j ? ", щілина втулки в той самий бік, що в першого кільця" : ""}.`, `Take unit {Q}: ring “${c}”, letter ${i} of ${n}. Slide it onto both rails all the way. The letters stand like in the picture${j ? ", the slit of the hub on the same side as in the first ring" : ""}.`, `Ota osakokonaisuus {Q}: rengas ”${c}”, kirjain ${i}/${n}. Pujota molempiin kiskoihin pohjaan asti. Kirjaimet kuten kuvassa${j ? ", navan rako samalla puolella kuin ensimmäisessä renkaassa" : ""}.`); });
  S["put@drawer"] = N4(`Поверни кольца так, чтобы у стрелки стояло слово ${w}. Возьми узел {Q}: ящичек. Вставь его в квадратное окно, гребёнкой в щель, и задвинь до конца. Поверни любое кольцо: ящичек заперт.`, `Поверни кільця так, щоб біля стрілки стояло слово ${w}. Візьми вузол {Q}: шухлядка. Встав її у квадратне вікно, гребінкою в щілину, і засунь до кінця. Поверни будь-яке кільце: шухлядка замкнена.`, `Turn the rings until the word ${w} stands at the arrow. Take unit {Q}: the drawer. Put it into the square window, the comb into the slit, and push it all the way in. Turn any ring: the drawer is locked.`, `Käännä renkaita, kunnes nuolen kohdalla on sana ${w}. Ota osakokonaisuus {Q}: laatikko. Työnnä se neliöikkunaan, kampa rakoon, pohjaan asti. Käännä mitä tahansa rengasta: laatikko on lukossa.`);
  return S;
}
const key = j => "r" + (j + 1);
root.STK = Object.assign(root.STK || {}, {cryptex}); root.KDCryptex = {TYPES, word, letters};
STM.KINDS.cryptex = {type:Object.keys(TYPES), W:[76, 92, 80, 2], csym:["10", "8", "12"], ctrap:["2", "1", "3", "0"], crim:["auto", "round", "gear", "scallop", "poly"], cgrip:["auto", "rings", "cross", "star"], cart:["auto", "none", "flower", "compass", "rose", "sun", "gear", "star", "owl"], cstand:["cradle", "none"], text:""};
STM.SIZEFIX = Object.assign(STM.SIZEFIX || {}, {cryptex:[76, 92]}); STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {cryptex:76});
})(typeof window !== "undefined" ? window : globalThis);
