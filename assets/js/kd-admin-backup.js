/* Karlo_design — «Карло админ» → «Обзор» → «Копии мастерской» (core/backup.mjs): pupils, works, photos, stars, orders.
   Three places: the second database (by itself), the owner's Google Drive (core/google/keeper.gs, every night), a file on the
   owner's device. Bringing a copy back only ADDS what is missing. For the master only; Russian only. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const admin = () => !!(window.KDC && KDC.user && KDC.admin && KDC.backup);
let st = null, busy = false, script = "", open = false;

const ago = t => { if(!t) return ""; const m = Math.round((Date.now() - t) / 6e4);
  return m < 2 ? "только что" : m < 60 ? m + " мин назад" : m < 1440 ? Math.round(m / 60) + " ч назад" : new Date(t).toLocaleDateString("ru-RU", {day:"numeric", month:"long", timeZone:"Europe/Helsinki"}); };
function place(icon, name, p, late, none, note){
  const good = p && p.at && !p.err && Date.now() - p.at < late, t = p && p.err ? "нужна помощь" : p && p.at ? (good ? "копия есть" : "пора обновить") : none;
  return `<li class="kb-p ${good ? "ok" : p && p.at && !p.err ? "old" : "no"}"><span class="kb-i" aria-hidden="true">${icon}</span><div><b>${esc(name)}</b><small>${note}</small></div>
    <span class="kb-s">${esc(t)}<small>${p && p.at ? esc(ago(p.at)) : ""}</small></span></li>`;
}
function draw(msg){
  const box = $("#kaBak"); if(!box) return;
  if(!st){ box.innerHTML = `<div class="ka-card"><h3>Копии мастерской</h3><p class="ka-note">${esc(msg || "Проверяю копии…")}</p></div>`; return; }
  const P = st.places || {}, D = 864e5, lost = P.cloud && P.cloud.err === "differs";
  box.innerHTML = `<div class="ka-card kb"><h3>Копии мастерской</h3>
    <p class="ka-note">Ученики, работы, фото, звёзды и заказы. Сейчас на сервере: записей <b>${st.seq}</b>, фото <b>${st.photos}</b>.</p>
    ${lost ? `<p class="ka-note bad">Основная база не совпадает со второй. Вторая сохранена целиком. Нажмите «Скачать из второй базы» и напишите Карло.</p>` : ""}
    <ul class="kb-l">
      ${place("🗄", "Вторая база", P.cloud, 3 * 36e5, st.copy ? "готовится" : "не подключена", "Сама, каждые 5 минут")}
      ${place("☁️", "Ваш Google Диск", P.google, 2 * D, "не подключён", "Сам, каждую ночь")}
      ${place("📱", "Файл у вас", P.file, 31 * D, "ещё не скачан", "Раз в месяц, кнопкой ниже")}
    </ul>
    <div class="kb-b"><button type="button" class="btn pri" data-kb="save"><span>⬇ Скачать копию</span></button>
      ${lost ? `<button type="button" class="btn" data-kb="save2"><span>⬇ Скачать из второй базы</span></button>` : ""}
      <button type="button" class="btn" data-kb="google" aria-expanded="${open}"><span>☁️ ${P.google && P.google.at ? "Подключить Google Диск заново" : "Подключить Google Диск"}</span></button></div>
    <p class="ka-note kb-m" role="status" aria-live="polite">${esc(msg || "")}</p>
    ${open ? `<ol class="kb-g">
      <li><b>Скопируйте текст.</b> Он содержит ваш личный ключ, никому его не отправляйте.<br><button type="button" class="btn pri" data-kb="copy"><span>📋 Скопировать текст</span></button></li>
      <li><b>Откройте Google</b> под своим аккаунтом. Удобнее с компьютера.<br><a class="btn" href="https://script.google.com/create" target="_blank" rel="noopener"><span>Новый проект в Google</span></a></li>
      <li><b>Сотрите</b> всё, что там написано, и <b>вставьте</b> скопированный текст. Нажмите 💾 «Сохранить».</li>
      <li>Нажмите <b>▶ «Выполнить»</b>. Google спросит разрешение: выберите свой аккаунт → «Дополнительные настройки» → «Перейти на страницу проекта» → «Разрешить».</li>
      <li>Вернитесь сюда и нажмите <button type="button" class="btn" data-kb="check"><span>↻ Проверить</span></button></li></ol>
      <p class="ka-note">На Диске появится папка «Karlo_design — копия мастерской». Не открывайте её другим: там данные детей. Если скопировать текст ещё раз, прежний перестанет работать.</p>` : ""}
    <details class="kb-r"><summary>Вернуть данные из копии</summary>
      <p class="ka-note">Нужно, только если что-то пропало. Копия добавляет недостающее и ничего не стирает. Выберите файл копии, а для копии с Google Диска ещё и фото из папки «Фото».</p>
      <label class="btn"><span>📂 Выбрать файлы</span><input type="file" multiple accept=".json,application/json,image/*" data-kb-file></label></details></div>`;
}
const say = t => { const m = $("#kaBak .kb-m"); if(m) m.textContent = t; };
async function load(msg){
  if(!admin()) return;
  try{ st = await KDC.backup.state(); draw(msg); }catch(e){ st = null; draw("Копии сейчас не проверяются: сервер не ответил. Обновите страницу чуть позже."); }
}
const b64 = async b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = no; r.readAsDataURL(b); });
const sha = async s => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), x => x.toString(16).padStart(2, "0")).join("");

async function save(src){
  const events = []; let after = 0, j;
  do{ j = await KDC.backup.pull(after, src); for(const e of j.events){
      if(await sha(JSON.stringify([e.at, e.node, e.type, e.data, e.nonce])) !== e.id) throw new Error("запись " + e.seq + " повреждена");
      events.push(e); after = e.seq; }
    say(`Собираю копию: записей ${events.length} из ${j.seq}…`); }while(j.events.length === 300);
  const list = await KDC.backup.pics(src), pics = [];
  for(let i = 0; i < list.length; i += 4){ pics.push(...await Promise.all(list.slice(i, i + 4).map(async h => b64(await KDC.backup.pic(h, src))))); say(`Собираю фото: ${pics.length} из ${list.length}…`); }
  const day = new Date().toISOString().slice(0, 10), a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({karlo:"backup", v:1, at:Date.now(), seq:after, head:j.head, events, pics})], {type:"application/json"}));
  a.download = `karlo-masterskaya-${day}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  if(!src) await KDC.backup.done({seq:after, photos:pics.length});
  await load(`Копия готова: записей ${events.length}, фото ${pics.length}. Положите файл в надёжное место и никому не отправляйте.`);
}
async function pour(files){
  const js = [], pics = [];
  for(const f of files){
    if(/^image\//.test(f.type)) pics.push(await b64(f));
    else{ let o; try{ o = JSON.parse(await f.text()); }catch(e){} if(!o || o.karlo !== "backup" || !Array.isArray(o.events)) throw new Error(`«${f.name}» — не копия мастерской`); js.push(...o.events); pics.push(...(o.pics || [])); }
  }
  let got = 0, ph = 0;
  for(let i = 0; i < js.length; i += 3){ got += (await KDC.backup.restore({events:js.slice(i, i + 3)})).got; if(i % 30 === 0) say(`Возвращаю записи: ${Math.min(i + 3, js.length)} из ${js.length}…`); }
  for(let i = 0; i < pics.length; i++){ ph += (await KDC.backup.restore({pics:[pics[i]]})).pics; say(`Возвращаю фото: ${i + 1} из ${pics.length}…`); }
  await load(got || ph ? `Готово: добавлено записей ${got}, фото ${ph}.` : "Всё уже на месте, добавлять нечего.");
}
async function run(f){ if(busy) return; busy = true; const b = $("#kaBak"); b.classList.add("busy");
  try{ await f(); }catch(e){ say("Не получилось: " + (/^kd\/|^auth\/|unavailable/.test(e.code || "") ? "сервер не ответил, попробуйте ещё раз." : e.message)); } busy = false; b.classList.remove("busy"); }

/* the text is prepared as a promise inside the click: Safari on the iPhone copies only then */
async function text(){
  if(script) return script;
  const t = await (await fetch("core/google/keeper.gs?v=1", {cache:"no-store"})).text(); if(!t.includes("{{KEY}}")) throw new Error("текст не загрузился");
  return script = t.replace("{{KEY}}", await KDC.backup.key()).replace("{{CORE}}", KDC.backup.base());
}
async function copy(){
  const p = text();
  try{ if(window.ClipboardItem && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({"text/plain":p.then(t => new Blob([t], {type:"text/plain"}))})]);
    else await navigator.clipboard.writeText(await p); }
  catch(e){ const t = document.createElement("textarea"); t.value = await p; document.body.append(t); t.select(); const ok = document.execCommand("copy"); t.remove(); if(!ok) throw new Error("браузер не дал скопировать, нажмите ещё раз"); }
  say("Текст скопирован. Теперь шаг 2.");
}
document.addEventListener("click", e => {
  const b = e.target.closest("#kaBak [data-kb]"); if(!b) return; const k = b.dataset.kb;
  if(k === "save") run(() => save("")); if(k === "save2") run(() => save("copy"));
  if(k === "google"){ open = !open; draw(); } if(k === "copy") run(copy);
  if(k === "check") run(async () => { await load(); const g = st && st.places.google; say(g && g.at ? "Google Диск подключён, копия на месте." : "Копии на Google Диске пока нет. Проверьте шаг 4."); });
});
document.addEventListener("change", e => { if(e.target.matches("#kaBak [data-kb-file]") && e.target.files.length){ const f = [...e.target.files]; run(() => pour(f)); } });
const go = () => { if(admin() && document.documentElement.classList.contains("mt-overview") && !busy){ if(!st) draw(); load(); } };
document.addEventListener("mt:tab", go);
document.addEventListener("DOMContentLoaded", () => { if(window.KDC && KDC.ready) KDC.ready.then(() => setTimeout(go)); });
})();
