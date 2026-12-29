/* Karlo_design — Workshop studio: the layered plywood models (plain JS, no 3D here).
   Every part is a flat outline in millimetres — exactly what goes to the laser — plus where it sits in the assembled piece.
   studio3d.js extrudes the outlines for the 3D view; studio.js lays them out on sheets for the cut file.
   window.STM.build(kind, params) → {parts, moves, light, size} (outer corners already rounded: mech.round). */
(() => {
"use strict";
const PI = Math.PI;
const rnd = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const arc = (cx, cy, r, a0, a1, n) => { const p = []; n = n || Math.max(6, Math.ceil(Math.abs(a1 - a0) * r / 4)); for(let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
const circle = (cx, cy, r, n) => arc(cx, cy, r, 0, PI * 2, n || Math.max(16, Math.ceil(r * 1.2))).slice(0, -1);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rrect = (x, y, w, h, r) => [...arc(x + w - r, y + r, r, -PI / 2, 0, 6), ...arc(x + w - r, y + h - r, r, 0, PI / 2, 6), ...arc(x + r, y + h - r, r, PI / 2, PI, 6), ...arc(x + r, y + r, r, PI, PI * 1.5, 6)];
const scale = (pts, sx, sy, ox, oy) => pts.map(([x, y]) => [ox + x * sx, oy + y * sy]);
const smooth = (pts, k) => {   /* Chaikin corner cutting: softer, more «hand-made» outlines */
  let p = pts;
  for(let n = 0; n < (k || 2); n++){ const q = []; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } p = q; }
  return p;
};
const T = {birch:3};

/* ======================= NIGHT LIGHT: a layered scene in a frame ======================= */
function lamp(o){
  const t = +o.ply || 3, W = o.W, H = Math.round(W * 1.18), n = o.layers, m = 9, ac = H - W / 2, ri = W / 2 - m;
  const parts = [];
  const outer = [[-W / 2, 0], [W / 2, 0], ...arc(0, ac, W / 2, 0, PI, 28)];
  /* the silhouette of layer k: front layers are low and near, back ones higher and far */
  const sil = (k, x) => {
    const d = n > 2 ? k / (n - 2) : 0, base = H * (.1 + .3 * d) + m, r = rnd(17 + k * 31 + o.scene.length * 7);
    const u = (x + W / 2) / W;
    if(o.scene === "forest"){
      const cnt = 4 + k * 2, ph = r() * .6, w = 1 / cnt, i = Math.floor((u + ph) / w), f = ((u + ph) / w) - i, hh = H * (.1 + .1 * ((i * 37 + k) % 5) / 5);
      return base + (1 - Math.abs(f - .5) * 2) * hh;
    }
    if(o.scene === "sea"){
      return base * .8 + 5 * Math.sin(u * PI * (3 + k) + k) + 3 * Math.sin(u * PI * 7 + k * 2);
    }
    if(o.scene === "city"){
      const cnt = 5 + k * 2, i = Math.floor(u * cnt), hh = H * (.05 + .18 * (((i * 7919 + k * 104729) % 97) / 97));
      return base + hh;
    }
    /* mountains */
    const a = .6 + r() * .4, f1 = 1.4 + k * .5;
    return base + H * .12 * Math.abs(Math.sin(u * PI * f1 + k)) * a + H * .05 * Math.abs(Math.sin(u * PI * f1 * 2.3 + k * 1.7));
  };
  const frames = n - 1;
  for(let k = 0; k < frames; k++){
    const N = 48, xs = [];
    for(let i = 0; i <= N; i++) xs.push(-W / 2 + m + (W - 2 * m) * i / N);
    const bottom = xs.map(x => [x, Math.min(ac - 4, Math.max(m + 2, sil(k, x)))]);
    /* window path: bottom left→right, then up the right side and along the arch back to the left */
    const right = [[W / 2 - m, bottom[bottom.length - 1][1]], [W / 2 - m, ac]], left = [[-W / 2 + m, ac], [-W / 2 + m, bottom[0][1]]];
    const hole = [...bottom, ...right, ...arc(0, ac, ri, 0, PI, 26), ...left];
    const holes = [hole];
    if(o.scene === "sea" && k === frames - 1) holes.length = 1;
    parts.push({name:"L" + (k + 1), outer, holes, t, pos:[0, 0, -k * t], mat:"wood"});
  }
  /* the back panel glows; a moon or stars are cut into it */
  const back = {name:"B", outer, holes:[], t, pos:[0, 0, -frames * t], mat:"glow"};
  const r = rnd(99);
  if(o.scene === "sea" || o.scene === "mountains") back.holes.push(circle(W * .2, ac + ri * .25, W * .09, 28));
  for(let i = 0; i < 9; i++){ const x = (r() - .5) * (W - 4 * m), y = ac - ri * .1 + r() * ri * .55; if(Math.hypot(x - W * .2, y - ac - ri * .25) > W * .13 && Math.hypot(x, y - ac) < ri - 10) back.holes.push(circle(x, y, 1.6 + r() * 1.4, 10)); }
  parts.push(back);
  /* stand: front plate with the name, back plate, top plate with a slot */
  const SW = W + 16, SH = 30, D = n * t + 26;
  parts.push({name:"S1", outer:rrect(-SW / 2, 0, SW, SH, 4), holes:[], t, pos:[0, -SH, 13], mat:"wood", engrave:o.text ? {text:o.text, x:0, y:SH / 2, size:Math.min(16, SW * 1.25 / Math.max(4, o.text.length))} : null});
  parts.push({name:"S2", outer:rrect(-SW / 2, 0, SW, SH, 4), holes:[circle(SW / 2 - 14, 10, 3.5, 14)], t, pos:[0, -SH, -(n * t) - 13 + t], mat:"wood"});
  parts.push({name:"S3", outer:rect(-SW / 2, -D / 2, SW, D), holes:[rect(-W / 2 - .3, -(n * t) / 2 - .3, W + .6, n * t + .6)], t, pos:[0, 0, -(n * t) / 2 + t], rot:[PI / 2, 0, 0], mat:"wood", flat:true});
  const glow = {warm:0xffb35c, moon:0xbcd6ff, rose:0xff9ab8, mint:0x9fffd6}[o.light] || 0xffb35c;
  return {parts, extras:[], light:{color:glow, pos:[0, ac * .7, -(frames - .5) * t]}, size:{w:SW, h:H + SH, d:D}, cam:{y:H * .48, dist:H * 2.4}};
}

/* ======================= CAR: side profiles glued side by side ======================= */
const CARS = {
  /* x 0..1 (front → back), y 0..1 (bottom → roof) along the top; wheels: [x, r factor] */
  sedan:{h:.36, top:[[0, .22], [0, .42], [.05, .5], [.24, .55], [.34, .9], [.66, .92], [.78, .56], [.97, .5], [1, .4], [1, .22]], win:[[.36, .58], [.48, .58], [.48, .84], [.38, .84]], win2:[[.52, .58], [.73, .58], [.65, .84], [.52, .86]], wh:[.2, .8]},
  jeep:{h:.46, top:[[0, .2], [0, .52], [.04, .56], [.28, .58], [.32, .95], [.96, .96], [1, .9], [1, .2]], win:[[.35, .62], [.55, .62], [.55, .88], [.36, .88]], win2:[[.6, .62], [.92, .62], [.92, .88], [.6, .88]], wh:[.2, .78]},
  bus:{h:.42, top:[[0, .18], [0, .8], [.04, .95], [.96, .96], [1, .9], [1, .18]], win:[[.06, .58], [.22, .58], [.22, .86], [.06, .86]], win2:[[.27, .58], [.95, .58], [.95, .86], [.27, .86]], wh:[.18, .8], panes:3},
  race:{h:.26, top:[[0, .25], [0, .38], [.12, .45], [.4, .55], [.5, .95], [.62, .95], [.68, .62], [.92, .7], [1, .95], [1, .25]], win:[[.47, .62], [.58, .62], [.58, .86], [.5, .86]], win2:null, wh:[.2, .8]}
};
function car(o){
  if(o.type === "fire") return fire(o);
  const t = +o.ply || 3, L = o.L, P = CARS[o.type] || CARS.sedan, H = L * P.h, n = o.layers, wr = H * ({S:.26, M:.32, L:.4}[o.wheels] || .32);
  const by = wr * .55;                      /* body bottom above the axle line */
  const top = P.top.map(([x, y]) => [x * L, by + y * H]);
  const ra = wr + 3;                        /* wheel arches */
  const bottom = [];
  const cx = P.wh.map(x => x * L).sort((a, b) => b - a);
  bottom.push([L, by]);
  cx.forEach(c => { arc(c, by, ra, 0, PI, 16).forEach(p => bottom.push(p)); });   /* arches over the wheels */
  /* front-bottom → along the roof line → rear-bottom → back along the floor with the arches */
  const outer = smooth([[0, by], ...top, [L, by], ...bottom.slice(1)], 1);
  const winA = P.win && scale(P.win, L, H, 0, by), winB = P.win2 && scale(P.win2, L, H, 0, by);
  const parts = [];
  for(let k = 0; k < n; k++){
    const outerLayer = k === 0 || k === n - 1;
    const holes = [];
    if(outerLayer){ winA && holes.push(smooth(winA, 1)); if(winB){ if(P.panes){ const [x0, y0] = winB[0], x1 = winB[1][0], y1 = winB[2][1], w = (x1 - x0) / P.panes; for(let i = 0; i < P.panes; i++) holes.push(rrect(x0 + i * w + 1.5, y0, w - 3, y1 - y0, 2)); } else holes.push(smooth(winB, 1)); } }
    cx.forEach(c => holes.push(circle(c, by, 2.6, 12)));   /* axle holes */
    parts.push({name:"C" + (k + 1), outer, holes, t, pos:[-L / 2, 0, (k - (n - 1) / 2) * t - t / 2], mat:"wood",
      engrave:o.text && k === n - 1 ? {text:o.text, x:L * .5, y:by + H * .32, size:Math.min(14, L * .55 / Math.max(4, o.text.length))} : null});
  }
  /* wheels: two discs each side, a hub ring engraved */
  const zW = n * t / 2 + 1.2;
  cx.forEach((c, i) => [-1, 1].forEach(s => {
    for(let j = 0; j < 2; j++) parts.push({name:"W" + (i + 1) + (s < 0 ? "a" : "b") + (j + 1), outer:circle(0, 0, wr, 40), holes:[circle(0, 0, 2.6, 12)], t, pos:[c - L / 2, by, s * (zW + j * t) + (s < 0 ? -t : 0)], mat:"wheel", hub:true});
  }));
  const extras = cx.map(c => ({type:"axle", x:c - L / 2, y:by, len:n * t + 4 * t + 6, r:2.5}));
  return {parts, extras, light:null, size:{w:L, h:by + H, d:n * t + 4 * t + 2}, cam:{y:(by + H) * .45, dist:L * 2.2}};
}

/* ======================= PLYWOOD MECHANISMS (shared with studio-kits.js as STM.mech) =======================
   Plywood only, no round dowels. A shaft is a strip of one ply (AXW × t): parts fixed on it (wheels, hubs, a ladder) have a
   rectangular hole the strip fits tightly, and it turns in round holes (diameter = the strip's diagonal + play) of the body.
   A hinge is the box-lid hinge: a 5 mm × t tongue of the moving plate goes into a round hole of the fixed plate and turns there. */
const AXW = 6, TONGUE = 5, WOOD = 4, LID_H = [-PI / 2, 0, 0];
const shaftR = (t, w) => Math.hypot(w || AXW, t) / 2 + .3;
const tongueR = t => Math.hypot(TONGUE, t) / 2 + .25;
const knuckleR = t => tongueR(t) + WOOD;                                /* ≥ 4 mm of wood round every round hole */
const hingeOff = t => Math.max(2.5 * t, tongueR(t) + WOOD);             /* how deep a hinged plate sits behind the edge it closes */
const shaftHole = (t, w) => rect(-(w || AXW) / 2, -t / 2, w || AXW, t);
/* a shaft strip along Z through (x, y), ±zEnd; an H plate (local x, −z), thickness +y */
const shaft = (name, x, y, zEnd, t, move, w) => ({name, outer:rect(x - (w || AXW) / 2, -zEnd, w || AXW, 2 * zEnd), holes:[], t, pos:[0, y - t / 2, 0], rot:LID_H, mat:"wood2", move});
const area = p => { let a = 0; for(let i = 0; i < p.length; i++){ const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };
const PCL = () => window.polygonClipping;
/* polygon-clipping result → the outer ring of its biggest piece, without the closing point */
const biggest = mp => { let best = null, ba = 0; (mp || []).forEach(pg => { const r = pg[0].slice(0, -1), a = Math.abs(area(r)); if(a > ba){ ba = a; best = r; } }); return best; };
/* clean a ring for the clipper: no near-duplicate points, no points on a straight run */
function clean(poly){
  let p = poly.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]);
  for(let pass = 0; pass < 3; pass++){
    const q = [];
    p.forEach(pt => { const l = q[q.length - 1]; if(!l || Math.hypot(pt[0] - l[0], pt[1] - l[1]) > .05) q.push(pt); });
    while(q.length > 3 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) <= .05) q.pop();
    p = q.filter((b, i) => { const a = q[(i - 1 + q.length) % q.length], c = q[(i + 1) % q.length];
      return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 1e-3 * Math.hypot(c[0] - a[0], c[1] - a[1]); });
  }
  return p;
}
const clip = (op, ps, fb) => { const P = PCL(); if(!P) return fb; try { const r = biggest(P[op](...ps.map(q => [clean(q)]))); return r ? clean(r) : fb; } catch(e){ return fb; } };
const union = (...ps) => clip("union", ps, ps[0]);
const cut = (a, b) => clip("difference", [a, b], a);
const meet = (a, b) => clip("intersection", [a, b], null);
/* move every edge of a polygon inward by d (mitred corners); small d only */
function inset(poly, d){
  const p = poly.filter((q, i) => { const r = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > 1e-6; });
  const sg = area(p) > 0 ? 1 : -1, n = p.length;
  return p.map((q, i) => {
    const a = p[(i - 1 + n) % n], b = p[(i + 1) % n];
    const e1 = [q[0] - a[0], q[1] - a[1]], e2 = [b[0] - q[0], b[1] - q[1]], l1 = Math.hypot(...e1), l2 = Math.hypot(...e2);
    const n1 = [-e1[1] / l1 * sg, e1[0] / l1 * sg], n2 = [-e2[1] / l2 * sg, e2[0] / l2 * sg], k = Math.max(.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [q[0] + (n1[0] + n2[0]) * d / k, q[1] + (n1[1] + n2[1]) * d / k];
  });
}
/* where a vertical line x meets a polygon's edges: the y values */
const ysAt = (poly, x) => { const ys = []; for(let i = 0; i < poly.length; i++){ const a = poly[i], b = poly[(i + 1) % poly.length];
  if(a[0] !== b[0] && (a[0] - x) * (b[0] - x) <= 0) ys.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); else if(a[0] === x) ys.push(a[1]); } return ys; };
/* lowest or highest y of a polygon over x0..x1 (sampled) */
const spanY = (poly, x0, x1, f) => { let v = f === "min" ? Infinity : -Infinity; for(let x = x0; x <= x1 + 1e-9; x += .25){ const ys = ysAt(poly, x); if(ys.length) v = f === "min" ? Math.min(v, ...ys) : Math.max(v, ...ys); } return v; };
/* where knuckle slots may go in a side panel: above the floor and the outline's bottom, below the plates under its top */
function sideLimits(outline, floorTop, t){
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
  /* the outline's top and bottom edges (vertical ends left out): an edge is on top if nothing of the outline is above its middle */
  const edges = outline.map((a, i) => [a, outline[(i + 1) % outline.length]]).filter(([a, b]) => Math.abs(b[0] - a[0]) > 1e-6);
  const side = f => edges.filter(([a, b]) => { const xm = (a[0] + b[0]) / 2, ym = (a[1] + b[1]) / 2, ys = ysAt(outline, xm); return Math.abs((f > 0 ? Math.max(...ys) : Math.min(...ys)) - ym) < 1e-6; });
  const topE = side(1), botE = side(-1);
  const far = (x0, x1, y, D, es) => { for(let x = x0; x <= x1 + 1e-9; x += .5) for(const [a, b] of es) if(segD([x, y], a, b) < D) return false; return true; };
  /* the slot's bottom edge: 4 mm over the floor slots and the outline's bottom */
  const lo = (x0, x1) => { let v = floorTop + WOOD; for(let x = x0; x <= x1; x += .5){ const ys = ysAt(outline, x); if(ys.length) v = Math.max(v, Math.min(...ys) + WOOD); }
    for(let n = 0; n < 200 && !far(x0, x1, v, WOOD, botE); n++) v += .25; return v; };
  /* the slot's top edge: clear of the plates under the top edge (they take 2t) and 4 mm of wood, measured square to the edge */
  const hi = (x0, x1) => { const D = Math.max(t, WOOD) + t + WOOD; let v = Infinity; for(let x = x0; x <= x1; x += .5){ const ys = ysAt(outline, x); if(ys.length) v = Math.min(v, Math.max(...ys) - D); }
    for(let n = 0; n < 400 && !far(x0, x1, v, D, topE); n++) v -= .25; return v; };
  return {lo, hi, floor:floorTop};
}
/* a polygon shrunk by d (the wood that must stay round a window): the polygon minus a band d wide along its edges */
function erode(poly, d){
  const P = PCL(); if(!P) return inset(poly, d);
  poly = clean(poly);
  const bands = poly.map((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * d, ny = (b[0] - a[0]) / l * d;
    return [[[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]]; });
  poly.forEach(([x, y]) => bands.push([circle(x, y, d, 12)]));
  try { const r = biggest(P.difference([poly], ...bands)); return r ? clean(r) : null; } catch(e){ return null; }
}
/* holes trimmed so that WOOD mm of the part stays round them (windows near an edge) */
function keepIn(outer, holes){ const k = erode(outer, WOOD); return k ? holes.map(h => meet(h, k)).filter(h => h && Math.abs(area(h)) > 4) : holes; }
/* a side door hinged near its front edge xh. Owner (Dec 15): «петли ненадёжные и не в стиле машины — никогда так не делай»:
   no small round knuckles sticking out of the side any more. The hinge holes are in two long RAILS along the side — a rain
   gutter over the door and a running board under it — each pressed into a long closed slot of the side panel (4 mm of wood
   between the slot and the opening), so it is held along its whole length and its grain runs along it: it cannot break off.
   The door has a tongue up and a tongue down that turn in the rails' round holes. Assembly: door into the opening, then each
   rail pushed OUT from inside the car through its slot: the hole has a mouth on the inner side as wide as the tongue, so the
   closed door's tongue slips in; a flange inside stops the rail flush, the press fit holds it; once the door turns, the
   tongue cannot leave the round hole.
   o: {hole (the opening in the right side panel), xh, t, hw, lim (sideLimits), win, marks, key, name, Lf, mx, mxMarks, parts, moves}.
   Pushes both doors and four rails; returns the hole to cut in the right side panel (opening + tongue notches + rail slots). */
function hingeDoor1(o){
  /* an opening cut away to nothing (a tiny model) has no door — and no endless walk from an infinite edge (L 130 jeep froze) */
  if(!o.hole || o.hole.length < 3 || !isFinite(o.xh)) return null;
  const {t, hw, xh, lim, parts, moves} = o, rT = tongueR(t), rk = knuckleR(t), xa = xh - .4 - rk, zc = hw - t / 2, big = 1e4;
  const k0 = xa - rk, k1 = xa + rk, FP = FIT_PRESS, out = rk - t / 2, FL = 3, EXT = 0;
  /* room for a hinged door: else the door is only engraved on the side (the caller gets null) */
  if(lim.hi(k0, k1) - t - 1 - (lim.lo(k0, k1) + t + 1) < 6)return null;
  /* keep wood over the floor slots and under the plates of the top edge, all along the opening */
  let h = cut(o.hole, rect(-big, -big, 2 * big, big + lim.floor + WOOD));
  const xs = o.hole.map(p => p[0]), xl = Math.min(...xs) - 1, xr = Math.max(...xs) + 1, top = [], bot = [];
  for(let x = xl; x <= xr + 1e-9; x += 1){ top.push([x, lim.hi(x, x)]); bot.push([x, lim.lo(x, x)]); }
  if(top.every(p => isFinite(p[1]))) h = cut(h, [...top, [xr, big], [xl, big]]);
  if(bot.every(p => isFinite(p[1]))) h = cut(h, [[xl, -big], [xr, -big], ...bot.reverse()]);
  /* each rail sits 4 mm of side wood above (below) the opening at the hinge and runs back along the door as far as the opening
     stays 4 mm away and the roof plates (floor) leave room — to 6 mm behind the door; at least 12 mm behind the hinge, there
     the opening is cut lower (higher) if it has to be */
  const ox0 = Math.min(...h.map(p => p[0])), LMIN = 12;
  const hiH = lim.hi(k0, k1), loH = lim.lo(k0, k1);
  let kT = spanY(h, k0, k1, "max") + WOOD;
  if(kT + t > hiH){ kT = hiH - t; h = cut(h, rect(k0 - 1, kT - WOOD, 2 * rk + 2, big)); }
  let kB = spanY(h, k0, k1, "min") - WOOD - t;
  if(kB < loH){ kB = loH; h = cut(h, rect(-big, -big, 2 * big, big + kB + t + WOOD)); }   /* the door's bottom comes up along its whole width */
  const walk = (ok, dir, lim0) => { let x = dir < 0 ? k0 : k1; while(dir < 0 ? x - 1 >= lim0 : x + 1 <= lim0){ if(!ok(dir < 0 ? x - 1 : x + 1)) break; x += dir; } return x; };
  /* the side's other holes (windows, other doors, slots): every rail slot keeps 4 mm of wood from them */
  const avoid = (o.avoid || []).map(q => { const xs = q.map(p => p[0]), ys = q.map(p => p[1]); return {q, x0:Math.min(...xs), x1:Math.max(...xs), y0:Math.min(...ys), y1:Math.max(...ys)}; });
  const WG = WOOD - .15, free = (x, y) => avoid.every(a => x + .5 + WG < a.x0 || x - .5 - WG > a.x1 || y + t + WG < a.y0 || y - WG > a.y1 || !meet(a.q, rect(x - .5 - WG, y - WG, 1 + 2 * WG, t + 2 * WG)));
  const okT = x => spanY(h, x - .5, x + .5, "max") <= kT - WOOD + 1e-6 && lim.hi(x - .5, x + .5) >= kT + t - 1e-6 && free(x, kT);
  const okB = x => spanY(h, x - .5, x + .5, "min") >= kB + t + WOOD - 1e-6 && lim.lo(x - .5, x + .5) <= kB + 1e-6 && free(x, kB);
  /* a rail: back along the door as far as it fits (to 6 mm behind it), else forward of the hinge; at least LMIN beyond the hinge */
  const span = (ok, cutF) => {
    const a = walk(ok, -1, ox0 - EXT);
    if(k0 - a >= LMIN - 1e-6) return [a, k1];
    const a2 = k0 - LMIN; if(cutF(a2)) return [a2, k1];
    const b = walk(ok, 1, Math.min(k1 + LMIN - (k0 - a), o.xMax !== undefined ? o.xMax - 2.5 : 1e9));   /* last: forward of the hinge, into the pillar (never into a plate across, o.xMax) */
    return (k0 - a) + (b - k1) >= LMIN - 1e-6 ? [a, b] : null;
  };
  /* a rail too near another hole moves down (the top one) or up (the bottom one) as far as the door keeps 6 mm at the hinge */
  { const kT0 = kT, kB0 = kB, gapOk = () => kT - WOOD - (kB + t + WOOD) >= 6;
    while(![k0, xa, k1].every(x => free(x, kT)) && (kT -= .5, gapOk()));
    while(![k0, xa, k1].every(x => free(x, kB)) && (kB += .5, gapOk()));
    if(!gapOk() || ![k0, xa, k1].every(x => free(x, kT) && free(x, kB))) return null;
    if(kT < kT0) h = cut(h, rect(k0 - 1, kT - WOOD, 2 * rk + 2, big));
    if(kB > kB0) h = cut(h, rect(-big, -big, 2 * big, big + kB + t + WOOD)); }
  const sT = span(okT, a2 => { const hv = lim.hi(a2, k0); if(hv < kT + t - 1e-6){ kT = hv - t; h = cut(h, rect(-big, kT - WOOD, 2 * big, big)); } if(![a2, (a2 + k0) / 2, xa].every(x => free(x, kT))) return false; h = cut(h, rect(a2 - 1, kT - WOOD, k1 - a2 + 2, big)); return true; });
  const sB = span(okB, a2 => { const lv = lim.lo(a2, k0); if(lv > kB + 1e-6){ kB = lv; h = cut(h, rect(-big, -big, 2 * big, big + kB + t + WOOD)); } if(![a2, (a2 + k0) / 2, xa].every(x => free(x, kB)))return false; h = cut(h, rect(a2 - 1, -big, k1 - a2 + 2, big + kB + t + WOOD)); return true; });
  if(!sT || !sB)return null;
  const [rT0, rT1] = sT, [rB0, rB1] = sB;
  /* the rails' flanges (2.5 mm beyond their ends, inside the body) keep clear of the plates across the body (o.xMin … o.xMax) */
  if(o.xMax !== undefined && Math.max(rT1, rB1) + 2.5 > o.xMax) return null;
  if(o.xMin !== undefined && Math.min(rT0, rB0) - 2.5 < o.xMin) return null;
  if(!h || Math.abs(area(h)) < 100 || spanY(h, xa - 3, xa + 3, "max") - spanY(h, xa - 3, xa + 3, "min") < 6) return null;
  const topH = spanY(h, xa - 3, xa + 3, "max"), botL = spanY(h, xa - 3, xa + 3, "min");
  const sideHole = union(h, rect(xa - 3, topH - 1, 6, kT - topH + 1.1), rect(rT0, kT + FP, rT1 - rT0, t - 2 * FP),
    rect(xa - 3, kB + t - .1, 6, botL - kB - t + 1.1), rect(rB0, kB + FP, rB1 - rB0, t - 2 * FP));
  const door = inset(h, .4);
  const topT = spanY(h, xa - 2.5, xa + 2.5, "min"), botT = spanY(h, xa - 2.5, xa + 2.5, "max");
  const outer = union(door, rect(xa - 2.5, topT - 2, 5, kT + t - topT + 2), rect(xa - 2.5, kB, 5, botT + 2 - kB));
  /* the door and its tongues must lie in the side's cut-out (a door squeezed too small leaves its tongues in the wood: no door) */
  { const P = PCL(), rg = q => [...q, q[0]]; if(P){ const st = P.difference([rg(outer)], [rg(sideHole)]); if(st.some(pg => Math.abs(area(pg[0].slice(0, -1))) > .5)) return null; } }
  const inner = erode(door, WOOD), win = o.win && inner ? meet(o.win, inner) : null;
  const {key, Lf, mx, mxMarks, marks} = o, nm = o.name;
  const kr = o.keyR || key + "r", kl = o.keyL || key + "l";
  parts.push({name:nm + "r", outer, holes:win ? [win] : [], t, pos:[0, 0, hw - t], mat:"wood", marks, move:kr});
  parts.push({name:nm + "l", outer:mx(outer, Lf), holes:win ? [mx(win, Lf)] : [], t, pos:[Lf, 0, -hw + t], rot:[0, PI, 0], mat:"wood", marks:mxMarks(marks, Lf), move:kl});
  /* a rail in (x, z) of the right side: the band through the slot and out, the flange inside, the round hole with its mouth */
  const zi = hw - t, rr = Math.min(2.5, out - .3);
  /* the mouth runs out through the inner edge of the ear (KDFit, Dec 15: it stopped inside the ear, so the hole was a closed
     inner hole and got lost — the rail had no hole at all) */
  const mz = Math.min(zi - FL, zc - rk) - 1;
  const holeXZ = union(circle(xa, zc, rT, 20), rect(xa - TONGUE / 2 - .15, mz, TONGUE + .3, zc - mz));
  const railOf = (rx0, rx1) => cut(union(rrect(rx0, zi, rx1 - rx0, t + out, rr), rect(rx0 - 2.5, zi - FL, rx1 - rx0 + 5, FL + .01), circle(xa, zc, rk, 28)), holeXZ);
  const loc = (pts, sg) => pts.map(([x, z]) => [x, -sg * z]);
  [[kT, "t", rT0, rT1], [kB, "b", rB0, rB1]].forEach(([y, w, rx0, rx1]) => [1, -1].forEach(sg => {
    const ln = w === "t" ? [{k:"line", pts:loc([[rx0 + 3, hw + out * .5], [k0 - 3, hw + out * .5]], sg), lw:.4}]
      : Array.from({length:Math.max(0, Math.floor((k0 - rx0 - 6) / 4))}, (_, i) => ({k:"line", pts:loc([[rx0 + 4 + i * 4, hw + 1.2], [rx0 + 4 + i * 4, hw + out - 1.2]], sg), lw:.35}));
    parts.push({name:"K" + nm + w + (sg > 0 ? "r" : "l"), outer:loc(railOf(rx0, rx1), sg), holes:[], t, pos:[0, y, 0], rot:LID_H, mat:"wood2", marks:ln, sharp:true, after:sg > 0 ? kr : kl});
  }));
  moves[kr] = {origin:[xa, 0, zc], axis:"y", open:1.15};
  moves[kl] = {origin:[xa, 0, -zc], axis:"y", open:-1.15};
  return sideHole;
}
/* the door hinged at its front edge or at its rear edge (the same hinge seen in a mirror), whichever leaves the bigger door:
   under a sloping windscreen the front hinge has no room, the rear edge often has */
function hingeDoor(o){
  if(!o.hole || o.hole.length < 3) return null;
  const run = (mir) => {
    const Lf = o.Lf, m = pts => pts.map(([x, y]) => [Lf - x, y]), parts = [], moves = {};
    const q = mir ? Object.assign({}, o, {hole:m(o.hole), xh:Lf - Math.min(...o.hole.map(p => p[0])), win:o.win ? m(o.win) : null, marks:o.mxMarks(o.marks || [], Lf),
      lim:{floor:o.lim.floor, hi:(x0, x1) => o.lim.hi(Lf - x1, Lf - x0), lo:(x0, x1) => o.lim.lo(Lf - x1, Lf - x0)}, avoid:(o.avoid || []).map(m), parts, moves,
      xMax:o.xMin !== undefined ? Lf - o.xMin : undefined, xMin:o.xMax !== undefined ? Lf - o.xMax : undefined})
      : Object.assign({}, o, {parts, moves});
    let hole = null; try { hole = hingeDoor1(q); } catch(e){ hole = null; }
    if(!hole) return null;
    if(mir){
      hole = m(hole);
      parts.forEach(p => { p.outer = m(p.outer); p.holes = (p.holes || []).map(m); if(p.marks) p.marks = o.mxMarks(p.marks, Lf); });
      Object.values(moves).forEach(v => { v.origin = [Lf - v.origin[0], v.origin[1], v.origin[2]]; v.open = -v.open; });
    }
    const d = parts.find(p => p.name === o.name + "r");
    return {hole, parts, moves, a:d ? Math.abs(area(d.outer)) : 0};
  };
  const f = run(false);
  /* the rear hinge may move forward too (walls of the cab stand behind many doors) */
  let r = null;
  if(o.Lf !== undefined && o.mx && o.mxMarks){
    const x0 = Math.min(...o.hole.map(p => p[0])), h0 = o.hole;
    for(let dx = 0; dx <= 12; dx += 1.5){
      const hh = dx ? cut(h0, rect(-1e4, -1e4, 1e4 + x0 + dx, 2e4)) : h0; if(!hh || hh.length < 3) continue;
      if(r && Math.abs(area(hh)) + 80 <= r.a + 1) break;            /* smaller from here on: no bigger door can come */
      o.hole = hh; const q = run(true); o.hole = h0;
      if(q && (!r || q.a > r.a + 1)) r = q;
    }
  }
  const b = f && r ? (r.a > f.a * 1.15 ? r : f) : f || r;
  if(!b) return null;
  o.parts.push(...b.parts); Object.assign(o.moves, b.moves);
  return b.hole;
}
/* THE STANDARD ROTATING JOINT (the owner's standard, CLAUDE.md): a shaft of plywood strips along Z through (x, y);
   at every bearing plate a round HUB (a disc with the shaft's rectangular cut-out, pressed on the shaft) turns in a round hole of
   the plate (hub radius + FIT_TURN); a bigger round RETAINER (hole + ≥ WOOD, same cut-out) sits on the shaft on one side of the plate,
   the wheel (or the caller's own part) closes the other side. 1 strip (AXW × t) for small hubs, 2 strips face to face
   (AXW2 × 2t) from HUB_BIG up. GLUE-FREE: every rectangular cut-out is drawn FIT_PRESS per side under the strip size, so after the
   kerf the hub, retainer and wheel are a press fit and hold by friction (a strip 6–8 mm wide has no room for a key slot with 4 mm of wood).
   o: {name, key, x, y, t, hubR, strips, w, gap (.5 mm between plate and retainer/wheel), fit (= FIT_PRESS), bearings:[{z, ret:±1, wheel:{r | outer, layers, mat, marks, name}}], z0, z1, moves}
     z = the bearing plate's pos z (the plate fills z..z+t); ret = the side of the plate the retainer goes (default: towards z = 0),
     the wheel goes on the other side; z0/z1 stretch the shaft (default: flush with the outermost part).
   → {parts (shaft strips, hubs, retainers, wheels; all move with key), hole (cut it in every bearing plate), plateR (the plate
     needs wood to this radius round (x, y)), move:{key, spec} (also written to o.moves), hubR, holeR, retR, strips, w, cutout, z0, z1} */
/* fits for 3 mm plywood (mm): KERF = the beam's cut width (≈ .15; each cut edge moves KERF / 2), FIT_PRESS = how much smaller per side
   a hole is drawn than the part that goes into it (press fit, no glue: tabs in slots, hubs on shafts), FIT_TURN = radial play of a
   round part turning in a round hole (drawn; the kerf adds a little more) */
/* across the strip WIDTH both edges of the cut-out are cut, so it needs more: FIT_PRESS_W (docs/plywood-construction.md §0);
   gears turn with less play: FIT_TURN_GEAR; toothpick dowels: Ø TOOTHPICK_D, drawn hole TOOTHPICK_HOLE */
const KERF = .15, FIT_PRESS = .1, FIT_PRESS_W = .175, FIT_TURN = .25, FIT_TURN_GEAR = .075, TOOTHPICK_D = 1.8, TOOTHPICK_HOLE = 1.7, AXW2 = 8, HUB_BIG = 10, PLAY = FIT_TURN;
function axle(o){
  const t = o.t || 3, x = o.x, y = o.y, nm = o.name || "AX", key = o.key || "spin" + nm, g = o.gap === undefined ? .5 : o.gap;
  const n = o.strips || ((o.hubR || 0) >= HUB_BIG ? 2 : 1), w = o.w || (n > 1 ? AXW2 : AXW);
  const hubR = Math.max(o.hubR || 0, Math.hypot(w, n * t) / 2 + WOOD), holeR = hubR + PLAY, retR = Math.max(o.retR || 0, holeR + WOOD);
  const fp = o.fit === undefined ? FIT_PRESS : o.fit, fw = o.fit === undefined ? FIT_PRESS_W : o.fit, cutout = rect(x - w / 2 + fw, y - n * t / 2 + fp, w - 2 * fw, n * t - 2 * fp), parts = [];
  const disc = (name, r, z, extra) => parts.push(Object.assign({name, outer:circle(x, y, r, Math.max(28, Math.ceil(r * 2.4))), holes:[cutout.map(q => q.slice())], t, pos:[0, 0, z], mat:"wood2", move:key, sharp:true}, extra));
  (o.bearings || []).forEach((b, i) => {
    const s = b.ret || (b.z + t / 2 > 0 ? -1 : 1), id = nm + (i + 1);
    disc(id + "h", hubR, b.z);
    disc(id + "r", retR, s < 0 ? b.z - g - t : b.z + t + g, {marks:[{k:"circle", x, y, r:retR - 1.6, lw:.5}]});
    const wh = b.wheel; if(!wh) return;
    for(let j = 0; j < (wh.layers || 1); j++){
      const z = s < 0 ? b.z + t + g + j * t : b.z - g - t - j * t;
      parts.push({name:(wh.name || id + "w") + (j + 1), outer:wh.outer ? wh.outer.map(q => q.slice()) : circle(x, y, wh.r, Math.max(32, Math.ceil(wh.r * 1.5))), holes:[cutout.map(q => q.slice())],
        t, pos:[0, 0, z], mat:wh.mat || "wheel", marks:wh.marks, move:key, sharp:!wh.outer});
    }
  });
  let z0 = Infinity, z1 = -Infinity; parts.forEach(p => { z0 = Math.min(z0, p.pos[2]); z1 = Math.max(z1, p.pos[2] + t); });
  if(o.z0 !== undefined) z0 = Math.min(z0, o.z0); if(o.z1 !== undefined) z1 = Math.max(z1, o.z1);
  if(!isFinite(z0)){ z0 = -10; z1 = 10; }
  for(let j = 0; j < n; j++) parts.push({name:nm + "s" + (j + 1), outer:rect(x - w / 2, -z1, w, z1 - z0), holes:[], t, pos:[0, y - n * t / 2 + j * t, 0], rot:LID_H, mat:"wood2", move:key, sharp:true});
  const spec = {origin:[x, y, 0], axis:"z", spin:true};
  if(o.moves) o.moves[key] = spec;
  return {parts, hole:circle(x, y, holeR, Math.max(28, Math.ceil(holeR * 2.4))), plateR:holeR + WOOD, move:{key, spec}, hubR, holeR, retR, strips:n, w, cutout, z0, z1};
}
/* A SHAFT WITHOUT GUESSWORK (owner, Dec 28: «на одном валу две детальки, а между ними никаких ни ограничителей, ни фиксаторов, то есть наугад нужно выставлять»; «деталька 155 в воздухе висит»).
   seat(model, names, opt): takes the finished parts of a kit, finds what sits on each shaft strip `names` (4 corners, w × t) and in what it turns, then
     1. every bare round hole the strip turns in gets a round hub (name HU<strip>-<plate>) pressed on the strip; the hole and the wood round it grow with it;
     2. opt.stop = also a bigger stop disc (HS…) right outside each hub (two plates, wheels far outside them);
     opt.home = {strip:number of parts before the widest place}, opt.skip = plates it only passes, opt.gap = air between hub and stop, opt.fw / fp = the holes drawn smaller
     3. the strip gets steps of .6 mm a side: every part is pushed on up to a step or to the neighbour that is already there, the holes follow the width.
   The widest place («home») is where the fewest steps are needed: in the middle, or a head at one end. → the widths, for tests */
const HUBW = 2, STEP = .6;
/* three.js: order «XYZ» = Rx·Ry·Rz, «ZYX» = Rz·Ry·Rx (as KDFit.partMat, which is not loaded everywhere a kit is built) */
const matOf = p => { const [a, b, c] = p.rot || [0, 0, 0], C = Math.cos, S = Math.sin, X = {X:[[1, 0, 0], [0, C(a), -S(a)], [0, S(a), C(a)]], Y:[[C(b), 0, S(b)], [0, 1, 0], [-S(b), 0, C(b)]], Z:[[C(c), -S(c), 0], [S(c), C(c), 0], [0, 0, 1]]};
  return (p.rotOrder || "XYZ").split("").map(k => X[k]).reduce((A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]))); };
