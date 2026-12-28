/* Karlo_design — Workshop studio: plywood KITS (cars, motorcycles, bicycles), ten models of each.
   Built like the fire truck and the box builder: real plates of 3 or 2 mm plywood that go through each other on tabs and slots,
   engraving on the faces (marks), and moving parts (model.moves): doors, hoods, tailgates, dump beds, steering forks,
   cranks, kickstands, wheels. Model mm: X along (0 = rear), Y up, Z across (+Z = right side). Loaded after studio-models.js;
   STM.build() uses window.STK for the kinds it has. */
(() => {
"use strict";
const STM = window.STM; if(!STM) return;
const {arc, circle, rect, rrect, smooth} = STM.geo, PI = Math.PI, M = STM.mech;
const RR = (x, y, w, h, r) => rrect(x, y, w, h, Math.max(.3, Math.min(r, w / 2 - .01, h / 2 - .01)));
const hull = pts => { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  p.forEach(q => { while(lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
  p.slice().reverse().forEach(q => { while(up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
  return [...lo.slice(0, -1), ...up.slice(0, -1)]; };
const swap = pts => pts.map(([a, b]) => [b, a]);
const mx = (pts, L) => pts.map(([x, y]) => [L - x, y]);
const mxMarks = (ms, L) => ms.map(k => Object.assign({}, k, k.pts ? {pts:mx(k.pts, L)} : {}, k.x !== undefined ? {x:L - k.x - (k.k === "rect" ? k.w : 0)} : {}));
const V = [0, PI / 2, 0], BK = [0, -PI / 2, 0], H = [-PI / 2, 0, 0], FLIP = [0, PI, 0];
/* a plate with tabs on its two long edges: (a along, b across; tabs reach b = ±(bh + t)) */
function tabbed(a0, a1, bh, tabs, t){
  const p = [[a0, -bh]]; tabs.forEach(([u, v]) => p.push([u, -bh], [u, -bh - t], [v, -bh - t], [v, -bh]));
  p.push([a1, -bh], [a1, bh]); [...tabs].reverse().forEach(([u, v]) => p.push([v, bh], [v, bh + t], [u, bh + t], [u, bh]));
  p.push([a0, bh]); return p;
}
const capsule = (a, b, r) => { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); return [...arc(b[0], b[1], r, ang - PI / 2, ang + PI / 2, 10), ...arc(a[0], a[1], r, ang + PI / 2, ang + PI * 1.5, 10)]; };
const gear = (cx, cy, r, n) => { const p = []; for(let i = 0; i < n * 4; i++){ const a = i / (n * 4) * PI * 2, q = i % 4 < 2 ? r : r - 1.4; p.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } return p; };
const ringSector = (cx, cy, r0, r1, a0, a1, n) => [...arc(cx, cy, r1, a0, a1, n || 18), ...arc(cx, cy, r0, a1, a0, n || 18)];
const WORD = {
  police:{en:"POLICE", fi:"POLIISI", ru:"ПОЛИЦИЯ", uk:"ПОЛІЦІЯ"}, amb:{en:"AMBULANCE", fi:"AMBULANSSI", ru:"СКОРАЯ", uk:"ШВИДКА"},
  taxi:{en:"TAXI", fi:"TAXI", ru:"ТАКСИ", uk:"ТАКСІ"}
};
const word = (k, o) => (WORD[k][o.lang] || WORD[k].en);

/* an open box of plates on tabs (dump bed, cargo box, side cases): sides along X, floor, front and back between them.
   Returns parts in model coords; x0..x1, floor at y0, height h, half width hz, centred at z = zc */
function openBox(x0, x1, y0, h, hz, t, opt){
  /* e: wood between the slots and the edges of the side walls (≥ 4 mm, as round every hole) */
  opt = opt || {}; const zc = opt.zc || 0, out = [], vh = hz - t, mat = opt.mat || "wood", mv = opt.move, e = Math.max(t, M.WOOD);
  const L = x1 - x0, W = M.WOOD;
  /* floor tabs: clear of the end slots by W; two of them, or one in the middle of a short box */
  const xa = x0 + e + t + W, xb = x1 - e - t - W, w = Math.min(8, Math.max(3, (xb - xa - W) / 2));
  /* (a box too small for a tab is glued: no slot then) */
  const tabsX = xb - xa >= 2 * w + W ? [Math.max(xa + w / 2, x0 + L * .25), Math.min(xb - w / 2, x1 - L * .25)].map(c => [c - w / 2, c + w / 2])
    : xb - xa >= 3 ? [[(xa + xb) / 2 - Math.min(8, xb - xa) / 2, (xa + xb) / 2 + Math.min(8, xb - xa) / 2]] : [];
  /* end tabs: above the floor slots, W under the top edge */
  const ya = y0 + e + t + 1, yb = y0 + h - W, tabsY = yb - ya >= 6 ? [[ya + (yb - ya) * .25, ya + (yb - ya) * .75]] : yb - ya >= 3 ? [[ya, yb]] : [];
  const slots = [...tabsX.map(([u, v]) => rect(u, y0 + e, v - u, t)), ...tabsY.map(([u, v]) => rect(x0 + e, u, t, v - u)), ...tabsY.map(([u, v]) => rect(x1 - e - t, u, t, v - u))];
  const sideMarks = opt.sideMarks || [];
  out.push({name:"XR", outer:rect(x0, y0, L, h), holes:slots, t, pos:[0, 0, zc + hz - t], mat, marks:sideMarks, move:mv});
  out.push({name:"XL", outer:mx(rect(x0, y0, L, h), x1 + x0), holes:slots.map(q => mx(q, x1 + x0)), t, pos:[x1 + x0, 0, zc - hz + t], rot:FLIP, mat, marks:mxMarks(sideMarks, x1 + x0), move:mv});
  out.push({name:"XF", outer:tabbed(x0 + e, x1 - e, vh, tabsX, t), holes:[], t, pos:[0, y0 + e, zc], rot:H, mat, move:mv});
  const endH = opt.frontH || h;
  out.push({name:"XN", outer:swap(tabbed(y0 + e + t, y0 + endH, vh, tabsY, t)), holes:[], t, pos:[x1 - e - t, 0, zc], rot:V, mat, move:mv, marks:opt.frontMarks});
  out.push({name:"XB", outer:swap(tabbed(y0 + e + t, y0 + h, vh, tabsY, t)), holes:[], t, pos:[x0 + e + t, 0, zc], rot:BK, mat, move:mv, marks:opt.backMarks});
  out.e = e;
  return out;
}

/* ============================ CARS ============================ */
function wheelSet(parts, moves, axles, z0, t, S, style){
  axles.forEach((a, i) => [1, -1].forEach(sg => {
    const r = a.r, key = "a" + (i + 1), rot = sg > 0 ? null : FLIP;
    const tread = [{k:"circle", x:0, y:0, r:r - S(2.2)}];
    const n = style === "lug" ? 16 : 24;
    for(let j = 0; j < n; j++){ const q = j * PI * 2 / n, r0 = r - S(style === "lug" ? 4.5 : 2.2), q2 = style === "lug" ? q + .12 : q;
      tread.push({k:"line", pts:[[Math.cos(q) * r0, Math.sin(q) * r0], [Math.cos(q2) * (r - S(.6)), Math.sin(q2) * (r - S(.6))]], lw:style === "lug" ? 1.1 : .5}); }
    const hubR = r * .56, hub = [{k:"circle", x:0, y:0, r:hubR * .42}, ...Array.from({length:6}, (_, j) => ({k:"circle", x:Math.cos(j * PI / 3) * hubR * .68, y:Math.sin(j * PI / 3) * hubR * .68, r:S(.9), fill:true}))];
    parts.push({name:"W" + (i + 1) + (sg > 0 ? "r" : "l"), outer:circle(0, 0, r, 48), holes:[M.shaftHole(t)], t, pos:[a.x, a.ya, sg * z0], rot, mat:"wheel", marks:tread, move:key});
    parts.push({name:"H" + (i + 1) + (sg > 0 ? "r" : "l"), outer:circle(0, 0, hubR, 36), holes:[M.shaftHole(t)], t, pos:[a.x, a.ya, sg * (z0 + t)], rot, mat:"wood2", marks:hub, move:key});
    moves[key] = {origin:[a.x, a.ya, 0], axis:"z", spin:true};
  }));
  /* the shafts: one-ply strips through the wheels (rectangular holes) and the brackets or sides (round holes) */
  axles.forEach((a, i) => parts.push(M.shaft("AX" + (i + 1), a.x, a.ya, z0 + 2 * t + 1.5, t, "a" + (i + 1))));
}
/* a strip of one ply instead of a rod: along Z (an H plate) or in the XY plane (a plate at z), w wide */
function strip(name, a, b, w, t, mat, move){
  if(Math.abs(a[2] - b[2]) > 1e-6) return {name, outer:rect(a[0] - w / 2, -Math.max(a[2], b[2]), w, Math.abs(b[2] - a[2])), holes:[], t, pos:[0, a[1] - t / 2, 0], rot:H, mat, move};
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1] * w / 2, d[0] * w / 2];
  return {name, outer:[[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], holes:[], t, pos:[0, 0, a[2] - t / 2], mat, move};
}

function kitCar(o, sp){
  const t = +o.ply || 3, s = o.L / 200, S = v => v * s, SP = pts => pts.map(([x, y]) => [S(x), S(y)]);
  const W = S(sp.W || 72), hw = W / 2, vh = hw - t;
  const prof = SP(sp.prof), Lf = prof[prof.length - 1][0], yb = prof[0][1], yF = Math.max(S(sp.yF || sp.prof[0][1] + 4), yb + M.WOOD);
  const parts = [], moves = {}, extras = [], sideHoles = [], ears = [];
  const ctx = {o, t, s, S, SP, W, hw, vh, Lf, yb, yF, parts, moves, extras, sideHoles, ears, word:k => word(k, o)};
  const axles = sp.axles.map(a => ({x:S(a.x), r:S(a.r), ya:S(a.r), thru:a.thru}));
  const cOff = M.hingeOff(t), rT = M.tongueR(t), E = Math.max(t, M.WOOD);   /* E: wood between the plate slots and the edge of the sides */
  ctx.cOff = cOff; ctx.E = E;
  const segOf = j => { if(j < 0 || j >= prof.length - 1) return null; const A = prof[j], B = prof[j + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]); return {d:[(B[0] - A[0]) / l, (B[1] - A[1]) / l], len:l}; };
  const convex = (d1, d2) => !d1 || !d2 || d1.d[0] * d2.d[1] - d1.d[1] * d2.d[0] < 0;   /* the outline is clockwise: a right turn is an outer corner */
  /* hinged plates of the profile: where they sit along their segment, their tongue, the hinge axis (a round hole in each side) */
  const segCfg = i => (sp.seg && sp.seg[i]) || {};
  const hingeOf = i => {
    const A = prof[i], B = prof[i + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], n = [d[1], -d[0]], mv = segCfg(i).move, me = segOf(i);
    const cs = convex(segOf(i - 1), me), ce = convex(me, segOf(i + 1)), st = mv.at === "start";
    const hingeEnd = c => c ? Math.max(E + t + .5, rT + 1) : Math.max(E, cOff - M.TONGUE / 2), freeEnd = c => c ? E + t + .5 : E;
    const u0 = st ? hingeEnd(cs) : freeEnd(cs), u1 = len - (st ? freeEnd(ce) : hingeEnd(ce)), uc = st ? u0 + M.TONGUE / 2 : u1 - M.TONGUE / 2;
    return {u0, u1, tabs:[st ? [u0, u0 + M.TONGUE] : [u1 - M.TONGUE, u1]], ax:[A[0] + d[0] * uc + n[0] * cOff, A[1] + d[1] * uc + n[1] * cOff]};
  };
  const hinges = [];
  for(let i = 0; i < prof.length - 1; i++){ const c = segCfg(i), A = prof[i], B = prof[i + 1]; if(c.move && !c.open && Math.hypot(B[0] - A[0], B[1] - A[1]) >= 5 * t) hinges.push(hingeOf(i).ax); }
  /* a small model: a hinged plate (hood, lid) so low that it would lie in the floor — the floor stops short of it, and an axle
     under it turns in the sides themselves (round holes in ears of the sides) instead of in brackets under the floor */
  let fCut = null;
  for(let i = 0; i < prof.length - 1; i++){ const c = segCfg(i), A = prof[i], B = prof[i + 1]; if(!c.move || c.open || Math.hypot(B[0] - A[0], B[1] - A[1]) < 5 * t) continue;
    if(Math.min(A[1], B[1]) - cOff - t < yF + t + .4){ const x0 = Math.min(A[0], B[0]) - 2, x1 = Math.max(A[0], B[0]) + 2; fCut = fCut ? [Math.min(fCut[0], x0), Math.max(fCut[1], x1)] : [x0, x1]; } }
  if(fCut) axles.forEach(a => { if(a.x > fCut[0] - a.r - S(8) && a.x < fCut[1] + a.r) a.thru = true; });
  const keep = rT + M.WOOD;                                   /* wood round a hinge hole */
  const segGap = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
  const polyGap = (P, Q) => Math.min(...[[P, Q], [Q, P]].map(([A, B]) => Math.min(...A.map(p => Math.min(...B.map((a, j) => segGap(p, a, B[(j + 1) % B.length])))))));
  const clearOfHinges = h => hinges.reduce((q, [x, y]) => q && M.cut(q, circle(x, y, keep, 24)), h);
  /* an opening (door, window) kept WOOD away from the holes already cut in the sides (slots, hinge holes, other openings) */
  const clearOfHoles = h => sideHoles.reduce((q, s) => { if(!q) return q; const xs = s.map(p => p[0]), ys = s.map(p => p[1]), W = M.WOOD;
    return M.cut(q, rect(Math.min(...xs) - W, Math.min(...ys) - W, Math.max(...xs) - Math.min(...xs) + 2 * W, Math.max(...ys) - Math.min(...ys) + 2 * W)); }, clearOfHinges(h));
  /* the bottom edge, front to rear, with the wheel arches */
  const bottom = [];
  [...axles].sort((a, b) => b.x - a.x).forEach(a => {
    if(a.thru){ sideHoles.push(circle(a.x, a.ya, M.shaftR(t), 20)); ears.push(circle(a.x, a.ya, M.shaftR(t) + 4, 28)); return; }
    const top = Math.min(...[-1, -.5, 0, .5, 1].map(k => Math.max(...M.ysAt(prof, a.x + k * (a.r + S(4))))));   /* keep wood (and the plate slots) above the arch */
    const R = Math.min(a.r + S(4), top - E - t - M.WOOD - a.ya, ...hinges.map(([x, y]) => Math.hypot(x - a.x, y - a.ya) - keep)), dy = yb - a.ya;
    if(R < a.r || Math.abs(dy) >= R){ /* no wheel arch: a small one keeps the side clear of the turning axle strip */
      const rr = M.shaftR(t) + .5; if(Math.abs(dy) < rr){ const b0 = Math.asin(dy / rr); arc(a.x, a.ya, rr, b0, PI - b0, 12).forEach(p => bottom.push(p)); } return; }
    const a0 = Math.asin(dy / R); arc(a.x, a.ya, R, a0, PI - a0, 22).forEach(p => bottom.push(p));
  });
  const outline = [...prof, ...bottom];

  /* plates along the profile: each segment becomes a plate inset by t, its tabs going through slots in both sides.
     A hinged plate (hood, trunk lid, tailgate, back hatch) has no tabs: it sits cOff deep, and two tongues at its hinge end
     go into round holes of the sides and turn there, like the lid of the box. */
  /* fixed plates meeting at a corner must not run into each other (KDFit, Dec 15: at a right angle both reached the same
     t × t square): their ends are pulled back from the corner, a little at a time, until the two footprints keep .2 mm apart */
  const PU = prof.slice(0, -1).map((A, i) => { const B = prof[i + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), c = segCfg(i);
    return c.open || c.move || len < 5 * t ? null : {A, d:[(B[0] - A[0]) / len, (B[1] - A[1]) / len], len, u0:E, u1:len - E}; });
  const footP = g => { const n = [g.d[1], -g.d[0]], P = (u, o) => [g.A[0] + g.d[0] * u + n[0] * o, g.A[1] + g.d[1] * u + n[1] * o]; return [P(g.u0, E), P(g.u1, E), P(g.u1, E + t), P(g.u0, E + t)]; };
  for(let k = 0; k < 60; k++){ let moved = false;
    for(let i = 0; i + 1 < PU.length; i++){ const g = PU[i], h = PU[i + 1]; if(!g || !h) continue;
      const q = M.meet(footP(g), footP(h)); if((q && Math.abs(M.area(q)) > .005) || polyGap(footP(g), footP(h)) < .2){ g.u1 -= .25; h.u0 += .25; moved = true; } }
    if(!moved) break; }
  for(let i = 0; i < prof.length - 1; i++){
    const A = prof[i], B = prof[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy);
    const cfg = segCfg(i);
    if(cfg.open || len < 5 * t) continue;
    /* a small model: a fixed flat plate that would lie on the floor itself is left out — the floor is that plate */
    if(!cfg.move && Math.abs(dy) < 1e-6 && dx > 0 && Math.abs(A[1] - E - t - yF) < t + .3 && A[0] < Lf - S(20)) continue;
    const d = [dx / len, dy / len], n = [d[1], -d[0]], mv = cfg.move;
    const P = (u, off) => [A[0] + d[0] * u + n[0] * off, A[1] + d[1] * u + n[1] * off];
    let u0 = PU[i] ? PU[i].u0 : E, u1 = PU[i] ? PU[i].u1 : len - E, off = E + t, tabs = [];
    if(!mv){
      const fr = cfg.tabs || (() => { const k = Math.max(1, Math.round(len / S(38))); return Array.from({length:k}, (_, j) => (j + .5) / k); })();
      const w = Math.min(S(10), (len - 4 * t) / (2 * fr.length));
      /* a tab keeps clear of the hinge holes: moved along a little, or left out */
      const near = (a, b) => hinges.some(h => [a, (a + b) / 2, b].some(u => [E, E + t / 2, E + t].some(o => Math.hypot(P(u, o)[0] - h[0], P(u, o)[1] - h[1]) < keep)));
      /* a tab's slot also keeps WOOD from the slots already cut (the neighbouring plates' at a corner): moved along, made narrower, or as before */
      const slot = (a, b) => [P(a, E), P(b, E), P(b, E + t), P(a, E + t)], free = (a, b) => sideHoles.every(h => polyGap(slot(a, b), h) >= M.WOOD - .1);
      const SH = [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12];
      fr.forEach(q => { for(const ww of [w, w * .7, Math.max(3, w * .45)]) for(const sh of SH){ const a = q * len - ww / 2 + sh, b = a + ww; if(a >= u0 + t && b <= u1 - t && !near(a, b) && free(a, b)){ tabs.push([a, b]); return; } }
        for(const sh of SH){ const a = q * len - w / 2 + sh, b = a + w; if(a >= u0 + t && b <= u1 - t && !near(a, b)){ tabs.push([a, b]); return; } } });
      tabs.forEach(([a, b]) => sideHoles.push([P(a, E), P(b, E), P(b, E + t), P(a, E + t)]));
    } else {
      const hg = hingeOf(i), ax = hg.ax;
      u0 = hg.u0; u1 = hg.u1; tabs = hg.tabs; off = cOff + t / 2;
      sideHoles.push(circle(ax[0], ax[1], rT, 20));
      moves[mv.key] = {origin:[ax[0], ax[1], 0], axis:"z", open:mv.open};
    }
    const kind = Math.abs(dx) < 1e-6 ? (dy < 0 ? "down" : "up") : (Math.abs(dy) < 1e-6 && dx > 0 ? "flat" : "slope");
    let part;
    if(kind === "down") part = {outer:swap(tabbed(A[1] - u1, A[1] - u0, vh, tabs.map(([a, b]) => [A[1] - b, A[1] - a]).reverse(), t)), pos:[A[0] - off, 0, 0], rot:V};
    else if(kind === "up") part = {outer:swap(tabbed(A[1] + u0, A[1] + u1, vh, tabs.map(([a, b]) => [A[1] + a, A[1] + b]), t)), pos:[A[0] + off, 0, 0], rot:BK};
    else if(kind === "flat") part = {outer:tabbed(A[0] + u0, A[0] + u1, vh, tabs.map(([a, b]) => [A[0] + a, A[0] + b]), t), pos:[0, A[1] - off, 0], rot:H};
    else part = {outer:tabbed(u0, u1, vh, tabs, t), pos:[A[0] + n[0] * off, A[1] + n[1] * off, 0], rot:[-PI / 2, 0, Math.atan2(dy, dx)], rotOrder:"ZYX"};
    /* the plate's own frame for holes and engraving: down = (−Z, Y), up = (Z, Y), flat = (X, −Z), slope = (along, −Z) */
    const f = {kind, A, B, d, n, len, off, y0:Math.min(A[1], B[1]) + E, y1:Math.max(A[1], B[1]) - E, x0:A[0] + E, x1:B[0] - E};
    Object.assign(part, {name:"P" + i, holes:cfg.holes ? M.keepIn(part.outer, cfg.holes(f, ctx)) : [], t, mat:cfg.mat || "wood", marks:cfg.marks ? cfg.marks(f, ctx) : []});
    if(mv) part.move = mv.key;
    parts.push(part);
  }

  /* floor with tabs, and the axle brackets under it */
  const low = sideHoles.map(h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys)]; }).filter(b => b[2] < yF + t + 4);   /* slots and holes low on the sides */
  const busy = x => axles.some(a => !a.thru && Math.abs(x - a.x) < a.r + S(8)) || (sp.walls || []).some(w => Math.abs(x - S(w.x)) < S(8)) || low.some(b => x > b[0] - 4 && x < b[1] + 4)
    || (sp.keepX || []).some(([a, b]) => x + S(10) > a && x < b);   /* places the caller keeps free of floor tabs (kd-tank: the trunnion holes) */
  const mvEnd = j => sp.seg && sp.seg[j] && sp.seg[j].move;
  let fx0 = prof[0][0] + (mvEnd(0) ? cOff + t / 2 + .5 : E + t), fx1 = Lf - (mvEnd(prof.length - 2) ? cOff + t / 2 + .5 : E + t);
  if(fCut){ if((fCut[0] + fCut[1]) / 2 > Lf / 2) fx1 = Math.min(fx1, fCut[0]); else fx0 = Math.max(fx0, fCut[1]); }
  const fTabs = [];
  for(let x = fx0 + S(10); x < fx1 - S(12); x += S(6)){ if(!busy(x) && !busy(x + S(10)) && (!fTabs.length || x - fTabs[fTabs.length - 1][1] > S(26))){ fTabs.push([x, x + S(10)]); } }
  fTabs.forEach(([u, v]) => sideHoles.push(rect(u, yF, v - u, t)));
  const zb = hw - t - Math.max(S(6), 4), floorHoles = [];
  const rS = M.shaftR(t), bw = Math.max(S(8), rS + M.WOOD + 2), bd = Math.max(S(7), rS + 4);
  axles.forEach((a, i) => {
    if(a.thru || a.ya > yF - S(5)) return;
    const hb = Math.max(S(4), rS + M.WOOD), u = a.x - hb, v = a.x + hb;   /* a wide tab: wood over the hole */
    floorHoles.push(rect(u, -zb, v - u, t), rect(u, zb - t, v - u, t));
    [1, -1].forEach(sg => parts.push({name:"AB" + (i + 1) + (sg > 0 ? "r" : "l"), outer:[[a.x - bw, a.ya - bd], [a.x + bw, a.ya - bd], [a.x + bw, yF], [v, yF], [v, yF + t], [u, yF + t], [u, yF], [a.x - bw, yF]],
      holes:[circle(a.x, a.ya, rS, 20)], t, pos:[0, 0, sg > 0 ? zb - t : -zb], mat:"wood"}));
  });
  parts.push({name:"F", outer:tabbed(fx0, fx1, vh, fTabs, t), holes:floorHoles, t, pos:[0, yF, 0], rot:H, mat:"wood", marks:sp.floorMarks ? sp.floorMarks(ctx) : []});

  /* inner walls across the body (cab back of a pickup, ...) */
  (sp.walls || []).forEach((w, i) => {
    const x = S(w.x) + (w.dt || 0) * E, y0 = yF + t, y1 = typeof w.y1 === "function" ? w.y1(ctx) : S(w.y1), hh = y1 - y0, tb = [[y0 + hh * .2, y0 + hh * .2 + S(9)], [y0 + hh * .7 - S(9), y0 + hh * .7]];
    tb.forEach(([u, v]) => sideHoles.push(rect(x, u, t, v - u)));
    parts.push({name:"WL" + i, outer:swap(tabbed(y0, y1, vh, tb, t)), holes:w.holes ? M.keepIn(swap(tabbed(y0, y1, vh, tb, t)), w.holes(ctx)) : [], t, pos:[x, 0, 0], rot:V, mat:"wood", marks:w.marks ? w.marks(ctx) : []});
  });

  /* doors, hinged near the front edge: knuckles with round holes above and below, tongues of the door turning in them */
  const sideMarks = sp.sideMarks ? sp.sideMarks(ctx) : [];
  const lim = M.sideLimits(outline, yF + t, t);
  (sp.doors || []).forEach((dr, i) => {
    const pts = SP(dr.pts), win = dr.win ? SP(dr.win) : null;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), xh = Math.max(...xs), xl = Math.min(...xs), yl = Math.min(...ys), yh = Math.max(...ys);
    const dm = [{k:"rect", x:xl + S(3), y:yl + (yh - yl) * .45, w:S(7), h:S(1.6), r:S(.8), fill:true}, ...(dr.marks ? dr.marks(ctx, {xl, xh, yl, yh}) : [])];
    /* the knuckles stand out of the opening: if they come too near another hole, the hinge (and the door's front edge) moves back */
    const hp = clearOfHoles(pts) || pts, x1 = Math.max(...hp.map(p => p[0]));
    let hole = null;
    /* the hinge rails need room: the hinge (and the door's front edge) may move back up to 16 mm; the place that leaves the
       biggest door clear of every other hole wins */
    let best = null;
    for(let dx = 0; dx <= 16; dx++){
      const n = parts.length, h2 = dx ? M.cut(hp, rect(x1 - dx, -1e4, 1e4, 2e4)) : hp;
      if(best && h2 && Math.abs(M.area(h2)) + 80 <= best.a + 1) break;   /* the opening only gets smaller from here: no bigger door can come */
      const hh = h2 ? M.hingeDoor({hole:h2, xh:x1 - dx, t, hw, lim, win, avoid:sideHoles, marks:dm, key:"d" + i, name:"D" + i, Lf, mx, mxMarks, parts, moves}) : null;
      if(hh && sideHoles.every(q => polyGap(hh, q) >= M.WOOD - .1)){
        const dp = parts.find((p, j) => j >= n && p.name === "D" + i + "r"), a = dp ? Math.abs(M.area(dp.outer)) : 0;
        if(!best || a > best.a + 1) best = {a, hole:hh, add:parts.slice(n), mv:Object.assign({}, moves)};
      }
      parts.length = n;
    }
    if(best){ hole = best.hole; parts.push(...best.add); Object.assign(moves, best.mv); }
    if(hole) sideHoles.push(hole);
    else sideMarks.push({k:"poly", pts}, ...(win ? [{k:"poly", pts:win}] : []), ...dm);   /* too small to hinge: the door is engraved */
  });
  (sp.wins || []).forEach(w => { const h = clearOfHoles(SP(w)); if(h) sideHoles.push(...M.keepIn(outline, [h])); });

  /* bumpers and headlights */
  /* a bumper sits on two tabs of the sides (closed slots, no glue); a small one grows a little so that 1.8 mm of wood stays round the slots */
  const bTab = Math.max(3, S(3.5)), bumper = (y, h, x) => { const b0 = Math.min(S(y), yb - 1.8), b1 = Math.max(S(y) + S(h), yb + bTab + 1.8), bw = hw + Math.max(S(2), 2);
    ears.push(rect(x, yb, t, bTab)); return {bw, outer:RR(-bw, b0, 2 * bw, b1 - b0, Math.min(S(3), 2.5)), holes:[rect(-hw, yb, t, bTab), rect(hw - t, yb, t, bTab)]}; };
  if(sp.bumpF){ const [y, h] = sp.bumpF, B = bumper(y, h, Lf), bw = B.bw;
    parts.push({name:"BF", outer:B.outer, holes:B.holes, t, pos:[Lf, 0, 0], rot:V, mat:"wood2",
      marks:[{k:"rect", x:-S(9), y:S(y) + S(h) * .2, w:S(18), h:S(h) * .6, r:S(1)}, {k:"text", text:sp.plate || (o.text ? o.text.slice(0, 6) : "KARLO"), x:0, y:S(y) + S(h) / 2, size:Math.min(S(h) * .45, S(4.6))},
        ...[-1, 1].map(sg => ({k:"circle", x:sg * (bw - S(4)), y:S(y) + S(h) / 2, r:S(1.1), fill:true}))]}); }
  if(sp.bumpR){ const [y, h] = sp.bumpR, B = bumper(y, h, -t);
    parts.push({name:"BR", outer:B.outer, holes:B.holes, t, pos:[prof[0][0], 0, 0], rot:BK, mat:"wood2", marks:[{k:"rect", x:-S(8), y:S(y) + S(h) * .2, w:S(16), h:S(h) * .6, r:S(1)}]}); }
  (sp.lights || []).forEach(([u, y, r], i) => [-1, 1].forEach(sg => parts.push({name:"HL" + i + (sg < 0 ? "a" : "b"), outer:circle(sg * S(u), S(y), S(r), 32), holes:[], t, pos:[Lf - E, 0, 0], rot:V, mat:"wood2",
    marks:[{k:"circle", x:sg * S(u), y:S(y), r:S(r) * .68}]})));
  /* each light on a toothpick through its middle (the bulb) into the front plate, 1.7 mm of wood to the plate's top edge */
  { const FP = parts.find(q => q.name === "P" + (prof.length - 2)), top = FP ? Math.max(...FP.outer.map(q => q[1])) : 0;
    (sp.lights || []).forEach(([u, y], i) => [-1, 1].forEach(sg => dowels([[sg * S(u), Math.min(S(y), top - 2.6)]], FP, parts.find(q => q.name === "HL" + i + (sg < 0 ? "a" : "b"))))); }

  wheelSet(parts, moves, axles, hw + 1, t, S, sp.tread);
  if(sp.extra) sp.extra(ctx);

  /* the two sides (with any ears the extras added for their hinges) */
  const side = ctx.ears.length ? M.union(outline, ...ctx.ears) : outline;
  /* the body's own corners are soft (owner: «добавь скруглений»): ≤ 12 mm keeps the plates' ends (E + t inside) in the wood */
  const sideR = Math.min(12, Math.max(4, S(11)));
  parts.push({name:"SR", outer:side, holes:sideHoles, t, pos:[0, 0, hw - t], mat:"wood", marks:sideMarks, round:sideR});
  parts.push({name:"SL", outer:mx(side, Lf), holes:sideHoles.map(h => mx(h, Lf)), t, pos:[Lf, 0, -hw + t], rot:FLIP, mat:"wood", marks:mxMarks(sideMarks, Lf), round:sideR});
  const top = Math.max(...prof.map(p => p[1]), ...(ctx.topY ? [ctx.topY] : []));
  /* a hood, a hatch, a door opens as far as it really can — until what it carries would touch the body (the kit inspector's own
     test, STM.fit): that is where it stops when a child opens it */
  if(STM.fit) for(const k in moves){ const mv = moves[k]; if(mv.spin || typeof mv.open !== "number" || mv.parent) continue;
    const D = parts.filter(p => p.move === k), others = parts.filter(p => p.move !== k), ax = mv.axis === "x" ? [1, 0, 0] : mv.axis === "y" ? [0, 1, 0] : Array.isArray(mv.axis) ? mv.axis : [0, 0, 1];
    if(!D.length || D.some(q => STM.fit.hit(q, others))) continue;
    const hits = an => D.some(q => STM.fit.sweep(q, others, mv.origin, ax, [an, an * .5], {step:1.2}));
    let an = mv.open; for(let i = 0; i < 30 && Math.abs(an) > .2 && hits(an); i++) an *= .93;
    if(an !== mv.open) mv.open = an * .96; }
  M.seat({parts}, axles.map((a, i) => "AX" + (i + 1)), {stop:true, gap:1.7}); M.stopRoom(parts, "F");
  return {parts, extras, moves, light:null, size:{w:Lf + t, h:top, d:2 * (hw + 1 + 2 * t)}, cam:{}};
}

/* engraving helpers in the plate frames */
const grille = (u0, u1, y0, y1, n, S) => [{k:"rect", x:u0, y:y0, w:u1 - u0, h:y1 - y0, r:S(1.5)}, ...Array.from({length:n}, (_, i) => { const x = u0 + (u1 - u0) * (i + 1) / (n + 1); return {k:"line", pts:[[x, y0 + S(1.5)], [x, y1 - S(1.5)]], lw:.6}; })];
const winHole = (f, S, m) => { m = m || 4; return f.kind === "down" || f.kind === "up" ? [RR(-(f.vh || 0) - 1, 0, 0, 0, 0)] : []; };
const plateWin = (f, ctx, m, top, bottom) => {   /* a window cut in a sloped or flat plate: along the plate, inset m */
  const {S, vh} = ctx; m = S(m || 4);
  if(f.kind === "slope") return [RR(S(bottom || 3) + ctx.t, -vh + m, f.len - 2 * ctx.t - S((bottom || 3) + (top || 3)), 2 * (vh - m), S(3))];
  if(f.kind === "down" || f.kind === "up") return [RR(-vh + m, f.y0 + S(bottom || 3), 2 * (vh - m), f.y1 - f.y0 - S((bottom || 3) + (top || 3)), S(3))];
  return [RR(f.x0 + m, -vh + m, f.x1 - f.x0 - 2 * m, 2 * (vh - m), S(3))];
};
const tail = (ctx, y, u) => { const {S} = ctx; return [-1, 1].flatMap(sg => [{k:"rect", x:sg * S(u) - S(4), y:S(y) - S(3), w:S(8), h:S(6), r:S(1.5)}, {k:"rect", x:sg * S(u) - S(2.6), y:S(y) - S(1.6), w:S(5.2), h:S(3.2), r:S(1), fill:true}]); };
/* the flat roof plate right under height y (the plates along the profile sit E + t under it): roof things stand ON it, no gap */
const roofOf = (c, y, x0, x1) => c.parts.filter(q => q.rot === H && !q.move && q.pos[1] + q.t <= y + .01 && q.pos[1] > c.yF + 1 &&
  Math.min(...q.outer.map(p => p[0])) <= x0 && Math.max(...q.outer.map(p => p[0])) >= x1).sort((a, b) => b.pos[1] - a.pos[1])[0] || null;
const roofY = (c, y, x0, x1) => { const r = roofOf(c, y, x0, x1); return r ? r.pos[1] + r.t : y; };
/* toothpick dowels (owner's method for layers pressed face to face) through several flat plates at the same spots */
const dowels = (pts, ...ps) => ps.forEach(q => q && pts.forEach(([x, y]) => q.holes.push(circle(x, y, M.TOOTHPICK_HOLE / 2, 12))));
const lightBar = (ctx, x0, w, y0, words) => {   /* a light bar on the roof: two layers, lights engraved, on two toothpicks */
  const {S, t, parts, vh} = ctx, hz = Math.min(S(15), vh - S(2)), roof = roofOf(ctx, y0, S(x0), S(x0 + w)), y = roof ? roof.pos[1] + t : y0;
  parts.push({name:"LB1", outer:RR(S(x0), -hz, S(w), 2 * hz, S(2)), holes:[], t, pos:[0, y, 0], rot:H, mat:"wood2"});
  parts.push({name:"LB2", outer:RR(S(x0 + 1.5), -hz + S(2), S(w - 3), 2 * hz - S(4), S(2.5)), holes:[], t, pos:[0, y + t, 0], rot:H, mat:"wood2",
    marks:[-1, 1].map(k => ({k:"rect", x:S(x0 + 3), y:k > 0 ? S(2) : -hz + S(3.5), w:S(w - 6), h:hz - S(5.5), r:S(1.5), fill:k > 0}))});
  dowels([[S(x0 + w / 2), -hz * .55], [S(x0 + w / 2), hz * .55]], parts[parts.length - 2], parts[parts.length - 1], roof);
  ctx.topY = Math.max(ctx.topY || 0, y + 2 * t);
};

/* ---- the ten cars ---- */
const raceEx = c => Math.min(Math.max(c.S(24), c.S(18) + c.E + M.WOOD + c.t / 2 + .3), c.S(40) - c.E - c.t / 2 - 2.2);   /* its hole in the rear plate keeps 4 mm of wood under it (a small one: in the middle) */   /* height of the race car's exhaust strips */
const SEDAN = [[0, 20], [0, 50], [34, 53], [58, 78], [116, 78], [140, 55], [190, 51], [197, 45], [197, 20]];
const sedanDoors = [
  {pts:[[60, 30], [94, 30], [94, 68], [64, 68], [60, 63]], win:[[65, 50], [90, 50], [90, 65], [66, 65]]},
  {pts:[[102, 30], [134, 30], [134, 47], [120, 62], [102, 62]], win:[[106, 46], [128, 46], [117, 58], [106, 58]]}
];
const sedanSeg = extra => Object.assign({
  0:{marks:(f, c) => [...tail(c, 42, 26), {k:"rect", x:-c.S(9), y:c.S(28), w:c.S(18), h:c.S(6), r:c.S(1)}]},
  1:{move:{key:"trunk", at:"end", open:-1.0}},
  2:{holes:(f, c) => plateWin(f, c, 4)},
  4:{holes:(f, c) => plateWin(f, c, 4)},
  5:{move:{key:"hood", at:"start", open:.9}, marks:(f, c) => [{k:"line", pts:[[c.S(6), -c.S(14)], [f.len - c.S(6), -c.S(14)]], lw:.5}, {k:"line", pts:[[c.S(6), c.S(14)], [f.len - c.S(6), c.S(14)]], lw:.5}]},
  7:{marks:(f, c) => [...grille(-c.S(14), c.S(14), c.S(26), c.S(36), 6, c.S), ...[-1, 1].map(sg => ({k:"circle", x:sg * c.S(24), y:c.S(36), r:c.S(6.5)}))]}
}, extra || {});
const CARS = {
  police:{W:70, prof:SEDAN, axles:[{x:44, r:16}, {x:156, r:16}], doors:sedanDoors.map((d, i) => Object.assign({}, d, {marks:(c, b) => i === 1
      ? [{k:"text", text:c.word("police"), x:(b.xl + b.xh) / 2, y:c.S(39), size:c.S(4.2)}]
      : [{k:"shield", x:(b.xl + b.xh) / 2, y:c.S(40), r:c.S(5)}]})),
    seg:sedanSeg(), bumpF:[16, 10], bumpR:[18, 9], lights:[[24, 36, 4.6]],
    sideMarks:c => [{k:"line", pts:[[c.S(4), c.S(46)], [c.S(58), c.S(46)]], lw:.6}, {k:"line", pts:[[c.S(136), c.S(46)], [c.S(193), c.S(46)]], lw:.6}],
    extra:c => lightBar(c, 80, 14, c.S(78) - c.t, true)},
  taxi:{W:70, prof:SEDAN, axles:[{x:44, r:16}, {x:156, r:16}], doors:sedanDoors.map(d => Object.assign({}, d, {marks:(c, b) => Array.from({length:Math.floor((b.xh - b.xl - c.S(6)) / c.S(4))}, (_, j) => ({k:"rect", x:b.xl + c.S(3) + j * c.S(4), y:c.S(36) + (j % 2) * c.S(4), w:c.S(4), h:c.S(4), fill:true}))})),
    seg:sedanSeg(), bumpF:[16, 10], bumpR:[18, 9], lights:[[24, 36, 4.6]],
    sideMarks:c => [{k:"line", pts:[[c.S(4), c.S(44)], [c.S(58), c.S(44)]], lw:.6}],
    extra:c => {   /* the roof sign */
      /* the base on the roof on two toothpicks; the sign stands in a closed slot of the base with a tab */
      const {S, t, parts} = c, roof = roofOf(c, S(78) - t, S(76), S(100)), y = roof ? roof.pos[1] + t : S(78) - t;
      const base = {name:"TS0", outer:RR(S(76), -S(12), S(24), S(24), S(2)), holes:[rect(S(86.5), -S(5), t, S(10))], t, pos:[0, y, 0], rot:H, mat:"wood2"};
      parts.push(base); dowels([[S(81.3), 0], [S(94.7), 0]], base, roof);
      parts.push({name:"TS", outer:M.union(RR(-S(14), y + t, S(28), S(11), S(3)), rect(-S(5), y, S(10), t)), holes:[], t, pos:[S(86.5), 0, 0], rot:V, mat:"wood2",
        marks:[{k:"text", text:c.word("taxi"), x:0, y:y + t + S(5.5), size:S(5.4)}, {k:"rect", x:-S(12.5), y:y + t + S(1.2), w:S(25), h:S(8.6), r:S(2)}]});
      c.topY = y + t + S(11);
    }},
  ambulance:{W:72, prof:[[0, 20], [0, 96], [146, 96], [164, 70], [192, 64], [197, 58], [197, 20]], axles:[{x:42, r:16}, {x:160, r:16}],
    doors:[{pts:[[116, 42], [143, 42], [143, 76], [116, 76]], win:[[120, 58], [139, 58], [139, 72], [120, 72]]}],   /* under the flat cab roof: room for the hinge rails */
    wins:[[[18, 70], [44, 70], [44, 86], [18, 86]]],
    seg:{0:{move:{key:"hatch", at:"end", open:-1.45}, marks:(f, c) => [...tail(c, 34, 30), {k:"line", pts:[[0, c.S(30)], [0, c.S(88)]], lw:.6},
        ...[-1, 1].flatMap(sg => [{k:"rect", x:sg > 0 ? c.S(5) : -c.S(19), y:c.S(64), w:c.S(14), h:c.S(18), r:c.S(2)}, {k:"rect", x:sg * c.S(3) - c.S(1), y:c.S(54), w:c.S(2), h:c.S(7), r:c.S(1), fill:true}])]},
      1:{marks:(f, c) => [{k:"rect", x:c.S(40), y:-c.S(12), w:c.S(30), h:c.S(24), r:c.S(3)}]},
      2:{holes:(f, c) => plateWin(f, c, 4)},
      5:{marks:(f, c) => [...grille(-c.S(16), c.S(16), c.S(26), c.S(46), 7, c.S)]}},
    bumpF:[15, 10], bumpR:[16, 9], lights:[[26, 48, 5]],
    sideMarks:c => { const {S} = c, cx = S(92), cy = S(74), a = S(4), b = S(12);
      return [{k:"line", pts:[[S(3), S(52)], [S(111), S(52)]], lw:.6}, {k:"line", pts:[[S(3), S(58)], [S(111), S(58)]], lw:.6},
        {k:"text", text:c.word("amb"), x:S(92), y:S(55), size:S(4.2)},
        {k:"poly", pts:[[cx - a, cy - b], [cx + a, cy - b], [cx + a, cy - a], [cx + b, cy - a], [cx + b, cy + a], [cx + a, cy + a], [cx + a, cy + b], [cx - a, cy + b], [cx - a, cy + a], [cx - b, cy + a], [cx - b, cy - a], [cx - a, cy - a]], fill:true}]; },
    extra:c => {
      const {S, t, parts, moves} = c;
      lightBar(c, 128, 12, S(96) - t);
    }},
  bus:{W:76, prof:[[0, 20], [0, 94], [6, 100], [188, 100], [197, 92], [197, 20]], axles:[{x:40, r:15}, {x:150, r:15}],
    doors:[{pts:[[170, 26], [187, 26], [187, 90], [170, 90]], win:[[172.5, 50], [184.5, 50], [184.5, 87], [172.5, 87]]}],
    wins:Array.from({length:6}, (_, i) => [[10 + i * 26, 60], [32 + i * 26, 60], [32 + i * 26, 90], [10 + i * 26, 90]]),
    seg:{0:{marks:(f, c) => [...tail(c, 32, 28), ...grille(-c.S(20), c.S(20), c.S(44), c.S(70), 9, c.S)]},
      2:{marks:(f, c) => [{k:"rect", x:c.S(60), y:-c.S(14), w:c.S(26), h:c.S(28), r:c.S(3)}, {k:"rect", x:c.S(120), y:-c.S(14), w:c.S(26), h:c.S(28), r:c.S(3)}]},
      4:{holes:(f, c) => [RR(-c.vh + c.S(4), c.S(56), 2 * (c.vh - c.S(4)), c.S(30), c.S(4))],
        marks:(f, c) => [{k:"rect", x:-c.S(12), y:c.S(45), w:c.S(24), h:c.S(8), r:c.S(1.5)}, {k:"text", text:c.o.text ? c.o.text.slice(0, 8) : "12", x:0, y:c.S(49), size:c.S(5.2)}, ...grille(-c.S(14), c.S(14), c.S(26), c.S(38), 6, c.S)]}},
    bumpF:[14, 10], bumpR:[15, 9], lights:[[27, 33, 4.5]],
    sideMarks:c => [{k:"line", pts:[[c.S(3), c.S(54)], [c.S(166), c.S(54)]], lw:.7}, {k:"line", pts:[[c.S(3), c.S(56.5)], [c.S(166), c.S(56.5)]], lw:.4}]},
  jeep:{W:74, prof:[[0, 22], [0, 86], [124, 86], [138, 64], [194, 62], [197, 56], [197, 22]], axles:[{x:44, r:19}, {x:156, r:19}], tread:"lug",
    doors:[{pts:[[70, 30], [97, 30], [97, 78], [70, 78]], win:[[74, 58], [93, 58], [93, 74], [74, 74]]},
      {pts:[[105, 30], [130, 30], [130, 58], [118, 74], [105, 74]], win:[[109, 56], [126, 56], [116, 70], [109, 70]]}],
    wins:[[[18, 58], [62, 58], [62, 76], [18, 76]]],
    seg:{0:{move:{key:"hatch", at:"end", open:-1.5}, marks:(f, c) => tail(c, 40, 30)},
      1:{},
      2:{holes:(f, c) => plateWin(f, c, 4)},
      3:{move:{key:"hood", at:"start", open:.85}},
      5:{marks:(f, c) => [...Array.from({length:7}, (_, i) => ({k:"rect", x:-c.S(13) + i * c.S(4), y:c.S(30), w:c.S(2), h:c.S(18), r:c.S(1)})), ...[-1, 1].map(sg => ({k:"circle", x:sg * c.S(25), y:c.S(42), r:c.S(8)}))]}},
    bumpF:[18, 10], bumpR:[19, 9], lights:[[25, 42, 6]],
    sideMarks:c => [{k:"circle", x:c.S(20), y:c.S(50), r:c.S(2.6)}, {k:"line", pts:[[c.S(4), c.S(84)], [c.S(120), c.S(84)]], lw:.4}],
    extra:c => {
      const {S, t, parts, vh} = c, xo = c.cOff - t / 2, ys = Math.min(S(58), S(86) - c.cOff - S(17) - 9);   /* low enough under the hinge to swing up */
      /* the spare wheel on the hatch (the whole back plate, hinged at the top) */
      parts.push({name:"SPW", outer:circle(0, ys, S(17), 44), holes:[], t, pos:[xo, 0, 0], rot:BK, mat:"wheel", move:"hatch",
        marks:[{k:"circle", x:0, y:ys, r:S(14.5)}, ...Array.from({length:16}, (_, j) => { const q = j * PI / 8; return {k:"line", pts:[[Math.cos(q) * S(14.5), ys + Math.sin(q) * S(14.5)], [Math.cos(q) * S(16.5), ys + Math.sin(q) * S(16.5)]], lw:1}; })]});
      parts.push({name:"SPH", outer:circle(0, ys, S(9), 32), holes:[], t, pos:[xo - t, 0, 0], rot:BK, mat:"wood2", move:"hatch", marks:[{k:"circle", x:0, y:ys, r:S(3.5)}]});
      dowels([[-S(5), ys], [S(5), ys]], parts.find(q => q.name === "P0"), parts[parts.length - 2], parts[parts.length - 1]);   /* on two toothpicks through the hatch */
      /* roof rack: two rails, three bars (one-ply strips through rectangular holes of the rails) */
      /* the rails stand on the roof with two tabs each in closed slots of the roof */
      const roof = roofOf(c, S(86) - t, S(10), S(112)), y = roof ? roof.pos[1] + t : S(86) - t, hR = Math.max(S(6), t + 8.6), yb = y + hR / 2, bw = 4;
      const rtabs = [[S(18), S(26)], [S(96), S(104)]];
      [1, -1].forEach(sg => { const pz = sg > 0 ? vh - S(4) - t : -vh + S(4);
        parts.push({name:"RK" + (sg > 0 ? "r" : "l"), outer:M.union([[S(10), y], [S(112), y], [S(112), y + hR / 2], [S(112) - hR, y + hR], [S(10) + hR, y + hR], [S(10), y + hR / 2]], ...(roof ? rtabs.map(([u, v]) => rect(u, y - t, v - u, t)) : [])),
          holes:[S(30), S(60), S(90)].map(x => rect(x - bw / 2 - .1, yb - t / 2 - .1, bw + .2, t + .2)), t, pos:[0, 0, pz], mat:"wood2"});
        if(roof) rtabs.forEach(([u, v]) => roof.holes.push(rect(u, -(pz + t), v - u, t))); });
      [S(30), S(60), S(90)].forEach((x, i) => parts.push(strip("RB" + (i + 1), [x, yb, -vh + S(2)], [x, yb, vh - S(2)], bw, t, "wood2")));
      c.topY = y + hR;
    }},
  pickup:{W:74, prof:[[0, 22], [0, 56], [84, 56], [84, 88], [126, 88], [140, 64], [194, 61], [197, 55], [197, 22]], axles:[{x:44, r:18}, {x:156, r:18}], tread:"lug",
    doors:[{pts:[[98, 32], [124, 32], [124, 62], [112, 79], [98, 79]], win:[[102, 60], [120, 60], [110, 75], [102, 75]]}],
    walls:[{x:84, dt:1, y1:c => c.S(88) - c.E - c.t, holes:c => [RR(-c.S(16), c.S(68), c.S(32), c.S(11), c.S(2))]}],
    seg:{0:{move:{key:"gate", at:"start", open:1.45}, marks:(f, c) => [...tail(c, 46, 28), {k:"text", text:c.o.text ? c.o.text.slice(0, 8) : "4×4", x:0, y:c.S(38), size:c.S(6)}]},
      1:{open:true}, 2:{open:true},
      4:{holes:(f, c) => plateWin(f, c, 4)},
      5:{move:{key:"hood", at:"start", open:.85}},
      7:{marks:(f, c) => [...grille(-c.S(18), c.S(18), c.S(30), c.S(46), 8, c.S)]}},
    bumpF:[17, 10], bumpR:[18, 9], lights:[[25, 40, 5]],
    floorMarks:c => Array.from({length:6}, (_, i) => ({k:"line", pts:[[c.S(8), -c.vh + c.S(5) + i * (2 * c.vh - c.S(10)) / 5], [c.S(80), -c.vh + c.S(5) + i * (2 * c.vh - c.S(10)) / 5]], lw:.5})),
    sideMarks:c => [{k:"circle", x:c.S(74), y:c.S(46), r:c.S(2.6)}]},
  dump:{W:76, prof:[[0, 20], [0, 36], [134, 36], [134, 100], [194, 100], [197, 96], [197, 20]], axles:[{x:44, r:17}, {x:162, r:17}], tread:"lug",
    doors:[{pts:[[148, 48], [186, 48], [186, 92], [148, 92]], win:[[152, 70], [182, 70], [182, 88], [152, 88]]}],
    seg:{1:{tabs:[.4, .78]}, 2:{holes:(f, c) => [RR(-c.S(16), c.S(72), c.S(32), c.S(18), c.S(2))]},
      5:{holes:(f, c) => [RR(-c.vh + c.S(5), c.S(62), 2 * (c.vh - c.S(5)), c.S(28), c.S(4))], marks:(f, c) => [...grille(-c.S(18), c.S(18), c.S(30), c.S(52), 8, c.S)]}},
    bumpF:[15, 12], lights:[[26, 40, 5.5]],
    sideMarks:c => [{k:"rect", x:c.S(98), y:c.S(22), w:c.S(28), h:c.S(11), r:c.S(4)}, {k:"line", pts:[[c.S(102), c.S(27.5)], [c.S(122), c.S(27.5)]], lw:.5}],
    extra:c => {
      const {S, t, parts, moves, hw} = c, y0 = S(36) - t, x0 = S(4), x1 = S(130), hz = hw - t - .5;
      const box = openBox(x0, x1, y0, S(30), hz, t, {move:"bed", frontH:S(40),
        sideMarks:[...Array.from({length:5}, (_, i) => ({k:"line", pts:[[S(10) + i * S(26), y0 + S(3)], [S(10) + i * S(26), y0 + S(27)]], lw:.8}))]});
      /* the bed sits between the truck sides; its floor has a tongue each side at the rear, through the bed side into a round hole
         of an ear on the truck side: the bed turns there */
      const e = box.e, xa = x0 + e + M.TONGUE / 2, ya = y0 + e + t / 2, rT = M.tongueR(t), rk = M.knuckleR(t), slot = rect(x0 + e, y0 + e, M.TONGUE, t);
      /* tipped, the sides' rear bottom corners swing down round the hinge: they are rounded so they stay above the truck's floor */
      const under = parts.some(q => q.name === "P1") ? S(36) - c.E : c.yF + t, rMax = ya - under - .4, PC = window.polygonClipping, cl = q => [[...q, q[0]]];
      const corner = PC && rMax < Math.hypot(xa - x0, ya - y0) ? PC.difference(cl(rect(x0 - 1, y0 - 1, xa - x0 + 1, ya - y0 + 1)), cl(circle(xa, ya, rMax, 40))) : [];
      const trim = q => corner.length ? PC.difference(cl(q), corner).sort((a, b) => b[0].length - a[0].length)[0][0].slice(0, -1) : q;
      box.forEach(p => {
        if(p.name === "XF") p.outer = M.union(p.outer, rect(x0 + e, -hw, M.TONGUE, 2 * hw));
        if(p.name === "XR"){ p.holes.push(slot); p.outer = trim(p.outer); }
        if(p.name === "XL"){ p.holes.push(mx(slot, x1 + x0)); p.outer = mx(trim(mx(p.outer, x1 + x0)), x1 + x0); }
        parts.push(p);
      });
      c.ears.push(M.union(circle(xa, ya, rk, 28), rect(xa - rk, S(36) - 2, 2 * rk, ya - S(36) + 2)));
      c.sideHoles.push(circle(xa, ya, rT, 20));
      moves.bed = {origin:[xa, ya, 0], axis:"z", open:.72};
      c.topY = y0 + S(40);
    }},
  tractor:{W:70, yF:40, prof:[[0, 26], [0, 60], [16, 60], [16, 116], [92, 116], [92, 76], [194, 73], [197, 68], [197, 26]], axles:[{x:50, r:30, thru:true}, {x:162, r:17}], tread:"lug",
    doors:[{pts:[[30, 77], [78, 77], [78, 108], [30, 108]], win:[[34, 81], [74, 81], [74, 104], [34, 104]]}],   /* above the rear fender: its running board clears the fender */
    seg:{0:{marks:(f, c) => [...tail(c, 50, 24), {k:"rect", x:-c.S(6), y:c.S(30), w:c.S(12), h:c.S(8), r:c.S(2)}]},
      2:{holes:(f, c) => [RR(-c.vh + c.S(5), c.S(72), 2 * (c.vh - c.S(5)), c.S(36), c.S(3))]},
      4:{holes:(f, c) => [RR(-c.vh + c.S(5), c.S(82), 2 * (c.vh - c.S(5)), c.S(28), c.S(3))]},
      5:{move:{key:"hood", at:"start", open:.8}, holes:(f, c) => { const u = (c.S(150) - f.A[0]) / f.d[0]; return [rect(u - c.t / 2 - .3, -3.3, c.t + .6, 6.6)]; },
        marks:(f, c) => Array.from({length:6}, (_, i) => ({k:"line", pts:[[c.S(40) + i * c.S(6), -c.S(12)], [c.S(40) + i * c.S(6), c.S(12)]], lw:.7}))},
      7:{marks:(f, c) => [...grille(-c.S(16), c.S(16), c.S(30), c.S(64), 9, c.S)]}},
    bumpF:[22, 9], lights:[[21, 58, 4.8]],
    sideMarks:c => [...Array.from({length:6}, (_, i) => ({k:"line", pts:[[c.S(110) + i * c.S(6), c.S(58)], [c.S(110) + i * c.S(6), c.S(68)]], lw:.8})),
      {k:"text", text:c.o.text ? c.o.text.slice(0, 8) : "KARLO", x:c.S(130), y:c.S(48), size:c.S(6.5)}],
    extra:c => {
      const {S, t, parts, hw} = c, yh = S(76) + (S(73) - S(76)) * (S(150) - S(92)) / (S(194) - S(92));   /* the hood line at the exhaust */
      parts.push({name:"EX", outer:RR(-3, yh - c.cOff - t, 6, S(108) - yh + c.cOff + t, 1.5), holes:[], t, pos:[S(150) - t / 2, 0, 0], rot:V, mat:"wood2", move:"hood"});
      /* fenders over the big rear wheels: flat on the sides, each on three toothpicks (places clear of the side's own holes) */
      const w = Math.max(S(4), 5.1), r0 = S(30) + Math.max(S(1.4), .9), rm = r0 + w / 2, rail = parts.find(q => q.name === "KD0br"), ro = ringSector(S(50), S(30), r0, r0 + w, .25, PI - .25, 24);
      const yr = rail ? rail.pos[1] - .3 : 1e4, fo = S(30) + r0 + w > yr ? M.cut(ro, rect(-1e3, yr, 2e3, 1e3)) : ro;   /* a small one stays under the running board */
      const far = p => p[1] + 2.4 < yr && c.sideHoles.every(h => !M.meet(h, circle(p[0], p[1], 2.6, 12)));
      const spots = [.55, PI / 2, PI - .55].map(a0 => [0, .08, -.08, .16, -.16, .24, -.24, .32, -.32, .4, -.4].map(d => [S(50) + Math.cos(a0 + d) * rm, S(30) + Math.sin(a0 + d) * rm]).find(far)).filter(Boolean);
      [1, -1].forEach(sg => { parts.push({name:"FD" + (sg > 0 ? "r" : "l"), outer:fo, holes:[], t, pos:[0, 0, sg > 0 ? hw : -hw - t], mat:"wood2"}); dowels(spots, parts[parts.length - 1]); });
      dowels(spots, {holes:c.sideHoles});
    }},
  race:{W:76, prof:[[0, 18], [0, 40], [54, 44], [74, 60], [108, 60], [138, 44], [194, 36], [197, 32], [197, 18]], axles:[{x:40, r:15}, {x:160, r:15}],
    doors:[{pts:[[74, 24], [114, 24], [114, 44], [106, 52], [80, 52], [74, 46]], win:[[80, 40], [108, 40], [102, 48], [82, 48]],
      marks:(c, b) => [{k:"circle", x:(b.xl + b.xh) / 2, y:c.S(32), r:c.S(6.5)}, {k:"text", text:c.o.text ? c.o.text.slice(0, 2) : "7", x:(b.xl + b.xh) / 2, y:c.S(32), size:c.S(7)}]}],
    seg:{0:{marks:(f, c) => tail(c, 32, 28), holes:(f, c) => [1, -1].map(sg => rect(sg * c.S(16) - 3.3, raceEx(c) - c.t / 2 - .2, 6.6, c.t + .4))}, 2:{holes:(f, c) => plateWin(f, c, 5)}, 4:{holes:(f, c) => plateWin(f, c, 4)},
      5:{move:{key:"hood", at:"start", open:.7}, marks:(f, c) => [{k:"line", pts:[[c.S(4), -c.S(5)], [f.len - c.S(4), -c.S(5)]], lw:2.2}, {k:"line", pts:[[c.S(4), c.S(5)], [f.len - c.S(4), c.S(5)]], lw:2.2}]}},
    bumpF:[14, 8],
    sideMarks:c => [{k:"line", pts:[[c.S(3), c.S(36)], [c.S(70), c.S(36)]], lw:1.6}, {k:"line", pts:[[c.S(118), c.S(36)], [c.S(194), c.S(32)]], lw:1.6}],
    extra:c => {
      const {S, t, parts, hw} = c, P0 = parts.find(q => q.name === "P0"), yT = P0 ? Math.max(...P0.outer.map(q => q[1])) : 0;
      /* a small one has a low rear plate: the exhausts' holes become open notches, closed by the deck above them */
      if(P0 && raceEx(c) + t / 2 + 1.8 > yT){ P0.holes = []; [1, -1].forEach(sg => { P0.outer = M.cut(P0.outer, rect(sg * S(16) - 3.3, raceEx(c) - t / 2 - .2, 6.6, 99)); }); }
      /* the spoiler: each post stands with a tab in a closed slot of the deck, the wing sits on the posts' tabs */
      const l = Math.hypot(54, 4), P = (u, o) => [54 / l * u + 4 / l * o, S(40) + 4 / l * u - 54 / l * o], E = c.E, P1 = parts.find(q => q.name === "P1"), u0 = E + t + 2.2, u1 = u0 + Math.max(S(6), 4), v0 = S(6), v1 = v0 + Math.max(S(6), 4);
      const post = [P(Math.max(S(6), E + t + .3), E), P(u0, E), P(u0, E + t), P(u1, E + t), P(u1, E), P(Math.max(S(16), u1 + 1), E), [S(14), S(60)], [v1, S(60)], [v1, S(60) + t], [v0, S(60) + t], [v0, S(60)], [S(4), S(60)]];
      [1, -1].forEach(sg => { const z = sg > 0 ? S(12) : -S(12) - t; parts.push({name:"WS" + (sg > 0 ? "r" : "l"), outer:post.map(q => q.slice()), holes:[], t, pos:[0, 0, z], mat:"wood2"}); if(P1) P1.holes.push(rect(u0, -z - t, u1 - u0, t)); });
      parts.push({name:"WG", outer:RR(-S(2), -hw - S(2), S(24), 2 * hw + S(4), S(3)), holes:[S(12), -S(12) - t].map(z => rect(v0, -z - t, v1 - v0, t)), t, pos:[0, S(60), 0], rot:H, mat:"wood2",
        marks:[{k:"line", pts:[[S(2), -hw], [S(2), hw]], lw:.5}]});
      [1, -1].forEach(sg => { const y = raceEx(c), z = sg * S(16);   /* exhausts: strips through the back plate, glued */
        parts.push({name:"EX" + (sg > 0 ? "r" : "l"), outer:rect(-S(6), -z - 3, S(6) + c.E + t, 6), holes:[], t, pos:[0, y - t / 2, 0], rot:H, mat:"wood2"}); });
      c.topY = S(60) + t;
    }}
};
function car(o){
  const ty = o.type === "fire" || !CARS[o.type] && !["sedan"].includes(o.type) ? null : (CARS[o.type] || CARS.taxi);
  if(!ty) return STM.fire(Object.assign({}, o, {type:"fire"}));
  return kitCar(o, ty);
}

/* ============================ TWO WHEELS (motorcycles and bicycles) ============================ */
/* frames: two mirrored side plates with the rear wheel between them, joined by spacers through slots;
   the fork (two plates outside the frames, crowns, handlebar, lamp, front fender, front wheel) turns on the head axis */
function twoWheel(o, sp){
  const t = +o.ply || 3, s = o.L / 200, S = v => v * s, SP = pts => pts.map(([x, y]) => [S(x), S(y)]);
  const parts = [], moves = {}, extras = [];
  const r = S(sp.r), rf = S(sp.rf || sp.r), R = [S(sp.xr), r];
  const rake = sp.rake * PI / 180, ax = [-Math.sin(rake), Math.cos(rake)], nx = [ax[1], -ax[0]];
  const F = [S(sp.xf), rf], H2 = [F[0] + ax[0] * S(sp.fl), F[1] + ax[1] * S(sp.fl)], H1 = [H2[0] + ax[0] * S(sp.hl), H2[1] + ax[1] * S(sp.hl)];
  const wl = sp.wl || (sp.fat ? 2 : 1), wt = wl * t;   /* wheel layers (bicycles: 2, a fat bike 3 — pressed together on the square axle strip) and thickness */
  const z1 = wt / 2 + 1, z2 = z1 + t;                  /* frames: z1..z2 each side (the gap lets the steering strip turn) */
  const WALL = 4;                                      /* 4 mm of wood round every hole */

  /* ---- plywood shafts: no cylinders. A shaft is a strip of one layer (w × t); what turns with it has a rectangular
     hole that fits the strip, what it turns in has a round hole (the box-lid hinge) ---- */
  const AW = 6, LW = 5, CW = 4;                         /* loaded shafts 6 mm, light ones 5 mm, the steering strip 4 mm */
  const half = w => Math.hypot(w, t) / 2;               /* half the diagonal of the strip's cross-section */
  const rr0 = w => half(w) + .3;                         /* the round hole it turns in */
  const sqH = (cx, cy, w) => rect(cx - w / 2, cy - t / 2, w, t);
  const rdH = (cx, cy, w) => circle(cx, cy, rr0(w), 22);
  const bossR = w => half(w) + WALL, rbossR = w => rr0(w) + WALL;
  /* the steering turns to ±LOCK. The bearing plates on the frames are round (radius rho), so whatever turns round them keeps the
     same distance; the fork legs stand so far out that, turned, their inner faces still clear the frames and the bearings */
  const LOCK = .55, fwv = S(sp.fw || 3.4), rho = Math.max(z2 + S(1), rbossR(CW));
  const zf = Math.max(z2 + .8, wt / 2 + t + .3, t / 2 + WALL + .2, (z2 + .4 + fwv * Math.sin(LOCK)) / Math.cos(LOCK), rho + .5), zf2 = zf + t;
  /* a strip across the model (along z) at x, y, from za to zb: a plate in the XZ plane, its section w (x) × t (y) */
  const shaftZ = (name, x, y, za, zb, w, move) => ({name, outer:rect(x - w / 2, -zb, w, zb - za), holes:[], t, pos:[0, y - t / 2, 0], rot:H, mat:"wood2", move});
  /* a strip in the XY plane from a to b, w wide */
  const strip = (a, b, w) => { const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d) || 1, n = [-d[1] / L * w / 2, d[0] / L * w / 2];
    return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]]; };
  const area = p => { let A = 0; p.forEach((q, i) => { const w = p[(i + 1) % p.length]; A += q[0] * w[1] - w[0] * q[1]; }); return Math.abs(A / 2); };
  /* the outline grown by round bosses (x, y, radius) where a hole needs wood round it; keeps the outline's own holes */
  const grow = (outer, cs, hs) => {
    const PC = window.polygonClipping, close = p => [...p, p[0]];
    if(!PC || !cs.length) return {outer, holes:hs || []};
    const u = PC.union([close(outer), ...(hs || []).map(close)], ...cs.map(([x, y, rr]) => [close(circle(x, y, rr, 28))]));
    const big = u.map(pg => pg.map(ring => ring.slice(0, -1))).sort((a, b) => area(b[0]) - area(a[0]))[0];
    return {outer:big[0], holes:big.slice(1).filter(h => area(h) > 25)};   /* slivers too small to cut stay wood */
  };
  /* windows in a cast wheel: n capsules between ri and ro, rad wide, kept clear of the hub round the axle strip */
  const castWin = (rr, n, ri, ro, rad) => { ri = Math.max(ri, bossR(AW) + rad); ro = Math.min(ro, rr - WALL - rad); if(ro - ri < S(1)) return [];
    return Array.from({length:n}, (_, i) => { const q = i * 2 * PI / n; return capsule([Math.cos(q) * ri, Math.sin(q) * ri], [Math.cos(q) * ro, Math.sin(q) * ro], rad); }); };
  const gearR = v => Math.max(v, bossR(AW) + 1.4);
  const ctx = {o, t, s, S, SP, R, F, H1, H2, ax, r, rf, z1, z2, zf, zf2, parts, moves, extras, word:k => word(k, o),
    AW, LW, CW, WALL, half, rr0, sqH, rdH, bossR, rbossR, shaftZ, strip, grow, castWin};

  /* ---- the frame outline ---- */
  const Bs = (sp.pedals || []).map(bb => SP([bb])[0]);
  let P = sp.stand ? SP([sp.stand])[0] : null;
  /* the stand pivot keeps clear of the crank (both turn on round hubs, see seat()): it slides back along the chain stay */
  if(P) Bs.forEach(B => { const need = half(AW + 1.2) + half(LW) + 4.5 + Math.min(WALL, 2) + .1, d = Math.hypot(P[0] - B[0], P[1] - B[1]);
    if(d < need){ const q = Math.hypot(R[0] - B[0], R[1] - B[1]) || 1; P = [B[0] + (R[0] - B[0]) / q * need, B[1] + (R[1] - B[1]) / q * need]; } });
  const h5 = S(5.2), sh5 = Math.min(S(1.5), 1.5);      /* a spacer's tab and its shoulders above and below */
  /* a spacer never sits on the crank: it moves up along the seat tube */
  const spacers = (sp.spacers || []).map(k => typeof k === "string" ? SP([sp.pts[k]])[0] : SP([k])[0]).map(p => {
    const B = Bs.find(b => Math.hypot(b[0] - p[0], b[1] - p[1]) < rbossR(AW) + Math.hypot(t, h5) / 2);
    if(!B) return p;
    const As = Object.keys(sp.pts || {}).filter(k => /^A/.test(k)).map(k => SP([sp.pts[k]])[0]).sort((a, b) => Math.hypot(a[0] - B[0], a[1] - B[1]) - Math.hypot(b[0] - B[0], b[1] - B[1]));
    const A = As[0] || [B[0], B[1] + 1], d = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1, k = rr0(AW) + WALL + h5 / 2 + .5;
    return [B[0] + (A[0] - B[0]) / d * k, B[1] + (A[1] - B[1]) / d * k];
  });
  let frame, holes = [];
  if(sp.tubes){
    const PC = window.polygonClipping, pt = k => typeof k === "string" ? ({R, F, H1, H2}[k] || SP([sp.pts[k]])[0]) : SP([k])[0];
    const polys = sp.tubes.map(([a, b, w]) => [[...capsule(pt(a), pt(b), Math.max(S(w || 3.6), 4.2) / 2), capsule(pt(a), pt(b), Math.max(S(w || 3.6), 4.2) / 2)[0]]]);   /* a tube never thinner than 4 mm */
    (sp.joints || []).forEach(([k, rr]) => { const c = circle(...pt(k), S(rr), 24); polys.push([[...c, c[0]]]); });
    const u = PC ? PC.union(...polys) : [polys[0]];
    const big = u.map(pg => pg.map(ring => ring.slice(0, -1))).sort((a, b) => area(b[0]) - area(a[0]))[0];
    frame = big[0]; holes = big.slice(1);
  }else frame = smooth(SP(sp.body), sp.smooth === undefined ? 2 : sp.smooth);
  /* wood round the rear axle, the crank axle, the stand pivot and the spacer slots */
  const bosses = [[...R, rbossR(AW)], ...Bs.map(b => [...b, rbossR(AW)]), ...(P ? [[...P, rbossR(LW)]] : []), ...spacers.map(([x, y]) => [x, y, Math.hypot(t, h5) / 2 + WALL])];
  ({outer:frame, holes} = grow(frame, bosses, holes));
  const openings = holes.slice();                      /* the frame's own windows (the main triangle) before the axle holes */
  holes.push(rdH(...R, AW));
  Bs.forEach(b => holes.push(rdH(...b, AW)));
  if(P) holes.push(rdH(...P, LW));
  /* spacers between the frames: small plates across, their tabs through slots in both frames */
  spacers.forEach(([x, y], i) => {
    const h = h5;
    holes.push(rect(x - t / 2, y - h / 2, t, h));
    parts.push({name:"SP" + i, outer:[[-z1, y - h / 2 - sh5], [z1, y - h / 2 - sh5], [z1, y - h / 2], [z2, y - h / 2], [z2, y + h / 2], [z1, y + h / 2], [z1, y + h / 2 + sh5], [-z1, y + h / 2 + sh5], [-z1, y + h / 2], [-z2, y + h / 2], [-z2, y - h / 2], [-z1, y - h / 2]],
      holes:[], t, pos:[x - t / 2, 0, 0], rot:V, mat:"wood2"});
  });
  /* «корпус» (owner: «добавить корпуса велосипеду»): a FRAME BAG — a panel in the middle between the two frames filling the
     main triangle; both spacers pass through rectangular holes in it (drawn FIT_PRESS smaller: a press fit), so it is held
     at two points, no glue; it keeps clear of what turns in the gap (crank axle, stand pivot, rear wheel, steering strip) */
  if(sp.bag && spacers.length >= 2 && window.polygonClipping){
    const PC = window.polygonClipping, cl = p => [[...p, p[0]]], FP = M.FIT_PRESS, h = h5, hy = h / 2 + sh5;
    /* the main triangle = the biggest window clear of the rear wheel; a step-through frame has none: the bag then spans
       the seat tube and the down tube (the hull of the spacers and the seat-tube top) */
    const nearW = q => q.some(([x, y]) => Math.hypot(x - R[0], y - R[1]) < r + 2);
    const tri = openings.filter(q => !nearW(q) && area(q) > 400).sort((a, b) => area(b) - area(a))[0];
    const boxes = spacers.map(([x, y]) => RR(x - t / 2 - WALL, y - hy - WALL, t + 2 * WALL, 2 * hy + 2 * WALL, 2));
    const A = sp.pts && sp.pts.A ? SP([sp.pts.A])[0] : null;
    const base = hull([...(tri || []), ...boxes.flat(), ...(!tri && A ? circle(...A, WALL + 1, 12) : [])]);
    if(area(base) > 400){
      let g = PC.union(cl(base), ...boxes.map(cl));
      const free = [circle(...R, r + 2, 40), ...Bs.map(b => circle(...b, rr0(AW) + 1.2, 22)), ...(P ? [circle(...P, rr0(LW) + 1.2, 20)] : []), strip(H1, H2, 2 * (half(CW) + 2))];
      g = PC.difference(g, ...free.map(cl));
      const pcs = g.map(pg => pg.map(ring => ring.slice(0, -1))).sort((a, b) => area(b[0]) - area(a[0]));
      const inBag = (pg, [x, y]) => { const P0 = [x, y]; let c = false; const q = pg[0]; for(let i = 0, j = q.length - 1; i < q.length; j = i++){ const [xi, yi] = q[i], [xj, yj] = q[j];
        if((yi > P0[1]) !== (yj > P0[1]) && P0[0] < (xj - xi) * (P0[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
      const best = pcs[0];
      if(best && spacers.every(p => inBag(best, p))){
        const bh = spacers.map(([x, y]) => rect(x - t / 2 + FP, y - hy + FP, t - 2 * FP, 2 * hy - 2 * FP));
        parts.push({name:"BG", outer:best[0], holes:[...best.slice(1).filter(q => area(q) > 25), ...bh], t, pos:[0, 0, -t / 2], mat:"wood2", marks:[]});
      }
    }
  }
  const fMarks = sp.frameMarks ? sp.frameMarks(ctx) : [];
  const Lm = S(400);
  const FRp = {name:"FR", outer:frame, holes, t, pos:[0, 0, z1], mat:"wood", marks:fMarks};
  const FLp = {name:"FL", outer:mx(frame, Lm), holes:holes.map(h => mx(h, Lm)), t, pos:[Lm, 0, -z1], rot:FLIP, mat:"wood", marks:mxMarks(fMarks, Lm)};
  parts.push(FRp, FLp);
  ctx.frame = frame;
  ctx.frameHole = h => { FRp.holes.push(h); FLp.holes.push(mx(h, Lm)); };
  /* a strip across both frames (w × t at x, y): its hole, and WALL of wood round it — where the frame is too thin there it gets a round boss */
  let wins = openings.slice();                         /* the frame's windows stand first in its list of holes */
  ctx.pinHole = (x, y, w) => { const n = wins.length, g = grow(FRp.outer, [[x, y, half(w) + WALL]], wins); wins = g.holes; FRp.outer = g.outer; FRp.holes = [...wins, ...FRp.holes.slice(n)];
    FLp.outer = mx(FRp.outer, Lm); FLp.holes = FRp.holes.map(h => mx(h, Lm)); ctx.frame = FRp.outer; ctx.frameHole(sqH(x, y, w)); };
  /* x of a strip hole (w × t at y), slid along a little so it keeps WALL from the frame's other holes */
  ctx.slide = (x, y, w) => { const bbx = h => { const xs = h.map(q => q[0]), ys = h.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const ok = x => FRp.holes.slice(wins.length).every(h => { const [a, b, c, d] = bbx(h), gx = Math.max(a - x - w / 2, x - w / 2 - c, 0), gy = Math.max(b - y - t / 2, y - t / 2 - d, 0); return Math.hypot(gx, gy) >= WALL; });
    return x + ([0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2, 3, -3, 4, -4].find(k => ok(x + k)) || 0); };

  /* ---- wheels: a rectangular hole on the axle strip ---- */
  const wheel = (name, c, rr, z, key) => {
    const m = [], hs = [sqH(0, 0, AW)];
    if(sp.spokes){   /* a bicycle wheel: the spokes are what is left between the cut windows */
      /* spokes and the tyre ring stay at least 4 mm wide, whatever the scale: thinner wood burns or breaks under the laser */
      let n = sp.spokes; const r0 = Math.max(S(5), rr * .2, bossR(AW) - S(1)), r1 = rr - Math.max(S(sp.tyre || 3.4), 4), gap = Math.max(S(1.1), 2) / 2;
      /* each spoke at least WALL wide at the inner radius (it only widens outwards) */
      const ri = r0 + S(1), da = Math.max(gap / r1 * 2 + S(.9) / r0, WALL / 2 / ri);
      /* a small wheel gets fewer spokes: a window between two of them is at least 3 mm wide (else it was a slit, or the wheel stayed a blank disc) */
      while(n > 5 && (2 * PI / n - 2 * da) * (ri + r1) / 2 < 3.2) n--;
      if(r1 - r0 > S(3) && 2 * PI / n - 2 * da > .05) for(let i = 0; i < n; i++) hs.push(ringSector(0, 0, ri, r1, i * 2 * PI / n + da, (i + 1) * 2 * PI / n - da, 10));
      m.push({k:"circle", x:0, y:0, r:rr - S(1)});
    }else{
      m.push({k:"circle", x:0, y:0, r:rr - S(3.4)}, {k:"circle", x:0, y:0, r:Math.max(rr * .32, bossR(AW))});
      hs.push(...castWin(rr, sp.cast || 5, rr * .42, rr - S(6.5), S(2.6)));
    }
    const tr = sp.knobby ? 22 : 30;
    for(let i = 0; i < tr; i++){ const q = i * 2 * PI / tr, a = rr - S(sp.knobby ? 2.8 : 1.6); m.push({k:"line", pts:[[Math.cos(q) * a, Math.sin(q) * a], [Math.cos(q) * (rr - S(.5)), Math.sin(q) * (rr - S(.5))]], lw:sp.knobby ? 1.4 : .5}); }
    for(let l = 0; l < wl; l++) parts.push({name:name + l, outer:circle(0, 0, rr, 56), holes:hs, t, pos:[c[0], c[1], z - wt / 2 + l * t], mat:"wheel", marks:m, move:key});
  };
  wheel("WR", R, r, 0, "spinR");
  moves.spinR = {origin:[R[0], R[1], 0], axis:"z", spin:true};
  const zc = z2 + .6, chain = Bs.length && !sp.noChain;
  /* the rear axle strip turns with the wheel, in round holes of both frames; BMX pegs sit on its ends */
  const pegZr = chain ? zc + t + .3 : z2 + .3, pegZf = zf2 + .3;
  const rearHalf = sp.rearZ ? S(sp.rearZ) + t + 2 : sp.pegs ? pegZr + 2 * t + 1 : Math.max(z2 + 3, chain ? zc + t + 1 : 0);
  parts.push(shaftZ("AXR", ...R, -rearHalf, rearHalf, AW, "spinR"));

  /* ---- the fork, turning on the head axis ----
     Everything that turns with the handlebar is placed so that it really clears what stands still (the frames, the bearing
     plates) at every angle up to the steering lock (STM.fit, the kit inspector's own test) — the lock is where the fork would
     touch the frame. The bearing plates are round, the fork legs stand outside the frames far enough to turn. */
  const steer = "steer", FIT = STM.fit, axO = [H2[0], H2[1], 0], axV = [ax[0], ax[1], 0], TURN = [0, LOCK, -LOCK, LOCK / 2, -LOCK / 2];
  moves[steer] = {origin:axO, axis:axV, open:LOCK};
  const at = v => [H2[0] + ax[0] * v, H2[1] + ax[1] * v];
  const ua = (u, v) => [H2[0] + ax[0] * v + nx[0] * u, H2[1] + ax[1] * v + nx[1] * u];   /* u in front of the axis, v along it */
  const inside = (p, poly) => { let c = false; for(let i = 0, j = poly.length - 1; i < poly.length; j = i++){ const a = poly[i], b = poly[j];
    if((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const edgeD = (P, [x, y]) => { let d = 1e9; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [ax0, ay0] = P[j], [bx0, by0] = P[i], dx = bx0 - ax0, dy = by0 - ay0, l = dx * dx + dy * dy || 1,
    k = Math.max(0, Math.min(1, ((x - ax0) * dx + (y - ay0) * dy) / l)); d = Math.min(d, Math.hypot(x - ax0 - k * dx, y - ay0 - k * dy)); } return d; };
  const still = [FRp, FLp];                                         /* what the fork turns next to (the bearing plates join below) */
  const turns = q => FIT.sweep(q, still, axO, axV, TURN, {m:.05, step:1});   /* stricter than the inspector: a sure clearance */
  const PERP = [-PI / 2, 0, rake], FACE = [0, PI / 2, rake];         /* plates across the axis (crowns, bearings) / facing forward along it (lamp) */
  /* where the head axis leaves the frame: the bearing plates sit there, the crowns just outside them */
  const hw = Math.max(S(5), bossR(CW), rbossR(CW), fwv + WALL + .2), hzC = zf2 + WALL;
  let sBot = 0, sTop = S(sp.hl);
  { const ov = q => Math.min(q[1], S(sp.hl)) - Math.max(q[0], 0); let best = null, run = null;
    for(let v = -S(sp.fl) * .9; v <= S(sp.hl) + S(30); v += .25){
      if(inside(at(v), frame)){ if(!run) run = [v, v]; else run[1] = v; }
      else if(run){ if(!best || ov(run) > ov(best)) best = run; run = null; } }
    if(run && (!best || ov(run) > ov(best))) best = run;
    if(best){ sBot = best[0]; sTop = best[1]; } }
  /* a bearing face at v must be clear of the frame (both faces of the plate are tried) */
  const any = v => { for(let u = -rho; u <= rho + .01; u += .5){ const p = ua(u, v); if(inside(p, frame) || edgeD(frame, p) < .3) return true; } return false; };
  for(let k = 0; k < S(30) / .25 && (any(sTop + .3) || any(sTop + .3 + t)); k++) sTop += .25;
  for(let k = 0; k < S(30) / .25 && (any(sBot - .3) || any(sBot - .3 - t)); k++) sBot -= .25;
  const across = (name, v, outer, hs, move) => { const p = at(v); return {name, outer, holes:hs, t, pos:[p[0], p[1], 0], rot:PERP, rotOrder:"ZYX", mat:"wood2", move}; };
  const bearing = (name, v) => across(name, v, circle(0, 0, rho, 32), [rdH(0, 0, CW)]);
  const HDt = bearing("HDt", sTop + .3); parts.push(HDt); still.push(HDt);
  const bBot = sBot - .3 - t, HDb = bearing("HDb", bBot); still.push(HDb);
  /* the front fender (if any) sits this far from the wheel axle */
  const fG = S(2.5), fW = sp.fenders ? S(sp.fenders) : 0, fTop = sp.fenders ? rf + fG + fW + .8 : rf + 1.5;

  /* ---- the lamp (and what else hangs in front of the head): a bracket strip LB parallel to the axis, in the middle plane, pressed
     into a closed slot of the top crown; lugs of it go forward through closed slots of the lamp (and of a windscreen). The lamp faces
     forward along the fork. Bracket and lamp move forward until, turned, they clear the frames and the bearing plates. ---- */
  const lugH = 4;
  let mount = null;
  const lbPoly = (uB, lugs, vA, vB) => {   /* the bracket in (u, v): its strip from vA to vB, lugs [v0, v1, uEnd] forward */
    const ul = uB - LW / 2, ur = uB + LW / 2, P = [[ul, vA], [ur, vA]];
    lugs.slice().sort((a, b) => a[0] - b[0]).forEach(([v0, v1, ue]) => P.push([ur, v0], [ue, v0], [ue, v1], [ur, v1]));
    P.push([ur, vB], [ul, vB]); return P.map(([u, v]) => ua(u, v)); };
  const lampPart = (uL, vL, lr) => { const p = ua(uL, vL); return {name:"LP", outer:circle(0, 0, lr, 30), holes:[rect(-t / 2, -lugH / 2, t, lugH)], t, pos:[p[0], p[1], 0], rot:FACE, rotOrder:"ZYX", mat:"wood2", move:steer,
    marks:[{k:"circle", x:0, y:0, r:lr * .78}, {k:"circle", x:0, y:0, r:lr * .5}]}; };
  const lampAt = (cT0, uB0) => {
    const lr = Math.max(S(sp.lamp[2]), lugH / 2 + WALL + .5), lp = [H1[0] + S(sp.lamp[0]), H1[1] + S(sp.lamp[1])];
    const vL0 = (lp[0] - H2[0]) * ax[0] + (lp[1] - H2[1]) * ax[1];
    mount = null;
    search: for(const dv of [0, 2, 4, 6, -2, -4, 8, 10, 12]){
      const vL = Math.min(vL0 + dv, cT0 + t + lr - lugH);   /* the lamp's lug stays below the top of the crown */
      for(let k = 0; k < 60; k++){
        const uB = uB0 + k * .5, uL = uB + LW / 2 + WALL + .6, LP = lampPart(uL, vL, lr);
        const LB = {name:"LB", outer:lbPoly(uB, [[vL - lugH / 2, vL + lugH / 2, uL + t + 1]], Math.min(vL - lugH / 2, cT0), cT0 + t), holes:[], t, pos:[0, 0, -t / 2], mat:"wood2", move:steer};
        if(!turns(LP) && !turns(LB)){ mount = {uB, uL, vL, lr, LP, LB, lugs:[[vL - lugH / 2, vL + lugH / 2, uL + t + 1]]}; break search; }
      }
    }
  };
  /* a crown: the steering strip's square hole, the legs' slots and, on the top one, the bracket's slot in a nose forward */
  const legSlots = [-1, 1].map(sg => rect(-fwv - .15, sg > 0 ? -zf2 - .15 : zf - .15, 2 * fwv + .3, t + .3));
  /* the handlebar's foot: a tab hbT wide in a closed slot of the top crown, right behind the steering strip */
  const hbT = Math.min(12, 2 * S(5), 2 * (zf - 2.3)), hbU = -(CW / 2 + 1.8 + t);
  const crownOut = (nose, foot) => { let base = RR(-hw - .5, -hzC - .5, 2 * hw + 1, 2 * hzC + 1, Math.min(S(3), 1.5));
    if(!window.polygonClipping) return base;
    const cl = p => [[...p, p[0]]];
    if(foot) base = window.polygonClipping.union(cl(base), cl(RR(hbU - 1.8, -(hbT / 2 + 2), -hbU, hbT + 4, 1)))[0][0].slice(0, -1);
    if(!nose) return base;
    const u = window.polygonClipping.union(cl(base), cl(RR(0, -(t / 2 + WALL), nose, 2 * (t / 2 + WALL), 2)));
    return u[0][0].slice(0, -1); };
  const crown = (name, v, top) => across(name, v, crownOut(top && mount ? mount.uB + LW / 2 + WALL : 0, top),
    [sqH(0, 0, CW), ...legSlots, ...(top ? [rect(hbU, -hbT / 2, t, hbT)] : []), ...(top && mount ? [rect(mount.uB - LW / 2, -t / 2, LW, t)] : [])], steer);
  /* the top crown and the lamp bracket through it are placed together: the crown goes up until it clears, the bracket forward */
  let cTop = sTop + .3 + t + .5;
  const lift = () => { for(let k = 0; k < 120 && turns(crown("CT", cTop, true)); k++) cTop += .25; };
  lift();
  if(sp.lamp) for(let i = 0, uB = rho + .6 + LW / 2; i < 4; i++){ const c0 = cTop; lampAt(cTop, uB); if(!mount) break; uB = mount.uB; lift(); if(cTop === c0) break; }
  parts.push(crown("CT", cTop, true));
  /* below the head only if it clears the front wheel (and its fender) */
  let cBot = bBot - .5 - t;
  for(let k = 0; k < 120 && turns(crown("CB", cBot)); k++) cBot -= .25;
  const low = cBot + S(sp.fl) >= fTop && bBot + S(sp.fl) >= fTop + .5;
  if(low){ parts.push(HDb, crown("CB", cBot)); } else still.pop();
  /* the steering strip, through the rectangular holes of the crowns and the round holes of the bearing plates
     (no bearing below: the strip hangs down between the frames, above the fender) */
  const vS = low ? cBot : Math.max(sBot, fTop - S(sp.fl));
  parts.push({name:"STC", outer:strip(at(vS), at(cTop + t), CW), holes:[], t, pos:[0, 0, -t / 2], mat:"wood2", move:steer});
  /* the fork legs: from the front axle up through the crowns, flush with the top crown */
  /* .6 mm wider on each side below the lower crown: the crown goes down to this step */
  const legS = strip(F, at(cTop + t), 2 * fwv), legW = strip(F, at(cBot), 2 * fwv + 1.2), legN = strip(at(cBot), at(cTop + t), 2 * fwv);
  const forkLeg = grow(low ? [legW[0], legW[1], legN[0], legN[1], legN[2], legN[3], legW[2], legW[3]] : legS, [[...F, fwv], [...F, rbossR(AW)]]);
  [1, -1].forEach(sg => parts.push({name:"FK" + (sg > 0 ? "r" : "l"), outer:forkLeg.outer, holes:[...forkLeg.holes, rdH(...F, AW)], t, pos:[0, 0, sg > 0 ? zf : -zf2], mat:sp.forkMat || "wood2", move:steer,
    marks:sp.suspension ? [{k:"line", pts:[[F[0] + ax[0] * S(10), F[1] + ax[1] * S(10)], [F[0] + ax[0] * S(30), F[1] + ax[1] * S(30)]], lw:1.4}] : []}));
  wheel("WF", F, rf, 0, steer);
  /* the front axle strip turns in the fork legs; the wheel is pressed on it, two hubs right inside the legs keep it from sliding */
  if(!sp.fat) [1, -1].forEach(sg => parts.push({name:"FH" + (sg > 0 ? "r" : "l"), outer:circle(0, 0, Math.max(S(4.5), bossR(AW)), 24), holes:[sqH(0, 0, AW)], t, pos:[F[0], F[1], sg > 0 ? zf - .3 - t : -zf + .3], mat:"wood2", move:steer}));
  const frontHalf = sp.frontCrank ? zf2 + .6 + t + 1.5 : sp.pegs ? pegZf + 2 * t + 1 : zf2 + 2;
  parts.push(shaftZ("AXF", ...F, -frontHalf, frontHalf, AW, steer));
  if(sp.pegs){   /* BMX pegs: two discs on each end of both axles */
    [[R, pegZr, "spinR"], [F, pegZf, steer]].forEach(([c, z0, key], j) => [1, -1].forEach(sg => [0, 1].forEach(l => parts.push({name:"PG" + j + (sg > 0 ? "r" : "l") + l,
      outer:circle(0, 0, Math.max(S(3.4), bossR(AW)), 24), holes:[sqH(0, 0, AW)], t, pos:[c[0], c[1], sg > 0 ? z0 + l * t : -z0 - (l + 1) * t], mat:"wood", move:key}))));
  }
  /* the handlebar: a plate across, along the steering axis, its tab pressed into the top crown (no glue), its shape per model;
     never narrower than the crown, no bar thinner than 4 mm */
  const TC = at(cTop + t), hbP = ua(hbU, cTop + t);
  const hb = sp.bar || "flat", by = 0, BT = Math.max(S(3.4), 4.2), bw = Math.max(S(sp.barW || 26), hzC + t + 2);
  const bars = {
    flat:[[-bw, by], [bw, by], [bw, by + BT], [-bw, by + BT]],
    riser:[[-bw, by + S(5)], [-S(6), by], [S(6), by], [bw, by + S(5)], [bw, by + S(5) + BT], [S(5), by + S(.2) + BT], [-S(5), by + S(.2) + BT], [-bw, by + S(5) + BT]],
    ape:[[-bw, by + S(22)], [-bw + BT, by + S(22)], [-S(8), by + S(2)], [S(8), by + S(2)], [bw - BT, by + S(22)], [bw, by + S(22)], [bw, by + S(22) + BT], [bw - S(1.6) - BT, by + S(22) + BT], [S(6), by + S(2) + BT], [-S(6), by + S(2) + BT], [-bw + S(1.6) + BT, by + S(22) + BT], [-bw, by + S(22) + BT]],
    bmx:[[-bw, by + S(10)], [-S(5), by], [S(5), by], [bw, by + S(10)], [bw, by + S(10) + BT], [S(10), by + S(10) + BT], [S(10), by + S(10)], [-S(10), by + S(10)], [-S(10), by + S(10) + BT], [-bw, by + S(10) + BT]],
    drop:[[-bw, by], [bw, by], [bw, by + BT], [-bw, by + BT]],
    swept:[[-bw, by + S(6)], [-S(8), by], [S(8), by], [bw, by + S(6)], [bw, by + S(6) + BT], [S(7), by + BT], [-S(7), by + BT], [-bw, by + S(6) + BT]]
  };
  const barOut = bars[hb] || bars.flat, gripY = {ape:S(22), bmx:S(10), riser:S(5), swept:S(6)}[hb] || 0;
  const hbFoot = window.polygonClipping ? (() => { const cl = p => [[...p, p[0]]]; return window.polygonClipping.union(cl(barOut), cl(rect(-hbT / 2 - 1.8, 0, hbT + 3.6, hb === "ape" ? S(2) + BT : BT)), cl(rect(-hbT / 2, -t, hbT, t + 1)))[0][0].slice(0, -1); })() : barOut;
  parts.push({name:"HB", outer:hbFoot, holes:[], t, pos:[hbP[0], hbP[1], 0], rot:FACE, rotOrder:"ZYX", mat:"wood2", move:steer,
    marks:[-1, 1].flatMap(sg => Array.from({length:4}, (_, i) => ({k:"line", pts:[[sg * (bw - S(1.5 + i * 2.2)), by + gripY], [sg * (bw - S(1.5 + i * 2.2)), by + gripY + BT]], lw:.6})))});
  /* a racing bike's drops: hooks with a slot each, pushed on the two ends of the bar */
  if(hb === "drop" && window.polygonClipping){ const cl = p => [[...p, p[0]]], Pm = ua(hbU + t / 2, cTop + t + BT / 2), C = [Pm[0] + S(6), Pm[1] - S(8) + BT / 2];
    const hook = window.polygonClipping.union(cl(circle(...Pm, Math.hypot(t, BT) / 2 + 1.8, 24)), cl(capsule(Pm, [C[0], Pm[1]], BT / 2)), cl([...arc(...C, S(8), PI / 2, -PI / 2, 12), ...arc(...C, S(8) - BT, -PI / 2, PI / 2, 12)]))[0][0].slice(0, -1);
    [1, -1].forEach(sg => parts.push({name:"DB" + (sg > 0 ? "r" : "l"), outer:hook.map(q => q.slice()), holes:[strip(ua(hbU + t / 2, cTop + t), ua(hbU + t / 2, cTop + t + BT), t)], t, pos:[0, 0, sg > 0 ? bw - t - 1 : -bw + 1], mat:"wood2", move:steer})); }
  /* the lamp and its bracket (the bracket reaches through the top crown); extras can hang more on it (ctx.lug) */
  if(mount){
    const LB = mount.LB, LP = mount.LP;
    LB.outer = lbPoly(mount.uB, mount.lugs, Math.min(...mount.lugs.map(q => q[0]), cTop), Math.max(cTop + t, ...mount.lugs.map(q => q[1])));
    parts.push(LP, LB);
    ctx.lug = (v0, v1) => { mount.lugs.push([v0, v1, mount.uL + t + 1]);
      LB.outer = lbPoly(mount.uB, mount.lugs, Math.min(...mount.lugs.map(q => q[0]), cTop), Math.max(cTop + t, ...mount.lugs.map(q => q[1]))); };
    ctx.mount = mount;
    /* a fairing (touring, police): the windscreen and the lamp are one plate, held by the same lug; it is as tall as it can be
       without touching the handlebar or the crown, and turned it clears the frames */
    ctx.fairing = (wB, wT, h0) => { const PC = window.polygonClipping; if(!PC) return; const cl = p => [[...p, p[0]]], lr = mount.lr, base = LP.outer;
      for(let h = h0; h >= S(8); h -= 1){ const y0 = lr * .3, u = PC.union(cl(base), cl([[-wB, y0], [wB, y0], [wT, y0 + h], [-wT, y0 + h]]));
        const q = Object.assign({}, LP, {outer:u[0][0].slice(0, -1)});
        if(!FIT.hit(q, parts.filter(x => x.move === steer && x !== LP && x !== LB)) && !turns(q)){ LP.outer = q.outer; LP.marks = LP.marks.concat([{k:"line", pts:[[-wB * .8, y0 + h * .35], [wB * .8, y0 + h * .35]], lw:.6}]); return; } } };
  }
  ctx.ua = ua; ctx.FACE = FACE; ctx.TC = TC; ctx.cTop = cTop; ctx.turns = turns; ctx.lugH = lugH;
  if(sp.fenders){ const g = fG, w = fW;
    /* the front fender: its rear end is cut back until, turned, it clears the frames */
    let a1 = PI - .2, FF = null;
    for(let k = 0; k < 40; k++, a1 -= .05){ FF = {name:"FF", outer:ringSector(F[0], F[1], rf + g, rf + g + w, Math.max(.5, rake + .03), a1, 22), holes:[], t, pos:[0, 0, -t / 2], mat:"wood2", move:steer}; if(!turns(FF)) break; }
    /* the fender and the steering strip are one plate: the strip goes up through the crowns, so nothing hangs in the air */
    const ST = parts.find(q => q.name === "STC"), v = rf + g + w / 2 - S(sp.fl), PC = window.polygonClipping;
    if(PC) ST.outer = M.union(ST.outer, FF.outer, strip(at(v), at(vS + 1), CW)); else parts.push(FF);
    parts.push({name:"FB", outer:ringSector(R[0], R[1], r + g, r + g + w, .2, PI - .1, 22), holes:[], t, pos:[0, 0, -t / 2], mat:"wood2"}); }
  if(sp.basket && mount){ const b = sp.basket, LB = mount.LB, fork = parts.filter(q => q.move === steer && q !== LB), hB = Math.max(S(b[3]), 15.6), AH = 4;
    /* the basket in front of the head, moved forward until it clears the fork's own parts and, turned, the frames. It hangs on a long arm of the
       lamp's bracket: the arm goes under the lamp, through closed slots of the basket's back and front, right over its floor */
    const py = ua(mount.uL, mount.vL)[1], low = py + Math.min(0, t * nx[1]) - mount.lr * ax[1];   /* the lamp's lower edge */
    const y0 = Math.min(H1[1] + S(b[1]), low - AH - .6 - Math.max(t, M.WOOD) - t - 1.8), yA = y0 + Math.max(t, M.WOOD) + t + 1.8, vA = (yA + AH / 2 - H2[1] - nx[1] * mount.uB) / ax[1], xA = ua(mount.uB, vA)[0], LB0 = LB.outer;
    const xL = ua(mount.uL + t + 1, mount.vL - lugH / 2)[0] + .6 - Math.max(t, M.WOOD);   /* its back stands clear of the lamp */
    for(let k = 0; k < 60; k++){ const x0 = Math.max(H1[0] + S(b[0]), xL) + k * .5, x1 = x0 + S(b[2]), bx0 = openBox(x0, x1, y0, hB, S(b[4]), t, {move:steer, mat:"wood2"});
      bx0.forEach(q => { if(q.name === "XN" || q.name === "XB") q.holes.push(rect(-t / 2, yA, t, AH)); });
      LB.outer = M.union(LB0, strip(ua(mount.uB, vA), ua(mount.uB, cTop), LW), rect(xA - LW / 2, yA, x1 - xA + LW / 2, AH));
      if(k === 59 || bx0.every(q => !FIT.hit(q, [...fork, LB]) && !turns(q)) && !turns(LB)){ if(k === 59 && window.WHEELLOG) window.WHEELLOG.push("no place for the basket"); bx0.forEach(p => parts.push(p)); break; } } }

  /* ---- seats, pedals, kickstand, extras ---- */
  (sp.seats || []).forEach((q, i) => {
    const [x, y, len, wz, post0] = q, a = SP([[x, y]])[0], post = post0 || [0, 13];   /* no post drawn: a short hidden one carries the pin */
    /* the seat post: a strip in the gap between the frames */
    /* … held by a pin: a strip across through rectangular holes of both frames and of the post (the post is wide enough for 4 mm of wood round it) */
    if(post){ const p0 = [a[0] + S(len) * .45, a[1]], pw = LW + 2 * WALL;
      /* the pin goes where the frame has wood round it: the post is made longer (hidden between the frames) until it reaches there */
      const pip = (q, poly) => { let c = false; for(let i = 0, j = poly.length - 1; i < poly.length; j = i++){ const [xi, yi] = poly[i], [xj, yj] = poly[j]; if((yi > q[1]) !== (yj > q[1]) && q[0] < (xj - xi) * (q[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
      const okIn = q => [[0, 0], [0, WALL + t / 2], [0, -WALL - t / 2], [LW / 2 + WALL, 0], [-LW / 2 - WALL, 0]].every(([dx, dy]) => pip([q[0] + dx, q[1] + dy], FRp.outer));
      let p1 = [p0[0] + S(post[0]), a[1] - S(post[1])], pin = null;
      for(let ext = 0; ext <= 40 && !pin; ext += 2){ const d = [p1[0] - p0[0], p1[1] - p0[1]], L0 = Math.hypot(...d) || 1, q1 = [p1[0] + d[0] / L0 * ext, p1[1] + d[1] / L0 * ext], L = L0 + ext;
        const k = 1 - (WALL + t / 2 + .5) / L, q = [p0[0] + (q1[0] - p0[0]) * k, p0[1] + (q1[1] - p0[1]) * k]; if(okIn(q)){ pin = q; p1 = q1; } }
      if(!pin){ const d = [p1[0] - p0[0], p1[1] - p0[1]], L = Math.hypot(...d) || 1, e = WALL + t / 2 + .5; pin = [p0[0] + d[0] * .7, p0[1] + d[1] * .7]; if(L * .3 < e) p1 = [pin[0] + d[0] / L * e, pin[1] + d[1] / L * e]; }
      const px = ctx.slide ? ctx.slide(pin[0], pin[1], LW) : pin[0];
      ctx.post = {p0, p1, pw, pin:[px, pin[1]]};
      parts.push(shaftZ("PP" + i, px, pin[1], -(z2 + 1.5), z2 + 1.5, LW)); ctx.pinHole(px, pin[1], LW); }
    /* the seat: its side profile and the post are ONE plate (no glue joint between them); the seat top lies on it, held by a tab
       of the profile through a closed slot (with a cushion: through the seat and the cushion — the tab also aligns them) */
    const TB = 4, sY = a[1] + S(6.4);
    const TH = M.TOOTHPICK_HOLE, tw = Math.max(S(wz), TB / 2 + WALL + .1), cush = sp.cushion && tw >= TB / 2 + WALL + 1.4, tabH = cush ? 2 * t : t;
    const xT = a[0] + tw - TB / 2;
    let prof = [[a[0], a[1] + S(1.6)], [a[0] + S(len) * .7, a[1]], [a[0] + S(len), a[1] + S(1)], [a[0] + S(len), a[1] + S(4.6)], [a[0] + S(len) * .6, sY],
      [xT + TB, sY], [xT + TB, sY + tabH], [xT, sY + tabH], [xT, sY], [a[0], sY]];
    let pHole = [];
    if(ctx.post && window.polygonClipping){ const cl = p => [[...p, p[0]]], u = window.polygonClipping.union(cl(prof), cl(strip([ctx.post.p0[0], ctx.post.p0[1] + S(2.4)], ctx.post.p1, ctx.post.pw)));
      const big = u.sort((x, y) => area(y[0]) - area(x[0]))[0]; prof = big[0].slice(0, -1); pHole = [sqH(ctx.post.pin[0], ctx.post.pin[1], LW)]; }
    else if(ctx.post) parts.push({name:"PS" + i, outer:strip(ctx.post.p0, ctx.post.p1, ctx.post.pw), holes:[sqH(ctx.post.pin[0], ctx.post.pin[1], LW)], t, pos:[0, 0, -t / 2], mat:"wood2"});
    ctx.post = null;
    parts.push({name:"ST" + i, outer:prof, holes:pHole, t, pos:[0, 0, -t / 2], mat:"wood2"});
    const ssOut = [...arc(a[0] + tw, 0, tw, PI / 2, PI * 1.5, 12), [a[0] + S(len), -S(2.2)], [a[0] + S(len), S(2.2)]];
    const slot = rect(xT, -t / 2, TB, t);
    parts.push({name:"SS" + i, outer:ssOut, holes:[slot], t, pos:[0, sY, 0], rot:H, mat:"wood2", marks:cush ? [] : [{k:"line", pts:[[a[0] + tw + TB / 2 + S(2), 0], [a[0] + S(len) - S(3), 0]], lw:.5}]});
    if(cush){ const c1 = tw - 1.4, cOut = [...arc(a[0] + tw, 0, c1, PI / 2, PI * 1.5, 12), [a[0] + S(len) * .72, -Math.max(S(1.6), c1 * .45)], [a[0] + S(len) * .72, Math.max(S(1.6), c1 * .45)]];
      parts.push({name:"SC" + i, outer:cOut, holes:[rect(xT, -t / 2, TB, t)], t, pos:[0, sY + t, 0], rot:H, mat:"wood", marks:[{k:"line", pts:[[a[0] + tw + TB / 2 + S(2), 0], [a[0] + S(len) * .66, 0]], lw:.5}], layer:true}); }
  });
  /* a pedal: a small plate with a tab (PT wide) pressed through the end of its arm; PB = the arm's end with wood round that slot */
  const PT = 4, PB = Math.hypot(PT, t) / 2 + 1.8, pedalOut = ctx.pedalOut = (x, h, sg) => { const w = Math.max(S(4), PT / 2 + 1.5), q = [[x - w, h], [x - w, -h], [x + w, -h], [x + w, h], [x + PT / 2, h], [x + PT / 2, h + t], [x - PT / 2, h + t], [x - PT / 2, h]]; return sg > 0 ? q : q.map(([a, b]) => [a, -b]); };
  ctx.PT = PT; ctx.PB = PB;
  Bs.forEach((B, i) => {
    const key = "crank" + i, cl = S(sp.crank || 15), rg = gearR(S(sp.ring || 10));
    /* the chainring and both crank arms sit on the crank strip (rectangular holes); it turns in the frames' round holes */
    parts.push({name:"CR" + i, outer:gear(0, 0, rg, 28), holes:[sqH(0, 0, AW)], t, pos:[B[0], B[1], zc], mat:"wood2", move:key,
      marks:[{k:"circle", x:0, y:0, r:rg - S(2.4)}]});
    [1, -1].forEach(sg => {
      const z = sg > 0 ? zc + t : -(zc + t) - t, q = sg > 0 ? -PI / 2.6 : PI - PI / 2.6, end = [Math.cos(q) * cl, Math.sin(q) * cl];
      const arm = grow(capsule([0, 0], end, Math.max(S(3), 2.2)), [[0, 0, bossR(AW)], [...end, PB]]);
      parts.push({name:"CA" + i + (sg > 0 ? "r" : "l"), outer:arm.outer, holes:[...arm.holes, sqH(0, 0, AW), sqH(...end, PT)], t, pos:[B[0], B[1], z], mat:"wood2", move:key});
      parts.push({name:"PD" + i + (sg > 0 ? "r" : "l"), outer:pedalOut(B[0] + end[0], S(6), sg), holes:[], t,
        pos:[0, B[1] + end[1] - t / 2, sg > 0 ? z + t + S(6) : z - S(6)], rot:H, mat:"wood", move:key});
    });
    moves[key] = {origin:[B[0], B[1], 0], axis:"z", spin:true, slow:true};
    const zh = zc + 2 * t + 1;
    parts.push(shaftZ("AXC" + i, ...B, -zh, zh, AW, key));
    if(i === 0 && chain) parts.push({name:"SPR", outer:gear(...R, gearR(S(4.5)), 12), holes:[sqH(...R, AW)], t, pos:[0, 0, zc], mat:"wood2", move:"spinR"});
  });
  if(sp.extra) sp.extra(ctx);
  /* the kickstand turns like the box lid: a strip glued in its rectangular hole turns in a round hole of the left frame */
  if(P){ const zo = z2 + .6 + (sp.standOut ? t + .3 : 0), zz = -zo - t;
    const foot = [P[0] - S(4), Math.max(S(1.2), 2.2)], leg = grow(capsule(P, foot, Math.max(S(1.8), 2.2)), [[...P, bossR(LW)]]);
    parts.push({name:"KS", outer:leg.outer, holes:[...leg.holes, sqH(...P, LW)], t, pos:[0, 0, zz], mat:"wood2", move:"stand"});
    /* a washer inside the frame keeps the strip from sliding out, if the rear wheel leaves room for it */
    const KW = {name:"KW", outer:circle(0, 0, bossR(LW), 22), holes:[sqH(0, 0, LW)], t, pos:[P[0], P[1], -z1], mat:"wood2", move:"stand"};
    const wash = Math.hypot(P[0] - R[0], P[1] - R[1]) - r > bossR(LW) + 1 && !STM.fit.hit(KW, parts.filter(q => !q.move), {m:.05});
    parts.push(shaftZ("KP", ...P, zz, wash ? -z1 + t : -z1, LW, "stand"));
    if(wash){ KW.axle = parts[parts.length - 1].axle = "kick"; parts.push(KW); }   /* strip and collar are put together on the table: once the strip is in the frame the collar cannot pass */
    (ctx.engines || []).forEach(e => { if(P[0] > e.x - rr0(LW) && P[0] < e.x + e.w + rr0(LW) && P[1] > e.y - rr0(LW) && P[1] < e.y + e.h + rr0(LW)) e.hole(rdH(...P, LW)); });
    moves.stand = {origin:[P[0], P[1], 0], axis:"z", open:-1.25}; }
  /* the chain (owner, Dec 27: «педали не могут крутиться, так как на них сплошная деталь с цельного куска»): it does not hang on the teeth any more.
     It stands still, pressed flat on the right frame by two toothpicks through a bar along the chain stay; both chain wheels turn freely in
     round windows of it (AIR all round), and the pedal arm passes 0.6 mm in front of it */
  if(chain && window.polygonClipping){ const PC = window.polygonClipping, cl = p => [[...p, p[0]]], B = Bs[0], AIR = 1.2, DW = M.TOOTHPICK_HOLE / 2, BW = DW + 2.4;
    const r1 = gearR(S(sp.ring || 10)) + AIR, r2 = gearR(S(4.5)) + AIR, d = Math.hypot(R[0] - B[0], R[1] - B[1]), base = Math.atan2(R[1] - B[1], R[0] - B[0]), al = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)));
    const loop = w => [...arc(...B, r1 + w, base + al, base + 2 * PI - al, 28), ...arc(...R, r2 + w, base - al, base + al, 18)];
    const on = k => [R[0] + (B[0] - R[0]) * k / d, R[1] + (B[1] - R[1]) * k / d];
    /* the two toothpicks: on the chain stay, as far from each other as the wood allows, clear of the hole of the kickstand (a very small bicycle: beside the stay) */
    const u = [(B[0] - R[0]) / d, (B[1] - R[1]) / d], far = (q, c) => Math.hypot(q[0] - c[0], q[1] - c[1]), spot = [], solid = FRp.holes.slice(wins.length);
    for(let v = 0; v <= 5; v += .5) for(const sg of v ? [1, -1] : [1]) for(let k = r2; k <= d - r1; k += .5){ const q = [on(k)[0] - u[1] * v * sg, on(k)[1] + u[0] * v * sg];
      if(far(q, B) < r1 + DW + 1.7 || far(q, R) < r2 + DW + 1.7 || P && far(q, P) < half(LW) + 2.25 + DW + 1.7 || solid.some(h => edgeD(h, q) < DW + 1.7) || [[true, FRp.outer], ...wins.map(h => [false, h])].some(([wood, h]) => inside(q, h) !== wood && edgeD(h, q) > 1.5)) continue; spot.push([q, v]); }
    let pins = [], top = -1e9; spot.forEach(([a, va], i) => { for(let j = i + 1; j < spot.length; j++){ const [b, vb] = spot[j], m = Math.min(far(a, b), 16) - .8 * (va + vb) - (far(a, b) < 4.5 ? 20 : 0); if(m > top){ top = m; pins = [a, b]; } } });
    if(window.WHEELLOG && (pins.length < 2 || Math.hypot(pins[0][0] - pins[1][0], pins[0][1] - pins[1][1]) < 4.4)) window.WHEELLOG.push("no place for the toothpicks of the chain");
    const gaps = PC.difference(cl(loop(0)), cl(circle(...B, r1 + WALL, 40)), cl(circle(...R, r2 + WALL, 40)), cl(strip(R, B, 2 * BW)), ...pins.map(q => cl(circle(...q, BW, 24)))).map(pg => pg[0].slice(0, -1)).filter(q => area(q) > 12);
    /* the links: engraved along the middle of the band */
    const mid = loop(WALL / 2), len = [0]; mid.forEach((q, i) => { const w = mid[(i + 1) % mid.length]; len.push(len[i] + Math.hypot(w[0] - q[0], w[1] - q[1])); });
    const L = len[mid.length], n = 2 * Math.round(L / 9), pt = v => { let i = 0; while(i < mid.length - 1 && len[i + 1] < v) i++; const a = mid[i], b = mid[(i + 1) % mid.length], k = (v - len[i]) / (len[i + 1] - len[i] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    const marks = Array.from({length:n}, (_, i) => { const a = pt(L * i / n), b = pt(L * (i + 1) / n); return i % 2 ? {k:"line", pts:[a, b], lw:.5} : {k:"poly", pts:capsule(a, b, 1), lw:.35}; });
    const g = grow(FRp.outer, pins.map(q => [...q, DW + 2]), wins), n0 = wins.length; wins = g.holes;   /* wood round the toothpicks: small bosses on both frames, hidden behind the chain */
    FRp.outer = g.outer; FRp.holes = [...wins, ...FRp.holes.slice(n0)]; FLp.outer = mx(FRp.outer, Lm); FLp.holes = FRp.holes.map(h => mx(h, Lm)); ctx.frame = FRp.outer;
    const CH = {name:"CH", outer:loop(WALL), holes:[circle(...B, r1, 40), circle(...R, r2, 32), ...gaps], t, pos:[0, 0, z2], mat:"wood2", marks, dowel:"FR"};
    pins.forEach(q => { FRp.holes.push(circle(...q, DW, 12)); CH.holes.push(circle(...q, DW, 12)); });
    parts.push(CH); }
  /* the frame bag and the rear fender lie in the middle plane: they give way (0.6 mm of air) to every other still part that crosses
     that plane — the seat with its post, the pins, a cargo box; the bag keeps the piece that both spacers hold, or is left out */
  if(window.polygonClipping){
    const PC = window.polygonClipping, cl = p => [[...p, p[0]]];
    const foot = q => { const R0 = q.rot, p = q.pos || [0, 0, 0], o = q.outer, xs = o.map(v => v[0]), ys = o.map(v => v[1]), T = q.t || t;
      const mn = a => Math.min(...a), mxv = a => Math.max(...a);
      if(!R0) return {poly:o, z0:p[2], z1:p[2] + T};
      if(R0 === H) return {poly:rect(mn(xs) + p[0], p[1], mxv(xs) - mn(xs), T), z0:p[2] - mxv(ys), z1:p[2] - mn(ys)};
      if(R0 === V) return {poly:rect(p[0], mn(ys) + p[1], T, mxv(ys) - mn(ys)), z0:p[2] - mxv(xs), z1:p[2] - mn(xs)};
      if(R0 === BK) return {poly:rect(p[0] - T, mn(ys) + p[1], T, mxv(ys) - mn(ys)), z0:p[2] + mn(xs), z1:p[2] + mxv(xs)};
      if(R0 === FLIP) return {poly:o.map(([x, y]) => [p[0] - x, y + p[1]]), z0:p[2] - T, z1:p[2]};
      return null; };
    const air = (poly, c) => { const pcs = [cl(poly)]; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if(Math.hypot(b[0] - a[0], b[1] - a[1]) > .01) pcs.push(cl(capsule(a, b, c))); }); return PC.union(...pcs); };
    const cutBy = (me, skip) => parts.filter(q => q !== me && !q.move && !skip.test(q.name)).map(foot).filter(f => f && f.z0 < t / 2 - .2 && f.z1 > -t / 2 + .2).map(f => air(f.poly, .6));
    const FBp = parts.find(q => q.name === "FB"); if(FBp) parts.splice(parts.indexOf(FBp), 1);   /* the fender comes after the bag (below) */
    const BGp = parts.find(q => q.name === "BG");
    if(BGp){ const cuts = cutBy(BGp, /^(SP\d|FR|FL)$/);
      if(cuts.length){ const ring = p => [...p, p[0]]; let g = PC.difference([ring(BGp.outer), ...BGp.holes.map(ring)], ...cuts);
        const pcs = g.map(pg => pg.map(ring => ring.slice(0, -1))), sp0 = spacers;
        const holds = pg => sp0.every(([x, y]) => inside([x, y - h5 / 2 - sh5 - 1], pg[0]) && inside([x, y + h5 / 2 + sh5 + 1], pg[0]));
        /* a round hole at the very edge of the bag (the pin of the kickstand) is opened: no thread of wood round it */
        pcs.forEach((pg, i) => { const thin = pg.slice(1).filter(h => h.length > 12 && Math.min(...h.map(v => edgeD(pg[0], v))) < 1.7); if(!thin.length) return;
          const slits = thin.map(h => { const c = [0, 1].map(k => h.reduce((q, v) => q + v[k], 0) / h.length), rh = Math.max(...h.map(v => Math.hypot(v[0] - c[0], v[1] - c[1]))); let e = null, d = 1e9;
            pg[0].forEach((u, j) => { const w = pg[0][(j + 1) % pg[0].length], dx = w[0] - u[0], dy = w[1] - u[1], f = Math.max(0, Math.min(1, ((c[0] - u[0]) * dx + (c[1] - u[1]) * dy) / (dx * dx + dy * dy || 1))), q = [u[0] + dx * f, u[1] + dy * f], l = Math.hypot(q[0] - c[0], q[1] - c[1]); if(l < d){ d = l; e = q; } });
            return cl(capsule(c, [c[0] + (e[0] - c[0]) / d * (d + rh), c[1] + (e[1] - c[1]) / d * (d + rh)], rh)); });
          const o = PC.difference(pg.map(ring), ...slits).map(q => q.map(z => z.slice(0, -1))).sort((a, b) => area(b[0]) - area(a[0]))[0]; if(o) pcs[i] = o; });
        const best = pcs.filter(holds).sort((a, b) => area(b[0]) - area(a[0]))[0];
        if(best){ BGp.outer = best[0]; BGp.holes = best.slice(1).filter(q => area(q) > 1); } else parts.splice(parts.indexOf(BGp), 1); } }
    /* the rear fender has an arm: it is one plate with the frame bag, or (no bag) it sits with a rectangular hole on a spacer, hidden between the frames */
    if(FBp){ const bag = parts.find(q => q.name === "BG"), ring = p => [...p, p[0]], hy = h5 / 2 + sh5, aw = Math.max(S(3.2), 4.4) / 2, rm = r + fG + fW / 2, KWr = bossR(LW) + .8;
      /* the police bike's light post stands in the same plane right over the fender: one plate too, the strip of the side cases goes through it */
      const post = parts.find(q => q.name === "PP"), more = post ? post.holes : []; if(post){ parts.splice(parts.indexOf(post), 1); FBp.outer = M.union(FBp.outer, post.outer); }
      const cuts = [...cutBy(FBp, post ? /^(FR|FL|SP\d|BG|BGS|PB)$/ : /^(FR|FL|SP\d|BG)$/), ...[circle(...R, r + 1.2, 48), ...Bs.map(b => circle(...b, rr0(AW) + 1.2, 22)), ...(P ? [circle(...P, KWr, 20)] : []), strip(H1, H2, 2 * (half(CW) + 2))].map(cl)];
      const boxOf = ([x, y]) => RR(x - t / 2 - WALL, y - hy - WALL, t + 2 * WALL, 2 * hy + 2 * WALL, 2);
      const goals = bag ? spacers.map((p, i) => ({p, i, host:PC.difference([ring(bag.outer)], cl(circle(...R, r + fG + fW + 2, 60)))})) : spacers.map((p, i) => ({p, i, host:cl(boxOf(p))}));
      let best = null;
      /* a small motorbike has no room for the arm: the fender is one plate with the seat's own plate then */
      const seat = parts.find(q => q.name === "ST0"), sh = seat && seat.holes[0], more2 = sh ? [{p:[(Math.min(...sh.map(v => v[0])) + Math.max(...sh.map(v => v[0]))) / 2, (Math.min(...sh.map(v => v[1])) + Math.max(...sh.map(v => v[1]))) / 2], i:0, seat, host:[ring(seat.outer)], cuts:[...cutBy(FBp, /^(FR|FL|ST0|PP0)$/), cl(circle(...R, r + 1.2, 48)), ...(P ? [cl(circle(...P, KWr, 20))] : [])]}] : [];
      for(const g of [...goals, ...more2]) for(let q = .2; q < 1.7; q += .1){ const a = [R[0] + Math.cos(q) * rm, R[1] + Math.sin(q) * rm], len = Math.hypot(g.p[0] - a[0], g.p[1] - a[1]) + (bag ? 0 : g.i * 5); if(best && (g.seat && !best.g.seat || len >= best.len)) continue;
        const others = bag ? [] : spacers.filter(p => p !== g.p).map(p => cl(boxOf(p)));
        let pcs; try{ pcs = (g.seat ? PC.union(PC.difference(PC.union(cl(FBp.outer), cl(capsule(a, g.p, aw))), ...g.cuts), g.host) : PC.difference(PC.union(cl(FBp.outer), cl(capsule(a, g.p, aw)), g.host), ...cuts, ...others)).map(pg => pg.map(z => z.slice(0, -1))); }catch(e){ continue; }   /* the clipper trips over touching edges: the next place */
        const me = pcs.find(pg => inside([g.p[0], g.p[1] + (g.seat ? 3 : hy + 1.5)], pg[0]) && inside([g.p[0], g.p[1] - (g.seat ? 3 : hy + 1.5)], pg[0])); if(!me) continue;
        /* the whole arm is there at least 2.6 mm wide, and nearly the whole fender */
        const w = [-(g.p[1] - a[1]), g.p[0] - a[0]], wl = Math.hypot(...w), whole = [0, .1, .2, .3, .4, .5, .6, .7, .8].every(k => [-1.3, 1.3].every(d => { const x = a[0] + (g.p[0] - a[0]) * k + w[0] / wl * d, y = a[1] + (g.p[1] - a[1]) * k + w[1] / wl * d; return Math.hypot(x - R[0], y - R[1]) < r + 1.8 || inside([x, y], me[0]); }));
        const seen = Array.from({length:12}, (_, k) => q + .1 + (PI - .25 - q) * k / 11).filter(v => [-.3, .3].every(d => inside([R[0] + Math.cos(v) * (rm + d * fW), R[1] + Math.sin(v) * (rm + d * fW)], me[0]))).length;
        if(!whole || seen < 12 || (bag && !g.seat && !spacers.every(p => inside([p[0], p[1] + hy + 1], me[0]) && inside([p[0], p[1] - hy - 1], me[0])))) continue;
        best = {len, me, g}; }
      if(best){ const hs = best.me.slice(1).filter(q => area(q) > 25);
        if(best.g.seat){ seat.outer = best.me[0]; seat.holes = [...hs, ...seat.holes]; }
        else if(bag){ bag.outer = best.me[0]; bag.holes = [...hs, ...spacers.map(([x, y]) => rect(x - t / 2 + M.FIT_PRESS, y - hy + M.FIT_PRESS, t - 2 * M.FIT_PRESS, 2 * hy - 2 * M.FIT_PRESS))]; }
        else { const [x, y] = best.g.p, FP = M.FIT_PRESS; parts.push(FBp); FBp.outer = best.me[0]; FBp.holes = [...hs, ...more, rect(x - t / 2 + FP, y - hy + FP, t - 2 * FP, 2 * hy - 2 * FP)]; } }
      else { if(window.WHEELLOG) window.WHEELLOG.push("no place for the rear fender"); parts.push(FBp); } }
  }
  /* bounding size */
  let x0 = 1e9, x1 = -1e9, y1 = -1e9; parts.forEach(p => p.outer.forEach(([x, y]) => { if(!p.rot){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }));
  /* what stands along the steering axis is drawn upright in its own plate and turned by the rake: the guide sees that it slides in along the axis */
  { const cr = Math.cos(rake), sr = Math.sin(rake), back = ([x, y]) => { const a = x - H2[0], b = y - H2[1]; return [a * cr + b * sr, b * cr - a * sr]; };
    parts.forEach(p => { if(p.rot || !/^(FK[rl]|STC|LB)$/.test(p.name)) return; p.outer = p.outer.map(back); p.holes = p.holes.map(h => h.map(back)); if(p.marks) p.marks = p.marks.map(k => k.pts ? Object.assign({}, k, {pts:k.pts.map(back)}) : k); p.pos = [H2[0], H2[1], p.pos[2]]; p.rot = [0, 0, rake]; });
    /* the front wheel with its axle is turned by the same angle: with the fork on it, it goes in whole, along the steering axis */
    parts.forEach(p => { if(p.move !== steer || !/^(AXF|WF\d|FH[rl]|PG1.*|T[CP][rl])$/.test(p.name)) return; const a = p.pos[0] - F[0], b = p.pos[1] - F[1], r0 = p.rot || [0, 0, 0];
      p.pos = [F[0] + a * cr - b * sr, F[1] + a * sr + b * cr, p.pos[2]]; p.rot = [r0[0], r0[1], r0[2] + rake]; p.rotOrder = "ZYX"; }); }
  if(o.type === "trike") for(let i = parts.length - 1; i >= 0; i--) if(/^WR/.test(parts[i].name)) parts.splice(i, 1);   /* no wheel between its frames (kitBike): the axle is stepped without it */
  M.seat({parts}, parts.filter(p => /^AX[RFSC]\d?$/.test(p.name)).map(p => p.name), {home:{AXS:0}});
  /* the pin of the kickstand: its widest place inside the frame (outside the pedal arm passes); the hub goes up to the stand */
  M.seat({parts}, ["KP"], {home:{KP:0}, near:.55, end:1.2});
  return {parts, extras, moves, light:null, size:{w:Math.max(F[0] + rf, x1) - Math.min(R[0] - r, x0), h:Math.max(y1, TC[1] + S(10)), d:2 * Math.max(bw, zf2 + 2, frontHalf, rearHalf)}, cam:{}};
}

/* engine, exhaust, pegs, tank details for a motorcycle */
function engine(c, x, y, w, h, cyl){
  const {S, t, parts, z1} = c;
  const out = RR(x, y, w, h, S(3)), hs = [];
  const m = [{k:"circle", x:x + w * .3, y:y + h * .35, r:Math.min(w, h) * .22}, {k:"circle", x:x + w * .3, y:y + h * .35, r:Math.min(w, h) * .1, fill:true}];
  for(let i = 0; i < (cyl || 5); i++) m.push({k:"line", pts:[[x + w * .55, y + h * (.2 + i * .14)], [x + w - S(2), y + h * (.25 + i * .14)]], lw:1.2});
  /* the engine covers sit outside both frames, so the engraved cylinder fins show */
  const Lm = S(400), z2 = c.z2;
  const ER = {name:"ENr", outer:out, holes:hs, t, pos:[0, 0, z2], mat:"wood2", marks:m};
  const EL = {name:"ENl", outer:mx(out, Lm), holes:[], t, pos:[Lm, 0, -z2], rot:FLIP, mat:"wood2", marks:mxMarks(m, Lm)};
  parts.push(ER, EL);
  const e = {x, y, w, h, hole:q => { ER.holes.push(q); EL.holes.push(mx(q, Lm)); }, holeR:q => ER.holes.push(q)};
  (c.engines = c.engines || []).push(e);
  return e;
}
const motoMarks = (c, o) => o;
function moto(o){
  const T = o.type, M = MOTOS[T] || MOTOS.sport;
  return twoWheel(o, Object.assign({standOut:!!M.extra}, M));
}
const sil = q => q;   /* the outlines below are hand drawn (base units: length 200) */
const motoExtra = (eng, ex) => c => {
  const {S, t, parts, z2, R, AW, LW, sqH, rdH, bossR, rbossR, shaftZ} = c, e = engine(c, ...eng.map(S));
  /* footpegs: one strip across, through rectangular holes in both frames and both engine covers (and the exhaust) */
  const yp = e.y + Math.max(S(9), WALLY(t)), zp = z2 + t + S(7);
  const xp = c.slide(e.x + e.w * .3, yp, LW);   /* slid along a little to keep 4 mm from the frame's other holes */
  /* exhaust: one plate outside the right engine cover, no glue — held twice: the footpeg strip goes through its rectangular hole,
     and at the back the rear axle strip (made longer) turns in its round hole, like the swingarm of a real motorcycle */
  const a = [e.x + e.w * .4, e.y + S(2)], b = [e.x - S(6), e.y - S(1)], m = [R[0] + S(ex[0]), R[1] + S(ex[1])];
  const rp = Math.max(S(2.2), 2.2), rs = Math.max(S(3.6), 3), zx = z2 + t + .2;
  const PC = window.polygonClipping, close = p => [...p, p[0]];
  let out = capsule(b, m, rp);
  if(PC){ const u = PC.union([close(capsule(a, b, rp))], [close(capsule(b, m, rp))], [close(capsule([m[0] + S(14), m[1] + S(1.5)], [m[0] - S(4), m[1] + S(4)], rs))],
      [close(capsule(a, [xp, yp], rp))], [close(circle(xp, yp, bossR(LW), 24))], [close(capsule(m, R, rp))], [close(circle(R[0], R[1], rbossR(AW), 24))]);
    out = u.map(pg => pg[0].slice(0, -1)).sort((p, q) => q.length - p.length)[0]; }
  parts.push({name:"EX", outer:out, holes:PC ? [sqH(xp, yp, LW), rdH(R[0], R[1], AW)] : [], t, pos:[0, 0, zx], mat:"wood2",
    marks:[0, 1, 2].map(i => ({k:"line", pts:[[m[0] + S(2 + i * 3.5), m[1] + S(1.2)], [m[0] + S(1 + i * 3.5), m[1] + S(4.6)]], lw:.6}))});
  if(PC){ const k = parts.findIndex(q => q.name === "AXR");
    if(k >= 0){ const half = Math.max(...parts[k].outer.map(([, y]) => Math.abs(y)));
      parts.splice(k, 1, shaftZ("AXR", R[0], R[1], -half, zx + t + 1.5, AW, "spinR"));
      /* a washer on the strip fills the gap between the frame and the exhaust: nothing hangs in the air */
      parts.push({name:"EXW", outer:circle(0, 0, bossR(AW), 24), holes:[sqH(0, 0, AW)], t, pos:[R[0], R[1], z2], mat:"wood2", move:"spinR"}); } }
  parts.push(shaftZ("FP", xp, yp, -zp, zp, LW));
  c.pinHole(xp, yp, LW); e.hole(sqH(xp, yp, LW));
};
const WALLY = t => 4 + t / 2 + .5;   /* a strip's hole this far from a plate's edge keeps 4 mm of wood */
const MOTOS = {
  sport:{r:26, xr:30, xf:170, rake:24, fl:50, hl:14, bar:"flat", barW:20, cast:3, lamp:[8, -6, 6], fenders:3.5, stand:[88, 28],
    body:[[24, 22], [36, 26], [86, 20], [104, 14], [140, 16], [150, 42], [156, 78], [146, 88], [124, 92], [108, 80], [92, 74], [70, 76], [46, 84], [30, 82], [36, 70], [70, 60], [74, 38], [36, 34]],
    spacers:[[96, 50], [132, 40]], seats:[[64, 74, 30, 7]],
    frameMarks:c => [{k:"line", pts:SP2(c, [[110, 82], [146, 84]]), lw:2}, {k:"text", text:c.o.text || "KARLO", x:c.S(128), y:c.S(70), size:c.S(6)}, {k:"circle", x:c.S(120), y:c.S(88), r:c.S(2.2)}],
    extra:motoExtra([96, 18, 36, 26], [6, 8])},
  chopper:{r:24, rf:22, xr:28, xf:186, rake:38, fl:74, hl:14, bar:"ape", barW:22, cast:0, spokes:0, lamp:[10, -6, 7], fenders:3, stand:[84, 24],
    body:[[22, 20], [34, 26], [84, 16], [108, 12], [138, 16], [144, 50], [148, 78], [138, 84], [120, 76], [100, 72], [84, 60], [60, 54], [38, 62], [30, 58], [40, 46], [74, 40], [72, 32], [34, 32]],
    spacers:[[92, 40], [130, 36]], seats:[[56, 56, 30, 8]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(70), size:c.S(5.5)}, {k:"circle", x:c.S(130), y:c.S(78), r:c.S(2.2)}],
    extra:motoExtra([90, 14, 40, 26], [8, 6])},
  cross:{r:26, rf:28, xr:28, xf:168, rake:26, fl:62, hl:14, bar:"riser", barW:24, knobby:true, spokes:12, tyre:4, fenders:3, suspension:true, stand:[84, 30],
    body:[[22, 24], [36, 28], [84, 26], [100, 22], [132, 24], [144, 60], [150, 96], [140, 100], [120, 90], [104, 88], [70, 90], [34, 96], [26, 90], [44, 80], [72, 70], [76, 44], [34, 36]],
    spacers:[[96, 56], [130, 50]], seats:[[54, 88, 52, 6]],
    frameMarks:c => [{k:"text", text:c.o.text || "MX", x:c.S(100), y:c.S(78), size:c.S(7)}, {k:"line", pts:SP2(c, [[40, 84], [70, 80]]), lw:1.2}],
    extra:motoExtra([90, 26, 34, 28], [10, 14])},
  scooter:{r:16, xr:42, xf:168, rake:18, fl:48, hl:28, bar:"flat", barW:18, cast:5, lamp:[4, -4, 6], stand:[88, 16],
    body:[[24, 22], [30, 18], [70, 18], [76, 12], [134, 12], [140, 18], [142, 40], [150, 76], [156, 96], [146, 98], [134, 60], [128, 30], [86, 30], [80, 52], [72, 60], [30, 62], [18, 52], [18, 34]],
    spacers:[[104, 20], [40, 44]], seats:[[30, 62, 46, 8]],
    frameMarks:c => [{k:"rect", x:c.S(84), y:c.S(14), w:c.S(44), h:c.S(13), r:c.S(2)}, ...Array.from({length:6}, (_, i) => ({k:"line", pts:SP2(c, [[88 + i * 7, 16], [88 + i * 7, 25]]), lw:.6})), {k:"text", text:c.o.text || "KARLO", x:c.S(48), y:c.S(42), size:c.S(6)}]},
  cruiser:{r:24, xr:28, xf:178, rake:32, fl:62, hl:14, bar:"swept", barW:28, spokes:14, tyre:3.6, lamp:[10, -6, 7.5], fenders:5, stand:[86, 26],
    body:[[22, 20], [34, 26], [84, 16], [110, 12], [140, 16], [146, 48], [150, 76], [140, 84], [118, 80], [100, 70], [80, 56], [56, 54], [36, 62], [26, 56], [38, 44], [74, 40], [72, 32], [34, 32]],
    spacers:[[94, 42], [132, 38]], seats:[[58, 56, 30, 9]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(70), size:c.S(5.5)}, {k:"line", pts:SP2(c, [[104, 74], [144, 78]]), lw:.8}],
    extra:motoExtra([92, 14, 42, 28], [10, 4])},
  touring:{r:24, xr:28, xf:174, rake:30, fl:60, hl:14, bar:"swept", barW:26, cast:6, lamp:[10, -6, 7], fenders:5, stand:[86, 26],
    body:[[22, 20], [34, 26], [84, 16], [110, 12], [140, 16], [146, 48], [150, 78], [140, 86], [118, 82], [100, 72], [80, 60], [44, 64], [24, 74], [14, 70], [22, 54], [70, 44], [72, 32], [34, 32]],
    spacers:[[94, 42], [132, 38]], seats:[[48, 62, 36, 9]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(70), size:c.S(5.5)}],
    extra:c => { motoExtra([92, 14, 42, 28], [10, 4])(c);
      const {S, t, parts, z2} = c;
      saddleBags(c);
      if(c.fairing) c.fairing(S(16), S(12), S(22)); }},
  cafe:{r:25, xr:30, xf:170, rake:25, fl:52, hl:14, bar:"flat", barW:20, spokes:16, tyre:3, lamp:[9, -5, 7], fenders:2.6, stand:[88, 28],
    body:[[24, 22], [36, 26], [86, 20], [104, 14], [138, 16], [148, 46], [152, 78], [144, 84], [120, 86], [100, 76], [72, 74], [52, 74], [44, 84], [34, 84], [32, 72], [72, 60], [74, 38], [36, 34]],
    spacers:[[96, 48], [132, 40]], seats:[[54, 74, 34, 6]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(76), size:c.S(5.5)}, {k:"line", pts:SP2(c, [[104, 82], [148, 80]]), lw:1.6}],
    extra:motoExtra([94, 16, 36, 26], [12, 8])},
  enduro:{r:26, rf:27, xr:28, xf:168, rake:26, fl:58, hl:14, bar:"riser", barW:24, knobby:true, spokes:12, tyre:4, lamp:[8, -8, 6.5], fenders:3, suspension:true, stand:[84, 30],
    body:[[22, 24], [36, 28], [84, 24], [100, 20], [132, 22], [144, 58], [150, 90], [140, 94], [120, 86], [104, 84], [70, 86], [36, 88], [28, 82], [46, 74], [72, 66], [76, 42], [34, 36]],
    spacers:[[96, 54], [130, 48]], seats:[[52, 84, 50, 6]],
    frameMarks:c => [{k:"text", text:c.o.text || "ENDURO", x:c.S(98), y:c.S(74), size:c.S(5.5)}],
    extra:motoExtra([90, 24, 34, 28], [10, 12])},
  mpolice:{r:24, xr:28, xf:174, rake:30, fl:60, hl:14, bar:"swept", barW:26, cast:6, lamp:[10, -6, 7], fenders:5, stand:[86, 26],
    body:[[22, 20], [34, 26], [84, 16], [110, 12], [140, 16], [146, 48], [150, 78], [140, 86], [118, 82], [100, 72], [80, 60], [44, 64], [24, 74], [14, 70], [22, 54], [70, 44], [72, 32], [34, 32]],
    spacers:[[94, 42], [132, 38]], seats:[[48, 62, 36, 9]],
    frameMarks:c => [{k:"text", text:c.word("police"), x:c.S(122), y:c.S(68), size:c.S(4.8)}, {k:"shield", x:c.S(36), y:c.S(56), r:c.S(5)}],
    extra:c => { motoExtra([92, 14, 42, 28], [10, 4])(c);
      const {S, t, parts, z2} = c;
      saddleBags(c);
      if(c.fairing) c.fairing(S(16), S(12), S(22));
      /* the light post stands on the strip of the side cases (its hole), in the gap between the frames; the bar sits on its nose, the lights on toothpicks */
      const bh = Math.max(S(4), 6.6), [xs, yb] = c.bgs, NH = 3, xb = xs + c.LW / 2, bz = S(10) + 2.6;
      const post = c.grow(c.strip([xs, yb], [xs, S(80) + bh / 2], c.LW), [[xs, yb, c.bossR(c.LW)]]), nose = [[xs, S(80) - NH / 2], [xb + t, S(80) - NH / 2], [xb + t, S(80) + NH / 2], [xs, S(80) + NH / 2]];
      parts.push({name:"PP", outer:M.union(post.outer, nose), holes:[c.sqH(xs, yb, c.LW)], t, pos:[0, 0, -t / 2], mat:"wood2"});
      parts.push({name:"PB", outer:RR(-bz, S(80) - bh / 2, 2 * bz, bh, 1), holes:[rect(-t / 2, S(80) - NH / 2, t, NH)], t, pos:[xb, 0, 0], rot:V, mat:"wood2"});
      const pb = parts[parts.length - 1];
      [1, -1].forEach(sg => { parts.push({name:"PL" + (sg > 0 ? "r" : "l"), outer:circle(sg * S(10), S(80), Math.max(S(3.6), 2.6), 18), holes:[], t, pos:[xb + t, 0, 0], rot:V, mat:"wood2", marks:[{k:"circle", x:sg * S(10), y:S(80), r:S(2.4)}]}); dowels([[sg * S(10), S(80)]], pb, parts[parts.length - 1]); }); }},
  sidecar:{r:24, xr:28, xf:178, rake:32, fl:62, hl:14, bar:"swept", barW:28, spokes:14, tyre:3.6, lamp:[10, -6, 7.5], fenders:5,
    body:[[22, 20], [34, 26], [84, 16], [110, 12], [140, 16], [146, 48], [150, 76], [140, 84], [118, 80], [100, 70], [80, 56], [56, 54], [36, 62], [26, 56], [38, 44], [74, 40], [72, 32], [34, 32]],
    spacers:[[94, 42], [132, 38]], seats:[[58, 56, 30, 9]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(70), size:c.S(5.5)}],
    extra:c => { motoExtra([92, 14, 42, 28], [10, 4])(c);
      const {S, t, parts, moves, z1, z2} = c, zc = z2 + S(38);
      /* the sidecar: a boat on its own wheel, joined to the bike by two plywood struts */
      const wr = S(18), W = [S(96), wr], boat0 = [[S(40), S(22)], [S(118), S(22)], [S(140), S(34)], [S(146), S(52)], [S(120), S(56)], [S(96), S(48)], [S(64), S(52)], [S(40), S(52)]];
      const st = [[S(104), S(34)], [S(118), S(34)]].map(([x, y]) => [c.slide(x, y, c.LW), y]);
      const boat = c.grow(boat0, [[...W, c.rbossR(c.AW)]]);
      /* floor and nose sit between the two boat sides on tabs in closed slots (4 mm of wood round each), no glue */
      const yF = S(22) + 4, fT = [[S(50), S(60)], [S(78), S(88)]], xN = S(132), nT = [[S(38), S(46)]], vh = S(18) - t;
      const slots = [...fT.map(([u, v]) => rect(u, yF, v - u, t)), ...nT.map(([u, v]) => rect(xN, u, t, v - u))];
      [1, -1].forEach(sg => parts.push({name:"SC" + (sg > 0 ? "o" : "i"), outer:boat.outer, holes:[...boat.holes, c.rdH(...W, c.AW), ...slots, ...(sg < 0 ? st.map(p => c.sqH(...p, c.LW)) : [])], t, pos:[0, 0, zc + sg * S(18) - (sg > 0 ? t : 0)], mat:"wood",
        marks:sg > 0 ? [{k:"line", pts:[[S(44), S(42)], [S(136), S(42)]], lw:.8}] : []}));
      parts.push({name:"SCF", outer:tabbed(S(42), S(118), vh, fT, t), holes:[], t, pos:[0, yF, zc], rot:H, mat:"wood"});
      parts.push({name:"SCN", outer:swap(tabbed(S(34), S(50), vh, nT, t)), holes:[], t, pos:[xN, 0, zc], rot:V, mat:"wood"});
      parts.push({name:"SCW", outer:circle(0, 0, wr, 44), holes:[c.sqH(0, 0, c.AW), ...c.castWin(wr, 5, wr * .42, wr - S(5), S(2.2))],
        t, pos:[S(96), wr, zc + S(18) + 1], mat:"wheel", marks:[{k:"circle", x:0, y:0, r:wr - S(3)}], move:"spinS"});
      moves.spinS = {origin:[S(96), wr, 0], axis:"z", spin:true};
      /* the wheel's axle strip turns in round holes of both boat sides; the struts pass the right frame, the engine cover and the boat's inner side */
      parts.push(c.shaftZ("AXS", ...W, zc - S(18), zc + S(18) + 1 + t + 1, c.AW, "spinS"));
      st.forEach((p, i) => { parts.push(c.shaftZ("SR" + i, ...p, z1, zc - S(18) + t, c.LW)); c.pinHole(...p, c.LW); c.engines[0].holeR(c.sqH(...p, c.LW)); }); }}
};
/* side cases of a touring / police bike: two open boxes beside the rear frame, held without glue by one strip that goes across
   the whole bike — through rectangular holes of both frames and of both cases' inner sides (like the footpegs) */
function saddleBags(c){
  /* the strip goes through the frames where they have 4 mm of wood round it (the tail), clear of the rear wheel; the cases hang on
     it: its hole sits 4 mm under their top edge */
  const {S, t, parts, z2, R, r} = c, x = (S(16) + S(46)) / 2, h = Math.max(S(20), 19), e = 4 + t / 2 + .5;
  const pip = (q, P) => { let k = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [xi, yi] = P[i], [xj, yj] = P[j]; if((yi > q[1]) !== (yj > q[1]) && q[0] < (xj - xi) * (q[1] - yi) / (yj - yi) + xi) k = !k; } return k; };
  const ok = (xx, y) => [[0, 0], [0, e], [0, -e], [c.LW / 2 + 4, 0], [-c.LW / 2 - 4, 0]].every(([dx, dy]) => pip([xx + dx, y + dy], c.frame)) && Math.hypot(xx - R[0], y - R[1]) > r + 1.5 + Math.hypot(c.LW, t) / 2;
  let y = S(34) + S(20) - 4 - t / 2 - .5, xb = x;
  { let best = null; for(let dx = 0; dx <= S(10) && best === null; dx += .5) for(const xx of dx ? [x - dx, x + dx] : [x]) for(let yy = 0; yy < S(160); yy += .5)
      if(ok(xx, yy) && (best === null || Math.abs(yy - y - S(8)) < Math.abs(best[1] - y - S(8)))) best = [xx, yy];
    if(best){ xb = best[0]; y = best[1]; } }
  /* each case at least 4 mm wide inside, standing clear of the frame */
  const hz = Math.max(S(5), t + 2.5), zc = z2 + hz + Math.max(S(1), 1);
  const xs = c.slide(xb, y, c.LW), y0 = y + t / 2 + 4 + .5 - h, zs = zc - hz + t + 1.5;
  c.bgs = [xs, y];
  const hw2 = Math.max(S(15), c.LW / 2 + 1.8 + t + 4 + .1), xm = Math.max(xs - hw2 + c.LW / 2 + 8.9, Math.min(xs + hw2 - c.LW / 2 - 8.9, S(31))), xa = xm - hw2, xz = xm + hw2;   /* 1.8 mm of wood between that hole and the end plates' slots */
  [1, -1].forEach(sg => openBox(xa, xz, y0, h, hz, t, {zc:sg * zc, mat:"wood2"}).forEach(p => {
    if(p.name === (sg > 0 ? "XL" : "XR")) p.holes.push(p.name === "XL" ? mx(c.sqH(xs, y, c.LW), xa + xz) : c.sqH(xs, y, c.LW));
    /* the left case is the right one turned round: the same names for the same places, so the guide builds the two alike */
    parts.push(Object.assign(p, {name:(sg > 0 ? p.name : {XR:"XL", XL:"XR", XN:"XB", XB:"XN"}[p.name] || p.name) + (sg > 0 ? "r" : "l")}));
  }));
  parts.push(c.shaftZ("BGS", xs, y, -zs, zs, c.LW)); c.pinHole(xs, y, c.LW);
}
function SP2(c, pts){ return pts.map(([x, y]) => [c.S(x), c.S(y)]); }

/* ---- the ten bicycles ---- */
const BIKES = {
  city:{r:32, xr:34, xf:168, rake:20, fl:52, hl:12, bar:"swept", barW:22, spokes:10, fenders:3, lamp:[10, 2, 5], stand:[80, 26],
    pts:{BB:[86, 28], S:[74, 88], A:[78, 70]}, tubes:[["R", "BB", 4.4], ["R", "A", 4], ["BB", "A", 5], ["BB", [118, 52], 5.4], [[118, 52], "H2", 5.4], ["H1", "H2", 6]],
    joints:[["BB", 7.5], ["A", 5]], spacers:[[86, 28], [100, 40]], seats:[[64, 92, 22, 7, [0, 22]]], pedals:[[86, 28]],
    basket:[8, -16, 26, 16, 12], frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(104), y:c.S(42), size:c.S(4)}]},
  mtb:{r:32, xr:32, xf:166, rake:22, fl:56, hl:12, bar:"riser", barW:24, spokes:8, tyre:4.5, knobby:true, suspension:true, stand:[82, 26],
    pts:{BB:[86, 28], S:[78, 86], A:[80, 74]}, tubes:[["R", "BB", 4.6], ["R", "A", 4], ["BB", "A", 5.4], ["A", "H1", 5], ["BB", "H2", 6], ["H1", "H2", 6.4]],
    joints:[["BB", 8], ["A", 5]], spacers:[[86, 28], [118, 54]], seats:[[66, 92, 22, 6, [0, 20]]], pedals:[[86, 28]],
    frameMarks:c => [{k:"text", text:c.o.text || "MTB", x:c.S(116), y:c.S(60), size:c.S(4.6)}]},
  bmx:{r:24, xr:28, xf:144, rake:16, fl:44, hl:10, bar:"bmx", barW:20, spokes:12, tyre:4, knobby:true, stand:[70, 20],
    pts:{BB:[70, 22], S:[64, 62], A:[64, 56]}, tubes:[["R", "BB", 4.6], ["R", "A", 4.2], ["BB", "A", 5], ["A", "H1", 5], ["BB", "H2", 5.6], ["H1", "H2", 6]],
    joints:[["BB", 7.5], ["A", 5]], spacers:[[70, 22], [96, 40]], seats:[[54, 66, 20, 6, [0, 10]]], pedals:[[70, 22]], crank:13, ring:9,
    pegs:true},
  road:{r:33, xr:33, xf:168, rake:18, fl:50, hl:14, bar:"drop", barW:14, spokes:16, tyre:2.2, stand:[82, 28],
    pts:{BB:[86, 28], S:[76, 92], A:[78, 84]}, tubes:[["R", "BB", 3.6], ["R", "A", 3.2], ["BB", "A", 4.4], ["A", "H1", 4.2], ["BB", "H2", 4.8], ["H1", "H2", 5.6]],
    joints:[["BB", 7], ["A", 4.5]], spacers:[[86, 28], [120, 56]], seats:[[64, 96, 22, 5, [0, 12]]], pedals:[[86, 28]], ring:11,
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(118), y:c.S(80), size:c.S(3.6)}]},
  balance:{r:30, xr:34, xf:164, rake:18, fl:40, hl:12, bar:"flat", barW:22, cast:4, stand:[82, 33],
    pts:{S:[70, 74], L:[96, 36]}, tubes:[["R", "S", 6], ["S", "H1", 6.4], ["R", "L", 6], ["L", "H2", 6.4], ["H1", "H2", 6.4]],
    joints:[["S", 6]], spacers:[[96, 46], [92, 75.5]], seats:[[56, 78, 28, 8]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(104), y:c.S(62), size:c.S(5)}]},
  tandem:{r:26, xr:26, xf:178, rake:20, fl:44, hl:12, bar:"swept", barW:20, spokes:10, stand:[107, 22],
    pts:{BB:[66, 22], B2:[124, 22], S:[58, 74], A:[60, 66], S2:[116, 74], A2:[118, 66]},
    tubes:[["R", "BB", 4.4], ["R", "A", 4], ["BB", "A", 5], ["A", "A2", 5], ["BB", "B2", 5], ["B2", "A2", 5], ["A2", "H1", 5], ["B2", "H2", 5.4], ["H1", "H2", 6]],
    joints:[["BB", 7.5], ["B2", 7.5], ["A", 5], ["A2", 5]], spacers:[[66, 22], [124, 22], [92, 22]], seats:[[50, 80, 20, 6, [0, 14]], [108, 80, 20, 6, [0, 14]]], pedals:[[66, 22], [124, 22]], crank:13, ring:8,
    extra:c => { const {S, t, parts, LW} = c, BT = Math.max(S(3), 4.2), xb = S(104), yb = S(84), yA = yb - LW / 2 - 1, PC = window.polygonClipping;
      /* the stoker's handlebar: a bar with a stem; an arm of the captain's seat plate (one plate with it, no glue) goes back
         through a closed slot of the stem */
      const ST1 = parts.find(q => q.name === "ST1"), stw = t / 2 + 4;
      parts.push({name:"RB", outer:[[-S(14), yb], [-stw, yb], [-stw, yA - LW / 2 - 4], [stw, yA - LW / 2 - 4], [stw, yb], [S(14), yb], [S(14), yb + BT], [-S(14), yb + BT]],
        holes:[rect(-t / 2, yA - LW / 2, t, LW)], t, pos:[xb, 0, 0], rot:V, mat:"wood2"});
      if(ST1 && PC){ const cl = p => [[...p, p[0]]], arm = [[xb - 1, yA - LW / 2], [xb + t + 2, yA - LW / 2], [xb + t + 2, yA + LW / 2], [xb - 1, yA + LW / 2]];
        const u = PC.union(cl(ST1.outer), cl(arm), cl(c.strip([xb + t + 2 + LW / 2, yA], [S(117), S(72)], LW)));
        ST1.outer = u.sort((a, b) => b[0].length - a[0].length)[0][0].slice(0, -1); } }},
  cargo:{r:28, rf:20, xr:30, xf:188, rake:18, fl:40, hl:12, bar:"swept", barW:22, spokes:10, fenders:3, stand:[70, 24],
    pts:{BB:[76, 24], S:[66, 84], A:[68, 72], K:[100, 22], J:[150, 22]},
    tubes:[["R", "BB", 4.4], ["R", "A", 4], ["BB", "A", 5], ["A", [120, 56], 5], [[120, 56], "H1", 5], ["BB", "K", 5], ["K", "J", 5.4], ["J", "H2", 5.4], ["H1", "H2", 6]],
    joints:[["BB", 7.5], ["A", 5]], spacers:[[76, 24], [126, 22]], seats:[[56, 88, 22, 6, [0, 16]]], pedals:[[76, 24]],
    extra:c => { const {S, t, parts, z2} = c; openBox(S(98), S(150), S(25), S(22), S(20), t, {mat:"wood", sideMarks:[{k:"text", text:c.o.text || "KARLO", x:S(124), y:S(36), size:S(5)}]}).forEach(p => parts.push(p)); c.cargoZ = S(20); }},
  fatbike:{r:34, xr:34, xf:166, rake:22, fl:54, hl:12, bar:"riser", barW:24, spokes:6, tyre:7, fat:true, knobby:true, stand:[82, 28],
    pts:{BB:[86, 30], S:[78, 88], A:[80, 76]}, tubes:[["R", "BB", 5.4], ["R", "A", 4.8], ["BB", "A", 6], ["A", "H1", 6], ["BB", "H2", 6.6], ["H1", "H2", 7]],
    joints:[["BB", 8.5], ["A", 5.5]], spacers:[[86, 30], [120, 58]], seats:[[66, 94, 22, 7, [0, 20]]], pedals:[[86, 30]], fw:4.4,
    frameMarks:c => [{k:"text", text:c.o.text || "FAT", x:c.S(118), y:c.S(62), size:c.S(5)}]},
  beach:{r:30, xr:34, xf:170, rake:24, fl:54, hl:12, bar:"swept", barW:28, spokes:12, tyre:5, fenders:5, lamp:[10, -8, 5.5], stand:[80, 26],
    pts:{BB:[88, 26], S:[76, 84], A:[78, 72], C1:[104, 58], C2:[110, 34]},
    tubes:[["R", "BB", 4.6], ["R", "A", 4.2], ["BB", "A", 5], ["A", "C1", 5], ["C1", "H1", 5], ["BB", "C2", 5.4], ["C2", "H2", 5.4], ["H1", "H2", 6], ["C1", "C2", 3]],
    joints:[["BB", 8], ["A", 5], ["C1", 3.4], ["C2", 3.4]], spacers:[[88, 26], [116, 30]], seats:[[64, 90, 26, 9, [0, 18]]], pedals:[[88, 26]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(98), y:c.S(64), size:c.S(4)}]},
  trike:{r:18, rf:30, xr:44, xf:150, rake:12, fl:34, hl:16, bar:"swept", barW:22, cast:4, noChain:true, rearZ:24, frontCrank:true,
    pts:{S:[86, 60], K:[56, 30]}, tubes:[["R", "K", 7], ["K", "S", 6.4], ["S", "H2", 6.4], ["H1", "H2", 6.6], ["K", [110, 46], 6]],
    joints:[["S", 6], ["K", 7]], spacers:[[60, 30], [104, 50]], seats:[[74, 64, 26, 9]],
    extra:c => {   /* pedals on the front hub, two rear wheels on a long axle */
      const {S, t, parts, F, R, zf2} = c;
      [1, -1].forEach(sg => {
        const z = sg > 0 ? zf2 + .6 : -(zf2 + .6) - t, q = sg > 0 ? -PI / 2 : PI / 2, end = [Math.cos(q) * S(12), Math.sin(q) * S(12)];
        const arm = c.grow(capsule([0, 0], end, Math.max(S(3), 2.2)), [[0, 0, c.bossR(c.AW)], [...end, c.PB]]);
        parts.push({name:"TC" + (sg > 0 ? "r" : "l"), outer:arm.outer, holes:[...arm.holes, c.sqH(0, 0, c.AW), c.sqH(...end, c.PT)], t, pos:[F[0], F[1], z], mat:"wood2", move:"steer"});
        parts.push({name:"TP" + (sg > 0 ? "r" : "l"), outer:c.pedalOut(F[0] + end[0], S(5), sg), holes:[], t, pos:[0, F[1] + end[1] - t / 2, sg > 0 ? z + t + S(5) : z - S(5)], rot:H, mat:"wood", move:"steer"});
      });
      const zr = S(24);
      [1, -1].forEach(sg => parts.push({name:"TW" + (sg > 0 ? "r" : "l"), outer:circle(0, 0, S(18), 44), holes:[c.sqH(0, 0, c.AW), ...c.castWin(S(18), 4, S(7), S(13), S(2.2))],
        t, pos:[R[0], R[1], sg > 0 ? zr : -zr - t], mat:"wheel", marks:[{k:"circle", x:0, y:0, r:S(15.5)}], move:"spinR"}));
      c.rearWide = zr; }}
};
/* the trike's rear wheel between the frames is replaced by the two outside ones */
function bike(o){
  /* volume (owner: «велосипед слишком плоский»): every wheel is two plies (a fat bike three) pressed together on the square
     axle strip, so tyres are chunky and the frames stand wider apart; the saddle gets a cushion on toothpicks */
  const B0 = BIKES[o.type] || BIKES.city, M = Object.assign({}, B0, {wl:B0.fat ? 3 : 2, cushion:true, bag:true}), m = twoWheel(o, M);
  if(o.type === "trike") m.parts = m.parts.filter(p => !/^WR/.test(p.name));
  if(o.type === "trike") m.size.d = Math.max(m.size.d, 2 * 24 * o.L / 200 + 8);
  return m;
}

/* ---- the kinds and their options ---- */
Object.assign(STM.KINDS.car, {type:["fire", "police", "ambulance", "bus", "taxi", "jeep", "pickup", "dump", "tractor", "race"], L:[140, 260, 200, 10]});
delete STM.KINDS.car.layers; delete STM.KINDS.car.wheels;
STM.KINDS.moto = {type:["sport", "chopper", "cross", "scooter", "cruiser", "touring", "cafe", "enduro", "mpolice", "sidecar"], L:[140, 260, 200, 10], ply:["3", "2"]};
STM.KINDS.bike = {type:["city", "mtb", "bmx", "road", "balance", "tandem", "cargo", "fatbike", "beach", "trike"], L:[140, 260, 200, 10], ply:["3", "2"]};
window.STK = {car, moto, bike};
/* the car body engine, shared with other kits built the same way (kd-tank.js: hull and turret) */
STM.kitCar = kitCar;
})();
