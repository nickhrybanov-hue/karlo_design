// Karlo engineering — joint generators with mate checks (glue-free, laser-cut sheet).
// Every generator returns { id, params, parts, mates, checks, status }.
//   parts  : drawn geometry (what goes to the laser), see geom.mjs
//   mates  : pairs of drawn features that meet in the assembly, with the REAL gap after the cut
//   checks : [{level: "error"|"warn"|"info", msg}] — rules from docs/plywood-construction.md
//   status : "geometry-checked" when no error; never "prototype-tested" (that needs a real cut — kb status)
import { rect, r3 } from "./geom.mjs";
import { pairFor, realGapPair, slotForSheet, realGapSheet, fitName } from "./material.mjs";

const res = (id, params, parts, mates, checks) => ({ id, params, parts, mates, checks, status: checks.some(c => c.level === "error") ? "rejected" : "geometry-checked" });
const chk = (list, ok, level, msg) => { if (!ok) list.push({ level, msg }); };
const mateFit = (P, kind, a, b, gap, want) => ({ kind, a, b, realGap: r3(gap), fit: fitName(P, gap), want, ok: fitName(P, gap) === want });

// polygon of a plate whose RIGHT edge (x = W) carries fingers on `on` intervals [y0, y1] reaching to x = W + L
function fingerPlate(W, H, on, L) {
  const p = [[0, 0], [W, 0]];
  for (const [a, b] of on) { p.push([W, a], [W + L, a], [W + L, b], [W, b]); }
  p.push([W, H], [0, H]);
  return p.filter((v, i, s) => i === 0 || v[0] !== s[i - 1][0] || v[1] !== s[i - 1][1]);
}
const mirrorX = (poly, W) => poly.map(([x, y]) => [W - x, y]).reverse();

// 1. Finger (box) joint — two plates meet at a corner. Fit across the finger width: slide (DOC §1.1).
export function finger(P, { len = 60, n, wA = 40, wB = 40, fit = "slide" } = {}) {
  const t = P.t_real.v, checks = [];
  n ??= Math.max(3, Math.round(len / (2.5 * t)) | 1);
  if (n % 2 === 0) n++;
  const p = len / n, { a } = pairFor(P, p, fit);
  const iv = i => [Math.max(0, i * p - a / 2), Math.min(len, (i + 1) * p + a / 2)];
  const onA = [], onB = [];
  for (let i = 0; i < n; i++) (i % 2 === 0 ? onA : onB).push(iv(i));
  const A = { name: "A", outer: fingerPlate(wA, len, onA, t) };
  const B = { name: "B", outer: mirrorX(fingerPlate(wB, len, onB, t), wB + t) };
  const mates = [];
  // B finger i (odd) sits in A notch i: A notch = gap between A fingers i−1 and i+1
  for (let i = 1; i < n; i += 2) {
    const notch = onA[(i + 1) / 2][0] - onA[(i - 1) / 2][1], fing = onB[(i - 1) / 2][1] - onB[(i - 1) / 2][0];
    mates.push(mateFit(P, "finger-width", `B finger ${i}`, `A notch ${i}`, realGapPair(P, fing, notch), fit));
  }
  chk(checks, mates.every(m => m.ok), "error", "finger widths do not give the wanted fit");
  chk(checks, p >= 2 * t - 1e-9 && p <= 3 * t + 1e-9, "warn", `finger pitch ${r3(p)} mm is outside 2–3·T (${2 * t}–${3 * t})`);
  chk(checks, Math.min(onA[0][1] - onA[0][0], onA.at(-1)[1] - onA.at(-1)[0]) >= P.min_bridge.v, "error", "end fingers are narrower than the 4 mm bridge");
  checks.push({ level: "info", msg: `${n} fingers, pitch ${r3(p)} mm, length = T_real ${t} mm (flush)` });
  return res("finger", { len, n, fit, pitch: r3(p), shift: r3(a) }, [A, B], mates, checks);
}

