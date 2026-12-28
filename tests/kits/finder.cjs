/* Karlo_design — does the camera helper (assets/js/kd-finder-core.js) know the parts? Made-up photos (finder-photo.cjs), no browser.
     node tests/kits/finder.cjs                 a sample over every kind, about a minute
     node tests/kits/finder.cjs all             every part of every model of every kind (long: about half an hour)
     node tests/kits/finder.cjs car house n=60  only these kinds, 60 photos
     node tests/kits/finder.cjs calibrate       how the limits of «sure» (KDFinder.SURE) do on fresh photos: wrong answers for each pair of limits
   Other words: seed=7, log=/path/file.json (every photo), strangers=40 (things that are not parts of the kit), table=dark|paper|cloth|walnut|colour|pine.
   «Right» = the right SHAPE (parts of one shape are the same thing). The proof that matters: «sure but wrong» < 1 %. Made-up pictures are not real photos. */
"use strict";
const fs = require("fs"), path = require("path"), {Worker, isMainThread, parentPort, workerData} = require("worker_threads"), ROOT = process.env.ROOT || path.join(__dirname, "../.."), R = path.join(ROOT, "assets/js/");
const arg = process.argv.slice(2), opt = (k, d) => { const a = arg.find(x => x.startsWith(k + "=")); return a ? a.slice(k.length + 1) : d; };

