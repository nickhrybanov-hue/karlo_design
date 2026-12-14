// Karlo engineering — geometry core (Node + browser, no dependencies).
// Units: mm. y grows down (SVG / laser convention). A polygon is [[x,y],...] (closed implicitly).
// A part: { name, outer: poly, holes: [poly], cuts: [polyline] (open single cut lines, e.g. kerf slits),
//           engrave: [{text, x, y, h}], flex: [{x0,y0,x1,y1}] (zones where thin wood is intended) }

export const area = p => { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const bbox = (pts) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; };
export const partBox = part => bbox([...part.outer, ...(part.holes || []).flat(), ...(part.cuts || []).flat()]);
export const move = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]);
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const circle = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(2 * Math.PI * i / n), cy + r * Math.sin(2 * Math.PI * i / n)]);
export const movePart = (part, dx, dy) => ({ ...part, outer: move(part.outer, dx, dy), holes: (part.holes || []).map(h => move(h, dx, dy)), cuts: (part.cuts || []).map(c => move(c, dx, dy)), engrave: (part.engrave || []).map(e => ({ ...e, x: e.x + dx, y: e.y + dy })), flex: (part.flex || []).map(f => ({ x0: f.x0 + dx, y0: f.y0 + dy, x1: f.x1 + dx, y1: f.y1 + dy })) });
export const r3 = v => Math.round(v * 1000) / 1000;

export function pointIn(pt, poly) {
  let inside = false; const [x, y] = pt;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const orient = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
// proper or touching intersection of segments ab, cd (shared endpoints of neighbours handled by caller)
export function segHit(a, b, c, d, eps = 1e-9) {
  const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
  if (((o1 > eps && o2 < -eps) || (o1 < -eps && o2 > eps)) && ((o3 > eps && o4 < -eps) || (o3 < -eps && o4 > eps))) return true;
  const on = (p, q, r) => Math.min(p[0], q[0]) - eps <= r[0] && r[0] <= Math.max(p[0], q[0]) + eps && Math.min(p[1], q[1]) - eps <= r[1] && r[1] <= Math.max(p[1], q[1]) + eps;
  if (Math.abs(o1) <= eps && on(a, b, c)) return true;
  if (Math.abs(o2) <= eps && on(a, b, d)) return true;
  if (Math.abs(o3) <= eps && on(c, d, a)) return true;
  if (Math.abs(o4) <= eps && on(c, d, b)) return true;
  return false;
}

// first self-intersection of a closed polygon, or null
export function selfHit(p) {
  const n = p.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (j === i + 1 || (i === 0 && j === n - 1)) continue;
    if (segHit(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return { i, j, at: p[i] };
  }
  return null;
}

// do two closed polygons cross or touch?
export function polysTouch(a, b) {
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++)
    if (segHit(a[i], a[(i + 1) % a.length], b[j], b[(j + 1) % b.length])) return true;
  return false;
}

export const segDist = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};

// ---------- raster model of a part: 1 = wood, 0 = air (after the cut) ----------
// The beam is KERF wide, centred on every drawn line: outlines and holes shrink/grow by k/2, single cut lines remove k.
export function raster(part, { cell = 0.1, kerf = 0.15, pad = 1 } = {}) {
  const b = partBox(part);
  const ox = b.x0 - pad, oy = b.y0 - pad;
  const W = Math.ceil((b.w + 2 * pad) / cell), H = Math.ceil((b.h + 2 * pad) / cell);
  const g = new Uint8Array(W * H);
  const loops = [part.outer, ...(part.holes || [])];
  for (let r = 0; r < H; r++) {
    const y = oy + (r + 0.5) * cell, xs = [];
    for (const p of loops) for (let i = 0, n = p.length; i < n; i++) {
      const a = p[i], c = p[(i + 1) % n];
      if ((a[1] > y) !== (c[1] > y)) xs.push(a[0] + (y - a[1]) * (c[0] - a[0]) / (c[1] - a[1]));
    }
    xs.sort((u, v) => u - v);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.ceil((xs[k] - ox) / cell - 0.5)), c1 = Math.min(W - 1, Math.floor((xs[k + 1] - ox) / cell - 0.5));
      for (let c = c0; c <= c1; c++) g[r * W + c] = 1;
    }
  }
  // the beam: every drawn segment removes wood within k/2; a cell is removed if its centre is within
  // max(k/2, cell·0.75) so that a drawn line always separates the raster (conservative for connectivity)
  const rad = Math.max(kerf / 2, cell * 0.75);
  const burn = (a, c) => {
    const x0 = Math.max(0, Math.floor((Math.min(a[0], c[0]) - rad - ox) / cell)), x1 = Math.min(W - 1, Math.ceil((Math.max(a[0], c[0]) + rad - ox) / cell));
    const y0 = Math.max(0, Math.floor((Math.min(a[1], c[1]) - rad - oy) / cell)), y1 = Math.min(H - 1, Math.ceil((Math.max(a[1], c[1]) + rad - oy) / cell));
    for (let r = y0; r <= y1; r++) for (let q = x0; q <= x1; q++)
      if (segDist([ox + (q + 0.5) * cell, oy + (r + 0.5) * cell], a, c) <= rad) g[r * W + q] = 0;
  };
  for (const p of loops) for (let i = 0; i < p.length; i++) burn(p[i], p[(i + 1) % p.length]);
  for (const l of part.cuts || []) for (let i = 0; i + 1 < l.length; i++) burn(l[i], l[i + 1]);
  return { g, W, H, ox, oy, cell };
}

