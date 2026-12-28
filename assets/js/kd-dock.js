/* The builder's controls ON the 3D view, like the box builder (owner, Dec 22 2026: «вынеси интерфейс управления на сам экран
   3D-модели… нарисуй эмодзи… человек выбрал конкретную настройку и снизу появилось меню настроек»).
   A row of emoji buttons lies on the stage; a tap opens only that group's settings under the picture.
   studio.js stays as it is: #stSz and #stCtl (its own fields) are MOVED into the panel, this file only shows / hides fields.
   A new field of a kit needs nothing here (it lands under ⚙️); give it a group in GR for its own picture.
   TWO LOOKS (owner, Dec 22, with a screenshot of the box builder: «вот как должно выглядеть меню… пока только в корабль, дальше во все»):
     box    a builder registered in window.KDDockBox (kd-ship-menu.js, kd-ride-menu.js, kd-home-menu.js): the box builder's own look and classes — 3D / Inside / Cutting plan, VR,
            Editor, the turntable, the size, a strip of line icons under the picture, cards with drawings, Back / Next
     emoji  every other builder, in the laboratory only; on the children's page they stay as they were */
(function(){
"use strict";
const stage = document.getElementById("stStage"), ctl = document.getElementById("stCtl"), sz = document.getElementById("stSz"), bld = document.getElementById("stBuilder");
if(!stage || !ctl || !sz || !bld || !window.KD) return;
/* group: [emoji, {names}]; a group that holds one field may take the field's own label (null) */
const N = (en, fi, ru, uk) => ({en, fi, ru, uk});
const G = {
  model:["🧩", N("Model", "Malli", "Модель", "Модель")], size:["📏", N("Size", "Koko", "Размер", "Розмір")], decks:["🏰", N("Decks", "Kannet", "Ярусы", "Яруси")],
  masts:["⛵", N("Masts, sails", "Mastot, purjeet", "Мачты, паруса", "Щогли, вітрила")], art:["🎨", N("Picture", "Kuva", "Рисунок", "Малюнок")], bow:["🐉", N("Bow figure", "Keulakuva", "Фигура на носу", "Фігура на носі")],
  sides:["🛡️", N("Sides", "Kyljet", "Борта", "Борти")], more:["🔭", N("Extras", "Lisät", "Детали", "Деталі")], light:["💡", N("Light", "Valo", "Свет", "Світло")],
  gun:["💥", N("Guns", "Tykit", "Пушки", "Гармати")], turret:["🔄", N("Turret", "Torni", "Башня", "Башта")], wheels:["⚙️", N("Wheels", "Pyörät", "Катки", "Котки")], armour:["🛡️", N("Armour", "Panssari", "Броня", "Броня")],
  layers:["🥞", N("Layers", "Kerrokset", "Слои", "Шари")], tiers:["🪜", N("Tiers", "Tasot", "Ярусы", "Яруси")], angle:["📐", N("Tilt", "Kallistus", "Наклон", "Нахил")], top:["🎀", N("Top", "Yläosa", "Верх", "Верх")],
  toys:["🎄", N("Ornaments", "Koristeet", "Игрушки", "Іграшки")], hooks:["🪝", N("Hooks", "Koukut", "Крючки", "Гачки")], pieces:["🧩", N("Pieces", "Palat", "Детали", "Деталі")], place:["📌", N("Placing", "Sijoitus", "Положение", "Положення")], teeth:["⚙️", N("Teeth", "Hampaat", "Зубья", "Зубці")],
  other:["⚙️", N("Settings", "Asetukset", "Настройки", "Налаштування")], name:["✏️", N("Name", "Nimi", "Имя", "Ім’я")]};
const KIND = {ship:"🚢", car:"🚗", moto:"🏍️", bike:"🚲", plane:"✈️", dino:"🦖", house:"🏠", room:"☕", park:"🎡", blaster:"🎯", tank:"🛡️", track:"⛓️", stadium:"🏟️", loco:"🚂", cryptex:"🔐", vinci:"🧭", beat:"🥁", flyer:"🪽", lamp:"🌙", tree:"🎄", gears:"⚙️", orb:"🪐", figure:"🦒", feeder:"🐦", shelf:"📚", stand:"📱", tray:"🍽️", keyholder:"🔑", frame:"🖼️", puzzle:"🧩"};
const ANY = {type:"model", scene:"model", shape:"model", board:"model", photo:"model", L:"size", W:"size", H:"size", D:"size", wid:"size", light:"light", text:"name", layers:"layers", slices:"layers", tiers:"tiers", ang:"angle", top:"top", hooks:"hooks", grid:"pieces", tray:"more", orient:"place", hang:"place", Z:"teeth", m:"teeth"};
const OWN = {ship:{mh:"size", tiers:"decks", fore:"decks", masts:"masts", sail:"masts", sc:"masts", emb:"art", flag:"art", fig:"bow", side:"sides", nest:"more", sea:"more"},
  tank:{gun:"gun", guns:"gun", brake:"gun", elev:"gun", tur:"turret", aim:"turret", cup:"turret", rw:"wheels", boxes:"armour", skirt:"armour"}, tree:{style:"toys"}, house:{style:"model"}, stand:{style:"top"}};
const UI = {tools:N("Settings on the model", "Mallin asetukset", "Настройки модели", "Налаштування моделі"), full:N("Full screen", "Koko näyttö", "На весь экран", "На весь екран"), back:N("Done", "Valmis", "Готово", "Готово"), hide:N("Hide the settings", "Piilota asetukset", "Спрятать настройки", "Сховати налаштування")};
Object.assign(UI, {v3:N("3D", "3D", "3D", "3D"), vin:N("Inside", "Sisältä", "Внутри", "Усередині"), plan:N("Cutting plan", "Leikkuukuva", "Раскрой", "Розкрій"), edit:N("Editor", "Editori", "Редактор", "Редактор"), spin:N("Turn by itself", "Pyöritä", "Крутить модель", "Крутити модель"),
  size:N("Size", "Koko", "Размер", "Розмір"), prev:N("Back", "Takaisin", "Назад", "Назад"), next:N("Next", "Seuraava", "Далее", "Далі"), mm:N("mm", "mm", "мм", "мм"), views:N("View", "Näkymä", "Вид", "Вигляд")});
const LAB = !!document.querySelector('script[src*="kd-lab.js"]'), BOX = () => (window.KDDockBox || {})[kind()];
const L = o => o[KD.lang] || o.en, kind = () => (window.STUDIO && STUDIO.kind) || "";
/* a field the menu does not name yet: a slider goes to «Size», the text to «Name», the rest to the first tab */
const tabOf = (B, f) => B.tabs.find(q => q[3].includes(f)) || B.tabs.find(q => q[0] === (f === "text" ? "name" : typeof (((window.STM || {KINDS:{}}).KINDS[kind()] || {})[f] || [])[0] === "number" ? "size" : "")) || B.tabs[0];
const group = f => BOX() ? tabOf(BOX(), f)[0] : (OWN[kind()] || {})[f] || ANY[f] || "other";

const mk = (tag, cls, attrs) => { const e = document.createElement(tag); e.className = cls; for(const k in attrs || {}) e.setAttribute(k, attrs[k]); return e; };
const bar = mk("div", "dk-bar", {role:"tablist"}), panel = mk("div", "dk-panel", {id:"dkPanel", role:"tabpanel"}), full = mk("button", "dk-full", {type:"button"}), hd = mk("div", "dk-hd");
const ttl = mk("b", "dk-t"), hide = mk("button", "dk-x", {type:"button"}); hide.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
hd.append(ttl, hide);
const view = stage.closest(".st-view"), ctrl = mk("div", "dk-ctrl"), pair = mk("div", "dk-pair"), step = mk("div", "bx-step"), views = mk("div", "bx-views", {role:"group"}), size = mk("span", "kc-size"), spin = mk("button", "dk-spin", {type:"button", "aria-pressed":"false"}), plan = mk("div", "dk-plan", {tabindex:"0", role:"group"}); plan.hidden = true;
spin.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 3.500 0 1 1-4-3"/><path d="M13.500 6.500l3 2.300-2.600 2.700M12 3v4M12 15.500V21"/></svg>';
step.innerHTML = '<button type="button" class="bx-prev" data-go="-1"><span></span></button><span class="bx-dots"></span><button type="button" class="bx-next" data-go="1"><span></span></button>';
views.innerHTML = ["v3", "vin", "plan"].map(v => `<button type="button" data-view="${v}"></button>`).join("");
/* the look of the page for this builder: where the fields live */
let cur = "model", open = true, sig = "";
const home = {sz:sz.nextSibling, ctl:ctl.nextSibling, ctlP:ctl.parentNode}, root = document.documentElement; let mode = "";
/* «Tap a moving part…» (studio3d.js puts it on the picture; a menu may name its own moving parts: tap:{4 languages}): in the box look it stands under the picture, so it covers neither the model nor the buttons */
function hint(){ const h = view.querySelector(".st-tap"), to = mode === "box" ? ctrl : stage; if(!h) return; if(h.parentNode !== to) to.prepend(h); const B = BOX(); if(B && B.tap) h.textContent = L(B.tap); }
function setMode(){
  const m = BOX() ? "box" : LAB ? "emoji" : "none"; if(m === mode) return; mode = m; sig = ""; cur = ""; open = true;
  root.classList.toggle("kd-dock", m !== "none"); root.classList.toggle("dk-box", m === "box"); bar.className = m === "box" ? "bx-tabs dk-tabs" : "dk-bar"; full.className = m === "box" ? "bx-edopen dk-full" : "dk-full";
  if(m !== "box") hint(); if(m !== "box" && pair.parentNode) pair.replaceWith(stage); if(m === "none"){ [bar, full, panel, ctrl, views, size, spin, plan].forEach(e => e.remove()); fields().forEach(f => f.classList.remove("dk-off")); [sz, ctl].forEach(e => e.classList.remove("dk-off")); stage.after(sz); home.ctlP.prepend(ctl); return; }
  panel.append(hd, sz, ctl, step); panel.hidden = false; stage.append(full);
  if(m === "box"){ ctrl.append(bar, panel); stage.before(pair); pair.append(stage, ctrl); stage.append(plan, views, size, spin); } else { [ctrl, views, size, spin, plan].forEach(e => e.remove()); stage.append(bar); stage.after(panel); }
  hint(); if(m !== "box" && look !== "v3") setLook("v3"); label();
}
/* 3D · Inside · Cutting plan */
let look = "v3", turning = false, nest = null, find = null;   /* nest = «Pack closer» (kd-nest.js), the laboratory only */
document.addEventListener("kd:cut", () => { if(look === "plan" && mode === "box"){ paint(); if(nest) nest.kdDraw(); } });
function setLook(v){ look = v; views.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === v)); stage.classList.toggle("dk-sheet", v === "plan"); ctrl.classList.toggle("dk-sheet", v === "plan"); if(v === "plan" && !nest && window.KDCut && KDCut.lab && window.KDNest){ nest = KDNest.bar({model:KDCut.lab.model, size:KDCut.lab.size, change:() => document.dispatchEvent(new Event("kd:cut"))}); ctrl.prepend(nest); } if(nest){ nest.hidden = v !== "plan"; nest.kdDraw(); } if(v === "plan" && !find && window.KDPartFind) ctrl.prepend(find = KDPartFind.bar({root:() => plan, near:true})); if(find) find.hidden = v !== "plan"; plan.hidden = v !== "plan"; paint(true); }
let inNow = false;
/* the view keeps its turn, opened doors stay open, and the live sliders (the tank's turret and gun) keep their angle */
function put(q){ const S = STUDIO, V = (STM.LIVE || {})[kind()] || {}; ST3D.show(q, Object.assign({}, S.look, {alt:KD.t("k_" + kind()), tap:KD.t("tap"), keepCam:true}));
  for(const f in V) if(+S.params[f]) ST3D.aim(V[f], S.params[f] * Math.PI / 180); hint(); }
