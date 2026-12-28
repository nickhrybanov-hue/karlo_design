/* Karlo_design — is every part of every cutting file engraved with its number (kd-num.js), in free wood, the same number at every plywood thickness?
     node tests/kits/numbers.cjs [i/n] [kinds…]     one line per model; «!» = a fault */
const fs = require("fs"), vm = require("vm"), path = require("path"), R = path.join(__dirname, "../../assets/js/");
global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
[...fs.readFileSync(R + "kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).concat("kd-num.js", "kd-glyphs.js", "kd-sheet.js", "kd-fit.js", "kd-tight.js", "kd-click.js", "kd-asm.js", "kd-plan-wheels.js", "kd-plan-kits.js", "kd-plan.js").filter(f => fs.existsSync(R + f)).forEach(f => vm.runInThisContext(fs.readFileSync(R + f, "utf8"), {filename:f}));
const a = process.argv.slice(2), sh = (a.find(x => /^\d+\/\d+$/.test(x)) || "1/1").split("/").map(Number), only = a.filter(x => !/\//.test(x)), L = [];
for(const k of (only.length ? only : Object.keys(STM.KINDS)).filter(k => STM.KINDS[k])){ const K = STM.KINDS[k], f = ["type", "style", "shape", "model"].find(f => Array.isArray(K[f])); (f ? K[f] : [""]).forEach(v => L.push([k, v, Object.assign(STM.defaults(k), f ? {[f]:v} : {})])); }
const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [p, q] = P[i], [d, e] = P[j]; if((q > y) !== (e > y) && x < (d - p) * (y - q) / (e - q) + p) c = !c; } return c; };
let bad = 0;
L.filter((_, i) => i % sh[1] === sh[0] - 1).forEach(([k, v, p]) => { const t0 = Date.now(); let m, e = []; const make = ply => { const r = KDTight.tighten(STM.build(k, Object.assign({}, p, {ply}))); if(ply !== 3){ KDNum.like(r, STM.build(k, Object.assign({}, p))); } return KDClick.use(k, r); };
  try{ m = make(3); }catch(x){ console.log("! ", k, v, x.message); bad++; return; }
  const no = KDNum.nos(m), H = {}; if(m.parts.length < 2) return console.log("ok ", k, v, "one part, no number"); if(!no){ console.log("! ", k, v, "no numbers"); bad++; return; }
  if(new Set(no).size !== m.parts.length) e.push("numbers not one for each part");
  const none = [], out = [], over = []; m.parts.forEach((q, i) => { const r = KDNum.put(q, no[i]); if(!r) return none.push(q.name); if(r.over) over.push(q.name); H[r.h] = (H[r.h] || 0) + 1; if(r.lines.flat().some(([x, y]) => !inP(q.outer, x, y) || (q.holes || []).some(h => inP(h, x, y)))) out.push(q.name); });
  if(none.length) e.push("no room: " + none.slice(0, 6) + (none.length > 6 ? " +" + (none.length - 6) : "")); if(out.length) e.push("over the edge: " + out.slice(0, 5));
  const d = (KDSheet.dxf(m).match(/POLYLINE\n8\nENGRAVE/g) || []).length; if(d < m.parts.length - none.length) e.push("not in the DXF");
  const note = over.length ? ["over a pattern: " + over] : []; if(v === L.find(x => x[0] === k)[1]) for(const ply of [2.9, 3.2]){ const n = make(ply), x = KDNum.nos(n), by = new Map(m.parts.map((q, i) => [q.name, no[i]])); const df = n.parts.filter((q, i) => by.get(q.name) !== x[i]).length; if(df) note.push("ply " + ply + ": " + df + " other numbers"); }
  if(e.length) bad++; console.log((e.length ? "!  " : "ok ") + k, v, m.parts.length + " parts, height mm × parts", JSON.stringify(H), note.join("; "), e.join("; "), Date.now() - t0 + " ms"); });
console.log(bad ? bad + " BAD" : "all good"); process.exitCode = bad ? 1 : 0;
