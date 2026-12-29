/* Karlo_design — KDFit: does the kit really assemble? (owner, Dec 15: «всегда проверяй эскизы, собирай их по инструкции, все ли детали сходятся»)
   KDFit.check(model, {poses, step, margin}) puts every flat part where the 3D view puts it and samples its wood (a grid of points
   inside the outline, outside the holes, at three depths of the ply). A point of part A that lies inside the wood of part B
   (deeper than `margin`, so the 0.1 mm press fits of tabs in slots do not count) = the two parts clash: a tab with no slot, a
   plate through a plate, a wheel in a frame. Moving parts are checked at their home pose and at the poses given
   ({tur: angle, …}; nested moves through model.moves[key].parent).
   → {ok, clashes:[{a, b, n, at:[x, y, z]}], checked:pairs}. Pure geometry, no three.js; works in the browser and in Node. */
(function(root){
"use strict";
const rx = a => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const ry = a => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const rz = a => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const mul = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const app = (M, v) => [0, 1, 2].map(i => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]);
const tr = M => [0, 1, 2].map(i => [M[0][i], M[1][i], M[2][i]]);
/* rotation about an axis through the origin (Rodrigues) */
function axisRot(ax, a){
  const v = ax === "x" ? [1, 0, 0] : ax === "z" ? [0, 0, 1] : Array.isArray(ax) ? ax : [0, 1, 0], l = Math.hypot(...v) || 1, [x, y, z] = v.map(c => c / l), c = Math.cos(a), s = Math.sin(a), C = 1 - c;
  return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]];
}
function partMat(p){
  const [a, b, c] = p.rot || [0, 0, 0], R = {X:rx(a), Y:ry(b), Z:rz(c)}, o = (p.rotOrder || "XYZ").split("");
  return mul(mul(R[o[0]], R[o[1]]), R[o[2]]);
}
const inPoly = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [xi, yi] = P[i], [xj, yj] = P[j]; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const edgeD = (P, x, y) => { let d = 1e9; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [ax, ay] = P[j], [bx, by] = P[i], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)); d = Math.min(d, Math.hypot(x - ax - k * dx, y - ay - k * dy)); } return d; };
const bb2 = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
/* ---------- a plate with rows of flex cuts, bent over ribs: part.bend = {r, a}, part.flex (Dec 25) ----------
   outer / holes stay the FLAT drawing. In 3D it goes round an axis parallel to its own Y: r = radius of the middle of the thickness, a = half angle of the arc,
   beyond |x| > r·a it goes on straight. At x = 0 the inner face lies at z = 0, both sides bend down. The same formula draws it in studio3d.js.
   real(p) = its holes without the flex cuts · unbend(p, v) = a point of the bent plate → the flat drawing · facets(p, pad) = narrow flat plates with their own R and pos
   (outlines in the mm of the flat drawing; pad = how far neighbours overlap) · points(p) = corners in the world, of any part */
const FLEX = .8, slit = h => { const b = bb2(h), w = b[2] - b[0], l = b[3] - b[1]; return w <= FLEX && l > 3 * w; };
const real = p => p.bend || p.flex ? (p.holes || []).filter(h => !slit(h)) : p.holes || [];
/* the turn at the flat place x, and the plate that touches the bend there */
const turnAt = (p, x) => Math.max(-p.bend.a, Math.min(p.bend.a, x / p.bend.r));
function tangent(p, f){ const {r} = p.bend, h = (p.t || 3) / 2, R = partMat(p), s = Math.sin(f), c = Math.cos(f), o = app(R, [(r - h) * s - r * f * c, 0, (r - h) * c + r * f * s - r + h]); return {R:mul(R, ry(f)), pos:o.map((v, i) => v + (p.pos || [0, 0, 0])[i])}; }
function unbend(p, [X, Y, Z]){
  const {r, a} = p.bend, h = (p.t || 3) / 2, z = Z + r - h, g = Math.atan2(X, z); let best = null, far = 1e9;
  const put = (x, w) => { const d = Math.abs(w - h); if(d < far){ far = d; best = [x, Y, w]; } };   /* two answers (a deep U seen from inside): the one nearer to the plate */
  if(Math.abs(g) <= a) put(r * g, Math.hypot(X, z) - r + h);
  for(const f of [a, -a]){ const s = X * Math.cos(f) - z * Math.sin(f); if(s * f >= 0) put(r * f + s, X * Math.sin(f) + z * Math.cos(f) - r + h); }
  return best;
}
const clip = (P, k, v, sg) => { const o = []; P.forEach((q, i) => { const n = P[(i + 1) % P.length], a = (q[k] - v) * sg, b = (n[k] - v) * sg; if(a >= 0) o.push(q); if(a > 0 && b < 0 || a < 0 && b > 0) o.push([0, 1].map(j => q[j] + (n[j] - q[j]) * a / (a - b))); }); return o; };
function facets(p, pad){
  const {r, a} = p.bend, b = bb2(p.outer), L = r * a, n = Math.max(2, Math.ceil(2 * L / Math.max(1.5, Math.min(4, Math.sqrt(.4 * r))))), H = real(p), cuts = [b[0]].concat(Array.from({length:n + 1}, (_, i) => -L + 2 * L * i / n).filter(x => x > b[0] + .01 && x < b[2] - .01), b[2]), out = []; pad = pad || 0;
  for(let i = 0; i + 1 < cuts.length; i++){ const x0 = cuts[i] - pad, x1 = cuts[i + 1] + pad, band = P => clip(clip(P, 0, x0, 1), 0, x1, -1), o = band(p.outer); if(o.length < 3) continue;
    out.push(Object.assign({outer:o, holes:H.map(band).filter(h => h.length > 2), t:p.t || 3}, tangent(p, turnAt(p, (cuts[i] + cuts[i + 1]) / 2)))); }
  return out;
}
const points = p => (p.bend ? facets(p) : [{outer:p.outer, t:p.t || 3, R:partMat(p), pos:p.pos || [0, 0, 0]}]).flatMap(q => { const b = bb2(q.outer); return [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].flatMap(([x, y]) => [0, q.t].map(z => app(q.R, [x, y, z]).map((v, i) => v + q.pos[i]))); });
/* a flat point (x, y, z) of the drawing → the part's own mm in 3D */
const bent = (p, x, y, z) => { const {r} = p.bend, h = (p.t || 3) / 2, f = turnAt(p, x), s = x - f * r, q = r + z - h; return [q * Math.sin(f) + s * Math.cos(f), y, q * Math.cos(f) - s * Math.sin(f) - r + h]; };
/* is local (x, y) in the wood of the part, at least m from every edge? */
function wood(q, x, y, m){
  if(x < q.bb[0] || x > q.bb[2] || y < q.bb[1] || y > q.bb[3] || !inPoly(q.p.outer, x, y)) return false;
  for(let i = 0; i < q.holes.length; i++){ const h = q.holes[i], b = q.hb[i]; if(x >= b[0] - m && x <= b[2] + m && y >= b[1] - m && y <= b[3] + m && (inPoly(h, x, y) || edgeD(h, x, y) < m)) return false; }
  return edgeD(q.p.outer, x, y) >= m;
}

