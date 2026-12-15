/* Karlo_design — «Карло админ» (master.html): the master's management page, three of its six blocks are drawn here.
   - «Обзор»     (#overview): figures from Karlo Core (students, works, stars, orders by state, servers), recent activity, launch countdown.
   - «Настройки» (#settings): every setting of the site, grouped by function, with its current value read from the site's own config
                  (KD_STUDENT_CFG, KD_CORES, …) and the file it lives in; «Изменить» opens that file in GitHub's editor
                  (commit → GitHub Pages republishes in 1–2 minutes). Honest: the settings are not stored on the server yet.
   - «Инструменты» (#tools): links to every working page and service of the master.
   «Заказы» (kd-orders.js), «Ученики» (master.js) and «Лаборатория» (kd-master-ai.js) are unchanged. Tabs: kd-master-tabs.js.
   Texts are for the master: Russian only. Shown only to KDC.admin (the server checks every call again). */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), H = document.documentElement;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const REPO = "https://github.com/nickhrybanov-hue/karlo_design", EDIT = f => REPO + "/edit/main/" + f, VIEW = f => REPO + "/blob/main/" + f;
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
    const S = KDC.student, [st, ord, cores] = await Promise.all([
      S.all().catch(e => ({err:e})), S.orders ? S.orders().catch(e => ({err:e})) : null, S.cores ? S.cores().catch(() => []) : []]);
    data = {st, ord, cores, at:Date.now()}; return data;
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
  const {st, ord, cores} = data;
  const list = Array.isArray(st) ? st : [], W = list.flatMap(s => Array.isArray(s.works) ? s.works : []);
  const stars = list.reduce((a, s) => a + (Array.isArray(s.stars) ? s.stars.length : 0), 0);
  const week = Date.now() - 7 * 864e5, fresh = list.filter(s => ms(s.created || s.createdAt) > week).length;
  const done = W.filter(w => w.status === "done").length;
  const OW = ord && !ord.err ? (ord.works || []) : null, stOf = w => (w.order || {}).state || "new";
  const cnt = k => OW ? OW.filter(w => w.status !== "done" && stOf(w) === k).length : "—";
  const tiles = [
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
function row(label, value, file, note){
  return `<div class="ka-row"><dt>${esc(label)}</dt><dd><span class="ka-v">${value}</span>${note ? `<small>${note}</small>` : ""}</dd>${file ? `<a class="ka-edit" href="${EDIT(file)}" target="_blank" rel="noopener" title="Открыть ${esc(file)} в редакторе GitHub">Изменить</a>` : "<span></span>"}</div>`;
}
const code = f => `<code>${esc(f)}</code>`;
function block(icon, title, desc, rows, id){
  return `<section class="ka-blk"${id ? ` id="${id}"` : ""}><header><span class="ka-ico" aria-hidden="true">${icon}</span><div><h3>${esc(title)}</h3><p>${desc}</p></div></header><dl>${rows.join("")}</dl></section>`;
}
function drawSettings(){
  const box = $("#kaSet"); if(!box || box.dataset.done) return;
  const C = CFG(), P = C.price || {}, cur = P.currency || "€", L = C.launch, dl = daysTo(L);
  const cores = window.KD_CORES || [], mail = window.KD_MAIL_ENDPOINT;
  const kids = [["🚗", "Машинка"], ["🏍", "Мотоцикл"], ["🚲", "Велосипед"], ["✈️", "Самолёт"], ["🏠", "Домик"], ["📦", "Коробка"]];
  const blocks = [
    block("🚀", "Запуск «Моей мастерской»", "До этой даты новые ученики только смотрят кабинет; сервер не даёт ничего менять.", [
      row("Дата запуска", `<b>${esc(day(L))}</b>${dl > 0 ? ` · через ${dl} ${plural(dl, "день", "дня", "дней")}` : " · уже открыта"}`, "assets/js/kd-student-config.js", `поле ${code("launch")}`),
      row("Та же дата на сервере", "Karlo Core", "core/app.mjs", `${code("LAUNCH")} — меняйте вместе с первой`),
      row("Та же дата в письмах", "Apps Script", "apps-script/Code.gs", `${code("LAUNCH_AT")} — после правки перевыпустите скрипт вручную`)]),
    block("💶", "Цены", "Меняются прямо здесь: «Сохранить цены» — и сайт берёт новые. Посетители цен пока не видят.", [
      row("Цены занятия и листов", `<form class="ka-price" id="kaPrice" novalidate>
        <label>Занятие (с одним листом), ${esc(cur)}<input name="base" type="number" min="0" max="999" step="0.5" inputmode="decimal" value="${esc(P.base ?? "")}"></label>
        <label>Доп. лист 300×300, ${esc(cur)}<input name="sheet" type="number" min="0" max="999" step="0.1" inputmode="decimal" value="${esc(P.sheet ?? "")}"></label>
        <button class="btn pri" type="submit"><span>Сохранить цены</span></button></form>`, "", `хранятся на сервере Karlo Core; без сохранения действуют числа из ${code("kd-student-config.js")}`),
      row("Цены в письмах мастеру", "Apps Script", "apps-script/Code.gs", `${code("CLASS_PRICE")} / ${code("SHEET_PRICE")} — свои числа, после правки перевыпустите скрипт`),
      row("Показ цен на сайте", `<b>скрыты</b>`, "assets/js/studio.js", `${code("SHOW_PRICES")} в studio.js и блок в конце ${code("site.css")}`)]),
    block("🏅", "Медальоны и звёзды", "Сколько звёзд (готовых работ) нужно для каждого медальона.", [
      row("Уровни", `<span class="ka-lv">${(C.levels || []).map(l => `<span><i style="background:${esc(l.base)}"></i>${esc(l.id)} · ${esc(l.stars)}★</span>`).join("")}</span>`, "assets/js/kd-student-config.js", `список ${code("levels")}`),
      row("Звёзды ученика", "вручную на карточке ученика", "", `<a class="lnk" href="#students">Ученики →</a> +★ / −★ / «поставить N звёзд»`)]),
    block("🧩", "Конструкторы для детей", "Что ребёнок может собрать в «Моей мастерской». Новые — только по вашему решению.", [
      row("Сейчас", `<span class="ka-kids">${kids.map(([i, n]) => `<span>${i} ${esc(n)}</span>`).join("")}</span>`, "assets/js/kd-student-make.js", `список ${code("KIDS")}`),
      row("Только у вас (лаборатория)", "танки, ночники, динозавры, деревья, ИИ-поиск", "", `<a class="lnk" href="#lab">Лаборатория →</a>`)]),
    block("🪵", "Материал и листы", "Правила резки для всех конструкторов.", [
      row("Фанера", "<b>берёза, 3 мм</b>", "", "без выбора толщины у детей; толщину заказа меняете в «Заказах»"),
      row("Лист", "<b>300 × 300 мм</b>", "assets/js/studio.js", `${code("SHEET_W")} / ${code("SHEET_H")}`),
      row("Самая маленькая деталь", "<b>4 мм</b>", "assets/js/studio.js", code("MIN_PART"))]),
    block("📞", "Контакты", "Один номер на весь сайт.", [
      row("Телефон / WhatsApp", `<a class="lnk" href="https://wa.me/358415778406" target="_blank" rel="noopener">+358 41 577 8406</a>`, "assets/js/site.js", "также в шапке каждой страницы"),
      row("Instagram", `<a class="lnk" href="https://www.instagram.com/karlo_design/" target="_blank" rel="noopener">@karlo_design</a>`, "", ""),
      row("Адрес", "Keskustori 4, Tampere", "", "")]),
    block("📅", "Расписание", "Занятия берутся из Google Календаря «Karlo Schedule» (Хельсинки).", [
      row("Календарь", `<a class="lnk" href="https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CAL)}&ctz=Europe%2FHelsinki" target="_blank" rel="noopener">открыть календарь →</a>`, "assets/js/home.js", code("CAL_ID")),
      row("Длительность", "Media Lab 1,5 ч · Workshop 2 ч", "", "")]),
    block("🖥", "Сервер и почта", "Наш сервер Karlo Core хранит учеников, работы и звёзды.", [
      row("Адреса сервера", cores.length ? cores.map(u => code(u)).join(" ") : "<b>не подключён</b>", "assets/js/core-config.js", code("KD_CORES")),
      row("Письма ученикам", mail ? "<b>подключены</b> (Apps Script)" : "<b>не подключены</b>", "assets/js/core-config.js", code("KD_MAIL_ENDPOINT")),
      row("Инструкция", `<a class="lnk" href="${VIEW("docs/karlo-core-setup.md")}" target="_blank" rel="noopener">как запустить сервер →</a>`, "", "")]),
    block("🔐", "Доступ мастера", "Права мастера получает только телефон или почта из настройки KARLO_ADMINS.", [
      row("Кто мастер", `<a class="lnk" href="${REPO}/settings/variables/actions" target="_blank" rel="noopener">переменная KARLO_ADMINS →</a>`, "", "после правки запустите «Karlo Core deploy»"),
      row("Запуск обновления сервера", `<a class="lnk" href="${REPO}/actions" target="_blank" rel="noopener">GitHub Actions →</a>`, "", "")]),
    block("🌐", "Языки", "Каждый текст сайта — на всех четырёх языках.", [
      row("Языки", "English (основной) · Suomi · Русский · Українська", "assets/js/site.js", code("LANGS"))])
  ];
  box.innerHTML = `<p class="ka-note ka-how"><b>Как менять.</b> Тексты, фото и порядок блоков на страницах — в разделе <a class="lnk" href="#pages">«Страницы»</a>, цены — прямо здесь. Остальное хранится в файлах сайта: «Изменить» открывает нужный файл на GitHub → поправьте значение → зелёная кнопка «Commit changes» → через 1–2 минуты сайт обновится сам.</p>
    <div class="ka-blks">${blocks.join("")}</div>`;
  box.dataset.done = "1";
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
      ["📦", "Коробка", "box.html", "box.html", 1],
      ["🔑", "Брелок", "constructor.html", "constructor.html", 1],
      ["🗝", "Ключница", "keyholder.html", "keyholder.html", 1],
      ["✨", "«Я творец»", "все конструкторы для посетителей", "creator.html", 1]]),
    g("Клиенты и игра", [
      ["🎮", "Игра и сертификаты", "старая админка: игроки, коды скидок, заказы магазина", "admin.html"],
      ["📅", "Календарь занятий", "Google Календарь «Karlo Schedule»", `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(CAL)}&ctz=Europe%2FHelsinki`, 1],
      ["💬", "WhatsApp", "+358 41 577 8406", "https://wa.me/358415778406", 1]]),
    g("Сайт и сервер", [
      ["🗂", "Код сайта", "репозиторий на GitHub", REPO, 1],
      ["🚀", "Обновления", "GitHub Actions: деплой сервера и проверки", REPO + "/actions", 1],
      ["🔐", "Переменные", "KARLO_ADMINS и другие настройки сервера", REPO + "/settings/variables/actions", 1],
      ["📘", "Инструкция сервера", "docs/karlo-core-setup.md", VIEW("docs/karlo-core-setup.md"), 1]])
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
  ["kaOverview", "kaSettings", "kaToolsSec"].forEach(id => { const el = document.getElementById(id); if(el) el.hidden = !ok; });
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
