/* Karlo_design — Workshop studio: plywood HOUSES, ten styles, each with its own construction and proportions.
   Built like the box: 3 mm birch plywood, no glue. Four walls meet at the corners with FINGER JOINTS (the izba: crossed logs,
   cross-halved), stand with tabs in closed slots of the base plate; the roof panels lie on the gable walls, whose tabs go through
   slots of the panels (the canal house: the panels' end tabs go through slots of its tall gables); flat roofs are plates with
   tabs in slots of the walls. Windows are cut openings (glazing bars of 4 mm wood), frames, boards, logs, bricks and tiles are
   engraved. The door opens on box-lid hinges: a bracket pressed into a wall slot over the door holds the door's top finger in a
   round hole, the bottom finger turns in a round hole of the base (or of the veranda deck).
   Assembly order: walls into a ring (fingers) with the parts that go into the walls sideways (flat roof, terrace, porch sides,
   deck) → the ring drops onto the base (every bottom tab into its slot at once) → roof panels onto the gable tabs → ridge,
   chimney, barge boards, balcony → hinge bracket, then the door (lift it, top finger up through the bracket, bottom finger down
   into the base).
   Model mm: X along the ridge (0 = left gable), Y up, Z across (+Z = front eave wall). A house with its gable to the street is
   turned 90° at the end, so that its left gable faces the viewer.
   window.STK.house(o) → {parts, moves, size}; o = {style, L}. Loaded after studio-kits2.js. */
(() => {
"use strict";
const STM = window.STM; if(!STM || !STM.mech || !window.polygonClipping) return;
const M = STM.mech, {arc, circle, rect} = STM.geo, PI = Math.PI, WOOD = M.WOOD, FP = M.FIT_PRESS;

/* ---------- 3D frames: a plate is a 2D outline in its own (u, v), lying in the plane (ex, ey), thickness along ez = ex × ey ---------- */
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], NX = [-1, 0, 0], NZ = [0, 0, -1];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / Math.hypot(...a));
const frame = (O, ex, ey) => ({O, ex, ey, ez:cross(ex, ey)});
const P3 = (f, u, v, w) => add(f.O, add(mul(f.ex, u), add(mul(f.ey, v), mul(f.ez, w || 0))));
const loc = (f, p) => { const d = sub(p, f.O); return [dot(d, f.ex), dot(d, f.ey), dot(d, f.ez)]; };
/* three.js Euler "XYZ" of the rotation whose columns are ex, ey, ez */
function euler(ex, ey, ez){
  const m13 = Math.max(-1, Math.min(1, ez[0])), y = Math.asin(m13);
  return Math.abs(m13) < .9999999 ? [Math.atan2(-ez[1], ez[2]), y, Math.atan2(-ey[0], ex[0])] : [Math.atan2(ey[2], ey[1]), y, 0];
}

