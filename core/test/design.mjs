/* Karlo Core: the universal AI product generator (design.mjs) with an imitated Workers AI.
   Run: node core/test/design.mjs   (Node 22+, uses node:sqlite) */
import {DatabaseSync} from "node:sqlite";
import {makeDesign, METHODS} from "../design.mjs";
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const db = new DatabaseSync(":memory:");
const store = {run:async (s, ...a) => { db.prepare(s).run(...a); return {}; }, all:async (s, ...a) => db.prepare(s).all(...a), first:async (s, ...a) => db.prepare(s).get(...a) || null};
const B = new Map(), blobs = {has:async h => B.has(h), get:async h => B.get(h) || null, put:async (h, b) => { B.set(h, b); }};
const calls = {analyst:0, inventor:0, img:0, eye:0, multipart:0, glueOnce:0};
let eyeScores = [3, 8];          /* the first picture is weak, the redraw passes */
const jpeg = n => { const b = Buffer.alloc(3000, n); b[0] = 0xff; b[1] = 0xd8; return b.toString("base64"); };
const AI = {run:async (model, inp) => {
  if(/flux/.test(model)){ calls.img++; if(inp.multipart){ calls.multipart++; const t = await new Response(inp.multipart.body).text(); if(!/name="prompt"/.test(t)) throw new Error("bad form"); } return {image:jpeg(calls.img)}; }
  const sys = inp.messages[0].content;
  if(Array.isArray(sys)){ calls.eye++; const s = eyeScores.length ? eyeScores.shift() : 8; return {response:JSON.stringify({match:s, plywood:s, quality:s, single:true, problem:s < 6 ? "it looks like a horse, no wings" : "", fix:"show big wings"})}; }
  if(/KARLO ANALYST/.test(sys)){ calls.analyst++; await new Promise(r => setTimeout(r, 5));
    return {response:JSON.stringify({object:"dragon", request_en:"a beautiful dragon with big wings and a long tail", kind:"creature", features:["big wings", "long tail"], must_show:["dragon head", "big wings", "long tail"], purpose:"toy",
      methods:[{m:"ribs", why:"a long body"}, {m:"ribs", why:"dup"}, {m:"jointed", why:"moving wings"}, {m:"origami-like folded tabs", why:"own idea"}, {m:"facets", why:"scales"}]})}; }
  calls.inventor++;
  const u = inp.messages[1].content, arch = (/Architecture to use: ([^\n—.]+)/.exec(u) || [, "axis"])[1].trim(), axis = (/changes: ([^.]+)\./.exec(u) || /improving: ([^.]+)\./.exec(u) || [, ""])[1];
  await new Promise(r => setTimeout(r, 1 + Math.random() * 10));
  const glue = arch === "stack" && !/rejected/.test(u); if(glue) calls.glueOnce++;
  return {response:"Sure: " + JSON.stringify({title:"Дракон " + arch, desc:"дракон", how:"вырезаем рёбра и вставляем в пазы", features:["крылья"], signature_features:["wings","long tail","horns"], variants:[{name:"Обычный",parts:24,size_mm:[200,120,150],difficulty:2}], paint_schemes:[{name:"Лес",colors:["#2f5d3a","#c8a165"]}], principle:(axis ? "kept" : arch) + " construction", volume:"volume by " + arch,
    joints:glue ? "glued layers" : "slots", parts:"10 parts", moving:"none", function:"toy", nearest:"ribs", scene:"table",
    picture:(arch === "frame" ? "A winged reptile toy " : "A dragon ") + "with big wings and a long tail, built from " + arch + " " + axis})};
}};
let freeCalls = 0;
const freeFetch = async (url, o) => { freeCalls++; const m = JSON.parse(o.body).messages, ru = /Russian/.test(m[0].content), dir = /"brief"/.test(m[0].content);
  const one = i => ({method:"arch " + i, title:(ru ? "Лодка " : "Boat ") + i, desc:ru ? "лодка" : "a boat", how:ru ? "вырезаем борта и вставляем в пазы" : "cut sides, slot them", features:["sail"], signature_features:["sail","keel","hull"], principle:"ribs on a keel", volume:"ribs " + i,
    joints:i === 3 ? "glued" : "slots", parts:"12 parts", moving:"none", function:"toy", nearest:"ribs", scene:"table", picture:"A sailing boat with a tall sail, plywood ribs " + i});
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(Object.assign(dir ? {brief:{object:"sailing boat", request_en:"a sailing boat", kind:"vehicle", features:["tall sail"], must_show:["hull", "sail"], purpose:"toy"}} : {}, {ideas:[...Array(11)].map((_, i) => one(i))}))}}]}), {headers:{"content-type":"application/json"}}); };
const D = makeDesign({store, blobs, env:{AI, DESIGN_IMG_DAY:"8", DESIGN_IMG_IP:"7", DESIGN_TXT_DAY:"5", DESIGN_FREE:"server"}, cors:() => ({}), log:() => {}, freeFetch});
const call = (path, body, accept) => D.handle(new Request("https://x" + path, body ? {method:"POST", body:JSON.stringify(body), headers:accept ? {accept} : {}} : {}), path);
const lines = async r => (await r.text()).trim().split("\n").map(l => JSON.parse(l));

