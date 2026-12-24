/* Karlo_design — TANKS on real moving tracks (owner, Dec 24 2026: «насчёт танка. Его нужно полностью все танки переделать. Мне не нравится конструкция. А особенно мы начнём с гусеницы…»).
   Flat 3 mm birch, no glue. Model mm: x forward, y up, z to the right; y = 0 is the pin line of the lower track.
   - SIDES       = kd-track.js, twice (the left one is its mirror image): two plates with bearings, sprocket behind, road wheels, rollers, tension wheel in front, a real
                   chain round them. Push the tank and the tracks run. The knob of the tension wheel can be reached from below, between the sides.
   - TUB         = bulkheads and the plates of nose and tail between the two sides (tabs in closed slots).
   - MAIN PLATE  = MP lies over everything: the tabs of both sides and of the bulkheads come up through it, so the sides cannot open. Outside it is the fender.
   - UPPER HULL  = two walls with sloped front and tail, plates along their outline, tabs down into MP. In its deck the turret turns: strip shaft, hub, ring discs, retainer.
   - TURRET      = floor and roof of the same outline, a wall along every edge with tabs into both. Any outline: round, arrow, horseshoe.
   - GUN         = 3–5 long layers side by side, their heights follow a circle: a round barrel. Rings are slid on from the muzzle and hold the layers; the round shield is part of them.
                   It tilts on a strip shaft with hubs in two cheeks; a springy tongue clicks into the notches of the disc beside it and holds the gun up. */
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
function edges(Q, t, open){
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

/* ---- the ten tanks ----
   hull: hu height of the upper hull, wd how far it reaches out over the tracks, gl length of the sloped front, tail length of the sloped tail; tur: where the turret stands (part of the deck)
   plan: outline of the turret, right half from the back to the front [x, z] (x = 0 is the pivot); h wall height; gun: barrel out of the turret, R its radius */
const TANKS = {
  medium:   {hu:20, wd:6, gl:54, tail:18, at:.60, plan:[[-40, 20], [-30, 32], [8, 37], [28, 34], [42, 24]], h:28, gun:104, R:6, cup:true, boxes:true, disc:"star", tread:"chevron"},
  heavy:    {hu:24, wd:13, gl:14, tail:5, at:.50, plan:[[-48, 16], [-42, 29], [-28, 40], [38, 40]], h:33, gun:122, R:7.5, brake:true, cup:true, disc:"plain", tread:"bars"},
  light:    {hu:18, wd:2, gl:40, tail:14, at:.55, plan:[[-32, 18], [-25, 30], [20, 30], [35, 23]], h:28, gun:66, R:6, cup:true, disc:"holes", tread:"dots"},
  classic:  {hu:25, wd:9, gl:44, tail:6, at:.52, plan:[[-40, 15], [-33, 28], [-14, 39], [12, 40], [30, 34], [41, 23]], h:30, gun:80, R:6, cup:true, disc:"spokes", tread:"bars"},
  modern:   {hu:18, wd:12, gl:62, tail:5, at:.44, plan:[[-58, 34], [-50, 42], [12, 47], [46, 28]], h:32, gun:130, R:7.5, cup:true, skirt:true, disc:"plain", tread:"bars"},
  destroyer:{hu:19, wd:4, gl:50, tail:12, at:.34, plan:[[-48, 38], [16, 46], [42, 28]], h:33, gun:150, R:7.5, brake:true, cup:false, boxes:true, disc:"star", tread:"chevron"},
  antiair:  {hu:19, wd:7, gl:42, tail:10, at:.48, plan:[[-44, 30], [-34, 42], [18, 44], [40, 34]], h:29, gun:96, R:6, twin:true, brake:true, cup:false, boxes:true, radar:true, disc:"holes", tread:"bars"},
  rocket:   {hu:21, wd:7, gl:32, tail:8, at:.44, plan:[[-40, 36], [-32, 44], [22, 44], [38, 41]], h:33, gun:74, R:7.5, twin:true, rocket:true, cup:false, boxes:true, disc:"spokes", tread:"chevron"},
  recon:    {hu:16, wd:0, gl:64, tail:22, at:.44, plan:[[-32, 18], [-24, 28], [12, 30], [34, 21]], h:28, gun:60, R:6, brake:true, cup:true, radar:true, disc:"spokes", tread:"dots"},
  cartoon:  {hu:24, wd:8, gl:30, tail:20, at:.54, plan:[[-42, 16], [-37, 29], [-24, 40], [4, 44], [28, 39], [42, 26]], h:36, gun:46, R:7.5, brake:true, cup:true, disc:"star", tread:"dots"}
};

function tank(o){
  const t = +o.ply || 3, base = TANKS[o.type] || TANKS.medium, yes = (v, d) => v === "on" ? true : v === "off" ? false : !!d, name = String(o.text || "").trim().slice(0, 12);
  const sp = Object.assign({}, base, {brake:yes(o.brake, base.brake), cup:yes(o.cup, base.cup), boxes:yes(o.boxes, base.boxes), skirt:yes(o.skirt, base.skirt)}), sL = (+o.L || 240) / 240; if(o.boxes === "on") sp.wd = Math.min(sp.wd, 8); if(o.guns === "1") sp.twin = false; if(o.guns === "2") sp.twin = true;
  const wide = sp.twin ? 1 : 0; sp.plan = base.plan.map(([x, z], i, a) => [x, Math.max(z, wide && i > 0 ? (i === a.length - 1 ? (base.R > 7 ? 41 : 34) : 44) : 0)]);
  const WI = 17, GAP = 6, zB = WI + t + GAP, Zc = zB + t + 17, zW = Zc + sp.wd, FL = [Zc + 17.5 + (sp.skirt ? 7 : 0), 0][0];   /* inner face of a side, its outer plate, middle of a track, outside of the upper hull, edge of the fender */
  const parts = [], moves = {}, put = q => { parts.push(Object.assign({holes:[], t, mat:"wood"}, q)); return parts[parts.length - 1]; };
  /* a plate from its frame: X, Y = its own axes, p = the place of its zero; its face looks along X × Y */
  const plate = (nm, p, X, Y, outer, q) => put(Object.assign({name:nm, outer:ccw(outer), pos:p, rot:euler(X, Y, cross(X, Y))}, q)), FX = [1, 0, 0], UP = [0, 1, 0], BZ = [0, 0, -1], SZ = [0, 0, 1];
  const flat = (nm, y, Q, q) => plate(nm, [0, y, 0], FX, BZ, Q.map(([x, z]) => [x, -z]), q);   /* lying: outline in x, z; its own y = −z */

  /* ---------- the two sides ---------- */
  const tie = [], fronts = [];
  const side = {gap:GAP, plate:(G, KEEP, hull, Q) => {
    const S = G.S, yM = S[1] + TR.RP + 14.2, a1 = -38 * PI / 180, R1 = 26.5, tp = (a, r) => [Q[0] + r * Math.cos(a), Q[1] + r * Math.sin(a)], xF = Q[0] + R1, xR = S[0] - 26;
    const corner = [xF, Q[1] + R1 * (Math.sin(a1) - 1 / Math.sin(a1) + 1 / Math.sin(a1)) + 0]; void corner;
    /* front: down from the main plate, then sloped under the nose */
    const yC = Q[1] + (R1 - (xF - Q[0]) * Math.cos(a1)) / Math.sin(a1), low = tp(a1, R1), d = [Math.sin(a1), -Math.cos(a1)], P2 = [low[0] + d[0] * 15, low[1] + d[1] * 15];
    const Q0 = hull(KEEP.flatMap(([c, r]) => circle(c[0], c[1], r + 1, 40)).concat([[xF, yC], P2, [xF, yM], [xR, yM], [xR, S[1] + 2], [xR + 7, S[1] - 19]]));
    const T3 = [xR + 14, (xR + xF) / 2, xF - 14], hold = [], shape = uni(Q0, ...T3.map(x => rect(x - 7, yM - 1, 14, t + 1)));
    Object.assign(side, {G, KEEP, Q, yM, xF, xR, yC, T3});
    /* plates across the front and the tail: outline, going clockwise round the tank */
    const FR = [[xF, yM], [xF, yC], P2, [xR + 7, S[1] - 19], [xR, S[1] + 2], [xR, yM]], K = edges(FR, t, {0:[.4, E], 1:[E, E], 3:[E, E], 4:[E, .4]});
    [0, 1, 3, 4].forEach(i => { const g = K[i]; if(g.room < 9) return; const w = Math.min(10, g.room - 4), c = Math.max((g.u0 + g.u1) / 2, i === 0 ? E + w / 2 : 0); fronts.push(Object.assign(g, {tab:[c, w], id:["N1", "N2", "", "N3", "N4"][i]})); hold.push(ccw([[c - w / 2 + FP, E + FP], [c + w / 2 - FP, E + FP], [c + w / 2 - FP, E + t - FP], [c - w / 2 + FP, E + t - FP]].map(([u, v]) => g.P(u, v)))); });
    /* bulkheads between two road wheels: two tabs into the sides, one up into the main plate */
    const ok = q => q.every(p => inP(Q0, ...p) && gapTo(Q0, p) > 3.4) && hold.every(h => polyGap(h, q) > 4) && KEEP.every(([c]) => q.every(p => hyp(p[0] - c[0], p[1] - c[1]) > 14.6)) && KEEP.every(([c, r]) => r > 12 ? q.every(p => hyp(p[0] - c[0], p[1] - c[1]) > r + 3.4) : true);
    const lane = x => KEEP.every(([c, r]) => Math.abs(c[0] - x) > r + t / 2 + .5 || c[1] < 30 && false);
    const mid = range(G.road.length - 1, i => (G.road[i][0] + G.road[i + 1][0]) / 2).filter(lane), use = mid.length > 3 ? [mid[0], mid[mid.length - 1]] : mid.slice(0, 2);
    use.forEach(x => { const ys = []; for(let y = 2; y < yM - 12; y += .5){ const q = rect(x - t / 2 + FP, y + FP, t - 2 * FP, 10 - 2 * FP); if(ok(q) && (!ys.length || y > ys[ys.length - 1] + 18)) ys.push(y); } if(ys.length){ const two = ys.length > 1 ? [ys[0], ys[ys.length - 1]] : ys; tie.push({x, ys:two}); two.forEach(y => hold.push(rect(x - t / 2 + FP, y + FP, t - 2 * FP, 10 - 2 * FP))); } });
    return {shape, hold, want:[[S[0] + 26, .5], [0, .5], [G.I[0] - 30, .5], [G.road[1][0] - 14, 0]], marks:[]}; }};
  const run = TR.kit({ply:t, L:o.L || 240, rw:o.rw, disc:o.disc && o.disc !== "auto" ? o.disc : base.disc, tread:o.tread && o.tread !== "auto" ? o.tread : base.tread, side}), {yM, xF, xR, T3, G} = side, chainAt = Math.min(...run.chain.links.flatMap(l => l.ids));
  const key = (k, s) => k + (s ? "L" : "R"), chain = [], links = [];
  [0, 1].forEach(s => { for(const k in run.moves){ const m = run.moves[k]; moves[key(k, s)] = Object.assign({}, m, {origin:[m.origin[0], m.origin[1], 0]}); }
    const all = run.parts.map(p => { const q = Object.assign({}, p, {pos:[p.pos[0], p.pos[1], p.pos[2] + Zc]}), r = s ? mirror(q) : q; r.name = p.name + (s ? "l" : "r"); if(p.move) r.move = key(p.move, s); const late = p.stage === "outer"; r.seq = (late ? 40 : 1) + s + (p.seq || 0) / 100; if(!late) r.unit = "side" + s; return r; });
    all.slice(0, chainAt).forEach(p => parts.push(p)); chain.push(all.slice(chainAt)); });

  /* ---------- the tub ---------- */
  fronts.forEach((g, i) => { const X = [g.d[0], g.d[1], 0], N = [-g.n[0], -g.n[1], 0], Y = cross(N, X), p = g.P(0, E + t); plate(g.id, [p[0], p[1], 0], X, Y, tabbed(g.u0, g.u1, -WI, WI, [g.tab], t), {seq:5 + i / 10, stage:"tub", sharp:true, marks:g.id === "N2" ? [-1, 1].map(s => ({k:"circle", x:(g.u0 + g.u1) / 2, y:s * 10, r:3, lw:.6})) : g.id === "N4" ? range(4, k => ({k:"line", pts:[[g.u0 + 4 + k * 4, -10], [g.u0 + 4 + k * 4, 10]], lw:.6})) : []}); });
  tie.forEach(({x, ys}, i) => { const lo = Math.max(1.5, ys[0] - 4), body = rect(-WI, lo, 2 * WI, yM - lo); plate("BH" + (i + 1), [x - t / 2, 0, 0], BZ, UP, uni(body, ...ys.map(y => rect(-WI - t, y, 2 * (WI + t), 10)), rect(-7, yM - 1, 14, t + 1)), {seq:5.6 + i / 10, stage:"tub", sharp:true, holes:[circle(0, (lo + yM) / 2, 7.5, 40)]}); });

  /* ---------- the main plate ---------- */
  const x0 = G.S[0] - TR.RP - 10, x1 = G.I[0] + G.ri + 10, yT = yM + t, MP = {holes:[]}, mslot = (x, z, w, d) => MP.holes.push(slot(x, -z, w, d));
  [1, -1].forEach(s => { T3.forEach(x => { mslot(x, s * (WI + t / 2), 14, t); mslot(x, s * (zB + t / 2), 14, t); }); }); tie.forEach(({x}) => mslot(x, 0, t, 14));

  /* ---------- the upper hull: walls, plates along them ---------- */
  const X0 = x0 + 4, X1 = x1 - 3, hu = sp.hu, yD = yT + hu, HQ = [[X0, yT], [X0 + sp.tail * sL, yD], [X1 - sp.gl * sL, yD], [X1, yT]], foot = (A, B, up0) => { const l = hyp(B[0] - A[0], B[1] - A[1]), up = Math.abs(B[1] - A[1]) / l, ov = Math.abs(B[0] - A[0]) / l; return ((up0 || .25) + ov * (E + (up0 ? 0 : t))) / up; }, K = edges(HQ, t, {0:[foot(HQ[0], HQ[1]), E], 2:[E, foot(HQ[2], HQ[3])]});
  const wallTabs = [X0 + 16, (X0 + X1) / 2, X1 - 18], WT = Q => uni(Q, ...wallTabs.map(x => rect(x - 7, yT - t, 14, t + 1)));
  const wallH = []; K.slice(0, 3).forEach((g, i) => { g.tabs = tabsOf(i === 0 ? Math.max(g.u0, foot(HQ[0], HQ[1], 4)) : g.u0, i === 2 ? Math.min(g.u1, g.len - foot(HQ[2], HQ[3], 4)) : g.u1, 3, 14).map(([c, w]) => [c, w]); g.tabs.forEach(([c, w]) => wallH.push([[c - w / 2 + FP, E + FP], [c + w / 2 - FP, E + FP], [c + w / 2 - FP, E + t - FP], [c - w / 2 + FP, E + t - FP]].map(([u, v]) => g.P(u, v)))); });
  const xg = [HQ[1][0], HQ[2][0]], wallMarks = s => { const w = xg[1] - xg[0], sz = 7, m = [{k:"line", pts:[[s * (xg[0] + 2), yT + 3.2], [s * (xg[1] + 8), yT + 3.2]], lw:.5}]; if(name) m.push({k:"text", text:name, x:s * (xg[0] + w * .52), y:yT + hu * .5 - .5, size:Math.min(sz, w * .8 / (.62 * name.length))}); return m; };
  [1, -1].forEach(s => { const q = WT(HQ), nm = "W" + (s > 0 ? "r" : "l"), f = Q => s > 0 ? Q : Q.map(([x, y]) => [-x, y]).reverse(); plate(nm, [0, 0, s * (zW - t)], s > 0 ? FX : [-1, 0, 0], UP, f(q), {holes:wallH.map(h => ccw(f(h))), seq:s > 0 ? 60 : 62, stage:"upper", unit:"upper", round:1.5, marks:wallMarks(s)}); wallTabs.forEach(x => mslot(x, s * (zW - t / 2), 14, t)); });
  const hp = K.slice(0, 3).map((g, i) => { const X = [g.d[0], g.d[1], 0], N = [-g.n[0], -g.n[1], 0], Y = cross(N, X), p = g.P(0, E + t), h = zW - t; return plate(["TL", "DK", "GL"][i], [p[0], p[1], 0], X, Y, tabbed(g.u0, g.u1, -h, h, g.tabs, t), {seq:61 + i / 10, stage:"upper", unit:"upper", sharp:true, marks:[]}); });
  const [TL, DK, GL] = hp, gD = K[1], gG = K[2], ud = x => x - gD.A[0], yDeck = yD - E;   /* the deck's own u = x − its corner; its v = −z */
  const deckIn = q => q.every(p => inP(DK.outer, ...p) && gapTo(DK.outer, p) > 3.4) && DK.holes.every(h => polyGap(h, q) > 3.4 && !meets(h, q));

  /* ---------- the turret ---------- */
  const deckW = gD.u1 - gD.u0, plan = sp.plan, lo = plan[0][0], hi = plan[plan.length - 1][0], hubR = 9.6, ringR = 21, xT = Math.max(gD.A[0] + gD.u0 + 16, Math.min(gD.A[0] + gD.u1 - 16, gD.A[0] + gD.u0 + deckW * sp.at)), rise = 2 * t + .3;
  const yF = yDeck + rise, yG0 = yF + t, H = sp.h, yR = yG0 + H, PQ = plan.map(([x, z]) => [xT + x, z]).concat(plan.slice().reverse().map(([x, z]) => [xT + x, -z])), TK = edges(PQ, t), low = Q => Q.map(([x, z]) => [x, -z]);
  const TF = flat("TF", yF, PQ, {move:"tur", seq:70, stage:"turret", unit:"tower", sharp:true}), RF = flat("TR", yR, PQ, {move:"tur", seq:79, stage:"roof", unit:"tower", round:1.5, marks:[]}), both = h => { TF.holes.push(h); RF.holes.push(h.map(p => p.slice())); };
  DK.holes.push(circle(ud(xT), 0, hubR + FT, 56)); TF.holes.push(pressed(xT, 0, 8, 2 * t));
  const ringD = (nm, y, r, sq, st, u, m) => flat(nm, y, circle(xT, 0, r, 60), {holes:[pressed(xT, 0, 8, 2 * t)], move:"tur", mat:"wood2", sharp:true, seq:sq, stage:st, unit:u, marks:m || []});
  ringD("PV1", yF - t, ringR, 70.1, "pivot", "tower"); ringD("PV2", yF - 2 * t, ringR, 70.2, "pivot", "tower", [{k:"circle", x:xT, y:0, r:ringR - 2, lw:.5}]); ringD("PVh", yDeck - t, hubR, 70.3, "pivot", "tower"); ringD("PVr", yDeck - 2 * t - .3, hubR + FT + 5, 85, "pivot2");
  range(2, i => plate("PVs" + (i + 1), [xT, 0, (i - 1) * t], FX, UP, rect(-4, yDeck - 2 * t - .3, 8, yF + t - yDeck + 2 * t + .3), {move:"tur", mat:"wood2", sharp:true, seq:70.05, stage:"pivot", unit:"tower"}));
  /* the gun: layers side by side round z = c; heights follow a circle of radius R */
  const R = sp.R, nk = R > 7 ? 2 : 1, cs = sp.twin ? [-1, 1].map(s => s * t * (4)) : [0], front = TK[plan.length - 1], xIn = xT + hi - E - t, RB = 11.8, xa = xIn - RB - 1, yG = yG0 + Math.max(13, H / 2 - .5), hK = k => 2 * Math.sqrt(R * R - (k * t) * (k * t)) * (k ? .985 : 1);
  const Zm = cs[cs.length - 1] + (nk + .5) * t, Rh = 7.55, RS = R + 5.5 + (R > 7 ? 1 : 0), xs = xT + hi + 1.2 + RS * .36, xm = Math.max(xs + RS + (sp.rocket ? 42 : 14.5), xT + hi + sp.gun * ((+o.gun || 100) / 100) * sL);
  const shield = uni(circle(xs, yG, RS, 64)), cutBack = rect(xs - 30, yG - 30, xT + hi + 1.4 - xs + 30, 60), SH = sub(shield, cutBack), shP = [[xs + 1.6, yG + 4.3 + (R > 7 ? 1.4 : 0)], [xs + 1.6, yG - 4.3 - (R > 7 ? 1.4 : 0)]];
  const ax = () => pressed(xa, yG, 6, t), gq = {move:"gun", mat:"wood2", sharp:true, stage:"gun", unit:"barrel"}, bundle = c => ccw(uni(...range(2 * nk + 1, i => { const k = i - nk, h = hK(k); return rect(-(c + k * t) - t / 2 - .01, yG - h / 2 + FP, t + .02, h - 2 * FP); })).map(([z, y]) => [z + (Math.abs(z + c) > (nk + .4) * t ? (z + c > 0 ? -FP : FP) : 0), y]));
  const lay = (nm, z, Q, q) => plate(nm, [0, 0, z - t / 2], FX, UP, Q, Object.assign({}, gq, q)), XR = [], rings = [];
  if(sp.rocket) rings.push([xm - 40, R + 3.6], [xm - 22, R + 3.6]); else { const L0 = xm - (xs + RS); if(L0 > 44) rings.push([xs + RS + L0 * .42, R + 3.6]); if(sp.brake) rings.push([xm - 12, R + 4], [xm - 5.5, R + 4]); else rings.push([xm - 5, R + 3.6]); if(L0 <= 44 && !sp.brake) rings.push([xm - 5 - t, R + 4.2]); }
  cs.forEach((c, j) => range(2 * nk + 1, i => { const k = i - nk, h = hK(k), z = c + k * t; let tip = rect(xa, yG - h / 2, xm - xa, h);
    if(sp.rocket){ const w = Math.max(0, 1 - Math.abs(k) * t / (R + .5)), n = xm + 16 * w; tip = uni(rect(xa, yG - h / 2, xm - 6 - xa, h), range(13, q => { const a = -PI / 2 + PI * q / 12; return [xm - 6.2 + (n - xm + 6.2) * Math.max(0, Math.cos(a)), yG + h / 2 * Math.sin(a)]; })); }
    lay("G" + (j + 1) + "abcde"[i], z, uni(circle(xa, yG, RB, 60), tip, SH), {holes:[ax(), ...shP.map(p => pin(...p))], seq:74 + j * .1 + i * .01, marks:[]}); }));
  if(sp.twin) range(7 - 2 * nk, i => lay("GM" + (i + 1), (i - 3 + nk) * t, SH, {holes:shP.map(p => pin(...p)), seq:74.05 + i * .01}));
  [-1, 1].forEach(s => range(sp.twin ? 1 : 2, i => lay("GS" + (s > 0 ? "r" : "l") + (i + 1), s * (Zm + t * (i + .5)), sub(circle(xs - .8 * (i + 1), yG, RS - 1.2 * (i + 1), 64), cutBack), {holes:shP.map(p => pin(...p)), seq:74.3 + i * .01, marks:i || sp.twin ? [{k:"circle", x:xs, y:yG, r:RS * .5, lw:.5}] : []})));
  cs.forEach((c, j) => rings.sort((a, b) => a[0] - b[0]).forEach(([x, r], i) => plate("GR" + (j + 1) + (i + 1), [x, 0, 0], BZ, UP, circle(-c, yG, r, 48), Object.assign({}, gq, {holes:[bundle(c)], seq:74.6 + i * .01, marks:[{k:"circle", x:-c, y:yG, r:r - 1.3, lw:.4}]}))));
  /* its shaft, the cheeks with the bearings, the notched disc and the tongue that holds it */
  const z1 = Zm + .3, z2 = z1 + t + .3, zE = z2 + t, NT = 45, RN = 11.6, notched = ccw(range(NT * 4, i => { const a = (i + .5) * 2 * PI / NT / 4, q = i % 4; return [xa + (q === 0 || q === 3 ? RN - .75 : RN) * Math.cos(a), yG + (q === 0 || q === 3 ? RN - .75 : RN) * Math.sin(a)]; }).map(([x, y]) => [2 * xa - x, y]));
  plate("GT", [0, yG - t / 2, 0], FX, BZ, rect(xa - 3, -zE, 6, 2 * zE), Object.assign({}, gq, {seq:75, stage:"tilt"}));
  [1, -1].forEach(s => { const at = z => s > 0 ? z : -z - t, q = s > 0 ? "r" : "l"; plate("GH" + q, [0, 0, at(z1)], FX, UP, circle(xa, yG, Rh, 40), Object.assign({}, gq, {holes:[ax()], seq:75.2, stage:"tilt"}));
    plate("GN" + q, [0, 0, at(z2)], FX, UP, s > 0 ? notched : circle(xa, yG, RN, 48), Object.assign({}, gq, {holes:[ax()], seq:75.3, stage:"tilt"}));
    const cx = xa - 12, ct = [xa - .5, 12]; plate("GC" + q, [0, 0, at(z1)], FX, UP, tabbed(cx, xa + 12, yG0, yR, [ct], t), {holes:[circle(xa, yG, Rh + FT, 44)], move:"tur", seq:75.1, stage:"tilt", unit:"tower", sharp:true}); both(slot(ct[0], -(at(z1) + t / 2), 12, t)); });
  /* the tongue: a springy strip with a nose in a notch */
  const xn = xa - RN + .75, xt = xn - 3.15, tg = uni(rect(xt - 12.4, yG0, 14.6, 5), rect(xt - 12.4, yG0, 6.500, H), rect(xt, yG0 + 1, 2.2, yG - yG0 + 5), [[xt + 1, yG - 1.6], [xt + 2.2, yG - 1.1], [xn - .12, yG - .3], [xn - .12, yG + .3], [xt + 2.2, yG + 1.1], [xt + 1, yG + 1.6]].map(p => p), rect(xt - 9.8, yG0 - t, 9, t + 1), rect(xt - 11.4, yR - 1, 4.5, t + 1));
  plate("GK", [0, 0, z2], FX, UP, sub(tg, rect(xt - 5.9, yG0 + 5, 5.9, H + 5)), {move:"tur", mat:"wood2", seq:76, stage:"click", unit:"tower", sharp:true}); TF.holes.push(slot(xt - 5.3, -(z2 + t / 2), 9, t)); RF.holes.push(slot(xt - 9.15, -(z2 + t / 2), 4.5, t));
  /* walls; the front one has the window of the gun */
  TK.forEach((g, i) => { if(g.room < 6) return; const isF = i === plan.length - 1, tb = isF ? [[g.u0 + 4.500, 6], [g.u1 - 4.500, 6]] : tabsOf(g.u0, g.u1, 2, 11), X = [g.d[0], 0, g.d[1]], p = g.P(0, E + t);
    const free = tb.filter(([c, w]) => { const h = low([[c - w / 2, E], [c + w / 2, E], [c + w / 2, E + t], [c - w / 2, E + t]].map(([u, v]) => g.P(u, v))); return TF.holes.concat(RF.holes).every(q => polyGap(q, h) > 2.8 && !meets(q, h)); });
    free.forEach(([c, w]) => both(ccw(low([[c - w / 2 + FP, E + FP], [c + w / 2 - FP, E + FP], [c + w / 2 - FP, E + t - FP], [c - w / 2 + FP, E + t - FP]].map(([u, v]) => g.P(u, v))))));
    const um = g.len / 2, W2 = Zm + .8, side2 = (i < plan.length - 1 ? 1 : 0) || (i > plan.length - 1 && i < 2 * plan.length - 1 ? -1 : 0), big = side2 && g.len === Math.max(...TK.slice(0, plan.length - 1).map(k => k.len)), Rs = Math.min(8, H * .28);
    const wd = plate("TW" + (i + 1), [p[0], yG0, p[1]], X, UP, tabbed(g.u0, g.u1, 0, H, free, t), {move:"tur", seq:77 + i * .01, stage:"walls", unit:"tower", sharp:true, marks:big || (side2 && Math.abs(g.len - TK[plan.length - 2].len) > 0 && g.len === Math.max(...TK.map(k => k.len))) ? [{k:"poly", pts:star((g.u0 + g.u1) / 2, H / 2, Rs, Rs * .42, 5)}, {k:"poly", pts:star((g.u0 + g.u1) / 2, H / 2, Rs * .6, Rs * .25, 5), fill:true}] : []});
    if(isF){ wd.seq = 73; wd.stage = "turret"; wd.outer = ccw(sub(wd.outer, rect(um - W2, yG - yG0 - R - .9, 2 * W2, H + 9))); } });   /* open at the top: the gun with its round shield is lowered into it, then the roof closes it */
  moves.tur = {origin:[xT, 0, 0], axis:"y", open:(+o.aim || 0) ? +o.aim * PI / 180 : .85, tap:.85}; moves.gun = {origin:[xa, yG, 0], axis:"z", open:(Math.round((+o.elev || 0) / 8) * STEP) || STEP, tap:STEP, parent:"tur"};

  /* things on toothpicks: discs or plates lying on a plate; the pins look for free wood nearest to the wished place */
  const onto = (P, S, d, want, off, y, layers, q, tight) => { let b = null; const ok = (x, z) => off.every(([a, c]) => { const p = S(x + a, z + c); return inP(P.outer, ...p) && gapTo(P.outer, p) > 4 && P.holes.every(h => gapTo(h, p) > 3.6 && !inP(h, ...p)); });
    for(let i = -d; i <= d; i++) for(let j = -d; j <= d; j++){ const x = want[0] + i, z = want[1] + j, v = hyp(i, j); if((!b || v < b[2]) && ok(x, z)) b = [x, z, v]; } if(!b || (tight && !tight(b[0], b[1]))) return null; const [x, z] = b; off.forEach(([a, c]) => P.holes.push(pin(...S(x + a, z + c))));
    layers.forEach((L, k) => flat(q.name + (k + 1), y + k * t, L.map(([a, c]) => [x + a, z + c]), Object.assign({}, q, {name:q.name + (k + 1), mat:"wood2", seq:q.seq + k * .01, holes:(q.ring && k < layers.length - 1 ? [circle(x, -z, q.ring, 32)] : []).concat(off.map(([a, c]) => pin(x + a, -z - c))), marks:k === layers.length - 1 && q.top ? q.top(x, -z) : []}))); return b; };
  const own = (x, z) => [x, -z], tq = {move:"tur", stage:"roof2"}, bx = xT + lo;
  const cu = sp.cup && onto(RF, own, 24, [xT + (lo + hi) / 2 - 8, 10], [[-7, 0], [7, 0]], yR + t, [circle(0, 0, 11.5, 48), circle(0, 0, 11, 48), circle(0, 0, 10.5, 48)], Object.assign({name:"CU", seq:80, ring:0, top:(x, y) => [{k:"circle", x, y, r:8.6, lw:.6}, {k:"rect", x:x - 5, y:y - 1.2, w:10, h:2.4, r:1, lw:.5}, ...range(8, i => ({k:"circle", x:x + 9.6 * Math.cos(i * PI / 4), y:y + 9.6 * Math.sin(i * PI / 4), r:.45, fill:true}))]}, tq));
  onto(RF, own, 24, [xT + (lo + hi) / 2 - 6, -13], [[-4.5, 0], [4.5, 0]], yR + t, [rrect(-9, -7.5, 18, 15, 4)], Object.assign({name:"HT", seq:80.2, top:(x, y) => [{k:"rect", x:x - 6.6, y:y - 5, w:13.2, h:10, r:2.5, lw:.6}, {k:"line", pts:[[x - 3, y + 2.4], [x + 3, y + 2.4]], lw:1}]}, tq));
  if(sp.radar){ let bst = null; for(let x = bx + 6; x < bx + 34 && !bst; x += 1) for(const z of [0, 3, -3, 6, -6, 10, -10]){ const h = slot(x, -z, t, 9); if((!cu || Math.abs(x - cu[0]) > 13.5) && h.every(p => inP(RF.outer, ...p) && gapTo(RF.outer, p) > 3.6) && RF.holes.every(q => polyGap(q, h) > 3.4 && !meets(q, h))){ bst = [x, z]; RF.holes.push(h); break; } } if(bst) plate("RD", [bst[0] - t / 2, 0, 0], BZ, UP, uni(rect(-bst[1] - 4.5, yR, 9, 14), rrect(-bst[1] - 17, yR + t + 7, 34, 15, 6)), {move:"tur", mat:"wood2", seq:80.5, stage:"roof2", marks:[-10, -5, 0, 5, 10].map(d => ({k:"line", pts:[[-bst[1] + d, yR + t + 9], [-bst[1] + d, yR + t + 20]], lw:.5})).concat([{k:"line", pts:[[-bst[1] - 14, yR + t + 14.5], [-bst[1] + 14, yR + t + 14.5]], lw:.5}])}); }

  /* ---------- on the hull ---------- */
  const dOwn = (x, z) => [ud(x), -z], gx0 = gD.A[0] + gD.u0, gx1 = gD.A[0] + gD.u1;
  const onDeck = (nm, x, z, off, L, top, sq) => { const p0 = parts.length, b = onto({outer:DK.outer, holes:DK.holes}, dOwn, 6, [x, z], off, yDeck, L, {name:nm, seq:sq, stage:"deck", unit:"upper", top}); void p0; return b; };
  const rear = xT + lo - gx0, grille = (w, d) => { const n = Math.max(1, Math.floor((w - 7) / 6.6)); return range(n, i => rrect(-w / 2 + 3.5 + (w - 7) * (i + .5) / n - 1.5, -d / 2 + 4, 3, d - 8, 1.2)); };
  if(xT - ringR - 3 - gx0 > 18){ const w = Math.min(40, xT - ringR - 4 - gx0 - 3), cx = gx0 + 2 + w / 2, d = 34; [-1, 1].forEach((s, j) => { const p0 = parts.length, b = onDeck("EG" + "ab"[j], cx, s * 21, [[-w / 2 + 3, -d / 2 + 2 + 1], [w / 2 - 3, d / 2 - 3]], [rrect(-w / 2 - .5, -d / 2 - .5, w + 1, d + 1, 2)], null, 63 + j * .1); if(b) grille(w, d - 5).forEach(q => parts[p0].holes.push(q.map(([a, c]) => [b[0] + a, -b[1] + c]))); }); } void rear;
  if(gx1 - (xT + ringR + 3) > 17) onDeck("DH", Math.min(gx1 - 10, (gx1 + xT + ringR) / 2 + 3), 26, [[-4, 0], [4, 0]], [circle(0, 0, 8.5, 40)], (x, y) => [{k:"circle", x, y, r:6.4, lw:.6}, {k:"line", pts:[[x - 3, y], [x + 3, y]], lw:1}], 63.4);
  /* lamps on the sloped front, pipes on the tail: discs in the plane of their plate */
  const face = (P, g, nm, u, v, rs, st, sq) => { const X = [g.d[0], g.d[1], 0], N = [-g.n[0], -g.n[1], 0], Y = cross(N, X), off = [-2.6, 2.6]; if(u - 6 < g.u0 || u + 6 > g.u1) return; off.forEach(a => P.holes.push(pin(u, v + a))); rs.forEach((r, k) => { const p = g.P(0, E - k * t); plate(nm + (k + 1), [p[0], p[1], 0], X, Y, circle(u, v, r, 36), {mat:"wood2", sharp:true, seq:sq + k * .01, stage:st, unit:"upper", holes:off.map(a => pin(u, v + a)), marks:k === rs.length - 1 ? [{k:"circle", x:u, y:v, r:r - 1.4, lw:.6}] : []}); }); };
  const ug = (gG.u0 + gG.u1) / 2; [-1, 1].forEach((s, j) => face(GL, gG, "LP" + "ab"[j], ug, s * (zW - 18), [6.5, 5.5], "lamps", 63.6 + j * .1));
  GL.marks.push(...[-1, 0, 1].map(k => ({k:"rect", x:ug - Math.min(7, gG.room / 2 - 4), y:k * 14 - 6, w:Math.min(14, gG.room - 8), h:12, r:1.5, lw:.6}))); TL.marks.push(...range(5, i => ({k:"line", pts:[[(K[0].u0 + K[0].u1) / 2 - 4, -16 + i * 8], [(K[0].u0 + K[0].u1) / 2 + 4, -16 + i * 8]], lw:.6})));
  DK.marks.push({k:"circle", x:ud(xT), y:0, r:ringR + 1.5, lw:.6});
  const mp = flat("MP", yM, sp.skirt ? [[x0, -FL], [x1, -FL], [x1, FL], [x0, FL]] : [[x0, -FL], [x1, -FL], [x1, FL], [x0, FL]], {holes:MP.holes, seq:50, stage:"main", round:7, marks:[1, -1].map(s => ({k:"line", pts:[[x0 + 8, s * (FL - 2)], [x1 - 8, s * (FL - 2)]], lw:.5}))});
  if(sp.boxes && !sp.skirt && FL - zW >= 9) [1, -1].forEach((s, a) => [.24, .7].forEach((f, b) => onto(mp, own, 3, [x0 + (x1 - x0) * f, s * (zW + (FL - zW) / 2)], [[-10, 0], [10, 0]], yT, [rrect(-15, -4.3, 30, 8.6, 1.2), rrect(-15, -4.3, 30, 8.6, 1.2), rrect(-15.4, -4.5, 30.8, 9, 1.2)], {name:"BX" + (2 * a + b + 1) + "-", seq:90 + a * .2 + b * .1, stage:"boxes", top:(x, y) => [{k:"line", pts:[[x - 8, y - 4], [x - 8, y + 4]], lw:.6}, {k:"line", pts:[[x + 8, y - 4], [x + 8, y + 4]], lw:.6}]})));
  if(sp.skirt) [1, -1].forEach((s, a) => { const za = FL - 3.6 - t, f = Q => s > 0 ? Q : Q.map(([x, y]) => [-x, y]).reverse(), y0 = yM - 30, xs2 = [x0 + 24, (x0 + x1) / 2, x1 - 24], n = 5, w = (x1 - x0 - 8) / n; xs2.forEach(x => MP.holes.push(slot(x, -s * (za + t / 2), 14, t)));
    plate("SK" + (s > 0 ? "r" : "l"), [0, 0, s > 0 ? za : -za], s > 0 ? FX : [-1, 0, 0], UP, f(uni([[x0 + 4, yM], [x0 + 4, y0 + 12], [x0 + 16, y0], [x1 - 16, y0], [x1 - 4, y0 + 12], [x1 - 4, yM]].reverse(), ...xs2.map(x => rect(x - 7, yM - 1, 14, t + 1)))), {seq:92 + a * .1, stage:"skirt", round:2, marks:range(n - 1, i => ({k:"line", pts:[[s * (x0 + 4 + w * (i + 1)), y0 + 2], [s * (x0 + 4 + w * (i + 1)), yM - 2]], lw:.7}))}); });

  /* ---------- the two chains: always the last parts ---------- */
  chain.forEach((C, s) => { const d = parts.length - chainAt; C.forEach(p => { p.seq = undefined; parts.push(p); }); run.chain.links.forEach(l => links.push(Object.assign({}, l, {ids:l.ids.map(i => i + d), side:s}))); });
  parts.forEach(p => { p.outer = ccw(p.outer); });
  const y9 = Math.min(...G.road.map(c => c[1])) - G.r - 8.8;
  return {parts, moves, extras:[], order:true, auto:"crankR", cam:{k:1.2}, light:null, size:{w:xm + (sp.rocket ? 16 : 0) - x0, h:yR + t + (sp.radar ? 25 : sp.cup ? 3 * t : t) - y9, d:2 * FL}, say:Object.assign({}, TR.SAY, SAY), chain:{links, before:"outer", join:run.chain.join}, track:run.track};
}
const N4 = (ru, uk, en, fi) => ({ru, uk, en, fi});
const SAY = {plate:N4("🧱 Борт танка: две стенки держат все колёса. Таких бортов нужно два.", "🧱 Борт танка: дві стінки тримають усі колеса. Таких бортів потрібно два.", "🧱 A side of the tank: two plates hold all the wheels. You need two sides.", "🧱 Panssarivaunun kylki: kaksi levyä pitää kaikki pyörät. Kylkiä tarvitaan kaksi."),
  tub:N4("🧩 Перегородки соединяют два борта.", "🧩 Перегородки з’єднують два борти.", "🧩 The bulkheads join the two sides.", "🧩 Väliseinät yhdistävät kyljet."),
  main:N4("🛡️ Большая плита накрывает борта. Нажимай над каждым шипом до щелчка.", "🛡️ Велика плита накриває борти. Натискай над кожним шипом до клацання.", "🛡️ The big plate covers the sides. Press over every tab until it clicks.", "🛡️ Iso levy peittää kyljet. Paina jokaisen tapin kohdalta, kunnes naksahtaa."),
  upper:N4("🛡️ Верхний корпус.", "🛡️ Верхній корпус.", "🛡️ The upper hull.", "🛡️ Ylärunko."), deck:N4("🪛 Решётки и люк: на зубочистках.", "🪛 Решітки й люк: на зубочистках.", "🪛 Grilles and hatch: on toothpicks.", "🪛 Ritilät ja luukku hammastikuilla."), lamps:N4("💡 Фары: на зубочистках.", "💡 Фари: на зубочистках.", "💡 Lamps: on toothpicks.", "💡 Valot hammastikuilla."),
  turret:N4("🏰 Башня: начинаем с пола.", "🏰 Башта: починаємо з підлоги.", "🏰 The turret: we begin with its floor.", "🏰 Torni: aloitetaan lattiasta."), pivot:N4("🔄 На этой оси башня поворачивается.", "🔄 На цій осі башта повертається.", "🔄 The turret turns on this shaft.", "🔄 Torni kääntyy tällä akselilla."), pivot2:N4("🔒 Стопор снизу держит башню.", "🔒 Стопор знизу тримає башту.", "🔒 The stop below holds the turret.", "🔒 Alapuolen pysäytin pitää tornin."),
  gun:N4("🎯 Пушка: слои кладём рядом, зубочистки сквозь щит, кольца надеваем с дула.", "🎯 Гармата: шари кладемо поруч, зубочистки крізь щит, кільця надягаємо з дула.", "🎯 The gun: the layers lie side by side, toothpicks go through the shield, the rings slide on from the muzzle.", "🎯 Tykki: kerrokset vierekkäin, hammastikut kilven läpi, renkaat pujotetaan suusta."), tilt:N4("↕️ Ось пушки: ствол поднимается.", "↕️ Вісь гармати: ствол піднімається.", "↕️ The shaft of the gun: the barrel tilts.", "↕️ Tykin akseli: putki nousee."),
  click:N4("🔊 Пружинка: она щёлкает и держит ствол.", "🔊 Пружинка: вона клацає й тримає ствол.", "🔊 The spring: it clicks and holds the barrel.", "🔊 Jousi: se naksuu ja pitää putken."), walls:N4("🧱 Стенки башни: каждая в свои прорези.", "🧱 Стінки башти: кожна у свої прорізи.", "🧱 The walls of the turret, each into its slots.", "🧱 Tornin seinät, kukin omiin rakoihinsa."), roof:N4("🏰 Крыша закрывает башню.", "🏰 Дах закриває башту.", "🏰 The roof closes the turret.", "🏰 Katto sulkee tornin."), roof2:N4("🎩 На крыше башни.", "🎩 На даху башти.", "🎩 On the roof of the turret.", "🎩 Tornin katolla."),
  boxes:N4("🧰 Ящики на крыльях: на зубочистках.", "🧰 Ящики на крилах: на зубочистках.", "🧰 Boxes on the fenders: on toothpicks.", "🧰 Laatikot lokasuojilla hammastikuilla."), skirt:N4("🛡️ Экран прикрывает гусеницу.", "🛡️ Екран прикриває гусеницю.", "🛡️ The skirt covers the track.", "🛡️ Suojalevy peittää telan.")};

STM.KINDS.tank = {type:Object.keys(TANKS), L:[200, 260, 240, 20], gun:[60, 130, 100, 5], aim:[-120, 120, 0, 5], elev:[0, 16, 0, 8], rw:["auto", "3", "4", "5"], disc:["auto", "spokes", "star", "holes", "plain"], tread:["auto", "chevron", "bars", "dots", "plain"],
  guns:["auto", "1", "2"], brake:["auto", "on", "off"], cup:["auto", "on", "off"], boxes:["auto", "on", "off"], skirt:["auto", "on", "off"], text:""};
STM.SIZEFIX = Object.assign(STM.SIZEFIX || {}, {tank:[200, 260]}); STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {tank:200});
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
    const types = Object.keys(TANKS), sizes = [240, 260, 220, 200];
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
