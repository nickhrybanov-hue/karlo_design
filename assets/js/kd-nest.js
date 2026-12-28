/* Karlo_design — the closest layout of the parts on the plywood (owner, Dec 28 2026: «не совсем компактно все детальки расположены… кнопку перестроить макет, и оно автоматически
   перестраивается… максимально компактно»). The usual layout (kd-sheet.js) packs the RECTANGLES round the parts and keeps the order of the building; this one packs the real OUTLINES:
   parts lie in the bays and in the holes of others, turned by 0, 90, 180 or 270°.
   KDNest.run(parts, {W, H, gap, edge, seed, ms, best, tick}) → {n, last, place:[{i, s, x, y, rot, flip}]}   parts = [{outer, holes, bend}] · n = sheets, last = mm used on the last one
   The plywood is a grid of 1 mm. A part asks for all cells it touches; once laid it blocks all cells nearer than `gap`: two parts are never closer than `gap` mm.
   A try = the parts in some row, each to the highest free place. Some rows by size first, then changes of the best row for `ms` milliseconds.
   The same file is the page's script and the worker: KDNest.start(parts, opt, tick) → {done:Promise, stop()} runs up to 4 workers with different seeds. Test: tests/kits/nest.cjs */
(function(root){
"use strict";
const box = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for(const [x, y] of P){ if(x < a) a = x; if(y < b) b = y; if(x > c) c = x; if(y > d) d = y; } return {x:a, y:b, w:c - a, h:d - b}; };
/* the place of a part's own mm on the sheet: the same as KDSheet.tf */
const tf = (b, rot, flip) => ([x, y]) => { const u = x - b.x, v = y - b.y, w = rot ? b.h : b.w, h = rot ? b.w : b.h, U = rot ? b.h - v : u, V = h - (rot ? u : v); return flip ? [w - U, h - V] : [U, V]; };
const seg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - a[0] - k * dx, py - a[1] - k * dy); };
/* does the line a–b come into the cell x…x+1, y…y+1? */
const hits = (x, y, a, b) => { let t0 = 0, t1 = 1; for(const [p, d, lo] of [[a[0], b[0] - a[0], x], [a[1], b[1] - a[1], y]]){ if(Math.abs(d) < 1e-12){ if(p <= lo + 1e-6 || p >= lo + 1 - 1e-6) return false; } else { let u = (lo + 1e-6 - p) / d, v = (lo + 1 - 1e-6 - p) / d; if(u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if(t0 > t1) return false; } } return true; };
/* cells of a shape: g = 0 → the cells it touches; g > 0 → all nearer than g. The picture starts at −pad */
function cells(rings, w, h, g, pad){ const X = Math.ceil(w - 1e-6) + 2 * pad, Y = Math.ceil(h - 1e-6) + 2 * pad, M = new Uint8Array(X * Y);
  for(let y = 0; y < Y; y++){ const c = y - pad + .5, q = []; rings.forEach(R => { for(let i = 0, j = R.length - 1; i < R.length; j = i++) if((R[i][1] > c) !== (R[j][1] > c)) q.push(R[i][0] + (c - R[i][1]) / (R[j][1] - R[i][1]) * (R[j][0] - R[i][0])); }); q.sort((a, b) => a - b); for(let k = 0; k + 1 < q.length; k += 2) for(let x = Math.max(0, Math.ceil(q[k] + pad - .5)); x < X && x + .5 - pad <= q[k + 1]; x++) M[y * X + x] = 1; }
  rings.forEach(R => { for(let i = 0, j = R.length - 1; i < R.length; j = i++){ const a = R[j], b = R[i], x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - g) + pad), x1 = Math.min(X - 1, Math.floor(Math.max(a[0], b[0]) + g) + pad), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - g) + pad), y1 = Math.min(Y - 1, Math.floor(Math.max(a[1], b[1]) + g) + pad);
    for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++){ if(M[y * X + x]) continue; const u = x - pad, v = y - pad; if(hits(u, v, a, b)){ M[y * X + x] = 1; continue; } if(!g) continue; const e = p => Math.hypot(Math.max(u - p[0], 0, p[0] - u - 1), Math.max(v - p[1], 0, p[1] - v - 1)); if(Math.min(e(a), e(b), seg(u, v, a, b), seg(u + 1, v, a, b), seg(u, v + 1, a, b), seg(u + 1, v + 1, a, b)) < g - 1e-6) M[y * X + x] = 1; } } });
  return {X, Y, M}; }
