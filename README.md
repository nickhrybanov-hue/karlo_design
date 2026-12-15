# Karlo_design

Static website of Karlo_design, a creative studio in Tampere, Finland (Production · Media Lab · Workshop).
It is plain HTML, CSS and JS, with no build step. It is served by GitHub Pages.

## Structure
- `index.html`: home page (hero with a live laser-engraving animation, three experiences, Production, Media Lab, Workshop, schedule, About, sign-up form, contacts)
- `medialab.html`: Karlo Media Lab page (concept, session steps, projects, videos, gallery, sign-up)
- `constructor.html` + `assets/js/constructor.js`: keychain builder (live preview, laser SVG, PNG preview, order form)
- `box.html` + `assets/js/box.js`: box builder (parametric finger-joint box with a hinged lid, 12 lid patterns, text, 3D preview, cutting plan, order form)
- `creator.html` + `assets/js/creator.js`: «I'm a creator» hub that links to all builders
- `assets/fonts/`: the 4 keychain fonts (Caveat, Geologica, Lora, Comfortaa; SIL Open Font License), used by opentype.js to turn text into curves
- `assets/js/vendor/opentype.min.js`: opentype.js 1.3.4 (MIT)
- `apps-script/Code.gs`: Google Apps Script that receives keychain orders
- `assets/css/site.css`: the shared design system (palette, typography, components, animations)
- `assets/js/site.js`: shared behaviour (languages EN/FI/RU/UA, menu, transitions, reveals, form → WhatsApp/SMS)
- `assets/js/home.js`, `assets/js/medialab.js`: page texts in 4 languages and page-specific scripts
- `assets/img/`: visual library (WebP + AVIF, 800 and 1600 px)

## Editing content
- **Texts:** edit the `T` dictionaries in `assets/js/home.js` / `assets/js/medialab.js`. Shared texts (menu, form, contacts) are in `assets/js/site.js`.
- **Videos (Media Lab):** add an entry to `VIDEOS` in `assets/js/medialab.js`. Use an mp4 in `video/` or a YouTube id.
- **Gallery (Media Lab):** put photos in `img/medialab/` and list their file names in `GALLERY`. The repository is public, so blur children's faces first.
- **Images:** the pictures in `assets/img/` are digital renders made for this site, not photographs. To use real photos, replace the files and keep the same names and sizes (1600×1200 and 800×600).

## Keychain builder
- Shapes, sizes and text areas (in mm) are in `SHAPES` at the top of `assets/js/constructor.js`.
- The laser file is a real-size SVG in millimetres. The cut is a red 0.1 mm line (outline + ring hole), and the engraving is a blue fill (the text, already converted to curves).
- Orders are sent to the Google Apps Script web app set in `ORDER_ENDPOINT` at the top of `assets/js/constructor.js`. While it is empty, the form offers to send the design via WhatsApp instead.

## Box builder

All sizes in mm. The box is computed from width × depth × height (outside) and plywood thickness (2 or 3 mm):
finger joints on every corner, the lid sits between the side walls, a little below their top edge, and turns on
two 5 mm tongues on the back corners (sticking out as far as the plywood is thick) in round holes in the side walls; each hole is the circle the tongue section draws when it turns. The back wall is lower
than the front so the back of the lid can swing down when it opens. The SVG holds all six parts (bottom, lid,
front, back, two identical sides — turn one over): red 0.1 mm = cut, blue = engrave, no kerf compensation.
Dividers (hinged box only): up to 6 each way, dragged in the «Inside» view or typed as compartment sizes
(at least 10 mm each). They stand on the bottom with tabs in slots and are halved into each other where they cross;
they stay 2.5 mm below the lid so it can turn.

Chest of drawers: 2 or 3 drawers that pull out to the front. Carcass = top, bottom, back, two sides (finger joints),
shelves between the drawers go through slots in the sides. Each drawer is a small open box with a half-round finger
pull and slides on two 3 mm rails (plywood strips on edge with tabs in slots of the floor below). 0.5 mm play at the
sides, 1.5 mm above and behind each drawer. The height is raised automatically if it is too low for the drawers.

Cut lines in the laser SVG are offset by half the kerf (0.1 mm) so joints and slots sit tight (`KERF` in box.js).
Orders go to the same Apps Script as keychains (shape `box`; the details are in the comment column).

## Заказы брелков: Google Apps Script (инструкция для телефона)

