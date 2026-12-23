/* Karlo_design — копия мастерской на вашем Google Диске. Каждую ночь, сама.
   Вставьте этот текст в новый проект на script.google.com и один раз нажмите «Выполнить» (функция start).
   Ключ ниже умеет только читать копию. Никому не показывайте этот текст и не открывайте папку другим: там данные детей. */
var KEY = "{{KEY}}", CORE = "{{CORE}}";
var KEEP = 30;                                  /* сколько последних копий хранить */

function start(){
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction() === "copyNow") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("copyNow").timeBased().atHour(4).everyDays(1).create();
  copyNow();
}

function ask_(path, body){
  var o = {headers:{"x-backup-key":KEY}, muteHttpExceptions:true};
  if(body){ o.method = "post"; o.contentType = "application/json"; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch(CORE + path, o);
  if(r.getResponseCode() !== 200) throw new Error("Сервер не отдал копию (" + r.getResponseCode() + "). Если ключ меняли, вставьте новый текст из «Карло админ».");
  return r;
}
function hex_(b){ return b.map(function(x){ return ("0" + ((x + 256) % 256).toString(16)).slice(-2); }).join(""); }
function sha_(v){ return hex_(typeof v === "string" ? Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v, Utilities.Charset.UTF_8) : Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v)); }

function copyNow(){
  var P = PropertiesService.getScriptProperties(), t0 = Date.now(), root, pics;
  try{ root = DriveApp.getFolderById(P.getProperty("dir")); pics = DriveApp.getFolderById(P.getProperty("pics")); }
  catch(e){
    root = DriveApp.createFolder("Karlo_design — копия мастерской (не делиться)"); pics = root.createFolder("Фото");
    P.setProperty("dir", root.getId()); P.setProperty("pics", pics.getId()); P.setProperty("seq", "0"); P.setProperty("head", "");
  }
  /* 1. все записи; каждая сверяется со своим отпечатком */
  var ev = [], after = 0, j;
  do{
    j = JSON.parse(ask_("/api/backup/pull?limit=300&after=" + after).getContentText());
    j.events.forEach(function(e){
      if(sha_(JSON.stringify([e.at, e.node, e.type, e.data, e.nonce])) !== e.id) throw new Error("Запись " + e.seq + " повреждена. Старые копии не тронуты.");
      ev.push(e); after = e.seq;
    });
  }while(j.events.length === 300);
  var before = Number(P.getProperty("seq") || 0);
  if(after < before) throw new Error("На сервере записей меньше, чем в прошлой копии (" + after + " вместо " + before + "). Старые копии не тронуты, напишите Карло.");
  if(P.getProperty("head") !== j.head){
    var day = new Date().toISOString().slice(0, 10), name = "Мастерская " + day + ".json", old = root.getFilesByName(name);
    root.createFile(name, JSON.stringify({karlo:"backup", v:1, at:Date.now(), seq:after, head:j.head, events:ev}), "application/json");
    while(old.hasNext()) old.next().setTrashed(true);
    P.setProperty("seq", String(after)); P.setProperty("head", j.head);
  }
  /* 2. новые фото (если их много, остальные в следующую ночь) */
  var have = {}, it = pics.getFiles(), n = 0, left = 0;
  while(it.hasNext()){ have[it.next().getName().slice(0, 64)] = 1; n++; }
  JSON.parse(ask_("/api/backup/pics").getContentText()).pics.forEach(function(h){
    if(have[h]) return;
    if(Date.now() - t0 > 240000){ left++; return; }
    var b = ask_("/api/backup/pic/" + h).getContent(); if(sha_(b) !== h){ left++; return; }
    var type = (b[0] & 255) === 0x89 ? "png" : (b[0] & 255) === 0x52 ? "webp" : "jpeg";
    pics.createFile(Utilities.newBlob(b, "image/" + type, h + "." + (type === "jpeg" ? "jpg" : type))); n++;
  });
  /* 3. старше последних 30 копий — в корзину */
  var all = [], f = root.getFiles();
  while(f.hasNext()){ var x = f.next(); if(/^Мастерская \d{4}-\d\d-\d\d\.json$/.test(x.getName())) all.push(x); }
  all.sort(function(a, b){ return a.getName() < b.getName() ? 1 : -1; }).slice(KEEP).forEach(function(x){ x.setTrashed(true); });
  ask_("/api/backup/done", {seq:after, photos:n});
  console.log("Готово: записей " + after + ", фото " + n + (left ? ", ещё фото на следующую ночь: " + left : ""));
}
