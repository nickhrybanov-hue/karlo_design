/* Karlo_design — THE TRACK (owner, Dec 24 2026: «Делаем гусеницу подвижной. Чтобы она вращалась по каткам. Сначала собери гусеницу по деталям… чтобы она работала по принципу цепи»).
   A real chain of flat 3 mm birch, no glue. One link = a shoe + two cheeks pressed into it; narrow links (cheeks inside) and wide links (cheeks outside) take turns,
   a toothpick through all four cheeks is the pin: tight in the wide link, free in the narrow one — a bicycle chain. The teeth of the sprocket go between the cheeks and
   push the pins; road wheels are pairs of discs that roll on the shoes left and right of the cheeks, so the cheeks keep the track from slipping off (like the guide horns of a real tank).
     Model mm: x along, y up, z out (the middle of the chain = 0). B, A = the two plates of the side (bearings), behind the track. +spin = counter-clockwise.
     Every wheel turns on the house bearing: stepped strip shaft (its shoulders stop the discs at the right depth), round hubs in round holes, stops on both sides.
     The idler sits on an eccentric: turn the knob behind → the chain gets tighter → a toothpick through the knob locks it.
   KDTrack.path(o) = the chain on its wheels (pins at every place), KDTrack.kit(o) → the model on a stand with a handle = STK.track. The tanks will take the same side(). */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.mech) return;
const M = STM.mech, {circle, rect, rrect} = STM.geo, PI = Math.PI, FP = M.FIT_PRESS, FW = M.FIT_PRESS_W, FT = M.FIT_TURN, HP = [-PI / 2, 0, 0], VB = [0, PI / 2, 0];
/* the link: pitch, eye radius, pin line → inner face of the shoe, half width of the shoe, gap between shoes, hole of the free cheeks (toothpick 1.8–2.0) */
const P = 16, EYE = 4, HS = 4.6, SW = 12.2, SG = 1.4, FREE = 2.25, TAB = 7.4, CLEAT = 1.2, Z = 7, RP = P / 2 / Math.sin(PI / Z), RI = 19, SIDE = 14, PACE = .32;
const hyp = Math.hypot, range = (n, f) => Array.from({length:n}, (_, i) => f(i)), e = (a, r) => [r * Math.cos(a), r * Math.sin(a)], add = (p, q) => [p[0] + q[0], p[1] + q[1]], disc = (p, r) => circle(p[0], p[1], r, Math.max(28, Math.ceil(r * 2.2)));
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
  const n = o.n, ri = Math.sqrt((RI - HS) * (RI - HS) + P * P / 4), yS = RP + (o.lift === undefined ? 3.4 : o.lift), WANT = P + .1;
  const lay = D => { const x0 = -D / 2, x1 = D / 2, yI = yS + RP - ri, clear = (R, y, r) => { const dy = y - r + HS, q = R + r + 1.4; return Math.sqrt(Math.max(1, q * q - dy * dy)); }; let r = 14, k = o.rw, a, b;
    for(;; k--){ for(let i = 0; i < 12; i++){ a = x0 + clear(SIDE, yS, r); b = x1 - clear(RI, yI, r); r = Math.max(5, Math.min(o.rmax || 16, ((b - a) / (k - 1) - 1.4) / 2)); } if(r >= 12.6 || k <= 2) break; }
    const c = (a + b) / 2, st = Math.min((b - a) / (k - 1), 2 * r + 7), road = range(k, i => [c + (i - (k - 1) / 2) * st, r - HS]), ra = r - HS + up[0], rb = r - HS + up[1]; road[0][1] = ra; road[k - 1][1] = rb;
    return {D, S:[x0, yS], I:[x1, yI], road, r, C:[{x:road[0][0], y:ra, r:ra}, {x:road[k - 1][0], y:rb, r:rb}, {x:x1, y:yI, r:ri}, {x:x0, y:yS, r:RP}]}; };
  const G = lay(zero(D => { const g = lay(D); return ringOf(belt(g.C), n, 0).p - WANT; }, n * P / 2 - 56, n * P / 2 - 52)); G.B = belt(G.C);
  /* the pin that sits in the sprocket at angle g */
  const sg = G.B.seg[6], s0 = G.B.seg.filter(q => q.c)[3], mid = PI, sAt = a => { let w = a - s0.a0; while(w < 0) w += 2 * PI; while(w > 2 * PI) w -= 2 * PI; return s0.s + w * s0.c.r; }; void sg;
  G.n = n; G.ri = ri; G.first = mid; G.pinsAt = f => ringOf(G.B, n, sAt(mid + f * 2 * PI / Z)); return G;
}

