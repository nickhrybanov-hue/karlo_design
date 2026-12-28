/* Karlo_design — THE TRACK (owner, Dec 24 2026: «Делаем гусеницу подвижной. Чтобы она вращалась по каткам… чтобы она работала по принципу цепи», then
   «гусеница будет провисать сверху, нет опорных верхних роликов… приводные барабаны, ролики и направляющие должны быть усиленные, чтобы их не вырвало»).
   A real chain of flat 3 mm birch, no glue. One link = a shoe + two cheeks pressed into it; narrow links (cheeks inside) and wide links (cheeks outside) take turns,
   a toothpick through all four cheeks is the pin: tight in the wide link, free in the narrow one — a bicycle chain.
     SPROCKET  = a solid drum: two tooth plates, fillers and side discs on a shaft of three strips and on four toothpicks; its teeth go between the cheeks and push the pins.
     ROAD      = pairs of discs on shafts of two strips; they roll on the shoes left and right of the cheeks, so the cheeks keep the track from slipping off.
     ROLLERS   = three carrier rollers under the upper run: the edges of the cheeks lie on their rings, the side discs keep the chain in the middle.
     IDLER     = a drum on a fixed shaft that sits on an eccentric: turn the knob behind → the chain gets tighter → a toothpick through the knob locks it.
     BEARINGS  = round hubs in round holes of the two plates; every shaft carries them from wall to wall, the gap between the plates is full too; round the sprocket and the idler rings fill it as well, so the hub turns in four plates.
     KEYS      = flat bars pressed across through every shaft, behind the stop and in front of the wheel (inside its nut): a wheel cannot be pulled off.
     Model mm: x along, y up, z out (the middle of the chain = 0). B, A = the two plates of the side (bearings), behind the track. +spin = counter-clockwise.
   KDTrack.path(o) = the chain on its wheels (pins at every place), KDTrack.kit(o) → the model on a stand with a handle = STK.track. The tanks take the same side. */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.mech) return;
