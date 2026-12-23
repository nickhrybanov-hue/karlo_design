/* Karlo_design — can a child really put every kit together in the order of its guide (kd-asm.js + kd-plan.js)?
     node tests/kits/guide.cjs [kinds…]                 one line per model: parts, steps, units, what is wrong (nothing floats, every way is free, every part once)
     node tests/kits/guide.cjs car v=fire [l=ru]        the whole guide of one model in words
   A «!» line is a fault. Works in Node, no browser. */
const fs = require("fs"), vm = require("vm"), path = require("path"), R = path.join(process.env.ROOT || path.join(__dirname, "../.."), "assets/js/");
global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
[...fs.readFileSync(R + "kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).concat("kd-sheet.js", "kd-fit.js", "kd-asm.js", "kd-plan-wheels.js", "kd-plan-kits.js", "kd-plan.js").filter(f => fs.existsSync(R + f)).forEach(f => vm.runInThisContext(fs.readFileSync(R + f, "utf8"), f));
const arg = process.argv.slice(2), only = (arg.find(x => x.startsWith("v=")) || "").slice(2), lang = (arg.find(x => x.startsWith("l=")) || "l=ru").slice(2), kinds = arg.filter(x => !x.includes("="));
function* models(){ for(const k of kinds.length ? kinds : Object.keys(STM.KINDS)){ const K = STM.KINDS[k] || {}, vf = ["type", "style", "shape", "model"].find(f => Array.isArray(K[f])); if(!vf){ yield [k, "", STM.defaults(k)]; continue; } for(const v of K[vf]) if(!only || v === only) yield [k, v, Object.assign({}, STM.defaults(k), {[vf]:v})]; } }
let bad = 0, n = 0;
for(const [k, v, p] of models()){
  let m; try{ m = STM.build(k, p); }catch(e){ console.log("! " + k, v, "does not build:", e.message); bad++; continue; } if(!m) continue; n++;
  const nm = i => m.parts[i].name, t = Date.now(), pl = KDPlan.plan(m, lang), dt = Date.now() - t, W = KDAsm.ways(m), used = new Map(), e = [];
  pl.steps.forEach((s, q) => {
    s.parts.forEach(i => used.set(i, (used.get(i) || 0) + 1)); if(s.kind === "done" || !s.show.length) return;
    if(s.lock) e.push("LOCKED " + s.parts.map(nm));
    const S = s.look.filter(i => !(s.via && s.via[i])), all = new Set([...s.show, ...s.look]); let left = s.kind === "unit" ? [S] : S.map(i => [i]);
    while(left.length && left[0].length){ const x = left.find(x => KDAsm.free(W, new Set(x), all).length); if(!x){ e.push("step " + (q + 1) + " no way in: " + left.flat().slice(0, 5).map(nm)); break; } x.forEach(i => all.delete(i)); left = left.filter(y => y !== x); }
    if(KDAsm.heaps(W, new Set([...s.show, ...s.look])) > 1) e.push("step " + (q + 1) + " floats: " + s.look.slice(0, 3).map(nm));
  });
  const miss = m.parts.filter((_, i) => used.get(i) !== 1); if(miss.length) e.push("not once in the guide: " + miss.map(x => x.name).slice(0, 9));
  if(e.length) bad++; console.log((e.length ? "!  " : "ok ") + k, v, m.parts.length + " parts,", pl.steps.length + " steps, units", pl.nodes.map(n => n.copies[0].length + "×" + n.times).join(" ") || "–", dt + " ms", e.slice(0, 6).join("; "), e.length > 6 ? "+" + (e.length - 6) : "");
  if(only) pl.steps.forEach((s, i) => console.log(String(i + 1).padStart(3), "[" + s.title + "]", s.parts.map(nm).join("+") || (s.put || []).length + " parts", "|", s.text));
}
console.log(bad ? bad + " BAD of " + n : "all " + n + " good"); process.exitCode = bad ? 1 : 0;
