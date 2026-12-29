/* Karlo Core: one piece at a time, one a week (owner, Dec 30 2026).
   The same questions to the normal core and to the Google core. Run: node core/test/week.mjs (ports 8814, 8823) */
import {spawn} from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-week-"));
const KEYS = {CORE_KEY:"k" + Math.random(), TOKEN_KEY:"t" + Math.random()}, U = "http://127.0.0.1:8814", G = "http://127.0.0.1:8823/macros/s/sim/exec", procs = [];
let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if(!c) fails++; }, sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = 864e5, car = (o = {}) => Object.assign({name:"x", kind:"car", design:{go:"kit", kind:"car", params:{}}, status:"parent", created:Date.now()}, o);
async function round(title, api){
  console.log(title);
  const A = await api("/api/join", {first:"Миша", contact:"m@karlo.fi", password:"secret1", consent:true}), M = await api("/api/join", {first:"Карло", contact:"master@karlo.fi", password:"master1", consent:true});
  const put = (id, w, t = A.token) => api("/api/works/" + id, w, t, "PUT"), del = id => api("/api/works/" + id + (/Google/.test(title) ? "/delete" : ""), {}, A.token, "DELETE");
  ok((await put("aaa1", car())).work, "the first piece is saved");
  ok((await put("aaa2", car())).error === "unfinished", "a second one is refused: the first waits for the parent");
  ok((await put("aaa1", {name:"y", design:{go:"kit", kind:"moto", params:{}}, kind:"moto"})).work, "the first one may still be changed");
  await del("aaa1"); ok((await put("aaa3", car())).work, "a removed piece does not count: another may be chosen at once");
  ok((await put("aaa3", {status:"task", paid:Date.now()})).work && (await put("aaa4", car())).error === "unfinished", "paid, not made yet: refused");
  ok((await put("aaa3", {hidden:true})).work && (await put("aaa4", car())).error === "unfinished", "taken off the cabinet, not made: refused");
  ok((await put("aaa3", {status:"done", hidden:false})).work && (await put("aaa4", car())).error === "week", "made, but chosen today: one a week");
  ok((await put("aaa3", {created:Date.now() - 5 * DAY})).work && (await put("aaa4", car())).error === "week", "five days later: not yet");
  await put("aaa3", {created:Date.now() - 7 * DAY + 36e5}); ok((await put("aaa4", car())).work, "a week later, an hour earlier in the day: yes");
  ok((await put("aaa3", {status:"parent"})).error === "unfinished", "a finished work cannot be opened again beside another one");
  ok((await put("mmm1", car(), M.token)).work && (await put("mmm2", car(), M.token)).work, "the master himself is never held");
}
try{
  procs.push(spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "inherit"], env:{...process.env, ...KEYS, NODE_NAME:"core1", PORT:"8814", DATA_DIR:path.join(tmp, "c"), PEERS:"", ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600", LAUNCH:"2000-01-01T00:00:00Z"}}));
  for(let i = 0; i < 50; i++){ try{ if((await fetch(U + "/core/health")).ok) break; }catch(e){} await sleep(100); }
  await round("Normal core", async (p, b, t, m) => (await fetch(U + p, {method:m || "POST", headers:Object.assign({"content-type":"application/json"}, t ? {authorization:"Bearer " + t} : {}), body:JSON.stringify(b)})).json());
  const f = path.join(tmp, "g.json"); fs.writeFileSync(f, JSON.stringify({...KEYS, NODE_NAME:"google1", PEERS:"", ADMINS:"master@karlo.fi"}));
  const g = spawn(process.execPath, ["--no-warnings", path.join(here, "gas-sim.mjs"), "8823", f], {stdio:["ignore", "pipe", "inherit"]}); procs.push(g); await new Promise(r => g.stdout.once("data", r));
  await round("Google core", async (p, b, t) => (await fetch(G + p, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"}, body:JSON.stringify({...b, t})})).json());
}catch(e){ console.error(e); fails++; }
procs.forEach(p => p.kill()); fs.rmSync(tmp, {recursive:true, force:true});
console.log(fails ? fails + " FAILED" : "all ok"); process.exit(fails ? 1 : 0);
