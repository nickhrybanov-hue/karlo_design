/* Karlo_design — TANKS (owner, Dec 15: «танк из фанеры 3 мм … по принципу как машинку», ten models; only in the master's lab).
   Built the way the cars are (STM.kitCar): every part is a flat plate of 3 mm birch plywood, tabs in closed slots, press fits, no glue.
   Model mm: X along (0 = rear of the hull), Y up, Z across (+Z = right side).
   Units:
   - HULL        = kitCar: two side walls, plates along the profile (rear, deck, glacis, nose) on tabs, floor on tabs.
   - TRACKS      = per side an inner frame TI (flat on the hull side) and an outer frame TO (a ring: the wheels show through it),
                   the track itself = plates along the frames' outline, their tabs in closed slots of both frames (the same plate-
                   between-two-sides joint as the car body). Static (a moving track is not made of 3 mm plates).
   - WHEELS      = two plies + a hub cap, pressed on a 4 mm strip; the strip is pressed into a rectangular hole of TI (static).
   - BEAMS       = strips across the whole tank through hull sides and both TI (press fit in TI): they hold the tracks on.
   - FENDERS     = plates on the frames' top edges, their tabs in slots of the hull side; storage boxes on toothpicks.
   - TURRET      = a second kitCar (sides, roof, sloped front, mantlet wall, floor); it TURNS: a vertical strip shaft through the
                   turret floor, 3 ring discs, a hub turning in a round hole of the deck and a retainer under the deck
                   (the owner's rotating joint, on Y). Cupola: 3 discs on toothpicks; periscope: a plate with a tab in a roof slot.
   - GUN         = two strips cross-halved along the axis (a «+» section, each slotted over half its length), through «+» holes
                   of the turret front plate and of the inner wall; mantlet (2 layers), collars and the muzzle brake are discs
                   with a «+» cut-out pressed on it.
   Everything is drawn: SVG / DXF / sheets / assembly steps come from the studio (studio.js, kd-plan.js) as for every kit. */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.kitCar) return;
