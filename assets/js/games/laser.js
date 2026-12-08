/* Karlo_design — «Laser cut» (game-laser.html).
   A plywood sheet with a dashed outline. Hold the finger (or the mouse button, or Space with the arrows) to switch the
   laser on and trace the line. Every bit of the line that is burnt counts; burning off the line costs points.
   When 85 % of a shape is cut, the piece drops out and the next shape comes. 60 seconds. */
(() => {
"use strict";
const T = {
en:{kick:"Karlo · Game",h1:"Laser <em>cut</em>",lead:"Be the laser of our workshop: trace the outline and cut the piece out of plywood. Fast and accurate wins.",
  r1:"Hold your finger on the sheet (or the mouse button) — the laser burns.",r2:"Follow the dashed line. Each cut bit of the line gives points.",
  r3:"Burning off the line costs points. 85 % of the line — the piece drops out, a new shape comes.",r4:"60 seconds. Keyboard: arrows move, Space burns.",
  help:"Tip: slow and steady cuts cleaner than fast.",piece:"Piece cut! +{n}",shapes:["Star","Heart","House","Fir tree","Key","Fish","Crown","Bicycle wheel"]},
fi:{kick:"Karlo · Peli",h1:"Laser<em>leikkaus</em>",lead:"Ole työpajamme laser: seuraa ääriviivaa ja leikkaa kappale vanerista. Nopea ja tarkka voittaa.",
  r1:"Pidä sormea levyllä (tai hiiren painiketta) — laser polttaa.",r2:"Seuraa katkoviivaa. Jokainen leikattu pätkä antaa pisteitä.",
  r3:"Polttaminen viivan ohi vie pisteitä. 85 % viivasta — kappale irtoaa ja tulee uusi muoto.",r4:"60 sekuntia. Näppäimistö: nuolet liikuttavat, välilyönti polttaa.",
  help:"Vinkki: hitaasti ja tasaisesti tulee siistimpää kuin nopeasti.",piece:"Kappale leikattu! +{n}",shapes:["Tähti","Sydän","Talo","Kuusi","Avain","Kala","Kruunu","Pyörän vanne"]},
ru:{kick:"Karlo · Игра",h1:"Лазерная <em>резка</em>",lead:"Стань лазером нашей мастерской: проведи по контуру и вырежи деталь из фанеры. Побеждает быстрый и точный.",
  r1:"Держи палец на листе (или кнопку мыши) — лазер жжёт.",r2:"Веди по пунктиру. Каждый прорезанный кусочек линии даёт очки.",
  r3:"Прожёг мимо линии — минус очки. 85 % линии — деталь выпадает, появляется новая фигура.",r4:"60 секунд. Клавиатура: стрелки двигают, пробел жжёт.",
  help:"Совет: медленно и ровно режет чище, чем быстро.",piece:"Деталь вырезана! +{n}",shapes:["Звезда","Сердце","Домик","Ёлка","Ключ","Рыбка","Корона","Колесо велосипеда"]},
uk:{kick:"Karlo · Гра",h1:"Лазерне <em>різання</em>",lead:"Стань лазером нашої майстерні: проведи по контуру й виріж деталь із фанери. Перемагає швидкий і точний.",
  r1:"Тримай палець на аркуші (або кнопку миші) — лазер пече.",r2:"Веди по пунктиру. Кожен прорізаний шматочок лінії дає очки.",
  r3:"Пропалив повз лінію — мінус очки. 85 % лінії — деталь випадає, з'являється нова фігура.",r4:"60 секунд. Клавіатура: стрілки рухають, пробіл пече.",
  help:"Порада: повільно й рівно ріже чистіше, ніж швидко.",piece:"Деталь вирізано! +{n}",shapes:["Зірка","Серце","Будиночок","Ялинка","Ключ","Рибка","Корона","Колесо велосипеда"]}
};
/* shapes in a unit box (-1..1), as polylines; a closed loop */
const P = Math.PI;
const loop = (n, f) => Array.from({length:n}, (_, i) => f(i / n * 2 * P, i));
const SHAPES = [
  loop(10, (a, i) => { const r = i % 2 ? .42 : .92; return [Math.cos(a - P / 2) * r, Math.sin(a - P / 2) * r]; }),
  loop(64, a => { const x = 16 * Math.pow(Math.sin(a), 3), y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); return [x / 17, y / 17 + .05]; }),
  [[-.75, .85], [-.75, -.1], [0, -.85], [.75, -.1], [.75, .85], [.2, .85], [.2, .3], [-.2, .3], [-.2, .85]],
  [[0, -.92], [.45, -.35], [.22, -.35], [.62, .2], [.32, .2], [.75, .7], [.12, .7], [.12, .92], [-.12, .92], [-.12, .7], [-.75, .7], [-.32, .2], [-.62, .2], [-.22, -.35], [-.45, -.35]],
  null, /* the key: built below */
  [[-.9, 0], [-.55, -.35], [0, -.5], [.45, -.3], [.7, -.05], [.95, -.45], [.95, .45], [.7, .05], [.45, .3], [0, .5], [-.55, .35]],
  [[-.85, .6], [-.85, -.45], [-.45, -.05], [0, -.7], [.45, -.05], [.85, -.45], [.85, .6]],
  loop(48, a => [Math.cos(a) * .85, Math.sin(a) * .85])
];
/* the key: a ring with a stem and teeth */
SHAPES[4] = (() => { const pts = [], c = [-.45, 0], R = .42, gap = .16;
  for(let i = 0; i <= 40; i++){ const a = Math.asin(gap / R) + i / 40 * (2 * P - 2 * Math.asin(gap / R)); pts.push([c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]); }
  return [...pts, [.88, -gap], [.88, .34], [.7, .34], [.7, gap + .02], [.52, gap + .02], [.52, .3], [.34, .3], [.34, gap]].reverse(); })();
/* resample a closed polyline into points about `step` apart */
function sample(poly, step){
  const out = [];
  for(let i = 0; i < poly.length; i++){
    const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
    for(let k = 0; k < n; k++) out.push({x:a[0] + (b[0] - a[0]) * k / n, y:a[1] + (b[1] - a[1]) * k / n, cut:false});
  }
  return out;
}
const G = {id:"laser", time:60};
let A, pts = [], shape = 0, order = [], scale = 1, cx = 0, cy = 0, head = {x:0, y:0}, burning = false, keys = {}, burns = [], sparks = [], drop = null, cutN = 0, missT = 0, hiss = 0, sheet = null;
const TOL = () => Math.max(10, scale * .075);
G.init = api => {
  A = api;
  const c = A.cv;
  c.tabIndex = 0;
  const pos = e => { const r = c.getBoundingClientRect(); return {x:e.clientX - r.left, y:e.clientY - r.top}; };
  c.addEventListener("pointerdown", e => { if(!A.S.on) return; c.setPointerCapture(e.pointerId); head = pos(e); burning = true; });
  c.addEventListener("pointermove", e => { if(!A.S.on) return; const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    (list.length ? list : [e]).forEach(p => { const q = pos(p); if(burning) burnTo(q); else head = q; }); });
  const up = () => { burning = false; };
  c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
};
G.resize = (W, H) => { scale = Math.min(W, H) * .38; cx = W / 2; cy = H / 2 + Math.min(W, H) * .02; sheet = null; };
function next(){
  if(!order.length) order = SHAPES.map((_, i) => i).sort(() => Math.random() - .5);
  shape = order.pop(); pts = sample(SHAPES[shape], .035); cutN = 0; burns = [];
}
G.begin = () => { order = []; next(); head = {x:cx, y:cy + scale * 1.15}; burning = false; drop = null; sparks = []; };
/* the laser moves from the head to q, cutting every line point it passes near */
function burnTo(q){
  const steps = Math.max(1, Math.ceil(Math.hypot(q.x - head.x, q.y - head.y) / 3));
  for(let s = 1; s <= steps; s++){
    const x = head.x + (q.x - head.x) * s / steps, y = head.y + (q.y - head.y) * s / steps;
    burnAt(x, y);
  }
  head = q;
}
function burnAt(x, y){
  if(drop) return;
  let hit = false; const tol = TOL();
  for(const p of pts){
    const px = cx + p.x * scale, py = cy + p.y * scale, d = Math.hypot(px - x, py - y);
    if(d < tol){ hit = true; if(!p.cut){ p.cut = true; cutN++; A.add(1); if(cutN % 6 === 0) A.SND.tick(); } }
  }
  const last = burns[burns.length - 1];
  if(!last || Math.hypot(last.x - x, last.y - y) > 2.5) burns.push({x, y, ok:hit});
  if(!hit){ missT += 1; if(missT > 14){ missT = 0; A.add(-2); A.float(x, y - 10, "−2", "bad"); A.SND.bad(); A.buzz(25); A.shake(); } }
  else missT = Math.max(0, missT - .5);
  if(!A.reduce() && Math.random() < .5) sparks.push({x, y, vx:(Math.random() - .5) * 120, vy:-Math.random() * 120 - 20, l:.4 + Math.random() * .3});
  hiss += 1; if(hiss % 5 === 0) A.SND.laser();
  if(cutN / pts.length >= .85){
    const bonus = 20 + Math.round(A.S.left / 3);
    A.add(bonus); A.float(cx, cy - scale * .2, KD.t("piece").replace("{n}", bonus)); A.SND.win(); A.buzz(40);
    drop = {t:0, shape, pts};
  }
}
G.tick = dt => {
  /* keyboard laser */
  const sp = 260 * dt; let mx = 0, my = 0;
  if(keys.ArrowLeft) mx -= sp; if(keys.ArrowRight) mx += sp; if(keys.ArrowUp) my -= sp; if(keys.ArrowDown) my += sp;
  if(mx || my){ const q = {x:Math.max(0, Math.min(A.W, head.x + mx)), y:Math.max(0, Math.min(A.H, head.y + my))}; if(keys[" "]) burnTo(q); else head = q; }
  else if(keys[" "]) burnAt(head.x, head.y);
  sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 400 * dt; s.l -= dt; }); sparks = sparks.filter(s => s.l > 0);
  if(drop){ drop.t += dt; if(drop.t > .9){ drop = null; next(); } }
  G.draw();
};
G.key = (e, down) => { if(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)){ keys[e.key] = down; return true; } return false; };
G.end = () => { burning = false; keys = {}; };
function plywood(W, H){
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#d8b783"); gr.addColorStop(1, "#c79f68"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for(let i = 0; i < 90; i++){ g.strokeStyle = `rgba(${120 + Math.random() * 40},${80 + Math.random() * 30},40,${.05 + Math.random() * .08})`; g.lineWidth = .6 + Math.random() * 1.6;
    const y = Math.random() * H; g.beginPath(); g.moveTo(0, y); for(let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x / 70 + i) * 6); g.stroke(); }
  return c;
}
G.draw = () => {
  if(!A) return; const g = A.g, W = A.W, H = A.H; if(!W) return;
  g.clearRect(0, 0, W, H);
  const m = Math.min(W, H) * .06;
  if(!sheet || sheet.width !== Math.round(W - 2 * m)) sheet = plywood(Math.round(W - 2 * m), Math.round(H - 2 * m));
  g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 24; g.shadowOffsetY = 10; g.drawImage(sheet, m, m); g.restore();
  if(!pts.length) next();
  const list = drop ? drop.pts : pts;
  /* the piece falling out */
  if(drop){
    const k = drop.t / .9; g.save(); g.globalAlpha = 1 - k;
    g.translate(cx, cy + k * k * 120); g.scale(1 - k * .25, 1 - k * .25);
    g.fillStyle = "#e3c48f"; g.strokeStyle = "#3a2312"; g.lineWidth = 2; g.beginPath();
    list.forEach((p, i) => i ? g.lineTo(p.x * scale, p.y * scale) : g.moveTo(p.x * scale, p.y * scale)); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.fillStyle = "rgba(10,7,4,.85)"; g.beginPath(); list.forEach((p, i) => i ? g.lineTo(cx + p.x * scale, cy + p.y * scale) : g.moveTo(cx + p.x * scale, cy + p.y * scale)); g.closePath(); g.fill();
  }else{
    /* the dashed outline still to cut, and the cut part burnt dark */
    g.lineCap = "round"; g.lineJoin = "round";
    g.setLineDash([6, 6]); g.strokeStyle = "rgba(60,30,10,.65)"; g.lineWidth = 2;
    g.beginPath(); list.forEach((p, i) => i ? g.lineTo(cx + p.x * scale, cy + p.y * scale) : g.moveTo(cx + p.x * scale, cy + p.y * scale)); g.closePath(); g.stroke();
    g.setLineDash([]);
    g.strokeStyle = "#2a1508"; g.lineWidth = 3.4; g.beginPath();
    for(let i = 0; i < list.length; i++){ const p = list[i], q = list[(i + 1) % list.length];
      if(p.cut && q.cut){ g.moveTo(cx + p.x * scale, cy + p.y * scale); g.lineTo(cx + q.x * scale, cy + q.y * scale); } }
    g.stroke();
  }
  /* scorch marks off the line */
  g.fillStyle = "rgba(40,18,6,.55)"; burns.forEach(b => { if(!b.ok){ g.beginPath(); g.arc(b.x, b.y, 2.4, 0, 2 * P); g.fill(); } });
  /* the name of the shape */
  const names = KD.t("shapes"); if(Array.isArray(names)){ g.fillStyle = "rgba(60,30,10,.75)"; g.font = `600 ${Math.max(12, W * .028)}px Manrope, sans-serif`; g.textAlign = "center"; g.fillText(names[shape] || "", W / 2, m + Math.max(22, W * .05)); }
  /* progress bar */
  const pr = pts.length ? cutN / pts.length : 0; g.fillStyle = "rgba(60,30,10,.25)"; g.fillRect(m + 16, H - m - 18, W - 2 * m - 32, 6);
  g.fillStyle = pr >= .85 ? "#3f7a35" : "#7a3b12"; g.fillRect(m + 16, H - m - 18, (W - 2 * m - 32) * Math.min(1, pr / .85), 6);
  /* sparks and the laser head */
  g.globalCompositeOperation = "lighter";
  sparks.forEach(s => { g.fillStyle = `rgba(255,${150 + Math.random() * 80},60,${Math.min(1, s.l * 2)})`; g.fillRect(s.x, s.y, 2, 2); });
  if(A.S.on){
    const on = burning || keys[" "];
    const r = on ? 16 : 10, gr = g.createRadialGradient(head.x, head.y, 0, head.x, head.y, r * 2);
    gr.addColorStop(0, on ? "rgba(255,255,240,1)" : "rgba(255,120,80,.9)"); gr.addColorStop(.3, on ? "rgba(255,90,40,.8)" : "rgba(255,60,40,.3)"); gr.addColorStop(1, "rgba(255,40,20,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(head.x, head.y, r * 2, 0, 2 * P); g.fill();
  }
  g.globalCompositeOperation = "source-over";
  if(A.S.on){ g.strokeStyle = "rgba(255,80,50,.7)"; g.lineWidth = 1; g.beginPath(); g.arc(head.x, head.y, TOL(), 0, 2 * P); g.stroke(); }
};
document.addEventListener("DOMContentLoaded", () => KDArcade.start(T, G));
})();
