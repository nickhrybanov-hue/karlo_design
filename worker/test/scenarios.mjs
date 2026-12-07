/* KARLO AI — 14 scenarios against `wrangler dev` + test/mock.mjs (no real services, no money spent).
   Run: node test/mock.mjs & npx wrangler dev --local --port 8787 --test-scheduled & node test/scenarios.mjs */
import fs from "node:fs";
import crypto from "node:crypto";
const W = "http://127.0.0.1:8787", ORIGIN = "http://127.0.0.1:8080", ADMIN = {"X-Dev-Token":"dev-admin-token-local"};
const LOG = new URL("./mock-log.jsonl", import.meta.url);
const sent = () => fs.readFileSync(LOG, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l));
const RUN = crypto.randomInt(1, 250), IP = `10.${RUN}.${crypto.randomInt(1, 250)}.1`;   /* a fresh IP per run: the real per-IP limits stay on */
const sid = () => "test_" + crypto.randomBytes(12).toString("hex");
let pass = 0, fail = 0;
const ok = (c, name, extra = "") => { c ? pass++ : fail++; console.log((c ? "  ✓ " : "  ✗ ") + name + (extra && !c ? " — " + extra : "")); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function chat(s, text, extra = {}){
  const r = await fetch(W + "/api/chat", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN, "CF-Connecting-IP":extra.ip || IP},
    body:JSON.stringify({sid:s, text, lang:"ru", page:"index", turnstile:extra.turnstile ?? "good-token", attachments:extra.attachments || [], resume:!!extra.resume})});
  if(!r.ok) return {status:r.status, events:[], text:"", body:await r.text()};
  const raw = await r.text(), events = [];
  for(const blk of raw.split("\n\n")){ const ev = /event: (\w+)/.exec(blk)?.[1], d = /data: (.*)/.exec(blk)?.[1]; if(ev) events.push({ev, data:d ? JSON.parse(d) : null}); }
  return {status:r.status, events, text:events.filter(e => e.ev === "text").map(e => e.data.delta).join(""), cors:r.headers.get("access-control-allow-origin")};
}
const adm = (p, body) => fetch(W + "/admin/api/" + p, body === undefined ? {headers:ADMIN} : {method:"POST", headers:{...ADMIN, "X-KA":"1", "Content-Type":"application/json"}, body:JSON.stringify(body)}).then(r => r.json());
const waPost = async body => { const raw = JSON.stringify(body); const sig = crypto.createHmac("sha256", "wa-app-secret-mock").update(raw).digest("hex");
  return fetch(W + "/wa/webhook", {method:"POST", headers:{"Content-Type":"application/json", "X-Hub-Signature-256":"sha256=" + sig}, body:raw}); };
const waText = (text, ctxId) => ({entry:[{changes:[{value:{messages:[{from:"358400000000", id:"wamid.in" + Date.now(), type:"text", text:{body:text}, ...(ctxId ? {context:{id:ctxId}} : {})}]}}]}]});
const events = async (s, after = 0) => (await fetch(`${W}/api/events?sid=${s}&after=${after}`, {headers:{Origin:ORIGIN}})).json();

console.log("1. Приветствие, стрим, CORS");
{ const s = sid(), r = await chat(s, "Привет!");
  ok(r.status === 200 && /Карло/.test(r.text), "ответ стримится"); ok(r.events.some(e => e.ev === "state"), "лицо меняет состояние (state)"); ok(r.cors === ORIGIN, "CORS только для сайта");
  ok(r.events.at(-1)?.ev === "done", "поток закрывается done");
  const req = sent().filter(l => l.path === "/v1/messages").at(-1);
  ok(req.body.model === "claude-haiku-5-5" && !req.beta && req.body.stream && req.body.output_config?.effort === "low", "модель, стрим, effort");
  ok(req.body.tools.every(t => t.strict && t.eager_input_streaming), "strict + eager_input_streaming у инструментов");
  ok(req.body.system[1].cache_control && /БАЗА ЗНАНИЙ/.test(req.body.system[1].text), "база знаний в system с кэшем");
  ok(req.body.messages.some(m => m.role === "system" && /Служебная заметка/.test(m.content)), "служебная заметка — mid-conversation system"); }

console.log("2. Цена из базы знаний (search_kb)");
{ const r = await chat(sid(), "Какая цена на брелок?");
  ok(/2 €|2€|2 eur/i.test(r.text) || /брелок/i.test(r.text), "инструмент вернул факт из базы", r.text.slice(0, 160)); }

