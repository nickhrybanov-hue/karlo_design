/* Karlo Core: four Google cores (four Google accounts) and one ordinary core keep the same cabinets.
   Two Google accounts are lost — a new Google core is born from the others. A changed record is refused.
   Run: node core/test/google.mjs   (Node 22+, ports 8791, 8801-8806; Google is imitated by test/gas-sim.mjs) */
import {spawn} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-gg-"));
const KEYS = {CORE_KEY:"test-core-key-" + Math.random(), TOKEN_KEY:"test-token-key-" + Math.random()};
const G = n => `http://127.0.0.1:${8800 + n}/macros/s/sim/exec`, NODE = "http://127.0.0.1:8791", procs = {};
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function google(n, peers){
  const f = path.join(tmp, `g${n}.json`);
  fs.writeFileSync(f, JSON.stringify({...KEYS, NODE_NAME:"google" + n, PEERS:peers.join(" "), ADMINS:"master@karlo.fi"}));
  procs["g" + n] = spawn(process.execPath, ["--no-warnings", path.join(here, "gas-sim.mjs"), String(8800 + n), f], {stdio:["ignore", "pipe", "inherit"]});
  await new Promise(r => procs["g" + n].stdout.once("data", r));
}
function nodeCore(peers){
  procs.n = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "inherit"],
    env:{...process.env, ...KEYS, NODE_NAME:"node1", PORT:"8791", DATA_DIR:path.join(tmp, "n1"), PEERS:peers.join(" "), ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600", LAUNCH:"2000-01-01T00:00:00Z"}});
}
const stop = k => new Promise(r => { procs[k].on("exit", r); procs[k].kill("SIGKILL"); });
/* talking to a Google core the way the site does: token in the address or the body, errors in JSON */
const gget = async (n, p, tok) => (await fetch(G(n) + p + (p.includes("?") ? "&" : "?") + "t=" + encodeURIComponent(tok || ""))).json();
const gpost = async (n, p, body, tok) => (await fetch(G(n) + p, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"}, body:JSON.stringify({...body, t:tok})})).json();
const napi = async (p, opt = {}, tok) => { const r = await fetch(NODE + p, {method:opt.method || (opt.body ? "POST" : "GET"),
  headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}), body:opt.body ? JSON.stringify(opt.body) : undefined}); return r.json(); };
const gsync = n => fetch(`http://127.0.0.1:${8800 + n}/__sync`).then(r => r.json());
const nsync = () => fetch(NODE + "/core/sync", {method:"POST", headers:{"x-core-key":KEYS.CORE_KEY}}).then(r => r.json());
const k = "k=" + encodeURIComponent(KEYS.CORE_KEY);
const WEBP = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=";
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

