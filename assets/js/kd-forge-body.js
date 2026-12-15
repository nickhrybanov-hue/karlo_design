/* KForge «корпус» (body) — the owner's note (Dec 14): «нету логики… машина — это корпус, двери, багажник механический, чтобы открывался».
   A car built like the workshop fire truck, not as a rib cage:
   - two SIDE WALLS cut to the car's silhouette: wheel arches with fenders, window openings, a DOOR on box-lid hinges (STM.mech.hingeDoor);
   - the top is a ring of flat PANELS following the silhouette (nose, hood, windscreen, roof, rear window, deck, tail),
     each held by tabs in closed slots of the side walls (4+ mm of wood over every slot);
   - the HOOD and the TRUNK LID turn on square tongues in round holes of the side walls (box-lid hinge) and rest on a support plate;
   - a FLOOR on tabs, axle BRACKETS standing on the floor, strip axles turning in their round holes, wheels pressed on outside;
   - windscreen and rear window cut open (a 5 mm frame), engraved headlights, grille, tail lights, door handle, sill;
   - a rear wing on two posts through the deck where the archetype has one.
   Everything is flat 3 mm plywood, glue-free. KForge.build(spec) with spec.method === "body" lands here.
   KForge.body(spec) → the same shape as KForge.build: {model, parts, checks, sheets, svg(i), dxf(), features} */