const words = ({X, Y, M}) => { const n = (X + 31) >> 5, B = new Uint32Array(n * Y); for(let y = 0; y < Y; y++) for(let x = 0; x < X; x++) if(M[y * X + x]) B[y * n + (x >> 5)] |= 1 << (x & 31); return {n, Y, B}; };

function prepare(parts, o){ const kinds = new Map(), S = [], of = parts.map(p => { const b = box(p.outer), key = (p.bend ? "b" : "") + [p.outer, ...(p.holes || [])].map(r => r.map(q => Math.round((q[0] - b.x) * 100) + "," + Math.round((q[1] - b.y) * 100)).join(" ")).join("|"); if(kinds.has(key)) return kinds.get(key); const k = S.length; kinds.set(key, k);
    let area = 0; [p.outer, ...(p.holes || [])].forEach((r, z) => { let a = 0; r.forEach((q, i) => { const n = r[(i + 1) % r.length]; a += q[0] * n[1] - n[0] * q[1]; }); area += (z ? -1 : 1) * Math.abs(a / 2); });
    const T = [], seen = new Set(); for(const [rot, flip] of p.bend ? [[false, false], [false, true]] : [[false, false], [true, false], [false, true], [true, true]]){ const w = rot ? b.h : b.w, h = rot ? b.w : b.h; if(w > o.W - 2 * o.edge + 1e-6 || h > o.H - 2 * o.edge + 1e-6) continue; const f = tf(b, rot, flip), R = [p.outer, ...(p.holes || [])].map(r => r.map(f)), a = cells(R, w, h, 0, 0), id = a.X + ":" + a.M.join(""); if(seen.has(id)) continue; seen.add(id);
      const pad = Math.ceil(o.gap), run = new Int16Array(a.X * a.Y); for(let y = 0; y < a.Y; y++) for(let x = 0, s = 0; x < a.X; x++){ if(!a.M[y * a.X + x]) s = x + 1; run[y * a.X + x] = s; }
      const rows = []; for(let step = a.Y; step >= 1; step = step >> 1) for(let y = step - 1; y < a.Y; y += step) if(!rows.includes(y)) rows.push(y); if(!rows.includes(0)) rows.unshift(0);
      T.push({rot, flip, w, h, X:a.X, Y:a.Y, run, rows, thin:words(a), fat:words(cells(R, w, h, o.gap, pad)), pad, t:T.length}); }
    S.push({T, area, box:b.w * b.h, side:Math.max(b.w, b.h), low:Math.min(b.w, b.h)}); return k; });
  return {S, of}; }