const M = STM.mech, {circle, rect, rrect} = STM.geo, PI = Math.PI, FP = M.FIT_PRESS, FW = M.FIT_PRESS_W, FT = M.FIT_TURN, HP = [-PI / 2, 0, 0], VB = [0, PI / 2, 0];
/* the link: pitch, eye radius, pin line → inner face of the shoe, half width of the shoe, gap between shoes, hole of the free cheeks (toothpick 1.8–2.0) */
const P = 16, EYE = 4, HS = 4.6, SW = 13.7, SG = 1.4, FREE = 2.25, TAB = 7.4, CLEAT = 1.2, Z = 7, RP = P / 2 / Math.sin(PI / Z), RI = 22, SIDE = 14, RT = 8, RC = 6.4, PACE = .32;
const hyp = Math.hypot, range = (n, f) => Array.from({length:n}, (_, i) => f(i)), e = (a, r) => [r * Math.cos(a), r * Math.sin(a)], add = (p, q) => [p[0] + q[0], p[1] + q[1]], ccw = Q => Q.reduce((a, p, i) => { const q = Q[(i + 1) % Q.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? Q.slice().reverse() : Q, disc = (p, r) => circle(p[0], p[1], r, Math.max(28, Math.ceil(r * 2.2)));
const rot = (Q, a) => { const c = Math.cos(a), s = Math.sin(a); return Q.map(([x, y]) => [x * c - y * s, x * s + y * c]); }, mv = (Q, x, y) => Q.map(p => [p[0] + x, p[1] + y]);
const PC = () => root.polygonClipping, rn = Q => Q.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]), rg = q => [[...rn(q), rn(q)[0]]], big = r => { const s = r.slice().sort((a, b) => M.area(b[0]) - M.area(a[0]))[0]; return s[0].slice(0, -1); };
const uni = (...q) => big(PC().union(...q.map(rg))), sub = (a, ...q) => big(PC().difference(rg(a), ...q.map(rg))), cap = (a, ...q) => big(PC().intersection(rg(a), ...q.map(rg)));
const euler = (X, Y, Q) => Math.abs(Q[0]) < .99999 ? [Math.atan2(-Q[1], Q[2]), Math.asin(Q[0]), Math.atan2(-Y[0], X[0])] : [Math.atan2(Y[2], Y[1]), Q[0] > 0 ? PI / 2 : -PI / 2, 0];

/* ---------- the way of the pins: a belt round the circles, walked in steps of one pitch ---------- */
function belt(C){   /* C = [{x, y, r}…] counter-clockwise, all on the outside of the belt */
  const n = C.length, T = C.map((a, i) => { const b = C[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy), f = Math.atan2(dy, dx) - PI / 2 + Math.asin((b.r - a.r) / d) * -1; return {a:f, p:[a.x + a.r * Math.cos(f), a.y + a.r * Math.sin(f)], q:[b.x + b.r * Math.cos(f), b.y + b.r * Math.sin(f)]}; });
  const seg = []; let L = 0; C.forEach((c, i) => { const a0 = T[(i + n - 1) % n].a; let w = T[i].a - a0; while(w < -1e-9) w += 2 * PI; while(w > 2 * PI - 1e-6) w -= 2 * PI; seg.push({c, a0, w, l:c.r * w, s:L}); L += c.r * w; const l = hyp(T[i].q[0] - T[i].p[0], T[i].q[1] - T[i].p[1]); seg.push({p:T[i].p, q:T[i].q, l, s:L}); L += l; });
  const at = s => { s = ((s % L) + L) % L; let g = seg[seg.length - 1]; for(const k of seg) if(s >= k.s && s < k.s + k.l){ g = k; break; } const u = s - g.s; return g.c ? [g.c.x + g.c.r * Math.cos(g.a0 + u / g.c.r), g.c.y + g.c.r * Math.sin(g.a0 + u / g.c.r)] : [g.p[0] + (g.q[0] - g.p[0]) * u / g.l, g.p[1] + (g.q[1] - g.p[1]) * u / g.l]; };
  return {L, at, seg, T};
}
/* n pins at equal straight distances that close the loop; starts at s0. → {p, pins}; p = the pitch this needs (P + a little play in the pins) */
function ringOf(B, n, s0){
  const walk = p => { let s = s0, a = B.at(s); const out = [a]; for(let i = 0; i < n; i++){ let h = p, d = 0; for(let k = 0; k < 9; k++){ const b = B.at(s + h); d = p - hyp(b[0] - a[0], b[1] - a[1]); if(Math.abs(d) < 1e-7) break; h += d; } s += h; a = B.at(s); out.push(a); } return {s, out}; };
  return {p:zero(p => walk(p).s - s0 - B.L, P, P + .3), get pins(){ return this._ || (this._ = walk(this.p).out.slice(0, n)); }};
}
/* a rising, nearly straight function: where is it 0? */
function zero(f, a, b){ let u = f(a), v = f(b); for(let k = 0; k < 14 && Math.abs(v) > 1e-6 && u !== v; k++){ const c = b - v * (b - a) / (v - u); a = b; u = v; b = c; v = f(c); } return b; }
/* places of all wheels for n links and k road wheels: the distance D of the end wheels makes the loop close */
/* gap between a wheel and the shoes that lie on it (< 0 = the wheel cuts into one) */
const onShoe = (pins, c, r) => Math.min(...pins.map((p, k) => { const q = pins[(k + 1) % pins.length], l = hyp(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, s = (c[0] - p[0]) * ux + (c[1] - p[1]) * uy; return s < -1 || s > l + 1 ? 99 : (c[1] - p[1]) * ux - (c[0] - p[0]) * uy + HS - r; }));
/* stiff links do not lie down on a small wheel: the first and the last road wheel stand a little higher (as on a real tank), just enough */
function path(o){ let G; const up = [.5, .5]; for(let n = 0; n < 24; n++){ G = lines(o, up); let ok = true; [0, G.road.length - 1].forEach((i, e) => { if(Math.min(...range(8, f => onShoe(G.pinsAt(f / 8).pins, G.road[i], G.r))) < -.08){ up[e] += .25; ok = false; } }); if(ok) break; } return G; }
function lines(o, up){
  const n = o.n, ri = Math.sqrt((RI - HS) * (RI - HS) + P * P / 4), yS = RP + (o.lift === undefined ? 6.6 : o.lift), WANT = P + .1;
  const lay = D => { const x0 = -D / 2, x1 = D / 2, yI = yS + RP - ri, clear = (R, y, r) => { const dy = y - r + HS, q = R + r + 1.4; return Math.sqrt(Math.max(1, q * q - dy * dy)); }; let r = 14, k = o.rw, a, b;
    for(;; k--){ for(let i = 0; i < 12; i++){ a = x0 + clear(SIDE, yS, r); b = x1 - clear(RI, yI, r); r = Math.max(5, Math.min(o.rmax || 14, ((b - a) / (k - 1) - 1.4) / 2)); } if(r >= 12.6 || k <= 2) break; }
    const c = (a + b) / 2, st = Math.min((b - a) / (k - 1), 2 * r + 7), road = range(k, i => [c + (i - (k - 1) / 2) * st, r - HS]), ra = r - HS + up[0], rb = r - HS + up[1]; road[0][1] = ra; road[k - 1][1] = rb;
    return {D, S:[x0, yS], I:[x1, yI], road, r, C:[{x:road[0][0], y:ra, r:ra}, {x:road[k - 1][0], y:rb, r:rb}, {x:x1, y:yI, r:ri}, {x:x0, y:yS, r:RP}]}; };
  const G = lay(zero(D => { const g = lay(D); return ringOf(belt(g.C), n, 0).p - WANT; }, n * P / 2 - 56, n * P / 2 - 52)); G.B = belt(G.C);
  /* the pin that sits in the sprocket at angle g */
  const sg = G.B.seg[6], s0 = G.B.seg.filter(q => q.c)[3], mid = PI, sAt = a => { let w = a - s0.a0; while(w < 0) w += 2 * PI; while(w > 2 * PI) w -= 2 * PI; return s0.s + w * s0.c.r; }; void sg;
  /* the carrier rollers: the edges of the cheeks lie on their rings (radius RC), the bigger side discs (RT) keep the chain in the middle, so the upper run cannot sag */
  const yT = yS + RP - EYE - RC - .08, nT = o.top || 3; G.top = range(nT, i => [G.S[0] + (G.I[0] - G.S[0]) * (i + 1) / (nT + 1), yT]);
  /* never right above a road wheel: the key of that wheel goes in and out from above */
  G.top.forEach(q => G.road.forEach(([x]) => { const d = q[0] - x; if(Math.abs(d) < 7.4) q[0] = x + (d < 0 ? -7.4 : 7.4); }));
  G.n = n; G.ri = ri; G.first = mid; G.pinsAt = f => ringOf(G.B, n, sAt(mid + f * 2 * PI / Z)); return G;
}

/* ---------- parts of the chain ---------- */
const eyeHole = r => circle(0, 0, r, 14);
/* the tab of a cheek: its corners are round, so it finds the slot by itself (owner, Dec 28, with a photo: «делай скругление, чтобы легче в паз было вставлять»). Only the end that comes out of the shoe (CLEAT) is round:
   inside the shoe the tab keeps its full width and sits as tight as before */
const lead = (x, y, w, h) => { const r = CLEAT, q = range(7, i => i * PI / 12); return [...q.map(a => [x + r - r * Math.cos(a), y + r - r * Math.sin(a)]), ...q.map(a => [x + w - r + r * Math.sin(a), y + r - r * Math.cos(a)]), [x + w, y + h], [x, y + h]]; };
const CHEEK = (free, t) => { const o = uni(circle(0, 0, EYE, 32), circle(P, 0, EYE, 32), rect(0, -EYE, P, 2 * EYE), rect(3.4, -HS, P - 6.8, HS)), T = uni(o, lead(P / 2 - TAB / 2, -HS - t - CLEAT, TAB, t + CLEAT + 1)), r = (free ? FREE : M.TOOTHPICK_HOLE) / 2; return {outer:T, holes:[eyeHole(r), mv(eyeHole(r), P, 0)]}; };
/* looks of the shoe, engraved on its outer face (x along the chain, y across) */
const TREAD = {chevron:() => [-5.6, -2, 1.6].flatMap(x => [-1, 1].map(g => ({k:"line", pts:[[x, g * (SW - 1.6)], [x + 4, g * 2]], lw:.9})).map(m => Object.assign(m, {pts:m.pts.map(([a, b]) => [a, Math.abs(b) < 3 ? Math.sign(b) * 11 : b])}))),
  bars:() => [[-5.2, 1], [5.2, 1], [0, 0]].flatMap(([x, all]) => all ? [{k:"line", pts:[[x, -SW + 1.6], [x, SW - 1.6]], lw:1.1}] : [-1, 1].map(g => ({k:"line", pts:[[x, g * (SW - 1.6)], [x, g * 11]], lw:1.1}))), dots:() => [-4.2, 0, 4.2].flatMap(x => [-1, 1].map(g => ({k:"circle", x, y:g * 12, r:1, lw:.7}))), plain:() => []};
const SPROCKET = () => { const c = range(Z, i => e(i * 2 * PI / Z, RP)), ap = RP * Math.cos(PI / Z), w = P - 1.35, teeth = c.map((p, i) => { const q = c[(i + 1) % Z]; return cap(circle(p[0], p[1], w, 90), circle(q[0], q[1], w, 90), circle(0, 0, ap + HS - .7, 120)); }); return sub(uni(circle(0, 0, ap - .6, 90), ...teeth), ...c.map(p => circle(p[0], p[1], 1.35, 20))); };
/* a wheel face: windows between the spokes */
const windows = (look, r0, r1) => { if(r1 - r0 < 3.4 || look === "plain") return []; const m = (r0 + r1) / 2, h = (r1 - r0) / 2;
  if(look === "holes"){ const n = Math.max(5, Math.floor(2 * PI * m / (2 * h + 2.6))); return range(n, i => circle(...e(i * 2 * PI / n, m), Math.min(h, PI * m / n - 1.2), 22)); }
  const n = look === "star" ? 5 : 6, g = look === "star" ? 3.6 : 3; return range(n, i => { const a = (i + .5) * 2 * PI / n, H = r => PI / n - g / 2 / r; const k = look === "star" ? .55 : 1; return [...range(7, j => e(a - H(r0) * k + 2 * H(r0) * k * j / 6, r0)).reverse(), ...range(9, j => e(a - H(r1) + 2 * H(r1) * j / 8, r1))]; }); };

/* z of the wheel discs; BEY = wood of a shaft beyond the hole of its key */
const ZW = t => 3 * t + 1.5, BEY = 2.5;
function kit(o){
  const SD = o.side, t = +o.ply || 3, look = o.disc || "spokes", nL = Math.max(22, Math.min(36, 2 * Math.round((+o.L || 250) / 16.600))), G = path({n:nL, rw:Math.max(2, Math.min(7, +o.rw || 5)), rmax:o.rmax});
  const parts = [], moves = {}, H = {A:[], B:[]}, KEEP = [], put = q => { parts.push(Object.assign({holes:[], t, pos:[0, 0, 0], mat:"wood"}, q)); return parts[parts.length - 1]; };
  /* depths: cheeks, wheel discs, plates */
  const zi = t + .5, zo = zi + t + .3, zw = ZW(t), zB = -zw - t - 1.2 - t, GAP = 3 * t, NB = 5, zA = zB - GAP - t, zK = zA - .4 - t, zE = zK - t - BEY, zH = zE - .4 - t;   /* five bearings on every shaft fill it from the outside of one wall to the outside of the other: they are its guide (owner, Dec 28); zE = the ends of the shafts behind, zH = the arm of the handle: it passes behind them */
  const cut = (w, n) => rect(-w / 2 + FW, -n * t / 2 + FP, w - 2 * FW, n * t - 2 * FP);
  const D = (name, key, c, r, z, w, n, q) => put(Object.assign({name, outer:mv(circle(0, 0, r, r > 7 ? 44 : 28), ...c), holes:[mv(cut(w, n), ...c)], pos:[0, 0, z], move:key, mat:"wood2", sharp:true}, q));
  /* a strip shaft with shoulders: W = [[z from, z to, width]…] */
  const strip = (name, key, c, n, W, q, KH) => { const kh = (KH || []).map(([z, k]) => rect(-k / 2 + FW, -z - t + FP, k - 2 * FW, t - 2 * FP)); const R = W.map(([a, b, w]) => [[a, w / 2], [b, w / 2]]).flat(), L = R.map(([z, x]) => [z, -x]).reverse(), Q = R.concat(L).filter((p, i, a) => { const m = a[(i + 1) % a.length]; return p[0] !== m[0] || p[1] !== m[1]; }); range(n, j => put(Object.assign({name:name + (n > 1 ? j + 1 : ""), outer:Q.map(([z, x]) => [x, -z]).reverse(), holes:kh.map(q => q.slice()), pos:[c[0], c[1] - n * t / 2 + j * t, 0], rot:HP, move:key, mat:"wood2", sharp:true}, q))); };
  const spin = (key, c, k) => { moves[key] = {origin:[c[0], c[1], 0], axis:"z", spin:PACE * k}; }, v1 = Z * P / (2 * PI);   /* chain mm per radian of the sprocket */

  /* a KEY («чека»): a flat bar pressed across through the whole shaft; behind the stop (with a head, dir = the side it comes from) or in front of a wheel (inside its nut). While it is in, the shaft cannot be pulled out */
  const keyIn = (nm, key, c, n, z, k, dir, q) => { const h = n * t / 2, a = h + 2.2; return put(Object.assign({name:nm, outer:ccw([[-k / 2, -a * dir], [k / 2, -a * dir], [k / 2, (h + .25) * dir], [k / 2 + 1.6, (h + .25) * dir], [k / 2 + 1.6, (h + 4.2) * dir], [-k / 2 - 1.6, (h + 4.2) * dir], [-k / 2 - 1.6, (h + .25) * dir], [-k / 2, (h + .25) * dir]].map(p => add(p, c))), pos:[0, 0, z], move:key, mat:"wood2", sharp:true}, q)); };
  /* the nut with bolts: covers the key in front of a wheel; w = width of the shaft there, k = width of the key, a = half length of the key */
  const nut = (nm, key, c, n, z, w, k, a, sq, st, r1) => { put({name:nm + "k", outer:mv(rect(-k / 2, -a, k, 2 * a), ...c), pos:[0, 0, z], move:key, mat:"wood2", sharp:true, seq:sq, stage:st}); const r0 = r1 || a + 2.4, q = put({name:nm, outer:disc(c, r0), holes:[mv(uni(cut(w, n), rect(-k / 2 + FW, -a + FW, k - 2 * FW, 2 * a - 2 * FW)), ...c)], pos:[0, 0, z], move:key, mat:"wood2", sharp:true, seq:sq + .2, stage:st});
    q.marks = range(8, i => i * PI / 4 + PI / 8).map(g => add(c, e(g, r0 - 1.7))).map(b => ({k:"circle", x:b[0], y:b[1], r:.5, fill:true})); return q; };

  /* ---- the sprocket: a solid DRUM. Shaft of three strips; two tooth plates side by side, fillers and side discs, all on the shaft and on four toothpicks ---- */
  const S = G.S, HUB = 12, STOP = 16, W1 = 13, W2 = 11.4, W3 = 10, W4 = 8.6, W5 = 7.6, RF = 12.2, TR = 9.4; spin("crank", S, 1);
  const tp4 = (c, r, a0) => range(4, i => mv(eyeHole(M.TOOTHPICK_HOLE / 2), ...add(c, e((a0 || 0) + i * PI / 2, r)))), pins4 = (c, r, z0, z1, a0) => range(4, i => { const b = add(c, e((a0 || 0) + i * PI / 2, r)); return {x:b[0], y:b[1], z0, z1}; });
  strip("SPs", "crank", S, 3, (SD ? [[zE, -zw - t, W1]] : [[zH - t - BEY, zH + t, 11], [zH + t, -zw - t, W1]]).concat([[-zw - t, -t, W2], [-t, t, W3], [t, zw, W4], [zw, zw + 2 * t + BEY, W5]]), {seq:35, stage:"axS", axle:"axS"}, [[zK - t, 4.6], [zw + t, 4]].concat(SD ? [] : [[zH - t, 4.2]]));
  range(NB, i => D("SPh" + "abcde"[i], "crank", S, HUB, zA + i * t, W1, 3, {seq:35.03 + i * .001, stage:"bear", axle:"axS"}));
  const bolts = (c, r, n) => range(n, i => { const b = add(c, e((i + .5) * 2 * PI / n, r)); return {k:"circle", x:b[0], y:b[1], r:.6, fill:true}; });
  const drum = (nm, r, z, w, q) => { const p = D(nm, "crank", S, r, z, w, 3, q); p.holes.push(...tp4(S, TR)); return p; };
  drum("SPi", SIDE, -zw - t, W2, {seq:35.3, stage:"limit", mat:"wheel"}); drum("SPd1", RF, -zw, W2, {seq:35.32, stage:"spro"}); drum("SPd2", RF, -zw + t, W2, {seq:35.34, stage:"spro"});
  [-t, 0].forEach((z, i) => put({name:i ? "SPb" : "SP", outer:mv(rot(SPROCKET(), G.first), ...S), holes:[mv(cut(W3, 3), ...S)].concat(tp4(S, TR)), pos:[0, 0, z], move:"crank", mat:"wheel", sharp:true, seq:35.4 + i * .02, stage:"spro", marks:[]}));
  drum("SPd3", RF, t, W4, {seq:35.5, stage:"spro"}); drum("SPd4", RF, 2 * t, W4, {seq:35.52, stage:"spro"});
  const pf = drum("SPf", SIDE, zw, W5, {seq:50, stage:"outer", mat:"wheel", marks:bolts(S, SIDE - 1.7, 12)}); pf.sticks = pins4(S, TR, -2 * zw - t, t + .4); pf.peg = "drum";
  nut("SPc", "crank", S, 3, zw + t, W5, 4, 4.5 + 1.7, 54, "caps", 8.3);
  D("SPr", "crank", S, STOP, zK, W1, 3, {seq:35.01, stage:"axS", axle:"axS"}); keyIn("SPk", "crank", S, 3, zK - t, 4.6, 1, {seq:35.02, stage:"axS", axle:"axS"});
  /* the handle behind: arm on the shaft up to its shoulder, a key behind it, a stick through its end */
  const AL = 30, arm = uni(circle(0, 0, 14.5, 40), circle(AL, 0, 8.500, 32), rect(0, -6.500, AL, 13)), ha = -PI / 2 - .5, hx = add(S, e(ha, AL));
  if(!SD) { put({name:"Karm", outer:mv(rot(arm, ha), ...S), holes:[mv(cut(11, 3), ...S), rect(hx[0] - t / 2 + FP, hx[1] - 4 + FW, t - 2 * FP, 8 - 2 * FW)], pos:[0, 0, zH], move:"crank", mat:"wood2", sharp:true, seq:36, stage:"crank"}); keyIn("Kk", "crank", S, 3, zH - t, 4.2, 1, {seq:36.2, stage:"crank"});
  put({name:"Kh", outer:[[0, -4], [t, -4], [t, -7], [t + 21, -7], [t + 24, -4.500], [t + 24, 4.500], [t + 21, 7], [t, 7], [t, 4], [0, 4]].map(([a, b]) => [-(zH + t - a), b]).reverse().map(([a, b]) => [a, b]), pos:[hx[0] - t / 2, hx[1], 0], rot:VB, move:"crank", mat:"wood2", sharp:true, seq:36.1, stage:"crank"}); }
  /* bearing blocks: rings between the two plates, toothpicks through everything — the hub turns in four plates instead of two */
  const block = (nm, c, rh, rt, ro, a0) => { range(NB - 2, k => k + 1).forEach(i => put({name:nm + i, outer:disc(c, ro), holes:[disc(c, rh)].concat(tp4(c, rt, a0)), pos:[0, 0, zA + i * t], mat:"wood2", sharp:true, seq:1.2 + i / 10, stage:"block"})); [H.A, H.B].forEach(q => q.push(...tp4(c, rt, a0))); BL.push(...pins4(c, rt, -.1, NB * t + .3, a0)); }, BL = [];
  [H.A, H.B].forEach(q => q.push(disc(S, HUB + FT))); KEEP.push([S, 19]); block("SB", S, HUB + FT, 15, 17.6, PI / 4);

  /* ---- road wheels and carrier rollers: shaft, two hubs, stop and key behind, two discs, key and nut in front ---- */
  const small = (nm, c, r, sq, st, d) => { const key = "w" + nm, [a1, a2, a3] = d.w, n = d.n, hub = d.hub, q = (k, stage) => ({seq:sq + k, stage, axle:"ax" + nm}); spin(key, c, v1 / r);   /* the axle is built whole on the table: shaft, stop, key, bearings; it goes in from behind, then the limiter in front (owner, Dec 28) */
    strip(nm + "s", key, c, n, [[zE, -zw - t, a1], [-zw - t, zw, a2], [zw, zw + 2 * t + BEY, a3]], q(0, d.ax), [[zK - t, d.kr], [zw + t, d.kf]]); D(nm + "ha", key, c, hub, zA, a1, n, q(.03, "bear")); for(let i = 1; i <= Math.round(GAP / t); i++) D(nm + "h" + (i + 1), key, c, hub, zA + i * t, a1, n, q(.03 + i * .001, "bear"));   /* bearings from wall to wall, no empty place between them (owner, Dec 28) */
    D(nm + "hb", key, c, hub, zB, a1, n, q(.039, "bear"));
    D(nm + "r", key, c, d.stop, zK, a1, n, q(.01, d.ax)); keyIn(nm + "k", key, c, n, zK - t, d.kr, d.dir, q(.02, d.ax)); const a = D(nm + "i", key, c, r, -zw - t, a2, n, {seq:d.lim, stage:"limit", mat:"wheel"}), b = D(nm + "f", key, c, r, zw, a3, n, {seq:51, stage:"outer", mat:"wheel"}), al = n * t / 2 + 2.1;
    /* the rings of a carrier roller fill the shaft from the inner disc to the front disc, no empty place in the middle (owner, Dec 28) */
    if(d.carry){ const k = Math.floor((2 * zw + .06) / t), z0 = -k * t / 2; for(let i = 0; i < k; i++) D(nm + "g" + (i + 1), key, c, RC, z0 + i * t, a2, n, {seq:sq + 1.1 + i * .001, stage:"rings", row:key}); }
    if(d.win && r > 13){ a.holes.push(...windows("holes", 7.8, r - 2).map(q => mv(q, ...c))); b.holes.push(...windows(look, al + 2.7, r - 2).map(q => mv(q, ...c))); }
    nut(nm + "c", key, c, n, zw + t, a3, d.kf, al, 54, "caps");
    [H.A, H.B].forEach(q => q.push(disc(c, hub + FT))); KEEP.push([c, d.stop]); };
  G.road.forEach((c, i) => small("R" + (i + 1), c, G.r, 30 + i * .1, "road", {ax:"axR", lim:31, n:2, w:[9.6, 8.4, 7.5], hub:8.8, stop:12, kr:4, kf:4, dir:-1, win:true}));
  G.top.forEach((c, i) => small("T" + (i + 1), c, RT, 32 + i * .1, "roll", {ax:"axT", lim:33, n:1, w:[9, 8.2, 7.5], hub:6.5, stop:9.5, kr:4, kf:4, dir:1, carry:true}));

  /* ---- the idler on its eccentric ---- */
  const E = 2.5, R0 = 12, I = G.I, Q = [I[0], I[1] - E];   /* Q = the round hole of the plates; the shaft sits E above it: turning the knob moves it ±E forwards or back */
  const HI = 7, zN = zw + t + .4, IW = 10, IV = 8.4, TI = 10.2; strip("Is", null, I, 2, [[zE, -zw - t - .6, IW], [-zw - t - .6, zN + t + BEY, IV]], {seq:34, stage:"axI", axle:"axI", move:undefined}, [[zK - t, 4.2], [zN, 4]]);
  range(NB, i => put({name:"Ie" + "abcde"[i], outer:disc(Q, R0), holes:[mv(cut(IW, 2), ...I)], pos:[0, 0, zA + i * t], mat:"wood2", sharp:true, seq:34.03 + i * .001, stage:"bear", axle:"axI"}));
  const RK = 15.600, nK = 12, knob = range(144, i => add(Q, e(2 * PI * i / 144, 19.200 + 1.100 * Math.cos(2 * PI * i / 144 * nK)))); put({name:"Ik", outer:knob, holes:[mv(cut(IW, 2), ...I)].concat(range(nK, i => mv(eyeHole(M.TOOTHPICK_HOLE / 2), ...add(Q, e(2 * PI * i / nK, RK))))), pos:[0, 0, zK], mat:"wood2", sharp:true, seq:34.01, stage:"axI", axle:"axI", peg:"lock", sticks:[{x:Q[0] + RK, y:Q[1], z0:-5, z1:4 * t}]});
  keyIn("Iq", undefined, I, 2, zK - t, 4.2, 1, {seq:34.02, stage:"axI", axle:"axI"});
  /* the wheel itself is a drum too: on each side a disc and two rings, joined by four toothpicks; it turns on two hubs a side */
  spin("idler", I, v1 / G.ri); const hubI = (nm, z, sq, st) => put({name:nm, outer:disc(I, HI), holes:[mv(cut(IV, 2), ...I)], pos:[0, 0, z], mat:"wood2", sharp:true, seq:sq, stage:st}), ring = (nm, r, z, sq, st, win) => put({name:nm, outer:disc(I, r), holes:[disc(I, HI + FT)].concat(tp4(I, TI), win ? windows(look, 13, RI - 2.300).map(q => mv(q, ...I)) : []), pos:[0, 0, z], move:"idler", hub:true, mat:"wheel", sharp:true, seq:sq, stage:st}), RR = 12.9;
  /* no ring on the bare shaft and no empty place (owner, Dec 28: «деталька 155 в воздухе висит», «две детальки, а между ними никаких ни ограничителей»): the hubs fill the shaft from the inner disc to the front one, the rings lie on them side by side */
  const nI = Math.floor((2 * zw + .06) / t), zI = i => -zw + i * (2 * zw - t) / (nI - 1); hubI("Iih", -zw - t, 34.4, "idleh"); range(nI, i => hubI("Ih" + (i + 1), zI(i), 34.41 + i * .001, "idleh")); ring("Ii", RI, -zw - t, 34.44, "idle", true); range(nI, i => ring("Io" + (i + 1), RR, zI(i), 34.46 + i * .001, "idler")); hubI("Ifh", zw, 51.9, "outer");
  Object.assign(ring("If", RI, zw, 52, "outer", true), {peg:"drum", sticks:pins4(I, TI, -2 * zw - t, t + .3)}); nut("Ic", undefined, I, 2, zN, IV, 4, HI + 1.6, 53, "outer", 11.4);
  H.A.push(disc(Q, R0 + .1), mv(eyeHole(M.TOOTHPICK_HOLE / 2), ...add(Q, e(0, RK)))); H.B.push(disc(Q, R0 + .1)); KEEP.push([Q, 20.300]); block("IB", Q, R0 + .1, 14.900, 17.500, PI / 4);
  parts.filter(p => /^IB/.test(p.name)).forEach(p => { p.outer = uni(p.outer, rect(Q[0] + 14, Q[1] - 3.2, 5, 6.4)); p.holes.push(mv(eyeHole(M.TOOTHPICK_HOLE / 2), ...add(Q, e(0, RK)))); });

  /* ---- the plates, what holds them apart, the stand ---- */
  const yF = -HS - t - CLEAT - 11, hull = pts => { const s = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), half = q => { const h = []; q.forEach(p => { while(h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }); h.pop(); return h; }; return half(s).concat(half(s.reverse())); };
  const body = hull(KEEP.flatMap(([c, r]) => circle(c[0], c[1], Math.max(r + 1, 14), 48))), foot = [G.S[0] + 8, G.I[0] - 8], fw = 26, legs = [[foot[0], foot[0] + fw], [foot[1] - fw, foot[1]]];
  const own = SD && SD.plate(G, KEEP, hull, Q); if(own) own.hold.forEach(q => H.A.push(q));
  const shapeP = own ? own.shape : uni(body, ...legs.map(([a, b]) => [[a - 5, 26], [b + 5, 26], [b, yF], [a, yF]].reverse()), ...legs.map(([a, b]) => rect(a + 5, yF - t, b - a - 10, t + 1)));
  /* spacers: lying strips where no bearing is, tabs in closed slots of both plates */
  const apart = (q, x, y, w) => { const a = q.map(p => p[0]), b = q.map(p => p[1]); return Math.max(...a) < x - 3.5 || Math.min(...a) > x + w + 3.5 || Math.max(...b) < y - 3.5 || Math.min(...b) > y + t + 3.5; };
  const spots = [], free = (x, y, w) => (!own || own.hold.every(q => apart(q, x, y, w))) && [...H.A, ...H.B].every(q => q.every(p => p[0] < x - 3.200 || p[0] > x + w + 3.200 || p[1] < y - 3.200 || p[1] > y + t + 3.200)) && KEEP.every(([c, r]) => { const dx = Math.max(x - c[0], 0, c[0] - x - w), dy = Math.max(y - c[1], 0, c[1] - y - t); return hyp(dx, dy) > r - 1; }) && [[S, 17.6], [Q, 19]].every(([c, r]) => hyp(Math.max(x - 3 - c[0], 0, c[0] - x - w - 3), Math.max(y - c[1], 0, c[1] - y - t)) > r + .4) && [[x - 3.500, y - 3.500], [x + w + 3.500, y - 3.500], [x - 3.500, y + t + 3.500], [x + w + 3.500, y + t + 3.500]].every(([a, b]) => inP(shapeP, a, b));
  const want = [[G.S[0] + 22, .5], [0, .5], [G.I[0] - 22, .5], [legs[0][0] + fw / 2, 0], [legs[1][0] + fw / 2, 0]]; (own ? own.want : want).forEach(([x, h]) => { let b = null; for(let dx = -34; dx <= 34; dx += 1.5) for(let y = yF + 5; y < G.S[1] + 20; y += 1.5){ const a = x + dx - 7; if(!free(a, y, 14) || spots.some(s => Math.abs(s[0] - a) < 20 && Math.abs(s[1] - y) < 9)) continue; const v = Math.abs(dx) + Math.abs(y - (h ? G.S[1] + 6 : 4)); if(!b || v < b[2]) b = [a, y, v]; } if(b) spots.push(b); });
  spots.forEach(([x, y], i) => { [H.A, H.B].forEach(q => q.push(rect(x + FP, y + FP, 14 - 2 * FP, t - 2 * FP))); const z0 = zA, z1 = zB + t; put({name:"X" + (i + 1), outer:[[x - 3, zA + t], [x, zA + t], [x, z0], [x + 14, z0], [x + 14, zA + t], [x + 17, zA + t], [x + 17, zB], [x + 14, zB], [x + 14, z1], [x, z1], [x, zB], [x - 3, zB]].map(([a, b]) => [a, -b]).reverse(), pos:[0, y, 0], rot:HP, sharp:true, seq:2, stage:"space"}); });
  const rivets = KEEP.slice(1, -1).map(([c, r]) => ({k:"circle", x:c[0], y:c[1], r:r + .800, lw:.4})).concat(rivetRow(body).filter(q => hyp(q.x - Q[0] - RK, q.y - Q[1]) > 5));   /* not on the hole of the lock */
  put({name:"A", outer:shapeP, holes:H.A, pos:[0, 0, zA], seq:1, stage:"plate", round:2, marks:rivets, sticks:BL, peg:"block"}); put({name:"B", outer:shapeP.map(p => p.slice()), holes:H.B.map(q => q.map(p => p.slice())), pos:[0, 0, zB], seq:3, stage:"plate", round:2, marks:rivets});
  if(own){ parts.forEach(p => { if(p.name === "B" || p.name === "A") p.marks = own.marks || []; }); }
  const bx = [G.S[0] - RP - 12, G.I[0] + G.ri + 12], sl = legs.flatMap(([a, b]) => [zA, zB].map(z => rect(a + 5 + FP, -z - t + FP, b - a - 10 - 2 * FP, t - 2 * FP))), z9 = SW + 9, z8 = zH - 5;
  if(!SD) put({name:"F", outer:rrect(bx[0], -z9, bx[1] - bx[0], z9 - z8, 9), holes:sl, pos:[0, yF - t, 0], rot:HP, seq:4, stage:"base", marks:o.text ? [{k:"text", x:(bx[0] + bx[1]) / 2, y:-SW - .5, h:7, s:String(o.text), lw:.6}] : []});
  /* ---- the chain ---- */
  const N0 = G.pinsAt(0), SUB = 6, tab = range(nL * SUB + 1, i => { const k = Math.floor(i / SUB), f = (i % SUB) / SUB, q = i % SUB ? (tab0[i % SUB] = tab0[i % SUB] || G.pinsAt(f)) : N0; return [q.pins[k % nL], q.pins[(k + 1) % nL]]; });
  const ang = ([a, b]) => Math.atan2(b[1] - a[1], b[0] - a[0]), LA = []; tab.forEach((q, i) => { let a = ang(q); if(i) while(a < LA[i - 1] - 1) a += 2 * PI; LA.push(a); }); const mid = q => [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2];
  const LINKS = []; range(nL, k => { const wide = k % 2, i0 = k * SUB, a0 = LA[i0], c0 = mid(tab[i0]), key = "c" + (k + 1), at = i => { const j = (i0 + i) % (nL * SUB); return {a:LA[j] + (i0 + i >= nL * SUB ? 2 * PI : 0) - a0, m:mid(tab[j])}; };
    const T = range(nL * SUB + 1, at); moves[key] = {origin:[c0[0], c0[1], 0], axis:"z", spin:PACE * Z / nL, tab:{a:T.map(q => q.a), x:T.map(q => q.m[0] - c0[0]), y:T.map(q => q.m[1] - c0[1])}};
    const X = [Math.cos(a0), Math.sin(a0), 0], Y = [-X[1], X[0], 0], o0 = [c0[0] - X[0] * P / 2, c0[1] - X[1] * P / 2], z1 = wide ? zo : zi, ck = CHEEK(!wide, t), nm = "L" + (k + 1), sq = {move:key, sharp:true, stage:wide ? "wide" : "slim", seq:wide ? 41 : 40};
    const slot = z => rect(-TAB / 2 + FP, z + FP, TAB - 2 * FP, t - 2 * FP), cs = o0.map((v, i) => v + (X[i] * P / 2) - Y[i] * HS);
    /* the shoe: drawn from its outer face, x along the chain, y across */
    put(Object.assign({name:nm + "a", outer:rrect(-(P - SG) / 2, -SW, P - SG, 2 * SW, 1.6), holes:[slot(z1), slot(-z1 - t)], marks:(TREAD[o.tread] || TREAD.chevron)(), pos:[cs[0], cs[1], 0], rot:euler(X, [0, 0, -1], [-Y[0], -Y[1], 0]), mat:"wood"}, sq));
    [["b", z1], ["c", -z1 - t]].forEach(([n, z]) => put(Object.assign({name:nm + n, outer:ck.outer, holes:ck.holes, pos:[o0[0], o0[1], z], rot:[0, 0, a0], mat:"wood2"}, sq)));
    LINKS.push({st:wide ? "wide" : "slim", ids:[parts.length - 3, parts.length - 2, parts.length - 1], in:Y, flat:Math.abs(Math.sin(a0)) + (Y[1] < 0 ? 9 : 0)});
    /* the two toothpicks of a wide link: drawn, not cut (part.sticks, in the part's own mm) */
    if(wide) parts[parts.length - 1].sticks = [0, P].map(x => ({x, y:0, z0:-.5, z1:2 * (zo + t) + .5})); });

  /* the plate goes over the feet; the handle needs room under it */
  let lo = [1e9, 1e9], hi = [-1e9, -1e9]; tab.forEach(q => q.forEach(p => [0, 1].forEach(i => { lo[i] = Math.min(lo[i], p[i] - 9); hi[i] = Math.max(hi[i], p[i] + 9); })));
  return {parts, moves, extras:[], order:true, run:["bear", "rings", "idleh", "idler"], auto:"crank", cam:{k:1.15}, size:{w:bx[1] - bx[0], h:hi[1] - yF + t, d:z9 - z8}, say:SAY, chain:{links:LINKS, before:"outer", join:JOIN, pegs:PEG, len:{pin:Math.round(2 * (zo + t)), block:5 * t | 0, drum:2 * (zw + t) | 0}}, track:{G, KEEP, links:nL, road:G.road.length, pitch:range(6, i => G.pinsAt(i / 6).p)}};
}
/* rivets along the edge of the plate */
const rivetRow = Q => { const out = [], n = Q.length, c = Q.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); let run = 6; Q.forEach((a, i) => { const b = Q[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]); for(let s = 12 - run; s < l; s += 12){ const x = a[0] + (b[0] - a[0]) * s / l, y = a[1] + (b[1] - a[1]) * s / l, d = hyp(c[0] - x, c[1] - y), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, g = (c[0] - x) * nx + (c[1] - y) * ny > 0 ? 1 : -1; void d; if(y > 24) out.push({k:"circle", x:x + g * nx * 3, y:y + g * ny * 3, r:.800, lw:.4}); } run = (run + l) % 12; }); return out; };
const tab0 = {}; const inP = (Q, x, y) => { let c = false; for(let i = 0, j = Q.length - 1; i < Q.length; j = i++){ const [a, b] = Q[i], [d, f] = Q[j]; if((b > y) !== (f > y) && x < (d - a) * (y - b) / (f - b) + a) c = !c; } return c; };
const N4 = (en, fi, ru, uk) => ({en, fi, ru, uk});
/* the axles, each a unit of its own (owner, Dec 28: «сначала ось… собираем вот такую конструкцию, вставляем в отверстие, а потом добавляем ограничитель»); "put@…" = the sentence with which the finished unit goes in, {Q} = the unit */
const PUTAX = N4("Take the finished axle: unit {Q}. Push it from behind through the holes of both plates, up to the stop disc. The bearings fill the place from wall to wall. Turn it: it must move easily.",
  "Ota valmis akseli: osa {Q}. Työnnä se takaa molempien levyjen reikien läpi pysäytyslevyyn asti. Laakerit täyttävät tilan seinästä seinään. Pyöritä: sen pitää liikkua kevyesti.",
  "Возьми готовую ось: узел {Q}. Вставь её сзади в отверстия обеих стенок, до упорного диска. Подшипники займут всё место от стенки до стенки. Покрути: ось должна ходить легко.",
  "Візьми готову вісь: вузол {Q}. Встав її ззаду в отвори обох стінок, до упорного диска. Підшипники займуть усе місце від стінки до стінки. Покрути: вісь має ходити легко.");
