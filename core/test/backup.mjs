/* Karlo Core: the copies (core/backup.mjs, core/google/keeper.gs). The second database follows by itself and survives an
   emptied core; the Google script (imitated) makes a full copy with a read-only key; an EMPTY core gets everything back
   from each copy: accounts, passwords, works, photos, stars. Run: node core/test/backup.mjs   (Node 22+, port 8851) */
import {spawn} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {DatabaseSync} from "node:sqlite";
import {loadGoogleCore} from "./gas-sim.mjs";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-backup-"));
const U = "http://127.0.0.1:8851", COPY = path.join(tmp, "copy.sqlite");
let fails = 0, proc = null;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function start(dir){
  if(proc){ proc.kill(); await sleep(300); }
  proc = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "inherit"],
    env:{...process.env, CORE_KEY:"k", TOKEN_KEY:"t", NODE_NAME:dir, PORT:"8851", DATA_DIR:path.join(tmp, dir), COPY_FILE:COPY, ADMINS:"master@karlo.fi", SYNC_SECONDS:"5", LAUNCH:"2000-01-01T00:00:00Z"}});
  for(let i = 0; i < 50; i++){ try{ if((await fetch(U + "/core/health")).ok) return; }catch(e){} await sleep(100); }
  throw new Error("core did not start");
}
const api = async (p, opt = {}, tok) => { const r = await fetch(U + p, {method:opt.method || (opt.body ? "POST" : "GET"),
  headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}, opt.headers), body:opt.body ? JSON.stringify(opt.body) : undefined});
  return {status:r.status, j:await r.json().catch(() => null)}; };
const join = async (contact, first) => (await api("/api/join", {body:{contact, first, password:"secret123", consent:true}})).j;
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
const copied = () => { const d = new DatabaseSync(COPY); const r = {n:d.prepare("SELECT COUNT(*) AS c FROM events").get().c, b:d.prepare("SELECT COUNT(*) AS c FROM blobs").get().c}; d.close(); return r; };
async function wait(f, s = 14){ for(let i = 0; i < s * 5; i++){ try{ if(await f()) return true; }catch(e){} await sleep(200); } return false; }
/* what the panel does with a copy */
async function pour(M, file, pics){
  for(let i = 0; i < file.events.length; i += 3){ const r = await api("/api/admin/backup/restore", {body:{events:file.events.slice(i, i + 3)}}, M.token); if(!r.j.ok) return r.j; }
  for(let i = 0; i < pics.length; i += 2) await api("/api/admin/backup/restore", {body:{pics:pics.slice(i, i + 2)}}, M.token);
  return {ok:true};
}
async function whole(tag){
  const l = (await api("/api/login", {body:{contact:"kid@karlo.fi", password:"secret123"}})).j;
  ok(l && l.token, tag + ": the student signs in with the old password");
  const me = (await api("/api/me", {}, l.token)).j;
  ok(me.works.length === 1 && me.works[0].name === "Домик" && me.stars.length === 1, tag + ": the work and its star are back");
  const r = await fetch(U + "/api/img/" + me.works[0].photo, {headers:{authorization:"Bearer " + l.token}});
  ok(r.ok && (await r.arrayBuffer()).byteLength > 100, tag + ": the photo is back");
}

