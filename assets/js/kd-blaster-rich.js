/* Karlo_design — the shooters WITH VOLUME (owner, Dec 23 2026: «без стенок, объёма нету… деталировку сделать чёткую, ясную, понятную… автомат должен быть похож один в один…
   магазин сниматься, вставляться, перезарядка делаться»). KDBlaster.RICH[type] = the detailed body of a toy; the wheel, the trigger and the way of the bands
   are the ones of kd-blaster.js, untouched. The simple body stays as «Детали: простая».
   How volume is made of flat 3 mm plates, without glue:
     wall   a strip across the gap between two sides, its tabs in closed slots (any angle);        key    a strip pressed through a whole pack of plates from the side
     pack   three plates on the middle plane (barrel, magazine): solid wood, no air                 ring   discs with a square hole pushed on the barrel: really round
     cap    a plate standing across the end of the piece, on the tongues of the plates behind it    pair   the same plate left and right, the outer ones smaller and smaller
   x to the muzzle, y up, z to the right hand; (0, 0) = the middle of the wheel. */
(function(root){
"use strict";
const STM = root.STM, KDB = root.KDBlaster; if(!STM || !KDB || !KDB.lib) return;
const Lb = KDB.lib, {RT, HUB, STOP, TOP, HP, VB, FP, FW, FT, M, range, add, pol, dist, rot, bb, uni, sub, disc, hull, blob, chain, soft, isIn, rim, polyD, kit, cycOf, mechParts, free, cut, line, ringM, inkOf, edgeLine, windowsOf, horn} = Lb, {rect} = STM.geo, PI = Math.PI, PV = KDB.PV, PICK = M.TOOTHPICK_HOLE / 2;
const poly = (...p) => p, mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const inter = (a, b) => { const r = root.polygonClipping.intersection([[...a, a[0]]], [[...b, b[0]]]); return r.length ? r.sort((p, q) => Math.abs(M.area(q[0])) - Math.abs(M.area(p[0])))[0][0].slice(0, -1) : a; };
const box = (x0, y0, x1, y1) => rect(x0, y0, x1 - x0, y1 - y0);
/* the outline d mm smaller all round */
const less = (P, d) => { const q = STM.mech.inset(P, d); return q && q.length > 2 ? clean(q) : P; };
/* tiny barbs that an inset leaves behind (a point that turns back within half a millimetre) */
const clean = P => { let Q = P.slice(); for(let go = true; go && Q.length > 4;){ go = false; for(let i = 0; i < Q.length; i++){ const n = Q.length, a = Q[(i + n - 1) % n], b = Q[i], c = Q[(i + 1) % n], u = dist(a, b), v = dist(b, c); if(Math.min(u, v) < .6 && (u < .01 || v < .01 || ((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) / (u * v) > .7)){ Q.splice(i, 1); go = true; break; } } } return Q; };

/* room for a hub near the front end of a plate: an open mouth that is part of the outline, never a hole over the edge */
const mouth = (P, c, r) => soft(sub(P, uni(disc(c, r), box(c[0], c[1] - r, c[0] + 60, c[1] + r)).outer).outer, 1);

function body(o, t){
  const K = kit(o, t), W = K.zB + t, B = Object.assign(K, {W, zc:t + 1, bad:[], locks:new Map(), N:{}});
  B.name = p => p + (B.N[p] = (B.N[p] || 0) + 1);
  const bodies = [];
  const flat = [];   /* the plates that lie along the toy: {p, z} */
  B.flat = flat;
  B.plate = (name, s, z, q) => { q = q || {}; const p = B.put(Object.assign({name, outer:(s.outer || s).map(v => v.slice()), holes:(s.holes || []).map(h => h.map(v => v.slice())), pos:[0, 0, z], marks:[], round:1}, q)); flat.push({p, z, g:q.g || q.move || ""}); return p; };
  /* left (q.L) and right; z = the place of the right plate counted from the middle: lay −1 inside the sides, 0 the sides, 1, 2 … outside */
  B.zOf = (lay, s) => lay < 0 ? (s ? W - 2 * t : t) : (s ? W - t + lay * t : -lay * t);
  B.pair = (n, s, lay, q) => [0, 1].map(k => B.plate(n + (k ? "R" : "L"), typeof s === "function" ? s(k) : s, B.zOf(lay, k), Object.assign({}, q, {seq:k && q.seqR !== undefined ? q.seqR : q.seq})));
  /* three plates on the middle plane */
  B.pack = (n, s, q) => range(3, i => B.plate(n + (i + 1), typeof s === "function" ? s(i) : s, B.zc + i * t, q));
  const lock = (p, n) => B.locks.set(p, (B.locks.get(p) || 0) + n);
  const turned = (c, a, u0, u1, v0, v1) => rot([[c[0] + u0, c[1] + v0], [c[0] + u1, c[1] + v0], [c[0] + u1, c[1] + v1], [c[0] + u0, c[1] + v1]], a, c);
  const fits = (p, r, g) => r.every(v => isIn(p.outer, v)) && polyD(r, p.outer) >= g && p.holes.every(h => !isIn(h, r[0]) && !isIn(r, h[0]) && polyD(r, h) >= g), away = (p, r) => !r.some(v => isIn(p.outer, v)) && !p.outer.some(v => isIn(r, v)) && polyD(r, p.outer) > .15;
  const punch = (p, c, a, w) => p.holes.push(turned(c, a, -w / 2 + FP, w / 2 - FP, -t / 2 + FP, t / 2 - FP));
  /* a wall across the gap: c = its middle, a = its direction, len. from = the layer it stands on (0 = the sides, −1 = the inner pair), only = no further out than that layer.
     thr = the shape of the wall between the plates may leave a hole for something (cutouts in its own mm: along, across). Several places may be given: the first good one is taken */
  B.wall = (what, list, q) => { q = q || {}; const from = q.from || 0, m = Math.max(1.65, (q.m === undefined ? 2.4 : q.m) - Math.max(0, t - 3) * 1.4);
    for(const [x, y, len, deg] of list){ const c = [x, y], a = (deg || 0) * PI / 180, two = len > 40, w = q.tab || Math.min(12, Math.max(5, len * .5)), cs = two ? [-len / 2 + 5 + w / 2, len / 2 - 5 - w / 2] : [q.off || 0];
      const at = k => add(c, pol(k, a)), r = k => turned(at(k), a, -w / 2, w / 2, -t / 2, t / 2), bodyR = turned(c, a, -len / 2, len / 2, -t / 2, t / 2); let ok = true, why = ""; const hit = [[], []], ext = [0, 0];
      for(const s of [0, 1]) for(let lay = from; lay < 5 && ok; lay++){ if(q.only !== undefined && lay > q.only) break; const z = B.zOf(lay, s), here = flat.filter(f => Math.abs(f.z - z) < .01 && !f.p.move), on = here.filter(f => cs.every(k => fits(f.p, r(k), m)));
          if(on.length){ hit[s].push(on[0].p); ext[s] = lay - from + 1; } else { if(lay === from || here.some(f => cs.some(k => !away(f.p, r(k))))){ ok = false; why = "lay " + lay + " " + here.map(f => f.p.name + ":" + cs.map(k => polyD(r(k), f.p.outer).toFixed(1) + "/" + Math.min(...f.p.holes.map(h => polyD(r(k), h)), 99).toFixed(1))); } break; } }
      if(q.need !== undefined && Math.min(ext[0], ext[1]) < q.need - from + 1) ok = false;
      if(flat.some(f => { const zi = f.z + t / 2; return !f.p.move && zi > B.zOf(from, 0) + t && zi < B.zOf(from, 1) && !q.over && !away(f.p, bodyR); })) ok = false;
      if(B.keep.some(h => bodyR.some(v => isIn(h, v)) || h.some(v => isIn(bodyR, v)))){ ok = false; why = why || "keep"; }
      { const g = turned(c, a, -len / 2 - .3, len / 2 + .3, -t / 2 - .3, t / 2 + .3); if(bodies.some(b => !away({outer:b}, g))){ ok = false; why = why || "wall"; } }
      if(!ok){ if(root.BLASTLOG) root.BLASTLOG.push(what + " " + (why || "need/body")); continue; }
      const z0 = B.zOf(from, 0) + t, z1 = B.zOf(from, 1), a1 = z0 - ext[0] * t, b1 = z1 + ext[1] * t, U = [[z0, -len / 2], [z1, -len / 2]]; cs.forEach(k => U.push([z1, k - w / 2], [b1, k - w / 2], [b1, k + w / 2], [z1, k + w / 2])); U.push([z1, len / 2], [z0, len / 2]); cs.slice().reverse().forEach(k => U.push([z0, k + w / 2], [a1, k + w / 2], [a1, k - w / 2], [z0, k - w / 2]));
      const n = [-Math.sin(a), Math.cos(a)]; const p = B.put({name:B.name("S"), outer:U.map(([z, s]) => [s, -z]), pos:[c[0] - n[0] * t / 2, c[1] - n[1] * t / 2, 0], rot:[-PI / 2, 0, a], rotOrder:"ZYX", mat:"wood2", sharp:true, seq:q.seq || 5, stage:q.stage || "space", what});
      hit.flat().forEach(f => cs.forEach(k => { punch(f, at(k), a, w); lock(f, w >= 9 ? 2 : 1); })); bodies.push(bodyR); return p; }
    B.bad.push(what); return null; };
  /* a key: a strip pressed from the side through every plate between z0 and z1 */
  B.key = (what, list, z0, z1, q) => { q = q || {}; const g = q.g || ""; for(const [x, y, w, deg] of list){ const c = [x, y], a = (deg || 0) * PI / 180, r = turned(c, a, -w / 2, w / 2, -t / 2, t / 2), in_ = flat.filter(f => f.g === g && f.z > z0 - .1 && f.z + t < z1 + .1), on = in_.filter(f => fits(f.p, r, q.m === undefined ? 2.2 : Math.max(1.65, q.m))); if(!on.length || in_.some(f => !on.includes(f) && !away(f.p, r))) continue;
      const n = [-Math.sin(a), Math.cos(a)], h = q.head || 0, U = h ? [[-w / 2, -z0], [w / 2, -z0], [w / 2, -z1], [w / 2 + h, -z1], [w / 2 + h, -z1 - t], [-w / 2 - h, -z1 - t], [-w / 2 - h, -z1], [-w / 2, -z1]].reverse() : [[-w / 2, -z1], [w / 2, -z1], [w / 2, -z0], [-w / 2, -z0]];
      const p = B.put({name:B.name("K"), outer:U, pos:[c[0] - n[0] * t / 2, c[1] - n[1] * t / 2, 0], rot:[-PI / 2, 0, a], rotOrder:"ZYX", mat:"wood2", sharp:true, seq:q.seq || 6, stage:q.stage || "keys", move:q.move, what}); on.forEach(f => { punch(f.p, c, a, w); lock(f.p, w > 6.9 ? 2 : 1); }); return p; }
    B.bad.push(what); return null; };
  /* a round toothpick hole through the plates between z0 and z1 */
  B.pin = (what, list, z0, z1, g, mm) => { for(const c of list){ const h = disc(c, PICK).filter((v, i) => i % 2 === 0), in_ = flat.filter(f => f.g === (g || "") && f.z > z0 - .1 && f.z + t < z1 + .1), on = in_.filter(f => fits(f.p, h, mm || 2)); if(on.length < 2 || in_.some(f => !on.includes(f) && !away(f.p, h))) continue; on.forEach(f => { f.p.holes.push(h.map(v => v.slice())); lock(f.p, 1); }); return true; } B.bad.push(what); return false; };
  /* a plate standing across, x … x + t; outline and holes in (z, y) */
  B.across = (name, x, out, holes, q) => B.put(Object.assign({name, outer:out.map(([z, y]) => [-z, y]).reverse(), holes:(holes || []).map(h => h.map(([z, y]) => [-z, y])), pos:[x, 0, 0], rot:VB, mat:"wood2"}, q));
  /* every plate that is not one of the two sides must be held at two places */
  B.check = () => { flat.forEach(f => { if(!f.p.free && (B.locks.get(f.p) || 0) < 2) B.bad.push("hold " + f.p.name); }); return B.bad; };
  /* a hub in a round hole for a small lever on the right side: strip shaft, hub in the side, stop inside, washer outside */
  B.lever = (key, c, seq) => { const zi = B.zOf(0, 1) - t - .2, zo = W + .3, end = zo + 2 * t + .4, ho = rect(c[0] - 2.5 + FW, c[1] - t / 2 + FP, 5 - 2 * FW, t - 2 * FP), D = (n, r, z, sq) => B.put({name:n, outer:disc(c, r), holes:[ho.map(v => v.slice())], pos:[0, 0, z], move:key, mat:"wood2", sharp:true, seq:sq, stage:"selector"});
    B.put({name:"Vs", outer:rect(c[0] - 2.5, -end, 5, end - zi), pos:[0, c[1] - t / 2, 0], rot:HP, move:key, mat:"wood2", sharp:true, seq, stage:"selector"}); D("Vi", 7, zi, seq); D("Vh", 4.9, W - t, seq); D("Vo", 7.4, zo, 44.2); return {hole:disc(c, 4.9 + FT), ho, z:zo + t + .3}; };
  return B; }

/* the end of every rich toy: engraving stays on whole wood, the mechanism goes in, the list of faults */
function done(B, o, d){
  const {m, star, trig, c} = d.cy; mechParts(B, m, star, trig, c.wh ? c : {tr:[0, 0], wh:[0, 0]});
  B.flat.forEach(f => { if((f.p.marks || []).length) f.p.marks = free(f.p, f.p.marks); });   /* no line over a slot */
  B.check(); if(c.bad) B.bad.push("mech " + c.bad);
  const all = B.P.filter(p => !p.rot).map(p => bb(p.outer)), w = Math.max(...all.map(b => b[2])) - Math.min(...all.map(b => b[0])), h = Math.max(...all.map(b => b[3])) - Math.min(...all.map(b => b[1]));
  /* the wheel's table must stand first in the list (KDFit.phases) */
  const mv = B.moves, moves = {wheel:mv.wheel, trigger:mv.trigger}; Object.keys(mv).forEach(k => { if(!moves[k]) moves[k] = mv[k]; });
  B.P.forEach(p => { delete p.g; delete p.what; delete p.free; if(p.move === "mag") p.unit = "mag"; else if(p.seq >= 49.5 && p.seq < 54) p.unit = "barrel"; });
  return {parts:B.P, moves, extras:[], size:{w, h, d:Math.max(...B.flat.map(f => f.z + B.t)) - Math.min(...B.flat.map(f => f.z))}, say:Object.assign({}, Lb.SAY, SAY2), order:true, run:["rings", "ringsS", "ringsR", "tip", "drum", "scope", "scopeS", "scopeR", "mag", "bolt", "slide", "barrel2", "stock", "pads", "sight", "front", "catch"], auto:"wheel", units:{mag:{path:"mag"}, barrel:{}}, blaster:{bad:B.bad, band:Math.round(d.L / 2.75), shots:m.N, L:d.L, rich:true}}; }
/* a move along a path: pts = [[x, y, angle°], …] from home; the 3D view runs it when tapped (one half of the table there, the other half unused) */
const path = (pts, n) => { n = n || 24; const L = [0]; pts.slice(1).forEach((p, i) => L.push(L[i] + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) + Math.abs((p[2] || 0) - (pts[i][2] || 0)) * .6)); const at = s => { let i = 0; while(i < L.length - 2 && L[i + 1] < s) i++; const k = Math.min(1, (s - L[i]) / (L[i + 1] - L[i] || 1)), a = pts[i], b = pts[i + 1]; return [0, 1, 2].map(j => (a[j] || 0) + ((b[j] || 0) - (a[j] || 0)) * k); }, Q = range(n + 1, i => at(L[L.length - 1] * i / n)), full = Q.concat(Q.slice(0, -1).reverse());
  return {tab:{x:full.map(v => v[0]), y:full.map(v => v[1]), a:full.map(v => v[2] * PI / 180)}, open:PI}; };

/* the two spacers that stop the trigger: the left one at rest, the right one when it is pulled (the same places as in the simple toys) */
function stops(B, trig, m){ const t = B.t, low = (k, x0, x1) => { const Q = rot(trig, -m.press * k, PV); let y = 1e9; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], n = Math.max(1, Math.ceil(dist(a, b) / .2)); range(n, j => { const x = a[0] + (b[0] - a[0]) * j / n, v = a[1] + (b[1] - a[1]) * j / n; if(x > x0 && x < x1 && v > PV[1] - 14) y = Math.min(y, v); }); }); return y; };
  const stop = (sg, k) => [[21, 18], [19.6, 15], [20.5, 16], [19, 14]].map(([x, l]) => { const c = PV[0] + sg * x; return [c, low(k, c - l / 2, c + l / 2) - .25 - t / 2, l]; }).filter(q => isFinite(q[1]) && q[1] < 0 && q[1] > -60);
  const keep = B.keep; B.keep = [keep[0]]; B.wall("rest", stop(-1, 0), {off:-1, stage:"stoppers", seq:4, only:0, m:2.2}); B.wall("pull", stop(1, 1), {off:1, stage:"stoppers", seq:4, only:0, m:2.2}); B.keep = keep; }

