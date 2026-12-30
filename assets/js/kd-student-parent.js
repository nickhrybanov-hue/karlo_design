/* Karlo_design — the student's cabinet, parts 5–6 (studio.html · «My workshop»): parent's OK, payment (DEMO), tasks.
   DEMO PROTOTYPE on localStorage: no real money, no real messages. Flow of one work (kd-student-make.js saves it):
     status "parent" → a «Message to the parent» card in #scTasks (model, sizes, plywood, cost)
                     → «Parental control» dialog: details, calculation, «Pay» → parent password → demo confirmation
     status "task"   → the child's active task (the next medallion star blinks: kd-student.js) → «Add a photo»
     status "done"   → photo saved, a star lights, the work shows in the feed (kd-student.js counts stars by id).
   The parent password is kept ONLY as a salted SHA-256 hash (crypto.subtle) in this browser.
   ▸ FUTURE CONNECTION POINTS: window.KD_STUDENT_HOOKS (below) — notifyParent(work, info) for SMS / e-mail / WhatsApp,
     pay(work, cost) for a real payment service; both default to the demo here. Prices come only from kd-student-price.js. */
(() => {
"use strict";
const D = {
en:{sp_a_t:"Order confirmation",sp_a_d:"Tap the model to check and confirm it.",sp_f_ok:"Approve",sp_f_t:"Approved",sp_f_d:"{name} can now make the model in class.",sp_f_n:"A model from {name}: look at it and approve. No payment is needed.",sp_rm:"Remove from my cabinet",sp_rm_t:"Remove this work?",sp_rm_new:"The work will be deleted for good. You can always make a new one.",sp_rm_task:"It will disappear from your cabinet. The workshop keeps the order: if you no longer want the model, tell the master.",sp_rm_done:"It will disappear from your cabinet. Your star stays with you.",sp_rm_yes:"Remove",sp_rm_no:"Keep it",sp_rm_ok:"Removed from the cabinet.",sp_rev:"Under review",sp_rev_d:"For the parent: tap the model to check it.",sp_pw_open:"Enter the parent password to see the model, the details and the price.",sp_edit:"Change",sp_confirm:"Confirm",sp_conf_t:"Confirmed — now the payment",sp_conf_d:"Check the total and pay. After the payment the model becomes {name}'s task for the class.",sp_ok:"Continue",sp_msg_t:"Message to the parent",sp_msg_hi:"Hello! {name} has designed a model in the workshop and asks for your OK to cut it.",sp_child:"Your child",
  sp_model:"Model",sp_params:"Sizes and settings",sp_ply:"Plywood",sp_ply_n:"{n} sheet(s) 300×300 mm, 3 mm",sp_cost:"Cost",
  sp_demo_send:"Demo: the message is shown here only. Sending it by SMS, e-mail or WhatsApp will come later.",sp_open:"Parental control",sp_demo:"Demo",
  sp_wait:"Waiting for the parent",sp_pc_t:"Parental control",sp_pc_note:"A demonstration on this device: no real payment, no money is charged.",
  sp_calc:"Calculation",sp_c_base:"Class, 1 sheet included",sp_c_extra:"Extra sheets: {n} × {p}",sp_c_none:"Extra sheets: none",sp_total:"Total",
  sp_pay:"Pay",sp_decline:"Decline",sp_close:"Close",sp_back:"Back",
  sp_pw_new_t:"Create a parent password",sp_pw_new_d:"Only you will know it: it protects payments and decisions on this device.",
  sp_pw1:"New password (at least 4 characters)",sp_pw2:"Repeat the password",sp_pw_save:"Save the password and continue",
  sp_pw_t:"Parent password",sp_pw_pay:"Enter the password to confirm the payment of {sum}.",sp_pw_del:"Enter the password to decline and delete this work.",
  sp_pw:"Password",sp_ok_pay:"Confirm the payment",sp_ok_del:"Decline the work",sp_forgot:"Forgot the password?",
  sp_reset_t:"Reset the password?",sp_reset_d:"Demo: the old password is simply cleared and you create a new one. A real service will first check that it is you.",sp_reset:"Reset",
  sp_e_short:"At least 4 characters.",sp_e_same:"The passwords are different.",sp_e_wrong:"Wrong password.",
  sp_e_crypto:"This browser cannot protect a password here (a secure https page is needed).",sp_e_save:"Could not save in this browser: its memory is full.",
  sp_paid_t:"Payment confirmed — demo",sp_paid_d:"This was a demonstration: no money was charged. {name} can now make the model in class.",sp_done:"Done",
  sp_del_done:"The work was declined and deleted.",sp_task_t:"My task",sp_task_d:"Your parent said yes! Make the model in class, then add a photo of it to light up a star.",
  sp_paid_on:"Approved",sp_photo:"Add a photo",sp_saving:"Saving the photo…",sp_cele:"+1 star! Well done!",sp_cele_lv:"A new medallion is open!",
  sp_e_full:"The browser memory is full: the photo was not saved. Delete old photos or works and try again.",sp_e_img:"This photo could not be read. Try another one."},
fi:{sp_a_t:"Tilauksen vahvistus",sp_a_d:"Napauta mallia, tarkista ja vahvista.",sp_f_ok:"Hyväksy",sp_f_t:"Hyväksytty",sp_f_d:"{name} voi nyt tehdä mallin tunnilla.",sp_f_n:"{name} valitsi mallin: katso ja hyväksy. Maksua ei tarvita.",sp_rm:"Poista omasta tilastani",sp_rm_t:"Poistetaanko tämä työ?",sp_rm_new:"Työ poistetaan kokonaan. Voit aina tehdä uuden.",sp_rm_task:"Työ katoaa omasta tilastasi. Tilaus jää verstaalle: jos et enää halua mallia, kerro siitä ohjaajalle.",sp_rm_done:"Työ katoaa omasta tilastasi. Tähtesi säilyy.",sp_rm_yes:"Poista",sp_rm_no:"Säilytä",sp_rm_ok:"Poistettu omasta tilasta.",sp_rev:"Tarkastettavana",sp_rev_d:"Vanhemmalle: napauta mallia tarkistaaksesi sen.",sp_pw_open:"Kirjoita vanhemman salasana nähdäksesi mallin, tiedot ja hinnan.",sp_edit:"Muuta",sp_confirm:"Vahvista",sp_conf_t:"Vahvistettu — nyt maksu",sp_conf_d:"Tarkista summa ja maksa. Maksun jälkeen mallista tulee lapsen {name} tehtävä tunnille.",sp_ok:"Jatka",sp_msg_t:"Viesti vanhemmalle",sp_msg_hi:"Hei! {name} on suunnitellut pajassa mallin ja pyytää lupaasi sen leikkaamiseen.",sp_child:"Lapsesi",
  sp_model:"Malli",sp_params:"Mitat ja asetukset",sp_ply:"Vaneri",sp_ply_n:"{n} levy(ä) 300×300 mm, 3 mm",sp_cost:"Hinta",
  sp_demo_send:"Demo: viesti näkyy vain tässä. Lähetys tekstiviestillä, sähköpostilla tai WhatsAppilla tulee myöhemmin.",sp_open:"Vanhemman hallinta",sp_demo:"Demo",
  sp_wait:"Odottaa vanhempaa",sp_pc_t:"Vanhemman hallinta",sp_pc_note:"Esittely tällä laitteella: ei oikeaa maksua, rahaa ei veloiteta.",
  sp_calc:"Laskelma",sp_c_base:"Tunti, 1 levy sisältyy",sp_c_extra:"Lisälevyt: {n} × {p}",sp_c_none:"Lisälevyt: ei",sp_total:"Yhteensä",
  sp_pay:"Maksa",sp_decline:"Hylkää",sp_close:"Sulje",sp_back:"Takaisin",
  sp_pw_new_t:"Luo vanhemman salasana",sp_pw_new_d:"Vain sinä tiedät sen: se suojaa maksut ja päätökset tällä laitteella.",
  sp_pw1:"Uusi salasana (vähintään 4 merkkiä)",sp_pw2:"Toista salasana",sp_pw_save:"Tallenna salasana ja jatka",
  sp_pw_t:"Vanhemman salasana",sp_pw_pay:"Vahvista maksu {sum} salasanalla.",sp_pw_del:"Hylkää ja poista tämä työ salasanalla.",
  sp_pw:"Salasana",sp_ok_pay:"Vahvista maksu",sp_ok_del:"Hylkää työ",sp_forgot:"Unohditko salasanan?",
  sp_reset_t:"Nollataanko salasana?",sp_reset_d:"Demo: vanha salasana vain poistetaan ja luot uuden. Oikea palvelu tarkistaa ensin, että se olet sinä.",sp_reset:"Nollaa",
  sp_e_short:"Vähintään 4 merkkiä.",sp_e_same:"Salasanat eivät täsmää.",sp_e_wrong:"Väärä salasana.",
  sp_e_crypto:"Tämä selain ei voi suojata salasanaa tässä (tarvitaan suojattu https-sivu).",sp_e_save:"Tallennus ei onnistunut: selaimen muisti on täynnä.",
  sp_paid_t:"Maksu vahvistettu — demo",sp_paid_d:"Tämä oli esittely: rahaa ei veloitettu. {name} voi nyt tehdä mallin tunnilla.",sp_done:"Valmis",
  sp_del_done:"Työ hylättiin ja poistettiin.",sp_task_t:"Oma tehtävä",sp_task_d:"Vanhempasi sanoi kyllä! Tee malli tunnilla ja lisää siitä kuva, niin tähti syttyy.",
  sp_paid_on:"Hyväksytty",sp_photo:"Lisää kuva",sp_saving:"Tallennetaan kuvaa…",sp_cele:"+1 tähti! Hienoa!",sp_cele_lv:"Uusi mitali on auki!",
  sp_e_full:"Selaimen muisti on täynnä: kuvaa ei tallennettu. Poista vanhoja kuvia tai töitä ja yritä uudelleen.",sp_e_img:"Kuvaa ei voitu lukea. Kokeile toista."},
ru:{sp_a_t:"Подтверждение заказа",sp_a_d:"Нажмите на изделие, проверьте и подтвердите.",sp_f_ok:"Одобрить",sp_f_t:"Одобрено",sp_f_d:"{name} теперь может сделать модель на занятии.",sp_f_n:"{name} хочет сделать эту модель: посмотрите и одобрите. Платить не нужно.",sp_rm:"Удалить из моего кабинета",sp_rm_t:"Удалить эту работу?",sp_rm_new:"Работа удалится насовсем. Новую можно сделать в любой момент.",sp_rm_task:"Работа исчезнет из твоего кабинета. Заказ в мастерской останется: если модель больше не нужна, скажи мастеру.",sp_rm_done:"Работа исчезнет из твоего кабинета. Звезда останется с тобой.",sp_rm_yes:"Удалить",sp_rm_no:"Оставить",sp_rm_ok:"Работа убрана из кабинета.",sp_rev:"На рассмотрении",sp_rev_d:"Для родителя: нажмите на изделие, чтобы проверить его.",sp_pw_open:"Введите пароль родителя, чтобы увидеть изделие, детали и стоимость.",sp_edit:"Изменить",sp_confirm:"Подтвердить",sp_conf_t:"Подтверждено — теперь оплата",sp_conf_d:"Проверьте сумму и оплатите. После оплаты изделие станет заданием на занятие ({name}).",sp_ok:"Продолжить",sp_msg_t:"Сообщение родителю",sp_msg_hi:"Здравствуйте! {name} придумал(а) в мастерской модель и просит вашего согласия, чтобы её вырезать.",sp_child:"Ваш ребёнок",
  sp_model:"Модель",sp_params:"Размеры и параметры",sp_ply:"Фанера",sp_ply_n:"листов 300×300 мм, 3 мм: {n}",sp_cost:"Стоимость",
  sp_demo_send:"Демо: сообщение показано только здесь. Отправка по SMS, e-mail или WhatsApp появится позже.",sp_open:"Родительский контроль",sp_demo:"Демо",
  sp_wait:"Ждём родителя",sp_pc_t:"Родительский контроль",sp_pc_note:"Демонстрация на этом устройстве: настоящей оплаты нет, деньги не списываются.",
  sp_calc:"Расчёт",sp_c_base:"Занятие, 1 лист включён",sp_c_extra:"Доп. листы: {n} × {p}",sp_c_none:"Доп. листов нет",sp_total:"Итого",
  sp_pay:"Оплатить",sp_decline:"Отклонить",sp_close:"Закрыть",sp_back:"Назад",
  sp_pw_new_t:"Придумайте пароль родителя",sp_pw_new_d:"Его знаете только вы: он защищает оплату и решения на этом устройстве.",
  sp_pw1:"Новый пароль (не короче 4 символов)",sp_pw2:"Повторите пароль",sp_pw_save:"Сохранить пароль и продолжить",
  sp_pw_t:"Пароль родителя",sp_pw_pay:"Введите пароль, чтобы подтвердить оплату {sum}.",sp_pw_del:"Введите пароль, чтобы отклонить и удалить эту работу.",
  sp_pw:"Пароль",sp_ok_pay:"Подтвердить оплату",sp_ok_del:"Отклонить работу",sp_forgot:"Забыли пароль?",
  sp_reset_t:"Сбросить пароль?",sp_reset_d:"Демо: старый пароль просто стирается, и вы задаёте новый. Настоящий сервис сначала проверит, что это вы.",sp_reset:"Сбросить",
  sp_e_short:"Не короче 4 символов.",sp_e_same:"Пароли не совпадают.",sp_e_wrong:"Неверный пароль.",
  sp_e_crypto:"Этот браузер не может защитить пароль здесь (нужна защищённая страница https).",sp_e_save:"Не удалось сохранить: память браузера заполнена.",
  sp_paid_t:"Оплата подтверждена — демо",sp_paid_d:"Это была демонстрация: деньги не списаны. {name} теперь может сделать модель на занятии.",sp_done:"Готово",
  sp_del_done:"Работа отклонена и удалена.",sp_task_t:"Моё задание",sp_task_d:"Родитель согласился! Сделай модель на занятии и добавь её фото — загорится звезда.",
  sp_paid_on:"Одобрено",sp_photo:"Добавить фото",sp_saving:"Сохраняю фото…",sp_cele:"+1 звезда! Молодец!",sp_cele_lv:"Открыт новый медальон!",
  sp_e_full:"Память браузера заполнена: фото не сохранилось. Удали старые фото или работы и попробуй снова.",sp_e_img:"Не получилось прочитать это фото. Попробуй другое."},
uk:{sp_a_t:"Підтвердження замовлення",sp_a_d:"Натисніть на виріб, перевірте й підтвердьте.",sp_f_ok:"Схвалити",sp_f_t:"Схвалено",sp_f_d:"{name} тепер може зробити модель на занятті.",sp_f_n:"{name} хоче зробити цю модель: перегляньте й схваліть. Платити не потрібно.",sp_rm:"Видалити з мого кабінету",sp_rm_t:"Видалити цю роботу?",sp_rm_new:"Роботу буде видалено назавжди. Нову можна зробити будь-коли.",sp_rm_task:"Робота зникне з твого кабінету. Замовлення в майстерні залишиться: якщо модель більше не потрібна, скажи майстру.",sp_rm_done:"Робота зникне з твого кабінету. Зірка залишиться з тобою.",sp_rm_yes:"Видалити",sp_rm_no:"Залишити",sp_rm_ok:"Роботу прибрано з кабінету.",sp_rev:"На розгляді",sp_rev_d:"Для батьків: натисніть на виріб, щоб перевірити його.",sp_pw_open:"Введіть пароль батьків, щоб побачити виріб, деталі й вартість.",sp_edit:"Змінити",sp_confirm:"Підтвердити",sp_conf_t:"Підтверджено — тепер оплата",sp_conf_d:"Перевірте суму й оплатіть. Після оплати виріб стане завданням на заняття ({name}).",sp_ok:"Продовжити",sp_msg_t:"Повідомлення батькам",sp_msg_hi:"Вітаємо! {name} придумав(ла) в майстерні модель і просить вашої згоди, щоб її вирізати.",sp_child:"Ваша дитина",
  sp_model:"Модель",sp_params:"Розміри й параметри",sp_ply:"Фанера",sp_ply_n:"аркушів 300×300 мм, 3 мм: {n}",sp_cost:"Вартість",
  sp_demo_send:"Демо: повідомлення показано лише тут. Надсилання через SMS, e-mail або WhatsApp з'явиться пізніше.",sp_open:"Батьківський контроль",sp_demo:"Демо",
  sp_wait:"Чекаємо на батьків",sp_pc_t:"Батьківський контроль",sp_pc_note:"Демонстрація на цьому пристрої: справжньої оплати немає, гроші не списуються.",
  sp_calc:"Розрахунок",sp_c_base:"Заняття, 1 аркуш включено",sp_c_extra:"Дод. аркуші: {n} × {p}",sp_c_none:"Дод. аркушів немає",sp_total:"Разом",
  sp_pay:"Оплатити",sp_decline:"Відхилити",sp_close:"Закрити",sp_back:"Назад",
  sp_pw_new_t:"Створіть пароль батьків",sp_pw_new_d:"Його знаєте лише ви: він захищає оплату й рішення на цьому пристрої.",
  sp_pw1:"Новий пароль (щонайменше 4 символи)",sp_pw2:"Повторіть пароль",sp_pw_save:"Зберегти пароль і продовжити",
  sp_pw_t:"Пароль батьків",sp_pw_pay:"Введіть пароль, щоб підтвердити оплату {sum}.",sp_pw_del:"Введіть пароль, щоб відхилити й видалити цю роботу.",
  sp_pw:"Пароль",sp_ok_pay:"Підтвердити оплату",sp_ok_del:"Відхилити роботу",sp_forgot:"Забули пароль?",
  sp_reset_t:"Скинути пароль?",sp_reset_d:"Демо: старий пароль просто стирається, і ви задаєте новий. Справжній сервіс спершу перевірить, що це ви.",sp_reset:"Скинути",
  sp_e_short:"Щонайменше 4 символи.",sp_e_same:"Паролі не збігаються.",sp_e_wrong:"Неправильний пароль.",
  sp_e_crypto:"Цей браузер не може захистити пароль тут (потрібна захищена сторінка https).",sp_e_save:"Не вдалося зберегти: пам'ять браузера заповнена.",
  sp_paid_t:"Оплату підтверджено — демо",sp_paid_d:"Це була демонстрація: гроші не списано. {name} тепер може зробити модель на занятті.",sp_done:"Готово",
  sp_del_done:"Роботу відхилено й видалено.",sp_task_t:"Моє завдання",sp_task_d:"Батьки погодились! Зроби модель на занятті й додай її фото — засвітиться зірка.",
  sp_paid_on:"Схвалено",sp_photo:"Додати фото",sp_saving:"Зберігаю фото…",sp_cele:"+1 зірка! Молодець!",sp_cele_lv:"Відкрито новий медальйон!",
  sp_e_full:"Пам'ять браузера заповнена: фото не збереглося. Видали старі фото чи роботи й спробуй знову.",sp_e_img:"Не вдалося прочитати це фото. Спробуй інше."}
};
window.STUDIO_DICT = window.STUDIO_DICT || {};
Object.keys(D).forEach(l => { window.STUDIO_DICT[l] = Object.assign(window.STUDIO_DICT[l] || {}, D[l]); });

/* ▸ FUTURE CONNECTION POINTS — a later stage replaces these (same arguments, a Promise back). Demo defaults: nothing leaves the browser. */
window.KD_STUDENT_HOOKS = Object.assign({
  /* send «a work waits for your OK» to the parent (SMS / e-mail / WhatsApp through the workshop server) */
  notifyParent(work, info){ return Promise.resolve({demo:true, sent:false}); },
  /* take the payment (a real payment service); must resolve {ok:true, ref} only when the money really went through */
  pay(work, cost){ return Promise.resolve({demo:true, ok:true, ref:"demo-" + Date.now().toString(36)}); }
}, window.KD_STUDENT_HOOKS || {});
const H = window.KD_STUDENT_HOOKS;

const DEMO = /(?:^|[?&])demo=student\b/.test(location.search);
const PKEY = ((window.KD_STUDENT_CFG && KD_STUDENT_CFG.storageKey) || "kd_student_v1") + (DEMO ? "_demo" : "") + "_parent";
const $ = (s, r = document) => r.querySelector(s);
const t = k => { let v; try{ v = window.KD && KD.t(k); }catch(e){} return v ?? D.en[k] ?? k; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
const lang = () => (window.KD && KD.lang) || "en";
const loc = () => ({uk:"uk-UA", ru:"ru-RU", fi:"fi-FI"}[lang()] || "en-GB");
const reduced = () => !!(window.KD && KD.reduce ? KD.reduce.matches : matchMedia("(prefers-reduced-motion: reduce)").matches);
const SK = () => window.KDStudent;
const works = () => (SK() ? SK().state().works : []).filter(Boolean);
const byId = id => works().find(w => w.id === id);
const nameOf = w => typeof w.name === "object" && w.name ? (w.name[lang()] || w.name.en || "") : (w.name || "");
const child = () => { const p = SK() ? SK().state().profile : {}; return (p && p.first) || t("sp_child"); };
const price = w => window.KDStudentPrice.cost(w.sheets || 1);
const money = x => window.KDStudentPrice.money(x, lang());
const sheets = w => Math.max(1, Math.round(Number(w.sheets) || 1));
const date = ms => ms ? new Date(ms).toLocaleDateString(loc(), {day:"numeric", month:"long", year:"numeric"}) : "";
const thumb = w => typeof w.thumb === "string" && /^(data:image\/|https?:\/\/|blob:|img\/|assets\/)/.test(w.thumb) ? `<img src="${esc(w.thumb)}" alt="" decoding="async">` : `<span aria-hidden="true">✦</span>`;
const specs = w => (Array.isArray(w.specs) ? w.specs : []).filter(s => Array.isArray(s) && s.length > 1)
  .map(([k, v]) => `<div><dt>${esc(KDStudent.txt ? KDStudent.txt(k) : k)}</dt><dd>${esc(KDStudent.txt ? KDStudent.txt(v) : v)}</dd></div>`).join("");
const ICON = {mail:`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>`,
  shield:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.4-3 8-7 10-4-2-7-5.6-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>`,
  cam:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>`,
  bin:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500M10.200 10.500v5.500M13.800 10.500v5.500"/></svg>`,
  star:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.8 6.3 20l1.4-6.3L2.9 9.4l6.4-.7z"/></svg>`};

/* ---------- the calculation block (only for the parent) ---------- */
function calc(w){
  const c = price(w);
  return `<dl class="sp-calc">
    <div><dt>${esc(t("sp_c_base"))}</dt><dd>${esc(money(c.base))}</dd></div>
    <div><dt>${esc(c.extraSheets ? fill(t("sp_c_extra"), {n:c.extraSheets, p:money(c.sheet)}) : t("sp_c_none"))}</dt><dd>${esc(money(c.extraCost))}</dd></div>
    <div class="sp-tot"><dt>${esc(t("sp_total"))}</dt><dd>${esc(money(c.total))}</dd></div></dl>`;
}
function about(w){
  return `<div class="sp-item"><div class="sp-th">${thumb(w)}</div><div class="sp-it"><small>${esc(t("sp_model"))}</small><b>${esc(nameOf(w))}</b></div></div>
    ${specs(w) ? `<h4 class="sp-h4">${esc(t("sp_params"))}</h4><dl class="sp-dl">${specs(w)}</dl>` : ""}
    <dl class="sp-dl"><div><dt>${esc(t("sp_ply"))}</dt><dd>${esc(fill(t("sp_ply_n"), {n:sheets(w)}))}</dd></div></dl>`;
}

/* ---------- #scTasks: parent messages + the child's tasks ---------- */
const errs = {};
/* the student takes a work off the cabinet (owner, Dec 22). Not approved yet → deleted for good; approved or finished → only hidden
   (work.hidden): the master keeps the order, the child keeps the star */
const rmBtn = w => `<button type="button" class="sp-rm" data-rm-work="${esc(w.id)}" aria-label="${esc(t("sp_rm") + ": " + nameOf(w))}" title="${esc(t("sp_rm"))}">${ICON.bin}</button>`;
let rdlg = null;
function askRemove(id){
  const w = byId(id); if(!w) return;
  if(!rdlg){
    rdlg = document.createElement("dialog"); rdlg.className = "sp-dlg sp-rmd"; rdlg.setAttribute("aria-labelledby", "spRT"); document.body.appendChild(rdlg);
    rdlg.addEventListener("click", e => { if(e.target === rdlg || e.target.closest("[data-rn]")) return rdlg.close();
      if(e.target.closest("[data-ry]")) remove(rdlg.dataset.id); });
  }
  rdlg.dataset.id = id;
  const slip = w.payRef === "free" && w.status === "task" && Date.now() - w.paid < 36e5;   /* chosen by mistake: within an hour it goes away for good */
  const why = slip ? "sp_rm_new" : w.status === "done" ? "sp_rm_done" : w.status === "task" ? "sp_rm_task" : "sp_rm_new", pic = w.photo && w.status === "done" ? Object.assign({}, w, {thumb:w.photo}) : w;
  rdlg.innerHTML = `<div class="sp-db"><h2 id="spRT">${esc(t("sp_rm_t"))}</h2><div class="sp-item"><div class="sp-th">${thumb(pic)}</div><div class="sp-it"><b>${esc(nameOf(w))}</b></div></div>
    <p>${esc(t(why))}</p><p class="err sp-err" role="alert"></p>
    <div class="sp-acts"><button type="button" class="btn sp-ry" data-ry>${ICON.bin}<span>${esc(t("sp_rm_yes"))}</span></button><button type="button" class="btn" data-rn autofocus>${esc(t("sp_rm_no"))}</button></div></div>`;
  if(rdlg.showModal) rdlg.showModal(); else rdlg.setAttribute("open", "");
}
function remove(id){
  const w = byId(id); if(!w || busy === id) return rdlg.close();
  const ok = SK().update(S => { if(w.status === "parent" || w.payRef === "free" && w.status === "task" && Date.now() - w.paid < 36e5) S.works = S.works.filter(x => x !== w); else w.hidden = true; });
  if(!ok){ $(".sp-err", rdlg).textContent = t("sp_e_save"); return; }
  rdlg.close(); SK().render();
  const o = document.createElement("div"); o.className = "sp-toast"; o.setAttribute("role", "status"); o.textContent = t("sp_rm_ok"); document.body.appendChild(o); setTimeout(() => o.remove(), 2600);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-rm-work]"); if(b){ e.preventDefault(); e.stopPropagation(); askRemove(b.dataset.rmWork); } });
let busy = "";
/* the master's switches for this student («Карло админ» → «Ученики»): no payment, no parental control */
const nopay = () => !!(window.KDC && KDC.user && KDC.nopay), nopc = () => !!(window.KDC && KDC.user && KDC.nopc);
/* both off: nobody to ask, a chosen work is a task at once (the core does the same) */
function free(){
  if(!nopay() || !nopc() || !works().some(w => w.status === "parent" && w.id)) return;
  SK().update(S => S.works.forEach(w => { if(w && w.id && w.status === "parent") Object.assign(w, {status:"task", paid:Date.now(), payRef:"free", payDemo:false, cost:0}); }));
}
function draw(){
  const box = $("#scTasks"); if(!box || !SK()) return;
  free();
  const ask = works().filter(w => w.status === "parent" && w.id), tasks = works().filter(w => w.status === "task" && w.id && !w.hidden);
  notify(ask);
  box.innerHTML = ask.map(w => `<div class="sp-rw"><button type="button" class="sp-card sp-rev sp-open" data-id="${esc(w.id)}" aria-haspopup="dialog">
      <span class="sp-th">${thumb(w)}</span><span class="sp-rt"><b>${esc(nameOf(w))}</b><span class="sp-wait">${esc(t("sp_rev"))}</span><small>${esc(t(nopc() ? "sp_a_d" : "sp_rev_d"))}</small></span>
    </button>${rmBtn(w)}${window.KDAssemble ? KDAssemble.btn(w) : ""}</div>`).join("")
  + tasks.map(w => `<article class="sp-card sp-task" data-id="${esc(w.id)}">
      <header class="sp-ch"><span class="sp-ic sp-ic-st">${ICON.star}</span><h3>${esc(t("sp_task_t"))}</h3>${w.paid ? `<span class="sp-tag sp-tag-ok">${esc(t("sp_paid_on"))} · ${esc(date(w.paid))}</span>` : ""}${rmBtn(w)}</header>
      <p class="sp-hi">${esc(t("sp_task_d"))}</p>
      ${about(w)}
      <div class="sp-row"><label class="btn pri sp-photo${busy === w.id ? " busy" : ""}">${ICON.cam}<span>${esc(busy === w.id ? t("sp_saving") : t("sp_photo"))}</span>
        <input type="file" accept="image/*" capture="environment" class="sp-file" data-id="${esc(w.id)}" aria-label="${esc(t("sp_photo") + ": " + nameOf(w))}"${busy ? " disabled" : ""}></label>${window.KDFind ? KDFind.btn(w) : ""}${window.KDAssemble ? KDAssemble.btn(w) : ""}</div>
      <p class="err sp-err" role="alert">${esc(errs[w.id] ? t(errs[w.id]) : "")}</p>
    </article>`).join("");
  box.hidden = !(ask.length || tasks.length);
}
/* tell the parent once per work (demo hook: nothing is sent) */
function notify(ask){
  let ch = false;
  ask.forEach(w => { if(w.notified) return; w.notified = Date.now(); ch = true;
    try{ Promise.resolve(H.notifyParent(w, {child:child(), sheets:sheets(w), cost:price(w)})).catch(() => {}); }catch(e){} });
  if(ch) SK().store.save(SK().state());
}

document.addEventListener("click", e => {
  const b = e.target.closest(".sp-open"); if(b) open(b.dataset.id);
});
document.addEventListener("change", e => {
  const f = e.target.closest(".sp-file"); if(!f) return;
  const file = f.files[0], id = f.dataset.id; f.value = ""; if(file) addPhoto(id, file);
});

/* ---------- the photo of a finished task → status "done" → a star ---------- */
async function addPhoto(id, file){
  const w = byId(id); if(!w || w.status !== "task" || busy) return;
  busy = id; errs[id] = ""; draw();
  let d = null;
  try{ d = small(await readImg(file)); }catch(x){ d = null; }
  busy = "";
  if(!d){ errs[id] = "sp_e_img"; draw(); return; }
  const S = SK().state(), before = SK().progress();
  /* never two stars for one work: only a work that is still a task, and whose id is not finished yet */
  if(w.status !== "task" || S.works.some(x => x && x !== w && x.id === id && x.status === "done")){ draw(); return; }
  const old = {status:w.status, done:w.done, photo:w.photo};
  Object.assign(w, {status:"done", done:Date.now(), photo:d});
  if(!SK().store.save(S)){ Object.assign(w, old); errs[id] = "sp_e_full"; draw(); return; }
  SK().render();
  const after = SK().progress();
  if(after.stars > before.stars) cheer(after.levels.filter(L => L.open).length > before.levels.filter(L => L.open).length);
}
function readImg(file){
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("img")); }; im.src = u; });
}
/* like kd-student.js shrink(): ≤ 1080 px on the long side, ≤ 250 KB, WebP (JPEG where WebP cannot be made) */
const LIMIT = 250 * 1024;
const bytes = d => Math.ceil((d.length - d.indexOf(",") - 1) * 3 / 4);
function small(im){
  const W = im.naturalWidth, Hh = im.naturalHeight; if(!W || !Hh) return null;
  for(let max = 1080; max >= 320; max = Math.round(max * .8)){
    const k = Math.min(1, max / Math.max(W, Hh)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(Hh * k));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.fillStyle = "#15120f"; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
    const type = c.toDataURL("image/webp", .5).startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
    for(let q = .82; q >= .5; q -= .08){ const out = c.toDataURL(type, q); if(bytes(out) <= LIMIT) return out; }
  }
  return null;
}
/* a small celebration (no flying stars with reduced motion) */
function cheer(level){
  const o = document.createElement("div"); o.className = "sp-cele" + (reduced() ? " still" : ""); o.setAttribute("role", "status");
  let fx = ""; if(!reduced()) for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2, r = 90 + (i % 3) * 34;
    fx += `<i style="--x:${(Math.cos(a) * r).toFixed(0)}px;--y:${(Math.sin(a) * r).toFixed(0)}px;--d:${(i % 4 * .05).toFixed(2)}s">${ICON.star}</i>`; }
  o.innerHTML = `<div class="sp-cb">${fx}<span class="sp-cs">${ICON.star}</span><b>${esc(t("sp_cele"))}</b>${level ? `<small>${esc(t("sp_cele_lv"))}</small>` : ""}</div>`;
  document.body.appendChild(o);
  try{ if(!reduced() && navigator.vibrate) navigator.vibrate([30, 40, 30]); }catch(e){}
  const end = () => { o.classList.add("out"); setTimeout(() => o.remove(), 400); };
  o.addEventListener("click", end); setTimeout(end, reduced() ? 2200 : 2800);
}

