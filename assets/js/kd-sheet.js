/* Karlo_design — cutting sheets of a studio model, without the studio page (master.html «Заказы мастерской», kd-orders.js).
   MaxRects layout on 300×300 mm plywood (studio.js uses this one too), SVG previews with blue part numbers,
   the SVG file for the laser and DXF R12, colours and layers = INK below.
   KDSheet.layout(model) → {sheets, big}; KDSheet.svg(model, {preview, no, names, kind, ply, note}) → string | [svg per sheet];
   KDSheet.dxf(model) → string (all sheets in a row); KDSheet.dxf(model, i) → only sheet i, at 0,0 (one file per sheet for the laser).
   The sheet may be another one (owner, Dec 23: «не всегда 300 на 300 идёт… чтобы автоматически раскрой менялся под габариты листа»): [w, h] in mm as
   layout(model, size), count(model, size), dxf(model, i, size), svg(model, {sheet:size}); size(text) reads «400x600», «400 600», «400»; txt(size) → «400×600». */
/* The width of the cut (owner, Dec 25: «где толщина, добавь возможность менять погрешность»): every kit is drawn for a beam that takes BEAM = 0.15 mm. A laser that takes
   more or less gets the same finished parts: KDSheet.kerf(0.2) → in the files every outline is moved out and every hole in by (kerf − BEAM) / 2.
   So slots, tabs, gears, toothpick holes and clicks all follow at once. kerf() reads it; previews and 3D do not change. grow(pts, d) moves one closed outline. */
(() => {
"use strict";
const BEAM = .15, KMIN = .05, KMAX = .4; let beam = BEAM;
const okKerf = v => v >= KMIN && v <= KMAX, kerf = v => { if(v !== undefined) beam = okKerf(+v) ? Math.round(v * 100) / 100 : BEAM; return beam; };
/* d > 0 = out of the shape. An edge shorter than the shift may turn round: it is left out and its neighbours meet */
function grow(pts, d){
  let P = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }); if(!d || P.length < 3) return pts;
  /* a spike (out and back along one line, left by a boolean cut) has no width: without its tip */
  for(let i = 0; i < P.length && P.length > 3; i++){ const n = P.length, a = P[(i + n - 1) % n], p = P[i], b = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(...u) * Math.hypot(...v); if(l < 1e-9 || (u[0] * v[0] + u[1] * v[1]) / l < -.9995){ P.splice(i, 1); i = Math.max(-1, i - 3); } }
  const s = P.reduce((v, p, i) => { const q = P[(i + 1) % P.length]; return v + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  let E = P.map((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [s * u[1] * d, -s * u[0] * d]; return {a:[p[0] + n[0], p[1] + n[1]], b:[q[0] + n[0], q[1] + n[1]], u}; });
  const meet = (A, B) => { const k = A.u[0] * B.u[1] - A.u[1] * B.u[0]; if(Math.abs(k) < 1e-3) return [[(A.b[0] + B.a[0]) / 2, (A.b[1] + B.a[1]) / 2]];
    const m = ((B.a[0] - A.a[0]) * B.u[1] - (B.a[1] - A.a[1]) * B.u[0]) / k, X = [A.a[0] + A.u[0] * m, A.a[1] + A.u[1] * m], c = [(A.b[0] + B.a[0]) / 2, (A.b[1] + B.a[1]) / 2], r = Math.hypot(X[0] - c[0], X[1] - c[1]), lim = 4 * Math.abs(d); return r > lim && k * s * d > 0 ? [A, B].map((e, i) => [e[i ? "a" : "b"][0] + (i ? -1 : 1) * e.u[0] * lim, e[i ? "a" : "b"][1] + (i ? -1 : 1) * e.u[1] * lim]) : [X]; };   /* a very sharp corner gets a short flat tip: two points, one on each edge */
  for(let k = 0; k < 40; k++){ const n = E.length, V = E.map((e, i) => meet(E[(i + n - 1) % n], e)), bad = E.map((e, i) => { const q = V[(i + 1) % n][0], o = V[i][V[i].length - 1]; return (q[0] - o[0]) * e.u[0] + (q[1] - o[1]) * e.u[1]; }), w = bad.reduce((m, v, i) => v < bad[m] ? i : m, 0); if(bad[w] >= -1e-6 || n < 4) return V.flat(); E.splice(w, 1); }
  return E.flatMap((e, i) => meet(E[(i + E.length - 1) % E.length], e));
}
/* The hole for a toothpick (owner, Dec 28: «Отверстия под зубочистки большие получаются. Он вообще не держит»): every kit draws it 1.7 wide (STM.mech.TOOTHPICK_HOLE), in the files it gets the width
   KDSheet.pick(), a setting of this browser (kd-pick.js). Previews and 3D do not change; free holes (2 mm and more) stay. A part with raw:true (the trial strip) keeps its holes */
/* Two shapes (owner, Dec 28: some toothpicks fall through, some hardly go in; «отверстия, которые адаптируются»): star = three ribs inside a wider hole; the ribs touch a circle of the width pick(),
   between them there is room for the thickest toothpick (pickMax + 0.2) and the crushed wood. Three, so all of them always touch; slim, so a thick toothpick still goes in by hand.
   pickFor(thin, thick) = the calculation from measured toothpicks: the beam takes 0.15 more, so after the cut a rib bites 0.125 mm into the thinnest one round = a plain circle */
const PEG = 1.7, PICK = {star:1.4, round:1.45}, okPick = v => v >= 1 && v <= 2.2, look = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } }, pickKey = f => f === "star" ? "kd_pick_star" : "kd_pick"; let peg = 0, form = "";
const pickForm = f => { if(f !== undefined){ form = f === "round" ? "round" : "star"; peg = 0; } if(!form) form = look("kd_pick_form") === "round" ? "round" : "star"; return form; };
const pick = v => { if(v !== undefined) peg = okPick(+v) ? +v : PICK[pickForm()]; if(!peg){ const q = parseFloat(String(look(pickKey(pickForm()))).replace(",", ".")); peg = okPick(q) ? q : PICK[pickForm()]; } return peg; };
let peak = 0; const pickMax = v => { if(v !== undefined) peak = v >= 1.8 && v <= 2.3 ? +v : 2.2; if(!peak){ const q = parseFloat(String(look("kd_pick_max")).replace(",", ".")); peak = q >= 1.8 && q <= 2.3 ? q : 2.2; } return peak; }, pickFor = (thin, f) => Math.round((thin - (f === "round" ? .35 : .4)) * 100) / 100, starD = d => Math.max(pickMax() + .2, d + .6);
const pegRing = (x, y, d, f) => { if(f !== "star") return Array.from({length:24}, (_, i) => [x + d / 2 * Math.cos(i * Math.PI / 12), y + d / 2 * Math.sin(i * Math.PI / 12)]); const R = starD(d) / 2, r = d / 2, out = [], at = (q, a) => out.push([x + q * Math.cos(a), y + q * Math.sin(a)]);
  for(let k = 0; k < 3; k++){ const a = Math.PI / 2 + k * 2 * Math.PI / 3, w = .16 / r, b = .4; at(r / Math.cos(w), a - w); at(r / Math.cos(w), a + w); for(let j = 0; j <= 6; j++) at(R, a + b + (2 * Math.PI / 3 - 2 * b) * j / 6); } return out; };
