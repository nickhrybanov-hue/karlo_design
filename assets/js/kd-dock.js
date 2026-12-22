/* The builder's controls ON the 3D view, like the box builder (owner, Dec 22 2026: «вынеси интерфейс управления на сам экран
   3D-модели… нарисуй эмодзи… человек выбрал конкретную настройку и снизу появилось меню настроек»).
   A row of emoji buttons lies on the stage; a tap opens only that group's settings under the picture.
   studio.js stays as it is: #stSz and #stCtl (its own fields) are MOVED into the panel, this file only shows / hides fields.
   A new field of a kit needs nothing here (it lands under ⚙️); give it a group in GR for its own picture. */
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
const KIND = {ship:"🚢", car:"🚗", moto:"🏍️", bike:"🚲", plane:"✈️", dino:"🦖", house:"🏠", tank:"🛡️", lamp:"🌙", tree:"🎄", gears:"⚙️", orb:"🪐", figure:"🦒", feeder:"🐦", shelf:"📚", stand:"📱", tray:"🍽️", keyholder:"🔑", frame:"🖼️", puzzle:"🧩"};
const ANY = {type:"model", scene:"model", shape:"model", board:"model", photo:"model", L:"size", W:"size", H:"size", D:"size", wid:"size", light:"light", text:"name", layers:"layers", slices:"layers", tiers:"tiers", ang:"angle", top:"top", hooks:"hooks", grid:"pieces", tray:"more", orient:"place", hang:"place", Z:"teeth", m:"teeth"};
const OWN = {ship:{mh:"size", tiers:"decks", fore:"decks", masts:"masts", sail:"masts", sc:"masts", emb:"art", flag:"art", fig:"bow", side:"sides", nest:"more", sea:"more"},
  tank:{gun:"gun", guns:"gun", brake:"gun", elev:"gun", tur:"turret", aim:"turret", cup:"turret", rw:"wheels", boxes:"armour", skirt:"armour"}, tree:{style:"toys"}, house:{style:"model"}, stand:{style:"top"}};
const UI = {tools:N("Settings on the model", "Mallin asetukset", "Настройки модели", "Налаштування моделі"), full:N("Full screen", "Koko näyttö", "На весь экран", "На весь екран"), back:N("Done", "Valmis", "Готово", "Готово"), hide:N("Hide the settings", "Piilota asetukset", "Спрятать настройки", "Сховати налаштування")};
const L = o => o[KD.lang] || o.en, kind = () => (window.STUDIO && STUDIO.kind) || "";
const group = f => (OWN[kind()] || {})[f] || ANY[f] || "other";

const mk = (tag, cls, attrs) => { const e = document.createElement(tag); e.className = cls; for(const k in attrs || {}) e.setAttribute(k, attrs[k]); return e; };
const bar = mk("div", "dk-bar", {role:"tablist"}), panel = mk("div", "dk-panel", {id:"dkPanel", role:"tabpanel"}), full = mk("button", "dk-full", {type:"button"}), hd = mk("div", "dk-hd");
const ttl = mk("b", "dk-t"), hide = mk("button", "dk-x", {type:"button"}); hide.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
hd.append(ttl, hide); panel.append(hd, sz, ctl); stage.append(bar, full); stage.after(panel);
document.documentElement.classList.add("kd-dock");
/* what happens on the buttons must not turn the model */
[bar, full].forEach(e => ["pointerdown", "touchstart", "wheel", "click", "dblclick"].forEach(v => e.addEventListener(v, x => x.stopPropagation(), {passive:true})));

let cur = "model", open = true, sig = "";
const fields = () => [...sz.querySelectorAll("[data-f]"), ...ctl.querySelectorAll(":scope > *")];
const nameOf = f => f.dataset.f || (f.querySelector("[name]") || {}).name || "text";
function groups(){ const o = []; fields().forEach(f => { if(f.dataset.f && f.hidden) return; const g = group(nameOf(f)); if(!o.includes(g)) o.push(g); });
  const order = Object.keys(G); return o.sort((a, b) => order.indexOf(a) - order.indexOf(b)); }
