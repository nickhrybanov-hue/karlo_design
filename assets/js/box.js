/* Karlo_design — box builder (box.html).
   Parametric plywood box with finger joints and a hinged lid: the lid has two square pins that turn
   in round holes in the side walls. Live 3D preview, laser-ready SVG of all six parts (mm),
   lid patterns, engraved text (converted to curves with opentype.js) and the order form. */
(() => {
"use strict";

/* ===== Google Apps Script web app URL (same as the keychain builder) ===== */
const ORDER_ENDPOINT = "https://script.google.com/macros/s/AKfycbxRxy6rg3FuSNiE-lkOuybJczjOaHNdUdxenjx7NTnuYr3cEXYwpQUIsiIVgT-pBc8/exec";

const PHONE = "358405832066";
const MAX_CHARS = 40;
const LIM = {W:[40, 300], D:[40, 300], H:[25, 150]};
const $ = (s, r = document) => r.querySelector(s);

/* ---------- texts ---------- */
const T = {
en:{kick:"Karlo Production · Box builder",h1:"Create your own <em>box</em>",
 lead:"Choose the size, the plywood and a pattern for the lid, add your words. The lid turns on hinges. We cut and engrave it with a laser in Tampere and send it to you.",
 n_build:"Builder",n_order:"Order",
 b_form:"Shape",f_sq:"Square",f_rect:"Rectangular",
 b_size:"Size, mm (outside)",s_w:"Width",s_d:"Depth",s_h:"Height",s_note:"Width and depth 40–300 mm, height 25–150 mm.",inner:"Inside",
 b_ply:"Plywood",ply2:"2 mm · light",ply3:"3 mm · sturdy",
 b_wood:"Wood",w_birch:"Light birch",w_walnut:"Dark walnut",
 b_pat:"Lid pattern",p_none:"No pattern",p_frame:"Frame",p_frame2:"Double frame",p_arch:"Arch",p_lace:"Lace",p_deco:"Art deco",p_sun:"Sun rays",
 p_swirl:"Swirls",p_flower:"Flowers",p_laurel:"Laurel",p_snow:"Snowflakes",p_hearts:"Hearts",p_geo:"Geometry",
 b_text:"Text (optional)",t_ph:"e.g. For Anna with love",t_hint:"Up to 40 characters. The text shrinks automatically to fit.",
 b_pos:"Where to engrave",pos_lidb:"Lid, bottom",pos_lidc:"Lid, centre",pos_front:"Front wall",pos_bottom:"Bottom",
 b_font:"Font",f_hand:"Handwritten",f_bold:"Bold sans",f_serif:"Classic serif",f_round:"Rounded",
 v_3d:"3D",v_plan:"Cutting plan",size:"Size",loading:"Loading…",stage_alt:"Live preview of your box",
 letters:"Letter height",small:"The text is very small — make it shorter or the box bigger.",
 hinge:"Hinges without metal: the back corners of the lid have 5 mm tongues, as long as the plywood is thick. They turn in round holes in the side walls.",
 bot_note:"The text on the bottom is shown on the cutting plan.",
 o_k:"Order",o_t:"Order your <em>box</em>",o_d:"Leave your contacts and delivery address. We will confirm the order before payment.",
 s_sum:"Your design",o_name:"Name",o_phone:"Phone",o_email:"E-mail",o_street:"Street and house number",o_zip:"Postal code",o_city:"City",o_country:"Country",o_qty:"Quantity",o_msg:"Comment",
 country_def:"Finland",o_privacy:"Your data is used only to fulfil and deliver the order.",o_consent:"I agree to the processing of my data for this order.",
 o_pay:"Payment via MobilePay to +358 41 577 8406, after we confirm your order.",o_send:"Send order",o_sending:"Sending…",
 o_thanks:"Thank you! We will contact you and confirm the order. Payment via MobilePay to +358 41 577 8406.",o_num:"Order number",o_again:"Design another one",
 e_req:"Please fill in all fields marked above.",e_email:"Please check your e-mail address.",
 e_consent:"Please confirm consent to data processing.",e_net:"Could not send the order. Please try again or write to us on WhatsApp: +358 40 583 2066.",
 wa_send:"Send via WhatsApp",wa_msg:"Hello! I would like to order a box.",ord_l1:"Box",box:"Box",no_text:"no text"},
fi:{kick:"Karlo Production · Rasian suunnittelu",h1:"Suunnittele oma <em>rasia</em>",
 lead:"Valitse koko, vaneri ja kannen kuvio ja lisää omat sanasi. Kansi aukeaa saranoilla. Leikkaamme ja kaiverramme sen laserilla Tampereella ja lähetämme sen sinulle.",
 n_build:"Suunnittelu",n_order:"Tilaus",
 b_form:"Muoto",f_sq:"Neliö",f_rect:"Suorakulmio",
 b_size:"Koko, mm (ulkomitat)",s_w:"Leveys",s_d:"Syvyys",s_h:"Korkeus",s_note:"Leveys ja syvyys 40–300 mm, korkeus 25–150 mm.",inner:"Sisämitat",
 b_ply:"Vaneri",ply2:"2 mm · kevyt",ply3:"3 mm · tukeva",
 b_wood:"Puu",w_birch:"Vaalea koivu",w_walnut:"Tumma pähkinä",
 b_pat:"Kannen kuvio",p_none:"Ei kuviota",p_frame:"Kehys",p_frame2:"Kaksoiskehys",p_arch:"Kaari",p_lace:"Pitsi",p_deco:"Art deco",p_sun:"Auringonsäteet",
 p_swirl:"Kiehkurat",p_flower:"Kukat",p_laurel:"Laakeri",p_snow:"Lumihiutaleet",p_hearts:"Sydämet",p_geo:"Geometria",
 b_text:"Teksti (valinnainen)",t_ph:"esim. Annalle rakkaudella",t_hint:"Enintään 40 merkkiä. Teksti pienenee automaattisesti mahtuakseen.",
 b_pos:"Kaiverruksen paikka",pos_lidb:"Kansi, alhaalla",pos_lidc:"Kansi, keskellä",pos_front:"Etuseinä",pos_bottom:"Pohja",
 b_font:"Fontti",f_hand:"Käsinkirjoitettu",f_bold:"Lihava groteski",f_serif:"Klassinen antiikva",f_round:"Pyöristetty",
 v_3d:"3D",v_plan:"Leikkuukuva",size:"Koko",loading:"Ladataan…",stage_alt:"Rasiasi esikatselu",
 letters:"Kirjainten korkeus",small:"Teksti on hyvin pientä — lyhennä sitä tai suurenna rasiaa.",
 hinge:"Saranat ilman metallia: kannen takakulmissa on 5 mm kielekkeet, vanerin paksuuden mittaiset. Ne kääntyvät sivuseinien pyöreissä rei'issä.",
 bot_note:"Pohjan teksti näkyy leikkuukuvassa.",
 o_k:"Tilaus",o_t:"Tilaa oma <em>rasia</em>",o_d:"Jätä yhteystietosi ja toimitusosoitteesi. Vahvistamme tilauksen ennen maksua.",
 s_sum:"Mallisi",o_name:"Nimi",o_phone:"Puhelin",o_email:"Sähköposti",o_street:"Katuosoite",o_zip:"Postinumero",o_city:"Kaupunki",o_country:"Maa",o_qty:"Määrä",o_msg:"Kommentti",
 country_def:"Suomi",o_privacy:"Tietoja käytetään vain tilauksen toteuttamiseen ja toimitukseen.",o_consent:"Hyväksyn tietojeni käsittelyn tätä tilausta varten.",
 o_pay:"Maksu MobilePaylla numeroon +358 41 577 8406, kun olemme vahvistaneet tilauksen.",o_send:"Lähetä tilaus",o_sending:"Lähetetään…",
 o_thanks:"Kiitos! Otamme sinuun yhteyttä ja vahvistamme tilauksen. Maksu MobilePaylla numeroon +358 41 577 8406.",o_num:"Tilausnumero",o_again:"Suunnittele toinen",
 e_req:"Täytä kaikki yllä olevat kentät.",e_email:"Tarkista sähköpostiosoite.",
 e_consent:"Vahvista suostumus tietojen käsittelyyn.",e_net:"Tilauksen lähetys epäonnistui. Yritä uudelleen tai kirjoita meille WhatsAppissa: +358 40 583 2066.",
 wa_send:"Lähetä WhatsAppissa",wa_msg:"Hei! Haluaisin tilata rasian.",ord_l1:"Rasia",box:"Rasia",no_text:"ei tekstiä"},
ru:{kick:"Karlo Production · Конструктор коробочек",h1:"Создай свою <em>коробочку</em>",
 lead:"Выберите размер, фанеру и узор для крышки, добавьте свои слова. Крышка открывается на петлях. Мы вырежем и выгравируем всё лазером в Тампере и отправим вам.",
 n_build:"Конструктор",n_order:"Заказ",
 b_form:"Форма",f_sq:"Квадратная",f_rect:"Прямоугольная",
 b_size:"Размер, мм (снаружи)",s_w:"Ширина",s_d:"Глубина",s_h:"Высота",s_note:"Ширина и глубина 40–300 мм, высота 25–150 мм.",inner:"Внутри",
 b_ply:"Фанера",ply2:"2 мм · лёгкая",ply3:"3 мм · прочная",
 b_wood:"Дерево",w_birch:"Светлая берёза",w_walnut:"Тёмный орех",
 b_pat:"Узор на крышке",p_none:"Без узора",p_frame:"Рамка",p_frame2:"Двойная рамка",p_arch:"Арка",p_lace:"Кружево",p_deco:"Ар-деко",p_sun:"Лучи",
 p_swirl:"Завитки",p_flower:"Цветы",p_laurel:"Лавр",p_snow:"Снежинки",p_hearts:"Сердечки",p_geo:"Геометрия",
 b_text:"Надпись (необязательно)",t_ph:"например: Для Анны с любовью",t_hint:"До 40 символов. Текст сам уменьшается, чтобы поместиться.",
 b_pos:"Где разместить",pos_lidb:"Крышка, снизу",pos_lidc:"Крышка, по центру",pos_front:"Передняя стенка",pos_bottom:"Дно",
 b_font:"Шрифт",f_hand:"Рукописный",f_bold:"Жирный гротеск",f_serif:"Классический с засечками",f_round:"Округлый",
 v_3d:"3D",v_plan:"Раскрой",size:"Размер",loading:"Загружаем…",stage_alt:"Живое превью вашей коробочки",
 letters:"Высота букв",small:"Надпись получается очень мелкой — сократите её или увеличьте коробку.",
 hinge:"Петли без металла: на задних углах крышки — язычки шириной 5 мм, которые выступают на толщину фанеры. Они вращаются в круглых отверстиях боковых стенок.",
 bot_note:"Надпись на дне видна на раскрое.",
 o_k:"Заказ",o_t:"Заказать <em>коробочку</em>",o_d:"Оставьте контакты и адрес доставки. Перед оплатой мы подтвердим заказ.",
 s_sum:"Ваш дизайн",o_name:"Имя",o_phone:"Телефон",o_email:"E-mail",o_street:"Улица и дом",o_zip:"Индекс",o_city:"Город",o_country:"Страна",o_qty:"Количество",o_msg:"Комментарий",
 country_def:"Финляндия",o_privacy:"Данные используются только для выполнения заказа и доставки.",o_consent:"Я согласен(на) на обработку моих данных для выполнения заказа.",
 o_pay:"Оплата через MobilePay на номер +358 41 577 8406 — после того как мы подтвердим заказ.",o_send:"Отправить заказ",o_sending:"Отправляем…",
 o_thanks:"Спасибо! Мы свяжемся с вами и подтвердим заказ. Оплата — через MobilePay на номер +358 41 577 8406.",o_num:"Номер заказа",o_again:"Создать ещё одну",
 e_req:"Заполните все поля выше.",e_email:"Проверьте адрес e-mail.",
 e_consent:"Подтвердите согласие на обработку данных.",e_net:"Не удалось отправить заказ. Попробуйте ещё раз или напишите нам в WhatsApp: +358 40 583 2066.",
 wa_send:"Отправить в WhatsApp",wa_msg:"Здравствуйте! Хочу заказать коробочку.",ord_l1:"Коробочка",box:"Коробочка",no_text:"без надписи"},
uk:{kick:"Karlo Production · Конструктор скриньок",h1:"Створи свою <em>скриньку</em>",
 lead:"Оберіть розмір, фанеру й візерунок для кришки, додайте свої слова. Кришка відкривається на петлях. Ми виріжемо й вигравіюємо все лазером у Тампере та надішлемо вам.",
 n_build:"Конструктор",n_order:"Замовлення",
 b_form:"Форма",f_sq:"Квадратна",f_rect:"Прямокутна",
 b_size:"Розмір, мм (зовні)",s_w:"Ширина",s_d:"Глибина",s_h:"Висота",s_note:"Ширина й глибина 40–300 мм, висота 25–150 мм.",inner:"Усередині",
 b_ply:"Фанера",ply2:"2 мм · легка",ply3:"3 мм · міцна",
 b_wood:"Дерево",w_birch:"Світла береза",w_walnut:"Темний горіх",
 b_pat:"Візерунок на кришці",p_none:"Без візерунка",p_frame:"Рамка",p_frame2:"Подвійна рамка",p_arch:"Арка",p_lace:"Мереживо",p_deco:"Ар-деко",p_sun:"Промені",
 p_swirl:"Завитки",p_flower:"Квіти",p_laurel:"Лавр",p_snow:"Сніжинки",p_hearts:"Серця",p_geo:"Геометрія",
 b_text:"Напис (необов’язково)",t_ph:"наприклад: Для Анни з любов’ю",t_hint:"До 40 символів. Текст сам зменшується, щоб поміститися.",
 b_pos:"Де розмістити",pos_lidb:"Кришка, знизу",pos_lidc:"Кришка, по центру",pos_front:"Передня стінка",pos_bottom:"Дно",
 b_font:"Шрифт",f_hand:"Рукописний",f_bold:"Жирний гротеск",f_serif:"Класичний із засічками",f_round:"Заокруглений",
 v_3d:"3D",v_plan:"Розкрій",size:"Розмір",loading:"Завантажуємо…",stage_alt:"Живий перегляд вашої скриньки",
 letters:"Висота літер",small:"Напис виходить дуже дрібним — скоротіть його або збільште скриньку.",
 hinge:"Петлі без металу: на задніх кутах кришки — язички завширшки 5 мм, що виступають на товщину фанери. Вони обертаються в круглих отворах бокових стінок.",
 bot_note:"Напис на дні видно на розкрої.",
 o_k:"Замовлення",o_t:"Замовити <em>скриньку</em>",o_d:"Залиште контакти й адресу доставки. Перед оплатою ми підтвердимо замовлення.",
 s_sum:"Ваш дизайн",o_name:"Ім’я",o_phone:"Телефон",o_email:"E-mail",o_street:"Вулиця і будинок",o_zip:"Індекс",o_city:"Місто",o_country:"Країна",o_qty:"Кількість",o_msg:"Коментар",
 country_def:"Фінляндія",o_privacy:"Дані використовуються лише для виконання замовлення та доставки.",o_consent:"Я погоджуюсь на обробку моїх даних для виконання замовлення.",
 o_pay:"Оплата через MobilePay на номер +358 41 577 8406 — після того як ми підтвердимо замовлення.",o_send:"Надіслати замовлення",o_sending:"Надсилаємо…",
 o_thanks:"Дякуємо! Ми зв’яжемося з вами й підтвердимо замовлення. Оплата — через MobilePay на номер +358 41 577 8406.",o_num:"Номер замовлення",o_again:"Створити ще одну",
 e_req:"Заповніть усі поля вище.",e_email:"Перевірте адресу e-mail.",
 e_consent:"Підтвердьте згоду на обробку даних.",e_net:"Не вдалося надіслати замовлення. Спробуйте ще раз або напишіть нам у WhatsApp: +358 40 583 2066.",
 wa_send:"Надіслати у WhatsApp",wa_msg:"Вітаю! Хочу замовити скриньку.",ord_l1:"Скринька",box:"Скринька",no_text:"без напису"}
};

/* ---------- small geometry helpers (millimetres, y down) ---------- */
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const f2 = n => +n.toFixed(3);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const polyD = pts => "M" + pts.map(p => f2(p[0]) + " " + f2(p[1])).join("L") + "Z";
const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
function circ(cx, cy, r, n){
  n = n || clamp(Math.round(r * 10), 18, 90);
  const o = []; for(let i = 0; i < n; i++){ const a = i / n * TAU; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return o;
}
function ell(cx, cy, rx, ry, a = 0, n = 40){
  const o = []; for(let i = 0; i < n; i++){ const t = i / n * TAU, p = rot([rx * Math.cos(t), ry * Math.sin(t)], a); o.push([cx + p[0], cy + p[1]]); }
  return o;
}
const rectP = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function arcP(cx, cy, r, a0, a1, step = 6){             /* degrees, either direction */
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)), o = [];
  for(let i = 0; i <= n; i++){ const a = (a0 + (a1 - a0) * i / n) * RAD; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return o;
}
/* an open polyline of width w as one polygon (mitred joins) */
function band(pts, w){
  const h = w / 2, n = pts.length, L = [], R = [];
  for(let i = 0; i < n; i++){
    const p = pts[i];
    const d1 = i > 0 ? unit(pts[i - 1], p) : unit(p, pts[i + 1]);
    const d2 = i < n - 1 ? unit(p, pts[i + 1]) : d1;
    const n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]];
    let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = Math.hypot(m[0], m[1]) || 1; m = [m[0] / ml, m[1] / ml];
    const k = h / Math.max(.35, m[0] * n1[0] + m[1] * n1[1]);
    L.push([p[0] + m[0] * k, p[1] + m[1] * k]); R.push([p[0] - m[0] * k, p[1] - m[1] * k]);
  }
  return L.concat(R.reverse());
}
function heart(cx, cy, size, a = 0){                   /* tip points along +y before rotation */
  const raw = []; for(let i = 0; i < 64; i++){ const t = i / 64 * TAU;
    raw.push([16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
  const k = size / 33, my = -2.5;                       /* curve spans x ±16, y −12…17 */
  return raw.map(p => { const q = rot([p[0] * k, (p[1] - my) * k], a); return [cx + q[0], cy + q[1]]; });
}
function leaf(cx, cy, len, wid, a){
  const top = [], bot = [];
  for(let i = 0; i <= 16; i++){ const t = i / 16, x = (t - .5) * len, y = wid / 2 * Math.pow(Math.sin(Math.PI * t), .85);
    top.push([x, -y]); bot.unshift([x, y]); }
  return top.concat(bot.slice(1, -1)).map(p => { const q = rot(p, a); return [cx + q[0], cy + q[1]]; });
}
function notchRect(x0, y0, x1, y1, r){                 /* rectangle with concave quarter-circle corners */
  return [].concat(arcP(x1, y0, r, 180, 90), arcP(x1, y1, r, 270, 180), arcP(x0, y1, r, 360, 270), arcP(x0, y0, r, 90, 0));
}

/* ---------- lid patterns ----------
   Corner patterns are drawn for the top-left corner in a square of size s and mirrored into all four corners.
   Every pattern is a set of closed shapes that do not overlap (engraved with an even-odd fill). */
const CORNER = {
  deco(s, lw){
    const out = [], g = lw * 1.5;
    for(let i = 0; i < 3; i++){ const o = i * (lw + g) + lw / 2, L = s * (1 - i * .22); out.push(band([[o, L], [o, o], [L, o]], lw)); }
    const c = 3 * (lw + g) + lw * 1.2, d = lw * 1.5;
    out.push([[c, c - d], [c + d, c], [c, c + d], [c - d, c]]);
    [[s * .78, 3 * (lw + g) + lw * .5], [3 * (lw + g) + lw * .5, s * .78]].forEach(([x, y]) => out.push(circ(x, y, lw * .7)));
    return out;
  },
  sun(s, lw){
    const out = [], r0 = s * .2, r1 = r0 + lw * 1.1, k = 7;
    out.push([[0, 0]].concat(arcP(0, 0, r0, 0, 90)));
    for(let i = 0; i < k; i++){
      const a = (i + .5) / k * Math.PI / 2, len = i % 2 ? s * .66 : s * .95, hw = Math.min(lw * 1.1, r1 * Math.sin(Math.PI / 4 / k) * .8);
      const u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]];
      out.push([[r1 * u[0] + n[0] * hw, r1 * u[1] + n[1] * hw], [len * u[0], len * u[1]], [r1 * u[0] - n[0] * hw, r1 * u[1] - n[1] * hw]]);
      if(i % 2) out.push(circ(s * .8 * u[0], s * .8 * u[1], lw * .85));
    }
    return out;
  },
  swirl(s, lw){
    const out = [], c = [s * .58, s * .58], r0 = lw * 1.7, rmax = s * .36, pitch = Math.max(lw * 3.4, (rmax - r0) / 2.2), b = pitch / TAU, th = (rmax - r0) / b, pts = [];
    for(let a = 0; a <= th + 1e-9; a += .1){ const r = r0 + b * a, ang = a + Math.PI * .75; pts.push([c[0] + r * Math.cos(ang), c[1] + r * Math.sin(ang)]); }
    out.push(band(pts, lw));
    out.push(circ(lw * 1.5, lw * 1.5, lw * 1.2));
    for(let i = 1; i < 4; i++){ const x = s * (.1 + i * .13), r = lw * (1.05 - i * .17); out.push(circ(x, lw * 1.5, r), circ(lw * 1.5, x, r)); }
    return out;
  },
  flower(s, lw){
    const out = [], fs = s * .3, c = [s * .36, s * .36];
    out.push(circ(c[0], c[1], fs * .2));
    for(let i = 0; i < 5; i++){ const a = (45 + 72 * i) * RAD, rho = fs * .64; out.push(ell(c[0] + rho * Math.cos(a), c[1] + rho * Math.sin(a), fs * .34, fs * .2, a)); }
    [0, Math.PI / 2].forEach(a => { const st = fs * 1.1, len = s * .29, u = [Math.cos(a), Math.sin(a)];
      out.push(leaf(c[0] + u[0] * (st + len / 2), c[1] + u[1] * (st + len / 2), len, s * .1, a)); });
    out.push(circ(s * .07, s * .07, lw * .9));
    return out;
  },
  laurel(s, lw){
    const out = [], C = [s * 1.02, s * 1.02], R = s * .86, a0 = Math.PI * 1.04, a1 = Math.PI * 1.46, stem = [];
    for(let i = 0; i <= 40; i++){ const a = a0 + (a1 - a0) * i / 40; stem.push([C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]); }
    out.push(band(stem, lw * .8));
    const k = 6, ll = s * .16, off = lw * 1.1;
    for(let i = 0; i < k; i++){
      const a = a0 + (a1 - a0) * (i + .6) / (k + .2), p = [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)];
      const tg = [-Math.sin(a), Math.cos(a)], nn = [Math.cos(a), Math.sin(a)];
      [1, -1].forEach(sd => {
        const dir = rot(tg, -sd * .8), base = [p[0] + nn[0] * sd * off, p[1] + nn[1] * sd * off];
        out.push(leaf(base[0] + dir[0] * ll / 2, base[1] + dir[1] * ll / 2, ll, s * .06, Math.atan2(dir[1], dir[0])));
      });
    }
    [a0, a1].forEach((a, j) => { const tg = [-Math.sin(a), Math.cos(a)], sg = j ? 1 : -1, p = [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)];
      out.push(circ(p[0] + tg[0] * sg * lw * 2, p[1] + tg[1] * sg * lw * 2, lw * 1.1)); });
    return out;
  },
  snow(s, lw){
    const out = [], c = [s * .47, s * .47], R = s * .42, rc = lw * 1.6, g = lw * .9;
    out.push(circ(c[0], c[1], rc, 6).map(p => [c[0] + (p[0] - c[0]), c[1] + (p[1] - c[1])]));
    for(let k = 0; k < 6; k++){
      const a = (k * 60 + 15) * RAD, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], r1 = rc + g, h = lw / 2;
      out.push([[c[0] + u[0] * r1 + n[0] * h, c[1] + u[1] * r1 + n[1] * h], [c[0] + u[0] * R + n[0] * h, c[1] + u[1] * R + n[1] * h],
                [c[0] + u[0] * (R + h * 1.6), c[1] + u[1] * (R + h * 1.6)],
                [c[0] + u[0] * R - n[0] * h, c[1] + u[1] * R - n[1] * h], [c[0] + u[0] * r1 - n[0] * h, c[1] + u[1] * r1 - n[1] * h]]);
      [[.55, .2], [.8, .13]].forEach(([d0, len]) => [1, -1].forEach(sd => {
        const dir = rot(u, sd * 60 * RAD), l0 = (lw / 2 + g + lw * .4) / Math.sin(60 * RAD), b0 = [c[0] + u[0] * R * d0, c[1] + u[1] * R * d0];
        out.push(band([[b0[0] + dir[0] * l0, b0[1] + dir[1] * l0], [b0[0] + dir[0] * (l0 + R * len), b0[1] + dir[1] * (l0 + R * len)]], lw * .8));
      }));
    }
    return out;
  },
  hearts(s, lw){
    return [heart(s * .3, s * .3, s * .36, -45 * RAD), heart(s * .76, s * .12, s * .15), heart(s * .12, s * .76, s * .15),
            heart(s * .6, s * .6, s * .12, -45 * RAD), circ(s * .95, s * .1, lw * .8), circ(s * .1, s * .95, lw * .8)];
  },
  geo(s, lw){
    const out = [], q = s / 4, g = lw * .8;
    for(let i = 0; i < 4; i++) for(let j = 0; i + j < 4; j++){
      const x = i * q, y = j * q;
      if(i + j === 3 || (i + j) % 2 === 0) out.push([[x + g, y + g], [x + q - g * 2.2, y + g], [x + g, y + q - g * 2.2]]);
      else out.push([[x + q - g, y + g * 2.2], [x + q - g, y + q - g], [x + g * 2.2, y + q - g]]);
    }
    return out;
  }
};

