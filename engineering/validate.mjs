// Karlo engineering — ENGINEERING VALIDATOR for drawn parts.
// Status ladder (never skip a step, never claim more than was checked):
//   "rejected"          — a geometry rule failed
//   "geometry-checked"  — every rule below passed (drawing is valid; NOT a promise it assembles or lasts)
//   "construction-checked" — set by the generator when its mate checks also passed
//   "prototype-tested"  — only after a real cut in the studio (recorded in the knowledge base, not by code)
import { area, bbox, partBox, selfHit, polysTouch, pointIn, raster, pieces, thinSpots, r3 } from "./geom.mjs";

export const STATUS = ["rejected", "needs-testing", "geometry-checked", "construction-checked", "prototype-tested"];

export function validatePart(part, P, { sheet = 300, margin = 5, thin = true } = {}) {
  const out = [], add = (level, code, msg, at) => out.push({ level, code, msg, ...(at ? { at } : {}) });
  const loops = [["outer", part.outer], ...(part.holes || []).map((h, i) => [`hole ${i + 1}`, h])];
  for (const [n, p] of loops) {
    if (!p || p.length < 3) { add("error", "open", `${n}: fewer than 3 points — not a closed contour`); continue; }
    if (Math.abs(area(p)) < 1e-6) add("error", "flat", `${n}: zero area`);
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) { add("error", "dup", `${n}: repeated point (double line for the laser)`, a); break; } }
    const s = selfHit(p); if (s) add("error", "self", `${n}: crosses itself`, s.at);
  }
  if (out.some(c => c.level === "error")) return finish(out);
  const holes = part.holes || [];
  holes.forEach((h, i) => {
    if (!h.every(pt => pointIn(pt, part.outer)) || polysTouch(h, part.outer)) add("error", "hole-out", `hole ${i + 1} is not inside the outline`, h[0]);
    const b = bbox(h); if (Math.max(b.w, b.h) < 2 * P.min_hole.v && Math.min(b.w, b.h) + P.kerf.v < P.min_hole.v - 1e-9 && !part.allowSmall) add("warn", "hole-small", `hole ${i + 1} ${r3(Math.min(b.w, b.h))} mm < ${P.min_hole.v} mm`, h[0]);
    for (let j = i + 1; j < holes.length; j++) if (polysTouch(h, holes[j]) || pointIn(holes[j][0], h)) add("error", "hole-hole", `holes ${i + 1} and ${j + 1} overlap`, h[0]);
  });
  for (const [i, c] of (part.cuts || []).entries()) for (const pt of [c[0], c.at(-1)]) {
    const inside = pointIn(pt, part.outer) && !holes.some(h => pointIn(pt, h));
    const onEdge = !inside && part.outer.some((a, k) => segDistLocal(pt, a, part.outer[(k + 1) % part.outer.length]) < 1e-6);
    if (!inside && !onEdge) { add("error", "cut-out", `cut ${i + 1} leaves the part`, pt); break; }
  }
  // sheet: the part must fit the 300×300 sheet inside the margin (rotation 90° allowed)
  const b = partBox(part), room = sheet - 2 * margin;
  if (!((b.w <= room && b.h <= room) || (b.h <= room && b.w <= room))) add("error", "sheet", `part ${r3(b.w)}×${r3(b.h)} mm does not fit a ${sheet} mm sheet with ${margin} mm margins`);
  if (Math.min(b.w, b.h) < P.min_bridge.v) add("error", "tiny", `part narrower than ${P.min_bridge.v} mm`);
  // after the cut: one piece, no places thinner than the 4 mm bridge (flex zones excepted)
  const cell = Math.max(0.05, Math.min(0.25, Math.max(b.w, b.h) / 1200));
  const R = raster(part, { cell, kerf: P.kerf.v });
  const pc = pieces(R).filter(a => a > 0.5);
  if (pc.length !== (part.pieces || 1)) add("error", "pieces", `after cutting the part falls into ${pc.length} pieces`);
  // the 4 mm rule is a DRAWN width (house convention, E = max(t, 4)): check the drawing without the beam
  if (thin) for (const s of thinSpots(raster(part, { cell, kerf: 0 }), P.min_bridge.v - 2 * cell, { skip: part.flex || [] })) add("warn", "thin", `wood thinner than ${P.min_bridge.v} mm (${s.area} mm²)`, [s.x, s.y]);
  if ((part.flex || []).length) add("info", "flex", "has a flex zone: thin wood on purpose — birch without voids, grain as in DOC §1.10");
  return finish(out);
}
const segDistLocal = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const finish = checks => ({ checks, status: checks.some(c => c.level === "error") ? "rejected" : checks.some(c => c.level === "warn") ? "needs-testing" : "geometry-checked" });

// a whole design: every part + the generator's own checks (mates)
export function validateDesign(design, P, opt) {
  const parts = design.parts.map(p => ({ name: p.name, ...validatePart(p, P, opt) }));
  const own = design.checks || [];
  const bad = parts.some(p => p.status === "rejected") || own.some(c => c.level === "error");
  const warn = parts.some(p => p.status === "needs-testing") || own.some(c => c.level === "warn");
  const status = bad ? "rejected" : warn ? "needs-testing" : design.mates?.length ? "construction-checked" : "geometry-checked";
  return { status, parts, checks: own };
}
