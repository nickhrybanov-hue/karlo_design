/* Karlo Core: the AI product designer (design.mjs) with an imitated Workers AI — ten concepts, cache, pictures, limits.
   Run: node core/test/design.mjs   (Node 22+, uses node:sqlite) */
import {DatabaseSync} from "node:sqlite";
import {makeDesign, CONS} from "../design.mjs";
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const db = new DatabaseSync(":memory:");
const store = {run:async (s, ...a) => { db.prepare(s).run(...a); return {}; }, all:async (s, ...a) => db.prepare(s).all(...a), first:async (s, ...a) => db.prepare(s).get(...a) || null};
const B = new Map(), blobs = {has:async h => B.has(h), get:async h => B.get(h) || null, put:async (h, b) => { B.set(h, b); }};
let txt = 0, img = 0;
const keys = Object.keys(CONS);
const AI = {run:async (model, inp) => {
  if(/flux/.test(model)){ img++; return {image:Buffer.alloc(3000, img).toString("base64")}; }
  txt++; const u = inp.messages[1].content, same = /con "(\w+)"/.exec(u);
  return {response:"Sure! " + JSON.stringify({object:"elephant", ideas:Array.from({length:12}, (_, i) => ({con:same ? same[1] : keys[i % 11], title:"Слоник " + i, desc:"Описание " + i, features:["a", "b"], prompt:"an elephant number " + i}))})};
}};
const D = makeDesign({store, blobs, env:{AI, DESIGN_IMG_DAY:"5", DESIGN_IMG_IP:"4"}, cors:() => ({}), log:() => {}});
const post = async b => { const r = await D.handle(new Request("https://x/api/design/ideas", {method:"POST", body:JSON.stringify(b)}), "/api/design/ideas"); return [r.status, await r.json()]; };
let [s, j] = await post({q:"слоник", lang:"ru", level:"dir"});
ok(s === 200 && j.ideas.length === 10, "ten directions");
ok(new Set(j.ideas.map(x => x.con)).size === 10, "ten different constructions");
ok(j.ideas.every(x => /^\/api\/design\/img\/[0-9a-f]{24}$/.test(x.img)), "each idea has its own picture");
[s] = await post({q:"слоник", lang:"ru", level:"dir"}); ok(s === 200 && txt === 1, "the same request comes from the cache");
const d0 = j.ideas[0]; let v;
[s, v] = await post({q:"слоник", lang:"ru", level:"var", dir:d0}); ok(s === 200 && v.ideas.length === 10 && v.ideas.every(x => x.con === d0.con), "ten versions keep the direction");
[s, v] = await post({q:"слоник", lang:"ru", level:"ref", base:v.ideas[3]}); ok(s === 200 && v.ideas.every(x => x.con === d0.con), "refinements keep the construction");
[s] = await post({q:"слоник", lang:"ru", level:"var"}); ok(s === 400, "a version without its direction is refused");
const get = async id => D.handle(new Request("https://x/api/design/img/" + id), "/api/design/img/" + id);
let r = await get(j.ideas[0].img.slice(-24)); ok(r.status === 200 && r.headers.get("content-type") === "image/jpeg", "a picture is drawn");
r = await get(j.ideas[0].img.slice(-24)); ok(r.status === 200 && img === 1, "the second time it comes from the store");
for(let i = 1; i < 4; i++) await get(j.ideas[i].img.slice(-24));
r = await get(j.ideas[5].img.slice(-24)); ok(r.status === 429, "a visitor's daily limit answers «busy»");
r = await get("0".repeat(24)); ok(r.status === 404, "an unknown picture is not found");
console.log(fails ? `\n${fails} failed` : "\nall design tests passed"); process.exit(fails ? 1 : 0);