function run(parts, opt){
  const o = Object.assign({W:300, H:300, gap:2, edge:3, seed:1, ms:3000}, opt), {S, of} = prepare(parts, o), GW = Math.floor(o.W - 2 * o.edge + 1e-6), GH = Math.floor(o.H - 2 * o.edge + 1e-6), N = (GW + 31 >> 5) + 2, now = () => (root.performance || Date).now(), t0 = now();
  if(of.some(k => !S[k].T.length)) return null;
  let seed = (o.seed * 7919 + 13) % 2147483647; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, NT = S.length * 4;
  const sheet = () => ({occ:new Uint32Array(N * GH), cur:new Int32Array(NT).fill(0), low:0});
  /* the first free place of a turned part, row by row; −1 = none. A sheet only fills up, so the next equal part starts where the last search ended */
  function find(sh, k, T, top){ const {rows, thin, run:R, X} = T, {n, B} = thin, xm = GW - Math.ceil(T.w - 1e-6), ym = Math.min(top, GH - Math.ceil(T.h - 1e-6)), c = k * 4 + T.t, O = sh.occ; let p = sh.cur[c]; if(p < 0 || xm < 0) return -1;
    let y = Math.floor(p / GW), x = p % GW;
    for(; y <= ym; y++, x = 0) next: while(x <= xm){ const s = x & 31, w0 = x >> 5; for(let q = 0; q < rows.length; q++){ const r = rows[q], a = r * n, b = (y + r) * N + w0; for(let j = 0; j < n; j++){ const v = B[a + j]; if(!v) continue; let hit = O[b + j] & (v << s), at = b + j; if(!hit && s){ hit = O[b + j + 1] & (v >>> (32 - s)); at++; }
          if(hit){ const cell = (at - (y + r) * N) * 32 + 31 - Math.clz32(hit); x = cell - R[r * X + cell - x] + 1; continue next; } } } sh.cur[c] = y * GW + x; return y * GW + x; }
    if(ym === GH - Math.ceil(T.h - 1e-6)) sh.cur[c] = -1; else sh.cur[c] = Math.max(sh.cur[c], y * GW); return -1; }
  function put(sh, T, x, y){ const {n, Y, B} = T.fat, p = T.pad; for(let r = 0; r < Y; r++){ const Yy = y + r - p; if(Yy < 0 || Yy >= GH) continue; for(let j = 0; j < n; j++){ const v = B[r * n + j]; if(!v) continue; const b = x - p + j * 32, s = b & 31, w = b >> 5; if(w >= 0 && w < N) sh.occ[Yy * N + w] |= v << s; if(s && w + 1 >= 0 && w + 1 < N) sh.occ[Yy * N + w + 1] |= v >>> (32 - s); } } sh.low = Math.max(sh.low, y + T.h); }
  function lay(row, lam, limit){ const Q = [], place = []; for(const i of row){ const k = of[i], K = S[k]; let hit = null;
      for(let s = 0; s <= Q.length && !hit; s++){ if(s === Q.length){ if(s >= limit) return null; Q.push(sheet()); } let best = 1e9; for(const T of K.T){ const p = find(Q[s], k, T, Math.floor(Math.min(1e6, best - lam * T.h))); if(p < 0) continue; const y = Math.floor(p / GW), c = y + lam * T.h + (p % GW) / 1e4; if(c < best){ best = c; hit = {s, x:p % GW, y, T}; } } }
      put(Q[hit.s], hit.T, hit.x, hit.y); place.push({i, s:hit.s, x:hit.x + o.edge, y:hit.y + o.edge, rot:hit.T.rot, flip:hit.T.flip}); }
    /* the sheet with the least wood last: what is left of it is the useful rest */
    let m = 0; Q.forEach((q, j) => { if(q.low < Q[m].low) m = j; }); const z = Q.length - 1; if(m !== z) place.forEach(q => { q.s = q.s === m ? z : q.s === z ? m : q.s; });
    return {n:Q.length, last:Math.min(o.H, Q[m].low + 2 * o.edge), place, row, lam}; }
  const less = (a, b) => !b || a.n < b.n || a.n === b.n && a.last < b.last - .01, keys = [k => k.box, k => k.side * 1e3 + k.low, k => k.area, k => k.low * 1e3 + k.side], LAM = [1, .5, .8, .2];
  let best = null, me = null, tries = 0, still = 0; const cap = () => best ? best.n : 1e9;
  const sorted = (f, noise) => of.map((k, i) => [i, f(S[k]) * (1 + noise * (rnd() - .5))]).sort((a, b) => b[1] - a[1]).map(q => q[0]);
  for(;;){ let r;
    if(o.row && tries < 4) r = lay(o.row, LAM[tries], 1e9);   /* go on from the layout found before */
    else if(tries < 8) r = lay(sorted(keys[(tries + o.seed) % 4], tries < 4 && o.seed === 1 ? 0 : .25), LAM[(tries >> 2) + (tries + o.seed) % 2 * 2], cap());
    else if(still > 60){ r = lay(sorted(keys[Math.floor(rnd() * 4)], .5), LAM[Math.floor(rnd() * 4)], cap() + 1); me = r; still = 0; }
    else { const row = (me || best).row.slice(), n = row.length; for(let c = 1 + Math.floor(rnd() * 3); c--;){ const a = Math.floor(rnd() * n), b = Math.floor(rnd() * n); if(rnd() < .5){ const t = row[a]; row[a] = row[b]; row[b] = t; } else row.splice(b, 0, row.splice(a, 1)[0]); } r = lay(row, rnd() < .15 ? LAM[Math.floor(rnd() * 4)] : (me || best).lam, cap() + 1); still++; }
    tries++; if(r && !(me && less(me, r))){ if(!me || less(r, me)) still = 0; me = r; } if(r && less(r, best)){ best = r; if(o.tick) o.tick(best, tries); }
    if(now() - t0 > o.ms) break; }
  return best && {n:best.n, last:best.last, place:best.place, tries}; }

