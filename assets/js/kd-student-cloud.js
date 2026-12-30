/* Karlo_design — the student's cabinet in the cloud (studio.html «My workshop», box.html): Karlo Core through window.KDC.
   - KDC not configured (core-config.js empty), ?demo=student, or the core does not answer → nothing changes: the cabinet
     stays in this browser exactly as before (a tiny note when the core is down).
   - configured, not signed in → a compact «Sign in / Register» card instead of the cabinet («continue without an account» keeps
     the old local cabinet for this visit).
   - signed in → KDStudent.attach(backend, state): profile (name, photo) via KDC.student, works via KDC.works, stars = the core's
     stars (finished works + the master's stars), so what the master sets shows here. Changes go to an outbox in localStorage
     first (survives a page change, e.g. box.html → studio.html) and are sent in order; the next page sends what is left.
   - first sign-in on a device with local works → offer once to move them into the account (the local copy stays).
   The parent password and the demo payment stay per device (kd-student-parent.js); the work statuses go to the core. */
(() => {
"use strict";
const D = {
en:{scw_q:"Who are we registering?",scw_c:"A child",scw_cs:"up to 17",scw_a:"An adult",scw_cn:"Parental control is on. A parent fills in this form. The child chooses a model, you look at it, approve it with your own password and pay. Nothing goes to the workshop without you. You set the parent password at the first approval.",scw_an:"No parental control. You choose your works and confirm them yourself.",scw_age:"Child's age",scw_cc:"E-mail or parent's phone",scw_f:"First name",scw_cf:"Child's first name",scw_cl:"Child's surname",scw_ac:"E-mail or phone",scw_e:"Enter the child's age, 3 to 17.",scw_ew:"Choose first: a child or an adult.",scw_k1:"I am the child's parent or guardian and I agree that Karlo_design keeps the child's name and age, my contact, the works and photos for the Workshop cabinet (<a class=\"lnk\" href=\"privacy.html\">privacy</a>).",scw_k2:"I am 18 or older and I agree that Karlo_design keeps my name, contact, works and photos for the Workshop cabinet (<a class=\"lnk\" href=\"privacy.html\">privacy</a>).",scw_ch:"Change",scw_as:"18 or older",
  scc_t:"My workshop account",scc_lead:"Sign in and your works and stars are kept in the workshop: the master sees them and lights your stars.",
  scc_in:"Sign in",scc_join:"Register",scc_first:"Child's first name",scc_last:"Surname",scc_contact:"E-mail or parent's phone",scc_contact_ph:"name@mail.com or +358 40 …",
  scc_pw:"Password",scc_pw2:"Repeat the password",scc_pw_hint:"At least 6 characters.",
  scc_consent:"I am the parent (or the student is 15+) and I agree that Karlo_design keeps the name, contact, works and photos for the Workshop cabinet (<a class=\"lnk\" href=\"privacy.html\">privacy</a>).",
  scc_b_in:"Sign in",scc_b_join:"Create my cabinet",scc_local:"Continue without an account (this device only)",scc_forgot:"Forgot the password? The master sets a new one — write in WhatsApp.",
  scc_e_first:"Enter the first name.",scc_e_contact:"Enter an e-mail or a phone number.",scc_e_pw:"The password must be at least 6 characters.",scc_e_pw2:"The passwords do not match.",
  scc_e_consent:"Please tick the consent.",scc_e_exists:"This student already has a cabinet — sign in.",scc_e_bad:"Wrong login or password. Not registered in the workshop yet? Open «Register» — an account from elsewhere on the site does not work here.",scc_e_net:"No connection. Please try again.",
  scc_e_many:"Too many attempts. Please wait a minute.",scc_e_any:"Something went wrong. Please try again.",scc_busy:"One moment…",
  scc_as:"Workshop account",scc_out:"Sign out",scc_master:"Karlo admin",scc_sync:"Saving…",scc_synced:"Saved in the workshop",scc_wait:"No connection — will be saved later",
  scc_signin:"Sign in",scc_only:"Kept on this device only.",scc_down:"The workshop server did not answer. Try again in a minute.",scc_way:"A school or office network may be blocking the sign-in. Open the site over mobile internet, or write to us and we will help you register:",
  scc_load:"Loading your cabinet…",scc_lerr:"Could not load your cabinet.",scc_retry:"Try again",
  scc_mv_t:"Move this device's works into your account?",scc_mv_d:"Works on this device: {n}. The profile comes too if the account has none.",scc_mv_yes:"Move",scc_mv_no:"No, thanks",scc_mv_ok:"Moved to your account!"},
fi:{scw_q:"Kenet rekisteröidään?",scw_c:"Lapsi",scw_cs:"enintään 17 v",scw_a:"Aikuinen",scw_cn:"Vanhemman hallinta on päällä. Lomakkeen täyttää vanhempi. Lapsi valitsee mallin, sinä katsot sen, hyväksyt omalla salasanallasi ja maksat. Ilman sinua verstaalle ei lähde mitään. Vanhemman salasana asetetaan ensimmäisellä hyväksynnällä.",scw_an:"Ei vanhemman hallintaa. Valitset ja vahvistat työsi itse.",scw_age:"Lapsen ikä",scw_cc:"Sähköposti tai huoltajan puhelin",scw_f:"Etunimi",scw_cf:"Lapsen etunimi",scw_cl:"Lapsen sukunimi",scw_ac:"Sähköposti tai puhelin",scw_e:"Anna lapsen ikä, 3–17.",scw_ew:"Valitse ensin: lapsi vai aikuinen.",scw_k1:"Olen lapsen huoltaja ja hyväksyn, että Karlo_design säilyttää lapsen nimen ja iän, yhteystietoni, työt ja kuvat Workshop-kabinettia varten (<a class=\"lnk\" href=\"privacy.html\">tietosuoja</a>).",scw_k2:"Olen vähintään 18-vuotias ja hyväksyn, että Karlo_design säilyttää nimeni, yhteystietoni, työni ja kuvani Workshop-kabinettia varten (<a class=\"lnk\" href=\"privacy.html\">tietosuoja</a>).",scw_ch:"Vaihda",scw_as:"18 v tai yli",
  scc_t:"Oma verstastili",scc_lead:"Kirjaudu, niin työsi ja tähtesi tallentuvat verstaalle: mestari näkee ne ja sytyttää tähtesi.",
  scc_in:"Kirjaudu",scc_join:"Rekisteröidy",scc_first:"Lapsen etunimi",scc_last:"Sukunimi",scc_contact:"Sähköposti tai huoltajan puhelin",scc_contact_ph:"nimi@mail.com tai +358 40 …",
  scc_pw:"Salasana",scc_pw2:"Toista salasana",scc_pw_hint:"Vähintään 6 merkkiä.",
  scc_consent:"Olen huoltaja (tai oppilas on 15+) ja hyväksyn, että Karlo_design säilyttää nimen, yhteystiedon, työt ja kuvat Workshop-kabinettia varten (<a class=\"lnk\" href=\"privacy.html\">tietosuoja</a>).",
  scc_b_in:"Kirjaudu",scc_b_join:"Luo kabinetti",scc_local:"Jatka ilman tiliä (vain tällä laitteella)",scc_forgot:"Unohtuiko salasana? Mestari asettaa uuden — kirjoita WhatsAppissa.",
  scc_e_first:"Kirjoita etunimi.",scc_e_contact:"Kirjoita sähköposti tai puhelinnumero.",scc_e_pw:"Salasanassa on oltava vähintään 6 merkkiä.",scc_e_pw2:"Salasanat eivät täsmää.",
  scc_e_consent:"Hyväksy suostumus.",scc_e_exists:"Oppilaalla on jo kabinetti — kirjaudu sisään.",scc_e_bad:"Väärä tunnus tai salasana. Etkö ole vielä rekisteröitynyt verstaalle? Avaa «Rekisteröidy» — sivuston muu tili ei toimi täällä.",scc_e_net:"Ei yhteyttä. Yritä uudelleen.",
  scc_e_many:"Liian monta yritystä. Odota hetki.",scc_e_any:"Jokin meni pieleen. Yritä uudelleen.",scc_busy:"Hetki…",
  scc_as:"Verstastili",scc_out:"Kirjaudu ulos",scc_master:"Karlo admin",scc_sync:"Tallennetaan…",scc_synced:"Tallennettu verstaalle",scc_wait:"Ei yhteyttä — tallennetaan myöhemmin",
  scc_signin:"Kirjaudu",scc_only:"Tallennetaan vain tälle laitteelle.",scc_down:"Verstaan palvelin ei vastannut. Yritä hetken päästä uudelleen.",scc_way:"Koulun tai työpaikan verkko voi estää kirjautumisen. Avaa sivusto mobiiliverkossa tai kirjoita meille, niin autamme rekisteröitymisessä:",
  scc_load:"Ladataan kabinettia…",scc_lerr:"Kabinettia ei voitu ladata.",scc_retry:"Yritä uudelleen",
  scc_mv_t:"Siirretäänkö tämän laitteen työt tilillesi?",scc_mv_d:"Töitä tällä laitteella: {n}. Myös profiili siirtyy, jos tilillä ei ole sitä.",scc_mv_yes:"Siirrä",scc_mv_no:"Ei kiitos",scc_mv_ok:"Siirretty tilillesi!"},
ru:{scw_q:"Кого регистрируем?",scw_c:"Ребёнка",scw_cs:"до 17 лет",scw_a:"Взрослого",scw_cn:"Родительский контроль включён. Анкету заполняет родитель. Ребёнок выбирает модель, а вы смотрите её, подтверждаете своим паролем и оплачиваете. Без вас в мастерскую ничего не уйдёт. Пароль родителя вы зададите при первом подтверждении.",scw_an:"Родительского контроля нет. Вы сами выбираете и подтверждаете свои работы.",scw_age:"Возраст ребёнка",scw_cc:"Почта или телефон родителя",scw_f:"Имя",scw_cf:"Имя ребёнка",scw_cl:"Фамилия ребёнка",scw_ac:"Почта или телефон",scw_e:"Укажите возраст ребёнка: от 3 до 17.",scw_ew:"Сначала выберите: ребёнок или взрослый.",scw_k1:"Я родитель или опекун и согласен(на), что Karlo_design хранит имя и возраст ребёнка, мой контакт, работы и фото для кабинета Workshop (<a class=\"lnk\" href=\"privacy.html\">конфиденциальность</a>).",scw_k2:"Мне 18 или больше, и я согласен(на), что Karlo_design хранит моё имя, контакт, работы и фото для кабинета Workshop (<a class=\"lnk\" href=\"privacy.html\">конфиденциальность</a>).",scw_ch:"Изменить",scw_as:"18 лет и старше",
  scc_t:"Мой аккаунт мастерской",scc_lead:"Войди — и твои работы и звёзды сохранятся в мастерской: мастер их видит и зажигает тебе звёзды.",
  scc_in:"Войти",scc_join:"Регистрация",scc_first:"Имя ребёнка",scc_last:"Фамилия",scc_contact:"Почта или телефон родителя",scc_contact_ph:"name@mail.com или +358 40 …",
  scc_pw:"Пароль",scc_pw2:"Повторите пароль",scc_pw_hint:"Не меньше 6 символов.",
  scc_consent:"Я родитель (или ученику 15+) и согласен(на), что Karlo_design хранит имя, контакт, работы и фото для кабинета Workshop (<a class=\"lnk\" href=\"privacy.html\">конфиденциальность</a>).",
  scc_b_in:"Войти",scc_b_join:"Создать кабинет",scc_local:"Продолжить без аккаунта (только на этом устройстве)",scc_forgot:"Забыли пароль? Новый поставит мастер — напишите в WhatsApp.",
  scc_e_first:"Введите имя.",scc_e_contact:"Введите почту или номер телефона.",scc_e_pw:"Пароль — не меньше 6 символов.",scc_e_pw2:"Пароли не совпадают.",
  scc_e_consent:"Поставьте галочку согласия.",scc_e_exists:"У этого ученика уже есть кабинет — войдите.",scc_e_bad:"Неверный логин или пароль. Ещё не регистрировались в мастерской? Откройте «Регистрация» — аккаунт из другого раздела сайта здесь не подходит.",scc_e_net:"Нет связи. Попробуйте ещё раз.",
  scc_e_many:"Слишком много попыток. Подождите минуту.",scc_e_any:"Что-то пошло не так. Попробуйте ещё раз.",scc_busy:"Секунду…",
  scc_as:"Аккаунт мастерской",scc_out:"Выйти",scc_master:"Карло админ",scc_sync:"Сохраняю…",scc_synced:"Сохранено в мастерской",scc_wait:"Нет связи — сохраню позже",
  scc_signin:"Войти",scc_only:"Хранится только на этом устройстве.",scc_down:"Сервер мастерской не ответил. Попробуйте ещё раз через минуту.",scc_way:"Вход может блокировать сеть школы или офиса. Откройте сайт через мобильный интернет или напишите нам, и мы поможем с регистрацией:",
  scc_load:"Загружаю кабинет…",scc_lerr:"Не получилось загрузить кабинет.",scc_retry:"Ещё раз",
  scc_mv_t:"Перенести работы с этого устройства в аккаунт?",scc_mv_d:"Работ на этом устройстве: {n}. Профиль тоже перенесётся, если в аккаунте его нет.",scc_mv_yes:"Перенести",scc_mv_no:"Нет, спасибо",scc_mv_ok:"Перенесено в аккаунт!"},
uk:{scw_q:"Кого реєструємо?",scw_c:"Дитину",scw_cs:"до 17 років",scw_a:"Дорослого",scw_cn:"Батьківський контроль увімкнено. Анкету заповнює хтось із батьків. Дитина обирає модель, а ви переглядаєте її, підтверджуєте своїм паролем і оплачуєте. Без вас до майстерні нічого не піде. Пароль батьків ви задасте під час першого підтвердження.",scw_an:"Батьківського контролю немає. Ви самі обираєте й підтверджуєте свої роботи.",scw_age:"Вік дитини",scw_cc:"Пошта або телефон батьків",scw_f:"Ім'я",scw_cf:"Ім'я дитини",scw_cl:"Прізвище дитини",scw_ac:"Пошта або телефон",scw_e:"Вкажіть вік дитини: від 3 до 17.",scw_ew:"Спочатку оберіть: дитина чи дорослий.",scw_k1:"Я один із батьків або опікун і погоджуюсь, що Karlo_design зберігає ім'я та вік дитини, мій контакт, роботи й фото для кабінету Workshop (<a class=\"lnk\" href=\"privacy.html\">конфіденційність</a>).",scw_k2:"Мені 18 або більше, і я погоджуюсь, що Karlo_design зберігає моє ім'я, контакт, роботи й фото для кабінету Workshop (<a class=\"lnk\" href=\"privacy.html\">конфіденційність</a>).",scw_ch:"Змінити",scw_as:"18 років і старше",
  scc_t:"Мій акаунт майстерні",scc_lead:"Увійди — і твої роботи та зірки збережуться в майстерні: майстер їх бачить і запалює тобі зірки.",
  scc_in:"Увійти",scc_join:"Реєстрація",scc_first:"Ім'я дитини",scc_last:"Прізвище",scc_contact:"Пошта або телефон батьків",scc_contact_ph:"name@mail.com або +358 40 …",
  scc_pw:"Пароль",scc_pw2:"Повторіть пароль",scc_pw_hint:"Не менше 6 символів.",
  scc_consent:"Я батько/мати (або учню 15+) і погоджуюсь, що Karlo_design зберігає ім'я, контакт, роботи й фото для кабінету Workshop (<a class=\"lnk\" href=\"privacy.html\">конфіденційність</a>).",
  scc_b_in:"Увійти",scc_b_join:"Створити кабінет",scc_local:"Продовжити без акаунта (лише на цьому пристрої)",scc_forgot:"Забули пароль? Новий поставить майстер — напишіть у WhatsApp.",
  scc_e_first:"Введіть ім'я.",scc_e_contact:"Введіть пошту або номер телефону.",scc_e_pw:"Пароль — не менше 6 символів.",scc_e_pw2:"Паролі не збігаються.",
  scc_e_consent:"Поставте позначку згоди.",scc_e_exists:"У цього учня вже є кабінет — увійдіть.",scc_e_bad:"Невірний логін або пароль. Ще не реєструвалися в майстерні? Відкрийте «Реєстрація» — акаунт з іншого розділу сайту тут не підходить.",scc_e_net:"Немає зв'язку. Спробуйте ще раз.",
  scc_e_many:"Забагато спроб. Зачекайте хвилину.",scc_e_any:"Щось пішло не так. Спробуйте ще раз.",scc_busy:"Секунду…",
  scc_as:"Акаунт майстерні",scc_out:"Вийти",scc_master:"Карло адмін",scc_sync:"Зберігаю…",scc_synced:"Збережено в майстерні",scc_wait:"Немає зв'язку — збережу пізніше",
  scc_signin:"Увійти",scc_only:"Зберігається лише на цьому пристрої.",scc_down:"Сервер майстерні не відповів. Спробуйте ще раз за хвилину.",scc_way:"Вхід може блокувати мережа школи чи офісу. Відкрийте сайт через мобільний інтернет або напишіть нам, і ми допоможемо з реєстрацією:",
  scc_load:"Завантажую кабінет…",scc_lerr:"Не вдалося завантажити кабінет.",scc_retry:"Ще раз",
  scc_mv_t:"Перенести роботи з цього пристрою в акаунт?",scc_mv_d:"Робіт на цьому пристрої: {n}. Профіль теж перенесеться, якщо в акаунті його немає.",scc_mv_yes:"Перенести",scc_mv_no:"Ні, дякую",scc_mv_ok:"Перенесено в акаунт!"}
};
/* the printed banner's gift (QR code → ?join=1&src=banner): a star + a wooden medallion by post; the address is optional */
const G = {
en:{scg_t:"Gift for registering through the banner",scg_d:"A star in your cabinet and a real wooden medallion by post — for everyone who registers before 15 February 2027.",
  scg_addr:"Address for the medallion (optional)",scg_name:"Recipient",scg_street:"Street and house",scg_zip:"Postcode",scg_city:"City",
  scg_ok:"I agree that Karlo_design uses this address only to post the medallion and deletes it after sending.",scg_e:"Fill in the whole address and tick the agreement — or leave the address empty.",
  scg_later:"No address now? Write to us in WhatsApp later."},
fi:{scg_t:"Lahja bannerin kautta rekisteröityneille",scg_d:"Tähti kabinettiin ja oikea puinen mitali postitse — kaikille, jotka rekisteröityvät ennen 15.2.2027.",
  scg_addr:"Osoite mitalia varten (vapaaehtoinen)",scg_name:"Vastaanottaja",scg_street:"Katuosoite",scg_zip:"Postinumero",scg_city:"Kaupunki",
  scg_ok:"Hyväksyn, että Karlo_design käyttää osoitetta vain mitalin lähettämiseen ja poistaa sen lähetyksen jälkeen.",scg_e:"Täytä koko osoite ja hyväksy ehto — tai jätä osoite tyhjäksi.",
  scg_later:"Eikö osoitetta nyt? Kirjoita meille myöhemmin WhatsAppissa."},
ru:{scg_t:"Подарок за регистрацию по баннеру",scg_d:"Звезда в кабинете и настоящий деревянный медальон по почте — всем, кто зарегистрируется до 15 февраля 2027.",
  scg_addr:"Адрес для медальона (необязательно)",scg_name:"Получатель",scg_street:"Улица и дом",scg_zip:"Индекс",scg_city:"Город",
  scg_ok:"Согласен(на), что Karlo_design использует адрес только для отправки медальона и удалит его после отправки.",scg_e:"Заполните адрес полностью и поставьте галочку — или оставьте адрес пустым.",
  scg_later:"Нет адреса под рукой? Напишите нам позже в WhatsApp."},
uk:{scg_t:"Подарунок за реєстрацію через банер",scg_d:"Зірка в кабінеті та справжній дерев'яний медальйон поштою — усім, хто зареєструється до 15 лютого 2027.",
  scg_addr:"Адреса для медальйона (необов'язково)",scg_name:"Отримувач",scg_street:"Вулиця й будинок",scg_zip:"Індекс",scg_city:"Місто",
  scg_ok:"Погоджуюсь, що Karlo_design використовує адресу лише для надсилання медальйона й видалить її після відправлення.",scg_e:"Заповніть адресу повністю й поставте позначку — або залиште адресу порожньою.",
  scg_later:"Немає адреси під рукою? Напишіть нам пізніше у WhatsApp."}
};
Object.keys(G).forEach(l => Object.assign(D[l], G[l]));
window.STUDIO_DICT = window.STUDIO_DICT || {};
Object.keys(D).forEach(l => { window.STUDIO_DICT[l] = Object.assign(window.STUDIO_DICT[l] || {}, D[l]); });

const $ = (s, r = document) => r.querySelector(s);
const lang = () => (window.KD && KD.lang) || "en";
const t = k => (D[lang()] && D[lang()][k]) ?? D.en[k] ?? k;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
const ls = {get(k){ try{ return JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ return null; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } }, rm(k){ try{ localStorage.removeItem(k); }catch(e){} }};
const SKIP = "kd_sc_skip";                           /* sessionStorage: «continue without an account» for this visit */
const OUT = uid => "kd_sc_out_" + uid;               /* localStorage: changes not yet confirmed by the core */
const ASKED = uid => "kd_sc_moved_" + uid;           /* localStorage: the «move local works» question was answered */
const NET = c => c === "unavailable" || c === "auth/network-request-failed";

let mode = "local";        /* local | wait | gate | cloud | down */
/* ?join (QR on the printed banner) opens the «Register» tab and scrolls to it */
const JOIN = /[?&]join(=|&|$)/.test(location.search) || location.hash === "#join";
let joinScrolled = false;
/* ?src=banner (the banner's QR code): kept for this visit, so a language switch or a page change does not lose it */
const SRC = (() => { let v = new URLSearchParams(location.search).get("src") || ""; try{ if(v) sessionStorage.setItem("kd_src", v); else v = sessionStorage.getItem("kd_src") || ""; }catch(e){} return v === "banner" ? "banner" : ""; })();
const LAUNCH = Date.parse((window.KD_STUDENT_CFG || {}).launch || "2027-02-15T00:00:00+02:00");
const gift = () => SRC === "banner" && Date.now() < LAUNCH + 864e5;
let who = "", tabNow = JOIN ? "join" : "in", msg = "", busy = false, sync = "", loadErr = false, moveMsg = "";
let uid = "", base = {}, srv = {}, prof = {}, starList = [], fresh = new Set(), queue = [], flushing = false, retryT = 0, profT = 0;

/* ---------- the cloud backend handed to kd-student.js ---------- */
/* what the core gets for a work: our fields, pictures as the hash when they did not change (the core keeps the file) */
function payload(w){
  const o = {}, s = srv[w.id] || {};
  Object.keys(w).forEach(k => { if(k[0] !== "_" && !/^(thumbHash|photoHash)$/.test(k)) o[k] = w[k]; });
  if(o.thumb && s.thumbHash && o.thumb === s.thumb) o.thumb = s.thumbHash;
  if(o.photo && s.photoHash && o.photo === s.photo) o.photo = s.photoHash;
  return o;
}
const sig = w => JSON.stringify(payload(w));
const back = {
  save(S){
    /* profile: first / last after a short pause, the photo at once */
    const p = S.profile || {};
    if(p.first !== prof.first || p.last !== prof.last || p.photo !== prof.photo){ clearTimeout(profT); profT = setTimeout(sendProfile, 700); }
    /* works: new or changed → put, gone → remove */
    const ids = new Set();
    (S.works || []).forEach(w => {
      if(!w || !w.id) return; ids.add(w.id);
      const s = sig(w);
      if(base[w.id] !== s){
        if(w.status === "done" && !(base[w.id] && JSON.parse(base[w.id]).status === "done")) fresh.add(w.id);
        enqueue({op:"put", id:w.id, work:payload(w)});
      }
    });
    Object.keys(base).forEach(id => { if(!ids.has(id)) enqueue({op:"del", id}); });
    kick();
    return true;
  },
  /* the core's stars, plus a work finished just now that the core has not starred yet (so the star lights at once) */
  stars(S){
    const notes = new Set(starList.map(s => s && s.note));
    let n = starList.length;
    fresh.forEach(id => { if(!notes.has("work:" + id)) n++; });
    return n;
  }
};
function enqueue(op){
  queue = queue.filter(o => o.id !== op.id).concat(op);
  base[op.id] = op.op === "put" ? JSON.stringify(op.work) : undefined;
  if(op.op === "del") delete base[op.id];
  if(uid) ls.set(OUT(uid), queue);
}
function kick(){ clearTimeout(retryT); retryT = setTimeout(flush, 30); }
async function flush(){
  if(flushing || !uid || !queue.length) return;
  flushing = true; status("sync");
  let stopped = false, starsMayChange = false;
  while(queue.length){
    const op = queue[0];
    try{
      if(op.op === "put"){
        const r = await KDC.works.put(op.work);
        afterPut(op, r || {});
        if(op.work.status === "done") starsMayChange = true;
      }else await KDC.works.remove(op.id);
    }catch(e){
      if(NET(e.code)){ stopped = true; break; }
      if(e.code === "kd/auth") { stopped = true; break; }
      if(/^kd\/(level|unfinished|week)$/.test(e.code) && op.op === "put" && !srv[op.id] && window.KDStudent){   /* a higher level is needed: the core did not save the work, so do not show it */
        const S = KDStudent.state(); S.works = S.works.filter(x => !(x && x.id === op.id)); delete base[op.id]; KDStudent.render(); if(window.KDWeek && e.code !== "kd/level") KDWeek.stop(e.code.slice(3)); }
      console.warn("Karlo Core: a change was not accepted", op.id, e.code);   /* a refused change is dropped, the rest go on */
    }
    queue = queue.filter(o => o !== op);
    ls.set(OUT(uid), queue); if(!queue.length) ls.rm(OUT(uid));
  }
  flushing = false;
  if(stopped){ status("wait"); clearTimeout(retryT); retryT = setTimeout(flush, 15000); return; }
  status("ok");
  if(starsMayChange) refreshStars();
}
/* the saved work comes back with picture addresses: show those and send only the hash next time */
function afterPut(op, r){
  const S = window.KDStudent && KDStudent.state(), w = S && S.works.find(x => x && x.id === op.id);
  const s = srv[op.id] = Object.assign({}, srv[op.id]);
  ["thumb", "photo"].forEach(k => {
    const H = k + "Hash";
    if(r[H]){
      s[H] = r[H]; s[k] = r[k] || s[k];
      if(w && r[k] && w[k] === op.work[k]) w[k] = r[k];       /* still the same picture: show the core's copy */
    }
  });
  /* what the core holds now; a change made meanwhile still differs from it and goes with the next save */
  if(op.id in base) base[op.id] = JSON.stringify(Object.assign({}, op.work, picHashes(op.work, s)));
}
const picHashes = (o, s) => { const x = {}; if(o.thumb && s.thumbHash && /^data:/.test(o.thumb)) x.thumb = s.thumbHash; if(o.photo && s.photoHash && /^data:/.test(o.photo)) x.photo = s.photoHash; return x; };
async function sendProfile(){
  const p = (window.KDStudent && KDStudent.state().profile) || {}, o = {};
  if(p.first !== prof.first) o.first = p.first || "";
  if(p.last !== prof.last) o.last = p.last || "";
  if(p.photo !== prof.photo && /^data:image\//.test(p.photo || "")) o.photo = p.photo;
  if(!Object.keys(o).length) return;
  status("sync");
  try{ await KDC.student.save(o); Object.assign(prof, o); status(queue.length ? "sync" : "ok"); }
  catch(e){ status(NET(e.code) ? "wait" : "ok"); if(NET(e.code)){ clearTimeout(profT); profT = setTimeout(sendProfile, 15000); } }
}
async function refreshStars(){
  try{ if(KDC.refresh) KDC.refresh(); starList = (await KDC.student.stars()) || []; fresh.forEach(id => { if(starList.some(s => s.note === "work:" + id)) fresh.delete(id); }); }catch(e){}
  if(mode === "cloud" && window.KDStudent) KDStudent.render();
}

/* ---------- loading the account into the cabinet ---------- */
async function load(){
  const me = await KDC.student.get();
  if(!me) throw Object.assign(new Error("me"), {code:"kd/me"});
  uid = (KDC.user && KDC.user.uid) || me.uid || "";
  queue = (ls.get(OUT(uid)) || []).filter(o => o && o.id && (o.op === "del" || o.work));
  /* what this browser still owes the core goes first */
  if(queue.length){ flushing = false; await flush(); }
  const [works, stars] = await Promise.all([KDC.works.list(), KDC.student.stars()]);
  starList = stars || []; fresh = new Set(); base = {}; srv = {};
  const list = (works || []).filter(w => w && w.id).map(w => {
    srv[w.id] = {thumb:w.thumb || "", photo:w.photo || "", thumbHash:w.thumbHash || "", photoHash:w.photoHash || ""};
    const o = Object.assign({}, w); delete o.thumbHash; delete o.photoHash;
    Object.keys(o).forEach(k => { if(o[k] === null || o[k] === undefined) delete o[k]; });
    return o;
  });
  /* changes still waiting (offline) stay on top of what the core sent */
  queue.forEach(op => { const i = list.findIndex(w => w.id === op.id);
    if(op.op === "del"){ if(i >= 0) list.splice(i, 1); } else if(i >= 0) list[i] = Object.assign({}, list[i], op.work); else list.push(Object.assign({}, op.work)); });
  list.forEach(w => { base[w.id] = sig(w); });
  queue.forEach(op => { if(op.op === "put") base[op.id] = JSON.stringify(op.work); });
  prof = {first:me.first || "", last:me.last || "", photo:me.photo || ""};
  return {v:1, profile:Object.assign({}, prof), works:list};
}

/* ---------- the view: a card at the top of #me ---------- */
let box = null;
function host(){
  if(box && box.isConnected) return box;
  const w = $("#me .wrap"); if(!w) return null;
  box = document.createElement("div"); box.className = "scc"; box.id = "scc"; box.setAttribute("aria-live", "polite");
  w.prepend(box);
  return box;
}
function setMode(m){
  mode = m;
  /* «My workshop»: not signed in = a guest (owner, Dec 2026) — students' works, what the section is, sign in / register */
  document.documentElement.classList.toggle("kd-guest", !!(window.KDC && KDC.configured && !(window.KDStudent && KDStudent.demo)) && m !== "cloud");
  const me = $("#me"); if(me){ me.classList.toggle("scc-lock", m === "gate" || m === "wait"); me.classList.toggle("scc-on", m === "cloud"); }
  draw();
}
function status(s){ sync = s; const b = $("#sccSync"); if(b) b.textContent = s === "sync" ? t("scc_sync") : s === "wait" ? t("scc_wait") : s === "ok" ? t("scc_synced") : ""; if(b) b.className = "scc-sync " + s; }
function draw(){
  const b = host(); if(!b) return;
  if(mode === "wait"){ b.innerHTML = `<p class="scc-load">${loadErr ? `${esc(t("scc_lerr"))} <button type="button" class="lnk scc-retry">${esc(t("scc_retry"))}</button>` : esc(t("scc_load"))}</p>`; return; }
  if(mode === "down"){ b.innerHTML = `<p class="scc-mini scc-down">${esc(t("scc_down"))} <button type="button" class="lnk scc-signin">${esc(t("scc_signin"))}</button></p>`; return; }
  if(mode === "local"){
    b.innerHTML = window.KDC && KDC.configured && !(window.KDStudent && KDStudent.demo)
      ? `<p class="scc-mini"><span>${esc(t("scc_only"))}</span> <button type="button" class="lnk scc-signin">${esc(t("scc_signin"))}</button></p>` : "";
    return;
  }
  if(mode === "cloud"){
    const n = KDC.user && KDC.user.name;
    b.innerHTML = `<div class="scc-bar"><span class="scc-cloud" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.1 4.5 4.5 0 0 0 7 18z"/></svg></span>
      <span class="scc-who"><b>${esc(t("scc_as"))}</b>${n ? `<small>${esc(n)}</small>` : ""}</span>
      <span class="scc-sync" id="sccSync" role="status"></span>
      <button type="button" class="lnk scc-out">${esc(t("scc_out"))}</button></div>${KDC.admin ? `<p class="scc-master"><b>Вы вошли как мастер.</b> <a class="btn pri scc-admin" href="master.html#overview"><span>⚙ Карло админ</span><span class="ar"></span></a></p>` : ""}${moveCard()}`;
    status(sync);
    return;
  }
  /* the gate: sign in / register (typed values survive a redraw, e.g. a language switch or an error) */
  const j = tabNow === "join", kid = who !== "adult", keep = {}, old = $("#sccForm");
  if(old) Array.from(old.elements).forEach(i => { if(i.name && i.type !== "radio") keep[i.name] = i.type === "checkbox" ? i.checked : i.value; });
  b.innerHTML = `<section class="scc-gate" aria-labelledby="sccT">
    <h2 class="scc-t" id="sccT">${esc(t("scc_t"))}</h2>
    <p class="scc-lead">${esc(t("scc_lead"))}</p>
    <div class="scc-tabs" role="tablist">
      <button type="button" role="tab" data-scc-tab="in" aria-selected="${!j}">${esc(t("scc_in"))}</button>
      <button type="button" role="tab" data-scc-tab="join" aria-selected="${j}">${esc(t("scc_join"))}</button></div>
    <form class="scc-form" id="sccForm" novalidate>
      ${j ? `<fieldset class="scc-whob"><legend>${esc(t("scw_q"))}</legend>${[["child", "🧒", "c", "cs"], ["adult", "🧑", "a", "as"]].map(([v, i, a, b]) => `<label><input type="radio" name="who" value="${v}"${who === v ? " checked" : ""}><span><i aria-hidden="true">${i}</i><b>${esc(t("scw_" + a))}</b><small>${esc(t("scw_" + b))}</small></span></label>`).join("")}</fieldset>
        ${who ? `<p class="scc-pc${kid ? "" : " off"}"><i aria-hidden="true">${kid ? "🛡️" : "✓"}</i><span>${esc(t(kid ? "scw_cn" : "scw_an"))}</span></p>` : ""}` : ""}
      <div class="scc-rest"${j && !who ? " hidden" : ""}>
      ${j ? `<div class="scc-two"><label><span>${esc(t(kid ? "scw_cf" : "scw_f"))}</span><input name="first" autocomplete="given-name" maxlength="40" required></label>
        <label><span>${esc(t(kid ? "scw_cl" : "scc_last"))}</span><input name="last" autocomplete="family-name" maxlength="40"></label></div>
        ${kid ? `<label class="scc-age"><span>${esc(t("scw_age"))}</span><input name="age" type="number" inputmode="numeric" min="3" max="17" step="1" required></label>` : ""}` : ""}
      <label><span>${esc(t(!j ? "scc_contact" : kid ? "scw_cc" : "scw_ac"))}</span><input name="contact" autocomplete="username" inputmode="email" required placeholder="${esc(t("scc_contact_ph"))}"></label>
      ${j ? `<div class="scc-two"><label><span>${esc(t("scc_pw"))}</span><input name="pw" type="password" autocomplete="new-password" minlength="6" required></label>
        <label><span>${esc(t("scc_pw2"))}</span><input name="pw2" type="password" autocomplete="new-password" minlength="6" required></label></div>
        <small class="scc-hint">${esc(t("scc_pw_hint"))}</small>
        <label class="scc-chk"><input type="checkbox" name="consent"><span>${t(kid ? "scw_k1" : "scw_k2")}</span></label>
        ${gift() ? `<fieldset class="scc-gift"><legend>🎁 ${esc(t("scg_t"))}</legend><p>${esc(t("scg_d"))}</p>
          <b class="scc-gh">${esc(t("scg_addr"))}</b>
          <label><span>${esc(t("scg_name"))}</span><input name="g_name" autocomplete="name" maxlength="80"></label>
          <label><span>${esc(t("scg_street"))}</span><input name="g_street" autocomplete="street-address" maxlength="120"></label>
          <div class="scc-two"><label><span>${esc(t("scg_zip"))}</span><input name="g_zip" autocomplete="postal-code" inputmode="numeric" maxlength="12"></label>
          <label><span>${esc(t("scg_city"))}</span><input name="g_city" autocomplete="address-level2" maxlength="60"></label></div>
          <label class="scc-chk"><input type="checkbox" name="g_ok"><span>${esc(t("scg_ok"))}</span></label>
          <small class="scc-hint">${esc(t("scg_later"))}</small></fieldset>` : ""}`
      : `<label><span>${esc(t("scc_pw"))}</span><input name="pw" type="password" autocomplete="current-password" required></label>`}
      <button class="btn pri scc-go" type="submit"${busy ? " disabled" : ""}><span>${esc(busy ? t("scc_busy") : t(j ? "scc_b_join" : "scc_b_in"))}</span><span class="ar"></span></button></div>
      <p class="err scc-msg" role="alert">${esc(msg)}</p>
      <p class="scc-small scc-way"${wayOn() ? "" : " hidden"}>${esc(t("scc_way"))} <a href="https://wa.me/358415778406" target="_blank" rel="noopener">WhatsApp</a> · <a href="tel:+358415778406">+358 41 577 8406</a></p>
      ${j ? "" : `<p class="scc-small">${esc(t("scc_forgot"))}</p>`}
    </form>
  </section>`;
  const F = $("#sccForm");
  Object.keys(keep).forEach(n => { const i = F.elements[n]; if(!i || i.type === "checkbox" && i.checked === keep[n]) return; if(i.type === "checkbox") i.checked = keep[n]; else i.value = keep[n]; });
  if(JOIN && !joinScrolled){ joinScrolled = true; const g = $(".scc-gate"); if(g) setTimeout(() => g.scrollIntoView({behavior:"auto", block:"start"}), 300); }
}
function moveCard(){
  if(moveMsg) return `<p class="scc-mini scc-moved" role="status">${esc(moveMsg)}</p>`;
  const n = movable().length;
  if(!uid || ls.get(ASKED(uid)) || !n) return "";
  return `<div class="scc-move"><div><b>${esc(t("scc_mv_t"))}</b><small>${esc(fill(t("scc_mv_d"), {n}))}</small></div>
    <div class="scc-mvb"><button type="button" class="btn pri sm scc-mv-yes">${esc(t("scc_mv_yes"))}</button><button type="button" class="lnk scc-mv-no">${esc(t("scc_mv_no"))}</button></div></div>`;
}
/* this device's works that the account does not have yet */
function movable(){
  if(!window.KDStudent) return [];
  const have = new Set(KDStudent.state().works.map(w => w && w.id));
  /* finished ones all; an unfinished one only if the week rule lets it in (kd-week.js) */
  const L = KDStudent.local().works.filter(w => w && w.id && !have.has(w.id)), D = L.filter(w => w.status === "done"), U = L.filter(w => w.status !== "done").slice(-1);
  return D.concat(window.KDWeek && !KDC.admin && KDWeek.of(KDStudent.state().works.concat(D)) ? [] : U);
}
function move(){
  const loc = KDStudent.local(), list = movable();
  KDStudent.update(S => {
    list.forEach(w => S.works.push(JSON.parse(JSON.stringify(w))));
    if(!S.profile.first && !S.profile.last){ S.profile.first = loc.profile.first || ""; S.profile.last = loc.profile.last || ""; }
    if(!S.profile.photo && loc.profile.photo) S.profile.photo = loc.profile.photo;
  });
  ls.set(ASKED(uid), {at:Date.now(), n:list.length});
  moveMsg = t("scc_mv_ok"); draw(); setTimeout(() => { moveMsg = ""; draw(); }, 4000);
}

/* the server did not answer: a school or office network may stand in between — say what to do instead */
const wayOn = () => !!msg && (msg === t("scc_down") || msg === t("scc_e_net"));
function errText(e){
  const c = (e && e.code) || "";
  if(c === "kd/cancel") return "";
  if(c === "kd/contact") return t("scc_e_contact");
  if(c === "auth/email-already-in-use") return t("scc_e_exists");
  if(/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return t("scc_e_bad");
  if(c === "auth/weak-password") return t("scc_e_pw");
  if(c === "kd/age") return t("scw_e");
  if(c === "kd/consent") return t("scc_e_consent");
  if(c === "auth/too-many-requests") return t("scc_e_many");
  if(NET(c)) return t("scc_e_net");
  return t("scc_e_any");
}
/* child or adult: the first question of the registration (owner, Dec 30 2026) */
document.addEventListener("change", e => { if(e.target.name === "who" && e.target.closest("#sccForm")){ who = e.target.value; msg = ""; const k = document.querySelector("#sccForm [name=consent]"); if(k) k.checked = false; draw(); const r = document.querySelector(`#sccForm [name=who][value=${who}]`); if(r) r.focus(); } });
async function submit(f){
  const v = n => (f.elements[n] && f.elements[n].value || "").trim(), j = tabNow === "join";
  const bad = (k, n) => { msg = t(k); draw(); const i = $("#sccForm") && $("#sccForm").elements[n]; if(i && i.setAttribute){ i.setAttribute("aria-invalid", "true"); i.focus(); } };
  if(j && !who) return bad("scw_ew", "who");
  const age = Math.round(+v("age")) || 0;
  if(j && !v("first")) return bad("scc_e_first", "first");
  if(j && who === "child" && !(age >= 3 && age <= 17)) return bad("scw_e", "age");
  if(!KDC.login(v("contact"))) return bad("scc_e_contact", "contact");
  const pw = f.elements.pw.value;
  if(pw.length < 6) return bad("scc_e_pw", "pw");
  if(j && pw !== f.elements.pw2.value) return bad("scc_e_pw2", "pw2");
  if(j && !f.elements.consent.checked) return bad("scc_e_consent", "consent");
  let addr = null;
  if(j && gift()){
    const a = {name:v("g_name"), street:v("g_street"), zip:v("g_zip"), city:v("g_city")};
    if(Object.values(a).some(Boolean)){
      const miss = ["name", "street", "zip", "city"].find(k => !a[k]);
      if(miss) return bad("scg_e", "g_" + miss);
      if(!f.elements.g_ok.checked) return bad("scg_e", "g_ok");
      addr = a;
    }
  }
  busy = true; msg = ""; draw();
  try{
    if(j){
      await KDC.pw.join(v("contact"), pw, v("first"), v("last"), {src:SRC, who, age});
      if(KDC.welcome) KDC.welcome({src:SRC, addr});          /* the letter (and the medallion address) — never blocks the cabinet */
    }
    else await KDC.pw.login(v("contact"), pw);
    busy = false;                     /* kdc:change takes it from here */
  }catch(e){ busy = false; msg = errText(e); draw(); }
}

/* ---------- routing ---------- */
let routing = 0, routedFor = null;
async function route(){
  const my = ++routing;
  routedFor = KDC.user ? KDC.user.uid : "";
  if(KDC.user){
    if(mode === "cloud" && uid === KDC.user.uid) return;
    setMode("wait"); loadErr = false; draw();
    try{
      const st = await load();
      if(my !== routing) return;
      KDStudent.attach(back, st);
      setMode("cloud");
    }catch(e){
      if(my !== routing) return;
      if(NET(e.code)){ uid = ""; KDStudent.detach(); setMode("down"); return; }
      loadErr = true; setMode("wait");
    }
    return;
  }
  /* signed out */
  if(KDStudent.cloud()) KDStudent.detach();
  uid = ""; queue = []; base = {}; srv = {}; starList = []; fresh = new Set();
  try{ sessionStorage.removeItem(SKIP); }catch(x){}
  /* is any core there at all? if not, the cabinet just stays on this device */
  let up = true;
  try{ const c = KDC.student.cores ? await KDC.student.cores() : [{up:true}]; up = c.some(x => x && x.up); }catch(e){ up = true; }
  if(my !== routing) return;
  if(!up && !msg) msg = t("scc_down");
  setMode("gate");
  /* a slow phone network or a sleeping server: look again by itself, the sign-in card comes back as soon as it answers */
  if(!up) setTimeout(() => { if(my === routing && mode === "gate" && !KDC.user && msg === t("scc_down")){ msg = ""; route(); } }, 15000);
}

/* box.html (no cabinet on the page): a work made while signed in goes to the account */
function boxPage(){
  if(!KDC.user || KDStudent.cloud()) return;
  uid = KDC.user.uid;
  queue = (ls.get(OUT(uid)) || []).filter(o => o && o.id);
  base = {}; srv = {}; prof = {};
  KDStudent.attach(back, {v:1, profile:{}, works:[]});      /* only new works are sent from here; the cabinet loads the rest */
  if(queue.length) kick();
}

function start(){
  if(!window.KDC || !KDC.configured || !window.KDStudent || KDStudent.demo) return;
  const onPage = !!$("#me");
  if(!onPage){
    KDC.ready.then(boxPage);
    document.addEventListener("kdc:change", () => { if(KDC.user) boxPage(); else if(KDStudent.cloud()) KDStudent.detach(); });
    return;
  }
  setMode("wait");
  document.addEventListener("click", e => {
    const tb = e.target.closest("[data-scc-tab]");
    if(tb){ tabNow = tb.dataset.sccTab; msg = ""; draw(); const f = $("#sccForm"); if(f) f.elements[0].focus(); return; }
    if(e.target.closest(".scc-skip")){ try{ sessionStorage.setItem(SKIP, "1"); }catch(x){} setMode("local"); return; }
    if(e.target.closest(".scc-signin")){ try{ sessionStorage.removeItem(SKIP); }catch(x){} setMode("gate"); const f = $("#sccForm"); if(f) f.elements[0].focus(); return; }
    if(e.target.closest(".scc-out")){ KDC.signOut(); return; }
    if(e.target.closest(".scc-retry")){ route(); return; }
    if(e.target.closest(".scc-mv-yes")){ move(); return; }
    if(e.target.closest(".scc-mv-no")){ ls.set(ASKED(uid), {at:Date.now(), n:0, no:true}); draw(); return; }
  });
  document.addEventListener("submit", e => { if(e.target.id === "sccForm"){ e.preventDefault(); if(!busy) submit(e.target); } });
  const clear = e => { if(!(e.target.closest && e.target.closest("#sccForm"))) return; e.target.removeAttribute("aria-invalid"); if(msg){ msg = ""; const m = $(".scc-msg"); if(m) m.textContent = ""; const w = $(".scc-way"); if(w) w.hidden = true; } };
  document.addEventListener("input", clear); document.addEventListener("change", clear);
  document.addEventListener("kdc:change", () => { if(routedFor !== null && (KDC.user ? KDC.user.uid : "") !== routedFor) route(); });
  /* back to the page: the master may have changed the stars */
  document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible" && mode === "cloud" && !queue.length) refreshStars(); });
  if(window.KD && KD.onLang) KD.onLang(draw);
  KDC.ready.then(route);
}
/* the master panel: a key icon in the header, top right, only for the master's account (the server checks it again) */
function masterLink(){
  const tools = document.querySelector(".hdr .tools"); if(!tools) return;
  let a = document.getElementById("sccMaster");
  if(!(window.KDC && KDC.user && KDC.admin)){ if(a) a.remove(); return; }
  if(!a){
    a = document.createElement("a"); a.id = "sccMaster"; a.className = "acc-link scc-mlink"; a.href = "master.html#overview";
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M5 19h14"/></svg>';
    tools.insertBefore(a, tools.firstChild);
  }
  a.setAttribute("aria-label", t("scc_master")); a.title = t("scc_master");
}
document.addEventListener("kdc:change", masterLink);
if(window.KD && KD.onLang) KD.onLang(masterLink);
setTimeout(masterLink, 0);
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(start)); else setTimeout(start);
})();
