/* Karlo_design — «My workshop»: type what to make → 10 real versions as product photos → «Choose this one» → the editor.
   KDI (design-intents.js) understands the request, KDV (design-variants.js, design-gen.js) makes 10 versions, KDR
   (design-render.js) renders each from its real model. The ten are a slider: swipe, or the joystick rail with 10 notches
   (as on the home page, svc-joy.css), tick + vibration. A box opens in box.html with its whole state (#s=…), a kit opens in
   the studio builder below (window.STUDIO.openExact). Nothing found → an honest message, the nearest families and, where the
   browser can, Karlo's AI (design-ai.js, runs on the visitor's device). URLs: ?q=коробочка+для+чая, #make=car&type=taxi. */
(() => {
"use strict";
const host = document.getElementById("ss");
if(!host || !window.KD || !window.KDI || !window.KDV) return;
const $ = (s, r = host) => r.querySelector(s), $$ = (s, r = host) => Array.from(r.querySelectorAll(s));
const esc = KD.esc, calm = () => KD.reduce.matches, L = () => KD.lang;
const TX = {
  en:{ph:"For example: elephant, car, dragon, little house…", lbl:"What to make", go:"Create ideas", ait:"Design your own thing!", ais:"Write what you want to make — together we'll come up with great versions!", think:"Karlo is inventing 10 ideas…", pdir:"Choose", pvar:"More like this", make:"Create my own", back:"Back", busy:"Karlo's AI has drawn a lot today — here are the workshop's own models.", aierr:"The AI did not answer — here are the workshop's own models.", lvdir:"Ways to make it", lvvar:"Versions", lvref:"Refining", idea:"Your idea", ideanote:"The picture is the idea. The parts for the laser are built by the editor below.", aialt:"Idea {i}: {n}", clr:"Clear", try:"For example:",
    ex:["tea box", "phone stand", "giraffe", "spice shelf", "bird feeder", "plate", "house", "car"],
    got:"Karlo understood: {f}", wait:"Drawing 10 versions…", n:"{i} of {n}", pick:"Choose this one", more:"10 more",
    none:"I can't make «{q}» from plywood yet — and I won't pretend.", near:"Close to it:", ord:"Or Karlo designs it for you by hand:", ordb:"Ask for «{q}»", ordn:"New design: {q}",
    knob:"Joystick: drag along the line, arrows also work", prev:"Previous", next:"Next", no3d:"No 3D on this device — the picture is missing, the model is real.",
    all:"All builders", opened:"Opened in the builder below", ai:"Ask Karlo's AI — it runs on your device (one-time download ≈ {mb} MB)", aiw:"Karlo is thinking… {p}", aif:"The AI could not run here.", aiby:"AI",
    alt:"Version {i}: {n}", kinds:"Kinds", like:"More like this: {k} →", alls:"That is every version of this kind — choose one or try another kind.", anyl:"Karlo suggests «{q}»: 10 versions with your words:"},
  fi:{ph:"Esimerkiksi: norsu, auto, lohikäärme, talo…", lbl:"Mitä tehdään", go:"Luo ideoita", ait:"Suunnittele oma esineesi!", ais:"Kirjoita, mitä haluat tehdä — keksitään yhdessä hienoja versioita!", think:"Karlo keksii 10 ideaa…", pdir:"Valitse", pvar:"Lisää tällaisia", make:"Tee omasi", back:"Takaisin", busy:"Karlon tekoäly on piirtänyt tänään paljon — tässä verstaan omat mallit.", aierr:"Tekoäly ei vastannut — tässä verstaan omat mallit.", lvdir:"Tekotavat", lvvar:"Versiot", lvref:"Hiominen", idea:"Sinun ideasi", ideanote:"Kuva on idea. Laserin osat tekee alla oleva editori.", aialt:"Idea {i}: {n}", clr:"Tyhjennä", try:"Esimerkiksi:",
    ex:["teelaatikko", "puhelinteline", "kirahvi", "maustehylly", "lintulauta", "lautanen", "talo", "auto"],
    got:"Karlo ymmärsi: {f}", wait:"Piirretään 10 versiota…", n:"{i} / {n}", pick:"Valitse tämä", more:"10 lisää",
    none:"En vielä osaa tehdä «{q}» vanerista — enkä teeskentele.", near:"Lähellä:", ord:"Tai Karlo suunnittelee sen käsin:", ordb:"Pyydä «{q}»", ordn:"Uusi suunnitelma: {q}",
    knob:"Ohjain: vedä viivaa pitkin, myös nuolet toimivat", prev:"Edellinen", next:"Seuraava", no3d:"Tässä laitteessa ei ole 3D:tä — kuva puuttuu, malli on todellinen.",
    all:"Kaikki rakentajat", opened:"Avattu rakentajaan alla", ai:"Kysy Karlon tekoälyltä — toimii laitteellasi (kertalataus ≈ {mb} Mt)", aiw:"Karlo miettii… {p}", aif:"Tekoäly ei toimi tässä.", aiby:"tekoäly",
    alt:"Versio {i}: {n}", kinds:"Lajit", like:"Lisää tällaisia: {k} →", alls:"Siinä kaikki tämän lajin versiot — valitse yksi tai kokeile toista lajia.", anyl:"Karlo ehdottaa «{q}»: 10 versiota, kaiverrettuna sinun sanoillasi:"},
  ru:{ph:"Например: слоник, машинка, дракон, домик…", lbl:"Что сделать", go:"Создать идеи", ait:"Придумай своё изделие!", ais:"Напиши или расскажи, что ты хочешь создать. Мы вместе придумаем интересные варианты!", think:"Карло придумывает 10 идей…", pdir:"Выбрать", pvar:"Ещё варианты этого", make:"Создать своё изделие", back:"Назад", busy:"ИИ Карло сегодня уже много нарисовал — вот модели мастерской.", aierr:"ИИ не ответил — вот модели мастерской.", lvdir:"Способы", lvvar:"Варианты", lvref:"Уточнение", idea:"Твоя идея", ideanote:"Картинка — это идея. Детали для лазера строит редактор ниже.", aialt:"Идея {i}: {n}", clr:"Очистить", try:"Например:",
    ex:["коробочка для чая", "подставка для телефона", "жираф", "полка для специй", "кормушка для птиц", "тарелка", "дом", "машина"],
    got:"Карло понял: {f}", wait:"Рисую 10 вариантов…", n:"{i} из {n}", pick:"Выбрать эту", more:"Ещё 10",
    none:"«{q}» из фанеры я пока сделать не умею — и притворяться не буду.", near:"Похоже на:", ord:"Или Карло нарисует его вручную:", ordb:"Заказать «{q}»", ordn:"Новый проект: {q}",
    knob:"Джойстик: ведите по линии, стрелки тоже работают", prev:"Назад", next:"Вперёд", no3d:"На этом устройстве нет 3D — картинки нет, но модель настоящая.",
    all:"Все конструкторы", opened:"Открыто в конструкторе ниже", ai:"Спросить ИИ Карло — работает на вашем устройстве (загрузка один раз ≈ {mb} МБ)", aiw:"Карло думает… {p}", aif:"ИИ здесь не запустился.", aiby:"ИИ",
    alt:"Вариант {i}: {n}", kinds:"Виды", like:"Ещё такие: {k} →", alls:"Это все варианты этого вида — выберите один или другой вид.", anyl:"Карло предлагает «{q}»: 10 вариантов с вашей надписью:"},
  uk:{ph:"Наприклад: слоник, машинка, дракон, будиночок…", lbl:"Що зробити", go:"Створити ідеї", ait:"Придумай свій виріб!", ais:"Напиши або розкажи, що хочеш створити. Ми разом придумаємо цікаві варіанти!", think:"Карло придумує 10 ідей…", pdir:"Обрати", pvar:"Ще варіанти цього", make:"Створити свій виріб", back:"Назад", busy:"ШІ Карло сьогодні вже багато намалював — ось моделі майстерні.", aierr:"ШІ не відповів — ось моделі майстерні.", lvdir:"Способи", lvvar:"Варіанти", lvref:"Уточнення", idea:"Твоя ідея", ideanote:"Картинка — це ідея. Деталі для лазера будує редактор нижче.", aialt:"Ідея {i}: {n}", clr:"Очистити", try:"Наприклад:",
    ex:["скринька для чаю", "підставка для телефона", "жираф", "полиця для спецій", "годівниця для птахів", "тарілка", "будинок", "машина"],
    got:"Карло зрозумів: {f}", wait:"Малюю 10 варіантів…", n:"{i} з {n}", pick:"Обрати цю", more:"Ще 10",
    none:"«{q}» з фанери я поки зробити не вмію — і вдавати не буду.", near:"Схоже на:", ord:"Або Карло намалює його вручну:", ordb:"Замовити «{q}»", ordn:"Новий проєкт: {q}",
    knob:"Джойстик: ведіть по лінії, стрілки теж працюють", prev:"Назад", next:"Вперед", no3d:"На цьому пристрої немає 3D — картинки немає, але модель справжня.",
    all:"Усі конструктори", opened:"Відкрито в конструкторі нижче", ai:"Запитати ШІ Карло — працює на вашому пристрої (завантаження один раз ≈ {mb} МБ)", aiw:"Карло думає… {p}", aif:"ШІ тут не запустився.", aiby:"ШІ",
    alt:"Варіант {i}: {n}", kinds:"Види", like:"Ще такі: {k} →", alls:"Це всі варіанти цього виду — оберіть один або інший вид.", anyl:"Карло пропонує «{q}»: 10 варіантів з вашим написом:"}
};
/* family and «for what» names for the «understood» line and the chips */
const FN = {
  box:["Box", "Rasia", "Коробочка", "Коробочка"], chest:["Chest of drawers", "Lipasto", "Комод", "Комод"], caddy:["Desk organiser", "Järjestelijä", "Органайзер", "Органайзер"],
  stand:["Stand", "Teline", "Подставка", "Підставка"], shelf:["Shelf", "Hylly", "Полка", "Полиця"], feeder:["Bird feeder", "Lintulauta", "Кормушка", "Годівниця"],
  tray:["Plate / tray", "Lautanen / tarjotin", "Тарелка / поднос", "Тарілка / піднос"], figure:["Figure", "Hahmo", "Фигурка", "Фігурка"], theme:["Ideas on the theme", "Ideoita aiheesta", "Идеи на тему", "Ідеї на тему"],
  house:["Little house", "Talo", "Домик", "Будиночок"], car:["Car", "Auto", "Машина", "Машина"], moto:["Motorcycle", "Moottoripyörä", "Мотоцикл", "Мотоцикл"],
  bike:["Bicycle", "Polkupyörä", "Велосипед", "Велосипед"], plane:["Airplane", "Lentokone", "Самолёт", "Літак"], dino:["Dinosaur", "Dinosaurus", "Динозавр", "Динозавр"],
  tree:["Christmas tree", "Joulukuusi", "Ёлка", "Ялинка"], lamp:["Night light", "Yövalo", "Ночник", "Нічник"]
};
const ON = {tea:["for tea", "teelle", "для чая", "для чаю"], jewel:["for jewellery", "koruille", "для украшений", "для прикрас"], pencil:["for pencils", "kynille", "для карандашей", "для олівців"],
  spice:["for spices", "mausteille", "для специй", "для спецій"], phone:["for a phone", "puhelimelle", "для телефона", "для телефона"], tablet:["for a tablet", "tabletille", "для планшета", "для планшета"],
  book:["for a book", "kirjalle", "для книги", "для книги"], plate:["for a plate", "lautaselle", "для тарелки", "для тарілки"], photo:["for a photo", "kuvalle", "для фото", "для фото"],
  remote:["for remotes", "kaukosäätimille", "для пультов", "для пультів"], cards:["for cards", "korteille", "для карт", "для карт"], cutlery:["for cutlery", "aterimille", "для приборов", "для приборів"],
  cosmetics:["for cosmetics", "kosmetiikalle", "для косметики", "для косметики"], bird:["for birds", "linnuille", "для птиц", "для птахів"], cup:["for a cup", "mukille", "под кружку", "під кружку"],
  keys:["for keys", "avaimille", "для ключей", "для ключів"], money:["for money", "rahoille", "для денег", "для грошей"], sew:["for sewing", "ompelutarvikkeille", "для рукоделия", "для рукоділля"]};
const li = () => ["en", "fi", "ru", "uk"].indexOf(L());
const tx = k => (TX[L()] || TX.en)[k];
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");
const loc = o => o ? (o[L()] || o.en || "") : "";

/* ---------- markup ---------- */
host.classList.add("ds");
host.innerHTML = `<div class="ds-hd"><h2 class="ds-t"></h2><p class="ds-s"></p></div>
  <form class="ss-f ds-f" role="search" novalidate>
  <label class="ss-l" for="dsQ"></label>
  <div class="ss-box"><svg class="ss-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>
    <input id="dsQ" type="search" name="q" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="80">
    <button type="button" class="ss-x" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button type="submit" class="ds-go"></button></div></form>
  <div class="ss-try ds-try"></div>
  <p class="ds-msg" aria-live="polite"></p>
  <div class="ds-res" hidden>
    <nav class="ds-path" hidden><button type="button" class="ds-back"><span aria-hidden="true">←</span> <span></span></button><ol></ol></nav>
    <div class="ds-dirs" role="group" hidden></div>
    <div class="ds-view"><div class="ds-track" tabindex="-1"></div></div>
    <div class="ds-joy sj"><div class="sj-rail"><div class="sj-notches" aria-hidden="true"></div><button type="button" class="sj-knob" role="slider" aria-valuemin="1"></button></div></div>
    <div class="ds-acts"><button type="button" class="btn pri ds-pick"><span></span><span class="ar"></span></button><button type="button" class="btn ds-make" hidden><span></span></button><button type="button" class="lnk ds-more"></button></div>
    <p class="ss-ord ds-ord" hidden></p>
  </div>
  <div class="ds-none" hidden></div>`;
const inp = $("#dsQ"), xb = $(".ss-x"), res = $(".ds-res"), track = $(".ds-track"), msg = $(".ds-msg"), none = $(".ds-none");
const rail = $(".sj-rail"), knob = $(".sj-knob"), notches = $(".sj-notches"), joy = $(".ds-joy");
const make = document.getElementById("make"), works = document.getElementById("works");

/* the studio page around the search: the students' block waits elsewhere; the builder shows when something is opened */
const cab = document.getElementById("cab"); if(cab) cab.hidden = true;
const showMake = on => { if(make) make.classList.toggle("ds-off", !on); };
if(!/make=/.test(location.hash)) showMake(false);
document.addEventListener("click", e => { if(e.target.closest("#stWorks [data-open]")) showMake(true); }, true);
if(works){ const wl = document.getElementById("stWorks"), upd = () => { works.hidden = !wl.children.length; }; upd(); new MutationObserver(upd).observe(wl, {childList:true}); }

/* ---------- state ---------- */
let I = null, V = [], cur = 0, page = 0, run = 0, dir = "";

/* ---------- Karlo's AI designer (Karlo Core /api/design, core/design.mjs): real pictures of ten different concepts ----------
   Levels: «dir» ten ways to make the thing → «var» ten versions of the chosen way → «ref» ten refinements of the chosen
   version (again and again). Back goes one level up; the path lives in this tab (sessionStorage). «Create my own» opens the
   editor with the nearest real plywood model (the AI picture is the idea, never the cut file). No core, busy or an error →
   the workshop's own ten models, as before. */
const CORE = ((window.KD_CORES || [])[0] || "").replace(/\/+$/, "");
const AIKEY = "kd_ai_path";
let A = null;                 /* {q, lang, stack:[{level, dir, base, page, ideas, seen}]} */
const top = () => A && A.stack[A.stack.length - 1];
const aiSave = () => { try{ if(A) sessionStorage.setItem(AIKEY, JSON.stringify(A)); else sessionStorage.removeItem(AIKEY); }catch(e){} };
const aiRestore = q => { try{ const a = JSON.parse(sessionStorage.getItem(AIKEY) || "null"); return a && a.q === q && a.lang === L() && a.stack && a.stack.length ? a : null; }catch(e){ return null; } };
async function aiStart(q, r, my){
  if(!CORE) return false;
  A = aiRestore(q) || {q, lang:L(), stack:[{level:"dir", page:0, seen:[]}]};
  return aiLoad(my, r);
}
async function aiLoad(my, r){
  const t = top();
  if(t.ideas){ aiShow(my); return true; }
  msg.textContent = tx("think"); host.classList.add("ai-wait");
  let j = null, err = "";
  try{
    const res = await fetch(CORE + "/api/design/ideas", {method:"POST", headers:{"content-type":"application/json"}, signal:AbortSignal.timeout(100000),
      body:JSON.stringify({q:A.q, lang:A.lang, level:t.level, dir:t.dir, base:t.base, page:t.page, seen:t.seen})});
    j = await res.json().catch(() => null); if(!res.ok || !j || !j.ideas){ err = res.status === 429 ? "busy" : "aierr"; j = null; }
  }catch(e){ err = "aierr"; }
  host.classList.remove("ai-wait");
  if(my !== run) return true;
  if(!j){
    if(t.prev){ Object.assign(t, t.prev, {prev:null}); aiSave(); aiShow(my, true); msg.textContent = tx(err); return true; }   /* «10 more» failed: keep the ten we had */
    if(A.stack.length > 1){ A.stack.pop(); aiSave(); aiShow(my, true); msg.textContent = tx(err); return true; }
    A = null; aiSave(); if(r){ show(r, my); msg.textContent = tx(err) + " " + msg.textContent; } return !!r;
  }
  t.ideas = j.ideas; t.object = j.object; t.prev = null; aiSave(); aiShow(my);
  return true;
}
function aiChrome(){
  const t = top(), nav = $(".ds-path"); nav.hidden = !A;
  if(!A) return;
  $(".ds-back").hidden = A.stack.length < 2;
  const lv = {dir:tx("lvdir"), var:tx("lvvar"), ref:tx("lvref")};
  $("ol", nav).innerHTML = [`<li>${esc(A.q)}</li>`].concat(A.stack.slice(1).map(x => `<li>${esc((x.dir || x.base || {}).title || "")}</li>`)).join("")
    + `<li class="on">${esc(lv[t.level])}</li>`;
  $(".ds-pick span").textContent = t.level === "dir" ? tx("pdir") : tx("pvar");
  $(".ds-make").hidden = t.level === "dir";
}
function aiShow(my, keepMsg){
  const t = top(); dir = "";
  I = I || {q:A.q};
  V = t.ideas.map(x => ({ai:true, idea:x, name:{[L()]:x.title, en:x.title}, specs:[], key:"ai:" + x.id}));
  none.hidden = true; res.hidden = false; $(".ds-dirs").hidden = true; $(".ds-ord").hidden = true;
  if(!keepMsg) msg.textContent = "";
  cur = 0;
  track.innerHTML = V.map((v, i) => { const x = v.idea; return `<figure class="ds-slide ds-ai${i ? "" : " on"}" data-i="${i}">
    <div class="ds-ph"><img alt="${esc(fill(tx("aialt"), {i:i + 1, n:x.title}))}" hidden decoding="async"></div>
    <figcaption><i>${String(i + 1).padStart(2, "0")} <s>/ ${String(N()).padStart(2, "0")}</s></i><b>${esc(x.title)}</b><span>${esc(x.desc || "")}</span>${x.how ? `<span class="ds-how">${esc(x.how)}</span>` : ""}
    ${(x.features || []).length ? `<ul class="ds-feat">${x.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}</figcaption></figure>`; }).join("");
  notches.innerHTML = V.map((v, i) => `<i style="left:${pos(i) * 100}%"></i>`).join("");
  knob.setAttribute("aria-valuemax", N());
  aiChrome(); mark(); requestAnimationFrame(() => to(0, true));
  if(!calm()){ res.classList.remove("in"); void res.offsetWidth; res.classList.add("in"); }
  aiPaint(my);
}
/* the pictures: ours first; if the core is busy, the same prompt drawn by Pollinations (free, no key); else the workshop's render */
function aiPaint(my){
  const order = V.map((v, i) => i).sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur));
  order.forEach((i, n) => setTimeout(() => {
    if(my !== run) return;
    const fig = track.children[i]; if(!fig || !V[i] || !V[i].ai) return;
    const img = $("img", fig), ph = $(".ds-ph", fig), x = V[i].idea;
    let step = 0;
    img.onload = () => { img.hidden = false; ph.classList.add("on"); };
    img.onerror = async () => {
      step++;
      if(step === 1 && x.pic){ img.src = "https://image.pollinations.ai/prompt/" + encodeURIComponent(x.pic.slice(0, 900)) + "?width=768&height=768&model=flux&seed=" + (parseInt(x.id.slice(0, 6), 16) % 100000); return; }
      try{ const vv = aiVersion(x); if(vv && window.KDR && KDR.ok){ img.src = await KDR.render(vv, {w:800, h:600}); return; } }catch(e){}
      ph.classList.add("fail"); ph.dataset.msg = tx("no3d");
    };
    img.src = CORE + x.img;
  }, n * 120));
}
function aiPick(){
  const t = top(), x = V[cur] && V[cur].idea; if(!x) return;
  tick(cur, true);
  A.stack.push(t.level === "dir" ? {level:"var", dir:x, page:0, seen:[]} : {level:"ref", base:x, page:0, seen:[]});
  aiSave(); aiLoad(++run).then(() => toRes(!calm()));
}
function aiMore(){
  const t = top(); if(!t) return;
  const seen = (t.seen || []).concat((t.ideas || []).map(x => x.title)).slice(-40);
  A.stack[A.stack.length - 1] = Object.assign({}, t, {page:(t.page || 0) + 1, seen, ideas:null, prev:{page:t.page || 0, seen:t.seen, ideas:t.ideas}});
  aiSave(); aiLoad(++run).then(() => toRes(!calm()));
}
function aiBack(){ if(!A || A.stack.length < 2) return; A.stack.pop(); aiSave(); aiShow(++run); toRes(!calm()); }
/* the construction of a concept → the nearest real model of the workshop (the editor builds its parts) */
const FIG = {layers:["figure", "layers"], stand:["figure", "stand"], cross:["figure", "duo"], ribs:["figure", "layers"], panel:["figure", "panel"],
  puzzle:["figure", "panel"], ornament:["figure", "duo"], tag:["figure", "tag"]};
const FAMOF = {lamp:"lamp", box:"box", chest:"chest", car:"car", plane:"plane", house:"house", shelf:"shelf", feeder:"feeder", tray:"tray", keys:"shelf"};
function aiVersion(x){
  const e = I && I.sil && I.sil[0] && I.sil[0].e, mk = (kind, p) => { const params = Object.assign(STM.defaults(kind), p);
    return {go:"kit", kind, params, name:{en:x.title, [L()]:x.title}, specs:[], key:"kit:" + kind + JSON.stringify(params)}; };
  if(!window.STM) return null;
  if(FIG[x.con] && e && STM.KINDS.figure) return mk("figure", {type:FIG[x.con][1], H:x.con === "tag" ? 150 : x.con === "ornament" ? 100 : 160, sil:e, wood:"birch"});
  if(x.con === "plaque" && e && STM.KINDS.tray) return mk("tray", {shape:"round", W:160, layers:1, sil:e});
  if(x.con === "phone" && STM.KINDS.stand) return mk("stand", {type:"phone", style:"arch", W:90, ang:68, sil:e || ""});
  if(x.con === "frame" && STM.KINDS.stand) return mk("stand", {type:"photo", style:"window", W:130, ang:72, sil:e || ""});
  const fam = FAMOF[x.con];
  if(fam){ const v = KDV.make(Object.assign({}, I, {fam, kind:fam, obj:null, f:{}}), 0); if(v && v[0]) return v[0]; }
  const v = KDV.make(I, 0); return v && v[0] || null;
}
function aiMake(){
  const x = V[cur] && V[cur].idea; if(!x) return;
  const v = aiVersion(x); if(!v) return;
  try{ sessionStorage.setItem("kd_ai_idea", JSON.stringify({q:A.q, title:x.title, desc:x.desc, how:x.how, features:x.features, con:x.con, eng:x.eng, img:CORE + x.img, id:x.id,
    path:A.stack.map(s => ({level:s.level, title:(s.dir || s.base || {}).title || ""}))})); }catch(e){}
  const keep = V[cur]; V[cur] = v; choose(true); V[cur] = keep;
  ideaCard();
}
/* «Your idea» above the editor: the picture and words the child chose */
function ideaCard(){
  let c = document.getElementById("dsIdea"); const st = document.getElementById("stStage") || make; if(!st) return;
  let d = null; try{ d = JSON.parse(sessionStorage.getItem("kd_ai_idea") || "null"); }catch(e){}
  if(!d){ if(c) c.remove(); return; }
  if(!c){ c = document.createElement("aside"); c.id = "dsIdea"; c.className = "ds-idea"; st.parentNode.insertBefore(c, st); }
  c.innerHTML = `<img src="${esc(d.img)}" alt=""><div><small>${esc(tx("idea"))}</small><b>${esc(d.title)}</b><span>${esc(d.how || d.desc || "")}</span><em>${esc(tx("ideanote"))}</em></div>`;
}
const N = () => V.length;

function texts(){
  inp.placeholder = tx("ph"); $(".ss-l").textContent = tx("lbl"); xb.setAttribute("aria-label", tx("clr")); $(".ds-go").textContent = tx("go");
  $(".ds-try").innerHTML = `<span>${esc(tx("try"))}</span>` + tx("ex").map(q => `<button type="button" class="ss-chip" data-q="${esc(q)}">${esc(q)}</button>`).join("")
    + (make ? `<button type="button" class="ss-chip ds-all">${esc(tx("all"))}</button>` : "");
  $(".ds-pick span").textContent = tx("pick"); $(".ds-more").textContent = tx("more");
  knob.setAttribute("aria-label", tx("knob"));
  $(".ds-t").textContent = tx("ait"); $(".ds-s").textContent = tx("ais");
  $(".ds-back span:last-child").textContent = tx("back"); $(".ds-make span").textContent = tx("make");
  if(A) aiChrome();
}

/* ---------- search ---------- */
async function go(q, keepPage){
  q = (q || "").trim(); const my = ++run;
  setUrl(q);
  if(KDI.norm(q).length < 2){ A = null; aiSave(); $(".ds-path").hidden = true; res.hidden = true; none.hidden = true; msg.textContent = ""; host.classList.remove("has"); return; }
  host.classList.add("has");
  if(!keepPage){ page = 0; dir = ""; }
  msg.textContent = tx("wait");
  if(window.KDSil && KDSil.load) await KDSil.load().catch(() => {});
  const r = await KDI.parse(q);
  if(my !== run) return;
  if(!r.fam) Object.assign(r, {fam:"any", go:"mix"});   /* never «nothing»: ten things the workshop makes now, with the request engraved */
  Object.assign(r, {lang:L()});
  if(CORE && !keepPage){ I = r; if(await aiStart(q, r, my)) return; }
  A = null; show(r, my);
}
function understood(r){
  if(r.fam === "any") return fill(tx("anyl"), {q:r.q});
  const f = (FN[r.fam] || [r.fam])[li()] + (r.obj && ON[r.obj] ? " · " + ON[r.obj][li()] : "") + (r.sil && r.sil.length && r.fam !== "box" ? " · " + r.sil.slice(0, 3).map(s => s.e).join(" ") : "");
  return fill(tx("got"), {f}) + (r.by === "ai" ? ` · ${tx("aiby")}` : "");
}
function show(r, my){
  I = r; $(".ds-path").hidden = true; $(".ds-make").hidden = true; $(".ds-pick span").textContent = tx("pick");
  const dl = KDV.dirs ? KDV.dirs.list(r) : [];
  V = dl.length ? KDV.dirs.make(r, dir, page) : KDV.make(r, page);
  const dd = $(".ds-dirs"); dd.hidden = !dl.length;
  if(dl.length){
    dd.setAttribute("aria-label", tx("kinds"));
    dd.innerHTML = ["", ...dl].map(k => `<button type="button" class="ds-dir${k === dir ? " on" : ""}" data-dir="${k}" aria-pressed="${k === dir}">${esc(loc(KDV.dirs.name(k || "all")))}</button>`).join("");
    if(!V.length){ none.hidden = true; res.hidden = false; track.innerHTML = ""; notches.innerHTML = ""; msg.textContent = tx("alls"); return; }
  }
  if(!V.length){ nothing(r.q, Object.assign(r, {near:KDI.near(r.toks || [])})); return; }
  none.hidden = true; res.hidden = false;
  const od = $(".ds-ord"); od.hidden = r.fam !== "any";
  if(!od.hidden) od.innerHTML = `${esc(tx("ord"))} <button type="button" class="btn" data-order="studio-search" data-svc="${esc(r.q)}" data-svcl="${esc(fill(tx("ordn"), {q:r.q}))}">${esc(fill(tx("ordb"), {q:r.q}))}</button>`
    + (window.KDAI && KDAI.can() ? ` <button type="button" class="btn ds-aib">${esc(fill(tx("ai"), {mb:KDAI.mb()}))}</button><span class="ds-aiw" aria-live="polite"></span>` : "");
  msg.textContent = understood(r);
  cur = 0;
  track.innerHTML = V.map((v, i) => `<figure class="ds-slide${i ? "" : " on"}" data-i="${i}">
    <div class="ds-ph"><img alt="${esc(fill(tx("alt"), {i:i + 1, n:loc(v.name)}))}" hidden></div>
    <figcaption><i>${String(i + 1).padStart(2, "0")} <s>/ ${String(N()).padStart(2, "0")}</s></i><b>${esc(loc(v.name))}</b><span>${v.specs.map(s => esc(loc(s))).join(" · ")}</span>${v.dir && v.dir !== dir ? `<button type="button" class="ds-like" data-dir="${v.dir}">${esc(fill(tx("like"), {k:loc(KDV.dirs.name(v.dir))}))}</button>` : ""}</figcaption></figure>`).join("");
  notches.innerHTML = V.map((v, i) => `<i style="left:${pos(i) * 100}%"></i>`).join("");
  knob.setAttribute("aria-valuemax", N());
  mark(); requestAnimationFrame(() => to(0, true));
  if(!calm()){ res.classList.remove("in"); void res.offsetWidth; res.classList.add("in"); }
  paintAll(my);
}
async function paintAll(my){
  if(!window.KDR){ await new Promise(r => { document.addEventListener("kdr:ready", r, {once:true}); setTimeout(r, 4000); }); }
  /* the slide in view first, then the others in order */
  const order = V.map((v, i) => i).sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur));
  for(const i of order){
    if(my !== run) return;
    const fig = track.children[i]; if(!fig) continue;
    const img = $("img", fig), ph = $(".ds-ph", fig);
    if(!window.KDR || !KDR.ok){ ph.classList.add("fail"); ph.dataset.msg = tx("no3d"); continue; }
    try{
      const url = await KDR.render(V[i], {w:800, h:600});
      if(my !== run) return;
      img.src = url; img.hidden = false; ph.classList.add("on");
    }catch(e){ ph.classList.add("fail"); ph.dataset.msg = tx("no3d"); }
  }
}
function nothing(q, r){
  res.hidden = true; none.hidden = false; V = [];
  msg.textContent = "";
  const near = (r.near || []).filter(id => FN[id]);
  const ai = window.KDAI && KDAI.can();
  none.innerHTML = `<p class="ds-h"><b>${esc(fill(tx("none"), {q}))}</b></p>`
    + (near.length ? `<p class="ss-also"><span>${esc(tx("near"))}</span>${near.map(id => `<button type="button" class="ss-chip" data-q="${esc(FN[id][li()])}">${esc(FN[id][li()])}</button>`).join("")}</p>` : "")
    + (ai ? `<p class="ds-ai"><button type="button" class="btn ds-aib">${esc(fill(tx("ai"), {mb:KDAI.mb()}))}</button><span class="ds-aiw" aria-live="polite"></span></p>` : "")
    + `<p class="ss-ord">${esc(tx("ord"))} <button type="button" class="btn pri" data-order="studio-search" data-svc="${esc(q)}" data-svcl="${esc(fill(tx("ordn"), {q}))}">${esc(fill(tx("ordb"), {q}))}</button></p>`;
  if(ai && r.submit && KDAI.warm()) askAI(q);
}
async function askAI(q){
  const b = $(".ds-aib"), w = $(".ds-aiw"); if(!b) return;
  b.disabled = true; const my = run;
  try{
    const r = await KDAI.ask(q, p => { if(w) w.textContent = fill(tx("aiw"), {p}); });
    if(my !== run) return;
    if(r && r.fam && KDI.ready(r.fam)){ show(Object.assign(r, {q, lang:L(), by:"ai"}), my); return; }
    if(w) w.textContent = tx("aif");
  }catch(e){ if(w) w.textContent = tx("aif"); }
  b.disabled = false;
}

/* ---------- slider + joystick (like the home page services) ---------- */
const pos = i => N() > 1 ? .04 + .92 * i / (N() - 1) : .5;
let drag = false, quiet = false, qT = 0;
function knobAt(p){ const w = rail.clientWidth - knob.offsetWidth; knob.style.transform = `translateX(${(p - .04) / .92 * w}px)`; }
function mark(){
  $$(".ds-slide", track).forEach(b => b.classList.toggle("on", +b.dataset.i === cur));
  $$("i", notches).forEach((el, i) => el.classList.toggle("on", i === cur));
  knob.setAttribute("aria-valuenow", cur + 1); knob.setAttribute("aria-valuetext", V[cur] ? `${cur + 1} / ${N()} · ${loc(V[cur].name)}` : "");
  if(!drag) knobAt(pos(cur));
}
const slideX = i => { const s = track.children[i]; return s ? s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2 : 0; };
function to(i, instant){
  i = Math.max(0, Math.min(N() - 1, i)); const ch = i !== cur; cur = i; mark();
  quiet = true; clearTimeout(qT); qT = setTimeout(() => { quiet = false; }, instant ? 50 : 450);
  track.scrollTo({left:slideX(i), behavior:instant || calm() ? "auto" : "smooth"});
  if(ch) tick(i);
}
track.addEventListener("scroll", () => { if(quiet) return;
  let b = 0, bd = 1e9; for(let i = 0; i < N(); i++){ const d = Math.abs(slideX(i) - track.scrollLeft); if(d < bd){ bd = d; b = i; } }
  if(b !== cur){ cur = b; mark(); tick(b); }
}, {passive:true});
track.addEventListener("click", e => { const f = e.target.closest(".ds-slide"); if(f && +f.dataset.i !== cur) to(+f.dataset.i); });
function railAt(e){ const r = rail.getBoundingClientRect(), k = knob.offsetWidth;
  const p = Math.max(0, Math.min(1, (e.clientX - r.left - k / 2) / (r.width - k)));
  knobAt(.04 + .92 * p); const i = Math.round(p * (N() - 1)); if(i !== cur) to(i); }
rail.addEventListener("pointerdown", e => { if(N() < 2) return; e.preventDefault(); drag = true; rail.setPointerCapture(e.pointerId); joy.classList.add("drag"); railAt(e); });
rail.addEventListener("pointermove", e => { if(drag) railAt(e); });
const up = () => { if(!drag) return; drag = false; joy.classList.remove("drag"); knobAt(pos(cur)); };
rail.addEventListener("pointerup", up); rail.addEventListener("pointercancel", up);
knob.addEventListener("keydown", e => {
  const m = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key];
  if(m){ e.preventDefault(); to(cur + m); }
  else if(e.key === "Home"){ e.preventDefault(); to(0); } else if(e.key === "End"){ e.preventDefault(); to(N() - 1); }
  else if(e.key === "Enter"){ e.preventDefault(); choose(); }
});
let ac = null, hap = null;
function tick(i, big){
  try{ if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(C) ac = new C(); }
    if(ac){ if(ac.state !== "running") ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
      o.type = "triangle"; o.frequency.value = (big ? 330 : 520) * Math.pow(2, i / 12);
      g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(big ? .2 : .09, n + .005); g.gain.exponentialRampToValueAtTime(.0001, n + (big ? .35 : .08));
      o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + .4); }
  }catch(e){}
  try{ if(navigator.vibrate){ navigator.vibrate(big ? 30 : 10); return; }
    if(!matchMedia("(pointer:coarse)").matches) return;
    if(!hap){ hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
      hap.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0";
      hap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hap); }
    hap.click();
  }catch(e){}
}

/* ---------- «Choose this one» → the editor ---------- */
const b64 = s => { const u = new TextEncoder().encode(s); let b = ""; u.forEach(c => { b += String.fromCharCode(c); }); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
function choose(direct){
  if(A && !direct){ aiPick(); return; }
  const v = V[cur]; if(!v) return;
  tick(cur, true);
  if(v.go === "box"){
    const href = "box.html#s=" + b64(JSON.stringify({s:v.state, hide:v.hide, q:inp.value.trim(), name:loc(v.name)}));
    if(KD.leave) KD.leave(href); else location.href = href;
    return;
  }
  if(!window.STUDIO) return;
  showMake(true);
  (STUDIO.openExact || STUDIO.open)(v.kind, Object.assign({}, v.params));
  history.replaceState(history.state, "", location.pathname + location.search + "#make=" + encodeURIComponent(v.kind));
  msg.textContent = understood(I) + " · " + tx("opened");
  { const st = document.getElementById("stStage") || make, hd = document.querySelector(".hdr, header"), top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 70;   /* straight to the 3D model */
    window.scrollTo({top:Math.max(0, st.getBoundingClientRect().top + scrollY - top - 10), behavior:calm() ? "auto" : "smooth"}); }
}
$(".ds-pick").addEventListener("click", () => choose());
$(".ds-make").addEventListener("click", aiMake);
$(".ds-back").addEventListener("click", aiBack);
$(".ds-more").addEventListener("click", () => { if(A){ aiMore(); return; } page++; if(I && KDV.dirs && KDV.dirs.list(I).length){ show(Object.assign(I, {lang:L()}), ++run); toRes(!calm()); } else go(inp.value, true); });
/* a kind of thing (3D figures, wall pictures…): ten of that kind, then «10 more» of it, endlessly */
host.addEventListener("click", e => { const b = e.target.closest("[data-dir]"); if(!b || !I) return;
  dir = b.dataset.dir; page = 0; tick(0, true); show(Object.assign(I, {lang:L()}), ++run); toRes(!calm()); });

/* ---------- field, chips, URL ---------- */
function setUrl(q){
  const u = new URL(location.href);
  if(q) u.searchParams.set("q", q); else u.searchParams.delete("q");
  if(u.href !== location.href) history.replaceState(history.state, "", u);
}
inp.addEventListener("input", () => { xb.hidden = !inp.value; });
$(".ds-f").addEventListener("submit", e => { e.preventDefault(); inp.blur(); submit(inp.value); });
/* phone: the results start right under the header, so picture + joystick + «Choose» fit above the bottom dock */
function toRes(smooth, phoneOnly){
  if(res.hidden) return;
  requestAnimationFrame(() => {
    if(matchMedia("(max-width:700px)").matches){ const h = document.querySelector(".hdr, header"), top = h ? Math.max(0, h.getBoundingClientRect().bottom) : 80;
      window.scrollTo({top:Math.max(0, res.getBoundingClientRect().top + scrollY - top - 6), behavior:smooth ? "smooth" : "auto"}); }
    else if(!phoneOnly) res.scrollIntoView({behavior:smooth ? "smooth" : "auto", block:"nearest"});
  });
}
async function submit(q){
  await go(q);
  toRes(!calm());
  if(I && I.fam === "any" && window.KDAI && KDAI.can() && KDAI.warm()) askAI(q.trim());   /* the model is already in this browser: no download */
}
xb.addEventListener("click", () => { inp.value = ""; xb.hidden = true; go(""); inp.focus(); });
host.addEventListener("click", e => {
  const c = e.target.closest("[data-q]");
  if(c){ inp.value = c.dataset.q; xb.hidden = false; submit(c.dataset.q); return; }
  if(e.target.closest(".ds-all")){ showMake(true); make.scrollIntoView({behavior:calm() ? "auto" : "smooth"}); return; }
  if(e.target.closest(".ds-aib")){ askAI(inp.value.trim()); return; }
  if(e.target.closest("[data-order]")){ const v = inp.value.trim(); setTimeout(() => { const d = document.querySelector("#rq [name=desc]"); if(d && !d.value) d.value = v; }, 60); }
});
addEventListener("resize", () => { if(N()) to(cur, true); });
KD.onLang(() => { texts(); if(document.getElementById("dsIdea")) ideaCard(); if(A){ go(inp.value); return; } if(I && V.length){ const keep = cur; show(Object.assign(I, {lang:L()}), run); to(keep, true); } else if(!none.hidden) go(inp.value); });

/* ---------- start: ?q=…, old builder links #make=car&type=taxi ---------- */
texts();
const q0 = new URL(location.href).searchParams.get("q") || "";
if(q0){ inp.value = q0; xb.hidden = false; go(q0).then(() => { toRes(false, true);
  /* the page above may still settle (fonts, pictures): align again unless the person has scrolled */
  let y0 = -1; const again = () => { if(y0 < 0 || Math.abs(scrollY - y0) < 2){ toRes(false, true); requestAnimationFrame(() => requestAnimationFrame(() => { y0 = scrollY; })); } };
  requestAnimationFrame(() => requestAnimationFrame(() => { y0 = scrollY; })); [800, 2000, 4000].forEach(ms => setTimeout(again, ms)); }); }   /* a shared link: on a phone straight to the pictures */
const h = new URLSearchParams(location.hash.slice(1)), mk = h.get("make");
if(mk && window.STM && STM.KINDS[mk] && window.STUDIO){
  showMake(true);
  const K = STM.KINDS[mk], f = ["type", "style", "scene"].find(x => Array.isArray(K[x]) && K[x].includes(h.get(x)));
  if(f) STUDIO.open(mk, {[f]:h.get(f)}); else if(STUDIO.kind !== mk) STUDIO.open(mk, {});
  requestAnimationFrame(() => make.scrollIntoView());
}
window.KDS = {go, choose, get versions(){ return V; }, get cur(){ return cur; }, to};
})();
