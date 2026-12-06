/**
 * Karlo_design — приём заказов из конструкторов брелков (constructor.html) и коробочек (box.html).
 *
 * Что делает:
 *  - принимает заказ (POST, JSON в теле запроса, Content-Type text/plain);
 *  - даёт номер заказа: K-001, K-002, …;
 *  - пишет строку в Google Таблицу «Karlo заказы»;
 *  - сохраняет SVG (для лазера) и PNG (превью) в папку Google Drive «Karlo заказы»;
 *  - шлёт владельцу скрипта письмо с данными заказа, PNG и SVG во вложении;
 *  - брелок: считает сумму (2 € за штуку, ореховый шпон +4 €), ставит статус «Ожидает оплаты» и шлёт клиенту инструкцию
 *    по оплате через MobilePay (номер заказа — в сообщении к переводу);
 *  - когда вы в таблице меняете статус на «Оплачен», вам приходит полный заказ с пометкой
 *    «ОПЛАЧЕН» (PNG и SVG во вложении), а клиенту — письмо «оплата получена»;
 *  - коробочка: цена пока по договорённости, статус «Новый», письмо как раньше.
 *
 * Установка: см. README.md → «Заказы брелков: Google Apps Script».
 * Перед первой публикацией один раз запустите функцию setup() — она создаст папку и таблицу
 * и попросит разрешения на Drive, Таблицы и почту.
 */

var FOLDER_NAME = 'Karlo заказы';
var SHEET_NAME = 'Karlo заказы';
var ORDER_PREFIX = 'K-';
var SHOP_NAME = 'Karlo_design';
var SHOP_PHONE = '+358 40 583 2066';
var MOBILEPAY = '+358 41 577 8406';
var PRICE_KEYCHAIN = 2; // € за один брелок (светлая берёза)
var WOOD_EXTRA = {walnut: 4}; // ореховый шпон: всегда +4 € к обычной цене

var ST_WAIT = 'Ожидает оплаты';
var ST_PAID = 'Оплачен';
var STATUSES = [ST_WAIT, ST_PAID, 'Новый', 'В работе', 'Отправлен', 'Отменён'];

var HEADERS = ['Дата', 'Номер', 'Имя', 'Телефон', 'E-mail', 'Улица', 'Индекс', 'Город', 'Страна',
  'Количество', 'Форма', 'Шрифт', 'Дерево', 'Строка 1', 'Строка 2', 'Размер, мм', 'Комментарий',
  'Язык', 'SVG', 'PNG', 'Статус', 'Сумма, €', 'Оплачен (дата)'];
var COL_STATUS = 21, COL_SUM = 22, COL_PAIDAT = 23;

/** Запустите один раз вручную из редактора: создаёт папку и таблицу, выдаёт разрешения. */
function setup() {
  var folder = getFolder_();
  var sheet = getSheet_();
  installTrigger_(sheet.getParent());
  Logger.log('Папка: ' + folder.getUrl());
  Logger.log('Таблица: ' + sheet.getParent().getUrl());
  Logger.log('Письма о заказах будут приходить на: ' + ownerEmail_());
  Logger.log('Готово. Меняйте статус в столбце «Статус» на «' + ST_PAID + '», когда увидите перевод в MobilePay.');
}

/** Следит за таблицей: статус «Оплачен» → письмо вам (полный заказ) и клиенту. Ставится в setup(). */
function installTrigger_(ss) {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'onStatusEdit'; });
  if (!has) ScriptApp.newTrigger('onStatusEdit').forSpreadsheet(ss).onEdit().create();
}

function onStatusEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getIndex() !== 1 || e.range.getColumn() > COL_STATUS || e.range.getLastColumn() < COL_STATUS) return;
  for (var r = e.range.getRow(); r <= e.range.getLastRow(); r++) {
    if (r < 2) continue;
    var row = sh.getRange(r, 1, 1, HEADERS.length).getValues()[0];
    if (String(row[COL_STATUS - 1]).trim() !== ST_PAID || row[COL_PAIDAT - 1]) continue;
    sh.getRange(r, COL_PAIDAT).setValue(new Date());
    var o = rowOrder_(row);
    try { mailOwnerPaid_(o); } catch (err) { Logger.log('Письмо «оплачен» не ушло: ' + err); }
    try { mailClientPaid_(o); } catch (err) { Logger.log('Письмо клиенту не ушло: ' + err); }
  }
}

