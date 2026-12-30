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
var SHOP_PHONE = '+358 41 577 8406';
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
    if (d.kind === 'face') return json_(face_(d));
    if (d.kind === 'studio') return json_(studio_(d));
    if (d.kind === 'welcome') return json_(welcome_(d));
    if (d.kind === 'code') return json_(signCode_(d));
    // из Firebase (Cloud Functions): только с общим секретом FN_SECRET (Свойства скрипта)
    if (d.kind === 'cert' || d.kind === 'order2') {
      var sec = PropertiesService.getScriptProperties().getProperty('FN_SECRET');
      if (!sec || d.secret !== sec) return json_({ok: false, error: 'secret'});
      return json_(d.kind === 'cert' ? mailCert_(d) : order2_(d));
    }

    var problem = validate_(d);
    if (problem) return json_({ok: false, error: problem});

    var isBox = d.shape === 'box' || d.shape === 'keyholder';   // цену коробочки и ключницы вы считаете сами
    var unit = PRICE_KEYCHAIN + (WOOD_EXTRA[d.wood] || 0);
    var amount = isBox ? '' : unit * (Number(d.qty) || 1);
    var num = nextNumber_();
    // промокод из игры: проверяем по листу «Игра», он действует один раз и 30 дней
    var promo = d.promo ? usePromo_(d.promo, num) : null;
    if (promo) {
      var note = 'Промокод ' + promo.code + ': ' + (promo.ok ? (promo.pct === 100 ? 'бесплатно' : '−' + promo.pct + ' %') +
        ' (' + promo.place + ' место, ' + promo.name + ')' : 'НЕ ПРИНЯТ — ' + promo.why);
      d.comment = (d.comment ? d.comment + '\n' : '') + note;
      // брелок: скидка на весь заказ сразу в сумме; коробочка — цену вы считаете сами
      if (promo.ok && !isBox) amount = Math.round(amount * (100 - promo.pct)) / 100;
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

/* ---------------- Мастерская (studio.html): ребёнок выбирает изделие на следующий мастер-класс ----------------
 * Каждый выбор: строка на листе «Мастер-класс», файлы (SVG, DXF, PNG) в папке, письмо вам с файлами и
 * ПОЛНЫМ списком того, что готовить, и кто сколько приносит. Цена: мастер-класс 15 €, в неё входит один лист фанеры
 * 300×300; каждый следующий лист — 1,80 € (только с согласием родителя). Когда изделие выдано, поставьте в «Статус»
 * «Выдано» — оно уйдёт из списка. Список можно получить и вручную: запустите sendClassList(). */

var CLASS_PRICE = 15, SHEET_PRICE = 1.8;
function eur_(v) { var r = Math.round(v * 100) / 100; return (r % 1 ? r.toFixed(2) : String(r)).replace('.', ','); }
var CLASS_HEADERS = ['Дата', 'Номер', 'Ученик', 'Возраст', 'Родитель', 'Телефон', 'E-mail', 'Изделие', 'Параметры', 'Размер, мм',
  'Деталей', 'Листов', 'Мастер-класс, €', 'Доп. листы, €', 'Итого, €', 'Согласие родителя', 'SVG', 'DXF', 'PNG', 'Статус'];
var CLASS_STATUSES = ['В процессе', 'Вырезано', 'Выдано', 'Отменено'];
var C_STATUS = 20;

function getClassSheet_() {
  var ss = getSheet_().getParent();
  var sh = ss.getSheetByName('Мастер-класс');
  if (!sh) {
    sh = ss.insertSheet('Мастер-класс');
    sh.appendRow(CLASS_HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, CLASS_HEADERS.length).setFontWeight('bold');
    sh.getRange(2, C_STATUS, sh.getMaxRows() - 1, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(CLASS_STATUSES, true).setAllowInvalid(true).build());
  }
  return sh;
}

function nextClassNumber_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var props = PropertiesService.getScriptProperties();
    var n = Number(props.getProperty('classCounter') || 0) + 1;
    props.setProperty('classCounter', String(n));
    var s = String(n);
    while (s.length < 3) s = '0' + s;
    return 'M-' + s;
  } finally {
    lock.releaseLock();
  }
}

