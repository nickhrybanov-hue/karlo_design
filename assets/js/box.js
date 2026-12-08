/* Karlo_design — box builder (box.html).
   Parametric plywood box with finger joints and a hinged lid: the lid has two square pins that turn
   in round holes in the side walls. Live 3D preview, laser-ready SVG of all six parts (mm),
   lid patterns, engraved text (converted to curves with opentype.js) and the order form. */
(() => {
"use strict";

/* ===== Google Apps Script web app URL (same as the keychain builder) ===== */
const ORDER_ENDPOINT = "https://script.google.com/macros/s/AKfycbxRxy6rg3FuSNiE-lkOuybJczjOaHNdUdxenjx7NTnuYr3cEXYwpQUIsiIVgT-pBc8/exec";

const PHONE = "358415778406";
const MAX_CHARS = 40;
const LIM = {W:[40, 400], D:[40, 400], H:[25, 150]};
const $ = (s, r = document) => r.querySelector(s);

/* ---------- texts ---------- */
const T = {
en:{fc_lid:"Lid",fc_top:"Top",fc_front:"Front",fc_dr:"Top drawer",fc_back:"Back",fc_left:"Left",fc_right:"Right",fc_bottom:"Bottom",nv_rm:"Remove from here",nv_hint:"Tap any wall — you can choose several",nv_none:"Tap a wall of the box — the text appears on it",nv_t:"Text on",b_pos:"Where to engrave",pos_hint:"Tap the walls on the 3D model or here — the text can go on several. The dots choose its place on the highlighted wall.",ed_open:"Editor",ed_t:"Editor",ed_done:"Done",ed_hide:"Hide the panel",ed_show:"Show the panel",ed_rot:"Turn the phone sideways — the box on the left, the tools on the right",pos_lid:"Lid",pos_top:"Top",an_tl:"top left",an_tc:"top centre",an_tr:"top right",an_ml:"middle left",an_mc:"centre",an_mr:"middle right",an_bl:"bottom left",an_bc:"bottom centre",an_br:"bottom right",nv_close:"Close",tb_handle:"Handle",b_handle:"Handle",h_note:"The handle is a separate plywood piece: its two tabs press tightly into slots in the lid (or in the front of every drawer), no glue. Without a handle the drawers keep the round finger pull.",h_none:"No handle",h_arch:"Arch",h_bracket:"Bracket",h_gothic:"Gothic",h_wave:"Wave",h_deco:"Art deco",h_saddle:"Saddle",h_cloud:"Cloud",h_knob:"Half-moon",h_crown:"Crown",h_leaf:"Leaf",tb_shape:"Shape",tb_size:"Size",tb_mat:"Material",tb_in:"Inside",tb_pat:"Pattern",tb_text:"Text",tb_prev:"Back",tb_next:"Next",tb_tip:"More about it",as_t:"How should we send it?",as_kit:"I'll assemble it",as_kit_d:"A kit of laser-cut parts with a printed guide. Goes together without glue — the joints are tight.",as_ready:"Assembled",as_ready_d:"We assemble and check it, and send you the finished box.",as_view:"See the assembly guide",e_asm:"Please choose: a kit to assemble yourself or assembled.",as_kit_s:"kit of parts, client assembles (+ guide)",as_ready_s:"assembled",g_lid:"Tap the lid",g_dr:"Tap a drawer",g_rot:"Drag to turn",g_open:"Open",g_close:"Close",b_type:"Type",ty_lid:"Hinged lid",ty_chest:"With drawers",b_dr:"Drawers",dr2:"2 drawers",dr3:"3 drawers",dr_note:"The drawers pull out to the front and slide on thin 3 mm rails. Everything goes together with tight finger joints and slots — no glue or screws needed.",min_h:"For {n} drawers the height starts at {h} mm.",b_div:"Dividers",dv_v:"Vertical",dv_vs:"front to back",dv_h:"Horizontal",dv_hs:"left to right",dv_hint:"Drag the dividers with your finger in the «Inside» view, or type the size of each compartment.",cmp_w:"Compartments across, mm",cmp_d:"Compartments front to back, mm",v_in:"Inside",in_front:"front",dv_none:"Add dividers to plan the inside",pos_tb:"Top, bottom",pos_tc:"Top, centre",pos_dr:"Top drawer",b_pat_top:"Pattern on top",inner_dr:"Inside a drawer",chest:"Chest of drawers",ord_ch:"Chest",kick:"Karlo Production · Box builder",h1:"Create your own <em>box</em>",
 lead:"Choose a box with a hinged lid or a chest with drawers, set the size, dividers and a pattern, add your words. We cut and engrave it with a laser in Tampere and send it to you.",
 n_build:"Builder",n_order:"Order",
 b_form:"Shape",f_sq:"Square",f_rect:"Rectangular",
 b_size:"Size, mm (outside)",s_w:"Width",s_d:"Depth",s_h:"Height",s_note:"Width and depth 40–280 mm, height 25–150 mm. Up to 290 × 400 mm as a special order.",inner:"Inside",
 b_ply:"Plywood",ply2:"2 mm · light",ply3:"3 mm · sturdy",
 b_wood:"Wood",w_birch:"Light birch",w_walnut:"Dark walnut",
 b_pat:"Lid pattern",p_none:"No pattern",p_frame:"Frame",p_frame2:"Double frame",p_arch:"Arch",p_lace:"Lace",p_deco:"Art deco",p_sun:"Sun rays",
 p_swirl:"Swirls",p_flower:"Flowers",p_laurel:"Laurel",p_snow:"Snowflakes",p_hearts:"Hearts",p_geo:"Geometry",
 b_text:"Text (optional)",t_ph:"e.g. For Anna with love",t_hint:"Up to 40 characters. The text shrinks automatically to fit.",
 pos_lidb:"Lid, bottom",pos_lidc:"Lid, centre",pos_front:"Front wall",pos_bottom:"Bottom",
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
 pr_mat:"Plywood sheets 300×300 mm",pr_add:"Material",pr_note:"Material: +2 € for each 300 × 300 mm sheet the parts take. We confirm the final price before payment.",pr_spec:"Special order: bigger than 280 × 280 mm (up to 290 × 400 mm). We calculate the price separately.",pr_specs:"Special order",
 e_req:"Please fill in this field.",e_email:"Please check your e-mail address.",
 e_consent:"Please confirm consent to data processing.",e_net:"Could not send the order. Please try again or write to us on WhatsApp: +358 41 577 8406.",
 wa_send:"Send via WhatsApp",wa_msg:"Hello! I would like to order a box.",ord_l1:"Box",box:"Box",no_text:"no text"},
fi:{fc_lid:"Kansi",fc_top:"Kansilevy",fc_front:"Etuseinä",fc_dr:"Ylin laatikko",fc_back:"Takaseinä",fc_left:"Vasen",fc_right:"Oikea",fc_bottom:"Pohja",nv_rm:"Poista tästä",nv_hint:"Napauta mitä tahansa seinää — voit valita useita",nv_none:"Napauta rasian seinää — teksti ilmestyy siihen",nv_t:"Teksti",b_pos:"Kaiverruksen paikka",pos_hint:"Napauta seiniä 3D-mallissa tai tässä — tekstin voi laittaa useaan kohtaan. Pisteillä valitset paikan korostetulla seinällä.",ed_open:"Editori",ed_t:"Editori",ed_done:"Valmis",ed_hide:"Piilota paneeli",ed_show:"Näytä paneeli",ed_rot:"Käännä puhelin vaakaan — rasia vasemmalla, työkalut oikealla",pos_lid:"Kansi",pos_top:"Kansilevy",an_tl:"ylhäällä vasemmalla",an_tc:"ylhäällä keskellä",an_tr:"ylhäällä oikealla",an_ml:"keskellä vasemmalla",an_mc:"keskellä",an_mr:"keskellä oikealla",an_bl:"alhaalla vasemmalla",an_bc:"alhaalla keskellä",an_br:"alhaalla oikealla",nv_close:"Sulje",tb_handle:"Kahva",b_handle:"Kahva",h_note:"Kahva on erillinen vaneriosa: sen kaksi tappia painetaan tiukasti kannen (tai jokaisen laatikon etuseinän) uriin, ilman liimaa. Ilman kahvaa laatikoissa on pyöreä sormiote.",h_none:"Ei kahvaa",h_arch:"Kaari",h_bracket:"Sanka",h_gothic:"Goottilainen",h_wave:"Aalto",h_deco:"Art deco",h_saddle:"Satula",h_cloud:"Pilvi",h_knob:"Puolikuu",h_crown:"Kruunu",h_leaf:"Lehti",tb_shape:"Muoto",tb_size:"Koko",tb_mat:"Materiaali",tb_in:"Sisältä",tb_pat:"Kuvio",tb_text:"Teksti",tb_prev:"Takaisin",tb_next:"Seuraava",tb_tip:"Lisätietoa",as_t:"Miten lähetämme?",as_kit:"Kokoan itse",as_kit_d:"Sarja valmiiksi leikattuja osia ja painettu ohje. Kootaan ilman liimaa — liitokset ovat tiukat.",as_ready:"Koottuna",as_ready_d:"Kokoamme ja tarkistamme sen ja lähetämme valmiin rasian.",as_view:"Katso kokoamisohje",e_asm:"Valitse: kokoatko itse vai koottuna.",as_kit_s:"osasarja, asiakas kokoaa (+ ohje)",as_ready_s:"koottuna",g_lid:"Napauta kantta",g_dr:"Napauta laatikkoa",g_rot:"Pyöritä vetämällä",g_open:"Avaa",g_close:"Sulje",b_type:"Tyyppi",ty_lid:"Saranakansi",ty_chest:"Laatikoilla",b_dr:"Laatikot",dr2:"2 laatikkoa",dr3:"3 laatikkoa",dr_note:"Laatikot vedetään eteenpäin ja ne liukuvat ohuilla 3 mm kiskoilla. Kaikki kootaan tiukoilla sormiliitoksilla ja urilla — ei liimaa eikä ruuveja.",min_h:"{n} laatikolle korkeus on vähintään {h} mm.",b_div:"Väliseinät",dv_v:"Pystysuuntaiset",dv_vs:"edestä taakse",dv_h:"Vaakasuuntaiset",dv_hs:"vasemmalta oikealle",dv_hint:"Siirrä väliseiniä sormella «Sisältä»-näkymässä tai kirjoita lokeroiden koot.",cmp_w:"Lokerot leveyssuunnassa, mm",cmp_d:"Lokerot syvyyssuunnassa, mm",v_in:"Sisältä",in_front:"edessä",dv_none:"Lisää väliseiniä suunnitellaksesi sisätilan",pos_tb:"Kansi, alhaalla",pos_tc:"Kansi, keskellä",pos_dr:"Ylin laatikko",b_pat_top:"Kuvio päällä",inner_dr:"Laatikon sisämitat",chest:"Laatikosto",ord_ch:"Laatikosto",kick:"Karlo Production · Rasian suunnittelu",h1:"Suunnittele oma <em>rasia</em>",
 lead:"Valitse saranakantinen rasia tai laatikosto, aseta koko, väliseinät ja kuvio ja lisää omat sanasi. Leikkaamme ja kaiverramme sen laserilla Tampereella ja lähetämme sen sinulle.",
 n_build:"Suunnittelu",n_order:"Tilaus",
 b_form:"Muoto",f_sq:"Neliö",f_rect:"Suorakulmio",
 b_size:"Koko, mm (ulkomitat)",s_w:"Leveys",s_d:"Syvyys",s_h:"Korkeus",s_note:"Leveys ja syvyys 40–280 mm, korkeus 25–150 mm. Erikoistilauksena enintään 290 × 400 mm.",inner:"Sisämitat",
 b_ply:"Vaneri",ply2:"2 mm · kevyt",ply3:"3 mm · tukeva",
 b_wood:"Puu",w_birch:"Vaalea koivu",w_walnut:"Tumma pähkinä",
 b_pat:"Kannen kuvio",p_none:"Ei kuviota",p_frame:"Kehys",p_frame2:"Kaksoiskehys",p_arch:"Kaari",p_lace:"Pitsi",p_deco:"Art deco",p_sun:"Auringonsäteet",
 p_swirl:"Kiehkurat",p_flower:"Kukat",p_laurel:"Laakeri",p_snow:"Lumihiutaleet",p_hearts:"Sydämet",p_geo:"Geometria",
 b_text:"Teksti (valinnainen)",t_ph:"esim. Annalle rakkaudella",t_hint:"Enintään 40 merkkiä. Teksti pienenee automaattisesti mahtuakseen.",
 pos_lidb:"Kansi, alhaalla",pos_lidc:"Kansi, keskellä",pos_front:"Etuseinä",pos_bottom:"Pohja",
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
 pr_mat:"Vanerilevyjä 300×300 mm",pr_add:"Materiaali",pr_note:"Materiaali: +2 € jokaisesta 300 × 300 mm levystä, jonka osat vievät. Vahvistamme lopullisen hinnan ennen maksua.",pr_spec:"Erikoistilaus: yli 280 × 280 mm (enintään 290 × 400 mm). Laskemme hinnan erikseen.",pr_specs:"Erikoistilaus",
 e_req:"Täytä tämä kenttä.",e_email:"Tarkista sähköpostiosoite.",
 e_consent:"Vahvista suostumus tietojen käsittelyyn.",e_net:"Tilauksen lähetys epäonnistui. Yritä uudelleen tai kirjoita meille WhatsAppissa: +358 41 577 8406.",
 wa_send:"Lähetä WhatsAppissa",wa_msg:"Hei! Haluaisin tilata rasian.",ord_l1:"Rasia",box:"Rasia",no_text:"ei tekstiä"},
ru:{fc_lid:"Крышка",fc_top:"Верх",fc_front:"Передняя",fc_dr:"Верхний ящик",fc_back:"Задняя",fc_left:"Левая",fc_right:"Правая",fc_bottom:"Дно",nv_rm:"Убрать отсюда",nv_hint:"Нажми на любую стенку — можно на несколько",nv_none:"Нажми на стенку коробочки — на ней появится надпись",nv_t:"Надпись",b_pos:"Где разместить",pos_hint:"Нажимай на стенки на 3D-модели или здесь — надпись можно поставить на несколько. Точки выбирают её место на подсвеченной стенке.",ed_open:"Редактор",ed_t:"Редактор",ed_done:"Готово",ed_hide:"Скрыть панель",ed_show:"Показать панель",ed_rot:"Поверни телефон горизонтально — слева изделие, справа инструменты",pos_lid:"Крышка",pos_top:"Верх",an_tl:"вверху слева",an_tc:"вверху по центру",an_tr:"вверху справа",an_ml:"посередине слева",an_mc:"по центру",an_mr:"посередине справа",an_bl:"внизу слева",an_bc:"внизу по центру",an_br:"внизу справа",nv_close:"Закрыть",tb_handle:"Ручка",b_handle:"Ручка",h_note:"Ручка — отдельная деталь из фанеры: два её шипа туго входят в прорези крышки (или передней стенки каждого ящика), без клея. Без ручки у ящиков остаётся полукруглая выемка для пальца.",h_none:"Без ручки",h_arch:"Арка",h_bracket:"Скоба",h_gothic:"Готика",h_wave:"Волна",h_deco:"Ар-деко",h_saddle:"Ладья",h_cloud:"Облачко",h_knob:"Полумесяц",h_crown:"Корона",h_leaf:"Лист",tb_shape:"Форма",tb_size:"Размер",tb_mat:"Материал",tb_in:"Внутри",tb_pat:"Узор",tb_text:"Надпись",tb_prev:"Назад",tb_next:"Далее",tb_tip:"Подробнее",as_t:"Как прислать?",as_kit:"Соберу сам",as_kit_d:"Набор готовых вырезанных деталей и печатная инструкция. Собирается без клея — детали садятся туго.",as_ready:"В сборе",as_ready_d:"Соберём и проверим сами, пришлём готовую коробочку.",as_view:"Посмотреть инструкцию по сборке",e_asm:"Выберите: соберёте сами или прислать в сборе.",as_kit_s:"набор деталей, соберёт сам (+ инструкция)",as_ready_s:"в сборе",g_lid:"Нажми на меня",g_dr:"Нажми на ящик",g_rot:"Крути пальцем",g_open:"Открыть",g_close:"Закрыть",b_type:"Тип",ty_lid:"С откидной крышкой",ty_chest:"С выдвижными ящиками",b_dr:"Ящики",dr2:"2 ящика",dr3:"3 ящика",dr_note:"Ящики выдвигаются вперёд и скользят по тонким направляющим 3 мм. Всё собирается на шипах и пазах с тугой посадкой — без клея и шурупов.",min_h:"Для {n} ящиков высота — от {h} мм.",b_div:"Перегородки",dv_v:"Вертикальные",dv_vs:"спереди назад",dv_h:"Горизонтальные",dv_hs:"слева направо",dv_hint:"Двигайте перегородки пальцем на схеме «Внутри» или впишите размер каждого отсека.",cmp_w:"Отсеки по ширине, мм",cmp_d:"Отсеки по глубине, мм",v_in:"Внутри",in_front:"перед",dv_none:"Добавьте перегородки, чтобы спланировать отсеки",pos_tb:"Верх, снизу",pos_tc:"Верх, по центру",pos_dr:"Верхний ящик",b_pat_top:"Узор сверху",inner_dr:"Ящик внутри",chest:"Шкатулка с ящиками",ord_ch:"Шкатулка",kick:"Karlo Production · Конструктор коробочек",h1:"Создай свою <em>коробочку</em>",
 lead:"Выберите коробочку с крышкой на петлях или шкатулку с ящиками, задайте размер, перегородки и узор, добавьте свои слова. Мы вырежем и выгравируем всё лазером в Тампере и отправим вам.",
 n_build:"Конструктор",n_order:"Заказ",
 b_form:"Форма",f_sq:"Квадратная",f_rect:"Прямоугольная",
 b_size:"Размер, мм (снаружи)",s_w:"Ширина",s_d:"Глубина",s_h:"Высота",s_note:"Ширина и глубина 40–280 мм, высота 25–150 мм. До 290 × 400 мм — спецзаказ.",inner:"Внутри",
 b_ply:"Фанера",ply2:"2 мм · лёгкая",ply3:"3 мм · прочная",
 b_wood:"Дерево",w_birch:"Светлая берёза",w_walnut:"Тёмный орех",
 b_pat:"Узор на крышке",p_none:"Без узора",p_frame:"Рамка",p_frame2:"Двойная рамка",p_arch:"Арка",p_lace:"Кружево",p_deco:"Ар-деко",p_sun:"Лучи",
 p_swirl:"Завитки",p_flower:"Цветы",p_laurel:"Лавр",p_snow:"Снежинки",p_hearts:"Сердечки",p_geo:"Геометрия",
 b_text:"Надпись (необязательно)",t_ph:"например: Для Анны с любовью",t_hint:"До 40 символов. Текст сам уменьшается, чтобы поместиться.",
 pos_lidb:"Крышка, снизу",pos_lidc:"Крышка, по центру",pos_front:"Передняя стенка",pos_bottom:"Дно",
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
 pr_mat:"Листов фанеры 300×300 мм",pr_add:"Материал",pr_note:"Материал: +2 € за каждый лист 300 × 300 мм, который занимают детали. Окончательную цену подтвердим перед оплатой.",pr_spec:"Спецзаказ: больше 280 × 280 мм (до 290 × 400 мм). Цену рассчитаем отдельно.",pr_specs:"Спецзаказ",
 e_req:"Заполните это поле.",e_email:"Проверьте адрес e-mail.",
 e_consent:"Подтвердите согласие на обработку данных.",e_net:"Не удалось отправить заказ. Попробуйте ещё раз или напишите нам в WhatsApp: +358 41 577 8406.",
 wa_send:"Отправить в WhatsApp",wa_msg:"Здравствуйте! Хочу заказать коробочку.",ord_l1:"Коробочка",box:"Коробочка",no_text:"без надписи"},
uk:{fc_lid:"Кришка",fc_top:"Верх",fc_front:"Передня",fc_dr:"Верхня шухляда",fc_back:"Задня",fc_left:"Ліва",fc_right:"Права",fc_bottom:"Дно",nv_rm:"Прибрати звідси",nv_hint:"Натисни на будь-яку стінку — можна на кілька",nv_none:"Натисни на стінку скриньки — на ній з'явиться напис",nv_t:"Напис",b_pos:"Де розмістити",pos_hint:"Натискай на стінки на 3D-моделі або тут — напис можна поставити на кілька. Точки обирають його місце на підсвіченій стінці.",ed_open:"Редактор",ed_t:"Редактор",ed_done:"Готово",ed_hide:"Сховати панель",ed_show:"Показати панель",ed_rot:"Поверни телефон горизонтально — ліворуч виріб, праворуч інструменти",pos_lid:"Кришка",pos_top:"Верх",an_tl:"угорі ліворуч",an_tc:"угорі по центру",an_tr:"угорі праворуч",an_ml:"посередині ліворуч",an_mc:"по центру",an_mr:"посередині праворуч",an_bl:"унизу ліворуч",an_bc:"унизу по центру",an_br:"унизу праворуч",nv_close:"Закрити",tb_handle:"Ручка",b_handle:"Ручка",h_note:"Ручка — окрема деталь із фанери: два її шипи туго входять у прорізи кришки (або передньої стінки кожної шухляди), без клею. Без ручки в шухляд лишається напівкругла виїмка для пальця.",h_none:"Без ручки",h_arch:"Арка",h_bracket:"Скоба",h_gothic:"Готика",h_wave:"Хвиля",h_deco:"Ар-деко",h_saddle:"Човник",h_cloud:"Хмаринка",h_knob:"Півмісяць",h_crown:"Корона",h_leaf:"Листок",tb_shape:"Форма",tb_size:"Розмір",tb_mat:"Матеріал",tb_in:"Усередині",tb_pat:"Візерунок",tb_text:"Напис",tb_prev:"Назад",tb_next:"Далі",tb_tip:"Докладніше",as_t:"Як надіслати?",as_kit:"Зберу сам",as_kit_d:"Набір готових вирізаних деталей і друкована інструкція. Складається без клею — деталі сідають туго.",as_ready:"У зборі",as_ready_d:"Складемо й перевіримо самі, надішлемо готову скриньку.",as_view:"Переглянути інструкцію зі складання",e_asm:"Оберіть: зберете самі чи надіслати в зборі.",as_kit_s:"набір деталей, складе сам (+ інструкція)",as_ready_s:"у зборі",g_lid:"Натисни на мене",g_dr:"Натисни на шухляду",g_rot:"Крути пальцем",g_open:"Відкрити",g_close:"Закрити",b_type:"Тип",ty_lid:"З відкидною кришкою",ty_chest:"З висувними шухлядами",b_dr:"Шухляди",dr2:"2 шухляди",dr3:"3 шухляди",dr_note:"Шухляди висуваються вперед і ковзають тонкими напрямними 3 мм. Усе збирається на шипах і пазах із тугою посадкою — без клею й шурупів.",min_h:"Для {n} шухляд висота — від {h} мм.",b_div:"Перегородки",dv_v:"Вертикальні",dv_vs:"спереду назад",dv_h:"Горизонтальні",dv_hs:"зліва направо",dv_hint:"Пересувайте перегородки пальцем на схемі «Усередині» або впишіть розмір кожного відсіку.",cmp_w:"Відсіки по ширині, мм",cmp_d:"Відсіки по глибині, мм",v_in:"Усередині",in_front:"перед",dv_none:"Додайте перегородки, щоб спланувати відсіки",pos_tb:"Верх, знизу",pos_tc:"Верх, по центру",pos_dr:"Верхня шухляда",b_pat_top:"Візерунок зверху",inner_dr:"Шухляда всередині",chest:"Скринька з шухлядами",ord_ch:"Скринька",kick:"Karlo Production · Конструктор скриньок",h1:"Створи свою <em>скриньку</em>",
 lead:"Оберіть скриньку з кришкою на петлях або з шухлядами, задайте розмір, перегородки й візерунок, додайте свої слова. Ми виріжемо й вигравіюємо все лазером у Тампере та надішлемо вам.",
 n_build:"Конструктор",n_order:"Замовлення",
 b_form:"Форма",f_sq:"Квадратна",f_rect:"Прямокутна",
 b_size:"Розмір, мм (зовні)",s_w:"Ширина",s_d:"Глибина",s_h:"Висота",s_note:"Ширина й глибина 40–280 мм, висота 25–150 мм. До 290 × 400 мм — спецзамовлення.",inner:"Усередині",
 b_ply:"Фанера",ply2:"2 мм · легка",ply3:"3 мм · міцна",
 b_wood:"Дерево",w_birch:"Світла береза",w_walnut:"Темний горіх",
 b_pat:"Візерунок на кришці",p_none:"Без візерунка",p_frame:"Рамка",p_frame2:"Подвійна рамка",p_arch:"Арка",p_lace:"Мереживо",p_deco:"Ар-деко",p_sun:"Промені",
 p_swirl:"Завитки",p_flower:"Квіти",p_laurel:"Лавр",p_snow:"Сніжинки",p_hearts:"Серця",p_geo:"Геометрія",
 b_text:"Напис (необов’язково)",t_ph:"наприклад: Для Анни з любов’ю",t_hint:"До 40 символів. Текст сам зменшується, щоб поміститися.",
 pos_lidb:"Кришка, знизу",pos_lidc:"Кришка, по центру",pos_front:"Передня стінка",pos_bottom:"Дно",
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
 pr_mat:"Аркушів фанери 300×300 мм",pr_add:"Матеріал",pr_note:"Матеріал: +2 € за кожен аркуш 300 × 300 мм, який займають деталі. Остаточну ціну підтвердимо перед оплатою.",pr_spec:"Спецзамовлення: більше 280 × 280 мм (до 290 × 400 мм). Ціну розрахуємо окремо.",pr_specs:"Спецзамовлення",
 e_req:"Заповніть це поле.",e_email:"Перевірте адресу e-mail.",
 e_consent:"Підтвердьте згоду на обробку даних.",e_net:"Не вдалося надіслати замовлення. Спробуйте ще раз або напишіть нам у WhatsApp: +358 41 577 8406.",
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


/* ---------- handles: a small plywood piece standing on the lid / the drawer front, two tabs pressed into slots ----------
   Profile in its own plane: x along the handle (0…L), y outwards from the panel (0…Hh); tabs go t deep into the panel.
   «Bridge» handles have an opening for the fingers between the arch and the panel; the others are solid with a grip hole. */
const HANDLES = ["none", "arch", "bracket", "gothic", "wave", "deco", "saddle", "cloud", "knob", "crown", "leaf"];
const se = (s, q) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * s - 1), q)), 1 / q);   /* superellipse bump, 0 at the ends */
const HSHAPE = {
  arch:   {o:s => se(s, 2), q:2},
  bracket:{o:s => se(s, 9), q:8},
  gothic: {o:s => Math.pow(1 - Math.abs(2 * s - 1), .62), q:1.25},
  wave:   {o:s => se(s, 6) * (.84 + .16 * Math.cos(6 * Math.PI * (s - .5))), q:3},
  deco:   {o:s => { const a = Math.abs(2 * s - 1); return (a < .34 ? 1 : a < .68 ? .8 : .6) * se(s, 14); }, q:6, stepped:true},
  saddle: {o:s => (.66 + .34 * Math.pow(2 * s - 1, 2)) * se(s, 10), q:6},
  cloud:  {o:s => Math.max(.82 * se((s - .02) / .56, 2), .82 * se((s - .42) / .56, 2), .98 * se((s - .22) / .56, 2)) , q:2.2},
  knob:   {o:s => se(s, 2), solid:"round"},
  crown:  {o:s => { const k = [[0, .55], [.18, .55], [.27, 1], [.38, .7], [.5, 1.05], [.62, .7], [.73, 1], [.82, .55], [1, .55]];
                    for(let i = 1; i < k.length; i++) if(s <= k[i][0]){ const [a, ya] = k[i - 1], [b, yb] = k[i]; return (ya + (yb - ya) * (s - a) / (b - a)) * se(s, 12); } return 0; }, solid:"oval"},
  leaf:   {o:s => se(s, 1.6) * (1 + .35 * Math.sin(Math.PI * (s - .15))) / 1.3, solid:"slot"}
};
function handlePart(style, L, Hh, t){
  const sh = HSHAPE[style], N = 48, b = clamp(Hh * .3, 3.2, 4.5), f = clamp(L * .2, 7, 11), tw = Math.max(4, f - 2.5);
  const lc = f / 2, rc = L - f / 2, tabs = [[lc - tw / 2, lc + tw / 2], [rc - tw / 2, rc + tw / 2]];
  const Y = y => Hh - y;                                     /* part coords: v down from the outer edge, tabs below v = Hh */
  const outer = []; for(let i = 1; i < N; i++){ const s = i / N; outer.push([s * L, Y(Hh * sh.o(s))]); }
  let pts, holes = [];
  if(sh.solid){
    /* left foot → over the top → right foot, base with two tabs back to the start */
    pts = [[0, Hh]].concat(outer, [[L, Hh], [tabs[1][1], Hh], [tabs[1][1], Hh + t], [tabs[1][0], Hh + t], [tabs[1][0], Hh],
                                  [tabs[0][1], Hh], [tabs[0][1], Hh + t], [tabs[0][0], Hh + t], [tabs[0][0], Hh]]);
    const cy = Hh * .42, r = Math.min(Hh * .26, L * .14);
    if(sh.solid === "round") holes.push(circ(L / 2, Y(cy), r, 36));
    if(sh.solid === "oval") holes.push(ell(L / 2, Y(cy * .9), Math.min(L * .22, r * 1.9), r * .8, 0, 40));
    if(sh.solid === "slot") holes.push(ell(L * .5, Y(cy), L * .26, Math.max(2.2, r * .62), -.12, 40));
  }else{
    /* bridge: feet [0, f] and [L - f, L]; under the arch an opening down to the panel */
    const inner = [], Li = L - 2 * f, Hi = Hh - b;
    for(let i = N - 1; i >= 1; i--){ const s = i / N, x = f + s * Li, so = x / L;
      const yi = Math.max(0, Math.min(Hi * (sh.stepped ? se(s, sh.q) * .62 : se(s, sh.q)), Hh * sh.o(so) - b)); inner.push([x, Y(yi)]); }
    pts = [[0, Hh]].concat(outer, [[L, Hh], [tabs[1][1], Hh], [tabs[1][1], Hh + t], [tabs[1][0], Hh + t], [tabs[1][0], Hh], [L - f, Hh]],
      inner, [[f, Hh], [tabs[0][1], Hh], [tabs[0][1], Hh + t], [tabs[0][0], Hh + t], [tabs[0][0], Hh]]);
  }
  pts = pts.filter((p, i, a) => { const q = a[(i + a.length - 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  return {w:L, h:Hh + t, pts, holes, tabs, Hh, style};
}
/* the outline of a handle for the option tiles */
function handleIcon(style){
  if(style === "none") return `<svg viewBox="0 0 60 36" aria-hidden="true"><path d="M8 26H52" stroke-dasharray="3 4"/><path d="M24 14l12 12M36 14L24 26"/></svg>`;
  const h = handlePart(style, 48, 15, 3), d = polyD(h.pts) + h.holes.map(polyD).join("");
  return `<svg viewBox="-6 -4 60 26" aria-hidden="true"><path d="M-4 15H52" class="hb"/><path fill-rule="evenodd" d="${d}"/></svg>`;
}

/* ---------- box geometry ---------- */
/* xTool S1 20 W: spot 0.08 × 0.06 mm; the cut in 3 mm plywood is wider than the spot (beam cone, burn). 0.12 mm is the
   workshop's measured value: every cut line is moved out by half of it, so tabs and slots keep their size and press in tight. */
const KERF = .12;
const MINC = 10;                                /* smallest compartment between dividers, mm */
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
  const hd = Hf - t - 2.5;                     /* dividers stay clear of the lid, also while it turns */
  const hdl = S.handle !== "none" ? handlePart(S.handle, clamp(W * .32, 28, 64), clamp(W * .1, 10, 15), t) : null;
  const hf = clamp(D * .06, 5, 9) + t / 2;      /* the handle stands this far from the front edge of the lid */
  return {type:"lid", t, c, W, D, H, wp, rh, m, za, ya, Wl, Dl, Lb, Hf, R, Hb, hd, hdl, hf};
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
/* a flat strip L × h (y down from its top edge): notches from the top / bottom [a, b, depth], tabs below the bottom edge [a, b] */
function strip(L, h, top, bot, tabs, tabD){
  const pts = [[0, 0]];
  top.slice().sort((p, q) => p[0] - q[0]).forEach(([a, b, d]) => pts.push([a, 0], [a, d], [b, d], [b, 0]));
  pts.push([L, 0], [L, h]);
  const ev = bot.map(([a, b, d]) => [a, b, h - d]).concat(tabs.map(([a, b]) => [a, b, h + tabD])).sort((p, q) => q[0] - p[0]);
  ev.forEach(([a, b, y]) => pts.push([b, h], [b, y], [a, y], [a, h]));
  pts.push([0, h]);
  return pts;
}
/* tab positions along a strip of length L that keep away from the crossing points xs */
function tabsFor(L, xs, tw, t){
  const keep = tw / 2 + t / 2 + 1.5, out = [];
  const cand = L > 160 ? [.18, .5, .82] : [.25, .75];
  cand.forEach(f => {
    for(const dx of [0, 1, -1, 2, -2, 3, -3]){
      const c = L * f + dx * (tw * .6 + t);
      if(c - tw / 2 < 3 || c + tw / 2 > L - 3) continue;
      if(xs.some(x => Math.abs(x - c) < keep)) continue;
      if(out.some(([a, b]) => Math.abs((a + b) / 2 - c) < tw * 1.5)) continue;
      out.push([c - tw / 2, c + tw / 2]); break;
    }
  });
  return out;
}

/* divider centres in mm from the inner wall, from the stored fractions (kept apart by at least MINC) */
function divPos(fr, Lin, t){
  const n = fr.length, out = fr.map(f => f * Lin);
  for(let i = 0; i < n; i++){ const lo = (i ? out[i - 1] + t : 0) + MINC + (i ? 0 : t / 2); out[i] = Math.max(out[i], lo); }
  for(let i = n - 1; i >= 0; i--){ const hi = (i < n - 1 ? out[i + 1] - t : Lin) - MINC - (i < n - 1 ? 0 : t / 2); out[i] = Math.min(out[i], hi); }
  return out.map(v => Math.round(v * 2) / 2);
}
const maxDiv = (Lin, t) => clamp(Math.floor((Lin - MINC) / (MINC + t)), 0, 6);
const evenFr = (n, Lin, t) => { const cmp = (Lin - n * t) / (n + 1); return Array.from({length:n}, (_, i) => ((i + 1) * cmp + i * t + t / 2) / Lin); };

function buildParts(p){
  const {t, W, D, H, Hf, Hb, Wl, Dl, wp, hd} = p, F = (L, ty) => fingers(L, t, ty);
  const parts = {
    bottom:{w:W, h:D, pts:panel(W, D, [F(W, "b"), F(D, "b"), F(W, "b"), F(D, "b")]), holes:[]},
    lid:{w:Wl, h:Dl, pts:[[0, 0], [Wl, 0], [Wl, wp], [Wl - t, wp], [Wl - t, Dl], [t, Dl], [t, wp], [0, wp]], holes:[]},
    front:{w:W, h:Hf, pts:panel(W, Hf, [plain(W), F(Hf, "a"), F(W, "a"), F(Hf, "a")])},
    back:{w:W, h:Hb, pts:panel(W, Hb, [plain(W), F(Hb, "a"), F(W, "a"), F(Hb, "a")])},
    side:{w:D, h:H, pts:panel(D, H, [plain(D), plain(H - Hb).concat(F(Hb, "b")), F(D, "a"), F(Hf, "b").concat(plain(H - Hf))]), hole:[p.ya, H - p.za, p.rh]},
    divs:[]
  };
  if(p.hdl){ const x0 = (W - p.hdl.w) / 2 - p.c, v = Dl - p.hf;
    p.hdl.tabs.forEach(([a, b]) => parts.lid.holes.push(rectP(x0 + a, v - t / 2, x0 + b, v + t / 2))); parts.handle = p.hdl; }
  /* dividers: they stand on the bottom with tabs in its slots; crossing ones are halved into each other */
  const Wi = W - 2 * t, Di = D - 2 * t, xs = divPos(S.dv.slice(0, maxDiv(Wi, t)), Wi, t), ys = divPos(S.dh.slice(0, maxDiv(Di, t)), Di, t);
  p.xs = xs; p.ys = ys;
  if(hd > 6){
    const cl = .2, Lv = Di - 2 * cl, Lh = Wi - 2 * cl, tw = clamp(Math.min(Lv, Lh) * .14, 6, 12);
    xs.forEach((x, i) => {                       /* along the depth; slots from the top */
      const cross = ys.map(y => y - cl), tabs = tabsFor(Lv, cross, tw, t);
      parts.divs.push({name:"divider-v" + (i + 1), w:Lv, h:hd + t, pts:strip(Lv, hd, cross.map(c => [c - t / 2, c + t / 2, hd / 2]), [], tabs, t), dir:"v", at:x});
      tabs.forEach(([a, b]) => parts.bottom.holes.push(rectP(t + x - t / 2, t + cl + a, t + x + t / 2, t + cl + b)));
    });
    ys.forEach((y, j) => {                       /* across the width; slots from the bottom */
      const cross = xs.map(x => x - cl), tabs = tabsFor(Lh, cross, tw, t);
      parts.divs.push({name:"divider-h" + (j + 1), w:Lh, h:hd + t, pts:strip(Lh, hd, [], cross.map(c => [c - t / 2, c + t / 2, hd / 2]), tabs, t), dir:"h", at:y});
      tabs.forEach(([a, b]) => parts.bottom.holes.push(rectP(t + cl + a, t + y - t / 2, t + cl + b, t + y + t / 2)));
    });
  }
  return parts;
}
const lidArea = p => { const e = clamp(Math.min(p.W, p.D) * .035, 3, 6); return {x0:p.t + e, y0:e, x1:p.Wl - p.t - e, y1:p.Dl - e - (p.hdl ? p.hf + p.t / 2 + 1 : 0)}; };

/* ---------- chest of drawers ---------- */
const DR = {c:.5, hr:3, top:1.5, back:1.5, minH:15};   /* side play, rail height, play above a drawer and behind it, lowest drawer */
const chestMinH = (n, t) => Math.ceil(2 * t + (n - 1) * t + n * (DR.minH + DR.hr + DR.top));
function cparams(){
  const t = S.t, W = S.W, D = S.D, n = S.drawers, H = Math.max(S.H, chestMinH(n, t));
  const bayH = (H - 2 * t - (n - 1) * t) / n, floors = Array.from({length:n}, (_, k) => t + k * (bayH + t));
  const Wd = W - 2 * t - 2 * DR.c, Dd = D - t - DR.back, Hd = bayH - DR.hr - DR.top;
  const xr = 2 * t + DR.c + 5;                 /* rails run under the drawer bottoms, away from the joints */
  const hdl = S.handle !== "none" ? handlePart(S.handle, clamp(Wd * .32, 26, 56), clamp(Wd * .09, 9, 13), t) : null;
  return {type:"chest", t, W, D, H, n, bayH, floors, Wd, Dd, Hd, xr, Lr:D - t - 4, c:DR.c, hr:DR.hr, hdl, hv:Hd * .42};
}
function chestParts(p){
  const {t, W, D, H, n, floors, Wd, Dd, Hd, xr, Lr, hr} = p, F = (L, ty) => fingers(L, t, ty);
  const plate = () => ({w:W, h:D, pts:panel(W, D, [F(W, "b"), F(D, "b"), plain(W), F(D, "b")]), holes:[]});   /* y = 0 at the back */
  const parts = {top:plate(), bottom:plate(), back:{w:W, h:H, pts:panel(W, H, [F(W, "a"), F(H, "a"), F(W, "a"), F(H, "a")])},
    side:{w:D, h:H, pts:panel(D, H, [F(D, "a"), F(H, "b"), F(D, "a"), plain(H)]), holes:[]}, shelves:[], rails:[], drawers:[]};
  /* shelves between the drawers: tabs through slots in the side walls */
  const Ls = D - t, tws = clamp(Ls * .2, 6, 20), stabs = [.25, .75].map(f => [Ls * f - tws / 2, Ls * f + tws / 2]);
  for(let k = 1; k < n; k++){
    const z = floors[k], pts = [[t, 0], [W - t, 0]];
    stabs.forEach(([a, b]) => pts.push([W - t, a], [W, a], [W, b], [W - t, b]));
    pts.push([W - t, Ls], [t, Ls]);
    stabs.slice().reverse().forEach(([a, b]) => pts.push([t, b], [0, b], [0, a], [t, a]));
    parts.shelves.push({w:W, h:Ls, pts, holes:[], z});
    stabs.forEach(([a, b]) => parts.side.holes.push(rectP(a, H - z, b, H - z + t)));
  }
  /* rails: thin strips on edge, two per drawer, with tabs in the floor below them */
  const twr = clamp(Lr * .12, 5, 10), rtabs = [.2, .8].map(f => [Lr * f - twr / 2, Lr * f + twr / 2]);
  floors.forEach((z, k) => [xr, W - xr].forEach(x => {
    parts.rails.push({w:Lr, h:hr + t, pts:strip(Lr, hr, [], [], rtabs, t), x, z});
    rtabs.forEach(([a, b]) => {
      const r = k ? rectP(x - t / 2, 2 + a, x + t / 2, 2 + b) : rectP(x - t / 2, D - 2 - b, x + t / 2, D - 2 - a);
      (k ? parts.shelves[k - 1] : parts.bottom).holes.push(r);
    });
  }));
  /* drawers: small open boxes; the front has a half-round finger pull */
  const r = clamp(Math.min(Hd * .42, Wd * .12), 5, 14);
  const front = panel(Wd, Hd, [plain(Wd), F(Hd, "a"), F(Wd, "a"), F(Hd, "a")]);
  /* with a handle the front stays whole and gets two slots; without one it has the round finger pull */
  const fp = p.hdl ? front : [front[0]].concat(arcP(Wd / 2, 0, r, 180, 0, 8), front.slice(1));
  const fh = p.hdl ? p.hdl.tabs.map(([a, b]) => { const x0 = (Wd - p.hdl.w) / 2; return rectP(x0 + a, p.hv - t / 2, x0 + b, p.hv + t / 2); }) : [];
  p.pull = p.hdl ? 0 : r;
  floors.forEach((z, k) => parts.drawers.push({z:z + hr, k,
    bottom:{w:Wd, h:Dd, pts:panel(Wd, Dd, [F(Wd, "b"), F(Dd, "b"), F(Wd, "b"), F(Dd, "b")])},
    front:{w:Wd, h:Hd, pts:fp, holes:fh},
    back:{w:Wd, h:Hd, pts:panel(Wd, Hd, [plain(Wd), F(Hd, "a"), F(Wd, "a"), F(Hd, "a")])},
    side:{w:Dd, h:Hd, pts:panel(Dd, Hd, [plain(Dd), F(Hd, "b"), F(Dd, "a"), F(Hd, "b")])}}));
  return parts;
}

/* ---------- fonts and images ---------- */
const FONTS = {
  hand: {file:"caveat.ttf", css:"KC Caveat", name:"Caveat Bold"},
  bold: {file:"geologica.ttf", css:"KC Geologica", name:"Geologica ExtraBold"},
  serif:{file:"lora.ttf", css:"KC Lora", name:"Lora Bold"},
  round:{file:"comfortaa.ttf", css:"KC Comfortaa", name:"Comfortaa Bold"}
};
const WOODS = {birch:{img:"assets/img/birch.webp"}, walnut:{img:"assets/img/oak.webp"}};

const S = {type:"lid", form:"sq", W:120, D:120, H:70, t:3, wood:"birch", pat:"flower", text:"Karlo", faces:["lid"], act:"lid", anc:{}, font:"serif", drawers:2, dv:[], dh:[], handle:"none"};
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
const EMPTY = {d:"", size:0, h:0, text:""};
/* nine places on a part: anchor = row (t / m / b) + column (l / c / r) inside the free rectangle R */
const ANCHORS = ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"];
function placeText(font, R, anc, max, hk){
  const col = anc[1], row = anc[0], w = R.x1 - R.x0, h = R.y1 - R.y0;
  if(!(w > 2 && h > 1)) return EMPTY;
  const bw = col === "c" ? w * .96 : w * .6, bh = h * (row === "m" ? Math.max(hk, .5) : hk);
  const cx = col === "l" ? R.x0 + bw / 2 : col === "r" ? R.x1 - bw / 2 : (R.x0 + R.x1) / 2;
  const cy = row === "t" ? R.y0 + bh / 2 : row === "b" ? R.y1 - bh / 2 : (R.y0 + R.y1) / 2;
  let r = layoutText(font, S.text, [cx, cy, bw, bh, max]);
  if(!r.d) return r;
  /* move the letters flush to the chosen side */
  const tw = r.box[2] - r.box[0], th = r.box[3] - r.box[1];
  const nx = col === "l" ? R.x0 + tw / 2 : col === "r" ? R.x1 - tw / 2 : cx, ny = row === "t" ? R.y0 + th / 2 : row === "b" ? R.y1 - th / 2 : cy;
  if(Math.abs(nx - cx) > .01 || Math.abs(ny - cy) > .01) r = layoutText(font, S.text, [nx, ny, tw * 1.001, th * 1.001, max]);
  return r;
}
/* lid / top: bottom-centre sits in the band between the ornaments, the rest in the free middle */
function topText(font, art, anc){
  if(anc === "bc"){
    const opts = [art.band, art.band2].filter(Boolean).map(r => layoutText(font, S.text, rectBox(r, .62, 12)));
    if(opts.length) return opts.reduce((a, b) => b.size > a.size * 1.15 ? b : a);
  }
  if(anc === "mc") return layoutText(font, S.text, rectBox(art.center, .5, 16));
  return placeText(font, art.center, anc, 12, .34);
}
/* the walls that can carry the text; on a chest «lid» is the top plate and «front» the top drawer */
const FACES = ["lid", "front", "back", "left", "right", "bottom"];
const ancOf = f => S.anc[f] || (f === "lid" ? "bc" : "mc");
/* a part turned over (u → w − u): its engraving then reads the right way from outside the box */
const flipPt = ([x, y], w) => [w - x, y];
function mirrorPt(pt){
  const w = pt.w, o = Object.assign({}, pt, {pts:pt.pts.map(q => flipPt(q, w)).reverse(), mir:true});
  if(pt.holes) o.holes = pt.holes.map(h => h.map(q => flipPt(q, w)).reverse());
  if(pt.hole) o.hole = [w - pt.hole[0], pt.hole[1], pt.hole[2]];
  return o;
}
const mirR = (R, w) => ({x0:w - R.x1, x1:w - R.x0, y0:R.y0, y1:R.y1});

/* the whole design: geometry, parts for the laser (list) and engraving on every chosen wall */
function model(font){
  const hasText = !!(font && S.text.trim()), chest = S.type === "chest";
  const p = chest ? cparams() : params(), parts = chest ? chestParts(p) : buildParts(p), t = p.t;
  let A;
  if(chest){ const e = clamp(Math.min(p.W, p.D) * .035, 3, 6); A = {x0:t + e, y0:t + e, x1:p.W - t - e, y1:p.D - e}; }
  else A = lidArea(p);
  const art = lidArt(S.pat, A);
  /* which walls read wrong unless turned over (see box3d: the outer face and the handedness of the placement) */
  const MIR = chest ? {back:1, left:1, bottom:1} : {back:1, left:1};
  const base = chest ? {lid:parts.top, front:parts.drawers[parts.drawers.length - 1].front, back:parts.back, left:parts.side, right:parts.side, bottom:parts.bottom}
                     : {lid:parts.lid, front:parts.front, back:parts.back, left:parts.side, right:parts.side, bottom:parts.bottom};
  const faces = hasText ? FACES.filter(f => S.faces.includes(f)) : [];
  const fp = {}, eng = {}, texts = {};
  FACES.forEach(f => { const on = faces.includes(f); fp[f] = on && MIR[f] ? mirrorPt(base[f]) : base[f]; eng[f] = {text:""}; });
  eng.lid.pat = art.polys.map(polyD).join("");
  /* the free rectangle of each wall, in the coordinates of the part as it is cut (before turning over) */
  const region = f => {
    const pt = base[f];
    if(f === "front") return chest ? {x0:t + 4, x1:p.Wd - t - 4, y0:p.hdl ? p.hv + t / 2 + 1.5 : p.pull + 1.5, y1:p.Hd - t - 1.5}
                                   : {x0:t + 5, x1:p.W - t - 5, y0:2.5, y1:p.Hf - t - 2.5};
    if(f === "back") return chest ? {x0:t + 5, x1:p.W - t - 5, y0:t + 5, y1:p.H - t - 5} : {x0:t + 5, x1:p.W - t - 5, y0:2.5, y1:p.Hb - t - 2.5};
    if(f === "bottom"){
      if(chest){ const x0 = p.xr + t + 3; return {x0, x1:p.W - x0, y0:t + 6, y1:p.D - 6}; }
      const [cx, cy, w, h] = bottomFree(p); return {x0:cx - w / 2, x1:cx + w / 2, y0:cy - h / 2, y1:cy + h / 2};
    }
    /* sides */
    if(!chest) return {x0:t + 4, x1:pt.w - t - 4, y0:p.H - p.za + p.rh + 3, y1:p.H - t - 3};
    return {x0:4, x1:pt.w - t - 4, y0:t + 3, y1:p.H - t - 3};
  };
  /* a chest side has a shelf slot between the drawers: the text keeps to one bay (top, middle or bottom row) */
  const bay = (R, anc) => {
    const n = p.n, k = anc[0] === "t" ? n - 1 : anc[0] === "b" ? 0 : (n % 2 ? (n - 1) / 2 : n - 1), z = p.floors[k];
    const row = anc[0] === "m" && !(n % 2) ? "b" : "m";
    return [{x0:R.x0, x1:R.x1, y0:p.H - z - p.bayH + 2.5, y1:p.H - z - 2.5}, row + anc[1]];
  };
  faces.forEach(f => {
    const anc = ancOf(f), pt = base[f];
    let r;
    if(f === "lid") r = topText(font, art, anc);
    else {
      let R = region(f), a = anc;
      if(chest && (f === "left" || f === "right")) [R, a] = bay(R, anc);
      if(MIR[f]) R = mirR(R, pt.w);
      const [max, hk] = f === "bottom" ? (chest ? [16, .26] : [16, Math.min(1, 18 / (R.y1 - R.y0))])
        : f === "front" ? (chest ? [12, .62] : [14, .4]) : f === "back" ? (chest ? [16, .3] : [14, .4]) : (chest ? [12, .62] : [14, .4]);
      r = placeText(font, R, a, max, hk);
    }
    texts[f] = r; eng[f].text = r.d;
  });
  const act = faces.includes(S.act) ? S.act : faces[0];
  const text = act ? texts[act] : EMPTY;
  eng.top = eng.lid;      /* the flat chest picture still calls the top plate «top» */
  let list;
  if(chest){
    list = [{name:"top", pt:fp.lid, eng:eng.lid}, {name:"bottom", pt:fp.bottom, eng:eng.bottom}, {name:"back", pt:fp.back, eng:eng.back},
      {name:"side-left", pt:fp.left, eng:eng.left}, {name:"side-right", pt:fp.right, eng:eng.right}];
    parts.shelves.forEach((s, i) => list.push({name:"shelf" + (i + 1), pt:s}));
    parts.drawers.forEach((d, i) => {
      const nm = "drawer" + (i + 1) + "-", top = i === parts.drawers.length - 1;
      list.push({name:nm + "front", pt:top ? fp.front : d.front, eng:top ? eng.front : null}, {name:nm + "back", pt:d.back}, {name:nm + "bottom", pt:d.bottom},
                {name:nm + "side", pt:d.side}, {name:nm + "side", pt:d.side});
    });
    parts.rails.forEach((r, i) => list.push({name:"rail" + (i + 1), pt:r}));
    if(p.hdl) parts.drawers.forEach((d, i) => list.push({name:"handle" + (i + 1), pt:p.hdl}));
  }else{
    list = [{name:"bottom", pt:fp.bottom, eng:eng.bottom}, {name:"lid", pt:fp.lid, eng:eng.lid}, {name:"front", pt:fp.front, eng:eng.front},
      {name:"back", pt:fp.back, eng:eng.back}, {name:"side-left", pt:fp.left, eng:eng.left}, {name:"side-right", pt:fp.right, eng:eng.right}];
    parts.divs.forEach(d => list.push({name:d.name, pt:d}));
    if(p.hdl) list.push({name:"handle", pt:p.hdl});
  }
  return {p, parts, list, A, eng, fp, text, texts, faces, act, part:faces.join(",") || null};
}
/* the bottom text goes into the largest compartment (the bottom is engraved on its outer face) */
function bottomFree(p){
  const {t, W, D} = p, xs = [0].concat(p.xs.map(x => x), [W - 2 * t]), ys = [0].concat(p.ys, [D - 2 * t]);
  let best = null;
  for(let i = 0; i < xs.length - 1; i++) for(let j = 0; j < ys.length - 1; j++){
    const w = xs[i + 1] - xs[i] - (i ? t / 2 : 0) - (i < xs.length - 2 ? t / 2 : 0), h = ys[j + 1] - ys[j] - (j ? t / 2 : 0) - (j < ys.length - 2 ? t / 2 : 0);
    if(!best || w * Math.min(h, 18) > best[2] * Math.min(best[3], 18)) best = [t + (xs[i] + xs[i + 1]) / 2, t + (ys[j] + ys[j + 1]) / 2, w - 10, h * .8];
  }
  return best;
}

/* ---------- laser SVG / plan ---------- */
/* Parts are nested onto 300 × 300 mm plywood sheets (5 mm margin, 5 mm between parts, 90° turns allowed).
   Each sheet used costs SHEET_EUR. Boxes up to STD_MAX × STD_MAX mm are standard; up to SPEC_MAX they are
   a special order (they do not fit a standard sheet, the price is agreed separately). */
const SHEET = 300, SHEET_M = 5, SHEET_GAP = 5, SHEET_SP = 20, SHEET_EUR = 2;
const STD_MAX = 280, SPEC_MAX = [290, 400];
const isSpecial = (W = S.W, D = S.D) => Math.max(W, D) > STD_MAX;
function packSheets(list){
  const U = SHEET - 2 * SHEET_M + SHEET_GAP;           /* usable square, each part padded by the gap */
  const dims = it => [it.pt.w + SHEET_GAP, it.pt.h + SHEET_GAP];
  if(list.some(it => Math.max(...dims(it)) > U + 1e-6)) return null;   /* a part bigger than a sheet */
  /* MaxRects with several placement rules and sort orders; the layout with the fewest sheets wins */
  const RULES = [
    (r, pw, ph) => [Math.min(r.w - pw, r.h - ph), Math.max(r.w - pw, r.h - ph)],   /* best short side */
    (r, pw, ph) => [Math.max(r.w - pw, r.h - ph), Math.min(r.w - pw, r.h - ph)],   /* best long side */
    (r, pw, ph) => [r.w * r.h - pw * ph, Math.min(r.w - pw, r.h - ph)],            /* best area */
    (r, pw, ph) => [r.y + ph, r.x]                                                 /* bottom-left */
  ];
  const big = it => Math.max(...dims(it)), small = it => Math.min(...dims(it)), area = it => dims(it)[0] * dims(it)[1];
  const ORDERS = [
    (a, b) => big(b) - big(a) || area(b) - area(a),
    (a, b) => area(b) - area(a),
    (a, b) => small(b) - small(a) || big(b) - big(a),
    (a, b) => big(b) + small(b) - big(a) - small(a)
  ];
  const place = (free, w, h, rule) => {
    let best = null;
    free.forEach(r => [[w, h, 0], [h, w, 1]].forEach(([pw, ph, rot]) => {
      if(pw <= r.w + 1e-6 && ph <= r.h + 1e-6){
        const sc = rule(r, pw, ph);
        if(!best || sc[0] < best.sc[0] - 1e-9 || (Math.abs(sc[0] - best.sc[0]) < 1e-9 && sc[1] < best.sc[1] - 1e-9)) best = {x:r.x, y:r.y, w:pw, h:ph, rot, sc};
      }
    }));
    return best;
  };
  const split = (free, b) => {
    const out = [];
    free.forEach(r => {
      if(b.x >= r.x + r.w - 1e-6 || b.x + b.w <= r.x + 1e-6 || b.y >= r.y + r.h - 1e-6 || b.y + b.h <= r.y + 1e-6){ out.push(r); return; }
      if(b.x > r.x) out.push({x:r.x, y:r.y, w:b.x - r.x, h:r.h});
      if(b.x + b.w < r.x + r.w) out.push({x:b.x + b.w, y:r.y, w:r.x + r.w - b.x - b.w, h:r.h});
      if(b.y > r.y) out.push({x:r.x, y:r.y, w:r.w, h:b.y - r.y});
      if(b.y + b.h < r.y + r.h) out.push({x:r.x, y:b.y + b.h, w:r.w, h:r.y + r.h - b.y - b.h});
    });
    return out.filter((r, i) => r.w > .5 && r.h > .5 && !out.some((q, j) => j !== i &&
      q.x <= r.x + 1e-6 && q.y <= r.y + 1e-6 && q.x + q.w >= r.x + r.w - 1e-6 && q.y + q.h >= r.y + r.h - 1e-6 && (j < i || q.w * q.h > r.w * r.h + 1e-6)));
  };
  const run = (order, rule, bestFit) => {
    const sheets = [], items = [];
    for(const it of order){
      const [w, h] = dims(it);
      let b = null, k = -1;
      for(let s = 0; s < sheets.length; s++){
        const c = place(sheets[s], w, h, rule);
        if(c && (!b || (bestFit && (c.sc[0] < b.sc[0] - 1e-9 || (Math.abs(c.sc[0] - b.sc[0]) < 1e-9 && c.sc[1] < b.sc[1]))))){ b = c; k = s; if(!bestFit) break; }
      }
      if(!b){ sheets.push([{x:0, y:0, w:U, h:U}]); k = sheets.length - 1; b = place(sheets[k], w, h, rule); }
      sheets[k] = split(sheets[k], b);
      items.push(Object.assign({}, it, {sheet:k, rot:b.rot, x:k * (SHEET + SHEET_SP) + SHEET_M + b.x, y:SHEET_M + b.y}));
    }
    return {items, n:sheets.length};
  };
  let best = null;
  ORDERS.forEach(o => { const order = list.slice().sort(o);
    RULES.forEach(rule => [false, true].forEach(bf => { const r = run(order, rule, bf); if(!best || r.n < best.n) best = r; })); });
  return {items:best.items, n:best.n, w:best.n * (SHEET + SHEET_SP) - SHEET_SP, h:SHEET, sheets:true};
}
function freeLayout(M){
  const g = 5, list = M.list.slice().sort((a, b) => b.pt.h - a.pt.h || b.pt.w - a.pt.w);
  const area = list.reduce((s, it) => s + (it.pt.w + g) * (it.pt.h + g), 0);
  const rowW = Math.max(Math.max(...list.map(it => it.pt.w)) + 2 * g, Math.sqrt(area) * 1.25);
  const items = []; let x = g, y = g, rh = 0, w = 0;
  list.forEach(it => {
    if(x > g && x + it.pt.w + g > rowW){ x = g; y += rh + g; rh = 0; }
    items.push(Object.assign({x, y}, it)); x += it.pt.w + g; rh = Math.max(rh, it.pt.h); w = Math.max(w, x);
  });
  return {items, n:0, w:f2(w), h:f2(y + rh + g), sheets:false};
}
const layoutCache = new WeakMap();
function layout(M){
  if(!layoutCache.has(M)) layoutCache.set(M, (!isSpecial(M.p.W, M.p.D) && packSheets(M.list)) || freeLayout(M));
  return layoutCache.get(M);
}
/* move a closed outline by d (out of the shape for d > 0) */
function offsetPoly(pts, d){
  let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; });
  const s = A > 0 ? 1 : -1, n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], e1 = unit(a, p), e2 = unit(p, b);
    const n1 = [s * e1[1], -s * e1[0]], n2 = [s * e2[1], -s * e2[0]];
    let m = [n1[0] + n2[0], n1[1] + n2[1]]; const ml = Math.hypot(m[0], m[1]);
    if(ml < 1e-9) return [p[0] + n1[0] * d, p[1] + n1[1] * d];
    m = [m[0] / ml, m[1] / ml]; const k = d / Math.max(.3, m[0] * n1[0] + m[1] * n1[1]);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
}
function partSVG(it, style){
  const pt = it.pt, laser = style === "laser", kf = laser ? KERF / 2 : 0;
  const holes = (pt.holes || []).slice(); if(pt.hole) holes.push(circ(pt.hole[0], pt.hole[1], pt.hole[2], 72));
  const cut = [polyD(kf ? offsetPoly(pt.pts, kf) : pt.pts)].concat(holes.map(h => polyD(kf ? offsetPoly(h, -kf) : h)));
  const e = it.eng || {}, en = [];
  const tf = it.rot ? `transform="translate(${f2(it.x + pt.h)} ${f2(it.y)}) rotate(90)"` : `transform="translate(${f2(it.x)} ${f2(it.y)})"`;
  if(e.pat) en.push(`<path fill-rule="evenodd" d="${e.pat}"/>`);
  if(e.text) en.push(`<path d="${e.text}"/>`);
  if(laser)
    return `<!-- ${it.name} -->\n` + (en.length ? `<g ${tf} fill="#0000FF" stroke="none">${en.join("")}</g>\n` : "") +
           `<g ${tf} fill="none" stroke="#FF0000" stroke-width="0.1"><path d="${cut.join("")}"/></g>\n`;
  return `<g ${tf}><path d="${cut.join("")}" fill="#ead7b5" fill-rule="evenodd" stroke="#a8402a" stroke-width="${style.sw}"/>` +
         (en.length ? `<g fill="#4a2c16">${en.join("")}</g>` : "") + `</g>`;
}
function laserSVG(M){
  const L = layout(M), p = M.p, chest = p.type === "chest";
  const what = chest ? `chest with ${p.n} drawers ${p.W}x${p.D}x${p.H} mm (outside)` : `box ${p.W}x${p.D}x${p.H} mm (outside)`;
  const note = chest
    ? `Drawers slide on ${p.hr} mm rails (strips on edge, tabs in the floor slots). Shelves go through slots in the sides. ${L.items.length} parts.`
    : `Hinge: ${p.wp} x ${p.t} mm tongues on the back corners of the lid turn in ${f2(p.rh * 2)} mm holes. Dividers: ${p.xs.length} along the depth, ${p.ys.length} across, halved into each other, tabs in the bottom.`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
`<svg xmlns="http://www.w3.org/2000/svg" width="${L.w}mm" height="${L.h}mm" viewBox="0 0 ${L.w} ${L.h}">\n` +
`<!-- Karlo_design ${what}, plywood ${p.t} mm, wood ${S.wood}, pattern ${S.pat}, text "${(M.text.text || "").replace(/--/g, "- -")}" on ${M.part || "-"}, font ${FONTS[S.font].name}.\n` +
`     Blue fill = engrave, red 0.1 mm = cut. Cut lines are offset by half the kerf (${KERF} mm) for a tight fit.\n` +
(L.sheets ? `     ${L.n} sheet(s) ${SHEET} x ${SHEET} mm, side by side with ${SHEET_SP} mm between them: sheet k starts at x = (k-1) x ${SHEET + SHEET_SP} mm.\n`
          : `     SPECIAL ORDER: larger than ${STD_MAX} x ${STD_MAX} mm, parts do not fit a ${SHEET} x ${SHEET} mm sheet.\n`) +
`     ${note}\n     Two identical sides: turn one over. Text on the bottom: the engraved face goes outside. -->\n` +
L.items.map(it => partSVG(it, "laser")).join("") + `</svg>\n`;
}
function planSVG(M){
  const L = layout(M), sw = f2(Math.max(L.w, L.h) / 500);
  let frames = "";
  for(let k = 0; k < L.n; k++){
    const x0 = k * (SHEET + SHEET_SP);
    frames += `<rect x="${x0}" y="0" width="${SHEET}" height="${SHEET}" fill="rgba(234,215,181,.06)" stroke="#d9a441" stroke-width="${sw}" stroke-dasharray="${sw * 6} ${sw * 4}"/>` +
      `<text x="${x0 + 6}" y="${SHEET - 6}" font-size="${f2(SHEET / 22)}" fill="#d9a441" font-family="sans-serif">${k + 1} · ${SHEET}×${SHEET}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-sw} ${-sw} ${f2(L.w + 2 * sw)} ${f2(L.h + 2 * sw)}" role="img">` + frames + L.items.map(it => partSVG(it, {sw})).join("") + `</svg>`;
}

/* ---------- 3D preview ---------- */
const AX = [.92, .2], AY = [.52, -.36];
const proj = (X, Y, Z) => [X * AX[0] + Y * AY[0], X * AX[1] + Y * AY[1] - Z];
const PULL = p => Math.min(p.Dd * .45, 70);
function render(cv, M, img){
  const ctx = cv.getContext("2d"), CW = cv.width, CH = cv.height, {p} = M, {W, D, H} = p;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, CW, CH);
  const y0 = p.type === "chest" ? -PULL(p) : 0;
  const pts = []; [0, W].forEach(x => [y0, D].forEach(y => [0, H].forEach(z => pts.push(proj(x, y, z)))));
  const bx0 = Math.min(...pts.map(q => q[0])), bx1 = Math.max(...pts.map(q => q[0])), by0 = Math.min(...pts.map(q => q[1])), by1 = Math.max(...pts.map(q => q[1]));
  const k = Math.min(CW * .8 / (bx1 - bx0), CH * .74 / (by1 - by0));
  const ox = (CW - (bx1 - bx0) * k) / 2 - bx0 * k, oy = (CH - (by1 - by0) * k) / 2 - by0 * k + CH * .02;
  const walnut = S.wood === "walnut";
  const pat = img ? ctx.createPattern(img, "repeat") : null;
  if(pat && pat.setTransform) pat.setTransform(new DOMMatrix().scale(.11));
  const GRAIN = walnut ? "#3a2416" : "#b8885a", BASE = walnut ? "#5b3b28" : "#dcc39a";
  const G = {ctx, k,
    face:(O, U, V) => { const o = proj(...O); ctx.setTransform(k * U[0], k * U[1], k * V[0], k * V[1], ox + k * o[0], oy + k * o[1]); },
    wood:(path, shade, rule) => {
      ctx.fillStyle = BASE; ctx.fill(path, rule);
      if(pat){ ctx.fillStyle = pat; ctx.fill(path, rule); }
      if(walnut){ ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#93705a"; ctx.fill(path, rule); ctx.restore(); }
      if(shade){ ctx.fillStyle = shade; ctx.fill(path, rule); }
    },
    edge:(x, y, w, h, light) => { ctx.fillStyle = light ? (walnut ? "#4a2e1d" : "#8a5d36") : GRAIN; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = walnut ? "rgba(0,0,0,.35)" : "rgba(60,30,10,.35)"; ctx.fillRect(x, y, w, h); },
    burn:(d, rule) => {
      if(!d) return; const tp = new Path2D(d);
      ctx.save(); ctx.shadowColor = walnut ? "rgba(0,0,0,.55)" : "rgba(110,55,15,.5)"; ctx.shadowBlur = .7 * k;
      ctx.fillStyle = walnut ? "rgba(10,4,1,.95)" : "rgba(58,28,8,.86)"; ctx.fill(tp, rule); ctx.restore();
      if(walnut){ ctx.save(); ctx.translate(0, .12); ctx.globalCompositeOperation = "source-atop"; ctx.strokeStyle = "rgba(255,225,185,.22)"; ctx.lineWidth = .14; ctx.stroke(tp); ctx.restore(); }
      ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = walnut ? "rgba(40,20,10,.5)" : "rgba(90,50,20,.3)"; ctx.fill(tp, rule); ctx.restore();
    },
    outline:(P, w) => { ctx.strokeStyle = walnut ? "rgba(12,5,2,.55)" : "rgba(80,40,12,.5)"; ctx.lineWidth = w / k; ctx.stroke(P); },
    dark:(x, y, w, h, a) => { ctx.fillStyle = `rgba(6,3,1,${a || .92})`; ctx.fillRect(x, y, w, h); }
  };
  /* floor shadow */
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const fl = [proj(0, 0, 0), proj(W, 0, 0), proj(W, D, 0), proj(0, D, 0)].map(q => [ox + k * q[0], oy + k * q[1]]);
  ctx.shadowColor = "rgba(0,0,0,.75)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10; ctx.fillStyle = "rgba(0,0,0,.6)";
  ctx.beginPath(); fl.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); ctx.restore();
  (p.type === "chest" ? renderChest : renderLid)(G, M);
}
const pathOf = (pt, extra) => { const P = new Path2D(polyD(pt.pts)); (pt.holes || []).concat(extra || []).forEach(h => P.addPath(new Path2D(polyD(h)))); return P; };

function renderLid(G, M){
  const {ctx, face, wood, edge, burn, outline} = G, {p, parts, eng} = M, {t, c, W, D, H, m, Hf, Hb, Wl, Dl} = p;
  face([0, 0, H], AX, AY); edge(0, 0, t, D, true);
  face([t, 0, H], AY, [0, 1]); { const P = new Path2D(); P.rect(0, 0, D, m); wood(P, "rgba(20,10,4,.42)"); }
  face([c, Dl, H - m], AX, [-AY[0], -AY[1]]);
  { const P = new Path2D(); P.rect(t, 0, Wl - 2 * t, Dl); wood(P, "rgba(255,240,215,.04)"); ctx.save(); ctx.clip(P);
    burn(eng.lid.pat, "evenodd"); burn(eng.lid.text);
    const g = ctx.createLinearGradient(t, 0, t + m * 2.5, 0); g.addColorStop(0, "rgba(0,0,0,.35)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(t, 0, m * 2.5, Dl);
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(t, 0, Wl - 2 * t, .5); ctx.restore(); outline(P, 1); }
  face([0, 0, H], AX, [0, 1]);
  edge(0, 0, t, H); edge(W - t, 0, t, H); edge(0, H - t, W, t); edge(t + c, m, Wl - 2 * t, t, true);
  ctx.translate(0, H - Hf);
  { const P = new Path2D(polyD(parts.front.pts)); wood(P, "rgba(0,0,0,.08)"); burn(eng.front.text); outline(P, 1); }
  face([W - t, 0, H], AX, AY); edge(0, 0, t, D, true);
  face([W, 0, H], AY, [0, 1]);
  edge(0, H - Hf, t, Hf); edge(D - t, H - Hb, t, Hb); edge(0, H - t, D, t);
  { const P = new Path2D(polyD(parts.side.pts)); wood(P, "rgba(15,7,2,.3)"); outline(P, 1);
    const [hx, hy, hr] = parts.side.hole;
    ctx.fillStyle = "rgba(8,4,2,.92)"; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
    edge(hx - p.wp / 2, hy - t / 2, p.wp, t, true); }
}

function renderChest(G, M){
  const {ctx, face, wood, edge, burn, outline, dark} = G, {p, parts, eng} = M, {t, W, D, H, floors, Wd, Dd, Hd, xr, c, hr} = p;
  /* top */
  face([0, D, H], AX, [-AY[0], -AY[1]]); edge(0, 0, W, D, true);
  { const P = pathOf(parts.top); wood(P, "rgba(255,240,215,.04)", "evenodd"); ctx.save(); ctx.clip(P, "evenodd");
    burn(eng.top.pat, "evenodd"); burn(eng.top.text); ctx.restore(); outline(P, 1); }
  /* right side with the shelf tabs showing through */
  face([W, 0, H], AY, [0, 1]);
  edge(D - t, 0, t, H); edge(0, 0, D, t); edge(0, H - t, D, t);
  parts.side.holes.forEach(h => edge(h[0][0], h[0][1], h[1][0] - h[0][0], h[2][1] - h[0][1], true));
  { const P = pathOf(parts.side); wood(P, "rgba(15,7,2,.3)", "evenodd"); outline(P, 1); }
  /* front: the frame, the bays and the drawers */
  face([0, 0, H], AX, [0, 1]);
  dark(0, 0, W, H);
  floors.forEach(z => { [xr, W - xr].forEach(x => { edge(x - t / 2, H - z - hr, t, hr); dark(x - t / 2, H - z - hr, t, hr, .35); }); });
  edge(0, 0, t, H); edge(W - t, 0, t, H); edge(0, 0, W, t); edge(0, H - t, W, t);
  parts.shelves.forEach(s => edge(t, H - s.z, W - 2 * t, t));
  const top = parts.drawers.length - 1, pull = PULL(p);
  const drawerFront = (d, x, y) => {
    ctx.save(); ctx.translate(x, y);
    dark(0, 0, Wd, Hd); edge(0, 0, t, Hd); edge(Wd - t, 0, t, Hd); edge(0, Hd - t, Wd, t);
    const P = new Path2D(polyD(d.front.pts)); wood(P, "rgba(0,0,0,.06)");
    if(d.k === parts.drawers.length - 1 && eng.front.text) burn(eng.front.text);
    outline(P, 1); ctx.restore();
  };
  parts.drawers.forEach((d, i) => { if(i !== top) drawerFront(d, t + c, H - d.z - Hd); });
  /* the top drawer is pulled out */
  const d = parts.drawers[top], z0 = d.z, Xl = t + c, Xr = Xl + Wd, Y0 = -pull;
  face([Xl, Y0, z0 + t], AX, AY); { const P = new Path2D(); P.rect(t, t, Wd - 2 * t, pull - t); wood(P, "rgba(25,12,4,.45)"); }
  face([Xl + t, Y0, z0 + Hd], AY, [0, 1]); { const P = new Path2D(); P.rect(t, 0, pull - t, Hd - t); wood(P, "rgba(25,12,4,.55)"); }
  face([Xr, Y0, z0 + Hd], AY, [0, 1]);
  ctx.save(); ctx.beginPath(); ctx.rect(0, -1, pull, Hd + 2); ctx.clip();
  edge(0, 0, t, Hd); edge(0, Hd - t, pull, t);
  { const P = new Path2D(polyD(d.side.pts)); wood(P, "rgba(15,7,2,.3)"); outline(P, 1); } ctx.restore();
  face([Xl, Y0, z0 + Hd], AX, AY);
  edge(0, 0, t, pull, true); edge(Wd - t, 0, t, pull, true);
  edge(0, 0, Wd / 2 - p.pull, t, true); edge(Wd / 2 + p.pull, 0, Wd / 2 - p.pull, t, true);
  face([0, Y0, H], AX, [0, 1]); drawerFront(d, Xl, H - z0 - Hd);
}

/* ---------- inside view: drag the dividers ---------- */
const inBox = $("#bxIn");
function renderInside(){
  if(S.type !== "lid") return;
  const p = params(); buildParts(p);
  const {t, W, D} = p, Wi = W - 2 * t, Di = D - 2 * t, fs = clamp(Math.max(W, D) * .035, 3, 9), hw = Math.max(t * 3, Math.max(W, D) * .045);
  const mL = 4, mT = 4, mR = fs * 4.6, mB = fs * 3.4, Y = y => D - y;      /* front at the bottom */
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-mL} ${-mT} ${W + mL + mR} ${D + mT + mB}" role="img" style="font-size:${fs}px">` +
    `<rect class="iw" x="0" y="0" width="${W}" height="${D}" rx=".6"/><rect class="ifl" x="${t}" y="${t}" width="${Wi}" height="${Di}"/>`;
  p.xs.forEach(x => { s += `<rect class="idv" x="${t + x - t / 2}" y="${t}" width="${t}" height="${Di}"/>`; });
  p.ys.forEach(y => { s += `<rect class="idv" x="${t}" y="${Y(t + y) - t / 2}" width="${Wi}" height="${t}"/>`; });
  const cx = [0].concat(p.xs, [Wi]), cy = [0].concat(p.ys, [Di]);
  for(let i = 0; i < cx.length - 1; i++){ const a = cx[i] + (i ? t / 2 : 0), b = cx[i + 1] - (i < cx.length - 2 ? t / 2 : 0);
    s += `<text class="ilb" x="${t + (a + b) / 2}" y="${D + fs * 1.35}" text-anchor="middle">${f2(b - a)}</text>`; }
  for(let j = 0; j < cy.length - 1; j++){ const a = cy[j] + (j ? t / 2 : 0), b = cy[j + 1] - (j < cy.length - 2 ? t / 2 : 0);
    s += `<text class="ilb" x="${W + fs * .5}" y="${Y(t + (a + b) / 2) + fs * .35}">${f2(b - a)}</text>`; }
  s += `<text class="ifr" x="${W / 2}" y="${D + fs * 2.9}" text-anchor="middle">${KD.esc(KD.t("in_front"))}</text>`;
  p.xs.forEach((x, i) => { s += `<g class="ih" data-k="v${i}"><rect x="${t + x - hw / 2}" y="${t}" width="${hw}" height="${Di}"/><circle cx="${t + x}" cy="${D - t - Math.min(Di * .14, 14)}" r="${hw * .32}"/></g>`; });
  p.ys.forEach((y, j) => { s += `<g class="ih ihh" data-k="h${j}"><rect x="${t}" y="${Y(t + y) - hw / 2}" width="${Wi}" height="${hw}"/><circle cx="${W - t - Math.min(Wi * .14, 14)}" cy="${Y(t + y)}" r="${hw * .32}"/></g>`; });
  if(!p.xs.length && !p.ys.length) s += `<text class="ilb" x="${W / 2}" y="${D / 2}" text-anchor="middle">${KD.esc(KD.t("dv_none"))}</text>`;
  inBox.innerHTML = s + `</svg>`;
}
let drag = null;
inBox.addEventListener("pointerdown", e => {
  const g = e.target.closest("[data-k]"); if(!g) return;
  e.preventDefault(); drag = {kind:g.dataset.k[0], i:+g.dataset.k.slice(1)}; inBox.setPointerCapture(e.pointerId); inBox.classList.add("drag");
});
inBox.addEventListener("pointermove", e => {
  if(!drag) return;
  const svg = inBox.querySelector("svg"), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const q = pt.matrixTransform(svg.getScreenCTM().inverse()), t = S.t;
  if(drag.kind === "v"){ const Li = S.W - 2 * t; S.dv[drag.i] = (q.x - t) / Li; S.dv = divPos(S.dv, Li, t).map(v => v / Li); }
  else { const Li = S.D - 2 * t; S.dh[drag.i] = (S.D - q.y - t) / Li; S.dh = divPos(S.dh, Li, t).map(v => v / Li); }
  renderInside(); compInputs(); schedule();
});
const endDrag = () => { drag = null; inBox.classList.remove("drag"); };
inBox.addEventListener("pointerup", endDrag); inBox.addEventListener("pointercancel", endDrag);

/* compartment size inputs */
function compInputs(){
  const t = S.t;
  [["dv", S.W - 2 * t, "#bxCw"], ["dh", S.D - 2 * t, "#bxCd"]].forEach(([key, Li, sel]) => {
    const box = $(sel), pos = divPos(S[key], Li, t), n = pos.length, edges = [0].concat(pos, [Li]);
    $("#" + key + "N").textContent = n;
    box.closest(".bx-cmp").hidden = !n;
    if(!n){ box.innerHTML = ""; return; }
    const sizes = edges.slice(0, -1).map((a, i) => f2(edges[i + 1] - a - (i ? t / 2 : 0) - (i < n ? t / 2 : 0)));
    if(box.contains(document.activeElement) && box.children.length === n + 1){
      Array.from(box.children).forEach((el, i) => { if(el !== document.activeElement) el.value = sizes[i]; }); return;
    }
    box.innerHTML = sizes.map((v, i) => `<input type="number" inputmode="decimal" step="0.5" min="${MINC}" value="${v}" data-i="${i}" aria-label="${i + 1}"${i === n ? " readonly tabindex=\"-1\"" : ""}>`).join("");
  });
}
function setComp(key, i, v){
  const t = S.t, Li = (key === "dv" ? S.W : S.D) - 2 * t, pos = divPos(S[key], Li, t), n = pos.length;
  const sizes = [0].concat(pos, [Li]).slice(0, -1).map((a, j, arr) => (j < n ? pos[j] : Li) - a - (j ? t / 2 : 0) - (j < n ? t / 2 : 0));
  const rest = sizes.reduce((s, x, j) => j === i || j === n ? s : s + x, 0);
  sizes[i] = clamp(v, MINC, Li - n * t - rest - MINC);
  let acc = 0; const out = [];
  for(let j = 0; j < n; j++){ acc += sizes[j] + (j ? t : t / 2); out.push(acc); }
  S[key] = out.map(x => x / Li);
}
["#bxCw", "#bxCd"].forEach((sel, k) => $(sel).addEventListener("change", e => {
  const el = e.target; if(!el.dataset.i) return;
  const v = parseFloat(String(el.value).replace(",", ".")); if(!(v > 0)) { compInputs(); return; }
  setComp(k ? "dh" : "dv", +el.dataset.i, v); compInputs(); renderInside(); schedule();
}));
function setCount(key, n){
  const t = S.t, Li = (key === "dv" ? S.W : S.D) - 2 * t;
  n = clamp(n, 0, maxDiv(Li, t)); S[key] = evenFr(n, Li, t);
  compInputs(); if(n) setView("in"); else renderInside(); schedule();
}
document.querySelectorAll("[data-cnt]").forEach(b => b.addEventListener("click", () => {
  const [key, d] = b.dataset.cnt.split(":"); setCount(key, S[key].length + +d);
}));

/* ---------- UI ---------- */
const stage = $("#bxStage"), cv = $("#bxCanvas"), plan = $("#bxPlan"), sizeEl = $("#bxSize"), loadEl = $("#bxLoad");
let current = null, raf = 0, view = "3d";

function icon(key){
  const A = {x0:6, y0:6, x1:54, y1:54}, art = lidArt(key, A);
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="1.5" y="1.5" width="57" height="57" rx="2"/>` +
         (art.polys.length ? `<path fill-rule="evenodd" d="${art.polys.map(polyD).join("")}"/>` : "") + `</svg>`;
}
const FACE_KEY = (k, type = S.type) => type === "chest" && (k === "lid" || k === "front") ? {lid:"fc_top", front:"fc_dr"}[k] : "fc_" + k;
function buildOptions(){
  const radio = (name, v, cur) => `<input type="radio" name="${name}" value="${v}"${v === cur ? " checked" : ""}>`;
  $("#bxTypes").innerHTML = [["lid", "M6 18H42V42H6Z M6 18L10 6H46L42 18 M42 42L46 30V6"], ["chest", "M6 6H42V42H6Z M6 18H42 M6 30H42 M20 12H28 M20 24H28 M20 36H28"]].map(([k, d]) =>
    `<label class="kc-opt">${radio("type", k, S.type)}<span class="box"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg><span data-i18n="ty_${k}"></span></span></label>`).join("");
  $("#bxForms").innerHTML = [["sq", "M8 8H40V40H8Z"], ["rect", "M2 13H46V35H2Z"]].map(([k, d]) =>
    `<label class="kc-opt">${radio("form", k, S.form)}<span class="box"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg><span data-i18n="f_${k}"></span></span></label>`).join("");
  $("#bxDrs").innerHTML = [2, 3].map(v =>
    `<label class="kc-opt bx-pos">${radio("drawers", String(v), String(S.drawers))}<span class="box"><span data-i18n="dr${v}"></span></span></label>`).join("");
  $("#bxPly").innerHTML = [3].map(v =>
    `<label class="kc-opt bx-ply">${radio("t", String(v), String(S.t))}<span class="box"><i style="height:${v * 3}px"></i><span data-i18n="ply${v}"></span></span></label>`).join("");
  $("#bxWoods").innerHTML = Object.keys(WOODS).map(k =>
    `<label class="kc-opt kc-wood">${radio("wood", k, S.wood)}<span class="box"><i class="sw sw-${k}"></i><span data-i18n="w_${k}"></span></span></label>`).join("");
  $("#bxHandles").innerHTML = HANDLES.map(k =>
    `<label class="kc-opt bx-hdl">${radio("handle", k, S.handle)}<span class="box">${handleIcon(k)}<span data-i18n="h_${k}"></span></span></label>`).join("");
  $("#bxPats").innerHTML = PATTERNS.map(k =>
    `<label class="kc-opt bx-pat">${radio("pat", k, S.pat)}<span class="box">${icon(k)}<span data-i18n="p_${k}"></span></span></label>`).join("");
  $("#bxFonts").innerHTML = Object.keys(FONTS).map(k =>
    `<label class="kc-opt kc-font">${radio("font", k, S.font)}<span class="box"><b style="font-family:'${FONTS[k].css}'">Karlo Абв</b><span data-i18n="f_${k}"></span></span></label>`).join("");
}
/* show what belongs to the chosen type */
function applyType(){
  const chest = S.type === "chest";
  ["type", "drawers", "t", "form"].forEach(n => document.querySelectorAll(`input[name=${n}]`).forEach(r => { r.checked = r.value === String(S[n]); }));
  document.querySelectorAll("[data-for]").forEach(el => { el.hidden = el.dataset.for !== S.type; });
  if(typeof renderNav === "function") renderNav();
  $("#bxPatL").dataset.i18n = chest ? "b_pat_top" : "b_pat"; $("#bxPatL").textContent = KD.t($("#bxPatL").dataset.i18n);
  if(chest && view === "in") setView("3d");
  if(chest) S.H = Math.max(S.H, chestMinH(S.drawers, S.t));
  syncInputs();
}
function setView(v){
  view = v;
  document.querySelectorAll("[data-view]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.view === v)));
  stage.classList.toggle("plan", v !== "3d"); cv.hidden = v !== "3d" || !!window.BX3D;
  if(window.BX3D) BX3D.active(v === "3d"); if(typeof engraveSync === "function") engraveSync(false); plan.hidden = v !== "plan"; inBox.hidden = v !== "in";
  if(v === "in") renderInside();
  schedule();
}

function fitCanvas(){
  const r = stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if(w && h && (cv.width !== w || cv.height !== h)){ cv.width = w; cv.height = h; }
}
const fmt = v => String(f2(+v.toFixed(1))).replace(".", KD.lang === "en" ? "." : ",");

async function update(){
  let font = null;
  try{ font = await loadFont(S.font); }catch(e){ font = null; }
  const img = await loadImg(WOODS[S.wood].img);
  loadEl.hidden = true;
  const M = model(font);
  current = {M, img};
  if(view === "3d"){ if(window.BX3D) BX3D.show(M, img, S.wood); else { fitCanvas(); render(cv, M, img); } } else if(view === "plan") plan.innerHTML = planSVG(M); else renderInside();
  const p = M.p;
  const MM = /^(ru|uk)$/.test(KD.lang) ? "мм" : "mm";
  sizeEl.textContent = `${S.W} × ${S.D} × ${p.H} ${MM}`;
  $("#bxInner").textContent = p.type === "chest" ? `${fmt(p.Wd - 2 * p.t)} × ${fmt(p.Dd - 2 * p.t)} × ${fmt(p.Hd - p.t)} ${MM}`
                                                 : `${fmt(p.W - 2 * p.t)} × ${fmt(p.D - 2 * p.t)} × ${fmt(p.Hf - p.t)} ${MM}`;
  $("#bxInnerL").dataset.i18n = p.type === "chest" ? "inner_dr" : "inner"; $("#bxInnerL").textContent = KD.t($("#bxInnerL").dataset.i18n);
  price(M);
  const mh = $("#bxMinH");
  mh.textContent = p.type === "chest" ? KD.t("min_h").replace("{n}", p.n).replace("{h}", chestMinH(p.n, p.t)) : "";
  const info = $("#bxTextInfo");
  if(M.text.d){
    info.innerHTML = `${KD.esc(KD.t("letters"))}: <b>${fmt(M.text.h)} ${/^(ru|uk)$/.test(KD.lang) ? "мм" : "mm"}</b>` + (M.text.h < 2.8 ? `<em>${KD.esc(KD.t("small"))}</em>` : "") +
      (M.act === "bottom" ? `<span>${KD.esc(KD.t("bot_note"))}</span>` : "");
  }else info.textContent = "";
  summary();
}
const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
/* material: +SHEET_EUR per 300 × 300 sheet the parts take; bigger boxes are a special order */
function price(M){
  const L = layout(M), spec = !L.sheets, q = Math.max(1, Math.min(500, parseInt(form.elements.qty.value, 10) || 1));
  document.querySelectorAll(".bx-price").forEach(el => {
    el.classList.toggle("spec", spec);
    $(".bx-sheets", el).textContent = spec ? KD.t("pr_specs") : L.n;
    $(".bx-mat", el).textContent = spec ? "—" : "+" + L.n * SHEET_EUR * q + " €";
  });
  document.querySelectorAll(".bx-prnote").forEach(el => { el.dataset.i18n = spec ? "pr_spec" : "pr_note"; el.textContent = KD.t(el.dataset.i18n); });
}

function comps(key){
  const t = S.t, Li = (key === "dv" ? S.W : S.D) - 2 * t, pos = divPos(S[key], Li, t), e = [0].concat(pos, [Li]), n = pos.length;
  return e.slice(0, -1).map((a, i) => f2(e[i + 1] - a - (i ? t / 2 : 0) - (i < n ? t / 2 : 0)));
}
function describe(lang){
  const t = k => (T[lang] || T.en)[k], chest = S.type === "chest", H = chest ? Math.max(S.H, chestMinH(S.drawers, S.t)) : S.H;
  const U = /^(ru|uk)$/.test(lang) ? "мм" : "mm";
  let s = `${t(chest ? "chest" : "box")} ${S.W}×${S.D}×${H} ${U} · ${t("b_ply").toLowerCase()} ${S.t} ${U} · ${t("w_" + S.wood)} · ${t("p_" + S.pat)}`;
  if(chest) s += ` · ${t("dr" + S.drawers)}`;
  if(S.handle !== "none") s += ` · ${t("b_handle").toLowerCase()}: ${t("h_" + S.handle)}`;
  if(!chest && (S.dv.length || S.dh.length)){
    const part = (key, lbl) => S[key].length ? `${t(lbl)}: ${S[key].length} (${comps(key).join(" / ")} mm)` : "";
    s += ` · ${t("b_div").toLowerCase()}: ` + [part("dv", "dv_v"), part("dh", "dv_h")].filter(Boolean).join(", ");
  }
  const fs = FACES.filter(f => S.faces.includes(f));
  s += S.text.trim() && fs.length ? ` · «${S.text.trim()}» (${fs.map(f => `${t(FACE_KEY(f))}: ${t("an_" + ancOf(f))}`).join("; ")}; ${t("f_" + S.font)})` : ` · ${t("no_text")}`;
  const asm = form && form.elements.asm.value;
  return s + (asm ? ` · ${t(asm === "kit" ? "as_kit_s" : "as_ready_s")}` : "");
}
function summary(){
  const el = $("#bxSum"); if(!el) return;
  el.innerHTML = `<b>${S.text.trim() ? "«" + KD.esc(S.text.trim()) + "»" : KD.esc(KD.t(S.type === "chest" ? "chest" : "box"))}</b><span>${KD.esc(describe(KD.lang))}</span>`;
}

function pngData(){
  if(window.BX3D && BX3D.snap){
    try{ return BX3D.snap(current.M, current.img, S.wood, [{show:"all", th:.62}], {w:1200, h:1000, bg:0x17130f, type:"image/png"})[0]; }catch(e){}
  }
  const c = document.createElement("canvas"); c.width = 1200; c.height = 1000;
  const x = c.getContext("2d"), g = x.createRadialGradient(600, 300, 50, 600, 500, 900);
  g.addColorStop(0, "#2a231c"); g.addColorStop(1, "#0d0b09"); x.fillStyle = g; x.fillRect(0, 0, 1200, 1000);
  const tmp = document.createElement("canvas"); tmp.width = 1200; tmp.height = 1000;
  render(tmp, current.M, current.img); x.drawImage(tmp, 0, 0);
  return c.toDataURL("image/png");
}

/* ---------- DXF for the laser (xTool S1): the same layout as the SVG, mm, layers CUT (red) and ENGRAVE (blue) ---------- */
/* outlines of an SVG path with absolute M / L / Q / C / Z (polyD and opentype give only these) */
function pathPolys(d){
  const tk = d.match(/[MLQCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [], out = [];
  let i = 0, cur = null, x = 0, y = 0;
  const n = () => +tk[i++];
  while(i < tk.length){
    const c = tk[i++].toUpperCase();
    if(c === "M"){ x = n(); y = n(); cur = [[x, y]]; out.push(cur); }
    else if(c === "L"){ x = n(); y = n(); cur.push([x, y]); }
    else if(c === "Q"){ const x1 = n(), y1 = n(), x2 = n(), y2 = n();
      for(let k = 1; k <= 8; k++){ const s = k / 8, r = 1 - s; cur.push([r * r * x + 2 * r * s * x1 + s * s * x2, r * r * y + 2 * r * s * y1 + s * s * y2]); } x = x2; y = y2; }
    else if(c === "C"){ const x1 = n(), y1 = n(), x2 = n(), y2 = n(), x3 = n(), y3 = n();
      for(let k = 1; k <= 10; k++){ const s = k / 10, r = 1 - s;
        cur.push([r * r * r * x + 3 * r * r * s * x1 + 3 * r * s * s * x2 + s * s * s * x3, r * r * r * y + 3 * r * r * s * y1 + 3 * r * s * s * y2 + s * s * s * y3]); } x = x3; y = y3; }
  }
  return out.filter(p => p.length > 2);
}
function laserDXF(M){
  const L = layout(M), out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC",
    "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "2",
    "0", "LAYER", "2", "CUT", "70", "0", "62", "1", "6", "CONTINUOUS",
    "0", "LAYER", "2", "ENGRAVE", "70", "0", "62", "5", "6", "CONTINUOUS", "0", "ENDTAB", "0", "ENDSEC",
    "0", "SECTION", "2", "ENTITIES"];
  const num = v => (Math.round(v * 1000) / 1000).toString();
  const poly = (pts, layer, tf) => {
    out.push("0", "POLYLINE", "8", layer, "66", "1", "70", "1", "10", "0", "20", "0", "30", "0");
    pts.forEach(p => { const [X, Y] = tf(p); out.push("0", "VERTEX", "8", layer, "10", num(X), "20", num(L.h - Y), "30", "0"); });
    out.push("0", "SEQEND", "8", layer);
  };
  L.items.forEach(it => {
    const pt = it.pt, kf = KERF / 2;
    const tf = it.rot ? ([x, y]) => [it.x + pt.h - y, it.y + x] : ([x, y]) => [it.x + x, it.y + y];
    const e = it.eng || {};
    [e.pat, e.text].forEach(d => { if(d) pathPolys(d).forEach(p => poly(p, "ENGRAVE", tf)); });
    poly(offsetPoly(pt.pts, kf), "CUT", tf);
    const holes = (pt.holes || []).slice(); if(pt.hole) holes.push(circ(pt.hole[0], pt.hole[1], pt.hole[2], 72));
    holes.forEach(h => poly(offsetPoly(h, -kf), "CUT", tf));
  });
  out.push("0", "ENDSEC", "0", "EOF");
  return out.join("\n") + "\n";
}

/* ---------- printed assembly guide for a kit: parts list, tips, steps with pictures of the client's own box ---------- */
const partKey = name => {
  const m = /^(drawer\d+-)?(.+?)(-left|-right|\d+)?$/.exec(name), base = m[2];
  if(m[1]) return {front:"dfront", back:"dback", bottom:"dbottom", side:"dside"}[base];
  return {"divider-v":"dv", "divider-h":"dh"}[base] || base;
};
function instrHTML(M, lang){
  const I = window.BX_INS[lang] || window.BX_INS.en, p = M.p, chest = p.type === "chest";
  /* the parts, grouped; numbers in the order they are listed */
  const groups = [];
  M.list.forEach(it => { const k = partKey(it.name); let g = groups.find(x => x.k === k); if(!g){ g = {k, it, n:0}; groups.push(g); } g.n++; });
  const ORDER = chest ? ["top", "bottom", "back", "side", "shelf", "rail", "dfront", "dback", "dbottom", "dside", "handle"] : ["bottom", "front", "back", "side", "lid", "handle", "dv", "dh"];
  groups.sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k));
  const no = {}; groups.forEach((g, i) => { no[g.k] = i + 1; });
  const esc = KD.esc, badge = k => no[k] ? `<b class="nb">${no[k]}</b>` : "";
  const fill = s => esc(s).replace(/\{(\w+)\}/g, (_, k) => badge(k));
  const thumb = it => { const pt = it.pt, m = Math.max(pt.w, pt.h) * .04;
    return `<svg viewBox="${-m} ${-m} ${f2(pt.w + 2 * m)} ${f2(pt.h + 2 * m)}">` + partSVG(Object.assign({}, it, {x:0, y:0, rot:0}), {sw:f2(Math.max(pt.w, pt.h) / 160)}) + `</svg>`; };
  /* the steps and what each picture shows */
  const hd = p.hdl ? ["handle"] : [];
  const all = (chest ? ["top", "bottom", "back", "sideL", "sideR", "shelf", "rail", "drawer"] : ["bottom", "front", "back", "sideL", "sideR", "dv", "dh", "lid"]).concat(hd);
  let steps;
  if(chest){
    steps = [
      {txt:p.n > 1 ? "rail" : "rail0", show:["bottom", "shelf", "rail"], hi:["rail"]},
      {txt:p.n > 1 ? "case" : "case0", show:["sideL", "bottom", "shelf", "rail", "back"], hi:["sideL", "back"], th:-.62},
      {txt:"top", show:["sideL", "bottom", "shelf", "rail", "back", "top", "sideR"], hi:["top", "sideR"]},
      {txt:p.hdl ? "drh" : "dr", show:all.filter(k => k !== "handle"), hi:["drawer"], dr:1}].concat(p.hdl ? [
      {txt:"hdr", show:all, hi:["handle"], dr:1}] : [], [
      {txt:"drin", show:all, hi:[], dr:.35}
    ]);
  }else{
    const dv = p.xs.length, dh = p.ys.length, divs = (dv ? ["dv"] : []).concat(dh ? ["dh"] : []);
    steps = [];
    if(divs.length) steps.push({txt:dv && dh ? "div" : "div1", show:["bottom"].concat(divs), hi:divs});
    steps.push({txt:"fb", show:["bottom", "front", "back"].concat(divs), hi:["front", "back"]},
      {txt:"sl", show:["bottom", "front", "back", "sideL"].concat(divs), hi:["sideL"], th:-.62},
      ...(p.hdl ? [{txt:"hd", show:["lid", "handle"], hi:["handle"]}] : []),
      {txt:"lid", show:["bottom", "front", "back", "sideL", "lid"].concat(divs, hd), hi:["lid"].concat(hd), lid:.6, th:-.62},
      {txt:"sr", show:all, hi:["sideR"], lid:.6},
      {txt:"", show:all, hi:[], lid:1});
  }
  let pics = [];
  try{ if(window.BX3D && BX3D.snap) pics = BX3D.snap(M, current.img, S.wood, steps); }catch(e){ pics = []; }
  const last = chest ? null : steps.pop(), lastPic = chest ? pics[pics.length - 1] : pics.pop();
  const css = `@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:14px/1.5 Georgia,"Times New Roman",serif;color:#2a1d12;margin:0 auto;max-width:190mm;padding:16px}
h1{font:700 30px/1.1 Georgia,serif;margin:4px 0 6px}h2{font:700 18px/1.2 Georgia,serif;margin:26px 0 10px;padding-bottom:6px;border-bottom:2px solid #d9a441}
.k{font:600 11px/1 Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#a0742c}.sub{color:#6b5b4a;margin:0}
.top{display:grid;grid-template-columns:1fr 46%;gap:18px;align-items:center}.top img{width:100%;border-radius:8px;display:block}
.parts{display:grid;grid-template-columns:repeat(auto-fill,minmax(40mm,1fr));gap:10px}.part{border:1px solid #e3d6c2;border-radius:8px;padding:8px;break-inside:avoid}
.part svg{width:100%;height:28mm;display:block}.part p{margin:6px 0 0;font:12px/1.35 Arial,sans-serif}.part small{color:#7a6a58}
.nb{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#d9a441;color:#1a120b;font:700 11px/1 Arial,sans-serif;vertical-align:1px}
ul{margin:0;padding-left:20px}li{margin:4px 0}
.step{display:grid;grid-template-columns:44% 1fr;gap:16px;align-items:center;margin:0 0 14px;break-inside:avoid}.step img{width:100%;border-radius:8px;border:1px solid #eadfcd;display:block}
.step h3{font:700 13px/1 Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#a0742c;margin:0 0 8px}.step p{margin:0}
.end{background:#f6efe2;border-radius:10px;padding:14px 16px;break-inside:avoid}.end img{width:60%;display:block;margin:0 auto 10px;border-radius:8px}
.foot{margin-top:22px;color:#8a7a66;font:12px Arial,sans-serif;text-align:center}
@media print{body{padding:0}}`;
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(I.title)} — Karlo_design</title><style>${css}</style></head><body>
<div class="top"><div><div class="k">Karlo_design</div><h1>${esc(I.title)}</h1><p class="sub">${esc(describe(lang))}</p><p class="sub">${esc(I.order)}: <b>{{NUM}}</b></p></div><img src="{{PNG}}" alt=""></div>
<h2>${esc(I.parts)}</h2><div class="parts">` +
  groups.map(g => `<div class="part">${thumb(g.it)}<p>${badge(g.k)} <b>${esc(I.n[g.k] || g.k)}</b> × ${g.n}<br><small>${f2(g.it.pt.w)} × ${f2(g.it.pt.h)} mm</small></p></div>`).join("") + `</div>
<h2>${esc(I.tips_t)}</h2><ul>${I.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
<h2>${esc(I.steps_t)}</h2>` +
  steps.map((s, i) => `<div class="step">${pics[i] ? `<img src="${pics[i]}" alt="">` : "<div></div>"}<div><h3>${esc(I.step)} ${i + 1}</h3><p>${fill(s.txt === "drh" ? I.s.dr.replace(/\s[^.]+\.$/, "") : I.s[s.txt])}</p></div></div>`).join("") +
  `<div class="end">${!chest && lastPic ? `<img src="${lastPic}" alt="">` : ""}<h3 style="margin:0 0 6px">${esc(I.done_t)}</h3><p style="margin:0">${esc(chest ? I.done_ch : I.done)}</p></div>
<p class="foot">${esc(I.made)}</p></body></html>`;
}

/* size inputs; each also gets a slider for one finger */
const inputs = {W:$("#bxW"), D:$("#bxD"), H:$("#bxH")}, sliders = {};
const paint = r => r.style.setProperty("--p", ((r.value - r.min) / ((r.max - r.min) || 1) * 100) + "%");
Object.keys(inputs).forEach(k => {
  const r = document.createElement("input"); r.type = "range"; r.className = "bx-range"; r.step = 1; r.tabIndex = -1; r.setAttribute("aria-hidden", "true");
  inputs[k].closest("label").after(r); sliders[k] = r;
  r.addEventListener("input", () => { inputs[k].value = r.value; paint(r); inputs[k].dispatchEvent(new Event("input")); });
  r.addEventListener("change", () => inputs[k].dispatchEvent(new Event("change")));
  inputs[k].addEventListener("input", () => { r.value = inputs[k].value; paint(r); });
});
const lim = k => {
  if(k === "H") return S.type === "chest" ? [chestMinH(S.drawers, S.t), LIM.H[1]] : LIM.H;
  const other = S[k === "W" ? "D" : "W"];   /* special order: one side up to 290, the other up to 400 */
  return [LIM[k][0], S.form === "sq" || other > SPEC_MAX[0] ? SPEC_MAX[0] : SPEC_MAX[1]];
};
function syncInputs(){
  Object.keys(inputs).forEach(k => { inputs[k].value = S[k]; inputs[k].min = lim(k)[0]; inputs[k].max = lim(k)[1];
    const r = sliders[k]; if(r){ r.min = lim(k)[0]; r.max = lim(k)[1]; r.value = S[k]; r.disabled = inputs[k].disabled; paint(r); } });
  inputs.D.disabled = S.form === "sq";
  inputs.D.closest("label").classList.toggle("off", S.form === "sq");
}
const sizeChanged = () => { compInputs(); if(view === "in") renderInside(); schedule(); };
Object.keys(inputs).forEach(k => {
  const el = inputs[k];
  el.addEventListener("input", () => {
    const v = Math.round(parseFloat(el.value)), [a, b] = lim(k);
    if(v >= a && v <= b){ S[k] = v; if(S.form === "sq" && k === "W"){ S.D = v; inputs.D.value = v; } sizeChanged(); }
  });
  el.addEventListener("change", () => {
    const [a, b] = lim(k), v = clamp(Math.round(parseFloat(el.value) || S[k]), a, b);
    S[k] = v; if(S.form === "sq" && k === "W") S.D = v; syncInputs(); sizeChanged();
  });
});

/* ---------- order form ---------- */
const form = $("#kcForm"), err = $("#kcErr");
const val = n => (form.elements[n].value || "").trim();
let countryTouched = false;
const waLink = () => "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(KD.t("wa_msg") + "\n" + describe(KD.lang));
const fail = (msg, field) => KD.fieldError(form, err, msg, field);

form.addEventListener("submit", async e => {
  e.preventDefault();
  err.textContent = "";
  for(const n of ["name", "phone", "email", "street", "zip", "city", "country"]){
    if(!val(n)){ fail(KD.t("e_req"), form.elements[n]); return; }
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val("email"))){ fail(KD.t("e_email"), form.elements.email); return; }
  if(S.text.trim() === "Karlo" && S.faces.length){   /* the sample text is still there: make sure it is wanted */
    const tx = $("#bxText") || document.querySelector("[name=text]");
    if(!form._karloOk){ form._karloOk = 1; fail(({ru:"На изделии будет надпись-пример «Karlo». Замените её на свою или нажмите «Отправить» ещё раз, если так и задумано.", uk:"На виробі буде напис-приклад «Karlo». Замініть його на свій або натисніть «Надіслати» ще раз, якщо так і задумано.", fi:"Tuotteeseen kaiverretaan esimerkkiteksti «Karlo». Vaihda omaan tai lähetä uudelleen, jos se on tarkoitus.", en:"The sample text «Karlo» will be engraved. Change it to your own, or press Send again if that is intended."})[KD.lang], tx); return; }
  }
  const asm = form.elements.asm.value;
  if(!asm){ fail(KD.t("e_asm")); $(".bx-asm").classList.add("need"); $(".bx-asm").scrollIntoView({behavior:"smooth", block:"center"}); return; }
  if(!form.elements.consent.checked){ fail(KD.t("e_consent"), form.elements.consent); return; }
  if(!current) return;
  if(val("website")){ done(""); return; }

  const btn = $("#kcSend"), label = $("span", btn), chest = S.type === "chest", H = current.M.p.H;
  btn.disabled = true; label.textContent = KD.t("o_sending");
  const client = val("comment");
  const payload = {
    name:val("name"), phone:val("phone"), email:val("email"),
    street:val("street"), zip:val("zip"), city:val("city"), country:val("country"),
    qty:Math.max(1, Math.min(500, parseInt(val("qty"), 10) || 1)),
    comment:describe("ru") + (KD.promo() ? `\nПромокод из игры: ${KD.promo().code} (${KD.promo().pct === 100 ? "бесплатно" : "−" + KD.promo().pct + " %"})` : "") + (client ? "\n— " + client : ""), promo:KD.promo() ? KD.promo().code : "",
    shape:"box", shape_name:chest ? T.ru.chest : T.ru.box + " " + (S.form === "sq" ? T.ru.f_sq : T.ru.f_rect).toLowerCase(),
    font:S.font, font_name:FONTS[S.font].name, wood:S.wood, wood_name:KD.t("w_" + S.wood),
    line1:KD.t(chest ? "ord_ch" : "ord_l1").slice(0, 14), line2:`${S.W}×${S.D}×${H} mm`.slice(0, 14), size_mm:`${S.W}x${S.D}x${H}`,
    box:{type:S.type, w:S.W, d:S.D, h:H, ply:S.t, pattern:S.pat, text:S.text.trim(), position:FACES.filter(f => S.faces.includes(f)), anchor:Object.fromEntries(FACES.filter(f => S.faces.includes(f)).map(f => [f, ancOf(f)])),
         sheets:layout(current.M).sheets ? layout(current.M).n : 0, special:!layout(current.M).sheets,
         material_eur:layout(current.M).sheets ? layout(current.M).n * SHEET_EUR : null,
         drawers:chest ? S.drawers : 0, assembly:asm, handle:S.handle, compartments_w:chest ? [] : comps("dv"), compartments_d:chest ? [] : comps("dh")},
    svg:laserSVG(current.M), dxf:laserDXF(current.M), instr:asm === "kit" ? instrHTML(current.M, KD.lang) : "", png:pngData(), lang:KD.lang, page:location.href, website:""
  };
  try{
    /* signed in: the order goes through the account (the certificate is checked on the server) */
    const j = window.KDShop && KDShop.on() ? await KDShop.order(payload)
      : await (await fetch(ORDER_ENDPOINT, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(payload)})).json();
    if(!j.ok) throw new Error(j.error || "error");
    done(j.order || "");
  }catch(ex){
    fail(KD.esc(KD.t("e_net")) + ` <a class="lnk" href="${waLink()}" target="_blank" rel="noopener">${KD.esc(KD.t("wa_send"))} →</a>`);
  }finally{
    btn.disabled = false; label.textContent = KD.t("o_send");
  }
});
/* for the cart (assets/js/kd-shop.js): this box, ready to be ordered later (the assembly choice is taken from the form) */
/* «try it on» (kd-tryon.js): the box alone, transparent, from the chosen angle; model units are mm */
window.KDTryInfo = {angles:true, name:"box"};
window.KDAr = {place:"floor", name:"Karlo box", get:() => window.BX3D && BX3D.root()};
window.KDTrySrc = (yaw, pitch) => (window.BX3D && BX3D.snap && current) ? BX3D.snap(current.M, current.img, S.wood, [{show:"all", th:.62 + yaw, ph:.98 - pitch}], {w:1200, h:1200, bg:"none", type:"image/png", px:true})[0] : null;
window.KDBuild = {kind:"box", ready:() => !!current,
  check:() => { if(form.elements.asm.value) return ""; $(".bx-asm").classList.add("need"); $(".bx-asm").scrollIntoView({behavior:"smooth", block:"center"}); return KD.t("e_asm"); },
  item:() => {
  const chest = S.type === "chest", H = current.M.p.H, asm = form.elements.asm.value;
  const it = {kind:"box", wood:S.wood, title:`${KD.t(chest ? "chest" : "box")} ${S.W}×${S.D}×${H} mm`, desc:describe(KD.lang), note:describe("ru"), png:pngData(),
    payload:{svg:laserSVG(current.M), dxf:laserDXF(current.M), instr:asm === "kit" ? instrHTML(current.M, KD.lang) : "", png:pngData(), size_mm:`${S.W}x${S.D}x${H}`,
      font:FONTS[S.font].name, line1:S.text.trim().slice(0, 40), shape:chest ? T.ru.chest : T.ru.box}};
  return it;
}};
/* «I'll assemble it» / «Assembled»; the guide can be looked at right away */
form.addEventListener("change", e => {
  if(e.target.name !== "asm") return;
  $(".bx-asm").classList.remove("need"); $("#bxInstr").hidden = e.target.value !== "kit"; summary();
});
$("#bxInstr").addEventListener("click", () => {
  if(!current) return;
  const w = window.open("", "_blank"); if(!w) return;
  const html = instrHTML(current.M, KD.lang).replace("{{NUM}}", "—").replace("{{PNG}}", pngData());
  w.document.open(); w.document.write(html); w.document.close();
});
function done(num){
  $("#kcNum").textContent = num; $("#kcNumRow").hidden = !num;
  form.hidden = true; $("#kcDone").hidden = false;
  $("#kcDone").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth", block:"center"});
}
$("#kcAgain").addEventListener("click", () => {
  form.reset(); countryTouched = false; form.elements.country.value = KD.t("country_def"); $("#bxInstr").hidden = true; summary();
  form.hidden = false; $("#kcDone").hidden = true;
  $("#build").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth"});
});
form.elements.country.addEventListener("input", () => { countryTouched = true; });
form.elements.qty.addEventListener("input", () => current && price(current.M));

/* ---------- wire up ---------- */
buildOptions(); syncInputs();
document.addEventListener("change", e => {
  const t = e.target;
  if(t.name === "form"){ S.form = t.value; if(S.form === "sq"){ S.W = Math.min(S.W, SPEC_MAX[0]); S.D = S.W; } else if(S.D === S.W) S.D = Math.max(LIM.D[0], Math.round(S.W * .6)); syncInputs(); sizeChanged(); }
  else if(t.name === "type"){ S.type = t.value; applyType(); sizeChanged(); }
  else if(t.name === "drawers" || t.name === "t"){ S[t.name] = +t.value; if(S.type === "chest") S.H = Math.max(S.H, chestMinH(S.drawers, S.t)); syncInputs(); sizeChanged(); }
  else if(t.name === "handle"){ S.handle = t.value; sizeChanged(); }
  else if(["wood", "pat", "font"].includes(t.name)){ S[t.name] = t.value; schedule(); }
});
const txt = $("#bxText"), cnt = $("#bxCnt");
txt.value = S.text; cnt.textContent = S.text.length + "/" + MAX_CHARS;
txt.addEventListener("input", () => { S.text = KD.engraveText(txt, $("#bxTextNote")); cnt.textContent = txt.value.length + "/" + MAX_CHARS; schedule(); });
document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));
if("ResizeObserver" in window) new ResizeObserver(() => { if(view === "3d") schedule(); }).observe(stage); else addEventListener("resize", schedule);
KD.onLang(() => { if(!countryTouched) form.elements.country.value = KD.t("country_def"); if(view === "in") renderInside(); schedule(); });
/* ---------- builder panel: tabs, swipe between groups, «i» for the longer notes ---------- */
const panesEl = $("#bxPanes"), panes = Array.from(document.querySelectorAll(".bx-pane")), tabs = Array.from(document.querySelectorAll(".bx-tabs [role=tab]"));
let pane = 0;
function fitPanes(){ const p = panes[pane]; if(p) panesEl.style.height = p.offsetHeight + "px"; }
function markTab(i){
  pane = i;
  tabs.forEach((b, j) => { b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; });
  panes.forEach((p, j) => { p.inert = j !== i; });
  const b = tabs[i], line = $(".bx-tabline");
  if(b && line){ line.style.width = b.offsetWidth + "px"; line.style.transform = `translateX(${b.offsetLeft}px)`; }
  if(b) b.scrollIntoView({block:"nearest", inline:"center", behavior:"smooth"});
  fitPanes();
  if(typeof engraveSync === "function") engraveSync(true);
}
function goPane(i, smooth = true){
  i = Math.max(0, Math.min(panes.length - 1, i));
  panesEl.scrollTo({left:panes[i].offsetLeft - panes[0].offsetLeft, behavior:smooth && !KD.reduce.matches ? "smooth" : "auto"});
  markTab(i);
  if(document.body.classList.contains("bx-editor")){ $(".bx-ctrl").scrollTo({top:0, behavior:"smooth"}); return; }
  /* bring the top of the new group into view, just under the tabs */
  const tb = $(".bx-tabs").getBoundingClientRect(), top = panesEl.getBoundingClientRect().top;
  if(top < tb.bottom - 1 || top > innerHeight * .8) window.scrollBy({top:top - tb.bottom - 8, behavior:"smooth"});
}
tabs.forEach((b, i) => b.addEventListener("click", () => goPane(i)));
$(".bx-tabs").addEventListener("keydown", e => {
  const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if(!d) return;
  e.preventDefault(); goPane(pane + d); tabs[pane].focus();
});
let st = 0;
panesEl.addEventListener("scroll", () => { clearTimeout(st); st = setTimeout(() => {
  const i = Math.round(panesEl.scrollLeft / panesEl.clientWidth); if(i !== pane) markTab(i); }, 80); }, {passive:true});
panesEl.addEventListener("click", e => {
  const b = e.target.closest("[data-go]"); if(!b) return;
  if(+b.dataset.go > 0 && pane === panes.length - 1){ $("#order").scrollIntoView({behavior:"smooth"}); return; }
  goPane(pane + +b.dataset.go);
});
new ResizeObserver(fitPanes).observe(panesEl);
panes.forEach(p => new ResizeObserver(() => { if(p === panes[pane]) fitPanes(); }).observe(p));
addEventListener("resize", () => { panesEl.scrollLeft = panes[pane].offsetLeft - panes[0].offsetLeft; markTab(pane); });
/* notes marked .tip fold behind a small «i» next to the group title */
document.querySelectorAll(".bx-pane .tip").forEach(p => {
  const fsx = p.closest("fieldset"), lg = fsx && fsx.querySelector("legend"); if(!lg) return;
  let btn = lg.querySelector(".bx-i");
  if(!btn){
    if(lg.dataset.i18n){ const sp = document.createElement("span"); sp.dataset.i18n = lg.dataset.i18n; sp.textContent = lg.textContent; lg.removeAttribute("data-i18n"); lg.textContent = ""; lg.append(sp); }
    btn = document.createElement("button"); btn.type = "button"; btn.className = "bx-i"; btn.setAttribute("aria-expanded", "false");
    btn.dataset.i18nAttr = "aria-label:tb_tip"; btn.setAttribute("aria-label", KD.t("tb_tip") || "i"); btn.textContent = "i"; lg.appendChild(btn);
    btn.addEventListener("click", () => { const on = btn.getAttribute("aria-expanded") !== "true"; btn.setAttribute("aria-expanded", String(on));
      fsx.classList.toggle("tips-on", on); fitPanes(); }); }
});
/* ---------- editor: full screen, the box on the left, the tools on the right (like a CAD program) ---------- */
const ed = {on:false, scroll:0};
function editor(on){
  if(on === ed.on) return;
  ed.on = on;
  const B = document.body;
  if(on){
    ed.scroll = scrollY;
    B.classList.add("bx-editor"); B.classList.remove("bx-edhidden");
    const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if(rq) Promise.resolve(rq.call(el, {navigationUI:"hide"})).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape")).catch(() => {});
    B.classList.add("bx-rothint"); setTimeout(() => B.classList.remove("bx-rothint"), 4200);
  }else{
    B.classList.remove("bx-editor", "bx-edhidden", "bx-rothint");
    try{ if(screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); }catch(e){}
    const fs = document.fullscreenElement || document.webkitFullscreenElement, ex = document.exitFullscreen || document.webkitExitFullscreen;
    if(fs && ex) Promise.resolve(ex.call(document)).catch(() => {});
    scrollTo(0, ed.scroll);
  }
  setTimeout(() => { markTab(pane); schedule(); }, 60);
}
$("#bxEdit").addEventListener("click", () => editor(true));
$(".bx-edexit").addEventListener("click", () => editor(false));
$(".bx-edhide").addEventListener("click", () => { document.body.classList.add("bx-edhidden"); setTimeout(schedule, 420); });
$(".bx-edshow").addEventListener("click", () => { document.body.classList.remove("bx-edhidden"); setTimeout(() => { markTab(pane); schedule(); }, 420); });
["fullscreenchange", "webkitfullscreenchange"].forEach(n => document.addEventListener(n, () => {
  if(ed.on && !(document.fullscreenElement || document.webkitFullscreenElement) && ed.fs) editor(false);
  ed.fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
}));
addEventListener("keydown", e => { if(e.key === "Escape" && ed.on && !ed.fs) editor(false); });
/* the order button inside the editor leaves it first */
document.addEventListener("click", e => { if(ed.on && e.target.closest('a[href="#order"], .bx-pane:last-child .bx-next')) editor(false); }, true);

/* ---------- where the text goes: tap a part in 3D, then one of nine points ---------- */
const navF = document.createElement("div"); navF.className = "bx-navf"; navF.hidden = true; stage.appendChild(navF);
let navClosed = false;
const navGrid = () => `<div class="nv9" role="radiogroup">` + ANCHORS.map(a =>
  `<button type="button" role="radio" data-anc="${a}" aria-checked="${a === ancOf(S.act)}" aria-label="${KD.esc(KD.t("an_" + a))}"><i></i></button>`).join("") + `</div>`;
const faceName = k => KD.t(FACE_KEY(k));
function renderNav(){
  const has = S.faces.includes(S.act), esc = KD.esc;
  $("#bxPos").innerHTML = FACES.map(k => `<button type="button" class="bx-fc${S.faces.includes(k) ? " on" : ""}${has && k === S.act ? " act" : ""}" data-face="${k}" aria-pressed="${S.faces.includes(k)}">${esc(faceName(k))}</button>`).join("");
  $("#bxNv").innerHTML = has ? `<p class="bx-nvl">${esc(KD.t("nv_t"))}: <b>${esc(faceName(S.act))}</b></p>` + navGrid() : `<p class="note">${esc(KD.t("nv_none"))}</p>`;
  navF.innerHTML = `<div class="nvf-h"><span><small>${esc(KD.t("nv_t"))}</small><b>${has ? esc(faceName(S.act)) : "—"}</b></span>` +
    `<button type="button" class="nvf-x" aria-label="${esc(KD.t("nv_close"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>` +
    (has ? navGrid() + `<button type="button" class="nvf-rm" data-rm="${S.act}">${esc(KD.t("nv_rm"))}</button><p>${esc(KD.t("nv_hint"))}</p>` : `<p class="nvf-none">${esc(KD.t("nv_none"))}</p>`);
}
function engraveSync(look){
  const on = !!panes[pane] && panes[pane].dataset.pane === "text" && view === "3d";
  if(!on) navClosed = false;
  if(window.BX3D && BX3D.engrave) BX3D.engrave(on, S.faces, S.faces.includes(S.act) ? S.act : null, look);
  navF.hidden = !on || !window.BX3D || navClosed;
}
/* a tap on a wall (on the model or on its button): a new wall gets the text and is the one being placed;
   a chosen wall becomes the one being placed; a second tap on the one being placed takes the text off it */
function tapFace(k, look){
  if(!S.faces.includes(k)){ S.faces.push(k); S.act = k; }
  else if(S.act !== k) S.act = k;
  else { S.faces = S.faces.filter(f => f !== k); S.act = S.faces[S.faces.length - 1] || null; }
  navClosed = false; renderNav(); engraveSync(look && S.faces.includes(k)); schedule();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-anc]");
  if(b){ if(S.act){ S.anc[S.act] = b.dataset.anc; renderNav(); schedule(); } return; }
  const fb = e.target.closest("[data-face]");
  if(fb){ tapFace(fb.dataset.face, true); return; }
  const rm = e.target.closest("[data-rm]");
  if(rm){ S.act = rm.dataset.rm; tapFace(rm.dataset.rm, false); return; }
  if(e.target.closest(".nvf-x")){ navClosed = true; navF.hidden = true; }
});
document.addEventListener("bx3d:pick", e => tapFace(e.detail, false));
KD.onLang(renderNav);
renderNav();
panes.forEach((p, i) => { const d = p.querySelector(".bx-dots"); if(d) d.textContent = (i + 1) + " / " + panes.length; });
markTab(0);

/* the real 3D view (box3d.js) takes over the canvas once it has loaded */
document.addEventListener("bx3d:ready", () => { cv.hidden = true; BX3D.active(view === "3d"); engraveSync(false); schedule(); });
KD.page(T);
applyType(); compInputs();
update();
setTimeout(() => Object.keys(FONTS).forEach(k => loadFont(k).catch(() => {})), 1200);

/* for testing from the console */
window.BX = {svg:() => current && laserSVG(current.M), plan:() => current && planSVG(current.M), png:() => current && pngData(),
  state:S, model:() => current && current.M, params, cparams, buildParts, chestParts, lidArt, PATTERNS, CORNER, FULL, offsetPoly, layout, setView, setCount,
  set:(o) => { Object.assign(S, o); S.t = 3; applyType(); compInputs(); if(view === "in") renderInside(); return update(); }};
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