function paint(back){ const S = window.STUDIO, m = S && S.model; if(!m || mode !== "box") { if(!(back && m)) return; }
  if(look === "plan"){ const C = window.KDCut && KDCut.lab, cm = C && C.model(), q = cm ? KDSheet.svg(cm, {preview:true, sheet:C.size(), kind:kind()}) : S.sheetSvg(); plan.innerHTML = (Array.isArray(q) ? q : [q]).map((x, i, all) => `<figure>${x}<figcaption>${i + 1} / ${all.length}</figcaption></figure>`).join(""); if(find) find.kdDraw(); }
  if(!window.ST3D) return; hint(); const see = look === "vin" && BOX() && BOX().inside;
  if(see){ put(BOX().inside(m)); inNow = true; } else { if(inNow && back) put(m); inNow = false; }
}
/* pictures of the work («Save», «Choose», the cabinet) and «VR» always show the whole model, also when it is opened in «Inside» */
function wholeSnap(){ const T = window.ST3D; if(!T || T.dkSnap || !T.snap) return; const own = T.dkSnap = T.snap.bind(T);
  T.snap = w => { const m = inNow && window.STUDIO && STUDIO.model; if(!m) return own(w); put(m); const u = own(w); put(BOX().inside(m)); return u; }; }
wholeSnap(); document.addEventListener("st3d:ready", wholeSnap);
const whole = () => { if(inNow) setLook("v3"); };
views.addEventListener("click", e => { const b = e.target.closest("button"); if(b) setLook(b.dataset.view); });
spin.addEventListener("click", () => { turning = !turning; spin.setAttribute("aria-pressed", turning); if(window.ST3D) ST3D.spin(turning); });
step.addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; const gs = groups(), i = gs.indexOf(cur) + +b.dataset.go; if(gs[i]){ pick(gs[i]); } });
/* the cards: a drawing over each choice; an option without a drawing keeps its text only. B.big = fields whose drawings are figures (larger) */
function cards(){ const B = BOX(), P = STUDIO.params; ctl.querySelectorAll("fieldset[data-f] label").forEach(l => { const i = l.querySelector("input"), t = l.querySelector("span"); if(!i || !t) return; let c = l.querySelector(".dk-ic"), h = ""; try{ h = B.icon(i.name, i.value, P) || ""; }catch(e){ h = ""; }
  if(!h){ if(c) c.remove(); return; } if(c && c.dkH === h) return; if(!c){ c = mk("i", "dk-ic", {"aria-hidden":"true"}); t.prepend(c); }
  c.dkH = h; c.innerHTML = `<svg viewBox="0 0 48 48"${(B.big || ["fig"]).includes(i.name) && i.value !== "auto" ? ' class="f"' : ""}>${h}</svg>`; }); }