const AX = (en, fi, ru, uk) => N4(en + " Put the layers of the shaft together, slide the stop disc on behind and push the key through the slot.", fi + " Kokoa akselin kerrokset, pujota pysäytyslevy taakse ja työnnä kiila aukon läpi.", ru + " Сложи слои вала, сзади надень упорный диск и вставь чеку сквозь прорезь.", uk + " Склади шари вала, ззаду надягни упорний диск і встав чеку крізь проріз.");
const SAY = {axR:AX("🛞 Axle of a road wheel.", "🛞 Telapyörän akseli.", "🛞 Ось опорного катка.", "🛞 Вісь опорного котка."), axT:N4("🛞 Axle of a small roller. Slide the stop disc on behind and push the key through the slot.", "🛞 Pienen rullan akseli. Pujota pysäytyslevy taakse ja työnnä kiila aukon läpi.", "🛞 Ось маленького ролика. Сзади надень упорный диск и вставь чеку сквозь прорезь.", "🛞 Вісь маленького ролика. Ззаду надягни упорний диск і встав чеку крізь проріз."),
  axS:AX("⚙️ Axle of the sprocket.", "⚙️ Vetopyörän akseli.", "⚙️ Ось ведущей звёздочки.", "⚙️ Вісь ведучої зірочки."), axI:AX("🛞 Axle of the tension wheel. Its stop disc is the round knob.", "🛞 Kiristyspyörän akseli. Sen pysäytyslevy on pyöreä nuppi.", "🛞 Ось натяжного колеса. Упорный диск здесь — круглая ручка.", "🛞 Вісь натяжного колеса. Упорний диск тут — кругла ручка."),
  "put@axR":PUTAX, "put@axT":PUTAX, "put@axS":PUTAX, "put@axI":PUTAX,
  bear:N4("🔘 The bearings: push them close together, up to the stop disc. No empty place may be left between them.", "🔘 Laakerit: työnnä ne tiiviisti yhteen, pysäytyslevyyn asti. Väliin ei saa jäädä tyhjää.", "🔘 Подшипники: надень их вплотную друг к другу, до упорного диска. Пустоты между ними быть не должно.", "🔘 Підшипники: надягни їх впритул один до одного, до упорного диска. Порожнечі між ними бути не повинно."),
  "each@bear":N4("Take {D}: {n} bearings go on each axle.", "Ota {D}: jokaiselle akselille tulee {n} laakeria.", "Возьми {D}: на каждую ось идёт {n} подшипников.", "Візьми {D}: на кожну вісь іде {n} підшипників."),
  rings:N4("🛞 The carrier rollers hold the track from above. Slide the small rings on, one roller after another, close together: the shaft must be full, with no empty place.", "🛞 Kannatinrullat pitävät telaa ylhäällä. Pujota pienet renkaat rulla kerrallaan tiiviisti yhteen: akseli täyttyy kokonaan, tyhjää ei jää.", "🛞 Маленькие ролики держат гусеницу сверху. Надевай мелкие кольца вплотную, ролик за роликом: вал должен быть заполнен целиком, без пустого места.", "🛞 Маленькі ролики тримають гусеницю зверху. Надягай дрібні кільця впритул, ролик за роликом: вал має бути заповнений повністю, без порожнього місця."),
  idleh:N4("🛞 The tension wheel turns on these hubs. Slide them all onto the axle, close together: the shaft must be full.", "🛞 Kiristyspyörä pyörii näiden napojen päällä. Pujota kaikki akselille tiiviisti yhteen: akseli täyttyy.", "🛞 На этих втулках крутится натяжное колесо. Надень их все на ось вплотную: вал должен быть заполнен целиком.", "🛞 На цих втулках крутиться натяжне колесо. Надягни їх усі на вісь впритул: вал має бути заповнений повністю."),
  idler:N4("🛞 Now the rings of the wheel: slide them over the hubs, close together. They must turn on the hubs.", "🛞 Sitten pyörän renkaat: pujota ne napojen päälle tiiviisti yhteen. Niiden pitää pyöriä napojen päällä.", "🛞 Теперь кольца колеса: надень их на втулки вплотную друг к другу. На втулках они должны крутиться.", "🛞 Тепер кільця колеса: надягни їх на втулки впритул одне до одного. На втулках вони мають крутитися."),
  limit:N4("🛑 The limiter: slide the disc on in front, up to the step of the shaft. Now the axle cannot fall out.", "🛑 Rajoitin: pujota levy eteen akselin olakkeeseen asti. Nyt akseli ei putoa.", "🛑 Ограничитель: надень диск спереди, до ступеньки на оси. Теперь ось не выпадет.", "🛑 Обмежувач: надягни диск спереду, до сходинки на осі. Тепер вісь не випаде."),
  plate:N4("🧱 The side: two plates hold all the wheels.", "🧱 Kylki: kaksi levyä pitää kaikki pyörät.", "🧱 Борт: две стенки держат все колёса.", "🧱 Борт: дві стінки тримають усі колеса."), space:N4("🧩 Bridges between the plates.", "🧩 Sillat levyjen väliin.", "🧩 Мостики между стенками.", "🧩 Містки між стінками."),
  base:N4("🟫 The stand.", "🟫 Jalusta.", "🟫 Подставка.", "🟫 Підставка."), spro:N4("⚙️ The sprocket: this toothed wheel pulls the track.", "⚙️ Vetopyörä: tämä hammaspyörä vetää telaa.", "⚙️ Ведущая звёздочка: это колесо с зубьями тянет гусеницу.", "⚙️ Ведуча зірочка: це колесо із зубцями тягне гусеницю."),
  block:N4("🧱 The bearing block: rings on toothpicks between the plates. The big shafts turn in it.", "🧱 Laakeripesä: renkaat hammastikuilla levyjen välissä. Isot akselit pyörivät siinä.", "🧱 Подшипниковый узел: кольца на зубочистках между стенками. В нём крутятся большие валы.", "🧱 Підшипниковий вузол: кільця на зубочистках між стінками. У ньому крутяться великі вали."),
  crank:N4("🔄 The handle.", "🔄 Kampi.", "🔄 Ручка.", "🔄 Ручка."), road:N4("🛞 Road wheels: the disc goes up to the step of the shaft. Push the key through the slot of the shaft behind.", "🛞 Telapyörät: kiekko akselin olakkeeseen asti. Työnnä kiila akselin aukon läpi takana.", "🛞 Опорные катки: диск надевай до ступеньки на оси. Сзади вставь чеку сквозь прорезь вала.", "🛞 Опорні котки: диск надягай до сходинки на осі. Ззаду встав чеку крізь проріз вала."),
  caps:N4("🔩 Key and nut: the key goes through the shaft, the nut covers it. Now the wheel cannot come off.", "🔩 Kiila ja mutteri: kiila menee akselin läpi, mutteri peittää sen. Nyt pyörä ei irtoa.", "🔩 Чека и гайка: чека проходит сквозь вал, гайка её закрывает. Теперь колесо не соскочит.", "🔩 Чека й гайка: чека проходить крізь вал, гайка її закриває. Тепер колесо не зіскочить."),
  roll:N4("🛞 Small rollers: they carry the top of the track.", "🛞 Pienet rullat kannattavat telan yläosaa.", "🛞 Маленькие ролики: они держат гусеницу сверху.", "🛞 Маленькі ролики: вони тримають гусеницю зверху."),
  idle:N4("🛞 The tension wheel. Turn the knob behind and the track gets tighter; a toothpick through the knob holds it.", "🛞 Kiristyspyörä. Käännä takana olevaa nuppia, niin tela kiristyy; hammastikku lukitsee nupin.", "🛞 Натяжное колесо. Поверни круглую ручку сзади — гусеница натянется. Зубочистка сквозь ручку её держит.", "🛞 Натяжне колесо. Поверни круглу ручку ззаду — гусениця натягнеться. Зубочистка крізь ручку її тримає."),
  slim:N4("🔗 A narrow link: push two cheeks into the shoe.", "🔗 Kapea lenkki: paina kaksi poskea kenkään.", "🔗 Узкое звено: вставь две щёчки в башмак.", "🔗 Вузька ланка: встав дві щічки в башмак."), wide:N4("🔗 A wide link: its cheeks stand further apart.", "🔗 Leveä lenkki: sen posket ovat kauempana toisistaan.", "🔗 Широкое звено: щёчки стоят дальше друг от друга.", "🔗 Широка ланка: щічки стоять далі одна від одної."),
  outer:N4("🛞 The front discs close the wheels: now the track cannot slip off.", "🛞 Etukiekot sulkevat pyörät: tela ei enää putoa.", "🛞 Передние диски закрывают колёса: теперь гусеница не соскочит.", "🛞 Передні диски закривають колеса: тепер гусениця не зіскочить.")};
