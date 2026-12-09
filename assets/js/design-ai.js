/* Karlo_design — the design search's AI, free and on the visitor's own device.
   Only when the browser has WebGPU and the person asks (or the model is already in the browser's cache from an earlier visit):
   WebLLM (@mlc-ai/web-llm, Apache-2.0, jsDelivr CDN) runs a small instruct model (Qwen2.5 Instruct, Apache-2.0, Hugging Face)
   in a Web Worker (design-ai-worker.js). Phones get the 0.5B model, computers the 1.5B one. The model only TRANSLATES the request
   into our spec — family, object, shapes (English words for the silhouette names), a short engraving — under a JSON schema;
   design-intents.js / design-gen.js check and build everything themselves. Nothing is sent to any server of ours.
   window.KDAI = {can(), mb(), warm(), ask(q, onProgress) → Promise<intent | null>}. Without WebGPU nothing loads. */
const CDN = "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm";
const small = () => Math.min(innerWidth, innerHeight) < 700 || (navigator.deviceMemory || 8) <= 4;
const MODELS = {s:{f16:"Qwen2.5-0.5B-Instruct-q4f16_1-MLC", f32:"Qwen2.5-0.5B-Instruct-q4f32_1-MLC", mb:300}, l:{f16:"Qwen2.5-1.5B-Instruct-q4f16_1-MLC", f32:"Qwen2.5-1.5B-Instruct-q4f32_1-MLC", mb:900}};
const KEY = "kd_ai_model";            /* set after the first successful load: the model is in the browser's cache */
let engine = null, starting = null;

const can = () => !!navigator.gpu && !(navigator.connection && navigator.connection.saveData);
const pick = () => MODELS[small() ? "s" : "l"];

async function start(onProgress){
  if(engine) return engine;
  if(starting) return starting;
  starting = (async () => {
    const adapter = await navigator.gpu.requestAdapter();
    if(!adapter) throw new Error("no WebGPU adapter");
    const m = pick(), id = adapter.features && adapter.features.has("shader-f16") ? m.f16 : m.f32;
    const {CreateWebWorkerMLCEngine} = await import(CDN);
    const worker = new Worker(new URL("./design-ai-worker.js?v=dg6", import.meta.url), {type:"module"});
    const e = await CreateWebWorkerMLCEngine(worker, id, {initProgressCallback:r => onProgress && onProgress(Math.round((r.progress || 0) * 100) + "%")});
    try{ localStorage.setItem(KEY, id); }catch(err){}
    return (engine = e);
  })();
  try{ return await starting; }catch(e){ starting = null; throw e; }
}

const FAMS = ["box", "chest", "caddy", "stand", "shelf", "feeder", "tray", "figure", "theme", "house", "car", "moto", "bike", "plane", "dino", "tree", "lamp"];
const SCHEMA = {type:"object", properties:{
  family:{type:"string", enum:FAMS},
  object:{type:"string", enum:["none", "tea", "jewel", "pencil", "spice", "phone", "tablet", "book", "plate", "photo", "remote", "cards", "cutlery", "cosmetics", "bird", "cup", "keys", "money", "sew"]},
  shapes:{type:"array", items:{type:"string"}, maxItems:3},
  text:{type:"string"}}, required:["family", "object", "shapes", "text"]};
const SYS = `You turn a request for a laser-cut 3 mm plywood item (any language) into JSON.
family: box (box with a lid, compartments), chest (drawers), stand (holder for phone, tablet, plate, book, photo), shelf (wall or table rack),
feeder (bird feeder or bird house), tray (plate, tray, coaster), figure (a shape: on a stand, layered, wall picture, key ring),
theme (a topic or hobby: things decorated with its shapes), house, car, moto, bike, plane, dino, tree (Christmas tree), lamp (night light).
object: what it is for, or "none". shapes: up to 3 simple English nouns of things to draw (animals, objects, symbols), e.g. fishing → ["fish","fishing pole","boat"].
text: at most 2 words to engrave, in the request's language, or "".`;

async function ask(q, onProgress){
  if(!can()) return null;
  const e = await start(onProgress);
  onProgress && onProgress("");
  const r = await e.chat.completions.create({messages:[{role:"system", content:SYS}, {role:"user", content:String(q).slice(0, 200)}],
    temperature:0, max_tokens:120, response_format:{type:"json_object", schema:JSON.stringify(SCHEMA)}});
  let j = null; try{ j = JSON.parse(r.choices[0].message.content); }catch(err){ return null; }
  return toIntent(q, j);
}
/* the model's JSON → an intent the design search can use (everything checked here, nothing trusted) */
async function toIntent(q, j){
  if(!j || typeof j !== "object" || !window.KDI) return null;
  let fam = FAMS.includes(j.family) ? j.family : null;
  const shapes = (Array.isArray(j.shapes) ? j.shapes : []).filter(s => typeof s === "string").slice(0, 3).map(s => s.slice(0, 30));
  let sil = [];
  if(window.KDSil && shapes.length){ try{ for(const s of shapes){ const f = await KDSil.find(s, 2); f.forEach(x => { if(!sil.some(y => y.e === x.e)) sil.push(x); }); } }catch(err){} }
  if(fam === "theme" || (fam === "figure" && !sil.length)) fam = sil.length ? fam : null;
  const F = fam && fam !== "theme" && KDI.FAM.find(x => x.id === fam);
  if(fam && fam !== "theme" && !(F && KDI.ready(fam))) fam = sil.length ? "theme" : null;
  if(!fam) return null;
  const obj = typeof j.object === "string" && KDI.OBJ.some(o => o.id === j.object) ? j.object : null, o = obj && KDI.OBJ.find(x => x.id === obj);
  const text = typeof j.text === "string" ? j.text.replace(/[<>\u0000-\u001f]/g, "").slice(0, 24) : "";
  const E = fam === "theme" ? {go:"gen", kind:"figure"} : F;
  return {fam, go:E.go, kind:E.kind, obj, f:Object.assign({}, o ? o.f : {}), sil, toks:KDI.words(q), rest:text ? KDI.words(text) : [], conf:.6, q, text};
}
/* the model is in this browser already: no download, ask straight away */
const warm = () => { try{ return !!localStorage.getItem(KEY); }catch(e){ return false; } };

window.KDAI = {can, mb:() => pick().mb, warm, ask};
