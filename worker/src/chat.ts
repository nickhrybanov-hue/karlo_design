/* KARLO AI — the conversation: knowledge base, tools, and the Claude loop streamed to the chat (SSE).
   The loop is our own (not the SDK runner) so that a human can be put in the loop, every step is logged,
   and the model can never send a request to the master by itself — only the visitor's button does that. */
import Anthropic from "@anthropic-ai/sdk";
import {Env, Conv, Lang, SAY, Settings, addMessage, addUsage, clip, fileUrl, localTime, now, pushEvent, randId, spentToday, workingNow} from "./lib";
import {PERSONA} from "./prompt";
import {callOwner, emailOwner, whatsappOwner} from "./notify";

type Sse = (event: string, data: unknown) => Promise<void>;
type Ctx = {env:Env; conv:Conv; lang:Lang; base:string; sse:Sse; s:Settings};
export const MODEL_DEFAULT = "claude-haiku-5-5";   /* the cheapest current model; set MODEL = "claude-opus-5-5" in wrangler.toml for the strongest */
const MAX_ROUNDS = 6, MAX_ROWS = 160;

/* ---------- knowledge base ---------- */
export type KbItem = {id:number; section:string; title:string; body:string; tags:string; price:string | null; image:string | null; url:string | null; verified:number};
function ftsQuery(q: string){
  const toks = q.toLowerCase().normalize("NFKC").split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 2).slice(0, 12);
  /* a light stemmer for Russian / Finnish / English: search by the beginning of each word */
  return toks.map(w => '"' + (w.length > 5 ? w.slice(0, Math.max(4, w.length - 2)) : w).replace(/"/g, "") + '"*').join(" OR ");
}
export async function searchKb(env: Env, q: string, section?: string, n = 6): Promise<KbItem[]>{
  const fq = ftsQuery(q); if(!fq) return [];
  const sql = "SELECT k.id, k.section, k.title, k.body, k.tags, k.price, k.image, k.url, k.verified FROM kb_fts f JOIN kb_items k ON k.id = f.rowid " +
    "WHERE kb_fts MATCH ?1 AND k.published = 1" + (section ? " AND k.section = ?3" : "") + " ORDER BY bm25(kb_fts, 5, 1, 3) LIMIT ?2";
  const st = env.DB.prepare(sql); const b = section ? st.bind(fq, n, section) : st.bind(fq, n);
  return (await b.all<KbItem>()).results;
}
export async function kbDigest(env: Env){
  const rows = (await env.DB.prepare("SELECT id, section, title, body, price, verified FROM kb_items WHERE published = 1 ORDER BY section, id").all<KbItem>()).results;
  let out = "", full = rows.reduce((n, r) => n + r.body.length, 0) < 40000;
  for(const r of rows){
    out += `[#${r.id}] ${r.section} · ${r.title}` + (r.price ? ` · цена: ${r.price}` : "") + (r.verified ? "" : " · НЕ ПРОВЕРЕНО МАСТЕРОМ") + "\n";
    out += (full ? r.body : r.body.slice(0, 220) + (r.body.length > 220 ? "… (подробнее через search_kb)" : "")) + "\n\n";
  }
  return out.trim();
}

/* ---------- tools ---------- */
const str = (d: string) => ({type:"string", description:d});
const TOOLS: Anthropic.Beta.BetaTool[] = [
  {name:"search_kb", description:"Search the workshop knowledge base (products, materials, technologies, prices, workshop classes, Media Lab, process, contacts, FAQ). Use before answering about details. Returns facts with ids; an empty result means the workshop has no data on it.",
    input_schema:{type:"object", properties:{query:str("Keywords in any language, e.g. «брелок орех цена»")}, required:["query"], additionalProperties:false}, strict:true, eager_input_streaming:true},
  {name:"show_works", description:"Show the visitor photos of real works from the workshop catalogue that match a topic (cards appear in the chat). The only way to show pictures.",
    input_schema:{type:"object", properties:{topic:str("What to show, e.g. «брелок», «светильник с именем», «вывеска», «подарок»")}, required:["topic"], additionalProperties:false}, strict:true, eager_input_streaming:true},
  {name:"estimate_complexity", description:"Rough complexity of an item (simple / medium / complex) and whether the master must look at it. Does not give a price.",
    input_schema:{type:"object", properties:{description:str("What the item is"), size:str("Size as the visitor said it, or empty"),
      custom_design:{type:"boolean", description:"A new design must be drawn"}, engraving:{type:"boolean", description:"Engraving is needed"},
      layers:{type:"integer", description:"Number of wood layers (1 if unknown)"}, lighting:{type:"boolean", description:"Built-in lighting or electronics"}},
      required:["description", "size", "custom_design", "engraving", "layers", "lighting"], additionalProperties:false}, strict:true, eager_input_streaming:true},
  {name:"draft_order", description:"Save what is known about the visitor's pre-order (empty string = unknown). With ready=true the visitor sees the summary card and can send it to the master with their own button.",
    input_schema:{type:"object", properties:{what:str("What to make"), for_whom:str("For whom / occasion"), size:str("Size"), material:str("Material"), engraving:str("Engraving yes/no and where"),
      text_or_image:str("Text or image to put on it"), budget:str("Budget"), date:str("When it is needed"), name:str("Visitor's name"), contact:str("Phone, WhatsApp or e-mail"),
      notes:str("Other wishes"), ready:{type:"boolean", description:"Show the card for confirmation now"}},
      required:["what", "for_whom", "size", "material", "engraving", "text_or_image", "budget", "date", "name", "contact", "notes", "ready"], additionalProperties:false}, strict:true, eager_input_streaming:true},
  {name:"ask_owner", description:"Ask the master (the owner) a question you cannot answer from the knowledge base: non-standard items, prices that are not listed, deadlines, technical feasibility. He is notified on WhatsApp / e-mail and answers later.",
    input_schema:{type:"object", properties:{question:str("Short, concrete question for the master"), context:str("What the visitor wants, sizes, material, anything useful"),
      urgent:{type:"boolean", description:"Only if the visitor needs an answer today"}}, required:["question", "context", "urgent"], additionalProperties:false}, strict:true, eager_input_streaming:true},
  {name:"get_owner_answer", description:"Check whether the master has answered a question asked earlier with ask_owner.",
    input_schema:{type:"object", properties:{question_id:{type:"integer"}}, required:["question_id"], additionalProperties:false}, strict:true, eager_input_streaming:true},
];

/* tolerant input check (inputs stream eagerly, so the server does not validate them) */
function valid(name: string, inp: any): string | null{
  const t = TOOLS.find(x => x.name === name) as any; if(!t) return "unknown tool";
  if(!inp || typeof inp !== "object") return "input must be an object";
  for(const k of t.input_schema.required){ if(!(k in inp)) return "missing " + k; const want = t.input_schema.properties[k].type;
    if(want === "string" && typeof inp[k] !== "string") return k + " must be a string";
    if(want === "boolean" && typeof inp[k] !== "boolean") return k + " must be a boolean";
    if(want === "integer" && !Number.isInteger(inp[k])) return k + " must be an integer"; }
  return null;
}

export const ORDER_FIELDS = ["what", "for", "size", "material", "engraving", "text", "budget", "date", "name", "contact", "notes"] as const;
export async function orderCard(env: Env, base: string, row: {id:string; number:string | null; data:string; photos:string | null}){
  const d = JSON.parse(row.data || "{}"), photos: string[] = JSON.parse(row.photos || "[]");
  const card: any = {id:row.id, number:row.number || undefined, photos:[] as string[]};
  for(const k of ORDER_FIELDS) if(d[k]) card[k] = d[k];
  for(const p of photos) card.photos.push(await fileUrl(env, base, p, 7));
  return card;
}

function complexity(i: any){
  const why: string[] = []; let score = 1;
  if(i.custom_design){ score++; why.push("новый макет рисуется с нуля"); }
  if(i.engraving){ score++; why.push("гравировка"); }
  const L = Math.max(1, i.layers | 0); if(L > 1){ score += L > 3 ? 2 : 1; why.push(L + " слоя(ёв) дерева"); }
  if(i.lighting){ score += 2; why.push("подсветка или электроника"); }
  const nums = String(i.size || "").replace(",", ".").match(/\d+(\.\d+)?\s*(мм|mm|см|cm|м\b|m\b)?/gi) || [];
  const mm = nums.map(n => { const v = parseFloat(n); return /см|cm/i.test(n) ? v * 10 : /(^|\d\s*)(м|m)$/i.test(n.trim()) ? v * 1000 : v; });
  const big = mm.length ? Math.max(...mm) : 0;
  if(big > 600){ score += 2; why.push("большой размер (" + Math.round(big) + " мм)"); } else if(big > 280){ score++; why.push("размер больше стандартного листа"); }
  const level = score <= 2 ? "простое" : score <= 4 ? "среднее" : "сложное";
  const needsMaster = score >= 5 || big > 600 || !!i.lighting || /мебел|furniture|huonekal|двер|door|стол|table|кроват|bed/i.test(i.description);
  return {level, reasons:why, needs_master:needsMaster, note:"Цена этим не определяется — цену и срок называет мастер."};
}

async function runTool(c: Ctx, name: string, inp: any): Promise<{content:string; is_error?:boolean}>{
  const {env, conv} = c;
  const bad = valid(name, inp); if(bad) return {content:"INVALID_INPUT: " + bad, is_error:true};
  if(name === "search_kb"){
    const r = await searchKb(env, clip(inp.query, 300));
    if(!r.length){ await env.DB.prepare("INSERT INTO unresolved(conv_id, created, query) VALUES (?, ?, ?)").bind(conv.id, now(), clip(inp.query, 300)).run(); return {content:"Ничего не найдено. В базе знаний нет данных — не выдумывай; при необходимости спроси мастера (ask_owner)."}; }
    return {content:r.map(k => `[#${k.id}] ${k.section} · ${k.title}${k.price ? " · цена: " + k.price : ""}${k.verified ? "" : " · НЕ ПРОВЕРЕНО"}\n${k.body}`).join("\n\n")};
  }
  if(name === "show_works"){
    let r = await searchKb(env, clip(inp.topic, 200), "works", 6);
    r = r.filter(k => k.image);
    if(!r.length) return {content:"В каталоге нет фотографий по этой теме. Скажи честно, что похожих примеров на сайте нет, и предложи уточнить у мастера."};
    const items = r.slice(0, 4).map(k => ({title:k.title, desc:k.body.split(" Категория:")[0], img:k.image, url:k.url}));
    await c.sse("works", {items});
    await addMessage(env, conv.id, "ui", null, {role:"karlo", works:items});
    return {content:"Показаны карточки: " + items.map(i => i.title).join("; ") + ". Клиент видит их под твоим сообщением."};
  }
  if(name === "estimate_complexity") return {content:JSON.stringify(complexity(inp))};
  if(name === "draft_order"){
    const up = (await env.DB.prepare("SELECT id FROM uploads WHERE conv_id = ? AND id NOT IN (SELECT value FROM orders, json_each(orders.photos) WHERE orders.conv_id = ?1 AND orders.status != 'draft') ORDER BY created").bind(conv.id).all<{id:string}>()).results.map(u => u.id);
    let row = await env.DB.prepare("SELECT id, number, data, photos FROM orders WHERE conv_id = ? AND status = 'draft' ORDER BY created DESC LIMIT 1").bind(conv.id).first<{id:string; number:string | null; data:string; photos:string | null}>();
    const prev = row ? JSON.parse(row.data) : {};
    const map: Record<string, string> = {what:"what", for_whom:"for", size:"size", material:"material", engraving:"engraving", text_or_image:"text", budget:"budget", date:"date", name:"name", contact:"contact", notes:"notes"};
    for(const [k, v] of Object.entries(map)){ const val = clip(inp[k], 600); if(val) prev[v] = val; }
    const t = now();
    if(row) await env.DB.prepare("UPDATE orders SET data = ?, photos = ?, updated = ? WHERE id = ?").bind(JSON.stringify(prev), JSON.stringify(up), t, row.id).run();
    else{ const id = randId("ord", 12); await env.DB.prepare("INSERT INTO orders(id, conv_id, status, created, updated, data, photos) VALUES (?, ?, 'draft', ?, ?, ?, ?)").bind(id, conv.id, t, t, JSON.stringify(prev), JSON.stringify(up)).run(); row = {id, number:null, data:"", photos:null}; }
    row.data = JSON.stringify(prev); row.photos = JSON.stringify(up);
    const missing = ["what", "contact"].filter(k => !prev[k]);
    if(inp.ready && !missing.length){
      const card = await orderCard(env, c.base, row);
      await c.sse("order", {order:card});
      await addMessage(env, conv.id, "ui", null, {role:"karlo", order:{id:row.id}});
      return {content:`Карточка заявки ${row.id} показана клиенту. Отправит её только он сам кнопкой «Отправить мастеру». Фото в заявке: ${up.length}.`};
    }
    return {content:`Черновик сохранён (${row.id}).` + (missing.length ? " Ещё не хватает: " + missing.join(", ") + "." : " Можно показывать карточку (ready=true), когда клиент готов.")};
  }
  if(name === "ask_owner"){
    const open = await env.DB.prepare("SELECT COUNT(*) n FROM owner_questions WHERE conv_id = ? AND status = 'open'").bind(conv.id).first<{n:number}>();
    if((open?.n || 0) >= 4) return {content:"У мастера уже несколько открытых вопросов из этого разговора. Не задавай новых — дождись ответа.", is_error:true};
    const q = clip(inp.question, 600), ctxText = clip(inp.context, 1500);
    const row = await env.DB.prepare("INSERT INTO owner_questions(conv_id, created, question, context, urgent) VALUES (?, ?, ?, ?, ?) RETURNING id").bind(conv.id, now(), q, ctxText, inp.urgent ? 1 : 0).first<{id:number}>();
    const id = row!.id, working = workingNow(c.s);
    const msg = `KARLO · вопрос #Q${id}${inp.urgent ? " (срочно)" : ""}\n${q}\n\nКонтекст: ${ctxText}\n\nОтветьте на это сообщение (свайп → «Ответить») или начните ответ с #Q${id}.`;
    const [wa, em] = await Promise.all([
      whatsappOwner(c.env, msg),
      emailOwner(c.env, `KARLO · вопрос #Q${id}${inp.urgent ? " (срочно)" : ""}`, `<p><b>${esc(q)}</b></p><p>${esc(ctxText)}</p><p>Ответить: в WhatsApp (начните с #Q${id}) или в админ-панели: <a href="${c.base}/admin">${c.base}/admin</a></p>`, msg + `\n\nАдмин-панель: ${c.base}/admin`),
    ]);
    let call = {ok:false, why:"not needed"} as {ok:boolean; why?:string};
    if(inp.urgent && c.s.calls_enabled && working) call = await callOwner(c.env, `Здравствуйте! Это Карло, помощник мастерской. Срочный вопрос от клиента: ${q}. Ответ отправьте, пожалуйста, в WhatsApp.`);
    const via = [wa.ok && "WhatsApp", em.ok && "e-mail", call.ok && "звонок"].filter(Boolean) as string[];
    await env.DB.prepare("UPDATE owner_questions SET wa_msg_id = ?, notified = ? WHERE id = ?").bind(wa.id || null, JSON.stringify({wa, em, call}), id).run();
    await c.sse("owner", {id});
    if(!via.length) return {content:`Вопрос #Q${id} записан, но сейчас НЕ удалось уведомить мастера (каналы не подключены). Мастер увидит его в админ-панели. Честно скажи клиенту, что вопрос записан, и предложи также написать мастеру в WhatsApp.`};
    return {content:`Вопрос #Q${id} отправлен мастеру (${via.join(", ")}). Сейчас ${working ? "рабочее время" : "нерабочее время — ответ, скорее всего, позже"}. Скажи клиенту, что ответ появится в этом чате, как только мастер ответит. Не придумывай ответ.`};
  }
  if(name === "get_owner_answer"){
    const r = await env.DB.prepare("SELECT id, status, answer FROM owner_questions WHERE id = ? AND conv_id = ?").bind(inp.question_id, conv.id).first<{id:number; status:string; answer:string | null}>();
    if(!r) return {content:"Такого вопроса в этом разговоре нет.", is_error:true};
    if(r.status !== "answered") return {content:`Мастер ещё не ответил на #Q${r.id}.`};
    await env.DB.prepare("UPDATE owner_questions SET delivered = 1 WHERE id = ?").bind(r.id).run();
    return {content:`ОТВЕТ МАСТЕРА на #Q${r.id}: ${r.answer}`};
  }
  return {content:"unknown tool", is_error:true};
}
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"} as Record<string, string>)[c]);

/* ---------- images of this turn ---------- */
const MODEL_IMG = /^image\/(jpeg|png|gif|webp)$/;
async function imageBlocks(env: Env, convId: number, ids: string[]){
  const blocks: any[] = [], notes: string[] = [];
  for(const id of ids.slice(0, 4)){
    const u = await env.DB.prepare("SELECT id, r2key, mime, size FROM uploads WHERE id = ? AND conv_id = ?").bind(id, convId).first<{id:string; r2key:string; mime:string; size:number}>();
    if(!u) continue;
    if(!MODEL_IMG.test(u.mime) || u.size > 4.8 * 1024 * 1024){ notes.push(`фото ${u.id} (${u.mime}) — ты его не видишь, но мастер получит его с заявкой`); continue; }
    const obj = await env.FILES.get(u.r2key); if(!obj) continue;
    const buf = new Uint8Array(await obj.arrayBuffer()); let bin = "";
    for(let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    blocks.push({type:"image", source:{type:"base64", media_type:u.mime, data:btoa(bin)}});
  }
  return {blocks, notes};
}

/* ---------- one turn ---------- */
export async function chatTurn(c: Ctx, input: {text:string; attachments:string[]; resume:boolean; page:string}){
  const {env, conv, lang, sse} = c;
  const rows = (await env.DB.prepare("SELECT id, role, api FROM messages WHERE conv_id = ? AND api IS NOT NULL ORDER BY id").bind(conv.id).all<{id:number; role:string; api:string}>()).results;
  if(rows.length > MAX_ROWS){ await sse("text", {delta:{ru:"Мы уже долго говорим — давайте начнём новый разговор: меню «⋯» → «Начать заново».", en:"We've talked a lot — let's start a new conversation: menu «⋯» → «Start again».", fi:"Olemme jutelleet paljon — aloitetaan uusi keskustelu: valikko «⋯» → «Aloita alusta».", uk:"Ми вже довго говоримо — почнімо нову розмову: меню «⋯» → «Почати знову»."}[lang]}); return; }
  const messages: any[] = rows.map(r => ({role:r.role, content:JSON.parse(r.api)}));
  const added: number[] = [];   /* rows of this turn, removed again if the model refuses */
  const remember = async (role: string, api: unknown, ui: unknown) => { await addMessage(env, conv.id, role, api, ui);
    const r = await env.DB.prepare("SELECT MAX(id) id FROM messages WHERE conv_id = ?").bind(conv.id).first<{id:number}>(); added.push(r!.id); };

  let delivered: number[] = [];
  const markDelivered = async () => { if(delivered.length) await env.DB.prepare(`UPDATE owner_questions SET delivered = 1 WHERE id IN (${delivered.join(",")})`).run(); delivered = []; };
  if(input.resume){
    const ans = (await env.DB.prepare("SELECT id, question, answer FROM owner_questions WHERE conv_id = ? AND status = 'answered' AND delivered = 0 ORDER BY id").bind(conv.id).all<{id:number; question:string; answer:string}>()).results;
    if(!ans.length) return;
    delivered = ans.map(a => a.id);   /* marked delivered once Karlo's answer is saved (or the turn is refused) */
    const u = [{type:"text", text:"(Клиент в чате и ждёт ответа мастера.)"}];
    const s = ans.map(a => `ОТВЕТ МАСТЕРА на вопрос #Q${a.id} («${a.question}»): ${a.answer}\nКлиент уже видит этот ответ в чате. Продолжи разговор с учётом ответа: коротко объясни, что это значит для клиента, и предложи следующий шаг. Не повторяй ответ дословно.`).join("\n\n");
    await remember("user", u, null); messages.push({role:"user", content:u});
    await remember("system", s, null); messages.push({role:"system", content:s});
  }else{
    const {blocks, notes} = await imageBlocks(env, conv.id, input.attachments);
    const text = input.text || (blocks.length ? "(фото)" : "");
    const u = [...blocks, {type:"text", text}];
    await remember("user", u, {role:"user", text:input.text, uploads:input.attachments});
    messages.push({role:"user", content:u});
    const on = await env.DB.prepare("SELECT owner_notes FROM conversations WHERE id = ?").bind(conv.id).first<{owner_notes:string | null}>();
    if(on?.owner_notes) await env.DB.prepare("UPDATE conversations SET owner_notes = NULL WHERE id = ?").bind(conv.id).run();
    const note = (on?.owner_notes ? `Пока ты был отключён, мастер сам писал клиенту в этом чате:\n${on.owner_notes}\nУчитывай это. ` : "") + `Служебная заметка (не от клиента): сейчас ${localTime(c.s)} (${workingNow(c.s) ? "рабочее время мастера" : "мастер вне рабочего времени"}). Язык сайта: ${lang}. Страница: ${clip(input.page, 60)}.` +
      (input.attachments.length ? ` Клиент прикрепил фото: ${input.attachments.length}.` : "") + (notes.length ? " " + notes.join("; ") + "." : "");
    await remember("system", note, null); messages.push({role:"system", content:note});
  }

  const client = new Anthropic({apiKey:env.ANTHROPIC_API_KEY, ...(env.ANTHROPIC_BASE_URL ? {baseURL:env.ANTHROPIC_BASE_URL} : {}), maxRetries:2});
  const system: any[] = [
    {type:"text", text:PERSONA},
    {type:"text", text:"БАЗА ЗНАНИЙ МАСТЕРСКОЙ (единственный источник фактов):\n\n" + await kbDigest(env), cache_control:{type:"ephemeral"}},
  ];
  let first = true;
  await sse("state", {face:"think"});
  for(let round = 0; round < MAX_ROUNDS; round++){
    if(await spentToday(env) > c.s.daily_budget_usd){ await sse("text", {delta:SAY.budget[lang]}); return; }
    const stream = client.beta.messages.stream({
      model:env.MODEL || MODEL_DEFAULT, max_tokens:8000, system, tools:TOOLS, messages,
      output_config:{effort:"low"}, cache_control:{type:"ephemeral"},
      ...((env.MODEL || MODEL_DEFAULT).startsWith("claude-opus") ? {betas:["server-side-fallback-2026-07-01"], fallbacks:"default"} : {}),
    } as any);
    let started = false;
    stream.on("text", (d: string) => { if(!started){ started = true; if(!first) sse("break", {}); sse("state", {face:"idle"}); } sse("text", {delta:d}); });
    let msg: Anthropic.Beta.BetaMessage;
    try{ msg = await stream.finalMessage(); }
    catch(e: any){
      if(e instanceof Anthropic.APIError) throw e;
      throw new Error("stream: " + (e?.message || e));
    }
    await addUsage(env, msg.usage as any);
    if(msg.stop_reason === "refusal"){
      await markDelivered();      /* the visitor already sees the master's answer; do not loop on it */
      /* never keep a refused turn: remove this turn's rows so the history stays clean */
      if(added.length) await env.DB.prepare(`UPDATE messages SET api = NULL WHERE id IN (${added.join(",")})`).run();
      await sse(started ? "break" : "state", {}); await sse("text", {delta:SAY.refusal[lang]}); await sse("state", {face:"sorry"});
      await addMessage(env, conv.id, "ui", null, {role:"karlo", text:SAY.refusal[lang]});
      return;
    }
    const text = msg.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    await remember("assistant", msg.content, text ? {role:"karlo", text} : null);
    await markDelivered();
    messages.push({role:"assistant", content:msg.content});
    if(started) first = false;
    const calls = msg.content.filter((b: any) => b.type === "tool_use") as Anthropic.Beta.BetaToolUseBlock[];
    if(msg.stop_reason !== "tool_use" || !calls.length) break;
    await sse("state", {face:"think"});
    const results: any[] = [];
    for(const call of calls){
      let r: {content:string; is_error?:boolean};
      try{ r = await runTool(c, call.name, call.input); }catch(e: any){ r = {content:"tool failed: " + (e?.message || e), is_error:true}; }
      results.push({type:"tool_result", tool_use_id:call.id, content:r.content, ...(r.is_error ? {is_error:true} : {})});
    }
    await remember("user", results, null);
    messages.push({role:"user", content:results});
  }
  await sse("state", {face:"idle"});
}
