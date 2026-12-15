/* Karlo Core: three cores, one dies, a new one is born — everything must stay the same everywhere.
   Run: node core/test/cluster.mjs   (needs Node 22+, uses temporary folders, ports 8791-8794) */
import {spawn} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-core-"));
const KEYS = {CORE_KEY:"test-core-key-" + Math.random(), TOKEN_KEY:"test-token-key-" + Math.random()};
const url = n => `http://127.0.0.1:${8790 + n}`, procs = {};
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function start(n, peers){
  procs[n] = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "pipe", "pipe"],
    env:{...process.env, ...KEYS, NODE_NAME:"core" + n, PORT:String(8790 + n), DATA_DIR:path.join(tmp, "c" + n), PEERS:peers.map(url).join(" "),
      ADMINS:"master@karlo.fi", SYNC_SECONDS:"5", LAUNCH:"2000-01-01T00:00:00Z"}});
  procs[n].stderr.on("data", d => process.stderr.write(`[core${n}] ${d}`));
}
const stop = n => new Promise(r => { procs[n].on("exit", r); procs[n].kill("SIGKILL"); });
async function up(n){ for(let i = 0; i < 50; i++){ try{ if((await fetch(url(n) + "/core/health")).ok) return; }catch(e){} await sleep(100); } throw new Error("core" + n + " did not start"); }
const api = async (n, p, opt = {}, tok) => { const r = await fetch(url(n) + p, {method:opt.method || (opt.body ? "POST" : "GET"),
  headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}), body:opt.body ? JSON.stringify(opt.body) : undefined});
  return {status:r.status, j:await r.json().catch(() => null)}; };
const sync = n => fetch(url(n) + "/core/sync", {method:"POST", headers:{"x-core-key":KEYS.CORE_KEY}}).then(r => r.json());
const health = async n => (await fetch(url(n) + "/core/health")).json();
const verify = async n => (await fetch(url(n) + "/core/verify", {headers:{"x-core-key":KEYS.CORE_KEY}})).json();
/* a real tiny WebP (1x1) and JPEG */
const WEBP = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=";
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

try{
  console.log("1. Three cores, each knows the others");
  start(1, [2, 3]); start(2, [1, 3]); start(3, [1, 2]); await Promise.all([up(1), up(2), up(3)]);
  const j = await api(1, "/api/join", {body:{first:"Миша", last:"Иванов", contact:"040 123 4567", password:"secret1", consent:true}});
  ok(j.status === 200 && j.j.token, "a student signs up on core 1");
  const tok = j.j.token;
  ok((await api(1, "/api/me", {body:{photo:WEBP, motto:"Делаю сам"}}, tok)).status === 200, "photo and motto saved");
  const p1 = await api(1, "/api/posts", {body:{img:JPEG, title:"Ночник", text:"Получилось!", day:"2026-12-08"}}, tok);
  ok(p1.status === 200, "a class report published");
  ok((await api(1, "/api/posts", {body:{img:"data:image/jpeg;base64,PHNjcmlwdD4=", title:"x"}}, tok)).status === 400, "a fake picture is refused");
  ok((await api(1, "/api/join", {body:{first:"Тот же", contact:"+358401234567", password:"secret1", consent:true}})).status === 409, "the same phone written another way cannot sign up twice");
  const m = await api(1, "/api/join", {body:{first:"Карло", contact:"master@karlo.fi", password:"master1", consent:true}});
  ok(m.j.me.admin === true, "the master is recognised");
  ok((await api(1, "/api/admin/star", {body:{uid:j.j.me.uid, note:"Ночник"}}, tok)).status === 403, "a student cannot give himself a star");
  ok((await api(1, "/api/admin/star", {body:{uid:j.j.me.uid, note:"Ночник"}}, m.j.token)).status === 200, "the master gives a star");

  await sync(2); await sync(3);
  const h = await Promise.all([1, 2, 3].map(health));
  ok(h[1].accounts === 2 && h[2].accounts === 2, "cores 2 and 3 have both accounts");
  const on2 = await api(2, "/api/me", {}, tok);
  ok(on2.status === 200 && on2.j.posts.length === 1 && on2.j.stars.length === 1 && on2.j.me.motto === "Делаю сам", "core 2 knows the student — the same token works there");
  const img = await fetch(url(3) + "/api/img/" + on2.j.posts[0].img + "?t=" + tok);
  ok(img.ok && (await img.arrayBuffer()).byteLength > 100, "the photo was copied to core 3");
  const other = await api(1, "/api/join", {body:{first:"Оля", contact:"olya@karlo.fi", password:"secret2", consent:true}});
  ok((await fetch(url(1) + "/api/img/" + on2.j.posts[0].img + "?t=" + other.j.token)).status === 403, "another student cannot open someone's photo");

  const fresh = await api(1, "/api/join", {body:{first:"Новый", contact:"new@karlo.fi", password:"secret9", consent:true}});
  const ny = await api(2, "/api/me", {}, fresh.j.token);
  ok(ny.status === 503 && ny.j.error === "not-yet", "a core that has not caught up says «not yet» (the site asks another) instead of signing out");

  console.log("2. Core 1 dies");
  await stop(1);
  ok((await api(2, "/api/login", {body:{contact:"+358 40 123 4567", password:"secret1"}})).status === 200, "the student signs in on core 2");
  const p2 = await api(2, "/api/posts", {body:{img:WEBP, title:"Шкатулка", day:"2026-12-09"}}, tok);
  ok(p2.status === 200, "and keeps working: a new report on core 2");
  ok((await api(3, "/api/posts/" + p1.j.id, {method:"DELETE"}, tok)).status === 200, "a report deleted on core 3 at the same time");

  console.log("3. A new core 4 is born empty and learns everything from the living ones");
  start(4, [2, 3]); await up(4); await sync(4);
  const on4 = await api(4, "/api/me", {}, tok);
  ok(on4.status === 200, "core 4 knows the student");
  ok(on4.j && on4.j.posts.length === 1 && on4.j.posts[0].title === "Шкатулка", "core 4 has the new report and knows the old one was deleted");
  const img4 = await fetch(url(4) + "/api/img/" + on4.j.posts[0].img + "?t=" + tok);
  ok(img4.ok, "core 4 has the photos");

  console.log("4. Core 1 comes back after being away and catches up");
  start(1, [2, 3, 4]); await up(1); await sync(1); await sync(2); await sync(3); await sync(4);
  const all = await Promise.all([1, 2, 3, 4].map(n => api(n, "/api/me", {}, tok)));
  const sig = r => JSON.stringify([r.j.me.motto, r.j.posts.map(p => p.id), r.j.stars.map(s => s.id)]);
  ok(all.every(r => r.status === 200 && sig(r) === sig(all[0])), "all four cores show exactly the same cabinet");
  const v = await Promise.all([1, 2, 3, 4].map(verify));
  ok(v.every(x => x.ok), "every core's journal chain is unbroken (" + v.map(x => x.events).join("/") + " events)");
  const bad = await fetch(url(2) + "/core/pull?after=0", {headers:{"x-core-key":"wrong"}});
  ok(bad.status === 403, "a stranger cannot read the journal");
}catch(e){ console.error(e); fails++; }
for(const n in procs) procs[n].kill("SIGKILL");
fs.rmSync(tmp, {recursive:true, force:true});
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
