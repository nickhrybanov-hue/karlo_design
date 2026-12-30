/* Karlo_design — shared behaviour for every page:
   i18n core (EN/FI/RU/UA, remembered across pages), header & full-screen menu, page transitions,
   loader, text / image reveals, manifesto scrub, parallax, magnetic buttons, hero dust,
   marquee, booking form (WhatsApp / SMS). No frameworks. */
/* offices and schools: browsers with the memory switched off (reading localStorage throws) or older ones without
   AbortSignal.timeout — the site must still open and sign in there. First script of every page. */
["localStorage", "sessionStorage"].forEach(n => { try{ window[n].getItem("kd"); }catch(e){
  const m = new Map(), box = {getItem:k => m.has(String(k)) ? m.get(String(k)) : null, setItem:(k, v) => { m.set(String(k), String(v)); }, removeItem:k => { m.delete(String(k)); }, clear:() => m.clear(), key:i => [...m.keys()][i] || null, get length(){ return m.size; }};
  try{ Object.defineProperty(window, n, {configurable:true, value:box}); }catch(x){} } });
if(window.AbortSignal && !AbortSignal.timeout) AbortSignal.timeout = ms => { const c = new AbortController(); setTimeout(() => c.abort(new DOMException("timeout", "TimeoutError")), ms); return c.signal; };
/* the site opened as http:// cannot talk to the workshop server (it answers https only): move to the safe address */
if(location.protocol === "http:" && /(^|\.)karloworld\.com$/.test(location.hostname)) location.replace("https://" + location.host + location.pathname + location.search + location.hash);
(() => {
"use strict";
const LANGS = ["en", "fi", "ru", "uk"];
const PHONE = "358415778406";
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- shared dictionary (navigation, form, contacts, footer) ---------- */
const COMMON = {
en:{n_priv:"Privacy",n_acc:"My account",n_game:"Game — win a discount",rq_k:"Karlo Production",rq_t:"Order a piece",rq_q:"Quick call-back",rq_qd:"Just your name and phone — we will contact you and talk it through.",rq_d:"Detailed request",rq_dd:"Describe the idea and the size, attach a file if you have one.",rq_name:"Name",rq_phone:"Phone or WhatsApp",rq_email:"E-mail (optional)",rq_desc:"What should we make",rq_desc_ph:"For example: a 30 × 20 cm sign with a logo, light wood",rq_size:"Size (roughly)",rq_qty:"Quantity",rq_when:"Needed by (optional)",rq_file:"I have a DXF or SVG file",rq_file_btn:"Choose a file",rq_file_hint:"DXF, SVG, PDF, PNG or JPG, up to 10 MB",rq_file_big:"over 10 MB, please send it on WhatsApp after the request",rq_file_bad:"This file type does not work: please use DXF, SVG, PDF, PNG or JPG.",rq_consent:"I agree to the processing of my data to answer this request.",rq_send:"Send",rq_sending:"Sending…",rq_ok_t:"Request sent",rq_ok:"Thank you! We will contact you soon.",rq_num:"Request number",rq_close:"Close",rq_err_req:"Please enter your name and phone.",rq_err_email:"Please check the e-mail.",rq_err_desc:"Describe what we should make, or attach a file.",rq_err_consent:"Please confirm consent to data processing.",rq_err_net:"Could not send. Write to us on WhatsApp — the text is ready.",rq_wa:"Open WhatsApp",rq_wa_msg:"Hello! I would like to order a piece.",n_karlo:"Karlo",n_3w:"Product",dd_kc:"Keychains",dd_box:"Boxes",dd_open:"Open",skip:"Skip to content",menu:"Menu",home:"Home",n_world:"Our world",n_about:"About the studio",n_rev:"Reviews",n_kc:"Keychain builder",n_cr:"I'm a creator",n_box:"Box builder",n_kh:"Key holder",cr_b:"I'm a creator",kc_b:"Create your keychain",n_contact:"Contact",n_join:"Sign up",
 n_prod:"Production",n_lab:"Media Lab",n_ws:"Workshop",n_st:"My workshop",n_cb_in:"Sign in to the cabinet",n_cb_join:"Become a student",n_cb_tab:"My achievements",n_cb_tab_d:"Your level, stars and the feed of your pieces",lang:"Language",to_top:"Back to top",scroll:"Scroll",
 foot_tag:"Creative studio from Finland",
 form_k:"Sign up",form_t:"Book a <em>session</em>",form_d:"Fill in the form and send it — we will reply and confirm the time.",
 f_name:"Your name",f_phone:"Phone",f_dir:"Programme",f_msg:"Comment (date, child's age, wishes)",
 wa:"Send via WhatsApp",sms:"Send SMS",or_call:"Or call",err:"Please enter your name and phone number.",
 f_note:"The message opens in WhatsApp or your SMS app. Nothing is stored on this website.",
 ct_k:"Contact",ct_t:"Come and see us <em>in Tampere</em>",phone_l:"Bookings",wa_l:"WhatsApp",wa_v:"Write to us",ig_l:"Instagram",addr_l:"Address",
 m:["Hello! I'd like to sign up.","Name","Phone","Programme","Comment"]},
fi:{n_priv:"Tietosuoja",n_acc:"Oma tili",n_game:"Peli — voita alennus",rq_k:"Karlo Production",rq_t:"Tilaa työ",rq_q:"Pikayhteydenotto",rq_qd:"Vain nimi ja puhelin — otamme yhteyttä ja sovitaan loput.",rq_d:"Tarkka tilaus",rq_dd:"Kuvaile idea ja koko, liitä tiedosto, jos sinulla on.",rq_name:"Nimi",rq_phone:"Puhelin tai WhatsApp",rq_email:"Sähköposti (vapaaehtoinen)",rq_desc:"Mitä teemme",rq_desc_ph:"Esimerkiksi: 30 × 20 cm kyltti logolla, vaalea puu",rq_size:"Koko (suunnilleen)",rq_qty:"Määrä",rq_when:"Mihin mennessä (vapaaehtoinen)",rq_file:"Minulla on DXF- tai SVG-tiedosto",rq_file_btn:"Valitse tiedosto",rq_file_hint:"DXF, SVG, PDF, PNG tai JPG, enintään 10 Mt",rq_file_big:"yli 10 Mt, lähetä se WhatsAppissa pyynnön jälkeen",rq_file_bad:"Tiedostotyyppi ei käy: käytä DXF, SVG, PDF, PNG tai JPG.",rq_consent:"Hyväksyn tietojeni käsittelyn pyyntöön vastaamista varten.",rq_send:"Lähetä",rq_sending:"Lähetetään…",rq_ok_t:"Pyyntö lähetetty",rq_ok:"Kiitos! Otamme sinuun pian yhteyttä.",rq_num:"Pyynnön numero",rq_close:"Sulje",rq_err_req:"Kirjoita nimi ja puhelinnumero.",rq_err_email:"Tarkista sähköposti.",rq_err_desc:"Kuvaile, mitä teemme, tai liitä tiedosto.",rq_err_consent:"Vahvista suostumus tietojen käsittelyyn.",rq_err_net:"Lähetys epäonnistui. Kirjoita meille WhatsAppissa — teksti on valmiina.",rq_wa:"Avaa WhatsApp",rq_wa_msg:"Hei! Haluaisin tilata työn.",n_karlo:"Karlo",n_3w:"Tuote",dd_kc:"Avaimenperät",dd_box:"Rasiat",dd_open:"Avaa",skip:"Siirry sisältöön",menu:"Valikko",home:"Etusivu",n_world:"Maailmamme",n_about:"Studiosta",n_rev:"Palaute",n_kc:"Avaimenperät",n_cr:"Olen tekijä",n_box:"Rasiat",n_kh:"Avainteline",cr_b:"Olen tekijä",kc_b:"Suunnittele oma avaimenperä",n_contact:"Yhteystiedot",n_join:"Ilmoittaudu",
 n_prod:"Production",n_lab:"Media Lab",n_ws:"Workshop",n_st:"Oma työpaja",n_cb_in:"Kirjaudu kabinettiin",n_cb_join:"Ryhdy oppilaaksi",n_cb_tab:"Omat saavutukset",n_cb_tab_d:"Tasosi, tähdet ja töidesi syöte",lang:"Kieli",to_top:"Takaisin ylös",scroll:"Vieritä",
 foot_tag:"Luova studio Suomesta",
 form_k:"Ilmoittautuminen",form_t:"Varaa <em>tunti</em>",form_d:"Täytä lomake ja lähetä – vastaamme ja vahvistamme ajan.",
 f_name:"Nimesi",f_phone:"Puhelin",f_dir:"Ohjelma",f_msg:"Lisätiedot (päivä, lapsen ikä, toiveet)",
 wa:"Lähetä WhatsAppissa",sms:"Lähetä tekstiviesti",or_call:"Tai soita",err:"Kirjoita nimi ja puhelinnumero.",
 f_note:"Viesti avautuu WhatsAppissa tai tekstiviestisovelluksessa. Sivusto ei tallenna mitään.",
 ct_k:"Yhteystiedot",ct_t:"Tervetuloa <em>Tampereelle</em>",phone_l:"Varaukset",wa_l:"WhatsApp",wa_v:"Kirjoita meille",ig_l:"Instagram",addr_l:"Osoite",
 m:["Hei! Haluan ilmoittautua.","Nimi","Puhelin","Ohjelma","Lisätiedot"]},
ru:{n_priv:"Конфиденциальность",n_acc:"Личный кабинет",n_game:"Игра — выиграй скидку",rq_k:"Karlo Production",rq_t:"Заказать изделие",rq_q:"Быстрая связь",rq_qd:"Только имя и телефон — мы сами свяжемся и всё обсудим.",rq_d:"Подробный заказ",rq_dd:"Опишите идею и размеры, приложите файл, если он есть.",rq_name:"Имя",rq_phone:"Телефон или WhatsApp",rq_email:"E-mail (по желанию)",rq_desc:"Что нужно сделать",rq_desc_ph:"Например: табличка 30 × 20 см с логотипом, светлое дерево",rq_size:"Размер (примерно)",rq_qty:"Количество",rq_when:"К какому сроку (по желанию)",rq_file:"У меня есть файл DXF или SVG",rq_file_btn:"Выбрать файл",rq_file_hint:"DXF, SVG, PDF, PNG или JPG, до 10 МБ",rq_file_big:"больше 10 МБ, пришлите его в WhatsApp после заявки",rq_file_bad:"Этот тип файла не подходит: нужен DXF, SVG, PDF, PNG или JPG.",rq_consent:"Согласен(на) на обработку моих данных для ответа на заявку.",rq_send:"Отправить",rq_sending:"Отправляем…",rq_ok_t:"Заявка отправлена",rq_ok:"Спасибо! Мы скоро свяжемся с вами.",rq_num:"Номер заявки",rq_close:"Закрыть",rq_err_req:"Укажите имя и телефон.",rq_err_email:"Проверьте e-mail.",rq_err_desc:"Опишите, что нужно сделать, или приложите файл.",rq_err_consent:"Подтвердите согласие на обработку данных.",rq_err_net:"Не удалось отправить. Напишите нам в WhatsApp — текст заявки уже готов.",rq_wa:"Открыть WhatsApp",rq_wa_msg:"Здравствуйте! Хочу заказать изделие.",n_karlo:"Карло",n_3w:"Продукт",dd_kc:"Брелки",dd_box:"Коробочки",dd_open:"Открыть",skip:"Перейти к содержанию",menu:"Меню",home:"Главная",n_world:"Наш мир",n_about:"О студии",n_rev:"Отзывы",n_kc:"Конструктор брелков",n_cr:"Я — создатель",n_box:"Конструктор коробочек",n_kh:"Ключница",cr_b:"Я — создатель",kc_b:"Создай свой брелок",n_contact:"Контакты",n_join:"Записаться",
 n_prod:"Production",n_lab:"Media Lab",n_ws:"Workshop",n_st:"Моя мастерская",n_cb_in:"Войти в кабинет",n_cb_join:"Стать учеником",n_cb_tab:"Мои достижения",n_cb_tab_d:"Твой уровень, звёзды и лента твоих изделий",lang:"Язык",to_top:"Наверх",scroll:"Листайте",
 foot_tag:"Творческая студия из Финляндии",
 form_k:"Запись",form_t:"Запись на <em>занятие</em>",form_d:"Заполните форму и отправьте — мы ответим и подтвердим время.",
 f_name:"Ваше имя",f_phone:"Телефон",f_dir:"Направление",f_msg:"Комментарий (дата, возраст ребёнка, пожелания)",
 wa:"Отправить в WhatsApp",sms:"Отправить SMS",or_call:"Или позвоните",err:"Пожалуйста, укажите имя и телефон.",
 f_note:"Сообщение откроется в WhatsApp или в приложении SMS. Сайт ничего не сохраняет.",
 ct_k:"Контакты",ct_t:"Ждём вас <em>в Тампере</em>",phone_l:"Запись",wa_l:"WhatsApp",wa_v:"Написать нам",ig_l:"Instagram",addr_l:"Адрес",
 m:["Здравствуйте! Хочу записаться.","Имя","Телефон","Направление","Комментарий"]},
uk:{n_priv:"Конфіденційність",n_acc:"Особистий кабінет",n_game:"Гра — виграй знижку",rq_k:"Karlo Production",rq_t:"Замовити виріб",rq_q:"Швидкий зв’язок",rq_qd:"Лише ім’я та телефон — ми самі зв’яжемося й усе обговоримо.",rq_d:"Детальне замовлення",rq_dd:"Опишіть ідею та розміри, додайте файл, якщо він є.",rq_name:"Ім’я",rq_phone:"Телефон або WhatsApp",rq_email:"E-mail (за бажанням)",rq_desc:"Що потрібно зробити",rq_desc_ph:"Наприклад: табличка 30 × 20 см з логотипом, світле дерево",rq_size:"Розмір (приблизно)",rq_qty:"Кількість",rq_when:"До якого терміну (за бажанням)",rq_file:"У мене є файл DXF або SVG",rq_file_btn:"Вибрати файл",rq_file_hint:"DXF, SVG, PDF, PNG або JPG, до 10 МБ",rq_file_big:"більше 10 МБ, надішліть його в WhatsApp після заявки",rq_file_bad:"Цей тип файлу не підходить: потрібен DXF, SVG, PDF, PNG або JPG.",rq_consent:"Погоджуюся на обробку моїх даних для відповіді на заявку.",rq_send:"Надіслати",rq_sending:"Надсилаємо…",rq_ok_t:"Заявку надіслано",rq_ok:"Дякуємо! Ми скоро зв’яжемося з вами.",rq_num:"Номер заявки",rq_close:"Закрити",rq_err_req:"Вкажіть ім’я та телефон.",rq_err_email:"Перевірте e-mail.",rq_err_desc:"Опишіть, що потрібно зробити, або додайте файл.",rq_err_consent:"Підтвердьте згоду на обробку даних.",rq_err_net:"Не вдалося надіслати. Напишіть нам у WhatsApp — текст заявки вже готовий.",rq_wa:"Відкрити WhatsApp",rq_wa_msg:"Вітаю! Хочу замовити виріб.",n_karlo:"Карло",n_3w:"Продукт",dd_kc:"Брелоки",dd_box:"Скриньки",dd_open:"Відкрити",skip:"Перейти до змісту",menu:"Меню",home:"Головна",n_world:"Наш світ",n_about:"Про студію",n_rev:"Відгуки",n_kc:"Конструктор брелоків",n_cr:"Я — творець",n_box:"Конструктор скриньок",n_kh:"Ключниця",cr_b:"Я — творець",kc_b:"Створи свій брелок",n_contact:"Контакти",n_join:"Записатися",
 n_prod:"Production",n_lab:"Media Lab",n_ws:"Workshop",n_st:"Моя майстерня",n_cb_in:"Увійти в кабінет",n_cb_join:"Стати учнем",n_cb_tab:"Мої досягнення",n_cb_tab_d:"Твій рівень, зірки і стрічка твоїх виробів",lang:"Мова",to_top:"Нагору",scroll:"Гортайте",
 foot_tag:"Творча студія з Фінляндії",
 form_k:"Запис",form_t:"Запис на <em>заняття</em>",form_d:"Заповніть форму й надішліть — ми відповімо й підтвердимо час.",
 f_name:"Ваше ім'я",f_phone:"Телефон",f_dir:"Напрям",f_msg:"Коментар (дата, вік дитини, побажання)",
 wa:"Надіслати у WhatsApp",sms:"Надіслати SMS",or_call:"Або зателефонуйте",err:"Будь ласка, вкажіть ім'я та телефон.",
 f_note:"Повідомлення відкриється у WhatsApp або в застосунку SMS. Сайт нічого не зберігає.",
 ct_k:"Контакти",ct_t:"Чекаємо на вас <em>у Тампере</em>",phone_l:"Запис",wa_l:"WhatsApp",wa_v:"Написати нам",ig_l:"Instagram",addr_l:"Адреса",
 m:["Вітаю! Хочу записатися.","Ім'я","Телефон","Напрям","Коментар"]}
};

let T = COMMON, L = "en", BASE = null;
const hooks = [];
/* ---------- the master's own settings («Карло админ» → Karlo Core /api/site): texts, blocks, photos, prices ----------
   Keys: text:<page|all>:<i18n key>:<lang> → a string · blocks:<page> → {order:[ids], hide:[ids]} · img:<page>:<n> → {h}
   (the n-th picture of <main>) · price → {base, sheet}. Kept in localStorage, so a page shows them at once, then refreshed. */
const PAGE = (location.pathname.split("/").pop() || "index").replace(/\.html?$/, "") || "index";
const CORE = () => (window.KD_CORES && window.KD_CORES[0]) || "https://api.karloworld.com";
let SITE = {}; try{ SITE = JSON.parse(localStorage.getItem("kd_site_v1") || "{}").site || {}; }catch(e){}
/* only these tags may come from a setting, without attributes; any other «<» is shown as a sign */
const safe = v => String(v).replace(/<(?!\/?(?:em|b|i|strong|br)\s*\/?>)/gi, "&lt;");
function overrides(l){
  const o = {};
  ["all", PAGE].forEach(pg => { for(const k in SITE){ const m = /^text:([\w-]+):([\w.-]+):(en|fi|ru|uk)$/.exec(k); if(m && m[1] === pg && m[3] === l && typeof SITE[k] === "string") o[m[2]] = safe(SITE[k]); } });
  return o;
}
function dicts(){ T = {}; LANGS.forEach(l => { T[l] = Object.assign({}, COMMON[l], BASE && BASE[l], overrides(l)); }); }
function layout(){
  const main = document.querySelector("main"); if(!main) return;
  const secs = Array.from(main.children).filter(e => e.tagName === "SECTION");
  secs.forEach((e, i) => { if(!e.dataset.kaB) e.dataset.kaB = e.id || "b" + i; });
  if(!layout.n){ layout.n = 1; main.querySelectorAll("img").forEach((e, i) => { e.dataset.kaN = String(i); }); }   /* the page's own pictures, numbered once */
  const B = SITE["blocks:" + PAGE] || {}, order = Array.isArray(B.order) ? B.order : [], hide = Array.isArray(B.hide) ? B.hide : [];
  if(order.length && secs.length > 1){
    const ids = secs.map(e => e.dataset.kaB), want = order.filter(x => ids.includes(x));
    ids.forEach((x, i) => { if(!want.includes(x)){ const prev = ids.slice(0, i).reverse().find(y => want.includes(y)); want.splice(prev ? want.indexOf(prev) + 1 : 0, 0, x); } });
    let at = secs[0].previousSibling; const mark = document.createComment("ka");
    main.insertBefore(mark, at ? at.nextSibling : main.firstChild);
    want.map(x => secs.find(e => e.dataset.kaB === x)).reduce((prev, e) => { main.insertBefore(e, prev.nextSibling); return e; }, mark);
    mark.remove();
  }
  secs.forEach(e => e.classList.toggle("ka-off", hide.includes(e.dataset.kaB)));
  main.querySelectorAll("img[data-ka-n]").forEach(e => {
    const v = SITE["img:" + PAGE + ":" + e.dataset.kaN], h = v && /^[0-9a-f]{64}$/.test(v.h) ? v.h : "";
    if(!h){ if(e.dataset.kaOrig){ e.src = e.dataset.kaOrig; delete e.dataset.kaOrig; } return; }
    if(!e.dataset.kaOrig) e.dataset.kaOrig = e.getAttribute("src") || "";
    const pic = e.closest("picture"); if(pic) pic.querySelectorAll("source").forEach(x => x.remove());
    e.removeAttribute("srcset"); e.removeAttribute("sizes"); e.src = CORE() + "/api/site/img/" + h;
  });
}
function siteSet(next){ SITE = next || {}; if(BASE) dicts(); if(BASE) setLang(L); layout(); document.dispatchEvent(new CustomEvent("kd:site")); }
/* one opened page → the workshop's own counter (core/stats.mjs): page, language, where from. No cookies, nothing is stored on this device.
   Not counted: frames, robots, the master's devices (kd_no_count is set by «Карло админ», kd-visits.js) */
function hit(x){
  try{
    if(self !== top || navigator.webdriver && !window.KD_HIT_TEST || /^(localhost|127\.)/.test(location.hostname) && !window.KD_HIT_TEST || localStorage.getItem("kd_no_count")) return;
    let r = ""; try{ r = document.referrer ? new URL(document.referrer).hostname : ""; }catch(e){} if(r === location.hostname) r = "";
    const tok = localStorage.getItem("kd_core_tok") || "", p = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "").toLowerCase();
    fetch(CORE() + "/api/hit", {method:"POST", keepalive:true, headers:Object.assign({"content-type":"text/plain"}, tok ? {authorization:"Bearer " + tok} : {}), body:JSON.stringify(x && (x.seen || x.find) ? Object.assign({p, l:L}, x) : {p, l:L, r, a:matchMedia("(display-mode: standalone)").matches ? 1 : 0})}).catch(() => {});
  }catch(e){}
}
async function siteFetch(){
  if(/^(localhost|127\.)/.test(location.hostname)){ try{ if(!sessionStorage.getItem("kd_site_dev")) return; }catch(e){ return; } }
  try{
    const j = await (await fetch(CORE() + "/api/site", {signal:AbortSignal.timeout(8000)})).json();
    if(!j || typeof j.site !== "object") return;
    if(Array.isArray(j.hot)){ KD.hot = j.hot; document.dispatchEvent(new CustomEvent("kd:hot")); }
    if(JSON.stringify(j.site) === JSON.stringify(SITE)) return;
    try{ localStorage.setItem("kd_site_v1", JSON.stringify({at:j.at, site:j.site})); }catch(e){}
    siteSet(j.site);
  }catch(e){}
}
const st = document.createElement("style"); st.textContent = ".ka-off{display:none!important}"; document.head.appendChild(st);
const KD = window.KD = {
  get lang(){ return L; },
  t: k => (T[L] && T[L][k] !== undefined ? T[L][k] : T.en[k]),
  hot:null, track:hit, esc, reduce, onLang: f => hooks.push(f),
  /* engraving fonts carry Latin and Cyrillic only: drop emoji and other scripts, say so once */
  engraveText(el, note){
    const v = el.value, c = v.replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Common}\p{M}]|\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[\u200d\ufe0f\u20e3]/gu, "");
    if(c !== v){ const c2 = c.replace(/ {2,}/g, " "); const pos = Math.max(0, (el.selectionStart || c.length) - (v.length - c.length)); el.value = c2; try{ el.setSelectionRange(Math.min(pos, c2.length), Math.min(pos, c2.length)); }catch(e){}
      if(note){ note.textContent = ({ru:"Эмодзи и редкие символы выгравировать нельзя — мы их убрали.", uk:"Емодзі та рідкісні символи вигравіювати не можна — ми їх прибрали.", fi:"Emojeja ja harvinaisia merkkejä ei voi kaivertaa — poistimme ne.", en:"Emoji and rare symbols can't be engraved — we removed them."})[L] || ""; note.hidden = false;
        clearTimeout(note._t); note._t = setTimeout(() => { note.textContent = ""; }, 6000); } }
    return el.value;
  },
  /* a form error shown right under the field (and in the common line), cleared as soon as the person fixes it */
  fieldError(form, err, msg, field){
    err.innerHTML = msg;
    form.querySelectorAll(".fld-err").forEach(x => x.remove()); form.querySelectorAll("[aria-invalid]").forEach(x => x.removeAttribute("aria-invalid"));
    if(field && field.focus){
      field.setAttribute("aria-invalid", "true");
      const p = document.createElement("p"); p.className = "fld-err"; p.setAttribute("role", "alert"); p.innerHTML = msg;
      const host = field.closest("label, .kc-check, .fld") || field; host.after(p);
      field.focus({preventScroll:true}); field.scrollIntoView({behavior:reduce.matches ? "auto" : "smooth", block:"center"});
    }
    if(!form._fe){ form._fe = 1; const clr = () => { err.textContent = ""; form.querySelectorAll(".fld-err").forEach(x => x.remove()); form.querySelectorAll("[aria-invalid]").forEach(x => x.removeAttribute("aria-invalid")); form.querySelectorAll(".need").forEach(x => x.classList.remove("need")); };
      form.addEventListener("input", clr); form.addEventListener("change", clr); }
  },
  /* page scripts call KD.page(dict) to merge their texts and start */
  page(dict){
    BASE = dict || {}; dicts();
    setLang(pickLang());
  },
  /* the master's settings for this page (read-only here; «Карло админ» writes them, kd-site-edit.js previews them) */
  site:{
    page:PAGE, core:CORE,
    get all(){ return SITE; },
    get(k){ return SITE[k]; },
    raw:k => (BASE && BASE[L] && BASE[L][k] !== undefined ? BASE[L][k] : COMMON[L] && COMMON[L][k]),
    common:k => !!(COMMON.en && k in COMMON.en),
    preview(k, v){ const n = Object.assign({}, SITE); if(v === null || v === undefined) delete n[k]; else n[k] = v; siteSet(n); },
    layout
  }
};
document.addEventListener("DOMContentLoaded", () => {
  layout(); setTimeout(siteFetch, 50); setTimeout(() => hit(), 60);
  if(new URLSearchParams(location.search).get("kaedit") === "1" && window.parent !== window){
    const sc = document.createElement("script"); sc.src = "assets/js/kd-site-edit.js?v=se1"; document.body.appendChild(sc);
  }
});