const pegAt = h => { if(h.length < 8 || h.length > 40) return null; const n = h.length, x = h.reduce((s, q) => s + q[0], 0) / n, y = h.reduce((s, q) => s + q[1], 0) / n; return h.every(q => Math.abs(Math.hypot(q[0] - x, q[1] - y) - PEG / 2) < .012) ? [x, y] : null; };
/* less than 1.2 mm of wood would stay beside a star: that hole is round */
const pegTo = (h, p) => { const c = pegAt(h); if(!c) return h; const room = Math.min(near(p.outer, ...c), ...p.holes.map(q => q === h ? 1e9 : near(q, ...c))); return pickForm() === "star" && room - starD(pick()) / 2 < 1.2 ? pegRing(...c, Math.max(pick(), PICK.round), "round") : pegRing(...c, pick(), pickForm()); };
const cutOf = p0 => { if(p0.baked) return p0; const p = p0.raw || !(p0.holes || []).some(pegAt) ? p0 : Object.assign({}, p0, {holes:p0.holes.map(h => pegTo(h, p0))}), d = (beam - BEAM) / 2; return Math.abs(d) < 1e-9 ? p : Object.assign({}, p, {outer:grow(p.outer, d), holes:(p.holes || []).map(h => grow(h, -d))}); };
/* a part just as it goes into the file, with the beam and the toothpick holes of its own order: for a sheet with several orders (kd-join.js) */
const bake = p => { const q = Object.assign({}, cutOf(p), {baked:true, raw:true}); delete q.firm; return q; };
const DEF = [300, 300], GAP = 3;
const size = v => { const n = Array.isArray(v) ? v.map(Number) : (String(v == null ? "" : v).replace(/,/g, ".").match(/\d+(\.\d+)?/g) || []).map(Number); if(n.length === 1) n.push(n[0]); return n.length === 2 && n.every(x => x >= 100 && x <= 3000) ? n.map(Math.round) : null; };
const of = v => size(v) || DEF, txt = v => of(v).join("×");
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
function bbox(p){ let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.outer.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return {x:a, y:b, w:c - a, h:d - b}; }
/* a part inside the hole of a bigger one (Dec 24, stadiums: the ring of a lower row lies inside the ring of a higher one, small parts fill the middle) */
const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [a, b] = P[i], [d, e] = P[j]; if((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const near = (P, x, y) => { let m = 1e9; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [a, b] = P[j], dx = P[i][0] - a, dy = P[i][1] - b, k = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))), q = Math.hypot(x - a - k * dx, y - b - k * dy); if(q < m) m = q; } return m; };
const WM = new WeakMap(), wide = p => { const H = p.holes; if(!H || !H.length) return []; const k = WM.get(H); if(k && k.n === H.length) return k.w; const w = H.filter(h => { const b = bbox({outer:h}); return b.w > 45 && b.h > 45; }); WM.set(H, {n:H.length, w}); return w; };
/* rectangles that lie wholly inside a hole, GAP from its edge: wide, square and tall ones */
const IN = new WeakMap();   /* a hole gives the same rectangles wherever its part lies */
function insideAt(h, rot, H){ const b = bbox({outer:H}), k = IN.get(h) || {}, c = k[+rot] = k[+rot] || inside(H).map(r => ({x:r.x - b.x, y:r.y - b.y, w:r.w, h:r.h})); IN.set(h, k); return c.map(r => ({x:r.x + b.x, y:r.y + b.y, w:r.w, h:r.h})); }
function inside(H){
  const b = bbox({outer:H}), cx = b.x + b.w / 2, cy = b.y + b.h / 2, out = [];
  for(const g of [.3, .55, .785, 1.02, 1.27]){ let lo = 0, hi = 1; for(let i = 0; i < 9; i++){ const k = (lo + hi) / 2, w = b.w / 2 * Math.cos(g) * k * 1.4, h = b.h / 2 * Math.sin(g) * k * 1.4, R = []; for(let q = -4; q <= 4; q++) R.push([cx + w * q / 4, cy - h], [cx + w * q / 4, cy + h], [cx - w, cy + h * q / 4], [cx + w, cy + h * q / 4]); if(R.every(r => inP(H, r[0], r[1])) && H.every(r => Math.abs(r[0] - cx) >= w || Math.abs(r[1] - cy) >= h)) lo = k; else hi = k; }
    const w = b.w / 2 * Math.cos(g) * lo * 1.4 - GAP, h = b.h / 2 * Math.sin(g) * lo * 1.4 - GAP; if(w > 6 && h > 6) out.push({x:cx - w, y:cy - h, w:2 * w + GAP, h:2 * h + GAP}); }
  return out;
}
/* The sheets follow the building (owner, Dec 28: «размещать логично все, чтобы можно было первый узел собрать, второй узел со второго листа… чтобы я не брал детальку номер 1 и
   номер 154»): sheet 1 holds the first numbers of the guide, sheet 2 the next ones. NEVER more plywood for it: count() = the tight packing, and the orderly one is taken only
   with the same number of sheets. Each sheet gets the next parts of the guide worth f sheets of wood, the biggest first; what does not fit goes on to the next sheet. The tries
   (one f for all, then a different one for every sheet, always the same row of numbers) are judged by how far the numbers of a sheet lie apart */
