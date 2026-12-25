/* Karlo_design — the box geometry, shared by the box builder (box.html, box.js) and the design search (studio.html).
   Moved out of box.js unchanged: KDBox.make(S) returns every geometry function bound to the state object S
   ({type:"lid"|"chest"|"combo", form, W, D, H, t:3, wood, pat, text, faces, act, anc, font, drawers, dv, dh, handle});
   model(font) → {p, parts, list, eng, fp, …} is what box3d.js / box3d-parts.js draw and what goes to the laser.
   KDBox.state(o) checks and clamps a state from outside (search variants, #s= links) the way the builder's own inputs do. */
(() => {
"use strict";
const MAX_CHARS = 40;
const LIM = {W:[40, 400], D:[40, 400], H:[25, 150]};
const SPEC_MAX = [290, 400];
/* ---------- fonts and images ---------- */
const FONTS = {
  hand: {file:"caveat.ttf", css:"KC Caveat", name:"Caveat Bold"},
  bold: {file:"geologica.ttf", css:"KC Geologica", name:"Geologica ExtraBold"},
  serif:{file:"lora.ttf", css:"KC Lora", name:"Lora Bold"},
  round:{file:"comfortaa.ttf", css:"KC Comfortaa", name:"Comfortaa Bold"}
};
const WOODS = {birch:{img:"assets/img/birch.webp"}};   /* owner, Dec 15: birch only — a saved «walnut» becomes birch (state()) */
const fontCache = {}, imgCache = {};
function loadFont(key){
  if(!fontCache[key]) fontCache[key] = fetch("assets/fonts/" + FONTS[key].file)
    .then(r => { if(!r.ok) throw new Error("font " + r.status); return r.arrayBuffer(); })
    .then(b => opentype.parse(b));
  return fontCache[key];
}
function loadImg(src){
  if(!imgCache[src]) imgCache[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  return imgCache[src];
}
const DEF = {type:"lid", form:"sq", W:120, D:120, H:70, t:3, wood:"birch", pat:"flower", text:"Karlo", faces:["lid"], act:"lid", anc:{}, font:"serif", drawers:2, dv:[], dh:[], handle:"none", top:"one", feet:"none", fh:20, cut:[], up:0, rd:2};
const TOPS = ["one", "tab", "two", "open"], FEET_MIN = 70;
function make(S){
  /* ---------- small geometry helpers (millimetres, y down) ---------- */
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const f2 = n => +n.toFixed(3);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const polyD = pts => "M" + pts.map(p => f2(p[0]) + " " + f2(p[1])).join("L") + "Z";
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  function circ(cx, cy, r, n){
    n = n || clamp(Math.round(r * 10), 18, 90);
    const o = []; for(let i = 0; i < n; i++){ const a = i / n * TAU; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return o;
  }
  function ell(cx, cy, rx, ry, a = 0, n = 40){
    const o = []; for(let i = 0; i < n; i++){ const t = i / n * TAU, p = rot([rx * Math.cos(t), ry * Math.sin(t)], a); o.push([cx + p[0], cy + p[1]]); }
    return o;
  }
  const rectP = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  function arcP(cx, cy, r, a0, a1, step = 6){             /* degrees, either direction */
    const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)), o = [];
    for(let i = 0; i <= n; i++){ const a = (a0 + (a1 - a0) * i / n) * RAD; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return o;
  }
  /* an open polyline of width w as one polygon (mitred joins) */
  function band(pts, w){
    const h = w / 2, n = pts.length, L = [], R = [];
    for(let i = 0; i < n; i++){
      const p = pts[i];
      const d1 = i > 0 ? unit(pts[i - 1], p) : unit(p, pts[i + 1]);
      const d2 = i < n - 1 ? unit(p, pts[i + 1]) : d1;
      const n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]];
      let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = Math.hypot(m[0], m[1]) || 1; m = [m[0] / ml, m[1] / ml];
      const k = h / Math.max(.35, m[0] * n1[0] + m[1] * n1[1]);
      L.push([p[0] + m[0] * k, p[1] + m[1] * k]); R.push([p[0] - m[0] * k, p[1] - m[1] * k]);
    }
    return L.concat(R.reverse());
  }
  function heart(cx, cy, size, a = 0){                   /* tip points along +y before rotation */
    const raw = []; for(let i = 0; i < 64; i++){ const t = i / 64 * TAU;
      raw.push([16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
    const k = size / 33, my = -2.5;                       /* curve spans x ±16, y −12…17 */
    return raw.map(p => { const q = rot([p[0] * k, (p[1] - my) * k], a); return [cx + q[0], cy + q[1]]; });
  }
  function leaf(cx, cy, len, wid, a){
    const top = [], bot = [];
    for(let i = 0; i <= 16; i++){ const t = i / 16, x = (t - .5) * len, y = wid / 2 * Math.pow(Math.sin(Math.PI * t), .85);
      top.push([x, -y]); bot.unshift([x, y]); }
    return top.concat(bot.slice(1, -1)).map(p => { const q = rot(p, a); return [cx + q[0], cy + q[1]]; });
  }
  function notchRect(x0, y0, x1, y1, r){                 /* rectangle with concave quarter-circle corners */
    return [].concat(arcP(x1, y0, r, 180, 90), arcP(x1, y1, r, 270, 180), arcP(x0, y1, r, 360, 270), arcP(x0, y0, r, 90, 0));
  }

  /* ---------- lid patterns ----------
     Corner patterns are drawn for the top-left corner in a square of size s and mirrored into all four corners.
     Every pattern is a set of closed shapes that do not overlap (engraved with an even-odd fill). */
  const CORNER = {
    deco(s, lw){
      const out = [], g = lw * 1.5;
      for(let i = 0; i < 3; i++){ const o = i * (lw + g) + lw / 2, L = s * (1 - i * .22); out.push(band([[o, L], [o, o], [L, o]], lw)); }
      const c = 3 * (lw + g) + lw * 1.2, d = lw * 1.5;
      out.push([[c, c - d], [c + d, c], [c, c + d], [c - d, c]]);
      [[s * .78, 3 * (lw + g) + lw * .5], [3 * (lw + g) + lw * .5, s * .78]].forEach(([x, y]) => out.push(circ(x, y, lw * .7)));
      return out;
    },
    sun(s, lw){
      const out = [], r0 = s * .2, r1 = r0 + lw * 1.1, k = 7;
      out.push([[0, 0]].concat(arcP(0, 0, r0, 0, 90)));
      for(let i = 0; i < k; i++){
        const a = (i + .5) / k * Math.PI / 2, len = i % 2 ? s * .66 : s * .95, hw = Math.min(lw * 1.1, r1 * Math.sin(Math.PI / 4 / k) * .8);
        const u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]];
        out.push([[r1 * u[0] + n[0] * hw, r1 * u[1] + n[1] * hw], [len * u[0], len * u[1]], [r1 * u[0] - n[0] * hw, r1 * u[1] - n[1] * hw]]);
        if(i % 2) out.push(circ(s * .8 * u[0], s * .8 * u[1], lw * .85));
      }
      return out;
    },
    swirl(s, lw){
      const out = [], c = [s * .58, s * .58], r0 = lw * 1.7, rmax = s * .36, pitch = Math.max(lw * 3.4, (rmax - r0) / 2.2), b = pitch / TAU, th = (rmax - r0) / b, pts = [];
      for(let a = 0; a <= th + 1e-9; a += .1){ const r = r0 + b * a, ang = a + Math.PI * .75; pts.push([c[0] + r * Math.cos(ang), c[1] + r * Math.sin(ang)]); }
      out.push(band(pts, lw));
      out.push(circ(lw * 1.5, lw * 1.5, lw * 1.2));
      for(let i = 1; i < 4; i++){ const x = s * (.1 + i * .13), r = lw * (1.05 - i * .17); out.push(circ(x, lw * 1.5, r), circ(lw * 1.5, x, r)); }
      return out;
    },
    flower(s, lw){
      const out = [], fs = s * .3, c = [s * .36, s * .36];
      out.push(circ(c[0], c[1], fs * .2));
      for(let i = 0; i < 5; i++){ const a = (45 + 72 * i) * RAD, rho = fs * .64; out.push(ell(c[0] + rho * Math.cos(a), c[1] + rho * Math.sin(a), fs * .34, fs * .2, a)); }
      [0, Math.PI / 2].forEach(a => { const st = fs * 1.1, len = s * .29, u = [Math.cos(a), Math.sin(a)];
        out.push(leaf(c[0] + u[0] * (st + len / 2), c[1] + u[1] * (st + len / 2), len, s * .1, a)); });
      out.push(circ(s * .07, s * .07, lw * .9));
      return out;
    },
    laurel(s, lw){
      const out = [], C = [s * 1.02, s * 1.02], R = s * .86, a0 = Math.PI * 1.04, a1 = Math.PI * 1.46, stem = [];
      for(let i = 0; i <= 40; i++){ const a = a0 + (a1 - a0) * i / 40; stem.push([C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]); }
      out.push(band(stem, lw * .8));
      const k = 6, ll = s * .16, off = lw * 1.1;
      for(let i = 0; i < k; i++){
        const a = a0 + (a1 - a0) * (i + .6) / (k + .2), p = [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)];
        const tg = [-Math.sin(a), Math.cos(a)], nn = [Math.cos(a), Math.sin(a)];
        [1, -1].forEach(sd => {
          const dir = rot(tg, -sd * .8), base = [p[0] + nn[0] * sd * off, p[1] + nn[1] * sd * off];
          out.push(leaf(base[0] + dir[0] * ll / 2, base[1] + dir[1] * ll / 2, ll, s * .06, Math.atan2(dir[1], dir[0])));
        });
      }
      [a0, a1].forEach((a, j) => { const tg = [-Math.sin(a), Math.cos(a)], sg = j ? 1 : -1, p = [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)];
        out.push(circ(p[0] + tg[0] * sg * lw * 2, p[1] + tg[1] * sg * lw * 2, lw * 1.1)); });
      return out;
    },
    snow(s, lw){
      const out = [], c = [s * .47, s * .47], R = s * .42, rc = lw * 1.6, g = lw * .9;
      out.push(circ(c[0], c[1], rc, 6).map(p => [c[0] + (p[0] - c[0]), c[1] + (p[1] - c[1])]));
      for(let k = 0; k < 6; k++){
        const a = (k * 60 + 15) * RAD, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], r1 = rc + g, h = lw / 2;
        out.push([[c[0] + u[0] * r1 + n[0] * h, c[1] + u[1] * r1 + n[1] * h], [c[0] + u[0] * R + n[0] * h, c[1] + u[1] * R + n[1] * h],
                  [c[0] + u[0] * (R + h * 1.6), c[1] + u[1] * (R + h * 1.6)],
                  [c[0] + u[0] * R - n[0] * h, c[1] + u[1] * R - n[1] * h], [c[0] + u[0] * r1 - n[0] * h, c[1] + u[1] * r1 - n[1] * h]]);
        [[.55, .2], [.8, .13]].forEach(([d0, len]) => [1, -1].forEach(sd => {
          const dir = rot(u, sd * 60 * RAD), l0 = (lw / 2 + g + lw * .4) / Math.sin(60 * RAD), b0 = [c[0] + u[0] * R * d0, c[1] + u[1] * R * d0];
          out.push(band([[b0[0] + dir[0] * l0, b0[1] + dir[1] * l0], [b0[0] + dir[0] * (l0 + R * len), b0[1] + dir[1] * (l0 + R * len)]], lw * .8));
        }));
      }
      return out;
    },
    hearts(s, lw){
      return [heart(s * .3, s * .3, s * .36, -45 * RAD), heart(s * .76, s * .12, s * .15), heart(s * .12, s * .76, s * .15),
              heart(s * .6, s * .6, s * .12, -45 * RAD), circ(s * .95, s * .1, lw * .8), circ(s * .1, s * .95, lw * .8)];
    },
    geo(s, lw){
      const out = [], q = s / 4, g = lw * .8;
      for(let i = 0; i < 4; i++) for(let j = 0; i + j < 4; j++){
        const x = i * q, y = j * q;
        if(i + j === 3 || (i + j) % 2 === 0) out.push([[x + g, y + g], [x + q - g * 2.2, y + g], [x + g, y + q - g * 2.2]]);
        else out.push([[x + q - g, y + g * 2.2], [x + q - g, y + q - g], [x + g * 2.2, y + q - g]]);
      }
      return out;
    }
  };

  /* full-lid patterns: get the free area A {x0,y0,x1,y1}; return shapes and the free inner rectangle */
  const FULL = {
    frame(A, lw){
      const k = lw * 1.8, g = lw * 1.3, d = lw * 1.7, polys = [rectP(A.x0, A.y0, A.x1, A.y1), rectP(A.x0 + k, A.y0 + k, A.x1 - k, A.y1 - k)];
      const i0 = k + g + d;
      [[A.x0 + i0, A.y0 + i0], [A.x1 - i0, A.y0 + i0], [A.x0 + i0, A.y1 - i0], [A.x1 - i0, A.y1 - i0]].forEach(([x, y]) =>
        polys.push([[x, y - d], [x + d, y], [x, y + d], [x - d, y]]));
      return {polys, inner:{x0:A.x0 + k + g, y0:A.y0 + i0 + d + g, x1:A.x1 - k - g, y1:A.y1 - i0 - d - g}};
    },
    frame2(A, lw){
      const k = lw * 1.4, g = lw * 1.4, w = lw * .75, r = clamp(Math.min(A.x1 - A.x0, A.y1 - A.y0) * .09, 3, 14);
      const B = {x0:A.x0 + k + g, y0:A.y0 + k + g, x1:A.x1 - k - g, y1:A.y1 - k - g};
      const polys = [rectP(A.x0, A.y0, A.x1, A.y1), rectP(A.x0 + k, A.y0 + k, A.x1 - k, A.y1 - k),
        notchRect(B.x0, B.y0, B.x1, B.y1, r), notchRect(B.x0 + w, B.y0 + w, B.x1 - w, B.y1 - w, r + w)];
      const dr = Math.min(lw * 1.1, r * .22), q = r * .32;
      [[B.x0 + q, B.y0 + q], [B.x1 - q, B.y0 + q], [B.x0 + q, B.y1 - q], [B.x1 - q, B.y1 - q]].forEach(([x, y]) => polys.push(circ(x, y, dr)));
      return {polys, inner:{x0:B.x0 + w + g, y0:B.y0 + w + g + r, x1:B.x1 - w - g, y1:B.y1 - w - g - r}};
    },
    arch(A, lw){
      const w = A.x1 - A.x0, h = A.y1 - A.y0, b = lw * 1.7, g = lw * 1.1, polys = [];
      const cw = clamp(w * .06, 1.8, 8), capW = cw * 1.7, capH = cw * .45;
      const rx = w / 2, ry = clamp(Math.min(rx * .8, h * .36), 4, 999), aw = Math.max(lw * 1.6, cw * .7);
      const yC = A.y0 + ry + g, yB = A.y1 - b - g, mx = (A.x0 + A.x1) / 2;
      polys.push(rectP(A.x0, A.y1 - b, A.x1, A.y1));
      [A.x0 + capW / 2, A.x1 - capW / 2].forEach(cx => {
        const L = cx - capW / 2, Rr = cx + capW / 2, l = cx - cw / 2, r = cx + cw / 2;
        polys.push([[L, yB], [Rr, yB], [Rr, yB - capH], [r, yB - capH], [r, yC + capH], [Rr, yC + capH], [Rr, yC], [L, yC], [L, yC + capH], [l, yC + capH], [l, yB - capH], [L, yB - capH]]);
      });
      const cy = yC - g, outer = [], inner = [];
      for(let i = 0; i <= 48; i++){ const t = Math.PI + Math.PI * i / 48;
        outer.push([mx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
        inner.unshift([mx + (rx - aw) * Math.cos(t), cy + (ry - aw) * Math.sin(t)]); }
      polys.push(outer.concat(inner));
      const rr = Math.min((ry - aw) * .3, (rx - aw) * .18);
      if(rr > lw * 1.5){ const ry0 = cy - (ry - aw) * .52; polys.push(circ(mx, ry0, rr), circ(mx, ry0, rr - lw * .8), circ(mx, ry0, Math.max(lw * .5, rr * .3))); }
      return {polys, inner:{x0:A.x0 + capW + g, y0:yC + capH + g, x1:A.x1 - capW - g, y1:yB - capH - g}};
    },
    lace(A, lw){
      const w = A.x1 - A.x0, h = A.y1 - A.y0, k = lw * .7, g = lw * 1.1, r = clamp(Math.min(w, h) * .035, 1.4, 4), polys = [];
      polys.push(rectP(A.x0, A.y0, A.x1, A.y1), rectP(A.x0 + k, A.y0 + k, A.x1 - k, A.y1 - k));
      const o = k + g + r, x0 = A.x0 + o, y0 = A.y0 + o, x1 = A.x1 - o, y1 = A.y1 - o, rw = Math.max(lw * .55, r * .3);
      const put = (x, y, big) => { if(big){ polys.push(circ(x, y, r), circ(x, y, r - rw)); if(r - rw - g > r * .25) polys.push(circ(x, y, Math.min(r * .3, r - rw - g))); }
                                   else polys.push(circ(x, y, r * .42)); };
      const side = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay); let n = Math.max(2, Math.round(L / (r * 2.7))); if(n % 2) n++;
        for(let i = 0; i < n; i++) put(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, i % 2 === 0); };
      side(x0, y0, x1, y0); side(x1, y0, x1, y1); side(x1, y1, x0, y1); side(x0, y1, x0, y0);
      return {polys, inner:{x0:x0 + r + g, y0:y0 + r + g, x1:x1 - r - g, y1:y1 - r - g}};
    }
  };
  const TONGUE = 5;                              /* hinge tongue width, mm */
  const PATTERNS = ["none", "frame", "frame2", "arch", "lace", "deco", "sun", "swirl", "flower", "laurel", "snow", "hearts", "geo"];

  /* patterns + text areas for a lid area A */
  function lidArt(key, A){
    const aw = A.x1 - A.x0, ah = A.y1 - A.y0, m = Math.min(aw, ah);
    if(CORNER[key]){
      const s = clamp(m * .32, 7, 40), lw = clamp(s * .045, .3, 1.4), local = CORNER[key](s, lw), polys = [], g = Math.max(2, s * .08);
      [[1, 1, A.x0, A.y0], [-1, 1, A.x1, A.y0], [1, -1, A.x0, A.y1], [-1, -1, A.x1, A.y1]].forEach(([sx, sy, ox, oy]) =>
        local.forEach(pl => polys.push(pl.map(([x, y]) => [ox + sx * x, oy + sy * y]))));
      const c1 = {x0:A.x0 + g, y0:A.y0 + s + g, x1:A.x1 - g, y1:A.y1 - s - g}, c2 = {x0:A.x0 + s + g, y0:A.y0 + g, x1:A.x1 - s - g, y1:A.y1 - g};
      const center = c1.y1 - c1.y0 >= 9 ? c1 : c2;
      const band = {x0:A.x0 + s + g, y0:A.y1 - s * .82, x1:A.x1 - s - g, y1:A.y1 - s * .08};
      const band2 = {x0:A.x0 + g, y0:c1.y1 - s * .74, x1:A.x1 - g, y1:c1.y1};
      return {polys, center, band:band.x1 - band.x0 >= 24 ? band : null, band2:band2.y0 > c1.y0 ? band2 : null};
    }
    if(FULL[key]){
      const lw = clamp(m * .012, .6, 1.6), r = FULL[key](A, lw), I = r.inner, bh = clamp((I.y1 - I.y0) * .3, 6, 22);
      return {polys:r.polys, center:I, band:{x0:I.x0, y0:I.y1 - bh, x1:I.x1, y1:I.y1}};
    }
    const bh = clamp(ah * .28, 6, 22);
    return {polys:[], center:A, band:{x0:A.x0, y0:A.y1 - bh, x1:A.x1, y1:A.y1}};
  }


  /* ---------- handles: a small plywood piece standing on the lid / the drawer front, two tabs pressed into slots ----------
     Profile in its own plane: x along the handle (0…L), y outwards from the panel (0…Hh); tabs go t deep into the panel.
     «Bridge» handles have an opening for the fingers between the arch and the panel; the others are solid with a grip hole. */
  const HANDLES = ["none", "arch", "bracket", "gothic", "wave", "deco", "saddle", "cloud", "knob", "crown", "leaf"];
  const se = (s, q) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * s - 1), q)), 1 / q);   /* superellipse bump, 0 at the ends */
  const HSHAPE = {
    arch:   {o:s => se(s, 2), q:2},
    bracket:{o:s => se(s, 9), q:8},
    gothic: {o:s => Math.pow(1 - Math.abs(2 * s - 1), .62), q:1.25},
    wave:   {o:s => se(s, 6) * (.84 + .16 * Math.cos(6 * Math.PI * (s - .5))), q:3},
    deco:   {o:s => { const a = Math.abs(2 * s - 1); return (a < .34 ? 1 : a < .68 ? .8 : .6) * se(s, 14); }, q:6, stepped:true},
    saddle: {o:s => (.66 + .34 * Math.pow(2 * s - 1, 2)) * se(s, 10), q:6},
    cloud:  {o:s => Math.max(.82 * se((s - .02) / .56, 2), .82 * se((s - .42) / .56, 2), .98 * se((s - .22) / .56, 2)) , q:2.2},
    knob:   {o:s => se(s, 2), solid:"round"},
    crown:  {o:s => { const k = [[0, .55], [.18, .55], [.27, 1], [.38, .7], [.5, 1.05], [.62, .7], [.73, 1], [.82, .55], [1, .55]];
                      for(let i = 1; i < k.length; i++) if(s <= k[i][0]){ const [a, ya] = k[i - 1], [b, yb] = k[i]; return (ya + (yb - ya) * (s - a) / (b - a)) * se(s, 12); } return 0; }, solid:"oval"},
    leaf:   {o:s => se(s, 1.6) * (1 + .35 * Math.sin(Math.PI * (s - .15))) / 1.3, solid:"slot"}
  };
  function handlePart(style, L, Hh, t){
    const sh = HSHAPE[style], N = 48, b = clamp(Hh * .3, 3.2, 4.5), f = clamp(L * .2, 7, 11), tw = Math.max(4, f - 2.5);
    const lc = f / 2, rc = L - f / 2, tabs = [[lc - tw / 2, lc + tw / 2], [rc - tw / 2, rc + tw / 2]];
    const Y = y => Hh - y;                                     /* part coords: v down from the outer edge, tabs below v = Hh */
    const outer = []; for(let i = 1; i < N; i++){ const s = i / N; outer.push([s * L, Y(Hh * sh.o(s))]); }
    let pts, holes = [];
    if(sh.solid){
      /* left foot → over the top → right foot, base with two tabs back to the start */
      pts = [[0, Hh]].concat(outer, [[L, Hh], [tabs[1][1], Hh], [tabs[1][1], Hh + t], [tabs[1][0], Hh + t], [tabs[1][0], Hh],
                                    [tabs[0][1], Hh], [tabs[0][1], Hh + t], [tabs[0][0], Hh + t], [tabs[0][0], Hh]]);
      const cy = Hh * .42, r = Math.min(Hh * .26, L * .14);
      if(sh.solid === "round") holes.push(circ(L / 2, Y(cy), r, 36));
      if(sh.solid === "oval") holes.push(ell(L / 2, Y(cy * .9), Math.min(L * .22, r * 1.9), r * .8, 0, 40));
      if(sh.solid === "slot") holes.push(ell(L * .5, Y(cy), L * .26, Math.max(2.2, r * .62), -.12, 40));
    }else{
      /* bridge: feet [0, f] and [L - f, L]; under the arch an opening down to the panel */
      const inner = [], Li = L - 2 * f, Hi = Hh - b;
      for(let i = N - 1; i >= 1; i--){ const s = i / N, x = f + s * Li, so = x / L;
        const yi = Math.max(0, Math.min(Hi * (sh.stepped ? se(s, sh.q) * .62 : se(s, sh.q)), Hh * sh.o(so) - b)); inner.push([x, Y(yi)]); }
      pts = [[0, Hh]].concat(outer, [[L, Hh], [tabs[1][1], Hh], [tabs[1][1], Hh + t], [tabs[1][0], Hh + t], [tabs[1][0], Hh], [L - f, Hh]],
        inner, [[f, Hh], [tabs[0][1], Hh], [tabs[0][1], Hh + t], [tabs[0][0], Hh + t], [tabs[0][0], Hh]]);
    }
    pts = pts.filter((p, i, a) => { const q = a[(i + a.length - 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
    return {w:L, h:Hh + t, pts, holes, tabs, Hh, style};
  }
  /* the outline of a handle for the option tiles */
  function handleIcon(style){
    if(style === "none") return `<svg viewBox="0 0 60 36" aria-hidden="true"><path d="M8 26H52" stroke-dasharray="3 4"/><path d="M24 14l12 12M36 14L24 26"/></svg>`;
    const h = handlePart(style, 48, 15, 3), d = polyD(h.pts) + h.holes.map(polyD).join("");
    return `<svg viewBox="-6 -4 60 26" aria-hidden="true"><path d="M-4 15H52" class="hb"/><path fill-rule="evenodd" d="${d}"/></svg>`;
  }

  /* ---------- feet (owner, Dec 22: «ножки разного типа с разными узорами, добавлять и отнимать») ----------
     LEG: a turned-looking leg under every corner = two plates of one profile half-lapped into a cross; four tabs press into the bottom.
     SKIRT: a carved plinth = four plates finger-jointed at the corners, tabs press into the bottom. No glue; profiles are half-widths, s = 0 top … 1 floor. */
  const mix = (k, s) => { for(let i = 1; i < k.length; i++) if(s <= k[i][0]){ const [a, u] = k[i - 1], [b, v] = k[i], q = b > a ? (s - a) / (b - a) : 1, e = q * q * (3 - 2 * q); return u + (v - u) * e; } return k[k.length - 1][1]; };
  const LEG = {
    cone: s => 1 - .42 * s,
    step: s => s < .34 ? 1 : s < .67 ? .8 : .6,
    hour: s => .6 + .4 * Math.pow(Math.abs(2 * s - 1), 1.7),
    bell: s => mix([[0, .72], [.12, .72], [.3, .6], [.75, .82], [1, 1]], s),
    ball: s => s < .2 ? .68 : Math.max(.6, Math.sqrt(Math.max(0, 1 - Math.pow((s - .6) / .5, 2)))),
    vase: s => mix([[0, 1], [.12, 1], [.3, .62], [.62, .98], [.88, .64], [1, .78]], s),
    turned: s => mix([[0, 1], [.2, 1], [.23, .62], [.42, .62], [.74, .98], [.93, .6], [1, .6]], s),
    paw: s => mix([[0, .98], [.16, .92], [.55, .58], [.8, .86], [.93, .98], [1, .9]], s)
  };
  const SKIRT = {
    bracket: s => se(s, 7),
    arch: s => se(s, 2.2),
    wave: s => se(s, 9) * (.8 + .2 * Math.cos(Math.PI * 6 * (s - .5))),
    scallop: (s, L) => se(s, 12) * (1 - .42 * Math.abs(Math.sin(Math.PI * Math.max(3, Math.round(L / 14)) * s))),
    ogee: s => Math.min(1, .52 * se(s, 6) + .48 * Math.pow(1 - Math.abs(2 * s - 1), 1.6)),
    hearts: s => se(s, 6)
  };
  const FEET = ["none"].concat(Object.keys(LEG), Object.keys(SKIRT));
  const footH = () => S.feet === "none" || Math.min(S.W, S.D) < FEET_MIN ? 0 : S.feet === "hearts" ? Math.max(22, S.fh) : Math.max(SKIRT[S.feet] ? 12 : 10, S.fh);
  const skirtLine = (style, L, h) => {                    /* the carved lower edge between the feet, from the right to the left; y down, h = floor */
    const f = clamp(L * .15, 9, 30), top = style === "hearts" ? 15 : Math.max(5, h * .36), n = 72, out = [];
    for(let i = n; i >= 0; i--){ const s = i / n; out.push([f + (L - 2 * f) * s, h - (h - top) * SKIRT[style](s, L - 2 * f)]); }
    return out;
  };
  /* one plate of a leg: tabs above y = t; lap = "top" | "bot" (the half slot of the cross) */
  function legPlate(style, wf, h, t, lap){
    const c = wf / 2, R = s => c * LEG[style](s), n = style === "step" ? 90 : 48, tab = [t / 2 + 4, Math.min(c - .8, t / 2 + 9)], r = [], y = s => t + h * s, half = t + h / 2;
    for(let i = 0; i <= n; i++) r.push([c + R(i / n), y(i / n)]);
    const top = [[c - R(0), t], [c - tab[1], t], [c - tab[1], 0], [c - tab[0], 0], [c - tab[0], t]].concat(lap === "top" ? [[c - t / 2, t], [c - t / 2, half], [c + t / 2, half], [c + t / 2, t]] : [],
      [[c + tab[0], t], [c + tab[0], 0], [c + tab[1], 0], [c + tab[1], t]]);
    const bot = lap === "bot" ? [[c + t / 2, t + h], [c + t / 2, half], [c - t / 2, half], [c - t / 2, t + h]] : [];
    return {pts:clear(top.concat(r, bot, r.slice(1).reverse().map(([x, v]) => [2 * c - x, v]))), holes:[], w:wf, h:h + t, tab};
  }
  const clear = pts => pts.filter((q, i, a) => { const o = a[(i + a.length - 1) % a.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-4; });
  function footParts(p, blk){
    const h = p.fh, {t, W, D} = p, out = [], hole = (x0, y0, x1, y1) => { out.holes.push(rectP(x0, y0, x1, y1)); blk.push([x0, y0, x1, y1]); }; out.holes = [];
    if(LEG[S.feet]){
      const wf = 22 + Math.min(clamp(h - 15, 0, 25) * .24, (Math.min(W, D) - FEET_MIN) * .3), c = 6.7 + wf / 2 + Math.max(0, t - 3), A = legPlate(S.feet, wf, h, t, "top"), B = legPlate(S.feet, wf, h, t, "bot"), [a, b] = A.tab;
      [[c, c], [W - c, c], [c, D - c], [W - c, D - c]].forEach(([x, y]) => {
        out.push({name:"foot-a", pt:A, O:[x - wf / 2, y - t / 2, t], dir:"h"}, {name:"foot-b", pt:B, O:[x - t / 2, y - wf / 2, t], dir:"v"});
        [[-b, -a], [a, b]].forEach(([u, v]) => { hole(x + u, y - t / 2, x + v, y + t / 2); hole(x - t / 2, y + u, x + t / 2, y + v); });
      });
      out.keep = c + wf / 2 + 2;
    }else{
      const e = t + 4;
      [["h", W - 2 * e, "a", [[e, e], [e, D - e - t]]], ["v", D - 2 * e, "b", [[e, e], [W - e - t, e]]]].forEach(([dir, L, ty, at]) => {
        const tw = clamp(L * .12, 7, 16), tabs = (L > 160 ? [.2, .5, .8] : [.27, .73]).map(f => [L * f - tw / 2, L * f + tw / 2]), base = panel(L, h, [plain(L), fingers(h, t, ty), plain(L), fingers(h, t, ty)]);
        /* panel() goes clockwise from the top left corner: tabs into the top edge, the carving into the lower one */
        const k = base.findIndex(q => Math.abs(q[1] - h) < 1e-6), top = [base[0]].concat(...tabs.map(([a, b]) => [[a, 0], [a, -t], [b, -t], [b, 0]]));
        const pts = top.concat(base.slice(1, k + 1), skirtLine(S.feet, L, h), base.slice(k + 1)).map(([x, y]) => [x, y + t]), holes = [];
        if(S.feet === "hearts"){ const n = Math.max(2, Math.floor((L - 2 * t - 11) / 17)), step = (L - 2 * t - 11) / n; for(let i = 0; i < n; i++) holes.push(heart(t + 5.5 + step * (i + .5), t + 8.4, 5)); }
        const pt = {pts:clear(pts), holes, w:L, h:h + t};
        at.forEach(([x, y]) => { out.push({name:dir === "h" ? "skirt-front" : "skirt-side", pt, O:[x, y, t], dir});
          tabs.forEach(([a, b]) => dir === "h" ? hole(x + a, y, x + b, y + t) : hole(x, y + a, x + t, y + b)); });
      });
      out.keep = e + t + 2;
    }
    return out;
  }
  /* the picture of a foot for the option tiles */
  function footIcon(style){
    if(style === "none") return `<svg viewBox="0 0 60 36" aria-hidden="true"><path d="M8 12H52" stroke-dasharray="3 4"/><path d="M24 17l12 12M36 17L24 29"/></svg>`;
    let d;
    if(LEG[style]){ const g = legPlate(style, 22, 22, 3, "none"); d = [0, 32].map(x => polyD(g.pts.map(q => [q[0] + x, q[1]]))).join(""); }
    else { const L = 54, h = style === "hearts" ? 20 : 16; d = polyD([[0, 3], [L, 3], [L, h + 3]].concat(skirtLine(style, L, h).map(q => [q[0], q[1] + 3]), [[0, h + 3]])) + (style === "hearts" ? [11, 27, 43].map(x => polyD(heart(x, 10, 6))).join("") : ""); }
    return `<svg viewBox="-3 -4 60 32" aria-hidden="true"><path d="M-3 0H57V3H-3Z"/><path fill-rule="evenodd" d="${d}"/></svg>`;
  }

  /* ---------- box geometry ---------- */
  /* xTool S1 20 W: spot 0.08 × 0.06 mm; the cut in 3 mm plywood is wider than the spot (beam cone, burn). 0.12 mm is the
     workshop's measured value: every cut line is moved out by half of it, so tabs and slots keep their size and press in tight. */
  const KERF = .12;
  const MINC = 10;                                /* smallest compartment between dividers, mm */
  function params(){
    const t = S.t, c = .25, W = S.W, D = S.D, H = S.H;
    const wp = TONGUE, gap = .2, br = 2;         /* hinge tongue width, play in the hole, wood left behind and above the hole */
    const rh = Math.hypot(wp / 2, t / 2) + gap;  /* hole = circle the tongue's t × wp section draws when it turns */
    const m = rh + br - t / 2;                   /* the lid sits this much below the top of the side walls */
    const za = H - m - t / 2, ya = D - (rh + br); /* hinge axis: height and distance from the front */
    const Lb = wp / 2, Wl = W - 2 * c, Dl = ya + Lb; /* tongues sit on the back corners of the lid */
    const Hf = H - m - t;                        /* front wall: the lid rests on it */
    const R = Math.hypot(Lb, t / 2);             /* the back of the lid swings down this far when it opens */
    const Hb = za - R - .6;                      /* back wall stays below that swing */
    const hd = Hf - t - 2.5;                     /* dividers stay clear of the lid, also while it turns */
    const hdl = S.handle !== "none" ? handlePart(S.handle, clamp(W * .32, 28, 64), clamp(W * .1, 10, 15), t) : null;
    const hf = clamp(D * .06, 5, 9) + t / 2;      /* the handle stands this far from the front edge of the lid */
    const q = {type:"lid", top:S.top, fh:footH(), t, c, W, D, H, wp, rh, m, za, ya, Wl, Dl, Lb, Hf, R, Hb, hd, hdl, hf};
    if(S.top === "tab"){ q.lip = D > 293 ? 6 : clamp(293 - Dl, 2, 6); q.lw = clamp(W * .24, 16, 44); }
    if(S.top === "two"){                         /* two leaves turn on the front and back walls, their lips lie in a notch of these walls */
      q.xh = rh + br; q.x0 = q.xh - Lb; q.gap = .3; q.lip = D > 293 ? 4 : clamp((293 - D) / 2, 1, 4);   /* the leaf still fits the 300 mm sheet */ q.lw = clamp(W * .13, 9, 24); q.bl = t + c; q.nx = q.lw + q.gap + clamp((80 - W) * .045, 0, .9);   /* a short leaf swings its lip closer to the notch */
      q.hdl = S.handle !== "none" ? handlePart(S.handle, clamp(D * .32, 24, 56), clamp(W * .09, 9, 13), t) : null;
      q.hf = clamp(W * .05, 5, 8) + t / 2;
    }
    if(S.top === "open"){ q.Hf = q.Hb = H; q.hd = H - t; q.hdl = null; q.m = 0; }
    return q;
  }
  function fingers(L, t, type){
    let n = Math.round(L / (3 * t)); if(n % 2 === 0) n += L / (3 * t) > n ? 1 : -1; n = Math.max(3, n);
    const out = []; for(let i = 0; i < n; i++) out.push({l:L / n, d:(type === "a") === (i % 2 === 0) ? 0 : t});
    return out;
  }
  const plain = L => [{l:L, d:0}];
  /* a panel w × h; edges = [top, right, bottom, left] walked clockwise, each a list of {l: length, d: depth inwards} */
  function panel(w, h, edges){
    const E = [[0, 0, 1, 0, w], [w, 0, 0, 1, h], [w, h, -1, 0, w], [0, h, 0, -1, h]], pts = [];
    for(let i = 0; i < 4; i++){
      const [ox, oy, ex, ey] = E[i], nx = -ey, ny = ex, seg = edges[i], prev = edges[(i + 3) % 4];
      const P = (a, d) => pts.push([ox + ex * a + nx * d, oy + ey * a + ny * d]);
      P(prev[prev.length - 1].d, seg[0].d);
      let s = 0;
      seg.forEach((g, k) => { s += g.l; if(k < seg.length - 1 && seg[k + 1].d !== g.d){ P(s, g.d); P(s, seg[k + 1].d); } });
    }
    return pts.filter((p, i, a) => { const q = a[(i + a.length - 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  }
  /* a flat strip L × h (y down from its top edge): notches from the top / bottom [a, b, depth], tabs below the bottom edge [a, b] */
  function strip(L, h, top, bot, tabs, tabD){
    const pts = [[0, 0]];
    top.slice().sort((p, q) => p[0] - q[0]).forEach(([a, b, d]) => pts.push([a, 0], [a, d], [b, d], [b, 0]));
    pts.push([L, 0], [L, h]);
    const ev = bot.map(([a, b, d]) => [a, b, h - d]).concat(tabs.map(([a, b]) => [a, b, h + tabD])).sort((p, q) => q[0] - p[0]);
    ev.forEach(([a, b, y]) => pts.push([b, h], [b, y], [a, y], [a, h]));
    pts.push([0, h]);
    return pts;
  }
  /* tab positions along a strip of length L that keep away from the crossing points xs */
  function tabsFor(L, xs, tw, t){
    const keep = tw / 2 + t / 2 + 1.5, out = [];
    const cand = L > 160 ? [.18, .5, .82] : [.25, .75];
    cand.forEach(f => {
      for(const dx of [0, 1, -1, 2, -2, 3, -3]){
        const c = L * f + dx * (tw * .6 + t);
        if(c - tw / 2 < 3 || c + tw / 2 > L - 3) continue;
        if(xs.some(x => Math.abs(x - c) < keep)) continue;
        if(out.some(([a, b]) => Math.abs((a + b) / 2 - c) < tw * 1.5)) continue;
        out.push([c - tw / 2, c + tw / 2]); break;
      }
    });
    return out;
  }

  /* divider centres in mm from the inner wall, from the stored fractions (kept apart by at least MINC) */
  function divPos(fr, Lin, t){
    const n = fr.length, out = fr.map(f => f * Lin);
    for(let i = 0; i < n; i++){ const lo = (i ? out[i - 1] + t : 0) + MINC + (i ? 0 : t / 2); out[i] = Math.max(out[i], lo); }
    for(let i = n - 1; i >= 0; i--){ const hi = (i < n - 1 ? out[i + 1] - t : Lin) - MINC - (i < n - 1 ? 0 : t / 2); out[i] = Math.min(out[i], hi); }
    return out.map(v => Math.round(v * 2) / 2);
  }
  const maxDiv = (Lin, t) => clamp(Math.floor((Lin - MINC) / (MINC + t)), 0, 6);
  const evenFr = (n, Lin, t) => { const cmp = (Lin - n * t) / (n + 1); return Array.from({length:n}, (_, i) => ((i + 1) * cmp + i * t + t / 2) / Lin); };

  function buildParts(p){
    const {t, W, D, H, Hf, Hb, Wl, Dl, wp, hd} = p, F = (L, ty) => fingers(L, t, ty), two = p.top === "two", open = p.top === "open";
    const tall = Hx => [plain(H - Hx).concat(F(Hx, "b")), F(Hx, "b").concat(plain(H - Hx))];
    const parts = {bottom:{w:W, h:D, pts:panel(W, D, [F(W, "b"), F(D, "b"), F(W, "b"), F(D, "b")]), holes:[]}, divs:[], feet:[], leaves:[]};
    if(two){
      /* front and back are the tall walls with two hinge holes and the notch for the lips; the sides stay below the turning leaves */
      const nx = p.nx, nd = p.m + t, wall = panel(W, H, [plain(W), plain(H - Hb).concat(F(Hb, "a")), F(W, "a"), F(Hb, "a").concat(plain(H - Hb))]);
      const pts = [wall[0], [W / 2 - nx, 0], [W / 2 - nx, nd], [W / 2 + nx, nd], [W / 2 + nx, 0]].concat(wall.slice(1)), holes = () => [circ(p.xh, H - p.za, p.rh, 48), circ(W - p.xh, H - p.za, p.rh, 48)];
      parts.front = {w:W, h:H, pts, holes:holes()}; parts.back = {w:W, h:H, pts, holes:holes()};
      parts.side = {w:D, h:Hb, pts:panel(D, Hb, [plain(D), F(Hb, "b"), F(D, "a"), F(Hb, "b")]), holes:[]};
      const {lip, c, bl, lw} = p, w = W / 2 - p.gap / 2 - p.x0, h = D + 2 * lip, r = 3, y0 = lip + bl, y1 = h - y0, ra = (cx, cy, a) => arcP(cx, cy, r, a, a + 90, 15);
      const L = [[0, lip + c], [wp, lip + c], [wp, y0], [w - lw, y0]].concat(ra(w - lw + r, r, 180), [[w, 0], [w, h]], ra(w - lw + r, h - r, 90), [[w - lw, y1], [wp, y1], [wp, h - lip - c], [0, h - lip - c]]), hs = [];
      if(p.hdl){ const v = w - p.hf, u = (h - p.hdl.w) / 2; p.hdl.tabs.forEach(([a, b]) => hs.push(rectP(v - t / 2, u + a, v + t / 2, u + b))); parts.handle = p.hdl; }
      parts.leaves = [{w, h, pts:L, holes:hs, x0:p.x0}, {w, h, pts:L.map(q => flipPt(q, w)).reverse(), holes:hs.map(o => o.map(q => flipPt(q, w)).reverse()), x0:W / 2 + p.gap / 2}];
      p.lw2 = w;
    }else{
      const lip = p.top === "tab" ? (() => { const l = p.lip, r = Math.min(3.5, l - .2), a = (Wl - p.lw) / 2, b = (Wl + p.lw) / 2, y = Dl + l; return [[b, Dl]].concat(arcP(b - r, y - r, r, 0, 90, 15), arcP(a + r, y - r, r, 90, 180, 15), [[a, Dl]]); })() : [];
      parts.front = {w:W, h:Hf, pts:panel(W, Hf, [plain(W), F(Hf, "a"), F(W, "a"), F(Hf, "a")])};
      parts.back = {w:W, h:Hb, pts:panel(W, Hb, [plain(W), F(Hb, "a"), F(W, "a"), F(Hb, "a")])};
      parts.side = Object.assign({w:D, h:H, pts:panel(D, H, [plain(D), open ? F(H, "b") : tall(Hb)[0], F(D, "a"), open ? F(H, "b") : tall(Hf)[1]])}, open ? {} : {hole:[p.ya, H - p.za, p.rh]});
      if(!open) parts.lid = {w:Wl, h:Dl + (lip.length ? p.lip : 0), pts:[[0, 0], [Wl, 0], [Wl, wp], [Wl - t, wp], [Wl - t, Dl]].concat(lip, [[t, Dl], [t, wp], [0, wp]]), holes:[]};
      if(p.hdl){ const x0 = (W - p.hdl.w) / 2 - p.c, v = Dl - p.hf;
        p.hdl.tabs.forEach(([a, b]) => parts.lid.holes.push(rectP(x0 + a, v - t / 2, x0 + b, v + t / 2))); parts.handle = p.hdl; }
    }
    const blk = [];
    if(p.fh){ parts.feet = footParts(p, blk); parts.bottom.holes.push(...parts.feet.holes); }
    dividers(p, parts, parts.bottom, blk);
    return parts;
  }
  /* floor = the plate the dividers stand on (part y = box y), blk = the slots it already has */
  function dividers(p, parts, floor, blk){
    const {t, W, D, hd} = p;
    /* dividers: they stand on the bottom with tabs in its slots. A wall between two compartments can be taken out (S.cut "v0:1" = divider v0 between
       cross walls 0 and 1): what is left becomes separate pieces. Where two directions meet, the front-to-back one owns the lower half of the
       crossing and the cross one the upper half — a full crossing, a T and a corner go together the same way, always from above. */
    const Wi = W - 2 * t, Di = D - 2 * t, xs = divPos(S.dv.slice(0, maxDiv(Wi, t)), Wi, t), ys = divPos(S.dh.slice(0, maxDiv(Di, t)), Di, t);
    p.xs = xs; p.ys = ys;
    const cut = new Set(S.cut || []), has = (k, i, j) => i >= 0 && j >= 0 && !cut.has(k + i + ":" + j);
    p.seg = {v:xs.map((_, i) => Array.from({length:ys.length + 1}, (_, j) => has("v", i, j))), h:ys.map((_, j) => Array.from({length:xs.length + 1}, (_, i) => has("h", j, i)))};
    if(hd > 6){
      const cl = .2, count = {v:0, h:0};
      const lay = (dir, i, at, segs, cross, other, Lin) => {
        for(let a = 0; a < segs.length; a++){
          if(!segs[a]) continue; let b = a; while(b + 1 < segs.length && segs[b + 1]) b++;
          const from = a ? cross[a - 1] - t / 2 : cl, to = b < cross.length ? cross[b] + t / 2 : Lin - cl, L = to - from, x = [];
          for(let k = Math.max(0, a - 1); k <= Math.min(b, cross.length - 1); k++) if(other[k][i] || other[k][i + 1]) x.push(cross[k] - from);
          const bad = (u, v) => blk.some(q => { const r = dir === "v" ? [t + at - t / 2, t + from + u, t + at + t / 2, t + from + v] : [t + from + u, t + at - t / 2, t + from + v, t + at + t / 2]; return Math.max(q[0] - r[2], r[0] - q[2], 0) < 3.9 && Math.max(q[1] - r[3], r[1] - q[3], 0) < 3.9; });
          const tabs = freeTabs(L, x, clamp(L * .14, 6, 12), t, bad), nt = x.map(c => [c - t / 2, c + t / 2, hd / 2]);
          parts.divs.push({name:"divider-" + dir + (++count[dir]), w:L, h:hd + t, pts:stripN(L, hd, dir === "v" ? nt : [], dir === "h" ? nt : [], tabs, t), dir, at, from});
          tabs.forEach(([u, v]) => { const q = dir === "v" ? [t + at - t / 2, t + from + u, t + at + t / 2, t + from + v] : [t + from + u, t + at - t / 2, t + from + v, t + at + t / 2]; floor.holes.push(rectP(...q)); blk.push(q); });
          a = b;
        }
      };
      xs.forEach((x, i) => lay("v", i, x, p.seg.v[i], ys, p.seg.h, Di));
      ys.forEach((y, j) => lay("h", j, y, p.seg.h[j], xs, p.seg.v, Wi));
    }
  }
  /* like strip(), but a half slot may lie right at an end of the strip (a T or a corner of two dividers) */
  function stripN(L, h, top, bot, tabs, tabD){
    const prof = (list, base) => { const o = []; let x = 0, y = base; const go = (a, v) => { if(v !== y){ o.push([a, y], [a, v]); y = v; } };
      o.push(null); list.slice().sort((a, b) => a[0] - b[0]).forEach(([a, b, v]) => { a = Math.max(0, a); b = Math.min(L, b); if(a <= .001){ y = v; o[0] = [0, v]; } else go(a, v); if(b < L - .001) go(b, base); });
      if(!o[0]) o[0] = [0, base]; o.push([L, y]); return o; };
    return clear(prof(top, 0).concat(prof(bot.map(([a, b, d]) => [a, b, h - d]).concat(tabs.map(([a, b]) => [a, b, h + tabD])), h).reverse()));
  }
  /* 1–3 tabs along a strip: near the usual places, away from the crossings xs and from what already sits in the bottom (bad) */
  function freeTabs(L, xs, tw, t, bad){
    const out = [], one = L < 34, ok = (c, w) => c - w / 2 >= 4 && c + w / 2 <= L - 4 && !xs.some(x => Math.abs(x - c) < w / 2 + t / 2 + 1.5) && !out.some(([a, b]) => Math.abs((a + b) / 2 - c) < w * 1.8) && !bad(c - w / 2, c + w / 2);
    for(const w of [Math.min(tw, L - 8), 5, 4]){
      if(w < 3.9) continue;
      (one ? [.5] : L > 160 ? [.18, .5, .82] : [.25, .75]).forEach(f => { for(let d = 0; d < L / 2; d += 1){ const c = [L * f + d, L * f - d].find(c => ok(c, w)); if(c !== undefined){ out.push([c - w / 2, c + w / 2]); return; } } });
      if(out.length) break;
    }
    return out;
  }
  /* the free area of the lid; two leaves: one picture over both, in the frame x = 0…W, y = D (back) … 0 → v = D − y */
  const lidArea = p => { const e = clamp(Math.min(p.W, p.D) * .035, 3, 6);
    if(p.top === "two") return {x0:p.x0 + p.wp + e / 2, y0:p.bl + e, x1:p.W - p.x0 - p.wp - e / 2, y1:p.D - p.bl - e};
    return {x0:p.t + e, y0:e, x1:p.Wl - p.t - e, y1:p.Dl - e - (p.hdl ? p.hf + p.t / 2 + 1 : 0)}; };

  /* ---------- chest of drawers ---------- */
  const DR = {c:.5, hr:3, top:1.5, back:1.5, minH:15};   /* side play, rail height, play above a drawer and behind it, lowest drawer */
  const chestMinH = (n, t) => Math.ceil(2 * t + (n - 1) * t + n * (DR.minH + DR.hr + DR.top));
  function cparams(){
    const t = S.t, W = S.W, D = S.D, n = S.drawers, H = Math.max(S.H, chestMinH(n, t));
    const bayH = (H - 2 * t - (n - 1) * t) / n, floors = Array.from({length:n}, (_, k) => t + k * (bayH + t));
    const Wd = W - 2 * t - 2 * DR.c, Dd = D - t - DR.back, Hd = bayH - DR.hr - DR.top;
    const xr = 2 * t + DR.c + 5;                 /* rails run under the drawer bottoms, away from the joints */
    const hdl = S.handle !== "none" ? handlePart(S.handle, clamp(Wd * .32, 26, 56), clamp(Wd * .09, 9, 13), t) : null;
    return {type:"chest", fh:footH(), t, W, D, H, Hs:H, n, bayH, floors, Wd, Dd, Hd, xr, Lr:D - t - 4, c:DR.c, hr:DR.hr, hdl, hdd:hdl, hv:Hd * .42};
  }
  function chestParts(p){
    const {t, W, D, H} = p, F = (L, ty) => fingers(L, t, ty);
    const plate = () => ({w:W, h:D, pts:panel(W, D, [F(W, "b"), F(D, "b"), plain(W), F(D, "b")]), holes:[]});   /* y = 0 at the back */
    const parts = {top:plate(), bottom:plate(), back:{w:W, h:H, pts:panel(W, H, [F(W, "a"), F(H, "a"), F(W, "a"), F(H, "a")])},
      side:{w:D, h:H, pts:panel(D, H, [F(D, "a"), F(H, "b"), F(D, "a"), plain(H)]), holes:[]}, shelves:[], rails:[], drawers:[], feet:[]}, blk = [];
    if(p.fh){ parts.feet = footParts(p, blk); parts.bottom.holes.push(...parts.feet.holes.map(h => h.map(([x, y]) => [x, D - y]).reverse())); }
    drawerParts(p, parts, blk);
    return parts;
  }
  /* tabs of a shelf in the side walls: distance from the front along the side */
  const shelfTabs = (D, t) => { const Ls = D - t, w = clamp(Ls * .2, 6, 20); return [.25, .75].map(f => [Ls * f - w / 2, Ls * f + w / 2]); };
  /* everything behind the open front: shelves, rails, drawers (a chest, or the lower part of a combo) */
  function drawerParts(p, parts, blk){
    const {t, W, D, n, floors, Wd, Dd, Hd, xr, Lr, hr, Hs} = p, F = (L, ty) => fingers(L, t, ty);
    /* shelves between the drawers: tabs through slots in the side walls */
    const Ls = D - t, stabs = shelfTabs(D, t);
    for(let k = 1; k < n; k++){
      const z = floors[k], pts = [[t, 0], [W - t, 0]];
      stabs.forEach(([a, b]) => pts.push([W - t, a], [W, a], [W, b], [W - t, b]));
      pts.push([W - t, Ls], [t, Ls]);
      stabs.slice().reverse().forEach(([a, b]) => pts.push([t, b], [0, b], [0, a], [t, a]));
      parts.shelves.push({w:W, h:Ls, pts, holes:[], z});
      stabs.forEach(([a, b]) => parts.side.holes.push(rectP(a, Hs - z, b, Hs - z + t)));
    }
    /* rails: thin strips on edge, two per drawer, with tabs in the floor below them */
    const twr = clamp(Lr * .12, 5, 10), rtab0 = [.2, .8].map(f => [Lr * f - twr / 2, Lr * f + twr / 2]);
    floors.forEach((z, k) => [xr, W - xr].forEach(x => {
      const near = (a, b) => blk.some(q => Math.max(q[0] - x - t / 2, x - t / 2 - q[2], 0) < 3.9 && Math.max(q[1] - 2 - b, 2 + a - q[3], 0) < 3.9);
      const rtabs = !k && rtab0.some(([a, b]) => near(a, b)) ? freeTabs(Lr, [], twr, t, near) : rtab0;
      parts.rails.push({w:Lr, h:hr + t, pts:strip(Lr, hr, [], [], rtabs, t), x, z});
      rtabs.forEach(([a, b]) => {
        const r = k ? rectP(x - t / 2, 2 + a, x + t / 2, 2 + b) : rectP(x - t / 2, D - 2 - b, x + t / 2, D - 2 - a);
        (k ? parts.shelves[k - 1] : parts.bottom).holes.push(r);
      });
    }));
    /* drawers: small open boxes; the front has a half-round finger pull */
    const r = clamp(Math.min(Hd * .42, Wd * .12), 5, 14);
    const front = panel(Wd, Hd, [plain(Wd), F(Hd, "a"), F(Wd, "a"), F(Hd, "a")]);
    /* with a handle the front stays whole and gets two slots; without one it has the round finger pull */
    const fl = S.rd ? Math.min(1.2 * S.rd, r * .4) : 0, r1 = r - fl, cx = Wd / 2;   /* the lips of the finger pull are rounded too */
    const fp = p.hdd ? front : [front[0]].concat(fl ? arcP(cx - r1 - fl, fl, fl, -90, 0, 15) : [], arcP(cx, fl, r1, 180, 0, 8), fl ? arcP(cx + r1 + fl, fl, fl, 180, 270, 15) : [], front.slice(1));
    const fh = p.hdd ? p.hdd.tabs.map(([a, b]) => { const x0 = (Wd - p.hdd.w) / 2; return rectP(x0 + a, p.hv - t / 2, x0 + b, p.hv + t / 2); }) : [];
    p.pull = p.hdd ? 0 : r;
    floors.forEach((z, k) => parts.drawers.push({z:z + hr, k,
      bottom:{w:Wd, h:Dd, pts:panel(Wd, Dd, [F(Wd, "b"), F(Dd, "b"), F(Wd, "b"), F(Dd, "b")])},
      front:{w:Wd, h:Hd, pts:fp, holes:fh},
      back:{w:Wd, h:Hd, pts:panel(Wd, Hd, [plain(Wd), F(Hd, "a"), F(Wd, "a"), F(Hd, "a")])},
      side:{w:Dd, h:Hd, pts:panel(Dd, Hd, [plain(Dd), F(Hd, "b"), F(Dd, "a"), F(Hd, "b")])}}));
  }

  /* ---------- combo: a hinged lid with a compartment on top, one or two drawers below (owner, Dec 25) ----------
     z from the table: bottom 0…t · drawer bays · floor of the compartment zd…z0 · compartment z0…Hf · lid.
     The lid, its hinges, the back wall and the dividers are those of the lid box; bottom, rails and drawers those of the chest.
     The upper front wall reaches down to the underside of the compartment floor and is finger-jointed with its front edge;
     the floor sits with four tabs in slots of the sides. */
  const UPMIN = 18;                                     /* lowest compartment, mm */
  const comboTop = t => Math.hypot(TONGUE / 2, t / 2) + .2 + 2 + t / 2;   /* from the lid's rest to the top of the walls */
  const comboMinH = (n, t) => Math.ceil(t + n * (DR.minH + DR.hr + DR.top) + n * t + UPMIN + comboTop(t));
  function comboUp(H, n, t, Hf){                        /* height of the compartment: the wish S.up, or a balanced share */
    const free = Hf - t - n * t, max = free - n * (DR.minH + DR.hr + DR.top);
    return clamp(S.up > 0 ? S.up : Math.round(free * (n > 1 ? .38 : .5)), UPMIN, Math.max(UPMIN, Math.floor(max)));
  }
  function comboParams(){
    const n = clamp(S.drawers, 1, 2), h0 = S.H; S.H = Math.max(S.H, comboMinH(n, S.t));
    let p; try{ p = params(); }finally{ S.H = h0; }
    const {t, W, D, Hf} = p, up = comboUp(p.H, n, t, Hf), z0 = Hf - up, zd = z0 - t;
    const bayH = (zd - t - (n - 1) * t) / n, Wd = W - 2 * t - 2 * DR.c, Hd = bayH - DR.hr - DR.top;
    const hdd = S.handle !== "none" ? handlePart(S.handle, clamp(Wd * .32, 26, 56), clamp(Wd * .09, 9, 13), t) : null;
    return Object.assign(p, {type:"combo", n, up, upMax:Hf - t - n * t - n * (DR.minH + DR.hr + DR.top), z0, zd, bayH, floors:Array.from({length:n}, (_, k) => t + k * (bayH + t)), Wd, Dd:D - t - DR.back, Hd,
      xr:2 * t + DR.c + 5, Lr:D - t - 4, dc:DR.c, hr:DR.hr, hdd, hv:Hd * .42, hd:Hf - z0 - 2.5, Hs:p.top === "two" ? p.Hb : p.H});
  }
  function comboParts(p){
    const {t, W, D, H, Hs, zd, Hb, Hf} = p, F = (L, ty) => fingers(L, t, ty), blk = [], S0 = l => l.filter(g => g.l > 1e-6);
    const parts = buildParts(Object.assign({}, p, {hd:0, fh:0}));       /* the lid (or its leaves), the back and the lid handle */
    parts.bottom = {w:W, h:D, pts:panel(W, D, [F(W, "b"), F(D, "b"), plain(W), F(D, "b")]), holes:[]};   /* y = 0 at the back, as in the chest */
    if(p.fh){ parts.feet = footParts(p, blk); parts.bottom.holes.push(...parts.feet.holes.map(h => h.map(([x, y]) => [x, D - y]).reverse())); }
    /* the sides: open in front of the drawers, finger-jointed with the upper front wall */
    const Ff = p.top === "one" || p.top === "tab" ? Hf : Hs, Fb = p.top === "open" ? H : Hb;
    parts.side = Object.assign({}, parts.side, {w:D, h:Hs, holes:[], pts:panel(D, Hs, [plain(D), S0(plain(Hs - Fb).concat(F(Fb, "b"))), F(D, "a"), S0(plain(zd).concat(F(Ff - zd, "b"), plain(Hs - Ff)))])});
    /* the upper front wall: its lower edge interlocks with the compartment floor */
    const top = p.top === "two" ? H : Hf, hw = top - zd, edge = plain(t).concat(F(W - 2 * t, "a"), plain(t)), up = plain(top - Ff);
    const wall = panel(W, hw, [plain(W), S0(up.concat(F(Ff - zd, "a"))), edge, S0(F(Ff - zd, "a").concat(up))]);
    if(p.top === "two"){ const nx = p.nx, nd = p.m + t;
      parts.front = {w:W, h:hw, pts:[wall[0], [W / 2 - nx, 0], [W / 2 - nx, nd], [W / 2 + nx, nd], [W / 2 + nx, 0]].concat(wall.slice(1)), holes:[circ(p.xh, H - p.za, p.rh, 48), circ(W - p.xh, H - p.za, p.rh, 48)]};
    }else parts.front = {w:W, h:hw, pts:wall, holes:[]};
    /* the floor of the compartment */
    const Ls = D - t, stabs = shelfTabs(D, t).map(([a, b]) => { const d = Math.max(0, t + 4 - a); return [a + d, b + d]; }), pts = [[t, t]]; let x = t;
    F(W - 2 * t, "a").forEach((g, i) => { if(i % 2) pts.push([x, t], [x, 0], [x + g.l, 0], [x + g.l, t]); x += g.l; });
    pts.push([W - t, t]);
    stabs.forEach(([a, b]) => pts.push([W - t, a], [W, a], [W, b], [W - t, b]));
    pts.push([W - t, Ls], [t, Ls]);
    stabs.slice().reverse().forEach(([a, b]) => pts.push([t, b], [0, b], [0, a], [t, a]));
    parts.deck = {w:W, h:Ls, pts, holes:[], z:p.z0};
    stabs.forEach(([a, b]) => parts.side.holes.push(rectP(a, Hs - p.z0, b, Hs - zd)));
    parts.shelves = []; parts.rails = []; parts.drawers = []; parts.divs = [];
    drawerParts(p, parts, blk);
    dividers(p, parts, parts.deck, []);
    return parts;
  }
  /* the smallest height of a box with drawers, and the parts of the current state whatever its type */
  const minH = () => S.type === "chest" ? chestMinH(S.drawers, S.t) : S.type === "combo" ? comboMinH(clamp(S.drawers, 1, 2), S.t) : LIM.H[0];
  /* ---------- rounded corners (owner, Dec 25: «более плавные, не острые углы»): S.rd 0 sharp, 1 soft, 2 smooth ----------
     Only corners where no other part ends are touched, so the joints stay as they are. at = [x, y, reach along x, reach along y] of a right corner */
  function roundCorners(pt, at){
    const P = pt.pts.slice(), out = [], n = P.length;
    P.forEach((v, i) => {
      const c = at.find(([x, y]) => Math.hypot(v[0] - x, v[1] - y) < 1e-3), a = P[(i + n - 1) % n], b = P[(i + 1) % n];
      const hor = c && Math.abs(a[1] - v[1]) < 1e-6 && Math.abs(b[0] - v[0]) < 1e-6, ver = c && Math.abs(a[0] - v[0]) < 1e-6 && Math.abs(b[1] - v[1]) < 1e-6;
      if(!hor && !ver){ out.push(v); return; }
      const h = hor ? a : b, w = hor ? b : a, rx = Math.min(c[2], Math.abs(h[0] - v[0]) - .4), ry = Math.min(c[3], Math.abs(w[1] - v[1]) - .4);
      if(rx < .5 || ry < .5){ out.push(v); return; }
      const sx = Math.sign(h[0] - v[0]), sy = Math.sign(w[1] - v[1]), arc = [];      /* a quarter of an ellipse from the horizontal edge to the vertical one */
      for(let k = 0; k <= 12; k++){ const u = k / 12 * Math.PI / 2; arc.push([v[0] + sx * rx * (1 - Math.sin(u)), v[1] + sy * ry * (1 - Math.cos(u))]); }
      out.push(...(hor ? arc : arc.reverse()));
    });
    return Object.assign({}, pt, {pts:out});
  }
  function soften(p, parts){
    if(!S.rd) return parts;
    const {t} = p, big = S.rd > 1, k = Math.min(t - .2, big ? 9 : 1.8), base = big ? 6 : 3;           /* k = inside the corner block of one wall */
    const all = (q, a, b = a) => [[0, 0, a, a], [q.w, 0, a, a], [0, q.h, b, b], [q.w, q.h, b, b]], hinge = p.type === "chest" ? 0 : Math.min(p.rh + 2, big ? 9 : 3);
    const sd = parts.side, sc = [];
    if(p.type === "chest"){ sc.push([0, 0, base, base], [0, sd.h, base, base]); parts.back = roundCorners(parts.back, all(parts.back, k)); }
    else{
      const lid1 = p.top === "one" || p.top === "tab", bk = parts.back, fr = parts.front, combo = p.type === "combo";
      if(lid1){ const up = p.H - p.Hf; sc.push([0, 0, big ? clamp(p.D * .16, 8, 24) : 4, big ? up - .3 : Math.min(4, up - .3)], [p.D, 0, hinge, hinge]);     /* a long soft slope over the front, a circle round the hinge */
        parts.lid = roundCorners(parts.lid, [[t, parts.lid.h, k + 1, k + 1], [parts.lid.w - t, parts.lid.h, k + 1, k + 1], [t, p.Dl, k + 1, k + 1], [parts.lid.w - t, p.Dl, k + 1, k + 1]]); }
      const tp = p.top === "two" ? hinge : p.top === "open" ? k : 0, cs = q => [[0, 0, tp, tp], [q.w, 0, tp, tp]], low = q => [[0, q.h, k, k], [q.w, q.h, k, k]];
      parts.back = roundCorners(bk, cs(bk).concat(low(bk))); parts.front = roundCorners(fr, cs(fr).concat(combo ? [] : low(fr)));
      if(combo) sc.push([0, sd.h, base, base]);
    }
    parts.side = roundCorners(sd, sc);
    (parts.drawers || []).forEach(d => { d.front = roundCorners(d.front, all(d.front, k)); d.back = roundCorners(d.back, all(d.back, k)); });
    return parts;
  }
  const geom = () => { const p = S.type === "chest" ? cparams() : S.type === "combo" ? comboParams() : params(); return {p, parts:soften(p, p.type === "chest" ? chestParts(p) : p.type === "combo" ? comboParts(p) : buildParts(p))}; };

  

  /* ---------- text → curves ---------- */
  const clean = (font, s) => Array.from(s || "").filter(c => c === " " || font.charToGlyphIndex(c) > 0).join("").replace(/\s+/g, " ").trim().slice(0, MAX_CHARS);
  function pathBox(cmds){
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    const add = (x, y) => { if(x < x1) x1 = x; if(x > x2) x2 = x; if(y < y1) y1 = y; if(y > y2) y2 = y; };
    cmds.forEach(c => { if(c.x !== undefined) add(c.x, c.y); if(c.x1 !== undefined) add(c.x1, c.y1); if(c.x2 !== undefined) add(c.x2, c.y2); });
    return {x1, y1, x2, y2, w:x2 - x1, h:y2 - y1};
  }
  /* box = [cx, cy, width, height, max font size] */
  function layoutText(font, str, box){
    const s = clean(font, str);
    if(!s || !box || box[2] <= 0 || box[3] <= 0) return {d:"", size:0, h:0, text:s};
    const [cx, cy, bw, bh, max] = box, pb = pathBox(font.getPath(s, 0, 0, 10).commands);
    if(!(pb.w > 0)) return {d:"", size:0, h:0, text:s};
    const size = Math.min(10 * bw / pb.w, 10 * bh / pb.h, max);
    const p = font.getPath(s, 0, 0, size), b = pathBox(p.commands), dx = cx - (b.x1 + b.w / 2), dy = cy - (b.y1 + b.h / 2);
    p.commands.forEach(c => { ["x", "x1", "x2"].forEach(k => { if(c[k] !== undefined) c[k] += dx; });
                              ["y", "y1", "y2"].forEach(k => { if(c[k] !== undefined) c[k] += dy; }); });
    return {d:p.toPathData(3), size, h:b.h, box:[b.x1 + dx, b.y1 + dy, b.x2 + dx, b.y2 + dy], text:s};
  }
  const rectBox = (r, hk, max) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, (r.x1 - r.x0) * .96, (r.y1 - r.y0) * hk, max];
  const EMPTY = {d:"", size:0, h:0, text:""};
  /* nine places on a part: anchor = row (t / m / b) + column (l / c / r) inside the free rectangle R */
  const ANCHORS = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"];
  function placeText(font, R, anc, max, hk){
    const col = anc[1], row = anc[0], w = R.x1 - R.x0, h = R.y1 - R.y0;
    if(!(w > 2 && h > 1)) return EMPTY;
    const bw = col === "c" ? w * .96 : w * .6, bh = h * (row === "m" ? Math.max(hk, .5) : hk);
    const cx = col === "l" ? R.x0 + bw / 2 : col === "r" ? R.x1 - bw / 2 : (R.x0 + R.x1) / 2;
    const cy = row === "t" ? R.y0 + bh / 2 : row === "b" ? R.y1 - bh / 2 : (R.y0 + R.y1) / 2;
    let r = layoutText(font, S.text, [cx, cy, bw, bh, max]);
    if(!r.d) return r;
    /* move the letters flush to the chosen side */
    const tw = r.box[2] - r.box[0], th = r.box[3] - r.box[1];
    const nx = col === "l" ? R.x0 + tw / 2 : col === "r" ? R.x1 - tw / 2 : cx, ny = row === "t" ? R.y0 + th / 2 : row === "b" ? R.y1 - th / 2 : cy;
    if(Math.abs(nx - cx) > .01 || Math.abs(ny - cy) > .01) r = layoutText(font, S.text, [nx, ny, tw * 1.001, th * 1.001, max]);
    return r;
  }
  /* lid / top: bottom-centre sits in the band between the ornaments, the rest in the free middle */
  function topText(font, art, anc){
    if(anc === "bc"){
      const opts = [art.band, art.band2].filter(Boolean).map(r => layoutText(font, S.text, rectBox(r, .62, 12)));
      if(opts.length) return opts.reduce((a, b) => b.size > a.size * 1.15 ? b : a);
    }
    if(anc === "mc") return layoutText(font, S.text, rectBox(art.center, .5, 16));
    return placeText(font, art.center, anc, 12, .34);
  }
  /* the walls that can carry the text; on a chest «lid» is the top plate and «front» the top drawer */
  const FACES = ["lid", "front", "drawer", "back", "left", "right", "bottom"];      /* «drawer» = the top drawer of a combo */
  const facesOf = () => FACES.filter(f => f === "drawer" ? S.type === "combo" : f !== "lid" || S.type === "chest" || S.top !== "open");
  const ancOf = f => S.anc[f] || (f === "lid" ? "bc" : "mc");
  /* a part turned over (u → w − u): its engraving then reads the right way from outside the box */
  const flipPt = ([x, y], w) => [w - x, y];
  function mirrorPt(pt){
    const w = pt.w, o = Object.assign({}, pt, {pts:pt.pts.map(q => flipPt(q, w)).reverse(), mir:true});
    if(pt.holes) o.holes = pt.holes.map(h => h.map(q => flipPt(q, w)).reverse());
    if(pt.hole) o.hole = [w - pt.hole[0], pt.hole[1], pt.hole[2]];
    return o;
  }
  const mirR = (R, w) => ({x0:w - R.x1, x1:w - R.x0, y0:R.y0, y1:R.y1});

  /* the whole design: geometry, parts for the laser (list) and engraving on every chosen wall */
  const hit = (d, x0, x1, dx, dy) => {                       /* the engraving that falls on one leaf: outlines cut at the seam (even-odd and non-zero fills both stay right) */
    if(!d) return ""; const tk = d.match(/[MLQCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [], polys = []; let i = 0, c = "", P = null, x = 0, y = 0; const n = () => +tk[i++];
    while(i < tk.length){ if(/[A-Z]/i.test(tk[i])) c = tk[i++].toUpperCase();
      if(c === "Z"){ P = null; continue; }
      if(c === "M"){ x = n(); y = n(); P = [[x, y]]; polys.push(P); c = "L"; }
      else if(c === "L"){ x = n(); y = n(); P.push([x, y]); }
      else if(c === "Q"){ const a = n(), b = n(), e = n(), f = n(); for(let k = 1; k <= 8; k++){ const u = k / 8, v = 1 - u; P.push([v * v * x + 2 * u * v * a + u * u * e, v * v * y + 2 * u * v * b + u * u * f]); } x = e; y = f; }
      else if(c === "C"){ const a = n(), b = n(), g = n(), h = n(), e = n(), f = n(); for(let k = 1; k <= 10; k++){ const u = k / 10, v = 1 - u; P.push([v * v * v * x + 3 * u * v * v * a + 3 * u * u * v * g + u * u * u * e, v * v * v * y + 3 * u * v * v * b + 3 * u * u * v * h + u * u * u * f]); } x = e; y = f; }
      else i++; }
    const side = (Q, X, s) => { const o = []; Q.forEach((q, k) => { const w = Q[(k + 1) % Q.length], a = s * (q[0] - X) >= 0, b = s * (w[0] - X) >= 0; if(a) o.push(q); if(a !== b) o.push([X, q[1] + (w[1] - q[1]) * (X - q[0]) / (w[0] - q[0])]); }); return o; };
    return polys.map(q => side(side(q, x0, 1), x1, -1)).filter(q => q.length > 2).map(q => polyD(q.map(([u, v]) => [u + dx, v + dy]))).join("");
  };
  function model(font){
    const hasText = !!(font && S.text.trim()), chest = S.type === "chest", combo = S.type === "combo";
    const {p, parts} = geom(), t = p.t;
    let A;
    if(chest){ const e = clamp(Math.min(p.W, p.D) * .035, 3, 6); A = {x0:t + e, y0:t + e, x1:p.W - t - e, y1:p.D - e}; }
    else A = lidArea(p);
    const two = p.top === "two", open = p.top === "open", art = open ? lidArt("none", A) : lidArt(S.pat, A);
    /* which walls read wrong unless turned over (see box3d: the outer face and the handedness of the placement) */
    const MIR = chest || combo ? {back:1, left:1, bottom:1} : {back:1, left:1};
    const base = chest ? {lid:parts.top, front:parts.drawers[parts.drawers.length - 1].front, back:parts.back, left:parts.side, right:parts.side, bottom:parts.bottom}
                       : {lid:parts.lid || {w:p.W, h:p.D, pts:[], holes:[]}, front:parts.front, back:parts.back, left:parts.side, right:parts.side, bottom:parts.bottom};
    if(combo) base.drawer = parts.drawers[parts.drawers.length - 1].front;
    const faces = hasText ? facesOf().filter(f => S.faces.includes(f)) : [];
    const fp = {}, eng = {}, texts = {};
    FACES.filter(f => base[f]).forEach(f => { const on = faces.includes(f); fp[f] = on && MIR[f] ? mirrorPt(base[f]) : base[f]; eng[f] = {text:""}; });
    eng.lid.pat = art.polys.map(polyD).join("");
    /* the free rectangle of each wall, in the coordinates of the part as it is cut (before turning over) */
    const region = f => {
      const pt = base[f];
      if(f === "drawer") return {x0:t + 4, x1:p.Wd - t - 4, y0:p.hdd ? p.hv + t / 2 + 1.5 : p.pull + 1.5, y1:p.Hd - t - 1.5};
      if(f === "front") return chest ? {x0:t + 4, x1:p.Wd - t - 4, y0:p.hdl ? p.hv + t / 2 + 1.5 : p.pull + 1.5, y1:p.Hd - t - 1.5}
                                     : {x0:t + 5, x1:p.W - t - 5, y0:two ? p.H - p.za + p.rh + 3 : 2.5, y1:(combo ? pt.h : two ? p.H : p.Hf) - t - 2.5};
      if(f === "back") return chest ? {x0:t + 5, x1:p.W - t - 5, y0:t + 5, y1:p.H - t - 5} : {x0:t + 5, x1:p.W - t - 5, y0:two ? p.H - p.za + p.rh + 3 : 2.5, y1:(two ? p.H : p.Hb) - t - 2.5};
      if(f === "bottom"){
        const kp = p.fh ? parts.feet.keep : 0;
        if(chest || combo){ const x0 = Math.max(p.xr + t + 3, kp); return {x0, x1:p.W - x0, y0:t + 6 + (parts.feet[0] && /skirt/.test(parts.feet[0].name) ? 6 : 0), y1:p.D - 6 - (kp ? 6 : 0)}; }
        if(kp && !p.xs.length && !p.ys.length) return {x0:kp, x1:p.W - kp, y0:14, y1:p.D - 14};
        const [cx, cy, w, h] = bottomFree(p); return {x0:cx - w / 2, x1:cx + w / 2, y0:cy - h / 2, y1:cy + h / 2};
      }
      /* sides */
      if(!chest) return {x0:t + 4, x1:pt.w - t - 4, y0:two || open ? 3 : p.H - p.za + p.rh + 3, y1:pt.h - t - 3};
      return {x0:4, x1:pt.w - t - 4, y0:t + 3, y1:p.H - t - 3};
    };
    /* a combo side: the row picks a storey — top = the compartment, middle = the highest one, bottom = the lowest drawer */
    const storey = (R, anc) => {
      const Y = p.Hs, st = [[two || open ? 3 : p.H - p.za + p.rh + 3, Y - p.z0 - 2.5]].concat(p.floors.map(z => [Y - z - p.bayH + 2.5, Y - z - 2.5]).reverse());
      const k = anc[0] === "t" ? 0 : anc[0] === "b" ? st.length - 1 : st.reduce((b, q, i) => q[1] - q[0] > st[b][1] - st[b][0] ? i : b, 0);
      return [{x0:R.x0, x1:R.x1, y0:st[k][0], y1:st[k][1]}, "m" + anc[1]];
    };
    /* a chest side has a shelf slot between the drawers: the text keeps to one bay (top, middle or bottom row) */
    const bay = (R, anc) => {
      const n = p.n, k = anc[0] === "t" ? n - 1 : anc[0] === "b" ? 0 : (n % 2 ? (n - 1) / 2 : n - 1), z = p.floors[k];
      const row = anc[0] === "m" && !(n % 2) ? "b" : "m";
      return [{x0:R.x0, x1:R.x1, y0:p.H - z - p.bayH + 2.5, y1:p.H - z - 2.5}, row + anc[1]];
    };
    faces.forEach(f => {
      const anc = ancOf(f), pt = base[f];
      let r;
      if(f === "lid") r = topText(font, art, anc);
      else {
        let R = region(f), a = anc;
        if(chest && (f === "left" || f === "right")) [R, a] = bay(R, anc);
        if(combo && (f === "left" || f === "right")) [R, a] = storey(R, anc);
        if(MIR[f]) R = mirR(R, pt.w);
        const [max, hk] = f === "drawer" ? [12, .62] : f === "bottom" ? (chest || combo ? [16, .26] : [16, Math.min(1, 18 / (R.y1 - R.y0))])
          : f === "front" ? (chest ? [12, .62] : [14, .4]) : f === "back" ? (chest ? [16, .3] : [14, .4]) : (chest || combo ? [12, .62] : [14, .4]);
        r = placeText(font, R, a, max, hk);
      }
      texts[f] = r; eng[f].text = r.d;
    });
    const act = faces.includes(S.act) ? S.act : faces[0];
    const text = act ? texts[act] : EMPTY;
    if(two) parts.leaves.forEach((l, i) => { const a = l.x0, b = l.x0 + l.w; l.eng = {pat:hit(eng.lid.pat, a + .3, b - .3, -a, p.lip), text:hit(eng.lid.text, a + .3, b - .3, -a, p.lip)}; l.name = "lid-" + (i ? "right" : "left"); });
    eng.top = eng.lid;      /* the flat chest picture still calls the top plate «top» */
    let list;
    if(chest){
      list = [{name:"top", pt:fp.lid, eng:eng.lid}, {name:"bottom", pt:fp.bottom, eng:eng.bottom}, {name:"back", pt:fp.back, eng:eng.back},
        {name:"side-left", pt:fp.left, eng:eng.left}, {name:"side-right", pt:fp.right, eng:eng.right}];
    }else{
      list = [{name:"bottom", pt:fp.bottom, eng:eng.bottom}].concat(two ? parts.leaves.map(l => ({name:l.name, pt:l, eng:l.eng})) : open ? [] : [{name:"lid", pt:fp.lid, eng:eng.lid}], [{name:"front", pt:fp.front, eng:eng.front},
        {name:"back", pt:fp.back, eng:eng.back}, {name:"side-left", pt:fp.left, eng:eng.left}, {name:"side-right", pt:fp.right, eng:eng.right}]);
      if(combo) list.push({name:"deck", pt:parts.deck});
      parts.divs.forEach(d => list.push({name:d.name, pt:d}));
      if(p.hdl) list.push(...(two ? [1, 2] : [""]).map(k => ({name:"handle" + k, pt:p.hdl})));
    }
    if(chest || combo){
      parts.shelves.forEach((s, i) => list.push({name:"shelf" + (i + 1), pt:s}));
      parts.drawers.forEach((d, i) => {
        const nm = "drawer" + (i + 1) + "-", top = i === parts.drawers.length - 1, k = combo ? "drawer" : "front";
        list.push({name:nm + "front", pt:top ? fp[k] : d.front, eng:top ? eng[k] : null}, {name:nm + "back", pt:d.back}, {name:nm + "bottom", pt:d.bottom},
                  {name:nm + "side", pt:d.side}, {name:nm + "side", pt:d.side});
      });
      parts.rails.forEach((r, i) => list.push({name:"rail" + (i + 1), pt:r}));
      if(p.hdd) parts.drawers.forEach((d, i) => list.push({name:(combo ? "drawer-handle" : "handle") + (i + 1), pt:p.hdd}));
    }
    parts.feet.forEach(f => list.push({name:f.name, pt:f.pt}));
    p.HT = p.H + (p.fh || 0);                               /* the height on the table, with the feet */
    return {p, parts, list, A, eng, fp, text, texts, faces, act, part:faces.join(",") || null};
  }
  /* the bottom text goes into the largest compartment (the bottom is engraved on its outer face) */
  function bottomFree(p){
    const {t, W, D} = p, xs = [0].concat(p.xs.map(x => x), [W - 2 * t]), ys = [0].concat(p.ys, [D - 2 * t]);
    let best = null;
    for(let i = 0; i < xs.length - 1; i++) for(let j = 0; j < ys.length - 1; j++){
      const w = xs[i + 1] - xs[i] - (i ? t / 2 : 0) - (i < xs.length - 2 ? t / 2 : 0), h = ys[j + 1] - ys[j] - (j ? t / 2 : 0) - (j < ys.length - 2 ? t / 2 : 0);
      if(!best || w * Math.min(h, 18) > best[2] * Math.min(best[3], 18)) best = [t + (xs[i] + xs[i + 1]) / 2, t + (ys[j] + ys[j + 1]) / 2, w - 10, h * .8];
    }
    return best;
  }

  return {TAU, f2, clamp, polyD, rot, unit, circ, ell, rectP, arcP, band, heart, leaf, notchRect, CORNER, FULL, TONGUE, PATTERNS, lidArt, HANDLES, FEET, FEET_MIN, footH, footIcon, se, HSHAPE, handlePart, handleIcon, KERF, MINC, params, fingers, plain, panel, strip, tabsFor, divPos, maxDiv, evenFr, buildParts, lidArea, DR, chestMinH, comboMinH, UPMIN, minH, geom, cparams, chestParts, comboParams, comboParts, facesOf, clean, pathBox, layoutText, rectBox, EMPTY, ANCHORS, placeText, topText, FACES, ancOf, flipPt, mirrorPt, mirR, model, bottomFree};
}
const G0 = make(Object.assign({}, DEF));
/* a state from outside → a valid state (unknown keys dropped, numbers clamped to the builder's limits, 3 mm plywood) */
function state(o){
  const s = JSON.parse(JSON.stringify(DEF)); o = o && typeof o === "object" ? o : {};
  const pick = (k, list) => { if(list.includes(o[k])) s[k] = o[k]; };
  pick("type", ["lid", "chest", "combo"]); pick("form", ["sq", "rect"]); pick("wood", Object.keys(WOODS)); pick("pat", G0.PATTERNS);
  pick("font", Object.keys(FONTS)); pick("handle", G0.HANDLES); pick("top", TOPS); pick("feet", G0.FEET);
  if((s.type === "combo" ? [1, 2] : [2, 3]).includes(+o.drawers)) s.drawers = +o.drawers; else if(s.type === "combo") s.drawers = 1;
  const num = (k, a, b) => { const v = Math.round(+o[k]); if(isFinite(v)) s[k] = Math.max(a, Math.min(b, v)); };
  num("W", LIM.W[0], SPEC_MAX[0]); num("D", LIM.D[0], s.form === "sq" ? SPEC_MAX[0] : SPEC_MAX[1]); num("H", LIM.H[0], LIM.H[1]);
  if(s.form === "sq") s.D = s.W;
  if(s.type === "chest") s.H = Math.max(s.H, G0.chestMinH(s.drawers, 3));
  if(s.type === "combo"){ s.H = Math.max(s.H, G0.comboMinH(s.drawers, 3)); num("up", 0, 130); }
  s.t = 3; num("rd", 0, 2);
  if(typeof o.text === "string") s.text = o.text.replace(/[\u0000-\u001f<>]/g, "").slice(0, MAX_CHARS);
  if(Array.isArray(o.faces)) s.faces = o.faces.filter(f => G0.FACES.includes(f) && (f !== "drawer" || s.type === "combo")).filter((f, i, a) => a.indexOf(f) === i);
  s.act = G0.FACES.includes(o.act) ? o.act : s.faces[0] || null;
  if(o.anc && typeof o.anc === "object") for(const f of G0.FACES) if(G0.ANCHORS.includes(o.anc[f])) s.anc[f] = o.anc[f];
  const fr = a => Array.isArray(a) ? a.map(Number).filter(v => v > 0 && v < 1).sort((x, y) => x - y).slice(0, 6) : [];
  num("fh", 10, 40); if(s.type === "chest") s.top = "one";
  if(Array.isArray(o.cut)) s.cut = o.cut.filter(k => /^[vh]\d:\d$/.test(k)).filter((k, i, a) => a.indexOf(k) === i);
  s.dv = s.type !== "chest" ? fr(o.dv) : []; s.dh = s.type !== "chest" ? fr(o.dh) : [];
  return s;
}
/* the model of a state; font = an opentype font or null (no letters) */
function model(st, font){ return make(st).model(font); }
window.KDBox = {TOPS, make, state, model, DEF, LIM, SPEC_MAX, MAX_CHARS, FONTS, WOODS, loadFont, loadImg, G:G0};
})();