/* rods and levers: angle and shift from the table over one turn of the gear (as in studio3d.js) */
const tabAt = (T, th) => { const n = T.a.length - 1, u = ((th / (2 * Math.PI)) % 1 + 1) % 1 * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, g = v => v ? v[i] + (v[i + 1] - v[i]) * f : 0; return [g(T.a), g(T.x), g(T.y)]; };
/* the places to look at: closed; everything turned; machines with rods — n places over one whole turn of the gear that drives them */
function phases(model, n){
  const mv = model.moves || {}, ks = Object.keys(mv), one = {}; if(!ks.length) return [{}];
  /* parts that slide out along a path (magazine, bolt: a table and `open`, no spin): looked at on the way too; `follow` = goes together with another one */
  const slides = ks.filter(k => mv[k].tab && !mv[k].spin && !mv[k].follow), way = slides.flatMap(k => [.04, .1, .18, .28, .4, .55, .75, .999].map(f => { const o = {[k]:mv[k].open * f}; ks.forEach(j => { if(mv[j].follow === k) o[j] = o[k]; }); return o; }))
    .concat(slides.length ? ks.filter(k => typeof mv[k].open === "number" && !mv[k].tab && !mv[k].spin).map(k => mv[k].inside ? {[k]:mv[k].open, [mv[k].inside]:mv[mv[k].inside].far || mv[mv[k].inside].open} : {[k]:mv[k].open}) : []);   /* inside = a lid that opens only when its drawer is out */
  const tab = ks.find(k => mv[k].tab && mv[k].spin); if(!tab){ ks.forEach(k => { const q = mv[k]; if(q.tab) return; if(q.spin) one[k] = Math.PI / 3 * (typeof q.spin === "number" ? q.spin : 1); else if(typeof q.open === "number" && !q.inside) one[k] = q.open; }); return (Object.keys(one).length ? [{}, one] : [{}]).concat(way); }
  n = n || 8; return Array.from({length:n}, (_, i) => { const u = 2 * Math.PI * i / n / Math.abs(mv[tab].spin), o = {}; if(i) ks.forEach(k => { if(mv[k].spin) o[k] = u * mv[k].spin; }); return o; }).concat(way);
}