/* ---------- in the page: several workers, the best of them ---------- */
const slim = parts => parts.map(p => ({outer:p.outer, holes:p.holes || [], bend:!!p.bend})), better = (a, b) => !b || a.n < b.n || a.n === b.n && a.last < b.last - .01 ? a : b;
const SRC = root.document && document.currentScript ? document.currentScript.src : "";
function start(parts, opt, tick){ const P = slim(parts), o = Object.assign({}, opt), W = []; let best = null, end; const stop = () => { W.forEach(w => w.terminate()); W.length = 0; end(best); };
  const done = new Promise((ok, no) => { end = ok; const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)); let open = n, lost = 0;
    const fin = () => { if(--open) return; W.forEach(w => w.terminate()); if(best || lost < n) return ok(best); setTimeout(() => { try{ ok(run(P, Object.assign({}, o, {ms:Math.min(o.ms || 3000, 1500)}))); }catch(e){ no(e); } }, 0); };   /* no workers here: a short try in the page itself */
    for(let i = 0; i < n; i++){ let w; try{ w = new Worker(SRC); }catch(e){ lost++; setTimeout(fin, 0); continue; } W.push(w); w.onmessage = e => { const r = e.data.r; if(r){ const b = better(r, best); if(b !== best){ best = b; if(tick) tick(b); } } if(e.data.end) fin(); }; w.onerror = () => { lost++; fin(); }; w.postMessage({parts:P, o:Object.assign({}, o, {seed:(o.seed || 1) + i * 101, row:i % 2 ? null : o.row})}); } });
  return {done, stop}; }