function rowOrder_(row) {
  var k = ['date', 'num', 'name', 'phone', 'email', 'street', 'zip', 'city', 'country', 'qty', 'shape_name',
    'font_name', 'wood_name', 'line1', 'line2', 'size_mm', 'comment', 'lang', 'svgUrl', 'pngUrl', 'status', 'sum'];
  var o = {};
  k.forEach(function (n, i) { o[n] = row[i] === undefined ? '' : String(row[i]); });
  return o;
}

function fileFromUrl_(url) {
  var m = /[-\w]{25,}/.exec(url || '');
  try { return m ? DriveApp.getFileById(m[0]) : null; } catch (e) { return null; }
}

/** Открыв адрес веб-приложения в браузере, вы увидите {"ok":true,...} — значит, всё работает. */
function doGet() {
  return json_({ok: true, service: 'Karlo_design orders'});
}

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // ловушка для спам-ботов: человек это поле не видит и не заполняет
    if (d.website) return json_({ok: true, order: ''});
    if (d.kind === 'request') return json_(request_(d));
    if (d.kind === 'game') return json_(gameCode_(d));

    var problem = validate_(d);
    if (problem) return json_({ok: false, error: problem});

    var isBox = d.shape === 'box';
    var unit = PRICE_KEYCHAIN + (WOOD_EXTRA[d.wood] || 0);
    var amount = isBox ? '' : unit * (Number(d.qty) || 1);
    var num = nextNumber_();
    // промокод из игры: проверяем по листу «Игра», он действует один раз и 30 дней
    var promo = d.promo ? usePromo_(d.promo, num) : null;
    if (promo) {
      var note = 'Промокод ' + promo.code + ': ' + (promo.ok ? (promo.pct === 100 ? 'бесплатно' : '−' + promo.pct + ' %') +
        ' (' + promo.place + ' место, ' + promo.name + ')' : 'НЕ ПРИНЯТ — ' + promo.why);
      d.comment = (d.comment ? d.comment + '\n' : '') + note;
      // брелок: скидка на один брелок сразу в сумме; коробочка — цену вы считаете сами
      if (promo.ok && !isBox) amount = Math.max(0, Math.round((amount - unit * promo.pct / 100) * 100) / 100);
    }
    var status = isBox || amount === 0 ? 'Новый' : ST_WAIT;
    var folder = getFolder_();

    var svgFile = folder.createFile(Utilities.newBlob(d.svg, 'image/svg+xml', num + '.svg'));
    var pngBlob = Utilities.newBlob(Utilities.base64Decode(d.png.split(',')[1]), 'image/png', num + '.png');
    var pngFile = folder.createFile(pngBlob);
    // коробочка: DXF для xTool и, если клиент собирает сам, инструкция по сборке (HTML — открыть и напечатать)
    var extra = [];
    if (isBox && typeof d.dxf === 'string' && d.dxf.indexOf('ENTITIES') > 0 && d.dxf.length < 6000000)
      extra.push(folder.createFile(Utilities.newBlob(d.dxf, 'application/dxf', num + '.dxf')));
    if (isBox && typeof d.instr === 'string' && d.instr.indexOf('<html') >= 0 && d.instr.length < 12000000)
      extra.push(folder.createFile(Utilities.newBlob(d.instr.replace('{{NUM}}', num).replace('{{PNG}}', d.png),
        'text/html', num + '-инструкция.html')));

    getSheet_().appendRow([
      new Date(), num, t_(d.name), t_(d.phone), t_(d.email), t_(d.street), t_(d.zip), t_(d.city), t_(d.country),
      Number(d.qty) || 1, t_(d.shape_name || d.shape), t_(d.font_name || d.font), t_(d.wood_name || d.wood),
      t_(d.line1), t_(d.line2), t_(d.size_mm), t_(d.comment), t_(d.lang), svgFile.getUrl(), pngFile.getUrl(), status,
      amount, ''
    ]);

    if (isBox || amount === 0) mailOwner_(d, num, pngBlob, svgFile.getBlob(), svgFile.getUrl(), pngFile.getUrl(), extra);
    else mailOwnerWaiting_(d, num, amount);
    try { mailClient_(d, num, pngBlob, amount); } catch (err) { Logger.log('Письмо клиенту не ушло: ' + err); }

    return json_({ok: true, order: num, amount: amount});
  } catch (err) {
    Logger.log(err && err.stack || err);
    return json_({ok: false, error: 'server'});
  }
}

