/* Karlo_design — Workshop studio (studio.html): the students' own place.
   Children (nickname + age only), the level-1 programme they tick off, the medallion with the stars the master gives,
   three layered plywood builders (night light, car, motorcycle) and «My works».
   Without the cloud account everything lives in this browser (and the page says so). With it, the children and the
   stars come from Firestore (kd-account.js → KDA.kids); the stars are written only by the admin. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const SLOTS = 10;              /* star slots on the level-1 medallion (as on the medallion in the Workshop photos) */
const WORKS = ["lamp", "box", "bike", "house"];
const PHONE = "358415778406";
const KEY = "kd_studio_v1", MAXW = 24;

const D = {
en:{st_kick:"Karlo Workshop · student's room",st_h1:"My <em>workshop</em>",st_lead:"A student's own place: the works from the classes, the stars on the medallion and the builders — design a piece before the class and show it to the master.",
m_local:"For now the room works on this device: everything stays in this browser. Stars are given by the master at the class — they will appear here once the room is connected to the cloud.",
m_out:"Sign in to see your students and their stars on all your devices.",m_in:"Signed in as {e}. Designs from the builders are kept on this device.",sign:"Sign in",cloud_err:"Could not load data from the cloud. Please check the connection.",
kids_t:"Students",kid_add:"Add a student",kid_nick:"Student's nickname",kid_nick_ph:"E.g. Misha — no surname",kid_age:"Age",kid_save:"Save",kid_cancel:"Cancel",
kid_note:"Only a nickname and age — no surname, no photos.",kid_empty:"Add a student — your child, or yourself if you take the classes.",kid_rm:"Remove student",kid_rm_q:"Remove «{n}» and their marks?",kid_bad:"Please write a nickname.",
med_t:"Medallion · level 1",med_d:"For every class the master gives a gold star.",med_n:"Stars: {n} of {m}",med_wait:"Stars are given by the master at the class.",med_alt:"Medallion: {n} of {m} stars",
pr_t:"Level 1 programme",pr_d:"A new piece at every class. Mark what is already made — the master confirms it with a star.",
w_lamp:"Lamp",w_box:"Box",w_bike:"Bicycle",w_house:"Little house",s_none:"Not started",s_doing:"Making it",s_done:"Done",s_star:"Star from the master",s_self:"your own mark",
mk_k:"Builders",mk_t:"Design a piece <em>before the class</em>",mk_d:"Put a model together from plywood layers, turn it in 3D and save it to your works — the master will look at it and help to make it real.",tab_aria:"Choose a builder",
k_lamp:"Night light",k_car:"Car",k_moto:"Motorcycle",k_lamp_d:"A layered scene, lit from behind",k_car_d:"A plywood kit on tabs: doors, hood and wheels move",k_moto_d:"Two frames on tabs, turning fork, spinning wheels",k_bike:"Bicycle",k_bike_d:"Frame on tabs, turning fork, pedals that spin",
o_house_style:"Style",cab_go:"Medallion, stars and the programme — in your account →",k_house:"Little house",k_house_d:"10 styles: walls on finger joints, a door on box-lid hinges",sy_scandi:"Scandinavian",sy_finnish:"Finnish cottage",sy_chalet:"Alpine chalet",sy_tudor:"Half-timbered",sy_canal:"Dutch canal house",sy_mediterranean:"Mediterranean",sy_japanese:"Japanese",sy_barn:"Barn",sy_izba:"Log cabin",k_dino:"Dinosaur",k_plane:"Airplane",k_tree:"Christmas tree",k_dino_d:"A slot-together skeleton: spine, ribs, legs",k_plane_d:"Wings slide through the body, wheels on an axle",k_tree_d:"Two halves on a slot, a star on top, light inside",o_ribs:"Ribs",o_tiers:"Tiers",o_H:"Height, mm",o_style:"Ornaments",sy_balls:"Baubles",sy_stars:"Stars",sy_snow:"Snowflakes",o_ply:"Plywood thickness",pl_3:"3 mm",pl_2:"2 mm",ty_rex:"T. rex",ty_trike:"Triceratops",ty_stego:"Stegosaurus",ty_brachio:"Brachiosaurus",ty_bi:"Biplane",ty_mono:"Monoplane",ty_jet:"Jet",
o_scene:"Scene",sc_mountains:"Mountains",sc_forest:"Forest",sc_sea:"Sea",sc_city:"City",o_layers:"Layers",o_W:"Width, mm",o_L:"Length, mm",o_wood:"Plywood",wd_birch:"Birch",
o_light:"Light",lt_warm:"Warm",lt_moon:"Moonlight",lt_rose:"Pink",lt_mint:"Mint",o_type:"Model",ty_fire:"Fire truck",tap:"Tap a moving part: a door, the hood, the handlebar or a wheel",b_open:"Open everything",b_close:"Close everything",ty_police:"Police",ty_ambulance:"Ambulance",ty_taxi:"Taxi",ty_pickup:"Pickup",ty_dump:"Dump truck",ty_tractor:"Tractor",ty_scooter:"Scooter",ty_cruiser:"Cruiser",ty_touring:"Touring",ty_cafe:"Café racer",ty_enduro:"Enduro",ty_mpolice:"Police bike",ty_sidecar:"Sidecar",ty_city:"City",ty_mtb:"Mountain",ty_bmx:"BMX",ty_road:"Road",ty_balance:"Balance bike",ty_tandem:"Tandem",ty_cargo:"Cargo",ty_fatbike:"Fatbike",ty_beach:"Beach cruiser",ty_trike:"Tricycle",ty_sedan:"Sedan",ty_jeep:"Jeep",ty_bus:"Bus",ty_race:"Racer",ty_sport:"Sport",ty_chopper:"Chopper",ty_cross:"Motocross",
o_wheels:"Wheels",wh_S:"Small",wh_M:"Medium",wh_L:"Big",o_wheel:"Wheels made of",o_rims:"Rims",rm_spokes:"Spokes",rm_solid:"Solid",o_text:"Engraving",o_text_ph:"A name or a word",
i_parts:"Parts: {n}",i_sheets:"Sheets 300×300: about {n}",i_size:"Size: {w}×{h}×{d} mm",i_big:"Does not fit a 300×300 sheet — talk to the master.",
b_save:"Save to my works",b_saved:"Saved ✓",b_svg:"Cut file (SVG)",b_wa:"Show the master",b_light_on:"Light on",b_light_off:"Light off",need_kid:"Add a student first — the work is saved to their room.",
wk_t:"My <em>works</em>",wk_empty:"Saved models will appear here.",wk_open:"Open",wk_rm:"Delete",wk_rm_q:"Delete this work?",full:"Up to {n} works can be kept here — delete an old one first.",
wa_msg:"Hello! This is {n} from Workshop. My model in the builder:",gl_fail:"3D does not start in this browser — the settings are still saved.",gl_alt:"3D model: {k}",loading:"Loading 3D…",
saved_local:"Saved on this device.",
pr_n:"Made: {n} of {m}",fx_done:"Well done! «{w}» is made — show it to the master.",fx_star:"A new star from the master!",fx_stars:"{n} new stars from the master!"},
fi:{st_kick:"Karlo Workshop · oppilaan huone",st_h1:"Oma <em>työpaja</em>",st_lead:"Oppilaan oma paikka: tuntien työt, mitalin tähdet ja suunnittelutyökalut — suunnittele työ ennen tuntia ja näytä se ohjaajalle.",
m_local:"Toistaiseksi huone toimii tällä laitteella: kaikki tallentuu vain tähän selaimeen. Tähdet antaa ohjaaja tunnilla — ne näkyvät täällä, kun huone yhdistetään pilveen.",
m_out:"Kirjaudu, niin oppilaat ja tähdet näkyvät kaikilla laitteillasi.",m_in:"Kirjautunut: {e}. Suunnitelmat tallentuvat tälle laitteelle.",sign:"Kirjaudu",cloud_err:"Tietoja ei saatu pilvestä. Tarkista yhteys.",
kids_t:"Oppilaat",kid_add:"Lisää oppilas",kid_nick:"Oppilaan lempinimi",kid_nick_ph:"Esim. Misha — ei sukunimeä",kid_age:"Ikä",kid_save:"Tallenna",kid_cancel:"Peruuta",
kid_note:"Vain lempinimi ja ikä — ei sukunimeä eikä kuvia.",kid_empty:"Lisää oppilas — lapsesi tai itsesi, jos käyt tunneilla.",kid_rm:"Poista oppilas",kid_rm_q:"Poistetaanko «{n}» merkintöineen?",kid_bad:"Kirjoita lempinimi.",
med_t:"Mitali · taso 1",med_d:"Jokaisesta tunnista ohjaaja antaa kultaisen tähden.",med_n:"Tähtiä: {n}/{m}",med_wait:"Tähdet antaa ohjaaja tunnilla.",med_alt:"Mitali: {n}/{m} tähteä",
pr_t:"Tason 1 ohjelma",pr_d:"Joka tunnilla uusi työ. Merkitse valmiit — ohjaaja vahvistaa tähdellä.",
w_lamp:"Valaisin",w_box:"Laatikko",w_bike:"Polkupyörä",w_house:"Pieni talo",s_none:"Ei aloitettu",s_doing:"Teen",s_done:"Valmis",s_star:"Tähti ohjaajalta",s_self:"oma merkintä",
mk_k:"Suunnittelu",mk_t:"Suunnittele työ <em>ennen tuntia</em>",mk_d:"Kokoa malli vanerikerroksista, pyöritä sitä 3D:nä ja tallenna töihisi — ohjaaja katsoo sen ja auttaa tekemään siitä oikean.",tab_aria:"Valitse työkalu",
k_lamp:"Yövalo",k_car:"Auto",k_moto:"Moottoripyörä",k_lamp_d:"Kerroksellinen maisema, valo takana",k_car_d:"Vanerisarja tapeilla: ovet, konepelti ja pyörät liikkuvat",k_moto_d:"Kaksi runkoa tapeilla, kääntyvä haarukka, pyörivät renkaat",k_bike:"Polkupyörä",k_bike_d:"Runko tapeilla, kääntyvä haarukka, pyörivät polkimet",
o_house_style:"Tyyli",cab_go:"Mitali, tähdet ja ohjelma — omalla tililläsi →",k_house:"Pieni talo",k_house_d:"10 tyyliä: seinät sormiliitoksin, ovi rasian kannen saranoilla",sy_scandi:"Skandinaavinen",sy_finnish:"Suomalainen mökki",sy_chalet:"Alppimaja",sy_tudor:"Ristikkotalo",sy_canal:"Kanavatalo",sy_mediterranean:"Välimerellinen",sy_japanese:"Japanilainen",sy_barn:"Lato",sy_izba:"Hirsitupa",k_dino:"Dinosaurus",k_plane:"Lentokone",k_tree:"Joulukuusi",k_dino_d:"Uritettava luuranko: selkäranka, kylkiluut, jalat",k_plane_d:"Siivet rungon läpi, pyörät akselilla",k_tree_d:"Kaksi puoliskoa uralla, tähti latvassa, valo sisällä",o_ribs:"Kylkiluita",o_tiers:"Oksakerroksia",o_H:"Korkeus, mm",o_style:"Koristeet",sy_balls:"Pallot",sy_stars:"Tähdet",sy_snow:"Lumihiutaleet",o_ply:"Vanerin paksuus",pl_3:"3 mm",pl_2:"2 mm",ty_rex:"T. rex",ty_trike:"Triceratops",ty_stego:"Stegosaurus",ty_brachio:"Brachiosaurus",ty_bi:"Kaksitaso",ty_mono:"Yksitaso",ty_jet:"Suihkukone",
o_scene:"Maisema",sc_mountains:"Vuoret",sc_forest:"Metsä",sc_sea:"Meri",sc_city:"Kaupunki",o_layers:"Kerroksia",o_W:"Leveys, mm",o_L:"Pituus, mm",o_wood:"Vaneri",wd_birch:"Koivu",
o_light:"Valo",lt_warm:"Lämmin",lt_moon:"Kuunvalo",lt_rose:"Vaaleanpunainen",lt_mint:"Minttu",o_type:"Malli",ty_fire:"Paloauto",tap:"Napauta liikkuvaa osaa: ovea, konepeltiä, ohjaustankoa tai pyörää",b_open:"Avaa kaikki",b_close:"Sulje kaikki",ty_police:"Poliisi",ty_ambulance:"Ambulanssi",ty_taxi:"Taksi",ty_pickup:"Lava-auto",ty_dump:"Kippiauto",ty_tractor:"Traktori",ty_scooter:"Skootteri",ty_cruiser:"Cruiser",ty_touring:"Matkapyörä",ty_cafe:"Café racer",ty_enduro:"Enduro",ty_mpolice:"Poliisipyörä",ty_sidecar:"Sivuvaunu",ty_city:"Kaupunki",ty_mtb:"Maasto",ty_bmx:"BMX",ty_road:"Maantie",ty_balance:"Potkupyörä",ty_tandem:"Tandem",ty_cargo:"Laatikkopyörä",ty_fatbike:"Fatbike",ty_beach:"Rantapyörä",ty_trike:"Kolmipyörä",ty_sedan:"Sedan",ty_jeep:"Maastoauto",ty_bus:"Bussi",ty_race:"Kilpa-auto",ty_sport:"Urheilu",ty_chopper:"Chopper",ty_cross:"Crossi",
o_wheels:"Pyörät",wh_S:"Pienet",wh_M:"Keskikoko",wh_L:"Isot",o_wheel:"Pyörien puu",o_rims:"Vanteet",rm_spokes:"Pinnat",rm_solid:"Umpinaiset",o_text:"Kaiverrus",o_text_ph:"Nimi tai sana",
i_parts:"Osia: {n}",i_sheets:"Levyjä 300×300: noin {n}",i_size:"Koko: {w}×{h}×{d} mm",i_big:"Ei mahdu 300×300-levylle — kysy ohjaajalta.",
b_save:"Tallenna töihini",b_saved:"Tallennettu ✓",b_svg:"Leikkaustiedosto (SVG)",b_wa:"Näytä ohjaajalle",b_light_on:"Valo päälle",b_light_off:"Valo pois",need_kid:"Lisää ensin oppilas — työ tallentuu hänen huoneeseensa.",
wk_t:"Omat <em>työt</em>",wk_empty:"Tallennetut mallit näkyvät täällä.",wk_open:"Avaa",wk_rm:"Poista",wk_rm_q:"Poistetaanko tämä työ?",full:"Täällä voi säilyttää {n} työtä — poista ensin vanha.",
wa_msg:"Hei! Tässä {n} Workshopista. Malli suunnittelutyökalussa:",gl_fail:"3D ei käynnisty tässä selaimessa — asetukset tallentuvat silti.",gl_alt:"3D-malli: {k}",loading:"Ladataan 3D…",
saved_local:"Tallennettu tälle laitteelle.",
pr_n:"Valmiina: {n}/{m}",fx_done:"Hienoa! «{w}» on valmis — näytä se ohjaajalle.",fx_star:"Uusi tähti ohjaajalta!",fx_stars:"{n} uutta tähteä ohjaajalta!"},
ru:{st_kick:"Karlo Workshop · кабинет ученика",st_h1:"Моя <em>мастерская</em>",st_lead:"Своё место ученика: работы с занятий, звёзды на медальоне и конструкторы — придумай изделие до урока и покажи мастеру.",
m_local:"Пока кабинет работает на этом устройстве: всё хранится только в этом браузере. Звёзды ставит мастер на занятии — они появятся здесь, когда кабинет подключат к облаку.",
m_out:"Войдите, чтобы ученики и их звёзды были на всех ваших устройствах.",m_in:"Вы вошли: {e}. Модели из конструкторов хранятся на этом устройстве.",sign:"Войти",cloud_err:"Не удалось загрузить данные из облака. Проверьте интернет.",
kids_t:"Ученики",kid_add:"Добавить ученика",kid_nick:"Ник ученика",kid_nick_ph:"Например, Миша — без фамилии",kid_age:"Возраст",kid_save:"Сохранить",kid_cancel:"Отмена",
kid_note:"Нужны только ник и возраст — без фамилии и фото.",kid_empty:"Добавьте ученика — ребёнка или себя, если занимаетесь сами.",kid_rm:"Удалить ученика",kid_rm_q:"Удалить «{n}» и его отметки?",kid_bad:"Напишите ник.",
med_t:"Медальон · уровень 1",med_d:"За каждое занятие мастер ставит золотую звезду.",med_n:"Звёзд: {n} из {m}",med_wait:"Звёзды ставит мастер на занятии.",med_alt:"Медальон: {n} звёзд из {m}",
pr_t:"Программа уровня 1",pr_d:"Каждое занятие — новое изделие. Отмечай, что уже сделано, — мастер подтвердит звездой.",
w_lamp:"Светильник",w_box:"Ящик",w_bike:"Велосипед",w_house:"Домик",s_none:"Не начато",s_doing:"Делаю",s_done:"Готово",s_star:"Звезда от мастера",s_self:"своя отметка",
mk_k:"Конструкторы",mk_t:"Придумай изделие <em>до занятия</em>",mk_d:"Собери модель из слоёв фанеры, покрути её в 3D и сохрани в свои работы — мастер посмотрит и поможет сделать её настоящей.",tab_aria:"Выбор конструктора",
k_lamp:"Ночник",k_car:"Машинка",k_moto:"Мотоцикл",k_lamp_d:"Сцена из слоёв со светом сзади",k_car_d:"Набор из фанеры на шипах: двери, капот и колёса двигаются",k_moto_d:"Две рамы на шипах, руль поворачивается, колёса крутятся",k_bike:"Велосипед",k_bike_d:"Рама на шипах, руль поворачивается, педали крутятся",
o_house_style:"Стиль",cab_go:"Медальон, звёзды и программа — в личном кабинете →",k_house:"Домик",k_house_d:"10 стилей: стены на шипах, дверь на петлях как у шкатулки",sy_scandi:"Скандинавский",sy_finnish:"Финский домик",sy_chalet:"Альпийское шале",sy_tudor:"Фахверк",sy_canal:"Голландский на канале",sy_mediterranean:"Средиземноморский",sy_japanese:"Японский",sy_barn:"Амбар",sy_izba:"Изба",k_dino:"Динозавр",k_plane:"Самолёт",k_tree:"Ёлка",k_dino_d:"Скелет на пазах: хребет, рёбра, лапы",k_plane_d:"Крылья сквозь корпус, колёса на оси",k_tree_d:"Две половинки на пазу, звезда на макушке, свет внутри",o_ribs:"Рёбер",o_tiers:"Ярусов",o_H:"Высота, мм",o_style:"Игрушки",sy_balls:"Шарики",sy_stars:"Звёзды",sy_snow:"Снежинки",o_ply:"Толщина фанеры",pl_3:"3 мм",pl_2:"2 мм",ty_rex:"Тираннозавр",ty_trike:"Трицератопс",ty_stego:"Стегозавр",ty_brachio:"Брахиозавр",ty_bi:"Биплан",ty_mono:"Моноплан",ty_jet:"Реактивный",
o_scene:"Сцена",sc_mountains:"Горы",sc_forest:"Лес",sc_sea:"Море",sc_city:"Город",o_layers:"Слоёв",o_W:"Ширина, мм",o_L:"Длина, мм",o_wood:"Фанера",wd_birch:"Берёза",
o_light:"Свет",lt_warm:"Тёплый",lt_moon:"Лунный",lt_rose:"Розовый",lt_mint:"Мятный",o_type:"Модель",ty_fire:"Пожарная",tap:"Нажми на подвижную деталь: дверь, капот, руль или колесо",b_open:"Открыть всё",b_close:"Закрыть всё",ty_police:"Полиция",ty_ambulance:"Скорая",ty_taxi:"Такси",ty_pickup:"Пикап",ty_dump:"Самосвал",ty_tractor:"Трактор",ty_scooter:"Скутер",ty_cruiser:"Круизер",ty_touring:"Турер",ty_cafe:"Кафе-рейсер",ty_enduro:"Эндуро",ty_mpolice:"Полицейский",ty_sidecar:"С коляской",ty_city:"Городской",ty_mtb:"Горный",ty_bmx:"BMX",ty_road:"Шоссейный",ty_balance:"Беговел",ty_tandem:"Тандем",ty_cargo:"Грузовой",ty_fatbike:"Фэтбайк",ty_beach:"Пляжный",ty_trike:"Трёхколёсный",ty_sedan:"Седан",ty_jeep:"Джип",ty_bus:"Автобус",ty_race:"Гоночная",ty_sport:"Спорт",ty_chopper:"Чоппер",ty_cross:"Кросс",
o_wheels:"Колёса",wh_S:"Маленькие",wh_M:"Средние",wh_L:"Большие",o_wheel:"Колёса из",o_rims:"Диски",rm_spokes:"Со спицами",rm_solid:"Сплошные",o_text:"Гравировка",o_text_ph:"Имя или слово",
i_parts:"Деталей: {n}",i_sheets:"Листов 300×300: около {n}",i_size:"Размер: {w}×{h}×{d} мм",i_big:"Не помещается на лист 300×300 — обсудите с мастером.",
b_save:"Сохранить в мои работы",b_saved:"Сохранено ✓",b_svg:"Файл для резки (SVG)",b_wa:"Показать мастеру",b_light_on:"Включить свет",b_light_off:"Выключить свет",need_kid:"Сначала добавьте ученика — работа сохранится в его кабинет.",
wk_t:"Мои <em>работы</em>",wk_empty:"Здесь появятся сохранённые модели.",wk_open:"Открыть",wk_rm:"Удалить",wk_rm_q:"Удалить эту работу?",full:"Здесь помещается {n} работ — сначала удалите старую.",
wa_msg:"Здравствуйте! Это {n} из Workshop. Моя модель в конструкторе:",gl_fail:"3D не запускается в этом браузере — настройки всё равно сохраняются.",gl_alt:"3D-модель: {k}",loading:"Загружаем 3D…",
saved_local:"Сохранено на этом устройстве.",
pr_n:"Сделано: {n} из {m}",fx_done:"Молодец! «{w}» — готово. Покажи мастеру.",fx_star:"Новая звезда от мастера!",fx_stars:"Новых звёзд от мастера: {n}!"},
uk:{st_kick:"Karlo Workshop · кабінет учня",st_h1:"Моя <em>майстерня</em>",st_lead:"Своє місце учня: роботи з занять, зірки на медальйоні й конструктори — придумай виріб до уроку й покажи майстрові.",
m_local:"Поки що кабінет працює на цьому пристрої: усе зберігається лише в цьому браузері. Зірки ставить майстер на занятті — вони з'являться тут, коли кабінет підключать до хмари.",
m_out:"Увійдіть, щоб учні та їхні зірки були на всіх ваших пристроях.",m_in:"Ви увійшли: {e}. Моделі з конструкторів зберігаються на цьому пристрої.",sign:"Увійти",cloud_err:"Не вдалося завантажити дані з хмари. Перевірте інтернет.",
kids_t:"Учні",kid_add:"Додати учня",kid_nick:"Нік учня",kid_nick_ph:"Наприклад, Міша — без прізвища",kid_age:"Вік",kid_save:"Зберегти",kid_cancel:"Скасувати",
kid_note:"Потрібні лише нік і вік — без прізвища й фото.",kid_empty:"Додайте учня — дитину або себе, якщо займаєтеся самі.",kid_rm:"Видалити учня",kid_rm_q:"Видалити «{n}» і його позначки?",kid_bad:"Напишіть нік.",
med_t:"Медальйон · рівень 1",med_d:"За кожне заняття майстер ставить золоту зірку.",med_n:"Зірок: {n} з {m}",med_wait:"Зірки ставить майстер на занятті.",med_alt:"Медальйон: {n} зірок з {m}",
pr_t:"Програма рівня 1",pr_d:"Кожне заняття — новий виріб. Позначай, що вже зроблено, — майстер підтвердить зіркою.",
w_lamp:"Світильник",w_box:"Скринька",w_bike:"Велосипед",w_house:"Будиночок",s_none:"Не почато",s_doing:"Роблю",s_done:"Готово",s_star:"Зірка від майстра",s_self:"своя позначка",
mk_k:"Конструктори",mk_t:"Придумай виріб <em>до заняття</em>",mk_d:"Збери модель із шарів фанери, покрути її в 3D і збережи у свої роботи — майстер подивиться й допоможе зробити її справжньою.",tab_aria:"Вибір конструктора",
k_lamp:"Нічник",k_car:"Машинка",k_moto:"Мотоцикл",k_lamp_d:"Сцена з шарів зі світлом позаду",k_car_d:"Набір із фанери на шипах: двері, капот і колеса рухаються",k_moto_d:"Дві рами на шипах, кермо повертається, колеса крутяться",k_bike:"Велосипед",k_bike_d:"Рама на шипах, кермо повертається, педалі крутяться",
o_house_style:"Стиль",cab_go:"Медальйон, зірки і програма — в особистому кабінеті →",k_house:"Будиночок",k_house_d:"10 стилів: стіни на шипах, двері на петлях як у скриньки",sy_scandi:"Скандинавський",sy_finnish:"Фінський будиночок",sy_chalet:"Альпійське шале",sy_tudor:"Фахверк",sy_canal:"Голландський на каналі",sy_mediterranean:"Середземноморський",sy_japanese:"Японський",sy_barn:"Комора",sy_izba:"Хата-зруб",k_dino:"Динозавр",k_plane:"Літак",k_tree:"Ялинка",k_dino_d:"Скелет на пазах: хребет, ребра, лапи",k_plane_d:"Крила крізь корпус, колеса на осі",k_tree_d:"Дві половинки на пазу, зірка на верхівці, світло всередині",o_ribs:"Ребер",o_tiers:"Ярусів",o_H:"Висота, мм",o_style:"Іграшки",sy_balls:"Кульки",sy_stars:"Зірки",sy_snow:"Сніжинки",o_ply:"Товщина фанери",pl_3:"3 мм",pl_2:"2 мм",ty_rex:"Тиранозавр",ty_trike:"Трицератопс",ty_stego:"Стегозавр",ty_brachio:"Брахіозавр",ty_bi:"Біплан",ty_mono:"Моноплан",ty_jet:"Реактивний",
o_scene:"Сцена",sc_mountains:"Гори",sc_forest:"Ліс",sc_sea:"Море",sc_city:"Місто",o_layers:"Шарів",o_W:"Ширина, мм",o_L:"Довжина, мм",o_wood:"Фанера",wd_birch:"Береза",
o_light:"Світло",lt_warm:"Тепле",lt_moon:"Місячне",lt_rose:"Рожеве",lt_mint:"М'ятне",o_type:"Модель",ty_fire:"Пожежна",tap:"Натисни на рухому деталь: двері, капот, кермо чи колесо",b_open:"Відкрити все",b_close:"Закрити все",ty_police:"Поліція",ty_ambulance:"Швидка",ty_taxi:"Таксі",ty_pickup:"Пікап",ty_dump:"Самоскид",ty_tractor:"Трактор",ty_scooter:"Скутер",ty_cruiser:"Круїзер",ty_touring:"Турер",ty_cafe:"Кафе-рейсер",ty_enduro:"Ендуро",ty_mpolice:"Поліцейський",ty_sidecar:"З коляскою",ty_city:"Міський",ty_mtb:"Гірський",ty_bmx:"BMX",ty_road:"Шосейний",ty_balance:"Біговел",ty_tandem:"Тандем",ty_cargo:"Вантажний",ty_fatbike:"Фетбайк",ty_beach:"Пляжний",ty_trike:"Триколісний",ty_sedan:"Седан",ty_jeep:"Джип",ty_bus:"Автобус",ty_race:"Гоночна",ty_sport:"Спорт",ty_chopper:"Чопер",ty_cross:"Крос",
o_wheels:"Колеса",wh_S:"Маленькі",wh_M:"Середні",wh_L:"Великі",o_wheel:"Колеса з",o_rims:"Диски",rm_spokes:"Зі спицями",rm_solid:"Суцільні",o_text:"Гравіювання",o_text_ph:"Ім'я або слово",
i_parts:"Деталей: {n}",i_sheets:"Аркушів 300×300: близько {n}",i_size:"Розмір: {w}×{h}×{d} мм",i_big:"Не вміщується на аркуш 300×300 — обговоріть із майстром.",
b_save:"Зберегти в мої роботи",b_saved:"Збережено ✓",b_svg:"Файл для різання (SVG)",b_wa:"Показати майстрові",b_light_on:"Увімкнути світло",b_light_off:"Вимкнути світло",need_kid:"Спершу додайте учня — робота збережеться в його кабінет.",
wk_t:"Мої <em>роботи</em>",wk_empty:"Тут з'являться збережені моделі.",wk_open:"Відкрити",wk_rm:"Видалити",wk_rm_q:"Видалити цю роботу?",full:"Тут уміщується {n} робіт — спершу видаліть стару.",
wa_msg:"Вітаю! Це {n} з Workshop. Моя модель у конструкторі:",gl_fail:"3D не запускається в цьому браузері — налаштування все одно зберігаються.",gl_alt:"3D-модель: {k}",loading:"Завантажуємо 3D…",
saved_local:"Збережено на цьому пристрої.",
pr_n:"Зроблено: {n} з {m}",fx_done:"Молодець! «{w}» — готово. Покажи майстрові.",fx_star:"Нова зірка від майстра!",fx_stars:"Нових зірок від майстра: {n}!"}
};
/* the class order: choose a piece, the master cuts it for the next class; one sheet is in the class price, each extra sheet costs more */
const D2 = {
en:{i_one:"On one sheet: up to {v} mm.",b_pick:"Choose for the class",b_dxf:"Cut file (DXF)",i_lim:"Size {a}–{b} mm: the biggest part fits a {s} sheet, the smallest is at least {m} mm.",
i_sheets:"Plywood: {n} × {s}",pr_class:"Class: {c} €",pr_extra:"Extra sheets: {k} × {p} € = {x} €",pr_total:"To bring to the class: {t} €",pr_one:"Fits one sheet — nothing extra to pay.",
pk_t:"Choose «{k}» for the next class",pk_d:"The master gets the drawing and the cut files, cuts the parts and brings them to the class. {n} assembles it there.",
pk_extra:"This piece needs {n} sheets of plywood. The class price covers one sheet; each extra sheet is {p} €.",
pk_ok0:"I am the parent: I agree that this piece needs {n} sheets of plywood and I will pay for the extra plywood.",pk_ok:"I am the parent: I agree to bring {x} € more for the extra plywood (total {t} €).",pk_name:"Parent's name",pk_phone:"Phone",pk_email:"E-mail (optional)",
pk_send:"Choose",pk_cancel:"Cancel",pk_sending:"Sending…",pk_done:"Chosen! «{k}» is in «My works» — in progress. Order {n}.",
pk_err:"Could not send. Please check the connection, or send it to the master on WhatsApp.",pk_need:"Please write the parent's name and phone.",pk_need_ok:"Please tick the parent's consent.",
wk_doing:"In progress",wk_order:"Order {n}",wk_pay:"Pay at the class: {t} €",o_size:"Size, mm"},
fi:{i_one:"Yhdelle levylle: enintään {v} mm.",b_pick:"Valitse tunnille",b_dxf:"Leikkaustiedosto (DXF)",i_lim:"Koko {a}–{b} mm: suurin osa mahtuu {s}-levylle, pienin on vähintään {m} mm.",
i_sheets:"Vaneria: {n} × {s}",pr_class:"Tunti: {c} €",pr_extra:"Lisälevyt: {k} × {p} € = {x} €",pr_total:"Tunnille mukaan: {t} €",pr_one:"Mahtuu yhdelle levylle — ei lisämaksua.",
pk_t:"Valitse «{k}» seuraavalle tunnille",pk_d:"Ohjaaja saa piirroksen ja leikkaustiedostot, leikkaa osat ja tuo ne tunnille. {n} kokoaa sen siellä.",
pk_extra:"Tähän tarvitaan {n} vanerilevyä. Tunnin hintaan kuuluu yksi levy; jokainen lisälevy maksaa {p} €.",
pk_ok0:"Olen vanhempi: hyväksyn, että tähän tarvitaan {n} vanerilevyä, ja maksan lisävanerin.",pk_ok:"Olen vanhempi: tuon {x} € lisää lisävanerista (yhteensä {t} €).",pk_name:"Vanhemman nimi",pk_phone:"Puhelin",pk_email:"Sähköposti (vapaaehtoinen)",
pk_send:"Valitse",pk_cancel:"Peruuta",pk_sending:"Lähetetään…",pk_done:"Valittu! «{k}» on «Omissa töissä» — työn alla. Tilaus {n}.",
pk_err:"Lähetys ei onnistunut. Tarkista yhteys tai lähetä ohjaajalle WhatsAppissa.",pk_need:"Kirjoita vanhemman nimi ja puhelin.",pk_need_ok:"Rastita vanhemman suostumus.",
wk_doing:"Työn alla",wk_order:"Tilaus {n}",wk_pay:"Maksu tunnilla: {t} €",o_size:"Koko, mm"},
ru:{i_one:"На один лист — до {v} мм.",b_pick:"Выбрать",b_dxf:"Файл для резки (DXF)",i_lim:"Размер {a}–{b} мм: самая большая деталь помещается на лист {s}, самая маленькая — не меньше {m} мм.",
i_sheets:"Фанера: {n} × {s}",pr_class:"Мастер-класс: {c} €",pr_extra:"Доп. листы: {k} × {p} € = {x} €",pr_total:"Принести на мастер-класс: {t} €",pr_one:"Помещается на один лист — доплаты нет.",
pk_t:"Выбрать «{k}» на следующий мастер-класс",pk_d:"Мастеру придут эскиз и файлы для резки: он вырежет детали и принесёт на мастер-класс. {n} соберёт изделие там.",
pk_extra:"На это изделие нужно {n} листа фанеры. В цену мастер-класса входит один лист, каждый следующий — {p} €.",
pk_ok0:"Я родитель: согласен(на), что на изделие нужно {n} листа фанеры, и оплачу дополнительную фанеру.",pk_ok:"Я родитель: согласен(на) принести ещё {x} € за дополнительную фанеру (всего {t} €).",pk_name:"Имя родителя",pk_phone:"Телефон",pk_email:"E-mail (необязательно)",
pk_send:"Выбрать",pk_cancel:"Отмена",pk_sending:"Отправляем…",pk_done:"Выбрано! «{k}» в «Моих работах» — в процессе. Заказ {n}.",
pk_err:"Не получилось отправить. Проверьте связь или отправьте мастеру в WhatsApp.",pk_need:"Напишите имя и телефон родителя.",pk_need_ok:"Поставьте галочку согласия родителя.",
wk_doing:"В процессе",wk_order:"Заказ {n}",wk_pay:"Оплата на мастер-классе: {t} €",o_size:"Размер, мм"},
uk:{i_one:"На один аркуш — до {v} мм.",b_pick:"Обрати",b_dxf:"Файл для різання (DXF)",i_lim:"Розмір {a}–{b} мм: найбільша деталь вміщується на аркуш {s}, найменша — не менше {m} мм.",
i_sheets:"Фанера: {n} × {s}",pr_class:"Майстер-клас: {c} €",pr_extra:"Дод. аркуші: {k} × {p} € = {x} €",pr_total:"Принести на майстер-клас: {t} €",pr_one:"Вміщується на один аркуш — доплати немає.",
pk_t:"Обрати «{k}» на наступний майстер-клас",pk_d:"Майстрові прийдуть ескіз і файли для різання: він виріже деталі й принесе на майстер-клас. {n} збере виріб там.",
pk_extra:"На цей виріб потрібно {n} аркуші фанери. У ціну майстер-класу входить один аркуш, кожен наступний — {p} €.",
pk_ok0:"Я батько/мати: згоден(на), що на виріб потрібно {n} аркуші фанери, і оплачу додаткову фанеру.",pk_ok:"Я батько/мати: згоден(на) принести ще {x} € за додаткову фанеру (усього {t} €).",pk_name:"Ім'я батька/матері",pk_phone:"Телефон",pk_email:"E-mail (необов'язково)",
pk_send:"Обрати",pk_cancel:"Скасувати",pk_sending:"Надсилаємо…",pk_done:"Обрано! «{k}» у «Моїх роботах» — у процесі. Замовлення {n}.",
pk_err:"Не вдалося надіслати. Перевірте зв'язок або надішліть майстрові у WhatsApp.",pk_need:"Напишіть ім'я і телефон батьків.",pk_need_ok:"Поставте позначку згоди батьків.",
wk_doing:"У процесі",wk_order:"Замовлення {n}",wk_pay:"Оплата на майстер-класі: {t} €",o_size:"Розмір, мм"}
};
Object.keys(D2).forEach(l => { if(D[l]) Object.assign(D[l], D2[l]); });
/* the ten kits each of night lights, dinosaurs, planes and trees (studio-kits2.js) */
const D3 = {
en:{k_lamp_d:"Scene layers in a frame on a stand, a name board on hinges",k_dino_d:"Legs, jaw and tail turn on plywood strips",k_plane_d:"Wings through the body, a turning propeller, wheels on a strip",k_tree_d:"Two halves on a slot, turning in a box stand, a star on top",
sc_space:"Space",sc_castle:"Castle",sc_farm:"Farm",sc_winter:"Winter",sc_safari:"Safari",sc_dino:"Dinosaurs",
ty_tricera:"Triceratops",ty_raptor:"Velociraptor",ty_ptero:"Pterodactyl",ty_ankylo:"Ankylosaurus",ty_spino:"Spinosaurus",ty_parasaur:"Parasaurolophus",ty_diplo:"Diplodocus",
ty_liner:"Airliner",ty_sea:"Seaplane",ty_glider:"Glider",ty_heli:"Helicopter",ty_freighter:"Cargo plane",ty_fighter:"Fighter",ty_stunt:"Stunt plane",
sy_spiral:"Spiral",sy_pine:"Pine",sy_modern:"Modern",sy_hearts:"Hearts",sy_garland:"Garland",sy_candles:"Candles",sy_deer:"Reindeer"},
fi:{k_lamp_d:"Maisemakerrokset kehyksessä jalustalla, saranoitu nimikyltti",k_dino_d:"Jalat, leuka ja häntä kääntyvät vaneriliuskoilla",k_plane_d:"Siivet rungon läpi, pyörivä potkuri, pyörät liuskalla",k_tree_d:"Kaksi puoliskoa uralla, kääntyy laatikkojalustassa, tähti latvassa",
sc_space:"Avaruus",sc_castle:"Linna",sc_farm:"Maatila",sc_winter:"Talvi",sc_safari:"Safari",sc_dino:"Dinosaurukset",
ty_tricera:"Triceratops",ty_raptor:"Velociraptor",ty_ptero:"Pterodaktyyli",ty_ankylo:"Ankylosaurus",ty_spino:"Spinosaurus",ty_parasaur:"Parasaurolophus",ty_diplo:"Diplodocus",
ty_liner:"Matkustajakone",ty_sea:"Vesitaso",ty_glider:"Purjekone",ty_heli:"Helikopteri",ty_freighter:"Rahtikone",ty_fighter:"Hävittäjä",ty_stunt:"Taitolentokone",
sy_spiral:"Spiraali",sy_pine:"Mänty",sy_modern:"Moderni",sy_hearts:"Sydämet",sy_garland:"Köynnös",sy_candles:"Kynttilät",sy_deer:"Porot"},
ru:{k_lamp_d:"Слои сцены в рамке на подставке, табличка с именем на петлях",k_dino_d:"Лапы, челюсть и хвост поворачиваются на фанерных планках",k_plane_d:"Крылья сквозь корпус, крутится пропеллер, колёса на планке",k_tree_d:"Две половинки на пазу, вращается в подставке-коробке, звезда на макушке",
sc_space:"Космос",sc_castle:"Замок",sc_farm:"Ферма",sc_winter:"Зима",sc_safari:"Сафари",sc_dino:"Динозавры",
ty_tricera:"Трицератопс",ty_raptor:"Велоцираптор",ty_ptero:"Птеродактиль",ty_ankylo:"Анкилозавр",ty_spino:"Спинозавр",ty_parasaur:"Паразауролоф",ty_diplo:"Диплодок",
ty_liner:"Лайнер",ty_sea:"Гидроплан",ty_glider:"Планер",ty_heli:"Вертолёт",ty_freighter:"Грузовой",ty_fighter:"Истребитель",ty_stunt:"Пилотажный",
sy_spiral:"Спираль",sy_pine:"Сосна",sy_modern:"Модерн",sy_hearts:"Сердечки",sy_garland:"Гирлянда",sy_candles:"Свечи",sy_deer:"Олени"},
uk:{k_lamp_d:"Шари сцени в рамці на підставці, табличка з іменем на петлях",k_dino_d:"Лапи, щелепа й хвіст повертаються на фанерних планках",k_plane_d:"Крила крізь корпус, крутиться пропелер, колеса на планці",k_tree_d:"Дві половинки на пазу, обертається в підставці-коробці, зірка на верхівці",
sc_space:"Космос",sc_castle:"Замок",sc_farm:"Ферма",sc_winter:"Зима",sc_safari:"Сафарі",sc_dino:"Динозаври",
ty_tricera:"Трицератопс",ty_raptor:"Велоцираптор",ty_ptero:"Птеродактиль",ty_ankylo:"Анкілозавр",ty_spino:"Спінозавр",ty_parasaur:"Паразауролоф",ty_diplo:"Диплодок",
ty_liner:"Лайнер",ty_sea:"Гідроплан",ty_glider:"Планер",ty_heli:"Гелікоптер",ty_freighter:"Вантажний",ty_fighter:"Винищувач",ty_stunt:"Пілотажний",
sy_spiral:"Спіраль",sy_pine:"Сосна",sy_modern:"Модерн",sy_hearts:"Сердечка",sy_garland:"Гірлянда",sy_candles:"Свічки",sy_deer:"Олені"}
};
Object.keys(D3).forEach(l => { if(D[l]) Object.assign(D[l], D3[l]); });
/* texts of kits added by other scripts (design-gen.js: window.STUDIO_DICT, loaded before this file) */
if(window.STUDIO_DICT) Object.keys(window.STUDIO_DICT).forEach(l => { if(D[l]) Object.assign(D[l], window.STUDIO_DICT[l]); });
KD.page(D);
const t = k => KD.t(k), esc = KD.esc;
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");