/* ---------- parts of the chain ---------- */
const eyeHole = r => circle(0, 0, r, 14);
const CHEEK = (free, t) => { const o = uni(circle(0, 0, EYE, 32), circle(P, 0, EYE, 32), rect(0, -EYE, P, 2 * EYE), rect(3.4, -HS, P - 6.8, HS)), T = uni(o, rect(P / 2 - TAB / 2, -HS - t - CLEAT, TAB, t + CLEAT + 1)), r = (free ? FREE : M.TOOTHPICK_HOLE) / 2; return {outer:T, holes:[eyeHole(r), mv(eyeHole(r), P, 0)]}; };
/* looks of the shoe, engraved on its outer face (x along the chain, y across) */
const TREAD = {chevron:() => [-5.6, -2, 1.6].flatMap(x => [-1, 1].map(g => ({k:"line", pts:[[x, g * (SW - 1.6)], [x + 4, g * 2]], lw:.9})).map(m => Object.assign(m, {pts:m.pts.map(([a, b]) => [a, Math.abs(b) < 3 ? Math.sign(b) * 9.4 : b])}))),
  bars:() => [[-5.2, 1], [5.2, 1], [0, 0]].flatMap(([x, all]) => all ? [{k:"line", pts:[[x, -SW + 1.6], [x, SW - 1.6]], lw:1.1}] : [-1, 1].map(g => ({k:"line", pts:[[x, g * (SW - 1.6)], [x, g * 9.4]], lw:1.1}))), dots:() => [-4.2, 0, 4.2].flatMap(x => [-1, 1].map(g => ({k:"circle", x, y:g * 10.4, r:1, lw:.7}))), plain:() => []};
const SPROCKET = () => { const c = range(Z, i => e(i * 2 * PI / Z, RP)), ap = RP * Math.cos(PI / Z), w = P - 1.35, teeth = c.map((p, i) => { const q = c[(i + 1) % Z]; return cap(circle(p[0], p[1], w, 90), circle(q[0], q[1], w, 90), circle(0, 0, ap + HS - .7, 120)); }); return sub(uni(circle(0, 0, ap - .6, 90), ...teeth), ...c.map(p => circle(p[0], p[1], 1.35, 20))); };
/* a wheel face: windows between the spokes */
const windows = (look, r0, r1) => { if(r1 - r0 < 3.4 || look === "plain") return []; const m = (r0 + r1) / 2, h = (r1 - r0) / 2;
  if(look === "holes"){ const n = Math.max(5, Math.floor(2 * PI * m / (2 * h + 2.6))); return range(n, i => circle(...e(i * 2 * PI / n, m), Math.min(h, PI * m / n - 1.2), 22)); }
  const n = look === "star" ? 5 : 6, g = look === "star" ? 3.6 : 3; return range(n, i => { const a = (i + .5) * 2 * PI / n, H = r => PI / n - g / 2 / r; const k = look === "star" ? .55 : 1; return [...range(7, j => e(a - H(r0) * k + 2 * H(r0) * k * j / 6, r0)).reverse(), ...range(9, j => e(a - H(r1) + 2 * H(r1) * j / 8, r1))]; }); };

