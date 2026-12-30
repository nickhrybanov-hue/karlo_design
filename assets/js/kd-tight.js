/* Karlo_design — KDTight: how tightly do the parts sit in their slots? (owner, Dec 22: «перестроить макет под фанеру 3,15… сборка без клея, тугая посадка»)
   KDTight.check(model, {kerf}) puts the flat parts where the 3D view puts them, finds every place where a plate passes through a slot of another
   plate (closed holes and open notches) and measures the slot ACROSS the plate's thickness.
   squeeze = plate thickness − (drawn slot + kerf): the beam takes kerf / 2 off each side of a slot. > 0 = press fit (holds without glue), ≤ 0 = loose.
   → {n, tight, loose:[{a, b, slot, ply, sq}], min, max}   Joints that must move (another move key: doors, wheels) are left out.
   KDTight.tighten(model) → the same kit with every loose fixed slot drawn narrower (its walls moved in) up to SQUEEZE: what the laser files are made of.
   KDTight.limits(make, {base, lo, hi, tick}) → {min, max, low:reason, high:reason}: the thinnest and the thickest plywood this very piece can be made of.
     make(ply) → model. Every thickness is judged against the piece at its design thickness: a NEW clash of two parts (at rest, doors open, wheels
     turned), a part off the 300×300 sheet or thinner than 4 mm, a slot at the edge or into another slot, loose joints, other proportions = the limit. */
