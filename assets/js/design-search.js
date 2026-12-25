/* Karlo_design — «My workshop»: type what to make → 10 real versions as product photos → «Choose this one» → the editor.
   KDI (design-intents.js) understands the request, KDV (design-variants.js, design-gen.js) makes 10 versions, KDR
   (design-render.js) renders each from its real model. The ten are a slider: swipe, or the joystick rail with 10 notches
   (as on the home page, svc-joy.css), tick + vibration. A box opens in box.html with its whole state (#s=…), a kit opens in
   the studio builder below (window.STUDIO.openExact). Nothing found → an honest message, the nearest families and, where the
   browser can, Karlo's AI (design-ai.js, runs on the visitor's device). URLs: ?q=коробочка+для+чая, #make=car&type=taxi. */
(() => {
"use strict";
const host = document.getElementById("ss");
if(!host || !window.KD || !window.KDI || !window.KDV) return;
const $ = (s, r = host) => r.querySelector(s), $$ = (s, r = host) => Array.from(r.querySelectorAll(s));
const esc = KD.esc, calm = () => KD.reduce.matches, L = () => KD.lang;
const TX = {
  en:{fmode:"Karlo's own engine · real 3D model from the profiles · {a}",fparts:"{n} parts · {s} sheet(s) 300×300",fsl:"ribs",fwf:"waffle",fbody:"body with doors",fbig:"big set",fkit:"Parts for the laser",fsvg:"Sheet {i} — SVG",fdxf:"All sheets — DXF",fck:"Checks",ffeat:"Features → parts",fasm:"Assembly: spines → ribs down onto the spines → strip axles → wheels pressed on → wing/cradles. Parts are numbered in this order.",fip:"A brand: for personal use; selling may need the owner's licence. A version without the logo keeps the style.",nopic:"The picture did not come — this idea has no 3D model yet.",c_sig:"Recognisable details",c_story:"Story",c_aud:"For whom",c_asm:"Assembly",c_var:"Versions (AI estimate)",c_paint:"Colour schemes",c_func:"Functions",c_safe:"Safety",c_ip:"Trademark",c_split:"Bigger than the laser bed — cut in several parts",c_more:"Details",c_parts:"parts",c_diff:"difficulty",ipd:"A brand, club or character: for personal use; selling may need the owner's licence.",aiask:"Making ideas for: {q}",aino:"The AI did not answer — tap to try again.",aiagain:"Try again",ty_3d_puzzle:"3D puzzle",ty_key_holder:"Key holder",ty_box:"Box",ty_lamp:"Lamp",ty_minibar:"Mini bar",ty_toy:"Toy",ty_decor:"Decor",ty_sign:"Sign",ty_organizer:"Organizer",ty_stand:"Stand",ty_game:"Game",ty_gift:"Gift",twrite:"AI is writing: idea {n} of 10",aigo:"✨ 10 more ideas from AI",ins:"AI idea",tsec:"{s} s",tleft:"about {s} s left",tideas:"Ideas: {n} of 10 — assembling the models",tdone:"Ready in {s} s.",tfree:"Asking the reserve AI…",ph:"For example: elephant, car, dragon, little house…", lbl:"What to make", go:"Create ideas", ait:"Design your own thing!", ais:"Write what you want to make — together we'll come up with great versions!", think2:"Ideas are arriving — pictures are being drawn…", slot:"Idea {i} is being invented…", weak:"The picture did not quite work", aipart:"Some ideas did not come out — here are the ones that did.", think:"Karlo is inventing 10 ideas…", pdir:"Choose", pvar:"More like this", make:"Create my own", back:"Back", busy:"Karlo's AI has drawn a lot today — here are the workshop's own models.", aierr:"The AI did not answer — here are the workshop's own models.", lvdir:"Ways to make it", lvvar:"Versions", lvref:"Refining", idea:"Your idea", ideanote:"The picture is the idea. The parts for the laser are built by the editor below.", aialt:"Idea {i}: {n}", clr:"Clear", try:"For example:",
    ex:["tea box", "phone stand", "giraffe", "spice shelf", "bird feeder", "plate", "house", "car", "tank", "ship"],
    got:"Karlo understood: {f}", wait:"Drawing 10 versions…", n:"{i} of {n}", pick:"Choose this one", more:"10 more",
    none:"I can't make «{q}» from plywood yet — and I won't pretend.", near:"Close to it:", ord:"Or Karlo designs it for you by hand:", ordb:"Ask for «{q}»", ordn:"New design: {q}",
    knob:"Joystick: drag along the line, arrows also work", prev:"Previous", next:"Next", no3d:"No 3D on this device — the picture is missing, the model is real.",
    all:"All builders", opened:"Opened in the builder below", ai:"Ask Karlo's AI — it runs on your device (one-time download ≈ {mb} MB)", aiw:"Karlo is thinking… {p}", aif:"The AI could not run here.", aiby:"AI",
    alt:"Version {i}: {n}", kinds:"Kinds", like:"More like this: {k} →", alls:"That is every version of this kind — choose one or try another kind.", anyl:"Karlo suggests «{q}»: 10 versions with your words:"},
  fi:{fmode:"Karlon oma moottori · todellinen 3D-malli profiileista · {a}",fparts:"{n} osaa · {s} levyä 300×300",fsl:"rivat",fwf:"vohveli",fbody:"kori ja ovet",fbig:"iso sarja",fkit:"Osat laserille",fsvg:"Levy {i} — SVG",fdxf:"Kaikki levyt — DXF",fck:"Tarkistukset",ffeat:"Piirteet → osat",fasm:"Kokoaminen: rungot → rivat alas runkoihin → akselit → pyörät → siipi/telineet. Osat on numeroitu tässä järjestyksessä.",fip:"Tavaramerkki: omaan käyttöön; myynti voi vaatia luvan. Versio ilman logoa säilyttää tyylin.",nopic:"Kuva ei tullut — tällä idealla ei vielä ole 3D-mallia.",c_sig:"Tunnistettavat yksityiskohdat",c_story:"Tarina",c_aud:"Kenelle",c_asm:"Kokoaminen",c_var:"Versiot (tekoälyn arvio)",c_paint:"Värimallit",c_func:"Toiminnot",c_safe:"Turvallisuus",c_ip:"Tavaramerkki",c_split:"Suurempi kuin laserin työalue — leikataan osina",c_more:"Lisätiedot",c_parts:"osaa",c_diff:"vaikeus",ipd:"Merkki, seura tai hahmo: omaan käyttöön; myynti voi vaatia oikeuksien haltijan luvan.",aiask:"Teen ideoita: {q}",aino:"Tekoäly ei vastannut — yritä uudelleen.",aiagain:"Yritä uudelleen",ty_3d_puzzle:"3D-palapeli",ty_key_holder:"Avainteline",ty_box:"Rasia",ty_lamp:"Valaisin",ty_minibar:"Minibaari",ty_toy:"Lelu",ty_decor:"Koriste",ty_sign:"Kyltti",ty_organizer:"Järjestelijä",ty_stand:"Teline",ty_game:"Peli",ty_gift:"Lahja",twrite:"Tekoäly kirjoittaa: idea {n}/10",aigo:"✨ 10 ideaa lisää tekoälyltä",ins:"Tekoälyn idea",tsec:"{s} s",tleft:"noin {s} s jäljellä",tideas:"Ideoita: {n}/10 — malleja kootaan",tdone:"Valmis {s} sekunnissa.",tfree:"Kysytään varatekoälyltä…",ph:"Esimerkiksi: norsu, auto, lohikäärme, talo…", lbl:"Mitä tehdään", go:"Luo ideoita", ait:"Suunnittele oma esineesi!", ais:"Kirjoita, mitä haluat tehdä — keksitään yhdessä hienoja versioita!", think2:"Ideoita tulee — kuvia piirretään…", slot:"Ideaa {i} keksitään…", weak:"Kuva ei aivan onnistunut", aipart:"Osa ideoista ei onnistunut — tässä ne, jotka onnistuivat.", think:"Karlo keksii 10 ideaa…", pdir:"Valitse", pvar:"Lisää tällaisia", make:"Tee omasi", back:"Takaisin", busy:"Karlon tekoäly on piirtänyt tänään paljon — tässä verstaan omat mallit.", aierr:"Tekoäly ei vastannut — tässä verstaan omat mallit.", lvdir:"Tekotavat", lvvar:"Versiot", lvref:"Hiominen", idea:"Sinun ideasi", ideanote:"Kuva on idea. Laserin osat tekee alla oleva editori.", aialt:"Idea {i}: {n}", clr:"Tyhjennä", try:"Esimerkiksi:",
    ex:["teelaatikko", "puhelinteline", "kirahvi", "maustehylly", "lintulauta", "lautanen", "talo", "auto", "panssarivaunu", "laiva"],
    got:"Karlo ymmärsi: {f}", wait:"Piirretään 10 versiota…", n:"{i} / {n}", pick:"Valitse tämä", more:"10 lisää",
    none:"En vielä osaa tehdä «{q}» vanerista — enkä teeskentele.", near:"Lähellä:", ord:"Tai Karlo suunnittelee sen käsin:", ordb:"Pyydä «{q}»", ordn:"Uusi suunnitelma: {q}",
    knob:"Ohjain: vedä viivaa pitkin, myös nuolet toimivat", prev:"Edellinen", next:"Seuraava", no3d:"Tässä laitteessa ei ole 3D:tä — kuva puuttuu, malli on todellinen.",
    all:"Kaikki rakentajat", opened:"Avattu rakentajaan alla", ai:"Kysy Karlon tekoälyltä — toimii laitteellasi (kertalataus ≈ {mb} Mt)", aiw:"Karlo miettii… {p}", aif:"Tekoäly ei toimi tässä.", aiby:"tekoäly",
    alt:"Versio {i}: {n}", kinds:"Lajit", like:"Lisää tällaisia: {k} →", alls:"Siinä kaikki tämän lajin versiot — valitse yksi tai kokeile toista lajia.", anyl:"Karlo ehdottaa «{q}»: 10 versiota, kaiverrettuna sinun sanoillasi:"},
  ru:{fmode:"Собственный движок Карло · настоящая 3D-модель из профилей · {a}",fparts:"{n} деталей · листов 300×300: {s}",fsl:"рёбра",fwf:"решётка",fbody:"корпус с дверями",fbig:"большой набор",fkit:"Детали для лазера",fsvg:"Лист {i} — SVG",fdxf:"Все листы — DXF",fck:"Проверки",ffeat:"Признаки → детали",fasm:"Сборка: хребты → рёбра сверху на хребты → оси-полоски → колёса → крыло/подставка. Детали пронумерованы в этом порядке.",fip:"Товарный знак: для личного пользования; для продажи может нужна лицензия. Вариант без логотипа сохраняет стиль.",nopic:"Картинка не пришла — 3D-модели этой идеи пока нет.",c_sig:"Узнаваемые детали",c_story:"История",c_aud:"Для кого",c_asm:"Сборка",c_var:"Варианты (оценка ИИ)",c_paint:"Покраска",c_func:"Функции",c_safe:"Безопасность",c_ip:"Товарный знак",c_split:"Больше рабочего поля станка — режется частями",c_more:"Подробнее",c_parts:"деталей",c_diff:"сложность",ipd:"Марка, клуб или персонаж: для личного пользования; для продажи может нужна лицензия владельца знака.",aiask:"Придумываю идеи: {q}",aino:"ИИ не ответил — нажмите, чтобы попробовать ещё раз.",aiagain:"Попробовать ещё раз",ty_3d_puzzle:"3D-пазл",ty_key_holder:"Ключница",ty_box:"Шкатулка",ty_lamp:"Лампа",ty_minibar:"Мини-бар",ty_toy:"Игрушка",ty_decor:"Декор",ty_sign:"Вывеска",ty_organizer:"Органайзер",ty_stand:"Подставка",ty_game:"Игра",ty_gift:"Подарок",twrite:"ИИ пишет: идея {n} из 10",aigo:"✨ Ещё 10 идей от ИИ",ins:"Идея ИИ",tsec:"{s} с",tleft:"осталось ≈ {s} с",tideas:"Идеи: {n} из 10 — собираю модели",tdone:"Готово за {s} с.",tfree:"Спрашиваю запасной ИИ…",ph:"Например: слоник, машинка, дракон, домик…", lbl:"Что сделать", go:"Создать идеи", ait:"Придумай своё изделие!", ais:"Напиши или расскажи, что ты хочешь создать. Мы вместе придумаем интересные варианты!", think2:"Идеи появляются — картинки рисуются…", slot:"Придумываю идею {i}…", weak:"Картинка получилась не совсем", aipart:"Часть идей не получилась — вот те, что вышли.", think:"Карло придумывает 10 идей…", pdir:"Выбрать", pvar:"Ещё варианты этого", make:"Создать своё изделие", back:"Назад", busy:"ИИ Карло сегодня уже много нарисовал — вот модели мастерской.", aierr:"ИИ не ответил — вот модели мастерской.", lvdir:"Способы", lvvar:"Варианты", lvref:"Уточнение", idea:"Твоя идея", ideanote:"Картинка — это идея. Детали для лазера строит редактор ниже.", aialt:"Идея {i}: {n}", clr:"Очистить", try:"Например:",
    ex:["коробочка для чая", "подставка для телефона", "жираф", "полка для специй", "кормушка для птиц", "тарелка", "дом", "машина", "танк", "корабль"],
    got:"Карло понял: {f}", wait:"Рисую 10 вариантов…", n:"{i} из {n}", pick:"Выбрать эту", more:"Ещё 10",
    none:"«{q}» из фанеры я пока сделать не умею — и притворяться не буду.", near:"Похоже на:", ord:"Или Карло нарисует его вручную:", ordb:"Заказать «{q}»", ordn:"Новый проект: {q}",
    knob:"Джойстик: ведите по линии, стрелки тоже работают", prev:"Назад", next:"Вперёд", no3d:"На этом устройстве нет 3D — картинки нет, но модель настоящая.",
    all:"Все конструкторы", opened:"Открыто в конструкторе ниже", ai:"Спросить ИИ Карло — работает на вашем устройстве (загрузка один раз ≈ {mb} МБ)", aiw:"Карло думает… {p}", aif:"ИИ здесь не запустился.", aiby:"ИИ",
    alt:"Вариант {i}: {n}", kinds:"Виды", like:"Ещё такие: {k} →", alls:"Это все варианты этого вида — выберите один или другой вид.", anyl:"Карло предлагает «{q}»: 10 вариантов с вашей надписью:"},
  uk:{fmode:"Власний рушій Карло · справжня 3D-модель із профілів · {a}",fparts:"{n} деталей · аркушів 300×300: {s}",fsl:"ребра",fwf:"ґратка",fbody:"корпус із дверима",fbig:"великий набір",fkit:"Деталі для лазера",fsvg:"Аркуш {i} — SVG",fdxf:"Усі аркуші — DXF",fck:"Перевірки",ffeat:"Ознаки → деталі",fasm:"Збирання: хребти → ребра згори на хребти → осі-смужки → колеса → крило/підставка. Деталі пронумеровано в цьому порядку.",fip:"Торговельна марка: для особистого користування; для продажу може знадобитися ліцензія. Варіант без логотипа зберігає стиль.",nopic:"Картинка не прийшла — 3D-моделі цієї ідеї поки немає.",c_sig:"Впізнавані деталі",c_story:"Історія",c_aud:"Для кого",c_asm:"Збирання",c_var:"Варіанти (оцінка ШІ)",c_paint:"Фарбування",c_func:"Функції",c_safe:"Безпека",c_ip:"Торговельна марка",c_split:"Більше за робоче поле верстата — ріжеться частинами",c_more:"Докладніше",c_parts:"деталей",c_diff:"складність",ipd:"Марка, клуб чи персонаж: для особистого користування; для продажу може знадобитися ліцензія власника знака.",aiask:"Придумую ідеї: {q}",aino:"ШІ не відповів — натисніть, щоб спробувати ще раз.",aiagain:"Спробувати ще раз",ty_3d_puzzle:"3D-пазл",ty_key_holder:"Ключниця",ty_box:"Скринька",ty_lamp:"Лампа",ty_minibar:"Міні-бар",ty_toy:"Іграшка",ty_decor:"Декор",ty_sign:"Вивіска",ty_organizer:"Органайзер",ty_stand:"Підставка",ty_game:"Гра",ty_gift:"Подарунок",twrite:"ШІ пише: ідея {n} з 10",aigo:"✨ Ще 10 ідей від ШІ",ins:"Ідея ШІ",tsec:"{s} с",tleft:"залишилось ≈ {s} с",tideas:"Ідеї: {n} з 10 — збираю моделі",tdone:"Готово за {s} с.",tfree:"Питаю запасний ШІ…",ph:"Наприклад: слоник, машинка, дракон, будиночок…", lbl:"Що зробити", go:"Створити ідеї", ait:"Придумай свій виріб!", ais:"Напиши або розкажи, що хочеш створити. Ми разом придумаємо цікаві варіанти!", think2:"Ідеї з'являються — малюнки малюються…", slot:"Придумую ідею {i}…", weak:"Малюнок вийшов не зовсім", aipart:"Частина ідей не вийшла — ось ті, що вдалися.", think:"Карло придумує 10 ідей…", pdir:"Обрати", pvar:"Ще варіанти цього", make:"Створити свій виріб", back:"Назад", busy:"ШІ Карло сьогодні вже багато намалював — ось моделі майстерні.", aierr:"ШІ не відповів — ось моделі майстерні.", lvdir:"Способи", lvvar:"Варіанти", lvref:"Уточнення", idea:"Твоя ідея", ideanote:"Картинка — це ідея. Деталі для лазера будує редактор нижче.", aialt:"Ідея {i}: {n}", clr:"Очистити", try:"Наприклад:",
    ex:["скринька для чаю", "підставка для телефона", "жираф", "полиця для спецій", "годівниця для птахів", "тарілка", "будинок", "машина", "танк", "корабель"],
    got:"Карло зрозумів: {f}", wait:"Малюю 10 варіантів…", n:"{i} з {n}", pick:"Обрати цю", more:"Ще 10",
    none:"«{q}» з фанери я поки зробити не вмію — і вдавати не буду.", near:"Схоже на:", ord:"Або Карло намалює його вручну:", ordb:"Замовити «{q}»", ordn:"Новий проєкт: {q}",
    knob:"Джойстик: ведіть по лінії, стрілки теж працюють", prev:"Назад", next:"Вперед", no3d:"На цьому пристрої немає 3D — картинки немає, але модель справжня.",
    all:"Усі конструктори", opened:"Відкрито в конструкторі нижче", ai:"Запитати ШІ Карло — працює на вашому пристрої (завантаження один раз ≈ {mb} МБ)", aiw:"Карло думає… {p}", aif:"ШІ тут не запустився.", aiby:"ШІ",
    alt:"Варіант {i}: {n}", kinds:"Види", like:"Ще такі: {k} →", alls:"Це всі варіанти цього виду — оберіть один або інший вид.", anyl:"Карло пропонує «{q}»: 10 варіантів з вашим написом:"}
};
/* family and «for what» names for the «understood» line and the chips */
const FN = {
  gears:["Gears", "Hammaspyörät", "Шестерёнки", "Шестірні"], orb:["3D ball shapes", "3D-pallomuodot", "Объёмные шары", "Об'ємні кулі"], park:["Mechanical park", "Mekaaninen puisto", "Механический парк", "Механічний парк"], blaster:["Rubber-band shooters", "Kuminauhapyssyt", "Оружие-резинкострелы", "Зброя-резинкостріли"], room:["Corner rooms", "Nurkkahuoneet", "Комнаты-уголки", "Кімнати-куточки"], ship:["Ships", "Laivat", "Корабли", "Кораблі"], tank:["Tanks", "Panssarivaunut", "Танки", "Танки"], keyholder:["Key holder", "Avainteline", "Ключница", "Ключниця"], frame:["Photo frame", "Valokuvakehys", "Фоторамка", "Фоторамка"], puzzle:["Puzzle", "Palapeli", "Пазл", "Пазл"], box:["Box", "Rasia", "Коробочка", "Коробочка"], chest:["Chest of drawers", "Lipasto", "Комод", "Комод"], caddy:["Desk organiser", "Järjestelijä", "Органайзер", "Органайзер"],
  stand:["Stand", "Teline", "Подставка", "Підставка"], shelf:["Shelf", "Hylly", "Полка", "Полиця"], feeder:["Bird feeder", "Lintulauta", "Кормушка", "Годівниця"],
  tray:["Plate / tray", "Lautanen / tarjotin", "Тарелка / поднос", "Тарілка / піднос"], figure:["Figure", "Hahmo", "Фигурка", "Фігурка"], theme:["Ideas on the theme", "Ideoita aiheesta", "Идеи на тему", "Ідеї на тему"],
  house:["Little house", "Talo", "Домик", "Будиночок"], car:["Car", "Auto", "Машина", "Машина"], moto:["Motorcycle", "Moottoripyörä", "Мотоцикл", "Мотоцикл"],
  bike:["Bicycle", "Polkupyörä", "Велосипед", "Велосипед"], plane:["Airplane", "Lentokone", "Самолёт", "Літак"], dino:["Dinosaur", "Dinosaurus", "Динозавр", "Динозавр"],
  tree:["Christmas tree", "Joulukuusi", "Ёлка", "Ялинка"], lamp:["Night light", "Yövalo", "Ночник", "Нічник"]
};
const ON = {tea:["for tea", "teelle", "для чая", "для чаю"], jewel:["for jewellery", "koruille", "для украшений", "для прикрас"], pencil:["for pencils", "kynille", "для карандашей", "для олівців"],
  spice:["for spices", "mausteille", "для специй", "для спецій"], phone:["for a phone", "puhelimelle", "для телефона", "для телефона"], tablet:["for a tablet", "tabletille", "для планшета", "для планшета"],
  book:["for a book", "kirjalle", "для книги", "для книги"], plate:["for a plate", "lautaselle", "для тарелки", "для тарілки"], photo:["for a photo", "kuvalle", "для фото", "для фото"],
  remote:["for remotes", "kaukosäätimille", "для пультов", "для пультів"], cards:["for cards", "korteille", "для карт", "для карт"], cutlery:["for cutlery", "aterimille", "для приборов", "для приборів"],
  cosmetics:["for cosmetics", "kosmetiikalle", "для косметики", "для косметики"], bird:["for birds", "linnuille", "для птиц", "для птахів"], cup:["for a cup", "mukille", "под кружку", "під кружку"],
  keys:["for keys", "avaimille", "для ключей", "для ключів"], money:["for money", "rahoille", "для денег", "для грошей"], sew:["for sewing", "ompelutarvikkeille", "для рукоделия", "для рукоділля"]};
const li = () => ["en", "fi", "ru", "uk"].indexOf(L());
const tx = k => (TX[L()] || TX.en)[k];
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");
const loc = o => o ? (o[L()] || o.en || "") : "";

/* ---------- markup ---------- */
host.classList.add("ds");
host.innerHTML = `<div class="ds-hd"><h2 class="ds-t"></h2><p class="ds-s"></p></div>
  <form class="ss-f ds-f" role="search" novalidate>
  <label class="ss-l" for="dsQ"></label>
  <div class="ss-box"><svg class="ss-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>
    <input id="dsQ" type="search" name="q" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="160">
    <button type="button" class="ss-x" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button type="submit" class="ds-go"></button></div></form>
  <div class="ss-try ds-try"></div>
  <p class="ds-msg" aria-live="polite"></p>
  <div class="ds-res" hidden>
    <nav class="ds-path" hidden><button type="button" class="ds-back"><span aria-hidden="true">←</span> <span></span></button><ol></ol></nav>
    <div class="ds-dirs" role="group" hidden></div>
    <div class="ds-view"><div class="ds-track" tabindex="-1"></div></div>
    <div class="ds-joy sj"><div class="sj-rail"><div class="sj-notches" aria-hidden="true"></div><button type="button" class="sj-knob" role="slider" aria-valuemin="1"></button></div></div>
    <div class="ds-acts"><button type="button" class="btn pri ds-pick"><span></span><span class="ar"></span></button><button type="button" class="btn ds-make" hidden><span></span></button><button type="button" class="lnk ds-more"></button><button type="button" class="btn ds-aigo" hidden></button></div>
    <p class="ss-ord ds-ord" hidden></p>
  </div>
  <div class="ds-none" hidden></div>`;
const inp = $("#dsQ"), xb = $(".ss-x"), res = $(".ds-res"), track = $(".ds-track"), msg = $(".ds-msg"), none = $(".ds-none");
const rail = $(".sj-rail"), knob = $(".sj-knob"), notches = $(".sj-notches"), joy = $(".ds-joy");
const make = document.getElementById("make"), works = document.getElementById("works");

/* the studio page around the search: the students' block waits elsewhere; the builder shows when something is opened */
const cab = document.getElementById("cab"); if(cab) cab.hidden = true;
const showMake = on => { if(make) make.classList.toggle("ds-off", !on); };
if(!/make=|kit=/.test(location.hash)) showMake(false);   /* #kit=…: an exact model from «Проверка конструкторов» (studio.js) */
document.addEventListener("click", e => { if(e.target.closest("#stWorks [data-open]")) showMake(true); }, true);
if(works){ const wl = document.getElementById("stWorks"), upd = () => { works.hidden = !wl.children.length; }; upd(); new MutationObserver(upd).observe(wl, {childList:true}); }

/* ---------- state ---------- */
let I = null, V = [], cur = 0, page = 0, run = 0, dir = "";

/* ---------- Karlo's AI designer (Karlo Core /api/design, core/design.mjs): real pictures of ten different concepts ----------
   Levels: «dir» ten ways to make the thing → «var» ten versions of the chosen way → «ref» ten refinements of the chosen
   version (again and again). Back goes one level up; the path lives in this tab (sessionStorage). «Create my own» opens the
   editor with the nearest real plywood model (the AI picture is the idea, never the cut file). No core, busy or an error →
   the workshop's own ten models, as before. */
const CORE = ((window.KD_CORES || [])[0] || "").replace(/\/+$/, "");
const AIKEY = "kd_ai_path";
let A = null, aiHold = false;                 /* {q, lang, brief, stack:[{level, dir, base, page, ideas, seen}]} */
let readRun = 0;
const PIC = new Map();        /* concept id → {src, weak} — pictures already fetched in this tab */
const top = () => A && A.stack[A.stack.length - 1];
const aiSave = () => { try{ if(A) sessionStorage.setItem(AIKEY, JSON.stringify(A)); else sessionStorage.removeItem(AIKEY); }catch(e){} };
const aiRestore = q => { try{ const a = JSON.parse(sessionStorage.getItem(AIKEY) || "null"); return a && a.q === q && a.lang === L() && a.stack && a.stack.length && a.stack.every(s => !s.ideas || s.ideas.every(Boolean)) ? a : null; }catch(e){ return null; } };
async function aiStart(q, r, my){
  if(!CORE) return false;
  A = aiRestore(q) || {q, lang:L(), stack:[{level:"dir", page:0, seen:[]}]};
  return aiLoad(my, r);
}
/* the answer streams: a line per role result — the brief, then each concept the moment its inventor finishes */
async function aiLoad(my, r){
  const t = top();
  if(t.ideas && t.ideas.length){ aiShow(my); return true; }
  const ask = window.KDAsk ? KDAsk.parse(A.q) : {keep:[], n:0, type:""}, nn = ask.n || 10;
  host.classList.add("ai-wait");
  t.ideas = Array(t.level === "dir" ? nn : 10).fill(null);
  /* the workshop's own ten stay on screen (and can be chosen) until the first idea of the AI arrives */
  const hold = !!(V && V.length && !V[0].idea && track.children.length);
  let shown = !hold; aiHold = hold; if(!hold) aiShow(my, true);
  const place = () => { if(!shown && my === run){ shown = true; aiHold = false; aiShow(my, true); } };
  let got = 0, err = "", done = false;
  /* a real time report: what is happening, seconds passed, seconds left (from this device's past searches) */
  const t0 = Date.now(), avg = (() => { try{ return +localStorage.getItem("kd_ai_sec") || 0; }catch(e){ return 0; } })();
  let stage = "think", wrote = 0;
  const clock = () => { if(my !== run){ clearInterval(tk); return; } const sec = Math.round((Date.now() - t0) / 1000), left = avg ? Math.max(1, Math.round(avg * (1 - got / 10) - (got ? 0 : sec))) : 0;
    msg.textContent = (got ? fill(tx("tideas"), {n:got}) : wrote ? fill(tx("twrite"), {n:wrote}) : tx(stage)) + " · " + fill(tx("tsec"), {s:sec}) + (avg && got < 10 ? " · " + fill(tx("tleft"), {s:left}) : ""); };
  const tk = setInterval(clock, 1000); clock();
  const body = {q:A.q, lang:A.lang, level:t.level, dir:t.dir, base:t.base, brief:A.brief, page:t.page, seen:t.seen, keep:ask.keep, n:nn, type:ask.type};
  const pull = async extra => { try{
    const res = await fetch(CORE + "/api/design/ideas", {method:"POST", headers:{"content-type":"application/json", accept:"application/x-ndjson"}, signal:AbortSignal.timeout(100000),
      body:JSON.stringify(Object.assign({}, body, extra))});
    if(!res.ok){ err = res.status === 429 ? "busy" : "aierr"; }
    else if(/json/.test(res.headers.get("content-type") || "") && !/ndjson/.test(res.headers.get("content-type"))){     /* an older core: one JSON */
      const j = await res.json().catch(() => null);
      if(j && j.ideas){ j.ideas.slice(0, t.ideas.length).forEach((x, i) => { if(my === run){ t.ideas[i] = x; place(); aiFill(i, my); } }); got = j.ideas.length; done = true; } else err = "aierr";
    } else {
      const rd = res.body.getReader(), dec = new TextDecoder(); let buf = "";
      for(;;){
        const {value, done:end} = await rd.read(); if(value) buf += dec.decode(value, {stream:true});
        let k; while((k = buf.indexOf("\n")) >= 0){
          const line = buf.slice(0, k).trim(); buf = buf.slice(k + 1); if(!line) continue;
          let o; try{ o = JSON.parse(line); }catch(e){ continue; }
          if(my !== run){ rd.cancel().catch(() => {}); return true; }
          if(o.t === "brief"){ if(t.level === "dir"){ A.brief = o.brief; silOf(A); } }
          else if(o.t === "idea" && o.i >= 0 && o.i < t.ideas.length){ t.ideas[o.i] = o.idea; got++; place(); clock(); aiFill(o.i, my); }
          else if(o.t === "done") done = true;
          else if(o.t === "error") err = o.error === "busy" ? "busy" : "aierr";
        }
        if(end) break;
      }
      if(!done && !err) err = "aierr";
    }
  }catch(e){ err = "aierr"; } };
  await pull({});
  /* Karlo's own AI has spent today's free allowance: the reserve brain — this browser asks a free AI with Karlo's prompt,
     the workshop server checks every idea (no glue, metal, paint…) and remembers them */
  if(got === 0 && err === "busy" && my === run){
    err = ""; done = false; stage = "tfree"; clock();
    try{ const ans = await freeBrain(body, () => my === run, n => { if(n !== wrote){ wrote = n; clock(); } }); if(my !== run) return true; await pull({free:ans}); }catch(e){ err = "busy"; }
  }
  host.classList.remove("ai-wait"); clearInterval(tk); aiHold = false;
  if(my !== run) return true;
  if(!shown && got >= Math.min(3, t.ideas.length)) place();
  const took = Math.round((Date.now() - t0) / 1000);
  if(got >= Math.min(3, t.ideas.length)) try{ localStorage.setItem("kd_ai_sec", String(avg ? Math.round(avg * .6 + took * .4) : took)); }catch(e){}
  const need = Math.min(3, t.ideas.length);
  if(got < need){
    t.ideas = null;
    if(!shown && !t.prev && A.stack.length < 2){ A = null; aiSave(); return false; }      /* the caller puts the workshop's ten back */
    if(t.prev){ Object.assign(t, t.prev, {prev:null}); aiSave(); aiShow(my, true); msg.textContent = tx(err || "aierr"); return true; }   /* «10 more» failed: keep the ten we had */
    if(A.stack.length > 1){ A.stack.pop(); aiSave(); aiShow(my, true); msg.textContent = tx(err || "aierr"); return true; }
    A = null; aiSave(); const rr = await r; if(my !== run) return true;
    if(rr && !rr.local){ show(rr, my); msg.textContent = tx(err || "aierr"); return true; }      /* never an empty page: the workshop's own ten */
    if(rr){ show(rr, my); msg.textContent = tx(err || "aierr") + " " + msg.textContent; } return !!rr;
  }
  t.ideas = t.ideas.filter(Boolean); t.prev = null; aiSave();
  msg.textContent = (err ? tx("aipart") + " " : "") + fill(tx("tdone"), {s:took});
  if(t.ideas.length !== nn && t.level === "dir" || t.level !== "dir" && t.ideas.length !== 10) aiShow(my, true);       /* drop the slots whose inventor gave up */
  return true;
}
async function freeBrain(body, alive, prog){
  const p = await (await fetch(CORE + "/api/design/ideas", {method:"POST", headers:{"content-type":"application/json", accept:"application/json"}, body:JSON.stringify(Object.assign({}, body, {mode:"prompt"}))})).json();
  if(!p || !p.sys) throw new Error("no prompt");
  const end = Date.now() + 150000;
  /* the fast model first; the answer streams, so the page counts the ideas as they are written and gives up on a silent line */
  for(const model of ["openai-fast", "openai-fast", "openai", "mistral"]){
    if(!alive() || Date.now() > end) break;
    const ac = new AbortController(); let quiet = setTimeout(() => ac.abort(), 30000);
    const r = await fetch("https://text.pollinations.ai/openai", {method:"POST", headers:{"content-type":"application/json"}, signal:ac.signal,
      body:JSON.stringify({model, messages:[{role:"system", content:p.sys}, {role:"user", content:p.user}], max_tokens:p.max || 7000, temperature:.8, stream:true,
        response_format:{type:"json_object"}, private:true, referrer:"karloworld.com", seed:(Math.random() * 1e9) | 0})}).catch(() => null);
    if(r && r.ok){
      let c = "";
      try{
        if(/event-stream/.test(r.headers.get("content-type") || "")){
          const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "";
          for(;;){
            const {value, done} = await rd.read(); if(done) break;
            clearTimeout(quiet); quiet = setTimeout(() => ac.abort(), 30000);
            if(!alive() || Date.now() > end){ rd.cancel().catch(() => {}); break; }
            buf += dec.decode(value, {stream:true}); let k;
            while((k = buf.indexOf("\n")) >= 0){ const line = buf.slice(0, k).trim(); buf = buf.slice(k + 1);
              if(!line.startsWith("data:")) continue; const d = line.slice(5).trim(); if(d === "[DONE]") continue;
              try{ const o = JSON.parse(d), x = o.choices && o.choices[0] && o.choices[0].delta; if(x && x.content) c += x.content; }catch(e){} }
            if(prog) prog((c.match(/"method"\s*:/g) || []).length);
          }
        } else { const d = await r.json(), m = d && d.choices && d.choices[0] && d.choices[0].message; c = String(m && m.content || ""); }
      }catch(e){}
      clearTimeout(quiet);
      const a = c.indexOf("{"), b = c.lastIndexOf("}"); if(a >= 0 && b > a){ try{ return JSON.parse(c.slice(a, b + 1)); }catch(e){} }
      continue;
    }
    clearTimeout(quiet);
    const tt = r ? await r.text().catch(() => "") : "", w = /retry after (\d+)/i.exec(tt);
    if(r && /a day/i.test(tt)) break;                        /* this visitor's free replies for today are used up */
    if(!r) continue;
    await new Promise(res => setTimeout(res, Math.min(50, w ? +w[1] + 1 : 3) * 1000));
  }
  throw new Error("free brain: no answer");
}
function aiChrome(){
  const t = top(), nav = $(".ds-path"); nav.hidden = !A;
  if(!A) return;
  $(".ds-back").hidden = A.stack.length < 2;
  const lv = {dir:tx("lvdir"), var:tx("lvvar"), ref:tx("lvref")};
  $("ol", nav).innerHTML = [`<li>${esc(A.q)}</li>`].concat(A.stack.slice(1).map(x => `<li>${esc((x.dir || x.base || {}).title || "")}</li>`)).join("")
    + `<li class="on">${esc(lv[t.level])}</li>`;
  $(".ds-pick span").textContent = t.level === "dir" ? tx("pdir") : tx("pvar");
  $(".ds-make").hidden = t.level === "dir";
}
const aiEntry = x => x ? {ai:true, idea:x, name:{[L()]:x.title, en:x.title}, specs:[], key:"ai:" + x.id} : {ai:true, idea:null, wait:true, name:{}, specs:[], key:""};
function aiSlide(x, i, on){
  if(!x) return `<figure class="ds-slide ds-ai ds-wait${on ? " on" : ""}" data-i="${i}"><div class="ds-ph"><span class="ds-think" aria-hidden="true"><i></i><i></i><i></i></span></div>
    <figcaption><i>${String(i + 1).padStart(2, "0")} <s>/ ${String(N()).padStart(2, "0")}</s></i><b>${esc(fill(tx("slot"), {i:i + 1}))}</b></figcaption></figure>`;
  return `<figure class="ds-slide ds-ai${on ? " on" : ""}" data-i="${i}">
    <div class="ds-ph"><img alt="${esc(fill(tx("aialt"), {i:i + 1, n:x.title}))}" hidden decoding="async"></div>
    <figcaption><i>${String(i + 1).padStart(2, "0")} <s>/ ${String(N()).padStart(2, "0")}</s></i><b>${esc(x.title)}</b><span>${esc(x.desc || "")}</span>${x.how ? `<span class="ds-how">${esc(x.how)}</span>` : ""}
    ${(x.features || []).length ? `<ul class="ds-feat">${x.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}${aiCard(x)}</figcaption></figure>`;
}
/* the full idea card (owner's brief): recognisable details, story, audience, assembly, versions, colours, safety, trademark */
function aiCard(x){
  const row = (k, v) => v ? `<div class="ds-cr"><dt>${esc(tx(k))}</dt><dd>${v}</dd></div>` : "";
  const ask = window.KDAsk && A ? KDAsk.parse(A.q) : {ip:false};
  const ip = x.ip || (ask.ip ? tx("ipd") : "");
  const vars = (x.variants || []).map(v => `${esc(v.name)}: ${v.parts ? "≈ " + v.parts + " " + esc(tx("c_parts")) : ""}${v.size && v.size.length ? " · ≈ " + v.size.join("×") + " мм" : ""}${v.difficulty ? " · " + esc(tx("c_diff")) + " " + v.difficulty + "/5" : ""}`).join("<br>");
  const paints = (x.paints || []).map(p => `<span class="ds-pt">${p.colors.map(c => `<i style="background:${c}"></i>`).join("")}${esc(p.name)}</span>`).join("");
  const body = (x.sig || []).length ? `<ul class="ds-sig">${x.sig.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : "";
  const more = [row("c_story", esc(x.story || "")), row("c_aud", esc(x.audience || "")), row("c_asm", esc(x.method2 || "")), row("c_func", (x.func || []).map(esc).join(", ")),
    row("c_var", vars), x.split ? row("c_var", esc(tx("c_split"))) : "", row("c_paint", paints), row("c_safe", esc(x.safety || "")), row("c_ip", esc(ip))].join("");
  if(!body && !more) return "";
  const ty = x.type && tx("ty_" + x.type) !== "ty_" + x.type ? `<em class="ds-ty">${esc(tx("ty_" + x.type))}</em>` : "";
  return `<div class="ds-card">${ty}${body ? `<b class="ds-ch">${esc(tx("c_sig"))}</b>${body}` : ""}${more ? `<details class="ds-det"><summary>${esc(tx("c_more"))}</summary><dl>${more}</dl></details>` : ""}${ip && !x.ip ? "" : ""}</div>`;
}
/* the AI did not answer and the workshop has no real model for these words: say so and offer to try again */
function aiNo(){
  V = []; track.innerHTML = ""; notches.innerHTML = ""; res.hidden = true; none.hidden = true;
  msg.textContent = tx("aino"); const ag = $(".ds-aigo"); ag.hidden = false; ag.textContent = tx("aiagain");
}
function aiShow(my, keepMsg){
  $(".ds-aigo").hidden = true;
  const t = top(); dir = "";
  I = I || {q:A.q};
  V = t.ideas.map(aiEntry);
  none.hidden = true; res.hidden = false; $(".ds-dirs").hidden = true; $(".ds-ord").hidden = true;
  if(!keepMsg) msg.textContent = "";
  cur = 0;
  track.innerHTML = V.map((v, i) => aiSlide(v.idea, i, !i)).join("");
  notches.innerHTML = V.map((v, i) => `<i style="left:${pos(i) * 100}%"></i>`).join("");
  knob.setAttribute("aria-valuemax", N());
  aiChrome(); mark(); requestAnimationFrame(() => to(0, true));
  if(!calm()){ res.classList.remove("in"); void res.offsetWidth; res.classList.add("in"); }
  V.forEach((v, i) => { if(v.idea) aiPaint(i, my); });
}
/* one concept arrived: its slide gets the words now and the picture as soon as it is drawn */
function aiFill(i, my){
  if(my !== run || !track.children[i]) return;
  const x = top().ideas[i]; V[i] = aiEntry(x);
  const tmp = document.createElement("div"); tmp.innerHTML = aiSlide(x, i, i === cur);
  track.replaceChild(tmp.firstElementChild, track.children[i]);
  aiPaint(i, my);
}
/* the picture: ours (drawn + inspected by the core); a weak one gets an honest mark; core busy → the same prompt at
   Pollinations (free, no key, not inspected); else the workshop's own render */
async function aiPaint(i, my){
  const fig = track.children[i], x = V[i] && V[i].idea; if(!fig || !x) return;
  const img = $("img", fig), ph = $(".ds-ph", fig);
  const put = (src, weak) => { if(my !== run) return; img.onload = () => { img.hidden = false; ph.classList.add("on"); }; img.src = src;
    if(weak){ ph.classList.add("weak"); ph.dataset.weak = tx("weak"); } };
  /* first: our own picture — the real kit of this idea, assembled (all slots and joints, 3 mm) */
  const own = (async () => { try{ if(!(I && I.local)) return false; await silOf(A); if(my !== run || !(window.KDR && KDR.ok)) return false; const vv = aiVersion(x, i); if(!vv) return false;
    const src = await KDR.render(vv, {w:800, h:600}); if(my !== run) return false; put(src, false); return true; }catch(e){ return false; } })();
  const inset = (src, weak) => { if(my !== run || !src) return; let k = $(".ds-ins", ph); if(!k){ k = document.createElement("button"); k.type = "button"; k.className = "ds-ins";
      k.innerHTML = `<img alt=""><span>${esc(tx("ins"))}</span>`; ph.appendChild(k);
      k.addEventListener("click", ev => { ev.stopPropagation(); ph.classList.toggle("swap"); }); }
    $("img", k).src = src; if(weak) k.classList.add("weak"); };
  if(await own){
    const c0 = PIC.get(x.id); if(c0){ inset(c0.src, c0.weak); return; }
    try{ const r = await fetch(CORE + x.img, {signal:AbortSignal.timeout(90000)});
      if(r.ok){ const qc = r.headers.get("x-karlo-qc") || "", src = URL.createObjectURL(await r.blob()), weak = /;weak$/.test(qc); PIC.set(x.id, {src, weak}); inset(src, weak); return; } }catch(e){}
    if(x.pic){ const src = await freePic(x.pic, parseInt(x.id.slice(0, 6), 16) % 100000, () => my === run); if(src){ PIC.set(x.id, {src, weak:false}); inset(src, false); } }
    return;
  }
  const c = PIC.get(x.id); if(c){ put(c.src, c.weak); return; }
  ph.classList.add("drawing");
  try{
    const r = await fetch(CORE + x.img, {signal:AbortSignal.timeout(90000)});
    if(r.ok){ const qc = r.headers.get("x-karlo-qc") || "", src = URL.createObjectURL(await r.blob()), weak = /;weak$/.test(qc);
      PIC.set(x.id, {src, weak}); ph.classList.remove("drawing"); put(src, weak); return; }
  }catch(e){}
  ph.classList.remove("drawing");
  if(my !== run) return;
  img.onerror = async () => {
    img.onerror = null;
    try{ if(!(I && I.local)) throw 0; await silOf(A); if(my !== run) return; const vv = aiVersion(x, i); if(vv && window.KDR && KDR.ok){ const src = await KDR.render(vv, {w:800, h:600}); if(my === run) put(src, false); return; } }catch(e){}
    ph.classList.add("fail"); ph.dataset.msg = tx(I && I.local ? "no3d" : "nopic");
  };
  if(!x.pic){ img.onerror(); return; }
  /* the free service draws one picture at a time per visitor and says «retry after N s» when busy: queue, wait, try again */
  ph.classList.add("drawing");
  const src = await freePic(x.pic, parseInt(x.id.slice(0, 6), 16) % 100000, () => my === run);
  ph.classList.remove("drawing");
  if(my !== run) return;
  if(src){ PIC.set(x.id, {src, weak:false}); put(src, false); } else img.onerror();
}
let PQ = Promise.resolve();
function freePic(prompt, seed, alive){
  const job = PQ.then(async () => {
    for(let k = 0; k < 4 && alive(); k++){
      try{
        const r = await fetch("https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt.slice(0, 900)) + "?width=768&height=768&model=flux&nologo=true&private=true&seed=" + seed, {signal:AbortSignal.timeout(60000)});
        if(r.ok && /^image\//.test(r.headers.get("content-type") || "")) return URL.createObjectURL(await r.blob());
        const t = r.ok ? "" : await r.text().catch(() => ""), w = /retry after (\d+)/i.exec(t);
        await new Promise(res => setTimeout(res, Math.min(30, w ? +w[1] + 1 : 8) * 1000));
      }catch(e){ return null; }                              /* unreachable: the workshop's own render at once */
    }
    return null;
  });
  PQ = job.catch(() => null);
  return job;
}
const aiTold = x => { if(CORE && x && x.id) fetch(CORE + "/api/design/pick", {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({id:x.id})}).catch(() => {}); };
function aiPick(){
  const t = top(), x = V[cur] && V[cur].idea; if(!x) return;
  tick(cur, true); aiTold(x);
  A.stack.push(t.level === "dir" ? {level:"var", dir:x, page:0, seen:[]} : {level:"ref", base:x, page:0, seen:[]});
  aiSave(); aiLoad(++run).then(() => toRes(!calm()));
}
function aiMore(){
  const t = top(); if(!t || !t.ideas || t.ideas.some(v => !v)) return;
  const seen = (t.seen || []).concat((t.ideas || []).map(x => x.title)).slice(-40);
  A.stack[A.stack.length - 1] = Object.assign({}, t, {page:(t.page || 0) + 1, seen, ideas:null, prev:{page:t.page || 0, seen:t.seen, ideas:t.ideas}});
  aiSave(); aiLoad(++run).then(() => toRes(!calm()));
}
function aiBack(){ if(!A || A.stack.length < 2) return; A.stack.pop(); aiSave(); aiShow(++run); toRes(!calm()); }
/* the construction of a concept → the nearest real model of the workshop (the editor builds its parts) */
const FIG = {layers:["figure", "layers"], stand:["figure", "stand"], cross:["figure", "duo"], ribs:["figure", "layers"], panel:["figure", "panel"],
  puzzle:["figure", "panel"], ornament:["figure", "duo"], tag:["figure", "tag"]};
const FAMOF = {lamp:"lamp", box:"box", chest:"chest", car:"car", plane:"plane", house:"house", shelf:"shelf", feeder:"feeder", tray:"tray", keys:"shelf"};
/* our own picture of the idea: the shape the AI understood (English object) → one of the workshop's silhouettes */
function silOf(a){
  if(!a || !a.brief || !window.KDSil) return Promise.resolve(null);
  const b = a.brief;
  return a.silP || (a.silP = KDSil.find(b.object || "", 3).then(r => r.length ? r : KDSil.find([b.object].concat(b.must || [], b.features || []).join(" "), 3))
    .then(r => (a.silE = r && r[0] ? r[0].e : "") || null).catch(() => null));
}
/* ten ideas → ten DIFFERENT real constructions of the requested shape (3 mm plywood, slots, tabs, dowels — the workshop's
   kits), each shown assembled; the idea's own construction first, then the next free one */
const CYC = [["figure", "stand"], ["figure", "layers"], ["figure", "duo"], ["figure", "panel"], ["tray", "round"], ["stand", "arch"], ["figure", "tag"], ["tray", "flower"], ["stand", "window"], ["tray", "heart"], ["stand", "wave"], ["tray", "hex"]];
const CONC = {layers:1, stand:0, cross:2, ribs:1, panel:3, puzzle:3, ornament:2, tag:6, plaque:4, phone:5, frame:8};
function plan(x, i){
  const ideas = (top() && top().ideas) || [], used = new Set();
  const first = c => { const b = CONC[c] !== undefined ? CONC[c] : i % CYC.length; for(let k = 0; k < CYC.length; k++){ const j = (b + k) % CYC.length; if(!used.has(j)) return j; } return b; };
  for(let j = 0; j < i && j < ideas.length; j++) if(ideas[j]) used.add(first(ideas[j].con));
  return first(x.con);
}
/* a kit family named in a text (any of the 4 languages or English): only real 3D kits, not the flat forms */
const FLATK = ["figure", "stand", "tray", "shelf", "feeder", "caddy", "gears", "keyholder", "frame"];
function kitFam(t){
  if(!t || !window.KDI || !KDI.scan || !window.STM) return null;
  const sc = KDI.scan(String(t));
  return Object.keys(sc.fam).filter(id => { const f = KDI.FAM.find(z => z.id === id); return f && f.go === "kit" && STM.KINDS[f.kind] && !FLATK.includes(f.kind); })
    .sort((a, b) => sc.fam[b] - sc.fam[a])[0] || null;
}
function aiVersion(x, i){
  const e = (A && A.silE) || (I && I.sil && I.sil[0] && I.sil[0].e), mk = (kind, p) => { const params = Object.assign(STM.defaults(kind), p);
    return {go:"kit", kind, params, name:{en:x.title, [L()]:x.title}, specs:[], key:"kit:" + kind + JSON.stringify(params)}; };
  if(!window.STM) return null;
  /* the idea is a real workshop kit (owner, Dec 16: «танк на платформе» opened a photo stand): a tank, a car, a plane… named
     by the idea's own title, by the AI's object or by the request opens THAT kit, unless the idea is plainly a flat form */
  const flat = !!FIG[x.con] || ["plaque", "phone", "frame", "tray"].includes(x.con);
  const kf = kitFam(x.title) || kitFam(A && A.brief && A.brief.object) || (!flat && I && I.go === "kit" ? kitFam(I.q || (A && A.q)) : null);
  if(kf){ const fe = KDI.FAM.find(f => f.id === kf), vs = KDV.make(Object.assign({}, I, {fam:kf, go:"kit", kind:fe.kind, obj:null, f:{}, sil:[]}), 0) || [];
    const kv = vs.filter(v => v && v.go === "kit" && v.kind === fe.kind); if(kv.length) return kv[Math.max(0, i) % kv.length]; }
  if(e && i >= 0 && STM.KINDS.figure){
    const [kind, ty] = CYC[plan(x, i)], phone = /phone|tablet|телефон|puhelin/i.test([x.eng && x.eng.function, A && A.brief && A.brief.purpose, A && A.brief && A.brief.object].join(" "));
    if(kind === "figure") return mk("figure", {type:ty, H:ty === "tag" ? 90 : 130 + (i * 23) % 90, sil:e, wood:"birch"});
    if(kind === "tray" && STM.KINDS.tray) return mk("tray", {shape:ty, W:140 + (i * 17) % 80, layers:1 + i % 2, sil:e});
    if(kind === "stand" && STM.KINDS.stand) return mk("stand", {type:phone ? "phone" : "photo", style:ty, W:phone ? 90 : 130, ang:phone ? 68 : 72, sil:e});
  }
  if(FIG[x.con] && e && STM.KINDS.figure) return mk("figure", {type:FIG[x.con][1], H:x.con === "tag" ? 150 : x.con === "ornament" ? 100 : 160, sil:e, wood:"birch"});
  if(x.con === "plaque" && e && STM.KINDS.tray) return mk("tray", {shape:"round", W:160, layers:1, sil:e});
  if(x.con === "phone" && STM.KINDS.stand) return mk("stand", {type:"phone", style:"arch", W:90, ang:68, sil:e || ""});
  if(x.con === "frame" && STM.KINDS.stand) return mk("stand", {type:"photo", style:"window", W:130, ang:72, sil:e || ""});
  const fam = FAMOF[x.con];
  if(fam){ const v = KDV.make(Object.assign({}, I, {fam, kind:fam, obj:null, f:{}}), 0); if(v && v[0]) return v[0]; }
  const v = KDV.make(I, 0); return v && v[0] || null;
}
function aiMake(){
  const x = V[cur] && V[cur].idea; if(!x) return;
  const v = aiVersion(x, cur); if(!v) return;
  aiTold(x);
  try{ sessionStorage.setItem("kd_ai_idea", JSON.stringify({q:A.q, title:x.title, desc:x.desc, how:x.how, features:x.features, con:x.con, eng:x.eng, img:CORE + x.img, id:x.id,
    path:A.stack.map(s => ({level:s.level, title:(s.dir || s.base || {}).title || ""}))})); }catch(e){}
  const keep = V[cur]; V[cur] = v; choose(true); V[cur] = keep;
  ideaCard();
  if(v.go === "kit") readPic(x, v);
}
/* READER (owner, Dec 16: «конструктор должен брать идею с картинки»): the idea's picture goes to Karlo Core's vision model,
   which picks this kit's own settings (model, wheels, gun, details, proportions) so the flat-part kit follows the picture;
   the kit is then rebuilt with them (parts, 3D, the fit check and the guide come from the same model). */
const RT = {
  ru:{wait:"🔍 Карло рассматривает картинку и строит модель по ней…", ok:"✓ Модель построена по картинке", no:"Картинку сейчас не прочитать — показана похожая модель мастерской. Настрой её ползунками.", set:"настроек"},
  uk:{wait:"🔍 Карло роздивляється малюнок і будує модель за ним…", ok:"✓ Модель побудована за малюнком", no:"Малюнок зараз не прочитати — показана схожа модель майстерні. Налаштуй її повзунками.", set:"налаштувань"},
  en:{wait:"🔍 Karlo is looking at the picture and building the model from it…", ok:"✓ The model is built from the picture", no:"The picture cannot be read right now — a similar workshop model is shown. Adjust it with the sliders.", set:"settings"},
  fi:{wait:"🔍 Karlo katsoo kuvaa ja rakentaa mallin sen mukaan…", ok:"✓ Malli on rakennettu kuvan mukaan", no:"Kuvaa ei voi nyt lukea — näytetään samankaltainen pajan malli. Säädä sitä liukusäätimillä.", set:"asetusta"}
};
const RSKIP = new Set(["L", "ply", "text", "wood", "wheel"]);
function readFields(kind){
  const K = STM.KINDS[kind] || {}, live = (STM.LIVE && STM.LIVE[kind]) || {}, D = (window.STUDIO_DICT && STUDIO_DICT.en) || {}, out = {};
  Object.keys(K).forEach(f => {
    const d = K[f]; if(RSKIP.has(f) || f in live || !Array.isArray(d)) return;
    const label = D["o_" + kind + "_" + f] || D["o_" + f] || f;
    if(typeof d[0] === "string"){ if(d.length < 2) return; out[f] = {label, v:d.slice(0, 16)}; if(f === "type") out[f].names = d.slice(0, 16).map(x => D["ty_" + kind + "_" + x] || D["ty_" + x] || x); }
    else if(d.length >= 2) out[f] = {label, r:[d[0], d[1], d[3] || 1]};
  });
  return out;
}
const small = async src => {      /* the picture as a small JPEG data URL (≤ 640 px) for the reader */
  const bl = await (await fetch(src)).blob(), bm = await createImageBitmap(bl), k = Math.min(1, 640 / Math.max(bm.width, bm.height));
  const c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .82);
};
function readNote(st, seen){
  let d = null; try{ d = JSON.parse(sessionStorage.getItem("kd_ai_idea") || "null"); }catch(e){}
  if(!d) return; d.read = {st, seen:seen || ""}; try{ sessionStorage.setItem("kd_ai_idea", JSON.stringify(d)); }catch(e){} ideaCard();
}
async function readPic(x, v){
  const kind = v.kind, fields = readFields(kind); if(!CORE || !Object.keys(fields).length) return;
  const my = ++readRun; readNote("wait");
  const body = {kind, lang:L(), object:(A && A.brief && A.brief.object) || kind, fields}, id = /^[0-9a-f]{24}$/.test(x.id || "") ? x.id : "";
  const ask = async b => { const r = await fetch(CORE + "/api/design/read", {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(b), signal:AbortSignal.timeout(60000)}); return {s:r.status, j:await r.json().catch(() => ({}))}; };
  let res = null;
  try{
    if(id) res = await ask(Object.assign({id}, body));
    if(!res || res.s === 404){   /* a picture drawn elsewhere (free reserve): wait for it to arrive in this tab, then send it */
      for(let t = 0; t < 50 && !PIC.get(x.id) && my === readRun; t++) await new Promise(r => setTimeout(r, 500));
      if(PIC.get(x.id) && my === readRun) res = await ask(Object.assign({img:await small(PIC.get(x.id).src)}, body));
    }
  }catch(e){ res = null; }
  if(my !== readRun) return;
  const p = res && res.s === 200 && res.j && res.j.params;
  if(!p || !Object.keys(p).length || !window.STUDIO || STUDIO.kind !== kind){ readNote("no"); return; }
  STUDIO.openExact(kind, Object.assign({}, v.params, p));
  readNote("ok", res.j.seen);
}
/* «Your idea» above the editor: the picture and words the child chose */
function ideaCard(){
  let c = document.getElementById("dsIdea"); const st = document.getElementById("stStage") || make; if(!st) return;
  let d = null; try{ d = JSON.parse(sessionStorage.getItem("kd_ai_idea") || "null"); }catch(e){}
  if(!d){ if(c) c.remove(); return; }
  if(!c){ c = document.createElement("aside"); c.id = "dsIdea"; c.className = "ds-idea"; st.parentNode.insertBefore(c, st); }
  const R = RT[L()] || RT.en, rd = d.read || null, pc = d.id && PIC.get(d.id);
  const note = !rd ? tx("ideanote") : rd.st === "wait" ? R.wait : rd.st === "ok" ? R.ok + (rd.seen ? ": " + rd.seen : "") : R.no;
  c.innerHTML = `<img src="${esc(pc ? pc.src : d.img)}" alt=""><div><small>${esc(tx("idea"))}</small><b>${esc(d.title)}</b><span>${esc(d.how || d.desc || "")}</span><em class="${rd ? "ds-rd ds-rd-" + rd.st : ""}">${esc(note)}</em></div>`;
}
const N = () => V.length;

function texts(){
  inp.placeholder = tx("ph"); $(".ss-l").textContent = tx("lbl"); xb.setAttribute("aria-label", tx("clr")); $(".ds-go").textContent = tx("go");
  $(".ds-try").innerHTML = `<span>${esc(tx("try"))}</span>` + tx("ex").map(q => `<button type="button" class="ss-chip" data-q="${esc(q)}">${esc(q)}</button>`).join("")
    + (make ? `<button type="button" class="ss-chip ds-all">${esc(tx("all"))}</button>` : "");
  $(".ds-pick span").textContent = tx("pick"); $(".ds-more").textContent = tx("more");
  knob.setAttribute("aria-label", tx("knob"));
  $(".ds-t").textContent = tx("ait"); $(".ds-s").textContent = tx("ais");
  $(".ds-back span:last-child").textContent = tx("back"); $(".ds-make span").textContent = tx("make");
  if(A) aiChrome();
}

/* ---------- search ---------- */
async function go(q, keepPage){
  q = (q || "").trim(); const my = ++run;
  { const kb = document.querySelector(".ds-kit"); if(kb) kb.remove(); }
  setUrl(q);
  if(KDI.norm(q).length < 2){ A = null; aiSave(); $(".ds-path").hidden = true; res.hidden = true; none.hidden = true; msg.textContent = ""; host.classList.remove("has"); return; }
  host.classList.add("has");
  if(!keepPage){ page = 0; dir = ""; }
  msg.textContent = tx("wait");
  const rp = (async () => {          /* the workshop's own understanding: needed for «Create my own» and as the fallback */
    if(window.KDSil && KDSil.load) await KDSil.load().catch(() => {});
    const r = await KDI.parse(q);
    if(!r.fam) Object.assign(r, {fam:"any", go:"mix"});
    /* a workshop kit (dinosaur, car…) also gets its shape, so it can be a wall picture, an engraving, a key ring… too */
    if(r.kind === "blaster") r.sil = [];          /* only our ten toys: no silhouettes of real knives and guns beside them */
    if(r.go === "kit" && !["gears", "keyholder", "frame", "orb", "blaster"].includes(r.kind) && !(r.sil || []).length && window.KDSil){ try{ const f = await KDSil.find(noMods(q), 3); if(f.length) r.sil = f; }catch(e){} }   /* never «nothing»: ten things the workshop makes now, with the request engraved */
    return Object.assign(r, {lang:L()});
  })();
  /* the workshop's own ten come at once; the AI's ten are one tap away (they take longer) */
  const r = await rp;
  if(my !== run) return;
  r.ask = window.KDAsk ? KDAsk.parse(q) : null;
  r.local = !r.ask || await KDAsk.local(r, r.ask);
  if(my !== run) return;
  A = null; aiSave();
  /* an object of the engine's archetypes (Porsche 911, a sports car, a boat…): a REAL model built from its profiles, at once */
  if(!r.local && window.KForge){ try{ const fa = await KForge.pick(q.toLowerCase().replace(/ё/g, "е")); if(my !== run) return; if(fa){ await forgeShow(r, fa, my); return; } }catch(e){} }
  /* owner: ANY request (one word, two, three) gives examples AT ONCE — the workshop's own ten never wait for the AI;
     the AI's ten ideas are the gold button under them («✨ 10 more ideas from AI») */
  show(r, my);
}
/* ---------- KForge results: real flat-part models of the requested object ---------- */
async function forgeShow(r, a, my){
  const k = await KForge.kb(), ask = r.ask || {keep:[], n:0}, label = (ask.keep || []).join(" ");
  const same = k.items.filter(x => x.group === a.group && x.id !== a.id), specs = [];
  const nm = (x, extra) => { const o = {}; ["en", "fi", "ru", "uk"].forEach(l => { o[l] = (label && x.id === a.id ? label : x.name[l]) + (extra ? " · " + extra[l] : ""); }); return o; };
  const ex = key => ({en:TX.en[key], fi:TX.fi[key], ru:TX.ru[key], uk:TX.uk[key]});
  const meth = m => m === "waffle" ? ex("fwf") : m === "body" ? ex("fbody") : ex("fsl");
  /* cars: the «body» construction (walls, doors, opening hood and trunk) when it passes every check, else the archetype's own */
  const best = x => { if(x.group !== "car" || !KForge.body) return x.method; try{ const o = KForge.build(Object.assign({}, x, {method:"body"})); return o.checks.every(c => c.pass) ? "body" : x.method; }catch(e){ return x.method; } };
  if((ask.n || 0) > 1){       /* «10 different sports cars»: every archetype of the group, then the other construction */
    const all = [a].concat(same);
    for(let i = 0; specs.length < ask.n && i < all.length * 2; i++){ const x = all[i % all.length], m0 = best(x), m = i < all.length ? m0 : m0 === "body" ? x.method : (x.method === "waffle" ? "sliceform" : "waffle");
      specs.push({x, s:Object.assign({}, x, {method:m}), name:nm(x, meth(m))}); }
  } else {                     /* one object: the archetype, the other construction, a big set, then its relatives */
    const m0 = best(a), other = m0 === "body" ? a.method : a.method === "waffle" ? "sliceform" : "waffle";
    specs.push({x:a, s:Object.assign({}, a, {method:m0}), name:nm(a, meth(m0))}, {x:a, s:Object.assign({}, a, {method:other}), name:nm(a, meth(other))},
      {x:a, s:Object.assign({}, a, {method:best(Object.assign({}, a, {size:a.size.map(v => Math.round(v * 1.35))})), size:a.size.map(v => Math.round(v * 1.35))}), name:nm(a, ex("fbig"))});
    same.slice(0, 7).forEach(x => { const m = best(x); specs.push({x, s:Object.assign({}, x, {method:m}), name:nm(x, meth(m))}); });
  }
  I = r; A = null; aiSave(); dir = "";
  V = specs.map((q, i) => { const o = KForge.build(q.s); return {go:"forge", key:"forge:" + q.x.id + ":" + q.s.method + ":" + q.s.size.join("x"), model:o.model, forge:o, arch:q.x,
    name:q.name, specs:[{en:fill(TX.en.fparts, {n:o.parts.length, s:o.sheets.length}), fi:fill(TX.fi.fparts, {n:o.parts.length, s:o.sheets.length}), ru:fill(TX.ru.fparts, {n:o.parts.length, s:o.sheets.length}), uk:fill(TX.uk.fparts, {n:o.parts.length, s:o.sheets.length})},
      {en:q.s.size.join("×") + " mm", fi:q.s.size.join("×") + " mm", ru:q.s.size.join("×") + " мм", uk:q.s.size.join("×") + " мм"}]}; });
  if(my !== run) return;
  $(".ds-path").hidden = true; $(".ds-dirs").hidden = true; $(".ds-ord").hidden = true; $(".ds-make").hidden = true;
  const ag = $(".ds-aigo"); ag.hidden = !CORE; ag.textContent = tx("aigo"); $(".ds-pick span").textContent = tx("fkit");
  none.hidden = true; res.hidden = false; cur = 0;
  msg.textContent = fill(tx("fmode"), {a:loc(a.name)});
  track.innerHTML = V.map((v, i) => `<figure class="ds-slide${i ? "" : " on"}" data-i="${i}">
    <div class="ds-ph"><img alt="${esc(fill(tx("alt"), {i:i + 1, n:loc(v.name)}))}" hidden></div>
    <figcaption><i>${String(i + 1).padStart(2, "0")} <s>/ ${String(N()).padStart(2, "0")}</s></i><b>${esc(loc(v.name))}</b><span>${v.specs.map(x => esc(loc(x))).join(" · ")}</span>
    <ul class="ds-feat">${(v.arch.features || []).slice(0, 4).map(f => `<li>${esc(f[L()] || f.ru || f.en)}</li>`).join("")}</ul></figcaption></figure>`).join("");
  notches.innerHTML = V.map((v, i) => `<i style="left:${pos(i) * 100}%"></i>`).join("");
  knob.setAttribute("aria-valuemax", N());
  mark(); requestAnimationFrame(() => to(0, true));
  paintAll(my);
}
/* «Parts for the laser»: checks, features → parts, SVG per sheet, DXF, assembly order */
function forgeOpen(v){
  let box = $(".ds-kit"); if(!box){ box = document.createElement("section"); box.className = "ds-kit"; res.appendChild(box); }
  const o = v.forge, url = (txt, type) => URL.createObjectURL(new Blob([txt], {type}));
  const base = (v.arch.id + "-" + o.spec.method).replace(/[^a-z0-9_-]/gi, "");
  const ip = I && I.ask && I.ask.ip ? `<p class="ds-kip">${esc(tx("fip"))}</p>` : "";
  box.innerHTML = `<h3>${esc(loc(v.name))}</h3>${ip}<div class="ds-kph"></div><p>${esc(tx("fasm"))}</p>
    <div class="ds-kdl">${o.sheets.map((sh, i) => `<a class="btn" download="${base}-sheet${i + 1}.svg" href="${url(o.svg(i), "image/svg+xml")}">${esc(fill(tx("fsvg"), {i:i + 1}))}</a>`).join("")}
    <a class="btn" download="${base}.dxf" href="${url(o.dxf(), "application/dxf")}">${esc(tx("fdxf"))}</a></div>
    <div class="ds-ksh">${o.sheets.map((sh, i) => `<img alt="${esc(fill(tx("fsvg"), {i:i + 1}))}" src="${url(o.svg(i), "image/svg+xml")}">`).join("")}</div>
    <h4>${esc(tx("ffeat"))}</h4><ul>${o.features.map(f => `<li>${esc(f.name[L()] || f.name.ru || f.name.en)} → № ${f.parts.slice(0, 8).join(", ")}${f.parts.length > 8 ? "…" : ""}</li>`).join("")}</ul>
    <h4>${esc(tx("fck"))}</h4><ul>${o.checks.map(c => `<li>${c.pass ? "✓" : "✗"} ${esc(/^(ru|uk)$/.test(L()) && c.ru ? c.ru : c.why)}</li>`).join("")}</ul>`;
  if(window.KPhotoUI) KPhotoUI.mount($(".ds-kph", box), o.model, loc(v.name));   /* photo of the piece from the same parts (kd-photo.js) */
  box.scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"start"});
}
async function aiGo(){
  if(!CORE || !I || !I.q) return;
  const r = I, my = ++run; sessionStorage.removeItem(AIKEY);
  if(!(await aiStart(r.q, Promise.resolve(r), my)) && my === run){ A = null; show(r, my); msg.textContent = tx("aierr") + " " + understood(r); }
  toRes(!calm());
}
function understood(r){
  if(r.fam === "any") return fill(tx("anyl"), {q:r.q});
  const f = (FN[r.fam] || [r.fam])[li()] + (r.obj && ON[r.obj] ? " · " + ON[r.obj][li()] : "") + (r.sil && r.sil.length && r.fam !== "box" ? " · " + r.sil.slice(0, 3).map(s => s.e).join(" ") : "");
  return fill(tx("got"), {f}) + (r.by === "ai" ? ` · ${tx("aiby")}` : "");
}
/* what kind of piece the words ask for: «объёмный» → 3D, «гравировка» → engraved, «панно» → wall picture, … (4 languages) */
const MODS = {vol:/объ[её]м|\b3\s?[dд]\b|игрушк|фигурк|\btoy|figur|lelu|hahmo|іграшк|об.?єм|volum/i, panel:/панно|картин|на\s+стен|\bwall|pictur|taulu|seinä/i,
  engr:/гравир|гравюр|engrav|kaiver|гравіюв/i, stand:/подставк|держател|\bstand|holder|teline|підставк|тримач/i, tag:/брел[ок]|key\s?ring|keychain|avaimenper/i};
const modOf = q => Object.keys(MODS).find(k => MODS[k].test(q || "")) || "";
const noMods = q => Object.values(MODS).reduce((a, rx) => a.replace(new RegExp("(?:" + rx.source + ")\\S*", "gi"), " "), String(q || "")).trim() || q;
function show(r, my){
  I = r; $(".ds-path").hidden = true; const ag = $(".ds-aigo"); ag.hidden = !CORE; ag.textContent = tx("aigo"); $(".ds-make").hidden = true; $(".ds-pick span").textContent = tx("pick");
  const dl = KDV.dirs ? KDV.dirs.list(r) : [];
  if(dl.length && !dir && !r.modUsed){ r.modUsed = 1; const m = modOf(r.q); if(m) dir = m; }
  /* a real workshop kit (3D dinosaur, car…) leads «All» and «3D»; the other kinds come from its shape */
  const fv = r.go === "kit" ? KDV.make(r, page) || [] : [];
  if(dl.length && fv.length && (dir === "" || dir === "vol")){ const o = KDV.dirs.make(r, dir, page).filter(x => !dir || x.dir === dir); V = [];
    for(let k = 0; V.length < 10 && k < 10; k++){ if(fv[k]) V.push(fv[k]); if(o[k] && V.length < 10 && (!dir || k % 2)) V.push(o[k]); } }
  else V = dl.length ? KDV.dirs.make(r, dir, page) : KDV.make(r, page);
  const dd = $(".ds-dirs"); dd.hidden = !dl.length;
  if(dl.length){
    dd.setAttribute("aria-label", tx("kinds"));
    dd.innerHTML = ["", ...dl].map(k => `<button type="button" class="ds-dir${k === dir ? " on" : ""}" data-dir="${k}" aria-pressed="${k === dir}">${esc(loc(KDV.dirs.name(k || "all")))}</button>`).join("");
    if(!V.length){ none.hidden = true; res.hidden = false; track.innerHTML = ""; notches.innerHTML = ""; msg.textContent = tx("alls"); return; }
  }
  if(!V.length){ nothing(r.q, Object.assign(r, {near:KDI.near(r.toks || [])})); return; }
  none.hidden = true; res.hidden = false;
  const od = $(".ds-ord"); od.hidden = r.fam !== "any";
  if(!od.hidden) od.innerHTML = `${esc(tx("ord"))} <button type="button" class="btn" data-order="studio-search" data-svc="${esc(r.q)}" data-svcl="${esc(fill(tx("ordn"), {q:r.q}))}">${esc(fill(tx("ordb"), {q:r.q}))}</button>`
    + (window.KDAI && KDAI.can() ? ` <button type="button" class="btn ds-aib">${esc(fill(tx("ai"), {mb:KDAI.mb()}))}</button><span class="ds-aiw" aria-live="polite"></span>` : "");
  msg.textContent = understood(r);
  cur = 0;
  track.innerHTML = V.map((v, i) => `<figure class="ds-slide${i ? "" : " on"}" data-i="${i}">
    <div class="ds-ph"><img alt="${esc(fill(tx("alt"), {i:i + 1, n:loc(v.name)}))}" hidden></div>
    <figcaption><i>${String(i + 1).padStart(2, "0")} <s>/ ${String(N()).padStart(2, "0")}</s></i><b>${esc(loc(v.name))}</b><span>${v.specs.map(s => esc(loc(s))).join(" · ")}</span>${v.dir && v.dir !== dir ? `<button type="button" class="ds-like" data-dir="${v.dir}">${esc(fill(tx("like"), {k:loc(KDV.dirs.name(v.dir))}))}</button>` : ""}</figcaption></figure>`).join("");
  notches.innerHTML = V.map((v, i) => `<i style="left:${pos(i) * 100}%"></i>`).join("");
  knob.setAttribute("aria-valuemax", N());
  mark(); requestAnimationFrame(() => to(0, true));
  if(!calm()){ res.classList.remove("in"); void res.offsetWidth; res.classList.add("in"); }
  paintAll(my);
}
async function paintAll(my){
  if(!window.KDR){ await new Promise(r => { document.addEventListener("kdr:ready", r, {once:true}); setTimeout(r, 4000); }); }
  /* the slide in view first, then the others in order */
  const order = V.map((v, i) => i).sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur));
  for(const i of order){
    if(my !== run) return;
    const fig = track.children[i]; if(!fig) continue;
    const img = $("img", fig), ph = $(".ds-ph", fig);
    if(!window.KDR || !KDR.ok){ ph.classList.add("fail"); ph.dataset.msg = tx("no3d"); continue; }
    try{
      const url = await KDR.render(V[i], {w:800, h:600});
      if(my !== run) return;
      img.src = url; img.hidden = false; ph.classList.add("on");
    }catch(e){ ph.classList.add("fail"); ph.dataset.msg = tx("no3d"); }
  }
}
function nothing(q, r){
  res.hidden = true; none.hidden = false; V = [];
  msg.textContent = "";
  const near = (r.near || []).filter(id => FN[id]);
  const ai = window.KDAI && KDAI.can();
  none.innerHTML = `<p class="ds-h"><b>${esc(fill(tx("none"), {q}))}</b></p>`
    + (near.length ? `<p class="ss-also"><span>${esc(tx("near"))}</span>${near.map(id => `<button type="button" class="ss-chip" data-q="${esc(FN[id][li()])}">${esc(FN[id][li()])}</button>`).join("")}</p>` : "")
    + (ai ? `<p class="ds-ai"><button type="button" class="btn ds-aib">${esc(fill(tx("ai"), {mb:KDAI.mb()}))}</button><span class="ds-aiw" aria-live="polite"></span></p>` : "")
    + `<p class="ss-ord">${esc(tx("ord"))} <button type="button" class="btn pri" data-order="studio-search" data-svc="${esc(q)}" data-svcl="${esc(fill(tx("ordn"), {q}))}">${esc(fill(tx("ordb"), {q}))}</button></p>`;
  if(ai && r.submit && KDAI.warm()) askAI(q);
}
async function askAI(q){
  const b = $(".ds-aib"), w = $(".ds-aiw"); if(!b) return;
  b.disabled = true; const my = run;
  try{
    const r = await KDAI.ask(q, p => { if(w) w.textContent = fill(tx("aiw"), {p}); });
    if(my !== run) return;
    if(r && r.fam && KDI.ready(r.fam)){ show(Object.assign(r, {q, lang:L(), by:"ai"}), my); return; }
    if(w) w.textContent = tx("aif");
  }catch(e){ if(w) w.textContent = tx("aif"); }
  b.disabled = false;
}

