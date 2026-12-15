/* Karlo_design — KForm: VOLUME from flat plywood (owner: «планета — она круглая, сферическая»).
   A round thing is a real solid (sphere, egg, pumpkin, apple…), and the kit builds it as an egg-crate: two families of
   cross slices — discs along X slotted from the top, discs along Z slotted from the bottom, cross-lap slots half-way, press fit,
   no glue. The bottom is cut flat so it stands. Saturn: a one-piece ring lowered from above onto the finished ball — its slots
   open from the inner edge let every slice pass (the slice is widest at the equator), it rests on a small step of each X slice.
   Engraving: bands of a planet, craters of the moon, seams of a ball, ribs of a pumpkin; the apple has a stem and a leaf.
   STK.orb(o) → model; STM.KINDS.orb; texts in 4 languages. */
(() => {
"use strict";
if(!window.STM) return;
const PC = window.polygonClipping, M = STM.mech, PI = Math.PI;
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circ = (cx, cy, r, n) => { const p = []; n = n || 40; for(let i = 0; i < n; i++){ const a = 2 * PI * i / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
const snap = r => r.map(([x, y]) => [Math.round(x * 400) / 400, Math.round(y * 400) / 400]);
const area = p => { let s = 0; for(let i = 0; i < p.length; i++){ const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const open = r => { const q = r.slice(); const a = q[0], b = q[q.length - 1]; if(q.length > 1 && a[0] === b[0] && a[1] === b[1]) q.pop(); return q; };
const big = mp => { let best = null, ba = -1; (mp || []).forEach(pg => { const a = Math.abs(area(pg[0])); if(a > ba){ ba = a; best = pg; } }); return best ? {outer:open(best[0]), holes:best.slice(1).map(open)} : null; };
const diff = (sh, cuts) => cuts.length ? big(PC.difference([[snap(sh.outer)].concat(sh.holes.map(snap))], ...cuts.map(c => [[snap(c)]]))) : sh;
const uni = (sh, adds) => adds.length ? big(PC.union([[snap(sh.outer)].concat(sh.holes.map(snap))], ...adds.map(c => [[snap(c)]]))) : sh;

/* the solids: radius of the horizontal section at height v (−1 bottom … 1 top, of the half height), as a share of R */
const SOLIDS = {
  planet:{rho:v => Math.sqrt(Math.max(0, 1 - v * v)), hy:1, cut:-.8},
  saturn:{rho:v => Math.sqrt(Math.max(0, 1 - v * v)), hy:1, cut:-.8, ring:true},
  moon:{rho:v => Math.sqrt(Math.max(0, 1 - v * v)), hy:1, cut:-.8},
  ball:{rho:v => Math.sqrt(Math.max(0, 1 - v * v)), hy:1, cut:-.84},
  egg:{rho:v => Math.sqrt(Math.max(0, 1 - v * v)) * (1 - .17 * v), hy:1.3, cut:-.86},
  pumpkin:{rho:v => Math.sqrt(Math.max(0, 1 - v * v)) * (1 - .1 * Math.max(0, v)), hy:.72, cut:-.78},
  apple:{rho:v => Math.sqrt(Math.max(0, 1 - v * v)) * (1 - .08 * v) * (v > .82 ? .9 : 1), hy:.92, cut:-.8, stem:true}
};

function orb(o){
  const t = +o.ply || 3, slot = t - 2 * M.FIT_PRESS, ty = SOLIDS[o.shape] ? o.shape : "planet", S0 = SOLIDS[ty];
  const R = (+o.D || 90) / 2, HY = R * S0.hy, n = Math.max(2, Math.min(6, Math.round(+o.slices || 4)));
  const y0 = S0.cut * HY, yc = -y0;              /* table at y = 0: the solid's centre sits yc above it */
  const rho = y => S0.rho(Math.max(-1, Math.min(1, y / HY))) * R;       /* y from the centre */
  /* slice stations, a little in from the edge so even the outer slices are real discs */
  const st = Array.from({length:n}, (_, i) => R * .86 * (-1 + (2 * i + 1) / n));
  /* where the solid is at least |a| wide: the y range of a slice through a */
  const span = a => { let lo = null, hi = null; for(let k = 0; k <= 400; k++){ const y = y0 + (HY - y0) * k / 400; if(rho(y) > Math.abs(a) + .4){ if(lo === null) lo = y; hi = y; } } return lo === null ? null : [lo, hi]; };
  const outline = a => { const sp = span(a); if(!sp) return null; const [lo, hi] = sp, R1 = [], L1 = [];
    for(let k = 0; k <= 64; k++){ const y = lo + (hi - lo) * k / 64, w = Math.sqrt(Math.max(0, rho(y) ** 2 - a * a)); R1.push([w, y + yc]); L1.push([-w, y + yc]); }
    return {outer:R1.concat(L1.reverse()), lo, hi}; };
  /* the line where slice X = a and slice Z = b cross: from the lowest to the highest y the solid reaches there */
  const cross = (a, b) => span(Math.hypot(a, b));
  const parts = [], X = [], Z = [];
  st.forEach((a, i) => { const s = outline(a); if(s) X.push({a, sh:{outer:s.outer, holes:[]}, i}); });
  st.forEach((b, j) => { const s = outline(b); if(s) Z.push({b, sh:{outer:s.outer, holes:[]}, j}); });
  /* cross-lap: an X slice is cut from the top down to the middle of the crossing, a Z slice from the bottom up to it */
  X.forEach(x => { const cuts = []; Z.forEach(z => { const c = cross(x.a, z.b); if(!c) return; const m = (c[0] + c[1]) / 2 + yc;
    cuts.push(rect(z.b - slot / 2, m, z.b + slot / 2, c[1] + yc + 5)); }); x.sh = diff(x.sh, cuts); });
  Z.forEach(z => { const cuts = []; X.forEach(x => { const c = cross(x.a, z.b); if(!c) return; const m = (c[0] + c[1]) / 2 + yc;
    cuts.push(rect(x.a - slot / 2, c[0] + yc - 5, x.a + slot / 2, m)); }); z.sh = diff(z.sh, cuts); });
  /* Saturn's ring: inner radius Ri, outer Ro; open slots from the inner edge for every slice (to the slice's equator half-width) */
  const marks = (w, a) => [];
  let ring = null;
  if(S0.ring){
    const Ri = R * .74, Ro = Math.min(R * 1.45, 140), rs = t + .2, rc = [];
    X.forEach(x => { const r = Math.sqrt(R * R - x.a * x.a); if(Math.abs(x.a) < Ri - 2) [1, -1].forEach(sg => { const zi = Math.sqrt(Ri * Ri - x.a * x.a);
      rc.push(sg > 0 ? rect(x.a - rs / 2, zi - 1, x.a + rs / 2, r + .3) : rect(x.a - rs / 2, -r - .3, x.a + rs / 2, -zi + 1)); }); });
    Z.forEach(z => { const r = Math.sqrt(R * R - z.b * z.b); if(Math.abs(z.b) < Ri - 2) [1, -1].forEach(sg => { const xi = Math.sqrt(Ri * Ri - z.b * z.b);
      rc.push(sg > 0 ? rect(xi - 1, z.b - rs / 2, r + .3, z.b + rs / 2) : rect(-r - .3, z.b - rs / 2, -xi + 1, z.b + rs / 2)); }); });
    let rg = {outer:circ(0, 0, Ro, 96), holes:[circ(0, 0, Ri, 72)]};
    rg = diff(rg, rc);
    /* the step it rests on: a small bump under the ring at the outer edge of each X slice (the X slices hold it, the Z slices only pass) */
    X.forEach(x => { const r = Math.sqrt(R * R - x.a * x.a); x.sh = uni(x.sh, [1, -1].map(sg => rect(sg > 0 ? r - 6 : -r - 2.5, yc - t / 2 - 4.5, sg > 0 ? r + 2.5 : -r + 6, yc - t / 2))); });
    if(rg) ring = {name:"ring", outer:rg.outer, holes:rg.holes, t, pos:[0, yc - t / 2, 0], rot:[-PI / 2, 0, 0], mat:"wood2",
      marks:[{k:"circle", x:0, y:0, r:(Ri + Ro) / 2 + 4, lw:.6}, {k:"circle", x:0, y:0, r:Ro - 5, lw:.6}]};
  }
  /* engraving on a slice (its own u = across, y up) */
  const eng = (sh, a, k) => {
    const w = y => Math.sqrt(Math.max(0, rho(y - yc) ** 2 - a * a)), mk = [];
    const band = (v, lw) => { const y = yc + v * HY, ww = w(y) - 2.5; if(ww > 6) mk.push({k:"line", pts:[[-ww, y], [ww, y]], lw}); };
    if(ty === "planet" || ty === "saturn"){ [-.42, -.16, .12, .4].forEach((v, i) => band(v, i % 2 ? .6 : 1.2)); }
    if(ty === "pumpkin"){ [-.5, 0, .5].forEach(f => { const pts = []; for(let q = 0; q <= 20; q++){ const y = yc + y0 * .9 + (HY * .95 - y0 * .9) * q / 20; pts.push([f * w(y), y]); } mk.push({k:"line", pts, lw:.8}); }); }
    if(ty === "moon"){ [[-.35, .25, .14], [.3, -.1, .1], [.05, .5, .07], [-.1, -.35, .09]].forEach(([u, v, r], q) => { const y = yc + v * HY, x = u * R * (k % 2 ? -1 : 1);
      if(Math.abs(x) + r * R < w(y) - 3) mk.push({k:"circle", x, y, r:r * R, lw:.7}); }); }
    if(ty === "ball"){ const pts = []; for(let q = 0; q <= 24; q++){ const y = yc + y0 * .95 + (HY * .95 - y0 * .95) * q / 24; pts.push([w(y) * .35 * Math.sin(q / 24 * PI * 2), y]); } mk.push({k:"line", pts, lw:.9}); band(0, .9); }
    if(ty === "egg" && !k){ band(.15, .7); }
    return mk;
  };
  X.forEach((x, i) => { if(!x.sh) return;
    let sh = x.sh;
    if(S0.stem && i === Math.floor((X.length - 1) / 2)){   /* the apple's stem and leaf grow out of a middle X slice */
      const top = span(x.a)[1] + yc, sx = 0;
      sh = uni(sh, [rect(sx - 2.5, top - 6, sx + 2.5, top + 9), [[sx + 2, top + 6], [sx + 9, top + 13], [sx + 17, top + 12], [sx + 11, top + 6], [sx + 4, top + 4]]]); }
    parts.push({name:"X" + (i + 1), outer:sh.outer, holes:sh.holes, t, pos:[x.a + t / 2, 0, 0], rot:[0, -PI / 2, 0], mat:i % 2 ? "wood2" : "wood", marks:eng(sh, x.a, i)}); });
  Z.forEach((z, j) => { if(!z.sh) return;
    parts.push({name:"Z" + (j + 1), outer:z.sh.outer, holes:z.sh.holes, t, pos:[0, 0, z.b - t / 2], mat:j % 2 ? "wood" : "wood2", marks:eng(z.sh, z.b, j + 1)}); });
  if(ring) parts.push(ring);
  const Rw = ring ? Math.max(...ring.outer.map(p => Math.hypot(p[0], p[1]))) : R;
  return {parts, moves:{}, light:null, size:{w:2 * Rw, h:HY + yc + (S0.stem ? 14 : 0), d:2 * Rw}, cam:{}};
}

window.STK = Object.assign(window.STK || {}, {orb});
STM.KINDS.orb = {shape:["planet", "saturn", "moon", "ball", "egg", "pumpkin", "apple"], D:[60, 150, 90, 5], slices:[3, 6, 4, 1], wood:["birch", "walnut"]};
window.KForm = {SOLIDS, orb};
const T = {
  en:{k_orb:"3D ball shapes", k_orb_d:"A real round solid from flat slices crossed like a honeycomb — planet, Saturn, moon, ball, egg, pumpkin, apple",
    o_orb_shape:"Shape", o_orb_D:"Size", o_orb_slices:"Slices each way", ob_planet:"Planet", ob_saturn:"Saturn with a ring", ob_moon:"Moon", ob_ball:"Ball", ob_egg:"Egg", ob_pumpkin:"Pumpkin", ob_apple:"Apple"},
  fi:{k_orb:"3D-pallomuodot", k_orb_d:"Oikea pyöreä kappale ristikkäisistä levyistä kuin hunajakenno — planeetta, Saturnus, kuu, pallo, muna, kurpitsa, omena",
    o_orb_shape:"Muoto", o_orb_D:"Koko", o_orb_slices:"Levyjä suuntaansa", ob_planet:"Planeetta", ob_saturn:"Saturnus renkaineen", ob_moon:"Kuu", ob_ball:"Pallo", ob_egg:"Muna", ob_pumpkin:"Kurpitsa", ob_apple:"Omena"},
  ru:{k_orb:"Объёмные шары", k_orb_d:"Настоящее круглое тело из плоских срезов крест-накрест, как соты — планета, Сатурн, Луна, мяч, яйцо, тыква, яблоко",
    o_orb_shape:"Форма", o_orb_D:"Размер", o_orb_slices:"Срезов в каждую сторону", ob_planet:"Планета", ob_saturn:"Сатурн с кольцом", ob_moon:"Луна", ob_ball:"Мяч", ob_egg:"Яйцо", ob_pumpkin:"Тыква", ob_apple:"Яблоко"},
  uk:{k_orb:"Об'ємні кулі", k_orb_d:"Справжнє кругле тіло з пласких зрізів навхрест, як стільники — планета, Сатурн, Місяць, м'яч, яйце, гарбуз, яблуко",
    o_orb_shape:"Форма", o_orb_D:"Розмір", o_orb_slices:"Зрізів у кожен бік", ob_planet:"Планета", ob_saturn:"Сатурн із кільцем", ob_moon:"Місяць", ob_ball:"М'яч", ob_egg:"Яйце", ob_pumpkin:"Гарбуз", ob_apple:"Яблуко"}
};
window.STUDIO_DICT = window.STUDIO_DICT || {};
Object.keys(T).forEach(l => { window.STUDIO_DICT[l] = Object.assign(window.STUDIO_DICT[l] || {}, T[l]); });
window.STUDIO_OPT = Object.assign(window.STUDIO_OPT || {}, {shape:"ob_"});
/* ten versions in the design search: the shape the words name first, its neighbours after, different sizes and slice counts */
const WANT = [[/сатурн|saturn|saturnus/i, ["saturn", "planet", "moon"]], [/лун|місяц|moon|kuu/i, ["moon", "planet", "saturn"]],
  [/мяч|м'яч|ball|pallo(?!.*maa)/i, ["ball", "planet", "moon"]], [/яйц|яйце|egg|muna/i, ["egg", "ball", "planet"]],
  [/тыкв|гарбуз|pumpkin|kurpitsa/i, ["pumpkin", "apple", "ball"]], [/яблок|яблук|apple|omena/i, ["apple", "pumpkin", "ball"]],
  [/план|planet|планет|глобус|globe|земл|earth|maapallo|юпитер|jupiter|марс|mars|шар|куля|sphere|сфер|pallo/i, ["planet", "saturn", "moon", "ball"]]];
const reg = () => {
  const V = window.KDV; if(!V || reg.done) return; reg.done = true;
  const each = V.each, MM = V.MM, d = (l, k) => (T[l] || T.en)[k] || T.en[k] || k;
  const PL = l => ({en:"plywood 3 mm, no glue", fi:"vaneri 3 mm, ei liimaa", ru:"фанера 3 мм, без клея", uk:"фанера 3 мм, без клею"})[l];
  V.add("orb", (I, r, page) => {
    const q = String(I.q || (I.toks || []).join(" ")), w = (WANT.find(([rx]) => rx.test(q)) || [0, ["planet", "saturn", "moon", "ball"]])[1];
    const all = w.concat(Object.keys(SOLIDS).filter(k => !w.includes(k))), L = [];
    [[90, 4], [110, 5], [75, 3], [130, 5], [100, 4]].forEach(([D, n], i) => all.forEach((sh, j) => L.push({shape:sh, D, slices:n, wood:(i + j) % 3 === 2 ? "walnut" : "birch", rank:j * 2 + i})));
    L.sort((a, b) => a.rank - b.rank);
    const out = [], seen = new Set();
    for(const p of (page ? V.shuffle(L, r) : L)){
      if(out.length >= 10) break; const key = "kit:orb:" + p.shape + p.D + p.slices + p.wood; if(seen.has(key)) continue; seen.add(key);
      const params = Object.assign(STM.defaults("orb"), {shape:p.shape, D:p.D, slices:p.slices, wood:p.wood}); let m = null;
      try{ m = STM.build("orb", Object.assign({}, params, {lang:"en"})); }catch(e){ m = null; }
      if(!m || !m.parts.length) continue;
      const sz = [m.size.w, m.size.d, m.size.h].map(Math.round);
      out.push({go:"kit", kind:"orb", params, key, name:each(l => `${d(l, "ob_" + p.shape)} · ${d(l, "k_orb")}`),
        specs:[each(l => ({en:`${m.parts.length} parts`, fi:`${m.parts.length} osaa`, ru:`деталей: ${m.parts.length}`, uk:`деталей: ${m.parts.length}`})[l]), each(l => `${sz.join("×")} ${MM(l)}`), each(PL)]});
    }
    return out;
  });
};
reg(); document.addEventListener("DOMContentLoaded", reg);
})();