function seat(m, names, opt){
  const P = m.parts, PC = PCL(); opt = opt || {}; if(!PC) return;
  names.forEach(nm => { const A = P.find(p => p.name === nm); if(!A || A.outer.length !== 4) return; const t = A.t || 3, MA = matOf(A);
    const xs = A.outer.map(q => q[0]), ys = A.outer.map(q => q[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], k = b[2] - b[0] > b[3] - b[1] ? 0 : 1, w0 = b[3 - k] - b[1 - k], mid = (b[3 - k] + b[1 - k]) / 2;
    const dir = [0, 1, 2].map(r => MA[r][k]), wide = [0, 1, 2].map(r => MA[r][1 - k]), at = s => [0, 1, 2].map(r => A.pos[r] + dir[r] * s + wide[r] * mid + MA[r][2] * t / 2);
    const own = (B, M, w) => { const d = w.map((x, r) => x - B.pos[r]); return [0, 1, 2].map(r => M[0][r] * d[0] + M[1][r] * d[1] + M[2][r] * d[2]); };
    let it = [];
    P.forEach(B => { if(B === A || B.bend || opt.skip && opt.skip.test(B.name)) return; const M = matOf(B), n = [0, 1, 2].map(r => M[r][2]), c = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2]; if(Math.abs(c) < .99) return;
      const q0 = own(B, M, at(0)), tb = B.t || 3, s = (tb / 2 - q0[2]) / c, q = own(B, M, at(s)); if(s < b[k] || s > b[2 + k]) return;
      const h = (B.holes || []).findIndex(h => { const hx = h.map(v => v[0]), hy = h.map(v => v[1]), cx = (Math.min(...hx) + Math.max(...hx)) / 2, cy = (Math.min(...hy) + Math.max(...hy)) / 2; return Math.hypot(cx - q[0], cy - q[1]) < .3 && Math.max(...hx) - Math.min(...hx) < w0 + 6; }); if(h < 0) return;
      const u = [0, 1].map(j => M[0][j] * wide[0] + M[1][j] * wide[1] + M[2][j] * wide[2]);   /* the wide side of the strip as this plate sees it */
      B.holes = B.holes.slice();   /* twin plates may share one list of holes */
      it.push({B, h, q, u, s0:s - tb / 2, s1:s + tb / 2, turn:B.holes[h].length > 9}); });
    it.sort((x, y) => x.s0 - y.s0); if(!it.length) return;
    /* the stop discs outside two plates whose wheels stand far away: the hub lies .3 mm further out, so the discs never pinch the plates */
    /* a hub beside a part it turns with, 0.75–1.2 mm away: it goes up to that part (2 mm of it stay in the plate), so the two are one stack */
    it.forEach((i, j) => { if(!i.turn) return; const p = it[j - 1], q = it[j + 1], a = p && !p.turn ? i.s0 - p.s1 : 9, z = q && !q.turn ? q.s0 - i.s1 : 9, near = v => v > (opt.near || .75) && v <= 1.21; if(near(z)){ if(!near(a) || z <= a){ i.s0 += z; i.s1 += z; return; } } if(near(a)){ i.s0 -= a; i.s1 -= a; } });
    let L = it.slice(); if(opt.stop){ const T = it.filter(i => i.turn), a = T[0], z = T[T.length - 1]; if(T.length === 2) [[a, -1], [z, 1]].forEach(([i, sg]) => { const next = it[it.indexOf(i) + sg], room = !next ? 99 : sg > 0 ? next.s0 - i.s1 : i.s0 - next.s1; const G = opt.gap || 0; if(room < G + t + .6) return; i.s0 += sg * .3; i.s1 += sg * .3; L.push({disc:true, near:i, s0:sg > 0 ? i.s1 + G : i.s0 - G - t, s1:sg > 0 ? i.s1 + G + t : i.s0 - G}); }); L.sort((x, y) => x.s0 - y.s0); }
    const n = L.length, touch = (i, j) => { const g = L[Math.max(i, j)].s0 - L[Math.min(i, j)].s1; return g < (L[i].turn ? .75 : .06); }, lev = g => { const v = new Array(n).fill(0); let a = 0, z = 0; for(let i = g; i < n; i++){ if(i === g || !touch(i, i - 1)) a++; v[i] = -a; } for(let i = g - 1; i >= 0; i--){ if(i === g - 1 || !touch(i, i + 1)) z++; v[i] = -z; } for(let i = 0; i < n; i++) v[i] += i < g ? z : a; return {v, top:Math.max(a, z)}; };
    let best = null; for(let g = 0; g <= n; g++){ const l = lev(g), len = g && g < n ? L[g].s0 - L[g - 1].s1 : 2; if(len < 1) continue; const cost = (len < 1.5 ? 12 : 0) + l.top * 10 - Math.min(len, 6) * .5 + (!opt.home || opt.home[nm] === undefined || opt.home[nm] === g ? 0 : 1e3); if(!best || cost < best.cost) best = Object.assign(l, {g, cost}); }
    const top = w0 + 2 * STEP * best.top, W = i => w0 + 2 * STEP * best.v[i], g = best.g;
    /* the strip: from the left end to the right end, the width changes at the inner face of each part that needs a step */
    let e0 = b[k], e1 = b[2 + k]; if(g === 0) e0 = Math.min(e0, L[0].s0 - (opt.end || 2)); if(g === n) e1 = Math.max(e1, L[n - 1].s1 + (opt.end || 2));
    const run = []; let s = e0; for(let i = 0; i < g; i++) if(i === g - 1 || W(i) !== W(i + 1)){ run.push([s, L[i].s1, W(i)]); s = L[i].s1; } const right = []; let z = e1; for(let i = n - 1; i >= g; i--) if(i === g || W(i) !== W(i - 1)){ right.unshift([L[i].s0, z, W(i)]); z = L[i].s0; } run.push([s, z, top], ...right);
    const pt = (v, y) => k ? [mid + y, v] : [v, mid + y], lo = [], hi = []; run.forEach(([p, q, w]) => { lo.push(pt(p, -w / 2), pt(q, -w / 2)); hi.unshift(pt(q, w / 2), pt(p, w / 2)); }); A.outer = lo.concat(hi); if(k) A.outer.reverse(); A.steps = run;
    /* polygon-clipping trips over points that almost coincide («Unable to complete output ring»): whole 1/1000 mm, and a disc a hair smaller if it still does */
    const joinDisc = (rs, q, R) => { const cl = r => { const o = r.map(v => v.map(x => Math.round(x * 1e3) / 1e3)); return [...o, o[0]]; }; for(let k = 0; ; k++){ try{ return PC.union([cl(rs[0]), ...rs.slice(1).map(cl)], [cl(circle(q[0], q[1], R - k * .017, 36 + k))]); }catch(x){ if(k > 7) throw x; } } };
    const rectAt = (c, u, w) => { const y = [-u[1], u[0]], o = (a, d) => [c[0] + u[0] * a + y[0] * d, c[1] + u[1] * a + y[1] * d]; return [o(-w / 2 + fw, -t / 2 + fp), o(w / 2 - fw, -t / 2 + fp), o(w / 2 - fw, t / 2 - fp), o(-w / 2 + fw, t / 2 - fp)]; };
    const extra = [], fw = opt.fw || 0, fp = opt.fp || 0;
    L.forEach((i, j) => { const w = W(j); if(i.disc) return; if(!i.turn){ i.B.holes[i.h] = rectAt(i.q, i.u, w); return; }
      const rh = Math.hypot(w, t) / 2 + HUBW, rr = rh + FIT_TURN, B = i.B; i.rr = rr;
      /* wood round the bigger hole: 2.5 mm, less only where a slot is near; a window beside it gives way */
      const cl = p => [...p, p[0]], old = B.holes[i.h], rest = B.holes.filter(h => h !== old), slots = rest.filter(h => h.length < 9 || Math.max(...h.map(p => p[0])) - Math.min(...h.map(p => p[0])) < 14.5), d = Math.min(...slots.map(h => Math.min(...h.map((a, y) => { const c = h[(y + 1) % h.length], dx = c[0] - a[0], dy = c[1] - a[1], f = Math.max(0, Math.min(1, ((i.q[0] - a[0]) * dx + (i.q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * f - i.q[0], a[1] + dy * f - i.q[1]); }))), 1e9);
      const R = Math.min(rr + (opt.wood || 2.5), d - .05), wins = rest.filter(h => !slots.includes(h));
      if(R > rr){ const u = joinDisc([B.outer, ...wins], i.q, R).sort((x, y) => Math.abs(area(y[0])) - Math.abs(area(x[0])))[0]; B.outer = clean(u[0].slice(0, -1)); B.holes = [...u.slice(1).map(h => h.slice(0, -1)).filter(h => Math.abs(area(h)) > 12), ...slots]; } else B.holes = rest;
      B.holes.push(circle(i.q[0], i.q[1], rr, 32));
    });
    const like = (nm2, i, r, s0) => { /* a disc on the strip: lies like the first plate of the shaft */
      const R = i.B, M = matOf(R), c = M[0][2] * dir[0] + M[1][2] * dir[1] + M[2][2] * dir[2], w = W(L.indexOf(i.me || i)), p = at(c > 0 ? s0 : s0 + t); return Object.assign({name:nm2, outer:circle(0, 0, r, 32), holes:[rectAt([0, 0], i.u, w)], t, pos:p, rot:R.rot, mat:"wood2", move:A.move, sharp:true}, R.rotOrder ? {rotOrder:R.rotOrder} : {}, A.seq !== undefined ? {seq:A.seq} : {}, A.stage ? {stage:A.stage} : {}, A.unit ? {unit:A.unit} : {}, A.axle ? {axle:A.axle} : {}); };
    L.forEach(i => { if(!i.turn) return; const no = "-" + i.B.name; extra.push(like("HU" + nm + no, i, i.rr - FIT_TURN, i.s0)); const d = L.find(q => q.near === i); if(d) extra.push(like("HS" + nm + no, Object.assign({}, i, {me:d}), i.rr + HUBW, d.s0)); });
    /* part.along = the order on the shaft, from the home place outwards (kd-plan.js: parts of one rank follow it) */
    L.forEach((i, j) => { const p = i.disc ? extra.find(p => p.name === "HS" + nm + "-" + i.near.B.name) : i.turn ? extra.find(p => p.name === "HU" + nm + "-" + i.B.name) : i.B; p.along = j >= g ? j - g + 1 : n - j; }); A.along = 0;
    P.splice(P.indexOf(A) + 1, 0, ...extra); });
}
/* a stop disc (on a small car also the hub, .3 mm outside its plate) that reaches up into the floor plate over it: an open notch from the floor's edge (rot = LID_H plates, stops of seat()) */
function stopRoom(parts, floor){
  const F = parts.find(p => p.name === floor), PC = PCL(); if(!F) return;
  [/^HS/, /^HU/].forEach((re, hub) => parts.filter(p => re.test(p.name)).forEach(p => { const R = Math.max(...p.outer.map(q => Math.hypot(...q))) + (hub ? .2 : .5), dy = F.pos[1] - p.pos[1], zm = p.pos[2] + (p.t || 3) / 2; if(dy >= R || dy < 0) return;
    const w = Math.sqrt(R * R - dy * dy) + .4, z = Math.abs(zm) - (hub ? 0 : (p.t || 3) / 2 + .4), x = p.pos[0], gap = zm > 0 ? rect(x - w, -z - 60, 2 * w, 60) : rect(x - w, z, 2 * w, 60);
    if(!hub || !PC){ F.outer = cut(F.outer, gap); return; }
    const cl = q => [...q, q[0]], u = PC.difference([cl(F.outer), ...F.holes.map(cl)], [cl(gap)]).sort((a, b) => Math.abs(area(b[0])) - Math.abs(area(a[0])))[0]; F.outer = clean(u[0].slice(0, -1)); F.holes = u.slice(1).map(q => q.slice(0, -1)); }));   /* the notch runs into the slot of the bracket */
}
/* ROUNDED CORNERS: fillet the convex corners of an outer contour with radius r. A corner is left square when an edge next to it
   is shorter than max(3r, 8 mm) (tabs, finger joints, shaft ends, polygonised arcs), when it hardly turns (< 12°), or when the
   fillet would bring the outline closer than WOOD to a hole (or another vertex) that was not that close before. Holes never change.
   round(poly, r, holes?) → a new ring (the input is not touched); r ≤ 0 or a bad result → a copy of poly. */
function round(poly, r, holes){
  if(!(r > 0) || !poly || poly.length < 3) return poly ? poly.map(q => q.slice()) : poly;
  const p = poly.filter((q, i) => { const s = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - s[0], q[1] - s[1]) > 1e-6; }), n = p.length;
  if(n < 3) return poly.map(q => q.slice());
  const sg = area(p) > 0 ? 1 : -1, minL = Math.max(3 * r, 8), hp = [].concat(...(holes || []));
  const sd = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l)); return Math.hypot(q[0] - a[0] - k * dx, q[1] - a[1] - k * dy); };
  const inTri = (q, a, b, c) => { const s1 = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), s2 = (c[0] - b[0]) * (q[1] - b[1]) - (c[1] - b[1]) * (q[0] - b[0]), s3 = (a[0] - c[0]) * (q[1] - c[1]) - (a[1] - c[1]) * (q[0] - c[0]); return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0); };
  const out = [];
  for(let i = 0; i < n; i++){
    const a = p[(i - 1 + n) % n], q = p[i], b = p[(i + 1) % n];
    const e1 = [q[0] - a[0], q[1] - a[1]], e2 = [b[0] - q[0], b[1] - q[1]], l1 = Math.hypot(...e1), l2 = Math.hypot(...e2);
    const cr = (e1[0] * e2[1] - e1[1] * e2[0]) * sg, phi = Math.acos(Math.max(-1, Math.min(1, (e1[0] * e2[0] + e1[1] * e2[1]) / (l1 * l2))));
    let arcPts = null;
    if(cr > 0 && l1 >= minL && l2 >= minL && phi > .21 && phi < PI - .05){
      const u1 = [e1[0] / l1, e1[1] / l1], u2 = [e2[0] / l2, e2[1] / l2], nn = [-u1[1] * sg, u1[0] * sg];   /* nn: inward normal of edge 1 */
      for(let rr = Math.min(r, .4 * Math.min(l1, l2) / Math.tan(phi / 2)); rr >= r * .3 && !arcPts; rr *= .6){
        const d = rr * Math.tan(phi / 2), A = [q[0] - u1[0] * d, q[1] - u1[1] * d], B = [q[0] + u2[0] * d, q[1] + u2[1] * d], C = [A[0] + nn[0] * rr, A[1] + nn[1] * rr];
        const a0 = Math.atan2(A[1] - C[1], A[0] - C[0]), k = Math.max(2, Math.ceil(phi / (PI / 12))), pts = [];
        for(let j = 0; j <= k; j++){ const an = a0 + sg * phi * j / k; pts.push([C[0] + rr * Math.cos(an), C[1] + rr * Math.sin(an)]); }
        if(pts.some(v => !isFinite(v[0]) || !isFinite(v[1]))) break;
        /* nothing (hole or other part of the outline) may lie in the cut-off corner or get closer than WOOD to the new arc */
        const R2 = d + WOOD + 1, bad = v => Math.hypot(v[0] - q[0], v[1] - q[1]) < R2 && (inTri(v, A, q, B) ||
          pts.some((s, j) => j && sd(v, pts[j - 1], s) < WOOD - 1e-6 && sd(v, pts[j - 1], s) < Math.min(sd(v, a, q), sd(v, q, b)) - 1e-6));
        if(hp.some(bad) || p.some((v, j) => j !== i && j !== (i + 1) % n && j !== (i - 1 + n) % n && Math.hypot(v[0] - q[0], v[1] - q[1]) < R2 && inTri(v, A, q, B))) continue;
        arcPts = pts;
      }
    }
    if(arcPts) out.push(...arcPts); else out.push(q.slice());
  }
  return out.every(v => isFinite(v[0]) && isFinite(v[1])) && out.length >= 3 ? out : poly.map(q => q.slice());
}
/* BRAND: every kit carries a small engraved «karlo_design» (owner, Dec 2026) — on the biggest part that has a free spot: the text box
   stays inside the outline, ≥ 1.5 mm from the edge, from every hole and from the other engraving; 3.2 mm letters (2.6 mm if tight). */