/* ---------- slider + joystick (like the home page services) ---------- */
const pos = i => N() > 1 ? .04 + .92 * i / (N() - 1) : .5;
let drag = false, quiet = false, qT = 0;
function knobAt(p){ const w = rail.clientWidth - knob.offsetWidth; knob.style.transform = `translateX(${(p - .04) / .92 * w}px)`; }
function mark(){
  $$(".ds-slide", track).forEach(b => b.classList.toggle("on", +b.dataset.i === cur));
  $$("i", notches).forEach((el, i) => el.classList.toggle("on", i === cur));
  knob.setAttribute("aria-valuenow", cur + 1); knob.setAttribute("aria-valuetext", V[cur] ? `${cur + 1} / ${N()} · ${loc(V[cur].name)}` : "");
  if(!drag) knobAt(pos(cur));
}
const slideX = i => { const s = track.children[i]; return s ? s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2 : 0; };
function to(i, instant){
  i = Math.max(0, Math.min(N() - 1, i)); const ch = i !== cur; cur = i; mark();
  quiet = true; clearTimeout(qT); qT = setTimeout(() => { quiet = false; }, instant ? 50 : 450);
  track.scrollTo({left:slideX(i), behavior:instant || calm() ? "auto" : "smooth"});
  if(ch) tick(i);
}
track.addEventListener("scroll", () => { if(quiet) return;
  let b = 0, bd = 1e9; for(let i = 0; i < N(); i++){ const d = Math.abs(slideX(i) - track.scrollLeft); if(d < bd){ bd = d; b = i; } }
  if(b !== cur){ cur = b; mark(); tick(b); }
}, {passive:true});
track.addEventListener("click", e => { const f = e.target.closest(".ds-slide"); if(f && +f.dataset.i !== cur) to(+f.dataset.i); });
function railAt(e){ const r = rail.getBoundingClientRect(), k = knob.offsetWidth;
  const p = Math.max(0, Math.min(1, (e.clientX - r.left - k / 2) / (r.width - k)));
  knobAt(.04 + .92 * p); const i = Math.round(p * (N() - 1)); if(i !== cur) to(i); }
