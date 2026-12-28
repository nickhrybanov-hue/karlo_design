/* Karlo_design — TANKS on real moving tracks (owner, Dec 24 2026: «насчёт танка. Его нужно полностью все танки переделать. Мне не нравится конструкция. А особенно мы начнём с гусеницы…»).
   Flat 3 mm birch, no glue. Model mm: x forward, y up, z to the right; y = 0 is the pin line of the lower track.
   - SIDES       = kd-track.js, twice (the left one is its mirror image): two plates with bearings, sprocket behind, road wheels, tension wheel in front, a real
                   chain round them. Push the tank and the tracks run. The knob of the tension wheel can be reached from below, between the sides.
   - TUB         = bulkheads and the plates of nose and tail between the two sides (tabs in closed slots).
   - MAIN PLATE  = MP lies over the tabs of both sides and of the bulkheads. Outside it is the fender.
   - UPPER HULL  = ribs along and across, on their tabs the sloped sides, glacis, tail and the deck. In the deck the turret turns: strip shaft, hub, ring, stop below.
   - TURRET      = floor and a smaller roof, a leaning wall along every edge with tabs into both.
   - GUN         = 3–5 long layers side by side, their heights follow a circle: a round barrel. Rings are slid on from the muzzle and hold the layers; the round shield is part of them.
                   It tilts on a strip shaft with hubs in two cheeks; a springy beam clicks into the notches of the disc above it and holds the gun up. */
