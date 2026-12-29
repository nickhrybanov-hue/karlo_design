/* Karlo_design — the number of every part, engraved (owner, Dec 27, building the cryptex: «нумерация деталек, чтобы было чётко видно, контурная гравировка мелким шрифтом,
   каждая деталька пронумерована»). Letters of single strokes, so the laser runs each line once; the place is found in free wood: never over an edge, a hole or other engraving.
   KDNum.put({outer, holes, marks, engrave, numAt}, number, {down}) → {h, lines:[[[x, y]…]…]} in the part's own mm, or null when there is no room (down = y grows downwards).
   part.numAt = [x0, y0, x1, y1] = look only here first (a tab that is hidden in the finished piece). KDNum.nos(model) → numbers of the guide, the same for the files and for the child.
   A number that reads as another one upside down (6, 9, 86…) stands on a line. Used by kd-sheet.js (kits) and box.js. */
(() => {
"use strict";
const root = typeof window !== "undefined" ? window : globalThis;
const G = {0:[[1, 0, 0, 1.4, 0, 4.6, 1, 6, 3, 6, 4, 4.6, 4, 1.4, 3, 0, 1, 0]], 1:[[.8, 4.6, 2.3, 6, 2.3, 0]], 2:[[0, 4.7, .8, 6, 3.2, 6, 4, 4.8, 4, 3.7, 0, 0, 4, 0]],
  3:[[0, 5.2, .9, 6, 3.1, 6, 4, 5.1, 4, 4, 3.1, 3.2, 1.5, 3.2], [3.1, 3.2, 4, 2.3, 4, .9, 3.1, 0, .9, 0, 0, .8]], 4:[[3, 0, 3, 6, 0, 1.8, 4, 1.8]], 5:[[3.8, 6, .5, 6, .1, 3.3, 1, 3.8, 3, 3.8, 4, 2.9, 4, 1, 3, 0, 1, 0, 0, .8]],
  6:[[3.7, 5.4, 2.9, 6, 1.2, 6, 0, 4.6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2.4, 3, 3.4, 1, 3.4, 0, 2.6]], 7:[[0, 6, 4, 6, 1.4, 0]], 8:[[1, 3.2, .3, 4, .3, 5.2, 1.1, 6, 2.9, 6, 3.7, 5.2, 3.7, 4, 3, 3.2, 1, 3.2, 0, 2.3, 0, .9, 1, 0, 3, 0, 4, .9, 4, 2.3, 3, 3.2]]};
G["-"] = [[.8, 3, 3.2, 3]];   /* «2-14» = order 2, part 14: a sheet with several orders (kd-join.js) */
G[9] = G[6].map(q => q.map((v, i) => i % 2 ? 6 - v : 4 - v));
const flips = s => /^[0689]+$/.test(s) && /[69]|8.*0|0/.test(s) && s !== [...s].reverse().map(c => ({0:"0", 8:"8", 6:"9", 9:"6"})[c]).join("");
const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [a, b] = P[i], [d, e] = P[j]; if((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
/* does the line a–b touch the box? */
const cuts = (a, b, x0, y0, x1, y1) => { let s = 0, e = 1; const dx = b[0] - a[0], dy = b[1] - a[1]; for(const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]){ if(Math.abs(p) < 1e-12){ if(q < 0) return false; } else { const r = q / p; if(p < 0){ if(r > e) return false; if(r > s) s = r; } else { if(r < s) return false; if(r < e) e = r; } } } return true; };
const bb = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
/* everything the number must keep off: lines, and areas that are burnt */
function walls(p){
  const S = [], F = [], add = (P, z) => { for(let i = z ? 0 : 1; i < P.length; i++) S.push([P[(i || P.length) - 1], P[i]]); }, box = (x, y, w, h) => { const P = [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]; add(P, 1); F.push([P]); };
  add(p.outer, 1); (p.holes || []).forEach(h => add(h, 1));
  (p.marks || []).concat(p.engrave ? [Object.assign({k:"text"}, p.engrave)] : []).forEach(k => { if(k.k === "line") add(k.pts); else if(k.k === "poly"){ add(k.pts, 1); if(k.fill) F.push([k.pts]); } else if(k.k === "rings"){ k.rings.forEach(r => add(r, 1)); if(k.fill) F.push(k.rings); }
    else if(k.k === "circle" || k.k === "shield"){ const P = Array.from({length:24}, (_, i) => [k.x + k.r * Math.cos(i * Math.PI / 12), k.y + k.r * Math.sin(i * Math.PI / 12)]); add(P, 1); if(k.fill) F.push([P]); } else if(k.k === "rect") box(k.x + k.w / 2, k.y + k.h / 2, k.w, k.h); else if(k.k === "text") box(k.x, k.y, String(k.text).length * k.size * .66, k.size * .95); });
  return {S, F};
}
const SIZES = [3.4, 2.8, 2.3, 1.9, 1.5];
const FOUND = new Map();
/* a tiny washer: the digits stand one by one round its hole, their tops outside */
function round(p, s, B, sgn){
  const X = (B[0] + B[2]) / 2, Y = (B[1] + B[3]) / 2, H = (p.holes || []).filter(h => inP(h, X, Y)); if(H.length !== 1 || p.holes.length > 1) return null; const d = q => Math.hypot(q[0] - X, q[1] - Y), a = Math.max(...H[0].map(d)), n = p.outer.length, b = Math.min(...p.outer.map((q, i) => { const e = p.outer[(i + 1) % n]; return d([(q[0] + e[0]) / 2, (q[1] + e[1]) / 2]); })), h = Math.min(1.5, b - a - .7), c = (a + b) / 2; if(h < .9) return null;
  const k = h / 6, st = (5.4 * k + .15) / a * .8, lines = []; if(st * s.length > 5.5) return null;
  [...s].forEach((g, i) => { const f = ((s.length - 1) / 2 - i) * st, C = Math.cos(f), S = Math.sin(f); G[g].forEach(q => { const P = []; for(let j = 0; j < q.length; j += 2){ const x = (q[j] - 2) * k, y = c + (q[j + 1] - 3) * k; P.push([X + x * C - y * S, Y + (x * S + y * C) * sgn]); } lines.push(P); }); });
  return {h:Math.round(h * 100) / 100, lines};
}
function put(p, no, o){
  const s = String(no), B = bb(p.outer), u = flips(s), wu = s.length * 5.4 - 1.4, down = o && o.down, sgn = down ? -1 : 1;
  /* equal parts (letters, links, wheels) get the number at the same place, looked for once */
  const key = JSON.stringify([s.length, u, !!down, (p.outer).concat(...(p.holes || []).map(h => [[1e6, h.length]].concat(h))).map(q => [q[0] - B[0], q[1] - B[1]]), p.numAt && p.numAt.map((v, i) => v - B[i % 2]), (p.marks || []).concat(p.engrave || []).map(m => [m.k, m.fill, m.r, m.w, m.h, m.size, m.text && String(m.text).length, m.x === undefined ? 0 : [m.x - B[0], m.y - B[1]], (m.pts ? [m.pts] : m.rings || []).map(R => R.map(q => [q[0] - B[0], q[1] - B[1]]))])], (_, v) => typeof v === "number" ? Math.round(v * 50) : v);
  let r = FOUND.get(key); if(r){ if(r.no) return round(p, s, B, sgn); r = Object.assign({}, r, {x:r.x + B[0], y:r.y + B[1]}); } else { const q = find(); FOUND.set(key, q ? Object.assign({}, q, {x:q.x - B[0], y:q.y - B[1]}) : {no:true}); if(FOUND.size > 4000) FOUND.clear(); r = q; } if(!r) return round(p, s, B, sgn);
  const k = r.h / 6, x0 = -wu / 2, y0 = -3 + (u ? .6 : 0), at = (x, y) => { x *= k; y *= k; return r.rot ? [r.x - y * sgn, r.y + x] : [r.x + x, r.y + y * sgn]; }, lines = [];
  [...s].forEach((c, i) => G[c].forEach(q => { const P = []; for(let j = 0; j < q.length; j += 2) P.push(at(x0 + i * 5.4 + q[j], y0 + q[j + 1])); lines.push(P); }));
  if(u) lines.push([at(x0, y0 - 1.3), at(x0 + wu, y0 - 1.3)]);
  return {h:r.h, lines, over:r.over};
  function find(){ const W = walls(p); return look(W, p.numAt) || (p.marks || p.engrave) && (q => q && Object.assign(q, {over:true}))(look(walls({outer:p.outer, holes:p.holes}), null)) || null; }   /* engraved all over: the number goes over the pattern */
  function look({S, F}, z){
  const ok = (x, y, w, h) => { const a = x - w / 2, b = y - h / 2, c = x + w / 2, d = y + h / 2; if(a < B[0] || b < B[1] || c > B[2] || d > B[3] || !inP(p.outer, x, y) || (p.holes || []).some(q => inP(q, x, y))) return false; if(F.some(R => R.reduce((n, r) => n + inP(r, x, y), 0) % 2)) return false; return !S.some(([m, n]) => cuts(m, n, a, b, c, d)); };
  const seek = (Z, sizes, step) => { for(const h of sizes) for(const rot of Z[2] - Z[0] >= Z[3] - Z[1] ? [0, 1] : [1, 0]){ const k = h / 6, g = Math.min(.8, .24 + h * .12), W = wu * k + 2 * g, H = h + (u ? 1.2 * k : 0) + 2 * g, w = rot ? H : W, q = rot ? W : H; if(w > Z[2] - Z[0] + .5 || q > Z[3] - Z[1] + .5) continue;
      const nx = Math.max(1, Math.ceil((Z[2] - Z[0] - w) / step)), ny = Math.max(1, Math.ceil((Z[3] - Z[1] - q) / step)), C = []; for(let i = 0; i <= nx; i++) for(let j = 0; j <= ny; j++) C.push([i, j]);
      C.sort((a, b) => a[0] + a[1] - b[0] - b[1]);   /* near a corner, out of the way of the picture */
      for(const [i, j] of C){ const x = Z[0] + w / 2 + Math.max(0, Z[2] - Z[0] - w) * i / nx, y = down ? Z[3] - q / 2 - Math.max(0, Z[3] - Z[1] - q) * j / ny : Z[1] + q / 2 + Math.max(0, Z[3] - Z[1] - q) * j / ny; if(ok(x, y, w, q)) return {x, y, h, rot}; } } return null; };
  const m = Math.max(B[2] - B[0], B[3] - B[1]); return z && seek(z, SIZES.slice(2), .25) || seek(B, SIZES.slice(0, 3), Math.max(.8, m / 60)) || seek(B, SIZES, Math.max(.4, m / 120)) || seek(B, [1.25, 1.1], .25); }
}
function nos(m){ if(m.nos) return m.nos; if(!root.KDPlan || m.parts.length < 2 || m.plain) return null; return root.KDPlan.plan(m, "ru").no; }
/* m (another thickness) must carry the numbers of r, the child's own 3 mm piece: the same parts → the same guide; parts more or fewer → by their names, new ones at the end */
function like(m, r){ if(!m || !r) return m; if(r.parts.length === m.parts.length && r.parts.every((q, i) => q.name === m.parts[i].name)){ m.raw = r; return m; }
  const no = root.KDPlan.plan(r, "ru").no, by = new Map(r.parts.map((q, i) => [q.name, no[i]])), used = new Set(); let n = Math.max(...no); m.nos = m.parts.map(q => { const x = by.get(q.name); if(x && !used.has(x)){ used.add(x); return x; } return ++n; }); return m; }
root.KDNum = {put, nos, like, flips};
})();
