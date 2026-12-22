/* Karlo_design — SHIPS (owner, Dec 22: a longship builder «чтобы можно было масштабировать… добавить ярусы, добавить мачты», ten kinds of
   ships; for now ONLY in the master's lab). Flat plates of 3 mm birch, tabs in closed slots, press fits, no glue.
   Model mm: X along (0 = the aft end of the sides, bow at +X), Y up, Z across (+Z = right side when looking to the bow).
   - KEEL K     one plate with the stem figure and the stern; tabs down into the FLOOR F; slots from the top for the frames.
   - FRAMES R*  cross plates, half-lapped down onto the keel, tabs into the floor and up into the MAIN DECK D1.
   - DECKS      floor, main deck and every tier (D2 …, the fore deck DF) have tabs all along their edges.
   - SIDES      flat facets (the plan of the hull is a polygon), pressed from outside onto the tabs of floor and decks.
   - SHIELDS    pressed onto the same deck tabs (made longer): they lock the sides. OARS / CANNONS: plates across the side in a slot.
   - MAST       two strips cross-halved (a «+»); its foot goes through the deck into notches of the keel and of the frame under it.
   - SQUARE SAIL a real billowed one: two curved ribs between two yards, flat strips pressed on the ribs' teeth.
   - FLAT SAILS (lateen, junk, yacht) are one plate with the fore-and-aft strip of the mast.
   part.seq = the step of the assembly guide (kd-plan.js follows it), model.say[seq] = the name of that step. */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.mech) return;
const M = STM.mech, {circle, rect, rrect, star, smooth} = STM.geo, PI = Math.PI;
const FP = M.FIT_PRESS, FW = M.FIT_PRESS_W, WOOD = M.WOOD;
const H = [-PI / 2, 0, 0], V = [0, PI / 2, 0], B = [0, -PI / 2, 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const shift = (p, x, y) => p.map(q => [q[0] + x, q[1] + y]), mul = (p, k) => p.map(q => [q[0] * k, q[1] * k]);
const range = (n, f) => Array.from({length:n}, (_, i) => f(i));
/* a hole that takes a w × h end of a plate (press fit) */
const slotR = (x, y, w, h) => rect(x + FP, y + FP, w - 2 * FP, h - 2 * FP);
/* a drawn stroke of changing width: [[x, y, width], …] through a smooth curve */
function stroke(P, k){
  const c = [], n = k || 5, at = i => P[clamp(i, 0, P.length - 1)];
  for(let i = 0; i < P.length - 1; i++) for(let j = 0; j < n; j++){ const u = j / n, a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2);
    c.push([0, 1, 2].map(m => .5 * (2 * b[m] + (d[m] - a[m]) * u + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * u * u + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * u * u * u))); }
  c.push(P[P.length - 1]);
  const out = [];
  c.forEach((p, i) => { out.push(circle(p[0], p[1], p[2] / 2, 16)); const q = c[i + 1]; if(!q) return;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;
    out.push([[p[0] + nx * p[2] / 2, p[1] + ny * p[2] / 2], [q[0] + nx * q[2] / 2, q[1] + ny * q[2] / 2], [q[0] - nx * q[2] / 2, q[1] - ny * q[2] / 2], [p[0] - nx * p[2] / 2, p[1] - ny * p[2] / 2]]); });
  return M.union(...out);
}

/* a union that keeps its windows: {outer, holes} (M.union keeps the outline only) */
function unionH(...ps){ const C = root.polygonClipping; if(!C) return {outer:M.union(...ps), holes:[]};
  try{ const r = C.union(...ps.map(q => [[...q, q[0]]])).sort((a, b) => Math.abs(M.area(b[0])) - Math.abs(M.area(a[0])))[0]; return {outer:r[0].slice(0, -1), holes:r.slice(1).map(h => h.slice(0, -1)).filter(h => Math.abs(M.area(h)) > 12)}; }catch(e){ return {outer:M.union(...ps), holes:[]}; } }

/* ---------- figures of the stem and the stern: +x = away from the ship, y = 0 at the underside of the deck (mm at length 280) ---------- */
const FIG = {
  dragon:() => ({shape:M.union(stroke([[0, -4, 17], [3, 12, 15.5], [9, 28, 13], [9, 44, 11.5], [14, 56, 12]]),
      smooth([[7, 48], [6, 60], [-2, 70], [10, 67], [15, 70], [23, 69], [35, 64], [39, 58], [31, 57.5], [25, 56], [33, 52], [35, 47], [26, 47], [18, 46], [13, 43]], 1),
      ...[[1, 22], [3, 33], [2, 44], [4, 54]].map(([x, y]) => [[x + 6, y - 6], [x - 6, y + 5], [x + 6, y + 3]])),
    marks:[{k:"circle", x:19, y:62, r:2}, {k:"circle", x:19, y:62, r:.7, fill:true}, {k:"circle", x:34, y:60.6, r:.7, fill:true},
      ...range(6, i => ({k:"line", pts:[[lerp(4, 9, i / 5) - 2, 6 + i * 7], [lerp(4, 9, i / 5) + 2, 9 + i * 7], [lerp(4, 9, i / 5) + 5, 6.5 + i * 7]], lw:.5}))]}),
  swan:() => ({shape:M.union(stroke([[0, -4, 17], [7, 12, 16], [12, 26, 12], [6, 42, 9.5], [6, 55, 9.5], [14, 62, 11]]),
      smooth([[8, 55], [8, 66], [17, 69.5], [25, 66], [38, 58.5], [36, 56], [25, 57], [17, 54]], 1)),
    marks:[{k:"circle", x:18, y:63.5, r:1.3, fill:true}, {k:"line", pts:[[24, 65.5], [25.5, 57.4]], lw:.6}, {k:"line", pts:[[26, 61], [36, 57.6]], lw:.45},
      ...range(3, i => ({k:"line", pts:[[2 - i, 4 + i * 6], [7, 8 + i * 6], [11, 5 + i * 6]], lw:.5}))]}),
  horse:() => ({shape:M.union(stroke([[0, -4, 17], [4, 14, 17], [8, 30, 16], [11, 46, 14]]),
      smooth([[4, 40], [4, 58], [7, 70], [12, 61], [20, 59], [35, 46], [36, 41], [31, 38], [25, 41], [17, 46], [15, 38]], 1),
      ...[[-1, 20], [0, 31], [0, 42], [1, 53]].map(([x, y]) => [[x + 7, y - 6], [x - 5, y - 2], [x - 2, y + 6], [x + 7, y + 5]])),
    marks:[{k:"circle", x:17, y:54, r:1.4, fill:true}, {k:"circle", x:32, y:43, r:.8, fill:true}, {k:"line", pts:[[29, 40.5], [33, 41]], lw:.5}, {k:"line", pts:[[7, 65], [8.5, 59]], lw:.5},
      ...range(4, i => ({k:"line", pts:[[0, 20 + i * 9], [5, 19 + i * 9], [8, 22 + i * 9]], lw:.5}))]}),
  ram:() => ({shape:M.union(stroke([[0, -6, 17], [4, 10, 14], [11, 24, 10], [9, 38, 8], [2, 44, 7.5]]), stroke([[0, -10, 17], [14, -15, 12], [30, -17, 7]])),
    marks:[{k:"line", pts:[[10, -11], [27, -15.5]], lw:.6}, {k:"line", pts:[[10, -16], [27, -17.5]], lw:.6}, {k:"circle", x:3, y:43.5, r:1.6}]}),
  spear:() => ({shape:M.union(stroke([[0, -6, 17], [2, 8, 16], [6, 18, 13]]), stroke([[-6, 14, 8], [22, 25, 7.5], [58, 40, 6.5]]), smooth([[4, -8], [9, 4], [30, 24], [22, 26], [2, 14]], 1)),
    marks:[{k:"line", pts:[[10, 21.5], [54, 39.5]], lw:.45}, {k:"line", pts:[[6, 2], [20, 19]], lw:.6}, ...range(3, i => ({k:"line", pts:[[26 + i * 9, 23.5 + i * 3.7], [24.4 + i * 9, 29 + i * 3.7]], lw:.8}))]}),
  plain:() => ({shape:stroke([[0, -6, 17], [2, 8, 16], [6, 22, 13], [8, 28, 12]]), marks:[{k:"line", pts:[[-3, 2], [3, 26]], lw:.5}]}),
  tail:() => ({shape:stroke([[0, -4, 17], [7, 13, 14.5], [16, 30, 11.5], [18, 47, 9.5], [9, 59, 8.5], [-1, 53, 8], [1, 42, 7.5], [7, 43, 6.5]], 7),
    marks:[...range(5, i => ({k:"line", pts:[[lerp(0, 13, i / 4), 6 + i * 6], [lerp(5, 18, i / 4), 8 + i * 6]], lw:.5})), {k:"circle", x:7, y:43, r:1.5}]}),
  fan:() => ({shape:M.union(stroke([[0, -4, 17], [6, 12, 14], [12, 26, 11], [12, 36, 9]]), ...[[-1, 58], [7, 62], [15, 61], [22, 56]].map(([x, y]) => stroke([[12, 34, 8], [lerp(12, x, .55), lerp(34, y, .5), 6], [x, y, 5.5]]))),
    marks:[[-1, 58], [7, 62], [15, 61], [22, 56]].map(([x, y]) => ({k:"line", pts:[[12, 36], [lerp(12, x, .55), lerp(34, y, .5)], [lerp(12, x, .92), lerp(34, y, .92)]], lw:.45}))})
};
const figCache = {}, fig = n => figCache[n] || (figCache[n] = (FIG[n] || FIG.plain)());

/* ---------- pictures for sails, flags and shields: polylines round (0, 0), radius 1 ---------- */
const ring = (x, y, r, n) => { const c = circle(x, y, r, n || 28); return [...c, c[0]]; }, close = p => [...p, p[0]];
const EMB = {
  cross:() => [close([[-.22, 1], [.22, 1], [.16, .16], [1, .22], [1, -.22], [.16, -.16], [.22, -1], [-.22, -1], [-.16, -.16], [-1, -.22], [-1, .22], [-.16, .16]])],
  sun:() => [ring(0, 0, .46), ring(0, 0, .34), ...range(12, i => { const a = i * PI / 6, d = .15; return close([[.54 * Math.cos(a - d), .54 * Math.sin(a - d)], [(i % 2 ? .82 : 1) * Math.cos(a), (i % 2 ? .82 : 1) * Math.sin(a)], [.54 * Math.cos(a + d), .54 * Math.sin(a + d)]]); })],
  star:() => [close(star(0, 0, 1, .42, 5)), close(star(0, 0, .72, .3, 5))],
  anchor:() => [ring(0, .8, .17, 18), [[0, .63], [0, -.8]], [[.07, .6], [.07, -.7]], [[-.42, .42], [.42, .42]], range(15, i => { const a = PI * 1.07 + PI * .86 * i / 14; return [.72 * Math.cos(a), -.12 + .72 * Math.sin(a)]; }), close([[-.86, -.18], [-.7, -.5], [-.52, -.22]]), close([[.86, -.18], [.7, -.5], [.52, -.22]])],
  skull:() => [close([...range(17, i => { const a = -.18 * PI + 1.36 * PI * i / 16; return [.62 * Math.cos(a), .3 + .56 * Math.sin(a)]; }), [-.32, -.14], [-.3, -.4], [.3, -.4], [.32, -.14]]), ring(-.24, .24, .16, 16), ring(.24, .24, .16, 16), close([[0, .08], [-.08, -.06], [.08, -.06]]), [[-.12, -.4], [-.12, -.24]], [[0, -.4], [0, -.22]], [[.12, -.4], [.12, -.24]],
    [[-.9, -.5], [.9, -.95]], [[-.9, -.62], [.88, -1.07]], [[.9, -.5], [-.9, -.95]], [[.9, -.62], [-.88, -1.07]]],
  heart:() => [1, .74].map(k => close(range(30, i => { const a = i / 30 * PI * 2; return [k * .062 * 16 * Math.pow(Math.sin(a), 3), k * .062 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) + .1]; }))),
  fish:() => [close([...range(13, i => { const a = PI * i / 12; return [.2 + .62 * Math.cos(a), .4 * Math.sin(a)]; }), [-.95, .36], [-.78, 0], [-.95, -.36], ...range(13, i => { const a = PI + PI * i / 12; return [.2 + .62 * Math.cos(a), .4 * Math.sin(a)]; })]), ring(.52, .1, .06, 10), [[.32, .3], [.24, 0], [.32, -.3]], [[.02, .28], [-.06, 0], [.02, -.28]], [[-.22, .2], [-.28, 0], [-.22, -.2]]],
  wheel:() => [ring(0, 0, .98), ring(0, 0, .74), ...range(8, i => { const a = i * PI / 4; return [[.46 * Math.cos(a), .46 * Math.sin(a)], [.74 * Math.cos(a), .74 * Math.sin(a)]]; })],
  spiral:() => range(3, k => range(12, i => { const a = k * PI * 2 / 3 + i * .19, r = .5 + .42 * i / 11; return [r * Math.cos(a), r * Math.sin(a)]; }))
};
/* toothpick dowels: two or three places of the plate with 4 mm of wood round them, as far apart as they can be */
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
const rimD = (P, p) => Math.min(...P.map((a, i) => segD(p, a, P[(i + 1) % P.length])));
const isIn = (P, [x, y]) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [xi, yi] = P[i], [xj, yj] = P[j]; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
function dowels(P, obs, n){
  const xs = P.map(q => q[0]), ys = P.map(q => q[1]), TR = M.TOOTHPICK_HOLE / 2, C = [], st = 1;
  for(let y = Math.min(...ys) + TR + 3; y < Math.max(...ys); y += st) for(let x = Math.min(...xs) + TR + 3; x < Math.max(...xs); x += st){ const q = [x, y]; if(!isIn(P, q)) continue; const d = Math.min(rimD(P, q), ...obs.map(h => isIn(h, q) ? 0 : rimD(h, q))); if(d >= TR + 3.6) C.push([x, y, d]); }
  const out = []; if(!C.length) return out; let a = C[0]; C.forEach(q => { if(q[1] < a[1] - .01 || (q[1] < a[1] + 3 && q[2] > a[2])) a = q; }); out.push(a);
  while(out.length < n){ let b = null, bd = 9; C.forEach(q => { const d = Math.min(...out.map(o => Math.hypot(o[0] - q[0], o[1] - q[1]))); if(d > bd){ bd = d; b = q; } }); if(!b) break; out.push(b); }
  return out.map(([x, y]) => circle(x, y, TR, 12));
}
const pic = (n, x, y, r, lw) => (EMB[n] ? EMB[n]() : []).map(p => ({k:"line", pts:shift(mul(p, r), x, y), lw:lw || .7}));