try{
  console.log("1. Four Google accounts, each with a live core, plus one ordinary core");
  const all = [1, 2, 3, 4];
  for(const n of all) await google(n, all.filter(x => x !== n).map(G).concat(NODE));
  nodeCore(all.map(G)); await sleep(1200);
  const j = await gpost(1, "/api/join", {first:"Миша", last:"Иванов", contact:"040 123 4567", password:"secret1", consent:true});
  ok(j.token && j.me.first === "Миша", "a student signs up on Google core 1");
  const tok = j.token;
  ok((await gpost(1, "/api/me", {photo:WEBP, motto:"Делаю сам"}, tok)).ok, "photo and motto saved on Google");
  const p1 = await gpost(1, "/api/posts", {img:JPEG, title:"Ночник", day:"2026-12-08"}, tok);
  ok(!!p1.id, "a class report published on Google");
  ok((await gpost(1, "/api/posts", {img:"data:image/jpeg;base64,PHNjcmlwdD4=", title:"x"}, tok)).error === "photo", "a fake picture is refused");
  ok((await gpost(1, "/api/join", {first:"Тот же", contact:"+358401234567", password:"x123456", consent:true})).error === "exists", "the same phone cannot sign up twice");

  console.log("2. The cores pull from each other");
  for(const n of [2, 3, 4]) await gsync(n);
  await nsync();
  const lg = await gpost(3, "/api/login", {contact:"+358 40 123 4567", password:"secret1"});
  ok(!!lg.token, "the student signs in on Google core 3 with the same password");
  const onNode = await napi("/api/me", {}, tok);
  ok(onNode.posts && onNode.posts.length === 1 && onNode.me.motto === "Делаю сам", "a sign-in made on Google works on the ordinary core and vice versa");
  const nl = await napi("/api/login", {body:{contact:"0401234567", password:"secret1"}});
  ok(!!nl.token, "the password hashed on Google is accepted by the ordinary core");
  const m = await napi("/api/join", {body:{first:"Карло", contact:"master@karlo.fi", password:"master1", consent:true}});
  await napi("/api/admin/star", {body:{uid:j.me.uid, note:"Ночник"}}, m.token);
  const p2 = await napi("/api/posts", {body:{img:WEBP, title:"Шкатулка"}}, tok);
  ok(!!p2.id, "a report and a star written on the ordinary core");
  for(const n of all) await gsync(n);
  await nsync();
  const del = await gpost(2, "/api/posts/" + p1.id + "/delete", {}, tok);
  ok(del.ok, "a report deleted on Google core 2");
  for(const n of all) await gsync(n);
  await nsync();
  const views = await Promise.all(all.map(n => gget(n, "/api/me", tok)).concat(napi("/api/me", {}, tok)));
  const sig = v => JSON.stringify([v.me && v.me.motto, (v.posts || []).map(p => p.id), (v.stars || []).map(s => s.id)]);
  ok(views.every(v => sig(v) === sig(views[0])) && views[0].posts.length === 1 && views[0].stars.length === 1, "all five cores show exactly the same cabinet");
  const pic = await gget(4, "/api/img/" + views[0].posts[0].img, tok);
  ok(pic.b64 && Buffer.from(pic.b64, "base64").length === 44, "the photo written on the ordinary core is on Google core 4");
  const other = await gpost(4, "/api/join", {first:"Оля", contact:"olya@karlo.fi", password:"secret2", consent:true});
  ok((await gget(4, "/api/img/" + views[0].posts[0].img, other.token)).error === "forbidden", "another student cannot open someone's photo");
  const ver = await Promise.all(all.map(n => fetch(G(n) + "/core/verify?" + k).then(r => r.json())));
  ok(ver.every(v => v.ok), "every Google core's journal chain is intact (" + ver.map(v => v.events).join("/") + ")");
  ok((await gget(1, "/core/pull?after=0")).error === "core-key", "without the key no one reads the journal");

  console.log("3. Two Google accounts are lost. A new Google core is born from the others");
  await stop("g1"); await stop("g2");
  await google(5, [G(3), G(4)]); await gsync(5);
  const v5 = await gget(5, "/api/me", tok);
  ok(sig(v5) === sig(views[0]), "the new Google core 5 has the whole cabinet");
  ok(Buffer.from((await gget(5, "/api/img/" + v5.posts[0].img, tok)).b64 || "", "base64").length === 44, "and the photos");
  ok(!!(await gpost(5, "/api/login", {contact:"master@karlo.fi", password:"master1"})).token, "the master signs in there too");

  console.log("4. Someone changes a record in a Google Sheet — a new core refuses it");
  await fetch("http://127.0.0.1:8803/__sheet", {method:"POST", body:JSON.stringify({row:1, col:5, value:JSON.stringify({uid:"x", first:"Взломщик"})})});
  await google(6, [G(3)]); const s6 = await gsync(6);
  ok(s6[0] && /bad event/.test(s6[0].err || ""), "core 6 stops at the changed record");
  ok((await gget(3, "/core/verify?" + k)).ok === false, "and core 3 itself sees its journal was touched");
}catch(e){ console.error(e); fails++; }
for(const p of Object.values(procs)) p.kill("SIGKILL");
fs.rmSync(tmp, {recursive:true, force:true});
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