/* ---------------- «Заказать изделие»: быстрая связь или подробная заявка ---------------- */

var REQ_HEADERS = ['Дата', 'Номер', 'Тип', 'Имя', 'Телефон', 'E-mail', 'Описание', 'Размер', 'Количество', 'Срок',
  'Файл', 'Язык', 'Откуда', 'Статус'];
var REQ_EXT = ['dxf', 'svg', 'pdf', 'png', 'jpg', 'jpeg'];

function request_(d) {
  var name = String(d.name || '').trim(), phone = String(d.phone || '').trim();
  if (!name || name.length > 200) return {ok: false, error: 'name'};
  if (phone.replace(/\D/g, '').length < 6 || phone.length > 60) return {ok: false, error: 'phone'};
  var det = d.mode === 'detail';
  var cut = function (v, n) { return String(v || '').slice(0, n); };
  var email = det ? cut(d.email, 200).trim() : '';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return {ok: false, error: 'email'};
  var num = nextRequestNumber_();
  var fileUrl = '', blob = null;
  if (det && typeof d.file === 'string' && d.file.indexOf('data:') === 0 && d.file.length < 14500000) {
    var ext = String(d.file_name || '').split('.').pop().toLowerCase();
    if (REQ_EXT.indexOf(ext) >= 0) {
      var mime = {dxf: 'application/dxf', svg: 'image/svg+xml', pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg'}[ext];
      blob = Utilities.newBlob(Utilities.base64Decode(d.file.split(',')[1]), mime, num + '_' + cut(d.file_name, 120));
      fileUrl = getFolder_().createFile(blob).getUrl();
    }
  }
  var fileCell = fileUrl || (d.file_note ? 'не пришёл: ' + cut(d.file_note, 200) : (d.has_file ? 'есть файл, пришлёт отдельно' : ''));
  getRequestSheet_().appendRow([new Date(), num, det ? 'Подробный заказ' : 'Быстрая связь', t_(name), t_(phone), t_(email),
    t_(cut(d.desc, 5000)), t_(cut(d.size, 200)), t_(cut(d.qty, 20)), t_(cut(d.when, 200)), fileCell, t_(cut(d.lang, 5)),
    t_(cut(d.source, 60)), 'Новая']);
  var rows = [['Тип', det ? 'Подробный заказ' : 'Быстрая связь — перезвонить'], ['Имя', name], ['Телефон', phone]];
  if (det) rows = rows.concat([['E-mail', email || '—'], ['Описание', cut(d.desc, 5000) || '—'], ['Размер', cut(d.size, 200) || '—'],
    ['Количество', cut(d.qty, 20) || '—'], ['Срок', cut(d.when, 200) || '—'], ['Файл', fileCell || '—']]);
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">' +
    '<h2 style="margin:0 0 12px">' + (det ? 'Заявка на изделие ' : 'Перезвонить: ') + esc_(num) + '</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse">' + rows.map(function (r) {
      return '<tr><td style="color:#777;border-bottom:1px solid #eee;vertical-align:top">' + esc_(r[0]) + '</td>' +
             '<td style="border-bottom:1px solid #eee;white-space:pre-wrap"><b>' + esc_(r[1]) + '</b></td></tr>';
    }).join('') + '</table>' +
    '<p><a href="https://wa.me/' + phone.replace(/\D/g, '') + '">Написать в WhatsApp</a> · <a href="tel:' + esc_(phone) + '">Позвонить</a></p></div>';
  var mail = {to: ownerEmail_(), subject: (det ? '📐 Заявка на изделие ' : '📞 Перезвонить ') + num + ' — ' + name,
    htmlBody: html, name: SHOP_NAME + ' заявки'};
  if (blob) mail.attachments = [blob];
  if (email) mail.replyTo = email;
  MailApp.sendEmail(mail);
  return {ok: true, request: num};
}

function nextRequestNumber_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var props = PropertiesService.getScriptProperties();
    var n = Number(props.getProperty('requestCounter') || 0) + 1;
    props.setProperty('requestCounter', String(n));
    var s = String(n);
    while (s.length < 3) s = '0' + s;
    return 'Z-' + s;
  } finally {
    lock.releaseLock();
  }
}