/* ---------- the ten ships (mm at length 280) ----------
   hl hull / whole length · hb half beam · a0 stern width (0 = pointed) · m [the parallel part] · pa/pf fullness aft / fore · hI room under the deck ·
   bul bulwark · rs/rb how much the side rises to the stern / bow · tiers, aft {tiers: [front vertex of each raised deck]} · fore (fore deck) ·
   fig, stern · mast {n: [positions]}, sail per mast (from the stern), sw/sh sail width / height, sc = sails on one mast · side = what is on the sides */
const ST = [0, .17, .34, .5, .66, .83, 1], MX = {1:[.5], 2:[.42, .73], 3:[.24, .5, .75]};
const SHIPS = {
  viking: {hl:.8, hb:30, a0:0, m:[.48, .52], pa:2.1, pf:2.1, hI:24, bul:7, rs:13, rb:15, tiers:2, aft:{2:[1], 3:[2, 1]}, fore:true, fig:"dragon", stern:"tail", masts:1, sail:["square"], sw:112, sh:86, sc:1, side:"both", emb:"stripes", rays:true},
  galley: {hl:.8, hb:25, a0:0, m:[.32, .68], pa:2, pf:2, hI:23, bul:6, rs:12, rb:8, tiers:2, aft:{2:[1], 3:[2, 1]}, fore:true, fig:"ram", stern:"fan", masts:1, sail:["square"], sw:92, sh:70, sc:1, side:"oars", emb:"sun", eye:true},
  junk:   {hl:.84, hb:33, a0:.72, m:[.4, .6], pa:2, pf:2.2, hI:25, bul:7, rs:4, rb:10, tiers:3, aft:{2:[2], 3:[2, 1]}, fore:true, fig:"plain", masts:3, sail:["junk", "junk", "junk"], sw:88, sh:112, sc:1, side:"none", emb:"none", eye:true},
  caravel:{hl:.74, hb:32, a0:.55, m:[.38, .56], pa:2, pf:2.1, hI:26, bul:7, rs:3, rb:8, tiers:2, aft:{2:[2], 3:[2, 1]}, fore:true, fig:"spear", masts:3, sail:["lateen", "square", "square"], sw:84, sh:80, sc:1, side:"shields", emb:"cross"},
  galleon:{helm:true, hl:.74, hb:34, a0:.62, m:[.36, .62], pa:2, pf:2.4, hI:29, bul:7, rs:4, rb:7, tiers:3, aft:{2:[2], 3:[2, 1]}, fore:true, fig:"spear", masts:3, sail:["square", "square", "square"], sw:80, sh:112, sc:2, side:"cannons", emb:"sun", nest:true},
  pirate: {helm:true, hl:.74, hb:33, a0:.56, m:[.36, .6], pa:2, pf:2.2, hI:28, bul:8, rs:3, rb:8, tiers:2, aft:{2:[2], 3:[2, 1]}, fore:true, fig:"spear", masts:2, sail:["square", "square"], sw:92, sh:86, sc:1, side:"cannons", emb:"skull", nest:true},
  clipper:{helm:true, hl:.76, hb:27, a0:.42, m:[.36, .58], pa:2, pf:1.9, hI:25, bul:6, rs:4, rb:9, tiers:1, aft:{2:[1], 3:[2, 1]}, fore:false, fig:"spear", masts:3, sail:["square", "square", "square"], sw:78, sh:118, sc:2, side:"none", emb:"none", nest:false},
  yacht:  {hl:.84, hb:28, a0:.6, m:[.38, .5], pa:2, pf:1.9, hI:24, bul:5, rs:1, rb:5, tiers:1, fore:false, fig:"plain", house:{x0:.24, x1:.46, w:17, h:16}, mast:{1:[.58], 2:[.13, .6], 3:[.13, .56, .84]}, masts:1, sail:["yacht"], sw:112, sh:168, sc:1, side:"none", emb:"star"},
  steamer:{hl:.86, hb:29, a0:0, m:[.32, .68], pa:2.4, pf:2.2, hI:28, bul:6, rs:5, rb:7, tiers:2, fore:false, fig:"plain", stern:"plain", house:{x0:.3, x1:.68, w:23, h:18}, funnels:2, wheel:.58, mast:{1:[.8], 2:[.18, .8], 3:[.1, .19, .81]}, masts:2, sail:["none"], sw:70, sh:86, sc:1, side:"none", emb:"anchor"},
  trawler:{hl:.82, hb:34, a0:.78, m:[.3, .6], pa:2, pf:2.1, hI:27, bul:8, rs:1, rb:12, tiers:2, fore:false, fig:"plain", house:{x0:.5, x1:.72, w:22, h:20}, funnels:1, mast:{1:[.26], 2:[.26, .84], 3:[.12, .32, .84]}, masts:1, sail:["crane", "none", "none"], sw:70, sh:96, sc:1, side:"none", emb:"fish"}
};

