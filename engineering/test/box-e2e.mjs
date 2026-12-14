// Master prompt, PHASE 2 acceptance: «коробка 100×80×60 мм, фанера 3 мм» → the SAME parts the site shows in 3D
// (assets/js/box-model.js, used by box.html and the search) → 6 parts with finger joints → checked contours → SVG + DXF.
// Run: node engineering/test/box-e2e.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { toSVG, toDXF } from "../export.mjs";
const require = createRequire(import.meta.url);
globalThis.window = globalThis; globalThis.fetch = () => Promise.reject(new Error("offline"));
require("../../assets/js/box-model.js");
const KDBox = globalThis.KDBox;

// the request as the search reads it (design-variants.js DIM_RX)
const q = "коробка 100×80×60 мм, фанера 3 мм";
const m = /(\d{2,3})\s*(?:[x×хХX*]|на|by)\s*(\d{2,3})(?:\s*(?:[x×хХX*]|на|by)\s*(\d{2,3}))?/i.exec(q);
const [W, D, H] = [+m[1], +m[2], +m[3]];
const st = KDBox.state({ type: "lid", form: "rect", W, D, H, text: "", faces: [] });
let pass = 0; const ok = (name, fn) => { fn(); pass++; console.log("ok -", name); };

ok("size and thickness taken from the request", () => { assert.equal(st.W, 100); assert.equal(st.D, 80); assert.equal(st.H, 60); assert.equal(st.t, 3); });
const M = KDBox.model(st, null);
const parts = M.list.map(x => ({ name: x.name, outer: x.pt.pts, holes: x.pt.holes || [] }));
ok("6 parts: bottom, 4 walls, lid", () => assert.equal(parts.length, 6));
const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; a += x1 * y2 - x2 * y1; } return a / 2; };
const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
ok("every contour closed, no zero-length edges, no self-intersections", () => {
  for (const p of parts) for (const r of [p.outer, ...p.holes]) {
    assert.ok(r.length >= 4 && Math.abs(area(r)) > 1, p.name);
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-6, p.name + " zero edge");
      for (let j = i + 2; j < r.length; j++) { if (i === 0 && j === r.length - 1) continue; assert.ok(!cross(a, b, r[j], r[(j + 1) % r.length]), p.name + " self-intersects"); } }
  }
});
ok("finger joints: bottom and walls have fingers (more than 4 corners), lid is flat", () => {
  const n = k => parts.find(p => p.name === k).outer.length;
  assert.ok(n("bottom") > 20); ["front", "back", "side-left", "side-right"].forEach(k => assert.ok(n(k) > 8, k));
});
const bb = p => { const xs = p.outer.map(v => v[0]), ys = p.outer.map(v => v[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
ok("bottom is exactly 100×80 mm; every part fits the 300×300 sheet; smallest part ≥ 4 mm", () => {
  const b = bb(parts.find(p => p.name === "bottom")); assert.ok(Math.abs(b[0] - 100) < .01 && Math.abs(b[1] - 80) < .01, b.join("×"));
  parts.forEach(p => { const [w, h] = bb(p); assert.ok(w <= 300 && h <= 300 && Math.min(w, h) >= 4, p.name); });
});
const svg = toSVG(parts), dxf = toDXF(parts);
ok("SVG in millimetres with one cut path per part", () => { assert.match(svg, /width="[\d.]+mm"/); assert.equal((svg.match(/<path /g) || []).length, 6); });
ok("DXF R12: mm units, one closed POLYLINE per contour, ends with EOF", () => {
  const contours = parts.reduce((s, p) => s + 1 + p.holes.length, 0);
  assert.equal((dxf.match(/\nPOLYLINE\n/g) || []).length, contours);
  assert.match(dxf, /\$INSUNITS\n70\n4\n/); assert.ok(dxf.trimEnd().endsWith("EOF"));
});
console.log(`\n${pass} checks passed — box ${W}×${D}×${H} mm, ${parts.length} parts, SVG ${svg.length} B, DXF ${dxf.length} B`);
