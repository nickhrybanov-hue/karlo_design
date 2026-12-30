/* Live finite element solver: orthotropic plate + tab, contact with crushing, dynamic relaxation (Underwood). mm, N, MPa. */
const MATS = {
  birch: { kE: 1, ET: 674, CR: 6.8, ft0: 39, ft90: 29, fv: 9.5 },
  linden: { kE: .75, ET: 330, CR: 3.0, ft0: 21, ft90: 16, fv: 5.2 }
};
const E1 = 10000, E2 = 7000, G12 = 620, NU = .05, GT = 300;
function grain(g) {
  if (g === 0) return [E1, E2, G12, NU];
  if (g === 1) return [E2, E1, G12, NU * E2 / E1];
  const a = 1 / (.25 * (1 / E1 + 1 / E2 - 2 * NU / E1 + 1 / G12));
  return [a, a, 1 / (1 / E1 + 1 / E2 + 2 * NU / E1), -a * .25 * (1 / E1 + 1 / E2 - 2 * NU / E1 - 1 / G12)];
}
function dmat([ex, ey, g, nu]) { const q = 1 - nu * nu * ey / ex; return [ex / q, nu * ey / q, ey / q, g]; }
function elem(c, hx, hy, th) {
  const [a, b, d, g] = dmat(c), K = new Float64Array(64), p = 1 / Math.sqrt(3);
  for (const r of [-p, p]) for (const s of [-p, p]) {
    const X = [-(1 - s), 1 - s, 1 + s, -(1 + s)].map(v => v / 2 / hx), Y = [-(1 - r), -(1 + r), 1 + r, 1 - r].map(v => v / 2 / hy);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const w = hx * hy / 4 * th;
      K[16 * i + 2 * j] += w * (X[i] * a * X[j] + Y[i] * g * Y[j]);
      K[16 * i + 2 * j + 1] += w * (X[i] * b * Y[j] + Y[i] * g * X[j]);
      K[16 * i + 8 + 2 * j] += w * (Y[i] * b * X[j] + X[i] * g * Y[j]);
      K[16 * i + 8 + 2 * j + 1] += w * (Y[i] * d * Y[j] + X[i] * g * X[j]);
    }
  }
  return K;
}
class Sim {
  /* o: geo (precomputed outline), T nominal, t real thickness of the tab, mat, g grain, P downward force in N, cells across */
  constructor(o) {
    Object.assign(this, o); const G = o.geo, T = o.T, L = G.L, m = this.m = MATS[o.mat];
    const W = L + 2 * G.e, H = this.H = Math.max(W / (G.sl ? Math.max(240, 2 * W / G.sl) : 160), .06);
    const nx = this.nx = Math.round(W / H), ny = this.ny = Math.round((T + G.lo + G.hi) / H), X0 = this.X0 = -L / 2 - G.e, Y0 = this.Y0 = -T / 2 - G.lo;
    /* how much of every cell is wood: 4 scan lines per row, exact along x */
    const f = this.f = new Float32Array(nx * ny).fill(1);
    for (let j = 0; j < ny; j++) for (let q = 0; q < 4; q++) {
      const y = Y0 + (j + (q + .5) / 4) * H;
      for (const p of G.p) { const c = Sim.cross(p, y, 1); for (let k = 0; k + 1 < c.length; k += 2) { const a = (c[k] - X0) / H, b = (c[k + 1] - X0) / H; for (let i = Math.max(0, Math.floor(a)); i < Math.min(nx, Math.ceil(b)); i++) f[j * nx + i] -= Math.max(0, Math.min(b, i + 1) - Math.max(a, i)) / 4; } }
    }
    const N1 = this.N1 = (nx + 1) * (ny + 1), n = (i, j) => j * (nx + 1) + i;
    const i0 = Math.round((-L / 2 - X0) / H), i1 = Math.round((L / 2 - X0) / H), tx = this.tx = i1 - i0; let ty = Math.max(8, Math.round(T / H)); ty += ty % 2; this.ty = ty; this.i0 = i0;
    const hy = this.hy = o.t / ty, N2 = this.N2 = (tx + 1) * (ty + 1), N = this.N = N1 + N2, q = (i, j) => N1 + j * (tx + 1) + i;
    const c = grain(o.g).slice(); c[0] *= m.kE; c[1] *= m.kE; c[2] *= m.kE; this.D = dmat(c);
    this.Kp = elem(c, H, H, T); this.Kt = elem([E1 * m.kE, m.ET, GT * m.kE, .05], H, hy, T);
    const el = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (f[j * nx + i] > .06) el.push(j * nx + i);
    this.el = Int32Array.from(el); this.n1 = n; this.q = q;
    this.u = new Float64Array(2 * N); this.v = new Float64Array(2 * N); this.F = new Float64Array(2 * N); this.F0 = new Float64Array(2 * N); this.M = new Float64Array(2 * N); this.fix = new Uint8Array(2 * N);
    const sp = new Float64Array(8), st = new Float64Array(8); for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { sp[a] += Math.abs(this.Kp[8 * a + b]); st[a] += Math.abs(this.Kt[8 * a + b]); }
    for (const e of el) { const i = e % nx, j = (e - i) / nx, d = [n(i, j), n(i + 1, j), n(i + 1, j + 1), n(i, j + 1)]; d.forEach((k, a) => { this.M[2 * k] += sp[2 * a] * f[e]; this.M[2 * k + 1] += sp[2 * a + 1] * f[e]; }); }
    for (let j = 0; j < ty; j++) for (let i = 0; i < tx; i++) [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)].forEach((k, a) => { this.M[2 * k] += st[2 * a]; this.M[2 * k + 1] += st[2 * a + 1]; });
    for (let j = 0; j <= ny; j++) for (const i of G.op ? [nx] : [0, nx]) this.fix[2 * n(i, j)] = this.fix[2 * n(i, j) + 1] = 1;
    this.fix[2 * q(tx >> 1, ty >> 1)] = 1;
    /* contact pairs: the exact wall over every column of nodes */
    const kp = this.kp = E1 * m.kE * T * .5, C = this.C = [];
    for (let i = i0; i <= i1; i++) {
      const x = X0 + i * H; if (Math.abs(x) > L / 2 - .12) continue;
      let up = 1e9, dn = -1e9; for (const p of G.p) { const s = Sim.cross(p, x, 0); for (let k = 0; k + 1 < s.length; k += 2) if (s[k] < 0 && s[k + 1] > 0) { up = s[k + 1]; dn = s[k]; } }
      if (up > 1e8) continue;
      for (const [sg, y] of [[1, up], [-1, dn]]) { const r = Math.round((y - Y0) / H); for (const dj of [0, sg, 2 * sg, -sg]) { const k = n(i, r + dj); if (this.M[2 * k] > 0) { C.push({ sg, y: y * sg, a: k, b: q(i - i0, sg > 0 ? ty : 0), x, d: 0, f: 0, cap: 0 }); this.M[2 * k + 1] += 2 * kp; this.M[2 * q(i - i0, sg > 0 ? ty : 0) + 1] += 2 * kp; break; } } }
    }
    for (let k = 0; k < 2 * N; k++) this.M[k] = this.M[k] > 0 ? this.M[k] * .275 : 0;
    this.it = 0; this.N0 = 0; this.res = 1; this.caps(); this.hist = []; this.ok = 0; this.ramp = 0;
  }
  static cross(p, c, ax) { const r = [], n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = p[2 * i + ax], b = p[2 * j + ax]; if ((a > c) !== (b > c)) { const o = 1 - ax; r.push(p[2 * i + o] + (c - a) / (b - a) * (p[2 * j + o] - p[2 * i + o])); } } return r.sort((a, b) => a - b); }
  caps() { /* a narrow nub bites deeper than a wide wall: load spreads into the wood around it */
    const A = this.H * this.T; for (const sg of [1, -1]) { const c = this.C.filter(k => k.sg === sg); let j = 0; while (j < c.length) { if (c[j].f < 1e-3) { c[j].cap = this.m.CR * 2.5 * A; j++; continue; } let e = j; while (e + 1 < c.length && c[e + 1].f >= 1e-3) e++; const v = this.m.CR * A * Math.min(2.5, Math.sqrt(1 + this.T / ((e - j + 1) * this.H))); for (; j <= e; j++) c[j].cap = v; } }
  }
  step() {
    const { u, v, F, F0, M, f, el, nx, Kp, Kt, tx, ty, N1, N } = this; F0.set(F); F.fill(0);
    const w = nx + 1, U = new Float64Array(8), I = new Int32Array(4);
    for (let s = 0; s < el.length; s++) { const e = el[s], i = e % nx, a = e + ((e - i) / nx); I[0] = a; I[1] = a + 1; I[2] = a + w + 1; I[3] = a + w; this.add(Kp, f[e], I, U); }
    for (let j = 0; j < ty; j++) for (let i = 0; i < tx; i++) { const a = N1 + j * (tx + 1) + i; I[0] = a; I[1] = a + 1; I[2] = a + tx + 2; I[3] = a + tx + 1; this.add(Kt, 1, I, U); }
    if (this.ramp < 1) this.ramp = Math.min(1, this.ramp + 1 / 150);
    const grow = (1 - this.ramp) * .6; let S = 0;
    for (const c of this.C) { const pen = this.t / 2 - grow - c.y + c.sg * (u[2 * c.b + 1] - u[2 * c.a + 1]); let p = pen > 0 ? this.kp * pen : 0; c.d = 0; if (p > c.cap) { c.d = pen - c.cap / this.kp; p = c.cap; } c.f = p; S += p; F[2 * c.a + 1] -= c.sg * p; F[2 * c.b + 1] += c.sg * p; }
    const g = this.P * this.ramp / this.N2; for (let k = N1; k < N; k++) F[2 * k + 1] += g;
    let r2 = 0, a = 0, b = 0;
    for (let k = 0; k < 2 * N; k++) if (M[k] && !this.fix[k]) { r2 += F[k] * F[k]; if (v[k]) { const kk = (F[k] - F0[k]) / v[k]; if (kk > 0) a += u[k] * u[k] * kk; } b += u[k] * u[k] * M[k]; }
    const c = Math.min(1.9, 2 * Math.sqrt(b > 0 ? a / b : 0)), p = (2 - c) / (2 + c), h = 2 / (2 + c);
    for (let k = 0; k < 2 * N; k++) if (M[k] && !this.fix[k]) { v[k] = p * v[k] - h * F[k] / M[k]; u[k] += v[k]; }
    this.N0 = S; this.res = Math.sqrt(r2) / Math.max(S + this.P, 1); this.it++;
    if (this.it % 60 === 0) { this.caps(); this.hist.push([this.it, this.res, S]); }
    /* stop only when the contact force has stood still for 480 steps too */
    const q = this.hist, z = q.length; let still = z > 9; for (let i = z - 8; still && i < z; i++) if (Math.abs(q[i][2] - S) > .01 * S + .03) still = false;
    if (this.ramp === 1 && still && this.res < 1.5e-3) this.ok++; else this.ok = 0;
    this.done = this.ok > 120 || this.it > 14000; return this.done;
  }
  add(K, s, I, U) { const u = this.u, F = this.F; for (let a = 0; a < 4; a++) { U[2 * a] = u[2 * I[a]]; U[2 * a + 1] = u[2 * I[a] + 1]; } for (let a = 0; a < 8; a++) { const r = 8 * a; F[2 * I[a >> 1] + (a & 1)] += s * (K[r] * U[0] + K[r + 1] * U[1] + K[r + 2] * U[2] + K[r + 3] * U[3] + K[r + 4] * U[4] + K[r + 5] * U[5] + K[r + 6] * U[6] + K[r + 7] * U[7]); } }
  /* use of the characteristic strength, stress averaged over 1 mm */
  stress() {
    const { nx, ny, H, u, f, D, m, g } = this, S = [0, 1, 2].map(() => new Float32Array(nx * ny)), w = nx + 1;
    for (const e of this.el) { if (f[e] < .6) continue; const i = e % nx, a = 2 * (e + (e - i) / nx), b = a + 2, d = a + 2 * w, c = d + 2, ex = (u[b] + u[c] - u[a] - u[d]) / 2 / H, ey = (u[c + 1] + u[d + 1] - u[a + 1] - u[b + 1]) / 2 / H, gx = ((u[c] + u[d] - u[a] - u[b]) + (u[b + 1] + u[c + 1] - u[a + 1] - u[d + 1])) / 2 / H; S[0][e] = D[0] * ex + D[1] * ey; S[1][e] = D[1] * ex + D[2] * ey; S[2][e] = D[3] * gx; }
    const n = Math.max(3, Math.round(1 / H)) >> 1, blur = A => { for (const [cnt, len, st, jump] of [[ny, nx, 1, nx], [nx, ny, nx, 1]]) { const T = new Float32Array(len); for (let r = 0; r < cnt; r++) { let s = 0; const o = r * jump; for (let k = 0; k < Math.min(n, len); k++) s += A[o + k * st]; for (let k = 0; k < len; k++) { if (k + n < len) s += A[o + (k + n) * st]; if (k - n - 1 >= 0) s -= A[o + (k - n - 1) * st]; T[k] = s; } for (let k = 0; k < len; k++) A[o + k * st] = T[k]; } } return A; };
    const O = blur(Float32Array.from(f, v => v > .6 ? 1 : 0)); S.forEach(blur); const R = this.R = new Float32Array(nx * ny), full = (2 * n + 1) ** 2; let best = 0, at = 0;
    for (const e of this.el) { if (f[e] < .6 || O[e] < .35 * full) continue; let x = S[0][e] / O[e], y = S[1][e] / O[e], t = S[2][e] / O[e]; if (g === 2) [x, y, t] = [(x + y) / 2 + t, (x + y) / 2 - t, (y - x) / 2]; else if (g === 1) [x, y] = [y, x]; const a = Math.max(x, 0) / m.ft0, b = Math.max(y, 0) / m.ft90, r = Math.sqrt(a * a + b * b + (t / m.fv) ** 2); R[e] = r; const i = e % nx; if (i > 2 && i < nx - 3 && r > best) { best = r; at = e; } }
    if (this.geo.sl) { let d = 0; for (const c of this.C) d = Math.max(d, Math.abs(u[2 * c.a + 1])); if (d > this.geo.sl) { const k = this.geo.sl / d; best *= k; for (let e = 0; e < R.length; e++) R[e] *= k; } }
    this.use = best; this.at = at; this.dent = Math.max(0, ...this.C.map(c => c.d)); return best;
  }
}
if (typeof module !== "undefined") module.exports = { Sim, MATS };