/* full-lid patterns: get the free area A {x0,y0,x1,y1}; return shapes and the free inner rectangle */
const FULL = {
  frame(A, lw){
    const k = lw * 1.8, g = lw * 1.3, d = lw * 1.7, polys = [rectP(A.x0, A.y0, A.x1, A.y1), rectP(A.x0 + k, A.y0 + k, A.x1 - k, A.y1 - k)];
    const i0 = k + g + d;
    [[A.x0 + i0, A.y0 + i0], [A.x1 - i0, A.y0 + i0], [A.x0 + i0, A.y1 - i0], [A.x1 - i0, A.y1 - i0]].forEach(([x, y]) =>
      polys.push([[x, y - d], [x + d, y], [x, y + d], [x - d, y]]));
    return {polys, inner:{x0:A.x0 + k + g, y0:A.y0 + i0 + d + g, x1:A.x1 - k - g, y1:A.y1 - i0 - d - g}};
  },
  frame2(A, lw){
    const k = lw * 1.4, g = lw * 1.4, w = lw * .75, r = clamp(Math.min(A.x1 - A.x0, A.y1 - A.y0) * .09, 3, 14);
    const B = {x0:A.x0 + k + g, y0:A.y0 + k + g, x1:A.x1 - k - g, y1:A.y1 - k - g};
    const polys = [rectP(A.x0, A.y0, A.x1, A.y1), rectP(A.x0 + k, A.y0 + k, A.x1 - k, A.y1 - k),
      notchRect(B.x0, B.y0, B.x1, B.y1, r), notchRect(B.x0 + w, B.y0 + w, B.x1 - w, B.y1 - w, r + w)];
    const dr = Math.min(lw * 1.1, r * .22), q = r * .32;
    [[B.x0 + q, B.y0 + q], [B.x1 - q, B.y0 + q], [B.x0 + q, B.y1 - q], [B.x1 - q, B.y1 - q]].forEach(([x, y]) => polys.push(circ(x, y, dr)));
    return {polys, inner:{x0:B.x0 + w + g, y0:B.y0 + w + g + r, x1:B.x1 - w - g, y1:B.y1 - w - g - r}};
  },
  arch(A, lw){
    const w = A.x1 - A.x0, h = A.y1 - A.y0, b = lw * 1.7, g = lw * 1.1, polys = [];
    const cw = clamp(w * .06, 1.8, 8), capW = cw * 1.7, capH = cw * .45;
    const rx = w / 2, ry = clamp(Math.min(rx * .8, h * .36), 4, 999), aw = Math.max(lw * 1.6, cw * .7);
    const yC = A.y0 + ry + g, yB = A.y1 - b - g, mx = (A.x0 + A.x1) / 2;
    polys.push(rectP(A.x0, A.y1 - b, A.x1, A.y1));
    [A.x0 + capW / 2, A.x1 - capW / 2].forEach(cx => {
      const L = cx - capW / 2, Rr = cx + capW / 2, l = cx - cw / 2, r = cx + cw / 2;
      polys.push([[L, yB], [Rr, yB], [Rr, yB - capH], [r, yB - capH], [r, yC + capH], [Rr, yC + capH], [Rr, yC], [L, yC], [L, yC + capH], [l, yC + capH], [l, yB - capH], [L, yB - capH]]);
    });
    const cy = yC - g, outer = [], inner = [];
    for(let i = 0; i <= 48; i++){ const t = Math.PI + Math.PI * i / 48;
      outer.push([mx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
      inner.unshift([mx + (rx - aw) * Math.cos(t), cy + (ry - aw) * Math.sin(t)]); }
    polys.push(outer.concat(inner));
    const rr = Math.min((ry - aw) * .3, (rx - aw) * .18);
    if(rr > lw * 1.5){ const ry0 = cy - (ry - aw) * .52; polys.push(circ(mx, ry0, rr), circ(mx, ry0, rr - lw * .8), circ(mx, ry0, Math.max(lw * .5, rr * .3))); }
    return {polys, inner:{x0:A.x0 + capW + g, y0:yC + capH + g, x1:A.x1 - capW - g, y1:yB - capH - g}};
  },
  lace(A, lw){
    const w = A.x1 - A.x0, h = A.y1 - A.y0, k = lw * .7, g = lw * 1.1, r = clamp(Math.min(w, h) * .035, 1.4, 4), polys = [];
    polys.push(rectP(A.x0, A.y0, A.x1, A.y1), rectP(A.x0 + k, A.y0 + k, A.x1 - k, A.y1 - k));
    const o = k + g + r, x0 = A.x0 + o, y0 = A.y0 + o, x1 = A.x1 - o, y1 = A.y1 - o, rw = Math.max(lw * .55, r * .3);
    const put = (x, y, big) => { if(big){ polys.push(circ(x, y, r), circ(x, y, r - rw)); if(r - rw - g > r * .25) polys.push(circ(x, y, Math.min(r * .3, r - rw - g))); }
                                 else polys.push(circ(x, y, r * .42)); };
    const side = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay); let n = Math.max(2, Math.round(L / (r * 2.7))); if(n % 2) n++;
      for(let i = 0; i < n; i++) put(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, i % 2 === 0); };
    side(x0, y0, x1, y0); side(x1, y0, x1, y1); side(x1, y1, x0, y1); side(x0, y1, x0, y0);
    return {polys, inner:{x0:x0 + r + g, y0:y0 + r + g, x1:x1 - r - g, y1:y1 - r - g}};
  }
};
const TONGUE = 5;                              /* hinge tongue width, mm */
const PATTERNS = ["none", "frame", "frame2", "arch", "lace", "deco", "sun", "swirl", "flower", "laurel", "snow", "hearts", "geo"];

