/* Karlo_design — THE DRUM MACHINE (owner, Dec 28 2026: «добавим барабан-автомат, 10 вариантов и каждому можно выбрать мелодию»; number 6 of docs/ideas/leonardo-workshop.jpg).
   A real music machine of flat 3 mm birch, no glue. x = from the scene (back) to the bars (front), y = up, z = to the right; everything is worked out from t.
     PROGRAM  a shaft with toothed discs, one disc for one hammer. The song is cut into the teeth: one turn = the whole song (32 or 24 steps).
     HAMMER   an arm on a hub at the back. Its finger rides on the disc: a tooth lifts it slowly, the steep end of the tooth lets it fall — a knock. The top of the disc runs away from
              the hub, so the arm is dragged, never pushed; turned the wrong way the steep side simply stops against the finger.
     CUSHION  a rubber band across under the arms carries them 1.5 mm above the bars: they strike by their swing and spring back (otherwise the bar would be damped).
     SOUND    bars of plywood lying on their nodes (0.224 of the length from each end): a bar shorter by 2^(1/24) sounds a semitone higher. Two sticks beat a drum of slats.
     SHAFTS   nothing is placed by eye: every strip is widest in the middle and has a step for every disc, .6 mm a side, down to both ends. A disc slides on from its own end and stops
              at its step; its hole is as wide as the shaft there. OUT = the air between a wall and the stop outside it.
   Turned by a crank, or (cart, train) by the wheels through two gears. Ten bodies with one and the same tested mechanism. Tables of motion are worked out from the real outlines.
   Proof: tests/kits/beat.cjs. Pictures: kd-beat-art.js (tools/art/beat.cjs), texts: kd-beat-text.js, menu and sound: kd-beat-menu.js. */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.mech) return;
const M = STM.mech, {circle} = STM.geo, PI = Math.PI, FP = M.FIT_PRESS, TH = M.TOOTHPICK_HOLE / 2, HP = [-PI / 2, 0, 0], VB = [0, -PI / 2, 0];
const range = (n, f) => Array.from({length:n}, (_, i) => f(i)), box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], pt = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], disc = (c, r, n) => circle(c[0], c[1], r, n || Math.max(28, Math.round(r * 3)));
const PC = () => root.polygonClipping, cl = r => [...r, r[0]], ar = r => { let a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; }); return Math.abs(a / 2); };
const big = mp => mp.map(g => g.map(r => r.slice(0, -1))).sort((a, b) => ar(b[0]) - ar(a[0]))[0], uni = (...a) => big(PC().union(...a.map(r => [cl(r)])))[0], cut = (o, ...h) => big(PC().difference([cl(o)], ...h.map(r => [cl(r)])))[0];

/* ---------- the songs: old folk tunes and classics, free for everybody. s: one sign = a crotchet, two notes in brackets = quavers, - = a rest; at: step:note. Numbers = steps of the scale (1 = do) ---------- */
const SONGS = {
  noah:{n:32, s:"1 1 1 3 2 2 2 4 3 3 2 2 1 - - -"},                       /* Ukko Nooa */
  bells:{n:24, s:[[0, 3], [2, 2], [3, 3], [4, 1]], minor:1, rep:6},        /* Shchedryk: x . x x x . in 3/4 */
  star:{n:32, s:"1 1 5 5 6 6 5 - 4 4 3 3 2 2 1 -"},                        /* Twinkle, twinkle */
  joy:{n:32, at:"0:3 2:3 4:4 6:5 8:5 10:4 12:3 14:2 16:1 18:1 20:2 22:3 24:3 27:2 28:2"},                      /* Ode to Joy */
  jingle:{n:32, at:"0:3 2:3 4:3 8:3 10:3 12:3 16:3 18:5 20:1 23:2 24:3"},                   /* Jingle Bells */
  jacques:{n:32, s:"1 2 3 1 1 2 3 1 3 4 5 - 3 4 5 -"},                     /* Frère Jacques */
  lamb:{n:32, s:"3 2 1 2 3 3 3 - 2 2 2 - 3 5 5 -"},                        /* Mary had a little lamb */
  bridge:{n:32, at:"0:5 3:6 4:5 6:4 8:3 10:4 12:5 16:2 18:3 20:4 24:3 26:4 28:5"},                      /* London Bridge */
  saints:{n:32, s:"- 1 3 4 5 - - - - 1 3 4 5 - - -"},                      /* When the saints */
  buns:{n:32, s:"3 2 1 - 3 2 1 - (11)(11)(22)(22) 3 2 1 -"}                /* Hot cross buns */
};
const SEMI = [0, 0, 2, 4, 5, 7, 9];
/* song → {n: steps, notes: [[step, semitone]…]} */
function song(o){ const id = o.mel || "noah";
  if(id === "own"){ const T = String(o.text || "").replace(/[^1-6\-. ]/g, "").replace(/[. ]/g, "-").slice(0, 16), q = /[1-6]/.test(T) ? T : "12345654"; const rep = q.length <= 8 ? q.padEnd(8, "-") + q.padEnd(8, "-") : q.padEnd(16, "-"); return {n:32, notes:[...rep].flatMap((c, i) => c === "-" ? [] : [[i * 2, SEMI[+c]]])}; }
  const S = SONGS[id] || SONGS.noah; if(S.rep) return {n:S.n, notes:range(S.n / S.rep, b => S.s.map(([i, v]) => [b * S.rep + i, v])).flat()};
  if(S.at) return {n:S.n, notes:S.at.split(" ").map(q => { const [a, b] = q.split(":"); return [+a, SEMI[+b]]; })};
  const N = []; let i = 0;
  for(const w of S.s.match(/\(\d\d\)|\S/g)){ if(w[0] === "("){ N.push([i, SEMI[+w[1]]], [i + 1, SEMI[+w[2]]]); } else if(w !== "-") N.push([i, SEMI[+w]]); i += 2; } return {n:S.n, notes:N}; }
/* what the two drum sticks do: [low, high] for one bar of 8 (4/4) or 6 steps (3/4) */
const BEATS = {march:[[0, 4], [2, 6]], polka:[[0, 4], [2, 3, 6, 7]], gallop:[[0, 3, 4], [6]], soft:[[0], [4]]}, BEATS3 = {march:[[0], [2, 4]], polka:[[0], [2, 3, 4]], gallop:[[0, 3], [2, 5]], soft:[[0], [4]]};
const drums = (o, n) => { const three = n === 24, bar = three ? 6 : 8, B = (three ? BEATS3 : BEATS)[o.beat] || BEATS.march; return B.map(b => range(n / bar, k => b.map(i => k * bar + i)).flat()); };