/* ---------- parent password: salted SHA-256 only (this browser) ---------- */
const pw = {
  get(){ try{ const o = JSON.parse(localStorage.getItem(PKEY) || "null"); return o && o.salt && o.hash ? o : null; }catch(e){ return null; } },
  ok(){ return !!(window.crypto && crypto.subtle && crypto.getRandomValues && window.TextEncoder); },
  async hash(salt, p){ const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + p));
    return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join(""); },
  async set(p){ const s = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, "0")).join("");
    try{ localStorage.setItem(PKEY, JSON.stringify({v:1, salt:s, hash:await pw.hash(s, p), set:Date.now()})); return true; }catch(e){ return false; } },
  async check(p){ const o = pw.get(); return !!o && (await pw.hash(o.salt, p)) === o.hash; },
  reset(){ try{ localStorage.removeItem(PKEY); }catch(e){} }
};

/* ---------- «Parental control» dialog ---------- */
let dlg = null, V = {id:"", view:"main", act:"pay", err:"", name:""};
function open(id){
  if(!dlg){
    dlg = document.createElement("dialog"); dlg.className = "sp-dlg"; dlg.setAttribute("aria-labelledby", "spDT");
    document.body.appendChild(dlg);
    dlg.addEventListener("click", e => { if(e.target === dlg) dlg.close(); else act(e); });
    dlg.addEventListener("submit", e => { e.preventDefault(); submit(e.target); });
  }
  V = {id, view:"main", act:"open", err:"", name:""};
  if(nopc()) V.open = true; else if(!pw.ok()) V.err = "sp_e_crypto"; else V.view = pw.get() ? "pw" : "setpw";
  paint();
  if(!dlg.open){ if(dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
  focus();
}
function go(view, extra){ Object.assign(V, {view, err:""}, extra || {}); paint(); focus(); }
function focus(){ const f = dlg.querySelector("input, .sp-dfoc"); if(f) setTimeout(() => f.focus(), 30); }
function paint(){
  if(!dlg) return;
  const w = byId(V.id), live = w && w.status === "parent";
  const head = `<header class="sp-dh"><span class="sp-ic">${ICON.shield}</span><h2 id="spDT" class="sp-dfoc" tabindex="-1">${esc(t(nopc() ? "sp_a_t" : "sp_pc_t"))}</h2>${nopay() ? "" : `<span class="sp-tag">${esc(t("sp_demo"))}</span>`}
    <button type="button" class="sp-x" data-a="close" aria-label="${esc(t("sp_close"))}">×</button></header>
    <p class="sp-dn">${esc(nopay() ? fill(t("sp_f_n"), {name:child()}) : t("sp_pc_note"))}</p>`;
  const er = `<p class="err sp-err" role="alert">${esc(V.err ? t(V.err) : "")}</p>`;
  const sum = w ? money(price(w).total) : "";
  let body = "";
  if(V.view === "paid") body = `<div class="sp-res"><span class="sp-ic sp-ic-st">${ICON.star}</span><h3>${esc(t(nopay() ? "sp_f_t" : "sp_paid_t"))}</h3><p>${esc(fill(t(nopay() ? "sp_f_d" : "sp_paid_d"), {name:child()}))}</p>
      <div class="sp-acts"><button type="button" class="btn pri" data-a="close">${esc(t("sp_done"))}</button></div></div>`;
  else if(V.view === "deleted") body = `<div class="sp-res"><h3>${esc(t("sp_del_done"))}</h3><div class="sp-acts"><button type="button" class="btn pri" data-a="close">${esc(t("sp_close"))}</button></div></div>`;
  else if(!live) body = `<div class="sp-acts"><button type="button" class="btn" data-a="close">${esc(t("sp_close"))}</button></div>`;
  else if(V.view === "main" && !V.open) body = `${er}<div class="sp-acts"><button type="button" class="btn" data-a="close">${esc(t("sp_close"))}</button></div>`;
  else if(V.view === "main") body = `${about(w)}${nopay() ? "" : `<h4 class="sp-h4">${esc(t("sp_calc"))}</h4>${calc(w)}`}${er}
      <div class="sp-acts"><button type="button" class="btn pri" data-a="${nopay() ? "pay" : "confirm"}">${esc(t(nopay() ? "sp_f_ok" : "sp_confirm"))}</button>
      <button type="button" class="btn" data-a="edit">${esc(t("sp_edit"))}</button>
      <button type="button" class="btn" data-a="decline">${esc(t("sp_decline"))}</button></div>`;
  else if(V.view === "confirm") body = `<div class="sp-form"><h3>${esc(t("sp_conf_t"))}</h3><p>${esc(fill(t("sp_conf_d"), {name:child()}))}</p>${calc(w)}${er}
      <div class="sp-acts"><button type="button" class="btn pri" data-a="pay">${esc(t("sp_pay"))} · ${esc(sum)}</button>
      <button type="button" class="btn" data-a="back">${esc(t("sp_back"))}</button></div></div>`;
  else if(V.view === "setpw") body = `<form class="sp-form" novalidate><h3>${esc(t("sp_pw_new_t"))}</h3><p>${esc(t("sp_pw_new_d"))}</p>
      <label><span>${esc(t("sp_pw1"))}</span><input type="password" name="p1" autocomplete="new-password" minlength="4" maxlength="64" required></label>
      <label><span>${esc(t("sp_pw2"))}</span><input type="password" name="p2" autocomplete="new-password" minlength="4" maxlength="64" required></label>${er}
      <div class="sp-acts"><button type="submit" class="btn pri">${esc(t("sp_pw_save"))}</button><button type="button" class="btn" data-a="back">${esc(t("sp_back"))}</button></div></form>`;
  else if(V.view === "pw") body = `<form class="sp-form" novalidate><h3>${esc(t("sp_pw_t"))}</h3><p>${esc(V.act === "open" ? t("sp_pw_open") : V.act === "pay" ? fill(t("sp_pw_pay"), {sum}) : t("sp_pw_del"))}</p>
      <label><span>${esc(t("sp_pw"))}</span><input type="password" name="p" autocomplete="current-password" maxlength="64" required></label>${er}
      <div class="sp-acts"><button type="submit" class="btn pri">${esc(t(V.act === "open" ? "sp_ok" : V.act === "pay" ? "sp_ok_pay" : "sp_ok_del"))}</button>${V.open ? `<button type="button" class="btn" data-a="back">${esc(t("sp_back"))}</button>` : `<button type="button" class="btn" data-a="close">${esc(t("sp_close"))}</button>`}</div>
      <button type="button" class="lnk sp-forgot" data-a="forgot">${esc(t("sp_forgot"))}</button></form>`;
  else if(V.view === "reset") body = `<div class="sp-form"><h3>${esc(t("sp_reset_t"))}</h3><p>${esc(t("sp_reset_d"))}</p>
      <div class="sp-acts"><button type="button" class="btn pri" data-a="reset">${esc(t("sp_reset"))}</button><button type="button" class="btn" data-a="pwback">${esc(t("sp_back"))}</button></div></div>`;
  dlg.innerHTML = `<div class="sp-db">${head}${body}</div>`;
}
function ask(a){
  if(!pw.ok()) return go("main", {err:"sp_e_crypto"});
  go(pw.get() ? "pw" : "setpw", {act:a});
}
function act(e){
  const b = e.target.closest("[data-a]"); if(!b) return;
  const a = b.dataset.a;
  if(a === "close") dlg.close();
  else if(a === "pay" || a === "decline"){ if(V.open){ V.act = a; done(); } else ask(a); }
  else if(a === "confirm") go("confirm");
  else if(a === "edit"){ const id = V.id; dlg.close(); if(window.KDStudentMake) KDStudentMake.open(id, {replace:true}); }
  else if(a === "back") go("main");
  else if(a === "forgot") go("reset");
  else if(a === "pwback") go("pw");
  else if(a === "reset"){ pw.reset(); go("setpw"); }
}
let sending = false;
async function submit(f){
  if(sending) return;
  const err = k => { V.err = k; const p = dlg.querySelector(".sp-err"); if(p) p.textContent = t(k); const i = f.querySelector("input"); if(i) i.focus(); };
  sending = true;
  try{
    if(V.view === "setpw"){
      const a = f.p1.value, b = f.p2.value;
      if(a.length < 4) return err("sp_e_short");
      if(a !== b) return err("sp_e_same");
      if(!(await pw.set(a))) return err("sp_e_save");
      return await done();
    }
    if(V.view === "pw"){
      if(!(await pw.check(f.p.value))){ f.p.value = ""; return err("sp_e_wrong"); }
      return await done();
    }
  }catch(x){ err("sp_e_crypto"); }
  finally{ sending = false; }
}
/* the parent's decision, after the password */
async function done(){
  const w = byId(V.id); if(!w || w.status !== "parent") return go("main");
  if(V.act === "open"){ V.open = true; return go("main"); }
  if(V.act === "decline"){
    if(!SK().update(S => { S.works = S.works.filter(x => !(x && x.id === V.id && x.status === "parent")); })) return go("main", {err:"sp_e_save"});
    return go("deleted");
  }
  const c = price(w);
  let r = null; if(nopay()) r = {ok:true, ref:"free"}; else try{ r = await H.pay(w, c); }catch(x){ r = null; }
  if(!r || !r.ok) return go("main", {err:"sp_e_save"});
  const ok = SK().update(() => { Object.assign(w, {status:"task", paid:Date.now(), payRef:r.ref || "", payDemo:!!r.demo, cost:nopay() ? 0 : c.total}); });
  if(!ok) return go("main", {err:"sp_e_save"});
  go("paid");
}

document.addEventListener("kd:student", draw);
/* a new work saved by kd-student-make.js: bring its message card into view */
document.addEventListener("kd:student-work", e => {
  const id = e.detail && e.detail.id;
  const find = () => id && $(`#scTasks .sp-card[data-id="${CSS.escape(String(id))}"]`);
  setTimeout(() => { if(!find()) draw(); const c = find();
    if(c) c.scrollIntoView({behavior:reduced() ? "auto" : "smooth", block:"center"}); }, 60);
});
document.addEventListener("DOMContentLoaded", () => { if(window.KD && KD.onLang) KD.onLang(() => { draw(); if(dlg && dlg.open) paint(); }); });
window.KDStudentParent = {draw, open, rmBtn, password:{isSet:() => !!pw.get(), reset:pw.reset}};
})();