/* ---------- 2D helpers ---------- */
const area = p => { let a = 0; for(let i = 0; i < p.length; i++){ const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
function tidy(poly){
  let p = poly.map(q => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4]);
  for(let pass = 0; pass < 3; pass++){
    const q = []; p.forEach(pt => { const l = q[q.length - 1]; if(!l || Math.hypot(pt[0] - l[0], pt[1] - l[1]) > 1e-3) q.push(pt); });
    while(q.length > 3 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) <= 1e-3) q.pop();
    p = q.filter((b, i) => { const a = q[(i - 1 + q.length) % q.length], c = q[(i + 1) % q.length];
      return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 1e-6 * Math.max(1, Math.hypot(c[0] - a[0], c[1] - a[1])); });
  }
  return area(p) < 0 ? p.reverse() : p;
}
function hull(pts){
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  p.forEach(q => { while(lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-9) lo.pop(); lo.push(q); });
  p.slice().reverse().forEach(q => { while(up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 1e-9) up.pop(); up.push(q); });
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
/* points along a straight edge A→B with tabs [s1, s2(, h)] (distances from A) raised by h on the outer side (right of the travel
   of a counter-clockwise outline); a negative h cuts a notch */
function edge(A, B, tabs, h){
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [d[1], -d[0]], out = [A.slice()];
  (tabs || []).slice().sort((a, b) => a[0] - b[0]).forEach(tb => { const k = tb[2] === undefined ? h : tb[2], p = s => [A[0] + d[0] * s, A[1] + d[1] * s], a = p(tb[0]), b = p(tb[1]);
    out.push(a, [a[0] + n[0] * k, a[1] + n[1] * k], [b[0] + n[0] * k, b[1] + n[1] * k], b); });
  return out;
}
const inPoly = (p, poly) => { let c = false; for(let i = 0, j = poly.length - 1; i < poly.length; j = i++){ const a = poly[i], b = poly[j];
  if((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/* the parts of the segment a→b inside poly and outside every avoid box [x0, y0, x1, y1] */
function clipSeg(a, b, poly, avoid){
  const dx = b[0] - a[0], dy = b[1] - a[1], ts = [0, 1];
  if(poly) for(let i = 0; i < poly.length; i++){
    const p = poly[i], q = poly[(i + 1) % poly.length], ex = q[0] - p[0], ey = q[1] - p[1], den = dx * ey - dy * ex;
    if(Math.abs(den) < 1e-12) continue;
    const t = ((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / den, u = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / den;
    if(t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
  }
  ts.sort((x, y) => x - y);
  let segs = [];
  for(let i = 0; i < ts.length - 1; i++){ const t0 = ts[i], t1 = ts[i + 1]; if(t1 - t0 < 1e-6) continue;
    const m = [a[0] + dx * (t0 + t1) / 2, a[1] + dy * (t0 + t1) / 2]; if(!poly || inPoly(m, poly)) segs.push([t0, t1]); }
  (avoid || []).forEach(([x0, y0, x1, y1]) => {
    let t0 = 0, t1 = 1; const P = [-dx, dx, -dy, dy], Q = [a[0] - x0, x1 - a[0], a[1] - y0, y1 - a[1]];
    for(let k = 0; k < 4; k++){ if(Math.abs(P[k]) < 1e-12){ if(Q[k] < 0){ t0 = 1; t1 = 0; } continue; } const r = Q[k] / P[k]; if(P[k] < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); }
    if(t0 >= t1) return;
    const nx = []; segs.forEach(([s0, s1]) => { if(t1 <= s0 || t0 >= s1){ nx.push([s0, s1]); return; } if(t0 > s0) nx.push([s0, t0]); if(t1 < s1) nx.push([t1, s1]); }); segs = nx;
  });
  return segs.filter(([s0, s1]) => (s1 - s0) * Math.hypot(dx, dy) > .8).map(([s0, s1]) => [[a[0] + dx * s0, a[1] + dy * s0], [a[0] + dx * s1, a[1] + dy * s1]]);
}
const lines = (a, b, poly, avoid, lw) => clipSeg(a, b, poly, avoid).map(pts => ({k:"line", pts, lw:lw || .4}));
const box = (x0, y0, x1, y1) => [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
const bbox2 = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
const grow = (bx, d) => [bx[0] - d, bx[1] - d, bx[2] + d, bx[3] + d];
/* a window / door shape: flat top, round arch, pointed arch, full circle */
function shape(top, x, y, w, h){
  if(top === "round") return circle(x + w / 2, y + h / 2, Math.min(w, h) / 2, 40);
  if(top === "arch" && h > w / 2){ const r = w / 2; return [[x, y], [x + w, y], ...arc(x + r, y + h - r, r, 0, PI, 20).slice(0, -1), [x, y + h - r]]; }
  if(top === "seg"){ const k = Math.min(h * .25, w * .22), R = (w * w / 4 + k * k) / (2 * k), a = Math.asin(w / 2 / R); return [[x, y], [x + w, y], ...arc(x + w / 2, y + h - R, R, PI / 2 - a, PI / 2 + a, 16).slice(0, -1), [x, y + h - k]]; }
  return rect(x, y, w, h);
}

/* ======================= the kit builder ======================= */
function house(o){
  const style = SPEC[o.style] ? o.style : "scandi", S = SPEC[style];
  const t = +o.ply || 3, L = Math.max(60, +o.L || 120), s = L / 120;
  const Lr = L, Wd = Math.round(S.w * L * 10) / 10, He = Math.max(S.h * L, S.hMin || 0), yb = t, yE = yb + He;
  const turn = !!S.gf, parts = [], moves = {}, R = turn ? v => [v[2], v[1], -v[0]] : v => v;
  const K = {o, S, s, t, L, Lr, Wd, He, yb, yE, parts, moves, style, base:{holes:[], marks:[], pts:[]}, walls:{}, panels:[], late:[]};
  /* push a plate */
  K.plate = (name, outer, holes, f, opt) => {
    /* opt.turned: the engraved face looks the other way; the plate stays in its place, its drawing is mirrored (a chimney: bricks outside on every side) */
    if(opt && opt.turned){ const m = q => [-q[0], q[1]];
      outer = outer.map(m).reverse(); holes = (holes || []).map(h => h.map(m).reverse()); f = frame(P3(f, 0, 0, t), mul(f.ex, -1), f.ey);
      opt = Object.assign({}, opt, {marks:(opt.marks || []).map(k => Object.assign({}, k, k.pts ? {pts:k.pts.map(m)} : {}, k.x !== undefined ? {x:-k.x - (k.w || 0)} : {}))}); delete opt.turned; }
    const p = Object.assign({name, outer, holes:holes || [], t, mat:"wood"}, opt || {});
    p.pos = R(f.O); p.rot = euler(R(f.ex), R(f.ey), R(f.ez)); p.rotOrder = "XYZ"; p._f = f; parts.push(p); return p;
  };
  /* a slot in plate f for a tab whose corners (3D) are pts: their outline seen along f's normal, FIT_PRESS smaller per side */
  K.slot = (f, pts) => M.inset(hull(pts.map(p => loc(f, p).slice(0, 2))), FP);
  /* the 8 corners of a tab drawn as quad q (2D) on a plate with frame f */
  K.tab3 = (f, q) => [...q.map(([u, v]) => P3(f, u, v, 0)), ...q.map(([u, v]) => P3(f, u, v, t))];
  const BF = frame([0, 0, 0], X, NZ);                     /* the base plate: u = x, v = −z, top face y = t */
  K.BF = BF;
  K.baseSlot = pts => { K.base.holes.push(K.slot(BF, pts)); pts.forEach(p => K.base.pts.push([p[0], -p[2]])); };

  /* ---- walls: front (+z), back (−z), right gable (+x), left gable (x = 0); local (u, y, w), w = t is the outer face ---- */
  const WF = {
    front:{O:[0, 0, Wd / 2 - t], ex:X, len:Lr}, back:{O:[Lr, 0, -Wd / 2 + t], ex:NX, len:Lr},
    right:{O:[Lr - t, 0, Wd / 2], ex:NZ, len:Wd}, left:{O:[t, 0, -Wd / 2], ex:Z, len:Wd}
  };
  for(const id in WF){ const d = WF[id]; K.walls[id] = {id, f:frame(d.O, d.ex, Y), len:d.len, gable:id === "left" || id === "right", holes:[], marks:[], avoid:[], noTab:[], topTabs:[], deco:[]}; }
  K.wall = id => K.walls[id];
  /* plates relative to a wall: parallel (w0 = distance of its back face from the wall's inner face), perpendicular (it fills u..u+t;
     local (w, y)), horizontal (bottom face at y0; local (u, −w)) */
  K.par = (W, w0) => frame(P3(W.f, 0, 0, w0), W.f.ex, Y);
  K.perp = (W, u) => frame(P3(W.f, u + t, 0, 0), W.f.ez, Y);
  K.hor = (W, y0) => frame(P3(W.f, 0, y0, 0), W.f.ex, mul(W.f.ez, -1));
  K.wallSlot = (W, pts) => W.holes.push(K.slot(W.f, pts));

  /* ---- the roof profile: half of the cross-section, eave → ridge, as (r = distance from the middle, y) ---- */
  K.prof = null;
  if(S.roof !== "flat" && S.roof !== "slab"){
    const pts = [[Wd / 2, yE]]; let r = Wd / 2, y = yE;
    const pitches = S.pitch, br = S.breaks || [];
    const r1 = S.ridge ? t / 2 : 0;
    pitches.forEach((a, i) => { const rn = i < pitches.length - 1 ? Wd / 2 * (1 - br[i]) : r1; y += Math.tan(a * PI / 180) * (r - rn); r = rn; pts.push([r, y]); });
    K.prof = pts; K.yR = y;
  }
  /* roof underside height at r (beyond the eave too) */
  K.under = r => { const p = K.prof; if(!p) return yE; if(r >= p[0][0]){ const a = Math.atan2(p[1][1] - p[0][1], p[0][0] - p[1][0]); return p[0][1] - Math.tan(a) * (r - p[0][0]); }
    for(let i = 0; i < p.length - 1; i++) if(r <= p[i][0] && r >= p[i + 1][0]){ const k = (p[i][0] - r) / (p[i][0] - p[i + 1][0] || 1); return p[i][1] + k * (p[i + 1][1] - p[i][1]); }
    return p[p.length - 1][1]; };

  if(S.dims) S.dims(K);
  if(K.prof) roofPanels(K);
  K.topAt = (W, u) => S.roof === "flat" ? yE - t : !W.gable || !K.prof ? yE : K.under(Math.abs(u - Wd / 2)) - (S.roofMode === "ends" ? .6 : 0);
  S.make(K);                                     /* the style: dimensions of its parts, windows, doors, porches … */
  build(K);
  K.late.forEach(f => f());

  /* size, from every part's corners */
  let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  parts.forEach(p => { const f = p._f; p.outer.forEach(([u, v]) => [0, t].forEach(w => { const q = R(P3(f, u, v, w)); for(let k = 0; k < 3; k++){ a[k] = Math.min(a[k], q[k]); b[k] = Math.max(b[k], q[k]); } })); delete p._f; });
  for(const k in moves) moves[k].origin = R(moves[k].origin);
  /* the door stands on the veranda and turns under its canopy: deck, door and canopy are put together first and go into the wall as one (guide, kd-plan-kits.js) */
  if(style === "japanese") parts.forEach(p => { if(/^DK?1$/.test(p.name)) p.unit = "terrace"; });
  /* a door opens as far as it really can: until it would touch a porch roof, a stair, a rail (the kit inspector's own test) —
     that is where it stops when a child opens it */
  if(STM.fit) for(const k in moves){ const mv = moves[k], D = parts.filter(p => p.move === k); if(!D.length || mv.axis !== "y" || typeof mv.open !== "number") continue;
    const others = parts.filter(p => p.move !== k), hits = an => D.some(q => STM.fit.sweep(q, others, mv.origin, [0, 1, 0], [an, an * .75, an * .5, an * .25]));
    let an = mv.open; for(let i = 0; i < 30 && Math.abs(an) > .2 && hits(an); i++) an *= .93;
    if(an !== mv.open) mv.open = an * .96; }
  /* a base or a roof longer than the sheet: two pieces joined by a dovetail key */
  return {parts:STM.sheetSplit ? STM.sheetSplit(parts) : parts, moves, extras:[], light:null, size:{w:b[0] - a[0], h:b[1] - a[1], d:b[2] - a[2]}, cam:{}};
}

/* ======================= walls, base, roof ======================= */
function build(K){
  const {t, S, Lr, Wd, yb, yE, s} = K;
  /* fingers: an odd number, about 10 mm each; the eave walls own the bottom and the top one */
  const yTop = S.roof === "flat" ? K.yP : yE;
  const n = Math.max(3, 2 * Math.round(((yTop - yb) / (10 * Math.max(.8, s)) - 1) / 2) + 1), fh = (yTop - yb) / n;
  K.fingers = {n, fh};
  const log = S.corner === "log", e = K.logE || 0;


  for(const id in K.walls){
    const W = K.walls[id], len = W.len, own = W.gable ? 1 : 0, has = k => k % 2 === own;
    /* bottom tabs: a few, away from the corners, doors and porches */
    const tw = Math.max(8, Math.min(18, len * .12)), fr = len > 95 ? [.17, .5, .83] : [.28, .72];
    const lo = log ? t + WOOD + 2 : t + 2, bt = [];
    fr.forEach(f => { let c = len * f; c = Math.max(lo + tw / 2, Math.min(len - lo - tw / 2, c));
      const a = c - tw / 2, b = c + tw / 2; if(!W.noTab.some(([x0, x1]) => b > x0 - 1 && a < x1 + 1)) bt.push([a, b]); });
    if(!bt.length){ /* every wall stands on at least two tabs: look for room */
      for(let c = lo + tw / 2; c <= len - lo - tw / 2 && bt.length < 2; c += 2){ const a = c - tw / 2, b = c + tw / 2;
        if(!W.noTab.some(([x0, x1]) => b > x0 - 1 && a < x1 + 1) && !bt.some(([x0, x1]) => a < x1 + 8)) bt.push([a, b]); }
    }
    W.bt = bt;
    let outer;
    const top = W.gable && K.gableTop ? K.gableTop(W) : null;
    if(!log){
      const pts = [], xl = has(0) ? 0 : t, xr = has(0) ? len : len - t;
      pts.push(...edge([xl, yb], [xr, yb], bt.map(([a, b]) => [a - xl, b - xl]), t));
      for(let k = 0; k < n; k++){ const x = has(k) ? len : len - t; pts.push([x, yb + k * fh], [x, yb + (k + 1) * fh]); }
      if(top) pts.push(...top);
      else { const r2 = has(n - 1) ? len : len - t, l2 = has(n - 1) ? 0 : t; pts.push(...edge([r2, yTop], [l2, yTop], W.topTabs.map(([a, b]) => [r2 - b, r2 - a]), t)); }
      for(let k = n - 1; k >= 0; k--){ const x = has(k) ? 0 : t; pts.push([x, yb + (k + 1) * fh], [x, yb + k * fh]); }
      outer = tidy(pts);
    } else outer = logWall(K, W, bt, top);
    W.outer = outer;
    /* base slots for the bottom tabs */
    bt.forEach(([a, b]) => K.baseSlot(K.tab3(W.f, [[a, 0], [b, 0], [b, yb], [a, yb]])));
    /* the wall's footprint keeps the base big enough */
    [[-(K.logE || 0), 0], [len + (K.logE || 0), 0]].forEach(([u]) => [0, t].forEach(w => { const p = P3(W.f, u, 0, w); K.base.pts.push([p[0], -p[2]]); }));
    if(W.clad) W.marks.unshift(...W.clad(outer));
    K.plate("W" + id[0].toUpperCase(), outer, W.holes, W.f, {marks:W.marks, sharp:true, mat:"wood"});
  }

  /* base: a rounded plate round every slot and hole, plus the style's yard */
  const B = K.base, mb = Math.max(WOOD + 2, 6 * s);
  let [x0, y0, x1, y1] = bbox2(B.pts);
  x0 -= mb; y0 -= mb; x1 += mb; y1 += mb;
  if(K.yard){ x0 -= K.yard[0]; x1 += K.yard[1]; y0 -= K.yard[3]; y1 += K.yard[2]; }   /* yard: [−x, +x, +z (front), −z] */
  B.rect = [x0, y0, x1, y1];
  if(K.baseMarks) B.marks.push(...K.baseMarks(B.rect));
  K.plate("B", rect(x0, y0, x1 - x0, y1 - y0), B.holes, K.BF, {marks:B.marks, round:Math.min(6, 3 * s + 1)});

  /* roof panels */
  K.panels.forEach(P => K.plate(P.name, P.outer ? P.outer() : rect(P.u0, 0, P.u1 - P.u0, P.len), P.holes, P.f, {marks:K.roofMarks ? K.roofMarks(P) : [], mat:"wood2", round:P.round}));
}

/* a log wall (izba): the walls cross at the corners and run on by e; the eave walls are notched from below, the gables from above
   (cross-halving), the ends are scalloped like log ends */
function logWall(K, W, bt, top){
  const {t, yb, yE} = K, len = W.len, e = K.logE, ym = yb + (yE - yb) / 2, hl = K.logH, pts = [];
  const nLog = Math.max(1, Math.round((yE - yb) / hl)), lh = (yE - yb) / nLog;
  const yX = W.gable ? Math.min(yE, K.under(K.Wd / 2 + e) - 1) : yE;             /* the ends of the gables stay under the roof */
  const bump = Math.min(1.6, e * .25), ends = (x, dir, y0, y1) => {              /* scalloped log ends from y0 to y1 */
    const out = []; let y = y0; const k = Math.max(1, Math.round((y1 - y0) / lh)), h = (y1 - y0) / k;
    for(let j = 0; j < k; j++){ const ya = y0 + j * h, yc = ya + h / 2; arc(x - dir * 0, yc, h / 2, -PI / 2, PI / 2, 8).forEach(([ax, ay], i) => out.push([x + dir * ((ax - x) * bump / (h / 2)), ay])); }
    return dir > 0 ? out : out.reverse().map(p => p);
  };
  const tabsB = bt.map(([a, b]) => [a + e, b + e]);
  if(!W.gable) tabsB.push([e, e + t, -(ym - yb)], [e + len - t, e + len, -(ym - yb)]);
  pts.push(...edge([-e, yb], [len + e, yb], tabsB, t));
  /* right end, going up */
  arcEnds(len + e, yb, yX, 1).forEach(p => pts.push(p));
  if(W.gable){
    pts.push([len + e, yX], [len, yX], [len, ym], [len - t, ym]);
    top.forEach(p => pts.push(p));
    pts.push([t, ym], [0, ym], [0, yX], [-e, yX]);
  } else pts.push([len + e, yX], [-e, yX]);
  arcEnds(-e, yb, yX, -1).forEach(p => pts.push(p));
  return tidy(pts);
  function arcEnds(x, y0, y1, dir){
    const out = [], k = Math.max(1, Math.round((y1 - y0) / lh)), h = (y1 - y0) / k;
    for(let j = 0; j < k; j++){ const ya = y0 + j * h; for(let i = 0; i <= 8; i++){ const a = -PI / 2 + PI * i / 8; out.push([x + dir * Math.cos(a) * bump, ya + h / 2 + Math.sin(a) * h / 2]); } }
    return dir > 0 ? out : out.reverse();
  }
}

/* roof panels from the profile: each segment of each side is one panel; gable tabs go through their slots */
function roofPanels(K){
  const {t, Lr, Wd, S, s} = K, p = K.prof, nSeg = p.length - 1, og = K.og, oe = K.oe, ends = S.roofMode === "ends";
  const segs = [];
  for(let i = 0; i < nSeg; i++){
    const A = p[i], B = p[i + 1], len = Math.hypot(A[0] - B[0], B[1] - A[1]), d = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
    segs.push({A, B, len, d, n:[d[1], -d[0]], alpha:Math.atan2(B[1] - A[1], A[0] - B[0])});
  }
  K.segs = segs;
  const top = segs[nSeg - 1], e1 = S.ridge ? 0 : t / Math.sin(2 * top.alpha);
  [1, -1].forEach(sg => segs.forEach((g, i) => {
    const e0 = i === 0 ? oe : 0, eR = i === nSeg - 1 && sg > 0 ? e1 : 0;
    const d3 = [0, g.d[1], sg * g.d[0]], n3 = [0, -g.d[0], sg * g.d[1]];
    const ex = cross(d3, n3);                                 /* +X on the front side, −X behind */
    const O = [ex[0] > 0 ? 0 : Lr, g.A[1] - e0 * g.d[1], sg * (g.A[0] - e0 * g.d[0])];
    const f = {O, ex, ey:d3, ez:n3};
    /* no ridge board: the front top panel runs on over the ridge (e1), the back one stops under it (its outer corner touches
       the front panel's underside) */
    const eB = i === nSeg - 1 && sg < 0 && !S.ridge ? t / Math.tan(2 * top.alpha) + .2 : 0;
    const P = {name:"R" + (i + 1) + (sg > 0 ? "f" : "b"), f, sg, i, seg:g, e0, len:e0 + g.len + eR - eB, u0:ends ? t : -og, u1:ends ? Lr - t : Lr + og, holes:[], marks:K.roofMarks, round:Math.min(4, 2 + s)};
    /* v (along the panel) of a point of the segment r */
    P.vAt = r => e0 + (g.A[0] - r) / Math.cos(g.alpha);
    if(ends){   /* the canal house: end tabs through the gables */
      const tw = Math.min(14, g.len * .3), c = e0 + g.len * .5;
      P.endTabs = [[c - tw / 2, c + tw / 2]];
      P.outer = () => tidy([...edge([P.u0, 0], [P.u1, 0], [], 0), ...edge([P.u1, 0], [P.u1, P.len], P.endTabs, t), ...edge([P.u1, P.len], [P.u0, P.len], [], 0), ...edge([P.u0, P.len], [P.u0, 0], P.endTabs.map(([a, b]) => [P.len - b, P.len - a]), t)]);
      K.late.push(() => P.endTabs.forEach(([a, b]) => [[0, t], [Lr - t, Lr]].forEach(([x0, x1]) => {
        const pts = []; [x0, x1].forEach(x => [a, b].forEach(v => [0, t].forEach(w => pts.push(add(add(add(O, mul(ex, (ex[0] > 0 ? x : Lr - x))), mul(d3, v)), mul(n3, w))))));
        const G = K.walls[x0 < 1 ? "left" : "right"], q = K.parts.find(pp => pp.name === "W" + G.id[0].toUpperCase()); q.holes.push(K.slot(G.f, pts));
      })));
    }
    K.panels.push(P);
  }));
  if(ends) return;
  /* gable tabs: on every segment, one or two, as fractions of the segment */
  segs.forEach(g => { const tw = Math.max(7, Math.min(15, g.len * .28)); g.tabs = (g.len > 58 ? [.3, .7] : [.52]).map(f => [g.len * f - tw / 2, g.len * f + tw / 2]); });
  /* the gable's top: right eave → ridge → left eave, with the tabs; their slots go into the panels */
  K.gableTop = W => {
    const pts = [], c = Wd / 2, rp = S.ridge ? K.ridgeTab : 0;
    const right = r => [c + r, 0], left = r => [c - r, 0];
    segs.forEach((g, i) => { const A = [c + g.A[0], g.A[1]], B = [c + g.B[0], g.B[1]]; pts.push(...edge(A, B, g.tabs, t)); });
    if(rp) pts.push([c + t / 2, K.yR], [c + t / 2, K.yR + rp], [c - t / 2, K.yR + rp], [c - t / 2, K.yR]);
    for(let i = segs.length - 1; i >= 0; i--){ const g = segs[i], A = [c - g.B[0], g.B[1]], B = [c - g.A[0], g.A[1]]; pts.push(...edge(A, B, g.tabs.map(([a, b]) => [g.len - b, g.len - a]), t)); }
    pts.push([0, K.yE]);
    if(K.S.corner === "log"){   /* the log gable starts its slope at r = Wd/2 − t (the notch is under it) */
      const g = segs[0], k = t / Math.cos(g.alpha), q0 = [c + g.A[0] + g.d[0] * k, g.A[1] + g.d[1] * k], q1 = [c - g.A[0] - g.d[0] * k, g.A[1] + g.d[1] * k];
      pts[0] = q0; pts[pts.length - 1] = q1; pts.pop(); pts.push(q1);
    }
    /* slots in the panels */
    const sideOf = u => (W.id === "left") === (u > c) ? 1 : -1;
    segs.forEach((g, i) => g.tabs.forEach(([a, b]) => [1, -1].forEach(h => {
      const r0 = g.A[0] + g.d[0] * a, r1 = g.A[0] + g.d[0] * b, y0 = g.A[1] + g.d[1] * a, y1 = g.A[1] + g.d[1] * b;
      const q = [[c + h * r0, y0], [c + h * r1, y1], [c + h * r1 + h * g.n[0] * t, y1 + g.n[1] * t], [c + h * r0 + h * g.n[0] * t, y0 + g.n[1] * t]];
      const P = K.panels.find(pp => pp.i === i && pp.sg === sideOf(c + h * r0));
      P.holes.push(K.slot(P.f, K.tab3(W.f, q)));
    })));
    return pts;
  };
}

/* ======================= shared parts: windows, doors, chimney, canopy, beams ======================= */
const BAR = 4.3;      /* a glazing bar: 4 mm of wood and a little more */
/* a window: cut panes (bars between them), the frame engraved in the style; returns its box */
function win(K, W, sp){
  const {x, y, w, h} = sp, top = sp.top || "flat", fr = sp.frame || "plain";
  let cols = sp.cols || 1, rows = sp.rows || 1;
  while(cols > 1 && (w - (cols - 1) * BAR) / cols < 3.5) cols--;
  while(rows > 1 && (h - (rows - 1) * BAR) / rows < 3.5) rows--;
  /* it must keep 4 mm of wood to the corners, the bottom, the roof line and every hole already cut: else it is left out */
  const lim = WOOD + .35, t = K.t;
  if(x < t + lim || x + w > W.len - t - lim || y < K.yb + lim || [x, x + w / 2, x + w].some(u => y + h > K.topAt(W, u) - lim)) return null;
  if(W.holes.some(hh => { const b = bbox2(hh); return b[0] < x + w + lim && b[2] > x - lim && b[1] < y + h + lim && b[3] > y - lim; })) return null;
  const sh = shape(top, x, y, w, h), cw = (w - (cols - 1) * BAR) / cols, ch = (h - (rows - 1) * BAR) / rows;
  if(cols * rows === 1) W.holes.push(sh);
  else for(let c = 0; c < cols; c++) for(let r = 0; r < rows; r++){
    const cell = rect(x + c * (cw + BAR), y + r * (ch + BAR), cw, ch), pane = top === "flat" ? cell : M.meet(cell, sh);
    if(pane && Math.abs(area(pane)) > 6) W.holes.push(pane);
  }
  const m = W.marks, g = sp.g || 2.2, lw = sp.lw || .5;
  const outline = (d, extra) => ({k:"poly", pts:shape(top, x - d, y - d, w + 2 * d, h + 2 * d + (extra || 0)), lw});
  let bx = box(x - g - 1, y - g - 1, x + w + g + 1, y + h + g + 1);
  if(fr !== "none") m.push(outline(g));
  const sill = (d, k) => m.push({k:"rect", x:x - g - d, y:y - g - k, w:w + 2 * g + 2 * d, h:k, r:.6, lw});
  if(fr === "trim"){             /* Finnish: a wide white frame, a cornice with a little roof and a sill */
    m.push(outline(g + 2.2)); sill(2.5, 2);
    const yc = y + h + g + 2.2, xc = x + w / 2, wc = w / 2 + g + 4;
    m.push({k:"poly", pts:[[xc - wc, yc + .6], [xc + wc, yc + .6], [xc + wc - 1.5, yc + 3], [xc - wc + 1.5, yc + 3]], lw},
      {k:"poly", pts:[[xc - wc + 2, yc + 3], [xc, yc + 3 + Math.min(5, w * .25)], [xc + wc - 2, yc + 3]], lw});
    bx = box(x - g - 5, y - g - 4, x + w + g + 5, yc + 4 + Math.min(5, w * .25));
  } else if(fr === "bold"){      /* Scandinavian: a strong frame and a sill */
    m.push(outline(g + 1.2)); sill(1.5, 1.6); bx = box(x - g - 3, y - g - 3, x + w + g + 3, y + h + g + 2.5);
  } else if(fr === "shut" || fr === "shutA"){   /* shutters each side, slatted */
    const sw = Math.min(w * .48, 12 * K.s + 2), yy = y - g + .5, hh = h + 2 * g - 1;
    [-1, 1].forEach(sd => { const sx = sd < 0 ? x - g - 1.2 - sw : x + w + g + 1.2;
      m.push({k:"rect", x:sx, y:yy, w:sw, h:hh, r:fr === "shutA" ? sw * .5 : .8, lw});
      for(let yl = yy + 2.2; yl < yy + hh - (fr === "shutA" ? sw * .5 : 1.5); yl += 2.2) m.push({k:"line", pts:[[sx + 1, yl], [sx + sw - 1, yl]], lw:.3}); });
    sill(1.5, 1.6); bx = box(x - g - sw - 2.5, y - g - 3, x + w + g + sw + 2.5, y + h + g + 1.5);
    if(sp.flower){ const fy = y - g - 1.6; m.push({k:"rect", x:x - 1, y:fy - 4, w:w + 2, h:4, r:.8, lw}); for(let fx = x + 2; fx < x + w - 1; fx += 3.2) m.push({k:"circle", x:fx, y:fy + .8, r:1.1, fill:true}); bx[1] -= 4; }
  } else if(fr === "nal"){       /* izba: carved frame (nalichnik) — crown with a sun, side boards, apron with drops; shutters */
    m.push(outline(g + 2)); const xc = x + w / 2, yt = y + h + g + 2, wc = w / 2 + g + 3.5;
    m.push({k:"poly", pts:[[xc - wc, yt], [xc + wc, yt], [xc + wc - 1, yt + 2], ...arc(xc + wc * .55, yt + 3.2, wc * .45, 0, PI, 8), ...arc(xc - wc * .55, yt + 3.2, wc * .45, 0, PI, 8), [xc - wc + 1, yt + 2]], lw});
    m.push({k:"circle", x:xc, y:yt + 4.2, r:Math.min(2.4, wc * .2), lw:.4});
    for(let a = 0; a < 8; a++){ const q = a * PI / 8; m.push({k:"line", pts:[[xc + Math.cos(q) * 3, yt + 4.2 + Math.sin(q) * 3], [xc + Math.cos(q) * 4.6, yt + 4.2 + Math.sin(q) * 4.6]], lw:.3}); }
    const ya = y - g - 2;
    m.push({k:"poly", pts:[[xc - wc, ya], [xc + wc, ya], [xc + wc, ya - 2], ...Array.from({length:7}, (_, i) => { const xx = xc + wc - (i + .5) * 2 * wc / 7; return [[xx + wc / 7 * .5, ya - 2], [xx, ya - 4], [xx - wc / 7 * .5, ya - 2]]; }).flat(), [xc - wc, ya - 2]], lw});
    const sw = Math.min(w * .5, 11 * K.s + 2);
    [-1, 1].forEach(sd => { const sx = sd < 0 ? x - g - 3 - sw : x + w + g + 3;
      m.push({k:"rect", x:sx, y:y - g, w:sw, h:h + 2 * g, r:.6, lw:.45}, {k:"poly", pts:[[sx + sw / 2, y - g + 2.5], [sx + sw - 2, y + h / 2 + g * 0], [sx + sw / 2, y + h + g - 2.5], [sx + 2, y + h / 2]], lw:.35}); });
    bx = box(x - g - 4 - sw, ya - 4.5, x + w + g + 4 + sw, yt + 8);
  } else if(fr === "timber"){    /* Tudor: heavy oak frame, sill and head beams */
    m.push(outline(g + 1.6)); sill(3, 2.2); m.push({k:"rect", x:x - g - 3, y:y + h + g + 1.6, w:w + 2 * g + 6, h:2.2, r:.4, lw});
    bx = box(x - g - 4, y - g - 4, x + w + g + 4, y + h + g + 4.5);
  } else if(fr === "arch"){      /* Mediterranean: plaster frame with a keystone, shutters with round tops */
    m.push(outline(g + 1.4)); sill(2, 1.6);
    if(top === "arch") m.push({k:"poly", pts:[[x + w / 2 - 1.6, y + h + g + 1.4], [x + w / 2 + 1.6, y + h + g + 1.4], [x + w / 2 + 2.2, y + h + g + 4], [x + w / 2 - 2.2, y + h + g + 4]], lw});
    bx = box(x - g - 3, y - g - 3, x + w + g + 3, y + h + g + 4.5);
  } else if(fr === "shoji"){     /* Japanese: thin dark frame, the grid of the shoji continues as engraving */
    m.push(outline(g + .8, 0)); bx = box(x - g - 2, y - g - 2, x + w + g + 2, y + h + g + 2);
  } else if(fr === "modern"){
    m.push(outline(g + .6)); bx = box(x - g - 2, y - g - 2, x + w + g + 2, y + h + g + 2);
  } else if(fr === "white"){     /* barn: white trim, a cross in the frame */
    m.push(outline(g + 1.5)); bx = box(x - g - 3, y - g - 3, x + w + g + 3, y + h + g + 3);
  } else if(fr === "canal"){     /* Dutch: white frame, stone lintel with a keystone, shutters below */
    m.push(outline(g + 1)); const yt = y + h + g + 1; m.push({k:"rect", x:x - g - 2.5, y:yt, w:w + 2 * g + 5, h:2.6, r:.4, lw}, {k:"poly", pts:[[x + w / 2 - 1.5, yt], [x + w / 2 + 1.5, yt], [x + w / 2 + 2, yt + 3.6], [x + w / 2 - 2, yt + 3.6]], lw:.4});
    sill(1.5, 1.4); bx = box(x - g - 3, y - g - 3, x + w + g + 3, yt + 4.5);
  }
  W.avoid.push(bx);
  return bx;
}

/* THE DOOR on box-lid hinges. The door plate lies on the outside of the wall (1.7 mm off it) and covers the opening by 3.5 mm.
   Its hinge edge has a square finger up and one down (TONGUE × t): the upper one turns in the round hole of a bracket over the
   door (a small plate whose tab is pressed into a closed slot of the wall), the lower one in a round hole of the plate the door
   stands on (the base, or a deck). To fit it: bracket in, door lifted, upper finger up through the bracket, lower finger down.
   sp: {u0, u1 (opening), top (opening top y), shape:"flat"|"arch"|"seg", pivot:{f (frame of the plate under the door), y (its top),
   holes (its holes)}, hinge:"l"|"r", double, deco, name} */
function door(K, W, sp){
  const {t} = K, gap = .5, ov = 3.5, wd = t + 1.7, wa = wd + t / 2, rT = M.tongueR(t), TW = M.TONGUE, lobe = 9.6, tabH = 7.6;
  const pv = sp.pivot, yd0 = pv.y + gap, open0 = yd0 + ov, top = sp.top, sh = sp.shape || "flat";
  const opening = shape(sh, sp.u0, open0, sp.u1 - sp.u0, top - open0);
  W.holes.push(opening);
  W.noTab.push([sp.u0 - 13, sp.u1 + 13]);
  const leaves = sp.double ? [["l", sp.u0, (sp.u0 + sp.u1) / 2 - .3], ["r", (sp.u0 + sp.u1) / 2 + .3, sp.u1]] : [[sp.hinge || "l", sp.u0, sp.u1]];
  const big = shape(sh, sp.u0 - ov, yd0, sp.u1 - sp.u0 + 2 * ov, top + ov - yd0);
  leaves.forEach(([hs, a, b], i) => {
    const key = (sp.name || "door") + (i ? "2" : ""), lft = hs === "l";
    /* the leaf: the big shape cut to its half, the hinge edge 3.5 mm beyond the opening */
    const ua = lft ? sp.u0 - ov + TW / 2 : sp.u1 + ov - TW / 2;
    const xa = lft ? sp.u0 - ov : (sp.double ? a : sp.u0 - ov), xb = lft ? (sp.double ? b : sp.u1 + ov) : sp.u1 + ov;
    let leaf = M.meet(big, rect(xa, yd0 - 1, xb - xa, top + ov + 50)) || rect(xa, yd0, xb - xa, top + ov - yd0);
    const yTopAt = M.spanY(leaf, ua - lobe, ua + lobe, "max"), kT = sp.upper ? sp.upper.y : yTopAt + gap, yHinge = M.spanY(leaf, ua - TW / 2, ua + TW / 2, "max");
    leaf = tidy([...leaf]);
    const fing = rect(ua - TW / 2, yHinge - 1, TW, kT + t - yHinge + 1), fingB = rect(ua - TW / 2, pv.y - t, TW, yd0 - pv.y + t + .5);
    const outer = M.union(M.union(leaf, fing), fingB);
    /* engraving: planks, panels, a handle */
    const dm = [], [lx0, ly0, lx1, ly1] = bbox2(leaf), fx = lft ? lx1 - 3 : lx0 + 3;
    const dl = sp.deco || "planks", lw = .4;
    if(dl === "planks" || dl === "arch") for(let xx = lx0 + 3.2; xx < lx1 - 1.5; xx += 3.2) dm.push(...lines([xx, ly0], [xx, ly1], leaf, null, .35));
    if(dl === "planks"){ [ly0 + (ly1 - ly0) * .22, ly0 + (ly1 - ly0) * .78].forEach(yy => dm.push(...lines([lx0 + 1.5, yy], [lx1 - 1.5, yy], leaf, null, .9))); dm.push(...lines([lx0 + 2, ly0 + (ly1 - ly0) * .25], [lx1 - 2, ly0 + (ly1 - ly0) * .75], leaf, null, .7)); }
    if(dl === "arch"){ [ly0 + (ly1 - ly0) * .2, ly0 + (ly1 - ly0) * .62].forEach(yy => dm.push(...lines([lx0 + 1, yy], [lx1 - 1, yy], leaf, null, 1))); }
    if(dl === "panel" || dl === "glass"){ const px0 = lx0 + 3, px1 = lx1 - 3, ph = (ly1 - ly0 - 9) / 2;
      dm.push({k:"rect", x:px0, y:ly0 + 3, w:px1 - px0, h:ph, r:.8, lw}, {k:"rect", x:px0 + 1.2, y:ly0 + 4.2, w:px1 - px0 - 2.4, h:ph - 2.4, r:.5, lw:.3});
      if(dl === "panel") dm.push({k:"rect", x:px0, y:ly0 + 6 + ph, w:px1 - px0, h:ph, r:.8, lw}, {k:"rect", x:px0 + 1.2, y:ly0 + 7.2 + ph, w:px1 - px0 - 2.4, h:ph - 2.4, r:.5, lw:.3}); }
    if(dl === "barn"){ dm.push({k:"rect", x:lx0 + 1.5, y:ly0 + 1.5, w:lx1 - lx0 - 3, h:ly1 - ly0 - 3, r:.5, lw:.9}); const mx = (ly0 + ly1) / 2;
      dm.push(...lines([lx0 + 1.5, mx], [lx1 - 1.5, mx], leaf, null, .9), ...lines([lx0 + 2, ly0 + 2], [lx1 - 2, mx - .5], leaf, null, .8), ...lines([lx0 + 2, mx - .5], [lx1 - 2, ly0 + 2], leaf, null, .8),
        ...lines([lx0 + 2, mx + .5], [lx1 - 2, ly1 - 2], leaf, null, .8), ...lines([lx0 + 2, ly1 - 2], [lx1 - 2, mx + .5], leaf, null, .8)); }
    if(dl === "modern"){ dm.push({k:"rect", x:(lft ? lx1 - 5 : lx0 + 3.6), y:ly0 + 5, w:1.4, h:(ly1 - ly0) * .55, r:.6, fill:true}); for(let yy = ly0 + 4; yy < ly1 - 2; yy += 4) dm.push(...lines([lx0 + 1.5, yy], [lx1 - 1.5, yy], leaf, null, .3)); }
    if(dl === "shoji") for(let yy = ly0 + 5; yy < ly1 - 2; yy += 5) dm.push(...lines([lx0 + 1.5, yy], [lx1 - 1.5, yy], leaf, null, .3));
    if(dl !== "modern") dm.push({k:"circle", x:fx, y:ly0 + (ly1 - ly0) * .45, r:1, fill:true}, {k:"circle", x:fx, y:ly0 + (ly1 - ly0) * .45, r:1.8, lw:.35});
    const holes = [];
    if(dl === "glass" || sp.glass){ const gw = Math.min(lx1 - lx0 - 9, 10), gy = ly0 + (ly1 - ly0) * .62, gh = Math.min((ly1 - ly0) * .25, ly1 - gy - 5);
      if(gw > 3 && gh > 3){ const gl = shape(sh === "flat" ? "flat" : "seg", (lx0 + lx1) / 2 - gw / 2, gy, gw, gh); holes.push(gl); } }
    K.plate("D" + (i + 1), outer, holes, K.par(W, wd), {marks:dm, mat:"wood2", move:key, sharp:false});
    /* the upper bracket: a tab through the wall, a rounded lobe with the hole for the finger */
    const bracket = [[ua - tabH, 1.2], [ua + tabH, 1.2], [ua + tabH, -t], [ua + lobe, -t], [ua + lobe, -wa], ...arc(ua, -wa, lobe, 0, -PI, 14).slice(1, -1), [ua - lobe, -wa], [ua - lobe, -t], [ua - tabH, -t]];
    if(sp.upper){ const ph = loc(sp.upper.f, P3(W.f, ua, 0, wa)); sp.upper.holes.push(circle(ph[0], ph[1], rT, 20)); }
    else { const bf = K.hor(W, kT);
      K.plate("DK" + (i + 1), tidy(bracket), [circle(ua, -wa, rT, 20)], bf, {mat:"wood2", sharp:false, round:1.5});
      K.wallSlot(W, K.tab3(bf, [[ua - tabH, 0], [ua + tabH, 0], [ua + tabH, -t], [ua - tabH, -t]])); }
    /* the lower hole: in the plate under the door */
    const ph = P3(W.f, ua, 0, wa), lc = loc(pv.f, ph); pv.holes.push(circle(lc[0], lc[1], rT, 20));
    if(pv.f === K.BF) K.base.pts.push([ph[0], -ph[2]], [ph[0] + 12, -ph[2]], [ph[0] - 12, -ph[2]], ...[1, -1].map(k => { const q = P3(W.f, ua, 0, wa + k * 0 + 12); return [q[0], -q[2]]; }));
    const op = lft ? -1.35 : 1.35;
    K.moves[key] = {origin:P3(W.f, ua, 0, wa), axis:"y", open:op};
    W.avoid.push(grow(bbox2(big), 1.5));
    K.doorTop = Math.max(K.doorTop || 0, kT + t);
  });
  return {opening};
}
/* the highest top of the upper door bracket under a sloping eave of pitch a (deg) over a wall of eave height yEave:
   the bracket reaches 11.7 mm out from the wall, the door's finger needs t + 1 mm above it to be lifted in */
const doorCeil = (K, yEave, a) => yEave - Math.tan(a * PI / 180) * 13.5 - K.t - 1.2;

/* a box chimney on a roof panel near the ridge: two cheeks (bottoms on the roof, tabs through the panel), front and back plates with
   tabs through the cheeks, a cap with slots for the cheeks' top tabs. sp: {x (middle along the ridge), side (±1), r (middle of the
   chimney from the ridge axis), c (inner width along X), d (depth), h (top above the ridge), deco} */
function chimney(K, sp){
  const {t} = K, side = sp.side || 1;
  /* what it stands on: a roof panel (the top segment), or a flat roof plate (sp.on = {f, holes, y}) */
  let onF, onHoles, roofTop;
  if(sp.on){ onF = sp.on.f; onHoles = sp.on.holes; roofTop = () => sp.on.y; }
  else { const seg = K.segs[K.segs.length - 1], P = K.panels.find(p => p.sg === side && p.i === K.segs.length - 1), cosA = Math.cos(seg.alpha);
    onF = P.f; onHoles = P.holes; roofTop = r => K.under(r) + t / cosA; }
  const c = sp.c, d = sp.d, xa = sp.x - c / 2, xb = sp.x + c / 2, ext = WOOD + .6;
  /* z extent of the box (front/back plates), r = side·z */
  const zm = side * sp.r, z0 = zm - d / 2, z1 = zm + d / 2, rz = z => side * z, topAt = z => roofTop(rz(z));
  const yT0 = (sp.on ? sp.on.y : Math.max(K.yR + t / Math.cos(K.segs[K.segs.length - 1].alpha), topAt(z0), topAt(z1))) + sp.h;
  /* cheeks: YZ plates at x = xa − t and xb, local u = −z, bottom on the roof from z0 − ext to z1 + ext, a tab down through the roof,
     a tab up through the cap, slots for the front/back plates' tabs */
  const ze0 = z0 - ext, ze1 = z1 + ext, tw = Math.min(8, (ze1 - ze0) * .4), zmid = (ze0 + ze1) / 2;
  const U = z => -z, A = [U(ze0), topAt(ze0)], B = [U(ze1), topAt(ze1)];       /* u decreases with z: A (z0 side) has the bigger u */
  const dS = Math.hypot(A[0] - B[0], A[1] - B[1]);
  const th = 6, yLow = Math.max(topAt(z0), topAt(z1), topAt(z0 + t), topAt(z1 - t)), yM = Math.max((yLow + yT0) / 2, yLow + WOOD + .6 + th / 2), yT = Math.max(yT0, yM + th / 2 + WOOD + .6);
  const capT = [[U(zmid) + tw / 2, yT], [U(zmid) - tw / 2, yT]];
  /* outline counter-clockwise: bottom from B (small u) to A (big u)? u = −z: B = U(ze1) < A = U(ze0) */
  const cheek = tidy([...edge(B, A, [[dS / 2 - tw / 2, dS / 2 + tw / 2]], t), A, [A[0], yT], capT[0], [capT[0][0], yT + t], [capT[1][0], yT + t], capT[1], [B[0], yT]]);
  const dd = [(A[0] - B[0]) / dS, (A[1] - B[1]) / dS], nn = [dd[1], -dd[0]], g0 = dS / 2 - tw / 2, g1 = dS / 2 + tw / 2;
  const qRoof = [[B[0] + dd[0] * g0, B[1] + dd[1] * g0], [B[0] + dd[0] * g1, B[1] + dd[1] * g1]]; qRoof.push([qRoof[1][0] + nn[0] * t, qRoof[1][1] + nn[1] * t], [qRoof[0][0] + nn[0] * t, qRoof[0][1] + nn[1] * t]);
  const qCap = [[U(zmid) - tw / 2, yT], [U(zmid) + tw / 2, yT], [U(zmid) + tw / 2, yT + t], [U(zmid) - tw / 2, yT + t]];
  const fbSlots = [[z0, z0 + t], [z1 - t, z1]].map(([a, b]) => M.inset(rect(U(b), yM - th / 2, t, th), FP));
  const brick = (x0, x1, y0, y1, poly) => { const m = []; let row = 0; for(let y = y0 + 2.6; y < y1 - .5; y += 2.6, row++){ m.push(...lines([x0, y], [x1, y], poly, null, .3)); for(let x = x0 + (row % 2 ? 2.5 : 5); x < x1; x += 5) m.push(...lines([x, y], [x, y + 2.6], poly, null, .3)); } return m; };
  const cf = frame([0, yT, 0], X, NZ), capH = [];
  [xa - t, xb].forEach((x0, i) => {
    const f = frame([x0, 0, 0], NZ, Y);
    K.plate((sp.name || "CH") + (i + 1), cheek, fbSlots, f, {mat:"wood2", marks:brick(B[0], A[0], Math.min(A[1], B[1]), yT, cheek), round:1, turned:i === 0});
    onHoles.push(K.slot(onF, K.tab3(f, qRoof)));
    capH.push(K.slot(cf, K.tab3(f, qCap)));
  });
  /* front and back plates (XY): between the cheeks, tabs through them; bottoms on the roof */
  [[z0, z0 + t], [z1 - t, z1]].forEach(([za, zb], i) => {
    const yB = Math.max(topAt(za), topAt(zb)) + .2;
    const pl = tidy([[xa, yB], [xb, yB], ...edge([xb, yB], [xb, yT], [[yM - th / 2 - yB, yM + th / 2 - yB]], t).slice(1), [xb, yT], [xa, yT], ...edge([xa, yT], [xa, yB], [[yT - yM - th / 2, yT - yM + th / 2]], t).slice(1)]);
    K.plate((sp.name || "CH") + "F" + (i + 1), pl, [], frame([0, 0, za], X, Y), {mat:"wood2", marks:brick(xa, xb, yB, yT, null).concat([{k:"line", pts:[[xa + .5, yT - 2.2], [xb - .5, yT - 2.2]], lw:.6}]), round:1, turned:i === 0});
  });
  /* the cap */
  const cz0 = ze0 - 1.2, cz1 = ze1 + 1.2, cx0 = xa - t - WOOD - .8, cx1 = xb + t + WOOD + .8;
  K.plate((sp.name || "CH") + "C", rect(cx0, -cz1, cx1 - cx0, cz1 - cz0), capH, cf, {mat:"wood2", marks:[{k:"rect", x:cx0 + 1.2, y:-cz1 + 1.2, w:cx1 - cx0 - 2.4, h:cz1 - cz0 - 2.4, r:1, lw:.35}], round:1.2});
  return {yT};
}

/* a bracket standing out of a wall (perpendicular plate): tab through a closed slot of the wall; pts = its outline in (w, y)
   with the tab from w = 0 to t at y0..y1 (the caller draws it); returns the frame */
function wallBracket(K, W, u, outline, tabY, name, opt){
  const f = K.perp(W, u);
  K.plate(name, tidy(outline), (opt && opt.holes) || [], f, Object.assign({mat:"wood2"}, opt || {}));
  K.wallSlot(W, K.tab3(f, [[0, tabY[0]], [K.t, tabY[0]], [K.t, tabY[1]], [0, tabY[1]]]));
  return f;
}
/* a shed canopy over a door: two triangular brackets in wall slots, a sloping panel on their tabs.
   sp: {u0, u1 (bracket positions), y (underside height at the wall face), depth, pitch (deg), name, posts:{h0} → side frames to the base} */
function canopy(K, W, sp){
  const {t} = K, b = sp.pitch * PI / 180, tb = Math.tan(b), dep = sp.depth, yW = sp.y, yO = yW - tb * dep;
  const tw = Math.min(9, dep * .35), sl = dep / Math.cos(b);
  const frames = [];
  [sp.u0, sp.u1].forEach((u, i) => {
    let pts, tabY, holes = [];
    const top = edge([t + dep, yO], [t, yW], [[sl / 2 - tw / 2, sl / 2 + tw / 2]], t);
    if(sp.posts){   /* a side frame down to the base: post, a rail with a cut-out, a tab in the base */
      const pw = Math.max(5, 5 * K.s), y0 = K.yb, tbw = Math.min(8, pw + 2);
      pts = [[t, yW], [0, yW], [0, yW - 8], [t, yW - 8], [t, y0 + 9], [0, y0 + 9], [0, y0 + 3], [t, y0 + 3], [t, y0], [t + dep - pw, y0], [t + dep - pw, y0 - t], [t + dep, y0 - t], [t + dep, y0]];
      pts = [...pts.slice(0, 0), [t, y0], [t + dep - tbw, y0], [t + dep - tbw, y0 - t], [t + dep, y0 - t], [t + dep, y0], ...top, [t, yW], [t, yW - 1], [0, yW - 1], [0, yW - 9], [t, yW - 9], [t, y0 + 10], [0, y0 + 10], [0, y0 + 4], [t, y0 + 4]];
      tabY = [yW - 9, yW - 1];
      const hy0 = y0 + 4 + WOOD + 1, hy1 = Math.min(y0 + (yW - y0) * .42, yO - 10), hx0 = t + 4.4, hx1 = t + dep - pw - .2;
      if(hy1 - hy0 > 4 && hx1 - hx0 > 4) holes.push(rect(hx0, hy0 + 0, hx1 - hx0, hy1 - hy0));
      const hy2 = hy1 + WOOD + .4, hy3 = yO - WOOD - 2 - tb * 0;
      if(hy3 - hy2 > 5 && hx1 - hx0 > 4){ const top2 = (yW - tb * (hx1 - t)) - WOOD - 1.5; holes.push(tidy([[hx0, hy2], [hx1, hy2], [hx1, Math.min(hy3, top2)], [hx0, Math.min(top2 + tb * (hx1 - hx0), yW - WOOD - 4.5)]])); }
      W.noTab.push([u - 6, u + t + 6]);
      const f = K.perp(W, u);
      K.baseSlot(K.tab3(f, [[t + dep - tbw, y0 - t], [t + dep, y0 - t], [t + dep, y0], [t + dep - tbw, y0]]));
      K.wallSlot(W, K.tab3(f, [[0, y0 + 4], [t, y0 + 4], [t, y0 + 10], [0, y0 + 10]]));   /* the lower tab of the frame goes into the wall too */
    } else {
      const bh = Math.max(5, Math.min(dep * .9, yW - K.doorTop - 2)), hT = Math.max(4, Math.min(9, bh * .55));   /* the tab in the wall never thinner than 3 mm */
      tabY = [yW - hT, yW - 1];
      pts = [[t, yW - bh], [t + 3.5, yW - bh], [t + dep - 1, yO - 3.5], [t + dep, yO], ...top, [t, yW], [t, yW - 1], [0, yW - 1], [0, yW - hT], [t, yW - hT]];
    }
    frames.push(wallBracket(K, W, u, pts, tabY, (sp.name || "P") + "B" + (i + 1), {holes, marks:sp.posts ? [{k:"line", pts:[[t + dep - 5, K.yb + 1], [t + dep - 5, yO - 1]], lw:.4}] : []}));
  });
  /* the panel: v from the outer edge up to the wall */
  const oh = 2.5 * K.s + 1.5, f0 = frames[0];
  const d3 = unit(add(mul(W.f.ez, -Math.cos(b)), mul(Y, Math.sin(b)))), n3 = unit(add(mul(W.f.ez, Math.sin(b)), mul(Y, Math.cos(b))));
  const ex = cross(d3, n3), Oc = add(P3(W.f, 0, yO, t + dep), mul(d3, -oh));
  const f = {O:Oc, ex, ey:d3, ez:n3};
  const uu = [sp.u0, sp.u1 + t].map(u => loc(f, P3(W.f, u, yO, t + dep))[0]).sort((a, c) => a - c);
  const lenV = oh + sl - t * Math.tan(b) - .3, ext = Math.max(5, 4 * K.s);
  const holes = frames.map(ff => { const q = [[t + dep - Math.cos(b) * (sl / 2 - tw / 2), yO + Math.sin(b) * (sl / 2 - tw / 2)]]; const g0 = sl / 2 - tw / 2, g1 = sl / 2 + tw / 2;
    const A = [t + dep, yO], dd = [-Math.cos(b), Math.sin(b)], nn = [dd[1], -dd[0]];
    const qq = [[A[0] + dd[0] * g0, A[1] + dd[1] * g0], [A[0] + dd[0] * g1, A[1] + dd[1] * g1]]; qq.push([qq[1][0] + nn[0] * t, qq[1][1] + nn[1] * t], [qq[0][0] + nn[0] * t, qq[0][1] + nn[1] * t]);
    return K.slot(f, K.tab3(ff, qq)); });
  let u0 = uu[0] - ext, u1 = uu[1] + ext;
  /* the panel stops before a wall that stands across its end (sp.uMax / sp.uMin: wall u) */
  [sp.uMax, sp.uMin].forEach(um => { if(um == null) return; const q = loc(f, P3(W.f, um, yO, t + dep))[0]; if(q > (uu[0] + uu[1]) / 2) u1 = Math.min(u1, q); else u0 = Math.max(u0, q); });
  const mk = []; for(let u = u0 + 2.5; u < u1 - 1; u += 2.8) mk.push({k:"line", pts:[[u, 1], [u, lenV - 1]], lw:.35});
  K.plate((sp.name || "P") + "R", rect(u0, 0, u1 - u0, lenV), holes, f, {mat:"wood2", marks:sp.marks || mk});
}

/* a ridge board standing on the gables' apex fingers; its ends are the style's (horse heads, upturned horns) */
function ridgeBoard(K, endShape, marks){
  const {t, Lr, og} = K, y0 = K.yR, hr = K.ridgeTab, H = K.ridgeH;
  const x0 = -og - (K.ridgeOut || 0), x1 = Lr + og + (K.ridgeOut || 0);
  let pts = [[x0, y0], ...edge([0, y0], [t, y0], [], 0), [0, y0], [0, y0 + hr], [t, y0 + hr], [t, y0], [Lr - t, y0], [Lr - t, y0 + hr], [Lr, y0 + hr], [Lr, y0], [x1, y0]];
  pts = [[x0, y0], [0, y0], [0, y0 + hr], [t, y0 + hr], [t, y0], [Lr - t, y0], [Lr - t, y0 + hr], [Lr, y0 + hr], [Lr, y0], [x1, y0], ...endShape(x1, 1, y0, H).slice(0), [x1, y0 + H], [x0, y0 + H], ...endShape(x0, -1, y0, H)];
  pts = [[x0, y0], [0, y0], [0, y0 + hr], [t, y0 + hr], [t, y0], [Lr - t, y0], [Lr - t, y0 + hr], [Lr, y0 + hr], [Lr, y0], [x1, y0], ...endShape(x1, 1, y0, H), ...endShape(x0, -1, y0, H)];
  K.plate("RG", tidy(pts), [], frame([0, 0, -t / 2], X, Y), {mat:"wood2", marks:marks || [], round:1.5});
}
/* a barge board under the roof edge outside a gable (chevron, YZ plane at x = xb): its top follows the roof underside, tabs into
   the panels; depth db, its lower edge decorated by lower(r) → y offset; pend: a carved «towel» under the ridge */
function bargeBoard(K, xb, db, opt){
  const {t, Wd} = K, segs = K.segs, rMax = Wd / 2 + K.oe * Math.cos(segs[0].alpha) - 1.5, o = opt || {};
  const top = [], tabs = [];
  /* top edge from +r (right) over the ridge to −r; in local u = z (frame engraved toward −x) */
  const rs = []; for(let r = rMax; r > 0; r -= 1) rs.push(r); rs.push(0);
  const yU = r => K.under(Math.max(Math.abs(r), K.S.ridge ? t / 2 : 0));
  const f = frame([xb + t, 0, 0], Z, Y);       /* local u = z, normal −x */
  /* tabs: on the first and the top segment of each side, as quads in (u = z, y) */
  const quads = [];
  [1, -1].forEach(sg => segs.forEach((g, i) => { if(i && i !== segs.length - 1) return;
    const sMid = (i === 0 ? g.len * .55 + Math.min(K.oe * .5, 4) : g.len * .45), tw = Math.min(8, g.len * .2), a = sMid - tw / 2, b = sMid + tw / 2;
    const p = s => [g.A[0] + g.d[0] * s, g.A[1] + g.d[1] * s], A = p(a), B = p(b);
    const q = [[sg * A[0], A[1]], [sg * B[0], B[1]], [sg * (B[0] + g.n[0] * t), B[1] + g.n[1] * t], [sg * (A[0] + g.n[0] * t), A[1] + g.n[1] * t]];
    quads.push({q, sg, i});
  }));
  /* the outline: top along the underside (with the tabs), bottom db lower, decorated */
  const up = [], dn = [];
  for(let z = rMax; z >= -rMax - 1e-9; z -= .5) up.push([z, yU(z)]);
  const low = o.lower || ((z, y) => y - db);
  for(let z = -rMax; z <= rMax + 1e-9; z += .5) dn.push([z, low(z, yU(z))]);
  let outer = tidy([...dn.map(p => p), ...up.map(p => p)]);
  quads.forEach(({q}) => { outer = M.union(outer, q); });
  if(o.pend) outer = M.union(outer, o.pend);
  const holes = (o.holes || []).filter(Boolean);
  K.plate(o.name || "BB", outer, holes, f, {mat:"wood2", marks:o.marks || []});
  quads.forEach(({q, sg, i}) => { const P = K.panels.find(p => p.i === i && p.sg === sg); P.holes.push(K.slot(P.f, K.tab3(f, q))); });
}

/* ======================= engraving of walls ======================= */
const cladH = (sp, lw) => (W, outer) => { const [x0, y0, x1, y1] = bbox2(outer), m = []; for(let y = y0 + sp; y < y1; y += sp) m.push(...lines([x0 - 1, y], [x1 + 1, y], outer, W.avoid, lw || .35)); return m; };
const cladV = (sp, lw, yFrom) => (W, outer) => { const [x0, y0, x1, y1] = bbox2(outer), m = []; for(let x = x0 + sp; x < x1; x += sp) m.push(...lines([x, Math.max(y0, yFrom || y0) - 1], [x, y1 + 1], outer, W.avoid, lw || .35)); return m; };
const cornerBoards = (K, W, outer, wB) => { const m = [], [x0, , x1] = bbox2(outer), y0 = K.yb + .8, y1 = K.yE - .8; [[x0 + wB, x0 + wB + .1], [x1 - wB, x1 - wB - .1]].forEach(([x]) => m.push({k:"line", pts:[[x, y0], [x, y1]], lw:.6})); return m; };

/* ======================= the ten styles ======================= */
const SPEC = {};

/* --- SCANDINAVIAN: a long, narrow house, steep roof, vertical boards, tall black-framed windows, a glazed gable, a flat canopy --- */
SPEC.scandi = {w:.56, h:.36, pitch:[44], dims(K){
  const {s} = K; K.oe = 6 * s + 1; K.og = Math.max(6, 6 * s);
}, make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  const F = K.wall("front"), Rt = K.wall("right"), Bk = K.wall("back"), Lt = K.wall("left");
  K.roofMarks = P => { const m = []; for(let u = P.u0 + 5 * s; u < P.u1 - 2; u += 5 * s) m.push({k:"line", pts:[[u, 1], [u, P.len - 1]], lw:.45}); m.push({k:"line", pts:[[P.u0 + 1, 2], [P.u1 - 1, 2]], lw:.5}); return m; };
  const dw = 14 * s + 2, du = Lr * .36, yC = yE - 7 * s - 4;
  const dTop = Math.min(yE - 16 * s, doorCeil(K, yC, 8) - 4.5);
  door(K, F, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, pivot:{f:K.BF, y:yb, holes:K.base.holes}, deco:"glass", hinge:"l"});
  canopy(K, F, {u0:du - dw / 2 - 3.5 - 9.6 - 4 - t, u1:du + dw / 2 + 4.5, y:yC, depth:13 * s + 4, pitch:8, name:"C"});
  const cd = 10 * s + 3; chimney(K, {x:Lr * .72, side:-1, r:cd / 2 + 10, c:9 * s + 3, d:cd, h:8 * s});
  /* windows: tall and narrow, two panes high; the gables: a big glazed living-room window, the loft window */
  const ww = 9 * s + 2, wh = Math.min(dTop - 8 * s, 26 * s), wy = dTop - wh;
  [Lr * .12, Lr * .64, Lr * .8].forEach(c => win(K, F, {x:c - ww / 2, y:wy, w:ww, h:wh, rows:2, frame:"bold"}));
  [Lr * .2, Lr * .5, Lr * .8].forEach(c => win(K, Bk, {x:c - ww / 2, y:wy, w:ww, h:wh, rows:2, frame:"bold"}));
  [Rt, Lt].forEach(G => { win(K, G, {x:Wd * .2, y:wy, w:Wd * .6, h:wh, cols:3, rows:2, frame:"bold"});
    const aw = 8 * s + 2; win(K, G, {x:Wd / 2 - aw / 2, y:yE + 4 * s, w:aw, h:Math.min(aw * 1.5, (K.yR - yE) * .5), rows:2, frame:"bold"}); });
  [F, Bk, Rt, Lt].forEach(W => { W.clad = outer => cladV(3.2 * s + .4, .35)(W, outer); });
  K.yard = [0, 0, 16 * s, 0];
  K.baseMarks = () => { const m = []; for(let k = 0; k < 4; k++){ const zz = Wd / 2 + 10 + k * 4.2 * s; m.push({k:"rect", x:du - dw / 2 + (k % 2) * 1.5, y:-zz - 3.4 * s, w:dw - 1.5, h:3.4 * s, r:.6, lw:.4}); } return m; };
}};

/* --- FINNISH red cottage: low and long, horizontal boards, white trims with little cornices, six-pane windows, a porch --- */
SPEC.finnish = {w:.5, h:.28, pitch:[30], dims(K){
  const {s} = K; K.oe = 8 * s; K.og = Math.max(6, 7 * s);
}, make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  const F = K.wall("front"), Rt = K.wall("right"), Bk = K.wall("back"), Lt = K.wall("left");
  K.roofMarks = P => { const m = []; for(let u = P.u0 + 4.5 * s; u < P.u1 - 2; u += 4.5 * s) m.push({k:"line", pts:[[u, .8], [u, P.len - .8]], lw:.5}); return m; };
  const du = Lr * .5, dw = 12 * s + 2, yC = yE - 2.5 * s - 1.5;
  const dTop = Math.min(doorCeil(K, yC, 26) - 4.5, yE - 12 * s);
  door(K, F, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, pivot:{f:K.BF, y:yb, holes:K.base.holes}, deco:"panel", hinge:"l"});
  canopy(K, F, {u0:du - dw / 2 - 3.5 - 9.6 - 2.5 - t, u1:du + dw / 2 + 3.5 + 1.5, y:yC, depth:16 * s + 4, pitch:26, name:"P", posts:true});
  const cd = 10 * s + 3; chimney(K, {x:Lr * .3, side:1, r:cd / 2 + 10, c:9 * s + 3, d:cd, h:6 * s});
  const ww = 12 * s + 1, wh = 14 * s + 3, wy = Math.max(yb + 8 * s, dTop - wh - 1);
  [.12, .28, .72, .88].forEach(f => win(K, F, {x:Lr * f - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:3, frame:"trim"}));
  [.2, .5, .8].forEach(f => win(K, Bk, {x:Lr * f - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:3, frame:"trim"}));
  [Rt, Lt].forEach(G => { [.3, .7].forEach(f => win(K, G, {x:Wd * f - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:3, frame:"trim"}));
    const aw = 8 * s + 2; win(K, G, {x:Wd / 2 - aw / 2, y:yE + 3 * s, w:aw, h:Math.min(aw, (K.yR - yE) * .4), frame:"trim"}); });
  [F, Bk, Rt, Lt].forEach(W => { W.clad = outer => [...cladH(2.6 * s + .5, .35)(W, outer), ...cornerBoards(K, W, outer, 5 * s + 1)]; W.marks.push({k:"line", pts:[[1, yb + 5 * s], [W.len - 1, yb + 5 * s]], lw:.7}); });
  K.yard = [0, 0, 6 * s, 0];
}};

/* --- SWISS / ALPINE CHALET: gable to the street, a wide flat roof with deep overhangs, carved barge boards, a balcony with a
   cut-out balustrade, a stone ground floor --- */
SPEC.chalet = {w:.72, h:.42, pitch:[22], gf:true, dims(K){
  const {s} = K; K.oe = 12 * s + 2; K.og = Math.max(13, 13 * s + 1);
}, make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  const Fg = K.wall("left"), Bg = K.wall("right"), Sd = K.wall("front"), Sb = K.wall("back");
  K.roofMarks = P => { const m = []; let row = 0; const rh = 3.4 * s + .6; for(let v = rh; v < P.len - 1; v += rh, row++){ m.push({k:"line", pts:[[P.u0 + 1, v], [P.u1 - 1, v]], lw:.35}); for(let u = P.u0 + (row % 2 ? 2 : 4) * s; u < P.u1 - 1; u += 4 * s) m.push({k:"line", pts:[[u, v - rh + .3], [u, v - .3]], lw:.3}); } return m; };
  /* the balcony runs across the street gable at the upper floor; the door's top finger turns in a hole of the balcony floor */
  const yBal = yb + (yE - yb) * .52, bd = Math.max(20, 14 * s + 6), dw = 13 * s + 2, du = Wd * .5, ua = du - dw / 2 - 1;
  const bal = balcony(K, Fg, {u0:Wd * .12, u1:Wd * .88, y:yBal, depth:bd, extra:[[ua - 8, ua + 8]]});
  door(K, Fg, {u0:du - dw / 2, u1:du + dw / 2, top:yBal - 4, pivot:{f:K.BF, y:yb, holes:K.base.holes}, upper:bal, deco:"arch", hinge:"l"});
  /* the balcony door (engraved) behind the rail */
  const bw2 = 9 * s + 2, by0 = yBal + t, bh2 = Math.min(22 * s, K.under(bw2 / 2) - by0 - 8);
  Fg.marks.push({k:"rect", x:du - bw2 / 2, y:by0, w:bw2, h:bh2, r:.8, lw:.6}, {k:"rect", x:du - bw2 / 2 + 1.6, y:by0 + bh2 * .45, w:bw2 - 3.2, h:bh2 * .5, r:.6, lw:.35}, {k:"line", pts:[[du, by0 + bh2 * .45], [du, by0 + bh2 * .95]], lw:.35});
  Fg.avoid.push(box(du - bw2 / 2 - 1, by0, du + bw2 / 2 + 1, by0 + bh2 + 1));
  /* carved barge boards on both gables, a chimney */
  [-K.og + WOOD + .8, Lr + K.og - WOOD - .8 - t].forEach((xb, i) => { const db = 6 * s + 2;
    bargeBoard(K, xb, db, {name:"BB" + (i + 1), lower:(z, y) => y - db + 1.6 * Math.abs(Math.sin(z * PI / (4.4 * s + 1.2)))}); });
  const cd = 10 * s + 3; chimney(K, {x:Lr * .72, side:-1, r:cd / 2 + 12, c:9 * s + 3, d:cd, h:6 * s});
  /* windows with shutters and flower boxes */
  const ww = 10 * s + 2, wh = 12 * s + 2, gy = yb + (yBal - yb) * .3, gh = Math.min(wh, yBal - 9 * s - 4 - gy), uy = yBal + t + 9 * s + 5, uh = Math.min(wh, yE - uy - 2);
  [.2, .8].forEach(f => win(K, Fg, {x:Wd * f - ww / 2, y:gy, w:ww, h:gh, cols:2, rows:2, frame:"shut"}));
  [.27, .73].forEach(f => win(K, Fg, {x:Wd * f - ww / 2, y:uy - 4, w:ww, h:Math.min(uh + 6, K.under(Math.abs(Wd * f - Wd / 2) + ww / 2) - uy - 1), cols:2, rows:2, frame:"shut"}));
  const gw2 = 8 * s + 2, gy2 = by0 + bh2 + 5; win(K, Fg, {x:du - gw2 / 2, y:gy2, w:gw2, h:Math.min(12 * s, K.under(gw2 / 2) - gy2 - 5), cols:2, rows:1, frame:"shut"});
  [.3, .7].forEach(f => { win(K, Bg, {x:Wd * f - ww / 2, y:gy, w:ww, h:gh, cols:2, rows:2, frame:"shut"}); win(K, Bg, {x:Wd * f - ww / 2, y:uy, w:ww, h:uh, cols:2, rows:2, frame:"shut", flower:true}); });
  [.25, .5, .75].forEach(f => { win(K, Sd, {x:Lr * f - ww / 2, y:gy, w:ww, h:gh, cols:2, rows:2, frame:"shut"}); win(K, Sd, {x:Lr * f - ww / 2, y:uy, w:ww, h:uh, cols:2, rows:2, frame:"shut", flower:true}); });
  [.3, .7].forEach(f => win(K, Sb, {x:Lr * f - ww / 2, y:uy, w:ww, h:uh, cols:2, rows:2, frame:"shut"}));
  /* stone ground floor, timber above */
  const yS = yBal - 1;
  [Fg, Bg, Sd, Sb].forEach(W => { W.clad = outer => { const m = [], [x0, , x1, y1] = bbox2(outer), sh = 3.6 * s + .4; let row = 0;
    for(let y = yb + sh; y < yS - 1; y += sh, row++){ m.push(...lines([x0, y], [x1, y], outer, W.avoid, .35)); for(let x = x0 + (row % 2 ? 2.5 : 5.5) * s; x < x1; x += 6.5 * s + (row * 1.3 % 2.5)) m.push(...lines([x, y - sh], [x, y], outer, W.avoid, .3)); }
    m.push(...lines([x0, yS], [x1, yS], outer, W.avoid, .9), ...lines([x0, yS + 1.6], [x1, yS + 1.6], outer, W.avoid, .5));
    for(let y = yS + 1.6 + 3 * s + .4; y < y1; y += 3 * s + .4) m.push(...lines([x0, y], [x1, y], outer, W.avoid, .3)); return m; }; });
  K.yard = [9 * s, 0, 0, 0];
}};
/* a balcony on a wall: floor (tabs in the wall), two corbels under it, side rails and a front rail with cut-outs, cross-halved.
   sp.extra: more tabs of the floor through the wall (a door's finger turns in a hole of the floor over such a tab).
   Returns the floor as a pivot plate {f, y, holes} */
function balcony(K, W, sp){
  const {t, s} = K, d = sp.depth, u0 = sp.u0, u1 = sp.u1, y = sp.y, rh = 9 * s + 3, wE = t + d;
  const hf = K.hor(W, y), tw = Math.min(12, (u1 - u0) * .14);
  const ex = sp.extra || [], tabs = [[u0 + (u1 - u0) * .2 - tw / 2, u0 + (u1 - u0) * .2 + tw / 2], [u0 + (u1 - u0) * .8 - tw / 2, u0 + (u1 - u0) * .8 + tw / 2]].filter(([a, b]) => !ex.some(([c, d]) => a < d + 6 && b > c - 6)).concat(ex).sort((a, b) => a[0] - b[0]);
  const fl = [[u0, -wE], [u1, -wE], [u1, -t], ...tabs.slice().reverse().flatMap(([a, b]) => [[b, -t], [b, 1.2], [a, 1.2], [a, -t]]), [u0, -t]];
  const su = [u0 + 5.5, u1 - 5.5 - t], wR = wE - WOOD - .6 - t, wS = t + d * .5, holes = [];
  su.forEach(u => holes.push(M.inset(rect(u, -wS - 3, t, 6), FP)));
  const fRail = [u0 + (u1 - u0) * .33, u0 + (u1 - u0) * .67];
  fRail.forEach(c => holes.push(M.inset(rect(c - 4, -wR - t, 8, t), FP)));
  const floor = K.plate("BF", tidy(fl), holes, hf, {mat:"wood2", marks:Array.from({length:Math.floor((u1 - u0) / 3.2)}, (_, i) => ({k:"line", pts:[[u0 + 1.6 + i * 3.2, -t - .5], [u0 + 1.6 + i * 3.2, -wE + .5]], lw:.3}))});
  tabs.forEach(([a, b]) => K.wallSlot(W, K.tab3(hf, [[a, -t], [b, -t], [b, 0], [a, 0]])));
  /* corbels under the floor: a tab through the wall, a curved brace */
  [u0 + (u1 - u0) * .08, u1 - (u1 - u0) * .08 - t].forEach((u, i) => {
    const ch = Math.min(d, 9 * s + 2);
    /* the brace curves up to the floor's underside and no further (a deep balcony: an oval curve) */
    const rx = d - 2, ry = Math.min(d - 2, ch + 3), brace = Array.from({length:8}, (_, k) => { const a = PI - (k + 1) * PI / 16; return [t + d + rx * Math.cos(a), y - ry + ry * Math.sin(a)]; });
    wallBracket(K, W, u, [[0, y - 10], [t, y - 10], [t, y - ry], [t + 2, y - ry], ...brace, [t + d, y], [t, y], [t, y - 4], [0, y - 4]], [y - 10, y - 4], "BC" + (i + 1), {});
  });
  /* side rails: perpendicular plates standing in the floor, notched from the top for the front rail */
  su.forEach((u, i) => {
    const f = K.perp(W, u), yy = y + t;
    const out = [[t + .5, yy], [wS - 3, yy], [wS - 3, yy - t], [wS + 3, yy - t], [wS + 3, yy], [wE, yy], [wE, yy + rh], [wR + t, yy + rh], [wR + t, yy + rh / 2], [wR, yy + rh / 2], [wR, yy + rh], [t + .5, yy + rh]];
    K.plate("BS" + (i + 1), tidy(out), [], f, {mat:"wood2", marks:[{k:"line", pts:[[t + 1, yy + rh - 1.5], [wR - .5, yy + rh - 1.5]], lw:.4}]});
  });
  /* front rail: parallel to the wall, tabs into the floor, notched from below for the side rails, cut-out tulips */
  const f = K.par(W, wR), yy = y + t, holesF = [];
  const out = [[u0, yy], ...[su[0]].flatMap(u => [[u, yy], [u, yy + rh / 2], [u + t, yy + rh / 2], [u + t, yy]]), ...fRail.flatMap(c => [[c - 4, yy], [c - 4, yy - t], [c + 4, yy - t], [c + 4, yy]]),
    ...[su[1]].flatMap(u => [[u, yy], [u, yy + rh / 2], [u + t, yy + rh / 2], [u + t, yy]]), [u1, yy], [u1, yy + rh], [u0, yy + rh]];
  const a0 = su[0] + t + WOOD + .4, a1 = su[1] - WOOD - .4, n = Math.max(3, Math.round((a1 - a0) / (6 * s + 2))), pitch = (a1 - a0) / n;
  for(let i = 0; i < n; i++){ const cx = a0 + pitch * (i + .5), hw = pitch / 2 - 2.2, y0 = yy + WOOD + .4, y1 = yy + rh - WOOD - .4;
    if(y1 - y0 > 4 && hw > 1.2 && !fRail.some(c => Math.abs(c - cx) < hw + 4 + 4.4)) holesF.push(tidy([[cx - hw * .4, y0], [cx + hw * .4, y0], [cx + hw, (y0 + y1) / 2], ...arc(cx, y1 - hw, hw, 0, PI, 8), [cx - hw, (y0 + y1) / 2]])); }
  K.plate("BR", tidy(out), holesF, f, {mat:"wood2", marks:[{k:"line", pts:[[u0 + .5, yy + rh - 1.6], [u1 - .5, yy + rh - 1.6]], lw:.4}]});
  W.avoid.push(box(u0 - 1, y - 12 * s - 4, u1 + 1, y + t + rh + 1));
  return {f:hf, y, holes:floor.holes};
}

/* --- ENGLISH TUDOR: steep roof, half-timbering (oak beams and braces engraved on white plaster), tall casements,
   a big chimney stack up the gable end --- */
SPEC.tudor = {w:.5, h:.38, pitch:[52], dims(K){
  const {s} = K; K.oe = 5 * s + 1; K.og = Math.max(7, 7 * s);
}, make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  const F = K.wall("front"), Rt = K.wall("right"), Bk = K.wall("back"), Lt = K.wall("left");
  K.roofMarks = P => { const m = []; let row = 0; for(let v = 3.4 * s; v < P.len - 1; v += 3.4 * s, row++){ m.push({k:"line", pts:[[P.u0 + 1, v], [P.u1 - 1, v]], lw:.35}); for(let u = P.u0 + (row % 2 ? 2.5 : 5) * s; u < P.u1 - 1; u += 5 * s) m.push({k:"line", pts:[[u, v - 3.4 * s + .3], [u, v - .3]], lw:.3}); } return m; };
  const yMid = yb + (yE - yb) * .5;
  const du = Lr * .42, dw = 12 * s + 2, dTop = Math.min(doorCeil(K, yE, 52) - 4.5, yMid + 4 * s);
  door(K, F, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, shape:"seg", pivot:{f:K.BF, y:yb, holes:K.base.holes}, deco:"arch", hinge:"l"});
  stack(K, Rt, {c:Math.max(22, 14 * s + 6)});
  const ww = 12 * s + 2, wh = (yMid - yb) * .55, wy = yb + (yMid - yb) * .3, uh = (yE - yMid) * .45, uy = yMid + (yE - yMid) * .22;
  [.13, .7, .87].forEach(f => win(K, F, {x:Lr * f - ww / 2, y:wy, w:ww, h:wh, cols:3, rows:2, frame:"timber"}));
  [.13, .42, .7, .87].forEach(f => win(K, F, {x:Lr * f - ww / 2, y:uy, w:ww, h:uh, cols:3, rows:1, frame:"timber"}));
  [.25, .6].forEach(f => win(K, Bk, {x:Lr * f - ww / 2, y:wy, w:ww, h:wh, cols:3, rows:2, frame:"timber"}));
  win(K, Lt, {x:Wd * .5 - ww / 2, y:wy, w:ww, h:wh, cols:3, rows:2, frame:"timber"});
  win(K, Rt, {x:Wd * .2 - ww * .35, y:wy, w:ww * .7, h:wh, cols:2, rows:2, frame:"timber"});
  const aw = 10 * s + 2; win(K, Lt, {x:Wd / 2 - aw / 2, y:yE + (K.yR - yE) * .18, w:aw, h:(K.yR - yE) * .32, cols:2, rows:1, frame:"timber", top:"seg"});
  /* half-timbering: sill, mid rail, wall plate, posts and braces; the gables: king post and struts */
  const beam = (W, outer) => { const m = [], [x0, , x1] = bbox2(outer), bw = 2.2 * s + .6, band = y => m.push(...lines([x0, y], [x1, y], outer, W.avoid, .5), ...lines([x0, y + bw], [x1, y + bw], outer, W.avoid, .5));
    band(yb + 1.5); band(yMid - bw / 2); band(yE - bw - 1);
    const len = W.len, nP = Math.max(3, Math.round(len / (15 * s + 4))), dx = len / nP;
    for(let i = 0; i <= nP; i++){ const x = Math.max(t + 1.2, Math.min(len - t - 1.2 - bw, i * dx - bw / 2));
      [[yb + 1.5 + bw, yMid - bw / 2], [yMid + bw / 2, yE - bw - 1]].forEach(([ya, yb2]) => m.push(...lines([x, ya], [x, yb2], outer, W.avoid, .5), ...lines([x + bw, ya], [x + bw, yb2], outer, W.avoid, .5))); }
    for(let i = 0; i < nP; i++){ if(i % 2) continue; const xa = i * dx + bw, xb = (i + 1) * dx - bw, ya = yMid + bw / 2, yb2 = yE - bw - 1;
      m.push(...lines([xa, ya], [xb, yb2], outer, W.avoid, .5), ...lines([xa + bw * 1.3, ya], [xb, yb2 - bw * 1.3], outer, W.avoid, .5), ...lines([xb, ya], [xa, yb2], outer, W.avoid, .5), ...lines([xb - bw * 1.3, ya], [xa, yb2 - bw * 1.3], outer, W.avoid, .5)); }
    if(W.gable){ const c = Wd / 2; m.push(...lines([c - bw / 2, yE - 1], [c - bw / 2, K.yR - 4], outer, W.avoid, .5), ...lines([c + bw / 2, yE - 1], [c + bw / 2, K.yR - 4], outer, W.avoid, .5));
      [-1, 1].forEach(k => m.push(...lines([c + k * bw, yE + 6 * s], [c + k * Wd * .32, yE - 1], outer, W.avoid, .5), ...lines([c + k * bw, yE + 6 * s + bw * 1.4], [c + k * (Wd * .32 + bw * 1.4), yE - 1], outer, W.avoid, .5))); }
    return m; };
  [F, Bk, Rt, Lt].forEach(W => { W.clad = outer => beam(W, outer); });
  K.yard = [0, 18 * s + 6, 8 * s, 0];
}};
/* an outside chimney stack up a gable (Tudor). Two cheeks (perpendicular to the gable) with tabs through the gable and a foot in
   the base; below the roof line they touch the gable, then a sloping shoulder takes the shaft out past the roof overhang, so the
   roof needs no notch. An outer face with tabs through both cheeks, a cap on the cheeks' top tabs, two pots standing in the cap. */
function stack(K, G, sp){
  const {t, s, Wd, yb} = K, c = sp.c, half = Wd / 2;
  const ua = half + Math.min(Wd * .14, half - t - WOOD - .8 - c / 2 - t);
  const u0 = ua - c / 2, u1 = ua + c / 2;
  const rMax = Math.max(Math.abs(u0 - t - half), Math.abs(u1 + t - half)), yRoof = K.under(rMax);
  const wI = t + K.og + 1.5, wO = wI + WOOD + .6, wF = wO + t + WOOD + .6;
  const ySh = yRoof - 1.5 - (wI - t), yT = K.yR + 10 * s + 4, wm = (wI + wF) / 2;
  const tA = [yb + 5, yb + 11], tB = [ySh - WOOD - .6 - 6, ySh - WOOD - .6];
  const fA = [yb + (ySh - yb) * .35, yb + (ySh - yb) * .35 + 6], fB = [yT - 13, yT - 7];
  const bricks = (x0, x1, y0, y1, poly) => { const m = []; let row = 0; for(let y = y0 + 2.8; y < y1 - .5; y += 2.8, row++){ m.push(...lines([x0, y], [x1, y], poly, null, .3)); for(let x = x0 + (row % 2 ? 2.7 : 5.4); x < x1 - .5; x += 5.4) m.push(...lines([x, y], [x, Math.min(y + 2.8, y1 - .4)], poly, null, .3)); } return m; };
  const cf = K.hor(G, yT), capH = [];
  [u0 - t, u1].forEach((u, i) => {
    const pts = [[t, yb], [t + 3, yb], [t + 3, yb - t], [t + 11, yb - t], [t + 11, yb], [wF, yb], [wF, yT], [wm + 3, yT], [wm + 3, yT + t], [wm - 3, yT + t], [wm - 3, yT],
      [wI, yT], [wI, ySh + (wI - t)], [t, ySh], [t, tB[1]], [0, tB[1]], [0, tB[0]], [t, tB[0]], [t, tA[1]], [0, tA[1]], [0, tA[0]], [t, tA[0]]];
    const ol = tidy(pts), f = K.perp(G, u);
    K.plate("SC" + (i + 1), ol, [fA, fB].map(([a, b]) => M.inset(rect(wO, a, t, b - a), FP)), f, {mat:"wood2", marks:bricks(t, wF, yb, yT, ol), round:1, turned:i === 1});
    [tA, tB].forEach(([a, b]) => K.wallSlot(G, K.tab3(f, [[0, a], [t, a], [t, b], [0, b]])));
    K.baseSlot(K.tab3(f, [[t + 3, yb - t], [t + 11, yb - t], [t + 11, yb], [t + 3, yb]]));
    capH.push(K.slot(cf, K.tab3(f, [[wm - 3, yT], [wm + 3, yT], [wm + 3, yT + t], [wm - 3, yT + t]])));
    G.noTab.push([u - 4, u + t + 4]);
  });
  /* the outer face */
  const face = tidy([[u0, yb + .3], [u1, yb + .3], ...edge([u1, yb + .3], [u1, yT], [fA, fB].map(([a, b]) => [a - yb - .3, b - yb - .3]), t).slice(1), [u1, yT], [u0, yT], ...edge([u0, yT], [u0, yb + .3], [fB, fA].map(([a, b]) => [yT - b, yT - a]), t).slice(1)]);
  K.plate("SF", face, [], K.par(G, wO), {mat:"wood2", marks:[...bricks(u0, u1, yb, yT, face), {k:"rect", x:ua - c * .3, y:yb + 3, w:c * .6, h:Math.min(10 * s, (ySh - yb) * .25), r:c * .3, lw:.7}], round:1});
  /* pots on the cap */
  [ua - 5, ua + 5].forEach((u, i) => {
    const pf = K.perp(G, u - t / 2), ph = 6 * s + 2, pw = 6 * s + 1;
    const out = [[wm - pw / 2, yT + t], [wm - 2, yT + t], [wm - 2, yT], [wm + 2, yT], [wm + 2, yT + t], [wm + pw / 2, yT + t], [wm + pw / 2 - .8, yT + t + ph], [wm + pw / 2 + .6, yT + t + ph], [wm + pw / 2 + .6, yT + t + ph + 1.8], [wm - pw / 2 - .6, yT + t + ph + 1.8], [wm - pw / 2 - .6, yT + t + ph], [wm - pw / 2 + .8, yT + t + ph]];
    K.plate("SP" + (i + 1), tidy(out), [], pf, {mat:"wood2", round:.8});
    capH.push(K.slot(cf, K.tab3(pf, [[wm - 2, yT], [wm + 2, yT], [wm + 2, yT + t], [wm - 2, yT + t]])));
  });
  K.plate("SK", rect(u0 - t - WOOD - .8, -(wF + 1.2), c + 2 * t + 2 * WOOD + 1.6, wF - wI + 2.4), capH, cf, {mat:"wood2", round:1.5});
  G.avoid.push(box(u0 - t - 2, yb, u1 + t + 2, ySh + 2));
}

/* --- DUTCH CANAL HOUSE: narrow and tall, its gable to the canal: a bell gable with scrolls and a pediment, a hoist beam, rows of
   sash windows; the roof panels lie between the tall gables, their end tabs go through them --- */
SPEC.canal = {w:.5, h:.66, pitch:[56], gf:true, roofMode:"ends", dims(K){
  const {s, t} = K; K.oe = 4 * s + 1; K.og = 0;
}, make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  const Fg = K.wall("left"), Bg = K.wall("right"), Sd = K.wall("front"), Sb = K.wall("back");
  K.roofMarks = P => { const m = []; let row = 0; for(let v = 3 * s; v < P.len - 1; v += 3 * s, row++){ m.push({k:"line", pts:[[P.u0 + .5, v], [P.u1 - .5, v]], lw:.35}); for(let u = P.u0 + (row % 2 ? 2 : 4) * s; u < P.u1 - .5; u += 4 * s) m.push({k:"line", pts:[[u, v - 3 * s + .3], [u, v - .3]], lw:.3}); } return m; };
  const c = Wd / 2, seg = Math.atan2(K.yR - yE, Wd / 2), cosA = Math.cos(seg), roofTop = r => K.under(Math.abs(r)) + t / cosA;
  /* bell gable (front): vertical shoulders, ogee scrolls to a neck, a curved pediment */
  const nw = Wd * .44, yN0 = yE + (K.yR - yE) * .62 + 6, yN1 = K.yR + t / cosA + 7 * s + 2, sh = yE + Wd * .2;
  const bell = () => { const half = [];
    half.push([Wd / 2, yE], [Wd / 2, sh]);
    for(let i = 1; i <= 14; i++){ const k = i / 14, sk = k * k * (3 - 2 * k), r = Wd / 2 - (Wd / 2 - nw / 2) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)) , y = sh + (yN0 - sh) * sk; half.push([r, Math.max(y, roofTop(r) + 8.5)]); }
    half.push([nw / 2, yN1]);
    const pd = []; for(let i = 0; i <= 12; i++){ const a = PI * i / 12; pd.push([nw / 2 * Math.cos(a) * 1.08, yN1 + Math.sin(a) * Math.min(7 * s, nw * .32)]); }
    return [...half.map(([r, y]) => [c + r, y]), [c + nw / 2 + 1.2, yN1], ...pd.map(([r, y]) => [c + r, y]), [c - nw / 2 - 1.2, yN1], ...half.slice().reverse().map(([r, y]) => [c - r, y])];
  };
  /* stepped gable (back) */
  const steps = () => { const n = 4, half = [[Wd / 2, yE]]; let r = Wd / 2; for(let i = 0; i < n; i++){ const r1 = Wd / 2 - (Wd / 2 - nw * .3) * (i + 1) / n, y = roofTop(r1) + 8.5; half.push([r, y], [r1, y]); r = r1; }
    const yTop = roofTop(0) + 7; half.push([r, yTop]); return [...half.map(([q, y]) => [c + q, y]), ...half.slice().reverse().map(([q, y]) => [c - q, y])]; };
  K.gableTop = W => (W.id === "left" ? bell() : steps());
  /* windows: three floors of sash windows, the neck window, the door with a fanlight */
  const fl = (yE - yb) / 3, ww = Math.min(Wd * .26, 12 * s + 2), wh = fl * .55;
  const dw = 12 * s + 2, du = Wd * .34, dTop = yb + fl * .82;
  door(K, Fg, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, pivot:{f:K.BF, y:yb, holes:K.base.holes}, deco:"panel", hinge:"r"});
  win(K, Fg, {x:Wd * .72 - ww / 2, y:yb + fl * .25, w:ww, h:wh, cols:2, rows:2, frame:"canal"});
  for(let k = 1; k < 3; k++) [Wd * .28, Wd * .72].forEach(cx => win(K, Fg, {x:cx - ww / 2, y:yb + fl * k + fl * .22, w:ww, h:wh, cols:2, rows:2, frame:"canal"}));
  const nwW = Math.min(nw * .45, 10 * s + 2); win(K, Fg, {x:c - nwW / 2, y:yE + 3, w:nwW, h:Math.min((yN0 - yE) * .7, 16 * s), cols:2, rows:2, frame:"canal"});
  /* side wall: brick, few windows */
  for(let k = 0; k < 3; k++) win(K, Sd, {x:Lr * .62 - ww / 2, y:yb + fl * k + fl * .25, w:ww, h:wh * .9, cols:2, rows:2, frame:"canal"});
  for(let k = 0; k < 3; k++) win(K, Bg, {x:Wd * .5 - ww / 2, y:yb + fl * k + fl * .25, w:ww, h:wh * .9, cols:2, rows:2, frame:"canal"});
  const brickW = (W, outer) => { const m = [], [x0, y0, x1, y1] = bbox2(outer); let row = 0; for(let y = yb + 2.6; y < y1; y += 2.6, row++){ m.push(...lines([x0, y], [x1, y], outer, W.avoid, .28)); if(row % 3 === 0) for(let x = x0 + (row % 2 ? 2.6 : 5.2); x < x1; x += 5.2) m.push(...lines([x, y], [x, y + 2.6], outer, W.avoid, .25)); } return m; };
  [Fg, Bg, Sd, Sb].forEach(W => { W.clad = outer => { const m = brickW(W, outer); for(let k = 1; k < 3; k++) m.push(...lines([0, yb + fl * k - 1], [W.len, yb + fl * k - 1], outer, W.avoid, .8)); return m; }; });
  /* scrolls (volutes) engraved on the shoulders, the year stone, the cornice line */
  const vol = (cx, cy, r, dir) => { const pts = []; for(let a = 0; a < PI * 3.2; a += .25){ const rr = r * (1 - a / (PI * 3.6)); pts.push([cx + dir * Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return {k:"line", pts, lw:.5}; };
  Fg.marks.push(vol(c + Wd / 2 - 4.5 * s - 1, sh + 2 * s, 3.5 * s, -1), vol(c - Wd / 2 + 4.5 * s + 1, sh + 2 * s, 3.5 * s, 1), {k:"text", text:K.o.text || "1688", x:c, y:yN1 + Math.min(3 * s, nw * .14), size:Math.min(4 * s, nw * .2)});
  /* hoist beam under the pediment */
  const hb = 9 * s + 4, yh = yN1 - 7;
  wallBracket(K, Fg, c - t / 2, [[0, yh - 2], [t, yh - 2], [t, yh - 5], [t + hb - 3, yh - 5], [t + hb, yh - 2], [t + hb, yh + 3], [t + hb - 2, yh + 3], [t + hb - 2, yh + 1], [t, yh + 1], [t, yh + 2.5], [0, yh + 2.5]], [yh - 2, yh + 2.5], "HB", {});
  Fg.avoid.push(box(c - 3, yh - 6, c + 3, yh + 4));
  /* stoop: two railings beside the door, steps engraved on the base */
  const st = 10 * s + 3;
  [du - dw / 2 - 4.5 - t, du + dw / 2 + 9].forEach((u, i) => {
    const f = K.perp(Fg, u), h0 = yb, rh = 9 * s + 2;
    const pts = [[t, h0], [t + 2, h0], [t + 2, h0 - t], [t + st - 1, h0 - t], [t + st - 1, h0], [t + st, h0], [t + st, h0 + 3], [t + st * .55, h0 + rh * .55], [t + 1.5, h0 + rh], [t, h0 + rh]];
    K.plate("ST" + (i + 1), tidy(pts), [], f, {mat:"wood2", marks:[{k:"line", pts:[[t + st - 1, h0 + 3.5], [t + 1.5, h0 + rh - 1]], lw:.5}]});
    K.baseSlot(K.tab3(f, [[t + 2, h0 - t], [t + st - 1, h0 - t], [t + st - 1, h0], [t + 2, h0]]));
    Fg.noTab.push([u - 5, u + t + 5]);
  });
  K.yard = [st + 6, 0, 0, 0];
  K.baseMarks = ([x0, y0, x1, y1]) => { const m = []; for(let x = x0 + 3; x < -1; x += 3) m.push({k:"line", pts:[[x, y0 + 2], [x, y1 - 2]], lw:.3}); return m; };
}};

/* --- MEDITERRANEAN: white cube, flat roof with a parapet, a loggia of three arches carrying a terrace, arched windows with
   shutters, a little chimney --- */
SPEC.mediterranean = {w:.56, h:.34, roof:"flat", make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  K.yP = yE + 7 * s + 5;                         /* parapet top */
  const F = K.wall("front"), Rt = K.wall("right"), Bk = K.wall("back"), Lt = K.wall("left");
  const yRoof = yE - t;                             /* the roof plate: y = yRoof..yE, tabs through every wall */
  const rf = frame([0, yRoof, 0], X, NZ), tabs = [];
  const inX0 = t, inX1 = Lr - t, inZ0 = -Wd / 2 + t, inZ1 = Wd / 2 - t, tw = Math.min(14, Lr * .1);
  const rx = [Lr * .3, Lr * .7], rz = [0];
  const roof = tidy([...edge([inX0, -inZ1], [inX1, -inZ1], rx.map(c => [c - inX0 - tw / 2, c - inX0 + tw / 2]), t), ...edge([inX1, -inZ1], [inX1, -inZ0], rz.map(c => [inZ1 - c - tw / 2, inZ1 - c + tw / 2]), t), ...edge([inX1, -inZ0], [inX0, -inZ0], rx.map(c => [inX1 - c - tw / 2, inX1 - c + tw / 2]), t), ...edge([inX0, -inZ0], [inX0, -inZ1], rz.map(c => [c - inZ0 - tw / 2, c - inZ0 + tw / 2]).map(([a, b]) => [(inZ1 - inZ0) - b, (inZ1 - inZ0) - a]), t)]);
  K.late.push(() => {});
  /* slots in the walls for the roof tabs */
  const roofTabs3 = [];
  rx.forEach(c => { roofTabs3.push([F, [[c - tw / 2, -inZ1], [c + tw / 2, -inZ1], [c + tw / 2, -inZ1 - t], [c - tw / 2, -inZ1 - t]]], [Bk, [[c - tw / 2, -inZ0], [c + tw / 2, -inZ0], [c + tw / 2, -inZ0 + t], [c - tw / 2, -inZ0 + t]]]); });
  roofTabs3.push([Rt, [[inX1, 0 - tw / 2], [inX1 + t, -tw / 2], [inX1 + t, tw / 2], [inX1, tw / 2]]], [Lt, [[inX0 - t, -tw / 2], [inX0, -tw / 2], [inX0, tw / 2], [inX0 - t, tw / 2]]]);
  roofTabs3.forEach(([W, q]) => K.wallSlot(W, K.tab3(rf, q)));
  K.plate("RF", roof, [], rf, {mat:"wood2", marks:[...Array.from({length:Math.floor((inX1 - inX0) / (6 * s))}, (_, i) => ({k:"line", pts:[[inX0 + (i + 1) * 6 * s, -inZ1 + 1], [inX0 + (i + 1) * 6 * s, -inZ0 - 1]], lw:.3})), ...Array.from({length:Math.floor((inZ1 - inZ0) / (6 * s))}, (_, i) => ({k:"line", pts:[[inX0 + 1, -inZ1 + (i + 1) * 6 * s], [inX1 - 1, -inZ1 + (i + 1) * 6 * s]], lw:.3}))]});
  /* loggia: arcade in front of the right part of the front wall, its terrace on top */
  const la0 = Lr * .42, la1 = Lr - 2, ld = 16 * s + 5, yT = yb + (yE - yb) * .72, wA = t + ld;
  /* terrace plate: horizontal, its back tabs through the front wall, slots for the arcade's top tabs */
  const hf = K.hor(F, yT), tt = [[la0 + (la1 - la0) * .1 - 5, la0 + (la1 - la0) * .1 + 5], [Lr - t - 18.5, Lr - t - 8.5]];
  const terr = [[la0 - 2, -t], ...tt.flatMap(([a, b]) => [[a, -t], [a, 0], [b, 0], [b, -t]]), [la1 + 2, -t], [la1 + 2, -wA - t - WOOD - 1], [la0 - 2, -wA - t - WOOD - 1]].reverse();
  const nA = 3, aw = (la1 - la0) / nA;
  const aTabs = Array.from({length:nA + 1}, (_, i) => Math.max(la0 + 7, Math.min(la1 - 7, la0 + i * aw))).map(c => [c - 3, c + 3]);
  const terrHoles = aTabs.map(([a, b]) => M.inset(rect(a, -wA - t, b - a, t), FP));
  K.plate("LT", tidy(terr), terrHoles, hf, {mat:"wood2", marks:Array.from({length:Math.floor((la1 - la0) / 4)}, (_, i) => ({k:"line", pts:[[la0 + 2 + i * 4, -t - 1], [la0 + 2 + i * 4, -wA + 1]], lw:.3}))});
  tt.forEach(([a, b]) => K.wallSlot(F, K.tab3(hf, [[a, -t], [b, -t], [b, 0], [a, 0]])));
  /* arcade: parallel to the front wall at w = wA, base tabs, top tabs through the terrace, a parapet above */
  const af = K.par(F, wA), yPar = yT + t + 6 * s + 3, holes = [];
  const arc0 = [[la0 - 1, yb], ...aTabs.slice(1, -1).flatMap(([a, b]) => [[a, yb], [a, yb - t], [b, yb], [b, yb - t]].slice(0, 0)), [la1 + 1, yb]];
  const out = [];
  out.push([la0 - 1, yb]);
  aTabs.forEach(([a, b], i) => { if(i === 0 || i === nA) return; out.push([a, yb], [a, yb - t], [b, yb - t], [b, yb]); });
  out.push([la1 + 1, yb], [la1 + 1, yT]);
  aTabs.slice().reverse().forEach(([a, b]) => out.push([b, yT], [b, yT + t], [a, yT + t], [a, yT]));
  out.length -= 0;
  const arcadeOuter = tidy([[la0 - 1, yb], ...aTabs.slice(1, -1).flatMap(([a, b]) => [[a, yb], [a, yb - t], [b, yb - t], [b, yb]]), [la1 + 1, yb], [la1 + 1, yPar], [la0 - 1, yPar]]);
  for(let i = 0; i < nA; i++){ const x0 = la0 + i * aw + (i ? 3.3 : 4.5), x1 = la0 + (i + 1) * aw - (i < nA - 1 ? 3.3 : 4.5); holes.push(shape("arch", x0, yb + WOOD + .4, x1 - x0, yT - 2 * WOOD - 1.2 - yb)); }
  /* the arcade's top tabs pass through the terrace: they are part of the arcade, so the terrace slots are holes in the terrace; the
     arcade continues above the terrace as a parapet — the terrace plate is cut round it: tabs of the TERRACE go into the arcade instead */
  const arcHoles = aTabs.map(([a, b]) => M.inset(rect(a, yT, b - a, t), FP));
  K.plate("LA", arcadeOuter, [...holes.map(h => h), ...arcHoles], af, {mat:"wood2", marks:[{k:"line", pts:[[la0, yPar - 1.6], [la1, yPar - 1.6]], lw:.5}, ...holes.map(h => ({k:"poly", pts:M.inset(h, -1.6), lw:.45}))]});
  aTabs.slice(1, -1).forEach(([a, b]) => K.baseSlot(K.tab3(af, [[a, yb - t], [b, yb - t], [b, yb], [a, yb]])));
  /* the terrace's front edge: tabs into the arcade's slots (the terrace slots above are dropped) */
  const tp = K.parts.find(p => p.name === "LT"); tp.holes = []; const front = -wA - t;
  tp.outer = tidy([[la0 - 2, -t], ...tt.flatMap(([a, b]) => [[a, -t], [a, 0], [b, 0], [b, -t]]), [la1 + 2, -t], [la1 + 2, -wA], ...aTabs.slice().reverse().flatMap(([a, b]) => [[b, -wA], [b, front], [a, front], [a, -wA]]), [la0 - 2, -wA]].reverse());
  F.noTab.push([la0 - 4, la1 + 4]);
  /* door (arched) under the loggia, windows (arched, shutters) */
  const dw = 13 * s + 2, du = (la0 + la1) / 2, dTop = yT - 8.5;
  door(K, F, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, shape:"arch", pivot:{f:K.BF, y:yb, holes:K.base.holes}, deco:"planks", hinge:"l"});
  const ww = 10 * s + 2, wh = (yE - yb) * .42, wy = yb + (yE - yb) * .3;
  win(K, F, {x:Lr * .18 - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:2, top:"arch", frame:"shutA", flower:true});
  [Lr * .25, Lr * .5, Lr * .75].forEach(c => win(K, Bk, {x:c - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:2, top:"arch", frame:"arch"}));
  [Rt, Lt].forEach(G => [Wd * .3, Wd * .7].forEach(c => win(K, G, {x:c - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:2, top:"arch", frame:"shutA"})));
  win(K, F, {x:Lr * .22 - 4, y:yT + 8, w:8, h:8, top:"round", cols:2, rows:2, frame:"arch"});
  [F, Bk, Rt, Lt].forEach(W => { W.clad = outer => { const m = [], [x0, , x1] = bbox2(outer); m.push(...lines([x0, yE + 1.2], [x1, yE + 1.2], outer, W.avoid, .5), ...lines([x0, K.yP - 1.6], [x1, K.yP - 1.6], outer, W.avoid, .5), ...lines([x0, yb + 4 * s], [x1, yb + 4 * s], outer, W.avoid, .6));
    for(let k = 0; k < 14; k++){ const x = x0 + ((k * 37.3) % (x1 - x0)), y = yb + 6 * s + ((k * 17.9) % (yE - yb - 10 * s)); m.push(...lines([x, y], [x + 2.4, y + .3], outer, W.avoid, .25)); } return m; }; });
  /* chimney with a little roof, on the flat roof: two plates cross-halved, standing in slots of the roof plate */
  const cx = Lr * .2, cz = -Wd * .18, ch = 14 * s + 6, cw = 9 * s + 3;
  const chS = [];
  [[X, 0], [NZ, 1]].forEach(([ax, k]) => {
    const f = ax === X ? frame([cx - cw / 2, 0, cz - t / 2], X, Y) : frame([cx + t / 2, 0, cz - cw / 2], Z, Y);
    const u0 = 0, u1 = cw, yr = yE;
    const pts = [[u0, yr], [u0 + 2, yr], [u0 + 2, yr - t], [u1 - 2, yr - t], [u1 - 2, yr], [u1, yr], [u1, yr + ch], [u1 + 1.5, yr + ch], [u1 + 1.5, yr + ch + 2.2], ...arc(cw / 2, yr + ch + 2.2, cw / 2 + 1.5, 0, PI, 12).slice(1, -1), [u0 - 1.5, yr + ch + 2.2], [u0 - 1.5, yr + ch], [u0, yr + ch]];
    let o2 = tidy(pts);
    const nt = k === 0 ? rect(cw / 2 - t / 2, yr + ch * .5, t, ch * .5 + cw) : rect(cw / 2 - t / 2, yr - t - 1, t, ch * .5 + t + 1);
    o2 = M.cut(o2, nt);
    K.plate("CH" + (k + 1), o2, [], f, {mat:"wood2", marks:[{k:"rect", x:1.3, y:yr + ch - 5.5, w:cw / 2 - t / 2 - 2.3, h:4, r:.8, fill:true}, {k:"rect", x:cw / 2 + t / 2 + 1, y:yr + ch - 5.5, w:cw / 2 - t / 2 - 2.3, h:4, r:.8, fill:true}, {k:"line", pts:[[0, yr + ch - 7.5], [cw, yr + ch - 7.5]], lw:.5}]});
    chS.push(K.slot(rf, K.tab3(f, [[2, yr - t], [cw - 2, yr - t], [cw - 2, yr], [2, yr]])));
  });
  K.parts.find(p => p.name === "RF").holes.push(tidy(M.union(chS[0], chS[1])));   /* one cross-shaped slot for both tabs */
  K.yard = [0, 0, 0, 0];
  K.baseMarks = ([x0, y0, x1, y1]) => { const m = []; for(let x = la0; x < la1; x += 5) for(let z = Wd / 2 + 1; z < Wd / 2 + wA + 3; z += 5) m.push({k:"rect", x:x + .4, y:-z - 4.6, w:4.2, h:4.2, r:.3, lw:.25}); return m; };
}};

