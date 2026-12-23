/* Karlo_design — do the rubber-band shooters shoot one band for one pull? The real parts of every toy are driven: for every place of the trigger the wheel turns
   until a tooth meets a pallet (kd-blaster.js: KDBlaster.cycle). Good = from pull to pull exactly one tooth, at every place of the trigger some tooth is caught
   (never two bands), and the same with the play of a hand-made toy: the trigger's shaft ±0.25 mm each way, pallets 0.3 mm shorter or longer.
   Also: every spacer found its place, the trigger touches its two stops. Run: node tests/kits/blaster.cjs */
const fs = require("fs"), vm = require("vm"), path = require("path"), R = path.resolve(__dirname, "../..") + "/";
global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
[...fs.readFileSync(R + "assets/js/kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).concat("kd-sheet.js").forEach(f => vm.runInThisContext(fs.readFileSync(R + "assets/js/" + f, "utf8"), {filename:f}));
let bad = 0, n = 0; const say = (ok, t) => { n++; if(!ok){ bad++; console.log("BAD  " + t); } };
/* pallets longer or shorter: their tips lie inside the tip circle of the wheel */
const longer = (T, d) => T.map(([x, y]) => { const r = Math.hypot(x, y); return r < 21.7 ? [x * (r - d) / r, y * (r - d) / r] : [x, y]; });
for(const N of STM.KINDS.blaster.n){ const m = STM.build("blaster", Object.assign(STM.defaults("blaster"), {n:N})), S = m.parts.find(p => p.name === KDBlaster.star).outer, T = m.parts.find(p => p.name === KDBlaster.trigger).outer, press = KDBlaster.MECH[N].th * Math.PI / 180;
  const go = (t, o) => KDBlaster.cycle(S, t, +N, press, o), base = go(T); say(!base.bad, `${N} shots: ${base.bad}`); if(!base.bad) console.log(`${N} shots: one pull = one tooth; the pull moves the wheel ${base.half.toFixed(1)}° of ${360 / N}°`);
  for(const [dx, dy] of [[.25, 0], [-.25, 0], [0, .25], [0, -.25]]){ const c = go(T.map(([x, y]) => [x + dx, y + dy]), {loose:1}); say(!c.bad, `${N} shots, shaft moved ${dx} ${dy}: ${c.bad}`); }
  for(const d of [.3, -.3]){ const c = go(longer(T, d), {loose:1}); say(!c.bad, `${N} shots, pallets ${d}: ${c.bad}`); } }
/* a wheel that must fail: the test itself is awake */
{ const m = STM.build("blaster", STM.defaults("blaster")), S = m.parts.find(p => p.name === KDBlaster.star).outer, T = m.parts.find(p => p.name === KDBlaster.trigger).outer; say(!!KDBlaster.cycle(S, longer(T, -4), 8, .35, {loose:1}).bad, "a trigger with worn-off pallets is not noticed"); }
const K = STM.KINDS.blaster; let max = 0;
for(const type of K.type) for(const L of K.L.slice(0, 2).concat(K.L[2])) for(const v of [{}, {stock:"none", mag:"none", text:"Karlo"}, {sight:"scope", bipod:"on", mag:"drum", lace:"stars", ink:"hearts"}, {mag:"curved", bipod:"on", lace:"hearts", n:"6"}, {mag:"box", sight:"scope", stock:"none", lace:"slots", n:"5"}]){ const m = STM.build("blaster", Object.assign(STM.defaults("blaster"), {type, L}, v)), c = KDSheet.count(m), big = m.parts.filter(p => { const x = p.outer.map(q => q[0]), y = p.outer.map(q => q[1]); return Math.max(...x) - Math.min(...x) > 292 || Math.max(...y) - Math.min(...y) > 292; }).map(p => p.name); max = Math.max(max, c); say(!m.blaster.bad.length && !big.length, `${type} L ${L} ${JSON.stringify(v)}: no place for ${m.blaster.bad} ${big.length ? "too long " + big : ""}`); }
console.log(`${n - bad} of ${n} checks good, at most ${max} sheets`); process.exit(bad ? 1 : 0);