/* ---- the magazine: five plates, solid wood; its nose hooks over the front wall of the receiver, it swings back and clicks behind the springy catch ----
   x0 … x1 = its neck, yT = how high it goes in, low = where the outer plates begin (they stop it), HK = the wall it hangs on. kind: on (as drawn), curved, box, drum */
function magazine(B, d){
  const t = B.t, zc = B.zc, {x0, x1, yT, HK, low} = d, kind = d.kind === "on" || !d.kind ? d.own || "curved" : d.kind, drum = kind === "drum", R = kind === "box" || drum ? 9000 : d.bend || 150, S = drum ? 20 : d.len || 75, hw = (x1 - x0) / 2, c0 = [x1 + R - hw, -40], pos = (u, s) => add(c0, pol(R - u, PI + s / R)), row = (u, a, b, n) => range(n + 1, i => pos(u, a + (b - a) * i / n));
  const dr = d.dr || 26, kr = dr / 26, DC = [(x0 + x1) / 2 + (d.dx === undefined ? 9 : d.dx), -40 - dr], tail = drum ? [disc(DC, dr)] : [row(-hw, 0, S, 14).concat(row(hw, 0, S, 14).reverse())], nose = blob([x1 - 3, yT - 1.7, 1.4], [HK[0] + 3.6, yT - 2, 1.3], [HK[0] + 3.4, yT - 2.6, 1.1], [x1 - 3, yT - 2.6, 1.3]);
  const neck = uni(box(x0, -41, x1, yT), ...(drum ? [box(x0, -52, x1, -40)] : []), ...tail, nose).outer, notch = [[x0 - 1, -28.6], [x0 + 2.9, -28.6], [x0 + 2.9, -31], [x0 + .2, -39], [x0 - 1, -39]], core = sub(neck, notch).outer;
  const shell = uni([[x0, low], [x1 - 6, low], [x1, low - 5], [x1, -41], [x0, -41]], ...(drum ? [box(x0, -52, x1, -40)] : []), ...tail).outer, q = {stage:"mag", move:"mag"};
  B.pack("M", core, Object.assign({seq:60, mat:"wood2", round:.8}, q)); const sa = [0, 1].map(s => B.plate("Ma" + (s + 1), {outer:shell, holes:[]}, s ? zc + 3 * t : zc - t, Object.assign({seq:s ? 60.2 : 59.9, mat:"wood"}, q)));
  const dg = s => s / R * 180 / PI, zz = [zc - t, zc + 4 * t], xm = (x0 + x1) / 2, key = (n, list) => B.key(n, list, ...zz, {g:"mag", move:"mag", seq:61, stage:"magkeys"});
  key("mag key 1", [[xm, -29.5, 11], [xm, -31, 11], [xm - 2, -31, 9]]);
  if(drum){ key("mag key 2", [[...DC, 14]]); key("mag key 3", [[DC[0], DC[1] - 20.4 * kr, 10], [DC[0], DC[1] - 20 * kr, 9], [DC[0], DC[1] - 18.6 * kr, 9], [DC[0], DC[1] - 18.6 * kr, 7.4]]); }
  else { key("mag key 2", [[...pos(hw - 5.4, S * .4), 14, 90 + dg(S * .4)], [...pos(hw - 5.4, S * .4), 12, 90 + dg(S * .4)]]); key("mag key 3", [[...pos(0, S - 5.4), 14, dg(S)], [...pos(0, S - 6.6), 13, dg(S)]]); }
  /* the ribs of the outer plates: windows, the dark plate shows through */
  const ribs = drum ? range(8, i => { const a = PI / 8 + i * PI / 4, p = (r, da) => add(DC, pol(r * kr, a + da)); return [p(11, -.2), p(11, .2), p(21, .26), p(21, .1), p(21, -.1), p(21, -.26)]; }) : range(Math.floor((S - 10) / 11), i => { const s = 2.25 + i * 11.25; return [pos(-hw + 4.6, s), pos(hw - 10, s), pos(hw - 10, s + 5.4), pos(-hw + 4.6, s + 5.4)]; });
  sa.forEach(p => { p.holes.push(...ribs.filter(r => polyD(r, p.outer) > 3 && p.holes.every(h => polyD(r, h) > 2.4 && !isIn(h, r[0]) && !isIn(r, h[0]))).map(r => r.map(v => v.slice()))); p.marks = drum ? [ringM(...DC, dr - 2.4)] : [{k:"line", lw:.6, pts:row(hw - 2.6, 3, S - 4, 14)}]; });
  B.moves.mag = Object.assign({origin:[...HK, 0], axis:"z"}, path([[0, 0, 0], [-.2, -.2, 12], [-.8, -.8, 26], [-5, -5, 32], [-3, -16, 36], [6, -44, 32], [12, -74, 24]], 40)); }