/* what happens on the buttons must not turn the model */
[bar, full, views, spin, plan].forEach(e => ["pointerdown", "touchstart", "wheel", "click", "dblclick"].forEach(v => e.addEventListener(v, x => x.stopPropagation(), {passive:true})));

const fields = () => [...sz.querySelectorAll("[data-f]"), ...ctl.querySelectorAll(":scope > *")];
const nameOf = f => f.dataset.f || (f.querySelector("[name]") || {}).name || "text";
function groups(){ const o = []; fields().forEach(f => { if(f.dataset.f && f.hidden) return; const g = group(nameOf(f)); if(!o.includes(g)) o.push(g); });
  const order = BOX() ? BOX().tabs.map(q => q[0]) : Object.keys(G); return o.sort((a, b) => order.indexOf(a) - order.indexOf(b)); }
function show(){
  fields().forEach(f => f.classList.toggle("dk-off", group(nameOf(f)) !== cur));
  sz.classList.toggle("dk-off", !sz.querySelector("[data-f]:not(.dk-off)")); ctl.classList.toggle("dk-off", ![...ctl.children].some(f => !f.classList.contains("dk-off")));
  bar.querySelectorAll("button").forEach(b => { const on = b.dataset.g === cur; b.setAttribute("aria-selected", on && open); b.tabIndex = on ? 0 : -1; });
  panel.hidden = !open; hd.hidden = step.hidden = false;
  if(mode === "box"){ hd.hidden = true; const gs = groups(), i = gs.indexOf(cur); step.querySelector(".bx-prev").style.visibility = i ? "" : "hidden"; step.querySelector(".bx-next").style.visibility = i < gs.length - 1 ? "" : "hidden"; step.querySelector(".bx-dots").textContent = (i + 1) + " / " + gs.length; line(); }
  else { step.hidden = true; ttl.textContent = L(G[cur][1]); }
}
/* the gold frame that slides to the chosen tab */
function line(){ let l = bar.querySelector(".bx-tabline"); const b = bar.querySelector(`[data-g="${cur}"]`); if(!b) return; if(!l){ l = mk("i", "bx-tabline", {"aria-hidden":"true"}); bar.append(l); } l.style.width = b.offsetWidth + "px"; l.style.transform = `translateX(${b.offsetLeft}px)`; }
addEventListener("resize", () => { if(mode === "box") line(); });
let last = "";
function draw(){
  if(kind() !== last){ last = kind(); if(look !== "v3") setLook("v3"); }   /* another builder starts with its 3D view */
  setMode(); if(mode === "none") return;
  const gs = groups(); if(!gs.length) return; if(!gs.includes(cur)) cur = gs[0];
  const s = [kind(), KD.lang, gs].join();
  if(s !== sig){ sig = s; const x = bar.scrollLeft;
    bar.innerHTML = mode === "box" ? gs.map(g => { const q = BOX().tabs.find(x => x[0] === g); return `<button type="button" role="tab" data-g="${g}" aria-controls="dkPanel"><svg viewBox="0 0 24 24" aria-hidden="true">${q[1]}</svg><span>${L(q[2])}</span></button>`; }).join("") : gs.map(g => `<button type="button" role="tab" data-g="${g}" aria-controls="dkPanel"><i aria-hidden="true">${g === "model" ? KIND[kind()] || G.model[0] : G[g][0]}</i><span>${L(G[g][1])}</span></button>`).join(""); bar.scrollLeft = x;
    bar.setAttribute("aria-label", L(UI.tools)); hide.setAttribute("aria-label", L(UI.hide)); label();
    views.setAttribute("aria-label", L(UI.views)); views.querySelectorAll("button").forEach(b => { b.textContent = L(UI[b.dataset.view]); b.hidden = b.dataset.view === "vin" && !(BOX() && BOX().inside); b.setAttribute("aria-pressed", b.dataset.view === look); }); spin.setAttribute("aria-label", L(UI.spin)); spin.title = L(UI.spin); step.querySelector(".bx-prev span").textContent = L(UI.prev); step.querySelector(".bx-next span").textContent = L(UI.next); }
  if(mode === "box"){ cards(); const m = STUDIO.model, s = m && m.size; if(s) size.innerHTML = `<span>${L(UI.size)}</span> <b>${[s.w, s.d, s.h].map(Math.round).join(" × ")} ${L(UI.mm)}</b>`; }
  show();
}
function pick(g, focus){ if(g === cur && open && mode !== "box"){ open = false; } else { cur = g; open = true; } show(); if(mode === "box"){ if(root.classList.contains("dk-fs")) panel.scrollTop = 0; else if(stick) stick.toPanel(panel); }
  const b = bar.querySelector(`[data-g="${g}"]`); if(!b) return; if(focus) b.focus();
  bar.scrollTo({left:b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior:KD.reduce ? "auto" : "smooth"});
  const on = open && panel.querySelector(".st-f:not(.dk-off) input:checked"), row = on && on.closest(".st-chips"); if(row && row.scrollWidth > row.clientWidth){ const l = on.closest("label"); row.scrollLeft = l.offsetLeft - (row.clientWidth - l.offsetWidth) / 2; } }