function show(){
  fields().forEach(f => f.classList.toggle("dk-off", group(nameOf(f)) !== cur));
  sz.classList.toggle("dk-off", !sz.querySelector("[data-f]:not(.dk-off)")); ctl.classList.toggle("dk-off", ![...ctl.children].some(f => !f.classList.contains("dk-off")));
  bar.querySelectorAll("button").forEach(b => { const on = b.dataset.g === cur; b.setAttribute("aria-selected", on && open); b.tabIndex = on ? 0 : -1; });
  panel.hidden = !open; ttl.textContent = L(G[cur][1]);
}
function draw(){
  const gs = groups(); if(!gs.length) return; if(!gs.includes(cur)) cur = gs[0];
  const s = [kind(), KD.lang, gs].join();
  if(s !== sig){ sig = s; const x = bar.scrollLeft;
    bar.innerHTML = gs.map(g => `<button type="button" role="tab" data-g="${g}" aria-controls="dkPanel"><i aria-hidden="true">${g === "model" ? KIND[kind()] || G.model[0] : G[g][0]}</i><span>${L(G[g][1])}</span></button>`).join(""); bar.scrollLeft = x;
    bar.setAttribute("aria-label", L(UI.tools)); hide.setAttribute("aria-label", L(UI.hide)); label(); }
  show();
}
function pick(g, focus){ if(g === cur && open){ open = false; } else { cur = g; open = true; } show();
  const b = bar.querySelector(`[data-g="${g}"]`); if(!b) return; if(focus) b.focus();
  bar.scrollTo({left:b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior:KD.reduce ? "auto" : "smooth"});
  const on = open && panel.querySelector(".st-f:not(.dk-off) input:checked"), row = on && on.closest(".st-chips"); if(row && row.scrollWidth > row.clientWidth){ const l = on.closest("label"); row.scrollLeft = l.offsetLeft - (row.clientWidth - l.offsetWidth) / 2; } }
bar.addEventListener("click", e => { const b = e.target.closest("button"); if(b) pick(b.dataset.g); });
bar.addEventListener("keydown", e => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if(!d) return; e.preventDefault(); const bs = [...bar.children], i = bs.findIndex(b => b.dataset.g === cur); const n = bs[(i + d + bs.length) % bs.length].dataset.g; if(n !== cur || !open) pick(n, true); });
hide.addEventListener("click", () => { open = false; show(); });

/* the whole screen: the browser's own full screen where it exists; else (iPhone) the view is pinned over the page — not inside a frame, whose height is the page's */
const view = stage.closest(".st-view"), fs = document.fullscreenEnabled && view.requestFullscreen, framed = window.top !== window.self;
full.hidden = !fs && framed;
const isFull = () => document.documentElement.classList.contains("dk-fs");
function label(){ const t = L(isFull() ? UI.back : UI.full); full.innerHTML = (isFull() ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>') + `<span>${t}</span>`; full.setAttribute("aria-label", t); }
function setFull(on){ document.documentElement.classList.toggle("dk-fs", on); label(); }
full.addEventListener("click", () => { if(isFull()){ if(document.fullscreenElement) document.exitFullscreen(); else setFull(false); } else if(fs) view.requestFullscreen().then(() => setFull(true)).catch(() => { if(!framed) setFull(true); }); else setFull(true); });
document.addEventListener("fullscreenchange", () => { if(!document.fullscreenElement) setFull(false); });
document.addEventListener("keydown", e => { if(e.key === "Escape" && isFull() && !document.fullscreenElement) setFull(false); });

let raf = 0; const later = () => { if(!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
new MutationObserver(later).observe(ctl, {childList:true}); new MutationObserver(later).observe(sz, {childList:true});
document.addEventListener("st:model", later); window.addEventListener("st:model", later); KD.onLang(later); draw();
window.KDDock = {open:g => { cur = g; open = true; draw(); }};
})();
