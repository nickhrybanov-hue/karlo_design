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
const PHONE = "358405832066";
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
k_dino:"Dinosaur",k_plane:"Airplane",k_tree:"Christmas tree",k_dino_d:"A slot-together skeleton: spine, ribs, legs",k_plane_d:"Wings slide through the body, wheels on an axle",k_tree_d:"Two halves on a slot, a star on top, light inside",o_ribs:"Ribs",o_tiers:"Tiers",o_H:"Height, mm",o_style:"Ornaments",sy_balls:"Baubles",sy_stars:"Stars",sy_snow:"Snowflakes",o_ply:"Plywood thickness",pl_3:"3 mm",pl_2:"2 mm",ty_rex:"T. rex",ty_trike:"Triceratops",ty_stego:"Stegosaurus",ty_brachio:"Brachiosaurus",ty_bi:"Biplane",ty_mono:"Monoplane",ty_jet:"Jet",
o_scene:"Scene",sc_mountains:"Mountains",sc_forest:"Forest",sc_sea:"Sea",sc_city:"City",o_layers:"Layers",o_W:"Width, mm",o_L:"Length, mm",o_wood:"Plywood",wd_birch:"Birch",wd_walnut:"Walnut",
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
k_dino:"Dinosaurus",k_plane:"Lentokone",k_tree:"Joulukuusi",k_dino_d:"Uritettava luuranko: selkäranka, kylkiluut, jalat",k_plane_d:"Siivet rungon läpi, pyörät akselilla",k_tree_d:"Kaksi puoliskoa uralla, tähti latvassa, valo sisällä",o_ribs:"Kylkiluita",o_tiers:"Oksakerroksia",o_H:"Korkeus, mm",o_style:"Koristeet",sy_balls:"Pallot",sy_stars:"Tähdet",sy_snow:"Lumihiutaleet",o_ply:"Vanerin paksuus",pl_3:"3 mm",pl_2:"2 mm",ty_rex:"T. rex",ty_trike:"Triceratops",ty_stego:"Stegosaurus",ty_brachio:"Brachiosaurus",ty_bi:"Kaksitaso",ty_mono:"Yksitaso",ty_jet:"Suihkukone",
o_scene:"Maisema",sc_mountains:"Vuoret",sc_forest:"Metsä",sc_sea:"Meri",sc_city:"Kaupunki",o_layers:"Kerroksia",o_W:"Leveys, mm",o_L:"Pituus, mm",o_wood:"Vaneri",wd_birch:"Koivu",wd_walnut:"Pähkinä",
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
k_dino:"Динозавр",k_plane:"Самолёт",k_tree:"Ёлка",k_dino_d:"Скелет на пазах: хребет, рёбра, лапы",k_plane_d:"Крылья сквозь корпус, колёса на оси",k_tree_d:"Две половинки на пазу, звезда на макушке, свет внутри",o_ribs:"Рёбер",o_tiers:"Ярусов",o_H:"Высота, мм",o_style:"Игрушки",sy_balls:"Шарики",sy_stars:"Звёзды",sy_snow:"Снежинки",o_ply:"Толщина фанеры",pl_3:"3 мм",pl_2:"2 мм",ty_rex:"Тираннозавр",ty_trike:"Трицератопс",ty_stego:"Стегозавр",ty_brachio:"Брахиозавр",ty_bi:"Биплан",ty_mono:"Моноплан",ty_jet:"Реактивный",
o_scene:"Сцена",sc_mountains:"Горы",sc_forest:"Лес",sc_sea:"Море",sc_city:"Город",o_layers:"Слоёв",o_W:"Ширина, мм",o_L:"Длина, мм",o_wood:"Фанера",wd_birch:"Берёза",wd_walnut:"Орех",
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
k_dino:"Динозавр",k_plane:"Літак",k_tree:"Ялинка",k_dino_d:"Скелет на пазах: хребет, ребра, лапи",k_plane_d:"Крила крізь корпус, колеса на осі",k_tree_d:"Дві половинки на пазу, зірка на верхівці, світло всередині",o_ribs:"Ребер",o_tiers:"Ярусів",o_H:"Висота, мм",o_style:"Іграшки",sy_balls:"Кульки",sy_stars:"Зірки",sy_snow:"Сніжинки",o_ply:"Товщина фанери",pl_3:"3 мм",pl_2:"2 мм",ty_rex:"Тиранозавр",ty_trike:"Трицератопс",ty_stego:"Стегозавр",ty_brachio:"Брахіозавр",ty_bi:"Біплан",ty_mono:"Моноплан",ty_jet:"Реактивний",
o_scene:"Сцена",sc_mountains:"Гори",sc_forest:"Ліс",sc_sea:"Море",sc_city:"Місто",o_layers:"Шарів",o_W:"Ширина, мм",o_L:"Довжина, мм",o_wood:"Фанера",wd_birch:"Береза",wd_walnut:"Горіх",
o_light:"Світло",lt_warm:"Тепле",lt_moon:"Місячне",lt_rose:"Рожеве",lt_mint:"М'ятне",o_type:"Модель",ty_fire:"Пожежна",tap:"Натисни на рухому деталь: двері, капот, кермо чи колесо",b_open:"Відкрити все",b_close:"Закрити все",ty_police:"Поліція",ty_ambulance:"Швидка",ty_taxi:"Таксі",ty_pickup:"Пікап",ty_dump:"Самоскид",ty_tractor:"Трактор",ty_scooter:"Скутер",ty_cruiser:"Круїзер",ty_touring:"Турер",ty_cafe:"Кафе-рейсер",ty_enduro:"Ендуро",ty_mpolice:"Поліцейський",ty_sidecar:"З коляскою",ty_city:"Міський",ty_mtb:"Гірський",ty_bmx:"BMX",ty_road:"Шосейний",ty_balance:"Біговел",ty_tandem:"Тандем",ty_cargo:"Вантажний",ty_fatbike:"Фетбайк",ty_beach:"Пляжний",ty_trike:"Триколісний",ty_sedan:"Седан",ty_jeep:"Джип",ty_bus:"Автобус",ty_race:"Гоночна",ty_sport:"Спорт",ty_chopper:"Чопер",ty_cross:"Крос",
o_wheels:"Колеса",wh_S:"Маленькі",wh_M:"Середні",wh_L:"Великі",o_wheel:"Колеса з",o_rims:"Диски",rm_spokes:"Зі спицями",rm_solid:"Суцільні",o_text:"Гравіювання",o_text_ph:"Ім'я або слово",
i_parts:"Деталей: {n}",i_sheets:"Аркушів 300×300: близько {n}",i_size:"Розмір: {w}×{h}×{d} мм",i_big:"Не вміщується на аркуш 300×300 — обговоріть із майстром.",
b_save:"Зберегти в мої роботи",b_saved:"Збережено ✓",b_svg:"Файл для різання (SVG)",b_wa:"Показати майстрові",b_light_on:"Увімкнути світло",b_light_off:"Вимкнути світло",need_kid:"Спершу додайте учня — робота збережеться в його кабінет.",
wk_t:"Мої <em>роботи</em>",wk_empty:"Тут з'являться збережені моделі.",wk_open:"Відкрити",wk_rm:"Видалити",wk_rm_q:"Видалити цю роботу?",full:"Тут уміщується {n} робіт — спершу видаліть стару.",
wa_msg:"Вітаю! Це {n} з Workshop. Моя модель у конструкторі:",gl_fail:"3D не запускається в цьому браузері — налаштування все одно зберігаються.",gl_alt:"3D-модель: {k}",loading:"Завантажуємо 3D…",
saved_local:"Збережено на цьому пристрої.",
pr_n:"Зроблено: {n} з {m}",fx_done:"Молодець! «{w}» — готово. Покажи майстрові.",fx_star:"Нова зірка від майстра!",fx_stars:"Нових зірок від майстра: {n}!"}
};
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
const OPT = {scene:"sc_", wood:"wd_", wheel:"wd_", light:"lt_", type:"ty_", wheels:"wh_", rims:"rm_", style:"sy_", ply:"pl_"};
function controls(){
  const K = KINDS[kindNow], box = $("#stCtl");
  box.innerHTML = Object.keys(K).map(k => {
    const v = K[k];
    if(typeof v[0] === "number"){
      const step = v[3] || 1;
      return `<label class="st-f st-r" data-f="${k}"><span>${esc(t("o_" + k))} <output>${P[k]}</output></span><input type="range" name="${k}" min="${v[0]}" max="${v[1]}" step="${step}" value="${P[k]}"></label>`;
    }
    return `<fieldset class="st-f" data-f="${k}"><legend>${esc(t("o_" + k))}</legend><div class="st-chips">${v.map(o => `<label><input type="radio" name="${k}" value="${o}"${P[k] === o ? " checked" : ""}><span>${esc(t(OPT[k] + o))}</span></label>`).join("")}</div></fieldset>`;
  }).join("") + `<label class="st-f"><span>${esc(t("o_text"))} <output id="stTc">${P.text.length}/12</output></span><input type="text" name="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="${esc(t("o_text_ph"))}" value="${esc(P.text)}"><p class="note kc-tinfo" id="stTn" aria-live="polite"></p></label>`;
  $("#stLight").hidden = !K.light;
  fieldsFor();
}
/* the fire truck is a box on tabs: the glued-layer settings of the other cars do not apply to it */
function fieldsFor(){ $$("[data-f]", $("#stCtl")).forEach(f => { f.hidden = kindNow === "car" && P.type === "fire" && (f.dataset.f === "layers" || f.dataset.f === "wheels"); }); }
$("#stCtl").addEventListener("input", e => {
  const el = e.target; if(!el.name) return;
  if(el.name === "text"){ P.text = KD.engraveText(el, $("#stTn")).slice(0, 12); $("#stTc").textContent = P.text.length + "/12"; }
  else if(el.type === "range"){ P[el.name] = +el.value; const o = el.parentElement.querySelector("output"); if(o) o.textContent = el.value; }
  else if(el.type === "radio" && el.checked){ P[el.name] = el.value; fieldsFor(); }
  schedule();
});
$$(".st-tab").forEach(b => b.addEventListener("click", () => pick(b.dataset.k)));
$(".st-tabs").addEventListener("keydown", e => {
  const m = {ArrowRight:1, ArrowLeft:-1}[e.key]; if(!m) return;
  const all = $$(".st-tab"), i = (all.findIndex(b => b.dataset.k === kindNow) + m + all.length) % all.length; pick(all[i].dataset.k); all[i].focus();
});
let picked = false;
function pick(k, params){
  if(picked && k !== kindNow){ play($("#stCtl"), "sw", 800); play($("#stStage"), "sw", 700); }
  picked = true; kindNow = k; P = Object.assign(STM.defaults(k), params || {}); editing = params ? editing : null;
  $$(".st-tab").forEach(b => { const on = b.dataset.k === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; b.classList.toggle("on", on); });
  controls(); build(); $("#stSave").textContent = t("b_save");
}
let tmr = 0;
const schedule = () => { clearTimeout(tmr); tmr = setTimeout(build, 90); $("#stSave").textContent = t("b_save"); };

