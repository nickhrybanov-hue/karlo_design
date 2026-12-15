/* Karlo_design — «Заказы мастерской» in the master's cabinet (master.html, Russian: the owner's tool).
   Every work the students chose (Karlo Core: KDC.student.orders()), newest first, and what the master settles before the sketch goes out:
   - the plywood thickness he measured — once for all works and, where a sheet differs, for one work; the kit is REBUILT with it
     (o.ply: slots, tabs and hinges follow the real sheet), so the fit is right;
   - how much plywood the cutting needs: sheets 300×300 per work and in total (per thickness);
   - the cutting sheets (layout) with the part numbers: own part names, a note to the sheet, SVG / DXF downloads;
   - the assembly guide: slides (picture + text) moved up and down, titles and texts re-worded; «back to the original» any time.
   Saved on the core: KDC.student.order(key, fields) — key "_all" or "uid/id" (core/app.mjs cleanOrder). Kits are built by the same scripts as the
   studio, loaded on the first visit of the tab. Boxes (box.html) keep their own layout: thickness and sheets here, the sheet opens in the box builder. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const DEF_PLY = 3, SHEET = "300×300 мм";
const STATUS = {parent:"ждёт родителя", task:"задание", done:"готово"};
const STATE = {new:"новый", ready:"готов к резке", sent:"отправлен"};
/* the studio's building scripts, in the order lab.html loads them (bump with lab.html) */
const LIBS = ["vendor/polygon-clipping.umd.min.js", "studio-models.js?v=ax4b", "studio-kits.js?v=w9c", "studio-kits2.js?v=k2zb", "studio-house.js?v=hs2",
  "design-geo.js?v=dg4", "kd-shapes.js?v=sh2", "design-gen.js?v=dg12b", "kd-gears.js?v=gr4b", "kd-more.js?v=mo2b", "kd-form.js?v=fo3b", "kd-tank.js?v=tk1",
  "kd-plan.js?v=pl4", "kd-sheet.js?v=sh1"];
let data = null, filt = "new", libs = null, busy = false, cur = null;

/* ---------- helpers ---------- */
const msOf = v => { if(!v) return 0; const n = typeof v === "number" ? v : Date.parse(v); return isFinite(n) ? n : 0; };
const day = v => msOf(v) ? new Date(msOf(v)).toLocaleDateString("ru-RU", {day:"numeric", month:"short"}) : "—";
const wname = w => w && typeof w.name === "object" && w.name ? (w.name.ru || w.name.en || Object.values(w.name)[0] || "Работа") : ((w && w.name) || "Работа");
const keyOf = w => w.uid + "/" + w.id;
const fmt = v => String(+(+v).toFixed(2));
const plyOf = w => { const o = w.order || {}; return o.ply != null ? +o.ply : (data.all.ply != null ? +data.all.ply : DEF_PLY); };
const own = w => w.order && w.order.ply != null;
const sheetsWord = n => n % 10 === 1 && n % 100 !== 11 ? "лист" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "листа" : "листов";
function toast(t, bad){
  const o = $("#moToast"); if(!o) return; const d = $("#moDlg"), host = d && d.open ? d : $("#orders .wrap"); if(host && o.parentNode !== host) host.appendChild(o);   /* above the open dialog too */
  o.textContent = t; o.hidden = false; o.classList.toggle("bad", !!bad);
  clearTimeout(toast.t); toast.t = setTimeout(() => { o.hidden = true; }, 3200);
}
const pics = new Map();
function pic(h){
  if(!h) return Promise.resolve("");
  if(!pics.has(h)) pics.set(h, (window.KDC && KDC.picture ? KDC.picture(h) : Promise.resolve("")).catch(() => ""));
  return pics.get(h);
}
function loadPics(root){ $$("img[data-h]", root).forEach(im => { const h = im.dataset.h; im.removeAttribute("data-h"); pic(h).then(u => { if(u) im.src = u; else im.remove(); }); }); }
const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = "assets/js/" + src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); });
function need(){
  if(!libs) libs = (async () => {
    for(const l of LIBS) await script(l);
    /* pictures of the guide: optional, a phone without WebGL still gets the texts. The studio 3D (meshes of the parts) wants its stage:
       a hidden one here, it never draws on screen */
    if(!document.getElementById("stStage")){ const st = document.createElement("div"); st.id = "stStage"; st.hidden = true; st.setAttribute("aria-hidden", "true"); document.body.appendChild(st); }
    import("./studio3d.js?v=dg7b").then(() => import("./design-render.js?v=dg4")).catch(() => null);
  })().catch(e => { libs = null; throw e; });
  return libs;
}

