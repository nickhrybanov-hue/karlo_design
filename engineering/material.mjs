// Karlo engineering — material & machine profiles and fit math.
// Nothing here is a universal truth: every number has a `source` and a `status`.
//   status "assumed"  = a start value from the literature (docs/plywood-construction.md), NOT measured in our studio;
//   status "measured" = written after a calibration coupon (calib.mjs) was cut and measured with a caliper.
// The studio replaces assumed numbers by measured ones with `calibrate(profile, measurements)`.

const DOC = "docs/plywood-construction.md";

// One profile = one sheet batch on one machine. Thickness is nominal until measured.
export const PROFILES = {
  "birch-3": { material: "birch plywood", t_nom: 3, layers: 3, machine: "xTool S1 20 W" },
  "birch-4": { material: "birch plywood", t_nom: 4, layers: 3, machine: "xTool S1 20 W" },
  "birch-5": { material: "birch plywood", t_nom: 5, layers: 5, machine: "xTool S1 20 W" },
  "birch-6": { material: "birch plywood", t_nom: 6, layers: 5, machine: "xTool S1 20 W" },
};

// start values (assumed) — only the 3 mm values come from sources; thicker sheets are not studied yet → null
const START = {
  3: {
    t_real: { v: 3.0, status: "assumed", note: "real 3 mm sheets are 2.7–3.2 mm: measure 4 corners", source: DOC + " §3.2" },
    kerf: { v: 0.15, status: "assumed", note: "diode kerf on 3 mm ply 0.1–0.25 mm", source: DOC + " §3.1" },
    min_bridge: { v: 4.0, status: "rule", note: "owner's rule: wood between cuts and to the edge ≥ 4 mm", source: DOC + " §3.4" },
    min_hole: { v: 3.0, status: "rule", source: DOC + " §3.4" },
    snap_strain: { v: 0.005, status: "assumed", note: "conservative estimate, verify on samples", source: DOC + " §1.4" },
    hinge_min_radius: { v: 15, status: "assumed", note: "≈15–25 mm for 3 mm, depends on pattern", source: DOC + " §1.10" },
    speed_power: { v: "7–8 mm/s, 75–85 %, 1 pass, air assist", status: "assumed", source: DOC + " §3.1" },
  },
};

// Real gaps of each fit (mm, negative = interference) — DOC §3.2, start values.
export const FITS = {
  press: { gap: -0.05, range: [-0.10, -0.05], use: "tabs, locks" },
  friction: { gap: -0.015, range: [-0.03, 0], use: "take-apart, layers in a base" },
  slide: { gap: 0.20, range: [0.15, 0.25], use: "sliders, drawers" },
  turn: { gap: 0.40, range: [0.30, 0.50], use: "rotation, diametral" },
};

export function profile(id = "birch-3", measured = {}) {
  const p = PROFILES[id]; if (!p) throw new Error("unknown profile " + id);
  const s = START[p.t_nom] || {};
  const val = k => measured[k] != null ? { v: measured[k], status: "measured" } : s[k] || { v: null, status: "unknown", note: "not studied yet — cut the calibration coupon" };
  const P = { id, ...p };
  for (const k of ["t_real", "kerf", "min_bridge", "min_hole", "snap_strain", "hinge_min_radius", "speed_power"]) P[k] = val(k);
  if (P.t_real.v == null) P.t_real = { v: p.t_nom, status: "nominal", note: "nominal thickness, not measured" };
  P.fits = { ...FITS, ...(measured.fits || {}) };
  P.ready = P.kerf.v != null; // can geometry be drawn at all?
  return P;
}

// apply caliper readings from the coupons (see calib.mjs `read*` helpers)
export const calibrate = (id, m) => profile(id, m);

const T = P => P.t_real.v, K = P => P.kerf.v;
// DOC §0: a drawn line removes k/2 on each side.
export const realPart = (P, drawn) => drawn - K(P);   // outer contour (both edges cut)
export const realHole = (P, drawn) => drawn + K(P);   // hole / slot (both edges cut)
// slot that takes the sheet thickness (one side of the pair is the uncut sheet face)
export const slotForSheet = (P, fit = "press") => T(P) + P.fits[fit].gap - K(P);
// opening for a part that is itself cut (tab length in a slot, strip width in a hub): split the fit so
// the tab is drawn +a and the opening −a around the nominal width w → real gap = −2a + 2k
export const pairFor = (P, w, fit = "press") => { const a = K(P) - P.fits[fit].gap / 2; return { part: w + a, hole: w - a, a }; };
export const realGapPair = (P, drawnPart, drawnHole) => realHole(P, drawnHole) - realPart(P, drawnPart);
export const realGapSheet = (P, drawnSlot) => realHole(P, drawnSlot) - T(P);
export const fitName = (P, gap) => Object.entries(P.fits).find(([, f]) => gap >= f.range[0] - 1e-9 && gap <= f.range[1] + 1e-9)?.[0] || (gap < P.fits.press.range[0] ? "too-tight" : "loose");