const bySize = (u, v) => Math.max(v.b.w, v.b.h) - Math.max(u.b.w, u.b.h) || v.b.w * v.b.h - u.b.w * u.b.h, CALM = new WeakMap();
const tight = (m, sz) => pack(m.parts.map(p => ({p, b:bbox(p)})).sort(bySize), sz);
/* The closest layout found by the button «Уложить плотнее» (kd-nest.js; owner, Dec 28): kept in this browser for exactly these outlines and this sheet; everything that
   draws or writes sheets gets it from layout(). keep(m, size, place) · drop(m, size) · kept(m, size) → [{i, s, x, y, rot, flip}] or null · used(m, size) = sheets really laid */
const NK = "kd_nest", NMAX = 24; let NEST = null; const nests = () => { if(!NEST){ try{ NEST = JSON.parse(localStorage.getItem(NK)) || {}; }catch(e){ NEST = {}; } } return NEST; };
const signOf = (m, sz) => { let h = 5381, g = 7; const add = v => { v = Math.round(v * 100) | 0; h = Math.imul(h, 33) ^ v; g = Math.imul(g ^ v, 16777619) + 11 | 0; }; m.parts.forEach(p0 => { const p = p0.firm || p0 /* before its corners were rounded (kd-soft.js): the size is the same, a kept layout stays good */, b = bbox(p); [p.outer, ...(p.holes || [])].forEach(r => { add(r.length); r.forEach(([x, y]) => { add(x - b.x); add(y - b.y); }); }); }); return of(sz).join("x") + ":" + m.parts.length + ":" + (h >>> 0).toString(36) + (g >>> 0).toString(36); };
const saveN = () => { const N = nests(), K = Object.keys(N).sort((a, b) => N[b].t - N[a].t); K.slice(NMAX).forEach(k => { delete N[k]; }); try{ localStorage.setItem(NK, JSON.stringify(N)); }catch(e){} };
function keep(m, sz, place){ nests()[signOf(m, sz)] = {t:Date.now(), p:place.map(q => [q.i, q.s, q.x, q.y, (q.rot ? 1 : 0) + (q.flip ? 2 : 0)])}; saveN(); }
function drop(m, sz){ delete nests()[signOf(m, sz)]; saveN(); }
function kept(m, sz){ if(m.place) return m.place; const N = nests(); for(const k in N){ const q = N[signOf(m, sz)]; return q && Array.isArray(q.p) && q.p.length === m.parts.length && new Set(q.p.map(v => v[0])).size === m.parts.length && q.p.every(v => m.parts[v[0]]) ? q.p.map(([i, s, x, y, r]) => ({i, s, x, y, rot:!!(r & 1), flip:!!(r & 2)})) : null; } return null; }
function layout(m, sz){
  const P = kept(m, sz); if(P){ const sheets = []; P.forEach(q => { const p = m.parts[q.i]; (sheets[q.s] = sheets[q.s] || {place:[]}).place.push({p, b:bbox(p), x:q.x, y:q.y, rot:q.rot, flip:q.flip, close:true}); }); return {sheets:sheets.filter(Boolean), big:false, close:true}; }
  const L = tight(m, sz), S = L.sheets.length; if(S < 2 || L.big) return L; const no = nosOf(m); if(!no) return L;
  const key = of(sz).join() + "|" + no.join(), old = CALM.get(m.parts); if(old && old.key === key) return old.L;
  const [W, H] = of(sz), rank = new Map(m.parts.map((p, i) => [p, no[i]])), items = m.parts.map(p => ({p, b:bbox(p), a:0})).sort((u, v) => rank.get(u.p) - rank.get(v.p));
  items.forEach(i => { i.a = (i.b.w + GAP) * (i.b.h + GAP) / (W * H); }); const apart = Q => Q.reduce((n, s) => { const r = s.place.map(q => rank.get(q.p)).sort((a, b) => a - b), mid = r[r.length >> 1]; return n + r.reduce((k, v) => k + Math.abs(v - mid), 0); }, 0);
  let best = L, cost = apart(L.sheets), seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, FS = [.75, .85, .95, 1.05, 1.2, 1.4, 1.7, 2.1, 2.8, 4];
  for(let t = 0, N = items.length > 160 ? 40 : 90; t < N; t++){ let rest = items.slice(); const sheets = [];
    while(rest.length && sheets.length < S){ const f = t < FS.length ? FS[t] : FS[Math.floor(rnd() * FS.length)]; let a = 0, n = 0; while(n < rest.length && (a < f || !n)) a += rest[n++].a;
      const got = pack(rest.slice(0, n).sort(bySize), sz, 1), left = new Set(got.left); sheets.push(got.sheets[0]); rest = rest.filter((it, i) => i >= n || left.has(it)); }
    if(rest.length) continue; const c = apart(sheets); if(c < cost){ cost = c; best = {sheets, big:false}; } }
  const at = s => { const r = s.place.map(q => rank.get(q.p)).sort((a, b) => a - b); return r[r.length >> 1]; }; best = {sheets:best.sheets.slice().sort((a, b) => at(a) - at(b)), big:false};
  CALM.set(m.parts, {key, L:best}); return best;
}
function pack(items, sz, most){
  const [SHEET_W, SHEET_H] = of(sz);
  /* MaxRects on each sheet (best short side fit), a part may turn by 90°; parts keep a GAP between them and from the edge */
  const sheets = [], left = []; let big = false;
  const newSheet = () => ({free:[{x:GAP, y:GAP, w:SHEET_W - GAP, h:SHEET_H - GAP}], place:[]});
  /* a plate that will be bent (part.bend) never turns: its fold lines all run up the sheet, along one grain */
  const turns = p => p.bend ? [false] : [false, true];
  const find = (sh, w, h, ways) => {
    let best = null;
    sh.free.forEach(f => ways.forEach(rot => {
      const ww = (rot ? h : w) + GAP, hh = (rot ? w : h) + GAP;
      if(ww <= f.w + 1e-6 && hh <= f.h + 1e-6){ const sc = Math.min(f.w - ww, f.h - hh); if(!best || sc < best.sc) best = {x:f.x, y:f.y, ww, hh, rot, sc}; }
    }));
    return best;
  };
  const use = (sh, r) => {
    const out = [];
    sh.free.forEach(f => {
      if(r.x >= f.x + f.w || r.x + r.ww <= f.x || r.y >= f.y + f.h || r.y + r.hh <= f.y){ out.push(f); return; }
      if(r.x > f.x) out.push({x:f.x, y:f.y, w:r.x - f.x, h:f.h});
      if(r.x + r.ww < f.x + f.w) out.push({x:r.x + r.ww, y:f.y, w:f.x + f.w - r.x - r.ww, h:f.h});
      if(r.y > f.y) out.push({x:f.x, y:f.y, w:f.w, h:r.y - f.y});
      if(r.y + r.hh < f.y + f.h) out.push({x:f.x, y:r.y + r.hh, w:f.w, h:f.y + f.h - r.y - r.hh});
    });
    sh.free = out.filter((a, i) => !out.some((b, j) => j !== i && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h)));
  };
  /* a big part in the middle of a hole that is already on a sheet: every corner of it at least GAP − 1 from the edge of the hole */
  const nest = it => { if(Math.min(it.b.w, it.b.h) < 45) return null;
    for(const sh of sheets) for(const H of sh.holes || []){ if(H.used || sh.place.some(q => { if(q === H.of) return false; const w = q.rot ? q.b.h : q.b.w, h = q.rot ? q.b.w : q.b.h; return inP(H.p, q.x + w / 2, q.y + h / 2); })) continue; for(const rot of [H.rot, !H.rot]){ if(rot && it.p.bend) continue; const w = rot ? it.b.h : it.b.w, h = rot ? it.b.w : it.b.h; if(w > H.b.w || h > H.b.h) continue;
      const q = {b:it.b, rot, x:H.b.x + (H.b.w - w) / 2, y:H.b.y + (H.b.h - h) / 2}; if(sheetTf(q, 0)(it.p.outer).every(v => inP(H.p, v[0], v[1]) && near(H.p, v[0], v[1]) >= GAP - 1)){ H.used = 1; return {sh, r:{x:q.x, y:q.y, ww:w + GAP, hh:h + GAP, rot}}; } } }
    return null; };
  const open = (sh, q) => wide(q.p).forEach(h => { const P = sheetTf(q, 0)(h); (sh.holes = sh.holes || []).push({p:P, b:bbox({outer:P}), rot:q.rot, of:q}); sh.free.push(...insideAt(h, q.rot, P)); });
  items.forEach(it => {
    const {w, h} = it.b;
    if(Math.min(w, h) > Math.min(SHEET_W, SHEET_H) - 2 * GAP || Math.max(w, h) > Math.max(SHEET_W, SHEET_H) - 2 * GAP || it.p.bend && (w > SHEET_W - 2 * GAP || h > SHEET_H - 2 * GAP)) big = true;
    let sh = null, r = null; const nn = nest(it); if(nn) ({sh, r} = nn); else
    for(const s of sheets){ r = find(s, w, h, turns(it.p)); if(r){ sh = s; break; } }
    if(!r && most && sheets.length >= most){ left.push(it); return; }
    if(!r){ sh = newSheet(); sheets.push(sh); r = find(sh, w, h, turns(it.p)) || {x:GAP, y:GAP, ww:w + GAP, hh:h + GAP, rot:false}; }
    use(sh, r); const q = {p:it.p, b:it.b, x:r.x, y:r.y, rot:r.rot}; sh.place.push(q); open(sh, q);
  });
  return {sheets, big, left};
}
/* colours of the laser files (owner, Dec 25: «наружный контур красный, внутренний, что вырезается полностью, чёрный, гравировка зелёная… чтобы выбрать красный — и это все
   наружные контуры, которые должны быть недорезаны»). The files write engraving first, then the inner cuts, the outlines last: a part never comes loose before its holes are cut */
