/* Bow figures and stern ornaments of the ships (kd-ship.js), drawn as carvings (owner, Dec 22 2026: «если это дракон, то это было
   похоже на дракона… иллюстрации красивее, профессиональные»). Each figure is a THREE-LAYER RELIEF:
     mid    outlines of the middle layer (part of the keel): the whole silhouette with mane, horns, teeth, tongue
     side   outlines of the two outer layers: the face, the neck; smaller, so the mane and the teeth stand back
     marks  engraving of the outer layers
   +x = away from the ship, y = 0 at the underside of the deck, y up, mm on a ship 280 mm long. */
(function(root){
"use strict";
const PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, R = (n, f) => Array.from({length:n}, (_, i) => f(i));
/* an SVG-like path (absolute M L C Q Z) → points */
function path(d, n){ const T = d.match(/[MLCQZ]|-?\d*\.?\d+/g), o = []; let i = 0, c = "", x = 0, y = 0; n = n || 9; const N = () => +T[i++];
  while(i < T.length){ if(/[A-Z]/.test(T[i])) c = T[i++]; if(c === "Z") continue;
    if(c === "M" || c === "L"){ x = N(); y = N(); o.push([x, y]); if(c === "M") c = "L"; }
    else if(c === "C"){ const a = [x, y, N(), N(), N(), N(), N(), N()]; for(let k = 1; k <= n; k++){ const t = k / n, u = 1 - t; o.push([u*u*u*a[0] + 3*u*u*t*a[2] + 3*u*t*t*a[4] + t*t*t*a[6], u*u*u*a[1] + 3*u*u*t*a[3] + 3*u*t*t*a[5] + t*t*t*a[7]]); } x = a[6]; y = a[7]; }
    else if(c === "Q"){ const a = [x, y, N(), N(), N(), N()]; for(let k = 1; k <= n; k++){ const t = k / n, u = 1 - t; o.push([u*u*a[0] + 2*u*t*a[2] + t*t*a[4], u*u*a[1] + 2*u*t*a[3] + t*t*a[5]]); } x = a[4]; y = a[5]; } }
  return o; }
/* a smooth curve through points [x, y, w] (Catmull-Rom), and a ribbon of changing width along it */
function curve(P, n){ n = n || 8; const o = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))]; for(let i = 0; i < P.length - 1; i++) for(let k = 0; k < n; k++){ const t = k / n, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } o.push(P[P.length - 1].slice()); return o; }
function frame(P, n){ const c = curve(P, n); return c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return {x:p[0], y:p[1], w:p[2] || 0, nx:-(b[1] - a[1]) / l, ny:(b[0] - a[0]) / l}; }); }   /* n = to the left (the back of the neck) */
const ribbon = (P, n) => { const f = frame(P, n); return [...f.map(p => [p.x + p.nx * p.w / 2, p.y + p.ny * p.w / 2]), ...f.slice().reverse().map(p => [p.x - p.nx * p.w / 2, p.y - p.ny * p.w / 2])]; };
/* a point of the ribbon: k = 0..1 along, u = −1 (front) … 1 (back) */
const on = (P, k, u) => { const f = frame(P, 10), j = Math.max(0, Math.min(f.length - 1.001, k * (f.length - 1))), i = Math.floor(j), q = f[i + 1], a = f[i], p = {}; ["x", "y", "w", "nx", "ny"].forEach(m => p[m] = lerp(a[m], q[m], j - i)); return [p.x + p.nx * u * p.w / 2, p.y + p.ny * u * p.w / 2]; };
/* engraving like a woodcut (owner, Dec 22: thin even lines look «нарисовано от руки»): every stroke is a solid shape that swells in the
   middle and runs out to a point; `line` keeps an even line (rings, bands) */
const brush = (pts, lw, full) => { const c = pts.length > 9 ? pts : curve(pts, Math.max(3, Math.round(18 / pts.length))), n = c.length - 1, A = [], B = [], len = c.reduce((q, p, i) => i ? q + Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) : 0, 0); lw = Math.min(lw || .5, .1 + len * .035);   /* a short stroke is a thin one */
   c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / n, w = lw * (full || 1.15) * Math.pow(Math.sin(PI * Math.min(1, .04 + t * .94)), .7) + .06, x = -(b[1] - a[1]) / l * w, y = (b[0] - a[0]) / l * w; A.push([p[0] + x, p[1] + y]); B.push([p[0] - x, p[1] - y]); }); return {k:"poly", pts:[...A, ...B.reverse()], fill:true}; };
