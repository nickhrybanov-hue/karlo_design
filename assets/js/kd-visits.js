/* Karlo_design — «Карло админ» → «Посещения» (#visits): is the site alive? (owner, Dec 30 2026: «чтобы я видел, сколько за день посещали сайт и с каких стран… лично для меня»)
   Figures: core/stats.mjs (our own counter, no cookies, no outside service). For the master only; Russian only.
   A «человек» is counted once a day; over several days the days are added up. The age of a visitor is not known to any site: said so on the page, never guessed. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const admin = () => !!(window.KDC && KDC.user && KDC.admin && KDC.visits), pl = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };
const people = n => n + " " + pl(n, "человек", "человека", "человек");
const PAGE = {index:"Главная", studio:"Моя мастерская", production:"Продукция", workshop:"Мастерская и занятия", about:"О мастере", lab:"Лаборатория", box:"Коробочки", constructor:"Конструктор", creator:"Создатель", keyholder:"Ключницы", medialab:"Медиалаб", account:"Аккаунт", cabinet:"Кабинет", "cabinet-demo":"Кабинет, пример", app:"Приложение", game:"Игры", "game-catch":"Игра «Поймай»", "game-laser":"Игра «Лазер»", "game-pack":"Игра «Упакуй»", privacy:"Конфиденциальность", master:"Карло админ",
  lahjaideat:"Идеи подарков (fi)", podarki:"Идеи подарков (ru)", "gift-ideas":"Идеи подарков (en)", podarunky:"Идеи подарков (uk)", "lahja-miehelle":"Подарок мужчине (fi)", "lahja-naiselle":"Подарок женщине (fi)", "lahja-lapselle":"Подарок ребёнку (fi)", "yrityslahjat-logolla":"Корпоративные подарки (fi)",
  "kyltit-ja-logot":"Вывески и логотипы (fi)", "laserkaiverrus-tampere":"Гравировка, Тампере (fi)", "laserleikkaus-suomi":"Лазерная резка, Финляндия (fi)", "laserleikkaus-tampere":"Лазерная резка, Тампере (fi)", "personoidut-lahjat":"Именные подарки (fi)", "puiset-rakennussarjat":"Деревянные конструкторы (fi)", puutuotteet:"Изделия из дерева (fi)", "puutyopaja-lapsille-tampere":"Мастерская для детей, Тампере (fi)"};
const FROM = {direct:"Напрямую или по QR-коду", google:"Google", bing:"Bing", duckduckgo:"DuckDuckGo", yandex:"Яндекс", instagram:"Instagram", facebook:"Facebook", whatsapp:"WhatsApp", telegram:"Telegram", tiktok:"TikTok", youtube:"YouTube", etsy:"Etsy", x:"X (Twitter)", ai:"ИИ-помощники"};
const DEV = {phone:"Телефон", computer:"Компьютер", tablet:"Планшет"}, LANG = {ru:"Русский", fi:"Финский", uk:"Украинский", en:"Английский"};
let reg = null; try{ reg = new Intl.DisplayNames(["ru"], {type:"region"}); }catch(e){}
const land = c => c === "?" ? "Не определилась" : `${String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0)))} ${(reg && reg.of(c)) || c}`;
const dt = (d, o) => new Date(d + "T12:00:00Z").toLocaleDateString("ru-RU", Object.assign({timeZone:"UTC"}, o));
let R = null, range = 30, err = "", busy = false;

const list = (x, n) => Array.from({length:n}, (_, i) => { const t = new Date(x + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() - (n - 1 - i)); return t.toISOString().slice(0, 10); });
const sum = (days, k) => { const o = {}; days.forEach(d => Object.entries((R.days[d] || {})[k] || {}).forEach(([v, n]) => o[v] = (o[v] || 0) + n)); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
const num = (days, k) => days.reduce((a, d) => a + ((R.days[d] || {})[k] || 0), 0);
function rows(title, note, L, name, top = 7){
  const all = L.reduce((a, x) => a + x[1], 0), max = L.length ? L[0][1] : 1, S = L.slice(0, top), rest = L.slice(top).reduce((a, x) => a + x[1], 0); if(rest) S.push(["…", rest]);
  return `<div class="ka-card kv-c"><h3>${title}</h3>${S.length ? `<ol class="kv-l">${S.map(([k, n]) => `<li><span>${esc(k === "…" ? "Остальные" : name(k))}</span><b>${n}</b><small>${Math.round(n / all * 100)}%</small><i aria-hidden="true"><u style="width:${Math.max(2, Math.min(100, n / max * 100))}%"></u></i></li>`).join("")}</ol>` : `<p class="ka-note">Пока пусто.</p>`}<p class="ka-note">${note}</p></div>`;
}
/* columns: one series, one colour; the value of every column is in its tip and in the table under the chart */
function columns(P, unit, label){
  const max = Math.max(1, ...P.map(p => p.n)), step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(s => max / s <= 4) || Math.ceil(max / 4), hi = Math.ceil(max / step) * step, T = Array.from({length:Math.round(hi / step) + 1}, (_, i) => i * step), best = P.reduce((a, p, i) => p.n > P[a].n ? i : a, 0), every = Math.ceil(P.length / 6);
  return `<div class="kv-ch" role="group" aria-label="${esc(label)}"><div class="kv-y" aria-hidden="true">${T.map(t => `<span style="bottom:${t / hi * 100}%">${t}</span>`).join("")}</div>
    <div class="kv-p">${T.map(t => `<hr style="bottom:${t / hi * 100}%">`).join("")}<div class="kv-b">${P.map((p, i) => `<button type="button" data-tip="${esc(unit(p.n))}" data-sub="${esc(p.tip)}" aria-label="${esc(p.tip + ": " + unit(p.n))}"><i style="height:${p.n / hi * 100}%"${p.live ? ' class="live"' : ""}></i>${i === best && p.n ? `<b style="bottom:${p.n / hi * 100}%">${p.n}</b>` : ""}</button>`).join("")}</div></div>
    <div class="kv-x" aria-hidden="true">${P.map((p, i) => (P.length - 1 - i) % every === 0 ? `<span style="left:${(i + .5) / P.length * 100}%">${esc(p.x)}</span>` : "").join("")}</div></div>`;
}
const table = (P, h) => `<details class="kv-t"><summary>Показать таблицей</summary><table><thead><tr>${h.map(x => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${P.map(p => `<tr><th scope="row">${esc(p.tip)}</th><td>${p.n}</td>${p.v === undefined ? "" : `<td>${p.v}</td>`}</tr>`).join("")}</tbody></table></details>`;
const tile = (n, l, s) => `<div class="ka-tile"><b>${esc(n)}</b><span>${esc(l)}</span><small>${esc(s)}</small></div>`;
/* one plain sentence: does the site live? The running day is not compared with whole days */
function verdict(){
  const full = list(R.today, 8).slice(0, 7).filter(d => R.since && d >= R.since), t = num([R.today], "people");
  if(!R.since) return "Счётчик только что включён. Первые люди появятся здесь, как только кто-нибудь откроет сайт.";
  if(full.length < 2) return `Счётчик включён ${dt(R.since, {day:"numeric", month:"long"})}, сравнивать пока не с чем. Через пару дней станет видно, растёт сайт или нет.`;
  const avg = num(full, "people") / full.length, a = avg < 10 ? Math.round(avg * 10) / 10 : Math.round(avg);
  return avg < 1 ? "Сайт почти никто не открывает: меньше одного человека в день." : `Сайт живёт: в среднем ${String(a).replace(".", ",")} ${a % 1 ? "человека" : pl(a, "человек", "человека", "человек")} в день. Сегодня ${t > avg ? "уже больше обычного" : "пока " + people(t)}.`;
}
function draw(){
  const box = $("#kaVis"); if(!box) return;
  const seg = `<div class="kv-h"><div class="ka-seg" role="group" aria-label="За сколько дней">${[[7, "7 дней"], [30, "30 дней"], [90, "90 дней"]].map(([n, t]) => `<button type="button" data-kv="${n}" aria-pressed="${n === range}">${t}</button>`).join("")}</div><button type="button" class="ka-ib" data-kv="re" title="Обновить" aria-label="Обновить"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button></div>`;
  if(!R){ box.innerHTML = seg + `<p class="ka-note${err ? " bad" : ""}" role="status">${esc(err || "Считаю посещения…")}</p>`; return; }
  const D = list(R.today, range), y = list(R.today, 2)[0], w = list(R.today, 7), P = D.map(d => ({n:num([d], "people"), v:num([d], "views"), tip:dt(d, {weekday:"short", day:"numeric", month:"long"}) + (d === R.today ? ", сегодня" : ""), x:dt(d, {day:"numeric", month:"short"}), live:d === R.today}));
  const H = Object.fromEntries(sum(D, "hour")), HP = Array.from({length:24}, (_, i) => ({n:H[String(i).padStart(2, "0")] || 0, tip:`${i}:00–${i + 1}:00`, x:i + ":00"})), views = n => n + " " + pl(n, "просмотр", "просмотра", "просмотров"), tot = num(D, "people");
  box.innerHTML = `<p class="kv-v">${esc(verdict())}</p>${err ? `<p class="ka-note bad" role="status">${esc(err)}</p>` : ""}
    <div class="ka-tiles">${tile(R.now, "сейчас на сайте", "за последние 5 минут")}${tile(P[P.length - 1].n, "сегодня", views(P[P.length - 1].v) + " страниц")}${tile(num([y], "people"), "вчера", R.since && y >= R.since ? views(num([y], "views")) + " страниц" : "счётчик ещё не работал")}${tile(num(w, "people"), "за 7 дней", "каждый день считается отдельно")}</div>
    ${seg}
    <div class="ka-card"><h3>Людей в день</h3>${columns(P, people, "Людей в день")}${table(P.slice().reverse(), ["День", "Людей", "Страниц"])}</div>
    <div class="kv-g">
      ${rows("Страны", "По адресу в интернете. С VPN страна будет чужая.", sum(D, "country"), land)}
      ${rows("Откуда пришли", "Первый заход человека за день.", sum(D, "from"), k => FROM[k] || k)}
      ${rows("Что смотрят", "Сколько раз открыли страницу.", sum(D, "page"), k => PAGE[k] || k)}
      <div class="ka-card kv-c"><h3>В какие часы</h3>${columns(HP, views, "Просмотры по часам")}<p class="ka-note">Время финское, просмотры страниц за выбранные дни.</p>${table(HP, ["Час", "Страниц"])}</div>
      ${rows("На чём смотрят", tot ? `Через приложение: ${num(D, "app")}.` : "Телефон, компьютер или планшет.", sum(D, "device"), k => DEV[k] || k)}
      ${rows("Язык сайта", "На каком языке открылся сайт.", sum(D, "lang"), k => LANG[k] || "Другой")}
    </div>
    <div class="ka-card kv-n"><h3>Что важно знать</h3><p class="ka-note"><b>Возраст.</b> Сайт его не видит, и ни один сайт не видит: браузер возраст не сообщает.</p><p class="ka-note"><b>Вас здесь нет.</b> Телефон или компьютер, на котором вы открывали «Карло админ», не считается. Роботы тоже.</p><p class="ka-note"><b>Личных данных нет.</b> Имена и адреса не сохраняются. Поэтому один человек в разные дни считается каждый день заново.</p></div><div class="kv-tip" id="kvTip" hidden><b></b><span></span></div>`;
}
async function load(){
  if(!admin() || busy) return; busy = true; draw();
  try{ R = await KDC.visits(90); err = ""; }catch(e){ err = "Посещения не загрузились. Подождите минуту и нажмите «Обновить»."; }
  busy = false; draw();
}
const on = () => document.documentElement.classList.contains("mt-visits");
let cur = null; function tip(b){ const t = $("#kvTip"); cur = b; if(!t) return; if(!b || !b.isConnected){ t.hidden = true; return; } t.firstChild.textContent = b.dataset.tip; t.lastChild.textContent = b.dataset.sub; t.hidden = false; const r = b.getBoundingClientRect(), i = b.querySelector("i").getBoundingClientRect(), w = t.offsetWidth; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; t.style.top = Math.max(8, i.top - t.offsetHeight - 26) + "px"; }
document.addEventListener("pointerover", e => { if(on()) tip(e.target.closest(".kv-b button")); });
document.addEventListener("focusin", e => { if(on()) tip(e.target.closest(".kv-b button")); });
addEventListener("scroll", () => { if(on() && cur) tip(cur); }, {passive:true});
document.addEventListener("click", e => { const b = e.target.closest("[data-kv]"); if(!b) return; if(b.dataset.kv === "re") return void load(); range = +b.dataset.kv; draw(); const n = $(`#kaVis [data-kv="${range}"]`); if(n) n.focus({preventScroll:true}); });
document.addEventListener("mt:tab", e => { if(e.detail === "visits") load(); });
/* this device belongs to the master: his own visits are never counted (site.js) */
const mine = () => { if(!admin()) return; try{ localStorage.setItem("kd_no_count", "1"); }catch(e){} if(on() && !R) load(); };
document.addEventListener("kdc:change", mine); document.addEventListener("DOMContentLoaded", () => { if(window.KDC && KDC.ready) KDC.ready.then(mine); });
setInterval(() => { if(on() && !document.hidden && !$("#kaVis details[open]")) load(); }, 60000);
window.KDVisits = {load};
})();
