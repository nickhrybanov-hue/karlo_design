/* Karlo Core: the PHOTO AGENT («Карло админ» → «Фото-агент»). Owner, Dec 30 2026: «я выбираю фотографии… он сам определяет раздел, сам делает описание…
   указывает, что это иллюстрация… после того, как я проверю, я нажимаю публиковать… без нейросети».
   NO neural network, no outside service, nobody else needed. How it decides (the strongest first):
     0. a description beside the picture (a document in the archive, tied by its number): the master's own title and text, never rewritten;
     1. words: the name of the file, the prompt or the title kept inside the file, the master's one-word hint → a kind of piece (publisher-words.mjs);
     2. the picture itself: assets/js/kd-eye.js turns it into 320 numbers in the browser, here they are compared with our catalogue
        (publisher-base.mjs) and with every photo the master has already published (this is how it learns);
     3. the look alone finds the SECTION in ~60 of 100, the exact kind far more rarely, so a draft made by the look is never published before the master confirms the kind.
   Everything lives in the journal of the core as settings of the site: `catd.<id>` a draft, `cat.f-<no>` a published piece (null = taken off).
   So copies, other cores and the recovery know them without anything new. Public: GET /api/catalog (published only, without the eye numbers).
   Numbers of agent's pieces start from 1001: never the same as in assets/data/catalog.json (tools/catalog/numbers.py). */
import {TYPES, MOTIFS, USE, SAY, LANGS, GROUPS, SUBS} from "./publisher-words.mjs";
import {BASE} from "./publisher-base.mjs";
import {BRAND} from "./scout.mjs";

const LONG = 3000, PRICE = /€|₴|₽|\$\s?\d|\d\s*(?:eur|euro|евро|євро|руб|грн)(?![a-zа-яё])/i;
export const FIRST = 1001, MOST = 150;   /* first number; drafts at once */
const NS = 288, byType = Object.fromEntries(TYPES.map(t => [t.id, t]));
const norm = s => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[_+.\-/\\]+/g, " ").replace(/\s+/g, " ").trim();
/* a stem matches the beginning of a word; short stems must be nearly the whole word («cat» is not «catalogue»); long Latin stems also inside a word
   (Finnish: «metsätaulu»), a little weaker. A general kind (box, stand, sign…) gives way to any exact one: «коробка для чая» is a tea box */
const stem = s => { const n = s.replace(/\\S\*|\(.*?\)/g, "").length, lat = /^[a-z]/.test(s), L = [new RegExp("(?<![\\p{L}])(?:" + s + ")" + (n > 4 ? "" : lat ? "(?:s|es|n)?(?![\\p{L}])" : n > 3 ? "" : "[\\p{L}]{0,3}(?![\\p{L}])"), "u")];
  if(lat && n > 4) L.push(new RegExp("(?<=[\\p{L}])(?:" + s + ")", "u")); return L; };
const WIDE = new Set(["stand", "decor", "box", "deskorg", "sign", "kit", "animal", "signb", "corp", "tag", "card", "petsign", "village", "hall", "shelf"]);
const prep = L => L.map(x => ({x, re:x.re.map(stem)})), RT = prep(TYPES), RM = prep(MOTIFS);
function best(R, text){ let b = null; for(const r of R) for(const [k, re] of r.re.flatMap(q => q.map((re, k) => [k, re]))){ const m = re.exec(text); if(!m) continue; const len = m[0].length * (k ? .7 : 1) - (WIDE.has(r.x.id) ? 30 : 0);
  if(!b || len > b.score || (len === b.score && m.index < b.at)) b = {x:r.x, score:len, len:m[0].length, at:m.index}; } return b; }