function studio_(d) {
  var cut = function (v, n) { return String(v === undefined || v === null ? '' : v).slice(0, n).trim(); };
  var kid = cut(d.kid, 40), parent = cut(d.parent, 80), phone = cut(d.phone, 40), email = cut(d.email, 120);
  if (!kid) return {ok: false, error: 'kid'};
  if (!parent) return {ok: false, error: 'name'};
  if (phone.replace(/\D/g, '').length < 6) return {ok: false, error: 'phone'};
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return {ok: false, error: 'email'};
  if (typeof d.svg !== 'string' || d.svg.indexOf('<svg') < 0 || d.svg.length > 8000000) return {ok: false, error: 'svg'};
  var sheets = Math.max(1, Math.min(50, Math.floor(Number(d.sheets) || 1)));
  var extraSheets = sheets - 1;
  if (extraSheets && !d.consent) return {ok: false, error: 'consent'};
  var extra = Math.round(extraSheets * SHEET_PRICE * 100) / 100, total = Math.round((CLASS_PRICE + extra) * 100) / 100;
  var num = nextClassNumber_(), folder = getFolder_(), blobs = [], urls = {svg: '', dxf: '', png: ''};
  var base = num + ' ' + kid.replace(/[^\wА-Яа-яЁёÄÖÅäöåІіЇїЄє-]+/g, '_');
  var sf = folder.createFile(Utilities.newBlob(d.svg, 'image/svg+xml', base + '.svg')); urls.svg = sf.getUrl(); blobs.push(sf.getBlob());
  if (typeof d.dxf === 'string' && d.dxf.indexOf('ENTITIES') > 0 && d.dxf.length < 8000000) {
    var df = folder.createFile(Utilities.newBlob(d.dxf, 'application/dxf', base + '.dxf')); urls.dxf = df.getUrl(); blobs.push(df.getBlob());
  }
  var png = null;
  if (typeof d.png === 'string' && /^data:image\/(png|jpeg);base64,/.test(d.png) && d.png.length < 6000000) {
    var mime = d.png.indexOf('image/jpeg') > 0 ? 'image/jpeg' : 'image/png';
    png = Utilities.newBlob(Utilities.base64Decode(d.png.split(',')[1]), mime, base + (mime === 'image/png' ? '.png' : '.jpg'));
    urls.png = folder.createFile(png).getUrl(); blobs.unshift(png);
  }
  getClassSheet_().appendRow([new Date(), num, t_(kid), t_(cut(d.age, 3)), t_(parent), t_(phone), t_(email), t_(cut(d.item, 120)),
    t_(cut(d.desc, 1500)), t_(cut(d.size_mm, 40)), Number(d.parts) || '', sheets, CLASS_PRICE, extra, total,
    extraSheets ? 'да, +' + eur_(extra) + ' €' : 'не нужно', urls.svg, urls.dxf, urls.png, 'В процессе']);

  var rows = [['Ученик', kid + (d.age ? ', ' + cut(d.age, 3) + ' лет' : '')], ['Изделие', cut(d.item, 120)], ['Параметры', cut(d.desc, 1500)],
    ['Размер', cut(d.size_mm, 40) + ' мм'], ['Фанера', sheets + ' × ' + cut(d.sheet, 12) + (extraSheets ? ' (доп. листов: ' + extraSheets + ')' : '')],
    ['К оплате на мастер-классе', eur_(total) + ' € (мастер-класс ' + CLASS_PRICE + ' €' + (extra ? ' + фанера ' + eur_(extra) + ' €, родитель согласен' : '') + ')'],
    ['Родитель', parent], ['Телефон', phone], ['E-mail', email || '—']];
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">' +
    '<h2 style="margin:0 0 12px">Мастер-класс: ' + esc_(kid) + ' выбрал(а) «' + esc_(cut(d.item, 120)) + '» — ' + esc_(num) + '</h2>' +
    (png ? '<p><img src="cid:sketch" style="max-width:420px;border-radius:10px"></p>' : '') +
    '<table cellpadding="6" style="border-collapse:collapse">' + rows.map(function (r) {
      return '<tr><td style="color:#777;border-bottom:1px solid #eee;vertical-align:top">' + esc_(r[0]) + '</td>' +
             '<td style="border-bottom:1px solid #eee;white-space:pre-wrap"><b>' + esc_(r[1]) + '</b></td></tr>';
    }).join('') + '</table>' +
    '<p>Файлы для резки во вложении (DXF: красный — наружные контуры, чёрный — отверстия, вырезать полностью, зелёный — гравировка) и в папке «' + esc_(FOLDER_NAME) + '».</p>' +
    classListHtml_() + '</div>';
  var mail = {to: ownerEmail_(), subject: '🪵 Мастер-класс ' + num + ': ' + kid + ' — ' + cut(d.item, 80) + (extra ? ' (+' + eur_(extra) + ' € фанера)' : ''),
    htmlBody: html, name: SHOP_NAME + ' мастерская', attachments: blobs};
  if (png) mail.inlineImages = {sketch: png};
  if (email) mail.replyTo = email;
  MailApp.sendEmail(mail);
  return {ok: true, order: num, total: total};
}

