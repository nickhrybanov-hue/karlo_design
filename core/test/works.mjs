/* Karlo Core: cabinet works. A student keeps works in the core; a finished work with a photo gives exactly one star
   (also when two cores meet after writing on their own, and on the Google core); the master sees works and stars and
   sets the star count by hand; pictures of works are seen only by their owner and the master.
   Run: node core/test/works.mjs   (Node 22+, ports 8811, 8812, 8821; Google is imitated by test/gas-sim.mjs) */
import {spawn} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-works-"));
const KEYS = {WORK_RULE:"off", CORE_KEY:"test-core-key-" + Math.random(), TOKEN_KEY:"test-token-key-" + Math.random()};
const url = n => `http://127.0.0.1:${8810 + n}`, GURL = "http://127.0.0.1:8821/macros/s/sim/exec", procs = {};
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function start(n, peers){
  procs[n] = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "pipe"],
    env:{...process.env, ...KEYS, NODE_NAME:"core" + n, PORT:String(8810 + n), DATA_DIR:path.join(tmp, "c" + n), PEERS:peers.join(" "),
      ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600", LAUNCH:"2000-01-01T00:00:00Z"}});
  procs[n].stderr.on("data", d => process.stderr.write(`[core${n}] ${d}`));
}
async function google(peers){
  const f = path.join(tmp, "g.json");
  fs.writeFileSync(f, JSON.stringify({...KEYS, NODE_NAME:"google1", PEERS:peers.join(" "), ADMINS:"master@karlo.fi"}));
  procs.g = spawn(process.execPath, ["--no-warnings", path.join(here, "gas-sim.mjs"), "8821", f], {stdio:["ignore", "pipe", "inherit"]});
  await new Promise(r => procs.g.stdout.once("data", r));
}
async function up(n){ for(let i = 0; i < 50; i++){ try{ if((await fetch(url(n) + "/core/health")).ok) return; }catch(e){} await sleep(100); } throw new Error("core" + n + " did not start"); }
const api = async (n, p, opt = {}, tok) => { const r = await fetch(url(n) + p, {method:opt.method || (opt.body ? "POST" : "GET"),
  headers:Object.assign({"content-type":"application/json"}, tok ? {authorization:"Bearer " + tok} : {}), body:opt.body ? JSON.stringify(opt.body) : undefined});
  return {status:r.status, j:await r.json().catch(() => null)}; };