/* the catch of the magazine: two springy fingers from the floor of the guard (bent 1.8 mm on 46 mm: ε = 0.4 %) */
function catcher(B, mag){ const t = B.t, f = uni(blob([-10.4, -79.7, 1.6], [-10.4, -74.7, 1.6], [29, -79.7, 1.6], [29, -74.7, 1.6]), [[27.4, -79], [30.8, -79], [30.6, -40], [31, -36], [35.7, -30.4], [35.7, -28.9], [28, -28.9], [27.6, -40]]).outer, z = t + B.GAP / 2; [z - t, z].forEach((v, i) => B.plate("C" + (i + 1), soft(f, 2.4), v, {stage:"catch", seq:3 + i * .1, mat:"wood", round:.4, move:mag ? "catch" : undefined, g:"catch"}));
  const w = B.wall("guard floor", [[7, -77.2, 32]], {only:0, over:true, m:2, stage:"catch", seq:3, off:-9, tab:10}); if(w){ const h = rect(-9 + FP, -77.2 - t / 2 + FP, 32 - 2 * FP, t - 2 * FP); B.flat.filter(f => /^C\d/.test(f.p.name)).forEach(f => { f.p.holes.push(h.map(v => v.slice())); f.p.free = true; }); }
  if(mag) B.moves.catch = {origin:[29, -73, 0], axis:"z", follow:"mag", hold:w ? [w.name] : [], tab:{a:range(81, i => { const k = Math.min(i, 80 - i) / 40; return k > .005 && k < .5 ? .062 * Math.min(1, k * 20, (.5 - k) * 12) : 0; }), x:range(81, () => 0), y:range(81, () => 0)}, open:PI}; }

