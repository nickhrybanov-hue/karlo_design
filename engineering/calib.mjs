// Karlo engineering — calibration coupons (DOC §3.3) and how to turn caliper readings into a measured profile.
// Cut once per new plywood batch / new lens / season. Everything fits one 300×300 sheet.
import { rect, circle, movePart, partBox, r3 } from "./geom.mjs";
import { hinge } from "./kerf.mjs";

const fmt = v => v.toFixed(2);

// 1. Kerf strip: 50 mm cut into 10 pieces → push together, measure M → kerf = (50 − M) / 10
export function kerfStrip({ W = 50, H = 20, n = 10 } = {}) {
  // one outline + n−1 straight cuts right across: no line is cut twice; falls into n pieces on purpose
  const w = W / n, cuts = [];
  for (let i = 1; i < n; i++) cuts.push([[i * w, 0], [i * w, H]]);
  return [{ name: "kerf strip", outer: rect(0, 0, W, H), cuts, pieces: n, engrave: [{ text: "K", x: w / 2, y: H - 3, h: 3 }] }];
}
export const kerfFromStrip = (M, W = 50, n = 10) => r3((W - M) / n);

// 2. Square in a frame: the drop-out square is drawn 20, the hole 20 → kerf = (hole − square) / 2
export function kerfSquare({ S = 20, F = 34 } = {}) {
  const o = (F - S) / 2;
  return [{ name: "kerf frame", outer: rect(0, 0, F, F), holes: [rect(o, o, S, S)], engrave: [{ text: "20", x: F / 2, y: o - 2, h: 3 }] }];
}
export const kerfFromSquare = (square, hole) => r3((hole - square) / 2);

// 3. Fit comb: 10 slots 12 mm deep, drawn widths from T+0.05 down by 0.05; the number is engraved under each slot.
export function fitComb(P, { n = 10, step = 0.05, depth = 12, L = 100, H = 25 } = {}) {
  const t = P.t_real.v, pitch = 9.4, m = (L - (n - 1) * pitch) / 2, outer = [[0, 0]], engrave = [];
  for (let i = 0; i < n; i++) {
    const w = t + 0.05 - i * step, c = m + pitch * i;
    outer.push([c - w / 2, 0], [c - w / 2, depth], [c + w / 2, depth], [c + w / 2, 0]);
    engrave.push({ text: fmt(w), x: c, y: depth + 5.5, h: 2.6 });
  }
  outer.push([L, 0], [L, H], [0, H]);
  engrave.push({ text: `T ${fmt(t)}  k ${fmt(P.kerf.v)}`, x: L / 2, y: H - 2.5, h: 2.6 });
  return [{ name: "fit comb", outer, engrave }, { name: "probe", outer: rect(0, 0, 40, 12), engrave: [{ text: "probe", x: 20, y: 8, h: 3 }] }];
}
// choose the slot widths (drawn numbers) that felt press / friction / slide → measured real gaps
export function fitsFromComb(P, picked, t_real = P.t_real.v, kerf = P.kerf.v) {
  const out = {};
  for (const [name, drawn] of Object.entries(picked)) { const gap = r3(drawn + kerf - t_real); out[name] = { gap, range: [r3(gap - 0.025), r3(gap + 0.025)], drawn, measured: true }; }
  return out;
}

// 4. Turn: 4 holes Ø10.0–10.3 and a Ø10 hub disc → which hole turns freely
export function turnPlate({ ds = [10, 10.1, 10.2, 10.3] } = {}) {
  const step = 16, W = step * ds.length + 4;
  return [
    { name: "turn plate", outer: rect(0, 0, W, 24), holes: ds.map((d, i) => circle(10 + i * step, 9, d / 2, 64)), engrave: ds.map((d, i) => ({ text: d.toFixed(1), x: 10 + i * step, y: 21.5, h: 2.6 })) },
    { name: "hub Ø10", outer: circle(7, 7, 5, 64) },
  ];
}

// 5. Living-hinge strips with three pitches
export function hingeStrips(P, { pitches = [1.5, 2, 2.5] } = {}) {
  return pitches.map(s => { const h = hinge(P, { s, zone: 40, H: 25, pad: 12, cut: 15, link: 4 }).parts[0]; h.engrave = [{ text: `s${s}`, x: 6, y: 14, h: 3 }]; return h; });
}

// all coupons laid on one sheet (positions chosen by hand, then checked by the tests)
export function couponSheet(P) {
  const place = (parts, x, y, gap = 3) => { let cx = x; return parts.map(p => { const b = partBox(p); const q = movePart(p, cx - b.x0, y - b.y0); cx += b.w + gap; return q; }); };
  return [
    ...place(fitComb(P), 8, 8),
    ...place(kerfStrip(), 8, 40),
    ...place(kerfSquare(), 66, 40),
    ...place(turnPlate(), 104, 40),
    ...place(hingeStrips(P), 8, 82),
  ];
}
