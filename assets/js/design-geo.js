/* Karlo_design — raster geometry for the design generator (no DOM, also runs in Node for the silhouette build script).
   A shape is filled into a grid (cell = mm), and the grid answers what polygon maths answers badly for laser parts:
   offsets (erode / dilate with a true Euclidean distance), «every bridge ≥ 4 mm» (open = erode + dilate),
   the biggest connected piece, holes filled, the points with the most wood round them (toothpick dowels),
   and back to outlines (marching squares → simplified, smoothed rings in mm).
   window.KDG / module.exports = {grid, rasterize, edt, erode, dilate, open, close, largest, fillHoles, contours, rings, simplify,
   smooth, area, bbox, pip, offset, clean, deepest}. */
(function(root){
"use strict";
const area = r => { let s = 0; for(let i = 0, n = r.length; i < n; i++){ const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const bbox = rs => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; rs.forEach(r => r.forEach(([x, y]) => { if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; })); return {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0}; };
function pip(p, r){ let c = false; for(let i = 0, j = r.length - 1; i < r.length; j = i++){ const a = r[i], b = r[j]; if((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }

/* a grid that covers the rings with `pad` mm round them; cell ≈ mm per cell (made coarser if the grid would be too big) */
function grid(rs, cell, pad, max){
  const b = bbox(rs); max = max || 420; pad = pad || 0;
  let c = cell; while((b.w + 2 * pad) / c > max || (b.h + 2 * pad) / c > max) c *= 1.25;
  const w = Math.ceil((b.w + 2 * pad) / c) + 3, h = Math.ceil((b.h + 2 * pad) / c) + 3;
  return {x0:b.x0 - pad - c, y0:b.y0 - pad - c, c, w, h, m:new Uint8Array(w * h)};
}
const like = (g, m) => ({x0:g.x0, y0:g.y0, c:g.c, w:g.w, h:g.h, m:m || new Uint8Array(g.w * g.h)});
/* fill rings into the grid (cell centres), rule "nonzero" (fonts) or "evenodd" */
function rasterize(g, rs, rule){
  const {x0, y0, c, w, h, m} = g, ev = rule === "evenodd";
  for(let j = 0; j < h; j++){
    const y = y0 + (j + .5) * c, xs = [];
    rs.forEach(r => { for(let i = 0, n = r.length; i < n; i++){ const a = r[i], b = r[(i + 1) % n];
      if((a[1] <= y) !== (b[1] <= y)){ xs.push([a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), a[1] < b[1] ? 1 : -1]); } } });
    if(!xs.length) continue;
    xs.sort((p, q) => p[0] - q[0]);
    let wn = 0;
    for(let k = 0; k < xs.length - 1; k++){
      wn = ev ? wn ^ 1 : wn + xs[k][1];
      if(ev ? wn : wn !== 0){
        const i0 = Math.max(0, Math.ceil((xs[k][0] - x0) / c - .5)), i1 = Math.min(w - 1, Math.floor((xs[k + 1][0] - x0) / c - .5));
        for(let i = i0; i <= i1; i++) m[j * w + i] = 1;
      }
    }
  }
  return g;
}
/* squared Euclidean distance (in cells) from every cell to the nearest cell where m == !val (Felzenszwalb & Huttenlocher) */
function edt(g, val){
  const {w, h, m} = g, INF = 1e20, d = new Float64Array(w * h), n = Math.max(w, h);
  const f = new Float64Array(n), z = new Float64Array(n + 1), v = new Int32Array(n), o = new Float64Array(n);
  const tgt = val === undefined ? 1 : val;
  for(let i = 0; i < w * h; i++) d[i] = m[i] === tgt ? INF : 0;
  const pass = (len, get, set) => {
    for(let q = 0; q < len; q++) f[q] = get(q);
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for(let q = 1; q < len; q++){
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while(s <= z[k]){ k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for(let q = 0; q < len; q++){ while(z[k + 1] < q) k++; o[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
    for(let q = 0; q < len; q++) set(q, o[q]);
  };
  for(let i = 0; i < w; i++) pass(h, q => d[q * w + i], (q, x) => { d[q * w + i] = x; });
  for(let j = 0; j < h; j++) pass(w, q => d[j * w + q], (q, x) => { d[j * w + q] = x; });
  return d;
}
/* erode / dilate by r mm (round structuring element) */
function erode(g, r){ const d = edt(g, 1), k = (r / g.c + .5) ** 2, o = like(g); for(let i = 0; i < d.length; i++) o.m[i] = g.m[i] && d[i] > k ? 1 : 0; return o; }
function dilate(g, r){ const d = edt(g, 0), k = (r / g.c + .5) ** 2, o = like(g); for(let i = 0; i < d.length; i++) o.m[i] = g.m[i] || d[i] <= k ? 1 : 0; return o; }
const open = (g, r) => dilate(erode(g, r), r);
const close = (g, r) => erode(dilate(g, r), r);
/* connected pieces (4-neighbour); keep the biggest, or every piece over `min` share of it */
function largest(g, min){
  const {w, h, m} = g, lab = new Int32Array(w * h), sizes = [0], st = [];
  for(let s = 0; s < w * h; s++){
    if(!m[s] || lab[s]) continue;
    const id = sizes.length; let n = 0; st.push(s); lab[s] = id;
    while(st.length){ const p = st.pop(); n++; const x = p % w, y = (p / w) | 0;
      if(x > 0 && m[p - 1] && !lab[p - 1]){ lab[p - 1] = id; st.push(p - 1); }
      if(x < w - 1 && m[p + 1] && !lab[p + 1]){ lab[p + 1] = id; st.push(p + 1); }
      if(y > 0 && m[p - w] && !lab[p - w]){ lab[p - w] = id; st.push(p - w); }
      if(y < h - 1 && m[p + w] && !lab[p + w]){ lab[p + w] = id; st.push(p + w); } }
    sizes.push(n);
  }
  let b = 0; for(let i = 1; i < sizes.length; i++) if(sizes[i] > sizes[b]) b = i;
  const o = like(g);
  for(let i = 0; i < w * h; i++) o.m[i] = lab[i] && (lab[i] === b || (min && sizes[lab[i]] >= sizes[b] * min)) ? 1 : 0;
  o.pieces = sizes.length - 1; o.kept = sizes[b];
  return o;
}
function fillHoles(g){
  const {w, h, m} = g, out = new Uint8Array(w * h), st = [];
  for(let i = 0; i < w; i++){ st.push(i, (h - 1) * w + i); } for(let j = 0; j < h; j++){ st.push(j * w, j * w + w - 1); }
  while(st.length){ const p = st.pop(); if(out[p] || m[p]) continue; out[p] = 1; const x = p % w, y = (p / w) | 0;
    if(x > 0) st.push(p - 1); if(x < w - 1) st.push(p + 1); if(y > 0) st.push(p - w); if(y < h - 1) st.push(p + w); }
  const o = like(g); for(let i = 0; i < w * h; i++) o.m[i] = out[i] ? 0 : 1; return o;
}
const count = g => { let n = 0; for(let i = 0; i < g.m.length; i++) n += g.m[i]; return n; };
/* marching squares over cell centres → closed rings in mm (edge midpoints), any orientation */
function contours(g){
  const {w, h, m, x0, y0, c} = g, at = (i, j) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : m[j * w + i];
  /* edge ids: horizontal edge between (i,j)-(i+1,j) = 2*((j+1)*(w+2)+(i+1)), vertical (i,j)-(i,j+1) = that + 1 */
  const W2 = w + 2, hid = (i, j) => 2 * ((j + 1) * W2 + (i + 1)), vid = (i, j) => 2 * ((j + 1) * W2 + (i + 1)) + 1;
  const pt = id => { const v = id & 1, k = id >> 1, i = k % W2 - 1, j = ((k / W2) | 0) - 1; return v ? [x0 + (i + .5) * c, y0 + (j + 1) * c] : [x0 + (i + 1) * c, y0 + (j + .5) * c]; };
  const adj = new Map(), link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for(let j = -1; j < h; j++) for(let i = -1; i < w; i++){
    const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1), code = a | b << 1 | e << 2 | d << 3;
    if(code === 0 || code === 15) continue;
    const T = hid(i, j), B = hid(i, j + 1), L = vid(i, j), R = vid(i + 1, j);
    switch(code){
      case 1: case 14: link(T, L); break; case 2: case 13: link(T, R); break; case 4: case 11: link(R, B); break; case 8: case 7: link(L, B); break;
      case 3: case 12: link(L, R); break; case 6: case 9: link(T, B); break;
      case 5: link(T, R); link(L, B); break;   /* saddles: the diagonal pair stays apart */
      case 10: link(T, L); link(R, B); break;
    }
  }
  const out = [], seen = new Set();
  for(const s of adj.keys()){
    if(seen.has(s)) continue;
    const ring = []; let p = s, prev = -1;
    while(!seen.has(p)){ seen.add(p); ring.push(pt(p)); const nb = adj.get(p) || []; const nx = nb[0] !== prev ? nb[0] : nb[1]; prev = p; if(nx === undefined) break; p = nx; }
    if(ring.length >= 4) out.push(ring);
  }
  return out;
}
/* closed-ring Ramer–Douglas–Peucker */
function simplify(r, tol){
  if(r.length < 5) return r;
  const sd = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
  const rdp = (pts) => { const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
    while(st.length){ const [a, b] = st.pop(); let md = 0, mi = -1; for(let i = a + 1; i < b; i++){ const d = sd(pts[i], pts[a], pts[b]); if(d > md){ md = d; mi = i; } }
      if(md > tol){ keep[mi] = 1; st.push([a, mi], [mi, b]); } }
    return pts.filter((_, i) => keep[i]); };
  let far = 0, fd = 0; r.forEach((p, i) => { const d = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); if(d > fd){ fd = d; far = i; } });
  const A = rdp(r.slice(0, far + 1)), B = rdp(r.slice(far).concat([r[0]]));
  return A.concat(B.slice(1, -1));
}
function smooth(r, k){
  let p = r;
  for(let n = 0; n < (k || 1); n++){ const q = []; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } p = q; }
  return p;
}
/* grid → tidy rings: biggest first, counter-clockwise (y up), smoothed and simplified */
function rings(g, tol, sm){
  return contours(g).map(r => { let q = sm === 0 ? r : smooth(r, sm || 1); q = simplify(q, tol || g.c * .35); if(area(q) < 0) q.reverse(); return q; })
    .filter(r => Math.abs(area(r)) > g.c * g.c * 4).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
}
/* the outline of rings (nonzero) grown (d > 0) or shrunk (d < 0) by |d| mm; the biggest piece only */
function offset(rs, d, cell){
  const g = rasterize(grid(rs, cell || .4, Math.max(0, d) + 1), rs, "nonzero");
  const o = largest(d >= 0 ? dilate(g, d) : erode(g, -d));
  return o.kept ? rings(o)[0] || null : null;
}
/* laser-safe outline: holes filled, bridges thinner than `minW` mm removed, one piece. → {ring, lost (share of area), grid} */
function clean(rs, minW, cell){
  const g = fillHoles(rasterize(grid(rs, cell || .4, 2), rs, "nonzero")), n0 = count(g);
  const o = fillHoles(largest(open(g, minW / 2)));
  const r = rings(o)[0] || null;
  return {ring:r, lost:n0 ? 1 - count(o) / n0 : 1, grid:o};
}
/* the cells with the most wood round them: up to n points ≥ `edge` mm from the edge and ≥ `apart` mm from each other */
function deepest(g, n, edge, apart){
  const d = edt(g, 1), cand = [];
  for(let i = 0; i < d.length; i++) if(g.m[i] && Math.sqrt(d[i]) * g.c >= edge) cand.push([Math.sqrt(d[i]), i]);
  cand.sort((a, b) => b[0] - a[0]);
  const out = [];
  for(const [, i] of cand){
    const p = [g.x0 + (i % g.w + .5) * g.c, g.y0 + (((i / g.w) | 0) + .5) * g.c];
    if(out.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= apart)){ out.push(p); if(out.length >= n) break; }
  }
  return out;
}
const KDG = {grid, like, rasterize, edt, erode, dilate, open, close, largest, fillHoles, count, contours, rings, simplify, smooth, area, bbox, pip, offset, clean, deepest};
if(typeof module !== "undefined" && module.exports) module.exports = KDG; else root.KDG = KDG;
})(typeof window !== "undefined" ? window : globalThis);