/* the bolt: a small sledge between the rail and the cover, its handle comes out through the slot of the right side */
function carrier(B){ const t = B.t, W = B.W;
  /* the handle is nowhere wider than its slot in Bb: Bb is slid over it */
  { const y0 = -6.9 + t / 2 + .35, y1 = 7 - t / 2 - .35, za = t + .4, zb = W - 2 * t - .4, xa = 50, xb = 77.6 - t / 2 - .4, s = {outer:box(xa, y0, xb, y1)}, yh = .4, q = {move:"bolt", stage:"bolt", seq:7, mat:"wood2", round:.8, free:true}; const L1 = B.plate("Ba", s, za, q), R1 = B.plate("Bb", s, zb, Object.assign({}, q, {seq:7.2})), slot = (p, x, w) => p.holes.push(rect(x + FP, yh - t / 2 + FP, w - 2 * FP, t - 2 * FP));
    slot(L1, xa + 3, 6); slot(L1, xb - 9, 6); slot(R1, xa + 3, 7); slot(R1, xb - 9, 6); const hx = xa + 3, i0 = za + t, i1 = zb, o1 = W + 9.4;
    B.put({name:"Bh", outer:[[xa + 1, -i0], [hx, -i0], [hx, -za], [hx + 6, -za], [hx + 6, -i0], [xb - 9, -i0], [xb - 9, -za], [xb - 3, -za], [xb - 3, -i0], [xb - 1, -i0], [xb - 1, -i1], [xb - 3, -i1], [xb - 3, -i1 - t], [xb - 9, -i1 - t], [xb - 9, -i1], [hx + 7, -i1], [hx + 7, -o1 + .4], [hx + 5.2, -o1 - 1.4], [hx + 1.6, -o1 - 1.4], [hx, -o1 + .4], [hx, -i1], [xa + 1, -i1]].reverse(), pos:[0, yh - t / 2, 0], rot:HP, move:"bolt", stage:"bolt", seq:7.1, mat:"wood", sharp:true});
    R1.marks = free(R1, [line([xa + 14, y0 + 1.6], [xa + 14, y1 - 1.6]), line([xa + 16.4, y0 + 1.6], [xa + 16.4, y1 - 1.6])]); B.moves.bolt = Object.assign({origin:[0, 0, 0], axis:"z", pulse:true, needs:"sel"}, path([[0, 0, 0], [-25.4, 0, 0]], 12)); } }
