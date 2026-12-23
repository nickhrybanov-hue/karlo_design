/* Karlo Core: the sleeping lizard. Two cores keep a cabinet; a lizard falls asleep (encrypted snapshot);
   ALL cores are lost — alarm; a new ordinary core and a new Google core appear empty — the lizard wakes in both,
   the student signs in with the same password and sees the same photos; a new lizard falls asleep.
   A wrong key or a changed byte is refused. Run: node core/test/lizard.mjs   (Node 22+, ports 8821-8825, 8831) */
import {spawn, spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {unseal} from "../sleeper.mjs";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-liz-"));
const KEYS = {CORE_KEY:"test-core-key-" + Math.random(), TOKEN_KEY:"test-token-key-" + Math.random()}, LIZARD_KEY = "test-lizard-" + Math.random();
const N = n => `http://127.0.0.1:${8820 + n}`, G = `http://127.0.0.1:8831/macros/s/sim/exec`, procs = {};
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function core(n, peers){
  procs[n] = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "inherit"],
    env:{...process.env, ...KEYS, NODE_NAME:"core" + n, PORT:String(8820 + n), DATA_DIR:path.join(tmp, "c" + n), PEERS:peers.join(" "), ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600", LAUNCH:"2000-01-01T00:00:00Z"}});
}
async function google(){
  const f = path.join(tmp, "g.json"); fs.writeFileSync(f, JSON.stringify({...KEYS, NODE_NAME:"google-new", PEERS:"", ADMINS:"master@karlo.fi"}));
  procs.g = spawn(process.execPath, ["--no-warnings", path.join(here, "gas-sim.mjs"), "8831", f], {stdio:["ignore", "pipe", "inherit"]});
  await new Promise(r => procs.g.stdout.once("data", r));
}
const stop = k => new Promise(r => { procs[k].on("exit", r); procs[k].kill("SIGKILL"); });
const api = async (base, p, opt = {}, tok) => (await fetch(base + p, {method:opt.method || (opt.body ? "POST" : "GET"),
  headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}), body:opt.body ? JSON.stringify(opt.body) : undefined})).json();