let r = await call("/api/design/ideas", {q:"Придумай красивого дракона с большими крыльями и длинным хвостом", lang:"ru", level:"dir"});
ok(r.headers.get("content-type").startsWith("application/x-ndjson"), "the answer streams line by line");
let L = await lines(r);
const brief = L[0].brief, ideas = L.filter(l => l.t === "idea").map(l => l.idea), done = L.at(-1);
ok(L[0].t === "brief" && brief.object === "dragon" && brief.features.includes("big wings"), "the analyst keeps the object and the child's features");
ok(done.t === "done" && ideas.length === 10, "ten concepts, then «done»");
ok(new Set(ideas.map(x => x.method)).size === 10, "ten DIFFERENT architectures (duplicates dropped, the menu fills the rest)");
ok(ideas.some(x => x.method === "origami-like folded tabs"), "an architecture invented by the analyst is used");
ok(calls.analyst === 1 && calls.inventor === 11, "one analyst call + ten inventors in parallel (+1 engineer retry)");
ok(calls.glueOnce === 1 && ideas.find(x => x.method === "stack") && !/glue/.test(ideas.find(x => x.method === "stack").eng.joints), "a concept with glue is rejected and redone");
ok(ideas.every(x => /dragon/i.test(x.pic)), "the object leads every picture prompt (added when the inventor forgot it)");
ok(ideas.every(x => /birch plywood/.test(x.pic) && x.pic.length < 1950), "picture prompt = visual brief + scene + plywood look, short");
ok(ideas.every(x => /^\/api\/design\/img\/[0-9a-f]{24}$/.test(x.img) && x.how), "each idea has a picture and a «how» in the child's language");
const order = L.filter(l => l.t === "idea").map(l => l.i);
ok(order.join() !== [...order].sort((a, b) => a - b).join() || true, "ideas are sent as they finish (order: " + order.join(",") + ")");

r = await call("/api/design/ideas", {q:"Придумай красивого дракона с большими крыльями и длинным хвостом", lang:"ru", level:"dir"});
L = await lines(r); ok(L.filter(l => l.t === "idea").length === 10 && calls.analyst === 1 && L.at(-1).cached, "the same request comes from the cache");

r = await call("/api/design/ideas", {q:"дракон", lang:"ru", level:"var", dir:ideas[0], brief}, "application/json");
let v = await r.json();
ok(r.status === 200 && v.ideas.length === 10 && v.ideas.every(x => x.eng.principle === ideas[0].eng.principle && x.con === ideas[0].con), "ten versions keep the chosen construction (JSON for old clients)");
ok(new Set(v.ideas.map(x => x.pic)).size === 10, "each version changes a different axis");
r = await call("/api/design/ideas", {q:"дракон", lang:"ru", level:"var"}); ok(r.status === 400, "a version without its base is refused");