const line = brush, even = (pts, lw) => ({k:"line", pts, lw:lw || .5}), ink = pts => ({k:"poly", pts, fill:true}), dot = (x, y, r) => ({k:"circle", x, y, r, fill:true}), ringM = (x, y, r) => ({k:"circle", x, y, r});
const spiral = (x, y, r, turns, a0, dir) => R(Math.round(turns * 18) + 1, i => { const a = a0 + (dir || 1) * i / 18 * 2 * PI, q = r * (1 - i / (turns * 18) * .86); return [x + q * Math.cos(a), y + q * Math.sin(a)]; });
/* a lock of a mane: root point, direction, length, width at the root, bend */
function lock(x, y, ang, len, w, bend){ const b = bend || .7, c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], L = len, H = w / 2;
  return [at(-w * .5, -H), ...R(8, i => { const t = (i + 1) / 8; return at(L * t, -H * (1 - t) * 1.25 + b * L * .42 * t * t); }), ...R(8, i => { const t = 1 - (i + 1) / 8; return at(L * t, H * (1 - t) + b * L * .42 * t * t); }), at(-w * .5, H)]; }
const disc = (x, y, r) => R(26, i => [x + r * Math.cos(i / 13 * PI), y + r * Math.sin(i / 13 * PI)]);
/* the round eye of a scroll */
const eye = (x, y, r) => [ringM(x, y, r * .66), dot(x, y, r * .24)];
/* rows of scales inside a ribbon */
const scales = (P, k0, k1, rows, cols, u0, u1) => R(rows, r => R(cols - (r % 2), c => { const k = lerp(k0, k1, r / Math.max(1, rows - 1)), dk = (k1 - k0) / rows * .74, m = lerp(u0, u1, (c + .5 + (r % 2) * .5) / cols), h = (u1 - u0) / cols / 2 * .97, q = (i, d) => { const a = PI * i / 12; return on(P, Math.min(1, Math.max(0, k - dk * d * Math.pow(Math.sin(a), .8) + dk * .5)), m - h * Math.cos(a)); };
    return [ink([...R(13, i => q(i, 1)), ...R(13, i => q(12 - i, .7))]), brush([on(P, Math.min(1, k + dk * .75), m), on(P, k - dk * .2, m)], .3)]; })).flat(2);
/* shading: short strokes from one edge of a ribbon inwards */
const hatch = (P, k0, k1, n, u0, u1, lw) => R(n, i => { const k = lerp(k0, k1, i / (n - 1)), v = u0 + (u1 - u0) * (.72 + .28 * Math.sin(i * 2.1)); return brush([on(P, k, u0), on(P, Math.max(0, k - .012), lerp(u0, v, .5)), on(P, Math.max(0, k - .03), v)], lw || .42, 1.25); });
/* the belly plates of a neck: a line along the front and short bars */
const plates = (P, k0, k1, n, u) => [brush(R(24, i => on(P, lerp(k0, k1, i / 23), u)), .75), ...R(n, i => { const k = lerp(k0, k1, (i + .5) / n), d = (k1 - k0) / n * .36, q = (j, e) => on(P, Math.max(0, k - .014 * j + e), lerp(u - .06, -.9, j / 5)); return ink([...R(6, j => q(j, 0)), ...R(5, j => q(4 - j, d * (4 - j) / 5))]); })];