/* patterns + text areas for a lid area A */
function lidArt(key, A){
  const aw = A.x1 - A.x0, ah = A.y1 - A.y0, m = Math.min(aw, ah);
  if(CORNER[key]){
    const s = clamp(m * .32, 7, 40), lw = clamp(s * .045, .3, 1.4), local = CORNER[key](s, lw), polys = [], g = Math.max(2, s * .08);
    [[1, 1, A.x0, A.y0], [-1, 1, A.x1, A.y0], [1, -1, A.x0, A.y1], [-1, -1, A.x1, A.y1]].forEach(([sx, sy, ox, oy]) =>
      local.forEach(pl => polys.push(pl.map(([x, y]) => [ox + sx * x, oy + sy * y]))));
    const c1 = {x0:A.x0 + g, y0:A.y0 + s + g, x1:A.x1 - g, y1:A.y1 - s - g}, c2 = {x0:A.x0 + s + g, y0:A.y0 + g, x1:A.x1 - s - g, y1:A.y1 - g};
    const center = c1.y1 - c1.y0 >= 9 ? c1 : c2;
    const band = {x0:A.x0 + s + g, y0:A.y1 - s * .82, x1:A.x1 - s - g, y1:A.y1 - s * .08};
    const band2 = {x0:A.x0 + g, y0:c1.y1 - s * .74, x1:A.x1 - g, y1:c1.y1};
    return {polys, center, band:band.x1 - band.x0 >= 24 ? band : null, band2:band2.y0 > c1.y0 ? band2 : null};
  }
  if(FULL[key]){
    const lw = clamp(m * .012, .6, 1.6), r = FULL[key](A, lw), I = r.inner, bh = clamp((I.y1 - I.y0) * .3, 6, 22);
    return {polys:r.polys, center:I, band:{x0:I.x0, y0:I.y1 - bh, x1:I.x1, y1:I.y1}};
  }
  const bh = clamp(ah * .28, 6, 22);
  return {polys:[], center:A, band:{x0:A.x0, y0:A.y1 - bh, x1:A.x1, y1:A.y1}};
}

