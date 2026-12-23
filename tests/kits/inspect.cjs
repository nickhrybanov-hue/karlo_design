/* Karlo kit inspector — the workshop's own robot (no AI, no tokens). Builds every kit of the studio in every model and in
   the smallest / usual / biggest size, then checks what a child needs for the kit to assemble at home:
     build   the kit builds without an error
     fit     no part goes into another (KDFit), at rest and with every door/lid open and every wheel turned
     sheet   every part fits the 300×300 sheet
     small   no part narrower than 4 mm
     edge    no hole over the edge of its part, at least 1.6 mm of wood round every hole
     guide   the assembly guide (KDPlan) uses every part exactly once, numbers 1…N without gaps
   The checks themselves live in assets/js/kd-inspect.js (the admin page runs the same ones live).
   Writes assets/data/kit-check.json (shown in «Карло админ» → Обзор). Run: node tests/kits/inspect.cjs [port] [kinds,…] */
const {chromium} = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../.."), PORT = +(process.argv[2] || 8790), ONLY = process.argv[3] || "";
const TYPES = {".html":"text/html", ".js":"application/javascript", ".mjs":"application/javascript", ".css":"text/css", ".json":"application/json", ".svg":"image/svg+xml", ".png":"image/png", ".jpg":"image/jpeg", ".webp":"image/webp", ".woff2":"font/woff2", ".glb":"model/gltf-binary"};
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]), f = path.join(ROOT, u === "/" ? "index.html" : u);
  if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, {"content-type":TYPES[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(PORT, r));
  const b = await chromium.launch({args:["--use-gl=swiftshader"]}), p = await b.newPage(), errs = [];
  p.on("pageerror", e => errs.push(e.message));
  await p.route(/api\.karloworld\.com|pollinations|googleapis|script\.google/, r => r.abort());
  await p.goto(`http://localhost:${PORT}/lab.html?lang=ru`, {waitUntil:"load"}); await p.waitForTimeout(3000);
  await p.addScriptTag({url:"/assets/js/kd-fit.js"}).catch(() => {}); await p.addScriptTag({url:"/assets/js/kd-inspect.js"});
  const kinds = await p.evaluate(only => Object.keys(STM.KINDS).filter(k => !only || only.split(",").includes(k)), ONLY);
  const all = [], t0 = Date.now();
  for(const kind of kinds){
    const r = await p.evaluate(kind => KDInspect.variants(kind).map(KDInspect.one), kind).catch(e => [{kind, v:null, size:null, parts:0, bad:[{c:"build", t:"страница: " + String(e.message).slice(0, 100)}]}]);
    all.push(...r);
    console.log(kind.padEnd(10), r.length, "вариантов,", r.filter(x => x.bad.length).length, "с замечаниями", ((Date.now() - t0) / 1000).toFixed(0) + " с");
  }
  const names = await p.evaluate(() => { const D = Object.assign({}, (window.STUDIO_DICT || {}).ru || {}, (window.STUDIO && STUDIO.D && STUDIO.D.ru) || {}), o = {}; Object.keys(STM.KINDS).forEach(k => o[k] = D["k_" + k] || k); return o; });
  const by = {}; all.forEach(x => { const g = by[x.kind] || (by[x.kind] = {kind:x.kind, name:names[x.kind] || x.kind, total:0, ok:0, issues:[]}); g.total++;
    if(!x.bad.length) g.ok++; else g.issues.push({vf:x.vf, v:x.v, vl:x.vl, sf:x.sf, size:x.size, parts:x.parts, bad:x.bad}); });
  const rep = {at:new Date().toISOString(), total:all.length, ok:all.filter(x => !x.bad.length).length, kinds:Object.values(by).map(g => Object.assign(g, {issues:g.issues.slice(0, 40)})), page:errs.slice(0, 5)};
  if(!ONLY){ fs.mkdirSync(path.join(ROOT, "assets/data"), {recursive:true}); fs.writeFileSync(path.join(ROOT, "assets/data/kit-check.json"), JSON.stringify(rep, null, 1) + "\n");
    /* the robot's memory: one line per run (kept: 400), so the owner sees how the errors go down */
    const hf = path.join(ROOT, "assets/data/kit-check-history.json"); let hist = []; try{ hist = JSON.parse(fs.readFileSync(hf, "utf8")); }catch(e){}
    hist.push({at:rep.at, ok:rep.ok, total:rep.total, k:Object.fromEntries(rep.kinds.map(g => [g.kind, [g.ok, g.total]]))});
    fs.writeFileSync(hf, JSON.stringify(hist.slice(-400)) + "\n"); }
  console.log(`\nИТОГ: ${rep.ok} из ${rep.total} вариантов без замечаний`);
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
