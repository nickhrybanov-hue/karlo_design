/* Karlo_design — «Заказы мастерской» in the master's cabinet (master.html, Russian: the owner's tool).
   Every work the students chose (Karlo Core: KDC.student.orders()), newest first, and what the master settles before the sketch goes out:
   - the plywood thickness he measured — once for all works and, where a sheet differs, for one work; the kit is REBUILT with it
     (o.ply: slots, tabs and hinges follow the real sheet), so the fit is right;
   - how much plywood the cutting needs: sheets of the chosen size (o.sheet = [w, h], 300×300 if not set) per work and in total (per thickness and size);
   - the cutting sheets (layout) with the part numbers: own part names, a note to the sheet, SVG / DXF downloads;
   - the assembly guide: slides (picture + text) moved up and down, titles and texts re-worded; «back to the original» any time.
   Saved on the core: KDC.student.order(key, fields) — key "_all" or "uid/id" (core/app.mjs cleanOrder). Kits are built by the same scripts as the
   studio, loaded on the first visit of the tab. Boxes (box.html) keep their own layout: thickness and sheets here, the sheet opens in the box builder.
   Confirmation of orders (owner, Dec 22 2026: «ввёл толщину, сгрузил, поставил галочку, они добавились в работы… чтобы я не путался»): three trays —
   new → in work → done. Tick the orders, «Загрузить макеты» = one ZIP: Фанера N мм / ученик / изделие — лист i.dxf + Список.txt (kd-cut.js), then move the
   ticked ones on; the thickness they were cut with is frozen on the order (f.ply), a later change for all touches only the new ones. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const DEF_PLY = 3, DEF_SHEET = [300, 300], zt = v => window.KDSheet ? KDSheet.txt(v) : (v || DEF_SHEET).join("×");
const STATUS = {parent:"ждёт родителя", task:"задание", done:"готово"};
const STATE = {new:"новый", ready:"в работе", sent:"выполнен"};   /* the core knows these three words */
/* the studio's building scripts, in the order lab.html loads them (bump with lab.html) */
const LIBS = ["vendor/polygon-clipping.umd.min.js", "studio-models.js?v=ow1", "studio-kits.js?v=st3", "studio-kits2.js?v=lg1", "studio-house.js?v=gd3",
  "design-geo.js?v=dg4", "kd-shapes.js?v=sh2", "design-gen.js?v=gd2", "kd-gears.js?v=gr2", "kd-more.js?v=mo2c", "kd-form.js?v=fo3b", "kd-ship-fig.js?v=sf2", "kd-ship.js?v=st3", "kd-art.js?v=ar2", "kd-room-fig.js?v=rf2", "kd-room.js?v=ro4", "kd-park-art.js?v=pk1", "kd-park.js?v=hg2", "kd-blaster.js?v=st3", "kd-blaster-rich.js?v=bgr5", "kd-blaster-rich2.js?v=st3", "kd-track.js?v=hg1", "kd-tank.js?v=hg1", "kd-stadium-art.js?v=sd1", "kd-stadium.js?v=sd5", "kd-loco.js?v=lc2", "kd-loco-text.js?v=lc1", "kd-cryptex.js?v=cr5", "kd-cryptex-text.js?v=cx2", "kd-vinci.js?v=hg2", "kd-vinci-text.js?v=hg2", "kd-beat-art.js?v=bt1", "kd-beat.js?v=hg1", "kd-beat-text.js?v=hg1", "kd-flyer.js?v=hg1", "kd-flyer-text.js?v=hg1",
  "kd-asm.js?v=st3", "kd-plan-wheels.js?v=st3", "kd-plan-kits.js?v=lg1", "kd-plan.js?v=lg1", "kd-num.js?v=jn1", "kd-glyphs.js?v=gl1", "kd-sheet.js?v=gr3", "kd-fit.js?v=cr3", "kd-tight.js?v=ls4", "kd-click.js?v=ez1", "kd-soft.js?v=hg1", "kd-nub.js?v=nb1", "box-model.js?v=rd1"];
let data = null, filt = "new", libs = null, busy = false, cur = null, off = new Set(), last = null, work = "";   /* off = unticked orders, last = {keys, n} just downloaded */

/* ---------- helpers ---------- */
const msOf = v => { if(!v) return 0; const n = typeof v === "number" ? v : Date.parse(v); return isFinite(n) ? n : 0; };
const day = v => msOf(v) ? new Date(msOf(v)).toLocaleDateString("ru-RU", {day:"numeric", month:"short"}) : "—";
const wname = w => w && typeof w.name === "object" && w.name ? (w.name.ru || w.name.en || Object.values(w.name)[0] || "Работа") : ((w && w.name) || "Работа");
const keyOf = w => w.uid + "/" + w.id;
const fmt = v => String(+(+v).toFixed(2));
const plyOf = w => { const o = w.order || {}; return o.ply != null ? +o.ply : (data.all.ply != null ? +data.all.ply : DEF_PLY); };
const own = w => w.order && w.order.ply != null;
/* what the laser beam takes (owner, Dec 25: «где толщина, добавь возможность менять погрешность»): one for the laser, for all orders in every tray; goes into every file (KDSheet.kerf).
   Owner, Dec 28: also one of its own on the card of an order («добавь сюда тоже возможность регулировать погрешность реза, допуск»): order.kerf */
const DEF_KERF = .15, ownK = w => !!(w && w.order && w.order.kerf != null && KDCut.okKerf(+w.order.kerf)), kerfOf = w => { if(ownK(w)) return +w.order.kerf; const k = data && data.all && data.all.kerf; return k != null && KDCut.okKerf(+k) ? +k : DEF_KERF; }, setKerf = w => { if(window.KDSheet){ KDSheet.kerf(kerfOf(w)); if(window.KDPick) KDPick.use(pegOf(w)); } return kerfOf(w); }, kTxt = w => fmt(kerfOf(w)).replace(".", ",");
/* the hole for a toothpick (owner, Dec 28: «если есть изделия, которые заказали, и там есть отверстия под зубочистки, нужно, чтобы в настройке макета обязательно был диаметр этих отверстий»):
   order.peg = {f:"star"|"round", d, z}, one for all orders ("_all") or one of its own on the card and in «Макет»; only works that have such holes show it */
