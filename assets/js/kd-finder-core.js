/* Karlo_design — KDFinder: which part of the kit is lying in front of the camera? (owner, Dec 23 2026: «наводит на детальку — и показывается, куда эту детальку вставить»)
   Pure arithmetic: no page, no library, no server. Runs in Node (tests/kits/finder.cjs) and as its own background thread (kd-finder.js starts it).
     prepare(model, {cut}) → lib      the kit's shapes; parts of one shape = one class; cut = the outlines the laser really cuts (kd-tight.js, kd-click.js)
     segment({data, w, h}) → seg      the one light wooden plate on the table: outline and holes with parts of a pixel; or {why:"none|edge|small|weak"}
     match(lib, seg) → {cands, sure, why}   every candidate is laid over the outline with a real camera (tilt, turn, distance, lens), both sides up
     find(lib, img) = segment + match
   How it is sure: E = how badly the drawn part and the seen one disagree along their edges (in units of the usual camera error). `sure` needs a good fit AND a clear
   distance to the next SHAPE. The limits in SURE come from the test (`node tests/kits/finder.cjs calibrate`), they are not guesses.
   The real size cannot be seen in one picture: parts of the same form and another size stay together in `cands` (the child chooses, the length in cm helps). */
(function(root){
"use strict";
const N = 72, TAU = Math.PI * 2, F0 = .8;   /* N = rays of the first look; F0 = lens of a phone: focal length / long side of the picture */
/* limits of a sure answer, worked out by the test: q = mean misfit, gap = distance to the next shape, px = size of the part in the picture; far = a little more misfit is let through when nothing else is anywhere near */
const DOUBT = {q:.2, gap:30, n:5};
const SURE = {q:.6, gap:20, px:55, far:{q:.8, gap:100}};

/* ---------- small geometry ---------- */
const areaOf = R => { let s = 0; for(let i = 0, j = R.length - 1; i < R.length; j = i++) s += R[j][0] * R[i][1] - R[i][0] * R[j][1]; return s / 2; };
const clean = R => { const o = []; for(const p of R){ const q = o[o.length - 1]; if(!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) o.push([p[0], p[1]]); } while(o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-4) o.pop(); return o; };
/* centre and spread of the filled outline */
function moments(R){
  let a = 0, x = 0, y = 0, xx = 0, xy = 0, yy = 0; const ox = R[0][0], oy = R[0][1];
  for(let i = 0, j = R.length - 1; i < R.length; j = i++){ const x0 = R[j][0] - ox, y0 = R[j][1] - oy, x1 = R[i][0] - ox, y1 = R[i][1] - oy, c = x0 * y1 - x1 * y0; a += c; x += (x0 + x1) * c; y += (y0 + y1) * c; xx += (x0 * x0 + x0 * x1 + x1 * x1) * c; yy += (y0 * y0 + y0 * y1 + y1 * y1) * c; xy += (x0 * y1 + 2 * x0 * y0 + 2 * x1 * y1 + x1 * y0) * c; }
  a /= 2; x /= 6 * a; y /= 6 * a; return {a:Math.abs(a), x:x + ox, y:y + oy, xx:xx / 12 / a - x * x, yy:yy / 12 / a - y * y, xy:xy / 24 / a - x * y};
}
/* symmetric square root of the spread and its inverse: after the inverse every shape has the same spread in all directions, only a turn is left */
function white(m){
  const s = Math.sqrt(Math.max(1e-12, m.xx * m.yy - m.xy * m.xy)), t = Math.sqrt(m.xx + m.yy + 2 * s), r = [(m.xx + s) / t, m.xy / t, m.xy / t, (m.yy + s) / t], d = r[0] * r[3] - r[1] * r[2];
  return {r, i:[r[3] / d, -r[1] / d, -r[2] / d, r[0] / d]};
}
/* the first look: along N rays from the centre — how far the wood reaches, and how much of the way is hole */
function rays(rings, m, W){
  const far = new Float32Array(N), hole = new Float32Array(N), I = W.i;
  rings.forEach((R, k) => { let px = 0, py = 0; const n = R.length;
    for(let i = -1; i < n; i++){ const p = R[(i + n) % n], X = p[0] - m.x, Y = p[1] - m.y, x = I[0] * X + I[1] * Y, y = I[2] * X + I[3] * Y;
      if(i >= 0){ const c = px * y - py * x; if(Math.abs(c) > 1e-9){ let a = Math.atan2(py, px) / TAU * N - .371, b = Math.atan2(y, x) / TAU * N - .371; const s = c > 0 ? 1 : -1; if(s < 0){ const q = a; a = b; b = q; } if(b < a) b += N;
          for(let j = Math.ceil(a); j < b; j++){ const t = (j + .371) * TAU / N, dx = Math.cos(t), dy = Math.sin(t), den = dx * (y - py) - dy * (x - px); if(Math.abs(den) < 1e-12) continue; const r = (px * (y - py) - py * (x - px)) / den, jj = ((j % N) + N) % N; if(r <= 0) continue; if(!k){ if(r > far[jj]) far[jj] = r; } else hole[jj] -= s * r * r / 2; } } }
      px = x; py = y; } });
  for(let j = 0; j < N; j++) if(!far[j]) far[j] = (far[(j + 1) % N] + far[(j + N - 1) % N]) / 2;   /* a ray through a corner */
  return {far, hole};
}
/* nearest point of the outline for every cell of a grid (two sweeps) */
function nearGrid(P, n, x0, y0, st, w, h){
  const at = new Int32Array(w * h).fill(-1), D = new Float32Array(w * h).fill(1e9);
  for(let k = 0; k < n; k++){ const i = Math.round((P[k * 2] - x0) / st), j = Math.round((P[k * 2 + 1] - y0) / st); if(i < 0 || j < 0 || i >= w || j >= h) continue; const c = j * w + i, d = (x0 + i * st - P[k * 2]) ** 2 + (y0 + j * st - P[k * 2 + 1]) ** 2; if(d < D[c]){ D[c] = d; at[c] = k; } }
  const see = (c, i, j, o) => { const k = at[o]; if(k < 0 || k === at[c]) return; const dx = x0 + i * st - P[k * 2], dy = y0 + j * st - P[k * 2 + 1], d = dx * dx + dy * dy; if(d < D[c]){ D[c] = d; at[c] = k; } };
  for(let r = 0; r < 2; r++){
    for(let j = 0; j < h; j++){ for(let i = 0; i < w; i++){ const c = j * w + i; if(i) see(c, i, j, c - 1); if(j){ see(c, i, j, c - w); if(i) see(c, i, j, c - w - 1); if(i < w - 1) see(c, i, j, c - w + 1); } } for(let i = w - 2; i >= 0; i--) see(j * w + i, i, j, j * w + i + 1); }
    for(let j = h - 1; j >= 0; j--){ for(let i = w - 1; i >= 0; i--){ const c = j * w + i; if(i < w - 1) see(c, i, j, c + 1); if(j < h - 1){ see(c, i, j, c + w); if(i) see(c, i, j, c + w - 1); if(i < w - 1) see(c, i, j, c + w + 1); } } for(let i = 1; i < w; i++) see(j * w + i, i, j, j * w + i - 1); }
  }
  return {at, x0, y0, st, w, h};
}
const cell = (G, x, y) => { let i = Math.round((x - G.x0) / G.st), j = Math.round((y - G.y0) / G.st); i = i < 0 ? 0 : i >= G.w ? G.w - 1 : i; j = j < 0 ? 0 : j >= G.h ? G.h - 1 : j; return G.at[j * G.w + i]; };

/* ---------- the kit's shapes ---------- */
/* one drawing to compare with: rings in mm round the centre of the outline, points along the edges with the outward normal, how wide the wood or the gap is there */
/* where the engraving lies (cells of .5 mm or so): dark lines there are no edges of the part */
function burnt(marks, at, x0, y0, x1, y1){
  const st = Math.max(.35, Math.max(x1 - x0, y1 - y0) / 260), w = Math.ceil((x1 - x0) / st) + 1, h = Math.ceil((y1 - y0) / st) + 1, M = new Uint8Array(w * h);
  const dot = (x, y, r) => { const [u, v] = at([x, y]), a = (u - x0) / st, b = (v - y0) / st, q = r / st; for(let j = Math.max(0, Math.ceil(b - q)); j <= Math.min(h - 1, b + q); j++) for(let i = Math.max(0, Math.ceil(a - q)); i <= Math.min(w - 1, a + q); i++) M[j * w + i] = 1; };
  const line = (P, r, shut) => { for(let i = 0; i < P.length - (shut ? 0 : 1); i++){ const a = P[i], b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / st)); for(let j = 0; j <= n; j++) dot(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, r); } };
  marks.forEach(k => { const r = (k.lw || .6) / 2 + .7; if(k.k === "text"){ const s = k.size || 4, W = s * .36 * String(k.text || "").length + .5; for(let x = -W; x <= W; x += .7) dot(k.x + x, k.y, s * .55); } else if(k.k === "circle" || k.k === "shield") line(Array.from({length:48}, (_, i) => [k.x + k.r * Math.cos(i * Math.PI / 24), k.y + k.r * Math.sin(i * Math.PI / 24)]), k.k === "shield" ? k.r * .6 : r, true);
    else if(k.k === "rect") line([[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]], r, true); else (k.rings || (k.pts ? [k.pts] : [])).forEach(R => line(R, r, k.k !== "line")); });
  /* a burnt field (2): where it reaches the edge of a hole, the camera sees dark on dark and no edge at all */
  marks.forEach(k => { if(!k.fill && k.k !== "rings") return; const R = (k.rings || (k.pts ? [k.pts] : k.k === "rect" ? [[[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]]] : k.r ? [Array.from({length:32}, (_, i) => [k.x + k.r * Math.cos(i * Math.PI / 16), k.y + k.r * Math.sin(i * Math.PI / 16)])] : [])).map(r => r.map(at));
    for(let j = 0; j < h; j++){ const y = y0 + j * st + 1e-4, X = []; R.forEach(r => r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if(a[1] > y !== b[1] > y) X.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); })); X.sort((a, b) => a - b); for(let q = 0; q + 1 < X.length; q += 2) for(let i = Math.max(0, Math.ceil((X[q] - x0) / st)); i <= Math.min(w - 1, (X[q + 1] - x0) / st); i++) M[j * w + i] = 2; } });
  const get = (x, y) => { const i = Math.round((x - x0) / st), j = Math.round((y - y0) / st); return i >= 0 && j >= 0 && i < w && j < h ? M[j * w + i] : 0; };
  return {M, has:(x, y) => get(x, y) > 0, field:(x, y) => get(x, y) === 2};
}
function template(outer, holes, mirror, marks){
  let rings = [outer, ...holes].map(clean).filter(r => r.length > 2 && Math.abs(areaOf(r)) > .5); const s = mirror ? -1 : 1; let m = moments(rings[0]); const mid = m;
  rings = rings.map((R, k) => { const q = R.map(p => [s * (p[0] - m.x), p[1] - m.y]); return (areaOf(q) > 0) === !k ? q : q.reverse(); });   /* wood is always on the left of the way */
  m = moments(rings[0]); const W = white(m), per = rings.reduce((a, R) => a + R.reduce((b, p, i) => b + Math.hypot(p[0] - R[(i + 1) % R.length][0], p[1] - R[(i + 1) % R.length][1]), 0), 0), ds = Math.max(.35, Math.min(2.5, per / 260));
  const P = [], Q = [], L = [], ring = []; rings.forEach((R, k) => R.forEach((a, i) => { const b = R[(i + 1) % R.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / ds)), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; for(let j = 0; j < n; j++){ const t = (j + .5) / n; P.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); Q.push(nx, ny); L.push(l / n); ring.push(k); } }));
  const n = L.length, wide = new Float32Array(n), S = []; rings.forEach(R => R.forEach((a, i) => { const b = R[(i + 1) % R.length]; S.push(a[0], a[1], b[0], b[1]); }));
  for(let k = 0; k < n; k++){ const x = P[k * 2], y = P[k * 2 + 1], dx = Q[k * 2], dy = Q[k * 2 + 1]; let r = 9; for(let j = 0; j < S.length; j += 4){ const ax = S[j] - x, ay = S[j + 1] - y, bx = S[j + 2] - x, by = S[j + 3] - y, ca = dx * ay - dy * ax, cb = dx * by - dy * bx; if((ca > 0) === (cb > 0)) continue; const u = ca / (ca - cb), d = Math.abs((ax + (bx - ax) * u) * dx + (ay + (by - ay) * u) * dy); if(d > .02 && d < r) r = d; } wide[k] = r; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; rings[0].forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
  const T = {rings, P:Float32Array.from(P), Q:Float32Array.from(Q), L:Float32Array.from(L), ring:Uint8Array.from(ring.map(v => Math.min(v, 255))), wide, n, m, W, S:rays(rings, m, W), mirror:!!mirror, per, size:Math.max(x1 - x0, y1 - y0), diag:Math.hypot(x1 - x0, y1 - y0), G:null, dark:marks && marks.length ? burnt(marks, p => [s * (p[0] - mid.x), p[1] - mid.y], x0, y0, x1, y1) : null};
  T.dim = new Float32Array(n).fill(1); if(T.dark) for(let k = 0; k < n; k++) if(T.dark.field(P[k * 2] - .9 * Q[k * 2], P[k * 2 + 1] - .9 * Q[k * 2 + 1])) T.dim[k] = .12;
  T.thin = Math.hypot(...W.r) ** 2 / (2 * Math.abs(W.r[0] * W.r[3] - W.r[1] * W.r[2])) * 2;   /* about length : width */
  T.grid = () => { if(T.G) return T.G; const pad = .3 * T.diag + 2, st = (T.diag + 2 * pad) / 170; return T.G = nearGrid(T.P, n, x0 - pad, y0 - pad, st, Math.ceil((x1 - x0 + 2 * pad) / st) + 1, Math.ceil((y1 - y0 + 2 * pad) / st) + 1); };
  return T;
}
/* how far two drawings are apart at the best turn (same size, no tilt): largest distance in mm, or 99 */
function apart(A, B){
  if(Math.abs(A.m.a - B.m.a) > .04 * A.m.a + 3 || A.rings.length !== B.rings.length || Math.abs(A.diag - B.diag) > .06 * A.diag + 1.5) return 99;
  let best = 99; const sc = turns(A.S, B.S, 1).slice(0, 5);
  for(const h of sc){ let c = Math.cos(h.a), s = Math.sin(h.a), tx = 0, ty = 0, worst = 0;
    for(let it = 0; it < 18; it++){ let a = 0, b = 0, d = 0, e = 0, f = 0, g = 0, u = 0, v = 0, w = 0; worst = 0; const G = B.grid();   /* rigid fit: a small turn and a shift */
      for(let k = 0; k < A.n; k++){ const x = c * A.P[k * 2] - s * A.P[k * 2 + 1] + tx, y = s * A.P[k * 2] + c * A.P[k * 2 + 1] + ty, j = cell(G, x, y), nx = B.Q[j * 2], ny = B.Q[j * 2 + 1], r = nx * (x - B.P[j * 2]) + ny * (y - B.P[j * 2 + 1]), J = nx * -y + ny * x; const q = Math.hypot(x - B.P[j * 2], y - B.P[j * 2 + 1]); worst = Math.max(worst, Math.abs(r), q > 2.2 ? q : 0); if(Math.abs(r) > (it < 4 ? 15 : 3)) continue; a += J * J; b += J * nx; d += J * ny; e += nx * nx; f += nx * ny; g += ny * ny; u -= J * r; v -= nx * r; w -= ny * r; }
      const X = solve([[a + 1e-6, b, d], [b, e + 1e-6, f], [d, f, g + 1e-6]], [u, v, w]); if(!X) break; const C = Math.cos(X[0]), S = Math.sin(X[0]); [c, s] = [C * c - S * s, S * c + C * s]; [tx, ty] = [C * tx - S * ty + X[1], S * tx + C * ty + X[2]]; if(Math.abs(X[0]) < 1e-5 && Math.abs(X[1]) + Math.abs(X[2]) < 1e-4) break; }
    if(worst < 6){ worst = 0;   /* exactly: point to edge */
      for(let k = 0; k < A.n && worst < best; k++){ const x = c * A.P[k * 2] - s * A.P[k * 2 + 1] + tx, y = s * A.P[k * 2] + c * A.P[k * 2 + 1] + ty; let d = 1e9; for(const R of B.rings) for(let i = 0, j = R.length - 1; i < R.length; j = i++){ const ex = R[i][0] - R[j][0], ey = R[i][1] - R[j][1], u = Math.max(0, Math.min(1, ((x - R[j][0]) * ex + (y - R[j][1]) * ey) / (ex * ex + ey * ey))), q = (x - R[j][0] - u * ex) ** 2 + (y - R[j][1] - u * ey) ** 2; if(q < d) d = q; } worst = Math.max(worst, Math.sqrt(d)); } }
    best = Math.min(best, worst); if(best < .3) break; }
  return best;
}
function solve(A, b){ const n = b.length; for(let i = 0; i < n; i++){ let p = i; for(let k = i + 1; k < n; k++) if(Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; if(Math.abs(A[p][i]) < 1e-12) return null; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for(let k = i + 1; k < n; k++){ const f = A[k][i] / A[i][i]; if(!f) continue; for(let j = i; j < n; j++) A[k][j] -= f * A[i][j]; b[k] -= f * b[i]; } } for(let i = n - 1; i >= 0; i--){ for(let j = i + 1; j < n; j++) b[i] -= A[i][j] * b[j]; b[i] /= A[i][i]; } return b; }
/* the turns at which two «first looks» agree: [{a = angle, d = difference}], the best first */
function turns(A, B, wh){
  const d = new Float32Array(N); for(let s = 0; s < N; s++){ let v = 0; for(let i = 0; i < N; i++){ let j = i + s; if(j >= N) j -= N; const x = A.far[i] - B.far[j], y = A.hole[i] - B.hole[j]; v += x * x + wh * Math.min(y * y, .5); } d[s] = v / N; }
  const out = []; for(let s = 0; s < N; s++){ const l = d[(s + N - 1) % N], r = d[(s + 1) % N]; if(d[s] <= l && d[s] < r || d[s] < l && d[s] <= r) out.push({a:(s + .5 * (l - r) / Math.max(1e-9, l + r - 2 * d[s])) * TAU / N, d:d[s]}); }
  if(!out.length) for(let s = 0; s < N; s += 9) out.push({a:s * TAU / N, d:d[s]});   /* a plain disc: any turn */
  return out.sort((x, y) => x.d - y.d);
}
/* what is engraved: parts with the same outline and another drawing are not the same part */
const lookOf = p => (p.marks || []).map(k => k.k + (k.fill ? "f" : "") + (k.text || "") + ":" + Math.round((k.pts ? k.pts.reduce((s, q, i) => i ? s + Math.hypot(q[0] - k.pts[i - 1][0], q[1] - k.pts[i - 1][1]) : 0, 0) : k.rings ? k.rings.length * 100 : (k.r || 0) * 6 + (k.w || 0) + (k.h || 0) + (k.size || 0)) / 2)).sort().join("|");
/* the same cuts, from either side: holes and corners in the same places, not only the same area (a click spring may sit on the other side of a mirrored twin) */
function twins(p, q){
  const all = r => [r.outer, ...(r.holes || [])], n = r => all(r).length + "," + all(r).reduce((s, R) => s + R.length, 0); if(p.holes && q.holes && p.holes.length !== q.holes.length) return false; if(n(p) === n(q) && all(p).every((R, k) => R.length === all(q)[k].length && R.every((v, i) => Math.abs(v[0] - all(q)[k][i][0]) < .15 && Math.abs(v[1] - all(q)[k][i][1]) < .15))) return true;
  const A = template(p.outer, p.holes || [], false); return [false, true].some(m => { const B = template(q.outer, q.holes || [], m); return apart(A, B) < .3 && apart(B, A) < .3; });
}
const SAME = .45;   /* mm: parts that differ by less are one shape for the eye and for the fingers */
function prepare(model, opt){
  const cut = opt && opt.cut || model, P = model.parts, cls = [], key = p => [p.outer, ...(p.holes || [])].map(R => R.map(q => Math.round(q[0] * 20) + "," + Math.round(q[1] * 20)).join(" ")).join("|"), seen = new Map();
  P.forEach((p, i) => {
    const k = key(p); let c = seen.get(k);
    if(!c){ const T = template(p.outer, p.holes || [], false); c = cls.find(q => apart(T, q.base) < SAME && apart(q.base, T) < SAME);
      if(!c){ const M = template(p.outer, p.holes || [], true); c = cls.find(q => apart(M, q.base) < SAME && apart(q.base, M) < SAME); if(!c){ c = {id:cls.length, parts:[], base:T, both:M, T:[], cm:T.size / 10}; cls.push(c); } }
      seen.set(k, c); }
    c.parts.push(i);
  });
  cls.forEach(c => {
    const twoSided = !(apart(c.both, c.base) < .25), kinds = new Map(); c.looks = [];
    c.parts.forEach(i => { const l = lookOf(P[i]); let g = c.looks.find(x => x.l === l); if(!g) c.looks.push(g = {l, parts:[]}); g.parts.push(i); });
    /* the plain drawing and, where the laser cuts something else (click, tight slots), that one: at most three different */
    const list = [P[c.parts[0]]]; c.parts.forEach(i => { const q = cut.parts[i]; if(q && list.length < 5 && !list.some(x => x === q || lookOf(x) === lookOf(q) && twins(x, q))) list.push(q); });
    const near = (R, S) => { const T = template(R.outer, R.holes || [], S, R.marks); T.cls = c.id; return T; };
    /* the outline may be the same from both sides, the engraving not: then both sides too */
    list.forEach(p => { const a = near(p, false), b = near(p, true); c.T.push(a); let d = 0, n = 0; if(!twoSided && a.dark) for(let i = 0; i < a.dark.M.length; i++){ if(a.dark.M[i]) n++; if(!a.dark.M[i] !== !b.dark.M[i]) d++; } if(twoSided || d > n * .15) c.T.push(b); });
    delete c.both; delete c.base; c.looks = c.looks.map(g => g.parts);
  });
  return {classes:cls, of:i => cls.find(c => c.parts.includes(i))};
}

/* ---------- the picture → outline and holes ---------- */
function shrink(img, x0, y0, w, h, st){   /* mean of st × st pixels, three planes 0…255 */
  const o = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)], D = img.data, W = img.w, k = 1 / (st * st);
  for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ let r = 0, g = 0, b = 0; for(let v = 0; v < st; v++){ let p = ((y0 + j * st + v) * W + x0 + i * st) * 4; for(let u = 0; u < st; u++, p += 4){ r += D[p]; g += D[p + 1]; b += D[p + 2]; } } const c = j * w + i; o[0][c] = r * k; o[1][c] = g * k; o[2][c] = b * k; }
  return o;
}
/* a plane a + b·x + c·y through the marked cells of each layer, outliers dropped (uneven light); lim = keep within lim × usual error */
function planes(F, mask, w, h, rounds, step){
  const idx = []; for(let j = 0; j < h; j += step) for(let i = (j * 7) % step; i < w; i += step) if(mask[j * w + i]) idx.push(j * w + i); if(idx.length < 12) return null;
  let use = idx, co = null;
  for(let r = 0; r < rounds; r++){
    let n = 0, x = 0, y = 0, xx = 0, xy = 0, yy = 0; use.forEach(c => { const X = (c % w) / w - .5, Y = ((c / w) | 0) / h - .5; n++; x += X; y += Y; xx += X * X; xy += X * Y; yy += Y * Y; });
    co = F.map(f => { let a = 0, b = 0, d = 0; use.forEach(c => { const v = f[c]; a += v; b += v * ((c % w) / w - .5); d += v * (((c / w) | 0) / h - .5); }); const e = n * .004; return solve([[n, x, y], [x, xx + e, xy], [y, xy, yy + e]], [a, b, d]) || [a / n, 0, 0]; });
    if(r === rounds - 1) break;
    const err = idx.map(c => { const X = (c % w) / w - .5, Y = ((c / w) | 0) / h - .5; let s = 0; co.forEach((k, i) => { s += Math.abs(F[i][c] - k[0] - k[1] * X - k[2] * Y); }); return s; }), srt = err.slice().sort((a, b) => a - b), cap = 2.4 * srt[srt.length >> 1] + 1e-6; use = idx.filter((c, i) => err[i] <= cap); if(use.length < 12) use = idx;
  }
  return {co, use, at:(i, c) => co[i][0] + co[i][1] * ((c % w) / w - .5) + co[i][2] * (((c / w) | 0) / h - .5)};
}
const inv3 = m => { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C || 1e-12; return [A / D, (c * h - b * i) / D, (b * f - c * e) / D, B / D, (a * i - c * g) / D, (c * d - a * f) / D, C / D, (b * g - a * h) / D, (a * e - b * d) / D]; };
const cov = (F, use, at, floor) => { const m = [floor[0], 0, 0, 0, floor[1], 0, 0, 0, floor[2]], n = use.length || 1; use.forEach(c => { const v = [0, 1, 2].map(i => F[i][c] - at(i, c)); for(let i = 0; i < 3; i++) for(let j = 0; j < 3; j++) m[i * 3 + j] += v[i] * v[j] / n; }); return m; };
/* connected pieces of a mask: label map and [{n, x0, y0, x1, y1, sx, sy}] */
function pieces(M, w, h){
  const L = new Int32Array(w * h), out = [null], st = new Int32Array(w * h);
  for(let s = 0; s < w * h; s++){ if(!M[s] || L[s]) continue; const id = out.length, o = {id, n:0, x0:w, y0:h, x1:0, y1:0, sx:0, sy:0}; let k = 0; st[k++] = s; L[s] = id;
    while(k){ const c = st[--k], x = c % w, y = (c / w) | 0; o.n++; o.sx += x; o.sy += y; if(x < o.x0) o.x0 = x; if(x > o.x1) o.x1 = x; if(y < o.y0) o.y0 = y; if(y > o.y1) o.y1 = y;
      if(x && M[c - 1] && !L[c - 1]) L[st[k++] = c - 1] = id; if(x < w - 1 && M[c + 1] && !L[c + 1]) L[st[k++] = c + 1] = id; if(y && M[c - w] && !L[c - w]) L[st[k++] = c - w] = id; if(y < h - 1 && M[c + w] && !L[c + w]) L[st[k++] = c + w] = id; }
    out.push(o); }
  return {L, list:out};
}
/* grow (r > 0) or eat away (r < 0) a mask by square steps */
function grow(M, w, h, r){ const v = r > 0 ? 1 : 0; let A = M; for(let k = 0; k < Math.abs(r); k++){ const B = Uint8Array.from(A); for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const c = j * w + i; if(!!A[c] === !!v) continue; if(i && !!A[c - 1] === !!v || i < w - 1 && !!A[c + 1] === !!v || j && !!A[c - w] === !!v || j < h - 1 && !!A[c + w] === !!v) B[c] = v; else if(!v && (!i || !j || i === w - 1 || j === h - 1)) B[c] = 0; } A = B; } return A; }
function blur(S, w, h){ const T = new Float32Array(w * h), O = new Float32Array(w * h); for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const c = j * w + i; T[c] = .22 * (S[i ? c - 1 : c] + S[i < w - 1 ? c + 1 : c]) + .56 * S[c]; } for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const c = j * w + i; O[c] = .22 * (T[j ? c - w : c] + T[j < h - 1 ? c + w : c]) + .56 * T[c]; } return O; }
/* lines where the map crosses .5, wood on the left, with parts of a cell */
function lines(S, w, h){
  const nx = new Map(), pt = new Map(), H = (i, j) => (j * w + i) * 2, V = (i, j) => (j * w + i) * 2 + 1, cut = (a, b) => (.5 - a) / (b - a);
  const put = (a, b) => { nx.set(a, b); };
  for(let j = 0; j < h - 1; j++) for(let i = 0; i < w - 1; i++){
    const c = j * w + i, a = S[c], b = S[c + 1], d = S[c + w + 1], e = S[c + w], k = (a > .5 ? 1 : 0) | (b > .5 ? 2 : 0) | (d > .5 ? 4 : 0) | (e > .5 ? 8 : 0); if(!k || k === 15) continue;
    const T = H(i, j), R = V(i + 1, j), B = H(i, j + 1), Lf = V(i, j); if((a > .5) !== (b > .5) && !pt.has(T)) pt.set(T, [i + cut(a, b), j]); if((b > .5) !== (d > .5) && !pt.has(R)) pt.set(R, [i + 1, j + cut(b, d)]); if((e > .5) !== (d > .5) && !pt.has(B)) pt.set(B, [i + cut(e, d), j + 1]); if((a > .5) !== (e > .5) && !pt.has(Lf)) pt.set(Lf, [i, j + cut(a, e)]);
    /* y goes down: the same turning sense for every line (outside one way, holes the other) */
    switch(k){ case 1: put(T, Lf); break; case 2: put(R, T); break; case 3: put(R, Lf); break; case 4: put(B, R); break; case 6: put(B, T); break; case 7: put(B, Lf); break; case 8: put(Lf, B); break; case 9: put(T, B); break; case 11: put(R, B); break; case 12: put(Lf, R); break; case 13: put(T, R); break; case 14: put(Lf, T); break;
      case 5: put(T, Lf); put(B, R); break; case 10: put(R, T); put(Lf, B); break; }
  }
  const out = []; while(nx.size){ const s = nx.keys().next().value; let c = s; const R = []; while(nx.has(c)){ const n = nx.get(c); nx.delete(c); R.push(pt.get(c)); c = n; } if(c === s && R.length > 5) out.push(R); }
  return out;
}
function segment(img){
  const W = img.w, H = img.h, long = Math.max(W, H), st = Math.max(1, Math.round(long / 200)), w = Math.floor(W / st), h = Math.floor(H / st), n = w * h;
  /* 1. the table = what lies along the edge of the picture; how unlike it is every cell? In logarithms a shadow only changes the first layer */
  const rgb = shrink(img, 0, 0, w, h, st), lg = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for(let c = 0; c < n; c++){ const r = Math.log(rgb[0][c] + 14), g = Math.log(rgb[1][c] + 14), b = Math.log(rgb[2][c] + 14); lg[0][c] = (r + g + b) / 3; lg[1][c] = r - g; lg[2][c] = g - b; }
  const rim = new Uint8Array(n), mw = Math.max(3, Math.round(Math.min(w, h) * .09)); for(let j = 0; j < h; j++) for(let i = 0; i < w; i++) if(i < mw || j < mw || i >= w - mw || j >= h - mw) rim[j * w + i] = 1;
  let bg = planes(lg, rim, w, h, 4, 2); const Cg = cov(lg, bg.use, bg.at, [.09, .0022, .0035]), I = inv3(Cg), dt = Cg[4] * Cg[8] - Cg[5] * Cg[5], D = new Float32Array(n), hist = new Float32Array(64);
  for(let c = 0; c < n; c++){ const a = lg[0][c] - bg.at(0, c), b = lg[1][c] - bg.at(1, c), d = lg[2][c] - bg.at(2, c); let q = a * (I[0] * a + 2 * I[1] * b + 2 * I[2] * d) + b * (I[4] * b + 2 * I[5] * d) + I[8] * d * d; if(a < 0) q = Math.min(q, (Cg[8] * b * b - 2 * Cg[5] * b * d + Cg[4] * d * d) / dt);   /* darker than the table and of the same colour = shadow or a hole, never the part */ D[c] = Math.min(12, Math.sqrt(Math.max(0, q))); hist[Math.min(63, D[c] / 12 * 64 | 0)]++; }
  let tot = 0, sum = 0; hist.forEach((v, i) => { tot += v; sum += v * i; }); let wb = 0, sb = 0, top = -1, cutAt = 16; for(let i = 0; i < 63; i++){ wb += hist[i]; sb += hist[i] * i; const wf = tot - wb; if(!wb || !wf) continue; const v = wb * wf * (sb / wb - (sum - sb) / wf) ** 2; if(v > top){ top = v; cutAt = i + 1; } }
  let th = Math.max(1.7, Math.min(4.5, cutAt / 64 * 12)), best = null, lab = null;
  for(const k of [1, .7]){ const M = new Uint8Array(n); for(let c = 0; c < n; c++) M[c] = D[c] > th * k ? 1 : 0; lab = pieces(grow(M, w, h, 1), w, h); best = null;
    lab.list.forEach(o => { if(!o || o.n < 14) return; const dx = (o.sx / o.n / w - .5) * 2, dy = (o.sy / o.n / h - .5) * 2, v = Math.sqrt(o.n) * (1 - .55 * Math.min(1, Math.hypot(dx, dy))), edge = (o.x0 <= 0) + (o.y0 <= 0) + (o.x1 >= w - 1) + (o.y1 >= h - 1); const u = edge > 1 ? v * .3 : v; if(!best || u > best.v) best = {o, v:u, edge}; });
    if(best) break; }
  if(!best) return {why:"none"}; const o = best.o; if(o.n > .8 * n) return {why:"none"};
  if(best.edge) return {why:"edge", box:[o.x0 * st, o.y0 * st, (o.x1 + 1) * st, (o.y1 + 1) * st]};
  /* 2. closer: the piece alone, at most ~320 cells long, full pixels where it is small */
  const bl = Math.max(o.x1 - o.x0, o.y1 - o.y0) + 1, pad = Math.max(3, Math.round(bl * .16)), X0 = Math.max(0, o.x0 - pad) * st, Y0 = Math.max(0, o.y0 - pad) * st, X1 = Math.min(w, o.x1 + 1 + pad) * st, Y1 = Math.min(h, o.y1 + 1 + pad) * st, z = Math.max(1, Math.round(Math.max(X1 - X0, Y1 - Y0) / 340)), rw = Math.floor((X1 - X0) / z), rh = Math.floor((Y1 - Y0) / z), rn = rw * rh, F = shrink(img, X0, Y0, rw, rh, z);
  const gapW = Math.max(3, Math.round(3.2 / z + bl * st / z * .008)); let fgm = new Uint8Array(rn), all = new Uint8Array(rn), S = null, comp = null, sep = 0;
  for(let j = 0; j < rh; j++) for(let i = 0; i < rw; i++){ const c = Math.min(h - 1, ((Y0 + j * z) / st) | 0) * w + Math.min(w - 1, ((X0 + i * z) / st) | 0); if(lab.L[c] === o.id && D[c] > th * .6) fgm[j * rw + i] = 1; if(D[c] > th * .6) all[j * rw + i] = 1; }
  for(let it = 0; it < 3; it++){
    const thick = Math.max(1, Math.round((it ? 1.6 : st / z * .8))); let core = grow(fgm, rw, rh, -thick), cnt = 0; for(let c = 0; c < rn; c++) cnt += core[c]; if(cnt < 40){ core = fgm; } const out = grow(it ? fgm : all, rw, rh, thick + 1), bgm = new Uint8Array(rn); let bc = 0; for(let c = 0; c < rn; c++) if(!out[c]){ bgm[c] = 1; bc++; }
    const step = rn > 30000 ? 3 : rn > 8000 ? 2 : 1, A = planes(F, core, rw, rh, 4, step), B = bc > 60 ? planes(F, bgm, rw, rh, 3, step) : null; if(!A || !B) return {why:"small"};
    /* the direction in colour that tells wood from table best (the shadow and the pattern of the table count as «usual», so they weigh little) */
    const all2 = []; for(let c = 0; c < rn; c += step * 2 + 1) if(bgm[c]) all2.push(c);
    const Ca = cov(F, A.use, A.at, [30, 30, 30]), Cb = cov(F, all2, B.at, [30, 30, 30]), sh = [0, 1, 2].map(i => .4 * B.at(i, ((rh / 2) | 0) * rw + ((rw / 2) | 0))); /* a shadow is the table, only darker */ for(let i = 0; i < 9; i++) Cb[i] += sh[(i / 3) | 0] * sh[i % 3];
    const Iv = inv3(Ca.map((v, i) => .5 * v + .5 * Cb[i])), cen = ((rh / 2) | 0) * rw + ((rw / 2) | 0), mu = [0, 1, 2].map(i => A.at(i, cen) - B.at(i, cen)), dir = [0, 1, 2].map(i => Iv[i * 3] * mu[0] + Iv[i * 3 + 1] * mu[1] + Iv[i * 3 + 2] * mu[2]); sep = Math.sqrt(Math.max(0, mu[0] * dir[0] + mu[1] * dir[1] + mu[2] * dir[2]));
    S = new Float32Array(rn);
    for(let c = 0; c < rn; c++){ let a = 0, b = 0, l = 0, lf = 0; for(let i = 0; i < 3; i++){ const v = F[i][c], f = A.at(i, c), g = B.at(i, c); a += dir[i] * (v - g); b += dir[i] * (f - g); l += v; lf += f; } let s = b > 1e-6 ? a / b : 0; const dk = 1 + (l - lf) / (.76 * lf + 1); if(dk < s) s = dk; S[c] = s < -.5 ? -.5 : s > 1.5 ? 1.5 : s; }   /* darker than the wood (burnt edge, engraving) is not the face of the plate */
    S = blur(S, rw, rh); const M = new Uint8Array(rn); for(let c = 0; c < rn; c++) M[c] = S[c] > .5 ? 1 : 0; comp = pieces(M, rw, rh); /* all the pieces of wood that lie where the part was seen (an engraved line may cut its face into many) */
    const lie = grow(fgm, rw, rh, 2), inn = new Int32Array(comp.list.length), mean = new Float32Array(comp.list.length); for(let c = 0; c < rn; c++){ const l = comp.L[c]; if(!l) continue; mean[l] += S[c]; if(lie[c]) inn[l]++; } let bq = 0; comp.list.forEach((o, i) => { if(!o) return; mean[i] /= o.n; if(inn[i] > (bq ? inn[bq] : 0)) bq = i; }); if(!bq) return {why:"weak", sep};
    const mine = comp.list.map((o, i) => o && (i === bq || o.n > 5 && inn[i] > .6 * o.n && mean[i] > .72)); for(let c = 0; c < rn; c++) fgm[c] = mine[comp.L[c]] ? 1 : 0;
    /* an engraved ring or line may cut the face into pieces: what lies just across a thin dark line belongs to the part too */
    for(let r = 0; r < 5; r++){ const near = grow(fgm, rw, rh, gapW), add = new Set(); for(let c = 0; c < rn; c++) if(near[c] && !fgm[c] && comp.L[c] && mean[comp.L[c]] > .78) add.add(comp.L[c]); if(!add.size) break; for(let c = 0; c < rn; c++) if(add.has(comp.L[c])) fgm[c] = 1; }
  }
  for(let c = 0; c < rn; c++) if(S[c] > .5 && !fgm[c]) S[c] = .45; for(let i = 0; i < rw; i++) S[i] = S[(rh - 1) * rw + i] = Math.min(S[i], .3); for(let j = 0; j < rh; j++) S[j * rw] = S[j * rw + rw - 1] = Math.min(S[j * rw], .3);
  const q = {x0:rw, y0:rh, x1:0, y1:0}; for(let j = 0; j < rh; j++) for(let i = 0; i < rw; i++) if(fgm[j * rw + i]){ if(i < q.x0) q.x0 = i; if(i > q.x1) q.x1 = i; if(j < q.y0) q.y0 = j; if(j > q.y1) q.y1 = j; }
  if(X0 > 0 && q.x0 <= 1 || Y0 > 0 && q.y0 <= 1 || q.x1 >= rw - 2 || q.y1 >= rh - 2) return {why:"weak", sep};
  if(sep < 2.6) return {why:"weak", sep};
  let R = lines(S, rw, rh).map(r => ({r, a:areaOf(r)})); if(!R.length) return {why:"none"}; R.sort((a, b) => Math.abs(b.a) - Math.abs(a.a)); const sg = Math.sign(R[0].a), size = Math.max(q.x1 - q.x0, q.y1 - q.y0) + 1;
  R = R.filter((x, i) => !i || Math.abs(x.a) > (Math.sign(x.a) === sg ? 9 : 5)); if(Math.abs(R[0].a) < 60 || size * z < 24) return {why:"small", sep};
  /* cells → pixels from the middle of the picture; the outline runs so that wood is on the left (as in the drawings) */
  const map = r => { const v = r.map(p => [X0 + (p[0] + .5) * z - W / 2, Y0 + (p[1] + .5) * z - H / 2]); return sg > 0 ? v : v.reverse(); };
  /* for the first look the thin dark lines are closed again: only the outline counts there */
  const shut = grow(grow(fgm, rw, rh, gapW), rw, rh, -gapW), hull = lines(blur(Float32Array.from(shut), rw, rh), rw, rh).sort((a, b) => Math.abs(areaOf(b)) - Math.abs(areaOf(a)))[0];
  return contour(R.map(x => map(x.r)), {hull:hull && Math.abs(areaOf(hull)) > .8 * Math.abs(R[0].a) ? map(hull) : null, w:W, h:H, z, sep, px:size * z, box:[X0 + q.x0 * z, Y0 + q.y0 * z, X0 + (q.x1 + 1) * z, Y0 + (q.y1 + 1) * z]});
}
/* points of the seen outline, evenly spaced, with normals; the grid of nearest points */
function contour(rings, o){
  const z = o.z || 1, per = rings.reduce((a, R) => a + R.reduce((b, p, i) => b + Math.hypot(p[0] - R[(i + 1) % R.length][0], p[1] - R[(i + 1) % R.length][1]), 0), 0), ds = Math.max(z * 1.2, per / 520), P = [], Q = [], L = [], ring = [];
  rings.forEach((R, k) => { const n = R.length, acc = [0]; for(let i = 0; i < n; i++) acc.push(acc[i] + Math.hypot(R[(i + 1) % n][0] - R[i][0], R[(i + 1) % n][1] - R[i][1])); const len = acc[n], m = Math.max(6, Math.round(len / ds)); let j = 0; const at = s => { s = ((s % len) + len) % len; if(acc[j] > s) j = 0; while(acc[j + 1] < s) j++; const t = (s - acc[j]) / Math.max(1e-9, acc[j + 1] - acc[j]), a = R[j], b = R[(j + 1) % n]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    for(let i = 0; i < m; i++){ const s = (i + .5) * len / m, p = at(s), e = Math.min(1.6 * z, len / 8), a = at(s - e), b = at(s + e), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; P.push(p[0], p[1]); Q.push((b[1] - a[1]) / l, -(b[0] - a[0]) / l); L.push(len / m); ring.push(k); } });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; rings[0].forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); const pad = .12 * Math.max(x1 - x0, y1 - y0) + 3, st = Math.max(1, Math.max(x1 - x0, y1 - y0) / 170), all = o.hull ? [o.hull, ...rings.slice(1)] : rings, m = moments(all[0]), W = white(m);
  return Object.assign(o, {rings, P:Float32Array.from(P), Q:Float32Array.from(Q), L:Float32Array.from(L), ring, n:L.length, per, m, W, S:rays(all, m, W), G:nearGrid(P, L.length, x0 - pad, y0 - pad, st, Math.ceil((x1 - x0 + 2 * pad) / st) + 1, Math.ceil((y1 - y0 + 2 * pad) / st) + 1)});
}