/* ---------- the buttons: KDNest.bar({model, size, change}) → an element for the page (the laboratory and the master's orders) ---------- */
const TX = {
  ru:{go:"Уложить плотнее", more:"Перестроить ещё раз", back:"Вернуть по порядку сборки", hint:"Детали лягут вплотную, одна в вырез другой: меньше фанеры. Но номера на листах перемешаются.", work:"Укладываю… {s}", none:"Сначала откройте изделие.", big:"Деталь больше листа {z} мм. Возьмите лист побольше.", won:"Готово: было {a}, стало {b}.", same:"Готово: {b}.", rest:"На последнем листе свободна полоса {w} × {h} мм.", stay:"Плотнее не получилось, оставлена прежняя укладка: {b}. Можно попробовать ещё раз.", on:"Плотная укладка: {b}.", off:"Снова по порядку сборки: {b}.", err:"Не получилось уложить. Попробуйте ещё раз.", n:k => k + (k % 10 === 1 && k % 100 !== 11 ? " лист" : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 10 || k % 100 >= 20) ? " листа" : " листов")},
  uk:{go:"Укласти щільніше", more:"Перебудувати ще раз", back:"Повернути за порядком складання", hint:"Деталі ляжуть впритул, одна у виріз іншої: менше фанери. Але номери на листах перемішаються.", work:"Укладаю… {s}", none:"Спершу відкрийте виріб.", big:"Деталь більша за лист {z} мм. Візьміть більший лист.", won:"Готово: було {a}, стало {b}.", same:"Готово: {b}.", rest:"На останньому листі вільна смуга {w} × {h} мм.", stay:"Щільніше не вийшло, залишено попереднє укладання: {b}. Можна спробувати ще раз.", on:"Щільне укладання: {b}.", off:"Знову за порядком складання: {b}.", err:"Не вдалося укласти. Спробуйте ще раз.", n:k => k + (k % 10 === 1 && k % 100 !== 11 ? " лист" : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 10 || k % 100 >= 20) ? " листи" : " листів")},
  fi:{go:"Lado tiiviimmin", more:"Järjestä uudelleen", back:"Palauta kokoamisjärjestys", hint:"Osat tulevat aivan lähekkäin, toinen toisensa koloon: vaneria kuluu vähemmän. Numerot menevät levyillä sekaisin.", work:"Ladon… {s}", none:"Avaa ensin malli.", big:"Jokin osa on suurempi kuin levy {z} mm. Valitse suurempi levy.", won:"Valmis: ennen {a}, nyt {b}.", same:"Valmis: {b}.", rest:"Viimeisellä levyllä on vapaana {w} × {h} mm.", stay:"Tiiviimpää ei löytynyt, edellinen jäi: {b}. Voit yrittää uudelleen.", on:"Tiivis ladonta: {b}.", off:"Taas kokoamisjärjestyksessä: {b}.", err:"Ladonta ei onnistunut. Yritä uudelleen.", n:k => k + (k === 1 ? " levy" : " levyä")},
  en:{go:"Pack closer", more:"Rearrange again", back:"Back to building order", hint:"Parts lie close together, one in the bay of another: less plywood. But the numbers get mixed over the sheets.", work:"Packing… {s}", none:"Open a piece first.", big:"A part is bigger than the {z} mm sheet. Take a bigger sheet.", won:"Done: it was {a}, now {b}.", same:"Done: {b}.", rest:"On the last sheet {w} × {h} mm is free.", stay:"No closer layout found, the previous one stays: {b}. You can try again.", on:"Close layout: {b}.", off:"Building order again: {b}.", err:"The packing did not work. Try again.", n:k => k + (k === 1 ? " sheet" : " sheets")}};