const BRAND = "karlo_design";
/* ENGRAVING NEVER RUNS OUT OF ITS PART (owner, Dec 29 2026, the fighter: «гравировочка выходит за контуры»), every kit: what crosses the outline is cut off EDGE mm inside it.
   Lines and rings are cut into the pieces that lie on wood, filled shapes are cut along the outline, words get smaller. A mark that fits is not touched. Test: node tests/kits/marks.cjs */
function onWood(m){
  const EDGE = .5, inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const far = (P, x, y) => { let d = 1e9; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[j], dx = P[i][0] - a[0], dy = P[i][1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy)); } return d; };
  const box = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [[a, b], [c, b], [c, d], [a, d]]; };
  const ringsOf = k => k.k === "circle" || k.k === "shield" ? [Array.from({length:48}, (_, i) => [k.x + k.r * Math.cos(i * Math.PI / 24), k.y + k.r * Math.sin(i * Math.PI / 24)])] : k.k === "rect" ? [[[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]]] : k.k === "rings" ? k.rings : k.pts ? [k.pts] : [];
  const word = (k, size) => { const G = window.KDGlyphs && KDGlyphs.rings(k.text, k.x, k.y, size), w = size * .31 * String(k.text).length, h = size * .36; return G && G.length ? box([].concat(...G)) : [[k.x - w, k.y - h], [k.x + w, k.y - h], [k.x + w, k.y + h], [k.x - w, k.y + h]]; };
  /* the points of a path, at most 1 mm apart */
  const walk = (R, open) => { const o = []; R.forEach((a, i) => { if(open && i === R.length - 1){ o.push(a); return; } const b = R[(i + 1) % R.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for(let q = 0; q < n; q++) o.push([a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]); }); return o; };
  const fits = (P, R, open) => walk(R, open).every(([x, y]) => inP(P, x, y) || far(P, x, y) < .02);
  const pieces = (P, R, open) => { const N = open ? R : R.concat([R[0]]), out = []; let cur = null; const ok = q => inP(P, q[0], q[1]) && far(P, q[0], q[1]) >= EDGE;
    for(let i = 0; i + 1 < N.length; i++){ const a = N[i], b = N[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4)), at = q => [a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]; for(let q = i ? 1 : 0; q <= n; q++){ const v = at(q); if(ok(v)){ if(!cur) out.push(cur = [v]); else if(q === n || !ok(at(q + 1))) cur.push(v); } else cur = null; } }
    if(!open && out.length > 1 && ok(N[0])) out[0] = out.pop().concat(out[0].slice(1));   /* a ring starts in the middle of a piece */
    return out.filter(L => L.length > 1 && L.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) : 0), 0) >= 1.2); };
  (m && m.parts || []).forEach(p => { const P = p.outer; if(!P || P.length < 3) return;
    const small = k => { for(let v = k.size; v >= k.size * .45; v *= .92) if(fits(P, word(k, v))) return v === k.size ? k : Object.assign({}, k, {size:v}); return null; };
    if(p.engrave && !fits(P, word(p.engrave, p.engrave.size))) p.engrave = small(p.engrave) || p.engrave;
    if(!p.marks || !p.marks.length) return; let hit = false;
    const out = p.marks.flatMap(k => { if(k.k === "text"){ const q = small(k); if(q === k) return [k]; hit = true; return q ? [q] : []; }
      const R = ringsOf(k), open = k.k === "line"; if(!R.length || R.every(r => fits(P, r, open))) return [k]; hit = true; const add = Object.assign({}, k.lw ? {lw:k.lw} : {}, k.ink ? {ink:k.ink} : {});
      if(k.fill && !open){ const PC = PCL(); if(!PC) return []; const cl = r => r.concat([r[0]]); let g = []; try{ g = PC.intersection([cl(P)], k.k === "rings" ? PC.xor(...R.map(r => [cl(r)])) : [cl(R[0])]); }catch(e){} return g.map(q => ({k:"rings", rings:q.map(r => r.slice(0, -1)), fill:k.fill, ...add})); }
      return R.flatMap(r => pieces(P, r, open)).map(pts => ({k:"line", lw:.6, ...add, pts})); });
    if(hit) p.marks = out; });
  return m;
}
function brand(m){
  if(!m || !m.parts || m.brand === false || m.parts.some(p => (p.marks || []).some(k => k.brand))) return m;
  const inside = (pt, poly) => { let c = false; for(let i = 0, j = poly.length - 1; i < poly.length; j = i++){ const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const bb = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; pts.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
  const markBox = k => k.k === "circle" || k.k === "shield" ? [k.x - k.r, k.y - k.r, k.x + k.r, k.y + k.r] : k.k === "rect" ? [k.x, k.y, k.x + k.w, k.y + k.h]
    : k.k === "text" ? [k.x - k.size * .35 * String(k.text).length, k.y - k.size * .7, k.x + k.size * .35 * String(k.text).length, k.y + k.size * .7]
    : k.k === "rings" ? bb([].concat(...k.rings)) : k.pts ? bb(k.pts) : null;
  const order = m.parts.map((p, i) => [i, Math.abs(area(p.outer || []))]).filter(([i]) => !m.parts[i].noBrand).sort((a, b) => b[1] - a[1]).slice(0, 6);
  for(const size of [3.2, 2.6]) for(const [i] of order){
    const p = m.parts[i], [x0, y0, x1, y1] = bb(p.outer), w = size * .62 * BRAND.length, h = size * 1.2, M = 1.5;
    const busy = (p.holes || []).map(bb).concat((p.marks || []).map(markBox).filter(Boolean), p.engrave ? [markBox({k:"text", ...p.engrave})] : []);
    const cx = (x0 + x1) / 2; let best = null;
    for(let y = y0 + h / 2 + M; y <= y1 - h / 2 - M; y += 1.5) for(let x = x0 + w / 2 + M; x <= x1 - w / 2 - M; x += 1.5){
      const L = x - w / 2, R = x + w / 2, B = y - h / 2, T = y + h / 2;
      if(busy.some(([a, b, c, d]) => a < R + M && c > L - M && b < T + M && d > B - M)) continue;
      const ring = [[L - M, B - M], [R + M, B - M], [R + M, T + M], [L - M, T + M], [x, B - M], [x, T + M], [L - M, y], [R + M, y]];
      if(!ring.every(q => inside(q, p.outer)) || [B, y, T].some(v => { for(let u = L; u <= R; u += 1) if(!inside([u, v], p.outer)) return true; return false; }) /* an open slot between the corners */) continue;
      if((p.holes || []).some(hh => hh.some(q => q[0] > L - M && q[0] < R + M && q[1] > B - M && q[1] < T + M))) continue;
      const sc = Math.abs(x - cx) + .6 * (y - y0); if(!best || sc < best.sc) best = {x, y, sc};
    }
    if(best){ p.marks = (p.marks || []).concat([{k:"text", text:BRAND, x:best.x, y:best.y, size, brand:true}]); return m; }
  }
  return m;
}
/* the studio's default fillet for a part: 3 mm, smaller on small parts (≈ 8 % of the short side, ≥ 1 mm) */
const roundR = p => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.outer.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); return Math.min(3, Math.max(1, Math.min(x1 - x0, y1 - y0) * .08)); };
/* every part of a built model gets rounded outer corners, unless part.sharp; part.round = its own radius */
function finish(m){
  (m && m.parts || []).forEach(p => {
    if(p.sharp || !p.outer || p.outer.length < 3 || p.rounded) return;
    p.outer = round(p.outer, p.round !== undefined ? p.round : roundR(p), p.holes); p.rounded = true;
  });
  return m;
}
const mech = {KERF, FIT_PRESS, FIT_PRESS_W, FIT_TURN, FIT_TURN_GEAR, TOOTHPICK_D, TOOTHPICK_HOLE, AXW, AXW2, HUB_BIG, PLAY, TONGUE, WOOD, erode, keepIn, shaftR, tongueR, knuckleR, hingeOff, shaftHole, shaft, axle, seat, stopRoom, round, roundR, finish, union, cut, meet, inset, ysAt, spanY, sideLimits, hingeDoor, area};