/** Всё, что «В процессе»/«Вырезано»: что готовить и сколько кто приносит (по ребёнку: 15 € один раз + доп. листы). */
function classListHtml_() {
  var sh = getClassSheet_(), n = sh.getLastRow();
  if (n < 2) return '';
  var vals = sh.getRange(2, 1, n - 1, CLASS_HEADERS.length).getValues();
  var open = vals.filter(function (r) { var st = String(r[C_STATUS - 1]); return st === 'В процессе' || st === 'Вырезано'; });
  if (!open.length) return '';
  var clean = function (v) { return String(v).replace(/^'/, ''); };
  var items = open.map(function (r, i) {
    return '<tr><td>' + (i + 1) + '</td><td>' + esc_(r[1]) + '</td><td>' + esc_(clean(r[2])) + '</td><td>' + esc_(clean(r[7])) + '</td><td>' + esc_(clean(r[9])) +
      '</td><td style="text-align:center">' + esc_(r[11]) + '</td><td>' + esc_(r[19]) + '</td><td>' + (r[16] ? '<a href="' + r[16] + '">SVG</a>' : '') + (r[17] ? ' · <a href="' + r[17] + '">DXF</a>' : '') + '</td></tr>';
  }).join('');
  var pay = {}, order = [];
  open.forEach(function (r) {
    var key = clean(r[2]) + '|' + clean(r[5]).replace(/\D/g, '');
    if (!pay[key]) { pay[key] = {kid: clean(r[2]), parent: clean(r[4]), phone: clean(r[5]), n: 0, extra: 0}; order.push(key); }
    pay[key].n++; pay[key].extra += Number(r[13]) || 0;
  });
  var sum = 0, sheetsAll = open.reduce(function (a, r) { return a + (Number(r[11]) || 0); }, 0);
  var payRows = order.map(function (k) { var p = pay[k], tot = CLASS_PRICE + p.extra; sum += tot;
    return '<tr><td>' + esc_(p.kid) + '</td><td>' + esc_(p.parent) + '</td><td>' + esc_(p.phone) + '</td><td style="text-align:center">' + p.n +
      '</td><td style="text-align:right">' + CLASS_PRICE + ' €' + (p.extra ? ' + ' + eur_(p.extra) + ' €' : '') + '</td><td style="text-align:right"><b>' + eur_(tot) + ' €</b></td></tr>'; }).join('');
  var th = function (a) { return '<tr style="background:#f4efe6">' + a.map(function (x) { return '<th style="text-align:left;padding:6px">' + x + '</th>'; }).join('') + '</tr>'; };
  var tb = 'border-collapse:collapse;font-size:13px;margin:6px 0 18px';
  return '<h3 style="margin:22px 0 4px">Что готовить на мастер-класс (' + open.length + ' изд., листов фанеры: ' + sheetsAll + ')</h3>' +
    '<table cellpadding="5" border="1" style="' + tb + ';border-color:#e6dccb">' + th(['#', 'Номер', 'Ученик', 'Изделие', 'Размер', 'Листов', 'Статус', 'Файлы']) + items + '</table>' +
    '<h3 style="margin:0 0 4px">Кто сколько приносит</h3>' +
    '<table cellpadding="5" border="1" style="' + tb + ';border-color:#e6dccb">' + th(['Ученик', 'Родитель', 'Телефон', 'Изделий', 'Расчёт', 'Итого']) + payRows +
    '<tr><td colspan="5" style="text-align:right">Всего</td><td style="text-align:right"><b>' + eur_(sum) + ' €</b></td></tr></table>' +
    '<p style="color:#777;font-size:12px">Когда изделие выдано, поставьте в листе «Мастер-класс» статус «Выдано» — оно уйдёт из списка.</p>';
}

/** Запустите вручную (или повесьте на еженедельный триггер): письмо со списком на ближайший мастер-класс. */
function sendClassList() {
  var html = classListHtml_();
  MailApp.sendEmail({to: ownerEmail_(), subject: '🪵 Список на мастер-класс — ' + Utilities.formatDate(new Date(), 'Europe/Helsinki', 'dd.MM.yyyy'),
    htmlBody: '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">' + (html || '<p>Сейчас нет изделий «В процессе».</p>') + '</div>', name: SHOP_NAME + ' мастерская'});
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
  if (!/^KD[123]-[A-Z0-9]{6}$/.test(code) || [50, 30, 20].indexOf(pct) < 0 || Number(code[2]) !== [50, 30, 20].indexOf(pct) + 1)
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

/* ---------------- личный кабинет (Firebase): письмо с сертификатом и заказ из корзины ---------------- */

var CERT_TEXT = {
  ru: {s: 'Твой сертификат Karlo_design: −{p}%', h: 'Поздравляем, {n}!', b: 'Ты занял(а) {pl} место в игре «{g}» и получаешь сертификат создателя.',
       c: 'Код', u: 'Действует до {d}. Скидка {p}% на брелок или коробку из раздела «Я создатель». Один сертификат — один заказ.',
       btn: 'Открыть сертификат', q: 'Сертификат можно скачать в PNG и PDF в личном кабинете.', t: 'СЕРТИФИКАТ СОЗДАТЕЛЯ'},
  uk: {s: 'Твій сертифікат Karlo_design: −{p}%', h: 'Вітаємо, {n}!', b: 'Ти посів(ла) {pl} місце в грі «{g}» і отримуєш сертифікат творця.',
       c: 'Код', u: 'Діє до {d}. Знижка {p}% на брелок або скриньку з розділу «Я — творець». Один сертифікат — одне замовлення.',
       btn: 'Відкрити сертифікат', q: 'Сертифікат можна завантажити в PNG і PDF в особистому кабінеті.', t: 'СЕРТИФІКАТ ТВОРЦЯ'},
  fi: {s: 'Karlo_design-lahjakorttisi: −{p}%', h: 'Onnittelut, {n}!', b: 'Sijoituit {pl}. pelissä «{g}» ja saat tekijän lahjakortin.',
       c: 'Koodi', u: 'Voimassa {d} asti. {p}% alennus avaimenperästä tai rasiasta «Olen tekijä» -osiosta. Yksi lahjakortti — yksi tilaus.',
       btn: 'Avaa lahjakortti', q: 'Lahjakortin voi ladata PNG- ja PDF-muodossa omalta tililtä.', t: 'TEKIJÄN LAHJAKORTTI'},
  en: {s: 'Your Karlo_design certificate: −{p}%', h: 'Congratulations, {n}!', b: 'You took place {pl} in «{g}» and win a creator\'s certificate.',
       c: 'Code', u: 'Valid until {d}. {p}% off a keychain or a box from «I\'m a creator». One certificate — one order.',
       btn: 'Open the certificate', q: 'You can download the certificate as PNG and PDF in your account.', t: 'CREATOR\'S CERTIFICATE'}
};
var GAME_NAMES = {snake: {ru: 'Змейка на троих', uk: 'Змійка на трьох', fi: 'Matopeli kolmelle', en: 'Snake for three'}};

function mailCert_(d) {
  var L = CERT_TEXT[d.lang] || CERT_TEXT.en, lang = CERT_TEXT[d.lang] ? d.lang : 'en';
  var g = (GAME_NAMES[d.game] || {})[lang] || d.game, dt = Utilities.formatDate(new Date(Number(d.until)), 'Europe/Helsinki', 'dd.MM.yyyy');
  var f = function (s) { return s.replace('{p}', d.pct).replace('{p}', d.pct).replace('{n}', d.name).replace('{pl}', d.place).replace('{g}', g).replace('{d}', dt); };
  var html = '<div style="background:#efe4cf;padding:24px 12px;font-family:Arial,sans-serif">' +
    '<div style="max-width:460px;margin:0 auto;background:#e8d3ab;border:2px dashed #3b2312;border-radius:6px;padding:28px 24px;text-align:center;color:#3b2312">' +
    '<div style="font:600 30px Georgia,serif">Karlo_design</div>' +
    '<div style="font:700 12px Arial,sans-serif;letter-spacing:4px;margin-top:4px">' + esc_(L.t) + '</div>' +
    '<div style="font:900 96px Arial,sans-serif;color:#E8342C;line-height:1.1;margin:18px 0 6px">−' + esc_(d.pct) + '%</div>' +
    '<div style="display:inline-block;width:64px;height:64px;line-height:64px;border-radius:50%;background:#7b4d2a;color:#f3e3c8;font:italic 700 36px Georgia,serif">' + esc_(d.place) + '</div>' +
    '<div style="font:italic 30px Georgia,serif;margin:14px 0 4px">' + esc_(d.name) + '</div>' +
    '<div style="font:14px Arial,sans-serif">' + esc_(g) + '</div>' +
    '<div style="margin:18px auto;padding:12px;border:1px solid #3b2312;border-radius:8px;background:rgba(59,35,18,.08)">' +
    '<div style="font:700 10px Arial;letter-spacing:3px">' + esc_(L.c) + '</div><div style="font:700 26px Consolas,Menlo,monospace;letter-spacing:2px">' + esc_(d.code) + '</div></div>' +
    '<p style="font:14px/1.5 Arial,sans-serif;margin:0 0 18px">' + esc_(f(L.u)) + '</p>' +
    '<a href="' + esc_(d.link) + '" style="display:inline-block;background:#3b2312;color:#f5f1e9;text-decoration:none;padding:12px 22px;border-radius:999px;font:700 13px Arial">' + esc_(L.btn) + '</a>' +
    '<p style="font:12px Arial;color:#6b5040;margin:18px 0 0">' + esc_(L.q) + '<br>@karlo_design · Keskustori 4, Tampere</p></div></div>';
  MailApp.sendEmail({to: d.to, subject: f(L.s), htmlBody: '<p style="font:16px Arial">' + esc_(f(L.h)) + ' ' + esc_(f(L.b)) + '</p>' + html, name: SHOP_NAME});
  return {ok: true};
}

/** Заказ из кабинета: несколько изделий, сертификат и сумма уже проверены функцией placeOrder. */
function order2_(d) {
  var c = d.customer || {}, a = c.address || {}, items = d.items || [];
  var num = nextNumber_(), folder = getFolder_(), files = [], blobs = [], first = null;
  items.forEach(function (it, i) {
    var p = num + '-' + (i + 1);
    if (it.svg) { var sf = folder.createFile(Utilities.newBlob(it.svg, 'image/svg+xml', p + '.svg')); files.push(sf); blobs.push(sf.getBlob()); }
    if (it.png && it.png.indexOf(',') > 0) { var pb = Utilities.newBlob(Utilities.base64Decode(it.png.split(',')[1]), 'image/png', p + '.png'); var pf = folder.createFile(pb); files.push(pf); blobs.push(pb); if (!first) first = pb; }
    if (it.dxf && it.dxf.indexOf('ENTITIES') > 0) { var df = folder.createFile(Utilities.newBlob(it.dxf, 'application/dxf', p + '.dxf')); files.push(df); blobs.push(df.getBlob()); }
    if (it.instr && it.instr.indexOf('<html') >= 0) { var inf = folder.createFile(Utilities.newBlob(it.instr.replace('{{NUM}}', num).replace('{{PNG}}', it.png || ''), 'text/html', p + '-инструкция.html')); files.push(inf); blobs.push(inf.getBlob()); }
  });
  var eur = function (v) { return v === null || v === undefined || v === '' ? '—' : String(Math.round(v * 100) / 100).replace('.', ',') + ' €'; };
  var list = items.map(function (it, i) { return (i + 1) + '. ' + (it.title || it.kind) + ' × ' + it.qty + (it.sum !== null && it.sum !== undefined ? ' = ' + eur(it.sum) : ' (цену рассчитать)') + '\n   ' + (it.desc || ''); }).join('\n');
  var money = 'Брелоки: ' + eur(d.subtotal) + (d.cert ? '; сертификат ' + d.cert + ' −' + d.pct + '% (−' + eur(d.discount) + ')' : '') + '; к оплате: ' + eur(d.total) + (d.hasBox ? ' + коробки (цену считаете вы' + (d.pct ? ', минус ' + d.pct + '%' : '') + ')' : '');
  var status = d.hasBox || d.total === 0 ? 'Новый' : ST_WAIT;
  getSheet_().appendRow([new Date(), num, t_(c.name), t_(c.phone), t_(c.email), t_(a.street), t_(a.zip), t_(a.city), t_(a.country),
    items.reduce(function (n, it) { return n + (Number(it.qty) || 1); }, 0), t_(items.map(function (it) { return it.title || it.kind; }).join(', ')), '', '',
    '', '', '', t_('Из кабинета\n' + list + '\n' + money), t_(d.lang), files.length ? files[0].getUrl() : '', '', status, d.hasBox ? '' : d.total, '']);
  var rows = [['Сертификат', d.cert ? d.cert + ' (−' + d.pct + '%)' : '—'], ['Скидка', eur(d.discount)], ['Итого', eur(d.total) + (d.hasBox ? ' + коробки' : '')],
    ['Имя', c.name], ['Телефон', c.phone], ['E-mail', c.email], ['Адрес', [a.street, a.zip + ' ' + a.city, a.country].join(', ')], ['Язык', d.lang]];
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><h2 style="margin:0 0 12px">Новый заказ ' + esc_(num) + ' (кабинет)</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse">' + rows.map(function (r) {
      return '<tr><td style="color:#777;border-bottom:1px solid #eee">' + esc_(r[0]) + '</td><td style="border-bottom:1px solid #eee"><b>' + esc_(r[1]) + '</b></td></tr>'; }).join('') + '</table>' +
    '<pre style="font:13px/1.5 Arial,sans-serif;white-space:pre-wrap">' + esc_(list) + '</pre>' +
    '<p>' + files.map(function (f) { return '<a href="' + f.getUrl() + '">' + esc_(f.getName()) + '</a>'; }).join(' · ') + '</p></div>';
  var mail = {to: ownerEmail_(), subject: 'Заказ ' + num + ' (кабинет) — ' + c.name + (d.cert ? ' · сертификат −' + d.pct + '%' : ''), htmlBody: html, name: SHOP_NAME + ' заказы', attachments: blobs.slice(0, 20)};
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c.email))) mail.replyTo = c.email;
  MailApp.sendEmail(mail);
  if (c.email && first) { try { mailClient_({lang: d.lang, email: c.email}, num, first, d.hasBox || !d.total ? '' : d.total); } catch (e) { Logger.log(e); } }
  return {ok: true, order: num};
}