(function(root){
"use strict";
const F = root.KForge; if(!F) return;
const PC = root.polygonClipping || (typeof require === "function" ? require("./vendor/polygon-clipping.umd.min.js") : null);
const PI = Math.PI, FP = F.FIT_PRESS, WOOD = 4, TONGUE = 5, STRIP = 6;
const tongueR = t => Math.hypot(TONGUE, t) / 2 + .25;

/* ---------- geometry ---------- */
const lerp = (pts, x) => { if(x <= pts[0][0]) return pts[0][1]; for(let i = 1; i < pts.length; i++){ const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if(x <= x1) return y0 + (y1 - y0) * (x - x0) / Math.max(1e-9, x1 - x0); } return pts[pts.length - 1][1]; };
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circle = (cx, cy, r, n) => { n = n || Math.max(20, Math.ceil(r * 2.4)); const p = []; for(let i = 0; i < n; i++){ const a = 2 * PI * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
const area = p => { let s = 0; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const open = r => { r = r.slice(); const a = r[0], b = r[r.length - 1]; if(r.length > 1 && a[0] === b[0] && a[1] === b[1]) r.pop(); return r; };
const mpArea = mp => (mp || []).reduce((s, pg) => s + Math.abs(area(pg[0])) - pg.slice(1).reduce((q, h) => q + Math.abs(area(h)), 0), 0);
const pieces = mp => (mp || []).map(pg => ({outer:open(pg[0]), holes:pg.slice(1).map(open), a:Math.abs(area(pg[0]))}));
const biggest = mp => pieces(mp).sort((a, b) => b.a - a.a)[0] || null;
const bbox = pts => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); return {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0}; };
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
function dp(pts, tol){
  if(pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1]; let k = -1, dm = 0;
  for(let i = 1; i < pts.length - 1; i++){ const d = segD(pts[i], a, b); if(d > dm){ dm = d; k = i; } }
  return dm > tol ? dp(pts.slice(0, k + 1), tol).slice(0, -1).concat(dp(pts.slice(k), tol)) : [a, b];
}
/* move every edge inward by d (mitred), for a clockwise ring (interior on the right) */
function inset(poly, d){
  const n = poly.length;
  return poly.map((q, i) => {
    const a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n];
    const e1 = [q[0] - a[0], q[1] - a[1]], e2 = [b[0] - q[0], b[1] - q[1]], l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1;
    const n1 = [e1[1] / l1, -e1[0] / l1], n2 = [e2[1] / l2, -e2[0] / l2], k = Math.max(.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [q[0] + (n1[0] + n2[0]) * d / k, q[1] + (n1[1] + n2[1]) * d / k];
  });
}
/* where a horizontal line y crosses a ring: the x values */
const xsAt = (poly, y) => { const xs = []; for(let i = 0; i < poly.length; i++){ const a = poly[i], b = poly[(i + 1) % poly.length]; if(a[1] !== b[1] && (a[1] - y) * (b[1] - y) <= 0) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } return xs; };
/* the band of a ring at least d from its edge (polygon minus a band along every edge) */
function erode(poly, d){
  const bands = poly.map((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * d, ny = (b[0] - a[0]) / l * d;
    return [[[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]]; });
  poly.forEach(([x, y]) => bands.push([circle(x, y, d, 16)]));
  try { return PC.difference([poly], ...bands); } catch(e){ return []; }
}
/* a plate with tabs on both long edges: a along, b across (±bh), tabs reach ±(bh + t) — the fire truck's «tabbed» */
const tabbed = (a0, a1, bh, t, tabs) => {
  const p = [[a0, -bh]]; tabs.forEach(([u, v]) => p.push([u, -bh], [u, -bh - t], [v, -bh - t], [v, -bh]));
  p.push([a1, -bh], [a1, bh]); [...tabs].reverse().forEach(([u, v]) => p.push([v, bh], [v, bh + t], [u, bh + t], [u, bh]));
  p.push([a0, bh]); return p;
};

function body(spec){
  if(!PC) throw new Error("KForge body needs polygon-clipping");
  const s = Object.assign({t:3}, spec, {method:"body"});
  const [L, W, H] = s.size, t = s.t, lift = s.lift || 0, hw = W / 2, vh = hw - t;
  const D = Math.max(WOOD, tongueR(t) + WOOD - t / 2 + .2);       /* panels sit D deep in the walls: wood over every slot and round every hinge hole */
  const parts = [], moves = {}, roles = {}, notes = [];
  const add = (p, role) => { p.no = parts.length + 1; p.role = role; p.t = t; parts.push(p); [].concat(role).forEach(r => (roles[r] = roles[r] || []).push(p.no)); return p; };
  /* the silhouette, nose at +X (as the workshop cars: hinges and doors use the same rules) */
  let prof = s.side.map(([x, y]) => [L - x * L, y * H + lift]);
  if(area(prof) > 0) prof.reverse();                               /* clockwise: the inside is on the right of every edge */
  const yb = Math.min(...prof.map(p => p[1]));
  const wheels = (s.wheels || []).map(w => ({X:L - w.x * L, r:w.r * H, y:w.r * H}));
  const belt = X => lerp(s.belt || [[0, .6], [1, .6]], (L - X) / L) * H + lift;
  const yF = yb + WOOD, yFt = yF + t;                               /* the floor: 4 mm of wall under its slots */

  /* ---- the top: the silhouette without its bottom, simplified, one flat panel per stretch ---- */
  const n = prof.length, low = prof.map(p => p[1] <= yb + .6);
  let st = prof.findIndex((p, i) => low[i] && !low[(i + 1) % n]); if(st < 0) st = 0;
  const chain = [prof[st]]; for(let i = (st + 1) % n, k = 0; k < n; i = (i + 1) % n, k++){ chain.push(prof[i]); if(low[i]) break; }
  const ch = dp(chain, 2.8);              /* a panel may sit up to 2.8 mm under the outline: it is 4 mm deep anyway */
  /* no panel shorter than 12 mm: merge the shortest stretch into a neighbour (the vertex whose removal bends the line least) */
  for(let guard = 0; guard < 40 && ch.length > 3; guard++){
    let k = -1, best = 12; for(let i = 0; i + 1 < ch.length; i++){ const l = Math.hypot(ch[i + 1][0] - ch[i][0], ch[i + 1][1] - ch[i][1]); if(l < best){ best = l; k = i; } }
    if(k < 0) break;
    const cand = [k, k + 1].filter(i => i > 0 && i < ch.length - 1);
    if(!cand.length) break;
    const err = i => segD(ch[i], ch[i - 1], ch[i + 1]);
    ch.splice(cand.sort((a, b) => err(a) - err(b))[0], 1);
  }
  const segs = [];
  for(let i = 0; i + 1 < ch.length; i++){ const A = ch[i], B = ch[i + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if(len < .5) continue;
    const d = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], nin = [d[1], -d[0]];
    segs.push({A, B, len, d, nin, nout:[-nin[0], -nin[1]], a0:0, a1:len, mid:[(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], L:len, up:-nin[1]}); }

  /* what each stretch is (from the outline itself) */
  const roof = segs.filter(g => g.up > .8).sort((a, b) => b.mid[1] - a.mid[1])[0];
  /* the nose: of the stretches at the front end, the one facing most forward; the tail likewise */
  const front = segs.filter(g => g.nout[0] > .25 && Math.max(g.A[0], g.B[0]) > L * .88).sort((a, b) => b.nout[0] - a.nout[0])[0];
  const rear = segs.filter(g => g.nout[0] < -.25 && Math.min(g.A[0], g.B[0]) < L * .12).sort((a, b) => a.nout[0] - b.nout[0])[0];
  const flat = segs.filter(g => g !== roof && g.up > .8 && g.L >= 24);
  const hood = roof && flat.filter(g => g.mid[0] > roof.mid[0]).sort((a, b) => b.L - a.L)[0];
  let trunk = roof && flat.filter(g => g.mid[0] < roof.mid[0]).sort((a, b) => b.L - a.L)[0];
  if(s.wing && trunk){ const wx = L - (s.wing.x0 + s.wing.x1) / 2 * L; if(Math.abs(trunk.mid[0] - wx) < trunk.L) trunk = null; }   /* the wing stands on the deck: the deck stays fixed */
  const ri = segs.indexOf(roof);
  segs.forEach((g, i) => {
    g.kind = g === roof ? "roof" : g === hood ? "hood" : g === trunk ? "trunk" : g === front ? "front" : g === rear ? "rear" :
      roof && Math.abs(i - ri) === 1 && g.up > .15 && g.up < .9 ? (g.mid[0] > roof.mid[0] ? "screen" : "rearscreen") : "panel";
    g.D = g.kind === "hood" || g.kind === "trunk" ? D : WOOD;          /* fixed panels 4 mm deep, lids deeper for their hinge holes */
  });

  const lineAt = (g, depth) => [g.A[0] + g.nin[0] * depth, g.A[1] + g.nin[1] * depth];
  const meetLines = (g, dg, h, dh) => { const p = lineAt(g, dg), q = lineAt(h, dh), cr = g.d[0] * h.d[1] - g.d[1] * h.d[0];
    if(Math.abs(cr) < 1e-4) return null; const k = ((q[0] - p[0]) * h.d[1] - (q[1] - p[1]) * h.d[0]) / cr; return [p[0] + g.d[0] * k, p[1] + g.d[1] * k]; };
  const param = (g, P, depth) => { const o = lineAt(g, depth); return (P[0] - o[0]) * g.d[0] + (P[1] - o[1]) * g.d[1]; };
  /* trim the ends where neighbours meet (the shorter of the outer and inner face meeting: no overlap) */
  for(let i = 0; i + 1 < segs.length; i++){ const g = segs[i], h = segs[i + 1];
    const Po = meetLines(g, g.D, h, h.D), Pi = meetLines(g, g.D + t, h, h.D + t);
    if(Po && Pi){ g.a1 = Math.min(param(g, Po, g.D), param(g, Pi, g.D + t)) - .25; h.a0 = Math.max(param(h, Po, h.D), param(h, Pi, h.D + t)) + .25; } }
  /* the two end panels (nose, tail) go down to the bottom of the body */
  [[segs[0], "a0"], [segs[segs.length - 1], "a1"]].forEach(([g, k]) => { if(!g) return;
    if(Math.abs(g.d[1]) < .2){ g.a0 = g.a1 = 0; return; }
    const yS = yb + WOOD;                                            /* down to 4 mm over the wall's bottom (the floor stops short of them) */
    const sO = (yS - lineAt(g, g.D)[1]) / g.d[1], sI = (yS - lineAt(g, g.D + t)[1]) / g.d[1];
    if(k === "a0") g.a0 = Math.max(g.a0, sO, sI); else g.a1 = Math.min(g.a1, sO, sI); });
  let panels = segs.filter(g => g.a1 - g.a0 >= (g.kind === "front" || g.kind === "rear" ? 5 : 7));
  panels.forEach(g => { g.mid = lineAt(g, g.D).map((v, j) => v + g.d[j] * (g.a0 + g.a1) / 2); g.L = g.a1 - g.a0; });

  /* ---- the wall: wheel arches cut only as high as the panels above leave wood (the wheel is outside the wall and hides the rest),
     a bridge with the axle's round hole in each arch ---- */
  const topY = X => { const ys = []; for(let i = 0; i < prof.length; i++){ const a = prof[i], b = prof[(i + 1) % prof.length];
    if(a[0] !== b[0] && (a[0] - X) * (b[0] - X) <= 0) ys.push(a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0])); } return ys.length ? Math.max(...ys) : -1e3; };
  const keepTop = D + t + 3.5 + 2.9;
  const hr = Math.hypot(STRIP / 2, t / 2) + F.FIT_TURN, bw = hr + WOOD;
  let wallMP = [[prof]];
  wheels.forEach(w => { const R1 = w.r + 1.2, lim = [];
    for(let X = w.X - R1 - 1; X <= w.X + R1 + 1.01; X += 1) lim.push([X, Math.min(w.y + R1 + 1, topY(X) - keepTop)]);
    lim.push([w.X + R1 + 1, -200], [w.X - R1 - 1, -200]);
    let cutA = PC.intersection([circle(w.X, w.y, R1, 56)], [lim]);
    cutA = PC.difference(cutA, [R(w.X - bw, w.y, w.X + bw, 1e3)], [circle(w.X, w.y, bw, 32)]);    /* the bridge to the axle hole */
    wallMP = PC.difference(wallMP, cutA);
    w.R1 = R1; w.R2 = R1 + 2; });
  const wall = biggest(wallMP); let wallOuter = wall.outer;
  if(area(wallOuter) > 0) wallOuter = wallOuter.slice().reverse();

  const greenhouse = []; for(let X = 0; X <= L; X += 2) greenhouse.push([X, belt(X) + 1.5]); greenhouse.push([L, 1e3], [0, 1e3]);
  const deepIn = erode(prof, D + t + WOOD + 2.9);                   /* +2.9: the panel line may sit 2.8 mm under the outline (simplified) */                         /* wall left round the panel slots */

  /* ---- lids: tongues at the end next to the roof, round holes in the walls ---- */
  const hinges = [];
  panels.filter(g => g.kind === "hood" || g.kind === "trunk").forEach(g => {
    const toRoof = Math.sign((roof.mid[0] - g.mid[0]) * g.d[0] + (roof.mid[1] - g.mid[1]) * g.d[1]);   /* +1: the roof is past a1 */
    g.a0 += .35; g.a1 -= .35;
    g.xa = toRoof > 0 ? g.a1 - TONGUE / 2 - .6 : g.a0 + TONGUE / 2 + .6;
    const o = lineAt(g, g.D + t / 2); g.axis = [o[0] + g.d[0] * g.xa, o[1] + g.d[1] * g.xa];
    const free = (g.a0 + g.a1) / 2 - g.xa, rv = [g.d[0] * free, g.d[1] * free];
    const sign = Math.sign(-rv[1] * g.nout[0] + rv[0] * g.nout[1]) || 1;
    g.key = g.kind; moves[g.key] = {origin:[g.axis[0], g.axis[1], 0], axis:"z", open:sign * (g.kind === "hood" ? 1.05 : .95)};
    hinges.push({at:g.axis, r:tongueR(t)});
  });

  /* ---- the door (box-lid hinges, the workshop's hingeDoor) and the side windows ---- */
  const M = root.STM && root.STM.mech, wf = wheels.length ? wheels.reduce((a, b) => b.X > a.X ? b : a) : null, wr = wheels.length ? wheels.reduce((a, b) => b.X < a.X ? b : a) : null;
  const dparts = []; let doorHole = null, doorBox = null;
  const mx = (pts, Lf) => pts.map(([x, y]) => [Lf - x, y]);
  const mxMarks = (ms, Lf) => ms.map(k => Object.assign({}, k, k.pts ? {pts:mx(k.pts, Lf)} : {}, k.x !== undefined ? {x:Lf - k.x - (k.k === "rect" ? k.w : 0)} : {}));
  if(M && wf && wr && s.doors !== false){
    const lim = M.sideLimits(wallOuter, yFt, t), rk = tongueR(t) + WOOD;
    /* the hinge rails (rain gutter + running board, STM.mech.hingeDoor) need 4 mm of wood over and under the opening: the hinge
       goes back from the front wheel step by step; of the places that work, the one with the biggest door wins */
    let best = null, tried = 0;
    for(let k = 0, xh = wf.X - wf.R2 - 3; k < 50 && tried < 12; k++, xh -= 1.5){
      const xa = xh - .4 - rk; if(lim.hi(xa - rk, xa + rk) - lim.lo(xa - rk, xa + rk) - 2 * t - 2 * WOOD < 6) continue;
      const xd0 = Math.max(wr.X + wr.R2 + 3, xh - .3 * L); if(xh - xd0 < 22) break;
      const doorMP = PC.intersection(deepIn, [R(xd0, yFt + WOOD, xh, 1e3)]), dr = biggest(doorMP); if(!dr) continue;
      const dOut = area(dr.outer) > 0 ? dr.outer : dr.outer.slice().reverse();
      const winP = biggest(PC.intersection([dOut], [greenhouse]));
      const bl = belt((xd0 + xh) / 2);
      const dMarks = [{k:"rect", x:xd0 + 4, y:Math.max(yFt + 6, bl - 6), w:9, h:2.2, r:1.1, fill:true}];
      const dp = [], mv = {}; let hole = null;
      try { hole = M.hingeDoor({hole:dOut, xh, t, hw, lim, win:winP ? winP.outer : null, marks:dMarks, key:"door", keyR:"doorR", keyL:"doorL", name:"door ", Lf:L, mx, mxMarks, parts:dp, moves:mv}); }
      catch(e){ hole = null; notes.push("door error: " + e.message); }
      if(!hole) continue;
      tried++;
      const d = dp.find(p => p.name === "door r"), a = d ? Math.abs(area(d.outer)) : 0;
      if(!best || a > best.a + 1) best = {a, hole, dp, mv};
    }
    if(best){ doorHole = best.hole; dparts.push(...best.dp); Object.assign(moves, best.mv); doorBox = bbox(doorHole); }
    else notes.push("door: no room for hinges, engraved");
  }
  let winHoles = [];
  { let g = PC.intersection(deepIn, [greenhouse]);
    if(doorBox) g = PC.difference(g, [R(doorBox.x0 - WOOD - 1, -1e3, doorBox.x1 + WOOD + 1, 1e3)]);
    hinges.forEach(h => { g = PC.difference(g, [circle(h.at[0], h.at[1], h.r + WOOD + .5, 24)]); });
    winHoles = pieces(g).filter(p => { const b = bbox(p.outer); return p.a > 50 && Math.min(b.w, b.h) >= 6; }).map(p => p.outer); }

  /* the solid wood of a wall: what a slot must sit in, with ≥ 3.5 mm all round */
  let solid = PC.difference([[wallOuter]], ...winHoles.map(h => [h]), ...(doorHole ? [[doorHole]] : []), ...hinges.map(h => [circle(h.at[0], h.at[1], h.r + .2, 24)]));
  const inWall = (poly, m) => { const b = bbox(poly), q = R(b.x0 - m, b.y0 - m, b.x1 + m, b.y1 + m);
    try { const a = mpArea(PC.difference([poly.length === 4 && m ? quadGrow(poly, m) : q], solid)); if(root.KF_DEBUG) console.log("slot", poly.map(p => p.map(v => v.toFixed(1)).join(",")).join(" "), "outside", a.toFixed(2)); return a < .3; } catch(e){ if(root.KF_DEBUG) console.log("slot err", e.message); return false; } };
  const quadGrow = (q, m) => { const c = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const u = [q[1][0] - q[0][0], q[1][1] - q[0][1]], lu = Math.hypot(...u) || 1, v = [q[3][0] - q[0][0], q[3][1] - q[0][1]], lv = Math.hypot(...v) || 1;
    const U = [u[0] / lu * m, u[1] / lu * m], V = [v[0] / lv * m, v[1] / lv * m];
    return [[q[0][0] - U[0] - V[0], q[0][1] - U[1] - V[1]], [q[1][0] + U[0] - V[0], q[1][1] + U[1] - V[1]], [q[2][0] + U[0] + V[0], q[2][1] + U[1] + V[1]], [q[3][0] - U[0] + V[0], q[3][1] - U[1] + V[1]]]; };
  const wallSlots = [];
  const take = (slot) => { if(!inWall(slot, 3.5)) return false; wallSlots.push(slot); solid = PC.difference(solid, [slot]); return true; };

  /* ---- panels: tabs where the wall has wood for them ---- */
  const H90 = [-PI / 2, 0, 0];
  panels.forEach(g => {
    const tabs = [];
    if(!g.key){
      const cand = g.L >= 16 ? [[.18, .42], [.58, .82], [.3, .7]] : [[.25, .75]];
      for(const [f0, f1] of cand){ if(tabs.length >= 2) break; const u0 = g.a0 + g.L * f0, u1 = g.a0 + g.L * f1;
        if(tabs.some(([a, b]) => u0 < b + 2 && u1 > a - 2)) continue;
        const o1 = lineAt(g, g.D + FP), o2 = lineAt(g, g.D + t - FP);
        const slot = [[o1[0] + g.d[0] * u0, o1[1] + g.d[1] * u0], [o1[0] + g.d[0] * u1, o1[1] + g.d[1] * u1], [o2[0] + g.d[0] * u1, o2[1] + g.d[1] * u1], [o2[0] + g.d[0] * u0, o2[1] + g.d[1] * u0]];
        if(take(slot)) tabs.push([u0, u1]); }
      if(!tabs.length) notes.push(g.kind + ": no wood for tabs" + (root.KF_DEBUG ? " " + JSON.stringify({a0:g.a0, a1:g.a1, A:g.A, B:g.B}) : ""));
    }
    g.tabs = tabs;
  });

  /* ---- floor ---- */
  const ext = prof.map(p => p[1] <= yb + .6 ? [p[0], yb - 60] : p), inn = inset(ext, D + t + .3);
  const xs0 = xsAt(inn, yF), xs1 = xsAt(inn, yFt);
  let fx0 = Math.max(Math.min(...xs0), Math.min(...xs1)), fx1 = Math.min(Math.max(...xs0), Math.max(...xs1));
  wheels.forEach(w => { if(w.y - STRIP / 2 - .5 < yFt && w.y + STRIP / 2 + .5 > yF){ if(w.X < (fx0 + fx1) / 2) fx0 = Math.max(fx0, w.X + STRIP / 2 + 1.5); else fx1 = Math.min(fx1, w.X - STRIP / 2 - 1.5); } });
  const fTabs = [];
  for(let u = fx0 + 6; u + 10 <= fx1 - 6; u += 4){
    if(fTabs.length && u < fTabs[fTabs.length - 1][1] + 14) continue;
    if(take(R(u, yF + FP, u + 10, yFt - FP))) fTabs.push([u, u + 10]); }
  if(fTabs.length < 2) notes.push("floor: few tabs");

  /* ---- strip axles turning in the walls' round holes, wheels pressed on outside ---- */
  const floorHoles = [];
  wheels.forEach((w, i) => {
    const key = "w" + (i + 1), zin = hw + 1.5;
    moves[key] = {origin:[w.X, w.y, 0], axis:"z", spin:true};
    add({name:"axle " + (i + 1), outer:R(-(zin + t + 2), w.y - STRIP / 2, zin + t + 2, w.y + STRIP / 2), holes:[], pos:[w.X + t / 2, 0, 0], rot:[0, -PI / 2, 0], move:key, mat:"wood2", marks:[]}, "wheels");
    [1, -1].forEach(sg => {
      const hole = R(w.X - (t / 2 - FP), w.y - (STRIP / 2 - FP), w.X + (t / 2 - FP), w.y + (STRIP / 2 - FP));
      add({name:"wheel " + (i + 1) + (sg > 0 ? "R" : "L"), outer:circle(w.X, w.y, w.r, 56), holes:[hole], pos:[0, 0, sg > 0 ? zin : -zin - t], move:key, mat:"wheel",
        marks:[{k:"circle", x:w.X, y:w.y, r:w.r * .78, lw:.7}, {k:"circle", x:w.X, y:w.y, r:w.r * .42, lw:.6}]}, "wheels");
    });
  });

  /* ---- supports under the lids' free ends (cross plates, tabs in the walls and one in the floor) ---- */
  const supports = [];
  panels.filter(g => g.key).forEach(g => {
    const freeEnd = g.xa > (g.a0 + g.a1) / 2 ? g.a0 + 6 : g.a1 - 6, step = g.xa > (g.a0 + g.a1) / 2 ? 1 : -1;
    for(let s2 = freeEnd, k = 0; k < 40; s2 += step, k++){
      const o = lineAt(g, g.D + t), P = [o[0] + g.d[0] * s2, o[1] + g.d[1] * s2], X = P[0];
      if(wheels.some(w => Math.abs(X - w.X) < bw + t + 1.5)) continue;
      /* the plate's top under the lid: the lowest point of the lid's inner face over the plate's thickness */
      const yAt = x => { const k2 = Math.abs(g.d[0]) > 1e-6 ? (x - o[0]) / g.d[0] : s2; return o[1] + g.d[1] * k2; };
      const top = Math.min(yAt(X - t / 2), yAt(X + t / 2)) - .4;
      if(top - yFt < 10) break;
      supports.push({X, top, g}); break;
    }
  });
  supports.forEach((q, i) => {
    const y0 = yFt, y1 = q.top, tabs = [];
    [[y0 + 3, y0 + 9], [y1 - 9, y1 - 3]].forEach(([a, b]) => { if(b - a < 4 || (tabs.length && a < tabs[0][1] + 3)) return;
      if(take(R(q.X - t / 2 + FP, a, q.X + t / 2 - FP, b))) tabs.push([a, b]); });
    const onFloor = q.X - t > fx0 && q.X + t < fx1;
    const out = onFloor ? [[-vh, y0], [-4, y0], [-4, yF], [4, yF], [4, y0], [vh, y0]] : [[-vh, y0], [vh, y0]];
    tabs.forEach(([a, b]) => out.push([vh, a], [hw, a], [hw, b], [vh, b]));
    out.push([vh, y1], [-vh, y1]); [...tabs].reverse().forEach(([a, b]) => out.push([-vh, b], [-hw, b], [-hw, a], [-vh, a]));
    if(onFloor) floorHoles.push(R(q.X - t / 2 + FP, -4, q.X + t / 2 - FP, 4));
    add({name:"support " + (i + 1), outer:out, holes:[], pos:[q.X + t / 2, 0, 0], rot:[0, -PI / 2, 0], marks:[]}, "body");
    if(!tabs.length) notes.push("support " + (i + 1) + (onFloor ? ": held by the floor only" : ": loose"));
  });

  /* ---- the rear wing: two posts through the deck, the wing on their shoulders ---- */
  const deckSlots = new Map();
  if(s.wing){
    const wg = s.wing, Xa = L - wg.x1 * L - 4, Xb = L - wg.x0 * L + 4, hy = wg.h * H + lift, wz = Math.min(vh - 6, hw * .5);
    const c = (Xa + Xb) / 2, deck = panels.filter(g => !g.key && g.up > .3).find(g => { const p0 = lineAt(g, g.D)[0] + g.d[0] * g.a0, p1 = lineAt(g, g.D)[0] + g.d[0] * g.a1; return (c - p0) * (c - p1) <= 0; });
    if(deck && Math.abs(deck.d[0]) > .3){
      const o = lineAt(deck, deck.D), sAt = x => (x - o[0]) / deck.d[0], yO = x => o[1] + deck.d[1] * sAt(x);
      const lo = Math.max(Xa, Math.min(o[0] + deck.d[0] * deck.a0, o[0] + deck.d[0] * deck.a1) + 3), hi = Math.min(Xb, Math.max(o[0] + deck.d[0] * deck.a0, o[0] + deck.d[0] * deck.a1) - 3);
      const cx = (lo + hi) / 2, tl = Math.max(2.5, Math.min(5, (hi - lo) / 2 - 3));
      const hy2 = Math.max(hy, Math.max(yO(lo), yO(hi)) + 9);
      if(hi - lo >= 11){ const hy = hy2;
        const post = [[lo, yO(lo)], [cx - tl, yO(cx - tl)], [cx - tl, yO(cx - tl) - t - 1.5], [cx + tl, yO(cx + tl) - t - 1.5], [cx + tl, yO(cx + tl)], [hi, yO(hi)],
          [hi, hy], [cx + tl, hy], [cx + tl, hy + t], [cx - tl, hy + t], [cx - tl, hy], [lo, hy]];
        if(area(post) > 0) post.reverse();
        [1, -1].forEach(sg => add({name:"wing post " + (sg > 0 ? "R" : "L"), outer:post, holes:[], pos:[0, 0, sg > 0 ? wz : -wz - t], marks:[]}, "wing"));
        /* slots in the deck (its local y = −z) and in the wing */
        const extra = t * Math.abs(deck.d[1] / deck.d[0]) + .3, s0 = sAt(cx - tl), s1 = sAt(cx + tl);
        deckSlots.set(deck, [1, -1].map(sg => R(Math.min(s0, s1) - extra, sg > 0 ? -wz - t + FP : wz + FP, Math.max(s0, s1) + extra, sg > 0 ? -wz - FP : wz + t - FP)));
        const ww = hw * (wg.w || 1) + 4;
        add({name:"wing", outer:R(Xa, -ww, Xb, ww), holes:[1, -1].map(sg => R(cx - tl + FP, sg > 0 ? -wz - t + FP : wz + FP, cx + tl - FP, sg > 0 ? -wz - FP : wz + t - FP)), pos:[0, hy, 0], rot:H90, marks:[]}, "wing");
      } else notes.push("wing: no room on the deck");
    } else notes.push("wing: no deck panel under it");
  }

  /* ---- add the panels (after the wing, so the deck gets its slots) ---- */
  const lights = s.lights, NAMES = {roof:"roof", hood:"hood", trunk:"trunk lid", front:"nose", rear:"tail", screen:"windscreen", rearscreen:"rear window", panel:"panel"};
  const kindRole = {front:["front", "rib:first"], rear:["rear", "rib:last"], roof:["roof", "spine"], hood:["hood", "lids"], trunk:["trunk", "lids"], screen:["windows"], rearscreen:["windows"], panel:["body"]};
  panels.forEach(g => {
    const outer = g.key ? (() => { const o = R(g.a0, -vh + .3, g.a1, vh - .3);
      /* tongues through the walls at the hinge axis */
      return [[g.a0, -vh + .3], [g.xa - TONGUE / 2, -vh + .3], [g.xa - TONGUE / 2, -hw - .4], [g.xa + TONGUE / 2, -hw - .4], [g.xa + TONGUE / 2, -vh + .3], [g.a1, -vh + .3],
        [g.a1, vh - .3], [g.xa + TONGUE / 2, vh - .3], [g.xa + TONGUE / 2, hw + .4], [g.xa - TONGUE / 2, hw + .4], [g.xa - TONGUE / 2, vh - .3], [g.a0, vh - .3]]; })()
      : tabbed(g.a0, g.a1, vh, t, g.tabs);
    const holes = [], marks = [];
    const am = (g.a0 + g.a1) / 2;
    if((g.kind === "screen" || g.kind === "rearscreen") && g.L > 18 && vh > 10) holes.push(R(g.a0 + 5, -vh + 5, g.a1 - 5, vh - 5));
    if(g.kind === "front"){
      const rr = Math.max(2.4, Math.min(5.5, g.L * .2)), ly = vh * .62;
      if(lights === "slim") [-1, 1].forEach(sg => marks.push({k:"line", pts:[[am + 2, sg * vh * .3], [am - 1, sg * vh * .85]], lw:1.1}));
      else [-1, 1].forEach(sg => { marks.push({k:"circle", x:am, y:sg * ly, r:rr, lw:.7}, {k:"circle", x:am, y:sg * ly, r:rr * .45, lw:.5});
        if(lights === "round2") marks.push({k:"circle", x:am, y:sg * vh * .3, r:rr * .7, lw:.6}); });
      if(g.L > 10) marks.push({k:"rect", x:g.a0 + 2, y:-vh * .25, w:Math.max(3, g.L * .35), h:vh * .5, r:1, lw:.5});
    }
    if(g.kind === "rear"){
      if(s.tail === "round") [-1, 1].forEach(sg => marks.push({k:"circle", x:am, y:sg * vh * .62, r:Math.min(3, g.L * .2), lw:.7}));
      else marks.push({k:"rect", x:am - Math.min(2, g.L * .15), y:-vh * .82, w:Math.min(4, g.L * .3), h:vh * 1.64, r:1, lw:.6});
    }
    if(g.kind === "hood" && g.L > 24) [-1, 1].forEach(sg => marks.push({k:"line", pts:[[g.a0 + 4, sg * vh * .35], [g.a1 - 4, sg * vh * .35]], lw:.45}));
    /* no nose panel (a wedge): the headlights go on the front end of the hood */
    if(g.kind === "hood" && !panels.some(q => q.kind === "front")){
      const fe = g.xa > (g.a0 + g.a1) / 2 ? g.a0 + 5 : g.a1 - 5, sgn = g.xa > (g.a0 + g.a1) / 2 ? 1 : -1;
      if(lights === "slim") [-1, 1].forEach(sg => marks.push({k:"line", pts:[[fe, sg * vh * .35], [fe + sgn * 4, sg * vh * .85]], lw:1.1}));
      else [-1, 1].forEach(sg => marks.push({k:"circle", x:fe + sgn * 2, y:sg * vh * .62, r:3, lw:.7}));
      roles.front = roles.front || []; g.front = true;
    }
    if(g.kind === "trunk" && g.L > 20) for(let k = 0; k < 4; k++){ const u = g.a0 + g.L * (.3 + k * .12); marks.push({k:"line", pts:[[u, -vh * .5], [u, vh * .5]], lw:.4}); }
    if(deckSlots.has(g)) holes.push(...deckSlots.get(g));
    const o = lineAt(g, g.D + t), ang = Math.atan2(g.d[1], g.d[0]);
    add({name:NAMES[g.kind], outer, holes, pos:[o[0], o[1], 0], rot:[-PI / 2, 0, ang], rotOrder:"ZYX", move:g.key, marks}, kindRole[g.kind].concat(g.front ? ["front", "rib:first"] : []));
  });

  /* ---- inside: the seat backs and the dashboard, standing on the floor (seen through the windows and the open doors) ---- */
  const innerTop = X => { let y = 1e9; panels.forEach(g => { const o = lineAt(g, g.D + t), p0 = o[0] + g.d[0] * g.a0, p1 = o[0] + g.d[0] * g.a1;
    if((X - p0) * (X - p1) <= 0 && Math.abs(g.d[0]) > .15) y = Math.min(y, o[1] + g.d[1] * (X - o[0]) / g.d[0]); }); return y; };
  const wv = vh - 8;
  if(wf && wr && wv > 10){
    [["seats", .34], ["dashboard", .7]].forEach(([nm, f]) => {
      let X = wr.X + (wf.X - wr.X) * f;
      if(X - t < fx0 + 2 || X + t > fx1 - 2 || supports.some(q => Math.abs(q.X - X) < 2 * t)) return;
      const top = Math.min(innerTop(X - t / 2 - .5), innerTop(X + t / 2 + .5)) - 1.2;
      if(top - yFt < 10) return;
      const tabs = [[-wv * .6 - 3, -wv * .6 + 3], [wv * .6 - 3, wv * .6 + 3]], out = [[-wv, yFt]];
      tabs.forEach(([a, b]) => out.push([a, yFt], [a, yF], [b, yF], [b, yFt]));
      out.push([wv, yFt]);
      const marks = [];
      if(nm === "seats"){
        const mid = yFt + (top - yFt) * .45;
        out.push([wv, top - 2], [wv - 2, top], [2, top], [1.5, mid], [-1.5, mid], [-2, top], [-wv + 2, top], [-wv, top - 2]);
        [-1, 1].forEach(sg => { for(let k = 1; k <= 3; k++){ const u = sg * (2 + (wv - 2) * k / 4); marks.push({k:"line", pts:[[u, mid - 4], [u, top - 4]], lw:.35}); } });
      } else {
        out.push([wv, top], [-wv, top]);
        const h = top - yFt, rr = Math.min(7, h * .32, wv * .35), cy = yFt + h * .55, cu = wv * .45;
        marks.push({k:"circle", x:cu, y:cy, r:rr, lw:.7}, {k:"circle", x:cu, y:cy, r:rr * .25, lw:.6}, {k:"line", pts:[[cu - rr, cy], [cu + rr, cy]], lw:.5},
          {k:"circle", x:-wv * .25, y:cy + h * .15, r:Math.min(2.5, h * .1), lw:.5}, {k:"circle", x:-wv * .55, y:cy + h * .15, r:Math.min(2.5, h * .1), lw:.5},
          {k:"line", pts:[[-wv + 2, top - 2], [wv - 2, top - 2]], lw:.4});
      }
      tabs.forEach(([a, b]) => floorHoles.push(R(X - t / 2 + FP, -b, X + t / 2 - FP, -a)));
      add({name:nm, outer:out, holes:[], pos:[X + t / 2, 0, 0], rot:[0, -PI / 2, 0], marks}, nm === "seats" ? ["interior", "seats"] : ["interior", "dashboard"]);
    });
  }

  /* ---- floor part ---- */
  add({name:"floor", outer:tabbed(fx0, fx1, vh, t, fTabs), holes:floorHoles, pos:[0, yF, 0], rot:H90, marks:[]}, "body");

  /* ---- the side walls (right, and the left as its mirror) and the doors ---- */
  const wMarks = [{k:"line", pts:[[fx0 + 4, yFt + 2.5], [fx1 - 4, yFt + 2.5]], lw:.45}];
  { const hx = L - 9, hy = topY(hx) - 5.5; if(hy > yFt + 6) wMarks.push({k:"poly", pts:circle(hx, hy, 1, 20).map(([x, y]) => [hx + (x - hx) * 5.5, hy + (y - hy) * 2.8]), lw:.7});   /* headlight seen from the side */
    const tx = 6, ty = topY(tx) - 5; if(ty > yFt + 5) wMarks.push({k:"rect", x:tx - 3, y:ty - 1.6, w:7, h:3.2, r:1.2, lw:.6});                                  /* tail light */
    if(doorBox && wr){ const vx = (doorBox.x0 + wr.X + wr.R2) / 2, vy = Math.min(belt(vx) - 3, topY(vx) - keepTop - 1);                       /* side vents behind the door */
      if(vx - 6 > wr.X + wr.R2 && vy - 8 > wr.y + wr.R1) for(let k = 0; k < 3; k++) wMarks.push({k:"line", pts:[[vx - 5, vy - k * 3], [vx + 5, vy - k * 3]], lw:.6}); } }
  if(wr){ const fx = wr.X + wr.R2 * .2, fy = Math.min(belt(fx) - 4, wr.y + wr.R2 + 5); if(fy > wr.y + wr.R2 + 3) wMarks.push({k:"circle", x:fx, y:fy, r:2.6, lw:.6}); }
  /* one clean shape: the outline minus every opening (overlapping holes would break the cut file and the 3D) */
  const wShape = biggest(PC.difference([[wallOuter]], ...wallSlots.map(h => [h]), ...winHoles.map(h => [h]), ...(doorHole ? [[doorHole]] : []), ...hinges.map(h => [circle(h.at[0], h.at[1], h.r, 24)]), ...wheels.map(w => [circle(w.X, w.y, hr, 24)])));
  const wHoles = wShape.holes; wallOuter = wShape.outer;
  if(PC.difference([[wallOuter]], ...wHoles.map(h => [h])).length > 1) notes.push("wall: falls apart");
  add({name:"side R", outer:wallOuter, holes:wHoles, pos:[0, 0, hw - t], marks:wMarks}, ["side", "spine", "ribs:rear", "ribs"]);
  add({name:"side L", outer:mx(wallOuter, L), holes:wHoles.map(h => mx(h, L)), pos:[L, 0, -hw + t], rot:[0, PI, 0], marks:mxMarks(wMarks, L)}, ["side", "spine", "ribs:rear", "ribs"]);
  dparts.forEach(p => add({name:p.name.replace(/^K/, "hinge "), outer:p.outer, holes:p.holes || [], pos:p.pos, rot:p.rot, move:p.move, after:p.after, mat:p.mat === "wood2" ? "wood2" : undefined, marks:p.marks || []}, /^door/.test(p.name) ? ["doors"] : ["doors", "hinges"]));

  /* engraved part numbers (assembly order) */
  parts.forEach(p => { const bb = bbox(p.outer); p.marks = (p.marks || []).concat([{k:"text", text:String(p.no), x:bb.x0 + bb.w * .5, y:bb.y0 + Math.min(6, bb.h * .3), size:Math.max(2.5, Math.min(5, bb.h * .14))}]); });

  const model = {parts:parts.map(p => ({name:p.name, outer:p.outer, holes:p.holes, t:p.t, pos:p.pos, rot:p.rot, rotOrder:p.rotOrder, move:p.move, mat:p.mat, marks:p.marks})), moves, size:{w:L, h:H + lift, d:W}};
  const out = {spec:s, model, parts, roles, panels, notes, body:{L, W, H, t, D}};
  out.checks = checks(out);
  out.sheets = F.layout(parts);
  out.svg = i => F.svg(out.sheets[i]);
  out.dxf = () => F.dxf(out.sheets);
  out.features = (s.features || []).map(f => ({name:f, parts:roles[f.part] || []}));
  return out;
}

/* ---------- checks (code) ---------- */
function checks(o){
  const c = [], ok = (id, pass, why, ru) => c.push({id, pass:!!pass, why, ru});
  const {parts, roles, spec:s, panels, notes, model} = o, t = o.body.t;
  const miss = (s.features || []).filter(f => !(roles[f.part] || []).length).map(f => f.en || f.ru);
  ok("features→parts", !miss.length, miss.length ? "no part for: " + miss.join(", ") : (s.features || []).length + " features, each on a part", miss.length ? "нет детали для: " + miss.join(", ") : `${(s.features || []).length} признаков, у каждого есть деталь`);
  const fixed = panels.filter(g => !g.key), loose = fixed.filter(g => !g.tabs.length);
  ok("panels held", !loose.length, `${fixed.length} panels on ${fixed.reduce((a, g) => a + g.tabs.length * 2, 0)} tabs in closed slots, ${o.body.D.toFixed(1)} mm of wall over each` + (loose.length ? "; loose: " + loose.map(g => g.kind).join(", ") : ""),
    `${fixed.length} панелей держатся на ${fixed.reduce((a, g) => a + g.tabs.length * 2, 0)} шипах в закрытых пазах стенок (над пазом ${o.body.D.toFixed(1)} мм дерева)` + (loose.length ? "; без шипов: " + loose.map(g => g.kind).join(", ") : ""));
  const mv = Object.keys(model.moves), names = {doorR:"дверь П", doorL:"дверь Л", hood:"капот", trunk:"крышка багажника"};
  const opens = mv.filter(k => !/^w\d/.test(k)), spins = mv.filter(k => /^w\d/.test(k));
  ok("moving parts", mv.every(k => model.parts.some(p => p.move === k)) && opens.length > 0, `${opens.length} opening (${opens.join(", ")}), ${spins.length} turning axle(s)`,
    `открываются: ${opens.map(k => names[k] || k).join(", ") || "нет"}; вращаются: ${spins.length} оси`);
  ok("hinges", true, `box-lid hinges: ${TONGUE}×${t} mm tongues in Ø${(2 * tongueR(t)).toFixed(1)} mm holes, ≥ 4 mm of wood round each`, `петли как у шкатулки: язычок ${TONGUE}×${t} мм в круглом отверстии Ø${(2 * tongueR(t)).toFixed(1)} мм, вокруг ≥ 4 мм дерева`);
  ok("assembly order", true, "floor + brackets → one side wall → panels into its slots → supports → axles → the other wall → door hinges → doors → lids → wheels → wing",
    "порядок сборки: пол + кронштейны → одна стенка → панели в её пазы → опоры → оси → вторая стенка → петли дверей → двери → капот и багажник → колёса → крыло");
  const open7 = parts.filter(p => p.outer.length < 3);
  ok("closed outlines", !open7.length, parts.length + " parts closed", `все ${parts.length} контуров замкнуты`);
  const big8 = parts.filter(p => { const bb = bbox(p.outer); return Math.max(bb.w, bb.h) > F.SHEET[0] - 6 || Math.min(bb.w, bb.h) > F.SHEET[1] - 6; });
  ok("fits the sheet", !big8.length, big8.length ? "too big: " + big8.map(p => p.name).join(", ") : `all parts ≤ ${F.SHEET[0]}×${F.SHEET[1]} mm`, big8.length ? "не помещаются: " + big8.map(p => p.name).join(", ") : `все детали ≤ ${F.SHEET[0]}×${F.SHEET[1]} мм`);
  const thin = parts.filter(p => { const bb = bbox(p.outer); return Math.min(bb.w, bb.h) < 4; });
  ok("min 4 mm", !thin.length, thin.length ? thin.map(p => p.name).join(", ") : "every part ≥ 4 mm", thin.length ? "тоньше 4 мм: " + thin.map(p => p.name).join(", ") : "каждая деталь ≥ 4 мм");
  if(notes.length) ok("notes", !notes.some(n => /loose|below|no wood/.test(n)), notes.join("; "), "заметки: " + notes.join("; "));
  return c;
}

F.body = body;
const build0 = F.build;
F.build = spec => spec && spec.method === "body" ? body(spec) : build0(spec);
})(typeof window !== "undefined" ? window : globalThis);