/* ======================= FIRE TRUCK: a plywood box on tabs and slots, like the box and key holder builders =======================
   Model mm: X along the truck (0 = rear, front at Lf), Y up, Z across (+Z = right side).
   Every plate that meets a side panel goes through it with tabs, so the tab ends show on the sides, as on a real laser-cut kit.
   Moving parts: both cab doors (hinged at the front edge), the rear hatch (hinged at the top), the ladder (lifts on its pivot),
   the wheels (turn on the axles). Engraving (marks): bumper, headlights, grille, roller shutters, door handles, number band. */
function fire(o){
  const t = +o.ply || 3, s = o.L / 200, S = v => v * s;
  const Lf = S(197), W = S(74), hw = W / 2, vh = hw - t;                 /* outer width; plates between the sides are W − 2t */
  const E = Math.max(t, WOOD), dE = E - t;                                /* plates sit E deep in the sides: 4 mm of wood over their slots */
  const yb = S(20), yF = Math.max(S(24), S(20) + WOOD), yD = S(88), yR = S(102), xc = S(134), m = S(3);
  const wr = S(18), ya = S(18), ra = S(22), ax = [S(45), S(160)];          /* wheels, axle height, arches */
  const xd0 = S(150), xd1 = Math.min(S(186), Lf - Math.max(t, WOOD) - t - WOOD), yd0 = S(46), yd1 = S(92);              /* cab door */
  const yL0 = yR - dE + S(4), lad = {x0:S(14), x1:S(178), h:Math.max(S(6), 2 * WOOD), z:S(10)};     /* ladder rails: bottom, length, height, inner half-gap */
  const gap = .4, parts = [], moves = {};
  const R = (x, y, w, h) => rect(x, y, w, h), RR = (x, y, w, h, r) => rrect(x, y, w, h, Math.min(r, w / 2, h / 2));
  const mx = (pts, L) => pts.map(([x, y]) => [L - x, y]);
  const mxMarks = (ms, L) => ms.map(k => Object.assign({}, k, k.pts ? {pts:mx(k.pts, L)} : {}, k.x !== undefined ? {x:L - k.x - (k.k === "rect" ? k.w : 0)} : {}));
  /* a plate with tabs on its two long edges: (a along the plate, b across; tabs reach b = ±(bh + t)) */
  const tabbed = (a0, a1, bh, tabs) => {
    const p = [[a0, -bh]]; tabs.forEach(([u, v]) => p.push([u, -bh], [u, -bh - t], [v, -bh - t], [v, -bh]));
    p.push([a1, -bh], [a1, bh]); [...tabs].reverse().forEach(([u, v]) => p.push([v, bh], [v, bh + t], [u, bh + t], [u, bh]));
    p.push([a0, bh]); return p;
  };
  const swap = pts => pts.map(([a, b]) => [b, a]);

  /* ---- the back plate is the hatch: it sits cOff deep, hinged at its top by two tongues in round holes of the sides ---- */
  const M = mech, cOff = M.hingeOff(t), rT = M.tongueR(t), fx0 = cOff + t / 2 + .5;
  const yHt = yD - E - t - .5, yHa = yHt - M.TONGUE / 2;        /* hatch top, its hinge axis */
  const xT0 = Math.max(S(8), fx0 + 2), xD0 = Math.max(S(14), cOff + rT + 4);

  /* ---- where the plates go through the sides ---- */
  const xT1 = Math.min(xT0 + S(10), ax[0] - ra - WOOD);
  /* the front floor tab: clear of the front arch by WOOD, and of the front plate */
  const xF0 = ax[1] + Math.sqrt(Math.max(0, (ra + WOOD) ** 2 - (yF - yb) ** 2)) + .5, xF1 = Math.min(xF0 + S(6), Lf - E - t - WOOD);
  const tFloor = [...(xT1 - xT0 >= S(6) ? [[xT0, xT1]] : []), [S(80), S(96)], [S(112), S(126)], ...(xF1 - xF0 >= 3 ? [[xF0, xF1]] : [])];
  const tDeck = [[xD0, xD0 + S(12)], [S(60), S(76)], [S(108), S(122)]];
  const tRoof = [[S(144), S(156)], [S(170), S(182)]];
  /* a side slot keeps WOOD from the wheel arches: its bottom is raised, or it is left out */
  const overArch = (x0, x1, y0, y1) => { let u = y0; ax.forEach(c => { const dx = Math.max(0, x0 - c, c - x1), Rr = ra + WOOD; if(dx < Rr) u = Math.max(u, yb + Math.sqrt(Rr * Rr - dx * dx)); }); return y1 - u >= 3 ? [u, y1] : null; };
  const tFront = [[S(30), S(40)], [S(66), S(78)]].map(([u, v]) => overArch(Lf - Math.max(t, WOOD) - t, Lf - Math.max(t, WOOD), u, v)).filter(Boolean), tCab = [[S(32), S(42)], [S(58), S(70)], [yD + S(1), yD + S(5)]].map(([u, v]) => overArch(xc, xc + t, u, v)).filter(Boolean);
  const slots = [
    ...tFloor.map(([u, v]) => R(u, yF, v - u, t)),
    ...tDeck.map(([u, v]) => R(u, yD - E - t, v - u, t)),
    ...tRoof.map(([u, v]) => R(u, yR - E - t, v - u, t)),
    ...tFront.map(([u, v]) => R(Lf - E - t, u, t, v - u)),
    ...tCab.map(([u, v]) => R(xc, u, t, v - u))
  ];

  /* ---- side panels ---- */
  const side = [[0, yb]];
  ax.forEach(c => { side.push([c - ra, yb]); arc(c, yb, ra, PI, 0, 18).forEach(p => side.push(p)); });
  const bTab = Math.max(3, S(3.5));                                        /* the bumper sits on two tabs of the sides */
  side.push([Lf + t, yb], [Lf + t, yb + bTab], [Lf, yb + bTab], [Lf, yR], [xc - Math.max(S(3), WOOD), yR], [xc - Math.max(S(3), WOOD), yD], [0, yD]);
  const door = RR(xd0, yd0, xd1 - xd0, yd1 - yd0, S(4));                   /* (xd1 keeps WOOD from the front slots) */
  const win = [[xd0 + S(4), S(68)], [xd1 - S(4), S(68)], [xd1 - S(4), S(80)], [xd1 - S(11), S(88)], [xd0 + S(4), S(88)]];
  const sideMarks = [];
  /* three roller-shutter compartments on the body */
  [[S(4), S(17)], [S(70), S(28)], [S(101), S(29)]].forEach(([x, w]) => {
    sideMarks.push({k:"rect", x, y:S(44), w, h:S(28), r:S(2)});
    for(let y = S(47.5); y < S(70.5); y += S(3.3)) sideMarks.push({k:"line", pts:[[x + S(1.5), y], [x + w - S(1.5), y]], lw:.35});
    sideMarks.push({k:"rect", x:x + w / 2 - S(4), y:S(45.5), w:S(8), h:S(1.6), r:S(.8), fill:true});
  });
  sideMarks.push({k:"line", pts:[[S(2), S(74)], [xc - S(5), S(74)]], lw:.5}, {k:"line", pts:[[S(2), S(80.5)], [xc - S(5), S(80.5)]], lw:.5});
  sideMarks.push({k:"text", text:o.text || "112", x:S(84), y:S(77.3), size:S(4.8)});
  sideMarks.push({k:"line", pts:[[xc + S(4), S(40)], [Lf - S(3), S(40)]], lw:.5});                  /* the step under the door */
  sideMarks.push({k:"circle", x:Lf - S(6), y:S(60), r:S(2.2)});                                     /* side marker light */
  /* ---- cab doors, hinged near the front edge like the box lid: knuckles with round holes above and below, tongues of the door turn in them ---- */
  const dMarks = [{k:"rect", x:xd0 + S(3), y:S(60), w:S(8), h:S(1.8), r:S(.9), fill:true},
    {k:"shield", x:(xd0 + xd1) / 2, y:S(56), r:S(6.5)}, {k:"line", pts:[[xd0 + S(3), S(66)], [xd1 - S(3), S(66)]], lw:.4}];
  const doorHole = M.hingeDoor({hole:door, xh:xd1, t, hw, lim:M.sideLimits(side, yF + t, t), win, marks:dMarks, key:"door", keyR:"doorR", keyL:"doorL", name:"D", Lf, mx, mxMarks, parts, moves,
    xMax:Lf - E - t - .4, xMin:xc + t + .4});   /* the cab front (FR) and the cab wall (CW) stand across there */
  if(!doorHole) sideMarks.push({k:"poly", pts:door}, {k:"poly", pts:win}, ...dMarks);   /* too small to hinge: the door is engraved */
  const sideHoles = [...slots, ...(doorHole ? [doorHole] : []), circle(cOff, yHa, rT, 20)];
  parts.push({name:"SR", outer:side, holes:sideHoles, t, pos:[0, 0, hw - t], mat:"wood", marks:sideMarks});
  parts.push({name:"SL", outer:mx(side, Lf), holes:sideHoles.map(h => mx(h, Lf)), t, pos:[Lf, 0, -hw + t], rot:[0, PI, 0], mat:"wood", marks:mxMarks(sideMarks, Lf)});

  /* ---- floor, body deck, cab roof: horizontal plates (u = X, v = −Z) ---- */
  const zb = hw - t - Math.max(S(6), 4);                       /* axle brackets hang under the floor, inside the sides */
  const brTab = c => { const hb = Math.max(S(4), M.shaftR(t) + WOOD); return [c - hb, c + hb]; };   /* a wide tab: wood over the axle hole */
  const floorHoles = ax.flatMap(c => { const [u, v] = brTab(c); return [R(u, -zb, v - u, t), R(u, zb - t, v - u, t)]; });
  const H = [-PI / 2, 0, 0];
  parts.push({name:"F", outer:tabbed(fx0, Lf - E - t, vh, tFloor), holes:floorHoles, t, pos:[0, yF, 0], rot:H, mat:"wood"});
  const ttX = S(22), zcr = lad.z + t + .5;                  /* turntable and the ladder cradle */
  parts.push({name:"K", outer:tabbed(m, xc, vh, tDeck), holes:[], t, pos:[0, yD - E - t, 0], rot:H, mat:"wood",
    marks:[{k:"rect", x:S(40), y:-S(20), w:S(84), h:S(40), r:S(2)}, ...Array.from({length:9}, (_, i) => ({k:"line", pts:[[S(44 + i * 9.5), -S(17)], [S(44 + i * 9.5), S(17)]], lw:.35}))]});
  parts.push({name:"R", outer:tabbed(xc + t, Lf - E, vh, tRoof), holes:[], t, pos:[0, yR - E - t, 0], rot:H, mat:"wood"});

  /* ---- front: the cab face with the windscreen; bumper and headlights glued on (u = −Z) ---- */
  const V = [0, PI / 2, 0];
  const fMarks = [
    {k:"rect", x:-S(17), y:S(30), w:S(34), h:S(22), r:S(2)}, ...Array.from({length:7}, (_, i) => ({k:"line", pts:[[-S(13) + i * S(4.33), S(32)], [-S(13) + i * S(4.33), S(50)]], lw:.6})),
    ...[-1, 1].flatMap(sg => [{k:"circle", x:sg * S(26), y:S(42), r:S(8)}, {k:"rect", x:sg * S(26) - S(3), y:S(52), w:S(6), h:S(2.6), r:S(1), fill:true}]),
    {k:"line", pts:[[-S(27), S(58)], [S(27), S(58)]], lw:.45},
    {k:"line", pts:[[-S(18), S(60)], [-S(4), S(64)]], lw:.5}, {k:"line", pts:[[S(4), S(60)], [S(18), S(64)]], lw:.5}   /* wipers */
  ];
  const ws = RR(-S(27), S(62), S(54), S(29), S(4));
  const pick = (x, y) => circle(x, y, TOOTHPICK_HOLE / 2, 12);
  const frO = swap(tabbed(yb, yR - E - t, vh, tFront));
  parts.push({name:"FR", outer:frO, holes:keepIn(frO, [ws]), t, pos:[Lf - E - t, 0, 0], rot:V, mat:"wood", marks:fMarks});
  const bw = hw + Math.max(S(2), 2);
  parts.push({name:"BU", outer:RR(-bw, S(15), 2 * bw, S(12), Math.min(S(3), 2.5)), holes:[R(-hw, yb, t, bTab), R(hw - t, yb, t, bTab)], t, pos:[Lf, 0, 0], rot:V, mat:"wood2",
    marks:[{k:"rect", x:-S(10), y:S(17), w:S(20), h:S(8), r:S(1)}, {k:"text", text:o.text ? o.text.slice(0, 6) : "01", x:0, y:S(21), size:S(5)},
      ...[-1, 1].flatMap(sg => [{k:"circle", x:sg * (bw - S(4)), y:S(21), r:S(1.2), fill:true}, {k:"circle", x:sg * (bw - S(12)), y:S(21), r:S(1.2), fill:true}]),
      {k:"line", pts:[[-bw + S(2), S(25.5)], [bw - S(2), S(25.5)]], lw:.4}]});
  [-1, 1].forEach(sg => parts.push({name:"HL" + (sg < 0 ? "a" : "b"), outer:circle(sg * S(26), S(42), S(6), 32), holes:[pick(sg * S(26), S(42))], t, pos:[Lf - E, 0, 0], rot:V, mat:"wood2",
    marks:[{k:"circle", x:sg * S(26), y:S(42), r:S(4.2)}]}));
  parts.find(p => p.name === "FR").holes.push(pick(-S(26), S(42)), pick(S(26), S(42)));   /* each light on a toothpick through its middle */

  /* ---- back plate with the hatch (u = +Z), the cab wall ---- */
  const B = [0, -PI / 2, 0];
  const hMarks = [...[-1, 1].flatMap(sg => [{k:"circle", x:sg * S(27), y:S(30), r:S(4)}, {k:"circle", x:sg * S(27), y:S(30), r:S(2), fill:true}]), {k:"line", pts:[[-S(32), S(24)], [S(32), S(24)]], lw:.5},
    {k:"rect", x:-S(20), y:S(32), w:S(40), h:S(42), r:S(2)}, {k:"rect", x:-S(6), y:S(35), w:S(12), h:S(2), r:S(1), fill:true}];
  for(let y = S(40); y < S(72); y += S(3.6)) hMarks.push({k:"line", pts:[[-S(18), y], [S(18), y]], lw:.35});
  parts.push({name:"BK", outer:swap(tabbed(yb + .5, yHt, vh, [[yHt - M.TONGUE, yHt]])), holes:[], t, pos:[cOff + t / 2, 0, 0], rot:B, mat:"wood", marks:hMarks, move:"hatch"});
  moves.hatch = {origin:[cOff, yHa, 0], axis:"z", open:-1.6};
  const cw = yR - E - t - (yD + S(3)), cabWin = cw > S(8) ? [RR(-S(14), yD + S(2), S(28), cw - S(2), S(2))] : [];
  const cwO = swap(tabbed(yF + t, yR - E - t, vh, tCab));
  parts.push({name:"CW", outer:cwO, holes:keepIn(cwO, cabWin), t, pos:[xc, 0, 0], rot:V, mat:"wood"});

  /* ---- axle brackets under the floor ---- */
  const rS = M.shaftR(t), abw = Math.max(S(8), rS + WOOD + 2), bb = ya - Math.max(S(8), rS + 4);
  ax.forEach((c, i) => [1, -1].forEach(sg => {
    const [u, v] = brTab(c);
    const out = [[c - abw, bb], [c + abw, bb], [c + abw, yF], [v, yF], [v, yF + t], [u, yF + t], [u, yF], [c - abw, yF]];
    parts.push({name:"AB" + (i + 1) + (sg > 0 ? "r" : "l"), outer:out, holes:[circle(c, ya, rS, 20)], t, pos:[0, 0, sg > 0 ? zb - t : -zb], mat:"wood"});
  }));

  /* ---- wheels: tyre disc + hub disc each side; tread and bolts engraved ---- */
  const tread = [{k:"circle", x:0, y:0, r:wr - S(2.2)}];
  for(let a = 0; a < 24; a++){ const q = a * PI / 12; tread.push({k:"line", pts:[[Math.cos(q) * (wr - S(2.2)), Math.sin(q) * (wr - S(2.2))], [Math.cos(q) * (wr - S(.6)), Math.sin(q) * (wr - S(.6))]], lw:.5}); }
  const hub = [{k:"circle", x:0, y:0, r:S(4.2)}, ...Array.from({length:6}, (_, i) => ({k:"circle", x:Math.cos(i * PI / 3) * S(6.8), y:Math.sin(i * PI / 3) * S(6.8), r:S(.9), fill:true}))];
  ax.forEach((c, i) => [1, -1].forEach(sg => {
    const z0 = hw + 1, key = "a" + (i + 1), rot = sg > 0 ? null : [0, PI, 0];
    parts.push({name:"W" + (i + 1) + (sg > 0 ? "r" : "l"), outer:circle(0, 0, wr, 48), holes:[M.shaftHole(t)], t, pos:[c, ya, sg * z0], rot, mat:"wheel", marks:tread, move:key});
    parts.push({name:"H" + (i + 1) + (sg > 0 ? "r" : "l"), outer:circle(0, 0, Math.max(S(10), Math.hypot(M.AXW, t) / 2 + WOOD), 36), holes:[M.shaftHole(t)], t, pos:[c, ya, sg * (z0 + t)], rot, mat:"wood2", marks:hub, move:key});
    moves[key] = {origin:[c, ya, 0], axis:"z", spin:true};
  }));
  ax.forEach((c, i) => parts.push(M.shaft("AX" + (i + 1), c, ya, hw + 1 + 2 * t + 1.5, t, "a" + (i + 1))));

  /* ---- ladder: turntable, cradle, two rails with rungs through slots ---- */
  const yT = yD - dE, rTT = Math.max(S(14), Math.hypot(S(4), zcr + t) + WOOD), kT = rTT / 14;   /* deck top; the turntable keeps WOOD round the cradle slots */
  parts.push({name:"TT", outer:circle(0, 0, rTT, 40), holes:[-1, 1].map(sg => R(-S(4), sg > 0 ? -zcr - t : zcr, S(8), t)), t, pos:[ttX, yT - t, 0], rot:H, mat:"wood2",
    marks:[{k:"circle", x:0, y:0, r:11.5 * kT}, ...Array.from({length:8}, (_, i) => ({k:"circle", x:Math.cos(i * PI / 4) * 12.7 * kT, y:Math.sin(i * PI / 4) * 12.7 * kT, r:S(.6), fill:true}))]});
  /* the cradle's tabs go through the turntable and the deck: the turntable cannot slide off */
  parts.find(p => p.name === "K").holes.push(...[-1, 1].map(sg => R(ttX - S(4), sg > 0 ? -zcr - t : zcr, S(8), t)));
  const yp = yL0 + lad.h / 2, pw = 4, rP = M.shaftR(t, pw), rC = Math.max(S(8), rP + WOOD), rE = Math.max(lad.h / 2, rP + WOOD);
  const cradle = [[ttX - S(4), yT - 2 * t], [ttX + S(4), yT - 2 * t], [ttX + S(4), yT], [ttX + rC, yT], ...arc(ttX, yp, rC, 0, PI, 14), [ttX - rC, yT], [ttX - S(4), yT]];
  [1, -1].forEach(sg => parts.push({name:"LC" + (sg > 0 ? "r" : "l"), outer:cradle, holes:[circle(ttX, yp, rP, 16)], t, pos:[0, 0, sg > 0 ? zcr : -zcr - t], mat:"wood2"}));
  const rungX = []; for(let x = S(32); x < lad.x1 - S(6); x += S(13)) rungX.push(x);
  const rail = M.union([[lad.x0 + lad.h / 2, yL0], [lad.x1, yL0], [lad.x1, yL0 + lad.h], [lad.x0 + lad.h / 2, yL0 + lad.h], ...arc(lad.x0 + lad.h / 2, yp, lad.h / 2, PI / 2, PI * 1.5, 8)], circle(ttX, yp, rE, 28));
  /* the rungs sit in open notches from the top of the rails (a notch is no hole: no thin wood round it) */
  const nB = yL0 + lad.h / 2, rail2 = rungX.reduce((q, x) => M.cut(q, R(x, nB, t, lad.h + 5)), rail);
  const railHoles = [M.shaftHole(t, pw).map(([x, y]) => [ttX + x, yp + y])];
  [1, -1].forEach(sg => parts.push({name:"LR" + (sg > 0 ? "r" : "l"), outer:rail2, holes:railHoles, t, pos:[0, 0, sg > 0 ? lad.z : -lad.z - t], mat:"wood", move:"ladder"}));
  const rw = lad.z + t + S(1.5);
  rungX.forEach((x, i) => parts.push({name:"LG" + (i + 1), outer:R(-rw, nB, 2 * rw, Math.max(lad.h / 2 + S(1.5), 4)), holes:[], t, pos:[x, 0, 0], rot:V, mat:"wood", move:"ladder"}));
  parts.push(M.shaft("LP", ttX, yp, zcr + t + 1, t, "ladder", pw));
  moves.ladder = {origin:[ttX, yp, 0], axis:"z", open:.62};
  /* ladder rest on the cab roof, the light bar */
  /* (on two tabs in the roof; the light bar on two toothpicks) */
  const roof = parts.find(p => p.name === "R"), lt = [[-S(12), -S(5)], [S(5), S(12)]];
  lt.forEach(([u, v]) => roof.holes.push(R(S(170), u, t, v - u))); [-1, 1].forEach(k => roof.holes.push(pick(S(186), k * S(4.5))));
  parts.push({name:"LS", outer:[[-S(15), yR - E], ...lt.flatMap(([u, v]) => [[u, yR - E], [u, yR - E - t], [v, yR - E - t], [v, yR - E]]), [S(15), yR - E], [S(15), yL0], [S(12), yL0], [S(12), yL0 - S(1.5)], [-S(12), yL0 - S(1.5)], [-S(12), yL0], [-S(15), yL0]], holes:[], t, pos:[S(170), 0, 0], rot:V, mat:"wood2"});
  parts.push({name:"LB1", outer:RR(S(181), -S(17), S(10), S(34), S(2)), holes:[-1, 1].map(k => pick(S(186), k * S(4.5))), t, pos:[0, yR - E, 0], rot:H, mat:"wood2"});
  parts.push({name:"LB2", outer:RR(S(182.5), -S(14), S(7), S(28), S(3)), holes:[-1, 1].map(k => pick(S(186), k * S(4.5))), t, pos:[0, yR - dE, 0], rot:H, mat:"wood2",
    marks:[-1, 0, 1].map(k => ({k:"circle", x:S(186), y:k * S(9), r:S(2.4), fill:k !== 0}))});

  M.seat({parts}, ["AX1", "AX2"], {stop:true, gap:1.7}); M.stopRoom(parts, "F"); M.seat({parts}, ["LP"], {home:{LP:0}});
  return {parts, extras:[], moves, light:null, size:{w:Lf + t, h:yL0 + lad.h, d:2 * (hw + 1 + 2 * t)}, cam:{}};
}

