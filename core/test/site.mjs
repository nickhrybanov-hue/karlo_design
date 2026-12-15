/* Karlo Core: the site's own settings («Карло админ»). Only the master writes; anyone reads /api/site; a photo is public only
   once a setting uses it; two cores that each wrote end up with the same settings (last writer wins) and the same photos.
   Run: node core/test/site.mjs   (Node 22+, ports 8831, 8832) */
import {spawn} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-site-"));
const KEYS = {CORE_KEY:"test-core-key-" + Math.random(), TOKEN_KEY:"test-token-key-" + Math.random()};
const url = n => `http://127.0.0.1:${8830 + n}`, procs = {};
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function start(n, peers){
  procs[n] = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "pipe"],
    env:{...process.env, ...KEYS, NODE_NAME:"core" + n, PORT:String(8830 + n), DATA_DIR:path.join(tmp, "c" + n), PEERS:peers.join(" "),
      ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600", LAUNCH:"2000-01-01T00:00:00Z"}});
  procs[n].stderr.on("data", d => process.stderr.write(`[core${n}] ${d}`));
}
async function up(n){ for(let i = 0; i < 50; i++){ try{ if((await fetch(url(n) + "/core/health")).ok) return; }catch(e){} await sleep(100); } throw new Error("core" + n + " did not start"); }
const api = async (n, p, opt = {}, tok) => { const r = await fetch(url(n) + p, {method:opt.method || (opt.body ? "POST" : "GET"),
  headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}), body:opt.body ? JSON.stringify(opt.body) : undefined});
  return {status:r.status, j:await r.json().catch(() => null)}; };
const sync = n => fetch(url(n) + "/core/sync", {method:"POST", headers:{"x-core-key":KEYS.CORE_KEY}}).then(r => r.json());
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

try{
  start(1, [url(2)]); start(2, [url(1)]); await up(1); await up(2);
  const join = async (n, contact, first) => (await api(n, "/api/join", {body:{contact, first, password:"secret123", consent:true}})).j;
  const M = await join(1, "master@karlo.fi", "Karlo"), K = await join(1, "kid@karlo.fi", "Kid");
  ok(M.me.admin && !K.me.admin, "the master and a student");

  console.log("writing");
  let r = await api(1, "/api/admin/site", {body:{set:[{k:"price", v:{base:17, sheet:3}}]}}, K.token);
  ok(r.status === 403, "a student cannot change the site");
  r = await api(1, "/api/admin/site", {body:{set:[{k:"bad key!", v:1}]}}, M.token);
  ok(r.status === 400 && r.j.error === "site-key", "a wrong key is refused");
  r = await api(1, "/api/admin/site", {body:{set:[{k:"text:index:x:ru", v:"x".repeat(70000)}]}}, M.token);
  ok(r.status === 400 && r.j.error === "site-size", "a too big value is refused");
  r = await api(1, "/api/admin/site", {body:{set:[{k:"price", v:{base:17, sheet:3}}, {k:"text:index:hero_t:ru", v:"Привет"}, {k:"order:index", v:["b", "a"]}]}}, M.token);
  ok(r.j && r.j.ok, "the master saves three settings at once");
  r = await api(1, "/api/site");
  ok(r.j.site.price.base === 17 && r.j.site["text:index:hero_t:ru"] === "Привет" && r.j.site["order:index"].join() === "b,a", "anyone reads them");

  console.log("photos");
  r = await api(1, "/api/admin/site/img", {body:{img:JPEG}}, K.token);
  ok(r.status === 403, "a student cannot upload a site photo");
  r = await api(1, "/api/admin/site/img", {body:{img:"data:text/html;base64,PGI+"}}, M.token);
  ok(r.status === 400, "not a picture: refused");
  r = await api(1, "/api/admin/site/img", {body:{img:JPEG}}, M.token);
  const h = r.j && r.j.h; ok(/^[0-9a-f]{64}$/.test(h || ""), "the master uploads a photo");
  r = await fetch(url(1) + "/api/site/img/" + h);
  ok(r.status === 404, "not public before a setting uses it");
  await api(1, "/api/admin/site", {body:{set:[{k:"img:index:hero", v:{h}}]}}, M.token);
  r = await fetch(url(1) + "/api/site/img/" + h);
  ok(r.status === 200 && /image\/jpeg/.test(r.headers.get("content-type")), "public once used");

  console.log("two cores");
  await sync(2);   /* the master's account reaches core 2: the same token works there */
  await api(2, "/api/admin/site", {body:{set:[{k:"text:index:hero_t:ru", v:"Здравствуй"}]}}, M.token);
  await sync(1); await sync(2); await sync(1);
  const a = (await api(1, "/api/site")).j.site, b = (await api(2, "/api/site")).j.site;
  ok(JSON.stringify(a) === JSON.stringify(b), "both cores have the same settings");
  ok(a["text:index:hero_t:ru"] === "Здравствуй", "the later change wins");
  r = await fetch(url(2) + "/api/site/img/" + h);
  ok(r.status === 200, "the photo reached the other core");
  await api(2, "/api/admin/site", {body:{set:[{k:"price", v:null}]}}, M.token);
  ok(!("price" in (await api(2, "/api/site")).j.site), "null puts the site's own value back");
}catch(e){ console.error(e); fails++; }
finally{ Object.values(procs).forEach(p => p.kill()); }
console.log(fails ? `\n${fails} FAILED` : "\nall ok");
process.exit(fails ? 1 : 0);