const gget = async (p, tok) => (await fetch(G + p + (p.includes("?") ? "&" : "?") + "t=" + encodeURIComponent(tok || ""))).json();
const gpost = async (p, body) => (await fetch(G + p, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"}, body:JSON.stringify(body)})).json();
/* one run of the hourly cycle, as the GitHub workflow does it */
function cycle(cores, prev, out){
  const gout = path.join(tmp, "gh-" + Math.random());
  const r = spawnSync(process.execPath, ["--no-warnings", path.join(here, "..", "sleeper.mjs"), "cycle", "--prev", prev, "--out", out],
    {env:{...process.env, CORE_KEY:KEYS.CORE_KEY, LIZARD_KEY, CORES:cores.join(" "), CORES_ONLY:"1",   /* tests never talk to the live core */
       GITHUB_OUTPUT:gout}, encoding:"utf8"});
  const o = Object.fromEntries((fs.existsSync(gout) ? fs.readFileSync(gout, "utf8") : "").split("\n").filter(Boolean).map(l => l.split("=")));
  return {code:r.status, text:r.stdout + r.stderr, o};
}
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
const WEBP = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=";

try{
  console.log("1. Two cores keep a cabinet; the first lizard falls asleep");
  core(1, [N(2)]); core(2, [N(1)]); await sleep(1200);
  const j = await api(N(1), "/api/join", {body:{first:"Миша", last:"Иванов", contact:"040 123 4567", password:"secret1", consent:true}});
  const tok = j.token;
  await api(N(1), "/api/me", {body:{photo:WEBP, motto:"Делаю сам"}}, tok);
  const p1 = await api(N(1), "/api/posts", {body:{img:JPEG, title:"Ночник", day:"2026-12-08"}}, tok);
  ok(!!p1.id, "a student, a photo and a report on core 1");
  await fetch(N(2) + "/core/sync", {method:"POST", headers:{"x-core-key":KEYS.CORE_KEY}});
  const out1 = path.join(tmp, "out1"), c1 = cycle([N(1), N(2)], path.join(tmp, "none.bin"), out1);
  ok(c1.code === 0 && c1.o.snap === "1" && fs.existsSync(path.join(out1, "lizard.bin")), "a lizard fell asleep");
  const liz = unseal(fs.readFileSync(path.join(out1, "lizard.bin")), LIZARD_KEY);
  ok(liz.events.length >= 3 && Object.keys(liz.blobs).length === 2, `it holds the whole journal (${liz.events.length} records) and both photos`);
  ok(!fs.readFileSync(path.join(out1, "lizard.bin")).toString("latin1").includes("Миша") && !c1.text.includes(LIZARD_KEY), "the file is unreadable without the key, the key is never printed");
  const c1b = cycle([N(1), N(2)], path.join(out1, "lizard.bin"), path.join(tmp, "out1b"));
  ok(c1b.o.snap === undefined && !c1b.o.woke, "an hour later: everything alive, the fresh lizard keeps sleeping");

  console.log("2. Every core is lost");
  await stop(1); await stop(2);
  const out2 = path.join(tmp, "out2"), c2 = cycle([N(1), N(2)], path.join(out1, "lizard.bin"), out2);
  ok(c2.o.dead === "1" && fs.existsSync(path.join(out2, "alarm.md")) && !fs.existsSync(path.join(out2, "lizard.bin")), "alarm raised, the sleeping lizard is kept as it is");

  console.log("3. Two new empty cores appear — the lizard wakes in both, a new one falls asleep");
  core(3, []); await google(); await sleep(1200);
  const out3 = path.join(tmp, "out3"), c3 = cycle([N(1), N(2), N(3), G], path.join(out1, "lizard.bin"), out3);
  ok(c3.o.woke === "2" && c3.o.snap === "1", "the lizard woke in the ordinary core and the Google core; a new lizard fell asleep");
  const l3 = await api(N(3), "/api/login", {body:{contact:"0401234567", password:"secret1"}});
  const me3 = await api(N(3), "/api/me", {}, l3.token);
  ok(me3.me && me3.me.motto === "Делаю сам" && me3.posts.length === 1, "on the new core: the same password, the same cabinet");
  const pic = await (await fetch(N(3) + "/api/img/" + me3.posts[0].img, {headers:{authorization:"Bearer " + l3.token}})).arrayBuffer();
  ok(pic.byteLength > 0, "and the report photo");
  const lg = await gpost("/api/login", {contact:"+358401234567", password:"secret1"});
  const meG = await gget("/api/me", lg.token);
  ok(meG.me && meG.posts.length === 1 && (await gget("/api/img/" + meG.posts[0].img, lg.token)).b64, "on the new Google core too, with photos");
  const again = cycle([N(3), G], path.join(out3, "lizard.bin"), path.join(tmp, "out3b"));
  ok(!again.o.woke, "the next hour: nothing to wake, the cores are whole");

  console.log("4. By hand, on the master's computer");
  core(4, []); await sleep(1000);
  const w = spawnSync(process.execPath, ["--no-warnings", path.join(here, "..", "sleeper.mjs"), "wake", "--file", path.join(out3, "lizard.bin"), "--to", N(4)],
    {env:{...process.env, CORE_KEY:KEYS.CORE_KEY, LIZARD_KEY}, encoding:"utf8"});
  const l4 = await api(N(4), "/api/login", {body:{contact:"+358 40 123 4567", password:"secret1"}});
  ok(w.status === 0 && !!l4.token, "`sleeper.mjs wake` pours the lizard into a core on the computer");

  console.log("5. Guards");
  let bad = ""; try{ unseal(fs.readFileSync(path.join(out3, "lizard.bin")), "wrong"); }catch(e){ bad = e.message; }
  ok(/wrong LIZARD_KEY/.test(bad), "a wrong key opens nothing");
  const buf = fs.readFileSync(path.join(out3, "lizard.bin")); buf[buf.length - 5] ^= 1; bad = "";
  try{ unseal(buf, LIZARD_KEY); }catch(e){ bad = e.message; }
  ok(/changed/.test(bad), "one changed byte — the lizard is refused");
  const forged = {...liz.events[0], data:liz.events[0].data.replace("Миша", "Взломщик")};
  const r = await (await fetch(N(3) + "/core/import", {method:"POST", headers:{"content-type":"application/json", "x-core-key":KEYS.CORE_KEY}, body:JSON.stringify({events:[forged]})})).json();
  ok(r.error === "bad-event", "a core refuses a changed record poured into it");
  const nokey = await (await fetch(N(3) + "/core/import", {method:"POST", headers:{"content-type":"application/json"}, body:"{}"})).json();
  ok(nokey.error === "core-key", "without the cores' key no one pours anything");
}catch(e){ console.error(e); fails++; }
for(const p of Object.values(procs)) p.kill("SIGKILL");
fs.rmSync(tmp, {recursive:true, force:true});
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