/* words → {type, motif}; the picture «Ночник Кот» → night + «Кот» */
export function read(text){
  const t = norm(text); if(!t) return {};
  const a = best(RT, t), rest = a ? t.slice(0, a.at) + " | " + t.slice(a.at + a.len).replace(/^\p{L}+/u, "") : t, m = best(RM, rest);
  return {type:a ? a.x.id : "", motif:m ? MOTIFS.indexOf(m.x) : -1};
}
const bytes = s => { try{ const b = atob(s); return b.length === 320 ? Uint8Array.from(b, c => c.charCodeAt(0)) : null; }catch(e){ return null; } };
export function near(a, b){
  let s = 0, p = 0, q = 0, d = 0; for(let i = 0; i < NS; i++){ s += a[i] * b[i]; p += a[i] * a[i]; q += b[i] * b[i]; } for(let i = NS; i < 320; i++) d += ((a[i] - b[i]) / 255) ** 2;
  return .75 * s / (Math.sqrt(p * q) || 1) + .25 * Math.exp(-d / .6);
}
export const apart = (a, b) => { let n = 0; for(let i = 0; i < 16; i++){ let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while(x){ n += x & 1; x >>= 1; } } return n; };
let base = null;
const books = () => base || (base = BASE.map(([no, type, group, v, h]) => ({no, type, group, v:bytes(v), h})));
/* the look alone → [{t kind, g section, p share of the votes}], the likeliest section first. Measured on our own catalogue (each picture against all the others):
   the section is right in about 59 of 100, among the first three in about 82. mem: published photos count a little more, the master has checked them */