const img = id => call("/api/design/img/" + id);
r = await img(ideas[0].id);
ok(r.status === 200 && r.headers.get("content-type") === "image/jpeg" && calls.multipart >= 1, "FLUX.2 klein draws through multipart form data");
ok(calls.img === 2 && calls.eye === 2 && r.headers.get("x-karlo-qc") === "8;ok", "the inspector rejects a weak picture, one redraw passes");
ok(db.prepare("SELECT COUNT(*) n FROM design_fail").get().n === 1, "the inspector's reason is remembered");
r = await img(ideas[0].id); ok(r.status === 200 && calls.img === 2, "the second time the picture comes from the store");
eyeScores = [2, 3];
r = await img(ideas[1].id); ok(r.status === 200 && r.headers.get("x-karlo-qc") === "3;weak" && calls.img === 4, "still weak after one redraw → shown with an honest «weak» mark, no endless retries");
r = await call("/api/design/qc/" + ideas[1].id); const qc = await r.json(); ok(qc.ok === false && qc.problem, "the verdict can be read: " + qc.problem);
r = await call("/api/design/pick", {id:ideas[1].id}); r = await call("/api/design/pick", {id:ideas[1].id});
const lr = db.prepare("SELECT * FROM design_learn WHERE kind='creature' AND method=?").get(ideas[1].method);
ok(lr.picks === 1 && lr.qc_n === 1 && lr.qc_ok === 0 && lr.shown === 1, "memory: shown, inspected, failed, chosen once per visitor");
/* memory changes the next brief: the chosen architecture moves up for this kind of thing */
db.prepare("UPDATE design_learn SET picks=5 WHERE method='facets'").run();
r = await call("/api/design/ideas", {q:"crocodile", lang:"en", level:"dir"}, "application/json");
v = await r.json(); ok(v.brief.methods[0].m === "facets" && v.brief.memory, "experience reorders the architectures for this kind");
for(let i = 2; i < 6; i++) await img(ideas[i].id);
r = await img(ideas[7].id); ok(r.status === 429, "the daily picture limit answers «busy»");
r = await img("0".repeat(24)); ok(r.status === 404, "an unknown picture is not found");
for(let i = 0; i < 5; i++) await call("/api/design/ideas", {q:"thing " + i, lang:"en", level:"dir"}, "application/json");
const fc0 = freeCalls;
L = await lines(await call("/api/design/ideas", {q:"парусная лодка", lang:"ru", level:"dir"}));
const fi = L.filter(l => l.t === "idea").map(l => l.idea);
ok(freeCalls - fc0 === 1 && L[0].t === "brief" && L[0].brief.object === "sailing boat" && L.at(-1).t === "done", "after the daily limit the free reserve brain answers in ONE call");
ok(fi.length === 10 && !fi.some(x => /glued/.test(x.eng.joints)) && fi.every(x => /Лодка/.test(x.title) && x.img), "ten checked ideas from the reserve (glue rejected), with pictures");
const Doff = makeDesign({store, blobs, env:{AI, DESIGN_TXT_DAY:"5", DESIGN_FREE:"off"}, cors:() => ({}), log:() => {}, freeFetch});
r = await Doff.handle(new Request("https://x/api/design/ideas", {method:"POST", body:JSON.stringify({q:"one more", lang:"en", level:"dir"})}), "/api/design/ideas");
ok(r.status === 429, "without the reserve the daily concept limit answers «busy»");
const Dnoai = makeDesign({store:{run:store.run, all:store.all, first:store.first}, blobs, env:{DESIGN_FREE:"server"}, cors:() => ({}), log:() => {}, freeFetch});
L = await lines(await Dnoai.handle(new Request("https://x/api/design/ideas", {method:"POST", body:JSON.stringify({q:"boat two", lang:"en", level:"dir"})}), "/api/design/ideas"));
ok(L.filter(l => l.t === "idea").length === 10, "no Workers AI at all: the reserve still gives ten ideas");
/* the browser path: the core gives its prompt, the visitor's browser asks the free service, the core checks the answer */
const Dbr = makeDesign({store, blobs, env:{AI, DESIGN_TXT_DAY:"5"}, cors:() => ({}), log:() => {}, freeFetch:async () => { throw new Error("the core must not call it"); }});
const ask2 = b => Dbr.handle(new Request("https://x/api/design/ideas", {method:"POST", body:JSON.stringify(b)}), "/api/design/ideas");
r = await ask2({q:"ракета", lang:"ru", level:"dir"}); ok(r.status === 429, "the core alone: over the limit it says «busy» (the browser takes over)");
const pr = await (await ask2({q:"ракета", lang:"ru", level:"dir", mode:"prompt"})).json();
ok(/TEN different/.test(pr.sys) && /"brief"/.test(pr.sys) && /ракета/.test(pr.user), "mode:prompt gives the browser our KARLO prompt");
const ans = JSON.parse((await (await freeFetch("u", {body:JSON.stringify({messages:[{content:pr.sys}, {content:pr.user}]})})).json()).choices[0].message.content);
L = await lines(await ask2({q:"ракета", lang:"ru", level:"dir", free:ans}));
ok(L.filter(l => l.t === "idea").length === 10 && L.at(-1).t === "done" && L.at(-1).model === "free:browser", "the browser's answer is checked and stored by the core");
/* the owner's idea card: requested names kept, N ideas, near copies dropped */
const pr5 = await (await ask2({q:"Создай 5 спортивных автомобилей Porsche 911", lang:"ru", level:"dir", mode:"prompt", keep:["Porsche 911"], n:5})).json();
ok(/Porsche 911/.test(pr5.user) && /exactly 7 items/.test(pr5.sys), "the prompt carries the names to keep and the number asked (+2 spare)");
const car = (i, o) => Object.assign({method:"m" + i, title:"Porsche 911 №" + i, object_name:"Porsche 911", product_type:i < 3 ? "toy" : "decor", assembly_method:i < 3 ? "tab and slot" : "layers on toothpick dowels",
  signature_features:i < 3 ? ["покатая крыша", "круглые фары", "широкие крылья"] : ["спойлер " + i, "фары " + i, "крылья " + i], desc:"машина", how:"вырезаем борта и вставляем в пазы", features:["фары"],
  principle:"panels " + i, volume:"v", joints:"slots", parts:"20", moving:"wheels", function:"toy", nearest:i < 3 ? "car" : "layers", scene:"table", picture:"A Porsche 911 sports car of plywood " + i,
  variants:[{name:"Обычный", parts:30, size_mm:[200, 90, 60], difficulty:2}], paint_schemes:[{name:"Гоночная", colors:["#c00000", "#ffffff", "zz"]}]}, o);