function kit(o){
  const SD = o.side, t = +o.ply || 3, look = o.disc || "spokes", nL = Math.max(22, Math.min(36, 2 * Math.round((+o.L || 250) / 16.600))), G = path({n:nL, rw:Math.max(2, Math.min(7, +o.rw || 5)), rmax:o.rmax});
  const parts = [], moves = {}, H = {A:[], B:[]}, KEEP = [], put = q => { parts.push(Object.assign({holes:[], t, pos:[0, 0, 0], mat:"wood"}, q)); return parts[parts.length - 1]; };
  /* depths: cheeks, wheel discs, plates */
  const zi = t / 2 + .5, zo = zi + t + .3, zw = zo + t + .7, zB = -zw - t - 1.2 - t, GAP = SD ? SD.gap : 12, zA = zB - GAP - t, zK = zA - .4 - t, zH = SD ? zK : zK - t - .3;   /* zH = the arm of the handle: it passes behind the ends of the wheel shafts */
  const cut = (w, n) => rect(-w / 2 + FW, -n * t / 2 + FP, w - 2 * FW, n * t - 2 * FP);
  const D = (name, key, c, r, z, w, n, q) => put(Object.assign({name, outer:mv(circle(0, 0, r, Math.max(28, Math.ceil(r * 2.4))), ...c), holes:[mv(cut(w, n), ...c)], pos:[0, 0, z], move:key, mat:"wood2", sharp:true}, q));
  /* a strip shaft with shoulders: W = [[z from, z to, width]…] */
  const strip = (name, key, c, n, W, q) => { const R = W.map(([a, b, w]) => [[a, w / 2], [b, w / 2]]).flat(), L = R.map(([z, x]) => [z, -x]).reverse(), Q = R.concat(L).filter((p, i, a) => { const m = a[(i + 1) % a.length]; return p[0] !== m[0] || p[1] !== m[1]; }); range(n, j => put(Object.assign({name:name + (n > 1 ? j + 1 : ""), outer:Q.map(([z, x]) => [x, -z]).reverse(), pos:[c[0], c[1] - n * t / 2 + j * t, 0], rot:HP, move:key, mat:"wood2", sharp:true}, q))); };
  const spin = (key, c, k) => { moves[key] = {origin:[c[0], c[1], 0], axis:"z", spin:PACE * k}; }, v1 = Z * P / (2 * PI);   /* chain mm per radian of the sprocket */

  /* ---- the sprocket with the handle ---- */
  const S = G.S, HUB = 10, STOP = 14.5; spin("crank", S, 1);
  strip("SPs", "crank", S, 2, [[zH, -zw - t, 10], [-zw - t, -t / 2, 8], [-t / 2, zw, 6], [zw, zw + 2 * t, 4]], {seq:35, stage:"spro"});
  D("SPha", "crank", S, HUB, zA, 10, 2, {seq:35.1, stage:"spro"}); D("SPhb", "crank", S, HUB, zB, 10, 2, {seq:35.1, stage:"spro"});
  const face = (r, w) => windows(look, w, r - 2.6).map(q => q);
  const pd = D("SPi", "crank", S, SIDE, -zw - t, 8, 2, {seq:35.3, stage:"spro", mat:"wheel"}); pd.holes.push(...[] || face(17, 8.500).map(q => mv(q, ...S)));
  put({name:"SP", outer:mv(rot(SPROCKET(), G.first), ...S), holes:[mv(cut(6, 2), ...S)].concat(windows("holes", 7, 12.6).map(q => mv(q, ...S))), pos:[0, 0, -t / 2], move:"crank", mat:"wheel", sharp:true, seq:35.4, stage:"spro", marks:[{k:"circle", x:S[0], y:S[1], r:SIDE, lw:.5}]});
  const cap = (nm, key, c, r0, z, w, n, sq, bolts) => { const q = D(nm, key, c, r0, z, w, n, {seq:sq, stage:"caps"}); q.marks = [{k:"circle", x:c[0], y:c[1], r:r0 - 1.2, lw:.5}].concat(range(bolts, i => { const b = add(c, e(i * 2 * PI / bolts, r0 - 2.6)); return {k:"circle", x:b[0], y:b[1], r:.55, fill:true}; })); return q; };   /* hub caps with bolts */
  cap("SPc", "crank", S, 7.5, zw + t, 4, 2, 54, 8);
  const pf = D("SPf", "crank", S, SIDE, zw, 4, 2, {seq:50, stage:"outer", mat:"wheel"}); pf.holes.push(...face(SIDE, 6.6).map(q => mv(q, ...S)));
  /* the handle behind: arm on the shaft, a stick through its end */
  const AL = 30, arm = uni(circle(0, 0, STOP, 40), circle(AL, 0, 8.500, 32), rect(0, -6.500, AL, 13)), ha = -PI / 2 - .5, hx = add(S, e(ha, AL));
  D("SPr", "crank", S, STOP, zK, 10, 2, {seq:35.9, stage:"spro"});
  if(!SD) { put({name:"Karm", outer:mv(rot(arm, ha), ...S), holes:[mv(cut(10, 2), ...S), rect(hx[0] - t / 2 + FP, hx[1] - 4 + FW, t - 2 * FP, 8 - 2 * FW)], pos:[0, 0, zH], move:"crank", mat:"wood2", sharp:true, seq:36, stage:"crank"});
  put({name:"Kh", outer:[[0, -4], [t, -4], [t, -7], [t + 21, -7], [t + 24, -4.500], [t + 24, 4.500], [t + 21, 7], [t, 7], [t, 4], [0, 4]].map(([a, b]) => [-(zH + t - a), b]).reverse().map(([a, b]) => [a, b]), pos:[hx[0] - t / 2, hx[1], 0], rot:VB, move:"crank", mat:"wood2", sharp:true, seq:36.1, stage:"crank"}); }
  [H.A, H.B].forEach(q => q.push(disc(S, HUB + FT))); KEEP.push([S, STOP]);

  /* ---- road wheels and carriers: shaft, two hubs, two stops, two discs ---- */
  const small = (n, c, r, sq, st, d) => { const key = "w" + n, w0 = d.w, hub = d.hub, stop = d.stop; spin(key, c, v1 / r);
    strip(n + "s", key, c, 1, [[zK, -zw - t, w0], [-zw - t, zw, w0 - 2], [zw, zw + (d.cap ? 2 : 1) * t, w0 - 3.4]], {seq:sq, stage:st}); D(n + "ha", key, c, hub, zA, w0, 1, {seq:sq + .1, stage:st}); D(n + "hb", key, c, hub, zB, w0, 1, {seq:sq + .1, stage:st});
    D(n + "r", key, c, stop, zK, w0, 1, {seq:sq + .2, stage:st}); const a = D(n + "i", key, c, r, -zw - t, w0, 1, {seq:sq + .3, stage:st, mat:"wheel"}), b = D(n + "f", key, c, r, zw, w0 - 3.4, 1, {seq:51, stage:"outer", mat:"wheel"});
    a.holes[0] = mv(cut(w0 - 2, 1), ...c); if(d.win){ a.holes.push(...(r > 13 ? windows("holes", 9.6, r - 2.300) : []).map(q => mv(q, ...c))); b.holes.push(...windows(look, d.cap ? 7.2 : 5, r - 2.300).map(q => mv(q, ...c))); }
    if(d.cap) cap(n + "c", key, c, 6.4, zw + t, w0 - 3.4, 1, 54, 6);
    [H.A, H.B].forEach(q => q.push(disc(c, hub + FT))); KEEP.push([c, stop]); };
  G.road.forEach((c, i) => small("R" + (i + 1), c, G.r, 30, "road", {w:8, hub:7, stop:10, win:true, cap:true}));
  /* no rollers above: the upper run lies on the big road wheels, as on a T-34 */

  /* ---- the idler on its eccentric ---- */
  const E = 2.5, R0 = 11.300, I = G.I, Q = [I[0], I[1] - E];   /* Q = the round hole of the plates; the shaft sits E above it: turning the knob moves it ±E forwards or back */
  strip("Is", null, I, 1, [[zK, -zw - t - .6, 8], [-zw - t - .6, zw + 2 * t + .4, 7]], {seq:34, stage:"idle", move:undefined});
  [["Iea", zA], ["Ieb", zB]].forEach(([n, z]) => put({name:n, outer:disc(Q, R0), holes:[mv(cut(8, 1), ...I)], pos:[0, 0, z], mat:"wood2", sharp:true, seq:34.1, stage:"idle"}));
  const RK = 14.600, nK = 12, knob = range(144, i => add(Q, e(2 * PI * i / 144, 18.600 + 1.100 * Math.cos(2 * PI * i / 144 * nK)))); put({name:"Ik", outer:knob, holes:[mv(cut(8, 1), ...I)].concat(range(nK, i => mv(eyeHole(M.TOOTHPICK_HOLE / 2), ...add(Q, e(2 * PI * i / nK, RK))))), pos:[0, 0, zK], mat:"wood2", sharp:true, seq:34.2, stage:"idle"});
  const fix = (n, z, r, w, sq) => put({name:n, outer:disc(I, r), holes:[mv(cut(w, 1), ...I)], pos:[0, 0, z], mat:"wood2", sharp:true, seq:sq, stage:"idle"});
  spin("idler", I, v1 / G.ri); const idl = (n, z, sq, st) => { fix(n + "h", z, 6.500, 7, sq); put({name:n, outer:disc(I, RI), holes:[disc(I, 6.500 + FT)].concat(windows(look, 9.200, RI - 2.300).map(q => mv(q, ...I))), pos:[0, 0, z], move:"idler", mat:"wheel", sharp:true, seq:sq + .05, stage:st || "idle"}); };
  idl("Ii", -zw - t, 34.4); fix("Im", -zw + .35, 0 + 8.600, 7, 34.6); fix("In", zw - t - .35, 8.600, 7, 34.7); idl("If", zw, 52, "outer"); fix("Ic", zw + t + .4, 9, 7, 53); parts[parts.length - 1].marks = [{k:"circle", x:I[0], y:I[1], r:7.600, lw:.5}].concat(range(8, i => { const b = add(I, e(i * PI / 4, 6)); return {k:"circle", x:b[0], y:b[1], r:.55, fill:true}; }));
  parts.filter(p => /^(Ifh|Ic)$/.test(p.name)).forEach(p => { p.stage = "outer"; });
  H.A.push(disc(Q, R0 + .1), mv(eyeHole(M.TOOTHPICK_HOLE / 2), ...add(Q, e(0, RK)))); H.B.push(disc(Q, R0 + .1)); KEEP.push([Q, 18.600]);

  /* ---- the plates, what holds them apart, the stand ---- */
  const yF = -HS - t - CLEAT - 11, hull = pts => { const s = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), half = q => { const h = []; q.forEach(p => { while(h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }); h.pop(); return h; }; return half(s).concat(half(s.reverse())); };
  const body = hull(KEEP.flatMap(([c, r]) => circle(c[0], c[1], Math.max(r + 1, 14), 48))), foot = [G.S[0] + 8, G.I[0] - 8], fw = 26, legs = [[foot[0], foot[0] + fw], [foot[1] - fw, foot[1]]];
  const own = SD && SD.plate(G, KEEP, hull, Q); if(own) own.hold.forEach(q => H.A.push(q));
  const shapeP = own ? own.shape : uni(body, ...legs.map(([a, b]) => [[a - 5, 26], [b + 5, 26], [b, yF], [a, yF]].reverse()), ...legs.map(([a, b]) => rect(a + 5, yF - t, b - a - 10, t + 1)));
  /* spacers: lying strips where no bearing is, tabs in closed slots of both plates */
  const apart = (q, x, y, w) => { const a = q.map(p => p[0]), b = q.map(p => p[1]); return Math.max(...a) < x - 3.5 || Math.min(...a) > x + w + 3.5 || Math.max(...b) < y - 3.5 || Math.min(...b) > y + t + 3.5; };
  const spots = [], free = (x, y, w) => (!own || own.hold.every(q => apart(q, x, y, w))) && [...H.A, ...H.B].every(q => q.every(p => p[0] < x - 3.200 || p[0] > x + w + 3.200 || p[1] < y - 3.200 || p[1] > y + t + 3.200)) && KEEP.every(([c, r]) => { const dx = Math.max(x - c[0], 0, c[0] - x - w), dy = Math.max(y - c[1], 0, c[1] - y - t); return hyp(dx, dy) > r - 1; }) && [[x - 3.500, y - 3.500], [x + w + 3.500, y - 3.500], [x - 3.500, y + t + 3.500], [x + w + 3.500, y + t + 3.500]].every(([a, b]) => inP(shapeP, a, b));
  const want = [[G.S[0] + 22, .5], [0, .5], [G.I[0] - 22, .5], [legs[0][0] + fw / 2, 0], [legs[1][0] + fw / 2, 0]]; (own ? own.want : want).forEach(([x, h]) => { let b = null; for(let dx = -34; dx <= 34; dx += 1.5) for(let y = yF + 5; y < G.S[1] + 20; y += 1.5){ const a = x + dx - 7; if(!free(a, y, 14) || spots.some(s => Math.abs(s[0] - a) < 20 && Math.abs(s[1] - y) < 9)) continue; const v = Math.abs(dx) + Math.abs(y - (h ? G.S[1] + 6 : 4)); if(!b || v < b[2]) b = [a, y, v]; } if(b) spots.push(b); });
  spots.forEach(([x, y], i) => { [H.A, H.B].forEach(q => q.push(rect(x + FP, y + FP, 14 - 2 * FP, t - 2 * FP))); const z0 = zA, z1 = zB + t; put({name:"X" + (i + 1), outer:[[x - 3, zA + t], [x, zA + t], [x, z0], [x + 14, z0], [x + 14, zA + t], [x + 17, zA + t], [x + 17, zB], [x + 14, zB], [x + 14, z1], [x, z1], [x, zB], [x - 3, zB]].map(([a, b]) => [a, -b]).reverse(), pos:[0, y, 0], rot:HP, sharp:true, seq:2, stage:"space"}); });
  const rivets = KEEP.slice(1, -1).map(([c, r]) => ({k:"circle", x:c[0], y:c[1], r:r + .800, lw:.4})).concat(rivetRow(body).filter(q => hyp(q.x - Q[0] - RK, q.y - Q[1]) > 5));   /* not on the hole of the lock */
  put({name:"A", outer:shapeP, holes:H.A, pos:[0, 0, zA], seq:1, stage:"plate", round:2, marks:rivets}); put({name:"B", outer:shapeP.map(p => p.slice()), holes:H.B.map(q => q.map(p => p.slice())), pos:[0, 0, zB], seq:3, stage:"plate", round:2, marks:rivets});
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
  return {parts, moves, extras:[], order:true, auto:"crank", cam:{k:1.15}, size:{w:bx[1] - bx[0], h:hi[1] - yF + t, d:z9 - z8}, say:SAY, chain:{links:LINKS, before:"outer", join:JOIN}, track:{G, KEEP, links:nL, road:G.road.length, pitch:range(6, i => G.pinsAt(i / 6).p)}};
}
/* rivets along the edge of the plate */
const rivetRow = Q => { const out = [], n = Q.length, c = Q.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); let run = 6; Q.forEach((a, i) => { const b = Q[(i + 1) % n], l = hyp(b[0] - a[0], b[1] - a[1]); for(let s = 12 - run; s < l; s += 12){ const x = a[0] + (b[0] - a[0]) * s / l, y = a[1] + (b[1] - a[1]) * s / l, d = hyp(c[0] - x, c[1] - y), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, g = (c[0] - x) * nx + (c[1] - y) * ny > 0 ? 1 : -1; void d; if(y > 24) out.push({k:"circle", x:x + g * nx * 3, y:y + g * ny * 3, r:.800, lw:.4}); } run = (run + l) % 12; }); return out; };
const tab0 = {}; const inP = (Q, x, y) => { let c = false; for(let i = 0, j = Q.length - 1; i < Q.length; j = i++){ const [a, b] = Q[i], [d, f] = Q[j]; if((b > y) !== (f > y) && x < (d - a) * (y - b) / (f - b) + a) c = !c; } return c; };
const N4 = (en, fi, ru, uk) => ({en, fi, ru, uk});
const SAY = {plate:N4("🧱 The side: two plates hold all the wheels.", "🧱 Kylki: kaksi levyä pitää kaikki pyörät.", "🧱 Борт: две стенки держат все колёса.", "🧱 Борт: дві стінки тримають усі колеса."), space:N4("🧩 Bridges between the plates.", "🧩 Sillat levyjen väliin.", "🧩 Мостики между стенками.", "🧩 Містки між стінками."),
  base:N4("🟫 The stand.", "🟫 Jalusta.", "🟫 Подставка.", "🟫 Підставка."), spro:N4("⚙️ The sprocket: this toothed wheel pulls the track.", "⚙️ Vetopyörä: tämä hammaspyörä vetää telaa.", "⚙️ Ведущая звёздочка: это колесо с зубьями тянет гусеницу.", "⚙️ Ведуча зірочка: це колесо із зубцями тягне гусеницю."),
  crank:N4("🔄 The handle.", "🔄 Kampi.", "🔄 Ручка.", "🔄 Ручка."), road:N4("🛞 Road wheels: the disc goes up to the step of the shaft.", "🛞 Telapyörät: kiekko akselin olakkeeseen asti.", "🛞 Опорные катки: диск надевай до ступеньки на оси.", "🛞 Опорні котки: диск надягай до сходинки на осі."),
  caps:N4("🔩 Hub caps.", "🔩 Napakannet.", "🔩 Колпаки на колёса.", "🔩 Ковпаки на колеса."),
  roll:N4("🛞 Small rollers: they carry the top of the track.", "🛞 Pienet rullat kannattavat telan yläosaa.", "🛞 Маленькие ролики: они держат гусеницу сверху.", "🛞 Маленькі ролики: вони тримають гусеницю зверху."),
  idle:N4("🛞 The tension wheel. Turn the knob behind and the track gets tighter; a toothpick through the knob holds it.", "🛞 Kiristyspyörä. Käännä takana olevaa nuppia, niin tela kiristyy; hammastikku lukitsee nupin.", "🛞 Натяжное колесо. Поверни круглую ручку сзади — гусеница натянется. Зубочистка сквозь ручку её держит.", "🛞 Натяжне колесо. Поверни круглу ручку ззаду — гусениця натягнеться. Зубочистка крізь ручку її тримає."),
  slim:N4("🔗 A narrow link: push two cheeks into the shoe.", "🔗 Kapea lenkki: paina kaksi poskea kenkään.", "🔗 Узкое звено: вставь две щёчки в башмак.", "🔗 Вузька ланка: встав дві щічки в башмак."), wide:N4("🔗 A wide link: its cheeks stand further apart.", "🔗 Leveä lenkki: sen posket ovat kauempana toisistaan.", "🔗 Широкое звено: щёчки стоят дальше друг от друга.", "🔗 Широка ланка: щічки стоять далі одна від одної."),
  outer:N4("🛞 The front discs close the wheels: now the track cannot slip off.", "🛞 Etukiekot sulkevat pyörät: tela ei enää putoa.", "🛞 Передние диски закрывают колёса: теперь гусеница не соскочит.", "🛞 Передні диски закривають колеса: тепер гусениця не зіскочить.")};
