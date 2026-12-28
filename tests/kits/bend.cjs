/* Karlo_design — a plate with rows of flex cuts, bent over ribs (part.bend = {r, a}, part.flex; kd-fit.js): does the shared code understand it?
     node tests/kits/bend.cjs [folder]     no browser, a few seconds; with a folder also pictures of the made-up model (one browser)
   The made-up model: base, three ribs with radial tabs, the bent jacket, a roof on two walls above it; several radii and angles.
   Right fit = no clash; a rib 1 mm too big, a missing slot, a slot at the wrong place = clash; slots follow the plywood; no clicks; sheets, beam, camera helper, guide. */
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path"), ROOT = path.join(__dirname, "../.."), R = path.join(ROOT, "assets/js/");
/* runs here and, for the pictures, in the page */
function made(o){
  const {r, a} = o, t = o.ply || 3, dg = o.draw || t, ri = r - t / 2, tail = o.tail || 0, LEN = 90, W = o.w || 8, H = 30 + (a > Math.PI / 2 ? ri * (1 - Math.cos(a)) : ri), cy = H - ri, L = r * a + tail, at = [12, 45, 78], th = [0, .62 * a, -.62 * a];
  const rc = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], q = .1, parts = [];
  /* the rib: an arc with tabs that stand out radially, down to the base with a foot */
  const rib = big => { const R1 = ri + big, P = [], put = (g, d, s) => P.push([(R1 + d) * Math.sin(g) + s * Math.cos(g), cy + (R1 + d) * Math.cos(g) - s * Math.sin(g)]), g1 = Math.min(a, Math.PI / 2), T = th.slice().sort((x, y) => x - y), dt = Math.asin(W / 2 / R1);
    let g = -g1; for(const k of T){ for(; g < k - dt; g += .04) put(g, 0, 0); const d = R1 * (Math.cos(dt) - 1); put(k, d, -W / 2); put(k, t - big, -W / 2); put(k, t - big, W / 2); put(k, d, W / 2); g = k + dt + .01; } for(; g < g1; g += .04) put(g, 0, 0); put(g1, 0, 0);
    const e = R1 * Math.sin(g1), lo = cy + R1 * Math.cos(g1);
    if(a > Math.PI / 2){ for(let x = Math.PI / 2; x < a; x += .05) P.push([R1 * Math.sin(x), cy + R1 * Math.cos(x)]); const E = R1 * Math.sin(a) - 1, y = cy + R1 * Math.cos(a); P.push([E, y], [E, t], [6, t], [6, 0], [-6, 0], [-6, t], [-E, t], [-E, y]); for(let x = a; x > Math.PI / 2; x -= .05) P.push([-R1 * Math.sin(x), cy + R1 * Math.cos(x)]); }
    else { const k = tail ? [[e + (tail - 1) * Math.cos(a), lo - (tail - 1) * Math.sin(a)]] : []; P.push(...k, [k.length ? k[0][0] : e, t], [6, t], [6, 0], [-6, 0], [-6, t], [k.length ? -k[0][0] : -e, t], ...k.map(v => [-v[0], v[1]])); }
    return P.reverse(); };
  const X = Math.max(26, ...rib(0).map(v => v[0] + 8));
  parts.push({name:"BASE", t, outer:[[-X, -14], [X, -14], [X, LEN + 14], [-X, LEN + 14]], holes:[...at, -8, LEN + 8].map(y => rc(0, y, 12 - 2 * q, dg - 2 * q)), pos:[0, 0, 0], rot:[-Math.PI / 2, 0, 0], seq:1, stage:"base"});
  at.forEach((y, i) => parts.push({name:"RIB" + i, t, outer:rib(i === 1 ? o.big || 0 : 0), holes:[], pos:[0, 0, -y - t / 2], seq:2, stage:"ribs"}));
  const slots = th.flatMap((g, i) => at.map((y, j) => [r * g + (o.shift && !i && !j ? o.shift : 0), y])).filter((s, i) => !(o.miss && i === 4)), holes = slots.map(([x, y]) => rc(x, y, W - 2 * q, dg - 2 * q));
  for(let n = 0, x = -r * a; x <= r * a; x += 2.5, n++) for(let y = n % 2 ? 4 : -14; y < LEN; y += 36){ const y0 = Math.max(4, y), y1 = Math.min(LEN - 4, y + 32); if(y1 - y0 < 5) continue;
    let run = [[y0, y1]]; slots.forEach(s => { if(Math.abs(s[0] - x) < W / 2 + 2.2) run = run.flatMap(([u, v]) => [[u, Math.min(v, s[1] - t / 2 - 2)], [Math.max(u, s[1] + t / 2 + 2), v]]).filter(k => k[1] - k[0] > 4); }); run.forEach(([u, v]) => holes.push([[x - .2, u], [x + .2, u], [x + .2, v], [x - .2, v]])); }
  parts.push({name:"JACKET", t, outer:[[-L, 0], [L, 0], [L, LEN], [-L, LEN]], holes, flex:true, bend:{r, a}, pos:[0, H, 0], rot:[-Math.PI / 2, 0, 0], seq:3, stage:"skin", marks:[{k:"text", text:"KARLO", x:0, y:28, size:Math.min(12, r * .4)}, {k:"line", pts:[[-L + 3, 60], [L - 3, 60]], lw:.8}, {k:"circle", x:r * a * .3, y:62, r:6, lw:.8}]});
  if(o.roof){ const top = H + t + 12; [-8, LEN + 8].forEach((y, i) => parts.push({name:"WALL" + i, t, outer:[[-6, 0], [6, 0], [6, t], [14, t], [14, top], [6, top], [6, top + t], [-6, top + t], [-6, top], [-14, top], [-14, t], [-6, t]], holes:[], pos:[0, 0, -y - t / 2], seq:4, stage:"walls"}));
    parts.push({name:"ROOF", t, outer:[[-20, -14], [20, -14], [20, LEN + 14], [-20, LEN + 14]], holes:[-8, LEN + 8].map(y => rc(0, y, 12 - 2 * q, dg - 2 * q)), pos:[0, top, 0], rot:[-Math.PI / 2, 0, 0], seq:o.roofSeq || 5, stage:"roof"}); }
  return {kind:"bendtest", parts, moves:{}, size:{w:2 * X, d:LEN + 28, h:H + t}};
}
const CASES = [{r:20, a:2.1, w:6}, {r:30, a:Math.PI / 2, tail:12}, {r:42, a:Math.PI / 2}, {r:60, a:1, tail:15}, {r:150, a:.45, tail:8, w:12}];
if(require.main === module) (async () => {
  global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
  ["vendor/polygon-clipping.umd.min.js", "kd-glyphs.js", "kd-sheet.js", "kd-fit.js", "kd-asm.js", "kd-plan.js", "kd-inspect.js", "kd-tight.js", "kd-click.js", "kd-finder-core.js"].forEach(f => vm.runInThisContext(fs.readFileSync(R + f, "utf8"), {filename:f}));
  const t0 = Date.now(); let bad = 0, n = 0; const ok = (c, t) => { n++; if(!c){ bad++; console.log("!", t); } }, names = m => KDFit.check(m, {step:1}).clashes.map(c => c.a + "+" + c.b), jk = m => m.parts.findIndex(p => p.bend);
  const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, bb = P => [0, 1].map(k => Math.max(...P.map(q => q[k])) - Math.min(...P.map(q => q[k])));
  for(const c of CASES){ const nm = "r " + c.r + " a " + c.a.toFixed(2) + ": ", m = made(Object.assign({roof:1}, c)), J = m.parts[jk(m)], real = KDFit.real(J);
    /* the way there and back is one and the same */
    let far = 0; for(let x = -c.r * c.a - (c.tail || 0) + .1; x < c.r * c.a + (c.tail || 0); x += 3.7) for(const z of [.3, 1.5, 2.8]){ const u = KDFit.unbend(J, KDFit.bent(J, x, 7, z)); far = Math.max(far, Math.hypot(u[0] - x, u[1] - 7, u[2] - z)); } ok(far < 1e-9, nm + "bent and unbent differ by " + far);
    ok(real.length === 9 && J.holes.length > 30, nm + "slots " + real.length + " of " + J.holes.length + " holes");
    ok(!names(m).length, nm + "clash in the right model " + names(m)); const wrong = (o, re) => { const g = names(made(Object.assign({}, c, o))); ok(g.length && g.every(x => re.test(x)), nm + JSON.stringify(o) + " → " + g); };
    wrong({big:1}, /^RIB1\+JACKET$/); wrong({miss:1}, /^RIB1\+JACKET$/); wrong({shift:2}, /^RIB0\+JACKET$/);
    ok(!KDInspect.edges(m).length, nm + "edges " + JSON.stringify(KDInspect.edges(m).slice(0, 3)));
    /* the guide; what the ribs shut and what the roof shuts */
    const pl = KDPlan.plan(m, "ru"), g = KDInspect.guide(m, pl), step = x => pl.steps.findIndex(s => (s.parts || []).includes(m.parts.findIndex(p => p.name === x))); ok(!g.length, nm + "guide " + JSON.stringify(g)); ok(pl.steps.flatMap(s => s.parts).length === m.parts.length, nm + "every part once");
    ok(step("JACKET") > step("RIB2") && step("ROOF") > step("JACKET"), nm + "order " + pl.steps.map(s => s.parts.map(i => m.parts[i].name))); const sj = pl.steps[step("JACKET")]; ok(sj.kind === "put" && sj.way[jk(m)][1] > .99, nm + "the jacket comes from above: " + sj.kind + " " + sj.way[jk(m)]);
    const W = KDAsm.ways(m), up = W.dirs.findIndex(d => d[1] > .99), S = [...W.blk[up][jk(m)]].map(i => m.parts[i].name); ok(S.join() === "ROOF", nm + "above the jacket: " + S);
    const early = made(Object.assign({roof:1, roofSeq:2.5}, c)), pe = KDPlan.plan(early, "ru"), k = x => pe.steps.findIndex(s => (s.parts || []).includes(early.parts.findIndex(p => p.name === x))); ok(k("ROOF") > k("JACKET") && !KDInspect.guide(early, pe).length, nm + "a roof wanted too early still comes after the jacket");
    /* slots: drawn for 3 mm, the plywood is thinner: every slot of the ribs gets the same press fit as those of the base */
    for(const ply of [2.8, 3]){ const loose = made(Object.assign({roof:1}, c, {ply, draw:3})), l0 = KDTight.check(loose).joints.filter(j => j.B.bend), T = KDTight.tighten(loose), l1 = KDTight.check(T).joints.filter(j => j.B.bend), q = T.parts[jk(T)]; ok(l0.length === 9 && l1.length === 9, nm + "joints in the jacket " + l0.length + " " + l1.length);
      ok(l1.every(j => j.sq > .04 && j.sq < .06), nm + "ply " + ply + " squeeze " + l1.map(j => j.sq)); ok(!T.fit.loose.length, nm + "loose " + JSON.stringify(T.fit.loose)); ok(JSON.stringify(q.holes.filter(KDFit.slit)) === JSON.stringify(loose.parts[jk(loose)].holes.filter(KDFit.slit)) && JSON.stringify(q.outer) === JSON.stringify(loose.parts[jk(loose)].outer), nm + "flex cuts and outline stay"); ok(!names(T).length, nm + "clash after tightening " + names(T)); }
    const C = KDClick.add(KDTight.tighten(m)); ok(!C.click.err && JSON.stringify(C.parts[jk(m)].holes.length) === JSON.stringify(J.holes.length) && !C.click.list.some(x => x.bi === jk(m) || x.ai === jk(m)), nm + "clicks " + JSON.stringify(C.click)); ok(C.click.no.bend === 9, nm + "tabs in the jacket left alone: " + C.click.no.bend);
    /* the beam: every hole stays a hole */
    for(const v of [.05, .1, .15, .2, .3, .4]){ const d = (v - .15) / 2; ok(J.holes.every(h => { const s = KDSheet.grow(h, -d), [w, l] = bb(s), [w0, l0] = bb(h); return area(s) * area(h) > 0 && Math.abs(w - w0 + 2 * d) < 1e-6 && Math.abs(l - l0 + 2 * d) < 1e-6 && w > .1; }), nm + "beam " + v); }
    /* two jackets and lots of small parts: the fold lines run the same way, nothing lies on anything */
    const two = {parts:[J, Object.assign({}, J, {name:"J2", outer:J.outer.map(q => [q[0] * .5, q[1]]), holes:[]}), ...m.parts.filter(p => p !== J), ...Array.from({length:12}, (_, i) => ({name:"S" + i, outer:[[0, 0], [9, 0], [9, 5 + i], [0, 5 + i]], holes:[]}))]};
    for(const sz of [null, [400, 300], [310, 600]]){ const L = KDSheet.layout(two, sz); ok(!L.big, nm + "sheet"); ok(L.sheets.flatMap(s => s.place).length === two.parts.length, nm + "all laid"); L.sheets.forEach(s => s.place.forEach((q, i) => { if(q.p.bend) ok(!q.rot, nm + "turned on the sheet"); const box = q => [q.x, q.y, q.x + (q.rot ? q.b.h : q.b.w), q.y + (q.rot ? q.b.w : q.b.h)], A = box(q); s.place.slice(i + 1).forEach(o => { const B = box(o); ok(A[0] >= B[2] || B[0] >= A[2] || A[1] >= B[3] || B[1] >= A[3], nm + q.p.name + " lies on " + o.p.name); }); })); }
    ok(KDSheet.layout({parts:[{name:"long", outer:[[0, 0], [250, 0], [250, 350], [0, 350]], holes:[], bend:J.bend}]}, [400, 300]).big, nm + "too long along the grain is said"); ok(KDSheet.dxf(m).length > 1000 && /svg/.test(KDSheet.svg(m)), nm + "files");
    console.log("ok ", nm, J.holes.length, "holes,", pl.steps.length, "steps,", ((Date.now() - t0) / 1000).toFixed(1) + " s"); }
  { const m = made(CASES[1]), i = jk(m), lib = KDFinder.prepare(m), im = require("./finder-photo.cjs"), g = [3, 4, 5].map(s => KDFinder.find(lib, im.photo(m.parts[i], {rng:im.rng(s)}))); ok(g.some(r => r.cands[0] && r.cands[0].cls === lib.of(i).id) && !g.some(r => r.sure && r.cands[0].cls !== lib.of(i).id), "the camera helper: " + JSON.stringify(g.map(r => [r.sure, r.why, r.cands[0] && r.cands[0].cls]))); console.log("camera helper", g.map(r => r.sure ? "sure" : r.why).join(", ")); }
  console.log(bad ? bad + " BAD of " + n : "all " + n + " good", ((Date.now() - t0) / 1000).toFixed(1) + " s"); process.exitCode = bad ? 1 : 0;
  if(process.argv[2]) await pictures(process.argv[2]);
})().catch(e => { console.error(e); process.exit(1); });
async function pictures(dir){
  const {chromium} = require("playwright"), http = require("http"), libs = ["vendor/polygon-clipping.umd.min.js", "studio-models.js", "kd-glyphs.js", "kd-sheet.js", "kd-fit.js", "kd-asm.js", "kd-plan.js"], TY = {".js":"application/javascript", ".webp":"image/webp"};
  const srv = http.createServer((q, r) => { const u = q.url.split("?")[0], f = path.join(ROOT, u); if(u === "/b.html"){ r.writeHead(200, {"content-type":"text/html"}); return r.end(`<meta charset=utf-8><div id=stStage style="width:900px;height:675px"></div>` + libs.map(f => `<script src="/assets/js/${f}"></script>`).join("") + `<script type=module src="/assets/js/studio3d.js"></script><script type=module src="/assets/js/design-render.js"></script>`); } if(!f.startsWith(ROOT) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type":TY[path.extname(f)] || "text/plain"}); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch({args:["--use-gl=swiftshader"]}), p = await b.newPage({viewport:{width:920, height:700}}); p.on("pageerror", e => console.log("ERR", e.message)); fs.mkdirSync(dir, {recursive:true});
  await p.goto(`http://localhost:${srv.address().port}/b.html`); await p.waitForFunction(() => window.KDR && window.ST3D); await p.addScriptTag({content:made.toString()});
  for(const [i, c] of CASES.entries()){ const u = await p.evaluate(async ([c, i]) => { const m = made(c), t = performance.now(); ST3D.drop(ST3D.meshes(m, {})); const ms = performance.now() - t; return {ms, a:await KDR.render({go:"forge", model:m, key:"b" + i}, {w:1200, h:900, view:"q34"}), g:await (async () => { const G = await KDR.guide(m, {}), pl = KDPlan.plan(m, "ru"), s = pl.steps.find(s => s.parts.some(i => m.parts[i].bend)); return G.still(s, 900, 675, 60, i => pl.no[i]).url; })()}; }, [c, i]);
    console.log("meshes", u.ms.toFixed(0) + " ms"); fs.writeFileSync(path.join(dir, `bend${i}.jpg`), Buffer.from(u.a.split(",")[1], "base64")); fs.writeFileSync(path.join(dir, `guide${i}.jpg`), Buffer.from(u.g.split(",")[1], "base64")); }
  await p.evaluate(c => { ST3D.show(made(c), {}); ST3D.spin(false); }, CASES[1]); await p.waitForTimeout(1500); await p.screenshot({path:path.join(dir, "studio.png")});
  await b.close(); srv.close();
}