/* ---------- the numbers of the mechanism ---------- */
const G = {YB:52, R0:38, H:4, HC:5.5, TIP:1.6, P:[-54, 101], X:76, YS:90.5, PITCH:15, D:30, GAP:.5, RH:9, XB:-66, XF:124, XG:-30, XC:36, XT:24, ST:1.2, OUT:.3, BR:7.8};
/* the disc of a hammer: teeth that end at the steps `hits`. Before the first turn (angle 90° = under the finger) there is no tooth */
function teeth(n, hits){ const d = 2 * PI / n, set = new Set(hits), o = [], R = G.R0, T = R + G.H; for(let k = 0; k < n; k++){ const e = PI / 2 + (k + .78) * d; if(!set.has(k)){ range(3, j => o.push(pt([0, 0], R, e - d + d * (j + .5) / 3))); continue; }
    const w = n === 24 ? .62 : .74, a0 = e - w * d; if(!set.has((k + n - 1) % n)) o.push(pt([0, 0], R, e - d + .04)); range(6, j => o.push(pt([0, 0], R + G.H * j / 5, a0 + (w - .12) * d * j / 5))); o.push(pt([0, 0], T, e - .012), pt([0, 0], R, e)); } return o; }
/* the disc of the conductor: soft waves, one for two beats */
const waves = n => { const k = n === 24 ? 4 : 8; return range(192, i => { const a = PI / 2 + 2 * PI * i / 192; return pt([0, 0], G.R0 + G.HC * (1 - Math.cos(k * 2 * PI * i / 192)) / 2, a); }); };
/* how far the arm is turned (radians) when the disc has turned by th: the least lift with the round tip of the finger outside the outline. Radius table of the outline first */
function rider(O){ const N = 5760, tb = new Float64Array(N); O.forEach((a, i) => { const b = O[(i + 1) % O.length]; let u = Math.atan2(a[1], a[0]), v = Math.atan2(b[1], b[0]), dv = v - u; if(dv > PI) dv -= 2 * PI; if(dv < -PI) dv += 2 * PI; const m = Math.max(1, Math.ceil(Math.abs(dv) / (2 * PI) * N * 2)); for(let j = 0; j <= m; j++){ const x = a[0] + (b[0] - a[0]) * j / m, y = a[1] + (b[1] - a[1]) * j / m, k = ((Math.round(Math.atan2(y, x) / (2 * PI) * N) % N) + N) % N, r = Math.hypot(x, y); if(r > tb[k]) tb[k] = r; } });
  const px = G.P[0], py = G.P[1] - G.YB, c0 = [0, G.R0 + G.GAP + G.TIP], tip = range(19, j => { const a = -PI + PI * j / 18; return [c0[0] + G.TIP * Math.cos(a) - px, c0[1] + G.TIP * Math.sin(a) - py]; });
  const free = (al, th) => { const c = Math.cos(al), s = Math.sin(al); for(const [x, y] of tip){ const X = x * c - y * s + px, Y = x * s + y * c + py, k = ((Math.round((Math.atan2(Y, X) + th) / (2 * PI) * N) % N) + N) % N; if(Math.hypot(X, Y) < tb[k] + .04) return false; } return true; };
  return th => { if(free(0, th)) return 0; let a = 0, b = .2; for(let i = 0; i < 14; i++){ const m = (a + b) / 2; if(free(m, th)) b = m; else a = m; } return b; }; }

/* ---------- ten bodies: figure that conducts, picture on the scene, outline of the scene, cut-outs of the sides, wheels ---------- */
const TYPES = {
  cart:{mel:"star", pal:"pony", art:"carousel", top:"wagon", win:"dia", wheels:1}, organ:{mel:"joy", pal:"bear", art:"violin", top:"arch", win:"drop"}, circus:{mel:"saints", pal:"elephant", art:"tent", top:"tent", win:"star"},
  castle:{mel:"bridge", pal:"dragon", art:"castle", top:"castle", win:"arch"}, ship:{mel:"buns", pal:"duck", art:"boat", top:"wave", win:"wave"}, train:{mel:"lamb", pal:"dog", art:"train", top:"roof", win:"ring", wheels:1},
  forest:{mel:"noah", pal:"rabbit", art:"owlw", top:"hills", win:"leaf"}, space:{mel:"star", pal:"robotw", art:"rocket", top:"orbit", win:"star"}, cats:{mel:"jacques", pal:"cat", art:"catface", top:"ears", win:"heart"}, winter:{mel:"jingle", pal:"panda", art:"snowman", top:"snow", win:"flake"}};
const ART = {owlw:["KDArt", "owl"], robotw:["KDArt", "robot"]}, getArt = n => { if(ART[n]) return root[ART[n][0]].get(ART[n][1]); for(const L of ["KDBeatArt", "KDParkArt", "KDArt"]){ const a = root[L] && root[L].get(n); if(a) return a; } return null; };   /* pictures: tools/art (kd-beat-art.js, kd-park-art.js, kd-art.js) */
const starP = (c, r, q, n) => range(2 * n, i => pt(c, i % 2 ? r * q : r, PI / 2 + i * PI / n)), heart = (c, k) => range(36, i => { const a = i * PI / 18; return [c[0] + k * 16 * Math.sin(a) ** 3 / 16, c[1] + k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + k * .12]; });
const WIN = {dia:c => [[c[0] - 8, c[1]], [c[0], c[1] - 14], [c[0] + 8, c[1]], [c[0], c[1] + 14]], drop:c => range(32, i => { const a = i * PI / 16; return [c[0] + 9 * Math.sin(a) * Math.sin(a / 2), c[1] + 13 * Math.cos(a)]; }), star:c => starP(c, 12, .46, 5), arch:c => [[c[0] - 7, c[1] - 14], [c[0] + 7, c[1] - 14], ...range(11, i => pt([c[0], c[1] + 6], 7, i * PI / 10))], wave:c => disc(c, 9.5), ring:c => disc(c, 10),
  leaf:c => [...range(12, i => [c[0] - 8 * Math.sin(PI * i / 12), c[1] - 14 + 28 * i / 12]), ...range(12, i => [c[0] + 8 * Math.sin(PI * i / 12), c[1] + 14 - 28 * i / 12])], heart:c => heart(c, 11), flake:c => starP(c, 12, .5, 6)};