/* ---------------- helpers ---------------- */

function validate_(d) {
  var need = ['name', 'phone', 'email', 'street', 'zip', 'city', 'country'];
  for (var i = 0; i < need.length; i++) {
    if (!d[need[i]] || String(d[need[i]]).trim() === '') return 'missing ' + need[i];
    if (String(d[need[i]]).length > 300) return 'too long ' + need[i];
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email))) return 'email';
  var maxLen = d.shape === 'keyholder' ? 60 : 14;
  if (String(d.line1 || '').length > maxLen || String(d.line2 || '').length > maxLen) return 'text';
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
    (extra.length ? '<p style="color:#777">DXF: красный — наружные контуры, чёрный — отверстия, вырезать полностью, зелёный — гравировка (контуры, в xTool Creative Space поставить «заливку»). ' +
      'Линии реза уже смещены на половину пропила (пропил 0,12 мм), детали садятся туго без клея.</p>' : '') +
    '<p style="color:#777">SVG: красная линия 0.1 мм — наружные контуры, чёрная — отверстия, вырезать полностью, зелёная заливка — гравировка. Размер в мм, реальный.</p></div>';
  var mail = {
    to: ownerEmail_(),
    subject: (d.shape === 'box' ? 'Заказ коробочки ' : d.shape === 'keyholder' ? 'Заказ ключницы ' : 'Заказ брелка ') + num + ' — ' + d.name,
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


/* ---------- Ключница «Ферма»: лицо покупателя -> гравюра (ИИ Pollinations) ----------
   Ключ ИИ лежит только здесь: Свойства скрипта -> POLLINATIONS_KEY (sk_...). На сайте его нет.
   FACE_DAILY (Свойства скрипта, по умолчанию 40) — сколько лиц в сутки на весь сайт, чтобы не сжечь бесплатные кредиты. */
var FACE_PROMPT = 'Redraw this exact person as a front-facing head-and-shoulders portrait in a bold black-and-white woodcut ' +
  'engraving style for laser engraving. Keep the face clearly recognisable: same face shape, eyes, eyebrows, nose, mouth, ' +
  'hair, beard or moustache, glasses if any, age and expression. If the photo is a side view, turn the head to face the viewer. ' +
  'Bareheaded, no hat. The face is centred and fills the middle of the picture. Pure black lines and black shading hatching on ' +
  'pure white, no gray, no colour, no background, no text, no frame.';

function face_(d) {
  var key = PropertiesService.getScriptProperties().getProperty('POLLINATIONS_KEY');
  if (!key) return {ok: false, error: 'off'};
  var photo = String(d.photo || '');
  if (photo.length < 1000 || photo.length > 1500000) return {ok: false, error: 'photo'};
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), 'Europe/Helsinki', 'yyyy-MM-dd');
    var used = props.getProperty('FACE_DAY') === day ? Number(props.getProperty('FACE_USED') || 0) : 0;
    if (used >= Number(props.getProperty('FACE_DAILY') || 40)) return {ok: false, error: 'limit'};
    props.setProperties({FACE_DAY: day, FACE_USED: String(used + 1)});
  } finally { lock.releaseLock(); }
  var blob = Utilities.newBlob(Utilities.base64Decode(photo), 'image/jpeg', 'photo.jpg');
  var r = UrlFetchApp.fetch('https://gen.pollinations.ai/v1/images/edits', {
    method: 'post', headers: {Authorization: 'Bearer ' + key}, muteHttpExceptions: true,
    payload: {model: 'kontext', prompt: FACE_PROMPT, image: blob}
  });
  if (r.getResponseCode() !== 200) return {ok: false, error: 'ai ' + r.getResponseCode()};
  var j = JSON.parse(r.getContentText()), b = j && j.data && j.data[0] && j.data[0].b64_json;
  return b ? {ok: true, image: 'data:image/jpeg;base64,' + b} : {ok: false, error: 'ai'};
}

