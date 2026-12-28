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
en:{b_top:"Opening",top_one:"One lid",top_tab:"Lid with a finger tab",top_two:"Two halves",top_open:"No lid",top_note:"Two halves open to the left and to the right like wings; they turn in round holes of the front and back walls.",tb_feet:"Feet",b_feet:"Feet",b_fh:"Height of the feet",ft_none:"No feet",ft_cone:"Cone",ft_step:"Steps",ft_hour:"Hourglass",ft_bell:"Bell",ft_ball:"Ball",ft_vase:"Vase",ft_turned:"Turned",ft_paw:"Paw",ft_bracket:"Straight plinth",ft_arch:"Arch",ft_wave:"Wave",ft_scallop:"Scallops",ft_ogee:"Ogee",ft_hearts:"Hearts",ft_note:"A foot is two plywood plates pushed into each other crosswise; a plinth is four plates joined at the corners. Their tabs press into slots in the bottom, no glue.",ft_small:"Feet need a box of at least 70 × 70 mm.",h_open:"A box without a lid has no handle.",cell:"Compartment",in_tip:"Tap a wall to take it out or put it back. Tap a compartment to set its exact size.",cut_n:"walls taken out",cell_w:"Width, mm",cell_d:"Depth, mm",cell_x:"Close",fc_lid:"Lid",fc_top:"Top",fc_front:"Front",fc_dr:"Top drawer",fc_back:"Back",fc_left:"Left",fc_right:"Right",fc_bottom:"Bottom",nv_rm:"Remove from here",nv_hint:"Tap any wall — you can choose several",nv_none:"Tap a wall of the box — the text appears on it",nv_t:"Text on",b_pos:"Where to engrave",pos_hint:"Tap the walls on the 3D model or here — the text can go on several. The dots choose its place on the highlighted wall.",ed_open:"Editor",ed_t:"Editor",ed_done:"Done",ed_hide:"Hide the panel",ed_show:"Show the panel",ed_rot:"Turn the phone sideways — the box on the left, the tools on the right",pos_lid:"Lid",pos_top:"Top",an_tl:"top left",an_tc:"top centre",an_tr:"top right",an_ml:"middle left",an_mc:"centre",an_mr:"middle right",an_bl:"bottom left",an_bc:"bottom centre",an_br:"bottom right",nv_close:"Close",tb_handle:"Handle",b_handle:"Handle",h_note:"The handle is a separate plywood piece: its two tabs press tightly into slots in the lid (or in the front of every drawer), no glue. Without a handle the drawers keep the round finger pull.",h_none:"No handle",h_arch:"Arch",h_bracket:"Bracket",h_gothic:"Gothic",h_wave:"Wave",h_deco:"Art deco",h_saddle:"Saddle",h_cloud:"Cloud",h_knob:"Half-moon",h_crown:"Crown",h_leaf:"Leaf",tb_shape:"Shape",tb_size:"Size",tb_mat:"Material",tb_in:"Inside",tb_pat:"Pattern",tb_text:"Text",tb_prev:"Back",tb_next:"Next",tb_tip:"More about it",as_t:"How should we send it?",as_kit:"I'll assemble it",as_kit_d:"A kit of laser-cut parts with a printed guide. Goes together without glue — the joints are tight.",as_ready:"Assembled",as_ready_d:"We assemble and check it, and send you the finished box.",as_view:"See the assembly guide",e_asm:"Please choose: a kit to assemble yourself or assembled.",as_kit_s:"kit of parts, client assembles (+ guide)",as_ready_s:"assembled",g_lid:"Tap the lid",g_dr:"Tap a drawer",g_rot:"Drag to turn",g_open:"Open",g_close:"Close",b_type:"Type",ty_lid:"Hinged lid",ty_chest:"With drawers",b_dr:"Drawers",dr2:"2 drawers",dr3:"3 drawers",dr_note:"The drawers pull out to the front and slide on thin 3 mm rails. Everything goes together with tight finger joints and slots — no glue or screws needed.",min_h:"For {n} drawers the height starts at {h} mm.",b_div:"Dividers",dv_v:"Vertical",dv_vs:"front to back",dv_h:"Horizontal",dv_hs:"left to right",dv_hint:"Drag the dividers with your finger in the «Inside» view, or type the size of each compartment.",cmp_w:"Compartments across, mm",cmp_d:"Compartments front to back, mm",v_in:"Inside",in_front:"front",dv_none:"Add dividers to plan the inside",pos_tb:"Top, bottom",pos_tc:"Top, centre",pos_dr:"Top drawer",b_pat_top:"Pattern on top",inner_dr:"Inside a drawer",chest:"Chest of drawers",ord_ch:"Chest",kick:"Karlo Production · Box builder",h1:"Create your own <em>box</em>",
 lead:"Choose a box with a hinged lid or a chest with drawers — or both in one — set the size, dividers and a pattern, add your words. We cut and engrave it with a laser in Tampere and send it to you.",
 n_build:"Builder",n_order:"Order",
 b_form:"Shape",f_sq:"Square",f_rect:"Rectangular",
 b_size:"Size, mm (outside)",s_w:"Width",s_d:"Depth",s_h:"Height",s_note:"Width and depth 40–280 mm, height 25–150 mm. Up to 290 × 400 mm as a special order.",inner:"Inside",
 b_ply:"Plywood",ply2:"2 mm · light",ply3:"3 mm · sturdy",
 b_wood:"Wood",w_birch:"Birch",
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
fi:{b_top:"Avaaminen",top_one:"Yksi kansi",top_tab:"Kansi sormikielekkeellä",top_two:"Kaksi puolikasta",top_open:"Ilman kantta",top_note:"Puolikkaat avautuvat vasemmalle ja oikealle kuin siivet; ne kääntyvät etu- ja takaseinän pyöreissä rei’issä.",tb_feet:"Jalat",b_feet:"Jalat",b_fh:"Jalkojen korkeus",ft_none:"Ei jalkoja",ft_cone:"Kartio",ft_step:"Porras",ft_hour:"Tiimalasi",ft_bell:"Kello",ft_ball:"Pallo",ft_vase:"Maljakko",ft_turned:"Sorvattu",ft_paw:"Käpälä",ft_bracket:"Suora jalusta",ft_arch:"Kaari",ft_wave:"Aalto",ft_scallop:"Simpukka",ft_ogee:"Koukero",ft_hearts:"Sydämet",ft_note:"Jalka on kaksi vanerilevyä ristikkäin; jalusta on neljä kulmista liitettyä levyä. Tapit painetaan pohjan uriin, ilman liimaa.",ft_small:"Jalkoihin tarvitaan vähintään 70 × 70 mm:n rasia.",h_open:"Kannettomassa rasiassa ei ole kahvaa.",cell:"Lokero",in_tip:"Napauta seinää, niin se poistuu tai palaa. Napauta lokeroa ja anna sen tarkka koko.",cut_n:"seiniä poistettu",cell_w:"Leveys, mm",cell_d:"Syvyys, mm",cell_x:"Sulje",fc_lid:"Kansi",fc_top:"Kansilevy",fc_front:"Etuseinä",fc_dr:"Ylin laatikko",fc_back:"Takaseinä",fc_left:"Vasen",fc_right:"Oikea",fc_bottom:"Pohja",nv_rm:"Poista tästä",nv_hint:"Napauta mitä tahansa seinää — voit valita useita",nv_none:"Napauta rasian seinää — teksti ilmestyy siihen",nv_t:"Teksti",b_pos:"Kaiverruksen paikka",pos_hint:"Napauta seiniä 3D-mallissa tai tässä — tekstin voi laittaa useaan kohtaan. Pisteillä valitset paikan korostetulla seinällä.",ed_open:"Editori",ed_t:"Editori",ed_done:"Valmis",ed_hide:"Piilota paneeli",ed_show:"Näytä paneeli",ed_rot:"Käännä puhelin vaakaan — rasia vasemmalla, työkalut oikealla",pos_lid:"Kansi",pos_top:"Kansilevy",an_tl:"ylhäällä vasemmalla",an_tc:"ylhäällä keskellä",an_tr:"ylhäällä oikealla",an_ml:"keskellä vasemmalla",an_mc:"keskellä",an_mr:"keskellä oikealla",an_bl:"alhaalla vasemmalla",an_bc:"alhaalla keskellä",an_br:"alhaalla oikealla",nv_close:"Sulje",tb_handle:"Kahva",b_handle:"Kahva",h_note:"Kahva on erillinen vaneriosa: sen kaksi tappia painetaan tiukasti kannen (tai jokaisen laatikon etuseinän) uriin, ilman liimaa. Ilman kahvaa laatikoissa on pyöreä sormiote.",h_none:"Ei kahvaa",h_arch:"Kaari",h_bracket:"Sanka",h_gothic:"Goottilainen",h_wave:"Aalto",h_deco:"Art deco",h_saddle:"Satula",h_cloud:"Pilvi",h_knob:"Puolikuu",h_crown:"Kruunu",h_leaf:"Lehti",tb_shape:"Muoto",tb_size:"Koko",tb_mat:"Materiaali",tb_in:"Sisältä",tb_pat:"Kuvio",tb_text:"Teksti",tb_prev:"Takaisin",tb_next:"Seuraava",tb_tip:"Lisätietoa",as_t:"Miten lähetämme?",as_kit:"Kokoan itse",as_kit_d:"Sarja valmiiksi leikattuja osia ja painettu ohje. Kootaan ilman liimaa — liitokset ovat tiukat.",as_ready:"Koottuna",as_ready_d:"Kokoamme ja tarkistamme sen ja lähetämme valmiin rasian.",as_view:"Katso kokoamisohje",e_asm:"Valitse: kokoatko itse vai koottuna.",as_kit_s:"osasarja, asiakas kokoaa (+ ohje)",as_ready_s:"koottuna",g_lid:"Napauta kantta",g_dr:"Napauta laatikkoa",g_rot:"Pyöritä vetämällä",g_open:"Avaa",g_close:"Sulje",b_type:"Tyyppi",ty_lid:"Saranakansi",ty_chest:"Laatikoilla",b_dr:"Laatikot",dr2:"2 laatikkoa",dr3:"3 laatikkoa",dr_note:"Laatikot vedetään eteenpäin ja ne liukuvat ohuilla 3 mm kiskoilla. Kaikki kootaan tiukoilla sormiliitoksilla ja urilla — ei liimaa eikä ruuveja.",min_h:"{n} laatikolle korkeus on vähintään {h} mm.",b_div:"Väliseinät",dv_v:"Pystysuuntaiset",dv_vs:"edestä taakse",dv_h:"Vaakasuuntaiset",dv_hs:"vasemmalta oikealle",dv_hint:"Siirrä väliseiniä sormella «Sisältä»-näkymässä tai kirjoita lokeroiden koot.",cmp_w:"Lokerot leveyssuunnassa, mm",cmp_d:"Lokerot syvyyssuunnassa, mm",v_in:"Sisältä",in_front:"edessä",dv_none:"Lisää väliseiniä suunnitellaksesi sisätilan",pos_tb:"Kansi, alhaalla",pos_tc:"Kansi, keskellä",pos_dr:"Ylin laatikko",b_pat_top:"Kuvio päällä",inner_dr:"Laatikon sisämitat",chest:"Laatikosto",ord_ch:"Laatikosto",kick:"Karlo Production · Rasian suunnittelu",h1:"Suunnittele oma <em>rasia</em>",
 lead:"Valitse saranakantinen rasia, laatikosto tai molemmat yhdessä, aseta koko, väliseinät ja kuvio ja lisää omat sanasi. Leikkaamme ja kaiverramme sen laserilla Tampereella ja lähetämme sen sinulle.",
 n_build:"Suunnittelu",n_order:"Tilaus",
 b_form:"Muoto",f_sq:"Neliö",f_rect:"Suorakulmio",
 b_size:"Koko, mm (ulkomitat)",s_w:"Leveys",s_d:"Syvyys",s_h:"Korkeus",s_note:"Leveys ja syvyys 40–280 mm, korkeus 25–150 mm. Erikoistilauksena enintään 290 × 400 mm.",inner:"Sisämitat",
 b_ply:"Vaneri",ply2:"2 mm · kevyt",ply3:"3 mm · tukeva",
 b_wood:"Puu",w_birch:"Koivu",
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
ru:{b_top:"Как открывается",top_one:"Цельная крышка",top_tab:"Крышка с язычком",top_two:"Две половинки",top_open:"Без крышки",top_note:"Половинки открываются влево и вправо, как крылья: они поворачиваются в круглых отверстиях передней и задней стенок.",tb_feet:"Ножки",b_feet:"Ножки",b_fh:"Высота ножек",ft_none:"Без ножек",ft_cone:"Конус",ft_step:"Ступеньки",ft_hour:"Песочные часы",ft_bell:"Колокол",ft_ball:"Шар",ft_vase:"Ваза",ft_turned:"Точёная",ft_paw:"Лапа",ft_bracket:"Прямой цоколь",ft_arch:"Арка",ft_wave:"Волна",ft_scallop:"Фестоны",ft_ogee:"Фигурный",ft_hearts:"Сердечки",ft_note:"Ножка — две пластины из фанеры, вставленные друг в друга крестом; цоколь — четыре пластины, соединённые по углам. Шипы плотно входят в прорези дна, без клея.",ft_small:"Для ножек нужна коробочка не меньше 70 × 70 мм.",h_open:"У коробочки без крышки ручки нет.",cell:"Отсек",in_tip:"Коснитесь стенки — она уберётся или вернётся. Коснитесь отсека, чтобы задать его точный размер.",cut_n:"убрано стенок",cell_w:"Ширина, мм",cell_d:"Глубина, мм",cell_x:"Закрыть",fc_lid:"Крышка",fc_top:"Верх",fc_front:"Передняя",fc_dr:"Верхний ящик",fc_back:"Задняя",fc_left:"Левая",fc_right:"Правая",fc_bottom:"Дно",nv_rm:"Убрать отсюда",nv_hint:"Нажми на любую стенку — можно на несколько",nv_none:"Нажми на стенку коробочки — на ней появится надпись",nv_t:"Надпись",b_pos:"Где разместить",pos_hint:"Нажимай на стенки на 3D-модели или здесь — надпись можно поставить на несколько. Точки выбирают её место на подсвеченной стенке.",ed_open:"Редактор",ed_t:"Редактор",ed_done:"Готово",ed_hide:"Скрыть панель",ed_show:"Показать панель",ed_rot:"Поверни телефон горизонтально — слева изделие, справа инструменты",pos_lid:"Крышка",pos_top:"Верх",an_tl:"вверху слева",an_tc:"вверху по центру",an_tr:"вверху справа",an_ml:"посередине слева",an_mc:"по центру",an_mr:"посередине справа",an_bl:"внизу слева",an_bc:"внизу по центру",an_br:"внизу справа",nv_close:"Закрыть",tb_handle:"Ручка",b_handle:"Ручка",h_note:"Ручка — отдельная деталь из фанеры: два её шипа туго входят в прорези крышки (или передней стенки каждого ящика), без клея. Без ручки у ящиков остаётся полукруглая выемка для пальца.",h_none:"Без ручки",h_arch:"Арка",h_bracket:"Скоба",h_gothic:"Готика",h_wave:"Волна",h_deco:"Ар-деко",h_saddle:"Ладья",h_cloud:"Облачко",h_knob:"Полумесяц",h_crown:"Корона",h_leaf:"Лист",tb_shape:"Форма",tb_size:"Размер",tb_mat:"Материал",tb_in:"Внутри",tb_pat:"Узор",tb_text:"Надпись",tb_prev:"Назад",tb_next:"Далее",tb_tip:"Подробнее",as_t:"Как прислать?",as_kit:"Соберу сам",as_kit_d:"Набор готовых вырезанных деталей и печатная инструкция. Собирается без клея — детали садятся туго.",as_ready:"В сборе",as_ready_d:"Соберём и проверим сами, пришлём готовую коробочку.",as_view:"Посмотреть инструкцию по сборке",e_asm:"Выберите: соберёте сами или прислать в сборе.",as_kit_s:"набор деталей, соберёт сам (+ инструкция)",as_ready_s:"в сборе",g_lid:"Нажми на меня",g_dr:"Нажми на ящик",g_rot:"Крути пальцем",g_open:"Открыть",g_close:"Закрыть",b_type:"Тип",ty_lid:"С откидной крышкой",ty_chest:"С выдвижными ящиками",b_dr:"Ящики",dr2:"2 ящика",dr3:"3 ящика",dr_note:"Ящики выдвигаются вперёд и скользят по тонким направляющим 3 мм. Всё собирается на шипах и пазах с тугой посадкой — без клея и шурупов.",min_h:"Для {n} ящиков высота — от {h} мм.",b_div:"Перегородки",dv_v:"Вертикальные",dv_vs:"спереди назад",dv_h:"Горизонтальные",dv_hs:"слева направо",dv_hint:"Двигайте перегородки пальцем на схеме «Внутри» или впишите размер каждого отсека.",cmp_w:"Отсеки по ширине, мм",cmp_d:"Отсеки по глубине, мм",v_in:"Внутри",in_front:"перед",dv_none:"Добавьте перегородки, чтобы спланировать отсеки",pos_tb:"Верх, снизу",pos_tc:"Верх, по центру",pos_dr:"Верхний ящик",b_pat_top:"Узор сверху",inner_dr:"Ящик внутри",chest:"Шкатулка с ящиками",ord_ch:"Шкатулка",kick:"Karlo Production · Конструктор коробочек",h1:"Создай свою <em>коробочку</em>",
 lead:"Выберите коробочку с крышкой на петлях или шкатулку с ящиками, или всё вместе, задайте размер, перегородки и узор, добавьте свои слова. Мы вырежем и выгравируем всё лазером в Тампере и отправим вам.",
 n_build:"Конструктор",n_order:"Заказ",
 b_form:"Форма",f_sq:"Квадратная",f_rect:"Прямоугольная",
 b_size:"Размер, мм (снаружи)",s_w:"Ширина",s_d:"Глубина",s_h:"Высота",s_note:"Ширина и глубина 40–280 мм, высота 25–150 мм. До 290 × 400 мм — спецзаказ.",inner:"Внутри",
 b_ply:"Фанера",ply2:"2 мм · лёгкая",ply3:"3 мм · прочная",
 b_wood:"Дерево",w_birch:"Берёза",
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
uk:{b_top:"Як відкривається",top_one:"Суцільна кришка",top_tab:"Кришка з язичком",top_two:"Дві половинки",top_open:"Без кришки",top_note:"Половинки відкриваються ліворуч і праворуч, як крила: вони повертаються в круглих отворах передньої та задньої стінок.",tb_feet:"Ніжки",b_feet:"Ніжки",b_fh:"Висота ніжок",ft_none:"Без ніжок",ft_cone:"Конус",ft_step:"Сходинки",ft_hour:"Пісочний годинник",ft_bell:"Дзвін",ft_ball:"Куля",ft_vase:"Ваза",ft_turned:"Точена",ft_paw:"Лапа",ft_bracket:"Прямий цоколь",ft_arch:"Арка",ft_wave:"Хвиля",ft_scallop:"Фестони",ft_ogee:"Фігурний",ft_hearts:"Сердечка",ft_note:"Ніжка — дві пластини з фанери, вставлені одна в одну хрестом; цоколь — чотири пластини, з’єднані по кутах. Шипи щільно входять у прорізи дна, без клею.",ft_small:"Для ніжок потрібна коробочка не менша за 70 × 70 мм.",h_open:"У коробочки без кришки ручки немає.",cell:"Відсік",in_tip:"Торкніться стінки — вона зникне або повернеться. Торкніться відсіку, щоб задати його точний розмір.",cut_n:"прибрано стінок",cell_w:"Ширина, мм",cell_d:"Глибина, мм",cell_x:"Закрити",fc_lid:"Кришка",fc_top:"Верх",fc_front:"Передня",fc_dr:"Верхня шухляда",fc_back:"Задня",fc_left:"Ліва",fc_right:"Права",fc_bottom:"Дно",nv_rm:"Прибрати звідси",nv_hint:"Натисни на будь-яку стінку — можна на кілька",nv_none:"Натисни на стінку скриньки — на ній з'явиться напис",nv_t:"Напис",b_pos:"Де розмістити",pos_hint:"Натискай на стінки на 3D-моделі або тут — напис можна поставити на кілька. Точки обирають його місце на підсвіченій стінці.",ed_open:"Редактор",ed_t:"Редактор",ed_done:"Готово",ed_hide:"Сховати панель",ed_show:"Показати панель",ed_rot:"Поверни телефон горизонтально — ліворуч виріб, праворуч інструменти",pos_lid:"Кришка",pos_top:"Верх",an_tl:"угорі ліворуч",an_tc:"угорі по центру",an_tr:"угорі праворуч",an_ml:"посередині ліворуч",an_mc:"по центру",an_mr:"посередині праворуч",an_bl:"унизу ліворуч",an_bc:"унизу по центру",an_br:"унизу праворуч",nv_close:"Закрити",tb_handle:"Ручка",b_handle:"Ручка",h_note:"Ручка — окрема деталь із фанери: два її шипи туго входять у прорізи кришки (або передньої стінки кожної шухляди), без клею. Без ручки в шухляд лишається напівкругла виїмка для пальця.",h_none:"Без ручки",h_arch:"Арка",h_bracket:"Скоба",h_gothic:"Готика",h_wave:"Хвиля",h_deco:"Ар-деко",h_saddle:"Човник",h_cloud:"Хмаринка",h_knob:"Півмісяць",h_crown:"Корона",h_leaf:"Листок",tb_shape:"Форма",tb_size:"Розмір",tb_mat:"Матеріал",tb_in:"Усередині",tb_pat:"Візерунок",tb_text:"Напис",tb_prev:"Назад",tb_next:"Далі",tb_tip:"Докладніше",as_t:"Як надіслати?",as_kit:"Зберу сам",as_kit_d:"Набір готових вирізаних деталей і друкована інструкція. Складається без клею — деталі сідають туго.",as_ready:"У зборі",as_ready_d:"Складемо й перевіримо самі, надішлемо готову скриньку.",as_view:"Переглянути інструкцію зі складання",e_asm:"Оберіть: зберете самі чи надіслати в зборі.",as_kit_s:"набір деталей, складе сам (+ інструкція)",as_ready_s:"у зборі",g_lid:"Натисни на мене",g_dr:"Натисни на шухляду",g_rot:"Крути пальцем",g_open:"Відкрити",g_close:"Закрити",b_type:"Тип",ty_lid:"З відкидною кришкою",ty_chest:"З висувними шухлядами",b_dr:"Шухляди",dr2:"2 шухляди",dr3:"3 шухляди",dr_note:"Шухляди висуваються вперед і ковзають тонкими напрямними 3 мм. Усе збирається на шипах і пазах із тугою посадкою — без клею й шурупів.",min_h:"Для {n} шухляд висота — від {h} мм.",b_div:"Перегородки",dv_v:"Вертикальні",dv_vs:"спереду назад",dv_h:"Горизонтальні",dv_hs:"зліва направо",dv_hint:"Пересувайте перегородки пальцем на схемі «Усередині» або впишіть розмір кожного відсіку.",cmp_w:"Відсіки по ширині, мм",cmp_d:"Відсіки по глибині, мм",v_in:"Усередині",in_front:"перед",dv_none:"Додайте перегородки, щоб спланувати відсіки",pos_tb:"Верх, знизу",pos_tc:"Верх, по центру",pos_dr:"Верхня шухляда",b_pat_top:"Візерунок зверху",inner_dr:"Шухляда всередині",chest:"Скринька з шухлядами",ord_ch:"Скринька",kick:"Karlo Production · Конструктор скриньок",h1:"Створи свою <em>скриньку</em>",
 lead:"Оберіть скриньку з кришкою на петлях або з шухлядами, або все разом, задайте розмір, перегородки й візерунок, додайте свої слова. Ми виріжемо й вигравіюємо все лазером у Тампере та надішлемо вам.",
 n_build:"Конструктор",n_order:"Замовлення",
 b_form:"Форма",f_sq:"Квадратна",f_rect:"Прямокутна",
 b_size:"Розмір, мм (зовні)",s_w:"Ширина",s_d:"Глибина",s_h:"Висота",s_note:"Ширина й глибина 40–280 мм, висота 25–150 мм. До 290 × 400 мм — спецзамовлення.",inner:"Усередині",
 b_ply:"Фанера",ply2:"2 мм · легка",ply3:"3 мм · міцна",
 b_wood:"Дерево",w_birch:"Береза",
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

/* the combo: a hinged lid with a compartment on top, one or two drawers below (owner, Dec 25) */
Object.assign(T.en, {"ty_combo": "Lid + drawers", "combo": "Combo box", "ord_cb": "Combo box", "dr1": "1 drawer", "fc_dr1": "Drawer", "b_up": "Upper compartment, mm", "up_note": "The height of the compartment under the lid. The rest of the box goes to the drawers.", "inner_up": "Under the lid", "min_hc": "With {n} drawer(s) below the height starts at {h} mm.", "g_all": "Open all"});
Object.assign(T.fi, {"ty_combo": "Kansi + laatikot", "combo": "Yhdistelmälipas", "ord_cb": "Lipas", "dr1": "1 laatikko", "fc_dr1": "Laatikko", "b_up": "Ylälokero, mm", "up_note": "Kannen alla olevan lokeron korkeus. Loput rasian korkeudesta jää laatikoille.", "inner_up": "Kannen alla", "min_hc": "Kun alla on laatikoita ({n}), korkeus on vähintään {h} mm.", "g_all": "Avaa kaikki"});
Object.assign(T.ru, {"ty_combo": "Комбо: крышка + ящики", "combo": "Комбо-шкатулка", "ord_cb": "Комбо", "dr1": "1 ящик", "fc_dr1": "Ящик", "b_up": "Верхний отсек, мм", "up_note": "Высота отсека под крышкой. Остальная высота коробочки достаётся ящикам.", "inner_up": "Под крышкой", "min_hc": "Ящиков снизу: {n} — высота от {h} мм.", "g_all": "Открыть всё"});
Object.assign(T.uk, {"ty_combo": "Комбо: кришка + шухляди", "combo": "Комбо-скринька", "ord_cb": "Комбо", "dr1": "1 шухляда", "fc_dr1": "Шухляда", "b_up": "Верхній відсік, мм", "up_note": "Висота відсіку під кришкою. Решта висоти скриньки дістається шухлядам.", "inner_up": "Під кришкою", "min_hc": "Шухляд знизу: {n} — висота від {h} мм.", "g_all": "Відкрити все"});
/* rounded corners (owner, Dec 25) */
Object.assign(T.en, {"b_rd": "Corners", "rd0": "Sharp", "rd1": "Soft", "rd2": "Smooth", "rd_note": "The corners of the walls, the lid and the drawers are rounded. The joints stay as tight as before."});
Object.assign(T.fi, {"b_rd": "Kulmat", "rd0": "Terävät", "rd1": "Pehmeät", "rd2": "Pyöreät", "rd_note": "Seinien, kannen ja laatikoiden kulmat pyöristetään. Liitokset pysyvät yhtä tiukkoina."});
Object.assign(T.ru, {"b_rd": "Углы", "rd0": "Острые", "rd1": "Мягкие", "rd2": "Плавные", "rd_note": "Скругляются углы стенок, крышки и ящиков. Соединения остаются такими же тугими."});
Object.assign(T.uk, {"b_rd": "Кути", "rd0": "Гострі", "rd1": "М'які", "rd2": "Плавні", "rd_note": "Заокруглюються кути стінок, кришки та шухляд. З'єднання лишаються такими ж тугими."});
Object.assign(T.en, {from_s:"Chosen in the search:", from_back:"other versions"});
Object.assign(T.fi, {from_s:"Valittu haussa:", from_back:"muut versiot"});
Object.assign(T.ru, {from_s:"Выбрано в поиске:", from_back:"другие варианты"});
Object.assign(T.uk, {from_s:"Обрано в пошуку:", from_back:"інші варіанти"});

/* ---------- the box geometry lives in box-model.js (KDBox), bound here to this builder's state S ---------- */
const S = {type:"lid", form:"sq", W:120, D:120, H:70, t:3, wood:"birch", pat:"flower", text:"Karlo", faces:["lid"], act:"lid", anc:{}, font:"serif", drawers:2, dv:[], dh:[], handle:"none", top:"one", feet:"none", fh:20, cut:[], up:0, rd:2};
const {TAU, f2, clamp, polyD, rot, unit, circ, ell, rectP, arcP, band, heart, leaf, notchRect, CORNER, FULL, TONGUE, PATTERNS, lidArt, HANDLES, FEET, FEET_MIN, footH, footIcon, se, HSHAPE, handlePart, handleIcon, KERF, MINC, params, fingers, plain, panel, strip, tabsFor, divPos, maxDiv, evenFr, buildParts, lidArea, DR, chestMinH, UPMIN, minH, geom, cparams, chestParts, facesOf, clean, pathBox, layoutText, rectBox, EMPTY, ANCHORS, placeText, topText, FACES, ancOf, flipPt, mirrorPt, mirR, model, bottomFree} = KDBox.make(S);
const {FONTS, WOODS, loadFont, loadImg} = KDBox;
const hasLid = () => S.type !== "chest", hasDr = () => S.type !== "lid", tName = () => ({chest:"chest", combo:"combo"})[S.type] || "box";
const isFor = el => el.dataset.for.split(" ").includes(S.type);      /* data-for="lid combo": the types a block belongs to */

/* ---------- a design chosen in the search of «My workshop» (studio.html): #s=<base64url JSON {s:state, hide:[…], q, name}> ----------
   The state is checked and clamped by KDBox.state; the product is fixed, so only its own controls stay:
   hide "type" = no switch lid box ⇄ chest, hide "div" = no dividers block (a box without compartments).
   A group left without controls goes away with its tab (moved into a hidden holder, so the code that fills it still finds it). */
const LINK = (() => {
  const m = location.hash.match(/(?:^#|&)s=([^&]+)/); if(!m) return null;
  try{
    const b = decodeURIComponent(m[1]).replace(/-/g, "+").replace(/_/g, "/");
    const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0))));
    return j && typeof j === "object" ? j : null;
  }catch(e){ return null; }
})();
if(LINK){
  Object.assign(S, KDBox.state(LINK.s || LINK));
  const hide = Array.isArray(LINK.hide) ? LINK.hide : [];
  if(hide.includes("type")) $("#bxTypes").closest("fieldset").hidden = true;
  if(hide.includes("div")) $("#bxDivF").dataset.for = "none";
  const hold = document.createElement("div"); hold.hidden = true; document.body.appendChild(hold);
  document.querySelectorAll(".bx-pane").forEach(p => {
    const live = Array.from(p.querySelectorAll("fieldset")).some(f => !f.hidden && (!f.dataset.for || isFor(f)));
    if(live) return;
    const tab = document.querySelector(`.bx-tabs [data-pane="${p.dataset.pane}"]`);
    p.classList.remove("bx-pane"); hold.append(p); if(tab){ tab.removeAttribute("role"); hold.append(tab); }
  });
  const from = document.createElement("p"); from.className = "note bx-from";
  const q = typeof LINK.q === "string" ? LINK.q.slice(0, 60) : "", nm = typeof LINK.name === "string" ? LINK.name.slice(0, 80) : "";
  const back = "studio.html" + (q ? "?q=" + encodeURIComponent(q) : "");
  const put = () => { from.innerHTML = `${KD.esc(KD.t("from_s"))}${nm ? " <b>" + KD.esc(nm) + "</b>" : ""} · <a class="lnk" href="${KD.esc(back)}">${KD.esc(KD.t("from_back"))}</a>`; };
  $(".bx-tabs").before(from); KD.onLang(put); setTimeout(put);
}

/* ---------- laser SVG / plan ---------- */
/* Parts are nested onto 300 × 300 mm plywood sheets (5 mm margin, 5 mm between parts, 90° turns allowed).
   Each sheet used costs SHEET_EUR. Boxes up to STD_MAX × STD_MAX mm are standard; up to SPEC_MAX they are
   a special order (they do not fit a standard sheet, the price is agreed separately). */
let SHEET = 300, SHEET_V = 300;                      /* the plywood sheet, mm: across, up (BX.cut sets another one for the master) */
const SHEET_M = 5, SHEET_GAP = 5, SHEET_SP = 20, SHEET_EUR = 2;
const STD_MAX = 280, SPEC_MAX = [290, 400];
const isSpecial = (W = S.W, D = S.D) => Math.max(W, D) > STD_MAX;
function packSheets(list, rank){
  const U = SHEET - 2 * SHEET_M + SHEET_GAP, V = SHEET_V - 2 * SHEET_M + SHEET_GAP;           /* usable area, each part padded by the gap */
  const dims = it => [it.pt.w + SHEET_GAP, it.pt.h + SHEET_GAP];
  if(list.some(it => Math.max(...dims(it)) > Math.max(U, V) + 1e-6 || Math.min(...dims(it)) > Math.min(U, V) + 1e-6)) return null;   /* a part bigger than a sheet */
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
  const run = (order, rule, bestFit, k0, left) => {      /* left = fill one sheet, number k0, and give back what does not fit */
    const sheets = [], items = []; k0 = k0 || 0;
    for(const it of order){
      const [w, h] = dims(it);
      let b = null, k = -1;
      for(let s = 0; s < sheets.length; s++){
        const c = place(sheets[s], w, h, rule);
        if(c && (!b || (bestFit && (c.sc[0] < b.sc[0] - 1e-9 || (Math.abs(c.sc[0] - b.sc[0]) < 1e-9 && c.sc[1] < b.sc[1]))))){ b = c; k = s; if(!bestFit) break; }
      }
      if(!b && left && sheets.length){ left.push(it); continue; }
      if(!b){ sheets.push([{x:0, y:0, w:U, h:V}]); k = sheets.length - 1; b = place(sheets[k], w, h, rule); }
      sheets[k] = split(sheets[k], b);
      items.push(Object.assign({}, it, {sheet:k + k0, rot:b.rot, x:(k + k0) * (SHEET + SHEET_SP) + SHEET_M + b.x, y:SHEET_M + b.y}));
    }
    return {items, n:sheets.length};
  };
  let best = null;
  ORDERS.forEach(o => { const order = list.slice().sort(o);
    RULES.forEach(rule => [false, true].forEach(bf => { const r = run(order, rule, bf); if(!best || r.n < best.n) best = r; })); });
  /* the sheets follow the building (owner, Dec 28): sheet 1 = the first numbers of the guide, sheet 2 the next ones; never one sheet more for it (the same rule as kd-sheet.js) */
  if(rank && best.n > 1){
    const apart = R => { let n = 0; for(let k = 0; k < R.n; k++){ const q = R.items.filter(i => i.sheet === k).map(i => rank.get(i.pt)).sort((a, b) => a - b), mid = q[q.length >> 1]; n += q.reduce((a, v) => a + Math.abs(v - mid), 0); } return n; };
    const row = list.slice().sort((a, b) => rank.get(a.pt) - rank.get(b.pt)), n0 = best.n; let cost = apart(best);
    [.7, .8, .9, 1, 1.15, 1.35, 1.7, 2.2, 3].forEach(f => ORDERS.slice(0, 2).forEach(o => RULES.forEach(rule => { let rest = row, k = 0; const items = [];
      while(rest.length && k < n0){ let a = 0, n = 0; while(n < rest.length && (a < f || !n)) a += area(rest[n++]) / (U * V); const left = [], r = run(rest.slice(0, n).sort(o), rule, false, k++, left); items.push(...r.items); rest = rest.filter((it, i) => i >= n || left.includes(it)); }
      if(rest.length) return; const R = {items, n:k}, c = apart(R); if(R.n <= n0 && c < cost){ cost = c; best = R; } })));
  }
  return {items:best.items, n:best.n, w:best.n * (SHEET + SHEET_SP) - SHEET_SP, h:SHEET_V, sheets:true};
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
function rankOf(M){ const G = groupsOf(M), by = new Map(); M.list.forEach(it => { const k = partKey(it.name), z = /^d[vh]$/.test(k) ? polyD(it.pt.pts) : ""; by.set(it.pt, G.findIndex(g => g.k === k && g.z === z)); }); return by; }
function layout(M){
  if(!layoutCache.has(M)) layoutCache.set(M, ((!isSpecial(M.p.W, M.p.D) || SHEET > 300 || SHEET_V > 300) && packSheets(M.list, rankOf(M))) || freeLayout(M));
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
/* the laser files (owner, Dec 22: «сборка без клея, тугая посадка»): the beam takes ~0.15 mm; outlines are drawn .085 mm out and slots .1 mm in per side,
   so a finger or a tab is a press fit of about 0.05 mm. Round holes (hinges, knobs) keep half the kerf: they must turn */
let beamD = 0;   /* half of what this laser takes more than 0.15 mm (BX.cut, the master's «Погрешность лазера») */
const CUT_OUT = .085, holeOff = h => (h.length > 11 ? KERF / 2 : .1) + beamD;
/* round ends of the fingers and slots, so they go in by hand (kd-soft.js) */
const softO = pt => window.KDSoft ? KDSoft.poly(pt.pts, S.t) : pt.pts, softH = (h, pt) => window.KDSoft ? KDSoft.hole(h, S.t, [pt.pts].concat((pt.holes || []).filter(q => q !== h))) : h;
function partSVG(it, style, nums){
  const pt = it.pt, laser = style === "laser", kf = laser ? CUT_OUT + beamD : 0;
  const holes = (pt.holes || []).slice(); if(pt.hole) holes.push(circ(pt.hole[0], pt.hole[1], pt.hole[2], 72));
  const cut = [polyD(kf ? offsetPoly(softO(pt), kf) : pt.pts)].concat(holes.map(h => polyD(kf ? offsetPoly(softH(h, pt), -holeOff(h)) : h)));
  const e = it.eng || {}, en = [];
  const tf = it.rot ? `transform="translate(${f2(it.x + pt.h)} ${f2(it.y)}) rotate(90)"` : `transform="translate(${f2(it.x)} ${f2(it.y)})"`;
  if(e.pat) en.push(`<path fill-rule="evenodd" d="${e.pat}"/>`);
  if(e.text) en.push(`<path d="${e.text}"/>`);
  if(laser && nums) (nums.get(it.name) || []).forEach(l => en.push(`<polyline points="${l.map(q => q.map(f2).join(",")).join(" ")}" fill="none" stroke="#00ff00" stroke-width="0.1"/>`));
  if(laser) return {ENGRAVE:en.length ? `<g ${tf}>${en.join("")}</g>\n` : "", CUT_INNER:cut.length > 1 ? `<g ${tf}><path d="${cut.slice(1).join("")}"/></g>\n` : "", CUT_OUTER:`<!-- ${it.name} --><g ${tf}><path d="${cut[0]}"/></g>\n`};
  return `<g ${tf}><path d="${cut.join("")}" fill="#ead7b5" fill-rule="evenodd" stroke="#a8402a" stroke-width="${style.sw}"/>` +
         (en.length ? `<g fill="#4a2c16">${en.join("")}</g>` : "") + `</g>`;
}
function laserSVG(M){
  const L = layout(M), p = M.p, chest = p.type === "chest", N = numLines(M);
  const combo = p.type === "combo", what = combo ? `combo box ${p.W}x${p.D}x${p.H} mm (outside): hinged lid over a compartment, ${p.n} drawer(s) below` : chest ? `chest with ${p.n} drawers ${p.W}x${p.D}x${p.H} mm (outside)` : `box ${p.W}x${p.D}x${p.H} mm (outside)`;
  const note = chest
    ? `Drawers slide on ${p.hr} mm rails (strips on edge, tabs in the floor slots). Shelves go through slots in the sides. ${L.items.length} parts.`
    : (combo ? `Drawers slide on ${p.hr} mm rails. The floor of the compartment sits in slots of the sides; the upper front wall stands on its front edge. ` : "") + `Hinge: ${p.wp} x ${p.t} mm tongues on the back corners of the lid turn in ${f2(p.rh * 2)} mm holes. Dividers: ${p.xs.length} along the depth, ${p.ys.length} across, halved into each other, tabs in ${combo ? "that floor" : "the bottom"}.`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
`<svg xmlns="http://www.w3.org/2000/svg" width="${L.w}mm" height="${L.h}mm" viewBox="0 0 ${L.w} ${L.h}">\n` +
`<!-- Karlo_design ${what}, plywood ${p.t} mm, wood ${S.wood}, pattern ${S.pat}, text "${(M.text.text || "").replace(/--/g, "- -")}" on ${M.part || "-"}, font ${FONTS[S.font].name}.\n` +
`     Green fill = engrave, black 0.1 mm = inner contours (cut through), red 0.1 mm = outer contours. Slots are drawn smaller than the plywood for a tight fit without glue.\n` +
(L.sheets ? `     ${L.n} sheet(s) ${SHEET} x ${SHEET_V} mm, side by side with ${SHEET_SP} mm between them: sheet k starts at x = (k-1) x ${SHEET + SHEET_SP} mm.\n`
          : `     SPECIAL ORDER: larger than ${STD_MAX} x ${STD_MAX} mm, parts do not fit a ${SHEET} x ${SHEET_V} mm sheet.\n`) +
`     ${note}\n     Two identical sides: turn one over. Text on the bottom: the engraved face goes outside. -->\n` +
(A => `<g id="ENGRAVE" fill="#00ff00" stroke="none">\n${A.map(a => a.ENGRAVE).join("")}</g>\n` + [["CUT_INNER", "#000000"], ["CUT_OUTER", "#ff0000"]].map(([k, c]) => `<g id="${k}" fill="none" stroke="${c}" stroke-width="0.1">\n${A.map(a => a[k]).join("")}</g>\n`).join(""))(L.items.map(it => partSVG(it, "laser", N))) + `</svg>\n`;
}
/* the plan on the screen: every part carries the number of the guide (equal parts have the same one), so it can be found (kd-find.js) */
const spots = new WeakMap();
function spotOf(pt){ if(spots.has(pt)) return spots.get(pt);
  const E = [pt.pts, ...(pt.holes || []), ...(pt.hole ? [circ(pt.hole[0], pt.hole[1], pt.hole[2], 24)] : [])]; let b = [pt.w / 2, pt.h / 2, 0];
  for(let i = 1; i < 24; i++) for(let j = 1; j < 24; j++){ const x = pt.w * i / 24, y = pt.h * j / 24; let inn = false, d = 1e9;
    E.forEach(P => P.forEach((p, k) => { const q = P[(k + 1) % P.length], vx = q[0] - p[0], vy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / (vx * vx + vy * vy || 1))); d = Math.min(d, Math.hypot(p[0] + vx * t - x, p[1] + vy * t - y)); if((p[1] > y) !== (q[1] > y) && x < vx * (y - p[1]) / vy + p[0]) inn = !inn; }));
    d = Math.min(d, 9) - Math.hypot(x - pt.w / 2, y - pt.h / 2) * .01; if(inn && d > b[2]) b = [x, y, d]; }
  spots.set(pt, b); return b; }
function planPart(it, sw, n){ const g = partSVG(it, {sw}); if(!n) return g; const s = spotOf(it.pt), x = it.x + (it.rot ? it.pt.h - s[1] : s[0]), y = it.y + (it.rot ? s[0] : s[1]), r = Math.max(4, Math.min(9, s[2] + 1));
  return `<g data-no="${n}" data-s="${Math.floor(it.x / (SHEET + SHEET_SP)) + 1}">${g}<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="#1f5fd1" stroke="#fff" stroke-width=".8"/><text x="${f2(x)}" y="${f2(y + r * .36)}" font-family="Arial" font-weight="700" font-size="${f2(r * 1.05)}" text-anchor="middle" fill="#fff">${n}</text></g>`; }
function planSVG(M){
  const G = groupsOf(M), NO = new Map(M.list.map(it => { const k = partKey(it.name), z = /^d[vh]$/.test(k) ? polyD(it.pt.pts) : ""; return [it.name, G.findIndex(g => g.k === k && g.z === z) + 1]; })), L = layout(M), sw = f2(Math.max(L.w, L.h) / 500);
  let frames = "";
  for(let k = 0; k < L.n; k++){
    const x0 = k * (SHEET + SHEET_SP);
    frames += `<rect x="${x0}" y="0" width="${SHEET}" height="${SHEET_V}" fill="rgba(234,215,181,.06)" stroke="#d9a441" stroke-width="${sw}" stroke-dasharray="${sw * 6} ${sw * 4}"/>` +
      `<text x="${x0 + 6}" y="${SHEET_V - 6}" font-size="${f2(SHEET / 22)}" fill="#d9a441" font-family="sans-serif">${k + 1} · ${SHEET}×${SHEET_V}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-sw} ${-sw} ${f2(L.w + 2 * sw)} ${f2(L.h + 2 * sw)}" role="img">` + frames + L.items.map(it => planPart(it, sw, NO.get(it.name))).join("") + `</svg>`;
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
  const walnut = false;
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
  (p.type === "chest" ? renderChest : renderLid)(G, M); if(p.type === "combo") renderLower(G, M);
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
  { const P = new Path2D(polyD(parts.side.pts)); wood(P, "rgba(15,7,2,.3)"); outline(P, 1); if(!parts.side.hole) return;
    const [hx, hy, hr] = parts.side.hole;
    ctx.fillStyle = "rgba(8,4,2,.92)"; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
    edge(hx - p.wp / 2, hy - t / 2, p.wp, t, true); }
}

/* the drawers of a combo, closed (the flat picture is only seen until the 3D view has loaded) */
function renderLower(G, M){
  const {face, wood, edge, burn, outline, dark, ctx} = G, {p, parts, eng} = M, {t, W, H, zd, floors, Wd, Hd, dc} = p;
  face([0, 0, H], AX, [0, 1]); dark(t, H - zd, W - 2 * t, zd - t); edge(0, H - zd, t, zd); edge(W - t, H - zd, t, zd); edge(0, H - t, W, t);
  floors.slice(1).forEach(z => edge(t, H - z, W - 2 * t, t));
  parts.drawers.forEach((d, i) => { ctx.save(); ctx.translate(t + dc, H - d.z - Hd); const P = new Path2D(polyD(d.front.pts)); wood(P, "rgba(0,0,0,.06)"); if(i === parts.drawers.length - 1 && eng.drawer.text) burn(eng.drawer.text); outline(P, 1); ctx.restore(); });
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
const inBox = $("#bxIn"); let cell = null;
function renderInside(){
  if(!hasLid()) return;
  const {p} = geom();
  const {t, W, D} = p, Wi = W - 2 * t, Di = D - 2 * t, fs = clamp(Math.max(W, D) * (stage.clientHeight < 340 ? .066 : .035), 3, 18), hw = Math.max(t * 3, Math.max(W, D) * .045);
  const mL = 4, mT = 4, mR = fs * 4.6, mB = fs * 3.4, Y = y => D - y;      /* front at the bottom */
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-mL} ${-mT} ${W + mL + mR} ${D + mT + mB}" role="img" style="font-size:${fs}px">` +
    `<rect class="iw" x="0" y="0" width="${W}" height="${D}" rx=".6"/><rect class="ifl" x="${t}" y="${t}" width="${Wi}" height="${Di}"/>`;
  const cx = [0].concat(p.xs, [Wi]), cy = [0].concat(p.ys, [Di]);
  /* compartments (tap = exact size), then the walls between them: a wall taken out stays as a dashed line */
  for(let i = 0; i < cx.length - 1; i++) for(let j = 0; j < cy.length - 1; j++) s += `<rect class="icl${cell && cell[0] === i && cell[1] === j ? " on" : ""}" data-c="${i}:${j}" x="${t + cx[i]}" y="${Y(t + cy[j + 1])}" width="${cx[i + 1] - cx[i]}" height="${cy[j + 1] - cy[j]}"/>`;
  p.xs.forEach((x, i) => p.seg.v[i].forEach((on, j) => { s += on ? `<rect class="idv" x="${t + x - t / 2}" y="${Y(t + cy[j + 1]) - (j < cy.length - 2 ? t / 2 : 0)}" width="${t}" height="${cy[j + 1] - cy[j] + (j < cy.length - 2 ? t / 2 : 0) + (j ? t / 2 : 0)}"/>` : `<path class="icut" d="M${t + x} ${Y(t + cy[j]) - t}V${Y(t + cy[j + 1]) + t}"/>`; }));
  p.ys.forEach((y, j) => p.seg.h[j].forEach((on, i) => { s += on ? `<rect class="idv" x="${t + cx[i] - (i ? t / 2 : 0)}" y="${Y(t + y) - t / 2}" width="${cx[i + 1] - cx[i] + (i ? t / 2 : 0) + (i < cx.length - 2 ? t / 2 : 0)}" height="${t}"/>` : `<path class="icut" d="M${t + cx[i] + t} ${Y(t + y)}H${t + cx[i + 1] - t}"/>`; }));
  for(let i = 0; i < cx.length - 1; i++){ const a = cx[i] + (i ? t / 2 : 0), b = cx[i + 1] - (i < cx.length - 2 ? t / 2 : 0);
    s += `<text class="ilb" x="${t + (a + b) / 2}" y="${D + fs * 1.35}" text-anchor="middle">${f2(b - a)}</text>`; }
  for(let j = 0; j < cy.length - 1; j++){ const a = cy[j] + (j ? t / 2 : 0), b = cy[j + 1] - (j < cy.length - 2 ? t / 2 : 0);
    s += `<text class="ilb" x="${W + fs * .5}" y="${Y(t + (a + b) / 2) + fs * .35}">${f2(b - a)}</text>`; }
  s += `<text class="ifr" x="${W / 2}" y="${D + fs * 2.9}" text-anchor="middle">${KD.esc(KD.t("in_front"))}</text>`;
  p.xs.forEach((x, i) => { s += `<g class="ih" data-k="v${i}"><rect x="${t + x - hw / 2}" y="${t}" width="${hw}" height="${Di}"/><circle cx="${t + x}" cy="${D - t - Math.min(Di * .14, 14)}" r="${hw * .32}"/></g>`; });
  p.ys.forEach((y, j) => { s += `<g class="ih ihh" data-k="h${j}"><rect x="${t}" y="${Y(t + y) - hw / 2}" width="${Wi}" height="${hw}"/><circle cx="${W - t - Math.min(Wi * .14, 14)}" cy="${Y(t + y)}" r="${hw * .32}"/></g>`; });
  if(!p.xs.length && !p.ys.length) s += `<text class="ilb" x="${W / 2}" y="${D / 2}" text-anchor="middle">${KD.esc(KD.t("dv_none"))}</text>`;
  const one = cell && cell[0] < cx.length - 1 && cell[1] < cy.length - 1 ? [comps("dv")[cell[0]], comps("dh")[cell[1]]] : null, esc = KD.esc;
  const f = (k, v, n) => `<label><small>${esc(KD.t(k))}</small><input type="number" inputmode="decimal" step="0.5" min="${MINC}" data-cz="${k === "cell_w" ? "dv" : "dh"}" value="${v}"${n ? "" : " disabled"}></label>`;
  inBox.innerHTML = s + `</svg>`;
  const card = $("#bxCell"); if(card.contains(document.activeElement)) return;
  card.innerHTML = one ? `<b>${esc(KD.t("cell"))} ${cell[0] + 1} × ${cell[1] + 1}</b>${f("cell_w", one[0], p.xs.length)}${f("cell_d", one[1], p.ys.length)}<button type="button" data-cx aria-label="${esc(KD.t("cell_x"))}">✓</button>`
    : p.xs.length || p.ys.length ? `<p class="note">${esc(KD.t("in_tip"))}</p>` : "";
}
/* exact size of one compartment; its neighbour gives or takes the difference */
function setCell(key, i, v){
  const n = S[key].length, all = comps(key); if(!n) return;
  if(i < n) setComp(key, i, v); else setComp(key, n - 1, Math.max(MINC, all[n - 1] + all[n] - v));
}
$("#bxCell").addEventListener("change", e => { const k = e.target.dataset.cz, v = parseFloat(String(e.target.value).replace(",", ".")); if(!k || !cell) return;
  e.target.blur(); if(v > 0) setCell(k, cell[k === "dv" ? 0 : 1], v); compInputs(); renderInside(); schedule(); });
$("#bxCell").addEventListener("click", e => { if(e.target.closest("[data-cx]")){ cell = null; renderInside(); } });
/* a tap without a move: on a wall — take this piece out / put it back, on a compartment — its size */
function tapInside(q){
  const {p} = geom(), t = S.t, x = q.x - t, y = S.D - q.y - t, hw = Math.max(t * 1.5, Math.max(S.W, S.D) * .0225);
  const near = (a, v) => a.reduce((b, c, i) => Math.abs(c - v) < hw && (b < 0 || Math.abs(c - v) < Math.abs(a[b] - v)) ? i : b, -1), sec = (a, v) => a.filter(c => c < v).length;
  if(x < 0 || y < 0 || x > S.W - 2 * t || y > S.D - 2 * t) return;
  const i = near(p.xs, x), j = near(p.ys, y); let k = "";
  if(i >= 0 && (j < 0 || Math.abs(p.xs[i] - x) <= Math.abs(p.ys[j] - y))) k = "v" + i + ":" + sec(p.ys, y); else if(j >= 0) k = "h" + j + ":" + sec(p.xs, x);
  if(k) S.cut = S.cut.includes(k) ? S.cut.filter(c => c !== k) : S.cut.concat(k); else cell = p.xs.length || p.ys.length ? [sec(p.xs, x), sec(p.ys, y)] : null;
  renderInside(); schedule();
  const n = panes.findIndex(x => x.dataset.pane === "in"); if(!k && cell && pane !== n) goPane(n);
}
const inPt = e => { const svg = inBox.querySelector("svg"), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
let drag = null;
inBox.addEventListener("pointerdown", e => {
  const g = e.target.closest("[data-k],[data-c]"); if(!g) return;
  e.preventDefault(); if(document.activeElement && inBox.contains(document.activeElement)) document.activeElement.blur();
  drag = {kind:g.dataset.k ? g.dataset.k[0] : "c", i:g.dataset.k ? +g.dataset.k.slice(1) : 0, x:e.clientX, y:e.clientY, go:false}; inBox.setPointerCapture(e.pointerId); inBox.classList.add("drag");
});
inBox.addEventListener("pointermove", e => {
  if(!drag || !drag.go && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
  drag.go = true; if(drag.kind === "c") return;
  const q = inPt(e), t = S.t;
  if(drag.kind === "v"){ const Li = S.W - 2 * t; S.dv[drag.i] = (q.x - t) / Li; S.dv = divPos(S.dv, Li, t).map(v => v / Li); }
  else { const Li = S.D - 2 * t; S.dh[drag.i] = (S.D - q.y - t) / Li; S.dh = divPos(S.dh, Li, t).map(v => v / Li); }
  renderInside(); compInputs(); schedule();
});
const endDrag = () => { drag = null; inBox.classList.remove("drag"); };
inBox.addEventListener("pointerup", e => { const d = drag; endDrag(); if(d && !d.go) tapInside(inPt(e)); }); inBox.addEventListener("pointercancel", endDrag);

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
  n = clamp(n, 0, maxDiv(Li, t)); S[key] = evenFr(n, Li, t); S.cut = []; cell = null;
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
const FACE_KEY = (k, type = S.type) => type === "chest" && (k === "lid" || k === "front") ? {lid:"fc_top", front:"fc_dr"}[k] : k === "drawer" ? (S.drawers > 1 ? "fc_dr" : "fc_dr1") : "fc_" + k;
function buildOptions(){
  const radio = (name, v, cur) => `<input type="radio" name="${name}" value="${v}"${v === cur ? " checked" : ""}>`;
  $("#bxTypes").innerHTML = [["lid", "M6 18H42V42H6Z M6 18L10 6H46L42 18 M42 42L46 30V6"], ["chest", "M6 6H42V42H6Z M6 18H42 M6 30H42 M20 12H28 M20 24H28 M20 36H28"], ["combo", "M6 16H42V44H6Z M6 16L10 4H46L42 16 M6 25H42 M6 34.500H42 M20 30H28 M20 39H28"]].map(([k, d]) =>
    `<label class="kc-opt">${radio("type", k, S.type)}<span class="box"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg><span data-i18n="ty_${k}"></span></span></label>`).join("");
  $("#bxTops").innerHTML = [["one", "M6 18H42V42H6Z M6 18L12 5H48L42 18"], ["tab", "M6 20H42V42H6Z M6 20L12 7H48L42 20 M18 20v3q0 3 3 3h6q3 0 3-3v-3"], ["two", "M8 20H40V42H8Z M8 20L-1 8 M40 20L49 8 M8 20L17 12 M40 20L31 12 M-1 8L8 1L17 12 M49 8L40 1L31 12"], ["open", "M6 18H42V42H6Z M6 18L12 8H48L42 18 M42 42L48 32V8"]].map(([k, d]) =>
    `<label class="kc-opt">${radio("top", k, S.top)}<span class="box"><svg viewBox="-2 0 52 48" aria-hidden="true"><path d="${d}"/></svg><span data-i18n="top_${k}"></span></span></label>`).join("");
  $("#bxFeet").innerHTML = FEET.map(k =>
    `<label class="kc-opt bx-hdl bx-ft">${radio("feet", k, S.feet)}<span class="box">${footIcon(k)}<span data-i18n="ft_${k}"></span></span></label>`).join("");
  $("#bxForms").innerHTML = [["sq", "M8 8H40V40H8Z"], ["rect", "M2 13H46V35H2Z"]].map(([k, d]) =>
    `<label class="kc-opt">${radio("form", k, S.form)}<span class="box"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg><span data-i18n="f_${k}"></span></span></label>`).join("");
  $("#bxRds").innerHTML = ["M10 38V10H38", "M10 38V18Q10 10 18 10H38", "M10 38V32Q10 10 32 10H38"].map((d, k) =>
    `<label class="kc-opt">${radio("rd", String(k), String(S.rd))}<span class="box"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg><span data-i18n="rd${k}"></span></span></label>`).join("");
  $("#bxDrs").innerHTML = [1, 2, 3].map(v =>
    `<label class="kc-opt bx-pos" data-for="${["combo", "chest combo", "chest"][v - 1]}">${radio("drawers", String(v), String(S.drawers))}<span class="box"><span data-i18n="dr${v}"></span></span></label>`).join("");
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
  const chest = S.type === "chest", combo = S.type === "combo";
  S.drawers = combo ? Math.min(S.drawers, 2) : Math.max(S.drawers, 2);
  if(!combo){ S.faces = S.faces.filter(f => f !== "drawer"); if(S.act === "drawer") S.act = S.faces[0] || null; }
  ["type", "drawers", "rd", "t", "form", "top", "feet", "handle"].forEach(n => document.querySelectorAll(`input[name=${n}]`).forEach(r => { r.checked = r.value === String(S[n]); }));
  const drF = $("#bxDrs").closest("fieldset"); if(combo) $("#bxTypes").closest("fieldset").after(drF); else if(drF.nextElementSibling !== $("#bxDivF")) $("#bxDivF").before(drF);   /* one or two drawers: right under the type of a combo */
  document.querySelectorAll("[data-for]").forEach(el => { el.hidden = !isFor(el); });
  if(typeof renderNav === "function") renderNav();
  $("#bxPatL").dataset.i18n = chest ? "b_pat_top" : "b_pat"; $("#bxPatL").textContent = KD.t($("#bxPatL").dataset.i18n);
  if(chest && view === "in") setView("3d");
  if(hasDr()) S.H = Math.max(S.H, minH());
  upUI();
  syncInputs(); feetUI();
}
/* a combo just chosen gets a height that leaves real room in the compartment and in every drawer; the slider still goes down to the minimum */
const roomy = () => { S.H = Math.max(S.H, S.drawers > 1 ? 115 : 90); };
/* the height of the compartment under the lid of a combo */
function upUI(){
  if(S.type !== "combo") return;
  const p = geom().p, r = $("#bxUp"), n = $("#bxUpN"); r.min = n.min = UPMIN; r.max = n.max = Math.max(UPMIN, Math.floor(p.upMax)); r.value = p.up; if(document.activeElement !== n) n.value = f2(p.up); paint(r);
}
/* what the feet and the opening allow: a small box has no feet, a box without a lid has no handle */
function feetUI(){
  const small = Math.min(S.W, S.D) < FEET_MIN, none = S.type === "lid" && S.top === "open";
  $("#bxFtNo").hidden = !small; $("#bxHNo").hidden = !none; $("#bxHandles").classList.toggle("off", none); $("#bxFeet").classList.toggle("off", small);
  $("#bxFhB").hidden = small || S.feet === "none";
  const r = $("#bxFh"), n = $("#bxFhN"), h = Math.round(footH() || S.fh); r.min = n.min = S.feet === "hearts" ? 22 : 10; r.value = h; if(document.activeElement !== n) n.value = h; paint(r);
}
let find = null;
function setView(v){
  view = v; if(v === "plan" && !find && window.KDPartFind) document.querySelector(".bx-ctrl .bx-tabs").before(find = KDPartFind.bar({root:() => plan, near:true})); if(find) find.hidden = v !== "plan";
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
const fmt = v => !isFinite(v) ? "" : String(f2(+v.toFixed(1))).replace(".", KD.lang === "en" ? "." : ",");

async function update(){
  let font = null;
  try{ font = await loadFont(S.font); }catch(e){ font = null; }
  const img = await loadImg(WOODS[S.wood].img);
  loadEl.hidden = true;
  const M = model(font);
  current = {M, img};
  if(view === "3d"){ if(window.BX3D) BX3D.show(M, img, S.wood); else { fitCanvas(); render(cv, M, img); } } else if(view === "plan"){ plan.innerHTML = planSVG(M); if(find) find.kdDraw(); } else renderInside();
  const p = M.p;
  const MM = /^(ru|uk)$/.test(KD.lang) ? "мм" : "mm";
  sizeEl.textContent = `${S.W} × ${S.D} × ${p.HT} ${MM}`; feetUI(); upUI();
  const combo = p.type === "combo", up3 = `${fmt(p.W - 2 * p.t)} × ${fmt(p.D - 2 * p.t)} × ${fmt(p.up || 0)} ${MM}`, dr3 = `${fmt(p.Wd - 2 * p.t)} × ${fmt(p.Dd - 2 * p.t)} × ${fmt(p.Hd - p.t)} ${MM}`;
  if(combo) $("#bxInner").textContent = `${up3} · ${KD.t("inner_dr").toLowerCase()}: ${dr3}`;
  else $("#bxInner").textContent = p.type === "chest" ? `${fmt(p.Wd - 2 * p.t)} × ${fmt(p.Dd - 2 * p.t)} × ${fmt(p.Hd - p.t)} ${MM}`
                                                 : `${fmt(p.W - 2 * p.t)} × ${fmt(p.D - 2 * p.t)} × ${fmt(p.Hf - p.t)} ${MM}`;
  $("#bxInnerL").dataset.i18n = combo ? "inner_up" : p.type === "chest" ? "inner_dr" : "inner"; $("#bxInnerL").textContent = KD.t($("#bxInnerL").dataset.i18n);
  price(M);
  const mh = $("#bxMinH");
  mh.textContent = p.type === "chest" ? KD.t("min_h").replace("{n}", p.n).replace("{h}", chestMinH(p.n, p.t)) : combo ? KD.t("min_hc").replace("{n}", p.n).replace("{h}", minH()) : "";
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

const cuts = () => !hasLid() ? 0 : S.cut.filter(k => { const [a, j] = k.slice(1).split(":").map(Number), v = k[0] === "v"; return a < S[v ? "dv" : "dh"].length && j <= S[v ? "dh" : "dv"].length; }).length;
function comps(key){
  const t = S.t, Li = (key === "dv" ? S.W : S.D) - 2 * t, pos = divPos(S[key], Li, t), e = [0].concat(pos, [Li]), n = pos.length;
  return e.slice(0, -1).map((a, i) => f2(e[i + 1] - a - (i ? t / 2 : 0) - (i < n ? t / 2 : 0)));
}
function describe(lang){
  const t = k => (T[lang] || T.en)[k], chest = S.type === "chest", H = (hasDr() ? Math.max(S.H, minH()) : S.H) + footH();
  const U = /^(ru|uk)$/.test(lang) ? "мм" : "mm";
  let s = `${t(tName())} ${S.W}×${S.D}×${H} ${U} · ${t("b_ply").toLowerCase()} ${S.t} ${U} · ${t("w_" + S.wood)} · ${t("p_" + S.pat)}`;
  if(hasDr()) s += ` · ${t("dr" + S.drawers)}`;
  if(S.type === "combo") s += ` · ${t("b_up").replace(/,.*/, "").toLowerCase()} ${f2(geom().p.up)} ${U}`;
  if(!chest) s += ` · ${t("top_" + S.top).toLowerCase()}`;
  s += ` · ${t("b_rd").toLowerCase()}: ${t("rd" + S.rd).toLowerCase()}`;
  if(footH()) s += ` · ${t("b_feet").toLowerCase()}: ${t("ft_" + S.feet)}, ${footH()} ${U}`;
  if(S.handle !== "none" && (hasDr() || S.top !== "open")) s += ` · ${t("b_handle").toLowerCase()}: ${t("h_" + S.handle)}`;
  if(!chest && (S.dv.length || S.dh.length)){
    const part = (key, lbl) => S[key].length ? `${t(lbl)}: ${S[key].length} (${comps(key).join(" / ")} mm)` : "";
    s += ` · ${t("b_div").toLowerCase()}: ` + [part("dv", "dv_v"), part("dh", "dv_h")].filter(Boolean).join(", ") + (cuts() ? `, ${t("cut_n")}: ${cuts()}` : "");
  }
  const fs = FACES.filter(f => S.faces.includes(f));
  s += S.text.trim() && fs.length ? ` · «${S.text.trim()}» (${fs.map(f => `${t(FACE_KEY(f))}: ${t("an_" + ancOf(f))}`).join("; ")}; ${t("f_" + S.font)})` : ` · ${t("no_text")}`;
  const asm = form && form.elements.asm.value;
  return s + (asm ? ` · ${t(asm === "kit" ? "as_kit_s" : "as_ready_s")}` : "");
}
function summary(){
  const el = $("#bxSum"); if(!el) return;
  el.innerHTML = `<b>${S.text.trim() ? "«" + KD.esc(S.text.trim()) + "»" : KD.esc(KD.t(tName()))}</b><span>${KD.esc(describe(KD.lang))}</span>`;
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

/* ---------- DXF for the laser (xTool S1): the same layout as the SVG, mm, layers CUT_OUTER (red), CUT_INNER (black), ENGRAVE (green), outlines last (kd-sheet.js, INK) ---------- */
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
  const ACI = {ENGRAVE:"3", CUT_INNER:"7", CUT_OUTER:"1"}, late = [], L = layout(M), out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC",
    "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "3",
    ...Object.entries(ACI).flatMap(([k, c]) => ["0", "LAYER", "2", k, "70", "0", "62", c, "6", "CONTINUOUS"]), "0", "ENDTAB", "0", "ENDSEC",
    "0", "SECTION", "2", "ENTITIES"];
  const num = v => (Math.round(v * 1000) / 1000).toString();
  const nums = numLines(M), poly = (pts, layer, tf, open) => {
    out.push("0", "POLYLINE", "8", layer, "62", ACI[layer], "66", "1", "70", open ? "0" : "1", "10", "0", "20", "0", "30", "0");
    pts.forEach(p => { const [X, Y] = tf(p); out.push("0", "VERTEX", "8", layer, "10", num(X), "20", num(L.h - Y), "30", "0"); });
    out.push("0", "SEQEND", "8", layer);
  };
  L.items.forEach(it => {
    const pt = it.pt, kf = CUT_OUT + beamD;
    const tf = it.rot ? ([x, y]) => [it.x + pt.h - y, it.y + x] : ([x, y]) => [it.x + x, it.y + y];
    const e = it.eng || {};
    [e.pat, e.text].forEach(d => { if(d) pathPolys(d).forEach(p => poly(p, "ENGRAVE", tf)); });
    (nums.get(it.name) || []).forEach(l => poly(l, "ENGRAVE", tf, true));
    late.push([offsetPoly(softO(pt), kf), "CUT_OUTER", tf]);
    const holes = (pt.holes || []).slice(); if(pt.hole) holes.push(circ(pt.hole[0], pt.hole[1], pt.hole[2], 72));
    holes.forEach(h => late.unshift([offsetPoly(softH(h, pt), -holeOff(h)), "CUT_INNER", tf]));
  });
  late.forEach(a => poly(...a));
  out.push("0", "ENDSEC", "0", "EOF");
  return out.join("\n") + "\n";
}

/* ---------- printed assembly guide for a kit: parts list, tips, steps with pictures of the client's own box ---------- */
const partKey = name => {
  const m = /^(drawer\d+-)?(.+?)(-left|-right|\d+)?$/.exec(name), base = m[2];
  if(m[1]) return {front:"dfront", back:"dback", bottom:"dbottom", side:"dside", handle:"hdd"}[base];
  return {"divider-v":"dv", "divider-h":"dh", "foot-a":"fta", "foot-b":"ftb", "skirt-front":"skf", "skirt-side":"sks", "drawer-handle":"hdd"}[base] || base;
};
const parts0 = M => M.parts.feet || [];
/* the parts of a box, grouped; numbers in the order they are listed: the same in the guide and engraved in the laser files (owner, Dec 27, kd-num.js) */
function groupsOf(M){
  const p = M.p, chest = p.type === "chest", combo = p.type === "combo";
  const groups = [];
  M.list.forEach(it => { const k = partKey(it.name), z = /^d[vh]$/.test(k) ? polyD(it.pt.pts) : ""; let g = groups.find(x => x.k === k && x.z === z); if(!g){ g = {k, z, it, n:0}; groups.push(g); } g.n++; });
  const ORDER = combo ? ["bottom", "back", "side", "deck", "front", "lid", "handle", "dv", "dh", "shelf", "rail", "dfront", "dback", "dbottom", "dside", "hdd", "fta", "ftb", "skf", "sks"] : chest ? ["top", "bottom", "back", "side", "shelf", "rail", "dfront", "dback", "dbottom", "dside", "handle", "fta", "ftb", "skf", "sks"] : ["bottom", "front", "back", "side", "lid", "handle", "dv", "dh", "fta", "ftb", "skf", "sks"];
  groups.sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k));
  return groups;
}
function numLines(M){
  const by = new Map(); if(!window.KDNum) return by; const G = groupsOf(M);
  M.list.forEach(it => { const k = partKey(it.name), z = /^d[vh]$/.test(k) ? polyD(it.pt.pts) : "", n = G.findIndex(x => x.k === k && x.z === z) + 1, e = it.eng || {}, pt = it.pt, holes = (pt.holes || []).slice(); if(pt.hole) holes.push(circ(pt.hole[0], pt.hole[1], pt.hole[2], 36));
    const r = n && KDNum.put({outer:pt.pts, holes, marks:[e.pat, e.text].filter(Boolean).flatMap(d => pathPolys(d)).map(q => ({k:"poly", pts:q}))}, n, {down:true}); by.set(it.name, r ? r.lines : []); });
  return by;
}
function instrHTML(M, lang){
  const I = window.BX_INS[lang] || window.BX_INS.en, p = M.p, chest = p.type === "chest", combo = p.type === "combo";
  const groups = groupsOf(M);
  const no = {}; groups.forEach((g, i) => { g.no = i + 1; (no[g.k] = no[g.k] || []).push(i + 1); });
  const esc = KD.esc, badge = k => (no[k] || []).map(n => `<b class="nb">${n}</b>`).join(" ");
  const fill = s => esc(s).replace(/\{(\w+)\}/g, (_, k) => badge(k));
  const thumb = it => { const pt = it.pt, m = Math.max(pt.w, pt.h) * .04;
    return `<svg viewBox="${-m} ${-m} ${f2(pt.w + 2 * m)} ${f2(pt.h + 2 * m)}">` + partSVG(Object.assign({}, it, {x:0, y:0, rot:0}), {sw:f2(Math.max(pt.w, pt.h) / 160)}) + `</svg>`; };
  /* the steps and what each picture shows */
  const hd = p.hdl ? ["handle"] : [], hd2 = combo && p.hdd ? ["handle2"] : [], ft = p.fh ? ["feet"] : [], leg = parts0(M).some(f => f.name === "foot-a");
  const all = (combo ? ["bottom", "deck", "front", "back", "sideL", "sideR", "dv", "dh", "lid", "shelf", "rail", "drawer"].concat(hd2) : chest ? ["top", "bottom", "back", "sideL", "sideR", "shelf", "rail", "drawer"] : ["bottom", "front", "back", "sideL", "sideR", "dv", "dh", "lid"]).concat(hd, ft);
  let steps;
  if(combo){
    const dv = p.xs.length, dh = p.ys.length, divs = (dv ? ["dv"] : []).concat(dh ? ["dh"] : []), sh = p.n > 1 ? ["shelf"] : [], n1 = p.n > 1 ? "" : "0";
    const low = ["bottom", "rail"].concat(sh), upr = ["deck", "front"].concat(divs), body = all.filter(k => !["drawer", "handle2"].includes(k)), no = (...k) => body.filter(x => !k.includes(x)), two = p.top === "two";
    steps = [{txt:p.n > 1 ? "rail" : "rail0", show:low, hi:["rail"]}];
    if(divs.length) steps.push({txt:dv && dh ? "cdiv" : "cdiv1", show:["deck"].concat(divs), hi:divs});
    steps.push({txt:"cfr", show:upr, hi:["front"]});
    if(two) steps.push({txt:"c2s" + n1, show:no("back", "lid", "handle"), hi:["sideL", "sideR"]}, ...(p.hdl ? [{txt:"hd2", show:["lid", "handle"], hi:["handle"]}] : []),
      {txt:"lid2", show:no("back"), hi:["lid"].concat(hd), lid:.75, th:2.5}, {txt:"bk2", show:body, hi:["back"], lid:.75, th:2.5});
    else steps.push({txt:"cbb", show:low.concat("back"), hi:["back"]}, {txt:"csl" + n1, show:no("sideR", "lid", "handle"), hi:["sideL"], th:-.62},
      ...(p.top === "open" ? [{txt:"cs0", show:body, hi:["sideR"]}] : (p.hdl ? [{txt:"hd", show:["lid", "handle"], hi:["handle"]}] : []).concat(
        {txt:"lid", show:no("sideR"), hi:["lid"].concat(hd), lid:.6, th:-.62}, {txt:"sr", show:body, hi:["sideR"], lid:.6})));
    steps.push({txt:p.hdd ? "drh" : "dr", show:all.filter(k => k !== "handle2"), hi:["drawer"], dr:1}, ...(p.hdd ? [{txt:"hdr", show:all, hi:["handle2"], dr:1}] : []),
      {txt:p.n > 1 ? "drin" : "drin1", show:all, hi:[], dr:.35}, {txt:"", show:all, hi:[], lid:1, dr:.6});
  }else if(chest){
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
    if(p.top === "two") steps.push({txt:"fs2", show:["bottom", "front", "sideL", "sideR"].concat(divs, ft), hi:["front", "sideL", "sideR"]},
      ...(p.hdl ? [{txt:"hd2", show:["lid", "handle"], hi:["handle"]}] : []),
      {txt:"lid2", show:["bottom", "front", "sideL", "sideR", "lid"].concat(divs, hd, ft), hi:["lid"].concat(hd), lid:.75, th:2.5},
      {txt:"bk2", show:all, hi:["back"], lid:.75, th:2.5}, {txt:"", show:all, hi:[], lid:1});
    else if(p.top === "open") steps.push({txt:"fb", show:["bottom", "front", "back"].concat(divs, ft), hi:["front", "back"]},
      {txt:"s0", show:all, hi:["sideL", "sideR"]}, {txt:"", show:all, hi:[]});
    else steps.push({txt:"fb", show:["bottom", "front", "back"].concat(divs), hi:["front", "back"]},
      {txt:"sl", show:["bottom", "front", "back", "sideL"].concat(divs), hi:["sideL"], th:-.62},
      ...(p.hdl ? [{txt:"hd", show:["lid", "handle"], hi:["handle"]}] : []),
      {txt:"lid", show:["bottom", "front", "back", "sideL", "lid"].concat(divs, hd), hi:["lid"].concat(hd), lid:.6, th:-.62},
      {txt:"sr", show:all, hi:["sideR"], lid:.6},
      {txt:"", show:all, hi:[], lid:1});
  }
  /* the feet go into the bottom first; every later picture stands on them */
  if(p.fh){ steps.forEach(s => { if(!s.show.includes("feet") && s.show.includes("bottom")) s.show = s.show.concat("feet"); });
    steps.unshift({txt:leg ? "ft" : "sk", show:["bottom", "feet"], hi:["feet"], ph:1.95}); }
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
  groups.map(g => `<div class="part">${thumb(g.it)}<p><b class="nb">${g.no}</b> <b>${esc(I.n[g.k] || g.k)}</b> × ${g.n}<br><small>${f2(g.it.pt.w)} × ${f2(g.it.pt.h)} mm</small></p></div>`).join("") + `</div>
<h2>${esc(I.tips_t)}</h2><ul>${I.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
<h2>${esc(I.steps_t)}</h2>` +
  steps.map((s, i) => `<div class="step">${pics[i] ? `<img src="${pics[i]}" alt="">` : "<div></div>"}<div><h3>${esc(I.step)} ${i + 1}</h3><p>${fill((s.txt === "drh" ? I.s.dr.replace(/\s[^.]+\.$/, "") : I.s[s.txt]).replace(/\{handle\}/g, combo && s.txt === "hdr" ? "{hdd}" : "$&").replace(p.top === "open" && /^csl/.test(s.txt) ? /, (круглым отверстием назад|the round hole at the back|pyöreä reikä takana|круглим отвором назад)/ : /$^/, ""))}</p></div></div>`).join("") +
  `<div class="end">${!chest && lastPic ? `<img src="${lastPic}" alt="">` : ""}<h3 style="margin:0 0 6px">${esc(I.done_t)}</h3><p style="margin:0">${esc(combo ? (p.top === "open" ? I.done_ch : I.done_cb) : chest ? I.done_ch : p.top === "open" ? I.done.replace(/^.*?[.!]\s/, "") : I.done)}</p></div>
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
  if(k === "H") return [minH(), LIM.H[1]];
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

  const btn = $("#kcSend"), label = $("span", btn), chest = S.type === "chest", H = current.M.p.HT;
  btn.disabled = true; label.textContent = KD.t("o_sending");
  const client = val("comment");
  const payload = {
    name:val("name"), phone:val("phone"), email:val("email"),
    street:val("street"), zip:val("zip"), city:val("city"), country:val("country"),
    qty:Math.max(1, Math.min(500, parseInt(val("qty"), 10) || 1)),
    comment:describe("ru") + (KD.promo() ? `\nПромокод из игры: ${KD.promo().code} (${KD.promo().pct === 100 ? "бесплатно" : "−" + KD.promo().pct + " %"})` : "") + (client ? "\n— " + client : ""), promo:KD.promo() ? KD.promo().code : "",
    shape:"box", shape_name:hasDr() ? T.ru[tName()] : T.ru.box + " " + (S.form === "sq" ? T.ru.f_sq : T.ru.f_rect).toLowerCase(),
    font:S.font, font_name:FONTS[S.font].name, wood:S.wood, wood_name:KD.t("w_" + S.wood),
    line1:KD.t(chest ? "ord_ch" : hasDr() ? "ord_cb" : "ord_l1").slice(0, 14), line2:`${S.W}×${S.D}×${H} mm`.slice(0, 14), size_mm:`${S.W}x${S.D}x${H}`,
    box:{type:S.type, w:S.W, d:S.D, h:H, ply:S.t, pattern:S.pat, text:S.text.trim(), position:FACES.filter(f => S.faces.includes(f)), anchor:Object.fromEntries(FACES.filter(f => S.faces.includes(f)).map(f => [f, ancOf(f)])),
         sheets:layout(current.M).sheets ? layout(current.M).n : 0, special:!layout(current.M).sheets,
         material_eur:layout(current.M).sheets ? layout(current.M).n * SHEET_EUR : null,
         drawers:hasDr() ? S.drawers : 0, compartment_h:S.type === "combo" ? current.M.p.up : 0, assembly:asm, handle:current.M.p.hdl || current.M.p.hdd ? S.handle : "none", lid:chest ? "" : S.top, feet:footH() ? S.feet : "none", feet_h:footH(), corners:S.rd, walls_out:cuts() ? S.cut : [], compartments_w:chest ? [] : comps("dv"), compartments_d:chest ? [] : comps("dh")},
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
  const H = current.M.p.HT, asm = form.elements.asm.value;
  const it = {kind:"box", wood:S.wood, title:`${KD.t(tName())} ${S.W}×${S.D}×${H} mm`, desc:describe(KD.lang), note:describe("ru"), png:pngData(),
    payload:{svg:laserSVG(current.M), dxf:laserDXF(current.M), instr:asm === "kit" ? instrHTML(current.M, KD.lang) : "", png:pngData(), size_mm:`${S.W}x${S.D}x${H}`,
      font:FONTS[S.font].name, line1:S.text.trim().slice(0, 40), shape:T.ru[tName()]}};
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
  else if(t.name === "type"){ if(t.value === "combo"){ if(S.type === "lid") S.drawers = 1; S.type = "combo"; roomy(); } S.type = t.value; applyType(); sizeChanged(); }
  else if(t.name === "drawers" || t.name === "t"){ S[t.name] = +t.value; if(S.type === "combo") roomy(); if(hasDr()) S.H = Math.max(S.H, minH()); renderNav(); syncInputs(); sizeChanged(); }
  else if(t.name === "rd"){ S.rd = +t.value; schedule(); }
  else if(t.name === "handle"){ S.handle = t.value; sizeChanged(); }
  else if(t.name === "top" || t.name === "feet"){ S[t.name] = t.value; if(t.name === "feet") lookFeet(); if(t.name === "top" && t.value === "open"){ S.faces = S.faces.filter(f => f !== "lid"); if(S.act === "lid") S.act = S.faces[0] || null; } renderNav(); feetUI(); sizeChanged(); }
  else if(["wood", "pat", "font"].includes(t.name)){ S[t.name] = t.value; schedule(); }
});
["#bxFh", "#bxFhN"].forEach(q => ["input", "change"].forEach(ev => $(q).addEventListener(ev, e => { const v = Math.round(+e.target.value); if(v >= 10 && v <= 40) S.fh = v; else if(ev === "input") return; feetUI(); schedule(); })));
["#bxUp", "#bxUpN"].forEach(q => ["input", "change"].forEach(ev => $(q).addEventListener(ev, e => { const v = Math.round(+e.target.value), r = $("#bxUp"); if(v >= +r.min && v <= +r.max) S.up = v; else if(ev === "input") return; upUI(); schedule(); })));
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
  if(panes[i].dataset.pane === "feet") lookFeet();
}
const lookFeet = () => { if(view === "3d" && S.feet !== "none" && window.BX3D && BX3D.look) BX3D.look(.62, 1.4); };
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
  $("#bxPos").innerHTML = facesOf().map(k => `<button type="button" class="bx-fc${S.faces.includes(k) ? " on" : ""}${has && k === S.act ? " act" : ""}" data-face="${k}" aria-pressed="${S.faces.includes(k)}">${esc(faceName(k))}</button>`).join("");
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
  if(!facesOf().includes(k)) return;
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
window.BX = {/* files for the laser at the plywood the master measured (kd-cut.js); keep = put the shown thickness back afterwards */
  async cut(ply, keep, sheet, kerf){ const t0 = S.t; S.t = ply; await update(); if(Array.isArray(sheet)) [SHEET, SHEET_V] = sheet; layoutCache.delete(current.M); const L = layout(current.M); beamD = kerf >= .05 && kerf <= .4 ? (kerf - .15) / 2 : 0; const r = {svg:laserSVG(current.M), dxf:laserDXF(current.M), sheets:L.sheets ? L.n : 1, w:L.w, h:L.h, size:`${S.W}x${S.D}x${current.M.p.HT}`, parts:L.items.length, big:!L.sheets}; beamD = 0; SHEET = SHEET_V = 300; layoutCache.delete(current.M); if(keep){ S.t = t0; await update(); } return r; },
  svg:() => current && laserSVG(current.M), plan:() => current && planSVG(current.M), png:() => current && pngData(),
  state:S, model:() => current && current.M, params, cparams, buildParts, chestParts, lidArt, PATTERNS, CORNER, FULL, offsetPoly, layout, setView, setCount,
  set:(o) => { Object.assign(S, o); S.t = 3; if(!WOODS[S.wood]) S.wood = "birch"; applyType(); compInputs(); if(view === "in") renderInside(); return update(); }};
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
