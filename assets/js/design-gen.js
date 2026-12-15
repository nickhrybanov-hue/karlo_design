/* Karlo_design — the design generator: new studio kits built from construction methods, not drawn one by one.
   Every kit is cut flat from 3 mm plywood and assembles without glue (docs/plywood-construction.md):
     stand  — a holder (phone, tablet, plate, book, photo): an inclined panel, a ledge and a lip between two cheeks;
     shelf  — a rack on slots (spices, little things): sides, shelves, front rails, a back bar (screw holes for the wall);
     feeder — a bird feeder / bird house: floor, gables, roof panels on the gables' tabs, rims or walls, a perch;
     tray   — a plate / tray: a base and rim rings pressed together on toothpick dowels;
     figure — any of 580 silhouettes (Noto Emoji outlines, assets/data/silhouettes.json): on a stand with slots,
              layered (toothpick dowels) or two crossed profiles.
   Joints: a tab of plate A goes through plate B — the slot is the tab's 3D corners seen along B's normal, FIT_PRESS smaller per side
   (the same rule as studio-house.js), so every slot sits exactly where its tab is.
   Registers STM.KINDS + STK (before studio.js reads them), the builder's texts in 4 languages (window.STUDIO_DICT / STUDIO_OPT),
   ten versions per family for the design search (KDV.add) and window.KDSil = {load, find, ready, get}. */