const INK = {ENGRAVE:["#00ff00", 3], CUT_INNER:["#000000", 7], CUT_OUTER:["#ff0000", 1]}, LAYERS = Object.keys(INK);
/* a flex cut that runs out over the edge is a notch of the outline: in the files the outline goes straight on and the notch is an inner line of three sides */
function notches(p){ const O = p.outer, n = O.length, lines = [], out = []; if(!p.bend && !p.flex) return {outer:O, lines};
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let i = 0, from = 0; const at = k => O[(k + n) % n], is = k => { const [a, b, c, d] = [at(k), at(k + 1), at(k + 2), at(k + 3)]; return D(b, c) < .9 && D(a, d) < .9 && D(a, b) > 2 && D(c, d) > 2 && Math.abs(a[0] - b[0]) < .02 && Math.abs(c[0] - d[0]) < .02; };
  while(from < n && [0, 1, 2, 3].some(k => is(from - k))) from++;
  for(i = from; i < from + n;){ if(is(i)){ lines.push([at(i), at(i + 1), at(i + 2), at(i + 3)]); out.push(at(i), at(i + 3)); i += 4; } else out.push(at(i++)); }
  return {outer:out, lines}; }
/* a part for the file → {outer, inner:[closed], lines:[open], held:[closed]}; held = an opening with other parts laid inside it: were it cut right through, that piece of
   the sheet would move under the laser with uncut parts on it, so it goes with the outlines */