/* ======================= MOTORCYCLE: a wheel-wide core between two side frames ======================= */
const capsule = (x0, y0, x1, y1, r) => { const a = Math.atan2(y1 - y0, x1 - x0); return [...arc(x1, y1, r, a - PI / 2, a + PI / 2, 10), ...arc(x0, y0, r, a + PI / 2, a + PI * 1.5, 10)]; };
const MOTOS = {
  /* body = tank, seat, tail and engine (clear of the wheels); fork: front axle → steering head; arm: rear axle → pivot. Units of L */
  sport:{wh:[[.17, .17], [.83, .17]], fork:[.29, .6], arm:[.58, .33],
    body:[[.3, .34], [.31, .55], [.38, .62], [.48, .63], [.56, .57], [.74, .58], [.86, .64], [.84, .54], [.7, .46], [.6, .42], [.56, .28], [.5, .22], [.38, .22]]},
  chopper:{wh:[[.1, .16], [.86, .16]], fork:[.31, .68], arm:[.62, .3],
    body:[[.36, .3], [.38, .52], [.46, .58], [.56, .55], [.62, .44], [.72, .45], [.76, .6], [.8, .6], [.8, .42], [.7, .34], [.6, .3], [.54, .18], [.4, .18]]},
  cross:{wh:[[.15, .19], [.85, .19]], fork:[.3, .7], arm:[.6, .38],
    body:[[.34, .38], [.36, .6], [.44, .64], [.54, .62], [.58, .66], [.8, .66], [.92, .71], [.88, .6], [.72, .54], [.6, .46], [.56, .32], [.5, .28], [.4, .28]]}
};
function moto(o){
  const t = +o.ply || 3, L = o.L, M = MOTOS[o.type] || MOTOS.sport, s = p => [p[0] * L, p[1] * L];
  const body = smooth(M.body.map(s), 2), parts = [];
  const axles = M.wh.map(([x, r]) => ({x:x * L, y:r * L, r:r * L * .96}));
  const [fx, fy] = s(M.fork), [ax, ay] = s(M.arm), fr = L * .026;
  const fork = capsule(axles[0].x, axles[0].y, fx, fy, fr), arm = capsule(axles[1].x, axles[1].y, ax, ay, fr * 1.1);
  const axleHole = a => circle(a.x, a.y, 2.6, 12);
  const mid = M.body.reduce((a, p) => [a[0] + p[0] / M.body.length, a[1] + p[1] / M.body.length], [0, 0]);
  /* the middle: four layers of the body (as wide as the wheels) */
  for(let k = 0; k < 4; k++) parts.push({name:"K" + (k + 1), outer:body, holes:[], t, pos:[-L / 2, 0, (k - 2) * t], mat:"wood2"});
  /* each side: a body panel, the fork and the swing arm glued on it */
  [1, -1].forEach(sd => {
    const z = sd > 0 ? 2 * t : -3 * t, n = sd > 0 ? "a" : "b";
    parts.push({name:"P" + n, outer:body, holes:[], t, pos:[-L / 2, 0, z], mat:"wood",
      engrave:sd > 0 && o.text ? {text:o.text, x:mid[0] * L, y:mid[1] * L + L * .03, size:Math.min(11, L * .24 / Math.max(3, o.text.length))} : null});
    parts.push({name:"V" + n, outer:fork, holes:[axleHole(axles[0])], t, pos:[-L / 2, 0, z + sd * .02], mat:"wood"});
    parts.push({name:"A" + n, outer:arm, holes:[axleHole(axles[1])], t, pos:[-L / 2, 0, z + sd * .02], mat:"wood"});
  });
  /* wheels between the side frames; the outer discs have spokes cut out */
  axles.forEach((a, i) => {
    for(let k = 0; k < 4; k++){
      const holes = [circle(0, 0, 2.6, 12)];
      if(o.rims === "spokes" && (k === 0 || k === 3)) for(let j = 0; j < 5; j++){ const a0 = j * PI * 2 / 5 + .22, a1 = a0 + PI * 2 / 5 - .44;
        holes.push([...arc(0, 0, a.r * .72, a0, a1, 8), ...arc(0, 0, a.r * .32, a1, a0, 6)]); }
      parts.push({name:"R" + (i + 1) + (k + 1), outer:circle(0, 0, a.r, 44), holes, t, pos:[a.x - L / 2, a.y, (k - 2) * t], mat:"wheel", hub:k === 0 || k === 3});
    }
  });
  /* handlebar across the top of the forks */
  const bw = 6 * t + 24;
  parts.push({name:"H", outer:rrect(-bw / 2, -2.5, bw, 5, 2.5), holes:[], t, pos:[fx - L / 2 - t / 2, fy + fr * .6, 0], rot:[0, PI / 2, 0], mat:"wood2"});
  const extras = axles.map(a => ({type:"axle", x:a.x - L / 2, y:a.y, len:6 * t + 6, r:2.5}));
  const hMax = Math.max(...body.map(p => p[1]), fy + fr + 3);
  return {parts, extras, light:null, size:{w:L, h:hMax, d:Math.max(6 * t, bw)}, cam:{y:hMax * .45, dist:L * 2.1}};
}

