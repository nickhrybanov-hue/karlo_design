/**
 * Karlo_design — приём заказов из конструкторов брелков (constructor.html) и коробочек (box.html).
 *
 * Что делает:
 *  - принимает заказ (POST, JSON в теле запроса, Content-Type text/plain);
 *  - даёт номер заказа: K-001, K-002, …;
 *  - пишет строку в Google Таблицу «Karlo заказы»;
 *  - сохраняет SVG (для лазера) и PNG (превью) в папку Google Drive «Karlo заказы»;
 *  - шлёт владельцу скрипта письмо с данными заказа, PNG и SVG во вложении;
 *  - шлёт клиенту короткое подтверждение с номером заказа.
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

var HEADERS = ['Дата', 'Номер', 'Имя', 'Телефон', 'E-mail', 'Улица', 'Индекс', 'Город', 'Страна',
  'Количество', 'Форма', 'Шрифт', 'Дерево', 'Строка 1', 'Строка 2', 'Размер, мм', 'Комментарий',
  'Язык', 'SVG', 'PNG', 'Статус'];

/** Запустите один раз вручную из редактора: создаёт папку и таблицу, выдаёт разрешения. */
function setup() {
  var folder = getFolder_();
  var sheet = getSheet_();
  Logger.log('Папка: ' + folder.getUrl());
  Logger.log('Таблица: ' + sheet.getParent().getUrl());
  Logger.log('Письма о заказах будут приходить на: ' + ownerEmail_());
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

    var problem = validate_(d);
    if (problem) return json_({ok: false, error: problem});

    var num = nextNumber_();
    var folder = getFolder_();

    var svgFile = folder.createFile(Utilities.newBlob(d.svg, 'image/svg+xml', num + '.svg'));
    var pngBlob = Utilities.newBlob(Utilities.base64Decode(d.png.split(',')[1]), 'image/png', num + '.png');
    var pngFile = folder.createFile(pngBlob);

    getSheet_().appendRow([
      new Date(), num, t_(d.name), t_(d.phone), t_(d.email), t_(d.street), t_(d.zip), t_(d.city), t_(d.country),
      Number(d.qty) || 1, t_(d.shape_name || d.shape), t_(d.font_name || d.font), t_(d.wood_name || d.wood),
      t_(d.line1), t_(d.line2), t_(d.size_mm), t_(d.comment), t_(d.lang), svgFile.getUrl(), pngFile.getUrl(), 'Новый'
    ]);

    mailOwner_(d, num, pngBlob, svgFile.getBlob(), svgFile.getUrl(), pngFile.getUrl());
    try { mailClient_(d, num, pngBlob); } catch (err) { Logger.log('Письмо клиенту не ушло: ' + err); }

    return json_({ok: true, order: num});
  } catch (err) {
    Logger.log(err && err.stack || err);
    return json_({ok: false, error: 'server'});
  }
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
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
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

function mailOwner_(d, num, pngBlob, svgBlob, svgUrl, pngUrl) {
  var rows = [
    ['Имя', d.name], ['Телефон', d.phone], ['E-mail', d.email],
    ['Адрес', [d.street, d.zip + ' ' + d.city, d.country].join(', ')],
    ['Количество', d.qty], ['Форма', d.shape_name || d.shape], ['Шрифт', d.font_name || d.font],
    ['Дерево', d.wood_name || d.wood], ['Надпись', [d.line1, d.line2].filter(String).join(' / ')],
    ['Размер', d.size_mm + ' мм'], ['Комментарий', d.comment || '—'], ['Язык сайта', d.lang]
  ];
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222">' +
    '<h2 style="margin:0 0 12px">Новый заказ ' + esc_(num) + '</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    rows.map(function (r) {
      return '<tr><td style="color:#777;border-bottom:1px solid #eee">' + esc_(r[0]) + '</td>' +
             '<td style="border-bottom:1px solid #eee"><b>' + esc_(r[1]) + '</b></td></tr>';
    }).join('') + '</table>' +
    '<p><img src="cid:preview" width="300" alt="Превью"></p>' +
    '<p>Файлы в Drive: <a href="' + svgUrl + '">SVG для лазера</a> · <a href="' + pngUrl + '">PNG-превью</a></p>' +
    '<p style="color:#777">SVG: красная линия 0.1 мм — рез, синяя заливка — гравировка. Размер в мм, реальный.</p></div>';
  var mail = {
    to: ownerEmail_(),
    subject: (d.shape === 'box' ? 'Заказ коробочки ' : 'Заказ брелка ') + num + ' — ' + d.name,
    htmlBody: html,
    name: SHOP_NAME + ' заказы',
    inlineImages: {preview: pngBlob.copyBlob().setName('preview.png')},
    attachments: [pngBlob, svgBlob.setName(num + '.svg')]
  };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email))) mail.replyTo = d.email;
  MailApp.sendEmail(mail);
}

var CLIENT_TEXT = {
  ru: {s: 'Ваш заказ {n} принят', h: 'Спасибо за заказ!', n: 'Номер вашего заказа: {n}.',
       b: 'Мы свяжемся с вами и подтвердим заказ. Оплата — через MobilePay на номер {m}.',
       q: 'Вопросы: WhatsApp / телефон {p}.'},
  uk: {s: 'Ваше замовлення {n} прийнято', h: 'Дякуємо за замовлення!', n: 'Номер вашого замовлення: {n}.',
       b: 'Ми зв’яжемося з вами й підтвердимо замовлення. Оплата — через MobilePay на номер {m}.',
       q: 'Питання: WhatsApp / телефон {p}.'},
  fi: {s: 'Tilauksesi {n} on vastaanotettu', h: 'Kiitos tilauksestasi!', n: 'Tilausnumerosi: {n}.',
       b: 'Otamme sinuun yhteyttä ja vahvistamme tilauksen. Maksu MobilePaylla numeroon {m}.',
       q: 'Kysyttävää: WhatsApp / puhelin {p}.'},
  en: {s: 'Your order {n} has been received', h: 'Thank you for your order!', n: 'Your order number: {n}.',
       b: 'We will contact you and confirm the order. Payment via MobilePay to {m}.',
       q: 'Questions: WhatsApp / phone {p}.'}
};

function mailClient_(d, num, pngBlob) {
  var L = CLIENT_TEXT[d.lang] || CLIENT_TEXT.en;
  var f = function (s) { return s.replace('{n}', num).replace('{p}', SHOP_PHONE).replace('{m}', MOBILEPAY); };
  var html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;line-height:1.5">' +
    '<p><b>' + esc_(L.h) + '</b></p><p>' + esc_(f(L.n)) + '</p><p>' + esc_(f(L.b)) + '</p>' +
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