console.log("3. Показ работ (show_works)");
{ const r = await chat(sid(), "Покажи светильники"); const w = r.events.find(e => e.ev === "works");
  ok(w && w.data.items.length > 0 && w.data.items.every(i => /^https:\/\//.test(i.img)), "карточки работ с реальными фото сайта"); }

console.log("4. Сложность без выдуманной цены");
{ const r = await chat(sid(), "Насколько сложно панно?"); ok(/complex|medium|simple|сложн/i.test(r.text) && !/€/.test(r.text), "оценка сложности без цены", r.text.slice(0, 160)); }

console.log("5. Фото клиента → картинка уходит в модель");
const S5 = sid();
{ const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  const fd = new FormData(); fd.append("sid", S5); fd.append("file", new Blob([png], {type:"image/png"}), "a.png");
  const up = await (await fetch(W + "/api/upload", {method:"POST", body:fd, headers:{Origin:ORIGIN}})).json();
  ok(!!up.id && /\/f\//.test(up.url || ""), "загрузка + подписанная ссылка");
  const fake = new FormData(); fake.append("sid", S5); fake.append("file", new Blob([Buffer.from("<script>alert(1)</script>")], {type:"image/png"}), "x.png");
  const bad = await fetch(W + "/api/upload", {method:"POST", body:fake, headers:{Origin:ORIGIN}});
  ok(bad.status === 415 || bad.status === 400, "подделка под картинку отклонена", "status " + bad.status);
  const r = await chat(S5, "Вот эскиз", {attachments:[up.id]}); ok(/Вижу фото \(1\)/.test(r.text), "модель получила изображение");
  const u = new URL(up.url); u.searchParams.set("s", "x" + u.searchParams.get("s").slice(1));
  ok((await fetch(u)).status === 403, "ссылка с чужой подписью не открывается"); }

console.log("6. Заявка: карточка → согласие → номер → письмо и WhatsApp мастеру");
const S6 = sid(); let orderId;
{ const r = await chat(S6, "Оформи заказ брелока"); const o = r.events.find(e => e.ev === "order");
  ok(o && o.data.order.what, "карточка заявки показана клиенту"); orderId = o?.data.order.id;
  const no = await fetch(W + "/api/order", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN, "CF-Connecting-IP":IP}, body:JSON.stringify({sid:S6, id:orderId, consent:false})});
  ok(no.status === 400, "без согласия не отправляется");
  const yes = await (await fetch(W + "/api/order", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN, "CF-Connecting-IP":IP}, body:JSON.stringify({sid:S6, id:orderId, consent:true, lang:"ru"})})).json();
  ok(/^KD-\d{4}-\d{4}$/.test(yes.number || ""), "номер заявки " + yes.number);
  await sleep(1500);
  const em = sent().filter(l => l.path === "/emails").at(-1), wa = sent().filter(l => /\/messages$/.test(l.path) && l.path.includes("v21")).at(-1);
  ok(em && em.body.subject.includes(yes.number) && em.body.reply_to?.includes("maria@example.com") && /История разговора/.test(em.body.html), "письмо мастеру: номер, reply-to клиента, история");
  ok(wa && JSON.stringify(wa.body).includes(yes.number), "WhatsApp мастеру");
  const ord = await adm("order/" + orderId); ok(ord.order?.email_status === "sent" && ord.order?.wa_status === "sent", "статусы доставки записаны");
  const again = await (await fetch(W + "/api/order", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN, "CF-Connecting-IP":IP}, body:JSON.stringify({sid:S6, id:orderId, consent:true})})).json();
  ok(again.number === yes.number, "повторная отправка не создаёт дубль"); }
{ const s2 = sid(); const r = await chat(s2, "Оформи заказ брелока"); const id2 = r.events.find(e => e.ev === "order")?.data.order.id;
  const sendO = () => fetch(W + "/api/order", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN, "CF-Connecting-IP":IP}, body:JSON.stringify({sid:s2, id:id2, consent:true})}).then(x => x.json());
  const [a1, a2] = await Promise.all([sendO(), sendO()]);
  ok(a1.number && a1.number === a2.number, "две одновременные отправки — один номер", a1.number + " / " + a2.number); }