const put = (n, id, body, tok) => api(n, "/api/works/" + id, {method:"PUT", body}, tok);
const sync = n => fetch(url(n) + "/core/sync", {method:"POST", headers:{"x-core-key":KEYS.CORE_KEY}}).then(r => r.json());
const gsync = () => fetch("http://127.0.0.1:8821/__sync").then(r => r.json());
const gget = async (p, tok) => (await fetch(GURL + p + (p.includes("?") ? "&" : "?") + "t=" + encodeURIComponent(tok || ""))).json();
const gpost = async (p, body, tok) => (await fetch(GURL + p, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"}, body:JSON.stringify({...body, t:tok})})).json();
const seq = async n => (await (await fetch(url(n) + "/core/health")).json()).seq;
const verify = async n => (await fetch(url(n) + "/core/verify", {headers:{"x-core-key":KEYS.CORE_KEY}})).json();
const me = async (n, tok) => (await api(n, "/api/me", {}, tok)).j;
const workStars = v => v.stars.filter(s => /^work:/.test(s.note));
const WEBP = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=";
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
/* a «JPEG» of a given size (valid header, padding after it) */
const bigJpeg = n => { const b = Buffer.alloc(n, 0); Buffer.from([0xff, 0xd8, 0xff, 0xe0]).copy(b); return "data:image/jpeg;base64," + b.toString("base64"); };
const NAME = {en:"Night light", fi:"Yövalo", ru:"Ночник", uk:"Нічник"};

try{
  console.log("1. A student keeps works in the core");
  start(1, [url(2), GURL]); start(2, [url(1), GURL]); await Promise.all([up(1), up(2)]);
  const A = (await api(1, "/api/join", {body:{first:"Миша", contact:"misha@karlo.fi", password:"secret1", consent:true}})).j;
  const B = (await api(1, "/api/join", {body:{first:"Оля", contact:"olya@karlo.fi", password:"secret2", consent:true}})).j;
  const M = (await api(1, "/api/join", {body:{first:"Карло", contact:"master@karlo.fi", password:"master1", consent:true}})).j;
  const w1 = await put(1, "mk1abc", {name:NAME, kind:"nightlight", design:{go:"kit", kind:"nightlight", params:{L:120}},
    specs:[["sc_size", "120 mm"], [{en:"Plywood", ru:"Фанера"}, {en:"1 sheet", ru:"1 лист"}]], sheets:99, status:"parent", created:1000, thumb:WEBP}, A.token);
  ok(w1.status === 200 && w1.j.work.name.ru === "Ночник" && w1.j.work.sheets === 50, "a work is saved (sheets clamped to 50)");
  ok(/^[0-9a-f]{64}$/.test(w1.j.work.thumb), "the thumbnail is kept as a picture and returned as its fingerprint");
  await put(1, "mk2def", {name:"Шкатулка", kind:"box", status:"task", created:2000, paid:3000, cost:17}, A.token);
  const v1 = await me(1, A.token);
  ok(v1.works.map(w => w.id).join() === "mk2def,mk1abc", "/api/me lists the works, newest first");
  ok(v1.works[0].cost === 17 && v1.works[0].paid === 3000 && v1.works[1].design.params.L === 120, "all fields come back");

  const s0 = await seq(1);
  const same = await put(1, "mk1abc", {name:NAME, thumb:w1.j.work.thumb, sheets:50}, A.token);
  ok(same.status === 200 && same.j.work.thumb === w1.j.work.thumb && await seq(1) === s0, "sending the picture back as its fingerprint changes nothing (no new record)");

  console.log("2. Checks and limits");
  ok((await put(1, "AB", {name:"x"}, A.token)).status === 404, "a bad work id is refused");
  ok((await put(1, "mk3xyz", {status:"stolen"}, A.token)).j.error === "work-status", "an unknown status is refused");
  ok((await put(1, "mk3xyz", {design:{s:"x".repeat(21000)}}, A.token)).j.error === "work-design", "a design over 20 KB is refused");
  ok((await put(1, "mk3xyz", {specs:"nope"}, A.token)).j.error === "work-specs", "specs must be a list");
  ok((await put(1, "mk3xyz", {name:[1, 2]}, A.token)).j.error === "work-name", "a name must be text or four languages");
  ok((await put(1, "mk3xyz", {thumb:bigJpeg(61000)}, A.token)).j.error === "work-thumb", "a thumbnail over 60 KB is refused");
  ok((await put(1, "mk3xyz", {photo:bigJpeg(701000)}, A.token)).j.error === "work-photo", "a photo over 700 KB is refused");
  ok((await put(1, "mk3xyz", {photo:"data:image/jpeg;base64,PHNjcmlwdD4="}, A.token)).j.error === "work-photo", "a fake picture is refused");
  ok((await put(1, "mk3xyz", {photo:"f".repeat(64)}, A.token)).j.error === "work-photo", "a fingerprint of a picture that is not yours is refused");
  const cl = await put(1, "mk3xyz", {name:{en:"y".repeat(500), xx:"z"}, kind:"<b>box</b>", created:-5, done:9e15}, A.token);
  ok(cl.status === 200 && cl.j.work.name.en.length === 80 && !("xx" in cl.j.work.name) && cl.j.work.kind === "bboxb" && cl.j.work.created === 0 && cl.j.work.done <= Date.now() + 864e5, "texts, kinds and times are clamped");
  ok((await api(1, "/api/works/mk3xyz", {method:"DELETE"}, B.token)).status === 404, "another student cannot delete my work");
  ok((await api(1, "/api/works/mk3xyz", {method:"DELETE"}, A.token)).status === 200, "a work is deleted");
  ok((await put(1, "mk3xyz", {name:"again"}, A.token)).status === 410, "a deleted id is not used again");

  console.log("3. Pictures of works: only the owner and the master");
  const th = w1.j.work.thumb;
  ok((await fetch(url(1) + "/api/img/" + th, {headers:{authorization:"Bearer " + A.token}})).status === 200, "the owner sees the thumbnail");
  ok((await fetch(url(1) + "/api/img/" + th, {headers:{authorization:"Bearer " + B.token}})).status === 403, "another student gets 403");
  ok((await fetch(url(1) + "/api/img/" + th, {headers:{authorization:"Bearer " + M.token}})).status === 200, "the master sees it");
  ok((await fetch(url(1) + "/api/img/" + th)).status === 401, "nobody without signing in");

  console.log("3b. Public feed: thumbnails only, no names of students, no photos");
  const fd = await (await fetch(url(1) + "/api/feed")).json();
  ok(Array.isArray(fd.works) && fd.works.some(w => w.pic === th) && fd.works.every(w => !("uid" in w) && !("photo" in w)), "the feed lists works with thumbnails and no account data");
  ok((await fetch(url(1) + "/api/feed/img/" + th)).status === 200, "a feed thumbnail opens without signing in");
  ok((await fetch(url(1) + "/api/feed/img/" + "a".repeat(64))).status === 404, "a picture that is not a feed thumbnail is not served");

  { const h = await put(1, "mk2def", {hidden:true}, A.token), b = await put(1, "mk2def", {hidden:false}, A.token);
    ok(h.j.work.hidden === true && b.j.work.hidden === false, "a work can be taken off the cabinet and put back"); }
  console.log("4. A finished work gives exactly one star");
  const d1 = await put(1, "mk1abc", {status:"done", photo:JPEG}, A.token);
  ok(d1.j.work.status === "done" && d1.j.work.done > 0 && /^[0-9a-f]{64}$/.test(d1.j.work.photo), "the work is finished with a photo (done time set by the core)");
  ok((await fetch(url(1) + "/api/feed/img/" + d1.j.work.photo)).status === 404, "a photo of a finished work never goes to the feed");
  await put(1, "mk1abc", {status:"done", photo:d1.j.work.photo}, A.token);
  await put(1, "mk1abc", {status:"done", photo:JPEG}, A.token);
  let v = await me(1, A.token);
  ok(workStars(v).length === 1 && workStars(v)[0].note === "work:mk1abc", "one star, note «work:mk1abc», however often it is saved");
  ok((await put(1, "mk2def", {status:"done"}, A.token)) && workStars(await me(1, A.token)).length === 1, "done without a photo gives no star yet");
  await sync(2);
  await put(2, "mk1abc", {status:"done", sheets:2}, A.token);           /* the same work saved again on core 2 */
  await sync(1); await sync(2);
  const [x1, x2] = [await me(1, A.token), await me(2, A.token)];
  ok(workStars(x1).length === 1 && workStars(x2).length === 1 && x1.stars[0].id === x2.stars[0].id && x1.stars[0].at === x2.stars[0].at, "after replication: still one star, the same on both cores");
  ok((await fetch(url(2) + "/api/img/" + d1.j.work.photo, {headers:{authorization:"Bearer " + A.token}})).status === 200, "the work photo was copied to core 2");

  console.log("5. Two cores cut off from each other each write half of a finished work");
  await put(1, "mk4ghi", {name:"Самолёт", status:"task", created:4000}, A.token);
  await sync(2);
  await put(1, "mk4ghi", {status:"done"}, A.token);                     /* core 1: finished, no photo yet */
  await put(2, "mk4ghi", {photo:WEBP}, A.token);                        /* core 2: the photo, still a task there */
  ok(workStars(await me(1, A.token)).length === 1 && workStars(await me(2, A.token)).length === 1, "neither core alone gives the star");
  await sync(1); await sync(2); await sync(1);
  const [y1, y2] = [await me(1, A.token), await me(2, A.token)];
  const sig = y => JSON.stringify([y.stars.map(s => [s.id, s.note, s.at]), y.works.map(w => [w.id, w.status, w.photo, w.thumb, w.sheets])]);
  ok(workStars(y1).length === 2 && workStars(y1).filter(s => s.note === "work:mk4ghi").length === 1, "when they meet, the finished work gets exactly one star");
  ok(sig(y1) === sig(y2), "both cores show the same works and stars");

  console.log("6. Deleting a finished work takes its star away");
  await api(2, "/api/works/mk4ghi", {method:"DELETE"}, A.token);
  await sync(1);
  ok(!(await me(1, A.token)).stars.some(s => s.note === "work:mk4ghi") && !(await me(2, A.token)).stars.some(s => s.note === "work:mk4ghi"), "the star of the deleted work is gone on both cores");
  ok(!(await me(1, A.token)).works.some(w => w.id === "mk4ghi"), "and the work too");

  console.log("7. The master");
  const st = (await api(1, "/api/admin/students", {}, M.token)).j.students.find(s => s.uid === A.me.uid);
  ok(st.works.length === 2 && st.works.find(w => w.id === "mk1abc").photo === d1.j.work.photo && !("design" in st.works[0]), "sees the student's works (summary)");
  ok(st.stars.length === 1 && st.stars[0].note === "work:mk1abc", "and the stars");
  ok((await api(1, "/api/admin/stars", {body:{uid:A.me.uid, count:5}}, A.token)).status === 403, "a student cannot set stars");
  const up5 = await api(1, "/api/admin/stars", {body:{uid:A.me.uid, count:5}}, M.token);
  ok(up5.j.stars.length === 5 && up5.j.stars.filter(s => s.note === "мастер").length === 4, "sets 5 stars: 4 master stars are added (a student already on level 2)");
  const dn = await api(1, "/api/admin/stars", {body:{uid:A.me.uid, count:2}}, M.token);
  ok(dn.j.stars.length === 2 && dn.j.stars.some(s => s.note === "work:mk1abc"), "down to 2: master stars go first, the work star stays");
  const z = await api(1, "/api/admin/stars", {body:{uid:A.me.uid, count:0}}, M.token);
  ok(z.j.stars.length === 0, "down to 0: the work star goes too");
  await put(1, "mk1abc", {status:"done", photo:JPEG}, A.token);
  ok((await me(1, A.token)).stars.length === 0, "a work star the master took away does not come back");
  ok((await api(1, "/api/admin/stars", {body:{uid:A.me.uid, count:-1}}, M.token)).status === 400, "a wrong count is refused");
  const g1 = await api(1, "/api/admin/star", {body:{uid:A.me.uid, note:"Ночник"}}, M.token);
  ok(g1.status === 200 && (await api(1, "/api/admin/star/" + g1.j.id, {method:"DELETE"}, M.token)).status === 200, "one star by hand and back still works");
  await api(1, "/api/admin/stars", {body:{uid:A.me.uid, count:3}}, M.token);
  await sync(2);
  ok((await me(2, A.token)).stars.length === 3, "the master's stars reach the other core");

  console.log("7b. Workshop orders: the master's plywood thickness and guide edits");
  ok((await api(1, "/api/admin/orders", {}, A.token)).status === 403, "a student cannot see the orders");
  const o0 = await api(1, "/api/admin/orders", {}, M.token);
  ok(o0.status === 200 && o0.j.works.some(w => w.id === "mk1abc" && w.uid === A.me.uid && "design" in w && w.who), "the master sees every work with its design and the student");
  ok((await api(1, "/api/admin/order", {body:{k:"_all", f:{ply:2.85}}}, M.token)).j.order.ply === 2.85, "sets the thickness for all works");
  const k1 = A.me.uid + "/mk1abc";
  const o1 = await api(1, "/api/admin/order", {body:{k:k1, f:{ply:3.2, note:"шлифовать", names:{"0":"Дно"}, steps:[{i:2, tx:"Сначала колёса"}, {i:0}, {i:1}]}}}, M.token);
  ok(o1.j.order.ply === 3.2 && o1.j.order.steps.length === 3 && o1.j.order.names["0"] === "Дно", "and for one work: thickness, note, names, steps");
  ok((await api(1, "/api/admin/order", {body:{k:"_all", f:{kerf:.18}}}, M.token)).j.order.kerf === .18 && (await api(1, "/api/admin/order", {body:{k:"_all", f:{kerf:2}}}, M.token)).status === 400, "the width of the laser cut for all works, checked");
  ok(JSON.stringify((await api(1, "/api/admin/order", {body:{k:k1, f:{peg:{f:"star", d:1.4, z:2.2, x:1}}}}, M.token)).j.order.peg) === '{"f":"star","d":1.4,"z":2.2}' && (await api(1, "/api/admin/order", {body:{k:k1, f:{peg:{f:"heart", d:1.4}}}}, M.token)).status === 400 && (await api(1, "/api/admin/order", {body:{k:k1, f:{peg:{f:"star", d:9}}}}, M.token)).status === 400, "the hole for toothpicks of one work, checked");
  ok((await api(1, "/api/admin/order", {body:{k:k1, f:{ply:20}}}, M.token)).status === 400, "a wrong thickness is refused");
  ok((await api(1, "/api/admin/order", {body:{k:k1, f:{sheet:[400, 600]}}}, M.token)).j.order.sheet.join() === "400,600", "the size of the sheet for one work");
  ok((await api(1, "/api/admin/order", {body:{k:k1, f:{sheet:[40, 600]}}}, M.token)).status === 400 && (await api(1, "/api/admin/order", {body:{k:k1, f:{sheet:"400x600"}}}, M.token)).status === 400, "a wrong sheet is refused");
  ok((await api(1, "/api/admin/order", {body:{k:k1, f:{sheet:null}}}, M.token)).j.order.sheet === null, "and cleared again");
  ok((await api(1, "/api/admin/order", {body:{k:"../x", f:{ply:3}}}, M.token)).status === 400, "a wrong key is refused");
  await api(1, "/api/admin/order", {body:{k:k1, f:{ply:null}}}, M.token);
  await sync(2);
  const o2 = (await api(2, "/api/admin/orders", {}, M.token)).j;
  ok(o2.all.ply === 2.85 && o2.works.find(w => w.id === "mk1abc").order.ply === null && o2.works.find(w => w.id === "mk1abc").order.note === "шлифовать", "the orders reach the other core (own thickness cleared → follows all)");

  console.log("8. The Google core keeps the same works");
  await google([url(1), url(2)]); await gsync();
  const gv = await gget("/api/me", A.token), nv = await me(1, A.token);
  ok(JSON.stringify(gv.works) === JSON.stringify(nv.works) && JSON.stringify(gv.stars) === JSON.stringify(nv.stars), "the Google core shows the same works and stars");
  const gp = await gget("/api/img/" + d1.j.work.photo, A.token);
  ok(!!gp.b64, "and has the work photo");
  ok((await gget("/api/img/" + d1.j.work.photo, B.token)).error === "forbidden", "another student cannot open it there either");
  const gw = await gpost("/api/works/mk5jkl", {name:NAME, status:"done", photo:WEBP, thumb:WEBP, sheets:3}, A.token);
  ok(gw.work && gw.work.status === "done" && /^[0-9a-f]{64}$/.test(gw.work.photo), "a work finished on the Google core");
  ok((await gpost("/api/works/mk6xyz", {status:"nope"}, A.token)).error === "work-status", "the Google core checks the fields too");
  await gpost("/api/works/mk5jkl", {status:"done", photo:gw.work.photo}, A.token);
  await sync(1); await sync(2); await gsync(); await sync(1);
  const after = [await gget("/api/me", A.token), await me(1, A.token), await me(2, A.token)];
  ok(after.every(a => a.stars.filter(s => s.note === "work:mk5jkl").length === 1), "its star exists exactly once on every core");
  ok(after.every(a => JSON.stringify(a.stars) === JSON.stringify(after[0].stars) && JSON.stringify(a.works) === JSON.stringify(after[0].works)), "all three cores agree");
  const gs = await gpost("/api/admin/stars", {uid:A.me.uid, count:1}, M.token);
  ok(gs.stars && gs.stars.length === 1 && gs.stars[0].note === "work:mk5jkl", "the master sets stars on the Google core (master stars go first)");
  ok((await gget("/api/admin/students", M.token)).students.find(s => s.uid === A.me.uid).works.length === 3, "and sees the works there");
  const go = await gget("/api/admin/orders", M.token);
  ok(go.all && go.all.ply === 2.85 && go.works.find(w => w.id === "mk1abc").order.note === "шлифовать", "the Google core has the same orders");
  ok((await gpost("/api/admin/order", {k:"_all", f:{ply:3.1}}, M.token)).order.ply === 3.1 && (await gpost("/api/admin/order", {k:"_all", f:{ply:9}}, M.token)).error === "order-ply", "and sets and checks them");
  ok((await gpost("/api/works/mk5jkl/delete", {}, A.token)).ok, "a work is deleted on the Google core");
  await sync(1);
  ok(!(await me(1, A.token)).stars.some(s => s.note === "work:mk5jkl"), "its star is gone on the other cores");
  const ver = await Promise.all([1, 2].map(verify));
  ok(ver.every(x => x.ok), "the journal chains are unbroken (" + ver.map(x => x.events).join("/") + " events)");
}catch(e){ console.error(e); fails++; }
for(const n in procs) procs[n].kill("SIGKILL");
fs.rmSync(tmp, {recursive:true, force:true});
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