(function(root){
"use strict";
const KERF = .15, SQUEEZE = .05, WIDE = .65, EPS = 1e-6, LID = .2, MANY = 6, ENDS = .03, THRU = .1, LAP = .1, SPAN = .5, SLIDE = .2, TEETH = .14, CLOCK = .05, HOLD = .1;   /* WIDE = more play than this is wanted (a passage, not a joint) */
/* Easy to put together (owner, Dec 28, building the Colosseum: «просто невозможно его вставить… слои стадиона тоже давай сделай, чтобы они легко садились… тугая посадка слишком»):
   a plate that goes down over MANY parts at once (a row of seats, a crown, a roof: part.seq comes after theirs) gets LID mm of play in every slot, it is held by their number;
   In ONE place it grips (size to size): part.grip = the name of the part there, else the longest tab («в одном каком-то месте сделай, чтобы оно там зажималось, и все»).
   part.ease = v: every slot of this part gets v mm of play (0 = size to size); and no tab is squeezed at its ENDS. Every other fixed slot is size to size (before: .05 mm of press; «в одно всё вставляется нормально, во второе…»: the wood itself differs by ±.1). What turns keeps its grip. */
const inPoly = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [xi, yi] = P[i], [xj, yj] = P[j]; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const app = (M, v) => [0, 1, 2].map(i => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
const tr = M => [0, 1, 2].map(i => [M[0][i], M[1][i], M[2][i]]);
const rings = p => [p.outer].concat(p.holes || []);
const wood = (p, x, y) => inPoly(p.outer, x, y) && !(p.holes || []).some(h => inPoly(h, x, y));
/* crossings of a line P + s·D with every edge of a part, sorted */
function cuts(p, P, D){
  const out = [];
  for(const R of rings(p)) for(let i = 0, j = R.length - 1; i < R.length; j = i++){
    const ax = R[j][0] - P[0], ay = R[j][1] - P[1], ex = R[i][0] - R[j][0], ey = R[i][1] - R[j][1], det = ex * D[1] - ey * D[0]; if(Math.abs(det) < 1e-9) continue;
    const u = (D[0] * ay - D[1] * ax) / det; if(u < -EPS || u >= 1 - EPS) continue;
    out.push((ex * ay - ey * ax) / det);
  }
  return out.sort((a, b) => a - b);
}
/* a bent plate (part.bend, kd-fit.js): the flat plate that touches it at the middle of each of its slots, in the mm of the flat drawing, and the straight ends; on = where that is true */
function views(p){
  if(!p.bend) return [{p, src:p}]; const F = root.KDFit, H = F.real(p), L = p.bend.r * p.bend.a, x = p.outer.map(q => q[0]), V = new Map();
  const add = (f, on, end) => { const k = Math.round(f * 1e4), T = F.tangent(p, f); if(!V.has(k)) V.set(k, {p:Object.assign({}, p, {holes:H, pos:T.pos}), src:p, R:T.R, zone:[], end}); V.get(k).zone.push(on); };
  if(Math.max(...x) > L + 1) add(p.bend.a, [L, 1e9], 1); if(Math.min(...x) < -L - 1) add(-p.bend.a, [-1e9, -L], 1);
  H.forEach(h => { const u = h.map(q => q[0]), a = Math.min(...u), b = Math.max(...u); add(F.turnAt(p, (a + b) / 2), [a - .3, b + .3]); });
  return [...V.values()].map(v => Object.assign(v, {on:x => v.zone.some(z => x >= z[0] && x <= z[1])}));
}
function check(model, o){
  const kerf = o && o.kerf != null ? o.kerf : KERF, mat = root.KDFit.partMat;
  const Q = model.parts.flatMap(views).map(vw => { const p = vw.p, R = vw.R || mat(p), t = p.t || 3; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.outer.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); });
    [[a, b], [c, b], [a, d], [c, d]].forEach(([x, y]) => [0, t].forEach(z => { const w = app(R, [x, y, z]); for(let i = 0; i < 3; i++){ lo[i] = Math.min(lo[i], w[i] + p.pos[i]); hi[i] = Math.max(hi[i], w[i] + p.pos[i]); } }));
    return {p:Object.assign({}, p, {pos:p.pos || [0, 0, 0], src:vw.src}), on:vw.on, curve:vw.on && !vw.end, R, Ri:tr(R), n:[R[0][2], R[1][2], R[2][2]], t, lo, hi}; });
  const J = [];
  for(const A of Q) for(const B of Q){
    if(A === B || A.p.src === B.p.src || B.p.src.bare /* a shaft with teeth: nothing has its slot in it */ || (B.p.src.slip || []).some(n => A.p.src.name.startsWith(n)) /* threaded on, glides through: no press fit (the discs on the rails of the cryptex) */ || A.curve || (A.p.move || "") !== (B.p.move || "")) continue;
    if(![0, 1, 2].every(k => A.lo[k] < B.hi[k] - .2 && B.lo[k] < A.hi[k] - .2)) continue;
    if(Math.abs(A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2]) > .02) continue;          /* square joints only */
    /* the middle plane of A meets the middle plane of B in a line; walk it in both parts' own mm */
    const nA = app(B.Ri, A.n), dir = [-nA[1], nA[0]], a0 = app(A.R, [0, 0, A.t / 2]).map((v, i) => v + A.p.pos[i]), b0 = app(B.Ri, a0.map((v, i) => v - B.p.pos[i])), k = nA[0] * b0[0] + nA[1] * b0[1], P = [nA[0] * k, nA[1] * k];
    const toA = q => app(A.Ri, app(B.R, [q[0], q[1], B.t / 2]).map((v, i) => v + B.p.pos[i] - A.p.pos[i])), o0 = toA(P), o1 = toA([P[0] + dir[0], P[1] + dir[1]]), PA = [o0[0], o0[1]], DA = [o1[0] - o0[0], o1[1] - o0[1]];
    const s = cuts(A.p, PA, DA);
    for(let i = 0; i + 1 < s.length; i++){
      const L = s[i + 1] - s[i], m = (s[i] + s[i + 1]) / 2; if(L < 1 || !wood(A.p, PA[0] + DA[0] * m, PA[1] + DA[1] * m)) continue; if(A.on && !A.on(PA[0] + DA[0] * m) || B.on && !B.on(P[0] + dir[0] * m)) continue;
      /* where that piece of A stands, B must have a slot: measured at three spots, the narrowest counts */
      let slot = 1e9, top = -1e9; const hit = [];
      for(const f of [.2, .5, .8]){
        const g = s[i] + L * f, c = [P[0] + dir[0] * g, P[1] + dir[1] * g]; if(wood(B.p, c[0], c[1])) continue;
        const x = cuts(B.p, c, [nA[0], nA[1]]); let l = -1e9, r = 1e9; x.forEach(v => { if(v <= 0) l = Math.max(l, v); else r = Math.min(r, v); });
        if(r - l < (o && o.deep ? 4.2 * A.t : A.t + 1.5)){   /* deep = also the holes for a shaft of two to four strips (kd-soft.js) */ slot = Math.min(slot, r - l); top = Math.max(top, r - l); hit.push([c, l, r]); }
      }
      if(slot < 1e9 && top - slot < .06) J.push({A:A.p.src, at:[PA[0] + DA[0] * m, PA[1] + DA[1] * m], along:DA, spot:[P[0] + dir[0] * m, P[1] + dir[1] * m], get room(){ const x = cuts(B.p, this.spot, dir); let l = -99, r = 99; x.forEach(v => { if(v <= 0) l = Math.max(l, v); else r = Math.min(r, v); }); return r - l; },   /* for the clicks (kd-click.js) */
        B:B.p.src, nA:[nA[0], nA[1]], hit,   /* straight walls only: a round hole is no slot */
        a:A.p.name, b:B.p.name, slot:+slot.toFixed(3), ply:A.t, sq:+(A.t - slot - kerf).toFixed(3), len:+L.toFixed(3)});
    }
  }
  const loose = J.filter(j => { const e = j.B.slack && j.B.slack[j.a] !== undefined ? j.B.slack[j.a] : j.B.play !== undefined ? j.B.play : j.B.ease; return j.sq <= 0 && !(j.B.win && Math.abs(j.sq + j.B.win) < .1) /* part.win = v: its windows are v mm wider than the wood on purpose */ && !(e !== undefined && j.sq >= -e - .03); }), v = J.map(j => j.sq);
  return {n:J.length, tight:J.length - loose.length, loose, min:v.length ? Math.min(...v) : 0, max:v.length ? Math.max(...v) : 0, joints:J};
}