const okPeg = p => !!(p && (p.f === "star" || p.f === "round") && KDPick.ok(+p.d)), ownP = w => !!(w && w.order && okPeg(w.order.peg)), pegOf = w => ownP(w) ? w.order.peg : data && data.all && okPeg(data.all.peg) ? data.all.peg : KDPick.val();
const PN = new WeakMap(), pegsOf = w => { const m = modelOf(w); if(!m || !window.KDSheet) return 0; if(!PN.has(m)) PN.set(m, m.parts.reduce((s, p) => s + (p.holes || []).filter(KDSheet.pegAt).length, 0)); return PN.get(m); };
const pegTxt = w => { const p = pegOf(w); return (p.f === "star" ? "звёздочка " : "круглое ") + fmt(p.d).replace(".", ","); }, samePeg = (a, b) => !!a && !!b && a.f === b.f && +a.d === +b.d && +(a.z || 2.2) === +(b.z || 2.2);
const badPeg = i => { toast("Отверстие под зубочистку — от 1 до 2,2 мм. Обычно 1,4.", true); if(i) i.focus(); };
/* the fields of a card → the hole of its own, or null = as for all */
const pegIn = (li, w) => { const s = $("[data-pegf]", li), i = $("[data-pegd]", li); if(!s || !i) return undefined; const raw = i.value.trim(), all = pegOf(null), d = raw ? KDCut.num(raw) : NaN; if(raw && !KDPick.ok(d)) return "bad"; if(!raw && s.value === all.f) return null; return {f:s.value, d:raw ? +d.toFixed(2) : KDPick.DEFS[s.value], z:+(pegOf(w).z || 2.2)}; };
const savePeg = async (k, v) => { const o = await save(k, {peg:v}, `Отверстие под зубочистку: ${v.f === "star" ? "звёздочка" : "круглое"} ${fmt(v.d).replace(".", ",")} мм`); if(!o) return false; if(!samePeg(o.peg, v)){ toast("Отверстие не сохранилось: сервер ещё старый. Попробуйте через несколько минут.", true); return false; } return true; };
const KSTEP = .03, stepper = i => `<span class="mo-kf"><button type="button" data-kstep="-1"${/ disabled/.test(i) ? " disabled" : ""} aria-label="Свободнее: меньше на 0,03" title="Свободнее">−</button>${i}<button type="button" data-kstep="1"${/ disabled/.test(i) ? " disabled" : ""} aria-label="Туже: больше на 0,03" title="Туже">+</button></span>`;
/* the sheet of plywood (owner, Dec 23: «там, где я ввожу толщину, хочу менять и размер листа… чтобы автоматически раскрой менялся»): one for all new orders, or one of its own on the card */
const sheetOf = w => (w.order || {}).sheet || (stOf(w) === "new" && data.all.sheet) || DEF_SHEET, ownS = w => !!(w.order && w.order.sheet), shTxt = w => zt(sheetOf(w)) + " мм";
const tooBig = (w, z) => { const m = modelOf(w); return !!m && KDSheet.big(m, z || sheetOf(w)); };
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
    import("./studio3d.js?v=cr3").then(() => import("./design-render.js?v=tp1")).catch(() => null);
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
    const p = STM.fill(d.kind, d.params), lg = (STM.legacy || {})[d.kind] || {};
    for(const f in lg) if(p[f] in lg[f]) p[f] = lg[f][p[f]];
    p.ply = ply; m = STM.build(d.kind, p); if(m && window.KDTight) m = KDTight.tighten(m);   /* glue-free: every fixed slot is a press fit */
    /* the engraved numbers are those of the child's own guide (3 mm), also when a thicker sheet changes the order a little */
    if(m && ply !== 3){ KDNum.like(m, STM.build(d.kind, Object.assign({}, p, {ply:3}))); }
    if(m && window.KDClick) m = KDClick.use(d.kind, m);   /* the click of the tabs, if the master switched it on */
    if(m && window.KDSoft) m = KDSoft.use(m);   /* round corners at every tab, shaft and slot */
    if(m && window.KDNub) m = KDNub.use(m);   /* nubs in the slots: they hold in plywood ± .1 mm */
  }catch(e){ m = null; }
  built.set(k, m);
  return m;
}
const sheetsOf = w => { const m = modelOf(w); return m && window.KDSheet ? KDSheet.used(m, sheetOf(w)) : Math.max(1, +w.sheets || 1); };

/* ---------- «Перестроить макет»: does this plywood suit the piece? (owner, Dec 22) ---------- */
const lims = new Map();
async function limitsOf(w, tick){
  const d = w.design || {}, k = JSON.stringify([d.kind, d.params || d.s || d.state]); if(lims.has(k)) return lims.get(k);
  let r = {min:2, max:6, low:"end", high:"end"};
  if(window.KDTight) try{
    if(d.go === "kit"){ const p = STM.fill(d.kind, d.params), lg = (STM.legacy || {})[d.kind] || {}; for(const f in lg) if(p[f] in lg[f]) p[f] = lg[f][p[f]];
      r = await KDTight.limits(t => KDTight.tighten(STM.build(d.kind, Object.assign({}, p, {ply:t}))), {tick}); }
    else if(d.go === "box" && window.KDBox) r = await KDTight.boxLimits(d, {tick});
  }catch(e){}
  lims.set(k, r); return r;
}
const near3 = v => v >= 2.8 && v <= 3.3;   /* every kit is checked there by the nightly robot */
async function unfit(w, v, tick){ if(near3(v)) return null; const l = await limitsOf(w, tick); return v < l.min || v > l.max ? Object.assign({name:wname(w), who:w.who || ""}, l) : null; }
let making = "", made = new Map();      /* the card being rebuilt, the results shown on the cards */
const press = (v, w) => `прорезь в файле ${fmt(v - .05 - kerfOf(w)).replace(".", ",")} мм, лазер снимет ещё ${kTxt(w)}, шип войдёт туго`;
function result(w){
  const m = modelOf(w), v = plyOf(w), l = lims.get(JSON.stringify([w.design.kind, w.design.params || w.design.s || w.design.state]));
  return `Макет построен под ${fmt(v).replace(".", ",")} мм. ` + (m && m.fit && m.fit.n ? (m.fit.loose.length ? `Тугих соединений ${m.fit.tight} из ${m.fit.n}.` : `Все соединения (${m.fit.n}) тугие, без клея: ${press(v, w)}.`) : (w.design || {}).go === "box" ? `Соединения тугие, без клея: ${press(v, w)}.` : "")
    + (m && m.click && m.click.n ? ` Со щелчком: ${m.click.n}.` : "")
    + (pegsOf(w) ? ` Под зубочистки: ${pegTxt(w)} мм, отверстий ${pegsOf(w)}.` : "")
    + (l ? ` Подходит фанера ${fmt(l.min).replace(".", ",")}–${fmt(l.max).replace(".", ",")} мм.` : "");
}
async function remake(k){
  if(making || busy || work) return;
  const w = data.works.find(x => keyOf(x) === k), inp = $(`.mo-w[data-k="${CSS.escape(k)}"] [data-ply]`); if(!w || !inp) return;
  const raw = inp.value.trim(); let v = raw ? KDCut.num(raw) : (data.all.ply != null ? +data.all.ply : DEF_PLY);
  if(!(v > 0)){ await KDCut.warn({ru:true, v:NaN}); inp.focus(); return; }
  const inz = $(`.mo-w[data-k="${CSS.escape(k)}"] [data-sheet]`), rz = inz ? inz.value.trim() : "", z = rz ? KDSheet.size(rz) : null; if(rz && !z){ badSize(inz); return; }
  const ink = $(`.mo-w[data-k="${CSS.escape(k)}"] [data-kerf]`), rk = ink ? ink.value.trim() : "", kf = rk ? KDCut.num(rk) : null; if(rk && !KDCut.okKerf(kf)){ badKerf(ink); return; }
  const pgi = pegIn($(`.mo-w[data-k="${CSS.escape(k)}"]`), w); if(pgi === "bad"){ badPeg($(`.mo-w[data-k="${CSS.escape(k)}"] [data-pegd]`)); return; }
  { const zz = z || data.all.sheet || DEF_SHEET; if(tooBig(w, zz)){ toast(`Деталь больше листа ${zt(zz)} мм. Возьмите лист побольше.`, true); if(inz) inz.focus(); return; } }
  making = k; const b = $(`.mo-w[data-k="${CSS.escape(k)}"] .mo-re`), say = t => { if(b && b.isConnected) $("span", b).textContent = t; }; if(b) b.disabled = true; say("Проверяю детали…"); await new Promise(r => setTimeout(r, 40));
  let again = false;
  try{
    const u = await unfit(w, v, t => say(`Проверяю ${fmt(t).replace(".", ",")} мм…`));
    if(u){ const g = await KDCut.warn({ru:true, v, list:[u]}); if(typeof g === "number"){ v = g; again = true; } else { say("Перестроить макет"); if(b) b.disabled = false; making = ""; inp.focus(); inp.select(); return; } }
    say("Перестраиваю…");
    const o = await save(k, Object.assign({ply:raw || again ? v : null, sheet:z, kerf:kf}, pgi === undefined ? {} : {peg:pgi}), `Макет перестроен: ${fmt(v).replace(".", ",")} мм, погрешность ${kf ? fmt(kf).replace(".", ",") : kTxt()}, лист ${zt(z || data.all.sheet)}`);
    if(o) made.set(k, true); if(o && pgi && !samePeg(o.peg, pgi)) toast("Отверстие под зубочистку не сохранилось: сервер ещё старый. Попробуйте через несколько минут.", true); if(o && kf && +o.kerf !== kf) toast("Погрешность не сохранилась: сервер ещё старый. Попробуйте через несколько минут.", true);
  }finally{ making = ""; draw(); }
}
const badKerf = i => { toast("Погрешность лазера — от 0,05 до 0,4 мм. Обычно 0,15.", true); if(i) i.focus(); };
const badSize = i => { toast("Размер листа впишите двумя числами: ширина и высота, например 400×600.", true); if(i) i.focus(); };
async function remakeAll(v, z, k){
  if(making || busy || work) return; if(k == null) k = kerfOf(); z = z || data.all.sheet || DEF_SHEET;
  { const no = data.works.filter(w => stOf(w) === "new" && !ownS(w) && tooBig(w, z)); if(no.length){ toast(`Не поместится на лист ${zt(z)} мм: ${no.slice(0, 3).map(wname).join(", ")}${no.length > 3 ? " и ещё " + (no.length - 3) : ""}. Возьмите лист побольше или впишите размер в карточке.`, true); return; } }
  making = "_all";
  const b = $("#moAll .btn"), say = t => { if(b && b.isConnected) $("span", b).textContent = t; }; if(b) b.disabled = true;
  const L = data.works.filter(w => stOf(w) === "new" && !own(w)), old = data.all.ply != null ? +data.all.ply : DEF_PLY;
  try{
    const bad = [], keys = []; for(let i = 0; i < L.length; i++){ say(`Проверяю ${i + 1} из ${L.length}…`); await new Promise(r => setTimeout(r, 0)); const u = await unfit(L[i], v); if(u){ bad.push(u); keys.push(L[i]); } }
    if(!L.length && !KDCut.okPly(v)) bad.push({name:"", min:2, max:6, low:"end", high:"end"});
    if(bad.length){ const r = await KDCut.warn({ru:true, v, list:bad, all:true, old, part:bad.length < L.length}); if(typeof r === "number"){ making = ""; const i = $("#moAll [name=ply]"); if(i) i.value = fmt(r); return remakeAll(r, z, k); }
      if(r !== "part") return; for(const w of keys) w.order = await KDC.student.order(keyOf(w), {ply:old}); }
    say("Перестраиваю…"); const o = await save("_all", {ply:+v.toFixed(2), sheet:z, kerf:k}, `Все макеты перестроены: ${fmt(v).replace(".", ",")} мм, погрешность ${fmt(k).replace(".", ",")}, лист ${zt(z)}`); if(o && k !== kerfOf()) toast("Погрешность не сохранилась: сервер ещё старый. Попробуйте через несколько минут.", true); if(o) L.forEach(w => made.set(keyOf(w), true));
  }catch(e){ toast("Не сохранилось. Проверьте связь и попробуйте ещё раз.", true); }
  finally{ making = ""; draw(); }
}

