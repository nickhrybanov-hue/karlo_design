/* Karlo_design — the moving track (kd-track.js): does the chain really run?
     node tests/kits/track.cjs [quick]
   For every length and number of road wheels, at many places of the handle over one link and over the whole round:
     chain   the pitch the loop needs stays within the play of the pins; neighbouring links bend less than their shoes allow
     teeth   no pin (toothpick Ø 1.8) cuts into the sprocket, and the pins on the sprocket really stand in its gullets
     roll    every road wheel, roller and the idler touches the shoes and never cuts into them
     sag     nowhere more than 62 mm of the upper run without a roller under it
     fit     no part goes into another (KDFit)
     guide   every part can still get in at its step
     cut     no hole at an edge, all on sheets, the four spacers found a place */
const fs = require("fs"), vm = require("vm"), path = require("path"), R = path.join(__dirname, "../../assets/js/"), quick = process.argv.includes("quick");
global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
["vendor/polygon-clipping.umd.min.js", "studio-models.js", "studio-kits.js", "design-geo.js", "kd-track.js", "kd-glyphs.js", "kd-sheet.js", "kd-fit.js", "kd-tight.js", "kd-asm.js", "kd-plan.js", "kd-inspect.js"].forEach(f => vm.runInThisContext(fs.readFileSync(R + f, "utf8"), {filename:f}));
const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
const isIn = (Q, [x, y]) => { let c = false; for(let i = 0, j = Q.length - 1; i < Q.length; j = i++){ const [a, b] = Q[i], [d, f] = Q[j]; if((b > y) !== (f > y) && x < (d - a) * (y - b) / (f - b) + a) c = !c; } return c; };
const gap = (Q, p) => { let d = 1e9; Q.forEach((a, i) => { d = Math.min(d, seg(p, a, Q[(i + 1) % Q.length])); }); return isIn(Q, p) ? -d : d; };
let bad = 0; const K = STM.KINDS.track, list = []; for(let L = K.L[0]; L <= K.L[1]; L += quick ? 40 : 20) for(const rw of quick ? ["auto"] : K.rw) list.push([L, rw]);
for(const [L, rw] of list){
  const m = STM.build("track", Object.assign(STM.defaults("track"), {L, rw})), G = m.track.G, e = [], n = m.track.links, sag = [G.S].concat(G.top, [G.I]).map((c, i, a) => i ? c[0] - a[i - 1][0] : 0), sp = m.parts.find(p => p.name === "SP").outer, S = G.S; let lo = 9, hi = 0, tooth = 9, sit = 9, back = 0; const roll = G.road.map(c => [c, G.r]).concat([[G.I, KDTrack.RI]], G.top.map(c => [c, KDTrack.RC, -4])).map(q => ({c:q[0], r:q[1], h:q[2] || 4.6, lo:99, hi:-99}));
  for(let i = 0; i < 12; i++){ const f = i / 12, r = G.pinsAt(f), a = -f * 2 * Math.PI / KDTrack.Z; lo = Math.min(lo, r.p - KDTrack.P); hi = Math.max(hi, r.p - KDTrack.P); let on = 0; roll.forEach(w => { const d = Math.min(...r.pins.map((p, k) => { const q = r.pins[(k + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], s = (w.c[0] - p[0]) * u[0] + (w.c[1] - p[1]) * u[1]; return s < -1 || s > l + 1 ? 99 : (w.c[1] - p[1]) * u[0] - (w.c[0] - p[0]) * u[1] + w.h - w.r; })); w.lo = Math.min(w.lo, d); w.hi = Math.max(w.hi, d); });
    r.pins.forEach((p, k) => { const d = [p[0] - S[0], p[1] - S[1]], q = [S[0] + d[0] * Math.cos(a) - d[1] * Math.sin(a), S[1] + d[0] * Math.sin(a) + d[1] * Math.cos(a)], g = gap(sp, q) - .9; tooth = Math.min(tooth, g); if(Math.hypot(...d) < KDTrack.RP + .4) on++;
      const b = r.pins[(k + 1) % n], c = r.pins[(k + 2) % n]; let w = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - p[1], b[0] - p[0]); while(w > Math.PI) w -= 2 * Math.PI; while(w < -Math.PI) w += 2 * Math.PI; back = Math.min(back, w); }); sit = Math.min(sit, on); }
  if(Math.max(...sag) > 62) e.push("the upper run hangs free over " + Math.max(...sag).toFixed(0) + " mm");
  if(lo < 0 || hi > .2) e.push(`pitch ${lo.toFixed(2)}…${hi.toFixed(2)}`); if(tooth < -.05) e.push("a pin cuts a tooth by " + (-tooth).toFixed(2)); if(sit < 3) e.push("only " + sit + " pins on the sprocket"); const rl = Math.min(...roll.map(w => w.lo)), rh = Math.max(...roll.map(w => w.lo)); if(rl < -.12) e.push("a wheel cuts a shoe by " + (-rl).toFixed(2)); if(rh > .6) e.push("a wheel hangs " + rh.toFixed(2) + " above the shoes"); if(back < -.1) e.push("bends backwards " + back.toFixed(2));
  const fit = {clashes:KDFit.phases(m, quick ? 5 : 9).flatMap(ps => KDFit.check(m, {poses:ps, only:KDFit.movers(m, ps)}).clashes)}; if(fit.clashes.length) e.push(fit.clashes.length + " clashes: " + fit.clashes.slice(0, 5).map(c => JSON.stringify(c).slice(0, 110)).join(" "));
  const gd = KDInspect.guide(m, KDPlan.plan(m, "ru")); if(gd.length) e.push("guide " + gd.map(g => g.t + " " + g.ids.map(i => m.parts[i].name)).slice(0, 4));
  const ed = KDInspect.edges(m); if(ed.length) e.push("edge " + JSON.stringify(ed[0]).slice(0, 120)); const X = m.parts.filter(p => /^X/.test(p.name)).length; if(X < 4) e.push("spacers " + X);
  if(e.length) bad++; console.log((e.length ? "!  " : "ok ") + L, rw, n + " links", m.track.road + " road wheels r " + G.r.toFixed(1), m.parts.length + " parts", KDSheet.count(m) + " sheets", "pin–tooth " + tooth.toFixed(2), "on sprocket " + sit, `wheel–shoe ${rl.toFixed(2)}…${rh.toFixed(2)}`, e.join("; "));
}
console.log(bad ? bad + " BAD" : "all good"); process.exitCode = bad ? 1 : 0;
