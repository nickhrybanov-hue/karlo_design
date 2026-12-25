/* Karlo_design — wall key holder builder (keyholder.html).
   The body is fixed (the owner's 3D model, assets/data/keyholder_base.json, made by constructor/scripts/keyholder_parts.py);
   the person changes the cap (theme picture -> pieces + dark back, kh-theme.js), the number of hooks,
   the height of the bent front, and a text with its place and font.
   Out: 3D preview (keyholder3d.js), laser SVG per plywood thickness, PNG preview, order (Apps Script, owner prices it). */
(() => {
"use strict";

const ORDER_ENDPOINT = "https://script.google.com/macros/s/AKfycbxRxy6rg3FuSNiE-lkOuybJczjOaHNdUdxenjx7NTnuYr3cEXYwpQUIsiIVgT-pBc8/exec";
const PHONE = "358415778406";
const API = () => (window.KARLO_CFG && window.KARLO_CFG.api || "").replace(/\/$/, "");
const SHEET_W = 600;                       /* laser bed width, mm (guess: change if the laser is smaller) */
const HOOKS = {min:1, max:7, def:4, span:180, pitch:60};
const FRONT = {min:-15, max:15, def:0};    /* bent front (part 7) height change, mm */
const WIDTH = {base:270, min:-30, max:30, def:0};   /* shelf width change, mm: the body is stretched from its middle, the joints stay */
const DEPTH = {base:60, min:0, max:30, def:0};      /* shelf depth change, mm (deeper only: the hooks and the rail move forward with the front) */
const FSIZE = {min:4, max:30};                      /* letter height, mm; 0 = as large as fits */
/* assembly: the owner's model is exploded; these moves (model mm: X, Y, Z) put every part where it sits.
   Worked out from the joints: shelf = walls 3 (bottom) + 2 (top) stacked, their tab in the long slot of part 1;
   hook flange in wall 2, neck in wall 3, tail in the rail 11 under the shelf; plate 12 closes the box under the shelf
   between part 1 and the rail; ends 4/5 go down through the shelf and into the vertical slots of part 1;
   the bent strip 7 wraps the shelf (its inner radius = the shelf corners); behind part 1: rear sheet 13, then hangers 14/15. */
const ASM = {1:[0, 0, 18.464], 16:[0, 0, 18.464], 13:[0, .7, 31.736], 14:[0, 2, 51.327], 15:[0, .2, 51.327],
  2:[0, -8.972, 0], 3:[0, 2.1, 0], 4:[0, -60.4, 0], 5:[0, -59.9, 0], 7:[4.1, -13.8, .5], 6:[0, 12.2, -2.7],
  11:[0, 12.55, 5.1], 12:[0, 13.5, 8]};
const MAX_CHARS = 30;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const FONTS = {
  russo:{file:"russoone.ttf", name:"Russo One"}, oswald:{file:"oswald.ttf", name:"Oswald"},
  geologica:{file:"geologica.ttf", name:"Geologica"}, comfortaa:{file:"comfortaa.ttf", name:"Comfortaa"},
  playfair:{file:"playfair.ttf", name:"Playfair Display"}, lora:{file:"lora.ttf", name:"Lora"},
  marck:{file:"marckscript.ttf", name:"Marck Script"}, bad:{file:"badscript.ttf", name:"Bad Script"},
  caveat:{file:"caveat.ttf", name:"Caveat"}, pacifico:{file:"pacifico.ttf", name:"Pacifico"}
};
const PLACES = ["cap", "front", "inside", "back"];

/* ---------- texts ---------- */
const T = {
en:{kick:"Karlo Production · Key holder builder",h1:"Your own <em>key holder</em>",
 lead:"Create your own key holder — warm, personal and truly yours. Pick a theme and how many hooks you need, add a name — and surprise your loved ones with a gift that greets them right at the door.",tb_prev:"Back",tb_next:"Next",b_steps:"Builder",
 stage_alt:"3D preview of the key holder",tap_txt:"Tap where the text goes",v_3d:"3D",v_plan:"Laser sheets",loading:"Loading…",size:"Size",
 b_theme:"Theme",th_none:"No cap",th_upload:"Your picture",fc_ai:"Draw the face with AI",fc_ai_d:"AI turns any photo (colour, side view, blurry) into an engraving, facing forward",fc_wait:"AI is drawing… about 20 seconds",fc_err:"AI could not draw it now. The photo engraving above still works.",fc_lim:"AI has drawn enough faces for today. Try tomorrow, or keep the photo engraving.",fc_t:"Your face",fc_d:"A photo of any size: we put the face on the farmer",fc_hint:"Move the photo with a finger so the face fills the oval. This is how the laser will engrave it.",fc_zoom:"Size",fc_light:"Brightness",fc_rm:"Remove the face",th_upload_d:"PNG, JPG or SVG: black drawing on white",
 ai_l:"Theme in one word",ai_ph:"hockey, football, cats…",ai_go:"Draw",ai_wait:"The AI is drawing… about 20 seconds",
 ai_off:"AI drawing is being set up. Upload a black-on-white picture, or write to us — we will draw the theme for you.",
 ai_err:"The AI could not draw this time. Try another word or later.",ai_rate:"Too many drawings for now. Try again in an hour.",
 th_hint:"Every dark area becomes engraving. Each separate figure is cut out and glued on a dark back that follows the outline.",
 th_small:"Some details were too small to cut and were dropped.",th_empty:"The picture is empty: we need a dark drawing on a light background.",
 b_size:"Size",b_shelf:"Shelf",sh_w:"Width",sh_d:"Depth",sh_note:"The width changes by up to 30 mm either way, the depth by up to 30 mm deeper; the hooks move with the front.",b_layers:"Layers in one hook",ly_1:"1 layer · 3 mm",ly_2:"2 layers · 6 mm",layers_d:"two layers glued together make a stronger hook",b_fsize:"Font size",fs_auto:"auto",fs_auto_b:"As large as fits",fs_d:"the height of the letters",fs_cut:"Only {n} mm fits here — the text is made smaller.",b_hooks:"Hooks",hooks_d:"evenly spaced on the rail",b_front:"Height of the front",front_d:"the bent front band",
 b_text:"Text",t_ph:"Team, name or a wish",t_hint:"Up to 30 characters. The text is sized to fit its place.",
 b_place:"Where",pl_cap:"On the top",pl_front:"Front band",pl_inside:"Inside",pl_back:"Back cover",
 b_font:"Font",b_files:"Files",f_3:"Laser SVG, 3 mm",f_2:"Laser SVG, 2 mm",f_png:"Preview PNG",
 f_note:"Red 0.1 mm = cut, blue = living hinge (cut), black = engrave, green = engrave on the back side (turn the part over).",
 parts:"parts",n_order:"Order",
 o_k:"Order",o_t:"Order your <em>key holder</em>",o_d:"Leave your contacts. We check the design, tell you the price and the date, and only then start.",
 s_sum:"Your design",o_name:"Name",o_phone:"Phone",o_email:"E-mail",o_street:"Street and house number",o_zip:"Postal code",o_city:"City",o_country:"Country",o_qty:"Quantity",o_msg:"Comment",
 country_def:"Finland",o_privacy:"Your data is used only to fulfil and deliver the order.",o_consent:"I agree to the processing of my data for this order.",
 o_pay:"The price depends on the theme. We confirm it before we start.",o_send:"Send the order",o_sending:"Sending…",
 o_thanks:"Thank you! We will write to you with the price and the date.",o_num:"Order number",o_again:"Design another one",
 e_req:"Please fill in this field.",e_email:"Please check your e-mail address.",e_consent:"Please confirm consent to data processing.",
 e_net:"Could not send the order. Please try again or write to us on WhatsApp: +358 41 577 8406.",wa_send:"Send via WhatsApp",
 wa_msg:"Hello! I would like to order a key holder.",th_custom:"Own picture",th_ai:"AI"},
ru:{kick:"Karlo Production · Конструктор ключницы",h1:"Своя <em>ключница</em>",
 lead:"Создайте свою ключницу — тёплую, именную, только вашу. Выберите тему и количество крючков, добавьте имя — и удивите своих близких подарком, который встречает их у самой двери.",tb_prev:"Назад",tb_next:"Далее",b_steps:"Конструктор",
 stage_alt:"3D-превью ключницы",tap_txt:"Нажми, где будет текст",v_3d:"3D",v_plan:"Листы для лазера",loading:"Загрузка…",size:"Размер",
 b_theme:"Тема",th_none:"Без шапки",th_upload:"Своя картинка",fc_ai:"Нарисовать лицо ИИ",fc_ai_d:"ИИ сделает из любого фото (цветного, в профиль, мутного) гравюру анфас",fc_wait:"ИИ рисует… около 20 секунд",fc_err:"ИИ сейчас не смог. Гравировка по фото выше всё равно работает.",fc_lim:"На сегодня ИИ нарисовал достаточно лиц. Попробуйте завтра или оставьте гравировку по фото.",fc_t:"Своё лицо",fc_d:"Фото любого размера: лицо встанет на фермера",fc_hint:"Подвинь фото пальцем, чтобы лицо заполнило овал. Так его и выгравирует лазер.",fc_zoom:"Размер",fc_light:"Яркость",fc_rm:"Убрать лицо",th_upload_d:"PNG, JPG или SVG: чёрный рисунок на белом",
 ai_l:"Тема одним словом",ai_ph:"хоккей, футбол, коты…",ai_go:"Нарисовать",ai_wait:"ИИ рисует… около 20 секунд",
 ai_off:"Рисование ИИ скоро подключим. Загрузите чёрно-белую картинку или напишите нам — нарисуем тему сами.",
 ai_err:"ИИ не смог нарисовать в этот раз. Попробуйте другое слово или позже.",ai_rate:"Слишком много рисунков подряд. Попробуйте через час.",
 th_hint:"Всё тёмное станет гравировкой. Каждая отдельная фигура вырезается и клеится на тёмную подложку, которая повторяет контур.",
 th_small:"Некоторые детали слишком мелкие для резки — мы их убрали.",th_empty:"Картинка пустая: нужен тёмный рисунок на светлом фоне.",
 b_size:"Размер",b_shelf:"Полка",sh_w:"Ширина",sh_d:"Глубина",sh_note:"Ширину можно изменить на 30 мм в обе стороны, глубину — до 30 мм глубже; крючки переезжают вперёд вместе с краем.",b_layers:"Слоёв в одном крючке",ly_1:"1 слой · 3 мм",ly_2:"2 слоя · 6 мм",layers_d:"два слоя, склеенные вместе, — крючок крепче",b_fsize:"Размер шрифта",fs_auto:"авто",fs_auto_b:"Как можно крупнее",fs_d:"высота букв",fs_cut:"Здесь помещается только {n} мм — надпись уменьшена.",b_hooks:"Крючки",hooks_d:"ровно по планке",b_front:"Высота передней стенки",front_d:"гнутая полоса спереди",
 b_text:"Надпись",t_ph:"Команда, имя или пожелание",t_hint:"До 30 символов. Размер подбирается под место.",
 b_place:"Где",pl_cap:"На шапке",pl_front:"Передняя полоса",pl_inside:"Внутри",pl_back:"Задняя крышка",
 b_font:"Шрифт",b_files:"Файлы",f_3:"SVG для лазера, 3 мм",f_2:"SVG для лазера, 2 мм",f_png:"Превью PNG",
 f_note:"Красный 0,1 мм — рез, синий — «гармошка» (рез), чёрный — гравировка, зелёный — гравировка с обратной стороны (деталь перевернуть).",
 parts:"деталей",n_order:"Заказать",
 o_k:"Заказ",o_t:"Закажите свою <em>ключницу</em>",o_d:"Оставьте контакты. Мы проверим макет, назовём цену и срок и только потом начнём.",
 s_sum:"Ваш макет",o_name:"Имя",o_phone:"Телефон",o_email:"E-mail",o_street:"Улица и дом",o_zip:"Индекс",o_city:"Город",o_country:"Страна",o_qty:"Количество",o_msg:"Комментарий",
 country_def:"Финляндия",o_privacy:"Данные используются только для выполнения и доставки заказа.",o_consent:"Я согласен на обработку данных для этого заказа.",
 o_pay:"Цена зависит от темы. Мы подтвердим её до начала работы.",o_send:"Отправить заказ",o_sending:"Отправляем…",
 o_thanks:"Спасибо! Мы напишем вам цену и срок.",o_num:"Номер заказа",o_again:"Сделать ещё одну",
 e_req:"Заполните это поле.",e_email:"Проверьте адрес e-mail.",e_consent:"Подтвердите согласие на обработку данных.",
 e_net:"Не получилось отправить заказ. Попробуйте ещё раз или напишите в WhatsApp: +358 41 577 8406.",wa_send:"Отправить в WhatsApp",
 wa_msg:"Здравствуйте! Хочу заказать ключницу.",th_custom:"Своя картинка",th_ai:"ИИ"},
uk:{kick:"Karlo Production · Конструктор ключниці",h1:"Своя <em>ключниця</em>",
 lead:"Створіть свою ключницю — теплу, іменну, тільки вашу. Оберіть тему й кількість гачків, додайте ім'я — і здивуйте своїх близьких подарунком, що зустрічає їх біля самих дверей.",tb_prev:"Назад",tb_next:"Далі",b_steps:"Конструктор",
 stage_alt:"3D-перегляд ключниці",tap_txt:"Натисни, де буде текст",v_3d:"3D",v_plan:"Листи для лазера",loading:"Завантаження…",size:"Розмір",
 b_theme:"Тема",th_none:"Без шапки",th_upload:"Свій малюнок",fc_ai:"Намалювати обличчя ШІ",fc_ai_d:"ШІ зробить з будь-якого фото (кольорового, у профіль, розмитого) гравюру анфас",fc_wait:"ШІ малює… близько 20 секунд",fc_err:"ШІ зараз не зміг. Гравіювання за фото вище все одно працює.",fc_lim:"На сьогодні ШІ намалював достатньо облич. Спробуйте завтра або залиште гравіювання за фото.",fc_t:"Своє обличчя",fc_d:"Фото будь-якого розміру: обличчя стане на фермера",fc_hint:"Посунь фото пальцем, щоб обличчя заповнило овал. Так його і вигравіює лазер.",fc_zoom:"Розмір",fc_light:"Яскравість",fc_rm:"Прибрати обличчя",th_upload_d:"PNG, JPG або SVG: чорний малюнок на білому",
 ai_l:"Тема одним словом",ai_ph:"хокей, футбол, коти…",ai_go:"Намалювати",ai_wait:"ШІ малює… близько 20 секунд",
 ai_off:"Малювання ШІ скоро підключимо. Завантажте чорно-білий малюнок або напишіть нам — намалюємо тему самі.",
 ai_err:"ШІ не зміг намалювати цього разу. Спробуйте інше слово або пізніше.",ai_rate:"Забагато малюнків поспіль. Спробуйте за годину.",
 th_hint:"Усе темне стане гравіюванням. Кожна окрема фігура вирізається й клеїться на темну підкладку, що повторює контур.",
 th_small:"Деякі деталі задрібні для різання — ми їх прибрали.",th_empty:"Малюнок порожній: потрібен темний малюнок на світлому тлі.",
 b_size:"Розмір",b_shelf:"Полиця",sh_w:"Ширина",sh_d:"Глибина",sh_note:"Ширину можна змінити на 30 мм в обидва боки, глибину — до 30 мм глибше; гачки переїжджають уперед разом із краєм.",b_layers:"Шарів в одному гачку",ly_1:"1 шар · 3 мм",ly_2:"2 шари · 6 мм",layers_d:"два шари, склеєні разом, — гачок міцніший",b_fsize:"Розмір шрифту",fs_auto:"авто",fs_auto_b:"Якомога більше",fs_d:"висота літер",fs_cut:"Тут вміщується лише {n} мм — напис зменшено.",b_hooks:"Гачки",hooks_d:"рівно по планці",b_front:"Висота передньої стінки",front_d:"гнута смуга спереду",
 b_text:"Напис",t_ph:"Команда, ім'я або побажання",t_hint:"До 30 символів. Розмір підбирається під місце.",
 b_place:"Де",pl_cap:"На шапці",pl_front:"Передня смуга",pl_inside:"Всередині",pl_back:"Задня кришка",
 b_font:"Шрифт",b_files:"Файли",f_3:"SVG для лазера, 3 мм",f_2:"SVG для лазера, 2 мм",f_png:"Перегляд PNG",
 f_note:"Червоний 0,1 мм — різ, синій — «гармошка» (різ), чорний — гравіювання, зелений — гравіювання зі зворотного боку (деталь перевернути).",
 parts:"деталей",n_order:"Замовити",
 o_k:"Замовлення",o_t:"Замовте свою <em>ключницю</em>",o_d:"Залиште контакти. Ми перевіримо макет, назвемо ціну й термін і лише тоді почнемо.",
 s_sum:"Ваш макет",o_name:"Ім'я",o_phone:"Телефон",o_email:"E-mail",o_street:"Вулиця й будинок",o_zip:"Індекс",o_city:"Місто",o_country:"Країна",o_qty:"Кількість",o_msg:"Коментар",
 country_def:"Фінляндія",o_privacy:"Дані використовуються лише для виконання й доставки замовлення.",o_consent:"Я погоджуюсь на обробку даних для цього замовлення.",
 o_pay:"Ціна залежить від теми. Ми підтвердимо її до початку роботи.",o_send:"Надіслати замовлення",o_sending:"Надсилаємо…",
 o_thanks:"Дякуємо! Ми напишемо вам ціну й термін.",o_num:"Номер замовлення",o_again:"Зробити ще одну",
 e_req:"Заповніть це поле.",e_email:"Перевірте адресу e-mail.",e_consent:"Підтвердьте згоду на обробку даних.",
 e_net:"Не вдалося надіслати замовлення. Спробуйте ще раз або напишіть у WhatsApp: +358 41 577 8406.",wa_send:"Надіслати у WhatsApp",
 wa_msg:"Вітаю! Хочу замовити ключницю.",th_custom:"Свій малюнок",th_ai:"ШІ"},
fi:{kick:"Karlo Production · Avainteline",h1:"Oma <em>avainteline</em>",
 lead:"Luo oma avaintelineesi — lämmin, henkilökohtainen ja juuri sinun. Valitse teema ja koukkujen määrä, lisää nimi — ja yllätä läheisesi lahjalla, joka toivottaa heidät tervetulleiksi heti ovella.",tb_prev:"Takaisin",tb_next:"Seuraava",b_steps:"Suunnittelija",
 stage_alt:"Avaintelineen 3D-esikatselu",tap_txt:"Napauta, mihin teksti tulee",v_3d:"3D",v_plan:"Laserlevyt",loading:"Ladataan…",size:"Koko",
 b_theme:"Teema",th_none:"Ei yläosaa",th_upload:"Oma kuva",fc_ai:"Piirrä kasvot tekoälyllä",fc_ai_d:"Tekoäly tekee mistä tahansa kuvasta (värikuva, sivukuva, epätarkka) kaiverruksen edestä päin",fc_wait:"Tekoäly piirtää… noin 20 sekuntia",fc_err:"Tekoäly ei nyt onnistunut. Yllä oleva kuvakaiverrus toimii silti.",fc_lim:"Tekoäly on piirtänyt tänään tarpeeksi kasvoja. Kokeile huomenna tai pidä kuvakaiverrus.",fc_t:"Omat kasvot",fc_d:"Kuva missä koossa tahansa: kasvot tulevat maanviljelijälle",fc_hint:"Siirrä kuvaa sormella niin, että kasvot täyttävät soikion. Näin laser sen kaivertaa.",fc_zoom:"Koko",fc_light:"Kirkkaus",fc_rm:"Poista kasvot",th_upload_d:"PNG, JPG tai SVG: musta piirros valkoisella",
 ai_l:"Teema yhdellä sanalla",ai_ph:"jääkiekko, jalkapallo, kissat…",ai_go:"Piirrä",ai_wait:"Tekoäly piirtää… noin 20 sekuntia",
 ai_off:"Tekoälypiirto otetaan pian käyttöön. Lataa mustavalkoinen kuva tai kirjoita meille — piirrämme teeman.",
 ai_err:"Tekoäly ei onnistunut tällä kertaa. Kokeile toista sanaa tai myöhemmin.",ai_rate:"Liian monta piirrosta. Kokeile tunnin päästä.",
 th_hint:"Kaikki tumma kaiverretaan. Jokainen erillinen hahmo leikataan ja liimataan tummalle taustalle, joka seuraa ääriviivaa.",
 th_small:"Osa yksityiskohdista oli liian pieniä leikattaviksi, ne poistettiin.",th_empty:"Kuva on tyhjä: tarvitaan tumma piirros vaalealla pohjalla.",
 b_size:"Koko",b_shelf:"Hylly",sh_w:"Leveys",sh_d:"Syvyys",sh_note:"Leveyttä voi muuttaa 30 mm kumpaankin suuntaan, syvyyttä enintään 30 mm syvemmäksi; koukut siirtyvät reunan mukana eteen.",b_layers:"Kerroksia koukussa",ly_1:"1 kerros · 3 mm",ly_2:"2 kerrosta · 6 mm",layers_d:"kaksi yhteen liimattua kerrosta tekevät koukusta vahvemman",b_fsize:"Fonttikoko",fs_auto:"auto",fs_auto_b:"Niin suuri kuin mahtuu",fs_d:"kirjainten korkeus",fs_cut:"Tähän mahtuu vain {n} mm — tekstiä on pienennetty.",b_hooks:"Koukut",hooks_d:"tasaisesti listassa",b_front:"Etuosan korkeus",front_d:"taivutettu etunauha",
 b_text:"Teksti",t_ph:"Joukkue, nimi tai toive",t_hint:"Enintään 30 merkkiä. Koko sovitetaan paikkaan.",
 b_place:"Missä",pl_cap:"Yläosassa",pl_front:"Etunauha",pl_inside:"Sisällä",pl_back:"Takakansi",
 b_font:"Fontti",b_files:"Tiedostot",f_3:"Laser-SVG, 3 mm",f_2:"Laser-SVG, 2 mm",f_png:"Esikatselu PNG",
 f_note:"Punainen 0,1 mm = leikkaus, sininen = taivutusviillot (leikkaus), musta = kaiverrus, vihreä = kaiverrus takapuolelle (käännä osa).",
 parts:"osaa",n_order:"Tilaa",
 o_k:"Tilaus",o_t:"Tilaa oma <em>avainteline</em>",o_d:"Jätä yhteystietosi. Tarkistamme mallin, kerromme hinnan ja ajan, ja vasta sitten aloitamme.",
 s_sum:"Mallisi",o_name:"Nimi",o_phone:"Puhelin",o_email:"Sähköposti",o_street:"Katuosoite",o_zip:"Postinumero",o_city:"Kaupunki",o_country:"Maa",o_qty:"Määrä",o_msg:"Kommentti",
 country_def:"Suomi",o_privacy:"Tietoja käytetään vain tilauksen toteuttamiseen ja toimitukseen.",o_consent:"Hyväksyn tietojeni käsittelyn tätä tilausta varten.",
 o_pay:"Hinta riippuu teemasta. Vahvistamme sen ennen aloitusta.",o_send:"Lähetä tilaus",o_sending:"Lähetetään…",
 o_thanks:"Kiitos! Kerromme hinnan ja ajan.",o_num:"Tilausnumero",o_again:"Suunnittele toinen",
 e_req:"Täytä tämä kenttä.",e_email:"Tarkista sähköpostiosoite.",e_consent:"Vahvista suostumus tietojen käsittelyyn.",
 e_net:"Tilauksen lähetys epäonnistui. Yritä uudelleen tai kirjoita WhatsAppissa: +358 41 577 8406.",wa_send:"Lähetä WhatsAppissa",
 wa_msg:"Hei! Haluaisin tilata avaintelineen.",th_custom:"Oma kuva",th_ai:"Tekoäly"}
};

/* ---------- state ---------- */
const S = {theme:"none", hooks:HOOKS.def, front:FRONT.def, width:WIDTH.def, depth:DEPTH.def, layers:1, fsize:0, text:"", place:"cap", font:"russo", view:"3d"};
let BASE = null, THEMES = [], cap = null, model = null, sheets = {};
const imgCache = {}, fontCache = {}, vecCache = {};

/* ---------- geometry helpers ---------- */
const PC = () => window.polygonClipping;
const loopArea = l => { let s = 0; for(let i = 0; i < l.length; i++){ const a = l[i], b = l[(i + 1) % l.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const bboxOf = loops => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; loops.forEach(l => l.forEach(([x, y]) => { if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; })); return {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0}; };
const move = (l, dx, dy) => l.map(([x, y]) => [x + dx, y + dy]);
const close = l => (l[0][0] === l[l.length - 1][0] && l[0][1] === l[l.length - 1][1]) ? l : l.concat([l[0]]);
const open = l => (l.length > 1 && l[0][0] === l[l.length - 1][0] && l[0][1] === l[l.length - 1][1]) ? l.slice(0, -1) : l;
const ccw = l => loopArea(l) < 0 ? l.slice().reverse() : l;
const rrect = (x0, y0, w, h, r) => { const p = []; const c = [[x0 + w - r, y0 + r, -90], [x0 + w - r, y0 + h - r, 0], [x0 + r, y0 + h - r, 90], [x0 + r, y0 + r, 180]];
  c.forEach(([cx, cy, a0]) => { for(let i = 0; i <= 6; i++){ const a = (a0 + i * 15) * Math.PI / 180; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } }); return p; };

/* hook slots: holes centred on the old hook positions are moved to the new ones */
const hookSpan = () => HOOKS.span + S.width;
const hookMax = () => Math.min(9, 1 + Math.floor(hookSpan() / 30));
function hookPositions(n){ const pitch = n > 1 ? Math.min(HOOKS.pitch, hookSpan() / (n - 1)) : 0; return Array.from({length:n}, (_, i) => (i - (n - 1) / 2) * pitch); }
/* (the base part is stretched first: its old slots are then at ±(30|90) + half the width change).
   Two-layer hooks are 6 mm thick: their slots are twice as wide, around the same centre. */
function respaceSlots(part, n){
  const h2 = S.width / 2, old = [-90 - h2, -30 - h2, 30 + h2, 90 + h2], holes = part.loops.slice(1), keep = [], slots = [];
  holes.forEach(h => { const b = bboxOf([h]), cx = (b.x0 + b.x1) / 2; (b.w < 4.5 && old.some(o => Math.abs(o - cx) < 2.5) ? slots : keep).push(h); });
  if(!slots.length) return part;
  let tpl = slots[0]; const tb = bboxOf([tpl]), tcx = (tb.x0 + tb.x1) / 2;
  if(S.layers === 2) tpl = tpl.map(([x, y]) => [tcx + (x - tcx) * 2, y]);
  return Object.assign({}, part, {loops:[part.loops[0]].concat(keep, hookPositions(n).map(x => move(tpl, x - tcx, 0)))});
}
/* wider/narrower: every point left of the middle moves left by half the change, right of it — right.
   Slots, tabs and hangers move whole, so the joints still fit; long edges and the long slot get longer.
   A cap above the body (y over `top`) keeps its drawing. */
function widen(loops, top){
  const h = S.width / 2; if(!h) return loops;
  return loops.map(l => l.map(([x, y]) => [top != null && y > top + .5 ? x : x + Math.sign(x) * h, y]));
}
/* deeper: in the shelf walls (2, 3) everything in front of the side-end notches (y > 36) moves forward —
   the rounded front and the hook slots; the plate under the shelf (12) grows to the rail that moves with the hooks */
function deepen(part){
  const d = S.depth; if(!d) return part;
  if(part.n === 2 || part.n === 3) return Object.assign({}, part, {loops:part.loops.map((l, i) => i ? move(l, 0, d) : l.map(([x, y]) => [x, y > 36 ? y + d : y]))});
  if(part.n === 12) return Object.assign({}, part, {loops:part.loops.map(l => l.map(([x, y]) => [x, y > 10 ? y + d : y]))});
  return part;
}

/* the bent front (part 7): unfolded strip with living-hinge kerfs over each bend + 10 mm */
function strip(width){
  const t = 3, rin = 20, legs = 37 + S.depth, top = 210.2 + S.width, arc = Math.PI / 2 * (rin + t / 2), L = 2 * legs + 2 * arc + top;
  const bends = [[legs, legs + arc], [legs + arc + top, legs + 2 * arc + top]], hinge = [], B = 3, P = 2, E = 10;
  bends.forEach(([a, b]) => { const s = a - E, e = b + E, n = Math.floor((e - s) / P); let x = s + ((e - s) - n * P) / 2;
    for(let i = 0; i <= n; i++, x += P){ if(i % 2 === 0) hinge.push([[x, B], [x, width - B]]); else hinge.push([[x, 0], [x, width / 2 - B / 2]], [[x, width / 2 + B / 2], [x, width]]); } });
  return {loops:[[[0, 0], [L, 0], [L, width], [0, width]]], hinge, L, top0:legs + arc, top};
}

/* ---------- text -> loops (mm) ---------- */
function loadFont(k){
  if(fontCache[k]) return fontCache[k];
  return fontCache[k] = new Promise((res, rej) => opentype.load("assets/fonts/" + FONTS[k].file, (e, f) => e ? rej(e) : res(f)));
}
function textLoops(font, text){
  const cmds = font.getPath(text, 0, 0, 100).commands, loops = []; let cur = null, px = 0, py = 0;
  const pt = (x, y) => { cur.push([x / 100, -y / 100]); px = x; py = y; };
  cmds.forEach(c => {
    if(c.type === "M"){ if(cur && cur.length > 2) loops.push(cur); cur = []; pt(c.x, c.y); }
    else if(c.type === "L") pt(c.x, c.y);
    else if(c.type === "Q"){ const x0 = px, y0 = py; for(let i = 1; i <= 8; i++){ const t = i / 8, u = 1 - t; pt(u * u * x0 + 2 * u * t * c.x1 + t * t * c.x, u * u * y0 + 2 * u * t * c.y1 + t * t * c.y); } }
    else if(c.type === "C"){ const x0 = px, y0 = py; for(let i = 1; i <= 10; i++){ const t = i / 10, u = 1 - t; pt(u*u*u*x0 + 3*u*u*t*c.x1 + 3*u*t*t*c.x2 + t*t*t*c.x, u*u*u*y0 + 3*u*u*t*c.y1 + 3*u*t*t*c.y2 + t*t*t*c.y); } }
    else if(c.type === "Z"){ if(cur && cur.length > 2) loops.push(cur); cur = null; }
  });
  if(cur && cur.length > 2) loops.push(cur);
  return loops.map(open);
}
/* fit text loops (font units = 1 mm at size 1) into a box, centred; mirror for the back side */
let textH = 0, textCut = false;   /* the letter height that really went in, and whether the chosen one did not fit */
function fitText(loops, box, mirror){
  if(!loops.length) return [];
  const b = bboxOf(loops), fit = Math.min(box.w / b.w, box.h / b.h), s = S.fsize ? Math.min(fit, S.fsize / b.h) : fit;
  textH = Math.max(textH, b.h * s); if(S.fsize && S.fsize / b.h > fit + 1e-6) textCut = true;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  return loops.map(l => l.map(([x, y]) => { const X = (x - (b.x0 + b.x1) / 2) * s; return [cx + (mirror ? -X : X), cy + (y - (b.y0 + b.y1) / 2) * s]; }));
}

/* ---------- the model: every part with its flat outline, engraving and place ---------- */
function buildModel(textGeo){
  const P = BASE.parts, byN = n => P.find(p => p.n === n), parts = [];
  const top13 = bboxOf([byN(13).loops[0]]).y1, h2 = S.width / 2;
  textH = 0; textCut = false;
  const add = (p, extra) => parts.push(Object.assign({engrave:[], engraveBack:[], off:ASM[p.n] || [0, 0, 0]}, p, extra || {}));
  /* the shelf size: stretched outlines; the side ends move out, the rail moves forward */
  const sized = p => {
    if(p.axis === 0) return p.n === 4 || p.n === 5 ? Object.assign({}, p, {w0:p.w0 + Math.sign(p.w0) * h2}) : p;
    if(p.n === 7) return p;
    const q = deepen(Object.assign({}, p, {loops:widen(p.loops, p.axis === 2 && [1, 13, 16].includes(p.n) ? top13 : null)}));
    if(p.n === 11 && S.depth){ const o = ASM[11]; return Object.assign({}, q, {off:[o[0], o[1], o[2] + S.depth]}); }
    return q;
  };
  P.forEach(p0 => {
    if([6, 8, 9, 10].includes(p0.n)) return;
    const p = sized(p0);                          // hooks: added below, as many as chosen
    if([2, 3, 11].includes(p.n)) return add(respaceSlots(p, S.hooks));
    if(p.n === 7){ const st = strip(30 + S.front), B = p.bent;
      return add(Object.assign({}, p, st, {size:[+st.L.toFixed(1), 30 + S.front], bent:Object.assign({}, B, {x0:B.x0 - h2, x1:B.x1 + h2, z1:B.z1 + S.depth})})); }
    if(cap && cap.vec && cap.replace[p.n]) return add(Object.assign({}, p, {loops:widen(cap.replace[p.n], top13), dark:cap.dark.includes(p.n)}));
    if(p.n === 13 && cap && cap.back.length) return add(Object.assign({}, p, {loops:withCap(p, top13)}, {dark:true}));
    add(p, p.n === 13 ? {dark:true} : null);
  });
  /* hooks: one 3 mm layer, or two glued side by side (6 mm); they move forward with a deeper shelf */
  const hook = Object.assign({}, byN(6)); if(S.depth) hook.loops = hook.loops.map(l => move(l, S.depth, 0));
  hookPositions(S.hooks).forEach((x, i) => {
    if(S.layers === 2){ add(Object.assign({}, hook, {n:6, id:"hook" + (i + 1) + "a", w0:x - 3})); add(Object.assign({}, hook, {n:6, id:"hook" + (i + 1) + "b", w0:x})); }
    else add(Object.assign({}, hook, {n:6, id:"hook" + (i + 1), w0:x - 1.5}));
  });
  /* cap pieces: glued on the front of the rear sheet's cap */
  const p13 = byN(13), zFront = p13.w0 + 3;
  if(cap && cap.vec) cap.pieces.forEach((pc, i) => { const on = byN(pc.on);
    const withFace = pc.face && FACE.url;   // the visitor's photo engraved in the oval instead of the drawn face
    add({n:20 + i, id:"cap" + (i + 1), name:pc.name, t:3, axis:2, w0:on.w0 + on.t, off:ASM[pc.on], loops:pc.cut,
      engrave:withFace ? pc.engraveNoFace : pc.engrave, faceImg:withFace ? Object.assign({url:FACE.url, prev:FACE.prev}, pc.face) : null}); });
  else if(cap) cap.pieces.forEach((pc, i) => add({n:20 + i, id:"cap" + (i + 1), name:"cap piece " + (i + 1), t:3, axis:2, w0:zFront, off:ASM[13],
    loops:[move(pc.cut[0], 0, top13)], engrave:pc.engrave.map(l => move(l, 0, top13))}));
  /* text */
  if(textGeo && textGeo.length){
    const pl = S.place;
    if(pl === "cap"){
      const tb = bboxOf(textGeo), lh = S.fsize || 10, h = Math.max(16, lh + 6), w = Math.min(240 + S.width, Math.max(60, tb.w / tb.h * lh + 16)), y = cap && cap.pieces.length ? 4 : 6;
      const plate = rrect(-w / 2, top13 + y, w, h, 4);
      add({n:30, id:"plate", name:"name plate", t:3, axis:2, w0:zFront + (cap && cap.pieces.length ? 3 : 0), off:ASM[13], loops:[plate],
        engrave:fitText(textGeo, {x:-w / 2 + 6, y:top13 + y + 3, w:w - 12, h:h - 6})});
      if(!cap || (!cap.back.length && !cap.vec)){   // no theme: the plate sits on a small back tab joined to the rear sheet
        const i = parts.findIndex(q => q.n === 13);
        parts[i] = Object.assign({}, parts[i], {loops:withCap(parts[i], top13, [ccw(rrect(-w / 2 - 4, -6, w + 8, y + h + 10, 6))])});
      }
    }else if(pl === "front"){
      const p7 = parts.find(q => q.n === 7), W = 30 + S.front;
      p7.engrave = fitText(textGeo, {x:p7.top0 + 8, y:4, w:p7.top - 16, h:W - 8});
    }else if(pl === "back"){      // back cover = the 2 mm overlay 16 (owner)
      const p16 = parts.find(q => q.n === 16); p16.engrave = fitText(textGeo, {x:-100 - h2, y:-18, w:200 + S.width, h:40});
    }else if(pl === "inside"){    // inside = the rear sheet 13 (owner)
      const q = parts.find(q => q.n === 13); q.engrave = (q.engrave || []).concat(fitText(textGeo, {x:-82 - h2, y:-38, w:164 + S.width, h:30}));
    }
  }
  return {parts, top13};
}

/* rear sheet (part 13) + the cap's dark back, joined; islands that do not reach the sheet get a 10 mm bridge */
function withCap(p, top13, extra){
  const pc = PC(), outer = ccw(open(p.loops[0])), holes = p.loops.slice(1);
  const backs = (extra || cap.back.map(l => ccw(move(l, 0, top13)))).map(l => {
    const b = bboxOf([l]); const polys = [[close(l)]];
    if(b.y0 > top13 - 1){ const cx = (b.x0 + b.x1) / 2; polys.push([close([[cx - 5, top13 - 4], [cx + 5, top13 - 4], [cx + 5, b.y0 + 4], [cx - 5, b.y0 + 4]])]); }
    return polys;
  }).flat();
  const u = pc.union([[close(outer)]], ...backs);
  u.sort((a, b) => Math.abs(loopArea(b[0])) - Math.abs(loopArea(a[0])));
  return [open(u[0][0])].concat(u[0].slice(1).map(open), holes);
}

/* ---------- laser sheets ---------- */
const f2 = n => (+n).toFixed(2);
function sheetSVG(parts, t){
  const P = parts.filter(p => p.t === t).map(p => { const b = bboxOf(p.loops); return {p, b}; }).sort((a, c) => c.b.h - a.b.h);
  const gap = 4; let x = gap, y = gap, row = 0; const place = [];
  P.forEach(o => { if(x + o.b.w + gap > SHEET_W){ x = gap; y += row + gap; row = 0; } place.push([o, x, y]); x += o.b.w + gap; row = Math.max(row, o.b.h); });
  const H = y + row + gap, out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_W}mm" height="${f2(H)}mm" viewBox="0 0 ${SHEET_W} ${f2(H)}">`,
    `<!-- Karlo_design wall key holder · plywood ${t} mm · red 0.1 mm = outer contours · black 0.1 mm = inner contours and the living hinge (cut through) · green = engrave · magenta = engrave on the back side -->`);
  place.forEach(([o, px, py]) => {
    const {p, b} = o, T = ([X, Y]) => `${f2(X - b.x0 + px)},${f2(b.y1 - Y + py)}`;
    const d = ls => ls.map(l => "M" + open(l).map(T).join("L") + "Z").join("");
    out.push(`<g id="${p.id || "part" + String(p.n).padStart(2, "0")}">`);
    if(p.engrave && p.engrave.length) out.push(`<path fill="#00ff00" fill-rule="evenodd" stroke="none" d="${d(p.engrave)}"/>`);
    if(p.faceImg){   // photo: 1-bit picture, 10 px/mm, clipped to the oval — raster engrave
      const F = p.faceImg, X = F.cx - b.x0 + px, Y = b.y1 - F.cy + py, cid = "face-" + (p.id || p.n);
      out.push(`<clipPath id="${cid}"><ellipse cx="${f2(X)}" cy="${f2(Y)}" rx="${F.rx}" ry="${F.ry}"/></clipPath>`,
        `<image href="${F.url}" x="${f2(X - F.rx)}" y="${f2(Y - F.ry)}" width="${f2(2 * F.rx)}" height="${f2(2 * F.ry)}" preserveAspectRatio="none" clip-path="url(#${cid})" style="image-rendering:pixelated"/>`);
    }
    if(p.engraveBack && p.engraveBack.length) out.push(`<path fill="#ff00ff" fill-rule="evenodd" stroke="none" d="${d(p.engraveBack)}"/>`);
    if(p.loops.length > 1) out.push(`<path fill="none" stroke="#000000" stroke-width="0.1" d="${d(p.loops.slice(1))}"/>`);
    if(p.hinge) out.push(`<path fill="none" stroke="#000000" stroke-width="0.1" d="${p.hinge.map(l => "M" + l.map(T).join("L")).join("")}"/>`);
    out.push(`<path fill="none" stroke="#ff0000" stroke-width="0.1" d="${d([p.loops[0]])}"/>`);
    out.push("</g>");
  });
  out.push("</svg>");
  return {svg:out.join("\n"), w:SHEET_W, h:H, n:P.length};
}

/* ---------- themes ---------- */
function loadImage(src){
  if(imgCache[src]) return imgCache[src];
  return imgCache[src] = new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
async function setTheme(id, img){
  S.theme = id; const note = $("#khThNote"); note.textContent = "";
  $$("#khThemes .kc-opt input").forEach(i => { i.checked = i.value === id; });
  if(id === "none"){ cap = null; faceBox(); return rebuild(); }
  try{
    const th = THEMES.find(t => t.id === id);
    if(!img && th && th.vec){   // a ready theme drawn by the owner: replaced outlines + pieces, already laser-ready
      const v = await (vecCache[th.vec] || (vecCache[th.vec] = fetch(th.vec).then(r => r.json())));
      cap = {vec:true, replace:v.replace, pieces:v.pieces, dark:v.dark || [], back:[], warnings:[]};
      faceBox();
      if(S.place === "cap"){ S.place = "back"; const r = document.querySelector('input[name="khPlace"][value="back"]'); if(r) r.checked = true; }   // the art fills the cap: text on the big front cover
      return rebuild();
    }
    const im = img || await loadImage(th.img);
    cap = KHT.fromImage(im); faceBox();
    if(!cap.pieces.length){ cap = null; note.textContent = KD.t("th_empty"); }
    else if(cap.warnings.includes("small")) note.textContent = KD.t("th_small");
  }catch(e){ cap = null; note.textContent = KD.t("th_empty"); }
  rebuild();
}
function themeCards(){
  const L = KD.lang, el = $("#khThemes");
  const card = (id, label, thumb) => `<label class="kc-opt kh-th"><input type="radio" name="khTheme" value="${KD.esc(id)}"${S.theme === id ? " checked" : ""}><span class="box">${thumb ? `<img src="${KD.esc(thumb)}" alt="" loading="lazy">` : `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 34h32"/></svg>`}<b>${KD.esc(label)}</b></span></label>`;
  el.innerHTML = card("none", KD.t("th_none")) + THEMES.map(t => card(t.id, t.name[L] || t.name.en, t.img)).join("") +
    (imgCache.custom ? card("custom", KD.t("th_custom")) : "") + (imgCache.ai ? card("ai", KD.t("th_ai") + " · " + (S.aiTopic || "")) : "");
}

/* ---------- AI: one word -> picture (Cloudflare Worker -> Gemini) ---------- */
async function aiDraw(){
  const topic = $("#khAi").value.trim(), note = $("#khAiNote"), btn = $("#khAiGo");
  if(!topic) return $("#khAi").focus();
  if(!API()){ note.textContent = KD.t("ai_off"); return; }
  btn.disabled = true; note.textContent = KD.t("ai_wait");
  try{
    const r = await fetch(API() + "/api/kh-theme", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({topic, lang:KD.lang})});
    if(r.status === 429){ note.textContent = KD.t("ai_rate"); return; }
    const j = await r.json().catch(() => ({}));
    if(!r.ok || !j.image){ note.textContent = KD.t(j.error === "off" ? "ai_off" : "ai_err"); return; }
    imgCache.ai = loadImage(j.image); S.aiTopic = topic; note.textContent = "";
    themeCards(); await setTheme("ai", await imgCache.ai);
  }catch(e){ note.textContent = KD.t("ai_err"); }
  finally{ btn.disabled = false; }
}

/* ---------- rebuild everything ---------- */
let busy = 0;
async function rebuild(){
  const my = ++busy;
  let tg = null;
  if(S.text.trim()){ try{ tg = textLoops(await loadFont(S.font), S.text.trim()); }catch(e){ tg = null; } }
  if(my !== busy) return;
  model = buildModel(tg);
  sheets = {3:sheetSVG(model.parts, 3), 2:sheetSVG(model.parts, 2)};
  if(window.KH3D) KH3D.show(model);
  renderPlan(); summary();
  const fn = $("#khFsNote"); if(fn) fn.textContent = S.text.trim() && textCut ? KD.t("fs_cut").replace("{n}", Math.round(textH)) : "";
  const all = bboxOf(model.parts.filter(p => p.axis === 2 && p.n !== 16).flatMap(p => p.loops));
  $("#khSize").textContent = `${Math.round(all.w)} × ${Math.round(all.h)} mm`;
}
function renderPlan(){
  const el = $("#khPlan"); if(el.hidden) return;
  el.innerHTML = [3, 2].map(t => `<figure><figcaption>${t} mm · ${KD.esc(KD.t("parts"))}: ${sheets[t].n}</figcaption>${sheets[t].svg.replace(/<svg /, '<svg class="kh-sheet" ').replace(/stroke-width="0.1"/g, 'stroke-width="0.6"')}</figure>`).join("");
}
function summary(){
  const L = KD.lang, th = S.theme === "none" ? KD.t("th_none") : S.theme === "custom" ? KD.t("th_custom") : S.theme === "ai" ? KD.t("th_ai") + " · " + (S.aiTopic || "") : (THEMES.find(t => t.id === S.theme) || {name:{}}).name[L] || S.theme;
  $("#khSum").innerHTML = `<b>${KD.esc(th)}</b><span>${KD.esc(KD.t("b_hooks"))}: ${S.hooks} · ${KD.esc(KD.t("ly_" + S.layers))} · ${KD.esc(KD.t("sh_w"))}: ${WIDTH.base + S.width} mm · ${KD.esc(KD.t("sh_d"))}: ${DEPTH.base + S.depth} mm · ${KD.esc(KD.t("b_front"))}: ${30 + S.front} mm${S.text.trim() ? ` · «${KD.esc(S.text.trim())}» · ${KD.esc(KD.t("pl_" + S.place))} · ${FONTS[S.font].name} · ${KD.esc(KD.t("b_fsize"))}: ${textH ? Math.round(textH) + " mm" : KD.esc(KD.t("fs_auto"))}` : ""}</span>`;
}

/* ---------- «try it on the wall» (kd-tryon.js) ---------- */
window.KDTryInfo = {angles:true, name:"keyholder"};
window.KDAr = {place:"wall", name:"Karlo key holder", get:() => window.KH3D && KH3D.root()};
window.KDTrySrc = (yaw, pitch) => window.KH3D && KH3D.cutout ? KH3D.cutout(yaw, pitch) : null;

/* ---------- files ---------- */
function download(name, data, type){
  const a = document.createElement("a"); a.href = typeof data === "string" && data.startsWith("data:") ? data : URL.createObjectURL(new Blob([data], {type}));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const pngData = () => (window.KH3D && KH3D.snapshot()) || "";
function bothSheets(){
  /* one file for the order: the 3 mm sheet, then the 2 mm sheet under it */
  const a = sheets[3], b = sheets[2], H = a.h + b.h + 10;
  const inner = s => s.svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_W}mm" height="${f2(H)}mm" viewBox="0 0 ${SHEET_W} ${f2(H)}"><g id="sheet-3mm">${inner(a)}</g><g id="sheet-2mm" transform="translate(0 ${f2(a.h + 10)})">${inner(b)}</g></svg>`;
}

/* ---------- order ---------- */
const form = $("#kcForm"), err = $("#kcErr");
function waLink(){ return `https://wa.me/${PHONE}?text=${encodeURIComponent(KD.t("wa_msg") + "\n" + $("#khSum").innerText)}`; }
function fail(msg, field){ KD.fieldError(form, err, msg, field); }
form.addEventListener("submit", async e => {
  e.preventDefault(); err.textContent = "";
  const val = n => (form.elements[n].value || "").trim();
  for(const n of ["name", "phone", "email", "street", "zip", "city", "country", "qty"]) if(!val(n)){ fail(KD.t("e_req"), form.elements[n]); return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email"))){ fail(KD.t("e_email"), form.elements.email); return; }
  if(!form.elements.consent.checked){ fail(KD.t("e_consent"), form.elements.consent); return; }
  const btn = $("#kcSend"), label = btn.querySelector("span");
  btn.disabled = true; label.textContent = KD.t("o_sending");
  try{
    const th = $("#khSum b").textContent;
    const body = {name:val("name"), phone:val("phone"), email:val("email"), street:val("street"), zip:val("zip"), city:val("city"), country:val("country"),
      qty:Math.max(1, Math.min(500, parseInt(val("qty"), 10) || 1)), comment:[val("comment"), `Крючков: ${S.hooks} (${S.layers === 2 ? "2 слоя, 6 мм" : "1 слой, 3 мм"}), полка ${WIDTH.base + S.width} × ${DEPTH.base + S.depth} мм (ширина × глубина), передняя стенка ${30 + S.front} мм, надпись: ${S.text.trim() ? "«" + S.text.trim() + "» (" + S.place + ", высота букв " + (textH ? Math.round(textH) + " мм" : "—") + (S.fsize ? "" : ", авто") + ")" : "нет"}${FACE.url ? ", своё лицо на фермере (растровая гравировка в SVG)" : ""}`].filter(Boolean).join("\n"),
      shape:"keyholder", shape_name:"Ключница · " + th, font:S.font, font_name:FONTS[S.font].name, wood:"birch", wood_name:"Фанера 3 мм + 2 мм",
      line1:S.text.trim() || th, line2:"", size_mm:$("#khSize").textContent, svg:bothSheets(), png:pngData(), lang:KD.lang, page:location.href, website:val("website") || ""};
    const r = await fetch(ORDER_ENDPOINT, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(body)});
    const j = await r.json();
    if(!j.ok) throw new Error(j.error || "order");
    form.hidden = true; $("#kcDone").hidden = false; $("#kcNum").textContent = j.order || "";
  }catch(x){
    fail(KD.esc(KD.t("e_net")) + ` <a class="lnk" href="${waLink()}" target="_blank" rel="noopener">${KD.esc(KD.t("wa_send"))} →</a>`);
  }finally{ btn.disabled = false; label.textContent = KD.t("o_send"); }
});
$("#kcAgain").addEventListener("click", () => { form.reset(); form.hidden = false; $("#kcDone").hidden = true; form.elements.country.value = KD.t("country_def"); $("#build").scrollIntoView({behavior:"smooth"}); });

/* ---------- controls ---------- */
function controls(){
  $("#khFonts").innerHTML = Object.entries(FONTS).map(([k, f]) => `<label class="kc-opt"><input type="radio" name="khFont" value="${k}"${S.font === k ? " checked" : ""}><span class="box"><b style="font-family:'kh-${k}',sans-serif;font-size:1.25em">Karlo Карло</b><small>${f.name}</small></span></label>`).join("");
  $("#khPlaces").innerHTML = PLACES.map(k => `<label class="kc-opt"><input type="radio" name="khPlace" value="${k}"${S.place === k ? " checked" : ""}><span class="box"><b data-i18n="pl_${k}">${KD.esc(KD.t("pl_" + k))}</b></span></label>`).join("");
}
let tmr = 0; const soon = () => { clearTimeout(tmr); tmr = setTimeout(rebuild, 180); };
document.addEventListener("change", e => {
  const t = e.target;
  if(t.name === "khTheme" && t.value !== "custom" && t.value !== "ai") setTheme(t.value).catch(() => {});
  if(t.name === "khFont"){ S.font = t.value; soon(); }
  if(t.name === "khPlace"){ S.place = t.value; soon(); }
});
$("#khUpload").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; if(!f) return;
  const url = URL.createObjectURL(f); imgCache.custom = loadImage(url); themeCards();
  try{ await setTheme("custom", await imgCache.custom); }catch(x){ $("#khThNote").textContent = KD.t("th_empty"); }
});
/* custom/ai cards point at their cached image */
const _set = setTheme;
document.addEventListener("change", e => { if(e.target.name === "khTheme" && (e.target.value === "custom" || e.target.value === "ai")) imgCache[e.target.value].then(im => _set(e.target.value, im)); }, true);
$("#khAiGo").addEventListener("click", aiDraw);
$("#khAi").addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); aiDraw(); } });
$$("[data-cnt]").forEach(b => b.addEventListener("click", () => {
  S.hooks = Math.max(HOOKS.min, Math.min(hookMax(), S.hooks + +b.dataset.cnt)); $("#khHooks").textContent = S.hooks; soon();
}));
$$("[data-layers]").forEach(b => b.addEventListener("click", () => {
  S.layers = +b.dataset.layers; $$("[data-layers]").forEach(x => x.setAttribute("aria-pressed", x === b)); soon();
}));
const mm = v => v + " mm";
$("#khWidth").addEventListener("input", e => {
  S.width = +e.target.value; $("#khWidthV").textContent = mm(WIDTH.base + S.width);
  if(S.hooks > hookMax()){ S.hooks = hookMax(); $("#khHooks").textContent = S.hooks; }
  soon();
});
$("#khDepth").addEventListener("input", e => { S.depth = +e.target.value; $("#khDepthV").textContent = mm(DEPTH.base + S.depth); soon(); });
function fsOut(){ $("#khFsizeV").textContent = S.fsize ? mm(S.fsize) : KD.t("fs_auto"); $("#khFsAuto").setAttribute("aria-pressed", !S.fsize); }
$("#khFsize").addEventListener("input", e => { S.fsize = +e.target.value; fsOut(); soon(); });
$("#khFsAuto").addEventListener("click", () => { S.fsize = 0; $("#khFsize").value = 12; fsOut(); soon(); });
$("#khFront").addEventListener("input", e => { S.front = +e.target.value; $("#khFrontV").textContent = (30 + S.front) + " mm"; soon(); });
$("#khText").addEventListener("input", e => { S.text = KD.engraveText(e.target, $("#khTextNote")).slice(0, MAX_CHARS); $("#khCnt").textContent = S.text.length + "/" + MAX_CHARS; soon(); });
$$(".kh-views button").forEach(b => b.addEventListener("click", () => {
  S.view = b.dataset.view; $$(".kh-views button").forEach(x => x.setAttribute("aria-pressed", x === b));
  $("#khPlan").hidden = S.view !== "plan"; $("#khStage").classList.toggle("plan", S.view === "plan"); renderPlan();
}));
$("#khF3").addEventListener("click", () => download("karlo-keyholder-3mm.svg", sheets[3].svg, "image/svg+xml"));
$("#khF2").addEventListener("click", () => download("karlo-keyholder-2mm.svg", sheets[2].svg, "image/svg+xml"));
$("#khFp").addEventListener("click", () => { const d = pngData(); if(d) download("karlo-keyholder.png", d); });

