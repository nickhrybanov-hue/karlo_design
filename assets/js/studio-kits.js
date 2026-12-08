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
  const L = x1 - x0, tabsX = [[x0 + L * .25 - 4, x0 + L * .25 + 4], [x0 + L * .75 - 4, x0 + L * .75 + 4]], tabsY = [[y0 + e + t + (h - e - t) * .3, y0 + e + t + (h - e - t) * .6]];
  const slots = [...tabsX.map(([u, v]) => rect(u, y0 + e, v - u, t)), ...tabsY.map(([u, v]) => rect(x0 + e, u, t, v - u)), ...tabsY.map(([u, v]) => rect(x1 - e - t, u, t, v - u))];
  const sideMarks = opt.sideMarks || [];
  out.push({name:"XR", outer:rect(x0, y0, L, h), holes:slots, t, pos:[0, 0, zc + hz - t], mat, marks:sideMarks, move:mv});
  out.push({name:"XL", outer:mx(rect(x0, y0, L, h), x1 + x0), holes:slots.map(q => mx(q, x1 + x0)), t, pos:[x1 + x0, 0, zc - hz + t], rot:FLIP, mat, marks:mxMarks(sideMarks, x1 + x0), move:mv});
  out.push({name:"XF", outer:tabbed(x0 + e, x1 - e, vh, tabsX, t), holes:[], t, pos:[0, y0 + e, -zc], rot:H, mat, move:mv});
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
  const prof = SP(sp.prof), Lf = prof[prof.length - 1][0], yb = prof[0][1], yF = S(sp.yF || sp.prof[0][1] + 4);
  const parts = [], moves = {}, extras = [], sideHoles = [], ears = [];
  const ctx = {o, t, s, S, SP, W, hw, vh, Lf, yb, yF, parts, moves, extras, sideHoles, ears, word:k => word(k, o)};
  const axles = sp.axles.map(a => ({x:S(a.x), r:S(a.r), ya:S(a.r), thru:a.thru}));
  const cOff = M.hingeOff(t), rT = M.tongueR(t);
  ctx.cOff = cOff;
  const segOf = j => { if(j < 0 || j >= prof.length - 1) return null; const A = prof[j], B = prof[j + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]); return {d:[(B[0] - A[0]) / l, (B[1] - A[1]) / l], len:l}; };
  const convex = (d1, d2) => !d1 || !d2 || d1.d[0] * d2.d[1] - d1.d[1] * d2.d[0] < 0;   /* the outline is clockwise: a right turn is an outer corner */
  /* hinged plates of the profile: where they sit along their segment, their tongue, the hinge axis (a round hole in each side) */
  const segCfg = i => (sp.seg && sp.seg[i]) || {};
  const hingeOf = i => {
    const A = prof[i], B = prof[i + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], n = [d[1], -d[0]], mv = segCfg(i).move, me = segOf(i);
    const cs = convex(segOf(i - 1), me), ce = convex(me, segOf(i + 1)), st = mv.at === "start";
    const hingeEnd = c => c ? Math.max(2 * t + .5, rT + 1) : Math.max(t, cOff - M.TONGUE / 2), freeEnd = c => c ? 2 * t + .5 : t;
    const u0 = st ? hingeEnd(cs) : freeEnd(cs), u1 = len - (st ? freeEnd(ce) : hingeEnd(ce)), uc = st ? u0 + M.TONGUE / 2 : u1 - M.TONGUE / 2;
    return {u0, u1, tabs:[st ? [u0, u0 + M.TONGUE] : [u1 - M.TONGUE, u1]], ax:[A[0] + d[0] * uc + n[0] * cOff, A[1] + d[1] * uc + n[1] * cOff]};
  };
  const hinges = [];
  for(let i = 0; i < prof.length - 1; i++){ const c = segCfg(i), A = prof[i], B = prof[i + 1]; if(c.move && !c.open && Math.hypot(B[0] - A[0], B[1] - A[1]) >= 5 * t) hinges.push(hingeOf(i).ax); }
  const keep = rT + M.WOOD;                                   /* wood round a hinge hole */
  const clearOfHinges = h => hinges.reduce((q, [x, y]) => q && M.cut(q, circle(x, y, keep, 24)), h);
  /* the bottom edge, front to rear, with the wheel arches */
  const bottom = [];
  [...axles].sort((a, b) => b.x - a.x).forEach(a => {
    if(a.thru){ sideHoles.push(circle(a.x, a.ya, M.shaftR(t), 20)); ears.push(circle(a.x, a.ya, M.shaftR(t) + 4, 28)); return; }
    const top = Math.min(...[-1, -.5, 0, .5, 1].map(k => Math.max(...M.ysAt(prof, a.x + k * (a.r + S(4))))));   /* keep wood (and the plate slots) above the arch */
    const R = Math.min(a.r + S(4), top - 2 * t - 4 - a.ya, ...hinges.map(([x, y]) => Math.hypot(x - a.x, y - a.ya) - keep)), dy = yb - a.ya; if(R < a.r || Math.abs(dy) >= R) return;
    const a0 = Math.asin(dy / R); arc(a.x, a.ya, R, a0, PI - a0, 22).forEach(p => bottom.push(p));
  });
  const outline = [...prof, ...bottom];

  /* plates along the profile: each segment becomes a plate inset by t, its tabs going through slots in both sides.
     A hinged plate (hood, trunk lid, tailgate, back hatch) has no tabs: it sits cOff deep, and two tongues at its hinge end
     go into round holes of the sides and turn there, like the lid of the box. */
  for(let i = 0; i < prof.length - 1; i++){
    const A = prof[i], B = prof[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy);
    const cfg = segCfg(i);
    if(cfg.open || len < 5 * t) continue;
    const d = [dx / len, dy / len], n = [d[1], -d[0]], mv = cfg.move;
    const P = (u, off) => [A[0] + d[0] * u + n[0] * off, A[1] + d[1] * u + n[1] * off];
    let u0 = t, u1 = len - t, off = 2 * t, tabs = [];
    if(!mv){
      const fr = cfg.tabs || (() => { const k = Math.max(1, Math.round(len / S(38))); return Array.from({length:k}, (_, j) => (j + .5) / k); })();
      const w = Math.min(S(10), (len - 4 * t) / (2 * fr.length));
      /* a tab keeps clear of the hinge holes: moved along a little, or left out */
      const near = (a, b) => hinges.some(h => [a, (a + b) / 2, b].some(u => [t, 1.5 * t, 2 * t].some(o => Math.hypot(P(u, o)[0] - h[0], P(u, o)[1] - h[1]) < keep)));
      fr.forEach(q => { for(const sh of [0, 2, -2, 4, -4, 6, -6, 8, -8]){ const a = q * len - w / 2 + sh, b = a + w; if(a >= 2 * t && b <= len - 2 * t && !near(a, b)){ tabs.push([a, b]); return; } } });
      tabs.forEach(([a, b]) => sideHoles.push([P(a, t), P(b, t), P(b, 2 * t), P(a, 2 * t)]));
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
    const f = {kind, A, B, d, n, len, off, y0:Math.min(A[1], B[1]) + t, y1:Math.max(A[1], B[1]) - t, x0:A[0] + t, x1:B[0] - t};
    Object.assign(part, {name:"P" + i, holes:cfg.holes ? cfg.holes(f, ctx) : [], t, mat:cfg.mat || "wood", marks:cfg.marks ? cfg.marks(f, ctx) : []});
    if(mv) part.move = mv.key;
    parts.push(part);
  }

  /* floor with tabs, and the axle brackets under it */
  const low = sideHoles.map(h => { const xs = h.map(p => p[0]), ys = h.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys)]; }).filter(b => b[2] < yF + t + 4);   /* slots and holes low on the sides */
  const busy = x => axles.some(a => !a.thru && Math.abs(x - a.x) < a.r + S(8)) || (sp.walls || []).some(w => Math.abs(x - S(w.x)) < S(8)) || low.some(b => x > b[0] - 4 && x < b[1] + 4);
  const mvEnd = j => sp.seg && sp.seg[j] && sp.seg[j].move;
  const fx0 = prof[0][0] + (mvEnd(0) ? cOff + t / 2 + .5 : 2 * t), fx1 = Lf - (mvEnd(prof.length - 2) ? cOff + t / 2 + .5 : 2 * t), fTabs = [];
  for(let x = fx0 + S(10); x < fx1 - S(12); x += S(6)){ if(!busy(x) && !busy(x + S(10)) && (!fTabs.length || x - fTabs[fTabs.length - 1][1] > S(26))){ fTabs.push([x, x + S(10)]); } }
  fTabs.forEach(([u, v]) => sideHoles.push(rect(u, yF, v - u, t)));
  const zb = hw - t - S(6), floorHoles = [];
  const rS = M.shaftR(t), bw = Math.max(S(8), rS + 4), bd = Math.max(S(7), rS + 4);
  axles.forEach((a, i) => {
    if(a.thru || a.ya > yF - S(5)) return;
    const u = a.x - S(4), v = a.x + S(4);
    floorHoles.push(rect(u, -zb, v - u, t), rect(u, zb - t, v - u, t));
    [1, -1].forEach(sg => parts.push({name:"AB" + (i + 1) + (sg > 0 ? "r" : "l"), outer:[[a.x - bw, a.ya - bd], [a.x + bw, a.ya - bd], [a.x + bw, yF], [v, yF], [v, yF + t], [u, yF + t], [u, yF], [a.x - bw, yF]],
      holes:[circle(a.x, a.ya, rS, 20)], t, pos:[0, 0, sg > 0 ? zb - t : -zb], mat:"wood"}));
  });
  parts.push({name:"F", outer:tabbed(fx0, fx1, vh, fTabs, t), holes:floorHoles, t, pos:[0, yF, 0], rot:H, mat:"wood", marks:sp.floorMarks ? sp.floorMarks(ctx) : []});

  /* inner walls across the body (cab back of a pickup, ...) */
  (sp.walls || []).forEach((w, i) => {
    const x = S(w.x) + (w.dt || 0) * t, y0 = yF + t, y1 = typeof w.y1 === "function" ? w.y1(ctx) : S(w.y1), hh = y1 - y0, tb = [[y0 + hh * .2, y0 + hh * .2 + S(9)], [y0 + hh * .7 - S(9), y0 + hh * .7]];
    tb.forEach(([u, v]) => sideHoles.push(rect(x, u, t, v - u)));
    parts.push({name:"WL" + i, outer:swap(tabbed(y0, y1, vh, tb, t)), holes:w.holes ? w.holes(ctx) : [], t, pos:[x, 0, 0], rot:V, mat:"wood", marks:w.marks ? w.marks(ctx) : []});
  });

  /* doors, hinged near the front edge: knuckles with round holes above and below, tongues of the door turning in them */
  const sideMarks = sp.sideMarks ? sp.sideMarks(ctx) : [];
  const lim = M.sideLimits(outline, yF + t, t);
  (sp.doors || []).forEach((dr, i) => {
    const pts = SP(dr.pts), win = dr.win ? SP(dr.win) : null;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), xh = Math.max(...xs), xl = Math.min(...xs), yl = Math.min(...ys), yh = Math.max(...ys);
    const dm = [{k:"rect", x:xl + S(3), y:yl + (yh - yl) * .45, w:S(7), h:S(1.6), r:S(.8), fill:true}, ...(dr.marks ? dr.marks(ctx, {xl, xh, yl, yh}) : [])];
    const hole = M.hingeDoor({hole:clearOfHinges(pts) || pts, xh, t, hw, lim, win, marks:dm, key:"d" + i, name:"D" + i, Lf, mx, mxMarks, parts, moves});
    if(hole) sideHoles.push(hole);
    else sideMarks.push({k:"poly", pts}, ...(win ? [{k:"poly", pts:win}] : []), ...dm);   /* too small to hinge: the door is engraved */
  });
  (sp.wins || []).forEach(w => { const h = clearOfHinges(SP(w)); if(h) sideHoles.push(h); });

  /* bumpers and headlights */
  if(sp.bumpF){ const bw = hw + S(2), [y, h] = sp.bumpF;
    parts.push({name:"BF", outer:RR(-bw, S(y), 2 * bw, S(h), S(3)), holes:[], t, pos:[Lf, 0, 0], rot:V, mat:"wood2",
      marks:[{k:"rect", x:-S(9), y:S(y) + S(h) * .2, w:S(18), h:S(h) * .6, r:S(1)}, {k:"text", text:sp.plate || (o.text ? o.text.slice(0, 6) : "KARLO"), x:0, y:S(y) + S(h) / 2, size:Math.min(S(h) * .45, S(4.6))},
        ...[-1, 1].map(sg => ({k:"circle", x:sg * (bw - S(4)), y:S(y) + S(h) / 2, r:S(1.1), fill:true}))]}); }
  if(sp.bumpR){ const bw = hw + S(1.5), [y, h] = sp.bumpR;
    parts.push({name:"BR", outer:RR(-bw, S(y), 2 * bw, S(h), S(3)), holes:[], t, pos:[prof[0][0], 0, 0], rot:BK, mat:"wood2", marks:[{k:"rect", x:-S(8), y:S(y) + S(h) * .2, w:S(16), h:S(h) * .6, r:S(1)}]}); }
  (sp.lights || []).forEach(([u, y, r], i) => [-1, 1].forEach(sg => parts.push({name:"HL" + i + (sg < 0 ? "a" : "b"), outer:circle(sg * S(u), S(y), S(r), 32), holes:[], t, pos:[Lf - t, 0, 0], rot:V, mat:"wood2",
    marks:[{k:"circle", x:sg * S(u), y:S(y), r:S(r) * .68}, {k:"circle", x:sg * S(u), y:S(y), r:S(r) * .25, fill:true}]})));

  wheelSet(parts, moves, axles, hw + 1, t, S, sp.tread);
  if(sp.extra) sp.extra(ctx);

  /* the two sides (with any ears the extras added for their hinges) */
  const side = ctx.ears.length ? M.union(outline, ...ctx.ears) : outline;
  parts.push({name:"SR", outer:side, holes:sideHoles, t, pos:[0, 0, hw - t], mat:"wood", marks:sideMarks});
  parts.push({name:"SL", outer:mx(side, Lf), holes:sideHoles.map(h => mx(h, Lf)), t, pos:[Lf, 0, -hw + t], rot:FLIP, mat:"wood", marks:mxMarks(sideMarks, Lf)});
  const top = Math.max(...prof.map(p => p[1]), ...(ctx.topY ? [ctx.topY] : []));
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
const lightBar = (ctx, x0, w, y, words) => {   /* a light bar on the roof: two layers, lights engraved */
  const {S, t, parts, vh} = ctx, hz = Math.min(S(15), vh - S(2));
  parts.push({name:"LB1", outer:RR(S(x0), -hz, S(w), 2 * hz, S(2)), holes:[], t, pos:[0, y, 0], rot:H, mat:"wood2"});
  parts.push({name:"LB2", outer:RR(S(x0 + 1.5), -hz + S(2), S(w - 3), 2 * hz - S(4), S(2.5)), holes:[], t, pos:[0, y + t, 0], rot:H, mat:"wood2",
    marks:[-1, 1].map(k => ({k:"rect", x:S(x0 + 3), y:k > 0 ? S(2) : -hz + S(3.5), w:S(w - 6), h:hz - S(5.5), r:S(1.5), fill:k > 0}))});
  ctx.topY = Math.max(ctx.topY || 0, y + 2 * t);
};

