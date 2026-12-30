/* Karlo_design — the eye of the photo agent (kd-publisher.js). NO neural network and no outside service (owner, Dec 30 2026):
   plain geometry of light. KDEye(px) -> {v: 320 numbers 0..255 as base64, h: finger print}. The comparing is done by the core (core/publisher.mjs).
   px = RGBA of a picture squeezed to 96x96. v: directions of edges in 6x6 cells (what outline is where) + light and warmth in 4x4 cells
   (where it glows) + share of dark. tools/catalog/eyes.cjs looks at our whole catalogue with it. */
(root => {
"use strict";
const N = 96, C = 6, O = 8, G = 4;
function eye(px){
  const L = new Float32Array(N * N), R = new Float32Array(N * N);
  for(let i = 0; i < N * N; i++){ const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; L[i] = Math.sqrt((.3 * r + .59 * g + .11 * b) / 255); R[i] = (r - b) / 255; }
  const H = new Float32Array(C * C * O), cs = N / C;
  for(let y = 1; y < N - 1; y++) for(let x = 1; x < N - 1; x++){
    const dx = L[y * N + x + 1] - L[y * N + x - 1], dy = L[(y + 1) * N + x] - L[(y - 1) * N + x], m = Math.hypot(dx, dy); if(m < .03) continue;
    let a = Math.atan2(dy, dx) / Math.PI * O; if(a < 0) a += O; const k = Math.floor(a), f = a - k, fx = (x + .5) / cs - .5, fy = (y + .5) / cs - .5, x0 = Math.floor(fx), y0 = Math.floor(fy), w = Math.min(m, .3);
    for(let j = 0; j < 2; j++) for(let i = 0; i < 2; i++){ const cx = x0 + i, cy = y0 + j; if(cx < 0 || cy < 0 || cx >= C || cy >= C) continue;
      const q = w * Math.abs(1 - i - (fx - x0)) * Math.abs(1 - j - (fy - y0)), o = (cy * C + cx) * O; H[o + k % O] += q * (1 - f); H[o + (k + 1) % O] += q * f; } }
  const unit = a => { let s = 0; for(const x of a) s += x * x; s = Math.sqrt(s) || 1; return a.map(x => x / s); };
  const shape = unit(Array.from(H, Math.sqrt)), lay = [], warm = [], gs = N / G;
  for(let y = 0; y < G; y++) for(let x = 0; x < G; x++){ let l = 0, r = 0; for(let j = 0; j < gs; j++) for(let i = 0; i < gs; i++){ const p = (y * gs + j) * N + x * gs + i; l += L[p]; r += R[p]; } lay.push(l / gs / gs); warm.push(r / gs / gs); }
  let bits = ""; const S = []; for(let y = 0; y < 8; y++) for(let x = 0; x < 9; x++){ let s = 0; for(let j = 0; j < 12; j++) for(let i = 0; i < 10; i++) s += L[(y * 12 + j) * N + Math.min(N - 1, Math.floor(x * 10.6) + i)]; S.push(s); }
  for(let y = 0; y < 8; y++) for(let x = 0; x < 8; x++) bits += S[y * 9 + x] > S[y * 9 + x + 1] ? 1 : 0;
  let h = ""; for(let i = 0; i < 64; i += 4) h += parseInt(bits.slice(i, i + 4), 2).toString(16);
  const by = x => Math.max(0, Math.min(255, Math.round(x)));
  return {v:btoa(String.fromCharCode(...shape.map(x => by(x * 600)), ...lay.map(x => by(x * 255)), ...warm.map(x => by(128 + x * 127)))), h};
}
eye.N = N; root.KDEye = eye;
})(typeof self !== "undefined" ? self : globalThis);