(() => {
"use strict";
const STM = window.STM; if(!STM || !STM.mech || !window.polygonClipping) return;
const M = STM.mech, PI = Math.PI, FP = M.FIT_PRESS, TH = M.TOOTHPICK_HOLE;
let t = 3;            /* the plywood thickness of the build running now (o.ply: the master's measured sheet, see kd-orders.js) */
const ply = f => o => { t = +(o && o.ply) || 3; try{ return f(o); } finally{ t = 3; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 3D frames (as studio-house.js): a plate's 2D outline (u, v) lies in the plane (ex, ey); thickness along ez ---------- */
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], NX = [-1, 0, 0], NZ = [0, 0, -1];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const frame = (O, ex, ey) => ({O, ex, ey, ez:cross(ex, ey)});
const P3 = (f, u, v, w) => add(f.O, add(mul(f.ex, u), add(mul(f.ey, v), mul(f.ez, w || 0))));
const loc = (f, p) => { const d = sub(p, f.O); return [dot(d, f.ex), dot(d, f.ey), dot(d, f.ez)]; };
function euler(ex, ey, ez){
  const m13 = clamp(ez[0], -1, 1), y = Math.asin(m13);
  return Math.abs(m13) < .9999999 ? [Math.atan2(-ez[1], ez[2]), y, Math.atan2(-ey[0], ex[0])] : [Math.atan2(ey[2], ey[1]), y, 0];
}
/* frames: upright facing +Z; a side facing −X (u = z); lying face up (v = −z) */
const fFront = O => frame(O, X, Y), fSide = O => frame(O, Z, Y), fFlat = O => frame(O, X, NZ);

/* ---------- 2D ---------- */
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circ = (cx, cy, r, n) => Array.from({length:n || 28}, (_, i) => { const a = 2 * PI * i / (n || 28); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
function hull(ps){
  const p = ps.map(q => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  p.forEach(q => { while(lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 1e-9) lo.pop(); lo.push(q); });
  p.slice().reverse().forEach(q => { while(up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 1e-9) up.pop(); up.push(q); });
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const bb = ps => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; ps.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); return {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0}; };
const pip = (p, r) => { let c = false; for(let i = 0, j = r.length - 1; i < r.length; j = i++){ const a = r[i], b = r[j]; if((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const textSize = (s, w, max) => Math.min(max, w * 1.5 / Math.max(3, (s || "").length));

/* ---------- plates and joints ---------- */
function plate(name, f, outer, o){ return Object.assign({name, f, outer, holes:[], marks:[], tabs:[], cuts:[]}, o || {}); }
/* tab of plate A (polygon in A's 2D, outside A's body) through plate B: B gets the slot */
function tab(A, poly, B){
  A.tabs.push(poly);
  const pts = []; poly.forEach(([u, v]) => [0, t].forEach(w => pts.push(loc(B.f, P3(A.f, u, v, w)).slice(0, 2))));
  B.holes.push(M.inset(hull(pts), FP));
}
function part(A){
  let outer = A.tabs.length ? M.union(A.outer, ...A.tabs) : A.outer;
  A.cuts.forEach(c => { outer = M.cut(outer, c); });
  const p = {name:A.name, outer, holes:A.holes, t, pos:A.f.O.slice(), rot:euler(A.f.ex, A.f.ey, A.f.ez), mat:A.mat || "wood"};
  if(A.marks.length) p.marks = A.marks;
  if(A.engrave) p.engrave = A.engrave;
  if(A.round !== undefined) p.round = A.round;
  return p;
}
/* the model: parts + overall size from the plates' corners */
function model(plates, extra){
  const parts = plates.map(part), c = [];
  plates.forEach((A, i) => parts[i].outer.forEach(([u, v]) => [0, t].forEach(w => c.push(P3(A.f, u, v, w)))));
  const r = k => { let a = 1e9, b = -1e9; c.forEach(p => { a = Math.min(a, p[k]); b = Math.max(b, p[k]); }); return b - a; };
  return Object.assign({parts, moves:{}, extras:[], size:{w:r(0), h:r(1), d:r(2)}, cam:{}}, extra || {});
}

/* ---------- silhouettes (Noto Emoji outlines, 0..500 units, y down) ---------- */
const KDSil = (() => {
  let list = null, P = null, waiting = false;
  const url = "assets/data/silhouettes.json?v=sl1", cache = {};
  const norm = s => window.KDI ? KDI.words(s) : String(s || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  function load(){
    if(P) return P;
    P = fetch(url).then(r => r.ok ? r.json() : Promise.reject(new Error("sil " + r.status))).then(j => {
      list = (j.list || []).concat(window.KDSIL_EXTRA || []);       /* + Karlo's own shapes (kd-shapes.js): cathedral, lighthouse, windmill, key, puzzle */
      list.forEach(s => { s.k = []; ["en", "fi", "ru", "uk"].forEach(l => String((s.n || {})[l] || "").split("|").forEach((nm, i) => norm(nm).forEach((w, j) => s.k.push([w, (i ? .92 : 1) * (j ? .85 : 1)]))));   /* «морской котик» is a seal, not a kitten */ });
      return list;
    }).catch(e => { P = null; throw e; });
    return P;
  }
  /* the shapes whose names (4 languages) the words name best → [{e, s}] */
  async function find(text, n){
    await load();
    const toks = norm(text).filter(w => w.length >= 3 && !(window.KDI && KDI.STOP && KDI.STOP.has(w))); if(!toks.length) return [];
    const ws = window.KDI ? KDI.wscore : (a, b) => a === b ? 1 : 0;
    const out = [];
    /* a short name only as a whole word (рак ≠ ракета); no one-letter-off guesses (собор ≠ с собой): a wrong shape is worse than none */
    list.forEach(s => { let best = 0; toks.forEach(tk => s.k.forEach(([w, k]) => { if(w.length < 4 && w !== tk && !(tk.startsWith(w) && tk.length - w.length <= 2)) return; const v = ws(tk, w) * k; if(v > best) best = v; })); if(best >= .78) out.push({e:s.e, s:best}); });
    out.sort((a, b) => b.s - a.s);
    return out.filter(x => x.s >= Math.min(.8, out[0] ? out[0].s : 1) - .05).slice(0, n || 6);
  }
  const byE = e => list && list.find(s => s.e === e);
  /* a silhouette in mm, `h` mm tall, feet at y = 0, centred on x = 0; cleaned for the laser (bridges ≥ minW). Sync: null until loaded */
  function get(e, h, minW){
    const s = byE(e);
    if(!s){ if(!waiting && e){ waiting = true; load().then(() => { waiting = false; if(window.STUDIO && STUDIO.refresh) STUDIO.refresh(); }).catch(() => { waiting = false; }); } return null; }
    const key = e + "|" + h + "|" + minW; if(cache[key]) return cache[key];
    const k = h / s.h, tr = a => { const r = []; for(let i = 0; i < a.length; i += 2) r.push([(a[i] - s.w / 2) * k, (s.h - a[i + 1]) * k]); return r; };
    let outer = tr(s.o), lost = 0;
    if(window.KDG){ const c = KDG.clean([outer], minW || 4, clamp(h / 300, .3, .6)); if(c.ring){ outer = c.ring; lost = c.lost; } }
    /* smooth curves, not polygon steps: Chaikin on the details (and once more on the outline) */
    if(window.KDG) outer = KDG.smooth(outer, 1);
    const det = (s.d || []).map(tr).map(r => window.KDG ? KDG.smooth(r, 3) : r).filter(r => Math.abs(window.KDG ? KDG.area(r) : 1) > 1 && r.every(p => pip(p, outer)));
    return (cache[key] = {outer, det, lost, sym:symmetry(outer)});
  }
  return {load, find, get, ready:() => !!list, list:() => list || []};
})();
window.KDSil = KDSil;
/* how mirror-symmetric an outline is (0..1): sampled widths left and right of x = 0 */
function symmetry(r){
  const b = bb(r); let s = 0, n = 0;
  for(let i = 1; i < 20; i++){ const y = b.y0 + b.h * i / 20, xs = [];
    for(let j = 0; j < r.length; j++){ const a = r[j], c = r[(j + 1) % r.length]; if((a[1] - y) * (c[1] - y) < 0) xs.push(a[0] + (y - a[1]) / (c[1] - a[1]) * (c[0] - a[0])); }
    if(xs.length < 2) continue; const lo = Math.min(...xs), hi = Math.max(...xs); s += Math.min(-lo, hi) / Math.max(-lo, hi, 1e-6); n++; }
  return n ? Math.max(0, s / n) : 0;
}
/* a shape when no silhouette is given or loaded: a five-point star */
const starSil = h => ({outer:STM.geo.star(0, h * .5, h * .5, h * .22, 5).map(([x, y]) => [x, y]), det:[], lost:0, sym:1});

/* ---------- STAND: a holder — inclined panel, ledge and lip between two cheeks ---------- */
const STAND = {phone:{L:1.3, dev:12, lip:9}, tablet:{L:.78, dev:13, lip:10}, plate:{L:.62, dev:8, lip:7}, book:{L:.72, dev:30, lip:12}, photo:{L:1, dev:7, lip:7}};
function stand(o){
  const T = STAND[o.type] || STAND.phone, W = o.W || 90, a = clamp(o.ang || 68, 50, 85) * PI / 180, c = Math.cos(a), s = Math.sin(a);
  const Lp = clamp(W * T.L, 50, 280), Lc = Math.max(40, Math.min(Lp, Lp * .72)), yL = 10 + t, dev = T.dev, lip = T.lip;
  const zLip = s * t + dev;
  /* the panel's top: plain, an arch, a wave; «window»: a round opening (lighter, and a cable passes) */
  const st = o.style || "plain", topE = [];
  if(st === "arch") for(let i = 0; i <= 16; i++){ const k = i / 16; topE.push([W * (1 - k), Lp + Math.min(W * .16, 26) * Math.sin(k * PI)]); }
  else if(st === "wave") for(let i = 0; i <= 24; i++){ const k = i / 24; topE.push([W * (1 - k), Lp - 4 + 4 * Math.cos(k * PI * 4)]); }
  else topE.push([W, Lp], [0, Lp]);
  const panel = plate("A", frame([-W / 2, yL, 0], X, [0, s, -c]), [[0, 0], [W, 0], ...topE]);
  if(st === "window"){ const r = Math.min(W * .2, Lp * .16, 30); panel.holes.push(circ(W / 2, Lp * .6, r, 40)); }
  /* the requested shape, big, engraved on the front of the panel — what you see first */
  else if(o.sil){ const sl = KDSil.get(o.sil, Math.round(Math.min(Lp * .5, W * .75)), 2);
    if(sl){ const b = bb(sl.outer), dx = W / 2 - (b.x0 + b.x1) / 2, dy = Lp * .5 - (b.y0 + b.y1) / 2;
      panel.marks.push({k:"rings", fill:true, rings:[sl.outer, ...sl.det].map(q => q.map(([x, y]) => [x + dx, y + dy]))}); } }
  const ledge = plate("B", fFlat([-W / 2, yL - t, zLip]), R(0, 0, W, zLip + 3));
  const lipP = plate("C", fFront([-W / 2, yL - t, zLip]), R(0, 0, W, lip + t));
  /* the cheek in (z, y): feet, the front post, then along the panel 5 mm over its face, square down behind its top */
  const n = [s, c], q = v => [-v * c + n[0] * (t + 5), yL + v * s + n[1] * (t + 5)];
  const zF = zLip + t + 6, yC = yL + lip * .5 + 5, vD = Math.max(0, (yC - yL - c * (t + 5)) / s), D = q(vD), E = q(Lc), F = [-Lc * c - 6 * s, yL + Lc * s - 6 * c];
  const zA = Math.min(F[0], D[0] - 20), foot = [];
  if(zF - zA > 60) foot.push([zF - 14, 0], [zF - 14, 3], [zA + 14, 3], [zA + 14, 0]);
  const outline = [[zA, 0], ...foot.reverse(), [zF, 0], [zF, yC], D, E, F, [zA, F[1] * .5]];
  /* both cheeks show their engraved face outwards: the right one is drawn mirrored (u = −z) */
  const mirror = outline.map(([u, v]) => [-u, v]).reverse();
  const cheeks = [plate("S1", fSide([-W / 2, 0, 0]), outline), plate("S2", frame([W / 2, 0, 0], NZ, Y), mirror)];
  /* tabs: panel 2 per side, ledge and lip 1 per side */
  const tl = clamp(Lc * .22, 10, 24), pv = [[10, 10 + tl], [Lc - 12 - tl, Lc - 12]], lv = [5, Math.max(9, zLip - 2)];
  cheeks.forEach((ch, i) => {
    const u0 = i ? W : -t, u1 = i ? W + t : 0;
    pv.forEach(([v0, v1]) => tab(panel, R(u0, v0, u1, v1), ch));
    tab(ledge, R(u0, lv[0], u1, lv[1]), ch);
    tab(lipP, R(u0, 1, u1, t + lip * .5), ch);
  });
  /* a silhouette the request names, engraved on both cheeks: in the biggest free spot (clear of the slots) */
  if(o.sil && window.KDG){
    const ch = cheeks[0], g = KDG.rasterize(KDG.grid([ch.outer], .5, 1), [ch.outer], "nonzero"), hg = KDG.rasterize(KDG.like(g), ch.holes, "nonzero");
    for(let i = 0; i < g.m.length; i++) if(hg.m[i]) g.m[i] = 0;
    const d = KDG.edt(g, 1); let bi = 0; for(let i = 1; i < d.length; i++) if(d[i] > d[bi]) bi = i;
    const r = Math.sqrt(d[bi]) * g.c - 2, pu = g.x0 + (bi % g.w + .5) * g.c, pv0 = g.y0 + (((bi / g.w) | 0) + .5) * g.c;
    const s1 = r > 9 && KDSil.get(o.sil, 40, 2.5);
    if(s1){ const b1 = bb(s1.outer), h = Math.round(clamp(40 * 2 * r * .92 / Math.hypot(b1.w, b1.h), 16, 90)), sil = KDSil.get(o.sil, h, 2);
      if(sil){ const b = bb(sil.outer), dx = -(b.x0 + b.x1) / 2, dy = -(b.y0 + b.y1) / 2;
        cheeks.forEach((c2, i) => c2.marks.push({k:"rings", fill:true, rings:[sil.outer, ...sil.det].map(q => q.map(([x, y]) => [(i ? -pu : pu) + x + dx, pv0 + y + dy]))})); } }
  }
  /* phone: a notch in the lip for the charging cable */
  if(o.type === "phone" && W >= 70) lipP.cuts.push(R(W / 2 - 6, t + 2.5, W / 2 + 6, lip + t + 5));
  const txt = o.text || "";
  if(txt){ if(o.type === "phone") lipP.engrave = {text:txt, x:W * .25, y:(lip + t) / 2, size:textSize(txt, W * .38, lip * .55)};
    else lipP.engrave = {text:txt, x:W / 2, y:(lip + t) / 2, size:textSize(txt, W * .8, lip * .6)}; }
  return model([panel, ledge, lipP, ...cheeks]);
}

/* ---------- SHELF: sides, shelves with front rails, a back bar ---------- */
function shelf(o){
  const W = o.W || 200, n = clamp(Math.round(o.tiers || 2), 1, 3), wall = o.type !== "table";
  const Ds = clamp(Math.round(W * .3), 50, 80), th = 80, yb = 10 + t, rh = 16;
  const ys = Array.from({length:n}, (_, k) => yb + k * th), top = ys[n - 1], Ht = top + 38;
  const zf = Ds - 6 - t, zb = 5 + t + 4;
  /* side (z, y): feet, a soft curve from the back top down to the front */
  const curve = []; for(let i = 0; i <= 10; i++){ const k = i / 10; curve.push([Ds - (Ds - 14) * k, Ht - 22 + 22 * Math.sin(k * PI / 2)]); }
  const side = [[0, 0], [12, 0], [12, 4], [Ds - 12, 4], [Ds - 12, 0], [Ds, 0], ...curve, [0, Ht]];
  const sides = [plate("S1", fSide([-W / 2, 0, 0]), side), plate("S2", fSide([W / 2 + t, 0, 0]), side)];
  const plates = [];
  ys.forEach((y, k) => {
    const sh = plate("B" + (k + 1), fFlat([-W / 2, y - t, zf]), R(0, 0, W, zf - zb + (k ? 0 : 0)));
    const ra = plate("R" + (k + 1), fFront([-W / 2, y - t, zf]), R(0, 0, W, t + rh));
    sides.forEach((sd, i) => { const u0 = i ? W : -t, u1 = i ? W + t : 0;
      tab(sh, R(u0, 6, u1, Math.max(12, zf - zb - 6)), sd); tab(ra, R(u0, t + 2, u1, t + rh - 4), sd); });
    plates.push(sh, ra);
  });
  /* the back bar over the top shelf: screw holes for the wall */
  const bar = plate("H", fFront([-W / 2, top + 6, 5]), R(0, 0, W, 24));
  sides.forEach((sd, i) => tab(bar, R(i ? W : -t, 4, i ? W + t : 0, 20), sd));
  if(wall) [W * .2, W * .8].forEach(x => bar.holes.push(circ(x, 12, 2.5, 20)));
  const txt = o.text || "";
  if(txt){ const ra = plates[plates.length - 1]; ra.engrave = {text:txt, x:W / 2, y:(t + rh) / 2, size:textSize(txt, W * .8, rh * .55)}; }
  return model([...sides, ...plates, bar]);
}

/* ---------- FEEDER: floor, gables, roof on the gables' tabs; rims (feeder) or walls, a hole and a perch (bird house) ---------- */
function feeder(o){
  const W = o.W || 160, house = o.type === "house", D = Math.round(W * .7), hw = Math.round(W * (house ? .55 : .42)), ov = 8, ext = house ? 5 : 0;
  const yA = hw + D / 2 + ext;               /* 45° roof: the apex over the wall height by half the depth */
  const floor = plate("F", fFlat([-ov, 0, D / 2 + ov]), R(0, 0, W + 2 * ov, D + 2 * ov));
  /* gable (u = z, v = y − t): x ∈ [0, t] and [W − t, W] */
  const gO = [[-D / 2 - ext, 0], [D / 2 + ext, 0], [D / 2 + ext, hw], [0, yA], [-D / 2 - ext, hw]];
  const gables = [plate("G1", fSide([t, t, 0]), gO), plate("G2", frame([W - t, t, 0], NZ, Y), gO)];
  const plates = [floor, ...gables];
  const tl = clamp(D * .2, 10, 22);
  gables.forEach(g => [[-D / 2 + 6, -D / 2 + 6 + tl], [D / 2 - 6 - tl, D / 2 - 6]].forEach(([u0, u1]) => tab(g, R(u0, -t, u1, 0), floor)));
  /* roof panels: on the slope edges, 10 mm over the eaves; the right one goes t past the ridge and covers the left one's end */
  const sq = Math.SQRT1_2, eo = 10, ox = 10, Ls = (D / 2 + ext) / sq + eo;
  const roofs = [1, -1].map(sg => {
    const O = [-ox, t + hw - eo * sq, sg * (D / 2 + ext + eo * sq)], ey = [0, sq, -sg * sq];
    const f = sg > 0 ? frame(O, X, ey) : frame([W + ox, O[1], O[2]], NX, ey);
    return plate(sg > 0 ? "R1" : "R2", f, R(0, 0, W + 2 * ox, Ls + (sg > 0 ? t : 0)));
  });
  /* gable tabs up through the roof: on each slope, square to it, t high */
  const sl = Math.hypot(D / 2 + ext, yA - hw), tq = clamp(sl * .3, 10, 24);
  gables.forEach((g, gi) => [1, -1].forEach((sg, i) => {
    const A = [sg * (D / 2 + ext), hw], B = [0, yA], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], d = [(B[0] - A[0]) / sl, (B[1] - A[1]) / sl], nn = [sg * sq, sq];
    const p0 = [m[0] - d[0] * tq / 2, m[1] - d[1] * tq / 2], p1 = [m[0] + d[0] * tq / 2, m[1] + d[1] * tq / 2];
    tab(g, [p0, p1, [p1[0] + nn[0] * t, p1[1] + nn[1] * t], [p0[0] + nn[0] * t, p0[1] + nn[1] * t]], roofs[gi ? 1 - i : i]);   /* G2 is drawn with u = −z */
  }));
  /* a rope through both roof panels near the ridge */
  roofs.forEach(r => [W * .25 + ox, W * .75 + ox].forEach(x => r.holes.push(circ(x, Ls - 9, 2.5, 18))));
  plates.push(...roofs);
  if(house){
    /* side walls between the gables: end tabs into the gables, bottom tabs into the floor */
    [1, -1].forEach((sg, i) => {
      const z0 = sg > 0 ? D / 2 - t : -D / 2, w = plate("W" + (i + 1), fFront([t, t, z0]), R(0, 0, W - 2 * t, hw - 4));
      gables.forEach((g, j) => tab(w, j ? R(W - 2 * t, 6, W - t, hw - 14) : R(-t, 6, 0, hw - 14), g));
      [[W * .15, W * .15 + 16], [W * .85 - 2 * t - 16, W * .85 - 2 * t]].forEach(([u0, u1]) => tab(w, R(u0, -t, u1, 0), floor));
      plates.push(w);
    });
    /* the entrance and the perch (a strip with a shoulder; its tab is pressed into the front gable) */
    const hr = W >= 150 ? 16 : 13, hy = hw * .62;
    gables[1].holes.push(circ(0, hy, hr, 36));
    const py = hy - hr - 10, perch = plate("P", fFlat([W - t, t + py - t / 2, 5]), R(t, 0, t + 20, 10));
    tab(perch, R(0, 2, t, 8), gables[1]);
    plates.push(perch);
  } else {
    /* rims along the long edges keep the seeds on the floor */
    [1, -1].forEach((sg, i) => {
      const r = plate("E" + (i + 1), fFront([-ov + 4, t, sg > 0 ? D / 2 + ov - 4 - t : -D / 2 - ov + 4]), R(0, 0, W + 2 * ov - 8, 12));
      [[10, 26], [(W + 2 * ov - 8) / 2 - 8, (W + 2 * ov - 8) / 2 + 8], [W + 2 * ov - 8 - 26, W + 2 * ov - 8 - 10]].forEach(([u0, u1]) => tab(r, R(u0, -t, u1, 0), floor));
      plates.push(r);
    });
  }
  const txt = o.text || "";
  if(txt) gables[1].engrave = house ? {text:txt, x:0, y:hw + (yA - hw) * .3, size:textSize(txt, D * .5, 8)} : {text:txt, x:0, y:hw * .5, size:textSize(txt, D * .8, 9)};
  return model(plates);
}

/* ---------- TRAY: a base and rim rings on toothpick dowels ---------- */
function shapeOf(k, W){
  const r = W / 2, n = 72, pts = [];
  if(k === "oval") for(let i = 0; i < n; i++){ const a = 2 * PI * i / n; pts.push([r * Math.cos(a), r * .72 * Math.sin(a)]); }
  else if(k === "square"){ const q = r - 16; [[q, q], [-q, q], [-q, -q], [q, -q]].forEach(([cx, cy], j) => { for(let i = 0; i <= 8; i++){ const a = PI / 2 * (j + i / 8); pts.push([cx + 16 * Math.cos(a), cy + 16 * Math.sin(a)]); } }); }
  else if(k === "hex") for(let i = 0; i < 6; i++){ const a = PI / 6 + PI * i / 3; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  else if(k === "flower"){ const pr = r * .3, c0 = circ(0, 0, r - pr * .9, 64); let f = c0; for(let i = 0; i < 8; i++){ const a = PI * i / 4; f = M.union(f, circ((r - pr) * Math.cos(a), (r - pr) * Math.sin(a), pr, 40)); } pts.push(...f); }
  else if(k === "heart"){ for(let i = 0; i < 96; i++){ const a = 2 * PI * i / 96, x = 16 * Math.pow(Math.sin(a), 3), y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); pts.push([x * r / 16.5, y * r / 16.5 + r * .1]); } }
  else for(let i = 0; i < n; i++){ const a = 2 * PI * i / n; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  return pts;
}
const trayCache = {};
function tray(o){
  const W = o.W || 140, k = o.shape || "round", n = clamp(Math.round(o.layers || 1), 1, 3), rw = W >= 200 ? 14 : 12;
  const key = k + W + "|" + rw;
  if(!trayCache[key]){
    const S = shapeOf(k, W), inner = window.KDG ? KDG.offset([S], -rw, .5) : M.inset(S, rw), mid = window.KDG ? KDG.offset([S], -rw / 2, .5) : M.inset(S, rw / 2);
    /* dowels: evenly along the middle of the rim band */
    const L = []; let tot = 0; mid.forEach((p, i) => { const q = mid[(i + 1) % mid.length]; L.push(tot); tot += Math.hypot(q[0] - p[0], q[1] - p[1]); });
    const nd = W >= 180 ? 6 : 4, dw = [];
    for(let j = 0; j < nd; j++){ const at = tot * (j + .5) / nd; let i = 0; while(i < L.length - 1 && L[i + 1] < at) i++; const p = mid[i], q = mid[(i + 1) % mid.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, f = (at - L[i]) / l;
      dw.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
    trayCache[key] = {S, inner, dw};
  }
  const {S, inner, dw} = trayCache[key], holes = () => dw.map(([x, y]) => circ(x, y, TH / 2, 12));
  const base = plate("A", fFlat([0, 0, 0]), S, {holes:holes()});
  if(inner) base.marks.push({k:"poly", pts:window.KDG ? (KDG.offset([inner], -3, .5) || inner) : inner, lw:.5});
  const sil = o.sil && KDSil.get(o.sil, Math.round(W * .42), 2.5);
  if(sil){ const b = bb(sil.outer), dy = -b.y0 - b.h / 2; base.marks.push({k:"rings", rings:[sil.outer, ...sil.det].map(r => r.map(([x, y]) => [x, y + dy])), fill:true}); }
  const txt = o.text || "";
  if(txt) base.engrave = {text:txt, x:0, y:sil ? -W * .3 : 0, size:textSize(txt, W * .55, sil ? W * .07 : W * .12)};
  const plates = [base];
  for(let i = 1; i <= n && inner; i++) plates.push(plate("R" + i, fFlat([0, i * t, 0]), S, {holes:[inner.slice().reverse(), ...holes()]}));
  return model(plates);
}

/* ---------- FIGURE: a silhouette on a stand / layered on toothpicks / two crossed profiles ---------- */
function figure(o){
  if(o.type === "panel") return panel(o);
  if(o.type === "tag") return tag(o);
  const H = o.H || 150, sil = (o.sil && KDSil.get(o.sil, H - 3, 4)) || starSil(H - 3);
  let type = o.type || "stand"; if(type === "duo" && sil.sym < .82) type = "layers";
  const fy = Math.min(...sil.outer.map(q => q[1])), S = sil.outer.map(([x, y]) => [x, y - fy + 3]), b = bb(S);   /* feet on the bar, whatever the shape's own origin */
  /* the bar under the feet: spans the lowest wood, at least 24 mm */
  const low = S.filter(p => p[1] < b.y0 + 6).map(p => p[0]), lx0 = Math.min(...low) - 4, lx1 = Math.max(...low) + 4, cx = (lx0 + lx1) / 2;
  const bw = Math.min(b.w, Math.max(type === "duo" ? 44 : 24, lx1 - lx0)), x0 = cx - bw / 2, x1 = cx + bw / 2;
  const det = sil.det.map(r => r.map(([x, y]) => [x, y - fy + 3]));
  const plates = [], tl = clamp(bw * .25, 8, 16);
  const fig = (name, f, notch) => { const A = plate(name, f, M.union(S, R(x0, 0, x1, 7))); if(notch) A.cuts.push(notch); return A; };
  let base;
  if(type === "duo"){
    const nw = t - 2 * FP, ym = b.y0 + 3 + (b.h) / 2;
    const A = fig("A", fFront([0, t, -t / 2]), R(-nw / 2, ym, nw / 2, b.y1 + 10));
    const Bp = fig("B", frame([t / 2, t, 0], Z, Y), R(-nw / 2, -1, nw / 2, ym));
    const r = Math.max(b.w, 40) / 2 + 10; base = plate("C", fFlat([0, 0, 0]), circ(0, 0, r, 48));
    [A, Bp].forEach(P => [[x0 + 3, x0 + 3 + tl], [x1 - 3 - tl, x1 - 3]].forEach(([u0, u1]) => tab(P, R(u0, -t, u1, 0), base)));
    if(det.length) A.marks.push({k:"rings", rings:det, lw:.6});
    plates.push(A, Bp);
  } else {
    const back = fig("A", fFront([0, t, -t / 2]));
    base = plate("C", fFlat([0, 0, 0]), R(Math.min(x0, b.x0 * .35) - 12, -22, Math.max(x1, b.x1 * .35) + 12, 22));
    [[x0 + 3, x0 + 3 + tl], [x1 - 3 - tl, x1 - 3]].forEach(([u0, u1]) => tab(back, R(u0, -t, u1, 0), base));
    plates.push(back);
    let top = back;
    if(type === "layers" && window.KDG){
      const L = [S];
      [5, 10].forEach(d => { const r = KDG.offset([S], -d, .5); if(r && Math.abs(KDG.area(r)) > 600) L.push(r); });
      L.slice(1).forEach((r, i) => { top = plate("L" + (i + 1), fFront([0, t, t / 2 + i * t]), r); plates.push(top); });
      /* toothpick dowels through every layer, where the smallest one has the most wood */
      const g = KDG.rasterize(KDG.grid([L[L.length - 1]], .5, 1), [L[L.length - 1]], "nonzero");
      const dw = L.length > 1 ? KDG.deepest(g, b.h > 120 ? 3 : 2, 4 + TH / 2, 18) : [];
      plates.forEach(P => dw.forEach(([x, y]) => P.holes.push(circ(x, y, TH / 2, 12))));
    }
    const keep = det.filter(r => r.every(p => pip(p, top.outer)));
    if(keep.length) top.marks.push({k:"rings", rings:keep, lw:.6});
  }
  const txt = o.text || "";
  if(txt){ const bx = bb(base.outer); base.engrave = {text:txt, x:(bx.x0 + bx.x1) / 2, y:type === "duo" ? -bx.h * .32 : -15, size:textSize(txt, bx.w * .8, 7)}; }
  plates.push(base);
  return model(plates);
}
/* a layered picture for the wall: back board with a raised frame, the silhouette in two layers on toothpick dowels,
   a hole for the nail at the top, the words engraved under the picture */
function panel(o){
  const H = o.H || 150, txt = o.text || "", hs = Math.round(H * (txt ? .6 : .7));
  const sil = (o.sil && KDSil.get(o.sil, hs, 4)) || starSil(hs), b0 = bb(sil.outer);
  const wp = Math.round(clamp(Math.max(b0.w + 34, H * .78), 60, 290)), fr = 10, cy = txt ? H * .57 : H * .5;
  const S = sil.outer.map(([x, y]) => [x - (b0.x0 + b0.x1) / 2, y - (b0.y0 + b0.y1) / 2 + cy]);
  const det = sil.det.map(r => r.map(([x, y]) => [x - (b0.x0 + b0.x1) / 2, y - (b0.y0 + b0.y1) / 2 + cy]));
  const back = plate("A", fFront([0, 0, 0]), R(-wp / 2, 0, wp / 2, H), {round:10});
  const ring = plate("F", fFront([0, 0, t]), R(-wp / 2, 0, wp / 2, H), {round:10, holes:[R(-wp / 2 + fr, fr, wp / 2 - fr, H - fr)]});
  const L = [S]; if(window.KDG){ const r = KDG.offset([S], -5, .5); if(r && Math.abs(KDG.area(r)) > 500) L.push(r); }
  const layers = L.map((r, i) => plate("L" + (i + 1), fFront([0, 0, (i + 1) * t]), r));
  const plates = [back, ring, ...layers];
  if(window.KDG){
    const sm = L[L.length - 1], g = KDG.rasterize(KDG.grid([sm], .5, 1), [sm], "nonzero");
    KDG.deepest(g, H > 140 ? 3 : 2, 4 + TH / 2, 16).forEach(([x, y]) => [back, ...layers].forEach(P => P.holes.push(circ(x, y, TH / 2, 12))));
    /* the ring's corners get dowels too */
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => { const x = sx * (wp / 2 - fr / 2), y = sy > 0 ? H - fr / 2 : fr / 2; [back, ring].forEach(P => P.holes.push(circ(x, y, TH / 2, 12))); });
  }
  back.holes.push(circ(0, H - fr - 7, 2.6, 18));      /* the nail */
  const top = layers[layers.length - 1], keep = det.filter(r => r.every(p => pip(p, top.outer)));
  if(keep.length) top.marks.push({k:"rings", rings:keep, lw:.6});
  if(txt) back.engrave = {text:txt, x:0, y:fr + (cy - hs / 2 - fr) / 2, size:textSize(txt, wp - 2 * fr - 8, Math.min(12, (cy - hs / 2 - fr) * .55))};
  return model(plates);
}
/* a key-ring tag: the silhouette and a round eye for the ring */
function tag(o){
  const h = Math.round(clamp((o.H || 150) * .3, 36, 64)), sil = (o.sil && KDSil.get(o.sil, h, 3)) || starSil(h);
  const S = sil.outer; let top = S[0]; S.forEach(p => { if(p[1] > top[1]) top = p; });
  const c = [top[0], top[1] + 4], A = plate("A", fFront([0, 0, 0]), M.union(S, circ(c[0], c[1], 7, 32)));
  A.holes.push(circ(c[0], c[1], 2.5, 18));
  const keep = sil.det.filter(r => r.every(p => pip(p, S) && Math.hypot(p[0] - c[0], p[1] - c[1]) > 9));
  if(keep.length) A.marks.push({k:"rings", rings:keep, lw:.5});
  return model([A]);
}

window.STK = Object.assign(window.STK || {}, {stand:ply(stand), shelf:ply(shelf), feeder:ply(feeder), tray:ply(tray), figure:ply(figure)});
const WOOD2 = ["birch", "walnut"];
Object.assign(STM.KINDS, {
  stand:{type:["phone", "tablet", "plate", "book", "photo"], style:["plain", "arch", "wave", "window"], W:[60, 260, 90, 5], ang:[55, 80, 68, 1], wood:WOOD2},
  shelf:{type:["wall", "table"], W:[120, 280, 200, 10], tiers:[1, 3, 2, 1], wood:WOOD2},
  feeder:{type:["feeder", "house"], W:[100, 240, 160, 10], wood:WOOD2},
  tray:{shape:["round", "oval", "square", "hex", "flower", "heart"], W:[90, 280, 140, 10], layers:[1, 3, 1, 1], wood:WOOD2},
  figure:{type:["stand", "layers", "duo", "panel", "tag"], H:[70, 250, 150, 10], wood:WOOD2}
});

/* ---------- the builder's texts (merged into studio.js's dictionary) ---------- */
window.STUDIO_OPT = Object.assign(window.STUDIO_OPT || {}, {shape:"sh_"});
const DICT = {
  en:{k_stand:"Stand", k_stand_d:"An inclined panel, a ledge and a lip between two cheeks, all on tabs in slots", k_shelf:"Shelf", k_shelf_d:"Sides, shelves with front rails and a back bar — slots, no glue",
    k_feeder:"Bird feeder", k_feeder_d:"Gables hold the roof on tabs; rims or walls, a perch for the bird house", k_tray:"Plate / tray", k_tray_d:"A base and rim rings on toothpick dowels",
    k_figure:"Figure", k_figure_d:"Any of 580 shapes: on a stand, layered or two crossed profiles",
    w_stand:"Stand", w_shelf:"Shelf", w_feeder:"Bird feeder", w_tray:"Plate", w_figure:"Figure",
    o_stand_type:"Holds", o_stand_style:"Top", sy_plain:"Straight", sy_arch:"Arch", sy_wave:"Wave", sy_window:"Window", o_shelf_type:"Where", o_feeder_type:"Kind", o_figure_type:"Build", o_ang:"Angle, °", o_shape:"Shape",
    ty_phone:"Phone", ty_tablet:"Tablet", ty_plate:"Plate", ty_book:"Book", ty_photo:"Photo", ty_wall:"On the wall", ty_table:"On the table",
    ty_feeder:"Feeder", ty_house:"Bird house", ty_stand:"On a stand", ty_layers:"Layered", ty_duo:"Crossed", ty_panel:"Wall picture", ty_tag:"Key ring",
    sh_round:"Round", sh_oval:"Oval", sh_square:"Square", sh_hex:"Hexagon", sh_flower:"Flower", sh_heart:"Heart"},
  fi:{k_stand:"Teline", k_stand_d:"Kalteva levy, hylly ja reuna kahden sivun välissä, kaikki kielekkeillä urissa", k_shelf:"Hylly", k_shelf_d:"Sivut, hyllyt etureunoineen ja takalista — urat, ei liimaa",
    k_feeder:"Lintulauta", k_feeder_d:"Päädyt kantavat katon kielekkeillä; reunat tai seinät, orsi pönttöön", k_tray:"Lautanen / tarjotin", k_tray_d:"Pohja ja reunarenkaat hammastikkutapeilla",
    k_figure:"Hahmo", k_figure_d:"Mikä tahansa 580 muodosta: jalustalla, kerroksina tai kaksi ristikkäistä profiilia",
    w_stand:"Teline", w_shelf:"Hylly", w_feeder:"Lintulauta", w_tray:"Lautanen", w_figure:"Hahmo",
    o_stand_type:"Mille", o_stand_style:"Yläreuna", sy_plain:"Suora", sy_arch:"Kaari", sy_wave:"Aalto", sy_window:"Ikkuna", o_shelf_type:"Mihin", o_feeder_type:"Malli", o_figure_type:"Rakenne", o_ang:"Kulma, °", o_shape:"Muoto",
    ty_phone:"Puhelin", ty_tablet:"Tabletti", ty_plate:"Lautanen", ty_book:"Kirja", ty_photo:"Valokuva", ty_wall:"Seinälle", ty_table:"Pöydälle",
    ty_feeder:"Lintulauta", ty_house:"Linnunpönttö", ty_stand:"Jalustalla", ty_layers:"Kerroksina", ty_duo:"Ristikkäin", ty_panel:"Seinätaulu", ty_tag:"Avaimenperä",
    sh_round:"Pyöreä", sh_oval:"Soikea", sh_square:"Neliö", sh_hex:"Kuusikulmio", sh_flower:"Kukka", sh_heart:"Sydän"},
  ru:{k_stand:"Подставка", k_stand_d:"Наклонная панель, полочка и бортик между двумя боковинами — всё на шипах в пазах", k_shelf:"Полка", k_shelf_d:"Боковины, полки с бортиками и задняя планка — на пазах, без клея",
    k_feeder:"Кормушка", k_feeder_d:"Фронтоны держат крышу на шипах; бортики или стены, жёрдочка у скворечника", k_tray:"Тарелка / поднос", k_tray_d:"Дно и кольца бортика на шпажках-зубочистках",
    k_figure:"Фигурка", k_figure_d:"Любая из 580 фигур: на подставке, слоями или два профиля крест-накрест",
    w_stand:"Подставка", w_shelf:"Полка", w_feeder:"Кормушка", w_tray:"Тарелка", w_figure:"Фигурка",
    o_stand_type:"Для чего", o_stand_style:"Верх", sy_plain:"Прямой", sy_arch:"Арка", sy_wave:"Волна", sy_window:"Окошко", o_shelf_type:"Куда", o_feeder_type:"Вид", o_figure_type:"Сборка", o_ang:"Наклон, °", o_shape:"Форма",
    ty_phone:"Телефон", ty_tablet:"Планшет", ty_plate:"Тарелка", ty_book:"Книга", ty_photo:"Фото", ty_wall:"На стену", ty_table:"На стол",
    ty_feeder:"Кормушка", ty_house:"Скворечник", ty_stand:"На подставке", ty_layers:"Слоями", ty_duo:"Крест-накрест", ty_panel:"Панно на стену", ty_tag:"Брелок",
    sh_round:"Круглая", sh_oval:"Овальная", sh_square:"Квадратная", sh_hex:"Шестиугольная", sh_flower:"Цветок", sh_heart:"Сердце"},
  uk:{k_stand:"Підставка", k_stand_d:"Похила панель, поличка і бортик між двома боковинами — усе на шипах у пазах", k_shelf:"Полиця", k_shelf_d:"Боковини, полиці з бортиками і задня планка — на пазах, без клею",
    k_feeder:"Годівниця", k_feeder_d:"Фронтони тримають дах на шипах; бортики або стіни, жердинка у шпаківні", k_tray:"Тарілка / піднос", k_tray_d:"Дно і кільця бортика на зубочистках",
    k_figure:"Фігурка", k_figure_d:"Будь-яка з 580 фігур: на підставці, шарами або два профілі навхрест",
    w_stand:"Підставка", w_shelf:"Полиця", w_feeder:"Годівниця", w_tray:"Тарілка", w_figure:"Фігурка",
    o_stand_type:"Для чого", o_stand_style:"Верх", sy_plain:"Прямий", sy_arch:"Арка", sy_wave:"Хвиля", sy_window:"Віконце", o_shelf_type:"Куди", o_feeder_type:"Вид", o_figure_type:"Збирання", o_ang:"Нахил, °", o_shape:"Форма",
    ty_phone:"Телефон", ty_tablet:"Планшет", ty_plate:"Тарілка", ty_book:"Книга", ty_photo:"Фото", ty_wall:"На стіну", ty_table:"На стіл",
    ty_feeder:"Годівниця", ty_house:"Шпаківня", ty_stand:"На підставці", ty_layers:"Шарами", ty_duo:"Навхрест", ty_panel:"Панно на стіну", ty_tag:"Брелок",
    sh_round:"Кругла", sh_oval:"Овальна", sh_square:"Квадратна", sh_hex:"Шестикутна", sh_flower:"Квітка", sh_heart:"Серце"}
};
window.STUDIO_DICT = window.STUDIO_DICT || {};
for(const l in DICT) window.STUDIO_DICT[l] = Object.assign(window.STUDIO_DICT[l] || {}, DICT[l]);

/* ---------- ten versions per family for the design search ---------- */
function versions(){
  const V = window.KDV; if(!V) return;
  const {L4, each, MM, shuffle} = V, lg = l => DICT[l] ? l : "en", d = (l, k) => DICT[lg(l)][k] || DICT.en[k] || k;
  const PL = l => ({en:"plywood 3 mm", fi:"vaneri 3 mm", ru:"фанера 3 мм", uk:"фанера 3 мм"})[l];
  const fit = (q, n) => V.fitText ? V.fitText(q, n) : String(q || "").slice(0, n);
  /* one version: build it (the exact model the editor opens), name, specs */
  const item = (kind, p, nm, extra) => {
    const params = Object.assign(STM.defaults(kind), p); let m = null;
    try{ m = STM.build(kind, Object.assign({}, params, {lang:"en"})); }catch(e){ return null; }
    if(!m || !m.parts.length) return null;
    const specs = [each(l => ({en:`${m.parts.length} parts`, fi:`${m.parts.length} osaa`, ru:`деталей: ${m.parts.length}`, uk:`деталей: ${m.parts.length}`})[l]),
      each(l => `${Math.round(m.size.w)}×${Math.round(m.size.d)}×${Math.round(m.size.h)} ${MM(l)}`), each(PL)].concat(extra || []);
    if(params.text && V.S_TEXT) specs.push(V.S_TEXT(params.text));
    return {go:"kit", kind, params, name:nm || each(l => d(l, "k_" + kind)), specs, key:"kit:" + kind + ":" + JSON.stringify(params)};
  };
  const sub = (kind, f, v) => each(l => { const a = d(l, (f === "shape" ? "sh_" : "ty_") + v), b = d(l, "k_" + kind); return kind === "feeder" || a === b ? a : `${a} · ${b}`; });
  const ten = list => { const out = [], seen = new Set(); list.forEach(x => { if(x && out.length < 10 && !seen.has(x.key)){ seen.add(x.key); out.push(x); } }); return out; };
  const has = (I, k) => I.obj === k;
  /* silhouettes the request names, or friendly ones */
  const FRIENDS = ["🐱", "🐶", "🦊", "🐻", "🦉", "🐰", "🐘", "🦒", "🐢", "🐟", "🦋", "🌳", "🚀", "⭐", "❤️", "🐳", "🦄", "🐞"];
  const sils = (I, r, n) => { const a = (I.sil || []).map(s => s.e); const have = new Set(KDSil.list().map(s => s.e));
    const f = shuffle(FRIENDS.filter(e => have.has(e) && !a.includes(e)), r); return a.concat(f).slice(0, n); };
  const silName = e => { const s = KDSil.list().find(x => x.e === e); return s ? each(l => { const n = String((s.n || {})[l] || s.n.en || "").split("|")[0]; return n.charAt(0).toUpperCase() + n.slice(1); }) : null; };

  V.add("stand", (I, r) => {
    const want = has(I, "tablet") ? "tablet" : has(I, "plate") ? "plate" : has(I, "book") ? "book" : has(I, "photo") ? "photo" : has(I, "phone") ? "phone" : null;
    const order = want ? [want, want, want, want, want, want].concat(shuffle(["phone", "tablet", "plate", "book", "photo"].filter(x => x !== want), r)) : ["phone", "tablet", "plate", "book", "photo", "phone", "tablet", "book", "plate", "photo"];
    const Wb = {phone:[85, 95, 80, 100], tablet:[180, 200, 160, 220], plate:[150, 170, 190, 130], book:[150, 170, 130, 190], photo:[110, 130, 150, 100]};
    const A = [68, 72, 62, 75, 65, 70];
    const txt = fit((I.rest || []).filter(w => !/^\d+$/.test(w)).join(" "), 12);
    const STY = ["arch", "plain", "window", "wave"], ss = sils(I, r, 4), named = (I.sil || []).length;
    return ten(order.map((ty, i) => item("stand", {type:ty, style:STY[i % 4], W:Wb[ty][i % 4], ang:A[i % A.length], wood:i % 5 === 4 ? "walnut" : "birch",
      sil:named ? ss[0] : i % 3 === 1 ? ss[i % ss.length] || "" : "", text:!named && i % 3 === 2 && txt ? txt : ""}, each(l => `${d(l, "k_stand")} · ${d(l, "ty_" + ty)} · ${d(l, "sy_" + STY[i % 4])}`))));
  });
  V.add("shelf", (I, r) => {
    const spice = has(I, "spice"), list = [];
    const Ws = spice ? [200, 240, 180, 260, 220, 160, 280, 200, 240, 180] : [220, 180, 260, 200, 240, 160, 280, 200, 220, 180];
    const T = [2, 3, 1, 2, 3, 2, 1, 3, 2, 2];
    Ws.forEach((W, i) => list.push(item("shelf", {type:i % 3 === 2 ? "table" : "wall", W, tiers:T[i], wood:i % 4 === 3 ? "walnut" : "birch"}, sub("shelf", "type", i % 3 === 2 ? "table" : "wall"),
      [each(l => ({en:`tiers: ${T[i]}`, fi:`tasoja: ${T[i]}`, ru:`ярусов: ${T[i]}`, uk:`ярусів: ${T[i]}`})[l])])));
    return ten(list);
  });
  V.add("feeder", (I, r) => {
    const house = /скворе|шпак|house|pönt|domik|домик/i.test(I.q || "");
    const ty = i => (house ? i % 3 !== 2 : i % 3 === 2) ? "house" : "feeder";
    return ten([120, 110, 130, 140, 100, 120, 130, 110, 140, 150].map((W, i) => item("feeder", {type:ty(i), W, wood:i % 4 === 3 ? "walnut" : "birch"}, sub("feeder", "type", ty(i)))));
  });
  V.add("tray", (I, r) => {
    const s = sils(I, r, 4), shapes = shuffle(["round", "flower", "oval", "hex", "heart", "square"], r);
    const wantShape = ["round", "oval", "square", "hex", "flower", "heart"].find(k => (I.toks || []).some(tk => Object.values(DICT).some(D => KDI.words(D["sh_" + k]).some(w => KDI.wscore(tk, w) >= .8))));
    if(wantShape){ shapes.splice(shapes.indexOf(wantShape), 1); shapes.unshift(wantShape, wantShape, wantShape); }
    const W = [140, 160, 120, 180, 150, 130, 170, 140, 200, 110];
    return ten(W.map((w, i) => { const sh = shapes[i % shapes.length], e = I.sil && I.sil.length ? s[i % s.length] : (i % 3 === 1 ? s[i % s.length] : "");
      return item("tray", {shape:sh, W:w, layers:i % 4 === 3 ? 2 : 1, sil:e || "", wood:i % 5 === 4 ? "walnut" : "birch"}, sub("tray", "shape", sh)); }));
  });
  V.add("figure", (I, r) => {
    const s = sils(I, r, 6), named = (I.sil || []).length, out = [];
    const types = I.f && I.f.wall ? ["panel", "panel", "layers", "panel"] : ["stand", "layers", "panel", "stand", "tag", "layers", "duo"], H = [150, 170, 130, 190, 160, 140, 180, 120, 200, 150];
    for(let i = 0; i < 10; i++){
      const e = named ? s[i < 6 ? (i < 4 ? 0 : i - 3) % s.length : i % s.length] : s[i % s.length], ty = types[i % types.length];
      const nm = silName(e), tn = each(l => d(l, "ty_" + ty));
      out.push(item("figure", {type:ty, H:H[i], sil:e, wood:i % 4 === 3 ? "walnut" : "birch"}, nm ? each(l => `${nm[l]} · ${tn[l]}`) : sub("figure", "type", ty)));
    }
    return ten(out);
  });
  /* a THEME («рыбалка», «космос», «кошки»): the shapes its words name, made ten different ways —
     a figure on a stand, a wall picture with the word, a box with compartments and the word on the lid, a layered figure,
     a phone stand with the shape on its cheeks, a plate, a key ring, … */
  V.add("theme", (I, r) => {
    const s = sils(I, r, 3), q = String(I.q || "").trim(), w0 = fit(q, 14), word = w0 ? w0.charAt(0).toUpperCase() + w0.slice(1) : "";
    const S = i => s[i % s.length], nm = (e, k) => { const a = silName(e), b = each(l => d(l, k)); return a ? each(l => `${a[l]} · ${b[l]}`) : b; };
    const fig = (e, ty, H, extra) => item("figure", Object.assign({type:ty, H, sil:e}, extra || {}), nm(e, "ty_" + ty));
    const boxItem = () => { if(!window.KDBox) return null;
      const st = KDBox.state({type:"lid", form:"rect", W:180, D:120, H:50, pat:"frame", handle:"none", text:word, faces:word ? ["lid"] : [], dv:[1 / 3, 2 / 3], dh:[.5]}), n = (st.dv.length + 1) * (st.dh.length + 1);
      return {go:"box", state:st, hide:["type"], name:each(l => ({en:"Box with compartments", fi:"Lokerorasia", ru:"Коробка с отсеками", uk:"Коробка з відділеннями"})[l]),
        specs:[each(l => ({en:`${n} compartments`, fi:`${n} lokeroa`, ru:`отсеков: ${n}`, uk:`відділень: ${n}`})[l]), V.S_DIM(st.W, st.D, st.H)].concat(word && V.S_TEXT ? [V.S_TEXT(word)] : []), key:"box:" + JSON.stringify(st)}; };
    return ten([
      fig(S(0), "stand", 150), fig(S(0), "panel", 160, {text:word}), boxItem(), fig(S(1), "layers", 170),
      item("stand", {type:"phone", style:"arch", W:90, ang:68, sil:S(0)}, nm(S(0), "k_stand")),
      item("tray", {shape:"round", W:150, layers:1, sil:S(1)}, nm(S(1), "k_tray")),
      fig(S(0), "tag", 150), fig(S(2), "panel", 140), fig(S(2), "stand", 130), fig(S(1), "tag", 150),
      item("shelf", {type:"wall", W:200, tiers:2, text:word}, sub("shelf", "type", "wall"))
    ]);
  });
  /* ---------- DIRECTIONS: one named thing («хомячок») made every way the workshop can — then «more of this kind», endlessly ----------
     V.dirs.list(I) → the directions that fit; V.dirs.make(I, dir|"", page) → up to 10 versions never shown before in this search
     (dir "" = one of each direction). Every version keeps the requested shape — no other animals sneak in. */
  const DIRN = {all:L4("All kinds", "Kaikki", "Все виды", "Усі види"), vol:L4("3D figures", "3D-hahmot", "Объёмные", "Об'ємні"),
    panel:L4("Wall pictures", "Taulut", "Панно", "Панно"), engr:L4("Engraved", "Kaiverretut", "Гравировка", "Гравіювання"),
    stand:L4("Holders", "Telineet", "Подставки", "Підставки"), tag:L4("Key rings", "Avaimenperät", "Брелоки", "Брелоки")};
  const DIRS = ["vol", "panel", "engr", "stand", "tag"];
  const seen = new Map(), done = new Map();
  const pickR = (r, a) => a[Math.floor(r() * a.length)];
  const word = I => { const w = fit(String(I.q || "").trim(), 12); return w ? w.charAt(0).toUpperCase() + w.slice(1) : ""; };
  const mainSil = I => (I.sil || []).filter((x, i, a) => i === 0 || x.s >= a[0].s - .05).map(x => x.e).slice(0, 3);
  const named = (e, k) => { const a = silName(e), b = each(l => d(l, k)); return a ? each(l => `${a[l]} · ${b[l]}`) : b; };
  const H10 = (r, a, b) => a + 10 * Math.floor(r() * ((b - a) / 10 + 1));
  const GEN = {
    vol:(I, r, e) => { const sym = (KDSil.get(e, 150, 4) || {}).sym || 0, ty = pickR(r, sym >= .82 ? ["stand", "layers", "duo", "layers"] : ["stand", "layers", "layers"]);
      const txt = ty !== "duo" && r() < .4 ? word(I) : "";
      return item("figure", {type:ty, H:H10(r, 90, 240), sil:e, text:txt, wood:r() < .3 ? "walnut" : "birch"}, named(e, "ty_" + ty)); },
    panel:(I, r, e) => item("figure", {type:"panel", H:H10(r, 110, 250), sil:e, text:r() < .55 ? word(I) : "", wood:r() < .3 ? "walnut" : "birch"}, named(e, "ty_panel")),
    engr:(I, r, e) => { const sh = pickR(r, ["round", "oval", "square", "hex", "flower", "heart"]);
      return item("tray", {shape:sh, W:H10(r, 110, 240), layers:r() < .3 ? 2 : 1, sil:e, text:r() < .45 ? word(I) : "", wood:r() < .3 ? "walnut" : "birch"},
        each(l => `${(silName(e) || {})[l] || ""} · ${d(l, "sh_" + sh)}`.replace(/^ · /, ""))); },
    stand:(I, r, e) => { const ty = pickR(r, ["phone", "phone", "tablet", "photo", "book"]), Wb = {phone:[80, 110], tablet:[160, 230], photo:[100, 160], book:[130, 200], plate:[130, 190]}[ty];
      const sy = pickR(r, ["arch", "plain", "window", "wave"]);
      return item("stand", {type:ty, style:sy, W:Wb[0] + 5 * Math.floor(r() * ((Wb[1] - Wb[0]) / 5 + 1)), ang:62 + Math.floor(r() * 14), sil:e, text:"", wood:r() < .3 ? "walnut" : "birch"},
        each(l => `${(silName(e) || {})[l] || ""} · ${d(l, "ty_" + ty)} · ${d(l, "sy_" + sy)}`.replace(/^ · /, ""))); },
    tag:(I, r, e) => item("figure", {type:"tag", H:H10(r, 120, 210), sil:e, wood:r() < .4 ? "walnut" : "birch"}, named(e, "ty_tag"))
  };
  V.dirs = {
    name:k => DIRN[k] || DIRN.all,
    list:I => mainSil(I).length ? DIRS.slice() : [],
    make(I, dir, page){
      const ss = mainSil(I); if(!ss.length) return [];
      const id = KDI.norm(I.q || "") + "|" + (dir || ""), ck = id + "|" + page;
      if(done.has(ck)) return done.get(ck);           /* the same page again (a language switch): the same ten */
      if(!page || !seen.has(id)) seen.set(id, new Set());
      const used = seen.get(id), out = [], r = V.rng(V.hash(id + "|" + page));
      const names = new Set();          /* ten DIFFERENT things: never the same kind of piece twice in one ten */
      for(let n = 0; out.length < 10 && n < 400; n++){
        const k = dir || DIRS[(n + page) % DIRS.length], e = ss[n % ss.length];
        let x = null; try{ x = GEN[k](I, r, e); }catch(err){ x = null; }
        if(!x || used.has(x.key)) continue;
        const nm = JSON.stringify(x.name && (x.name.en || x.name)); if(names.has(nm) && n < 300) continue;
        used.add(x.key); names.add(nm); x.dir = k; out.push(x);
      }
      done.set(ck, out);
      return out;
    }
  };
  /* «anything»: what the generator adds to the ten things the workshop makes now */
  V.extra = (I, r, short) => {
    const s = sils(I, r, 3), out = [];
    if((I.sil || []).length) s.slice(0, 2).forEach((e, i) => out.push(() => item("figure", {type:i ? "layers" : "stand", H:150, sil:e, text:short || ""}, silName(e))));
    out.push(() => item("tray", {shape:"flower", W:150, layers:1, text:short || ""}, sub("tray", "shape", "flower")));
    out.push(() => item("shelf", {type:"wall", W:200, tiers:2, text:short || ""}, sub("shelf", "type", "wall")));
    out.push(() => item("stand", {type:"photo", W:120, ang:70, text:short || ""}, sub("stand", "type", "photo")));
    /* no silhouette named: no random animal either (owner: a wrong shape is worse than none) */
    return out;
  };
}
versions();
document.addEventListener("DOMContentLoaded", versions);
window.KDGen = {stand, shelf, feeder, tray, figure, hull, tab, plate, model};
})();