function inks(q, sheet){ const c = cutOf(q.p), N = notches(c), tf = sheetTf(q, 0), others = sheet.place.filter(o => o !== q).map(o => sheetTf(o, 0)([o.p.outer[0]])[0]), inner = [], held = [];
  (c.holes || []).forEach(h => { const H = tf(h); (others.some(([x, y]) => inP(H, x, y)) ? held : inner).push(h); }); return {outer:N.outer, lines:N.lines, inner, held}; }
/* a part's own mm → the sheet (SVG: y down from the top edge); a turned part (rot) goes 90° counter-clockwise, flip = half a turn more */
function sheetTf(q, ox){
  const b = q.b, H = q.rot ? b.w : b.h, W = q.rot ? b.h : b.w;
  return pts => pts.map(([x, y]) => { const u = x - b.x, v = y - b.y, U = q.rot ? b.h - v : u, Vv = q.rot ? u : v; return q.flip ? [ox + q.x + W - U, q.y + Vv] : [ox + q.x + U, q.y + H - Vv]; });
}
/* where the number of a part stands on the preview, in its own mm: its middle, or, for a ring, the widest place of the wood → [x, y, room round it] */
function spot(p, b){ const x = b.x + b.w / 2, y = b.y + b.h / 2; if(!wide(p).some(h => inP(h, x, y))) return [x, y, 99]; let best = [x, y, 0];
  for(let i = 0; i < 72; i++){ const g = 2 * Math.PI * i / 72 + 2.2; for(let k = .3; k <= 1; k += .02){ const u = x + b.w / 2 * k * Math.cos(g) * 1.1, v = y + b.h / 2 * k * Math.sin(g) * 1.1; if(!inP(p.outer, u, v) || p.holes.some(h => inP(h, u, v))) continue; const d = Math.min(near(p.outer, u, v), ...p.holes.map(h => near(h, u, v))); if(d > best[2] + .4) best = [u, v, d]; } }
  return best; }
/* the blue numbers of a sheet on the preview → Map(place → [x, y, r]) in mm of the sheet. A small part packed inside an opening of a big one must not hide its number
   (owner's photo, Dec 28: 192 lay over 98): then the number of the big part goes to its own wood, clear of the others */
function badges(s, ox){ const M = new Map(), hits = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < a[2] + b[2] - .3;
  s.place.forEach(q => { const sp = spot(q.p, q.b), c = sheetTf(q, ox)([[sp[0], sp[1]]])[0]; M.set(q, [c[0], c[1], Math.max(3.2, Math.min(7, Math.min(q.b.w, q.b.h) * .32, sp[2] + .5))]); });
  [...s.place].sort((a, b) => b.b.w * b.b.h - a.b.w * a.b.h).forEach(q => { const me = M.get(q); if(![...M].some(([o, c]) => o !== q && hits(me, c))) return;
    const b = q.b, tr = sheetTf(q, ox), H = q.p.holes || [], L = [...M].filter(([o]) => o !== q).map(x => x[1]); let best = null, bv = .6;
    for(let i = 1; i < 48; i++) for(let k = 1; k < 48; k++){ const u = b.x + b.w * i / 48, v = b.y + b.h * k / 48; if(!inP(q.p.outer, u, v) || H.some(h => inP(h, u, v))) continue;
      const d = Math.min(near(q.p.outer, u, v), ...H.map(h => near(h, u, v)), 7); if(d <= bv) continue; const [c] = tr([[u, v]]), r = Math.max(2.6, d); if(L.some(o => hits([c[0], c[1], r], o))) continue; best = [c[0], c[1], r]; bv = d; }
    if(best) M.set(q, best); });
  return M; }
