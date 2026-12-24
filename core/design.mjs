/* Karlo Core — KARLO DESIGN universal AI product generator (owner's brief «UNIVERSAL AI PRODUCT GENERATOR», Dec 2026).
   Runs on Cloudflare Workers AI through the binding `AI`; no API keys anywhere.

   MASTER BRAIN (this file) coordinates roles of ONE fast language model + one image model + one vision model:
     ANALYST   1 short call  : any request, any language → a structured brief (object in English, features the child asked for,
                               what must be visible, kind of thing) + the 10 construction architectures that suit THIS object
                               best, picked from a general menu of ways to build volume from flat 3 mm plywood (or its own).
     INVENTOR  10 calls IN PARALLEL, one per architecture → one concept each (title / how in the child's language, engineering
                               fields in English, a picture brief). Ten different architectures = real constructive diversity,
                               not ten wordings of one idea. Each concept is streamed to the visitor the moment it is ready.
     ENGINEER  rules in the prompts + a code check of every concept (object kept, no glue / metal / solid wood / paint…),
                               one retry with the reason.
     ARTIST    the picture prompt = the inventor's short visual brief (object first, its features, the visible construction)
                               + a scene that fits the product + the plywood look, short enough for the image model to read
                               all of it. Image model: FLUX.2 [klein] 4B (multipart input); FLUX.1 schnell as the reserve.
     INSPECTOR the vision model looks at every picture: clearly the requested object with its features? plywood? one product?
                               good design? A weak picture is redrawn once with the inspector's fix; still weak → shown with an
                               honest «not quite» mark (header x-karlo-qc), never as a success.
     MEMORY    design_learn: per kind of thing × architecture — shown, inspected, passed, average score, chosen by children;
                               design_fail: the inspector's reasons. The analyst's ranking follows these numbers and the inventor
                               is told the past failures of its architecture. Stored experience — not «self-learning».

     POST /api/design/ideas {q, lang, level:"dir"|"var"|"ref", brief?, dir?, base?, page?, seen?}
          → application/x-ndjson, one JSON per line: {t:"brief", brief} · {t:"idea", i, idea} … · {t:"done", object, level, n}
            (or {t:"error", error, why}). With accept: application/json → one JSON object at the end (old clients, tests).
     GET  /api/design/img/<id>  → the picture (inspected; header x-karlo-qc: "<score>;<ok|weak>" or "-")
     GET  /api/design/qc/<id>   → the inspector's verdict on that picture
     POST /api/design/pick {id} → a child chose this concept (memory)
   Free-tier guard: daily limits (DESIGN_TXT_DAY concept sets, DESIGN_IMG_DAY pictures incl. redraws, DESIGN_IMG_IP per visitor,
   DESIGN_QC_DAY inspections); over them → «busy»; the site then draws the same prompt elsewhere or shows its own renders. */
import {sha} from "./app.mjs";

const TXT_MODELS = ["@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct-fast"];
const IMG_MODELS = ["@cf/black-forest-labs/flux-2-klein-4b", "@cf/black-forest-labs/flux-1-schnell"];
const EYE_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";     /* natively multimodal: the image goes in the message as a data URI */

/* workshop models the editor can open for «Create my own» (the client maps `con` → a real parametric kit) */
export const CONS = {
  layers:"layered figure", stand:"flat figure in a slotted base", cross:"crossed profiles", ribs:"ribs on a spine", panel:"wall picture",
  plaque:"engraved plaque", tag:"key ring", lamp:"night light", phone:"phone stand", box:"box", chest:"chest of drawers", car:"vehicle",
  plane:"aircraft", house:"house", shelf:"shelf", feeder:"bird house", tray:"tray", frame:"photo frame", keys:"key holder", puzzle:"jigsaw",
  ornament:"crossed ornament"
};

/* a general menu of ARCHITECTURES — ways to build any object from flat 3 mm plywood. Not objects, not templates:
   the analyst picks the ten that suit this object (or writes its own), the inventor applies one each. */
export const METHODS = {
  sliceform:"interlocking grid of cross-sections in two directions (egg-crate / sliceform) that together describe the whole 3D volume",
  ribs:"a row of parallel cross-section ribs threaded on one or two spine strips; the outline of the ribs makes the volume",
  stack:"contour layers stacked face to face (aligned on toothpick dowels), a stepped topographic volume",
  crossed:"two or three full silhouettes slotted into each other at right angles, a light 3D figure",
  panels:"a body of flat panels joined by finger joints / tabs in slots (box-like), with shaped parts attached",
  facets:"a low-poly shell of flat facet panels joined by tabs and slots, a faceted geometric version of the object",
  frame:"an open skeleton of strips and struts with slot joints, a see-through wireframe-like structure",
  bent:"a smooth curved skin of kerf-bent (living hinge) plywood wrapped over a few shaped formers",
  segments:"a chain or stack of polygonal rings / segments that build round or tapering forms",
  jointed:"jointed parts linked by plywood pins and hinges, poseable limbs or moving segments",
  mechanism:"a moving mechanism of plywood only: wheels on strip axles, cranks, cams, levers or gears that make parts move",
  relief:"a layered wall relief / shadow-box picture: cut-out layers at different depths inside a frame",
  lantern:"a light box: lace-like cut-out panels around a warm LED, the object shown in light and shadow",
  scene:"several flat standing silhouettes in a slotted base forming a small diorama scene",
  kit:"a detailed 3D model kit of many small tab-locked parts, like a premium wooden mechanical model",
  container:"a functional container / organiser shaped like the object, with compartments, a lid or drawers",
  engraved:"a flat cut-out shape with rich laser-engraved details and textures, a plaque or a flat toy",
  hybrid:"a combination of two of these architectures in one product"
};
const MKEYS = Object.keys(METHODS);
/* versions and refinements: different AXES of change, so ten variations really differ */
export const AXES = {
  var:["proportions and pose", "number and arrangement of parts", "an added moving or functional feature", "a different purpose (toy, lamp, holder, decoration…)", "engraving versus cut-out decoration",
    "a simpler version for young children", "a richer, more detailed version", "a different base or way of standing", "an extra element taken from the child's words", "a playful character version"],
  ref:["sharper silhouette and proportions", "a stronger, simpler joint layout", "more expressive face / front details", "a smoother outline", "better balance and stability",
    "fewer, bigger parts", "a hidden moving surprise", "a decorative engraved pattern", "a more elegant, premium look", "a cleverer assembly order"]
};

const LANGN = {ru:"Russian", fi:"Finnish", uk:"Ukrainian", en:"English"};
const clip = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const day = () => new Date().toISOString().slice(0, 10);
const ascii = s => /^[\x20-\x7e]+$/.test(s);
const FORBID = /\b(glue[ds]?|glued|gluing|metal|steel|iron|screws?|nails?|bolts?|magnets?|plastic|resin|paint(ed|ing)?|solid wood|carved|wooden dowel rods?)\b/i;
const CYR = /[а-яёіїєґ]/i;