// 2. Tab in a closed slot (DOC §1.2): shelf A with n tabs, wall B with n slots ≥ 4 mm from every edge.
export function tabSlot(P, { len = 80, tabW = 12, n = 2, depth = 40, wall = 60, fit = "press", lenFit = "slide" } = {}) {
  const t = P.t_real.v, checks = [], { part: tabD, hole: slotL } = pairFor(P, tabW, lenFit);
  const slotW = slotForSheet(P, fit), E = Math.max(t, P.min_bridge.v);
  const xs = Array.from({ length: n }, (_, i) => (len / n) * (i + 0.5));
  const A = { name: "A shelf", outer: (() => { const p = [[0, 0]]; for (const x of xs) p.push([x - tabD / 2, 0], [x - tabD / 2, -t], [x + tabD / 2, -t], [x + tabD / 2, 0]); p.push([len, 0], [len, depth], [0, depth]); return p; })() };
  const sy = wall / 2;
  const B = { name: "B wall", outer: rect(0, 0, len, wall), holes: xs.map(x => rect(x - slotL / 2, sy - slotW / 2, slotL, slotW)) };
  const mates = [
    mateFit(P, "tab-length", "A tab", "B slot length", realGapPair(P, tabD, slotL), lenFit),
    mateFit(P, "sheet-in-slot", "A sheet", "B slot width", realGapSheet(P, slotW), fit),
  ];
  chk(checks, mates.every(m => m.ok), "error", "tab/slot sizes do not give the wanted fits");
  chk(checks, tabW >= 8 && tabW <= 15, "warn", `tab ${tabW} mm: DOC recommends 8–15 mm`);
  chk(checks, xs[0] - slotL / 2 >= E - 1e-9 && sy - slotW / 2 >= E, "error", "slot is closer than 4 mm to the wall edge");
  chk(checks, n === 1 || xs[1] - xs[0] - slotL >= P.min_bridge.v, "error", "wood between slots < 4 mm");
  chk(checks, n >= 2 || len < 40, "warn", "one long tab skews: two tabs per edge are better");
  return res("tab-slot", { len, tabW, n, fit, lenFit, slotW: r3(slotW), slotL: r3(slotL), tabD: r3(tabD) }, [A, B], mates, checks);
}

// 3. Cross-lap (DOC §1.9): two plates with opposite slots of half height.
export function crossLap(P, { w1 = 60, h1 = 40, w2 = 60, h2 = 40, fit = "press", lead = 0.5 } = {}) {
  const t = P.t_real.v, checks = [], s = slotForSheet(P, fit), H = Math.min(h1, h2);
  const d1 = H / 2, d2 = H - d1;
  const slot = (w, h, d, fromTop) => {
    const x0 = w / 2 - s / 2, x1 = w / 2 + s / 2;
    return fromTop
      ? [[0, 0], [x0 - lead, 0], [x0, lead], [x0, d], [x1, d], [x1, lead], [x1 + lead, 0], [w, 0], [w, h], [0, h]]
      : [[0, 0], [w, 0], [w, h], [x1 + lead, h], [x1, h - lead], [x1, h - d], [x0, h - d], [x0, h - lead], [x0 - lead, h], [0, h]];
  };
  const A = { name: "A", outer: slot(w1, h1, d1, true) }, B = { name: "B", outer: slot(w2, h2, d2, false) };
  const mates = [mateFit(P, "sheet-in-slot", "B sheet", "A slot", realGapSheet(P, s), fit), mateFit(P, "sheet-in-slot", "A sheet", "B slot", realGapSheet(P, s), fit)];
  chk(checks, mates.every(m => m.ok), "error", "slot width does not give the wanted fit");
  chk(checks, h1 - d1 >= P.min_bridge.v && h2 - d2 >= P.min_bridge.v, "error", "wood left under a slot < 4 mm");
  chk(checks, w1 / 2 - s / 2 - lead >= P.min_bridge.v && w2 / 2 - s / 2 - lead >= P.min_bridge.v, "error", "slot closer than 4 mm to the side");
  chk(checks, Math.abs(d1 + d2 - H) < 1e-9, "error", "slot depths do not add up to the overlap height");
  return res("cross-lap", { slot: r3(s), d1: r3(d1), d2: r3(d2), lead }, [A, B], mates, checks);
}

