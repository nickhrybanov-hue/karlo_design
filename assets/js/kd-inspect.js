/* Karlo_design — the kit inspector's checks (shared by the nightly robot tests/kits/inspect.cjs and «Карло админ» →
   «Проверка конструкторов»). Needs a page with the studio kits (lab.html): STM, KDPlan, KDFit.
   KDInspect.variants(kind) → [{kind, vf, v, sf, size, P}] — every model × smallest / usual / biggest size
   KDInspect.one(item) → {kind, vf, v, sf, size, parts, bad:[{c, t, n}]}   c: build | fit | sheet | small | guide */
(root => {
"use strict";
const SHEET = 300, MIN = 4;
function variants(kind){
  const K = STM.KINDS[kind]; if(!K) return [];
  const vf = ["type", "style", "scene", "shape"].find(x => Array.isArray(K[x]) && typeof K[x][0] === "string") || null;
  const sf = ["L", "W", "H"].find(x => Array.isArray(K[x]) && typeof K[x][0] === "number") || null;
  const sizes = sf ? [...new Set([K[sf][0], K[sf][2], K[sf][1]])] : [null], out = [];
  for(const v of vf ? K[vf] : [null]) for(const size of sizes){
    const P = STM.defaults(kind); if(vf) P[vf] = v; if(sf) P[sf] = size;
    out.push({kind, vf, v, sf, size, P});
  }
  return out;
}
function one(it){
  const D = Object.assign({}, (root.STUDIO_DICT || {}).ru || {}, (root.STUDIO && root.STUDIO.D && root.STUDIO.D.ru) || {});
  const row = {kind:it.kind, vf:it.vf, v:it.v, vl:it.v ? D["ty_" + it.v] || D["sy_" + it.v] || D[Object.keys(D).find(x => x.endsWith("_" + it.v) && x.length <= String(it.v).length + 4)] || it.v : "", sf:it.sf, size:it.size, parts:0, bad:[]};
  let m; try{ m = STM.build(it.kind, it.P); }catch(e){ row.bad.push({c:"build", t:"конструктор не собирается: " + String(e && e.message).slice(0, 100)}); return row; }
  if(!m || !m.parts || !m.parts.length){ row.bad.push({c:"build", t:"нет ни одной детали"}); return row; }
  row.parts = m.parts.length;
  let pl = null; try{ pl = KDPlan.plan(m, "ru"); }catch(e){ row.bad.push({c:"guide", t:"инструкция не строится"}); }
  const no = i => pl && pl.no && pl.no[i] != null ? pl.no[i] : i + 1;
  if(pl){
    const used = new Map(); pl.steps.forEach(s => (s.parts || []).forEach(i => used.set(i, (used.get(i) || 0) + 1)));
    const miss = m.parts.map((x, i) => i).filter(i => !used.has(i)), twice = [...used].filter(([, n]) => n > 1).map(([i]) => i);
    if(miss.length) row.bad.push({c:"guide", t:"детали не попали в инструкцию", n:miss.map(no).slice(0, 12)});
    if(twice.length) row.bad.push({c:"guide", t:"детали дважды в инструкции", n:twice.map(no).slice(0, 12)});
    const nums = [...new Set(pl.no)].sort((a, b) => a - b); if(nums.length && (nums[0] !== 1 || nums[nums.length - 1] !== nums.length)) row.bad.push({c:"guide", t:"номера деталей идут с пропусками"});
  }
  const big = [], thin = [];
  m.parts.forEach((x, i) => { const o = x.outer || []; if(!o.length) return;
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; o.forEach(([px, py]) => { a = Math.min(a, px); b = Math.max(b, px); c = Math.min(c, py); d = Math.max(d, py); });
    const w = b - a, h = d - c; if(Math.max(w, h) > SHEET + .01) big.push(no(i)); if(Math.min(w, h) < MIN - .01) thin.push(no(i)); });
  if(big.length) row.bad.push({c:"sheet", t:"не помещаются на лист 300×300", n:big.slice(0, 12)});
  if(thin.length) row.bad.push({c:"small", t:"тоньше 4 мм — сломаются", n:thin.slice(0, 12)});
  if(root.KDFit){
    /* wheels turned, doors open; meshed gears turn together, each by its own ratio (moves[k].spin = a number, as in the 3D view) */
    const open = {}, mv = m.moves || {}; Object.keys(mv).forEach(k => { const q = mv[k]; if(q.spin) open[k] = Math.PI / 3 * (typeof q.spin === "number" ? q.spin : 1); else if(typeof q.open === "number") open[k] = q.open; });
    const hit = new Map();
    for(const ps of Object.keys(open).length ? [{}, open] : [{}]){
      try{ KDFit.check(m, {poses:ps, step:1}).clashes.forEach(c => { const ia = m.parts.findIndex(x => x.name === c.a), ib = m.parts.findIndex(x => x.name === c.b);
        const k = [no(ia), no(ib)].sort((u, w) => u - w).join(" и "); if(!hit.has(k)) hit.set(k, Object.keys(ps).length); }); }
      catch(e){ row.bad.push({c:"fit", t:"проверку сборки не удалось провести"}); }
    }
    const shut = [...hit].filter(([, o]) => !o).map(([k]) => k), opn = [...hit].filter(([, o]) => o).map(([k]) => k);
    if(shut.length) row.bad.push({c:"fit", t:"в собранном виде детали заходят друг в друга", n:shut.slice(0, 12)});
    if(opn.length) row.bad.push({c:"fit", t:"при открытой двери / повороте колёс детали задевают друг друга", n:opn.slice(0, 12)});
  }
  return row;
}
root.KDInspect = {variants, one, SHEET, MIN};
})(typeof window !== "undefined" ? window : globalThis);
