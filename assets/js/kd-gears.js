/* Karlo_design — KARLO GEAR GENERATOR (master prompt, part 5.4 / control project C «GEARBOX»).
   Real involute spur gears (module m, z teeth, pressure angle 20°, addendum m, dedendum 1.25 m, backlash) cut from 3 mm plywood,
   placed on a stand board so they really mesh, each on the house axle (STM.mech.axle: strip shaft, hub in a round hole of the board,
   bigger retainer behind, the gear in front — glue-free), the board standing in closed slots of a foot.
   KGear.gear(m, z, o) → ring; KGear.mesh(g1, g2) → numbers + checks; KGear.kit(o) → studio model (STK.gears);
   KGear.check(model) → the kinematic check: the train is turned in small steps with the real ratios and the gear outlines are
   intersected (polygon-clipping) — no overlap allowed. Registers STK.gears + STM.KINDS.gears + texts + ten search versions. */
(function(root){
"use strict";
const PI = Math.PI, ALPHA = 20 * PI / 180, BACKLASH = .6, SHORT = .2;     /* total backlash per mesh, mm (half thinned off each gear); SHORT = the tip is cut lower.
   Owner, Dec 28 (a stadium carousel jammed in wood): «даже когда центр был сбит, они работали… не впритык» — a pair must turn with the centres .6 mm too close */
const inv = a => Math.tan(a) - a;

/* ---------- one gear: closed outline, tooth 0 centred on angle `rot` ---------- */
function gear(m, z, o){
  o = o || {}; const cx = o.x || 0, cy = o.y || 0, rot = o.rot || 0, bl = o.backlash === undefined ? BACKLASH : o.backlash;
  const rp = m * z / 2, rb = rp * Math.cos(ALPHA), ra = rp + m - (o.short === undefined ? SHORT : o.short), rf = Math.max(rp - 1.25 * m - (o.deep || 0), 1);
  const psi = PI / (2 * z) - (bl / 2) / (2 * rp);                     /* half tooth angle at the pitch circle */
  const half = r => psi + inv(ALPHA) - inv(Math.acos(Math.min(1, rb / Math.max(r, rb))));   /* half tooth angle at radius r */
  const r0 = Math.max(rb, rf), N = 7, flank = [];
  for(let i = 0; i <= N; i++){ const r = r0 + (ra - r0) * i / N; flank.push([r, half(r)]); }
  const pts = [], P = (r, a) => pts.push([cx + r * Math.cos(a + rot), cy + r * Math.sin(a + rot)]);
  for(let k = 0; k < z; k++){
    const c = k * 2 * PI / z, hb = half(r0);
    if(rf < r0) P(rf, c - hb);                                         /* radial below the base circle */
    flank.forEach(([r, h]) => P(r, c - h));
    const ht = half(ra); for(let i = 1; i < 3; i++) P(ra, c - ht + 2 * ht * i / 3);
    flank.slice().reverse().forEach(([r, h]) => P(r, c + h));
    if(rf < r0) P(rf, c + hb);
    const a0 = c + hb, a1 = c + 2 * PI / z - hb;                     /* root arc to the next tooth */
    for(let i = 1; i < 4; i++) P(rf, a0 + (a1 - a0) * i / 4);
  }
  return pts;
}
const radii = (m, z) => ({rp:m * z / 2, rb:m * z / 2 * Math.cos(ALPHA), ra:m * z / 2 + m, rf:m * z / 2 - 1.25 * m});
/* the numbers of a pair and what they mean for plywood */
function mesh(m, z1, z2){
  const a = m * (z1 + z2) / 2, A = radii(m, z1), B = radii(m, z2);
  const eps = (Math.sqrt(A.ra * A.ra - A.rb * A.rb) + Math.sqrt(B.ra * B.ra - B.rb * B.rb) - a * Math.sin(ALPHA)) / (PI * m * Math.cos(ALPHA));
  const tooth = PI * m / 2 - BACKLASH / 2;                            /* tooth thickness on the pitch circle */
  return {a, ratio:z2 / z1, eps, clearance:a - A.ra - B.rf, tooth, ok:eps >= 1.2 && tooth >= 4 && a - A.ra - B.rf > 0};      /* house rule: ≥ 4 mm of wood */
}

/* ---------- the kit: gears on a stand board ---------- */
const TYPES = {
  pair: z => [z, 2 * z],
  train: z => [z, Math.round(z * 1.5), z],
  clock: z => [2 * z, z, Math.round(z * 1.5), z],
  crank: z => [2 * z, z]
};
function kit(o){
  const M = STM.mech, G = STM.geo, t = +o.ply || 3, m = +o.m || 3, z0 = Math.round(+o.Z || 14), type = TYPES[o.type] ? o.type : "pair";
  const zs = TYPES[type](z0), moves = {}, parts = [], notes = [];
  /* centres: a zig-zag line, each gear at the pitch distance from the one before */
  const C = [[0, 0]], ang = [0];
  for(let i = 1; i < zs.length; i++){
    const th = zs.length > 2 ? (i % 2 ? .38 : -.38) : 0, d = m * (zs[i - 1] + zs[i]) / 2, p = C[i - 1];
    C.push([p[0] + d * Math.cos(th), p[1] + d * Math.sin(th)]); ang.push(th);
  }
  const R = zs.map(z => radii(m, z));
  /* lift everything so the lowest gear clears the foot */
  const foot = t, lift = Math.max(...C.map((c, i) => foot + 6 + R[i].ra - c[1]));
  const x0 = Math.min(...C.map((c, i) => c[0] - R[i].ra));
  C.forEach(c => { c[0] -= x0 + (Math.max(...C.map((q, i) => q[0] + R[i].ra)) - x0) / 2; c[1] += lift; });
  /* phases (so the teeth go into the gaps) and speeds (ratios) */
  const phi = [0], spin = [1];
  for(let i = 1; i < zs.length; i++){
    const dx = C[i][0] - C[i - 1][0], dy = C[i][1] - C[i - 1][1], th = Math.atan2(dy, dx);
    phi.push(th + PI + PI / zs[i] + (th - phi[i - 1]) * zs[i - 1] / zs[i]);   /* b turns back by a's offset × ratio */
    spin.push(-spin[i - 1] * zs[i - 1] / zs[i]);
  }
  /* the board: round the gears with a margin, flat bottom on the foot, two tabs into closed slots of the foot */
  const mg = 8, bx0 = Math.min(...C.map((c, i) => c[0] - R[i].ra)) - mg, bx1 = Math.max(...C.map((c, i) => c[0] + R[i].ra)) + mg;
  const by1 = Math.max(...C.map((c, i) => c[1] + R[i].ra)) + mg, bw = bx1 - bx0;
  const tw = Math.min(18, bw * .18), tx = [bx0 + bw * .22, bx1 - bw * .22];
  const board = [[bx0, foot], [tx[0] - tw / 2, foot], [tx[0] - tw / 2, 0], [tx[0] + tw / 2, 0], [tx[0] + tw / 2, foot], [tx[1] - tw / 2, foot], [tx[1] - tw / 2, 0], [tx[1] + tw / 2, 0], [tx[1] + tw / 2, foot],
    [bx1, foot], [bx1, by1], [bx0, by1]];
  const holes = [], marks = [];
  const axles = zs.map((z, i) => {
    const key = "g" + (i + 1), last = type === "crank" && i === 0;
    const ax = M.axle({name:"G" + (i + 1), key, x:C[i][0], y:C[i][1], t, moves, z1:last ? 2 * t + .5 + t + t : undefined,
      bearings:[{z:0, ret:-1, wheel:{outer:gear(m, z, {x:C[i][0], y:C[i][1], rot:phi[i]}), name:"gear" + (i + 1) + "-", mat:i % 2 ? "wheel" : "wood2",
        marks:[{k:"circle", x:C[i][0], y:C[i][1], r:R[i].rp, lw:.4}]}}]});
    moves[key].spin = spin[i];
    holes.push(ax.hole); marks.push({k:"circle", x:C[i][0], y:C[i][1], r:ax.retR + 2, lw:.4});
    parts.push(...ax.parts);
    if(R[i].rf - ax.hubR < 2) notes.push(`gear ${i + 1}: little wood between the shaft and the teeth`);
    return ax;
  });
  parts.push({name:"board", outer:board, holes, t, pos:[0, 0, 0], mat:"wood", marks});
  /* the foot: closed slots for the board's tabs (press fit), 4 mm of wood round them */
  const fz0 = -34, fz1 = 34, FP = M.FIT_PRESS;
  const slots = tx.map(x => G.rect(x - tw / 2 + FP, -(t - FP), tw - 2 * FP, t - 2 * FP));
  parts.push({name:"foot", outer:G.rect(bx0, -fz1, bw, fz1 - fz0), holes:slots, t, pos:[0, 0, 0], rot:[-PI / 2, 0, 0], mat:"wood"});
  /* crank: an arm on the first gear's shaft and a T-handle standing in a closed slot of the arm */
  if(type === "crank"){
    const a = axles[0], c = C[0], L = R[0].rp * .72, za = 2 * t + .5, w = 16, kx = c[0] + L, ky = c[1];
    const arm = M.union(G.circle(c[0], c[1], w / 2 + 3, 32), G.rect(c[0], c[1] - w / 2, L, w), G.circle(kx, ky, w / 2, 32));
    parts.push({name:"crank arm", outer:Array.isArray(arm[0][0]) ? arm[0] : arm, holes:[a.cutout.map(q => q.slice()), G.rect(kx - t / 2 + FP, ky - 3 + FP, t - 2 * FP, 6 - 2 * FP)], t, pos:[0, 0, za], mat:"wood2", move:"g1"});
    const zA = za + t;
    parts.push({name:"handle", outer:[[za, ky - 3], [zA, ky - 3], [zA, ky - 7], [zA + 18, ky - 7], [zA + 18, ky + 7], [zA, ky + 7], [zA, ky + 3], [za, ky + 3]].map(([z, y]) => [z, y]),
      holes:[], t, pos:[kx + t / 2, 0, 0], rot:[0, -PI / 2, 0], mat:"wood2", move:"g1", sharp:true});
  }
  const minX = bx0, maxX = bx1;
  const model = {parts, moves, extras:[], size:{w:maxX - minX, h:by1, d:fz1 - fz0}, cam:{}, gears:zs.map((z, i) => ({z, m, c:C[i], phi:phi[i], spin:spin[i], r:R[i]})), notes};
  model.meshes = zs.slice(1).map((z, i) => Object.assign({pair:[i + 1, i + 2]}, mesh(m, zs[i], z)));
  return model;
}

/* ---------- kinematic check: turn the train and look for overlaps ---------- */
function check(model, steps){
  const pc = root.polygonClipping, gs = model.gears || [], out = {pass:true, steps:steps || 24, worst:0, meshes:model.meshes || []};
  if(!pc || gs.length < 2) return out;
  const ring = (g, a) => gear(g.m, g.z, {x:g.c[0], y:g.c[1], rot:g.phi + a * g.spin});
  for(let s = 0; s < out.steps; s++){
    const a = s / out.steps * 2 * PI / gs[0].z;                         /* one tooth of the driver, in small steps */
    for(let i = 1; i < gs.length; i++){
      const A = ring(gs[i - 1], a), B = ring(gs[i], a), x = pc.intersection([[A.concat([A[0]])]], [[B.concat([B[0]])]]);
      let ar = 0; x.forEach(P => P.forEach(r => { for(let k = 0; k < r.length - 1; k++) ar += r[k][0] * r[k + 1][1] - r[k + 1][0] * r[k][1]; }));
      ar = Math.abs(ar / 2); out.worst = Math.max(out.worst, ar); if(ar > .01) out.pass = false;
    }
  }
  /* gears that are not neighbours must not touch at all */
  for(let i = 0; i < gs.length; i++) for(let j = i + 2; j < gs.length; j++){
    const d = Math.hypot(gs[i].c[0] - gs[j].c[0], gs[i].c[1] - gs[j].c[1]); if(d < gs[i].r.ra + gs[j].r.ra + 1) out.pass = false;
  }
  out.meshes.forEach(x => { if(!x.ok) out.pass = false; });
  /* every part must fit the 300×300 sheet */
  (model.parts || []).forEach(p => { const xs = p.outer.map(q => q[0]), ys = p.outer.map(q => q[1]);
    if(Math.max(...xs) - Math.min(...xs) > 290 || Math.max(...ys) - Math.min(...ys) > 290){ out.pass = false; out.big = (out.big || []).concat(p.name); } });
  return out;
}

root.KGear = {gear, mesh, radii, kit, check, TYPES, ALPHA, BACKLASH};
if(typeof module === "object" && module.exports) module.exports = root.KGear;
if(!root.STM || !root.document) return;

/* ---------- studio kind + texts + ten versions in the design search ---------- */
root.STK = Object.assign(root.STK || {}, {gears:kit});
STM.KINDS.gears = {type:["pair", "train", "clock", "crank"], Z:[12, 22, 14, 1], m:[3, 4, 3, .5]};
const DICT = {
  en:{k_gears:"Gears", k_gears_d:"Real involute gears that mesh, on strip axles in round holes of a stand — turn one, all turn", w_gears:"Gears",
    o_gears_type:"Train", o_Z:"Teeth (small gear)", o_m:"Module, mm", gt_pair:"Pair 1:2", gt_train:"Three in a row", gt_clock:"Four, clock train", gt_crank:"With a crank"},
  fi:{k_gears:"Hammaspyörät", k_gears_d:"Oikeat evolventtihammaspyörät, jotka purevat toisiinsa, nauha-akseleilla telineen pyöreissä rei'issä — pyöritä yhtä, kaikki pyörivät", w_gears:"Hammaspyörät",
    o_gears_type:"Ketju", o_Z:"Hampaita (pieni pyörä)", o_m:"Moduuli, mm", gt_pair:"Pari 1:2", gt_train:"Kolme rivissä", gt_clock:"Neljä, kelloketju", gt_crank:"Kammella"},
  ru:{k_gears:"Шестерёнки", k_gears_d:"Настоящие эвольвентные шестерни в зацеплении на осях-полосках в круглых отверстиях стойки — крутишь одну, крутятся все", w_gears:"Шестерёнки",
    o_gears_type:"Передача", o_Z:"Зубьев (малая)", o_m:"Модуль, мм", gt_pair:"Пара 1:2", gt_train:"Три в ряд", gt_clock:"Четыре, как в часах", gt_crank:"С ручкой"},
  uk:{k_gears:"Шестірні", k_gears_d:"Справжні евольвентні шестірні в зачепленні на осях-смужках у круглих отворах стійки — крутиш одну, крутяться всі", w_gears:"Шестірні",
    o_gears_type:"Передача", o_Z:"Зубців (мала)", o_m:"Модуль, мм", gt_pair:"Пара 1:2", gt_train:"Три в ряд", gt_clock:"Чотири, як у годиннику", gt_crank:"З ручкою"}
};
root.STUDIO_DICT = root.STUDIO_DICT || {};
for(const l in DICT) root.STUDIO_DICT[l] = Object.assign(root.STUDIO_DICT[l] || {}, DICT[l]);
root.STUDIO_OPT = Object.assign(root.STUDIO_OPT || {}, {});
const reg = () => {
  const V = root.KDV; if(!V || reg.done) return; reg.done = true;
  const each = V.each, MM = V.MM, L = l => DICT[l] ? l : "en";
  V.add("gears", (I, r, page) => {
    const list = [];
    ["crank", "pair", "train", "clock"].forEach(ty => [14, 12, 16].forEach(Z => [3, 3.5, 4].forEach(m => list.push({type:ty, Z, m}))));
    const pick = V.shuffle(list.slice(4), r); const order = list.slice(0, 1).concat([list[9], list[18], list[27]], page ? pick : pick.slice(0, 8));
    const out = [], seen = new Set();
    for(const p of order.filter(Boolean)){
      if(out.length >= 10) break;
      const params = Object.assign(STM.defaults("gears"), p); let mdl = null;
      try{ mdl = STM.build("gears", params); }catch(e){ continue; }
      const ck = check(mdl, 12); if(!ck.pass) continue;
      const key = "kit:gears:" + JSON.stringify(p); if(seen.has(key)) continue; seen.add(key);
      const zs = mdl.gears.map(g => g.z).join("·");
      out.push({go:"kit", kind:"gears", params, key,
        name:each(l => `${DICT[L(l)]["gt_" + p.type]} · ${DICT[L(l)].k_gears}`),
        specs:[each(l => ({en:`teeth ${zs}`, fi:`hampaat ${zs}`, ru:`зубья ${zs}`, uk:`зубці ${zs}`})[l]), each(l => `m ${p.m} · ${Math.round(mdl.size.w)}×${Math.round(mdl.size.d)}×${Math.round(mdl.size.h)} ${MM(l)}`),
          each(l => ({en:`${mdl.parts.length} parts, no glue`, fi:`${mdl.parts.length} osaa, ei liimaa`, ru:`деталей: ${mdl.parts.length}, без клея`, uk:`деталей: ${mdl.parts.length}, без клею`})[l])]});
    }
    return out;
  });
};
reg(); root.document.addEventListener("DOMContentLoaded", reg);
})(typeof window !== "undefined" ? window : globalThis);