/* ---- the ten cars ---- */
const raceEx = c => Math.max(c.S(24), c.S(18) + c.t + 5);   /* height of the race car's exhaust strips */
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
      const {S, t, parts} = c, y = S(78) - t;
      parts.push({name:"TS0", outer:RR(S(82), -S(12), S(12), S(24), S(2)), holes:[], t, pos:[0, y, 0], rot:H, mat:"wood2"});
      parts.push({name:"TS", outer:RR(-S(14), y + t, S(28), S(11), S(3)), holes:[], t, pos:[S(86.5), 0, 0], rot:V, mat:"wood2",
        marks:[{k:"text", text:c.word("taxi"), x:0, y:y + t + S(5.5), size:S(5.4)}, {k:"rect", x:-S(12.5), y:y + t + S(1.2), w:S(25), h:S(8.6), r:S(2)}]});
      c.topY = y + t + S(11);
    }},
  ambulance:{W:72, prof:[[0, 20], [0, 96], [146, 96], [164, 70], [192, 64], [197, 58], [197, 20]], axles:[{x:42, r:16}, {x:160, r:16}],
    doors:[{pts:[[130, 42], [166, 42], [166, 58], [152, 76], [130, 76]], win:[[134, 58], [160, 58], [149, 72], [134, 72]]}],
    wins:[[[18, 70], [44, 70], [44, 86], [18, 86]]],
    seg:{0:{move:{key:"hatch", at:"end", open:-1.45}, marks:(f, c) => [...tail(c, 34, 30), {k:"line", pts:[[0, c.S(30)], [0, c.S(88)]], lw:.6},
        ...[-1, 1].flatMap(sg => [{k:"rect", x:sg > 0 ? c.S(5) : -c.S(19), y:c.S(64), w:c.S(14), h:c.S(18), r:c.S(2)}, {k:"rect", x:sg * c.S(3) - c.S(1), y:c.S(54), w:c.S(2), h:c.S(7), r:c.S(1), fill:true}])]},
      1:{marks:(f, c) => [{k:"rect", x:c.S(40), y:-c.S(12), w:c.S(30), h:c.S(24), r:c.S(3)}]},
      2:{holes:(f, c) => plateWin(f, c, 4)},
      5:{marks:(f, c) => [...grille(-c.S(16), c.S(16), c.S(26), c.S(46), 7, c.S)]}},
    bumpF:[15, 10], bumpR:[16, 9], lights:[[26, 48, 5]],
    sideMarks:c => { const {S} = c, cx = S(92), cy = S(74), a = S(4), b = S(12);
      return [{k:"line", pts:[[S(3), S(52)], [S(126), S(52)]], lw:.6}, {k:"line", pts:[[S(3), S(58)], [S(126), S(58)]], lw:.6},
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
      const {S, t, parts, vh} = c, xo = c.cOff - t / 2;
      /* the spare wheel on the hatch (the whole back plate, hinged at the top) */
      parts.push({name:"SPW", outer:circle(0, S(58), S(17), 44), holes:[], t, pos:[xo, 0, 0], rot:BK, mat:"wheel", move:"hatch",
        marks:[{k:"circle", x:0, y:S(58), r:S(14.5)}, ...Array.from({length:16}, (_, j) => { const q = j * PI / 8; return {k:"line", pts:[[Math.cos(q) * S(14.5), S(58) + Math.sin(q) * S(14.5)], [Math.cos(q) * S(16.5), S(58) + Math.sin(q) * S(16.5)]], lw:1}; })]});
      parts.push({name:"SPH", outer:circle(0, S(58), S(9), 32), holes:[], t, pos:[xo - t, 0, 0], rot:BK, mat:"wood2", move:"hatch", marks:[{k:"circle", x:0, y:S(58), r:S(3.5)}]});
      /* roof rack: two rails, three bars (one-ply strips through rectangular holes of the rails) */
      const y = S(86) - t, hR = Math.max(S(6), t + 8), yb = y + hR / 2, bw = 4;
      [1, -1].forEach(sg => parts.push({name:"RK" + (sg > 0 ? "r" : "l"), outer:[[S(10), y], [S(112), y], [S(112), y + hR / 2], [S(112) - hR, y + hR], [S(10) + hR, y + hR], [S(10), y + hR / 2]],
        holes:[S(30), S(60), S(90)].map(x => rect(x - bw / 2 - .1, yb - t / 2 - .1, bw + .2, t + .2)), t, pos:[0, 0, sg > 0 ? vh - S(4) - t : -vh + S(4)], mat:"wood2"}));
      [S(30), S(60), S(90)].forEach((x, i) => parts.push(strip("RB" + (i + 1), [x, yb, -vh + S(2)], [x, yb, vh - S(2)], bw, t, "wood2")));
      c.topY = y + hR;
    }},
  pickup:{W:74, prof:[[0, 22], [0, 56], [84, 56], [84, 88], [126, 88], [140, 64], [194, 61], [197, 55], [197, 22]], axles:[{x:44, r:18}, {x:156, r:18}], tread:"lug",
    doors:[{pts:[[98, 32], [124, 32], [124, 62], [112, 79], [98, 79]], win:[[102, 60], [120, 60], [110, 75], [102, 75]]}],
    walls:[{x:84, dt:1, y1:c => c.S(88) - 2 * c.t, holes:c => [RR(-c.S(16), c.S(68), c.S(32), c.S(11), c.S(2))]}],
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
      box.forEach(p => {
        if(p.name === "XF") p.outer = M.union(p.outer, rect(x0 + e, -hw, M.TONGUE, 2 * hw));
        if(p.name === "XR") p.holes.push(slot);
        if(p.name === "XL") p.holes.push(mx(slot, x1 + x0));
        parts.push(p);
      });
      c.ears.push(M.union(circle(xa, ya, rk, 28), rect(xa - rk, S(36) - 2, 2 * rk, ya - S(36) + 2)));
      c.sideHoles.push(circle(xa, ya, rT, 20));
      moves.bed = {origin:[xa, ya, 0], axis:"z", open:.72};
      c.topY = y0 + S(40);
    }},
  tractor:{W:70, yF:40, prof:[[0, 26], [0, 60], [16, 60], [16, 116], [92, 116], [92, 76], [194, 73], [197, 68], [197, 26]], axles:[{x:50, r:30, thru:true}, {x:162, r:17}], tread:"lug",
    doors:[{pts:[[30, 64], [78, 64], [78, 108], [30, 108]], win:[[34, 68], [74, 68], [74, 104], [34, 104]]}],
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
      /* fenders over the big rear wheels */
      [1, -1].forEach(sg => parts.push({name:"FD" + (sg > 0 ? "r" : "l"), outer:ringSector(S(50), S(30), S(33), S(37), .25, PI - .25, 24), holes:[], t,
        pos:[0, 0, sg > 0 ? hw + 1 + t * .5 : -(hw + 1 + t * 1.5)], mat:"wood2"}));
    }},
  race:{W:76, prof:[[0, 18], [0, 40], [54, 44], [74, 60], [108, 60], [138, 44], [194, 36], [197, 32], [197, 18]], axles:[{x:40, r:15}, {x:160, r:15}],
    doors:[{pts:[[74, 24], [114, 24], [114, 44], [106, 52], [80, 52], [74, 46]], win:[[80, 40], [108, 40], [102, 48], [82, 48]],
      marks:(c, b) => [{k:"circle", x:(b.xl + b.xh) / 2, y:c.S(32), r:c.S(6.5)}, {k:"text", text:c.o.text ? c.o.text.slice(0, 2) : "7", x:(b.xl + b.xh) / 2, y:c.S(32), size:c.S(7)}]}],
    seg:{0:{marks:(f, c) => tail(c, 32, 28), holes:(f, c) => [1, -1].map(sg => rect(sg * c.S(16) - 3.3, raceEx(c) - c.t / 2 - .2, 6.6, c.t + .4))}, 2:{holes:(f, c) => plateWin(f, c, 5)}, 4:{holes:(f, c) => plateWin(f, c, 4)},
      5:{move:{key:"hood", at:"start", open:.7}, marks:(f, c) => [{k:"line", pts:[[c.S(4), -c.S(5)], [f.len - c.S(4), -c.S(5)]], lw:2.2}, {k:"line", pts:[[c.S(4), c.S(5)], [f.len - c.S(4), c.S(5)]], lw:2.2}]}},
    bumpF:[14, 8],
    sideMarks:c => [{k:"line", pts:[[c.S(3), c.S(36)], [c.S(70), c.S(36)]], lw:1.6}, {k:"line", pts:[[c.S(118), c.S(36)], [c.S(194), c.S(32)]], lw:1.6}],
    extra:c => {
      const {S, t, parts, hw} = c;
      [1, -1].forEach(sg => parts.push({name:"WS" + (sg > 0 ? "r" : "l"), outer:[[S(6), S(38)], [S(16), S(38)], [S(14), S(60)], [S(4), S(60)]], holes:[], t, pos:[0, 0, sg > 0 ? S(12) : -S(12) - t], mat:"wood2"}));
      parts.push({name:"WG", outer:RR(-S(2), -hw - S(2), S(24), 2 * hw + S(4), S(3)), holes:[], t, pos:[0, S(60), 0], rot:H, mat:"wood2",
        marks:[{k:"line", pts:[[S(2), -hw], [S(2), hw]], lw:.5}]});
      [1, -1].forEach(sg => { const y = raceEx(c), z = sg * S(16);   /* exhausts: strips through the back plate, glued */
        parts.push({name:"EX" + (sg > 0 ? "r" : "l"), outer:rect(-S(6), -z - 3, S(6) + 2 * t, 6), holes:[], t, pos:[0, y - t / 2, 0], rot:H, mat:"wood2"}); });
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
  const rake = sp.rake * PI / 180, ax = [-Math.sin(rake), Math.cos(rake)];
  const F = [S(sp.xf), rf], H2 = [F[0] + ax[0] * S(sp.fl), F[1] + ax[1] * S(sp.fl)], H1 = [H2[0] + ax[0] * S(sp.hl), H2[1] + ax[1] * S(sp.hl)];
  const wt = sp.fat ? 2 * t : t;                        /* wheel thickness */
  const z1 = wt / 2 + .5, z2 = z1 + t;                 /* frames: z1..z2 each side */
  const zf = Math.max(z2 + .8, wt / 2 + t + .3), zf2 = zf + t; /* fork legs */
  const ctx = {o, t, s, S, SP, R, F, H1, H2, ax, r, rf, z1, z2, zf, zf2, parts, moves, extras, word:k => word(k, o)};

  /* ---- the frame outline ---- */
  let frame, holes = [];
  if(sp.tubes){
    const PC = window.polygonClipping, pt = k => typeof k === "string" ? ({R, F, H1, H2}[k] || SP([sp.pts[k]])[0]) : SP([k])[0];
    const polys = sp.tubes.map(([a, b, w]) => [[...capsule(pt(a), pt(b), S(w || 3.6) / 2), capsule(pt(a), pt(b), S(w || 3.6) / 2)[0]]]);
    (sp.joints || []).forEach(([k, rr]) => { const c = circle(...pt(k), S(rr), 24); polys.push([[...c, c[0]]]); });
    const u = PC ? PC.union(...polys) : [polys[0]];
    const big = u.map(pg => pg.map(ring => ring.slice(0, -1))).sort((a, b) => b[0].length - a[0].length)[0];
    frame = big[0]; holes = big.slice(1);
  }else frame = smooth(SP(sp.body), sp.smooth === undefined ? 2 : sp.smooth);
  holes.push(circle(...R, 2.6, 14));
  /* spacers between the frames: small plates across, their tabs through slots in both frames */
  const spacers = (sp.spacers || []).map(k => typeof k === "string" ? SP([sp.pts[k]])[0] : SP([k])[0]);
  spacers.forEach(([x, y], i) => {
    const h = S(5.2);
    holes.push(rect(x - t / 2, y - h / 2, t, h));
    parts.push({name:"SP" + i, outer:[[-z1, y - h / 2 - S(1.5)], [z1, y - h / 2 - S(1.5)], [z1, y - h / 2], [z2, y - h / 2], [z2, y + h / 2], [z1, y + h / 2], [z1, y + h / 2 + S(1.5)], [-z1, y + h / 2 + S(1.5)], [-z1, y + h / 2], [-z2, y + h / 2], [-z2, y - h / 2], [-z1, y - h / 2]],
      holes:[], t, pos:[x - t / 2, 0, 0], rot:V, mat:"wood2"});
  });
  const fMarks = sp.frameMarks ? sp.frameMarks(ctx) : [];
  const Lm = S(400);
  parts.push({name:"FR", outer:frame, holes, t, pos:[0, 0, z1], mat:"wood", marks:fMarks});
  parts.push({name:"FL", outer:mx(frame, Lm), holes:holes.map(h => mx(h, Lm)), t, pos:[Lm, 0, -z1], rot:FLIP, mat:"wood", marks:mxMarks(fMarks, Lm)});

  /* ---- wheels ---- */
  const wheel = (name, c, rr, z, key, front) => {
    const m = [], hs = [circle(0, 0, 2.6, 14)];
    if(sp.spokes){   /* a bicycle wheel: the spokes are what is left between the cut windows */
      /* spokes and the tyre ring stay at least 4 mm wide, whatever the scale: thinner wood burns or breaks under the laser */
      const n = sp.spokes, r0 = Math.max(S(5), rr * .2), r1 = rr - Math.max(S(sp.tyre || 3.4), 4), gap = Math.max(S(1.1), 2) / 2;
      for(let i = 0; i < n; i++){ const a0 = i * 2 * PI / n + gap / r1 * 2, a1 = (i + 1) * 2 * PI / n - gap / r1 * 2; hs.push(ringSector(0, 0, r0 + S(1), r1, a0 + S(.9) / r0, a1 - S(.9) / r0, 10)); }
      m.push({k:"circle", x:0, y:0, r:rr - S(1)});
    }else{
      m.push({k:"circle", x:0, y:0, r:rr - S(3.4)}, {k:"circle", x:0, y:0, r:rr * .32});
      const n = sp.cast || 5; for(let i = 0; i < n; i++){ const q = i * 2 * PI / n; hs.push(capsule([Math.cos(q) * rr * .42, Math.sin(q) * rr * .42], [Math.cos(q) * (rr - S(6.5)), Math.sin(q) * (rr - S(6.5))], S(2.6))); }
    }
    const tr = sp.knobby ? 22 : 30;
    for(let i = 0; i < tr; i++){ const q = i * 2 * PI / tr, a = rr - S(sp.knobby ? 2.8 : 1.6); m.push({k:"line", pts:[[Math.cos(q) * a, Math.sin(q) * a], [Math.cos(q) * (rr - S(.5)), Math.sin(q) * (rr - S(.5))]], lw:sp.knobby ? 1.4 : .5}); }
    for(let l = 0; l < (sp.fat ? 2 : 1); l++) parts.push({name:name + l, outer:circle(0, 0, rr, 56), holes:hs, t, pos:[c[0], c[1], z - wt / 2 + l * t], mat:"wheel", marks:m, move:key});
  };
  wheel("WR", R, r, 0, "spinR");
  moves.spinR = {origin:[R[0], R[1], 0], axis:"z", spin:true};
  extras.push({type:"axle", x:R[0], y:R[1], len:2 * z2 + 6, r:2.4});

  /* ---- the fork, turning on the head axis ---- */
  const steer = "steer";
  moves[steer] = {origin:[H2[0], H2[1], 0], axis:[ax[0], ax[1], 0], open:.55};
  const top = [H1[0] + ax[0] * S(3), H1[1] + ax[1] * S(3)], leg = capsule(top, F, S(sp.fw || 3.4));
  [1, -1].forEach(sg => parts.push({name:"FK" + (sg > 0 ? "r" : "l"), outer:leg, holes:[circle(...F, 2.6, 14)], t, pos:[0, 0, sg > 0 ? zf : -zf2], mat:sp.forkMat || "wood2", move:steer,
    marks:sp.suspension ? [{k:"line", pts:[[F[0] + ax[0] * S(10), F[1] + ax[1] * S(10)], [F[0] + ax[0] * S(30), F[1] + ax[1] * S(30)]], lw:1.4}] : []}));
  wheel("WF", F, rf, 0, steer);
  if(!sp.fat) [1, -1].forEach(sg => parts.push({name:"FH" + (sg > 0 ? "r" : "l"), outer:circle(0, 0, S(4.5), 20), holes:[circle(0, 0, 2.6, 12)], t, pos:[F[0], F[1], sg > 0 ? wt / 2 + .1 : -wt / 2 - t - .1], mat:"wood2", move:steer}));
  extras.push({type:"axle", x:F[0], y:F[1], len:2 * zf2 + 6, r:2.2, move:steer});
  /* crowns above and below the frames' head */
  const crown = (p, name) => parts.push({name, outer:RR(p[0] - S(5), -zf2 - S(1), S(10), 2 * (zf2 + S(1)), S(4)), holes:[circle(p[0], 0, 1.8, 12)], t, pos:[0, p[1], 0], rot:H, mat:"wood2", move:steer});
  crown([H1[0] + ax[0] * S(2), H1[1] + ax[1] * S(2)], "CT");
  crown([H2[0] - ax[0] * S(7), H2[1] - ax[1] * S(7) - t], "CB");
  extras.push({type:"rod", a:[H2[0] - ax[0] * S(9), H2[1] - ax[1] * S(9), 0], b:[H1[0] + ax[0] * S(5), H1[1] + ax[1] * S(5), 0], r:1.7, move:steer});
  /* the handlebar: a plate across, in the (−Z, Y) plane, its shape per model */
  const hb = sp.bar || "flat", by = H1[1] + ax[1] * S(2) + t, bx = H1[0] + ax[0] * S(2) - t / 2, bw = S(sp.barW || 26);
  const bars = {
    flat:[[-bw, by], [bw, by], [bw, by + S(3.4)], [-bw, by + S(3.4)]],
    riser:[[-bw, by + S(5)], [-S(6), by], [S(6), by], [bw, by + S(5)], [bw, by + S(8.4)], [S(5), by + S(3.6)], [-S(5), by + S(3.6)], [-bw, by + S(8.4)]],
    ape:[[-bw, by + S(22)], [-bw + S(3.4), by + S(22)], [-S(8), by + S(2)], [S(8), by + S(2)], [bw - S(3.4), by + S(22)], [bw, by + S(22)], [bw, by + S(25)], [bw - S(5), by + S(25)], [S(6), by + S(5.4)], [-S(6), by + S(5.4)], [-bw + S(5), by + S(25)], [-bw, by + S(25)], [-bw, by + S(22)]].slice(0, 12),
    bmx:[[-bw, by + S(10)], [-S(5), by], [S(5), by], [bw, by + S(10)], [bw, by + S(13.4)], [S(10), by + S(13.4)], [S(10), by + S(10)], [-S(10), by + S(10)], [-S(10), by + S(13.4)], [-bw, by + S(13.4)]],
    drop:[[-bw, by], [bw, by], [bw, by + S(3.4)], [-bw, by + S(3.4)]],
    swept:[[-bw, by + S(6)], [-S(8), by], [S(8), by], [bw, by + S(6)], [bw, by + S(9.4)], [S(7), by + S(3.4)], [-S(7), by + S(3.4)], [-bw, by + S(9.4)]]
  };
  const barOut = bars[hb] || bars.flat;
  parts.push({name:"HB", outer:barOut, holes:[], t, pos:[bx, 0, 0], rot:V, mat:"wood2", move:steer,
    marks:[-1, 1].flatMap(sg => Array.from({length:4}, (_, i) => ({k:"line", pts:[[sg * (bw - S(1.5 + i * 2.2)), by + S(hb === "ape" ? 22 : hb === "bmx" || hb === "riser" ? 8 : hb === "swept" ? 6 : 0)], [sg * (bw - S(1.5 + i * 2.2)), by + S(hb === "ape" ? 25 : hb === "bmx" ? 13.4 : hb === "riser" ? 8.4 : hb === "swept" ? 9.4 : 3.4)]], lw:.6})))});
  if(hb === "drop") [1, -1].forEach(sg => parts.push({name:"DB" + (sg > 0 ? "r" : "l"), outer:[...arc(bx + S(8), by - S(5), S(8), PI / 2, -PI / 2, 12).map(([x, y]) => [x, y]), ...arc(bx + S(8), by - S(5), S(4.6), -PI / 2, PI / 2, 12)],
    holes:[], t, pos:[0, 0, sg > 0 ? bw - t : -bw], mat:"wood2", move:steer}));
  /* lamp, front fender, basket */
  if(sp.lamp){ const lp = [H1[0] + S(sp.lamp[0]), H1[1] + S(sp.lamp[1])], lr = S(sp.lamp[2]);
    parts.push({name:"LP", outer:circle(0, lp[1], lr, 30), holes:[], t, pos:[lp[0], 0, 0], rot:V, mat:"wood2", move:steer, marks:[{k:"circle", x:0, y:lp[1], r:lr * .7}, {k:"circle", x:0, y:lp[1], r:lr * .3, fill:true}]});
    extras.push({type:"rod", a:[lp[0] - S(2), lp[1], 0], b:[H1[0] + ax[0] * S(1), H1[1] - S(1), 0], r:1.4, move:steer}); }
  if(sp.fenders){ const g = S(2.5), w = S(sp.fenders);
    parts.push({name:"FF", outer:ringSector(F[0], F[1], rf + g, rf + g + w, .5, PI - .2, 22), holes:[], t, pos:[0, 0, -t / 2], mat:"wood2", move:steer});
    parts.push({name:"FB", outer:ringSector(R[0], R[1], r + g, r + g + w, .2, PI - .1, 22), holes:[], t, pos:[0, 0, -t / 2], mat:"wood2"}); }
  if(sp.basket){ const b = sp.basket;
    openBox(H1[0] + S(b[0]), H1[0] + S(b[0] + b[2]), H1[1] + S(b[1]), S(b[3]), S(b[4]), t, {move:steer, mat:"wood2"}).forEach(p => parts.push(p)); }

  /* ---- seats, pedals, kickstand, extras ---- */
  (sp.seats || []).forEach((q, i) => {
    const [x, y, len, wz, post] = q, a = SP([[x, y]])[0];
    if(post) extras.push({type:"rod", a:[a[0] + S(len) * .45, a[1], 0], b:[a[0] + S(len) * .45 + S(post[0]), a[1] - S(post[1]), 0], r:2});
    parts.push({name:"ST" + i, outer:[[a[0], a[1] + S(1.6)], [a[0] + S(len) * .7, a[1]], [a[0] + S(len), a[1] + S(1)], [a[0] + S(len), a[1] + S(4.6)], [a[0] + S(len) * .6, a[1] + S(6.4)], [a[0] + S(2), a[1] + S(8)], [a[0], a[1] + S(6.4)]],
      holes:[], t, pos:[0, 0, -t / 2], mat:"wood2"});
    const tw = S(wz);
    parts.push({name:"SS" + i, outer:[...arc(a[0] + tw, a[1] * 0, tw, PI / 2, PI * 1.5, 12).map(([xx, yy]) => [xx, yy]), [a[0] + S(len), -S(2.2)], [a[0] + S(len), S(2.2)]],
      holes:[], t, pos:[0, a[1] + S(6.4), 0], rot:H, mat:"wood2", marks:[{k:"line", pts:[[a[0] + S(3), 0], [a[0] + S(len) - S(3), 0]], lw:.5}]});
  });
  if(sp.pedals){
    sp.pedals.forEach((bb, i) => {
      const B = SP([bb])[0], key = "crank" + i, cl = S(sp.crank || 15), zc = z2 + .6;
      parts.push({name:"CR" + i, outer:gear(0, 0, S(sp.ring || 10), 28), holes:Array.from({length:5}, (_, j) => { const q = j * 2 * PI / 5; return circle(Math.cos(q) * S(sp.ring || 10) * .55, Math.sin(q) * S(sp.ring || 10) * .55, S(sp.ring || 10) * .22, 12); }),
        t, pos:[B[0], B[1], zc], mat:"wood2", move:key});
      [1, -1].forEach(sg => {
        const z = sg > 0 ? zc + t : -(zc + t) - t, q = sg > 0 ? -PI / 2.6 : PI - PI / 2.6, end = [Math.cos(q) * cl, Math.sin(q) * cl];
        parts.push({name:"CA" + i + (sg > 0 ? "r" : "l"), outer:capsule([0, 0], end, S(3)), holes:[], t, pos:[B[0], B[1], z], mat:"wood2", move:key});
        parts.push({name:"PD" + i + (sg > 0 ? "r" : "l"), outer:RR(B[0] + end[0] - S(4), -S(6), S(8), S(12), S(1.5)), holes:[], t,
          pos:[0, B[1] + end[1] - t / 2, sg > 0 ? z + t + S(6) : z - S(6)], rot:H, mat:"wood", move:key});
      });
      moves[key] = {origin:[B[0], B[1], 0], axis:"z", spin:true, slow:true};
      extras.push({type:"axle", x:B[0], y:B[1], len:2 * (zc + 2 * t) + 2, r:2});
      if(i === 0 && !sp.noChain){   /* the chain loop round the ring and the rear sprocket */
        const r1 = S(sp.ring || 10) + S(.4), r2 = S(4.5), c1 = B, c2 = R, d = Math.hypot(c2[0] - c1[0], c2[1] - c1[1]), base = Math.atan2(c2[1] - c1[1], c2[0] - c1[0]), al = Math.acos((r1 - r2) / d);
        const loop = (w) => [...arc(c1[0], c1[1], r1 + w, base + al, base + 2 * PI - al, 20), ...arc(c2[0], c2[1], r2 + w, base - al, base + al, 10)];
        parts.push({name:"CH", outer:loop(S(1.6)), holes:[loop(0)], t, pos:[0, 0, zc], mat:"wood2"});
        parts.push({name:"SPR", outer:gear(...R, r2, 12), holes:[circle(...R, 2.6, 12)], t, pos:[0, 0, zc], mat:"wood2", move:"spinR"});
      }
    });
  }
  if(sp.stand){ const P = SP([sp.stand])[0], zz = -(z2 + .6) - t;
    parts.push({name:"KS", outer:capsule(P, [P[0] - S(4), S(1.2)], S(1.8)), holes:[], t, pos:[0, 0, zz], mat:"wood2", move:"stand"});
    moves.stand = {origin:[P[0], P[1], 0], axis:"z", open:-1.25}; }
  if(sp.extra) sp.extra(ctx);
  /* bounding size */
  let x0 = 1e9, x1 = -1e9, y1 = -1e9; parts.forEach(p => p.outer.forEach(([x, y]) => { if(!p.rot){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }));
  return {parts, extras, moves, light:null, size:{w:Math.max(F[0] + rf, x1) - Math.min(R[0] - r, x0), h:Math.max(y1, by + S(10)), d:2 * Math.max(bw, zf2 + 2)}, cam:{}};
}

/* engine, exhaust, pegs, tank details for a motorcycle */
function engine(c, x, y, w, h, cyl){
  const {S, t, parts, z1} = c;
  const out = RR(x, y, w, h, S(3)), hs = [];
  const m = [{k:"circle", x:x + w * .3, y:y + h * .35, r:Math.min(w, h) * .22}, {k:"circle", x:x + w * .3, y:y + h * .35, r:Math.min(w, h) * .1, fill:true}];
  for(let i = 0; i < (cyl || 5); i++) m.push({k:"line", pts:[[x + w * .55, y + h * (.2 + i * .14)], [x + w - S(2), y + h * (.25 + i * .14)]], lw:1.2});
  /* the engine covers sit outside both frames, so the engraved cylinder fins show */
  const Lm = S(400), z2 = c.z2;
  parts.push({name:"ENr", outer:out, holes:hs, t, pos:[0, 0, z2], mat:"wood2", marks:m});
  parts.push({name:"ENl", outer:mx(out, Lm), holes:[], t, pos:[Lm, 0, -z2], rot:FLIP, mat:"wood2", marks:mxMarks(m, Lm)});
  return {x, y, w, h};
}
const motoMarks = (c, o) => o;
function moto(o){
  const T = o.type, M = MOTOS[T] || MOTOS.sport;
  return twoWheel(o, M);
}
const sil = q => q;   /* the outlines below are hand drawn (base units: length 200) */
const motoExtra = (eng, ex) => c => {
  const {S, t, extras, z2, R} = c, e = engine(c, ...eng.map(S));
  const zz = z2 + S(3);
  /* exhaust: from the engine down and back to the silencer */
  const a = [e.x + e.w * .4, e.y + S(2)], b = [e.x - S(6), e.y - S(1)], m = [R[0] + S(ex[0]), R[1] + S(ex[1])];
  extras.push({type:"rod", a:[a[0], a[1], zz], b:[b[0], b[1], zz], r:2, dark:true}, {type:"rod", a:[b[0], b[1], zz], b:[m[0], m[1], zz], r:2.2, dark:true},
    {type:"rod", a:[m[0] + S(14), m[1] + S(1.5), zz], b:[m[0] - S(4), m[1] + S(4), zz], r:3.6, dark:true});
  extras.push({type:"rod", a:[e.x + e.w * .3, e.y - S(2), -(z2 + S(7))], b:[e.x + e.w * .3, e.y - S(2), z2 + S(7)], r:1.4});   /* footpegs */
};
const MOTOS = {
  sport:{r:26, xr:30, xf:170, rake:24, fl:50, hl:14, bar:"flat", barW:20, cast:3, lamp:[8, -6, 6], fenders:3.5, stand:[92, 28],
    body:[[24, 22], [36, 26], [86, 20], [104, 14], [140, 16], [150, 42], [156, 78], [146, 88], [124, 92], [108, 80], [92, 74], [70, 76], [46, 84], [30, 82], [36, 70], [70, 60], [74, 38], [36, 34]],
    spacers:[[96, 50], [132, 40]], seats:[[64, 74, 30, 7]],
    frameMarks:c => [{k:"line", pts:SP2(c, [[110, 82], [146, 84]]), lw:2}, {k:"text", text:c.o.text || "KARLO", x:c.S(128), y:c.S(70), size:c.S(6)}, {k:"circle", x:c.S(120), y:c.S(88), r:c.S(2.2)}],
    extra:motoExtra([96, 18, 36, 26], [6, 8])},
  chopper:{r:24, rf:22, xr:28, xf:186, rake:38, fl:74, hl:14, bar:"ape", barW:22, cast:0, spokes:0, lamp:[10, -6, 7], fenders:3, stand:[90, 24],
    body:[[22, 20], [34, 26], [84, 16], [108, 12], [138, 16], [144, 50], [148, 78], [138, 84], [120, 76], [100, 72], [84, 60], [60, 54], [38, 62], [30, 58], [40, 46], [74, 40], [72, 32], [34, 32]],
    spacers:[[92, 40], [130, 36]], seats:[[56, 56, 30, 8]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(70), size:c.S(5.5)}, {k:"circle", x:c.S(130), y:c.S(78), r:c.S(2.2)}],
    extra:motoExtra([90, 14, 40, 26], [8, 6])},
  cross:{r:26, rf:28, xr:28, xf:168, rake:26, fl:62, hl:14, bar:"riser", barW:24, knobby:true, spokes:12, tyre:4, fenders:3, suspension:true, stand:[90, 30],
    body:[[22, 24], [36, 28], [84, 26], [100, 22], [132, 24], [144, 60], [150, 96], [140, 100], [120, 90], [104, 88], [70, 90], [34, 96], [26, 90], [44, 80], [72, 70], [76, 44], [34, 36]],
    spacers:[[96, 56], [130, 50]], seats:[[54, 88, 52, 6]],
    frameMarks:c => [{k:"text", text:c.o.text || "MX", x:c.S(100), y:c.S(78), size:c.S(7)}, {k:"line", pts:SP2(c, [[40, 84], [70, 80]]), lw:1.2}],
    extra:motoExtra([90, 26, 34, 28], [10, 14])},
  scooter:{r:16, xr:42, xf:168, rake:18, fl:48, hl:28, bar:"flat", barW:18, cast:5, lamp:[4, -4, 6], stand:[88, 16],
    body:[[24, 22], [30, 18], [70, 18], [76, 12], [134, 12], [140, 18], [142, 40], [150, 76], [156, 96], [146, 98], [134, 60], [128, 30], [86, 30], [80, 52], [72, 60], [30, 62], [18, 52], [18, 34]],
    spacers:[[104, 20], [40, 44]], seats:[[30, 62, 46, 8]],
    frameMarks:c => [{k:"rect", x:c.S(84), y:c.S(14), w:c.S(44), h:c.S(13), r:c.S(2)}, ...Array.from({length:6}, (_, i) => ({k:"line", pts:SP2(c, [[88 + i * 7, 16], [88 + i * 7, 25]]), lw:.6})), {k:"text", text:c.o.text || "KARLO", x:c.S(48), y:c.S(42), size:c.S(6)}]},
  cruiser:{r:24, xr:28, xf:178, rake:32, fl:62, hl:14, bar:"swept", barW:28, spokes:14, tyre:3.6, lamp:[10, -6, 7.5], fenders:5, stand:[92, 26],
    body:[[22, 20], [34, 26], [84, 16], [110, 12], [140, 16], [146, 48], [150, 76], [140, 84], [118, 80], [100, 70], [80, 56], [56, 54], [36, 62], [26, 56], [38, 44], [74, 40], [72, 32], [34, 32]],
    spacers:[[94, 42], [132, 38]], seats:[[58, 56, 30, 9]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(70), size:c.S(5.5)}, {k:"line", pts:SP2(c, [[104, 74], [144, 78]]), lw:.8}],
    extra:motoExtra([92, 14, 42, 28], [10, 4])},
  touring:{r:24, xr:28, xf:174, rake:30, fl:60, hl:14, bar:"swept", barW:26, cast:6, lamp:[10, -6, 7], fenders:5, stand:[92, 26],
    body:[[22, 20], [34, 26], [84, 16], [110, 12], [140, 16], [146, 48], [150, 78], [140, 86], [118, 82], [100, 72], [80, 60], [44, 64], [24, 74], [14, 70], [22, 54], [70, 44], [72, 32], [34, 32]],
    spacers:[[94, 42], [132, 38]], seats:[[48, 62, 36, 9]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(70), size:c.S(5.5)}],
    extra:c => { motoExtra([92, 14, 42, 28], [10, 4])(c);
      const {S, t, parts, z2} = c;
      [1, -1].forEach(sg => openBox(S(16), S(46), S(34), S(20), S(5), t, {zc:sg * (z2 + S(6)), mat:"wood2"}).forEach(p => parts.push(Object.assign(p, {name:p.name + (sg > 0 ? "r" : "l")}))));
      parts.push({name:"WS", outer:[[-S(16), c.H1[1] + S(4)], [S(16), c.H1[1] + S(4)], [S(12), c.H1[1] + S(26)], [-S(12), c.H1[1] + S(26)]], holes:[], t, pos:[c.H1[0] + S(4), 0, 0], rot:V, mat:"wood", move:"steer"}); }},
  cafe:{r:25, xr:30, xf:170, rake:25, fl:52, hl:14, bar:"flat", barW:20, spokes:16, tyre:3, lamp:[9, -5, 7], fenders:2.6, stand:[92, 28],
    body:[[24, 22], [36, 26], [86, 20], [104, 14], [138, 16], [148, 46], [152, 78], [144, 84], [120, 86], [100, 76], [72, 74], [52, 74], [44, 84], [34, 84], [32, 72], [72, 60], [74, 38], [36, 34]],
    spacers:[[96, 48], [132, 40]], seats:[[54, 74, 34, 6]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(76), size:c.S(5.5)}, {k:"line", pts:SP2(c, [[104, 82], [148, 80]]), lw:1.6}],
    extra:motoExtra([94, 16, 36, 26], [12, 8])},
  enduro:{r:26, rf:27, xr:28, xf:168, rake:26, fl:58, hl:14, bar:"riser", barW:24, knobby:true, spokes:12, tyre:4, lamp:[8, -8, 6.5], fenders:3, suspension:true, stand:[90, 30],
    body:[[22, 24], [36, 28], [84, 24], [100, 20], [132, 22], [144, 58], [150, 90], [140, 94], [120, 86], [104, 84], [70, 86], [36, 88], [28, 82], [46, 74], [72, 66], [76, 42], [34, 36]],
    spacers:[[96, 54], [130, 48]], seats:[[52, 84, 50, 6]],
    frameMarks:c => [{k:"text", text:c.o.text || "ENDURO", x:c.S(98), y:c.S(74), size:c.S(5.5)}],
    extra:motoExtra([90, 24, 34, 28], [10, 12])},
  mpolice:{r:24, xr:28, xf:174, rake:30, fl:60, hl:14, bar:"swept", barW:26, cast:6, lamp:[10, -6, 7], fenders:5, stand:[92, 26],
    body:[[22, 20], [34, 26], [84, 16], [110, 12], [140, 16], [146, 48], [150, 78], [140, 86], [118, 82], [100, 72], [80, 60], [44, 64], [24, 74], [14, 70], [22, 54], [70, 44], [72, 32], [34, 32]],
    spacers:[[94, 42], [132, 38]], seats:[[48, 62, 36, 9]],
    frameMarks:c => [{k:"text", text:c.word("police"), x:c.S(122), y:c.S(68), size:c.S(4.8)}, {k:"shield", x:c.S(36), y:c.S(56), r:c.S(5)}],
    extra:c => { motoExtra([92, 14, 42, 28], [10, 4])(c);
      const {S, t, parts, z2} = c;
      [1, -1].forEach(sg => openBox(S(16), S(46), S(34), S(20), S(5), t, {zc:sg * (z2 + S(6)), mat:"wood2"}).forEach(p => parts.push(Object.assign(p, {name:p.name + (sg > 0 ? "r" : "l")}))));
      parts.push({name:"WS", outer:[[-S(16), c.H1[1] + S(4)], [S(16), c.H1[1] + S(4)], [S(12), c.H1[1] + S(26)], [-S(12), c.H1[1] + S(26)]], holes:[], t, pos:[c.H1[0] + S(4), 0, 0], rot:V, mat:"wood", move:"steer"});
      [1, -1].forEach(sg => parts.push({name:"PL" + (sg > 0 ? "r" : "l"), outer:circle(0, S(80), S(3.6), 18), holes:[], t, pos:[S(30), 0, sg * S(10)], rot:V, mat:"wood2", marks:[{k:"circle", x:0, y:S(80), r:S(2), fill:true}]}));
      c.extras.push({type:"rod", a:[S(30), S(64), 0], b:[S(30), S(78), 0], r:1.4}); }},
  sidecar:{r:24, xr:28, xf:178, rake:32, fl:62, hl:14, bar:"swept", barW:28, spokes:14, tyre:3.6, lamp:[10, -6, 7.5], fenders:5,
    body:[[22, 20], [34, 26], [84, 16], [110, 12], [140, 16], [146, 48], [150, 76], [140, 84], [118, 80], [100, 70], [80, 56], [56, 54], [36, 62], [26, 56], [38, 44], [74, 40], [72, 32], [34, 32]],
    spacers:[[94, 42], [132, 38]], seats:[[58, 56, 30, 9]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(124), y:c.S(70), size:c.S(5.5)}],
    extra:c => { motoExtra([92, 14, 42, 28], [10, 4])(c);
      const {S, t, parts, moves, extras, z2} = c, zc = z2 + S(38);
      /* the sidecar: a boat on its own wheel, joined to the bike by two rods */
      const boat = [[S(40), S(22)], [S(118), S(22)], [S(140), S(34)], [S(146), S(52)], [S(120), S(56)], [S(96), S(48)], [S(64), S(52)], [S(40), S(52)]];
      [1, -1].forEach(sg => parts.push({name:"SC" + (sg > 0 ? "o" : "i"), outer:boat, holes:[], t, pos:[0, 0, zc + sg * S(18) - (sg > 0 ? t : 0)], mat:"wood",
        marks:sg > 0 ? [{k:"line", pts:[[S(44), S(42)], [S(136), S(42)]], lw:.8}] : []}));
      parts.push({name:"SCF", outer:tabbed(S(42), S(118), S(18) - t, [], t), holes:[], t, pos:[0, S(24), -zc], rot:H, mat:"wood"});
      parts.push({name:"SCN", outer:RR(-S(18), S(24), S(36), S(26), S(4)), holes:[], t, pos:[S(132), 0, zc], rot:V, mat:"wood"});
      const wr = S(18);
      parts.push({name:"SCW", outer:circle(0, 0, wr, 44), holes:[circle(0, 0, 2.6, 12), ...Array.from({length:5}, (_, i) => { const q = i * 2 * PI / 5; return capsule([Math.cos(q) * wr * .42, Math.sin(q) * wr * .42], [Math.cos(q) * (wr - S(5)), Math.sin(q) * (wr - S(5))], S(2.2)); })],
        t, pos:[S(96), wr, zc + S(18) + 1], mat:"wheel", marks:[{k:"circle", x:0, y:0, r:wr - S(3)}], move:"spinS"});
      moves.spinS = {origin:[S(96), wr, 0], axis:"z", spin:true};
      extras.push({type:"axle", x:S(96), y:wr, len:0, r:0}, {type:"rod", a:[S(96), wr, zc], b:[S(96), wr, zc + S(18) + 1 + t + 2], r:2.2},
        {type:"rod", a:[S(70), S(30), z2], b:[S(70), S(30), zc - S(18)], r:1.8}, {type:"rod", a:[S(126), S(30), z2], b:[S(126), S(30), zc - S(18)], r:1.8}); }}
};
function SP2(c, pts){ return pts.map(([x, y]) => [c.S(x), c.S(y)]); }

