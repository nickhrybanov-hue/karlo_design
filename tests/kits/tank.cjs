/* Karlo_design — the tanks (kd-tank.js) in every size and with every setting: parts that go into each other (also with the turret turned, the gun up and the tracks running),
   holes at an edge, sheets.   node tests/kits/tank.cjs [part 1|2|3] [share, e.g. 2/4]   (they can run at the same time; the left track is the mirror image of the right one, so only the right one is turned) */
const fs = require("fs"), vm = require("vm"), path = require("path"), R = path.join(__dirname, "../../assets/js/"), only = +process.argv[2] || 0, [part, of] = (process.argv[3] || "1/1").split("/").map(Number);
global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
["vendor/polygon-clipping.umd.min.js", "studio-models.js", "studio-kits.js", "design-geo.js", "kd-track.js", "kd-tank.js", "kd-glyphs.js", "kd-sheet.js", "kd-fit.js", "kd-tight.js", "kd-asm.js", "kd-plan.js", "kd-inspect.js"].forEach(f => vm.runInThisContext(fs.readFileSync(R + f, "utf8"), {filename:f}));
const T = STM.KINDS.tank.type, all = [220, 240, 260, 280], sets = [
  ...T.flatMap(type => all.map(L => [1, {type, L}])),
  ...T.flatMap(type => [220, 280].map(L => [2, {type, L, guns:"2", skirt:"on", brake:"on", boxes:"on", cup:"on", gun:130}])), ...T.map(type => [2, {type, L:220, guns:"1", skirt:"off", brake:"off", boxes:"on", cup:"off", gun:60, rw:"3"}]),
  ...T.map(type => [3, {type, L:240, guns:"2", gun:60, elev:16, aim:60}]), ...[2.8, 3.15, 3.3].flatMap(ply => T.map(type => [3, {type, L:260, ply}]))];
/* the turret all the way round, the gun up in both notches */
const AIM = [[0, .1396], [0, .2793], [.5, 0], [1, .2793], [1.57, 0], [2.4, 0], [3.1416, 0], [-1.2, 0]].map(([a, b]) => ({tur:a, gun:b}));
let bad = 0, n = 0; sets.filter(s => !only || s[0] === only).filter((s, i) => i % of === part - 1).forEach(([, q]) => { n++; const e = []; let m; try{ m = STM.build("tank", Object.assign(STM.defaults("tank"), q)); }catch(x){ console.log("!", JSON.stringify(q), x.message); bad++; return; }
  const f = {clashes:KDFit.phases(m, 3).map(ps => Object.fromEntries(Object.entries(ps).filter(([k]) => !/^(c\d+|w\w+|crank|idler)L$/.test(k)))).concat(AIM).flatMap(ps => KDFit.check(m, {poses:ps, only:KDFit.movers(m, ps)}).clashes)}, d = KDInspect.edges(m), s = KDSheet.count(m); if(f.clashes.length) e.push(f.clashes.length + " clashes " + f.clashes.slice(0, 3).map(c => c.a + "/" + c.b)); if(d.length) e.push("edge " + d.slice(0, 3).map(x => x.name + " " + (+x.d).toFixed(2))); if(s > 8) e.push(s + " sheets");
  if(e.length){ bad++; console.log("!", JSON.stringify(q), e.join("; ")); } });
console.log(bad ? bad + " BAD of " + n : "all " + n + " good"); process.exitCode = bad ? 1 : 0;
