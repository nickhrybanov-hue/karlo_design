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
en:{st_kick:"Karlo Workshop · student's room",st_h1:"My <em>workshop</em>",st_lead:"A student's own place: the works from the classes, the stars on the medallion and the builders — design a piece before the class and show it to your instructor.",
m_local:"For now the room works on this device: everything stays in this browser. Your instructor gives the stars at the class — they will appear here once the room is connected to the cloud.",
m_out:"Sign in to see your students and their stars on all your devices.",m_in:"Signed in as {e}. Designs from the builders are kept on this device.",sign:"Sign in",cloud_err:"Could not load data from the cloud. Please check the connection.",
kids_t:"Students",kid_add:"Add a student",kid_nick:"Student's nickname",kid_nick_ph:"E.g. Misha — no surname",kid_age:"Age",kid_save:"Save",kid_cancel:"Cancel",
kid_note:"Only a nickname and age — no surname, no photos.",pv_link:"How the data is kept →",kid_empty:"Add a student — your child, or yourself if you take the classes.",kid_rm:"Remove student",kid_rm_q:"Remove “{n}” and their marks?",kid_bad:"Please write a nickname.",
med_t:"Medallion · level 1",med_d:"You get a gold star from your instructor for every class.",med_n:"Stars: {n} of {m}",med_wait:"Your instructor gives the stars at the class.",med_alt:"Medallion: {n} of {m} stars",
pr_t:"Level 1 programme",pr_d:"A new piece at every class. Mark what is already made — your instructor confirms it with a star.",
w_lamp:"Lamp",w_box:"Box",w_bike:"Bicycle",w_house:"Little house",s_none:"Not started",s_doing:"Working on it",s_done:"Done",s_star:"Star from your instructor",s_self:"your own mark",
mk_k:"Builders",mk_t:"Design a piece <em>before the class</em>",mk_d:"Put a model together from plywood layers, turn it in 3D and save it to your creations — your instructor will look at it and help you make it for real.",tab_aria:"Choose a builder",
k_lamp:"Night light",k_car:"Car",k_moto:"Motorcycle",k_lamp_d:"A layered scene, lit from behind",k_car_d:"Glued side profiles, wheels on axles",k_moto_d:"Frame, tank and spoked wheels",
k_dino:"Dinosaur",k_plane:"Airplane",k_tree:"Christmas tree",k_dino_d:"A slot-together skeleton: spine, ribs, legs",k_plane_d:"Wings slide through the body, wheels on an axle",k_tree_d:"Two halves slotted together, a star on top, a light inside",o_ribs:"Ribs",o_tiers:"Tiers",o_H:"Height, mm",o_style:"Ornaments",sy_balls:"Baubles",sy_stars:"Stars",sy_snow:"Snowflakes",o_ply:"Plywood thickness",pl_3:"3 mm",pl_2:"2 mm",ty_rex:"T. rex",ty_trike:"Triceratops",ty_stego:"Stegosaurus",ty_brachio:"Brachiosaurus",ty_bi:"Biplane",ty_mono:"Monoplane",ty_jet:"Jet",
o_scene:"Scene",sc_mountains:"Mountains",sc_forest:"Forest",sc_sea:"Sea",sc_city:"City",o_layers:"Layers",o_W:"Width, mm",o_L:"Length, mm",o_wood:"Plywood",wd_birch:"Birch",wd_walnut:"Walnut",
o_light:"Light",lt_warm:"Warm",lt_moon:"Moonlight",lt_rose:"Pink",lt_mint:"Mint",o_type:"Model",ty_sedan:"Sedan",ty_jeep:"Jeep",ty_bus:"Bus",ty_race:"Racer",ty_sport:"Sport bike",ty_chopper:"Chopper",ty_cross:"Motocross",
o_wheels:"Wheels",wh_S:"Small",wh_M:"Medium",wh_L:"Big",o_wheel:"Wheels made of",o_rims:"Rims",rm_spokes:"Spokes",rm_solid:"Solid",o_text:"Engraving",o_text_ph:"A name or a word",
i_parts:"Parts: {n}",i_sheets:"300×300 sheets: about {n}",i_size:"Size: {w}×{h}×{d} mm",i_big:"Does not fit a 300×300 sheet — ask your instructor.",
b_save:"Save to my creations",b_saved:"Saved ✓",b_update:"Update this creation",b_spin_off:"Stop turning",b_spin_on:"Turn it",kid_age_bad:"Age: a number from 3 to 18.",kid_dup:"There is already a student with this nickname.",need_kid2:"Add a student first — then the model is saved to their creations.",wa_anon:"Hello! A model from the Workshop builder:",opened:"Opened — changes will update this creation.",b_svg:"Cut file (SVG)",b_wa:"Show my instructor",b_light_on:"Light on",b_light_off:"Light off",need_kid:"Add a student first — the work is saved to their room.",
wk_t:"My <em>creations</em>",wk_empty:"Saved models will appear here.",wk_open:"Open",wk_rm:"Delete",wk_rm_q:"Delete this work?",full:"Up to {n} creations can be kept here — delete an old one first.",
wa_msg:"Hello! This is {n} from Workshop. My model in the builder:",gl_fail:"3D does not start in this browser — the settings are still saved.",gl_alt:"3D model: {k}",loading:"Loading 3D…",
saved_local:"Saved on this device."},
fi:{st_kick:"Karlo Workshop · oppilaan huone",st_h1:"Oma <em>työpaja</em>",st_lead:"Oppilaan oma paikka: tuntien työt, mitalin tähdet ja suunnittelutyökalut — suunnittele työ ennen tuntia ja näytä se ohjaajalle.",
m_local:"Toistaiseksi huone toimii tällä laitteella: kaikki tallentuu vain tähän selaimeen. Tähdet antaa ohjaaja tunnilla — ne näkyvät täällä, kun huone yhdistetään pilveen.",
m_out:"Kirjaudu, niin oppilaat ja tähdet näkyvät kaikilla laitteillasi.",m_in:"Kirjautuneena: {e}. Suunnitelmat tallentuvat tälle laitteelle.",sign:"Kirjaudu",cloud_err:"Tietoja ei saatu pilvestä. Tarkista yhteys.",
kids_t:"Oppilaat",kid_add:"Lisää oppilas",kid_nick:"Oppilaan lempinimi",kid_nick_ph:"Esim. Misha — ei sukunimeä",kid_age:"Ikä",kid_save:"Tallenna",kid_cancel:"Peruuta",
kid_note:"Vain lempinimi ja ikä — ei sukunimeä eikä kuvia.",pv_link:"Miten tietoja säilytetään →",kid_empty:"Lisää oppilas — lapsesi tai itsesi, jos käyt tunneilla.",kid_rm:"Poista oppilas",kid_rm_q:"Poistetaanko ”{n}” merkintöineen?",kid_bad:"Kirjoita lempinimi.",
med_t:"Mitali · taso 1",med_d:"Jokaisesta tunnista ohjaaja antaa kultaisen tähden.",med_n:"Tähtiä: {n}/{m}",med_wait:"Tähdet antaa ohjaaja tunnilla.",med_alt:"Mitali: {n}/{m} tähteä",
pr_t:"Tason 1 ohjelma",pr_d:"Joka tunnilla uusi työ. Merkitse valmiit — ohjaaja vahvistaa tähdellä.",
w_lamp:"Valaisin",w_box:"Laatikko",w_bike:"Polkupyörä",w_house:"Pieni talo",s_none:"Ei aloitettu",s_doing:"Työn alla",s_done:"Valmis",s_star:"Tähti ohjaajalta",s_self:"oma merkintä",
mk_k:"Suunnittelu",mk_t:"Suunnittele työ <em>ennen tuntia</em>",mk_d:"Kokoa malli vanerikerroksista, pyöritä sitä 3D:nä ja tallenna töihisi — ohjaaja katsoo sen ja auttaa tekemään sen oikeasti vanerista.",tab_aria:"Valitse työkalu",
k_lamp:"Yövalo",k_car:"Auto",k_moto:"Moottoripyörä",k_lamp_d:"Kerroksellinen maisema, valo takana",k_car_d:"Liimatut sivuprofiilit, pyörät akseleilla",k_moto_d:"Runko, tankki ja pinnapyörät",
k_dino:"Dinosaurus",k_plane:"Lentokone",k_tree:"Joulukuusi",k_dino_d:"Loviliitoksin koottava luuranko: selkäranka, kylkiluut, jalat",k_plane_d:"Siivet pujotetaan rungon läpi, pyörät akselilla",k_tree_d:"Kaksi ristiin lovettua puoliskoa, tähti latvassa, valo sisällä",o_ribs:"Kylkiluut",o_tiers:"Oksakerrokset",o_H:"Korkeus, mm",o_style:"Koristeet",sy_balls:"Pallot",sy_stars:"Tähdet",sy_snow:"Lumihiutaleet",o_ply:"Vanerin paksuus",pl_3:"3 mm",pl_2:"2 mm",ty_rex:"T. rex",ty_trike:"Triceratops",ty_stego:"Stegosaurus",ty_brachio:"Brachiosaurus",ty_bi:"Kaksitaso",ty_mono:"Yksitaso",ty_jet:"Suihkukone",
o_scene:"Maisema",sc_mountains:"Vuoret",sc_forest:"Metsä",sc_sea:"Meri",sc_city:"Kaupunki",o_layers:"Kerrokset",o_W:"Leveys, mm",o_L:"Pituus, mm",o_wood:"Vaneri",wd_birch:"Koivu",wd_walnut:"Pähkinä",
o_light:"Valo",lt_warm:"Lämmin",lt_moon:"Kuunvalo",lt_rose:"Vaaleanpunainen",lt_mint:"Minttu",o_type:"Malli",ty_sedan:"Sedan",ty_jeep:"Maastoauto",ty_bus:"Bussi",ty_race:"Kilpa-auto",ty_sport:"Sportti",ty_chopper:"Chopper",ty_cross:"Crossi",
o_wheels:"Pyörät",wh_S:"Pienet",wh_M:"Keskikokoiset",wh_L:"Isot",o_wheel:"Pyörien puu",o_rims:"Vanteet",rm_spokes:"Pinnat",rm_solid:"Umpinaiset",o_text:"Kaiverrus",o_text_ph:"Nimi tai sana",
i_parts:"Osia: {n}",i_sheets:"Levyjä 300×300: noin {n}",i_size:"Koko: {w}×{h}×{d} mm",i_big:"Ei mahdu 300×300-levylle — kysy ohjaajalta.",
b_save:"Tallenna töihini",b_saved:"Tallennettu ✓",b_update:"Päivitä työ",b_spin_off:"Pysäytä pyöritys",b_spin_on:"Pyöritä",kid_age_bad:"Ikä: luku 3–18.",kid_dup:"Tällä lempinimellä on jo oppilas.",need_kid2:"Lisää ensin oppilas — malli tallentuu hänen töihinsä.",wa_anon:"Hei! Malli Workshopin suunnittelutyökalusta:",opened:"Avattu — muutokset päivittävät tämän työn.",b_svg:"Leikkaustiedosto (SVG)",b_wa:"Näytä ohjaajalle",b_light_on:"Valo päälle",b_light_off:"Valo pois",need_kid:"Lisää ensin oppilas — työ tallentuu hänen huoneeseensa.",
wk_t:"Omat <em>työt</em>",wk_empty:"Tallennetut mallit näkyvät täällä.",wk_open:"Avaa",wk_rm:"Poista",wk_rm_q:"Poistetaanko tämä työ?",full:"Täällä voi säilyttää enintään {n} työtä — poista ensin vanha.",
wa_msg:"Hei! Tässä {n} Workshopista. Tein mallin suunnittelutyökalulla:",gl_fail:"3D ei käynnisty tässä selaimessa — asetukset tallentuvat silti.",gl_alt:"3D-malli: {k}",loading:"Ladataan 3D…",
saved_local:"Tallennettu tälle laitteelle."},
ru:{st_kick:"Karlo Workshop · кабинет ученика",st_h1:"Моя <em>мастерская</em>",st_lead:"Своё место ученика: работы с занятий, звёзды на медальоне и конструкторы — придумай изделие до занятия и покажи мастеру.",
m_local:"Пока кабинет работает на этом устройстве: всё хранится только в этом браузере. Звёзды ставит мастер на занятии — они появятся здесь, когда кабинет подключат к облаку.",
m_out:"Войдите, чтобы ученики и их звёзды были на всех ваших устройствах.",m_in:"Вы вошли: {e}. Модели из конструкторов хранятся на этом устройстве.",sign:"Войти",cloud_err:"Не удалось загрузить данные из облака. Проверьте интернет.",
kids_t:"Ученики",kid_add:"Добавить ученика",kid_nick:"Ник ученика",kid_nick_ph:"Например, Миша — без фамилии",kid_age:"Возраст",kid_save:"Сохранить",kid_cancel:"Отмена",
kid_note:"Нужны только ник и возраст — без фамилии и фото.",pv_link:"Как хранятся данные →",kid_empty:"Добавьте ученика — ребёнка или себя, если занимаетесь сами.",kid_rm:"Удалить ученика",kid_rm_q:"Удалить «{n}» вместе с отметками?",kid_bad:"Напишите ник.",
med_t:"Медальон · уровень 1",med_d:"За каждое занятие мастер ставит золотую звезду.",med_n:"Звёзд: {n} из {m}",med_wait:"Звёзды ставит мастер на занятии.",med_alt:"Медальон: {n} из {m} звёзд",
pr_t:"Программа уровня 1",pr_d:"Каждое занятие — новое изделие. Отмечай, что уже сделано, — мастер подтвердит звездой.",
w_lamp:"Светильник",w_box:"Ящик",w_bike:"Велосипед",w_house:"Домик",s_none:"Не начато",s_doing:"Делаю",s_done:"Готово",s_star:"Звезда от мастера",s_self:"своя отметка",
mk_k:"Конструкторы",mk_t:"Придумай изделие <em>до занятия</em>",mk_d:"Собери модель из слоёв фанеры, покрути её в 3D и сохрани в свои работы — мастер посмотрит и поможет сделать её настоящей.",tab_aria:"Выбор конструктора",
k_lamp:"Ночник",k_car:"Машинка",k_moto:"Мотоцикл",k_lamp_d:"Сцена из слоёв со светом сзади",k_car_d:"Склеенные боковины, колёса на осях",k_moto_d:"Рама, бак и колёса со спицами",
k_dino:"Динозавр",k_plane:"Самолёт",k_tree:"Ёлка",k_dino_d:"Скелет на пазах: хребет, рёбра, лапы",k_plane_d:"Крылья сквозь корпус, колёса на оси",k_tree_d:"Две половинки на пазу, звезда на макушке, свет внутри",o_ribs:"Рёбра",o_tiers:"Ярусы",o_H:"Высота, мм",o_style:"Игрушки",sy_balls:"Шарики",sy_stars:"Звёзды",sy_snow:"Снежинки",o_ply:"Толщина фанеры",pl_3:"3 мм",pl_2:"2 мм",ty_rex:"Тираннозавр",ty_trike:"Трицератопс",ty_stego:"Стегозавр",ty_brachio:"Брахиозавр",ty_bi:"Биплан",ty_mono:"Моноплан",ty_jet:"Реактивный",
o_scene:"Сцена",sc_mountains:"Горы",sc_forest:"Лес",sc_sea:"Море",sc_city:"Город",o_layers:"Слои",o_W:"Ширина, мм",o_L:"Длина, мм",o_wood:"Фанера",wd_birch:"Берёза",wd_walnut:"Орех",
o_light:"Свет",lt_warm:"Тёплый",lt_moon:"Лунный",lt_rose:"Розовый",lt_mint:"Мятный",o_type:"Модель",ty_sedan:"Седан",ty_jeep:"Джип",ty_bus:"Автобус",ty_race:"Гоночная",ty_sport:"Спортбайк",ty_chopper:"Чоппер",ty_cross:"Кросс",
o_wheels:"Колёса",wh_S:"Маленькие",wh_M:"Средние",wh_L:"Большие",o_wheel:"Дерево для колёс",o_rims:"Диски",rm_spokes:"Со спицами",rm_solid:"Сплошные",o_text:"Гравировка",o_text_ph:"Имя или слово",
i_parts:"Деталей: {n}",i_sheets:"Листов 300×300: около {n}",i_size:"Размер: {w}×{h}×{d} мм",i_big:"Не помещается на лист 300×300 — обсудите с мастером.",
b_save:"Сохранить работу",b_saved:"Сохранено ✓",b_update:"Обновить работу",b_spin_off:"Остановить",b_spin_on:"Вращать",kid_age_bad:"Возраст — число от 3 до 18.",kid_dup:"Ученик с таким ником уже есть.",need_kid2:"Сначала добавьте ученика — модель сохранится в его работы.",wa_anon:"Здравствуйте! Модель из конструктора Workshop:",opened:"Открыто — изменения обновят эту работу.",b_svg:"Файл для резки (SVG)",b_wa:"Показать мастеру",b_light_on:"Включить свет",b_light_off:"Выключить свет",need_kid:"Сначала добавьте ученика — работа сохранится в его кабинет.",
wk_t:"Мои <em>работы</em>",wk_empty:"Здесь появятся сохранённые модели.",wk_open:"Открыть",wk_rm:"Удалить",wk_rm_q:"Удалить эту работу?",full:"Здесь можно хранить до {n} работ — сначала удалите старую.",
wa_msg:"Здравствуйте! Это {n} из Workshop. Моя модель в конструкторе:",gl_fail:"3D не запускается в этом браузере — настройки всё равно сохраняются.",gl_alt:"3D-модель: {k}",loading:"Загружаем 3D…",
saved_local:"Сохранено на этом устройстве."},
uk:{st_kick:"Karlo Workshop · кабінет учня",st_h1:"Моя <em>майстерня</em>",st_lead:"Своє місце учня: роботи з занять, зірки на медальйоні й конструктори — придумай виріб до заняття й покажи майстрові.",
m_local:"Поки що кабінет працює на цьому пристрої: усе зберігається лише в цьому браузері. Зірки ставить майстер на занятті — вони з'являться тут, коли кабінет підключать до хмари.",
m_out:"Увійдіть, щоб учні та їхні зірки були на всіх ваших пристроях.",m_in:"Ви увійшли: {e}. Моделі з конструкторів зберігаються на цьому пристрої.",sign:"Увійти",cloud_err:"Не вдалося завантажити дані з хмари. Перевірте інтернет.",
kids_t:"Учні",kid_add:"Додати учня",kid_nick:"Нік учня",kid_nick_ph:"Наприклад, Міша — без прізвища",kid_age:"Вік",kid_save:"Зберегти",kid_cancel:"Скасувати",
kid_note:"Потрібні лише нік і вік — без прізвища й фото.",pv_link:"Як зберігаються дані →",kid_empty:"Додайте учня — дитину або себе, якщо займаєтеся самі.",kid_rm:"Видалити учня",kid_rm_q:"Видалити «{n}» разом із позначками?",kid_bad:"Напишіть нік.",
med_t:"Медальйон · рівень 1",med_d:"За кожне заняття майстер ставить золоту зірку.",med_n:"Зірок: {n} з {m}",med_wait:"Зірки ставить майстер на занятті.",med_alt:"Медальйон: {n} з {m} зірок",
pr_t:"Програма рівня 1",pr_d:"Кожне заняття — новий виріб. Позначай, що вже зроблено, — майстер підтвердить зіркою.",
w_lamp:"Світильник",w_box:"Скринька",w_bike:"Велосипед",w_house:"Будиночок",s_none:"Не почато",s_doing:"Роблю",s_done:"Готово",s_star:"Зірка від майстра",s_self:"своя позначка",
mk_k:"Конструктори",mk_t:"Придумай виріб <em>до заняття</em>",mk_d:"Збери модель із шарів фанери, покрути її в 3D і збережи у свої роботи — майстер подивиться й допоможе зробити її справжньою.",tab_aria:"Вибір конструктора",
k_lamp:"Нічник",k_car:"Машинка",k_moto:"Мотоцикл",k_lamp_d:"Сцена з шарів зі світлом позаду",k_car_d:"Склеєні боковини, колеса на осях",k_moto_d:"Рама, бак і колеса зі спицями",
k_dino:"Динозавр",k_plane:"Літак",k_tree:"Ялинка",k_dino_d:"Скелет на пазах: хребет, ребра, лапи",k_plane_d:"Крила крізь корпус, колеса на осі",k_tree_d:"Дві половинки на пазу, зірка на верхівці, світло всередині",o_ribs:"Ребра",o_tiers:"Яруси",o_H:"Висота, мм",o_style:"Іграшки",sy_balls:"Кульки",sy_stars:"Зірки",sy_snow:"Сніжинки",o_ply:"Товщина фанери",pl_3:"3 мм",pl_2:"2 мм",ty_rex:"Тиранозавр",ty_trike:"Трицератопс",ty_stego:"Стегозавр",ty_brachio:"Брахіозавр",ty_bi:"Біплан",ty_mono:"Моноплан",ty_jet:"Реактивний",
o_scene:"Сцена",sc_mountains:"Гори",sc_forest:"Ліс",sc_sea:"Море",sc_city:"Місто",o_layers:"Шари",o_W:"Ширина, мм",o_L:"Довжина, мм",o_wood:"Фанера",wd_birch:"Береза",wd_walnut:"Горіх",
o_light:"Світло",lt_warm:"Тепле",lt_moon:"Місячне",lt_rose:"Рожеве",lt_mint:"М'ятне",o_type:"Модель",ty_sedan:"Седан",ty_jeep:"Джип",ty_bus:"Автобус",ty_race:"Гоночна",ty_sport:"Спортбайк",ty_chopper:"Чопер",ty_cross:"Крос",
o_wheels:"Колеса",wh_S:"Маленькі",wh_M:"Середні",wh_L:"Великі",o_wheel:"Дерево для коліс",o_rims:"Диски",rm_spokes:"Зі спицями",rm_solid:"Суцільні",o_text:"Гравіювання",o_text_ph:"Ім'я або слово",
i_parts:"Деталей: {n}",i_sheets:"Листів 300×300: близько {n}",i_size:"Розмір: {w}×{h}×{d} мм",i_big:"Не вміщується на лист 300×300 — обговоріть із майстром.",
b_save:"Зберегти роботу",b_saved:"Збережено ✓",b_update:"Оновити роботу",b_spin_off:"Зупинити",b_spin_on:"Обертати",kid_age_bad:"Вік — число від 3 до 18.",kid_dup:"Учень із таким ніком уже є.",need_kid2:"Спершу додайте учня — модель збережеться в його роботи.",wa_anon:"Вітаю! Модель із конструктора Workshop:",opened:"Відкрито — зміни оновлять цю роботу.",b_svg:"Файл для різання (SVG)",b_wa:"Показати майстрові",b_light_on:"Увімкнути світло",b_light_off:"Вимкнути світло",need_kid:"Спершу додайте учня — робота збережеться в його кабінет.",
wk_t:"Мої <em>роботи</em>",wk_empty:"Тут з'являться збережені моделі.",wk_open:"Відкрити",wk_rm:"Видалити",wk_rm_q:"Видалити цю роботу?",full:"Тут можна зберігати до {n} робіт — спершу видаліть стару.",
wa_msg:"Вітаю! Це {n} з Workshop. Моя модель у конструкторі:",gl_fail:"3D не запускається в цьому браузері — налаштування все одно зберігаються.",gl_alt:"3D-модель: {k}",loading:"Завантажуємо 3D…",
saved_local:"Збережено на цьому пристрої."}
};
KD.page(D);
const t = k => KD.t(k), esc = KD.esc;
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");