/* lean a figure forward (shear), so that its horns and mane do not reach over the deck */
const lean = (f, k) => { const T = p => p.map(([x, y]) => [x + k * Math.max(0, y), y]); return {mid:f.mid.map(T), side:f.side.map(T), marks:f.marks.map(m => Object.assign({}, m, m.pts ? {pts:T(m.pts)} : {x:m.x + k * Math.max(0, m.y)}))}; };
const FIG = {};
FIG.dragon = () => { const f = dragon(); return lean(f, .13); };
function dragon(){
  const N = [[0, -5, 17], [6, 10, 17.5], [12, 25, 17], [12.5, 40, 15.5], [8, 53, 15], [8, 65, 16.5], [14, 74, 19]];
  const upper = "M3 66 C-1 76 3 86 12 89 C16 90.5 20 93.5 25 92.5 C29 91.5 30 88 34 87 C39 86 43 88 47 90 C52 91.5 57 88 57.5 83 C58 79 55 76.5 51.5 76.5 ";
  const teethU = "L49.5 69.5 L46 75.5 L42.5 74.8 L40.5 70 L37.5 73.6 L34.5 72.6 L32.5 68.6 L30 71 C27 69.5 25.5 67.5 24.5 65 ", lipU = "C44 76 35 74 30 71 C27 69.5 25.5 67.5 24.5 65 ";
  const teethL = "L30 61 L33.5 64.8 L35 58.8 L38.5 57 L42 62.6 L43.6 55.8 ", lipL = "C31 60 37 57.5 43.6 55.8 ";
  const jaw = "C47 55.6 49.5 54 48.5 51 C47 47.5 41 47.2 36 48.4 C31 49.6 27 51.5 23 51 C19 50.4 17 47 17 43 L3 50 Z";
  const back = R(7, i => { const p = on(N, .24 + i * .108, .6); return lock(p[0], p[1], 2.5 + i * .09, 14.5 - i * .25, 11, -.62); });
  return {mid:[ribbon(N), path(upper + teethU + teethL + jaw), ...back,
      path("M9 82 C2 88 -7 90 -17 87 C-13 94 -3 99 7 97 C13 96 17 92 18 88 Z"), path("M4 74 C-3 78 -9 78 -16 75 C-13 70 -6 65 4 66 Z"),
      path("M23 64 C32 69 38 64.5 45 66 C49 67 51 69 54.5 69.5 C52.6 66.6 53 65 55.5 62 C50.5 62.4 48 60.4 44 60 C37 59.4 31 60.5 23 59.4 Z"), path("M39 49 C38.5 43 36 40 31 37.5 C31 42 29.5 45 27.5 51 Z")],
    side:[ribbon(N), path(upper + lipU + lipL + jaw), path("M10 81 C5 86 -2 87.5 -9 85.5 C-5 91.5 3 95 9.5 93 C14 91.5 17 89 18 87 Z")],
    marks:[ink(path("M19.5 85.5 C24 87.6 29 86.6 33 83 C29.5 84 24.5 84 20.5 82.4 Z")), line(path("M20.5 81.8 C23 78.4 28.4 78.4 31 82"), .6), dot(26.2, 81.6, 1.55),
      line(path("M31.5 79.5 C36 82.5 41 83.6 46 83.2"), .5), line(path("M35 85.2 C36.4 83.8 36.6 82.6 36.2 81.4"), .45), line(path("M39 86 C40.4 84.8 40.8 83.8 40.6 82.6"), .45), line(path("M43 87 C44.2 86 44.6 85 44.4 84"), .45),
      line(spiral(51.6, 84.4, 3.3, 1.35, 2.6, -1), .6), line(path("M53 78.8 C46 78.6 36 77 30.6 74 C27.4 72 25.4 70 24 67.4"), .6), line(path("M26 58.4 C32 56.6 38 54.4 45 53.4"), .5), line(path("M24.5 64 C22 60.5 22 57 23.6 54.4"), .55),
      line(spiral(13.2, 71.6, 6.2, 1.8, .7, 1), .65), line(path("M9 80.4 C14 80.8 17.6 78.4 19.4 74.8"), .5), line(path("M14 89 C9 91 3 91 -3 88.6"), .5), line(path("M12 86.6 C8 88.4 4 88.6 .6 87.4"), .4),
      ...hatch(N, .8, .97, 6, .9, .2), ...R(6, i => brush([[27 + i * 3, 51 + i * .1], [28.6 + i * 3, 52.4 + i * .2], [30.6 + i * 3, 53.2 + i * .35]], .4)), ...R(5, i => brush([[12.4 + i * 1.8, 87.9 - i * .3], [13.6 + i * 1.8, 85.6 - i * .3], [15.6 + i * 1.6, 83.8 - i * .4]], .42)), ink(path("M30 71 C27.5 69.6 25.6 67.6 24.6 65 C24.2 62.6 26.6 61 30 60.4 C27.4 63 27.8 67.4 30 71 Z")), ...plates(N, .1, .72, 13, -.38), ...scales(N, .14, .74, 9, 2, -.3, .92)]};
}

