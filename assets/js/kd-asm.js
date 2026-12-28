/* Karlo_design — KDAsm: in which order can a child really put the kit together? (owner, Dec 23: «следуешь твоей последовательности, а некоторые детальки
   уже не вставишь… проработай инструкцию деталька за деталькой, узел за узлом»)
   Taken apart on paper first: every part is looked at along its ways out (the three axes of the model and, for a tilted part, its own axes).
   A grid of rays 1 mm apart is laid along each axis; a part whose ray meets another part further on cannot leave that way while that part is there.
   Whatever leaves the finished model freely can be put back the same way: the order of taking apart, read backwards, is the guide.
   KDAsm.ways(model) → {n, dirs:[[x,y,z]…], blk:[dir][part] = Set of parts in the way, touch:[part] = Set of parts it presses against}
   KDAsm.free(W, group, rest) → the directions in which the group can leave the rest (indexes in dirs).
   Pure geometry; works in the page, in the thread and in Node. Needs kd-fit.js (partMat). */
(function(root){
"use strict";
const CELL = 1, M = .42;                       /* M: a press fit (0.1) and the tooth of the click joint are not «in the way» */
const app = (R, v) => [0, 1, 2].map(i => R[i][0] * v[0] + R[i][1] * v[1] + R[i][2] * v[2]);
const mul = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
/* where a line (x0 + s·ex, y0 + s·ey) runs through the wood of the plate: sorted [s0, s1, …] pairs */
function cuts(rings, x0, y0, ex, ey){
  const out = [];
  for(const P of rings) for(let i = 0, j = P.length - 1; i < P.length; j = i++){
    const ax = P[j][0] - x0, ay = P[j][1] - y0, bx = P[i][0] - x0, by = P[i][1] - y0, ca = ex * ay - ey * ax, cb = ex * by - ey * bx;
    if((ca > 0) === (cb > 0)) continue; const k = ca / (ca - cb); out.push((ax + (bx - ax) * k) * ex + (ay + (by - ay) * k) * ey);
  }
  return out.sort((a, b) => a - b);
}
/* the common part of two sorted interval lists */
function both(a, b){ const o = []; let i = 0, j = 0; while(i + 1 < a.length && j + 1 < b.length){ const s = Math.max(a[i], b[j]), e = Math.min(a[i + 1], b[j + 1]); if(e > s) o.push(s, e); if(a[i + 1] < b[j + 1]) i += 2; else j += 2; } return o; }

/* a bent plate (part.bend, kd-fit.js) is looked at as narrow flat facets of one part */
const facets = Q => Q.flatMap(q => q.p.bend ? root.KDFit.facets(q.p, M).map(f => { const x = f.outer.map(v => v[0]), y = f.outer.map(v => v[1]); return {i:q.i, p:q.p, R:f.R, pos:f.pos, t:q.t, rings:[f.outer].concat(f.holes), bb:[Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]}; }) : [q]);
/* What stops a bent plate from being taken off its ribs? It is elastic: opened a little it comes off outward, whatever stands radially in its slots and however deep its ends reach.
   In the way is only wood outside it that lies over its own wood: right above (as far as you like) or within OPEN mm of its outer face. → Set of parts */
const OPEN = 7;
function over(W, q){
  const F = root.KDFit, p = q.p, mine = F.woodOf(p), Ri = [0, 1, 2].map(k => q.ax[k]), out = new Set(), half = Math.max(...F.points(Object.assign({}, p, {pos:[0, 0, 0], rot:null})).map(v => Math.abs(v[0])));
  W.Q.forEach(o => { if(o === q) return; const its = F.woodOf(o.p), at = v => o.p.bend ? F.bent(o.p, ...v) : v, nx = Math.max(3, Math.ceil(o.bb[2] - o.bb[0])), ny = Math.max(3, Math.ceil(o.bb[3] - o.bb[1]));
    for(let i = 0; i < nx; i++) for(let j = 0; j < ny; j++){ const x = o.bb[0] + (o.bb[2] - o.bb[0]) * (i + .5) / nx, y = o.bb[1] + (o.bb[3] - o.bb[1]) * (j + .5) / ny; let ok = null;
      for(const z of [.15, .5, .85]){ const w = app(o.R, at([x, y, z * o.t])).map((v, k) => v + o.pos[k] - q.pos[k]), l = app(Ri, w); if(l[1] < q.bb[1] || l[1] > q.bb[3]) continue;
        const u = F.unbend(p, l), f = u[0] / p.bend.r; if(u[2] < q.t + M || u[2] > q.t + OPEN && !(Math.abs(l[0]) <= half && Math.abs(F.turnAt(p, u[0])) < Math.PI / 2)) continue;
        if(!mine(u[0], u[1], M)) continue; if(ok === null) ok = its(x, y, M); if(!ok) break; out.add(o.i); return; } } });
  return out;
}
function place(m){ return m.parts.map((p, i) => { const R = root.KDFit.partMat(p), pos = (p.pos || [0, 0, 0]).map(v => isFinite(v) ? v : 0), t = p.t || 3, rings = [p.outer].concat(root.KDFit.real(p));
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.outer.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); });
  return {i, p, R, pos, t, rings, bb:[a, b, c, d], ax:[0, 1, 2].map(k => [R[0][k], R[1][k], R[2][k]])}; }); }