/* ---------- storage: this browser (always) + the cloud for children and stars when signed in ---------- */
/* what is read back is checked: only our own picture format, known builders, plain values */
const clean = o => {
  const ok = v => typeof v === "number" ? isFinite(v) : typeof v === "string" && v.length <= 24;
  o.kids = (Array.isArray(o.kids) ? o.kids : []).filter(k => k && typeof k.id === "string").map(k => ({id:k.id, nick:String(k.nick || "").slice(0, 16), age:Math.max(0, Math.min(18, +k.age || 0)), progress:k.progress && typeof k.progress === "object" ? k.progress : {}}));
  o.designs = (Array.isArray(o.designs) ? o.designs : []).filter(d => d && typeof d.id === "string" && window.STM && STM.KINDS[d.kind] && d.params && typeof d.params === "object").map(d => {
    const params = {}; Object.keys(d.params).forEach(k => { if(ok(d.params[k])) params[k] = d.params[k]; });
    return {id:d.id, kid:String(d.kid || ""), kind:d.kind, params, img:/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(d.img || "") ? d.img : "", at:+d.at || Date.now()};
  });
  o.active = typeof o.active === "string" ? o.active : "";
  return o;
};
const load = () => { try{ return clean(Object.assign({kids:[], active:"", designs:[]}, JSON.parse(localStorage.getItem(KEY) || "{}"))); }catch(e){ return {kids:[], active:"", designs:[]}; } };
let S = load();
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); return true; }catch(e){ return false; } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const cloud = () => !!(window.KDA && KDA.configured && KDA.user);
let stars = {};                 /* kid id → [{work, at}] from the cloud */
const kid = () => S.kids.find(k => k.id === S.active) || null;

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
      <i aria-hidden="true">${esc((k.nick || "?").slice(0, 1).toUpperCase())}</i><span>${esc(k.nick)}${k.age ? `<small>${esc(String(k.age))}</small>` : ""}</span></button>`).join("")
    + `<button type="button" class="st-kid add" id="stAdd" aria-expanded="false"><i aria-hidden="true">+</i><span>${esc(t("kid_add"))}</span></button>`;
  $("#stKidEmpty").hidden = S.kids.length > 0;
}
$("#stKids").addEventListener("click", e => {
  const b = e.target.closest("[data-kid]");
  if(b){ S.active = b.dataset.kid; save(); renderKids(); renderCab(); renderWorks(); return; }
  if(e.target.closest("#stAdd")){ const f = $("#stKidForm"); f.hidden = false; $("#stAdd").setAttribute("aria-expanded", "true"); f.elements.nick.focus(); }
});
$("#stKidForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target, nick = f.elements.nick.value.trim().slice(0, 16), age = parseInt(f.elements.age.value, 10);
  if(!nick){ KD.fieldError(f, $("#stKidErr"), esc(t("kid_bad")), f.elements.nick); return; }
  if(S.kids.some(x => x.nick.toLowerCase() === nick.toLowerCase())){ KD.fieldError(f, $("#stKidErr"), esc(t("kid_dup")), f.elements.nick); return; }
  if(!(age >= 3 && age <= 18)){ KD.fieldError(f, $("#stKidErr"), esc(t("kid_age_bad")), f.elements.age); return; }
  const k = {id:uid(), nick, age, progress:{}};
  if(cloud()){ try{ await KDA.kids.save(k); }catch(x){ $("#stKidErr").textContent = t("cloud_err"); return; } }
  S.kids.push(k); S.active = k.id; save();
  f.reset(); f.hidden = true; $("#stKidErr").textContent = ""; renderKids(); renderCab(); renderWorks();
  const chip = $(`[data-kid="${k.id}"]`); chip && chip.focus({preventScroll:true});
  if(pendingSave){ pendingSave = false; $("#make").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth", block:"start"}); setTimeout(() => $("#stSave").click(), 350); }
});
let pendingSave = false;
$("#stKidCancel").addEventListener("click", () => { $("#stKidForm").hidden = true; $("#stKidForm").reset(); const a = $("#stAdd"); if(a){ a.setAttribute("aria-expanded", "false"); a.focus(); } });
$("#stKidRm").addEventListener("click", async () => {
  const k = kid(); if(!k || !confirm(fill(t("kid_rm_q"), {n:k.nick}))) return;
  if(cloud()){ try{ await KDA.call("deleteKid", {kid:k.id}); }catch(x){ $("#stMode").textContent = t("cloud_err"); return; } }
  S.kids = S.kids.filter(x => x !== k); S.designs = S.designs.filter(d => d.kid !== k.id);
  S.active = S.kids[0] ? S.kids[0].id : ""; save(); renderKids(); renderCab(); renderWorks();
});

/* ---------- medallion + programme ---------- */
function medallion(n){
  const R = 80, slots = [];
  for(let i = 0; i < SLOTS; i++){
    const a = -Math.PI / 2 + i * Math.PI * 2 / SLOTS, x = Math.cos(a) * 62, y = Math.sin(a) * 62, on = i < n;
    const pts = []; for(let j = 0; j < 10; j++){ const r = j % 2 ? 4.6 : 10.5, b = -Math.PI / 2 + j * Math.PI / 5; pts.push((x + Math.cos(b) * r).toFixed(1) + "," + (y + Math.sin(b) * r).toFixed(1)); }
    slots.push(`<polygon class="${on ? "on" : ""}" points="${pts.join(" ")}" style="--d:${(i * .07).toFixed(2)}s"/>`);
  }
  return `<svg viewBox="-100 -100 200 200" role="img" aria-label="${esc(fill(t("med_alt"), {n, m:SLOTS}))}">
    <defs><radialGradient id="stMg" cx="-.3" cy="-.4" r="1.2"><stop offset="0" stop-color="#d9b27a"/><stop offset=".7" stop-color="#9c6b3c"/><stop offset="1" stop-color="#6e4724"/></radialGradient></defs>
    <circle r="${R + 12}" fill="url(#stMg)"/><circle r="${R + 12}" fill="none" stroke="#3b2414" stroke-width="1.4"/>
    <circle r="40" fill="#e6cfa2"/><circle r="40" fill="none" stroke="#7a5230" stroke-width="1"/>
    <text y="-2" text-anchor="middle" class="st-ml">L1</text><text y="18" text-anchor="middle" class="st-ms">Papa Karlo</text>
    <circle cy="-${R + 2}" r="5" fill="#16110c"/>${slots.join("")}</svg>`;
}
function renderCab(){
  const k = kid(), on = !!k;
  $("#stCab").classList.toggle("off", !on); $("#stKidRm").hidden = !on;
  const st = on ? (stars[k.id] || []) : [];
  $("#stMed").innerHTML = medallion(Math.min(SLOTS, st.length));
  $("#stMedN").textContent = fill(t("med_n"), {n:st.length, m:SLOTS});
  $("#stMedW").hidden = st.length > 0;
  const pr = on ? k.progress || {} : {};
  $("#stProg").innerHTML = WORKS.map(w => {
    const v = pr[w] || "none", star = st.some(s => s.work === w);
    return `<li class="st-w${star ? " star" : ""}" data-w="${w}"><b>${esc(t("w_" + w))}</b>
      <div class="st-seg" role="radiogroup" aria-label="${esc(t("w_" + w))}">${["none", "doing", "done"].map(s =>
        `<button type="button" role="radio" aria-checked="${v === s}" tabindex="${v === s ? 0 : -1}" data-s="${s}"${on ? "" : " disabled"}>${esc(t("s_" + s))}</button>`).join("")}</div>
      ${star ? `<em class="st-mstar">★ ${esc(t("s_star"))}</em>` : v !== "none" ? `<em class="st-self">${esc(t("s_self"))}</em>` : ""}</li>`;
  }).join("");
}
$("#stProg").addEventListener("click", async e => {
  const b = e.target.closest("[data-s]"), k = kid(); if(!b || !k) return;
  const w = b.closest("[data-w]").dataset.w;
  k.progress = Object.assign({}, k.progress, {[w]:b.dataset.s}); save(); renderCab();
  const nb = $(`[data-w="${w}"] [data-s="${b.dataset.s}"]`); nb && nb.focus();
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
      return `<label class="st-f st-r"><span><span id="stL_${k}">${esc(t("o_" + k))}</span> <output aria-hidden="true">${esc(String(P[k]))}</output></span><input type="range" aria-labelledby="stL_${k}" name="${k}" min="${v[0]}" max="${v[1]}" step="${step}" value="${esc(String(P[k]))}"></label>`;
    }
    return `<fieldset class="st-f"><legend>${esc(t("o_" + k))}</legend><div class="st-chips">${v.map(o => `<label><input type="radio" name="${k}" value="${o}"${P[k] === o ? " checked" : ""}><span>${esc(t(OPT[k] + o))}</span></label>`).join("")}</div></fieldset>`;
  }).join("") + `<label class="st-f"><span><span id="stL_text">${esc(t("o_text"))}</span> <output id="stTc" aria-hidden="true">${P.text.length}/12</output></span><input type="text" aria-labelledby="stL_text" name="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="${esc(t("o_text_ph"))}" value="${esc(P.text)}"><p class="note kc-tinfo" id="stTn" aria-live="polite"></p></label>`;
  $("#stLight").hidden = !K.light;
}
$("#stCtl").addEventListener("input", e => {
  const el = e.target; if(!el.name) return;
  if(el.name === "text"){ P.text = KD.engraveText(el, $("#stTn")).slice(0, 12); $("#stTc").textContent = P.text.length + "/12"; }
  else if(el.type === "range"){ P[el.name] = +el.value; const o = el.parentElement.querySelector("output"); if(o) o.textContent = el.value; }
  else if(el.type === "radio" && el.checked) P[el.name] = el.value;
  if(window.ST3D && !spinTold){ spinTold = true; ST3D.spin(false); spinBtn(); }
  schedule(el.type === "range");
});
$$(".st-tab").forEach(b => b.addEventListener("click", () => pick(b.dataset.k)));
$(".st-tabs").addEventListener("keydown", e => {
  const m = {ArrowRight:1, ArrowLeft:-1, Home:"home", End:"end"}[e.key]; if(!m) return;
  const all = $$(".st-tab"), cur = all.findIndex(b => b.dataset.k === kindNow), i = m === "home" ? 0 : m === "end" ? all.length - 1 : (cur + m + all.length) % all.length;
  e.preventDefault(); pick(all[i].dataset.k); all[i].focus();
});
function pick(k, params){
  kindNow = k; P = Object.assign(STM.defaults(k), params || {}); opened = !!params; if(!params) editing = null;
  $$(".st-tab").forEach(b => { const on = b.dataset.k === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; b.classList.toggle("on", on); });
  $("#stBuilder").setAttribute("aria-labelledby", "stTab_" + k);
  controls(); build(); saveLabel();
}
/* a saved model is updated only when it was opened from «My works»; any change after a plain save makes a new one */
let opened = false, spinTold = false;
const saveLabel = () => { $("#stSave").textContent = t(opened ? "b_update" : "b_save"); };
let tmr = 0, last = 0;
const schedule = live => {
  if(editing && !opened) editing = null;
  saveLabel(); clearTimeout(tmr);
  if(live && performance.now() - last > 120){ last = performance.now(); build(); }
  tmr = setTimeout(() => { last = performance.now(); build(); }, live ? 120 : 90);
};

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
      return g + `<text x="${(q.x + 2).toFixed(1)}" y="${(q.y + 5).toFixed(1)}" font-family="Arial" font-size="3" fill="#0000ff">${esc(q.p.name)}</text>`;
    }).join("") + `</g>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Karlo_design Workshop · ${kindNow} · red = cut, black = engrave, blue = part names (do not cut). Plywood ${P.ply || 3} mm; slots = plywood thickness. -->\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${SHEET}mm" viewBox="0 0 ${W} ${SHEET}">${body}</svg>`;
}
function build(){
  model = STM.build(kindNow, P);
  const L = layout(model), s = model.size;
  $("#stInfo").innerHTML = [fill(t("i_parts"), {n:model.parts.length}), fill(t("i_sheets"), {n:L.sheets.length}), fill(t("i_size"), {w:Math.round(s.w), h:Math.round(s.h), d:Math.round(s.d)})].map(x => `<span>${esc(x)}</span>`).join("")
    + (L.big ? `<span class="warn">${esc(t("i_big"))}</span>` : "");
  if(window.ST3D) ST3D.show(model, {wood:P.wood, wheel:P.wheel, alt:describe()});
}
document.addEventListener("st3d:ready", () => { gl = "ok"; $("#stStage").classList.add("ready"); $("#stGlMsg").hidden = true; build(); spinBtn(); });
let gl = "";
/* if three.js never arrives (blocked or offline), say so instead of «Loading…» for ever */
setTimeout(() => { if(!gl) document.dispatchEvent(new CustomEvent("st3d:fail")); }, 12000);
document.addEventListener("st3d:fail", () => { if(gl === "ok") return; gl = "fail"; $("#stStage").classList.add("fail"); $("#stGlMsg").hidden = false; $("#stGlMsg").textContent = t("gl_fail"); $("#stSpin").hidden = true; });
const spinBtn = () => { const b = $("#stSpin"); if(!window.ST3D){ b.hidden = true; return; } b.hidden = false; b.setAttribute("aria-pressed", String(!ST3D.spinning)); b.textContent = t(ST3D.spinning ? "b_spin_off" : "b_spin_on"); };
$("#stSpin").addEventListener("click", () => { if(!window.ST3D) return; spinTold = true; ST3D.spin(!ST3D.spinning); spinBtn(); });
document.addEventListener("st3d:spin", spinBtn);
$("#stLight").addEventListener("click", () => { if(!window.ST3D) return; ST3D.setLight(!ST3D.lightOn); lightBtn(); });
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
  const k = kid(), msg = (k ? fill(t("wa_msg"), {n:k.nick}) : t("wa_anon")) + "\n" + describe();
  window.open("https://wa.me/" + PHONE + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
});
$("#stSave").addEventListener("click", () => {
  const k = kid(), msg = $("#stSaveMsg");
  if(!k){   /* no student yet: open the form right there, and finish the save once the student exists */
    msg.textContent = t("need_kid"); pendingSave = true;
    $("#cab").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth"});
    const f = $("#stKidForm"); f.hidden = false; $("#stKidErr").textContent = t("need_kid2"); const a = $("#stAdd"); a && a.setAttribute("aria-expanded", "true");
    setTimeout(() => f.elements.nick.focus({preventScroll:true}), 400); return; }
  const img = window.ST3D ? ST3D.snap(320) : "";
  const d = {id:editing || uid(), kid:k.id, kind:kindNow, params:Object.assign({}, P), img, at:Date.now()};
  const i = S.designs.findIndex(x => x.id === d.id);
  if(i < 0 && S.designs.filter(x => x.kid === k.id).length >= MAXW){ msg.textContent = fill(t("full"), {n:MAXW}); return; }
  if(i >= 0) S.designs[i] = d; else S.designs.unshift(d);
  if(!save()){ S.designs = S.designs.filter(x => x !== d); d.img = ""; S.designs.unshift(d); save(); }   /* storage full: keep it without the picture */
  editing = d.id; $("#stSave").textContent = t("b_saved"); msg.textContent = t("saved_local"); renderWorks();
});

