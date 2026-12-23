/* Karlo_design — files for the laser (owner, Dec 22 2026: «ввожу точный размер фанеры… одной кнопкой сгрузить макеты… DXF, SVG на все конструкторы»).
   Used by «Заказы мастерской» (kd-orders.js) and by the laboratory (the master's card «Файлы для резки» under the 3D view).
     KDCut.num("3,1") → 3.1 · KDCut.zip([{name:"папка/файл.dxf", text}]) → Blob (plain ZIP, UTF-8 names) · KDCut.save(blob | text, name)
     KDCut.box({s, hide}, ply, [w, h]) → {svg, dxf, sheets, size}: a box drawn by its own builder (box.html) in a hidden frame for that plywood */
(() => {
"use strict";
const num = v => { const n = parseFloat(String(v == null ? "" : v).trim().replace(",", ".")); return isFinite(n) ? Math.round(n * 100) / 100 : NaN; };
const okPly = v => v >= 2 && v <= 6;
const clean = s => String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().replace(/\.+$/, "") || "—";
const CRC = (() => { const t = new Uint32Array(256); for(let i = 0; i < 256; i++){ let c = i; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc = b => { let c = 0xFFFFFFFF; for(let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files){
  const E = new TextEncoder(), out = [], dir = [], used = new Set(); let at = 0, dl = 0;
  const d = new Date(), T = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, D = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
  files.forEach(f => {
    let name = f.name; for(let i = 2; used.has(name.toLowerCase()); i++) name = f.name.replace(/(\.\w+)$/, ` (${i})$1`); used.add(name.toLowerCase());
    const n = E.encode(name), b = E.encode(f.text), c = crc(b);
    const h = new DataView(new ArrayBuffer(30)); [[0, 0x04034b50, 4], [4, 20], [6, 0x0800], [8, 0], [10, T], [12, D], [14, c, 4], [18, b.length, 4], [22, b.length, 4], [26, n.length], [28, 0]].forEach(([o, v, w]) => w ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    const g = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20], [6, 20], [8, 0x0800], [10, 0], [12, T], [14, D], [16, c, 4], [20, b.length, 4], [24, b.length, 4], [28, n.length], [30, 0], [32, 0], [34, 0], [36, 0], [38, 0, 4], [42, at, 4]].forEach(([o, v, w]) => w ? g.setUint32(o, v, true) : g.setUint16(o, v, true));
    out.push(h.buffer, n, b); dir.push(g.buffer, n); at += 30 + n.length + b.length; dl += 46 + n.length;
  });
  const e = new DataView(new ArrayBuffer(22)); [[0, 0x06054b50, 4], [4, 0], [6, 0], [8, files.length], [10, files.length], [12, dl, 4], [16, at, 4], [20, 0]].forEach(([o, v, w]) => w ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
  return new Blob([...out, ...dir, e.buffer], {type:"application/zip"});
}
function save(data, name){
  const b = data instanceof Blob ? data : new Blob([data], {type:/\.svg$/.test(name) ? "image/svg+xml" : /\.dxf$/.test(name) ? "application/dxf" : "text/plain"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
/* one box after another: each opens box.html in a hidden frame and asks its builder (window.BX.cut) */
let chain = Promise.resolve();
const box = (d, ply, sheet) => { const p = chain.then(() => boxNow(d, ply, sheet)); chain = p.catch(() => 0); return p; };
function boxNow(d, ply, sheet){
  return new Promise((ok, no) => {
    const j = JSON.stringify({s:Object.assign({}, d.s || d.state || {}), hide:d.hide || []}), h = btoa(unescape(encodeURIComponent(j))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.style.cssText = "position:fixed;left:-2000px;top:0;width:900px;height:700px;border:0;visibility:hidden"; f.src = "box.html?embed=1&cut=1&lang=ru#s=" + h; document.body.appendChild(f);
    const t0 = Date.now(), end = (fn, v) => { clearInterval(t); setTimeout(() => f.remove(), 50); fn(v); };
    let asked = false; const t = setInterval(() => { let B = null; try{ B = f.contentWindow.BX; }catch(e){} if(Date.now() - t0 > 30000) return end(no, new Error("box")); if(!B || !B.cut || asked) return; asked = true; B.cut(ply, false, sheet).then(r => end(ok, r), e => end(no, e)); }, 150);
  });
}
/* ---------- the plywood is too thin or too thick for a piece: a warning window (owner, Dec 22: «минимальный и максимальный порог… как окно предупреждения») ----------
   KDCut.warn({v, list:[{name, who, min, max, low, high}], old, all}) → Promise: a number (the thickness to take), "part" (only for the pieces it suits) or null */
const W = {
  ru:{thick:"{v} мм — слишком толстая фанера", thin:"{v} мм — слишком тонкая фанера", bad:"Такой толщины не бывает", one:"Для «{n}» подходит фанера", mm:"от {a} до {b} мм", many:"Не подойдёт этим изделиям:", why:"Почему", ask:"Вы хотели {v} мм?", yes:"Да, {v} мм", fix:"Исправить число", part:"Применить к остальным", keep:"эти останутся на {v} мм", num:"Впишите толщину числом в миллиметрах, например 3,15.",
    shape:"меняются пропорции: изделие перестаёт быть похожим на себя", edge:"прорези подходят слишком близко к краю или друг к другу, перемычки сломаются", clash:"детали упираются друг в друга, изделие не соберётся", thin2:"детали получаются уже 4 мм и сломаются", sheet:"детали не помещаются на лист 300×300", loose:"соединения перестают держаться без клея", build:"конструктор не может построить детали", end:"конструктор рассчитан на фанеру от 2 до 6 мм"},
  uk:{thick:"{v} мм — занадто товста фанера", thin:"{v} мм — занадто тонка фанера", bad:"Такої товщини не буває", one:"Для «{n}» підходить фанера", mm:"від {a} до {b} мм", many:"Не підійде цим виробам:", why:"Чому", ask:"Ви хотіли {v} мм?", yes:"Так, {v} мм", fix:"Виправити число", part:"Застосувати до решти", keep:"ці залишаться на {v} мм", num:"Впишіть товщину числом у міліметрах, наприклад 3,15.",
    shape:"змінюються пропорції виробу", edge:"прорізи надто близько до краю або одна до одної", clash:"деталі впираються одна в одну, виріб не збереться", thin2:"деталі вужчі за 4 мм і зламаються", sheet:"деталі не вміщуються на лист 300×300", loose:"з'єднання перестають триматися без клею", build:"конструктор не може побудувати деталі", end:"конструктор розрахований на фанеру від 2 до 6 мм"},
  fi:{thick:"{v} mm — liian paksu vaneri", thin:"{v} mm — liian ohut vaneri", bad:"Tällaista paksuutta ei ole", one:"Malliin ”{n}” sopii vaneri", mm:"{a}–{b} mm", many:"Ei sovi näihin:", why:"Miksi", ask:"Tarkoititko {v} mm?", yes:"Kyllä, {v} mm", fix:"Korjaa luku", part:"Käytä muihin", keep:"nämä jäävät {v} mm:iin", num:"Kirjoita paksuus millimetreinä, esimerkiksi 3,15.",
    shape:"mallin mittasuhteet muuttuvat", edge:"kolot tulevat liian lähelle reunaa tai toisiaan", clash:"osat osuvat toisiinsa eikä mallia voi koota", thin2:"osat ovat alle 4 mm leveitä ja katkeavat", sheet:"osat eivät mahdu levylle 300×300", loose:"liitokset eivät pidä ilman liimaa", build:"osia ei voi rakentaa", end:"rakentaja on tehty 2–6 mm vanerille"},
  en:{thick:"{v} mm is too thick", thin:"{v} mm is too thin", bad:"There is no such thickness", one:"“{n}” can be made of plywood", mm:"from {a} to {b} mm", many:"It does not suit these pieces:", why:"Why", ask:"Did you mean {v} mm?", yes:"Yes, {v} mm", fix:"Correct the number", part:"Apply to the others", keep:"these stay at {v} mm", num:"Type the thickness in millimetres, for example 3.15.",
    shape:"the proportions of the piece change", edge:"slots come too close to an edge or to each other", clash:"parts run into each other, the piece cannot be assembled", thin2:"parts get narrower than 4 mm and break", sheet:"parts do not fit a 300×300 sheet", loose:"joints no longer hold without glue", build:"the parts cannot be built", end:"the builder is made for 2–6 mm plywood"}};
const lang = () => W[(window.KD && KD.lang) || "ru"] || W.ru, dec = v => { const s = String(+(+v).toFixed(2)); return s.replace(".", ","); }, he = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
let wd = null;
function warn(o){
  const T = o.ru ? W.ru : lang(), f = (k, m) => Object.entries(m || {}).reduce((s, [a, b]) => s.replace("{" + a + "}", b), T[k]), L = o.list || [], ok = isFinite(o.v) && o.v > 0;
  if(!wd){ wd = document.createElement("dialog"); wd.className = "kw"; document.body.appendChild(wd);
    const st = document.createElement("style"); st.textContent = ".kw{width:min(480px,calc(100vw - 28px));max-height:calc(100dvh - 40px);overflow:auto;box-sizing:border-box;margin:auto;padding:26px 24px;border-radius:24px;border:1px solid rgba(224,168,95,.6);background:#1b130d;color:var(--ww)}.kw::backdrop{background:rgba(0,0,0,.72)}.kw h2{margin:0 0 14px;font:500 27px/1.15 var(--fd);color:#ffd9a0}.kw p{margin:0 0 12px;font:500 15px/1.5 var(--fb)}.kw .kw-r{font:500 34px/1.1 var(--fd);color:var(--gold);margin:2px 0 14px}.kw .kw-b{position:relative;height:10px;border-radius:9px;background:rgba(255,255,255,.1);margin:4px 0 30px}.kw .kw-b i{position:absolute;top:0;bottom:0;border-radius:9px;background:var(--gold)}.kw .kw-b b{position:absolute;top:-6px;width:4px;height:22px;margin-left:-2px;border-radius:3px;background:#ff7a5c}.kw .kw-b span{position:absolute;top:18px;transform:translateX(-50%);font:600 12px/1 var(--fb);color:var(--mut);white-space:nowrap}.kw .kw-b span.v{color:#ff9a80;top:18px}.kw ul{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:8px}.kw li{padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.05);font:500 14px/1.4 var(--fb)}.kw li small{display:block;color:var(--mut)}.kw .kw-a{display:grid;gap:10px;margin-top:16px}.kw .btn{min-height:50px;justify-content:center}"; document.head.appendChild(st); }
  const lo = L.length ? Math.max(...L.map(x => x.min)) : 2, hi = L.length ? Math.min(...L.map(x => x.max)) : 6, guess = ok ? [o.v / 10, o.v / 100, o.v / 1000].map(v => Math.round(v * 100) / 100).find(v => v >= lo && v <= hi) : 0;
  const why = x => T[(o.v > x.max ? x.high : x.low) === "thin" ? "thin2" : (o.v > x.max ? x.high : x.low) || "end"], one = L.length === 1 && !o.all, x = L[0];
  const end = Math.max(8, Math.min(o.v * 1.1, 30)), pc = v => Math.min(98, Math.max(1, v / end * 100));
  wd.innerHTML = `<h2>⚠️ ${he(!ok ? T.bad : f(L.length && o.v > lo ? "thick" : "thin", {v:dec(o.v)}))}</h2>` + (!ok ? `<p>${he(T.num)}</p>` : one
    ? `<p>${he(f("one", {n:x.name}))}</p><div class="kw-r">${he(f("mm", {a:dec(x.min), b:dec(x.max)}))}</div><div class="kw-b" aria-hidden="true"><i style="left:${pc(x.min)}%;width:${pc(x.max) - pc(x.min)}%"></i><b style="left:${pc(o.v)}%"></b><span style="left:${(pc(x.min) + pc(x.max)) / 2}%">${dec(x.min)}–${dec(x.max)}</span>${pc(o.v) - (pc(x.min) + pc(x.max)) / 2 > 14 ? `<span class="v" style="left:${Math.min(93, pc(o.v))}%">${dec(o.v)}</span>` : ""}</div><p><b>${he(T.why)}:</b> ${he(why(x))}.</p>`
    : `<p>${he(T.many)}</p><ul>${L.map(y => `<li><b>${he(y.name)}</b>${y.who ? " · " + he(y.who) : ""}<small>${he(f("mm", {a:dec(y.min), b:dec(y.max)}))} — ${he(why(y))}</small></li>`).join("")}</ul>`)
    + (guess ? `<p>${he(f("ask", {v:dec(guess)}))}</p>` : "") + `<div class="kw-a">${guess ? `<button type="button" class="btn pri" data-w="${guess}"><span>${he(f("yes", {v:dec(guess)}))}</span></button>` : ""}<button type="button" class="btn${guess ? "" : " pri"}" data-w=""><span>${he(T.fix)}</span></button>${o.part ? `<button type="button" class="btn" data-w="part"><span>${he(T.part)}</span></button><p style="margin:0;text-align:center;color:var(--mut)">${he(f("keep", {v:dec(o.old)}))}</p>` : ""}</div>`;
  return new Promise(res => { let r = null; wd.onclick = e => { const b = e.target.closest("[data-w]"); if(b){ r = b.dataset.w === "part" ? "part" : b.dataset.w ? +b.dataset.w : null; wd.close(); } }; wd.onclose = () => res(r); wd.showModal(); });
}
window.KDCut = {num, okPly, clean, zip, save, box, warn};

/* ---------- the laboratory: a card of the master ---------- */
if(!document.querySelector('script[src*="kd-lab.js"]')) return;
const T = {
  ru:{t:"Файлы для резки", d:"Впишите, что показал штангенциркуль: прорези и шипы пересчитаются под этот лист.", p:"Толщина фанеры, мм", z:"Размер листа, мм", zb:"Размер листа — двумя числами, например 400×600.", zo:"Есть деталь больше листа {z} мм. Возьмите лист побольше.", s:"Листов {z}: {n} · деталей: {k}", bad:"Толщина — от 2 до 6 мм.", err:"С этой толщиной модель не построилась. Напишите мне об этом.", w:"Готовлю файл…", ok:"Скачано: {f}", b:"Коробка: файл сделает её конструктор."},
  uk:{t:"Файли для різання", d:"Впишіть, що показав штангенциркуль: прорізи й шипи перерахуються під цей лист.", p:"Товщина фанери, мм", z:"Розмір листа, мм", zb:"Розмір листа — двома числами, наприклад 400×600.", zo:"Є деталь більша за лист {z} мм. Візьміть більший лист.", s:"Листів {z}: {n} · деталей: {k}", bad:"Товщина — від 2 до 6 мм.", err:"З цією товщиною модель не побудувалася.", w:"Готую файл…", ok:"Завантажено: {f}", b:"Коробка: файл зробить її конструктор."},
  fi:{t:"Leikkaustiedostot", d:"Kirjoita työntömitan lukema: kolot ja kielekkeet lasketaan tälle levylle.", p:"Vanerin paksuus, mm", z:"Levyn koko, mm", zb:"Kirjoita levyn koko kahtena lukuna, esimerkiksi 400×600.", zo:"Jokin osa on suurempi kuin levy {z} mm. Valitse suurempi levy.", s:"Levyjä {z}: {n} · osia: {k}", bad:"Paksuus 2–6 mm.", err:"Mallia ei voitu rakentaa tällä paksuudella.", w:"Valmistelen tiedostoa…", ok:"Ladattu: {f}", b:"Laatikko: tiedoston tekee sen oma rakentaja."},
  en:{t:"Cutting files", d:"Type what the caliper shows: slots and tabs are recalculated for this sheet.", p:"Plywood thickness, mm", z:"Sheet size, mm", zb:"Type the sheet size as two numbers, for example 400×600.", zo:"A part is bigger than the {z} mm sheet. Take a bigger sheet.", s:"Sheets {z}: {n} · parts: {k}", bad:"Thickness: 2 to 6 mm.", err:"The model could not be built for this thickness.", w:"Preparing the file…", ok:"Downloaded: {f}", b:"Box: its own builder makes the file."}};
const $ = s => document.querySelector(s), tx = k => (T[KD.lang] || T.en)[k], KEY = "kd_lab_ply", KEZ = "kd_lab_sheet", info = $("#stInfo"); if(!info) return;
const st = document.createElement("style"); st.textContent = ".kcut{display:grid;gap:10px;margin-top:12px;padding:14px 16px;border:1px solid rgba(217,164,65,.45);border-radius:20px;background:rgba(214,167,74,.07)}.kcut[hidden]{display:none}.kcut b{font:600 16px/1.3 var(--fb);color:var(--gold)}.kcut p{margin:0;font:500 13px/1.45 var(--fb);color:var(--mut)}.kcut div{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.kcut label{display:grid;gap:4px;font:600 12px/1.3 var(--fb);color:var(--gold)}.kcut input{width:120px;min-height:46px;box-sizing:border-box;padding:0 14px;border-radius:14px;border:1px solid var(--line2);background:rgba(0,0,0,.3);color:var(--ww);font:600 18px/1 var(--fb)}.kcut .btn{min-height:46px}#stSvg,#stDxf{display:none!important}"; document.head.appendChild(st);
const c = document.createElement("section"); c.className = "kcut"; c.id = "kcCard"; c.innerHTML = '<b></b><p></p><div><label><span></span><input type="text" inputmode="decimal" autocomplete="off"></label><label><span></span><input type="text" autocomplete="off" data-z></label><button type="button" class="btn pri" data-f="dxf"><span>DXF</span></button><button type="button" class="btn" data-f="svg"><span>SVG</span></button></div><p role="status" aria-live="polite"></p>';
const inp = c.querySelector("input"), inz = c.querySelector("[data-z]"), msg = c.lastElementChild; let ply = 3; try{ ply = num(localStorage.getItem(KEY)) || 3; }catch(e){} inp.value = String(ply); let sheet = [300, 300]; try{ sheet = KDSheet.size(localStorage.getItem(KEZ)) || sheet; }catch(e){} inz.value = KDSheet.txt(sheet);
const boxOn = () => { const f = $("iframe.st-boxf"); return f && !f.hidden ? f : null; };
const place = () => { const b = $("#stBuilder"), f = boxOn(); if(f){ if(c.previousElementSibling !== f) f.after(c); } else { const k = $("#kkCard") || info; if(c.nextElementSibling !== k) k.before(c); } };
let mk = "", mm = null;
const model = () => { const s = window.STUDIO; if(!s || !s.kind) return null; const k = s.kind + ply + (window.KDClick ? KDClick.mode() : "") + JSON.stringify(s.params); if(k !== mk){ mk = k; try{ mm = STM.build(s.kind, Object.assign({}, s.params, {ply, lang:KD.lang})); if(window.KDTight) mm = KDTight.tighten(mm); if(window.KDClick) mm = KDClick.use(s.kind, mm); }catch(e){ mm = null; } } return mm; };
/* the thickness must suit the open piece; tested once per piece, near 3 mm it always does */
const LM = new Map();
async function suits(fr){
  if(!window.KDTight || ply >= 2.8 && ply <= 3.3) return null;
  const s = STUDIO, B = fr && fr.contentWindow.BX, k = fr ? JSON.stringify(B && B.state) : s.kind + JSON.stringify(s.params), name = ($(".st-tab.on b") || {}).textContent || "";
  if(fr && (!B || !window.KDBox)) return okPly(ply) ? null : {name, min:2, max:6, low:"end", high:"end"};
  if(!LM.has(k)) LM.set(k, fr ? await KDTight.boxLimits({s:B.state}) : await KDTight.limits(t => KDTight.tighten(STM.build(s.kind, Object.assign({}, s.params, {ply:t})))));
  const l = LM.get(k); return ply < l.min || ply > l.max ? Object.assign({name}, l) : null;
}
let tm = 0;
const draw = () => { place(); c.children[0].textContent = "✂️ " + tx("t"); c.children[1].textContent = tx("d"); c.querySelector("label span").textContent = tx("p"); inz.previousElementSibling.textContent = tx("z"); if(boxOn()){ msg.textContent = tx("b"); return; } clearTimeout(tm); tm = setTimeout(() => { if(!okPly(ply)){ msg.textContent = tx("bad"); return; } if(!sheet){ msg.textContent = tx("zb"); return; } const m = model(), L = m && KDSheet.layout(m, sheet); msg.textContent = m ? L.big ? tx("zo").replace("{z}", KDSheet.txt(sheet)) : tx("s").replace("{z}", KDSheet.txt(sheet)).replace("{n}", L.sheets.length).replace("{k}", m.parts.length) : window.STUDIO && STUDIO.kind ? tx("err") : ""; }, 350); };
inp.addEventListener("input", () => { ply = num(inp.value); if(okPly(ply)) try{ localStorage.setItem(KEY, String(ply)); }catch(e){} draw(); });
inz.addEventListener("input", () => { sheet = KDSheet.size(inz.value); if(sheet) try{ localStorage.setItem(KEZ, KDSheet.txt(sheet)); }catch(e){} draw(); });
inz.addEventListener("change", () => { if(sheet) inz.value = KDSheet.txt(sheet); });
c.addEventListener("click", async e => { const b = e.target.closest("[data-f]"); if(!b) return; if(!(ply > 0)){ await warn({v:NaN}); inp.focus(); return; } if(!sheet){ msg.textContent = tx("zb"); inz.focus(); return; } const f = b.dataset.f, fr = boxOn(); msg.textContent = tx("w"); await new Promise(r => setTimeout(r, 30));
  { const g = await suits(fr); if(g){ msg.textContent = ""; const v = await warn({v:ply, list:[g]}); if(typeof v === "number"){ ply = v; inp.value = String(v); try{ localStorage.setItem(KEY, String(v)); }catch(e){} draw(); } inp.focus(); return; } }
  try{ let text, nm; if(fr){ for(let i = 0; i < 80 && !((fr.contentWindow || {}).BX || {}).cut; i++) await new Promise(r => setTimeout(r, 250)); const r = await fr.contentWindow.BX.cut(ply, true, sheet); if(r.big){ msg.textContent = tx("zo").replace("{z}", KDSheet.txt(sheet)); return; } text = r[f]; nm = `karlo-box-${r.size}`; } else { const m = model(), s = STUDIO; if(!m) throw 0; if(KDSheet.layout(m, sheet).big){ msg.textContent = tx("zo").replace("{z}", KDSheet.txt(sheet)); inz.focus(); return; } text = f === "dxf" ? KDSheet.dxf(m, undefined, sheet) : KDSheet.svg(m, {kind:s.kind, ply, sheet}); nm = ["karlo", s.kind, s.params.type || s.params.style || s.params.shape || "", s.params.L || ""].filter(Boolean).join("-"); }
    nm += `-${ply}mm-${sheet.join("x")}.${f}`; save(text, nm); msg.textContent = tx("ok").replace("{f}", nm); }catch(x){ msg.textContent = tx("err"); } });
document.addEventListener("st:model", draw); window.addEventListener("click", e => { if(e.target.closest && e.target.closest(".st-tab")) setTimeout(draw, 60); }, true);   /* window + capture: kd-studio-box.js stops the click of the box tab at the document */ KD.onLang(draw); setTimeout(draw, 300);
})();
