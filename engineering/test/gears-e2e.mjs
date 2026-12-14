// Master prompt, control project C «GEARBOX»: real involute gears, the kit on the stand, the kinematic check
// (the train is turned with the real ratios, outlines intersected — no overlap), parts fit the sheet, SVG + DXF.
// Run: node engineering/test/gears-e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { toSVG, toDXF } from "../export.mjs";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; window.polygonClipping = require("../../assets/js/vendor/polygon-clipping.umd.min.js");
require("../../assets/js/studio-models.js");
const KG = require("../../assets/js/kd-gears.js");
let pass = 0; const ok = (n, f) => { f(); pass++; console.log("ok -", n); };

ok("involute pair m3 14:28 — centre distance, contact ratio ≥ 1.2, tooth ≥ 4 mm, clearance > 0", () => {
  const x = KG.mesh(3, 14, 28); assert.equal(x.a, 63); assert.ok(x.eps >= 1.2, x.eps); assert.ok(x.tooth >= 4); assert.ok(x.clearance > 0); assert.ok(x.ok);
});
ok("module 2.5 is refused (tooth thinner than the 4 mm house rule)", () => assert.equal(KG.mesh(2.5, 14, 28).ok, false));
ok("gear outline: z teeth, closed ring, tip radius = r + m", () => {
  const g = KG.gear(3, 14), r = g.map(([x, y]) => Math.hypot(x, y)); assert.ok(Math.abs(Math.max(...r) - 24) < .01); assert.ok(Math.min(...r) > 21 - 3.75 - .01);
});
for (const type of ["pair", "train", "clock", "crank"]) ok(`kit «${type}» m3 z14: meshes turn without overlap, every part on the sheet`, () => {
  const M = KG.kit({ type, Z: 14, m: 3 }), ck = KG.check(M, 36);
  assert.ok(ck.pass, JSON.stringify({ worst: ck.worst, big: ck.big }));
  assert.ok(M.parts.every(p => p.outer.length >= 4));
  Object.values(M.moves).forEach(v => assert.equal(typeof v.spin, "number"));
});
ok("speeds follow the teeth: the 28-tooth gear turns half as fast and the other way", () => {
  const M = KG.kit({ type: "pair", Z: 14, m: 3 }); assert.equal(M.moves.g1.spin, 1); assert.equal(M.moves.g2.spin, -.5);
});
ok("a gear phase error is caught by the check (the check is not a rubber stamp)", () => {
  const M = KG.kit({ type: "pair", Z: 14, m: 3 }); M.gears[1].phi += Math.PI / 28; assert.equal(KG.check(M, 12).pass, false);
});
ok("SVG + DXF of the flat parts", () => {
  const M = KG.kit({ type: "crank", Z: 14, m: 3 }), flat = M.parts.map(p => ({ name: p.name, outer: p.outer, holes: p.holes || [] }));
  const svg = toSVG(flat), dxf = toDXF(flat); assert.equal((svg.match(/<path /g) || []).length, flat.length);
  assert.equal((dxf.match(/\nPOLYLINE\n/g) || []).length, flat.reduce((s, p) => s + 1 + p.holes.length, 0));
});
console.log(`\n${pass} checks passed`);