rail.addEventListener("pointerdown", e => { if(N() < 2) return; e.preventDefault(); drag = true; rail.setPointerCapture(e.pointerId); joy.classList.add("drag"); railAt(e); });
rail.addEventListener("pointermove", e => { if(drag) railAt(e); });
const up = () => { if(!drag) return; drag = false; joy.classList.remove("drag"); knobAt(pos(cur)); };
rail.addEventListener("pointerup", up); rail.addEventListener("pointercancel", up);
knob.addEventListener("keydown", e => {
  const m = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key];
  if(m){ e.preventDefault(); to(cur + m); }
  else if(e.key === "Home"){ e.preventDefault(); to(0); } else if(e.key === "End"){ e.preventDefault(); to(N() - 1); }
  else if(e.key === "Enter"){ e.preventDefault(); choose(); }
});
let ac = null, hap = null;
function tick(i, big){
  try{ if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(C) ac = new C(); }
    if(ac){ if(ac.state !== "running") ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
      o.type = "triangle"; o.frequency.value = (big ? 330 : 520) * Math.pow(2, i / 12);
      g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(big ? .2 : .09, n + .005); g.gain.exponentialRampToValueAtTime(.0001, n + (big ? .35 : .08));
      o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + .4); }
  }catch(e){}
  try{ if(navigator.vibrate){ navigator.vibrate(big ? 30 : 10); return; }
    if(!matchMedia("(pointer:coarse)").matches) return;
    if(!hap){ hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
      hap.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0";
      hap.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hap); }
    hap.click();
  }catch(e){}
}