/* the scene: outline above the sides (y = 107) for the width ±w; the picture (48 mm) stands on y = 117 */
const TOP = {
  arch:w => [[-w, 107.2], [w, 107.2], ...range(33, i => [w * Math.cos(PI * i / 32), 118 + 56 * Math.sin(PI * i / 32)])], wagon:w => [[-w, 107.2], [w, 107.2], [w, 124], ...range(25, i => { const u = 1 - i / 12; return [u * w, 128 + 44 * (1 - u * u) ** .7]; }), [-w, 124]],
  tent:w => [[-w, 107.2], [w, 107.2], [w, 128], ...range(13, i => { const u = 1 - i / 12; return [u * (w - 6) + 5, 128 + 54 * (1 - u) ** 1.35]; }), ...range(13, i => { const u = i / 12; return [-u * (w - 6) - 5, 128 + 54 * (1 - u) ** 1.35]; }), [-w, 128]],
  castle:w => { const o = [[-w, 107.2], [w, 107.2]], n = 7, s = 2 * w / n; range(n, i => { const a = w - i * s, b = a - s, h = i === 0 || i === n - 1 ? 164 : i % 2 ? 158 : 172; o.push([a, h], [b, h]); }); return o; },
  wave:w => [[-w, 107.2], [w, 107.2], ...range(49, i => { const u = 1 - i / 24; return [u * w, 160 + 9 * Math.cos(u * PI * 3) + 8 * (1 - u * u)]; })], roof:w => [[-w, 107.2], [w, 107.2], [w, 152], [w * .72, 162], [w * .4, 174], [-w * .4, 174], [-w * .72, 162], [-w, 152]],
  hills:w => [[-w, 107.2], [w, 107.2], ...range(61, i => { const u = 1 - i / 30; return [u * w, 138 + 38 * Math.exp(-((u) ** 2) * 7) + 14 * Math.exp(-((Math.abs(u) - .72) ** 2) * 40)]; })], orbit:w => [[-w, 107.2], [w, 107.2], [w, 122], ...range(41, i => pt([0, 126], 1, PI * i / 40)).map(([x, y]) => [x * (w - 4), 126 + (y - 126) * 50]), [-w, 122]],
  ears:w => { const k = Math.min(1, w / 62); return [[-w, 107.2], [w, 107.2], [w, 126], [54 * k, 150], [48 * k, 180], [22 * k, 168], ...range(9, i => { const u = 1 - i / 4; return [u * 18 * k, 170 - 2 * u * u]; }), [-22 * k, 168], [-48 * k, 180], [-54 * k, 150], [-w, 126]]; },
  snow:w => [[-w, 107.2], [w, 107.2], [w, 122], ...range(6, i => range(7, j => { const u = 1 - (i + j / 7) / 3; return [u * w, 126 + 44 * (1 - Math.abs(u)) + 6 * Math.sin(PI * j / 7)]; })).flat(), [-w, 122]]};