/* ======================= shared joinery: slots and mortises ======================= */
/* Kits on Etsy / eBay are held by slots, not glue: two plates cross, each cut half-way (cross-halving),
   or a plate passes through a closed mortise. A slot is exactly as wide as the plywood. */
const yAt = (pts, x) => {
  for(let i = 0; i < pts.length - 1; i++){ const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if(x0 !== x1 && (x - x0) * (x - x1) <= 0) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return pts[0][1];
};
/* replace the stretch of a polyline (ordered by x, either way) between xa and xb with new points */
function splice(pts, xa, xb, mid){
  const inc = pts[pts.length - 1][0] > pts[0][0], out = []; let done = false;
  const seq = inc ? [[xa, yAt(pts, xa)], ...mid, [xb, yAt(pts, xb)]] : [[xb, yAt(pts, xb)], ...mid.slice().reverse(), [xa, yAt(pts, xa)]];
  for(const p of pts){
    if(p[0] > xa - 1e-6 && p[0] < xb + 1e-6){ if(!done){ out.push(...seq); done = true; } continue; }
    if(!done && (inc ? p[0] > xb : p[0] < xa)){ out.push(...seq); done = true; }
    out.push(p);
  }
  return out;
}
/* a slot of width w and depth a cut into an edge at x = c; dir +1 = from the bottom up, −1 = from the top down */
function slot(pts, c, w, a, dir){
  const xa = c - w / 2, xb = c + w / 2, ya = yAt(pts, xa), yb = yAt(pts, xb);
  const edge = dir > 0 ? Math.max(ya, yb) : Math.min(ya, yb), end = edge + dir * a;
  return {pts:splice(pts, xa, xb, [[xa, end], [xb, end]]), edge, end};
}
/* a contour through control points, eased so it is soft but passes exactly through them */
function contour(ctrl, L, H, step){
  const out = [];
  for(let i = 0; i < ctrl.length - 1; i++){
    const x0 = ctrl[i][0] * L, y0 = ctrl[i][1] * H, x1 = ctrl[i + 1][0] * L, y1 = ctrl[i + 1][1] * H, n = Math.max(1, Math.ceil((x1 - x0) / step));
    for(let j = 0; j < n; j++){ const u = j / n, e = u * u * (3 - 2 * u); out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * (.5 * u + .5 * e)]); }
  }
  const l = ctrl[ctrl.length - 1]; out.push([l[0] * L, l[1] * H]); return out;
}
/* a cross plate (stands across the main plate) with a slot from its top: a bar for legs or a rib */
function crossBar(w, yBot, yTop, a, t){
  const s = t / 2;
  return [[-w / 2, yBot], [w / 2, yBot], [w / 2, yTop], [s, yTop], [s, yTop - a], [-s, yTop - a], [-s, yTop], [-w / 2, yTop]];
}
function crossRib(rx, yBot, yTop, a, t){
  const ry = (yTop - yBot) / 2, cy = yBot + ry, d = Math.asin(Math.min(.95, (t / 2) / rx)), pts = [];
  for(let i = 0; i <= 40; i++){ const th = PI / 2 + d + (PI * 2 - 2 * d) * i / 40; pts.push([rx * Math.cos(th), cy + ry * Math.sin(th)]); }
  const yE = cy + ry * Math.cos(d);
  pts.push([t / 2, yE], [t / 2, yTop - a], [-t / 2, yTop - a], [-t / 2, yE]);
  const top = yTop - a - 4, bot = yBot + 4, holes = [];
  if(top - bot > 6 && rx > 9){ const hr = (top - bot) / 2; holes.push(arc(0, (top + bot) / 2, 1, 0, PI * 2, 32).slice(0, -1).map(([x, y]) => [x * (rx - 4), (top + bot) / 2 + (y - (top + bot) / 2) * hr])); }
  return {outer:pts, holes};
}
const star = (cx, cy, R, r, n, rot) => { const p = []; for(let i = 0; i < n * 2; i++){ const a = (rot || PI / 2) + PI * i / n, q = i % 2 ? r : R; p.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } return p; };
const inside = (pts, x, y) => { let c = false; for(let i = 0, j = pts.length - 1; i < pts.length; j = i++){ const [xi, yi] = pts[i], [xj, yj] = pts[j]; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const edgeDist = (pts, x, y) => { let m = 1e9; for(let i = 0, j = pts.length - 1; i < pts.length; j = i++){ const [ax, ay] = pts[j], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)); m = Math.min(m, Math.hypot(x - ax - u * dx, y - ay - u * dy)); } return m; };
const fits = (pts, x, y, r) => inside(pts, x, y) && edgeDist(pts, x, y) > r;