/* --- JAPANESE: a low house under a big roof with deep eaves, a ridge board with upturned ends, a skirt roof over the veranda
   (engawa) on posts, shoji windows --- */
SPEC.japanese = {w:.56, h:.3, hMin:33 /* the door stands on the veranda: a lower wall leaves no opening behind it */, pitch:[36], ridge:true, dims(K){
  const {s, t} = K; K.oe = 15 * s + 3; K.og = Math.max(10, 11 * s); K.ridgeTab = 5; K.ridgeH = 5 + WOOD + 4 * s + 2; K.ridgeOut = 2;
}, make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  const F = K.wall("front"), Rt = K.wall("right"), Bk = K.wall("back"), Lt = K.wall("left");
  K.roofMarks = P => { const m = []; for(let u = P.u0 + 2.6 * s; u < P.u1 - 1; u += 2.6 * s) m.push({k:"line", pts:[[u, 1.2], [u, P.len - .8]], lw:.35}); for(let u = P.u0 + 2.6 * s; u < P.u1 - 1; u += 5.2 * s) m.push({k:"circle", x:u, y:2.4, r:1, lw:.3}); return m; };
  /* the veranda deck: horizontal, tabs into the front wall, legs below in the base */
  const yD = yb + 6 * s + 2, dd = 12 * s + 4, d0 = 5, d1 = Lr - 5;
  const du = Lr * .5, dw = 16 * s + 2, ua = du - dw / 2 - 1;
  const hf = K.hor(F, yD - t), tt = [[d0 + (d1 - d0) * .12 - 6, d0 + (d1 - d0) * .12 + 6], [ua - 8, ua + 8], [d0 + (d1 - d0) * .88 - 6, d0 + (d1 - d0) * .88 + 6]];
  const deckHoles = [];
  const deck = [[d0, -t], ...tt.flatMap(([a, b]) => [[a, -t], [a, 1.2], [b, 1.2], [b, -t]]), [d1, -t], [d1, -t - dd], [d0, -t - dd]].reverse();
  tt.forEach(([a, b]) => K.wallSlot(F, K.tab3(hf, [[a, -t], [b, -t], [b, 0], [a, 0]])));
  const deckPart = K.plate("ED", tidy(deck), deckHoles, hf, {mat:"wood2", marks:Array.from({length:Math.floor(dd / 3)}, (_, i) => ({k:"line", pts:[[d0 + 1, -t - 1.5 - i * 3], [d1 - 1, -t - 1.5 - i * 3]], lw:.3}))});
  /* legs: perpendicular plates under the deck, tab in the base */
  [d0 + 8, (d0 + d1) / 2 + 14, d1 - 8 - t].forEach((u, i) => { const f = K.perp(F, u), y1 = yD - t;
    const pts = [[t + 1, yb], [t + dd - 9, yb], [t + dd - 9, yb - t], [t + dd - 2, yb - t], [t + dd - 2, yb], [t + dd - .5, yb], [t + dd - .5, y1], [t + 1, y1]];
    K.plate("EL" + (i + 1), tidy(pts), [], f, {mat:"wood2"}); K.baseSlot(K.tab3(f, [[t + dd - 9, yb - t], [t + dd - 2, yb - t], [t + dd - 2, yb], [t + dd - 9, yb]])); });
  /* the door stands on the deck */
  const yC = yE - 3 * s - 2, dTop = Math.min(doorCeil(K, yC, 24) - 5, yE - 10 * s);
  door(K, F, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, pivot:{f:hf, y:yD, holes:deckPart.holes}, deco:"shoji", hinge:"l"});
  F.noTab.push([d0, d1]);
  /* skirt roof (hisashi) over the veranda: brackets at the ends */
  /* it runs parallel to the main roof just under its eave (a flatter one would go up into it) */
  canopy(K, F, {u0:d0 + 2, u1:d1 - 2 - t, y:yC, depth:dd + 2, pitch:K.S.pitch[0], name:"H", marks:(() => [])()});
  const sw = 13 * s + 2, sh = Math.max(8, dTop - yD - 6 * s);
  [Lr * .2, Lr * .8].forEach(c => win(K, F, {x:c - sw / 2, y:yD + 5 * s, w:sw, h:sh, cols:3, rows:2, frame:"shoji"}));
  [Lr * .25, Lr * .5, Lr * .75].forEach(c => win(K, Bk, {x:c - sw / 2, y:yb + (yE - yb) * .3, w:sw, h:(yE - yb) * .45, cols:3, rows:2, frame:"shoji"}));
  [Rt, Lt].forEach(G => { win(K, G, {x:Wd / 2 - sw / 2, y:yb + (yE - yb) * .3, w:sw, h:(yE - yb) * .45, cols:3, rows:2, frame:"shoji"});
    win(K, G, {x:Wd / 2 - 5 * s - 1, y:yE + (K.yR - yE) * .2, w:10 * s + 2, h:(K.yR - yE) * .3, cols:3, rows:1, frame:"shoji"}); });
  [F, Bk, Rt, Lt].forEach(W => { W.clad = outer => { const m = [], [x0, , x1, y1] = bbox2(outer), n = Math.max(3, Math.round(W.len / (18 * s + 4)));
    for(let i = 1; i < n; i++){ const x = i * W.len / n; m.push(...lines([x - 1, yb], [x - 1, yE], outer, W.avoid, .5), ...lines([x + 1, yb], [x + 1, yE], outer, W.avoid, .5)); }
    m.push(...lines([x0, yb + (yE - yb) * .78], [x1, yb + (yE - yb) * .78], outer, W.avoid, .5), ...lines([x0, yb + 3], [x1, yb + 3], outer, W.avoid, .5));
    if(W.gable){ for(let x = x0 + 3 * s; x < x1; x += 3 * s) m.push(...lines([x, yE + 1], [x, y1], outer, W.avoid, .3)); m.push(...lines([x0, yE + .5], [x1, yE + .5], outer, W.avoid, .6)); }
    return m; }; });
  /* the ridge board with upturned ends */
  K.late.unshift(() => {});
  K.ridge = true;
  K.after = () => {};
  ridgeBoard(K, (x, dir, y0, H) => { const up = 5 * s + 3; return dir > 0 ? [[x, y0], [x + 2, y0 + H * .6], [x + 3 + up * .3, y0 + H + up], [x + 1, y0 + H + up + 1.5], [x - 4 * s, y0 + H]] : [[x + 4 * s, y0 + H], [x - 1, y0 + H + up + 1.5], [x - 3 - up * .3, y0 + H + up], [x - 2, y0 + H * .6], [x, y0]]; },
    [{k:"line", pts:[[-K.og, K.yR + K.ridgeH - 2], [Lr + K.og, K.yR + K.ridgeH - 2]], lw:.45}]);
  K.yard = [0, 0, 6 * s, 0];
  K.baseMarks = ([x0, y0, x1, y1]) => { const m = []; for(let k = 0; k < 7; k++){ const x = x0 + 6 + k * 9 * s, z = -(Wd / 2 + dd + 9 + (k % 2) * 3); if(x > x1 - 6) break; m.push({k:"circle", x, y:z, r:2.4 * s + .5, lw:.4}); } return m; };
}};