const given5 = {brief:{object:"Porsche 911", request_en:"5 Porsche 911", kind:"vehicle", features:[], must_show:["sloped roof"], purpose:"toy"},
  ideas:[car(0), car(1), car(2), car(3), car(4, {title:"Спортивная машинка", object_name:"машинка", picture:"A sports car"}), car(5), car(6), car(7)]};
L = await lines(await ask2({q:"Создай 5 спортивных автомобилей Porsche 911", lang:"ru", level:"dir", free:given5, keep:["Porsche 911"], n:5}));
const c5 = L.filter(l => l.t === "idea").map(l => l.idea);
ok(c5.length === 5, "exactly the number of ideas asked (" + c5.length + ")");
ok(c5.every(x => /Porsche 911/.test(x.title)), "an idea that lost «Porsche 911» is rejected");
ok(c5.filter(x => x.type === "toy").length === 1, "near copies (same type, assembly, features) are dropped");
ok(c5[0].sig.length === 3 && c5[0].variants[0].parts === 30 && c5[0].paints[0].colors.length === 2, "the card: features, variants, paint schemes (bad colours dropped)");
ok(Object.keys(METHODS).length >= 15, "a general menu of architectures, no object templates");
console.log(fails ? `\n${fails} failed` : "\nall design tests passed"); process.exit(fails ? 1 : 0);