/* ---------- box geometry ---------- */
function params(){
  const t = S.t, c = .25, W = S.W, D = S.D, H = S.H;
  const wp = TONGUE, gap = .2, br = 2;         /* hinge tongue width, play in the hole, wood left behind and above the hole */
  const rh = Math.hypot(wp / 2, t / 2) + gap;  /* hole = circle the tongue's t × wp section draws when it turns */
  const m = rh + br - t / 2;                   /* the lid sits this much below the top of the side walls */
  const za = H - m - t / 2, ya = D - (rh + br); /* hinge axis: height and distance from the front */
  const Lb = wp / 2, Wl = W - 2 * c, Dl = ya + Lb; /* tongues sit on the back corners of the lid */
  const Hf = H - m - t;                        /* front wall: the lid rests on it */
  const R = Math.hypot(Lb, t / 2);             /* the back of the lid swings down this far when it opens */
  const Hb = za - R - .6;                      /* back wall stays below that swing */
  return {t, c, W, D, H, wp, rh, m, za, ya, Wl, Dl, Lb, Hf, R, Hb};
}
function fingers(L, t, type){
  let n = Math.round(L / (3 * t)); if(n % 2 === 0) n += L / (3 * t) > n ? 1 : -1; n = Math.max(3, n);
  const out = []; for(let i = 0; i < n; i++) out.push({l:L / n, d:(type === "a") === (i % 2 === 0) ? 0 : t});
  return out;
}
const plain = L => [{l:L, d:0}];
/* a panel w × h; edges = [top, right, bottom, left] walked clockwise, each a list of {l: length, d: depth inwards} */
function panel(w, h, edges){
  const E = [[0, 0, 1, 0, w], [w, 0, 0, 1, h], [w, h, -1, 0, w], [0, h, 0, -1, h]], pts = [];
  for(let i = 0; i < 4; i++){
    const [ox, oy, ex, ey] = E[i], nx = -ey, ny = ex, seg = edges[i], prev = edges[(i + 3) % 4];
    const P = (a, d) => pts.push([ox + ex * a + nx * d, oy + ey * a + ny * d]);
    P(prev[prev.length - 1].d, seg[0].d);
    let s = 0;
    seg.forEach((g, k) => { s += g.l; if(k < seg.length - 1 && seg[k + 1].d !== g.d){ P(s, g.d); P(s, seg[k + 1].d); } });
  }
  return pts.filter((p, i, a) => { const q = a[(i + a.length - 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
}
function buildParts(p){
  const {t, W, D, H, Hf, Hb, Wl, Dl, Lb} = p, F = (L, ty) => fingers(L, t, ty);
  const wp = p.wp;
  return {
    bottom:{w:W, h:D, pts:panel(W, D, [F(W, "b"), F(D, "b"), F(W, "b"), F(D, "b")])},
    lid:{w:Wl, h:Dl, pts:[[0, 0], [Wl, 0], [Wl, wp], [Wl - t, wp], [Wl - t, Dl], [t, Dl], [t, wp], [0, wp]]},
    front:{w:W, h:Hf, pts:panel(W, Hf, [plain(W), F(Hf, "a"), F(W, "a"), F(Hf, "a")])},
    back:{w:W, h:Hb, pts:panel(W, Hb, [plain(W), F(Hb, "a"), F(W, "a"), F(Hb, "a")])},
    side:{w:D, h:H, pts:panel(D, H, [plain(D), plain(H - Hb).concat(F(Hb, "b")), F(D, "a"), F(Hf, "b").concat(plain(H - Hf))]), hole:[p.ya, H - p.za, p.rh]}
  };
}
const lidArea = p => { const e = clamp(Math.min(p.W, p.D) * .035, 3, 6); return {x0:p.t + e, y0:e, x1:p.Wl - p.t - e, y1:p.Dl - e}; };

/* ---------- fonts and images ---------- */
const FONTS = {
  hand: {file:"caveat.ttf", css:"KC Caveat", name:"Caveat Bold"},
  bold: {file:"geologica.ttf", css:"KC Geologica", name:"Geologica ExtraBold"},
  serif:{file:"lora.ttf", css:"KC Lora", name:"Lora Bold"},
  round:{file:"comfortaa.ttf", css:"KC Comfortaa", name:"Comfortaa Bold"}
};
const WOODS = {birch:{img:"assets/img/birch.webp"}, walnut:{img:"assets/img/oak.webp"}};
const POS = ["lidb", "lidc", "front", "bottom"];

const S = {form:"sq", W:120, D:120, H:70, t:3, wood:"birch", pat:"flower", text:"Karlo", pos:"lidb", font:"serif"};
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

/* ---------- text → curves ---------- */
const clean = (font, s) => Array.from(s || "").filter(c => c === " " || font.charToGlyphIndex(c) > 0).join("").replace(/\s+/g, " ").trim().slice(0, MAX_CHARS);
function pathBox(cmds){
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  const add = (x, y) => { if(x < x1) x1 = x; if(x > x2) x2 = x; if(y < y1) y1 = y; if(y > y2) y2 = y; };
  cmds.forEach(c => { if(c.x !== undefined) add(c.x, c.y); if(c.x1 !== undefined) add(c.x1, c.y1); if(c.x2 !== undefined) add(c.x2, c.y2); });
  return {x1, y1, x2, y2, w:x2 - x1, h:y2 - y1};
}
/* box = [cx, cy, width, height, max font size] */
function layoutText(font, str, box){
  const s = clean(font, str);
  if(!s || !box || box[2] <= 0 || box[3] <= 0) return {d:"", size:0, h:0, text:s};
  const [cx, cy, bw, bh, max] = box, pb = pathBox(font.getPath(s, 0, 0, 10).commands);
  if(!(pb.w > 0)) return {d:"", size:0, h:0, text:s};
  const size = Math.min(10 * bw / pb.w, 10 * bh / pb.h, max);
  const p = font.getPath(s, 0, 0, size), b = pathBox(p.commands), dx = cx - (b.x1 + b.w / 2), dy = cy - (b.y1 + b.h / 2);
  p.commands.forEach(c => { ["x", "x1", "x2"].forEach(k => { if(c[k] !== undefined) c[k] += dx; });
                            ["y", "y1", "y2"].forEach(k => { if(c[k] !== undefined) c[k] += dy; }); });
  return {d:p.toPathData(3), size, h:b.h, box:[b.x1 + dx, b.y1 + dy, b.x2 + dx, b.y2 + dy], text:s};
}
const rectBox = (r, hk, max) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, (r.x1 - r.x0) * .96, (r.y1 - r.y0) * hk, max];

/* the whole design: geometry, engraving per part */
function model(font){
  const p = params(), parts = buildParts(p), A = lidArea(p), art = lidArt(S.pat, A);
  const eng = {lid:{pat:art.polys.map(polyD).join(""), text:""}, front:{text:""}, bottom:{text:""}};
  let text = {d:"", size:0, h:0, text:""}, part = null;
  if(font && S.text.trim()){
    if(S.pos === "front"){
      const hh = p.Hf - p.t;
      text = layoutText(font, S.text, [p.W / 2, hh / 2, p.W - 2 * p.t - 10, Math.min(hh * .5, 16), 14]); part = "front";
    }else if(S.pos === "bottom"){
      text = layoutText(font, S.text, [p.W / 2, p.D / 2, p.W - 2 * p.t - 12, Math.min(p.D * .22, 18), 16]); part = "bottom";
    }else{
      const opts = S.pos === "lidb" ? [art.band, art.band2].filter(Boolean).map(r => layoutText(font, S.text, rectBox(r, .62, 12))) : [];
      if(!opts.length) opts.push(layoutText(font, S.text, rectBox(art.center, .5, 16)));
      text = opts.reduce((a, b) => b.size > a.size * 1.15 ? b : a);
      part = "lid";
    }
    if(part) eng[part].text = text.d;
  }
  return {p, parts, A, eng, text, part};
}

/* ---------- laser SVG / plan ---------- */
function layout(M){
  const {p, parts} = M, g = 5, items = [];
  let y = g;
  const row = list => { let x = g, h = 0; list.forEach(([k, name]) => { const pt = parts[k]; items.push({k, name, x, y, pt}); x += pt.w + g; h = Math.max(h, pt.h); }); y += h + g; return x; };
  const w = Math.max(row([["bottom", "bottom"], ["lid", "lid"]]), row([["front", "front"], ["back", "back"]]), row([["side", "side-left"], ["side", "side-right"]]));
  return {items, w:f2(w), h:f2(y), p};
}
function partSVG(it, M, style){
  const {pt, k} = it, cut = [polyD(pt.pts)];
  if(pt.hole) cut.push(polyD(circ(pt.hole[0], pt.hole[1], pt.hole[2], 72)));
  const e = M.eng[k] || {}, en = [];
  const tf = `transform="translate(${f2(it.x)} ${f2(it.y)})"`;
  if(e.pat) en.push(`<path fill-rule="evenodd" d="${e.pat}"/>`);
  if(e.text) en.push(`<path d="${e.text}"/>`);
  if(style === "laser")
    return (en.length ? `<g ${tf} fill="#0000FF" stroke="none">${en.join("")}</g>\n` : "") +
           `<g ${tf} fill="none" stroke="#FF0000" stroke-width="0.1"><path d="${cut.join("")}"/></g>\n`;
  return `<g ${tf}><path d="${cut.join("")}" fill="#ead7b5" fill-rule="evenodd" stroke="#a8402a" stroke-width="${style.sw}"/>` +
         (en.length ? `<g fill="#4a2c16">${en.join("")}</g>` : "") + `</g>`;
}
function laserSVG(M){
  const L = layout(M), p = M.p;
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
`<svg xmlns="http://www.w3.org/2000/svg" width="${L.w}mm" height="${L.h}mm" viewBox="0 0 ${L.w} ${L.h}">\n` +
`<!-- Karlo_design box ${p.W}x${p.D}x${p.H} mm (outside), plywood ${p.t} mm, wood ${S.wood}, pattern ${S.pat}, text "${(M.text.text || "").replace(/--/g, "- -")}" on ${M.part || "-"}, font ${FONTS[S.font].name}.\n` +
`     Blue fill = engrave, red 0.1 mm = cut. No kerf compensation. Hinge: ${p.wp} x ${p.t} mm tongues on the back corners of the lid turn in ${f2(p.rh * 2)} mm holes.\n` +
`     Parts: bottom, lid, front, back, 2 identical sides (turn one over). Bottom text: engraved face goes outside. -->\n` +
L.items.map(it => partSVG(it, M, "laser")).join("") + `</svg>\n`;
}
function planSVG(M){
  const L = layout(M), sw = f2(Math.max(L.w, L.h) / 500);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.w} ${L.h}" role="img">` + L.items.map(it => partSVG(it, M, {sw})).join("") + `</svg>`;
}

/* ---------- 3D preview ---------- */
const AX = [.92, .2], AY = [.52, -.36];
const proj = (X, Y, Z) => [X * AX[0] + Y * AY[0], X * AX[1] + Y * AY[1] - Z];
function render(cv, M, img){
  const ctx = cv.getContext("2d"), CW = cv.width, CH = cv.height, {p, parts, eng} = M, {t, c, W, D, H, m, Hf, Hb, Wl, Dl} = p;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, CW, CH);
  const pts = []; [0, W].forEach(x => [0, D].forEach(y => [0, H].forEach(z => pts.push(proj(x, y, z)))));
  const bx0 = Math.min(...pts.map(q => q[0])), bx1 = Math.max(...pts.map(q => q[0])), by0 = Math.min(...pts.map(q => q[1])), by1 = Math.max(...pts.map(q => q[1]));
  const k = Math.min(CW * .8 / (bx1 - bx0), CH * .74 / (by1 - by0));
  const ox = (CW - (bx1 - bx0) * k) / 2 - bx0 * k, oy = (CH - (by1 - by0) * k) / 2 - by0 * k + CH * .02;
  const face = (O, U, V) => { const o = proj(...O); ctx.setTransform(k * U[0], k * U[1], k * V[0], k * V[1], ox + k * o[0], oy + k * o[1]); };
  const walnut = S.wood === "walnut";
  const pat = img ? ctx.createPattern(img, "repeat") : null;
  if(pat && pat.setTransform) pat.setTransform(new DOMMatrix().scale(.11));
  const GRAIN = walnut ? "#3a2416" : "#b8885a", BASE = walnut ? "#5b3b28" : "#dcc39a";
  const wood = (path, shade, rule) => {
    ctx.fillStyle = BASE; ctx.fill(path, rule);
    if(pat){ ctx.fillStyle = pat; ctx.fill(path, rule); }
    if(walnut){ ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#93705a"; ctx.fill(path, rule); ctx.restore(); }
    if(shade){ ctx.fillStyle = shade; ctx.fill(path, rule); }
  };
  const edge = (x, y, w, h, light) => { ctx.fillStyle = light ? (walnut ? "#4a2e1d" : "#8a5d36") : GRAIN; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = walnut ? "rgba(0,0,0,.35)" : "rgba(60,30,10,.35)"; ctx.fillRect(x, y, w, h); };
  const burn = (d, rule) => {
    if(!d) return; const tp = new Path2D(d);
    ctx.save(); ctx.shadowColor = walnut ? "rgba(0,0,0,.55)" : "rgba(110,55,15,.5)"; ctx.shadowBlur = .7 * k;
    ctx.fillStyle = walnut ? "rgba(10,4,1,.95)" : "rgba(58,28,8,.86)"; ctx.fill(tp, rule); ctx.restore();
    if(walnut){ ctx.save(); ctx.translate(0, .12); ctx.globalCompositeOperation = "source-atop"; ctx.strokeStyle = "rgba(255,225,185,.22)"; ctx.lineWidth = .14; ctx.stroke(tp); ctx.restore(); }
    ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = walnut ? "rgba(40,20,10,.5)" : "rgba(90,50,20,.3)"; ctx.fill(tp, rule); ctx.restore();
  };
  const outline = (P, w) => { ctx.strokeStyle = walnut ? "rgba(12,5,2,.55)" : "rgba(80,40,12,.5)"; ctx.lineWidth = w / k; ctx.stroke(P); };

  /* floor shadow */
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const fl = [proj(0, 0, 0), proj(W, 0, 0), proj(W, D, 0), proj(0, D, 0)].map(q => [ox + k * q[0], oy + k * q[1]]);
  ctx.shadowColor = "rgba(0,0,0,.75)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10; ctx.fillStyle = "rgba(0,0,0,.6)";
  ctx.beginPath(); fl.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.restore();

  /* left wall: top edge and inner face above the lid */
  face([0, 0, H], AX, AY); edge(0, 0, t, D, true);
  face([t, 0, H], AY, [0, 1]); { const P = new Path2D(); P.rect(0, 0, D, m); wood(P, "rgba(20,10,4,.42)"); }

  /* lid (top), V = 0 at the back */
  face([c, Dl, H - m], AX, [-AY[0], -AY[1]]);
  { const P = new Path2D(); P.rect(t, 0, Wl - 2 * t, Dl); wood(P, "rgba(255,240,215,.04)"); ctx.save(); ctx.clip(P);
    burn(eng.lid.pat, "evenodd"); burn(eng.lid.text);
    const g = ctx.createLinearGradient(t, 0, t + m * 2.5, 0); g.addColorStop(0, "rgba(0,0,0,.35)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(t, 0, m * 2.5, Dl);
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(t, 0, Wl - 2 * t, .5); ctx.restore(); outline(P, 1); }

  /* front plane (Y = 0): x = X, y = down from the top */
  face([0, 0, H], AX, [0, 1]);
  edge(0, 0, t, H); edge(W - t, 0, t, H); edge(0, H - t, W, t); edge(t + c, m, Wl - 2 * t, t, true);
  ctx.translate(0, H - Hf);
  { const P = new Path2D(polyD(parts.front.pts)); wood(P, "rgba(0,0,0,.08)"); burn(eng.front.text); outline(P, 1); }

  /* right wall: top edge, then the outside face with the hinge */
  face([W - t, 0, H], AX, AY); edge(0, 0, t, D, true);
  face([W, 0, H], AY, [0, 1]);
  edge(0, H - Hf, t, Hf); edge(D - t, H - Hb, t, Hb); edge(0, H - t, D, t);
  { const P = new Path2D(polyD(parts.side.pts)); wood(P, "rgba(15,7,2,.3)"); outline(P, 1);
    const [hx, hy, hr] = parts.side.hole;
    ctx.fillStyle = "rgba(8,4,2,.92)"; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
    edge(hx - p.wp / 2, hy - t / 2, p.wp, t, true); }
}

/* ---------- UI ---------- */
const stage = $("#bxStage"), cv = $("#bxCanvas"), plan = $("#bxPlan"), sizeEl = $("#bxSize"), loadEl = $("#bxLoad");
let current = null, raf = 0, view = "3d";

function icon(key){
  const A = {x0:6, y0:6, x1:54, y1:54}, art = lidArt(key, A);
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="1.5" y="1.5" width="57" height="57" rx="2"/>` +
         (art.polys.length ? `<path fill-rule="evenodd" d="${art.polys.map(polyD).join("")}"/>` : "") + `</svg>`;
}
function buildOptions(){
  const radio = (name, v, cur) => `<input type="radio" name="${name}" value="${v}"${v === cur ? " checked" : ""}>`;
  $("#bxForms").innerHTML = [["sq", "M8 8H40V40H8Z"], ["rect", "M2 13H46V35H2Z"]].map(([k, d]) =>
    `<label class="kc-opt">${radio("form", k, S.form)}<span class="box"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg><span data-i18n="f_${k}"></span></span></label>`).join("");
  $("#bxPly").innerHTML = [2, 3].map(v =>
    `<label class="kc-opt bx-ply">${radio("t", String(v), String(S.t))}<span class="box"><i style="height:${v * 3}px"></i><span data-i18n="ply${v}"></span></span></label>`).join("");
  $("#bxWoods").innerHTML = Object.keys(WOODS).map(k =>
    `<label class="kc-opt kc-wood">${radio("wood", k, S.wood)}<span class="box"><i class="sw sw-${k}"></i><span data-i18n="w_${k}"></span></span></label>`).join("");
  $("#bxPats").innerHTML = PATTERNS.map(k =>
    `<label class="kc-opt bx-pat">${radio("pat", k, S.pat)}<span class="box">${icon(k)}<span data-i18n="p_${k}"></span></span></label>`).join("");
  $("#bxPos").innerHTML = POS.map(k =>
    `<label class="kc-opt bx-pos">${radio("pos", k, S.pos)}<span class="box"><span data-i18n="pos_${k}"></span></span></label>`).join("");
  $("#bxFonts").innerHTML = Object.keys(FONTS).map(k =>
    `<label class="kc-opt kc-font">${radio("font", k, S.font)}<span class="box"><b style="font-family:'${FONTS[k].css}'">Karlo Абв</b><span data-i18n="f_${k}"></span></span></label>`).join("");
}

function fitCanvas(){
  const r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if(w && h && (cv.width !== w || cv.height !== h)){ cv.width = w; cv.height = h; }
}

async function update(){
  let font = null;
  try{ font = await loadFont(S.font); }catch(e){ font = null; }
  const img = await loadImg(WOODS[S.wood].img);
  loadEl.hidden = true;
  const M = model(font);
  current = {M, img};
  if(view === "3d"){ fitCanvas(); render(cv, M, img); } else plan.innerHTML = planSVG(M);
  sizeEl.textContent = `${S.W} × ${S.D} × ${S.H} mm`;
  const p = M.p;
  $("#bxInner").textContent = `${f2(p.W - 2 * p.t)} × ${f2(p.D - 2 * p.t)} × ${f2(p.Hf - p.t)} mm`;
  const info = $("#bxTextInfo");
  if(M.text.d){
    const h = M.text.h.toFixed(1).replace(".", KD.lang === "en" ? "." : ",");
    info.innerHTML = `${KD.esc(KD.t("letters"))}: <b>${h} mm</b>` + (M.text.h < 2.8 ? `<em>${KD.esc(KD.t("small"))}</em>` : "") +
      (M.part === "bottom" ? `<span>${KD.esc(KD.t("bot_note"))}</span>` : "");
  }else info.textContent = "";
  summary();
}
const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };

function describe(lang){
  const t = k => (T[lang] || T.en)[k];
  return `${t("box")} ${S.W}×${S.D}×${S.H} mm · ${t("b_ply").toLowerCase()} ${S.t} mm · ${t("w_" + S.wood)} · ${t("p_" + S.pat)}` +
    (S.text.trim() ? ` · «${S.text.trim()}» (${t("pos_" + S.pos)}, ${t("f_" + S.font)})` : ` · ${t("no_text")}`);
}
function summary(){
  const el = $("#bxSum"); if(!el) return;
  el.innerHTML = `<b>${S.text.trim() ? "«" + KD.esc(S.text.trim()) + "»" : KD.esc(KD.t("box"))}</b><span>${KD.esc(describe(KD.lang))}</span>`;
}

function pngData(){
  const c = document.createElement("canvas"); c.width = 1200; c.height = 1000;
  const x = c.getContext("2d"), g = x.createRadialGradient(600, 300, 50, 600, 500, 900);
  g.addColorStop(0, "#2a231c"); g.addColorStop(1, "#0d0b09"); x.fillStyle = g; x.fillRect(0, 0, 1200, 1000);
  const tmp = document.createElement("canvas"); tmp.width = 1200; tmp.height = 1000;
  render(tmp, current.M, current.img); x.drawImage(tmp, 0, 0);
  return c.toDataURL("image/png");
}

/* size inputs */
const inputs = {W:$("#bxW"), D:$("#bxD"), H:$("#bxH")};
function syncInputs(){
  Object.keys(inputs).forEach(k => { inputs[k].value = S[k]; });
  inputs.D.disabled = S.form === "sq";
  inputs.D.closest("label").classList.toggle("off", S.form === "sq");
}
Object.keys(inputs).forEach(k => {
  const el = inputs[k], [a, b] = LIM[k];
  el.min = a; el.max = b;
  el.addEventListener("input", () => {
    const v = Math.round(parseFloat(el.value));
    if(v >= a && v <= b){ S[k] = v; if(S.form === "sq" && k === "W"){ S.D = v; inputs.D.value = v; } schedule(); }
  });
  el.addEventListener("change", () => {
    const v = clamp(Math.round(parseFloat(el.value) || S[k]), a, b);
    S[k] = v; if(S.form === "sq" && k === "W") S.D = v; syncInputs(); schedule();
  });
});

/* ---------- order form ---------- */
const form = $("#kcForm"), err = $("#kcErr");
const val = n => (form.elements[n].value || "").trim();
let countryTouched = false;
const waLink = () => "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(KD.t("wa_msg") + "\n" + describe(KD.lang));
const fail = (msg, field) => { err.innerHTML = msg; if(field) field.focus(); };

form.addEventListener("submit", async e => {
  e.preventDefault();
  err.textContent = "";
  for(const n of ["name", "phone", "email", "street", "zip", "city", "country"]){
    if(!val(n)){ fail(KD.t("e_req"), form.elements[n]); return; }
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email"))){ fail(KD.t("e_email"), form.elements.email); return; }
  if(!form.elements.consent.checked){ fail(KD.t("e_consent"), form.elements.consent); return; }
  if(!current) return;
  if(val("website")){ done(""); return; }

  const btn = $("#kcSend"), label = $("span", btn);
  btn.disabled = true; label.textContent = KD.t("o_sending");
  const client = val("comment");
  const payload = {
    name:val("name"), phone:val("phone"), email:val("email"),
    street:val("street"), zip:val("zip"), city:val("city"), country:val("country"),
    qty:Math.max(1, Math.min(500, parseInt(val("qty"), 10) || 1)),
    comment:describe("ru") + (client ? "\n— " + client : ""),
    shape:"box", shape_name:T.ru.box + " " + (S.form === "sq" ? T.ru.f_sq : T.ru.f_rect).toLowerCase(),
    font:S.font, font_name:FONTS[S.font].name, wood:S.wood, wood_name:KD.t("w_" + S.wood),
    line1:KD.t("ord_l1").slice(0, 14), line2:`${S.W}×${S.D}×${S.H} mm`.slice(0, 14), size_mm:`${S.W}x${S.D}x${S.H}`,
    box:{w:S.W, d:S.D, h:S.H, ply:S.t, pattern:S.pat, text:S.text.trim(), position:S.pos},
    svg:laserSVG(current.M), png:pngData(), lang:KD.lang, page:location.href, website:""
  };
  try{
    const r = await fetch(ORDER_ENDPOINT, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(payload)});
    const j = await r.json();
    if(!j.ok) throw new Error(j.error || "error");
    done(j.order || "");
  }catch(ex){
    fail(KD.esc(KD.t("e_net")) + ` <a class="lnk" href="${waLink()}" target="_blank" rel="noopener">${KD.esc(KD.t("wa_send"))} →</a>`);
  }finally{
    btn.disabled = false; label.textContent = KD.t("o_send");
  }
});
function done(num){
  $("#kcNum").textContent = num; $("#kcNumRow").hidden = !num;
  form.hidden = true; $("#kcDone").hidden = false;
  $("#kcDone").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth", block:"center"});
}
$("#kcAgain").addEventListener("click", () => {
  form.reset(); countryTouched = false; form.elements.country.value = KD.t("country_def");
  form.hidden = false; $("#kcDone").hidden = true;
  $("#build").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth"});
});
form.elements.country.addEventListener("input", () => { countryTouched = true; });

/* ---------- wire up ---------- */
buildOptions(); syncInputs();
document.addEventListener("change", e => {
  const t = e.target;
  if(t.name === "form"){ S.form = t.value; if(S.form === "sq") S.D = S.W; else if(S.D === S.W) S.D = Math.max(LIM.D[0], Math.round(S.W * .6)); syncInputs(); schedule(); }
  else if(t.name === "t"){ S.t = +t.value; schedule(); }
  else if(["wood", "pat", "pos", "font"].includes(t.name)){ S[t.name] = t.value; schedule(); }
});
const txt = $("#bxText"), cnt = $("#bxCnt");
txt.value = S.text; cnt.textContent = S.text.length + "/" + MAX_CHARS;
txt.addEventListener("input", () => { S.text = txt.value; cnt.textContent = txt.value.length + "/" + MAX_CHARS; schedule(); });
document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => {
  view = b.dataset.view;
  document.querySelectorAll("[data-view]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  stage.classList.toggle("plan", view === "plan"); cv.hidden = view === "plan"; plan.hidden = view !== "plan"; schedule();
}));
if("ResizeObserver" in window) new ResizeObserver(() => { if(view === "3d") schedule(); }).observe(stage); else addEventListener("resize", schedule);
KD.onLang(() => { if(!countryTouched) form.elements.country.value = KD.t("country_def"); schedule(); });
KD.page(T);
update();
setTimeout(() => Object.keys(FONTS).forEach(k => loadFont(k).catch(() => {})), 1200);

/* for testing from the console */
window.BX = {svg:() => current && laserSVG(current.M), plan:() => current && planSVG(current.M), png:() => current && pngData(),
  state:S, model:() => current && current.M, params, buildParts, lidArt, PATTERNS, CORNER, FULL, set:(o) => { Object.assign(S, o); syncInputs(); return update(); }};
})();
