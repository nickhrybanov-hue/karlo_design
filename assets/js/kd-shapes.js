/* Karlo_design — KARLO's own silhouettes: shapes the 580 emoji outlines do not have (cathedral, lighthouse, windmill, key,
   puzzle piece, fir… drawn from geometry here, 0..500 units, y down, like assets/data/silhouettes.json).
   window.KDSIL_EXTRA = [{e, w, h, o:[x,y,…], d:[[x,y,…],…] (engraved details), n:{en,fi,ru,uk}}]; KDSil.load merges them. */
(function(root){
"use strict";
const PC = () => root.polygonClipping;
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const C = (cx, cy, r, n) => { const p = []; n = n || 40; for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
const POLY = pts => pts;
/* a pointed (gothic) arch window: x0..x1, from y1 (bottom) up to the spring line ys, apex above */
const ARCH = (x0, x1, y1, ys) => { const w = x1 - x0, p = [[x0, y1], [x0, ys]];
  for(let i = 1; i < 8; i++){ const t = i / 8; p.push([x0 + w * t, ys - Math.sin(Math.PI * t) * w * .75]); } p.push([x1, ys], [x1, y1]); return p; };
const ROUND = (x0, x1, y1, ys) => { const w = x1 - x0, p = [[x0, y1], [x0, ys]];
  for(let i = 1; i < 10; i++){ const a = Math.PI - Math.PI * i / 10; p.push([x0 + w / 2 + w / 2 * Math.cos(a), ys - w / 2 * Math.sin(a)]); } p.push([x1, ys], [x1, y1]); return p; };
const rot = (pts, cx, cy, a) => pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const snap = r => r.map(([x, y]) => [Math.round(x * 4) / 4, Math.round(y * 4) / 4]);
function union(list){
  list = list.map(snap);
  let u = [[list[0]]]; for(let i = 1; i < list.length; i++) u = PC().union(u, [[list[i]]]);
  let best = null, ba = 0; u.forEach(P => { const r = P[0]; let a = 0; for(let k = 0; k < r.length - 1; k++) a += r[k][0] * r[k + 1][1] - r[k + 1][0] * r[k][1]; a = Math.abs(a); if(a > ba){ ba = a; best = r.slice(0, -1); } });
  return best;
}
function minus(a, holes){
  let u = [[snap(a)]]; holes.forEach(h => { u = PC().difference(u, [[snap(h)]]); });
  return u[0][0].slice(0, -1);
}
const flat = r => [].concat(...r.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]));

const SHAPES = {
  cathedral(){
    const body = R(110, 250, 390, 500), nave = POLY([[150, 250], [250, 150], [350, 250]]);
    const tl = R(60, 140, 150, 500), tr = R(350, 140, 440, 500), sl = POLY([[55, 142], [105, 20], [155, 142]]), sr = POLY([[345, 142], [395, 20], [445, 142]]);
    const cross = R(244, 100, 256, 160), crossH = R(232, 115, 268, 126);
    const o = union([body, nave, tl, tr, sl, sr, cross, crossH]);
    const d = [C(250, 270, 38, 32), C(250, 270, 22, 24), ARCH(215, 285, 500, 420), ARCH(80, 130, 300, 230), ARCH(370, 420, 300, 230),
      ARCH(80, 130, 430, 360), ARCH(370, 420, 430, 360), ARCH(150, 190, 400, 350), ARCH(310, 350, 400, 350), R(70, 150, 140, 158), R(360, 150, 430, 158)];
    return {o, d, n:{en:"cathedral|church|temple|chapel|basilica", fi:"katedraali|kirkko|tuomiokirkko|kappeli|temppeli", ru:"собор|церковь|храм|часовня|костёл|кафедральный", uk:"собор|церква|храм|каплиця|костел"}};
  },
  lighthouse(){
    const tower = POLY([[205, 160], [295, 160], [330, 455], [170, 455]]), base = R(130, 455, 370, 500), gal = R(180, 140, 320, 162), lamp = R(208, 88, 292, 140);
    const roof = POLY([[196, 90], [250, 38], [304, 90]]), tip = R(245, 18, 255, 44);
    const o = union([tower, base, gal, lamp, roof, tip]);
    const band = (ya, yb) => { const xa = 205 - (ya - 160) * 35 / 295, xb = 205 - (yb - 160) * 35 / 295; return [[xa + 6, ya], [500 - xa - 6, ya], [500 - xb - 6, yb], [xb + 6, yb]]; };
    const d = [band(215, 260), band(330, 375), R(228, 100, 272, 132), ROUND(232, 268, 455, 420), R(240, 290, 260, 312), R(150, 470, 350, 478), R(186, 146, 314, 150)];
    return {o, d, n:{en:"lighthouse|beacon|light tower|coast", fi:"majakka|loisto|rannikko", ru:"маяк|маячок|морской маяк|побережье", uk:"маяк|маячок|узбережжя"}};
  },
  windmill(){
    const tower = POLY([[195, 225], [305, 225], [335, 500], [165, 500]]), cap = POLY([[180, 228], [250, 160], [320, 228]]);
    const blade = a => rot(R(240, 0, 260, 190).concat([]), 250, 190, a), sail = a => rot(R(260, 20, 300, 165), 250, 190, a);
    const o = union([tower, cap, ...[0, 1, 2, 3].map(i => blade(i * Math.PI / 2 + Math.PI / 4)), ...[0, 1, 2, 3].map(i => sail(i * Math.PI / 2 + Math.PI / 4)), C(250, 190, 22, 24)]);
    const lattice = a => [0, 1, 2].map(k => rot(R(264, 40 + k * 42, 296, 46 + k * 42), 250, 190, a));
    const d = [ROUND(228, 272, 500, 450), R(232, 300, 268, 340), C(250, 190, 10, 16), ...[0, 1, 2, 3].map(i => lattice(i * Math.PI / 2 + Math.PI / 4)).flat()];
    return {o, d, n:{en:"windmill|mill|wind mill|farm", fi:"tuulimylly|mylly|maatila", ru:"мельница|ветряная мельница|ветряк|мельничка", uk:"млин|вітряк|вітряний млин"}};
  },
  key(){
    const ring = C(130, 250, 95, 48), shaft = R(210, 228, 470, 272), bit1 = R(400, 272, 430, 345), bit2 = R(440, 272, 470, 320), stop = R(205, 210, 230, 290);
    const o = minus(union([ring, shaft, bit1, bit2, stop]), [C(130, 250, 48, 36)]);
    const d = [C(130, 250, 70, 40), R(240, 245, 390, 255)];
    return {o, d, n:{en:"key|old key|keys|lock", fi:"avain|vanha avain|avaimet|lukko", ru:"ключ|ключик|старинный ключ|ключи|замок-ключ", uk:"ключ|ключик|старовинний ключ|ключі"}};
  },
  puzzle(){
    const sq = R(110, 110, 390, 390), kt = C(250, 85, 48, 32), kr = C(415, 250, 48, 32);
    const o = minus(union([sq, kt, kr]), [C(250, 415, 48, 32), C(85, 250, 48, 32)]);
    return {o, d:[], n:{en:"puzzle piece|jigsaw|puzzle", fi:"palapelin pala|palapeli", ru:"кусочек пазла|деталь пазла|пазл", uk:"шматочок пазла|деталь пазла|пазл"}};
  }
};
const EMO = {cathedral:"⛪", lighthouse:"🛟", windmill:"🌬", key:"🗝", puzzle:"🧩"};
let built = null;
function build(){
  if(built || !PC()) return built || [];
  built = [];
  Object.keys(SHAPES).forEach(k => { try{ const s = SHAPES[k](); built.push({e:EMO[k], w:500, h:500, o:flat(s.o), d:(s.d || []).map(flat), n:s.n, own:true}); }
    catch(e){ if(/^(localhost|127\.)/.test(location.hostname)) console.warn("KDSIL_EXTRA " + k, e); } });   /* one bad shape never stops the others */
  return built;
}
Object.defineProperty(root, "KDSIL_EXTRA", {get:build, configurable:true});
})(typeof window !== "undefined" ? window : globalThis);
