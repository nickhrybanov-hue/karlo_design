/* Karlo_design — several orders on one sheet of plywood (owner, Dec 29 2026: «показать общий DXF файл всех заказов, которые я выбрал, чтобы все заказы с галочками шли в один лист фанеры,
   если они помещаются… загрузить в один макет выбранные файлы, ввести размер листа»). Used by the master's orders (kd-orders.js).
   KDJoin.kit(model) → parts as they go into the file, with the beam and the toothpick holes of their own order (KDSheet.bake) · KDJoin.box(dxf) → the parts of a box, read from its own file.
   KDJoin.open({items:[{name, who, ply, parts}], bad, size:[w, h], load, say, resize}) lays them closely (kd-nest.js) and shows the sheets; load = also saves the file at once.
   Only orders of the same plywood share a sheet. Every order has its colour on the picture; the engraved number is «order-part» (2-14), so equal numbers of two pieces cannot be mixed up.
   In groups (owner, Dec 29: «пусть разбивает его по группам… и он должен подписывать. Прямо на макете гравировочка должна быть. Самолет грузовой первый идет, потом самолет моноплан»):
   every order is packed by itself into a block, its number and name are engraved on the free wood over it, the blocks follow in the order of the list. mix = all parts together, closest, no names.
   One sheet → one DXF. More sheets or several thicknesses → a ZIP, one DXF for each sheet. Test: node tests/orders-join.cjs */
