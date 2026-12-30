/* Karlo_design — Workshop student's cabinet (cabinet.html).
   «Become a student» (name, surname, e-mail or phone, password) or «Sign in»; then the student's card like a game
   profile (photo, level, stars on the medallion, stats, achievements) and the feed of class reports like Instagram.
   Data: Karlo Core (kd-core.js, window.KDC — our own servers, several copies) when it is set up in core-config.js;
   otherwise Firestore students/{uid} through kd-account.js (window.KDA). Both give the same calls. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const PER_LEVEL = 10;                      /* stars on one medallion — a full medallion opens the next level */
const PHONE = "358415778406";

const D = {
en:{cb_kick:"Karlo Workshop · student's cabinet",cb_h1:"My <em>cabinet</em>",cb_lead:"Your level, the stars from the master, achievements and the feed of everything you have made at the classes.",
tab_in:"Sign in",tab_join:"Become a student",f_first:"First name",f_last:"Surname",f_contact:"E-mail or phone",f_contact_ph:"name@mail.com or +358 40 …",f_pw:"Password",f_pw2:"Repeat the password",
f_pw_hint:"At least 6 characters.",f_consent:"I agree that Karlo_design keeps my name, contact and photos for the Workshop cabinet (<a class=\"lnk\" href=\"privacy.html\">privacy</a>). A student under 15 is registered by a parent.",
b_join:"Create my cabinet",b_in:"Sign in",b_forgot:"Forgot the password?",b_out:"Sign out",
e_contact:"Enter an e-mail or a phone number.",e_first:"Enter the first name.",e_pw:"The password must be at least 6 characters.",e_pw2:"The passwords do not match.",e_consent:"Please tick the consent.",
e_exists:"This student already has a cabinet — sign in.",e_bad:"Wrong login or password.",e_net:"No connection. Please try again.",e_many:"Too many attempts. Please wait a minute.",e_any:"Something went wrong. Please try again.",
r_sent:"A link to set a new password has been sent to {e}.",r_phone:"For a phone login the master resets the password — write in WhatsApp.",r_need:"Enter your e-mail above first.",
off:"Student cabinets open as soon as the workshop connects the cloud. Until then, ask the master at the class.",
wait:"Loading…",card_k:"Student's card",lvl:"Level",lv_short:"L{n}",stars:"Stars",classes:"Classes",since:"With us since",next:"{n} more ★ to level {l}",
photo_add:"Add a photo",photo_ch:"Change the photo",motto_ph:"Your motto — e.g. «I make my own things»",motto_save:"Save",
ach_t:"Achievements",a_post1:"First piece",a_post1_d:"The first report in the feed",a_post5:"Five classes",a_post5_d:"Five reports in the feed",a_post10:"Ten pieces",a_post10_d:"Ten reports in the feed",
a_star1:"First star",a_star1_d:"The master gave a star",a_star3:"Three stars",a_star3_d:"Three stars from the master",a_lvl2:"Level 2",a_lvl2_d:"A full medallion — 10 stars",a_photo:"Face of the workshop",a_photo_d:"A photo in the card",
feed_t:"Class reports",feed_d:"After every class take a photo of your piece and add it here.",feed_add:"Add a report",feed_empty:"No reports yet — add the first piece from a class.",
p_photo:"Photo of the piece",p_pick:"Choose a photo",p_title:"Class",p_title_ph:"E.g. Night light",p_day:"Date",p_text:"A few words",p_text_ph:"What you made, what was hard, what you liked",
p_pub:"Publish",p_cancel:"Cancel",p_need:"Choose a photo first.",p_big:"This picture could not be read. Try another photo.",p_busy:"Publishing…",p_del:"Delete the report",p_del_q:"Delete this report?",
med_alt:"Medallion: {n} of {m} stars",close:"Close",prev:"Previous",next_p:"Next",posts_n:"report|reports",locked:"Not yet",
fx_star:"A new star from the master!",fx_stars:"{n} new stars from the master!",fx_lv:"Level {n}! The medallion is full — well done!",fx_ach:"New achievement: {a}",fx_hi:"Welcome back, {n}!",fx_new:"Welcome to the workshop, {n}!"},
fi:{cb_kick:"Karlo Workshop · oppilaan kabinetti",cb_h1:"Oma <em>kabinetti</em>",cb_lead:"Tasosi, mestarin tähdet, saavutukset ja syöte kaikesta, mitä olet tehnyt kursseilla.",
tab_in:"Kirjaudu",tab_join:"Ryhdy oppilaaksi",f_first:"Etunimi",f_last:"Sukunimi",f_contact:"Sähköposti tai puhelin",f_contact_ph:"nimi@mail.com tai +358 40 …",f_pw:"Salasana",f_pw2:"Toista salasana",
f_pw_hint:"Vähintään 6 merkkiä.",f_consent:"Hyväksyn, että Karlo_design säilyttää nimeni, yhteystietoni ja kuvani Workshop-kabinettia varten (<a class=\"lnk\" href=\"privacy.html\">tietosuoja</a>). Alle 15-vuotiaan oppilaan rekisteröi huoltaja.",
b_join:"Luo kabinetti",b_in:"Kirjaudu",b_forgot:"Unohtuiko salasana?",b_out:"Kirjaudu ulos",
e_contact:"Kirjoita sähköposti tai puhelinnumero.",e_first:"Kirjoita etunimi.",e_pw:"Salasanassa on oltava vähintään 6 merkkiä.",e_pw2:"Salasanat eivät täsmää.",e_consent:"Hyväksy suostumus.",
e_exists:"Oppilaalla on jo kabinetti — kirjaudu sisään.",e_bad:"Väärä tunnus tai salasana.",e_net:"Ei yhteyttä. Yritä uudelleen.",e_many:"Liian monta yritystä. Odota hetki.",e_any:"Jokin meni pieleen. Yritä uudelleen.",
r_sent:"Linkki uuden salasanan asettamiseen on lähetetty osoitteeseen {e}.",r_phone:"Puhelintunnuksen salasanan nollaa mestari — kirjoita WhatsAppissa.",r_need:"Kirjoita ensin sähköpostisi yllä.",
off:"Oppilaiden kabinetit avautuvat heti, kun verstas yhdistää pilven. Siihen asti kysy mestarilta kurssilla.",
wait:"Ladataan…",card_k:"Oppilaskortti",lvl:"Taso",lv_short:"L{n}",stars:"Tähdet",classes:"Kurssit",since:"Mukana alkaen",next:"Vielä {n} ★ tasolle {l}",
photo_add:"Lisää kuva",photo_ch:"Vaihda kuva",motto_ph:"Mottosi — esim. «Teen omat juttuni»",motto_save:"Tallenna",
ach_t:"Saavutukset",a_post1:"Ensimmäinen työ",a_post1_d:"Ensimmäinen raportti syötteessä",a_post5:"Viisi kurssia",a_post5_d:"Viisi raporttia syötteessä",a_post10:"Kymmenen työtä",a_post10_d:"Kymmenen raporttia syötteessä",
a_star1:"Ensimmäinen tähti",a_star1_d:"Mestari antoi tähden",a_star3:"Kolme tähteä",a_star3_d:"Kolme tähteä mestarilta",a_lvl2:"Taso 2",a_lvl2_d:"Täysi mitali — 10 tähteä",a_photo:"Verstaan kasvot",a_photo_d:"Kuva kortissa",
feed_t:"Kurssiraportit",feed_d:"Ota jokaisen kurssin jälkeen kuva työstäsi ja lisää se tänne.",feed_add:"Lisää raportti",feed_empty:"Ei vielä raportteja — lisää ensimmäinen työ kurssilta.",
p_photo:"Kuva työstä",p_pick:"Valitse kuva",p_title:"Kurssi",p_title_ph:"Esim. Yövalo",p_day:"Päivä",p_text:"Muutama sana",p_text_ph:"Mitä teit, mikä oli vaikeaa, mistä pidit",
p_pub:"Julkaise",p_cancel:"Peruuta",p_need:"Valitse ensin kuva.",p_big:"Kuvaa ei voitu lukea. Kokeile toista kuvaa.",p_busy:"Julkaistaan…",p_del:"Poista raportti",p_del_q:"Poistetaanko tämä raportti?",
med_alt:"Mitali: {n}/{m} tähteä",close:"Sulje",prev:"Edellinen",next_p:"Seuraava",posts_n:"raportti|raporttia",locked:"Ei vielä",
fx_star:"Uusi tähti mestarilta!",fx_stars:"{n} uutta tähteä mestarilta!",fx_lv:"Taso {n}! Mitali on täynnä — hienoa!",fx_ach:"Uusi saavutus: {a}",fx_hi:"Tervetuloa takaisin, {n}!",fx_new:"Tervetuloa työpajaan, {n}!"},
ru:{cb_kick:"Karlo Workshop · кабинет ученика",cb_h1:"Мой <em>кабинет</em>",cb_lead:"Твой уровень, звёзды от мастера, достижения и лента всего, что ты сделал на мастер-классах.",
tab_in:"Войти в кабинет",tab_join:"Стать учеником",f_first:"Имя",f_last:"Фамилия",f_contact:"Почта или телефон",f_contact_ph:"name@mail.com или +358 40 …",f_pw:"Пароль",f_pw2:"Повторите пароль",
f_pw_hint:"Не меньше 6 символов.",f_consent:"Я согласен(на), что Karlo_design хранит моё имя, контакт и фотографии для кабинета Workshop (<a class=\"lnk\" href=\"privacy.html\">конфиденциальность</a>). Ученика младше 15 лет регистрирует родитель.",
b_join:"Создать кабинет",b_in:"Войти",b_forgot:"Забыли пароль?",b_out:"Выйти",
e_contact:"Введите почту или номер телефона.",e_first:"Введите имя.",e_pw:"Пароль — не меньше 6 символов.",e_pw2:"Пароли не совпадают.",e_consent:"Поставьте галочку согласия.",
e_exists:"У этого ученика уже есть кабинет — войдите.",e_bad:"Неверный логин или пароль.",e_net:"Нет связи. Попробуйте ещё раз.",e_many:"Слишком много попыток. Подождите минуту.",e_any:"Что-то пошло не так. Попробуйте ещё раз.",
r_sent:"Ссылка для нового пароля отправлена на {e}.",r_phone:"Если вход по телефону, пароль сбросит мастер — напишите в WhatsApp.",r_need:"Сначала введите почту в поле выше.",
off:"Кабинеты учеников откроются, как только мастерская подключит облако. А пока спросите мастера на занятии.",
wait:"Загрузка…",card_k:"Карточка ученика",lvl:"Уровень",lv_short:"L{n}",stars:"Звёзды",classes:"Мастер-классы",since:"С нами с",next:"Ещё {n} ★ до уровня {l}",
photo_add:"Добавить фото",photo_ch:"Сменить фото",motto_ph:"Твой девиз — например, «Делаю своими руками»",motto_save:"Сохранить",
ach_t:"Достижения",a_post1:"Первое изделие",a_post1_d:"Первый отчёт в ленте",a_post5:"Пять мастер-классов",a_post5_d:"Пять отчётов в ленте",a_post10:"Десять изделий",a_post10_d:"Десять отчётов в ленте",
a_star1:"Первая звезда",a_star1_d:"Мастер поставил звезду",a_star3:"Три звезды",a_star3_d:"Три звезды от мастера",a_lvl2:"Уровень 2",a_lvl2_d:"Полный медальон — 10 звёзд",a_photo:"Лицо мастерской",a_photo_d:"Фото в карточке",
feed_t:"Отчёты с мастер-классов",feed_d:"После каждого мастер-класса сфотографируй своё изделие и добавь сюда.",feed_add:"Добавить отчёт",feed_empty:"Пока нет отчётов — добавь первое изделие с занятия.",
p_photo:"Фото изделия",p_pick:"Выбрать фото",p_title:"Мастер-класс",p_title_ph:"Например, Ночник",p_day:"Дата",p_text:"Пара слов",p_text_ph:"Что сделал, что было сложно, что понравилось",
p_pub:"Опубликовать",p_cancel:"Отмена",p_need:"Сначала выберите фото.",p_big:"Не получилось прочитать картинку. Попробуйте другое фото.",p_busy:"Публикуем…",p_del:"Удалить отчёт",p_del_q:"Удалить этот отчёт?",
med_alt:"Медальон: {n} из {m} звёзд",close:"Закрыть",prev:"Предыдущий",next_p:"Следующий",posts_n:"отчёт|отчёта|отчётов",locked:"Пока нет",
fx_star:"Новая звезда от мастера!",fx_stars:"Новых звёзд от мастера: {n}!",fx_lv:"Уровень {n}! Медальон собран — молодец!",fx_ach:"Новое достижение: {a}",fx_hi:"С возвращением, {n}!",fx_new:"Добро пожаловать в мастерскую, {n}!"},
uk:{cb_kick:"Karlo Workshop · кабінет учня",cb_h1:"Мій <em>кабінет</em>",cb_lead:"Твій рівень, зірки від майстра, досягнення і стрічка всього, що ти зробив на майстер-класах.",
tab_in:"Увійти в кабінет",tab_join:"Стати учнем",f_first:"Ім'я",f_last:"Прізвище",f_contact:"Пошта або телефон",f_contact_ph:"name@mail.com або +358 40 …",f_pw:"Пароль",f_pw2:"Повторіть пароль",
f_pw_hint:"Не менше 6 символів.",f_consent:"Я погоджуюсь, що Karlo_design зберігає моє ім'я, контакт і фотографії для кабінету Workshop (<a class=\"lnk\" href=\"privacy.html\">конфіденційність</a>). Учня до 15 років реєструє батько чи мати.",
b_join:"Створити кабінет",b_in:"Увійти",b_forgot:"Забули пароль?",b_out:"Вийти",
e_contact:"Введіть пошту або номер телефону.",e_first:"Введіть ім'я.",e_pw:"Пароль — не менше 6 символів.",e_pw2:"Паролі не збігаються.",e_consent:"Поставте позначку згоди.",
e_exists:"У цього учня вже є кабінет — увійдіть.",e_bad:"Невірний логін або пароль.",e_net:"Немає зв'язку. Спробуйте ще раз.",e_many:"Забагато спроб. Зачекайте хвилину.",e_any:"Щось пішло не так. Спробуйте ще раз.",
r_sent:"Посилання для нового пароля надіслано на {e}.",r_phone:"Якщо вхід за телефоном, пароль скине майстер — напишіть у WhatsApp.",r_need:"Спершу введіть пошту в поле вище.",
off:"Кабінети учнів відкриються, щойно майстерня підключить хмару. А поки запитайте майстра на занятті.",
wait:"Завантаження…",card_k:"Картка учня",lvl:"Рівень",lv_short:"L{n}",stars:"Зірки",classes:"Майстер-класи",since:"З нами з",next:"Ще {n} ★ до рівня {l}",
photo_add:"Додати фото",photo_ch:"Змінити фото",motto_ph:"Твій девіз — наприклад, «Роблю своїми руками»",motto_save:"Зберегти",
ach_t:"Досягнення",a_post1:"Перший виріб",a_post1_d:"Перший звіт у стрічці",a_post5:"П'ять майстер-класів",a_post5_d:"П'ять звітів у стрічці",a_post10:"Десять виробів",a_post10_d:"Десять звітів у стрічці",
a_star1:"Перша зірка",a_star1_d:"Майстер поставив зірку",a_star3:"Три зірки",a_star3_d:"Три зірки від майстра",a_lvl2:"Рівень 2",a_lvl2_d:"Повний медальйон — 10 зірок",a_photo:"Обличчя майстерні",a_photo_d:"Фото в картці",
feed_t:"Звіти з майстер-класів",feed_d:"Після кожного майстер-класу сфотографуй свій виріб і додай сюди.",feed_add:"Додати звіт",feed_empty:"Поки немає звітів — додай перший виріб із заняття.",
p_photo:"Фото виробу",p_pick:"Вибрати фото",p_title:"Майстер-клас",p_title_ph:"Наприклад, Нічник",p_day:"Дата",p_text:"Кілька слів",p_text_ph:"Що зробив, що було складно, що сподобалось",
p_pub:"Опублікувати",p_cancel:"Скасувати",p_need:"Спершу виберіть фото.",p_big:"Не вдалося прочитати зображення. Спробуйте інше фото.",p_busy:"Публікуємо…",p_del:"Видалити звіт",p_del_q:"Видалити цей звіт?",
med_alt:"Медальйон: {n} з {m} зірок",close:"Закрити",prev:"Попередній",next_p:"Наступний",posts_n:"звіт|звіти|звітів",locked:"Поки ні",
fx_star:"Нова зірка від майстра!",fx_stars:"Нових зірок від майстра: {n}!",fx_lv:"Рівень {n}! Медальйон зібрано — молодець!",fx_ach:"Нове досягнення: {a}",fx_hi:"З поверненням, {n}!",fx_new:"Ласкаво просимо до майстерні, {n}!"}
};
KD.page(D);
const t = k => KD.t(k), esc = KD.esc;
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");

