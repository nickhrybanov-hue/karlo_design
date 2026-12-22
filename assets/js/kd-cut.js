/* Karlo_design — files for the laser (owner, Dec 22 2026: «ввожу точный размер фанеры… одной кнопкой сгрузить макеты… DXF, SVG на все конструкторы»).
   Used by «Заказы мастерской» (kd-orders.js) and by the laboratory (the master's card «Файлы для резки» under the 3D view).
     KDCut.num("3,1") → 3.1 · KDCut.zip([{name:"папка/файл.dxf", text}]) → Blob (plain ZIP, UTF-8 names) · KDCut.save(blob | text, name)
     KDCut.box({s, hide}, ply) → {svg, dxf, sheets, size}: a box drawn by its own builder (box.html) in a hidden frame for that plywood */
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
const box = (d, ply) => { const p = chain.then(() => boxNow(d, ply)); chain = p.catch(() => 0); return p; };
function boxNow(d, ply){
  return new Promise((ok, no) => {
    const j = JSON.stringify({s:Object.assign({}, d.s || d.state || {}), hide:d.hide || []}), h = btoa(unescape(encodeURIComponent(j))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.style.cssText = "position:fixed;left:-2000px;top:0;width:900px;height:700px;border:0;visibility:hidden"; f.src = "box.html?embed=1&cut=1&lang=ru#s=" + h; document.body.appendChild(f);
    const t0 = Date.now(), end = (fn, v) => { clearInterval(t); setTimeout(() => f.remove(), 50); fn(v); };
    let asked = false; const t = setInterval(() => { let B = null; try{ B = f.contentWindow.BX; }catch(e){} if(Date.now() - t0 > 30000) return end(no, new Error("box")); if(!B || !B.cut || asked) return; asked = true; B.cut(ply).then(r => end(ok, r), e => end(no, e)); }, 150);
  });
}
window.KDCut = {num, okPly, clean, zip, save, box};

/* ---------- the laboratory: a card of the master ---------- */
if(!document.querySelector('script[src*="kd-lab.js"]')) return;
const T = {
  ru:{t:"Файлы для резки", d:"Впишите, что показал штангенциркуль: прорези и шипы пересчитаются под этот лист.", p:"Толщина фанеры, мм", s:"Листов 300×300: {n} · деталей: {k}", bad:"Толщина — от 2 до 6 мм.", err:"С этой толщиной модель не построилась. Напишите мне об этом.", w:"Готовлю файл…", ok:"Скачано: {f}", b:"Коробка: файл сделает её конструктор."},
  uk:{t:"Файли для різання", d:"Впишіть, що показав штангенциркуль: прорізи й шипи перерахуються під цей лист.", p:"Товщина фанери, мм", s:"Листів 300×300: {n} · деталей: {k}", bad:"Товщина — від 2 до 6 мм.", err:"З цією товщиною модель не побудувалася.", w:"Готую файл…", ok:"Завантажено: {f}", b:"Коробка: файл зробить її конструктор."},
  fi:{t:"Leikkaustiedostot", d:"Kirjoita työntömitan lukema: kolot ja kielekkeet lasketaan tälle levylle.", p:"Vanerin paksuus, mm", s:"Levyjä 300×300: {n} · osia: {k}", bad:"Paksuus 2–6 mm.", err:"Mallia ei voitu rakentaa tällä paksuudella.", w:"Valmistelen tiedostoa…", ok:"Ladattu: {f}", b:"Laatikko: tiedoston tekee sen oma rakentaja."},
  en:{t:"Cutting files", d:"Type what the caliper shows: slots and tabs are recalculated for this sheet.", p:"Plywood thickness, mm", s:"Sheets 300×300: {n} · parts: {k}", bad:"Thickness: 2 to 6 mm.", err:"The model could not be built for this thickness.", w:"Preparing the file…", ok:"Downloaded: {f}", b:"Box: its own builder makes the file."}};
const $ = s => document.querySelector(s), tx = k => (T[KD.lang] || T.en)[k], KEY = "kd_lab_ply", info = $("#stInfo"); if(!info) return;
const st = document.createElement("style"); st.textContent = ".kcut{display:grid;gap:10px;margin-top:12px;padding:14px 16px;border:1px solid rgba(217,164,65,.45);border-radius:20px;background:rgba(214,167,74,.07)}.kcut[hidden]{display:none}.kcut b{font:600 16px/1.3 var(--fb);color:var(--gold)}.kcut p{margin:0;font:500 13px/1.45 var(--fb);color:var(--mut)}.kcut div{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.kcut label{display:grid;gap:4px;font:600 12px/1.3 var(--fb);color:var(--gold)}.kcut input{width:120px;min-height:46px;box-sizing:border-box;padding:0 14px;border-radius:14px;border:1px solid var(--line2);background:rgba(0,0,0,.3);color:var(--ww);font:600 18px/1 var(--fb)}.kcut .btn{min-height:46px}#stSvg,#stDxf{display:none!important}"; document.head.appendChild(st);
const c = document.createElement("section"); c.className = "kcut"; c.id = "kcCard"; c.innerHTML = '<b></b><p></p><div><label><span></span><input type="text" inputmode="decimal" autocomplete="off"></label><button type="button" class="btn pri" data-f="dxf"><span>DXF</span></button><button type="button" class="btn" data-f="svg"><span>SVG</span></button></div><p role="status" aria-live="polite"></p>';
const inp = c.querySelector("input"), msg = c.lastElementChild; let ply = 3; try{ ply = num(localStorage.getItem(KEY)) || 3; }catch(e){} inp.value = String(ply);
const boxOn = () => { const f = $("iframe.st-boxf"); return f && !f.hidden ? f : null; };
const place = () => { const b = $("#stBuilder"), f = boxOn(); if(f){ if(c.previousElementSibling !== f) f.after(c); } else { const k = $("#kkCard") || info; if(c.nextElementSibling !== k) k.before(c); } };
let mk = "", mm = null;
const model = () => { const s = window.STUDIO; if(!s || !s.kind) return null; const k = s.kind + ply + JSON.stringify(s.params); if(k !== mk){ mk = k; try{ mm = STM.build(s.kind, Object.assign({}, s.params, {ply, lang:KD.lang})); }catch(e){ mm = null; } } return mm; };
let tm = 0;
const draw = () => { place(); c.children[0].textContent = "✂️ " + tx("t"); c.children[1].textContent = tx("d"); c.querySelector("label span").textContent = tx("p"); if(boxOn()){ msg.textContent = tx("b"); return; } clearTimeout(tm); tm = setTimeout(() => { if(!okPly(ply)){ msg.textContent = tx("bad"); return; } const m = model(); msg.textContent = m ? tx("s").replace("{n}", KDSheet.count(m)).replace("{k}", m.parts.length) : window.STUDIO && STUDIO.kind ? tx("err") : ""; }, 350); };
inp.addEventListener("input", () => { ply = num(inp.value); if(okPly(ply)) try{ localStorage.setItem(KEY, String(ply)); }catch(e){} draw(); });
c.addEventListener("click", async e => { const b = e.target.closest("[data-f]"); if(!b) return; if(!okPly(ply)){ msg.textContent = tx("bad"); inp.focus(); return; } const f = b.dataset.f, fr = boxOn(); msg.textContent = tx("w");
  try{ let text, nm; if(fr){ for(let i = 0; i < 80 && !((fr.contentWindow || {}).BX || {}).cut; i++) await new Promise(r => setTimeout(r, 250)); const r = await fr.contentWindow.BX.cut(ply, true); text = r[f]; nm = `karlo-box-${r.size}`; } else { const m = model(), s = STUDIO; if(!m) throw 0; text = f === "dxf" ? KDSheet.dxf(m) : KDSheet.svg(m, {kind:s.kind, ply}); nm = ["karlo", s.kind, s.params.type || s.params.style || s.params.shape || "", s.params.L || ""].filter(Boolean).join("-"); }
    nm += `-${ply}mm.${f}`; save(text, nm); msg.textContent = tx("ok").replace("{f}", nm); }catch(x){ msg.textContent = tx("err"); } });
document.addEventListener("st:model", draw); window.addEventListener("click", e => { if(e.target.closest && e.target.closest(".st-tab")) setTimeout(draw, 60); }, true);   /* window + capture: kd-studio-box.js stops the click of the box tab at the document */ KD.onLang(draw); setTimeout(draw, 300);
})();
