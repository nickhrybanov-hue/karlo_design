/* Karlo_design — «Карло админ» → «🔍 Проверка конструкторов» (master.html #check).
   Shows the night robot's report (assets/data/kit-check.json, written by tests/kits/inspect.cjs on GitHub every night and
   after every change of a kit) as a dial + one card per kit with every error found; «Открыть в конструкторе» opens the
   exact variant in the lab (#kit=…), «Перепроверить» / «Проверить всё сейчас» run the SAME checks (kd-inspect.js) live
   in a hidden lab frame on this device, so the owner sees at once whether a fix worked. Russian only (master's page). */
(() => {
"use strict";
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
const ICON = {build:"⛔", fit:"🧩", sheet:"📏", small:"✂️", edge:"🪚", guide:"📐"};
const CHECKS = [["⛔", "Собирается", "конструктор строится без ошибки"], ["🧩", "Детали сходятся", "ни одна деталь не заходит в другую — и в собранном виде, и с открытыми дверями и повёрнутыми колёсами"],
  ["📏", "Лист 300×300", "каждая деталь помещается на лист"], ["✂️", "Не тоньше 4 мм", "ни одна деталь не сломается"], ["📐", "Инструкция", "каждая деталь есть в инструкции ровно один раз, номера без пропусков"]];
let box = null, rep = null, live = null, frame = null, fready = null, names = {}, vlab = {}, running = false;
const when = t => { try{ return new Date(t).toLocaleString("ru-RU", {timeZone:"Europe/Helsinki", day:"numeric", month:"long", hour:"2-digit", minute:"2-digit"}); }catch(e){ return t; } };
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
const link = it => "lab.html#kit=" + encodeURIComponent(it.kind) + (it.vf && it.v != null ? "&" + it.vf + "=" + encodeURIComponent(it.v) : "") + (it.sf && it.size != null ? "&" + it.sf + "=" + it.size : "");
const vName = it => (vlab[it.kind + ":" + it.v]) || it.v || "";
function dial(pct, sub, busy){
  const a = Math.max(0, Math.min(100, pct)), ang = -90 + a * 1.8, R = 92, arc = (f, t) => { const p = x => [110 + R * Math.cos(Math.PI * (1 - x / 100)), 110 - R * Math.sin(Math.PI * (1 - x / 100))], [x1, y1] = p(f), [x2, y2] = p(t); return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  const ticks = Array.from({length:11}, (_, i) => { const x = i * 10, c = Math.cos(Math.PI * (1 - x / 100)), s = Math.sin(Math.PI * (1 - x / 100)); return `<line x1="${(110 + 78 * c).toFixed(1)}" y1="${(110 - 78 * s).toFixed(1)}" x2="${(110 + 70 * c).toFixed(1)}" y2="${(110 - 70 * s).toFixed(1)}"/>`; }).join("");
  return `<svg class="kc-dial${busy ? " kc-busy" : ""}" viewBox="0 0 220 158" role="img" aria-label="Исправно ${Math.round(a)} процентов">
    <path d="${arc(0, 60)}" class="kc-z0"/><path d="${arc(60, 90)}" class="kc-z1"/><path d="${arc(90, 100)}" class="kc-z2"/>
    <g class="kc-tk">${ticks}</g><text x="18" y="128" class="kc-sm">0</text><text x="190" y="128" class="kc-sm">100</text>
    <g class="kc-needle" style="transform:rotate(${ang.toFixed(1)}deg)"><line x1="110" y1="110" x2="110" y2="34"/><circle cx="110" cy="110" r="7"/></g>
    <text x="110" y="152" class="kc-pc">${Math.round(a)}%</text></svg><p class="kc-sub">${sub}</p>`;
}
function issueHTML(it, k){
  return `<li class="kc-it" data-k="${k}"><div class="kc-ih"><b>${esc(vName(it))}${it.size != null ? " · " + it.size + " мм" : ""}</b><span>${it.parts ? it.parts + " " + plural(it.parts, "деталь", "детали", "деталей") : ""}</span></div>
    <ul class="kc-bad">${it.bad.map(b => `<li><i aria-hidden="true">${ICON[b.c] || "•"}</i><span>${esc(b.t)}${b.n && b.n.length ? `: <em>${b.n.map(esc).join(", ")}</em>` : ""}</span></li>`).join("")}</ul>
    <div class="kc-act"><a class="btn" href="${esc(link(it))}" target="_blank" rel="noopener">Открыть в конструкторе</a><button type="button" class="btn kc-re" data-k="${k}">Перепроверить</button><span class="kc-res" aria-live="polite"></span></div></li>`;
}
let items = [];
function draw(){
  if(!box) return;
  const src = live || rep;
  if(!src){ box.innerHTML = `<p class="ms-note">Отчёт робота ещё не готов. Нажмите «Проверить всё сейчас».</p>` + controls(); return; }
  items = [];
  const kinds = src.kinds.slice().sort((a, b) => (a.total - a.ok ? 0 : 1) - (b.total - b.ok ? 0 : 1) || (b.total - b.ok) - (a.total - a.ok));
  const pct = src.total ? src.ok / src.total * 100 : 0, bad = src.total - src.ok;
  box.innerHTML = `<div class="kc-top"><div class="kc-g">${dial(pct, `<b>${src.ok} из ${src.total}</b> вариантов без ошибок${bad ? ` · <span class="kc-warn">${bad} с ошибками</span>` : ""}`)}</div>
    <div class="kc-info"><p class="kc-when">${live ? "🔄 Проверено сейчас на этом устройстве · " + esc(when(live.at)) : "🤖 Последняя проверка робота: " + esc(when(src.at))}</p>
    <p class="ms-note">Робот сам, без ИИ и без затрат, <b>каждую ночь в 03:17</b> и после каждого изменения конструкторов собирает все конструкторы во всех моделях и в трёх размерах (самый маленький, обычный, самый большой) и проверяет:</p>
    <ul class="kc-checks">${CHECKS.map(c => `<li><i aria-hidden="true">${c[0]}</i><b>${c[1]}</b> — ${c[2]}</li>`).join("")}</ul>
    <p class="ms-note">Робот находит ошибки, но сам их не исправляет. После исправления нажмите «Перепроверить» у ошибки — сразу видно, ушла она или нет.</p>${controls()}</div></div>
    <div class="kc-kits">${kinds.map(g => { const nb = g.total - g.ok;
      return `<details class="kc-kit${nb ? " kc-has" : ""}"${nb && kinds.indexOf(g) === 0 ? " open" : ""}><summary><span class="kc-kn">${esc(names[g.kind] || g.name || g.kind)}</span>
        <span class="kc-bar" aria-hidden="true"><i style="width:${(g.ok / Math.max(1, g.total) * 100).toFixed(0)}%"></i></span>
        <span class="ka-chip ${nb ? "gold" : "ok"}">${nb ? `⚠ ${nb} из ${g.total} с ошибками` : `✓ все ${g.total} исправны`}</span></summary>
        ${nb ? `<ul class="kc-list">${g.issues.map(it => { items.push(Object.assign({kind:g.kind}, it)); return issueHTML(items[items.length - 1], items.length - 1); }).join("")}</ul>${g.issues.length < nb ? `<p class="ms-note">…и ещё ${nb - g.issues.length}.</p>` : ""}` : `<p class="ms-note">Все модели и размеры собираются и сходятся.</p>`}</details>`; }).join("")}</div>`;
}
const controls = () => `<div class="kc-run"><button type="button" class="btn pri kc-all"${running ? " disabled" : ""}><span>${running ? "Проверяю…" : "▶ Проверить всё сейчас"}</span></button>${live ? `<button type="button" class="lnk kc-back">Показать отчёт робота</button>` : ""}<p class="kc-now" aria-live="polite"></p></div>`;

/* the lab in a hidden frame: the same kits, the same checks */
function lab(){
  if(fready) return fready;
  fready = new Promise((ok, no) => {
    frame = document.createElement("iframe"); frame.className = "kc-frame"; frame.setAttribute("aria-hidden", "true"); frame.tabIndex = -1;
    frame.src = "lab.html?embed=1&lang=ru&kacheck=1"; document.body.appendChild(frame);
    let n = 0; const t = setInterval(() => { n++; const w = frame.contentWindow;
      if(w && w.STM && w.STM.KINDS && w.KDPlan && w.KDFit){ clearInterval(t);
        const s = w.document.createElement("script"); s.src = "assets/js/kd-inspect.js?v=lc1"; s.onload = () => { ready(w); ok(w); }; s.onerror = () => no(new Error("script")); w.document.head.appendChild(s); }
      else if(n > 120){ clearInterval(t); no(new Error("lab")); } }, 250);
  });
  fready.catch(() => { fready = null; });
  return fready;
}
const lab2 = (D, v) => { const k = Object.keys(D).find(x => x.endsWith("_" + v) && x.length <= v.length + 4); return k ? D[k] : ""; };
function ready(w){ const D = Object.assign({}, (w.STUDIO_DICT || {}).ru || {}, (w.STUDIO && w.STUDIO.D && w.STUDIO.D.ru) || {}); Object.keys(w.STM.KINDS).forEach(k => { names[k] = D["k_" + k] || names[k] || k; const K = w.STM.KINDS[k];
  ["type", "style", "scene", "shape"].forEach(f => (Array.isArray(K[f]) ? K[f] : []).forEach(v => { if(typeof v === "string") vlab[k + ":" + v] = D["ty_" + k + "_" + v] || D["ty_" + v] || D["sy_" + v] || lab2(D, v) || vlab[k + ":" + v] || v; })); }); }
const tick = () => new Promise(r => setTimeout(r, 0));
async function runAll(){
  if(running) return; running = true; draw();
  const now = () => $(".kc-now", box);
  try{
    const w = await lab(), kinds = Object.keys(w.STM.KINDS), list = []; kinds.forEach(k => list.push(...w.KDInspect.variants(k)));
    const by = {}, res = {at:new Date().toISOString(), total:0, ok:0, kinds:[]};
    for(let i = 0; i < list.length; i++){
      const it = list[i], r = w.KDInspect.one(it), g = by[it.kind] || (by[it.kind] = {kind:it.kind, name:names[it.kind], total:0, ok:0, issues:[]});
      g.total++; res.total++; if(!r.bad.length){ g.ok++; res.ok++; } else g.issues.push(r);
      if(i % 3 === 0 || i === list.length - 1){
        const gg = $(".kc-g", box); if(gg) gg.innerHTML = dial(res.ok / Math.max(1, res.total) * 100, `<b>${i + 1} из ${list.length}</b> проверено · ошибок в ${res.total - res.ok}`, true);
        const nw = now(); if(nw) nw.textContent = `Проверяю: ${names[it.kind] || it.kind}${it.v ? " · " + vName(it) : ""}${it.size != null ? " · " + it.size + " мм" : ""}`;
        await tick();
      }
    }
    res.kinds = Object.values(by); live = res;
  }catch(e){ const nw = now(); if(nw) nw.textContent = "Не удалось открыть Лабораторию для проверки. Обновите страницу и попробуйте ещё раз."; running = false; return; }
  running = false; draw();
}
async function recheck(k, btn){
  const it = items[k]; if(!it) return; const out = btn.parentNode.querySelector(".kc-res"); btn.disabled = true; out.textContent = "проверяю…"; out.className = "kc-res";
  try{
    const w = await lab(), P = w.STM.defaults(it.kind); if(it.vf) P[it.vf] = it.v; if(it.sf) P[it.sf] = it.size;
    const r = w.KDInspect.one({kind:it.kind, vf:it.vf, v:it.v, sf:it.sf, size:it.size, P});
    if(!r.bad.length){ out.textContent = "✓ Исправлено — ошибок нет"; out.classList.add("ok"); }
    else { out.textContent = "✗ Ещё есть: " + r.bad.map(b => b.t + (b.n && b.n.length ? " (" + b.n.join(", ") + ")" : "")).join("; "); out.classList.add("no"); }
  }catch(e){ out.textContent = "Не удалось проверить — обновите страницу."; }
  btn.disabled = false;
}
async function load(){
  try{ const r = await fetch("assets/data/kit-check.json?t=" + Date.now(), {cache:"no-store"}); if(r.ok) rep = await r.json(); }catch(e){ rep = null; }
  if(rep) rep.kinds.forEach(g => { if(g.name) names[g.kind] = names[g.kind] || g.name; g.issues.forEach(it => { if(it.vl) vlab[g.kind + ":" + it.v] = it.vl; }); });
  draw();
}
function mount(){
  box = $("#kaCheckBody"); if(!box || box.dataset.on) return; box.dataset.on = "1";
  box.addEventListener("click", e => {
    if(e.target.closest(".kc-all")) runAll();
    else if(e.target.closest(".kc-back")){ live = null; draw(); }
    else { const b = e.target.closest(".kc-re"); if(b) recheck(+b.dataset.k, b); }
  });
  box.innerHTML = `<p class="ms-note">Загружаю отчёт…</p>`; load();
}
document.addEventListener("mt:tab", e => { if(e.detail === "check") mount(); });
document.addEventListener("DOMContentLoaded", () => { if(document.documentElement.classList.contains("mt-check")) mount(); });
})();
