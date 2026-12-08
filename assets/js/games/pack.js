/* Karlo_design — «Plywood packing» (game-pack.html).
   A 300×300 plywood sheet as a 10×10 grid (30 mm cells). Three parts wait below; drag one onto the sheet (or tap it,
   then tap a cell). A full row or column is cut out by the laser and gives points. The round ends when no part fits,
   or after 2 minutes. Keyboard: 1 · 2 · 3 choose a part, arrows move it, Enter places it. */
(() => {
"use strict";
const T = {
en:{kick:"Karlo · Game",h1:"Plywood <em>packing</em>",lead:"Every millimetre of plywood counts in our workshop. Fit the parts on the sheet so that nothing is wasted.",
  r1:"Drag a part onto the sheet — or tap it, then tap a cell.",r2:"A full row or column is cut out by the laser: points!",
  r3:"Several lines at once give a bonus.",r4:"The round ends when no part fits, or after 2 minutes. Keyboard: 1 · 2 · 3, arrows, Enter.",
  help:"Tip: keep a 3-cell gap free for the long parts.",line:"Cut! +{n}",nofit:"No room left"},
fi:{kick:"Karlo · Peli",h1:"Vanerin <em>pakkaus</em>",lead:"Työpajassamme jokainen vanerin millimetri on tärkeä. Sovita osat levylle niin, ettei mitään mene hukkaan.",
  r1:"Vedä osa levylle — tai napauta sitä ja sitten ruutua.",r2:"Täysi rivi tai sarake leikataan laserilla irti: pisteitä!",
  r3:"Monta riviä kerralla antaa bonuksen.",r4:"Kierros päättyy, kun mikään osa ei mahdu, tai 2 minuutin jälkeen. Näppäimistö: 1 · 2 · 3, nuolet, Enter.",
  help:"Vinkki: jätä 3 ruudun rako pitkille osille.",line:"Leikattu! +{n}",nofit:"Tila loppui"},
ru:{kick:"Karlo · Игра",h1:"Раскрой <em>фанеры</em>",lead:"В нашей мастерской каждый миллиметр фанеры на счету. Разложи детали на листе так, чтобы ничего не пропало.",
  r1:"Перетащи деталь на лист — или нажми на неё, потом на клетку.",r2:"Полный ряд или столбец вырезает лазер: очки!",
  r3:"Несколько линий сразу — бонус.",r4:"Раунд кончается, когда ни одна деталь не влезает, или через 2 минуты. Клавиатура: 1 · 2 · 3, стрелки, Enter.",
  help:"Совет: оставляй свободную полосу в 3 клетки для длинных деталей.",line:"Вырезано! +{n}",nofit:"Места нет"},
uk:{kick:"Karlo · Гра",h1:"Розкрій <em>фанери</em>",lead:"У нашій майстерні кожен міліметр фанери на рахунку. Розклади деталі на аркуші так, щоб нічого не пропало.",
  r1:"Перетягни деталь на аркуш — або натисни на неї, потім на клітинку.",r2:"Повний ряд або стовпчик вирізає лазер: очки!",
  r3:"Кілька ліній одразу — бонус.",r4:"Раунд закінчується, коли жодна деталь не влазить, або через 2 хвилини. Клавіатура: 1 · 2 · 3, стрілки, Enter.",
  help:"Порада: залишай вільну смугу в 3 клітинки для довгих деталей.",line:"Вирізано! +{n}",nofit:"Місця немає"}
};
const N = 10;
/* the parts (cells as [col,row]) */
const KINDS = [
  [[0,0]], [[0,0],[1,0]], [[0,0],[0,1]], [[0,0],[1,0],[2,0]], [[0,0],[0,1],[0,2]],
  [[0,0],[1,0],[0,1],[1,1]], [[0,0],[1,0],[2,0],[3,0]], [[0,0],[0,1],[0,2],[0,3]],
  [[0,0],[0,1],[1,1]], [[1,0],[0,1],[1,1]], [[0,0],[1,0],[0,1]], [[0,0],[1,0],[1,1]],
  [[0,0],[0,1],[0,2],[1,2]], [[0,0],[1,0],[2,0],[1,1]], [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]],
  [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]], [[1,0],[0,1],[1,1],[2,1],[1,2]]
];
const TONES = ["#c99a5e", "#b98549", "#d6ad73", "#a8743d", "#cfa067", "#bb8a52"];
const G = {id:"pack", time:120};
let A, grid, tray = [], sel = -1, drag = null, cur = {c:3, r:3}, cs = 30, gx = 0, gy = 0, ty = 0, flashes = [], combo = 0, dead = false, placedT = 0;
const ext = p => ({w:Math.max(...p.cells.map(c => c[0])) + 1, h:Math.max(...p.cells.map(c => c[1])) + 1});
const fits = (p, c, r) => p.cells.every(([x, y]) => { const X = c + x, Y = r + y; return X >= 0 && Y >= 0 && X < N && Y < N && !grid[Y][X]; });
const anyFit = p => { for(let r = 0; r < N; r++) for(let c = 0; c < N; c++) if(fits(p, c, r)) return true; return false; };
function deal(){
  tray = [0, 1, 2].map(() => { const k = Math.floor(Math.random() * KINDS.length); return {cells:KINDS[k], tone:TONES[Math.floor(Math.random() * TONES.length)], used:false}; });
}
G.resize = (W, H) => {
  cs = Math.floor(Math.min(W * .9 / N, H * .66 / N));
  gx = Math.round((W - cs * N) / 2); gy = Math.round(Math.min(W, H) * .045); ty = gy + cs * N + Math.max(12, cs * .5);
};
/* tray slot centres and the small scale of the parts in the tray */
const slot = i => ({x:A.W * (i + .5) / 3, y:ty + (A.H - ty) / 2});
const ts = () => Math.min(cs * .62, (A.H - ty) / 4.4, A.W / 3 / 4.6);
function cellAt(x, y, p, lift){
  /* the part's top-left cell under the pointer, the part centred on the finger and lifted on touch */
  const e = ext(p); return {c:Math.round((x - gx) / cs - e.w / 2), r:Math.round((y - lift - gy) / cs - e.h / 2)};
}
G.init = api => {
  A = api; const c = A.cv; c.tabIndex = 0;
  const pos = e => { const r = c.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; };
  c.addEventListener("pointerdown", e => {
    if(!A.S.on || dead) return; const q = pos(e);
    if(q.y > ty - cs * .2){
      const i = Math.max(0, Math.min(2, Math.floor(q.x / (A.W / 3))));
      if(tray[i] && !tray[i].used){ c.setPointerCapture(e.pointerId); drag = {i, x:q.x, y:q.y, lift:e.pointerType === "touch" ? cs * 1.6 : 0, moved:false, sx:q.x, sy:q.y}; sel = i; A.SND.tick(); A.buzz(8); }
    }else if(sel >= 0 && tray[sel] && !tray[sel].used){
      const p = tray[sel], e2 = ext(p), at = {c:Math.floor((q.x - gx) / cs) - Math.floor((e2.w - 1) / 2), r:Math.floor((q.y - gy) / cs) - Math.floor((e2.h - 1) / 2)};
      place(sel, at.c, at.r);
    }
  });
  c.addEventListener("pointermove", e => { if(!drag) return; const q = pos(e); drag.x = q.x; drag.y = q.y; if(Math.hypot(q.x - drag.sx, q.y - drag.sy) > 8) drag.moved = true; });
  const up = () => {
    if(!drag) return; const d = drag; drag = null;
    if(d.moved){ const at = cellAt(d.x, d.y, tray[d.i], d.lift); if(!place(d.i, at.c, at.r)){ A.SND.bad(); A.buzz(20); } }
  };
  c.addEventListener("pointerup", up); c.addEventListener("pointercancel", () => { drag = null; });
};
function place(i, c, r){
  const p = tray[i]; if(!p || p.used || !fits(p, c, r)) return false;
  p.cells.forEach(([x, y]) => { grid[r + y][c + x] = {tone:p.tone, t:0}; });
  p.used = true; sel = -1; placedT = .15;
  A.add(p.cells.length); A.SND.knock(); A.buzz(10);
  /* full rows and columns: the laser cuts them out */
  const rows = [], cols = [];
  for(let k = 0; k < N; k++){ if(grid[k].every(Boolean)) rows.push(k); if(grid.every(row => row[k])) cols.push(k); }
  const lines = rows.length + cols.length;
  if(lines){
    combo++;
    rows.forEach(k => { for(let x = 0; x < N; x++) grid[k][x] = null; flashes.push({row:k, t:0}); });
    cols.forEach(k => { for(let y = 0; y < N; y++) grid[y][k] = null; flashes.push({col:k, t:0}); });
    const pts = lines * 10 * lines + (combo > 1 ? combo * 5 : 0);
    A.add(pts); A.float(A.W / 2, gy + cs * N / 2, KD.t("line").replace("{n}", pts));
    A.SND.laser(); setTimeout(() => A.SND.good(lines + combo), 90); if(lines > 1) setTimeout(A.SND.win, 200);
    A.buzz(lines > 1 ? 45 : 25); A.shake();
  }else combo = 0;
  if(tray.every(t => t.used)) deal();
  const left = tray.filter(t => !t.used);
  if(!left.some(anyFit)){ dead = true; A.SND.bad(); A.float(A.W / 2, gy + cs * N / 2, KD.t("nofit"), "bad"); setTimeout(() => { dead = false; A.over(); }, 900); }
  else if(sel < 0){ const j = tray.findIndex(t => !t.used); sel = -1; cur = {c:Math.min(cur.c, N - 1), r:Math.min(cur.r, N - 1)}; if(j < 0) sel = -1; }
  return true;
}
G.begin = () => { grid = Array.from({length:N}, () => Array(N).fill(null)); deal(); sel = -1; drag = null; flashes = []; combo = 0; dead = false; cur = {c:3, r:3}; };
G.tick = dt => { flashes.forEach(f => f.t += dt); flashes = flashes.filter(f => f.t < .5); placedT = Math.max(0, placedT - dt); G.draw(); };
G.key = (e, down) => {
  if(!down) return ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter", " "].includes(e.key);
  if(["1", "2", "3"].includes(e.key)){ const i = +e.key - 1; if(tray[i] && !tray[i].used){ sel = i; A.SND.tick(); } return true; }
  const mv = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[e.key];
  if(mv){ if(sel < 0) sel = tray.findIndex(t => !t.used); cur = {c:Math.max(0, Math.min(N - 1, cur.c + mv[0])), r:Math.max(0, Math.min(N - 1, cur.r + mv[1]))}; return true; }
  if(e.key === "Enter" || e.key === " "){ if(sel < 0) sel = tray.findIndex(t => !t.used); else if(!place(sel, cur.c, cur.r)){ A.SND.bad(); A.buzz(20); } return true; }
  return false;
};
G.end = () => { drag = null; sel = -1; };
/* one wooden cell with a bevel and grain */
function cell(g, x, y, s, tone, a){
  g.globalAlpha = a == null ? 1 : a;
  g.fillStyle = tone; g.fillRect(x + 1, y + 1, s - 2, s - 2);
  g.fillStyle = "rgba(255,240,210,.28)"; g.fillRect(x + 1, y + 1, s - 2, Math.max(2, s * .12));
  g.fillStyle = "rgba(60,30,10,.28)"; g.fillRect(x + 1, y + s - 1 - Math.max(2, s * .1), s - 2, Math.max(2, s * .1));
  g.strokeStyle = "rgba(90,50,20,.25)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x + s * .2, y + s * .45); g.quadraticCurveTo(x + s * .5, y + s * .3, x + s * .8, y + s * .5); g.stroke();
  g.strokeStyle = "#3a2312"; g.lineWidth = 1.2; g.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
  g.globalAlpha = 1;
}
function piece(g, p, x, y, s, a){ p.cells.forEach(([cx, cy]) => cell(g, x + cx * s, y + cy * s, s, p.tone, a)); }
G.draw = () => {
  if(!A || !A.W) return; const g = A.g, W = A.W, H = A.H;
  g.clearRect(0, 0, W, H);
  if(!grid) grid = Array.from({length:N}, () => Array(N).fill(null));
  if(!tray.length) deal();
  /* the sheet */
  g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 20; g.shadowOffsetY = 8;
  g.fillStyle = "#2a2018"; g.fillRect(gx - 6, gy - 6, cs * N + 12, cs * N + 12); g.restore();
  for(let r = 0; r < N; r++) for(let c = 0; c < N; c++){
    const x = gx + c * cs, y = gy + r * cs;
    if(grid[r][c]) cell(g, x, y, cs, grid[r][c].tone);
    else{ g.fillStyle = (r + c) % 2 ? "#2f251c" : "#33281e"; g.fillRect(x, y, cs, cs); }
  }
  g.strokeStyle = "rgba(214,167,74,.12)"; g.lineWidth = 1; g.beginPath();
  for(let k = 0; k <= N; k++){ g.moveTo(gx + k * cs, gy); g.lineTo(gx + k * cs, gy + cs * N); g.moveTo(gx, gy + k * cs); g.lineTo(gx + cs * N, gy + k * cs); } g.stroke();
  /* the ghost of the part where it would land */
  let ghost = null;
  if(drag && drag.moved){ const p = tray[drag.i], at = cellAt(drag.x, drag.y, p, drag.lift); ghost = {p, at}; }
  else if(A.S.on && sel >= 0 && tray[sel] && !tray[sel].used && document.activeElement === A.cv && !matchMedia("(pointer:coarse)").matches) ghost = {p:tray[sel], at:cur};
  if(ghost){
    const ok = fits(ghost.p, ghost.at.c, ghost.at.r);
    ghost.p.cells.forEach(([x, y]) => { const X = ghost.at.c + x, Y = ghost.at.r + y; if(X < 0 || Y < 0 || X >= N || Y >= N) return;
      g.fillStyle = ok ? "rgba(217,164,65,.38)" : "rgba(220,80,60,.3)"; g.fillRect(gx + X * cs + 1, gy + Y * cs + 1, cs - 2, cs - 2); });
  }
  /* laser lines that just cut */
  g.globalCompositeOperation = "lighter";
  flashes.forEach(f => { const k = 1 - f.t / .5; g.fillStyle = `rgba(255,${120 + k * 100},60,${k * .8})`;
    if(f.row != null) g.fillRect(gx, gy + f.row * cs + cs * (.5 - k * .5), cs * N, cs * k);
    else g.fillRect(gx + f.col * cs + cs * (.5 - k * .5), gy, cs * k, cs * N);
    g.fillStyle = `rgba(255,255,230,${k})`;
    if(f.row != null) g.fillRect(gx, gy + f.row * cs + cs / 2 - 1, cs * N, 2); else g.fillRect(gx + f.col * cs + cs / 2 - 1, gy, 2, cs * N); });
  g.globalCompositeOperation = "source-over";
  /* the tray */
  const s = ts();
  tray.forEach((p, i) => {
    const o = slot(i);
    if(i === sel && !p.used){ g.fillStyle = "rgba(217,164,65,.14)"; g.strokeStyle = "rgba(217,164,65,.7)"; g.lineWidth = 1.5;
      const w = A.W / 3 - 14, h = A.H - ty - 10; g.beginPath(); g.roundRect ? g.roundRect(o.x - w / 2, ty + 2, w, h, 14) : g.rect(o.x - w / 2, ty + 2, w, h); g.fill(); g.stroke(); }
    g.fillStyle = "rgba(245,241,233,.35)"; g.font = `600 ${Math.max(10, s * .5)}px Manrope, sans-serif`; g.textAlign = "left"; g.fillText(String(i + 1), o.x - A.W / 6 + 12, ty + Math.max(16, s * .8));
    if(p.used || (drag && drag.i === i && drag.moved)) return;
    const e = ext(p), fit = !A.S.on || anyFit(p);
    piece(g, p, o.x - e.w * s / 2, o.y - e.h * s / 2, s, fit ? 1 : .35);
  });
  /* the part in the hand */
  if(drag && drag.moved){ const p = tray[drag.i], e = ext(p); g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 16; g.shadowOffsetY = 10;
    piece(g, p, drag.x - e.w * cs / 2, drag.y - drag.lift - e.h * cs / 2, cs, .92); g.restore(); }
};
document.addEventListener("DOMContentLoaded", () => KDArcade.start(T, G));
})();