let round = 0; const live = new Set();
/* how far the last sheet is used, mm from its top */
const lowOf = L => { const s = L.sheets.map(q => Math.max(...q.place.map(p => p.y + (p.rot ? p.b.w : p.b.h)))); return Math.min(...s); };
function bar(o){ const e = document.createElement("div"); e.className = "kd-nest"; e.innerHTML = '<div><button type="button" class="btn" data-nest="go"><span></span></button><button type="button" class="btn" data-nest="back" hidden><span></span></button></div><p role="status" aria-live="polite"></p>';
  const [go, back] = e.querySelectorAll("button"), p = e.querySelector("p"), T = () => TX[o.lang || (root.KD && KD.lang)] || TX.en, f = (t, m) => Object.entries(m).reduce((s, [k, v]) => s.replace("{" + k + "}", v), t); let job = null, said = "", sig = "";
  const rest = (z, low) => { const h = Math.floor(z[1] - low); return h >= 25 ? " " + f(T().rest, {w:z[0], h}) : ""; };
  function draw(){ const t = T(), m = o.model(), z = KDSheet.size(o.size()) || [300, 300], K = m && KDSheet.kept(m, z), s = m ? m.parts.length + "|" + z + "|" + !!K : ""; if(s !== sig && !job){ sig = s; said = ""; } go.firstChild.textContent = K ? t.more : t.go; back.firstChild.textContent = t.back; back.hidden = !K || !!job; go.disabled = !!job; if(!job) p.textContent = said || (K ? f(t.on, {b:t.n(KDSheet.used(m, z))}) + rest(z, lowOf(KDSheet.layout(m, z)) + 3) : t.hint); }
  const tell = () => { live.forEach(b => { if(b.isConnected || b === e) b.kdDraw(); else live.delete(b); }); };
  go.addEventListener("click", async () => { if(job) return; const t = T(), m = o.model(), z = KDSheet.size(o.size()) || [300, 300]; if(!m){ said = t.none; sig = ""; p.textContent = said; return; }
    const K = KDSheet.kept(m, z), L = KDSheet.layout(m, z); if(KDSheet.big(m, z)){ p.textContent = f(t.big, {z:KDSheet.txt(z)}); return; }
    const was = {n:L.sheets.length, last:lowOf(L) + 3}; job = start(m.parts, {W:z[0], H:z[1], ms:o.ms || (m.parts.length > 200 ? 9000 : 6000), seed:1 + (Date.now() / 1000 + ++round * 37 | 0) % 99991, row:K ? K.map(q => q.i) : null}, r => { p.textContent = f(t.work, {s:t.n(r.n) + ", " + Math.round(r.last) + " / " + z[1] + " " + (root.KD && /ru|uk/.test(KD.lang) || o.lang === "ru" ? "мм" : "mm")}); });
    p.textContent = f(t.work, {s:""}); go.disabled = true; back.hidden = true; let r = null; try{ r = await job.done; }catch(x){} job = null;
    if(!r) said = t.err; else if(r.n > was.n || r.n === was.n && r.last > was.last - .01) said = f(t.stay, {b:t.n(was.n)}); else { KDSheet.keep(m, z, r.place); said = (r.n < was.n ? f(t.won, {a:t.n(was.n), b:t.n(r.n)}) : f(t.same, {b:t.n(r.n)})) + rest(z, r.last); }
    const now = o.model(); sig = now ? now.parts.length + "|" + (KDSheet.size(o.size()) || [300, 300]) + "|" + !!KDSheet.kept(now, o.size()) : ""; if(now !== m) said = ""; o.change(); tell(); });
  back.addEventListener("click", () => { const m = o.model(), z = o.size(); if(job || !m) return; KDSheet.drop(m, z); const t = T(); said = f(t.off, {b:t.n(KDSheet.layout(m, z).sheets.length)}); sig = m.parts.length + "|" + (KDSheet.size(z) || [300, 300]) + "|false"; o.change(); tell(); });
  e.kdDraw = draw; live.add(e); draw(); return e; }
if(root.document){ const st = document.createElement("style"); st.textContent = ".kd-nest{display:grid;gap:8px;margin:0 0 12px}.kd-nest>div{display:flex;flex-wrap:wrap;gap:10px}.kd-nest .btn{min-height:46px;height:auto;max-width:100%;white-space:normal;letter-spacing:.06em;padding-left:22px;padding-right:22px}@media(max-width:620px){.dk-ctrl>.kd-nest{padding:12px 4px 0}}.kd-nest .btn:disabled{opacity:.55;cursor:default}.kd-nest [hidden]{display:none!important}.kd-nest p{margin:0;font:500 13px/1.45 var(--fb);color:var(--mut)}.kcut .kd-nest{margin:0;display:grid}.kcut .kd-nest p{min-height:1.45em}"; document.head.appendChild(st); }
root.KDNest = {run, start, bar, box, tf, better};
if(!root.document && typeof root.importScripts === "function") root.onmessage = e => { const pick = r => ({n:r.n, last:r.last, place:r.place}); let at = 0; const r = run(e.data.parts, Object.assign({}, e.data.o, {tick:b => { if(Date.now() - at > 120){ at = Date.now(); root.postMessage({r:pick(b)}); } }})); root.postMessage({r:r && pick(r), end:1}); };
})(typeof window !== "undefined" ? window : self);