/* --- AMERICAN BARN: gable to the yard, a gambrel roof (steep below, flat above), big double doors with white X braces, a hayloft
   door and a hoist beam, vertical boards --- */
SPEC.barn = {w:.66, h:.3, pitch:[64, 26], breaks:[.36], gf:true, dims(K){
  const {s, t} = K; K.oe = 4 * s + 1; K.og = Math.max(6, 6 * s);
}, make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  const Fg = K.wall("left"), Bg = K.wall("right"), Sd = K.wall("front"), Sb = K.wall("back");
  K.roofMarks = P => { const m = []; for(let u = P.u0 + 4 * s; u < P.u1 - 1; u += 4 * s) m.push({k:"line", pts:[[u, .8], [u, P.len - .8]], lw:.45}); return m; };
  const dw = Wd * .44, du = Wd / 2, dTop = Math.min(yE + (K.prof[1][1] - yE) * .25, yE + 2);
  door(K, Fg, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, pivot:{f:K.BF, y:yb, holes:K.base.holes}, deco:"barn", double:true});
  /* hayloft door (engraved) and window above it, hoist beam at the peak */
  const hw = Wd * .22, hy = K.doorTop + 5, hh = Math.min(K.prof[2][1] - hy - 16 * s, 18 * s + 2);
  Fg.marks.push({k:"rect", x:du - hw / 2, y:hy, w:hw, h:hh, r:.5, lw:.8}, ...lines([du - hw / 2, hy], [du + hw / 2, hy + hh], null, null, .7), ...lines([du - hw / 2, hy + hh], [du + hw / 2, hy], null, null, .7), {k:"line", pts:[[du, hy], [du, hy + hh]], lw:.6});
  Fg.avoid.push(box(du - hw / 2 - 1, hy - 1, du + hw / 2 + 1, hy + hh + 1));
  const yh = K.prof[2][1] - 5 * s - 7, hb = 10 * s + 4;
  wallBracket(K, Fg, du - t / 2, [[0, yh - 2], [t, yh - 2], [t, yh - 4.5], [t + hb - 3, yh - 4.5], [t + hb, yh - 1.5], [t + hb, yh + 3], [t, yh + 3], [t, yh + 2.5], [0, yh + 2.5]], [yh - 2, yh + 2.5], "HB", {});
  Fg.avoid.push(box(du - 3, yh - 5, du + 3, yh + 4));
  const ww = 9 * s + 2, wh = 10 * s + 2;
  [Wd * .14, Wd * .86].forEach(c => win(K, Fg, {x:c - ww / 2, y:yb + (yE - yb) * .45, w:ww, h:Math.min(wh, yE - yb - (yE - yb) * .45 - 2), cols:2, rows:2, frame:"white"}));
  [Lr * .2, Lr * .4, Lr * .6, Lr * .8].forEach(c => win(K, Sd, {x:c - ww / 2, y:yb + (yE - yb) * .4, w:ww, h:Math.min(wh, (yE - yb) * .4), cols:2, rows:2, frame:"white"}));
  [Lr * .3, Lr * .7].forEach(c => win(K, Sb, {x:c - ww / 2, y:yb + (yE - yb) * .4, w:ww, h:Math.min(wh, (yE - yb) * .4), cols:2, rows:2, frame:"white"}));
  win(K, Bg, {x:Wd / 2 - ww / 2, y:yE + 4, w:ww, h:wh, cols:2, rows:2, frame:"white"});
  [Fg, Bg, Sd, Sb].forEach(W => { W.clad = outer => { const m = cladV(3.2 * s + .4, .35)(W, outer), [x0, , x1] = bbox2(outer); m.push(...lines([x0, yE - .5], [x1, yE - .5], outer, W.avoid, .7));
    if(!W.gable) for(let i = 1; i < 4; i++){ const x = i * W.len / 4; m.push({k:"rect", x:x - 1.4, y:yb + 1, w:2.8, h:yE - yb - 2, r:.4, lw:.4}); } return m; }; });
  /* a cupola on the ridge: two cross-halved plates on the top panels */
  K.yard = [16 * s, 0, 0, 0];
  K.baseMarks = ([x0, y0, x1, y1]) => [{k:"line", pts:[[x0 + 2, -Wd * .22], [-2, -Wd * .22]], lw:.4}, {k:"line", pts:[[x0 + 2, Wd * .22], [-2, Wd * .22]], lw:.4}];
}};