Скрипт принимает заказы с сайта. Он даёт каждому заказу номер (K-001, K-002…), записывает его в Google Таблицу и сохраняет SVG для лазера и PNG-превью в папку Google Drive «Karlo заказы». Вам приходит письмо с заказом и файлами, а клиенту — подтверждение с номером заказа.

1. **Откройте редактор.** В браузере телефона (Chrome или Safari) откройте **script.google.com** и войдите в тот Google-аккаунт, на который должны приходить заказы.
   - Если сайт пишет, что телефон не поддерживается, или редактор не открывается, включите полную версию сайта. В Chrome: меню **⋮** → **Версия для ПК**. В Safari: кнопка **аА** в адресной строке → **Запросить настольный веб-сайт**.
2. **Создайте проект.** Нажмите **«Новый проект»** (New project). Нажмите на название «Проект без названия» вверху и назовите его, например, **Karlo заказы**.
3. **Скопируйте код скрипта.** В другой вкладке откройте на GitHub файл `apps-script/Code.gs`: https://github.com/nickhrybanov-hue/karlo_design/blob/main/apps-script/Code.gs
   - Нажмите **Raw**, чтобы открылся чистый текст.
   - Нажмите на текст и подержите палец, затем **Выбрать всё** → **Скопировать**.
4. **Вставьте код.** Вернитесь в редактор. Выделите весь текст в файле `Code.gs` (там есть пустая функция `myFunction`), удалите его и вставьте скопированный код. Нажмите значок дискеты **💾 Сохранить**.
5. **Дайте разрешения (один раз).**
   - В выпадающем списке функций вверху выберите **setup** и нажмите **▶ Выполнить** (Run).
   - Появится окно **«Требуется разрешение»** → **Предоставить доступ** → выберите свой аккаунт.
   - Google покажет предупреждение **«Приложение не проверено»**. Это нормально для своего скрипта. Нажмите **Дополнительно** (Advanced) → **Перейти на страницу «Karlo заказы» (небезопасно)** → **Разрешить**.
   - В журнале появятся ссылки на папку и таблицу. В вашем Google Drive теперь есть папка «Karlo заказы».
6. **Опубликуйте веб-приложение.**
   - Нажмите синюю кнопку **Начать развертывание** (Deploy) → **Новое развертывание** (New deployment).
   - Нажмите на шестерёнку рядом с «Выберите тип» → **Веб-приложение** (Web app).
   - **Описание:** например, «Заказы брелков».
   - **Запуск от имени** (Execute as): **От моего имени** (Me).
   - **У кого есть доступ** (Who has access): **Все** (Anyone).
   - Нажмите **Начать развертывание** (Deploy). Если снова спросит разрешения, разрешите.
7. **Скопируйте адрес.** Скопируйте **URL веб-приложения**: он длинный и заканчивается на `/exec`. Пришлите его в чат, я вставлю его в сайт. Или вставьте сами: в константу `ORDER_ENDPOINT` в начале `assets/js/constructor.js`.
8. **Проверьте.** Откройте этот URL в браузере. Если всё работает, вы увидите `{"ok":true,"service":"Karlo_design orders"}`.

**Если вы поменяете код скрипта позже:** **Развертывание** → **Управление развертываниями** → ✏️ (карандаш) → **Версия: Новая версия** → **Развернуть**. Адрес `/exec` останется прежним.

**Оплата брелков (тестовый режим, MobilePay на личный номер):**
- цена 2 € за брелок из берёзы (материал только берёза; ореха нет с 15 декабря) (`PRICE`, `WOOD_EXTRA` в `assets/js/constructor.js` и `PRICE_KEYCHAIN`, `WOOD_EXTRA` в `Code.gs` — менять в обоих местах);
- клиент нажимает «Перейти к оплате» → видит сумму, номер MobilePay +358 41 577 8406 и номер заказа для сообщения к переводу;
- вам приходит короткое письмо «⏳ K-… — ожидает оплаты», в таблице статус «Ожидает оплаты»;
- увидели перевод в MobilePay с номером заказа → в таблице в столбце «Статус» выберите «Оплачен»;
- сразу приходит письмо «✅ ОПЛАЧЕН K-…» с полным заказом, PNG и SVG, а клиенту — «Оплата получена»;
- после обновления кода один раз запустите `setup()` — он ставит слежение за столбцом «Статус».
- Когда появится Y-tunnus, ручную отметку заменит автоматическая проверка оплаты (Stripe или Vipps MobilePay).

