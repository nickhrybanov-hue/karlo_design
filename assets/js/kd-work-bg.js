/* Karlo_design — the studio's background thread (started by kd-work.js): builds kits, finds their size range and checks the assembly,
   so the page never freezes (owner, Dec 22 2026: «переключаюсь между конструкторами, слишком лагает»). The same scripts as the page. */
"use strict";
self.window = self; self.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => [], documentElement:{}};
const poses = m => { const all = {}, mv = m.moves || {}; Object.keys(mv).forEach(k => { const v = mv[k]; if(v.spin) all[k] = Math.PI / 3 * (typeof v.spin === "number" ? v.spin : 1); else if(typeof v.open === "number") all[k] = v.open; }); return Object.keys(all).length ? [{}, all] : [{}]; };
const DO = {
  init(d){ importScripts(...d.libs); return {kinds:Object.keys(STM.KINDS)}; },
  build:d => STM.build(d.kind, d.p),
  limits:d => KDLimits.calc(d.kind, d.p, KDSheet.layout),
  fit(d){ const m = STM.build(d.kind, d.p), out = []; poses(m).forEach(ps => KDFit.check(m, {poses:ps, step:1}).clashes.forEach(c => { const a = m.parts.findIndex(p => p.name === c.a), b = m.parts.findIndex(p => p.name === c.b); if(a >= 0 && b >= 0) out.push([a, b]); })); return {n:m.parts.length, bad:out}; }};
self.onmessage = e => { const d = e.data; let r = null, err = ""; try{ r = DO[d.op](d); }catch(x){ err = String(x && x.message || x); } self.postMessage({id:d.id, r, err}); };
