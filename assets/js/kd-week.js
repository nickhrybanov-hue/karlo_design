/* Karlo_design — one piece at a time, one a week (owner, Dec 30 2026: «Для учеников изделия они могут выбирать один раз в неделю… если в его
   работах висит какое-то изделие и оно не законченное, нету фотографии… он не может следующее изделие добавить. Он может всё поклацать, но когда
   нажимает «Добавить в мои работы», ему окошко высвечивается, что у вас есть незаконченное изделие»).
   Everybody may look and set up; only «Add to my works» asks here. The master is never held. The core checks the same (core/app.mjs tooSoon).
     KDWeek.of(works, skipId) → null | {why:"unfinished", w} | {why:"week", until}     KDWeek.stop(why, skipId) → true = the window is open, do not add */
(() => {
"use strict";
const DAYS = 7, D = {
  en:{pa:"It is waiting for you: tap its card, check it and confirm. If you changed your mind, remove it with the basket on its card and choose another one.", t:"You have an unfinished piece", p:"It is waiting for a parent: the parent has to look at it and pay. If you changed your mind, remove it with the basket on its card and choose another one.", d:"Make it in class, take a photo and add it to the card. Then you can choose the next one.",
    wt:"One piece a week", w:"You have already chosen a piece this week. The next one can be added from {d}.", look:"You can look at everything and set it up at any time.", show:"Show my piece", ok:"OK"},
  fi:{pa:"Se odottaa sinua: napauta korttia, tarkista ja vahvista. Jos muutit mielesi, poista työ kortin roskakorista ja valitse toinen.", t:"Sinulla on keskeneräinen työ", p:"Se odottaa vanhempaa: vanhempi katsoo työn ja maksaa sen. Jos muutit mielesi, poista työ kortin roskakorista ja valitse toinen.", d:"Tee se tunnilla, ota kuva ja lisää se korttiin. Sitten voit valita seuraavan.",
    wt:"Yksi työ viikossa", w:"Olet jo valinnut työn tällä viikolla. Seuraavan voi lisätä {d} alkaen.", look:"Katsella ja muokata voit milloin vain.", show:"Näytä työni", ok:"Selvä"},
  ru:{pa:"Оно ждёт вас: нажмите на карточку, проверьте и подтвердите. Если передумали, уберите его корзинкой на карточке и выберите другое.", t:"У тебя есть незаконченное изделие", p:"Оно ждёт родителя: родитель должен посмотреть его и оплатить. Если передумал(а), убери его корзинкой на карточке и выбери другое.", d:"Сделай его на занятии, сфотографируй и добавь фото на карточку. Потом можно выбрать следующее.",
    wt:"Одно изделие в неделю", w:"На этой неделе ты уже выбрал(а) изделие. Следующее можно добавить с {d}.", look:"Смотреть и настраивать можно всё и всегда.", show:"Показать изделие", ok:"Понятно"},
  uk:{pa:"Він чекає на вас: натисніть на картку, перевірте й підтвердьте. Якщо передумали, приберіть його кошиком на картці й оберіть інший.", t:"У тебе є незакінчений виріб", p:"Він чекає на батьків: вони мають подивитися його й оплатити. Якщо передумав(ла), прибери його кошиком на картці та обери інший.", d:"Зроби його на занятті, сфотографуй і додай фото на картку. Потім можна обрати наступний.",
    wt:"Один виріб на тиждень", w:"Цього тижня ти вже обрав(ла) виріб. Наступний можна додати з {d}.", look:"Дивитися й налаштовувати можна все й завжди.", show:"Показати виріб", ok:"Зрозуміло"}
};
const lang = () => (window.KD && KD.lang) || "en", tx = k => (D[lang()] || D.en)[k];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const date = ms => new Date(ms).toLocaleDateString({uk:"uk-UA", ru:"ru-RU", fi:"fi-FI"}[lang()] || "en-GB", {day:"numeric", month:"long"});
const master = () => !!(window.KDC && KDC.user && KDC.admin);
function of(works, skip){
  const L = (works || []).filter(w => w && w.id && w.id !== skip), w = L.find(x => x.status !== "done"); if(w) return {why:"unfinished", w};
  /* whole days: chosen on a Monday evening → the next one from the start of next Monday */
  const last = Math.max(0, ...L.map(x => +x.created || 0)); if(!last) return null;
  const d = new Date(last); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + DAYS); return Date.now() < +d ? {why:"week", until:+d} : null;
}
let dlg = null, now = null;
function paint(){
  const w = now.w, open = now.why === "unfinished", name = w ? (typeof w.name === "object" && w.name ? w.name[lang()] || w.name.en || "" : w.name || "") : "";
  const pic = w && typeof w.thumb === "string" && /^(data:image\/|https?:\/\/|blob:|img\/|assets\/)/.test(w.thumb) ? `<img src="${esc(w.thumb)}" alt="">` : `<span aria-hidden="true">✦</span>`;
  dlg.innerHTML = `<div class="sp-db"><h2 id="kdWkT">${esc(tx(open ? "t" : "wt"))}</h2>${w ? `<div class="sp-item"><div class="sp-th">${pic}</div><div class="sp-it"><b>${esc(name)}</b></div></div>` : ""}
    <p>${esc(!open ? tx("w").replace("{d}", now.until ? date(now.until) : "—") : w && w.status === "task" ? tx("d") : w ? tx(window.KDC && KDC.user && KDC.nopc ? "pa" : "p") : tx("d"))}</p><p class="sp-dn">${esc(tx("look"))}</p>
    <div class="sp-acts">${w ? `<button type="button" class="btn pri" data-wk="show">${esc(tx("show"))}</button>` : ""}<button type="button" class="btn${w ? "" : " pri"}" data-wk="ok">${esc(tx("ok"))}</button></div></div>`;
}
function show(){
  const id = now.w.id, S = window.KDStudent; dlg.close();
  /* taken off the cabinet although not finished: put it back, or its photo could never be added */
  if(now.w.hidden) S.update(s => { const x = s.works.find(q => q && q.id === id); if(x) x.hidden = false; });
  if(!document.getElementById("scTasks")){ location.href = "studio.html#me"; return; }
  S.render(); setTimeout(() => { const c = document.querySelector(`#scTasks [data-id="${CSS.escape(id)}"]`); if(c) c.scrollIntoView({behavior:window.KD && KD.reduce && KD.reduce.matches ? "auto" : "smooth", block:"center"}); }, 60);
}
function stop(why, skip){
  if(master() || !window.KDStudent) return false;
  const r = of(KDStudent.state().works, skip); if(!r && !why) return false;
  now = r || {why};   /* the core refused: another phone of the same student was quicker */
  if(!dlg){ dlg = document.createElement("dialog"); dlg.className = "sp-dlg sp-rmd kd-wk"; dlg.setAttribute("aria-labelledby", "kdWkT"); document.body.appendChild(dlg);
    dlg.addEventListener("click", e => { const b = e.target.closest("[data-wk]"); if(b && b.dataset.wk === "show") show(); else if(b || e.target === dlg) dlg.close(); });
    if(window.KD && KD.onLang) KD.onLang(() => { if(dlg.open) paint(); }); }
  paint(); if(!dlg.open) dlg.showModal(); return true;
}
window.KDWeek = {of, stop, days:DAYS};
})();
