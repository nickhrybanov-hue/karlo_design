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
  + "no people, no text, no logo, no paint, no plastic, no metal parts, no glue, nothing hanging above it, no ring or loop on top.";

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
    await store.run("CREATE TABLE IF NOT EXISTS design_kb(sig TEXT PRIMARY KEY, principle TEXT, n INTEGER, at INTEGER)");   /* the workshop's engineering memory */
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

  /* ---------- the designer THINKS FIRST (owner, Dec 2026: «invent ways to make it, then draw») ----------
     1. an engineering call: ten concepts, each with its own construction principle — how the volume is made from flat 3 mm parts,
        the joints, the parts, moving parts, the function, the look — plus a child's title / explanation in the visitor's language;
     2. a diversity check here, in code: two concepts whose principle + volume words overlap too much count as one; the missing
        ones are asked for again «with principles different from all of these» (up to two more calls), before any picture exists;
     3. only then a picture per concept, its prompt BUILT from that engineering description (the image model gets the construction
        as mandatory context, it does not invent it);
     4. the knowledge base design_kb remembers every principle used; the most used ones are named in the next brief so that most
        new concepts invent something else. */
  const SYS = lang => `You are the chief product designer and mechanical engineer of Karlo Workshop (Tampere). Children design things that are laser cut from FLAT 3 mm birch plywood sheets (300x300 mm) and assembled by hand in a 2-hour class: laser cutting, laser engraving, slot joints, finger/tab joints, stacked layers aligned on toothpick dowels, frames, segments, crossed profiles, ribs on a spine, hinges made of plywood, axles made of plywood strips. There are NO solid, turned, carved or moulded parts, no cylinders, no glue (everything holds by slots, tabs, press fits, wedges or toothpick dowels), no paint, no plastic, no metal, no electronics except an LED in a lamp. A round or complex shape is always built from many flat plywood pieces.
You THINK before you draw: for each concept you first invent the CONSTRUCTION — how the 3D volume is created from flat parts, how the parts join, how many parts and where, how it is assembled, what it does — and check that it can really be cut from 3 mm plywood and assembled by a child.
Different concepts must differ in their ARCHITECTURE (way of making volume, joint principle, body form, number and arrangement of parts, assembly, function, geometry of components). A different colour, stand, engraving or decoration is NOT a different concept. Ten versions of one silhouette with different overlays are forbidden.
Inspiration (not a closed list — invent your own): frame/skeleton, crossed profiles, segments, stacked layers, flat parts assembled into a volume, moving parts, interlocking slots, ribs on a spine (sliceform), shell of facets, combined constructions, mechanisms with plywood axles, boxes, lamps, puzzles, wall reliefs.
Every concept must be clearly recognisable as the child's object.
Write "title", "desc", "how" and "features" in ${LANGN[lang]} for a child (short, natural, correct language); every other field in English.
Answer ONLY with JSON: {"object":"<the object in plain English words only, 1-3 words, e.g. elephant>","ideas":[{"principle":"<construction principle, 3-8 words>","volume":"<how the 3D shape is made from flat parts, 12-25 words, specific>","joints":"<how the parts connect>","parts":"<main parts with counts>","moving":"<moving part, or none>","function":"<toy, decoration, lamp, box, holder…>","look":"<what the finished object looks like: pose, proportions, characteristic details, 15-30 words>","nearest":"<the closest workshop model: ${Object.keys(CONS).join("|")}>","title":"<2-5 words>","desc":"<one sentence>","how":"<one specific sentence for a child: which parts are cut and how they lock together — never a generic phrase>","features":["<2-3 short features>"]}]}`;
  const STOP = new Set("a an the of from and or with on in to into by for each its it is are as at that this two three four five six many several flat plywood parts part 3mm mm made volume shape body figure object create build built using together assemble assembled form piece pieces elephant animal".split(" "));
  const words = s => new Set(String(s || "").toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => w.replace(/(ing|ed|es|s)$/, "")));
  const jac = (a, b) => { let n = 0; a.forEach(w => { if(b.has(w)) n++; }); return n / Math.max(1, Math.min(a.size, b.size)); };
  /* two concepts are «the same» when their principles share most words, or share some and make the volume the same way */
  const sigOf = (x, level) => level === "dir" ? {p:words(x.principle), v:words(x.volume)} : {p:words(x.look + " " + x.parts + " " + x.moving), v:new Set()};
  const same = (a, b, level) => level === "dir" ? jac(a.p, b.p) >= .6 || (jac(a.p, b.p) >= .34 && jac(a.v, b.v) >= .6) : jac(a.p, b.p) >= .75;
  const CYR = /[а-яёіїєґ]/i;
  function clean(x, keep, lang, object){
    if(!x || typeof x !== "object") return null;
    const e = {principle:clip(x.principle, 90), volume:clip(x.volume, 200), joints:clip(x.joints, 160), parts:clip(x.parts, 200), moving:clip(x.moving, 100),
      function:clip(x.function, 60), look:clip(x.look, 260)};
    if(keep) Object.assign(e, {principle:keep.principle, volume:keep.volume || e.volume});
    let con = clip(x.nearest, 12).toLowerCase(); if(keep) con = keep.con; if(!CONS[con]) con = "layers";
    const title = clip(x.title, 60); if(!title || !e.principle || !e.look) return null;
    let how = clip(x.how, 220), desc = clip(x.desc, 200);
    if(/^(ru|uk)$/.test(lang)){ if(!CYR.test(title)) return null; if(!CYR.test(how)) how = ""; if(!CYR.test(desc)) desc = ""; }   /* words for the child stay in the child's language */
    if(object && !new RegExp("\\b" + object.split(" ").pop().replace(/s$/, ""), "i").test(e.look)) return null;   /* versions keep the chosen object */
    if(keep) e.object = keep.object;
    return {con, title, desc, how, features:(Array.isArray(x.features) ? x.features : []).map(f => clip(f, 60)).filter(Boolean).slice(0, 3), eng:e};
  }
  function parse(txt){
    if(txt && typeof txt === "object") return txt;
    const s = String(txt || ""), a = s.indexOf("{"), b = s.lastIndexOf("}");
    if(a < 0 || b <= a) return null;
    try{ return JSON.parse(s.slice(a, b + 1)); }catch(e){ return null; }
  }
  let why = "", used = "";
  const bad = new Set();
  async function ask(messages){
    const list = (env.DESIGN_TXT_MODEL ? [env.DESIGN_TXT_MODEL] : []).concat(TXT_MODELS).filter(m => !bad.has(m));
    let err = null;
    for(const m of list){
      try{ const r = await env.AI.run(m, {messages, max_tokens:4000, temperature:.85}); used = m; return parse(r && (r.response !== undefined ? r.response : r)); }
      catch(e){ err = e; if(/not allowed|5018|5007|No such model|not found/i.test(String(e && e.message))) bad.add(m); else throw e; }
    }
    throw err || new Error("no text model");
  }
  const brief = x => `${x.title} — principle: ${x.eng.principle}; volume: ${x.eng.volume}; joints: ${x.eng.joints}; parts: ${x.eng.parts}; moving: ${x.eng.moving}; look: ${x.eng.look}`;
  async function think(o, kb){
    const pb = o.dir || o.base, keep = o.level === "dir" ? null : {con:pb.con, principle:pb.eng.principle, volume:pb.eng.volume, object:pb.eng.object || ""};
    let task;
    if(o.level === "dir") task = `The child wrote: "${o.q}". Invent 10 concepts with 10 DIFFERENT construction principles for this object.`
      + (kb.length ? ` The workshop has already used these principles often: ${kb.join("; ")}. At least 6 of your 10 must use principles that are NOT in this list.` : "");
    else if(o.level === "var") task = `The child wrote: "${o.q}" and chose this construction: ${brief(o.dir)}. Invent 10 versions that ALL keep this construction principle ("${keep.principle}") but differ in body form, proportions, pose, number and arrangement of parts, geometry of components, moving parts or function (decoration alone does not count).`
      + (o.seen.length ? ` Already shown, do not repeat: ${o.seen.join("; ")}.` : "");
    else task = `The child wrote: "${o.q}" and chose this design: ${brief(o.base)}. Invent 10 refinements of THIS design: keep its idea and its principle ("${keep.principle}"); in each change something real — form, proportions, a component's geometry, a joint, a moving part or the style.`
      + (o.seen.length ? ` Already shown, do not repeat: ${o.seen.join("; ")}.` : "");
    const out = [], sigs = [];
    const take = list => { for(const raw of list || []){ const x = clean(raw, keep, o.lang, keep && keep.object); if(!x) continue; const sg = sigOf(x.eng, o.level);
      if(sigs.some(t => same(t, sg, o.level))) continue; sigs.push(sg); out.push(x); if(out.length === 10) break; } };
    let j = await ask([{role:"system", content:SYS(o.lang)}, {role:"user", content:task}]);
    take(j && j.ideas);
    let object = clip(j && j.object, 40); if(!object || /[^\x20-\x7e]/.test(object)) object = "";      /* a mixed-alphabet name would confuse the picture */
    for(let k = 0; k < 2 && out.length < 10; k++){          /* too similar or too few: ask for the missing ones, different from all chosen */
      const need = 10 - out.length;
      j = await ask([{role:"system", content:SYS(o.lang)}, {role:"user", content:task + ` These ${out.length} are already chosen: ${out.map(x => x.eng.principle + " (" + x.eng.volume + ")").join("; ")}. Invent ${need} MORE concepts whose ${o.level === "dir" ? "construction principle and way of making volume" : "form, parts and geometry"} differ from every one of them. Return exactly ${need} ideas.`}]);
      take(j && j.ideas);
    }
    if(out.length < 6){ why = "few: " + out.length; return null; }
    object = (keep && keep.object) || object || "wooden toy"; out.forEach(x => { x.eng.object = object; });
    return {object, ideas:out};
  }
  const picOf = (object, x) => clip(`A ${object} made of 3 mm plywood: ${x.eng.look}. Built as ${x.eng.principle}: ${x.eng.volume}. Parts: ${x.eng.parts}. Joints: ${x.eng.joints}.`
    + (x.eng.moving && !/^none/i.test(x.eng.moving) ? ` Moving part: ${x.eng.moving}.` : "") + ` Function: ${x.eng.function}.`, 1100) + " " + STYLE;

  async function ideas(req){
    const b = await req.json().catch(() => ({}));
    const q = clip(b.q, 80), lang = LANGN[b.lang] ? b.lang : "en", level = ["dir", "var", "ref"].includes(b.level) ? b.level : "dir";
    const page = Math.max(0, Math.min(50, (b.page | 0)));
    if(q.length < 2) return fail(req, "short");
    const pick = x => { if(!x || typeof x !== "object" || !CONS[clip(x.con, 12)] || !x.eng) return null;
      const e = x.eng, c = {object:/^[\x20-\x7e]{2,40}$/.test(e.object || "") ? e.object : "", principle:clip(e.principle, 90), volume:clip(e.volume, 200), joints:clip(e.joints, 160), parts:clip(e.parts, 200), moving:clip(e.moving, 100), function:clip(e.function, 60), look:clip(e.look, 260)};
      return c.principle ? {con:clip(x.con, 12), title:clip(x.title, 60), eng:c} : null; };
    const dir = level === "var" ? pick(b.dir) : null, base = level === "ref" ? pick(b.base) : null;
    if((level === "var" && !dir) || (level === "ref" && !base)) return fail(req, "no-base");
    const seen = (Array.isArray(b.seen) ? b.seen : []).map(s => clip(s, 60)).filter(Boolean).slice(-40);
    const key = (await sha(JSON.stringify(["v7", q.toLowerCase(), lang, level, dir, base, page]))).slice(0, 32);
    const hit = await store.first("SELECT j FROM design_ideas WHERE k=?", key);
    if(hit) return json(req, JSON.parse(hit.j));
    if(!env.AI) return fail(req, "no-ai", 503);
    if(!(await spend("txt", TXT_DAY))) return fail(req, "busy", 429);
    const kb = level === "dir" ? (await store.all("SELECT principle FROM design_kb ORDER BY n DESC LIMIT 12")).map(r => r.principle) : [];
    let r = null;
    for(let i = 0; i < 2 && !r; i++){ try{ r = await think({q, lang, level, dir, base, page, seen}, kb); }catch(e){ why = "run: " + clip(e && e.message, 200); log("design think", why); } }
    if(!r) return json(req, {error:"think", why}, 502);
    const now = Date.now();
    for(const [i, x] of r.ideas.entries()){
      x.id = (await sha(key + ":" + i + ":" + JSON.stringify(x.eng))).slice(0, 24);
      x.pic = picOf(r.object, x);                       /* the whole picture prompt: the site may draw it elsewhere when we are busy */
      await store.run("INSERT OR IGNORE INTO design_img(id, prompt, seed, at) VALUES(?,?,?,?)", x.id, x.pic, parseInt(x.id.slice(0, 7), 16), now);
      x.img = "/api/design/img/" + x.id;
      if(level === "dir"){ const sg = [...words(x.eng.principle)].sort().join(" ");
        if(sg) await store.run("INSERT INTO design_kb(sig, principle, n, at) VALUES(?,?,1,?) ON CONFLICT(sig) DO UPDATE SET n=n+1, at=excluded.at", sg, x.eng.principle, now); }
    }
    const out = {object:r.object, level, ideas:r.ideas};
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