/* ---------------- «Моя мастерская»: письма новым ученикам до старта (декабрь 2026) ----------------
 * Сайт после регистрации шлёт сюда {kind:'welcome', token, lang, src, addr}. Скрипт НЕ верит сайту на слово: он спрашивает
 * ядро (https://api.karloworld.com/api/me) с этим токеном и пишет только на почту, которая записана в аккаунте, и только один раз.
 *  - лист «Кабинеты»: кто зарегистрировался, почта или телефон, пришёл ли по баннеру, когда ушло письмо;
 *  - лист «Медальоны»: адреса для подарочного медальона (баннер) — поставьте «да» в «Отправлено», и адрес сотрётся;
 *  - телефон вместо почты: бесплатных SMS нет — в таблице готовая ссылка WhatsApp, вам приходит письмо со ссылкой;
 *  - 15.02.2027 в 9:00 всем уходит письмо «Старт!» (функция launchMail), телефоны — списком WhatsApp-ссылок вам.
 * Один раз после обновления скрипта запустите setupLaunch() — создаст листы и расписание. */
var KD_CORE = 'https://api.karloworld.com';
var LAUNCH_AT = '2027-02-15T09:00:00+02:00';
var CAB_HEADERS = ['Дата', 'Номер ученика', 'Имя', 'Контакт', 'Тип', 'Язык', 'Баннер', 'Письмо', 'Старт', 'WhatsApp'];
var MED_HEADERS = ['Дата', 'Ребёнок', 'Получатель', 'Улица', 'Индекс', 'Город', 'Контакт', 'Отправлено'];
var SITE = 'https://karloworld.com/studio.html';

