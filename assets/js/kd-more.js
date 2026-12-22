/* Karlo_design — more workshop products for the search and the editor (owner: «развивать свой мозг, точнее изделия»):
   STK.keyholder — a wall board (house / plain / cloud / key) with hooks standing in closed slots, nail holes, engraved picture;
   STK.frame     — a photo frame of three layers on toothpick dowels (front with the window, a U spacer the photo slides into, back),
                   on a foot (all three layers' tabs in one closed slot) or for the wall;
   STK.puzzle    — a jigsaw puzzle: real interlocking pieces (knobs cut by polygon booleans, neck ≥ 4 mm) in a tray (base + ring on
                   toothpicks), the picture the request names engraved across the pieces.
   Every part is a flat 3 mm plate (STM format: XY plates at pos z; YZ plates rot [0, -π/2, 0], local x = world z). */
(function(root){
"use strict";
if(!root.STM) return;
let t = 3;            /* the plywood thickness of the build running now (o.ply) */
const ply = f => o => { t = +(o && o.ply) || 3; try{ return f(o); } finally{ t = 3; } };
const PI = Math.PI, M = STM.mech, G = STM.geo, FP = M.FIT_PRESS, TH = M.TOOTHPICK_HOLE;
const PC = () => root.polygonClipping;
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circ = (x, y, r, n) => G.circle(x, y, r, n || Math.max(16, Math.ceil(r * 2.4)));
const big = mp => { let best = null, ba = -1; (mp || []).forEach(P => { const r = P[0].slice(0, -1), a = Math.abs(M.area(r)); if(a > ba){ ba = a; best = r; } }); return best; };
const U = (...rs) => big(rs.slice(1).reduce((a, r) => PC().union(a, [[r]]), [[rs[0]]]));
const D = (a, ...rs) => big(rs.reduce((x, r) => PC().difference(x, [[r]]), [[a]]));
const pick = (list, v) => list.includes(v) ? v : list[0];
/* an engraved picture: a silhouette (KDSil) h mm tall, centred on (cx, cy) */
function picture(e, cx, cy, h){
  if(!e || !root.KDSil || !KDSil.get) return null;
  const s = KDSil.get(e, h, 3); if(!s) return null;
  const mv = r => r.map(([x, y]) => [cx + x, cy - h / 2 + y]);
  return {k:"rings", rings:[mv(s.outer)].concat((s.det || []).map(mv)), lw:.5};
}

/* ---------- KEY HOLDER ---------- */
function keyholder(o){
  const type = pick(["house", "plain", "cloud", "key"], o.board), W = +o.W || 200, n = Math.max(2, Math.min(7, Math.round(+o.hooks || 4)));
  const H = Math.round(W * .45), parts = [], moves = {}, hy = 22;
  let outer;
  if(type === "house") outer = U(R(-W / 2, 0, W / 2, H), [[-W / 2 - 6, H - 2], [0, H + W * .32], [W / 2 + 6, H - 2]], R(W * .22, H, W * .22 + 16, H + W * .3));
  else if(type === "cloud") outer = U(R(-W / 2 + 18, 0, W / 2 - 18, H * .8), circ(-W / 2 + 26, H * .45, 26), circ(W / 2 - 26, H * .45, 26), circ(-W * .18, H * .78, H * .42), circ(W * .16, H * .82, H * .36), circ(W * .36, H * .62, H * .3));
  else if(type === "key") outer = U(circ(-W / 2 + H * .55, H * .55, H * .55, 48), R(-W / 2 + H * .9, H * .25, W / 2, H * .85));
  else outer = R(-W / 2, 0, W / 2, H);
  const xs = []; const x0 = type === "key" ? -W / 2 + H * 1.3 : -W / 2 + 24, x1 = W / 2 - 18;
  for(let i = 0; i < n; i++) xs.push(n === 1 ? 0 : x0 + (x1 - x0) * i / (n - 1));
  const holes = xs.map(x => R(x - t / 2 + FP, hy - 5 + FP, x + t / 2 - FP, hy + 5 - FP));
  /* two nail holes high up, keyhole-shaped so the board hangs and lifts off */
  const ny = type === "house" ? H + W * .12 : H - 14, nx = type === "house" ? [0] : [-W * .32, W * .32];
  nx.forEach(x => holes.push(U(circ(x, ny, 4.5, 24), R(x - 1.8, ny, x + 1.8, ny + 8), circ(x, ny + 8, 1.8, 16))));
  const marks = [];
  const pic = picture(o.sil || "🗝", type === "key" ? -W / 2 + H * .55 : 0, type === "key" ? H * .55 : H * .62 + (type === "house" ? 8 : 0), type === "key" ? H * .5 : H * .42);
  if(pic && !(type === "key")) marks.push(pic);
  if(type === "key") marks.push({k:"rings", rings:[circ(-W / 2 + H * .55, H * .55, H * .3, 40)], lw:.6});
  const board = {name:"board", outer, holes, t, pos:[0, 0, 0], mat:"wood", marks};
  if(o.text) board.engrave = {text:String(o.text).slice(0, 14), x:type === "key" ? W * .12 : 0, y:type === "key" ? H * .55 : H * .3 + 8, size:Math.min(14, H * .14)};
  parts.push(board);
  /* hooks: tab in the board's slot, a shoulder on the face, an arm and an upturned tip so keys stay on */
  xs.forEach((x, i) => parts.push({name:"hook " + (i + 1), outer:[[0, hy - 5], [t, hy - 5], [t, hy - 9], [t + 4, hy - 9], [t + 4, hy - 5], [t + 22, hy - 5], [t + 24, hy - 3], [t + 24, hy + 12], [t + 18, hy + 12], [t + 18, hy + 5],
    [t + 4, hy + 5], [t + 4, hy + 9], [t, hy + 9], [t, hy + 5], [0, hy + 5]], holes:[], t, pos:[x + t / 2, 0, 0], rot:[0, -PI / 2, 0], mat:"wood2", sharp:true}));
  return {parts, moves, extras:[], size:{w:W + 12, h:type === "house" ? H + W * .32 : H, d:t + 24}, cam:{}};
}

/* ---------- PHOTO FRAME ---------- */
const PHOTO = {"10x15":[100, 150], "13x18":[130, 180], "9x13":[90, 130], "sq":[100, 100]};
function frame(o){
  const ph = PHOTO[o.photo] || PHOTO["10x15"], land = o.orient === "land", pw = land ? ph[1] : ph[0], phh = land ? ph[0] : ph[1];
  const b = 18, W = pw + 2 * b, H = phh + 2 * b, style = pick(["plain", "arch", "wave", "scallop"], o.top), foot = o.hang !== "wall";
  const y0 = foot ? t : 0, top = y0 + H;
  const arch = (r, lo, cy) => [[-r, lo], [r, lo]].concat(Array.from({length:33}, (_, i) => [r * Math.cos(PI * i / 32), cy + r * Math.sin(PI * i / 32)]));
  let outer = R(-W / 2, y0, W / 2, top);
  if(style === "arch") outer = arch(W / 2, y0, top - W / 2);
  else if(style === "wave"){ const p = [[-W / 2, y0], [W / 2, y0], [W / 2, top - 8]]; for(let i = 0; i <= 24; i++){ const x = W / 2 - W * i / 24; p.push([x, top - 8 + 6 * Math.sin(i / 24 * PI * 4)]); } outer = p; }
  else if(style === "scallop"){ const k = Math.max(3, Math.round(W / 34)) | 1, r = W / k / 2; outer = U(R(-W / 2, y0, W / 2, top - r), ...Array.from({length:k}, (_, i) => circ(-W / 2 + r + i * 2 * r, top - r, r, 24))); }
  const wy0 = y0 + b, win = style === "arch" ? arch(pw / 2 - 4, wy0 + 4, wy0 + phh - pw / 2) : R(-pw / 2 + 4, wy0 + 4, pw / 2 - 4, wy0 + phh - 4);
  /* toothpick dowels in the border, the same spots in all three layers */
  const ty = style === "arch" ? Math.min(y0 + H * .7, top - W / 2 + .8 * Math.sqrt(4 * W - 56)) : y0 + H * .7;   /* under an arch the border ends lower */
  const tp = [[-W / 2 + b / 2, y0 + b / 2], [W / 2 - b / 2, y0 + b / 2], [-W / 2 + b / 2, ty], [W / 2 - b / 2, ty]].map(([x, y]) => circ(x, y, TH / 2, 12));
  const tabs = foot ? [[-W * .28, 16], [W * .28, 16]] : [];
  const tabbed = ring => { if(!foot) return ring; return U(ring, ...tabs.map(([x, w]) => R(x - w / 2, 0, x + w / 2, y0 + 1))); };
  const hy = Math.min(top, ...outer.filter(q => q[1] > y0 + H / 2 && Math.abs(q[0]) <= 9).map(q => q[1]));   /* the keyhole keeps 4 mm of wood under a wavy top */
  const parts = [];
  /* the spacer: a U open at the top, the photo slides in from above */
  const spacer = D(tabbed(outer), U(R(-pw / 2 - .5, wy0 - .5, pw / 2 + .5, top + 20)));
  parts.push({name:"back", outer:tabbed(outer), holes:tp.map(h => h.slice()).concat(foot ? [] : [U(circ(0, hy - 14, 4.5, 24), R(-1.8, hy - 14, 1.8, hy - 6), circ(0, hy - 6, 1.8, 16))]), t, pos:[0, 0, 0], mat:"wood"});
  parts.push({name:"spacer", outer:spacer, holes:tp.map(h => h.slice()), t, pos:[0, 0, t], mat:"wood"});
  parts.push({name:"front", outer:tabbed(outer), holes:[win].concat(tp.map(h => h.slice())), t, pos:[0, 0, 2 * t], mat:"wood",
    marks:[{k:"rings", rings:[style === "arch" ? win.map(([x, y]) => [x * (pw + 10) / (pw - 8), wy0 + (y - wy0) * 1]) : R(-pw / 2 - 5, wy0 - 5, pw / 2 + 5, wy0 + phh + 5)], lw:.6}]});
  if(o.text) parts[2].engrave = {text:String(o.text).slice(0, 14), x:0, y:y0 + b / 2, size:Math.min(10, b * .5)};
  if(foot){
    const fd = Math.max(56, H * .38), z0 = -fd / 2 + 1.5 * t, slots = tabs.map(([x, w]) => R(x - w / 2 + FP, -(3 * t - FP), x + w / 2 - FP, -FP));
    parts.push({name:"foot", outer:R(-W / 2, -(z0 + fd), W / 2, -z0), holes:slots, t, pos:[0, 0, 0], rot:[-PI / 2, 0, 0], mat:"wood2"});
  }
  return {parts, moves:{}, extras:[], size:{w:W, h:top, d:foot ? Math.max(56, H * .38) : 3 * t}, cam:{}};
}

/* ---------- JIGSAW PUZZLE ---------- */
const GRID = {"2x2":[2, 2], "3x3":[3, 3], "4x3":[4, 3], "4x4":[4, 4], "5x4":[5, 4]};
function puzzle(o){
  const [cols, rows] = GRID[o.grid] || GRID["4x3"], W0 = Math.min(+o.W || 180, 264), cell = Math.max(35, Math.min(W0 / cols, 264 / rows)), W = cell * cols, H = cell * rows;      /* the tray fits the 300×300 sheet */
  let seed = 7 + cols * 13 + rows * 31 + Math.round(W); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /* a knob on an edge: a circle on a neck, pointing ±; the same shape is added to one piece and cut from its neighbour */
  const knob = (x, y, dir, vertical) => { const r = cell * .15, neck = Math.max(5, cell * .14), off = cell * .2;
    const c = vertical ? [x + dir * off, y] : [x, y + dir * off];
    const nk = vertical ? R(Math.min(x, x + dir * off), y - neck / 2, Math.max(x, x + dir * off), y + neck / 2) : R(x - neck / 2, Math.min(y, y + dir * off), x + neck / 2, Math.max(y, y + dir * off));
    return U(circ(c[0], c[1], r, 32), nk); };
  const x0 = -W / 2, y0 = 0, V = [], Hz = [];
  for(let r = 0; r < rows; r++) for(let c = 1; c < cols; c++) V.push({c, r, dir:rnd() < .5 ? 1 : -1, j:(rnd() - .5) * cell * .12});
  for(let r = 1; r < rows; r++) for(let c = 0; c < cols; c++) Hz.push({c, r, dir:rnd() < .5 ? 1 : -1, j:(rnd() - .5) * cell * .12});
  const pieces = [];
  for(let r = 0; r < rows; r++) for(let c = 0; c < cols; c++){
    let p = R(x0 + c * cell, y0 + r * cell, x0 + (c + 1) * cell, y0 + (r + 1) * cell); const add = [], sub = [];
    V.forEach(e => { if(e.r !== r) return; const k = knob(x0 + e.c * cell, y0 + (r + .5) * cell + e.j, e.dir, true);
      if(e.c === c + 1) (e.dir > 0 ? add : sub).push(k); if(e.c === c) (e.dir > 0 ? sub : add).push(k); });
    Hz.forEach(e => { if(e.c !== c) return; const k = knob(x0 + (c + .5) * cell + e.j, y0 + e.r * cell, e.dir, false);
      if(e.r === r + 1) (e.dir > 0 ? add : sub).push(k); if(e.r === r) (e.dir > 0 ? sub : add).push(k); });
    if(add.length) p = U(p, ...add); if(sub.length) p = D(p, ...sub);
    pieces.push({r, c, p});
  }
  const parts = [], m = 12, TW = W + 2 * m, TH2 = H + 2 * m, tray = o.tray !== "plain";
  /* the picture across the pieces: each piece engraves its share of the outline */
  const pic = picture(o.sil || "⭐", 0, H / 2, Math.min(W, H) * .8);
  pieces.forEach(({r, c, p}) => {
    const marks = [];
    if(pic) pic.rings.forEach(ring => { try{ PC().intersection([[ring.concat([ring[0]])]], [[p.concat([p[0]])]]).forEach(P => marks.push(P[0].slice(0, -1))); }catch(e){} });
    parts.push({name:`piece ${r + 1}-${c + 1}`, outer:p, holes:[], t, pos:[0, tray ? 0 : 0, tray ? t : 0], mat:(r + c) % 2 ? "wood" : "wood2", sharp:true, marks:marks.length ? [{k:"rings", rings:marks, lw:.5}] : undefined});
  });
  if(tray){
    const tp = [[-TW / 2 + m / 2, m / 2], [TW / 2 - m / 2, m / 2], [-TW / 2 + m / 2, TH2 - m / 2], [TW / 2 - m / 2, TH2 - m / 2]].map(([x, y]) => circ(x, y - m, TH / 2, 12));
    const base = R(-TW / 2, -m, TW / 2, H + m);
    parts.push({name:"tray base", outer:base, holes:tp.map(h => h.slice()), t, pos:[0, 0, 0], mat:"wood"});
    parts.push({name:"tray ring", outer:base, holes:[R(-W / 2 - .4, -.4, W / 2 + .4, H + .4)].concat(tp.map(h => h.slice())), t, pos:[0, 0, t], mat:"wood"});
  }
  /* the puzzle lies flat: turn the whole model so the plates are horizontal */
  parts.forEach(q => { q.rot = [-PI / 2, 0, 0]; q.pos = [0, q.pos[2], 0]; q.outer = q.outer.map(([x, y]) => [x, y - H / 2 - (tray ? 0 : 0)]); q.holes = (q.holes || []).map(h => h.map(([x, y]) => [x, y - H / 2]));
    if(q.marks) q.marks.forEach(mk => { mk.rings = mk.rings.map(rg => rg.map(([x, y]) => [x, y - H / 2])); }); });
  return {parts, moves:{}, extras:[], size:{w:tray ? TW : W, h:tray ? 2 * t : t, d:tray ? TH2 : H}, cam:{}, pieces:pieces.length};
}

root.STK = Object.assign(root.STK || {}, {keyholder:ply(keyholder), frame:ply(frame), puzzle:ply(puzzle)});
Object.assign(STM.KINDS, {
  keyholder:{board:["house", "plain", "cloud", "key"], W:[140, 280, 200, 10], hooks:[2, 7, 4, 1]},
  frame:{photo:["10x15", "13x18", "9x13", "sq"], top:["plain", "arch", "wave", "scallop"], orient:["port", "land"], hang:["stand", "wall"]},
  puzzle:{grid:["4x3", "3x3", "2x2", "4x4", "5x4"], W:[120, 260, 180, 10], tray:["tray", "plain"]}
});
root.STUDIO_OPT = Object.assign(root.STUDIO_OPT || {}, {photo:"ph_", orient:"or_", grid:"gr_", board:"kt_", hang:"ft_", top:"fs_", tray:"pt_"});
const DICT = {
  en:{k_keyholder:"Key holder", k_keyholder_d:"A wall board with hooks standing in closed slots — no glue; two keyhole nail holes", k_frame:"Photo frame", k_frame_d:"Three layers on toothpick dowels: the photo slides in from the top; on a foot or for the wall",
    k_puzzle:"Puzzle", k_puzzle_d:"Real interlocking pieces with the picture engraved across them, in a tray", w_keyholder:"Key holder", w_frame:"Photo frame", w_puzzle:"Puzzle",
    o_keyholder_board:"Shape", o_hooks:"Hooks", o_frame_hang:"Stands", o_photo:"Photo", o_frame_top:"Top", o_orient:"Orientation", o_grid:"Pieces", o_tray:"Tray",
    kt_house:"House", kt_plain:"Plain", kt_cloud:"Cloud", kt_key:"Key", ft_stand:"On a foot", ft_wall:"On the wall", ph_sq:"Square 10×10", "ph_10x15":"10×15", "ph_13x18":"13×18", "ph_9x13":"9×13",
    fs_plain:"Straight", fs_arch:"Arch", fs_wave:"Wave", fs_scallop:"Scallops", or_port:"Portrait", or_land:"Landscape", "gr_2x2":"4 pieces", "gr_3x3":"9 pieces", "gr_4x3":"12 pieces", "gr_4x4":"16 pieces", "gr_5x4":"20 pieces", pt_tray:"In a tray", pt_plain:"Pieces only"},
  fi:{k_keyholder:"Avainteline", k_keyholder_d:"Seinälevy, jonka koukut seisovat suljetuissa urissa — ei liimaa; kaksi avaimenreikää nauloille", k_frame:"Valokuvakehys", k_frame_d:"Kolme kerrosta hammastikkutapeilla: kuva liukuu sisään ylhäältä; jalalla tai seinälle",
    k_puzzle:"Palapeli", k_puzzle_d:"Oikeat lukittuvat palat, kuva kaiverrettu niiden yli, rasiassa", w_keyholder:"Avainteline", w_frame:"Kehys", w_puzzle:"Palapeli",
    o_keyholder_board:"Muoto", o_hooks:"Koukut", o_frame_hang:"Seisoo", o_photo:"Kuva", o_frame_top:"Yläreuna", o_orient:"Suunta", o_grid:"Palat", o_tray:"Rasia",
    kt_house:"Talo", kt_plain:"Suora", kt_cloud:"Pilvi", kt_key:"Avain", ft_stand:"Jalalla", ft_wall:"Seinälle", ph_sq:"Neliö 10×10", "ph_10x15":"10×15", "ph_13x18":"13×18", "ph_9x13":"9×13",
    fs_plain:"Suora", fs_arch:"Kaari", fs_wave:"Aalto", fs_scallop:"Kaaret", or_port:"Pysty", or_land:"Vaaka", "gr_2x2":"4 palaa", "gr_3x3":"9 palaa", "gr_4x3":"12 palaa", "gr_4x4":"16 palaa", "gr_5x4":"20 palaa", pt_tray:"Rasiassa", pt_plain:"Vain palat"},
  ru:{k_keyholder:"Ключница", k_keyholder_d:"Настенная доска с крючками в закрытых пазах — без клея; два отверстия-«замочные скважины» для гвоздей", k_frame:"Фоторамка", k_frame_d:"Три слоя на зубочистках: фото вставляется сверху; на подставке или на стену",
    k_puzzle:"Пазл", k_puzzle_d:"Настоящие сцепляющиеся детали, картинка выгравирована поверх них, в рамке-лотке", w_keyholder:"Ключница", w_frame:"Фоторамка", w_puzzle:"Пазл",
    o_keyholder_board:"Форма", o_hooks:"Крючков", o_frame_hang:"Ставится", o_photo:"Фото", o_frame_top:"Верх", o_orient:"Положение", o_grid:"Деталей", o_tray:"Лоток",
    kt_house:"Домик", kt_plain:"Прямая", kt_cloud:"Облако", kt_key:"Ключ", ft_stand:"На подставке", ft_wall:"На стену", ph_sq:"Квадрат 10×10", "ph_10x15":"10×15", "ph_13x18":"13×18", "ph_9x13":"9×13",
    fs_plain:"Прямой", fs_arch:"Арка", fs_wave:"Волна", fs_scallop:"Фестоны", or_port:"Вертикально", or_land:"Горизонтально", "gr_2x2":"4 детали", "gr_3x3":"9 деталей", "gr_4x3":"12 деталей", "gr_4x4":"16 деталей", "gr_5x4":"20 деталей", pt_tray:"В лотке", pt_plain:"Только детали"},
  uk:{k_keyholder:"Ключниця", k_keyholder_d:"Настінна дошка з гачками в закритих пазах — без клею; два отвори-«замкові шпарини» для цвяхів", k_frame:"Фоторамка", k_frame_d:"Три шари на зубочистках: фото вставляється згори; на підставці або на стіну",
    k_puzzle:"Пазл", k_puzzle_d:"Справжні деталі, що зчіплюються, малюнок вигравійовано поверх них, у лотку", w_keyholder:"Ключниця", w_frame:"Фоторамка", w_puzzle:"Пазл",
    o_keyholder_board:"Форма", o_hooks:"Гачків", o_frame_hang:"Ставиться", o_photo:"Фото", o_frame_top:"Верх", o_orient:"Положення", o_grid:"Деталей", o_tray:"Лоток",
    kt_house:"Будиночок", kt_plain:"Пряма", kt_cloud:"Хмара", kt_key:"Ключ", ft_stand:"На підставці", ft_wall:"На стіну", ph_sq:"Квадрат 10×10", "ph_10x15":"10×15", "ph_13x18":"13×18", "ph_9x13":"9×13",
    fs_plain:"Прямий", fs_arch:"Арка", fs_wave:"Хвиля", fs_scallop:"Фестони", or_port:"Вертикально", or_land:"Горизонтально", "gr_2x2":"4 деталі", "gr_3x3":"9 деталей", "gr_4x3":"12 деталей", "gr_4x4":"16 деталей", "gr_5x4":"20 деталей", pt_tray:"У лотку", pt_plain:"Лише деталі"}
};
root.STUDIO_DICT = root.STUDIO_DICT || {};
for(const l in DICT) root.STUDIO_DICT[l] = Object.assign(root.STUDIO_DICT[l] || {}, DICT[l]);

/* ---------- ten versions each in the design search ---------- */
const reg = () => {
  const V = root.KDV; if(!V || reg.done) return; reg.done = true;
  const each = V.each, MM = V.MM, d = (l, k) => (DICT[l] || DICT.en)[k] || DICT.en[k] || k;
  const PL = l => ({en:"plywood 3 mm, no glue", fi:"vaneri 3 mm, ei liimaa", ru:"фанера 3 мм, без клея", uk:"фанера 3 мм, без клею"})[l];
  const item = (kind, p, name) => { const params = Object.assign(STM.defaults(kind), p); let m = null;
    try{ m = STM.build(kind, Object.assign({}, params, {lang:"en"})); }catch(e){ return null; }
    if(!m || !m.parts.length) return null;
    const sz = [m.size.w, m.size.d, m.size.h].map(Math.round);
    return {go:"kit", kind, params, key:"kit:" + kind + ":" + JSON.stringify(p), name,
      specs:[each(l => ({en:`${m.parts.length} parts`, fi:`${m.parts.length} osaa`, ru:`деталей: ${m.parts.length}`, uk:`деталей: ${m.parts.length}`})[l]), each(l => `${sz.join("×")} ${MM(l)}`), each(PL)]}; };
  const ten = list => { const out = [], seen = new Set(); list.forEach(x => { if(x && out.length < 10 && !seen.has(x.key)){ seen.add(x.key); out.push(x); } }); return out; };
  const silOf = I => ((I.sil || [])[0] || {}).e;
  V.add("keyholder", (I, r, page) => { const s = silOf(I); const L = [];
    ["house", "plain", "cloud", "key"].forEach((ty, i) => [4, 5, 3].forEach((h, j) => L.push({board:ty, hooks:h, W:[200, 240, 170][(i + j + page) % 3], sil:s || ["🗝", "🏠", "🔑"][j % 3]})));
    return ten((page ? V.shuffle(L, r) : L.filter((x, i) => i % 3 === 0).concat(L.filter((x, i) => i % 3 !== 0))).map(p => item("keyholder", p, each(l => `${d(l, "kt_" + p.board)} · ${d(l, "k_keyholder")} · ${p.hooks}`)))); });
  V.add("frame", (I, r, page) => { const L = [];
    ["plain", "arch", "wave", "scallop"].forEach(st => ["10x15", "13x18", "sq"].forEach(ph => ["stand", "wall"].forEach(ty => L.push({top:st, photo:ph, hang:ty, orient:"port"}))));
    L.splice(3, 0, {top:"plain", photo:"10x15", hang:"stand", orient:"land"});
    const pickL = page ? V.shuffle(L, r) : [L[0], L[7], L[13], L[19], L[3], L[2], L[8], L[14], L[20], L[24]].filter(Boolean);
    return ten(pickL.map(p => item("frame", p, each(l => `${d(l, "fs_" + p.top)} · ${d(l, "k_frame")} ${d(l, "ph_" + p.photo)}${p.orient === "land" ? " · " + d(l, "or_land") : ""} · ${d(l, "ft_" + p.hang)}`)))); });
  V.add("puzzle", (I, r, page) => { const sil = (I.sil || []).map(x => x.e), pics = sil.length ? sil : ["⭐", "🐱", "🚀", "🦊", "🌳", "🐘"]; const L = [];
    ["4x3", "3x3", "2x2", "4x4", "5x4"].forEach((g, i) => pics.slice(0, 3).forEach((e, j) => L.push({grid:g, sil:e, W:[180, 160, 200][(i + j) % 3], tray:(i + j) % 4 === 3 ? "plain" : "tray"})));
    const names = e => { const s = KDSil.list().find(x => x.e === e); return s ? each(l => { const n = String((s.n || {})[l] || s.n.en || "").split("|")[0]; return n.charAt(0).toUpperCase() + n.slice(1); }) : each(() => ""); };
    return ten((page ? V.shuffle(L, r) : L).map(p => { const nm = names(p.sil); return item("puzzle", p, each(l => `${d(l, "k_puzzle")} «${nm[l]}» · ${d(l, "gr_" + p.grid)}`)); })); });
};
reg(); root.document && root.document.addEventListener("DOMContentLoaded", reg);
})(typeof window !== "undefined" ? window : globalThis);
