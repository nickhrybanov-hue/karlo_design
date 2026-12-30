/* Karlo_design — the second step of the master's sign-in: the window that asks for a code (core/guard.mjs).
   Loaded by kd-core.js only when the server answers «need: code» after a right password; every sign-in form of the site gets it that way.
   KDCode.ask({ticket, ways, mail}, post) → the server's answer with the token; closed → an error with the code «kd/cancel». */
(() => {
"use strict";
const T = {
ru:{h:"Проверочный код", app:"Приложение", mail:"Почта", spare:"Запасной код", papp:"Откройте Google Authenticator и введите 6 цифр для Karlo_design.", pmail:"Код из 6 цифр придёт на {m}.", pmail2:"Письмо отправлено на {m}. Код действует 10 минут. Если письма нет, посмотрите в «Спаме».", pspare:"Введите один из запасных кодов. Каждый срабатывает один раз.", send:"Прислать код", again:"Прислать ещё раз", go:"Войти", no:"Отмена", code:"Код", other:"Другой способ:", e_code:"Код не подошёл. Проверьте цифры или возьмите новый код.", e_many:"Слишком много попыток. Подождите 15 минут.", e_mail:"Письмо не ушло. Выберите другой способ.", e_old:"Время вышло. Закройте окно и войдите ещё раз.", e_net:"Нет связи. Попробуйте ещё раз."},
uk:{h:"Код перевірки", app:"Застосунок", mail:"Пошта", spare:"Запасний код", papp:"Відкрийте Google Authenticator і введіть 6 цифр для Karlo_design.", pmail:"Код із 6 цифр надійде на {m}.", pmail2:"Лист надіслано на {m}. Код діє 10 хвилин. Якщо листа немає, перевірте «Спам».", pspare:"Введіть один із запасних кодів. Кожен спрацьовує один раз.", send:"Надіслати код", again:"Надіслати ще раз", go:"Увійти", no:"Скасувати", code:"Код", other:"Інший спосіб:", e_code:"Код не підійшов. Перевірте цифри або візьміть новий код.", e_many:"Забагато спроб. Зачекайте 15 хвилин.", e_mail:"Лист не надіслано. Оберіть інший спосіб.", e_old:"Час вийшов. Закрийте вікно й увійдіть ще раз.", e_net:"Немає зв'язку. Спробуйте ще раз."},
fi:{h:"Vahvistuskoodi", app:"Sovellus", mail:"Sähköposti", spare:"Varakoodi", papp:"Avaa Google Authenticator ja kirjoita Karlo_designin 6 numeroa.", pmail:"6-numeroinen koodi lähetetään osoitteeseen {m}.", pmail2:"Viesti on lähetetty osoitteeseen {m}. Koodi on voimassa 10 minuuttia. Tarkista myös roskaposti.", pspare:"Kirjoita yksi varakoodeistasi. Jokainen toimii kerran.", send:"Lähetä koodi", again:"Lähetä uudelleen", go:"Kirjaudu", no:"Peruuta", code:"Koodi", other:"Toinen tapa:", e_code:"Koodi ei kelpaa. Tarkista numerot tai ota uusi koodi.", e_many:"Liian monta yritystä. Odota 15 minuuttia.", e_mail:"Viestiä ei voitu lähettää. Valitse toinen tapa.", e_old:"Aika loppui. Sulje ikkuna ja kirjaudu uudelleen.", e_net:"Ei yhteyttä. Yritä uudelleen."},
en:{h:"Verification code", app:"App", mail:"E-mail", spare:"Spare code", papp:"Open Google Authenticator and enter the 6 digits for Karlo_design.", pmail:"A 6-digit code will be sent to {m}.", pmail2:"The letter was sent to {m}. The code works for 10 minutes. Look in the spam folder too.", pspare:"Enter one of your spare codes. Each works once.", send:"Send the code", again:"Send again", go:"Sign in", no:"Cancel", code:"Code", other:"Another way:", e_code:"The code did not match. Check the digits or take a new code.", e_many:"Too many tries. Wait 15 minutes.", e_mail:"The letter could not be sent. Choose another way.", e_old:"Time is up. Close this window and sign in again.", e_net:"No connection. Please try again."}};
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
function css(){ if(document.getElementById("kdCodeCss")) return; const l = document.createElement("link"); l.id = "kdCodeCss"; l.rel = "stylesheet"; l.href = "assets/css/kd-code.css?v=gd1"; document.head.append(l); }
const say = (t, e) => { const c = (e && e.code) || ""; return c === "kd/code" ? t.e_code : c === "auth/too-many-requests" ? t.e_many : c === "kd/mail-off" ? t.e_mail : c === "kd/ticket" ? t.e_old : t.e_net; };
window.KDCode = {ask(j, post){
  css(); const t = T[(window.KD && KD.lang) || document.documentElement.lang] || T.en, d = document.createElement("dialog"), $ = s => d.querySelector(s); let way = j.ways[0], sent = false, busy = false, done = false;
  d.className = "kcd"; d.setAttribute("aria-labelledby", "kcdH");
  const text = () => esc(way === "app" ? t.papp : way === "mail" ? (sent ? t.pmail2 : t.pmail).replace("{m}", j.mail) : t.pspare), wait = () => way === "mail" && !sent;
  function draw(er){
    d.innerHTML = `<form novalidate><h2 id="kcdH">${esc(t.h)}</h2><p>${text()}</p>
      ${wait() ? "" : `<label><span>${esc(t.code)}</span><input name="code" ${way === "spare" ? `autocomplete="off" autocapitalize="characters" maxlength="14"` : `inputmode="numeric" autocomplete="one-time-code" maxlength="7"`} required></label>`}
      <p class="kcd-e" role="alert">${esc(er || "")}</p>
      <button class="btn pri" type="submit"${busy ? " disabled" : ""}><span>${esc(wait() ? t.send : t.go)}</span></button>
      ${way === "mail" && sent ? `<button class="kcd-l" type="button" data-k="again">${esc(t.again)}</button>` : ""}
      ${j.ways.length > 1 ? `<p class="kcd-o">${esc(t.other)} ${j.ways.filter(w => w !== way).map(w => `<button class="kcd-l" type="button" data-w="${w}">${esc(t[w])}</button>`).join(" ")}</p>` : ""}
      <button class="kcd-l kcd-x" type="button" data-k="no">${esc(t.no)}</button></form>`;
    const i = $("input") || $(".btn"); if(i) i.focus();
  }
  return new Promise((res, rej) => {
    const end = (f, v) => { if(done) return; done = true; try{ d.close(); }catch(e){} d.remove(); f(v); }, cancel = () => end(rej, Object.assign(new Error("cancel"), {code:"kd/cancel"}));
    async function letter(){ busy = true; draw(); try{ await post("/api/login/mail", {ticket:j.ticket, lang:(window.KD && KD.lang) || "ru"}); sent = true; busy = false; draw(); }catch(e){ busy = false; draw(say(t, e)); } }
    d.addEventListener("submit", async e => { e.preventDefault(); if(busy) return; if(wait()) return letter();
      const v = $("input").value.trim(); if(v.replace(/\W/g, "").length < 6) return draw(t.e_code); busy = true; $(".btn").disabled = true;
      try{ end(res, await post("/api/login/code", {ticket:j.ticket, way, code:v})); }catch(x){ busy = false; draw(say(t, x)); } });
    d.addEventListener("click", e => { const b = e.target.closest("button[data-k],button[data-w]"); if(!b || busy) return; if(b.dataset.w){ way = b.dataset.w; draw(); } else if(b.dataset.k === "again") letter(); else cancel(); });
    d.addEventListener("cancel", e => { e.preventDefault(); cancel(); });
    document.body.append(d); draw(); d.showModal(); const i = $("input"); if(i) i.focus();
  });
}};
})();