/* the walls of the slot (edges across the plate's thickness direction) move towards each other by d */
function squeeze(part, j, goal){
  const [nx, ny] = j.nA, d = (goal - j.sq) / 2, off = (q, c) => (q[0] - c[0]) * nx + (q[1] - c[1]) * ny, along = (q, c) => (q[1] - c[1]) * nx - (q[0] - c[0]) * ny;
  const mark = new Map();
  for(const [c, l, r] of j.hit) for(const [w, sg] of [[l, 1], [r, -1]]) for(const R of rings(part)) for(let i = 0, k = R.length - 1; i < R.length; k = i++){
    const a = R[k], b = R[i]; if(Math.abs(off(a, c) - w) > .015 || Math.abs(off(b, c) - w) > .015) continue;
    const u = along(a, c), v = along(b, c); if(Math.min(u, v) > .01 || Math.max(u, v) < -.01) continue;
    mark.set(a, sg); mark.set(b, sg);
    for(const [s0, st] of [[k, -1], [i, 1]]) for(let n = 1, q; n < R.length && (q = R[(s0 + st * n + R.length * 2) % R.length]) && Math.abs(off(q, c) - w) < .015 && !mark.has(q); n++) mark.set(q, sg);   /* the rest of a straight wall */
  }
  mark.forEach((sg, q) => { q[0] += sg * nx * d; q[1] += sg * ny * d; });
  return mark.size;
}
/* the ends of a closed slot stand off the tab by ENDS (after the beam) */
function free(part, j, more){
  const [nx, ny] = j.nA, dir = [-ny, nx], c = j.spot, h = j.len / 2, x = cuts(part, c, dir); let l = -1e9, r = 1e9; x.forEach(v => { if(v <= 0) l = Math.max(l, v); else r = Math.min(r, v); });
  if(r - l > j.len + .6 || r - l < j.len - .6) return 0; const w = j.hit[0][2] - j.hit[0][1], mid = (j.hit[0][2] + j.hit[0][1]) / 2; let n = 0;
  for(const [e, sg] of [[l, -1], [r, 1]]){ const d = h + (more < 0 ? more : Math.max(more || 0, ENDS, Math.min(.15, (part.play || 0) / 2))) - KERF / 2 - sg * e; if(d < .004) continue;
    for(const R of rings(part)) for(const q of R){ const u = (q[0] - c[0]) * dir[0] + (q[1] - c[1]) * dir[1], v = (q[0] - c[0]) * nx + (q[1] - c[1]) * ny; if(Math.abs(u - e) < .015 && Math.abs(v - mid) < w / 2 + .03){ q[0] += sg * d * dir[0]; q[1] += sg * d * dir[1]; n++; } } }
  return n;
}
/* the play of every plate: part.ease, or LID for a plate that comes down over many parts */
function plays(m, joints){
  const over = new Map(); joints.forEach(j => { if(!over.has(j.B)) over.set(j.B, new Set()); over.get(j.B).add(j.A); });
  over.forEach((S, B) => { if(B.play !== undefined) return; if(B.ease !== undefined){ B.play = B.ease; return; } if(B.move || B.bend || B.seq === undefined) return; const n = [...S].filter(a => a.seq !== undefined && a.seq < B.seq).length; B.play = n >= MANY && n >= S.size * .6 ? LID : 0; });
  over.forEach((S, B) => { if(!(B.play > .1) || B.grip) return; let b = null; joints.forEach(j => { if(j.B === B && (!b || j.len > b.len + .01)) b = j; }); B.grip = b.a; });
}
/* One tight slot, the others free (owner, Dec 29, a wing that goes through three plates: «если деталь держится в двух, трёх, четырёх прорезах, то один прорез делается с тугой посадкой, а остальные
   со свободной, иначе его не просунешь… всегда так делай»): a part that passes right through several plates which stand together already. The inner slot grips (of two the longer one);
   the others are size to size («делай в ноль их») with .1 mm for uneven plywood; the ends of a closed slot stand off by SPAN, so a long wing slides in. Not for what moves (shafts: every wheel is pushed on by itself) and not for a plate that only hangs on the part (an engine on a wing). */
