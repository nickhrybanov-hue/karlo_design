/* Karlo_design — do the letters of the cryptex stand in the middle of their tiles in the cutting files, as outlines, never as text? (owner, Dec 28)
   node tests/kits/letters.cjs */
"use strict";
const fs = require("fs"), vm = require("vm"), R = __dirname + "/../../assets/js/"; globalThis.window = globalThis;
[...fs.readFileSync(R + "kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).concat("kd-num.js", "kd-glyphs.js", "kd-sheet.js").forEach(f => { try{ vm.runInThisContext(fs.readFileSync(R + f, "utf8"), {filename:f}); }catch(e){ if(!/document|window|location/.test(e.message)) throw e; } });
const bb = P => { const X = P.map(p => p[0]), Y = P.map(p => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
let n = 0, bad = 0, worst = 0, edge = 9; const seen = new Set(), ok = (c, t) => { n++; if(!c){ bad++; if(bad < 15) console.log("BAD", t); } };
for(const word of ["КАРЛО", "ЙОЖИК", "ЇЖАЧОК", "LEONARDO", "HÄMÄRÄ", "ЩУКА"]) for(const ply of [3, 2.7]){
  const m = STM.build("cryptex", Object.assign(STM.defaults("cryptex"), {word, text:word, code:word, ply})), svg = [].concat(KDSheet.svg(m)).join(""), dxf = KDSheet.dxf(m);
  ok(!/\nTEXT\n/.test(dxf), word + ": a TEXT in the DXF"); ok(!(svg.match(/<g[^>]*id="ENGRAVE"[\s\S]*?<\/g>/) || [""])[0].includes("<text"), word + ": a text in the SVG");
  /* the polylines of the DXF: every letter ring lies inside one tile outline; its letter's own middle = the tile's middle between the tabs */
  const L = dxf.split("\n"), polys = []; for(let i = 0; i < L.length; i += 2) if(L[i] === "0" && L[i + 1] === "POLYLINE"){ const lay = L[i + 3], P = []; i += 2; while(L[i + 1] !== "SEQEND"){ if(L[i] === "0" && L[i + 1] === "VERTEX") P.push([+L[i + 5], +L[i + 7]]); i += 2; } polys.push({lay, b:bb(P)}); }
  const E = polys.filter(p => p.lay === "ENGRAVE").map(p => p.b);
  KDSheet.layout(m).sheets.forEach((sh, i) => sh.place.filter(q => /^tile/.test(q.p.name)).forEach(q => {
    const k = q.p.marks.find(k => k.k === "text"), S = KDSheet.size ? 0 : 0, tr = P => KDSheet.tf(q, i * (KDSheet.W + 20))(P).map(([x, y]) => [x, KDSheet.H - y]), G = bb([].concat(...KDGlyphs.rings(k.text, k.x, k.y, k.size))), box = bb(tr([[G[0], G[1]], [G[2], G[3]]])); seen.add(k.text);
    const O = bb(q.p.outer), TW = Math.max(...q.p.outer.filter(p => Math.abs(p[1] - O[1]) < .01).map(p => p[0])), want = tr([[TW / 2, 0]])[0], got = E.filter(e => e[0] > box[0] - .05 && e[1] > box[1] - .05 && e[2] < box[2] + .05 && e[3] < box[3] + .05);
    const u = got.length ? bb([].concat(...got.map(e => [[e[0], e[1]], [e[2], e[3]]]))) : [0, 0, 0, 0], off = Math.hypot((u[0] + u[2]) / 2 - want[0], (u[1] + u[3]) / 2 - want[1]); worst = Math.max(worst, off); edge = Math.min(edge, G[0], TW - G[2], G[1] - O[1], O[3] - G[3]);
    ok(off < .05, `${word} ${q.p.name} «${k.text}» ${off.toFixed(2)} mm beside the middle`); ok(Math.min(G[0], TW - G[2], G[1] - O[1], O[3] - G[3]) > .5, `${word} «${k.text}» too near the edge`);
  }));
}
console.log(`${n - bad} of ${n} checks good, ${seen.size} different letters, the farthest ${worst.toFixed(3)} mm beside the middle, the nearest edge ${edge.toFixed(1)} mm`); process.exit(bad ? 1 : 0);
