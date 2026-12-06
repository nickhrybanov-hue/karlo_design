/* Karlo_design — the creator's certificate (1080 × 1350, for stories): drawn on a canvas, saved as PNG or PDF,
   opened with a small animation where the laser burns the discount in. Used by account.html and admin.html.
   KDCert.draw(canvas, cert, lang [, progress]) · KDCert.animate(canvas, cert, lang) · KDCert.png(cert, lang) · KDCert.pdf(cert, lang) */
(() => {
"use strict";
const W = 1080, H = 1350, RED = "#E8342C", BURN = "#3b2312", BURN2 = "rgba(59,35,18,.78)";
const SITE = "https://nickhrybanov-hue.github.io/karlo_design/";
const T = {
  en:{t:"CREATOR'S CERTIFICATE", place:"place", until:"Valid until", d:"{p} off a keychain or a box from «I'm a creator». Valid until {u}. One certificate — one order.", code:"Code", scan:"Scan to order"},
  fi:{t:"TEKIJÄN LAHJAKORTTI", place:"sija", until:"Voimassa", d:"{p} alennus avaimenperästä tai rasiasta «Olen tekijä» -osiosta. Voimassa {u} asti. Yksi lahjakortti — yksi tilaus.", code:"Koodi", scan:"Skannaa ja tilaa"},
  ru:{t:"СЕРТИФИКАТ СОЗДАТЕЛЯ", place:"место", until:"Действует до", d:"Скидка {p} на брелок или коробку из раздела «Я создатель». Действует до {u}. Один сертификат — один заказ.", code:"Код", scan:"Наведи камеру — и заказывай"},
  uk:{t:"СЕРТИФІКАТ ТВОРЦЯ", place:"місце", until:"Діє до", d:"Знижка {p} на брелок або скриньку з розділу «Я — творець». Діє до {u}. Один сертифікат — одне замовлення.", code:"Код", scan:"Наведи камеру — і замовляй"}
};
/* the games: name per language and a small icon drawn with lines */
const GAMES = {
  snake:{n:{en:"Snake for three", fi:"Matopeli kolmelle", ru:"Змейка на троих", uk:"Змійка на трьох"}, icon:"snake"},
  molkky:{n:{en:"Mölkky", fi:"Mölkky", ru:"Мёльккю", uk:"Мьолккю"}, icon:"pins"},
  gorodki:{n:{en:"Gorodki", fi:"Kaupunkipeli", ru:"Городки", uk:"Містечка"}, icon:"gorodki"},
  darts:{n:{en:"Darts", fi:"Tikanheitto", ru:"Дартс", uk:"Дартс"}, icon:"darts"}
};
const gameName = (g, l) => (GAMES[g] && (GAMES[g].n[l] || GAMES[g].n.en)) || g;
const date = ms => { const d = new Date(ms); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };
const msOf = v => v && v.toMillis ? v.toMillis() : v && v.seconds ? v.seconds * 1000 : Number(v) || Date.now();

let wood = null;
const woodImg = new Promise(res => { const i = new Image(); i.onload = () => { wood = i; res(i); }; i.onerror = () => res(null); i.src = "assets/img/birch.webp"; });
const fontsReady = () => document.fonts ? Promise.all(["600 64px 'Cormorant Garamond'", "italic 400 64px 'Cormorant Garamond'", "600 20px Manrope", "500 20px Manrope"].map(f => document.fonts.load(f).catch(() => {}))) : Promise.resolve();

function icon(x, c, cx, cy, s){
  x.save(); x.translate(cx, cy); x.scale(s / 48, s / 48); x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 3; x.lineCap = x.lineJoin = "round";
  x.beginPath();
  const kind = (GAMES[icon.k] || {}).icon;
  if(kind === "pins"){ [-14, -5, 4, 13].forEach((dx, i) => { x.moveTo(dx, 18); x.lineTo(dx, -8 + (i % 2) * 6); x.lineTo(dx + 3, -14 + (i % 2) * 6); }); x.stroke(); }
  else if(kind === "gorodki"){ x.rect(-18, 6, 36, 8); x.moveTo(-10, 6); x.lineTo(-10, -10); x.moveTo(10, 6); x.lineTo(10, -10); x.moveTo(-14, -10); x.lineTo(14, -10); x.stroke(); }
  else if(kind === "darts"){ [18, 11, 4].forEach(r => { x.moveTo(r, 0); x.arc(0, 0, r, 0, 7); }); x.moveTo(20, -20); x.lineTo(0, 0); x.stroke(); }
  else { x.moveTo(-18, 10); x.bezierCurveTo(-18, -4, -4, -4, -4, 6); x.bezierCurveTo(-4, 16, 10, 16, 10, 2); x.bezierCurveTo(10, -10, 18, -12, 20, -12); x.lineWidth = 6; x.stroke();
    x.beginPath(); x.arc(20, -12, 4.5, 0, 7); x.fill(); }
  x.restore();
}
/* the laser-cut frame: a thin burnt line with small finger-joint teeth, like the box */
function frame(x, m){
  const step = 44, tooth = 9;
  const side = (x0, y0, x1, y1, nx, ny) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(len / step) | 1), ux = (x1 - x0) / len, uy = (y1 - y0) / len, sl = len / n;
    for(let i = 0; i < n; i++){
      const a = i * sl, b = (i + 1) * sl, d = i % 2 ? tooth : 0;
      x.lineTo(x0 + ux * a + nx * d, y0 + uy * a + ny * d); x.lineTo(x0 + ux * b + nx * d, y0 + uy * b + ny * d);
    }
  };
  x.beginPath(); x.moveTo(m, m);
  side(m, m, W - m, m, 0, 1); side(W - m, m, W - m, H - m, -1, 0); side(W - m, H - m, m, H - m, 0, -1); side(m, H - m, m, m, 1, 0);
  x.closePath();
  x.save(); x.shadowColor = "rgba(90,45,15,.55)"; x.shadowBlur = 3; x.strokeStyle = BURN; x.lineWidth = 2.4; x.stroke(); x.restore();
  x.save(); x.strokeStyle = "rgba(59,35,18,.35)"; x.lineWidth = 1; x.strokeRect(m + 26, m + 26, W - 2 * m - 52, H - 2 * m - 52); x.restore();
}
function burnText(x, s, X, Y, font, color, align, ls){
  x.save(); x.font = font; x.textAlign = align || "center"; x.textBaseline = "alphabetic";
  if(ls){ try{ x.letterSpacing = ls + "px"; }catch(e){} }
  x.fillStyle = "rgba(255,240,215,.55)"; x.fillText(s, X, Y + 1.5);
  x.shadowColor = "rgba(80,35,10,.45)"; x.shadowBlur = 2; x.fillStyle = color || BURN; x.fillText(s, X, Y);
  x.restore();
}
/* the medal: a round wooden token with a hole for a cord and the engraved place */
function medal(x, cx, cy, r, n){
  x.save();
  x.strokeStyle = BURN2; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 34, cy - r - 46); x.lineTo(cx, cy - r + 14); x.lineTo(cx + 34, cy - r - 46); x.stroke();
  const g = x.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r);
  g.addColorStop(0, "#b37a46"); g.addColorStop(1, "#6e4526");
  x.shadowColor = "rgba(40,20,5,.45)"; x.shadowBlur = 18; x.shadowOffsetY = 8;
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  x.shadowColor = "transparent";
  if(wood){ x.globalAlpha = .22; x.globalCompositeOperation = "multiply"; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); x.drawImage(wood, cx - r, cy - r, r * 2, r * 2); x.restore(); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; }
  x.strokeStyle = "rgba(30,14,4,.7)"; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r - 12, 0, 7); x.stroke();
  x.fillStyle = "rgba(30,14,4,.75)"; for(let k = 0; k < 24; k++){ const a = k / 24 * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22), 2.2, 0, 7); x.fill(); }
  x.fillStyle = "#f3e3c8"; x.beginPath(); x.arc(cx, cy - r + 14, 7, 0, 7); x.fill();
  x.font = `italic 600 ${r * 1.15}px 'Cormorant Garamond', Georgia, serif`; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "rgba(255,225,180,.35)"; x.fillText(n, cx, cy + 9);
  x.fillStyle = "#24120a"; x.fillText(n, cx, cy + 7);
  x.restore();
}
function wrap(x, s, X, Y, maxW, lh){
  const words = s.split(" "); let line = "", y = Y;
  words.forEach(w => { const t = line ? line + " " + w : w; if(x.measureText(t).width > maxW && line){ x.fillText(line, X, y); line = w; y += lh; } else line = t; });
  if(line) x.fillText(line, X, y);
  return y;
}
function qr(x, text, X, Y, size){
  if(!window.qrcode) return;
  const q = window.qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(), c = size / (n + 2);
  x.fillStyle = "rgba(255,248,236,.9)"; x.fillRect(X, Y, size, size);
  x.fillStyle = BURN;
  for(let r = 0; r < n; r++) for(let k = 0; k < n; k++) if(q.isDark(r, k)) x.fillRect(X + (k + 1) * c, Y + (r + 1) * c, c + .4, c + .4);
}
/* progress: 0…1 how much of the discount figure the laser has burnt (1 = all) */
function draw(cv, cert, lang, progress){
  const L = T[lang] || T.en, x = cv.getContext("2d"), p = progress === undefined ? 1 : progress;
  cv.width = W; cv.height = H;
  x.fillStyle = "#e3cba1"; x.fillRect(0, 0, W, H);
  if(wood){ const s = 1.2; for(let yy = 0; yy < H; yy += wood.height * s) for(let xx = 0; xx < W; xx += wood.width * s) x.drawImage(wood, xx, yy, wood.width * s, wood.height * s); }
  const vg = x.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, W * .85); vg.addColorStop(0, "rgba(255,245,225,.18)"); vg.addColorStop(1, "rgba(90,55,25,.28)");
  x.fillStyle = vg; x.fillRect(0, 0, W, H);
  frame(x, 44);
  burnText(x, "Karlo_design", W / 2, 168, "600 72px 'Cormorant Garamond', Georgia, serif");
  burnText(x, L.t, W / 2, 222, "600 26px Manrope, Arial, sans-serif", BURN, "center", 9);
  /* the figure */
  const fig = `−${cert.pct}%`;
  x.save(); x.font = "700 300px Manrope, 'Arial Black', Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "alphabetic";
  const fw = x.measureText(fig).width, fx0 = W / 2 - fw / 2;
  x.beginPath(); x.rect(0, 0, fx0 + fw * p, H); x.clip();
  x.fillStyle = "rgba(255,230,200,.5)"; x.fillText(fig, W / 2, 532);
  x.shadowColor = "rgba(120,20,10,.35)"; x.shadowBlur = 6; x.fillStyle = RED; x.fillText(fig, W / 2, 528);
  x.lineWidth = 3; x.strokeStyle = "#b5231c"; x.strokeText(fig, W / 2, 528);
  x.restore();
  if(p < 1){
    const lx = fx0 + fw * p, ly = 300 + (Math.sin(p * 40) * .5 + .5) * 230;
    const g = x.createRadialGradient(lx, ly, 0, lx, ly, 46); g.addColorStop(0, "rgba(255,255,240,1)"); g.addColorStop(.25, "rgba(255,170,90,.9)"); g.addColorStop(1, "rgba(255,90,40,0)");
    x.fillStyle = g; x.beginPath(); x.arc(lx, ly, 46, 0, 7); x.fill();
    x.strokeStyle = "rgba(255,80,60,.55)"; x.lineWidth = 2; x.beginPath(); x.moveTo(lx, 60); x.lineTo(lx, ly); x.stroke();
  }
  medal(x, W / 2, 690, 92, String(cert.place || ""));
  burnText(x, `${cert.place} ${L.place}`, W / 2, 828, "600 22px Manrope, Arial, sans-serif", BURN2, "center", 6);
  burnText(x, cert.name || "", W / 2, 908, "italic 400 74px 'Cormorant Garamond', Georgia, serif");
  const gn = gameName(cert.game, lang), dt = date(msOf(cert.createdAt));
  x.save(); x.font = "500 28px Manrope, Arial, sans-serif"; const gw = x.measureText(`${gn} · ${dt}`).width; x.restore();
  icon.k = cert.game; icon(x, BURN, W / 2 - gw / 2 - 28, 958, 40);
  burnText(x, `${gn} · ${dt}`, W / 2 + 12, 968, "500 28px Manrope, Arial, sans-serif", BURN, "center");
  /* the code, as if engraved into a darker plate */
  const cw = 640, ch = 92, cx0 = 92, cy0 = 1010;
  x.save(); x.fillStyle = "rgba(59,35,18,.12)"; x.strokeStyle = "rgba(59,35,18,.6)"; x.lineWidth = 2;
  x.beginPath(); x.roundRect ? x.roundRect(cx0, cy0, cw, ch, 14) : x.rect(cx0, cy0, cw, ch); x.fill(); x.stroke(); x.restore();
  burnText(x, L.code.toUpperCase(), cx0 + 22, cy0 + 30, "600 16px Manrope, Arial, sans-serif", BURN2, "left", 5);
  burnText(x, cert.code || "", cx0 + 22, cy0 + 76, "700 44px ui-monospace, Menlo, Consolas, monospace", "#2a160a", "left", 4);
  x.save(); x.font = "500 24px Manrope, Arial, sans-serif"; x.fillStyle = BURN; x.textAlign = "left";
  wrap(x, L.d.replace("{p}", cert.pct + " %").replace("{u}", date(msOf(cert.expiresAt))), cx0, 1150, cw, 34);
  x.restore();
  qr(x, SITE + "constructor.html?cert=" + encodeURIComponent(cert.code || ""), 780, 1000, 210);
  burnText(x, L.scan, 885, 1238, "500 15px Manrope, Arial, sans-serif", BURN2, "center");
  burnText(x, "@karlo_design · Keskustori 4, Tampere", W / 2, 1272, "500 22px Manrope, Arial, sans-serif", BURN2, "center", 2);
}
async function prep(){ await Promise.all([woodImg, fontsReady()]); }
function animate(cv, cert, lang){
  return prep().then(() => new Promise(res => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, t0 = performance.now(), dur = 1700;
    if(reduce){ draw(cv, cert, lang, 1); res(); return; }
    const f = now => { const p = Math.min(1, (now - t0) / dur); draw(cv, cert, lang, p < 1 ? .02 + .98 * (1 - Math.pow(1 - p, 2)) : 1); if(p < 1) requestAnimationFrame(f); else res(); };
    requestAnimationFrame(f);
  }));
}
async function canvas(cert, lang){ await prep(); const c = document.createElement("canvas"); draw(c, cert, lang, 1); return c; }
const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };
async function png(cert, lang){ const c = await canvas(cert, lang); return new Promise(r => c.toBlob(b => { save(b, cert.code + ".png"); r(b); }, "image/png")); }
/* a one-page PDF with the picture (JPEG inside), 540 × 675 pt */
async function pdf(cert, lang){
  const c = await canvas(cert, lang), jpg = atob(c.toDataURL("image/jpeg", .92).split(",")[1]);
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const add = s => { const b = typeof s === "string" ? enc.encode(s) : s; parts.push(b); len += b.length; };
  const bin = Uint8Array.from(jpg, ch => ch.charCodeAt(0)), cs = "q 540 0 0 675 0 0 cm /Im0 Do Q";
  add("%PDF-1.4\n%\xE2\xE3\n");
  const obj = (n, body) => { offs[n] = len; add(`${n} 0 obj\n`); body(); add("\nendobj\n"); };
  obj(1, () => add("<</Type/Catalog/Pages 2 0 R>>"));
  obj(2, () => add("<</Type/Pages/Kids[3 0 R]/Count 1>>"));
  obj(3, () => add("<</Type/Page/Parent 2 0 R/MediaBox[0 0 540 675]/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>"));
  obj(4, () => { add(`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${bin.length}>>\nstream\n`); add(bin); add("\nendstream"); });
  obj(5, () => add(`<</Length ${cs.length}>>\nstream\n${cs}\nendstream`));
  const x = len; add(`xref\n0 6\n0000000000 65535 f \n` + [1, 2, 3, 4, 5].map(n => String(offs[n]).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  const blob = new Blob(parts, {type:"application/pdf"}); save(blob, cert.code + ".pdf"); return blob;
}
window.KDCert = {draw:(cv, c, l, p) => prep().then(() => draw(cv, c, l, p)), animate, png, pdf, gameName, date:ms => date(msOf(ms))};
})();