/** Лист «Заявки» в той же таблице «Karlo заказы». */
function getRequestSheet_() {
  var ss = getSheet_().getParent();
  var sh = ss.getSheetByName('Заявки');
  if (!sh) {
    sh = ss.insertSheet('Заявки');
    sh.appendRow(REQ_HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, REQ_HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

/* ---------------- игра «Змейка на троих» (game.html): коды скидок ---------------- */

var GAME_HEADERS = ['Дата', 'Код', 'Скидка, %', 'Место', 'Имя', 'Игра', 'Все игроки', 'Устройство', 'Язык', 'Использован (заказ)', 'Дата использования'];
var PROMO_DAYS = 30;

/** Лист «Игра»: каждый выданный код. Его видно в таблице «Karlo заказы». */
function getGameSheet_() {
  var ss = getSheet_().getParent();
  var sh = ss.getSheetByName('Игра');
  if (!sh) {
    sh = ss.insertSheet('Игра');
    sh.appendRow(GAME_HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, GAME_HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

function gameCode_(d) {
  var code = String(d.code || '').toUpperCase();
  var pct = Number(d.pct);
  if (!/^KD[123]-[A-Z0-9]{6}$/.test(code) || [100, 50, 30].indexOf(pct) < 0 || Number(code[2]) !== [100, 50, 30].indexOf(pct) + 1)
    return {ok: false, error: 'bad code'};
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = getGameSheet_();
    var dev = String(d.dev || '').slice(0, 20);
    var rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues() : [];
    if (rows.some(function (r) { return r[1] === code; })) return {ok: true};
    sh.appendRow([new Date(), code, pct, Number(d.place) || '', t_(String(d.name || '').slice(0, 30)), t_(String(d.game || '').slice(0, 30)),
      t_(String(d.players || '').slice(0, 300)), dev, t_(String(d.lang || '').slice(0, 5)), '', '']);
  } finally { lock.releaseLock(); }
  return {ok: true};
}

/** Проверяет промокод и отмечает его использованным этим заказом. */
function usePromo_(raw, num) {
  var code = String(raw || '').toUpperCase().trim();
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = getGameSheet_();
    var n = sh.getLastRow() - 1;
    var rows = n > 0 ? sh.getRange(2, 1, n, GAME_HEADERS.length).getValues() : [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r[1] !== code) continue;
      var o = {code: code, pct: Number(r[2]), place: r[3], name: String(r[4]).replace(/^'/, '')};
      if (r[9]) { o.why = 'уже использован в заказе ' + r[9]; return o; }
      if (new Date() - new Date(r[0]) > PROMO_DAYS * 864e5) { o.why = 'срок 30 дней прошёл'; return o; }
      sh.getRange(i + 2, 10, 1, 2).setValues([[num, new Date()]]);
      o.ok = true; return o;
    }
    return {code: code, why: 'такого кода нет'};
  } finally { lock.releaseLock(); }
}

/* ---------------- helpers ---------------- */

function validate_(d) {
  var need = ['name', 'phone', 'email', 'street', 'zip', 'city', 'country'];
  for (var i = 0; i < need.length; i++) {
    if (!d[need[i]] || String(d[need[i]]).trim() === '') return 'missing ' + need[i];
    if (String(d[need[i]]).length > 300) return 'too long ' + need[i];
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email))) return 'email';
  if (String(d.line1 || '').length > 14 || String(d.line2 || '').length > 14) return 'text';
  if (!d.line1 && !d.line2) return 'text';
  var q = Number(d.qty);
  if (!(q >= 1 && q <= 500)) return 'qty';
  if (typeof d.svg !== 'string' || d.svg.indexOf('<svg') < 0 || d.svg.length > 3000000) return 'svg';
  if (typeof d.png !== 'string' || d.png.indexOf('data:image/png;base64,') !== 0 || d.png.length > 8000000) return 'png';
  return '';
}

/** Номер заказа под блокировкой, чтобы два одновременных заказа не получили один номер. */
function nextNumber_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var props = PropertiesService.getScriptProperties();
    var n = Number(props.getProperty('orderCounter') || 0) + 1;
    props.setProperty('orderCounter', String(n));
    var s = String(n);
    while (s.length < 3) s = '0' + s;
    return ORDER_PREFIX + s;
  } finally {
    lock.releaseLock();
  }
}

function getFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('folderId');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('folderId', folder.getId());
  return folder;
}

function getSheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('sheetId');
  var ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(SHEET_NAME);
    DriveApp.getFileById(ss.getId()).moveTo(getFolder_());
    props.setProperty('sheetId', ss.getId());
  }
  var sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) sh.setFrozenRows(1);
  if (sh.getRange(1, COL_PAIDAT).getValue() !== HEADERS[COL_PAIDAT - 1]) {
    // новая или старая таблица: заголовки, новые столбцы и выпадающий список статусов
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.getRange(2, COL_STATUS, sh.getMaxRows() - 1, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(true).build());
  }
  return sh;
}

function ownerEmail_() {
  return Session.getEffectiveUser().getEmail();
}

/** Текст для ячейки: апостроф в начале, чтобы «+358…» или «=…» не стали формулой. */
function t_(v) {
  v = v === undefined || v === null ? '' : String(v);
  return v === '' ? '' : "'" + v;
}

function esc_(v) {
  return String(v === undefined || v === null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function mailOwner_(d, num, pngBlob, svgBlob, svgUrl, pngUrl, extra) {
  extra = extra || [];
  var rows = [
    ['Имя', d.name], ['Телефон', d.phone], ['E-mail', d.email],
    ['Адрес', [d.street, d.zip + ' ' + d.city, d.country].join(', ')],
    ['Количество', d.qty], ['Форма', d.shape_name || d.shape], ['Шрифт', d.font_name || d.font],
    ['Дерево', d.wood_name || d.wood], ['Надпись', [d.line1, d.line2].filter(String).join(' / ')],
    ['Размер', d.size_mm + ' мм'], ['Комментарий', d.comment || '—'], ['Язык сайта', d.lang]
  ];
  if (d.box) rows.splice(0, 0, ['Сборка', d.box.assembly === 'kit' ? '🧩 НАБОР ДЕТАЛЕЙ — клиент собирает сам. Вложить напечатанную инструкцию!'
    : d.box.assembly === 'ready' ? '📦 В СБОРЕ — собрать и проверить перед отправкой' : '—']);
  if (d.box) rows.splice(11, 0, ['Фанера', d.box.special ? 'СПЕЦЗАКАЗ (больше 280 × 280 мм) — цену рассчитать'
    : (d.box.sheets + ' лист(а) 300 × 300 мм → материал +' + d.box.material_eur + ' €')]);
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">' +
    '<h2 style="margin:0 0 12px">Новый заказ ' + esc_(num) + '</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    rows.map(function (r) {
      return '<tr><td style="color:#777;border-bottom:1px solid #eee">' + esc_(r[0]) + '</td>' +
             '<td style="border-bottom:1px solid #eee"><b>' + esc_(r[1]) + '</b></td></tr>';
    }).join('') + '</table>' +
    '<p><img src="cid:preview" width="300" alt="Превью"></p>' +
    '<p>Файлы в Drive: <a href="' + svgUrl + '">SVG для лазера</a> · <a href="' + pngUrl + '">PNG-превью</a>' +
    extra.map(function (f) { return ' · <a href="' + f.getUrl() + '">' + esc_(f.getName()) + '</a>'; }).join('') + '</p>' +
    (extra.length ? '<p style="color:#777">DXF: слой CUT — рез, слой ENGRAVE — гравировка (контуры, в xTool Creative Space поставить «заливку»). ' +
      'Линии реза уже смещены на половину пропила (пропил 0,12 мм), детали садятся туго без клея.</p>' : '') +
    '<p style="color:#777">SVG: красная линия 0.1 мм — рез, синяя заливка — гравировка. Размер в мм, реальный.</p></div>';
  var mail = {
    to: ownerEmail_(),
    subject: (d.shape === 'box' ? 'Заказ коробочки ' : 'Заказ брелка ') + num + ' — ' + d.name,
    htmlBody: html,
    name: SHOP_NAME + ' заказы',
    inlineImages: {preview: pngBlob.copyBlob().setName('preview.png')},
    attachments: [pngBlob, svgBlob.setName(num + '.svg')].concat(extra.map(function (f) { return f.getBlob(); }))
  };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email))) mail.replyTo = d.email;
  MailApp.sendEmail(mail);
}

