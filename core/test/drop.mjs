/* Karlo Core: a request dropped by the phone must not block the others (owner, Dec 24 2026: «Почему снова я не могу войти»).
   A worker's first request hangs or fails in the database: the next ones still work. 30 writes at once: the chain stays whole.
   Run: node --no-warnings core/test/drop.mjs   (no ports) */
import {DatabaseSync} from "node:sqlite";
import {makeCore} from "../app.mjs";
let fails = 0; const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if(!c) fails++; };
const db = new DatabaseSync(":memory:"); let mode = "", n = 0;
const wrap = f => async (sql, ...a) => { n++; if(mode === "hang"){ mode = ""; return new Promise(() => {}); } if(mode === "fail"){ mode = ""; throw new Error("D1 is away"); } await new Promise(r => setTimeout(r, Math.random() * 3)); return f(sql, ...a); };
const store = {run:wrap((s, ...a) => ({changes:Number(db.prepare(s).run(...a).changes)})), all:wrap((s, ...a) => db.prepare(s).all(...a)), first:wrap((s, ...a) => db.prepare(s).get(...a) || null)};
const make = () => makeCore({store, blobs:{has:async () => false, get:async () => null, put:async () => {}}, env:{CORE_KEY:"k", TOKEN_KEY:"t", ADMINS:"master@karlo.fi", LAUNCH:"2000-01-01T00:00:00Z"}, log:() => {}});
const call = (core, p, body, h) => Promise.race([core.handle(new Request("http://x" + p, {method:body ? "POST" : "GET", headers:Object.assign({"content-type":"application/json"}, h), body:body ? JSON.stringify(body) : undefined})), new Promise(r => setTimeout(() => r({status:"HANG"}), 4000))]);
const me = {contact:"master@karlo.fi", password:"secret123", first:"К", consent:true};
let core = make(); ok((await call(core, "/api/join", me)).status === 200, "an account is made");
for(const m of ["hang", "fail"]){ core = make(); mode = m; core.handle(new Request("http://x/core/health")).catch(() => {}); await new Promise(r => setTimeout(r, 30));
  const r = await call(core, "/api/login", me); ok(r.status === 200, `the first request ${m === "hang" ? "hangs" : "fails"}: signing in still works (${r.status})`); }
core = make(); n = 0; await call(core, "/core/health"); ok(n <= 6, "a new worker on a ready database asks little: " + n + " questions");
const all = await Promise.all(Array.from({length:30}, (_, i) => call(i % 2 ? core : make(), "/api/join", {contact:`p${i}@karlo.fi`, password:"secret123", first:"П" + i, consent:true}, {"x-forwarded-for":"10.0.0." + i, "cf-connecting-ip":"10.0.0." + i})));
ok(all.every(r => r.status === 200), "30 new accounts at the same time: " + [...new Set(all.map(r => r.status))]);
const v = await (await call(core, "/core/verify", null, {"x-core-key":"k"})).json(); ok(v.ok === true, "the chain of the journal is whole " + JSON.stringify(v));
ok(db.prepare("SELECT COUNT(*) c FROM (SELECT prev FROM events GROUP BY prev HAVING COUNT(*)>1)").get().c === 0, "no fork");
console.log(fails ? fails + " FAILED" : "all good"); process.exit(fails ? 1 : 0);