function ship(o){
  const t = +o.ply || 3, s = (+o.L || 280) / 280, S = v => v * s, c = SHIPS[o.type] || SHIPS.viking;
  const pc = v => (isFinite(+v) && +v > 0 ? +v : 100) / 100, pick = (v, d) => v && v !== "auto" ? v : d, yes = (v, d) => v === "on" ? true : v === "off" ? false : !!d;
  const parts = [], moves = {}, add = p => { parts.push(Object.assign({holes:[], t, mat:"wood"}, p)); return parts[parts.length - 1]; };
  const nMast = o.masts !== undefined && o.masts !== "auto" ? +o.masts : c.masts, tiers = pick(o.tiers, "") ? +o.tiers : c.tiers, side = pick(o.side, c.side), emb = pick(o.emb, c.emb);
  const name = String(o.text || "").trim().slice(0, 12);

  /* ---------- the hull's plan: a polygon of flat facets ---------- */
  const Lh = S(280) * c.hl, hb = Math.max(S(c.hb) * pc(o.wid), 19), tz = t / 2, tran = c.a0 > 0, K = ST.length - 1;
  const half = k => { const [m1, m2] = c.m; if(k < m1) return hb * (1 - (1 - c.a0) * Math.pow((m1 - k) / m1, c.pa)); if(k > m2) return hb * (1 - Math.pow((k - m2) / (1 - m2), c.pf)); return hb; };
  const P = ST.map((k, i) => ({x:Lh * k, z:i === K ? tz : i || !tran ? Math.max(tz, half(k)) : Math.max(half(k), 14.5)}));
  const F = range(K, i => { const A = P[i], Q = P[i + 1], dx = Q.x - A.x, dz = Q.z - A.z, len = Math.hypot(dx, dz), d = [dx / len, dz / len]; return {A, B:Q, len, d, n:[-d[1], d[0]], slots:[], add:[]}; });
  const hw = x => { const f = F.find(q => x <= q.B.x + 1e-6) || F[K - 1]; return lerp(f.A.z, f.B.z, clamp((x - f.A.x) / (f.B.x - f.A.x), 0, 1)); };

  /* ---------- heights ---------- */
  const yF = WOOD, yFt = yF + t, hI = Math.max(S(c.hI), c.wheel ? 27 : 23), yDb = yFt + hI, yDt = yDb + t, bul = Math.max(S(c.bul), WOOD + 1);
  const hT = Math.max(S(17), 13), rays = c.rays;
  const xf1 = lerp(P[K - 1].x, Lh, .5), xf0 = tran ? 0 : lerp(P[1].x, 0, .5);
  /* decks: {name, y (underside), xa, xb, v0..v1 = the facets it reaches} */
  const deck = (nm, y, xa, xb) => ({name:nm, y, xa, xb, h:[], tabs:[], long:0});
  const floor = deck("F", yF, xf0, xf1), D1 = deck("D1", yDb, tran ? 0 : null, null), decks = [D1];
  const nose = 4 + tz;   /* a deck ends where it is still 4 mm wide on both sides of the keel */
  const inBow = (() => { let x = Lh; while(hw(x) < nose) x -= .25; return x; })(), inStern = tran ? 0 : (() => { let x = 0; while(hw(x) < nose) x += .25; return x; })();
  D1.xa = inStern; D1.xb = inBow;
  const upF = range(K, () => D1);   /* the highest deck at each facet: the side rises over it */
  const bulk = [];
  (c.house ? [] : (c.aft && c.aft[tiers]) || []).forEach((v, k) => { const d = deck("D" + (k + 2), yDb + (k + 1) * (hT + t), inStern, P[v].x); d.tier = k + 1; d.v = v; decks.push(d); for(let i = 0; i < v; i++) upF[i] = d; bulk.push({d, under:decks[decks.length - 2], x:P[v].x - WOOD - t, dir:-1, y0:d.y - hT}); });
  if(yes(o.fore, c.fore)){ const d = deck("DF", yDb + hT + t, P[K - 1].x, inBow); d.tier = 1; d.fore = true; decks.push(d); upF[K - 1] = d; bulk.push({d, under:D1, x:P[K - 1].x + WOOD, dir:1, y0:yDt}); }
  const rise = x => { const k = x / Lh; return k < .5 ? S(c.rs) * Math.pow((.5 - k) / .5, 2.4) : S(c.rb) * Math.pow((k - .5) / .5, 2.4); };
  const yTop = (i, x) => upF[i].y + t + bul + rise(x);
  const yr = hI * .5, yBot = x => x > xf1 - 1 ? yr * Math.pow((x - xf1 + 1) / (Lh - xf1 + 1), 1.5) : !tran && x < xf0 + 1 ? yr * Math.pow((xf0 + 1 - x) / (xf0 + 1), 1.5) : 0;

  /* is there free wood for a hole (x0..x1, z0..z1) in a deck? */
  const free = (d, x0, x1, z0, z1) => x0 >= d.xa + WOOD - .1 && x1 <= d.xb - WOOD + .1 && [x0, x1].every(x => Math.max(Math.abs(z0), Math.abs(z1)) <= (d.w !== undefined ? d.w : hw(x)) - WOOD + .1)
    && d.h.every(b => x0 - b[1] >= WOOD - .15 || b[0] - x1 >= WOOD - .15 || z0 - b[3] >= WOOD - .15 || b[2] - z1 >= WOOD - .15);
  const hole = (d, x0, x1, z0, z1, own) => { d.h.push([x0, x1, z0, z1, own ? 1 : 0]); };
  /* a pair of tabs (±z) of a plate across the ship, tw wide, into every deck of the list: the first place that is free in all */
  const pairZ = (ds, x0, tw, zMax) => { for(let z = zMax - tw - .5; z >= 2.1; z -= .5) if(ds.every(d => free(d, x0, x0 + t, z, z + tw) && free(d, x0, x0 + t, -z - tw, -z))){ ds.forEach(d => { hole(d, x0, x0 + t, z, z + tw); hole(d, x0, x0 + t, -z - tw, -z); }); return [z, z + tw]; } return null; };

  const thick = q => { const xs = q.map(p => p[0]), ys = q.map(p => p[1]); return Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };

  /* ---------- KEEL: the body, both ends and the figures ---------- */
  const so = Math.max(S(13), 11.5), si = S(8), sx = so - S(9), bowN = pick(o.fig, c.fig), fk = Math.max(s, .74);
  const place = (nm, bow) => { const f = fig(nm), T = p => p.map(([x, y]) => [bow ? Lh + sx + x * fk : -sx - x * fk, yDb + y * fk]);
    return {shape:T(f.shape), marks:f.marks.map(m => Object.assign({}, m, m.pts ? {pts:T(m.pts)} : {}, m.x !== undefined ? (([x, y]) => ({x, y, r:m.r * fk}))(T([[m.x, m.y]])[0]) : {}))}; };
  const foot = bow => { const X = bow ? x => x : x => Lh - x, xe = bow ? xf1 : Lh - xf0, q = [[X(xe - 12), yFt], [X(xe + .3), yFt], [X(xe + .3), 2.5]];
    for(let i = 1; i <= 8; i++){ const x = lerp(xe + .3, Lh + so * .8, i / 8); q.push([X(x), 2.5 + (yr + 1) * Math.pow(i / 8, 1.7)]); }
    q.push([X(Lh + so), yDb - 4], [X(Lh + so), yDb], [X(xe - 12), yDb]); return q; };
  const fB = place(bowN, true), fS = tran ? null : place(c.stern || "tail", false), rud = Math.max(S(17), 14);
  const keelBase = M.union(rect(tran ? 0 : xf0, yFt, (tran ? xf1 : xf1 - xf0), hI), foot(true), fB.shape, ...(tran ? [[[1, yFt], [1, yDb], [-t - rud * .55, yDb], [-t - rud * .7, yDb * .55], [-t - rud, yDb * .3], [-t - rud, 1], [-t - .4, 1], [-t - .4, yFt]]] : [foot(false), fS.shape]));
  /* the notch of a deck for the stems: everything of the keel above the deck must pass it when the deck comes down */
  const inner = (y, bow) => { let v = bow ? 1e9 : -1e9; keelBase.forEach((a, i) => { const b = keelBase[(i + 1) % keelBase.length];
    [a, b, lerp2(a, b, y)].forEach(q => { if(q && q[1] >= y - .01 && (bow ? q[0] > Lh * .6 : q[0] < Lh * .4)) v = bow ? Math.min(v, q[0]) : Math.max(v, q[0]); }); }); return v; };
  function lerp2(a, b, y){ if((a[1] - y) * (b[1] - y) >= 0) return null; const k = (y - a[1]) / (b[1] - a[1]); return [lerp(a[0], b[0], k), y]; }
  decks.forEach(d => {
    if(d.xb > P[K - 1].x + 2){ d.nb = Math.max(inner(d.y + .4, true) - .25, d.xa + 14); if(d.nb < d.xb) hole(d, d.nb, d.xb + 9, -tz, tz, true); }
    if(!tran && d.xa < P[1].x - 2){ d.ns = Math.min(inner(d.y + .4, false) + .25, d.xb - 14); if(d.ns > d.xa) hole(d, d.xa - 9, d.ns, -tz, tz, true); }
  });

  /* ---------- masts: where, how high, what sails ---------- */
  const g0 = 5.5, dn = 9, xms = (nMast ? (c.mast || MX)[nMast] : []).map(k => { const x = Lh * k, ok = v => bulk.every(b => v <= b.x - 10.5 || v >= b.x + t + 10.5); for(let e = 0; e < 40; e += .5) for(const v of [x - e, x + e]) if(ok(v)) return v; return x; });   /* never in a bulkhead */
  const dkAt = x => decks.filter(d => x > d.xa && x < d.xb), hFl = c.house ? clamp(tiers, 1, 3) : 0, hH = c.house ? Math.max(S(c.house.h), 15) : 0,
    /* the highest thing between x0 and x1: decks and cabins */
    yUp = (x0, x1) => Math.max(yDt, ...decks.filter(d => d.xa < x1 && d.xb > x0).map(d => d.y + t), ...range(hFl, i => i).filter(i => Lh * c.house.x0 + i * 9 - 5 < x1 && Lh * c.house.x1 - i * 9 + 5 > x0).map(i => yDt + (i + 1) * (hH + t) + t));
  const defSail = i => c.sail[Math.min(c.sail.length - 1, nMast === c.masts ? i : Math.max(0, i + c.sail.length - nMast))];
  const masts = xms.map((x, i) => { const kind = pick(o.sail, defSail(i)), big = nMast < 3 || i === 1 ? 1 : i === 0 ? .76 : .9; return {i, x, id:"M" + (i + 1), kind, big}; });
  /* how far a flat sail reaches back / forward (of its half width): it stops before the next mast's sail and the figures */
  const RCH = {lateen:[1.04, 1], junk:[1.04, .38], yacht:[1.08, 1], crane:[1.62, .06]};
  masts.forEach((m, i) => { m.fw = Math.max(S(c.sw) * m.big * .5, 26); const fit = () => { if(!RCH[m.kind]) return m.fw; const [a, f] = RCH[m.kind], p = masts[i - 1], n = masts[i + 1]; let w = m.fw;
      if(p) w = Math.min(w, (m.x - p.x - 14 - (RCH[p.kind] ? 0 : p.kind === "square" ? S(15) + 8 : 0)) / (a + (RCH[p.kind] ? RCH[p.kind][1] : 0))); else if(!tran) w = Math.min(w, (m.x - 8) / a);
      if(n) w = Math.min(w, (n.x - m.x - 14) / (f + (RCH[n.kind] ? RCH[n.kind][0] : 0))); else w = Math.min(w, (Lh - 9 - m.x) / f);
      return w; };
    m.fw = fit(); if(m.fw < 15 && (m.kind === "yacht" || m.kind === "lateen")) m.thin = true; });
  if(masts.some(m => m.thin)) masts.forEach(m => { if(m.kind === "yacht" || m.kind === "lateen") m.kind = "junk"; });
  masts.forEach((m, i) => { if(!RCH[m.kind]) return; const [a, f] = RCH[m.kind], p = masts[i - 1], n = masts[i + 1]; let w = Math.max(S(c.sw) * m.big * .5, 26);
    if(p) w = Math.min(w, (m.x - p.x - 14 - (p.kind === "square" ? S(15) + 8 : 0)) / (a + (RCH[p.kind] ? RCH[p.kind][1] : 0))); else if(!tran) w = Math.min(w, (m.x - 8) / a);
    if(n) w = Math.min(w, (n.x - m.x - 14) / (f + (RCH[n.kind] ? RCH[n.kind][0] : 0))); else w = Math.min(w, (Lh - 9 - m.x) / f); m.fw = Math.max(w, 15); });
  masts.forEach(m => {
    const mh = pc(o.mh), fl = m.kind !== "square" && m.kind !== "none", two = (o.sc && o.sc !== "auto" ? +o.sc : c.sc) === 2, fw = m.fw,
      base = (fl ? yUp(m.x - fw * (m.kind === "crane" ? 1 : 1.12), m.x + fw * (m.kind === "junk" || m.kind === "crane" ? .5 : 1.02)) : yUp(m.x - 13, m.x + 30)) + bul + S(12) + (tran && m.x - fw * 1.1 < 2 && fl ? S(8) : 0), w = Math.max(S(c.sw) * m.big * (c.sail[0] === "none" || c.sail[0] === "crane" ? 1.15 : 1), two ? 67 : 58), h = Math.max(S(c.sh) * m.big * mh, 46);
    m.sails = []; m.items = [];
    if(m.kind === "square"){
      const n = o.sc && o.sc !== "auto" ? +o.sc : c.sc, hs = n === 2 ? [h * .54, h * .46] : [h]; let y = base;
      m.items.push({k:"yard", y, w:w});
      hs.forEach((hh, k) => { hh = Math.max(hh, 44); const w0 = k ? w * .84 : w, w1 = w0 * (n === 2 && !k ? .87 : .9); m.sails.push({y0:y + t, y1:y + t + hh, w0, w1, k}); y += t + hh; m.items.push({k:"yard", y, w:w1 + 8}); });
      m.top = y + t + 12;
    } else m.top = m.kind === "none" ? base + h * .8 : base + h + 6;
    if(m.kind !== "square" && m.kind !== "none"){ m.fy0 = base - S(6); }
    if(yes(o.nest, c.nest) && (m.kind === "square" || m.kind === "none") && (nMast < 3 || m.i === 1)){ m.items.push({k:"nest", y:m.top - 4}); m.top += 2 * t + 8; }
    m.flag = yes(o.flag, true) && (nMast < 3 || m.i !== 0 || m.kind === "none");
    if(m.flag) m.top += 9;
    m.foot = yDb - dn;
    const over = m.top - m.foot - 297;   /* a mast is one strip: never longer than the sheet */
    if(over > 0){ const k = (297 - (base - m.foot) - 40) / (m.top - base - 40); m.top = m.foot + 297;
      const f = y => y <= base ? y : base + (y - base) * k; m.items.forEach(q => q.y = f(q.y)); m.sails.forEach(q => { q.y0 = f(q.y0 - t) + t; q.y1 = f(q.y1); }); }
    /* the mast gets thinner by .4 mm at every plate threaded on it from the top, so each slides easily to its own place */
    const N = m.items.length; m.g = y => { const k = m.items.filter(q => q.y <= y + .01).length; return g0 + .2 * (N - k); }; m.gf = g0 + .2 * N;
    m.items.forEach((q, k) => q.g = g0 + .2 * (N - k - 1));
    dkAt(m.x).forEach(d => { hole(d, m.x - m.gf, m.x + m.gf, -m.gf, m.gf, true); d.cross = (d.cross || []).concat([[m.x, m.gf]]); });
  });
  const crossHole = (x, b, g) => M.union(rect(x - tz + FP, b - g + FP, t - 2 * FP, 2 * g - 2 * FP), rect(x - g + FP, b - tz + FP, 2 * g - 2 * FP, t - 2 * FP));

  /* ---------- cabins and funnels: boxes on tabs ---------- */
  const seqH = 7, roofs = []; let boxN = 0, roofTop = yDt;
  /* x0..x1, half width w (outside), on deck d, h high; roof = its lid becomes the next deck */
  const box = (d, x0, x1, w, h, opt) => {
    const id = opt.id + (++boxN), y0 = d.y + t, y1 = y0 + h, tw = Math.min(8, (x1 - x0) / 3.2), tx = [lerp(x0, x1, .27), lerp(x0, x1, .73)], xw = [x0 + WOOD, x1 - WOOD - t];
    const need = tx.map(x => [x - tw / 2, x + tw / 2]);
    for(const [a, b] of need) if(![1, -1].every(sg => free(d, a, b, sg > 0 ? w - t : -w, sg > 0 ? w : -w + t))) return null;
    need.forEach(([a, b]) => { hole(d, a, b, w - t, w); hole(d, a, b, -w, -w + t); });
    const yt0 = lerp(y0, y1, .5) - Math.min(5, h * .22), yt1 = lerp(y0, y1, .5) + Math.min(5, h * .22);
    const wall = [[x0, y0]]; need.forEach(([a, b]) => wall.push([a, y0], [a, y0 - t], [b, y0 - t], [b, y0])); wall.push([x1, y0], [x1, y1]);
    if(opt.roof) [...need].reverse().forEach(([a, b]) => wall.push([b, y1], [b, y1 + t], [a, y1 + t], [a, y1])); wall.push([x0, y1]);
    const slots = xw.map(x => slotR(x, yt0, t, yt1 - yt0)), wins = opt.win ? opt.win(xw[0] + t + WOOD, xw[1] - WOOD, y0, y1) : {holes:[], marks:[]};
    [1, -1].forEach(sg => { const mir = p => sg > 0 ? p : p.map(([x, y]) => [-x, y]);
      add({name:id + (sg > 0 ? "r" : "l"), outer:mir(wall), holes:[...slots, ...wins.holes].map(mir), pos:[0, 0, sg > 0 ? w - t : -w + t], rot:sg > 0 ? null : [0, PI, 0], seq:seqH + opt.lv * 3, stage:opt.stage,
        marks:wins.marks.map(m => Object.assign({}, m, m.pts ? {pts:mir(m.pts)} : {}, m.x !== undefined ? {x:sg > 0 ? m.x : -m.x - (m.k === "rect" ? m.w : 0)} : {}))}); });
    xw.forEach((x, k) => { const v = w - t, q = [[-v, y0], [v, y0], [v, yt0], [v + t, yt0], [v + t, yt1], [v, yt1], [v, y1], [-v, y1], [-v, yt1], [-v - t, yt1], [-v - t, yt0], [-v, yt0]];
      add({name:id + "e" + (k + 1), outer:q, pos:[k ? x : x + t, 0, 0], rot:k ? V : B, seq:seqH + opt.lv * 3, stage:opt.stage, marks:opt.end ? opt.end(v, y0, y1, k) : []}); });
    if(!opt.roof) return {y1};
    const rf = {name:id + "t", y:y1, xa:x0 - 4.5, xb:x1 + 4.5, h:[], w:w + 4.5};
    need.forEach(([a, b]) => { rf.h.push([a, b, w - t, w], [a, b, -w, -w + t]); });
    rf.part = add({name:id + "t", outer:rrect(rf.xa, -rf.w, rf.xb - rf.xa, 2 * rf.w, 4), pos:[0, y1, 0], rot:H, seq:seqH + opt.lv * 3 + 1, stage:opt.stage, marks:range(Math.max(0, Math.floor(rf.w * 2 / 6) - 1), i => ({k:"line", pts:[[rf.xa + 2, -rf.w + 6 + i * 6], [rf.xb - 2, -rf.w + 6 + i * 6]], lw:.35}))});
    roofs.push(rf); return {y1, rf};
  };
  if(c.house){
    let d = D1, w = clamp(S(c.house.w), 13, hw(Lh * c.house.x0) - 9), x0 = Lh * c.house.x0, x1 = Lh * c.house.x1; const hh = Math.max(S(c.house.h), 15), floors = clamp(tiers === 1 && c.tiers === 1 ? 1 : tiers, 1, 3);
    w = Math.min(w, hw(x1) - 9);
    const winF = lv => (a, b, y0, y1) => { const n = Math.max(1, Math.floor((b - a) / S(13))), r = Math.min(S(3.6), (y1 - y0) / 2 - WOOD - .5), yc = lerp(y0, y1, .54), hs = [], ms = [];
      range(n, i => { const x = lerp(a, b, (i + .5) / n); if(o.type === "steamer" || lv === 0){ if(r >= 1.8) hs.push(circle(x, yc, r, 24)); ms.push({k:"circle", x, y:yc, r:r + 1.3, lw:.6}); } else { const ww = Math.min(S(8), (b - a) / n - 4.5), q = Math.min(S(7), y1 - y0 - 9); hs.push(rrect(x - ww / 2, yc - q / 2, ww, q, 1)); } });
      ms.push({k:"line", pts:[[a - WOOD - t, y0 + 2], [b + WOOD + t, y0 + 2]], lw:.5}, {k:"line", pts:[[a - WOOD - t, y1 - 1.6], [b + WOOD + t, y1 - 1.6]], lw:.5}); return {holes:hs, marks:ms}; };
    const endF = (v, y0, y1, k) => [{k:"rect", x:-S(4), y:y0 + 1, w:S(8), h:Math.min(S(14), y1 - y0 - 3), r:S(1.5)}, {k:"circle", x:S(2.4), y:y0 + S(6), r:.6, fill:true}, ...(v > S(13) ? [-1, 1].map(q => ({k:"circle", x:q * (v - S(5)), y:lerp(y0, y1, .6), r:S(2.6)})) : [])];
    let last = null;
    for(let lv = 0; lv < floors; lv++){
      const r = box(d, x0, x1, w, hh, {id:"C", lv, roof:true, win:winF(lv), end:endF, stage:"cabin"});
      if(!r) break; last = r; d = r.rf; w -= 8.2; x0 += 9; x1 -= 9; if(w < 12.5 || x1 - x0 < 26) break;
    }
    const nf = yes(o.fun, true) ? c.funnels || 0 : 0;
    if(last && nf){ const fw = 9, fl = 24, rf = last.rf, hf = Math.max(S(24), 16), span = rf.xb - rf.xa, xs = nf === 2 && span > 2 * fl + 18 ? [lerp(rf.xa, rf.xb, .28), lerp(rf.xa, rf.xb, .72)] : [lerp(rf.xa, rf.xb, .5)];
      xs.forEach(x => box(rf, x - fl / 2, x + fl / 2, fw, hf, {id:"U", lv:4, stage:"funnel", win:(a, b, y0, y1) => ({holes:[], marks:[.7, .84].map(k => ({k:"line", pts:[[x - fl / 2 + 1, lerp(y0, y1, k)], [x + fl / 2 - 1, lerp(y0, y1, k)]], lw:1})).concat(pic(emb === "stripes" || emb === "none" ? "star" : emb, x, lerp(y0, y1, .36), 2.6, .4))}), end:(v, y0, y1) => [.7, .84].map(k => ({k:"line", pts:[[-v + .6, lerp(y0, y1, k)], [v - .6, lerp(y0, y1, k)]], lw:1}))})); }
  }

  /* ---------- bulkheads under the edge of every raised deck ---------- */
  bulk.forEach((b, i) => {
    const w = Math.min(hw(b.x), hw(b.x + t)) - .15, tw = Math.min(8, w * .36), y0 = b.under.y + t, y1 = b.d.y;
    const z = pairZ([b.under, b.d], b.x, tw, w) || pairZ([b.under, b.d], b.x, 5, w); if(!z) return;
    const q = tabbedV(w, y0, y1, z, t, true, true), hh = y1 - y0;
    add({name:"W" + (i + 1), outer:q, pos:[b.dir < 0 ? b.x : b.x + t, 0, 0], rot:b.dir < 0 ? V : B, seq:b.d.fore ? 5 : 3 + b.d.tier * 2, stage:"tier",
      marks:[{k:"rect", x:-S(4.5), y:y0 + .8, w:S(9), h:hh * .78, r:S(2.5)}, {k:"circle", x:S(2.6), y:y0 + hh * .38, r:.7, fill:true}, ...(w > S(17) ? [-1, 1].flatMap(sg => [{k:"rect", x:sg * w * .6 - S(3.5), y:y0 + hh * .35, w:S(7), h:hh * .4, r:1}, {k:"line", pts:[[sg * w * .6, y0 + hh * .35], [sg * w * .6, y0 + hh * .75]], lw:.4}]) : []), {k:"line", pts:[[-w + 1, y1 - 1.6], [w - 1, y1 - 1.6]], lw:.5}]});
  });

  /* ---------- FRAMES on the keel ---------- */
  const xw = c.wheel ? Lh * c.wheel : null, fx = masts.map(m => ({x:m.x, m})), gapF = Math.max(S(24), 17);
  [.3, .5, .7, .4, .6, .2, .8].forEach(k => { const x = Lh * k; if(fx.length < 5 && x > xf0 + 10 && x < xf1 - 10 && fx.every(f => Math.abs(f.x - x) >= gapF) && (xw === null || Math.abs(x - xw) > 13)) fx.push({x}); });
  fx.sort((a, b) => a.x - b.x);
  let keel = keelBase; const keelHoles = [];
  fx.forEach((f, i) => {
    const x0 = f.x - tz, w = Math.min(hw(x0), hw(x0 + t)) - .15, yN = f.m ? yDb - dn : yDb, mid = (yFt + yN) / 2;
    if(x0 < xf0 + 5 || x0 + t > xf1 - 5){ if(f.m) keel = M.cut(keel, rect(f.x - f.m.gf + FP, yN, 2 * f.m.gf - 2 * FP, dn + 9)); return; }   /* a mast beyond the floor stands in the keel and the deck only */
    const tw = Math.min(9, w * .4), up = pairZ([D1], x0, tw, w) || pairZ([D1], x0, 5, w), dw = pairZ([floor], x0, tw, w) || pairZ([floor], x0, 5, w);
    let q = tabbedV(w, yFt, yDb, null, t); if(dw) q = M.union(q, ...[-1, 1].map(sg => rect(sg > 0 ? dw[0] : -dw[1], yF, dw[1] - dw[0], t + 1)));
    if(up) q = M.union(q, ...[-1, 1].map(sg => rect(sg > 0 ? up[0] : -up[1], yDb - 1, up[1] - up[0], t + 1)));
    q = M.cut(q, rect(-tz + FP, yF - 5, t - 2 * FP, mid - yF + 5));
    keel = M.cut(keel, rect(x0 + FP, mid, t - 2 * FP, 90 > yDb - mid ? yDb - mid + .5 : 90));
    if(f.m){ q = M.cut(q, rect(-f.m.gf + FP, yN, 2 * f.m.gf - 2 * FP, dn + 9)); keel = M.cut(keel, rect(f.x - f.m.gf + FP, yN, 2 * f.m.gf - 2 * FP, dn + .5)); }
    add({name:"R" + (i + 1), outer:q, pos:[x0, 0, 0], rot:V, seq:3, stage:"frames", sharp:true});
  });
  /* the keel's own tabs into the floor, between the frames */
  const kt = [xf0 + 8, ...fx.map(f => f.x), xf1 - 8]; let nt = 0;
  for(let i = 0; i < kt.length - 1; i++){ const x = (kt[i] + kt[i + 1]) / 2, w = Math.min(10, kt[i + 1] - kt[i] - 12); if(w < 5) continue; if(!free(floor, x - w / 2, x + w / 2, -tz, tz)) continue; hole(floor, x - w / 2, x + w / 2, -tz, tz); keel = M.union(keel, rect(x - w / 2, yF, w, t + 1)); nt++; }
  if(xw !== null) keelHoles.push(circle(xw, yFt + hI / 2, M.shaftR(t) + .5, 20));
  /* the stem and the stern are THREE layers thick (owner, Dec 22: «в один слой смотрится плоско… центральная консоль из 3 слоёв»):
     a cheek on both sides of the keel, a little smaller than it (a carved edge), on toothpicks */
  const cheeks = [];
  const cheek = (id, shape, lim, marks) => { const m0 = M.meet(shape, lim), q = m0 && (M.erode(m0, .7) || m0); if(!q || thick(q) < 9) return;
    const dw = dowels(q, [], 3); if(dw.length < 2) return; keelHoles.push(...dw); cheeks.push({id, q, dw, marks:marks.filter(k => (k.pts || [[k.x, k.y]]).every(v => isIn(q, v)))}); };
  { const far = 900, lim = (f, bow) => { const top = yTop(bow ? K - 1 : 0, bow ? Lh : 0) + .7, c0 = t * Math.abs(f.n[0]) + .5, X = bow ? x => x : x => Lh - x;
      return [[X(Lh + c0), -far], [X(Lh + far), -far], [X(Lh + far), far], [X(Lh - 60), far], [X(Lh - 60), top], [X(Lh + c0), top]]; };
    cheek("Q1", M.union(foot(true), fB.shape), lim(F[K - 1], true), fB.marks);
    if(fS) cheek("Q2", M.union(foot(false), fS.shape), lim(F[0], false), fS.marks);
    else cheek("Q2", keelBase, rect(-far, -far, far - t - .4, 2 * far), range(3, k => ({k:"line", pts:[[-t - 2.4, 4 + k * yDb * .22], [-t - rud * .62, 4 + k * yDb * .22]], lw:.5}))); }
  add({name:"K", outer:keel, holes:keelHoles, pos:[0, 0, -tz], seq:2, stage:"keel"});
  cheeks.forEach(({id, q, dw, marks}) => { const mx = p => p.map(([x, y]) => [-x, y]);
    add({name:id + "r", outer:q, holes:dw, pos:[0, 0, tz], seq:22, dowel:"K", stage:"cheek", mat:"wood2", marks});
    add({name:id + "l", outer:mx(q), holes:dw.map(mx), pos:[0, 0, -tz], rot:[0, PI, 0], seq:22, dowel:"K", stage:"cheek", mat:"wood2", marks:marks.map(k => Object.assign({}, k, k.pts ? {pts:mx(k.pts)} : {}, k.x !== undefined ? {x:-k.x} : {}))}); });

  /* ---------- floor and decks: tabs along the edges ---------- */
  const gear = side === "shields" || side === "both", shields = [];
  const plate = (d, seq, stage) => {
    F.forEach((f, i) => {
      const ua = Math.max(0, (d.xa - f.A.x) / f.d[0]), ub = Math.min(f.len, (d.xb - f.A.x) / f.d[0]), r = ub - ua; if(r < 15) return;
      const sh0 = gear && d === D1 && i > 0 && i < K - 1, atW = u => xw !== null && Math.abs(f.A.x + f.d[0] * u - xw) < S(25) + 13, n = sh0 ? clamp(Math.floor(r / 19), 1, 3) : r > 36 ? 2 : 1, pitch = r / n, w = Math.min(8, pitch - 10);
      range(n, k => { const u = ua + pitch * (k + .5), sh = sh0 && !atW(u); d.tabs.push({i, u0:u - w / 2, u1:u + w / 2, T:sh ? 2 * t : t}); f.slots.push([u - w / 2, d.y, w, t]);
        if(sh) shields.push({i, u, w, r:Math.min(Math.max(S(10.5), 9), pitch / 2 - .4)}); });
    });
    const edge = sg => { const q = []; F.forEach((f, i) => { if(f.B.x <= d.xa || f.A.x >= d.xb) return; const at = (u, off) => [f.A.x + f.d[0] * u + f.n[0] * off, f.A.z + f.d[1] * u + f.n[1] * off];
        if(!q.length) q.push([d.xa, hw(d.xa)]);
        d.tabs.filter(b => b.i === i).sort((a, b) => a.u0 - b.u0).forEach(b => q.push(at(b.u0, 0), at(b.u0, b.T), at(b.u1, b.T), at(b.u1, 0)));
        q.push(f.B.x < d.xb ? [f.B.x, f.B.z] : [d.xb, hw(d.xb)]); }); return q.map(([x, z]) => [x, -sg * z]); };
    let out = [...edge(1), ...edge(-1).reverse()];
    if(tran && d.xa < .1){ const zt = P[0].z, tw = Math.min(8, zt * .42), z0 = Math.max(zt * .5 - tw / 2, tz + WOOD + .2); d.end = [z0, z0 + tw]; out = M.union(out, rect(-t, z0, t + 1, tw), rect(-t, -z0 - tw, t + 1, tw)); }
    const hs = [], own = d.h.filter(b => !b[4]).map(([x0, x1, z0, z1]) => slotR(x0, -z1, x1 - x0, z1 - z0));
    (d.cross || []).forEach(([x, g]) => hs.push(crossHole(x, 0, g)));
    if(d.nb && d.nb < d.xb) out = M.cut(out, rect(d.nb, -tz + FP, 40, t - 2 * FP));
    if(d.ns && d.ns > d.xa) out = M.cut(out, rect(d.ns - 40, -tz + FP, 40, t - 2 * FP));
    /* the longship's end decks: rays and arcs, as light as a leaf */
    const cuts = [];
    if(rays && d.tier){ const reg0 = M.erode(out, 5), reg = reg0 && M.meet(reg0, d.fore ? rect(d.xa + 11.5, -200, 400, 400) : rect(d.xb - 411.5, -200, 400, 400)), x0 = d.fore ? d.xa : d.xb, sg = d.fore ? 1 : -1, R0 = 4 + 2 * t + 5, far = Math.abs(d.xb - d.xa);
      if(reg) [[R0, far * .55], [far * .55 + 4.5, far * 1.05]].forEach(([r0, r1]) => { if(r1 - r0 < 5) return; range(4, k => { const e = r => 2.3 / r, a0 = -PI / 2 + PI * k / 4, a1 = -PI / 2 + PI * (k + 1) / 4, pt = (r, a) => [x0 + sg * r * Math.cos(a), r * Math.sin(a)];
        const sec = [...range(7, j => pt(r1, lerp(a0 + e(r1), a1 - e(r1), j / 6))), ...range(7, j => pt(r0, lerp(a1 - e(r0), a0 + e(r0), j / 6)))]; let m = M.meet(reg, sec); if(m) own.forEach(h => { const xs = h.map(v => v[0]), ys = h.map(v => v[1]); m = m && M.meet(m, rect(Math.min(...xs) - 5, Math.min(...ys) - 5, Math.max(...xs) - Math.min(...xs) + 10, Math.max(...ys) - Math.min(...ys) + 10)) ? null : m; }); if(m && Math.abs(M.area(m)) > 22 && thick(m) > 3) cuts.push(m); }); }); }
    /* planks and hatches, engraved */
    const marks = [], all = [...own, ...hs, ...cuts], dz = 6;
    if(d !== floor && !cuts.length){ for(let z = -Math.floor(hb / dz) * dz + dz / 2; z < hb; z += dz){ let run = null; for(let x = d.xa + 1; x <= d.xb - 1; x += 1){ const ok = Math.abs(z) < hw(x) - 1.2 && !all.some(q => near(q, x, -z, 1.2)) && !(roofed(x, z, d)); if(ok){ if(run === null) run = x; } else if(run !== null){ if(x - run > 4) marks.push({k:"line", pts:[[run, -z], [x - 1, -z]], lw:.35}); run = null; } } if(run !== null && d.xb - 1 - run > 4) marks.push({k:"line", pts:[[run, -z], [d.xb - 1, -z]], lw:.35}); } }
    add({name:d.name, outer:out, holes:[...hs, ...own, ...cuts], pos:[0, d.y, 0], rot:H, seq, stage, marks});
  };
  const near = (q, x, y, m) => { const xs = q.map(p => p[0]), ys = q.map(p => p[1]); return x > Math.min(...xs) - m && x < Math.max(...xs) + m && y > Math.min(...ys) - m && y < Math.max(...ys) + m; };
  const roofed = (x, z, d) => c.house && d === D1 && x > Lh * c.house.x0 && x < Lh * c.house.x1 && Math.abs(z) < S(c.house.w) - 3;

  /* ---------- the ship's wheel on the highest aft deck ---------- */
  const helm = decks.filter(d => !d.fore).pop();
  if(c.helm){ const r = Math.max(S(8.5), 7.5), x = clamp(lerp(helm.xa, helm.xb, helm === D1 ? .14 : .5), helm.xa + 9, helm.xb - 9 - t);
    for(const dx of [0, 3, -3, 6, -6, 9, -9, 12, 15, 18, 22, 26, 30]) if(free(helm, x + dx, x + dx + t, -3.5, 3.5) && hw(x + dx) > r + 6 && hw(x + dx + t) > r + 6 && !masts.some(m => m.kind !== "square" && m.kind !== "none" && Math.abs(m.x - x - dx) < Math.max(S(c.sw) * .56, 30)) && !masts.some(m => Math.abs(m.x - x - dx) < 10)){ hole(helm, x + dx, x + dx + t, -3.5, 3.5); const y0 = helm.y + t, yc = y0 + 4 + r;
      add({name:"SW", outer:M.union(rect(-3.5, helm.y, 7, t + 1), [[-5.5, y0], [5.5, y0], [3, yc], [-3, yc]], circle(0, yc, r, 40), ...range(8, k => { const a = k * PI / 4 + PI / 8; return stroke([[0, yc, 3], [(r + 3.4) * Math.cos(a), yc + (r + 3.4) * Math.sin(a), 3]], 1); })), pos:[x + dx, 0, 0], rot:V, seq:10, stage:"helm", sharp:true,
        marks:[{k:"circle", x:0, y:yc, r:r - 1.3}, {k:"circle", x:0, y:yc, r:2.2}, ...range(8, k => { const a = k * PI / 4 + PI / 8; return {k:"line", pts:[[2.4 * Math.cos(a), yc + 2.4 * Math.sin(a)], [(r - 1.3) * Math.cos(a), yc + (r - 1.3) * Math.sin(a)]], lw:.6}; })]}); break; } }

  plate(floor, 1, "floor"); plate(D1, 4, "deck");
  decks.slice(1).forEach(d => plate(d, d.fore ? 6 : 4 + d.tier * 2, "tier"));

  /* ---------- oars and cannons across the sides ---------- */
  const outs = [];
  if(side === "oars" || side === "both" || side === "cannons"){ const gun = side === "cannons", y0 = yFt + WOOD, hh = 6;
    F.forEach((f, i) => { if(i < 1 || i > K - 2) return; const n = gun ? 1 + (f.len > 34) : clamp(Math.floor(f.len / 17), 1, 3);
      range(n, k => { const u = f.len * (k + .5) / n, x = f.A.x + f.d[0] * u; let uu = null;
        for(const du of [0, 2, -2, 4, -4, 6, -6, 8, -8]){ const xx = x + du * f.d[0]; if(u + du > WOOD + tz + .5 && u + du < f.len - WOOD - tz - .5 && fx.every(q => Math.abs(q.x - xx) > 4.5 + Math.abs(f.d[1]) * 6)){ uu = u + du; break; } }
        if(uu === null || (xw !== null && Math.abs(x - xw) < S(25) + 9) || outs.some(q => q.i === i && Math.abs(q.u - uu) < 8)) return;
        outs.push({i, u:uu}); f.slots.push([uu - tz, y0, t, hh]); }); });
    const lenO = Math.max(S(44), 34), yE = yes(o.sea, false) ? -3 : 5, yc = y0 + hh / 2;
    const shape = gun ? M.union(rect(-6, y0, t + 7, hh), rect(t, y0 - 2, 4, hh + 4), rect(t + 2, yc - 3.6, S(13), 7.2), rect(t + S(13) - 1, yc - 4.6, 4, 9.2))
      : M.union(rect(-6, y0, t + 7, hh), rrect(t, y0 - 2, 4.5, hh + 4, 1), stroke([[t + 2, yc, 5], [t + lenO * .72, lerp(yc, yE + 4, .72), 4.6]], 2), stroke([[t + lenO * .7, lerp(yc, yE + 4, .7), 5], [t + lenO * .82, lerp(yc, yE + 4, .82), 9], [t + lenO, yE + 4.6, 8]], 3));
    outs.forEach((q, k) => [1, -1].forEach(sg => { const f = F[q.i], n = [f.n[0], sg * f.n[1]], ez = [-n[1], n[0]], C = [f.A.x + f.d[0] * q.u, sg * (f.A.z + f.d[1] * q.u)];
      add({name:(gun ? "G" : "O") + (k + 1) + (sg > 0 ? "r" : "l"), outer:shape, pos:[C[0] - ez[0] * tz, 0, C[1] - ez[1] * tz], rot:[0, Math.atan2(-n[1], n[0]), 0], seq:32, stage:gun ? "guns" : "oars", sharp:true,
        marks:gun ? [{k:"line", pts:[[t + 7, yc - 3.2], [t + 7, yc + 3.2]], lw:.6}] : [{k:"line", pts:[[t + lenO * .8, lerp(yc, yE + 4, .8)], [t + lenO * .97, yE + 4.6]], lw:.5}]}); }));
  }

  /* ---------- SIDES ---------- */
  const facet = (i, sg, off) => { const f = F[i], nx = f.n[0] * off, nz = f.n[1] * off;
    return sg > 0 ? {pos:[f.A.x + nx, 0, f.A.z + nz], rot:[0, Math.atan2(-f.d[1], f.d[0]), 0], m:q => q} : {pos:[f.B.x + nx, 0, -f.B.z - nz], rot:[0, Math.atan2(-f.d[1], -f.d[0]), 0], m:q => q.map(([x, y]) => [f.len - x, y])}; };
  const mirMarks = (ms, T, len, sg) => sg > 0 ? ms : ms.map(k => Object.assign({}, k, k.pts ? {pts:T(k.pts)} : {}, k.x !== undefined ? {x:len - k.x - (k.k === "rect" ? k.w : 0)} : {}));
  const hubR = Math.hypot(6, t) / 2 + WOOD + .2, yAx = yFt + hI / 2;
  F.forEach((f, i) => {
    const X = u => f.A.x + f.d[0] * u, n = 10, us = range(n + 1, k => lerp(!i && tran ? .15 + t * Math.abs(f.n[0]) / f.d[0] : .12, f.len - .12, k / n));   /* (the outer corner stays off the stern plate) */
    let out = [...us.map(u => [u, yBot(X(u))]), ...us.slice().reverse().map(u => [u, yTop(i, X(u))])];
    const holes = f.slots.map(([u, y, w, h]) => slotR(u, y, w, h)), marks = [];
    if(xw !== null && xw > f.A.x + 1 && xw < f.B.x + 1){ f.wh = (xw - f.A.x) / f.d[0]; if(f.wh > f.len - hubR - 5) f.wh = null; }
    /* planks: lines that follow the side */
    const rows = 5; for(let r = 1; r < rows; r++){ let run = []; const flush = () => { if(run.length > 2) marks.push({k:"line", pts:[run[0], ...run.slice(1, -1).filter((_, j) => j % 4 === 3), run[run.length - 1]], lw:.4}); run = []; };
      for(let u = 1; u <= f.len - 1; u += 1){ const y = lerp(yBot(X(u)), yTop(i, X(u)), r / rows); if(holes.some(q => near(q, u, y, 1)) || (name && i === K - 1 && Math.abs(y - yN0(u, f, i)) < 4.4)) flush(); else run.push([u, y]); } flush(); }
    if(c.eye && i === K - 1){ const ux = f.len * .55, y = upF[i].y - Math.max(6, hT * .45) + (name ? 0 : 0), r = Math.min(4.4, hI * .18); if(!name) marks.push({k:"circle", x:ux, y, r, lw:.8}, {k:"circle", x:ux, y, r:r * .45, fill:true}, {k:"line", pts:[[ux - r * 1.8, y + r * .5], [ux, y + r * 1.5], [ux + r * 1.6, y + r * .7]], lw:.7}); }
    if(upF[i] !== D1 && !rays){ const d = upF[i], nn = Math.max(1, Math.floor(f.len / S(17))), hh = Math.min(S(8), hT - 7); if(hh > 4) range(nn, k => { const u = f.len * (k + .5) / nn, y = d.y - hT / 2 - hh / 2; if(i < K - 1 && !holes.some(q => near(q, u, y + hh / 2, hh / 2 + 1))) marks.push({k:"rect", x:u - S(3), y, w:S(6), h:hh, r:1, lw:.7}, {k:"line", pts:[[u, y], [u, y + hh]], lw:.4}); }); }
    if(!gear && side !== "oars" && side !== "cannons" && i > 0 && i < K - 1 && xw === null) range(2, k => { const u = f.len * (k + .5) / 2, y = yAx + 1; if(!holes.some(q => near(q, u, y, 4))) marks.push({k:"circle", x:u, y, r:2.6, lw:.7}, {k:"circle", x:u, y, r:1.5, lw:.4}); });
    if(name && i === K - 1){ const u = f.len * .46, sz = clamp((f.len - 7) / (.64 * name.length), 2.4, 6); marks.push({k:"text", text:name, x:u, y:yN0(u, f, i), size:sz}); }
    [1, -1].forEach(sg => { const T = facet(i, sg, 0), hs = holes.slice(); if(f.wh) hs.push(circle(f.wh, yAx, hubR + M.FIT_TURN, 36));
      add({name:"S" + (i + 1) + (sg > 0 ? "r" : "l"), outer:T.m(out), holes:hs.map(T.m), pos:T.pos, rot:T.rot, seq:20 + (i === 0 || i === K - 1 ? 1 : 0), stage:"sides", marks:mirMarks(marks, T.m, f.len, sg)}); });
  });
  roofs.forEach(q => { q.part.holes = q.h.map(([a, b, z0, z1]) => slotR(a, -z1, b - a, z1 - z0)); });
  function yN0(u, f, i){ return yDb - Math.min(7, hI * .28); }

  /* shields pressed onto the long tabs of the main deck */
  const SH = ["cross", "wheel", "spiral", "star", "sun"];
  shields.forEach((q, k) => [1, -1].forEach(sg => { const f = F[q.i], T = facet(q.i, sg, t), yc = yDb + tz, r = q.r;
    const em = SH[k % SH.length], mk = em === "wheel" || em === "spiral" ? pic(em, q.u, yc, r - 1.6, .6) : em === "cross" ? range(4, j => { const a = j * PI / 2 + PI / 4; return {k:"poly", pts:[[q.u + 6 * Math.cos(a - .3), yc + 6 * Math.sin(a - .3)], [q.u + (r - 2) * Math.cos(a - .32), yc + (r - 2) * Math.sin(a - .32)], [q.u + (r - 2) * Math.cos(a + .32), yc + (r - 2) * Math.sin(a + .32)], [q.u + 6 * Math.cos(a + .3), yc + 6 * Math.sin(a + .3)]], lw:.5}; }) : range(em === "star" ? 6 : 12, j => { const N = em === "star" ? 6 : 12, a = j * PI * 2 / N; return {k:"line", pts:[[q.u + 5.6 * Math.cos(a), yc + 5.6 * Math.sin(a)], [q.u + (r - 2) * Math.cos(a), yc + (r - 2) * Math.sin(a)]], lw:em === "star" ? 1 : .55}; });
    const cut = slotR(q.u - q.w / 2, yDb, q.w, t);
    add({name:"H" + (k + 1) + (sg > 0 ? "r" : "l"), outer:T.m(circle(q.u, yc, r, 44)), holes:[T.m(cut)], pos:T.pos, rot:T.rot, seq:30, stage:"shields", sharp:true, marks:mirMarks([{k:"circle", x:q.u, y:yc, r:r - 1.3, lw:.6}, ...mk], T.m, f.len, sg)}); }));

  /* ---------- the stern plate of a ship with a flat stern ---------- */
  if(tran){ const z = P[0].z + t, top = upF[0].y + t + bul + rise(0) + S(3), crest = S(7), q = [[-z, 0], [-tz + FP, 0], [-tz + FP, yDb], [tz - FP, yDb], [tz - FP, 0], [z, 0], [z, top], ...range(9, k => { const a = k / 8; return [lerp(z * .72, -z * .72, a), top + crest * Math.sin(PI * a)]; }), [-z, top]];
    const hs = [floor, ...decks.filter(d => d.end)].flatMap(d => [1, -1].map(sg => slotR(sg > 0 ? d.end[0] : -d.end[1], d.y, d.end[1] - d.end[0], t))), mk = [{k:"poly", pts:shrink(q.slice(5).concat([[-z, yDb + 5], [z, yDb + 5]]), 1.6, 0), lw:.5}].slice(1);
    [1, -1].forEach(sg => mk.push({k:"line", pts:[[sg * (z - 1.6), 3], [sg * (z - 1.6), top - 1]], lw:.5}));
    add({name:"TR", outer:q, holes:hs, pos:[0, 0, 0], rot:B, seq:19, stage:"stern", marks:mk}); const TRp = parts[parts.length - 1];
    /* the second layer: a carved frame with real windows, on toothpicks */
    const y2 = yDb + 1.4, zi = z - 2, o2 = [[-zi, y2], [zi, y2], [zi, top - 1.4], ...range(9, k => { const a = k / 8; return [lerp(zi * .72, -zi * .72, a), top - 1.4 + crest * Math.sin(PI * a)]; }), [-zi, top - 1.4]], wins = [], m2 = [];
    decks.filter(d => d.end && d !== D1).forEach(d => { const hh = hT - 7.5, ww = Math.min(S(11), (2 * zi - 17) / 3); if(hh > 5 && ww > 4) range(3, k => { const x = (k - 1) * (ww + 4.2), y = d.y - hT + 4; wins.push(rrect(x - ww / 2, y, ww, hh, 1.4)); TRp.marks.push({k:"line", pts:[[x, y], [x, y + hh]], lw:.6}, {k:"line", pts:[[x - ww / 2, y + hh * .55], [x + ww / 2, y + hh * .55]], lw:.6}); }); });
    const yT = upF[0].y + t + bul * .62; if(name) m2.push({k:"text", text:name, x:0, y:yT, size:clamp(2 * zi * .86 / (.64 * name.length), 2.4, 7)}); else m2.push(...pic(emb === "none" || emb === "stripes" ? "star" : emb, 0, lerp(yT, top + crest, .45), Math.min(5, crest * .8), .5));
    m2.push({k:"line", pts:[[-zi + 1.6, y2 + 1.4], [zi - 1.6, y2 + 1.4]], lw:.5}, ...[1, -1].map(sg => ({k:"line", pts:[[sg * (zi - 1.4), y2 + 2], [sg * (zi - 1.4), top - 3]], lw:.5})));
    const dw = dowels(o2, [...wins, ...hs], 3); if(dw.length > 1){ TRp.holes.push(...dw); add({name:"TS", outer:o2, holes:[...wins, ...dw.map(h => h.slice())], pos:[-t, 0, 0], rot:B, seq:23, dowel:"TR", stage:"stern", mat:"wood2", marks:m2}); } else TRp.marks.push(...m2); }
  function shrink(p, d){ return p.map(([x, y]) => [x > 0 ? x - d : x + d, y - d]); }

  /* ---------- MASTS AND SAILS ---------- */
  masts.forEach(m => {
    const {x, id} = m, sq = 40 + m.i * 10, y0 = m.foot, y1 = m.flag ? m.top - 9 : m.top, mid = (m.foot + m.top) / 2, flat = m.kind !== "square" && m.kind !== "none";
    /* the outline of a strip, stepped at every plate threaded on it */
    const strip = (yb, yt) => { const st = [m.gf, ...m.items.map(q => q.g)], ys = [yb, ...m.items.map(q => q.y), yt], r = []; st.forEach((g, k) => r.push([g, ys[k]], [g, ys[k + 1]])); return [...r, ...r.slice().reverse().map(([a, b]) => [-a, b])]; };
    let X = shift(strip(y0, y1), x, 0); const Zs = M.cut(strip(y0, m.top), rect(-tz, mid, t, m.top)), mkX = []; let hX = [];
    if(flat){ const f = flatSail(m, m.kind, m.fw, m.fy0, Math.min(y1 - 3, m.top - 6), emb); const u = unionH(X, ...f.add.map(q => shift(q, x, 0))); X = u.outer; hX = m.kind === "crane" ? u.holes : []; f.marks.forEach(k => mkX.push(Object.assign({}, k, k.pts ? {pts:shift(k.pts, x, 0)} : {}, k.x !== undefined ? {x:k.x + x} : {}))); }
    X = M.cut(X, rect(x - tz, y0 - 5, t, mid - y0 + 5));
    add({name:id + "x", outer:X, holes:hX, pos:[0, 0, -tz], seq:sq, stage:"mast", sharp:!flat, marks:mkX});
    add({name:id + "z", outer:Zs, pos:[x - tz, 0, 0], rot:V, seq:sq, stage:"mast", sharp:true});
    /* the yards: long plates with a «+» in the middle and slots for the ribs */
    const yards = m.items.filter(q => q.k === "yard");
    m.sails.forEach(q => { q.zr = q.k ? Math.max(m.sails[0].zr - 9, 13) : Math.max(q.w0 * .3, m.sails.length > 1 ? 20.4 : 14); });
    yards.forEach((q, k) => { const zs = [m.sails[k - 1], m.sails[k]].filter(Boolean).map(v => v.zr), zm = Math.max(...zs) + 7, w = Math.max(q.w / 2 + 3, zm + 3), up = [[-w, -3], [-w, 3.4], [-zm, 8], [-15, 8], [-11, q.g + WOOD + 1.5], [11, q.g + WOOD + 1.5], [15, 8], [zm, 8], [w, 3.4], [w, -3], [zm, -8], [15, -8], [11, -q.g - WOOD - 1.5], [-11, -q.g - WOOD - 1.5], [-15, -8], [-zm, -8]];
      add({name:id + "Y" + (k + 1), outer:up.map(([b, a]) => [x + a, b]), holes:[crossHole(x, 0, q.g), ...zs.flatMap(z => [z, -z].map(v => slotR(x - 3.5, v - tz, 7, t)))], pos:[0, q.y, 0], rot:H, seq:sq + 1 + k * 2, stage:"sail", mat:"wood2",
        marks:[-1, 1].flatMap(sg => [zm - 1, w - 5].map(b => ({k:"line", pts:[[x - 3, sg * b], [x + 3, sg * b]], lw:.7})))}); });
    /* the sails: ribs with teeth, flat strips pressed on them */
    m.sails.forEach(q => {
      const h = q.y1 - q.y0, n = clamp(Math.floor((h - 6.4) / 14), 1, 5), Bz = S(15) * (q.k ? .8 : 1) * Math.min(1, h / 60), pts = range(n + 1, k => [x + 5.5 + Bz * Math.sin(PI * lerp(.06, .94, k / n)), lerp(q.y0 + 3.2, q.y1 - 3.2, k / n)]);
      const fs = range(n, k => { const a = pts[k], b = pts[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return {a, l, d:[(b[0] - a[0]) / l, (b[1] - a[1]) / l]}; }), T0 = t + 1.2;
      const front = fs.flatMap(f => { const w = Math.min(8, f.l - 8.4), u0 = f.l / 2 - w / 2, u1 = f.l / 2 + w / 2, N = [f.d[1], -f.d[0]], at = (u, e) => [f.a[0] + f.d[0] * u + N[0] * e, f.a[1] + f.d[1] * u + N[1] * e]; f.w = w; return [at(0, 0), at(u0, 0), at(u0, T0), at(u1, T0), at(u1, 0)]; });
      const back = pts.map(([a, b]) => [Math.max(a - 9.5, x - 4.5), b]).reverse();
      const rib = [[x - 4.5, q.y0], [x - 3.5, q.y0], [x - 3.5, q.y0 - t], [x + 3.5, q.y0 - t], [x + 3.5, q.y0], [x + 5.5, q.y0], ...front, pts[n], [x + 5.5, q.y1], [x + 3.5, q.y1], [x + 3.5, q.y1 + t], [x - 3.5, q.y1 + t], [x - 3.5, q.y1], [x - 4.5, q.y1], ...back];
      [1, -1].forEach(sg => add({name:id + "B" + (q.k + 1) + (sg > 0 ? "r" : "l"), outer:rib, pos:[0, 0, sg * q.zr - tz], seq:sq + 2 + q.k * 2, stage:"sail", mat:"wood2", sharp:true}));
      /* the picture runs over all the strips: v = the length along the billow */
      const tot = fs.reduce((a, f) => a + f.l, 0), wAt = v => { const k = v / tot; return lerp(q.w0, q.w1, k) / 2 - S(2.5) * Math.sin(PI * k); }, art = sailArt(q.k && emb !== "stripes" ? (o.type === "clipper" || emb === "none" ? "none" : "rays") : emb, q.w0 / 2, tot, wAt);
      let v0 = 0; fs.forEach((f, k) => { const a = v0 + .12, b = v0 + f.l - .12, us = range(5, j => lerp(a, b, j / 4)), hs = [1, -1].map(sg => slotR(sg * q.zr - tz, f.l / 2 - f.w / 2, t, f.w));
        const mk = []; art.forEach(l => clipBand(l.pts, v0 + .5, v0 + f.l - .5).forEach(r => mk.push({k:"line", pts:r.map(([z, v]) => [z, v - v0]), lw:l.lw})));
        add({name:id + "P" + (q.k + 1) + (k + 1), outer:[...us.map(v => [-wAt(v), v - v0]), ...us.slice().reverse().map(v => [wAt(v), v - v0])], holes:hs, pos:[f.a[0], f.a[1], 0], rot:[0, PI / 2, Math.atan2(-f.d[0], f.d[1])], rotOrder:"ZYX", seq:sq + 7, stage:"sail", marks:mk}); v0 += f.l; });
    });
    /* the crow's nest: two rings on the mast */
    m.items.filter(q => q.k === "nest").forEach(q => [12.5, 11].forEach((r, k) => add({name:id + "N" + (k + 1), outer:circle(x, 0, r, 40), holes:[crossHole(x, 0, q.g)], pos:[0, q.y + k * t, 0], rot:H, seq:sq + 8, stage:"nest", mat:"wood2", sharp:true, marks:k ? [{k:"circle", x, y:0, r:r - 1.6}] : []})));
    /* the flag stands in the upper slot of the mast, on top of the other strip */
    if(m.flag){ const y = m.top, fl = Math.max(S(26), 20), fh = Math.max(S(13), 11), yb = y1, wave = range(7, k => [x - 4 - fl * k / 6, y + 2 + Math.sin(k * 1.05) * 1.4]);
      add({name:id + "F", outer:M.union(rect(x - 4.6, yb, 9.2, y - yb + fh + 3), [...wave, ...(m.i % 2 ? [[x - 4 - fl * .8, y + 2 + fh / 2]] : []), ...wave.slice().reverse().map(([a, b]) => [a, b + fh])]), pos:[0, 0, -tz], seq:sq + 9, stage:"flag", mat:"wood2", marks:pic(emb === "none" || emb === "stripes" ? "cross" : emb, x - 5 - fl * .42, y + 2.6 + fh / 2, fh * .34, .5)}); }
  });

  /* ---------- paddle wheels: they turn (hubs in round holes of both sides, the wheels hold them in place) ---------- */
  const fw = xw !== null && F.find(f => f.wh);
  if(fw){ const zo = fw.A.z + t, R = Math.min(yAx - 1.5, S(25)), zEnd = zo + .4 + 3 * t, sh = rect(xw - 3 + FW, yAx - tz + FP, 6 - 2 * FW, t - 2 * FP), n = 10, mv = "wheelP";
    add({name:"AX", outer:rect(xw - 3, -zEnd, 6, 2 * zEnd), pos:[0, yAx - tz, 0], rot:H, move:mv, sharp:true, mat:"wood2"});
    const pad = []; range(n, k => { const a = k * PI * 2 / n, d = PI / n; [[R * .74, a - d * .55], [R, a - d * .42], [R, a + d * .42], [R * .74, a + d * .55]].forEach(([r, b]) => pad.push([xw + r * Math.cos(b), yAx + r * Math.sin(b)])); });
    [1, -1].forEach(sg => { const nm = sg > 0 ? "r" : "l";
      add({name:"AH" + nm, outer:circle(xw, yAx, hubR, 32), holes:[sh], pos:[0, 0, sg > 0 ? zo - t : -zo], move:mv, sharp:true, mat:"wood2"});
      [0, 1].forEach(k => add({name:"PW" + (k + 1) + nm, outer:pad, holes:[sh], pos:[0, 0, sg > 0 ? zo + .4 + k * t : -zo - .4 - (k + 1) * t], move:mv, sharp:true, marks:[{k:"circle", x:xw, y:yAx, r:R * .66}, ...range(n, j => ({k:"line", pts:[[xw + 9 * Math.cos(j * PI * 2 / n), yAx + 9 * Math.sin(j * PI * 2 / n)], [xw + R * .94 * Math.cos(j * PI * 2 / n), yAx + R * .94 * Math.sin(j * PI * 2 / n)]], lw:.6}))]}));
      add({name:"PC" + nm, outer:circle(xw, yAx, 8, 32), holes:[sh], pos:[0, 0, sg > 0 ? zo + .4 + 2 * t : -zo - .4 - 3 * t], move:mv, sharp:true, mat:"wood2", marks:[{k:"circle", x:xw, y:yAx, r:6.4}]}); });
    moves[mv] = {origin:[xw, yAx, 0], axis:"z", spin:true}; }

  /* ---------- the sea: a stand of waves ---------- */
  if(yes(o.sea, false)){
    const zW = hb + t + (fw ? 3 * t + 3 : side === "none" ? 5 : 9), hS = 24, xa = [xf0 + (xf1 - xf0) * .2, xf0 + (xf1 - xf0) * .8].map(x => { while(fx.some(() => false)) x += 1; return x; }), Lw = Math.min(Lh * .96, 298), xs = Lh / 2 - Lw / 2;
    xa.forEach((x, k) => { const w = Math.max(hw(x - tz), hw(x + tz)) + t + .5, W = zW + t + 6; const arm = Math.min(6, w);
      let q = [[-W, -hS], [W, -hS], [W, 0], [w + arm, 3], [w + .1, 7], [w, 0], [-w, 0], [-w - .1, 7], [-w - arm, 3], [-W, 0]];
      [1, -1].forEach(sg => { q = M.cut(q, rect((sg > 0 ? zW : -zW - t) + FP, -hS / 2, t - 2 * FP, 40)); });
      add({name:"WC" + (k + 1), outer:q, pos:[x - tz, 0, 0], rot:V, seq:80, stage:"sea", sharp:true}); });
    const nW = 6, wave = range(nW * 8 + 1, j => [xs + Lw * j / (nW * 8), -1.5 - 3.2 * Math.cos(j / 8 * PI * 2)]);
    let w = [[xs, -hS], [xs + Lw, -hS], ...wave.slice().reverse()]; xa.forEach(x => { w = M.cut(w, rect(x - tz + FP, -hS - 5, t - 2 * FP, hS / 2 + 5)); });
    const mk = range(3, r => ({k:"line", pts:wave.filter((_, j) => j > 1 && j < nW * 8 - 1).map(([a, b]) => [a, b - 5 - r * 5]), lw:.6}));
    [1, -1].forEach(sg => add({name:"WV" + (sg > 0 ? "r" : "l"), outer:sg > 0 ? w : w.map(([a, b]) => [-a, b]), pos:[0, 0, sg > 0 ? zW : -zW], rot:sg > 0 ? null : [0, PI, 0], seq:81, stage:"sea", marks:sg > 0 ? mk : mk.map(k => Object.assign({}, k, {pts:k.pts.map(([a, b]) => [-a, b])}))}));
  }

  /* ---------- parts longer than the sheet: two halves on a dovetail; long engraved lines are cut with them ---------- */
  const out = STM.sheetSplit(parts);
  out.forEach(p => { const src = !parts.includes(p) && parts.find(q => q.name === p.name.slice(0, -1)); if(!src || !src.marks) return; const xs = p.outer.map(q => q[0]), a = Math.min(...xs) + .6, b = Math.max(...xs) - .6;
    p.marks = src.marks.flatMap(m => m.k !== "line" ? (m.x === undefined || (m.x > a && m.x < b) ? [m] : []) : clipBand(m.pts.map(([x, y]) => [y, x]), a, b).map(r => Object.assign({}, m, {pts:r.map(([y, x]) => [x, y])}))); });
  const bb = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; out.forEach(p => { const w = root.KDPlan && root.KDPlan.wbox ? root.KDPlan.wbox(p) : null; if(w) [0, 1, 2].forEach(i => { bb[i * 2] = Math.min(bb[i * 2], w.lo[i]); bb[i * 2 + 1] = Math.max(bb[i * 2 + 1], w.hi[i]); }); });
  const size = bb[0] < 1e8 ? {w:bb[1] - bb[0], h:bb[3] - bb[2], d:bb[5] - bb[4]} : {w:S(280), h:Math.max(yDt + S(60), ...masts.map(m => m.top)), d:2 * (hb + t)};
  return {parts:out, extras:[], moves, light:null, size, cam:{}, say:SAY};
}
/* a plate across the ship: half width w, y0..y1, tabs z = [a, b] on both sides, down and / or up */
function tabbedV(w, y0, y1, z, t, dn, up){
  const q = [[-w, y0]]; if(z && dn) q.push([-z[1], y0], [-z[1], y0 - t], [-z[0], y0 - t], [-z[0], y0], [z[0], y0], [z[0], y0 - t], [z[1], y0 - t], [z[1], y0]);
  q.push([w, y0], [w, y1]); if(z && up) q.push([z[1], y1], [z[1], y1 + t], [z[0], y1 + t], [z[0], y1], [-z[0], y1], [-z[0], y1 + t], [-z[1], y1 + t], [-z[1], y1]);
  q.push([-w, y1]); return q;
}
/* the pieces of a polyline [[z, v], …] with v0 ≤ v ≤ v1 */
function clipBand(p, v0, v1){
  const out = []; let run = [];
  for(let i = 0; i < p.length - 1; i++){ const a = p[i], b = p[i + 1], dv = b[1] - a[1]; let k0 = 0, k1 = 1;
    if(Math.abs(dv) < 1e-9){ if(a[1] < v0 || a[1] > v1){ if(run.length > 1) out.push(run); run = []; continue; } }
    else { const ka = (v0 - a[1]) / dv, kb = (v1 - a[1]) / dv; k0 = Math.max(0, Math.min(ka, kb)); k1 = Math.min(1, Math.max(ka, kb)); if(k0 >= k1){ if(run.length > 1) out.push(run); run = []; continue; } }
    const P0 = [lerp(a[0], b[0], k0), lerp(a[1], b[1], k0)], P1 = [lerp(a[0], b[0], k1), lerp(a[1], b[1], k1)];
    if(k0 > 0 || !run.length){ if(run.length > 1) out.push(run); run = [P0]; } run.push(P1);
    if(k1 < 1){ out.push(run); run = []; } }
  if(run.length > 1) out.push(run); return out;
}
/* what is engraved on a square sail: z across, v up; half width W, height T */
function sailArt(n, W, T, wAt){
  const L = [], edge = d => [1, -1].forEach(sg => L.push({pts:range(9, i => { const v = lerp(1.5, T - 1.5, i / 8); return [sg * (wAt(v) - d), v]; }), lw:.5}));
  edge(2.2);
  if(n === "stripes"){ for(const k of [.16, .3, .5, .64, .84]) [1, -1].forEach(sg => L.push({pts:range(9, i => { const v = lerp(1.5, T - 1.5, i / 8); return [sg * wAt(v) * k, v]; }), lw:k === .16 || k === .5 || k === .84 ? .8 : .45}));
    return L; }
  if(n === "none"){ [.33, .66].forEach(k => L.push({pts:[[-wAt(T * k) + 4, T * k], [wAt(T * k) - 4, T * k]], lw:.4})); [-.5, 0, .5].forEach(k => L.push({pts:[[W * k * .95, 3], [W * k * .9, T - 3]], lw:.35})); return L; }
  if(n === "rays"){ [-.6, -.3, 0, .3, .6].forEach(k => L.push({pts:[[W * k, 3], [W * k * .86, T - 3]], lw:.45})); return L; }
  const R = Math.min(W * .62, T * .38); (EMB[n] ? EMB[n]() : []).forEach(p => L.push({pts:p.map(([a, b]) => [a * R, T * .5 + b * R]), lw:.9}));
  return L;
}
/* a flat sail in the plane of the mast (x: + = to the bow); w ≈ half its width, from y0 to y1 */
function flatSail(m, kind, w, y0, y1, emb){
  const h = y1 - y0, add = [], marks = [], curve = (a, c, b, n) => range((n || 8) + 1, i => { const k = i / (n || 8); return [(1 - k) * (1 - k) * a[0] + 2 * k * (1 - k) * c[0] + k * k * b[0], (1 - k) * (1 - k) * a[1] + 2 * k * (1 - k) * c[1] + k * k * b[1]]; });
  const E = (x, y, r) => { if(emb !== "none" && emb !== "stripes") marks.push(...pic(emb, x, y, r, .8)); };
  if(kind === "lateen"){
    const A = [w * .92, y0 + h * .1], C = [-w * .86, y1], D = [-w * 1.0, y0 + 2];
    add.push([...curve(A, [w * .1, y0 + h * .62], C), ...curve(C, [-w * .62, y0 + h * .5], D).slice(1), ...curve(D, [0, y0 + h * .13], A).slice(1, -1)], stroke([[A[0] + 5, A[1] - 6, 6], [w * .24, y0 + h * .55, 6.5], [C[0] - 2, C[1] + 3, 5.5]], 5));
    [.3, .55, .8].forEach(k => marks.push({k:"line", pts:[[lerp(A[0], C[0], k) - 1 + w * .02, lerp(A[1], C[1], k)], [lerp(A[0], D[0], k * .98), y0 + h * .09]], lw:.4})); E(-w * .42, y0 + h * .36, Math.min(w * .32, h * .15));
  } else if(kind === "junk"){
    const n = 5, a = [], f = [], X = k => [lerp(.36, .26, k) * w, -w * (1.02 - .34 * k * k)];
    for(let i = 0; i < n; i++){ const k0 = i / n, k1 = (i + 1) / n; f.push([X(k0)[0], lerp(y0, y1, k0)]); a.push([X(k0)[1] - 1.5, lerp(y0, y1, k0)], [lerp(X(k0)[1], X(k1)[1], .5) + 3, lerp(y0, y1, (k0 + k1) / 2)]); }
    f.push([X(1)[0], y1 - h * .1]); a.push([X(1)[1], y1]);
    add.push([...f, ...a.reverse()]);
    range(n + 1, i => { const k = i / n; if(i && i < n) [0, 2].forEach(e => marks.push({k:"line", pts:[[X(k)[0] - 1, lerp(y0, y1, k) + e], [X(k)[1] + 1, lerp(y0, y1, k) + e]], lw:.7})); });
    [-.25, -.6].forEach(k => marks.push({k:"line", pts:[[w * k, y0 + 3], [w * k * .8, y1 - 4 - h * .02]], lw:.35})); E(-w * .42, y0 + h * .5, Math.min(w * .3, h * .16));
  } else if(kind === "yacht"){
    add.push([[0, y0 + h * .07], ...curve([-w * 1.02, y0 + h * .05], [-w * .62, y0 + h * .58], [-5, y1]), [0, y1]], stroke([[2, y0 + h * .05, 5.5], [-w * 1.04, y0 + h * .04, 5]], 3),
      [[0, y0 + h * .06], [w * .95, y0 + 1], ...curve([w * .95, y0 + 1], [w * .4, y0 + h * .46], [5, y0 + h * .86]).slice(1), [0, y0 + h * .86]]);
    [.24, .42, .6, .77].forEach(k => marks.push({k:"line", pts:[[-7.5, y0 + h * k], [-w * (1 - k) * .74 - 2, y0 + h * (k + .012)]], lw:.4})); marks.push({k:"line", pts:[[7, y0 + h * .1], [7, y0 + h * .8]], lw:.6}, {k:"line", pts:[[-7, y0 + h * .1], [-7, y0 + h * .94]], lw:.6});
    [.3, .55].forEach(k => marks.push({k:"line", pts:[[9, y0 + h * k * .9], [w * .92 * (1 - k * 1.08), y0 + h * k * .9 - 2]], lw:.4})); E(-w * .4, y0 + h * .32, Math.min(w * .24, h * .1));
  } else if(kind === "crane"){
    const T = [-w * 1.5, y0 + h * .62];
    add.push(stroke([[0, y0 + 4, 9], [T[0], T[1], 8]], 4), stroke([[0, y1 - 5, 8], [T[0] * .97, T[1] + 1, 7]], 4), stroke([[T[0] * .5, lerp(y0 + 4, T[1], .5), 5], [T[0] * .47, lerp(y1 - 3, T[1], .47), 5]], 2), stroke([[T[0], T[1], 6], [T[0] - 1, T[1] - h * .16, 4.6]], 2), stroke([[T[0] - 1, T[1] - h * .15, 5], [T[0] + 2, T[1] - h * .24, 5], [T[0] + 8, T[1] - h * .24, 4.5], [T[0] + 9, T[1] - h * .17, 4.2]], 3));
    marks.push({k:"line", pts:[[-7, y0 + 7], [T[0] + 6, T[1] - 1.6]], lw:.5});
  }
  return {add, marks};
}
STM.KINDS.ship = {type:Object.keys(SHIPS), L:[200, 400, 280, 10], wid:[85, 130, 100, 5], mh:[70, 130, 100, 5], tiers:["auto", "1", "2", "3"], masts:["auto", "0", "1", "2", "3"], sail:["auto", "square", "lateen", "junk", "yacht", "none"],
  sc:["auto", "1", "2"], emb:["auto", "stripes", "cross", "sun", "star", "anchor", "skull", "heart", "fish", "none"], fig:["auto", "dragon", "swan", "horse", "ram", "spear", "plain"], side:["auto", "shields", "oars", "both", "cannons", "none"], fore:["auto", "on", "off"], nest:["auto", "on", "off"], flag:["auto", "on", "off"], sea:["off", "on"]};
STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {ship:200});   /* below 200 mm the masts and yards of two- and three-masters touch */
STM.LIMFREE = Object.assign(STM.LIMFREE || {}, {ship:["wid", "mh", "tiers", "masts", "sail", "sc", "emb", "fig", "side", "fore", "nest", "flag", "sea"]});
root.STUDIO_OPT = Object.assign(root.STUDIO_OPT || {}, {tiers:"shn_", masts:"shn_", sc:"shn_", sail:"shs_", emb:"she_", fig:"shf_", side:"shd_", fore:"shy_", nest:"shy_", flag:"shy_", sea:"shy_"});
root.STK = Object.assign(root.STK || {}, {ship});
const SAY = {cheek:{en:"🐉 Bow and stern: a layer on each side, on toothpicks.", fi:"🐉 Keula ja perä: kerros kummallekin puolelle, hammastikuilla.", ru:"🐉 Нос и корма: по накладке с каждой стороны, на зубочистках.", uk:"🐉 Ніс і корма: по накладці з кожного боку, на зубочистках."}, floor:{en:"🚢 The bottom of the ship.", fi:"🚢 Laivan pohja.", ru:"🚢 Дно корабля.", uk:"🚢 Дно корабля."}, keel:{en:"⚓ The keel — the ship's backbone.", fi:"⚓ Köli — laivan selkäranka.", ru:"⚓ Киль — хребет корабля.", uk:"⚓ Кіль — хребет корабля."}, frames:{en:"🦴 The ribs: slide them down onto the keel.", fi:"🦴 Kaaret: työnnä ne ylhäältä köliin.", ru:"🦴 Рёбра: надень их на киль сверху вниз.", uk:"🦴 Ребра: надягни їх на кіль згори вниз."}, deck:{en:"🪵 The deck: lower it from above.", fi:"🪵 Kansi: laske se ylhäältä.", ru:"🪵 Палуба: опусти её сверху.", uk:"🪵 Палуба: опусти її згори."}, tier:{en:"🏰 A raised deck.", fi:"🏰 Korotettu kansi.", ru:"🏰 Верхний ярус.", uk:"🏰 Верхній ярус."}, stern:{en:"🪟 The stern: push it on from behind.", fi:"🪟 Perä: työnnä se takaa.", ru:"🪟 Корма: надень её сзади.", uk:"🪟 Корма: надягни її ззаду."}, sides:{en:"🛶 The sides: press them on from outside.", fi:"🛶 Kyljet: paina ne ulkoa.", ru:"🛶 Борта: прижми их снаружи.", uk:"🛶 Борти: притисни їх зовні."}, shields:{en:"🛡 The shields lock the sides.", fi:"🛡 Kilvet lukitsevat kyljet.", ru:"🛡 Щиты запирают борта.", uk:"🛡 Щити замикають борти."}, oars:{en:"🚣 The oars.", fi:"🚣 Airot.", ru:"🚣 Вёсла.", uk:"🚣 Весла."}, guns:{en:"💥 The cannons.", fi:"💥 Tykit.", ru:"💥 Пушки.", uk:"💥 Гармати."}, mast:{en:"⛵ The mast.", fi:"⛵ Masto.", ru:"⛵ Мачта.", uk:"⛵ Щогла."}, sail:{en:"⛵ The sail.", fi:"⛵ Purje.", ru:"⛵ Парус.", uk:"⛵ Вітрило."}, nest:{en:"👀 The crow's nest.", fi:"👀 Märssykori.", ru:"👀 Наблюдательная корзина.", uk:"👀 Кошик спостерігача."}, flag:{en:"🚩 The flag.", fi:"🚩 Lippu.", ru:"🚩 Флаг.", uk:"🚩 Прапор."}, helm:{en:"☸️ The steering wheel.", fi:"☸️ Ruori.", ru:"☸️ Штурвал.", uk:"☸️ Штурвал."}, cabin:{en:"🏠 The cabin.", fi:"🏠 Hytti.", ru:"🏠 Рубка.", uk:"🏠 Рубка."}, funnel:{en:"💨 The funnel.", fi:"💨 Savupiippu.", ru:"💨 Труба.", uk:"💨 Труба."}, sea:{en:"🌊 The sea: a stand of waves.", fi:"🌊 Meri: aaltojen muotoinen teline.", ru:"🌊 Море: подставка из волн.", uk:"🌊 Море: підставка з хвиль."}};
const DICT = {
  en:{k_ship:"Ship", k_ship_d:"Keel, ribs, decks, masts and billowed sails", o_ship_type:"Ship", o_ship_wid:"Ship width, %", o_mh:"Mast height, %", o_ship_tiers:"Decks (tiers)", o_masts:"Masts", o_sail:"Sails", o_sc:"Sails on one mast", o_emb:"Picture on the sail and flag", o_fig:"Bow figure", o_side:"On the sides", o_fore:"Raised fore deck", o_nest:"Crow's nest", o_flag:"Flags", o_sea:"Stand «sea waves»", o_ship_text:"Ship's name", ty_viking:"Viking longship", ty_galley:"Greek galley", ty_junk:"Chinese junk", ty_caravel:"Caravel", ty_galleon:"Galleon", ty_pirate:"Pirate ship", ty_clipper:"Clipper", ty_yacht:"Sailing yacht", ty_steamer:"Paddle steamer", ty_trawler:"Fishing trawler", shn_auto:"As the model", shn_0:"None", shn_1:"1", shn_2:"2", shn_3:"3", shy_auto:"As the model", shy_on:"Yes", shy_off:"No", shs_auto:"As the model", shs_square:"Square, billowed", shs_lateen:"Lateen (slanted)", shs_junk:"Junk (battened)", shs_yacht:"Yacht (two sails)", shs_none:"No sails", she_auto:"As the model", she_stripes:"Stripes", she_cross:"Cross", she_sun:"Sun", she_star:"Star", she_anchor:"Anchor", she_skull:"Skull", she_heart:"Heart", she_fish:"Fish", she_none:"No picture", shf_auto:"As the model", shf_dragon:"Dragon", shf_swan:"Swan", shf_horse:"Horse", shf_ram:"Battering ram", shf_spear:"Bowsprit", shf_plain:"Plain bow", shd_auto:"As the model", shd_shields:"Shields", shd_oars:"Oars", shd_both:"Shields and oars", shd_cannons:"Cannons", shd_none:"Nothing"},
  fi:{k_ship:"Laiva", k_ship_d:"Köli, kaaret, kannet, mastot ja pullistuvat purjeet", o_ship_type:"Laiva", o_ship_wid:"Laivan leveys, %", o_mh:"Mastojen korkeus, %", o_ship_tiers:"Kannet (kerrokset)", o_masts:"Mastot", o_sail:"Purjeet", o_sc:"Purjeita yhdessä mastossa", o_emb:"Kuva purjeessa ja lipussa", o_fig:"Keulakuva", o_side:"Kyljillä", o_fore:"Korotettu keulakansi", o_nest:"Märssykori", o_flag:"Liput", o_sea:"Teline «meren aallot»", o_ship_text:"Laivan nimi", ty_viking:"Viikinkilaiva", ty_galley:"Kreikkalainen kaleeri", ty_junk:"Kiinalainen džonkki", ty_caravel:"Karavelli", ty_galleon:"Kaljuuna", ty_pirate:"Merirosvolaiva", ty_clipper:"Klipperi", ty_yacht:"Purjevene", ty_steamer:"Siipirataslaiva", ty_trawler:"Kalastustroolari", shn_auto:"Kuten mallissa", shn_0:"Ei", shn_1:"1", shn_2:"2", shn_3:"3", shy_auto:"Kuten mallissa", shy_on:"Kyllä", shy_off:"Ei", shs_auto:"Kuten mallissa", shs_square:"Pullistuva raakapurje", shs_lateen:"Latinalaispurje", shs_junk:"Džonkkipurje", shs_yacht:"Purjeveneen purjeet", shs_none:"Ei purjeita", she_auto:"Kuten mallissa", she_stripes:"Raidat", she_cross:"Risti", she_sun:"Aurinko", she_star:"Tähti", she_anchor:"Ankkuri", she_skull:"Pääkallo", she_heart:"Sydän", she_fish:"Kala", she_none:"Ei kuvaa", shf_auto:"Kuten mallissa", shf_dragon:"Lohikäärme", shf_swan:"Joutsen", shf_horse:"Hevonen", shf_ram:"Muurinmurtaja", shf_spear:"Keulapuomi", shf_plain:"Sileä keula", shd_auto:"Kuten mallissa", shd_shields:"Kilvet", shd_oars:"Airot", shd_both:"Kilvet ja airot", shd_cannons:"Tykit", shd_none:"Ei mitään"},
  ru:{k_ship:"Корабль", k_ship_d:"Киль, рёбра, палубы, мачты и надутые паруса", o_ship_type:"Корабль", o_ship_wid:"Ширина корабля, %", o_mh:"Высота мачт, %", o_ship_tiers:"Ярусы (палубы)", o_masts:"Мачты", o_sail:"Паруса", o_sc:"Парусов на мачте", o_emb:"Рисунок на парусе и флаге", o_fig:"Фигура на носу", o_side:"По бортам", o_fore:"Палуба на носу", o_nest:"Корзина на мачте", o_flag:"Флаги", o_sea:"Подставка «волны»", o_ship_text:"Имя корабля", ty_viking:"Драккар викингов", ty_galley:"Греческая галера", ty_junk:"Китайская джонка", ty_caravel:"Каравелла", ty_galleon:"Галеон", ty_pirate:"Пиратский корабль", ty_clipper:"Клипер", ty_yacht:"Парусная яхта", ty_steamer:"Колёсный пароход", ty_trawler:"Рыбацкий траулер", shn_auto:"Как у модели", shn_0:"Нет", shn_1:"1", shn_2:"2", shn_3:"3", shy_auto:"Как у модели", shy_on:"Есть", shy_off:"Нет", shs_auto:"Как у модели", shs_square:"Прямой, надутый", shs_lateen:"Косой (латинский)", shs_junk:"Как у джонки", shs_yacht:"Как у яхты", shs_none:"Без парусов", she_auto:"Как у модели", she_stripes:"Полосы", she_cross:"Крест", she_sun:"Солнце", she_star:"Звезда", she_anchor:"Якорь", she_skull:"Череп", she_heart:"Сердце", she_fish:"Рыба", she_none:"Без рисунка", shf_auto:"Как у модели", shf_dragon:"Дракон", shf_swan:"Лебедь", shf_horse:"Конь", shf_ram:"Таран", shf_spear:"Бушприт", shf_plain:"Простой нос", shd_auto:"Как у модели", shd_shields:"Щиты", shd_oars:"Вёсла", shd_both:"Щиты и вёсла", shd_cannons:"Пушки", shd_none:"Ничего"},
  uk:{k_ship:"Корабель", k_ship_d:"Кіль, ребра, палуби, щогли й надуті вітрила", o_ship_type:"Корабель", o_ship_wid:"Ширина корабля, %", o_mh:"Висота щогл, %", o_ship_tiers:"Яруси (палуби)", o_masts:"Щогли", o_sail:"Вітрила", o_sc:"Вітрил на щоглі", o_emb:"Малюнок на вітрилі та прапорі", o_fig:"Фігура на носі", o_side:"По бортах", o_fore:"Палуба на носі", o_nest:"Кошик на щоглі", o_flag:"Прапори", o_sea:"Підставка «хвилі»", o_ship_text:"Ім'я корабля", ty_viking:"Драккар вікінгів", ty_galley:"Грецька галера", ty_junk:"Китайська джонка", ty_caravel:"Каравела", ty_galleon:"Галеон", ty_pirate:"Піратський корабель", ty_clipper:"Кліпер", ty_yacht:"Вітрильна яхта", ty_steamer:"Колісний пароплав", ty_trawler:"Рибальський траулер", shn_auto:"Як у моделі", shn_0:"Немає", shn_1:"1", shn_2:"2", shn_3:"3", shy_auto:"Як у моделі", shy_on:"Є", shy_off:"Немає", shs_auto:"Як у моделі", shs_square:"Прямий, надутий", shs_lateen:"Косий (латинський)", shs_junk:"Як у джонки", shs_yacht:"Як у яхти", shs_none:"Без вітрил", she_auto:"Як у моделі", she_stripes:"Смуги", she_cross:"Хрест", she_sun:"Сонце", she_star:"Зірка", she_anchor:"Якір", she_skull:"Череп", she_heart:"Серце", she_fish:"Риба", she_none:"Без малюнка", shf_auto:"Як у моделі", shf_dragon:"Дракон", shf_swan:"Лебідь", shf_horse:"Кінь", shf_ram:"Таран", shf_spear:"Бушприт", shf_plain:"Простий ніс", shd_auto:"Як у моделі", shd_shields:"Щити", shd_oars:"Весла", shd_both:"Щити й весла", shd_cannons:"Гармати", shd_none:"Нічого"}
};
root.STUDIO_DICT = root.STUDIO_DICT || {};
for(const l in DICT) root.STUDIO_DICT[l] = Object.assign(root.STUDIO_DICT[l] || {}, DICT[l]);
/* the ten ships in the lab's design search («корабль» → ten versions; design-variants.js KDV) */
const reg = () => {
  const V = window.KDV; if(!V || reg.done) return; reg.done = true;
  const PL = {en:"plywood 3 mm, no glue", fi:"vaneri 3 mm, ei liimaa", ru:"фанера 3 мм, без клея", uk:"фанера 3 мм, без клею"};
  V.add("ship", (I, r, page) => {
    const types = Object.keys(SHIPS), sizes = [280, 320, 240, 360], T0 = page ? V.shuffle(types, r) : types, out = [],
      /* the ship that the words name comes first */
      RX = {viking:/викинг|вікінг|драккар|viking|viikin|longship|ладь/i, galley:/галер|galley|kaleeri|грец|греч/i, junk:/джонк|junk|dzonk/i, caravel:/каравел|caravel|karavelli/i, galleon:/галеон|galleon|kaljuuna/i, pirate:/пират|пірат|pirate|piraat|merirosvo/i, clipper:/клипер|кліпер|clipper|klipperi/i, yacht:/яхт|yacht|sailboat|purjevene/i, steamer:/пароход|пароплав|steamer|höyry/i, trawler:/траулер|trawler|troolari/i},
      hit = types.filter(k => RX[k].test(String((I && I.q) || ""))), T = [...T0.filter(k => hit.includes(k)), ...T0.filter(k => !hit.includes(k))];
    T.forEach(ty => {
      const params = Object.assign(STM.defaults("ship"), {type:ty, L:sizes[(page || 0) % sizes.length]}); let m = null;
      try{ m = STM.build("ship", Object.assign({}, params, {lang:"en"})); }catch(e){ m = null; }
      if(!m || !m.parts.length) return;
      const sz = [m.size.w, m.size.d, m.size.h].map(Math.round), n = m.parts.length;
      out.push({go:"kit", kind:"ship", params, key:"kit:ship:" + ty + params.L, name:V.each(l => DICT[l]["ty_" + ty]),
        specs:[V.each(l => ({en:`${n} parts`, fi:`${n} osaa`, ru:`деталей: ${n}`, uk:`деталей: ${n}`})[l]), V.each(l => `${sz.join("×")} ${V.MM(l)}`), PL]});
    });
    return out;
  });
};
reg(); document.addEventListener("DOMContentLoaded", reg);
})(window);