var KDW_TX = {
  ru: {s1: 'Добро пожаловать в «Мою мастерскую»!', h1: 'Привет, {name}!',
    b1: 'Твой кабинет в «Моей мастерской» создан. Он откроется 15 февраля 2027 — в этот день мы напишем тебе ещё раз. А пока можно заходить, смотреть и крутить модели в конструкторах.',
    g: 'Ты зарегистрировался по QR-коду с баннера — в кабинете уже горит подарочная звезда, а деревянный медальон мы пришлём по почте.',
    ga: 'Чтобы получить медальон, пришли нам почтовый адрес в WhatsApp.',
    s2: 'Старт! «Моя мастерская» открыта', h2: 'Привет, {name}!', b2: 'Сегодня старт: твой кабинет открыт — поехали! Придумай модель, добавь её в свои работы и собирай звёзды.',
    go: 'Открыть мой кабинет', test: 'Сайт пока в тестовом режиме — ничего не нужно оплачивать.', q: 'Вопросы: WhatsApp ' + SHOP_PHONE},
  fi: {s1: 'Tervetuloa «Omaan työpajaan»!', h1: 'Hei, {name}!',
    b1: 'Kabinettisi «Omassa työpajassa» on luotu. Se avautuu 15.2.2027 — silloin kirjoitamme sinulle uudelleen. Sitä ennen voit kirjautua, katsella ja pyöritellä malleja suunnittelutyökaluissa.',
    g: 'Rekisteröidyit bannerin QR-koodilla — kabinetissasi palaa jo lahjatähti, ja puisen mitalin lähetämme postitse.',
    ga: 'Lähetä meille postiosoitteesi WhatsAppissa, niin saat mitalin.',
    s2: 'Aloitetaan! «Oma työpaja» on auki', h2: 'Hei, {name}!', b2: 'Tänään aloitetaan: kabinettisi on auki! Suunnittele malli, lisää se omiin töihisi ja kerää tähtiä.',
    go: 'Avaa kabinettini', test: 'Sivusto on vielä testitilassa — mitään ei tarvitse maksaa.', q: 'Kysymykset: WhatsApp ' + SHOP_PHONE},
  uk: {s1: 'Ласкаво просимо до «Моєї майстерні»!', h1: 'Привіт, {name}!',
    b1: 'Твій кабінет у «Моїй майстерні» створено. Він відкриється 15 лютого 2027 — цього дня ми напишемо тобі ще раз. А поки можна заходити, дивитися й крутити моделі в конструкторах.',
    g: 'Ти зареєструвався через QR-код із банера — у кабінеті вже світиться зірка-подарунок, а дерев\'яний медальйон ми надішлемо поштою.',
    ga: 'Щоб отримати медальйон, надішли нам поштову адресу у WhatsApp.',
    s2: 'Старт! «Моя майстерня» відкрита', h2: 'Привіт, {name}!', b2: 'Сьогодні старт: твій кабінет відкрито — поїхали! Придумай модель, додай її до своїх робіт і збирай зірки.',
    go: 'Відкрити мій кабінет', test: 'Сайт поки в тестовому режимі — нічого не потрібно оплачувати.', q: 'Питання: WhatsApp ' + SHOP_PHONE},
  en: {s1: 'Welcome to «My workshop»!', h1: 'Hi, {name}!',
    b1: 'Your cabinet in «My workshop» is ready. It opens on 15 February 2027 — we will write to you again that day. Until then you can sign in, look around and turn the models in the builders.',
    g: 'You registered through the QR code of our banner — a gift star is already shining in your cabinet, and we will post you a wooden medallion.',
    ga: 'To get the medallion, send us your postal address in WhatsApp.',
    s2: 'We start! «My workshop» is open', h2: 'Hi, {name}!', b2: 'Today we start: your cabinet is open — let\'s go! Design a model, add it to your works and collect stars.',
    go: 'Open my cabinet', test: 'The site is still in test mode — nothing needs to be paid.', q: 'Questions: WhatsApp ' + SHOP_PHONE}
};
function kdwT_(lang) { return KDW_TX[lang] || KDW_TX.en; }
function kdwSheet_(name, headers) {
  var ss = getSheet_().getParent(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); sh.getRange(1, 1, 1, headers.length).setFontWeight('bold'); }
  return sh;
}
function kdwHtml_(L, head, body, extra, lang) {
  var url = SITE + '?lang=' + (KDW_TX[lang] ? lang : 'en');
  return '<div style="font:16px/1.55 Arial,sans-serif;color:#1d150d;max-width:560px">' +
    '<p style="font-size:20px;margin:0 0 12px"><b>' + esc_(head) + '</b></p><p>' + esc_(body) + '</p>' + (extra || '') +
    '<p><a href="' + url + '" style="display:inline-block;background:#d9a441;color:#1d150d;text-decoration:none;padding:12px 22px;border-radius:24px;font-weight:bold">' + esc_(L.go) + '</a></p>' +
    '<p style="color:#6b5a45;font-size:13px">' + esc_(L.test) + '<br>' + esc_(L.q) + '</p><p style="color:#6b5a45;font-size:13px">Karlo_design · Keskustori 4, Tampere</p></div>';
}
function kdwWa_(contact, text) { return 'https://wa.me/' + String(contact).replace(/\D/g, '') + '?text=' + encodeURIComponent(text); }

