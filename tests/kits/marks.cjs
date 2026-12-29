/* Engraving never runs out of its part (owner, Dec 29: the fighter, parts 4 and 8): every kit × every model × smallest / usual / biggest size.
   node tests/kits/marks.cjs [kinds…] */
const fs = require("fs"), vm = require("vm"), path = require("path"), R = path.join(__dirname, "../../assets/js/"), only = process.argv.slice(2);
global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
[...fs.readFileSync(R + "kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).concat("kd-glyphs.js").forEach(f => vm.runInThisContext(fs.readFileSync(R + f, "utf8"), f));
const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const [a, b] = P[i], [d, e] = P[j]; if((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
let bad = 0, n = 0;
for(const kind of Object.keys(STM.KINDS).filter(k => !only.length || only.includes(k))){ const K = STM.KINDS[kind], f = ["type", "style", "scene", "shape", "model"].find(q => Array.isArray(K[q]) && typeof K[q][0] === "string"), L = ["L", "W", "H", "R"].find(q => Array.isArray(K[q]) && typeof K[q][0] === "number"), d = STM.defaults(kind); let b0 = bad, c = 0;
  for(const v of f ? K[f] : [null]) for(const size of L ? [...new Set([K[L][0], d[L], K[L][1]])] : [null]){ let m; try{ m = STM.build(kind, Object.assign({}, d, f ? {[f]:v} : {}, size ? {[L]:size} : {})); }catch(e){ continue; } if(!m) continue; c++;
    m.parts.forEach(p => { let w = 0; (p.marks || []).concat(p.engrave ? [Object.assign({k:"text"}, p.engrave)] : []).forEach(k => { n++;
      const G = k.k === "circle" || k.k === "shield" ? [Array.from({length:48}, (_, i) => [k.x + k.r * Math.cos(i * Math.PI / 24), k.y + k.r * Math.sin(i * Math.PI / 24)])] : k.k === "rect" ? [[[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]]] : k.k === "text" ? KDGlyphs.rings(k.text, k.x, k.y, k.size) || [] : k.k === "rings" ? k.rings : [k.pts || []];
      G.forEach(r => r.forEach((a, i) => { const e = r[i + 1] || (k.k === "line" ? a : r[0]); [a, [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2]].forEach(q => { if(!inP(p.outer, q[0], q[1])) w = Math.max(w, Math.min(...p.outer.map((s, j) => seg(q, s, p.outer[(j + 1) % p.outer.length])))); }); })); });
      if(w > .1){ bad++; console.log("✗", kind, v || "", size || "", p.name, w.toFixed(1) + " mm outside"); } }); }
  console.log(bad === b0 ? "ok" : "✗", kind, c, "models"); }
console.log(bad ? bad + " BAD" : `all good, ${n} marks`); process.exitCode = bad ? 1 : 0;