function load(){
  const vm = require("vm"); global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []}; global.KD = {t:k => k, lang:"en", onLang(){}, page(){}};
  const F = [...fs.readFileSync(R + "kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
  F.concat("kd-shapes.js", "kd-more.js", "kd-form.js", "kd-glyphs.js", "kd-sheet.js", "kd-fit.js", "kd-tight.js", "kd-click.js").forEach(f => { try{ vm.runInThisContext(fs.readFileSync(R + f, "utf8"), f); }catch(e){ if(F.includes(f)) throw e; } });
}
function models(kinds){ const out = []; for(const k of kinds.length ? kinds : Object.keys(STM.KINDS)){ const K = STM.KINDS[k] || {}, f = ["type", "style", "shape", "model"].find(f => Array.isArray(K[f]) && typeof K[f][0] !== "number"); (f ? K[f] : [""]).forEach(v => out.push([k, f, v])); } return out; }

if(!isMainThread){
  load(); const F = require(R + "kd-finder-core.js"), {photo, rng} = require("./finder-photo.cjs"), {jobs, table} = workerData; let last = "", kit = null;
  const make = (k, f, v) => { const p = Object.assign({}, STM.defaults(k), f ? {[f]:v} : {}), m = STM.build(k, p), cut = KDClick.use(k, KDTight.tighten(m)), t = performance.now(), lib = F.prepare(m, {cut}); return {m, cut, lib, ms:performance.now() - t}; };
  jobs.forEach(j => {
    const key = j.k + "|" + j.v; if(key !== last){ last = key; try{ kit = make(j.k, j.f, j.v); }catch(e){ kit = null; parentPort.postMessage({err:key + ": " + e.message}); } } if(!kit) return;
    const g = rng(j.seed); let list = j.all ? kit.m.parts.map((_, i) => i) : Array.from({length:j.n}, () => Math.floor(g() * kit.m.parts.length));
    list.forEach((i, q) => {
      let part = kit.cut.parts[i], strange = "";
      if(j.strange){ const o = [["card", {outer:[[0, 0], [85.6, 0], [85.6, 54], [0, 54]]}], ["coin", {outer:Array.from({length:60}, (_, i) => [12 * Math.cos(i * Math.PI / 30), 12 * Math.sin(i * Math.PI / 30)])}], ["spoon", {outer:Array.from({length:50}, (_, i) => [20 + 26 * Math.cos(-2.8 + i * 5.6 / 49), 16 * Math.sin(-2.8 + i * 5.6 / 49)]).concat([[-90, 6], [-100, 9], [-108, 0], [-100, -9], [-90, -6]])}], ["blob", {outer:Array.from({length:40}, (_, i) => { const a = i * Math.PI / 20, r = 30 + 9 * Math.sin(2 * a + q) + 7 * Math.sin(3 * a + 2 * q) + 4 * Math.cos(5 * a); return [r * Math.cos(a), r * Math.sin(a)]; })}], ["hand", {outer:[[0, 0], [70, 0], [78, 60], [80, 130], [66, 130], [62, 80], [58, 150], [44, 150], [42, 82], [36, 155], [22, 154], [24, 80], [12, 135], [0, 132], [6, 70], [-22, 95], [-30, 84], [-4, 40]]}]][q % 5]; strange = o[0]; part = Object.assign({holes:[]}, o[1]); }
      const im = photo(part, {rng:rng(j.seed * 7919 + q), table}), a = performance.now(), s = F.segment(im), b = performance.now(), r = F.match(kit.lib, s), c = performance.now(), cls = strange ? -1 : kit.lib.of(i).id, x = r.cands[0];
      parentPort.postMessage({k:j.k, v:j.v, part:strange || kit.m.parts[i].name, strange:!!strange, cls, rank:r.cands.findIndex(y => y.cls === cls), sure:r.sure, why:r.why, gap:r.gap || 0, q:r.q || 0, bad:r.bad || 0, px:r.px || 0, sep:r.sep || 0, z:x ? x.z : 0, tilt:x ? x.tilt : 0, tz:im.truth.z, tt:im.truth.tilt, tb:im.truth.table, real:im.truth.px, seed:j.seed * 7919 + q, i, seg:b - a, mat:c - b, prep:kit.ms, n:kit.lib.classes.length});
    }); });
  parentPort.close();
}else{
  load(); const kinds = arg.filter(a => !a.includes("=") && a !== "all" && a !== "calibrate"), all = arg.includes("all"), cal = arg.includes("calibrate"), list = models(kinds), seed = +opt("seed", cal ? 101 : 1), n = +opt("n", cal ? 1500 : 150), strangers = +opt("strangers", all || !kinds.length ? 30 : 0), table = opt("table"), jobs = [];
  /* the sample: first every kind once, then more models, always other parts */
  if(all) list.forEach(([k, f, v], i) => jobs.push({k, f, v, all:true, seed:seed * 1000 + i}));
  else{ const by = {}; list.forEach(m => (by[m[0]] = by[m[0]] || []).push(m)); const K = Object.keys(by), per = Math.max(1, Math.round(n / K.length)), mods = Math.max(1, Math.ceil(per / 6)); K.forEach((k, a) => { const M = by[k], c = Math.min(mods, M.length); for(let i = 0; i < c; i++){ const [, f, v] = M[(seed + i * Math.max(1, Math.floor(M.length / c))) % M.length]; jobs.push({k, f, v, n:Math.ceil(per / c), seed:seed * 1000 + a * 50 + i}); } }); }
  if(strangers){ const S = list.filter((_, i) => i % Math.max(1, Math.floor(list.length / 6)) === 0).slice(0, 6); S.forEach(([k, f, v], i) => jobs.push({k, f, v, n:Math.ceil(strangers / S.length), strange:true, seed:seed * 1000 + 900 + i})); }
  const T = Math.max(1, Math.min(2, +opt("threads", 2))), out = [], t0 = Date.now(), parts = Array.from({length:T}, () => []); jobs.forEach((j, i) => parts[i % T].push(j)); let left = T;
  parts.forEach(jobs => { const w = new Worker(__filename, {workerData:{jobs, table}, env:Object.assign({}, process.env, {ROOT})}); w.on("message", m => m.err ? console.log("! " + m.err) : out.push(m)); w.on("error", e => { console.log("!", e); process.exitCode = 1; }); w.on("exit", () => { if(!--left) report(); }); });
  const pc = (a, b) => b ? (a / b * 100).toFixed(1) + " %" : "–", med = (A, q) => { const s = A.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };
  function report(){
    if(opt("log")) fs.writeFileSync(opt("log"), JSON.stringify(out)); const P = out.filter(r => !r.strange), S = out.filter(r => r.strange), line = (nm, A) => { const t1 = A.filter(r => !r.rank).length, t3 = A.filter(r => r.rank >= 0 && r.rank < 3).length, su = A.filter(r => r.sure), w = su.filter(r => r.rank); console.log((nm + " ".repeat(12)).slice(0, 12), String(A.length).padStart(5), "photos · first", pc(t1, A.length).padStart(7), "· in three", pc(t3, A.length).padStart(7), "· sure", pc(su.length, A.length).padStart(7), "· sure but wrong", w.length, w.length ? "(" + pc(w.length, su.length) + " of the sure) " + w.slice(0, 4).map(r => r.v + "/" + r.part).join(", ") : ""); };
    [...new Set(P.map(r => r.k))].forEach(k => line(k, P.filter(r => r.k === k))); console.log("-".repeat(110)); [...new Set(P.map(r => r.tb))].forEach(k => line("on " + k, P.filter(r => r.tb === k))); console.log("-".repeat(110)); line("ALL", P);
    if(S.length) console.log("strangers", S.length, "(card, coin, spoon, blob, hand): taken for a part for sure", S.filter(r => r.sure).length, S.filter(r => r.sure).map(r => r.part + "→" + r.k).join(", "));
    const why = {}; P.filter(r => !r.sure).forEach(r => { why[r.why] = (why[r.why] || 0) + 1; }); console.log("not sure because:", JSON.stringify(why)); const ms = out.map(r => r.seg + r.mat); console.log("time a frame: usual", med(ms, .5).toFixed(0), "ms, slow", med(ms, .95).toFixed(0), "ms (outline", med(out.map(r => r.seg), .5).toFixed(0), "+ comparing", med(out.map(r => r.mat), .5).toFixed(0) + ") · shapes of a kit", med(out.map(r => r.prep), .5).toFixed(0), "ms ·", ((Date.now() - t0) / 1000).toFixed(0), "s in all");
    if(cal){ const row = [4, 8, 14, 20, 30, 45, 70]; console.log("\nsure but wrong / sure, by misfit q (down) and distance to the next shape (across)\n   q\\gap " + row.map(g => String(g).padStart(10)).join("")); for(const q of [.15, .2, .25, .3, .4, .6, .8, 1.1, 1.5]) console.log(String(q).padStart(8), row.map(g => { const A = out.filter(r => r.q < q && r.gap > g && r.px >= 55 && r.bad < .12 && r.why !== "none"); return (A.filter(r => r.rank).length + "/" + A.length).padStart(10); }).join("")); }
    const su = P.filter(r => r.sure), bad = su.filter(r => r.rank).length, first = P.filter(r => !r.rank).length / P.length, ok = P.length && bad <= Math.max(1, su.length * .01) && (P.length < 60 || first > .85); console.log(ok ? "ok" : "BAD: too many wrong answers"); process.exitCode = ok ? process.exitCode || 0 : 1;
  }
}