/* --- MODERN: two storeys in a white cube, a flat roof slab that runs on over a carport on a slim wall, big windows, timber slats --- */
SPEC.modern = {w:.55, h:.44, roof:"slab", make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  const F = K.wall("front"), Rt = K.wall("right"), Bk = K.wall("back"), Lt = K.wall("left");
  /* the slab on the walls: top tabs of every wall through its slots */
  const ov = 5 * s + 2, cp = Lr * .34, sf = frame([0, yE, 0], X, NZ);
  const sx0 = -ov, sx1 = Lr + cp, sz0 = -Wd / 2 - ov, sz1 = Wd / 2 + ov;
  const slabHoles = [];
  for(const id in K.walls){ const W = K.walls[id], len = W.len, tw = Math.min(14, len * .12); W.topTabs = (len > 95 ? [.2, .5, .8] : [.3, .7]).map(f => [len * f - tw / 2, len * f + tw / 2]);
    W.topTabs.forEach(([a, b]) => slabHoles.push(K.slot(sf, K.tab3(W.f, [[a, yE], [b, yE], [b, yE + t], [a, yE + t]])))); }
  /* the carport wall at the far end, tabs into the base and the slab */
  const cw = frame([Lr + cp - ov - t - 2, 0, 0], NZ, Y);     /* YZ plane at x = …, local u = −z */
  const cz0 = -Wd / 2 + 4, cz1 = Wd / 2 - 4, cwX = Lr + cp - ov - 2 - t;
  const cwF = frame([cwX + t, 0, Wd / 2], NZ, Y);             /* u = Wd/2 − z, normal +x */
  const cu0 = 4, cu1 = Wd - 4, tw = 10;
  const cwO = tidy([...edge([cu0, yb], [cu1, yb], [[(cu1 - cu0) * .2 - tw / 2, (cu1 - cu0) * .2 + tw / 2], [(cu1 - cu0) * .8 - tw / 2, (cu1 - cu0) * .8 + tw / 2]], t), ...edge([cu1, yb], [cu1, yE], [], 0).slice(1), ...edge([cu1, yE], [cu0, yE], [[(cu1 - cu0) * .2 - tw / 2, (cu1 - cu0) * .2 + tw / 2], [(cu1 - cu0) * .8 - tw / 2, (cu1 - cu0) * .8 + tw / 2]], t), [cu0, yE]]);
  const cwHoles = [rect(cu0 + (cu1 - cu0) * .35, yb + (yE - yb) * .25, (cu1 - cu0) * .3, (yE - yb) * .5)];
  K.plate("CW", cwO, cwHoles, cwF, {mat:"wood2", marks:Array.from({length:Math.floor((cu1 - cu0) / 2.6)}, (_, i) => ({k:"line", pts:[[cu0 + 1.3 + i * 2.6, yb + 1], [cu0 + 1.3 + i * 2.6, yE - 1]], lw:.3}))});
  [[cu0 + (cu1 - cu0) * .2 - tw / 2, cu0 + (cu1 - cu0) * .2 + tw / 2], [cu0 + (cu1 - cu0) * .8 - tw / 2, cu0 + (cu1 - cu0) * .8 + tw / 2]].forEach(([a, b]) => {
    K.baseSlot(K.tab3(cwF, [[a, yb - t], [b, yb - t], [b, yb], [a, yb]])); slabHoles.push(K.slot(sf, K.tab3(cwF, [[a, yE], [b, yE], [b, yE + t], [a, yE + t]]))); });
  K.plate("SL", rect(sx0, -sz1, sx1 - sx0, sz1 - sz0), slabHoles, sf, {mat:"wood2", marks:[{k:"rect", x:sx0 + 1.5, y:-sz1 + 1.5, w:sx1 - sx0 - 3, h:sz1 - sz0 - 3, r:1, lw:.45}]});
  /* windows: a wide glass wall below, a ribbon window above, a tall stair window on the gable */
  const yMid = yb + (yE - yb) * .5;
  const du = Lr * .78, dw = 11 * s + 2, dTop = yMid - 6;
  door(K, F, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, pivot:{f:K.BF, y:yb, holes:K.base.holes}, deco:"modern", hinge:"r", glass:false});
  const gx0 = t + WOOD + 3, gx1 = du - dw / 2 - 3.5 - 8.5 - 6, gy = yb + WOOD + 3;
  win(K, F, {x:gx0, y:gy, w:gx1 - gx0, h:yMid - 4.5 - gy, cols:3, rows:1, frame:"modern"});
  win(K, F, {x:Lr * .3, y:yMid + 4.5, w:Lr * .6, h:(yE - yMid) * .42, cols:3, rows:1, frame:"modern"});
  win(K, Rt, {x:Wd * .5 - 6 * s, y:yb + (yE - yb) * .2, w:12 * s, h:(yE - yb) * .6, cols:1, rows:3, frame:"modern"});
  [Lt].forEach(G => win(K, G, {x:Wd * .25, y:yMid + 4.5, w:Wd * .5, h:(yE - yMid) * .42, cols:2, rows:1, frame:"modern"}));
  win(K, Bk, {x:Lr * .15, y:yMid + 4.5, w:Lr * .4, h:(yE - yMid) * .42, cols:2, rows:1, frame:"modern"});
  win(K, Bk, {x:Lr * .6, y:yb + WOOD + 6, w:Lr * .25, h:yMid - yb - 14, cols:2, rows:1, frame:"modern"});
  [F, Bk, Rt, Lt].forEach(W => { W.clad = outer => { const m = [], [x0, , x1] = bbox2(outer);
    m.push(...lines([x0, yMid], [x1, yMid], outer, W.avoid, .5));
    if(W.id === "front"){ for(let x = Lr * .62; x < Lr - 1; x += 2.4) m.push(...lines([x, yb + 1], [x, yMid - 1], outer, W.avoid, .3)); }
    if(W.id === "left" || W.id === "back") for(let x = x0 + 2.4; x < x1; x += 2.4) m.push(...lines([x, yb + 1], [x, yMid - 1], outer, W.avoid, .3));
    return m; }; });
  K.yard = [0, cp, 4 * s, 0];
  K.baseMarks = ([x0, y0, x1, y1]) => { const m = [{k:"rect", x:Lr + 4, y:-Wd / 2 + 3, w:cp - 10, h:Wd - 6, r:1, lw:.4}]; for(let x = Lr + 8; x < Lr + cp - 8; x += 6) m.push({k:"line", pts:[[x, -Wd / 2 + 4], [x, Wd / 2 - 4]], lw:.25}); return m; };
}};

