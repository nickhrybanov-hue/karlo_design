/* Karlo_design — the drum machine (kd-beat.js): does it really play the song, can it be built?
     node tests/kits/beat.cjs [share, e.g. 2/4]     prints «!» for a fault
   1 the song: from the turning of the real discs (tables of the arms) it is heard back: every hammer falls exactly at its steps and nowhere else, every bar has the right pitch
   2 finger against disc on the real outlines in 1920 places: never cut into; the hammer always comes down far enough to strike by its swing
   3 the whole kit: KDFit in 49 poses over the round, edges, necks, slots, sheets, the guide */
const fs = require("fs"), vm = require("vm"), path = require("path"), R = path.join(__dirname, "../../assets/js/"), [part, of] = (process.argv.find(a => /^\d+\/\d+$/.test(a)) || "1/1").split("/").map(Number);
global.window = global.self = globalThis; global.document = {addEventListener(){}, querySelector:() => null, querySelectorAll:() => []};
[...fs.readFileSync(R + "kd-work.js", "utf8").match(/const FILES = \[(.*?)\]/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).concat("kd-glyphs.js", "kd-sheet.js", "kd-fit.js", "kd-tight.js", "kd-click.js", "kd-asm.js", "kd-plan-wheels.js", "kd-plan-kits.js", "kd-plan.js", "kd-inspect.js").forEach(f => vm.runInThisContext(fs.readFileSync(R + f, "utf8"), {filename:f}));
const K = STM.KINDS.beat, T = K.type, S = K.mel, B = K.beat;
/* every body with its own song; then every song on another body; thicknesses, lengths and beats go round */
const sets = [...T.map((type, i) => ({type, mel:KDBeat.TYPES[type].mel, beat:B[i % 4], ply:[3, 2.8, 3.2, 3, 2.9][i % 5], L:[88, 80, 92][i % 3]})), ...S.map((mel, i) => ({type:T[(i + 3) % 10], mel, beat:B[(i + 1) % 4], ply:[3.2, 3, 2.8][i % 3], L:[92, 88, 80][i % 3], text:mel === "own" ? "123456-654321" : ""}))];
const inP = (O, x, y) => { let c = false; for(let i = 0, j = O.length - 1; i < O.length; j = i++){ const a = O[i], b = O[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const far = (O, x, y) => Math.min(...O.map((a, i) => { const b = O[(i + 1) % O.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y); }));
let bad = 0; const all = sets.filter((_, i) => i % of === part - 1), one = process.argv[2] === "one";
(one ? all.slice(0, 1) : all).forEach(q => { const e = [], m = STM.build("beat", Object.assign(STM.defaults("beat"), q)), V = m.beat, G = KDBeat.G, by = n => m.parts.find(p => p.name === n);
  if(V.bad.length) e.push("no place for " + V.bad);
  const names = ["C", ...V.tones.map((_, i) => String(i + 1)), "A", "B"], reach = Math.hypot(G.X - G.P[0], 0);
  names.forEach((nm, i) => { const a = m.moves["h" + i].tab.a, N = a.length - 1, D = by("disc" + nm).outer.map(([x, y]) => [x, y - G.YB]), F = by("arm" + nm).outer, tip = F.filter(p => p[1] < 97 && Math.abs(p[0]) < 5);
    let cut = 0; for(let j = 0; j < N; j++){ const th = 2 * Math.PI * (N - j) / N, c = Math.cos(a[j]), s = Math.sin(a[j]); tip.forEach(([x, y]) => { const X = (x - G.P[0]) * c - (y - G.P[1]) * s + G.P[0], Y = (x - G.P[0]) * s + (y - G.P[1]) * c + G.P[1] - G.YB, u = X * Math.cos(th) - Y * Math.sin(th), v = X * Math.sin(th) + Y * Math.cos(th); if(Math.hypot(u, v) < 43.5 && inP(D, u, v)) cut = Math.max(cut, far(D, u, v)); }); }
    if(cut > .12) e.push(`finger ${nm} cuts into its disc by ${cut.toFixed(2)}`); if(!i) return;
    /* heard back: a fall of the head by more than 5 mm within a third of a step */
    const f = j => a[((N - j) % N + N) % N] * reach, w = Math.round(N / V.n / 2.2), heard = []; for(let j = 0; j < N; j++) if(f(j) - f(j + w) > 4.5 && !(f(j - 1) - f(j - 1 + w) > 4.5)) heard.push((j + w) / N * V.n);
    const want = V.hits[i].slice().sort((x, y) => x - y), got = heard.map(h => h - 1.0), off = got.map((g, k) => g - want[k]); if(got.length !== want.length || off.some(d => Math.abs(d - off[0]) > .15)) e.push(`hammer ${nm}: wanted ${want} heard ${got.map(g => g.toFixed(1))}`);
    const low = want.map(k => Math.min(...Array.from({length:Math.round(N / V.n)}, (_, j) => f(Math.round((k + 1) * N / V.n) + j)))), mx = Math.max(...low); if(mx > 3) e.push(`hammer ${nm} does not come down: ${mx.toFixed(1)} mm`); });
  V.tones.forEach((v, i) => { const o = by("bar" + (i + 1)).outer.map(p => p[0]), l = Math.max(...o) - Math.min(...o), s = 24 * Math.log2((q.L || 88) / l); if(Math.abs(s - v) > .02) e.push(`bar ${i + 1} sounds ${s.toFixed(2)}, not ${v}`); });
  const seen = new Set(), n = 49, sp = m.moves.crank.spin; for(let i = 0; i < n; i++){ const f = -(i / n + (i ? .0013 : 0)) * 2 * Math.PI / sp, ps = Object.fromEntries(Object.keys(m.moves).map(k => [k, f * m.moves[k].spin])); KDFit.check(m, i ? {poses:ps, only:KDFit.movers(m, ps), step:1.2} : {}).clashes.forEach(c => { const k = c.a + "/" + c.b; if(!seen.has(k)){ seen.add(k); e.push(`pose ${i}: ${k} ${JSON.stringify(c.at)}`); } }); }
  const d = KDInspect.edges(m).filter(x => x.d < 1.2), k = KDInspect.necks(m, 1.3); if(d.length) e.push("edge " + [...new Set(d.map(x => x.name + " " + x.t + (+x.d).toFixed(2)))].slice(0, 8)); if(k.length) e.push("thin " + [...new Set(k.map(x => x.name + " " + JSON.stringify(x).slice(0, 90)))].slice(0, 4));
  const tm = KDTight.tighten(m); if(tm.fit.loose.length) e.push("loose " + tm.fit.loose.slice(0, 6).map(x => x.a + ">" + x.b + " " + x.sq));
  const g = KDInspect.guide(m, KDPlan.plan(m, "ru")); if(g.length) e.push("guide " + g.slice(0, 6).map(x => x.t + x.s + ":" + x.ids.slice(0, 5).map(i => m.parts[i].name)));
  const lay = KDSheet.layout(m); if(lay.big) e.push("too big for the sheet"); if(e.length) bad++;
  console.log(e.length ? "!" : "ok", JSON.stringify(q), m.parts.length + " parts", (lay.sheets || lay).length + " sheets", V.tones.length + " bars " + V.len.map(l => l.toFixed(1)), [m.size.w, m.size.d, m.size.h].map(Math.round).join("x"), e.join("\n    ")); });
console.log(bad ? bad + " BAD of " + all.length : "all " + all.length + " good"); process.exitCode = bad ? 1 : 0;
