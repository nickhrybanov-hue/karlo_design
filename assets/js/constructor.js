/* Karlo_design — keychain builder (constructor.html).
   Live preview on <canvas>, laser-ready SVG (text converted to curves with opentype.js),
   PNG preview, and the order form that posts to a Google Apps Script web app. */
(() => {
"use strict";

/* ===== Google Apps Script web app URL (Deploy → Web app → …/exec). Paste it here. ===== */
const ORDER_ENDPOINT = "https://script.google.com/macros/s/AKfycbxRxy6rg3FuSNiE-lkOuybJczjOaHNdUdxenjx7NTnuYr3cEXYwpQUIsiIVgT-pBc8/exec";

const PHONE = "358415778406";
const PRICE = 2;                 /* € per keychain, light birch */
const WOOD_EXTRA = {walnut:4};   /* walnut veneer: always +4 € on top of the base price */
const unitPrice = () => PRICE + (WOOD_EXTRA[S.wood] || 0);
const MAX_CHARS = 14;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- texts ---------- */
const T = {
en:{sh_star:"Star",sh_bone:"Bone",sh_bear:"Teddy bear",sh_ginger:"Gingerbread",sh_tree:"Christmas tree",kick:"Karlo Production · Keychain builder",h1:"Create your own <em>keychain</em>",
 lead:"Choose a shape, write your text and pick a font. We engrave it with a laser on real wood in Tampere and send it to you.",
 n_build:"Builder",n_order:"Order",b_go:"Start designing",
 b_shape:"Shape",sh_circle:"Circle",sh_rect:"Rectangle",sh_heart:"Heart",sh_shield:"Shield",sh_house:"House",
 b_text:"Text",line1:"Line 1",line2:"Line 2 (optional)",b_hint:"Up to 14 characters per line. The text shrinks automatically to fit.",
 b_font:"Font",f_hand:"Handwritten",f_bold:"Bold sans",f_serif:"Classic serif",f_round:"Rounded",
 b_wood:"Wood",w_birch:"Light birch",w_walnut:"Dark walnut",
 size:"Size",loading:"Loading fonts…",stage_alt:"Live preview of your keychain",
 o_k:"Order",o_t:"Order your <em>keychain</em>",o_d:"Leave your contacts and delivery address, then pay via MobilePay. As soon as the payment arrives, the order goes into production.",
 s_sum:"Your design",o_name:"Name",o_phone:"Phone",o_email:"E-mail",o_street:"Street and house number",o_zip:"Postal code",o_city:"City",o_country:"Country",o_qty:"Quantity",o_msg:"Comment",
 country_def:"Finland",o_privacy:"Your data is used only to fulfil and deliver the order.",o_consent:"I agree to the processing of my data for this order.",
 o_pay:"Light birch 2 €, dark walnut 6 € (+4 €) per keychain. Payment via MobilePay right after you place the order.",o_send:"Continue to payment",o_sending:"Sending…",
 o_thanks:"The order is created — one step left: payment.",o_num:"Order number",o_again:"Design another one",
 o_price:"Price",o_each:"/ pc",o_total:"Total",p_amt:"Amount",p_to:"MobilePay to",p_msg:"Message with the payment",p_s1:"Open MobilePay on your phone.",p_s2:"Send the amount to the number below.",p_s3:"Write the order number in the message — that is how we find your payment.",p_after:"As soon as the payment arrives, we mark the order as paid and send you an e-mail. Then we start making it.",p_copy:"Copy",p_copied:"Copied",
 e_text:"Please write the text for the keychain.",e_req:"Please fill in this field.",e_email:"Please check your e-mail address.",
 e_consent:"Please confirm consent to data processing.",e_net:"Could not send the order. Please try again or write to us on WhatsApp: +358 41 577 8406.",
 e_off:"Online ordering is being set up. Please send us your design on WhatsApp: +358 41 577 8406.",wa_send:"Send via WhatsApp",
 wa_msg:"Hello! I would like to order a keychain."},
fi:{sh_star:"Tähti",sh_bone:"Luu",sh_bear:"Nalle",sh_ginger:"Piparkakku",sh_tree:"Kuusi",kick:"Karlo Production · Avaimenperän suunnittelu",h1:"Suunnittele oma <em>avaimenperä</em>",
 lead:"Valitse muoto, kirjoita teksti ja valitse fontti. Kaiverramme sen laserilla aitoon puuhun Tampereella ja lähetämme sen sinulle.",
 n_build:"Suunnittelu",n_order:"Tilaus",b_go:"Aloita suunnittelu",
 b_shape:"Muoto",sh_circle:"Ympyrä",sh_rect:"Suorakulmio",sh_heart:"Sydän",sh_shield:"Kilpi",sh_house:"Talo",
 b_text:"Teksti",line1:"Rivi 1",line2:"Rivi 2 (valinnainen)",b_hint:"Enintään 14 merkkiä riville. Teksti pienenee automaattisesti mahtuakseen.",
 b_font:"Fontti",f_hand:"Käsinkirjoitettu",f_bold:"Lihava groteski",f_serif:"Klassinen antiikva",f_round:"Pyöristetty",
 b_wood:"Puu",w_birch:"Vaalea koivu",w_walnut:"Tumma pähkinä",
 size:"Koko",loading:"Ladataan fontteja…",stage_alt:"Avaimenperäsi esikatselu",
 o_k:"Tilaus",o_t:"Tilaa oma <em>avaimenperä</em>",o_d:"Jätä yhteystietosi ja toimitusosoitteesi ja maksa MobilePaylla. Kun maksu on saapunut, tilaus menee valmistukseen.",
 s_sum:"Mallisi",o_name:"Nimi",o_phone:"Puhelin",o_email:"Sähköposti",o_street:"Katuosoite",o_zip:"Postinumero",o_city:"Kaupunki",o_country:"Maa",o_qty:"Määrä",o_msg:"Kommentti",
 country_def:"Suomi",o_privacy:"Tietoja käytetään vain tilauksen toteuttamiseen ja toimitukseen.",o_consent:"Hyväksyn tietojeni käsittelyn tätä tilausta varten.",
 o_pay:"Vaalea koivu 2 €, tumma pähkinä 6 € (+4 €) / avaimenperä. Maksu MobilePaylla heti tilauksen jälkeen.",o_send:"Siirry maksamaan",o_sending:"Lähetetään…",
 o_thanks:"Tilaus on luotu — enää maksu puuttuu.",o_num:"Tilausnumero",o_again:"Suunnittele toinen",
 o_price:"Hinta",o_each:"/ kpl",o_total:"Yhteensä",p_amt:"Summa",p_to:"MobilePay numeroon",p_msg:"Viesti maksuun",p_s1:"Avaa MobilePay puhelimessasi.",p_s2:"Lähetä summa alla olevaan numeroon.",p_s3:"Kirjoita tilausnumero viestiin — niin tunnistamme maksusi.",p_after:"Kun maksu on saapunut, merkitsemme tilauksen maksetuksi ja lähetämme sinulle sähköpostin. Sitten aloitamme valmistuksen.",p_copy:"Kopioi",p_copied:"Kopioitu",
 e_text:"Kirjoita avaimenperän teksti.",e_req:"Täytä tämä kenttä.",e_email:"Tarkista sähköpostiosoite.",
 e_consent:"Vahvista suostumus tietojen käsittelyyn.",e_net:"Tilauksen lähetys epäonnistui. Yritä uudelleen tai kirjoita meille WhatsAppissa: +358 41 577 8406.",
 e_off:"Verkkotilaus otetaan pian käyttöön. Lähetä mallisi meille WhatsAppissa: +358 41 577 8406.",wa_send:"Lähetä WhatsAppissa",
 wa_msg:"Hei! Haluaisin tilata avaimenperän."},
ru:{sh_star:"Звезда",sh_bone:"Косточка",sh_bear:"Мишка",sh_ginger:"Человечек",sh_tree:"Ёлочка",kick:"Karlo Production · Конструктор брелков",h1:"Создай свой <em>брелок</em>",
 lead:"Выберите форму, напишите надпись и подберите шрифт. Мы выжжем её лазером на настоящем дереве в Тампере и отправим вам.",
 n_build:"Конструктор",n_order:"Заказ",b_go:"Начать",
 b_shape:"Форма",sh_circle:"Круг",sh_rect:"Прямоугольник",sh_heart:"Сердце",sh_shield:"Щит",sh_house:"Домик",
 b_text:"Надпись",line1:"Строка 1",line2:"Строка 2 (необязательно)",b_hint:"До 14 символов в строке. Текст сам уменьшается, чтобы поместиться.",
 b_font:"Шрифт",f_hand:"Рукописный",f_bold:"Жирный гротеск",f_serif:"Классический с засечками",f_round:"Округлый",
 b_wood:"Дерево",w_birch:"Светлая берёза",w_walnut:"Тёмный орех",
 size:"Размер",loading:"Загружаем шрифты…",stage_alt:"Живое превью вашего брелка",
 o_k:"Заказ",o_t:"Заказать <em>брелок</em>",o_d:"Оставьте контакты и адрес доставки, затем оплатите через MobilePay. Как только оплата поступит, заказ уходит в работу.",
 s_sum:"Ваш дизайн",o_name:"Имя",o_phone:"Телефон",o_email:"E-mail",o_street:"Улица и дом",o_zip:"Индекс",o_city:"Город",o_country:"Страна",o_qty:"Количество",o_msg:"Комментарий",
 country_def:"Финляндия",o_privacy:"Данные используются только для выполнения заказа и доставки.",o_consent:"Я согласен(на) на обработку моих данных для выполнения заказа.",
 o_pay:"Светлая берёза — 2 €, тёмный орех — 6 € (+4 €) за брелок. Оплата через MobilePay сразу после оформления заказа.",o_send:"Перейти к оплате",o_sending:"Отправляем…",
 o_thanks:"Заказ создан — остался один шаг: оплата.",o_num:"Номер заказа",o_again:"Создать ещё один",
 o_price:"Цена",o_each:"/ шт.",o_total:"Итого",p_amt:"Сумма",p_to:"MobilePay на номер",p_msg:"Сообщение к переводу",p_s1:"Откройте MobilePay в телефоне.",p_s2:"Переведите сумму на номер ниже.",p_s3:"В сообщении к переводу укажите номер заказа — по нему мы найдём вашу оплату.",p_after:"Как только оплата поступит, мы отметим заказ как оплаченный и пришлём вам письмо. После этого начинаем изготовление.",p_copy:"Копировать",p_copied:"Скопировано",
 e_text:"Напишите надпись для брелка.",e_req:"Заполните это поле.",e_email:"Проверьте адрес e-mail.",
 e_consent:"Подтвердите согласие на обработку данных.",e_net:"Не удалось отправить заказ. Попробуйте ещё раз или напишите нам в WhatsApp: +358 41 577 8406.",
 e_off:"Онлайн-заказ скоро заработает. Пока пришлите ваш дизайн нам в WhatsApp: +358 41 577 8406.",wa_send:"Отправить в WhatsApp",
 wa_msg:"Здравствуйте! Хочу заказать брелок."},
uk:{sh_star:"Зірка",sh_bone:"Кісточка",sh_bear:"Ведмедик",sh_ginger:"Чоловічок",sh_tree:"Ялинка",kick:"Karlo Production · Конструктор брелоків",h1:"Створи свій <em>брелок</em>",
 lead:"Оберіть форму, напишіть напис і доберіть шрифт. Ми випалимо його лазером на справжньому дереві в Тампере й надішлемо вам.",
 n_build:"Конструктор",n_order:"Замовлення",b_go:"Почати",
 b_shape:"Форма",sh_circle:"Коло",sh_rect:"Прямокутник",sh_heart:"Серце",sh_shield:"Щит",sh_house:"Будиночок",
 b_text:"Напис",line1:"Рядок 1",line2:"Рядок 2 (необов’язково)",b_hint:"До 14 символів у рядку. Текст сам зменшується, щоб поміститися.",
 b_font:"Шрифт",f_hand:"Рукописний",f_bold:"Жирний гротеск",f_serif:"Класичний із засічками",f_round:"Заокруглений",
 b_wood:"Дерево",w_birch:"Світла береза",w_walnut:"Темний горіх",
 size:"Розмір",loading:"Завантажуємо шрифти…",stage_alt:"Живий перегляд вашого брелока",
 o_k:"Замовлення",o_t:"Замовити <em>брелок</em>",o_d:"Залиште контакти й адресу доставки, потім оплатіть через MobilePay. Щойно оплата надійде, замовлення йде в роботу.",
 s_sum:"Ваш дизайн",o_name:"Ім’я",o_phone:"Телефон",o_email:"E-mail",o_street:"Вулиця і будинок",o_zip:"Індекс",o_city:"Місто",o_country:"Країна",o_qty:"Кількість",o_msg:"Коментар",
 country_def:"Фінляндія",o_privacy:"Дані використовуються лише для виконання замовлення та доставки.",o_consent:"Я погоджуюсь на обробку моїх даних для виконання замовлення.",
 o_pay:"Світла береза — 2 €, темний горіх — 6 € (+4 €) за брелок. Оплата через MobilePay одразу після оформлення замовлення.",o_send:"Перейти до оплати",o_sending:"Надсилаємо…",
 o_thanks:"Замовлення створено — залишився один крок: оплата.",o_num:"Номер замовлення",o_again:"Створити ще один",
 o_price:"Ціна",o_each:"/ шт.",o_total:"Разом",p_amt:"Сума",p_to:"MobilePay на номер",p_msg:"Повідомлення до переказу",p_s1:"Відкрийте MobilePay у телефоні.",p_s2:"Перекажіть суму на номер нижче.",p_s3:"У повідомленні до переказу вкажіть номер замовлення — за ним ми знайдемо вашу оплату.",p_after:"Щойно оплата надійде, ми позначимо замовлення як оплачене й надішлемо вам лист. Після цього починаємо виготовлення.",p_copy:"Копіювати",p_copied:"Скопійовано",
 e_text:"Напишіть напис для брелока.",e_req:"Заповніть це поле.",e_email:"Перевірте адресу e-mail.",
 e_consent:"Підтвердьте згоду на обробку даних.",e_net:"Не вдалося надіслати замовлення. Спробуйте ще раз або напишіть нам у WhatsApp: +358 41 577 8406.",
 e_off:"Онлайн-замовлення незабаром запрацює. Поки що надішліть ваш дизайн нам у WhatsApp: +358 41 577 8406.",wa_send:"Надіслати у WhatsApp",
 wa_msg:"Вітаю! Хочу замовити брелок."}
};

/* ---------- geometry (all in millimetres) ---------- */
const f2 = n => +n.toFixed(3);
const circlePath = (cx, cy, r) => `M${f2(cx - r)} ${f2(cy)}A${r} ${r} 0 1 0 ${f2(cx + r)} ${f2(cy)}A${r} ${r} 0 1 0 ${f2(cx - r)} ${f2(cy)}Z`;
const rrect = (w, h, r) => `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
function roundPoly(pts, r){
  pts = pts.filter((p, i, a) => { const q = a[(i + a.length - 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .05; });
  const n = pts.length, P = [];
  for(let i = 0; i < n; i++){
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const u = (a, b) => { const dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
    const a = u(p0, p1), b = u(p2, p1);
    const rr = Math.min(r, .45 * Math.hypot(p0[0] - p1[0], p0[1] - p1[1]), .45 * Math.hypot(p2[0] - p1[0], p2[1] - p1[1]));
    P.push({a:[p1[0] + a[0] * rr, p1[1] + a[1] * rr], c:p1, b:[p1[0] + b[0] * rr, p1[1] + b[1] * rr]});
  }
  let d = `M${f2(P[0].a[0])} ${f2(P[0].a[1])}`;
  P.forEach((q, i) => { if(i) d += `L${f2(q.a[0])} ${f2(q.a[1])}`; d += `Q${f2(q.c[0])} ${f2(q.c[1])} ${f2(q.b[0])} ${f2(q.b[1])}`; });
  return d + "Z";
}
/* points along a circle, clockwise on screen (angles in degrees, 0 = right, 90 = down) */
function arcPts(cx, cy, r, a0, a1, step = 12){
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)), out = [];
  for(let i = 0; i <= n; i++){ const t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return out;
}
/* clockwise SVG arc from the current point `from` to `to` on circle c,r */
function arcCW(c, r, from, to){
  let d = Math.atan2(to[1] - c[1], to[0] - c[0]) - Math.atan2(from[1] - c[1], from[0] - c[0]);
  while(d <= 0) d += 2 * Math.PI;
  return `A${r} ${r} 0 ${d > Math.PI ? 1 : 0} 1 ${f2(to[0])} ${f2(to[1])}`;
}
function circleX(c1, r1, c2, r2){            /* the two intersection points of two circles */
  const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r1 * r1 - a * a);
  const mx = c1[0] + a * dx / d, my = c1[1] + a * dy / d;
  return [[mx + h * dy / d, my - h * dx / d], [mx - h * dy / d, my + h * dx / d]];
}
function starPath(){
  const cx = 23.8, cy = 25, R = 26, r = 13.5, pts = [];
  for(let i = 0; i < 10; i++){ const t = (-90 + i * 36) * Math.PI / 180, q = i % 2 ? r : R; pts.push([cx + q * Math.cos(t), cy + q * Math.sin(t)]); }
  return roundPoly(pts, 2.2);
}
function bonePath(){
  const r = 6.5, L1 = [6.5, 6.5], L2 = [6.5, 17.5], R1 = [43.5, 6.5], R2 = [43.5, 17.5], top = 5.5, bot = 18.5;
  const dx = Math.sqrt(r * r - (top - L1[1]) ** 2);
  const a = [L1[0] + dx, top], b = [R1[0] - dx, top], c = [R2[0] - dx, bot], d = [L2[0] + dx, bot];
  const rx = [R1[0] + Math.sqrt(r * r - 5.5 * 5.5), 12], lx = [L1[0] - Math.sqrt(r * r - 5.5 * 5.5), 12];
  return `M${f2(a[0])} ${f2(a[1])}L${f2(b[0])} ${f2(b[1])}${arcCW(R1, r, b, rx)}${arcCW(R2, r, rx, c)}L${f2(d[0])} ${f2(d[1])}${arcCW(L2, r, d, lx)}${arcCW(L1, r, lx, a)}Z`;
}
function bearPath(){
  const F = [23, 25], rf = 19.5, E1 = [7.5, 7.5], E2 = [38.5, 7.5], re = 7.5;
  const [p, q] = circleX(F, rf, E1, re), i1 = p[0] > q[0] ? p : q, o1 = p[0] > q[0] ? q : p;
  const [s1, s2] = circleX(F, rf, E2, re), i2 = s1[0] < s2[0] ? s1 : s2, o2 = s1[0] < s2[0] ? s2 : s1;
  return `M${f2(i1[0])} ${f2(i1[1])}${arcCW(F, rf, i1, i2)}${arcCW(E2, re, i2, o2)}${arcCW(F, rf, o2, o1)}${arcCW(E1, re, o1, i1)}Z`;
}
function gingerPath(){
  const pts = [].concat(
    arcPts(25, 9.5, 8.5, 122, 418),
    [[30.5, 19.5], [42, 19.5]], arcPts(42, 24.5, 5, -90, 90),
    [[35.5, 29.5], [35.5, 34]], arcPts(38.7, 44.6, 3.9, -50, 130),
    [[29, 40.2], [25, 37.2], [21, 40.2]], arcPts(11.3, 44.6, 3.9, 50, 230), [[14.5, 34]], [[14.5, 29.5], [8, 29.5]],
    arcPts(8, 24.5, 5, 90, 270), [[19.5, 19.5]]).map(p => [p[0] - 3, p[1] - 1]);
  return roundPoly(pts, 1.2);
}
function treePath(){
  return roundPoly([[25, 0], [36.5, 14], [31.5, 14], [42, 27.5], [36, 27.5], [47, 41.5], [29.5, 41.5], [29.5, 48.5], [20.5, 48.5],
                    [20.5, 41.5], [3, 41.5], [14, 27.5], [8, 27.5], [18.5, 14], [13.5, 14]].map(p => [p[0] - 3, p[1]]), 1.6);
}
function heartPath(){
  const r = 13.5, c1 = [13.5, 13.5], c2 = [36.5, 13.5], tip = [25, 47];
  const tangent = (c, pickLeft) => {
    const dx = tip[0] - c[0], dy = tip[1] - c[1], d = Math.hypot(dx, dy);
    const phi = Math.atan2(dy, dx), a = Math.acos(r / d);
    const pts = [phi + a, phi - a].map(t => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]);
    return pts.sort((p, q) => pickLeft ? p[0] - q[0] : q[0] - p[0])[0];
  };
  const p1 = tangent(c1, true), p2 = tangent(c2, false);
  const notch = [25, 13.5 - Math.sqrt(r * r - 11.5 * 11.5)];
  const large = (c, from, to) => {      // clockwise on screen (y down)
    let d = Math.atan2(to[1] - c[1], to[0] - c[0]) - Math.atan2(from[1] - c[1], from[0] - c[0]);
    while(d < 0) d += 2 * Math.PI;
    return d > Math.PI ? 1 : 0;
  };
  return `M${tip[0]} ${tip[1]}L${f2(p1[0])} ${f2(p1[1])}A${r} ${r} 0 ${large(c1, p1, notch)} 1 ${f2(notch[0])} ${f2(notch[1])}` +
         `A${r} ${r} 0 ${large(c2, notch, p2)} 1 ${f2(p2[0])} ${f2(p2[1])}Z`;
}
/* w,h = real size; hole = [cx, cy, r]; box = text area [cx, cy, width, height]; max = max font size */
const SHAPES = {
  circle:{w:50, h:50, d:circlePath(25, 25, 25), hole:[25, 7, 2.5], box:[25, 27.5, 36, 20], max:12},
  rect:  {w:50, h:34, d:rrect(50, 34, 7), hole:[25, 6.5, 2.5], box:[25, 21, 42, 15], max:11},
  heart: {w:50, h:47, d:heartPath(), hole:[25, 11.5, 2.5], box:[25, 24.5, 27, 10.5], max:9},
  shield:{w:44, h:50, d:"M4 0H40Q44 0 44 4V22C44 36 34 44 22 50C10 44 0 36 0 22V4Q0 0 4 0Z", hole:[22, 7, 2.5], box:[22, 24.5, 33, 17], max:10},
  house: {w:44, h:50, d:roundPoly([[22, 0], [44, 16], [44, 50], [0, 50], [0, 16]], 3), hole:[22, 9, 2.5], box:[22, 33, 36, 20], max:11},
  star:  {w:47.7, h:45.4, d:starPath(), hole:[23.8, 11.5, 2.5], box:[23.8, 24.5, 23, 11], max:9},
  bone:  {w:50, h:24, d:bonePath(), hole:[6.5, 6.5, 2.5], box:[26, 12, 27, 9], max:8},
  bear:  {w:46, h:45, d:bearPath(), hole:[23, 9.5, 2.5], box:[23, 28, 28, 14], max:10},
  ginger:{w:44, h:47.5, d:gingerPath(), hole:[22, 8.5, 2.5], box:[22, 25.5, 19, 10], max:7},
  tree:  {w:44, h:48.5, d:treePath(), hole:[22, 8.5, 2.5], box:[22, 35, 22, 8.5], max:7}
};
const SHAPE_KEYS = Object.keys(SHAPES);
const FONTS = {
  hand: {file:"caveat.ttf", css:"KC Caveat", name:"Caveat Bold"},
  bold: {file:"geologica.ttf", css:"KC Geologica", name:"Geologica ExtraBold"},
  serif:{file:"lora.ttf", css:"KC Lora", name:"Lora Bold"},
  round:{file:"comfortaa.ttf", css:"KC Comfortaa", name:"Comfortaa Bold"}
};
const WOODS = {birch:{img:"assets/img/birch.webp"}, walnut:{img:"assets/img/oak.webp"}};

/* ---------- state ---------- */
const S = {shape:"circle", font:"bold", wood:"birch", l1:"Karlo", l2:""};
const fontCache = {}, imgCache = {};

function loadFont(key){
  if(!fontCache[key]) fontCache[key] = fetch("assets/fonts/" + FONTS[key].file)
    .then(r => { if(!r.ok) throw new Error("font " + r.status); return r.arrayBuffer(); })
    .then(b => opentype.parse(b));
  return fontCache[key];
}
function loadImg(src){
  if(!imgCache[src]) imgCache[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  return imgCache[src];
}

/* ---------- text → curves, fitted into the shape's text box ---------- */
const clean = (font, s) => Array.from(s || "").filter(c => c === " " || font.charToGlyphIndex(c) > 0).join("").trim().slice(0, MAX_CHARS);
function pathBox(cmds){
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  const add = (x, y) => { if(x < x1) x1 = x; if(x > x2) x2 = x; if(y < y1) y1 = y; if(y > y2) y2 = y; };
  cmds.forEach(c => { if(c.x !== undefined) add(c.x, c.y); if(c.x1 !== undefined) add(c.x1, c.y1); if(c.x2 !== undefined) add(c.x2, c.y2); });
  return {x1, y1, x2, y2, w:x2 - x1, h:y2 - y1};
}
function layoutText(font, shape){
  const lines = [clean(font, S.l1), clean(font, S.l2)].filter(Boolean);
  if(!lines.length) return {d:"", size:0, lines};
  const [cx, cy, bw, bh] = shape.box;
  const build = (size) => {
    const lh = size * 1.12, cmds = [];
    lines.forEach((ln, i) => {
      const p = font.getPath(ln, 0, i * lh, size), b = pathBox(p.commands);
      const dx = -(b.x1 + b.w / 2);                       // centre every line horizontally
      p.commands.forEach(c => { const o = Object.assign({}, c);
        ["x", "x1", "x2"].forEach(k => { if(o[k] !== undefined) o[k] += dx; }); cmds.push(o); });
    });
    return cmds;
  };
  const probe = pathBox(build(10));
  const size = Math.min(10 * bw / probe.w, 10 * bh / probe.h, shape.max);
  const cmds = build(size), b = pathBox(cmds);
  const dx = cx - (b.x1 + b.w / 2), dy = cy - (b.y1 + b.h / 2);
  const p = new opentype.Path();
  cmds.forEach(c => { ["x", "x1", "x2"].forEach(k => { if(c[k] !== undefined) c[k] += dx; });
                      ["y", "y1", "y2"].forEach(k => { if(c[k] !== undefined) c[k] += dy; }); p.commands.push(c); });
  return {d:p.toPathData(3), size, lines};
}

/* ---------- laser SVG (mm, real size): red 0.1 mm = cut, blue fill = engrave ---------- */
function laserSVG(shape, text){
  const [hx, hy, hr] = shape.hole;
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
`<svg xmlns="http://www.w3.org/2000/svg" width="${shape.w}mm" height="${shape.h}mm" viewBox="0 0 ${shape.w} ${shape.h}">\n` +
`<!-- Karlo_design keychain · ${S.shape} · ${shape.w}x${shape.h} mm · font ${FONTS[S.font].name} · wood ${S.wood}. Blue fill = engrave, red 0.1 mm = cut. -->\n` +
(text.d ? `<g id="engrave" fill="#0000FF" stroke="none"><path d="${text.d}"/></g>\n` : "") +
`<g id="cut" fill="none" stroke="#FF0000" stroke-width="0.1">\n<path d="${shape.d}"/>\n<path d="${circlePath(hx, hy, hr)}"/>\n</g>\n</svg>\n`;
}

/* ---------- canvas rendering (live preview and PNG) ---------- */
const SCENE = {w:64, h:84, ring:20};
function render(cv, shape, text, img){
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  const s = Math.min(W / SCENE.w, H / SCENE.h);
  const ox = (W - shape.w * s) / 2, oy = (H - (shape.h + SCENE.ring) * s) / 2 + SCENE.ring * s;
  ctx.setTransform(s, 0, 0, s, ox, oy);
  const outline = new Path2D(shape.d), [hx, hy, hr] = shape.hole, hole = new Path2D(circlePath(hx, hy, hr));
  const walnut = S.wood === "walnut";

  /* soft shadow under the piece */
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 5 * s; ctx.shadowOffsetY = 2.2 * s;
  ctx.fillStyle = walnut ? "#4a2e1c" : "#d9bd92"; ctx.fill(outline); ctx.restore();

  /* wood */
  ctx.save(); ctx.clip(outline);
  if(img){ const ww = 150, wh = ww * img.naturalHeight / img.naturalWidth; ctx.drawImage(img, -48, -12, ww, wh); }
  if(walnut){
    ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#7a5a46"; ctx.fillRect(-5, -5, 70, 70);
    ctx.globalCompositeOperation = "source-over";
  }
  const g = ctx.createRadialGradient(shape.w * .3, shape.h * .2, 2, shape.w * .5, shape.h * .5, shape.w * .9);
  g.addColorStop(0, "rgba(255,240,215,.18)"); g.addColorStop(.6, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(20,8,0,.28)");
  ctx.fillStyle = g; ctx.fillRect(-5, -5, 70, 70);
  /* laser-cut edge: slightly charred */
  ctx.strokeStyle = walnut ? "rgba(15,6,2,.55)" : "rgba(85,45,15,.45)"; ctx.lineWidth = 1.4; ctx.stroke(outline);
  ctx.strokeStyle = walnut ? "rgba(10,4,1,.7)" : "rgba(70,35,10,.6)"; ctx.lineWidth = .5; ctx.stroke(outline);
  ctx.strokeStyle = walnut ? "rgba(15,6,2,.6)" : "rgba(80,40,12,.55)"; ctx.lineWidth = 1.2; ctx.stroke(hole);

  /* burnt engraving */
  if(text.d){
    const tp = new Path2D(text.d);
    ctx.save();
    ctx.shadowColor = walnut ? "rgba(0,0,0,.6)" : "rgba(110,55,15,.55)"; ctx.shadowBlur = .9 * s;
    ctx.fillStyle = walnut ? "rgba(18,8,3,.92)" : "rgba(52,26,8,.9)"; ctx.fill(tp);
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = walnut ? "rgba(40,20,10,.5)" : "rgba(90,50,20,.35)"; ctx.fill(tp); ctx.restore();
    ctx.save(); ctx.translate(0, .12); ctx.globalCompositeOperation = "source-atop";
    ctx.strokeStyle = "rgba(255,230,190,.12)"; ctx.lineWidth = .12; ctx.stroke(tp); ctx.restore();
  }
  ctx.restore();

  /* ring hole */
  ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fill(hole); ctx.restore();

  /* split ring behind the piece, visible above it and through the hole */
  ctx.save(); ctx.globalCompositeOperation = "destination-over";
  const rr = 9.5, rc = [hx, hy - rr + .6];
  const mg = ctx.createLinearGradient(rc[0] - rr, 0, rc[0] + rr, 0);
  mg.addColorStop(0, "#80878e"); mg.addColorStop(.35, "#f2f4f6"); mg.addColorStop(.6, "#9aa2a9"); mg.addColorStop(1, "#5d646b");
  ctx.beginPath(); ctx.arc(rc[0], rc[1], rr, 0, Math.PI * 2);
  ctx.strokeStyle = mg; ctx.lineWidth = 1.15; ctx.stroke();
  ctx.strokeStyle = "rgba(20,20,22,.9)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
}

/* ---------- UI ---------- */
const stage = $("#kcStage"), cv = $("#kcCanvas"), sizeEl = $("#kcSize"), loadEl = $("#kcLoad");
let current = null, raf = 0;

function buildOptions(){
  $("#kcShapes").innerHTML = SHAPE_KEYS.map(k => {
    const sh = SHAPES[k], [hx, hy, hr] = sh.hole;
    return `<label class="kc-opt"><input type="radio" name="shape" value="${k}"${k === S.shape ? " checked" : ""}>` +
      `<span class="box"><svg viewBox="-2 -2 ${sh.w + 4} ${sh.h + 4}" aria-hidden="true"><path d="${sh.d}"/><circle cx="${hx}" cy="${hy}" r="${hr}"/></svg>` +
      `<span data-i18n="sh_${k}"></span></span></label>`;
  }).join("");
  $("#kcFonts").innerHTML = Object.keys(FONTS).map(k =>
    `<label class="kc-opt kc-font"><input type="radio" name="font" value="${k}"${k === S.font ? " checked" : ""}>` +
    `<span class="box"><b style="font-family:'${FONTS[k].css}'">Karlo Абв</b><span data-i18n="f_${k}"></span></span></label>`).join("");
  $("#kcWoods").innerHTML = Object.keys(WOODS).map(k =>
    `<label class="kc-opt kc-wood"><input type="radio" name="wood" value="${k}"${k === S.wood ? " checked" : ""}>` +
    `<span class="box"><i class="sw sw-${k}"></i><span data-i18n="w_${k}"></span><em class="kc-wprice">${PRICE + (WOOD_EXTRA[k] || 0)} €</em></span></label>`).join("");
}

function fitCanvas(){
  const r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if(w && h && (cv.width !== w || cv.height !== h)){ cv.width = w; cv.height = h; }
}

async function update(){
  const shape = SHAPES[S.shape];
  let font;
  try{ font = await loadFont(S.font); }catch(e){ loadEl.hidden = false; return; }
  const img = await loadImg(WOODS[S.wood].img);
  loadEl.hidden = true;
  const text = layoutText(font, shape);
  current = {shape, text, img};
  fitCanvas(); render(cv, shape, text, img);
  sizeEl.textContent = `${shape.w} × ${shape.h} mm`;
  summary();
}
const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };

function summary(){
  const el = $("#kcSum"); if(!el) return;
  const lines = [S.l1.trim(), S.l2.trim()].filter(Boolean).map(KD.esc).join(" / ") || "—";
  el.innerHTML = `<b>«${lines}»</b><span>${KD.t("sh_" + S.shape)} · ${KD.t("f_" + S.font)} · ${KD.t("w_" + S.wood)} · ${SHAPES[S.shape].w} × ${SHAPES[S.shape].h} mm</span>`;
}

function counters(){
  [["kcL1", "kcC1"], ["kcL2", "kcC2"]].forEach(([i, c]) => { $("#" + c).textContent = $("#" + i).value.length + "/" + MAX_CHARS; });
}

function pngData(){
  const c = document.createElement("canvas"); c.width = 768; c.height = 1008;
  render(c, current.shape, current.text, current.img);
  return c.toDataURL("image/png");
}

/* ---------- order form ---------- */
const form = $("#kcForm"), err = $("#kcErr");
const val = n => (form.elements[n].value || "").trim();
let countryTouched = false;

function waLink(){
  const lines = [S.l1.trim(), S.l2.trim()].filter(Boolean).join(" / ");
  const t = KD.t("wa_msg") + "\n" + KD.t("sh_" + S.shape) + " · " + KD.t("f_" + S.font) + " · " + KD.t("w_" + S.wood) + "\n«" + lines + "»";
  return "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(t);
}
function fail(msg, field){ KD.fieldError(form, err, msg, field); }

form.addEventListener("submit", async e => {
  e.preventDefault();
  err.textContent = "";
  if(!S.l1.trim() && !S.l2.trim()){ fail(KD.t("e_text"), $("#kcL1")); return; }
  for(const n of ["name", "phone", "email", "street", "zip", "city", "country"]){
    if(!val(n)){ fail(KD.t("e_req"), form.elements[n]); return; }
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email"))){ fail(KD.t("e_email"), form.elements.email); return; }
  if(!form.elements.consent.checked){ fail(KD.t("e_consent"), form.elements.consent); return; }
  if(!current || !current.text.d){ fail(KD.t("e_text"), $("#kcL1")); return; }

  /* spam trap: bots fill every field; people never see this one */
  if(val("website")){ done(""); return; }

  if(!ORDER_ENDPOINT){
    fail(KD.esc(KD.t("e_off")) + ` <a class="lnk" href="${waLink()}" target="_blank" rel="noopener">${KD.esc(KD.t("wa_send"))} →</a>`);
    return;
  }
  const btn = $("#kcSend"), label = $("span", btn);
  btn.disabled = true; label.textContent = KD.t("o_sending");
  const payload = {
    name:val("name"), phone:val("phone"), email:val("email"),
    street:val("street"), zip:val("zip"), city:val("city"), country:val("country"),
    qty:Math.max(1, Math.min(500, parseInt(val("qty"), 10) || 1)), comment:val("comment"), promo:KD.promo() ? KD.promo().code : "",
    shape:S.shape, shape_name:KD.t("sh_" + S.shape), font:S.font, font_name:FONTS[S.font].name, wood:S.wood, wood_name:KD.t("w_" + S.wood), unit_price:unitPrice(),
    line1:S.l1.trim(), line2:S.l2.trim(), size_mm:current.shape.w + "x" + current.shape.h,
    svg:laserSVG(current.shape, current.text), png:pngData(), lang:KD.lang, page:location.href, website:""
  };
  try{
    /* signed in: the order goes through the account (the certificate is checked on the server) */
    const j = window.KDShop && KDShop.on() ? await KDShop.order(payload)
      : await (await fetch(ORDER_ENDPOINT, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(payload)})).json();
    if(!j.ok) throw new Error(j.error || "error");
    done(j.order || "", j.amount);
  }catch(ex){
    fail(KD.esc(KD.t("e_net")) + ` <a class="lnk" href="${waLink()}" target="_blank" rel="noopener">${KD.esc(KD.t("wa_send"))} →</a>`);
  }finally{
    btn.disabled = false; label.textContent = KD.t("o_send");
  }
});

/* for the cart (assets/js/kd-shop.js): this design, ready to be ordered later */
/* «try it on» (kd-tryon.js): the keychain picture is drawn at 12 px per mm (pngData: 768 px for the 64 mm scene) */
window.KDTryInfo = {angles:false, name:"keychain"};
window.KDAr = {place:"wall", name:"Karlo keychain", get:() => window.KDTrySrc && KDTrySrc()};
window.KDTrySrc = () => current ? {url:pngData(), px:1 / Math.min(768 / SCENE.w, 1008 / SCENE.h)} : null;
window.KDBuild = {kind:"keychain", ready:() => !!(current && current.text.d), item:() => ({
  kind:"keychain", wood:S.wood, title:`${KD.t("sh_" + S.shape)} · ${[S.l1.trim(), S.l2.trim()].filter(Boolean).join(" / ")}`,
  desc:`${KD.t("w_" + S.wood)} · ${FONTS[S.font].name} · ${current.shape.w}×${current.shape.h} mm`,
  note:`Брелок: ${[S.l1.trim(), S.l2.trim()].filter(Boolean).join(" / ")} · ${S.shape} · ${FONTS[S.font].name} · ${S.wood} · ${current.shape.w}×${current.shape.h} мм`,
  png:pngData(), payload:{svg:laserSVG(current.shape, current.text), png:pngData(), size_mm:current.shape.w + "x" + current.shape.h, font:FONTS[S.font].name,
    line1:S.l1.trim(), line2:S.l2.trim(), shape:KD.t("sh_" + S.shape)}})};

const qtyOf = () => Math.max(1, Math.min(500, parseInt(form.elements.qty.value, 10) || 1));
const eur = n => (Number.isInteger(n) ? n : n.toFixed(2)) + " €";
function total(){ $("#kcUnit").textContent = eur(unitPrice()); $("#kcTotal").textContent = eur(unitPrice() * qtyOf()); }
form.elements.qty.addEventListener("input", total);

function done(num, amount){
  $("#kcNum").textContent = num;
  $("#kcNumRow").hidden = !num;
  $("#kcPayBox").hidden = !num;
  $("#kcRef").textContent = num;
  $("#kcAmt").textContent = eur(amount || unitPrice() * qtyOf());
  form.hidden = true; $("#kcDone").hidden = false;
  $("#kcDone").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth", block:"center"});
}
$("#kcAgain").addEventListener("click", () => {
  form.reset(); countryTouched = false; form.elements.country.value = KD.t("country_def"); total();
  form.hidden = false; $("#kcDone").hidden = true;
  $("#build").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth"});
});
form.elements.country.addEventListener("input", () => { countryTouched = true; });
$$(".kc-copy").forEach(b => b.addEventListener("click", async () => {
  const txt = $("#" + b.dataset.copy).textContent.trim();
  try{ await navigator.clipboard.writeText(txt); }
  catch(_){ const r = document.createRange(); r.selectNodeContents($("#" + b.dataset.copy)); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); document.execCommand("copy"); }
  b.textContent = KD.t("p_copied"); b.classList.add("on");
  setTimeout(() => { b.textContent = KD.t("p_copy"); b.classList.remove("on"); }, 1600);
}));

/* ---------- wire up ---------- */
buildOptions();
document.addEventListener("change", e => {
  const t = e.target;
  if(t.name === "shape" || t.name === "font" || t.name === "wood"){ S[t.name] = t.value; schedule(); if(t.name === "wood") total(); }
});
[["kcL1", "l1"], ["kcL2", "l2"]].forEach(([id, k]) => {
  const el = $("#" + id); el.value = S[k];
  el.addEventListener("input", () => { S[k] = KD.engraveText(el, $("#kcTextInfo")); counters(); schedule(); });
});
counters();
if("ResizeObserver" in window) new ResizeObserver(schedule).observe(stage); else addEventListener("resize", schedule);
KD.onLang(() => {
  if(!countryTouched) form.elements.country.value = KD.t("country_def");
  summary();
});
KD.page(T);
update();
total();
/* warm up the other fonts so switching is instant */
setTimeout(() => Object.keys(FONTS).forEach(k => loadFont(k).catch(() => {})), 1200);

/* for testing from the console: KC.svg(), KC.png() */
window.KC = {svg:() => current && laserSVG(current.shape, current.text), png:() => current && pngData(), state:S, shapes:SHAPES};
})();

/* builders polish (assets/css/fx-make.css): a short pulse on the option just chosen, numbers that tick
   when they change, slider fill for the key holder ranges, an edge fade on rows that scroll sideways.
   The same block sits in constructor.js, box.js and kh-steps.js; whichever runs first does the work. */
(function(){
  "use strict";
  if(window.KDfx) return; window.KDfx = 1;
  const root = document.getElementById("build"); if(!root) return;
  const mq = matchMedia("(prefers-reduced-motion: reduce)"), still = () => (window.KD && KD.reduce || mq).matches;
  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  root.addEventListener("change", e => {
    const i = e.target; if(!i || i.type !== "radio" || !i.closest(".kc-opt") || still()) return;
    const sel = `input[name="${CSS.escape(i.name)}"][value="${CSS.escape(i.value)}"]`;
    requestAnimationFrame(() => {   /* the list may have been redrawn: find the option again */
      const o = (root.querySelector(sel) || i).closest(".kc-opt"); if(!o) return;
      replay(o, "fx-pick"); clearTimeout(o._fx); o._fx = setTimeout(() => o.classList.remove("fx-pick"), 700);
    });
  });
  /* one change: the number rolls in; many in a row (a slider): it just glows gold until it settles */
  const watch = (el, cls, live) => {
    let prev = el.textContent, last = 0, t = 0;
    new MutationObserver(() => {
      const v = el.textContent; if(v === prev) return; prev = v;
      const now = performance.now(), fast = now - last < 260; last = now;
      if(fast){ if(live) el.classList.add("fx-live"); }
      else if(!still()) replay(el, cls);
      clearTimeout(t); t = setTimeout(() => el.classList.remove("fx-live", cls), 650);
    }).observe(el, {childList:true, characterData:true, subtree:true});
  };
  root.querySelectorAll(".kc-size b, .bx-cnt output").forEach(el => watch(el, "fx-tick", true));
  document.querySelectorAll(".kc-price b").forEach(el => watch(el, "fx-tick", true));
  ["kcSum", "bxSum", "khSum"].forEach(id => { const el = document.getElementById(id); if(el) watch(el, "fx-fade", false); });
  /* key holder sliders: gold up to the thumb, like the box ones */
  const ranges = root.querySelectorAll(".kh-range input[type=range]");
  if(ranges.length){
    const fill = () => ranges.forEach(r => r.style.setProperty("--p", ((r.value - r.min) / ((r.max - r.min) || 1) * 100) + "%"));
    fill(); root.addEventListener("input", fill); root.addEventListener("click", () => requestAnimationFrame(fill));
  }
  /* rows that scroll sideways on a phone fade at the right edge until the end is reached */
  ["kcShapes", "bxPats"].forEach(id => { const sh = document.getElementById(id); if(!sh) return;
    const end = () => sh.classList.toggle("fx-end", sh.scrollLeft + sh.clientWidth >= sh.scrollWidth - 4);
    sh.addEventListener("scroll", end, {passive:true}); addEventListener("resize", end); addEventListener("load", end); end(); });
})();