const SCENES = {
  table:"Studio product photograph, three-quarter view from slightly above, standing on a clean light-grey seamless background, soft diffused light, gentle shadow.",
  wall:"Studio photograph, front view, hanging on a plain light wall, soft even light.",
  glow:"Lit from inside by a warm LED, the cut-outs glowing, dim studio with a dark neutral background.",
  desk:"Studio product photograph on a light neutral desk surface, three-quarter view, soft light."
};
const LOOK = "Made entirely of laser-cut 3 mm birch plywood: pale birch grain, thin visible plywood layers on every edge, laser-darkened brown cut edges, crisp laser engraving, real slots and tabs. Photorealistic, high detail, sharp focus, one single product, no text, no people, no paint, no plastic, no metal.";

export function makeDesign({store, blobs, env, cors, log = console.log, freeFetch = (...a) => fetch(...a)}){
  const lim = (k, d) => { const v = +env[k]; return v > 0 ? v : d; };
  const IMG_DAY = lim("DESIGN_IMG_DAY", 50), TXT_DAY = lim("DESIGN_TXT_DAY", 12), IMG_IP = lim("DESIGN_IMG_IP", 40), QC_DAY = lim("DESIGN_QC_DAY", 50), READ_DAY = lim("DESIGN_READ_DAY", 60), READ_IP = lim("DESIGN_READ_IP", 30);
  let ready = false;                           /* a plain flag, never a shared promise: see init in app.mjs */
  const init = async () => { if(ready) return;
    await store.run("CREATE TABLE IF NOT EXISTS design_ideas(k TEXT PRIMARY KEY, j TEXT, at INTEGER)");
    await store.run("CREATE TABLE IF NOT EXISTS design_img(id TEXT PRIMARY KEY, prompt TEXT, seed INTEGER, h TEXT DEFAULT '', at INTEGER)");
    for(const c of ["meta TEXT DEFAULT ''", "qc TEXT DEFAULT ''", "ct TEXT DEFAULT ''"]) await store.run("ALTER TABLE design_img ADD COLUMN " + c).catch(() => {});
    await store.run("CREATE TABLE IF NOT EXISTS design_use(k TEXT PRIMARY KEY, n INTEGER)");
    await store.run("CREATE TABLE IF NOT EXISTS design_learn(k TEXT PRIMARY KEY, kind TEXT, method TEXT, shown INTEGER DEFAULT 0, qc_n INTEGER DEFAULT 0, qc_ok INTEGER DEFAULT 0, qc_sum REAL DEFAULT 0, picks INTEGER DEFAULT 0, at INTEGER)");
    await store.run("CREATE TABLE IF NOT EXISTS design_fail(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, method TEXT, note TEXT, at INTEGER)");
    ready = true;
  };
  const hdr = (req, t, cache) => Object.assign({"content-type":t, "cache-control":cache || "no-store", "access-control-expose-headers":"x-karlo-qc"}, cors(req));
  const json = (req, o, status = 200) => new Response(JSON.stringify(o), {status, headers:hdr(req, "application/json; charset=utf-8")});
  const fail = (req, code, status = 400, why) => json(req, why ? {error:code, why} : {error:code}, status);
  async function spend(kind, max, ipKey, ipMax){
    const k = kind + ":" + day(), r = await store.first("SELECT n FROM design_use WHERE k=?", k);
    if(r && r.n >= max) return false;
    if(ipKey){ const ki = k + ":" + ipKey, ri = await store.first("SELECT n FROM design_use WHERE k=?", ki);
      if(ri && ri.n >= ipMax) return false;
      await store.run("INSERT INTO design_use(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1", ki); }
    await store.run("INSERT INTO design_use(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1", k);
    return true;
  }
  const who = async req => (await sha("ip:" + (req.headers.get("cf-connecting-ip") || "?") + ":" + day())).slice(0, 16);

  /* ---------- one text call, JSON out; models this account may not use are skipped ---------- */
  const parse = txt => { if(txt && typeof txt === "object") return txt; const s = String(txt || ""), a = s.indexOf("{"), b = s.lastIndexOf("}");
    if(a < 0 || b <= a) return null; try{ return JSON.parse(s.slice(a, b + 1)); }catch(e){ return null; } };
  const bad = new Set(); let used = "";
  async function ask(sys, user, max = 700, temp = .7){
    const list = (env.DESIGN_TXT_MODEL ? [env.DESIGN_TXT_MODEL] : []).concat(TXT_MODELS).filter(m => !bad.has(m));
    let err = null;
    for(const m of list){
      try{
        const r = await env.AI.run(m, {messages:[{role:"system", content:sys}, {role:"user", content:user}], max_tokens:max, temperature:temp, response_format:{type:"json_object"}});
        used = m; const j = parse(r && (r.response !== undefined ? r.response : r)); if(j) return j; err = new Error("no json");
      }catch(e){ err = e; if(/not allowed|5018|5007|No such model|not found|response_format/i.test(String(e && e.message))) bad.add(m); else throw e; }
    }
    throw err || new Error("no text model");
  }

  /* ---------- the free reserve brain: when Workers AI has spent today's free allowance (or is off), the same
     KARLO prompts go to Pollinations (free, open, no key; private:true keeps the requests out of its public feed) — ONE call
     that returns the brief and all ten ideas, so the free service is asked once per search. DESIGN_FREE=off disables it. ---------- */
  const FREE_URL = env.DESIGN_FREE_URL || "https://text.pollinations.ai/openai";
  async function askFree(sys, user, max){
    const errs = [];
    for(const model of ["openai", "openai", "openai-fast", "mistral"]){
      try{
        const r = await freeFetch(FREE_URL, {method:"POST", headers:{"content-type":"application/json"}, signal:AbortSignal.timeout(85000),
          body:JSON.stringify({model, messages:[{role:"system", content:sys}, {role:"user", content:user}], max_tokens:max, temperature:.8,
            response_format:{type:"json_object"}, private:true, referrer:"karloworld.com", seed:(Math.random() * 1e9) | 0})});
        if(!r.ok){ const t = await r.text().catch(() => ""); errs.push(model + " " + r.status + " " + clip(t, 120));
          /* the free tier answers once per N seconds per address: wait that long once, then ask again */
          const w = /retry after (\d+)\s*s/i.exec(t); if(w && +w[1] <= 60 && !errs.waited){ errs.waited = 1; await new Promise(res => setTimeout(res, (+w[1] + 1) * 1000)); }
          continue; }
        const d = await r.json().catch(() => null), m = d && d.choices && d.choices[0] && d.choices[0].message;
        const j = parse(m && (m.content || m.reasoning_content)); if(j){ used = "free:" + model; return j; }
        errs.push(model + ": no json " + clip(m && m.content, 80));
      }catch(e){ errs.push(model + ": " + clip(e && e.message, 100)); }
    }
    throw new Error("free: " + (errs.join(" | ") || "no answer"));
  }

  /* ---------- MEMORY ---------- */
  const kindOf = s => (String(s || "thing").toLowerCase().replace(/[^a-z ]/g, " ").trim().split(/\s+/)[0] || "thing").slice(0, 20);
  async function experience(kind){
    const rows = await store.all("SELECT method, qc_n, qc_ok, qc_sum, picks FROM design_learn WHERE kind=? AND (qc_n>0 OR picks>0)", kind);
    return rows;
  }
  const failsOf = async (kind, method) => (await store.all("SELECT note FROM design_fail WHERE kind=? AND method=? ORDER BY id DESC LIMIT 3", kind, method)).map(r => r.note);
  const learn = (kind, method, col, extra = "") => store.run(`INSERT INTO design_learn(k, kind, method, ${col}, at) VALUES(?,?,?,1,?) ON CONFLICT(k) DO UPDATE SET ${col}=${col}+1${extra}, at=excluded.at`,
    kind + ":" + method, kind, method, Date.now());

  /* ---------- ANALYST: understand any request ---------- */
  const ANALYST = `You are KARLO ANALYST, the request analyst of a plywood design workshop for children (Karlo Workshop). Children write ANY idea in any language — an object, a creature, a vehicle, a building, a gift, a fantasy, a long description. Understand the MEANING. Never replace the idea with a different, "similar" object and never drop a word the child wrote: every characteristic (big wings, long tail, a helmet, "for mom", "moving parts", "without glue") must survive.
Products are made ONLY from flat 3 mm birch plywood by laser cutting and engraving, assembled by hand without glue.
Construction architectures (a menu, not a limit — you may write your own short architecture instead): ${MKEYS.map(k => k + " = " + METHODS[k]).join("; ")}.
Answer ONLY JSON: {"object":"<the main object in plain English, 1-4 words>","request_en":"<the child's whole request in English, every detail kept>","kind":"<one English word: creature, vehicle, building, container, device, lamp, toy, gift, scene, plant, character…>","features":["<every characteristic the child asked for, English>"],"must_show":["<3-6 visual features that make the object recognisable + the child's features>"],"purpose":"<toy, decoration, lamp, storage, gift, game… from the request or the best guess>","complexity":"simple|complex","methods":[{"m":"<architecture key or your own 2-6 words>","why":"<how it fits THIS object, 8-20 words>"}]}
Give exactly 10 methods, all different, the most fitting first, chosen for THIS object (a ball → segments, facets, sliceform; a car → panels with a mechanism of wheels…).`;
  async function analyse(q, given){
    const j = given || await ask(ANALYST, `Request: "${q}"`, 700, .4);
    const list = f => (Array.isArray(j && j[f]) ? j[f] : []).map(x => clip(x, 60)).filter(Boolean);
    const b = {object:clip(j && j.object, 40), request_en:clip(j && j.request_en, 300), kind:kindOf(j && j.kind), purpose:clip(j && j.purpose, 40),
      features:list("features").slice(0, 8), must:list("must_show").slice(0, 6), complexity:j && j.complexity === "complex" ? "complex" : "simple", methods:[]};
    if(!b.request_en || !ascii(b.request_en)) b.request_en = q;
    if(!b.object || !ascii(b.object)) b.object = ascii(b.request_en) ? clip(b.request_en, 40) : q;     /* never a generic «wooden toy» */
    const seen = new Set();
    for(const x of (Array.isArray(j && j.methods) ? j.methods : [])){
      const m = clip(x && typeof x === "object" ? (x.m || x.method) : x, 60).toLowerCase();
      if(!m || seen.has(m) || !ascii(m)) continue; seen.add(m); b.methods.push({m, why:clip(x && x.why, 160)});
      if(b.methods.length === 10) break;
    }
    for(const k of MKEYS){ if(b.methods.length >= 10) break; if(!seen.has(k)){ seen.add(k); b.methods.push({m:k, why:""}); } }
    /* experience: architectures children chose / the inspector passed for this kind move up, failing ones move down */
    const rows = await experience(b.kind);
    if(rows.length){
      const sc = {}; rows.forEach(r => { sc[r.method] = r.picks * 2 + r.qc_ok - (r.qc_n - r.qc_ok); });
      b.methods = b.methods.map((x, i) => ({x, s:(sc[x.m] || 0) - i * .3})).sort((u, v) => v.s - u.s).map(o => o.x);
      b.memory = rows.length;
    }
    return b;
  }

  /* ---------- INVENTOR + ENGINEER: one concept for one architecture / axis ---------- */
  const INVENTOR = lang => `You are KARLO INVENTOR, an industrial designer and engineer. You design ONE original product made ONLY of flat 3 mm birch plywood (sheets 300x300 mm): laser cutting, laser engraving, slot joints, finger joints, tabs in slots, crossed slots, layers on toothpick dowels, ribs, frames, segments, kerf-bent living hinges, plywood pins, hinges and strip axles. No glue, no metal, no plastic, no paint, no solid or carved wood, no electronics except one LED in a lamp. A round or complex shape is always built from many flat parts. A child of 8-12 must be able to assemble it in a 2-hour class.
The product must stay clearly recognisable as the child's object WITH every feature the child asked for — recognisability matters more than showing off the construction.
Write "title", "object_name", "desc", "how", "features", "signature_features", "story_hook", "audience", "functional_elements", "paint_schemes" names, "variants" names, "safety", "ip_note" in ${LANGN[lang]} (short, natural, correct language); every other field in English.
Keep the exact names the request gives (brands, models, buildings, clubs, characters, numbers): «Porsche 911» stays «Porsche 911», never «a sports car».
Answer ONLY JSON: {"title":"<2-5 words, with the requested name>","object_name":"<what exactly is shown, with the requested name>","product_type":"<3d_puzzle|key_holder|box|lamp|minibar|toy|decor|sign|organizer|stand|game|gift>","signature_features":["<4-8 features without which the object is not recognisable>"],"story_hook":"<one fact, story or occasion (season, event)>","audience":"<for whom and for what occasion>","assembly_method":"<slots without glue|tab and slot|finger joints|cross-lap|layers on toothpick dowels|kerf bending|living hinge|strip axle and hubs>","functional_elements":["<hooks, shelf, LED place, moving boom… or empty>"],"variants":[{"name":"<standard>","parts":<estimate>,"size_mm":[<w>,<d>,<h>],"difficulty":<1-5>},{"name":"<big>","parts":<estimate>,"size_mm":[<w>,<d>,<h>],"difficulty":<1-5>}],"paint_schemes":[{"name":"<scheme name>","colors":["#hex","#hex","#hex"]}],"safety":"<age, small parts>","ip_note":"<if a brand, logo, club or character: personal use only, selling may need the owner's licence; else empty>","desc":"<one sentence: what it is and why it is special>","how":"<one specific sentence: which parts are cut and how they lock together>","features":["<2-3 short features>"],"principle":"<the construction principle, 3-8 words>","volume":"<how the 3D shape is made from flat parts, 12-25 words>","joints":"<how parts connect>","parts":"<main parts with counts>","moving":"<moving part or none>","function":"<what it is for>","nearest":"<closest workshop model: ${Object.keys(CONS).join("|")}>","scene":"table|wall|glow|desk","picture":"<45-80 words in English for a product photo: START with the object, its recognisable features and the child's features, then the overall form and pose, then what of the plywood construction is visible (layers, ribs, slots, facets…). Describe the finished product, not the process>"}`;
  /* a requested name, as it is matched in the idea: Latin and numbers as they are, other words by their first letters (Тампереского ~ Тампере) */
  const stem = k => { k = String(k).toLowerCase(); return /^[a-z0-9 .\-]+$/.test(k) ? k : k.slice(0, Math.max(4, Math.min(6, k.length - 2))); };
  function check(x, b, lang){
    if(!x || typeof x !== "object") return "no json";
    const e = {principle:clip(x.principle, 90), volume:clip(x.volume, 220), joints:clip(x.joints, 160), parts:clip(x.parts, 200), moving:clip(x.moving, 100), function:clip(x.function, 60)};
    const title = clip(x.title, 60); let pic = clip(x.picture, 700);
    if(!title || !e.principle || pic.length < 30) return "fields are missing";
    if(/^(ru|uk)$/.test(lang) && !CYR.test(title) && !(b.keep || []).some(k => title.toLowerCase().includes(String(k).toLowerCase()))) return "the title is not in " + LANGN[lang];
    const f = FORBID.exec([e.principle, e.volume, e.joints, e.parts, pic].join(" ").replace(/\b(no|without) (glue|metal|paint|plastic|screws|nails)\b/gi, ""));
    if(f) return `it uses «${f[0]}», which the workshop does not have`;
    const word = String(b.object).toLowerCase().split(/\s+/).pop().replace(/(es|s)$/, "");
    if(word.length > 2 && ascii(word) && !pic.toLowerCase().includes(word)) pic = `A ${b.object}: ` + pic;      /* the object always leads the picture */
    let con = clip(x.nearest, 12).toLowerCase(); if(!CONS[con]) con = "layers";
    let how = clip(x.how, 240), desc = clip(x.desc, 220);
    if(/^(ru|uk)$/.test(lang)){ if(!CYR.test(how)) how = ""; if(!CYR.test(desc)) desc = ""; }
    const arr = (v, n, m) => (Array.isArray(v) ? v : []).map(t => clip(t, m || 60)).filter(Boolean).slice(0, n);
    const sig = arr(x.signature_features, 8);
    if(sig.length < 3) return "the recognisable features are missing";
    const objn = clip(x.object_name, 80) || title;
    /* the names the request gave (Porsche 911, Real Madrid…) must stay in the idea */
    const hay = [title, objn, desc, pic].join(" ").toLowerCase();
    const lost = (b.keep || []).filter(k => !hay.includes(stem(k)));
    if(lost.length) return `the requested name «${lost.join(", ")}» is missing — keep it in the title and object_name`;
    (b.keep || []).forEach(k => { if(!pic.toLowerCase().includes(k.toLowerCase())) pic = k + ". " + pic; });
    const num = (v, lo, hi) => { const n = Math.round(+v); return n >= lo && n <= hi ? n : null; };
    const variants = (Array.isArray(x.variants) ? x.variants : []).slice(0, 3).map(v => v && typeof v === "object" ? {name:clip(v.name, 30),
      parts:num(v.parts, 1, 400), size:(Array.isArray(v.size_mm) ? v.size_mm : []).slice(0, 3).map(n => num(n, 5, 2000)).filter(n => n), difficulty:num(v.difficulty, 1, 5)} : null).filter(v => v && v.name);
    const paints = (Array.isArray(x.paint_schemes) ? x.paint_schemes : []).slice(0, 3).map(p => p && typeof p === "object" ? {name:clip(p.name, 30),
      colors:(Array.isArray(p.colors) ? p.colors : []).filter(c => /^#[0-9a-f]{6}$/i.test(String(c))).slice(0, 4)} : null).filter(p => p && p.name && p.colors.length);
    const BED = [498, 319];   /* xTool S1 work area, mm: a bigger product must be cut as several parts — said honestly */
    const big = variants.some(v => v.size.length >= 2 && Math.min(v.size[0], v.size[1]) > BED[1] && Math.max(...v.size) > BED[0]);
    return {con, title, object:objn, desc, how, features:arr(x.features, 3),
      type:/^[a-z_0-9]{2,20}$/.test(String(x.product_type || "")) ? x.product_type : "", sig, story:clip(x.story_hook, 200), audience:clip(x.audience, 140),
      method2:clip(x.assembly_method, 40), func:arr(x.functional_elements, 5), variants, paints, safety:clip(x.safety, 140), ip:clip(x.ip_note, 220), split:big,
      scene:SCENES[x.scene] ? x.scene : "table", picture:pic, eng:e};
  }
  const briefText = b => `Child's request: "${b.request_en}". ${(b.keep || []).length ? "Names to keep exactly: " + b.keep.join(", ") + ". " : ""}Object: ${b.object} (${b.kind}). The child's features: ${b.features.join(", ") || "none"}. Must be visible: ${b.must.join(", ") || b.object}. Purpose: ${b.purpose || "free"}.`;
  async function invent(b, slot, lang, level, base){
    const past = level === "dir" ? await failsOf(b.kind, slot.m) : [];
    let task;
    if(level === "dir") task = `${briefText(b)}\nArchitecture to use: ${slot.m}${METHODS[slot.m] ? " — " + METHODS[slot.m] : ""}. ${slot.why ? "Why it fits: " + slot.why + "." : ""}\nInvent ONE original product of this architecture for this request.`
      + (past.length ? ` Earlier pictures of this architecture failed because: ${past.join("; ")} — avoid that.` : "");
    else task = `${briefText(b)}\nThe child chose this design: "${base.title}" — principle: ${base.eng.principle}; volume: ${base.eng.volume}; parts: ${base.eng.parts}; joints: ${base.eng.joints}.\n`
      + (level === "var" ? `Make a VERSION that keeps this construction principle but changes: ${slot.m}.` : `REFINE this design (keep its idea and principle), improving: ${slot.m}.`)
      + (slot.seen ? ` Already shown, do not repeat: ${slot.seen}.` : "");
    let last = "";
    for(let k = 0; k < 2; k++){       /* the engineer's check: one more try with the reason, never more */
      let x;
      try{ x = check(await ask(INVENTOR(lang), task + (last ? `\nYour previous answer was rejected: ${last}. Fix it.` : ""), 1000, .9), b, lang); }
      catch(e){ last = clip(e && e.message, 120); continue; }
      if(typeof x !== "string"){ x.method = level === "dir" ? slot.m : base.method || base.con; if(level !== "dir"){ x.con = base.con; x.eng.principle = base.eng.principle; } return x; }
      last = x;
    }
    return null;
  }

  /* ---------- ARTIST: the prompt the image model gets ---------- */
  const promptOf = x => clip(`${x.picture} ${SCENES[x.scene] || SCENES.table} ${LOOK}`, 1900);

  /* the reserve brain's one-call prompt: the analyst's brief (first level) + ten inventors' answers */
  const FREE = (lang, level, n) => { n = Math.min(12, (n || 10) + 2); const [head, schema] = INVENTOR(lang).split("Answer ONLY JSON: ");
    return head.replace("You design ONE original product", "You design TEN different original products, each") + "\nBe brief: every field short, no extra words — speed matters." +
      `\nConstruction architectures (a menu, not a limit): ${MKEYS.map(k => k + " = " + METHODS[k]).join("; ")}.` +
      (level === "dir" ? "\nFirst understand the child's request (any language): never replace the object with a similar one, keep every characteristic the child wrote." : "") +
      `\nAnswer ONLY JSON: {${level === "dir" ? '"brief":{"object":"<the main object in plain English, 1-4 words>","request_en":"<the whole request in English, every detail kept>","kind":"<one English word>","features":["<every characteristic the child asked for>"],"must_show":["<3-6 visual features that make it recognisable>"],"purpose":"<toy, decoration, lamp, storage, gift…>"},' : ""}"ideas":[<exactly ${n} items, ${level === "dir" ? "each DIFFERENT in silhouette, construction, assembly, size, function and style (not only colour), the most fitting first" : "all different from each other"}; each item: ${schema.trim().replace("45-80 words", "30-45 words").replace(/^\{/, '{"method":"<the construction architecture, English 2-6 words>",')}>]}`; };
  /* what the page understood from the words: the names to keep, the product type, how many ideas */
  const exText = ex => ex ? [(ex.keep || []).length ? `Names from the request that every idea keeps exactly: ${ex.keep.join(", ")}.` : "",
    ex.type ? `Product type asked: ${ex.type}.` : "", ex.n && ex.n !== 10 ? `The request asks for ${ex.n} ideas.` : ""].filter(Boolean).join(" ") : "";
  function freeUser(q, level, brief, base, seen, ex){
    let user;
    if(level === "dir") user = `Request: "${q}"\n${exText(ex)}\nInvent ${Math.min(12, ((ex && ex.n) || 10) + 2)} original products for this request.`;
    else user = `${briefText(brief)}\nThe child chose this design: "${base.title}" — principle: ${base.eng.principle}; volume: ${base.eng.volume}; parts: ${base.eng.parts}; joints: ${base.eng.joints}.\n`
      + (level === "var" ? `Make 10 VERSIONS that keep this construction principle; each changes one of: ${AXES.var.join("; ")}.` : `Make 10 REFINEMENTS of this design (keep its idea and principle); each improves one of: ${AXES.ref.join("; ")}.`)
      + (seen.length ? ` Already shown, do not repeat: ${seen.join("; ")}.` : "");
    return user;
  }
  /* given = the answer the visitor's browser got from the free service with OUR prompt (the free tier counts per visitor);
     every idea still goes through the engineer's check here */
  const alike = (a, b) => { if(!a.type || !a.method2 || a.type !== b.type || a.method2 !== b.method2) return false;
    const A = new Set(a.sig.map(t => t.toLowerCase())), B = b.sig.map(t => t.toLowerCase()); const n = B.filter(t => A.has(t)).length;
    return n / Math.max(1, Math.min(A.size, B.length)) > .7 && a.con === b.con; };
  async function freeRun(q, lang, level, brief, base, seen, given, ex){
    const j = given || await askFree(FREE(lang, level, ex && ex.n), freeUser(q, level, brief, base, seen, ex), 7000);
    if(given) used = "free:browser";
    if(level === "dir"){ const b = j && typeof j.brief === "object" && j.brief ? Object.assign({}, j.brief) : {}; b.methods = (Array.isArray(j && j.ideas) ? j.ideas : []).map(x => ({m:x && x.method, why:""})); brief = await analyse(q, b); }
    if(ex){ brief.keep = ex.keep; brief.n = ex.n; }
    const out = [];
    for(const raw of (Array.isArray(j && j.ideas) ? j.ideas : []).slice(0, 12)){
      const x = check(raw, brief, lang); if(typeof x === "string" || out.some(o => alike(o, x))) continue;
      x.method = level === "dir" ? (clip(raw.method, 60).toLowerCase() || x.con) : base.method || base.con;
      if(level !== "dir"){ x.con = base.con; x.eng.principle = base.eng.principle; }
      out.push(x); if(out.length === (brief.n || 10)) break;
    }
    return {brief, ideas:out};
  }

  /* ---------- MASTER BRAIN: the coordinator ---------- */
  async function ideas(req){
    const b0 = await req.json().catch(() => ({}));
    const q = clip(b0.q, 160), lang = LANGN[b0.lang] ? b0.lang : "en", level = ["dir", "var", "ref"].includes(b0.level) ? b0.level : "dir";
    const page = Math.max(0, Math.min(50, (b0.page | 0))), stream = !/application\/json/.test(req.headers.get("accept") || "");
    if(q.length < 2) return fail(req, "short");
    const pickBase = x => { if(!x || typeof x !== "object" || !x.eng || !CONS[clip(x.con, 12)]) return null;
      const e = x.eng; return {con:clip(x.con, 12), title:clip(x.title, 60), method:clip(x.method, 60), eng:{principle:clip(e.principle, 90), volume:clip(e.volume, 220), joints:clip(e.joints, 160), parts:clip(e.parts, 200), moving:clip(e.moving, 100), function:clip(e.function, 60)}}; };
    const base = level === "var" ? pickBase(b0.dir) : level === "ref" ? pickBase(b0.base) : null;
    if(level !== "dir" && !base) return fail(req, "no-base");
    const seen = (Array.isArray(b0.seen) ? b0.seen : []).map(s => clip(s, 60)).filter(Boolean).slice(-30);
    const ex = {keep:(Array.isArray(b0.keep) ? b0.keep : []).map(k => clip(k, 30)).filter(k => k.length >= 2).slice(0, 5),
      n:Math.max(1, Math.min(10, (b0.n | 0) || 10)), type:clip(b0.type, 20)};
    const key = (await sha(JSON.stringify(["u2", q.toLowerCase(), lang, level, base, page, ex.n]))).slice(0, 32);
    const hit = await store.first("SELECT j FROM design_ideas WHERE k=?", key);
    const enc = new TextEncoder(), ts = stream ? new TransformStream() : null, w = ts && ts.writable.getWriter(), lines = [];
    const put = o => { lines.push(o); if(w) return w.write(enc.encode(JSON.stringify(o) + "\n")).catch(() => {}); };
    const finish = async () => { if(w) await w.close().catch(() => {}); };
    const streamed = () => new Response(ts.readable, {headers:hdr(req, "application/x-ndjson; charset=utf-8")});

    if(hit){
      const c = JSON.parse(hit.j);
      if(!stream) return json(req, {object:c.object, brief:c.brief, level, ideas:c.ideas, cached:true});
      (async () => { await put({t:"brief", brief:c.brief}); for(const [i, x] of c.ideas.entries()) await put({t:"idea", i, idea:x}); await put({t:"done", object:c.object, level, n:c.ideas.length, cached:true}); await finish(); })();
      return streamed();
    }
    /* the reserve brain: the visitor's browser asks the free service (mode:"prompt" gives it our prompt, free:{…} brings
       the answer back); DESIGN_FREE=server lets the core ask it itself (its shared address is usually over the free limit) */
    const given = b0.free && typeof b0.free === "object" && !Array.isArray(b0.free) ? b0.free : null, serverFree = env.DESIGN_FREE === "server", freeOK = !!given || serverFree;
    const briefIn = () => { const p = b0.brief && typeof b0.brief === "object" ? b0.brief : {}, l = f => (Array.isArray(p[f]) ? p[f] : []).map(x => clip(x, 60)).filter(Boolean);
      return {object:clip(p.object, 40) || q, request_en:clip(p.request_en, 300) || q, kind:kindOf(p.kind), purpose:clip(p.purpose, 40), features:l("features").slice(0, 8), must:l("must").slice(0, 6), methods:[]}; };
    if(b0.mode === "prompt"){ if(env.DESIGN_FREE === "off") return fail(req, "off", 404);
      return json(req, {sys:FREE(lang, level, ex.n), user:freeUser(q, level, level === "dir" ? null : briefIn(), base, seen, ex), max:6000}); }
    let viaCF = !given && !!env.AI && await spend("txt", TXT_DAY);
    if(!viaCF && !freeOK) return fail(req, env.AI ? "busy" : "no-ai", env.AI ? 429 : 503);

    const got = [], now = Date.now();
    const emit = async (x, i, brief) => {
      x.id = (await sha(key + ":" + i + ":" + x.title + x.picture)).slice(0, 24);
      x.pic = promptOf(x); x.img = "/api/design/img/" + x.id;
      await store.run("INSERT OR IGNORE INTO design_img(id, prompt, seed, at, meta) VALUES(?,?,?,?,?)", x.id, x.pic, parseInt(x.id.slice(0, 7), 16), now,
        JSON.stringify({object:brief.object, must:brief.must, kind:brief.kind, method:x.method}));
      if(level === "dir") await learn(brief.kind, x.method, "shown");
      got[i] = x;
      await put({t:"idea", i, idea:x});
    };
    const save = async brief => { const list = got.filter(Boolean);
      await store.run("INSERT OR REPLACE INTO design_ideas(k, j, at) VALUES(?,?,?)", key, JSON.stringify({brief, object:brief.object, ideas:list}), now);
      await put({t:"done", object:brief.object, level, n:list.length, model:used}); await finish(); };
    /* the reserve brain fills every slot still empty (all ten when Workers AI could not think at all) */
    const reserve = async (brief, sentBrief) => {
      let r;
      try{ r = await freeRun(q, lang, level, brief, base, seen, given, ex); }
      catch(e){ log("design free", clip(e && e.message, 160)); await put({t:"error", error:got.filter(Boolean).length ? "think" : "busy", why:"free: " + clip(e && e.message, 160)}); return finish(); }
      if(!sentBrief) await put({t:"brief", brief:r.brief});
      const b = sentBrief ? brief : r.brief; let k = 0;
      for(let i = 0; i < ex.n && k < r.ideas.length; i++) if(!got[i]) await emit(r.ideas[k++], i, b);
      if(got.filter(Boolean).length < Math.min(3, ex.n)){ await put({t:"error", error:"think", why:"few: " + got.filter(Boolean).length}); return finish(); }
      return save(b);
    };
    const work = (async () => {
      let brief;
      if(!viaCF) return reserve(level === "dir" ? null : briefIn(), false);
      try{
        if(level === "dir") brief = await analyse(exText(ex) ? q + "\n" + exText(ex) : q);
        else{ const p = b0.brief && typeof b0.brief === "object" ? b0.brief : {}, l = f => (Array.isArray(p[f]) ? p[f] : []).map(x => clip(x, 60)).filter(Boolean);
          brief = {object:clip(p.object, 40) || q, request_en:clip(p.request_en, 300) || q, kind:kindOf(p.kind), purpose:clip(p.purpose, 40), features:l("features").slice(0, 8), must:l("must").slice(0, 6), methods:[]}; }
      }catch(e){ log("design analyst", clip(e && e.message, 160)); if(freeOK) return reserve(level === "dir" ? null : brief, false); await put({t:"error", error:"busy", why:"analyst: " + clip(e && e.message, 160)}); return finish(); }
      brief.keep = ex.keep; brief.n = ex.n;
      await put({t:"brief", brief});
      const slots = level === "dir" ? brief.methods.slice(0, ex.n) : AXES[level].map((m, i) => ({m:AXES[level][(i + page * 3) % 10], seen:seen.join("; ")}));
      await Promise.all(slots.map(async (slot, i) => {         /* ten inventors at once; each answer is sent the moment it is ready */
        let x = null;
        try{ x = await invent(brief, slot, lang, level, base); }catch(e){ log("design invent", clip(e && e.message, 160)); }
        if(x) await emit(x, i, brief);
      }));
      if(got.filter(Boolean).length < Math.min(8, ex.n) && freeOK) return reserve(brief, true);     /* Workers AI ran dry mid-way: the reserve fills the gaps */
      if(got.filter(Boolean).length < Math.min(3, ex.n)){ await put({t:"error", error:"think", why:"few: " + got.filter(Boolean).length}); return finish(); }
      return save(brief);
    })();
    if(stream) return streamed();
    await work;
    const err = lines.find(l => l.t === "error"), br = lines.find(l => l.t === "brief"), ids = lines.filter(l => l.t === "idea").sort((a, b) => a.i - b.i).map(l => l.idea);
    if(err) return json(req, {error:err.error, why:err.why}, 502);
    return json(req, {object:br.brief.object, brief:br.brief, level, ideas:ids});
  }

  /* ---------- picture + INSPECTOR ---------- */
  const b64ToBytes = b64 => { const s = atob(b64); const u = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const bytesToB64 = u => { let s = ""; for(let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const typeOf = u => u[0] === 0x89 && u[1] === 0x50 ? "image/png" : u[0] === 0x52 && u[1] === 0x49 ? "image/webp" : "image/jpeg";
  let drew = "";
  async function draw(prompt, seed){
    let err = null;
    for(const m of (env.DESIGN_IMG_MODEL ? [env.DESIGN_IMG_MODEL] : []).concat(IMG_MODELS).filter(m => !bad.has(m))){
      try{
        let r;
        if(/flux-2/.test(m)){       /* FLUX.2 takes multipart form data, even for a prompt only */
          const f = new FormData(); f.append("prompt", prompt); f.append("width", "768"); f.append("height", "768"); f.append("seed", String(seed % 2147483647));
          const fr = new Response(f);
          r = await env.AI.run(m, {multipart:{body:fr.body, contentType:fr.headers.get("content-type")}});
        } else r = await env.AI.run(m, {prompt:prompt.slice(0, 2048), steps:4});
        const b64 = r && r.image; if(b64){ drew = m; return {b64, bytes:b64ToBytes(b64)}; }
        err = new Error("no image: " + clip(JSON.stringify(r), 160));
      }catch(e){ err = e; log("design draw", m, clip(e && e.message, 160)); if(/not allowed|5018|5007|No such model|not found|multipart/i.test(String(e && e.message))) bad.add(m); }
    }
    throw err || new Error("no image model");
  }
  const INSPECT = m => `You are KARLO INSPECTOR, a strict quality inspector of product pictures for a plywood workshop. Look at the picture. It must show: "${m.object}"${m.must && m.must.length ? " with " + m.must.join(", ") : ""}, made of laser-cut 3 mm birch plywood.
Answer ONLY JSON: {"match":<0-10: how clearly it is this object with these features>,"plywood":<0-10: looks like real laser-cut plywood>,"single":<true if ONE product, not a collage or many objects>,"quality":<0-10: design and image quality>,"problem":"<the main problem in English, or empty>","fix":"<a short instruction for the next picture, English, or empty>"}`;
  async function inspect(b64, type, m){
    const j = await env.AI.run(EYE_MODEL, {messages:[{role:"user", content:[{type:"text", text:INSPECT(m)}, {type:"image_url", image_url:{url:`data:${type};base64,${b64}`}}]}], max_tokens:220, temperature:0, response_format:{type:"json_object"}});
    const r = parse(j && (j.response !== undefined ? j.response : j)); if(!r) return null;
    const n = v => Math.max(0, Math.min(10, +v || 0));
    const qc = {match:n(r.match), plywood:n(r.plywood), quality:n(r.quality), single:r.single !== false && r.single !== "false", problem:clip(r.problem, 160), fix:clip(r.fix, 200)};
    qc.score = Math.round((qc.match * .5 + qc.plywood * .25 + qc.quality * .25) * 10) / 10;
    qc.ok = qc.single && qc.match >= 6 && qc.plywood >= 5 && qc.score >= 6;
    return qc;
  }
  async function image(req, id){
    const row = await store.first("SELECT * FROM design_img WHERE id=?", id);
    if(!row) return fail(req, "not-found", 404);
    const send = (bytes, type, qc) => new Response(bytes, {headers:Object.assign(hdr(req, type, "public, max-age=31536000, immutable"), {"x-karlo-qc":qc ? `${qc.score};${qc.ok ? "ok" : "weak"}` : "-"})});
    if(row.h){ const b = await blobs.get(row.h); if(b) return send(b, row.ct || typeOf(b), row.qc ? JSON.parse(row.qc) : null); }
    if(!env.AI) return fail(req, "no-ai", 503);
    const ip = await who(req);
    if(!(await spend("img", IMG_DAY, ip, IMG_IP))) return fail(req, "busy", 429);
    const meta = row.meta ? JSON.parse(row.meta) : {};
    let best = null, prompt = row.prompt, why = "";
    for(let attempt = 0; attempt < 2; attempt++){        /* at most one redraw */
      let pic;
      try{ pic = await draw(prompt, row.seed + attempt * 7919); }catch(e){ why = "draw: " + clip(e && e.message, 160); break; }
      const type = typeOf(pic.bytes); let qc = null;
      if(meta.object && env.DESIGN_QC !== "off" && await spend("qc", QC_DAY)){ try{ qc = await inspect(pic.b64, type, meta); }catch(e){ log("design inspect", clip(e && e.message, 160)); } }
      if(!best || (qc && (!best.qc || qc.score > best.qc.score))) best = {bytes:pic.bytes, type, qc};
      if(!qc || qc.ok) break;
      if(meta.kind && meta.method && qc.problem) await store.run("INSERT INTO design_fail(kind, method, note, at) VALUES(?,?,?,?)", meta.kind, meta.method, qc.problem, Date.now());
      if(attempt === 0){
        if(!(await spend("img", IMG_DAY, ip, IMG_IP))) break;
        prompt = clip(`Clearly recognisable ${meta.object}${meta.must && meta.must.length ? " with " + meta.must.join(", ") : ""}. ${qc.fix ? qc.fix.replace(/\.$/, "") + ". " : ""}` + row.prompt, 1900);
      }
    }
    if(!best || best.bytes.length < 1000) return json(req, {error:"draw", why}, 502);
    if(best.qc && meta.kind && meta.method) await learn(meta.kind, meta.method, "qc_n", `, qc_ok=qc_ok+${best.qc.ok ? 1 : 0}, qc_sum=qc_sum+${Number(best.qc.score) || 0}`);
    const h = await sha(best.bytes); if(!(await blobs.has(h))) await blobs.put(h, best.bytes);
    await store.run("UPDATE design_img SET h=?, qc=?, ct=? WHERE id=?", h, best.qc ? JSON.stringify(best.qc) : "", best.type, id);
    return send(best.bytes, best.type, best.qc);
  }
  /* ---------- READER (owner, Dec 16: «конструктор должен брать идею с картинки»): the vision model reads the idea's picture
     and picks the settings of the workshop's own flat-part kit that make the kit look like it. The site sends the kit's
     fields (values or ranges, English labels); the answer is checked against them, so only real kit settings come back. */
  const LANGN = {ru:"Russian", uk:"Ukrainian", fi:"Finnish", en:"English"};
  function schemaOf(f){
    if(!f || typeof f !== "object" || Array.isArray(f)) return null;
    const out = {}; let n = 0;
    for(const [k, d] of Object.entries(f)){
      if(++n > 20 || !/^[a-z][a-z0-9_]{0,23}$/i.test(k) || !d || typeof d !== "object") return null;
      const label = clip(String(d.label || k), 60);
      if(Array.isArray(d.v)){ const v = d.v.map(String).filter(x => /^[a-z0-9_.\-]{1,24}$/i.test(x)).slice(0, 16); if(!v.length) return null;
        out[k] = {label, v, names:Array.isArray(d.names) ? d.names.slice(0, 16).map(x => clip(String(x), 40)) : null}; }
      else if(Array.isArray(d.r) && d.r.length >= 2 && d.r.every(x => Number.isFinite(+x))){ const [lo, hi, st] = d.r.map(Number); if(!(hi > lo)) return null; out[k] = {label, r:[lo, hi, st > 0 ? st : 1]}; }
      else return null;
    }
    return n ? out : null;
  }
  const READ = (sc, m, lang) => `You are KARLO READER, a careful engineer. The picture shows a product idea: "${m.object}". The workshop will build it as a kit of FLAT laser-cut 3 mm birch plywood parts (no tubes, no turned or round solids). Your job: make the kit look as much as possible like THIS picture.
Study the picture closely. COUNT what can be counted (wheels on the side you see, barrels, windows…), compare proportions with an ordinary one (longer / shorter, wider / narrower, taller / lower) and note every visible detail.
Settings of the kit:
${Object.entries(sc).map(([k, d]) => d.v ? `- ${k} (${d.label}): one of ${d.v.map((x, i) => d.names && d.names[i] ? `${x} = ${d.names[i]}` : x).join(" | ")}${d.v.includes("auto") ? " — on/off = the detail is / is not in the picture; use auto ONLY if that part of the picture is hidden" : ""}` : `- ${k} (${d.label}): a number from ${d.r[0]} to ${d.r[1]}${d.r[0] < 100 && d.r[1] > 100 ? " (100 = an ordinary one; give your estimate from the picture, not 100 by habit)" : ""}`).join("\n")}
Answer ONLY with this JSON, every key filled in (replace each "?" with your answer):
${JSON.stringify({look:Object.fromEntries(Object.keys(sc).map(k => [k, "? what you see"])), params:Object.fromEntries(Object.keys(sc).map(k => [k, "?"])), seen:"? one short sentence in " + (LANGN[lang] || "English") + " for a child: the main things you saw, with the numbers you counted"})}`;
  function fitParams(sc, p){
    const out = {};
    if(!p || typeof p !== "object") return out;
    for(const [k, d] of Object.entries(sc)){
      if(!(k in p)) continue;
      if(d.v){ const v = String(p[k]).trim().toLowerCase(), hit = d.v.find(x => x.toLowerCase() === v); if(hit) out[k] = hit; }
      else { const n = +p[k]; if(Number.isFinite(n)){ const [lo, hi, st] = d.r; out[k] = Math.round(Math.min(hi, Math.max(lo, Math.round((n - lo) / st) * st + lo)) * 1000) / 1000; } }
    }
    return out;
  }
  async function read(req){
    const b = await req.json().catch(() => ({}));
    const sc = schemaOf(b.fields), kind = /^[a-z][a-z0-9_]{0,23}$/.test(b.kind || "") ? b.kind : "", lang = LANGN[b.lang] ? b.lang : "en";
    if(!sc || !kind) return fail(req, "bad-fields");
    let bytes = null, type = "", meta = {object:clip(String(b.object || kind), 80)};
    if(/^[0-9a-f]{24}$/.test(b.id || "")){
      const row = await store.first("SELECT h, ct, meta FROM design_img WHERE id=?", b.id);
      if(row && row.h){ bytes = await blobs.get(row.h); if(bytes) bytes = new Uint8Array(bytes.buffer ? bytes.buffer.slice(bytes.byteOffset || 0, (bytes.byteOffset || 0) + bytes.byteLength) : bytes); type = row.ct || (bytes && typeOf(bytes)); if(row.meta){ try{ const m = JSON.parse(row.meta); if(m.object) meta.object = m.object; }catch(e){} } }
    }
    if(!bytes && typeof b.img === "string"){
      const mm = /^data:(image\/(?:jpeg|webp|png));base64,([A-Za-z0-9+/=]+)$/.exec(b.img);
      if(!mm || mm[2].length > 800000) return fail(req, "bad-image");
      bytes = b64ToBytes(mm[2]); type = mm[1];
    }
    if(!bytes || bytes.length < 500) return fail(req, "no-image", 404);
    const key = "read3:" + (await sha(Array.from(bytes.slice(0, 4096)).join(",") + ":" + bytes.length + ":" + kind + ":" + lang + ":" + JSON.stringify(sc))).slice(0, 32);
    const hit = await store.first("SELECT j FROM design_ideas WHERE k=?", key);
    if(hit){ const o = JSON.parse(hit.j); if(o.params && Object.keys(o.params).length) return json(req, Object.assign(o, {cached:true})); }
    if(!env.AI) return fail(req, "no-ai", 503);
    if(!(await spend("read", READ_DAY, await who(req), READ_IP))) return fail(req, "busy", 429);
    let r, raw = null;
    try{
      const b64 = bytesToB64(bytes);
      const j = await env.AI.run(EYE_MODEL, {messages:[{role:"user", content:[{type:"text", text:READ(sc, meta, lang)}, {type:"image_url", image_url:{url:`data:${type};base64,${b64}`}}]}], max_tokens:600, temperature:0, response_format:{type:"json_object"}});
      raw = j && (j.response !== undefined ? j.response : j); r = parse(raw);
    }catch(e){ log("design read", clip(e && e.message, 160)); return fail(req, /429|limit|neurons|capacity/i.test(String(e && e.message)) ? "busy" : "read", 503); }
    if(!r) return json(req, {error:"read", why:clip(typeof raw === "string" ? raw : JSON.stringify(raw), 300)}, 502);
    const out = {params:fitParams(sc, r.params && typeof r.params === "object" ? r.params : r), seen:clip(String(r.seen || ""), 200), kind};
    if(!Object.keys(out.params).length) return json(req, {error:"unread", why:clip(JSON.stringify(r), 300)}, 502);   /* not kept: a later try may read it */
    await store.run("INSERT OR REPLACE INTO design_ideas(k, j, at) VALUES(?,?,?)", key, JSON.stringify(out), Date.now());
    return json(req, out);
  }
  async function pick(req){
    const b = await req.json().catch(() => ({})), id = /^[0-9a-f]{24}$/.test(b.id || "") ? b.id : "";
    const row = id ? await store.first("SELECT meta FROM design_img WHERE id=?", id) : null;
    if(!row || !row.meta) return fail(req, "not-found", 404);
    const ipk = "pick:" + id + ":" + await who(req);      /* one visitor counts once per concept */
    if(await store.first("SELECT n FROM design_use WHERE k=?", ipk)) return json(req, {ok:true, again:true});
    await store.run("INSERT INTO design_use(k,n) VALUES(?,1)", ipk);
    const m = JSON.parse(row.meta); if(m.kind && m.method) await learn(m.kind, m.method, "picks");
    return json(req, {ok:true});
  }

  async function handle(req, path){
    await init();
    if(path === "/api/design/ideas" && req.method === "POST") return ideas(req);
    if(path === "/api/design/pick" && req.method === "POST") return pick(req);
    if(path === "/api/design/read" && req.method === "POST") return read(req);
    const im = /^\/api\/design\/(img|qc)\/([0-9a-f]{24})$/.exec(path);
    if(im && req.method === "GET"){
      if(im[1] === "img") return image(req, im[2]);
      const r = await store.first("SELECT qc FROM design_img WHERE id=?", im[2]); return r ? json(req, r.qc ? JSON.parse(r.qc) : {score:null}) : fail(req, "not-found", 404);
    }
    if(path === "/api/design/health"){
      const u = await store.all("SELECT k, n FROM design_use WHERE k LIKE ?", "%:" + day());
      return json(req, {ai:!!env.AI, day:day(), text:used || null, image:drew || null, limits:{txt:TXT_DAY, img:IMG_DAY, qc:QC_DAY},
        use:Object.fromEntries(u.filter(r => r.k.split(":").length === 2).map(r => [r.k.split(":")[0], r.n]))});
    }
    return fail(req, "not-found", 404);
  }
  return {handle};
}
