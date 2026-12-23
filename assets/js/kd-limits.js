/* Karlo_design — the sizes a kit can have: from the smallest whose every part and wall keeps MIN mm of wood to the biggest that fits the sheet.
   Shared by the page (studio.js) and its background thread (kd-work-bg.js): dozens of builds per answer, up to seconds on a phone.
   KDLimits.key(kind, p) → the cache key · KDLimits.calc(kind, p, layout) → {sk, lo, hi, one} (one = the biggest size on one sheet, or null) */
(root => {
"use strict";
const SHEET = 300, GAP = 3, MIN_PART = 4;
const bbox = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.outer.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return {w:c - a, h:d - b}; };
const sizeKey = k => ["L", "W", "H"].find(x => STM.KINDS[k][x]);
/* every hole of every part at least MIN_PART mm from the edge and from the other holes (a little slack for arcs drawn as polygons) */
function woodOk(m){
  const W = MIN_PART - .15, seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
  const near = (A, B) => A.some(p => B.some((a, j) => seg(p, a, B[(j + 1) % B.length]) < W));
  const box = h => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; h.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
  return m.parts.every(p => { const bs = p.holes.map(box);
    return p.holes.every((h, i) => !near(h, p.outer) && p.holes.every((g, j) => { if(j <= i) return true; const A = bs[i], B = bs[j];
      if(A[0] - B[2] >= W || B[0] - A[2] >= W || A[1] - B[3] >= W || B[1] - A[3] >= W) return true; return !near(h, g) && !near(g, h); })); });
}
/* fields in STM.LIMFREE[kind] never change which part is the biggest / smallest: they do not recompute the range */
const key = (kind, p) => { const o = Object.assign({}, p, {text:"", [sizeKey(kind)]:0}, ...Object.keys((STM.LIVE || {})[kind] || {}).concat((STM.LIMFREE || {})[kind] || []).map(f => ({[f]:0}))); delete o.lang;
  return kind + JSON.stringify(Object.keys(o).sort().map(k => [k, typeof STM.KINDS[kind][k] === "undefined" ? o[k] : typeof STM.KINDS[kind][k][0] === "number" ? +o[k] : String(o[k])])); };
function calc(kind, p, layout){
  const sk = sizeKey(kind); if(!sk) return null; const fix = (STM.SIZEFIX || {})[kind]; if(fix) return {sk, lo:fix[0], hi:fix[1], one:null};   /* a kit with its own checked range (kd-park.js); always several sheets */
  const LIM = SHEET - 2 * GAP, step = STM.KINDS[kind][sk][3] || 10, made = new Map();
  const mk = v => { if(!made.has(v)) made.set(v, STM.build(kind, Object.assign({}, p, {[sk]:v, lang:"en"}))); return made.get(v); };
  /* parts grow linearly with the size (the plywood thickness does not), so two builds give each part's slope */
  const at = v => { const seen = {}, out = {}; mk(v).parts.forEach(q => { const b = bbox(q), nm = q.name + "#" + (seen[q.name] = (seen[q.name] || 0) + 1); out[nm] = [Math.max(b.w, b.h), Math.min(b.w, b.h)]; }); return out; };
  const a = at(200), b = at(400);
  let hi = 3000, lo = 40;
  for(const nm in a){
    if(!b[nm]) continue;
    const sM = (b[nm][0] - a[nm][0]) / 200, sm = (b[nm][1] - a[nm][1]) / 200;
    if(sM > .05) hi = Math.min(hi, 200 + (LIM - a[nm][0]) / sM);
    if(sm > .02) lo = Math.max(lo, 200 + (MIN_PART - a[nm][1]) / sm);
  }
  hi = Math.floor(hi / step) * step; lo = Math.max((STM.SIZEMIN || {})[kind] || 60, Math.ceil(lo / step) * step);   /* STM.SIZEMIN: smaller, a kit's parts would meet (kd-ship.js) */
  const fits = v => Object.values(at(v)).every(d => d[0] <= LIM);
  /* step down to the biggest that fits: one by one near the estimate, then in growing strides and back by halves (a wrong estimate of 1.5 m cost minutes) */
  for(const v of [400, 500, 600]) if(hi > v && !fits(v)){ hi = v; break; }   /* never build a metre-long kit only to learn it is too big */
  let n = 0, no = null; while(hi > lo && n < 4 && !fits(hi)){ no = hi; hi -= step; n++; }
  if(n === 4 && hi > lo && !fits(hi)){ no = hi; let d = 2 * step; while(hi > lo){ hi = Math.max(lo, hi - d); if(fits(hi)) break; no = hi; d *= 2; }
    while(no - hi > step){ const mid = Math.round((hi + no) / 2 / step) * step; if(mid <= hi || mid >= no) break; if(fits(mid)) hi = mid; else no = mid; }
    for(let j = 4; j > 1; j--) if(fits(hi + j * step)){ hi += j * step; break; } }   /* a part 300 mm long is cut in two one step later: a single size may fail between good ones */
  if(lo > hi) lo = hi;
  /* and no smaller than where every hole still keeps MIN_PART mm of wood round it (thinner plywood breaks) */
  const wb = v => woodOk(mk(v));
  if(wb(hi)) while(lo < hi && !wb(lo)) lo += step;   /* kits not yet drawn to this rule keep their range */
  /* the biggest size that still fits one sheet (the class price covers one sheet) */
  const one = v => layout(mk(v)).sheets.length <= 1;
  let a1 = lo, b1 = hi, best = one(lo) ? lo : null;
  if(best !== null){ while(b1 - a1 > step){ const mid = Math.round((a1 + b1) / 2 / step) * step; if(mid <= a1 || mid >= b1) break; if(one(mid)){ a1 = mid; best = mid; } else b1 = mid; } if(one(b1)) best = b1; }
  return {sk, lo, hi, one:best};
}
root.KDLimits = {key, calc, sizeKey};
})(typeof window !== "undefined" ? window : self);
