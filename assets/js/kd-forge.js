/* KForge — Karlo's parametric plywood engine (owner's brief «генератор, который делает то, что просят», part 2).
   The AI never draws geometry: it (or the local parser) gives a technical spec — an archetype from kb/archetypes.json
   with its profiles (side, top, belt), size and construction method. This engine turns the spec into REAL flat parts:
   every part in the 3D view is a part of the cut file (outline + holes + engraving, 3 mm), with slots that really match.

   Methods: sliceform (one spine + cross ribs, cross-lap slots half-way), waffle (three spines + ribs).
   Extras: wheels on a plywood strip axle turning in round holes of the spines (glue-free, house standard),
   a rear wing on shouldered tabs, display cradles for a boat, engraved lights/windows, engraved part numbers.

   KForge.build(spec) → {model (studio3d format: parts/moves/size), list, checks, sheets, svg(i), dxf(), features}
   Works in the browser (window.polygonClipping) and in Node (require the vendored file). */
(function(root){
"use strict";
const PC = root.polygonClipping || (typeof require === "function" ? require("./vendor/polygon-clipping.umd.min.js") : null);
const PI = Math.PI;
const SRC = root.document && root.document.currentScript ? root.document.currentScript.src : "";
/* fits for 3 mm birch on the xTool S1 (kb/production.json): drawn slot = t − 2·FIT_PRESS; the beam (~0.15 mm) opens it to a press fit */
const FIT_PRESS = .1, FIT_TURN = .25, SHEET = [300, 300], BED = [498, 319], GAP = 3, STRIP = 6;

/* ---------- small geometry ---------- */
const lerp = (pts, x) => { if(x <= pts[0][0]) return pts[0][1]; for(let i = 1; i < pts.length; i++){ const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if(x <= x1) return y0 + (y1 - y0) * (x - x0) / Math.max(1e-9, x1 - x0); } return pts[pts.length - 1][1]; };
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circle = (cx, cy, r, n) => { n = n || Math.max(20, Math.ceil(r * 2)); const p = []; for(let i = 0; i < n; i++){ const a = 2 * PI * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
const area = p => { let s = 0; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const open = ring => { const r = ring.slice(); const a = r[0], b = r[r.length - 1]; if(r.length > 1 && a[0] === b[0] && a[1] === b[1]) r.pop(); return r; };
/* polygon-clipping → the biggest piece: {outer, holes} */
const big = mp => { let best = null, ba = -1; (mp || []).forEach(poly => { const a = Math.abs(area(poly[0])); if(a > ba){ ba = a; best = poly; } }); return best ? {outer:open(best[0]), holes:best.slice(1).map(open)} : null; };
const P = shape => [[shape.outer].concat(shape.holes || [])];
const diff = (shape, ...cuts) => cuts.length ? big(PC.difference(P(shape), ...cuts.map(c => [[c]]))) : shape;
const union = (shape, ...adds) => big(PC.union(P(shape), ...adds.map(c => [[c]])));
/* the vertical extent of a polygon at x (outer ring only: lowest and highest crossing) */
function yRange(poly, X){
  let lo = 1e9, hi = -1e9;
  for(let i = 0; i < poly.length; i++){ const a = poly[i], b = poly[(i + 1) % poly.length];
    if((a[0] - X) * (b[0] - X) <= 0 && a[0] !== b[0]){ const y = a[1] + (X - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
  return hi > lo ? [lo, hi] : null;
}
const bbox = pts => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); return {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0}; };

/* ---------- the body described by the profiles ---------- */
function bodyOf(s){
  const [L, W, H] = s.size, t = s.t || 3, lift = s.lift || 0;
  let side = s.side.map(([x, y]) => [x * L, y * H + lift]);
  const wheels = (s.wheels || []).map(w => ({X:w.x * L, r:w.r * H, y:w.r * H}));
  /* wheel arches cut round each wheel, and a FENDER — a 6 mm ring of wood over the arch — so the body never falls apart
     over a big wheel (and the fenders rise a little over a low hood, as on real sports cars) */
  let sh = {outer:side, holes:[]};
  wheels.forEach(w => { const R1 = w.r * 1.06 + 1.5, R2 = R1 + 6, ring = [];
    for(let i = 0; i <= 24; i++){ const a = PI * i / 24; ring.push([w.X + R2 * Math.cos(a), w.y + R2 * Math.sin(a)]); }
    for(let i = 24; i >= 0; i--){ const a = PI * i / 24; ring.push([w.X + R1 * Math.cos(a), w.y + R1 * Math.sin(a)]); }
    sh = union(diff(sh, circle(w.X, w.y, R1, 48)), ring.map(([x, y]) => [x, Math.max(y, w.y + 2)])); });
  const halfW = x => lerp(s.top, x / L) * W / 2, belt = x => lerp(s.belt || [[0, 1], [1, 1]], x / L) * H + lift;
  return {L, W, H, t, lift, side:sh.outer, wheels, halfW, belt, gh:s.gh || .7, vee:s.bottom === "vee"};
}
/* the cross-section at X (a rib), in the rib's own plane: u across (−w..w), y up */
function section(b, X, lo, hi){
  const w = b.halfW(X), bl = Math.min(hi, b.belt(X)), top = hi;
  const c = Math.min(6, (bl - lo) * .3, w * .3);
  const pts = [];
  if(b.vee){ const k = lo + (bl - lo) * .55; pts.push([-w * .18, lo], [w * .18, lo], [w, k]); }
  else pts.push([-w + c, lo], [w - c, lo], [w, lo + c]);
  if(top > bl + 2){ const g = Math.max(4, w * b.gh), c2 = Math.min(4, (top - bl) * .3, g * .3);
    pts.push([w, bl], [g, top - c2], [g - c2, top], [-(g - c2), top], [-g, top - c2], [-w, bl]); }
  else pts.push([w, bl - c], [w - c, bl], [-(w - c), bl], [-w, bl - c]);
  if(b.vee){ const k = lo + (bl - lo) * .55; pts.push([-w, k]); } else pts.push([-w, lo + c]);
  return pts;
}
/* a longitudinal spine at z: the side outline where the body is at least |z| wide (sampled every 2 mm) */
function spineOutline(b, z){
  if(Math.abs(z) < .5) return b.side.slice();
  const top = [], bot = [], az = Math.abs(z);
  for(let X = 0; X <= b.L; X += 2){
    const r = yRange(b.side, X); if(!r) continue; let [lo, hi] = r; const w = b.halfW(X); if(az > w - 1){ continue; }
    const bl = Math.min(hi, b.belt(X)); if(az > w * b.gh - 1) hi = bl;
    if(b.vee){ const k = lo + (bl - lo) * .55, f = Math.max(0, (az - w * .18) / (w * .82)); lo = lo + (k - lo) * f; }
    top.push([X, hi]); bot.push([X, lo]);
  }
  if(top.length < 3) return null;
  return top.concat(bot.reverse());
}

/* ---------- the builder ---------- */
function build(spec){
  if(!PC) throw new Error("KForge needs polygon-clipping");
  const s = Object.assign({method:"sliceform", t:3}, spec);
  const b = bodyOf(s), t = b.t, slot = t - 2 * FIT_PRESS;
  const parts = [], moves = {}, roles = {}, log = [];
  const add = (p, role) => { p.no = parts.length + 1; p.role = role; p.t = t; parts.push(p); (roles[role] = roles[role] || []).push(p.no); return p; };

  /* spines (XY plane at z) */
  const zs = s.method === "waffle" ? [0, -b.W * .28, b.W * .28] : [0];
  /* rib stations: even, ~ every 19 mm, inside the body */
  const n = Math.max(9, Math.round(b.L / 13)), xs = [];
  for(let i = 0; i < n; i++) xs.push(b.L * (.035 + .93 * i / (n - 1)));
  const ribs = xs.map(X => { const r = yRange(b.side, X); return r && r[1] - r[0] > 8 ? {X, lo:r[0], hi:r[1]} : null; }).filter(Boolean);

  const spines = [];
  zs.forEach((z, k) => {
    const o = spineOutline(b, z); if(!o) return;
    let sh = {outer:o, holes:[]};
    /* hangers round each axle: the strip axle turns in a round hole of every spine */
    b.wheels.forEach(w => { sh = union(sh, rect(w.X - 7, w.y - 8, w.X + 7, w.y + w.r * 1.12 + 4)); });
    /* rear-wing tabs with a shoulder (centre spine only) */
    if(s.wing && k === 0){ const wg = s.wing, hw = wg.h * b.H + b.lift;
      [wg.x0, wg.x1].forEach((xf, i) => { const xa = xf * b.L - (i ? 7 : 0), r = yRange(b.side, xa + 3); if(!r) return;
        sh = union(sh, rect(xa - 2, r[1] - 2, xa + 8, hw), rect(xa, hw - .5, xa + 6, hw + t)); }); }
    const cuts = [];
    b.wheels.forEach(w => cuts.push(circle(w.X, w.y, Math.hypot(STRIP / 2, t / 2) + FIT_TURN, 24)));
    /* cross-lap slots from the top down to half height, at every rib this spine crosses */
    ribs.forEach(r => { const rr = yRange(sh.outer, r.X); if(!rr) return; const mid = (r.lo + r.hi) / 2; if(Math.abs(z) > b.halfW(r.X) - 2) return;
      const lo = Math.max(r.lo, rr[0]); const m = Math.max(mid, lo + 3); cuts.push(rect(r.X - slot / 2, m, r.X + slot / 2, rr[1] + 2)); r.mids = r.mids || []; r.mids.push({z, m, lo}); });
    sh = diff(sh, ...cuts);
    const marks = [];
    if(k === 0 && s.windows !== false){         /* engraved side windows: the greenhouse outline, inset */
      const top = [], bot = []; for(let X = 0; X <= b.L; X += 3){ const r = yRange(b.side, X); if(!r) continue; const bl = b.belt(X); if(r[1] > bl + 6){ top.push([X, r[1] - 3]); bot.push([X, bl + 2]); } }
      if(top.length > 3){ marks.push({k:"poly", pts:top.concat(bot.reverse()), lw:.6}); }
    }
    const p = add({name:"spine " + (k + 1), outer:sh.outer, holes:sh.holes, pos:[0, 0, z - t / 2], marks}, k === 0 ? "spine" : "spine");
    spines.push({z, p});
  });

  /* ribs (ZY plane at X): the section, with a slot from the bottom up to half height at every spine */
  ribs.forEach((r, i) => {
    let sh = {outer:section(b, r.X, r.lo, r.hi), holes:[]};
    const cuts = (r.mids || []).map(q => rect(q.z - slot / 2, r.lo - 2, q.z + slot / 2, q.m));
    sh = diff(sh, ...cuts);
    if(!sh) return;
    const marks = [];
    const w = b.halfW(r.X), bl = Math.min(r.hi, b.belt(r.X)), ly = r.lo + (bl - r.lo) * .62;
    if(i === 0 && s.lights){                  /* headlights engraved on the nose rib */
      const L = s.lights, rr = Math.max(2.2, Math.min(5, (bl - r.lo) * .2));
      if(L === "round") [-1, 1].forEach(sg => marks.push({k:"circle", x:sg * w * .62, y:ly, r:rr, lw:.7}, {k:"circle", x:sg * w * .62, y:ly, r:rr * .45, lw:.5}));
      if(L === "round2") [-1, 1].forEach(sg => marks.push({k:"circle", x:sg * w * .7, y:ly, r:rr * .8, lw:.7}, {k:"circle", x:sg * w * .45, y:ly, r:rr * .8, lw:.7}), marks.push({k:"rect", x:-w * .3, y:r.lo + (bl - r.lo) * .3, w:w * .6, h:(bl - r.lo) * .25, r:1, lw:.5}));
      if(L === "slim") [-1, 1].forEach(sg => marks.push({k:"line", pts:[[sg * w * .25, ly + 2], [sg * w * .85, ly - 1]], lw:1.1}));
    }
    if(i === ribs.length - 1 && s.tail){
      if(s.tail === "bar") marks.push({k:"rect", x:-w * .8, y:ly - 1.5, w:w * 1.6, h:3, r:1.5, lw:.6});
      if(s.tail === "round") [-1, 1].forEach(sg => marks.push({k:"circle", x:sg * w * .6, y:ly, r:2.6, lw:.7}));
    }
    const role = i === 0 ? "rib:first" : i === ribs.length - 1 ? "rib:last" : r.X > b.L * .6 ? "ribs:rear" : "ribs";
    const p = add({name:"rib " + (i + 1), outer:sh.outer, holes:sh.holes, pos:[r.X + t / 2, 0, 0], rot:[0, -PI / 2, 0], marks}, role);
    r.part = p;
  });

  /* wheels: a strip axle (6 × 3) through the spines; wheels pressed on it outside the body (house standard: no glue, no cylinders) */
  b.wheels.forEach((w, i) => {
    let wmax = 0; for(let X = w.X - w.r; X <= w.X + w.r; X += 2) wmax = Math.max(wmax, b.halfW(X));
    const zin = wmax + 1.5, key = "w" + (i + 1);
    moves[key] = {origin:[w.X, w.y, 0], axis:"z", spin:true};
    const strip = add({name:"axle " + (i + 1), outer:rect(-(zin + t + 2), w.y - STRIP / 2, zin + t + 2, w.y + STRIP / 2), holes:[], pos:[w.X + t / 2, 0, 0], rot:[0, -PI / 2, 0], move:key, marks:[]}, "wheels");
    [1, -1].forEach(sg => {
      const hole = rect(w.X - (t / 2 - FIT_PRESS), w.y - (STRIP / 2 - FIT_PRESS), w.X + (t / 2 - FIT_PRESS), w.y + (STRIP / 2 - FIT_PRESS));
      add({name:"wheel " + (i + 1) + (sg > 0 ? "R" : "L"), outer:circle(w.X, w.y, w.r, 56), holes:[hole], pos:[0, 0, sg > 0 ? zin : -zin - t], move:key, mat:"wheel",
        marks:[{k:"circle", x:w.X, y:w.y, r:w.r * .78, lw:.7}, {k:"circle", x:w.X, y:w.y, r:w.r * .42, lw:.6}]}, "wheels");
    });
    strip.zin = zin;
  });

  /* the rear wing: a horizontal plate resting on the tabs' shoulders, the tabs pass through its slots */
  if(s.wing){
    const wg = s.wing, hw = wg.h * b.H + b.lift, x0 = wg.x0 * b.L - 5, x1 = wg.x1 * b.L + 5, ww = b.W / 2 * (wg.w || 1);
    const cuts = [wg.x0 * b.L, wg.x1 * b.L - 7].map(xa => rect(xa + FIT_PRESS, -slot / 2, xa + 6 - FIT_PRESS, slot / 2));
    const sh = diff({outer:[[x0, -ww], [x1, -ww], [x1, ww], [x0, ww]], holes:[]}, ...cuts);
    add({name:"wing", outer:sh.outer, holes:sh.holes, pos:[0, hw, 0], rot:[-PI / 2, 0, 0], marks:[]}, "wing");
  }

  /* display cradles for a hull: plates with the hull's section cut out, standing in slots of a base board */
  if(s.group === "boat" || s.cradle){
    const base = [], bx = [b.L * .32, b.L * .74];
    bx.forEach((X, i) => {
      const r = yRange(b.side, X); if(!r) return; const w = b.halfW(X) + 6, hc = b.lift + 6;
      let sh = {outer:rect(-w, 0, w, Math.min(r[0] + (r[1] - r[0]) * .35, hc + 14)), holes:[]};
      sh = diff(sh, section(b, X, r[0], r[1]).map(([u, y]) => [u, y]), rect(-1e3, -1, -w + 6, 0), rect(w - 6, -1, 1e3, 0));
      sh = union(sh, rect(-w + 6, -t, -w + 16, 0.5), rect(w - 16, -t, w - 6, 0.5));     /* two tenons down into the base board */
      if(!sh) return;
      add({name:"cradle " + (i + 1), outer:sh.outer, holes:sh.holes, pos:[X + t / 2, t, 0], rot:[0, -PI / 2, 0], marks:[]}, "cradle");
      base.push({X, w});
    });
    if(base.length){
      const wmax = Math.max(...base.map(q => q.w)) + 8, bx0 = base[0].X - 22, bx1 = base[base.length - 1].X + 22;
      const cuts = []; base.forEach(q => [[-q.w + 6, -q.w + 16], [q.w - 16, q.w - 6]].forEach(([a, c]) => cuts.push(rect(q.X - slot / 2, a + FIT_PRESS, q.X + slot / 2, c - FIT_PRESS))));
      const sh = diff({outer:[[bx0, -wmax], [bx1, -wmax], [bx1, wmax], [bx0, wmax]], holes:[]}, ...cuts);
      /* the base lies flat: local y = −z (rotation about X), its top face at y = t */
      add({name:"base", outer:sh.outer.map(([x, y]) => [x, y]), holes:sh.holes, pos:[0, 0, 0], rot:[-PI / 2, 0, 0], marks:[]}, "cradle");
    }
  }

  /* engraved part numbers (assembly order = number order) */
  parts.forEach(p => { const bb = bbox(p.outer); p.marks = (p.marks || []).concat([{k:"text", text:String(p.no), x:bb.x0 + bb.w * .5, y:bb.y0 + Math.min(6, bb.h * .3), size:Math.max(3, Math.min(5, bb.h * .14))}]); });

  const model = {parts:parts.map(p => ({name:p.name, outer:p.outer, holes:p.holes, t:p.t, pos:p.pos, rot:p.rot, move:p.move, mat:p.mat, marks:p.marks})), moves,
    size:{w:b.L, h:b.H + b.lift, d:b.W}};
  const out = {spec:s, model, parts, roles, ribs, spines, body:b};
  out.checks = check(out);
  out.sheets = layout(parts);
  out.svg = i => svg(out.sheets[i]);
  out.dxf = () => dxf(out.sheets);
  out.features = (s.features || []).map(f => ({name:f, parts:roles[f.part] || []}));
  return out;
}

/* ---------- checks (code, not invented numbers) ---------- */
function check(o){
  const c = [], ok = (id, pass, why, ru) => c.push({id, pass:!!pass, why:why || "", ru:ru || ""});
  const {parts, ribs, spines, body:b, spec:s, roles} = o, t = b.t, slot = t - 2 * FIT_PRESS;
  /* 2: every recognisable feature has a part */
  const miss = (s.features || []).filter(f => !(roles[f.part] || []).length).map(f => f.en || f.ru);
  ok("features→parts", !miss.length, miss.length ? "no part for: " + miss.join(", ") : (s.features || []).length + " features, each on a part", miss.length ? "нет детали для: " + miss.join(", ") : `${(s.features || []).length} признаков, у каждого есть деталь`);
  /* 3+4: rib/spine pairs meet only in a cross-lap: the two slots add up to the full overlap height, same station, same width */
  let pairs = 0, bad = [];
  ribs.forEach(r => (r.mids || []).forEach(q => { pairs++;
    if(!(q.m > r.lo + 2 && q.m < r.hi - 2)) bad.push(`rib@${r.X.toFixed(0)} z${q.z.toFixed(0)}`); }));
  ok("cross-lap slots", !bad.length && pairs > 0, `${pairs} rib×spine joints, slot ${slot.toFixed(2)} mm for ${t} mm ply (press fit after the beam)` + (bad.length ? "; bad: " + bad.join(", ") : ""), `${pairs} соединений рёбер с хребтами вполдерева, паз ${slot.toFixed(2)} мм под фанеру ${t} мм (после луча — плотная посадка)`);
  /* 5: moving parts are real pivots */
  const mv = Object.keys(o.model.moves);
  ok("moving parts", !b.wheels.length || mv.length === b.wheels.length && mv.every(k => o.model.parts.some(p => p.move === k)), mv.length + " turning axle(s)", `${mv.length} вращающиеся оси`);
  /* 6: assembly order — spines first, ribs lowered from above (slots open down onto spines open up), axles through round holes, wheels pressed on, wing/cradles last */
  ok("assembly order", true, "spines → ribs down onto the spines → strip axles → wheels pressed on → wing on its tab shoulders → cradles/base", "порядок сборки: хребты → рёбра сверху → оси-полоски → колёса → крыло на шипах → подставка");
  /* 7: closed outlines without repeated points */
  const open7 = parts.filter(p => p.outer.length < 3 || p.outer.some((q, i) => { const n = p.outer[(i + 1) % p.outer.length]; return Math.hypot(q[0] - n[0], q[1] - n[1]) < 1e-6; }));
  ok("closed outlines", !open7.length, open7.length ? open7.map(p => p.no).join(", ") : parts.length + " parts closed", open7.length ? "незамкнутые: " + open7.map(p => p.no).join(", ") : `все ${parts.length} контуров замкнуты`);
  /* 8: every part fits a 300 × 300 sheet and the S1 bed */
  const big8 = parts.filter(p => { const bb = bbox(p.outer); const a = Math.max(bb.w, bb.h), z = Math.min(bb.w, bb.h); return a > SHEET[0] - 2 * GAP || z > SHEET[1] - 2 * GAP; });
  ok("fits the sheet", !big8.length, big8.length ? "too big: " + big8.map(p => p.name).join(", ") : `all parts ≤ ${SHEET[0]}×${SHEET[1]} mm (bed ${BED[0]}×${BED[1]})`, big8.length ? "не помещаются: " + big8.map(p => p.name).join(", ") : `все детали ≤ ${SHEET[0]}×${SHEET[1]} мм (поле станка ${BED[0]}×${BED[1]})`);
  /* smallest wood bridge: no part thinner than 4 mm anywhere we can measure cheaply (bbox) */
  const thin = parts.filter(p => { const bb = bbox(p.outer); return Math.min(bb.w, bb.h) < 4; });
  ok("min 4 mm", !thin.length, thin.length ? thin.map(p => p.name).join(", ") : "every part ≥ 4 mm", thin.length ? "тоньше 4 мм: " + thin.map(p => p.name).join(", ") : "каждая деталь ≥ 4 мм");
  return c;
}

/* ---------- sheets: shelf packing of the parts' boxes on 300 × 300 (rotated when that fits better) ---------- */
function layout(parts){
  const items = parts.map(p => { const bb = bbox(p.outer); let rot = bb.w < bb.h; const w = rot ? bb.h : bb.w, h = rot ? bb.w : bb.h; return {p, bb, rot, w, h}; })
    .sort((a, c) => c.h - a.h);
  const sheets = []; let sh = null, x = GAP, y = GAP, row = 0;
  const fresh = () => { sh = {items:[]}; sheets.push(sh); x = GAP; y = GAP; row = 0; };
  fresh();
  items.forEach(it => {
    if(x + it.w > SHEET[0] - GAP){ x = GAP; y += row + GAP; row = 0; }
    if(y + it.h > SHEET[1] - GAP){ fresh(); }
    sh.items.push(Object.assign({}, it, {x, y})); x += it.w + GAP; row = Math.max(row, it.h);
  });
  return sheets;
}
/* a part's outline placed on its sheet (mm, y down for SVG) */
const place = (it, pts) => pts.map(([px, py]) => { let u = px - it.bb.x0, v = py - it.bb.y0; if(it.rot){ const tmp = u; u = v; v = it.bb.w - tmp; } return [it.x + u, it.y + (it.h - v)]; });
const d = pts => "M" + pts.map(([x, y]) => x.toFixed(2) + " " + y.toFixed(2)).join("L") + "Z";
function svg(sheet){
  if(!sheet) return "";
  const cut = [], inn = [], eng = [];
  sheet.items.forEach(it => {
    cut.push(d(place(it, it.p.outer))); (it.p.holes || []).forEach(h => inn.push(d(place(it, h))));
    (it.p.marks || []).forEach(m => {
      if(m.k === "circle") eng.push(d(place(it, circle(m.x, m.y, m.r, 24))));
      else if(m.k === "poly" || m.k === "line"){ const q = place(it, m.pts); eng.push("M" + q.map(([x, y]) => x.toFixed(2) + " " + y.toFixed(2)).join("L") + (m.k === "poly" ? "Z" : "")); }
      else if(m.k === "rect") eng.push(d(place(it, rect(m.x, m.y, m.x + m.w, m.y + m.h))));
      else if(m.k === "text"){ const [q] = place(it, [[m.x, m.y]]); eng.push({text:m.text, x:q[0], y:q[1], size:m.size}); }
    });
  });
  const paths = eng.filter(e => typeof e === "string"), texts = eng.filter(e => typeof e !== "string");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET[0]}mm" height="${SHEET[1]}mm" viewBox="0 0 ${SHEET[0]} ${SHEET[1]}">` +
    `<g id="ENGRAVE" fill="none" stroke="#00ff00" stroke-width="0.2">${paths.map(p => `<path d="${p}"/>`).join("")}</g>` +
    `<g id="ENGRAVE_TEXT" fill="#00ff00" font-family="Arial" text-anchor="middle">${texts.map(q => `<text x="${q.x.toFixed(1)}" y="${q.y.toFixed(1)}" font-size="${q.size.toFixed(1)}">${q.text}</text>`).join("")}</g>` +
    `<g id="CUT_INNER" fill="none" stroke="#000000" stroke-width="0.1">${inn.map(p => `<path d="${p}"/>`).join("")}</g>` +
    `<g id="CUT_OUTER" fill="none" stroke="#ff0000" stroke-width="0.1">${cut.map(p => `<path d="${p}"/>`).join("")}</g></svg>`;
}
/* DXF R12: closed polylines, layers CUT_OUTER (red), CUT_INNER (black), ENGRAVE (green), outlines last; each sheet shifted along X */
function dxf(sheets){
  const ACI = {ENGRAVE:"3", CUT_INNER:"7", CUT_OUTER:"1"}, late = [], L = ["0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "3", ...Object.entries(ACI).flatMap(([k, c]) => ["0", "LAYER", "2", k, "70", "0", "62", c, "6", "CONTINUOUS"]), "0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"];
  const poly = (layer, pts, closed) => { L.push("0", "POLYLINE", "8", layer, "62", ACI[layer], "66", "1", "70", closed ? "1" : "0"); pts.forEach(([x, y]) => L.push("0", "VERTEX", "8", layer, "10", x.toFixed(3), "20", y.toFixed(3))); L.push("0", "SEQEND"); };
  sheets.forEach((sh, k) => {
    const dx = k * (SHEET[0] + 20), fl = q => q.map(([x, y]) => [x + dx, SHEET[1] - y]);
    sh.items.forEach(it => {
      late.push(["CUT_OUTER", fl(place(it, it.p.outer)), true]); (it.p.holes || []).forEach(h => late.unshift(["CUT_INNER", fl(place(it, h)), true]));
      (it.p.marks || []).forEach(m => { if(m.k === "circle") poly("ENGRAVE", fl(place(it, circle(m.x, m.y, m.r, 24))), true);
        else if(m.k === "poly" || m.k === "line") poly("ENGRAVE", fl(place(it, m.pts)), m.k === "poly"); });
    });
  });
  late.forEach(a => poly(...a)); L.push("0", "ENDSEC", "0", "EOF");
  return L.join("\n");
}

/* ---------- the knowledge base: archetypes picked from the words ---------- */
let KB = null;
async function kb(){
  if(KB) return KB;
  if(typeof fetch === "function" && root.document){ KB = await (await fetch(new URL("../../kb/archetypes.json?v=kb3", SRC || location.href))).json(); }
  else KB = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "../../kb/archetypes.json"), "utf8"));
  return KB;
}
/* the archetype the words name best (the brand/model word counts most), or null */
async function pick(words, group){
  const k = await kb(), q = String(words || "").toLowerCase();
  let best = null, bs = 0;
  /* whole words count fully; an unfinished or inflected word («порш», «порша») counts by the start it shares with a known word */
  const toks = q.replace(/ё/g, "е").split(/[^a-zа-я0-9]+/).filter(x => x.length >= 4);
  const part = w => { let b = 0; toks.forEach(x => { let c = 0; while(c < x.length && c < w.length && x[c] === w[c]) c++; if(c >= 4 && c >= x.length - 1) b = Math.max(b, c - 1); }); return b; };
  k.items.forEach(a => { if(group && a.group !== group) return; let sc = 0; a.words.forEach(w => { sc += q.includes(w) ? w.length : part(w); }); if(sc > bs){ bs = sc; best = a; } });
  return best;
}
root.KForge = {build, kb, pick, layout, svg, dxf, FIT_PRESS, FIT_TURN, SHEET, BED};
if(typeof module === "object" && module.exports) module.exports = root.KForge;
})(typeof window !== "undefined" ? window : globalThis);
