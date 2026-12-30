/* Karlo_design — «Карло админ» → «Фото-агент» (#photos). The thinking is in core/publisher.mjs (no neural network), the eye in kd-eye.js.
   Owner, Dec 30 2026: «я выбираю фотографии, добавляю их, он сам определяет раздел, сам делает описание… после того, как я проверю, нажимаю публиковать».
   Here: open a picture, check it (size, sharpness, light), read what is written inside the file, send it. Drafts live in the core, so the page may be closed.
   A draft made only by the look has to be confirmed (d.sure < 3): it cannot be ticked. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const pl = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };
const admin = () => !!(window.KDC && KDC.user && KDC.admin && KDC.photo), CORE = () => (window.KD_CORES || [])[0].replace(/\/+$/, ""), url = h => CORE() + "/api/site/img/" + h;
const LN = {ru:"Русский", fi:"Suomi", uk:"Українська", en:"English"};
const AI = "Иллюстрация создана нейросетью. Такое изделие мы можем сделать для вас на заказ.", REAL = "Настоящее фото нашей работы. Сделаем такое же или изменим под вас.";
const BAD = {small:"Маленькая картинка: на большом экране будет нечётко", blur:"Похоже, снимок размыт", dark:"Слишком тёмная", light:"Слишком светлая", price:"В описании есть цена: цены на сайте пока скрыты. Уберите её через «Изменить текст»", brand:"В словах есть чужой бренд: такое публиковать нельзя без разрешения", batch:"Такая же картинка уже есть среди загруженных"};
const BY = {you:"Вид подтвердили вы", hint:"Понял по вашей подсказке", text:"Понял по вашему описанию", words:"Понял по словам в файле", dir:"Понял по названию папки"};
let D = null, err = "", note = "", off = new Set(), edit = "", tab = "ru", up = null, wait = "", more = false;
const nameOf = t => (D.types.find(x => x.id === t) || {}).name || t;
const where = d => d.real ? "Наши работы (портфолио)" : D.groups[d.group] + (d.sub ? " · " + D.subs[d.sub] : "");
const stop = d => d.bad.includes("brand") || d.bad.includes("price");
const ready = () => D ? D.drafts.filter(d => d.sure === 3 && !off.has(d.id) && !stop(d)) : [];

/* ---------- the file ---------- */
function inside(buf){   /* camera? made by an AI? words of the author inside (PNG text, EXIF, XMP) */
  const b = new Uint8Array(buf), v = new DataView(buf), u8 = new TextDecoder("utf-8"), l1 = new TextDecoder("latin1"), o = {cam:false, ai:false, words:[]}, head = l1.decode(b.subarray(0, 300000)) + l1.decode(b.subarray(Math.max(300000, b.length - 60000)));
  o.ai = /trainedAlgorithmicMedia|c2pa|midjourney|dall.?e|stable.?diffusion|made with google ai|imagen|firefly|comfyui|openai|flux\.?1/i.test(head);
  try{
    if(b[0] === 0x89 && b[1] === 0x50) for(let p = 8; p + 12 < b.length;){ const n = v.getUint32(p), t = l1.decode(b.subarray(p + 4, p + 8)); if(t === "IDAT" || t === "IEND") break;
      if(t === "tEXt" || t === "iTXt"){ const s = u8.decode(b.subarray(p + 8, p + 8 + Math.min(n, 6000))), z = s.indexOf("\0"), k = s.slice(0, z), x = s.slice(z + 1).replace(/\0/g, " "); if(/^(parameters|prompt|description|title|comment)$/i.test(k)){ o.words.push(x.split(/Negative prompt:|Steps:/)[0]); if(/param|prompt/i.test(k)) o.ai = true; } } p += n + 12; }
    const e = head.indexOf("Exif\0\0"); if(e > 0 && e < 200000){ const t = e + 6, le = b[t] === 0x49, g2 = q => v.getUint16(q, le), g4 = q => v.getUint32(q, le), i = t + g4(t + 4), n = g2(i);
      for(let k = 0; k < n; k++){ const q = i + 2 + k * 12, tag = g2(q), c = g4(q + 4), s = () => u8.decode(b.subarray(c > 4 ? t + g4(q + 8) : q + 8, (c > 4 ? t + g4(q + 8) : q + 8) + Math.min(c, 800))).replace(/\0/g, "").trim(); if(tag === 0x010F && s()) o.cam = true; if(tag === 0x010E) o.words.push(s()); } }
    const x = /<dc:(?:title|description)>[\s\S]{0,200}?<rdf:li[^>]*>([\s\S]{3,1500}?)<\/rdf:li>/g; let m; while((m = x.exec(head)) && o.words.length < 6) o.words.push(u8.decode(Uint8Array.from(m[1], c => c.charCodeAt(0) & 255)));
  }catch(ex){}
  return {cam:o.cam && !o.ai, ai:o.ai, words:o.words.join(" ").slice(0, 1500)};
}
/* ---------- an archive (.zip): read piece by piece in the browser, without any library. Folders become hints ---------- */
const PIC = /\.(jpe?g|png|webp|heic|avif)$/i, bad = m => Object.assign(new Error(m), {say:m});
async function entries(f){
  const at = async (a, n) => new DataView(await f.slice(a, a + n).arrayBuffer()), tail = Math.min(f.size, 66000), t = await at(f.size - tail, tail); let e = -1; for(let i = tail - 22; i >= 0; i--) if(t.getUint32(i, true) === 0x06054b50){ e = i; break; }
  if(e < 0) throw bad("архив повреждён или это не ZIP"); const size = t.getUint32(e + 12, true), from = t.getUint32(e + 16, true); if(from === 0xffffffff) throw bad("архив больше 4 ГБ, разделите его"); const c = await at(from, size), out = []; let lock = 0;
  for(let p = 0; p + 46 <= c.byteLength && c.getUint32(p, true) === 0x02014b50;){
    const g = c.getUint16(p + 8, true), how = c.getUint16(p + 10, true), z = c.getUint32(p + 20, true), n = c.getUint32(p + 24, true), l = c.getUint16(p + 28, true), nb = new Uint8Array(c.buffer, p + 46, l), h = c.getUint32(p + 42, true); p += 46 + l + c.getUint16(p + 30, true) + c.getUint16(p + 32, true);
    let name; try{ name = new TextDecoder("utf-8", {fatal:true}).decode(nb); }catch(x){ name = new TextDecoder("ibm866").decode(nb); }   /* old Windows archives keep Russian names in cp866 */
    if(!n) continue;
    const get = async () => { const q = await at(h, 30), s = h + 30 + q.getUint16(26, true) + q.getUint16(28, true), b = f.slice(s, s + z); if(g & 1) throw bad("под паролем"); if(how === 0) return b; if(how !== 8) throw bad("незнакомое сжатие"); return new Response(b.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob(); };
    out.push({name:name.replace(/\\/g, "/"), n, lock:g & 1, get}); }
  return out;
}
/* → pictures and documents with descriptions, each with its folder. An archive inside an archive is opened once; box = which archive (numbers of two archives never mix) */
async function unzip(f, deep = "", box = f.name){
  const out = []; let lock = 0;
  for(const e of await entries(f)){
    const zip = /\.zip$/i.test(e.name), doc = KDWords.DOC.test(e.name) || KDWords.NOT.test(e.name); if(/(^|\/)(__MACOSX|\.)/.test(e.name) || !(PIC.test(e.name) || doc || zip && !deep) || e.n > (zip ? 500e6 : doc ? 20e6 : 60e6)) continue; if(e.lock){ lock++; continue; }
    const parts = e.name.split("/"), base = parts.pop(), path = parts.join("/"); if(zip){ try{ out.push(...await unzip(await e.get(), (path ? path + "/" : "") + base.replace(/\.zip$/i, ""), box)); }catch(x){} } else { const p = [deep, path].filter(Boolean).join("/"); out.push({name:base, path:p, dir:p.replace(/\//g, " "), doc, box, get:e.get}); } }
  if(!deep && !out.length) throw bad(lock ? "архив под паролем, снимите пароль" : "в архиве нет картинок"); return out.sort((a, b) => (a.dir + a.name).localeCompare(b.dir + b.name, "ru", {numeric:true}));
}
/* documents → descriptions tied to pictures (kd-words.js). pics: [{name, path, box}] → [description or null], and what to tell the master */
async function describe(docs, pics, lost){
  const own = pics.map(() => null), left = []; for(const d of docs){ if(KDWords.NOT.test(d.name)){ lost.push(d.name + ": такой документ не читаю, сохраните его как TXT или Word (.docx)"); continue; } try{ d.text = await KDWords.file(d.name, await d.get(), entries); if(!d.text.trim()) throw 0; }catch(e){ d.text = ""; lost.push(d.name + ": не смог прочитать текст"); } }
  for(const box of new Set(docs.map(d => d.box))){ const D = docs.filter(d => d.box === box && d.text), I = pics.map((p, i) => i).filter(i => pics[i].box === box), S = I.length ? I : pics.map((p, i) => i); if(!D.length || !S.length) continue;
    const r = KDWords.tie(D.map(d => ({name:d.name, dir:d.path, text:d.text})), S.map(i => ({name:pics[i].name, dir:pics[i].path}))); S.forEach((i, j) => { if(r.of[j]) own[i] = r.of[j]; }); left.push(...r.left); for(const m of r.mute) if(!/^(readme|license|прочти)/i.test(m)) lost.push(m + ": не понял, к каким картинкам этот текст. Поставьте перед каждым описанием номер картинки"); }
  return {own, left};
}
window.KDUnzip = unzip;   /* for tests */
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const put = (c, i) => { const x = c.getContext("2d", {willReadFrequently:true}); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); return x; };
async function pack(f, dir = "", own = null){
  const buf = await f.arrayBuffer(), I = inside(buf); let im, u = "";
  try{ im = await createImageBitmap(f); }catch(e){ im = new Image(); u = URL.createObjectURL(f); im.src = u; await im.decode(); }
  const W = im.width, H = im.height, k = Math.min(1, 1200 / Math.max(W, H)), big = cv(W * k, H * k); put(big, im); if(u) URL.revokeObjectURL(u); if(im.close) im.close();
  const s = Math.min(1, 400 / big.width), small = cv(big.width * s, big.height * s), sx = put(small, big), N = KDEye.N, e = cv(N, N), px = put(e, small).getImageData(0, 0, N, N).data;
  const g = sx.getImageData(0, 0, small.width, small.height), L = new Float32Array(small.width * small.height); let sum = 0; for(let i = 0; i < L.length; i++){ L[i] = .3 * g.data[i * 4] + .59 * g.data[i * 4 + 1] + .11 * g.data[i * 4 + 2]; sum += L[i]; }
  let q = 0, n = 0; for(let y = 1; y < small.height - 1; y++) for(let x = 1; x < small.width - 1; x++){ const i = y * small.width + x; q += (4 * L[i] - L[i - 1] - L[i + 1] - L[i - small.width] - L[i + small.width]) ** 2; n++; }
  let a = .88, img = big.toDataURL("image/jpeg", a); while(img.length > 900000 && a > .4) img = big.toDataURL("image/jpeg", a -= .12);
  return {act:"add", dir, own, file:f.name, words:I.words, cam:I.cam, ai:I.ai, ow:W, oh:H, w:big.width, h:big.height, img, small:small.toDataURL("image/jpeg", .82), eye:KDEye(px), q:{sharp:Math.sqrt(q / Math.max(1, n)), light:sum / L.length / 255}};
}
window.KDPhotoPack = pack;   /* for tests */
async function take(files){
  const A = Array.from(files); if(!A.length || up || !D) return; const lost = [], docs = []; let F = []; up = {i:0, n:0}; note = ""; draw();
  for(const f of A){
    if(/\.zip$/i.test(f.name) || /zip/.test(f.type)) try{ F.push(...await unzip(f)); }catch(e){ lost.push(f.name + ": " + (e.say || "не получилось распаковать")); }
    else if(/\.(rar|7z|tar|t?gz)$/i.test(f.name)) lost.push(f.name + ": такой архив не открываю, сохраните его как ZIP");
    else if(/^image\//.test(f.type) || PIC.test(f.name)) F.push({name:f.name, dir:"", path:"", box:"", get:async () => f}); else if(KDWords.DOC.test(f.name) || KDWords.NOT.test(f.name)) F.push({name:f.name, dir:"", path:"", box:"", doc:true, get:async () => f}); else lost.push(f.name + ": это не картинка, не описание и не архив"); }
  docs.push(...F.filter(x => x.doc)); F = F.filter(x => !x.doc); if(docs.length && !F.length){ await later(docs, lost); return; }
  const room = Math.max(0, (D.most || 60) - D.drafts.length); if(F.length > room){ lost.push(`взял ${room} из ${F.length}: больше ${D.most || 60} черновиков сразу не держу. Опубликуйте эти и загрузите остальные`); F = F.slice(0, room); } up.n = F.length; const W = await describe(docs, F, lost), got = {own:0, self:0};
  for(const f of F){ const own = W.own[up.i++]; bar(); try{ const g = await f.get(), r = await KDC.photo.act(await pack(new File([g], f.name, {type:g.type}), f.dir, own)); D.drafts.push(r.draft); own ? got.own++ : got.self++; list(); }
    catch(e){ const c = String(e && (e.code || e.message)); if(/photo-many/.test(c)){ lost.push("черновиков уже слишком много: опубликуйте или удалите часть"); break; } lost.push(f.name + (/kd\/|fetch|network/i.test(c) ? ": сервер не принял" : ": браузер не открыл этот файл")); } }
  up = null; note = (F.length > 1 ? `Разобрал фото: ${F.length - lost.filter(x => /сервер|браузер/.test(x)).length}. ` : "") + (docs.length ? `С вашим описанием: ${got.own}. ` + (got.self ? `Без описания: ${got.self}, для них агент подумал сам. ` : "") + (W.left.length ? `Есть описания без картинки: ${esc(W.left.slice(0, 12).join(", "))}. ` : "") : "") + (lost.length ? "Не всё получилось: " + esc(lost.join("; ")) + "." : ""); draw();
}
/* only documents were chosen: the descriptions of the pictures that already lie in the drafts */
async function later(docs, lost){
  const P = D.drafts.map(d => ({name:d.file, path:"", box:"", id:d.id})); let n = 0; if(!P.length){ up = null; note = "Это описания, а картинок ещё нет. Выберите картинки и документ вместе."; draw(); return; }
  for(const d of docs){ d.box = ""; d.path = ""; } const W = await describe(docs, P, lost); up.n = W.own.filter(Boolean).length;
  for(let i = 0; i < P.length; i++) if(W.own[i]){ up.i++; bar(); try{ const r = await KDC.photo.act({act:"set", id:P[i].id, own:W.own[i]}); D.drafts = D.drafts.map(d => d.id === r.draft.id ? r.draft : d); n++; }catch(e){ lost.push(P[i].name + ": сервер не принял"); } }
  up = null; note = `Описаний привязано к черновикам: ${n}. ` + (W.left.length ? `Есть описания без картинки: ${esc(W.left.slice(0, 12).join(", "))}. ` : "") + (lost.length ? "Не всё получилось: " + esc(lost.join("; ")) + "." : ""); draw();
}
/* ---------- the view ---------- */
function bar(){ const b = $("#pbUp"); if(b && up) b.innerHTML = up.n ? `<i style="width:${Math.round((up.i - .5) / up.n * 100)}%"></i><span>Смотрю фото ${up.i} из ${up.n}</span>` : `<span>Открываю…</span>`; }
const opts = d => Object.keys(D.groups).map(g => `<optgroup label="${esc(D.groups[g])}">${D.types.filter(t => t.group === g).map(t => `<option value="${t.id}"${t.id === d.type ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</optgroup>`).join("");
function card(d){
  const s3 = d.sure === 3, on = s3 && !off.has(d.id) && !stop(d), bad = d.bad.map(b => b === "twin" ? `Похоже, это уже есть на сайте: № ${String(d.twin).padStart(3, "0")}` : BAD[b]).filter(Boolean), w = wait === d.id;
  return `<article class="pb-c${on ? " on" : ""}${s3 ? "" : " ask"}" data-id="${esc(d.id)}" aria-busy="${w}">
    <div class="pb-ph"><img src="${url(d.img.s)}" alt="" width="${d.w}" height="${d.h}" loading="lazy"><label class="pb-ck"><input type="checkbox" data-pb="tick"${on ? " checked" : ""}${s3 && !stop(d) ? "" : " disabled"}><span>${s3 ? "Публиковать" : "Сначала ответьте"}</span></label></div>
    <div class="pb-t">
      ${s3 ? `<p class="pb-w"><b>${esc(where(d))}</b><small>${esc(BY[d.by] || "")}</small></p><h4>${esc(d.name.ru)}</h4>${src(d)}<p class="pb-x">${esc(d.text.ru)}</p><p class="pb-ai">${d.real ? REAL : AI}</p>`
        : `<p class="pb-w"><b>${d.sure === 2 ? "Скорее всего: " : "Может быть: "}${esc(D.groups[d.group])}</b></p>${d.own ? `<h4>${esc(d.name.ru)}</h4>${src(d)}<p class="pb-x">${esc(d.text.ru)}</p>` : ""}<h4>Что это за изделие?</h4><p class="ka-note">${d.own ? "Описание есть, но раздел по нему не ясен." : "По одной картинке точно не скажу."} Напишите слово или нажмите вариант.</p>${hint(d, s3)}<p class="pb-may">${[d.type].concat(d.may).map(t => `<button type="button" class="kh-q" data-pb="type" data-t="${t}">${esc(nameOf(t))}</button>`).join("")}</p>`}
      ${bad.length ? `<ul class="pb-bad">${bad.map(b => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
      ${s3 ? hint(d, s3) : ""}
      <div class="pb-r"><label class="pb-s">Вид <select data-pb="kind">${s3 ? "" : `<option value="" selected>выбрать из списка</option>`}${s3 ? opts(d) : opts({})}</select></label>
        <label class="pb-s">Это <select data-pb="real"><option value="0"${d.real ? "" : " selected"}>иллюстрация нейросети</option><option value="1"${d.real ? " selected" : ""}>настоящее фото нашей работы</option></select></label></div>
      ${edit === d.id ? editor(d) : ""}
      <div class="pb-r">${s3 ? `<button type="button" class="kh-q" data-pb="edit" aria-expanded="${edit === d.id}">${edit === d.id ? "Закрыть текст" : "Изменить текст"}</button>` : ""}<button type="button" class="kh-q pb-del" data-pb="del">Удалить</button></div>
    </div></article>`;
}
/* whose words are these: the master's (and in which languages) or the agent's */
const src = d => { const L = d.own ? Object.keys(LN).filter(l => d.own.text[l] || d.own.name[l]) : []; return L.length ? `<p class="pb-src">✓ Ваше описание${d.own.from ? `: ${esc(d.own.from)}` : ""}<small>${L.length < 4 ? `Ваши слова: ${L.map(l => LN[l]).join(", ")}. На остальных языках текст составил агент.` : "На всех четырёх языках"}</small></p>` : `<p class="pb-src me">Описания не было: текст составил агент</p>`; };
const hint = (d, s3) => `<form class="pb-h" data-pb-h><input name="h" maxlength="80" list="pbKinds" autocomplete="off" value="${esc(d.hint || "")}" placeholder="${s3 ? "Поправить: ключница лиса" : "Например: ночник кот"}" aria-label="Подсказка агенту"><button class="kh-q" type="submit">Готово</button></form>`;
const editor = d => `<form class="pb-e" data-pb-e><div class="pb-tb" role="group" aria-label="Язык">${Object.keys(LN).map(l => `<button type="button" class="kh-q${l === tab ? " on" : ""}" data-pb="lang" data-l="${l}" aria-pressed="${l === tab}">${LN[l]}</button>`).join("")}</div>
  <label>Название<input name="name" maxlength="90" lang="${tab}" value="${esc(d.name[tab])}"></label><label>Описание<textarea name="text" rows="7" maxlength="3000" lang="${tab}">${esc(d.text[tab])}</textarea></label><p class="ka-note">Меняется только выбранный язык.</p><button class="btn pri" type="submit">Сохранить</button></form>`;
function list(){
  const b = $("#pbList"); if(b) b.innerHTML = D.drafts.map(card).join(""); const g = $("#pbGo"), n = ready().length, q = D.drafts.filter(d => d.sure < 3).length; if(!g) return; g.hidden = !D.drafts.length;
  g.innerHTML = `<p><b>${n ? `Готово к публикации: ${n}` : "Пока нечего публиковать"}</b>${q ? `<span>Ждут вашего ответа: ${q}</span>` : ""}</p><button type="button" class="btn pri" data-pb="pub"${n && !up && wait !== "pub" ? "" : " disabled"}>${wait === "pub" ? "Публикую…" : "Опубликовать" + (n ? " " + n : "")}</button>`;
}
function draw(){
  const box = $("#pbBox"); if(!box) return; if(!D){ box.innerHTML = `<p class="ka-note" role="status">${esc(err || "Бужу агента…")}</p>`; return; }
  const L = more ? D.live : D.live.slice(0, 12);
  box.innerHTML = `<label class="pb-drop${up ? " busy" : ""}" id="pbDrop"><input type="file" accept="image/*,.txt,.md,.csv,.rtf,.docx,.odt,.pdf,.doc,text/plain,.zip,.rar,.7z,application/zip,application/x-zip-compressed" multiple${up ? " disabled" : ""}><span class="pb-ic" aria-hidden="true">＋</span><b>${up ? "Агент смотрит фото" : "Выбрать фото, описания или архив"}</b><small>${up ? "Не закрывайте страницу, пока идёт загрузка" : `Фото по одному, сразу много или архивом ZIP, до ${D.most || 60}. Описания кладите рядом: один документ TXT или Word, перед каждым текстом номер картинки. Нет описания: агент подумает сам.`}</small><div class="pb-up" id="pbUp"${up ? "" : " hidden"} role="status"></div></label>
    <p class="pb-msg" role="status" id="pbMsg">${note}</p>
    ${D.drafts.length ? `<div class="pb-hd"><h3>Проверьте</h3><p class="ka-note">Людей на фото агент не видит: проверьте сами, что нет детских лиц и чужих имён.</p></div>` : ""}
    <datalist id="pbKinds">${D.types.map(t => `<option value="${esc(t.name)}">`).join("")}</datalist><div class="pb-l" id="pbList"></div><div class="pb-go" id="pbGo"></div>
    ${D.live.length ? `<div class="pb-hd"><h3>На сайте: ${D.live.length}</h3><p class="ka-note">Каждое опубликованное фото агент запоминает и сравнивает с новыми.</p></div><div class="pb-on">${L.map(x => `<article><img src="${url(x.img.s)}" alt="" loading="lazy"><div><b>${esc(x.name.ru)}</b><small>№ ${x.no} · ${esc(where(x))}</small><p><a class="kh-q" href="production.html#p=${esc(x.id)}" target="_blank">Открыть</a><button type="button" class="kh-q" data-pb="off" data-no="${x.no}">Снять</button></p></div></article>`).join("")}</div>${D.live.length > L.length ? `<button type="button" class="kh-q" data-pb="more">Показать все</button>` : ""}` : ""}`;
  bar(); list();
}
const say = t => { note = t; const m = $("#pbMsg"); if(m) m.innerHTML = t; };
async function load(){ if(!admin()) return; draw(); try{ D = await KDC.photo.read(); err = ""; }catch(e){ err = "Агент не ответил. Подождите минуту и откройте раздел ещё раз."; } draw(); }
async function send(id, b){
  wait = id; const c = $(`.pb-c[data-id="${id}"]`); if(c) c.setAttribute("aria-busy", "true"); let r = null;
  try{ r = await KDC.photo.act(Object.assign({act:"set", id}, b)); D.drafts = D.drafts.map(d => d.id === id ? r.draft : d); say(r.unread ? "Такого слова агент не знает. Попробуйте другое или выберите вид из списка." : ""); }catch(e){ say("Не сохранилось. Попробуйте ещё раз."); } wait = ""; list(); return r;
}
document.addEventListener("click", async e => {
  const b = e.target.closest("button[data-pb]"); if(!b || !D) return; const k = b.dataset.pb, c = b.closest(".pb-c"), id = c && c.dataset.id;
  if(k === "type"){ await send(id, {type:b.dataset.t}); const f = $(`.pb-c[data-id="${id}"] [data-pb="tick"]`); if(f) f.focus({preventScroll:true}); return; }
  if(k === "edit"){ edit = edit === id ? "" : id; tab = "ru"; list(); const f = $(`.pb-c[data-id="${id}"] [name="name"]`); if(f) f.focus(); return; }
  if(k === "lang"){ tab = b.dataset.l; list(); const f = $(`.pb-c[data-id="${id}"] [data-l="${tab}"]`); if(f) f.focus(); return; }
  if(k === "more"){ more = true; draw(); return; }
  if(k === "del"){ if(!b.dataset.sure){ b.dataset.sure = 1; b.textContent = "Точно удалить?"; return; } try{ await KDC.photo.act({act:"del", id}); D.drafts = D.drafts.filter(d => d.id !== id); say("Удалено."); }catch(x){ say("Не удалилось. Попробуйте ещё раз."); } list(); return; }
  if(k === "off"){ b.disabled = true; try{ await KDC.photo.act({act:"off", no:+b.dataset.no}); D = await KDC.photo.read(); note = `№ ${b.dataset.no} снято с сайта и снова лежит в черновиках.`; draw(); }catch(x){ say("Не получилось. Попробуйте ещё раз."); b.disabled = false; } return; }
  if(k === "pub"){ const ids = ready().map(d => d.id); wait = "pub"; list(); try{ const r = await KDC.photo.act({act:"pub", ids}); D = await KDC.photo.read(); wait = ""; off = new Set(); note = `Опубликовано: ${r.done.length}. <a href="production.html#p=f-${r.done[0]}" target="_blank">Посмотреть на сайте</a>`; draw(); $("#pbMsg").scrollIntoView({block:"center"}); }catch(x){ wait = ""; say("Не опубликовалось. Попробуйте ещё раз."); list(); } }
});
document.addEventListener("change", e => {
  const t = e.target; if(t.closest("#pbDrop")){ take(t.files); return; } const c = t.closest && t.closest(".pb-c"); if(!c || !t.dataset.pb) return; const id = c.dataset.id;
  if(t.dataset.pb === "tick"){ t.checked ? off.delete(id) : off.add(id); list(); const f = $(`.pb-c[data-id="${id}"] [data-pb="tick"]`); if(f) f.focus({preventScroll:true}); } if(t.dataset.pb === "kind" && t.value) send(id, {type:t.value}); if(t.dataset.pb === "real") send(id, {real:t.value === "1"});
});
document.addEventListener("submit", e => {
  const f = e.target; if(f.matches("[data-pb-h]")){ e.preventDefault(); const v = f.elements.h.value.trim(); if(v) send(f.closest(".pb-c").dataset.id, {hint:v}); }
  if(f.matches("[data-pb-e]")){ e.preventDefault(); send(f.closest(".pb-c").dataset.id, {name:{[tab]:f.elements.name.value}, text:{[tab]:f.elements.text.value}}).then(r => { if(r) say("Текст сохранён."); }); }
});
for(const t of ["dragover", "dragleave", "drop"]) document.addEventListener(t, e => { const d = e.target.closest && e.target.closest("#pbDrop"); if(!d) return; e.preventDefault(); d.classList.toggle("over", t === "dragover"); if(t === "drop") take(e.dataTransfer.files); });
const on = () => document.documentElement.classList.contains("mt-photos");
document.addEventListener("mt:tab", e => { if(e.detail === "photos" && !up) load(); });
document.addEventListener("kdc:change", () => { if(on() && !D) load(); });
})();