let me = null, posts = [], stars = [], busy = false;
const B = () => (window.KDC && KDC.configured) ? KDC : window.KDA;
const ACH = [
  {k:"post1", ok:() => posts.length >= 1, ic:"M5 19h14M7 19V9l5-4 5 4v10"},
  {k:"star1", ok:() => stars.length >= 1, ic:"M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"},
  {k:"photo", ok:() => !!(me && me.photo), ic:"M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"},
  {k:"star3", ok:() => stars.length >= 3, ic:"M6 15l-2 5 4-2M18 15l2 5-4-2M12 2l2 4.5 5 .7-3.6 3.5.9 5L12 13.3 7.7 15.7l.9-5L5 7.2l5-.7z"},
  {k:"post5", ok:() => posts.length >= 5, ic:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"},
  {k:"lvl2", ok:() => stars.length >= PER_LEVEL, ic:"M12 2a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM8 15l-2 7 6-3 6 3-2-7"},
  {k:"post10", ok:() => posts.length >= 10, ic:"M3 21l6-6M14 4l6 6-9 9H5v-6z"}
];

/* ---------- small celebrations (look: fx-learn.css): a welcome, a new star, a new level, a new achievement ---------- */
const calm = () => KD.reduce.matches;
const toastEl = document.createElement("div"); toastEl.className = "fx-toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl);
let toastQ = [], toastT = 0;
function toast(list){
  toastQ = toastQ.concat(list); if(toastT || !toastQ.length) return;
  const next = () => {
    if(!toastQ.length){ toastEl.classList.remove("in"); toastT = 0; return; }
    toastEl.innerHTML = `<i aria-hidden="true">★</i><span>${esc(toastQ.shift())}</span>`;
    toastEl.classList.remove("in"); void toastEl.offsetWidth; toastEl.classList.add("in");
    toastT = setTimeout(next, 3200);
  };
  next();
}
let wasOut = false, joined = false, fx = {fresh:0, ach:[], up:false}, lastMed = [0, 1, 0];
/* what is new since this device last showed the card: kept per student in this browser; the first visit only remembers */
function celebrate(){
  const u = (B().user && B().user.uid) || me.uid || "", key = "kd_cb_seen_" + u, ok = ACH.filter(a => a.ok()).map(a => a.k);
  let seen = null; try{ seen = JSON.parse(localStorage.getItem(key) || "null"); localStorage.setItem(key, JSON.stringify({s:stars.length, a:ok})); }catch(e){}
  const q = []; fx = {fresh:0, ach:[], up:false};
  if(wasOut && me.first) q.push(fill(t(joined ? "fx_new" : "fx_hi"), {n:me.first}));
  wasOut = joined = false;
  if(seen){
    const d = stars.length - (seen.s || 0);
    if(d > 0){
      q.push(d > 1 ? fill(t("fx_stars"), {n:d}) : t("fx_star"));
      fx.up = Math.floor(stars.length / PER_LEVEL) > Math.floor((seen.s || 0) / PER_LEVEL);
      if(fx.up) q.push(fill(t("fx_lv"), {n:1 + Math.floor(stars.length / PER_LEVEL)}));
      fx.fresh = Math.min(d, stars.length % PER_LEVEL);
    }
    fx.ach = ok.filter(k => !(seen.a || []).includes(k));
    fx.ach.forEach(k => q.push(fill(t("fx_ach"), {a:t("a_" + k)})));
  }
  if(q.length) setTimeout(() => toast(q), calm() ? 0 : 500);
}

/* ---------- views ---------- */
function show(v){ ["cbOff", "cbWait", "cbAuth", "cbCard"].forEach(id => { $("#" + id).hidden = id !== v; }); }
function tab(which){
  $$(".cb-tabs [data-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === which)));
  $("#cbIn").hidden = which !== "in"; $("#cbJoin").hidden = which !== "join";
  msg("");
}
function msg(s, ok){ const m = $("#cbMsg"); m.innerHTML = s; m.classList.toggle("ok", !!ok); }
function errText(e){
  const c = (e && e.code) || "";
  if(c === "kd/cancel") return "";
  if(c === "kd/contact") return t("e_contact");
  if(c === "auth/email-already-in-use") return t("e_exists");
  if(/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c)) return t("e_bad");
  if(c === "auth/weak-password") return t("e_pw");
  if(c === "auth/too-many-requests") return t("e_many");
  if(c === "auth/network-request-failed" || c === "unavailable") return t("e_net");
  return t("e_any");
}

async function route(){
  if(!B()){ show("cbWait"); return; }
  if(!B().configured){ show("cbOff"); return; }
  if(!B().user){ wasOut = true; show("cbAuth"); tab(location.hash === "#join" ? "join" : "in"); return; }
  show("cbWait");
  try{
    me = await B().student.get();
    if(!me){ show("cbAuth"); tab("join"); joinForSignedIn(); return; }
    [posts, stars] = await Promise.all([B().student.posts(), B().student.stars()]);
  }catch(e){ show("cbAuth"); msg(esc(errText(e))); return; }
  celebrate(); renderCard(); show("cbCard");
  master();
  if(location.hash) history.replaceState(null, "", location.pathname + location.search);
}
/* someone signed in another way (e.g. the shop account) who has no student card yet: only the names are asked */
function joinForSignedIn(){
  const f = $("#cbJoin");
  ["contact", "pw", "pw2"].forEach(n => { const l = f.elements[n].closest("label"); if(l) l.hidden = true; });
  f.dataset.signed = "1";
}

/* ---------- sign-in / sign-up ---------- */
$$(".cb-tabs [data-tab]").forEach(b => b.addEventListener("click", () => { tab(b.dataset.tab); history.replaceState(null, "", "#" + (b.dataset.tab === "join" ? "join" : "login")); }));
$("#cbIn").addEventListener("submit", async e => {
  e.preventDefault(); if(busy) return;
  const f = e.target, c = f.elements.contact.value, p = f.elements.pw.value;
  if(!B().login(c)){ msg(esc(t("e_contact"))); return; }
  busy = true; f.querySelector("button[type=submit]").disabled = true; msg("");
  try{ await B().pw.login(c, p); }catch(err){ msg(esc(errText(err))); }
  busy = false; f.querySelector("button[type=submit]").disabled = false;
});
$("#cbForgot").addEventListener("click", async () => {
  const c = $("#cbIn").elements.contact.value.trim(), l = B().login(c);
  if(!l){ msg(esc(t("r_need"))); return; }
  if(l.kind === "phone" || B().core){ msg(`${esc(t("r_phone"))} <a class="lnk" href="https://wa.me/${PHONE}" target="_blank" rel="noopener">WhatsApp →</a>`); return; }
  try{ await B().pw.reset(c); msg(esc(fill(t("r_sent"), {e:l.contact})), true); }catch(err){ msg(esc(errText(err))); }
});
$("#cbJoin").addEventListener("submit", async e => {
  e.preventDefault(); if(busy) return;
  const f = e.target, v = n => f.elements[n].value.trim(), signed = f.dataset.signed === "1";
  if(!v("first")){ msg(esc(t("e_first"))); return; }
  if(!signed){
    if(!B().login(v("contact"))){ msg(esc(t("e_contact"))); return; }
    if(f.elements.pw.value.length < 6){ msg(esc(t("e_pw"))); return; }
    if(f.elements.pw.value !== f.elements.pw2.value){ msg(esc(t("e_pw2"))); return; }
  }
  if(!f.elements.consent.checked){ msg(esc(t("e_consent"))); return; }
  busy = true; f.querySelector("button[type=submit]").disabled = true; msg("");
  try{
    if(signed){
      const {doc, setDoc, serverTimestamp} = KDA.fs;   /* Firebase only: a shop account without a student card */
      await setDoc(doc(KDA.db(), "students", KDA.user.uid), {first:v("first").slice(0, 40), last:v("last").slice(0, 40),
        contact:(KDA.user.email || "").slice(0, 80), kind:"email", photo:"", lang:KD.lang || "en", consentAt:serverTimestamp(), createdAt:serverTimestamp()});
      joined = true; await route();
    }else{ joined = true; await B().pw.join(v("contact"), f.elements.pw.value, v("first"), v("last")); }
  }catch(err){ msg(esc(errText(err))); }
  busy = false; f.querySelector("button[type=submit]").disabled = false;
});
$("#cbOut").addEventListener("click", () => B().signOut());

/* ---------- the card ---------- */
/* fresh = how many of the n stars are new since the last visit: they come in last, with a ring and rays */
function medallion(n, level, fresh){
  const R = 80, slots = [], fxs = []; fresh = calm() ? 0 : fresh || 0;
  for(let i = 0; i < PER_LEVEL; i++){
    const a = -Math.PI / 2 + i * Math.PI * 2 / PER_LEVEL, x = Math.cos(a) * 62, y = Math.sin(a) * 62, on = i < n, nu = on && i >= n - fresh;
    const pts = []; for(let j = 0; j < 10; j++){ const r = j % 2 ? 4.6 : 10.5, b = -Math.PI / 2 + j * Math.PI / 5; pts.push((x + Math.cos(b) * r).toFixed(1) + "," + (y + Math.sin(b) * r).toFixed(1)); }
    const d = nu ? (n - fresh) * .07 + .6 + (i - n + fresh) * .35 : i * .07;
    slots.push(`<polygon class="${on ? "on" : ""}${nu ? " fresh" : ""}${i === n ? " nx" : ""}" points="${pts.join(" ")}" style="--d:${d.toFixed(2)}s"/>`);
    if(nu) fxs.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" style="--d:${(d + .25).toFixed(2)}s"><circle class="fx-ring" r="11"/><g class="fx-rays">${
      Array.from({length:8}, (_, j) => { const c = Math.cos(j * Math.PI / 4), s = Math.sin(j * Math.PI / 4); return `<line x1="${(c * 14).toFixed(1)}" y1="${(s * 14).toFixed(1)}" x2="${(c * 20).toFixed(1)}" y2="${(s * 20).toFixed(1)}"/>`; }).join("")}</g></g>`);
  }
  return `<svg viewBox="-100 -100 200 200" role="img" aria-label="${esc(fill(t("med_alt"), {n, m:PER_LEVEL}))}">
    <defs><radialGradient id="cbMg" cx="-.3" cy="-.4" r="1.2"><stop offset="0" stop-color="#d9b27a"/><stop offset=".7" stop-color="#9c6b3c"/><stop offset="1" stop-color="#6e4724"/></radialGradient>
    <linearGradient id="cbSh"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff6dc" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="cbClip"><circle r="${R + 12}"/></clipPath></defs>
    <circle r="${R + 12}" fill="url(#cbMg)"/><circle r="${R + 12}" fill="none" stroke="#3b2414" stroke-width="1.4"/>
    <circle r="40" fill="#e6cfa2"/><circle r="40" fill="none" stroke="#7a5230" stroke-width="1"/>
    <text y="-2" text-anchor="middle" class="cb-ml">L${level}</text><text y="18" text-anchor="middle" class="cb-ms">Papa Karlo</text>
    <circle cy="-${R + 2}" r="5" fill="#16110c"/>${slots.join("")}${fxs.join("")}
    <g clip-path="url(#cbClip)" aria-hidden="true"><g transform="rotate(22)"><rect class="fx-sheen" x="-30" y="-130" width="44" height="260" fill="url(#cbSh)"/></g></g></svg>`;
}
const when = ts => { const d = ts && ts.toDate ? ts.toDate() : (ts ? new Date(ts) : null); return d ? d.toLocaleDateString(KD.lang === "uk" ? "uk-UA" : KD.lang || "en", {day:"numeric", month:"long", year:"numeric"}) : "—"; };
function renderCard(){
  const n = stars.length, level = 1 + Math.floor(n / PER_LEVEL), inLv = n % PER_LEVEL, left = PER_LEVEL - inLv;
  const name = [me.first, me.last].filter(Boolean).join(" ");
  $("#cbAva").innerHTML = me.photo ? `<img src="${esc(me.photo)}" alt="">` : `<span>${esc((me.first || "?").slice(0, 1).toUpperCase())}</span>`;
  $("#cbAvaBtn span").textContent = t(me.photo ? "photo_ch" : "photo_add");
  $("#cbName").textContent = name;
  $("#cbLv").textContent = fill(t("lv_short"), {n:level});
  $("#cbStars").innerHTML = Array.from({length:5}, (_, i) => `<i class="${i < Math.min(5, inLv) ? "on" : ""}" style="--i:${i}" aria-hidden="true">★</i>`).join("");
  $("#cbStarsN").textContent = n;
  $("#cbMotto").value = me.motto || "";
  lastMed = [inLv, level, fx.fresh];
  $("#cbMed").innerHTML = medallion(...lastMed);
  /* the bar fills from empty each time the card is drawn */
  const bar = $("#cbBar"), p = (inLv / PER_LEVEL * 100).toFixed(1) + "%";
  if(calm()) bar.style.setProperty("--p", p);
  else{ bar.style.setProperty("--p", "0%"); requestAnimationFrame(() => requestAnimationFrame(() => bar.style.setProperty("--p", p))); }
  $("#cbLv").classList.toggle("up", fx.up && !calm());
  $("#cbNext").textContent = fill(t("next"), {n:left, l:level + 1});
  $("#cbStats").innerHTML = [[t("lvl"), "L" + level], [t("stars"), n], [t("classes"), posts.length], [t("since"), when(me.createdAt)]]
    .map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(String(v))}</b></div>`).join("");
  $("#cbAch").innerHTML = ACH.map((a, i) => { const ok = a.ok(); return `<li class="${ok ? "ok" : ""}${ok && fx.ach.includes(a.k) && !calm() ? " fresh" : ""}" style="--i:${i}" title="${esc(ok ? t("a_" + a.k + "_d") : t("locked") + " · " + t("a_" + a.k + "_d"))}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${a.ic}"/></svg><b>${esc(t("a_" + a.k))}</b><small>${esc(t("a_" + a.k + "_d"))}</small></li>`; }).join("");
  const fm = t("posts_n").split("|"), pr = new Intl.PluralRules(KD.lang || "en").select(posts.length);
  $("#cbPostsN").textContent = posts.length + " " + (fm.length === 3 ? fm[pr === "one" ? 0 : pr === "few" ? 1 : 2] : fm[pr === "one" ? 0 : 1]);
  renderFeed();
  fx = {fresh:0, ach:[], up:false};
}
/* ---------- the master (Karlo Core only): students, stars, passwords, the state of every core ---------- */
let studs = [];
async function master(){
  const box = $("#cbMaster"), on = !!(B().core && KDC.admin); box.hidden = !on; if(!on) return;
  try{ studs = await B().student.all(); }catch(err){ $("#cbMs").innerHTML = `<tr><td colspan="7">${esc(errText(err))}</td></tr>`; return; }
  $("#cbMs").innerHTML = studs.map((x, i) => `<tr><td><b>${esc([x.first, x.last].filter(Boolean).join(" "))}</b></td><td><small>${esc(x.contact)}</small></td>
    <td>L${1 + Math.floor(x.stars.length / PER_LEVEL)}</td><td>★ ${x.stars.length}</td><td>${x.posts}</td>
    <td><input data-mn="${i}" placeholder="за что" maxlength="120" style="width:130px"> <button type="button" class="lnk" data-mg="${i}">+★</button>
      ${x.stars.length ? `<button type="button" class="lnk" data-mt="${i}">−★</button>` : ""}</td>
    <td><button type="button" class="lnk" data-mp="${i}">новый пароль</button></td></tr>`).join("") || `<tr><td colspan="7">—</td></tr>`;
  const cores = await B().student.cores();
  $("#cbCores").innerHTML = cores.map(c => `<div class="${c.up ? "up" : "down"}"><b>${esc(c.node || c.url)}</b><small>${esc(c.url)}</small>
    <span>${c.up ? `работает · записей в журнале: ${c.seq} · учеников: ${c.accounts}` : "не отвечает"}</span></div>`).join("");
}
$("#cbMaster").addEventListener("click", async e => {
  const g = e.target.closest("[data-mg]"), tk = e.target.closest("[data-mt]"), pw = e.target.closest("[data-mp]"), b = g || tk || pw; if(!b) return;
  const x = studs[+(b.dataset.mg || b.dataset.mt || b.dataset.mp)];
  try{
    if(g) await B().student.give(x.id, $(`[data-mn="${g.dataset.mg}"]`).value);
    if(tk) await B().student.take(x.id, x.stars[x.stars.length - 1].id);
    if(pw){ const n = prompt("Новый пароль для " + x.first + " (не меньше 6 символов):"); if(!n) return; await B().student.password(x.id, n); alert("Готово. Скажите ученику новый пароль."); }
  }catch(err){ alert(errText(err)); }
  master();
});
function renderFeed(){
  const add = `<button type="button" class="cb-tile cb-add" id="cbAddTile"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>${esc(t("feed_add"))}</span></button>`;
  $("#cbGrid").innerHTML = add + posts.map((p, i) => `<button type="button" class="cb-tile" style="--i:${i + 1}" data-post="${i}" aria-label="${esc(p.title || when(p.at))}"><img src="${esc(p.img)}" alt="" loading="lazy" decoding="async"></button>`).join("");
  $("#cbEmpty").hidden = posts.length > 0;
}

