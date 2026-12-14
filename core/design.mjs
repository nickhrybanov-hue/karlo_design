/* Karlo Core — the AI product designer (owner's brief: CHILD DESCRIBES → AI IMAGINES → CHILD CHOOSES → AI REFINES → CHILD CUSTOMIZES).
   Runs on Cloudflare Workers AI through the binding `AI` (wrangler.toml [ai]); no API keys anywhere.
     POST /api/design/ideas {q, lang, level:"dir"|"var"|"ref", dir?, base?, page?}
          → {object, ideas:[{id, title, desc, con, features[], img}]}  — 10 separate concepts, each with its own picture URL.
          level "dir": ten DIFFERENT ways to make the thing (directions); "var": ten versions inside one direction;
          "ref": ten refinements of one chosen concept (keeps its idea, changes form / proportions / decoration).
     GET  /api/design/img/<id> → a JPEG made for that one concept (FLUX.1 schnell), kept forever and served from the cache.
   Visual concepts only: the editor builds the real plywood geometry from `con` (the construction) — a picture is never a cut file.
   Free-tier guard: a daily limit of text and image calls for the whole site and per visitor (vars DESIGN_IMG_DAY, DESIGN_TXT_DAY,
   DESIGN_IMG_IP); over the limit the answer is 429 «busy» and the site falls back to its own renders. */
import {sha} from "./app.mjs";

/* the best multilingual model this account may use first; one that refuses is skipped (DESIGN_TXT_MODEL puts another in front) */
const TXT_MODELS = ["@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct-fast"];
const IMG_MODEL = "@cf/black-forest-labs/flux-1-schnell";
/* the constructions the workshop really makes (3 mm birch, laser) — the model must pick one of these for each concept */
export const CONS = {
  layers:"layered 3D figure: 3-4 stacked birch plywood layers glued face to face, standing on a small plywood base",
  stand:"flat cut-out figure standing upright in a slotted plywood base, laser-engraved details",
  cross:"3D figure made of two plywood profiles slotted together crosswise, standing on a round base",
  ribs:"3D puzzle model built from parallel plywood ribs on a spine (sliceform), assembled without glue",
  panel:"wall art panel: layered plywood picture inside a plywood frame, hanging on a nail",
  plaque:"round birch plywood plaque with a detailed laser-engraved illustration, dark burnt lines",
  tag:"small flat plywood keychain pendant with engraved details, a round hole with a metal key ring",
  lamp:"layered plywood night light: cut-out scene panels lit from behind by a warm LED",
  phone:"plywood phone stand with decorative shaped side panels",
  box:"plywood box with finger joints and a hinged lid, the design engraved and cut on the lid",
  chest:"small plywood chest of drawers with finger joints, decorated fronts",
  car:"plywood toy vehicle with turning wheels on plywood axles, finger-jointed body",
  plane:"plywood model airplane assembled from slotted flat parts, propeller turns",
  house:"plywood model house with finger-jointed walls, cut-out windows, an opening door",
  shelf:"small plywood wall shelf assembled on slots",
  feeder:"plywood bird feeder / bird house with a pitched roof on tabs",
  tray:"plywood plate / tray with a raised rim of stacked rings",
  frame:"plywood photo frame on a stand, decorative cut-outs",
  keys:"plywood wall key holder with hooks and a shaped back board",
  puzzle:"flat jigsaw puzzle cut from 3 mm plywood inside its own frame, engraved picture",
  ornament:"3D ornament of two plywood parts slotted crosswise, hanging on a thread"
};
const STYLE = "Professional product photo of a real handmade wooden object made ONLY of 3 mm birch plywood, laser cut: visible thin plywood layers on the edges, "
  + "laser-darkened brown cut edges, natural pale birch wood grain, crisp engraved lines, accurate proportions, clean construction with real slots and tabs. "
  + "One single object, centered, three-quarter view from slightly above, soft studio light, realistic shadow, plain warm light-grey seamless background, sharp focus, "
  + "no people, no text, no logo, no paint, no plastic, no metal parts, no rings or hooks on top unless they are part of the design.";

const LANGN = {ru:"Russian", fi:"Finnish", uk:"Ukrainian", en:"English"};
const clip = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const day = () => new Date().toISOString().slice(0, 10);