export function look(v, mem = [], skip = 0){
  const L = books().filter(b => b.no !== skip).map(b => [near(v, b.v), b]).concat(mem.map(b => [near(v, b.v) * 1.04, b])).sort((a, b) => b[0] - a[0]).slice(0, 7), S = {}, K = {}; let all = 0;
  for(const [s, b] of L){ const q = s ** 20; S[b.group] = (S[b.group] || 0) + q; K[b.group + "|" + b.type] = (K[b.group + "|" + b.type] || 0) + q; all += q; }
  return Object.keys(K).map(k => { const [g, t] = k.split("|"); return {t, g, p:S[g] / all, k:K[k] / all, top:L[0][0]}; }).sort((a, b) => b.p - a.p || b.k - a.k);
}
const hash = s => { let h = 7; for(const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const Q = {ru:["«", "»"], uk:["«", "»"], en:["“", "”"], fi:["”", "”"]};
/* the words of a piece in four languages */
export function write(type, motif, seed = ""){
  const t = byType[type], m = MOTIFS[motif], name = {}, text = {}, how = SAY.how[hash(seed + type) % SAY.how.length]; if(!t) return {name, text};
  const same = m && LANGS.some(l => norm(t.name[l]) === norm(m.name[l]));
  for(const l of LANGS){
    name[l] = t.name[l] + (m && !same && !/[«“”]|suljettu/i.test(t.name[l]) ? ` ${Q[l][0]}${m.name[l]}${Q[l][1]}` : "");
    text[l] = `${t.what[l]}. ${m && !same ? SAY.motif[l](m.name[l]) + " " : ""}${how[l]} ${SAY.use[l]}: ${USE[t.group][0][l]}. ${SAY.pers[l]}: ${USE[t.group][1][l]}.`;
  }
  return {name, text};
}

export function makePublisher({store, emit, storeImg, rnd}){
  const clip = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
  const rows = async p => (await store.all("SELECT k, v FROM site WHERE k LIKE ?", p + "%")).filter(r => r.k.startsWith(p)).map(r => ({k:r.k.slice(p.length), v:JSON.parse(r.v)}));
  const drafts = async () => (await rows("catd.")).filter(r => r.v).map(r => r.v).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  const live = async () => (await rows("cat.")).filter(r => r.v).map(r => r.v).sort((a, b) => b.no - a.no);
  const out = d => { const {eye, ...o} = d; return o; };
  const save = d => emit("site.set", {k:"catd." + d.id, v:d});
  /* the master's own words from a document beside the picture (assets/js/kd-words.js): title and text in the languages he wrote, the other languages stay the agent's */
  const words4 = (o, n) => { const r = {}; for(const l of LANGS) if(o && typeof o[l] === "string"){ const x = clip(o[l], n); if(x) r[l] = x; } return r; };
  const given = o => { if(!o || typeof o !== "object") return null; const r = {name:words4(o.name, 90), text:words4(o.text, LONG), cat:clip(o.cat, 200), prompt:clip(o.prompt, 1500), from:clip(o.from, 120)}; return Object.keys(r.name).length || Object.keys(r.text).length || r.prompt ? r : null; };
  const said = o => { if(!o) return {}; for(const s of [Object.values(o.name).join(" "), o.cat, Object.values(o.text).map(x => x.slice(0, 160)).join(" "), o.prompt]){ const r = read(s); if(r.type) return Object.assign(r, r.motif < 0 ? {motif:read(Object.values(o.name).join(" ")).motif ?? -1} : {}); } return {}; };
  /* what must not go out: other people's brands, prices (hidden on the site) */
  const faults = d => { const t = Object.values(d.name || {}).concat(Object.values(d.text || {})).join(" "); d.bad = (d.bad || []).filter(b => b !== "price" && b !== "brand").concat(BRAND.test(norm((d.words || "") + " " + t)) ? ["brand"] : [], PRICE.test(t) ? ["price"] : []); return d; };
  /* the agent makes up its mind about one draft */
  function decide(d, mem){
    const w = read(d.hint || ""), o = said(d.own), f = o.type ? o : read(d.words), dir = f.type ? {} : read(d.dir), seen = d.eye ? look(bytes(d.eye.v), mem) : [], by = d.pick ? "you" : w.type ? "hint" : o.type ? "text" : f.type ? "words" : dir.type ? "dir" : "look";
    d.type = d.pick || w.type || f.type || dir.type || (seen[0] ? seen[0].t : "decor"); d.motif = w.motif >= 0 ? w.motif : d.hint && w.type ? -1 : f.motif >= 0 ? f.motif : dir.motif ?? -1; d.by = by;
    d.sure = by !== "look" ? 3 : seen[0] && seen[0].p > .7 ? 2 : 1;
    d.may = [...new Set(seen.map(x => x.t))].filter(t => t !== d.type).slice(0, 5);
    const t = byType[d.type]; Object.assign(d, {group:t.group, sub:t.sub, aud:t.aud}, write(d.type, d.motif, d.id)); d.mine = 0; if(d.own) for(const k of ["name", "text"]) d[k] = Object.assign({}, d[k], d.own[k]); return faults(d);
  }
  async function add(b){
    const D = await drafts(); if(D.length >= MOST) return {error:"photo-many"};
    const v = b.eye && bytes(String(b.eye.v || "")), h = b.eye && /^[0-9a-f]{16}$/.test(b.eye.h || "") ? b.eye.h : ""; if(!v || !h) return {error:"photo"};
    const big = await storeImg(b.img, 700000), small = big && await storeImg(b.small, 120000); if(!small) return {error:"photo"};
    const L = await live(), mem = L.filter(x => x.eye).map(x => ({v:bytes(x.eye.v), type:x.type, group:x.group, h:x.eye.h, no:x.no})), n = x => Math.max(1, Math.min(5000, Math.round(+x) || 1));
    let twin = 0, tw = 7; for(const x of books().concat(mem)){ const a = apart(h, x.h); if(a < tw){ tw = a; twin = x.no; } }
    const bad = [], q = b.q || {}, file = clip(b.file, 160).replace(/\.\w{2,5}$/, ""), words = clip(file.replace(/chatgpt|gemini|generated|image|img|photo|whatsapp|screenshot|picture|изображение|фото|снимок/gi, " ") + " " + clip(b.words, 1500), 1600);
    if(Math.max(n(b.ow), n(b.oh)) < 900) bad.push("small"); if(+q.sharp < 4) bad.push("blur"); if(+q.light < .16) bad.push("dark"); if(+q.light > .93) bad.push("light");
    if(twin) bad.push("twin"); else if(D.some(x => x.eye && apart(x.eye.h, h) < 7)) bad.push("batch");
    const d = decide({id:rnd(8).toLowerCase().replace(/[^a-z0-9]/g, "0"), at:Date.now(), file, words, own:given(b.own), dir:clip(b.dir, 120), w:n(b.w), h:n(b.h), img:{b:big, s:small}, eye:{v:b.eye.v, h}, real:!!b.cam && !b.ai, src:b.ai ? "ai" : b.cam ? "cam" : "", twin, bad}, mem);
    await save(d); return {draft:out(d)};
  }
  async function set(b){
    const d = (await drafts()).find(x => x.id === b.id); if(!d) return {error:"not-found", status:404};
    if("real" in b){ d.real = !!b.real; }
    if("type" in b || "hint" in b){
      if("type" in b){ if(!byType[b.type]) return {error:"photo-type"}; d.pick = b.type; } else { d.pick = ""; }
      if("hint" in b) d.hint = clip(b.hint, 80);
      const mem = (await live()).filter(x => x.eye).map(x => ({v:bytes(x.eye.v), type:x.type, group:x.group})), was = d.hint; decide(d, mem);
      if("hint" in b && was && d.by === "look") { await save(d); return {draft:out(d), unread:true}; }
    }
    if("own" in b){ const o = given(b.own); if(!o) return {error:"photo"}; d.own = o; decide(d, (await live()).filter(x => x.eye).map(x => ({v:bytes(x.eye.v), type:x.type, group:x.group}))); }
    for(const k of ["name", "text"]) if(b[k] && typeof b[k] === "object"){ for(const l of LANGS) if(typeof b[k][l] === "string"){ const x = clip(b[k][l], k === "name" ? 90 : LONG); if(x){ d[k] = Object.assign({}, d[k], {[l]:x}); if(d.own) d.own[k] = Object.assign({}, d.own[k], {[l]:x}); } } d.mine = 1; if(d.sure < 3){ d.sure = 3; d.pick = d.type; d.by = "you"; } }
    await save(faults(d)); return {draft:out(d)};
  }
  async function pub(b){
    const ids = Array.isArray(b.ids) ? b.ids.slice(0, MOST).map(String) : [], D = (await drafts()).filter(d => ids.includes(d.id) && d.sure === 3 && !d.bad.some(x => x === "brand" || x === "price")), done = []; if(!D.length) return {error:"photo-none"};
    let no = Math.max(FIRST - 1, ...(await rows("cat.")).map(r => +r.k.slice(2) || 0), ...(await drafts()).map(d => d.no || 0));
    for(const d of D){
      const n = d.no || ++no, id = "f-" + n;
      await emit("site.set", {k:"cat." + id, v:{id, no:n, type:d.type, motif:d.motif, group:d.group, sub:d.sub, aud:d.aud, real:d.real, w:d.w, h:d.h, name:d.name, text:d.text, img:d.img, eye:d.eye, added:d.added || new Date().toISOString().slice(0, 10), mine:d.mine, own:d.own || undefined}});
      await emit("site.set", {k:"catd." + d.id, v:null}); done.push(n);
    }
    return {done};
  }
  /* off the site, but not lost: it is a draft again and keeps its number */
  async function off(b){
    const x = (await live()).find(x => x.no === +b.no); if(!x) return {error:"not-found", status:404};
    const d = Object.assign({id:"r" + x.no + rnd(4).toLowerCase().replace(/[^a-z0-9]/g, "0"), at:Date.now(), file:"", words:"", src:"", twin:0, bad:[], may:[], sure:3, by:"you", pick:x.type}, x); d.id = "r" + x.no; d.no = x.no;
    await save(d); await emit("site.set", {k:"cat." + x.id, v:null}); return {draft:out(d)};
  }
  return {
    async read(){ return {most:MOST, drafts:(await drafts()).map(out), live:(await live()).map(out), learned:(await live()).length, base:BASE.length, types:TYPES.map(t => ({id:t.id, group:t.group, sub:t.sub, name:t.name.ru})), groups:GROUPS, subs:SUBS}; },
    async act(b){
      if(b.act === "add") return add(b); if(b.act === "set") return set(b); if(b.act === "pub") return pub(b); if(b.act === "off") return off(b);
      if(b.act === "del"){ const d = (await drafts()).find(x => x.id === b.id); if(!d) return {error:"not-found", status:404}; await emit("site.set", {k:"catd." + d.id, v:null}); return {ok:true}; }
      return {error:"photo-act"};
    },
    /* for everybody: only what is published, only what a visitor needs */
    async catalog(){ return {items:(await live()).map(x => ({id:x.id, no:x.no, kind:"product", group:x.real ? "works" : x.group, sub:x.real ? "" : x.sub, aud:x.aud, w:x.w, h:x.h, name:x.name, text:x.text, img:x.img, added:x.added, real:x.real ? 1 : 0}))}; }
  };
}