FIG.swan = () => {
  const N = [[1, -6, 19], [8, 6, 19], [13.5, 18, 15], [12, 31, 11], [6, 43, 9.5], [4, 55, 9.5], [9, 65, 10.5], [16, 69, 12]];
  const head = path("M9 65 C9 72 15 77 22 76.5 C27 76 30 73 33 70.5 C38 68.6 44 66.6 49 63 C51 61.4 50 59 47.4 59 C41 59.4 35 61 30 61.4 C25 61.6 21 60.6 18 62 Z");
  const crown = path("M12.5 73 L9.5 85 L15 80.5 L18.5 89 L22 81 L28 85.5 L26.5 73.5 Z");
  const plume = [[2, 6, 2.55, 15], [7, 15, 2.3, 16], [10, 24, 2.15, 14]].map(([x, y, a, l]) => lock(x, y, a, l, 11, -.5));
  return lean({mid:[ribbon(N), head, crown, ...plume], side:[ribbon(N), head],
    marks:[ink(path("M29.6 71.6 C31.6 68 31.6 65 30 62.2 C27.6 64.6 26 67 24.6 69 C26.4 69.4 28 70.4 29.6 71.6 Z")), dot(21.4, 70.2, 1.5), line(path("M18.4 72.4 C20.4 73.6 22.8 73.4 24.4 72"), .5), line(path("M31.4 65 C37 64.4 43 62.8 48.4 60.8"), .55), dot(36, 67.2, .7),
      line(path("M13 66.6 C15.6 64.6 18 64.2 20 64.8"), .4),
      ...scales(N, .07, .34, 5, 3, -.92, .92),
      ...hatch(N, .4, .84, 20, .9, -.35)]}, .1);
};
FIG.horse = () => {
  const N = [[0, -6, 19], [5, 8, 21], [8, 22, 21], [12, 36, 20], [18, 49, 19]];
  const head = path("M10 52 C10 62 15 68.5 22 69 C28 69.2 32 65 35 60 C39 53.4 44 47 50 41 C54.6 36.4 55 31 51.4 28.6 C49 27 46 27.4 44.4 29.4 C42.4 27.4 38 27.6 36.6 31 C35.4 34.6 32 37.4 28 38 C22 39 17 42 14 46 Z");
  const ear = path("M15.5 65 C13.5 72 15 79 19.5 84 C23.6 79 25.6 73 25 66.5 Z"), ear2 = path("M22 66 C22 73 24.6 78 29 81.5 C31 76 31 70 29 65 Z");
  const mane = R(8, i => { const y = 63 - i * 7.6, k = i / 7; return lock(lerp(13, -1.5, k) + 2, y, 2.72 + k * .2, 15.5 - k * 2, 11.5, .5); });
  return lean({mid:[ribbon(N), head, ear, ear2, ...mane, lock(24, 68, .12, 13, 8, -.75)], side:[ribbon(N), head, ear],
    marks:[ink(path("M27.6 58.6 C29.6 61.4 33 61 34.6 57.8 C32.4 56.4 29.4 56.4 27.6 58.6 Z")), line(path("M26 60.6 C28.6 63.8 32.6 63.4 35 60.2"), .6), line(path("M27.6 56.4 C30 54.8 32.6 54.8 34 55.6"), .4), ink(path("M48.6 37 C51 37 52.4 34.8 51.6 32.8 C50 33 48.4 34.6 48.6 37 Z")), line(path("M45 30 C43 32 41 33.4 38.4 33.8"), .6),
      line(path("M17 44 C17 53 25 57 31 50 C33.4 47 33.8 43 32 39"), .55), line(path("M18.4 68.6 C17.6 73 18.2 77 19.6 80 C21.4 76.4 22 72.4 21.6 69"), .5),
      line(path("M44 47.6 C40.6 44.6 37 40 35.4 34.6"), .6), line(path("M42.2 49.8 C38.6 46.6 35 41.6 33.4 36.6"), .6), line(path("M20.6 67.6 C24 60 28 52 33.6 40.4"), .6), line(path("M23.4 68 C26.4 60.6 30.4 53 35.4 43.6"), .6), ringM(34.8, 42, 2), dot(34.8, 42, .8),
      ...R(7, i => { const a = on(N, .92 - i * .13, .9), b = on(N, .8 - i * .13, .05); return line(path(`M${a[0]} ${a[1]} C${a[0] + 4} ${a[1] - 1} ${b[0] + 1} ${b[1] + 5} ${b[0]} ${b[1]}`), .5); }),
      ...hatch(N, .24, .8, 16, -.95, .1), ...R(6, i => brush([[20 + i * 2, 42.6 + i * .2], [20.4 + i * 1.9, 46 + i * .3], [22 + i * 1.6, 48.6 + i * .2]], .42)), ...R(5, i => brush([[46.4 - i * 1.6, 42.6 + i * 1.9], [44.6 - i * 1.5, 41.4 + i * 1.8], [43.4 - i * 1.3, 40 + i * 1.6]], .36)), line(R(9, i => on(N, .13 + .02 * Math.sin(PI * i / 8), -.95 + i * .235)), .6), line(R(9, i => on(N, .07 + .02 * Math.sin(PI * i / 8), -.95 + i * .235)), .6)]}, .13);
};
FIG.dolphin = () => {
  const body = path("M-8.4 -6 C-7 10 -1 28 12 39.5 C19 46 29 50 38 47.6 C43.6 46 45.6 42.6 50 41.6 C54 40.8 58.4 40.4 59.6 38.4 C60.6 36.4 58 35.2 55 35.2 C50 35.2 45.6 35 42 33.6 C33 30 26 21 21.4 10.6 C18.6 4 14 -4 9 -8 Z");
  const fin = path("M5 31 C2 40 -3 46.5 -8 50 C2 51.6 13 49 19 43 Z"), pec = path("M25 20 C31 15 35.6 8 36.6 0 C28 2 20.6 7 18.4 13.6 Z");
  const wave = [[4, 4, 0.5, 15], [2, -3, .1, 19]].map(([x, y, a, l]) => lock(x + 6, y, a, l, 11, .7));
  return {mid:[body, fin, pec, ...wave], side:[body, pec],
    marks:[dot(41, 41.2, 1.5), line(path("M38.4 43.4 C40.6 44.6 43 44 44.4 42"), .5), line(path("M58.4 37.8 C52 38 46 38 41.4 36.2 C39.6 35.4 38.4 36 37.6 37.4"), .6), line(path("M37 34 C27 29 19 19 14.4 8 C12.4 3 10 -2 7 -5"), .6), ink(path("M35.4 37.2 C25 33 16 22 10.6 9 C8.8 5 7.6 1.6 6.4 -1.6 C8.6 1.6 10.8 5 13 9.4 C19 21 26.4 30.6 35.4 37.2 Z")), line(path("M31 41.6 C20 37 9 25 3.6 10"), .5),
      line(path("M23.4 17 C28 13.6 31.6 9 33.6 3.8"), .45), line(path("M21 14.4 C25 11 28.6 7.6 31 4"), .4)]};
};
/* the scroll of a ship's stem (a fiddlehead) with acanthus leaves */
FIG.plain = () => {
  const N = [[0, -6, 18], [2, 6, 17.5], [6, 18, 15], [13, 28, 12.5], [23, 31, 11], [29.5, 24, 9.5], [24.5, 17.5, 9]];
  return {mid:[ribbon(N, 10), lock(4, 12, 2.0, 15, 10, -.6), lock(9, 22, 1.75, 15, 10, -.6), lock(17, 30, 1.35, 13.5, 9.5, -.6), lock(8, 0, .35, 13, 9, .7), disc(23, 18.6, 6.6)], side:[ribbon(N, 10), disc(23, 18.6, 6.6)],
    marks:[line(R(40, i => on(N, .04 + i * .0205, .55)), .55), line(R(40, i => on(N, .04 + i * .0205, -.55)), .55), ...eye(23, 18.6, 6.6),
      ...R(7, i => { const k = .1 + i * .11; return line([on(N, k, -.4), on(N, k + .05, 0), on(N, k, .4)], .5); })]};
};
const SPRIT = [[-7, 9, 10], [20, 22, 9.5], [44, 32.6, 8.4], [66, 42, 7]];
const spritMarks = () => [brush(R(14, i => on(SPRIT, .26 + i * .018, -.45)), .5), brush(R(14, i => on(SPRIT, .26 + i * .018, .25)), .35), brush(R(14, i => on(SPRIT, .59 + i * .017, -.4)), .5), brush(R(14, i => on(SPRIT, .59 + i * .017, .3)), .35), ...[.2, .235, .52, .555, .84, .87].map(k => even([on(SPRIT, k, .82), on(SPRIT, k, -.82)], .65))], spritSide = ribbon(SPRIT.slice(0, 3));
/* bowsprit with a carved beakhead */
FIG.spear = () => {
  const N = [[1, -12, 19], [11, -7, 16], [21, 2, 12.5], [30, 11, 10.5], [40, 13.5, 9.5], [45, 7, 8.5], [40, 2.4, 8]];
  return {mid:[ribbon(SPRIT), path("M-6 -6 L-6 10 L24 24 L30 12 L14 -6 Z"), ribbon(N, 10), lock(10, -12, -.5, 13, 9, .75), lock(20, -4, -.35, 13, 9, .75), lock(30, 5, -.5, 10.5, 8, .7), disc(38.6, 3.2, 5.8)], side:[spritSide, path("M-6 -6 L-6 9 L20 21 L27 11 L13 -5 Z"), ribbon(N, 10), disc(38.6, 3.2, 5.8)],
    marks:[...spritMarks(), line(R(40, i => on(N, .05 + i * .02, .55)), .55), line(R(40, i => on(N, .05 + i * .02, -.55)), .55), ...eye(38.6, 3.2, 5.8), ...R(6, i => { const k = .1 + i * .115; return line([on(N, k, -.4), on(N, k + .05, 0), on(N, k, .4)], .5); }),
      line(path("M2 4 C6 8 12 12 18 13.6 C15 9 11 5 6 2.6 C4 1.8 2.4 2.4 2 4"), .5), line(path("M4.6 4.6 C8.6 7 12.6 10 16.2 12.6"), .4)]};
};
FIG.lion = () => {
  const N = [[1, -7, 20], [6, 8, 24], [10, 22, 27], [14, 36, 28]], c = [19, 49], K = 1.16, at = p => p.map(([x, y]) => [c[0] + (x - 17) * K, c[1] + (y + 2) * K]), pp = d => at(path(d));
  const ring = (r, w, l, A) => A.map(([a, b]) => lock(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), a + (b < 0 ? .3 : -.3), l, w, b));
  const face = pp("M12 14 C17 18.4 26 17.6 30.6 12.4 C33 9.6 38 8.6 42 7 C45.6 5.4 46 2 44.6 -.4 C44 -2 44.4 -4.6 42 -6.4 C40.4 -7.4 39 -6.6 38 -5.6 L36.6 -9.4 L34 -5.8 C31 -6 29 -7.6 28 -9.6 C30 -10.8 32.4 -11.2 34.4 -11 L36 -7.8 L38.4 -11.8 C40 -15 37.4 -18.6 33 -19 C27 -19.6 18 -18 12 -13 Z");
  const ear = pp("M11 11 C7.6 15.6 7.6 21 12 24 C17.4 22.6 20 18 18.6 12.6 Z"), crown = pp("M17.6 14 L15.4 26.5 L20.6 22 L24.4 30 L28 21.6 L33.6 25.4 L31.6 11 Z");
  const M1 = [[1.95, .55], [2.35, .55], [2.75, .55], [3.15, .55], [3.55, .55], [3.95, .5], [4.35, .5], [4.75, .5], [5.15, .45]];
  const chest = [[7.5, 23, 4.15], [16.5, 22.5, 4.5], [9.5, 10.5, 4.35]].map(([x, y, a]) => lock(x, y, a, 13, 10, .5));
  return lean({mid:[ribbon(N), disc(c[0], c[1], 19), face, ear, crown, ...ring(17, 12, 16, M1), lock(18, 18, -.35, 14, 10, .5), lock(20, 28, -.3, 14, 10, .5)], side:[ribbon(N), disc(c[0], c[1], 17), face, ear, ...ring(15, 11, 11.5, M1.map(([a, b]) => [a + .16, b]))],
    marks:[ink(pp("M27.4 8 C29.4 10.4 33 9.8 34.6 6.8 C32 5.4 29 5.8 27.4 8 Z")), line(pp("M24.6 9.6 C28 13.6 33 12.4 36.4 8.4"), .8), ink(pp("M40 7.2 C43 6.6 45.6 4.4 45 1.6 C42.4 1.6 40 4 40 7.2 Z")), line(pp("M43.6 1.6 C41.6 -1.6 38 -3.2 34 -3.6 C30.4 -4 27.4 -6.4 26 -9.4"), .65), line(pp("M27 -13 C31 -14.8 34.6 -15.2 38 -14.6"), .5), line(pp("M30 4.6 C33.6 4.8 36.6 4.4 39 3"), .4),
      ...at([[37, 1], [39.4, -.6], [35.4, -1.2], [34, 1.6], [41.6, -3]]).map(([x, y]) => dot(x, y, .5)), line(pp("M11.6 13.4 C10.4 17 10.8 20 12.6 21.6 C15 20.2 16.4 17.4 16 13.8"), .55), line(pp("M22.6 6 C19.6 0 20 -8 25 -14.6"), .6),
      ...R(9, i => { const a = lerp(2.0, 5.1, i / 8), q = (r, d) => [c[0] + r * Math.cos(a + d), c[1] + r * Math.sin(a + d)]; return line(curve([q(6.5, .12), q(11, .03), q(16, 0), q(20.5, .1)], 5), .55); }), ...R(8, i => { const a = lerp(2.19, 4.9, i / 7), q = (r, d) => [c[0] + r * Math.cos(a + d), c[1] + r * Math.sin(a + d)]; return line(curve([q(10, .08), q(14, .02), q(17.5, .04)], 5), .42); }),
      ...chest.map(l => line(l.slice(1, -1), .5))]}, .06);
};
FIG.eagle = () => {
  const head = path("M-6 -22 L-6 9 C1 14 9 18 18 17.6 C24 17.4 28.6 15 32 11.6 C39 12 46.4 8.6 48.6 1.6 C49.8 -2.4 48.8 -6.6 46.4 -9.4 C46 -5 43 -2.6 38 -2.8 C35 -3 32.6 -3.6 30.8 -4.4 C34 -7 38.4 -8 42 -7 C40.6 -10.6 35.6 -12.4 30 -11 C27 -14.6 24 -19 18.6 -23.6 C12 -27 2 -26 -6 -22 Z");
  const ruff = [[28, -8, -1.0, 12], [24, -13, -.95, 13.5], [18, -17, -1.0, 14], [11, -19, -1.1, 12]].map(([x, y, a, l]) => lock(x, y, a, l, 10.5, -.5));
  const crest = [[14, 15, 2.25, 12], [6, 12, 2.45, 11]].map(([x, y, a, l]) => lock(x, y, a, l, 9.5, .5));
  const fe = (x, y, a, l) => { const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return [line([at(0, 1.7), at(l * .6, 1.5), at(l, 0), at(l * .6, -1.5), at(0, -1.7)], .45), line([at(l * .15, 0), at(l * .85, 0)], .35)]; };
  return {mid:[ribbon(SPRIT), head, ...ruff, ...crest], side:[spritSide, head],
    marks:[...spritMarks(), dot(28, 5.6, 1.7), line(path("M24.6 5.4 C26 8.4 30 8.6 32 5.4 C30 2.8 26.6 2.8 24.6 5.4"), .5), ink(path("M23.4 8.8 C27.4 11.2 32 9.8 34.6 6.4 C31 7.6 27.4 8 23.4 8.8 Z")), line(path("M34.6 10.8 C33 7.6 33 3 34.4 -1.8"), .6), line(path("M34.4 -1.2 C38.4 -.4 43 -1.4 46.6 -4.6"), .55), ...R(5, i => brush([[36.6 + i * 2.1, 9.6 - i * .5], [36.4 + i * 1.9, 8.4 - i * .5], [36.8 + i * 1.6, 7 - i * .4]], .34)), ink(path("M37.4 5.6 C39 6.2 40.4 5.8 41 4.6 C39.8 4 38.2 4.2 37.4 5.6 Z")), line(path("M30.4 -4.6 C27.6 -4.4 25.4 -2.6 24.6 .4"), .5),
      ...[[18, 8, -2.5], [20, 1, -2.2], [12, 11, -2.7], [13, 3, -2.4], [21, -7, -1.9], [14, -5, -2.1], [6, 7, -2.7], [6, -2, -2.4], [17, -14, -1.7], [8, -11, -2], [0, 4, -2.4], [0, -7, -2.2]].map(([x, y, a]) => fe(x, y, a, 7.5)).flat()]};
};
FIG.skull = () => {
  const dome = path("M-6 -14 L-6 9 L6 15 C12 21 26 21.6 33 14.6 C36.4 11 37 7 36.4 4 C38 2 38.6 -.4 37.4 -2.4 L40 -6 C41 -8 40 -9.4 38.4 -10 L38 -13 C38.6 -17 37 -20.6 32 -21 C27 -21.2 22 -19.4 19 -15.4 C14 -18 6 -20 0 -19 Z");
  const tails = [lock(6, 6, 2.75, 14, 10, .7), lock(5, 1, 3.3, 12.5, 9, .7)];
  return {mid:[ribbon(SPRIT), dome, ...tails, lock(22, -17, -1.2, 9, 9, .4), lock(12, -16, -1.5, 10, 9, -.4)], side:[spritSide, dome],
    marks:[...spritMarks(), ink(path("M25 1.6 C25 5.6 30 6.8 33 4.6 C35 3 34.8 -.8 32.6 -2.8 C30 -5 25.6 -3 25 1.6 Z")), ink(path("M36 -.6 C34.6 -3 34 -5 34.4 -6.6 C36 -6.6 37.2 -5.6 37.4 -4 Z")), line(path("M22 -4 C26 -7 30 -8.4 33.6 -9.6"), .55), line(path("M24 -12.6 C29 -13.2 34 -13 38 -12"), .6), ...R(8, i => brush([[8 + i * 1.5, -14.6 + i * .2], [9 + i * 1.4, -12 + i * .3], [11 + i * 1.2, -9.6 + i * .3]], .42)), ...R(6, i => brush([[30.4 - i * 1.6, -20 + i * .3], [30 - i * 1.4, -18.6 + i * .3], [30.2 - i * 1.2, -17 + i * .2]], .4)), line(path("M20 -7 C20.6 -10 21.4 -12.6 22.4 -15"), .5),
      ...[27, 29.8, 32.6, 35.4].map((x, i) => line([[x, -9.4 - i * .1], [x + .2, -15.6]], .55)), line(path("M4 8.4 C14 11 26 11.4 36 8"), .7), line(path("M4 6 C14 8.4 24 8.8 35.6 5.6"), .5), ...[[12, 14.4], [20, 15.8], [28, 14.2]].map(([x, y]) => ringM(x, y, 1.3)), line(path("M8 -2 C11 -1 13 -4 16 -3.4 C17.6 -5 17 -7 18 -8.6"), .45)]};
};
/* a trireme's bronze ram with three blades, and the stem that curls forward like a horn */
FIG.ram = () => {
  const N = [[0, -8, 19], [4, 6, 16.5], [11, 20, 13], [15, 34, 10.5], [11, 46, 9.5], [3, 49, 9], [1, 43, 8]];
  const blade = (y, x, h) => path(`M-4 ${y + h} L${x - 7} ${y + h * .8} L${x} ${y + h * .55} L${x} ${y - h * .55} L${x - 7} ${y - h * .8} L-4 ${y - h} Z`);
  const boss = path("M-6 -2 C6 -3 18 -6 30 -7.4 L34 -8 L34 -24.6 L30 -25 C20 -25 10 -22 2 -17 L-6 -12 Z");
  return {mid:[ribbon(N, 10), boss, blade(-10, 49, 2.9), blade(-16.4, 55, 2.9), blade(-22.8, 49, 2.7), lock(10, 14, -.05, 13, 9.5, .7), lock(14, 26, .1, 12, 9, .7), disc(2.4, 42.6, 6)], side:[ribbon(N, 10), boss, disc(2.4, 42.6, 6)],
    marks:[line(R(40, i => on(N, .1 + i * .0185, .5)), .55), line(R(40, i => on(N, .1 + i * .0185, -.5)), .55), ...eye(2.4, 42.6, 6), ...R(7, i => { const k = .2 + i * .095; return line([on(N, k, -.34), on(N, k + .04, 0), on(N, k, .34)], .5); }),
      even([[31, -9], [31, -23.6]], .8), even([[28.6, -8.8], [28.6, -23.8]], .8), ...R(6, i => brush([[27, -19 - i * .75], [20 - i, -18.9 - i * .6], [13 + i * 1.6, -18.4 - i * .5]], .4)), line(path("M4 -9 C12 -9.6 20 -11 27 -12"), .6), line(path("M6 -15.6 C12 -16.4 20 -17.4 27 -17.6"), .6), line(path("M4 -12 C12 -12.8 20 -14 27 -14.8"), .45)]};
};
/* the stern of a longship: a curled serpent's tail with a fringe */
FIG.tail = () => {
  const N = [[0, -5, 18], [6, 10, 16.5], [15, 26, 14], [20, 43, 12], [16, 58, 11], [5, 64, 10.5], [-3, 56, 9.5], [2, 47.5, 9]];
  const fr = [[7, 6, -.05], [12, 15, .1], [17.5, 25, .2], [22, 35.5, .4], [23.5, 46, .65], [20.5, 56, 1.0], [12.5, 63, 1.5], [3, 65, 2.05]].map(([x, y, a], i) => lock(x, y, a, 16 - Math.abs(i - 3) * .7, 11, .55));
  return {mid:[ribbon(N, 10), ...fr, disc(1.6, 48.4, 6.6)], side:[ribbon(N, 10), disc(1.6, 48.4, 6.6)],
    marks:[line(R(44, i => on(N, .05 + i * .0188, .45)), .55), ...eye(1.6, 48.4, 6.6), ...scales(N, .1, .84, 12, 2, -.95, .38), ...R(11, i => { const k = .08 + i * .07; return line([on(N, k, .5), on(N, k + .012, .92)], .45); })]};
};
/* the stern of a Greek galley: a fan of feathers (aphlaston) */
FIG.fan = () => {
  const N = [[0, -5, 18], [5, 8, 16.5], [12, 22, 14.5], [15, 34, 13.5]], fz = [.1, .5, .9, 1.3, 1.7, 2.1];
  const F = fz.map((a, i) => lock(15.5 + 6 * Math.cos(a), 36 + 6 * Math.sin(a), a, 24 + i * 1.6, 12, .62)), G = fz.map((a, i) => lock(15.5 + 5 * Math.cos(a), 36 + 5 * Math.sin(a), a, 16 + i, 9.5, .62));
  return {mid:[ribbon(N, 10), ...F], side:[ribbon(N, 10), R(28, i => [15.5 + 9.5 * Math.cos(i / 14 * PI), 36 + 9.5 * Math.sin(i / 14 * PI)]), ...G],
    marks:[ringM(15.5, 36, 6.4), ringM(15.5, 36, 2), dot(15.5, 36, .9), ...R(8, i => { const a = i * PI / 4; return line([[15.5 + 2.6 * Math.cos(a), 36 + 2.6 * Math.sin(a)], [15.5 + 4.2 * Math.cos(a - .28), 36 + 4.2 * Math.sin(a - .28)], [15.5 + 6 * Math.cos(a), 36 + 6 * Math.sin(a)], [15.5 + 4.2 * Math.cos(a + .28), 36 + 4.2 * Math.sin(a + .28)], [15.5 + 2.6 * Math.cos(a), 36 + 2.6 * Math.sin(a)]], .45); }),
      line(R(20, i => on(N, .06 + i * .033, .55)), .55), line(R(20, i => on(N, .06 + i * .033, -.55)), .55), ...R(5, i => { const k = .1 + i * .13; return line([on(N, k, -.4), on(N, k + .06, 0), on(N, k, .4)], .5); })]};
};
/* the carved top of a flat stern (galleon, pirate, caravel…): a scroll on each shoulder, a hollow sweep, a scallop shell in the middle.
   z = half width, y = the shoulder, H = height → {out: points from the right shoulder to the left one, marks(r0): shell ribs, scrolls} */