/* ======================= DINOSAUR: a slot-together skeleton ======================= */
/* spine in profile; ribs and leg bars cross it in slots; legs hang on the bars through mortises */
const DINOS = {
  rex:{top:[[0, .3], [.18, .355], [.38, .42], [.52, .415], [.64, .385], [.7, .43], [.77, .5], [.9, .505], [1, .455]],
       bot:[[0, .295], [.18, .31], [.34, .3], [.5, .282], [.62, .3], [.7, .34], [.77, .37], [.85, .385], [.93, .382], [1, .43]],
       legs:[.42], ribs:[.5, .66], eye:[.865, .465], leg:"rex", lw:.08},
  trike:{top:[[0, .2], [.2, .26], [.45, .33], [.62, .32], [.69, .35], [.74, .46], [.8, .39], [.9, .33], [.96, .355], [1, .29]],
       bot:[[0, .19], [.2, .175], [.4, .155], [.6, .155], [.72, .185], [.8, .2], [.9, .22], [1, .26]],
       legs:[.3, .62], ribs:[.37, .55], eye:[.865, .3], leg:"post", lw:.075},
  stego:{top:[[0, .2], [.15, .25], [.3, .33], [.45, .37], [.6, .34], [.75, .27], [.85, .24], [.93, .245], [1, .2]],
       bot:[[0, .19], [.2, .2], [.35, .17], [.55, .17], [.7, .2], [.82, .205], [.93, .18], [1, .19]],
       legs:[.33, .64], ribs:[.4, .57], eye:[.955, .215], leg:"post", lw:.07, plates:true},
  brachio:{top:[[0, .25], [.2, .3], [.4, .38], [.55, .4], [.65, .45], [.75, .62], [.85, .78], [.93, .84], [1, .82]],
       bot:[[0, .24], [.2, .245], [.4, .225], [.55, .24], [.64, .33], [.73, .52], [.83, .7], [.92, .765], [1, .79]],
       legs:[.33, .56], ribs:[.39, .5], eye:[.95, .81], leg:"post", lw:.065}
};
function dino(o){
  const t = +o.ply || 3, L = o.L, D = DINOS[o.type] || DINOS.rex, a = Math.max(5, L * .03), parts = [];
  let top = contour(D.top, L, L, 2), bot = contour(D.bot, L, L, 2);
  if(D.plates){   /* the stegosaurus plates grow out of the spine itself */
    for(let i = 0; i < 6; i++){ const c = L * (.2 + i * .085), w = L * .06, y = yAt(top, c), hh = L * (.055 + .03 * Math.sin(PI * (i + .5) / 6));
      top = splice(top, c - w / 2, c + w / 2, [[c - w * .2, y + hh * .7], [c, y + hh], [c + w * .2, y + hh * .7]]); }
    for(let i = 0; i < 2; i++){ const c = L * (.05 + i * .045), y = yAt(top, c); top = splice(top, c - 3, c + 3, [[c - 2, y + L * .035]]); }
  }
  /* the slots in the spine, from below: legs first, then ribs spread between */
  const rib = o.ribs, xs = D.legs.map(x => ({x:x * L, leg:true}));
  for(let i = 0; i < rib; i++) xs.push({x:L * (D.ribs[0] + (D.ribs[1] - D.ribs[0]) * (rib > 1 ? i / (rib - 1) : .5)), leg:false});
  const joints = xs.map(j => { const s = slot(bot, j.x, t, a, 1); bot = s.pts; return Object.assign(j, {yb:s.edge}); });
  const outer = [...top, ...bot.slice().reverse()];
  const eye = circle(D.eye[0] * L, D.eye[1] * L, Math.max(1.8, L * .011), 16);
  const ex = L * .26, ey = (yAt(top, ex) + yAt(bot, ex)) / 2, es = Math.min(L * .045, (yAt(top, ex) - yAt(bot, ex)) * .55, L * .42 / Math.max(3, (o.text || "").length) * 1.5);
  parts.push({name:"S", outer, holes:[eye], t, pos:[0, 0, -t / 2], mat:"wood", engrave:o.text ? {text:o.text, x:ex, y:ey, size:es} : null});
  const zs = t / 2 + .8, wBar = 2 * (zs + t + 2.5), lh = Math.min(...joints.filter(j => j.leg).map(j => j.yb));
  let n = 0, k = 0, ground = 0;
  joints.forEach(j => {
    if(j.leg){
      n++;
      const hb = Math.min(14, j.yb * .3), yTop = j.yb + 2 * a, yBot = j.yb - hb;
      parts.push({name:"B" + n, outer:crossBar(wBar, yBot, yTop, a, t), holes:[], t, pos:[j.x - t / 2, 0, 0], rot:[0, PI / 2, 0], mat:"wood2"});
      const h = j.yb, w = L * D.lw, up = yTop + 4 - j.yb;
      const shape = D.leg === "rex" && n === 1
        ? [[-w * .9, up], [w * .7, up + 1], [w * 1.1, -h * .05], [w * .35, -h * .38], [w * .55, -h * .82], [w * 1.7, -h * .9], [w * 1.75, -h], [-w * .9, -h], [-w * .55, -h * .86], [-w * .7, -h * .5], [-w * 1.1, -h * .1]]
        : [[-w * .7, up], [w * .7, up], [w * .62, -h * .3], [w * .52, -h * .88], [w * .68, -h], [-w * .68, -h], [-w * .52, -h * .88], [-w * .62, -h * .3]];
      const leg = smooth(shape, 2).map(([x, y]) => [j.x + x, j.yb + y]);
      const lo = Math.min(...leg.map(p => p[1])); leg.forEach(p => { p[1] -= lo - (j.yb - h); });
      ground = j.yb - h;
      const mort = rect(j.x - t / 2 - .05, yBot - .05, t + .1, yTop - yBot + .1);
      parts.push({name:"L" + n + "a", outer:leg, holes:[mort], t, pos:[0, 0, zs], mat:"wood"});
      parts.push({name:"L" + n + "b", outer:leg, holes:[mort], t, pos:[0, 0, -zs - t], mat:"wood"});
    }else{
      k++;
      const depth = Math.min(L * .11, (j.yb - lh * .2) * .6), rx = Math.max(10, L * .065);
      const r = crossRib(rx, j.yb - depth, j.yb + 2 * a, a, t);
      parts.push({name:"R" + k, outer:r.outer, holes:r.holes, t, pos:[j.x - t / 2, 0, 0], rot:[0, PI / 2, 0], mat:"wood2"});
    }
  });
  const hMax = Math.max(...outer.map(p => p[1]));
  return {parts, extras:[], light:null, size:{w:L, h:hMax - ground, d:wBar}, cam:{}};
}

/* ======================= AIRPLANE: wings slide through the body ======================= */
const PLANES = {
  bi:{top:[[0, .27], [.05, .27], [.12, .25], [.16, .15], [.4, .17], [.55, .19], [.7, .2], [.9, .18], [1, .15]],
      bot:[[0, .1], [.2, .1], [.5, .07], [.8, .06], [.95, .08], [1, .1]], wx:.47, c:.2, S:.95, prop:true},
  mono:{top:[[0, .27], [.05, .27], [.12, .25], [.16, .15], [.4, .17], [.55, .2], [.7, .2], [.9, .18], [1, .15]],
      bot:[[0, .1], [.2, .1], [.5, .07], [.8, .06], [.95, .08], [1, .1]], wx:.47, c:.22, S:1.05, prop:true},
  jet:{top:[[0, .12], [.02, .3], [.1, .3], [.22, .15], [.5, .16], [.62, .2], [.7, .215], [.8, .18], [1, .12]],
      bot:[[0, .08], [.3, .07], [.6, .07], [.85, .09], [1, .115]], wx:.3, c:.42, S:.7, prop:false}
};
function plane(o){
  const t = +o.ply || 3, L = o.L, Pp = PLANES[o.type] || PLANES.bi, parts = [], extras = [];
  let top = contour(Pp.top, L, L, 2), bot = contour(Pp.bot, L, L, 2);
  const wx = Pp.wx * L, c = Pp.c * L, S = Pp.S * L, range = (pts, a, b, f) => f(...pts.filter(p => p[0] >= a && p[0] <= b).map(p => p[1]));
  const bMax = range(bot, wx, wx + c, Math.max), tMin = range(top, wx, wx + c, Math.min);
  const wy = o.type === "mono" ? tMin - 3.5 - t : bMax + 3.5;
  const wingShape = Pp.prop ? rrect(wx, -S / 2, c, S, c * .35) : [[wx, -S / 2], [wx + c * .28, -S / 2], [wx + c, -c * .07], [wx + c, c * .07], [wx + c * .28, S / 2], [wx, S / 2]];
  const holes = [rect(wx - .05, wy - .05, c + .1, t + .1)], wingHoles = [], upHoles = [];
  let uy = 0;
  if(o.type === "bi"){
    /* a pylon on top carries the upper wing; two struts stand between the wings */
    uy = Math.max(...top.map(p => p[1])) + L * .07;
    const x0 = wx + c * .1, x1 = wx + c * .9, ta = wx + c * .35, tb = wx + c * .65;
    top = splice(top, x0, x1, [[wx + c * .25, uy], [ta, uy], [ta, uy + t], [tb, uy + t], [tb, uy], [wx + c * .75, uy]]);
    upHoles.push(rect(ta - .05, -t / 2 - .05, tb - ta + .1, t + .1));
    const zs = S * .36, s0 = wx + c * .3, s1 = wx + c * .7, q0 = wx + c * .4, q1 = wx + c * .6;
    const strut = [[s0, wy + t], [q0, wy + t], [q0, wy], [q1, wy], [q1, wy + t], [s1, wy + t], [s1, uy], [q1, uy], [q1, uy + t], [q0, uy + t], [q0, uy], [s0, uy]];
    [zs, -zs].forEach((z, i) => {
      parts.push({name:"T" + (i + 1), outer:strut, holes:[], t, pos:[0, 0, z - t / 2], mat:"wood2"});
      const hz = -z; wingHoles.push(rect(q0 - .05, hz - t / 2 - .05, q1 - q0 + .1, t + .1)); upHoles.push(rect(q0 - .05, hz - t / 2 - .05, q1 - q0 + .1, t + .1));
    });
  }
  /* tail plane through the body */
  const sx = L * .03, sc = L * .1, sy = range(bot, sx, sx + sc, Math.max) + 3, St = S * .38;
  holes.push(rect(sx - .05, sy - .05, sc + .1, t + .1));
  /* landing gear: a bar in a slot under the body, two legs on it, wheels on an axle */
  const gx = wx + c + 6, a = 4;
  const sl = slot(bot, gx, t, a, 1); bot = sl.pts;
  const yb = sl.edge, hb = 9, rw = L * .055, yAx = yb - hb - rw - 3, ground = yAx - rw, zg = L * .07;
  bot = splice(bot, L * .02, L * .1, [[L * .055, ground + rw * .6], [L * .075, ground + rw * .6]]);   /* tail skid */
  parts.push({name:"G", outer:crossBar(2 * (zg + t + 2), yb - hb, yb + 2 * a, a, t), holes:[], t, pos:[gx - t / 2, 0, 0], rot:[0, PI / 2, 0], mat:"wood2"});
  const gTop = yb + 2 * a + 3, legP = [[gx - 8, gTop], [gx + 8, gTop], [gx + 8, yb - hb - 3], ...arc(gx, yAx, 5.5, 0, -PI, 10), [gx - 8, yb - hb - 3]];
  const gHoles = [rect(gx - t / 2 - .05, yb - hb - .05, t + .1, hb + 2 * a + .1), circle(gx, yAx, 2.6, 12)];
  parts.push({name:"GLa", outer:legP, holes:gHoles, t, pos:[0, 0, zg], mat:"wood"}, {name:"GLb", outer:legP, holes:gHoles, t, pos:[0, 0, -zg - t], mat:"wood"});
  [[zg + t + .6], [-zg - 2 * t - .6]].forEach(([z], i) => parts.push({name:"W" + (i + 1), outer:circle(0, 0, rw, 36), holes:[circle(0, 0, 2.6, 12)], t, pos:[gx, yAx, z], mat:"wheel", hub:true}));
  extras.push({type:"axle", x:gx, y:yAx, r:2.5, len:2 * (zg + 2 * t + 3)});
  /* nose: a tab for the propeller */
  const yn = (yAt(top, L) + yAt(bot, L)) / 2, nose = Pp.prop ? [[L, yn + 3], [L + t + 2, yn + 3], [L + t + 2, yn - 3], [L, yn - 3]] : [];
  const cx = wx + c + L * .05, cyT = yAt(top, cx + L * .03);
  holes.push(rrect(cx, cyT - L * .035 - 3, L * .06, L * .035, 3));
  const outer = [...top, ...nose, ...bot.slice().reverse()];
  const ex = L * .3, ey = (yAt(top, ex) + yAt(bot, ex)) / 2, es = Math.min(L * .04, (yAt(top, ex) - yAt(bot, ex)) * .5, L * .3 / Math.max(3, (o.text || "").length) * 1.5);
  parts.unshift({name:"F", outer, holes, t, pos:[0, 0, -t / 2], mat:"wood", engrave:o.text ? {text:o.text, x:ex, y:ey, size:es} : null});
  parts.push({name:"WL", outer:wingShape, holes:wingHoles, t, pos:[0, wy, 0], rot:[-PI / 2, 0, 0], mat:"wood2"});
  if(o.type === "bi") parts.push({name:"WU", outer:wingShape, holes:upHoles, t, pos:[0, uy, 0], rot:[-PI / 2, 0, 0], mat:"wood2"});
  const stab = Pp.prop ? rrect(sx, -St / 2, sc, St, sc * .3) : [[sx, -St / 2], [sx + sc * .4, -St / 2], [sx + sc, -sc * .1], [sx + sc, sc * .1], [sx + sc * .4, St / 2], [sx, St / 2]];
  parts.push({name:"H", outer:stab, holes:[], t, pos:[0, sy, 0], rot:[-PI / 2, 0, 0], mat:"wood2"});
  if(Pp.prop){
    const R = L * .14, hub = 5.5, pr = [];
    for(let i = 0; i < 72; i++){ const th = PI * 2 * i / 72, r = hub + (R - hub) * Math.pow(Math.abs(Math.cos(th)), 7) * (1 + .12 * Math.sin(2 * th)); pr.push([r * Math.sin(th), r * Math.cos(th)]); }
    parts.push({name:"P", outer:pr, holes:[rect(-t / 2 - .05, -3.05, t + .1, 6.1)], t, pos:[L + 1, yn, 0], rot:[0, PI / 2, 0], mat:"wheel"});
  }
  const hMax = Math.max(uy + t, ...outer.map(p => p[1]));
  return {parts, extras, light:null, size:{w:L + 6, h:hMax - ground, d:S}, cam:{}};
}

