/* Karlo Core: the READER — the vision model reads an idea's picture and picks the kit's settings (design.mjs /api/design/read).
   Run: node core/test/read.mjs   (Node 22+, uses node:sqlite; Workers AI imitated) */
import {DatabaseSync} from "node:sqlite";
import {makeDesign} from "../design.mjs";
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const db = new DatabaseSync(":memory:");
const store = {run:async (s, ...a) => { db.prepare(s).run(...a); return {}; }, all:async (s, ...a) => db.prepare(s).all(...a), first:async (s, ...a) => db.prepare(s).get(...a) || null};
const B = new Map(), blobs = {has:async h => B.has(h), get:async h => B.get(h) || null, put:async (h, b) => { B.set(h, b); }};
let eye = 0, lastPrompt = "", answer = {params:{type:"HEAVY", rw:"6", gun:137, guns:"3", skirt:"on", L:999, evil:"x"}, seen:"Шесть катков, длинная пушка"};
const AI = {run:async (model, inp) => { const c = inp.messages[0].content; if(Array.isArray(c)){ eye++; lastPrompt = c[0].text;
  if(!/^data:image\/jpeg;base64,/.test(c[1].image_url.url)) throw new Error("no picture"); return {response:JSON.stringify(answer)}; } throw new Error("text?"); }};
const D = makeDesign({store, blobs, env:{AI, DESIGN_READ_DAY:"3"}, cors:() => ({}), log:() => {}});
const call = body => D.handle(new Request("https://x/api/design/read", {method:"POST", body:JSON.stringify(body)}), "/api/design/read");
const jpg = n => { const b = Buffer.alloc(4000, n); b[0] = 0xff; b[1] = 0xd8; return "data:image/jpeg;base64," + b.toString("base64"); };
const fields = {type:{label:"Model", v:["medium", "heavy", "light"], names:["Medium", "Heavy", "Light"]}, gun:{label:"Gun length, %", r:[50, 150, 5]},
  rw:{label:"Road wheels", v:["auto", "4", "5", "6", "7"]}, guns:{label:"Guns", v:["auto", "1", "2"]}, skirt:{label:"Track skirts", v:["auto", "on", "off"]}};

let r = await call({kind:"tank", lang:"ru", object:"tank", img:jpg(1), fields}), j = await r.json();
ok(r.status === 200 && eye === 1, "the picture goes to the vision model once");
ok(j.params.type === "heavy" && j.params.rw === "6" && j.params.skirt === "on", "values are matched to the kit's own options (any case)");
ok(j.params.gun === 135, "numbers are clamped to the range and its step (137 → 135)");
ok(!("guns" in j.params) && !("L" in j.params) && !("evil" in j.params), "a value outside the options and fields the kit did not send are dropped");
ok(j.seen === "Шесть катков, длинная пушка", "a short sentence for the child comes back");
ok(/FLAT laser-cut 3 mm/.test(lastPrompt) && /no tubes/.test(lastPrompt) && /Russian/.test(lastPrompt) && /heavy = Heavy/.test(lastPrompt), "the prompt names flat plywood parts, no tubes, the child's language and the options");

r = await call({kind:"tank", lang:"ru", object:"tank", img:jpg(1), fields}); j = await r.json();
ok(j.cached && eye === 1, "the same picture is not read twice");

r = await call({kind:"tank", lang:"ru", img:"data:text/html;base64,AAAA", fields}); ok(r.status === 400, "only jpeg/webp/png pictures");
r = await call({kind:"tank", lang:"ru", img:jpg(2), fields:{"bad key!":{v:["a"]}}}); ok(r.status === 400, "bad fields are refused");
r = await call({kind:"tank", lang:"ru", id:"0123456789abcdef01234567", fields}); ok(r.status === 404, "an unknown picture id is not found");

/* a picture the core drew itself is read by its id */
await D.handle(new Request("https://x/api/design/health"), "/api/design/health");
const pic = Buffer.from(jpg(5).split(",")[1], "base64"); B.set("hh", pic);
await store.run("INSERT INTO design_img(id, prompt, seed, h, at, meta, ct) VALUES(?,?,?,?,?,?,?)", "aaaaaaaaaaaaaaaaaaaaaaaa", "p", 1, "hh", 1, JSON.stringify({object:"heavy tank"}), "image/jpeg");
r = await call({kind:"tank", lang:"en", id:"aaaaaaaaaaaaaaaaaaaaaaaa", fields}); j = await r.json();
ok(r.status === 200 && eye === 2 && /"heavy tank"/.test(lastPrompt), "a stored picture is read by its id, with the object it was drawn for");

r = await call({kind:"tank", lang:"fi", img:jpg(3), fields}); await r.json();
r = await call({kind:"tank", lang:"fi", img:jpg(4), fields}); j = await r.json();
ok(r.status === 429 && j.error === "busy", "over the daily limit → busy");

answer = "nonsense";
const D2 = makeDesign({store:{run:async (s, ...a) => { db.prepare(s).run(...a); return {}; }, all:store.all, first:store.first}, blobs, env:{AI:{run:async () => ({response:"no json here"})}}, cors:() => ({}), log:() => {}});
r = await D2.handle(new Request("https://x/api/design/read", {method:"POST", body:JSON.stringify({kind:"car", lang:"en", img:jpg(9), fields})}), "/api/design/read");
ok(r.status === 502, "an answer without JSON is an honest error");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED"); process.exit(fails ? 1 : 0);