function pickLang(){
  let l = "";
  try{ l = new URLSearchParams(location.search).get("lang") || ""; }catch(e){}
  if(l === "ua") l = "uk";
  if(!LANGS.includes(l)){ try{ l = localStorage.getItem("lang") || ""; }catch(e){} }
  if(!LANGS.includes(l)){
    const n = (navigator.language || "").slice(0, 2).toLowerCase();
    l = n === "ua" ? "uk" : (LANGS.includes(n) ? n : "en");   // English is the default
  }
  return l;
}

function setLang(l){
  if(!LANGS.includes(l)) l = "en";
  L = l;
  const d = T[l];
  document.documentElement.lang = l;
  $$("[data-i18n]").forEach(el => { const v = d[el.dataset.i18n]; if(v !== undefined) el.textContent = v; });
  $$("[data-i18n-html]").forEach(el => { const v = d[el.dataset.i18nHtml]; if(v !== undefined) el.innerHTML = v; });
  $$("[data-list]").forEach(el => { const v = d[el.dataset.list]; if(v) el.innerHTML = v.map(x => Array.isArray(x) ? "<li><span>"+esc(x[0])+"<small>"+esc(x[1])+"</small></span></li>" : "<li>"+esc(x)+"</li>").join(""); });
  $$("[data-i18n-attr]").forEach(el => el.dataset.i18nAttr.split(";").forEach(p => { const [a, k] = p.split(":"); if(d[k] !== undefined) el.setAttribute(a, d[k]); }));
  $$(".langs button").forEach(b => { const on = b.dataset.lang === l; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  $$("[data-split]").forEach(splitWords);
  marquee();
  hooks.forEach(f => f(l));
  try{ localStorage.setItem("lang", l); }catch(e){}
}
$$(".langs button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));

/* ---------- split text into masked words (keeps <em>, <br>) ---------- */
function splitWords(el){
  let i = 0;
  const walk = node => {
    Array.from(node.childNodes).forEach(n => {
      if(n.nodeType === 3){
        const parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
        parts.forEach(p => {
          if(!p) return;
          if(/^\s+$/.test(p)){ frag.appendChild(document.createTextNode(" ")); return; }
          const w = document.createElement("span"), s = document.createElement("span");
          w.className = "w"; s.textContent = p; s.style.transitionDelay = Math.min(i++ * 0.055, 0.9) + "s";
          w.appendChild(s); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if(n.nodeType === 1 && !n.classList.contains("w")) walk(n);
    });
  };
  walk(el);
  el.classList.add("split");
  el.dataset.words = i;
}

/* ---------- marquee ---------- */
function marquee(){
  const m = $("#mq"); if(!m) return;
  const items = (KD.t("mq") || []).map(x => esc(x)).concat("<em>" + esc(m.dataset.suffix || "Tampere") + "</em>");
  const half = Array(3).fill(items.map(x => x + "<i></i>").join("")).join("");
  m.innerHTML = "<span>" + half + "</span><span>" + half + "</span>";
}

/* ---------- reveals ---------- */
let revealIO = null;
function startReveals(){
  const els = $$(".rv, .split, .reveal");
  if(!("IntersectionObserver" in window) || reduce.matches){ els.forEach(e => e.classList.add("vis")); return; }
  revealIO = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add("vis"); revealIO.unobserve(e.target); } }), {rootMargin: "0px 0px -10% 0px", threshold: .08});
  els.forEach(e => revealIO.observe(e));
}

/* ---------- header, active nav, mobile menu ---------- */
/* ---------- grouped main menu: a hub link + an arrow that opens its pages ----------
   «Three worlds» → Production, Media Lab, Workshop;  «About» → Karlo, Reviews, Contact;
   «I'm a creator» → every builder.
   Add a page to a group here and it appears in the desktop dropdown and the mobile menu on every page. */
const GROUPS = [
  {hub:"index.html#go", k:"n_3w", always:true, items:[
    {href:"production.html", k:"n_prod"},
    {href:"medialab.html", k:"n_lab", ml:true},
    {href:"workshop.html", k:"n_ws"},
    {href:"studio.html", k:"n_st"}
  ], aliases:["index.html#world", "index.html#production", "index.html#workshop", "index.html#medialab"]},
  {hub:"about.html", k:"n_about", always:true, items:[
    {href:"about.html#karlo", k:"n_karlo"},
    {href:"index.html#reviews", k:"n_rev"},
    {href:"#contact", k:"n_contact"}               /* every page has its own contact block */
  ]},
  {hub:"creator.html", k:"n_cr", gold:true, items:[
    {href:"constructor.html", k:"dd_kc"},
    {href:"box.html", k:"dd_box"},
    {href:"keyholder.html", k:"n_kh"}
  ]}
];
(function groupMenus(){
  const here = location.pathname.split("/").pop() || "index.html";
  const canon = h => { h = h || ""; return h[0] === "#" ? here + h : h; };            /* "#production" on index = "index.html#production" */
  const local = h => here === "index.html" && h.indexOf("index.html#") === 0 ? h.slice(10) : h;
  const fix = h => h === "#contact" && !document.getElementById("contact") ? "about.html#contact" : h;   /* the home page has no contact block */
  const arrow = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>`;
  const btnHTML = cls => `<button type="button" class="${cls}" aria-expanded="false" data-i18n-attr="aria-label:dd_open" aria-label="Open">${arrow}</button>`;
  const sub = g => g.items.map(c => `<a href="${fix(local(c.href))}" data-i18n="${c.k}"${c.ml ? " data-ml" : ""}${c.href === here ? ' class="on" aria-current="page"' : ""}></a>`).join("");
  const inGroup = g => g.items.some(c => c.href === here);
  const hubA = (g, cls) => `<a href="${local(g.hub)}" class="${cls}" data-i18n="${g.k}"></a>`;
  const drop = els => els.forEach(el => el.parentNode && el.parentNode.removeChild(el));
  GROUPS.forEach(g => {
    const owned = [g.hub].concat(g.items.map(c => c.href), g.aliases || []).map(canon);
    const always = !!g.always;
    /* desktop */
    document.querySelectorAll(".nav").forEach(nav => {
      const links = Array.from(nav.children).filter(a => a.tagName === "A");
      const mine = links.filter(a => owned.includes(canon(a.getAttribute("href"))));
      if(!mine.length && !always) return;
      const dd = document.createElement("div"); dd.className = "nav-dd" + (g.gold ? " gold" : "");
      if(mine.length) mine[0].before(dd);
      else { const prev = nav.querySelectorAll(".nav-dd"), home = links.find(a => canon(a.getAttribute("href")) === "index.html");
        prev.length ? prev[prev.length - 1].after(dd) : home ? home.after(dd) : nav.prepend(dd); }
      drop(mine);
      dd.innerHTML = hubA(g, g.gold ? "nav-cr" : "") + btnHTML("dd-btn") + `<div class="dd-menu">${sub(g)}</div>`;
      if(here === g.hub || inGroup(g)) dd.firstChild.classList.add("active");
      const btn = dd.querySelector(".dd-btn");
      const set = open => { dd.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); };
      btn.addEventListener("click", e => { e.stopPropagation(); set(!dd.classList.contains("open")); });
      document.addEventListener("click", e => { if(!dd.contains(e.target)) set(false); });
      dd.addEventListener("keydown", e => { if(e.key === "Escape"){ set(false); btn.focus(); } });
      dd.addEventListener("focusout", e => { if(!dd.contains(e.relatedTarget)) set(false); });
    });
    /* mobile */
    const m = document.getElementById("mnav"); if(!m) return;
    const ol = m.querySelector("ol"), lis = Array.from(ol.children);
    const mine = lis.filter(li => { const a = li.querySelector("a"); return a && owned.includes(canon(a.getAttribute("href"))); });
    if(!mine.length && !always) return;
    const li = document.createElement("li"); li.className = "m-cr"; li.dataset.g = GROUPS.indexOf(g);
    if(mine.length) mine[0].before(li);
    else { const prev = ol.querySelectorAll(".m-cr"), home = lis.find(x => { const a = x.querySelector("a"); return a && canon(a.getAttribute("href")) === "index.html"; });
      prev.length ? prev[prev.length - 1].after(li) : home ? home.after(li) : ol.prepend(li); }
    drop(mine);
    li.innerHTML = hubA(g, "") + btnHTML("m-dd") + `<div class="m-sub">${sub(g)}</div>`;
    const b = li.querySelector(".m-dd");
    if(inGroup(g)){ li.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
    b.addEventListener("click", () => { const o = !li.classList.contains("open"); li.classList.toggle("open", o); b.setAttribute("aria-expanded", o); });
  });
  /* mobile: keep the groups together and in the GROUPS order, where the first one stands */
  const ol = document.querySelector("#mnav ol");
  if(ol){
    const gs = Array.from(ol.querySelectorAll(".m-cr"));
    if(gs.length > 1){
      const anchor = document.createComment("groups"); gs[0].before(anchor);
      gs.sort((x, y) => x.dataset.g - y.dataset.g).reverse().forEach(x => anchor.after(x));
      anchor.parentNode.removeChild(anchor);
    }
  }
})();

/* ---------- floating switcher between the three worlds (pages with <body data-world>) ----------
   Small and quiet: it slides away while you scroll down and comes back when you stop or scroll up. */
(function worldDock(){
  const cur = document.body.dataset.world; if(!cur) return;
  const W = [["production", "production.html", "n_prod"], ["medialab", "medialab.html", "n_lab"], ["workshop", "workshop.html", "n_ws"]];
  const d = document.createElement("nav");
  d.className = "wdock"; d.setAttribute("data-i18n-attr", "aria-label:n_3w"); d.setAttribute("aria-label", "Product");
  d.innerHTML = W.map(([k, href, t]) => `<a href="${href}"${k === "medialab" ? " data-ml" : ""}${k === cur ? ' class="on" aria-current="page"' : ""} data-i18n="${t}"></a>`).join("");
  document.body.appendChild(d);
  let y0 = scrollY, timer = 0;
  addEventListener("scroll", () => {
    const y = scrollY, nearEnd = innerHeight + y > document.documentElement.scrollHeight - 140;
    if(y > y0 + 6 && y > 200 && !nearEnd) d.classList.add("away");
    else if(y < y0 - 6 || nearEnd) d.classList.remove("away");
    y0 = y; clearTimeout(timer); timer = setTimeout(() => d.classList.remove("away"), 900);
  }, {passive: true});
})();

const hdr = $("#hdr"), root = document.documentElement, mbtn = $("#mbtn");
let lastY = scrollY;
function onScrollHeader(){
  const y = scrollY;
  hdr && hdr.classList.toggle("scrolled", y > 24);
  if(hdr && !root.classList.contains("menu-open")) hdr.classList.toggle("hide", y > 640 && y > lastY + 4);
  if(y < lastY - 4 || y < 640) hdr && hdr.classList.remove("hide");
  lastY = y;
}
addEventListener("scroll", onScrollHeader, {passive: true}); onScrollHeader();

function setMenu(open){
  root.classList.toggle("menu-open", open);
  document.body.classList.toggle("locked", open);
  if(mbtn){ mbtn.setAttribute("aria-expanded", open); }
  const mnav = $("#mnav"); if(mnav) mnav.inert = !open;
  if(open){ hdr && hdr.classList.remove("hide"); const f = $("#mnav a"); f && setTimeout(() => f.focus({preventScroll: true}), 350); }
}
if(mbtn){ setMenu(false); mbtn.addEventListener("click", () => window.KDJoy ? window.KDJoy.toggle() : setMenu(!root.classList.contains("menu-open"))); }   /* the joystick menu (joymenu.js) replaces the list */
addEventListener("keydown", e => { if(e.key === "Escape" && root.classList.contains("menu-open")){ setMenu(false); mbtn && mbtn.focus(); } });
$$("#mnav a").forEach(a => a.addEventListener("click", () => setMenu(false)));
addEventListener("resize", () => { if(innerWidth > 1180 && root.classList.contains("menu-open")) setMenu(false); });

const secLinks = $$("[data-sec]");
if(secLinks.length && "IntersectionObserver" in window){
  const io = new IntersectionObserver(es => es.forEach(e => {
    if(!e.isIntersecting) return;
    secLinks.forEach(a => a.classList.toggle("active", a.dataset.sec === e.target.id));
  }), {rootMargin: "-45% 0px -50% 0px"});
  new Set(secLinks.map(a => a.dataset.sec)).forEach(id => { const s = document.getElementById(id); s && io.observe(s); });
}

/* ---------- loader + page transitions ---------- */
const curtain = $("#curtain");
let seen = false; try{ seen = !!sessionStorage.getItem("kd_seen"); sessionStorage.setItem("kd_seen", "1"); }catch(e){}
/* page enter: the content fades in and its first block rises a few pixels as the curtain lifts (CSS: .kd-enter) */
function enter(){
  const m = $("main"); if(!m || reduce.matches) return;
  m.classList.add("kd-enter");
  setTimeout(() => m.classList.remove("kd-enter"), 1300);
}
function lift(){
  if(!curtain || reduce.matches){ enter(); startReveals(); return; }
  if(seen) curtain.classList.add("quick");
  setTimeout(() => {
    curtain.classList.add("out"); enter();
    startReveals();
    setTimeout(() => curtain.classList.add("done"), 950);
  }, seen ? 60 : 1150);
}
function leave(href){
  if(!curtain || reduce.matches){ location.href = href; return; }
  curtain.className = "curtain in";
  setTimeout(() => { location.href = href; }, 520);
}
addEventListener("pageshow", e => {
  if(e.persisted && curtain){ curtain.className = "curtain quick out done"; }
  const f = $("#flash"); f && f.classList.remove("go");
  flashBusy = false;
});
document.addEventListener("click", e => {
  const a = e.target.closest("a[href]");
  if(!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  if(a.target === "_blank" || a.hasAttribute("download") || a.closest("[data-ml]")) return;
  const url = new URL(a.href, location.href);
  if(url.origin !== location.origin) return;
  if(url.pathname === location.pathname){ return; }          // in-page anchors: native smooth scroll
  if(!/(\.html|\/)$/.test(url.pathname)) return;
  e.preventDefault(); leave(url.href);
});

KD.leave = href => leave(href);
/* ---------- Media Lab: camera-flash transition ---------- */
let flashBusy = false;
function flashTo(href, x, y){
  if(flashBusy) return; flashBusy = true;
  setMenu(false);
  const f = $("#flash");
  if(!f || reduce.matches){ location.href = href; return; }
  f.style.setProperty("--fx", (x || innerWidth / 2) + "px");
  f.style.setProperty("--fy", (y || innerHeight / 2) + "px");
  f.classList.add("go");
  setTimeout(() => { location.href = href; }, 780);
}
KD.flashTo = flashTo;
$$("[data-ml]").forEach(el => {
  const href = el.dataset.ml || "medialab.html";
  el.addEventListener("click", e => {
    if(e.target.closest("[data-book]")) return;
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    e.preventDefault(); flashTo(href, e.clientX, e.clientY);
  });
  if(el.tagName !== "A" && el.tagName !== "BUTTON") el.addEventListener("keydown", e => {
    if(e.target === el && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); const r = el.getBoundingClientRect(); flashTo(href, r.left + r.width / 2, r.top + r.height / 2); }
  });
});

/* ---------- parallax, manifesto scrub ---------- */
const para = $$("[data-parallax]"), scrub = $$("[data-scrub]");
let ticking = false;
function onFrame(){
  ticking = false;
  const vh = innerHeight;
  if(!reduce.matches) para.forEach(el => {
    const r = el.parentElement.getBoundingClientRect();
    if(r.bottom < -200 || r.top > vh + 200) return;
    const k = parseFloat(el.dataset.parallax) || .1;
    el.style.transform = "translate3d(0," + ((r.top + r.height / 2 - vh / 2) * -k).toFixed(1) + "px,0)";
  });
  scrub.forEach(el => {
    const r = el.getBoundingClientRect(), words = $$(".w", el);
    const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .3)));
    const n = Math.round(p * words.length * 1.15);
    words.forEach((w, i) => w.classList.toggle("on", i < n));
  });
}
function req(){ if(!ticking){ ticking = true; requestAnimationFrame(onFrame); } }
if(para.length || scrub.length){
  if(!reduce.matches) scrub.forEach(el => el.classList.add("scrub"));
  addEventListener("scroll", req, {passive: true}); addEventListener("resize", req); req();
}

/* ---------- magnetic buttons (desktop pointers only) ---------- */
if(finePointer.matches && !reduce.matches) $$(".magnetic").forEach(el => {
  el.addEventListener("pointermove", e => {
    const r = el.getBoundingClientRect();
    el.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .22).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * .32).toFixed(1) + "px)";
  });
  el.addEventListener("pointerleave", () => { el.style.transform = ""; });
});

/* ---------- warm dust in the hero light ---------- */
$$("canvas.dust").forEach(cv => {
  if(reduce.matches) return;
  const ctx = cv.getContext("2d"); if(!ctx) return;
  let w = 0, h = 0, dpr = 1, raf = 0, on = true;
  const P = Array.from({length: innerWidth < 700 ? 22 : 46}, () => ({x: Math.random(), y: Math.random(), r: .4 + Math.random() * 1.6, s: .00006 + Math.random() * .00018, d: Math.random() * 6.28, a: .15 + Math.random() * .45}));
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; };
  size(); addEventListener("resize", size);
  let last = 0;
  const tick = now => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(50, now - (last || now)); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    P.forEach(p => {
      p.y -= p.s * dt; p.d += dt * .0006; p.x += Math.sin(p.d) * .00008 * dt;
      if(p.y < -.02){ p.y = 1.02; p.x = Math.random(); }
      const g = (Math.sin(p.d * 3) + 1) / 2;
      ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r, 0, 6.283);
      ctx.fillStyle = "rgba(233,190,120," + (p.a * (.5 + g * .5)).toFixed(3) + ")"; ctx.fill();
    });
  };
  const io = new IntersectionObserver(es => { on = es[0].isIntersecting; cancelAnimationFrame(raf); if(on){ last = 0; raf = requestAnimationFrame(tick); } });
  io.observe(cv);
});

/* ---------- booking form ---------- */
const form = $("#f");
if(form){
  const val = id => $("#" + id).value.trim();
  const message = () => {
    const err = $("#err");
    if(!val("fn") || !val("fp")){ err.textContent = KD.t("err"); (val("fn") ? $("#fp") : $("#fn")).focus(); return null; }
    err.textContent = "";
    const m = KD.t("m"), c = val("fm");
    return m[0] + "\n" + m[1] + ": " + val("fn") + "\n" + m[2] + ": " + val("fp") + "\n" + m[3] + ": " + $("#fd").value + (c ? "\n" + m[4] + ": " + c : "");
  };
  $("#sendWa").addEventListener("click", () => { const t = message(); if(t) location.href = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(t); });
  $("#sendSms").addEventListener("click", () => { const t = message(); if(t) location.href = "sms:+" + PHONE + "?&body=" + encodeURIComponent(t); });
}
$$("[data-book]").forEach(b => b.addEventListener("click", e => {
  e.preventDefault(); e.stopPropagation();
  const fd = $("#fd"); if(fd) fd.value = b.dataset.book;
  const j = $("#join"); if(!j) return;
  j.scrollIntoView({behavior: reduce.matches ? "auto" : "smooth"});
  setTimeout(() => $("#fn") && $("#fn").focus({preventScroll: true}), 700);
}));

/* ---------- «Order a piece» window: quick call-back or a detailed request with a file ----------
   Opened by any [data-order] button. Sends to the Apps Script web app (kind:"request");
   if that fails, the same text opens in WhatsApp. */
const REQ_ENDPOINT = "https://script.google.com/macros/s/AKfycbxRxy6rg3FuSNiE-lkOuybJczjOaHNdUdxenjx7NTnuYr3cEXYwpQUIsiIVgT-pBc8/exec";
const REQ_MAX = 10 * 1024 * 1024;
const REQ_EXT = ["dxf", "svg", "pdf", "png", "jpg", "jpeg"];
/* ---------- which piece is it about? (owner: «чтобы вместе с заказом была фотография или номер, или ссылка») ----------
   kd-catalog.js calls KDItem.set(piece) when a visitor opens a piece; it is kept for this tab only. The order window shows it as a card the
   visitor can take off; number, name, link and photo go to the master with the request, and into the text of every WhatsApp link of the page. */
const IT_T = {ru:{sel:"Вы выбрали", last:"Вы смотрели", del:"Убрать изделие из заявки", wa:"Здравствуйте! Меня интересует изделие"}, uk:{sel:"Ви обрали", last:"Ви дивилися", del:"Прибрати виріб із заявки", wa:"Вітаю! Мене цікавить виріб"},
  fi:{sel:"Valitsit", last:"Katsoit", del:"Poista tuote pyynnöstä", wa:"Hei! Olen kiinnostunut tuotteesta"}, en:{sel:"You picked", last:"You looked at", del:"Remove the piece from the request", wa:"Hello! I am interested in the piece"}};
const itT = k => (IT_T[KD.lang] || IT_T.en)[k];
const KDItem = window.KDItem = {
  set(it){ try{ sessionStorage.setItem("kd_item", JSON.stringify(it)); }catch(e){} },
  get(){ try{ const it = JSON.parse(sessionStorage.getItem("kd_item") || "null"); return it && it.no && it.name ? it : null; }catch(e){ return null; } },
  no:it => "№ " + String(it.no).padStart(3, "0"), name:it => it.name[KD.lang] || it.name.en || it.name.ru,
  /* pieces from 1001 are published by the photo agent (core/publisher.mjs): no page p/<no>.html, the picture comes from the core */
  link:it => "https://karloworld.com/" + (it.no > 1000 ? "production.html#p=f-" + it.no : "p/" + String(it.no).padStart(3, "0") + ".html"), photo:it => it.no > 1000 ? it.pic : "p/" + String(it.no).padStart(3, "0") + ".jpg",
  wa:it => "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(itT("wa") + " " + KDItem.no(it) + " «" + KDItem.name(it).replace(/[«»]/g, "") + "»\n" + KDItem.link(it))
};
/* a plain WhatsApp link (header, contacts) after looking at a piece: the message already names it, the visitor can change the text */
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest('a[href*="wa.me/' + PHONE + '"]'), it = a && KDItem.get(); if(!it) return;
  if(!a.dataset.item && /\?text=/.test(a.href)) return; a.dataset.item = it.no; a.href = KDItem.wa(it);
}, true);
let rq = null, rqFrom = null, rqItem = null, rqSvc = "";
function rqBuild(){
  rq = document.createElement("div");
  rq.className = "rq"; rq.id = "rq"; rq.hidden = true;
  rq.innerHTML = `
  <div class="rq-back" data-rq-close></div>
  <div class="rq-box" role="dialog" aria-modal="true" aria-labelledby="rqT">
    <button type="button" class="rq-x" data-rq-close data-i18n-attr="aria-label:rq_close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <form class="rq-form" novalidate>
      <div class="kick" data-i18n="rq_k"></div>
      <h3 class="h3" id="rqT" data-i18n="rq_t"></h3>
      <div class="rq-item" hidden></div>
      <div class="rq-modes" role="radiogroup">
        <label class="rq-mode"><input type="radio" name="mode" value="quick" checked><span><b data-i18n="rq_q"></b><small data-i18n="rq_qd"></small></span></label>
        <label class="rq-mode"><input type="radio" name="mode" value="detail"><span><b data-i18n="rq_d"></b><small data-i18n="rq_dd"></small></span></label>
      </div>
      <div class="form">
        <div class="kc-row">
          <label><span data-i18n="rq_name"></span><input name="name" autocomplete="name" required></label>
          <label><span data-i18n="rq_phone"></span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" required></label>
        </div>
        <div class="rq-more">
          <label><span data-i18n="rq_email"></span><input name="email" type="email" autocomplete="email" inputmode="email"></label>
          <label><span data-i18n="rq_desc"></span><textarea name="desc" rows="4" data-i18n-attr="placeholder:rq_desc_ph"></textarea></label>
          <div class="kc-row">
            <label><span data-i18n="rq_size"></span><input name="size"></label>
            <label><span data-i18n="rq_qty"></span><input name="qty" type="number" min="1" max="10000" inputmode="numeric"></label>
          </div>
          <label><span data-i18n="rq_when"></span><input name="when"></label>
          <label class="kc-check rq-fcheck"><input type="checkbox" name="hasfile"><i aria-hidden="true"></i><span data-i18n="rq_file"></span></label>
          <div class="rq-file" hidden>
            <label class="rq-drop"><input type="file" name="file" accept=".dxf,.svg,.pdf,.png,.jpg,.jpeg,image/svg+xml,application/pdf,image/png,image/jpeg"><b data-i18n="rq_file_btn"></b><small class="rq-fname" data-i18n="rq_file_hint"></small></label>
          </div>
        </div>
      </div>
      <div class="hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
      <label class="kc-check"><input type="checkbox" name="consent"><i aria-hidden="true"></i><span data-i18n="rq_consent"></span></label>
      <div class="err" role="alert" aria-live="polite"></div>
      <div class="btns"><button class="btn pri" type="submit"><span data-i18n="rq_send"></span><span class="ar"></span></button></div>
    </form>
    <div class="rq-done" hidden>
      <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="M14 25l7 7 13-15"/></svg>
      <h3 class="h3" data-i18n="rq_ok_t"></h3>
      <p data-i18n="rq_ok"></p>
      <p class="kc-num rq-numrow"><span data-i18n="rq_num"></span> <b class="rq-num"></b></p>
      <button type="button" class="btn" data-rq-close data-i18n="rq_close"></button>
    </div>
  </div>`;
  document.body.appendChild(rq);
  rqI18n();
  const f = $(".rq-form", rq), err = $(".err", rq), more = $(".rq-more", rq);
  const mode = () => f.elements.mode.value;
  const setMode = () => { rq.classList.toggle("detail", mode() === "detail"); more.inert = mode() !== "detail"; };
  f.addEventListener("change", e => {
    if(e.target.name === "mode") setMode();
    if(e.target.name === "hasfile") $(".rq-file", rq).hidden = !e.target.checked;
    if(e.target.name === "file"){
      const fl = e.target.files[0], nm = $(".rq-fname", rq);
      if(!fl){ nm.textContent = KD.t("rq_file_hint"); return; }
      const ext = fl.name.split(".").pop().toLowerCase();
      if(!REQ_EXT.includes(ext)){ nm.textContent = KD.t("rq_file_bad"); e.target.value = ""; return; }
      nm.textContent = fl.name + " · " + (fl.size / 1048576).toFixed(1) + " MB" + (fl.size > REQ_MAX ? " — " + KD.t("rq_file_big") : "");
    }
  });
  setMode();
  rq.addEventListener("click", e => { if(e.target.closest("[data-rq-close]")) rqClose(); if(e.target.closest(".rq-ix")){ rqItem = null; rqItemDraw(); $("input[name=name]", rq).focus(); } });
  rq.addEventListener("keydown", e => {
    if(e.key === "Escape") rqClose();
    if(e.key === "Tab"){                                  /* keep focus inside the window */
      const els = $$("button, input, textarea, a[href]", $(".rq-box", rq)).filter(x => !x.closest("[hidden]") && !x.closest("[inert]") && x.offsetParent);
      const a = els[0], z = els[els.length - 1];
      if(e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); }
      else if(!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); }
    }
  });
  const v = n => (f.elements[n].value || "").trim();
  const waText = () => {
    const lines = [KD.t("rq_wa_msg"), KD.t("rq_name") + ": " + v("name"), KD.t("rq_phone") + ": " + v("phone")];
    if(rqItem) lines.splice(1, 0, KDItem.no(rqItem) + " · " + KDItem.name(rqItem), KDItem.link(rqItem));
    if(mode() === "detail"){
      if(v("email")) lines.push("E-mail: " + v("email"));
      if(v("desc")) lines.push(KD.t("rq_desc") + ": " + v("desc"));
      if(v("size")) lines.push(KD.t("rq_size") + ": " + v("size"));
      if(v("qty")) lines.push(KD.t("rq_qty") + ": " + v("qty"));
      if(v("when")) lines.push(KD.t("rq_when") + ": " + v("when"));
      if(f.elements.hasfile.checked) lines.push(KD.t("rq_file"));
    }
    return "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(lines.join("\n"));
  };
  const fail = msg => { err.innerHTML = esc(msg) + ` <a class="lnk" href="${waText()}" target="_blank" rel="noopener">${esc(KD.t("rq_wa"))} →</a>`; };
  f.addEventListener("submit", async e => {
    e.preventDefault(); err.textContent = "";
    if(!v("name")){ err.textContent = KD.t("rq_err_req"); f.elements.name.focus(); return; }
    if(v("phone").replace(/\D/g, "").length < 6){ err.textContent = KD.t("rq_err_req"); f.elements.phone.focus(); return; }
    const det = mode() === "detail";
    if(det && v("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))){ err.textContent = KD.t("rq_err_email"); f.elements.email.focus(); return; }
    if(det && !rqItem && !v("desc") && !(f.elements.hasfile.checked && f.elements.file.files[0])){ err.textContent = KD.t("rq_err_desc"); f.elements.desc.focus(); return; }
    if(!f.elements.consent.checked){ err.textContent = KD.t("rq_err_consent"); return; }
    if(v("website")){ rqDone(""); return; }
    const payload = {kind:"request", mode:mode(), name:v("name"), phone:v("phone"), lang:KD.lang, page:location.href,
      source:rqFrom || "", website:""};
    if(det){
      Object.assign(payload, {email:v("email"), desc:v("desc"), size:v("size"), qty:v("qty"), when:v("when"), has_file:f.elements.hasfile.checked});
      const fl = f.elements.hasfile.checked && f.elements.file.files[0];
      if(fl && fl.size <= REQ_MAX){
        payload.file = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(fl); });
        payload.file_name = fl.name;
      } else if(fl) payload.file_note = "too big: " + fl.name + " (" + (fl.size / 1048576).toFixed(1) + " MB)";
    }
    /* the script puts the description and the file into the master's letter only for a detailed request: a quick one about a piece goes the same way */
    if(rqItem || rqSvc){
      const it = rqItem, about = it ? ["Изделие: " + KDItem.no(it) + " · " + it.name.ru, "Открыть на сайте: " + KDItem.link(it)].concat(it.pic ? ["Фото: " + new URL(KDItem.photo(it), "https://karloworld.com/")] : []) : ["Изделие: " + rqSvc];
      if(!det) about.push("Быстрая связь: просит перезвонить.");
      payload.mode = "detail"; payload.desc = about.join("\n") + (det && v("desc") ? "\n\n" + v("desc") : "");
      if(it){ payload.source = KDItem.no(it) + " · " + it.name.ru; payload.item = it.no;
        if(it.pic && !payload.file) try{ const b = await (await fetch(KDItem.photo(it))).blob(); if(/^image\/jpeg/.test(b.type)){
          payload.file = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); payload.file_name = "izdelie-" + String(it.no).padStart(3, "0") + ".jpg"; } }catch(ex){} }
    }
    const btn = $("button[type=submit]", f), lbl = $("span", btn);
    btn.disabled = true; lbl.textContent = KD.t("rq_sending");
    try{
      const r = await fetch(REQ_ENDPOINT, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(payload)});
      const j = await r.json();
      if(!j.ok) throw new Error(j.error || "error");
      rqDone(j.request || "");
    }catch(ex){ fail(KD.t("rq_err_net")); }
    finally{ btn.disabled = false; lbl.textContent = KD.t("rq_send"); }
  });
}
function rqItemDraw(){
  const b = $(".rq-item", rq), it = rqItem; b.hidden = !it; if(!it){ b.innerHTML = ""; return; }
  b.innerHTML = (it.pic ? `<img src="${esc(it.pic)}" alt="">` : "") + `<span><small>${esc(itT(it.sure ? "sel" : "last"))}</small><b>${esc(KDItem.name(it))}</b><i>${esc(KDItem.no(it))}</i></span><button type="button" class="rq-ix" aria-label="${esc(itT("del"))}">×</button>`;
}
function rqI18n(){
  if(!rq) return; rqItemDraw();
  $$("[data-i18n]", rq).forEach(el => { const t = KD.t(el.dataset.i18n); if(t !== undefined && !(el.classList.contains("rq-fname") && $("input[type=file]", rq).files[0])) el.textContent = t; });
  $$("[data-i18n-attr]", rq).forEach(el => el.dataset.i18nAttr.split(";").forEach(p => { const [a, k] = p.split(":"); const t = KD.t(k); if(t !== undefined) el.setAttribute(a, t); }));
}
function rqDone(num){
  $(".rq-form", rq).hidden = true; $(".rq-done", rq).hidden = false;
  $(".rq-num", rq).textContent = num; $(".rq-numrow", rq).hidden = !num;
  $(".rq-done .btn", rq).focus();
}
function rqOpen(from, note, item, svc){
  rqItem = item || null; rqSvc = item ? "" : svc || ""; if(!rq) rqBuild();
  rqFrom = from; rqBack = document.activeElement;
  if(!$(".rq-done", rq).hidden){ $(".rq-form", rq).reset(); $(".rq-form", rq).hidden = false; $(".rq-done", rq).hidden = true;
    $(".rq-file", rq).hidden = true; rq.classList.remove("detail"); $(".rq-more", rq).inert = true; rqI18n(); }
  rqItemDraw();
  if(note && !item){ const d = $("textarea[name=desc]", rq); if(d && !d.value) d.value = note; }
  rq.hidden = false; document.body.classList.add("locked");
  requestAnimationFrame(() => rq.classList.add("on"));
  setTimeout(() => $("input[name=name]", rq).focus({preventScroll: true}), 250);
}
function rqClose(){
  if(!rq || rq.hidden) return;
  rq.classList.remove("on"); document.body.classList.remove("locked");
  setTimeout(() => { rq.hidden = true; }, 300);
  const b = document.activeElement; if(b && rq.contains(b)) b.blur();
  if(rqBack && rqBack.focus && document.contains(rqBack)) rqBack.focus({preventScroll:true});   /* back to the button that opened it */
  rqBack = null;
}
let rqBack = null;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-order]"); if(!b) return;
  e.preventDefault(); e.stopPropagation(); const it = b.dataset.svc && !b.dataset.item ? null : KDItem.get();   /* an idea from the search is not the piece seen before */
  rqOpen(b.dataset.order + (b.dataset.svc ? " · " + b.dataset.svc : ""), b.dataset.svcl, it && Object.assign(it, {sure:!!b.dataset.item}), b.dataset.svc);
}, true);
KD.onLang(rqI18n);

/* ---------- photo viewer for [data-lb] ---------- */
document.addEventListener("click", e => {
  const f = e.target.closest("[data-lb]"); if(!f) return;
  let lb = $("#lb");
  if(!lb){
    lb = document.createElement("div"); lb.id = "lb"; lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
    lb.innerHTML = '<img alt=""><button type="button" aria-label="Close">×</button>';
    document.body.appendChild(lb);
    lb.addEventListener("click", () => { lb.classList.remove("on"); document.body.classList.remove("locked"); });
    addEventListener("keydown", ev => { if(ev.key === "Escape" && lb.classList.contains("on")) lb.click(); });
  }
  const img = $("img", lb), src = $("img", f);
  img.src = f.dataset.lb; img.alt = src ? src.alt : "";
  lb.classList.add("on"); document.body.classList.add("locked"); $("button", lb).focus({preventScroll: true});
});

$$("[data-top]").forEach(b => b.addEventListener("click", () => scrollTo({top: 0, behavior: reduce.matches ? "auto" : "smooth"})));
const yr = $("#yr"); if(yr) yr.textContent = new Date().getFullYear();

document.addEventListener("DOMContentLoaded", lift);

/* ---------- the account in the header: a person icon, the number of things in the cart on this device ---------- */
(() => {
  const tools = $(".hdr .tools"); if(!tools) return;
  const lbl = {en:"My account", fi:"Oma tili", ru:"Личный кабинет", uk:"Особистий кабінет"};
  const a = document.createElement("a"); a.className = "acc-link"; a.href = "account.html";
  a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.4-6 8-6s6.8 2 8 6"/></svg><i></i>';
  tools.insertBefore(a, tools.firstChild);
  /* a tap opens the account panel (kd-head.js, loaded on the first tap); without it the link still goes to account.html */
  let hp = null;
  a.addEventListener("click", e => {
    if(e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if(window.KDHead){ KDHead.toggle(a); return; }
    if(!hp) hp = new Promise(res => { const s = document.createElement("script"); s.src = "assets/js/kd-head.js?v=cl1"; s.onload = res; s.onerror = res; document.head.appendChild(s); });
    hp.then(() => { if(window.KDHead) KDHead.toggle(a); else location.href = a.href; });
  }, true);
  const name = () => a.setAttribute("aria-label", lbl[L] || lbl.en); name(); hooks.push(name);
  const count = () => { if(!window.indexedDB) return; const r = indexedDB.open("kd", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("cart", {keyPath:"id"});
    r.onsuccess = () => { try{ const q = r.result.transaction("cart").objectStore("cart").count(); q.onsuccess = () => { $("i", a).textContent = q.result || ""; }; }catch(e){} }; };
  count(); document.addEventListener("kda:cart", count);
})();

/* ---------- a prize code from the game (game.html): ?promo=… or saved on this phone, shown in the order form ---------- */
const PROMO_T = {en:"Your game code {c}: {p} — it is added to the order, we check it when we confirm.",
  fi:"Pelikoodisi {c}: {p} — se lisätään tilaukseen, tarkistamme sen vahvistaessamme.",
  ru:"Твой код из игры {c}: {p} — он добавится к заказу, мы проверим его при подтверждении.",
  uk:"Твій код із гри {c}: {p} — він додасться до замовлення, ми перевіримо його під час підтвердження."};
const PROMO_FREE = {en:"free", fi:"ilmaiseksi", ru:"бесплатно", uk:"безкоштовно"};
KD.promo = () => {
  let o = null;
  try{
    const q = (new URLSearchParams(location.search).get("promo") || "").toUpperCase();
    const saved = JSON.parse(localStorage.getItem("kd_promo") || "null");
    if(saved && saved.until > Date.now()) o = saved;
    if(/^KD[123]-[A-Z0-9]{6}$/.test(q) && (!o || o.code !== q)) o = {code:q, pct:[50, 30, 20][+q[2] - 1]};
  }catch(e){}
  return o;
};
(() => {
  const form = $("#kcForm"), p = KD.promo(); if(!form || !p) return;
  const el = document.createElement("p"); el.className = "bx-promo";
  const msg = form.querySelector("textarea[name=comment]"), at = msg ? msg.closest("label") : form.lastElementChild;
  at.parentNode.insertBefore(el, at);
  const txt = () => { el.innerHTML = esc(PROMO_T[L] || PROMO_T.en).replace("{c}", "<b>" + esc(p.code) + "</b>").replace("{p}", p.pct === 100 ? PROMO_FREE[L] || PROMO_FREE.en : "−" + p.pct + " %"); };
  txt(); hooks.push(txt);
})();
})();

/* ---------- test mode: the site is not selling yet ----------
   A calm ribbon on every page (the opening day) and a note inside every order / payment block, in four languages.
   To switch it off when the shop opens: set TEST_MODE to false. */
(() => {
const TEST_MODE = true;
if(!TEST_MODE || !window.KD) return;
const TM = {
  en:{bar:"Opening 15 February 2027 · look around and try", warn:"<b>Opening on 15 February 2027.</b> We start taking orders then. Nothing is made or sent before that, so please don’t pay for anything yet."},
  fi:{bar:"Avaamme 15.2.2027 · tutustu ja kokeile", warn:"<b>Avaamme 15.2.2027.</b> Silloin alamme ottaa tilauksia vastaan. Sitä ennen mitään ei valmisteta eikä lähetetä, joten älä vielä maksa mitään."},
  ru:{bar:"Открытие 15 февраля 2027 · смотрите и пробуйте", warn:"<b>Открываемся 15 февраля 2027.</b> С этого дня начнём принимать заказы. До открытия ничего не изготавливаем и не отправляем, поэтому пока ничего не оплачивайте."},
  uk:{bar:"Відкриття 15 лютого 2027 · дивіться й пробуйте", warn:"<b>Відкриваємося 15 лютого 2027.</b> З цього дня почнемо приймати замовлення. До відкриття нічого не виготовляємо й не надсилаємо, тож поки нічого не оплачуйте."}
};
const tt = k => (TM[KD.lang] || TM.en)[k];
document.documentElement.classList.add("tm");
const bar = document.createElement("div");
bar.className = "tm-bar"; bar.setAttribute("role", "note");
document.body.insertBefore(bar, document.body.firstChild);
/* at the top of each order form / payment block, and again next to the order button */
const warn = (parent, before) => { const w = document.createElement("p"); w.className = "tm-warn"; w.setAttribute("role", "note"); parent.insertBefore(w, before); return w; };
const warns = [];
["#kcForm", "#kcPayBox", "#accCheckout", "#kcDone"].forEach(q => { const el = document.querySelector(q); if(el && !(q === "#kcDone" && el.querySelector("#kcPayBox"))) warns.push(warn(el, el.firstChild)); });
document.querySelectorAll(".kc-pay").forEach(el => warns.push(warn(el.parentNode, el)));
const txt = () => { bar.textContent = tt("bar"); warns.forEach(w => { w.innerHTML = tt("warn"); }); };
txt(); KD.onLang(txt);
})();