**Цена коробочек (материал):** детали раскладываются на листы фанеры 300 × 300 мм (поля 5 мм, зазор 5 мм, детали можно поворачивать). За каждый лист +2 € (`SHEET_EUR` в `assets/js/box.js`). Стандарт — до 280 × 280 мм по ширине и глубине; до 290 × 400 мм — спецзаказ, цена отдельно. Базовая цена работы пока не задана: сайт показывает только материал, итог подтверждается перед оплатой.

**Заявки «Заказать изделие»** (окно на главной, кнопки в разделе Production): «Быстрая связь» — имя и телефон; «Подробный заказ» — описание, размер, количество, срок и файл DXF/SVG/PDF/PNG/JPG до 10 МБ. Заявки получают номера Z-001…, попадают на лист «Заявки» в таблице «Karlo заказы», файл — в папку «Karlo заказы», вам приходит письмо «📞 Перезвонить …» или «📐 Заявка на изделие …». Если отправка не удалась, клиенту предлагается WhatsApp с готовым текстом.

**Где смотреть заказы:**
- письмо с темой «⏳ K-… — ожидает оплаты», после отметки «Оплачен» — «✅ ОПЛАЧЕН K-…»; коробочки — «Заказ коробочки K-…»;
- таблица «Karlo заказы» в папке «Karlo заказы» в Google Drive, где для каждого заказа есть колонка «Статус»;
- там же лежат файлы `K-001.svg` (для лазера) и `K-001.png` (превью).

**Ограничение Google:** бесплатный аккаунт отправляет до 100 писем в сутки. На каждый заказ брелка уходит до 4 писем: 2 при заказе и 2 при отметке «Оплачен».

## Личный кабинет, сертификаты, админка (Firebase)

Страницы: `account.html` (кабинет), `admin.html` (админка), `privacy.html` (политика конфиденциальности). Код сервера — папка `firebase/`.
Пока в `assets/js/fb-config.js` пустой `apiKey`, кабинет показывает «ещё не подключён», а сайт работает как раньше.

**Настройка (один раз, ~20 минут, с компьютера):**

1. https://console.firebase.google.com → «Добавить проект» → имя, например `karlo-design`. Google Analytics можно выключить.
2. **Тариф Blaze**: значок шестерёнки → «Usage and billing» → «Modify plan» → Blaze, привязать карту. Сразу поставить бюджет 1 € с оповещением (Google Cloud → Billing → Budgets). При наших объёмах счёт 0 €, но без Blaze функции не запускаются.
3. **Authentication** → «Начать» → Sign-in method: включить «Email/Password» и в нём «Email link (passwordless sign-in)»; включить «Google». В Settings → Authorized domains добавить `nickhrybanov-hue.github.io`.
4. **Firestore Database** → «Создать базу» → режим production, расположение `eur3 (europe)`.
5. Настройки проекта → «Ваши приложения» → значок `</>` (веб) → зарегистрировать. Скопировать `apiKey`, `authDomain`, `projectId`, `appId` в `assets/js/fb-config.js` (это не секрет). Пришли их мне — я вставлю и опубликую.
6. Выкладка правил и функций (на компьютере с Node.js 20):
   ```
   npm install -g firebase-tools
   firebase login
   cd firebase && firebase use --add   (выбрать свой проект)
   cd functions && npm install && cd ..
   firebase functions:secrets:set APPS_SECRET   (придумать длинный пароль)
   firebase functions:secrets:set IP_SALT       (ещё один длинный случайный пароль)
   firebase deploy --only firestore,functions
   ```
   При первом деплое спросит `APPS_URL` — вставить адрес веб-приложения Apps Script (тот же, что в `box.js`, `ORDER_ENDPOINT`).
7. **Apps Script**: Настройки проекта → Свойства скрипта → добавить `FN_SECRET` = тот же пароль, что `APPS_SECRET`. Затем «Развернуть → Управление развертываниями → Изменить → Новая версия». Через Apps Script идут письма с сертификатами и уведомления о заказах (Gmail, до 100 писем в день).
8. **Админ**: войти в кабинет на сайте, в Firebase → Authentication скопировать свой User UID, в Firestore создать коллекцию `admins` и документ с ID = этот UID (поле любое, например `role: owner`). После этого в кабинете появится ссылка «Админка».