/* sheets: a simple shelf layout of the part outlines on 300×300 mm plywood (3 mm gaps) */
const SHEET = 300, GAP = 3;
function bbox(p){ let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.outer.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return {x:a, y:b, w:c - a, h:d - b}; }
function layout(m){
  const items = m.parts.map(p => ({p, b:bbox(p)})).sort((u, v) => v.b.h - u.b.h);
  const sheets = []; let big = false;
  items.forEach(it => {
    let {w, h} = it.b; if(w > SHEET - 2 * GAP || h > SHEET - 2 * GAP){ big = true; }
    let s = sheets.find(s => { const sh = s.shelves[s.shelves.length - 1]; return (sh && sh.x + w + GAP <= SHEET - GAP && sh.y + h + GAP <= SHEET) || s.top + h + GAP <= SHEET - GAP; });
    if(!s){ s = {shelves:[], top:GAP, place:[]}; sheets.push(s); }
    let sh = s.shelves[s.shelves.length - 1];
    if(!sh || sh.x + w + GAP > SHEET - GAP || sh.y + h + GAP > SHEET){ sh = {x:GAP, y:s.top, h}; s.shelves.push(sh); s.top += h + GAP; }
    s.place.push({p:it.p, b:it.b, x:sh.x, y:sh.y}); sh.x += w + GAP;
  });
  return {sheets, big};
}
/* engraving of a part (part.marks, in the outline's own mm) as black SVG: the laser engraves, it does not cut */
function marksSvg(marks, tr){
  const P = pts => tr(pts).map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2)).join(" ");
  return marks.map(k => {
    const fill = k.fill ? `fill="#000" stroke="none"` : `fill="none" stroke="#000" stroke-width="${k.lw || .8}"`;
    if(k.k === "line") return `<polyline points="${P(k.pts)}" fill="none" stroke="#000" stroke-width="${k.lw || .8}"/>`;
    if(k.k === "poly") return `<polygon points="${P(k.pts)}" ${fill}/>`;
    if(k.k === "circle" || k.k === "shield"){ const [[x, y]] = tr([[k.x, k.y]]); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${k.r.toFixed(2)}" ${fill}/>`; }
    if(k.k === "rect"){ const [[x, y]] = tr([[k.x, k.y + k.h]]); return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${k.w.toFixed(2)}" height="${k.h.toFixed(2)}" rx="${(k.r || 0).toFixed(2)}" ${fill}/>`; }
    if(k.k === "text"){ const [[x, y]] = tr([[k.x, k.y]]); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Arial" font-weight="700" font-size="${k.size.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#000">${esc(k.text)}</text>`; }
    return "";
  }).join("");
}
function svgFile(m){
  const L = layout(m), W = L.sheets.length * (SHEET + 20);
  const path = pts => "M" + pts.map(([x, y]) => x.toFixed(2) + " " + y.toFixed(2)).join("L") + "Z";
  const body = L.sheets.map((s, i) => {
    const ox = i * (SHEET + 20);
    return `<g transform="translate(${ox} 0)"><rect width="${SHEET}" height="${SHEET}" fill="none" stroke="#999" stroke-width=".2" stroke-dasharray="2 2"/>` + s.place.map(q => {
      /* flip y: the outlines are drawn with y up */
      const tx = q.x - q.b.x, ty = q.y + q.b.h + q.b.y;
      const tr = pts => pts.map(([x, y]) => [x + tx, ty - y]);
      let g = `<path d="${path(tr(q.p.outer))}${(q.p.holes || []).map(h => path(tr(h))).join("")}" fill="none" stroke="#ff0000" stroke-width=".1"/>`;
      if(q.p.engrave) g += `<text x="${(q.p.engrave.x + tx).toFixed(1)}" y="${(ty - q.p.engrave.y).toFixed(1)}" font-family="Arial" font-size="${q.p.engrave.size.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#000">${esc(q.p.engrave.text)}</text>`;
      g += marksSvg(q.p.marks || [], tr);
      return g + `<text x="${(q.x + 2).toFixed(1)}" y="${(q.y + 5).toFixed(1)}" font-family="Arial" font-size="3" fill="#0000ff">${esc(q.p.name)}</text>`;
    }).join("") + `</g>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Karlo_design Workshop · ${kindNow} · red = cut, black = engrave, blue = part names (do not cut). Plywood ${P.ply || 3} mm; slots = plywood thickness. -->\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${SHEET}mm" viewBox="0 0 ${W} ${SHEET}">${body}</svg>`;
}
function build(){
  model = STM.build(kindNow, Object.assign({}, P, {lang:KD.lang}));
  const L = layout(model), s = model.size;
  $("#stInfo").innerHTML = [fill(t("i_parts"), {n:model.parts.length}), fill(t("i_sheets"), {n:L.sheets.length}), fill(t("i_size"), {w:Math.round(s.w), h:Math.round(s.h), d:Math.round(s.d)})].map(x => `<span>${esc(x)}</span>`).join("")
    + (L.big ? `<span class="warn">${esc(t("i_big"))}</span>` : "");
  if(window.ST3D) ST3D.show(model, {wood:P.wood, wheel:P.wheel, alt:fill(t("gl_alt"), {k:t("k_" + kindNow)}), tap:t("tap")});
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
const describe = () => {
  const K = KINDS[kindNow];
  return t("k_" + kindNow) + ": " + Object.keys(K).map(k => typeof K[k][0] === "number" ? `${t("o_" + k)} ${P[k]}` : `${t("o_" + k)} — ${t(OPT[k] + P[k])}`).join("; ") + (P.text ? `; ${t("o_text")} «${P.text}»` : "");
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
  const i = S.designs.findIndex(x => x.id === d.id);
  if(i < 0 && S.designs.filter(x => x.kid === k.id).length >= MAXW){ msg.textContent = fill(t("full"), {n:MAXW}); return; }
  if(i >= 0) S.designs[i] = d; else S.designs.unshift(d);
  if(!save()){ S.designs = S.designs.filter(x => x !== d); d.img = ""; S.designs.unshift(d); save(); }   /* storage full: keep it without the picture */
  editing = d.id; $("#stSave").textContent = t("b_saved"); msg.textContent = t("saved_local"); fresh = d.id; renderWorks(); play($("#stSave"), "ok", 800);
});

/* ---------- my works ---------- */
let fresh = "";                /* the work just saved: it pops in with a little star */
function renderWorks(){
  const k = kid(), list = k ? S.designs.filter(d => d.kid === k.id) : [];
  $("#stWorks").innerHTML = list.map((d, i) => `<li class="st-card${d.id === fresh && !calm() ? " fresh" : ""}" style="--i:${i}"><div class="st-thumb">${d.img ? `<img src="${d.img}" alt="${esc(t("k_" + d.kind))}" loading="lazy">` : ""}</div>
    <b>${esc(t("k_" + d.kind))}${d.params.text ? " · «" + esc(d.params.text) + "»" : ""}</b><small>${new Date(d.at).toLocaleDateString(KD.lang === "uk" ? "uk-UA" : KD.lang)}</small>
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
const h = (location.hash.match(/make=(lamp|car|moto|bike|dino|plane|tree)/) || [])[1];
pick(h || "lamp"); all();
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
})();