// 4. Through tenon locked by a wedge (DOC §1.6). The tenon passes a wall of sheet thickness and sticks out;
// the wedge goes through a window ACROSS the tenon (wedge thickness along the tenon width), its taper runs along
// the tenon so pushing it in pulls the parts together. The window starts 0.2 mm inside the wall face.
export function wedgeTenon(P, { tabW = 14, taper = 9, wedgeL = 26, wedgeMin = 6, fit = "press", stick = null } = {}) {
  const t = P.t_real.v, checks = [], B = P.min_bridge.v, pull = 0.2;
  const winX = slotForSheet(P, fit);                       // across the tenon: wedge thickness
  const wide = wedgeMin + wedgeL / taper;                  // wedge wide end
  const winY = wedgeMin + (wide - wedgeMin) / 2;           // wedge width where it crosses (its middle)
  const need = winY - pull + B;                            // stick-out so that ≥ 4 mm stays beyond the window
  stick ??= Math.ceil(need * 2) / 2;
  const L = t + stick, y0 = -t + pull - winY;
  const tenon = { name: "tenon part", outer: [[0, -L], [tabW, -L], [tabW, 0], [tabW + 10, 0], [tabW + 10, 20], [-10, 20], [-10, 0], [0, 0]], holes: [rect(tabW / 2 - winX / 2, y0, winX, winY)] };
  const wedge = { name: "wedge", outer: [[0, 0], [wedgeL, (wide - wedgeMin) / 2], [wedgeL, (wide + wedgeMin) / 2], [0, wide]] };
  const mates = [mateFit(P, "sheet-in-slot", "wedge sheet", "tenon window", realGapSheet(P, winX), fit)];
  chk(checks, mates[0].ok, "error", "window does not hold the wedge with the wanted fit");
  chk(checks, L + y0 >= B - 1e-9, "error", "wood between the window and the tenon tip < 4 mm");
  chk(checks, (tabW - winX) / 2 >= B - 1e-9, "error", "tenon cheeks beside the window < 4 mm");
  chk(checks, taper >= 8 && taper <= 10, "warn", "wedge taper outside 1:8–1:10");
  chk(checks, wedgeMin >= B, "error", "wedge narrow end < 4 mm");
  chk(checks, wedgeMin >= 6, "warn", "wedge narrow end < 6 mm (DOC recommends ≥ 6)");
  checks.push({ level: "info", msg: `tenon sticks out ${stick} mm (T + 4…6 in DOC is too short for a ${wedgeMin} mm wedge with 4 mm of wood beyond it)` });
  return res("wedge-tenon", { tabW, stick, taper, wedgeL, winX: r3(winX), winY: r3(winY), pull }, [tenon, wedge], mates, checks);
}

// 5. Cantilever snap-fit in the sheet plane (DOC §1.4): ε = 1.5·h·y/L² ≤ snap_strain.
export const snapStrain = (h, y, L) => 1.5 * h * y / (L * L);
export const snapMinLength = (P, h, y) => Math.sqrt(1.5 * h * y / P.snap_strain.v);
export function snapFit(P, { h = 4, y = 0.6, L = null, gap = 1.5 } = {}) {
  const checks = []; L ??= Math.ceil(snapMinLength(P, h, y));
  const e = snapStrain(h, y, L), W = L + 12;
  // body with a U-shaped cut that frees a beam of width h and length L (the hook tooth of height y
  // is added by the product that uses the clip: its shape depends on what it catches)
  const by = 6 + gap, hx = 6 + L, H2 = by + h + gap + 6;
  const outer = [[0, 0], [W + y + 4, 0], [W + y + 4, H2], [0, H2]];
  const beamCut = [[6, by - gap], [hx + gap, by - gap], [hx + gap, by + h + gap], [6, by + h + gap], [6, by + h], [hx, by + h], [hx, by], [6, by]];
  const part = { name: "snap body", outer, holes: [beamCut], flex: [{ x0: 5, y0: by - gap - 0.5, x1: hx + gap + 0.5, y1: by + h + gap + 0.5 }] };
  chk(checks, e <= P.snap_strain.v + 1e-12, "error", `strain ${(e * 100).toFixed(2)} % > ${(P.snap_strain.v * 100).toFixed(2)} %: the beam will break — make it longer`);
  chk(checks, h >= P.min_bridge.v, "warn", "beam narrower than 4 mm — a flex zone, birch only");
  checks.push({ level: "info", msg: `ε = ${(e * 100).toFixed(2)} %, minimum length ${r3(snapMinLength(P, h, y))} mm` });
  return res("snap-fit", { h, y, L, strain: r3(e) }, [part], [], checks);
}