/* would this notch, v mm wider, run over a corner of the outline? */
function crossed(B, j, v){
  const c = {outer:B.outer.map(q => q.slice()), holes:(B.holes || []).map(h => h.map(q => q.slice())), t:B.t}, side = (a, b, q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); squeeze(c, j, -v); const P = c.outer, n = P.length;
  for(let i = 0; i < n; i++) for(let k = i + 2; k < n; k++){ if(i === 0 && k === n - 1) continue; const a = P[i], b = P[i + 1], e = P[k], f = P[(k + 1) % n]; if(side(a, b, e) * side(a, b, f) < -1e-9 && side(e, f, a) * side(e, f, b) < -1e-9) return true; }
  return false;
}
function thru(m, joints){
  const J = joints.filter(j => j.sq > -WIDE && !j.A.move && !j.B.move && !j.A.bend && !j.B.bend && !j.B.keep && !j.B.hard && !(j.B.slip || j.A.slip)), near = new Map(), by = new Map(), grip = [], soft = []; let n = 0;
  const link = (a, b) => { if(!near.has(a)) near.set(a, new Set()); near.get(a).add(b); }; J.forEach(j => { link(j.A, j.B); link(j.B, j.A); });
  J.forEach(j => { const [dx, dy] = j.along, l = Math.hypot(dx, dy), N = [-dy / l, dx / l], f = (j.B.t || 3) / 2 + 1.2; if(!wood(j.A, j.at[0] + N[0] * f, j.at[1] + N[1] * f) || !wood(j.A, j.at[0] - N[0] * f, j.at[1] - N[1] * f)) return;
    if(!by.has(j.A)) by.set(j.A, []); by.get(j.A).push({j, N}); });
  by.forEach((L, A) => { const left = L.slice(); while(left.length){ const G = [left.shift()];
      for(let k = 0; k < G.length; k++) for(let i = left.length - 1; i >= 0; i--){ const a = G[k], b = left[i], par = Math.abs(a.N[0] * b.N[1] - a.N[1] * b.N[0]) < .02, gap = Math.abs((a.j.at[0] - b.j.at[0]) * a.N[0] + (a.j.at[1] - b.j.at[1]) * a.N[1]);
        const P = near.get(a.j.B), Q = near.get(b.j.B); if(par && (a.j.B === b.j.B || gap < 14 || P.has(b.j.B) || [...P].some(x => x !== A && Q.has(x)))){ G.push(b); left.splice(i, 1); } }
  if(new Set(G.map(g => g.j.B)).size < 2) continue; const N = G[0].N, pos = g => g.j.at[0] * N[0] + g.j.at[1] * N[1], P = G.map(pos), mid = (Math.min(...P) + Math.max(...P)) / 2;
      const keep = G.reduce((a, b) => { const d = Math.abs(pos(a) - mid) - Math.abs(pos(b) - mid); return d > .5 || d > -.5 && b.j.len > a.j.len + .01 ? b : a; }); grip.push(keep.j); G.forEach(g => { if(g !== keep && g.j.B !== keep.j.B) soft.push(g.j); }); } });
  /* a slot that grips one part (or one half of a long wing) stays tight for whatever else goes through it */
  const slot = j => (j.B.holes || []).findIndex(q => inPoly(q, j.spot[0], j.spot[1])), same = (a, b) => a.B === b.B && (a === b || slot(a) >= 0 && slot(a) === slot(b));
  soft.forEach(j => { const B = j.B; if(B.play !== undefined || grip.some(k => same(k, j)) || (B.slack || {})[j.a] !== undefined) return; const hole = slot(j) >= 0, v = hole ? THRU : crossed(B, j, LAP) ? 0 : LAP; if(!v) return;
    joints.filter(k => same(k, j)).forEach(k => { (B.slack = B.slack || {})[k.a] = v; if(hole) free(B, k, SPAN); n++; }); });
  return n;
}
/* THE LAST PART OF A UNIT HOLDS IT ALL (owner, Dec 29, the biplane in wood: «крайнюю детальку тугую посадку, а остальные делаем мягкие… по этому же принципу все остальные конструкторы»).
   On every shaft with three parts and more (they turn together: the same move) the parts between the two ends just slide on, the ends hold hard (owner, Dec 30: «ключевые… конечная деталька жёстко прям держалась,
   а эти просто чтобы насаживалось… ускорит сборку… по всем конструкторам»): between = SLIDE mm of play across AND along the slot, a part with teeth or a cam TEETH mm (it must not wobble); ends = HOLD mm of press.
   Along the slot counts as much: the bearings of the tank had slots .2 mm SHORTER than the shaft is wide, so each of a dozen had to be forced on. In a shooter (a clockwork) the parts between slide with CLOCK mm.
   An end that is a small round nut or cap becomes springy: two fingers of its own wood at the narrow ends of the slot, a low neck in the shaft under it, so nothing that is pushed on before needs a longer slot and wheels keep their fit (the fingers as in the drawing: springy(), lock() in studio-kits2.js).
   Only where there is wood for it, the shaft looks out far enough and nothing is hit; else the end just stays tight (a wheel on its shaft was good in wood). The wheel of a shooter keeps its grip: its teeth are a clockwork. */