/* ---------- my works ---------- */
function renderWorks(){
  const k = kid(), list = k ? S.designs.filter(d => d.kid === k.id) : [];
  $("#stWorks").innerHTML = list.map(d => `<li class="st-card"><div class="st-thumb">${d.img ? `<img src="${esc(d.img)}" alt="${esc(t("k_" + d.kind))}" loading="lazy">` : ""}</div>
    <b>${esc(t("k_" + d.kind))}${d.params.text ? " · «" + esc(d.params.text) + "»" : ""}</b><small>${new Date(d.at).toLocaleDateString(KD.lang === "uk" ? "uk-UA" : KD.lang)}</small>
    <div class="st-ca"><button type="button" class="lnk" data-open="${esc(d.id)}" aria-label="${esc(t("wk_open") + ": " + t("k_" + d.kind) + (d.params.text ? " «" + d.params.text + "»" : ""))}">${esc(t("wk_open"))}</button><button type="button" class="lnk mute" data-rm="${esc(d.id)}" aria-label="${esc(t("wk_rm") + ": " + t("k_" + d.kind) + (d.params.text ? " «" + d.params.text + "»" : ""))}">${esc(t("wk_rm"))}</button></div></li>`).join("");
  $("#stWorksEmpty").hidden = list.length > 0;
}
$("#stWorks").addEventListener("click", e => {
  const o = e.target.closest("[data-open]"), r = e.target.closest("[data-rm]");
  if(o){ const d = S.designs.find(x => x.id === o.dataset.open); if(!d) return; editing = d.id; pick(d.kind, d.params);
    $("#make").scrollIntoView({behavior:KD.reduce.matches ? "auto" : "smooth"}); $("#stSaveMsg").textContent = t("opened");
    const tb = $(".st-tab.on"); tb && tb.focus({preventScroll:true}); }
  if(r && confirm(t("wk_rm_q"))){
    const ids = $$("[data-rm]").map(b => b.dataset.rm), i = ids.indexOf(r.dataset.rm);
    if(editing === r.dataset.rm){ editing = null; opened = false; saveLabel(); }
    S.designs = S.designs.filter(x => x.id !== r.dataset.rm); save(); renderWorks();
    const next = $$("[data-open]")[Math.min(i, ids.length - 2)];
    (next || $("#works h2")).focus({preventScroll:true}); }
});

/* ---------- start ---------- */
function all(){ modeLine(); renderKids(); renderCab(); renderWorks(); controls(); lightBtn(); saveLabel(); spinBtn(); if(model) build(); }
KD.onLang(all);
const h = (location.hash.match(/make=(lamp|car|moto|dino|plane|tree)/) || [])[1];
pick(h || "lamp"); all();
let wasIn = false;
document.addEventListener("kda:change", () => {
  const isIn = !!(window.KDA && KDA.user);
  /* signing out on a shared computer: the students and works of that account leave this browser too */
  if(wasIn && !isIn){ S = {kids:[], active:"", designs:[]}; stars = {}; save(); renderKids(); renderCab(); renderWorks(); }
  wasIn = isIn; modeLine(); syncCloud();
});
})();