function check(model, opt){
  opt = opt || {};
  const step = opt.step || .8, m = opt.margin === undefined ? .22 : opt.margin, poses = opt.poses || {}, moves = model.moves || {};
  /* the world matrix (rotation + offset) of a move key at the asked pose: own turn about its origin, then the parent's */
  const moveT = key => {
    const mv = moves[key]; if(!mv || !(key in poses)) return mv && mv.parent ? moveT(mv.parent) : null;
    const tb = mv.tab && tabAt(mv.tab, poses[key]), R = axisRot(mv.axis || "y", tb ? tb[0] : poses[key]), o = mv.origin || [0, 0, 0], ro = app(R, o), own = {R, d:[o[0] - ro[0] + (tb ? tb[1] : 0), o[1] - ro[1] + (tb ? tb[2] : 0), o[2] - ro[2]]};
    const par = mv.parent ? moveT(mv.parent) : null;
    return par ? {R:mul(par.R, own.R), d:app(par.R, own.d).map((v, i) => v + par.d[i])} : own;
  };
  const Q = model.parts.map(p => {
    let R = partMat(p), pos = (p.pos || [0, 0, 0]).slice();
    const T = p.move ? moveT(p.move) : null;
    if(T){ R = mul(T.R, R); pos = app(T.R, pos).map((v, i) => v + T.d[i]); }
    const H = real(p), q = {p, R, Ri:tr(R), pos, t:p.t || 3, bb:bb2(p.outer), holes:H, hb:H.map(bb2), bend:p.bend};
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    [[q.bb[0], q.bb[1]], [q.bb[2], q.bb[1]], [q.bb[0], q.bb[3]], [q.bb[2], q.bb[3]]].forEach(([x, y]) => [0, q.t].forEach(z => {
      const w = app(R, [x, y, z]); for(let i = 0; i < 3; i++){ lo[i] = Math.min(lo[i], w[i] + pos[i]); hi[i] = Math.max(hi[i], w[i] + pos[i]); } }));
    if(p.bend){ const own = facets(Object.assign({}, p, {pos:[0, 0, 0], rot:null})); lo.fill(1e9); hi.fill(-1e9); own.forEach(f => { const b = bb2(f.outer); for(const x of [b[0], b[2]]) for(const y of [b[1], b[3]]) for(const z of [0, q.t]){ const w = app(R, app(f.R, [x, y, z]).map((v, i) => v + f.pos[i])); for(let i = 0; i < 3; i++){ lo[i] = Math.min(lo[i], w[i] + pos[i] - .05); hi[i] = Math.max(hi[i], w[i] + pos[i] + .05); } } }); }
    q.lo = lo; q.hi = hi; return q;
  });
  const clashes = []; let pairs = 0;
  for(let i = 0; i < Q.length; i++){
    const A = Q[i], others = []; if(opt.only && !opt.only.has(A.p)) continue;   /* only = a Set of parts: just these against all the others */
    for(let j = 0; j < Q.length; j++) if(j !== i && (j > i || opt.both || opt.only)){ const B = Q[j]; if([0, 1, 2].every(k => A.lo[k] < B.hi[k] - m && B.lo[k] < A.hi[k] - m)) others.push(B); }
    if(!others.length) continue;
    pairs += others.length;
    const hit = new Map();
    for(let y = A.bb[1] + step / 2; y < A.bb[3]; y += step) for(let x = A.bb[0] + step / 2; x < A.bb[2]; x += step){
      let on = null;   /* asked only where another part's box is met: the same answer, much sooner for a wide plate with many slots */
      for(const z of [A.t * .2, A.t * .5, A.t * .8]){
        const w = app(A.R, A.bend ? bent(A.p, x, y, z) : [x, y, z]).map((v, k) => v + A.pos[k]);
        for(const B of others){
          if(w[0] < B.lo[0] || w[0] > B.hi[0] || w[1] < B.lo[1] || w[1] > B.hi[1] || w[2] < B.lo[2] || w[2] > B.hi[2]) continue;
          if(on === null) on = wood(A, x, y, m); if(!on) break;
          let l = app(B.Ri, [w[0] - B.pos[0], w[1] - B.pos[1], w[2] - B.pos[2]]); if(B.bend) l = unbend(B.p, l);
          if(l[2] < m || l[2] > B.t - m || !wood(B, l[0], l[1], m)) continue;
          const h = hit.get(B); if(h) h.n++; else hit.set(B, {n:1, at:w.map(v => Math.round(v * 10) / 10), la:[x, y, z].map(v => Math.round(v * 10) / 10), lb:l.map(v => Math.round(v * 10) / 10)});
        }
      }
    }
    hit.forEach((h, B) => { const flex = (a, b) => a.move && moves[a.move] && (moves[a.move].hold || []).includes(b.name) && poses[a.move]; if(flex(A.p, B.p) || flex(B.p, A.p)) return;   /* a springy finger bends: its root stays in its slot */
      clashes.push({a:A.p.name, b:B.p.name, n:h.n, at:h.at, la:h.la, lb:h.lb}); });
  }
  return {ok:!clashes.length, clashes, checked:pairs};
}
/* the parts that stand somewhere else in these poses than at rest: only they need a look (the others were looked at at rest) → a Set for {only}; at rest: undefined = all */
function movers(model, ps){ const mv = model.moves || {}, on = k => k && (k in ps || on((mv[k] || {}).parent)); return Object.keys(ps).length ? new Set(model.parts.filter(p => on(p.move))) : undefined; }
root.KDFit = {check, partMat, phases, movers, real, slit, facets, tangent, turnAt, unbend, bent, points, woodOf:p => { const H = real(p), q = {p, bb:bb2(p.outer), holes:H, hb:H.map(bb2)}; return (x, y, m) => wood(q, x, y, m); }};
})(typeof window !== "undefined" ? window : globalThis);