export function makeDesign({store, blobs, env, cors, log = console.log}){
  const lim = (k, d) => { const v = +env[k]; return v > 0 ? v : d; };
  const IMG_DAY = lim("DESIGN_IMG_DAY", 110), TXT_DAY = lim("DESIGN_TXT_DAY", 30), IMG_IP = lim("DESIGN_IMG_IP", 60);
  let ready = null;
  const init = () => ready || (ready = (async () => {
    await store.run("CREATE TABLE IF NOT EXISTS design_ideas(k TEXT PRIMARY KEY, j TEXT, at INTEGER)");
    await store.run("CREATE TABLE IF NOT EXISTS design_img(id TEXT PRIMARY KEY, prompt TEXT, seed INTEGER, h TEXT DEFAULT '', at INTEGER)");
    await store.run("CREATE TABLE IF NOT EXISTS design_use(k TEXT PRIMARY KEY, n INTEGER)");
  })());
  const json = (req, o, status = 200, cache) => new Response(JSON.stringify(o), {status, headers:Object.assign({"content-type":"application/json; charset=utf-8", "cache-control":cache || "no-store"}, cors(req))});
  const fail = (req, code, status = 400) => json(req, {error:code}, status);
  /* counters: the whole site per day, and one visitor per day (by a hash of the address, never the address itself) */
  async function spend(kind, max, ipKey, ipMax){
    const k = kind + ":" + day(), r = await store.first("SELECT n FROM design_use WHERE k=?", k);
    if(r && r.n >= max) return false;
    if(ipKey){ const ki = kind + ":" + day() + ":" + ipKey, ri = await store.first("SELECT n FROM design_use WHERE k=?", ki);
      if(ri && ri.n >= ipMax) return false;
      await store.run("INSERT INTO design_use(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1", ki); }
    await store.run("INSERT INTO design_use(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1", k);
    return true;
  }
  const who = async req => (await sha("ip:" + (req.headers.get("cf-connecting-ip") || "?") + ":" + day())).slice(0, 16);

  /* ---------- the designer's thinking: one text call → ten concepts ---------- */
  function brief(o){
    const cons = Object.entries(CONS).map(([k, v]) => `${k}: ${v}`).join("\n");
    const sys = `You are the lead industrial designer of Karlo Workshop (Tampere): children design wooden things that are laser cut from 3 mm birch plywood and assembled in a 2-hour class.
You think like a professional product designer: every concept is a REAL, buildable plywood product, clearly recognisable as what the child asked for, never abstract.
Constructions the workshop can make (use the key in "con"):
${cons}
Answer ONLY with JSON: {"object":"<what the child wants, in English, 1-4 words>","ideas":[{"con":"<key>","title":"<2-5 words in ${LANGN[o.lang]}>","desc":"<one short sentence in ${LANGN[o.lang]} for a child>","features":["<2-4 short design features in ${LANGN[o.lang]}>"],"prompt":"<English, 25-45 words: exactly what the photo shows — the object, its pose/shape, parts, layers, engraved details, how it is built from this construction>"}]}
Titles are short, natural and precise (e.g. "Elephant night light", "Layered elephant on a stand") — never silly mixes of two animals or impossible features; features are real plywood details (layers, engraving, slots, moving parts), never paint, plastic or electronics except an LED in a night light.
Exactly 10 ideas. Every idea must be a clearly different design (not the same picture with another colour or angle). Keep the child's object in every idea.`;
    let task;
    if(o.level === "dir") task = `The child wrote: "${o.q}". Give 10 DIFFERENT directions — 10 different constructions (all different "con" values), the most interesting and fitting ones for this object first.`;
    else if(o.level === "var") task = `The child wrote: "${o.q}" and chose the direction "${o.dir.title}" (construction "${o.dir.con}": ${o.dir.desc}). Give 10 different versions of THIS direction: all with con "${o.dir.con}", the same object, but different poses, shapes, styles, decorations, sizes and details. Page ${o.page + 1}: avoid these already shown: ${(o.seen || []).join("; ") || "none"}.`;
    else task = `The child wrote: "${o.q}" and chose this design: "${o.base.title}" — ${o.base.desc} (construction "${o.base.con}", picture: ${o.base.prompt}). Give 10 refinements of THIS design: keep its main idea, object and construction "${o.base.con}", change only the form, proportions, decorative elements, construction details or style a little in each. Page ${o.page + 1}. Already shown: ${(o.seen || []).join("; ") || "none"}.`;
    return [{role:"system", content:sys}, {role:"user", content:task}];
  }
  function parse(txt){
    if(txt && typeof txt === "object") return txt;
    const s = String(txt || ""), a = s.indexOf("{"), b = s.lastIndexOf("}");
    if(a < 0 || b <= a) return null;
    try{ return JSON.parse(s.slice(a, b + 1)); }catch(e){ return null; }
  }
  let why = "", used = "";
  const bad = new Set();
  async function think(o){
    const list = (env.DESIGN_TXT_MODEL ? [env.DESIGN_TXT_MODEL] : []).concat(TXT_MODELS).filter(m => !bad.has(m));
    let r = null, err = null;
    for(const m of list){
      try{ r = await env.AI.run(m, {messages:brief(o), max_tokens:2600, temperature:o.level === "dir" ? .7 : .9}); used = m; break; }
      catch(e){ err = e; if(/not allowed|5018|5007|No such model|not found/i.test(String(e && e.message))) bad.add(m); else throw e; }
    }
    if(!r) throw err || new Error("no text model");
    const j = parse(r && (r.response !== undefined ? r.response : r));
    if(!j || !Array.isArray(j.ideas)){ why = "parse: " + clip(JSON.stringify(r), 300); return null; }
    const seenCon = new Set(), out = [];
    for(const x of j.ideas){
      let con = clip(x && x.con, 12).toLowerCase(); if(o.level !== "dir") con = (o.dir || o.base).con; else if(!CONS[con]) con = "";
      if(!con || (o.level === "dir" && seenCon.has(con))) continue;
      const title = clip(x.title, 60), prompt = clip(x.prompt, 400); if(!title || !prompt) continue;
      seenCon.add(con);
      out.push({con, title, desc:clip(x.desc, 200), features:(Array.isArray(x.features) ? x.features : []).map(f => clip(f, 60)).filter(Boolean).slice(0, 4), prompt});
      if(out.length === 10) break;
    }
    if(out.length < 4) why = "few: " + out.length + " of " + j.ideas.length;
    return out.length >= 4 ? {object:clip(j.object, 40) || o.q, ideas:out} : null;
  }

  async function ideas(req){
    const b = await req.json().catch(() => ({}));
    const q = clip(b.q, 80), lang = LANGN[b.lang] ? b.lang : "en", level = ["dir", "var", "ref"].includes(b.level) ? b.level : "dir";
    const page = Math.max(0, Math.min(50, (b.page | 0)));
    if(q.length < 2) return fail(req, "short");
    const pick = x => x && typeof x === "object" && CONS[clip(x.con, 12)] ? {con:clip(x.con, 12), title:clip(x.title, 60), desc:clip(x.desc, 200), prompt:clip(x.prompt, 400)} : null;
    const dir = level === "var" ? pick(b.dir) : null, base = level === "ref" ? pick(b.base) : null;
    if((level === "var" && !dir) || (level === "ref" && !base)) return fail(req, "no-base");
    const seen = (Array.isArray(b.seen) ? b.seen : []).map(s => clip(s, 60)).filter(Boolean).slice(-40);
    const key = (await sha(JSON.stringify(["v4", q.toLowerCase(), lang, level, dir && [dir.con, dir.title], base && [base.con, base.title, base.prompt], page]))).slice(0, 32);
    const hit = await store.first("SELECT j FROM design_ideas WHERE k=?", key);
    if(hit) return json(req, JSON.parse(hit.j));
    if(!env.AI) return fail(req, "no-ai", 503);
    if(!(await spend("txt", TXT_DAY))) return fail(req, "busy", 429);
    let r = null;
    for(let i = 0; i < 2 && !r; i++){ try{ r = await think({q, lang, level, dir, base, page, seen}); }catch(e){ why = "run: " + clip(e && e.message, 200); log("design think", why); } }
    if(!r) return json(req, {error:"think", why}, 502);
    const now = Date.now();
    for(const [i, x] of r.ideas.entries()){
      x.id = (await sha(key + ":" + i + ":" + x.prompt)).slice(0, 24);
      const seed = parseInt(x.id.slice(0, 7), 16);
      x.pic = `${x.prompt} Construction: ${CONS[x.con]}. ${STYLE}`;            /* the whole picture prompt: the site may draw it elsewhere when we are busy */
      await store.run("INSERT OR IGNORE INTO design_img(id, prompt, seed, at) VALUES(?,?,?,?)", x.id, x.pic, seed, now);
      x.img = "/api/design/img/" + x.id;
    }
    const out = {object:r.object, level, ideas:r.ideas.map(({prompt, ...x}) => Object.assign(x, {prompt}))};
    await store.run("INSERT OR REPLACE INTO design_ideas(k, j, at) VALUES(?,?,?)", key, JSON.stringify(out), now);
    return json(req, out);
  }

  async function image(req, id){
    const row = await store.first("SELECT * FROM design_img WHERE id=?", id);
    if(!row) return fail(req, "not-found", 404);
    const send = bytes => new Response(bytes, {headers:Object.assign({"content-type":"image/jpeg", "cache-control":"public, max-age=31536000, immutable"}, cors(req))});
    if(row.h){ const b = await blobs.get(row.h); if(b) return send(b); }
    if(!env.AI) return fail(req, "no-ai", 503);
    if(!(await spend("img", IMG_DAY, await who(req), IMG_IP))) return fail(req, "busy", 429);
    let bytes = null, why = "";
    try{
      const r = await env.AI.run(IMG_MODEL, {prompt:row.prompt.slice(0, 2000), steps:4});
      const b64 = r && r.image; if(!b64) why = "no image: " + clip(JSON.stringify(r), 200); if(b64){ const s = atob(b64); bytes = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); }
    }catch(e){ why = "run: " + clip(e && e.message, 200); log("design image", why); }
    if(!bytes || bytes.length < 1000) return json(req, {error:"draw", why}, 502);
    const h = await sha(bytes); if(!(await blobs.has(h))) await blobs.put(h, bytes);
    await store.run("UPDATE design_img SET h=? WHERE id=?", h, id);
    return send(bytes);
  }

  async function handle(req, path){
    await init();
    if(path === "/api/design/ideas" && req.method === "POST") return ideas(req);
    const im = /^\/api\/design\/img\/([0-9a-f]{24})$/.exec(path);
    if(im && req.method === "GET") return image(req, im[1]);
    if(path === "/api/design/health") return json(req, {ai:!!env.AI, day:day(), text:used || null});
    return fail(req, "not-found", 404);
  }
  return {handle};
}