/** Брелок создан, но ещё не оплачен: короткое уведомление, чтобы узнать перевод по номеру. */
function mailOwnerWaiting_(d, num, amount) {
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">' +
    '<h2 style="margin:0 0 8px">' + esc_(num) + ' — ожидает оплаты ' + esc_(amount) + ' €</h2>' +
    '<p>' + esc_(d.name) + ' · ' + esc_(d.phone) + ' · брелок × ' + esc_(d.qty) + ' · «' +
    esc_([d.line1, d.line2].filter(String).join(' / ')) + '»</p>' +
    '<p>Когда в MobilePay придёт перевод с сообщением <b>' + esc_(num) + '</b>, поставьте в таблице статус ' +
    '«' + ST_PAID + '» — и вам придёт полный заказ с файлами для лазера.</p></div>';
  MailApp.sendEmail({to: ownerEmail_(), subject: '⏳ ' + num + ' — ожидает оплаты ' + amount + ' € — ' + d.name,
    htmlBody: html, name: SHOP_NAME + ' заказы'});
}

/** Статус «Оплачен»: полный заказ с PNG и SVG. */
function mailOwnerPaid_(o) {
  var rows = [
    ['Статус', 'ОПЛАЧЕН ' + (o.sum ? o.sum + ' €' : '')], ['Имя', o.name], ['Телефон', o.phone], ['E-mail', o.email],
    ['Адрес', [o.street, o.zip + ' ' + o.city, o.country].join(', ')], ['Количество', o.qty], ['Форма', o.shape_name],
    ['Шрифт', o.font_name], ['Дерево', o.wood_name], ['Надпись', [o.line1, o.line2].filter(String).join(' / ')],
    ['Размер', o.size_mm + ' мм'], ['Комментарий', o.comment || '—']
  ];
  var png = fileFromUrl_(o.pngUrl), svg = fileFromUrl_(o.svgUrl);
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">' +
    '<h2 style="margin:0 0 12px;color:#1a7f37">✅ Заказ ' + esc_(o.num) + ' оплачен</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse">' + rows.map(function (r) {
      return '<tr><td style="color:#777;border-bottom:1px solid #eee">' + esc_(r[0]) + '</td>' +
             '<td style="border-bottom:1px solid #eee"><b>' + esc_(r[1]) + '</b></td></tr>';
    }).join('') + '</table>' + (png ? '<p><img src="cid:preview" width="300" alt="Превью"></p>' : '') +
    '<p>Файлы в Drive: <a href="' + o.svgUrl + '">SVG для лазера</a> · <a href="' + o.pngUrl + '">PNG-превью</a></p></div>';
  var mail = {to: ownerEmail_(), subject: '✅ ОПЛАЧЕН ' + o.num + ' — ' + o.name, htmlBody: html, name: SHOP_NAME + ' заказы',
    attachments: []};
  if (png) { mail.inlineImages = {preview: png.getBlob().setName('preview.png')}; mail.attachments.push(png.getBlob()); }
  if (svg) mail.attachments.push(svg.getBlob());
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) mail.replyTo = o.email;
  MailApp.sendEmail(mail);
}

var PAID_TEXT = {
  ru: {s: 'Оплата заказа {n} получена', b: 'Спасибо! Мы получили оплату заказа {n} и начинаем изготовление. Сообщим, когда отправим.'},
  uk: {s: 'Оплату замовлення {n} отримано', b: 'Дякуємо! Ми отримали оплату замовлення {n} і починаємо виготовлення. Повідомимо, коли відправимо.'},
  fi: {s: 'Tilauksen {n} maksu vastaanotettu', b: 'Kiitos! Olemme vastaanottaneet tilauksen {n} maksun ja aloitamme valmistuksen. Ilmoitamme, kun lähetämme sen.'},
  en: {s: 'Payment for order {n} received', b: 'Thank you! We have received the payment for order {n} and are starting production. We will let you know when it ships.'}
};