/* ---------- the click of the tabs (kd-click.js): trial piece first, on for every builder ---------- */
const CLICK = [["off", "Выключен"], ["soft", "1 — мягкий"], ["mid", "2 — средний"], ["hard", "3 — сильный"]];
const clickBox = g => `<div class="mo-set mo-click"><h3>Щелчок при сборке · все конструкции</h3>
    <div class="mo-crow"><button type="button" class="btn" data-clicktry><span>Скачать пробу · DXF</span></button>
    <label class="mo-st"><span>Сила щелчка</span><select data-click>${CLICK.map(([v, t]) => `<option value="${v}"${window.KDClick && KDClick.mode() === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label class="mo-st"><span>Пазы</span><select data-nub><option value="on">С бугорками, перепад 0,2 мм</option><option value="off"${window.KDNub && KDNub.mode() === "off" ? " selected" : ""}>Прямые, как раньше</option></select></label></div>
    <p class="mo-hint">Пазы с бугорками держат и тонкую, и толстую фанеру: до 0,1 мм в каждую сторону от вписанного числа. Измерьте лист в 4–5 местах и впишите середину.</p>
    <p class="mo-hint">Проба — пластинка 90 × 62 мм с пазами и три кусочка стены: 1, 2, 3. Она под фанеру ${fmt(g).replace(".", ",")} мм и погрешность ${kTxt()}. Вырежьте, вставьте каждый кусочек в паз с его номером и выберите здесь тот, что щёлкает лучше. Щелчок уже включён во всех макетах из «Заказов». Он ставится там, где для пружинки хватает дерева; остальные шипы держатся тугой посадкой. Коробочки и детали крест-накрест собираются как раньше.</p></div>`;

/* ---------- the list ---------- */
/* an order begins when the parent has paid (owner, Dec 30: «ко мне в заказы оно добавляется только тогда, когда родитель оплатил… до тех пор не надо, они могут так надобавлять»).
   Before that a work stands apart, in «Ждут оплаты». The master's own works and those he has already worked on stay orders */
const unpaid = w => w.status === "parent" && !(w.order && w.order.at) && !(window.KDC && KDC.user && KDC.user.uid === w.uid);
const stOf = w => { if(unpaid(w)) return "wait"; const s = (w.order || {}).state || "new"; return s === "sent" || (w.status === "done" && s === "new") ? "sent" : s; };
const list = () => (data ? data.works : []).filter(w => filt === "all" ? !unpaid(w) : stOf(w) === filt);
const picked = () => list().filter(w => filt !== "all" && filt !== "sent" && filt !== "wait" && !off.has(keyOf(w)));
const worksWord = n => n % 10 === 1 && n % 100 !== 11 ? "заказ" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "заказа" : "заказов";
const sizeOf = w => { const m = modelOf(w), z = m && m.size, d = (w.design || {}).s; return z ? [z.w, z.d, z.h].map(v => Math.round(v)).join(" × ") + " мм" : d && d.W ? [d.W, d.D, d.H].join(" × ") + " мм" : ""; };
let pegBar = null;
function draw(){
  const box = $("#moBody"); if(!box || !data) return;
  const L = list(), by = {}, P = picked(), cnt = {new:0, ready:0, sent:0, wait:0}; data.works.forEach(w => cnt[stOf(w)]++);
  const newOwn = data.works.filter(w => stOf(w) === "new" && (own(w) || ownS(w) || ownK(w) || ownP(w))).length;
  let total = 0;
  (filt === "all" || filt === "sent" || filt === "wait" ? L : P).forEach(w => { const n = sheetsOf(w), t = fmt(plyOf(w)) + " мм, лист " + zt(sheetOf(w)); total += n; by[t] = (by[t] || 0) + n; });
  const g = data.all.ply != null ? +data.all.ply : DEF_PLY;
  box.innerHTML = `
    <div class="mo-top">
      <form class="mo-set" id="moAll" novalidate>
        <h3>1. Фанера и лазер</h3>
        <label class="mo-ply"><span>Толщина для всех, мм</span><input type="text" name="ply" inputmode="decimal" autocomplete="off" value="${fmt(g)}"></label>
        <div class="mo-ply"><span>Погрешность лазера, мм</span>${stepper(`<input type="text" name="kerf" aria-label="Погрешность лазера, мм" inputmode="decimal" autocomplete="off" value="${kTxt()}">`)}</div>
        <label class="mo-ply"><span>Размер листа, мм</span><input type="text" name="sheet" autocomplete="off" value="${zt(data.all.sheet)}"></label>
        <div class="mo-sizes">${[[300, 300], [300, 400], [400, 600], [600, 600]].map(z => `<button type="button" class="btn" data-size="${zt(z)}"><span>${zt(z)}</span></button>`).join("")}</div>
        <button type="submit" class="btn pri"><span>Перестроить все макеты</span></button>
        <p class="mo-hint">Измерьте лист штангенциркулем в 3–4 местах и впишите среднее. Можно с запятой: 3,1. Прорези, шипы и петли пересчитаются. Другой лист для одного изделия — впишите толщину или размер в его карточке. Размер листа: сначала ширина, потом высота, например 400×600. Детали разложатся под него заново.</p>
        <p class="mo-hint"><b>Погрешность лазера</b> — сколько дерева съедает луч, обычно 0,15. Вырежьте пробу (кнопка «Скачать пробу» ниже). Шип не лезет — уменьшите на 0,03. Болтается — увеличьте на 0,03. Она для всех заказов, коробочек и пробы. Другая для одного изделия — впишите её в его карточке.</p>
        <div data-pegbar></div>
        ${newOwn ? `<p class="mo-hint">Со своей толщиной, погрешностью, отверстиями или листом: ${newOwn}. <button type="button" class="lnk mo-unown">Убрать, пусть будет как у всех</button></p>` : ""}
      </form>
      <div class="mo-need" aria-live="polite">
        <span class="mo-big">${total}</span><span>${sheetsWord(total)} фанеры нужно для резки</span>
        <small>${P.length || L.length} ${worksWord(P.length || L.length)}${Object.keys(by).length ? " · " + Object.entries(by).map(([t, n]) => `${t} — ${n} ${sheetsWord(n)}`).join(" · ") : ""}</small>
      </div>
      ${clickBox(g)}
    </div>
    <div class="mo-bar" role="group" aria-label="Какие работы показать">
      ${[["new", "Новые"], ["ready", "В работе"], ["sent", "Выполненные"], ["all", "Все"], ["wait", "Ждут оплаты"]].map(([k, t]) => `<button type="button" class="mo-f${filt === k ? " on" : ""}" data-f="${k}" aria-pressed="${filt === k}">${t} · ${k === "all" ? data.works.length - cnt.wait : cnt[k]}</button>`).join("")}
      <button type="button" class="ms-ib mo-reload" title="Обновить" aria-label="Обновить"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>
    </div>
    ${filt === "new" || filt === "ready" ? `<div class="mo-act">
      <label class="mo-all"><input type="checkbox" data-allpick${L.length && P.length === L.length ? " checked" : ""}${L.length ? "" : " disabled"}><span>${filt === "new" ? "2. Выбрано" : "Выбрано"}: <b>${P.length}</b> из ${L.length}</span></label>
      <button type="button" class="btn pri mo-zip"${P.length && !work ? "" : " disabled"}><span>${filt === "new" ? "3. " : ""}Загрузить макеты · DXF</span></button>
      ${filt === "new" ? `<button type="button" class="btn" data-to="ready"${P.length && !work ? "" : " disabled"}><span>✓ В работу</span></button>` : `<button type="button" class="btn" data-to="new"${P.length && !work ? "" : " disabled"}><span>↩ Вернуть в новые</span></button>`}
      <button type="button" class="btn" data-to="sent"${P.length && !work ? "" : " disabled"}><span>✓ Выполнены</span></button>
      <p class="mo-hint" role="status" aria-live="polite">${work ? esc(work) : last ? `Скачано: ${esc(last.name)}. Там папки «Фанера … мм» → имя ученика → файлы DXF по листам и «Список.txt». Теперь отметьте: <b>в работу</b> или <b>выполнены</b> — и они уйдут из новых.` : "Один архив: папка по толщине фанеры, в ней папка каждого ученика с его макетами, плюс список."}</p>
      <div class="mo-join"><b>Все выбранные — в один макет</b>
        <label class="mo-ply"><span>Размер листа, мм</span><input type="text" data-joinsize autocomplete="off" value="${esc(joinSize())}"></label>
        <button type="button" class="btn" data-join="show"${P.length && !work ? "" : " disabled"}><span>Показать общий макет</span></button>
        <button type="button" class="btn pri" data-join="load"${P.length && !work ? "" : " disabled"}><span>Загрузить в один макет · DXF</span></button></div>
    </div>` : ""}
    ${filt === "wait" ? `<p class="mo-hint mo-waitn">Ученики выбрали эти изделия, родители ещё не оплатили. Резать не нужно: после оплаты изделие само перейдёт в «Новые». Нужно раньше, например, заплатили наличными? Выберите в карточке «Заказ» → «новый».</p>` : ""}<ol class="mo-list">${L.map(card).join("") || `<li class="mo-none">${data.works.length ? {new:"Новых заказов нет.", ready:"В работе ничего нет.", sent:"Выполненных пока нет.", wait:"Неоплаченных нет.", all:"Заказов пока нет."}[filt] || "" : "Пока ни один ученик не выбрал работу. Когда ребёнок нажмёт «Добавить в мои работы» в «Моей мастерской», а родитель оплатит, она появится здесь."}</li>`}</ol>`;
  { const h = $("[data-pegbar]", box); if(h && window.KDPick){ if(!pegBar) pegBar = KDPick.bar({lang:"ru", need, ply:() => data.all.ply != null ? +data.all.ply : DEF_PLY, val:() => pegOf(null), put:v => savePeg("_all", v)}); pegBar.kdDraw(); h.replaceWith(pegBar); } }   /* one element, it stays through the redraws */
  loadPics(box);
}
function card(w){
  const k = keyOf(w), m = modelOf(w), n = sheetsOf(w), st = stOf(w), done = st === "sent", tick = filt === "new" || filt === "ready", kit = !!m, boxy = (w.design || {}).go === "box";
  return `<li class="mo-w${done ? " mo-off" : ""}${tick && !off.has(k) ? " mo-sel" : ""}" data-k="${esc(k)}">
    <div class="mo-wi">${w.photo || w.thumb ? `<img data-h="${esc(w.photo || w.thumb)}" alt="" loading="lazy">` : `<span aria-hidden="true">✦</span>`}${tick ? `<label class="mo-ck"><input type="checkbox" data-pick${off.has(k) ? "" : " checked"} aria-label="Выбрать: ${esc(wname(w))}, ${esc(w.who || "ученик")}"></label>` : ""}</div>
    <div class="mo-wt">
      <b>${esc(wname(w))}</b>
      <small><strong>${esc(w.who || "ученик")}</strong> · ${esc(day(w.created))} · <span class="ms-tag ${esc({parent:"wait"}[w.status] || w.status || "")}">${esc(STATUS[w.status] || w.status || "—")}</span>${w.paid ? ` · <span class="ms-tag${w.payDemo ? " wait" : ""}">${w.payRef === "free" ? "бесплатно" : w.payDemo ? "оплата пробная, без денег" : "оплачено " + esc(day(w.paid))}</span>` : ""}${w.hidden && w.status !== "done" ? ` · <span class="ms-tag wait">ученик убрал из кабинета</span>` : ""}</small>
      <div class="mo-row">
        <label class="mo-ply mo-one"><span>Фанера, мм</span><input type="text" inputmode="decimal" autocomplete="off" data-ply${done ? " disabled" : ""} value="${own(w) ? fmt(w.order.ply) : ""}" placeholder="${fmt(plyOf(w))} — как у всех"></label>
        <label class="mo-ply mo-one"><span>Лист, мм</span><input type="text" autocomplete="off" data-sheet${done ? " disabled" : ""} value="${ownS(w) ? zt(w.order.sheet) : ""}" placeholder="${zt(sheetOf(w))} — как у всех"></label>
        ${kit || boxy ? `<div class="mo-ply mo-one mo-kw"><span>Погрешность реза, мм</span>${stepper(`<input type="text" aria-label="Погрешность реза, мм" inputmode="decimal" autocomplete="off" data-kerf${done ? " disabled" : ""} value="${ownK(w) ? kTxt(w) : ""}" placeholder="${kTxt()} — как у всех">`)}<em>− свободнее · туже +</em></div>` : ""}
        ${pegsOf(w) ? `<div class="mo-ply mo-one mo-pg"><span>Отверстия под зубочистку, мм</span><div><select data-pegf aria-label="Форма отверстия под зубочистку"${done ? " disabled" : ""}><option value="star"${pegOf(w).f === "star" ? " selected" : ""}>Звёздочка</option><option value="round"${pegOf(w).f === "round" ? " selected" : ""}>Круглое</option></select><span class="mo-kf"><button type="button" data-pstep="-1"${done ? " disabled" : ""} aria-label="Туже: меньше на 0,05" title="Туже">−</button><input type="text" aria-label="Отверстие под зубочистку, мм" inputmode="decimal" autocomplete="off" data-pegd${done ? " disabled" : ""} value="${ownP(w) ? fmt(w.order.peg.d).replace(".", ",") : ""}" placeholder="${fmt(pegOf(null).d).replace(".", ",")} — как у всех"><button type="button" data-pstep="1"${done ? " disabled" : ""} aria-label="Свободнее: больше на 0,05" title="Свободнее">+</button></span></div><em>− туже · свободнее + · отверстий ${pegsOf(w)}</em></div>` : ""}
        ${done || !(kit || boxy) ? "" : `<button type="button" class="btn mo-re" data-remake><span>Перестроить макет</span></button>`}
        <label class="mo-st"><span>Заказ</span><select data-state>${st === "wait" ? `<option value="" selected disabled>ждёт оплаты</option>` : ""}${Object.entries(STATE).map(([v, t]) => `<option value="${v}"${v === st ? " selected" : ""}>${t}</option>`).join("")}</select></label>
        <span class="mo-n"><b>${n}</b> ${sheetsWord(n)}${m ? ` · деталей ${m.parts.length}` : ""}${sizeOf(w) ? ` · <span class="mo-sz">${sizeOf(w)}</span>` : ""}</span>
      </div>
      <div class="mo-row">
        ${kit ? `<button type="button" class="btn mo-open" data-open="lay"><span>📐 Макет</span></button><button type="button" class="btn mo-open" data-open="plan"><span>🧩 Инструкция</span></button>`
          : boxy ? `<a class="btn" href="box.html#s=${esc(boxLink(w))}" target="_blank" rel="noopener"><span>📐 Макет коробки</span></a><small class="mo-hint">коробка: раскрой и 3D — в конструкторе коробок</small>`
          : `<small class="mo-hint">${window.STM ? "эту работу не получилось построить заново" : "загружаю конструктор…"}</small>`}
        ${own(w) ? `<small class="mo-own">своя толщина</small>` : ""}${ownK(w) ? `<small class="mo-own">своя погрешность ${kTxt(w)}</small>` : ""}${ownP(w) && pegsOf(w) ? `<small class="mo-own">под зубочистку: ${pegTxt(w)}</small>` : ""}${(w.order || {}).steps || (w.order || {}).note || Object.keys((w.order || {}).names || {}).length ? `<small class="mo-own">есть правки</small>` : ""}
      </div>
      ${made.has(k) && !done ? `<p class="mo-fit" role="status">✓ ${esc(result(w))}</p>` : ""}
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
  const old = Array.isArray(o.steps) && o.steps.length !== n;   /* edited before the guide was rebuilt (Dec 23): other steps now, kept in the order until the master saves again */
  (Array.isArray(o.steps) && !old ? o.steps : []).forEach(s => { if(s && s.i >= 0 && s.i < n && !seen.has(s.i)){ seen.add(s.i); order.push({i:s.i, tx:s.tx, title:s.title}); } });
  for(let i = 0; i < n; i++) if(!seen.has(i)) order.push({i});
  cur = {k, w, m, pl, order, names:Object.assign({}, o.names || {}), note:o.note || "", tab:tab || "lay", old, gen:0, shots:new Map(), dirty:false};
  let dlg = $("#moDlg");
  if(!dlg){
    dlg = document.createElement("dialog"); dlg.id = "moDlg"; dlg.className = "mo-dlg"; document.body.appendChild(dlg);
    dlg.addEventListener("cancel", e => { if(cur && cur.dirty && !confirm("Закрыть без сохранения?")) e.preventDefault(); });
    dlg.addEventListener("close", () => { if(cur){ cur.gen++; if(cur.guide) cur.guide.drop(); } cur = null; });
  }
  drawDlg();
  if(!dlg.open) dlg.showModal();
}
function drawDlg(){
  const dlg = $("#moDlg"); if(!dlg || !cur) return;
  const {w, m, pl} = cur, ply = plyOf(w), note = $("#moToast", dlg);   /* the message lives in the open dialog: it must not go with the old content */
  dlg.innerHTML = `<div class="mo-dh">
      <div><h2>${esc(wname(w))}</h2><p>${esc(w.who || "")} · фанера <b>${fmt(ply)} мм</b>${own(w) ? " (своя)" : ""} · ${sheetsOf(w)} ${sheetsWord(sheetsOf(w))} ${shTxt(w)} · деталей ${m.parts.length} · размер ${sizeOf(w)}</p></div>
      <button type="button" class="mo-x" aria-label="Закрыть">×</button></div>
    <div class="mo-tabs" role="tablist">
      <button type="button" role="tab" class="mo-tab${cur.tab === "lay" ? " on" : ""}" data-tab="lay" aria-selected="${cur.tab === "lay"}">📐 Макет</button>
      <button type="button" role="tab" class="mo-tab${cur.tab === "plan" ? " on" : ""}" data-tab="plan" aria-selected="${cur.tab === "plan"}">🧩 Инструкция</button>
    </div>
    <div class="mo-pane">${cur.tab === "lay" ? layPane() : planPane()}</div>
    <div class="mo-save"><span class="mo-dirty">${cur.dirty ? "Есть несохранённые изменения" : "Всё сохранено"}</span>
      <button type="button" class="btn pri mo-keep"${cur.dirty ? "" : " disabled"}><span>Сохранить</span></button></div>`;
  if(note) dlg.appendChild(note);
  if(cur.tab === "plan") shots();
  /* «Уложить плотнее» (owner, Dec 28): one bar for the open work, it stays through the redraws */
  const pb = $("[data-pegone]", dlg); if(pb && window.KDPick){ const c = cur; if(!c.peg) c.peg = KDPick.bar({lang:"ru", ply:() => plyOf(c.w), val:() => pegOf(c.w), put:async v => { const y = await savePeg(c.k, v); if(y){ if(c === cur) drawDlg(); draw(); } return y; }}); pb.replaceWith(c.peg); c.peg.kdDraw(); }
  const nb = $("[data-nestbar]", dlg); if(nb && window.KDNest){ const c = cur; if(!c.nest) c.nest = KDNest.bar({lang:"ru", model:() => c.m, size:() => sheetOf(c.w), change:() => { if(c === cur) drawDlg(); draw(); }}); nb.replaceWith(c.nest); c.nest.kdDraw(); }
  const fb = $("[data-findbar]", dlg); if(fb && window.KDPartFind){ const c = cur; if(!c.find) c.find = KDPartFind.bar({lang:"ru", root:() => $("#moDlg .kp-sheets")}); fb.replaceWith(c.find); const hd = $(".mo-dh", dlg); new ResizeObserver(() => { if(hd.offsetHeight) dlg.style.setProperty("--kdf-top", hd.offsetHeight + "px"); }).observe(hd); c.find.kdDraw(); }
}
function layPane(){
  const {m, pl, names} = cur; setKerf(cur.w);
  const sv = KDSheet.svg(m, {sheet:sheetOf(cur.w), preview:true, no:pl.no, names});
  /* the numbers of a sheet as ranges: 1–41, 44 */
  const onSheet = KDSheet.nos(m, sheetOf(cur.w)).map(l => { const R = []; l.forEach(n => { const q = R[R.length - 1]; if(q && n <= q[1] + 1) q[1] = n; else R.push([n, n]); }); return R.map(([a, b]) => a === b ? a : a + "–" + b).join(", "); });
  const ME = KDSheet.metres(m, sheetOf(cur.w)), mt = v => v.toFixed(1).replace(".", ",");
  const rows = m.parts.map((p, i) => ({i, no:pl.no[i], p})).sort((a, b) => a.no - b.no);
  return `<div data-findbar></div><p class="mo-hint">Синие номера — их не режут. Построено под фанеру ${fmt(plyOf(cur.w))} мм, посадка тугая: ${press(plyOf(cur.w), cur.w)}.${m.click && m.click.n ? ` Со щелчком: ${m.click.n} — шип с зубчиком вставляйте до щелчка.` : ""}</p>
    ${pegsOf(cur.w) ? `<div class="mo-pegs"><p class="mo-hint"><b>Отверстия под зубочистки: ${pegsOf(cur.w)}.</b> ${ownP(cur.w) ? "У этого заказа свой размер." : "Сейчас размер как у всех заказов. Измените здесь, и у этого заказа будет свой."}</p><div data-pegone></div></div>` : ""}
    <div data-nestbar></div>
    <div class="kp-sheets">${(Array.isArray(sv) ? sv : [sv]).map((s, i) => `<figure class="kp-sheet"><figcaption>Лист ${i + 1}${onSheet[i] ? `: детали ${onSheet[i]}` : ""}${ME[i] ? `<br><small data-metres>рез ${mt(ME[i].cut)} м · гравировка ${mt(ME[i].engrave)} м</small>` : ""}</figcaption>${s}</figure>`).join("")}</div>
    <label class="mo-note"><span>Текст к макету (для резки и для письма)</span><textarea data-note rows="3" maxlength="2000" placeholder="например: шлифовать кромки колёс, гравировку сделать светлее">${esc(cur.note)}</textarea></label>
    <div class="mo-dl"><button type="button" class="btn" data-dl="svg"><span>Скачать SVG</span></button><button type="button" class="btn" data-dl="dxf"><span>Скачать DXF</span></button></div>
    <details class="mo-names"><summary>Названия деталей на макете (${rows.length})</summary>
      <ol>${rows.map(r => `<li><i>${r.no}</i><input data-name="${r.i}" maxlength="60" value="${esc(cur.names[r.i] || "")}" placeholder="${esc(r.p.name)}" aria-label="Название детали №${r.no}"></li>`).join("")}</ol></details>`;
}
function planPane(){
  const {pl, order} = cur;
  return `${cur.old ? `<p class="mo-hint"><b>Инструкция стала новой: порядок шагов другой. Ваши прежние правки к старым шагам не подходят. Они останутся в заказе, пока вы не нажмёте «Сохранить».</b></p>` : ""}<p class="mo-hint">Слайды двигаются вместе с рисунком и текстом: ↑ ↓. Картинка показывает модель, собранную до этого шага. Нажмите на текст, чтобы изменить.</p>
    <p><button type="button" class="lnk mo-reset">Вернуть исходный порядок и тексты</button></p>
    <ol class="kp-steps mo-steps">${order.map((s, k) => {
      const st = pl.steps[s.i], nos = [...new Set(st.parts.map(i => pl.no[i]))].sort((a, b) => a - b), changed = s.tx != null || s.title != null || s.i !== k;
      return `<li class="kp-step${st.kind === "done" ? " kp-done" : ""}${changed ? " mo-ch" : ""}" data-k="${k}">
        <div class="kp-pic"><span class="kp-wait">Рисую шаг…</span></div>
        <div class="kp-tx">
          <input class="mo-t" data-title="${k}" maxlength="120" value="${esc(s.title != null ? s.title : "")}" placeholder="${esc(pl.tx.step.replace("{n}", k + 1) + (st.title ? " · " + st.title : ""))}" aria-label="Заголовок шага ${k + 1}">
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
  const my = ++c.gen, P = c.w.design.params || {};
  if(!c.guide){ try{ c.guide = await KDR.guide(c.m, {wood:P.wood, wheel:P.wheel}); }catch(e){ return; } if(c !== cur){ c.guide.drop(); return; } }
  for(let k = 0; k < c.order.length; k++){
    if(my !== c.gen || c !== cur) return;
    const i0 = c.order[k].i, st = c.pl.steps[i0]; let r = c.shots.get(i0);
    if(st.kind === "sort"){ const el = $(`#moDlg .kp-step[data-k="${k}"] .kp-pic`); if(el && window.KDPiles){ el.classList.add("kp-pic-pl"); el.innerHTML = KDPiles.html(c.m, c.pl, st); } continue; }
    if(!r){ try{ r = c.guide.still(st, 640, 440, 64, i => c.pl.no[i]); }catch(e){ r = null; } c.shots.set(i0, r); await new Promise(z => setTimeout(z, 0)); }
    if(my !== c.gen || c !== cur) return;
    const el = $(`#moDlg .kp-step[data-k="${k}"] .kp-pic`); if(!el) continue;
    el.innerHTML = r ? `<img src="${r.url}" alt="" width="${r.w}" height="${r.h}">` + r.svg : "";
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
  const c = cur; if(!c) return; setKerf(c.w);
  const txt = kind === "dxf" ? KDSheet.dxf(c.m, undefined, sheetOf(c.w)) : KDSheet.svg(c.m, {sheet:sheetOf(c.w), no:c.pl.no, names:c.names, kind:(c.w.design || {}).kind, ply:fmt(plyOf(c.w)), note:c.note});
  const a = document.createElement("a"), nm = (wname(c.w) + "-" + (c.w.who || "") + "-" + fmt(plyOf(c.w)) + "mm" + (ownK(c.w) ? "-pogr" + fmt(kerfOf(c.w)) : "")).replace(/[^\p{L}\p{N}.-]+/gu, "_");
  a.href = URL.createObjectURL(new Blob([txt], {type:kind === "dxf" ? "application/dxf" : "image/svg+xml"})); a.download = nm + "." + kind;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ---------- the trays: one ZIP of the ticked orders, then on to «в работе» / «выполненные» ---------- */
async function zipAll(){
  if(work) return; const L = picked(); if(!L.length) return;
  const files = [], rows = [], bad = [], C = KDCut.clean, day0 = new Date().toLocaleDateString("sv-SE");
  for(let i = 0; i < L.length; i++){
    const w = L[i], ply = plyOf(w), nm = C(wname(w)), who = C(w.who || "Ученик"), dir = `Фанера ${fmt(ply).replace(".", ",")} мм, лист ${sheetOf(w).join("x")}/${who}/`, note = (w.order || {}).note; let n = 0, size = sizeOf(w);
    work = `Готовлю макеты: ${i + 1} из ${L.length} — ${nm}…`; const h = $("#moBody .mo-act .mo-hint"), z = $("#moBody .mo-zip"); if(h) h.textContent = work; if(z) z.disabled = true; await new Promise(r => setTimeout(r, 20));
    try{
      if(await unfit(w, ply)) throw 0; setKerf(w);
      const m = modelOf(w);
      if(m){ const z = sheetOf(w); if(KDSheet.big(m, z)) throw 0; n = KDSheet.used(m, z); for(let k = 0; k < n; k++) files.push({name:dir + nm + (n > 1 ? ` — лист ${k + 1} из ${n}` : "") + ".dxf", text:KDSheet.dxf(m, k, z)}); }
      else if((w.design || {}).go === "box"){ const r = await KDCut.box(w.design, ply, sheetOf(w), kerfOf(w)); if(r.big) throw 0; n = r.sheets; size = r.size.replace(/x/g, " × ") + " мм"; files.push({name:dir + nm + ".dxf", text:r.dxf}); }
      else throw 0;
      rows.push(`${who} — ${nm}\r\n   фанера ${fmt(ply).replace(".", ",")} мм · погрешность реза ${kTxt(w)}${pegsOf(w) ? ` · под зубочистку: ${pegTxt(w)}` : ""} · листов ${shTxt(w)}: ${n}${size ? " · размер " + size : ""}${note ? "\r\n   заметка: " + String(note).replace(/\s*\n\s*/g, " / ") : ""}`);
    }catch(e){ bad.push(`${who} — ${nm}`); }
  }
  work = "";
  if(!files.length){ toast("Не получилось построить ни одного макета.", true); draw(); return; }
  files.unshift({name:"Список.txt", text:"\uFEFF" + `Макеты Karlo_design · ${new Date().toLocaleDateString("ru-RU")}\r\nКрасный (слой CUT_OUTER) — наружные контуры, на них ставятся недорезы.\r\nЧёрный (слой CUT_INNER) — отверстия и пазы, вырезать полностью.\r\nЗелёный (слой ENGRAVE) — гравировка.\r\nРазмеры в мм.\r\n\r\n` + rows.join("\r\n\r\n") + (bad.length ? "\r\n\r\nНЕ ПОПАЛИ В АРХИВ (макет не построился, толщина не подходит изделию или деталь больше листа):\r\n" + bad.join("\r\n") : "") + "\r\n"});
  const name = `Karlo-makety-${day0}.zip`; KDCut.save(KDCut.zip(files), name); last = {name};
  if(bad.length) toast("Не вошли (проверьте толщину): " + bad.join("; "), true); else toast(`Скачано: ${L.length} ${worksWord(L.length)}`);
  draw();
}
/* several orders on one sheet (owner, Dec 29: «показать общий DXF файл всех заказов, которые я выбрал, чтобы все заказы с галочками шли в один лист фанеры, если они помещаются… ввести размер листа»): kd-join.js */
let joinTyped = ""; const joinSize = () => { if(joinTyped) return joinTyped; try{ const v = localStorage.getItem("kd_join_sheet"); if(v && KDSheet.size(v)) return KDSheet.txt(v); }catch(e){} return zt((data && data.all.sheet) || DEF_SHEET); };
async function join(then){
  if(work || busy) return; const L = picked(); if(!L.length) return; const inp = $("#moBody [data-joinsize]"), z = KDSheet.size(inp ? inp.value : joinSize()); if(!z){ badSize(inp); return; }
  try{ localStorage.setItem("kd_join_sheet", zt(z)); }catch(e){} joinTyped = ""; const items = [], bad = []; work = "Готовлю общий макет…"; draw();
  try{ for(let i = 0; i < L.length; i++){ const w = L[i], ply = plyOf(w), it = {name:wname(w), who:w.who || "Ученик", ply}; work = `Готовлю общий макет: ${i + 1} из ${L.length} — ${it.name}…`; const h = $("#moBody .mo-act .mo-hint"); if(h) h.textContent = work; await new Promise(r => setTimeout(r, 20));
      try{ if(await unfit(w, ply)) throw 0; const m = modelOf(w); setKerf(w); if(m) it.parts = KDJoin.kit(m); else if((w.design || {}).go === "box") it.parts = KDJoin.box((await KDCut.box(w.design, ply, [3000, 3000], kerfOf(w))).dxf); else throw 0; if(!it.parts.length) throw 0; items.push(it); }catch(e){ bad.push(`${it.who} — ${it.name}`); } }
  }finally{ setKerf(); work = ""; draw(); }
  if(!items.length){ toast("Не получилось построить ни одного макета.", true); return; }
  KDJoin.open({items, bad, size:z, load:then === "load", say:toast, resize:v => { try{ localStorage.setItem("kd_join_sheet", zt(v)); }catch(e){} draw(); }});
}
/* into another tray; the plywood it is cut from stays written on the order */
async function move(L, to, text){
  if(!L.length || work || busy) return; busy = true; let n = 0;
  try{ for(const w of L){ work = `Сохраняю: ${n + 1} из ${L.length}…`; const f = {state:to}; if(to !== "new" && stOf(w) === "new") { f.ply = plyOf(w); f.sheet = sheetOf(w); } w.order = await KDC.student.order(keyOf(w), f); n++; } toast(text || `${n} ${worksWord(n)} → ${{new:"новые", ready:"в работе", sent:"выполненные"}[to]}`); }
  catch(e){ toast(`Сохранено ${n} из ${L.length}. Проверьте связь и повторите.`, true); }
  busy = false; work = ""; last = null; built.clear(); draw();
}
async function unown(){
  if(busy) return; busy = true;
  try{ for(const w of data.works.filter(x => stOf(x) === "new" && (own(x) || ownS(x) || ownK(x) || ownP(x)))) w.order = await KDC.student.order(keyOf(w), {ply:null, sheet:null, kerf:null, peg:null}); toast("Толщина, погрешность, отверстия и лист как у всех"); }catch(e){ toast("Не сохранилось. Попробуйте ещё раз.", true); }
  busy = false; built.clear(); draw();
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  if(e.target.closest("[data-clicktry]")){ const i = $("#moAll [name=ply]"), v = i ? KDCut.num(i.value) : DEF_PLY; if(!KDCut.okPly(v)){ KDCut.warn({ru:true, v}); return; }
    { const ik = $("#moAll [name=kerf]"), kv = ik ? KDCut.num(ik.value) : kerfOf(); if(!KDCut.okKerf(kv)){ badKerf(ik); return; }
    need().then(() => { KDSheet.kerf(kv); try{ KDCut.save(KDSheet.dxf(KDClick.sample(v)), `proba-shchelchok-${fmt(v)}mm-pogr-${fmt(kv)}.dxf`); }finally{ setKerf(); } }).catch(() => toast("Не получилось построить пробу. Обновите страницу.", true)); return; } }
  const t = e.target;
  if(t.closest(".mo-reload")){ load(); return; }
  const f = t.closest(".mo-f"); if(f){ filt = f.dataset.f; last = null; draw(); return; }
  const ks = t.closest("[data-kstep]"); if(ks){ const i = $("input", ks.parentNode); if(i.disabled) return; const v0 = KDCut.num(i.value), v = Math.min(.4, Math.max(.05, (KDCut.okKerf(v0) ? v0 : kerfOf()) + KSTEP * +ks.dataset.kstep)); i.value = fmt(v).replace(".", ","); i.dispatchEvent(new Event("change", {bubbles:true})); return; }
  const ps = t.closest("[data-pstep]"); if(ps){ const i = $("input", ps.parentNode), li = ps.closest(".mo-w"); if(i.disabled) return; const v0 = KDCut.num(i.value), f = $("[data-pegf]", li).value, all = pegOf(null), v = Math.min(KDPick.MAX, Math.max(KDPick.MIN, (KDPick.ok(v0) ? v0 : f === all.f ? +all.d : KDPick.DEFS[f]) + .05 * +ps.dataset.pstep)); i.value = fmt(v).replace(".", ","); i.dispatchEvent(new Event("change", {bubbles:true})); return; }
  const re = t.closest("[data-remake]"); if(re){ remake(re.closest(".mo-w").dataset.k); return; }
  if(t.closest(".mo-zip")){ zipAll(); return; }
  const jn = t.closest("[data-join]"); if(jn){ join(jn.dataset.join); return; }
  const to = t.closest("[data-to]"); if(to){ move(picked(), to.dataset.to); return; }
  if(t.closest(".mo-unown")){ unown(); return; }
  { const b = t.closest("#moAll [data-size]"); if(b){ $("#moAll [name=sheet]").value = b.dataset.size; return; } }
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
  const t = e.target; if(t.matches && t.matches("[data-joinsize]")){ joinTyped = t.value; return; } if(!cur || !t.closest("#moDlg")) return;
  if(t.matches("[data-note]")){ cur.note = t.value; dirty(); }
  else if(t.matches("[data-name]")){ const i = t.dataset.name; if(t.value.trim()) cur.names[i] = t.value.trim(); else delete cur.names[i]; dirty(); }
  else if(t.matches("[data-tx]")){ const s = cur.order[+t.dataset.tx], st = cur.pl.steps[s.i]; if(t.value.trim() && t.value.trim() !== st.text) s.tx = t.value.trim(); else delete s.tx; dirty(); }
  else if(t.matches("[data-title]")){ const s = cur.order[+t.dataset.title]; if(t.value.trim()) s.title = t.value.trim(); else delete s.title; dirty(); }
});
/* the layout redraws its names when a name field is left (not on every key) */
document.addEventListener("change", e => {
  if(e.target.matches && e.target.matches("[data-click]")){ KDClick.mode(e.target.value); built.clear(); toast(e.target.value === "off" ? "Щелчок выключен" : "Макеты пересобраны: щелчок " + (CLICK.find(c => c[0] === e.target.value) || [])[1]); draw(); return; }
  if(e.target.matches && e.target.matches("[data-nub]")){ KDNub.mode(e.target.value); built.clear(); toast(e.target.value === "off" ? "Макеты пересобраны: пазы прямые" : "Макеты пересобраны: пазы с бугорками"); draw(); return; }
  const t = e.target;
  if(cur && t.matches("#moDlg [data-name]")){ const sv = KDSheet.svg(cur.m, {sheet:sheetOf(cur.w), preview:true, no:cur.pl.no, names:cur.names}); $$("#moDlg .kp-sheet").forEach((fg, i) => { const s = (Array.isArray(sv) ? sv : [sv])[i]; if(s) fg.innerHTML = fg.querySelector("figcaption").outerHTML + s; }); if(cur.find) cur.find.kdDraw(); return; }
  if(t.matches("[data-allpick]") && data){ list().forEach(w => t.checked ? off.delete(keyOf(w)) : off.add(keyOf(w))); draw(); return; }
  const li = t.closest(".mo-w"); if(!li || !data) return;
  if(t.matches("[data-ply], [data-sheet], [data-kerf], [data-pegf], [data-pegd]")){
    const b = $(".mo-re", li), w = data.works.find(x => keyOf(x) === li.dataset.k), ip = $("[data-ply]", li), iz = $("[data-sheet]", li), ik = $("[data-kerf]", li), pg0 = $("[data-pegf]", li), pg1 = $("[data-pegd]", li); if(t === pg0 && pg1.value.trim() && w && pg0.value !== pegOf(w).f) pg1.value = fmt(KDPick.DEFS[pg0.value]).replace(".", ","); if(b) b.classList.toggle("mo-hot", ip.value.trim() !== (own(w) ? fmt(w.order.ply) : "") || iz.value.trim() !== (ownS(w) ? zt(w.order.sheet) : "") || !!ik && ik.value.trim() !== (ownK(w) ? kTxt(w) : "") || !!pg0 && (pg0.value !== pegOf(w).f || pg1.value.trim() !== (ownP(w) ? fmt(w.order.peg.d).replace(".", ",") : "")));   /* saved by the button only */
  }
  if(t.matches("[data-state]")) move([data.works.find(x => keyOf(x) === li.dataset.k)], t.value, "Заказ: " + STATE[t.value]);
  if(t.matches("[data-pick]")){ if(t.checked) off.delete(li.dataset.k); else off.add(li.dataset.k); draw(); }
});
document.addEventListener("keydown", e => { if(e.key === "Enter" && e.target.matches && e.target.matches("#moBody [data-joinsize]")){ e.preventDefault(); join("show"); return; } if(e.key === "Enter" && e.target.matches && e.target.matches(".mo-w [data-ply], .mo-w [data-sheet], .mo-w [data-kerf], .mo-w [data-pegd]")){ e.preventDefault(); remake(e.target.closest(".mo-w").dataset.k); } });
document.addEventListener("submit", e => {
  if(e.target.id !== "moAll") return;
  e.preventDefault();
  const v = KDCut.num(e.target.elements.ply.value);
  if(!(v > 0)){ KDCut.warn({ru:true, v:NaN}).then(() => e.target.elements.ply.focus()); return; }
  const z = KDSheet.size(e.target.elements.sheet.value); if(!z){ badSize(e.target.elements.sheet); return; }
  const ik = e.target.elements.kerf, kv = ik.value.trim() ? KDCut.num(ik.value) : DEF_KERF; if(!KDCut.okKerf(kv)){ badKerf(ik); return; }
  remakeAll(v, z, kv);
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