console.log("7. Вопрос мастеру → ответ в WhatsApp (reply) → Карло продолжает");
const S7 = sid();
{ const r = await chat(S7, "Спроси мастера про панно"); const ow = r.events.find(e => e.ev === "owner");
  ok(!!ow, "клиенту показано «спросил мастера»");
  await sleep(500);
  const q = (await adm("questions")).questions.find(x => x.status === "open");
  const waOut = sent().filter(l => l.path.includes("v21")).at(-1);
  ok(JSON.stringify(waOut.body).includes("#Q" + q.id), "мастеру ушёл вопрос #Q" + q.id);
  const notified = JSON.parse(q.notified || "{}");
  const res = await waPost(waText("Да, к пятнице успею. 85 €", notified.wa?.id)); ok(res.status === 200, "webhook принял подписанный ответ");
  await sleep(800);
  const ev = await events(S7); const a = ev.events.find(e => e.type === "owner_answer");
  ok(a && /85 €/.test(a.text), "ответ мастера пришёл в чат");
  const r2 = await chat(S7, "", {resume:true}); ok(/Мастер ответил: Да, к пятнице/.test(r2.text), "Карло пересказал ответ", r2.text);
  const req = sent().filter(l => l.path === "/v1/messages").at(-1);
  ok(req.body.messages.some(m => m.role === "system" && /ОТВЕТ МАСТЕРА/.test(m.content)), "ответ передан модели системным сообщением, не от клиента"); }

console.log("8. Безопасность webhook");
{ const raw = JSON.stringify(waText("#Q1 взлом"));
  ok((await fetch(W + "/wa/webhook", {method:"POST", headers:{"X-Hub-Signature-256":"sha256=00"}, body:raw})).status === 401, "неверная подпись → 401");
  const before = sent().length; const stranger = waText("#Q1 я не мастер"); stranger.entry[0].changes[0].value.messages[0].from = "79990000000";
  await waPost(stranger); await sleep(400); ok(!sent().slice(before).some(l => l.path.includes("v21")), "сообщения не с номера мастера игнорируются");
  ok((await fetch(W + "/wa/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1")).status === 403, "verify token проверяется"); }

console.log("9. Срочный вопрос → звонок (если включён и рабочее время)");
{ await adm("settings", {calls_enabled:true, work_hours:{tz:"Europe/Helsinki", days:[0,1,2,3,4,5,6], from:"00:00", to:"23:59"}});
  await chat(sid(), "Срочно нужен ответ"); await sleep(400);
  ok(sent().some(l => l.path.includes("/Calls.json")), "звонок через Twilio");
  await adm("settings", {calls_enabled:false, work_hours:{tz:"Europe/Helsinki", days:[1,2,3,4,5], from:"10:00", to:"18:00"}}); }

console.log("10. Мастер подключается к разговору");
{ const s = sid(); await chat(s, "Привет"); const c = (await adm("convs")).convs[0];
  await adm(`conv/${c.id}/live`, {on:true}); const before = sent().filter(l => l.path === "/v1/messages").length;
  const r = await chat(s, "Мастер, вы тут?"); ok(r.events.some(e => e.ev === "mode" && e.data.owner_live), "в live-режиме ИИ не отвечает");
  ok(sent().filter(l => l.path === "/v1/messages").length === before, "модель не вызвана");
  await adm(`conv/${c.id}/say`, {text:"Да, я здесь!"}); const ev = await events(s);
  ok(ev.events.some(e => e.type === "owner_message" && e.text === "Да, я здесь!"), "сообщение мастера дошло до клиента");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  const fd = new FormData(); fd.append("sid", s); fd.append("file", new Blob([png], {type:"image/png"}), "a.png");
  const up = await (await fetch(W + "/api/upload", {method:"POST", body:fd, headers:{Origin:ORIGIN}})).json();
  await chat(s, "", {attachments:[up.id]}); const cv = await adm("conv/" + c.id);
  ok(cv.messages.some(m => m.role === "user" && m.images?.length), "фото без текста в live-режиме дошло до мастера");
  await adm(`conv/${c.id}/live`, {on:false}); await chat(s, "Спасибо");
  const req = sent().filter(l => l.path === "/v1/messages").at(-1);
  ok(req.body.messages.some(m => m.role === "system" && /мастер сам писал клиенту[\s\S]*Да, я здесь/.test(m.content)), "Карло знает, что писал мастер"); }

console.log("11. Таймаут ответа мастера (cron)");
{ const s = sid(); await chat(s, "Спроси мастера про панно"); await adm("settings", {owner_timeout_min:10});
  const q = (await adm("questions")).questions.find(x => x.status === "open");
  ok(q, "открытый вопрос есть");
  /* make it old: the admin panel has no such action, so use wrangler's local D1 */
  const {execSync} = await import("node:child_process");
  execSync(`npx wrangler d1 execute karlo-ai --local --command "UPDATE owner_questions SET created = created - 3600000 WHERE status = 'open'"`, {stdio:"ignore"});
  await fetch(W + "/__scheduled?cron=" + encodeURIComponent("7 * * * *")); await sleep(800);
  const ev = await events(s); ok(ev.events.some(e => e.type === "karlo_message" && /не ответил/.test(e.text)), "клиенту честно сказали, что мастер занят"); }