/* how the finished links become the track (kd-plan.js: model.chain) */
const JOIN = N4("🔗 Join the chain on the table: narrow, wide, narrow, wide. The cheeks of a narrow link go between the cheeks of a wide one. Push a toothpick through every joint and snap off the ends. Leave the last joint open. Lay the track round the wheels, shoes outwards, and close it there with the last toothpick.", "🔗 Yhdistä ketju pöydällä: kapea, leveä, kapea, leveä. Kapean lenkin posket menevät leveän poskien väliin. Työnnä hammastikku jokaisen nivelen läpi ja katkaise päät. Jätä viimeinen nivel auki. Kierrä tela pyörien ympäri, kengät ulospäin, ja sulje se siinä viimeisellä hammastikulla.", "🔗 Собери цепь на столе: узкое, широкое, узкое, широкое. Щёчки узкого звена входят между щёчками широкого. В каждое соединение вставь зубочистку насквозь, кончики отломи. Последнее соединение оставь открытым. Обведи гусеницу вокруг колёс башмаками наружу и замкни её последней зубочисткой.", "🔗 Збери ланцюг на столі: вузька, широка, вузька, широка. Щічки вузької ланки входять між щічками широкої. У кожне з’єднання встав зубочистку наскрізь, кінчики відламай. Останнє з’єднання залиш відкритим. Обведи гусеницю навколо коліс башмаками назовні й замкни її останньою зубочисткою.");
root.KDTrack = {euler, uni, sub, cap, path, onShoe, belt, ringOf, kit:o => { for(const k in tab0) delete tab0[k]; return kit(o); }, P, Z, RP, HS, SW, PACE, SAY}; root.STK = Object.assign(root.STK || {}, {track:root.KDTrack.kit});
STM.KINDS.track = {L:[220, 280, 260, 20], rw:["auto", "3", "4", "5"], tread:["chevron", "bars", "dots", "plain"], disc:["spokes", "star", "holes", "plain"], text:""};
STM.SIZEFIX = Object.assign(STM.SIZEFIX || {}, {track:[220, 280]}); STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {track:220});
STM.LIMFREE = Object.assign(STM.LIMFREE || {}, {track:["rw", "tread", "disc"]});
root.STUDIO_OPT = Object.assign(root.STUDIO_OPT || {}, {rw:"trw_", tread:"tkt_", disc:"tkd_"});
const TX = {k_track:["Tank track", "Telaketju", "Гусеница", "Гусениця"], k_track_d:["A real chain of links: turn the handle and it runs", "Oikea ketju lenkeistä: pyöritä kampea ja se kulkee", "Настоящая цепь из звеньев: крутишь ручку — она едет", "Справжній ланцюг із ланок: крутиш ручку — він їде"],
  o_track_L:["Length, mm", "Pituus, mm", "Длина, мм", "Довжина, мм"], o_rw:["Road wheels", "Telapyörät", "Опорные катки", "Опорні котки"], o_tread:["Pattern of the shoes", "Kenkien kuvio", "Узор на башмаках", "Візерунок на башмаках"], o_disc:["Wheels", "Pyörät", "Колёса", "Колеса"], o_track_text:["Name on the stand", "Nimi jalustaan", "Имя на подставке", "Ім’я на підставці"],
  tkt_chevron:["Chevrons", "Nuolet", "Ёлочка", "Ялинка"], tkt_bars:["Bars", "Raidat", "Полоски", "Смужки"], tkt_dots:["Dots", "Pisteet", "Точки", "Крапки"], tkt_plain:["Plain", "Sileä", "Гладкие", "Гладкі"], tkd_spokes:["Spokes", "Puolat", "Спицы", "Спиці"], tkd_star:["Star", "Tähti", "Звезда", "Зірка"], tkd_holes:["Holes", "Reiät", "Дырочки", "Дірочки"], tkd_plain:["Plain", "Umpinaiset", "Сплошные", "Суцільні"], trw_auto:["Auto", "Auto", "Сколько войдёт", "Скільки ввійде"], trw_3:["3", "3", "3", "3"], trw_4:["4", "4", "4", "4"], trw_5:["5", "5", "5", "5"]};
root.STUDIO_DICT = root.STUDIO_DICT || {}; ["en", "fi", "ru", "uk"].forEach((l, i) => { const D = root.STUDIO_DICT[l] = root.STUDIO_DICT[l] || {}; for(const k in TX) if(!/^(trw_|o_rw)/.test(k) || !D[k]) D[k] = TX[k][i]; });
})(typeof window !== "undefined" ? window : self);
