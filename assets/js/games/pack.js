/* Karlo_design — «Plywood packing» / «Раскрой фанеры» (game-pack.html).
   A falling-parts puzzle on a plywood sheet 300 mm wide: 10 columns (30 mm cells) × 16 rows. Laser-cut parts fall
   from the laser head; move and turn them; a full row is cut off by the laser (sweep + sawdust), several rows at once
   give a bonus; the speed grows with rows and time; the round ends when a new part has no room.
   Controls: the on-screen joystick (drag ←/→ moves with repeat, drag ↓ = faster, flick ↓ = drop, tap = turn),
   the ⟳ and ⤓ buttons, keyboard ← → ↓, ↑/X turn, Z turn back, Space drop, Esc pause. */
(() => {
"use strict";
const T = {
en:{kick:"Karlo · Game",h1:"Plywood <em>packing</em>",lead:"Laser-cut parts fall onto a plywood sheet 300 mm wide. Stack them tight — every full row goes to the laser.",
  r1:"Parts fall onto the sheet. Joystick left/right moves the part, down speeds it up, a quick flick down drops it at once.",
  r2:"Tap the joystick or the ⟳ button to turn the part.",r3:"A full row is cut off by the laser: points! Several rows at once give a bonus.",
  r4:"The speed grows over time. The round ends when a new part has no room. Keyboard: ← → ↓, ↑ turn, Space drop, Esc pause.",
  help:"Tip: watch the next part and leave a gap for the long plank.",line:"Cut! +{n}",bonus:"{n} rows at once — bonus!",nofit:"The sheet is full",
  next:"Next",lines:"Rows",lvl:"Level",lvlup:"Level {n}",rot:"Turn the part",drop:"Drop the part",pz:"Pause",cv:"Plywood sheet with falling parts"},
fi:{kick:"Karlo · Peli",h1:"Vanerin <em>pakkaus</em>",lead:"Laserilla leikatut osat putoavat 300 mm leveälle vanerilevylle. Pinoa ne tiiviisti — jokainen täysi rivi menee laserille.",
  r1:"Osat putoavat levylle. Ohjain vasemmalle/oikealle liikuttaa osaa, alas nopeuttaa, nopea veto alas pudottaa heti.",
  r2:"Napauta ohjainta tai ⟳-painiketta kääntääksesi osaa.",r3:"Täyden rivin laser leikkaa irti: pisteitä! Monta riviä kerralla antaa bonuksen.",
  r4:"Vauhti kasvaa ajan myötä. Kierros päättyy, kun uudelle osalle ei ole tilaa. Näppäimistö: ← → ↓, ↑ käännä, välilyönti pudota, Esc tauko.",
  help:"Vinkki: katso seuraavaa osaa ja jätä rako pitkälle lankulle.",line:"Leikattu! +{n}",bonus:"{n} riviä kerralla — bonus!",nofit:"Levy on täynnä",
  next:"Seuraava",lines:"Rivit",lvl:"Taso",lvlup:"Taso {n}",rot:"Käännä osaa",drop:"Pudota osa",pz:"Tauko",cv:"Vanerilevy ja putoavat osat"},
ru:{kick:"Karlo · Игра",h1:"Раскрой <em>фанеры</em>",lead:"Вырезанные лазером детали падают на лист фанеры шириной 300 мм. Укладывай их плотно — каждый полный ряд забирает лазер.",
  r1:"Детали падают на лист. Джойстик влево/вправо двигает деталь, вниз — ускоряет, быстрый взмах вниз — роняет сразу.",
  r2:"Нажми на джойстик или кнопку ⟳, чтобы повернуть деталь.",r3:"Полный ряд отрезает лазер: очки! Несколько рядов сразу — бонус.",
  r4:"Скорость растёт со временем. Раунд кончается, когда новой детали некуда войти. Клавиатура: ← → ↓, ↑ поворот, пробел — уронить, Esc — пауза.",
  help:"Совет: смотри на следующую деталь и оставляй щель для длинной планки.",line:"Вырезано! +{n}",bonus:"{n} ряда сразу — бонус!",nofit:"Лист заполнен",
  next:"Следующая",lines:"Ряды",lvl:"Уровень",lvlup:"Уровень {n}",rot:"Повернуть деталь",drop:"Уронить деталь",pz:"Пауза",cv:"Лист фанеры с падающими деталями"},
uk:{kick:"Karlo · Гра",h1:"Розкрій <em>фанери</em>",lead:"Вирізані лазером деталі падають на аркуш фанери завширшки 300 мм. Укладай їх щільно — кожен повний ряд забирає лазер.",
  r1:"Деталі падають на аркуш. Джойстик вліво/вправо рухає деталь, вниз — пришвидшує, швидкий змах униз — скидає одразу.",
  r2:"Натисни на джойстик або кнопку ⟳, щоб повернути деталь.",r3:"Повний ряд відрізає лазер: очки! Кілька рядів одразу — бонус.",
  r4:"Швидкість зростає з часом. Раунд закінчується, коли новій деталі нікуди увійти. Клавіатура: ← → ↓, ↑ поворот, пробіл — скинути, Esc — пауза.",
  help:"Порада: дивись на наступну деталь і залишай щілину для довгої планки.",line:"Вирізано! +{n}",bonus:"{n} ряди одразу — бонус!",nofit:"Аркуш заповнено",
  next:"Наступна",lines:"Ряди",lvl:"Рівень",lvlup:"Рівень {n}",rot:"Повернути деталь",drop:"Скинути деталь",pz:"Пауза",cv:"Аркуш фанери з падаючими деталями"}
};
const $ = (s, r = document) => r.querySelector(s);
const COLS = 10, ROWS = 16;
/* the parts: cells [col,row] in an n×n box (turned around its centre), each in its own wood */
const KINDS = [
  {n:4, c:[[0,1],[1,1],[2,1],[3,1]], tone:"#e3c793"},  /* long plank — birch */
  {n:2, c:[[0,0],[1,0],[0,1],[1,1]], tone:"#c99a5e"},  /* square tile — oak */
  {n:3, c:[[1,0],[0,1],[1,1],[2,1]], tone:"#b5683f"},  /* T bracket — cherry */
  {n:3, c:[[0,0],[0,1],[1,1],[2,1]], tone:"#d6ad73"},  /* hook — pine */
  {n:3, c:[[2,0],[0,1],[1,1],[2,1]], tone:"#a8743d"},  /* hook — teak */
  {n:3, c:[[1,0],[2,0],[0,1],[1,1]], tone:"#8a5a33"},  /* step — walnut */
  {n:3, c:[[0,0],[1,0],[1,1],[2,1]], tone:"#cf9a6a"},  /* step — beech */
  {n:3, c:[[0,1],[1,1],[2,1]], tone:"#e8d2a6"},        /* short strip — maple */
  {n:2, c:[[0,0],[0,1],[1,1]], tone:"#bb8a52"}         /* corner — ash */
];
const PTS = [0, 10, 25, 45, 70];
const G = {id:"pack", time:0};
let A, grid, cur = null, nxt = null, bag = [], cs = 24, bx = 0, by = 0, sx = 0;
let fallT = 0, lockT = 0, lockN = 0, lines = 0, level = 1, elapsed = 0, dead = false, clearing = null, parts = [], trails = [];
const pad = {h:0, rep:0, d:false, drop:0};
const live = () => A && A.S.on && !A.S.paused && !dead;

function take(){
  if(!bag.length){ bag = KINDS.map((_, i) => i).concat([0, 1, 2]); for(let i = bag.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  const K = KINDS[bag.pop()], cells = K.c.map(a => a.slice());
  return {n:K.n, cells, tone:K.tone, x:Math.floor((COLS - K.n) / 2), y:-Math.min(...cells.map(c => c[1]))};
}
const fits = (cells, x, y) => cells.every(([cx, cy]) => { const X = x + cx, Y = y + cy; return X >= 0 && X < COLS && Y < ROWS && (Y < 0 || !grid[Y][X]); });
const grounded = () => cur && !fits(cur.cells, cur.x, cur.y + 1);
const step = () => { A.SND.tick(); A.buzz(6); };
function touched(){ if(grounded() && lockN < 15){ lockT = 0; lockN++; } }
function move(dx){
  if(!live() || clearing || !cur || !fits(cur.cells, cur.x + dx, cur.y)) return false;
  cur.x += dx; step(); touched(); return true;
}
function rotate(dir){
  if(!live() || clearing || !cur) return false;
  const n = cur.n, cells = cur.cells.map(([x, y]) => dir < 0 ? [y, n - 1 - x] : [n - 1 - y, x]);
  for(const [kx, ky] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [0, 1]]){
    if(fits(cells, cur.x + kx, cur.y + ky)){ cur.cells = cells; cur.x += kx; cur.y += ky; A.SND.tick(); A.SND.laser(); A.buzz(8); touched(); return true; }
  }
  return false;
}
function soft(){
  if(!live() || clearing || !cur) return;
  if(fits(cur.cells, cur.x, cur.y + 1)){ cur.y++; fallT = 0; step(); }
}
function hard(){
  if(!live() || clearing || !cur) return;
  let d = 0; while(fits(cur.cells, cur.x, cur.y + d + 1)) d++;
  if(d && !A.reduce()){ const xs = cur.cells.map(c => c[0]); trails.push({x0:cur.x + Math.min(...xs), x1:cur.x + Math.max(...xs) + 1, y0:cur.y, y1:cur.y + d, t:0}); }
  cur.y += d; if(d > 1) A.add(Math.floor(d / 2));
  lock(true);
}
function lock(hit){
  const p = cur; cur = null; pad.drop = 1e9;
  let out = false;
  p.cells.forEach(([cx, cy]) => { const X = p.x + cx, Y = p.y + cy; if(Y < 0) out = true; else grid[Y][X] = {tone:p.tone, s:(X * 7 + Y * 13) % 5}; });
  A.SND.knock(); A.buzz(hit ? 22 : 12); if(hit) A.shake();
  if(out) return over();
  const rows = []; for(let r = 0; r < ROWS; r++) if(grid[r].every(Boolean)) rows.push(r);
  if(rows.length){
    clearing = {rows, t:0, dur:A.reduce() ? .16 : .42};
    A.SND.laser(); setTimeout(A.SND.laser, 120); setTimeout(A.SND.laser, 240);
  }else spawn();
}
function cut(){
  const rows = clearing.rows, n = rows.length; clearing = null;
  grid = grid.filter((_, i) => !rows.includes(i)); while(grid.length < ROWS) grid.unshift(Array(COLS).fill(null));
  const pts = PTS[Math.min(4, n)] * level; A.add(pts); lines += n;
  A.float(bx + cs * COLS / 2, by + cs * rows[0], KD.t("line").replace("{n}", pts));
  if(n > 1){ setTimeout(() => A.float(bx + cs * COLS / 2, by + cs * (rows[0] + 1.4), KD.t("bonus").replace("{n}", n)), 160); setTimeout(A.SND.win, 120); }
  A.SND.good(n + level); A.buzz(n > 1 ? 45 : 25); if(n > 1) A.shake();
  levelUp(); spawn();
}
function levelUp(){
  const l = Math.min(15, 1 + Math.floor(lines / 6) + Math.floor(elapsed / 50));
  if(l > level){ level = l; A.float(bx + cs * COLS / 2, by + cs * 3, KD.t("lvlup").replace("{n}", level)); A.SND.good(level + 4); }
}
function spawn(){
  cur = nxt || take(); nxt = take(); fallT = 0; lockT = 0; lockN = 0;
  if(pad.d) pad.drop = .12;
  if(!fits(cur.cells, cur.x, cur.y)) over();
}
function over(){
  if(dead) return; dead = true; release();
  A.SND.bad(); A.buzz(40); A.float(bx + cs * COLS / 2, by + cs * ROWS / 2, KD.t("nofit"), "bad");
  setTimeout(() => { A.over(); }, A.reduce() ? 500 : 1100);
}
const gravity = () => Math.max(.06, .85 * Math.pow(.82, level - 1));

/* ---------- input: pad state shared by the joystick and the keyboard ---------- */
function setH(d){ if(d === pad.h) return; pad.h = d; if(d){ move(d); pad.rep = .17; } }
function setD(on){ if(on === pad.d) return; pad.d = on; pad.drop = 0; }
function release(){ pad.h = 0; pad.d = false; if(J) endJoy(); }
let J = null, joy, knob;
function endJoy(){ J = null; if(joy){ joy.classList.remove("drag"); knob.style.transform = ""; } pad.h = 0; pad.d = false; }
function joystick(){
  joy = $(".ar-joy"); knob = $(".ar-joy-knob"); if(!joy) return;
  joy.addEventListener("pointerdown", e => {
    if(!live()) return; e.preventDefault();
    try{ joy.setPointerCapture(e.pointerId); }catch(er){}
    const r = joy.getBoundingClientRect();
    J = {id:e.pointerId, sx:e.clientX, sy:e.clientY, R:r.width * .32, t0:performance.now(), max:0, flick:false, up:false};
    joy.classList.add("drag");
  });
  joy.addEventListener("pointermove", e => {
    if(!J || e.pointerId !== J.id) return;
    let dx = e.clientX - J.sx, dy = e.clientY - J.sy; const d = Math.hypot(dx, dy); J.max = Math.max(J.max, d);
    const k = d > J.R ? J.R / d : 1; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    if(!live()) return;
    const thr = J.R * .4, ax = Math.abs(dx), ay = Math.abs(dy);
    setH(ax > thr && ax > ay * .9 ? Math.sign(dx) : 0);
    if(dy > thr && ay > ax){
      if(!J.flick && dy > J.R * .85 && performance.now() - J.t0 < 230){ J.flick = true; setD(false); hard(); }
      else if(!J.flick) setD(true);
    }else setD(false);
    if(dy < -thr && ay > ax){ if(!J.up){ J.up = true; rotate(1); } }
    else if(dy > -thr * .5) J.up = false;
  });
  const up = e => {
    if(!J || e.pointerId !== J.id) return;
    const tap = e.type === "pointerup" && J.max < 10 && performance.now() - J.t0 < 400;
    endJoy(); if(tap) rotate(1);
  };
  joy.addEventListener("pointerup", up); joy.addEventListener("pointercancel", up);
  /* the buttons act on press (quick on phones); keyboard Enter/Space on a focused button comes as a click with detail 0 */
  const btn = (sel, fn) => { const b = $(sel); if(!b) return;
    b.addEventListener("pointerdown", e => { e.preventDefault(); b.classList.add("on"); fn(); setTimeout(() => b.classList.remove("on"), 140); });
    b.addEventListener("click", e => { if(e.detail === 0) fn(); }); };
  btn(".ar-rot", () => rotate(1)); btn(".ar-drop", hard);
  const pz = $(".ar-pz"); if(pz) pz.addEventListener("click", () => A.pause(true));
}

G.init = api => { A = api; A.cv.tabIndex = 0; joystick(); };
G.stat = () => level;
G.begin = () => {
  grid = Array.from({length:ROWS}, () => Array(COLS).fill(null));
  bag = []; nxt = null; lines = 0; level = 1; elapsed = 0; dead = false; clearing = null; parts = []; trails = [];
  release(); spawn();
  /* phones: the board goes full screen (CSS); larger screens: bring the joystick pad into view */
  if(!matchMedia("(max-width:700px)").matches){ const pd = $(".ar-pad"); if(pd) pd.scrollIntoView({block:"nearest"}); }
};
G.pause = on => { if(on){ release(); stageInView(); } };
G.end = () => { release(); cur = null; stageInView(); };
function stageInView(){ if(matchMedia("(max-width:700px)").matches) setTimeout(() => A.stage.scrollIntoView({block:"center", behavior:"auto"}), 30); }
G.key = (e, down) => {
  const k = e.key;
  if(k === "ArrowLeft" || k === "ArrowRight"){ const d = k === "ArrowLeft" ? -1 : 1; if(down){ if(!e.repeat) setH(d); } else if(pad.h === d) setH(0); return true; }
  if(k === "ArrowDown"){ if(down){ if(!e.repeat) setD(true); } else setD(false); return true; }
  if(!down) return false;
  if(k === "ArrowUp" || k === "x" || k === "X"){ if(!e.repeat) rotate(1); return true; }
  if(k === "z" || k === "Z"){ if(!e.repeat) rotate(-1); return true; }
  if(k === " " || k === "Enter"){ if(!e.repeat) hard(); return true; }
  return false;
};
G.tick = dt => {
  elapsed += dt;
  parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.l -= dt; }); parts = parts.filter(p => p.l > 0);
  trails.forEach(t => t.t += dt); trails = trails.filter(t => t.t < .25);
  if(!dead){
    if(clearing){
      clearing.t += dt;
      if(!A.reduce()){ const hx = bx + cs * COLS * Math.min(1, clearing.t / clearing.dur);
        clearing.rows.forEach(r => { for(let i = 0; i < 2; i++) parts.push({x:hx, y:by + cs * (r + .5), vx:(Math.random() - .7) * 160, vy:-60 - Math.random() * 160, l:.35 + Math.random() * .4, c:Math.random() < .35 ? "#ffcf7a" : "#c99a5e", s:1 + Math.random() * 2}); }); }
      if(clearing.t >= clearing.dur) cut();
    }else if(cur){
      if(pad.h){ pad.rep -= dt; if(pad.rep <= 0){ pad.rep = .065; move(pad.h); } }
      if(pad.d){ pad.drop -= dt; if(pad.drop <= 0){ pad.drop = .045; soft(); } }
      if(cur){
        if(Math.floor((elapsed - dt) / 50) !== Math.floor(elapsed / 50)) levelUp();
        if(fits(cur.cells, cur.x, cur.y + 1)){ lockT = 0; fallT += dt; if(fallT >= gravity()){ fallT = 0; cur.y++; } }
        else{ lockT += dt; if(lockT >= .5) lock(false); }
      }
    }
  }
  G.draw();
};

/* ---------- drawing ---------- */
G.resize = (W, H) => {
  const side = 3.3, gap = .35, top = .6;
  cs = Math.max(8, Math.floor(Math.min((W - 20) / (COLS + gap + side), (H - 18) / (ROWS + top))));
  bx = Math.round((W - cs * (COLS + gap + side)) / 2); by = Math.round((H - cs * (ROWS + top)) / 2 + cs * top); sx = bx + cs * (COLS + gap);
};
/* one wooden cell: bevel, grain, laser-burnt edge */
function cell(g, x, y, s, tone, seed, a){
  g.globalAlpha = a == null ? 1 : a;
  g.fillStyle = tone; g.fillRect(x + 1, y + 1, s - 2, s - 2);
  g.fillStyle = "rgba(255,240,210,.28)"; g.fillRect(x + 1, y + 1, s - 2, Math.max(2, s * .12));
  g.fillStyle = "rgba(60,30,10,.26)"; g.fillRect(x + 1, y + s - 1 - Math.max(2, s * .1), s - 2, Math.max(2, s * .1));
  const o = ((seed || 0) % 5) / 10;
  g.strokeStyle = "rgba(90,50,20,.28)"; g.lineWidth = 1; g.beginPath();
  g.moveTo(x + s * .15, y + s * (.3 + o)); g.quadraticCurveTo(x + s * .5, y + s * (.15 + o), x + s * .85, y + s * (.35 + o));
  g.moveTo(x + s * .2, y + s * (.6 + o * .6)); g.quadraticCurveTo(x + s * .55, y + s * (.5 + o * .6), x + s * .85, y + s * (.68 + o * .6)); g.stroke();
  g.strokeStyle = "#3a2312"; g.lineWidth = 1.2; g.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
  g.globalAlpha = 1;
}
function demo(){
  /* a few parts already on the sheet behind the start panel */
  grid = Array.from({length:ROWS}, () => Array(COLS).fill(null));
  [[15, "0111101111", 1], [14, "0011100110", 3], [13, "0001000100", 2]].forEach(([r, s, k]) => [...s].forEach((v, c) => { if(v === "1") grid[r][c] = {tone:KINDS[(c + k) % KINDS.length].tone, s:c}; }));
  nxt = {n:3, cells:KINDS[2].c, tone:KINDS[2].tone};
}
G.draw = () => {
  if(!A || !A.W) return; const g = A.g, W = A.W, H = A.H, w = cs * COLS, h = cs * ROWS, rm = A.reduce();
  if(!grid) demo();
  g.clearRect(0, 0, W, H);
  /* the sheet frame: plywood edge with its layers */
  g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 22; g.shadowOffsetY = 10;
  g.fillStyle = "#c79c63"; g.fillRect(bx - 6, by - 6, w + 12, h + 12); g.restore();
  g.strokeStyle = "rgba(90,55,25,.55)"; g.lineWidth = 1;
  for(let i = 1; i < 3; i++){ g.strokeRect(bx - 6 + i * 2, by - 6 + i * 2, w + 12 - i * 4, h + 12 - i * 4); }
  /* the laser bed under the sheet */
  g.fillStyle = "#1b1510"; g.fillRect(bx, by, w, h);
  for(let r = 0; r < ROWS; r++) for(let c = 0; c < COLS; c++){
    const x = bx + c * cs, y = by + r * cs, v = grid[r][c];
    if(v) cell(g, x, y, cs, v.tone, v.s);
    else{ g.fillStyle = (r + c) % 2 ? "#221a13" : "#251c15"; g.fillRect(x, y, cs, cs); g.fillStyle = "rgba(214,167,74,.1)"; g.fillRect(x + cs / 2 - 1, y + cs / 2 - 1, 2, 2); }
  }
  g.strokeStyle = "rgba(214,167,74,.1)"; g.lineWidth = 1; g.beginPath();
  for(let k = 0; k <= COLS; k++){ g.moveTo(bx + k * cs + .5, by); g.lineTo(bx + k * cs + .5, by + h); }
  for(let k = 0; k <= ROWS; k++){ g.moveTo(bx, by + k * cs + .5); g.lineTo(bx + w, by + k * cs + .5); } g.stroke();
  /* hard-drop trails */
  trails.forEach(t => { const k = 1 - t.t / .25, gr = g.createLinearGradient(0, by + t.y0 * cs, 0, by + t.y1 * cs);
    gr.addColorStop(0, "rgba(217,164,65,0)"); gr.addColorStop(1, `rgba(255,214,140,${.35 * k})`);
    g.fillStyle = gr; g.fillRect(bx + t.x0 * cs + 2, by + Math.max(0, t.y0) * cs, (t.x1 - t.x0) * cs - 4, (t.y1 - Math.max(0, t.y0)) * cs); });
  if(cur){
    /* where it will land: the laser's dashed cutting path */
    let d = 0; while(fits(cur.cells, cur.x, cur.y + d + 1)) d++;
    if(d > 0){ g.save(); g.setLineDash([4, 3]); g.strokeStyle = "rgba(217,164,65,.7)"; g.lineWidth = 1.4; g.fillStyle = "rgba(217,164,65,.08)";
      cur.cells.forEach(([cx, cy]) => { const Y = cur.y + cy + d; if(Y < 0) return; const x = bx + (cur.x + cx) * cs, y = by + Y * cs; g.fillRect(x + 2, y + 2, cs - 4, cs - 4); g.strokeRect(x + 2.5, y + 2.5, cs - 5, cs - 5); });
      g.restore(); }
    g.save(); g.beginPath(); g.rect(bx, by - cs * .6, w, h + cs * .6); g.clip();
    cur.cells.forEach(([cx, cy]) => { const Y = cur.y + cy; if(Y >= 0) cell(g, bx + (cur.x + cx) * cs, by + Y * cs, cs, cur.tone, cx + cy); });
    g.restore();
  }
  /* the laser head on its rail above the sheet */
  const hc = cur ? bx + (cur.x + cur.n / 2) * cs : bx + w / 2;
  g.fillStyle = "rgba(217,164,65,.55)"; g.fillRect(bx - 6, by - cs * .45, w + 12, 2);
  g.fillStyle = "#2a2119"; g.strokeStyle = "#D9A441"; g.lineWidth = 1.2;
  const hw = cs * 1.3, hh = cs * .42; g.beginPath(); g.roundRect ? g.roundRect(hc - hw / 2, by - cs * .62, hw, hh, 4) : g.rect(hc - hw / 2, by - cs * .62, hw, hh); g.fill(); g.stroke();
  g.fillStyle = A.S.on && !dead ? "#ff6a3d" : "rgba(255,106,61,.4)"; g.beginPath(); g.arc(hc, by - cs * .41, Math.max(2, cs * .09), 0, 7); g.fill();
  /* rows under the laser */
  if(clearing){
    const p = Math.min(1, clearing.t / clearing.dur), hx = bx + w * p;
    g.globalCompositeOperation = "lighter";
    clearing.rows.forEach(r => { const y = by + r * cs;
      g.fillStyle = `rgba(255,150,60,${rm ? .5 : .35})`; g.fillRect(bx, y, hx - bx, cs);
      g.fillStyle = "rgba(255,245,220,.9)"; g.fillRect(bx, y + cs / 2 - 1, hx - bx, 2);
      if(!rm){ const gr = g.createRadialGradient(hx, y + cs / 2, 0, hx, y + cs / 2, cs * 1.2); gr.addColorStop(0, "rgba(255,255,230,.95)"); gr.addColorStop(.3, "rgba(255,140,60,.6)"); gr.addColorStop(1, "rgba(255,90,30,0)");
        g.fillStyle = gr; g.fillRect(hx - cs * 1.2, y - cs * .7, cs * 2.4, cs * 2.4); } });
    g.globalCompositeOperation = "source-over";
  }
  /* sawdust and sparks */
  parts.forEach(p => { g.globalAlpha = Math.min(1, p.l * 2.5); g.fillStyle = p.c; g.fillRect(p.x, p.y, p.s, p.s); }); g.globalAlpha = 1;
  /* the side: next part, rows */
  const lab = (txt, y) => { g.fillStyle = "rgba(245,241,233,.6)"; g.font = `600 ${Math.max(10, Math.round(cs * .42))}px Manrope, sans-serif`; g.textAlign = "left"; g.fillText(txt.toUpperCase(), sx, y); };
  const bw = cs * 3.3, by0 = by + cs * .9;
  lab(KD.t("next"), by + cs * .5);
  g.fillStyle = "rgba(214,167,74,.07)"; g.strokeStyle = "rgba(214,167,74,.4)"; g.lineWidth = 1;
  g.beginPath(); g.roundRect ? g.roundRect(sx, by0, bw, bw, 10) : g.rect(sx, by0, bw, bw); g.fill(); g.stroke();
  if(nxt){ const s = cs * .62, xs = nxt.cells.map(c => c[0]), ys = nxt.cells.map(c => c[1]);
    const pw = (Math.max(...xs) - Math.min(...xs) + 1) * s, ph = (Math.max(...ys) - Math.min(...ys) + 1) * s;
    nxt.cells.forEach(([cx, cy]) => cell(g, sx + (bw - pw) / 2 + (cx - Math.min(...xs)) * s, by0 + (bw - ph) / 2 + (cy - Math.min(...ys)) * s, s, nxt.tone, cx)); }
  lab(KD.t("lines"), by0 + bw + cs * 1.1);
  g.fillStyle = "#F5F1E9"; g.font = `400 ${Math.round(cs * 1.1)}px "Cormorant Garamond", serif`; g.fillText(String(lines), sx, by0 + bw + cs * 2.3);
  /* a little ruler: the sheet is 300 mm wide */
  g.fillStyle = "rgba(245,241,233,.4)"; g.font = `600 ${Math.max(9, Math.round(cs * .34))}px Manrope, sans-serif`; g.fillText("300 mm", sx, by + h - 2);
  g.fillStyle = "rgba(217,164,65,.5)"; g.fillRect(sx, by + h - cs * .55, bw * .8, 1);
};
document.addEventListener("DOMContentLoaded", () => KDArcade.start(T, G));
})();