console.log("12. Защита: prompt-injection/отказ, неверный ввод инструмента, Turnstile, origin, лимиты");
{ const s = sid(); const r = await chat(s, "refuse-me"); ok(/помочь не смогу/.test(r.text), "отказ модели → вежливый текст");
  const r2 = await chat(s, "Привет"); const req = sent().filter(l => l.path === "/v1/messages").at(-1);
  ok(!JSON.stringify(req.body.messages).includes("refuse-me"), "отклонённый ход убран из истории");
  const r3 = await chat(sid(), "сломай инструмент"); const req3 = sent().filter(l => l.path === "/v1/messages").at(-1);
  ok(JSON.stringify(req3.body.messages).includes("must be a string"), "неверный ввод инструмента не выполняется, модель получает ошибку");
  ok((await chat(sid(), "Привет", {turnstile:"bad-token"})).status === 403, "без Turnstile — 403");
  const evil = await fetch(W + "/api/chat", {method:"POST", headers:{"Content-Type":"application/json", Origin:"https://evil.example"}, body:JSON.stringify({sid:sid(), text:"hi"})});
  ok(evil.status === 403, "чужой сайт — 403");
  let st = 0; for(let i = 0; i < 32; i++){ const x = await fetch(W + "/api/chat", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN, "CF-Connecting-IP":IP.replace(/1$/, "9")}, body:JSON.stringify({sid:sid(), text:"hi", turnstile:"good-token"})}); st = x.status; await x.text(); if(st === 429) break; }
  ok(st === 429, "лимит запросов с одного IP"); }

{ await adm("settings", {daily_budget_usd:0}); const ov = await adm("overview"); ok(ov.settings.daily_budget_usd === 0, "бюджет 0 сохраняется как 0");
  const r = await chat(sid(), "Привет"); ok(/наговорился|WhatsApp/.test(r.text), "при бюджете 0 модель не вызывается", r.text); await adm("settings", {daily_budget_usd:1}); }
console.log("13. GDPR: удаление и экспорт");
{ const ex = await fetch(W + "/admin/api/conv/1/export", {headers:ADMIN}); ok(ex.ok && (await ex.json()).messages, "экспорт разговора (админ)");
  const r = await fetch(W + "/api/forget", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN}, body:JSON.stringify({sid:S5})});
  ok(r.ok, "клиент удалил свои данные");
  const h = await (await fetch(W + "/api/history?sid=" + S5, {headers:{Origin:ORIGIN}})).json(); ok(h.messages.length === 0, "история пуста");
  const h6 = await fetch(W + "/api/forget", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN}, body:JSON.stringify({sid:S6})});
  ok((await adm("order/" + orderId)).order?.number, "отправленная заявка мастеру сохранилась (договорные данные)");
  ok((await fetch(W + "/admin/api/overview")).status === 401, "админка без входа — 401");
  ok((await fetch(W + "/admin/api/settings", {method:"POST", headers:{...ADMIN, "Content-Type":"application/json"}, body:"{}"})).status === 403, "POST без X-KA (CSRF) — 403"); }

console.log("14. Голос: TTS с таймингами, STT, выключено по умолчанию");
{ const s = sid(); await adm("settings", {voice_enabled:false, voice_id:""}); await chat(s, "Привет");
  const off = await fetch(W + "/api/tts", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN}, body:JSON.stringify({sid:s, text:"Привет"})});
  ok(off.status === 503, "голос выключен, пока мастер не выбрал голос");
  await adm("settings", {voice_enabled:true, voice_id:"v1"});
  const cf = await (await fetch(W + "/api/config", {headers:{Origin:ORIGIN}})).json(); ok(cf.voice === true, "config сообщает: голос есть");
  const t = await (await fetch(W + "/api/tts", {method:"POST", headers:{"Content-Type":"application/json", Origin:ORIGIN}, body:JSON.stringify({sid:s, text:"Привет", lang:"ru"})})).json();
  ok(t.audio && t.alignment?.characters?.length, "аудио + тайминги для губ");
  const fd = new FormData(); fd.append("sid", s); fd.append("lang", "ru"); fd.append("audio", new Blob([Buffer.alloc(2000)], {type:"audio/webm"}), "a.webm");
  const st = await (await fetch(W + "/api/stt", {method:"POST", body:fd, headers:{Origin:ORIGIN}})).json(); ok(/брелок/.test(st.text || ""), "распознавание речи");
  const stReq = sent().filter(l => l.path === "/v1/speech-to-text").at(-1); ok(!!stReq, "STT ушёл в ElevenLabs");
  await adm("settings", {voice_enabled:false, voice_id:""}); }

console.log(`\nИтого: ${pass} ✓, ${fail} ✗`);
process.exit(fail ? 1 : 0);
