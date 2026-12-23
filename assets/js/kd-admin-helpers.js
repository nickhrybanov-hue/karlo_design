/* Karlo_design — «Карло админ» → «🤖 Мои помощники» (master.html #helpers). Two helpers, both talk RIGHT HERE
   (owner, Dec 16: «я должен прям там, в текстовом диалоге с ним переписываться… внутренний искусственный интеллект»):
   1) the checker robot (tests/kits/inspect.cjs on GitHub): report assets/data/kit-check.json + memory
      kit-check-history.json. Question buttons answer at once from those numbers (rule-based); own words go to the
      internal AI of Karlo Core (core/helper.mjs, Workers AI, who:"robot") with the same facts — when the AI is busy,
      the rule-based answer is given and marked as such;
   2) the fixer: its diary assets/data/helper-log.json + a chat with the internal AI (who:"fixer", KDC.helper.say);
      the master's instructions become TASKS (core table helper_task) shown under the chat with states
      «новое / в работе / сделано». No links to outside apps. Russian only (master's page). */
(() => {
"use strict";
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
const when = t => { try{ return new Date(t).toLocaleString("ru-RU", {timeZone:"Europe/Helsinki", day:"numeric", month:"long", hour:"2-digit", minute:"2-digit"}); }catch(e){ return String(t); } };
const ago = t => { const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 2 ? "только что" : m < 60 ? m + " мин назад" : m < 1440 ? Math.round(m / 60) + " ч назад" : Math.round(m / 1440) + " дн назад"; };
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
let box = null, rep = null, hist = [], diary = [], chat = [], fchat = [], tasks = [], busy = "", aiOK = true;
const get = async f => { try{ const r = await fetch("assets/data/" + f + "?t=" + Date.now(), {cache:"no-store"}); return r.ok ? await r.json() : null; }catch(e){ return null; } };
const nameOf = k => { const g = rep && rep.kinds.find(x => x.kind === k); return g ? g.name : k; };
const KINDW = () => (rep ? rep.kinds : []).map(g => [g.kind, g.name.toLowerCase().replace(/[^а-яё]/g, "").slice(0, 5)]);

/* ---------- the robot's answers: only from its own report and memory ---------- */
const CAUSE = {build:"не собирается", fit:"детали заходят друг в друга", sheet:"деталь больше листа 300×300", small:"деталь тоньше 4 мм", edge:"вырез у края детали", guide:"ошибка в инструкции"};
function causes(g){ const c = {}; g.issues.forEach(it => new Set(it.bad.map(b => b.c)).forEach(x => c[x] = (c[x] || 0) + 1));
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([x, n]) => `${CAUSE[x] || x} — в ${n} ${plural(n, "варианте", "вариантах", "вариантах")}`).join("; "); }
function nextRun(){ const n = new Date(), t = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 1, 17)); if(t < n) t.setUTCDate(t.getUTCDate() + 1); return when(t); }
const Q = [
  ["now", "Сколько ошибок сейчас?"], ["worst", "Где больше всего ошибок?"], ["fixed", "Что уже исправили?"], ["next", "Когда следующая проверка?"], ["how", "Что ты проверяешь?"]
];
function answer(q, kind){
  if(!rep) return "У меня ещё нет отчёта. Первая проверка будет ночью или после ближайшего исправления.";
  const bad = rep.total - rep.ok, pct = Math.round(rep.ok / rep.total * 100);
  if(kind){ const g = rep.kinds.find(x => x.kind === kind); if(!g) return "Такого конструктора я не знаю.";
    const nb = g.total - g.ok; if(!nb) return `${g.name}: все ${g.total} ${plural(g.total, "вариант", "варианта", "вариантов")} собираются и сходятся ✓`;
    const h0 = hist.find(x => x.k && x.k[kind]), was = h0 ? h0.k[kind][0] : null;
    return `${g.name}: без ошибок ${g.ok} из ${g.total}. Ошибки: ${causes(g)}.${was != null && was !== g.ok ? ` Было без ошибок ${was} — стало ${g.ok}.` : ""} Открыть каждую ошибку можно в «Проверка конструкторов».`; }
  if(q === "now") return `Последняя проверка — ${when(rep.at)}. Без ошибок ${rep.ok} из ${rep.total} вариантов (${pct}%).${bad ? " С ошибками: " + rep.kinds.filter(g => g.total > g.ok).sort((a, b) => (b.total - b.ok) - (a.total - a.ok)).map(g => `${g.name} — ${g.total - g.ok}`).join(", ") + "." : " Ошибок нет ✓"}`;
  if(q === "worst"){ const w = rep.kinds.filter(g => g.total > g.ok).sort((a, b) => (b.total - b.ok) / b.total - (a.total - a.ok) / a.total).slice(0, 3);
    return w.length ? w.map(g => `${g.name}: ${g.total - g.ok} из ${g.total} — ${causes(g)}`).join(".\n") + "." : "Ошибок нет ✓"; }
  if(q === "fixed"){
    if(hist.length < 2) return "Пока сравнивать не с чем: у меня одна проверка. Как только помощник что-то исправит, я проверю снова и скажу, что изменилось.";
    const a = hist[0], b = hist[hist.length - 1], d = b.ok - a.ok, ch = Object.keys(b.k).filter(k => a.k[k] && a.k[k][0] !== b.k[k][0]).map(k => `${nameOf(k)} ${a.k[k][0]}→${b.k[k][0]}`);
    return d > 0 ? `С ${when(a.at)} исправлено ${d} ${plural(d, "вариант", "варианта", "вариантов")}: было без ошибок ${a.ok}, сейчас ${b.ok} из ${b.total}.${ch.length ? " По конструкторам: " + ch.join(", ") + "." : ""}`
      : d < 0 ? `Стало хуже на ${-d}: было ${a.ok}, сейчас ${b.ok}.${ch.length ? " " + ch.join(", ") + "." : ""} Помощнику стоит это посмотреть.` : `С ${when(a.at)} число исправных вариантов не изменилось: ${b.ok} из ${b.total}.`; }
  if(q === "next") return `Каждую ночь в 03:17 — следующая ${nextRun()}. И ещё сразу после каждого исправления конструкторов (через пару минут).`;
  return "Я робот, не ИИ. Я собираю каждый конструктор во всех моделях и трёх размерах и проверяю: собирается ли он, не заходят ли детали друг в друга (и с открытыми дверями), помещается ли каждая деталь на лист 300×300, нет ли деталей тоньше 4 мм, и есть ли каждая деталь в инструкции.";
}
function ask(text){
  const t = String(text || "").toLowerCase();
  const k = KINDW().find(([, w]) => w && t.includes(w));
  if(k) return answer(null, k[0]);
  if(/когда|следующ|ночь/.test(t)) return answer("next");
  if(/исправ|лучше|измени|починил/.test(t)) return answer("fixed");
  if(/где|больше всего|хуже|худш/.test(t)) return answer("worst");
  if(/сколько|ошибк|процент|сейчас|итог/.test(t)) return answer("now");
  if(/что.*провер|как.*работ|кто ты/.test(t)) return answer("how");
  return "Я понимаю простые вопросы про мой отчёт: «сколько ошибок», «где больше всего ошибок», «что исправили», «когда проверка», или название конструктора — например «мотоцикл».";
}
/* ---------- facts for the internal AI: the report, the memory, the diary, the tasks (short Russian text) ---------- */
function facts(){
  const L = [];
  if(rep){
    L.push(`Последняя проверка: ${when(rep.at)}. Без ошибок ${rep.ok} из ${rep.total} вариантов (${Math.round(rep.ok / rep.total * 100)}%).`);
    rep.kinds.forEach(g => {
      const nb = g.total - g.ok;
      L.push(`- ${g.name}: без ошибок ${g.ok} из ${g.total}` + (nb ? `; ошибки: ${causes(g)}` : " ✓"));
      g.issues.slice(0, 4).forEach(it => L.push(`    · ${it.vl || it.v || ""} размер ${it.size}: ` + it.bad.map(x => x.t + (x.n && x.n.length ? " (детали " + x.n.slice(0, 4).join(", ") + ")" : "")).join("; ")));
    });
  }else L.push("Отчёта робота ещё нет.");
  if(hist.length > 1){ const a = hist[0], z = hist[hist.length - 1]; L.push(`История проверок: первая ${when(a.at)} — ${a.ok} из ${a.total}; последняя ${when(z.at)} — ${z.ok} из ${z.total}. Всего проверок: ${hist.length}.`); }
  L.push(`Следующая проверка: ${nextRun()} и сразу после каждого исправления.`);
  L.push("Дневник помощника-исправителя:" + (diary.length ? "" : " пусто."));
  diary.slice(-12).forEach(d => L.push(`- ${when(d.at)}: ${d.title}. ${d.text}` + (d.before != null && d.after != null ? ` (исправных ${d.before} → ${d.after})` : "")));
  if(tasks.length) L.push("Задания мастера:\n" + tasks.slice(0, 15).map(t => `- №${t.id} [${TS[t.state] || t.state}] ${t.t}`).join("\n"));
  return L.join("\n").slice(0, 11000);
}
const TS = {new:"новое", work:"в работе", done:"сделано"};
const core = () => !!(window.KDC && KDC.configured && KDC.helper && KDC.admin);
async function talk(who, text){
  const list = who === "fixer" ? fchat : chat;
  list.push({me:true, t:text}); busy = who; draw();
  let r = null;
  if(core()){ try{ r = await KDC.helper.say(who, text, facts()); }catch(e){ r = null; } }
  busy = "";
  if(r && r.reply){
    aiOK = true; list.push({me:false, t:r.reply});
    if(Array.isArray(r.tasks)) tasks = r.tasks;
  }else{
    aiOK = false;
    list.push({me:false, t:who === "robot" ? ask(text) + "\n(ИИ сейчас занят — ответил по своему отчёту.)"
      : "Сейчас я не могу ответить: внутренний ИИ занят или не на связи. Ваше сообщение не потеряется — напишите его ещё раз чуть позже.", sys:true});
  }
  draw();
}
async function setTask(id, st){ if(!core()) return; try{ tasks = await KDC.helper.task(id, st); }catch(e){} draw(); }
function spark(){
  if(hist.length < 1) return "";
  const W = 300, H = 60, pts = hist.map((h, i) => [hist.length === 1 ? W / 2 : i / (hist.length - 1) * W, H - 6 - (h.ok / h.total) * (H - 12)]);
  return `<figure class="kh-spark"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join(",")).join(" ")}"/>${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3"/>`).join("")}</svg>
    <figcaption>Исправные варианты по проверкам: ${hist.map(h => Math.round(h.ok / h.total * 100) + "%").slice(-6).join(" → ")}</figcaption></figure>`;
}
const TYPING = `<p class="kh-m kh-it kh-typing" aria-label="печатает">…</p>`;
const bubbles = (list, hello) => list.map(m => `<p class="kh-m ${m.me ? "kh-me" : "kh-it"}${m.sys ? " kh-sys" : ""}">${esc(m.t).replace(/\n/g, "<br>")}</p>`).join("") || `<p class="kh-m kh-it">${esc(hello)}</p>`;
function draw(){
  if(!box) return;
  const last = diary[diary.length - 1], b0 = diary.length ? diary[0].before : null, fixedKits = new Set(diary.filter(d => d.kind && d.after > d.before).map(d => d.kind));
  const pct = rep ? Math.round(rep.ok / rep.total * 100) : 0;
  box.innerHTML = `<div class="kh-grid">
  <article class="kh-card"><header class="kh-hd"><span class="kh-av kh-robot" aria-hidden="true">🤖</span><div><b>Робот-проверщик</b><small>${rep ? `проверял ${esc(ago(rep.at))} · без ошибок ${rep.ok} из ${rep.total} (${pct}%)` : "ещё не проверял"}</small></div><span class="ka-chip ok">работает сам</span></header>
    <p class="ms-note">Каждую ночь и после каждого исправления сам собирает все конструкторы и ищет ошибки. Кнопки отвечают сразу по отчёту; на вопросы своими словами отвечает наш внутренний ИИ — по тому же отчёту, без выдумок.</p>
    ${spark()}
    <div class="kh-chat" id="khRobot" aria-live="polite">${bubbles(chat, "Здравствуйте! Спросите меня про ошибки в конструкторах — кнопками или своими словами.")}${busy === "robot" ? TYPING : ""}</div>
    <div class="kh-qs">${Q.map(([k, t]) => `<button type="button" class="kh-q" data-q="${k}">${esc(t)}</button>`).join("")}</div>
    <form class="kh-ask" id="khAsk"><input name="q" maxlength="200" placeholder="Спросите, например: «почему не сходится мотоцикл?»" aria-label="Вопрос роботу"><button class="btn pri" type="submit">Спросить</button></form></article>
  <article class="kh-card"><header class="kh-hd"><span class="kh-av" aria-hidden="true">🛠️</span><div><b>Помощник-исправитель</b><small>${last ? `писал ${esc(ago(last.at))}` : "пока не писал"}${b0 != null && rep ? ` · исправных было ${b0}, сейчас ${rep.ok} из ${rep.total}` : ""}</small></div><span class="ka-chip gold">внутренний ИИ</span></header>
    <p class="ms-note">Исправляет ошибки, которые нашёл робот, и пишет дневник. С ним можно переписываться прямо здесь: спросите, что сделано, или дайте задание — оно появится в списке заданий.${fixedKits.size ? ` Уже исправлено конструкторов: ${fixedKits.size}.` : ""}</p>
    <details class="kh-dd"${diary.length < 4 ? " open" : ""}><summary>📔 Дневник (${diary.length})</summary><div class="kh-chat kh-diary">${diary.length ? diary.slice(-30).map(d => `<div class="kh-m kh-it"><b>${esc(d.title)}</b><span>${esc(d.text)}</span><small>${esc(when(d.at))}${d.before != null && d.after != null && d.after !== d.before ? ` · исправных вариантов ${d.before} → ${d.after}` : ""}</small></div>`).join("") : `<p class="kh-m kh-it">Дневник пока пуст.</p>`}</div></details>
    <div class="kh-chat" id="khFix" aria-live="polite">${bubbles(fchat, "Здравствуйте! Я помощник-исправитель. Спросите, что я уже исправил, или напишите, что исправить.")}${busy === "fixer" ? TYPING : ""}</div>
    <form class="kh-ask kh-to" id="khTo"><textarea name="m" rows="2" maxlength="1500" placeholder="Например: что сейчас с мотоциклом? Или: сначала исправь велосипед." aria-label="Сообщение помощнику"></textarea><button class="btn pri" type="submit"${busy ? " disabled" : ""}>💬 Отправить</button></form>
    <div class="kh-tasks"><b>📝 Задания (${tasks.length})</b>${tasks.length ? `<ul>${tasks.map(t => `<li class="kh-t kh-${esc(t.state)}"><span>№${t.id} · ${esc(t.t)}<small>${esc(when(t.at))}</small></span><span class="kh-ts">${["new", "work", "done"].map(x => `<button type="button" class="kh-q${t.state === x ? " on" : ""}" data-task="${t.id}" data-st="${x}" aria-pressed="${t.state === x}">${TS[x]}</button>`).join("")}<button type="button" class="kh-q" data-task="${t.id}" data-st="gone" aria-label="Удалить задание">✕</button></span></li>`).join("")}</ul>` : `<p class="ms-note">Пока заданий нет. Напишите помощнику, что исправить, — задание появится здесь.</p>`}</div>
    ${core() ? "" : `<p class="ms-note">Чат работает, когда вы вошли в Карло админ своим аккаунтом мастера.</p>`}</article>
  </div>`;
  const c = $("#khRobot", box); if(c) c.scrollTop = c.scrollHeight;
  const dl = $(".kh-diary", box); if(dl) dl.scrollTop = dl.scrollHeight;
  const fc = $("#khFix", box); if(fc) fc.scrollTop = fc.scrollHeight;
}
function say(q, a){ chat.push({me:true, t:q}, {me:false, t:a}); chat = chat.slice(-20); draw(); }
async function load(){
  [rep, hist, diary] = await Promise.all([get("kit-check.json"), get("kit-check-history.json"), get("helper-log.json")]);
  hist = Array.isArray(hist) ? hist : []; diary = Array.isArray(diary) ? diary : []; draw();
  if(core()) try{
    const [a, b] = await Promise.all([KDC.helper.list("robot"), KDC.helper.list("fixer")]);
    if(!chat.length) chat = (a.chat || []).map(m => ({me:m.me, t:m.t}));
    if(!fchat.length) fchat = (b.chat || []).map(m => ({me:m.me, t:m.t}));
    tasks = b.tasks || []; draw();
  }catch(e){}
}
function mount(){
  box = $("#kaHelpersBody"); if(!box) return;
  if(!box.dataset.on){
    box.dataset.on = "1";
    box.addEventListener("click", e => {
      const t = e.target.closest("[data-task]"); if(t){ setTask(+t.dataset.task, t.dataset.st); return; }
      const b = e.target.closest("[data-q]"); if(b){ const q = Q.find(x => x[0] === b.dataset.q); say(q[1], answer(q[0])); } });
    box.addEventListener("submit", e => {
      e.preventDefault(); if(busy) return;
      if(e.target.id === "khAsk"){ const v = e.target.q.value.trim(); if(v){ e.target.q.value = ""; talk("robot", v); } return; }
      if(e.target.id === "khTo"){ const v = e.target.m.value.trim(); if(v){ e.target.m.value = ""; talk("fixer", v); } }
    });
    box.addEventListener("keydown", e => { if(e.key === "Enter" && !e.shiftKey && e.target.matches("#khTo textarea")){ e.preventDefault(); e.target.form.requestSubmit(); } });
    box.innerHTML = `<p class="ms-note">Загружаю…</p>`;
  }
  load();
}
document.addEventListener("mt:tab", e => { if(e.detail === "helpers") mount(); });
document.addEventListener("DOMContentLoaded", () => { if(document.documentElement.classList.contains("mt-helpers")) mount(); });
})();