/* ---------- «Choose this one» → the editor ---------- */
const b64 = s => { const u = new TextEncoder().encode(s); let b = ""; u.forEach(c => { b += String.fromCharCode(c); }); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
function choose(direct){
  if(A && !direct && !aiHold){ aiPick(); return; }
  const v = V[cur]; if(!v) return;
  if(v.go === "forge"){ forgeOpen(v); return; }
  tick(cur, true);
  if(v.go === "box"){
    const href = "box.html#s=" + b64(JSON.stringify({s:v.state, hide:v.hide, q:inp.value.trim(), name:loc(v.name)}));
    if(KD.leave) KD.leave(href); else location.href = href;
    return;
  }
  if(!window.STUDIO) return;
  showMake(true);
  (STUDIO.openExact || STUDIO.open)(v.kind, Object.assign({}, v.params));
  history.replaceState(history.state, "", location.pathname + location.search + "#make=" + encodeURIComponent(v.kind));
  msg.textContent = understood(I) + " · " + tx("opened");
  { const st = document.getElementById("stStage") || make, hd = document.querySelector(".hdr, header"), top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 70;   /* straight to the 3D model */
    const aim = b => window.scrollTo({top:Math.max(0, st.getBoundingClientRect().top + scrollY - top - 10), behavior:b});
    aim(calm() ? "auto" : "smooth");
    /* the cards above still load and push the model down: aim again, unless the person has touched the page */
    let hand = false; const stop = () => { hand = true; }; ["wheel", "touchstart", "pointerdown", "keydown"].forEach(e => addEventListener(e, stop, {once:true, passive:true}));
    [900, 1800, 3200].forEach(ms => setTimeout(() => { if(!hand && Math.abs(st.getBoundingClientRect().top - top - 10) > 24) aim(calm() ? "auto" : "smooth"); }, ms)); }
}
$(".ds-pick").addEventListener("click", () => choose());
$(".ds-make").addEventListener("click", aiMake);
$(".ds-back").addEventListener("click", aiBack);
$(".ds-aigo").addEventListener("click", aiGo);
$(".ds-more").addEventListener("click", () => { if(A){ aiMore(); return; } page++; if(I && KDV.dirs && KDV.dirs.list(I).length){ show(Object.assign(I, {lang:L()}), ++run); toRes(!calm()); } else go(inp.value, true); });
/* a kind of thing (3D figures, wall pictures…): ten of that kind, then «10 more» of it, endlessly */
host.addEventListener("click", e => { const b = e.target.closest("[data-dir]"); if(!b || !I) return;
  dir = b.dataset.dir; page = 0; tick(0, true); show(Object.assign(I, {lang:L()}), ++run); toRes(!calm()); });

/* ---------- field, chips, URL ---------- */
function setUrl(q){
  const u = new URL(location.href);
  if(q) u.searchParams.set("q", q); else u.searchParams.delete("q");
  if(u.href !== location.href) history.replaceState(history.state, "", u);
}
inp.addEventListener("input", () => { xb.hidden = !inp.value; });
$(".ds-f").addEventListener("submit", e => { e.preventDefault(); inp.blur(); submit(inp.value); });
/* phone: the results start right under the header, so picture + joystick + «Choose» fit above the bottom dock */
function toRes(smooth, phoneOnly){
  if(res.hidden) return;
  requestAnimationFrame(() => {
    if(matchMedia("(max-width:700px)").matches){ const h = document.querySelector(".hdr, header"), top = h ? Math.max(0, h.getBoundingClientRect().bottom) : 80;
      window.scrollTo({top:Math.max(0, res.getBoundingClientRect().top + scrollY - top - 6), behavior:smooth ? "smooth" : "auto"}); }
    else if(!phoneOnly) res.scrollIntoView({behavior:smooth ? "smooth" : "auto", block:"nearest"});
  });
}
async function submit(q){
  await go(q);
  toRes(!calm());
  if(I && I.fam === "any" && window.KDAI && KDAI.can() && KDAI.warm()) askAI(q.trim());   /* the model is already in this browser: no download */
}
xb.addEventListener("click", () => { inp.value = ""; xb.hidden = true; go(""); inp.focus(); });
host.addEventListener("click", e => {
  const c = e.target.closest("[data-q]");
  if(c){ inp.value = c.dataset.q; xb.hidden = false; submit(c.dataset.q); return; }
  if(e.target.closest(".ds-all")){ showMake(true); make.scrollIntoView({behavior:calm() ? "auto" : "smooth"}); return; }
  if(e.target.closest(".ds-aib")){ askAI(inp.value.trim()); return; }
  if(e.target.closest("[data-order]")){ const v = inp.value.trim(); setTimeout(() => { const d = document.querySelector("#rq [name=desc]"); if(d && !d.value) d.value = v; }, 60); }
});
addEventListener("resize", () => { if(N()) to(cur, true); });
KD.onLang(() => { texts(); if(document.getElementById("dsIdea")) ideaCard(); if(A){ go(inp.value); return; } if(I && V.length){ const keep = cur; show(Object.assign(I, {lang:L()}), run); to(keep, true); } else if(!none.hidden) go(inp.value); });

/* ---------- start: ?q=…, old builder links #make=car&type=taxi ---------- */
texts();
const q0 = new URL(location.href).searchParams.get("q") || "";
if(q0){ inp.value = q0; xb.hidden = false; go(q0).then(() => { toRes(false, true);
  /* the page above may still settle (fonts, pictures): align again unless the person has scrolled */
  let y0 = -1; const again = () => { if(y0 < 0 || Math.abs(scrollY - y0) < 2){ toRes(false, true); requestAnimationFrame(() => requestAnimationFrame(() => { y0 = scrollY; })); } };
  requestAnimationFrame(() => requestAnimationFrame(() => { y0 = scrollY; })); [800, 2000, 4000].forEach(ms => setTimeout(again, ms)); }); }   /* a shared link: on a phone straight to the pictures */
const h = new URLSearchParams(location.hash.slice(1)), mk = h.get("make");
if(mk && window.STM && STM.KINDS[mk] && window.STUDIO){
  showMake(true);
  const K = STM.KINDS[mk], f = ["type", "style", "scene"].find(x => Array.isArray(K[x]) && K[x].includes(h.get(x)));
  if(f) STUDIO.open(mk, {[f]:h.get(f)}); else if(STUDIO.kind !== mk) STUDIO.open(mk, {});
  requestAnimationFrame(() => make.scrollIntoView());
}
window.KDS = {go, choose, get versions(){ return V; }, get cur(){ return cur; }, to};
})();