try{
  await start("a");
  const M = await join("master@karlo.fi", "Karlo"), K = await join("kid@karlo.fi", "Kid");
  await api("/api/works/abcd1234", {method:"PUT", body:{name:"Домик", kind:"house", status:"done", photo:JPEG}}, K.token);
  for(let i = 0; i < 330; i++) await api("/api/works/abcd1234", {method:"PUT", body:{name:i < 329 ? "n" + i : "Домик"}}, K.token);
  const total = (await api("/core/health")).j.seq;

  console.log("1. The second database");
  ok(await wait(() => copied().n === total && copied().b === 1), `follows by itself (${total} records, 1 photo)`);
  let st = (await api("/api/admin/backup", {}, M.token)).j;
  ok(await wait(async () => (st = (await api("/api/admin/backup", {}, M.token)).j).places.cloud.seq === total) && st.copy && !st.places.cloud.err, "the panel sees it");

  const hc = (await api("/core/health")).j.copy; ok(hc.seq === total && hc.photos === 1 && !hc.err, "the health page shows how far the copy is");

  console.log("2. Who may read");
  ok((await api("/api/admin/backup", {}, K.token)).status === 403 && (await api("/api/backup/pull", {}, K.token)).status === 403, "a student may not");
  ok((await api("/api/backup/pull")).status === 401, "a stranger may not");
  ok((await api("/api/admin/backup/key", {body:{}}, K.token)).status === 403, "a student cannot make a key");
  const k1 = (await api("/api/admin/backup/key", {body:{}}, M.token)).j.key, k2 = (await api("/api/admin/backup/key", {body:{}}, M.token)).j.key;
  const H = k => ({headers:{"x-backup-key":k}});
  ok((await api("/api/backup/pull", H(k1))).status === 403 && (await api("/api/backup/pull", H(k2))).status === 200, "a new key switches the old one off");
  ok((await api("/api/admin/students", H(k2))).status === 401 && (await api("/api/admin/backup/restore", {body:{events:[]}, ...H(k2)})).status === 401, "the key opens nothing but the copy");
  ok(!JSON.stringify((await api("/api/admin/backup", {}, M.token)).j).includes(k2), "the key is never shown again");

  console.log("3. The Google script");
  const gs = path.join(tmp, "keeper.gs");
  fs.writeFileSync(gs, fs.readFileSync(path.join(here, "..", "google", "keeper.gs"), "utf8").replace("{{KEY}}", k2).replace("{{CORE}}", U));
  const G = loadGoogleCore([gs], {}); G.ctx.console = {log(){}};
  const files = () => [...G.drive.values()];
  G.ctx.start();
  const F = files().find(f => /^Мастерская .*\.json$/.test(f.name)), P = files().filter(f => /\.jpg$/.test(f.name));
  const J = JSON.parse(F.bytes.toString());
  ok(J.events.length === total && P.length === 1, "a file with every record and the photo lie on the Drive");
  st = (await api("/api/admin/backup", {}, M.token)).j; ok(st.places.google.seq === total && st.places.google.photos === 1, "the panel sees the night copy");
  G.ctx.copyNow(); ok(files().length === 2, "nothing new: no second file");
  await api("/api/works/abcd1234", {method:"PUT", body:{paid:true, status:"done", name:"Домик "}}, K.token); G.ctx.copyNow();
  ok(files().length === 2 && JSON.parse(files().find(f => /json$/.test(f.name)).bytes.toString()).events.length === total + 1, "the same day: the newer file takes the place of the older one");
  const last = JSON.parse(files().find(f => /json$/.test(f.name)).bytes.toString());
  await wait(() => copied().n === total + 1);

  console.log("4. The core is lost: an empty one comes instead");
  await start("b"); await sleep(6500);
  ok(copied().n === total + 1, "the second database is not emptied after it");
  const M2 = await join("master@karlo.fi", "Karlo");
  st = (await api("/api/admin/backup", {}, M2.token)).j; ok(await wait(async () => (await api("/api/admin/backup", {}, M2.token)).j.places.cloud.err === "differs"), "the panel is told");
  let threw = ""; try{ G.ctx.copyNow(); }catch(e){ threw = String(e.message); }
  ok(threw && files().length === 2, "the Google script keeps the old copy and complains");
  const bad = {...last, events:[{...last.events[0], data:'{"uid":"x"}'}]};
  ok((await pour(M2, bad, [])).error === "bad-event", "a changed record is refused");
  ok((await pour(M2, last, P.map(f => f.bytes.toString("base64")))).ok, "the Google copy is poured in"); await whole("from Google");

  await start("c"); const M3 = await join("master@karlo.fi", "Karlo"), ev = []; let j, after = 0;
  do{ j = (await api("/api/backup/pull?src=copy&after=" + after, {}, M3.token)).j; ev.push(...j.events); after = ev.at(-1).seq; }while(j.events.length === 300);
  const pics = []; for(const h of (await api("/api/backup/pics?src=copy", {}, M3.token)).j.pics) pics.push(Buffer.from(await (await fetch(`${U}/api/backup/pic/${h}?src=copy`, {headers:{authorization:"Bearer " + M3.token}})).arrayBuffer()).toString("base64"));
  ok(ev.length === total + 1 && pics.length === 1, "the second database gives everything out");
  await pour(M3, {events:ev}, pics); await whole("from the second database");
  ok((await api("/core/verify", {headers:{"x-core-key":"k"}})).j.ok, "the journal is whole");
}catch(e){ console.error(e); fails++; }
finally{ if(proc) proc.kill(); }
console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
