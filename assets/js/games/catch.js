/* Karlo_design — «Catch the parts» (game-catch.html).
   Freshly cut parts fall from the laser; move the wooden box (drag anywhere, or the arrows) to catch them.
   Catches in a row build a combo. Hot embers fall too: they burn the box and break the combo. 60 seconds. */
(() => {
"use strict";
const T = {
en:{kick:"Karlo · Game",h1:"Catch <em>the parts</em>",lead:"The laser is cutting at full speed and the parts fly off the table. Catch them in the wooden box before they hit the floor!",
  r1:"Move the box: drag your finger (or the mouse) anywhere on the board.",r2:"Each part you catch gives points; catches in a row build a combo.",
  r3:"Do not catch the glowing embers — they burn the box and break the combo.",r4:"60 seconds, and the laser cuts faster and faster. Keyboard: ← →.",
  help:"Tip: golden stars are worth 5 times more.",combo:"Combo ×{n}",burn:"Burnt!"},
fi:{kick:"Karlo · Peli",h1:"Nappaa <em>osat</em>",lead:"Laser leikkaa täydellä vauhdilla ja osat lentävät pöydältä. Nappaa ne puulaatikkoon ennen kuin ne osuvat lattiaan!",
  r1:"Liikuta laatikkoa: vedä sormella (tai hiirellä) missä tahansa pelialueella.",r2:"Jokainen napattu osa antaa pisteitä; peräkkäiset nappaukset kasvattavat kerrointa.",
  r3:"Älä nappaa hehkuvia kipinöitä — ne polttavat laatikkoa ja katkaisevat sarjan.",r4:"60 sekuntia, ja laser leikkaa yhä nopeammin. Näppäimistö: ← →.",
  help:"Vinkki: kultaiset tähdet ovat 5 kertaa arvokkaampia.",combo:"Sarja ×{n}",burn:"Paloi!"},
ru:{kick:"Karlo · Игра",h1:"Поймай <em>детали</em>",lead:"Лазер режет на полной скорости, и детали слетают со стола. Поймай их в деревянную коробку, пока они не упали на пол!",
  r1:"Двигай коробку: веди пальцем (или мышью) в любом месте поля.",r2:"Каждая пойманная деталь — очки; поймал подряд — растёт комбо.",
  r3:"Не лови раскалённые угольки — они прожигают коробку и сбивают комбо.",r4:"60 секунд, и лазер режет всё быстрее. Клавиатура: ← →.",
  help:"Совет: золотые звёзды стоят в 5 раз больше.",combo:"Комбо ×{n}",burn:"Прожгло!"},
uk:{kick:"Karlo · Гра",h1:"Злови <em>деталі</em>",lead:"Лазер ріже на повній швидкості, і деталі злітають зі столу. Злови їх у дерев'яну коробку, поки вони не впали на підлогу!",
  r1:"Рухай коробку: веди пальцем (або мишею) будь-де на полі.",r2:"Кожна спіймана деталь — очки; спіймав поспіль — зростає комбо.",
  r3:"Не лови розжарені вуглинки — вони пропалюють коробку й збивають комбо.",r4:"60 секунд, і лазер ріже все швидше. Клавіатура: ← →.",
  help:"Порада: золоті зірки коштують у 5 разів більше.",combo:"Комбо ×{n}",burn:"Пропалило!"}
};
const P = Math.PI;
const G = {id:"catch", time:60};
let A, box = {x:0, w:80, tx:0, burn:0, bump:0}, items = [], spawnT = 0, elapsed = 0, combo = 0, keys = {}, embers = [], sheet = null;
const KINDS = ["heart", "star", "gear", "tag", "house", "circle"];
G.init = api => {
  A = api; const c = A.cv; c.tabIndex = 0;
  const move = e => { if(!A.S.on) return; const r = c.getBoundingClientRect(); box.tx = e.clientX - r.left; };
  c.addEventListener("pointerdown", e => { if(!A.S.on) return; c.setPointerCapture(e.pointerId); move(e); });
  c.addEventListener("pointermove", e => { if(e.pointerType === "mouse" || e.buttons || e.pressure) move(e); });
};
G.resize = (W, H) => { box.w = Math.max(64, W * .2); if(!A.S.on){ box.x = box.tx = W / 2; } sheet = null; };
G.begin = () => { items = []; embers = []; spawnT = .4; elapsed = 0; combo = 0; box.x = box.tx = A.W / 2; box.burn = 0; box.bump = 0; keys = {}; };
function spawn(){
  const W = A.W, k = elapsed / 60, r = Math.random();
  const hot = r < .16 + k * .14, gold = !hot && r > .93;
  const s = Math.max(16, W * .045) * (hot ? .7 : 1);
  items.push({x:s + Math.random() * (W - 2 * s), y:-s, s, vy:(W * .28 + W * .38 * k) * (.85 + Math.random() * .3), vx:(Math.random() - .5) * 30,
    a:Math.random() * P * 2, va:(Math.random() - .5) * 4, kind:hot ? "ember" : gold ? "gold" : KINDS[Math.floor(Math.random() * KINDS.length)],
    tone:["#d9b07a", "#c89558", "#e2c08e", "#b98348"][Math.floor(Math.random() * 4)]});
}
G.tick = dt => {
  const W = A.W, H = A.H; elapsed += dt;
  if(keys.ArrowLeft) box.tx = box.x - W * 1.1 * dt * 6; if(keys.ArrowRight) box.tx = box.x + W * 1.1 * dt * 6;
  box.tx = Math.max(box.w / 2, Math.min(W - box.w / 2, box.tx));
  box.x += (box.tx - box.x) * Math.min(1, dt * 18);
  box.burn = Math.max(0, box.burn - dt); box.bump = Math.max(0, box.bump - dt * 4);
  spawnT -= dt; if(spawnT <= 0){ spawn(); spawnT = Math.max(.32, .9 - elapsed / 60 * .55) * (.7 + Math.random() * .6); }
  const top = H - H * .14;
  for(let i = items.length - 1; i >= 0; i--){
    const it = items[i]; it.y += it.vy * dt; it.x += it.vx * dt; it.a += it.va * dt;
    if(it.y + it.s * .4 >= top && it.y - it.s * .4 <= top + 10 && Math.abs(it.x - box.x) < box.w / 2 + it.s * .2){
      items.splice(i, 1); box.bump = 1;
      if(it.kind === "ember"){
        combo = 0; box.burn = .6; A.add(-5); A.float(it.x, top - 20, KD.t("burn"), "bad"); A.SND.bad(); A.buzz(45); A.shake();
      }else{
        combo++; const mult = Math.min(5, 1 + Math.floor(combo / 4)), pts = (it.kind === "gold" ? 5 : 1) * mult;
        A.add(pts); A.float(it.x, top - 20, "+" + pts + (combo % 4 === 0 ? " · " + KD.t("combo").replace("{n}", mult) : ""));
        A.SND.good(combo); A.buzz(it.kind === "gold" ? 30 : 10);
        if(combo % 4 === 0){ A.SND.win(); }
      }
      continue;
    }
    if(it.y - it.s > H){
      items.splice(i, 1);
      if(it.kind !== "ember"){ if(combo >= 4) A.SND.knock(); combo = 0; }
    }
  }
  if(!A.reduce() && Math.random() < .5) embers.push({x:Math.random() * W, y:-4, vy:20 + Math.random() * 40, l:2 + Math.random() * 2});
  embers.forEach(e => { e.y += e.vy * dt; e.l -= dt; }); embers = embers.filter(e => e.l > 0);
  G.draw();
};
G.key = (e, down) => { if(e.key === "ArrowLeft" || e.key === "ArrowRight"){ keys[e.key] = down; return true; } return false; };
G.end = () => { keys = {}; };
/* the laser-cut shapes, drawn round 0,0 at size s */
function shape(g, kind, s){
  g.beginPath();
  if(kind === "heart"){ g.moveTo(0, s * .35); g.bezierCurveTo(-s * .6, -s * .05, -s * .35, -s * .55, 0, -s * .2); g.bezierCurveTo(s * .35, -s * .55, s * .6, -s * .05, 0, s * .35); }
  else if(kind === "star" || kind === "gold"){ for(let i = 0; i < 10; i++){ const r = i % 2 ? s * .22 : s * .5, a = i / 10 * P * 2 - P / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }
  else if(kind === "gear"){ for(let i = 0; i < 16; i++){ const r = i % 2 ? s * .36 : s * .48, a = i / 16 * P * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.moveTo(s * .14, 0); g.arc(0, 0, s * .14, 0, P * 2, true); }
  else if(kind === "tag"){ g.moveTo(-s * .45, -s * .25); g.lineTo(s * .2, -s * .25); g.lineTo(s * .45, 0); g.lineTo(s * .2, s * .25); g.lineTo(-s * .45, s * .25); g.closePath(); g.moveTo(s * .22, 0); g.arc(s * .15, 0, s * .07, 0, P * 2, true); }
  else if(kind === "house"){ g.moveTo(-s * .38, s * .4); g.lineTo(-s * .38, -s * .05); g.lineTo(0, -s * .45); g.lineTo(s * .38, -s * .05); g.lineTo(s * .38, s * .4); g.closePath(); }
  else g.arc(0, 0, s * .42, 0, P * 2);
}
function floor(W, H){
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W)); c.height = Math.max(1, Math.round(H)); const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#1a140e"); gr.addColorStop(.75, "#221a12"); gr.addColorStop(1, "#2e2318"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  /* the laser bed honeycomb at the top */
  g.strokeStyle = "rgba(214,167,74,.08)"; g.lineWidth = 1; const hs = Math.max(8, W / 40);
  for(let y = 0; y < H * .16; y += hs * .87) for(let x = (Math.round(y / (hs * .87)) % 2) * hs / 2; x < W; x += hs){ g.beginPath(); for(let i = 0; i < 6; i++){ const a = i / 6 * P * 2 + P / 6; g.lineTo(x + Math.cos(a) * hs / 2, y + Math.sin(a) * hs / 2); } g.closePath(); g.stroke(); }
  const fg = g.createLinearGradient(0, 0, 0, H * .2); fg.addColorStop(0, "rgba(26,20,14,0)"); fg.addColorStop(1, "rgba(26,20,14,1)"); g.fillStyle = fg; g.fillRect(0, 0, W, H * .2);
  /* floor boards */
  g.strokeStyle = "rgba(0,0,0,.35)"; const fy = H * .93; g.fillStyle = "#3a2a1b"; g.fillRect(0, fy, W, H - fy);
  for(let x = 0; x < W; x += W / 6){ g.beginPath(); g.moveTo(x, fy); g.lineTo(x, H); g.stroke(); }
  return c;
}
G.draw = () => {
  if(!A || !A.W) return; const g = A.g, W = A.W, H = A.H;
  if(!sheet || sheet.width !== Math.max(1, Math.round(W))) sheet = floor(W, H);
  g.clearRect(0, 0, W, H); g.drawImage(sheet, 0, 0, W, H);
  /* the laser beam scanning along the top */
  const lx = W / 2 + Math.sin(performance.now() / 300) * W * .4;
  g.globalCompositeOperation = "lighter";
  const bg = g.createLinearGradient(lx - 10, 0, lx + 10, 0); bg.addColorStop(0, "rgba(255,60,30,0)"); bg.addColorStop(.5, "rgba(255,90,50,.55)"); bg.addColorStop(1, "rgba(255,60,30,0)");
  g.fillStyle = bg; g.fillRect(lx - 10, 0, 20, H * .06);
  const dot = g.createRadialGradient(lx, H * .06, 0, lx, H * .06, 14); dot.addColorStop(0, "rgba(255,250,230,1)"); dot.addColorStop(1, "rgba(255,80,40,0)"); g.fillStyle = dot; g.beginPath(); g.arc(lx, H * .06, 14, 0, P * 2); g.fill();
  embers.forEach(e => { g.fillStyle = `rgba(255,${120 + Math.random() * 60},50,${Math.min(.5, e.l / 4)})`; g.fillRect(e.x, e.y, 1.5, 1.5); });
  g.globalCompositeOperation = "source-over";
  /* falling parts */
  items.forEach(it => {
    g.save(); g.translate(it.x, it.y); g.rotate(it.a);
    if(it.kind === "ember"){
      g.globalCompositeOperation = "lighter";
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, it.s); gr.addColorStop(0, "rgba(255,240,200,1)"); gr.addColorStop(.35, "rgba(255,110,40,.9)"); gr.addColorStop(1, "rgba(255,40,10,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, it.s, 0, P * 2); g.fill();
    }else{
      g.shadowColor = it.kind === "gold" ? "rgba(255,200,90,.9)" : "rgba(0,0,0,.5)"; g.shadowBlur = it.kind === "gold" ? 18 : 8; g.shadowOffsetY = it.kind === "gold" ? 0 : 4;
      shape(g, it.kind, it.s * 1.6); g.fillStyle = it.kind === "gold" ? "#e8b85a" : it.tone; g.fill("evenodd");
      g.shadowColor = "transparent"; g.strokeStyle = "#2a1508"; g.lineWidth = 1.6; g.stroke();
    }
    g.restore();
  });
  /* the box */
  const bw = box.w, bh = H * .1, top = H - H * .14 + box.bump * 3, x0 = box.x - bw / 2;
  g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 14; g.shadowOffsetY = 6;
  const wg = g.createLinearGradient(0, top, 0, top + bh); wg.addColorStop(0, "#b98549"); wg.addColorStop(1, "#7a4f25");
  g.fillStyle = wg; g.beginPath(); g.moveTo(x0, top); g.lineTo(x0 + bw, top); g.lineTo(x0 + bw - bw * .06, top + bh); g.lineTo(x0 + bw * .06, top + bh); g.closePath(); g.fill(); g.restore();
  /* finger joints like our boxes */
  g.fillStyle = "rgba(40,20,8,.45)"; const fj = 6; for(let i = 0; i < fj; i++) if(i % 2) g.fillRect(x0 + 2, top + i * bh / fj, bw * .05, bh / fj), g.fillRect(x0 + bw - 2 - bw * .05, top + i * bh / fj, bw * .05, bh / fj);
  g.strokeStyle = "#2a1508"; g.lineWidth = 2; g.stroke();
  g.fillStyle = "rgba(245,241,233,.55)"; g.font = `400 ${Math.max(11, bh * .32)}px "Cormorant Garamond", serif`; g.textAlign = "center"; g.fillText("Karlo_design", box.x, top + bh * .62);
  if(box.burn > 0){ g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(255,90,30,${box.burn * .6})`; g.fillRect(x0, top, bw, bh); g.globalCompositeOperation = "source-over"; }
  /* the combo meter */
  if(combo >= 2 && A.S.on){ g.fillStyle = "rgba(255,227,168,.9)"; g.font = `700 ${Math.max(13, W * .03)}px Manrope, sans-serif`; g.textAlign = "right";
    g.fillText(KD.t("combo").replace("{n}", Math.min(5, 1 + Math.floor(combo / 4))) + " · " + combo, W - 14, H * .05 + 14); }
};
document.addEventListener("DOMContentLoaded", () => KDArcade.start(T, G));
})();