// 6. Planar dovetail / puzzle joint (DOC §1.11): angle 8–14°, neck ≥ 4 mm, real gap ≈ 0 (friction).
export function dovetail(P, { neck = 8, angle = 12, depth = 8, w = 40, h = 30, fit = "friction" } = {}) {
  const checks = [], tan = Math.tan(angle * Math.PI / 180), head = neck + 2 * depth * tan;
  const { a } = pairFor(P, neck, fit);           // pin grows a/2 per side, socket shrinks a/2
  const pin = (g) => { const n = neck + g, hd = head + g; const c = h / 2; return [[w, c - n / 2], [w + depth, c - hd / 2], [w + depth, c + hd / 2], [w, c + n / 2]]; };
  const pp = pin(a), sp = pin(-a);
  const A = { name: "A pin", outer: [[0, 0], [w, 0], ...pp, [w, h], [0, h]] };
  const B = { name: "B socket", outer: [[w, 0], [2 * w, 0], [2 * w, h], [w, h], ...sp.slice().reverse()].map(([x, y]) => [x, y]) };
  const mates = [mateFit(P, "contour", "A pin", "B socket", realGapPair(P, neck + a, neck - a), fit)];
  chk(checks, mates[0].ok, "error", "pin and socket do not give the wanted fit");
  chk(checks, angle >= 8 && angle <= 14, "warn", "dovetail angle outside 8–14°");
  chk(checks, neck >= P.min_bridge.v, "error", "neck < 4 mm");
  chk(checks, (h - head) / 2 >= P.min_bridge.v, "error", "wood beside the socket < 4 mm");
  checks.push({ level: "info", msg: "add a cover strip or cross batten: a planar dovetail bends (DOC §1.11)" });
  return res("dovetail", { neck, angle, depth, head: r3(head), shift: r3(a) }, [A, B], mates, checks);
}

// 7. Owner's accordion spring tab (DOC §1.13): slits alternate from the tip and from the root,
// beams work fixed–guided, ε = 3·b·y/L², y = δ/(beams).
export function springTab(P, { slotLen = 12, interf = 0.4, slits = null, slitL = 8, beam = null, end = 1.2 } = {}) {
  const t = P.t_real.v, k = P.kerf.v, checks = [];
  const W = slotLen + interf + 2 * k;          // drawn: slot + δ + 2k (both edges cut)
  slits ??= Math.max(3, Math.round(W / (1.35 + k)) - 1); // beams ≈ 1.35 mm (DOC 1.2–1.5)
  const n = slits + 1, pitch = W / n; beam ??= pitch - k;
  const Lb = slitL - end, y = interf / n, e = 3 * beam * y / (Lb * Lb), body = 20;
  const outer = [[-8, 0], [0, 0], [0, -t], [W, -t], [W, 0], [W + 8, 0], [W + 8, body], [-8, body]];
  const cuts = [];
  for (let i = 1; i <= slits; i++) {
    const x = i * pitch;
    cuts.push(i % 2 ? [[x, -t], [x, -t + slitL]] : [[x, -t + end], [x, -t + end + slitL]]);
  }
  const part = { name: "layer with spring tab", outer, cuts, flex: [{ x0: -0.5, y0: -t - 0.5, x1: W + 0.5, y1: -t + end + slitL + 0.5 }] };
  chk(checks, e <= P.snap_strain.v + 1e-12, "error", `beam strain ${(e * 100).toFixed(2)} % > ${(P.snap_strain.v * 100).toFixed(2)} %`);
  chk(checks, slitL >= 6, "error", "slit shorter than 6 mm: beams too stiff");
  chk(checks, beam >= 1.2 - 1e-9 && beam <= 1.5 + 0.2, "warn", `beam ${r3(beam)} mm outside 1.2–1.5 mm`);
  chk(checks, end >= 1.2 - 1e-9, "error", "bridge at the slit end < 1.2 mm");
  checks.push({ level: "info", msg: `drawn tab ${r3(W)} mm for a ${slotLen} mm slot, beam ${r3(beam)} mm, ε = ${(e * 100).toFixed(2)} %` });
  return res("spring-tab", { W: r3(W), beam: r3(beam), strain: r3(e), y: r3(y) }, [part], [], checks);
}

// no drawing from an unmeasured sheet: a profile without a kerf is refused (never invent numbers)
const guard = fn => (P, o) => { if (!P.ready) throw new Error(`profile ${P.id}: kerf not measured — cut the calibration coupons first`); return fn(P, o); };
export const GENERATORS = Object.fromEntries(Object.entries({ finger, "tab-slot": tabSlot, "cross-lap": crossLap, "wedge-tenon": wedgeTenon, "snap-fit": snapFit, dovetail, "spring-tab": springTab }).map(([k, f]) => [k, guard(f)]));