/* ---------- storage: this browser (always) + the cloud for children and stars when signed in ---------- */
const load = () => { try{ return Object.assign({kids:[], active:"", designs:[]}, JSON.parse(localStorage.getItem(KEY) || "{}")); }catch(e){ return {kids:[], active:"", designs:[]}; } };
let S = load();
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); return true; }catch(e){ return false; } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const cloud = () => !!(window.KDA && KDA.configured && KDA.user);
let stars = {};                 /* kid id → [{work, at}] from the cloud */
const kid = () => S.kids.find(k => k.id === S.active) || null;

/* ---------- small celebrations (look: fx-learn.css): only for real moments — a new star, a piece made, a save ---------- */
const calm = () => KD.reduce.matches;
const toastEl = document.createElement("div"); toastEl.className = "fx-toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl);
let toastT = 0;
function toast(s){
  toastEl.innerHTML = `<i aria-hidden="true">★</i><span>${esc(s)}</span>`;
  toastEl.classList.remove("in"); void toastEl.offsetWidth; toastEl.classList.add("in");
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("in"), 3800);
}
/* replay a CSS entrance: add the class, take it away when it is done (so a re-render does not replay it) */
function play(el, cls, ms){ if(!el || calm()) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el["_" + cls]); el["_" + cls] = setTimeout(() => el.classList.remove(cls), ms || 900); }
/* a warm tint for each student's initial, from the nickname */
const TINT = ["#3b2a1b", "#2b3424", "#3b2531", "#22303b", "#3b3320", "#2f2539"];
const tint = s => TINT[Array.from(s || "").reduce((a, c) => a + c.codePointAt(0), 0) % TINT.length];

