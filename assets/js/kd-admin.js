/* Karlo_design — «Карло админ» (master.html): the master's management page, three of its six blocks are drawn here.
   - «Обзор»     (#overview): figures from Karlo Core (students, works, stars, orders by state, servers), recent activity, launch countdown.
   - «Настройки» (#settings): every setting of the site, grouped by function, drawn as pictures (chips, swatches, big numbers);
                  prices are saved here (Karlo Core); technical ones carry a 🔒 and are only shown — no links to code or GitHub (owner).
   - «Инструменты» (#tools): links to every working page and service of the master.
   «Заказы» (kd-orders.js), «Ученики» (master.js) and «Лаборатория» (kd-master-ai.js) are unchanged. Tabs: kd-master-tabs.js.
   Texts are for the master: Russian only. Shown only to KDC.admin (the server checks every call again). */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), H = document.documentElement;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const ms = v => { if(!v) return 0; const n = typeof v === "number" ? v : Date.parse(v); return isFinite(n) ? n : 0; };
const day = v => ms(v) ? new Date(ms(v)).toLocaleDateString("ru-RU", {day:"numeric", month:"long", year:"numeric", timeZone:"Europe/Helsinki"}) : "—";
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
const CFG = () => window.KD_STUDENT_CFG || {};
const admin = () => !!(window.KDC && KDC.user && KDC.admin);
const CAL = "0f0f31adc5e864fcb9923b02bdfb8ce67e323be019e98346bc946d827a4d1aee@group.calendar.google.com";

