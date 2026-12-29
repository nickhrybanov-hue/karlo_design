/* Karlo Core: from which level a piece may be taken (owner, Dec 25 2026: tank from 5, rides from 3, the master sets the rest by hand).
   The same questions to the normal core and to the Google core. Run: node core/test/levels.mjs (ports 8813, 8822) */
import {spawn} from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import {levelOf, needOf} from "../app.mjs";
const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-levels-"));
const KEYS = {WORK_RULE:"off", CORE_KEY:"k" + Math.random(), TOKEN_KEY:"t" + Math.random()}, U = "http://127.0.0.1:8813", G = "http://127.0.0.1:8822/macros/s/sim/exec", procs = [];
let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if(!c) fails++; }, sleep = ms => new Promise(r => setTimeout(r, ms));
/* the numbers of the site and of both cores are the same */
const cfg = fs.readFileSync(path.join(here, "../../assets/js/kd-student-config.js"), "utf8"), W = {}; new Function("window", cfg)(W); const C = W.KD_STUDENT_CFG;
const gs = fs.readFileSync(path.join(here, "../google/core.gs"), "utf8"), app = fs.readFileSync(path.join(here, "../app.mjs"), "utf8");
const arr = s => JSON.stringify(Function("return " + s)()), a1 = /const LEVEL_STARS = (\[.*?\]), NEED = (\{.*?\})/.exec(app), g1 = /var LEVEL_STARS_ = (\[.*?\]), NEED_ = (\{.*?\})/.exec(gs);
const S = JSON.stringify(C.levels.map(l => l.stars)), N = JSON.stringify(C.need);
ok(arr(a1[1]) === S && arr(g1[1]) === S && arr("(" + a1[2] + ")") === N && arr("(" + g1[2] + ")") === N, "levels and first levels: site = core = Google core");
ok([0, 6, 7, 15, 16, 26, 27, 39, 40, 55, 99].map(levelOf).join() === "1,1,2,2,3,3,4,4,5,5,5" && needOf("car") === 1 && needOf("tank") === 5 && needOf("tank", 2) === 2 && needOf("toString") === 1, "stars → level");
const kit = k => ({name:"x", kind:k, design:{go:"kit", kind:k, params:{}}, status:"parent", created:1});
async function round(title, api){
  console.log(title);
  const A = await api("/api/join", {first:"Миша", contact:"m@karlo.fi", password:"secret1", consent:true}), M = await api("/api/join", {first:"Карло", contact:"master@karlo.fi", password:"master1", consent:true});
  const put = (id, w, t = A.token) => api("/api/works/" + id, w, t, "PUT"), stars = n => api("/api/admin/stars", {uid:A.me.uid, count:n}, M.token), set = (k, v) => api("/api/admin/site", {set:[{k, v}]}, M.token);
  ok((await put("car1", kit("car"))).work, "level 1: a car is saved");
  ok((await put("tank1", kit("tank"))).error === "level" && (await put("park1", kit("park"))).error === "level", "level 1: tank and rides are refused");
  ok((await put("sly1", Object.assign(kit("tank"), {kind:"car"}))).error === "level", "a tank that calls itself a car is refused");
  ok((await put("car1", kit("tank"))).error === "level", "a saved car cannot be turned into a tank");
  await stars(15); ok((await put("park1", kit("park"))).error === "level", "15 stars (level 2): rides are refused");
  await stars(16); ok((await put("park1", kit("park"))).work && (await put("tank1", kit("tank"))).error === "level", "16 stars (level 3): rides yes, tank no");
  await stars(39); ok((await put("tank1", kit("tank"))).error === "level", "39 stars (level 4): tank no");
  await stars(40); ok((await put("tank1", kit("tank"))).work, "40 stars (level 5): tank yes");
  await stars(0); ok((await put("tank1", Object.assign(kit("tank"), {status:"task", paid:5}))).work, "a work taken before goes on after the stars change");
  await set("level:car", 2); ok((await put("car2", kit("car"))).error === "level", "the master sets the car to level 2: refused at level 1");
  await set("level:box", 2); ok((await put("box1", {name:"x", kind:"chest", design:{go:"box", s:{}}, status:"parent"})).error === "level", "the chest follows the box");
  await set("level:tank", 1); ok((await put("tank2", kit("tank"))).work, "the master opens the tank for everyone");
  ok((await put("tank9", kit("park"), M.token)).work, "the master himself is never held");
  ok((await api("/api/admin/site", {set:[{k:"level:tank", v:1}]}, A.token)).error, "a student cannot change the levels");
}
try{
  procs.push(spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "inherit"], env:{...process.env, ...KEYS, NODE_NAME:"core1", PORT:"8813", DATA_DIR:path.join(tmp, "c"), PEERS:"", ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600", LAUNCH:"2000-01-01T00:00:00Z"}}));
  for(let i = 0; i < 50; i++){ try{ if((await fetch(U + "/core/health")).ok) break; }catch(e){} await sleep(100); }
  await round("Normal core", async (p, b, t, m) => (await fetch(U + p, {method:m || "POST", headers:Object.assign({"content-type":"application/json"}, t ? {authorization:"Bearer " + t} : {}), body:JSON.stringify(b)})).json());
  const f = path.join(tmp, "g.json"); fs.writeFileSync(f, JSON.stringify({...KEYS, NODE_NAME:"google1", PEERS:"", ADMINS:"master@karlo.fi"}));
  const g = spawn(process.execPath, ["--no-warnings", path.join(here, "gas-sim.mjs"), "8822", f], {stdio:["ignore", "pipe", "inherit"]}); procs.push(g); await new Promise(r => g.stdout.once("data", r));
  await round("Google core", async (p, b, t) => (await fetch(G + p, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"}, body:JSON.stringify({...b, t})})).json());
}catch(e){ console.error(e); fails++; }
procs.forEach(p => p.kill()); fs.rmSync(tmp, {recursive:true, force:true});
console.log(fails ? fails + " FAILED" : "all ok"); process.exit(fails ? 1 : 0);