const M = STM.mech, {circle, rect, rrect, star} = STM.geo, PI = Math.PI;
const FP = M.FIT_PRESS, FW = M.FIT_PRESS_W, WOOD = M.WOOD, TH = M.TOOTHPICK_HOLE;
const H = [-PI / 2, 0, 0], V = [0, PI / 2, 0], FLIP = [0, PI, 0];
const RR = (x, y, w, h, r) => rrect(x, y, w, h, Math.max(.3, Math.min(r, w / 2 - .01, h / 2 - .01)));
const mx = pts => pts.map(([x, y]) => [-x, y]);
const mxMarks = ms => (ms || []).map(k => Object.assign({}, k, k.pts ? {pts:mx(k.pts)} : {}, k.rings ? {rings:k.rings.map(mx)} : {}, k.x !== undefined ? {x:-k.x - (k.k === "rect" ? k.w : 0)} : {}));
const flipB = pts => pts.map(([x, b]) => [x, -b]);
const flipMarksB = ms => (ms || []).map(k => Object.assign({}, k, k.pts ? {pts:flipB(k.pts)} : {}, k.y !== undefined ? {y:-k.y - (k.k === "rect" ? k.h : 0)} : {}));
const segGap = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
const polyGap = (P, Q) => Math.min(...[[P, Q], [Q, P]].map(([A, B]) => Math.min(...A.map(p => Math.min(...B.map((a, j) => segGap(p, a, B[(j + 1) % B.length])))))));
const inside = (P, [x, y]) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [xi, yi] = P[i], [xj, yj] = P[j]; if((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const discIn = (P, x, y, r, m) => inside(P, [x, y]) && P.every((a, j) => segGap([x, y], a, P[(j + 1) % P.length]) >= r + (m || 0));
const overlap = (a, b) => { const q = M.meet(a, b); return q && Math.abs(M.area(q)) > .01; };
/* the «+» cut-out of the gun (arms ±g, strips t thick) for a plate across the gun, centred at (u, v) of its own frame */
const crossHole = (u, v, g, t) => M.union(rect(u - t / 2 + FP, v - g + FP, t - 2 * FP, 2 * g - 2 * FP), rect(u - g + FP, v - t / 2 + FP, 2 * g - 2 * FP, t - 2 * FP));
/* a strip's cut-out (w × t, press fit) */
const stripHole = (x, y, w, t) => rect(x - w / 2 + FW, y - t / 2 + FP, w - 2 * FW, t - 2 * FP);
/* a plate with tabs on its two long edges (as studio-kits.js) */
function tabbed(a0, a1, bh, tabs, t){
  const p = [[a0, -bh]]; tabs.forEach(([u, v]) => p.push([u, -bh], [u, -bh - t], [v, -bh - t], [v, -bh]));
  p.push([a1, -bh], [a1, bh]); [...tabs].reverse().forEach(([u, v]) => p.push([v, bh], [v, bh + t], [u, bh + t], [u, bh]));
  p.push([a0, bh]); return p;
}

/* ---- the ten tanks (base units: a hull of 190 at L = 200) ----
   Lh hull length, W hull width, deck height, xg glacis start, yn nose height, TW track width, n road wheels,
   tur:{l, h, w, at (pivot as a part of Lh), gun (barrel out of the turret), twin (two guns, ±z), brake, cup (cupola), skirt} */
const TANKS = {
  medium:   {Lh:190, W:50, deck:52, xg:128, yn:30, TW:22, n:5, tur:{l:62, h:40, w:46, at:.46, gun:112, brake:false, cup:true}, boxes:true},
  heavy:    {Lh:200, W:54, deck:54, xg:132, yn:32, TW:24, n:6, tur:{l:72, h:42, w:50, at:.45, gun:128, brake:true, cup:true}, boxes:true},
  light:    {Lh:172, W:46, deck:50, xg:118, yn:30, TW:20, n:4, tur:{l:52, h:38, w:42, at:.48, gun:80, brake:false, cup:true}},
  classic:  {Lh:186, W:50, deck:52, xg:108, yn:28, TW:22, n:5, tur:{l:60, h:40, w:46, at:.56, gun:100, brake:false, cup:true}, boxes:true},
  modern:   {Lh:200, W:54, deck:52, xg:140, yn:34, TW:24, n:6, skirt:true, tur:{l:76, h:38, w:52, at:.44, gun:136, brake:false, cup:true}, boxes:true},
  destroyer:{Lh:196, W:52, deck:52, xg:126, yn:30, TW:22, n:5, tur:{l:72, h:40, w:48, at:.33, gun:140, brake:true, cup:false}},
  antiair:  {Lh:186, W:54, deck:52, xg:126, yn:30, TW:22, n:5, tur:{l:58, h:40, w:56, at:.47, gun:92, twin:11, brake:false, cup:false}},
  rocket:   {Lh:190, W:54, deck:52, xg:128, yn:30, TW:22, n:5, tur:{l:60, h:40, w:56, at:.42, gun:52, twin:11, rocket:true, cup:false}, boxes:true},
  recon:    {Lh:170, W:46, deck:50, xg:116, yn:30, TW:20, n:4, tur:{l:50, h:38, w:42, at:.5, gun:62, brake:false, cup:true}},
  cartoon:  {Lh:164, W:54, deck:50, xg:110, yn:30, TW:24, n:4, tur:{l:66, h:44, w:50, at:.5, gun:56, brake:true, cup:true}}
};

function tank(o){
  const t = +o.ply || 3, s = (+o.L || 200) / 200, S = v => v * s, E = Math.max(t, WOOD);
  /* the child's own settings on top of the model: gun length, hull width, turret height (%), road wheels, one or two guns,
     muzzle brake, cupola, storage boxes, track skirts («auto» = as the model has it) */
  const base = TANKS[o.type] || TANKS.medium, pc = (v, d) => (isFinite(+v) && +v > 0 ? +v : d) / 100, yes = (v, d) => v === "on" ? true : v === "off" ? false : !!d;
  const sp = Object.assign({}, base, {W:base.W * pc(o.wid, 100), n:/^[4-7]$/.test(o.rw) ? +o.rw : base.n, boxes:yes(o.boxes, base.boxes), skirt:yes(o.skirt, base.skirt)});
  const tp = Object.assign({}, base.tur, {gun:base.tur.gun * pc(o.gun, 100), h:base.tur.h * pc(o.tur, 100), brake:yes(o.brake, base.tur.brake), cup:yes(o.cup, base.tur.cup)});
  if(o.guns === "1") tp.twin = 0;
  if(o.guns === "2" && !tp.twin){ tp.twin = 11; tp.w = Math.max(tp.w, 54); }
  sp.tur = tp;

  /* ---------- HULL (the car body engine) ---------- */
  /* heights never shrink below what the tracks, wheels and the turret pivot need (base units: real mm / s) */
  const Lh = sp.Lh, deck = Math.max(sp.deck, 52 / s), yn = Math.max(sp.yn, deck - 22), prof = [[0, 10], [0, deck - 6], [16, deck], [sp.xg, deck], [Lh, yn], [Lh, 10]];
  const hullSeg = {
    0:{marks:(f, c) => [{k:"rect", x:-c.S(16), y:c.S(18), w:c.S(32), h:c.S(12), r:c.S(1.5)}, ...Array.from({length:6}, (_, i) => ({k:"line", pts:[[-c.S(14) + i * c.S(5.6), c.S(20)], [-c.S(14) + i * c.S(5.6), c.S(28)]], lw:.6})),
      ...[-1, 1].map(sg => ({k:"circle", x:sg * c.S(17), y:c.S(36), r:c.S(3.2)}))]},
    2:{marks:(f, c) => [   /* engine deck: two grilles at the rear, a hatch at the front */
      ...[0, 1].flatMap(k => { const x0 = f.A[0] + c.S(8) + k * c.S(26); return [{k:"rect", x:x0, y:-c.S(14), w:c.S(22), h:c.S(28), r:c.S(1.5)}, ...Array.from({length:5}, (_, i) => ({k:"line", pts:[[x0 + c.S(2), -c.S(11) + i * c.S(5.5)], [x0 + c.S(20), -c.S(11) + i * c.S(5.5)]], lw:.5}))]; }),
      {k:"rect", x:f.B[0] - c.S(22), y:-c.S(9), w:c.S(16), h:c.S(18), r:c.S(2)}]},
    3:{marks:(f, c) => [{k:"rect", x:c.S(6), y:-c.S(16), w:f.len - c.S(12), h:c.S(32), r:c.S(2)}, ...[-1, 1].map(sg => ({k:"rect", x:f.len - c.S(16), y:sg * c.S(10) - c.S(3), w:c.S(8), h:c.S(6), r:c.S(1)}))]},
    4:{marks:(f, c) => [...[-1, 1].flatMap(sg => [{k:"circle", x:sg * c.S(15), y:c.S(20), r:c.S(3.4)}, {k:"circle", x:sg * c.S(15), y:c.S(20), r:c.S(1.4), fill:true}]), {k:"rect", x:-c.S(6), y:c.S(14), w:c.S(12), h:c.S(5), r:c.S(1)}]}
  };
  const hullSp = {W:sp.W, prof, axles:[], seg:hullSeg, yF:14,
    sideMarks:c => [{k:"line", pts:[[c.S(4), c.S(deck - 9)], [c.S(sp.xg), c.S(deck - 9)]], lw:.6}, ...[.2, .5, .8].map(k => ({k:"rect", x:c.S(Lh * k) - c.S(9), y:c.S(deck - 8), w:c.S(18), h:c.S(5), r:c.S(1)}))]};
  const hull = STM.kitCar(Object.assign({}, o, {ply:t}), hullSp);
  const parts = hull.parts, moves = hull.moves;
  const SR = parts.find(p => p.name === "SR"), SL = parts.find(p => p.name === "SL"), Lf = S(Lh), hw = S(sp.W) / 2;
  const sideOut = SR.outer, sideIn = M.erode(sideOut, WOOD) || sideOut;
  const sideFree = q => q.every(p => inside(sideIn, p)) && SR.holes.every(h => polyGap(q, h) >= WOOD - .1) && SR.holes.every(h => !overlap(q, h));
  const addSide = q => { SR.holes.push(q); SL.holes.push(q.map(([x, y]) => [Lf - x, y])); };
  const deckP = parts.find(p => p.name === "P2");
  const yDeck = S(deck) - E;   /* the deck plate's top */

  /* ---------- TRACKS ---------- */
  const TW = Math.max(S(sp.TW), 20), h = Math.min(S(deck) - E - t - WOOD - t, S(deck) - 14), x0 = -S(4), x1 = Lf + S(6);
  const Q = [[x0, h * .42], [x0 + S(13), h], [x1 - S(13), h], [x1, h * .55], [x1 - S(18), 0], [x0 + S(18), 0]];
  const zI = hw, zO = hw + TW - t, zc = hw + TW / 2, vh = TW / 2 - t;
  const tiHoles = [], toHoles = [], rightParts = [];
  /* plates along the outline: footprints first, then their ends pulled back where two meet at a corner */
  const segs = Q.map((A, i) => { const B = Q[(i + 1) % Q.length], dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy), d = [dx / len, dy / len], n = [d[1], -d[0]];
    return {A, B, len, d, n, u0:E, u1:len - E, P:(u, off) => [A[0] + d[0] * u + n[0] * off, A[1] + d[1] * u + n[1] * off]}; });
  const foot = g => [g.P(g.u0, E), g.P(g.u1, E), g.P(g.u1, E + t), g.P(g.u0, E + t)];
  for(let k = 0; k < 80; k++){ let moved = false;
    segs.forEach((g, i) => { const nx = segs[(i + 1) % segs.length];
      if(overlap(foot(g), foot(nx)) || polyGap(foot(g), foot(nx)) < .3){ g.u1 -= .25; nx.u0 += .25; moved = true; } });
    if(!moved) break; }
  segs.forEach((g, i) => {
    const room = g.u1 - g.u0, k = room > S(70) ? 3 : room > S(34) ? 2 : 1, w = Math.min(8, Math.max(4, room / (k * 2.5)));
    const tabs = Array.from({length:k}, (_, j) => { const c = g.u0 + room * (j + .5) / k; return [c - w / 2, c + w / 2]; });
    tabs.forEach(([a, b]) => { const sl = [g.P(a, E), g.P(b, E), g.P(b, E + t), g.P(a, E + t)]; tiHoles.push(sl); toHoles.push(sl.map(p => p.slice())); });
    const marks = []; for(let u = g.u0 + 2; u < g.u1 - 1; u += 4.5) marks.push({k:"line", pts:[[u, -vh], [u, vh]], lw:.6});
    marks.push({k:"line", pts:[[g.u0 + 1, 0], [g.u1 - 1, 0]], lw:.4});
    rightParts.push({name:"TK" + (i + 1), outer:tabbed(g.u0, g.u1, vh, tabs, t), holes:[], t, pos:[g.A[0] + g.n[0] * (E + t), g.A[1] + g.n[1] * (E + t), zc],
      rot:[-PI / 2, 0, Math.atan2(g.d[1], g.d[0])], rotOrder:"ZYX", mat:"wood2", marks, sharp:true});
  });
  /* the room inside the track, the road wheels along its bottom, a sprocket at the front and an idler at the rear */
  const room = M.erode(Q, E + t + .6) || Q, AW = 4, capR = Math.hypot(AW, t) / 2 + WOOD + .2;
  const rw0 = Math.max(capR + 1.5, (h - 2 * (E + t) - 1.4) / 2);
  let rw = rw0, xs = [], nW = sp.n;   /* too many wheels for this length: as many as really fit */
  for(let tries = 0; tries < 200; tries++){
    const y = E + t + .9 + rw; let xa = null, xb = null;
    for(let x = x0; x < x1; x += .25) if(discIn(room, x, y, rw, .1)){ xa = x; break; }
    for(let x = x1; x > x0; x -= .25) if(discIn(room, x, y, rw, .1)){ xb = x; break; }
    if(xa !== null && xb !== null && (xb - xa) / Math.max(1, nW - 1) >= 2 * rw + 1.2){ xs = Array.from({length:nW}, (_, i) => xa + (xb - xa) * i / Math.max(1, nW - 1)); break; }
    rw -= .5; if(rw < Math.max(capR + .5, rw0 * .62)){ if(nW <= 3) break; nW--; rw = rw0; }
  }
  const wy = E + t + .9 + rw, wheels = xs.map(x => ({x, y:wy, r:rw, kind:"road"}));
  /* sprocket and idler: the biggest disc that fits the front / rear corner of the room, clear of the road wheels */
  [[x1, -1, "drive"], [x0, 1, "idler"]].forEach(([xe, dir, kind]) => {
    let best = null;
    for(let x = xe + dir * 6; dir < 0 ? x > xe - S(40) : x < xe + S(40); x += dir * .5) for(let y = h * .35; y < h * .75; y += .5){
      for(let r = Math.min(rw + 2, h / 2); r >= capR + 1; r -= .25){
        if(discIn(room, x, y, r, .1) && wheels.every(w => Math.hypot(w.x - x, w.y - y) >= w.r + r + 1)){ if(!best || r > best.r) best = {x, y, r, kind}; break; }
      }
    }
    if(best) wheels.push(best);
  });
  const zCapOut = zO - .6, wheelMarks = (w, r) => w.kind === "drive"
    ? [{k:"circle", x:w.x, y:w.y, r:r * .62, lw:.6}, ...Array.from({length:8}, (_, j) => ({k:"circle", x:w.x + Math.cos(j * PI / 4) * r * .78, y:w.y + Math.sin(j * PI / 4) * r * .78, r:.6, fill:true}))]
    : [{k:"circle", x:w.x, y:w.y, r:r - 1.2, lw:.5}, ...Array.from({length:6}, (_, j) => ({k:"circle", x:w.x + Math.cos(j * PI / 3) * r * .58, y:w.y + Math.sin(j * PI / 3) * r * .58, r:Math.max(.8, r * .11), fill:true}))];
  wheels.forEach((w, i) => {
    const id = (w.kind === "road" ? "RW" : w.kind === "drive" ? "SP" : "ID") + (i + 1), cut = stripHole(w.x, w.y, AW, t);
    tiHoles.push(rect(w.x - AW / 2 + FW, w.y - t / 2 + FP, AW - 2 * FW, t - 2 * FP));
    const outerW = w.kind === "drive" ? gearOutline(w.x, w.y, w.r, Math.max(8, Math.round(w.r * 1.1))) : circle(w.x, w.y, w.r, Math.max(32, Math.ceil(w.r * 3)));
    rightParts.push({name:id + "c", outer:circle(w.x, w.y, capR, 28), holes:[cut], t, pos:[0, 0, zCapOut - t], mat:"wood2", sharp:true, marks:[{k:"circle", x:w.x, y:w.y, r:capR - 1.2, lw:.5}]});
    rightParts.push({name:id + "a", outer:outerW, holes:[cut.map(p => p.slice())], t, pos:[0, 0, zCapOut - 2 * t - .1], mat:"wheel", sharp:true, marks:wheelMarks(w, w.r)});
    rightParts.push({name:id + "b", outer:circle(w.x, w.y, Math.max(capR + 1, w.r - 1.2), 40), holes:[cut.map(p => p.slice())], t, pos:[0, 0, zCapOut - 3 * t - .2], mat:"wheel", sharp:true});
    rightParts.push({name:id + "s", outer:rect(w.x - AW / 2, -zCapOut, AW, zCapOut - zI), holes:[], t, pos:[0, w.y - t / 2, 0], rot:H, mat:"wood2", sharp:true});
  });
  /* the frames: TI solid against the hull side, TO a ring (a skirt on «modern»: only the lower half open) */
  let win = M.erode(Q, E + t + WOOD);
  if(win && sp.skirt) win = M.meet(win, rect(x0 - 10, -10, x1 - x0 + 20, h * .5 + 10));
  const toMarks = []; segs.forEach(g => { for(let u = g.u0; u < g.u1; u += 5) toMarks.push({k:"line", pts:[g.P(u, .8), g.P(u, E - .8)], lw:.5}); });
  if(sp.skirt) toMarks.push(...wheels.filter(w => w.y + w.r > h * .5).map(w => ({k:"circle", x:w.x, y:w.y, r:w.r, lw:.5})));

  /* beams across the tank: through both hull sides and both TI, between the wheels, under the fenders */
  const yB0 = S(14) + t + WOOD, yB1 = h - WOOD - t;
  const beams = [];
  [.3, .66].forEach(f => {
    for(const dx of [0, 3, -3, 6, -6, 9, -9, 12, -12, 15, -15, 18, -18]) for(let y = yB0; y <= yB1; y += .5){
      const x = Lf * f + dx, bw = 8, q = rect(x - bw / 2, y, bw, t), inTI = rect(x - bw / 2 + FW, y + FP, bw - 2 * FW, t - 2 * FP);
      if(sideFree(q) && tiHoles.every(hh => polyGap(inTI, hh) >= WOOD - .1 && !overlap(inTI, hh)) && discInPoly(Q, inTI, WOOD)){ beams.push({x, y, bw, q, inTI}); return; }
    }
  });
  beams.forEach((b, i) => { addSide(b.q); tiHoles.push(b.inTI);
    parts.push({name:"BM" + (i + 1), outer:rect(b.x - b.bw / 2, -(zI + t), b.bw, 2 * (zI + t)), holes:[], t, pos:[0, b.y, 0], rot:H, mat:"wood2", sharp:true}); });

  rightParts.push({name:"TI", outer:Q.map(p => p.slice()), holes:tiHoles, t, pos:[0, 0, zI], mat:"wood", round:4});
  rightParts.push({name:"TO", outer:Q.map(p => p.slice()), holes:toHoles.concat(win ? [win] : []), t, pos:[0, 0, zO], mat:"wood", marks:toMarks, round:4});

  /* fenders on the frames' top edges, tabs in the hull side; storage boxes on toothpicks */
  const fx0 = x0 - S(2), fx1 = x1 + S(2), fz = zO + t + 1, fTabs = [];
  for(let x = fx0 + 8; x < fx1 - 18 && fTabs.length < 4; x += 2){
    const q = rect(x, h, 10, t); if(!fTabs.length || x - fTabs[fTabs.length - 1] > S(40)){ if(sideFree(q)){ fTabs.push(x); addSide(q); } }
  }
  const fOut = [[fx0, -fz], [fx1, -fz], [fx1, -zI]]; [...fTabs].reverse().forEach(x => fOut.push([x + 10, -zI], [x + 10, -zI + t], [x, -zI + t], [x, -zI])); fOut.push([fx0, -zI]);
  const fMarks = [{k:"line", pts:[[fx0 + 3, -fz + 2.2], [fx1 - 3, -fz + 2.2]], lw:.5}], fHoles = [], boxes = [];
  if(sp.boxes){
    [fx0 + (fx1 - fx0) * .22, fx0 + (fx1 - fx0) * .62].forEach((cx, i) => {
      const bwid = S(24), bz0 = zI + 2, bz1 = fz - 2, cz = (bz0 + bz1) / 2;
      if(bz1 - bz0 < 10) return;
      const pins = [[cx - bwid / 2 + 4.5, -cz], [cx + bwid / 2 - 4.5, -cz]];
      pins.forEach(([x, b]) => fHoles.push(circle(x, b, TH / 2, 12)));
      [0, 1].forEach(k => boxes.push({name:"BX" + (i + 1) + "abc"[k], outer:RR(cx - bwid / 2 + k, -bz1 + k, bwid - 2 * k, bz1 - bz0 - 2 * k, 2), holes:pins.map(([x, b]) => circle(x, b, TH / 2, 12)), t,
        pos:[0, h + t + k * t, 0], rot:H, mat:"wood2", marks:k ? [{k:"rect", x:cx - bwid / 2 + 3, y:-bz1 + 3, w:bwid - 6, h:bz1 - bz0 - 6, r:1.5}, {k:"rect", x:cx - 2, y:-bz1 + 1.4, w:4, h:1.4, fill:true}] : []}));
    });
  }
  rightParts.push({name:"FN", outer:fOut, holes:fHoles, t, pos:[0, h, 0], rot:H, mat:"wood", marks:fMarks}, ...boxes);

  /* the left side = the right side mirrored in Z */
  rightParts.forEach(p => {
    parts.push(Object.assign({}, p, {name:p.name + "r"}));
    const q = Object.assign({}, p, {name:p.name + "l", holes:p.holes.map(h2 => h2.map(v => v.slice()))});
    if(!p.rot){ q.outer = mx(p.outer); q.holes = p.holes.map(mx); q.rot = FLIP; q.pos = [0, p.pos[1], -p.pos[2]]; q.marks = mxMarks(p.marks); }
    else if(p.rot === H){ q.outer = flipB(p.outer); q.holes = p.holes.map(flipB); q.marks = flipMarksB(p.marks); }
    else q.pos = [p.pos[0], p.pos[1], -p.pos[2]];   /* track plates: symmetric across their width */
    parts.push(q);
  });

  /* ---------- TURRET (a second car body), turning on the deck ---------- */
  const lt = tp.l, Ht = Math.max(tp.h, 36 / s), gunY = (Ht - 10) / 2 + 1, g = 6, twin = tp.twin ? S(tp.twin) : 0;
  const gz = twin ? [-twin, twin] : [0];
  const wallX = lt * .45;
  const tSeg = {
    1:{marks:(f, c) => [{k:"rect", x:c.S(6), y:-c.S(tp.w / 2 - 6), w:c.S(lt * .35), h:c.S(tp.w - 12), r:c.S(2)}]},
    2:{marks:(f, c) => [{k:"rect", x:c.S(3), y:-c.S(tp.w / 2 - 7), w:f.len - c.S(6), h:c.S(tp.w - 14), r:c.S(1.5)}]},
    3:{holes:(f, c) => gz.map(z => crossHole(-z, c.S(gunY), g, t))}
  };
  const tSp = {W:tp.w, prof:[[0, 0], [0, Ht], [lt - 14, Ht], [lt, Ht - 10], [lt, 0]], axles:[], seg:tSeg, yF:4,
    walls:[{x:wallX, y1:c => c.S(Ht) - E - t - .5, holes:c => gz.map(z => crossHole(-z, c.S(gunY), g, t))}],
    sideMarks:c => { const cx = c.S((wallX + lt) / 2), cy = c.S(Ht * .48), R = c.S(Math.min(9, (lt - wallX) / 2 - 4));   /* the star between the inner wall's slot and the front */
      return [{k:"poly", pts:star(cx, cy, R, R * .42, 5)}, {k:"poly", pts:star(cx, cy, R * .62, R * .26, 5), fill:true},
        ...[[c.S(6), c.S(Ht - 10)], [c.S(lt - 12), c.S(8)], [c.S(6), c.S(8)]].map(([x, y]) => ({k:"rect", x, y, w:c.S(5), h:c.S(5), r:c.S(1)}))]; }};
  const tur = STM.kitCar(Object.assign({}, o, {ply:t}), tSp);
  const tF = tur.parts.find(p => p.name === "F"), yFt = tF.pos[1], xp = S(lt) / 2;
  /* the pivot: deck hole, hub in it, retainer under it, 3 ring discs over it, the turret floor; one strip through all of them */
  const xT = Math.max(S(16) + 26, Math.min(S(sp.xg) - 26, Lf * tp.at)), hubR = 12, holeR = hubR + M.FIT_TURN, ringR = Math.min(S(tp.w) / 2 - t - 1, 18), retR = 16;
  const yRet = yDeck - t - .3 - t, yRing = yDeck + .3, ty = yRing + 3 * t - yFt, tx = xT - xp;
  if(deckP) deckP.holes.push(circle(xT, 0, holeR, 44));
  tF.holes.push(stripHole(xp, 0, 6, t));
  tur.parts.forEach(p => { p.pos = [p.pos[0] + tx, p.pos[1] + ty, p.pos[2]]; p.move = "tur"; p.name = "T" + p.name; parts.push(p); });
  const pv = (name, r, y, marks) => parts.push({name, outer:circle(xT, 0, r, 48), holes:[stripHole(xT, 0, 6, t)], t, pos:[0, y, 0], rot:H, mat:"wood2", move:"tur", sharp:true, marks});
  pv("PVr", retR, yRet); pv("PVh", hubR, yDeck - t);
  [0, 1, 2].forEach(k => pv("PV" + (k + 1), ringR, yRing + k * t, k === 0 ? [{k:"circle", x:xT, y:0, r:ringR - 1.5, lw:.5}] : []));
  const yTop = ty + yFt + t;
  parts.push({name:"PVs", outer:rect(xT - 3, yRet, 6, yTop - yRet), holes:[], t, pos:[0, 0, -t / 2], mat:"wood2", move:"tur", sharp:true});
  const aim = +o.aim || 0;   /* «turn the turret» slider (degrees, live in the 3D: STM.LIVE) */
  moves.tur = {origin:[xT, 0, 0], axis:"y", open:aim ? aim * PI / 180 : .85};

  /* roof extras: cupola (3 discs on toothpicks), periscope (a plate with a tab in a roof slot) */
  const roof = tur.parts.find(p => p.name === "TP1"), yRoof = ty + S(Ht) - E;
  if(roof){
    const toRoof = (x, b) => [x - tx, b];   /* world x → the turret's own frame (the roof is drawn before the move) */
    if(tp.cup){
      const cx = tx + S(lt * .4), cb = -S(tp.w * .14), pins = [[cx - 5, cb], [cx + 5, cb]];
      pins.forEach(([x, b]) => roof.holes.push(circle(...toRoof(x, b), TH / 2, 12)));
      [11, 10.5, 10].forEach((r, k) => parts.push({name:"CU" + (k + 1), outer:circle(cx, cb, r, 40), holes:pins.map(([x, b]) => circle(x, b, TH / 2, 12)), t, pos:[0, yRoof + k * t, 0], rot:H, mat:"wood2", move:"tur",
        marks:k === 2 ? [{k:"circle", x:cx, y:cb, r:r - 1.6, lw:.6}, {k:"rect", x:cx - 1, y:cb - r + 2.5, w:2, h:2 * r - 5, r:.8, lw:.5}] : []}));
    }
    const px = tx + S(lt * .62), pz = S(tp.w * .22);
    roof.holes.push(rect(...toRoof(px - 3, -(pz + t)), 6, t));
    parts.push({name:"PS", outer:M.union(RR(px - 6, yRoof, 12, 10, 2), rect(px - 3, yRoof - t, 6, t)), holes:[], t, pos:[0, 0, pz], mat:"wood2", move:"tur",
      marks:[{k:"rect", x:px - 4, y:yRoof + 4, w:8, h:4, r:1, fill:true}]});
  }

  /* ---------- GUN: two strips cross-halved, discs on it ---------- */
  const xr = tx + S(wallX) - 1, xf = Math.min(tx + S(lt) + S(tp.gun), xr + 288), Lg = xf - xr, half = Lg / 2, yG = ty + S(gunY);
  gz.forEach((z, i) => {
    const id = gz.length > 1 ? "G" + (i + 1) : "G";
    parts.push({name:id + "v", outer:M.cut(rect(xr, yG - g, Lg, 2 * g), rect(xr - 1, yG - t / 2, half + 1, t)), holes:[], t, pos:[0, 0, z - t / 2], mat:"wood2", move:"tur", sharp:true,
      marks:[{k:"line", pts:[[xr + half + 2, yG + g - 1.5], [xf - 2, yG + g - 1.5]], lw:.4}]});
    parts.push({name:id + "h", outer:M.cut(rect(xr, -z - g, Lg, 2 * g), rect(xr + half, -z - t / 2, half + 1, t)), holes:[], t, pos:[0, yG - t / 2, 0], rot:H, mat:"wood2", move:"tur", sharp:true});
    /* discs across the gun: V plates, own frame (−z, y) */
    const disc = (name, x, r, marks, outer) => parts.push({name, outer:outer || circle(-z, yG, r, 40), holes:[crossHole(-z, yG, g, t)], t, pos:[x, 0, 0], rot:V, mat:"wood2", move:"tur", sharp:true, marks});
    const xm = tx + S(lt) + .3;
    if(i === 0 || !twin) [0, 1].forEach(k => disc("MT" + (k + 1), xm + k * t, 0, k ? [{k:"rect", x:-S(tp.w * .3) + 2, y:yG - g - 4, w:2 * S(tp.w * .3) - 4, h:2 * g + 8, r:2, lw:.5}] : [],
      RR(-S(tp.w * .3) - (twin ? twin : 0), yG - g - 6, 2 * S(tp.w * .3) + 2 * (twin ? twin : 0), 2 * g + 12, 4)));
    if(twin && i === 0) parts.filter(p => /^MT/.test(p.name)).forEach(p => { p.holes = gz.map(zz => crossHole(-zz, yG, g, t)); });
    const xc = xm + 2 * t + 1;
    if(tp.rocket){
      /* rockets: a stack of discs at the front, the last ones smaller (the warhead) */
      [[xf - 4 * t, 10.5], [xf - 3 * t, 10.5], [xf - 2 * t, 10], [xf - t, 10]].forEach(([x, r], k) => disc(id + "R" + (k + 1), x, r, k === 3 ? [{k:"circle", x:-z, y:yG, r:4, lw:.5}] : []));
    } else {
      [xc + (xf - xc) * .38, xc + (xf - xc) * .72].forEach((x, k) => disc(id + "C" + (k + 1), x, 10, [{k:"circle", x:-z, y:yG, r:8.6, lw:.4}]));
      const muz = tp.brake ? [[xf - 3 * t, 11], [xf - 2 * t, 10], [xf - t, 11]] : [[xf - 2 * t, 10.5], [xf - t, 10]];
      muz.forEach(([x, r], k) => disc(id + "M" + (k + 1), x, r, k === muz.length - 1 ? [{k:"circle", x:-z, y:yG, r:7.4, lw:.6}] : []));
    }
  });

  const top = ty + S(Ht) + (tp.cup ? 3 * t : 0) + 10;
  return {parts, extras:[], moves, light:null, size:{w:xf - x0, h:top, d:2 * (hw + TW + 2)}, cam:{}};
}
/* a sprocket: a toothed disc (teeth 1.6 mm) */
function gearOutline(cx, cy, r, n){ const p = []; for(let i = 0; i < n * 4; i++){ const a = i / (n * 4) * PI * 2, q = i % 4 < 2 ? r : r - 1.6; p.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } return p; }
/* every corner of a small polygon at least m inside a polygon */
function discInPoly(P, q, m){ return q.every(p => discIn(P, p[0], p[1], m)); }

STM.KINDS.tank = {type:Object.keys(TANKS), L:[180, 260, 200, 10], gun:[50, 150, 100, 5], wid:[85, 125, 100, 5], tur:[80, 130, 100, 5], aim:[-120, 120, 0, 5],
  rw:["auto", "4", "5", "6", "7"], guns:["auto", "1", "2"], brake:["auto", "on", "off"], cup:["auto", "on", "off"], boxes:["auto", "on", "off"], skirt:["auto", "on", "off"]};
/* sliders that only move a part in the 3D view (no new parts): field → move key, degrees about the move's axis */
STM.LIVE = Object.assign(STM.LIVE || {}, {tank:{aim:"tur"}});
/* settings that do not move the size range (the gun strips are capped to the sheet): the studio keeps its range while dragging them */
STM.LIMFREE = Object.assign(STM.LIMFREE || {}, {tank:["gun", "wid", "tur", "rw", "guns", "brake", "cup", "boxes", "skirt"]});
root.STUDIO_OPT = Object.assign(root.STUDIO_OPT || {}, {rw:"trw_", guns:"tgn_", brake:"tyn_", cup:"tyn_", boxes:"tyn_", skirt:"tyn_"});

/* the ten tanks in the lab's design search («танк» → ten versions; design-variants.js KDV) */
const reg = () => {
  const V = window.KDV; if(!V || reg.done) return; reg.done = true;
  const d = (l, k) => ((root.STUDIO_DICT || {})[l] || {})[k] || DICT[l][k] || DICT.en[k] || k;
  const PL = l => ({en:"plywood 3 mm, no glue, the turret turns", fi:"vaneri 3 mm, ei liimaa, torni kääntyy", ru:"фанера 3 мм, без клея, башня поворачивается", uk:"фанера 3 мм, без клею, башта повертається"})[l];
  V.add("tank", (I, r, page) => {
    const types = Object.keys(TANKS), sizes = [200, 220, 180, 240];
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
  en:{o_gun:"Gun length, %", o_wid:"Tank width, %", o_tur:"Turret height, %", o_aim:"Turn the turret, °", o_rw:"Road wheels", o_guns:"Guns", o_brake:"Muzzle brake", o_cup:"Commander's cupola", o_boxes:"Boxes on the fenders", o_skirt:"Track skirts", trw_auto:"As the model", trw_4:"4", trw_5:"5", trw_6:"6", trw_7:"7", tgn_auto:"As the model", tgn_1:"One", tgn_2:"Two", tyn_auto:"As the model", tyn_on:"Yes", tyn_off:"No",
    k_tank:"Tank", k_tank_d:"Hull and turret on tabs, the turret turns, tracks on frames", o_tank_type:"Model",
    ty_medium:"Medium", ty_heavy:"Heavy", ty_light:"Light", ty_classic:"Classic", ty_modern:"Modern", ty_destroyer:"Tank destroyer", ty_antiair:"Anti-aircraft", ty_rocket:"Rocket", ty_recon:"Recon", ty_cartoon:"Cartoon"},
  fi:{o_gun:"Tykin pituus, %", o_wid:"Vaunun leveys, %", o_tur:"Tornin korkeus, %", o_aim:"Käännä tornia, °", o_rw:"Kantopyörät", o_guns:"Tykit", o_brake:"Suujarru", o_cup:"Johtajan kupoli", o_boxes:"Laatikot lokasuojilla", o_skirt:"Telojen suojalevyt", trw_auto:"Kuten mallissa", trw_4:"4", trw_5:"5", trw_6:"6", trw_7:"7", tgn_auto:"Kuten mallissa", tgn_1:"Yksi", tgn_2:"Kaksi", tyn_auto:"Kuten mallissa", tyn_on:"Kyllä", tyn_off:"Ei",
    k_tank:"Panssarivaunu", k_tank_d:"Runko ja torni tapeilla, torni kääntyy, telat kehyksillä", o_tank_type:"Malli",
    ty_medium:"Keskiraskas", ty_heavy:"Raskas", ty_light:"Kevyt", ty_classic:"Klassinen", ty_modern:"Moderni", ty_destroyer:"Rynnäkkötykki", ty_antiair:"Ilmatorjunta", ty_rocket:"Raketti", ty_recon:"Tiedustelu", ty_cartoon:"Piirretty"},
  ru:{o_gun:"Длина пушки, %", o_wid:"Ширина танка, %", o_tur:"Высота башни, %", o_aim:"Поверни башню, °", o_rw:"Катки", o_guns:"Пушки", o_brake:"Дульный тормоз", o_cup:"Командирская башенка", o_boxes:"Ящики на крыльях", o_skirt:"Экраны на гусеницах", trw_auto:"Как у модели", trw_4:"4", trw_5:"5", trw_6:"6", trw_7:"7", tgn_auto:"Как у модели", tgn_1:"Одна", tgn_2:"Две", tyn_auto:"Как у модели", tyn_on:"Есть", tyn_off:"Нет",
    k_tank:"Танк", k_tank_d:"Корпус и башня на шипах, башня поворачивается, гусеницы на рамах", o_tank_type:"Модель",
    ty_medium:"Средний", ty_heavy:"Тяжёлый", ty_light:"Лёгкий", ty_classic:"Классический", ty_modern:"Современный", ty_destroyer:"Истребитель танков", ty_antiair:"Зенитный", ty_rocket:"Ракетный", ty_recon:"Разведчик", ty_cartoon:"Мультяшный"},
  uk:{o_gun:"Довжина гармати, %", o_wid:"Ширина танка, %", o_tur:"Висота башти, %", o_aim:"Поверни башту, °", o_rw:"Котки", o_guns:"Гармати", o_brake:"Дульне гальмо", o_cup:"Командирська башточка", o_boxes:"Ящики на крилах", o_skirt:"Екрани на гусеницях", trw_auto:"Як у моделі", trw_4:"4", trw_5:"5", trw_6:"6", trw_7:"7", tgn_auto:"Як у моделі", tgn_1:"Одна", tgn_2:"Дві", tyn_auto:"Як у моделі", tyn_on:"Є", tyn_off:"Немає",
    k_tank:"Танк", k_tank_d:"Корпус і башта на шипах, башта повертається, гусениці на рамах", o_tank_type:"Модель",
    ty_medium:"Середній", ty_heavy:"Важкий", ty_light:"Легкий", ty_classic:"Класичний", ty_modern:"Сучасний", ty_destroyer:"Винищувач танків", ty_antiair:"Зенітний", ty_rocket:"Ракетний", ty_recon:"Розвідник", ty_cartoon:"Мультяшний"}
};
root.STUDIO_DICT = root.STUDIO_DICT || {};
for(const l in DICT) root.STUDIO_DICT[l] = Object.assign(root.STUDIO_DICT[l] || {}, DICT[l]);
})(window);
