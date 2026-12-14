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
  txt++; const u = inp.messages[1].content, dir = /Invent 10 concepts/.test(u), more = /MORE concepts/.test(u);
  const P = ["crossed profiles slotted", "ribs spine sliceform", "stacked layers dowels", "frame skeleton struts", "segments chain hinged", "faceted shell panels", "box finger joints", "lamp panels backlit", "wheels axle strips", "wall relief frame", "puzzle interlocking pieces", "rocking base curved"];
  /* the first answer repeats one principle three times: the check must ask again */
  const list = Array.from({length:10}, (_, i) => { const k = more ? 10 + (i % 2) : (i < 3 ? 0 : i);
    return {principle:dir ? P[k] : "stacked layers dowels", volume:dir ? P[k] + " volume" : "layers", joints:"slots", parts:"body x" + (i + 2), moving:"none", function:"toy",
      look:dir ? "elephant " + P[k] : "elephant pose " + ["sitting", "walking", "trunk up", "lying", "big ears", "baby", "running", "standing", "sleeping", "dancing"][i] + (more ? " v2" : ""), nearest:keys[i % 11], title:"Слоник " + i, desc:"описание", how:"вырезаем и вставляем в пазы", features:["a"]}; });
  return {response:"Sure! " + JSON.stringify({object:"elephant", ideas:list})};
}};
const D = makeDesign({store, blobs, env:{AI, DESIGN_IMG_DAY:"5", DESIGN_IMG_IP:"4"}, cors:() => ({}), log:() => {}});
const post = async b => { const r = await D.handle(new Request("https://x/api/design/ideas", {method:"POST", body:JSON.stringify(b)}), "/api/design/ideas"); return [r.status, await r.json()]; };
let [s, j] = await post({q:"слоник", lang:"ru", level:"dir"});
ok(s === 200 && j.ideas.length === 10, "ten directions");
ok(new Set(j.ideas.map(x => x.eng.principle)).size === j.ideas.length && j.ideas.length >= 9, "repeated principles are thrown out and asked for again (" + j.ideas.length + ")");
ok(txt === 2, "a second engineering call filled the gap");
ok(j.ideas.every(x => x.how && x.eng.volume && x.eng.joints), "each concept explains how it is made");
ok(j.ideas.every(x => /^\/api\/design\/img\/[0-9a-f]{24}$/.test(x.img)), "each idea has its own picture");
[s] = await post({q:"слоник", lang:"ru", level:"dir"}); ok(s === 200 && txt === 2, "the same request comes from the cache");
ok(db.prepare("SELECT COUNT(*) AS n FROM design_kb").get().n >= 9, "the principles are remembered in the knowledge base");
const d0 = j.ideas[0]; let v;
[s, v] = await post({q:"слоник", lang:"ru", level:"var", dir:d0}); ok(s === 200 && v.ideas.length === 10 && v.ideas.every(x => x.con === d0.con && x.eng.principle === d0.eng.principle), "ten versions keep the construction principle");
[s, v] = await post({q:"слоник", lang:"ru", level:"ref", base:v.ideas[3]}); ok(s === 200 && v.ideas.every(x => x.con === d0.con && x.eng.principle === d0.eng.principle), "refinements keep the construction");
[s] = await post({q:"слоник", lang:"ru", level:"var"}); ok(s === 400, "a version without its direction is refused");
const get = async id => D.handle(new Request("https://x/api/design/img/" + id), "/api/design/img/" + id);
ok(/Built as crossed profiles slotted/.test(j.ideas[0].pic) && /birch plywood/.test(j.ideas[0].pic), "the picture prompt is built from the engineering description");
let r = await get(j.ideas[0].img.slice(-24)); ok(r.status === 200 && r.headers.get("content-type") === "image/jpeg", "a picture is drawn");
r = await get(j.ideas[0].img.slice(-24)); ok(r.status === 200 && img === 1, "the second time it comes from the store");
for(let i = 1; i < 4; i++) await get(j.ideas[i].img.slice(-24));
r = await get(j.ideas[5].img.slice(-24)); ok(r.status === 429, "a visitor's daily limit answers «busy»");
r = await get("0".repeat(24)); ok(r.status === 404, "an unknown picture is not found");
console.log(fails ? `\n${fails} failed` : "\nall design tests passed"); process.exit(fails ? 1 : 0);