function beat(o){
  const t = +o.ply || 3, L0 = +o.L || 88, id = TYPES[o.type] ? o.type : "cart", Y = TYPES[id], S = song(o), n = S.n, parts = [], moves = {}, bad = [];
  const tones = [...new Set(S.notes.map(q => q[1]))].sort((a, b) => a - b), nb = tones.length, dr = drums(o, n), B = [0, G.YB], P = G.P, X = G.X, YS = G.YS, mv = "crank", SP = .19;
  const put = (name, outer, holes, pos, rot, q) => { const p = Object.assign({name, outer, holes:holes || [], t, pos, rot, mat:"wood", marks:[]}, q); parts.push(p); return p; };
  const side = (nm, z, O, H, q) => put(nm, O, H, [0, 0, z], null, q), lie = (nm, y, O, H, q) => put(nm, O, H, [0, y, 0], HP, q), across = (nm, x, O, H, q) => put(nm, O, H, [x, 0, 0], VB, q);   /* lie: (x, −z) · across: (z, y), wood from x − t to x */
  const face = (nm, x, O, H, q) => put(nm, O, H, [x - t, 0, 0], [0, PI / 2, 0], q);   /* (−z, y), the engraved side looks forward, to the bars */
  const at = (c, O) => O.map(p => [p[0] + c[0], p[1] + c[1]]), ring = (c, r, lw) => ({k:"circle", x:c[0], y:c[1], r, lw:lw || .7}), dot = (c, r) => ({k:"circle", x:c[0], y:c[1], r:r || .8, fill:true}), lineM = (pts, lw) => ({k:"line", pts, lw:lw || .7}), txt = (s, c, z) => ({k:"text", text:String(s), x:c[0], y:c[1], size:z});
  /* lanes from left to right: the conductor, the bars (low … high), the drum with two sticks */
  const W2 = (91 + G.PITCH * (nb - 1)) / 2, zc = -W2 + 8, zb = tones.map((_, i) => zc + 13 + i * G.PITCH), zd = zb[nb - 1] + 8 + G.D, zs = [zd - 9, zd + 9], lanes = [zc, ...zb, ...zs], ZL = lanes.map(z => z - t / 2);
  const len = v => L0 * Math.pow(2, -v / 24), slotZ = (z, w) => [z - t / 2 - w, z + t / 2 + w];

  /* ---------- 1. the floor with what stands on it ---------- */
  const FX = [-52, 6, 84], xr = [-1, 1], node = v => .276 * len(v), xd = range(10, i => i * PI / 5 + PI / 10), dc = [X, -zd];
  const tabF = (x0, z, w) => box(x0 - t + FP, x0 - FP, -z - w + FP, -z + w - FP);
  /* a rail runs slantwise under the nodes of all bars: straight line through the lowest and the highest */
  const zA = zb[0] - 8, zE = zb[nb - 1] + 7.5, rails = xr.map(s => { const x0 = X + s * node(tones[0]), x1 = X + s * node(tones[nb - 1]), a = Math.atan2(x1 - x0, zb[nb - 1] - zb[0]), at0 = z => x0 + (x1 - x0) * (z - zb[0]) / (zb[nb - 1] - zb[0]); return {s, a, at0, x0, z0:zb[0]}; });
  /* along the rail u = distance from its foot at the first bar */
  const railP = (r, u, w) => { const c = Math.cos(r.a), s = Math.sin(r.a); return [r.x0 + u * s + w * c, -(r.z0 + u * c - w * s)]; }, rl = (zE - zb[0]) / Math.cos(rails[0].a), r0 = -(zb[0] - zA), ft = [r0 + 9, rl - 9];
  const cT = [-W2 + 14, 0, W2 - 14], pB = [-W2 + 20, W2 - 20], floor = uni(box(G.XB - t - 1.5, G.XF + 4, -W2, W2), ...FX.flatMap(x => [box(x - 8, x + 8, W2 - 1, W2 + t), box(x - 8, x + 8, -W2 - t, -W2 + 1)]));
  const combF = lanes.map((z, i) => i ? (lanes[i - 1] + z) / 2 : 0).slice(1), cf = [combF[0], combF[combF.length - 1]], cw = 5;
  const slats = xd.map(a => { const c = Math.cos(a), s = Math.sin(a), r = 25; return [[-t / 2 + FP, -3.8 + FP], [t / 2 - FP, -3.8 + FP], [t / 2 - FP, 3.8 - FP], [-t / 2 + FP, 3.8 - FP]].map(([u, v]) => [(r + u) * c - v * s, (r + u) * s + v * c]); });
  lie("floor", 0, floor, [...pB.flatMap(z => [tabF(G.XB, z, 6), tabF(G.XF, z, 6)]), ...cf.map(z => tabF(G.XC, z, cw)), ...rails.flatMap(r => ft.map(u => [[u - 5 + FP, -t / 2 + FP], [u + 5 - FP, -t / 2 + FP], [u + 5 - FP, t / 2 - FP], [u - 5 + FP, t / 2 - FP]].map(([a, b]) => railP(r, a, b)))), ...slats.map(h => at(dc, h))], {seq:1, stage:"floor", marks:[ring(dc, 31), ring(dc, 18, .5)]});
  across("comb", G.XC, (() => { let O = uni(box(-W2, W2, t, 72), box(-W2 - t, W2 + t, 12, 24), ...cf.map(z => box(z - cw, z + cw, 0, t + 1))); lanes.forEach(z => { const [a, b] = slotZ(z, .4); O = cut(O, box(a, b, 19, 80)); }); return O; })(), [], {seq:2, stage:"comb", mat:"wood2"});
  rails.forEach((r, i) => { const top = YS - t, pegs = zb.map(z => (z - r.z0) / Math.cos(r.a)), O = uni(box(r0, rl, t, top), ...ft.map(u => box(u - 5, u + 5, 0, t + 1)), ...pegs.map(u => box(u - 2, u + 2, top - 1, YS + 2.4)));
    const wn = range(Math.max(1, Math.round((rl - r0) / 26)), k => { const m = Math.max(1, Math.round((rl - r0) / 26)), w = (rl - r0 - 6) / m, a = r0 + 3 + k * w; return [[a + 3, 16], [a + w - 3, 16], [a + w - 3, 62], ...range(7, j => { const h = (w - 6) / 2; return [a + 3 + h + h * Math.cos(PI * (j + 1) / 8), 62 + Math.min(h, 12) * Math.sin(PI * (j + 1) / 8)]; }), [a + 3, 62]]; });
    /* drawing (u, y): u runs along the rail, wood across it */
    const f = [Math.cos(r.a), Math.sin(r.a)]; put("rail" + "BF"[i], O, wn, [r.x0 + f[0] * t / 2 , 0, r.z0 - f[1] * t / 2], [0, -PI / 2 + r.a, 0], {seq:3 + i / 10, stage:"rail", mat:"wood2", sharp:true}); });

  /* ---------- 2. the scene at the back, the low wall in front ---------- */
  { const O = uni(box(-W2, W2, t, 109), TOP[Y.top](W2 + t), ...pB.map(z => box(z - 6, z + 6, 0, t + 1)), box(-W2 - t, W2 + t, 40, 56)), A = getArt(Y.art), hs = [];
    const k = A ? Math.min(46 / Math.max(...A.o.map(p => p[1])), 60 / (Math.max(...A.o.map(p => p[0])) - Math.min(...A.o.map(p => p[0])))) : 1, mx = A ? (Math.max(...A.o.map(p => p[0])) + Math.min(...A.o.map(p => p[0]))) / 2 : 0, f = p => [(p[0] - mx) * k, 117 + p[1] * k], g = r => r.map(f);
    const inn = (Q, x, y) => { let c = false; for(let i = 0, j = Q.length - 1; i < Q.length; j = i++){ const a = Q[i], b = Q[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, far = (Q, x, y) => Math.min(...Q.map((a, i) => { const b = Q[(i + 1) % Q.length], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + q * dx - x, a[1] + q * dy - y); }));
    let Q = null, H = []; if(A){ Q = g(A.o); H = (A.h || []).map(g); const c = []; for(let x = -30; x <= 30; x += 1.5) for(let y = 119; y < 166; y += 1.5) if(inn(Q, x, y) && inn(O, x, y) && far(Q, x, y) > 3 && far(O, x, y) > 4 && H.every(h => !inn(h, x, y) && far(h, x, y) > 3)) c.push([x, y]); let b = null; c.forEach((p, i) => { for(let j = i + 1; j < c.length; j += 2){ const d = Math.hypot(p[0] - c[j][0], p[1] - c[j][1]); if(!b || d > b[0]) b = [d, p, c[j]]; } }); if(b && b[0] > 8) hs.push(b[1], b[2]); else { bad.push("art"); } }
    const pins = hs.map(p => circle(p[0], p[1], TH, 14)), wn = range(Math.max(3, Math.round(W2 / 14)), i => { const m = Math.max(3, Math.round(W2 / 14)), w = (2 * W2 - 16) / m, a = -W2 + 8 + i * w; return [[a + 3, 14], [a + w - 3, 14], [a + w - 3, 28], ...range(7, j => pt([a + w / 2, 28], (w - 6) / 2, PI * (j + 1) / 8)), [a + 3, 28]]; });
    face("scene", G.XB, O, [...pins, ...wn.filter(w => Math.max(...w.map(p => p[1])) < 60)], {seq:4, stage:"scene", round:2, marks:[lineM([[-W2 + 4, 62], [W2 - 4, 62]]), lineM([[-W2 + 4, 65], [W2 - 4, 65]], .5), lineM([[-W2 + 4, 112], [W2 - 4, 112]]), ...range(7, i => dot([(i - 3) * (W2 - 8) / 3.4, 108.5], .9))]});
    if(A && hs.length) face("picture", G.XB + t, Q, [...H, ...pins.map(h => h.slice())], {seq:4.5, stage:"picture", round:1, mat:"wood2", sticks:hs.map(p => ({x:p[0], y:p[1], z0:-t, z1:t})), marks:(A.m || []).map(m => m.rings ? Object.assign({}, m, {rings:m.rings.map(g)}) : m)}); }
  { const m = Math.max(3, Math.round(W2 / 13)), w = (2 * W2 - 12) / m, O = uni(box(-W2, W2, t, 44), ...range(m, i => disc([-W2 + 6 + (i + .5) * w, 44], w / 2 - 1.5)), ...pB.map(z => box(z - 6, z + 6, 0, t + 1)), box(-W2 - t, W2 + t, 24, 36));
    face("front", G.XF, O, range(m, i => WIN[Y.win]([-W2 + 6 + (i + .5) * w, 27]).map(p => [(p[0] + W2 - 6 - (i + .5) * w) * Math.min(1, (w - 5) / 20) - W2 + 6 + (i + .5) * w, p[1]])), {seq:5, stage:"front", round:2, marks:[lineM([[-W2 + 4, 9], [W2 - 4, 9]]), ...range(m, i => ring([-W2 + 6 + (i + .5) * w, 45], Math.min(4, w / 2 - 4)))]}); }

  /* ---------- 3. the barrel ---------- */
  const un = {move:mv, unit:"barrel"}, kB = (c, w) => [at(c, box(-(w || 7) / 2 + FP, (w || 7) / 2 - FP, -t + FP, t - FP))], wheels = !!Y.wheels, OUT = G.OUT, E = W2 + OUT + (wheels ? 4 * t + 1.6 : 3 * t + 1.6), E2 = wheels ? E : W2 + 4 * t + .6;
  /* its own rounding (part.hard keeps kd-soft.js off): the two ends R 1, the edge of a step only .2, so that the step stays a flat stop of .4 mm and more */
  const ease = (Q, z1, z0) => Q.flatMap((p, i) => { const a = Q[(i + Q.length - 1) % Q.length], b = Q[(i + 1) % Q.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], end = Math.min(Math.abs(p[1] + z1), Math.abs(p[1] + z0)) < .01, r = end ? 1 : .2;
    return v[0] * u[1] - v[1] * u[0] < 0 ? [p] : range(end ? 7 : 3, k => { const g = k / (end ? 6 : 2) * PI / 2, x = r * (1 - Math.sin(g)), y = r * (1 - Math.cos(g)); return [p[0] + u[0] * x + v[0] * y, p[1] + u[1] * x + v[1] * y]; }); });
  /* a strip with steps: [[z from, z to, width]…] from the left end to the right one, drawn as (x, −z) round x = c */
  const steps = (c, W) => { const e = W.flatMap(([a, b, w]) => [[w / 2, a], [w / 2, b]]), q = e.concat(e.map(([x, z]) => [-x, z]).reverse()).map(([x, z]) => [c + x, -z]).reverse(); return ease(q.filter((p, i) => { const m = q[(i + 1) % q.length]; return Math.hypot(p[0] - m[0], p[1] - m[1]) > 1e-6; }), Math.max(...W.map(w => w[1])), Math.min(...W.map(w => w[0]))); };
  /* the lanes left of the middle come from the left end, the others from the right one; wl(i, w) = width of the shaft at the lane i when the outermost lane has the width w */
  const nl = lanes.length, hm = nl >> 1, isL = i => i < hm, deep = i => isL(i) ? i : nl - 1 - i, wl = (i, w) => w + G.ST * deep(i), wm = w => w + G.ST * Math.max(hm, nl - hm), out = i => isL(i) ? hm - 1 - i : i - hm;
  /* from the first step of the lanes (z = a on the left, b on the right) through all of them */
  const inner = (a, b, w) => [...lanes.map((_, i) => i).filter(isL).map(i => [i ? ZL[i - 1] + t : a, ZL[i] + t, wl(i, w)]), [ZL[hm - 1] + t, ZL[hm], wm(w)], ...lanes.map((_, i) => i).filter(i => !isL(i)).map(i => [ZL[i], i < nl - 1 ? ZL[i + 1] : b, wl(i, w)])];
  const w0 = 7, w1 = w0 + G.ST, wD = w1 + G.ST, zO = W2 + t + OUT, zS = W2 - .4 - t, barrel = steps(0, [[-E, -zO, w0], [-zO, -zS, w1], ...inner(-zS, zS, wD), [zS, zO, w1], [zO, E2, w0]]);
  [0, 1].forEach(j => put("shaft" + "AB"[j], barrel.map(p => p.slice()), [], [0, B[1] - t + j * t, 0], HP, Object.assign({seq:10 + j / 10, stage:"shaft", sharp:true, hard:true, mat:"wood2"}, un)));
  const spokeW = c => range(4, i => { const a = i * PI / 2 + PI / 4, r0 = 13, r1 = 31, h0 = PI / 4 - 4 / r0, h1 = PI / 4 - 4 / r1; return [...range(9, k => pt(c, r1, a - h1 + 2 * h1 * k / 8)), ...range(4, k => pt(c, r0, a + h0 - 2 * h0 * k / 3))]; });
  const hitsOf = i => S.notes.filter(q => q[1] === tones[i]).map(q => q[0]), DK = [{nm:"C", O:waves(n)}, ...tones.map((v, i) => ({nm:String(i + 1), O:teeth(n, hitsOf(i))})), ...dr.map((h, i) => ({nm:"AB"[i], O:teeth(n, h)}))];
  side("stopL", -W2 + .4, disc(B, 11.5), kB(B, w1), Object.assign({seq:13, stage:"stop", mat:"wood2"}, un));
  DK.forEach((k, i) => side("disc" + k.nm, ZL[i], at(B, k.O), [...kB(B, wl(i, wD)), ...spokeW(B)], Object.assign({seq:(isL(i) ? 12 : 11) + out(i) / 100, stage:"disc" + (isL(i) ? "L" : "R"), sharp:true, mat:i % 2 ? "wood" : "wood2", marks:[ring(B, 33.2, .5), txt(i ? i <= nb ? i : k.nm : "K", pt(B, 9.4, PI / 2), 4.6), dot(pt(B, 35.6, PI / 2), 1)]}, un)));
  side("stopR", W2 - .4 - t, disc(B, 11.5), kB(B, w1), Object.assign({seq:13.1, stage:"stop", mat:"wood2"}, un));

  /* ---------- 4. the sides ---------- */
  const A = [-44, 28], A2 = [112, 28], top = 107, H1 = 7.5 + M.FIT_TURN, Rw = 36;
  let sO = uni(box(-72, 40, -1, top), box(30, 129, -1, 66), [[40, 66], [40, top - 6], ...range(9, i => { const u = i / 8; return [40 + 26 * u, 66 + (top - 72) * (1 - Math.sin(u * PI / 2))]; }), [66, 66]], ...[...FX.map(x => box(x - 14, x + 14, -6, 0))], ...(id === "castle" ? range(5, i => box(68 + i * 13, 75 + i * 13, 60, 73)) : id === "ship" || id === "forest" || id === "winter" ? range(4, i => disc([74 + i * 15, 64], 8)) : [[[66, 60], [129, 60], [129, 74], [122, 76], [80, 68]]]));
  const nx = 2.4, notch = [box(P[0] - 2.4 + FP, P[0] + 2.4 - FP, P[1] - t / 2, 130), box(G.XG - t + FP, G.XG - FP, 95.6, 130), box(G.XT - 3 - nx, G.XT - 3, 94.6, 130), box(G.XT + 3, G.XT + 3 + nx, 94.6, 130)]; sO = cut(sO, ...notch);
  const big4 = range(4, i => { const a = i * PI / 2 + PI / 4, r0 = 18, r1 = 34.5, h0 = PI / 4 - 4.5 / r0, h1 = PI / 4 - 4.5 / r1; return [...range(11, k => pt(B, r1, a - h1 + 2 * h1 * k / 10)), ...range(5, k => pt(B, r0, a + h0 - 2 * h0 * k / 4))]; });
  [1, -1].forEach(s => { const u = s > 0 ? "R" : "L", H = [disc(B, H1), ...FX.map(x => box(x - 8 + FP, x + 8 - FP, FP, t - FP)), box(G.XB - t + FP, G.XB - FP, 40 + FP, 56 - FP), box(G.XF - t + FP, G.XF - FP, 24 + FP, 36 - FP), box(G.XC - t + FP, G.XC - FP, 12 + FP, 24 - FP), ...big4, ...(wheels ? [A, A2].map(c => disc(c, 6.5 + M.FIT_TURN)) : []), ...(wheels ? [54, 76] : [54, 80, 106]).map(x => WIN[Y.win]([x, 40]))];
    const mk = [ring(B, 14.6), ring(B, 38.6), ring(B, 40.4, .5), ...range(12, i => dot(pt(B, 16.3, i * PI / 6 + PI / 12), .6)), ...(wheels ? [A, A2].map(c => ring(c, 8.2, .5)) : []), lineM([[-68, 9], [-58, 9], [-58, 9]], .7), lineM([[-68, 70], [-68, 102], [-60, 102]]),
      /* which way to turn: an arrow over the barrel (its top runs to the bars) */ lineM(range(9, i => pt(B, 45, (118 - i * 7) * PI / 180)), 1.1), lineM([pt(B, 42.6, 68 * PI / 180), pt(B, 45, 62 * PI / 180), pt(B, 47.8, 67 * PI / 180)], 1.1)];
    const fl = s > 0 ? h => h : h => h.map(p => [-p[0], p[1]]).reverse(), m2 = s > 0 ? mk : mk.map(k => k.pts ? Object.assign({}, k, {pts:k.pts.map(p => [-p[0], p[1]])}) : Object.assign({}, k, {x:-k.x}));
    put("side" + u, fl(sO), H.map(fl), [0, 0, s * W2], s > 0 ? null : [0, PI, 0], {seq:20 + (s > 0 ? .1 : 0), stage:"side" + u, round:2, marks:m2});
    const z = k => s > 0 ? W2 + k * t + (k ? OUT : 0) : -W2 - (k + 1) * t - (k ? OUT : 0), bm = {move:mv};
    side("hub" + u, z(0), disc(B, 7.5), kB(B, w1), Object.assign({seq:21, stage:"hub", mat:"wood2"}, bm)); side("wash" + u, z(1), disc(B, 12), kB(B), Object.assign({seq:22, stage:"hub", marks:[ring(B, 9.6)]}, bm)); });

  /* ---------- 5. what turns it ---------- */
  if(!wheels){ const zk = W2 + 2 * t + OUT, K = [0, B[1] - 31], sl = [box(-6 + FP, 6 - FP, K[1] - t / 2 + FP, K[1] + t / 2 - FP)];
    side("crank", zk, uni(disc(B, 12), disc(K, 9.5), box(-6, 6, K[1], B[1])), [...kB(B), ...sl], {seq:25, stage:"crank", move:mv, marks:[ring(B, 9.4), ring([0, B[1] - 16], 2.6)]});
    put("grip", uni(box(-6, 6, zk, zk + t + 1), box(-7.5, 7.5, zk + t, zk + t + 24)).map(p => [p[0], -p[1]]).reverse(), [], [0, K[1] - t / 2, 0], HP, {seq:26, stage:"grip", move:mv, mat:"wood2", round:3}); }
  else { const mo = 2.5, z1 = 28, z2 = 12, d = mo * (z1 + z2) / 2, dx = -Math.sqrt(d * d - (A[1] - B[1]) ** 2); A[0] = dx; }
  if(wheels){ const KG = root.KGear, z1 = 28, z2 = 12, psi = Math.atan2(A[1] - B[1], A[0] - B[0]), k1 = (c, w) => [at(c, box(-(w || 6) / 2 + FP, (w || 6) / 2 - FP, -t / 2 + FP, t / 2 - FP))], zg = -W2 - 3 * t - OUT, w1 = {move:"wheels"}, w2 = {move:"front"}, EA = W2 + 6 * t + OUT + 1.6, zI = W2 - OUT, ps = c => range(4, i => pt(c, Rw * .86, PI / 8 + i * PI / 2));
    side("gearB", zg, KG.gear(2.5, z1, {x:B[0], y:B[1], rot:psi}), [...kB(B), ...range(6, i => disc(pt(B, 20.5, i * PI / 3 + psi), 6.6))], {seq:25, stage:"gearB", move:mv, sharp:true, marks:[ring(B, 11)]});
    side("knob", W2 + 2 * t + OUT, starP(B, 17, .86, 9), kB(B), {seq:25.5, stage:"knob", move:mv, marks:[ring(B, 11.5)]});
    const sp = c => range(8, i => { const m = i * PI / 4, r0 = Rw * .36, r1 = Rw * .77, h0 = PI / 8 - 2.3 / r0, h1 = PI / 8 - 2.3 / r1; return [...range(5, k => pt(c, r1, m - h1 + 2 * h1 * k / 4)), ...range(3, k => pt(c, r0, m + h0 - 2 * h0 * k / 2))]; });
    [[A, w1, "B"], [A2, w2, "F"]].forEach(([c, w, q], j) => { put("axle" + q, steps(c[0], [[-EA, -zO, 6], [-zO, -zI, 7.2], [-zI, zI, 8.4], [zI, zO, 7.2], [zO, EA, 6]]), [], [0, c[1] - t / 2, 0], HP, Object.assign({seq:30 + j, stage:"axle", sharp:true, hard:true, mat:"wood2"}, w));
      [1, -1].forEach(s => { const u = q + (s > 0 ? "R" : "L"), z = k => s > 0 ? W2 + k * t + (k ? OUT : 0) : -W2 - (k + 1) * t - (k ? OUT : 0);
        side("bush" + u, z(0), disc(c, 6.5), k1(c, 7.2), Object.assign({seq:30.2 + j, stage:"bush", mat:"wood2"}, w)); side("ringA" + u, z(1), disc(c, 9.5), k1(c), Object.assign({seq:30.3 + j, stage:"bush"}, w));
        if(q === "B" && s < 0) side("pinion", z(2), KG.gear(2.5, z2, {x:c[0], y:c[1], rot:psi + PI + PI / z2}), k1(c), Object.assign({seq:30.4 + j, stage:"pinion", sharp:true, mat:"wood"}, w)); else side("ringC" + u, z(2), disc(c, 9.5), k1(c), Object.assign({seq:30.4 + j, stage:"bush", mat:"wood2"}, w));
        [3, 4].forEach(k => side("wheel" + u + (k - 2), z(k), disc(c, Rw, 120), [...k1(c), ...sp(c), ...ps(c).map(p => circle(p[0], p[1], TH, 14))], Object.assign({seq:30.5 + j + k / 100, stage:"wheel", sharp:true, mat:k === 4 ? "wood" : "wood2", marks:[ring(c, Rw - 2), ring(c, 11, .5), ...range(16, i => dot(pt(c, Rw * .86, i * PI / 8 + (i % 4 === 1 ? PI / 16 : 0)), .8)).filter((_, i) => i % 4 !== 1)]}, w, k === 4 ? {sticks:ps(c).map(p => ({x:p[0], y:p[1], z0:s > 0 ? -t : 0, z1:s > 0 ? t : 2 * t}))} : {})));
        side("nut" + u, z(5), disc(c, 9), k1(c), Object.assign({seq:30.7 + j, stage:"nut", marks:[ring(c, 6.8)]}, w)); }); });
    /* the holes of the axle were cut before its place was known: put them right */
    ["sideL", "sideR"].forEach(nm => { const p = parts.find(q => q.name === nm), s = nm === "sideR" ? 1 : -1; p.holes = p.holes.map(h => { const x = h.reduce((a, q) => a + q[0], 0) / h.length * s, y = h.reduce((a, q) => a + q[1], 0) / h.length; return Math.abs(x + 44) < 1 && Math.abs(y - 28) < 1 && h.length < 60 ? h.map(q => [q[0] + s * (A[0] + 44), q[1]]) : h; }); p.marks.forEach(k => { if(k.k === "circle" && Math.abs(k.x * s + 44) < .1) k.x = A[0] * s; }); });
    moves.wheels = {axis:"z", origin:[A[0], A[1], 0], spin:-SP * z1 / z2}; moves.front = {axis:"z", origin:[A2[0], A2[1], 0], spin:-SP * z1 / z2}; }

  /* ---------- 6. the drum ---------- */
  const ya = YS - 2 * t, dU = {unit:"drum"}, DD = p => at(dc, p);
  xd.forEach((a, i) => { const c = pt([X, 0], 25, a), h = [7, ya]; put("slat" + (i + 1), uni(box(-7, 7, t, ya), box(-3.8, 3.8, 0, ya + t)), [i % 2 ? [[0, 26], [4, 46], [0, 66], [-4, 46]] : disc([0, 46], 3.6)], [c[0] - t / 2 * Math.cos(a), 0, zd - 25 * Math.sin(a) + t / 2 * Math.sin(a)], [0, a + PI / 2, 0], {seq:40 + i / 100, stage:"slat", mat:i % 2 ? "wood" : "wood2", sharp:true}); });
  const pin = [0, 3, 5, 8].map(i => pt(dc, 27.4, i * PI / 5)), pinH = () => pin.map(p => circle(p[0], p[1], TH, 14));
  lie("hoop", ya, disc(dc, 30), [DD(disc([0, 0], 19)), ...slats.map(DD), ...pinH()], {seq:41, stage:"hoop", mat:"wood2", sharp:true});
  lie("skin", YS - t, disc(dc, 30), pinH(), {seq:42, stage:"skin", mat:"wood", marks:[ring(dc, 21), ring(dc, 4, .5)]});
  lie("rim", YS, disc(dc, 30), [DD(disc([0, 0], 24.8)), ...pinH()], {seq:43, stage:"rim", mat:"wood2", sharp:true, sticks:pin.map(p => ({x:p[0], y:p[1], z0:-2 * t, z1:t}))});

  /* ---------- 7. the bars; with the last one the rubber band is put on ---------- */
  tones.forEach((v, i) => { const l = len(v), c = [X, -zb[i]], pg = rails.map(r => [r.at0(zb[i]), -zb[i]]), p = lie("bar" + (i + 1), YS - t, STM.geo.rrect(c[0] - l / 2, c[1] - 6, l, 12, 3), pg.map(q => box(q[0] - t / 2 - .55, q[0] + t / 2 + .55, q[1] - 2.6, q[1] + 2.6)), {seq:50 + i / 100, stage:"bar", sharp:true, mat:i % 2 ? "wood2" : "wood", marks:[txt(i + 1, [X + l / 2 - 5, c[1]], 5.4)]});
    if(i === nb - 1){ const yb = 95.6, w = q => [q[0], -q[2], q[1] - (YS - t)], e = W2 + t + .8; p.cords = [[[G.XT - 4.2, yb, -e], [G.XT - 4.2, yb, e], [G.XT + 4.2, yb, e], [G.XT + 4.2, yb, -e], [G.XT - 4.2, yb, -e]].map(w)]; } });

  /* ---------- 8. the arms on their hubs, in the guide ---------- */
  const ua = {unit:"arms"}, kP = w => [at(P, box(-w / 2 + FP, w / 2 - FP, -t / 2 + FP, t / 2 - FP))], zP = W2 - OUT;
  put("pivot", steps(P[0], [[-W2 - t, -zP, 4.8], ...inner(-zP, zP, 6), [zP, W2 + t, 4.8]]), [], [0, P[1] - t / 2, 0], HP, Object.assign({seq:60, stage:"pivot", sharp:true, hard:true, mat:"wood2"}, ua));
  const tipC = [0, G.YB + G.R0 + G.GAP + G.TIP], finger = uni([[-6, 98], [6, 98], [tipC[0] + G.TIP, tipC[1]], [tipC[0] - G.TIP, tipC[1]]], disc(tipC, G.TIP, 24)), HC = [X, YS + 1.5 + G.RH];
  lanes.forEach((z, i) => { const w = {move:"h" + i}, nm = DK[i].nm; let O, H = [disc(P, G.BR + M.FIT_TURN)], mk = [ring(P, 9.5, .5)], sq = (isL(i) ? 61.5 : 61) + out(i) / 100, sg = "arm" + (isL(i) ? "L" : "R");
    if(i){ O = uni(disc(P, 11), [[P[0], 97], [X, 97.4], [X, 103], [P[0], 105.5]], finger, disc(HC, G.RH)); H.push(...[-4.6, 4.6].map(d => circle(HC[0] + d, HC[1], TH, 14))); mk.push(ring([20, 101], 1.6), ring([48, 100.4], 1.4)); }
    else { const F = getArt(Y.pal), k = F ? Math.min(44 / Math.max(...F.o.map(p => p[1])), 46 / (Math.max(...F.o.map(p => p[0])) - Math.min(...F.o.map(p => p[0])))) : 1, mx = F ? (Math.max(...F.o.map(p => p[0])) + Math.min(...F.o.map(p => p[0]))) / 2 : 0, my = F ? Math.min(...F.o.map(p => p[1])) : 0, f = p => [-6 + (p[0] - mx) * k, 104 + (p[1] - my) * k]; O = uni(disc(P, 11), [[P[0], 97], [16, 97], [18, 99], [18, 103], [16, 105.5], [P[0], 105.5]], finger, ...(F ? [F.o.map(f), box(-18, 8, 100, 108)] : []));
      if(F){ H.push(...(F.h || []).map(h => h.map(f))); mk.push(...(F.m || []).map(m => m.rings ? Object.assign({}, m, {rings:m.rings.map(r => r.map(f))}) : m)); } }
    side("arm" + nm, ZL[i], O, H, Object.assign({seq:sq, stage:sg, sharp:true, mat:"wood", marks:mk}, ua, w));
    side("boss" + nm, ZL[i], disc(P, G.BR), kP(wl(i, 6)), Object.assign({seq:sq + .005, stage:sg, mat:"wood2"}, ua));
    if(i) [-1, 1].forEach(s => side("head" + nm + (s > 0 ? "R" : "L"), ZL[i] + s * t, disc(HC, G.RH), [-4.6, 4.6].map(d => circle(HC[0] + d, HC[1], TH, 14)), Object.assign({seq:62 + i / 100, stage:"head", mat:"wood2"}, ua, w, s > 0 ? {sticks:[-4.6, 4.6].map(d => ({x:HC[0] + d, y:HC[1], z0:-2 * t, z1:t}))} : {}))); });
  across("guide", G.XG, (() => { let O = box(-W2 - t, W2 + t, 95.6, 109); O = uni(O, box(-W2 + 2, W2 - 2, 89, 97)); lanes.forEach(z => { const [a, b] = slotZ(z, .3); O = cut(O, box(a, b, 95.8, 130)); }); return O; })(), [], Object.assign({seq:63, stage:"guide", mat:"wood2", sharp:true}, ua));

  /* ---------- 9. motion: tables over one turn; the view and KDFit turn «forward» by a falling angle ---------- */
  const N = 32 * 60; moves[mv] = {axis:"z", origin:[B[0], B[1], 0], spin:SP};
  DK.forEach((k, i) => { const r = rider(k.O), q = range(N, j => r(2 * PI * (N - j) / N)), a = range(N + 1, j => Math.max(q[j % N], q[(j + 1) % N], q[(j + N - 1) % N]));   /* never lower than next door: at the steep end the finger leaves the tooth first */ 
    moves["h" + i] = {axis:"z", origin:[P[0], P[1], 0], spin:SP, tab:{a, x:a.map(() => 0), y:a.map(() => 0)}}; });
  const hi = Math.max(...parts.find(p => p.name === "scene").outer.map(p => p[1]));
  return {parts, moves, extras:[], light:null, auto:mv, order:true, run:["discR", "discL", "armR", "armL", "head", "slat"], solo:true, rests:"barrel", cam:{k:1.1, up:.55}, names:root.KDBeat.NAMES, say:root.KDBeat.SAY, size:{w:G.XF - G.XB + 12 + (wheels ? 18 : 0), d:2 * E + (wheels ? 14 : 24), h:hi + 6}, beat:{n, song:S, tones, drums:dr, len:tones.map(len), hits:DK.map((k, i) => i === 0 ? [] : i <= nb ? hitsOf(i - 1) : dr[i - nb - 1]), bad, id}};
}
root.STK = Object.assign(root.STK || {}, {beat}); root.KDBeat = Object.assign(root.KDBeat || {}, {TYPES, SONGS, BEATS, G, song, drums, WIN, TOP, getArt, NAMES:undefined, SAY:undefined});
STM.KINDS.beat = {type:Object.keys(TYPES), mel:[...Object.keys(SONGS), "own"], beat:Object.keys(BEATS), L:[80, 92, 88, 2], text:""};
STM.SIZEFIX = Object.assign(STM.SIZEFIX || {}, {beat:[80, 92]}); STM.SIZEMIN = Object.assign(STM.SIZEMIN || {}, {beat:80}); STM.TEXTLEN = Object.assign(STM.TEXTLEN || {}, {beat:[0, 16]});
})(typeof window !== "undefined" ? window : globalThis);
