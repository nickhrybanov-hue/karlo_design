/* Karlo_design — the reader of descriptions for «Фото-агент». Owner, Dec 30 2026: «идёт картинка, к нему текстовый документ… по номеру картинки можно определить,
   какое описание куда идёт… а если у картинки нет описания, тогда он сам уже думает».
   KDWords.file(name, blob, open) → plain text of .txt .md .csv .rtf .docx .odt (open = the unzipper of kd-publisher.js);
   KDWords.tie(docs [{name, dir, text}], pics [{name, dir}]) → {of:[description or null for every picture], left:["№ 9"…], mute:[names of documents without a match]}.
   A description = {name:{lang:…}, text:{lang:…}, cat, prompt, from}. Never guesses: no number and no name in common = no description. No library, nothing leaves the browser here. */
(() => {
"use strict";
const DOC = /\.(txt|md|markdown|text|csv|tsv|rtf|docx|odt)$/i, NOT = /\.(pdf|docm?|pages|xlsx?|numbers|pptx?|key|gdoc)$/i, IMG = "(?:jpe?g|png|webp|heic|avif)";
const base = s => String(s).replace(new RegExp("\\." + IMG + "$", "i"), ""), norm = s => String(s).normalize("NFC").toLowerCase().replace(/ё/g, "е").replace(/[_\s\-–—.]+/g, " ").trim();
/* ---------- a document → text ---------- */
const xml = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(x?)([0-9a-f]+);/gi, (m, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&amp;/g, "&");
function plain(u8){
  if(u8[0] === 0xFF && u8[1] === 0xFE) return new TextDecoder("utf-16le").decode(u8); if(u8[0] === 0xFE && u8[1] === 0xFF) return new TextDecoder("utf-16be").decode(u8);
  try{ return new TextDecoder("utf-8", {fatal:true}).decode(u8); }catch(e){ return new TextDecoder("windows-1251").decode(u8); }   /* old Windows Notepad */
}
const rtf = s => s.replace(/\{\\(?:\*|fonttbl|colortbl|stylesheet|info|pict)(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, "").replace(/\\u(-?\d+) ?(?:\\'[0-9a-f]{2}|\?)?/g, (m, n) => String.fromCharCode((+n + 65536) % 65536)).replace(/(?:\\'[0-9a-f]{2})+/gi, m => new TextDecoder("windows-1251").decode(Uint8Array.from(m.match(/[0-9a-f]{2}/gi), h => parseInt(h, 16)))).replace(/\\(?:par|line|row)\b ?/g, "\n").replace(/\\(?:tab|cell)\b ?/g, "\t").replace(/[\r\n]+(?=[^\n]*\\)/g, "\n").replace(/\\[a-z]+-?\d* ?/gi, "").replace(/\\([{}\\])/g, "$1").replace(/[{}]/g, "");
/* Word keeps the numbers of an automatic list («1. 2. 3.») not in the text but in numbering.xml: count them here */
function word(doc, num){
  const abs = {}, kind = {}, n = {}; for(const a of (num || "").match(/<w:abstractNum [\s\S]*?<\/w:abstractNum>/g) || []){ const l = (a.match(/<w:lvl [^>]*w:ilvl="0"[\s\S]*?<\/w:lvl>/) || [""])[0]; abs[(a.match(/w:abstractNumId="(\d+)"/) || [])[1]] = {dec:/<w:numFmt w:val="decimal/.test(l), at:+(l.match(/<w:start w:val="(\d+)"/) || [0, 1])[1]}; }
  for(const a of (num || "").match(/<w:num [\s\S]*?<\/w:num>/g) || []) kind[(a.match(/w:numId="(\d+)"/) || [])[1]] = (a.match(/<w:abstractNumId w:val="(\d+)"/) || [])[1];
  return xml(doc.replace(/<w:p[ >](?:(?!<\/w:p>)[\s\S])*<\/w:p>/g, p => {
    const pr = (p.match(/<w:numPr>[\s\S]*?<\/w:numPr>/) || [""])[0], id = (pr.match(/<w:numId w:val="(\d+)"/) || [])[1], lv = +(pr.match(/<w:ilvl w:val="(\d+)"/) || [0, 0])[1], a = abs[kind[id]], h = /<w:pStyle w:val="(?:Heading|Заголовок|\d)/.test(p) ? "# " : "", has = /<w:t[ >]/.test(p); let m = "";
    if(has && a && a.dec && !lv){ const k = kind[id]; n[k] = k in n ? n[k] + 1 : a.at; m = n[k] + ". "; } else if(has && pr && id !== "0") m = "• "; return h + m + p + "\n"; })
    .replace(/<w:(?:instrText|delText)[^>]*>[\s\S]*?<\/w:(?:instrText|delText)>/g, "").replace(/<w:tc>([\s\S]*?)<\/w:tc>/g, (m, c) => c.replace(/\n+$/, "") + "\t").replace(/<\/w:tr>/g, "\n").replace(/<w:tab\/>/g, "\t").replace(/<w:br[^>]*\/>/g, "\n").replace(/<[^>]+>/g, ""));
}
function csv(t){ const sep = (t.match(/;/g) || []).length >= t.split("\n").length - 1 ? ";" : ","; let q = false, o = ""; for(let i = 0; i < t.length; i++){ const c = t[i]; if(c === '"'){ if(q && t[i + 1] === '"'){ o += c; i++; } else q = !q; } else o += q ? (c === "\n" || c === "\r" ? " " : c) : c === sep ? "\t" : c; } return o; }
async function file(name, blob, open){
  const inside = async w => { const e = (await open(blob)).find(x => x.name === w); return e ? new TextDecoder().decode(await (await e.get()).arrayBuffer()) : ""; };
  if(/\.docx$/i.test(name)) return word(await inside("word/document.xml"), await inside("word/numbering.xml"));
  if(/\.odt$/i.test(name)) return xml((await inside("content.xml")).replace(/<text:h[ >]/g, "# $&").replace(/<\/text:(?:p|h)>|<text:line-break\/>/g, "\n").replace(/<text:tab\/>/g, "\t").replace(/<[^>]+>/g, ""));
  const t = plain(new Uint8Array(await blob.arrayBuffer())); if(/\.csv$/i.test(name)) return csv(t); return /\.rtf$/i.test(name) || t.startsWith("{\\rtf") ? rtf(t) : t;
}
/* ---------- languages ---------- */
const cyr = s => /[а-яіїєґ]/i.test(s), tongue = s => cyr(s) ? (/[іїєґ]/i.test(s) && !/[ыэъё]/i.test(s) ? "uk" : "ru") : /[äö]|\b(?:ja|on|sekä|puinen|puusta|vaneri\w*|lahja\w*|koivu\w*)\b/i.test(s) ? "fi" : "en";
const TAG = [["ru", "ru|rus|рус[а-я]*|russian"], ["uk", "uk|ua|ukr|укр[а-яіїє]*|ukrainian"], ["fi", "fi|fin|suomi|suomeksi|фин[а-я]*|фін[а-яіїє]*|finnish"], ["en", "en|eng|англ[а-яіїє]*|english"]].map(([l, r]) => [l, new RegExp("^[\\[(]?(?:" + r + ")[\\])]?\\s*(?:[:\\-–—]\\s*|$)", "i")]);
const LAB = {name:/^(?:название|наименование|имя|заголовок|назва|nimi|name|title)\s*(?:\((\S+?)\))?\s*[:–—]\s*/i, text:/^(?:(?:краткое|полное|короткое)\s+)?(?:описание|опис|текст|kuvaus|description|text)\s*(?:\((\S+?)\))?\s*[:–—]\s*/i, cat:/^(?:раздел|категория|группа|вид|тип|розділ|категорія|ryhmä|luokka|category|section|type|теги|tags|ключевые слова|keywords)\s*[:–—]\s*/i,
  prompt:/^(?:промт|промпт|prompt|kehote)\s*(?:\S{0,12})\s*[:–—]\s*/i, price:/^(?:цена|стоимость|ціна|вартість|hinta|price|cost)\s*[:–—]/i, own:/^(?:статус|заметка|примечание для себя|внутреннее|под мою технологию|имя файла|файл|status|filename|file)\s*[:–—]/i};
const PROMPTY = /photo-?realistic|birch plywood|product photo|studio light|soft light|\b8k\b|--ar\b|aspect ratio|depth of field|high detail|no people|no text\b/ig;
/* the lines of one picture → name, text by language, words for the kind */
function digest(rest, lines, from){
  const o = {name:{}, text:{}, cat:"", prompt:"", from}, B = {}, clean = s => s.replace(/^\s*(?:[#>•*]+\s+|[-–—]\s+)/, "").replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim();
  const cells = rest.split("\t").map(clean).filter(Boolean); if(cells.length > 1){ rest = cells[0]; lines = cells.slice(1).concat(lines); }   /* a row of a table */
  let title = clean(rest), into = "text", lang = ""; const body = [], tail = title.match(/^(.{3,90}?)(?:\s+[—–]\s+|\s*[:|]\s+)(.{25,})$/);
  if(tail){ title = tail[1]; lines = [tail[2]].concat(lines); }
  let set = s => { const l = lang || tongue(s); if(!o.name[l]) o.name[l] = s.replace(/[.\s]+$/, ""); };
  const L = lines.map(clean).filter(s => s && !/^[-–—=*_~\s]+$/.test(s)); if(title && LAB.name.test(title)) title = title.replace(LAB.name, ""); else if(title && [LAB.text, LAB.prompt, LAB.cat, LAB.price, LAB.own].some(r => r.test(title))){ L.unshift(title); title = ""; }
  if(title.length > 110 || (title && !L.length && title.length > 60)){ L.unshift(title); title = ""; }
  const bare = !title && !L.some(s => LAB.name.test(s)); let want = "";
  L.forEach((s, i) => {
    for(const [l, r] of TAG) if(r.test(s)){ lang = l; s = s.replace(r, ""); break; } if(!s) return;
    if(LAB.price.test(s) || LAB.own.test(s)){ into = "skip"; return; }
    let m; if(m = s.match(LAB.name)){ const w = m[1] && TAG.find(([, r]) => r.test(m[1])); if(w) lang = w[0]; const v = s.slice(m[0].length); if(v) set(v); else want = "name"; into = "text"; return; }
    if(want === "name"){ set(s); want = ""; return; }
    if(LAB.cat.test(s)){ o.cat += " " + s.replace(LAB.cat, ""); into = "text"; return; }
    if(LAB.prompt.test(s)){ o.prompt += " " + s.replace(LAB.prompt, ""); into = "prompt"; return; }
    if(m = s.match(LAB.text)){ const w = m[1] && TAG.find(([, r]) => r.test(m[1])); if(w) lang = w[0]; s = s.slice(m[0].length); into = "text"; if(!s) return; }
    if(into === "skip") into = "text"; if(into === "prompt"){ if(!cyr(s)){ o.prompt += " " + s; return; } into = "text"; }
    if(!cyr(s) && (s.match(PROMPTY) || []).length > 1){ o.prompt += " " + s; return; }   /* the request for a picture, not a text for buyers */
    if(bare && !Object.keys(o.name).length && !body.length && s.length <= 90 && !/[.!?…]$/.test(s) && L.length > i + 1){ title = s; return; }
    const before = body[body.length - 1], l = lang || (s.length < 40 && before ? (cyr(s) === cyr(before[1]) ? before[0] : tongue(s)) : tongue(s)); body.push([l, s]); });
  for(const [l, s] of body) (B[l] = B[l] || []).push(s); for(const l in B) o.text[l] = B[l].map((s, i) => i < B[l].length - 1 && !/[.!?…:;,]$/.test(s) ? s + "." : s).join(" ");
  if(B.uk && B.ru && !TAG.some(([, r]) => lines.some(s => r.test(clean(s)))) && B.ru.join("").length < B.uk.join("").length / 3){ o.text.uk = body.filter(x => x[0] !== "en" && x[0] !== "fi").map(x => x[1]).join(" "); delete o.text.ru; }
  for(const l in o.text) o.text[l] = o.text[l].charAt(0).toUpperCase() + o.text[l].slice(1);
  title = title.replace(/^["“”]+|["“”]+$/g, "").replace(/[.:\s]+$/, "").trim(); if(title){ const f = Object.keys(o.text), l = f.find(x => (x === "ru" || x === "uk") === cyr(title) && (cyr(title) || x === tongue(title))) || (cyr(title) ? tongue(title) : f[0] || tongue(title)); if(!o.name[l]) o.name[l] = title; }
  o.prompt = o.prompt.trim(); o.cat = o.cat.trim(); return Object.keys(o.name).length || Object.keys(o.text).length || o.prompt ? o : null;
}
/* ---------- which number has a picture ---------- */
const PW = "(?:картинк[а-яіїє]*|фото[а-яіїє]*|изображени[а-я]*|зображенн[а-яіїє]*|рис(?:унок|унк[а-я]*)?|малюн[а-яіїє]*|издели[а-я]*|виріб|товар|иллюстраци[а-я]*|файл|image|img|picture|photo|pic|item|product|kuva|tuote|no|nr|n|№|#)";
const WAYS = [s => { const m = s.match(/^\D{0,2}0*(\d{1,4})(?!\d)/) || s.match(new RegExp("(?<![a-zа-я])" + PW + "[\\s_.№#-]*0*(\\d{1,5})(?!\\d)", "i")); return m && m[1]; }, s => (s.match(/\((\d{1,4})\)/) || [])[1], s => (s.match(/(?<!\d)0*(\d{1,4})\D*$/) || [])[1]];
function pair(keys, pics){   /* one way of reading the numbers for all pictures: the one that finds the most */
  let b = {n:0, of:[]}; WAYS.forEach((w, k) => { const of = pics.map(p => { const x = w(base(p.name)); return x && keys.has("n" + +x) ? "n" + +x : ""; }), c = {}; of.forEach(x => { if(x) c[x] = (c[x] || 0) + 1; }); const D = Object.keys(c).filter(x => c[x] <= 6);
    if(k === 2 && D.length < Math.min(pics.length, keys.size) / 2) return; if(D.length > b.n) b = {n:D.length, of:of.map(x => D.includes(x) ? x : "")}; });
  return b;
}
const LEAD = "^\\s*(?:[#>•*\\-–—\\[(«\"]+\\s*)*", R1 = new RegExp(LEAD + "(?:(?:описани[ея]|текст|подпись|опис)\\s+(?:к|для|до)?\\s*)?" + PW + "\\s*(?:№|#|nr|no)?[\\s_.:-]*0*(\\d{1,5})(?!\\d)(?:\\." + IMG + ")?[\\])»\"]*(?:\\s*[.:)\\-–—|\\t,]+|\\s+|$)\\s*(.*)$", "i"),
  R2 = /^\s*#+\s*0*(\d{1,4})(?!\d)\s*[.:)\-–—|\t]*\s*(.*)$/, R3 = /^\s*(?:[>•*]+\s*)*[\[(]?0*(\d{1,4})(?:\s*[.):\]\t|;–—-]+(?!\d)|\s*$)\s*(.*)$/;
function heads(lines, pics){
  const N = new Map(); for(const p of pics){ const b = norm(base(p.name)); if(b.length > 1 || /\d/.test(b)) N.set(b, N.has(b) ? "" : "f" + b); }
  const byName = s => { const t = s.replace(/^\s*(?:[#>•*\-–—]+\s*)*/, "").replace(/\*\*/g, ""), f = t.match(new RegExp("^[«\"]?(.{1,120}?)\\." + IMG + "(?![a-zа-я0-9])[»\"]?\\s*[:–—\\-|\\t,;]*\\s*(.*)$", "i")); if(f && N.get(norm(f[1]))) return [N.get(norm(f[1])), f[2]];
    const c = t.split(/\s*[:|\t]\s*|\s+[–—]\s+/), k = norm(c[0]); return /[a-zа-яіїє]{3}/i.test(k) && N.get(k) ? [N.get(k), t.slice(t.indexOf(c[0]) + c[0].length).replace(/^\s*[:|\t–—]\s*/, "")] : null; };
  const num = (r, up, may) => { let last = -1; return lines.map((s, i) => { const m = s.replace(/\*\*/g, "").match(r); if(!m || (up && +m[1] <= last) || (may && !may(s, i))) return null; last = +m[1]; return ["n" + +m[1], m[2]]; }); };
  return [lines.map(byName), num(R1), num(R2), num(R3, true, (s, i) => !i || !lines[i - 1].trim()), num(R3, true, s => /^\W*\d+\s*\./.test(s)), num(R3, true, s => /^\W*\d+\s*\)/.test(s)), num(R3, true)];   /* a list inside a description («1) lid 2) drawer») must not look like pictures: first the numbers after an empty line, then one style of them */
}
function tie(docs, pics){
  const of = pics.map(() => null), left = [], mute = [], put = (i, d) => { if(!d) return; if(!of[i]){ of[i] = d; return; } for(const k of ["name", "text"]) for(const l in d[k]) if(!of[i][k][l]) of[i][k][l] = d[k][l]; for(const k of ["cat", "prompt"]) if(!of[i][k]) of[i][k] = d[k]; };
  const path = d => d ? d.replace(/\/+$/, "") + "/" : "";
  for(const d of docs){
    const lines = String(d.text || "").replace(/^\uFEFF/, "").replace(/\uFE0F?\u20E3/g, ". ").replace(/\u00A0/g, " ").split(/\r\n?|\n|\u2028/), own = base(d.name.replace(/\.[^.]+$/, "")), all = pics.map((p, i) => i), near = all.filter(i => path(pics[i].dir).startsWith(path(d.dir)));
    const lone = all.filter(i => norm(base(pics[i].name)) === norm(own)), same = lone.filter(i => pics[i].dir === d.dir), one = same.length ? same : lone.length === 1 ? lone : []; if(one.length){ for(const i of one) put(i, digest("", lines, d.name)); continue; }   /* 7.png + 7.txt */
    let best = null; for(const S of near.length && near.length < pics.length ? [near, all] : [all]){ const P = S.map(i => pics[i]);
      for(const H of heads(lines, P)){ const K = new Set(H.filter(Boolean).map(x => x[0])); if(!K.size) continue; const nm = [...K][0][0] === "f", q = nm ? {of:P.map(p => { const k = "f" + norm(base(p.name)); return K.has(k) ? k : ""; })} : pair(K, P); const n = new Set(q.of.filter(Boolean)).size; if(n && (!best || n > best.n)) best = {n, H, S, of:q.of}; } if(best) break; }
    if(best){ const T = []; lines.forEach((s, i) => { const h = best.H[i]; if(h) T.push({k:h[0], rest:h[1], L:[]}); else if(T.length) T[T.length - 1].L.push(s); });
      for(const t of T){ if(!best.of.includes(t.k)) left.push(t.k[0] === "n" ? "№ " + t.k.slice(1) : t.k.slice(1)); best.S.forEach((i, j) => { if(best.of[j] === t.k) put(i, digest(t.rest, t.L, d.name)); }); } continue; }   /* the same number twice (Russian, then Finnish) = one description */
    const w = WAYS.map(f => f(own)).find(Boolean), g = near.length ? near : all, q = w && pair(new Set(["n" + +w]), g.map(i => pics[i])); d.may = q ? g.filter((_, j) => q.of[j]) : [];   /* «описание 7.txt» for «7.png» */
    if(d.may.length && d.may.length <= 6) d.may.forEach(i => put(i, digest("", lines, d.name))); else if(near.length === 1 && docs.length === 1 && lines.join("").trim().length > 10) put(near[0], digest("", lines, d.name)); else mute.push(d.name);
  }
  return {of, left:[...new Set(left)], mute};
}
window.KDWords = {DOC, NOT, file, tie, word, rtf, plain, csv};
})();
