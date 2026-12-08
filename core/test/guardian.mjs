/* Karlo Core: the Google guardian keeps a full copy; every core dies; a new core is born from the guardian alone.
   Run: node core/test/guardian.mjs   (Node 22+, ports 8791-8799; Google is imitated by test/gas-sim.mjs) */
import {spawn} from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {loadGuardian} from "./gas-sim.mjs";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-g-"));
const KEYS = {CORE_KEY:"test-core-key-" + Math.random(), TOKEN_KEY:"test-token-key-" + Math.random()};
const url = n => `http://127.0.0.1:${8790 + n}`, GURL = "http://127.0.0.1:8799/macros/s/test/exec", procs = {};
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function start(n, peers){
  procs[n] = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "pipe", "pipe"],
    env:{...process.env, ...KEYS, NODE_NAME:"core" + n, PORT:String(8790 + n), DATA_DIR:path.join(tmp, "c" + n), PEERS:peers.join(" "), ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600"}});
  procs[n].stderr.on("data", d => process.stderr.write(`[core${n}] ${d}`));
}
const stop = n => new Promise(r => { procs[n].on("exit", r); procs[n].kill("SIGKILL"); });
async function up(n){ for(let i = 0; i < 50; i++){ try{ if((await fetch(url(n) + "/core/health")).ok) return; }catch(e){} await sleep(100); } throw new Error("core" + n + " did not start"); }
const api = async (n, p, opt = {}, tok) => { const r = await fetch(url(n) + p, {method:opt.method || (opt.body ? "POST" : "GET"),
  headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}), body:opt.body ? JSON.stringify(opt.body) : undefined});
  return {status:r.status, j:await r.json().catch(() => null)}; };
const sync = n => fetch(url(n) + "/core/sync", {method:"POST", headers:{"x-core-key":KEYS.CORE_KEY}}).then(r => r.json());
const WEBP = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=";
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

let server = null;
try{
  console.log("1. Two living cores with a student, photos, reports and a star");
  start(1, [url(2)]); start(2, [url(1)]); await Promise.all([up(1), up(2)]);
  const j = await api(1, "/api/join", {body:{first:"Миша", contact:"040 123 4567", password:"secret1", consent:true}}), tok = j.j.token;
  await api(1, "/api/me", {body:{photo:WEBP, motto:"Делаю сам"}}, tok);
  const p1 = await api(1, "/api/posts", {body:{img:JPEG, title:"Ночник", day:"2026-12-08"}}, tok);
  const m = await api(2, "/api/join", {body:{first:"Карло", contact:"master@karlo.fi", password:"master1", consent:true}});
  await sync(1);
  await api(1, "/api/admin/star", {body:{uid:j.j.me.uid, note:"Ночник"}}, m.j.token);
  await sync(2);
  const p2 = await api(2, "/api/posts", {body:{img:WEBP, title:"Шкатулка"}}, tok);
  await sync(1); await sync(2);
  ok(p1.status === 200 && p2.status === 200, "data written on both cores");

  console.log("2. The guardian on Google Drive pulls everything");
  const G = loadGuardian(path.join(here, "..", "guardian", "guardian.gs"), {CORE_KEY:KEYS.CORE_KEY, PEERS:url(1) + " " + url(2), NODE_NAME:"google-guardian"});
  G.ctx.pull();
  const st = JSON.parse([...G.files.values()].find(f => f.name === "state.json").bytes);
  const heads = await Promise.all([1, 2].map(n => fetch(url(n) + "/core/health").then(r => r.json())));
  ok(st.seq === heads[0].seq, `the guardian holds every event (${st.seq}), no duplicates from the two cores`);
  ok(G.photoCount() === 2 && st.missing.length === 0, "the guardian holds both photos, each checked by its fingerprint");
  G.ctx.pull();
  ok(JSON.parse([...G.files.values()].find(f => f.name === "state.json").bytes).seq === st.seq, "running it again adds nothing");

  server = http.createServer((req, res) => {          /* the guardian as a web app */
    const u = new URL(req.url, GURL), pathInfo = u.pathname.replace("/macros/s/test/exec", "").replace(/^\/+/, "");
    const o = G.ctx.doGet({pathInfo, parameter:Object.fromEntries(u.searchParams)});
    res.writeHead(200, {"content-type":"application/json"}); res.end(o.text);
  }).listen(8799);
  const noKey = await (await fetch(GURL + "/core/pull?after=0")).json();
  ok(noKey.error === "core-key", "without the key the guardian shows nothing");

  console.log("3. Every core dies. A new core is born from the guardian alone");
  await stop(1); await stop(2);
  start(3, [GURL]); await up(3); const s3 = await sync(3);
  ok(!s3.sync[0].err, "core 3 pulled from the guardian" + (s3.sync[0].err ? ": " + s3.sync[0].err : ""));
  const lg = await api(3, "/api/login", {body:{contact:"+358401234567", password:"secret1"}});
  ok(lg.status === 200, "the student signs in on the newborn core with the same password");
  const me = await api(3, "/api/me", {}, lg.j.token);
  ok(me.j.posts.length === 2 && me.j.stars.length === 1 && me.j.me.motto === "Делаю сам", "the cabinet is whole: 2 reports, the star, the motto");
  const ph = await fetch(url(3) + "/api/img/" + me.j.me.photo + "?t=" + lg.j.token);
  ok(ph.ok && (await ph.arrayBuffer()).byteLength === 44, "the photos came back from Google Drive byte for byte");
  ok((await (await fetch(url(3) + "/core/verify", {headers:{"x-core-key":KEYS.CORE_KEY}})).json()).ok, "the new core's chain is intact");

  console.log("4. Someone changes a record on the Drive — a new core refuses it");
  const evFile = [...G.files.values()].find(f => /^events-/.test(f.name));
  const evs = JSON.parse(evFile.bytes); const acc = evs.find(e => e.type === "acc.new");
  const d = JSON.parse(acc.data); d.first = "Взломщик"; acc.data = JSON.stringify(d); evFile.bytes = Buffer.from(JSON.stringify(evs));
  start(4, [GURL]); await up(4); const s4 = await sync(4);
  ok(s4.sync[0].err && /bad event/.test(s4.sync[0].err), "core 4 stops at the changed record and does not take it");
  ok((await fetch(url(4) + "/core/health").then(r => r.json())).accounts === 0, "nothing false got in");
}catch(e){ console.error(e); fails++; }
for(const n in procs) procs[n].kill("SIGKILL");
if(server) server.close();
fs.rmSync(tmp, {recursive:true, force:true});
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