/* ======================= CHRISTMAS TREE: two halves on a slot, a star on top ======================= */
function tree(o){
  const t = +o.ply || 3, H = o.H, n = o.tiers, W = H * .62, tw = Math.max(t + 10, W * .13), th = H * .1, tier = (H - th) / n, q = 4.5;
  const ys = []; for(let i = 0; i <= n; i++) ys.push(H - i * tier);
  const right = [];
  for(let i = 0; i < n; i++){ const wb = W / 2 * (i + 1) / n; right.push([wb, ys[i + 1]]); if(i < n - 1) right.push([wb * .55 + W / 2 / n * .25, ys[i + 1]]); }
  right.push([tw / 2, ys[n]], [tw / 2, 0]);
  const y3 = H - q * (H - ys[1]) / (W / 2 / n);
  const half = [[q, y3], ...right], left = half.slice().reverse().map(([x, y]) => [-x, y]);
  /* A: slot from the top to the middle; B: slot from the bottom to the middle, plus a post for the star */
  const s = t / 2, ts = 7;
  const A = [...half, ...left, [-s, y3], [-s, H / 2], [s, H / 2], [s, y3]];
  const B = [[q, y3], ...right.slice(0, -1), [tw / 2, 0], [s, 0], [s, H / 2], [-s, H / 2], [-s, 0], ...left.slice(1), [-q, y3]];
  const R = Math.max(14, H * .085), rIn = R * .45, cy = y3 + R * .809 + 1.5;
  const post = cy - rIn + ts;
  B.push([-q, post], [q, post]);
  /* the star with a slot from below, resting on the post */
  const st = star(0, cy, R, rIn, 5), iv = st[5], o4 = st[4], o6 = st[6], yv = iv[1];
  const ed = (p, x) => p[1] + (yv - p[1]) * (x - p[0]) / (0 - p[0]);
  const starP = [...st.slice(0, 5), [-s, ed(o4, -s)], [-s, yv + ts], [s, yv + ts], [s, ed(o6, s)], ...st.slice(6)];
  /* ornaments cut through both halves */
  const holesFor = (outer, mirror) => {
    const hs = [], r = Math.max(4, H * (o.style === "balls" ? .02 : .028));
    for(let i = 0; i < n; i++){
      const rows = i === 0 ? [.3] : tier > r * 6.5 ? [.24, .6] : [.36];
      rows.forEach((f, ri) => {
      const y = ys[i + 1] + tier * f, wb = W / 2 * (i + 1) / n, cnt = Math.max(1, Math.floor(wb / (r * 2.6)));
      for(let j = -cnt; j <= cnt; j++){
        const x = (j + ((mirror ? 1 : 0) + i + ri) % 2 * .5) * r * 2.7;
        if(Math.abs(x) < s + r + 2.5 || !fits(outer, x, y, r + 3)) continue;
        if(o.text && !mirror && i === n - 1 && x > 0 && y < ys[n] + tier * .5) continue;
        hs.push(o.style === "balls" ? circle(x, y, r, 18) : o.style === "stars" ? star(x, y, r, r * .45, 5) : star(x, y, r, r * .5, 6, PI / 2 + (i % 2) * PI / 6));
      }
      });
    }
    return hs;
  };
  const wb = W / 2, es = Math.min(H * .05, wb * .8 / Math.max(3, (o.text || "").length) * 1.5);
  const parts = [
    {name:"A", outer:A, holes:holesFor(A, false), t, pos:[0, 0, -s], mat:"wood", engrave:o.text ? {text:o.text, x:wb * .5, y:ys[n] + tier * .3, size:es} : null},
    {name:"B", outer:B, holes:holesFor(B, true), t, pos:[-s, 0, 0], rot:[0, PI / 2, 0], mat:"wood"},
    {name:"Z", outer:starP, holes:[], t, pos:[0, 0, -s], mat:"wood2"}
  ];
  const glow = {warm:0xffb35c, moon:0xbcd6ff, rose:0xff9ab8, mint:0x9fffd6}[o.light] || 0xffb35c;
  return {parts, extras:[], light:{color:glow, pos:[0, H * .3, 0]}, size:{w:W, h:cy + R, d:W}, cam:{}};
}

/* ---- fit: does part A put wood into one of the parts Bs? The kit inspector's own test (kd-fit.js): A's wood sampled on a grid at
   three depths; a point deeper than m inside B's wood = a clash. Kits use it while they are drawn, to place what turns or opens so
   that it really clears what stands still (opt.T moves A: a turn about an axis, see turn()). ---- */
const fit = (() => {
  const rx = a => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
  const ry = a => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
  const rz = a => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
  const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const app = (M, v) => [0, 1, 2].map(i => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
  const tr = M => [0, 1, 2].map(i => [M[0][i], M[1][i], M[2][i]]);
  const mat = p => { const [a, b, c] = p.rot || [0, 0, 0], R = {X:rx(a), Y:ry(b), Z:rz(c)}, o = (p.rotOrder || "XYZ").split(""); return mul(mul(R[o[0]], R[o[1]]), R[o[2]]); };
  const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [xi, yi] = P[i], [xj, yj] = P[j]; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const edD = (P, x, y) => { let d = 1e9; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [ax, ay] = P[j], [bx, by] = P[i], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)); d = Math.min(d, Math.hypot(x - ax - k * dx, y - ay - k * dy)); } return d; };
  const bb = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
  const wood = (q, x, y, m) => { if(x < q.bb[0] || x > q.bb[2] || y < q.bb[1] || y > q.bb[3] || !inP(q.p.outer, x, y)) return false;
    const hs = q.p.holes || []; for(let i = 0; i < hs.length; i++){ const b = q.hb[i]; if(x >= b[0] - m && x <= b[2] + m && y >= b[1] - m && y <= b[3] + m && (inP(hs[i], x, y) || edD(hs[i], x, y) < m)) return false; }
    return edD(q.p.outer, x, y) >= m; };
  const prep = (p, T) => { let R = mat(p), pos = (p.pos || [0, 0, 0]).slice(); if(T){ R = mul(T.R, R); pos = app(T.R, pos).map((v, i) => v + T.d[i]); }
    const q = {p, R, Ri:tr(R), pos, t:p.t || 3, bb:bb(p.outer), hb:(p.holes || []).map(bb)}, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    [[q.bb[0], q.bb[1]], [q.bb[2], q.bb[1]], [q.bb[0], q.bb[3]], [q.bb[2], q.bb[3]]].forEach(([x, y]) => [0, q.t].forEach(z => { const w = app(R, [x, y, z]);
      for(let i = 0; i < 3; i++){ lo[i] = Math.min(lo[i], w[i] + pos[i]); hi[i] = Math.max(hi[i], w[i] + pos[i]); } }));
    q.lo = lo; q.hi = hi; return q; };
  /* a turn by angle a about the axis through point o along direction v (Rodrigues) → {R, d} */
  const turn = (o, v, a) => { const l = Math.hypot(...v) || 1, [x, y, z] = v.map(c => c / l), c = Math.cos(a), s = Math.sin(a), C = 1 - c;
    const R = [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]], ro = app(R, o);
    return {R, d:[o[0] - ro[0], o[1] - ro[1], o[2] - ro[2]]}; };
  function hit(A, Bs, opt){
    opt = opt || {}; const m = opt.m === undefined ? .22 : opt.m, st = opt.step || 1, a = prep(A, opt.T);
    const bs = Bs.filter(Boolean).map(B => prep(B)).filter(B => [0, 1, 2].every(k => a.lo[k] < B.hi[k] - m && B.lo[k] < a.hi[k] - m));
    if(!bs.length) return null;
    /* the cheap question first (is the point in anybody's bounding box and wood?), the dear one (is it wood of A?) only for the few that pass */
    const R = a.R, P = a.pos, zs = [a.t * .2, a.t * .5, a.t * .8];
    for(let y = a.bb[1] + st / 2; y < a.bb[3]; y += st) for(let x = a.bb[0] + st / 2; x < a.bb[2]; x += st){
      let sure = false;
      const X = R[0][0] * x + R[0][1] * y + P[0], Y = R[1][0] * x + R[1][1] * y + P[1], Z = R[2][0] * x + R[2][1] * y + P[2];
      for(const z of zs){ const w0 = X + R[0][2] * z, w1 = Y + R[1][2] * z, w2 = Z + R[2][2] * z;
        for(const B of bs){ if(w0 < B.lo[0] || w0 > B.hi[0] || w1 < B.lo[1] || w1 > B.hi[1] || w2 < B.lo[2] || w2 > B.hi[2]) continue;
          const l = app(B.Ri, [w0 - B.pos[0], w1 - B.pos[1], w2 - B.pos[2]]);
          if(!(l[2] >= m && l[2] <= B.t - m)) continue;
          if(!sure){ if(!wood(a, x, y, m)) break; sure = true; }
          if(wood(B, l[0], l[1], m)) return B.p; }
      }
    }
    return null;
  }
  /* A turned about (o, v) to every angle of the list: the first part it hits, or null */
  const sweep = (A, Bs, o, v, angles, opt) => { for(const an of angles){ const h = hit(A, Bs, Object.assign({}, opt, {T:an ? turn(o, v, an) : null})); if(h) return h; } return null; };
  return {hit, sweep, turn};
})();

/* ---- a part longer than the 300 × 300 sheet is cut in two across its length and joined again by a DOVETAIL — a puzzle key in the
   plate's own plane, the socket drawn FIT_PRESS smaller (a press fit, no glue). The cut goes where the plate is tall enough for the
   key with 4 mm of wood all round it and crosses no hole, as near the middle as it can; both pieces keep the part's place, moves and
   marks. A part that would need three pieces is left as it is (the kit inspector reports it). ---- */
function sheetSplit(parts, max){
  max = max || 300; const PC = window.polygonClipping; if(!PC) return parts;
  const bx = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
  const ring = P => [...P, P[0]], unring = r => r.slice(0, -1), out = [];
  const D = 7, WN = 8, WH = 13, W = 4, FP = FIT_PRESS;
  parts.forEach(p => {
    const B0 = bx(p.outer); if(Math.max(B0[2] - B0[0], B0[3] - B0[1]) <= max + .01){ out.push(p); return; }
    const along = B0[2] - B0[0] >= B0[3] - B0[1], sw = P => along ? P : P.map(([x, y]) => [y, x]);
    const O = sw(p.outer), Hs = (p.holes || []).map(sw), B = bx(O), HB = Hs.map(bx);
    if(B[2] - B[0] > 2 * max - D - 2 || B[3] - B[1] > max){ out.push(p); return; }
    const lo = B[2] - max + .5, hi = B[0] + max - D - .5, mid = (B[0] + B[2]) / 2, cands = [];
    for(let x = lo; x <= hi; x += .5) cands.push(x);
    cands.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    let done = null;
    for(const xc of cands){
      if(HB.some(b => b[0] - W < xc && b[2] + W > xc)) continue;   /* the cut never crosses a hole */
      const ys = []; O.forEach((a, i) => { const b = O[(i + 1) % O.length]; if((a[0] - xc) * (b[0] - xc) < 0) ys.push(a[1] + (b[1] - a[1]) * (xc - a[0]) / (b[0] - a[0])); });
      ys.sort((a, b) => a - b); if(ys.length !== 2) continue;      /* one straight cut through one piece of wood */
      const yc = (ys[0] + ys[1]) / 2, key = [xc - W, yc - WH / 2 - W, D + 2 * W, WH + 2 * W];
      const R = [[key[0], key[1]], [key[0] + key[2], key[1]], [key[0] + key[2], key[1] + key[3]], [key[0], key[1] + key[3]]];
      if(PC.difference([ring(R)], [ring(O)]).length) continue;      /* 4 mm of wood all round the key */
      if(HB.some(b => b[0] < key[0] + key[2] && b[2] > key[0] && b[1] < key[1] + key[3] && b[3] > key[1])) continue;
      const half = (a, b) => [ring([[a, B[1] - 50], [b, B[1] - 50], [b, B[3] + 50], [a, B[3] + 50]])];
      const tongue = (n, h, d) => [ring([[xc - 1, yc - n / 2], [xc, yc - n / 2], [xc + d, yc - h / 2], [xc + d, yc + h / 2], [xc, yc + n / 2], [xc - 1, yc + n / 2]])];
      const A = PC.union(PC.intersection([ring(O)], half(B[0] - 50, xc)), tongue(WN, WH, D));
      const Bp = PC.difference(PC.intersection([ring(O)], half(xc, B[2] + 50)), tongue(WN - 2 * FP, WH - 2 * FP, D - FP));
      if(A.length !== 1 || Bp.length !== 1) continue;
      done = [A[0], Bp[0]]; done.xc = xc; break;
    }
    if(!done){ out.push(p); return; }
    const xc = done.xc, side = P => { const b = bx(sw(P)); return (b[0] + b[2]) / 2 < xc ? 0 : 1; };
    const mside = m => { const pts = m.pts || [[m.x || 0, m.y || 0]], c = sw(pts).reduce((s, q) => s + q[0], 0) / pts.length; return c < xc ? 0 : 1; };
    done.forEach((pg, k) => out.push(Object.assign({}, p, {name:p.name + (k ? "b" : "a"), outer:sw(unring(pg[0])), holes:[...pg.slice(1).map(r => sw(unring(r))), ...(p.holes || []).filter(h => side(h) === k)],
      marks:(p.marks || []).filter(m => mside(m) === k), engrave:p.engrave && (k === (p.engrave.x != null && sw([[p.engrave.x, p.engrave.y || 0]])[0][0] >= xc ? 1 : 0)) ? p.engrave : null})));
  });
  return out;
}

window.STM = {
  fit, sheetSplit,
  KINDS:{
    lamp:{scene:["mountains", "forest", "sea", "city"], layers:[3, 7, 5], W:[120, 200, 150, 10], light:["warm", "moon", "rose", "mint"], ply:["3", "2"]},
    car:{type:["fire", "sedan", "jeep", "bus", "race"], L:[140, 260, 200, 10], layers:[4, 8, 6], wheels:["S", "M", "L"], ply:["3", "2"]},
    moto:{type:["sport", "chopper", "cross"], L:[120, 220, 170, 10], rims:["spokes", "solid"], ply:["3", "2"]},
    dino:{type:["rex", "trike", "stego", "brachio"], L:[140, 260, 200, 10], ribs:[2, 5, 3], ply:["3", "2"]},
    plane:{type:["bi", "mono", "jet"], L:[140, 260, 200, 10], ply:["3", "2"]},
    tree:{style:["balls", "stars", "snow"], H:[120, 240, 180, 10], tiers:[3, 6, 4], light:["warm", "moon", "rose", "mint"], ply:["3", "2"]}
  },
  /* a field a kit got later: what a design saved before it means (OLD[kind](saved) → fields); missing → the default */
  OLD:{}, fill(kind, saved){ const p = saved || {}, old = this.OLD[kind]; return Object.assign(this.defaults(kind), old ? old(p) : {}, p); },
  defaults(kind){ const K = this.KINDS[kind], o = {}; for(const k in K){ const v = K[k]; o[k] = typeof v[0] === "number" ? v[2] : v[0]; } o.text = ""; return o; },
  /* raw: the kit as drawn; build: + the studio finish (rounded outer corners, see mech.round) — layout, SVG/DXF and 3D all use it */
  raw(kind, o){ const K = window.STK || {}; return (K[kind] ? K[kind] : ({lamp, car, moto, dino, plane, tree}[kind] || lamp))(o); },
  build(kind, o){ const m = brand(onWood(finish(this.raw(kind, o)))); if(m && !m.kind) m.kind = kind; return m; },
  T, fire, mech,
  geo:{arc, circle, rect, rrect, smooth, scale, capsule, star}
};
})();