/* the lever on the right: up = the slot of the handle is shut */
function selector(B, SEL, sel){
  { const s = uni(disc(SEL, 7.4), blob([-38, -5, 4], [-8, -10.4, 2.7]), blob([-10, -10.2, 2.6], [36, -15.2, 2.3]), blob([26, -14.2, 3.2], [43, -16, 3.4])).outer; const p = B.plate("Vl", {outer:soft(s, 2), holes:[sel.ho]}, sel.z, {move:"sel", stage:"selector", seq:44.5, mat:"wood2", free:true}); p.marks = free(p, [ringM(...SEL, 5.4), line([33, -12.6], [33, -17.6]), line([36, -12.8], [36, -17.8]), line([39, -13], [39, -18])]); B.moves.sel = {origin:[...SEL, 0], axis:"z", open:.2}; } }

/* ============================================================ the assault rifle ============================================================
   Proportions of the classic one with the curved magazine: whole length 880 mm → 1 : 2.4, from the trigger to the front sight 455 mm → L. The horn that holds
   the bands is the front sight. Higher than the real one: the receiver (the wheel and the trigger's shaft must find room), longer: the pistol grip (a hand). */
const RICH = KDB.RICH, RICHF = KDB.RICHF;
RICHF.assault = ["type", "L", "n", "ink", "lace", "text", "stock", "mag"];
RICH.assault = o => {
  const t = +o.ply || 3, L = Math.max(165, Math.min(200, (+o.L || 165) + 15)), SH = Math.max(0, 185 - L), cy = cycOf(+o.n || 8), {m, trig} = cy, B = body(o, t), W = B.W, zc = B.zc, XH = L - 54 + SH * .3, stock = o.stock !== "none", mag = o.mag !== "none", ink = o.ink || "grid", inked = (P, d) => inkOf(ink, less(P, d || 1.2));
  B.keep.push(disc([0, 0], RT + 3.5), ...[0, .5, 1].map(k => rot(trig, -m.press * k, PV)));
  /* ---- the two sides: receiver, handguard, housing of the trigger, grip, guard ---- */
  const G = [[-30, -34, 12.5], [-40, -62, 12], [-49, -89, 12.6]], grip = chain(G), clipX = (P, x0, x1) => inter(P, box(x0, -200, x1, 200));
  const guardO = blob([-16, -40, 8], [19, -40, 8], [-12, -73.5, 8], [20, -74, 8]), guardI = blob([-15.5, -49, 4.5], [15.5, -46.5, 4.5], [-11, -67.4, 5.4], [15, -67.2, 5.4]);
  const side = uni(blob([-50, 2.6, 9], [-20, 7.5, 4], [-58, -19, 3], [-20, -19, 3]), blob([-30, 8.5, 3], [68, 8.5, 3], [70.4, -20, 3], [-30, -20, 3]), clipX(blob([60, 9.4, 2.2], [L, 9, 2.6], [L, -14, 4], [60, -14, 4]), 58, XH), blob([-28, -24, 7], [17, -24, 7], [17.5, -37, 6], [-20, -38, 6]), disc(PV, STOP + 2.6), ...grip, guardO);
  const outer = soft(side.outer, 4), hub = [disc([0, 0], HUB + FT), disc(PV, HUB + FT)], SEL = [-38, -5];
  const port = uni(box(27, -1.6, 62, 2.4), blob([50, -1.5, 1.6], [50, 2.4, 1.6], [62, -1.5, 1.6], [62, 2.4, 1.6])).outer, sel = B.lever("sel", SEL, 12), P = B.pair("P", k => ({outer, holes:[guardI, ...hub, ...(k ? [port, sel.hole] : [])]}), 0, {stage:"side", seq:1, free:true}); P[1].seq = 42; P[1].stage = "side2";
  /* ---- the stock: an inner pair that goes deep into the receiver, a shell flush with the receiver, a smaller one outside ---- */
  const stO = soft(uni(blob([-55, 5.4, 5], [-55, -17, 3], [-34, 8, 3], [-34, -17, 3]), poly([-50, 8.4], [-60, 7.6], [-147, -5], [-147, -56], [-92, -24], [-60, -20], [-50, -20])).outer, 14), stIn = stock ? stO : clipX(stO, -58, 0);
  const tang = B.pair("St", k => ({outer:k ? mouth(stIn, SEL, 7.4) : stIn}), -1, {stage:"stock", seq:2, mat:"wood"}); tang[1].seq = 41;
  if(stock){ const s0 = clipX(stO, -147, -61.6), s1 = soft(blob([-68, 1.2, 2], [-68, -15.2, 2], [-90, -18.6, 3], [-141.6, -8.6, 2], [-141.6, -48, 2]), 3); B.pair("Sa", s0, 0, {stage:"stock", seq:1.1, seqR:42.1}); const q = B.pair("Sb", s1, 1, {stage:"stock", seq:1, seqR:42.2, mat:"wood2"}); q.forEach(p => { p.marks = free(p, edgeLine(p.outer, 2.4)); }); }
  /* ---- the grip: two shells on each side, every one smaller ---- */
  const g1 = soft(uni(...chain(G.map(([x, y, r], i) => [x + (i ? 0 : -3.4), y + (i ? 0 : -9), r - 2.2]))).outer, 3), g2 = soft(uni(...chain([[-35.6, -49, 7.8], [-41, -63, 7.8], [-48.6, -87.6, 8.2]])).outer, 3);
  B.pair("Ga", g1, 1, {stage:"pads", seq:.8, seqR:42.3, mat:"wood"}); B.pair("Gb", g2, 2, {stage:"pads", seq:.7, seqR:42.4, mat:"wood2"}).forEach(p => { p.marks = free(p, inked(p.outer)); });
  /* ---- the lower handguard: two layers with a swell for the hand ---- */
  const h1 = clipX(blob([86.4, -5.6, 3.4], [L, -5.6, 3.4], [L, -13.4, 4], [87, -13.4, 4]), 70, XH), h2 = soft(blob([88.4, -7.6, 2.6], [XH - 5.4, -7.6, 2.6], [XH - 7, -12, 4.6], [90.4, -12, 4.6]), 2);
  const tong = (P, y0, y1) => uni(P, box(XH - 4, y0, XH + t, y1)).outer;
  B.pair("Ha", tong(h1, -14.6, -5.2), 1, {stage:"hand", seq:.8, seqR:42.3, mat:"wood"}); B.pair("Hb", h2, 2, {stage:"hand", seq:.7, seqR:42.4, mat:"wood2"}).forEach(p => { p.marks = free(p, edgeLine(p.outer, 2)); });
  /* ---- the block of the rear sight with its leaf, riveted to the front of the receiver ---- */
  B.pair("Sg", soft(uni(poly([56, 2.6], [82, 2.6], [82, 11.4], [60, 11.4], [56, 8.4]), poly([73, 4], [82, 4], [82, -9], [73, -9])).outer, 2), 1, {stage:"sight", seq:.8, seqR:42.3, mat:"wood"}).forEach(p => { p.marks = free(p, [ringM(77.5, -5.4, 1.4), ringM(77.5, -.6, 1.4)]); }); B.pair("Sl", poly([58.6, 3.2], [80.8, 3.2], [80.8, 11.5], [61.4, 10.7]), 2, {stage:"sight", seq:.7, seqR:42.4, mat:"wood2", round:.8}).forEach(p => { p.marks = free(p, range(5, i => line([64 + i * 3.4, 8.2 + i * .28], [64 + i * 3.4, 10.4 + i * .28]))); });
  /* ---- walls: everything between the two sides is closed ---- */
  const X2 = XH - 5; stops(B, trig, m);
  B.wall("cover", [[41.5, 7, 28]], {only:0, m:2.2}); B.wall("sight", [[69.6, 7, 20]], {need:2, m:2.1, tab:11}); B.wall("rail", [[50, -6.9, 46]], {only:0, m:2.2}); B.wall("trunnion", [[77.6, -4.8, 17.6, 90]], {only:0, tab:8});
  B.wall("hand1", [[(80 + X2) / 2 + 2.6, -12.4, X2 - 85, 0], [(80 + X2) / 2 + 2.6, -12.4, Math.min(X2 - 85, 39)]], {need:2}); if(mag || true) B.wall("well", [[69.4, -16.7, 6.6, 90]], {only:0, tab:5, m:2});
  { const a = [-35, -49], b = [-48.6, -87.6], ax = Math.atan2(a[1] - b[1], a[0] - b[0]), n = [Math.sin(ax), -Math.cos(ax)], dg = ax * 180 / PI, w = (k, s, l, off) => { const c = add(mid(a, b, k), [n[0] * s, n[1] * s]); return [c[0], c[1], l, dg + (off || 0)]; };
    B.wall("grip 1", [w(.3, 0, 10, 90), w(.34, 0, 10, 90), w(.38, 0, 10, 90)], {need:2, tab:6, m:2}); B.wall("grip 2", [w(.8, 0, 10, 90), w(.76, 0, 10, 90)], {need:2, tab:6, m:2}); B.wall("grip front", [w(.5, 7.2, 38), w(.54, 7.2, 36), w(.58, 7.1, 32), w(.6, 7, 28)], {only:0}); B.wall("grip back", [w(.4, -7.4, 42), w(.45, -7.4, 40), w(.5, -7.4, 34)], {only:0}); B.wall("grip end", [w(1.12, 0, 13, 90), w(1.08, 0, 12, 90)], {only:0}); }
  B.wall("tang top", [[-43, 6.4, 18], [-43, 6.2, 16], [-42, 6.3, 14]], {from:-1, only:0, stage:"lock"}); B.wall("tang low", [[-46, -16.4, 20], [-46, -16, 18]], {from:-1, only:0, stage:"lock"});
  if(stock){ const top = k => mid([-62, 8], [-147, -6], k), lo = k => mid([-100, -24], [-147, -57], k); void lo;
    B.wall("stock top", [[-104, -3.6, 78, 8.2], [-104, -4, 77, 8.2], [-104, -4.5, 76, 8.2], [-104, -5, 74, 8.2]], {from:-1, only:0}); B.wall("stock low", [[-119, -33.4, 52, 30.2], [-119, -32.6, 52, 30.2], [-119, -31.8, 50, 30.2], [-119, -31, 50, 30.2]], {from:-1, only:0}); B.wall("stock low 1", [[-80, -16.4, 24, 4], [-80, -16, 22, 4]], {from:-1, only:0}); void top;
    B.wall("stock 1", [[-82, -7.4, 16, 6], [-82, -8, 14, 6]], {from:-1, need:1, stage:"lock"}); B.wall("stock 2", [[-136, -26, 18, 90], [-134, -26, 16, 90], [-134, -24, 14, 90]], {from:-1, need:1, stage:"lock"}); }
  /* ---- the magazine and its catch ---- */
  const x0 = 34, x1 = 64.4, yT = -9.9, HK = [66.8, -13.6];
  if(mag) magazine(B, {x0, x1, yT, HK, low:-23.5, kind:o.mag, bend:150});
  catcher(B, !!mag);
  /* ---- the bolt carrier with its handle: a small sledge between the rail and the cover ---- */
  carrier(B);
  /* ---- the selector lever on the right: up = the slot of the handle is shut, down = free ---- */
  selector(B, SEL, sel);
  /* ---- the barrel unit: three plates = barrel, gas tube above it, gas block, front sight; pushed in from the front ---- */
  { const [h0, h1x, h2x] = horn(L), cx = L - 34 + SH * .2, nt = blob([L - 1.4, 16.4, 1.9], [L + 14, 18, 2.6], [L + 14, 15.4, 2.6]), F = XH + t, lug = 6;
    const base = i => [box(80, -9, XH + .01, 10), box(XH - 1, -9, L + 5, -1), box(L, -9, L + 9, -1), box(XH - 1, 2, cx, 10), box(XH - 1, -1.1, XH + t, 2.1), blob([F + 1.4, 9.4, 1.4], [F + lug - 1.4, 9.4, 1.4], [F + lug - 1.4, -8.6, 1.4], [F + 1.4, -8.6, 1.4]), poly([cx - 9, -9], [cx + 9, -9], [cx + 6, 3], [cx + 2, 10.6], [cx - 9, 10.6]), h0, h1x, h2x, blob([L - 11, -7, 2], [L + 7, -7, 2], [L - 6, 6, 2], [L + 4, 6, 2])];
    const tower = blob([L - 10, -8, 2], [L + 7, -8, 2], [L + 5, -19.6, 2], [L - 9, -19.6, 2]), rod = box(XH - 1.6, -18.7, L + 5.4, -13.7), S = i => { let u = uni(...base(i), ...(i === 1 ? [] : [tower]), ...[]); const s = sub(soft(u.outer, 1.6), nt, ...u.holes); /* open muzzle: the middle plate ends above the bore, the two others carry the rings */ return i === 1 ? {outer:sub(s.outer, box(L - 8, -40, L + 40, -1)).outer, holes:s.holes} : {outer:uni(s.outer, box(L, -7.5, L + 9 + 9 * t, -2.5)).outer, holes:s.holes}; };
    const q = {stage:"barrel", seq:50, mat:"wood", round:.6}; B.pack("B", S, q); B.plate("Br", soft(uni(rod, blob([L + 8, -17.6, 1.8], [L + 12, -17.6, 1.8], [L + 12, -14.8, 1.8], [L + 8, -14.8, 1.8]), box(L - 12, -19.2, L + 10, -13.2)).outer, 1), zc + t, {stage:"barrel", seq:50.1, mat:"wood2", round:.6, free:true});
    const gb = soft(uni(poly([cx - 9, -10.6], [cx + 10.4, -10.6], [cx + 7, 2], [cx + 2.6, 11.3], [cx - 9, 11.3])).outer, 1), fs = soft(uni(blob([L - 11, -19.4, 2.4], [L + 6.4, -19.4, 2.4], [L + 7, -5, 2.4], [L - 11, -5, 2.4]), blob([L - 9, -6, 2.4], [L + 5, -6, 2.4], [L - 5.6, 10.4, 2.6], [L + 1.8, 10.4, 2.6])).outer, 3);
    [0, 1].forEach(s => { const z = s ? zc + 3 * t : zc - t; const a = B.plate("Bg" + (s + 1), gb, z, {stage:"barrel2", seq:s ? 51.2 : 49.9, mat:"wood2", round:.8}), b = B.plate("Bs" + (s + 1), fs, z, {stage:"barrel2", seq:s ? 51.2 : 49.9, mat:"wood2", round:.8}); a.marks = free(a, [line([cx - 6, 1], [cx + 5, 1])].concat(edgeLine(a.outer, 1.7))); b.marks = free(b, edgeLine(b.outer, 1.8).concat([ringM(L - 2, 7, 1.6)])); });
    const zz = [zc - t, zc + 4 * t], ks = {stage:"barrel2", seq:52}; B.key("gas key", [[cx - 2.6, 5.4, 8], [cx - 2.8, 4.6, 7], [cx - 3, 5, 6.4]], ...zz, ks); B.pin("gas pin", [[cx - 1, -5], [cx + 1, -6]], ...zz); B.key("sight key", [2.4, 2.8, 3.2, 3.6].flatMap(y => [[L - 2.4, y, 9], [L - 2.4, y, 8], [L - 2.4, y, 7]]), ...zz, ks); B.pin("sight pin", [[L - 6, -16.2], [L - 5, -16.2]], ...zz, "", 1.5); B.pin("sight pin 2", [[L + 2.6, -16.2], [L + 2, -16.2]], ...zz, "", 1.5);
    /* the end of the handguard: a plate across, on the tongues of the lower handguard; the barrel unit goes through it */
    const z0 = -2 * t, z1 = W + 2 * t, hole = (a, b, c, d) => box(a + FP, b + FP, c - FP, d - FP); B.across("Cp", XH, blob([z0 + 4, 7.7, 4], [z1 - 4, 7.7, 4], [z0 + 4, -16.8, 4], [z1 - 4, -16.8, 4]), [hole(zc, -9, zc + 3 * t, 10), hole(zc + t, -18.7, zc + 2 * t, -13.7), hole(-t, -14.6, 0, -5.2), hole(W, -14.6, W + t, -5.2)], {stage:"cap", seq:53, round:2});
    /* the upper handguard, held by the two keys that lock the barrel */
    const ug = soft(blob([86.6, 8.4, 2.6], [XH - 3.4, 8.2, 2.6], [XH - 3.4, 1, 2.2], [86.4, 1, 2.2]), 1); B.pair("Hu", ug, 1, {stage:"upper", seq:54, mat:"wood"}); const kz = [-t, W + t], k2 = {stage:"barlock", seq:55, m:1.9}; B.key("bar key 1", [[91.6, 5, 7], [91, 5, 6.4]], ...kz, k2); B.key("bar key 2", [[XH - 7.6, 5, 7], [XH - 7, 5, 6.4]], ...kz, k2);
    { const xs = [], a = 101, b = XH - 17, n = Math.max(1, Math.floor((b - a) / 8) + 1); range(n, i => xs.push(n > 1 ? a + (b - a) * i / (n - 1) : (a + b) / 2)); const lace = {round:"slots"}[o.lace] || o.lace || "slots"; ["HuL", "HuR"].forEach(nm => { const p = B.P.find(v => v.name === nm); windowsOf(lace, xs, 4.9, 2.3).forEach(v => { if(polyD(v, p.outer) > 2 && p.holes.every(h => polyD(v, h) > 2.4)) p.holes.push(v); }); }); }
    /* round barrel and slanted muzzle brake: discs on the middle plate */
    [0, 2, 4, 5, 6, 7, 8].forEach((i, k) => { const x = L + 9 + i * t, big = i > 3, r = big ? 7.9 : 7.1, c = [zc + 1.5 * t, -5], cutY = big ? [99, 99, 6.8, 6, 5.3][i - 4] : 99, d = disc(c, r).map(([z, y]) => [z, Math.min(y, c[1] + cutY)]); B.across("R" + (k + 1), x, d, [uni(disc(c, 3.4), hole(zc, -7.5, zc + 3 * t, -2.5)).outer], {stage:"rings", seq:56 + k * .01, sharp:true, mat:big ? "wood2" : "wood"}); }); }
  /* ---- small things on the outside: rear sight, ribs of the cover, butt plate ---- */
  if(stock){ const h = (z, a, b) => box(z + FP, a + FP, z + t - FP, b - FP); const T = [[-22, -12], [-46, -36]]; ["StL", "StR"].forEach(n => { const p = B.P.find(q => q.name === n); T.forEach(([a, b]) => { p.outer = uni(p.outer, box(-147 - t, a, -145, b)).outer; }); }); B.across("Bu", -147 - t, blob([1, -6.6, 4], [W - 1, -6.6, 4], [1, -54.6, 4], [W - 1, -54.6, 4]), [B.zOf(-1, 0), B.zOf(-1, 1)].flatMap(z => T.map(([a, b]) => h(z, a, b))), {stage:"butt", seq:57, round:2}); }
  /* engraving of the sides: cover and receiver, rivets, the stamped dimple over the magazine */
  const cov = {k:"line", lw:.8, pts:[[-55, -.6], [-44, 2.6], [-14, 2.6]]}, cov2 = {k:"line", lw:.8, pts:[[14, 4.4], [55, 4.4]]}, rib = [-50, -44.6, -39.2, -33.8, -28.4, -23, 17, 22.4, 27.8, 33.2, 38.6, 44, 49.4].map(x => line([x, x < 0 ? 4.4 : 6], [x, 10.4])), riv = [[-54, -17], [-48, -17], [64, -19.6], [30, -19.6], [22, -12], [-21, -21]].map(([x, y]) => ringM(x, y, 1.3)), dim = [{k:"line", lw:.6, pts:blob([42, -14.6, 2.4], [55, -14.6, 2.4]).concat([[44, -17]])}];
  P.forEach((p, k) => { p.marks = free(p, [cov, cov2, ...rib, ...riv, ...dim, ...(k ? [] : []), ringM(0, 0, STOP + 1.6), ringM(...PV, STOP + 1.4), line([80, -1.8], [80, -15])]); });
  const txt = String(o.text || "").trim().slice(0, 12); if(txt){ const p = B.P.find(q => q.name === (stock ? "SbR" : "PR")), sz = 7; if(stock) p.marks.push({k:"text", text:txt, x:-112, y:-16, size:Math.min(sz, 58 / (txt.length * .62))}); }
  return done(B, o, {cy, L}); };

