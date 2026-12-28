/* Karlo_design — the kit inspector's checks (shared by the nightly robot tests/kits/inspect.cjs and «Карло админ» →
   «Проверка конструкторов»). Needs a page with the studio kits (lab.html): STM, KDPlan, KDFit.
   KDInspect.variants(kind) → [{kind, vf, v, sf, size, P}] — every model × smallest / usual / biggest size
   KDInspect.one(item) → {kind, vf, v, sf, size, parts, bad:[{c, t, n}]}   c: build | fit | sheet | small | edge | guide
   KDInspect.edges(model) → [{i, name, t, d}]: what the laser would spoil — a hole over the edge of its part, or too little wood round a hole
   KDInspect.necks(model, mm) → slivers of the outline */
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
/* the flat drawings themselves (Dec 23, owner looked at the cutting plan: a hole ran over the edge): every hole lies inside its part, WOOD mm of wood to the edge and to the next hole.
   An open notch is part of the outline and is fine. t: over = the hole crosses the edge, edge = thin wood to the edge, holes = thin wood between two holes, cross = the outline crosses itself */
const WOOD = 1.6;
function edges(m, wood){
  const min = (wood || WOOD) - 1e-6, seg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y || 1, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)); return Math.hypot(p[0] - a[0] - u * x, p[1] - a[1] - u * y); };
  const inn = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const sd = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), meet = (a, b, c, d) => sd(a, b, c) * sd(a, b, d) < -1e-9 && sd(c, d, a) * sd(c, d, b) < -1e-9;
  const box = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
  const dist = (A, B, far) => { let q = far; for(const [P, Q] of [[A, B], [B, A]]) for(const p of P) for(let i = 0; i < Q.length; i++){ const a = Q[i], b = Q[(i + 1) % Q.length]; if(Math.min(a[0], b[0]) - p[0] > q || p[0] - Math.max(a[0], b[0]) > q || Math.min(a[1], b[1]) - p[1] > q || p[1] - Math.max(a[1], b[1]) > q) continue; q = Math.min(q, seg(p, a, b)); } return q; };
  const crosses = (A, B) => { for(let i = 0; i < A.length; i++) for(let j = 0; j < B.length; j++) if(meet(A[i], A[(i + 1) % A.length], B[j], B[(j + 1) % B.length])) return true; return false; };
  const out = [];
  m.parts.forEach((p, i) => { const O = p.outer || [], H = p.bend ? KDFit.real(p) : p.holes || [], put = (t, d) => out.push({i, name:p.name, t, d}); if(O.length < 3) return;
    for(let a = 0, bad = false; a < O.length && !bad; a++) for(let b = a + 2; b < O.length; b++){ if(a === 0 && b === O.length - 1) continue; if(meet(O[a], O[a + 1], O[b], O[(b + 1) % O.length])){ put("cross", 0); bad = true; break; } }
    const bx = H.map(box); H.forEach((h, k) => { if(!h.length) return; if(h.some(([x, y]) => !inn(O, x, y)) || crosses(h, O)) return put("over", 0);
      const d = dist(h, O, min); if(d < min) put("edge", d);
      for(let j = k + 1; j < H.length; j++){ const A = bx[k], B = bx[j]; if(!H[j].length || A[0] - B[2] > min || B[0] - A[2] > min || A[1] - B[3] > min || B[1] - A[3] > min) continue; if(crosses(h, H[j]) || inn(H[j], ...h[0]) || inn(h, ...H[j][0])) put("holes", 0); else { const e = dist(h, H[j], min); if(e < min) put("holes", e); } } }); });
  return out;
}
/* thin necks and slivers: two places of the outline closer than `min` with wood between them, though far apart along the outline → [{name, d, at}] */
function necks(m, min){
  const out = [];
  m.parts.forEach(p => { const O = (p.outer || []).filter((q, i, a) => { const r = a[(i + 1) % a.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > .02; }), n = O.length, pt = []; let per = 0; if(n < 3) return;
    for(let i = 0; i < n; i++){ const q = O[i], r = O[(i + 1) % n], l = Math.hypot(r[0] - q[0], r[1] - q[1]), k = Math.max(1, Math.ceil(l)); for(let j = 0; j < k; j++) pt.push([q[0] + (r[0] - q[0]) * j / k, q[1] + (r[1] - q[1]) * j / k, per + l * j / k]); per += l; }
    const inn = (x, y) => { let c = false; for(let i = 0, j = n - 1; i < n; j = i++){ const a = O[i], b = O[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    let best = min, at = null; for(let i = 0; i < pt.length; i++) for(let j = i + 1; j < pt.length; j++){ const dx = pt[i][0] - pt[j][0]; if(dx >= best || dx <= -best) continue; const d = Math.hypot(dx, pt[i][1] - pt[j][1]); if(d >= best) continue; const al = Math.min(pt[j][2] - pt[i][2], per - pt[j][2] + pt[i][2]); if(al < d * 3 + 4 || !inn((pt[i][0] + pt[j][0]) / 2, (pt[i][1] + pt[j][1]) / 2)) continue; best = d; at = pt[i].slice(0, 2); }
    if(at) out.push({name:p.name, d:best, at}); });
  return out;
}
/* can the guide really be followed? Every part has a free way in at its step, and nothing hangs in the air → [{t: way | float | lock, s: step, ids}] */
function guide(m, pl){
  const W = KDAsm.ways(m), out = [];
  pl.steps.forEach((s, q) => { if(s.lock) out.push({t:"lock", s:q + 1, ids:s.look});   /* also when it is the first step of a unit */ if(s.kind === "done" || s.kind === "scheme" || !s.show.length || s.chain || s.tp) return;   /* a chain is laid round the wheels open and closed there */
    const S = s.look.filter(i => !(s.via && s.via[i])), all = new Set([...s.show, ...s.look]); let left = s.kind === "unit" ? [S] : S.map(i => [i]);
    while(left.length && left[0].length){ const x = left.find(x => KDAsm.free(W, new Set(x), all).length); if(!x){ out.push({t:"way", s:q + 1, ids:left.flat()}); break; } x.forEach(i => all.delete(i)); left = left.filter(y => y !== x); }
    if(KDAsm.heaps(W, new Set([...s.show, ...s.look].filter(i => s.node || !m.apart || m.parts[i].unit !== m.apart).filter(i => !m.rests || m.parts[i].unit !== m.rests || s.node || [...s.show, ...s.look].some(j => /^side/.test(m.parts[j].name))))) > 1) out.push({t:"float", s:q + 1, ids:s.look}); });
  return out;
}
function one(it){
  const D = Object.assign({}, (root.STUDIO_DICT || {}).ru || {}, (root.STUDIO && root.STUDIO.D && root.STUDIO.D.ru) || {});
  const row = {kind:it.kind, vf:it.vf, v:it.v, vl:it.v ? D["ty_" + it.kind + "_" + it.v] || D["ty_" + it.v] || D["sy_" + it.v] || D[Object.keys(D).find(x => x.endsWith("_" + it.v) && x.length <= String(it.v).length + 4)] || it.v : "", sf:it.sf, size:it.size, parts:0, bad:[]};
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
    if(root.KDAsm){ const G = guide(m, pl), shut = G.filter(g => g.t !== "float"), air = G.filter(g => g.t === "float"), ns = L => [...new Set(L.flatMap(g => g.ids).map(no))].slice(0, 12); if(shut.length) row.bad.push({c:"guide", t:"по инструкции деталь уже не вставить", n:ns(shut)}); if(air.length) row.bad.push({c:"guide", t:"в инструкции деталь висит в воздухе", n:ns(air)}); }
    const nums = [...new Set(pl.no)].sort((a, b) => a - b); if(nums.length && (nums[0] !== 1 || nums[nums.length - 1] !== nums.length)) row.bad.push({c:"guide", t:"номера деталей идут с пропусками"});
  }
  const big = [], thin = [];
  m.parts.forEach((x, i) => { const o = x.outer || []; if(!o.length) return;
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; o.forEach(([px, py]) => { a = Math.min(a, px); b = Math.max(b, px); c = Math.min(c, py); d = Math.max(d, py); });
    const w = b - a, h = d - c; if(Math.max(w, h) > SHEET + .01) big.push(no(i)); if(Math.min(w, h) < MIN - .01) thin.push(no(i)); });
  if(big.length) row.bad.push({c:"sheet", t:"не помещаются на лист 300×300", n:big.slice(0, 12)});
  if(thin.length) row.bad.push({c:"small", t:"тоньше 4 мм — сломаются", n:thin.slice(0, 12)});
  { const E = edges(m), pick = f => [...new Set(E.filter(f).map(e => no(e.i)))].slice(0, 12), over = pick(e => e.t === "over" || e.t === "cross"), near = pick(e => e.t !== "over" && e.t !== "cross");
    if(over.length) row.bad.push({c:"edge", t:"вырез выходит за край детали — лазер испортит деталь", n:over}); if(near.length) row.bad.push({c:"edge", t:"у выреза меньше 1,6 мм дерева — может сломаться", n:near}); }
  if(root.KDFit){
    /* wheels turned, doors open; meshed gears turn together, each by its own ratio (moves[k].spin = a number, as in the 3D view) */
    const hit = new Map();
    for(const ps of KDFit.phases(m, 4)){
      try{ KDFit.check(m, {poses:ps, step:1, only:KDFit.movers && KDFit.movers(m, ps)}).clashes.forEach(c => { const ia = m.parts.findIndex(x => x.name === c.a), ib = m.parts.findIndex(x => x.name === c.b);
        const k = [no(ia), no(ib)].sort((u, w) => u - w).join(" и "); if(!hit.has(k)) hit.set(k, Object.keys(ps).length); }); }
      catch(e){ row.bad.push({c:"fit", t:"проверку сборки не удалось провести"}); }
    }
    const shut = [...hit].filter(([, o]) => !o).map(([k]) => k), opn = [...hit].filter(([, o]) => o).map(([k]) => k);
    if(shut.length) row.bad.push({c:"fit", t:"в собранном виде детали заходят друг в друга", n:shut.slice(0, 12)});
    if(opn.length) row.bad.push({c:"fit", t:"при открытой двери / повороте колёс детали задевают друг друга", n:opn.slice(0, 12)});
  }
  return row;
}
root.KDInspect = {variants, one, edges, necks, WOOD, SHEET, MIN, guide};
})(typeof window !== "undefined" ? window : globalThis);