/* photos are made small in the browser: the avatar 320 px, a report up to 1080 px (a Firestore document holds under 1 MB) */
function readImg(file){
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); res(im); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("img")); };
    im.src = url;
  });
}
function shrink(im, max, square, limit){
  let w = im.naturalWidth, h = im.naturalHeight, sx = 0, sy = 0, sw = w, sh = h;
  if(square){ const s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2; sw = sh = s; w = h = Math.min(max, s); }
  else{ const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); }
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.fillStyle = "#15120f"; g.fillRect(0, 0, w, h); g.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
  /* WebP is 2–3 times lighter than JPEG at the same look; browsers that cannot write it (old Safari) fall back to JPEG */
  const type = c.toDataURL("image/webp", .5).startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
  let q = type === "image/webp" ? .8 : .84, out = c.toDataURL(type, q);
  while(out.length > limit && q > .4){ q -= .08; out = c.toDataURL(type, q); }
  return out.length > limit ? null : out;
}
$("#cbAvaFile").addEventListener("change", async e => {
  const f = e.target.files[0]; e.target.value = ""; if(!f) return;
  try{ const d = shrink(await readImg(f), 320, true, 120000); if(!d) throw 0; await B().student.save({photo:d}); me.photo = d; celebrate(); renderCard(); }
  catch(err){ alert(t("p_big")); }
});
$("#cbMottoF").addEventListener("submit", async e => {
  e.preventDefault(); const v = $("#cbMotto").value.trim().slice(0, 120);
  const b = e.target.querySelector("button"); b.disabled = true;
  try{ await B().student.save({motto:v}); me.motto = v; b.classList.add("done"); setTimeout(() => b.classList.remove("done"), 1400); }catch(err){ alert(errText(err)); }
  b.disabled = false;
});

