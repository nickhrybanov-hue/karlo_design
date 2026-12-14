// Karlo engineering — kerf bending (living hinge) generators + continuity checks.
// The flexible zone must stay ONE piece of wood: cuts never run fully across (DOC §1.10, Trotec bending technique).
// Cut lines run along the bend axis (y), the strip bends about y; pitch s is the step along x.
import { rect, r3, raster, pieces, thinSpots } from "./geom.mjs";

// arc length of the neutral layer (mid-thickness) for a bend of `deg` degrees with inner radius R
export const bendLength = (deg, R, t) => (deg * Math.PI / 180) * (R + t / 2);

export const PATTERNS = {
  straight: { name: "straight interrupted (offset rows)" },
  zigzag: { name: "zigzag interrupted" },
  wave: { name: "wave interrupted" },
  variable: { name: "straight, density varies along the strip (pitch s → s2)" },
};

// line path from y=a to y=b at x, as a polyline (straight / zigzag / wave)
function path(kind, x, a, b, amp, per) {
  if (kind === "straight" || kind === "variable" || !amp) return [[x, a], [x, b]];
  const pts = [], n = Math.max(2, Math.ceil((b - a) / (per / 8)));
  for (let i = 0; i <= n; i++) {
    const y = a + (b - a) * i / n, ph = (y - a) / per;
    const off = kind === "wave" ? amp * Math.sin(2 * Math.PI * ph) : amp * (2 * Math.abs(2 * (ph - Math.floor(ph + 0.5))) - 1);
    pts.push([x + off, y]);
  }
  return pts;
}

// Hinge strip: flat pads at both ends + flexible zone of length `zone`, height H (the bend axis length).
// cut = length of one cut, link = wood between two cuts on one line, s = pitch.
export function hinge(P, { kind = "straight", zone = 40, H = 40, pad = 15, s = 2, s2 = null, cut = 18, link = 4, amp = 0, per = 6, margin = 0 } = {}) {
  if (!P.ready) throw new Error(`profile ${P.id}: kerf not measured — cut the calibration coupons first`);
  const t = P.t_real.v, k = P.kerf.v;
  // margin 0: every other line runs out to the strip edge — a solid band along the edges would stop the bend
  const x0 = pad, xs = [];
  if (kind === "variable") { s2 ??= s * 2; let x = x0 + s2 / 2; while (x < x0 + zone - 1e-9) { xs.push(x); const f = (x - x0) / zone; x += s2 + (s - s2) * (1 - Math.abs(2 * f - 1)); } }
  else for (let x = x0 + s / 2; x < x0 + zone - 1e-9; x += s) xs.push(x);
  const cuts = [], period = cut + link;
  xs.forEach((x, i) => {
    const phase = i % 2 ? period / 2 : 0;
    for (let y = -period + phase; y < H; y += period) {
      const a = Math.max(y, margin), b = Math.min(y + cut, H - margin);
      if (b - a >= Math.min(cut, link)) cuts.push(path(kind, x, a, b, amp, per));
    }
  });
  const part = { name: `hinge ${kind} s${s}`, outer: rect(0, 0, 2 * pad + zone, H), cuts, flex: [{ x0, y0: 0, x1: x0 + zone, y1: H }] };
  const pitchMin = kind === "variable" ? Math.min(s, s2) : s;
  // wood between neighbouring lines, measured square to the lines (a slanted line leaves less wood)
  const slope = !amp || kind === "straight" || kind === "variable" ? 0 : kind === "wave" ? 2 * Math.PI * amp / per : 4 * amp / per;
  const lig = pitchMin * Math.cos(Math.atan(slope)) - k;
  const checks = [];
  const R = raster(part, { cell: 0.05, kerf: k });
  const pc = pieces(R);
  if (pc.length !== 1) checks.push({ level: "error", msg: `the strip falls into ${pc.length} pieces — a cut runs across` });
  const lines = new Map(); cuts.forEach(c => lines.set(c[0][0].toFixed(3), (lines.get(c[0][0].toFixed(3)) || 0) + 1));
  if (lig < 1.2) checks.push({ level: "error", msg: `wood between cut lines ${r3(lig)} mm < 1.2 mm — will break` });
  else if (lig < 1.5) checks.push({ level: "warn", msg: `wood between cut lines ${r3(lig)} mm < 1.5 mm — only top-quality birch` });
  if (link - k < 3 - 1e-9) checks.push({ level: "warn", msg: `link ${r3(link - k)} mm < 3 mm (DOC start 3–5 mm)` });
  if (cut < 15 || cut > 25) checks.push({ level: "warn", msg: `cut length ${cut} mm outside the DOC start 15–25 mm` });
  if (s < 1.5 || s > 2.5) checks.push({ level: "warn", msg: `pitch ${s} mm outside the DOC start 1.5–2.5 mm` });
  // pads must stay solid: wood thinner than 4 mm outside the flex zone
  const thin = thinSpots(raster({ ...part, cuts: [] }, { cell: 0.2, kerf: k }), P.min_bridge.v, { skip: part.flex });
  if (thin.length) checks.push({ level: "error", msg: `pads thinner than ${P.min_bridge.v} mm` });
  checks.push({ level: "info", msg: `${xs.length} lines, ${cuts.length} cuts; 90° needs a zone ≈ ${r3(bendLength(90, P.hinge_min_radius.v, t))} mm at R ${P.hinge_min_radius.v} mm (R is an assumed start value: test the coupon)` });
  return { id: "hinge-" + kind, params: { kind, zone, H, s, s2, cut, link, amp, per, lines: xs.length }, parts: [part], checks, pieces: pc.length, status: checks.some(c => c.level === "error") ? "rejected" : "geometry-checked" };
}
