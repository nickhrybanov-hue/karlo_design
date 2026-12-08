/* Karlo_design — the offline archive viewer. admin.js puts this script inside every «Karlo archive» file
   (karlo-archive-YYYY-MM-DD.html) together with the data, so the file opens in any browser, without internet
   and without any service. The same file is read back by «Restore from the archive» in admin.html. */
(function(){
"use strict";
var raw = document.getElementById("karlo-data");
var A = JSON.parse(raw.textContent), D = A.docs || {};
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
function img(s){ return typeof s === "string" && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : ""; }
function ms(v){ return v && typeof v === "object" && typeof v.__ts === "number" ? v.__ts : null; }
function day(v){ var t = ms(v); return t ? new Date(t).toLocaleDateString("ru-RU") : (typeof v === "string" ? v : "—"); }
function kids(prefix, depth){
  return Object.keys(D).filter(function(p){ return p.indexOf(prefix) === 0 && p.split("/").length === depth; })
    .map(function(p){ var o = D[p], r = {}; for(var k in o) r[k] = o[k]; r._id = p.split("/").pop(); r._path = p; return r; });
}
var students = kids("students/", 2), users = kids("users/", 2), orders = kids("orders/", 2), certs = kids("certs/", 2);
var h = [];
h.push('<header><h1>Karlo_design · архив</h1><p>Сделан ' + esc(new Date(A.made).toLocaleString("ru-RU")) + ' · документов: ' + Object.keys(D).length +
  ' · учеников: ' + students.length + ' · заказов: ' + orders.length + '</p><p class="m">Этот файл открывается без интернета. Чтобы вернуть данные на сайт: админка → «Архив» → «Восстановить из архива».</p></header>');
h.push('<h2>Ученики Workshop</h2>');
if(!students.length) h.push('<p class="m">Нет.</p>');
students.forEach(function(s){
  var posts = kids(s._path + "/posts/", 4).sort(function(a, b){ return (ms(b.at) || 0) - (ms(a.at) || 0); });
  var stars = kids(s._path + "/stars/", 4);
  var name = [s.first, s.last].filter(Boolean).join(" ");
  h.push('<section class="st"><div class="id">' + (img(s.photo) ? '<img class="ava" src="' + img(s.photo) + '" alt="">' : '<span class="ava">' + esc((s.first || "?").charAt(0)) + '</span>') +
    '<div><b>' + esc(name) + '</b> <span class="lv">L' + (1 + Math.floor(stars.length / 10)) + '</span> ★ ' + stars.length +
    '<br><small>' + esc(s.contact) + ' · с ' + esc(day(s.createdAt)) + (s.motto ? ' · «' + esc(s.motto) + '»' : '') + '</small></div></div>');
  if(stars.length) h.push('<p class="m">Звёзды: ' + stars.map(function(x){ return esc(day(x.at)) + (x.note ? ' — ' + esc(x.note) : ''); }).join('; ') + '</p>');
  h.push('<div class="grid">' + posts.map(function(p){
    return '<figure>' + (img(p.img) ? '<img src="' + img(p.img) + '" alt="" loading="lazy">' : '') + '<figcaption><b>' + esc(p.title) + '</b> <small>' + esc(p.day || day(p.at)) + '</small><br>' + esc(p.text) + '</figcaption></figure>';
  }).join("") + '</div></section>');
});
h.push('<h2>«Моя мастерская» — дети</h2>');
var kk = kids("users/", 4).filter(function(k){ return k._path.split("/")[2] === "kids"; });
h.push(kk.length ? '<table><tr><th>Ник</th><th>Возраст</th><th>Родитель</th><th>Звёзды</th></tr>' + kk.map(function(k){
  var u = D["users/" + k._path.split("/")[1]] || {};
  return '<tr><td>' + esc(k.nick) + '</td><td>' + esc(k.age) + '</td><td>' + esc(u.email || u.name) + '</td><td>' + kids(k._path + "/stars/", 6).length + '</td></tr>';
}).join("") + '</table>' : '<p class="m">Нет.</p>');
h.push('<h2>Клиенты</h2>');
h.push(users.length ? '<table><tr><th>Имя</th><th>E-mail</th><th>Телефон</th><th>Адрес</th></tr>' + users.map(function(u){
  var a = u.address || {}; return '<tr><td>' + esc(u.name) + '</td><td>' + esc(u.email) + '</td><td>' + esc(u.phone) + '</td><td>' + esc([a.street, a.zip, a.city, a.country].filter(Boolean).join(", ")) + '</td></tr>';
}).join("") + '</table>' : '<p class="m">Нет.</p>');
h.push('<h2>Заказы</h2>');
h.push(orders.length ? '<table><tr><th>Заказ</th><th>Дата</th><th>Клиент</th><th>Итого</th><th>Статус</th></tr>' + orders.map(function(o){
  return '<tr><td>' + esc(o.num || o._id) + '</td><td>' + esc(day(o.createdAt)) + '</td><td>' + esc((o.customer && (o.customer.name || o.customer.email)) || o.name || o.email) + '</td><td>' + esc(o.total) + '</td><td>' + esc(o.status) + '</td></tr>';
}).join("") + '</table>' : '<p class="m">Нет.</p>');
h.push('<h2>Сертификаты</h2>');
h.push(certs.length ? '<table><tr><th>Код</th><th>Имя</th><th>Скидка</th><th>Статус</th><th>Дата</th></tr>' + certs.map(function(c){
  return '<tr><td>' + esc(c._id) + '</td><td>' + esc(c.name) + '</td><td>' + esc(c.pct) + ' %</td><td>' + esc(c.status) + '</td><td>' + esc(day(c.createdAt)) + '</td></tr>';
}).join("") + '</table>' : '<p class="m">Нет.</p>');
document.getElementById("app").innerHTML = h.join("");
})();