/* ---------- mode line ---------- */
function modeLine(){
  const el = $("#stMode");
  if(window.KDA && KDA.configured){
    el.innerHTML = KDA.user ? esc(fill(t("m_in"), {e:KDA.user.email})) : `${esc(t("m_out"))} <a class="lnk" href="account.html" data-next>${esc(t("sign"))} →</a>`;
  }else el.textContent = t("m_local");
}
document.addEventListener("click", e => { if(e.target.closest("[data-next]")) try{ localStorage.setItem("kd_next", "studio.html"); }catch(x){} });

async function syncCloud(){
  if(!cloud()) return;
  try{
    const list = await KDA.kids.list();
    /* the cloud is the source of truth for the children when signed in */
    S.kids = list.map(k => ({id:k.id, nick:k.nick, age:k.age, progress:k.progress || {}}));
    if(!kid()) S.active = S.kids[0] ? S.kids[0].id : "";
    save();
    stars = {};
    await Promise.all(S.kids.map(async k => { stars[k.id] = await KDA.kids.stars(k.id).catch(() => []); }));
  }catch(e){ $("#stMode").textContent = t("cloud_err"); }
  renderKids(); renderCab();
}

/* ---------- students ---------- */
function renderKids(){
  const box = $("#stKids");
  box.innerHTML = S.kids.map(k => `<button type="button" class="st-kid${k.id === S.active ? " on" : ""}" data-kid="${esc(k.id)}" aria-pressed="${k.id === S.active}">
      <i aria-hidden="true" style="--kh:${tint(k.nick)}">${esc((k.nick || "?").slice(0, 1).toUpperCase())}</i><span>${esc(k.nick)}${k.age ? `<small>${k.age}</small>` : ""}</span></button>`).join("")
    + `<button type="button" class="st-kid add" id="stAdd" aria-expanded="false"><i aria-hidden="true">+</i><span>${esc(t("kid_add"))}</span></button>`;
  $("#stKidEmpty").hidden = S.kids.length > 0;
}
$("#stKids").addEventListener("click", e => {
  const b = e.target.closest("[data-kid]");
  if(b){ const same = S.active === b.dataset.kid; S.active = b.dataset.kid; save(); renderKids(); renderCab(); if(!same){ play($("#stWorks"), "intro", 1200); play($("#stProg"), "intro", 900); }
    renderWorks(); const nb = $(`[data-kid="${CSS.escape(S.active)}"]`); if(nb){ nb.focus(); play(nb, "pop", 600); } return; }
  if(e.target.closest("#stAdd")){ const f = $("#stKidForm"); f.hidden = false; $("#stAdd").setAttribute("aria-expanded", "true"); f.elements.nick.focus(); }
});
$("#stKidForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, nick = f.elements.nick.value.trim().slice(0, 16), age = Math.max(0, Math.min(18, parseInt(f.elements.age.value, 10) || 0));
  if(!nick){ KD.fieldError(f, $("#stKidErr"), esc(t("kid_bad")), f.elements.nick); return; }
  const k = {id:uid(), nick, age, progress:{}};
  if(cloud()){ try{ await KDA.kids.save(k); }catch(x){ $("#stKidErr").textContent = t("cloud_err"); return; } }
  S.kids.push(k); S.active = k.id; save();
  f.reset(); f.hidden = true; renderKids(); renderCab(); renderWorks();
  play($(`[data-kid="${CSS.escape(k.id)}"]`), "pop", 600);
});
$("#stKidCancel").addEventListener("click", () => { $("#stKidForm").hidden = true; $("#stKidForm").reset(); const a = $("#stAdd"); if(a){ a.setAttribute("aria-expanded", "false"); a.focus(); } });
$("#stKidRm").addEventListener("click", async () => {
  const k = kid(); if(!k || !confirm(fill(t("kid_rm_q"), {n:k.nick}))) return;
  if(cloud()){ try{ await KDA.kids.save(Object.assign({}, k, {gone:true})); }catch(x){ return; } }
  S.kids = S.kids.filter(x => x !== k); S.designs = S.designs.filter(d => d.kid !== k.id);
  S.active = S.kids[0] ? S.kids[0].id : ""; save(); renderKids(); renderCab(); renderWorks();
});

