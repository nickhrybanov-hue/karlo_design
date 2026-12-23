/* The clicks (assets/js/kd-click.js) tried on the computer: node tests/kits/click.cjs [kind,kind | all] [port]
   Every tab with a tooth is pushed into its slot in 0.05 mm steps, measured on the FINAL outlines with the kerf of the laser taken off
   (0.075 mm per side), at several thicknesses and sizes. Wanted: the finger bends 0.2–0.45 mm on the way in, the slit has room for that,
   the bend stays under 0.6 %, when the wall stands on the plate the finger is free again (the click) and the tooth holds ≥ 0.2 mm. */
const {chromium} = require("playwright"), fs = require("fs"), path = require("path"), http = require("http"), ROOT = path.join(__dirname, "../..");
const want = process.argv[2] || "all", port = +process.argv[3] || 8790;
const LIBS = [...fs.readFileSync(ROOT + "/assets/js/kd-orders.js", "utf8").match(/const LIBS = \[([\s\S]*?)\];/)[1].matchAll(/"([^"?]+)/g)].map(m => m[1]).filter(f => f.endsWith(".js"));
if(!LIBS.includes("kd-click.js")) LIBS.push("kd-click.js");
const srv = http.createServer((q, r) => { const u = q.url.split("?")[0]; if(u === "/m.html"){ r.writeHead(200, {"content-type":"text/html"}); return r.end("<meta charset=utf-8>" + LIBS.map(f => `<script src="/assets/js/${f}"></script>`).join("")); }
  const f = path.join(ROOT, u); if(!fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type":"application/javascript; charset=utf-8"}); fs.createReadStream(f).pipe(r); });
const test = ([kind, style, L, ply, F1, F2]) => {
  const K2 = .075, P = Object.assign(STM.defaults(kind), {ply}); if(style) P[F1] = style; if(L) P[F2] = L;
  const src = KDTight.tighten(STM.build(kind, P)), bite = KDClick.BITE, t0 = performance.now(), m = KDClick.add(src, {clean:KDClick.CLEAN[kind]}), ms = performance.now() - t0, out = {n:0, bad:[], bend:[9, 0], hold:[9, 0], strain:0, force:[99, 0], c:m.click, ms};
  const cross = (p, o, d) => { const x = []; [p.outer].concat(p.holes || []).forEach(R => R.forEach((b, i) => { const a = R[(i || R.length) - 1], ex = b[0] - a[0], ey = b[1] - a[1], det = ex * d[1] - ey * d[0]; if(Math.abs(det) < 1e-9) return; const ax = a[0] - o[0], ay = a[1] - o[1], u = (d[0] * ay - d[1] * ax) / det; if(u >= 0 && u < 1) x.push((ex * ay - ey * ax) / det); })); return x.sort((a, b) => a - b); };
  const near = x => { let l = -99, r = 99; x.forEach(v => { if(v <= 0) l = Math.max(l, v); else r = Math.min(r, v); }); return [l, r]; };
  const base = KDClick.tabs(src, KDClick.CLEAN[kind]).list;
  m.click = m.click || {n:0};
  (m.click.list || []).forEach(q => {
    const T = base[q.i], A = m.parts[q.ai], B = m.parts[q.bi], s = q.s, d = q.d, t = T.t, name = `${kind} ${style} ${L || ""} ${ply} ${A.name}→${B.name}`;
    /* half width of the tab on both sides at the depth y (0 = the end of the old tab = the far face of the plate) */
    const wid = y => { const o = [T.p[0] + T.n[0] * y, T.p[1] + T.n[1] * y], [l, r] = near(cross(A, o, [T.u[0] * s, T.u[1] * s])); return [r === 99 || l === -99 ? -99 : r - K2, -l - K2]; };
    const [sl, sr] = near(cross(B, T.c, [T.along[0] * s, T.along[1] * s])), F = sr + K2, O = -sl + K2;      /* finger side, other side */
    const f = [T.c[0] + T.along[0] * s * (sr + .01), T.c[1] + T.along[1] * s * (sr + .01)], tx = cross(B, f, [T.along[0] * s, T.along[1] * s]).filter(v => v > 0), h = tx[0] + .01 - 2 * K2, slit = tx[1] - tx[0] + 2 * K2;
    const g = [T.c[0] + T.along[0] * s * (sr - .25), T.c[1] + T.along[1] * s * (sr - .25)], len = Math.max(...cross(B, g, [T.side[0] * d, T.side[1] * d]).filter(v => v > 0).slice(0, 1)) + K2;
    /* the way in: z = how far the wall still has to go; the plate covers the depths [-t + z', …] */
    const need = z => { let a = -99, b = -99; for(let y = z - t + .15; y <= z + 1e-9; y += .1){ const w = wid(Math.min(y, 3)); if(y > 1.55 || w[0] < -50) continue; a = Math.max(a, w[0]); b = Math.max(b, w[1]); } return a < -50 ? 0 : Math.max(0, a + b - F - O); };
    let bend = 0; for(let z = t + 1.5; z > .01; z -= .1) bend = Math.max(bend, need(z)); const rest = need(0); let hold = 0; for(let z = 0; z <= .9; z += .05) hold = Math.max(hold, need(z));
    const e = 1.5 * h * bend / len ** 2, N = 3 * 9000 * t * h ** 3 / 12 * bend / len ** 3;
    out.n++; out.bend = [Math.min(out.bend[0], bend), Math.max(out.bend[1], bend)]; out.hold = [Math.min(out.hold[0], hold), Math.max(out.hold[1], hold)]; out.strain = Math.max(out.strain, e); out.force = [Math.min(out.force[0], N), Math.max(out.force[1], N)]; out.h = h; out.len = len; out.slit = slit;
    if(bend < .2 || bend > .45) out.bad.push(name + " bend " + bend.toFixed(2)); if(slit < bend + .08) out.bad.push(name + " slit " + slit.toFixed(2)); if(e > .006) out.bad.push(name + " strain " + (e * 100).toFixed(2)); if(rest > .001) out.bad.push(name + " not free " + rest.toFixed(3)); if(hold < .2) out.bad.push(name + " hold " + hold.toFixed(2));
  });
  const small = KDSheet.layout(src).sheets.length, big = KDSheet.layout(m).sheets.length; if(big > small) out.bad.push(`${style} ${L || ""} ${ply} sheets ${small}→${big}`);
  if(m.click.err || m.click.clash) out.bad.push(style + " " + JSON.stringify(m.click)); return out;
};
(async () => {
  await new Promise(r => srv.listen(port, r)); const b = await chromium.launch(), pg = () => b.newPage().then(async p => { p.on("pageerror", e => console.log("ERR", e.message)); await p.goto(`http://localhost:${port}/m.html`); return p; });
  const P = await Promise.all([pg(), pg(), pg()]), jobs = await P[0].evaluate(want => (want === "all" ? Object.keys(STM.KINDS) : want.split(",")).flatMap(k => {
    const K = STM.KINDS[k], f = ["style", "type", "scene", "shape"].find(x => Array.isArray(K[x]) && typeof K[x][0] === "string"), z = ["L", "W", "H", "D"].find(x => Array.isArray(K[x]) && typeof K[x][0] === "number"), lo = z ? K[z][0] : 0, hi = z ? K[z][1] : 0;
    return (f ? K[f] : [""]).flatMap(s => [[0, 3], [0, 3.15], [lo, 3.1], [hi, 3.2]].concat(k === "house" ? [[0, 2.9], [0, 3.3]] : []).map(([L, t]) => [k, s, L, t, f, z])); }), want);
  let bad = 0, n = 0, slow = 0; const S = {};
  await Promise.all(P.map(async p => { while(jobs.length){ const j = jobs.shift(), r = await p.evaluate(test, j).catch(e => ({n:0, bad:[j.join(" ") + " " + e.message.slice(0, 200)]})); n += r.n; bad += r.bad.length; r.bad.slice(0, 4).forEach(x => console.log("  ✗", x)); if(j[3] === 3.15) S[j[0] + " " + j[1]] = r; slow = Math.max(slow, r.ms || 0); } }));
  Object.entries(S).forEach(([k, r]) => r.c && console.log(k.padEnd(18), `clicks ${r.c.n}/${r.c.tabs} feet ${r.c.feet} · bend ${r.bend.map(v => v.toFixed(2))} mm · hold ${r.hold.map(v => v.toFixed(2))} · ${r.force.map(v => v.toFixed(1))} N · strain ${(r.strain * 100).toFixed(2)} % · finger ${(r.h || 0).toFixed(2)}×${(r.len || 0).toFixed(1)} slit ${(r.slit || 0).toFixed(2)}`, JSON.stringify(r.c.no)));
  console.log(bad ? `BAD ${bad}` : "OK", n, "clicks tried, slowest kit", Math.round(slow), "ms"); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
