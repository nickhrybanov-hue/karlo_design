/* Karlo_design — KDClick: a part goes into its slot with a click (owner, Dec 23 2026: «когда он вставлял детальку в паз, был небольшой щелчок»).
   The end of the slot is a springy finger of the slotted plate itself (B), cut free by a thin U-shaped line; it lies flat in the plate, inside the piece,
   where a child cannot break it off. The tab (A) goes OUT mm further than the plate and has a small tooth there, on the side of the finger.
   Going in, the tooth pushes the finger aside; behind the plate the finger springs back — click — and the tab does not slip out.
   The tooth is sloped on both sides: a firm pull takes the tab out again.

      plate B from above              tab A from the side
      ┌──────────┬─┐ tip                 ┃   ┃
      │ slot     │ │                  ▒▒▒┃   ┃▒▒▒  plate, exactly as thick as the caliper says
      └────────┐ │f│                     ┃   ┃▷   tooth
               │ │i│ FREE                ┗━━━┛
               └─┴─┘ H wide
   KDClick.add(model, {bite}) → the same kit with clicks where there is room; model.click = {n, tabs, no}. Runs after KDTight.tighten, only for the
     files of the laser, so it follows the plywood typed in «Заказы»: the tooth stands LAG behind a plate of exactly that thickness.
   Owner, Dec 23: «перестраивай все наши конструкции… в дальнейшем мы используем» — every builder of flat parts has it, a new one gets it by itself.
     NOT = {kind:1} switches a builder off; CLEAN = {kind:1} keeps the springs out of upright plates (the walls of the house).
   KDClick.sample(ply) → the trial: the wall tab of the house and its slot, three strengths, the finger along and across the grain.
   KDClick.mode() / mode("off" | "soft" | "mid" | "hard") = the master's choice on this device; "mid" when nothing was chosen. KDClick.use(kind, model) adds by it.
   Bend of the finger: ε = 1.5·h·y/L² (engineering/joints.mjs, snapStrain), y = bite. */
