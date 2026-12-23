/* Karlo_design — do the rubber-band shooters shoot one band for one pull? The real parts of every toy are driven: for every place of the trigger the wheel turns
   until a tooth meets a pallet (kd-blaster.js: KDBlaster.cycle). Good = from pull to pull exactly one tooth, at every place of the trigger some tooth is caught
   (never two bands), and the same with the play of a hand-made toy: the trigger's shaft ±0.25 mm each way, pallets 0.3 mm shorter or longer.
   Also: every spacer found its place, the trigger touches its two stops.
   The detailed toys (kd-blaster-rich.js, «Детали: много»): every plate is held at two places; nothing clashes at rest, while the magazine goes out and in, the bolt slides,
   the lever turns; the catch really holds the magazine and really lets it go; the bolt stops at both ends; and the toy can be put together in the order of the guide:
   every part (or its small unit) comes to its place along a straight line without passing through what is already there.
   And of every toy: the flat drawings (KDInspect.edges), no hole over an edge, wood round every hole.
   Run: node tests/kits/blaster.cjs [rich | simple] [type] */
const fs = require("fs"), vm = require("vm"), path = require("path"), R = path.resolve(__dirname, "../..") + "/";
global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
[...fs.readFileSync(R + "assets/js/kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).concat("kd-sheet.js", "kd-fit.js", "kd-inspect.js").forEach(f => vm.runInThisContext(fs.readFileSync(R + "assets/js/" + f, "utf8"), {filename:f}));
const what = process.argv[2], one = process.argv[3]; let bad = 0, n = 0; const say = (ok, t) => { n++; if(!ok){ bad++; console.log("BAD  " + t); } };
/* pallets longer or shorter: their tips lie inside the tip circle of the wheel */
const longer = (T, d) => T.map(([x, y]) => { const r = Math.hypot(x, y); return r < 21.7 ? [x * (r - d) / r, y * (r - d) / r] : [x, y]; });
for(const N of STM.KINDS.blaster.n){ const m = STM.build("blaster", Object.assign(STM.defaults("blaster"), {n:N, type:"pistol", detail:"simple"})), S = m.parts.find(p => p.name === KDBlaster.star).outer, T = m.parts.find(p => p.name === KDBlaster.trigger).outer, press = KDBlaster.MECH[N].th * Math.PI / 180;
  const go = (t, o) => KDBlaster.cycle(S, t, +N, press, o), base = go(T); say(!base.bad, `${N} shots: ${base.bad}`); if(!base.bad) console.log(`${N} shots: one pull = one tooth; the pull moves the wheel ${base.half.toFixed(1)}° of ${360 / N}°`);
  for(const [dx, dy] of [[.25, 0], [-.25, 0], [0, .25], [0, -.25]]){ const c = go(T.map(([x, y]) => [x + dx, y + dy]), {loose:1}); say(!c.bad, `${N} shots, shaft moved ${dx} ${dy}: ${c.bad}`); }
  for(const d of [.3, -.3]){ const c = go(longer(T, d), {loose:1}); say(!c.bad, `${N} shots, pallets ${d}: ${c.bad}`); } }
/* a wheel that must fail: the test itself is awake */
{ const m = STM.build("blaster", Object.assign(STM.defaults("blaster"), {detail:"simple"})), S = m.parts.find(p => p.name === KDBlaster.star).outer, T = m.parts.find(p => p.name === KDBlaster.trigger).outer; say(!!KDBlaster.cycle(S, longer(T, -4), 8, .35, {loose:1}).bad, "a trigger with worn-off pallets is not noticed"); }
const K = STM.KINDS.blaster; let max = 0;
/* the flat drawings: no hole over the edge of its part, 1.6 mm of wood round every hole (Dec 23: the laser would have cut open edges) */
const drawn = (m, tag) => { const e = KDInspect.edges(m); say(!e.length, `${tag}: ${e.slice(0, 6).map(x => `${x.name} ${x.t === "over" ? "a hole runs over the edge" : x.t === "cross" ? "the outline crosses itself" : x.t + " " + x.d.toFixed(2) + " mm"}`)}`); const k = KDInspect.necks(m, 2.2); say(!k.length, `${tag}: a sliver ${k.slice(0, 5).map(x => x.name + " " + x.d.toFixed(2) + " mm at " + x.at.map(Math.round))}`); };
/* the same parts with no hole touching: a hole pushed over the edge must be noticed */
{ const m = STM.build("blaster", STM.defaults("blaster")), p = m.parts.find(q => q.holes.length), x = Math.max(...p.outer.map(v => v[0])); say(KDInspect.edges({parts:[Object.assign({}, p, {holes:[[[x - 2, p.outer[0][1]], [x + 2, p.outer[0][1]], [x + 2, p.outer[0][1] + 3], [x - 2, p.outer[0][1] + 3]]]})]}).length > 0, "a hole over the edge is not noticed"); }
if(what !== "rich") for(const type of K.type) for(const L of K.L.slice(0, 2).concat(K.L[2])) for(const v of [{}, {stock:"none", mag:"none", text:"Karlo"}, {sight:"scope", bipod:"on", mag:"drum", lace:"stars", ink:"hearts"}, {mag:"curved", bipod:"on", lace:"hearts", n:"6"}, {mag:"box", sight:"scope", stock:"none", lace:"slots", n:"5"}]){ const m = STM.build("blaster", Object.assign(STM.defaults("blaster"), {type, L, detail:"simple"}, v)), c = KDSheet.count(m), big = m.parts.filter(p => { const x = p.outer.map(q => q[0]), y = p.outer.map(q => q[1]); return Math.max(...x) - Math.min(...x) > 292 || Math.max(...y) - Math.min(...y) > 292; }).map(p => p.name); max = Math.max(max, c); say(!m.blaster.bad.length && !big.length, `${type} L ${L} ${JSON.stringify(v)}: no place for ${m.blaster.bad} ${big.length ? "too long " + big : ""}`); drawn(m, `${type} simple L ${L} ${JSON.stringify(v)}`); }
/* ---- the detailed ones ---- */
const D6 = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], shifted = (p, d, k) => Object.assign({}, p, {pos:p.pos.map((v, i) => v + d[i] * k)});
/* can these parts come to their place along a line past the ones that are there? */
const FAR = [1.2, 3, 5.5, 9, 14, 21, 30, 45, 70, 110, 170], clear = (group, there) => KDFit.check({parts:group.concat(there), moves:{}}, {step:1.1, margin:.3, only:new Set(group)}).ok, along = (group, there, d) => FAR.every(k => clear(group.map(p => shifted(p, d, k)), there));
/* … or first straight in from the side, then a short push along the toy (the bearing plates of the drum: onto their tongues) */
const comes = (group, there, m) => D6.some(d => along(group, there, d)) || [[1, 0, 0], [-1, 0, 0]].some(a => clear(group.map(p => shifted(p, a, 1.6)), there) && [3.6, 5].some(k => { const g = group.map(p => shifted(p, a, k)); return clear(g, there) && D6.some(d => along(g, there, d)); }));
function assembles(m){ const P = m.parts.slice().sort((a, b) => a.seq - b.seq), out = [], built = {main:[]}; const unitOf = p => p.unit || "main", last = {}; P.forEach(p => { last[unitOf(p)] = p; });
  const steps = []; P.forEach(p => { const l = steps[steps.length - 1]; if(l && Math.floor(l[0].seq) === Math.floor(p.seq) && l[0].stage === p.stage && unitOf(l[0]) === unitOf(p) && (l[0].move || "") === (p.move || "")) l.push(p); else steps.push([p]); });
  for(const st of steps){ const u = unitOf(st[0]), B = built[u] = built[u] || []; const was = B.slice(); let left = st.slice(), go = true; while(left.length && go){ go = false; for(const p of left.slice()) if(comes([p], B, m)){ B.push(p); left = left.filter(q => q !== p); go = true; } } if(left.length){ if(comes(st, was, m)) B.push(...left); else { out.push(left.map(p => p.name).join("+")); B.push(...left); } }
    if(u !== "main" && st.includes(last[u])){ const un = m.units && m.units[u]; if(!un || !un.path) if(!comes(B, built.main, m)) out.push("unit " + u); built.main.push(...B); } }
  return out; }
if(what !== "simple") for(const type of Object.keys(KDBlaster.RICH).filter(t => !one || t === one)){ const F = KDBlaster.RICHF[type], opt = f => F.includes(f) ? K[f] : [K[f][0]]; let sh = [];
  const list = []; for(const L of [150, 165, 185]) for(const stock of opt("stock")) for(const mag of F.includes("mag") ? ["on", "none"] : ["on"]) list.push({L, stock, mag, n:K.n[list.length % 4], lace:K.lace[list.length % 5], ink:K.ink[list.length % 6], text:list.length % 2 ? "Karlo" : ""});
  if(F.includes("mag")) for(const mag of ["box", "curved", "drum"]) list.push({L:165, mag}); list.push({L:165, ply:2.9}, {L:165, ply:3.3});
  for(const v of list){ const m = STM.build("blaster", Object.assign(STM.defaults("blaster"), {type, detail:"rich"}, v)), t = v.ply || 3, tag = `${type} ${JSON.stringify(v)}`; sh.push(KDSheet.count(m)); say(!m.blaster.bad.length, `${tag}: ${m.blaster.bad}`); drawn(m, tag);
    say(!KDSheet.layout(m).big, tag + ": a part is bigger than the sheet"); const small = m.parts.filter(p => [0, 1].some(k => Math.max(...p.outer.map(q => q[k])) - Math.min(...p.outer.map(q => q[k])) < 3.99)).map(p => p.name); say(!small.length, `${tag}: thinner than 4 mm ${small}`);
    const ph = KDFit.phases(m, 4), hit = new Set(); ph.forEach((ps, i) => { const go = new Set(m.parts.filter(p => p.move && p.move in ps)); KDFit.check(m, {poses:ps, step:.9, only:i ? go : undefined}).clashes.forEach(c => hit.add(c.a + "×" + c.b + " " + Object.keys(ps).join())); }); say(!hit.size, `${tag}: parts meet: ${[...hit].slice(0, 8)}`);
    /* the magazine */
    if(m.moves.mag){ const M = m.moves.mag, C = m.moves.catch, only = new Set(m.parts.filter(p => p.move === "mag")), hits = ps => KDFit.check(m, {poses:ps, step:.35, margin:.12, only}).clashes.filter(c => m.parts.find(p => p.name === c.b).move === "catch" || m.parts.find(p => p.name === c.a).move === "catch").length;
      if(C){ const way = [.03, .05, .08, .12, .16].map(k => k * M.open); say(way.some(k => hits({mag:k})), tag + ": the catch does not hold the magazine"); say(!way.some(k => hits({mag:k, catch:k})), tag + ": the pressed catch does not let the magazine go"); } }
    /* what slides must stop at both ends */
    for(const k of ["bolt", "slide"]) if(m.moves[k] && m.moves[k].stop !== false){ const q = m.moves[k], n0 = (q.tab.x.length - 1) / 2, ex = q.tab.x[n0], far = dx => KDFit.check(Object.assign({}, m, {moves:Object.assign({}, m.moves, {[k]:{origin:[0, 0, 0], axis:"z", tab:{a:[0, 0], x:[dx, dx], y:[0, 0]}, open:1}})}), {poses:{[k]:1}, step:.6, margin:.15, only:new Set(m.parts.filter(p => p.move === k))}).ok; say(!far(ex + Math.sign(ex) * 1.6), `${tag}: ${k} does not stop at the back`); say(!far(-Math.sign(ex) * 1.6), `${tag}: ${k} does not stop in front`); }
    if(v.L === 165 && v.stock !== "none" && v.mag === "on" && !v.ply){ const bad = assembles(m); say(!bad.length, `${tag}: cannot be put in place in this order: ${bad.join(", ")}`); } }
  console.log(`${type}: detailed, ${[...new Set(sh)].sort().join("–")} sheets`); }
/* a toy saved before «Детали» existed stays the light toy it was; a new one is the detailed one */
{ const o = STM.defaults("blaster"), nn = p => STM.build("blaster", STM.fill("blaster", p)).parts.length; delete o.detail; Object.assign(o, {type:"assault", L:165}); const light = nn(Object.assign({}, o, {detail:"simple"})), got = [nn(o), nn({type:"assault", L:165}), nn(Object.assign({}, o, {detail:"rich"}))];
  n++; if(got[0] !== light || got[1] <= light || got[2] !== got[1]){ bad++; console.log("BAD  old saved designs", light, got); } }
console.log(`${n - bad} of ${n} checks good, the simple ones at most ${max} sheets`); process.exit(bad ? 1 : 0);