const SPR = {H:1.6, S:.5, tooth:.25, wood:2.2}, box2 = P => [Math.min(...P.map(q => q[0])), Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[0])), Math.max(...P.map(q => q[1]))];
function shafts(m){
  const J = check(m, {deep:true}).joints.filter(j => j.A.move && j.A.move === j.B.move && !j.A.bend && !j.B.bend && !(j.B.slip || j.A.slip) && j.len <= 14 && Math.max(1, Math.round(j.slot / (j.A.t || 3))) * (j.A.t || 3) - j.slot > -.7 /* a wide window holds nothing: the crank pin of a locomotive only passes the wheel there */ && (j.B.holes || []).some(h => inPoly(h, j.spot[0], j.spot[1]))), by = new Map(), out = [];
  J.forEach(j => { if(!by.has(j.A)) by.set(j.A, []); by.get(j.A).push(j); });
  by.forEach((L, A) => { const left = L.slice(); while(left.length){ const a = left[0], l = Math.hypot(...a.along), U = [a.along[0] / l, a.along[1] / l], N = [-U[1], U[0]], u = j => j.at[0] * U[0] + j.at[1] * U[1], pos = j => j.at[0] * N[0] + j.at[1] * N[1];
      const G = left.filter(j => Math.abs(j.along[0] * N[0] + j.along[1] * N[1]) < .02 && Math.abs(u(j) - u(a)) < .3); G.forEach(j => left.splice(left.indexOf(j), 1));
      if(new Set(G.map(j => j.B)).size >= 3) out.push({A, U, N, mid:u(a), pos, G:G.sort((x, y) => pos(x) - pos(y))}); } });
  return out;
}
function last(m, plain){
  const L = shafts(m), room = (j, w) => { const h = j.B.holes[at(j)]; return Math.min(...h.map(z => Math.min(...j.B.outer.map((a, i) => segD(z, a, j.B.outer[(i + 1) % j.B.outer.length]))))) >= (w || 1.7); }, at = j => j.B.holes.findIndex(h => inPoly(h, j.spot[0], j.spot[1])), id = j => m.parts.indexOf(j.B) + ":" + at(j), ends = new Set(), clock = A => m.blaster && /^(hammer|trig)/.test(A.move); let soft = 0, spring = 0;
  L.forEach(s => { ends.add(id(s.G[0])); ends.add(id(s.G[s.G.length - 1])); });
  const did = new Set(), press = j => Math.max(1, Math.round(j.slot / (j.A.t || 3))) * (j.A.t || 3) - j.slot - KERF, fit = (j, v) => { if(j.slot < (j.A.t || 3) + 1.5) (j.B.slack = j.B.slack || {})[j.a] = -v; else if(!did.has(id(j))) squeeze(j.B, j, j.sq + v - press(j)); /* a shaft of two strips and more: the whole slot */ };
  const round = B => { const x = box2(B.outer), c = [(x[0] + x[2]) / 2, (x[1] + x[3]) / 2], q = B.outer.map(v => Math.hypot(v[0] - c[0], v[1] - c[1])); return Math.min(...q) > .97 * Math.max(...q); };
  L.forEach(s => s.G.forEach(j => { const B = j.B, k = id(j), h = at(j); if(B.play !== undefined || B.ease !== undefined || B.keep || B.hard && !ends.has(k)) return;
    if(ends.has(k)){ if(clock(s.A)) return; if(!B.hard && j.room + KERF < j.len - HOLD) free(B, j, -HOLD / 2); /* first along, then across: free() looks for the walls where check() saw them */ fit(j, HOLD); did.add(k); return; }
    if(!room(j)) return; /* no wood to spare beside the slot */ let v = clock(s.A) ? CLOCK : round(B) ? SLIDE : TEETH; if(!room(j, 1.55 + (v + press(j)) / 2)) v = Math.min(v, THRU);   /* little wood beside the slot: it is widened less */
    if(!did.has(k)) for(const [e, w] of [[v / 2, v], [ENDS, v], [ENDS, .03]]){ const old = B.holes[h].map(q => q.slice()); free(B, j, e); if(room(j, (w < v ? 1.51 : 1.55) + (w + press(j)) / 2)){ v = w; break; } B.holes[h] = old; }
    fit(j, -v); if(!did.has(k)) soft++; did.add(k); }));
  if(!plain && root.polygonClipping && root.KDFit && !m.chain) [0, 1].forEach(e => { const seen = new Set(); L.forEach(s => { const j = s.G[e ? s.G.length - 1 : 0], k = id(j); if(seen.has(k) || clock(s.A)) return; seen.add(k); const all = L.filter(q => q.G.some(x => id(x) === k)); if(nut(m, j, all, e)) spring++; }); });
  return {soft, spring};
}
/* the end part B of the shaft strips `all` (e = 0 | 1: at which end) becomes a springy nut; false = no room, nothing is changed */
function nut(m, j, all, e){
  const B = j.B, hi = B.holes.findIndex(h => inPoly(h, j.spot[0], j.spot[1])), H = B.holes[hi], t = B.t || 3; if(B.mat === "wheel" || /^WH/.test(B.name) /* a wheel stays as it is */ || B.holes.length > 1 || B.hard || B.keep || B.play !== undefined || H.length !== 4 || j.len < 5) return false;
  const b = box2(H), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], T = [-j.nA[1], j.nA[0]], w = [0, 1].reduce((v, k) => v + Math.abs(T[k]) * (b[2 + k] - b[k]), 0) / 2, th = [0, 1].reduce((v, k) => v + Math.abs(j.nA[k]) * (b[2 + k] - b[k]), 0) / 2, rad = B.outer.map(q => Math.hypot(q[0] - c[0], q[1] - c[1])), R0 = Math.max(...rad);
  if(Math.min(...rad) < R0 * .95 || R0 > 14.6 || Math.abs(2 * w - j.len) > .6 || Math.max(Math.abs(T[0]), Math.abs(T[1])) < .999) return false;
  const dir = e ? 1 : -1, tips = all.map(s => { const q = s.G.find(x => x.B === B), P = s.A.outer, y = v => (v[0] * s.N[0] + v[1] * s.N[1]) * dir, x = v => v[0] * s.U[0] + v[1] * s.U[1] - s.mid, E = Math.max(...P.map(y)), f = s.pos(q) * dir + t / 2, n = P.length, off = P.map(v => y(v) > f - t + .05), i = off.findIndex((v, k) => v && !off[(k + n - 1) % n]); let c = 0; while(i >= 0 && c < n && off[(i + c) % n]) c++; return {s, q, P, E, f, i, c, n, x, y, h:q.len / 2, all:off.filter(Boolean).length}; });
  /* all that looks out behind the nut is drawn anew; it must be one piece as wide as the slot */
  if(tips.some(q => q.i < 0 || q.c !== q.all || q.c > 40 || q.E - q.f < 1.35 || q.E - q.f > 3 || Math.abs(Math.abs(q.x(q.P[(q.i + q.n - 1) % q.n])) - q.h) > .02 || Math.abs(Math.abs(q.x(q.P[(q.i + q.c) % q.n])) - q.h) > .02)) return false;
  const full = tips[0].h, h = full - SPR.tooth /* the neck */, o = E => [[-t - .1, full], [-t - .1, h], [.1, h], [.25, full], [Math.max(.55, E - 1), full], [E, full - .7]], keep = m.parts.map(p => [p, p.outer, p.holes]), ring = P => [P.concat([P[0]])], back = () => { keep.forEach(([p, a, h]) => { p.outer = a; p.holes = h; }); delete B.hard; delete B.spring; tips.forEach(q => delete q.s.A.bare); return false; };
  for(const root9 of [9, 7.6]){
    const f = h - .05, top = th + .4, out = f + SPR.H + SPR.S, R = Math.max(R0, Math.hypot(out, Math.max(root9, top + SPR.S)) + SPR.wood), bx = (g, u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [c[0] + g * T[0] * u - T[1] * v, c[1] + g * T[1] * u + T[0] * v] /* mirrored, not turned: see lock() */);
    const cut = [1, -1].flatMap(g => [bx(g, f - SPR.S, -root9, f, top), bx(g, f + SPR.H, -root9, out, top + SPR.S), bx(g, f - SPR.S, top, out, top + SPR.S)]), bump = [1, -1].map(g => bx(g, h - .2, th - 1.3, f + .3, th - .1)), pc = root.polygonClipping;
    const g = pc.difference(pc.union(ring(bx(1, -f, -th, f, th)), ...cut.map(ring)), ...bump.map(ring)); if(g.length !== 1 || g[0].length !== 1) return back();
    B.holes = [g[0][0].slice(0, -1)]; if(R > R0 + .01) B.outer = Array.from({length:40}, (_, i) => [c[0] + R * Math.cos(i * Math.PI / 20), c[1] + R * Math.sin(i * Math.PI / 20)]); B.hard = true; B.spring = true;
    tips.forEach(q => { const {s, P, i, c, n, x} = q, sg = Math.sign(x(P[(i + n - 1) % n])), put = ([a, v], k) => { const X = s.mid + k * v, Y = dir * (q.f + a); return [s.U[0] * X + s.N[0] * Y, s.U[1] * X + s.N[1] * Y]; }, O = o(q.E - q.f), rest = Array.from({length:n - c}, (_, k) => P[(i + c + k) % n]); s.A.outer = rest.concat(O.map(v => put(v, sg)), O.slice().reverse().map(v => put(v, -sg))); s.A.bare = true; });
    { const me = new Set([B, ...tips.map(q => q.s.A)]), old = m._rest; if(root.KDFit.phases(m, 4).every(ps => !root.KDFit.check(m, {poses:ps, step:.6, only:me}).clashes.some(x => !(me.has(m.parts.find(p => p.name === x.a)) && me.has(m.parts.find(p => p.name === x.b)))))){
        /* no engraving on the thin fingers */
        const zone = [1, -1].map(g => bx(g, f - SPR.S - .4, -root9 - .4, out + .4, top + SPR.S + .4)), hit = q => zone.some(z => inPoly(z, q[0], q[1]));
        if(B.marks) B.marks = B.marks.filter(k => { const P = k.pts || (k.rings || []).flat(); return k.k === "circle" ? !(k.fill ? Math.hypot(k.x - c[0], k.y - c[1]) - k.r < root9 + 2 : Array.from({length:72}, (_, i) => [k.x + k.r * Math.cos(i * Math.PI / 36), k.y + k.r * Math.sin(i * Math.PI / 36)]).some(hit)) : P.length ? !P.some((a, i) => { const b = P[(i + 1) % P.length]; return [0, .25, .5, .75].some(t => hit([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); }) : false; });
        return true; } }
    back();
  }
  return false;
}
/* Fewer slots (owner, Dec 28: «перерассмотри полностью все конструкции… лишние пазы, отверстия, все лишнее поубирай»):
   · two plates are joined by two tabs, the outer ones; the tabs between them go;
   · a plate that comes down over 5 tabs and more is keyed by 4 of them, spread out; another part loses its tab there if two other parts hold it anyway.
   A tab goes together with its hole: only a plain end tab in a closed slot of its own, never on what moves, bends or goes through. part.keep = true: leave its slots and tabs alone. */
const KEYS = 4, FEW = 5;
function untab(j, joints){
  const A = j.A, B = j.B, h = (B.t || 3) / 2, [dx, dy] = j.along, l = Math.hypot(dx, dy), D = [dx / l, dy / l], N = [-D[1], D[0]], c = j.at, on = v => wood(A, c[0] + N[0] * v, c[1] + N[1] * v), far = h + 1.2;
  const up = on(far), dn = on(-far); if(up === dn) return false; const s = up ? -1 : 1, hi = (B.holes || []).findIndex(q => inPoly(q, j.spot[0], j.spot[1])); if(hi < 0) return false;
  const H = B.holes[hi]; if(H.length > 8 || joints.some(k => k !== j && k.B === B && !k.gone && inPoly(H, k.spot[0], k.spot[1]))) return false;
  const x = H.map(q => (q[0] - j.spot[0]) * j.nA[1] - (q[1] - j.spot[1]) * j.nA[0]); if(Math.max(...x) - Math.min(...x) > j.len + 1.5) return false;
  const P = A.outer, n = P.length, u = q => (q[0] - c[0]) * D[0] + (q[1] - c[1]) * D[1], d = q => ((q[0] - c[0]) * N[0] + (q[1] - c[1]) * N[1]) * s + h, tab = P.map(q => d(q) > .35 && Math.abs(u(q)) < j.len / 2 + .4), cnt = tab.filter(Boolean).length;
  if(cnt < 2 || cnt > n - 2 || P.some((q, i) => tab[i] && d(q) > 2 * h + 1.6)) return false; const first = tab.findIndex((v, i) => v && !tab[(i + n - 1) % n]); for(let i = 0; i < cnt; i++) if(!tab[(first + i) % n]) return false;
  if((A.holes || []).some(q => q.some(v => d(v) > -1.7 && Math.abs(u(v)) < j.len / 2 + 2.5))) return false;
  const a = P[(first + n - 1) % n], b = P[(first + cnt) % n], p = P[first], q = P[(first + cnt - 1) % n], cut = (o, i) => { const e = d(o), f = d(i), k = -e / (f - e); return [o[0] + (i[0] - o[0]) * k, o[1] + (i[1] - o[1]) * k]; };
  if(d(a) > .36 || d(b) > .36) return false; const out = []; for(let i = 0; i < n - cnt; i++) out.push(P[(first + cnt + i) % n]);
  if(d(a) < -.01) out.push(cut(a, p)); if(d(b) < -.01) out.push(cut(b, q)); A.outer = out; B.holes.splice(hi, 1); j.gone = true; return true;
}
function less(m, joints){
  const ok = j => !j.A.move && !j.B.move && !j.A.bend && !j.B.bend && !j.A.keep && !j.B.keep && !j.A.slip && !j.B.slip && (j.B.holes || []).some(q => inPoly(q, j.spot[0], j.spot[1])), dist = (a, b) => Math.hypot(a.spot[0] - b.spot[0], a.spot[1] - b.spot[1]);
  let n = 0; const J = joints.filter(j => j.sq > -WIDE), T = J.filter(ok), pairs = new Map(), lids = new Map();
  T.forEach(j => { let P = pairs.get(j.A); if(!P) pairs.set(j.A, P = new Map()); if(!P.has(j.B)) P.set(j.B, []); P.get(j.B).push(j); });
  pairs.forEach(P => P.forEach(L => { if(L.length < 3) return; let e = [L[0], L[1]]; L.forEach(a => L.forEach(b => { if(dist(a, b) > dist(...e)) e = [a, b]; })); L.forEach(j => { if(!e.includes(j) && untab(j, joints)) n++; }); }));
  T.forEach(j => { if(!j.gone && (j.A.seq || 0) < (j.B.seq || 0)){ if(!lids.has(j.B)) lids.set(j.B, []); lids.get(j.B).push(j); } });
  const held = (A, B) => new Set(J.filter(j => !j.gone && (j.A === A || j.B === A)).map(j => j.A === A ? j.B : j.A).filter(x => x !== B)).size;
  lids.forEach((L, B) => { if(L.length < FEW) return; const K = [L.find(j => j.a === B.grip) || L.reduce((a, b) => b.len > a.len + .01 ? b : a)];
    while(K.length < KEYS) K.push(L.filter(j => !K.includes(j)).reduce((a, b) => Math.min(...K.map(k => dist(k, b))) > Math.min(...K.map(k => dist(k, a))) + .01 ? b : a));
    L.forEach(j => { if(!K.includes(j) && held(j.A, B) >= 2 && untab(j, joints)) n++; }); });
  return n;
}
function tighten(model, plain){
  const cp = R => R.map(q => q.slice()), m = Object.assign({}, model, {raw:model.raw || model, parts:model.parts.map(p => Object.assign({}, p, {slack:undefined, outer:cp(p.outer), holes:(p.holes || []).map(cp)}))});
  let r = check(m); const gone = less(m, r.joints); if(gone) r = check(m); plays(m, r.joints); m.thru = thru(m, r.joints); m.last = last(m, plain); if(m.last.soft || m.last.spring) r = check(m); const slk = j => j.B.slack && j.B.slack[j.a], goal = j => slk(j) !== undefined ? -slk(j) : j.B.play === undefined ? SQUEEZE : j.B.grip === j.a ? 0 : -j.B.play, off = j => j.sq > -WIDE && (j.B.play !== undefined || slk(j) !== undefined ? Math.abs(j.sq - goal(j)) > .004 : j.sq < SQUEEZE - .004);
  r.joints.forEach(j => { if((!j.B.move || j.B.ease !== undefined) && !j.B.bend && !j.A.bend && j.sq > -WIDE) free(j.B, j); });
  for(let n = 0; n < 3 && r.joints.some(j => j.sq > -WIDE && (j.sq <= 0 || j.B.play !== undefined || slk(j) !== undefined) && off(j)); n++){
    let did = 0; const seen = new Set();
    r.joints.filter(off).forEach(j => { const [c, l, rr] = j.hit[0], k = m.parts.indexOf(j.B) + "|" + [c[0] + j.nA[0] * (l + rr) / 2, c[1] + j.nA[1] * (l + rr) / 2].map(v => Math.round(v * 4)).join(); if(seen.has(k)) return; seen.add(k); did += squeeze(j.B, j, goal(j)); });
    if(!did) break; r = check(m);
  }
  m.less = gone; r.loose = r.loose.filter(j => j.sq > -WIDE); r.tight = r.n - r.loose.length; m.fit = {n:r.n, tight:r.tight, loose:r.loose.map(j => ({a:j.a, b:j.b, slot:j.slot, sq:j.sq}))};
  /* springy nuts are a little bigger: never for the price of one more sheet */
  if(m.last.spring && root.KDSheet && KDSheet.tight){ const q = tighten(model, true), n = x => KDSheet.tight(x).sheets.length; if(n(m) > n(q)) return q; }
  return m;
}

/* ---------- how thin / thick may the plywood be ---------- */
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
const bb = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
const near = (P, Q, m) => { const e = bb(P), f = bb(Q); if(e[0] > f[2] + m || f[0] > e[2] + m || e[1] > f[3] + m || f[1] > e[3] + m) return false;
  return P.some(p => Q.some((a, i) => segD(p, a, Q[(i + 1) % Q.length]) < m)) || Q.some(p => P.some((a, i) => segD(p, a, P[(i + 1) % P.length]) < m)); };
const MINW = 1.5;
/* what is wrong with the kit: reason → set of part names */
function faults(m){
  const F = {clash:new Set(), sheet:new Set(), thin:new Set(), edge:new Set(), loose:new Set()};
  m.parts.forEach(p => { const b = bb(p.outer), w = b[2] - b[0], h = b[3] - b[1], H = p.bend ? root.KDFit.real(p) : p.holes || [];
    if(Math.max(w, h) > 294.01) F.sheet.add(p.name); if(Math.min(w, h) < 3.99) F.thin.add(p.name);
    if(H.some((q, i) => !q.every(v => inPoly(p.outer, v[0], v[1])) || near(q, p.outer, MINW) || H.some((z, k) => k > i && near(q, z, MINW)))) F.edge.add(p.name); });
  (m.fit ? m.fit.loose : check(m).loose).forEach(j => F.loose.add(j.a + ">" + j.b));
  root.KDFit.phases(m, 3).forEach(ps => root.KDFit.check(m, {poses:ps, step:1.3, only:root.KDFit.movers(m, ps)}).clashes.forEach(c => F.clash.add([c.a, c.b].sort().join("+"))));
  return F;
}
async function limits(make, o){
  o = o || {}; const base = o.base || 3, lo = o.lo || 2, hi = o.hi || 6, bad = o.faults || faults, size = m => { const z = m.size || {}, g = m.grows || []; return ["w", "d", "h"].filter(k => !g.includes(k)).map(k => z[k]).filter(v => v > 0); };   /* model.grows = ["w"]: a stack of plates is naturally shorter in thin plywood, that is no fault */
  const m0 = make(base), F0 = bad(m0), z0 = size(m0), memo = new Map();
  const why = async t => {
    t = Math.round(t * 100) / 100; if(memo.has(t)) return memo.get(t);
    if(o.tick) o.tick(t); await new Promise(r => setTimeout(r, 0));
    let r = "";
    try{ const m = make(t); if(!m || !m.parts.length) r = "build"; else { const z = size(m);
        if(z.some((v, i) => Math.abs(v - z0[i]) > .15 * z0[i])) r = "shape";
        else { const F = bad(m); r = ["sheet", "thin", "edge", "clash", "loose"].find(k => [...F[k]].some(n => !F0[k].has(n))) || ""; } } }
    catch(e){ r = "build"; }
    memo.set(t, r); return r;
  };
  const side = async (end, dir) => {   /* steps of 0.5 outward, then 0.1 back in */
    let good = base, bad = null, r = "";
    for(let t = base + dir * .5; dir > 0 ? t <= end + 1e-9 : t >= end - 1e-9; t += dir * .5){ r = await why(t); if(r){ bad = t; break; } good = t; }
    if(bad === null) return {v:good, r:"end"};
    for(let t = good + dir * .1; Math.abs(t - bad) > .05; t += dir * .1){ const q = await why(t); if(q){ r = q; break; } good = t; }
    return {v:Math.round(good * 10) / 10, r};
  };
  const a = await side(lo, -1), b = await side(hi, 1);
  return {min:a.v, max:b.v, low:a.r, high:b.r};
}
/* a box (box-model.js): its own faults — slots at an edge or into each other, fingers that cross, compartments that no longer fit, too little room inside */
function boxMake(d){
  const src = d.s || d.state || {};
  return t => { const st = root.KDBox.state(JSON.parse(JSON.stringify(src))); st.t = t; const M = root.KDBox.model(st, null);
    return {parts:M.list.map(i => ({name:i.name, outer:i.pt.pts, holes:i.pt.holes || []})), size:{w:st.W, d:st.D, h:M.p.HT || M.p.H}, st, t, M}; };
}
const cross = P => { const X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for(let i = 0; i < P.length; i++) for(let j = i + 2; j < P.length; j++){ if(!i && j === P.length - 1) continue; const a = P[i], b = P[i + 1], c = P[j], d = P[(j + 1) % P.length]; if(X(a, b, c) * X(a, b, d) < -1e-9 && X(c, d, a) * X(c, d, b) < -1e-9) return true; } return false; };
function boxFaults(m){
  const F = {clash:new Set(), sheet:new Set(), thin:new Set(), edge:new Set(), loose:new Set()}, s = m.st;
  m.parts.forEach(p => { const b = bb(p.outer), H = p.holes; if(Math.max(b[2] - b[0], b[3] - b[1]) > 294.01) F.sheet.add(p.name); if(Math.min(b[2] - b[0], b[3] - b[1]) < 3.99) F.thin.add(p.name);
    if(cross(p.outer)) F.clash.add(p.name); if(H.some((q, i) => !q.every(v => inPoly(p.outer, v[0], v[1])) || near(q, p.outer, MINW) || H.some((z, k) => k > i && near(q, z, MINW)))) F.edge.add(p.name); });
  if(m.t * 2 > Math.min(s.W, s.D, m.size.h) * .25) F.edge.add("room");
  const mx = root.KDBox.G && root.KDBox.G.MINC ? (L, n) => n > Math.floor((L - 2 * m.t - 10) / (10 + m.t)) : () => false; if(mx(s.W, (s.dv || []).length) || mx(s.D, (s.dh || []).length)) F.edge.add("cells");
  return F;
}
const boxLimits = (d, o) => limits(boxMake(d), Object.assign({faults:boxFaults}, o));
root.KDTight = {check, tighten, shafts, limits, faults, boxLimits, KERF, SQUEEZE};
})(typeof window !== "undefined" ? window : globalThis);