/* one axis: rays on a grid, every part gives its stretches of wood on every ray. rows[u][v] = [part, from, to, …]; only = just these cells matter */
function scan(Q, d, only){
  const h = Math.abs(d[0]) < .8 ? [1, 0, 0] : [0, 1, 0], U = norm(cross(h, d)), V = cross(d, U), F = [U, V, d], cells = new Map(), zone = [];
  const put = (u, v, i, s, e, mk) => { const k = u * 4096 + v; let c = cells.get(k); if(!c){ if(!mk) return; cells.set(k, c = []); } c.push(i, s, e); };
  const all = facets(Q), parts = only ? all.filter(q => only.has(q.i)).concat(all.filter(q => !only.has(q.i))) : all;
  for(const q of parts){
    const mk = !only || only.has(q.i), L = mul(F, q.R), o = app(F, q.pos), [a, b, c, dd] = q.bb, n = L[2][2];      /* L: part → (u, v, along) */
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for(const x of [a, c]) for(const y of [b, dd]) for(const z of [0, q.t]){ const u = L[0][0] * x + L[0][1] * y + L[0][2] * z + o[0], v = L[1][0] * x + L[1][1] * y + L[1][2] * z + o[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    /* seen from the front (normal along the ray): rows of the outline */
    let U0 = Math.ceil(u0 / CELL - .5), U1 = Math.floor(u1 / CELL - .5), V0 = Math.ceil(v0 / CELL - .5), V1 = Math.floor(v1 / CELL - .5);
    if(only){ if(mk) zone.push([U0, U1, V0, V1]); else { let z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; zone.forEach(z => { if(z[0] > U1 || z[1] < U0 || z[2] > V1 || z[3] < V0) return; z0 = Math.min(z0, z[0]); z1 = Math.max(z1, z[1]); y0 = Math.min(y0, z[2]); y1 = Math.max(y1, z[3]); }); U0 = Math.max(U0, z0); U1 = Math.min(U1, z1); V0 = Math.max(V0, y0); V1 = Math.min(V1, y1); if(U0 > U1 || V0 > V1) continue; } }
    if(Math.abs(n) > .9995){
      const s = o[2] + (n > 0 ? 0 : -q.t), e = s + q.t;
      for(let u = U0; u <= U1; u++){ const uc = (u + .5) * CELL - o[0], line = du => { const w = uc + du; return cuts(q.rings, L[0][0] * w, L[0][1] * w, L[1][0], L[1][1]); };   /* the point (w, v) in the part = w·(row U) + v·(row V) */
        const iv = both(both(line(0), line(M)), line(-M));
        for(let k = 0; k < iv.length; k += 2) for(let v = Math.max(V0, Math.ceil((iv[k] + M + o[1]) / CELL - .5)); v <= V1 && (v + .5) * CELL - o[1] <= iv[k + 1] - M; v++) put(u + 2048, v + 2048, q.i, s + .1, e - .1, mk); }
      continue;
    }
    if(Math.abs(n) < .0005){
      /* seen on its edge: the ray runs in the plate; across the plate it keeps the same place */
      const N = [L[0][2], L[1][2]], T = [-N[1], N[0]], dx = L[2][0], dy = L[2][1], tx = T[0] * L[0][0] + T[1] * L[1][0], ty = T[0] * L[0][1] + T[1] * L[1][1], seen = new Map();
      for(let u = U0; u <= U1; u++) for(let v = V0; v <= V1; v++){
        const a1 = (u + .5) * CELL - o[0], b1 = (v + .5) * CELL - o[1], z = a1 * N[0] + b1 * N[1]; if(z < M || z > q.t - M) continue;
        const w = a1 * T[0] + b1 * T[1], key = Math.round(w * 100); let iv = seen.get(key);
        if(!iv){ const line = dw => cuts(q.rings, tx * (w + dw), ty * (w + dw), dx, dy); iv = both(both(line(0), line(M)), line(-M)); seen.set(key, iv); }
        for(let k = 0; k < iv.length; k += 2) if(iv[k + 1] - iv[k] > .3) put(u + 2048, v + 2048, q.i, iv[k] + o[2] + .1, iv[k + 1] + o[2] - .1, mk); }
      continue;
    }
    /* tilted: where the ray enters and leaves the slab, then the outline along that stretch */
    const e2 = [L[2][0], L[2][1]], el = Math.hypot(e2[0], e2[1]), ex = e2[0] / el, ey = e2[1] / el;
    for(let u = U0; u <= U1; u++) for(let v = V0; v <= V1; v++){
      const a1 = (u + .5) * CELL - o[0], b1 = (v + .5) * CELL - o[1], x0 = L[0][0] * a1 + L[1][0] * b1, y0 = L[0][1] * a1 + L[1][1] * b1, z0 = L[0][2] * a1 + L[1][2] * b1;
      let s = (M - z0) / n, e = (q.t - M - z0) / n; if(s > e) [s, e] = [e, s];
      if(Math.max(x0 + ex * el * s, x0 + ex * el * e) < a || Math.min(x0 + ex * el * s, x0 + ex * el * e) > c || Math.max(y0 + ey * el * s, y0 + ey * el * e) < b || Math.min(y0 + ey * el * s, y0 + ey * el * e) > dd) continue;
      const iv = cuts(q.rings, x0, y0, ex, ey); for(let k = 0; k + 1 < iv.length; k += 2){ const f = Math.max(s, (iv[k] + M) / el), g = Math.min(e, (iv[k + 1] - M) / el); if(g - f > .3) put(u + 2048, v + 2048, q.i, f + o[2], g + o[2], mk); } }
  }
  const N = Q.length, up = Q.map(() => new Set()), dn = Q.map(() => new Set());
  cells.forEach(c => { for(let a = 0; a < c.length; a += 3) for(let b = a + 3; b < c.length; b += 3){ const i = c[a], j = c[b]; if(i === j) continue; const am = c[a + 1] + c[a + 2], bm = c[b + 1] + c[b + 2];
    if(Math.min(c[a + 2], c[b + 2]) - Math.max(c[a + 1], c[b + 1]) > .5) continue;             /* the same wood twice (a deliberate tight place): not a question of the order */
    if(am < bm){ up[i].add(j); dn[j].add(i); } else { up[j].add(i); dn[i].add(j); } } });
  return [up, dn];
}
const memo = new WeakMap();
function ways(m){
  if(memo.has(m)) return memo.get(m);
  const Q = place(m), dirs = [], blk = [], main = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  main.forEach(d => { const [u, n] = scan(Q, d); dirs.push(d, d.map(v => -v)); blk.push(u, n); });
  /* tilted parts: their own three axes too */
  const own = []; Q.forEach(q => q.ax.forEach(a => { if(main.some(d => Math.abs(dot(d, a)) > .9995)) return; const k = own.find(o => Math.abs(dot(o.d, a)) > .9995); if(k) k.ids.add(q.i); else own.push({d:norm(a), ids:new Set([q.i])}); }));
  const box = Q.map(q => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; if(q.p.bend){ root.KDFit.points(q.p).forEach(w => w.forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); })); return {lo, hi}; } for(const x of [q.bb[0], q.bb[2]]) for(const y of [q.bb[1], q.bb[3]]) for(const z of [0, q.t]){ const w = app(q.R, [x, y, z]); w.forEach((v, k) => { lo[k] = Math.min(lo[k], v + q.pos[k]); hi[k] = Math.max(hi[k], v + q.pos[k]); }); } return {lo, hi}; });
  /* and what is pushed through a tilted plate goes along the plate's own normal (the wing of a turned little plane) */
  const ar = q => (q.bb[2] - q.bb[0]) * (q.bb[3] - q.bb[1]), base = own.map(o => [...o.ids]);
  own.forEach((o, n) => base[n].forEach(i => { if(Math.abs(dot(o.d, Q[i].ax[2])) < .9995) return; Q.forEach((r, j) => { if(!o.ids.has(j) && ar(r) < 1.5 * ar(Q[i]) && [0, 1, 2].every(k => box[i].lo[k] <= box[j].hi[k] - 1 && box[j].lo[k] <= box[i].hi[k] - 1)) o.ids.add(j); }); }));
  own.slice(0, 40).forEach(o => { const [u, n] = scan(Q, o.d, o.ids), lim = s => s.map((x, i) => o.ids.has(i) ? x : null); dirs.push(o.d, o.d.map(v => -v)); blk.push(lim(u), lim(n)); });
  Q.filter(q => q.p.bend).forEach(q => { const S = over({Q}, q); dirs.forEach((d, k) => { if(dot(d, q.ax[2]) > .9995 && blk[k][q.i]) blk[k][q.i] = S; }); });
  /* a bayonet disc (part.twist, the lock of the cryptex) is put over the hooks named in part.slip and then turned: along its own axis they are not in its way */
  Q.filter(q => q.p.twist).forEach(q => Q.forEach(r => { if((q.p.slip || []).some(n => r.p.name.startsWith(n))) dirs.forEach((d, k) => { if(Math.abs(dot(d, q.ax[2])) < .9995 || !blk[k][q.i] || !blk[k][r.i]) return; blk[k][q.i].delete(r.i); blk[k][r.i].delete(q.i); }); }));
  /* who presses against whom: boxes that meet (0.3 mm) and a way that is shut right there */
  const touch = Q.map((q, i) => new Set(Q.filter((r, j) => j !== i && [0, 1, 2].every(k => box[i].lo[k] <= box[j].hi[k] + .4 && box[j].lo[k] <= box[i].hi[k] + .4) && blk.some(b => b[i] && b[i].has(j))).map(r => r.i)));
  const W = {n:Q.length, dirs, blk, touch, box, Q}; memo.set(m, W); return W;
}
/* the ways a group (a Set) can leave the rest (a Set): no part of the rest is in the way of any part of the group */
function free(W, group, rest){ const out = []; W.dirs.forEach((d, k) => { for(const i of group){ const b = W.blk[k][i]; if(!b) return; for(const j of b) if(rest.has(j) && !group.has(j)) return; } out.push(k); }); return out; }
/* groups that hold one another in direction k but nobody else there: they can leave together (strongly connected parts with no arrow out) */
function sinks(W, k, R){
  const ids = [...R], ix = new Map(), low = new Map(), on = new Set(), st = [], out = []; let n = 0; const B = W.blk[k];
  if(ids.some(i => !B[i])) return out;
  for(const r of ids){ if(ix.has(r)) continue; const call = [[r, null]];
    while(call.length){ const f = call[call.length - 1], v = f[0];
      if(!f[1]){ ix.set(v, n); low.set(v, n++); st.push(v); on.add(v); f[1] = [...B[v]].filter(j => R.has(j)); f[2] = 0; }
      if(f[2] < f[1].length){ const w = f[1][f[2]++]; if(!ix.has(w)) call.push([w, null]); else if(on.has(w)) low.set(v, Math.min(low.get(v), ix.get(w))); continue; }
      call.pop(); if(call.length){ const u = call[call.length - 1][0]; low.set(u, Math.min(low.get(u), low.get(v))); }
      if(low.get(v) === ix.get(v)){ const S = new Set(); let w; do{ w = st.pop(); on.delete(w); S.add(w); }while(w !== v); if(S.size < R.size && ![...S].some(i => [...B[i]].some(j => R.has(j) && !S.has(j)))) out.push(S); } } }
  return out;
}
/* a way out with a bend: a little along one axis, then straight away (a handle behind an edge, a bolt with its knob). Slow, only for what has no straight way */
function bend(W, i, R){
  const m = W.Q, q = m[i], rest = [...R].filter(j => j !== i).map(j => m[j].p), D = W.dirs.slice(0, 6), span = 1.2 * Math.max(...[0, 1, 2].map(k => Math.max(...[...R].map(j => W.box[j].hi[k])) - Math.min(...[...R].map(j => W.box[j].lo[k]))));
  const at = v => { const p = Object.assign({}, q.p, {pos:q.pos.map((x, k) => x + v[k]), move:undefined}); return !root.KDFit.check({parts:[p].concat(rest), moves:{}}, {margin:M, step:1, only:new Set([p])}).clashes.length; };
  for(let a = 0; a < 6; a++) for(let s = 1.5; s <= 45; s += 1.5){ const o = D[a].map(v => v * s); if(!at(o)) break;
    if(s % 3) continue; for(let b = 0; b < 6; b++){ if(b >> 1 === a >> 1) continue; let ok = 1; for(let t = 2; t < span && ok; t += 2) if(!at(o.map((v, k) => v + D[b][k] * t))) ok = 0; if(ok) return {via:o, dir:b}; } }
  return null;
}
/* parts in one piece? → number of separate heaps among the ids */
function heaps(W, S){ const left = new Set(S); let n = 0; while(left.size){ n++; const q = [left.values().next().value]; left.delete(q[0]); while(q.length) for(const j of W.touch[q.pop()]) if(left.has(j)){ left.delete(j); q.push(j); } } return n; }
/* the order of putting together. rank[i] = where the kit's own plan wants the part (small = early); units = [Set…] things worth building on the table first.
   → [{ids:[…], out:[directions it can leave = comes from], via, sub:[the same list for a unit]}…] in the order of building; lock = parts nobody could free */
