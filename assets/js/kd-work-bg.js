/* Karlo_design — the studio's background thread (started by kd-work.js): builds kits, finds their size range and checks the assembly,
   so the page never freezes (owner, Dec 22 2026: «переключаюсь между конструкторами, слишком лагает»). The same scripts as the page. */
"use strict";
self.window = self; self.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => [], documentElement:{}};
const big = m => m.parts.length > 60, poses = m => KDFit.phases(m, big(m) ? 3 : 4);   /* a big machine: a coarser look, or a phone works on it for half a minute */
const DO = {
  init(d){ importScripts(...d.libs); return {kinds:Object.keys(STM.KINDS)}; },
  build:d => STM.build(d.kind, d.p),
  limits:d => KDLimits.calc(d.kind, d.p, KDSheet.layout),
  guide:d => { const m = STM.build(d.kind, d.p), b = KDPlan.build(m); return {n:m.parts.length, b}; },
  fit(d){ const m = STM.build(d.kind, d.p), out = []; poses(m).forEach(ps => KDFit.check(m, {poses:ps, step:big(m) ? 1.4 : 1, only:KDFit.movers(m, ps)}).clashes.forEach(c => { const a = m.parts.findIndex(p => p.name === c.a), b = m.parts.findIndex(p => p.name === c.b); if(a >= 0 && b >= 0) out.push([a, b]); })); return {n:m.parts.length, bad:out}; }};
self.onmessage = e => { const d = e.data; let r = null, err = ""; try{ r = DO[d.op](d); }catch(x){ err = String(x && x.message || x); } self.postMessage({id:d.id, r, err}); };