const N4 = (en, fi, ru, uk) => ({en, fi, ru, uk});
const SAY2 = {keys:N4("🔒 Keys: press them in from the side.", "🔒 Kiilat: paina sivulta sisään.", "🔒 Шпонки: вдави их сбоку.", "🔒 Шпонки: втисни їх збоку."), sight:N4("🎯 The rear sight.", "🎯 Takatähtäin.", "🎯 Прицельная колодка.", "🎯 Прицільна колодка."), hand:N4("✋ The lower handguard.", "✋ Alempi kädensija.", "✋ Нижнее цевьё.", "✋ Нижнє цівʼє."), upper:N4("✋ The upper handguard.", "✋ Ylempi kädensija.", "✋ Верхняя накладка.", "✋ Верхня накладка."),
  bolt:N4("🔁 The bolt with its handle: it must slide freely on the rail.", "🔁 Lukko kahvoineen: sen täytyy liukua kevyesti kiskolla.", "🔁 Затвор с рукояткой: он должен легко ездить по рельсу.", "🔁 Затвор з рукояткою: він має легко їздити по рейці."), selector:N4("🔀 The lever on its shaft. Up = the bolt is shut.", "🔀 Vipu akselilleen. Ylhäällä = lukko kiinni.", "🔀 Рычажок на своём валу. Вверх — затвор закрыт.", "🔀 Важіль на своєму валу. Вгору — затвор закритий."),
  catch:N4("🪝 The springy catch of the magazine.", "🪝 Lippaan joustava salpa.", "🪝 Пружинная защёлка магазина.", "🪝 Пружинна засувка магазину."), magkeys:N4("📦 Keys hold the magazine's plates together.", "📦 Kiilat pitävät lippaan levyt yhdessä.", "📦 Шпонки скрепляют пластины магазина.", "📦 Шпонки скріплюють пластини магазину."),
  barrel2:N4("📏 The front sight: plates on both sides, then the keys.", "📏 Etutähtäin: levyt molemmin puolin, sitten kiilat.", "📏 Мушка: накладки с двух сторон, потом шпонки.", "📏 Мушка: накладки з двох боків, потім шпонки."), cap:N4("🧱 The end plate: push it onto the barrel from behind, then push the barrel into the body.", "🧱 Päätylevy: työnnä se piippuun takaa ja sitten piippu runkoon.", "🧱 Торцевая пластина: надень её на ствол сзади, потом вставь ствол в корпус.", "🧱 Торцева пластина: надягни її на ствол ззаду, потім встав ствол у корпус."),
  barlock:N4("🔒 Two keys lock the barrel.", "🔒 Kaksi kiilaa lukitsee piipun.", "🔒 Две шпонки запирают ствол.", "🔒 Дві шпонки замикають ствол."), rings:N4("⭕ Rings on the barrel, one after another: it becomes round.", "⭕ Renkaat piippuun yksi kerrallaan: siitä tulee pyöreä.", "⭕ Кольца на ствол одно за другим: он становится круглым.", "⭕ Кільця на ствол одне за одним: він стає круглим."), butt:N4("🪵 The butt plate.", "🪵 Perälevy.", "🪵 Затыльник приклада.", "🪵 Потиличник приклада.")};
KDB.SAY2 = SAY2;
KDB.rich = {poly, mid, inter, box, less, body, done, path, stops, magazine, catcher, carrier, selector, mouth, PV, PICK};   /* the other nine: kd-blaster-rich2.js */
})(typeof window !== "undefined" ? window : self);