/* letters go into the files as outlines round their own middle, never as text (owner, Dec 28: «буквы смещённые, они не по центру») */
const letters = k => window.KDGlyphs ? KDGlyphs.rings(k.text, k.x, k.y, k.size) : null;
/* engraving of a part (part.marks, in the outline's own mm) as SVG: the laser engraves, it does not cut */
function marksSvg(marks, tr, rot, ink){
  ink = ink || "#000"; const P = pts => tr(pts).map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2)).join(" ");
  return marks.map(k => {
    const fill = k.fill ? `fill="${ink}" stroke="none"` : `fill="none" stroke="${ink}" stroke-width="${k.lw || .8}"`;
    if(k.k === "line") return `<polyline points="${P(k.pts)}" fill="none" stroke="${ink}" stroke-width="${k.lw || .8}"/>`;
    if(k.k === "poly") return `<polygon points="${P(k.pts)}" ${fill}/>`;
    if(k.k === "rings") return `<path d="${k.rings.map(r => "M" + P(r).replace(/ /g, "L") + "Z").join("")}" fill-rule="evenodd" ${fill}/>`;
    if(k.k === "circle" || k.k === "shield"){ const [[x, y]] = tr([[k.x, k.y]]); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${k.r.toFixed(2)}" ${fill}/>`; }
    if(k.k === "rect" && rot) return `<polygon points="${P([[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]])}" ${fill}/>`;
    if(k.k === "rect"){ const [[x, y]] = tr([[k.x, k.y + k.h]]); return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${k.w.toFixed(2)}" height="${k.h.toFixed(2)}" rx="${(k.r || 0).toFixed(2)}" ${fill}/>`; }
    if(k.k === "text"){ const G = letters(k); if(G) return `<path d="${G.map(r => "M" + P(r).replace(/ /g, "L") + "Z").join("")}" fill="${ink}" stroke="none"/>`;
      const [[x, y]] = tr([[k.x, k.y]]); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Arial" font-weight="700" font-size="${k.size.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${ink}"${rot ? ` transform="rotate(${-rot} ${x.toFixed(1)} ${y.toFixed(1)})"` : ""}>${esc(k.text)}</text>`; }
    return "";
  }).join("");
}
/* the number of the guide, engraved on every part of a file for cutting (kd-num.js) */
const nosOf = m => window.KDNum ? KDNum.nos(m) : null, NUMS = new WeakMap();
/* words engraved on the sheet itself, beside the parts (kd-join.js: the name over the parts of each order): m.notes = [{s, text, x, y, size, rot}], x, y = middle, mm of the sheet, y down; rot = read from below upwards */
const notesOf = (m, s) => (m.notes || []).filter(k => k.s === s).flatMap(k => ((window.KDGlyphs && KDGlyphs.rings(k.text, 0, 0, k.size)) || []).map(r => r.map(([u, v]) => k.rot ? [k.x - v, k.y - u] : [k.x + u, k.y - v])));
const numOf = (p, no) => { if(!no || !window.KDNum) return []; const k = NUMS.get(p); if(k && k.no === no) return k.l; const r = KDNum.put(p, no) || /-/.test(no) && KDNum.put(p, String(no).split("-")[1]) /* no room for «order-part»: the part alone */, l = r ? r.lines : []; NUMS.set(p, {no, l}); return l; };
function svgFile(m, look){
  look = look || {};
  const [SHEET_W, SHEET_H] = of(look.sheet), L = layout(m, look.sheet), W = L.sheets.length * (SHEET_W + 20), pv = look.preview;
  const NO = nosOf(m) || look.no, NM = look.names || {}, idx = new Map(m.parts.map((p, i) => [p, i]));
  const path = pts => "M" + pts.map(([x, y]) => x.toFixed(2) + " " + y.toFixed(2)).join("L") + "Z";
  const ink = pv ? "#000" : INK.ENGRAVE[0], lay = {ENGRAVE:[], CUT_INNER:[], CUT_OUTER:[]}, open = pts => path(pts).slice(0, -1);
  const bodies = L.sheets.map((s, i) => {
    const ox = pv ? 0 : i * (SHEET_W + 20), BD = pv && badges(s, ox), angOf = q => (q.rot ? 90 : 0) + (q.flip ? 180 : 0);
    return `<g><rect x="${ox}" width="${SHEET_W}" height="${SHEET_H}" ${pv ? `fill="#f6efe2" stroke="#b49a76" stroke-width="1"` : `fill="none" stroke="#999" stroke-width=".2" stroke-dasharray="2 2"`}/>` + s.place.map(q => {
      const tr = sheetTf(q, ox);
      let g = pv ? `<path d="${path(tr(q.p.outer))}${(q.p.holes || []).map(h => path(tr(q.p.raw ? h : pegTo(h, q.p)))).join("")}" fill="${q.p.tint || "#e7cfa1"}" fill-rule="evenodd" stroke="#6b3f17" stroke-width=".6"/>`
        : "";
      if(!pv){ const K = inks(q, s), z = q.p.name ? ` data-part="${esc(q.p.name)}"` : ""; if(K.inner.length + K.lines.length) lay.CUT_INNER.push(`<path${z} d="${K.inner.map(h => path(tr(h))).concat(K.lines.map(h => open(tr(h)))).join("")}"/>`);
        K.held.concat([K.outer]).forEach(h => lay.CUT_OUTER.push(`<path${z} d="${path(tr(h))}"/>`)); }
      if(q.p.engrave) g += marksSvg([Object.assign({k:"text"}, q.p.engrave)], tr, angOf(q), ink);
      g += marksSvg(q.p.marks || [], tr, angOf(q), ink); if(!pv){ g += numOf(q.p, NO && NO[idx.get(q.p)]).map(l => `<polyline points="${tr(l).map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2)).join(" ")}" fill="none" stroke="${ink}" stroke-width=".1"/>`).join(""); if(g) lay.ENGRAVE.push(g); g = ""; }
      const no = NO ? NO[idx.get(q.p)] : 0, bw = q.rot ? q.b.h : q.b.w, bh = q.rot ? q.b.w : q.b.h;
      if(pv){ const [cx, cy, r] = BD.get(q);
        const lab = NM[idx.get(q.p)] ? `<text x="${cx.toFixed(1)}" y="${(cy + r + 4).toFixed(1)}" font-family="Arial" font-weight="700" font-size="4" text-anchor="middle" fill="#1f5fd1" stroke="#f6efe2" stroke-width="1.2" paint-order="stroke">${esc(NM[idx.get(q.p)])}</text>` : "";
        return `<g${no ? ` data-no="${no}"` : ""}>` + g + lab + (no ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#1f5fd1" stroke="#fff" stroke-width=".6"/><text x="${cx.toFixed(1)}" y="${(cy + r * .36).toFixed(1)}" font-family="Arial" font-weight="700" font-size="${(r * 1.05 * Math.min(1, 2.6 / String(no).length)).toFixed(1)}" text-anchor="middle" fill="#fff">${no}</text>` : "") + "</g>"; }
      const nm = q.close ? tr([spot(q.p, q.b).slice(0, 2)])[0] : [ox + q.x + 2, q.y + 5];   /* in the close layout a corner of the box may lie on a neighbour */
      return g + `<text x="${nm[0].toFixed(1)}" y="${nm[1].toFixed(1)}" font-family="Arial" font-size="3" fill="#0000ff">${no ? "№" + no + " · " : ""}${esc(NM[idx.get(q.p)] || q.p.name)}</text>`;
    }).join("") + (N => { if(!N.length) return ""; const g = `<path class="ks-note" d="${N.map(r => path(r.map(([x, y]) => [x + ox, y]))).join("")}" fill="${ink}" fill-rule="evenodd" stroke="none"/>`; if(pv) return g; lay.ENGRAVE.push(g); return ""; })(notesOf(m, i)) + `</g>`;
  }), body = bodies.join("");
  const cuts = LAYERS.map(k => k === "ENGRAVE" ? `<g id="ENGRAVE">${lay[k].join("")}</g>` : `<g id="${k}" fill="none" stroke="${INK[k][0]}" stroke-width=".1">${lay[k].join("")}</g>`).join("\n");
  if(pv) return bodies.map(b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${SHEET_W + 4} ${SHEET_H + 4}" role="img">${b}</svg>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Karlo_design Workshop · ${esc(look.kind || "")} · red = outer contours, black = inner contours (cut through), green = engrave, blue = part names (do not cut). Plywood ${look.ply || 3} mm, sheet ${SHEET_W}x${SHEET_H} mm; slots = plywood thickness, beam ${beam} mm.${look.note ? " Note: " + esc(look.note).replace(/--/g, "—") : ""} -->\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${SHEET_H}mm" viewBox="0 0 ${W} ${SHEET_H}">${body}\n${cuts}</svg>`;
}
/* the same layout as DXF for the laser: mm, layers CUT_OUTER (red), CUT_INNER (black), ENGRAVE (green) */
function dxfFile(m, only, sz){
  const [SHEET_W, SHEET_H] = of(sz), L = layout(m, sz), out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC",
    "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", String(LAYERS.length),
    ...LAYERS.flatMap(k => ["0", "LAYER", "2", k, "70", "0", "62", String(INK[k][1]), "6", "CONTINUOUS"]), "0", "ENDTAB", "0", "ENDSEC",
    "0", "SECTION", "2", "ENTITIES"];
  const n = v => (Math.round(v * 1000) / 1000).toString();
  const poly = (pts, layer, closed) => {
    out.push("0", "POLYLINE", "8", layer, "62", String(INK[layer][1]), "66", "1", "70", closed ? "1" : "0", "10", "0", "20", "0", "30", "0");
    pts.forEach(([x, y]) => out.push("0", "VERTEX", "8", layer, "10", n(x), "20", n(y), "30", "0"));
    out.push("0", "SEQEND", "8", layer);
  };
  const late = [], NO = nosOf(m), idx = new Map(m.parts.map((p, i) => [p, i]));
  L.sheets.forEach((sh, i) => {
    if(only !== undefined && i !== only) return;
    const ox = only !== undefined ? 0 : i * (SHEET_W + 20);
    sh.place.forEach(q => {
      /* the same place as in the SVG, with y up */
      const tf = sheetTf(q, ox), tr = pts => tf(pts).map(([x, y]) => [x, SHEET_H - y]), ang = String((q.rot ? 90 : 0) + (q.flip ? 180 : 0));
      const K = inks(q, sh); K.inner.forEach(h => late.push([1, tr(h), "CUT_INNER", true])); K.lines.forEach(h => late.push([1, tr(h), "CUT_INNER", false])); K.held.concat([K.outer]).forEach(h => late.push([2, tr(h), "CUT_OUTER", true]));
      (q.p.marks || []).forEach(k => {
        if(k.k === "line") poly(tr(k.pts), "ENGRAVE", false);
        else if(k.k === "poly") poly(tr(k.pts), "ENGRAVE", true);
        else if(k.k === "rings") k.rings.forEach(r => poly(tr(r), "ENGRAVE", true));
        else if(k.k === "circle" || k.k === "shield"){ const [[x, y]] = tr([[k.x, k.y]]); out.push("0", "CIRCLE", "8", "ENGRAVE", "62", "3", "10", n(x), "20", n(y), "30", "0", "40", n(k.r)); }
        else if(k.k === "rect") poly(tr([[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]]), "ENGRAVE", true);
        else if(k.k === "text" && letters(k)) letters(k).forEach(r => poly(tr(r), "ENGRAVE", true));
        else if(k.k === "text"){ const [[x, y]] = tr([[k.x, k.y]]); out.push("0", "TEXT", "8", "ENGRAVE", "62", "3", "10", n(x), "20", n(y), "30", "0", "40", n(k.size * .7), "1", String(k.text), "50", ang, "72", "1", "73", "2", "11", n(x), "21", n(y), "31", "0"); }
      });
      numOf(q.p, NO && NO[idx.get(q.p)]).forEach(l => poly(tr(l), "ENGRAVE", false));
      if(q.p.engrave && letters(q.p.engrave)) letters(q.p.engrave).forEach(r => poly(tr(r), "ENGRAVE", true));
      else if(q.p.engrave){ const e = q.p.engrave, [[x, y]] = tr([[e.x, e.y]]); out.push("0", "TEXT", "8", "ENGRAVE", "62", "3", "10", n(x), "20", n(y), "30", "0", "40", n(e.size * .7), "1", String(e.text), "50", ang, "72", "1", "73", "2", "11", n(x), "21", n(y), "31", "0"); }
    });
  });
  L.sheets.forEach((sh, i) => { if(only !== undefined && i !== only) return; const ox = only !== undefined ? 0 : i * (SHEET_W + 20); notesOf(m, i).forEach(r => poly(r.map(([x, y]) => [x + ox, SHEET_H - y]), "ENGRAVE", true)); });
  late.sort((a, b) => a[0] - b[0]).forEach(([, pts, k, z]) => poly(pts, k, z));
  out.push("0", "ENDSEC", "0", "EOF");
  return out.join("\n") + "\n";
}
/* metres of cut and of engraving on every sheet, read from the laser file itself (owner, Dec 28: real cutting times → estimates): [{cut, engrave}] */
const metres = (m, sz) => { const P = kept(m, sz), n = P ? new Set(P.map(q => q.s)).size : layout(m, sz).sheets.length; return Array.from({length:n}, (_, i) => { const L = KDSheet.dxf(m, i, sz).split(/\r?\n/).map(s => s.trim()), r = {cut:0, engrave:0}; let e = null; const end = () => { if(!e) return; const k = /CUT/.test(e.l) ? "cut" : "engrave"; if(e.t === "CIRCLE") r[k] += 2 * Math.PI * e.r; else { const p = e.t === "LINE" ? [[e.x, e.y], [e.x2, e.y2]] : e.p; p.forEach((q, j) => { if(j || e.c){ const b = p[(j || p.length) - 1]; r[k] += Math.hypot(q[0] - b[0], q[1] - b[1]); } }); } e = null; };
  for(let j = 0; j + 1 < L.length; j += 2){ const c = L[j], v = L[j + 1]; if(c === "0"){ if(v === "VERTEX" && e){ e.v = 1; e.p.push([0, 0]); } else { end(); if(v === "POLYLINE" || v === "CIRCLE" || v === "LINE") e = {t:v, l:"", p:[], v:0, c:0}; } } else if(e){ if(e.v){ if(c === "10") e.p[e.p.length - 1][0] = +v; if(c === "20") e.p[e.p.length - 1][1] = +v; } else { if(c === "8") e.l = v; if(c === "70") e.c = +v & 1; if(c === "40") e.r = +v; if(c === "10") e.x = +v; if(c === "20") e.y = +v; if(c === "11") e.x2 = +v; if(c === "21") e.y2 = +v; } } }
  end(); return {cut:r.cut / 1000, engrave:r.engrave / 1000}; }); };
window.KDSheet = {bake, INK, metres, inks, pick, pickMax, pickFor, starD, pickForm, pickKey, pegRing, pegAt, kerf, okKerf, BEAM, KMIN, KMAX, grow, spot, tf:sheetTf, W:DEF[0], H:DEF[1], size, txt, layout, tight, keep, drop, kept, used:(m, sz) => { const P = kept(m, sz); return P ? new Set(P.map(q => q.s)).size : tight(m, sz).sheets.length; }, nos:(m, sz) => { const no = nosOf(m); return no ? layout(m, sz).sheets.map(s => [...new Set(s.place.map(q => no[m.parts.indexOf(q.p)]))].sort((a, b) => a - b)) : []; }, svg:svgFile, dxf:dxfFile, big:(m, sz) => tight(m, sz).big, count:(m, sz) => tight(m, sz).sheets.length};
})();