/* ---------- medallion + programme ---------- */
/* fresh = how many of the n stars are new since the last visit: they come in last, with a ring and rays */
function medallion(n, fresh){
  const R = 80, slots = [], fx = [];
  for(let i = 0; i < SLOTS; i++){
    const a = -Math.PI / 2 + i * Math.PI * 2 / SLOTS, x = Math.cos(a) * 62, y = Math.sin(a) * 62, on = i < n, nu = on && i >= n - (fresh || 0);
    const pts = []; for(let j = 0; j < 10; j++){ const r = j % 2 ? 4.6 : 10.5, b = -Math.PI / 2 + j * Math.PI / 5; pts.push((x + Math.cos(b) * r).toFixed(1) + "," + (y + Math.sin(b) * r).toFixed(1)); }
    const d = nu ? (n - fresh) * .07 + .4 + (i - n + fresh) * .35 : i * .07;
    slots.push(`<polygon class="${on ? "on" : ""}${nu ? " fresh" : ""}${i === n ? " nx" : ""}" points="${pts.join(" ")}" style="--d:${d.toFixed(2)}s"/>`);
    if(nu) fx.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" style="--d:${(d + .25).toFixed(2)}s"><circle class="fx-ring" r="11"/><g class="fx-rays">${
      Array.from({length:8}, (_, j) => { const c = Math.cos(j * Math.PI / 4), s = Math.sin(j * Math.PI / 4); return `<line x1="${(c * 14).toFixed(1)}" y1="${(s * 14).toFixed(1)}" x2="${(c * 20).toFixed(1)}" y2="${(s * 20).toFixed(1)}"/>`; }).join("")}</g></g>`);
  }
  return `<svg viewBox="-100 -100 200 200" role="img" aria-label="${esc(fill(t("med_alt"), {n, m:SLOTS}))}">
    <defs><radialGradient id="stMg" cx="-.3" cy="-.4" r="1.2"><stop offset="0" stop-color="#d9b27a"/><stop offset=".7" stop-color="#9c6b3c"/><stop offset="1" stop-color="#6e4724"/></radialGradient>
    <linearGradient id="stSh"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff6dc" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="stClip"><circle r="${R + 12}"/></clipPath></defs>
    <circle r="${R + 12}" fill="url(#stMg)"/><circle r="${R + 12}" fill="none" stroke="#3b2414" stroke-width="1.4"/>
    <circle r="40" fill="#e6cfa2"/><circle r="40" fill="none" stroke="#7a5230" stroke-width="1"/>
    <text y="-2" text-anchor="middle" class="st-ml">L1</text><text y="18" text-anchor="middle" class="st-ms">Papa Karlo</text>
    <circle cy="-${R + 2}" r="5" fill="#16110c"/>${slots.join("")}${fx.join("")}
    <g clip-path="url(#stClip)" aria-hidden="true"><g transform="rotate(22)"><rect class="fx-sheen" x="-30" y="-130" width="44" height="260" fill="url(#stSh)"/></g></g></svg>`;
}
/* stars the master gave since this device last showed them (cloud only: without the cloud there are no stars yet) */
function freshStars(k, n){
  if(!k || !Array.isArray(stars[k.id])) return 0;
  const key = "kd_st_seen_" + k.id; let seen = null;
  try{ seen = localStorage.getItem(key); localStorage.setItem(key, String(n)); }catch(e){ return 0; }
  if(seen === null) return 0;
  const f = Math.max(0, Math.min(n, SLOTS) - Math.min(+seen || 0, SLOTS));
  if(f) toast(f > 1 ? fill(t("fx_stars"), {n:f}) : t("fx_star"));
  return f;
}
let lastMed = [0, 0];
let moved = null;              /* {w, from} — the programme switch whose thumb should slide */
function renderCab(){
  const k = kid(), on = !!k;
  $("#stCab").classList.toggle("off", !on); $("#stKidRm").hidden = !on;
  const st = on ? (stars[k.id] || []) : [];
  lastMed = [Math.min(SLOTS, st.length), freshStars(k, st.length)];
  $("#stMed").innerHTML = medallion(...lastMed);
  $("#stMedN").textContent = fill(t("med_n"), {n:st.length, m:SLOTS});
  $("#stMedW").hidden = st.length > 0;
  const pr = on ? k.progress || {} : {}, ST = ["none", "doing", "done"];
  $("#stProg").innerHTML = WORKS.map(w => {
    const v = pr[w] || "none", star = st.some(s => s.work === w), mv = moved && moved.w === w && moved.from !== ST.indexOf(v);
    return `<li class="st-w${star ? " star" : ""}" data-w="${w}" data-v="${v}"><b>${esc(t("w_" + w))}</b>
      <div class="st-seg" role="radiogroup" aria-label="${esc(t("w_" + w))}"><span class="st-th${mv ? " mv" : ""}" aria-hidden="true" style="--i:${ST.indexOf(v)};--f:${mv ? moved.from : 0}"></span>${ST.map(s =>
        `<button type="button" role="radio" aria-checked="${v === s}" data-s="${s}"${on ? "" : " disabled"}>${esc(t("s_" + s))}</button>`).join("")}</div>
      ${star ? `<em class="st-star">★ ${esc(t("s_star"))}</em>` : v !== "none" ? `<em class="st-self">${esc(t("s_self"))}</em>` : ""}</li>`;
  }).join("");
  moved = null;
  const done = WORKS.filter(w => pr[w] === "done").length;
  $("#stPn span").textContent = fill(t("pr_n"), {n:done, m:WORKS.length});
  $("#stPn i").style.setProperty("--p", (done / WORKS.length * 100) + "%");
}
$("#stMed").addEventListener("click", () => { if(calm()) return; const k = kid(), st = k ? (stars[k.id] || []) : []; $("#stMed").innerHTML = medallion(Math.min(SLOTS, st.length), 0); });
$("#stProg").addEventListener("click", async e => {
  const b = e.target.closest("[data-s]"), k = kid(); if(!b || !k) return;
  const w = b.closest("[data-w]").dataset.w, was = (k.progress || {})[w] || "none";
  if(was === b.dataset.s) return;
  moved = calm() ? null : {w, from:["none", "doing", "done"].indexOf(was)};
  k.progress = Object.assign({}, k.progress, {[w]:b.dataset.s}); save(); renderCab();
  const nb = $(`[data-w="${w}"] [data-s="${b.dataset.s}"]`); nb && nb.focus();
  if(b.dataset.s === "done"){ play($(`.st-w[data-w="${w}"]`), "cheer", 1200); toast(fill(t("fx_done"), {w:t("w_" + w)})); }
  if(cloud()) KDA.kids.save(k).catch(() => { $("#stMode").textContent = t("cloud_err"); });
});
/* arrow keys move between the three states, like real radio buttons */
$("#stProg").addEventListener("keydown", e => {
  const b = e.target.closest("[data-s]"); if(!b) return;
  const m = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[e.key]; if(!m) return;
  e.preventDefault(); const all = $$("[data-s]", b.parentElement), i = (all.indexOf(b) + m + 3) % 3; all[i].click();
});

/* ---------- the builders ---------- */
let kindNow = "lamp", P = STM.defaults("lamp"), model = null, editing = null;
const KINDS = STM.KINDS;
/* the studio works only with 3 mm plywood: the thickness choice is gone, old 2 mm designs open as 3 mm */
for(const k in KINDS) if(KINDS[k].ply) KINDS[k].ply = ["3"];
/* a field label can be kind-specific: o_<kind>_<field> (the house «style» is not the tree «ornaments») */
const kLab = (tr, k) => { const key = "o_" + kindNow + "_" + k, v = tr(key); return v && v !== key ? v : tr("o_" + k); };
const OPT = Object.assign({scene:"sc_", wood:"wd_", wheel:"wd_", light:"lt_", type:"ty_", wheels:"wh_", rims:"rm_", style:"sy_", ply:"pl_"}, window.STUDIO_OPT || {});   /* + chip prefixes of kits from other scripts (design-gen.js) */
/* the sliders (size and the other numbers) sit right under the 3D view: the child sees the model change while dragging (owner, Dec 15) */
const SZ = (() => { let b = $("#stSz"); if(!b){ b = document.createElement("div"); b.id = "stSz"; b.className = "st-ctl st-sz"; const st = $("#stStage"); if(st) st.after(b); } return b; })();
const LIVE = k => ((STM.LIVE || {})[kindNow] || {})[k];   /* a slider that only turns a part in the 3D (no rebuild) */
function liveAll(){ const L = (STM.LIVE || {})[kindNow]; if(!L || !window.ST3D || !ST3D.aim) return; for(const f in L) if(P[f] !== undefined) ST3D.aim(L[f], (+P[f] || 0) * Math.PI / 180); }
function controls(){
  const K = KINDS[kindNow], box = $("#stCtl");
  SZ.innerHTML = Object.keys(K).filter(k => typeof K[k][0] === "number").map(k => {
    const v = K[k], step = v[3] || 1, L = k === sizeKey(kindNow) ? limits(kindNow, P) : null;   /* the size slider is drawn with the same range the note shows */
    return `<label class="st-f st-r" data-f="${k}"><span>${esc(L ? t("o_size") : kLab(t, k))} <output>${P[k]}</output></span><input type="range" name="${k}" min="${L ? L.lo : v[0]}" max="${L ? L.hi : v[1]}" step="${step}" value="${P[k]}"></label>`;
  }).join("");
  SZ.hidden = !SZ.innerHTML;
  box.innerHTML = Object.keys(K).map(k => {
    const v = K[k];
    if(typeof v[0] === "number") return "";   /* under the 3D view */
    if(v.length < 2) return "";   /* nothing to choose */
    return `<fieldset class="st-f" data-f="${k}"><legend>${esc(kLab(t, k))}</legend><div class="st-chips">${v.map(o => `<label><input type="radio" name="${k}" value="${o}"${P[k] === o ? " checked" : ""}><span>${esc(t(OPT[k] + o))}</span></label>`).join("")}</div></fieldset>`;
  }).join("") + `<label class="st-f"><span>${esc(kLab(t, "text"))} <output id="stTc">${P.text.length}/12</output></span><input type="text" name="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="${esc(t("o_text_ph"))}" value="${esc(P.text)}"><p class="note kc-tinfo" id="stTn" aria-live="polite"></p></label>`;
  $("#stLight").hidden = !K.light;
  fieldsFor();
}
/* the fire truck is a box on tabs: the glued-layer settings of the other cars do not apply to it */
function fieldsFor(){ $$("[data-f]", $("#stCtl")).concat($$("[data-f]", SZ)).forEach(f => { f.hidden = kindNow === "car" && P.type === "fire" && (f.dataset.f === "layers" || f.dataset.f === "wheels"); }); }
function onField(e){
  const el = e.target; if(!el.name) return;
  if(el.type === "range" && LIVE(el.name)){ P[el.name] = +el.value; const o = el.parentElement.querySelector("output"); if(o) o.textContent = el.value; liveAll(); return; }
  if(el.name === "text"){ P.text = KD.engraveText(el, $("#stTn")).slice(0, 12); $("#stTc").textContent = P.text.length + "/12"; }
  else if(el.type === "range"){ P[el.name] = +el.value; const o = el.parentElement.querySelector("output"); if(o) o.textContent = el.value; }
  else if(el.type === "radio" && el.checked){ P[el.name] = el.value; fieldsFor(); if(el.name === "type" || el.name === "scene" || el.name === "style") fitOne(); applyLim(); }
  schedule();
}
$("#stCtl").addEventListener("input", onField); SZ.addEventListener("input", onField);
$$(".st-tab[data-k]").forEach(b => b.addEventListener("click", () => pick(b.dataset.k)));
$(".st-tabs").addEventListener("keydown", e => {
  const m = {ArrowRight:1, ArrowLeft:-1}[e.key]; if(!m) return;
  const all = $$(".st-tab[data-k]"), i = (all.findIndex(b => b.dataset.k === kindNow) + m + all.length) % all.length; pick(all[i].dataset.k); all[i].focus();
});
let picked = false;
function pick(k, params){
  if(picked && k !== kindNow){ play($("#stCtl"), "sw", 800); play($("#stStage"), "sw", 700); }
  picked = true; kindNow = k; P = Object.assign(STM.defaults(k), params || {});
  const lg = (STM.legacy || {})[k]; if(lg) for(const f in lg) if(lg[f][P[f]]) P[f] = lg[f][P[f]];
  for(const f in KINDS[k]) if(typeof KINDS[k][f][0] !== "number" && !KINDS[k][f].includes(P[f])) P[f] = KINDS[k][f][0]; editing = params ? editing : null;
  if(!params) fitOne();
  $$(".st-tab[data-k]").forEach(b => { const on = b.dataset.k === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; b.classList.toggle("on", on); });
  controls(); build(); $("#stSave").textContent = t("b_save");
}
let tmr = 0;
const schedule = () => { clearTimeout(tmr); tmr = setTimeout(build, 90); $("#stSave").textContent = t("b_save"); };