function order(m, rank, units){
  const W = ways(m), area = W.Q.map(q => (q.bb[2] - q.bb[0]) * (q.bb[3] - q.bb[1])), big = Math.max(...area), avg = S => { let a = 0; S.forEach(i => a += rank[i]); return a / S.size; };
  const take = (R0, US) => {
    const R = new Set(R0), out = []; let last = -1;
    US = US.filter(U => [...U].every(i => R.has(i)));
    US = US.filter(U => { if(U.size < 2 || U.size >= R.size || heaps(W, U) > 1) return false; const a0 = Math.min(...[...U].map(i => rank[i])), a1 = Math.max(...[...U].map(i => rank[i])); if([...R].filter(j => !U.has(j) && rank[j] > a0 && rank[j] < a1).length > 2) return false;   /* the kit itself builds it in several goes */
      const r = Math.min(...[...U].map(i => rank[i])), low = new Set([...R].filter(j => !U.has(j) && rank[j] < r && [...U].some(i => W.touch[i].has(j)))); return !low.size || free(W, U, low).length > 0; });
    while(R.size > 1){
      const own = US.filter(U => !US.some(V => V !== U && V.size > U.size && [...U].every(i => V.has(i))));   /* a unit inside a unit (the axle of a side) waits for its turn there */
      const inU = new Map(); own.forEach(U => U.forEach(i => inU.set(i, U)));
      const h0 = heaps(W, R), tidy = S => { const x = new Set(R); S.forEach(i => x.delete(i)); return heaps(W, x) <= h0 - (h0 > 1 && [...S].every(i => ![...W.touch[i]].some(j => R.has(j) && !S.has(j))) ? 1 : 0); };
      const cand = []; own.forEach(U => { const f = free(W, U, R); if(f.length) cand.push({S:U, f, r:avg(U), u:1}); });
      const one = []; for(const i of R){ const S = new Set([i]), f = free(W, S, R); if(f.length) one.push({S, f, r:rank[i], u:0, i}); }
      const sort = L => L.sort((a, b) => b.r - a.r || (b.i === undefined ? 0 : b.i) - (a.i === undefined ? 0 : a.i));
      const now = sort(cand.concat(one.filter(c => !inU.has(c.i)))); let pick = now.find(c => tidy(c.S));
      /* what should come last cannot leave on its own: either small things that come off right now hold it (a crank before a cabin: they go on after it),
         or it leaves together with its neighbours (a sail, the little plane, the swinging ship): then that is a unit, built on the table */
      if(pick){ const free1 = new Set(now.flatMap(c => [...c.S])), X = sort(own.map(U => ({S:U, r:avg(U)})).concat([...R].filter(i => !inU.has(i)).map(i => ({S:new Set([i]), r:rank[i], i})))).filter(x => x.r > pick.r + .9 && ![...x.S].every(i => free1.has(i))).slice(0, 14);
        let found = null; for(const x of X){ let best = null;
          for(let k = 0; k < 6 && !found; k++){ const C = new Set(), q = [...x.S]; while(q.length && C.size < R.size / 2){ for(const j of W.blk[k][q.pop()] || []) if(R.has(j) && !x.S.has(j) && !C.has(j)){ C.add(j); q.push(j); } }
            if(!C.size || C.size >= R.size / 2) continue;
            if(C.size < 5 && [...C].every(j => area[j] < big * .2)){ const c = sort(now.filter(c => [...c.S].every(j => C.has(j)))).find(c => tidy(c.S)); if(c){ found = c; break; } }
            const S = new Set([...x.S, ...C]); if(S.size < 3 || S.size > R.size * .6 || Math.min(...[...S].map(i => rank[i])) <= pick.r || heaps(W, S) > 1 || !tidy(S) || US.some(U => { let n = 0; U.forEach(i => { if(S.has(i)) n++; }); return n && n < U.size; })) continue;
            if(!best || S.size < best.S.size) best = {S, k}; }
          if(!found && best) found = {S:best.S, f:free(W, best.S, R), u:1, r:x.r}; if(found) break; }
        if(found) pick = found; }
      if(!pick) pick = sort(one.filter(c => inU.has(c.i))).find(c => tidy(c.S)) || sort(cand.concat(one))[0];
      if(!pick){ let best = null; for(let k = 0; k < 6; k++) for(const S of sinks(W, k, R)) if(S.size > 1 && (!best || S.size < best.size)) best = S;
        if(best){ if(best.size > R.size / 2 + 1){ const o = new Set([...R].filter(i => !best.has(i))); const f = free(W, o, R); if(f.length) best = o; } pick = {S:best, f:free(W, best, R), u:1}; } }
      /* part.bent = the kit knows that this part goes in with a small shift (the round plates of a drum): its turn is not put off until nothing else moves */
      for(const i of R) if(m.parts[i].bent && (!pick || rank[i] > pick.r)){ const b = bend(W, i, R); if(b){ pick = {S:new Set([i]), f:[b.dir], via:b.via, u:0}; break; } }
      if(!pick){ for(const i of [...R].sort((a, b) => rank[b] - rank[a])){ const b = bend(W, i, R); if(b){ pick = {S:new Set([i]), f:[b.dir], via:b.via, u:0}; break; } } }
      if(!pick){ out.push({ids:[...R].sort((a, b) => rank[a] - rank[b]), out:[], lock:true}); R.clear(); break; }
      const S = [...pick.S]; S.forEach(i => R.delete(i));
      const inside = US.filter(U => S.length > U.size && [...U].every(i => pick.S.has(i)));
      if(US.includes(pick.S)) US = US.filter(U => U !== pick.S && ![...U].every(i => pick.S.has(i))); else US = US.filter(U => !S.some(i => U.has(i)) || (pick.u ? false : (U.delete(S[0]), U.size > 1)));
      out.push(S.length > 1 ? {ids:S, out:pick.f, rest:[...R], sub:take(pick.S, inside)} : {ids:S, out:pick.f, via:pick.via, rest:[...R]});
    }
    if(R.size) out.push({ids:[...R], out:[], rest:[]});
    return out.reverse();
  };
  return {W, list:take(m.parts.map((p, i) => i), (units || []).map(u => new Set(u)))};
}
root.KDAsm = {ways, free, sinks, bend, heaps, order, cuts, both, M};
})(typeof window !== "undefined" ? window : globalThis);