**Правила:** призы 50 / 30 / 20 %, 30 дней, один сертификат — один заказ; не больше 2 активных сертификатов; 1 партия в каждую игру за 14 дней на аккаунт и на IP (IP хранится как хэш с солью и стирается через 15 дней). Всё проверяют функции `firebase/functions/index.js`; правила `firebase/firestore.rules` не дают браузеру создавать сертификаты, партии и заказы.
**Цены:** брелок считается сразу (2 €, берёза), скидка вычитается; коробку вы считаете сами — в письме и в админке видно процент скидки.
**Корзина** хранится на устройстве (файлы для лазера слишком большие для базы) и уходит с заказом.

## Игра «Змейка на троих» (game.html)

- Живая игра на трёх телефонах. Один создаёт комнату и отправляет ссылку (WhatsApp, Telegram, «Поделиться»), двое входят по ней. Игру ведёт телефон создателя, связь — через бесплатный публичный MQTT-брокер (HiveMQ, запасные — EMQX и Mosquitto), своего сервера не нужно.
- 90 секунд. Сердечко +1, золотая коробочка +3, удар −3. Приз — только если набрано не меньше 5 очков: 1 место — −50 %, 2 — −30 %, 3 — −20 % на один заказ брелка или коробочки. Один телефон — один игрок.
- Код вида `KD1-ABC123` пишется на лист «Игра» в таблице «Karlo заказы». Он сохраняется на телефоне и сам добавляется к заказу брелка или коробочки. Скрипт проверяет код: один раз, 30 дней. У брелка скидка на весь заказ считается в сумме сразу, у коробочки — пометка в письме, цену считаете вы.
- Реклама: сейчас — свои блоки (конструктор коробочек, брелоки, мастерская), меняются каждые 20 секунд. Для настоящей рекламной сети (например, Google AdSense) нужен свой домен и одобрение сети; блоки `.gm-ad` — место под неё.
- Код в браузере можно подделать, поэтому крупные призы проверяйте глазами: в листе «Игра» видно, кто с кем играл и с каким счётом.

## Коробочки: сборка, допуск, DXF, инструкция

- При заказе клиент обязательно выбирает: **«Соберу сам»** (набор вырезанных деталей + печатная инструкция) или **«В сборе»**. Выбор виден в письме первой строкой «Сборка».
- Посадка без клея: пропил лазера **0,12 мм** (xTool S1 20 Вт, пятно 0,08 × 0,06 мм; замер мастерской). Каждая линия реза смещена на половину пропила (0,06 мм) наружу у деталей и внутрь у пазов — шипы и пазы сохраняют размер и садятся туго. Константа `KERF` в `assets/js/box.js`.
- К заказу коробочки прикладываются SVG и **DXF** (мм, слой CUT — рез, слой ENGRAVE — гравировка контурами).
- Если клиент собирает сам — к письму прикладывается **инструкция по сборке** (`K-…-инструкция.html`): список деталей с номерами, советы и шаги с картинками именно его коробочки. Открыть в браузере → Печать.


## Мастерская: «Выбрать» изделие на мастер-класс

Ребёнок в studio.html выбирает изделие, жмёт «Выбрать» — изделие попадает в «Мои работы» со статусом «В процессе»,
а мастеру приходит письмо: эскиз, файлы SVG и DXF, расчёт и полный список того, что готовить, и кто сколько приносит.

- Лист фанеры: 300×300 (константы `SHEET_W`, `SHEET_H` в начале раскладки в `assets/js/studio.js`; для 300×400 поменять `SHEET_H`).
- Мастер-класс 15 €, один лист входит; каждый следующий лист 1,80 € — только с галочкой согласия родителя (`PRICE_CLASS`, `PRICE_SHEET`).
- Размер изделия: любой, пока самая большая деталь помещается на лист, а самая маленькая не меньше 4 мм (`MIN_PART`).
- В Apps Script: лист «Мастер-класс» в таблице «Karlo заказы». Статус «Выдано» убирает изделие из списка. `sendClassList()` присылает список вручную.
- **После обновления `apps-script/Code.gs` нужна новая версия развертывания**: Развернуть → Управление развертываниями → Изменить → Новая версия. До этого кнопка «Выбрать» покажет ошибку и предложит WhatsApp.