function mailClientPaid_(o) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) return;
  var L = PAID_TEXT[o.lang] || PAID_TEXT.en;
  var f = function (s) { return s.replace('{n}', o.num); };
  MailApp.sendEmail({to: o.email, subject: f(L.s) + ' — ' + SHOP_NAME, name: SHOP_NAME, replyTo: ownerEmail_(),
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;line-height:1.5"><p><b>' + esc_(f(L.b)) +
      '</b></p><p style="color:#777">' + SHOP_NAME + ' · Keskustori 4, Tampere · ' + SHOP_PHONE + '</p></div>'});
}

var CLIENT_TEXT = {
  ru: {s: 'Ваш заказ {n} принят', h: 'Спасибо за заказ!', n: 'Номер вашего заказа: {n}.',
       b: 'Мы свяжемся с вами и подтвердим заказ. Оплата — через MobilePay на номер {m}.',
       q: 'Вопросы: WhatsApp / телефон {p}.',
       pay: 'Осталось оплатить {a} € через MobilePay на номер {m}. В сообщении к переводу укажите номер заказа {n}. Как только оплата поступит, мы пришлём письмо и начнём изготовление.'},
  uk: {s: 'Ваше замовлення {n} прийнято', h: 'Дякуємо за замовлення!', n: 'Номер вашого замовлення: {n}.',
       b: 'Ми зв’яжемося з вами й підтвердимо замовлення. Оплата — через MobilePay на номер {m}.',
       q: 'Питання: WhatsApp / телефон {p}.',
       pay: 'Залишилось оплатити {a} € через MobilePay на номер {m}. У повідомленні до переказу вкажіть номер замовлення {n}. Щойно оплата надійде, ми надішлемо лист і почнемо виготовлення.'},
  fi: {s: 'Tilauksesi {n} on vastaanotettu', h: 'Kiitos tilauksestasi!', n: 'Tilausnumerosi: {n}.',
       b: 'Otamme sinuun yhteyttä ja vahvistamme tilauksen. Maksu MobilePaylla numeroon {m}.',
       q: 'Kysyttävää: WhatsApp / puhelin {p}.',
       pay: 'Maksa vielä {a} € MobilePaylla numeroon {m}. Kirjoita viestiin tilausnumero {n}. Kun maksu on saapunut, lähetämme sähköpostin ja aloitamme valmistuksen.'},
  en: {s: 'Your order {n} has been received', h: 'Thank you for your order!', n: 'Your order number: {n}.',
       b: 'We will contact you and confirm the order. Payment via MobilePay to {m}.',
       q: 'Questions: WhatsApp / phone {p}.',
       pay: 'Please pay {a} € via MobilePay to {m}. Write the order number {n} in the payment message. As soon as the payment arrives, we will e-mail you and start production.'}
};

function mailClient_(d, num, pngBlob, amount) {
  var L = CLIENT_TEXT[d.lang] || CLIENT_TEXT.en;
  var f = function (s) {
    return s.replace(/\{n\}/g, num).replace('{p}', SHOP_PHONE).replace('{m}', MOBILEPAY).replace('{a}', amount);
  };
  var body = amount ? '<p><b>' + esc_(f(L.pay)) + '</b></p>' : '<p>' + esc_(f(L.b)) + '</p>';
  var html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;line-height:1.5">' +
    '<p><b>' + esc_(L.h) + '</b></p><p>' + esc_(f(L.n)) + '</p>' + body +
    '<p><img src="cid:preview" width="240" alt=""></p>' +
    '<p style="color:#777">' + esc_(f(L.q)) + '<br>' + SHOP_NAME + ' · Keskustori 4, Tampere</p></div>';
  MailApp.sendEmail({
    to: d.email,
    subject: f(L.s) + ' — ' + SHOP_NAME,
    htmlBody: html,
    name: SHOP_NAME,
    replyTo: ownerEmail_(),
    inlineImages: {preview: pngBlob.copyBlob().setName('preview.png')}
  });
}