/* --- RUSSIAN IZBA: a log house with its gable to the street, log ends crossing at the corners, three windows with carved frames
   (nalichniki), a carved barge board with a «towel», a ridge log with a horse head, a porch with a canopy --- */
SPEC.izba = {w:.56, h:.33, pitch:[40], gf:true, corner:"log", ridge:true, dims(K){
  /* the barge boards stand outside the log ends (logE + their scallop), and keep 4 mm of the roof panel beyond their tabs */
  const {s, t} = K; K.logE = Math.max(6, 6 * s); K.logH = 4.2 * s + .6; K.oe = 7 * s + 1; K.og = Math.max(13, 12 * s + 2, K.logE + 2.1 + t + WOOD + .8);
}, make(K){
  const {s, t, Lr, Wd, yb, yE} = K;
  K.ridgeTab = 5; K.ridgeH = 5 + WOOD + 3 * s + 1; K.ridgeOut = 0;
  const Fg = K.wall("left"), Bg = K.wall("right"), Sd = K.wall("front"), Sb = K.wall("back");
  K.roofMarks = P => { const m = []; for(let u = P.u0 + 3.2 * s; u < P.u1 - 1; u += 3.2 * s) m.push({k:"line", pts:[[u, .8], [u, P.len - .8]], lw:.35}); return m; };
  /* three windows to the street */
  const ww = Wd * .15, wh = (yE - yb) * .42, wy = yb + (yE - yb) * .3;
  [Wd * .2, Wd * .5, Wd * .8].forEach(c => win(K, Fg, {x:c - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:2, frame:"nal"}));
  const sv = 8 * s + 2; win(K, Fg, {x:Wd / 2 - sv / 2, y:yE + (K.yR - yE) * .14, w:sv, h:sv * 1.25, top:"arch", frame:"nal", cols:1, rows:1});
  win(K, Bg, {x:Wd / 2 - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:2, frame:"nal"});
  /* the side door (porch) */
  const du = Lr * .72, dw = 13 * s + 2, yC = yE - 4 * s - 2;
  const dTop = Math.min(doorCeil(K, yC, 30) - 4.5, yE - 8 * s);
  door(K, Sd, {u0:du - dw / 2, u1:du + dw / 2, top:dTop, pivot:{f:K.BF, y:yb, holes:K.base.holes}, deco:"planks", hinge:"r"});
  canopy(K, Sd, {u0:du - dw / 2 - 4 - 3.5 * s, u1:Math.min(du + dw / 2 + 3.5 + 8.5 + 3, Lr - 2 * t - 2.6), y:yC, depth:15 * s + 4, pitch:30, name:"P", posts:true, uMax:Lr - t - .8});
  [Lr * .2, Lr * .42].forEach(c => win(K, Sd, {x:c - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:2, frame:"nal"}));
  [Lr * .3, Lr * .7].forEach(c => win(K, Sb, {x:c - ww / 2, y:wy, w:ww, h:wh, cols:2, rows:2, frame:"nal"}));
  /* logs */
  [Fg, Bg, Sd, Sb].forEach(W => { W.clad = outer => { const m = [], [x0, , x1, y1] = bbox2(outer), lh = (yE - yb) / Math.max(1, Math.round((yE - yb) / K.logH));
    for(let y = yb + lh; y < yE - .5; y += lh) m.push(...lines([x0, y], [x1, y], outer, W.avoid, .5));
    for(let y = yb + lh * .5; y < yE; y += lh) [x0 + K.logE * .5, x1 - K.logE * .5].forEach(x => m.push({k:"circle", x, y, r:Math.min(lh * .32, 2), lw:.3}));
    if(W.gable) for(let y = yE + 3.2 * s; y < y1; y += 3.2 * s) m.push(...lines([x0, y], [x1, y], outer, W.avoid, .3));
    return m; }; });
  /* the carved barge board with the towel, at the street end; a plain one behind */
  const db = 5 * s + 2, xb = Math.min(-K.og + WOOD + .8, -K.logE - 2.1 - t), xb2 = Math.max(Lr + K.og - WOOD - .8 - t, Lr + K.logE + 2.1);
  const tw = 7 * s + 2, th = 16 * s + 4, yTop = K.yR, pend = tidy([[-tw / 2, Math.min(yTop - 2, K.under(tw / 2) - .4)], [tw / 2, Math.min(yTop - 2, K.under(tw / 2) - .4)], [tw / 2, yTop - th + tw * .5], [tw * .2, yTop - th], [0, yTop - th + 2.5], [-tw * .2, yTop - th], [-tw / 2, yTop - th + tw * .5]]);
  const pendHoles = [];
  bargeBoard(K, xb, db, {name:"BB1", lower:(z, y) => y - db + 1.3 * Math.abs(Math.sin(z * PI / (3.2 * s + .8))), pend, holes:pendHoles,
    marks:[{k:"poly", pts:[[-tw / 2 + 1.2, yTop - 4], [tw / 2 - 1.2, yTop - 4], [tw / 2 - 1.2, yTop - th + tw * .5 + 1], [0, yTop - th + 3.6], [-tw / 2 + 1.2, yTop - th + tw * .5 + 1]], lw:.4}]});
  bargeBoard(K, xb2, db, {name:"BB2", lower:(z, y) => y - db + 1.3 * Math.abs(Math.sin(z * PI / (3.2 * s + .8)))});
  /* the ridge log with the horse head at the street end (x < 0) */
  ridgeBoard(K, (x, dir, y0, H) => { const k = 6 * s + 3;
    return dir > 0 ? [[x, y0], [x + 2, y0 + H * .5], [x, y0 + H]] :
      [[x + 1, y0 + H], [x - k * .2, y0 + H + k * .9], [x - k * .45, y0 + H + k * 1.05], [x - k * .9, y0 + H + k * .75], [x - k * 1.05, y0 + H + k * .45], [x - k * .75, y0 + H + k * .4], [x - k * .45, y0 + H + k * .3], [x - k * .35, y0 + H * .4], [x, y0]]; },
    [{k:"line", pts:[[-K.og, K.yR + K.ridgeH - 1.8], [Lr + K.og, K.yR + K.ridgeH - 1.8]], lw:.4}, {k:"circle", x:-K.og - (6 * s + 3) * .62, y:K.yR + K.ridgeH + (6 * s + 3) * .78, r:.8, fill:true}]);
  K.yard = [8 * s, 0, 0, 0];
}};

const STYLES = ["scandi", "finnish", "chalet", "tudor", "canal", "mediterranean", "japanese", "barn", "modern", "izba"];
window.STK = Object.assign(window.STK || {}, {house});
STM.KINDS.house = {style:STYLES, L:[90, 220, 120, 10]};
})();