/* how the finished links become the track (kd-plan.js: model.chain) */
const JOIN = N4("🔗 Lay the band round the wheels, shoes outwards. The teeth of the sprocket go between the cheeks. Bring the ends together on top. They do not meet? Turn the round knob behind, and the tension wheel moves back.",
  "🔗 Kierrä nauha pyörien ympäri, kengät ulospäin. Vetopyörän hampaat menevät poskien väliin. Tuo päät yhteen yläpuolella. Eivätkö ne yllä? Käännä takana olevaa pyöreää nuppia, niin kiristyspyörä siirtyy.",
  "🔗 Обведи ленту вокруг колёс башмаками наружу. Зубья звёздочки должны попасть между щёчками. Сведи концы сверху. Не сходятся? Поверни круглую ручку сзади, и натяжное колесо отойдёт.",
  "🔗 Обведи стрічку навколо коліс башмаками назовні. Зубці зірочки мають потрапити між щічками. Зведи кінці зверху. Не сходяться? Поверни круглу ручку ззаду, і натяжне колесо відійде.");
/* toothpicks step by step (owner, Dec 28, building the track: «как зубочисткой собирать между собой, их нет. Сплошная зубочистка, ее нужно обрезать»): {S} {W} units, {N} links, {L} mm, {n} pieces, {D} parts.
   Behind the chain stands the plate, behind the plate the stop discs turn (0.4 mm away): nothing may stick out there, so the last pin and those of the drums are cut beforehand */