(() => {
"use strict";
const TINT = ["#e7cfa1", "#a9cfe6", "#b9ddb0", "#f0b9a4", "#d3bfe8", "#f2dc7e", "#a5ded3", "#efb5cf", "#c9cdb0", "#d9b48c"];
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]), dec = v => String(+(+v).toFixed(2)).replace(".", ","), $ = (q, r) => (r || document).querySelector(q);
const word = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c, sheets = n => n + " " + word(n, "лист", "листа", "листов");
const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [a, b] = P[i], [d, e] = P[j]; if((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const kit = m => { const no = window.KDNum ? KDNum.nos(m) : null; return m.parts.map((p, i) => Object.assign(KDSheet.bake(p), {num:no ? no[i] : i + 1})); };
/* a box has its own builder: its file is taken apart again into outlines, holes and engraving (all polylines, y up) */
function box(dxf){
  const L = dxf.split(/\r?\n/).map(s => s.trim()), P = []; let e = null, v = false;
  for(let j = 0; j + 1 < L.length; j += 2){ const c = L[j], x = L[j + 1]; if(c === "0"){ if(x === "POLYLINE"){ e = {l:"", z:0, p:[]}; v = false; P.push(e); } else if(x === "VERTEX" && e){ e.p.push([0, 0]); v = true; } else e = null; } else if(e){ if(v){ if(c === "10") e.p[e.p.length - 1][0] = +x; if(c === "20") e.p[e.p.length - 1][1] = +x; } else { if(c === "8") e.l = x; if(c === "70") e.z = +x & 1; } } }
  const parts = P.filter(q => q.l === "CUT_OUTER").map((q, i) => ({name:"box" + i, outer:q.p, holes:[], marks:[], baked:true, raw:true})), of = q => parts.find(p => q.p.some(([x, y]) => inP(p.outer, x, y)));
  P.forEach(q => { if(q.l === "CUT_OUTER") return; const p = of(q); if(!p) return; if(q.l === "CUT_INNER") p.holes.push(q.p); else p.marks.push({k:q.z ? "poly" : "line", pts:q.p, lw:.2}); }); return parts;
}
/* one model of all orders of a thickness */
function merge(items){ const many = items.length > 1, parts = [], nos = []; items.forEach((it, k) => it.parts.forEach(p => { parts.push(Object.assign({}, p, {tint:TINT[(it.n - 1) % TINT.length]})); nos.push(p.num ? many ? it.n + "-" + p.num : p.num : 0); })); return {parts, nos, items}; }
let job = null, cur = null, mix = false, busy = false;
const HEAD = 9, FREE = 2, title = (it, k, n) => `${it.n} · ${String(it.name).replace(/\s+/g, " ").trim()}${n > 1 ? ` (${k} из ${n})` : ""}`;
const wide = t => { const G = window.KDGlyphs && KDGlyphs.rings(t, 0, 0, 1); if(!G || !G.length) return 0; const X = G.flat().map(q => q[0]); return Math.max(...X) - Math.min(...X); }, clean = t => [...t].filter(c => window.KDGlyphs && KDGlyphs.rings(c, 0, 0, 1)).join("").trim();
/* the blocks of one order in a column w mm wide: [{w, h, place, side}] or null = a part does not fit. The name stands over the parts; where they need the whole height, at the left side */
async function blocks(it, w, H, ms, seed, on){
  for(const side of [false, true]){ const W0 = side ? w - HEAD : w, H0 = side ? H : H - HEAD; job = KDNest.start(it.parts, {W:W0, H:H0, edge:1, ms, seed}, () => {}); const r = await job.done; job = null; if(!on()) return null; if(!r) continue;
    const S = Array.from({length:r.n}, () => ({place:[], h:0, side})); r.place.forEach(q => { const b = KDNest.box(it.parts[q.i].outer), s = S[q.s]; s.place.push(q); s.h = Math.max(s.h, q.y + (q.rot ? b.w : b.h) + 1); });
    return S.map(s => Object.assign(s, {h:s.h + (side ? 0 : HEAD)})); }
  return null;
}
/* blocks in columns, in the order of the list; tried with 1 to 4 columns: the fewest sheets win, then the shortest layout */
async function group(items, size, seed, on, tick){
  const W = size[0] - 2 * FREE, H = size[1] - 2 * FREE, off = []; let o = 0; items.forEach(it => { off.push(o); o += it.parts.length; });
  const cols = [1, 2, 3, 4].filter(c => c === 1 || c <= items.length * 2 && W / c >= 70), ms = Math.max(350, Math.min(1600, 24000 / (items.length * cols.length))), memo = new Map(); let best = null, step = 0;
  const get = async (k, w) => { const id = k + "|" + w; if(!memo.has(id)) memo.set(id, await blocks(items[k], w, H, ms, seed, on)); return memo.get(id); };
  for(const c of cols){ const cw = Math.floor(W / c), sh = [], place = [], notes = []; let ok = true;
    for(let k = 0; k < items.length && ok; k++){ tick(++step, items.length * cols.length); let B = null, span = 0; while(!B && span < c){ span++; B = await get(k, span === c ? W : cw * span); if(!on()) return null; } if(!B){ ok = false; break; }
      const bw = span === c ? W : cw * span;
      B.forEach((b, n) => { let at = null; for(let s = 0; !at; s++){ if(s === sh.length) sh.push(new Array(c).fill(0)); let y0 = 1e9; for(let q = 0; q + span <= c; q++){ const y = Math.max(...sh[s].slice(q, q + span)); if(y < y0 - .01 && y + b.h <= H + .01){ y0 = y; at = {s, q, y}; } } }
        for(let q = at.q; q < at.q + span; q++) sh[at.s][q] = at.y + b.h;
        const X = FREE + at.q * cw, Y = FREE + at.y, dx = X + (b.side ? HEAD : 0), dy = Y + (b.side ? 0 : HEAD); b.place.forEach(q => place.push(Object.assign({}, q, {i:off[k] + q.i, s:at.s, x:q.x + dx, y:q.y + dy})));
        const t = clean(title(items[k], n + 1, B.length)), z = Math.min(6.5, ((b.side ? b.h : bw) - 4) / (wide(t) || 1)), len = wide(t) * z;
        notes.push(b.side ? {s:at.s, text:t, x:X + HEAD / 2 + .5, y:Y + b.h - 2 - len / 2, size:z, rot:true} : {s:at.s, text:t, x:X + 2 + len / 2, y:Y + HEAD / 2 + .5, size:z}); }); }
    if(!ok) continue; const last = Math.max(...sh[sh.length - 1]) + 2 * FREE, r = {n:sh.length, last, place, notes}; if(!best || r.n < best.n || r.n === best.n && r.last < best.last - 1) best = r; }
  return best;
}
async function lay(o, size, seed, tick, on){
  on = on || (() => true);
  const G = new Map(); o.items.forEach((it, i) => { it.n = i + 1; const k = dec(it.ply); if(!G.has(k)) G.set(k, []); G.get(k).push(it); }); const out = [];
  for(const [ply, items] of G){ const m = merge(items); if(m.parts.some(p => { const b = KDNest.box(p.outer), s = Math.min(b.w, b.h), l = Math.max(b.w, b.h); return s > Math.min(...size) - 6 || l > Math.max(...size) - 6; })){ const who = items.filter(it => it.parts.some(p => { const b = KDNest.box(p.outer); return Math.min(b.w, b.h) > Math.min(...size) - 6 || Math.max(b.w, b.h) > Math.max(...size) - 6; })); return {big:who.map(w => w.name)}; }
    if(!mix){ const r = await group(items, size, seed, on, (a, b) => tick(ply, {part:Math.round(a / b * 100)})); if(!on()) return {err:true}; if(r){ Object.assign(m, {place:r.place, notes:r.notes, n:r.n, last:r.last, ply}); out.push(m); continue; } }
    job = KDNest.start(m.parts, {W:size[0], H:size[1], ms:m.parts.length > 200 ? 9000 : 5000, seed}, r => tick(ply, r)); const r = await job.done; job = null; if(!r) return {err:true}; m.place = r.place; m.n = r.n; m.last = r.last; m.ply = ply; out.push(m); }
  return {groups:out};
}
function files(c){ const day = new Date().toLocaleDateString("sv-SE"), F = []; c.groups.forEach(m => { for(let i = 0; i < m.n; i++) F.push({name:`Общий макет, фанера ${m.ply} мм, лист ${c.size.join("x")}${m.n > 1 ? ` — ${i + 1} из ${m.n}` : ""}.dxf`, text:KDSheet.dxf(m, i, c.size)}); }); return {F, day}; }
function save(c){ const {F, day} = files(c); if(F.length === 1) KDCut.save(F[0].text, `Karlo-obshchiy-maket-${day}-${c.groups[0].ply.replace(",", ".")}mm-${c.size.join("x")}.dxf`); else KDCut.save(KDCut.zip(F), `Karlo-obshchiy-maket-${day}.zip`); c.o.say(F.length === 1 ? "Загружен один макет: " + sheets(1) : `Загружен архив: ${F.length} DXF, по одному на лист`); }
function view(c, msg){
  let d = $("#kdJoin"); if(!d){ d = document.createElement("dialog"); d.id = "kdJoin"; d.className = "mo-dlg"; document.body.appendChild(d); d.addEventListener("close", () => { if(job) job.stop(); cur = null; });
    d.addEventListener("click", e => { const b = e.target.closest("[data-j]"); if(!b || !cur) return; const k = b.dataset.j; if(k === "x") d.close(); else if(k === "dxf") save(cur); else if(k === "again") again(); else if(k === "mix" && !busy){ mix = b.checked; again(true); } });
    d.addEventListener("keydown", e => { if(e.key === "Enter" && e.target.matches("[data-jsize]")){ e.preventDefault(); again(); } }); }
  const n = c.groups ? c.groups.reduce((s, m) => s + m.n, 0) : 0, one = c.groups && c.groups.length === 1;
  const told = msg ? msg : c.big ? `Деталь больше листа ${KDSheet.txt(c.size)} мм: ${c.big.join(", ")}. Впишите лист побольше.` : c.err ? "Не получилось уложить. Попробуйте ещё раз."
    : n === 1 ? "✓ Все выбранные заказы поместились на один лист." : one ? `На один лист не поместились, нужно ${sheets(n)}. Можно вписать лист побольше или нажать «Уложить ещё раз».` : `Фанера разной толщины, на одном листе её не режут. Всего ${sheets(n)}: ${c.groups.map(m => `${m.ply} мм — ${m.n}`).join(", ")}.`;
  d.innerHTML = `<div class="mo-dh"><div><h2>Общий макет</h2><p>${c.o.items.length} ${word(c.o.items.length, "заказ", "заказа", "заказов")}</p></div><button type="button" class="mo-x" data-j="x" aria-label="Закрыть">×</button></div>
    <div class="mo-pane"><p class="mo-jsay" role="status" aria-live="polite">${esc(told)}</p>${c.o.bad.length ? `<p class="mo-hint"><b>Не вошли</b> (макет не построился или толщина не подходит): ${esc(c.o.bad.join("; "))}</p>` : ""}
      <div class="mo-join"><label class="mo-ply"><span>Размер листа, мм</span><input type="text" data-jsize autocomplete="off" value="${KDSheet.txt(c.size)}"></label><button type="button" class="btn" data-j="again"${msg ? " disabled" : ""}><span>Уложить ещё раз</span></button><button type="button" class="btn pri" data-j="dxf"${c.groups && !msg ? "" : " disabled"}><span>Загрузить ${n > 1 ? "макеты" : "макет"} · DXF</span></button></div>
      <label class="mo-jmix"><input type="checkbox" data-j="mix"${mix ? " checked" : ""}${msg ? " disabled" : ""}><span>Вперемешку, без подписей: меньше фанеры</span></label>
      <ol class="mo-jl">${c.o.items.map((it, i) => `<li><i style="background:${TINT[i % TINT.length]}">${i + 1}</i>${esc(it.name)} · ${esc(it.who)} · ${dec(it.ply)} мм · деталей ${it.parts.length}</li>`).join("")}</ol>
      ${c.o.items.length > 1 ? `<p class="mo-hint">Номер на детали: сначала заказ, потом деталь по инструкции. 2-14 — второй заказ, деталь 14. На самых мелких деталях только номер детали.</p>` : ""}
      ${c.groups && !msg ? `<div class="kp-sheets">${c.groups.map(m => { const ME = KDSheet.metres(m, c.size); return KDSheet.svg(m, {sheet:c.size, preview:true}).map((s, i) => `<figure class="kp-sheet"><figcaption>Фанера ${m.ply} мм, лист ${i + 1} из ${m.n}${ME[i] ? `<br><small>рез ${ME[i].cut.toFixed(1).replace(".", ",")} м · гравировка ${ME[i].engrave.toFixed(1).replace(".", ",")} м</small>` : ""}${i === m.n - 1 && c.size[1] - m.last >= 25 ? `<br><small>снизу свободно ${c.size[0]} × ${Math.floor(c.size[1] - m.last)} мм</small>` : ""}</figcaption>${s}</figure>`).join(""); }).join("")}</div>` : ""}</div>`;
  if(!d.open) d.showModal();
}
async function run(c, seed){ if(job || busy) return; busy = true; cur = c; view(c, "Укладываю детали…"); const r = await lay(c.o, c.size, seed, (ply, r) => { const p = $("#kdJoin .mo-jsay"); if(p && cur === c) p.textContent = `Укладываю детали: фанера ${ply} мм, ${r.part ? r.part + " %" : sheets(r.n)}…`; }, () => cur === c).catch(() => ({err:true})); job = null; busy = false; if(cur !== c) return; c.groups = r.groups; c.big = r.big; c.err = r.err; view(c); return !!r.groups; }
let round = 0;
function again(other){ const i = $("#kdJoin [data-jsize]"), z = KDSheet.size(i.value); if(!z){ c0("Размер листа впишите двумя числами: ширина и высота, например 400×600."); i.focus(); return; } const old = cur, same = !other && old.groups && z.join() === old.size.join(), c = {o:old.o, size:z}; if(z.join() !== old.size.join()) old.o.resize(z);
  run(c, 1 + ++round * 37).then(ok => { /* never a worse layout than the one before */ if(ok && same && cur === c){ const cost = x => x.groups.reduce((s, m) => s + m.n * 1e4 + m.last, 0); if(cost(old) < cost(c)){ c.groups = old.groups; view(c); } } }); }
const c0 = t => { const p = $("#kdJoin .mo-jsay"); if(p) p.textContent = t; };
async function open(o){ const c = {o, size:o.size}; if(await run(c, 1) && o.load) save(c); }
window.KDJoin = {kit, box, merge, lay, open, state:() => cur};
})();
