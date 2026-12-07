/* KARLO AI — admin panel UI (one page, no build step). All data comes from /admin/api/*; every value is inserted as text. */
export const ADMIN_HTML = String.raw`<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>KARLO AI · мастерская</title>
<style nonce="__NONCE__">
:root{--bk:#0b0a09;--wb:#15120f;--card:#1c1814;--gold:#D9A441;--ww:#F5F1E9;--mut:#a39a8c;--line:rgba(245,241,233,.1);--ok:#7fbf7f;--bad:#e07a6a;--warn:#e0b45a}
*{box-sizing:border-box}html,body{margin:0;background:var(--bk);color:var(--ww);font:14px/1.5 -apple-system,"Segoe UI",Manrope,sans-serif}
a{color:var(--gold)}button,input,select,textarea{font:inherit;color:inherit}
header{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:14px;padding:12px 18px;background:rgba(11,10,9,.92);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);flex-wrap:wrap}
header b{font:500 22px Georgia,serif;letter-spacing:.02em}header b i{color:var(--gold);font-style:normal}
nav{display:flex;gap:4px;flex-wrap:wrap}nav a{padding:6px 12px;border-radius:99px;text-decoration:none;color:var(--mut)}nav a.on{background:var(--card);color:var(--ww)}
nav a .n{display:inline-block;min-width:18px;margin-left:4px;padding:0 5px;border-radius:9px;background:var(--gold);color:#140f08;font-size:11px;text-align:center}
#mode{margin-left:auto;width:auto;max-width:100%}
@media(max-width:700px){nav{order:3;width:100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}nav a{white-space:nowrap}#mode{margin-left:auto}header{gap:10px}}main{max-width:1180px;margin:0 auto;padding:18px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:0 0 12px}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.grow{flex:1}.mut{color:var(--mut)}.sm{font-size:12px}
.btn{padding:7px 14px;border-radius:99px;border:1px solid var(--line);background:transparent;cursor:pointer}.btn:hover{border-color:var(--gold)}
.btn.gold{background:var(--gold);color:#140f08;border-color:var(--gold)}.btn.bad{color:var(--bad)}
input,select,textarea{background:var(--wb);border:1px solid var(--line);border-radius:10px;padding:7px 10px;width:100%}textarea{min-height:80px;resize:vertical}
label{display:block;margin:8px 0 3px;color:var(--mut);font-size:12px}
table{width:100%;border-collapse:collapse}td,th{padding:8px 6px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}th{color:var(--mut);font-weight:500;font-size:12px}
tr.click{cursor:pointer}tr.click:hover td{background:rgba(255,255,255,.03)}
.pill{display:inline-block;padding:1px 9px;border-radius:99px;font-size:12px;background:var(--wb);border:1px solid var(--line)}
.pill.ok{color:var(--ok)}.pill.bad{color:var(--bad)}.pill.warn{color:var(--warn)}.pill.gold{color:var(--gold)}
.split{display:grid;grid-template-columns:340px 1fr;gap:14px}@media(max-width:860px){.split{grid-template-columns:1fr}.list{max-height:38vh}}
.list{max-height:72vh;overflow:auto}.chat{max-height:60vh;overflow:auto;padding:4px}
.m{margin:6px 0;padding:8px 12px;border-radius:12px;background:var(--wb);max-width:85%;white-space:pre-wrap;word-wrap:break-word}
.m.user{margin-left:auto;background:#2a2219}.m.owner{border:1px solid var(--gold)}.m.karlo.sys{color:var(--mut);font-size:12px;background:none;max-width:none;text-align:center}
.m img{max-width:160px;border-radius:8px;margin:6px 6px 0 0}.m .t{display:block;font-size:11px;color:var(--mut)}
.photos img{width:140px;height:140px;object-fit:cover;border-radius:10px;margin:0 8px 8px 0}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:700px){.grid2{grid-template-columns:1fr}}
.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:var(--card);border:1px solid var(--gold);padding:8px 16px;border-radius:99px;z-index:9}
.hide{display:none}
</style></head><body>
<header><b>KARLO <i>AI</i></b><nav id="nav"></nav><select id="mode" title="Режим Карло"><option value="on">Карло отвечает</option><option value="standby">Ожидание (только WhatsApp)</option><option value="off">Выключен</option></select></header>
<main id="main"><div class="card mut">Загрузка…</div></main>
<script nonce="__NONCE__">
(function(){
"use strict";
const DEV = "__DEV__" === "1";
const $ = (s, r) => (r || document).querySelector(s);
function h(tag, attrs, ...kids){
  const e = document.createElement(tag);
  for(const k in attrs || {}){ const v = attrs[k]; if(v == null || v === false) continue;
    if(k.startsWith("on")) e.addEventListener(k.slice(2), v); else if(k === "cls") e.className = v; else if(k === "style") e.style.cssText = v; else e.setAttribute(k, v === true ? "" : v); }
  for(const c of kids.flat()) if(c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}
function toast(t){ const e = h("div", {cls:"toast"}, t); document.body.append(e); setTimeout(() => e.remove(), 2600); }
function token(){ let t = sessionStorage.getItem("kai_dev"); if(DEV && !t){ t = prompt("DEV_ADMIN_TOKEN") || ""; sessionStorage.setItem("kai_dev", t); } return t || ""; }
async function api(path, body, raw){
  const o = {headers:{}};
  if(DEV) o.headers["X-Dev-Token"] = token();
  if(body !== undefined){ o.method = "POST"; o.headers["X-KA"] = "1";
    if(body instanceof FormData) o.body = body; else { o.headers["Content-Type"] = "application/json"; o.body = JSON.stringify(body); } }
  const r = await fetch("/admin/api/" + path, o);
  if(r.status === 401){ sessionStorage.removeItem("kai_dev"); throw new Error("Нет доступа"); }
  if(raw) return r;
  const j = await r.json().catch(() => ({}));
  if(!r.ok) throw new Error(j.error || ("Ошибка " + r.status));
  return j;
}
const del = v => !v ? "—" : v === "sent" ? "отправлено" : v.replace(/^fail: ?/, "ошибка: ");
const fmt = t => t ? new Date(t).toLocaleString("ru-RU", {day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit"}) : "—";
const ST = {new:"Новая", in_progress:"В работе", waiting_client:"Ждём клиента", confirmed:"Подтверждена", done:"Готово", cancelled:"Отменена", spam:"Спам"};
const FIELD = {what:"Что сделать", for:"Для кого / повод", size:"Размер", material:"Материал", engraving:"Гравировка", text:"Текст / картинка", budget:"Бюджет", date:"К какой дате", name:"Имя", contact:"Контакт", notes:"Пожелания"};
const INTEG = {ai:"ИИ (Anthropic)", storage:"Хранилище и подписи (APP_SECRET)", email:"Почта (Resend)", whatsapp:"WhatsApp: сообщения вам", whatsapp_replies:"WhatsApp: ваши ответы (webhook)", voice:"Голос (ElevenLabs)", calls:"Звонок (Twilio)", turnstile:"Защита от ботов (Turnstile)", admin:"Вход в админку (Access)"};
const TEST = {ai:"ai", email:"email", whatsapp:"whatsapp", voice:"voice", calls:"call"};
let OV = null;
const TABS = [["orders", "Заявки", "orders"], ["convs", "Разговоры", "convs24h"], ["questions", "Вопросы мастеру", "questions"], ["unresolved", "Без ответа", "unresolved"], ["kb", "База знаний"], ["settings", "Настройки"], ["status", "Подключения"]];

async function overview(){
  OV = await api("overview");
  $("#mode").value = OV.settings.mode;
  const nav = $("#nav"); nav.textContent = "";
  const cur = (location.hash.slice(1) || "orders").split("/")[0];
  for(const [id, name, cnt] of TABS){
    const n = cnt && id !== "convs" ? OV.counts[cnt] : 0;
    nav.append(h("a", {href:"#" + id, cls:cur === id ? "on" : ""}, name, n ? h("span", {cls:"n"}, n) : null));
  }
}
$("#mode").addEventListener("change", async e => { await api("settings", {mode:e.target.value}); toast("Режим сохранён"); });

async function route(){
  const [tab, arg] = (location.hash.slice(1) || "orders").split("/");
  const main = $("#main");
  try{
    await overview();
    main.textContent = "";
    const fn = {orders, order:orders, convs, conv:convs, questions, unresolved, kb, settings:settingsTab, status}[tab] || orders;
    await fn(main, tab === "order" || tab === "conv" ? arg : null);
  }catch(e){ main.textContent = ""; main.append(h("div", {cls:"card"}, "Ошибка: " + e.message)); }
}
addEventListener("hashchange", route);

/* ---- orders ---- */
async function orders(main, openId){
  const j = await api("orders");
  const split = h("div", {cls:"split"}), list = h("div", {cls:"card list"}), det = h("div", {});
  split.append(list, det); main.append(split);
  if(!j.orders.length) list.append(h("p", {cls:"mut"}, "Заявок пока нет."));
  for(const o of j.orders) list.append(h("div", {cls:"row", style:"padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer", onclick:() => { location.hash = "order/" + o.id; }},
    h("div", {cls:"grow"}, h("b", {}, o.number || "—"), " ", h("span", {cls:"pill " + (o.status === "new" ? "gold" : "")}, ST[o.status] || o.status),
      h("div", {cls:"sm"}, (o.data.what || "").slice(0, 90)), h("div", {cls:"sm mut"}, fmt(o.submitted), " · ", o.data.name || "", " ", o.data.contact || ""))));
  const id = openId || (j.orders[0] && j.orders[0].id);
  if(id) orderDetail(det, id);
}
async function orderDetail(box, id){
  const {order:o} = await api("order/" + id);
  const sel = h("select", {}, Object.keys(ST).map(k => h("option", {value:k, selected:o.status === k}, ST[k])));
  const note = h("textarea", {placeholder:"Ваша заметка (клиент её не видит)"}); note.value = o.owner_note || "";
  box.append(h("div", {cls:"card"},
    h("div", {cls:"row"}, h("h2", {style:"margin:0;font:400 26px Georgia,serif", cls:"grow"}, "Заявка " + (o.number || "")), h("span", {cls:"mut sm"}, "отправлена " + fmt(o.submitted))),
    h("p", {cls:"sm mut"}, "Почта: ", del(o.email_status), " · WhatsApp: ", del(o.wa_status), " · согласие на обработку: ", o.consent ? "да" : "нет"),
    h("table", {}, Object.keys(FIELD).filter(k => o.data[k]).map(k => h("tr", {}, h("th", {style:"width:170px"}, FIELD[k]), h("td", {}, o.data[k])))),
    o.photos && o.photos.length ? h("div", {cls:"photos", style:"margin-top:12px"}, o.photos.map(u => h("a", {href:u, target:"_blank", rel:"noopener"}, h("img", {src:u, alt:"фото"})))) : null,
    h("label", {}, "Статус"), sel, h("label", {}, "Заметка"), note,
    h("div", {cls:"row", style:"margin-top:10px"},
      h("button", {cls:"btn gold", onclick:async () => { await api("order/" + id, {status:sel.value, note:note.value}); toast("Сохранено"); route(); }}, "Сохранить"),
      h("a", {cls:"btn", href:"#conv/" + o.conv_id}, "Разговор"))));
}

/* ---- conversations ---- */
async function convs(main, openId){
  const j = await api("convs");
  const split = h("div", {cls:"split"}), list = h("div", {cls:"card list"}), det = h("div", {});
  split.append(list, det); main.append(split);
  if(!j.convs.length) list.append(h("p", {cls:"mut"}, "Разговоров пока нет."));
  for(const c of j.convs) list.append(h("div", {style:"padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer", onclick:() => { location.hash = "conv/" + c.id; }},
    h("div", {cls:"row"}, h("b", {}, "#C" + c.id), c.owner_live ? h("span", {cls:"pill gold"}, "вы в чате") : null, c.q ? h("span", {cls:"pill warn"}, "вопрос") : null,
      c.ord ? h("span", {cls:"pill ok"}, c.ord) : null, h("span", {cls:"grow"}), h("span", {cls:"sm mut"}, fmt(c.updated))),
    h("div", {cls:"sm mut"}, (c.last || "").slice(0, 90) || "—")));
  const id = openId || (j.convs[0] && j.convs[0].id);
  if(id) convDetail(det, id);
}
let livePoll = null;
async function convDetail(box, id){
  clearInterval(livePoll);
  const draw = async () => {
    const j = await api("conv/" + id); const c = j.conv;
    box.textContent = "";
    const chat = h("div", {cls:"chat"});
    for(const m of j.messages){
      const sys = m.role === "karlo" && /подключился|вышел|joined|left/i.test(m.text || "");
      chat.append(h("div", {cls:"m " + m.role + (sys ? " sys" : "")},
        h("span", {cls:"t"}, (m.role === "user" ? "Клиент" : m.role === "owner" ? "Вы" : "Карло") + " · " + fmt(m.t)),
        m.text || (m.works ? "[показал работы: " + m.works.map(w => w.title).join(", ") + "]" : m.order ? "[карточка заявки]" : ""),
        m.images ? h("div", {}, m.images.map(u => h("img", {src:u, alt:"фото"}))) : null));
    }
    const ta = h("textarea", {placeholder:c.owner_live ? "Напишите клиенту — он увидит это в чате" : "Подключитесь, чтобы писать клиенту"});
    const send = async () => { if(!ta.value.trim()) return; await api("conv/" + id + "/say", {text:ta.value}); ta.value = ""; draw(); };
    box.append(h("div", {cls:"card"},
      h("div", {cls:"row"}, h("h2", {cls:"grow", style:"margin:0;font:400 24px Georgia,serif"}, "Разговор #C" + c.id),
        h("span", {cls:"sm mut"}, "язык: " + (c.lang || "—") + " · страница: " + (c.page || "—") + " · начат " + fmt(c.created))),
      j.orders.length ? h("p", {}, "Заявки: ", j.orders.map(o => h("a", {href:"#order/" + o.id, style:"margin-right:8px"}, o.number))) : null,
      chat,
      h("div", {cls:"row", style:"margin-top:10px"},
        h("button", {cls:"btn " + (c.owner_live ? "" : "gold"), onclick:async () => { await api("conv/" + id + "/live", {on:!c.owner_live}); draw(); }}, c.owner_live ? "Вернуть Карло" : "Подключиться к разговору"),
        h("a", {cls:"btn", href:"#", onclick:async e => { e.preventDefault(); const r = await api("conv/" + id + "/export", undefined, true); const b = await r.blob(); const a = h("a", {href:URL.createObjectURL(b), download:"karlo-conversation-" + id + ".json"}); a.click(); }}, "Экспорт"),
        h("button", {cls:"btn bad", onclick:async () => { if(!confirm("Удалить разговор и его фото? Отправленные заявки останутся.")) return; await api("conv/" + id + "/delete", {}); location.hash = "convs"; }}, "Удалить")),
      c.owner_live ? h("div", {style:"margin-top:10px"}, ta, h("button", {cls:"btn gold", style:"margin-top:6px", onclick:send}, "Отправить")) : null));
    chat.scrollTop = chat.scrollHeight;
    if(c.owner_live && !livePoll) livePoll = setInterval(() => { if(document.activeElement !== ta) draw(); }, 5000);
    if(!c.owner_live){ clearInterval(livePoll); livePoll = null; }
  };
  await draw();
}

/* ---- questions ---- */
async function questions(main){
  const j = await api("questions");
  if(!j.questions.length) main.append(h("div", {cls:"card mut"}, "Карло пока ни о чём не спрашивал."));
  for(const q of j.questions){
    const ta = h("textarea", {placeholder:"Ваш ответ — Карло передаст его клиенту"}), kb = h("input", {type:"checkbox", style:"width:auto"});
    main.append(h("div", {cls:"card"},
      h("div", {cls:"row"}, h("b", {}, "#Q" + q.id), q.urgent ? h("span", {cls:"pill bad"}, "срочно") : null,
        h("span", {cls:"pill " + (q.status === "open" ? "warn" : "ok")}, q.status === "open" ? "ждёт ответа" : "отвечен"),
        q.timeout_sent ? h("span", {cls:"pill"}, "клиенту сказали, что вы заняты") : null,
        h("span", {cls:"grow"}), h("a", {href:"#conv/" + q.conv_id, cls:"sm"}, "разговор #C" + q.conv_id), h("span", {cls:"sm mut"}, fmt(q.created))),
      h("p", {style:"font-size:16px;margin:8px 0"}, q.question), q.context ? h("p", {cls:"sm mut"}, q.context) : null,
      q.status === "open" ? h("div", {}, ta, h("div", {cls:"row", style:"margin-top:6px"},
        h("label", {cls:"row", style:"margin:0"}, kb, "добавить в базу знаний"), h("span", {cls:"grow"}),
        h("button", {cls:"btn gold", onclick:async () => { if(!ta.value.trim()) return; await api("question/" + q.id, {answer:ta.value, to_kb:kb.checked}); toast("Ответ передан"); route(); }}, "Ответить")))
        : h("p", {}, h("span", {cls:"mut"}, "Ответ (" + (q.channel || "") + ", " + fmt(q.answered) + "): "), q.answer)));
  }
}

/* ---- unresolved ---- */
async function unresolved(main){
  const j = await api("unresolved");
  const c = h("div", {cls:"card"}, h("p", {cls:"mut sm"}, "Что спрашивали клиенты, а в базе знаний ответа не нашлось. Добавьте ответ в базу — и отметьте «готово»."));
  if(!j.items.length) c.append(h("p", {cls:"mut"}, "Пусто."));
  c.append(h("table", {}, j.items.map(u => h("tr", {}, h("td", {}, u.query), h("td", {cls:"sm mut"}, fmt(u.created)), h("td", {}, u.conv_id ? h("a", {href:"#conv/" + u.conv_id}, "#C" + u.conv_id) : ""),
    h("td", {}, u.status === "open" ? h("button", {cls:"btn", onclick:async () => { await api("unresolved/" + u.id, {status:"done"}); route(); }}, "готово") : h("span", {cls:"pill ok"}, "готово"))))));
  main.append(c);
}

/* ---- knowledge base ---- */
async function kb(main){
  const j = await api("kb");
  const form = h("div", {cls:"card"});
  const F = {}; const fld = (k, label, tag) => { F[k] = h(tag || "input", {}); return h("div", {}, h("label", {}, label), F[k]); };
  F.verified = h("input", {type:"checkbox", style:"width:auto"}); F.published = h("input", {type:"checkbox", style:"width:auto"});
  let editId = null;
  const fill = it => { editId = it ? it.id : null; for(const k of ["section", "title", "body", "tags", "price", "image", "url"]) F[k].value = it ? (it[k] || "") : (k === "section" ? "faq" : "");
    F.verified.checked = it ? !!it.verified : true; F.published.checked = it ? !!it.published : true; $("#kbh").textContent = it ? "Изменить запись #" + it.id : "Новая запись"; form.scrollIntoView({behavior:"smooth"}); };
  form.append(h("h3", {id:"kbh", style:"margin:0 0 6px;font:400 22px Georgia,serif"}, "Новая запись"),
    h("div", {cls:"grid2"}, fld("section", "Раздел (services, prices, works, faq, workshop, docs…)"), fld("title", "Заголовок / вопрос")),
    fld("body", "Текст — только проверенные факты", "textarea"),
    h("div", {cls:"grid2"}, fld("tags", "Ключевые слова"), fld("price", "Цена (только реальная)"), fld("image", "Ссылка на фото (https://…)"), fld("url", "Ссылка на страницу (https://…)")),
    h("div", {cls:"row", style:"margin-top:8px"}, h("label", {cls:"row", style:"margin:0"}, F.verified, "проверено мастером"), h("label", {cls:"row", style:"margin:0"}, F.published, "Карло использует"),
      h("span", {cls:"grow"}), h("button", {cls:"btn", onclick:() => fill(null)}, "Очистить"),
      h("button", {cls:"btn gold", onclick:async () => { const b = {id:editId, verified:F.verified.checked, published:F.published.checked};
        for(const k of ["section", "title", "body", "tags", "price", "image", "url"]) b[k] = F[k].value; await api("kb/save", b); toast("Сохранено"); route(); }}, "Сохранить")));
  const file = h("input", {type:"file", accept:".pdf,.docx,.txt,.md,.csv,.json"});
  const files = h("div", {cls:"card"}, h("h3", {style:"margin:0 0 6px;font:400 22px Georgia,serif"}, "Файлы"),
    h("p", {cls:"sm mut"}, "PDF, DOCX, TXT. Текст извлекается, вы проверяете его и добавляете в базу. PDF читает ИИ — нужен ключ Anthropic."),
    h("div", {cls:"row"}, file, h("button", {cls:"btn gold", onclick:async () => { if(!file.files[0]) return; const fd = new FormData(); fd.append("file", file.files[0]);
      const r = await api("kb/file", fd); toast(r.chars ? "Извлечено символов: " + r.chars : "Текст не извлечён: " + r.status); route(); }}, "Загрузить")),
    h("table", {}, j.files.map(f => h("tr", {}, h("td", {}, f.name), h("td", {cls:"sm mut"}, Math.round(f.size / 1024) + " КБ · " + (f.chars || 0) + " симв."), h("td", {}, h("span", {cls:"pill"}, f.status)),
      h("td", {}, f.chars && f.status !== "published" ? h("button", {cls:"btn", onclick:async () => { const x = await api("kb/file/" + f.id); if(confirm("Добавить в базу этот текст?\n\n" + (x.file.text || "").slice(0, 1500))){ await api("kb/file/" + f.id + "/publish", {}); route(); } }}, "проверить и добавить") : null,
        h("button", {cls:"btn bad", onclick:async () => { if(confirm("Удалить файл?")){ await api("kb/file/" + f.id + "/delete", {}); route(); } }}, "удалить"))))));
  const q = h("input", {placeholder:"Поиск по базе"}), tbl = h("table", {});
  const draw = () => { tbl.textContent = ""; const s = q.value.toLowerCase();
    for(const it of j.items.filter(i => !s || (i.title + " " + i.body + " " + i.tags).toLowerCase().includes(s)))
      tbl.append(h("tr", {cls:"click", onclick:() => fill(it)}, h("td", {cls:"sm mut", style:"width:90px"}, it.section), h("td", {}, h("b", {}, it.title), h("div", {cls:"sm mut"}, (it.body || "").slice(0, 160))),
        h("td", {}, it.verified ? h("span", {cls:"pill ok"}, "проверено") : h("span", {cls:"pill warn"}, "уточнить"), it.published ? null : h("span", {cls:"pill"}, "скрыто")),
        h("td", {}, h("button", {cls:"btn bad", onclick:async e => { e.stopPropagation(); if(confirm("Удалить запись?")){ await api("kb/" + it.id + "/delete", {}); route(); } }}, "×")))); };
  q.addEventListener("input", draw); draw();
  main.append(form, files, h("div", {cls:"card"}, h("p", {cls:"sm mut"}, "Записи «уточнить» Карло не выдаёт за факт — он передаёт вопрос вам."), q, tbl));
}

/* ---- settings ---- */
async function settingsTab(main){
  const s = OV.settings, wh = s.work_hours;
  const days = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"].map((d, i) => h("label", {cls:"row", style:"margin:0 8px 0 0"}, h("input", {type:"checkbox", style:"width:auto", "data-d":i, checked:wh.days.includes(i)}), d));
  const I = {from:h("input", {type:"time", value:wh.from}), to:h("input", {type:"time", value:wh.to}), tz:h("input", {value:wh.tz}),
    timeout:h("input", {type:"number", min:10, max:1440, value:s.owner_timeout_min}), budget:h("input", {type:"number", min:0, max:200, step:"0.5", value:s.daily_budget_usd}),
    voice:h("input", {type:"checkbox", style:"width:auto", checked:s.voice_enabled}), voice_id:h("input", {value:s.voice_id, placeholder:"ID голоса ElevenLabs"}),
    calls:h("input", {type:"checkbox", style:"width:auto", checked:s.calls_enabled})};
  const contacts = Object.entries(s.contacts).map(([k, v]) => { const i = h("input", {value:v, "data-k":k}); return h("div", {}, h("label", {}, k), i); });
  const vbox = h("div", {});
  main.append(h("div", {cls:"card"},
    h("h3", {style:"margin:0;font:400 22px Georgia,serif"}, "Рабочие часы"), h("p", {cls:"sm mut"}, "В рабочее время Карло говорит, что мастер ответит скоро; срочные звонки — только в эти часы."),
    h("div", {cls:"row"}, days), h("div", {cls:"grid2"}, h("div", {}, h("label", {}, "с"), I.from), h("div", {}, h("label", {}, "до"), I.to)), h("label", {}, "Часовой пояс"), I.tz,
    h("label", {}, "Если мастер не ответил за, минут — Карло честно говорит клиенту, что ответ задерживается"), I.timeout,
    h("label", {}, "Дневной лимит расходов на ИИ, $ (потом Карло предлагает написать в WhatsApp)"), I.budget,
    h("h3", {style:"margin:16px 0 0;font:400 22px Georgia,serif"}, "Голос и звонки"),
    h("label", {cls:"row"}, I.voice, "Голос Карло включён" + (OV.integrations.voice ? "" : " (ElevenLabs не подключён)")), I.voice_id,
    h("button", {cls:"btn", style:"margin-top:6px", onclick:async () => { vbox.textContent = "Загрузка…"; const v = await api("voices"); vbox.textContent = "";
      if(!v.ok) return vbox.append(h("p", {cls:"mut"}, "ElevenLabs не подключён."));
      for(const x of v.voices) vbox.append(h("div", {cls:"row", style:"margin:4px 0"}, h("b", {cls:"grow"}, x.name, " ", h("span", {cls:"sm mut"}, Object.values(x.labels).join(", "))),
        x.preview ? h("audio", {controls:true, src:x.preview, preload:"none", style:"height:30px"}) : null, h("button", {cls:"btn", onclick:() => { I.voice_id.value = x.id; toast("Выбран: " + x.name); }}, "выбрать"))); }}, "Показать голоса"), vbox,
    h("label", {cls:"row"}, I.calls, "Звонить мне по срочным вопросам" + (OV.integrations.calls ? "" : " (Twilio не подключён)")),
    h("h3", {style:"margin:16px 0 0;font:400 22px Georgia,serif"}, "Контакты, которые Карло даёт клиентам"), h("div", {cls:"grid2"}, contacts),
    h("button", {cls:"btn gold", style:"margin-top:14px", onclick:async () => {
      const ct = {}; for(const i of main.querySelectorAll("[data-k]")) ct[i.dataset.k] = i.value;
      await api("settings", {work_hours:{tz:I.tz.value, from:I.from.value, to:I.to.value, days:[...main.querySelectorAll("[data-d]")].filter(x => x.checked).map(x => +x.dataset.d)},
        owner_timeout_min:+I.timeout.value, daily_budget_usd:+I.budget.value, voice_enabled:I.voice.checked, voice_id:I.voice_id.value, calls_enabled:I.calls.checked, contacts:ct});
      toast("Настройки сохранены"); route(); }}, "Сохранить")));
}

/* ---- integrations status ---- */
async function status(main){
  const I = OV.integrations;
  main.append(h("div", {cls:"card"}, h("h3", {style:"margin:0 0 8px;font:400 22px Georgia,serif"}, "Подключения"),
    h("p", {cls:"sm mut"}, "Ключи вводятся только в Cloudflare (Workers → karlo-ai → Settings → Variables and Secrets). Как получить каждый — docs/karlo-ai-setup.md. Кнопка «проверить» действительно отправляет тестовое сообщение вам."),
    h("table", {}, Object.keys(INTEG).map(k => { const out = h("span", {cls:"sm mut"});
      return h("tr", {}, h("td", {}, INTEG[k]), h("td", {}, I[k] ? h("span", {cls:"pill ok"}, "подключено") : h("span", {cls:"pill bad"}, "не подключено")),
        h("td", {}, TEST[k] && I[k] ? h("button", {cls:"btn", onclick:async () => { out.textContent = "…"; try{ const r = await api("test/" + TEST[k], {}); out.textContent = (r.ok ? "✓ " : "✗ ") + (r.why || r.id || ""); }catch(e){ out.textContent = "✗ " + e.message; } }}, "проверить") : null, " ", out)); }))),
    h("div", {cls:"card"}, h("h3", {style:"margin:0 0 8px;font:400 22px Georgia,serif"}, "Расходы ИИ"),
      h("p", {}, "Модель: ", h("b", {}, OV.model), " · сегодня ≈ $", (OV.spent_today || 0).toFixed(2), " из $", OV.settings.daily_budget_usd),
      h("table", {}, h("tr", {}, ["день", "запросов", "вход", "выход", "кэш", "голос, симв."].map(t => h("th", {}, t))),
        OV.usage.map(u => h("tr", {}, h("td", {}, u.day), h("td", {}, u.requests), h("td", {}, u.input), h("td", {}, u.output), h("td", {}, u.cache_read), h("td", {}, u.tts_chars))))));
}

route();
})();
</script></body></html>`;