(function(root){
"use strict";
const KERF = .15, H = 1.9, SLIT = .5, FREE = 11, LAG = .1, WOOD = 2.2, BITE = .3, NOT = {cryptex:1} /* its discs lie one on another: no tab may stick out, and everything is held by key bars and the lock disc */, CLEAN = {house:1}, BITES = {soft:.2, mid:.3, hard:.4}, KEY = "kd_click";
let OUT = 1.6;   /* 1.2 where the longer tabs would cost one more sheet */
const PC = () => root.polygonClipping, area = R => { let s = 0; for(let i = 0, j = R.length - 1; i < R.length; j = i++) s += R[j][0] * R[i][1] - R[i][0] * R[j][1]; return s / 2; };
const inPoly = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [a, b] = P[i], [d, e] = P[j]; if((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const wood = (p, x, y) => inPoly(p.outer, x, y) && !(p.holes || []).some(h => inPoly(h, x, y));
const r5 = v => Math.round(v * 1e5) / 1e5, ring = R => { const q = R.map(v => [r5(v[0]), r5(v[1])]); q.push(q[0].slice()); return [q]; };
const orient = (R, sg) => (area(R) > 0) === (sg > 0) ? R : R.reverse(), open = R => R.slice(0, -1).map(q => [q[0], q[1]]);
const run = (p, x, y, dx, dy, max) => { let s = 0; const st = .05; while(s < max && wood(p, x + dx * (s + st), y + dy * (s + st))) s += st; return s; };
const app = (M, v) => [0, 1, 2].map(i => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]), app1 = (M, v) => [0, 1, 2].map(i => M[0][i] * v[0] + M[1][i] * v[1] + M[2][i] * v[2]);

/* every tab that ends flush in a closed slot of another plate, seen from both parts.
   A: p = middle of its end, u = along the end, n = the way in. B: c = middle of the slot, along = the same u, side = across the slot */
function tabs(m, clean){
  const r = root.KDTight.check(m), list = [], seen = new Set(), no = {}, skip = k => { no[k] = (no[k] || 0) + 1; }, mat = root.KDFit.partMat;
  const all = m.parts.flatMap(p => { if(p.bend) return root.KDFit.points(p); const R = mat(p); return p.outer.map(q => app(R, [q[0], q[1], 0]).map((v, i) => v + (p.pos || [0, 0, 0])[i])); }), low = Math.min(...all.map(q => q[1]));
  const mid = [0, 1, 2].map(i => (Math.min(...all.map(q => q[i])) + Math.max(...all.map(q => q[i]))) / 2);
  r.joints.forEach(j => {
    const {A, B} = j; if(A.bend || B.bend) return skip("bend"); if(B.play > .1) return skip("easy");   /* a plate that just lies down over many parts: no clicks (kd-tight.js) */
      /* a plate that is bent over ribs: no springs in it, no teeth on it */
    const t = B.t || 3, [px, py] = j.at, u = j.along, RA = mat(A), RB = mat(B);
    if(!(B.holes || []).some(h => inPoly(h, ...j.spot))) return skip("lap");
    const face = Math.abs(RB[1][2]) < .3; if(face && clean) return skip("face");   /* a house: no springs in its walls, the tight fit holds there */
    const O = {outer:A.outer}; let n = [-u[1], u[0]], e = run(O, px, py, ...n, 40), f = run(O, px, py, -n[0], -n[1], 40);   /* the outline only: a hole beside the tab is not its end */ if(e > f){ [e, f] = [f, e]; n = [-n[0], -n[1]]; }
    if(Math.abs(e - t / 2) > .35) return skip(e > 3 ? "through" : "short");
    const id = m.parts.indexOf(A) + ":" + Math.round(px * 2) + "," + Math.round(py * 2); if(seen.has(id)) return; seen.add(id);
    const w = app(RA, [u[0], u[1], 0]), along = app1(RB, w).slice(0, 2), side = [-along[1], along[0]], c0 = app1(RB, mid.map((v, i) => v - (B.pos || [0, 0, 0])[i]));
    const down = app(RA, [n[0], n[1], 0])[1] < -.99 && (B.pos || [0, 0, 0])[1] - low < t + .1 && Math.min(...B.outer.map(q => app(RB, [q[0], q[1], 0])[1] + (B.pos || [0, 0, 0])[1])) - low < t + .1;
    const cen = j.hit[1] || j.hit[0], k = (cen[1] + cen[2]) / 2, slot = cen[2] - cen[1], c = [j.spot[0] + j.nA[0] * k, j.spot[1] + j.nA[1] * k];
    list.push({A, B, p:[px + n[0] * t / 2, py + n[1] * t / 2], u, n, w:j.len, t, room:j.room, along, side, c, slot, face, ai:m.parts.indexOf(A), bi:m.parts.indexOf(B), inward:Math.sign((c0[0] - c[0]) * side[0] + (c0[1] - c[1]) * side[1]) || 1, down});
  });
  return {list, no, n:r.n};
}
/* the end of tab T, OUT further; s = the side of the tooth (0 = no tooth, only a foot of the same height) */
function tip(T, s, bite){
  const {p, u, n, w} = T, k = bite + play(T), g = s || 1, at = ([x, y]) => [p[0] + g * u[0] * (w / 2 - x) + n[0] * y, p[1] + g * u[1] * (w / 2 - x) + n[1] * y];
  /* x = from the tooth's side into the tab, y = out of the plate */
  return (s ? [[0, -.4], [0, LAG], [-k, LAG + k * .8], [-k, LAG + k * .8 + .2], [.35, OUT], [w - .45, OUT], [w, OUT - .7], [w, -.4]] : [[0, -.4], [0, OUT - .7], [.45, OUT], [w - .45, OUT], [w, OUT - .7], [w, -.4]]).map(at);
}
const play = T => Math.max(0, Math.min(.6, T.room - T.w + 2 * KERF));   /* the tab may lean away from the finger by this much */
/* the finger at the end s of the slot, lying to the side d of it → {cut:[polygons], box} in B's own mm, or null when the plate has no wood there */
function finger(T, B, s, d){
  /* a tab longer than its slot (a hard press fit): the finger steps back by that much, or it would stay bent for ever */
  const back = Math.max(0, T.w - T.room - 2 * KERF), e0 = back > .001 ? Math.min(.3, back + .01) : 0;
  const {along:a, side:b, c, slot} = T, room = T.room + 2 * e0, at = ([x, y]) => [c[0] + s * a[0] * (room / 2 + x) + d * b[0] * y, c[1] + s * a[1] * (room / 2 + x) + d * b[1] * y];
  const y1 = slot / 2 + FREE, y0 = -slot / 2, x1 = H + SLIT;
  const cut = [[[-SLIT, slot / 2 - .02], [0, slot / 2 - .02], [0, y1], [-SLIT, y1]], [[H, y0 - SLIT], [x1, y0 - SLIT], [x1, y1], [H, y1]], [[-SLIT, y0 - SLIT], [H + .02, y0 - SLIT], [H + .02, y0], [-SLIT, y0]]];
  if(e0) cut.push([[-e0 - .1, y0], [0, y0], [0, slot / 2 + .02], [-e0 - .1, slot / 2 + .02]]);
  /* a box in the finger's own frame is whole wood = its corner is in the wood and no edge of the plate runs through it */
  const inv = q => { const x = q[0] - c[0], y = q[1] - c[1]; return [s * (x * a[0] + y * a[1]) - room / 2, d * (x * b[0] + y * b[1])]; };
  const free = (R, X0, Y0, X1, Y1) => { let p = inv(R[R.length - 1]); for(const v of R){ const q = inv(v); let t0 = 0, t1 = 1, hit = true;
      if(!(Math.max(p[0], q[0]) <= X0 || Math.min(p[0], q[0]) >= X1 || Math.max(p[1], q[1]) <= Y0 || Math.min(p[1], q[1]) >= Y1)){
        for(const [o, e, l, h] of [[p[0], q[0] - p[0], X0, X1], [p[1], q[1] - p[1], Y0, Y1]]){ if(Math.abs(e) < 1e-9){ if(o <= l || o >= h) hit = false; continue; } const u = (l - o) / e, v2 = (h - o) / e; t0 = Math.max(t0, Math.min(u, v2)); t1 = Math.min(t1, Math.max(u, v2)); }
        if(hit && t1 - t0 > 1e-6) return false; } p = q; } return true; };
  const whole = (X0, Y0, X1, Y1) => free(B.outer, X0, Y0, X1, Y1) && B.holes.every(h => free(h, X0, Y0, X1, Y1)) && wood(B, ...at([(X0 + X1) / 2, (Y0 + Y1) / 2]));
  if(!whole(.15, y0 - SLIT - WOOD, x1 + WOOD, y1 + WOOD) || !whole(-SLIT - WOOD, slot / 2 + .15, .15, y1 + WOOD)) return null;
  const zone = [[-SLIT - .4, y0 - SLIT - .4], [x1 + .4, y0 - SLIT - .4], [x1 + .4, y1 + .4], [-SLIT - .4, y1 + .4]].map(at);
  if((B.marks || []).some(k => !lines(k) && touches(k, zone))) return null;
  return {cut:cut.map(q => q.map(at)), at, zone};
}
/* engraving burns into the wood: no line may cross the thin finger. Lines are interrupted there, a filled picture sends the finger elsewhere */
const lines = k => k.fill || k.k === "text" || k.k === "rings" || k.k === "shield" ? null : k.k === "line" ? k.pts : k.k === "poly" ? k.pts.concat([k.pts[0]])
  : k.k === "rect" ? [[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h], [k.x, k.y]] : k.k === "circle" ? Array.from({length:33}, (_, i) => [k.x + k.r * Math.cos(i * Math.PI / 16), k.y + k.r * Math.sin(i * Math.PI / 16)]) : null;
const boxOf = P => [Math.min(...P.map(q => q[0])), Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[0])), Math.max(...P.map(q => q[1]))];
function touches(k, Z){ const P = k.pts || (k.rings || []).flat(), b = P.length ? boxOf(P) : k.k === "rect" ? [k.x, k.y, k.x + k.w, k.y + k.h] : (r => [k.x - r, k.y - r, k.x + r, k.y + r])(k.r || (k.size || 4) * String(k.text || "").length * .4), z = boxOf(Z); return b[0] < z[2] && b[2] > z[0] && b[1] < z[3] && b[3] > z[1]; }
function clean(B, Z){
  B.marks = (B.marks || []).flatMap(k => { const P = lines(k); if(!P || !touches(k, Z)) return [k]; const out = []; let now = [], hit = 0;
    for(let i = 0; i + 1 < P.length; i++){ const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .25)); for(let j = i ? 1 : 0; j <= n; j++){ const q = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n];
      if(inPoly(Z, ...q)){ hit = 1; if(now.length > 1) out.push(now); now = []; } else { if(now.length > 1 && j > 1 && j < n) now.pop(); now.push(q); } } }
    if(now.length > 1) out.push(now); return hit ? out.map(pts => ({k:"line", pts, lw:k.lw})) : [k]; });
}
function cutSlot(B, T, F){
  const i = B.holes.findIndex(h => inPoly(h, ...T.c)); if(i < 0) return false;
  const g = PC().union(ring(B.holes[i]), ...F.cut.map(ring)); if(g.length !== 1 || g[0].length !== 1) return false;
  B.holes = B.holes.slice(); B.holes[i] = orient(open(g[0][0]), area(B.holes[i])); return true;
}
function setTip(A, T, s, bite){ const g = PC().union(ring(A.outer), ring(tip(T, s, bite))); if(g.length !== 1 || g[0].length !== 1) return false; A.outer = orient(open(g[0][0]), area(A.outer)); return true; }

