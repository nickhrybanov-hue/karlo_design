/* Karlo_design — «Карло админ» → «Безопасность» (#safe): the second check of the master's sign-in, his password, who came in (core/guard.mjs).
   Owner, Dec 30 2026: «как минимум должно быть две проверки… пароль и потом проверочный код». Nothing is switched on before a code from the
   chosen way was typed in, so the master cannot lock himself out. The app's secret is shown once, drawn here (vendor/qrcode.js), sent nowhere. */
(() => {
"use strict";
const $ = s => document.querySelector(s), esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const admin = () => !!(window.KDC && KDC.user && KDC.admin && KDC.guard);
const ER = {"kd/code":"Код не подошёл. Возьмите новый и попробуйте ещё раз.", "kd/password":"Пароль неверный.", "auth/too-many-requests":"Слишком много попыток. Подождите 15 минут.", "kd/mail-off":"Письмо не ушло: почтовый скрипт ещё старый или не ответил.", "kd/address":"Проверьте адрес почты.", "kd/old":"Время вышло, начните сначала.", "auth/weak-password":"Пароль должен быть не короче 10 знаков.", "auth/network-request-failed":"Нет связи. Попробуйте ещё раз.", unavailable:"Сервер не ответил. Попробуйте ещё раз."};
const WHAT = {pw:"Вход по паролю", app:"Вход: код из приложения", mail:"Вход: код с почты", spare:"Вход: запасной код", bad:"Неверный код", "set-app":"Приложение подключено", "set-mail":"Почта подключена", "off-app":"Приложение отключено", "off-mail":"Почта отключена", "set-pw":"Пароль изменён", out:"Выход на всех устройствах"};
let D = null, step = "", X = {}, err = "", okm = "", busy = false, next = null;
const say = e => ER[(e && e.code) || ""] || "Не получилось. Попробуйте ещё раз.";
/* the workshop's mail script: "old" (does not know the kind «code»), "new", "" (no answer). A wrong number on purpose: nothing is sent */
let src = "";
async function script(){ const u = window.KD_MAIL_ENDPOINT; if(!u) return ""; try{ const j = await (await fetch(u, {method:"POST", headers:{"content-type":"text/plain;charset=utf-8"}, body:JSON.stringify({kind:"code", id:"check", website:""}), signal:AbortSignal.timeout(20000)})).json(); return j.error === "id" ? "new" : "old"; }catch(e){ return ""; } }
async function getSrc(){ if(!src){ const r = await fetch("apps-script/Code.gs?t=" + Date.now()); if(!r.ok) throw {code:"unavailable"}; src = await r.text(); } }
async function askMail(){ const v = await script(); if(v === "old"){ await getSrc(); step = "fix"; } else step = "mail"; return v; }
async function load(){ if(!admin()) return; try{ D = await KDC.guard.read(); err = ""; }catch(e){ err = say(e); } draw(); }
function qr(text){ if(!window.qrcode) return ""; const q = window.qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(); let p = ""; for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) if(q.isDark(r, c)) p += `M${c + 4} ${r + 4}h1v1h-1z`; return `<svg class="gd-qr" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR-код для приложения"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#000"/></svg>`; }
const btn = (k, t, pri) => `<button type="button" class="${pri ? "btn pri sm" : "kh-q"}" data-gd="${k}">${t}</button>`;
const codeForm = (k, t) => `<form class="gd-f" data-gd-f="${k}"><label>Код из 6 цифр<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></label><button class="btn pri sm" type="submit"${busy ? " disabled" : ""}>${t}</button></form>`;
function stepView(){
  if(step === "prove") return `<div class="gd-s"><h3>Подтвердите, что это вы</h3>${D.on ? `<form class="gd-f" data-gd-f="prove"><label>Способ<select name="way">${D.app ? `<option value="app">Приложение</option>` : ""}${D.mail ? `<option value="mail">Почта ${esc(D.mail)}</option>` : ""}<option value="spare">Запасной код</option></select></label><label>Код<input name="code" autocomplete="one-time-code" maxlength="14" required></label><button class="btn pri sm" type="submit">Подтвердить</button></form>${D.mail ? btn("send", "Прислать код на почту") : ""}` : `<form class="gd-f" data-gd-f="prove"><label>Ваш пароль от сайта<input name="password" type="password" autocomplete="current-password" required></label><button class="btn pri sm" type="submit">Подтвердить</button></form>`}${btn("no", "Отмена")}</div>`;
  if(step === "app") return `<div class="gd-s"><h3>Подключаем Google Authenticator</h3><ol><li>Установите на телефон приложение Google Authenticator (бесплатно, App Store или Google Play).</li><li>В приложении нажмите «+», затем «Сканировать QR-код», и наведите на картинку.</li><li>Приложение покажет 6 цифр. Введите их ниже.</li></ol><div class="gd-q">${qr(X.uri)}<div><p>Открыли эту страницу на том же телефоне?</p><a class="btn sm" href="${esc(X.uri)}">Открыть в приложении</a><p>Или введите ключ в приложении вручную:</p><code>${esc(X.secret.match(/.{4}/g).join(" "))}</code></div></div>${codeForm("app-ok", "Включить")}${btn("no", "Отмена")}</div>`;
  if(step === "mail") return `<div class="gd-s"><h3>Код на почту</h3><form class="gd-f" data-gd-f="mail"><label>Адрес почты<input name="to" type="email" autocomplete="email" value="${esc(D.mail ? "" : D.own)}" required></label><button class="btn pri sm" type="submit">Прислать код</button></form>${btn("no", "Отмена")}</div>`;
  if(step === "fix") return `<div class="gd-s"><h3>Почта пока не умеет присылать коды</h3><p>Письма с сайта отправляет ваш скрипт в Google. Там стоит старая версия, поэтому код не приходит. Обновите её один раз, лучше с компьютера. Это займёт несколько минут.</p><ol>
<li>Нажмите кнопку «Скопировать новый код» ниже.</li><li>Откройте в новой вкладке <b>script.google.com</b>. Войдите в тот Google-аккаунт, куда приходят заказы.</li><li>Откройте проект, который принимает заказы (например, «Karlo заказы»).</li><li>Щёлкните по тексту кода. Нажмите Ctrl+A, затем Ctrl+V. На Mac: Cmd+A, затем Cmd+V. Старый текст заменится новым.</li><li>Нажмите значок дискеты «Сохранить».</li><li>Справа вверху: «Начать развертывание», затем «Управление развертываниями».</li><li>Нажмите карандаш. В поле «Версия» выберите «Новая версия». Нажмите «Развернуть».</li><li>Если Google попросит разрешение, выберите свой аккаунт и разрешите.</li><li>Вернитесь сюда и нажмите «Проверить».</li></ol><p>Важно: не выбирайте «Новое развертывание». У него будет другой адрес, и сайт его не увидит.</p><div class="gd-b">${btn("copy", "Скопировать новый код", true)}${btn("check", "Проверить")}${btn("no", "Отмена")}</div></div>`;
  if(step === "mail2") return `<div class="gd-s"><h3>Письмо отправлено на ${esc(X.sent)}</h3><p>Введите код из письма. Если письма нет, посмотрите в «Спаме».</p>${codeForm("mail-ok", "Включить")}${btn("no", "Отмена")}</div>`;
  if(step === "spare") return `<div class="gd-s gd-sp"><h3>Запасные коды</h3><p>Они нужны, если телефон потерян. Каждый срабатывает один раз. Сейчас вы видите их единственный раз: запишите на бумагу и никому не показывайте.</p><ol>${X.spare.map(s => `<li><code>${esc(s)}</code></li>`).join("")}</ol>${btn("print", "Напечатать")}${btn("saved", "Я сохранил", true)}</div>`;
  if(step === "pw") return `<div class="gd-s"><h3>Новый пароль</h3><form class="gd-f" data-gd-f="pw"><label>Не короче 10 знаков<input name="password" type="password" autocomplete="new-password" minlength="10" required></label><label>Ещё раз<input name="again" type="password" autocomplete="new-password" required></label><button class="btn pri sm" type="submit">Сохранить</button></form>${btn("no", "Отмена")}</div>`;
  return "";
}
function draw(){
  const b = $("#gdBox"); if(!b) return; if(!D){ b.innerHTML = `<p class="gd-e">${esc(err || "Загружаю…")}</p>`; return; }
  const card = (ic, h, on, t, a) => `<article class="gd-c${on ? " on" : ""}"><i aria-hidden="true">${ic}</i><div><h3>${h} <span>${on ? "включено" : "не включено"}</span></h3><p>${t}</p><p class="gd-b">${a}</p></div></article>`;
  b.innerHTML = `<div class="gd-top ${D.on ? "on" : "off"}"><b>${D.on ? "Вход защищён двумя проверками" : "Сейчас вход только по паролю"}</b><p>${D.off ? "Вторая проверка выключена аварийным переключателем в настройках сервера." : D.on ? "Сначала пароль, потом код. На этом устройстве код спросят снова через 7 дней." : "Подключите приложение или почту. С этого момента одного пароля для входа будет мало."}</p></div>
  ${stepView()}<p class="gd-e" role="alert">${esc(err)}</p><p class="gd-o" role="status">${esc(okm)}</p>
  ${step ? "" : `<div class="gd-l">
  ${card("📱", "Google Authenticator", D.app, "Код из приложения на телефоне. Работает без интернета и без СМС, бесплатно. Самый надёжный способ.", D.app ? btn("app", "Сменить телефон") + btn("app-off", "Отключить") : btn("app", "Подключить", true))}
  ${card("✉️", "Код на почту", D.mail, D.mail ? "Письма приходят на " + esc(D.mail) + "." : "Письмо с кодом из 6 цифр.", D.mail ? btn("mail", "Сменить адрес") + btn("mail-off", "Отключить") : btn("mail", "Подключить", true))}
  ${card("💬", "СМС на номер", false, "Пока не подключено: каждое СМС платное, нужен отдельный сервис.", "")}
  ${D.on ? card("🗝️", "Запасные коды", D.spare > 0, `Осталось: ${D.spare} из 10. На случай, если телефон потерян.`, btn("spare", "Сделать новые")) : ""}
  ${`<article class="gd-c on"><i aria-hidden="true">🔑</i><div><h3>Пароль</h3><p>Не короче 10 знаков и только для этого сайта.</p><p class="gd-b">${btn("pw", "Сменить пароль")}${D.on ? btn("out", "Выйти на всех устройствах") : ""}</p></div></article>`}</div>
  <h3 class="gd-h">Кто входил</h3>${D.log.length ? `<ul class="gd-log">${D.log.map(l => `<li class="${l.what === "bad" ? "bad" : ""}"><time>${new Date(l.at).toLocaleString("ru-RU", {day:"numeric", month:"short", hour:"2-digit", minute:"2-digit"})}</time><b>${esc(l.what === "spare" ? "Запасной код" : WHAT[l.what] || l.what)}</b><span>${esc([l.device, l.country].filter(Boolean).join(" · "))}</span></li>`).join("")}</ul>` : "<p>Пока пусто: список начинается с сегодняшнего дня.</p>"}`}`;
}
async function run(f){ if(busy) return; busy = true; err = ""; okm = ""; const b = $("#gdBox"); b.setAttribute("aria-busy", "true");
  try{ await f(); }catch(e){ if(e && e.code === "kd/prove"){ next = f; step = "prove"; } else err = say(e); }
  busy = false; b.removeAttribute("aria-busy"); draw(); const i = b.querySelector(".gd-s input"); if(i) i.focus({preventScroll:true}); const s = b.querySelector(".gd-s"); if(s && s.getBoundingClientRect().top < 0) s.scrollIntoView({block:"start"}); }
async function done(j, t){ X = j; okm = t; step = j.spare ? "spare" : ""; D = await KDC.guard.read(); }
const ASK = {"app-off":"Отключить вход через приложение?", "mail-off":"Отключить код на почту?", out:"Выйти на всех остальных устройствах?", spare:"Сделать новые запасные коды? Старые перестанут работать."};
const DO = {
  app:async () => { X = await KDC.guard.act({a:"app"}); step = "app"; }, mail:async () => { await KDC.guard.act({a:"fresh"}); await askMail(); },
  check:async () => { const v = await askMail(); if(v === "new") okm = "Скрипт обновлён. Теперь введите адрес почты."; else if(v === "old") err = "Пока отвечает старая версия. Проверьте шаг 7: карандаш, «Новая версия», «Развернуть»."; else { step = "fix"; err = "Скрипт не ответил. Подождите минуту и проверьте ещё раз."; } },
  "app-off":async () => done(await KDC.guard.act({a:"app-off"}), "Приложение отключено."), "mail-off":async () => done(await KDC.guard.act({a:"mail-off"}), "Почта отключена."),
  spare:async () => done(await KDC.guard.act({a:"spare"}), "Новые коды готовы."), out:async () => done(await KDC.guard.act({a:"out"}), "Готово: на других устройствах нужно войти заново."),
  pw:async () => { await KDC.guard.act({a:"fresh"}); step = "pw"; },
  send:async () => { await KDC.guard.act({a:"send"}); okm = "Письмо отправлено на " + D.mail + "."; }
};
document.addEventListener("click", e => { const b = e.target.closest("#gdBox [data-gd]"); if(!b) return; const k = b.dataset.gd;
  if(k === "no" || k === "saved"){ step = ""; X = {}; next = null; err = ""; draw(); return; } if(k === "print"){ const w = open("", "_blank"); if(w){ w.document.title = "Karlo_design"; const h = w.document.createElement("pre"); h.style.font = "20px/1.8 monospace"; h.textContent = "Karlo_design · запасные коды\n\n" + X.spare.join("\n"); w.document.body.append(h); w.print(); } return; }
  if(k === "copy"){ navigator.clipboard.writeText(src).then(() => { okm = "Код скопирован. Переходите к шагу 2."; err = ""; draw(); }, () => { err = "Браузер не дал скопировать. Откройте эту страницу в Chrome или Safari."; draw(); }); return; }
  if(ASK[k] && !confirm(ASK[k])) return; run(DO[k]); });
document.addEventListener("submit", e => { const f = e.target.closest("[data-gd-f]"); if(!f) return; e.preventDefault(); const k = f.dataset.gdF, v = Object.fromEntries(new FormData(f));
  if(k === "pw" && v.password !== v.again){ err = "Пароли не совпадают."; draw(); return; }
  run(async () => {
    if(k === "prove"){ await KDC.guard.act(Object.assign({a:"prove"}, v)); step = ""; const n = next; next = null; D = await KDC.guard.read(); if(n) await n(); }
    if(k === "app-ok") await done(await KDC.guard.act({a:k, code:v.code}), "Приложение подключено.");
    if(k === "mail"){ try{ X = await KDC.guard.act({a:"mail", to:v.to, lang:"ru"}); step = "mail2"; }catch(e){ if(e && e.code === "kd/mail-off" && await script() === "old"){ await getSrc(); step = "fix"; } throw e; } }
    if(k === "mail-ok") await done(await KDC.guard.act({a:k, code:v.code}), "Почта подключена.");
    if(k === "pw"){ await KDC.guard.act({a:"pw", password:v.password}); step = ""; okm = "Пароль изменён."; D = await KDC.guard.read(); }
  }); });
document.addEventListener("mt:tab", e => { if(e.detail === "safe" && !step) load(); });
})();
