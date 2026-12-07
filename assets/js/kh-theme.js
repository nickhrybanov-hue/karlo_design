/* Karlo_design — key holder theme: one black-on-white picture -> laser layers for the cap.
   Used by keyholder.js for every theme: built-in, uploaded by the person, or drawn by the AI.
   The rules (also in constructor/RULES.md, «Theme template»):
   - the picture is black art on white (or transparent); everything dark is engraving;
   - the art is fitted into the cap: up to CAP.w × CAP.h mm, centred, its bottom on the top edge of the key holder;
   - pieces: each separate figure (closed, holes filled, thin bits under 2 mm removed) is cut out of 3 mm plywood
     and engraved with its art; the pieces are glued on the back;
   - back: one contour CAP.margin mm around all pieces, joined to the rear sheet (part 13), cut from the same sheet;
     it is the dark layer behind the pieces.
   All coordinates out of here are mm: x from the centre of the key holder, y up from the top edge of the rear sheet. */
(function(root){
"use strict";

const CAP = {w:250, h:110, margin:4, close:1.5, open:1.0, join:6, minPiece:60, minSpeck:2, ppm:4};

/* ---------- binary image helpers (Uint8Array 0/1, w × h) ---------- */
function edt1(f, n, d, v, z){   // Felzenszwalb 1D squared distance transform
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for(let q = 1; q < n; q++){
    let s;
    while(true){ const p = v[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p); if(s <= z[k]){ k--; if(k < 0){ k = 0; break; } } else break; }
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for(let q = 0; q < n; q++){ while(z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p]; }
}
/* squared distance from every pixel to the nearest pixel where m == val */
function dist2(m, w, h, val){
  const INF = 1e20, n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const D = new Float64Array(w * h);
  for(let i = 0; i < w * h; i++) D[i] = m[i] === val ? 0 : INF;
  for(let x = 0; x < w; x++){ for(let y = 0; y < h; y++) f[y] = D[y * w + x]; edt1(f, h, d, v, z); for(let y = 0; y < h; y++) D[y * w + x] = d[y]; }
  for(let y = 0; y < h; y++){ for(let x = 0; x < w; x++) f[x] = D[y * w + x]; edt1(f, w, d, v, z); for(let x = 0; x < w; x++) D[y * w + x] = d[x]; }
  return D;
}
const dilate = (m, w, h, r) => { const D = dist2(m, w, h, 1), o = new Uint8Array(w * h), r2 = r * r; for(let i = 0; i < o.length; i++) o[i] = D[i] <= r2 ? 1 : 0; return o; };
const erode = (m, w, h, r) => { const D = dist2(m, w, h, 0), o = new Uint8Array(w * h), r2 = r * r; for(let i = 0; i < o.length; i++) o[i] = D[i] > r2 ? 1 : 0; return o; };

/* fill holes: everything not reachable from the border through 0-pixels becomes 1 */
function fillHoles(m, w, h){
  const out = new Uint8Array(w * h).fill(1), st = [];
  const push = i => { if(m[i] === 0 && out[i] === 1){ out[i] = 0; st.push(i); } };
  for(let x = 0; x < w; x++){ push(x); push((h - 1) * w + x); }
  for(let y = 0; y < h; y++){ push(y * w); push(y * w + w - 1); }
  while(st.length){ const i = st.pop(), x = i % w; if(x > 0) push(i - 1); if(x < w - 1) push(i + 1); if(i >= w) push(i - w); if(i < w * (h - 1)) push(i + w); }
  return out;
}

/* 4-connected components of 1-pixels: label array + list of {id, area, x0..y1} */
function components(m, w, h){
  const lab = new Int32Array(w * h), comps = [], st = [];
  for(let s = 0; s < w * h; s++){
    if(!m[s] || lab[s]) continue;
    const id = comps.length + 1, c = {id, area:0, x0:w, y0:h, x1:0, y1:0};
    lab[s] = id; st.push(s);
    while(st.length){
      const i = st.pop(), x = i % w, y = (i - x) / w; c.area++;
      if(x < c.x0) c.x0 = x; if(x > c.x1) c.x1 = x; if(y < c.y0) c.y0 = y; if(y > c.y1) c.y1 = y;
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
      for(const j of nb) if(j >= 0 && m[j] && !lab[j]){ lab[j] = id; st.push(j); }
    }
    comps.push(c);
  }
  return {lab, comps};
}

/* ---------- contour tracing: pixel-edge loops, inside on the left; outer loops CCW, holes CW (y up) ---------- */
function trace(m, w, h){
  const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h) ? m[y * w + x] : 0;
  // directed edges between grid vertices (x, y), y down in image space; key = vertex index
  const W = w + 1, out = new Map();
  const add = (x0, y0, x1, y1) => { const k = y0 * W + x0; let a = out.get(k); if(!a){ a = []; out.set(k, a); } a.push([x1, y1]); };
  for(let y = 0; y <= h; y++) for(let x = 0; x <= w; x++){
    // horizontal edge on top of pixel (x, y): between (x,y)-(x+1,y)
    if(x < w){ const a = at(x, y - 1), b = at(x, y); if(b && !a) add(x + 1, y, x, y); else if(a && !b) add(x, y, x + 1, y); }
    if(y < h){ const a = at(x - 1, y), b = at(x, y); if(b && !a) add(x, y, x, y + 1); else if(a && !b) add(x, y + 1, x, y); }
  }
  const loops = [];
  for(const [k0, list] of out){
    while(list.length){
      let x = k0 % W, y = (k0 - x) / W; const pts = [[x, y]]; let [nx, ny] = list.pop(); let px = x, py = y;
      for(let guard = 0; guard < 4 * W * (h + 1); guard++){
        pts.push([nx, ny]);
        const k = ny * W + nx, cand = out.get(k);
        if(!cand || !cand.length) break;
        let pick = 0;
        if(cand.length > 1){   // saddle: keep pixels 4-connected — take the sharpest left turn
          const dx = nx - px, dy = ny - py; let best = -9;
          cand.forEach((c, i) => { const ex = c[0] - nx, ey = c[1] - ny, cr = dx * ey - dy * ex, dt = dx * ex + dy * ey; const sc = cr < 0 ? 2 : (dt > 0 ? 1 : 0); if(sc > best){ best = sc; pick = i; } });
        }
        const c = cand.splice(pick, 1)[0]; px = nx; py = ny; nx = c[0]; ny = c[1];
        if(nx === pts[0][0] && ny === pts[0][1]) break;
      }
      if(pts.length > 3) loops.push(pts);
    }
  }
  return loops;
}

/* Ramer–Douglas–Peucker on a closed loop, then Chaikin smoothing */
function rdp(p, eps){
  if(p.length < 3) return p.slice();
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
  while(st.length){
    const [a, b] = st.pop(); let md = 0, mi = -1; const [ax, ay] = p[a], [bx, by] = p[b], L = Math.hypot(bx - ax, by - ay) || 1;
    for(let i = a + 1; i < b; i++){ const d = Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / L; if(d > md){ md = d; mi = i; } }
    if(md > eps){ keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
function simplifyLoop(loop, eps){
  // split the closed loop at its farthest point so RDP keeps the shape
  const q = loop[0][0] === loop[loop.length - 1][0] && loop[0][1] === loop[loop.length - 1][1] ? loop.slice(0, -1) : loop.slice();
  let fi = 0, fd = -1; q.forEach((p, i) => { const d = (p[0] - q[0][0]) ** 2 + (p[1] - q[0][1]) ** 2; if(d > fd){ fd = d; fi = i; } });
  const a = rdp(q.slice(0, fi + 1), eps), b = rdp(q.slice(fi).concat([q[0]]), eps);
  return a.concat(b.slice(1, -1));
}
function chaikin(p, n){
  for(let k = 0; k < n; k++){
    const o = [];
    for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; o.push([.75 * a[0] + .25 * b[0], .75 * a[1] + .25 * b[1]], [.25 * a[0] + .75 * b[0], .25 * a[1] + .75 * b[1]]); }
    p = o;
  }
  return p;
}
const area = p => { let s = 0; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

/* trace a mask into mm loops: x from the centre, y up */
function loopsMM(m, w, h, g, opt){
  const eps = (opt && opt.eps) || 0.7, sm = opt && opt.smooth !== undefined ? opt.smooth : 2;
  return trace(m, w, h).map(l => {
    let q = simplifyLoop(l, eps); if(q.length < 3) return null;
    if(sm) q = chaikin(q, sm);
    q = q.map(([x, y]) => [+(g.x0 + x / g.ppm).toFixed(2), +(g.y0 - y / g.ppm).toFixed(2)]);
    return Math.abs(area(q)) < 0.4 ? null : q;
  }).filter(Boolean);
}

/* ---------- main: picture -> {pieces, back, box, warnings} ---------- */
function fromImage(src, opt){
  opt = Object.assign({}, CAP, opt || {});
  const ppm = opt.ppm;
  // 1. read the picture, find the art (dark, opaque pixels), crop to it
  const c0 = document.createElement("canvas"), iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height;
  const sc0 = Math.min(1, 1600 / Math.max(iw, ih));
  c0.width = Math.max(1, Math.round(iw * sc0)); c0.height = Math.max(1, Math.round(ih * sc0));
  const x0 = c0.getContext("2d", {willReadFrequently:true}); x0.fillStyle = "#fff"; x0.fillRect(0, 0, c0.width, c0.height); x0.drawImage(src, 0, 0, c0.width, c0.height);
  const D0 = x0.getImageData(0, 0, c0.width, c0.height).data; let bx0 = c0.width, by0 = c0.height, bx1 = -1, by1 = -1;
  for(let y = 0; y < c0.height; y++) for(let x = 0; x < c0.width; x++){ const i = (y * c0.width + x) * 4; if(D0[i] * .3 + D0[i + 1] * .59 + D0[i + 2] * .11 < 140){ if(x < bx0) bx0 = x; if(x > bx1) bx1 = x; if(y < by0) by0 = y; if(y > by1) by1 = y; } }
  if(bx1 < 0) return {pieces:[], back:[], warnings:["empty"]};
  const aw = bx1 - bx0 + 1, ah = by1 - by0 + 1, s = Math.min(opt.w / aw, opt.h / ah);   // mm per source pixel
  const wmm = aw * s, hmm = ah * s, pad = opt.margin + opt.join + 2;
  const W = Math.ceil((wmm + 2 * pad) * ppm), H = Math.ceil((hmm + 2 * pad) * ppm);
  const g = {ppm, x0:-wmm / 2 - pad, y0:hmm + pad};   // image pixel (0,0) is at (x0, y0) mm
  const c1 = document.createElement("canvas"); c1.width = W; c1.height = H;
  const x1 = c1.getContext("2d", {willReadFrequently:true}); x1.fillStyle = "#fff"; x1.fillRect(0, 0, W, H);
  x1.imageSmoothingQuality = "high"; x1.drawImage(c0, bx0, by0, aw, ah, pad * ppm, pad * ppm, wmm * ppm, hmm * ppm);
  const D = x1.getImageData(0, 0, W, H).data, ink = new Uint8Array(W * H);
  for(let i = 0; i < W * H; i++) ink[i] = D[i * 4] * .3 + D[i * 4 + 1] * .59 + D[i * 4 + 2] * .11 < 140 ? 1 : 0;
  // 2. silhouette of the figures: close small gaps, fill holes, drop thin bits and specks
  let sil = fillHoles(erode(dilate(ink, W, H, opt.close * ppm), W, H, opt.close * ppm), W, H);
  sil = dilate(erode(sil, W, H, opt.open * ppm), W, H, opt.open * ppm);
  const {lab, comps} = components(sil, W, H), warnings = [], pieces = [];
  const minA = opt.minPiece * ppm * ppm;
  const keep = new Uint8Array(W * H);
  comps.filter(c => c.area >= minA).forEach(c => {
    const pm = new Uint8Array(W * H), em = new Uint8Array(W * H);
    for(let y = c.y0; y <= c.y1; y++) for(let x = c.x0; x <= c.x1; x++){ const i = y * W + x; if(lab[i] === c.id){ pm[i] = 1; keep[i] = 1; if(ink[i]) em[i] = 1; } }
    const cut = loopsMM(pm, W, H, g, {eps:.8, smooth:2}).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
    // engraving: every dark area inside the piece; tiny specks are dropped
    const engr = loopsMM(em, W, H, g, {eps:.5, smooth:1}).filter(l => Math.abs(area(l)) > opt.minSpeck * .05);
    if(cut.length) pieces.push({cut:[cut[0]], engrave:engr, bbox:[(c.x0 / ppm) + g.x0, g.y0 - (c.y1 + 1) / ppm, (c.x1 + 1) / ppm + g.x0, g.y0 - c.y0 / ppm]});
  });
  if(comps.some(c => c.area < minA && c.area > minA / 6)) warnings.push("small");
  // 3. back: margin around all pieces, gaps up to `join` mm bridged, holes filled
  const back = loopsMM(fillHoles(erode(dilate(keep, W, H, (opt.margin + opt.join) * ppm), W, H, opt.join * ppm), W, H), W, H, g, {eps:.8, smooth:2})
    .filter(l => area(l) > 0);
  return {pieces, back, box:{w:wmm, h:hmm}, warnings};
}

const API = {CAP, fromImage, trace, simplifyLoop, chaikin, area, dilate, erode, fillHoles, components};
if(typeof module !== "undefined" && module.exports) module.exports = API; else root.KHT = API;
})(typeof window !== "undefined" ? window : this);