const PEG = {
  pair:N4("🔗 Now the links are joined with toothpicks. Take one narrow link (unit {S}) and one wide link (unit {W}), shoes down. Slide the cheeks of the narrow one between the cheeks of the wide one until the holes meet.",
    "🔗 Nyt lenkit yhdistetään hammastikuilla. Ota yksi kapea lenkki (osakokonaisuus {S}) ja yksi leveä (osakokonaisuus {W}), kengät alaspäin. Työnnä kapean posket leveän poskien väliin, kunnes reiät ovat kohdakkain.",
    "🔗 Теперь соединяем звенья зубочистками. Возьми одно узкое звено (узел {S}) и одно широкое (узел {W}), башмаками вниз. Задвинь щёчки узкого между щёчками широкого, чтобы дырочки совпали.",
    "🔗 Тепер з’єднуємо ланки зубочистками. Візьми одну вузьку ланку (вузол {S}) і одну широку (вузол {W}), башмаками вниз. Засунь щічки вузької між щічками широкої, щоб дірочки збіглися."),
  push:N4("Take a whole toothpick. Push its sharp end through all 4 cheeks, on and on, until the thick middle sits in the holes. It is tight in the wide link and loose in the narrow one.",
    "Ota kokonainen hammastikku. Työnnä terävä pää kaikkien 4 posken läpi, kunnes paksu keskikohta on rei’issä. Leveässä lenkissä se on tiukassa, kapeassa väljä.",
    "Возьми целую зубочистку. Просунь её острым концом сквозь все 4 щёчки и толкай, пока в дырочках не окажется толстая середина. В широком звене она сидит туго, в узком свободно.",
    "Візьми цілу зубочистку. Просунь її гострим кінцем крізь усі 4 щічки й штовхай, доки в дірочках не опиниться товста середина. У широкій ланці вона сидить туго, у вузькій вільно."),
  trim:N4("Cut off the rest on both sides with side cutters, level with the cheeks. A pin of {L} mm stays inside. It may stick out half a millimetre at most: the wheels pass close by. Bend the joint: it must move easily.",
    "Leikkaa ylimääräinen pois molemmin puolin sivuleikkureilla, poskien tasalta. Sisään jää {L} mm:n tappi. Se saa törröttää enintään puoli milliä: pyörät kulkevat aivan vierestä. Taivuta niveltä: sen pitää liikkua kevyesti.",
    "Отрежь лишнее кусачками с обеих сторон, вровень со щёчками. Внутри останется палочка {L} мм. Торчать она может не больше чем на полмиллиметра: рядом идут колёса. Согни соединение: оно должно ходить легко.",
    "Відріж зайве кусачками з обох боків, врівень зі щічками. Усередині залишиться паличка {L} мм. Стирчати вона може не більше ніж на пів міліметра: поруч ідуть колеса. Зігни з’єднання: воно має рухатися легко."),
  band:N4("Join the next link in the same way, always in turn: narrow, wide, narrow, wide. Put all {N} links into one band. Do not join its two ends yet.",
    "Liitä seuraava lenkki samalla tavalla, aina vuorotellen: kapea, leveä, kapea, leveä. Tee kaikista {N} lenkistä yksi nauha. Älä yhdistä vielä sen päitä.",
    "Так же прицепи следующее звено, всё время по очереди: узкое, широкое, узкое, широкое. Собери все звенья ({N}) в одну ленту. Два конца ленты пока не соединяй.",
    "Так само причепи наступну ланку, весь час по черзі: вузька, широка, вузька, широка. Збери всі ланки ({N}) в одну стрічку. Два кінці стрічки поки не з’єднуй."),
  close:N4("The last joint. A whole toothpick does not fit here: there is a wall behind. Take the ready piece of {L} mm, bring the holes together and push it in from the front through all 4 cheeks until it is level.",
    "Viimeinen nivel. Kokonainen hammastikku ei mahdu tähän: takana on seinä. Ota valmis {L} mm:n pala, kohdista reiät ja työnnä se edestä kaikkien 4 posken läpi, kunnes se on tasan.",
    "Последнее соединение. Целая зубочистка здесь не пройдёт: сзади стенка. Возьми готовую палочку {L} мм, совмести дырочки и вставь её спереди сквозь все 4 щёчки, вровень.",
    "Останнє з’єднання. Ціла зубочистка тут не пройде: ззаду стінка. Візьми готову паличку {L} мм, сумісти дірочки й встав її спереду крізь усі 4 щічки, врівень."),
  block:N4("Take {n} pieces of {L} mm. Push them into the small holes round the two big ones, 4 round each, as in the picture ({D}). At the back they must be level with the wood: wheels turn close by.",
    "Ota {n} palaa, pituus {L} mm. Työnnä ne pieniin reikiin kahden ison reiän ympärille, 4 kummankin ympärille, kuten kuvassa ({D}). Takana niiden pitää olla vanerin tasalla: pyörät pyörivät aivan vieressä.",
    "Возьми {n} палочек по {L} мм. Вставь их в маленькие дырочки вокруг двух больших отверстий, по 4 вокруг каждого, как на картинке ({D}). Сзади они должны быть вровень с фанерой: рядом крутятся колёса.",
    "Візьми {n} паличок по {L} мм. Встав їх у маленькі дірочки навколо двох великих отворів, по 4 навколо кожного, як на малюнку ({D}). Ззаду вони мають бути врівень із фанерою: поруч крутяться колеса."),
  drum:N4("Now pin the big wheel together. Take pieces of {L} mm, 4 for a wheel. Push them into the small holes ({D}) and right through all the discs to the last one. One will not go? Turn the disc a little until the holes meet. Nothing may stick out.",
    "Lukitse iso pyörä. Ota {L} mm:n paloja, 4 pyörää kohti. Työnnä ne pieniin reikiin ({D}) kaikkien levyjen läpi viimeiseen asti. Eikö mene? Käännä levyä vähän, kunnes reiät ovat kohdakkain. Mikään ei saa törröttää.",
    "Теперь скрепи большое колесо. Возьми палочки по {L} мм, по 4 на колесо. Вставь их в маленькие дырочки ({D}) и протолкни сквозь все диски до самого заднего. Не идёт? Чуть поверни диск, чтобы дырочки совпали. Торчать ничего не должно.",
    "Тепер скріпи велике колесо. Візьми палички по {L} мм, по 4 на колесо. Встав їх у маленькі дірочки ({D}) і проштовхни крізь усі диски до самого заднього. Не йде? Трохи поверни диск, щоб дірочки збіглися. Стирчати нічого не повинно."),
  lock:N4("Tighten the track: turn the round knob behind ({D}) until the chain no longer hangs. Then push a toothpick through a hole of the knob into the side. It holds the tension. Leave the end sticking out, so that you can pull it out later.",
    "Kiristä tela: käännä takana olevaa pyöreää nuppia ({D}), kunnes ketju ei enää roiku. Työnnä sitten hammastikku nupin reiästä kylkeen. Se pitää kireyden. Jätä pää näkyviin, niin saat sen myöhemmin pois.",
    "Натяни гусеницу: поворачивай круглую ручку сзади ({D}), пока цепь не перестанет провисать. Потом воткни зубочистку сквозь дырочку ручки в борт. Она держит натяжение. Кончик оставь снаружи, чтобы потом можно было вытащить.",
    "Натягни гусеницю: повертай круглу ручку ззаду ({D}), доки ланцюг не перестане провисати. Потім встроми зубочистку крізь дірочку ручки в борт. Вона тримає натяг. Кінчик залиш зовні, щоб потім можна було витягти."),
  use:{pin:N4("whole: joints of the chain, cut later", "kokonaisina: ketjun nivelet, leikataan myöhemmin", "целые: соединения цепи, обрежем потом", "цілі: з’єднання ланцюга, обріжемо потім"), lock:N4("whole: holds the tension knob", "kokonaisena: pitää kiristysnupin", "целая: держит ручку натяжения", "ціла: тримає ручку натягу"),
    block:N4("the side", "kylki", "борт", "борт"), drum:N4("the big wheels", "isot pyörät", "большие колёса", "великі колеса"), close:N4("the last joint of the chain", "ketjun viimeinen nivel", "последнее соединение цепи", "останнє з’єднання ланцюга")}};
