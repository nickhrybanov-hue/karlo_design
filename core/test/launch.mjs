/* Karlo Core: the start of «My workshop». An account made from WAIT_FROM on may sign in and look, but every change is
   refused until LAUNCH; older accounts and the master are not held; an account made through the banner's QR code
   (src «banner») gets one gift star, once. Run: node core/test/launch.mjs   (Node 22+, port 8841) */
import {spawn} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-launch-"));
let fails = 0, proc = null;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const U = "http://127.0.0.1:8841";
async function start(env){
  if(proc){ proc.kill(); await sleep(300); }
  proc = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "inherit"],
    env:{...process.env, CORE_KEY:"k", TOKEN_KEY:"t", NODE_NAME:"launch", PORT:"8841", DATA_DIR:path.join(tmp, "c"), ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600", ...env}});
  for(let i = 0; i < 50; i++){ try{ if((await fetch(U + "/core/health")).ok) return; }catch(e){} await sleep(100); }
  throw new Error("core did not start");
}
const api = async (p, opt = {}, tok) => { const r = await fetch(U + p, {method:opt.method || (opt.body ? "POST" : "GET"),
  headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}), body:opt.body ? JSON.stringify(opt.body) : undefined});
  return {status:r.status, j:await r.json().catch(() => null)}; };
const join = (contact, extra = {}) => api("/api/join", {body:Object.assign({first:"Kid", contact, password:"secret1", consent:true}, extra)});
const day = 864e5, iso = t => new Date(t).toISOString();

try{
  const now = Date.now();
  console.log("1. Before the launch: an old account, the master, a new account, a banner account");
  /* «old» accounts are made first, then WAIT_FROM is set to the moment after them */
  await start({WAIT_FROM:iso(now + 10 * day), LAUNCH:iso(now + 60 * day)});
  const old = (await join("old@karlo.fi")).j, master = (await join("master@karlo.fi")).j;
  ok(old.token && !old.me.wait, "an account made before WAIT_FROM is not held");
  await sleep(20); const cut = Date.now(); await sleep(20);
  await start({WAIT_FROM:iso(cut), LAUNCH:iso(now + 60 * day)});
  const kid = (await join("kid@karlo.fi")).j, ban = (await join("+358 40 123 4567", {src:"banner"})).j;
  ok(kid.token && kid.me.wait === Date.parse(iso(now + 60 * day)), "a new account signs in and is told the launch time");
  ok(master.me.admin && !(await api("/api/me", {}, master.token)).j.me.wait, "the master is never held");
  ok((await api("/api/me", {}, kid.token)).status === 200, "the new account may read its cabinet");
  const w = await api("/api/works/abcd1234", {method:"PUT", body:{name:"Box", kind:"box"}}, kid.token);
  ok(w.status === 403 && w.j.error === "not-started", "a new account cannot save a work before the launch");
  ok((await api("/api/me", {body:{motto:"hi"}}, kid.token)).j.error === "not-started", "nor change its card");
  ok((await api("/api/works/abcd1234", {method:"PUT", body:{name:"Box", kind:"box"}}, old.token)).status === 200, "an old account still saves works");
  const bs = (await api("/api/me", {}, ban.token)).j.stars;
  ok(bs.length === 1 && bs[0].note === "gift:banner", "the banner account has its gift star");
  ok((await api("/api/me", {}, kid.token)).j.stars.length === 0, "an account not from the banner has no gift star");
  /* the master lets one student in early */
  ok((await api("/api/admin/open", {body:{uid:kid.me.uid, on:1}}, ban.token)).status === 403, "a student cannot open the door"); ok((await api("/api/admin/open", {body:{uid:kid.me.uid, on:1}}, master.token)).status === 200, "the master opens it for one");
  ok(!(await api("/api/me", {}, kid.token)).j.me.wait && (await api("/api/works/abcd1234", {method:"PUT", body:{name:"Box", kind:"box"}}, kid.token)).status === 200 && !!(await api("/api/me", {}, ban.token)).j.me.wait, "this student works now, the others still wait");
  await api("/api/me", {body:{motto:"x"}}, kid.token); const L = (await api("/api/admin/students", {}, master.token)).j.students; ok(L.find(s => s.uid === kid.me.uid).early === 1 && L.find(s => s.uid === ban.me.uid).wait, "the master sees who is let in and who waits");
  await api("/api/admin/open", {body:{uid:kid.me.uid, on:0}}, master.token); ok(!!(await api("/api/me", {}, kid.token)).j.me.wait, "and can close it again");
  ok((await api("/api/admin/scout", {body:{act:"used", k:"lamp", on:true}}, master.token)).status === 200 && (await api("/api/admin/scout", {}, master.token)).j.used.includes("lamp"), "the scout's events reach its tables");
  /* payment and parental control, for one student */
  const rule = (k, on, tok) => api("/api/admin/rule", {body:{uid:old.me.uid, k, on}}, tok || master.token), mine = async () => (await api("/api/me", {}, old.token)).j, st = async () => (await mine()).works.map(w => w.status).join();
  ok(await st() === "parent" && (await rule("nopay", 1, kid.token)).status === 403 && (await rule("admin", 1)).status === 400, "only the master, only the two switches"); await rule("nopay", 1); let m1 = await mine(); ok(m1.me.nopay === 1 && !m1.me.nopc && m1.works[0].status === "parent", "no payment, but the parent still decides");
  await rule("nopc", 1); m1 = await mine(); ok(m1.me.nopc === 1 && m1.works[0].status === "task" && m1.works[0].payRef === "free", "both off: what waited is a task now"); const oid = m1.works[0].id; await api("/api/works/" + oid, {method:"PUT", body:{status:"done"}}, old.token); await api("/api/me", {body:{motto:"y"}}, old.token);
  ok(!(await api("/api/me", {}, ban.token)).j.me.nopay, "others are not touched"); await rule("nopc", 0); await rule("nopay", 0); m1 = await mine(); ok(!m1.me.nopay && !m1.me.nopc, "switched on again");
  /* a child or an adult */
  const ch = await join("child@karlo.fi", {who:"child", age:9}), ad = await join("adult@karlo.fi", {who:"adult", age:40});
  ok(ch.j.me.age === 9 && !ch.j.me.nopc && !ch.j.me.adult, "a child: the age is kept, the parental control is on"); ok(ad.j.me.adult === 1 && ad.j.me.nopc === 1 && !ad.j.me.nopay && !ad.j.me.age, "an adult: no parental control, no age kept"); ok((await join("c2@karlo.fi", {who:"child"})).j.error === "age" && (await join("c3@karlo.fi", {who:"child", age:30})).j.error === "age", "a child without a right age is asked again");
  console.log("2. After the launch");
  await start({WAIT_FROM:iso(cut), LAUNCH:iso(now - 1000)});
  const k2 = (await api("/api/me", {}, kid.token)).j;
  ok(!k2.me.wait, "the cabinet opens by itself on the launch day");
  ok((await api("/api/works/abcd1234", {method:"PUT", body:{name:"Box", kind:"box"}}, kid.token)).status === 200, "the new account saves works now");
  ok((await join("late@karlo.fi", {src:"banner"})).j.token && (await join("late2@karlo.fi", {src:"banner"})).j.me, "registration still works after the launch");
  await start({WAIT_FROM:iso(cut), LAUNCH:iso(now - 3 * day)});
  const late = (await join("late3@karlo.fi", {src:"banner"})).j;
  ok((await api("/api/me", {}, late.token)).j.stars.length === 0, "no gift star once the launch day has passed");
}catch(e){ console.error(e); fails++; }
finally{ if(proc) proc.kill(); }
console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
