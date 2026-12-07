/* Karlo_design — Workshop studio: the layered plywood models (plain JS, no 3D here).
   Every part is a flat outline in millimetres — exactly what goes to the laser — plus where it sits in the assembled piece.
   studio3d.js extrudes the outlines for the 3D view; studio.js lays them out on sheets for the cut file.
   window.STM.build(kind, params) → {parts, extras, light, size}. */
(() => {
"use strict";
const PI = Math.PI;
const rnd = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const arc = (cx, cy, r, a0, a1, n) => { const p = []; n = n || Math.max(6, Math.ceil(Math.abs(a1 - a0) * r / 4)); for(let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
const circle = (cx, cy, r, n) => arc(cx, cy, r, 0, PI * 2, n || Math.max(16, Math.ceil(r * 1.2))).slice(0, -1);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rrect = (x, y, w, h, r) => [...arc(x + w - r, y + r, r, -PI / 2, 0, 6), ...arc(x + w - r, y + h - r, r, 0, PI / 2, 6), ...arc(x + r, y + h - r, r, PI / 2, PI, 6), ...arc(x + r, y + r, r, PI, PI * 1.5, 6)];
const scale = (pts, sx, sy, ox, oy) => pts.map(([x, y]) => [ox + x * sx, oy + y * sy]);
const smooth = (pts, k) => {   /* Chaikin corner cutting: softer, more «hand-made» outlines */
  let p = pts;
  for(let n = 0; n < (k || 2); n++){ const q = []; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } p = q; }
  return p;
};
const T = {birch:3, walnut:3};

/* ======================= NIGHT LIGHT: a layered scene in a frame ======================= */
function lamp(o){
  const t = 3, W = o.W, H = Math.round(W * 1.18), n = o.layers, m = 9, ac = H - W / 2, ri = W / 2 - m;
  const parts = [];
  const outer = [[-W / 2, 0], [W / 2, 0], ...arc(0, ac, W / 2, 0, PI, 28)];
  /* the silhouette of layer k: front layers are low and near, back ones higher and far */
  const sil = (k, x) => {
    const d = n > 2 ? k / (n - 2) : 0, base = H * (.1 + .3 * d) + m, r = rnd(17 + k * 31 + o.scene.length * 7);
    const u = (x + W / 2) / W;
    if(o.scene === "forest"){
      const cnt = 4 + k * 2, ph = r() * .6, w = 1 / cnt, i = Math.floor((u + ph) / w), f = ((u + ph) / w) - i, hh = H * (.1 + .1 * ((i * 37 + k) % 5) / 5);
      return base + (1 - Math.abs(f - .5) * 2) * hh;
    }
    if(o.scene === "sea"){
      return base * .8 + 5 * Math.sin(u * PI * (3 + k) + k) + 3 * Math.sin(u * PI * 7 + k * 2);
    }
    if(o.scene === "city"){
      const cnt = 5 + k * 2, i = Math.floor(u * cnt), hh = H * (.05 + .18 * (((i * 7919 + k * 104729) % 97) / 97));
      return base + hh;
    }
    /* mountains */
    const a = .6 + r() * .4, f1 = 1.4 + k * .5;
    return base + H * .12 * Math.abs(Math.sin(u * PI * f1 + k)) * a + H * .05 * Math.abs(Math.sin(u * PI * f1 * 2.3 + k * 1.7));
  };
  const frames = n - 1;
  for(let k = 0; k < frames; k++){
    const N = 48, xs = [];
    for(let i = 0; i <= N; i++) xs.push(-W / 2 + m + (W - 2 * m) * i / N);
    const bottom = xs.map(x => [x, Math.min(ac - 4, Math.max(m + 2, sil(k, x)))]);
    /* window path: bottom left→right, then up the right side and along the arch back to the left */
    const right = [[W / 2 - m, bottom[bottom.length - 1][1]], [W / 2 - m, ac]], left = [[-W / 2 + m, ac], [-W / 2 + m, bottom[0][1]]];
    const hole = [...bottom, ...right, ...arc(0, ac, ri, 0, PI, 26), ...left];
    const holes = [hole];
    if(o.scene === "sea" && k === frames - 1) holes.length = 1;
    parts.push({name:"L" + (k + 1), outer, holes, t, pos:[0, 0, -k * t], mat:"wood"});
  }
  /* the back panel glows; a moon or stars are cut into it */
  const back = {name:"B", outer, holes:[], t, pos:[0, 0, -frames * t], mat:"glow"};
  const r = rnd(99);
  if(o.scene === "sea" || o.scene === "mountains") back.holes.push(circle(W * .2, ac + ri * .25, W * .09, 28));
  for(let i = 0; i < 9; i++){ const x = (r() - .5) * (W - 4 * m), y = ac - ri * .1 + r() * ri * .55; if(Math.hypot(x - W * .2, y - ac - ri * .25) > W * .13 && Math.hypot(x, y - ac) < ri - 10) back.holes.push(circle(x, y, 1.6 + r() * 1.4, 10)); }
  parts.push(back);
  /* stand: front plate with the name, back plate, top plate with a slot */
  const SW = W + 16, SH = 30, D = n * t + 26;
  parts.push({name:"S1", outer:rrect(-SW / 2, 0, SW, SH, 4), holes:[], t, pos:[0, -SH, 13], mat:"wood", engrave:o.text ? {text:o.text, x:0, y:SH / 2, size:Math.min(16, SW * 1.25 / Math.max(4, o.text.length))} : null});
  parts.push({name:"S2", outer:rrect(-SW / 2, 0, SW, SH, 4), holes:[circle(SW / 2 - 14, 10, 3.5, 14)], t, pos:[0, -SH, -(n * t) - 13 + t], mat:"wood"});
  parts.push({name:"S3", outer:rect(-SW / 2, -D / 2, SW, D), holes:[rect(-W / 2 - .3, -(n * t) / 2 - .3, W + .6, n * t + .6)], t, pos:[0, 0, -(n * t) / 2 + t], rot:[PI / 2, 0, 0], mat:"wood", flat:true});
  const glow = {warm:0xffb35c, moon:0xbcd6ff, rose:0xff9ab8, mint:0x9fffd6}[o.light] || 0xffb35c;
  return {parts, extras:[], light:{color:glow, pos:[0, ac * .7, -(frames - .5) * t]}, size:{w:SW, h:H + SH, d:D}, cam:{y:H * .48, dist:H * 2.4}};
}

/* ======================= CAR: side profiles glued side by side ======================= */
const CARS = {
  /* x 0..1 (front → back), y 0..1 (bottom → roof) along the top; wheels: [x, r factor] */
  sedan:{h:.36, top:[[0, .22], [0, .42], [.05, .5], [.24, .55], [.34, .9], [.66, .92], [.78, .56], [.97, .5], [1, .4], [1, .22]], win:[[.36, .58], [.48, .58], [.48, .84], [.38, .84]], win2:[[.52, .58], [.73, .58], [.65, .84], [.52, .86]], wh:[.2, .8]},
  jeep:{h:.46, top:[[0, .2], [0, .52], [.04, .56], [.28, .58], [.32, .95], [.96, .96], [1, .9], [1, .2]], win:[[.35, .62], [.55, .62], [.55, .88], [.36, .88]], win2:[[.6, .62], [.92, .62], [.92, .88], [.6, .88]], wh:[.2, .78]},
  bus:{h:.42, top:[[0, .18], [0, .8], [.04, .95], [.96, .96], [1, .9], [1, .18]], win:[[.06, .58], [.22, .58], [.22, .86], [.06, .86]], win2:[[.27, .58], [.95, .58], [.95, .86], [.27, .86]], wh:[.18, .8], panes:3},
  race:{h:.26, top:[[0, .25], [0, .38], [.12, .45], [.4, .55], [.5, .95], [.62, .95], [.68, .62], [.92, .7], [1, .95], [1, .25]], win:[[.47, .62], [.58, .62], [.58, .86], [.5, .86]], win2:null, wh:[.2, .8]}
};
function car(o){
  const t = 3, L = o.L, P = CARS[o.type] || CARS.sedan, H = L * P.h, n = o.layers, wr = H * ({S:.26, M:.32, L:.4}[o.wheels] || .32);
  const by = wr * .55;                      /* body bottom above the axle line */
  const top = P.top.map(([x, y]) => [x * L, by + y * H]);
  const ra = wr + 3;                        /* wheel arches */
  const bottom = [];
  const cx = P.wh.map(x => x * L).sort((a, b) => b - a);
  bottom.push([L, by]);
  cx.forEach(c => { arc(c, by, ra, 0, PI, 16).forEach(p => bottom.push(p)); });   /* arches over the wheels */
  /* front-bottom → along the roof line → rear-bottom → back along the floor with the arches */
  const outer = smooth([[0, by], ...top, [L, by], ...bottom.slice(1)], 1);
  const winA = P.win && scale(P.win, L, H, 0, by), winB = P.win2 && scale(P.win2, L, H, 0, by);
  const parts = [];
  for(let k = 0; k < n; k++){
    const outerLayer = k === 0 || k === n - 1;
    const holes = [];
    if(outerLayer){ winA && holes.push(smooth(winA, 1)); if(winB){ if(P.panes){ const [x0, y0] = winB[0], x1 = winB[1][0], y1 = winB[2][1], w = (x1 - x0) / P.panes; for(let i = 0; i < P.panes; i++) holes.push(rrect(x0 + i * w + 1.5, y0, w - 3, y1 - y0, 2)); } else holes.push(smooth(winB, 1)); } }
    cx.forEach(c => holes.push(circle(c, by, 2.6, 12)));   /* axle holes */
    parts.push({name:"C" + (k + 1), outer, holes, t, pos:[-L / 2, 0, (k - (n - 1) / 2) * t - t / 2], mat:"wood",
      engrave:o.text && k === n - 1 ? {text:o.text, x:L * .5, y:by + H * .32, size:Math.min(14, L * .55 / Math.max(4, o.text.length))} : null});
  }
  /* wheels: two discs each side, a hub ring engraved */
  const zW = n * t / 2 + 1.2;
  cx.forEach((c, i) => [-1, 1].forEach(s => {
    for(let j = 0; j < 2; j++) parts.push({name:"W" + (i + 1) + (s < 0 ? "a" : "b") + (j + 1), outer:circle(0, 0, wr, 40), holes:[circle(0, 0, 2.6, 12)], t, pos:[c - L / 2, by, s * (zW + j * t) + (s < 0 ? -t : 0)], mat:"wheel", hub:true});
  }));
  const extras = cx.map(c => ({type:"axle", x:c - L / 2, y:by, len:n * t + 4 * t + 6, r:2.5}));
  return {parts, extras, light:null, size:{w:L, h:by + H, d:n * t + 4 * t + 2}, cam:{y:(by + H) * .45, dist:L * 2.2}};
}

/* ======================= MOTORCYCLE: a wheel-wide core between two side frames ======================= */
const capsule = (x0, y0, x1, y1, r) => { const a = Math.atan2(y1 - y0, x1 - x0); return [...arc(x1, y1, r, a - PI / 2, a + PI / 2, 10), ...arc(x0, y0, r, a + PI / 2, a + PI * 1.5, 10)]; };
const MOTOS = {
  /* body = tank, seat, tail and engine (clear of the wheels); fork: front axle → steering head; arm: rear axle → pivot. Units of L */
  sport:{wh:[[.17, .17], [.83, .17]], fork:[.29, .6], arm:[.58, .33],
    body:[[.3, .34], [.31, .55], [.38, .62], [.48, .63], [.56, .57], [.74, .58], [.86, .64], [.84, .54], [.7, .46], [.6, .42], [.56, .28], [.5, .22], [.38, .22]]},
  chopper:{wh:[[.1, .16], [.86, .16]], fork:[.31, .68], arm:[.62, .3],
    body:[[.36, .3], [.38, .52], [.46, .58], [.56, .55], [.62, .44], [.72, .45], [.76, .6], [.8, .6], [.8, .42], [.7, .34], [.6, .3], [.54, .18], [.4, .18]]},
  cross:{wh:[[.15, .19], [.85, .19]], fork:[.3, .7], arm:[.6, .38],
    body:[[.34, .38], [.36, .6], [.44, .64], [.54, .62], [.58, .66], [.8, .66], [.92, .71], [.88, .6], [.72, .54], [.6, .46], [.56, .32], [.5, .28], [.4, .28]]}
};
function moto(o){
  const t = 3, L = o.L, M = MOTOS[o.type] || MOTOS.sport, s = p => [p[0] * L, p[1] * L];
  const body = smooth(M.body.map(s), 2), parts = [];
  const axles = M.wh.map(([x, r]) => ({x:x * L, y:r * L, r:r * L * .96}));
  const [fx, fy] = s(M.fork), [ax, ay] = s(M.arm), fr = L * .026;
  const fork = capsule(axles[0].x, axles[0].y, fx, fy, fr), arm = capsule(axles[1].x, axles[1].y, ax, ay, fr * 1.1);
  const axleHole = a => circle(a.x, a.y, 2.6, 12);
  const mid = M.body.reduce((a, p) => [a[0] + p[0] / M.body.length, a[1] + p[1] / M.body.length], [0, 0]);
  /* the middle: four layers of the body (as wide as the wheels) */
  for(let k = 0; k < 4; k++) parts.push({name:"K" + (k + 1), outer:body, holes:[], t, pos:[-L / 2, 0, (k - 2) * t], mat:"wood2"});
  /* each side: a body panel, the fork and the swing arm glued on it */
  [1, -1].forEach(sd => {
    const z = sd > 0 ? 2 * t : -3 * t, n = sd > 0 ? "a" : "b";
    parts.push({name:"P" + n, outer:body, holes:[], t, pos:[-L / 2, 0, z], mat:"wood",
      engrave:sd > 0 && o.text ? {text:o.text, x:mid[0] * L, y:mid[1] * L + L * .03, size:Math.min(11, L * .24 / Math.max(3, o.text.length))} : null});
    parts.push({name:"V" + n, outer:fork, holes:[axleHole(axles[0])], t, pos:[-L / 2, 0, z + sd * .02], mat:"wood"});
    parts.push({name:"A" + n, outer:arm, holes:[axleHole(axles[1])], t, pos:[-L / 2, 0, z + sd * .02], mat:"wood"});
  });
  /* wheels between the side frames; the outer discs have spokes cut out */
  axles.forEach((a, i) => {
    for(let k = 0; k < 4; k++){
      const holes = [circle(0, 0, 2.6, 12)];
      if(o.rims === "spokes" && (k === 0 || k === 3)) for(let j = 0; j < 5; j++){ const a0 = j * PI * 2 / 5 + .22, a1 = a0 + PI * 2 / 5 - .44;
        holes.push([...arc(0, 0, a.r * .72, a0, a1, 8), ...arc(0, 0, a.r * .32, a1, a0, 6)]); }
      parts.push({name:"R" + (i + 1) + (k + 1), outer:circle(0, 0, a.r, 44), holes, t, pos:[a.x - L / 2, a.y, (k - 2) * t], mat:"wheel", hub:k === 0 || k === 3});
    }
  });
  /* handlebar across the top of the forks */
  const bw = 6 * t + 24;
  parts.push({name:"H", outer:rrect(-bw / 2, -2.5, bw, 5, 2.5), holes:[], t, pos:[fx - L / 2 - t / 2, fy + fr * .6, 0], rot:[0, PI / 2, 0], mat:"wood2"});
  const extras = axles.map(a => ({type:"axle", x:a.x - L / 2, y:a.y, len:6 * t + 6, r:2.5}));
  const hMax = Math.max(...body.map(p => p[1]), fy + fr + 3);
  return {parts, extras, light:null, size:{w:L, h:hMax, d:Math.max(6 * t, bw)}, cam:{y:hMax * .45, dist:L * 2.1}};
}

window.STM = {
  KINDS:{
    lamp:{scene:["mountains", "forest", "sea", "city"], layers:[3, 7, 5], W:[120, 200, 150, 10], wood:["birch", "walnut"], light:["warm", "moon", "rose", "mint"]},
    car:{type:["sedan", "jeep", "bus", "race"], L:[100, 200, 150, 10], layers:[4, 8, 6], wheels:["S", "M", "L"], wood:["birch", "walnut"], wheel:["walnut", "birch"]},
    moto:{type:["sport", "chopper", "cross"], L:[120, 220, 170, 10], rims:["spokes", "solid"], wood:["birch", "walnut"], wheel:["walnut", "birch"]}
  },
  defaults(kind){ const K = this.KINDS[kind], o = {}; for(const k in K){ const v = K[k]; o[k] = typeof v[0] === "number" ? v[2] : v[0]; } o.text = ""; return o; },
  build(kind, o){ return kind === "lamp" ? lamp(o) : kind === "car" ? car(o) : moto(o); },
  T
};
})();
