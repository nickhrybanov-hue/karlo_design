/* Karlo_design — the table of size ranges of every usual model of every builder (some minutes, 4 threads) → assets/data/studio-limits.json {v: script versions, t: {key: [field, lo, hi, one]}}.
   Run after a kit script or its ?v= in studio.html changes: node tests/kits/limits.cjs   (node tests/kits/limits.cjs check = only says whether the table is current) */
const {Worker, isMainThread, workerData, parentPort} = require("worker_threads"), fs = require("fs"), vm = require("vm"), path = require("path");
const R = path.resolve(__dirname, "../..") + "/", OUT = R + "assets/data/studio-limits.json";
const FILES = [...fs.readFileSync(R + "assets/js/kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
const sig = page => { const h = fs.readFileSync(R + page, "utf8"); return FILES.map(f => (h.match(new RegExp('src="assets/js/(' + f.replace(/[.]/g, "\\.") + '[^"]*)"')) || [])[1]).filter(Boolean).map(u => u.split("/").pop()).join(" "); };
const load = () => { global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
  FILES.concat("kd-glyphs.js", "kd-sheet.js", "kd-limits.js").forEach(f => vm.runInThisContext(fs.readFileSync(R + "assets/js/" + f, "utf8"), {filename:f})); };
if(isMainThread){
  const v = sig("studio.html"), v2 = sig("lab.html"); if(v !== v2) console.log("WARNING: studio.html and lab.html load different versions\n", v, "\n", v2);
  if(process.argv[2] === "check"){ const j = JSON.parse(fs.readFileSync(OUT, "utf8")); console.log(j.v === v ? "table is current" : "table is OLD: run node tests/kits/limits.cjs"); process.exit(j.v === v ? 0 : 1); }
  load(); const jobs = [], t = {}, t0 = Date.now(); let left = 4;
  ["car", "ship", "room", "park", "blaster", "track", "stadium", "loco", "cryptex", "vinci", "beat", "flyer", "tank", "house", "plane", "moto", "bike", "lamp", "dino", "tree"].forEach(k => { const K = STM.KINDS[k], f = ["type", "style", "scene", "shape"].find(x => Array.isArray(K[x]) && typeof K[x][0] !== "number" && K[x].length > 1); (f ? K[f] : [null]).forEach(x => jobs.push([k, f, x])); });
  for(let i = 0; i < 4; i++){ const w = new Worker(__filename, {workerData:1}), next = () => jobs.length ? w.postMessage(jobs.shift()) : (w.terminate(), --left || (fs.writeFileSync(OUT, JSON.stringify({v, t:Object.fromEntries(Object.keys(t).sort().map(k => [k, t[k]]))})), console.log("ranges", Object.keys(t).length, Math.round((Date.now() - t0) / 1000) + " s")));
    w.on("message", m => { t[m[0]] = m[1]; if(Object.keys(t).length % 10 === 0) console.log(Object.keys(t).length, Math.round((Date.now() - t0) / 1000) + " s"); next(); }); w.on("error", e => { console.error(e); process.exit(1); }); next(); }
}else{ load(); parentPort.on("message", ([k, f, x]) => { const P = Object.assign(STM.defaults(k), f ? {[f]:x} : {}), a = KDLimits.calc(k, P, KDSheet.layout); parentPort.postMessage([KDLimits.key(k, P), [a.sk, a.lo, a.hi, a.one]]); }); }