/* ---------- ОБЗОР ---------- */
let data = null, loading = null;
async function load(force){
  if(loading && !force) return loading;
  loading = (async () => {
    const S = KDC.student, [st, ord, cores, vis, sco, pho, grd] = await Promise.all([
      S.all().catch(e => ({err:e})), S.orders ? S.orders().catch(e => ({err:e})) : null, S.cores ? S.cores().catch(() => []) : [], KDC.visits ? KDC.visits(7).catch(() => null) : null, KDC.scout ? KDC.scout.read().catch(() => null) : null, KDC.photo ? KDC.photo.read().catch(() => null) : null, KDC.guard ? KDC.guard.read().catch(() => null) : null]);
    data = {st, ord, cores, vis, sco, pho, grd, at:Date.now()}; return data;
  })();
  return loading;
}
function daysTo(iso){ const d = Math.ceil((ms(iso) - Date.now()) / 864e5); return isFinite(d) ? d : null; }
function tile(n, label, sub, href){
  const inner = `<b>${esc(n)}</b><span>${esc(label)}</span>${sub ? `<small>${esc(sub)}</small>` : ""}`;
  return href ? `<a class="ka-tile" href="${href}">${inner}</a>` : `<div class="ka-tile">${inner}</div>`;
}
function drawOverview(){
  const box = $("#kaOvw"); if(!box) return;
  const who = (KDC.user && KDC.user.name) || "мастер", L = CFG().launch, dl = daysTo(L);
  const head = `<div class="ka-hello"><p>Здравствуйте, <b>${esc(who)}</b>. Сегодня ${esc(day(Date.now()))}</p>
    <button type="button" class="ka-ib" data-ka="reload" title="Обновить" aria-label="Обновить"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button></div>`;
  if(!data){ box.innerHTML = head + `<p class="ka-note">Загружаю данные мастерской…</p>`; return; }
  const {st, ord, cores, vis, sco, pho, grd} = data, SI = sco && sco.rep ? sco.rep.ideas.filter(x => !sco.used.includes(x.id)).length : null, V = vis && vis.days && vis.days[vis.today];
  const list = Array.isArray(st) ? st : [], W = list.flatMap(s => Array.isArray(s.works) ? s.works : []);
  const stars = list.reduce((a, s) => a + (Array.isArray(s.stars) ? s.stars.length : 0), 0);
  const week = Date.now() - 7 * 864e5, fresh = list.filter(s => ms(s.created || s.createdAt) > week).length;
  const done = W.filter(w => w.status === "done").length;
  const OW = ord && !ord.err ? (ord.works || []).filter(w => w.status !== "parent" || (w.order && w.order.at) || (window.KDC && KDC.user && KDC.user.uid === w.uid)) : null,   /* paid ones only, as in kd-orders.js */
    stOf = w => (w.order || {}).state || "new";
  const cnt = k => OW ? OW.filter(w => w.status !== "done" && stOf(w) === k).length : "—";
  const tiles = [
    tile(V ? V.people : "—", V ? plural(V.people, "человек сегодня на сайте", "человека сегодня на сайте", "человек сегодня на сайте") : "посещения не загрузились", V ? `сейчас: ${vis.now} · открыть статистику` : "откройте «Посещения»", "#visits"),
    tile(SI === null ? "…" : SI, SI === null ? "разведчик трендов работает" : plural(SI, "идея недели ждёт", "идеи недели ждут", "идей недели ждут"), SI === null ? "первые идеи скоро будут здесь" : "открыть разведчика трендов", "#scout"),
    ...(grd && !grd.on ? [tile("🔐", "вход только по паролю", "включить вторую проверку", "#safe")] : []),
    ...(pho && pho.drafts.length ? [tile(pho.drafts.length, "фото ждут проверки", "открыть фото-агента", "#photos")] : []),
    tile(list.length, plural(list.length, "ученик", "ученика", "учеников"), fresh ? `новых за неделю: ${fresh}` : "новых за неделю нет", "#students"),
    tile(W.length, plural(W.length, "работа", "работы", "работ"), `готово: ${done}`, "#students"),
    tile(stars, plural(stars, "звезда", "звезды", "звёзд"), "выдано ученикам", "#students"),
    tile(cnt("new"), "новых заказов", OW ? `к резке: ${cnt("ready")} · отправлено: ${OW.filter(w => stOf(w) === "sent").length}` : "заказы не загрузились", "#orders"),
    tile(dl === null ? "—" : dl > 0 ? dl : "✓", dl > 0 ? plural(dl, "день до запуска", "дня до запуска", "дней до запуска") : "«Моя мастерская» открыта", day(L), "#settings")
  ].join("");
  const err = st && st.err ? `<p class="ka-note bad">Список учеников не загрузился: ${esc(st.err.message || st.err)}. Проверьте сервер ниже и нажмите «Обновить».</p>` : "";
  const lastOf = s => Math.max(ms(s.created || s.createdAt), ...(s.stars || []).map(x => ms(x.at)), ...(s.works || []).map(w => Math.max(ms(w.created), ms(w.done))));
  const recent = [...list].sort((a, b) => lastOf(b) - lastOf(a)).slice(0, 6);
  const name = s => [s.first, s.last].filter(Boolean).join(" ") || "Без имени";
  const act = recent.length ? `<ol class="ka-act">${recent.map(s => `<li><a href="#u=${encodeURIComponent(s.uid || s.id)}"><b>${esc(name(s))}</b><span>работ: ${(s.works || []).length} · ★ ${(s.stars || []).length}</span><small>${esc(day(lastOf(s)))}</small></a></li>`).join("")}</ol>`
    : `<p class="ka-note">Пока нет учеников.</p>`;
  const srv = (cores || []).length ? `<ul class="ka-srv">${cores.map(c => `<li class="${c.up ? "up" : "down"}"><i aria-hidden="true"></i><span>${esc(c.url.replace(/^https?:\/\//, ""))}</span><small>${c.up ? "работает" : "не отвечает"}</small></li>`).join("")}</ul>` : `<p class="ka-note">Сервер не настроен.</p>`;
  box.innerHTML = head + err + `<div class="ka-tiles">${tiles}</div>
    <div class="ka-cols">
      <div class="ka-card"><h3>Недавняя активность</h3>${act}<a class="lnk" href="#students">Все ученики →</a></div>
      <div class="ka-card"><h3>Быстрые действия</h3><div class="ka-quick">
        <a class="btn pri" href="#orders"><span>📦 Заказы мастерской</span><span class="ar"></span></a>
        <a class="btn" href="#lab"><span>🧪 Лаборатория</span></a>
        <a class="btn" href="#settings"><span>⚙ Настройки сайта</span></a>
        <a class="btn" href="studio.html" target="_blank" rel="noopener"><span>👀 Мастерская глазами ребёнка</span></a></div>
        <h3>Серверы Karlo Core</h3>${srv}<p class="ka-note">Данные обновлены: ${esc(new Date(data.at).toLocaleTimeString("ru-RU", {hour:"2-digit", minute:"2-digit"}))}</p></div>
    </div>`;
}
async function openOverview(force){
  if(!admin()) return;
  if(!data || force){ data = force ? null : data; drawOverview(); await load(force); }
  drawOverview();
}

/* ---------- НАСТРОЙКИ ---------- */
/* a row: label, the value drawn as a picture (chips, swatches, big numbers), a short note; «lock» = a technical setting
   that is only shown here (the owner: no links to code or GitHub in his panel) */
function row(label, value, note, lock){
  return `<div class="ka-row"><dt>${esc(label)}</dt><dd><span class="ka-v">${value}</span>${note ? `<small>${note}</small>` : ""}</dd>${lock ? `<span class="ka-lock" title="Техническая настройка — меняется по вашей просьбе">🔒</span>` : "<span></span>"}</div>`;
}
const chip = (t, cls) => `<span class="ka-chip${cls ? " " + cls : ""}">${t}</span>`;
const big = (n, unit) => `<span class="ka-big"><b>${esc(n)}</b>${unit ? `<i>${esc(unit)}</i>` : ""}</span>`;
function block(icon, title, desc, rows, id){
  return `<section class="ka-blk"${id ? ` id="${id}"` : ""}><header><span class="ka-ico" aria-hidden="true">${icon}</span><div><h3>${esc(title)}</h3><p>${desc}</p></div></header><dl>${rows.join("")}</dl></section>`;
}
function drawSettings(){
  const box = $("#kaSet"); if(!box || box.dataset.done) return;
  const C = CFG(), P = C.price || {}, cur = P.currency || "€", L = C.launch, dl = daysTo(L);
  const cores = window.KD_CORES || [], mail = window.KD_MAIL_ENDPOINT;
  const ok = t => chip("● " + t, "ok"), off = t => chip("● " + t, "off");
  const blocks = [
    block("🚀", "Запуск «Моей мастерской»", "До этой даты новые ученики только смотрят кабинет; сервер не даёт ничего менять.", [
      row("Дата запуска", `${big(day(L))}${dl > 0 ? chip(`через ${dl} ${plural(dl, "день", "дня", "дней")}`, "gold") : ok("уже открыта")}`, "одна дата для сайта, сервера и писем", true)]),
    block("💶", "Цены", "Меняются прямо здесь: «Сохранить цены» — и сайт берёт новые. Посетители цен пока не видят.", [
      row("Цены занятия и листов", `<form class="ka-price" id="kaPrice" novalidate>
        <label>Занятие (с одним листом), ${esc(cur)}<input name="base" type="number" min="0" max="999" step="0.5" inputmode="decimal" value="${esc(P.base ?? "")}"></label>
        <label>Доп. лист 300×300, ${esc(cur)}<input name="sheet" type="number" min="0" max="999" step="0.1" inputmode="decimal" value="${esc(P.sheet ?? "")}"></label>
        <button class="btn pri" type="submit"><span>Сохранить цены</span></button></form>`, "хранятся на нашем сервере"),
      row("Показ цен посетителям", off("скрыты"), "включу, когда скажете", true)]),
    block("🏅", "Медальоны и звёзды", "Сколько звёзд (готовых работ) нужно для каждого медальона.", [
      row("Уровни", `<span class="ka-lv">${(C.levels || []).map(l => `<span><i style="background:${esc(l.base)}"></i>${esc(l.id)} · ${esc(l.stars)}★</span>`).join("")}</span>`, "", true),
      row("Звёзды ученика", `<a class="btn" href="#students"><span>👧 Открыть учеников</span></a>`, "+★ / −★ / «поставить N звёзд» на карточке ученика")]),
    block("🪵", "Материал и листы", "Правила резки для всех конструкторов.", [
      row("Фанера", `${chip("🌳 берёза", "gold")}${big("3", "мм")}`, "толщину заказа меняете в «Заказах»", true),
      row("Лист", big("300 × 300", "мм"), "", true),
      row("Самая маленькая деталь", big("4", "мм"), "", true)]),
    block("📞", "Контакты", "Один номер на весь сайт.", [
      row("Телефон / WhatsApp", `<a class="btn" href="https://wa.me/358415778406" target="_blank" rel="noopener"><span>💬 +358 41 577 8406</span></a>`, "в шапке каждой страницы", true),
      row("Instagram", `<a class="btn" href="https://www.instagram.com/karlo_design/" target="_blank" rel="noopener"><span>📷 @karlo_design</span></a>`, "", true),
      row("Адрес", chip("📍 Keskustori 4, Tampere"), "", true)]),
    block("📅", "Расписание", "Занятия берутся из Google Календаря «Karlo Schedule» (время Хельсинки).", [
      row("Календарь", `<a class="btn" href="https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CAL)}&ctz=Europe%2FHelsinki" target="_blank" rel="noopener"><span>📅 Открыть календарь</span></a>`, ""),
      row("Длительность", `${chip("🎬 Media Lab · 1,5 ч")}${chip("🪚 Workshop · 2 ч")}`, "", true)]),
    block("🖥", "Сервер и почта", "Наш сервер Karlo Core хранит учеников, работы, звёзды и настройки сайта.", [
      row("Сервер", cores.length ? ok("подключён") : off("не подключён"), "работает ли он сейчас — в «Обзоре»", true),
      row("Письма ученикам", mail ? ok("подключены") : off("не подключены"), "", true)]),
    block("🔐", "Доступ мастера", "Права мастера есть только у вашего телефона или почты.", [
      row("Мастер", chip("👑 " + esc((KDC.user && KDC.user.name) || "вы"), "gold"), "добавить второго мастера — по вашей просьбе", true)]),
    block("🌐", "Языки", "Каждый текст сайта — на всех четырёх языках.", [
      row("Языки", ["🇬🇧 English · основной", "🇫🇮 Suomi", "🇷🇺 Русский", "🇺🇦 Українська"].map(x => chip(x)).join(""), "тексты меняете в «Страницах»", true)])
  ];
  box.innerHTML = `<p class="ka-note ka-how"><b>Как менять.</b> Тексты, фото и порядок блоков — в разделе <a class="lnk" href="#pages">«Страницы»</a>, цены — прямо здесь. Настройки с замком 🔒 — технические: здесь они только показаны, меняются по вашей просьбе.</p>
    <div class="ka-blks">${blocks.join("")}</div>`;
  box.dataset.done = "1";
  if(window.KDAdminLevels) KDAdminLevels.mount(box);   /* «Изделия и уровни» (kd-admin-levels.js) */
}

/* ---------- ИНСТРУМЕНТЫ ---------- */
function drawTools(){
  const box = $("#kaTools"); if(!box || box.dataset.done) return;
  const g = (title, items) => `<section class="ka-tg"><h3>${esc(title)}</h3><div class="ka-tools">${items.map(([i, n, d, href, ext]) =>
    `<a class="ka-tool" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}><span class="ka-ico" aria-hidden="true">${i}</span><b>${esc(n)}</b><small>${esc(d)}</small></a>`).join("")}</div></section>`;
  box.innerHTML = [
    g("Мастерская", [
      ["🧪", "Лаборатория отдельно", "ИИ-поиск и все конструкторы на весь экран", "lab.html"],
      ["📐", "Инженерия фанеры", "соединения, гибка, калибровка лазера", "engineering.html"],
      ["👀", "«Моя мастерская»", "страница учеников — как её видит ребёнок", "studio.html", 1],
      ["🖼", "Галерея моделей", "4 вида каждой модели", "tests/gallery.html", 1],
      ["📷", "Фото изделия", "фото-движок: проверка скорости", "tests/photo.html", 1]]),
    g("Конструкторы сайта", [
      ["📦", "Коробка", "конструктор коробок", "box.html", 1],
      ["🔑", "Брелок", "конструктор брелоков", "constructor.html", 1],
      ["🗝", "Ключница", "конструктор ключниц", "keyholder.html", 1],
      ["✨", "«Я творец»", "все конструкторы для посетителей", "creator.html", 1]]),
    g("Клиенты и игра", [
      ["🎮", "Игра и сертификаты", "игроки, коды скидок, заказы магазина", "admin.html"],
      ["📅", "Календарь занятий", "Google Календарь «Karlo Schedule»", `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CAL)}&ctz=Europe%2FHelsinki`, 1],
      ["💬", "WhatsApp", "+358 41 577 8406", "https://wa.me/358415778406", 1]])
  ].join("");
  box.dataset.done = "1";
}

/* prices: saved on Karlo Core (key «price»), the site reads them (kd-student-config.js) */
document.addEventListener("submit", async e => {
  const f = e.target.closest("#kaPrice"); if(!f) return; e.preventDefault();
  const base = Math.round(+f.base.value * 100) / 100, sheet = Math.round(+f.sheet.value * 100) / 100, b = f.querySelector("button");
  if(!(f.base.value !== "" && base >= 0 && base < 1000 && f.sheet.value !== "" && sheet >= 0 && sheet < 1000)){ alert("Впишите цены числами от 0 до 999."); return; }
  b.disabled = true;
  try{
    await KDC.site.set([{k:"price", v:{base, sheet}}]);
    Object.assign((window.KD_STUDENT_CFG || {}).price || {}, {base, sheet});
    try{ const c = JSON.parse(localStorage.getItem("kd_site_v1") || "{}"), s = c.site || {}; s.price = {base, sheet}; localStorage.setItem("kd_site_v1", JSON.stringify({at:Date.now(), site:s})); }catch(err){}
    b.firstElementChild.textContent = "Сохранено ✓"; setTimeout(() => { b.firstElementChild.textContent = "Сохранить цены"; }, 2500);
  }catch(err){ alert("Цены не сохранились: " + (err.message || err)); }
  b.disabled = false;
});

/* ---------- tabs ---------- */
function onTab(t){
  const ok = admin();
  ["kaOverview", "kaVisits", "kaScout", "kaPhotos", "kaSafe", "kaSettings", "kaToolsSec", "kaCheck", "kaHelpers"].forEach(id => { const el = document.getElementById(id); if(el) el.hidden = !ok; });
  if(!ok) return;
  if(t === "overview") openOverview();
  if(t === "settings") drawSettings();
  if(t === "tools") drawTools();
}
const cur = () => ["overview", "settings", "tools"].find(t => H.classList.contains("mt-" + t)) || "";
document.addEventListener("mt:tab", e => onTab(e.detail));
document.addEventListener("kdc:change", () => { if(!admin()) data = null; onTab(cur()); });
document.addEventListener("click", e => {
  if(e.target.closest("[data-ka=reload]")){ loading = null; openOverview(true); }
});
})();