KD.onLang(() => { controls(); themeCards(); summary(); fsOut(); if(!form.elements.country.value || Object.values(T).some(d => d.country_def === form.elements.country.value)) form.elements.country.value = KD.t("country_def"); });
KD.page(T);

/* ---------- start ---------- */
Promise.all([fetch("assets/data/keyholder_base.json").then(r => r.json()), fetch("assets/data/themes/index.json").then(r => r.json()).catch(() => [])])
  .then(([b, th]) => {
    BASE = b; THEMES = th; $("#khHooks").textContent = S.hooks;
    controls(); themeCards(); $("#khLoad").hidden = true;
    const first = new URLSearchParams(location.search).get("theme");
    return first && THEMES.some(t => t.id === first) ? setTheme(first) : rebuild();
  })
  .catch(e => { console.error(e); $("#khLoad").textContent = "Error"; });

/* ---------- your face on the farmer: photo -> 1-bit engraving in the oval, all in the browser ---------- */
const FACE = {img:null, photo:null, line:false, ox:0, oy:0, sc:1, sc0:1, light:0, url:"", prev:null};
const FRES = 10, FVIEW = 20;   // engraving 10 px/mm (0.1 mm dots); the editor shows 20 px/mm
const facePiece = () => cap && cap.pieces && cap.pieces.find(p => p.face);
function faceBox(){ const box = $("#khFaceBox"); if(box) box.hidden = !facePiece(); }
function faceRender(){
  const pc = facePiece(); if(!pc || !FACE.img) return;
  const F = pc.face, W = Math.ceil(2 * F.rx * FRES), H = Math.ceil(2 * F.ry * FRES);
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
  const k = FRES / FACE.sc; x.setTransform(k, 0, 0, k, W / 2 - FACE.ox * k, H / 2 - FACE.oy * k); x.drawImage(FACE.img, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
  const d = x.getImageData(0, 0, W, H), px = d.data, g = new Float32Array(W * H), inE = new Uint8Array(W * H), vals = [];
  for(let j = 0; j < H; j++) for(let i = 0; i < W; i++){
    const n = j * W + i, u = (i + .5 - W / 2) / (W / 2), v = (j + .5 - H / 2) / (H / 2);
    g[n] = .299 * px[n * 4] + .587 * px[n * 4 + 1] + .114 * px[n * 4 + 2];
    if(u * u + v * v <= 1){ inE[n] = 1; vals.push(g[n]); }
  }
  vals.sort((a, b) => a - b);
  const lo = vals[Math.floor(vals.length * .03)] || 0, hi = vals[Math.floor(vals.length * .97)] || 255, span = Math.max(20, hi - lo);
  for(let n = 0; n < g.length; n++) g[n] = Math.max(0, Math.min(255, Math.pow(Math.max(0, Math.min(1, (g[n] - lo) / span)), .9) * 255 + FACE.light * 1.6));
  const out = x.createImageData(W, H), pv = document.createElement("canvas"); pv.width = W; pv.height = H;
  const px2 = pv.getContext("2d"), pd = px2.createImageData(W, H);
  for(let j = 0; j < H; j++) for(let i = 0; i < W; i++){   // Floyd–Steinberg: black dot = burn
    const n = j * W + i, o = g[n], b = o < 128 ? 0 : 255, e = FACE.line ? 0 : o - b;   // AI drawing: clean lines, no dots
    if(i + 1 < W) g[n + 1] += e * 7 / 16;
    if(j + 1 < H){ if(i) g[n + W - 1] += e * 3 / 16; g[n + W] += e * 5 / 16; if(i + 1 < W) g[n + W + 1] += e / 16; }
    const burn = inE[n] && !b;
    out.data[n * 4] = out.data[n * 4 + 1] = out.data[n * 4 + 2] = burn ? 0 : 255; out.data[n * 4 + 3] = 255;
    if(burn){ pd.data[n * 4] = 52; pd.data[n * 4 + 1] = 26; pd.data[n * 4 + 2] = 8; pd.data[n * 4 + 3] = 235; }
  }
  x.putImageData(out, 0, 0); px2.putImageData(pd, 0, 0);
  FACE.url = c.toDataURL("image/png"); FACE.prev = pv;
  faceView(pc.face);
}
function faceView(F){
  const cv = $("#khFaceCv"); if(!cv || !FACE.prev) return;
  cv.width = Math.round(2 * F.rx * FVIEW); cv.height = Math.round(2 * F.ry * FVIEW);
  const x = cv.getContext("2d"); x.clearRect(0, 0, cv.width, cv.height);
  x.save(); x.beginPath(); x.ellipse(cv.width / 2, cv.height / 2, cv.width / 2 - 1, cv.height / 2 - 1, 0, 0, 7); x.clip();
  x.fillStyle = "#e8d3a8"; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = false; x.drawImage(FACE.prev, 0, 0, cv.width, cv.height); x.restore();
  x.strokeStyle = "#c9a45c"; x.lineWidth = 2; x.beginPath(); x.ellipse(cv.width / 2, cv.height / 2, cv.width / 2 - 1, cv.height / 2 - 1, 0, 0, 7); x.stroke();
}
let faceT = 0; const faceSoon = () => { faceRender(); clearTimeout(faceT); faceT = setTimeout(rebuild, 160); };
async function faceLoad(file){
  const pc = facePiece(); if(!pc || !file) return;
  const url = URL.createObjectURL(file), im = await loadImage(url);
  // big photos are scaled down once: enough for a 13 mm face
  const m = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
  c.width = Math.round(im.naturalWidth * m); c.height = Math.round(im.naturalHeight * m); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  FACE.img = FACE.photo = c; FACE.line = false; FACE.light = 0; $("#khFaceAiNote").textContent = ""; $("#khFaceL").value = 0; $("#khFaceZ").value = 1;
  const F = pc.face; let fx = c.width / 2, fy = c.height * .42, fw = Math.min(c.width, c.height) * .42;
  try{   // the browser's own face finder, where it has one (free, on the device)
    if("FaceDetector" in window){ const f = (await new window.FaceDetector({fastMode:true, maxDetectedFaces:1}).detect(c))[0];
      if(f){ const bx = f.boundingBox; fx = bx.x + bx.width / 2; fy = bx.y + bx.height * .45; fw = bx.width * 1.05; } }
  }catch(e){}
  FACE.ox = fx; FACE.oy = fy; FACE.sc0 = FACE.sc = fw / (2 * F.rx);
  $("#khFaceEd").hidden = false; faceSoon();
}
/* AI: the photo goes to our Apps Script (the AI key is kept there), back comes an engraving facing forward */
async function faceAi(){
  const pc = facePiece(), note = $("#khFaceAiNote"), btn = $("#khFaceAi"); if(!pc || !FACE.photo) return;
  const ph = FACE.photo, m = Math.min(1, 768 / Math.max(ph.width, ph.height)), c = document.createElement("canvas");
  c.width = Math.round(ph.width * m); c.height = Math.round(ph.height * m); c.getContext("2d").drawImage(ph, 0, 0, c.width, c.height);
  btn.disabled = true; note.textContent = KD.t("fc_wait");
  try{
    const r = await fetch(ORDER_ENDPOINT, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"},
      body:JSON.stringify({kind:"face", photo:c.toDataURL("image/jpeg", .85).split(",")[1]})});
    const j = await r.json();
    if(!j.ok) throw new Error(j.error || "ai");
    const im = await loadImage(j.image), g = document.createElement("canvas");
    g.width = im.naturalWidth; g.height = im.naturalHeight; g.getContext("2d").drawImage(im, 0, 0);
    FACE.img = g; FACE.line = true; FACE.light = 0; $("#khFaceL").value = 0; $("#khFaceZ").value = 1;
    let fx = g.width / 2, fy = g.height * .32, fw = g.width * .3;
    try{ if("FaceDetector" in window){ const f = (await new window.FaceDetector({fastMode:true, maxDetectedFaces:1}).detect(g))[0];
      if(f){ const bx = f.boundingBox; fx = bx.x + bx.width / 2; fy = bx.y + bx.height * .45; fw = bx.width * 1.05; } } }catch(e){}
    FACE.ox = fx; FACE.oy = fy; FACE.sc0 = FACE.sc = fw / (2 * pc.face.rx);
    note.textContent = ""; faceSoon();
  }catch(e){ note.textContent = KD.t(String(e.message) === "limit" ? "fc_lim" : "fc_err"); }
  finally{ btn.disabled = false; }
}
$("#khFace").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; if(f) faceLoad(f).catch(() => {}); e.target.value = ""; });
$("#khFaceAi").addEventListener("click", faceAi);
$("#khFaceZ").addEventListener("input", e => { if(!FACE.img) return; FACE.sc = FACE.sc0 / +e.target.value; faceSoon(); });
$("#khFaceL").addEventListener("input", e => { FACE.light = +e.target.value; faceSoon(); });
$("#khFaceRm").addEventListener("click", () => { FACE.img = FACE.photo = null; FACE.line = false; FACE.url = ""; FACE.prev = null; $("#khFaceEd").hidden = true; rebuild(); });
(() => {
  const cv = $("#khFaceCv"); let drag = null;
  cv.addEventListener("pointerdown", e => { if(!FACE.img) return; drag = {x:e.clientX, y:e.clientY}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => {
    if(!drag) return; const r = cv.getBoundingClientRect(), mm = (cv.width / r.width) / FVIEW;
    FACE.ox -= (e.clientX - drag.x) * mm * FACE.sc; FACE.oy -= (e.clientY - drag.y) * mm * FACE.sc; drag = {x:e.clientX, y:e.clientY}; faceSoon();
  });
  const end = () => { drag = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
})();

function setPlace(pl){
  if(!PLACES.includes(pl)) return;
  S.place = pl; const r = document.querySelector(`input[name="khPlace"][value="${pl}"]`); if(r) r.checked = true;
  if(!S.text.trim()){ const t = $("#khText"); if(t){ t.focus({preventScroll:true}); } }
  soon();
}
window.KH = {S, get model(){ return model; }, get sheets(){ return sheets; }, setTheme, rebuild, strip, hookPositions, setPlace};
})();