// connected pieces of wood (4-neighbour); returns sizes in mm², largest first
export function pieces(R) {
  const { g, W, H, cell } = R, seen = new Int32Array(W * H).fill(-1), out = [], st = [];
  for (let s = 0; s < W * H; s++) {
    if (!g[s] || seen[s] >= 0) continue;
    const id = out.length; let n = 0; st.push(s); seen[s] = id;
    while (st.length) {
      const i = st.pop(); n++;
      const x = i % W, y = (i / W) | 0;
      const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
      for (const j of nb) if (j >= 0 && g[j] && seen[j] < 0) { seen[j] = id; st.push(j); }
    }
    out.push(r3(n * cell * cell));
  }
  return out.sort((a, b) => b - a);
}

// distance (mm) from every wood cell to the nearest air cell — chamfer 3-4 approximation
function dist(R) {
  const { g, W, H, cell } = R, INF = 1e9, d = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) d[i] = g[i] ? INF : 0;
  const a = 1, b = Math.SQRT2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue;
    let v = d[i]; if (x > 0) v = Math.min(v, d[i - 1] + a); if (y > 0) { v = Math.min(v, d[i - W] + a); if (x > 0) v = Math.min(v, d[i - W - 1] + b); if (x < W - 1) v = Math.min(v, d[i - W + 1] + b); } d[i] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue;
    let v = d[i]; if (x < W - 1) v = Math.min(v, d[i + 1] + a); if (y < H - 1) { v = Math.min(v, d[i + W] + a); if (x < W - 1) v = Math.min(v, d[i + W + 1] + b); if (x > 0) v = Math.min(v, d[i + W - 1] + b); } d[i] = v; }
  for (let i = 0; i < W * H; i++) d[i] *= cell;
  return d;
}

// Places narrower than `minW` (morphological opening). Returns [{x, y, area}] of thin spots (mm, mm²),
// ignoring the unavoidable slivers at outer corners (area ≤ minArea) and cells inside `skip` zones.
export function thinSpots(R, minW, { minArea, skip = [] } = {}) {
  const { g, W, H, ox, oy, cell } = R, r = minW / 2, d = dist(R);
  minArea ??= 1.5 * r * r;
  // keep = wood within r of a "core" cell (d ≥ r): distance transform of the core
  const core = { g: new Uint8Array(W * H), W, H, cell };
  for (let i = 0; i < W * H; i++) core.g[i] = g[i] && d[i] >= r - 1e-6 ? 0 : 1; // air = core cells
  const dc = dist(core);
  const lost = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (g[i] && dc[i] > r + cell) lost[i] = 1;
  const inSkip = (x, y) => skip.some(z => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1);
  const out = [], seen = new Uint8Array(W * H), st = [];
  for (let s = 0; s < W * H; s++) {
    if (!lost[s] || seen[s]) continue;
    let n = 0, sx = 0, sy = 0, sk = 0; st.push(s); seen[s] = 1;
    while (st.length) {
      const i = st.pop(), x = i % W, y = (i / W) | 0; n++;
      const px = ox + (x + .5) * cell, py = oy + (y + .5) * cell; sx += px; sy += py; if (inSkip(px, py)) sk++;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && lost[j] && !seen[j]) { seen[j] = 1; st.push(j); }
    }
    const A = n * cell * cell;
    if (A > minArea && sk < n * 0.5) out.push({ x: r3(sx / n), y: r3(sy / n), area: r3(A) });
  }
  return out;
}