/* upright plates (the sides of a car, a tank, a stand): UP clicks on a plate, far from each other, one for a part; the other tabs just sit tight */
const UP = 4, key2 = T => T.ai + ">" + T.bi;
function build(model, bite, busy, pre){
  const m = Object.assign({}, model, {raw:model.raw || model, parts:model.parts.map(p => Object.assign({}, p))}), {list, no:no0, n} = pre || tabs(model), no = Object.assign({}, no0), done = [];
  const L = list.map((T, i) => Object.assign({}, T, {i, A:m.parts[T.ai], B:m.parts[T.bi], click:null}));
  const tryT = T => {
    if(busy.has(T.i)){ no.busy = (no.busy || 0) + 1; return false; }
    if(T.w < 5){ no.narrow = (no.narrow || 0) + 1; return false; }
    if(T.room - T.w + 2 * KERF > .62){ no.loose = (no.loose || 0) + 1; return false; }   /* a long slot: the tab would slide away from the tooth */
    for(const d of [T.inward, -T.inward]) for(const s of [1, -1]){ const F = finger(T, T.B, s, d); if(!F) continue; const o = T.A.outer, h = T.B.holes;
      if(setTip(T.A, T, s, bite) && cutSlot(T.B, T, F)){ clean(T.B, F.zone); T.click = {s, d}; done.push(T); return true; } T.A.outer = o; T.B.holes = h; }
    no.room = (no.room || 0) + 1; return false;
  };
  L.filter(T => !T.face).forEach(tryT);
  const by = new Map(); L.filter(T => T.face).forEach(T => { if(!by.has(T.bi)) by.set(T.bi, []); by.get(T.bi).push(T); });
  by.forEach(all => { let left = all.slice(); const got = [];
    while(left.length && got.length < UP){ const far = T => got.length ? Math.min(...got.map(g => Math.hypot(g.c[0] - T.c[0], g.c[1] - T.c[1]))) : -T.c[0] - T.c[1]; const T = left.reduce((a, b) => far(b) > far(a) + 1e-6 ? b : a); left = left.filter(x => x !== T);
      if(tryT(T)){ got.push(T); left = left.filter(x => key2(x) !== key2(T)); } }
    no.side = (no.side || 0) + left.length; });
  /* the lowest plate now stands on the tips of its tabs: all of them get the same height, the piece does not rock */
  const feet = done.some(T => T.down) ? L.filter(T => T.down && !T.click) : []; feet.forEach(T => setTip(T.A, T, 0, 0));
  m.click = {n:done.length, tabs:L.length, joints:n, feet:feet.length, no, bite, list:done.map(T => ({i:T.i, ai:T.ai, bi:T.bi, a:T.A.name, b:T.B.name, s:T.click.s, d:T.click.d})), flat:L.filter(T => T.down && !T.click).map(T => T.A.name)}; return {m, L, done, feet};
}
function add(model, o){
  const bite = (o && +o.bite) || BITE; if(!root.KDTight || !root.KDFit || !PC()) return model;
  try{
    const n = m => root.KDSheet ? root.KDSheet.count(m) : 0, was = n(model), pre = tabs(model, o && o.clean); let r = add1(model, bite, pre); if(n(r) <= was) return r;
    /* one more sheet of plywood for a click? no: shorter tips, then none on the big parts, then none through the floor */
    const big = pre.list.flatMap((T, i) => Math.max(...[0, 1].map(k => Math.max(...T.A.outer.map(q => q[k])) - Math.min(...T.A.outer.map(q => q[k])))) > 90 ? [i] : []), floor = pre.list.flatMap((T, i) => T.down ? [i] : []);
    try{ OUT = 1.2; for(const skip of [[], floor, big, big.concat(floor)]){ r = add1(model, bite, pre, skip); if(n(r) <= was) return r; } }finally{ OUT = 1.6; }
    return Object.assign({}, model, {click:{n:0, tabs:pre.list.length, sheet:1}});
  }catch(e){ return Object.assign({}, model, {click:{n:0, err:String(e && e.message || e).slice(0, 80)}}); }
}
function add1(model, bite, pre, skip){
  const poses = root.KDFit.phases(model, 6), busy = new Set(skip || []); let r;
  for(let k = 0; k < 6; k++){   /* a tip that runs into another part (a neighbour behind the plate, something that turns) stays as it was */
    r = build(model, bite, busy, pre); const own = new Map(), tips = r.done.concat(r.feet).map(T => { const q = Object.assign({}, T.A, {name:"tip" + T.i, holes:[], outer:tip(T, T.click ? T.click.s : 0, bite).slice(1, -1)}); own.set(q, T); return q; });
    const m = Object.assign({}, r.m, {parts:r.m.parts.concat(tips)}), only = new Set(tips), hit = new Set(), names = new Map(tips.map(q => [q.name, own.get(q)]));
    poses.forEach(ps => root.KDFit.check(m, {poses:ps, step:.45, only}).clashes.forEach(c => { const T = names.get(c.a); if(c.b !== T.A.name) hit.add(T); }));
    r.m.click.clash = hit.size; if(!hit.size) break; hit.forEach(T => busy.add(T.i));
    if([...hit].some(T => !T.click)) pre.list.forEach((T, i) => { if(T.down) busy.add(i); });   /* a foot has no room: then nothing stands on longer tabs */
  }
  return r.m;
}
function mode(v){ try{ if(v !== undefined) localStorage.setItem(KEY, v); return localStorage.getItem(KEY) || "mid"; }catch(e){ return "mid"; } }
function use(kind, model){ const b = !NOT[kind] && BITES[mode()]; return b && model ? add(model, {bite:b, clean:CLEAN[kind]}) : model; }
/* the trial: plate with six slots (row of three along the sheet, row of three across it) and three wall pieces 1, 2, 3 = soft, middle, strong */
function sample(ply){
  const t = +ply || 3, w = 14.4, room = 14.2, slot = t - .2, bites = Object.values(BITES), W = 90, D = 62, P = {name:"PLATE", t, outer:[[0, 0], [W, 0], [W, D], [0, D]], holes:[], marks:[{k:"text", x:W - 9, y:4, size:4, text:String(t).replace(".", ",")}], pos:[0, 0, 0]}, parts = [P];
  const rc = (x, y, a, b) => [[x - a / 2, y - b / 2], [x + a / 2, y - b / 2], [x + a / 2, y + b / 2], [x - a / 2, y + b / 2]];
  bites.forEach((bite, i) => {
    const cx = 13 + i * 28, A = {name:"TAB " + (i + 1), t, outer:[[0, 0], [26, 0], [26, 20], [5.8 + w, 20], [5.8 + w, 20 + t], [5.8, 20 + t], [5.8, 20], [0, 20]], holes:[], marks:[{k:"text", x:13, y:9, size:7, text:String(i + 1)}], pos:[i * 30, 0, 80]}; parts.push(A);
    for(const up of [0, 1]){
      const c = up ? [cx + 9, 17] : [cx, 38], along = up ? [0, 1] : [1, 0], side = up ? [-1, 0] : [0, 1], T = {A, B:P, w, t, room, along, side, c, slot, p:[13, 20 + t], u:[1, 0], n:[0, 1]};
      P.holes.push(up ? rc(...c, slot, room) : rc(...c, room, slot)); const F = finger(T, P, 1, 1); if(!F || !cutSlot(P, T, F)) throw new Error("sample"); if(!up) setTip(A, T, 1, bite);
      P.marks.push({k:"text", x:c[0] + (up ? 5 : -3), y:c[1] + (up ? -5 : -5), size:5, text:String(i + 1)});
    }
  });
  return {parts, plain:true, size:{w:W, h:D, d:t}};
}
root.KDClick = {sample, mode, use, BITES, add, build, tabs, tip, finger, play, NOT, CLEAN, KERF, H, SLIT, FREE, LAG, BITE};
})(typeof window !== "undefined" ? window : globalThis);