/* sheets: a simple shelf layout of the part outlines on 300×300 mm plywood (3 mm gaps) */
/* the plywood sheet of the classes (300×400 later: change SHEET_H), prices of the class and of each extra sheet */
const SHEET_W = 300, SHEET_H = 300, GAP = 3, MIN_PART = 4, PRICE_CLASS = ((window.KD_STUDENT_CFG || {}).price || {}).base ?? 15, PRICE_SHEET = ((window.KD_STUDENT_CFG || {}).price || {}).sheet ?? 2, SHOW_PRICES = false;   /* prices hidden for now (see the end of site.css) */
const SHEET_TXT = SHEET_W + "×" + SHEET_H;
const ENDPOINT = "https://script.google.com/macros/s/AKfycbxRxy6rg3FuSNiE-lkOuybJczjOaHNdUdxenjx7NTnuYr3cEXYwpQUIsiIVgT-pBc8/exec";
function bbox(p){ let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.outer.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return {x:a, y:b, w:c - a, h:d - b}; }
function layout(m){
  /* MaxRects on each sheet (best short side fit), a part may turn by 90°; parts keep a GAP between them and from the edge */
  const items = m.parts.map(p => ({p, b:bbox(p)})).sort((u, v) => Math.max(v.b.w, v.b.h) - Math.max(u.b.w, u.b.h) || v.b.w * v.b.h - u.b.w * u.b.h);
  const sheets = []; let big = false;
  const newSheet = () => ({free:[{x:GAP, y:GAP, w:SHEET_W - GAP, h:SHEET_H - GAP}], place:[]});
  const find = (sh, w, h) => {
    let best = null;
    sh.free.forEach(f => [false, true].forEach(rot => {
      const ww = (rot ? h : w) + GAP, hh = (rot ? w : h) + GAP;
      if(ww <= f.w + 1e-6 && hh <= f.h + 1e-6){ const sc = Math.min(f.w - ww, f.h - hh); if(!best || sc < best.sc) best = {x:f.x, y:f.y, ww, hh, rot, sc}; }
    }));
    return best;
  };
  const use = (sh, r) => {
    const out = [];
    sh.free.forEach(f => {
      if(r.x >= f.x + f.w || r.x + r.ww <= f.x || r.y >= f.y + f.h || r.y + r.hh <= f.y){ out.push(f); return; }
      if(r.x > f.x) out.push({x:f.x, y:f.y, w:r.x - f.x, h:f.h});
      if(r.x + r.ww < f.x + f.w) out.push({x:r.x + r.ww, y:f.y, w:f.x + f.w - r.x - r.ww, h:f.h});
      if(r.y > f.y) out.push({x:f.x, y:f.y, w:f.w, h:r.y - f.y});
      if(r.y + r.hh < f.y + f.h) out.push({x:f.x, y:r.y + r.hh, w:f.w, h:f.y + f.h - r.y - r.hh});
    });
    sh.free = out.filter((a, i) => !out.some((b, j) => j !== i && a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h && (j < i || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h)));
  };
  items.forEach(it => {
    const {w, h} = it.b;
    if(Math.min(w, h) > Math.min(SHEET_W, SHEET_H) - 2 * GAP || Math.max(w, h) > Math.max(SHEET_W, SHEET_H) - 2 * GAP) big = true;
    let sh = null, r = null;
    for(const s of sheets){ r = find(s, w, h); if(r){ sh = s; break; } }
    if(!r){ sh = newSheet(); sheets.push(sh); r = find(sh, w, h) || {x:GAP, y:GAP, ww:w + GAP, hh:h + GAP, rot:false}; }
    use(sh, r); sh.place.push({p:it.p, b:it.b, x:r.x, y:r.y, rot:r.rot});
  });
  return {sheets, big};
}
/* a part's own mm → the sheet (SVG: y down from the top edge); a turned part goes 90° counter-clockwise */
function sheetTf(q, ox){
  const b = q.b, H = q.rot ? b.w : b.h;
  return pts => pts.map(([x, y]) => { const u = x - b.x, v = y - b.y, U = q.rot ? b.h - v : u, Vv = q.rot ? u : v; return [ox + q.x + U, q.y + H - Vv]; });
}
/* engraving of a part (part.marks, in the outline's own mm) as black SVG: the laser engraves, it does not cut */
function marksSvg(marks, tr, rot){
  const P = pts => tr(pts).map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2)).join(" ");
  return marks.map(k => {
    const fill = k.fill ? `fill="#000" stroke="none"` : `fill="none" stroke="#000" stroke-width="${k.lw || .8}"`;
    if(k.k === "line") return `<polyline points="${P(k.pts)}" fill="none" stroke="#000" stroke-width="${k.lw || .8}"/>`;
    if(k.k === "poly") return `<polygon points="${P(k.pts)}" ${fill}/>`;
    if(k.k === "rings") return `<path d="${k.rings.map(r => "M" + P(r).replace(/ /g, "L") + "Z").join("")}" fill-rule="evenodd" ${fill}/>`;
    if(k.k === "circle" || k.k === "shield"){ const [[x, y]] = tr([[k.x, k.y]]); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${k.r.toFixed(2)}" ${fill}/>`; }
    if(k.k === "rect" && rot) return `<polygon points="${P([[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]])}" ${fill}/>`;
    if(k.k === "rect"){ const [[x, y]] = tr([[k.x, k.y + k.h]]); return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${k.w.toFixed(2)}" height="${k.h.toFixed(2)}" rx="${(k.r || 0).toFixed(2)}" ${fill}/>`; }
    if(k.k === "text"){ const [[x, y]] = tr([[k.x, k.y]]); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Arial" font-weight="700" font-size="${k.size.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#000"${rot ? ` transform="rotate(-90 ${x.toFixed(1)} ${y.toFixed(1)})"` : ""}>${esc(k.text)}</text>`; }
    return "";
  }).join("");
}
function svgFile(m, look){
  const L = layout(m), W = L.sheets.length * (SHEET_W + 20), pv = look && look.preview;
  const NO = window.KDPlan ? KDPlan.plan(m, KD.lang).no : null, idx = new Map(m.parts.map((p, i) => [p, i]));
  const path = pts => "M" + pts.map(([x, y]) => x.toFixed(2) + " " + y.toFixed(2)).join("L") + "Z";
  const bodies = L.sheets.map((s, i) => {
    const ox = pv ? 0 : i * (SHEET_W + 20);
    return `<g><rect x="${ox}" width="${SHEET_W}" height="${SHEET_H}" ${pv ? `fill="#f6efe2" stroke="#b49a76" stroke-width="1"` : `fill="none" stroke="#999" stroke-width=".2" stroke-dasharray="2 2"`}/>` + s.place.map(q => {
      const tr = sheetTf(q, ox);
      let g = pv ? `<path d="${path(tr(q.p.outer))}${(q.p.holes || []).map(h => path(tr(h))).join("")}" fill="#e7cfa1" fill-rule="evenodd" stroke="#6b3f17" stroke-width=".6"/>`
        : `<path d="${path(tr(q.p.outer))}${(q.p.holes || []).map(h => path(tr(h))).join("")}" fill="none" stroke="#ff0000" stroke-width=".1"/>`;
      if(q.p.engrave){ const [[x, y]] = tr([[q.p.engrave.x, q.p.engrave.y]]);
        g += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Arial" font-size="${q.p.engrave.size.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#000"${q.rot ? ` transform="rotate(-90 ${x.toFixed(1)} ${y.toFixed(1)})"` : ""}>${esc(q.p.engrave.text)}</text>`; }
      g += marksSvg(q.p.marks || [], tr, q.rot);
      const no = NO ? NO[idx.get(q.p)] : 0, bw = q.rot ? q.b.h : q.b.w, bh = q.rot ? q.b.w : q.b.h;
      if(pv){ const r = Math.max(3.2, Math.min(7, Math.min(bw, bh) * .32)), cx = ox + q.x + bw / 2, cy = q.y + bh / 2;
        return g + (no ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#1f5fd1" stroke="#fff" stroke-width=".6"/><text x="${cx.toFixed(1)}" y="${(cy + r * .36).toFixed(1)}" font-family="Arial" font-weight="700" font-size="${(r * 1.05).toFixed(1)}" text-anchor="middle" fill="#fff">${no}</text>` : ""); }
      return g + `<text x="${(ox + q.x + 2).toFixed(1)}" y="${(q.y + 5).toFixed(1)}" font-family="Arial" font-size="3" fill="#0000ff">${no ? "№" + no + " · " : ""}${esc(q.p.name)}</text>`;
    }).join("") + `</g>`;
  }), body = bodies.join("");
  if(pv) return bodies.map(b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${SHEET_W + 4} ${SHEET_H + 4}" role="img">${b}</svg>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Karlo_design Workshop · ${kindNow} · red = cut, black = engrave, blue = part names (do not cut). Plywood ${P.ply || 3} mm; slots = plywood thickness. -->\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${SHEET_H}mm" viewBox="0 0 ${W} ${SHEET_H}">${body}</svg>`;
}
/* the same layout as DXF for the laser: mm, layer CUT (red) — outlines and holes, layer ENGRAVE (blue) — the engraving */
function dxfFile(m){
  const L = layout(m), out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC",
    "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "2",
    "0", "LAYER", "2", "CUT", "70", "0", "62", "1", "6", "CONTINUOUS",
    "0", "LAYER", "2", "ENGRAVE", "70", "0", "62", "5", "6", "CONTINUOUS", "0", "ENDTAB", "0", "ENDSEC",
    "0", "SECTION", "2", "ENTITIES"];
  const n = v => (Math.round(v * 1000) / 1000).toString();
  const poly = (pts, layer, closed) => {
    out.push("0", "POLYLINE", "8", layer, "66", "1", "70", closed ? "1" : "0", "10", "0", "20", "0", "30", "0");
    pts.forEach(([x, y]) => out.push("0", "VERTEX", "8", layer, "10", n(x), "20", n(y), "30", "0"));
    out.push("0", "SEQEND", "8", layer);
  };
  L.sheets.forEach((sh, i) => {
    const ox = i * (SHEET_W + 20);
    sh.place.forEach(q => {
      /* the same place as in the SVG, with y up */
      const tf = sheetTf(q, ox), tr = pts => tf(pts).map(([x, y]) => [x, SHEET_H - y]), ang = q.rot ? "90" : "0";
      poly(tr(q.p.outer), "CUT", true); (q.p.holes || []).forEach(h => poly(tr(h), "CUT", true));
      (q.p.marks || []).forEach(k => {
        if(k.k === "line") poly(tr(k.pts), "ENGRAVE", false);
        else if(k.k === "poly") poly(tr(k.pts), "ENGRAVE", true);
        else if(k.k === "rings") k.rings.forEach(r => poly(tr(r), "ENGRAVE", true));
        else if(k.k === "circle" || k.k === "shield"){ const [[x, y]] = tr([[k.x, k.y]]); out.push("0", "CIRCLE", "8", "ENGRAVE", "10", n(x), "20", n(y), "30", "0", "40", n(k.r)); }
        else if(k.k === "rect") poly(tr([[k.x, k.y], [k.x + k.w, k.y], [k.x + k.w, k.y + k.h], [k.x, k.y + k.h]]), "ENGRAVE", true);
        else if(k.k === "text"){ const [[x, y]] = tr([[k.x, k.y]]); out.push("0", "TEXT", "8", "ENGRAVE", "10", n(x), "20", n(y), "30", "0", "40", n(k.size * .7), "1", String(k.text), "50", ang, "72", "1", "73", "2", "11", n(x), "21", n(y), "31", "0"); }
      });
      if(q.p.engrave){ const e = q.p.engrave, [[x, y]] = tr([[e.x, e.y]]); out.push("0", "TEXT", "8", "ENGRAVE", "10", n(x), "20", n(y), "30", "0", "40", n(e.size * .7), "1", String(e.text), "50", ang, "72", "1", "73", "2", "11", n(x), "21", n(y), "31", "0"); }
    });
  });
  out.push("0", "ENDSEC", "0", "EOF");
  return out.join("\n") + "\n";
}

/* scaling: the whole piece grows or shrinks; the biggest part must fit the sheet, the smallest part stays big enough for the laser.
   Parts grow linearly with the size (the plywood thickness does not), so two builds give each part's slope. */
const sizeKey = k => ["L", "W", "H"].find(x => KINDS[k][x]);
const limCache = {};
function partDims(kind, p){
  const m = STM.build(kind, Object.assign({}, p, {lang:"en"})), seen = {}, out = {};
  m.parts.forEach(q => { const b = bbox(q), nm = q.name + "#" + (seen[q.name] = (seen[q.name] || 0) + 1); out[nm] = [Math.max(b.w, b.h), Math.min(b.w, b.h)]; });
  return out;
}
/* every hole of every part at least MIN_PART mm from the edge and from the other holes (a little slack for arcs drawn as polygons) */
function woodOk(m){
  const W = MIN_PART - .15, seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
  const near = (A, B) => A.some(p => B.some((a, j) => seg(p, a, B[(j + 1) % B.length]) < W));
  const box = h => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; h.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c, d]; };
  return m.parts.every(p => { const bs = p.holes.map(box);
    return p.holes.every((h, i) => !near(h, p.outer) && p.holes.every((g, j) => { if(j <= i) return true; const A = bs[i], B = bs[j];
      if(A[0] - B[2] >= W || B[0] - A[2] >= W || A[1] - B[3] >= W || B[1] - A[3] >= W) return true; return !near(h, g) && !near(g, h); })); });
}
function limits(kind, p){
  const sk = sizeKey(kind); if(!sk) return null;
  /* fields in STM.LIMFREE[kind] never change which part is the biggest / smallest: they do not recompute the range */
  const key = kind + JSON.stringify(Object.assign({}, p, {text:"", [sk]:0}, ...Object.keys((STM.LIVE || {})[kind] || {}).concat((STM.LIMFREE || {})[kind] || []).map(f => ({[f]:0}))));
  if(limCache[key]) return limCache[key];
  const LIM = Math.min(SHEET_W, SHEET_H) - 2 * GAP, step = KINDS[kind][sk][3] || 10;
  const at = v => partDims(kind, Object.assign({}, p, {[sk]:v}));
  const a = at(200), b = at(400);
  let hi = 3000, lo = 40;
  for(const nm in a){
    if(!b[nm]) continue;
    const sM = (b[nm][0] - a[nm][0]) / 200, sm = (b[nm][1] - a[nm][1]) / 200;
    if(sM > .05) hi = Math.min(hi, 200 + (LIM - a[nm][0]) / sM);
    if(sm > .02) lo = Math.max(lo, 200 + (MIN_PART - a[nm][1]) / sm);
  }
  hi = Math.floor(hi / step) * step; lo = Math.max((STM.SIZEMIN || {})[kind] || 60, Math.ceil(lo / step) * step);   /* STM.SIZEMIN: smaller, a kit's parts would meet (kd-ship.js) */
  const fits = v => Object.values(at(v)).every(d => d[0] <= LIM);
  while(hi > lo && !fits(hi)) hi -= step;
  if(lo > hi) lo = hi;
  /* and no smaller than where every hole still keeps MIN_PART mm of wood round it (thinner plywood breaks) */
  const wb = v => woodOk(STM.build(kind, Object.assign({}, p, {[sk]:v, lang:"en"})));
  if(wb(hi)) while(lo < hi && !wb(lo)) lo += step;   /* kits not yet drawn to this rule keep their range */
  /* the biggest size that still fits one sheet (the class price covers one sheet) */
  const one = v => layout(STM.build(kind, Object.assign({}, p, {[sk]:v, lang:"en"}))).sheets.length <= 1;
  let a1 = lo, b1 = hi, best = one(lo) ? lo : null;
  if(best !== null){ while(b1 - a1 > step){ const mid = Math.round((a1 + b1) / 2 / step) * step; if(mid <= a1 || mid >= b1) break; if(one(mid)){ a1 = mid; best = mid; } else b1 = mid; } if(one(b1)) best = b1; }
  return (limCache[key] = {sk, lo, hi, one:best});
}
/* a new model starts at the kind's usual size, or smaller if that needs more than one sheet */
function fitOne(){
  const L = limits(kindNow, P); if(!L) return;
  const d = STM.defaults(kindNow)[L.sk];
  P[L.sk] = L.one !== null ? Math.min(d, L.one) : (STM.SIZEMIN || {})[kindNow] ? d : L.lo;   /* (a ship never fits one sheet: it starts at its usual size) */
  const el = $(`#stSz input[name="${L.sk}"]`); if(el){ el.value = P[L.sk]; const o = el.parentElement.querySelector("output"); if(o) o.textContent = P[L.sk]; }
}
/* the size slider follows the limits of the model chosen now */
function applyLim(){
  const L = limits(kindNow, P); if(!L) return null;
  P[L.sk] = Math.max(L.lo, Math.min(L.hi, P[L.sk]));
  const el = $(`#stSz input[name="${L.sk}"]`);
  if(el){ el.setAttribute("min", L.lo); el.setAttribute("max", L.hi); el.value = P[L.sk]; const o = el.parentElement.querySelector("output"); if(o) o.textContent = P[L.sk]; }
  return L;
}
const money = v => { const r = Math.round(v * 100) / 100, x = r % 1 ? r.toFixed(2) : String(r); return KD.lang === "en" ? x : x.replace(".", ","); };
function cost(m){ const n = layout(m).sheets.length, k = Math.max(0, n - 1); return {n, k, extra:k * PRICE_SHEET, total:PRICE_CLASS + k * PRICE_SHEET}; }
function build(){
  const lim = applyLim();
  model = STM.build(kindNow, Object.assign({}, P, {lang:KD.lang}));
  const L = layout(model), s = model.size, c = cost(model);
  $("#stInfo").innerHTML = [fill(t("i_parts"), {n:model.parts.length}), fill(t("i_sheets"), {n:L.sheets.length, s:SHEET_TXT}), fill(t("i_size"), {w:Math.round(s.w), h:Math.round(s.h), d:Math.round(s.d)})].map(x => `<span>${esc(x)}</span>`).join("")
    + (L.big ? `<span class="warn">${esc(t("i_big"))}</span>` : "")
    + (lim ? `<span class="st-lim">${esc(fill(t("i_lim"), {a:lim.lo, b:lim.hi, s:SHEET_TXT, m:MIN_PART}))}${lim.one !== null ? " " + esc(fill(t("i_one"), {v:lim.one})) : ""}</span>` : "");
  $("#stPrice").innerHTML = `<span>${esc(fill(t("pr_class"), {c:PRICE_CLASS}))}</span>` + (c.k ? `<span class="warn">${esc(fill(t("pr_extra"), {k:c.k, p:money(PRICE_SHEET), x:money(c.extra)}))}</span>` : `<span>${esc(t("pr_one"))}</span>`)
    + `<b>${esc(fill(t("pr_total"), {t:money(c.total)}))}</b>`;
  document.dispatchEvent(new CustomEvent("st:model"));
  if(window.ST3D){ ST3D.show(model, {wood:P.wood, wheel:P.wheel, alt:fill(t("gl_alt"), {k:t("k_" + kindNow)}), tap:t("tap")}); liveAll(); }
  openBtn();
}
document.addEventListener("st3d:ready", () => { $("#stStage").classList.add("ready"); build(); });
document.addEventListener("st3d:fail", () => { $("#stStage").classList.add("fail"); $("#stGlMsg").textContent = t("gl_fail"); });
$("#stLight").addEventListener("click", () => { if(!window.ST3D) return; ST3D.setLight(!ST3D.lightOn); lightBtn(); });
/* «open everything»: doors, hatch, ladder of a model with moving parts */
const ob = document.createElement("button"); ob.type = "button"; ob.className = "btn"; ob.id = "stOpen"; ob.hidden = true;
$("#stLight").after(ob); let opened = false;
function openBtn(){ ob.hidden = !(model && model.moves); ob.textContent = t(opened ? "b_close" : "b_open"); }
ob.addEventListener("click", () => { if(!window.ST3D) return; opened = !opened; ST3D.openAll(opened); openBtn(); });
const lightBtn = () => { $("#stLight").textContent = t(window.ST3D && !ST3D.lightOn ? "b_light_on" : "b_light_off"); };

$("#stSvg").addEventListener("click", () => {
  if(!model) return;
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([svgFile(model)], {type:"image/svg+xml"}));
  a.href = url; a.download = `karlo-${kindNow}-${(P.text || "model").replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.svg`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
});
$("#stDxf").addEventListener("click", () => {
  if(!model) return;
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([dxfFile(model)], {type:"application/dxf"}));
  a.href = url; a.download = `karlo-${kindNow}-${(P.text || "model").replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.dxf`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
});
/* the description for the master, always in Russian (the workshop's language), whatever language the page is in */
const ru = k => (D.ru && D.ru[k]) || KD.t(k);
const describeRu = () => {
  const K = KINDS[kindNow];
  return ru("k_" + kindNow) + ": " + Object.keys(K).map(k => typeof K[k][0] === "number" ? `${ru(k === sizeKey(kindNow) ? "o_size" : "o_" + k)} ${P[k]}` : `${kLab(ru, k)} — ${ru(OPT[k] + P[k])}`).join("; ") + (P.text ? `; ${ru("o_text")} «${P.text}»` : "");
};
const title = (d, tr) => { const lg = ((STM.legacy || {})[d.kind] || {}).type || {}, tp = d.params && d.params.type, ty = tp ? " · " + tr("ty_" + (lg[tp] || tp)) : ""; return tr("k_" + d.kind) + ty; };

/* «Choose»: the piece goes to the master for the next class and into «My works» as «in progress» */
const PK = "kd_studio_parent";
let pk = null;
function pickDialog(){
  if(pk) return pk;
  pk = document.createElement("dialog"); pk.className = "st-pk";
  pk.innerHTML = `<form method="dialog" class="st-pkf" novalidate>
    <h3 class="h3" id="pkT"></h3><div class="st-pki"><img alt="" id="pkImg"><div><p id="pkD"></p><p class="st-price" id="pkP"></p></div></div>
    <p class="note warn" id="pkX" hidden></p>
    <div class="kc-row"><label class="field"><span id="pkLn"></span><input name="name" maxlength="80" autocomplete="name" required></label>
    <label class="field"><span id="pkLp"></span><input name="phone" type="tel" maxlength="40" autocomplete="tel" required></label></div>
    <label class="field"><span id="pkLe"></span><input name="email" type="email" maxlength="120" autocomplete="email"></label>
    <label class="st-pkok" id="pkOkW"><input type="checkbox" name="ok"><span id="pkOk"></span></label>
    <input name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">
    <p class="note" id="pkMsg" aria-live="polite"></p>
    <div class="st-acts"><button type="submit" class="btn pri" id="pkGo"></button><button type="button" class="btn" id="pkNo"></button><button type="button" class="btn" id="pkWa" hidden></button></div></form>`;
  document.body.appendChild(pk);
  $("#pkNo", pk).addEventListener("click", () => pk.close());
  $("#pkWa", pk).addEventListener("click", () => $("#stWa").click());
  $(".st-pkf", pk).addEventListener("submit", e => { e.preventDefault(); sendPick(); });
  return pk;
}
let pickNow = null;
$("#stPick").addEventListener("click", () => {
  const k = kid(), msg = $("#stSaveMsg");
  if(!k){ msg.textContent = t("need_kid"); $("#cab").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth"}); return; }
  if(!model) return;
  const d = pickDialog(), c = cost(model), f = $(".st-pkf", d), mem = (() => { try{ return JSON.parse(localStorage.getItem(PK) || "{}"); }catch(e){ return {}; } })();
  const nm = title({kind:kindNow, params:P}, t);
  pickNow = {c, img:window.ST3D ? ST3D.snap(720) : ""};
  $("#pkT", d).textContent = fill(t("pk_t"), {k:nm});
  $("#pkImg", d).src = pickNow.img || ""; $("#pkImg", d).hidden = !pickNow.img;
  $("#pkD", d).textContent = fill(t("pk_d"), {n:k.nick});
  $("#pkP", d).innerHTML = $("#stPrice").innerHTML;
  $("#pkX", d).hidden = !c.k; $("#pkX", d).textContent = fill(t("pk_extra"), {n:c.n, p:money(PRICE_SHEET)});
  $("#pkOkW", d).hidden = !c.k; $("#pkOk", d).textContent = SHOW_PRICES ? fill(t("pk_ok"), {x:money(c.extra), t:money(c.total)}) : fill(t("pk_ok0"), {n:c.n});
  $("#pkLn", d).textContent = t("pk_name"); $("#pkLp", d).textContent = t("pk_phone"); $("#pkLe", d).textContent = t("pk_email");
  $("#pkGo", d).textContent = t("pk_send"); $("#pkNo", d).textContent = t("pk_cancel"); $("#pkWa", d).textContent = t("b_wa"); $("#pkWa", d).hidden = true;
  f.elements.name.value = mem.name || (window.KDA && KDA.user && KDA.user.displayName) || ""; f.elements.phone.value = mem.phone || "";
  f.elements.email.value = mem.email || (window.KDA && KDA.user && KDA.user.email) || ""; f.elements.ok.checked = false; $("#pkMsg", d).textContent = "";
  d.showModal(); (f.elements.name.value ? f.elements.phone.value ? $("#pkGo", d) : f.elements.phone : f.elements.name).focus();
});
async function sendPick(){
  const d = pk, f = $(".st-pkf", d), k = kid(), m = $("#pkMsg", d), c = pickNow.c;
  const v = n => f.elements[n].value.trim();
  if(f.elements.website.value) return;
  if(!v("name") || v("phone").replace(/\D/g, "").length < 6){ m.textContent = t("pk_need"); (v("name") ? f.elements.phone : f.elements.name).focus(); return; }
  if(c.k && !f.elements.ok.checked){ m.textContent = t("pk_need_ok"); f.elements.ok.focus(); return; }
  try{ localStorage.setItem(PK, JSON.stringify({name:v("name"), phone:v("phone"), email:v("email")})); }catch(e){}
  const s = model.size, go = $("#pkGo", d);
  const payload = {kind:"studio", website:"", lang:KD.lang, page:location.href,
    kid:k.nick, age:k.age || "", parent:v("name"), phone:v("phone"), email:v("email"),
    item:title({kind:kindNow, params:P}, ru), desc:describeRu(), size_mm:`${Math.round(s.w)}×${Math.round(s.h)}×${Math.round(s.d)}`,
    parts:model.parts.length, sheets:c.n, sheet:SHEET_TXT, consent:!!(c.k && f.elements.ok.checked),
    svg:svgFile(model), dxf:dxfFile(model), png:pickNow.img};
  go.disabled = true; go.textContent = t("pk_sending"); m.textContent = "";
  try{
    const r = await fetch(ENDPOINT, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(payload)});
    const j = await r.json(); if(!j.ok) throw new Error(j.error || "error");
    /* into «My works», in progress, with the order number and what to bring */
    const w = {id:editing || uid(), kid:k.id, kind:kindNow, params:Object.assign({}, P), img:window.ST3D ? ST3D.snap(320) : "", at:Date.now(), status:"doing", order:j.order || "", pay:c.total};
    const i = S.designs.findIndex(x => x.id === w.id);
    if(i >= 0) S.designs[i] = w; else S.designs.unshift(w);
    if(!save()){ w.img = ""; save(); }
    editing = w.id; fresh = w.id; renderWorks(); d.close();
    $("#stSaveMsg").textContent = fill(t("pk_done"), {k:title(w, t), n:j.order || ""}); toast(fill(t("pk_done"), {k:title(w, t), n:j.order || ""}));
    play($("#stWorks"), "intro", 1200);
  }catch(e){ m.textContent = t("pk_err"); $("#pkWa", d).hidden = false; }
  finally{ go.disabled = false; go.textContent = t("pk_send"); }
}
const describe = () => {
  const K = KINDS[kindNow];
  return t("k_" + kindNow) + ": " + Object.keys(K).map(k => typeof K[k][0] === "number" ? `${t("o_" + k)} ${P[k]}` : `${kLab(t, k)} — ${t(OPT[k] + P[k])}`).join("; ") + (P.text ? `; ${t("o_text")} «${P.text}»` : "");
};
$("#stWa").addEventListener("click", () => {
  const k = kid(), msg = fill(t("wa_msg"), {n:k ? k.nick : ""}) + "\n" + describe();
  window.open("https://wa.me/" + PHONE + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
});
$("#stSave").addEventListener("click", () => {
  const k = kid(), msg = $("#stSaveMsg");
  if(!k){ msg.textContent = t("need_kid"); $("#cab").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth"}); return; }
  const img = window.ST3D ? ST3D.snap(320) : "";
  const d = {id:editing || uid(), kid:k.id, kind:kindNow, params:Object.assign({}, P), img, at:Date.now()};
  const was = S.designs.find(x => x.id === d.id); if(was && was.status){ d.status = was.status; d.order = was.order; d.pay = was.pay; }
  const i = S.designs.findIndex(x => x.id === d.id);
  if(i < 0 && S.designs.filter(x => x.kid === k.id).length >= MAXW){ msg.textContent = fill(t("full"), {n:MAXW}); return; }
  if(i >= 0) S.designs[i] = d; else S.designs.unshift(d);
  if(!save()){ S.designs = S.designs.filter(x => x !== d); d.img = ""; S.designs.unshift(d); save(); }   /* storage full: keep it without the picture */
  editing = d.id; $("#stSave").textContent = t("b_saved"); msg.textContent = t("saved_local"); fresh = d.id; renderWorks(); play($("#stSave"), "ok", 800);
});

/* ---------- hook for the search (studio-search.js): names of every kind/variant in all languages, and opening a variant
   fresh (not over a saved work) with its size fitted to one sheet ---------- */
window.STUDIO = {D, OPT, sizeKey, get kind(){ return kindNow; },
  open(k, params){ if(!KINDS[k]) return; pick(k, params); editing = null; $("#stSave").textContent = t("b_save"); fitOne(); schedule(); },
  /* the full builder with exactly these params (the design search: the size the person saw on the picture is kept) */
  openExact(k, params){ if(!KINDS[k]) return; pick(k, params); editing = null; $("#stSave").textContent = t("b_save"); applyLim(); controls(); schedule(); },
  refresh(){ if(model) schedule(); },
  /* read-only view of the piece in the editor now (kd-student-make.js: «Add to my works») — the studio's own numbers */
  get params(){ return Object.assign({}, P); }, get model(){ return model; }, kLab, sheetSvg(){ return model ? svgFile(model, {preview:true}) : ""; }, get look(){ return {wood:P.wood, wheel:P.wheel}; },
  sheets(){ return model ? layout(model).sheets.length : 0; }, fits(){ return model ? !layout(model).big : true; },
  snap(w){ return window.ST3D && ST3D.snap ? ST3D.snap(w) : ""; }};

/* ---------- my works ---------- */
let fresh = "";                /* the work just saved: it pops in with a little star */
function renderWorks(){
  const k = kid(), list = k ? S.designs.filter(d => d.kid === k.id) : [];
  $("#stWorks").innerHTML = list.map((d, i) => `<li class="st-card${d.id === fresh && !calm() ? " fresh" : ""}" style="--i:${i}"><div class="st-thumb">${d.img ? `<img src="${d.img}" alt="${esc(t("k_" + d.kind))}" loading="lazy">` : ""}</div>
    <b>${esc(title(d, t))}${d.params.text ? " · «" + esc(d.params.text) + "»" : ""}</b><small>${new Date(d.at).toLocaleDateString(KD.lang === "uk" ? "uk-UA" : KD.lang)}</small>
    ${d.status === "doing" ? `<em class="st-doing">${esc(t("wk_doing"))}${d.order ? " · " + esc(fill(t("wk_order"), {n:d.order})) : ""}</em>${d.pay ? `<small>${esc(fill(t("wk_pay"), {t:money(d.pay)}))}</small>` : ""}` : ""}
    <div class="st-ca"><button type="button" class="lnk" data-open="${esc(d.id)}">${esc(t("wk_open"))}</button><button type="button" class="lnk mute" data-rm="${esc(d.id)}">${esc(t("wk_rm"))}</button></div></li>`).join("");
  $("#stWorksEmpty").hidden = list.length > 0;
  fresh = "";
}
$("#stWorks").addEventListener("click", e => {
  const o = e.target.closest("[data-open]"), r = e.target.closest("[data-rm]");
  if(o){ const d = S.designs.find(x => x.id === o.dataset.open); if(!d) return; editing = d.id; pick(d.kind, d.params); editing = d.id;
    $("#make").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth"}); }
  if(r && confirm(t("wk_rm_q"))){ S.designs = S.designs.filter(x => x.id !== r.dataset.rm); save(); renderWorks(); }
});

/* ---------- start ---------- */
function all(){ modeLine(); renderKids(); renderCab(); renderWorks(); controls(); lightBtn(); if(model) build(); }
KD.onLang(all);
const h = (location.hash.match(/make=(lamp|car|moto|bike|dino|plane|tree|house)/) || [])[1];
pick(h || (($(".st-tab[data-k]") || {}).dataset || {}).k || "lamp"); all();   /* the first builder of the page (studio: the car; lab: the night light) */
/* entrances play when a part first comes into view (on a phone the medallion and the works are below the fold) */
if(!calm() && "IntersectionObserver" in window){
  play($("#stKids"), "intro", 1200);
  const io = new IntersectionObserver(es => es.forEach(e => {
    if(!e.isIntersecting) return; io.unobserve(e.target);
    if(e.target.id === "stMed") e.target.innerHTML = medallion(...lastMed);
    else play(e.target, "intro", 1400);
  }), {rootMargin:"0px 0px -12% 0px"});
  ["#stMed", "#stProg", "#stWorks"].forEach(s => io.observe($(s)));
}
document.addEventListener("kda:change", () => { modeLine(); syncCloud(); });
/* «Карло админ» → «Проверка конструкторов» opens the exact variant it checked: #kit=<kind>&type=…&L=… (any kit field),
   then unfolds the assembly guide with its check line */
(() => {
  const q = new URLSearchParams(location.hash.slice(1)), k = q.get("kit"); if(!k || !KINDS[k]) return;
  const P = STM.defaults(k); q.forEach((v, f) => { if(f !== "kit" && f in KINDS[k]) P[f] = v !== "" && !isNaN(+v) && typeof KINDS[k][f][0] === "number" ? +v : v; });
  setTimeout(() => { window.STUDIO.openExact(k, P);
    setTimeout(() => { const g = document.getElementById("kpPlan"), st = document.getElementById("stStage"); if(g) g.open = true; (st || g || document.body).scrollIntoView({block:"start"}); }, 900); }, 300);
})();
})();
