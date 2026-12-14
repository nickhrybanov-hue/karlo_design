// node engineering/test/run.mjs — checks of the engineering core (no network, no browser)
import assert from "node:assert/strict";
import { profile, calibrate, slotForSheet, pairFor, realGapPair, realGapSheet } from "../material.mjs";
import { GENERATORS, snapStrain, snapMinLength } from "../joints.mjs";
import { hinge, bendLength } from "../kerf.mjs";
import { validatePart, validateDesign } from "../validate.mjs";
import { couponSheet, kerfFromStrip, kerfFromSquare, fitsFromComb } from "../calib.mjs";
import { toSVG, toDXF } from "../export.mjs";
import { rect, partBox } from "../geom.mjs";
import { readFileSync } from "node:fs";

let n = 0; const ok = (name, fn) => { fn(); n++; console.log("ok", name); };
const P = profile("birch-3");

ok("fit math follows DOC §0 (slot 2.80 for press, real gaps)", () => {
  assert.equal(+slotForSheet(P, "press").toFixed(3), 2.8);
  assert.equal(+realGapSheet(P, 2.8).toFixed(3), -0.05);
  const { part, hole } = pairFor(P, 10, "press");
  assert.equal(+realGapPair(P, part, hole).toFixed(3), -0.05);
  assert.equal(+(part - 10).toFixed(3), 0.175); // = FIT_PRESS_W of STM.mech
});
ok("unmeasured thick sheets have no invented kerf", () => {
  const P6 = profile("birch-6");
  assert.equal(P6.kerf.v, null); assert.equal(P6.ready, false); assert.equal(P6.t_real.status, "nominal");
  assert.throws(() => GENERATORS.finger(P6)); assert.throws(() => hinge(P6));
});
ok("calibration turns caliper readings into a measured profile", () => {
  assert.equal(kerfFromStrip(48.4), 0.16); assert.equal(kerfFromSquare(19.85, 20.15), 0.15);
  const fits = fitsFromComb(P, { press: 2.8, friction: 2.85, slide: 3.05 }, 2.95, 0.16);
  const M = calibrate("birch-3", { t_real: 2.95, kerf: 0.16, fits });
  assert.equal(M.kerf.status, "measured"); assert.equal(M.fits.press.gap, 0.01);
  assert.equal(+slotForSheet(M, "press").toFixed(3), 2.8);
});
ok("every joint generator passes its own mates and the validator", () => {
  for (const [id, g] of Object.entries(GENERATORS)) {
    const d = g(P), v = validateDesign(d, P);
    assert.notEqual(d.status, "rejected", id + " " + JSON.stringify(d.checks));
    assert.ok(["geometry-checked", "construction-checked"].includes(v.status), id + " " + JSON.stringify(v));
  }
});
ok("bad joints are rejected", () => {
  assert.equal(GENERATORS["cross-lap"](P, { h1: 6, h2: 6 }).status, "rejected");      // <4 mm left under slots
  assert.equal(GENERATORS["snap-fit"](P, { h: 4, y: 0.6, L: 15 }).status, "rejected"); // ε 1.6 %
  assert.equal(GENERATORS.dovetail(P, { neck: 3 }).status, "rejected");
  assert.equal(GENERATORS["tab-slot"](P, { len: 20, tabW: 12, n: 2 }).status, "rejected");
});
ok("snap-fit math: DOC example h 4, y 0.6 → L ≥ 27 mm", () => {
  assert.equal(Math.ceil(snapMinLength(P, 4, 0.6)), 27);
  assert.ok(snapStrain(4, 0.6, 27) <= 0.005);
});
ok("finger joint: odd count, complementary fingers, both plates one piece", () => {
  const d = GENERATORS.finger(P, { len: 63 });
  assert.equal(d.params.n % 2, 1); assert.ok(d.mates.length >= 1 && d.mates.every(m => m.ok));
});
ok("every hinge pattern stays one piece", () => {
  for (const kind of ["straight", "zigzag", "wave", "variable"]) {
    const h = hinge(P, { kind, amp: kind === "zigzag" || kind === "wave" ? 0.6 : 0 });
    assert.equal(h.pieces, 1, kind); assert.notEqual(h.status, "rejected", kind + JSON.stringify(h.checks));
  }
});
ok("a hinge whose cuts run right across is rejected", () => {
  const h = hinge(P, { cut: 60, link: 1, margin: -1 });
  assert.ok(h.pieces > 1); assert.equal(h.status, "rejected");
});
ok("a too dense hinge is rejected", () => assert.equal(hinge(P, { s: 1.2 }).status, "rejected"));
ok("bend length = angle × (R + t/2)", () => assert.equal(+bendLength(90, 15, 3).toFixed(3), 25.918));
ok("validator: self-crossing, hole outside, split part, too big, thin wood", () => {
  const codes = p => validatePart(p, P).checks.map(c => c.code);
  assert.ok(codes({ outer: [[0, 0], [20, 20], [20, 0], [0, 20]] }).includes("self"));
  assert.ok(codes({ outer: rect(0, 0, 30, 30), holes: [rect(25, 5, 10, 10)] }).includes("hole-out"));
  assert.ok(codes({ outer: rect(0, 0, 30, 30), cuts: [[[15, 0], [15, 30]]] }).includes("pieces"));
  assert.ok(codes({ outer: rect(0, 0, 295, 40) }).includes("sheet"));
  assert.ok(codes({ outer: rect(0, 0, 40, 30), holes: [rect(5, 5, 30, 10), rect(5, 17, 30, 8)] }).includes("thin"));
  assert.equal(validatePart({ outer: rect(0, 0, 40, 30), holes: [rect(8, 8, 24, 14)] }, P).status, "geometry-checked");
});
ok("coupon sheet: every coupon valid and inside 300×300 with 5 mm margin", () => {
  for (const p of couponSheet(P)) {
    const b = partBox(p); assert.ok(b.x0 >= 5 && b.y0 >= 5 && b.x1 <= 295 && b.y1 <= 295, p.name);
    assert.notEqual(validatePart(p, P).status, "rejected", p.name);
  }
});
ok("export: SVG in mm with red cut lines, DXF R12 with closed polylines", () => {
  const s = toSVG(couponSheet(P), { placed: true });
  assert.match(s, /width="[\d.]+mm"/); assert.match(s, /stroke="#ff0000"/); assert.match(s, /<text/);
  const d = toDXF(GENERATORS.finger(P).parts);
  assert.match(d, /POLYLINE/); assert.match(d, /\nEOF\n$/);
});
ok("knowledge base: every entry has status, sources and a known generator", () => {
  const load = f => JSON.parse(readFileSync(new URL("../kb/" + f, import.meta.url)));
  const gens = new Set([...Object.keys(GENERATORS), "hinge"]);
  for (const f of ["joints.json", "bending.json", "materials.json"]) {
    const kb = load(f); assert.ok(kb.version && kb.entries.length, f);
    for (const e of kb.entries) {
      assert.ok(["hypothesis", "literature", "geometry-checked", "prototype-tested"].includes(e.status), f + " " + e.id);
      assert.ok(Array.isArray(e.sources) && e.sources.length, f + " " + e.id + " has no source");
      for (const s of e.sources) assert.match(s, /^(https:\/\/|docs\/)/, e.id);
      if (e.generator) assert.ok(gens.has(e.generator), e.id + " → " + e.generator);
    }
  }
});
console.log(`\n${n} checks passed`);