/** Сайт → письмо новому ученику. Проверка токена у ядра, одно письмо на ученика. */
function welcome_(d) {
  var token = String(d.token || '');
  if (!/^[\w-]+\.[\w-]+$/.test(token) || token.length > 600) return {ok: false, error: 'token'};
  var r = UrlFetchApp.fetch(KD_CORE + '/api/me', {headers: {authorization: 'Bearer ' + token}, muteHttpExceptions: true});
  if (r.getResponseCode() !== 200) return {ok: false, error: 'core'};
  var j = JSON.parse(r.getContentText()), me = j.me || {};
  if (!me.uid || me.admin) return {ok: false, error: 'me'};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = kdwSheet_('Кабинеты', CAB_HEADERS), n = sh.getLastRow();
    var uids = n > 1 ? sh.getRange(2, 2, n - 1, 1).getValues().map(function (x) { return String(x[0]); }) : [];
    if (uids.indexOf(me.uid) >= 0) return {ok: true, again: true};
    var lang = KDW_TX[me.lang] ? me.lang : (KDW_TX[d.lang] ? d.lang : 'en'), L = kdwT_(lang), name = me.first || '';
    var gift = (j.stars || []).some(function (s) { return s.note === 'gift:banner'; });
    var a = d.addr && typeof d.addr === 'object' ? d.addr : null;
    var addr = gift && a && a.name && a.street && a.zip && a.city ? {name: String(a.name).slice(0, 80), street: String(a.street).slice(0, 120), zip: String(a.zip).slice(0, 12), city: String(a.city).slice(0, 60)} : null;
    var head = L.h1.replace('{name}', name), body = me.wait ? L.b1 : L.b2;   // после старта кабинет сразу открыт
    var extra = gift ? '<p>🎁 ' + esc_(L.g) + (addr ? '' : ' ' + esc_(L.ga)) + '</p>' : '';
    var status = '', wa = '';
    if (me.kind === 'email') {
      if (MailApp.getRemainingDailyQuota() > 3) {
        MailApp.sendEmail({to: me.contact, subject: L.s1 + ' — ' + SHOP_NAME, htmlBody: kdwHtml_(L, head, body, extra, lang), name: SHOP_NAME, replyTo: ownerEmail_()});
        status = 'отправлено';
      } else status = 'очередь';
    } else {
      wa = kdwWa_(me.contact, head + ' ' + body + (gift ? ' ' + L.g + (addr ? '' : ' ' + L.ga) : '') + ' ' + SITE + '?lang=' + lang);
      status = 'WhatsApp';
    }
    sh.appendRow([new Date(), me.uid, t_([me.first, me.last].filter(Boolean).join(' ')), t_(me.contact), me.kind, lang, gift ? 'да' : '', status, '', wa]);
    var lines = ['Новый ученик: ' + [me.first, me.last].filter(Boolean).join(' '), 'Контакт: ' + me.contact, 'Язык: ' + lang, gift ? 'Пришёл по баннеру (подарок: звезда + медальон)' : ''];
    if (addr) {
      kdwSheet_('Медальоны', MED_HEADERS).appendRow([new Date(), t_(name), t_(addr.name), t_(addr.street), t_(addr.zip), t_(addr.city), t_(me.contact), '']);
      lines.push('Адрес для медальона: ' + addr.name + ', ' + addr.street + ', ' + addr.zip + ' ' + addr.city + ' (лист «Медальоны»)');
    }
    if (wa) lines.push('Телефон вместо почты — отправьте сообщение сами: ' + wa);
    MailApp.sendEmail({to: ownerEmail_(), subject: '🪵 Новый ученик «Моей мастерской»: ' + name, body: lines.filter(Boolean).join('\n')});
    return {ok: true};
  } finally { lock.releaseLock(); }
}

/** Код для входа мастера. Сюда приходит только случайный номер; сам код и адрес скрипт забирает у нашего сервера (один раз),
    поэтому никто посторонний не может заставить его отправить письмо. Код нигде не записывается. */
