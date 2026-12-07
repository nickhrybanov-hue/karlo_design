/* Builds seed/seed.sql: the first knowledge base of KARLO, taken only from what the website and PRICING.md say.
   Anything the site does not state is left as an explicit «no data — ask the master» item, never invented.
   Run: node seed/build-seed.mjs  (then wrangler d1 execute karlo-ai --local|--remote --file seed/seed.sql) */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, "../..");
const read = f => fs.readFileSync(path.join(site, f), "utf8");
/* the Russian text dictionary of a page script */
function ru(file){
  const s = read(file), i = s.search(/(^|[\n{,])\s*ru\s*:\s*\{/); if(i < 0) return {};
  let j = s.indexOf("{", i), d = 0, k = j, q = null, esc = false;
  for(; k < s.length; k++){ const c = s[k];
    if(q){ if(esc) esc = false; else if(c === "\\") esc = true; else if(c === q) q = null; continue; }
    if(c === '"' || c === "'" || c === "`") q = c; else if(c === "{") d++; else if(c === "}"){ d--; if(!d) break; } }
  return Function("UPD", "return (" + s.slice(j, k + 1) + ")")("");
}
const H = ru("assets/js/home.js"), M = ru("assets/js/medialab.js");
const strip = s => String(s || "").replace(/<[^>]+>/g, "");
const SITE = "https://nickhrybanov-hue.github.io/karlo_design/";
const items = [];
const add = (section, title, body, o = {}) => items.push({section, title:strip(title), body:strip(body), tags:o.tags || "", price:o.price || null, image:o.image || null, url:o.url || null, verified:o.verified === false ? 0 : 1, source:o.source || "сайт"});

/* about */
add("about", "Karlo_design — творческая студия в Тампере", [H.ab_d, H.man_d, "Направления: " + H.ab_wood + " " + H.ab_media + " " + H.ab_edu].join(" "), {tags:"о студии мастерская тампере кто вы", url:SITE + "about.html"});
add("about", "Кто такой Карло", [H.kr_d, H.kr_d2, H.kr1_d, H.kr2_d, H.kr3_d, H.kr4_d].filter(Boolean).join(" "), {tags:"карло коля грибанов основатель мастер инженер", url:SITE + "about.html"});
add("contacts", "Контакты и адрес", "Телефон и WhatsApp: +358 40 583 2066. Instagram: @karlo_design. Адрес студии: Keskustori 4, 33100 Tampere (центр Тампере). Запись на занятия — Маргарита (тот же номер).", {tags:"контакты телефон адрес whatsapp instagram где"});
add("contacts", "Часы работы", "Нет данных на сайте — уточнить у мастера.", {tags:"часы работы время открыто", verified:false});

/* production */
add("production", "Production — что делает мастерская", H.prod_d + " Услуги: " + (H.prod_l || []).join(", ") + ". " + H.prod_short, {tags:"изделия заказ лазер гравировка резка дизайн подарки конструкции прототип", url:SITE + "production.html"});
add("process", "Как проходит заказ", ["1. " + H.pw1_t + ": " + H.pw1_d, "2. " + H.pw2_t + ": " + H.pw2_d, "3. " + H.pw3_t + ": " + H.pw3_d, "4. " + H.pw4_t + ": " + H.pw4_d].join(" "), {tags:"заказ этапы макет согласование файл dxf svg порядок"});
add("technology", "Лазерная резка и гравировка", "Мастерская режет и гравирует на лазерном станке с ЧПУ в Тампере: фанера, светлое дерево (берёза), шпон ореха. Многослойные изделия (например 3 + 2 + 2 мм), объёмные буквы, подсветка, гравировка портретов, пейзажей, имён, логотипов и QR-кодов. Самая большая работа на сайте — вывеска 1702 × 641 мм. Максимальный размер рабочего поля станка на сайте не указан — уточнить у мастера.", {tags:"лазер резка гравировка станок чпу фанера шпон орех берёза слои подсветка портрет qr логотип размер"});
add("materials", "Материалы", "По сайту: фанера 2 и 3 мм (коробочки, лист 300 × 300 мм), светлое дерево — берёза (брелоки), шпон ореха (брелоки, подвески), многослойные сочетания разного шпона. Другие материалы и породы дерева — уточнить у мастера.", {tags:"материал фанера берёза орех шпон дерево толщина"});

/* constructors and prices (PRICING.md) */
add("keychain", "Брелок с именем или логотипом", H.kc_short + " " + H.pc1 + " Конструктор брелока: форма, надпись, шрифт и дерево, цена считается сразу.", {tags:"брелок брелки имя логотип конструктор подарок", price:"2 € (светлая берёза); шпон ореха +4 € (6 €)", url:SITE + "constructor.html", source:"сайт, PRICING.md"});
add("box", "Коробочка и комод с ящиками (конструктор)", "Конструктор коробочки: " + H.pc2 + " Фанера 2 или 3 мм, шиповые соединения, крышка на петлях, до 6 перегородок в каждую сторону; комод на 2–3 ящика. Стандартный максимум 280 × 280 мм (ширина × глубина), высота 25–150 мм. Спецзаказ до 290 × 400 мм — цена отдельно.", {tags:"коробочка коробка шкатулка комод ящики перегородки конструктор", price:"Материал: 2 € за каждый лист фанеры 300 × 300 мм. Цена работы пока не назначена — окончательную цену подтверждает мастер.", url:SITE + "box.html", source:"сайт, PRICING.md"});
add("prices", "Цены на другие изделия", "Кроме брелоков и материала коробочек, цен на сайте нет. Цена индивидуального изделия зависит от размера, материала и сложности; её называет мастер после согласования макета.", {tags:"цена стоимость сколько стоит прайс"});
add("payment", "Оплата", "Сейчас оплата через MobilePay по номеру заказа; способ и реквизиты сообщает мастер при подтверждении заказа.", {tags:"оплата mobilepay платить", source:"PRICING.md"});
add("delivery", "Сроки изготовления", "Нет данных на сайте — срок называет мастер после согласования макета.", {tags:"срок сроки когда готово сколько делать", verified:false});
add("delivery", "Доставка и получение", "На сайте: «отдаём или отправляем». Условия и стоимость доставки — уточнить у мастера. Забрать можно в студии на Keskustori 4, Тампере.", {tags:"доставка отправка получение забрать почта"});

/* works from production.html (title, description, picture) */
const prod = read("production.html");
const figs = [...prod.matchAll(/<figure class="work">([\s\S]*?)<\/figure>/g)].map(m => m[1]);
for(const f of figs){
  const tk = (f.match(/data-i18n="(w\d+)_t"/) || [])[1]; if(!tk) continue;
  const img = (f.match(/<img src="([^"]+)"/) || f.match(/poster="([^"]+)"/) || [])[1] || null;
  const cat = (f.match(/data-i18n="(c_\w+)"/) || [])[1];
  add("works", H[tk + "_t"], H[tk + "_d"] + (cat ? " Категория: " + H[cat] + "." : ""), {tags:"работа пример портфолио " + (H[cat] || "") + " " + H[tk + "_t"], image:img ? SITE + img : null, url:SITE + "production.html"});
}

/* workshop */
add("workshop", "Workshop — мастер-классы для детей", [H.ws_d, H.ws_short, H.ws_hook, "Каждое занятие — новое изделие."].join(" "), {tags:"мастер-класс мастер класс workshop дети занятия обучение", url:SITE + "workshop.html"});
for(let i = 1; i <= 7; i++) if(H["fq" + i + "_q"]) add("workshop", H["fq" + i + "_q"], H["fq" + i + "_a"] + (i === 7 ? " Кнопка «Записаться» на странице Workshop, или написать в WhatsApp." : ""), {tags:"мастер-класс вопрос " + H["fq" + i + "_q"]});
add("workshop", "Звёздная мотивация", [H.st_d, H.st1_d, H.st2_d, H.st3_d, "Финал: " + H.st_p1 + " " + H.st_p1d + "; " + H.st_p2 + " " + H.st_p2d + "; " + H.st_p3 + " " + H.st_p3d + "."].join(" "), {tags:"звёзды медальон мотивация кубок подарки уровень"});
add("workshop", "Подарок новому ученику", "Каждый новый ученик получает в подарок именную ручку из натурального бамбука.", {tags:"ручка подарок новичок бамбук"});
add("workshop", "Как записаться на занятие", [H.s1_d, H.s2_d, H.s3_d].map(strip).join(" "), {tags:"записаться запись расписание маргарита"});

/* media lab */
add("medialab", "Karlo Media Lab — киностудия", [M.lead, M.concept_d, "Шаги занятия: " + [M.s1_t, M.s2_t, M.s3_t, strip(M.s4_t)].join(" → ") + ".", "Проекты: «" + M.pr1_t + "» — " + M.pr1_d + " «" + M.pr2_t + "» — " + M.pr2_d].join(" "), {tags:"media lab медиа кино фильм съёмка монтаж сценарий видео", url:SITE + "medialab.html"});

const q = v => v == null ? "NULL" : "'" + String(v).replace(/'/g, "''") + "'";
const now = Date.now();
const sql = ["DELETE FROM kb_items WHERE source LIKE 'сайт%' OR source = 'PRICING.md';"].concat(items.map(it =>
  `INSERT INTO kb_items(section,title,body,tags,price,image,url,verified,published,source,updated) VALUES (${q(it.section)},${q(it.title)},${q(it.body)},${q(it.tags)},${q(it.price)},${q(it.image)},${q(it.url)},${it.verified},1,${q(it.source)},${now});`));
fs.writeFileSync(path.join(here, "seed.sql"), sql.join("\n") + "\n");
console.log("seed.sql:", items.length, "items");