/* ---------- new report ---------- */
const dlg = $("#cbNew"); let pick = null;
function openNew(){
  pick = null; const f = $("#cbNewF"); f.reset(); f.elements.day.value = new Date().toISOString().slice(0, 10);
  $("#cbPrev").innerHTML = `<span>${esc(t("p_pick"))}</span>`; $("#cbNewMsg").textContent = "";
  dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
}
$("#cbGrid").addEventListener("click", e => {
  if(e.target.closest("#cbAddTile")){ openNew(); return; }
  const b = e.target.closest("[data-post]"); if(b) view(+b.dataset.post);
});
$("#cbFeedAdd").addEventListener("click", openNew);
$("#cbNewFile").addEventListener("change", async e => {
  const f = e.target.files[0]; if(!f) return;
  try{ pick = shrink(await readImg(f), 1080, false, 400000); if(!pick) throw 0;
    $("#cbPrev").innerHTML = `<img src="${pick}" alt="">`; $("#cbNewMsg").textContent = ""; }
  catch(err){ pick = null; $("#cbNewMsg").textContent = t("p_big"); }
});
$("#cbNewF").addEventListener("submit", async e => {
  e.preventDefault(); if(busy) return;
  if(!pick){ $("#cbNewMsg").textContent = t("p_need"); return; }
  const f = e.target; busy = true; const b = f.querySelector("button[type=submit]"); b.disabled = true; $("#cbNewMsg").textContent = t("p_busy");
  try{
    await B().student.addPost({img:pick, title:f.elements.title.value.trim(), text:f.elements.text.value.trim(), day:f.elements.day.value});
    posts = await B().student.posts(); dlg.close(); celebrate(); renderCard();
  }catch(err){ $("#cbNewMsg").textContent = errText(err); }
  busy = false; b.disabled = false;
});
$$("[data-close]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));

/* ---------- a report, full size ---------- */
const vd = $("#cbView"); let cur = 0;
function view(i){
  cur = (i + posts.length) % posts.length; const p = posts[cur];
  $("#cbViewImg").src = p.img;
  $("#cbViewAva").innerHTML = me.photo ? `<img src="${esc(me.photo)}" alt="">` : `<span>${esc((me.first || "?").slice(0, 1).toUpperCase())}</span>`;
  $("#cbViewWho").textContent = [me.first, me.last].filter(Boolean).join(" ");
  $("#cbViewT").textContent = p.title || "";
  $("#cbViewD").textContent = p.day ? new Date(p.day + "T12:00").toLocaleDateString(KD.lang === "uk" ? "uk-UA" : KD.lang || "en", {day:"numeric", month:"long", year:"numeric"}) : when(p.at);
  $("#cbViewTx").textContent = p.text || "";
  $$(".cb-vnav").forEach(b => { b.hidden = posts.length < 2; });
  if(!vd.open) vd.showModal ? vd.showModal() : vd.setAttribute("open", "");
}
$("#cbVPrev").addEventListener("click", () => view(cur - 1));
$("#cbVNext").addEventListener("click", () => view(cur + 1));
vd.addEventListener("keydown", e => { if(e.key === "ArrowLeft") view(cur - 1); if(e.key === "ArrowRight") view(cur + 1); });
let sx0 = null;
vd.addEventListener("touchstart", e => { sx0 = e.touches[0].clientX; }, {passive:true});
vd.addEventListener("touchend", e => { if(sx0 === null) return; const d = e.changedTouches[0].clientX - sx0; sx0 = null; if(Math.abs(d) > 50 && posts.length > 1) view(cur + (d < 0 ? 1 : -1)); });
$("#cbVDel").addEventListener("click", async () => {
  if(!confirm(t("p_del_q"))) return;
  const p = posts[cur];
  try{ await B().student.removePost(p.id); posts.splice(cur, 1); vd.close(); celebrate(); renderCard(); }catch(err){ alert(errText(err)); }
});
[dlg, vd].forEach(d => d.addEventListener("click", e => { if(e.target === d) d.close(); }));

/* ---------- start ---------- */
document.addEventListener("kda:change", () => { if(B() === window.KDA) route(); });
document.addEventListener("kdc:change", route);
KD.onLang(() => { if(me && !$("#cbCard").hidden) renderCard(); });
show("cbWait");
if(B() && B().ready) B().ready.then(route);
/* on a phone the medallion is below the fold: its stars come in when it is first seen */
if(!calm() && "IntersectionObserver" in window){
  const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting && me){ io.unobserve(e.target); e.target.innerHTML = medallion(...lastMed); } }), {rootMargin:"0px 0px -12% 0px"});
  io.observe($("#cbMed"));
}
})();