/* ---------- a work → its model at the chosen thickness ---------- */
const built = new Map();
function modelOf(w){
  const d = w.design || {};
  if(d.go !== "kit" || !window.STM || !d.kind) return null;
  const ply = plyOf(w), k = keyOf(w) + "@" + ply + "|" + JSON.stringify(d.params || {});
  if(built.has(k)) return built.get(k);
  let m = null;
  try{
    const p = Object.assign({}, STM.defaults(d.kind), d.params || {}), lg = (STM.legacy || {})[d.kind] || {};
    for(const f in lg) if(p[f] in lg[f]) p[f] = lg[f][p[f]];
    p.ply = ply; m = STM.build(d.kind, p);
  }catch(e){ m = null; }
  built.set(k, m);
  return m;
}
const sheetsOf = w => { const m = modelOf(w); return m && window.KDSheet ? KDSheet.count(m) : Math.max(1, +w.sheets || 1); };

/* ---------- the list ---------- */
function list(){ return (data ? data.works : []).filter(w => filt === "all" || (w.status !== "done" && (w.order || {}).state !== "sent")); }
function draw(){
  const box = $("#moBody"); if(!box || !data) return;
  const L = list(), by = {};
  let total = 0;
  L.forEach(w => { const n = sheetsOf(w), t = fmt(plyOf(w)); total += n; by[t] = (by[t] || 0) + n; });
  const g = data.all.ply != null ? +data.all.ply : DEF_PLY;
  box.innerHTML = `
    <div class="mo-top">
      <form class="mo-set" id="moAll" novalidate>
        <h3>Общие настройки — на все работы</h3>
        <label class="mo-ply"><span>Толщина фанеры, мм</span><input type="number" name="ply" min="1" max="8" step="0.01" inputmode="decimal" value="${fmt(g)}"></label>
        <button type="submit" class="btn pri"><span>Сохранить для всех</span></button>
        <p class="mo-hint">Измерьте лист штангенциркулем в 3–4 местах и впишите среднее. Прорези, шипы и петли всех работ пересчитаются под эту толщину. Лист — ${SHEET}.</p>
      </form>
      <div class="mo-need" aria-live="polite">
        <span class="mo-big">${total}</span><span>${sheetsWord(total)} фанеры ${SHEET} нужно для резки</span>
        <small>${L.length} ${L.length === 1 ? "работа" : L.length >= 2 && L.length <= 4 ? "работы" : "работ"}${Object.keys(by).length ? " · " + Object.entries(by).map(([t, n]) => `${t} мм — ${n} ${sheetsWord(n)}`).join(" · ") : ""}</small>
      </div>
    </div>
    <div class="mo-bar" role="group" aria-label="Какие работы показать">
      <button type="button" class="mo-f${filt === "new" ? " on" : ""}" data-f="new" aria-pressed="${filt === "new"}">Новые и в работе</button>
      <button type="button" class="mo-f${filt === "all" ? " on" : ""}" data-f="all" aria-pressed="${filt === "all"}">Все работы · ${data.works.length}</button>
      <button type="button" class="ms-ib mo-reload" title="Обновить" aria-label="Обновить"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>
    </div>
    <ol class="mo-list">${L.map(card).join("") || `<li class="mo-none">${data.works.length ? "Новых работ нет. Нажмите «Все работы»." : "Пока ни один ученик не выбрал работу. Когда ребёнок нажмёт «Добавить в мои работы» в «Моей мастерской», она появится здесь."}</li>`}</ol>`;
  loadPics(box);
}
function card(w){
  const k = keyOf(w), m = modelOf(w), n = sheetsOf(w), st = (w.order || {}).state || "new", kit = !!m, boxy = (w.design || {}).go === "box";
  return `<li class="mo-w" data-k="${esc(k)}">
    <div class="mo-wi">${w.photo || w.thumb ? `<img data-h="${esc(w.photo || w.thumb)}" alt="" loading="lazy">` : `<span aria-hidden="true">✦</span>`}</div>
    <div class="mo-wt">
      <b>${esc(wname(w))}</b>
      <small>${esc(w.who || "ученик")} · ${esc(day(w.created))} · <span class="ms-tag ${esc({parent:"wait"}[w.status] || w.status || "")}">${esc(STATUS[w.status] || w.status || "—")}</span></small>
      <div class="mo-row">
        <label class="mo-ply mo-one"><span>Фанера, мм</span><input type="number" min="1" max="8" step="0.01" inputmode="decimal" data-ply value="${own(w) ? fmt(w.order.ply) : ""}" placeholder="${fmt(plyOf(w))} — как у всех"></label>
        <label class="mo-st"><span>Заказ</span><select data-state>${Object.entries(STATE).map(([v, t]) => `<option value="${v}"${v === st ? " selected" : ""}>${t}</option>`).join("")}</select></label>
        <span class="mo-n"><b>${n}</b> ${sheetsWord(n)}${m ? ` · деталей ${m.parts.length}` : ""}</span>
      </div>
      <div class="mo-row">
        ${kit ? `<button type="button" class="btn mo-open" data-open="lay"><span>📐 Макет</span></button><button type="button" class="btn mo-open" data-open="plan"><span>🧩 Инструкция</span></button>`
          : boxy ? `<a class="btn" href="box.html#s=${esc(boxLink(w))}" target="_blank" rel="noopener"><span>📐 Макет коробки</span></a><small class="mo-hint">коробка: раскрой и 3D — в конструкторе коробок</small>`
          : `<small class="mo-hint">${window.STM ? "эту работу не получилось построить заново" : "загружаю конструктор…"}</small>`}
        ${own(w) ? `<small class="mo-own">своя толщина</small>` : ""}${(w.order || {}).steps || (w.order || {}).note || Object.keys((w.order || {}).names || {}).length ? `<small class="mo-own">есть правки</small>` : ""}
      </div>
    </div></li>`;
}
function boxLink(w){
  const d = w.design || {}, s = Object.assign({}, d.s || d.state || {}, {t:plyOf(w)});
  const j = JSON.stringify({s, hide:d.hide || [], name:wname(w)});
  return btoa(unescape(encodeURIComponent(j))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/* ---------- loading ---------- */
async function load(){
  const box = $("#moBody"); if(!box) return;
  if(!data) box.innerHTML = `<p class="ms-note">Загрузка заказов…</p>`;
  try{
    const [d] = await Promise.all([KDC.student.orders(), need().catch(() => null)]);
    data = d; built.clear(); draw();
  }catch(e){
    box.innerHTML = `<p class="ms-note">Не получилось загрузить заказы${e && e.code === "kd/forbidden" ? " — нет доступа" : ""}. ${/not-found/.test(String(e && (e.code || e.message))) ? "Сервер ещё старой версии: заказы появятся после обновления Karlo Core (запуск «Karlo Core deploy»)." : ""}</p><button type="button" class="btn mo-reload"><span>Ещё раз</span></button>`;
  }
}
async function save(k, f, okText){
  if(busy) return null; busy = true;
  try{
    const o = await KDC.student.order(k, f);
    if(k === "_all") data.all = o; else { const w = data.works.find(x => keyOf(x) === k); if(w) w.order = o; }
    built.clear(); toast(okText || "Сохранено"); return o;
  }catch(e){ toast("Не сохранилось. Проверьте число и связь и попробуйте ещё раз.", true); return null; }
  finally{ busy = false; }
}

/* ---------- one work: the cutting sheets and the guide ---------- */
function openWork(k, tab){
  const w = data.works.find(x => keyOf(x) === k); if(!w) return;
  const m = modelOf(w); if(!m) return;
  const pl = KDPlan.plan(m, "ru"), o = w.order || {};
  /* the slides: the master's order (unknown or missing slides go to the end), the master's words over the generated ones */
  const n = pl.steps.length, seen = new Set(), order = [];
  (Array.isArray(o.steps) ? o.steps : []).forEach(s => { if(s && s.i >= 0 && s.i < n && !seen.has(s.i)){ seen.add(s.i); order.push({i:s.i, tx:s.tx, title:s.title}); } });
  for(let i = 0; i < n; i++) if(!seen.has(i)) order.push({i});
  cur = {k, w, m, pl, order, names:Object.assign({}, o.names || {}), note:o.note || "", tab:tab || "lay", gen:0, shots:new Map(), dirty:false};
  let dlg = $("#moDlg");
  if(!dlg){
    dlg = document.createElement("dialog"); dlg.id = "moDlg"; dlg.className = "mo-dlg"; document.body.appendChild(dlg);
    dlg.addEventListener("cancel", e => { if(cur && cur.dirty && !confirm("Закрыть без сохранения?")) e.preventDefault(); });
    dlg.addEventListener("close", () => { if(cur) cur.gen++; cur = null; });
  }
  drawDlg();
  if(!dlg.open) dlg.showModal();
}
function drawDlg(){
  const dlg = $("#moDlg"); if(!dlg || !cur) return;
  const {w, m, pl} = cur, ply = plyOf(w);
  dlg.innerHTML = `<div class="mo-dh">
      <div><h2>${esc(wname(w))}</h2><p>${esc(w.who || "")} · фанера <b>${fmt(ply)} мм</b>${own(w) ? " (своя)" : ""} · ${sheetsOf(w)} ${sheetsWord(sheetsOf(w))} ${SHEET} · деталей ${m.parts.length}</p></div>
      <button type="button" class="mo-x" aria-label="Закрыть">×</button></div>
    <div class="mo-tabs" role="tablist">
      <button type="button" role="tab" class="mo-tab${cur.tab === "lay" ? " on" : ""}" data-tab="lay" aria-selected="${cur.tab === "lay"}">📐 Макет</button>
      <button type="button" role="tab" class="mo-tab${cur.tab === "plan" ? " on" : ""}" data-tab="plan" aria-selected="${cur.tab === "plan"}">🧩 Инструкция</button>
    </div>
    <div class="mo-pane">${cur.tab === "lay" ? layPane() : planPane()}</div>
    <div class="mo-save"><span class="mo-dirty">${cur.dirty ? "Есть несохранённые изменения" : "Всё сохранено"}</span>
      <button type="button" class="btn pri mo-keep"${cur.dirty ? "" : " disabled"}><span>Сохранить</span></button></div>`;
  if(cur.tab === "plan") shots();
}
function layPane(){
  const {m, pl, names} = cur;
  const sv = KDSheet.svg(m, {preview:true, no:pl.no, names});
  const rows = m.parts.map((p, i) => ({i, no:pl.no[i], p})).sort((a, b) => a.no - b.no);
  return `<p class="mo-hint">Синие номера — их не режут. Прорези и шипы уже подогнаны под фанеру ${fmt(plyOf(cur.w))} мм.</p>
    <div class="kp-sheets">${(Array.isArray(sv) ? sv : [sv]).map((s, i) => `<figure class="kp-sheet"><figcaption>Лист ${i + 1}</figcaption>${s}</figure>`).join("")}</div>
    <label class="mo-note"><span>Текст к макету (для резки и для письма)</span><textarea data-note rows="3" maxlength="2000" placeholder="например: шлифовать кромки колёс, гравировку сделать светлее">${esc(cur.note)}</textarea></label>
    <div class="mo-dl"><button type="button" class="btn" data-dl="svg"><span>Скачать SVG</span></button><button type="button" class="btn" data-dl="dxf"><span>Скачать DXF</span></button></div>
    <details class="mo-names"><summary>Названия деталей на макете (${rows.length})</summary>
      <ol>${rows.map(r => `<li><i>${r.no}</i><input data-name="${r.i}" maxlength="60" value="${esc(cur.names[r.i] || "")}" placeholder="${esc(r.p.name)}" aria-label="Название детали №${r.no}"></li>`).join("")}</ol></details>`;
}
function planPane(){
  const {pl, order} = cur;
  return `<p class="mo-hint">Слайды двигаются вместе с рисунком и текстом: ↑ ↓. Картинка показывает модель, собранную до этого шага. Нажмите на текст, чтобы изменить.</p>
    <p><button type="button" class="lnk mo-reset">Вернуть исходный порядок и тексты</button></p>
    <ol class="kp-steps mo-steps">${order.map((s, k) => {
      const st = pl.steps[s.i], nos = [...new Set(st.parts.map(i => pl.no[i]))].sort((a, b) => a - b), changed = s.tx != null || s.title != null || s.i !== k;
      return `<li class="kp-step${st.kind === "done" ? " kp-done" : ""}${changed ? " mo-ch" : ""}" data-k="${k}">
        <div class="kp-pic"><span class="kp-wait">Рисую шаг…</span></div>
        <div class="kp-tx">
          <input class="mo-t" data-title="${k}" maxlength="120" value="${esc(s.title != null ? s.title : "")}" placeholder="${esc(pl.tx.step.replace("{n}", k + 1) + (st.unit ? " · " + pl.tx.unit : ""))}" aria-label="Заголовок шага ${k + 1}">
          <textarea data-tx="${k}" rows="4" maxlength="800" aria-label="Текст шага ${k + 1}">${esc(s.tx != null ? s.tx : st.text)}</textarea>
          ${nos.length ? `<div class="kp-nos" aria-label="Детали">${nos.map(n => `<i>${n}</i>`).join("")}</div>` : ""}
          <div class="mo-mv"><button type="button" class="ms-ib" data-mv="-1" data-at="${k}"${k ? "" : " disabled"} aria-label="Шаг выше">↑</button>
            <button type="button" class="ms-ib" data-mv="1" data-at="${k}"${k < order.length - 1 ? "" : " disabled"} aria-label="Шаг ниже">↓</button>
            ${s.tx != null || s.title != null ? `<button type="button" class="lnk" data-back="${k}">вернуть текст</button>` : ""}</div>
        </div></li>`; }).join("")}</ol>`;
}
/* pictures: the model built up to each slide in the master's order, the slide's own parts glowing */
async function shots(){
  const c = cur; if(!c || !window.KDR || !KDR.shot){ setTimeout(() => { if(c === cur && window.KDR && c.tab === "plan") shots(); }, 1200); return; }
  const my = ++c.gen, all = c.m.parts.map((p, i) => i), done = [], P = c.w.design.params || {};
  for(let k = 0; k < c.order.length; k++){
    if(my !== c.gen || c !== cur) return;
    const st = c.pl.steps[c.order[k].i], show = st.kind === "done" ? all : done.slice(), hl = st.kind === "done" ? [] : st.parts;
    const key = show.slice().sort((a, b) => a - b).join(",") + "|" + hl.join(",");
    let r = c.shots.get(key);
    if(!r){ try{ r = await KDR.shot(c.m, {show, hl, w:640, h:440, wood:P.wood, wheel:P.wheel}); }catch(e){ r = null; } c.shots.set(key, r); }
    st.parts.forEach(i => done.push(i));
    if(my !== c.gen || c !== cur) return;
    const el = $(`#moDlg .kp-step[data-k="${k}"] .kp-pic`); if(!el) continue;
    el.innerHTML = r ? `<img src="${r.url}" alt="" width="${r.w}" height="${r.h}">` + r.pts.map(p => `<span class="kp-n" style="left:${(p.x / r.w * 100).toFixed(1)}%;top:${(p.y / r.h * 100).toFixed(1)}%">${c.pl.no[p.i]}</span>`).join("") : "";
  }
}
function dirty(){ if(!cur) return; cur.dirty = true; const d = $("#moDlg .mo-dirty"), b = $("#moDlg .mo-keep"); if(d) d.textContent = "Есть несохранённые изменения"; if(b) b.disabled = false; }
async function keep(){
  if(!cur) return;
  const c = cur, same = c.order.every((s, k) => s.i === k && s.tx == null && s.title == null);
  const f = {note:c.note, names:c.names, steps:same ? null : c.order.map(s => { const o = {i:s.i}; if(s.tx != null) o.tx = s.tx; if(s.title != null) o.title = s.title; return o; })};
  const o = await save(c.k, f, "Макет и инструкция сохранены");
  if(o && c === cur){ c.dirty = false; c.w.order = o; drawDlg(); draw(); }
}
function download(kind){
  const c = cur; if(!c) return;
  const txt = kind === "dxf" ? KDSheet.dxf(c.m) : KDSheet.svg(c.m, {no:c.pl.no, names:c.names, kind:(c.w.design || {}).kind, ply:fmt(plyOf(c.w)), note:c.note});
  const a = document.createElement("a"), nm = (wname(c.w) + "-" + (c.w.who || "") + "-" + fmt(plyOf(c.w)) + "mm").replace(/[^\p{L}\p{N}.-]+/gu, "_");
  a.href = URL.createObjectURL(new Blob([txt], {type:kind === "dxf" ? "application/dxf" : "image/svg+xml"})); a.download = nm + "." + kind;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const t = e.target;
  if(t.closest(".mo-reload")){ load(); return; }
  const f = t.closest(".mo-f"); if(f){ filt = f.dataset.f; draw(); return; }
  const op = t.closest("[data-open]"); if(op){ openWork(op.closest(".mo-w").dataset.k, op.dataset.open); return; }
  if(!cur) return;
  if(t.closest(".mo-x")){ if(!cur.dirty || confirm("Закрыть без сохранения?")) $("#moDlg").close(); return; }
  const tb = t.closest(".mo-tab"); if(tb){ cur.gen++; cur.tab = tb.dataset.tab; drawDlg(); return; }
  if(t.closest(".mo-keep")){ keep(); return; }
  const dl = t.closest("[data-dl]"); if(dl){ download(dl.dataset.dl); return; }
  const mv = t.closest("[data-mv]");
  if(mv){ const k = +mv.dataset.at, j = k + +mv.dataset.mv; if(j < 0 || j >= cur.order.length) return;
    [cur.order[k], cur.order[j]] = [cur.order[j], cur.order[k]]; dirty(); cur.gen++; drawDlg(); dirty();
    const el = $(`#moDlg .kp-step[data-k="${j}"]`); if(el) el.scrollIntoView({block:"nearest", behavior:window.KD && KD.reduce ? "auto" : "smooth"}); return; }
  const bk = t.closest("[data-back]"); if(bk){ const s = cur.order[+bk.dataset.back]; delete s.tx; delete s.title; dirty(); cur.gen++; drawDlg(); dirty(); return; }
  if(t.closest(".mo-reset")){ cur.order = cur.pl.steps.map((s, i) => ({i})); dirty(); cur.gen++; drawDlg(); dirty(); }
});
document.addEventListener("input", e => {
  const t = e.target; if(!cur || !t.closest("#moDlg")) return;
  if(t.matches("[data-note]")){ cur.note = t.value; dirty(); }
  else if(t.matches("[data-name]")){ const i = t.dataset.name; if(t.value.trim()) cur.names[i] = t.value.trim(); else delete cur.names[i]; dirty(); }
  else if(t.matches("[data-tx]")){ const s = cur.order[+t.dataset.tx], st = cur.pl.steps[s.i]; if(t.value.trim() && t.value.trim() !== st.text) s.tx = t.value.trim(); else delete s.tx; dirty(); }
  else if(t.matches("[data-title]")){ const s = cur.order[+t.dataset.title]; if(t.value.trim()) s.title = t.value.trim(); else delete s.title; dirty(); }
});
/* the layout redraws its names when a name field is left (not on every key) */
document.addEventListener("change", e => {
  const t = e.target;
  if(cur && t.matches("#moDlg [data-name]")){ const sv = KDSheet.svg(cur.m, {preview:true, no:cur.pl.no, names:cur.names}); $$("#moDlg .kp-sheet").forEach((fg, i) => { const s = (Array.isArray(sv) ? sv : [sv])[i]; if(s) fg.innerHTML = `<figcaption>Лист ${i + 1}</figcaption>${s}`; }); return; }
  const li = t.closest(".mo-w"); if(!li || !data) return;
  if(t.matches("[data-ply]")){
    const v = t.value.trim();
    if(v && !(+v >= 1 && +v <= 8)){ toast("Толщина — от 1 до 8 мм.", true); return; }
    save(li.dataset.k, {ply:v ? +(+v).toFixed(2) : null}, v ? `Своя толщина: ${fmt(v)} мм` : "Толщина как у всех").then(o => { if(o) draw(); });
  }
  if(t.matches("[data-state]")) save(li.dataset.k, {state:t.value}, "Заказ: " + STATE[t.value]).then(o => { if(o) draw(); });
});
document.addEventListener("submit", e => {
  if(e.target.id !== "moAll") return;
  e.preventDefault();
  const v = +e.target.elements.ply.value;
  if(!(v >= 1 && v <= 8)){ toast("Толщина — от 1 до 8 мм.", true); return; }
  save("_all", {ply:+v.toFixed(2)}, `Для всех работ: ${fmt(v)} мм`).then(o => { if(o) draw(); });
});

/* shown on the «Заказы мастерской» tab (kd-master-tabs.js) to the master only */
function show(){
  const sec = $("#orders"); if(!sec) return;
  const ok = !!(window.KDC && KDC.user && KDC.admin && KDC.student && KDC.student.orders);
  sec.hidden = !ok;
  if(ok && document.documentElement.classList.contains("mt-orders") && !data) load();
}
document.addEventListener("kdc:change", show);
document.addEventListener("mt:tab", show);
document.addEventListener("DOMContentLoaded", () => { show(); if(window.KDC && KDC.ready) KDC.ready.then(show); });
window.KDOrders = {load, need, modelOf, plyOf};
})();