bar.addEventListener("click", e => { const b = e.target.closest("button"); if(b) pick(b.dataset.g); });
bar.addEventListener("keydown", e => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if(!d) return; e.preventDefault(); const bs = [...bar.querySelectorAll("button")], i = bs.findIndex(b => b.dataset.g === cur); const n = bs[(i + d + bs.length) % bs.length].dataset.g; if(n !== cur || !open) pick(n, true); });
hide.addEventListener("click", () => { open = false; show(); });

/* the whole screen: the browser's own full screen where it exists; else (iPhone) the view is pinned over the page — not inside a frame, whose height is the page's */
const fs = document.fullscreenEnabled && view.requestFullscreen, framed = window.top !== window.self;
const host = framed && (() => { try{ return frameElement; }catch(e){ return null; } })();
full.hidden = !fs && framed && !host;
/* inside the cabinet on an iPhone: the frame itself is pinned over the cabinet page */
function pin(on){ if(!host) return false; const d = host.ownerDocument; if(!d.getElementById("dkPin")){ const s = d.createElement("style"); s.id = "dkPin"; s.textContent = "iframe.dk-pin{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;z-index:2147483000!important}"; d.head.append(s); } host.classList.toggle("dk-pin", on); d.documentElement.style.overflow = on ? "hidden" : ""; return true; }
const isFull = () => document.documentElement.classList.contains("dk-fs");
function label(){ const t = L(isFull() ? UI.back : mode === "box" ? UI.edit : UI.full); full.innerHTML = (isFull() ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>') + `<span>${t}</span>`; full.setAttribute("aria-label", t); }
function setFull(on){ if(!on || !document.fullscreenElement) pin(on); document.documentElement.classList.toggle("dk-fs", on); label(); if(stick) stick.update(); }
full.addEventListener("click", () => { if(isFull()){ if(document.fullscreenElement) document.exitFullscreen(); else setFull(false); } else if(fs) view.requestFullscreen().then(() => setFull(true)).catch(() => { if(!framed || host) setFull(true); }); else setFull(true); });
document.addEventListener("fullscreenchange", () => { if(!document.fullscreenElement) setFull(false); });
document.addEventListener("keydown", e => { if(e.key === "Escape" && isFull() && !document.fullscreenElement) setFull(false); });

/* the picture stays in sight while the settings move (kd-stick.js) */
const stick = window.KDStick && KDStick({stage, tabs:bar, ctrl, off:() => mode !== "box" || isFull()});
let raf = 0; const later = () => { if(!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
new MutationObserver(later).observe(ctl, {childList:true}); new MutationObserver(later).observe(sz, {childList:true});
document.addEventListener("st:model", () => { later(); setTimeout(paint); }); document.addEventListener("st3d:ready", () => setTimeout(() => { paint(); if(turning) ST3D.spin(true); }, 60)); KD.onLang(later); draw();
/* «VR»: the model on your own table or shelf (kd-tryon.js, kd-ar.js); a menu may say `wall:true` for a piece that hangs */
window.KDTryInfo = {angles:true, get name(){ return kind() || "karlo"; }};
window.KDAr = {get place(){ return (BOX() || {}).wall ? "wall" : "floor"; }, get name(){ return "Karlo " + (KD.t("k_" + kind()) || ""); }, get:() => { whole(); return window.ST3D && ST3D.root(); }};
window.KDTrySrc = (yaw, pitch) => { whole(); return window.ST3D ? ST3D.cut(.5 + yaw, .3 + pitch) : null; };
window.KDDock = {open:g => { cur = g; open = true; draw(); }};
})();
