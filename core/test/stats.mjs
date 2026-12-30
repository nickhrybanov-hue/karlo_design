/* Karlo Core: visits of the site (core/stats.mjs). Run: node core/test/stats.mjs (port 8816) */
import {spawn} from "node:child_process";
import {DatabaseSync} from "node:sqlite";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import {makeStats, STAT_SCHEMA} from "../stats.mjs";
const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-stats-")), U = "http://127.0.0.1:8816", S = "http://localhost:1";
let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if(!c) fails++; };
/* 1. the counter itself, with a clock of our own */
const db = new DatabaseSync(":memory:"); db.exec(STAT_SCHEMA); const ev = [], enc = new TextEncoder();
const store = {run:async (q, ...a) => ({changes:Number(db.prepare(q).run(...a).changes)}), all:async (q, ...a) => db.prepare(q).all(...a), first:async (q, ...a) => db.prepare(q).get(...a) || null};
const T = makeStats({store, env:{}, NODE:"a", rnd:() => String(Math.random()), sha:async s => Buffer.from(await crypto.subtle.digest("SHA-256", enc.encode(s))).toString("hex"), emit:async (t, d) => { ev.push([t, d]); await T.apply(d); }});
const PH = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile/15E148 Safari", PC = "Mozilla/5.0 (Windows NT 10.0) Chrome/140", t0 = Date.parse("2026-12-30T10:00:00Z"), H = (ip, ua, country, b, now = t0) => T.hit({ip, ua, country, b, now});
await H("1.1.1.1", PH, "FI", {p:"index", l:"fi", r:"l.instagram.com"}); await H("1.1.1.1", PH, "FI", {p:"studio", l:"fi"}, t0 + 6e4); await H("2.2.2.2", PC, "UA", {p:"index", l:"uk", r:"www.google.fi"}, t0 + 7e4); await H("3.3.3.3", PC, "", {p:"index", l:"xx", r:"<b>"}, t0 + 8e4);
ok(!(await H("4.4.4.4", "Googlebot/2.1", "US", {p:"index"})) && !(await H("4.4.4.4", PC + " HeadlessChrome", "US", {p:"index"})) && !(await H("5.5.5.5", PC, "FI", {p:"../x<script>"})), "robots and nonsense are not counted");
let r = await T.read(7, t0 + 9e4), d = r.days["2026-12-30"];
ok(d.people === 3 && d.views === 4 && r.now === 3, "three people, four pages, three on the site now"); ok(d.country.FI === 1 && d.country.UA === 1 && d.country["?"] === 1, "countries"); ok(d.from.instagram === 1 && d.from.google === 1 && d.from.direct === 1 && d.device.phone === 1 && d.device.computer === 2 && d.lang["?"] === 1, "source, device, language"); ok(d.page.index === 3 && d.page.studio === 1 && d.hour["12"] === 4, "pages and hours by the Finnish clock");
for(let i = 0; i < 400; i++) await H("6.6.6.6", PC, "DE", {p:"index"}, t0); ok((await T.read(7, t0)).days["2026-12-30"].views <= 304 + 1, "a machine that reloads without end is cut off");
ok(!JSON.stringify(db.prepare("SELECT * FROM stat_seen").all()).includes("1.1.1.1"), "no address is stored");
const t1 = t0 + 864e5; await H("1.1.1.1", PH, "FI", {p:"index", l:"fi"}, t1); r = await T.read(7, t1);
ok(ev.length === 1 && ev[0][0] === "stat.day" && ev[0][1].f.people === 4 && r.days["2026-12-30"].people === 4 && r.days["2026-12-31"].people === 1 && r.since === "2026-12-30", "the next day: yesterday is one record in the journal"); ok(db.prepare("SELECT COUNT(*) c FROM stat_seen WHERE d<'2026-12-31'").get().c === 0 && db.prepare("SELECT COUNT(*) c FROM stat_salt").get().c === 1, "yesterday's marks and salt are gone");
await T.apply({d:"2026-12-30", node:"b", f:{people:2, views:2, country:{FI:2}}}); await T.apply({d:"2026-12-30", node:"b", f:{people:2, views:2, country:{FI:2}}}); r = await T.read(7, t1); ok(r.days["2026-12-30"].people === 6 && r.days["2026-12-30"].country.FI === 3, "a second core adds its own, once");
/* 2. over the net */
const p = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "inherit"], env:{...process.env, CORE_KEY:"k", TOKEN_KEY:"t", NODE_NAME:"c", PORT:"8816", DATA_DIR:path.join(tmp, "c"), ADMINS:"master@karlo.fi", LAUNCH:"2000-01-01T00:00:00Z"}});
try{ for(let i = 0; i < 50; i++){ try{ if((await fetch(U + "/core/health")).ok) break; }catch(e){} await new Promise(r => setTimeout(r, 100)); }
  const post = (q, b, h = {}) => fetch(U + q, {method:"POST", headers:{"content-type":"text/plain", "user-agent":PC, origin:S, ...h}, body:JSON.stringify(b)}), join = async (f, c) => (await (await post("/api/join", {first:f, contact:c, password:"secret1", consent:true})).json()).token;
  const M = await join("Карло", "master@karlo.fi"), K = await join("Миша", "m@karlo.fi"), get = async t => { const r = await fetch(U + "/api/admin/visits?days=7", {headers:t ? {authorization:"Bearer " + t} : {}}); return {s:r.status, j:await r.json()}; };
  ok((await post("/api/hit", {p:"index", l:"ru"}, {"cf-ipcountry":"FI"})).status === 204, "a page is counted without a sign-in"); await post("/api/hit", {p:"index"}, {authorization:"Bearer " + M, "user-agent":PH}); await post("/api/hit", {p:"index"}, {origin:"https://evil.example", "user-agent":PH});
  const g = await get(M), t = g.j.days[g.j.today]; ok(g.s === 200 && t.people === 1 && t.views === 1 && t.country.FI === 1, "the master himself and foreign sites are not counted"); ok((await get(K)).s === 403 && (await get()).s === 401, "a pupil and a stranger may not see the figures");
}catch(e){ console.error(e); fails++; }
p.kill(); fs.rmSync(tmp, {recursive:true, force:true}); console.log(fails ? fails + " FAILED" : "all ok"); process.exit(fails ? 1 : 0);