root.KDTrack = {ZW, BEY, RI, RT, RC, euler, uni, sub, cap, path, onShoe, belt, ringOf, kit:o => { for(const k in tab0) delete tab0[k]; return kit(o); }, P, Z, RP, HS, SW, PACE, SAY}; root.STK = Object.assign(root.STK || {}, {track:root.KDTrack.kit});
STM.KINDS.track = {L:[220, 280, 260, 20], rw:["auto", "3", "4", "5"], tread:["chevron", "bars", "dots", "plain"], disc:["spokes", "star", "holes", "plain"], text:""};
STM.SIZEFIX = Object.assign(STM.SIZEFIX || {}, {track:[220, 280]}); STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {track:220});
STM.LIMFREE = Object.assign(STM.LIMFREE || {}, {track:["rw", "tread", "disc"]});
root.STUDIO_OPT = Object.assign(root.STUDIO_OPT || {}, {rw:"trw_", tread:"tkt_", disc:"tkd_"});
const TX = {k_track:["Tank track", "Telaketju", "Гусеница", "Гусениця"], k_track_d:["A real chain of links: turn the handle and it runs", "Oikea ketju lenkeistä: pyöritä kampea ja se kulkee", "Настоящая цепь из звеньев: крутишь ручку — она едет", "Справжній ланцюг із ланок: крутиш ручку — він їде"],
  o_track_L:["Length, mm", "Pituus, mm", "Длина, мм", "Довжина, мм"], o_rw:["Road wheels", "Telapyörät", "Опорные катки", "Опорні котки"], o_tread:["Pattern of the shoes", "Kenkien kuvio", "Узор на башмаках", "Візерунок на башмаках"], o_disc:["Wheels", "Pyörät", "Колёса", "Колеса"], o_track_text:["Name on the stand", "Nimi jalustaan", "Имя на подставке", "Ім’я на підставці"],
  tkt_chevron:["Chevrons", "Nuolet", "Ёлочка", "Ялинка"], tkt_bars:["Bars", "Raidat", "Полоски", "Смужки"], tkt_dots:["Dots", "Pisteet", "Точки", "Крапки"], tkt_plain:["Plain", "Sileä", "Гладкие", "Гладкі"], tkd_spokes:["Spokes", "Puolat", "Спицы", "Спиці"], tkd_star:["Star", "Tähti", "Звезда", "Зірка"], tkd_holes:["Holes", "Reiät", "Дырочки", "Дірочки"], tkd_plain:["Plain", "Umpinaiset", "Сплошные", "Суцільні"], trw_auto:["Auto", "Auto", "Сколько войдёт", "Скільки ввійде"], trw_3:["3", "3", "3", "3"], trw_4:["4", "4", "4", "4"], trw_5:["5", "5", "5", "5"]};
root.STUDIO_DICT = root.STUDIO_DICT || {}; ["en", "fi", "ru", "uk"].forEach((l, i) => { const D = root.STUDIO_DICT[l] = root.STUDIO_DICT[l] || {}; for(const k in TX) if(!/^(trw_|o_rw)/.test(k) || !D[k]) D[k] = TX[k][i]; });
})(typeof window !== "undefined" ? window : self);
