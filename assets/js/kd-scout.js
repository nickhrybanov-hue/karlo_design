/* Karlo_design — «Карло админ» → «Разведчик трендов» (#scout). Data: core/scout.mjs (KDC.scout). Owner, Dec 30 2026: «раз в неделю давать мне промты,
   чтобы я генерировал эти изделия и публиковал… так, чтобы это шикарно смотрелось». Russian only, the master only.
   Honest words: places in search suggestions, never «sales»; a source that did not answer is said so. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const pl = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };
const admin = () => !!(window.KDC && KDC.user && KDC.admin && KDC.scout), dt = d => new Date(d + "T12:00:00Z").toLocaleDateString("ru-RU", {day:"numeric", month:"long", timeZone:"UTC"});
const MK = {fi:["🇫🇮", "Финляндия"], ru:["🇫🇮", "Финляндия, по-русски"], en:["🇺🇸", "США"], de:["🇩🇪", "Германия"], sv:["🇸🇪", "Швеция"]}, SRC = {google:"Google: что вводят в поиск", youtube:"YouTube", trends:"Google Trends", shop:"Магазин деревянных моделей", wiki:"Wikipedia: интерес к темам"};
let R = null, err = "", mk = "fi", week = "", busy = "", chat = [], names = {}, open = -1;
const up = g => g === "new" ? `<em class="sc-up">новое</em>` : g > 0 ? `<em class="sc-up">растёт</em>` : g < 0 ? `<em class="sc-dn">тише</em>` : "";
const RADAR = `<div class="sc-radar" aria-hidden="true"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="32"/><path d="M8 100h184M100 8v184"/></svg><i></i><b style="left:64%;top:28%"></b><b style="left:30%;top:42%;animation-delay:1.3s"></b><b style="left:58%;top:70%;animation-delay:2.4s"></b></div>`;
function idea(x, i){
  const done = R.used.includes(x.id), o = open === i;
  return `<article class="sc-id${done ? " done" : ""}"><header><span class="sc-n">${i + 1}</span><div><h4>${esc(x.title)}</h4><small>${esc(x.who || "")}${x.by === "ai" ? " · придумал наш ИИ" : ""}</small></div></header>
    <p>${esc(x.text)}</p><ul class="sc-why" aria-label="Почему">${x.why.map(w => `<li>${esc(w)}</li>`).join("")}</ul>
    <div class="sc-b"><button type="button" class="btn pri" data-sc="copy" data-i="${i}">Скопировать промт</button><button type="button" class="kh-q" data-sc="show" data-i="${i}" aria-expanded="${o}">${o ? "Скрыть" : "Прочитать"}</button><button type="button" class="kh-q${done ? " on" : ""}" data-sc="used" data-i="${i}" aria-pressed="${done}">${done ? "✓ Сделано" : "Отметить сделанным"}</button></div>
    ${o ? `<p class="sc-pr" lang="en">${esc(x.prompt)}</p>` : ""}</article>`;
}
function bars(L){ const max = Math.max(1, ...L.map(x => x.s)); return `<ol class="sc-l">${L.map(x => `<li><span><b>${esc(x.t)}</b><small>${esc(R.dirs[x.dir] || "")}</small></span>${up(x.g)}<i aria-hidden="true"><u style="width:${Math.round(x.s / max * 100)}%"></u></i></li>`).join("")}</ol>`; }
function facts(){
  const r = R && R.rep; if(!r) return "Первый обзор ещё не готов."; const L = [`Обзор недели с ${dt(r.w)}${r.first ? " (первый, сравнить не с чем)" : ""}.${r.base ? ` Фразы поиска собраны ${r.base}, свежих Google не даёт.` : ""}`];
  for(const m in r.top) L.push(`${MK[m][1]}, чаще в подсказках: ` + r.top[m].map(x => x.t + (x.g === "new" ? " (новое)" : x.g > 0 ? " (растёт)" : "")).join("; "));
  if(r.rise.length) L.push("Растёт: " + r.rise.map(x => x.t).join("; ")); L.push("Праздники: " + (r.season.map(s => `${s.ru} ${s.at}`).join("; ") || "ближайших нет")); L.push("Темы Wikipedia: " + (r.themes.map(t => `${t.t} ${t.g > 0 ? "+" : ""}${t.g}%`).join(", ") || "нет данных"));
  L.push("Бестселлеры магазина деревянных моделей: " + (r.shop.bestsellers || []).join(", ")); L.push("На нашем сайте открывали: " + (r.site.seen.map(([k, n]) => `${names[k] || k} (${n})`).join(", ") || "пока нет данных")); L.push("На нашем сайте искали: " + (r.site.find.map(([k, n]) => `${k} (${n})`).join(", ") || "пока нет данных"));
  L.push("Идеи недели: " + r.ideas.map((x, i) => `${i + 1}. ${x.title}: ${x.why.join(", ")}`).join("; ")); return L.join("\n").slice(0, 11500);
}
function draw(){
  const box = $("#kaSc"); if(!box) return; const r = R && R.rep, s = R && R.sweep, going = s && s.i < s.of;
  const line = err || (!R ? "Связываюсь с разведчиком…" : going ? `Сейчас обходит источники: ${s.i} из ${s.of}.` : s ? `Последний обход: ${dt(s.d)}. Следующий ночью после 3:00.` : "Выходит на первый обход. Обычно это занимает около часа.");
  const hero = `<div class="sc-hero">${RADAR}<div><p class="sc-say">${esc(!r ? "Разведчик выходит на первый обход" : r.first ? "Первая разведка готова: 10 идей ждут вас" : `10 идей недели готовы.${r.rise.length ? ` Растёт запросов: ${r.rise.length}` : ""}`)}</p><p class="ka-note" role="status">${esc(line)}</p>
    <p class="ka-note">Каждый день обходит открытые источники: поиск, тренды, темы, магазины и наш каталог. По понедельникам приносит 10 новых идей с готовыми промтами.</p></div></div>`;
  if(!r){ box.innerHTML = hero; return; }
  const L = r.top[mk] || [], src = Object.keys(SRC).map(k => { const a = r.src.ok[k] || 0, b = r.src.bad[k] || 0; return `<li class="${a ? "ok" : "no"}"><b>${SRC[k]}</b><span>${a ? `ответил ${a} из ${a + b}` : b ? "отказал, попробую завтра" : "не спрашивали"}</span></li>`; }).join("");
  box.innerHTML = `${hero}
    <div class="sc-h"><h3>10 идей ${r.first ? "для старта" : "недели"}</h3>${R.weeks.length > 1 ? `<label class="sc-w">Неделя <select data-sc="week">${R.weeks.map(w => `<option value="${esc(w)}"${w === r.w ? " selected" : ""}>${dt(w)}</option>`).join("")}</select></label>` : ""}<button type="button" class="kh-q" data-sc="all">Скопировать все промты</button><button type="button" class="kh-q" data-sc="ideas"${busy ? " disabled" : ""}>${busy === "ideas" ? "Придумываю…" : "Другие 10 идей"}</button></div>
    <ol class="sc-how"><li>Скопируйте промт</li><li>Сделайте картинку в своей программе</li><li>Загрузите её в «Фото-агент»</li><li>Новое встанет первым в «Продукции»</li></ol>
    <p class="ka-note sc-msg" role="status" id="scMsg"></p>
    <div class="sc-ids">${r.ideas.map(idea).join("")}</div>
    <div class="sc-g">
      <div class="ka-card sc-wide"><h3>Что люди ищут</h3><div class="sc-mk" role="group" aria-label="Страна">${Object.keys(r.top).map(m => `<button type="button" class="kh-q${m === mk ? " on" : ""}" data-sc="mk" data-m="${m}" aria-pressed="${m === mk}">${MK[m][0]} ${MK[m][1]}</button>`).join("")}</div>${L.length ? bars(L) : `<p class="ka-note">Пока пусто.</p>`}<p class="ka-note">Чем длиннее полоска, тем выше фраза в подсказках поиска. Это не число продаж.${r.base ? ` Фразы собраны ${dt(r.base)}: серверу разведчика Google сейчас отказывает, он пробует снова каждый день.` : r.first ? " Рост станет виден со второй недели." : ""}</p></div>
      <div class="ka-card"><h3>Праздники впереди</h3>${r.season.length ? `<ul class="sc-s">${r.season.map(x => { const n = Math.max(0, Math.round((Date.parse(x.at) - Date.now()) / 864e5)); return `<li><b>${n}</b><span>${pl(n, "день", "дня", "дней")}</span><p>${esc(x.ru)}<small>${dt(x.at)}</small></p></li>`; }).join("")}</ul>` : `<p class="ka-note">В ближайшие 80 дней больших праздников нет.</p>`}</div>
      <div class="ka-card"><h3>Чем интересуются у нас</h3>${r.site.seen.length || r.site.find.length ? `${r.site.find.length ? `<p class="ka-note">Искали в каталоге</p><p class="sc-c">${r.site.find.map(([k, n]) => `<span class="ka-chip">${esc(k)} · ${n}</span>`).join("")}</p>` : ""}${r.site.seen.length ? `<p class="ka-note">Открывали изделия</p><p class="sc-c">${r.site.seen.map(([k, n]) => `<span class="ka-chip">${esc(names[k] || k)} · ${n}</span>`).join("")}</p>` : ""}` : `<p class="ka-note">Счётчик каталога включён 30 декабря. Как только посетители начнут открывать и искать изделия, они появятся здесь и повлияют на идеи.</p>`}</div>
      <div class="ka-card"><h3>Бестселлеры конкурента</h3><p class="sc-c">${(r.shop.bestsellers || []).map(x => `<span class="ka-chip">${esc(x)}</span>`).join("") || "Магазин не ответил."}</p>${(r.shop["new-arrivals"] || []).length ? `<p class="ka-note">Новинки: ${r.shop["new-arrivals"].map(esc).join(", ")}</p>` : ""}<p class="ka-note">Крупный производитель деревянных моделей. Смотрим, на что есть спрос, но чертежи и дизайн не копируем.</p></div>
      <div class="ka-card"><h3>Идеи для лазера на YouTube</h3><p class="sc-c">${r.laser.map(x => `<span class="ka-chip">${esc(x.t)}</span>`).join("")}</p></div>
      ${r.themes.length ? `<div class="ka-card"><h3>Интерес к темам</h3><p class="sc-c">${r.themes.map(x => `<span class="ka-chip${x.g > 10 ? " ok" : ""}">${esc(x.t)} ${x.g > 0 ? "+" : ""}${x.g}%</span>`).join("")}</p><p class="ka-note">Просмотры Wikipedia за неделю против трёх недель до неё.</p></div>` : ""}
      ${r.brands.length ? `<div class="ka-card"><h3>Популярно, но чужое</h3><p class="sc-c">${r.brands.map(x => `<span class="ka-chip off">${esc(x)}</span>`).join("")}</p><p class="ka-note">Чужие бренды и персонажи: делать и продавать их без разрешения нельзя, поэтому в идеи они не попадают.</p></div>` : ""}
      <div class="ka-card"><h3>Откуда данные</h3><ul class="sc-src">${src}</ul><p class="ka-note">Всё бесплатно и открыто. Amazon запрещает роботов, Etsy и Pinterest требуют вход, поэтому их здесь нет.</p></div>
    </div>
    <div class="ka-card sc-chat"><h3>Спросить разведчика</h3><div class="kh-chat" id="scChat" aria-live="polite">${chat.map(m => `<p class="kh-m ${m.me ? "kh-me" : "kh-it"}">${esc(m.t).replace(/\n/g, "<br>")}</p>`).join("") || `<p class="kh-m kh-it">Спросите меня, например: «что лучше сделать ко Дню святого Валентина?» или «дай промт для подарка папе».</p>`}${busy === "chat" ? `<p class="kh-m kh-it kh-typing">…</p>` : ""}</div>
      <form class="kh-ask" id="scAsk"><input name="q" maxlength="300" placeholder="Ваш вопрос" aria-label="Вопрос разведчику"><button class="btn pri" type="submit"${busy ? " disabled" : ""}>Спросить</button></form></div>`;
  const c = $("#scChat"); if(c) c.scrollTop = c.scrollHeight;
}
const msg = t => { const m = $("#scMsg"); if(m) m.textContent = t; };
async function copy(t, ok, b){
  try{ await navigator.clipboard.writeText(t); }catch(e){ const a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); let y = false; try{ y = document.execCommand("copy"); }catch(_){} a.remove(); if(!y){ msg("Не получилось скопировать. Нажмите «Прочитать» и выделите текст пальцем."); return; } }
  msg(ok); if(b){ const o = b.textContent; b.textContent = "✓ Скопировано"; setTimeout(() => { if(b.isConnected) b.textContent = o; }, 1800); }
}
async function load(w){
  if(!admin()) return; draw();
  try{ R = await KDC.scout.read(w || week); err = ""; }catch(e){ err = "Разведчик не ответил. Подождите минуту и откройте раздел ещё раз."; }
  if(!Object.keys(names).length) try{ (await (await fetch("assets/data/catalog.json?v=c3")).json()).items.forEach(i => names[i.id] = i.name.ru); }catch(e){}
  if(!chat.length && KDC.helper) try{ chat = ((await KDC.helper.list("scout")).chat || []); }catch(e){}
  draw();
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-sc]"); if(!b || b.tagName === "SELECT" || !R || !R.rep) return; const I = R.rep.ideas, i = +b.dataset.i, k = b.dataset.sc, y = scrollY;
  if(k === "copy") return copy(I[i].prompt, `Промт «${I[i].title}» скопирован.`, b);
  if(k === "all") return copy(I.map((x, n) => `${n + 1}. ${x.title}\n${x.prompt}`).join("\n\n"), "Все 10 промтов скопированы.", b);
  if(k === "show"){ open = open === i ? -1 : i; draw(); const f = $(`[data-sc="show"][data-i="${i}"]`); if(f) f.focus({preventScroll:true}); return; }
  if(k === "mk"){ mk = b.dataset.m; draw(); scrollTo({top:y, behavior:"instant"}); const f = $(`[data-m="${mk}"]`); if(f) f.focus({preventScroll:true}); return; }
  if(k === "used"){ const id = I[i].id, on = !R.used.includes(id); try{ await KDC.scout.act({act:"used", k:id, on}); R.used = on ? R.used.concat(id) : R.used.filter(x => x !== id); draw(); }catch(_){ msg("Не сохранилось. Попробуйте ещё раз."); } return; }
  if(k === "ideas"){ busy = "ideas"; draw(); let t = ""; try{ await KDC.scout.act({act:"ideas"}); week = ""; open = -1; await load(); t = "Готово, это новые идеи."; }catch(x){ t = /busy/.test(x && (x.code || x.message)) ? "На сегодня хватит: новые идеи можно просить 5 раз в день." : /wait/.test(x && (x.code || x.message)) ? "Разведчик ещё обходит источники. Попробуйте через полчаса." : "Не получилось. Попробуйте через минуту."; } busy = ""; draw(); msg(t); }
});
document.addEventListener("change", e => { if(e.target.matches('[data-sc="week"]')){ week = e.target.value; open = -1; load(week); } });
document.addEventListener("submit", async e => {
  if(e.target.id !== "scAsk") return; e.preventDefault(); const t = e.target.q.value.trim(); if(!t || busy) return; chat.push({me:true, t}); busy = "chat"; draw();
  try{ chat.push({me:false, t:(await KDC.helper.say("scout", t, facts())).reply}); }catch(x){ chat.push({me:false, t:"Наш ИИ сейчас занят. Спросите ещё раз чуть позже."}); } busy = ""; draw();
});
const on = () => document.documentElement.classList.contains("mt-scout");
document.addEventListener("mt:tab", e => { if(e.detail === "scout") load(); });
document.addEventListener("kdc:change", () => { if(on() && !R) load(); });
})();