var CODE_TX = {
  ru: ['Код для входа', 'Код действует 10 минут. Никому его не говорите. Если вы сейчас не входите на сайт, смените пароль: кто-то его знает.'],
  uk: ['Код для входу', 'Код діє 10 хвилин. Нікому його не кажіть. Якщо ви зараз не входите на сайт, змініть пароль: хтось його знає.'],
  fi: ['Kirjautumiskoodi', 'Koodi on voimassa 10 minuuttia. Älä kerro sitä kenellekään. Jos et ole juuri nyt kirjautumassa, vaihda salasana: joku tietää sen.'],
  en: ['Sign-in code', 'The code works for 10 minutes. Do not tell it to anyone. If you are not signing in right now, change your password: somebody knows it.']
};
function signCode_(d) {
  if (!/^[0-9a-f]{48}$/.test(String(d.id || ''))) return {ok: false, error: 'id'};
  var r = UrlFetchApp.fetch(KD_CORE + '/api/mailbox/' + d.id, {muteHttpExceptions: true});
  if (r.getResponseCode() !== 200) return {ok: false, error: 'core'};
  var l = JSON.parse(r.getContentText()), t = CODE_TX[l.lang] || CODE_TX.ru;
  if (!/^\d{6}$/.test(l.code) || MailApp.getRemainingDailyQuota() < 1) return {ok: false, error: 'quota'};
  MailApp.sendEmail({to: l.to, subject: t[0] + ': ' + l.code + ' — ' + SHOP_NAME, name: SHOP_NAME,
    htmlBody: '<div style="font:16px/1.55 Arial,sans-serif;color:#1d150d;max-width:520px"><p>' + esc_(t[0]) + ':</p><p style="font:bold 34px/1.2 Arial;letter-spacing:6px">' + l.code + '</p><p>' + esc_(t[1]) + '</p><p style="color:#6b5a45;font-size:13px">Karlo_design · karloworld.com</p></div>'});
  return {ok: true, mailed: true};
}

/** Письма, которые не ушли из-за дневного лимита почты, — раз в день. Ставится в setupLaunch(). */
function welcomeQueue() {
  var sh = kdwSheet_('Кабинеты', CAB_HEADERS), n = sh.getLastRow(); if (n < 2) return;
  var rows = sh.getRange(2, 1, n - 1, CAB_HEADERS.length).getValues();
  rows.forEach(function (r, i) {
    if (r[7] !== 'очередь' || MailApp.getRemainingDailyQuota() <= 3) return;
    var L = kdwT_(r[5]), name = String(r[2]).replace(/^'/, '').split(' ')[0];
    MailApp.sendEmail({to: String(r[3]).replace(/^'/, ''), subject: L.s1 + ' — ' + SHOP_NAME,
      htmlBody: kdwHtml_(L, L.h1.replace('{name}', name), L.b1, r[6] === 'да' ? '<p>🎁 ' + esc_(L.g) + '</p>' : '', r[5]), name: SHOP_NAME, replyTo: ownerEmail_()});
    sh.getRange(i + 2, 8).setValue('отправлено');
  });
}

/** 15.02.2027, 9:00: «Старт!» всем ученикам из листа «Кабинеты». Можно запустить и вручную — второй раз никому не напишет. */
function launchMail() {
  var sh = kdwSheet_('Кабинеты', CAB_HEADERS), n = sh.getLastRow(); if (n < 2) return;
  var rows = sh.getRange(2, 1, n - 1, CAB_HEADERS.length).getValues(), wa = [];
  rows.forEach(function (r, i) {
    if (r[8]) return;
    var lang = r[5], L = kdwT_(lang), name = String(r[2]).replace(/^'/, '').split(' ')[0], contact = String(r[3]).replace(/^'/, '');
    var head = L.h2.replace('{name}', name);
    if (r[4] === 'email') {
      if (MailApp.getRemainingDailyQuota() <= 3) return;          // остальные — завтра (запустите launchMail ещё раз)
      MailApp.sendEmail({to: contact, subject: L.s2 + ' — ' + SHOP_NAME, htmlBody: kdwHtml_(L, head, L.b2, '', lang), name: SHOP_NAME, replyTo: ownerEmail_()});
      sh.getRange(i + 2, 9).setValue(new Date());
    } else {
      var link = kdwWa_(contact, head + ' ' + L.b2 + ' ' + SITE + '?lang=' + lang);
      sh.getRange(i + 2, 10).setValue(link); sh.getRange(i + 2, 9).setValue('WhatsApp: отправьте сами');
      wa.push(String(r[2]).replace(/^'/, '') + ' — ' + link);
    }
  });
  if (wa.length) MailApp.sendEmail({to: ownerEmail_(), subject: '🚀 Старт «Моей мастерской»: сообщения в WhatsApp (' + wa.length + ')',
    body: 'Этим ученикам нужно написать в WhatsApp — нажмите ссылку, сообщение уже готово:\n\n' + wa.join('\n\n')});
}

/** Лист «Медальоны»: «да» в «Отправлено» стирает адрес (храним его только до отправки). */
function onMedalEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet(); if (sh.getName() !== 'Медальоны' || e.range.getColumn() !== 8) return;
  for (var r = e.range.getRow(); r <= e.range.getLastRow(); r++) {
    if (r < 2) continue;
    if (/^(да|yes|x|✓)$/i.test(String(sh.getRange(r, 8).getValue()).trim())) sh.getRange(r, 3, 1, 4).setValues([['стёрто', '', '', '']]);
  }
}

/** Запустите один раз после обновления скрипта: листы + расписание (очередь писем каждый день, «Старт!» 15.02.2027 в 9:00). */
function setupLaunch() {
  var ss = getSheet_().getParent();
  kdwSheet_('Кабинеты', CAB_HEADERS); kdwSheet_('Медальоны', MED_HEADERS);
  var have = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); });
  if (have.indexOf('welcomeQueue') < 0) ScriptApp.newTrigger('welcomeQueue').timeBased().everyDays(1).atHour(9).inTimezone('Europe/Helsinki').create();
  if (have.indexOf('launchMail') < 0) ScriptApp.newTrigger('launchMail').timeBased().at(new Date(LAUNCH_AT)).create();
  if (have.indexOf('onMedalEdit') < 0) ScriptApp.newTrigger('onMedalEdit').forSpreadsheet(ss).onEdit().create();
  Logger.log('Готово: листы «Кабинеты» и «Медальоны», письмо «Старт!» запланировано на ' + LAUNCH_AT);
}