(function(root){
"use strict";
const STM = root.STM, TR = root.KDTrack; if(!STM || !STM.mech || !TR) return;
const M = STM.mech, {circle, rect, rrect, star} = STM.geo, PI = Math.PI, FP = M.FIT_PRESS, FW = M.FIT_PRESS_W, FT = M.FIT_TURN, TH = M.TOOTHPICK_HOLE, E = 4, STEP = 8 * PI / 180;
const {euler, uni, sub} = TR, hyp = Math.hypot, range = (n, f) => Array.from({length:n}, (_, i) => f(i)), mv = (Q, x, y) => Q.map(p => [p[0] + x, p[1] + y]), neg = v => v.map(a => -a), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const inP = (Q, x, y) => { let c = false; for(let i = 0, j = Q.length - 1; i < Q.length; j = i++){ const [a, b] = Q[i], [d, f] = Q[j]; if((b > y) !== (f > y) && x < (d - a) * (y - b) / (f - b) + a) c = !c; } return c; };
const segGap = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return hyp(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
const gapTo = (Q, p) => Math.min(...Q.map((a, i) => segGap(p, a, Q[(i + 1) % Q.length]))), polyGap = (P, Q) => Math.min(...P.map(p => gapTo(Q, p)), ...Q.map(p => gapTo(P, p)));
const meets = (P, Q) => P.some(p => inP(Q, ...p)) || Q.some(p => inP(P, ...p)) || polyGap(P, Q) < .3;
const pin = (x, y) => circle(x, y, TH / 2, 14), hole = (x, y, w, h) => rect(x - w / 2, y - h / 2, w, h), pressed = (x, y, w, h) => rect(x - w / 2 + FW, y - h / 2 + FP, w - 2 * FW, h - 2 * FP), slot = (x, y, w, h) => rect(x - w / 2 + FP, y - h / 2 + FP, w - 2 * FP, h - 2 * FP);
const area2 = Q => Q.reduce((s, p, i) => { const q = Q[(i + 1) % Q.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), ccw = Q => area2(Q) < 0 ? Q.slice().reverse() : Q;

/* a part's mirror image on the other side of the tank (z → −z): the same plate turned over, its face still looks outwards */
const frameOf = r => { const [x, y, z] = r || [0, 0, 0], cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z); return [[cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz], [-cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz], [sy, -sx * cy, cx * cy]]; };
const flipV = Q => Q.map(([u, v]) => [u, -v]).reverse(), flipM = m => Object.assign({}, m, m.pts ? {pts:m.pts.map(([u, v]) => [u, -v])} : {}, m.rings ? {rings:m.rings.map(flipV)} : {}, m.y !== undefined ? {y:-m.y - (m.k === "rect" ? m.h : 0)} : {});
const mirror = p => { const [X, Y, Q] = frameOf(p.rot), m = v => [v[0], v[1], -v[2]]; return Object.assign({}, p, {outer:flipV(p.outer), holes:(p.holes || []).map(flipV), marks:(p.marks || []).map(flipM), pos:m(p.pos), rot:euler(m(X), neg(m(Y)), m(Q))}, p.sticks ? {sticks:p.sticks.map(s => Object.assign({}, s, {y:-s.y}))} : {}); };

/* plates along the edges of a clockwise outline, E inside it, their ends pulled back until neighbours do not meet */
function edges(Q, t, open, e0){
  const E = e0 === undefined ? 4 : e0;
  /* how far from the corner a plate may begin: there its inner edge meets the inner edge of its neighbour, so the corner is closed */
  const nook = i => { const m = Q.length, p = Q[(i + m - 1) % m], c = Q[i % m], q = Q[(i + 1) % m]; let a = Math.atan2(c[1] - p[1], c[0] - p[0]) - Math.atan2(q[1] - c[1], q[0] - c[0]); while(a < 0) a += 2 * PI; return a > .01 && a < PI * .6 ? (E + t) * Math.tan(a / 2) + .2 : E; };
  const G = Q.map((A, i) => { const B = Q[(i + 1) % Q.length], l = hyp(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [d[1], -d[0]], o = (open || {})[i] || []; return {i, A, len:l, d, n, u0:o[0] === undefined ? nook(i) : o[0], u1:l - (o[1] === undefined ? nook(i + 1) : o[1]), P:(u, v) => [A[0] + d[0] * u + n[0] * v, A[1] + d[1] * u + n[1] * v]}; });
  const foot = g => [g.P(g.u0, E), g.P(g.u1, E), g.P(g.u1, E + t), g.P(g.u0, E + t)];
  for(let k = 0; k < 90; k++){ let on = false; G.forEach((g, i) => { const h = G[(i + 1) % G.length]; if(meets(foot(g), foot(h))){ g.u1 -= .25; h.u0 += .25; on = true; } }); if(!on) break; }
  G.forEach(g => { g.room = g.u1 - g.u0; }); return G;
}
/* where the tabs of a plate of this length sit: [middle, width]… */
const tabsOf = (a, b, max, w0) => { const l = b - a, k = Math.min(max || 3, l > 90 ? 3 : l > 34 ? 2 : 1), w = Math.min(w0 || 12, l / k - (k > 1 ? 7 : 2)); return range(k, i => [k === 1 ? (a + b) / 2 : a + (l - w - 6) * i / (k - 1) + w / 2 + 3, Math.max(4, w)]); };
/* a strip plate u0…u1 × ±h with tabs on its two long edges */
const tabbed = (u0, u1, lo, hi, tabs, t, upOnly) => { const p = [[u0, lo]]; if(!upOnly) tabs.forEach(([c, w]) => p.push([c - w / 2, lo], [c - w / 2, lo - t], [c + w / 2, lo - t], [c + w / 2, lo])); p.push([u1, lo], [u1, hi]); tabs.slice().reverse().forEach(([c, w]) => p.push([c + w / 2, hi], [c + w / 2, hi + t], [c - w / 2, hi + t], [c - w / 2, hi])); p.push([u0, hi]); return p; };

/* ---- the ten tanks (mm at length 260) ----
   hull: hu height of the upper hull, ls how far its sides lean in, wd fender left free beside it, gl / tail length of the sloped front / tail; at: place of the turret along the deck
   plan: outline of the turret floor, right half from the back to the front [x, z] (x = 0 is the pivot); lean: how much smaller its roof is all round; h wall height; gun: barrel out of the turret, R its radius
   gear: what hangs on it (drums, tools, links = spare track links, rails, bin, box = boxes on the fenders, mg, vents, rack) */
const TANKS = {
  medium:   {hu:16, ls:14, wd:3, gl:30, tail:15, at:.60, plan:[[-39, 22], [-26, 36], [16, 40], [35, 24]], lean:5, h:23, gun:96, R:6, cup:true, gear:"drums tools rails mg vents", disc:"star", tread:"chevron"},
  heavy:    {hu:20, ls:3, wd:13, gl:12, tail:4, at:.52, plan:[[-50, 22], [-40, 36], [26, 39], [36, 30]], lean:2.5, h:25, gun:112, R:7.5, brake:true, cup:true, gear:"tools box links mg vents bin", disc:"plain", tread:"bars"},
  light:    {hu:14, ls:9, wd:9, gl:44, tail:12, at:.46, plan:[[-38, 23], [-25, 35], [18, 36], [34, 22]], lean:5, h:24, gun:62, R:6, cup:true, gear:"tools box mg rails", disc:"holes", tread:"dots"},
  classic:  {hu:21, ls:4, wd:6, gl:34, tail:6, at:.50, plan:[[-43, 18], [-35, 31], [-16, 41], [16, 42], [33, 32], [40, 22]], lean:4, h:24, gun:72, R:6, cup:true, gear:"tools links mg vents bin", disc:"spokes", tread:"bars"},
  modern:   {hu:13, ls:5, wd:6, gl:56, tail:5, at:.42, plan:[[-60, 34], [-48, 42], [8, 45], [42, 22]], lean:5, h:26, gun:122, R:7.5, cup:true, skirt:true, gear:"rack links vents smoke", disc:"plain", tread:"bars"},
  destroyer:{hu:15, ls:12, wd:4, gl:46, tail:12, at:.30, plan:[[-46, 34], [-34, 40], [14, 42], [38, 24]], lean:7, h:25, gun:138, R:7.5, brake:true, cup:false, gear:"tools rails links bin", disc:"star", tread:"chevron"},
  antiair:  {hu:16, ls:8, wd:8, gl:32, tail:10, at:.46, plan:[[-42, 30], [-32, 42], [18, 44], [36, 36]], lean:4, h:24, gun:88, R:6, twin:true, brake:true, cup:false, radar:true, gear:"box vents smoke", disc:"holes", tread:"bars"},
  rocket:   {hu:17, ls:6, wd:8, gl:28, tail:8, at:.42, plan:[[-42, 34], [-32, 43], [20, 44], [35, 41]], lean:3, h:26, gun:70, R:7.5, twin:true, rocket:true, cup:false, gear:"tools box rack", disc:"spokes", tread:"chevron"},
  recon:    {hu:13, ls:10, wd:3, gl:58, tail:20, at:.40, plan:[[-38, 22], [-26, 33], [16, 34], [34, 20]], lean:5, h:24, gun:56, R:6, brake:true, cup:true, radar:true, gear:"drums links rails smoke", disc:"spokes", tread:"dots"},
  cartoon:  {hu:22, ls:12, wd:3, gl:24, tail:18, at:.54, plan:[[-44, 19], [-36, 35], [-18, 44], [12, 45], [32, 36], [40, 24]], lean:8, h:30, gun:44, R:7.5, brake:true, cup:true, gear:"tools rails mg", disc:"star", tread:"dots"}
};

function tank(o){
  const t = +o.ply || 3, base = TANKS[o.type] || TANKS.medium, yes = (v, d) => v === "on" ? true : v === "off" ? false : !!d, name = String(o.text || "").trim().slice(0, 12), has = {};
  base.gear.split(" ").forEach(k => { has[k] = true; });
  const sp = Object.assign({}, base, {brake:yes(o.brake, base.brake), cup:yes(o.cup, base.cup), skirt:yes(o.skirt, base.skirt)}), sL = (+o.L || 260) / 260; has.box = yes(o.boxes, has.box); if(has.box){ sp.wd = Math.max(sp.wd, 9); sp.ls = Math.min(sp.ls, 8); } if(o.guns === "1") sp.twin = false; if(o.guns === "2") sp.twin = true;
  const ts = 1.13 * (.6 + .4 * sL); sp.plan = base.plan.map(([x, z], i, a) => [x * ts, Math.max(z * 1.13, sp.twin && i > 0 ? (i === a.length - 1 ? (base.R > 7 ? 39 : 33) : 43) : 0)]);
  const SKO = sp.skirt ? 6 * t + 9.6 - TR.SW - 1.8 : 0, WI = 21, GAP = 3 * t, zB = WI + t + GAP, Zc = zB + 2 * t + 1.2 + TR.ZW(t), FL = Zc + TR.SW + 1.8 + SKO;   /* inner face of a side, its outer plate, middle of a track, edge of the fender */
  const parts = [], moves = {}, put = q => { parts.push(Object.assign({holes:[], t, mat:"wood"}, q)); return parts[parts.length - 1]; };
  /* a plate from its frame: X, Y = its own axes, p = the place of its zero; its face looks along X × Y */
  const plate = (nm, p, X, Y, outer, q) => { const r = put(Object.assign({name:nm, outer:ccw(outer), pos:p, rot:euler(X, Y, cross(X, Y))}, q)); FR.set(r, {p, X, Y, N:cross(X, Y)}); return r; }, FR = new Map(), FX = [1, 0, 0], UP = [0, 1, 0], BZ = [0, 0, -1];
  const flat = (nm, y, Q, q) => plate(nm, [0, y, 0], FX, BZ, Q.map(([x, z]) => [x, -z]), q);   /* lying: outline in x, z; its own y = −z */
  const far = (P, q, g, w) => q.every(p => inP(P.outer, ...p) && gapTo(P.outer, p) > w) && P.holes.every(h => polyGap(h, q) > g && !meets(h, q));

  /* ---------- the two sides ---------- */
  const tie = [], fronts = [];
  const side = {gap:GAP, plate:(G, KEEP, hull, Q) => {
    const S = G.S, yM = S[1] + TR.RP + 11.6, a1 = -38 * PI / 180, R1 = 29, tp = (a, r) => [Q[0] + r * Math.cos(a), Q[1] + r * Math.sin(a)], xF = Q[0] + R1, xR = S[0] - 25;
    /* front: down from the main plate, then sloped under the nose */
    const yC = Q[1] + (R1 - (xF - Q[0]) * Math.cos(a1)) / Math.sin(a1), low = tp(a1, R1), d = [Math.sin(a1), -Math.cos(a1)], P2 = [low[0] + d[0] * 15, low[1] + d[1] * 15];
    const Q0 = hull(KEEP.flatMap(([c, r]) => circle(c[0], c[1], r + 1, 40)).concat([[xF, yC], P2, [xF, yM], [xR, yM], [xR, S[1] + 2], [xR + 7, S[1] - 19]]));
    const T3 = [xR + 14, (xR + xF) / 2, xF - 14], hold = [], shape = uni(Q0, ...T3.map(x => rect(x - 7, yM - 1, 14, t + 1)));
    Object.assign(side, {G, KEEP, Q, yM, xF, xR, yC, T3});
    /* plates across the front and the tail: outline, going clockwise round the tank */
    const FRN = [[xF, yM], [xF, yC], P2, [xR + 7, S[1] - 19], [xR, S[1] + 2], [xR, yM]], K = edges(FRN, t, {0:[.4, E], 1:[E, E], 3:[E, E], 4:[E, .4]});
    [0, 1, 3, 4].forEach(i => { const g = K[i]; if(g.room < 9) return; const w = Math.min(10, g.room - 4), c = Math.max((g.u0 + g.u1) / 2, i === 0 ? E + w / 2 : 0); fronts.push(Object.assign(g, {tab:[c, w], id:["N1", "N2", "", "N3", "N4"][i]})); hold.push(ccw([[c - w / 2 + FP, E + FP], [c + w / 2 - FP, E + FP], [c + w / 2 - FP, E + t - FP], [c - w / 2 + FP, E + t - FP]].map(([u, v]) => g.P(u, v)))); });
    /* bulkheads between two road wheels: two tabs into the sides, one up into the main plate */
    const ok = q => q.every(p => inP(Q0, ...p) && gapTo(Q0, p) > 3.4) && hold.every(h => polyGap(h, q) > 4) && KEEP.every(([c]) => q.every(p => hyp(p[0] - c[0], p[1] - c[1]) > 14.6)) && KEEP.every(([c, r]) => r > 12 ? q.every(p => hyp(p[0] - c[0], p[1] - c[1]) > r + 3.4) : true);
    const mid = range(G.road.length - 1, i => (G.road[i][0] + G.road[i + 1][0]) / 2).filter(x => KEEP.every(([c, r]) => Math.abs(c[0] - x) > r + t / 2 + .5)), use = mid.length > 3 ? [mid[0], mid[mid.length - 1]] : mid.slice(0, 2);
    use.forEach(x => { const ys = []; for(let y = 2; y < yM - 12; y += .5){ const q = rect(x - t / 2 + FP, y + FP, t - 2 * FP, 10 - 2 * FP); if(ok(q) && (!ys.length || y > ys[ys.length - 1] + 18)) ys.push(y); } if(ys.length){ const two = ys.length > 1 ? [ys[0], ys[ys.length - 1]] : ys; tie.push({x, ys:two}); two.forEach(y => hold.push(rect(x - t / 2 + FP, y + FP, t - 2 * FP, 10 - 2 * FP))); } });
    return {shape, hold, want:[[S[0] + 26, .5], [0, .5], [G.I[0] - 30, .5], [G.road[1][0] - 14, 0]], marks:[]}; }};
  const run = TR.kit({ply:t, L:o.L || 260, rw:o.rw, disc:o.disc && o.disc !== "auto" ? o.disc : base.disc, tread:o.tread && o.tread !== "auto" ? o.tread : base.tread, side}), {yM, xF, xR, T3, G} = side, chainAt = Math.min(...run.chain.links.flatMap(l => l.ids));
  const key = (k, s) => k + (s ? "L" : "R"), chain = [], links = [];
  [0, 1].forEach(s => { for(const k in run.moves){ const m = run.moves[k]; moves[key(k, s)] = Object.assign({}, m, {origin:[m.origin[0], m.origin[1], 0]}); }
    const all = run.parts.map(p => { const q = Object.assign({}, p, {pos:[p.pos[0], p.pos[1], p.pos[2] + Zc]}), r = s ? mirror(q) : q; r.name = p.name + (s ? "l" : "r"); if(p.move) r.move = key(p.move, s); const late = p.stage === "outer" || p.stage === "caps"; r.seq = (late ? 40 : 1) + s + (p.seq || 0) / 100; if(!late) r.unit = "side" + s; return r; });
    all.slice(0, chainAt).forEach(p => parts.push(p)); chain.push(all.slice(chainAt)); });

  /* ---------- the tub ---------- */
  const tub = {};
  fronts.forEach((g, i) => { const X = [g.d[0], g.d[1], 0], N = [-g.n[0], -g.n[1], 0], Y = cross(N, X), p = g.P(0, E + t); tub[g.id] = plate(g.id, [p[0], p[1], 0], X, Y, tabbed(g.u0, g.u1, -WI, WI, [g.tab], t), {seq:5 + i / 10, stage:"tub", sharp:true, marks:g.id === "N2" ? range(5, k => ({k:"line", pts:[[(g.u0 + g.u1) / 2 - 2, -8 + k * 4], [(g.u0 + g.u1) / 2 + 2, -8 + k * 4]], lw:.6})) : []}); tub[g.id].g = g; });
  tie.forEach(({x, ys}, i) => { const lo = Math.max(1.5, ys[0] - 4), body = rect(-WI, lo, 2 * WI, yM - lo); plate("BH" + (i + 1), [x - t / 2, 0, 0], BZ, UP, uni(body, ...ys.map(y => rect(-WI - t, y, 2 * (WI + t), 10)), rect(-7, yM - 1, 14, t + 1)), {seq:5.6 + i / 10, stage:"tub", sharp:true, holes:[circle(0, (lo + yM) / 2, 7.5, 40)]}); });

  /* ---------- the main plate ---------- */
  const x0 = Math.min(xR - 1, G.S[0] - TR.RP - 10), x1 = Math.max(xF, G.I[0] + G.ri + 10), yT = yM + t, MP = {holes:[], outer:rect(x0, -FL, x1 - x0, 2 * FL)}, mslot = (x, z, w, d) => MP.holes.push(slot(x, -z, w, d));
  [1, -1].forEach(s => { T3.forEach(x => { mslot(x, s * (WI + t / 2), 14, t); mslot(x, s * (zB + t / 2), 14, t); }); }); tie.forEach(({x}) => mslot(x, 0, t, 14));

  /* ---------- the upper hull: ribs along and across, sloped armour on their tabs ---------- */
  const hu = sp.hu, yH = yT + hu, ang = q => { const l = hyp(hu, q); return {c:q / l, s:hu / l, k:q / hu, l}; };   /* a face that leans in by q over the height: cos, sin, cot, length */
  const B = ang(sp.ls), F = ang(sp.gl * sL), T = ang(sp.tail * sL), zb = FL - sp.wd - SKO - t / B.s, zt = zb - sp.ls, X0 = xR + 1 + t / T.s, X1 = xF - t / F.s, C0 = X0 + sp.tail * sL, C1 = X1 - sp.gl * sL;
  const dx0 = C0 - t / T.s - .4, dx1 = C1 + t / F.s + .4, dz = zt + t / B.s + .4, DQ = [[dx0, -dz], [dx1, -dz], [dx1, dz], [dx0, dz]];
  const plan = sp.plan, lo = plan[0][0], hi = plan[plan.length - 1][0], hubR = 9.6, ringR = 21, keepR = hubR + FT + 5, xT = Math.max(C0 + ringR + 1, Math.min(C1 - ringR + 3, C0 + (C1 - C0) * sp.at)), zr = keepR + t / 2 + 1.2;
  const DK = flat("DK", yH, DQ, {seq:60, stage:"deck", unit:"top", round:2, marks:[]}); DK.holes.push(circle(xT, 0, hubR + FT, 56));
  /* the ribs across stand where the main plate and the stop of the turret leave room */
  const cut4 = 4 / hu, foot0 = X0 + T.k * 4, foot1 = X1 - F.k * 4, crossAt = (from, to) => { const d = to > from ? 1 : -1; for(let x = from; d * x < d * to; x += d) if(Math.abs(x - xT) > keepR + t / 2 + 1 && [-1, 1].every(s => far(MP, slot(x, s * (zr + 10), t, 9), 3.4, 3))) return x; return null; }; void cut4;
  const CX = [crossAt(C0 + 5, xT - keepR), crossAt(C1 - 5, xT + keepR)].filter(x => x !== null); if(CX.length < 2){ const m = crossAt(X0 + 14, xT - keepR); if(m !== null && !CX.includes(m)) CX.unshift(m); }
  CX.forEach(x => [-1, 1].forEach(s => mslot(x, s * (zr + 10), t, 9)));
  const ribIn = x => hu - Math.max(0, x > C1 ? (x - C1) / F.k : 0, x < C0 ? (C0 - x) / T.k : 0), ribT = [], upT = [];
  const seek = (want, w, ok, out) => { for(let d = 0; d < 40; d += 1) for(const s of [1, -1]){ const x = want + s * d; if(out.every(q => Math.abs(q - x) > w + 9) && CX.every(c => Math.abs(c - x) > w / 2 + t / 2 + 3) && ok(x)){ out.push(x); return; } } };
  [X0 + 18, (X0 + X1) / 2, X1 - 20].forEach(x => seek(x, 10, q => q - 5 > foot0 + 2 && q + 5 < foot1 - 2 && [-1, 1].every(s => far(MP, slot(q, s * zr, 10, t), 3.4, 3)), ribT));
  [C0 + 10, C1 - 10].forEach(x => seek(x, 9, q => q - 4.5 > C0 + 2 && q + 4.5 < C1 - 2 && [-1, 1].every(s => far(DK, slot(q, s * zr, 9, t), 3.4, 3)), upT));
  const slopeTab = (A, D, c, w) => { const n = [-D[1], D[0]], P = (u, v) => [A[0] + D[0] * u + n[0] * v, A[1] + D[1] * u + n[1] * v]; return ccw([P(c - w / 2, -1), P(c + w / 2, -1), P(c + w / 2, t), P(c - w / 2, t)]); };
  const gU = [t * F.k + .2, F.l - .2], tU = [.2, T.l - t * T.k - .2], gT = gU[1] - gU[0] > 13 ? [[Math.min((gU[0] + gU[1]) / 2, F.l - 4 / F.s - 6), Math.min(12, gU[1] - gU[0] - 8)]] : [], tT = tU[1] - tU[0] > 11 ? [[(tU[0] + tU[1]) / 2 + 1, Math.min(10, tU[1] - tU[0] - 7)]] : [];
  /* a rib along: its outline carries deck, glacis and tail; notches from above for the ribs across */
  const ribQ = (() => { let q = uni([[foot0, yT], [foot0, yT + 4], [C0, yH], [C1, yH], [foot1, yT + 4], [foot1, yT]].reverse(), ...ribT.map(x => rect(x - 5, yT - t, 10, t + 1)), ...upT.map(x => rect(x - 4.5, yH - 1, 9, t + 1)), ...gT.map(([c, w]) => slopeTab([C1, yH], [F.c, -F.s], c, w)), ...tT.map(([c, w]) => slopeTab([X0, yT], [T.c, T.s], c, w))); CX.forEach(x => { q = sub(q, rect(x - t / 2 + FP, yT + hu / 2, t - 2 * FP, hu)); }); return q; })();
  [1, -1].forEach(s => { plate("RB" + (s > 0 ? "r" : "l"), [0, 0, s * zr - t / 2], FX, UP, ribQ.map(p => p.slice()), {seq:51, stage:"ribs", sharp:true}); ribT.forEach(x => mslot(x, s * zr, 10, t)); upT.forEach(x => DK.holes.push(slot(x, -s * zr, 9, t))); });
  const sv = (B.l + 0) / 2, sw = Math.min(8, B.l - t * B.k - 8), zAt = y => zb - y * B.k;
  CX.forEach((x, i) => { const top = ribIn(x) - .2, arm = s => { const c = [s * (zb - sv * B.c), yT + sv * B.s], D = [-s * B.c, B.s], n = [s * B.s, B.c], P = (u, v) => [c[0] + D[0] * u + n[0] * v, c[1] + D[1] * u + n[1] * v]; return ccw([P(-sw / 2, -1), P(sw / 2, -1), P(sw / 2, t), P(-sw / 2, t)]); };
    let q = uni(ccw([[-zAt(2), yT], [zAt(2), yT], [zAt(2), yT + 2], [zAt(top), yT + top], [-zAt(top), yT + top], [-zAt(2), yT + 2]]), arm(1), arm(-1), ...[-1, 1].map(s => rect(s * (zr + 10) - 4.5, yT - t, 9, t + 1))); [-1, 1].forEach(s => { q = sub(q, rect(s * zr - t / 2 + FP, yT - 9, t - 2 * FP, 9 + hu / 2)); });
    plate("CB" + (i + 1), [x - t / 2, 0, 0], BZ, UP, q, {seq:52 + i / 10, stage:"ribs", sharp:true}); });
  /* sloped sides: they stand on the main plate, deck and glacis lie over their edges */
  const vTop = (hu - t * B.c) / B.s - .15, SA = {}, xEnd = (v, f) => { const y = v * B.s + t * B.c; return f ? X1 - y * F.k - .3 : X0 + y * T.k + .3; };
  [1, -1].forEach(s => { const nm = s > 0 ? "r" : "l", P = SA[nm] = plate("SA" + nm, [0, yT, s * zb], [s, 0, 0], [0, B.s, -s * B.c], [[xEnd(2, 0), .15], [xEnd(2, 1), .15], [xEnd(2, 1), 2], [xEnd(vTop, 1), vTop], [xEnd(vTop, 0), vTop], [xEnd(2, 0), 2]].map(([x, v]) => [s * x, v]), {seq:s > 0 ? 53 : 53.5, stage:"armour", sharp:true, marks:[], holes:CX.map(x => slot(s * x, sv, t, sw))}); P.side = s; });
  const hw = y => zb - y * B.k + t / B.s, slab = (nm, p, D, U, y, tabs, sq) => plate(nm, p, [D[0], D[1], 0], BZ, [[U[0], -hw(y(U[0]))], [U[1], -hw(y(U[1]))], [U[1], hw(y(U[1]))], [U[0], hw(y(U[0]))]], {seq:sq, stage:"armour", sharp:true, marks:[], holes:tabs.flatMap(([c, w]) => [-1, 1].map(s => slot(c, -s * zr, w, t)))});
  const GL = slab("GL", [C1, yH, 0], [F.c, -F.s], gU, u => hu - u * F.s, gT, 54), TL = slab("TL", [X0, yT, 0], [T.c, T.s], tU, u => u * T.s, tT, 54.2);

  /* ---------- things on a plate ---------- */
  /* a stack of layers on toothpicks: outlines round (u, v) of the plate; looks for free wood nearest to the wished place */
  const fits = (P, u, v, off, w) => off.every(([a, c]) => { const p = [u + a, v + c]; return inP(P.outer, ...p) && gapTo(P.outer, p) > w && P.holes.every(h => gapTo(h, p) > 3.6 && !inP(h, ...p)); });
  const taken = new Map(), clearOf = (P, Q, g) => (taken.get(P) || []).every(q => polyGap(q, Q) > g && !meets(q, Q)), take = (P, Q) => { taken.set(P, (taken.get(P) || []).concat([Q])); };
  const stick = (P, nm, want, off, L, q, d) => { let b = null; const [du, dv] = Array.isArray(d) ? d : [d === undefined ? 5 : d, d === undefined ? 5 : d]; const box = ccw(L.reduce((a, l) => Math.abs(area2(l)) > Math.abs(area2(a)) ? l : a));
    for(let i = -du; i <= du; i++) for(let j = -dv; j <= dv; j++){ const u = want[0] + i, v = want[1] + j, r = hyp(i, j); if((!b || r < b[2]) && fits(P, u, v, off, 3.4)){ const Q = mv(box, u, v); if(clearOf(P, Q, .8) && (q.over || Q.every(p => inP(P.outer, ...p)))) b = [u, v, r]; } }
    if(!b) return null; const [u, v] = b, f = FR.get(P); take(P, mv(box, u, v)); off.forEach(([a, c]) => P.holes.push(pin(u + a, v + c)));
    L.forEach((l, k) => { const p = f.p.map((x, i) => x + f.N[i] * (t * (k + 1))), r = plate(nm + (L.length > 1 ? k + 1 : ""), p, f.X, f.Y, mv(l, u, v), Object.assign({mat:"wood2", sharp:true, unit:P.unit, move:P.move}, q, {over:undefined, top:undefined, seq:(q.seq || P.seq + .05) + k * .001, holes:((q.cut && q.cut[k]) || []).map(h => mv(h, u, v)).concat(off.map(([a, c]) => pin(u + a, v + c))), marks:k === L.length - 1 && q.top ? q.top(u, v) : []})); delete r.over; delete r.top; delete r.cut; if(k === L.length - 1) b[3] = r; }); return b; };
  /* a small plate standing on edge on another: tabs [middle, width]… in closed slots; outline (a along, h out of the plate) */
  const stand = (P, nm, want, dir, tabs, Q, q, d) => { const D = [Math.cos(dir), Math.sin(dir)], at = (u, v, a, c) => [u + D[0] * a - D[1] * c, v + D[1] * a + D[0] * c]; d = d === undefined ? 4 : d; let b = null; const as = Q.map(p => p[0]), a0 = Math.min(...as), a1 = Math.max(...as), slots = (u, v) => tabs.map(([c, w]) => ccw([[c - w / 2 + FP, -t / 2 + FP], [c + w / 2 - FP, -t / 2 + FP], [c + w / 2 - FP, t / 2 - FP], [c - w / 2 + FP, t / 2 - FP]].map(([a, e]) => at(u, v, a, e)))), print = (u, v) => ccw([[a0, -t / 2], [a1, -t / 2], [a1, t / 2], [a0, t / 2]].map(([a, e]) => at(u, v, a, e)));
    for(let i = -d; i <= d; i++) for(let j = -d; j <= d; j++){ const u = want[0] + i, v = want[1] + j, r = hyp(i, j); if((!b || r < b[2]) && slots(u, v).every(h => far(P, h, 3.4, 2.4)) && clearOf(P, print(u, v), .8)) b = [u, v, r]; }
    if(!b) return null; const [u, v] = b, f = FR.get(P), w3 = k => f.X.map((x, i) => x * k[0] + f.Y[i] * k[1]), X = w3(D), Z = cross(X, f.N), p0 = w3([u, v]), p = f.p.map((x, i) => x + p0[i] + f.N[i] * t - Z[i] * t / 2); take(P, print(u, v)); P.holes.push(...slots(u, v));
    plate(nm, p, X, f.N, uni(ccw(Q), ...tabs.map(([c, w]) => rect(c - w / 2, -t, w, t + 1))), Object.assign({mat:"wood2", sharp:true, unit:P.unit, move:P.move, seq:P.seq + .05}, q)); return b; };
  const mid = (a, b) => (a + b) / 2, bolt = (Q, g, step) => { const c = ccw(Q), out = []; c.forEach((a, i) => { const b = c[(i + 1) % c.length], l = hyp(b[0] - a[0], b[1] - a[1]), n = Math.floor((l - 2 * g) / step), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; if(n > 0) range(n, k => { const u = g + (l - 2 * g) * k / n; out.push({k:"circle", x:a[0] + d[0] * u - d[1] * g, y:a[1] + d[1] * u + d[0] * g, r:.5, fill:true}); }); }); return out; };   /* rivets along the edges */
  const bolted = (P, g, step) => P.marks.push(...bolt(P.outer, g, step).filter(m => P.holes.every(h => gapTo(h, [m.x, m.y]) > 1.4 && !inP(h, m.x, m.y)) && (taken.get(P) || []).every(q => !inP(q, m.x, m.y))));
  const link = () => rrect(-(TR.P - 1.4) / 2, -TR.SW, TR.P - 1.4, 2 * TR.SW, 1.6), turned = Q => Q.map(([x, y]) => [-y, x]), rcap = (w, h) => rrect(-w / 2, -h / 2, w, h, Math.min(w, h) / 2 - .05);
  const treads = (u, v, tu) => [-5.2, 5.2].map(a => ({k:"line", pts:(tu ? [[-TR.SW + 1.6, a], [TR.SW - 1.6, a]] : [[a, -TR.SW + 1.6], [a, TR.SW - 1.6]]).map(([x, y]) => [x + u, y + v]), lw:1.1}));

  /* ---------- the turret on its pivot ---------- */
  const rise = t + .3, yDk = yH + t, yF = yDk + rise, yG0 = yF + t, H = sp.h, yR = yG0 + H, lean = sp.lean, a = Math.atan2(lean, H), ca = Math.cos(a), sa = Math.sin(a), EO = 2.8, tt = t / ca, tn = lean / H;
  const outl = pl => pl.map(([x, z]) => [xT + x, z]).concat(pl.slice().reverse().map(([x, z]) => [xT + x, -z])), PQ = outl(plan), TK = edges(PQ, tt, {}, EO), low = Q => Q.map(([x, z]) => [x, -z]);
  /* the roof: every edge moved in by the same amount, so all walls lean by one angle */
  const RQ = TK.map((g, i) => { const h = TK[(i + TK.length - 1) % TK.length], den = h.d[0] * g.d[1] - h.d[1] * g.d[0], A = h.P(0, lean), C = g.P(0, lean), k = ((C[0] - A[0]) * g.d[1] - (C[1] - A[1]) * g.d[0]) / den; return [A[0] + h.d[0] * k, A[1] + h.d[1] * k]; });
  const TF = flat("TF", yF, PQ, {move:"tur", seq:62, stage:"turret", unit:"top", sharp:true}), RF = flat("TR", yR, RQ, {move:"tur", seq:79, stage:"roof", round:1.5, marks:[]}), both = h => { TF.holes.push(h); RF.holes.push(h.map(p => p.slice())); };
  TF.holes.push(pressed(xT, 0, 8, 2 * t));
  const ringD = (nm, y, r, sq, st, m) => flat(nm, y, circle(xT, 0, r, 60), {holes:[pressed(xT, 0, 8, 2 * t)], move:"tur", mat:"wood2", sharp:true, seq:sq, stage:st, unit:"top", marks:m || []});
  ringD("PV1", yF - t, ringR, 61.5, "pivot", [{k:"circle", x:xT, y:0, r:ringR - 2, lw:.5}]); ringD("PVh", yH, hubR, 63.3, "pivot"); ringD("PVr", yH - t - .3, keepR, 63.4, "pivot2");
  range(2, i => plate("PVs" + (i + 1), [xT, 0, (i - 1) * t], FX, UP, rect(-4, yH - t - .3, 8, yF + t - yH + t + .3), {move:"tur", mat:"wood2", sharp:true, seq:63, stage:"pivot", unit:"top"}));
  /* the gun: layers side by side round z = c; heights follow a circle of radius R */
  const R = sp.R, nk = R > 7 ? 2 : 1, cs = sp.twin ? [-1, 1].map(s => s * t * 4) : [0], xW = xT + hi - EO - tt - lean, RB = 9.8, xa = xW - RB - 1.2, yG = yG0 + Math.max(12.2, H / 2 - .8), hK = k => 2 * Math.sqrt(R * R - (k * t) * (k * t)) * (k ? .985 : 1);
  const Zm = cs[cs.length - 1] + (nk + .5) * t, Rh = 6.4, RS = Math.min(R + 5 + (R > 7 ? .6 : 0), yG - yG0 - .6), xc = xT + hi + 1.2, xs = xc + RS * .36, xm = Math.max(xs + RS + (sp.rocket ? 42 : 14.5), xT + hi + sp.gun * ((+o.gun || 100) / 100) * sL);
  const shield = uni(circle(xs, yG, RS, 64)), cutBack = rect(xs - 30, yG - 30, xc - xs + 30, 60), SH = sub(shield, cutBack), shP = [[xs + 1.6, yG + 4.3 + (R > 7 ? 1.4 : 0)], [xs + 1.6, yG - 4.3 - (R > 7 ? 1.4 : 0)]];
  const ax = w => pressed(xa, yG, w || 6, t), gq = {move:"gun", mat:"wood2", sharp:true, stage:"gun", unit:"barrel"}, bundle = (c, up) => ccw(uni(...range(2 * nk + 1, i => { const k = i - nk, h = hK(k) + (k ? 0 : 2 * (up || 0)); return rect(-(c + k * t) - t / 2 - .01, yG - h / 2 + FP, t + .02, h - 2 * FP); })).map(([z, y]) => [z + (Math.abs(z + c) > (nk + .4) * t ? (z + c > 0 ? -FP : FP) : 0), y]));
  const lay = (nm, z, Q, q) => plate(nm, [0, 0, z - t / 2], FX, UP, Q, Object.assign({}, gq, q)), rings = [];
  if(sp.rocket) rings.push([xm - 40, R + 3.6], [xm - 22, R + 3.6]); else { const L0 = xm - (xs + RS); if(L0 > 30) rings.push([xs + RS + 2, R + 4.2]); if(L0 > 60) rings.push([xs + RS + L0 * .46, R + 3.4], [xs + RS + L0 * .46 + t + .4, R + 3.6], [xs + RS + L0 * .46 + 2 * t + .8, R + 3.4]); if(sp.brake) rings.push([xm - 12, R + 4], [xm - 5.5, R + 4]); else rings.push([xm - 5, R + 3.4]); if(L0 <= 44 && !sp.brake) rings.push([xm - 5 - t, R + 4.2]); }
  /* a stop for every ring of the barrel (owner, Dec 28: «между ними никаких ни ограничителей, ни фиксаторов, то есть наугад нужно выставлять»): the middle layer is a little higher behind each ring, STEP a side; the holes grow step by step towards the turret. Rings side by side share one step */
  rings.sort((p, q) => p[0] - q[0]); rings.forEach((r, i) => { if(i && r[0] - rings[i - 1][0] < t + .7) r[0] = rings[i - 1][0] + t; }); const STEP = sp.twin ? .5 : .65, first = rings.filter((r, i) => !i || r[0] - rings[i - 1][0] > t + .01).map(r => r[0]), lift = x => STEP * (first.filter(f => f > x + .01).length); rings.forEach(r => { r[1] = Math.min(sp.twin ? 4 * t - .3 : 99, r[1] + .8 * lift(r[0])); });   /* only outside the shield: inside, the roof is close */
  cs.forEach((c, j) => range(2 * nk + 1, i => { const k = i - nk, h = hK(k), z = c + k * t; let tip = rect(xa, yG - h / 2, xm - xa, h);
    if(sp.rocket){ const w = Math.max(0, 1 - Math.abs(k) * t / (R + .5)), n = xm + 16 * w; tip = uni(rect(xa, yG - h / 2, xm - 6 - xa, h), range(13, q => { const b = -PI / 2 + PI * q / 12; return [xm - 6.2 + (n - xm + 6.2) * Math.max(0, Math.cos(b)), yG + h / 2 * Math.sin(b)]; })); }
    if(!k) tip = uni(tip, ...first.map(f => rect(xs, yG - h / 2 - lift(f - 1), f - xs, h + 2 * lift(f - 1))));
    lay("G" + (j + 1) + "abcde"[i], z, uni(circle(xa, yG, RB, 60), tip, SH), {holes:[ax(), ...shP.map(p => pin(...p))], seq:74 + j * .1 + i * .01, marks:[]}); }));
  if(sp.twin) range(7 - 2 * nk, i => lay("GM" + (i + 1), (i - 3 + nk) * t, SH, {holes:shP.map(p => pin(...p)), seq:74.05 + i * .01}));
  [-1, 1].forEach(s => range(sp.twin ? 1 : 2, i => lay("GS" + (s > 0 ? "r" : "l") + (i + 1), s * (Zm + t * (i + .5)), sub(circle(xs - .8 * (i + 1), yG, RS - 1.2 * (i + 1), 64), cutBack), {holes:shP.map(p => pin(...p)), seq:74.3 + i * .01, marks:i || sp.twin ? [{k:"circle", x:xs, y:yG, r:RS * .5, lw:.5}] : []})));
  cs.forEach((c, j) => rings.forEach(([x, r], i) => plate("GR" + (j + 1) + (i + 1), [x, 0, 0], BZ, UP, circle(-c, yG, r, 48), Object.assign({}, gq, {holes:[bundle(c, lift(x))], seq:74.6 + i * .01, marks:[{k:"circle", x:-c, y:yG, r:r - 1.3, lw:.4}]}))));
  /* its shaft, the cheeks with the bearings, the notched disc and the springy beam that clicks into it from below */
  const z1 = Zm + .3, z2 = z1 + t + .3, zE = z2 + t, NT = 45, RN = 9.6, notched = ccw(range(NT * 4, i => { const b = (i + .5) * 2 * PI / NT / 4 - PI / 2, q = i % 4, r = q === 0 || q === 3 ? RN - .7 : RN; return [xa + r * Math.cos(b), yG + r * Math.sin(b)]; }));
  plate("GT", [0, yG - t / 2, 0], FX, BZ, uni(rect(xa - 3, -zE, 6, 2 * zE), rect(xa - 3.7, Zm, 7.4, zE - Zm)), Object.assign({}, gq, {seq:75, stage:"tilt"}));
  [1, -1].forEach(s => { const at = z => s > 0 ? z : -z - t, q = s > 0 ? "r" : "l"; plate("GH" + q, [0, 0, at(z1)], FX, UP, circle(xa, yG, Rh, 40), Object.assign({}, gq, {holes:[ax(s > 0 ? 6 : 7.4)], seq:75.2, stage:"tilt"}));
    plate("GN" + q, [0, 0, at(z2)], FX, UP, s > 0 ? notched : circle(xa, yG, RN, 48), Object.assign({}, gq, {holes:[ax(s > 0 ? 6 : 7.4)], seq:75.3, stage:"tilt"}));
    const cx = xa - 11, ct = [xa - .5, 11]; plate("GC" + q, [0, 0, at(z1)], FX, UP, tabbed(cx, xa + 10.2, yG0, yR, [ct], t), {holes:[circle(xa, yG, Rh + FT, 44)], move:"tur", seq:75.1, stage:"tilt", sharp:true}); both(slot(ct[0], -(at(z1) + t / 2), 11, t)); });
  const xk = xa - 19.5, yb = yG - RN - .35 - 1.8, nose = [[xa - 1.6, yb + 1], [xa + 1.6, yb + 1], [xa + .3, yG - RN + .6], [xa - .3, yG - RN + .6]];   /* the beam: 20 mm long, 1.8 thick, its nose in a notch */
  plate("GK", [0, 0, z2], FX, UP, uni(rect(xk - 9, yG0, 9, H), rect(xk - 1, yb, xa + 1.6 - xk + 1, 1.8), nose, rect(xk - 8, yG0 - t, 7, t + 1), rect(xk - 8, yR - 1, 7, t + 1)), {move:"tur", mat:"wood2", seq:73.5, stage:"click", sharp:true}); both(slot(xk - 4.5, -(z2 + t / 2), 7, t));
  /* the walls lean in; the front one is open at the top: the gun with its round shield is lowered into it, then the roof closes it */
  const wall = TK.map((g, i) => { if(g.room < 6) return null; const isF = i === plan.length - 1, hl = H / ca, v0 = t * tn + .05, k0 = Math.tan(cornerOf(PQ, i) / 2) * lean, k1 = Math.tan(cornerOf(PQ, (i + 1) % PQ.length) / 2) * lean, u0 = g.u0, u1 = g.u1, um = mid(u0 + k0, u1 - k1);
    const quad = (c, w, r) => ccw(low([[c - w / 2 + FP, r[0]], [c + w / 2 - FP, r[0]], [c + w / 2 - FP, r[1]], [c - w / 2 + FP, r[1]]].map(([u, v]) => g.P(u, v)))), fl = [EO - t * tn + FP, EO + tt - FP], rf = [EO + lean + FP, EO + lean + tt + t * tn - FP];
    const tb = isF ? [[u0 + k0 + 4.2, 6], [u1 - k1 - 4.2, 6]] : tabsOf(u0 + k0, u1 - k1, 2, 11), free = (P, r) => tb.filter(([c, w]) => { const h = quad(c, w, r); return h.every(p => inP(P.outer, ...p)) && P.holes.every(q => polyGap(q, h) > 2.6 && !meets(q, h)); }), dn = free(TF, fl), up = free(RF, rf); dn.forEach(([c, w]) => TF.holes.push(quad(c, w, fl))); up.forEach(([c, w]) => RF.holes.push(quad(c, w, rf)));
    const Y = [-g.n[0] * -1 * sa, ca, g.n[1] * sa], X = [g.d[0], 0, g.d[1]], N = cross(X, Y), b0 = g.P(0, EO), p = [b0[0] - N[0] * t, yG0 - N[1] * t, b0[1] - N[2] * t];
    let q = uni(ccw([[u0, v0], [u1, v0], [u1 - k1, hl], [u0 + k0, hl]]), ...dn.map(([c, w]) => rect(c - w / 2, (-t + t * sa) / ca + .02, w, t + v0 + 1)), ...up.map(([c, w]) => rect(c - w / 2, hl - 1, w, t / ca + .98)));
    if(isF){ const W2 = Zm + .8; q = sub(q, rect(g.len / 2 - W2, (yG - yG0 - R - 1.2) / ca, 2 * W2, H + 12)); }
    const w = plate("TW" + (i + 1), p, X, Y, q, {move:"tur", seq:isF ? 73 : 77 + i * .01, stage:isF ? "turret" : "walls", sharp:true, marks:[]}); w.um = um; w.hl = hl; w.room2 = u1 - k1 - u0 - k0; w.isF = isF; return w; });
  moves.tur = {origin:[xT, 0, 0], axis:"y", open:(+o.aim || 0) ? +o.aim * PI / 180 : .85, tap:.85}; moves.gun = {origin:[xa, yG, 0], axis:"z", open:(Math.round((+o.elev || 0) / 8) * STEP) || STEP, tap:STEP, parent:"tur"};

  /* ---------- on the turret ---------- */
  const nP = plan.length, sideW = [0, 1].map(s => wall.filter((w, i) => w && !w.isF && (s ? i > nP - 1 && i < 2 * nP - 1 : i < nP - 1)).sort((p, q) => q.room2 - p.room2)[0]), backW = wall[2 * nP - 1], rq = {stage:"roof2"}, rx = mid(xT + lo, xT + hi), rm = Math.min(...RQ.map(p => p[0]));
  const cu = sp.cup && stick(RF, "CU", [rx - 6, 13], [[-5, 0], [5, 0]], [circle(0, 0, 11, 48), circle(0, 0, 11, 48), circle(0, 0, 8.4, 40)], Object.assign({seq:80, top:(x, y) => [{k:"circle", x, y, r:6.6, lw:.5}, {k:"rect", x:x - 3, y:y - 1.2, w:6, h:2.4, r:1, lw:.6}]}, rq), 24);
  if(cu){ const c = parts.find(p => p.name === "CU2"); c.marks = range(8, i => { const b = i * PI / 4 + .39; return {k:"poly", pts:[[-1.3, -.9], [1.3, -.9], [1.3, .9], [-1.3, .9]].map(([p, q]) => [cu[0] + 9.8 * Math.cos(b) - p * Math.sin(b) + q * Math.cos(b), cu[1] + 9.8 * Math.sin(b) + p * Math.cos(b) + q * Math.sin(b)]), fill:true}; }); }
  stick(RF, "HT", [rx - 5, -13], [[-4, 0], [4, 0]], [rrect(-8.5, -8, 17, 16, 4), rrect(-6.6, -6, 13.2, 12, 3)], Object.assign({seq:80.2, top:(x, y) => [{k:"line", pts:[[x - 3, y + 3], [x + 3, y + 3]], lw:1}, {k:"line", pts:[[x - 4.5, y - 4], [x + 4.5, y - 4]], lw:.5}]}, rq), 22);
  if(has.vents) stick(RF, "VN", [rm + 13, 0], [[-2, 0], [2, 0]], [circle(0, 0, 6.6, 36), circle(0, 0, 4.6, 30)], Object.assign({seq:80.3, top:(x, y) => [{k:"circle", x, y, r:3.6, lw:.5}]}, rq), 12);
  if(sp.radar) stand(RF, "RD", [rm + 9, 0], PI / 2, [[0, 9]], uni(rect(-4.5, 0, 9, 9), rrect(-17, 6, 34, 15, 6)), Object.assign({}, rq, {seq:80.5, marks:[-10, -5, 0, 5, 10].map(d => ({k:"line", pts:[[d, 8], [d, 19]], lw:.5})).concat([{k:"line", pts:[[-14, 13.5], [14, 13.5]], lw:.5}])}), 14);
  [[rm + 7, 1], [rm + 7, -1], [xT + hi - lean - 8, 1], [xT + hi - lean - 8, -1]].forEach(([x, s], i) => { const z = Math.min(...[-3, 3].map(d => { let e = 0; while(inP(RQ, x + d, e + 7)) e++; return e; })); stand(RF, "LH" + (i + 1), [x, -s * z], 0, [[0, 5]], sub(uni(rect(-4, 0, 8, 2.2), circle(0, 1.8, 3.7, 28)), uni(circle(0, 2.3, 1.5, 20)), rect(-9, -9, 18, 9)), Object.assign({}, rq, {seq:80.6 + i * .01}), 7); });
  const aer = stick(RF, "AN", [rm + 10, 16], [[0, 0]], [circle(0, 0, 4.4, 28), circle(0, 0, 2.9, 24)], Object.assign({seq:80.7}, rq), 26); if(aer) aer[3].sticks = [{x:aer[0], y:aer[1], z0:-2 * t, z1:42}];   /* the aerial is a toothpick */
  /* walls: handrails, stars, spare links, bin or rack behind, smoke tubes in front */
  sideW.forEach((w, j) => { if(!w) return; const c = w.um, h2 = w.hl / 2, len = Math.min(34, w.room2 - 8);
    if(has.rails && len > 18) stand(w, "HR" + "rl"[j], [c, w.hl - 7], 0, [[-len / 2 + 3, 5], [len / 2 - 3, 5]], sub(rrect(-len / 2, 0, len, 6.4, 1.6), rect(-len / 2 + 5.6, -1, len - 11.2, 4)), {seq:78 + j * .01, stage:"walls"}, 5);
    if(has.links && !has.rails && base.R > 7 && w.room2 > 34 && w.hl > 24.9) [-1, 1].forEach((g, k) => stick(w, "SL" + "rl"[j] + (k + 1), [c + g * 8.6, h2], [[0, -6], [0, 6]], [rrect(-7.3, -9.6, 14.6, 19.2, 1.6)], {seq:78.1 + j * .1 + k * .01, stage:"walls", top:(u, v) => [-4.6, 4.6].map(q => ({k:"line", pts:[[u + q, v - 8], [u + q, v + 8]], lw:1.1}))}, 4));
    else { const Rs = Math.min(6.2, h2 * .55), sy = has.rails ? h2 - 3 : h2; w.marks.push({k:"poly", pts:star(c, sy, Rs, Rs * .42, 5)}, {k:"poly", pts:star(c, sy, Rs * .6, Rs * .25, 5), fill:true}); } bolted(w, 1.8, 7); });
  if(backW){ const w = Math.min(44, backW.room2 - 4), c = backW.um, h2 = backW.hl / 2; if(has.bin && w > 16) stick(backW, "BN", [c, h2 + 1], [[-w / 2 + 4.5, 0], [w / 2 - 4.5, 0]], [rrect(-w / 2, -6.5, w, 13, 1.5), rrect(-w / 2, -6.5, w, 13, 1.5), rrect(-w / 2, -6.5, w, 13, 1.5)], {seq:78.3, stage:"walls", top:(u, v) => [{k:"rect", x:u - w / 2 + 1.6, y:v - 5, w:w - 3.2, h:10, r:1, lw:.5}, {k:"line", pts:[[u, v - 5], [u, v + 5]], lw:.5}]}, 3);
    if(has.rack && w > 24) [-5, 5].forEach((d, k) => stand(backW, "RK" + (k + 1), [c, h2 + d], 0, [[-w / 2 + 5, 7], [w / 2 - 5, 7]], sub(rrect(-w / 2, 0, w, 13, 2), ...range(3, i => rrect(-w / 2 + 4 + i * (w - 8 + 2.6) / 3, 3.6, (w - 8 + 2.6) / 3 - 2.6, 5.8, 1))), {seq:78.35 + k * .01, stage:"walls"}, 3)); }
  if(has.smoke) [nP - 2, nP].forEach((i, j) => { const w = wall[i]; if(w && w.room2 > 14) [-1, 1].forEach((g, k) => stick(w, "SM" + "rl"[j] + (k + 1), [w.um + g * Math.min(5.4, w.room2 / 2 - 5), w.hl * .62], [[0, 0]], [circle(0, 0, 4.4, 30), circle(0, 0, 4.4, 30), circle(0, 0, 3.6, 28)], {seq:78.4 + j * .1 + k * .01, stage:"walls", top:(x, y) => [{k:"circle", x, y, r:2.2, lw:.7}]}, 4)); });
  bolted(RF, 1.7, 8);

  /* ---------- on the deck: grilles and fans behind, the drivers' hatches in front ---------- */
  const turn = Math.max(...plan.map(p => hyp(...p))), ow = dx0 + 3, oe = xT - ringR - 2.5, dq = {stage:"deckset", unit:"top"};
  if(oe - ow > 15){ const w = Math.min(38, oe - ow), cx = ow + w / 2, d = Math.min(26, dz - 6), n = Math.max(1, Math.floor((w - 7) / 6.2));
    [-1, 1].forEach((s, j) => stick(DK, "EG" + "ab"[j], [cx, s * (dz - 3 - d / 2)], [[-w / 2 + 2.8, -d / 2 + 3], [w / 2 - 2.8, d / 2 - 3]], [rrect(-w / 2, -d / 2, w, d, 2)], Object.assign({seq:60.3 + j * .1, cut:[range(n, i => rrect(-w / 2 + 5 + (w - 10) * (i + .5) / n - 1.5, -d / 2 + 5.4, 3, d - 10.8, 1.2))], top:(x, y) => bolt(rrect(x - w / 2, y - d / 2, w, d, .1), 1.5, 6).filter(m => hyp(m.x - x + w / 2 - 2.8, m.y - y + d / 2 - 3) > 2 && hyp(m.x - x - w / 2 + 2.8, m.y - y - d / 2 + 3) > 2)}, dq), 3));
    if(2 * dz - 2 * d - 8 > 18) stick(DK, "EF", [cx, 0], [[-w / 2 + 3.4, 0], [w / 2 - 3.4, 0]], [rrect(-w / 2, -(dz - d) + 4, w, 2 * (dz - d) - 8, 2)], Object.assign({seq:60.5, top:(x, y) => range(5, i => ({k:"line", pts:[[x - w / 2 + 7, y - 6 + i * 3], [x + w / 2 - 7, y - 6 + i * 3]], lw:.7}))}, dq), 3); }
  if(dx1 - (xT + ringR) > 21) [-1, 1].forEach((s, j) => stick(DK, "DH" + "ab"[j], [dx1 - 11, s * Math.min(24, dz - 11)], [[-3.4, 0], [3.4, 0]], [circle(0, 0, 8, 40)].concat(dx1 - 22 - xT > turn ? [circle(0, 0, 6, 36)] : []), Object.assign({seq:60.6 + j * .1, top:(x, y) => [{k:"circle", x, y, r:4.6, lw:.6}, {k:"line", pts:[[x - 2.4, y + 1.6], [x + 2.4, y + 1.6]], lw:1}]}, dq), 4));
  /* one-layer covers beside the turret (it turns 3 mm above them), a louvre between the hatches, filler caps behind */
  [-1, 1].forEach((s, j) => { [[xT - ringR - 6, 0], [xT + ringR + 6, 1]].forEach(([x, k]) => stick(DK, "PC" + "ab"[j] + (k + 1), [x, s * (dz - 11)], [[-7, 0], [7, 0]], [rrect(-11, -6.5, 22, 13, 2.5)], Object.assign({seq:60.8 + j * .02 + k * .01, top:(u, v) => [{k:"rect", x:u - 4.4, y:v - 3.6, w:8.8, h:7.2, r:1, lw:.5}, ...[-9.2, 9.2].flatMap(a => [-4.6, 4.6].map(c => ({k:"circle", x:u + a, y:v + c, r:.5, fill:true})))]}, dq), [14, 4])); });
  if(dx1 - 20 - xT > ringR + 2) stick(DK, "LV", [dx1 - 10.5, 0], [[0, -8], [0, 8]], [rrect(-7.5, -11.5, 15, 23, 2)].concat(dx1 - 19 - xT > turn ? [rrect(-5.6, -10.6, 11.2, 21.2, 1.6)] : []), Object.assign({seq:60.9, top:(x, y) => range(5, i => ({k:"line", pts:[[x - 3.6, y - 5.2 + i * 2.6], [x + 3.6, y - 5.2 + i * 2.6]], lw:.8}))}, dq), 3);
  DK.marks.push({k:"circle", x:xT, y:0, r:ringR + 1.5, lw:.6}); bolted(DK, 1.8, 9);

  /* ---------- on the glacis, nose and tail ---------- */
  const gw = u => hw(hu - u * F.s), gm = mid(gU[0], gU[1]), gr = gU[1] - gU[0], aq = {stage:"front"};
  [-1, 1].forEach((s, j) => stick(GL, "LP" + "ab"[j], [Math.max(gU[0] + 8, gm - gr * .1), s * (gw(gm) - 10)], [[0, -1.9], [0, 1.9]], [circle(0, 0, 6.4, 36), circle(0, 0, 5.6, 34), circle(0, 0, 4.4, 30)], Object.assign({seq:55 + j * .1, top:(x, y) => [{k:"circle", x, y, r:3.2, lw:.6}, {k:"line", pts:[[x - 2.2, y], [x + 2.2, y]], lw:.5}]}, aq), 6));
  if(gr > 22) stick(GL, "DV", [gm - 1, 13], [[1.2, -5], [1.2, 5]], [rrect(-Math.min(10, gr / 2 - 3), -10, Math.min(20, gr - 6), 20, 2.4), rrect(-Math.min(7, gr / 2 - 6), -8, Math.min(14, gr - 12), 16, 2)], Object.assign({seq:55.3, top:(x, y) => [{k:"rect", x:x - 4, y:y - 5.8, w:2.4, h:4.6, r:.6, lw:.7}, {k:"rect", x:x - 4, y:y + 1.2, w:2.4, h:4.6, r:.6, lw:.7}]}, aq), 6);
  if(has.mg && gr > 17){ const b = stick(GL, "MG", [gm, -14], [[0, -3.6], [0, 3.6], [0, 0]], [circle(0, 0, 8, 40), circle(0, 0, 6.6, 36), circle(0, 0, 4.4 + 1.8, 34)], Object.assign({seq:55.5, top:(x, y) => [{k:"circle", x, y, r:2.4, lw:.6}]}, aq), 6); if(b) b[3].sticks = [{x:b[0], y:b[1], z0:-3 * t, z1:15}]; }   /* the machine gun is a toothpick too */
  if(has.links && gr > 24) range(3, i => stick(GL, "SG" + (i + 1), [gU[1] - 9.5, (i - 1) * 25.6 * (gw(gU[1] - 9) > 40 ? 1 : .98)], [[0, -7], [0, 7]], [link()], Object.assign({seq:55.6 + i * .01, top:(x, y) => treads(x, y)}, aq), 4)); else if(has.links) range(2, i => stick(GL, "SG" + (i + 1), [gm, (i ? 1 : -1) * 13.5], [[0, -7], [0, 7]], [rrect(-Math.min(7.3, gr / 2 - 1), -TR.SW, Math.min(14.6, gr - 2), 2 * TR.SW, 1.6)], Object.assign({seq:55.6 + i * .01}, aq), 4));
  bolted(GL, 1.8, 9);
  const hook = uni(rect(-4.5, 0, 9, 3), sub(uni(circle(0, 5, 4.5, 32), rect(-4.5, 1, 9, 4)), circle(0, 5.2, 1.9, 22)));
  if(tub.N1) [-1, 1].forEach((s, j) => stand(tub.N1, "TH" + "ab"[j], [mid(tub.N1.g.u0, tub.N1.g.u1), s * 13], 0, [[0, 6]], hook, {seq:55.8 + j * .01, stage:"front"}, 5));
  if(tub.N4) [-1, 1].forEach((s, j) => stand(tub.N4, "TH" + "cd"[j], [mid(tub.N4.g.u0, tub.N4.g.u1), s * 14], 0, [[0, 6]], hook, {seq:55.85 + j * .01, stage:"front"}, 5));
  const tm = mid(tU[0], tU[1]), tr = tU[1] - tU[0]; [-1, 1].forEach((s, j) => stick(TL, "EX" + "ab"[j], [tm, s * (tr > 14 ? 30 : 30)], [[0, -1.8], [0, 1.8]], [Math.min(6.4, tr / 2 - .5), Math.min(5, tr / 2 - 1), Math.min(5, tr / 2 - 1)].map(r => circle(0, 0, r, 34)), {seq:55.9 + j * .1, stage:"front", top:(x, y) => [{k:"circle", x, y, r:3, lw:1}]}, 8)); if(tr > 12) stick(TL, "TD", [tm, 0], [[0, -6], [0, 6]], [rrect(-Math.min(8, tr / 2 - 1.4), -11, Math.min(16, tr - 2.8), 22, 2)], {seq:56.1, stage:"front", top:(x, y) => [{k:"line", pts:[[x, y - 7], [x, y + 7]], lw:.6}]}, 5); bolted(TL, 1.8, 9);

  /* ---------- on the sloped sides ---------- */
  const BXF = [[.12, 28 * sL], [.5, 40 * sL], [.86, 28 * sL]];
  const vm = vTop / 2 + .3; ["r", "l"].forEach((nm, j) => { const P = SA[nm], s = P.side, q = {stage:"gear", seq:0}, at = f => s * (C0 + (C1 - C0) * f); if(has.box && !sp.skirt) BXF.forEach(([f, l]) => { const x = x0 + (x1 - x0) * f; take(P, ccw([[s * (x - l / 2 - 7), 0], [s * (x + l / 2 + 7), 0], [s * (x + l / 2 + 7), Math.max(1, vTop - 1)], [s * (x - l / 2 - 7), Math.max(1, vTop - 1)]])); });
    /* the child's name first: nothing may cover it */
    if(name){ const c = at(has.drums ? .74 : has.box ? .68 : .5), size = Math.min(8.5, vTop * .6, 62 / (.62 * name.length)), w = .33 * size * name.length + 2; P.marks.push({k:"text", text:name, x:c, y:vm + .4, size}); take(P, rect(c - w, vm - size * .6, 2 * w, size * 1.2)); }
    if(has.drums && vTop > 14.5) [.02, .27].forEach((f, k) => { const RD = 7.4, l = 38 * sL, W = [-6, -3, 0, 3, 6].map(h => 2 * Math.sqrt(RD * RD - h * h)); stick(P, "FD" + nm + (k + 1) + "-", [at(f) + s * 6, vm], [[-l / 2 + 7, 0], [l / 2 - 7, 0]], W.map(w => rrect(-l / 2, -w / 2, l, w, 1)), Object.assign({}, q, {seq:57 + j + k * .1, top:(x, y) => [-l / 4, l / 4].map(d => ({k:"line", pts:[[x + d, y - 4], [x + d, y + 4]], lw:.8}))}), [26, 3]); });
    /* tools: shovel, bar, saw */
    if(has.tools && vTop > 10){ const l = 46 * sL, sh = uni(rect(-l / 2, -2.5, l - 12, 5), rrect(-l / 2 - 1, -3.6, 5, 7.2, 2), uni(rrect(l / 2 - 15, -5, 10, 10, 2), circle(l / 2 - 5, 0, 5, 30))); stick(P, "SV" + nm, [at(j ? .28 : .74), vm + 1.6], [[-l / 2 + 8, 0], [l / 2 - 9, 0]], [rrect(-l / 2 + 5, -4, l - 11, 8, 2), s > 0 ? sh : sh.map(([x, y]) => [-x, -y])], Object.assign({}, q, {seq:57.3 + j}), [30, 4]);
      if(!has.drums){ const b = 40 * sL, ax = uni(rect(-b / 2, -2.5, b - 4, 5), rrect(b / 2 - 12, -5, 8, 10, 1), [[b / 2 - 12, 4.5], [b / 2 - 4, 4.5], [b / 2 - 2.4, 6.4], [b / 2 - 13.6, 6.4]].reverse()); stick(P, "AX" + nm, [at(j ? .8 : .24), vm + .6], [[-b / 2 + 7, 0], [b / 2 - 8, 0]], [rrect(-b / 2 + 4, -4, b - 9, 8, 2), s > 0 ? ax : ax.map(([x, y]) => [-x, y])], Object.assign({}, q, {seq:57.35 + j}), [30, 4]); } }
    bolted(P, 1.7, 13); });

  /* ---------- on the fenders ---------- */
  const mp = flat("MP", yM, MP.outer, {holes:MP.holes, seq:50, stage:"main", round:5, marks:[]}), fw = FL - (zb + t / B.s);
  [1, -1].forEach(s => { mp.marks.push({k:"line", pts:[[x0 + 6, s * (FL - 1.6)], [x1 - 6, s * (FL - 1.6)]], lw:.5}); });
  if(has.box && !sp.skirt && fw > 8) [1, -1].forEach((s, i) => BXF.forEach(([f, l], b) => { const w = Math.min(fw - 1, 11); stick(mp, "BX" + (3 * i + b + 1) + "-", [x0 + (x1 - x0) * f, -s * (FL - fw / 2)], [[-l / 2 + 5, 0], [l / 2 - 5, 0]], [rrect(-l / 2, -w / 2, l, w, 1), rrect(-l / 2, -w / 2, l, w, 1), rrect(-l / 2 - .5, -w / 2 - .4, l + 1, w + .8, 1.2)], {seq:90 + i * .3 + b * .1, over:true, stage:"boxes", top:(x, y) => [-l / 4, l / 4].flatMap(d => [{k:"line", pts:[[x + d, y - w / 2 + .6], [x + d, y + w / 2 - .6]], lw:.6}])}, 5); }));
  if(sp.skirt) [1, -1].forEach((s, i) => { const za = FL - 3.6 - t, f = Q => s > 0 ? Q : Q.map(([x, y]) => [-x, y]).reverse(), y0 = yM - 23, xs2 = [x0 + 24, mid(x0, x1), x1 - 24], n = 6, w = (x1 - x0 - 8) / n; xs2.forEach(x => MP.holes.push(slot(x, -s * (za + t / 2), 14, t)));
    const P = plate("SK" + (s > 0 ? "r" : "l"), [0, 0, s > 0 ? za : -za], [s, 0, 0], UP, f(uni([[x0 + 4, yM], [x0 + 4, y0 + 9], [x0 + 14, y0], [x1 - 14, y0], [x1 - 4, y0 + 9], [x1 - 4, yM]].reverse(), ...xs2.map(x => rect(x - 7, yM - 1, 14, t + 1)))), {seq:92 + i * .1, stage:"skirt", round:2, marks:range(n - 1, k => ({k:"line", pts:[[s * (x0 + 4 + w * (k + 1)), y0 + 1], [s * (x0 + 4 + w * (k + 1)), yM - 1]], lw:.9}))});
    P.marks.push(...range(n, k => k).flatMap(k => [[4, -4], [w - 4, -4], [4, -17], [w - 4, -17]].map(([d, y]) => ({k:"circle", x:s * (x0 + 4 + w * k + d), y:yM + y, r:.8, lw:.5}))).filter(m => inP(P.outer, m.x, m.y) && gapTo(P.outer, [m.x, m.y]) > 1.6)); });

  /* ---------- the two chains: always the last parts ---------- */
  chain.forEach((C, s) => { const d = parts.length - chainAt; C.forEach(p => { p.seq = undefined; parts.push(p); }); run.chain.links.forEach(l => links.push(Object.assign({}, l, {ids:l.ids.map(i => i + d), side:s}))); });
  parts.forEach(p => { p.outer = ccw(p.outer); ["g", "um", "hl", "room2", "isF", "side"].forEach(k => delete p[k]); });
  const y9 = Math.min(...G.road.map(c => c[1])) - G.r - 8.8;
  return {parts, moves, extras:[], order:true, run:["bear", "rings", "idleh", "idler"], auto:"crankR", cam:{k:1.2}, light:null, size:{w:Math.max(x1, xm + (sp.rocket ? 16 : 0)) - x0, h:yR + t + (sp.radar ? 21 : sp.cup ? 3 * t : 2 * t) - y9, d:2 * FL}, say:Object.assign({}, TR.SAY, SAY), chain:Object.assign({}, run.chain, {links, join:JOIN, pegs:Object.assign({}, run.chain.pegs, {lock:LOCK})}), track:run.track};
}
const cornerOf = (Q, i) => { const m = Q.length, p = Q[(i + m - 1) % m], c = Q[i], q = Q[(i + 1) % m]; let a = Math.atan2(c[1] - p[1], c[0] - p[0]) - Math.atan2(q[1] - c[1], q[0] - c[0]); while(a < 0) a += 2 * PI; return a; };
const N4 = (ru, uk, en, fi) => ({ru, uk, en, fi});
/* the knob of the tension wheel is reached from below, between the sides (kd-plan.js pegged; the picture shows one side alone) */
const JOIN = {en:"🔗 Lay the band round the wheels, shoes outwards. The teeth of the sprocket go between the cheeks. Bring the ends together on top. They do not meet? Turn the round knob from below, between the sides, and the tension wheel moves back.",
  fi:"🔗 Kierrä nauha pyörien ympäri, kengät ulospäin. Vetopyörän hampaat menevät poskien väliin. Tuo päät yhteen yläpuolella. Eivätkö ne yllä? Käännä pyöreää nuppia alhaalta, kylkien välistä, niin kiristyspyörä siirtyy.",
  ru:"🔗 Обведи ленту вокруг колёс башмаками наружу. Зубья звёздочки должны попасть между щёчками. Сведи концы сверху. Не сходятся? Поверни круглую ручку снизу, между бортами, и натяжное колесо отойдёт.",
  uk:"🔗 Обведи стрічку навколо коліс башмаками назовні. Зубці зірочки мають потрапити між щічками. Зведи кінці зверху. Не сходяться? Поверни круглу ручку знизу, між бортами, і натяжне колесо відійде."};
const LOCK = {en:"Tighten the track. The picture shows one side without the hull. Reach the round knob ({D}) from below, between the sides, and turn it until the chain no longer hangs. Then push a toothpick through a hole of the knob into the side. Leave a short end, so that you can pull it out later.",
  fi:"Kiristä tela. Kuvassa on yksi kylki ilman runkoa. Tartu pyöreään nuppiin ({D}) alhaalta, kylkien välistä, ja käännä, kunnes ketju ei enää roiku. Työnnä sitten hammastikku nupin reiästä kylkeen. Jätä lyhyt pää näkyviin, niin saat sen myöhemmin pois.",
  ru:"Натяни гусеницу. На картинке один борт без корпуса. Достань до круглой ручки ({D}) снизу, между бортами, и поворачивай её, пока цепь не перестанет провисать. Потом воткни зубочистку сквозь дырочку ручки в борт. Оставь короткий кончик, чтобы потом можно было вытащить.",
  uk:"Натягни гусеницю. На малюнку один борт без корпусу. Дістань до круглої ручки ({D}) знизу, між бортами, і повертай її, доки ланцюг не перестане провисати. Потім встроми зубочистку крізь дірочку ручки в борт. Залиш короткий кінчик, щоб потім можна було витягти."};
const SAY = {ribs:N4("🧩 Рёбра корпуса: на них ляжет броня.", "🧩 Ребра корпусу: на них ляже броня.", "🧩 The ribs of the hull: the armour goes on them.", "🧩 Rungon kaaret: panssari tulee niiden päälle."), armour:N4("🛡️ Наклонная броня: шипы рёбер входят в её прорези.", "🛡️ Похила броня: шипи ребер входять у її прорізи.", "🛡️ Sloped armour: the tabs of the ribs go into its slots.", "🛡️ Viisto panssari: kaarien tapit menevät sen rakoihin."),
  front:N4("💡 Фары, люки, крюки. Ствол пулемёта — зубочистка.", "💡 Фари, люки, гаки. Ствол кулемета — зубочистка.", "💡 Lamps, hatches, hooks. The machine gun is a toothpick.", "💡 Valot, luukut, koukut. Konekivääri on hammastikku."), gear:N4("🧰 Снаряжение на бортах: на зубочистках.", "🧰 Спорядження на бортах: на зубочистках.", "🧰 Gear on the sides: on toothpicks.", "🧰 Varusteet kyljissä hammastikuilla."), deckset:N4("🪛 Решётки и люки: на зубочистках.", "🪛 Решітки й люки: на зубочистках.", "🪛 Grilles and hatches: on toothpicks.", "🪛 Ritilät ja luukut hammastikuilla."),
  plate:N4("🧱 Борт танка: две стенки держат все колёса. Таких бортов нужно два.", "🧱 Борт танка: дві стінки тримають усі колеса. Таких бортів потрібно два.", "🧱 A side of the tank: two plates hold all the wheels. You need two sides.", "🧱 Panssarivaunun kylki: kaksi levyä pitää kaikki pyörät. Kylkiä tarvitaan kaksi."),
  tub:N4("🧩 Перегородки соединяют два борта.", "🧩 Перегородки з’єднують два борти.", "🧩 The bulkheads join the two sides.", "🧩 Väliseinät yhdistävät kyljet."),
  main:N4("🛡️ Большая плита накрывает борта. Нажимай над каждым шипом до щелчка.", "🛡️ Велика плита накриває борти. Натискай над кожним шипом до клацання.", "🛡️ The big plate covers the sides. Press over every tab until it clicks.", "🛡️ Iso levy peittää kyljet. Paina jokaisen tapin kohdalta, kunnes naksahtaa."),
  upper:N4("🛡️ Верхний корпус.", "🛡️ Верхній корпус.", "🛡️ The upper hull.", "🛡️ Ylärunko."), deck:N4("🪛 Решётки и люк: на зубочистках.", "🪛 Решітки й люк: на зубочистках.", "🪛 Grilles and hatch: on toothpicks.", "🪛 Ritilät ja luukku hammastikuilla."), lamps:N4("💡 Фары: на зубочистках.", "💡 Фари: на зубочистках.", "💡 Lamps: on toothpicks.", "💡 Valot hammastikuilla."),
  turret:N4("🏰 Башня: начинаем с пола.", "🏰 Башта: починаємо з підлоги.", "🏰 The turret: we begin with its floor.", "🏰 Torni: aloitetaan lattiasta."), pivot:N4("🔄 На этой оси башня поворачивается.", "🔄 На цій осі башта повертається.", "🔄 The turret turns on this shaft.", "🔄 Torni kääntyy tällä akselilla."), pivot2:N4("🔒 Стопор снизу держит башню.", "🔒 Стопор знизу тримає башту.", "🔒 The stop below holds the turret.", "🔒 Alapuolen pysäytin pitää tornin."),
  gun:N4("🎯 Пушка: слои кладём рядом, зубочистки сквозь щит, кольца надеваем с дула, каждое до своей ступеньки.", "🎯 Гармата: шари кладемо поруч, зубочистки крізь щит, кільця надягаємо з дула, кожне до своєї сходинки.", "🎯 The gun: the layers lie side by side, toothpicks go through the shield, the rings slide on from the muzzle, each up to its own step.", "🎯 Tykki: kerrokset vierekkäin, hammastikut kilven läpi, renkaat pujotetaan suusta, kukin omaan portaaseensa asti."), tilt:N4("↕️ Ось пушки: ствол поднимается.", "↕️ Вісь гармати: ствол піднімається.", "↕️ The shaft of the gun: the barrel tilts.", "↕️ Tykin akseli: putki nousee."),
  click:N4("🔊 Пружинка: она щёлкает и держит ствол.", "🔊 Пружинка: вона клацає й тримає ствол.", "🔊 The spring: it clicks and holds the barrel.", "🔊 Jousi: se naksuu ja pitää putken."), walls:N4("🧱 Стенки башни: каждая в свои прорези.", "🧱 Стінки башти: кожна у свої прорізи.", "🧱 The walls of the turret, each into its slots.", "🧱 Tornin seinät, kukin omiin rakoihinsa."), roof:N4("🏰 Крыша закрывает башню.", "🏰 Дах закриває башту.", "🏰 The roof closes the turret.", "🏰 Katto sulkee tornin."), roof2:N4("🎩 На крыше башни.", "🎩 На даху башти.", "🎩 On the roof of the turret.", "🎩 Tornin katolla."),
  boxes:N4("🧰 Ящики на крыльях: на зубочистках.", "🧰 Ящики на крилах: на зубочистках.", "🧰 Boxes on the fenders: on toothpicks.", "🧰 Laatikot lokasuojilla hammastikuilla."), skirt:N4("🛡️ Экран прикрывает гусеницу.", "🛡️ Екран прикриває гусеницю.", "🛡️ The skirt covers the track.", "🛡️ Suojalevy peittää telan.")};

STM.KINDS.tank = {type:Object.keys(TANKS), L:[220, 280, 260, 20], gun:[60, 130, 100, 5], aim:[-120, 120, 0, 5], elev:[0, 16, 0, 8], rw:["auto", "3", "4", "5"], disc:["auto", "spokes", "star", "holes", "plain"], tread:["auto", "chevron", "bars", "dots", "plain"],
  guns:["auto", "1", "2"], brake:["auto", "on", "off"], cup:["auto", "on", "off"], boxes:["auto", "on", "off"], skirt:["auto", "on", "off"], text:""};
STM.SIZEFIX = Object.assign(STM.SIZEFIX || {}, {tank:[220, 280]}); STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {tank:220});
/* sliders that only move a part in the 3D view (no new parts): field → move key, degrees about the move's axis */
STM.LIVE = Object.assign(STM.LIVE || {}, {tank:{aim:"tur", elev:"gun"}});
STM.LIMFREE = Object.assign(STM.LIMFREE || {}, {tank:["gun", "rw", "disc", "tread", "guns", "brake", "cup", "boxes", "skirt"]});
root.STUDIO_OPT = Object.assign(root.STUDIO_OPT || {}, {rw:"trw_", guns:"tgn_", brake:"tyn_", cup:"tyn_", boxes:"tyn_", skirt:"tyn_"});

/* the ten tanks in the lab's design search («танк» → ten versions; design-variants.js KDV) */
const reg = () => {
  const V = window.KDV; if(!V || reg.done) return; reg.done = true;
  const d = (l, k) => ((root.STUDIO_DICT || {})[l] || {})[k] || DICT[l][k] || DICT.en[k] || k;
  const PL = l => ({en:"plywood 3 mm, no glue, real moving tracks", fi:"vaneri 3 mm, ei liimaa, liikkuvat telat", ru:"фанера 3 мм, без клея, гусеницы ездят", uk:"фанера 3 мм, без клею, гусениці їздять"})[l];
  V.add("tank", (I, r, page) => {
    const types = Object.keys(TANKS), sizes = [260, 280, 240, 220];
    const L = page ? V.shuffle(types, r) : types, out = [];
    L.forEach(ty => {
      const params = Object.assign(STM.defaults("tank"), {type:ty, L:sizes[(page || 0) % sizes.length]}); let m = null;
      try{ m = STM.build("tank", Object.assign({}, params, {lang:"en"})); }catch(e){ m = null; }
      if(!m || !m.parts.length) return;
      const sz = [m.size.w, m.size.d, m.size.h].map(Math.round);
      out.push({go:"kit", kind:"tank", params, key:"kit:tank:" + ty + params.L, name:V.each(l => d(l, "ty_" + ty) + " · " + d(l, "k_tank")),
        specs:[V.each(l => ({en:`${m.parts.length} parts`, fi:`${m.parts.length} osaa`, ru:`деталей: ${m.parts.length}`, uk:`деталей: ${m.parts.length}`})[l]), V.each(l => `${sz.join("×")} ${V.MM(l)}`), V.each(PL)]});
    });
    return out;
  });
};
reg(); document.addEventListener("DOMContentLoaded", reg);
root.STK = Object.assign(root.STK || {}, {tank});

const DICT = {
  en:{o_gun:"Gun length, %", o_wid:"Tank width, %", o_tur:"Turret height, %", o_aim:"Turn the turret, °", o_elev:"Raise the gun, °", o_tank_text:"Name on the hull", o_rw:"Road wheels", o_guns:"Guns", o_brake:"Muzzle brake", o_cup:"Commander's cupola", o_boxes:"Boxes on the fenders", o_skirt:"Track skirts", tkd_auto:"As the model", tkt_auto:"As the model", trw_4:"4", trw_5:"5", trw_6:"6", trw_7:"7", tgn_auto:"As the model", tgn_1:"One", tgn_2:"Two", tyn_auto:"As the model", tyn_on:"Yes", tyn_off:"No",
    k_tank:"Tank", k_tank_d:"Real chain tracks run, the turret turns, the gun clicks up", o_tank_type:"Model",
    ty_medium:"Medium", ty_heavy:"Heavy", ty_light:"Light", ty_classic:"Classic", ty_modern:"Modern", ty_destroyer:"Tank destroyer", ty_antiair:"Anti-aircraft", ty_rocket:"Rocket", ty_recon:"Recon", ty_cartoon:"Cartoon"},
  fi:{o_gun:"Tykin pituus, %", o_wid:"Vaunun leveys, %", o_tur:"Tornin korkeus, %", o_aim:"Käännä tornia, °", o_elev:"Nosta tykkiä, °", o_tank_text:"Nimi runkoon", o_rw:"Kantopyörät", o_guns:"Tykit", o_brake:"Suujarru", o_cup:"Johtajan kupoli", o_boxes:"Laatikot lokasuojilla", o_skirt:"Telojen suojalevyt", tkd_auto:"Kuten mallissa", tkt_auto:"Kuten mallissa", trw_4:"4", trw_5:"5", trw_6:"6", trw_7:"7", tgn_auto:"Kuten mallissa", tgn_1:"Yksi", tgn_2:"Kaksi", tyn_auto:"Kuten mallissa", tyn_on:"Kyllä", tyn_off:"Ei",
    k_tank:"Panssarivaunu", k_tank_d:"Oikeat ketjutelat pyörivät, torni kääntyy, tykki nousee", o_tank_type:"Malli",
    ty_medium:"Keskiraskas", ty_heavy:"Raskas", ty_light:"Kevyt", ty_classic:"Klassinen", ty_modern:"Moderni", ty_destroyer:"Rynnäkkötykki", ty_antiair:"Ilmatorjunta", ty_rocket:"Raketti", ty_recon:"Tiedustelu", ty_cartoon:"Piirretty"},
  ru:{o_gun:"Длина пушки, %", o_wid:"Ширина танка, %", o_tur:"Высота башни, %", o_aim:"Поверни башню, °", o_elev:"Подними ствол, °", o_tank_text:"Имя на борту", o_rw:"Катки", o_guns:"Пушки", o_brake:"Дульный тормоз", o_cup:"Командирская башенка", o_boxes:"Ящики на крыльях", o_skirt:"Экраны на гусеницах", tkd_auto:"Как у модели", tkt_auto:"Как у модели", trw_4:"4", trw_5:"5", trw_6:"6", trw_7:"7", tgn_auto:"Как у модели", tgn_1:"Одна", tgn_2:"Две", tyn_auto:"Как у модели", tyn_on:"Есть", tyn_off:"Нет",
    k_tank:"Танк", k_tank_d:"Гусеницы едут, башня поворачивается, ствол поднимается со щелчком", o_tank_type:"Модель",
    ty_medium:"Средний", ty_heavy:"Тяжёлый", ty_light:"Лёгкий", ty_classic:"Классический", ty_modern:"Современный", ty_destroyer:"Истребитель танков", ty_antiair:"Зенитный", ty_rocket:"Ракетный", ty_recon:"Разведчик", ty_cartoon:"Мультяшный"},
  uk:{o_gun:"Довжина гармати, %", o_wid:"Ширина танка, %", o_tur:"Висота башти, %", o_aim:"Поверни башту, °", o_elev:"Підніми ствол, °", o_tank_text:"Ім'я на борту", o_rw:"Котки", o_guns:"Гармати", o_brake:"Дульне гальмо", o_cup:"Командирська башточка", o_boxes:"Ящики на крилах", o_skirt:"Екрани на гусеницях", tkd_auto:"Як у моделі", tkt_auto:"Як у моделі", trw_4:"4", trw_5:"5", trw_6:"6", trw_7:"7", tgn_auto:"Як у моделі", tgn_1:"Одна", tgn_2:"Дві", tyn_auto:"Як у моделі", tyn_on:"Є", tyn_off:"Немає",
    k_tank:"Танк", k_tank_d:"Гусениці їдуть, башта повертається, ствол піднімається з клацанням", o_tank_type:"Модель",
    ty_medium:"Середній", ty_heavy:"Важкий", ty_light:"Легкий", ty_classic:"Класичний", ty_modern:"Сучасний", ty_destroyer:"Винищувач танків", ty_antiair:"Зенітний", ty_rocket:"Ракетний", ty_recon:"Розвідник", ty_cartoon:"Мультяшний"}
};
root.STUDIO_DICT = root.STUDIO_DICT || {};
for(const l in DICT) root.STUDIO_DICT[l] = Object.assign(root.STUDIO_DICT[l] || {}, DICT[l]);
})(window);