/* ---- the ten bicycles ---- */
const BIKES = {
  city:{r:32, xr:34, xf:168, rake:20, fl:52, hl:12, bar:"swept", barW:22, spokes:10, fenders:3, lamp:[10, -10, 5], stand:[80, 26],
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
    extra:c => [c.R, c.F].forEach(p => c.extras.push({type:"rod", a:[p[0], p[1], -(c.zf2 + c.S(8))], b:[p[0], p[1], c.zf2 + c.S(8)], r:2.8, dark:true}))},
  road:{r:33, xr:33, xf:168, rake:18, fl:50, hl:14, bar:"drop", barW:14, spokes:16, tyre:2.2, stand:[82, 28],
    pts:{BB:[86, 28], S:[76, 92], A:[78, 84]}, tubes:[["R", "BB", 3.6], ["R", "A", 3.2], ["BB", "A", 4.4], ["A", "H1", 4.2], ["BB", "H2", 4.8], ["H1", "H2", 5.6]],
    joints:[["BB", 7], ["A", 4.5]], spacers:[[86, 28], [120, 56]], seats:[[64, 96, 22, 5, [0, 12]]], pedals:[[86, 28]], ring:11,
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(118), y:c.S(80), size:c.S(3.6)}]},
  balance:{r:30, xr:34, xf:164, rake:18, fl:40, hl:12, bar:"flat", barW:22, cast:4, stand:[86, 26],
    pts:{S:[70, 74], L:[96, 36]}, tubes:[["R", "S", 6], ["S", "H1", 6.4], ["R", "L", 6], ["L", "H2", 6.4], ["H1", "H2", 6.4]],
    joints:[["S", 6]], spacers:[[96, 46], [62, 60]], seats:[[56, 78, 28, 8]],
    frameMarks:c => [{k:"text", text:c.o.text || "KARLO", x:c.S(104), y:c.S(62), size:c.S(5)}]},
  tandem:{r:26, xr:26, xf:178, rake:20, fl:44, hl:12, bar:"swept", barW:20, spokes:10, stand:[100, 22],
    pts:{BB:[66, 22], B2:[124, 22], S:[58, 74], A:[60, 66], S2:[116, 74], A2:[118, 66]},
    tubes:[["R", "BB", 4.4], ["R", "A", 4], ["BB", "A", 5], ["A", "A2", 5], ["BB", "B2", 5], ["B2", "A2", 5], ["A2", "H1", 5], ["B2", "H2", 5.4], ["H1", "H2", 6]],
    joints:[["BB", 7.5], ["B2", 7.5], ["A", 5], ["A2", 5]], spacers:[[66, 22], [124, 22], [92, 22]], seats:[[50, 80, 20, 6, [0, 14]], [108, 80, 20, 6, [0, 14]]], pedals:[[66, 22], [124, 22]], crank:13, ring:8,
    extra:c => { const {S, t, parts} = c; parts.push({name:"RB", outer:[[-S(14), S(84)], [S(14), S(84)], [S(14), S(87)], [-S(14), S(87)]], holes:[], t, pos:[S(104), 0, 0], rot:V, mat:"wood2"});
      c.extras.push({type:"rod", a:[S(105), S(84), 0], b:[S(112), S(70), 0], r:1.8}); }},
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
  trike:{r:18, rf:30, xr:44, xf:150, rake:12, fl:34, hl:16, bar:"swept", barW:22, cast:4, noChain:true,
    pts:{S:[86, 60], K:[56, 30]}, tubes:[["R", "K", 7], ["K", "S", 6.4], ["S", "H2", 6.4], ["H1", "H2", 6.6], ["K", [110, 46], 6]],
    joints:[["S", 6], ["K", 7]], spacers:[[60, 30], [104, 50]], seats:[[74, 64, 26, 9]],
    extra:c => {   /* pedals on the front hub, two rear wheels on a long axle */
      const {S, t, parts, moves, extras, F, R, zf2} = c;
      [1, -1].forEach(sg => {
        const z = sg > 0 ? zf2 + .6 : -(zf2 + .6) - t, q = sg > 0 ? -PI / 2 : PI / 2, end = [Math.cos(q) * S(12), Math.sin(q) * S(12)];
        parts.push({name:"TC" + (sg > 0 ? "r" : "l"), outer:capsule([0, 0], end, S(3)), holes:[], t, pos:[F[0], F[1], z], mat:"wood2", move:"steer"});
        parts.push({name:"TP" + (sg > 0 ? "r" : "l"), outer:RR(F[0] + end[0] - S(4), -S(5), S(8), S(10), S(1.5)), holes:[], t, pos:[0, F[1] + end[1] - t / 2, sg > 0 ? z + t + S(5) : z - S(5)], rot:H, mat:"wood", move:"steer"});
      });
      const zr = S(24);
      [1, -1].forEach(sg => parts.push({name:"TW" + (sg > 0 ? "r" : "l"), outer:circle(0, 0, S(18), 44), holes:[circle(0, 0, 2.6, 12), ...Array.from({length:4}, (_, i) => { const q = i * PI / 2; return capsule([Math.cos(q) * S(7), Math.sin(q) * S(7)], [Math.cos(q) * S(13), Math.sin(q) * S(13)], S(2.2)); })],
        t, pos:[R[0], R[1], sg > 0 ? zr : -zr - t], mat:"wheel", marks:[{k:"circle", x:0, y:0, r:S(15.5)}], move:"spinR"}));
      extras.push({type:"axle", x:R[0], y:R[1], len:2 * zr + 2 * t + 4, r:2.4});
      c.rearWide = zr; }}
};
/* the trike's rear wheel between the frames is replaced by the two outside ones */
function bike(o){
  const M = BIKES[o.type] || BIKES.city, m = twoWheel(o, M);
  if(o.type === "trike") m.parts = m.parts.filter(p => !/^WR/.test(p.name));
  if(o.type === "trike") m.size.d = Math.max(m.size.d, 2 * 24 * o.L / 200 + 8);
  return m;
}

/* ---- the kinds and their options ---- */
Object.assign(STM.KINDS.car, {type:["fire", "police", "ambulance", "bus", "taxi", "jeep", "pickup", "dump", "tractor", "race"], L:[140, 260, 200, 10]});
delete STM.KINDS.car.layers; delete STM.KINDS.car.wheels;
STM.KINDS.moto = {type:["sport", "chopper", "cross", "scooter", "cruiser", "touring", "cafe", "enduro", "mpolice", "sidecar"], L:[140, 260, 200, 10], wood:["birch", "walnut"], wheel:["walnut", "birch"], ply:["3", "2"]};
STM.KINDS.bike = {type:["city", "mtb", "bmx", "road", "balance", "tandem", "cargo", "fatbike", "beach", "trike"], L:[140, 260, 200, 10], wood:["birch", "walnut"], wheel:["walnut", "birch"], ply:["3", "2"]};
window.STK = {car, moto, bike};
})();