/* ---------- laying a drawing over the seen outline ---------- */
/* start: the turn from the first look and the two spreads give a flat picture of the part (2 × 2); its squash is the tilt */
function pose(T, S, ang, f){
  const c = Math.cos(ang), s = Math.sin(ang), I = T.W.i, R = S.W.r, B = [c * I[0] - s * I[2], c * I[1] - s * I[3], s * I[0] + c * I[2], s * I[1] + c * I[3]], A = [R[0] * B[0] + R[1] * B[2], R[0] * B[1] + R[1] * B[3], R[2] * B[0] + R[3] * B[2], R[2] * B[1] + R[3] * B[3]];
  const E = (A[0] + A[3]) / 2, F = (A[0] - A[3]) / 2, G = (A[2] + A[1]) / 2, H = (A[2] - A[1]) / 2, q = Math.hypot(E, H), r = Math.hypot(F, G), s1 = q + r, s2 = Math.abs(q - r), a1 = Math.atan2(G, F), a2 = Math.atan2(H, E);
  return {k:s1, sq:s2 / s1, u:(a2 + a1) / 2, v:(a2 - a1) / 2, f};
}
function start(p, S, sign){
  const co = Math.min(1, Math.max(.5, p.sq)), si = sign * Math.sqrt(1 - co * co), cu = Math.cos(p.u), su = Math.sin(p.u), cv = Math.cos(p.v), sv = Math.sin(p.v), z = p.f / p.k;
  /* R = turn(u) · tilt about the long axis · turn(v) */
  const M = [[cv, -sv], [co * sv, co * cv], [si * sv, si * cv]], a = [cu * M[0][0] - su * M[1][0], su * M[0][0] + cu * M[1][0], M[2][0]], b = [cu * M[0][1] - su * M[1][1], su * M[0][1] + cu * M[1][1], M[2][1]];
  return {a, b, t:[S.m.x * z / p.f, S.m.y * z / p.f, z], f:p.f};
}
const buf = new Float64Array(49), rhs = new Float64Array(7), J = new Float64Array(7);
/* one round of the fit (part → outline and outline → part); only = no step, just the misfit */
function round(T, S, X, f0, soft, step, only){
  const {a, b, t, f} = X, c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], G = S.G, TG = T.grid(), kp = f / t[2], sg2 = .36 + (.17 * kp) ** 2 + (S.z * .32) ** 2, CAP = 6, LC = 5;
  /* pixels → plate: rays through the inverse of [a b t] */
  const M = [a[0], b[0], t[0], a[1], b[1], t[1], a[2], b[2], t[2]], V = inv3(M); let e1 = 0, w1 = 0, e2 = 0, w2 = 0, bad = 0;
  if(!only){ buf.fill(0); rhs.fill(0); }
  const add = (x, y, nx, ny, r, wt) => { const px = a[0] * x + b[0] * y, py = a[1] * x + b[1] * y, pz = a[2] * x + b[2] * y, iz = 1 / (pz + t[2]), ux = (px + t[0]) * iz, uy = (py + t[1]) * iz, gx = f * iz * nx, gy = f * iz * ny, gz = -(gx * ux + gy * uy);
    J[0] = py * gz - pz * gy; J[1] = pz * gx - px * gz; J[2] = px * gy - py * gx; J[3] = gx * t[2]; J[4] = gy * t[2]; J[5] = gz * t[2]; J[6] = f * (ux * nx + uy * ny); for(let i = 0; i < 7; i++){ const g = wt * J[i]; rhs[i] -= g * r; for(let j = i; j < 7; j++) buf[i * 7 + j] += g * J[j]; } };
  for(let k = 0; k < T.n; k += step){
    const x = T.P[k * 2], y = T.P[k * 2 + 1], X3 = a[0] * x + b[0] * y + t[0], Y3 = a[1] * x + b[1] * y + t[1], Z3 = a[2] * x + b[2] * y + t[2]; if(Z3 < 1) return null; const u = f * X3 / Z3, v = f * Y3 / Z3, j = cell(G, u, v), nx = S.Q[j * 2], ny = S.Q[j * 2 + 1], dx = u - S.P[j * 2], dy = v - S.P[j * 2 + 1], r = nx * dx + ny * dy, tan = Math.abs(ny * dx - nx * dy);
    /* the projected normal: does this edge face the same way? */
    const qx = T.Q[k * 2], qy = T.Q[k * 2 + 1], e = .5, x2 = x + e * qx, y2 = y + e * qy, z2 = a[2] * x2 + b[2] * y2 + t[2], mx = f * (a[0] * x2 + b[0] * y2 + t[0]) / z2 - u, my = f * (a[1] * x2 + b[1] * y2 + t[1]) / z2 - v, face = (mx * nx + my * ny) / (Math.hypot(mx, my) || 1);
    let see = (T.wide[k] * f / Z3 / S.z - 1.2) / 2.2; see = see < 0 ? 0 : see > 1 ? 1 : see; const wt = T.L[k] * f / Z3 / LC * see * T.dim[k]; if(!wt) continue;
    let d2 = r * r + Math.max(0, tan - S.L[j] * .8 - 1) ** 2; if(face < .25) d2 = Math.max(d2, 9 * sg2); const h = d2 / (2 * sg2), en = CAP * (1 - Math.exp(-h / CAP)); e1 += wt * en; w1 += wt; if(h > 4.5) bad += wt;
    if(!only && face > .1) add(x, y, nx, ny, r, wt / (1 + d2 / (soft * soft * sg2)) ** 2 / sg2);
  }
  for(let k = 0; k < S.n; k += step){
    const u = S.P[k * 2], v = S.P[k * 2 + 1], rx = u / f, ry = v / f, g = V[6] * rx + V[7] * ry + V[8], x = (V[0] * rx + V[1] * ry + V[2]) / g, y = (V[3] * rx + V[4] * ry + V[5]) / g, j = cell(TG, x, y), mx = T.P[j * 2], my = T.P[j * 2 + 1], nx = S.Q[k * 2], ny = S.Q[k * 2 + 1];
    const Z3 = a[2] * mx + b[2] * my + t[2], pu = f * (a[0] * mx + b[0] * my + t[0]) / Z3, pv = f * (a[1] * mx + b[1] * my + t[1]) / Z3, dx = pu - u, dy = pv - v, r = nx * dx + ny * dy, tan = Math.abs(ny * dx - nx * dy), sp = T.L[j] * f / Z3;
    const qx = T.Q[j * 2], qy = T.Q[j * 2 + 1], x2 = mx + .5 * qx, y2 = my + .5 * qy, z2 = a[2] * x2 + b[2] * y2 + t[2], ax = f * (a[0] * x2 + b[0] * y2 + t[0]) / z2 - pu, ay = f * (a[1] * x2 + b[1] * y2 + t[1]) / z2 - pv, face = (ax * nx + ay * ny) / (Math.hypot(ax, ay) || 1);
    let d2 = r * r + Math.max(0, tan - sp * .8 - 1) ** 2; if(face < .25) d2 = Math.max(d2, 9 * sg2); const far = d2 > 9 * sg2;
    /* a dark figure inside may be engraving, not a hole: on an engraved part it says little */
    let see = (T.wide[j] * f / Z3 / S.z - 1.2) / 2.2; see = see < .15 ? .15 : see > 1 ? 1 : see; let wt = S.L[k] / LC * see; const dk = far && T.dark && T.dark.has(x, y); if(dk) wt *= .1;
    const h = d2 / (2 * sg2), en = dk ? .3 : CAP * (1 - Math.exp(-h / CAP)); e2 += wt * en; w2 += wt; if(h > 4.5 && !dk) bad += wt;
    if(!only && !dk && face > .1) add(mx, my, nx, ny, r, wt / (1 + d2 / (soft * soft * sg2)) ** 2 / sg2);
  }
  const lf = Math.log(f / f0), tilt = Math.acos(Math.min(1, Math.abs(c[2]))) * 57.3;
  if(only){ const over = Math.max(0, tilt - 45) / 4, dist = Math.log(t[2] / 260) / .75, E = (e1 + e2) / 2 * step + (tilt / 28) ** 2 / 2 + over * over + (lf / .14) ** 2 / 2 + dist * dist / 2; return {E, q:(e1 + e2) / (w1 + w2 + 1e-9), bad:bad / (w1 + w2 + 1e-9), w:(w1 + w2) / 2 * step, tilt, z:t[2]}; }
  const A = []; for(let i = 0; i < 7; i++){ A.push([]); for(let j = 0; j < 7; j++) A[i].push(buf[(i < j ? i * 7 + j : j * 7 + i)]); } const g = Array.from(rhs); A[6][6] += 1 / (.14 * .14) / step; g[6] -= lf / (.14 * .14) / step; A[0][0] += 3; A[1][1] += 3; return {A, g, e:(e1 + e2) / (w1 + w2 + 1e-9)}; 
}
/* one step of the fit, held back by lam where the picture says little (a strip hardly shows its tilt) */
function move(X, N, lam){
  const {a, b, t, f} = X, A = N.A.map((r, i) => r.map((v, j) => i === j ? v * (1 + lam) + 1e-6 : v)), g = N.g.slice();
  const d = solve(A, g); if(!d || !d.every(isFinite)) return null; const big = Math.max(Math.hypot(d[0], d[1], d[2]) / .3, Math.hypot(d[3], d[4], d[5]) / .25, Math.abs(d[6]) / .1); if(big > 1) for(let i = 0; i < 7; i++) d[i] /= big; const o = [d[0], d[1], d[2]], turn = p => { const th = Math.hypot(...o); if(th < 1e-12) return p; const k = o.map(v => v / th), C = Math.cos(th), s = Math.sin(th), dt = k[0] * p[0] + k[1] * p[1] + k[2] * p[2], x = [k[1] * p[2] - k[2] * p[1], k[2] * p[0] - k[0] * p[2], k[0] * p[1] - k[1] * p[0]]; return p.map((v, i) => v * C + x[i] * s + k[i] * dt * (1 - C)); };
  const z = t[2]; return {a:turn(a), b:turn(b), t:[t[0] + d[3] * z, t[1] + d[4] * z, z * Math.exp(d[5])], f:f * Math.exp(d[6]), step:Math.hypot(...o) + Math.abs(d[3]) + Math.abs(d[4]) + Math.abs(d[5])};
}
const project = (X, x, y) => { const z = X.a[2] * x + X.b[2] * y + X.t[2]; return [X.f * (X.a[0] * x + X.b[0] * y + X.t[0]) / z, X.f * (X.a[1] * x + X.b[1] * y + X.t[1]) / z]; };
function match(lib, seg, opt){
  if(seg.why) return {cands:[], sure:false, why:seg.why};
  const f0 = (opt && opt.f || F0) * Math.max(seg.w, seg.h), first = [];
  /* 1. the first look over all the shapes */
  lib.classes.forEach(c => c.T.forEach(T => { let n = 0; for(const h of turns(T.S, seg.S, .6)){ if(n > 4) break; const p = pose(T, seg, h.a, f0), sq = p.sq < .74 ? ((.74 - p.sq) / .12) ** 2 * .02 : 0; if(p.sq < .42) continue; first.push({T, p, s:h.d + sq}); n++; } }));
  first.sort((a, b) => a.s - b.s); const K = Math.min(first.length, 90), tries = [];
  const run = (h, X, n, soft, step) => { let was = null, lam = .01; for(let i = 0; i < n; i++){ const Q = round(h.T, seg, X, f0, i ? soft : soft * 2, step); if(!Q || was && Q.e > was.Q.e * 1.002){ if(!was || lam > 30) break; X = was.X; lam *= 12; const Y = move(X, was.Q, lam); if(!Y) break; X = Y; continue; } was = {X, Q}; lam = Math.max(.002, lam / 4); const Y = move(X, Q, lam); if(!Y || Y.step < 3e-4) break; X = Y; }
    if(was){ const Q = round(h.T, seg, X, f0, soft, step); if(!Q || Q.e > was.Q.e) X = was.X; } const r = round(h.T, seg, X, f0, 1, step, true); return r && r.z > 30 ? Object.assign(r, {T:h.T, X}) : null; };
  for(let i = 0; i < K; i++){ const h = first[i]; if(i > 30 && h.s > first[0].s * 5 + .03) break; const g = h.p.sq < .985 ? [1, -1] : [1]; for(const s of g){ const r = run(h, start(h.p, seg, s), 4, 5, 4); if(r) tries.push(r); } }
  if(!tries.length) return {cands:[], sure:false, why:"unlike"};
  /* 2. the good ones exactly, a few of each shape */
  tries.sort((a, b) => a.E - b.E); const by = new Map(), full = [], done = [], same = (a, b) => a.T === b.T && a.X.a[0] * b.X.a[0] + a.X.a[1] * b.X.a[1] + a.X.a[2] * b.X.a[2] > .992 && a.X.b[0] * b.X.b[0] + a.X.b[1] * b.X.b[1] + a.X.b[2] * b.X.b[2] > .992; let left = 26; for(const h of tries){ const n = by.get(h.T.cls) || 0; if(n > 2 || !left || done.some(o => same(o, h))) continue; done.push(h); by.set(h.T.cls, n + 1); left--; const r = run(h, h.X, 9, 3, 1); if(r) full.push(r); }
  full.sort((a, b) => a.E - b.E);
  /* 3. the winner does not lie well, or another shape is close: the leading shapes get every turn, both sides and both tilts (a right part laid the wrong way round looked worse than its neighbour) */
  if(full.length){ const g = full.find(r => r.T.cls !== full[0].T.cls); if(full[0].q > DOUBT.q || g && g.E - full[0].E < DOUBT.gap){ const lead = []; tries.forEach(r => { if(!lead.includes(r.T.cls) && lead.length < DOUBT.n) lead.push(r.T.cls); }); full.forEach(r => { if(!lead.includes(r.T.cls)) lead.push(r.T.cls); });
    lead.forEach(id => { const H = [], more = []; lib.classes[id].T.forEach(T => { const all = turns(T.S, seg.S, .6).slice(0, 16); /* a strip turned round: a small error of the angle spoils it, so take the exact half turn too */ all.slice(0, 8).forEach(h => all.push({a:h.a + Math.PI, d:h.d + .002})); all.forEach(h => { let p = pose(T, seg, h.a, f0), b = p; if(p.sq > .42) H.push({T, p, s:h.d}); if(T.thin > 2.5){ for(let o = -14; o <= 14; o++){ const q = pose(T, seg, h.a + o / 57.3, f0); if(q.sq > b.sq) b = q; } if(b.sq > p.sq + .03 && b.sq > .7) H.push({T, p:b, s:h.d + .001}); } }); }); H.sort((a, b) => a.s - b.s); H.length = Math.min(H.length, 64); H.forEach(h => { for(const s of h.p.sq < .985 ? [1, -1] : [1]){ const r = run(h, start(h.p, seg, s), 5, 6, 4); if(r) more.push(r); } }); more.sort((a, b) => a.E - b.E); const own = []; for(const h of more){ if(own.length > 8) break; if(!own.some(o => same(o, h))) own.push(h); } own.forEach(h => { const r = run(h, h.X, 12, 4, 1); if(r) full.push(r); }); });
    full.sort((a, b) => a.E - b.E); } }
  const top = new Map(); full.forEach(r => { if(!top.has(r.T.cls)) top.set(r.T.cls, r); }); const L = [...top.values()]; if(!L.length) return {cands:[], sure:false, why:"unlike"};
  const b = L[0], gap = L[1] ? L[1].E - b.E : 99, cands = L.slice(0, 8).map(r => ({cls:r.T.cls, E:r.E - b.E, q:r.q, bad:r.bad, tilt:r.tilt, z:r.z, back:!r.T.mirror, rings:r.T.rings.map(R => R.map(p => { const v = project(r.X, p[0], p[1]); return [v[0] + seg.w / 2, v[1] + seg.h / 2]; }))}));
  const like = b.q < SURE.q * 1.9 && b.bad < .3, sure = (b.q < SURE.q && gap > SURE.gap || b.q < SURE.far.q && gap > SURE.far.gap) && seg.px >= SURE.px && b.bad < .12;
  return {cands, sure, gap, q:b.q, bad:b.bad, px:seg.px, sep:seg.sep, box:seg.box, why:sure ? "" : like ? "alike" : "unlike"};
}
const find = (lib, img, opt) => match(lib, segment(img), opt);
const KDFinder = {turns, pose, start, round, area:areaOf, prepare, segment, contour, match, find, template, apart, SURE, SAME, F0};
root.KDFinder = KDFinder; if(typeof module !== "undefined" && module.exports) module.exports = KDFinder;
/* as a background thread (kd-finder.js): init {libs} · kit {model} → the classes · see {data, w, h, f} → the answer. The pictures stay in this thread and are dropped at once */
if(typeof importScripts === "function" && root.name === "kd-finder"){
  let lib = null; root.window = root; root.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
  const DO = {init(d){ importScripts(...d.libs); return true; },
    kit(d){ let cut = d.model; try{ cut = root.KDClick.use(d.kind, root.KDTight.tighten(d.model)); if(!cut || cut.parts.length !== d.model.parts.length) cut = d.model; }catch(e){ cut = d.model; } lib = prepare(d.model, {cut}); return lib.classes.map(c => ({id:c.id, parts:c.parts, looks:c.looks, cm:c.cm})); },
    see(d){ const t = performance.now(), r = find(lib, {data:new Uint8ClampedArray(d.data), w:d.w, h:d.h}, {f:d.f}); r.ms = performance.now() - t; return r; }};
  root.onmessage = e => { const d = e.data; let r = null, err = ""; try{ r = DO[d.op](d); }catch(x){ err = String(x && x.message || x); } root.postMessage({id:d.id, r, err}); };
}
})(typeof self !== "undefined" ? self : globalThis);