function taffrail(z, y, H){
  const r = Math.min(z * .17, H * .3), cx = z - r, sx = Math.min(z * .42, H * .8), sy = y + H - sx, half = [[z, y]];
  R(12, i => { const a = -.1 + i / 11 * (PI * .86); half.push([cx + r * Math.cos(a), y + r * .75 + r * Math.sin(a)]); });
  const p = half[half.length - 1], a0 = Math.max(0, Math.asin(Math.max(-1, Math.min(1, (y + H * .3 - sy) / sx)))), e = [sx * Math.cos(a0), sy + sx * Math.sin(a0)];
  R(7, i => { const t = (i + 1) / 8, u = 1 - t, q = [lerp(p[0], e[0], .55), y + H * .06]; half.push([u*u*p[0] + 2*u*t*q[0] + t*t*e[0], u*u*p[1] + 2*u*t*q[1] + t*t*e[1]]); });
  const N = 7, lobe = (PI - 2 * a0) / N, A = R(N * 8 + 1, i => { const a = a0 + (PI - 2 * a0) * i / (N * 8), q = sx * (1 - .1 * (1 - Math.abs(Math.sin(PI * i / 8)))); return [q * Math.cos(a), sy + q * Math.sin(a)]; });
  const out = [...half, ...A, ...half.slice().reverse().map(([a, b]) => [-a, b])];
  return {out, c:[0, sy], R:sx, marks:r0 => [...R(N - 1, i => { const a = a0 + lobe * (i + 1); return brush([[r0 * Math.cos(a), sy + r0 * Math.sin(a)], [(r0 + sx * .86) / 2 * Math.cos(a), sy + (r0 + sx * .86) / 2 * Math.sin(a)], [sx * .84 * Math.cos(a), sy + sx * .84 * Math.sin(a)]], .55); }),
    ...[1, -1].flatMap(g => [brush(spiral(g * cx, y + r * .75, r * .62, 1.4, g > 0 ? PI : 0, -g), .5), brush([[g * (cx - r * .9), y - .6], [g * lerp(cx, sx, .6), y + H * .02], [g * sx * .8, y + H * .16]], .6)])]};
}
root.SHIPFIG = {FIG, path, curve, ribbon, on, lock, spiral, brush, ink, dot, taffrail};
})(typeof window !== "undefined" ? window : globalThis);
