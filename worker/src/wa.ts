/* KARLO AI — the owner's answers.
   WhatsApp Cloud API webhook: GET = Meta's verification; POST = messages, signed with X-Hub-Signature-256 (HMAC-SHA256 of the raw body
   with the app secret). Only messages from the owner's own number are accepted. A reply is matched to a question by
   WhatsApp's «reply to» context, or by «#Q12» in the text; «#C34 text» writes to a live conversation. */
import {Env, json, hmacHex, safeEqual, now, pushEvent, clip} from "./lib";
import {whatsappOwner} from "./notify";

export async function answerQuestion(env: Env, id: number, answer: string, channel: string){
  const q = await env.DB.prepare("SELECT id, conv_id, status FROM owner_questions WHERE id = ?").bind(id).first<{id:number; conv_id:number; status:string}>();
  if(!q) return null;
  const text = clip(answer, 2000);
  await env.DB.prepare("UPDATE owner_questions SET status = 'answered', answer = ?, answered = ?, channel = ?, delivered = 0 WHERE id = ?").bind(text, now(), channel, id).run();
  await pushEvent(env, q.conv_id, "owner_answer", text);
  return q;
}

export async function waWebhook(req: Request, env: Env, ctx: ExecutionContext): Promise<Response>{
  const url = new URL(req.url);
  if(req.method === "GET"){
    if(env.WA_VERIFY_TOKEN && url.searchParams.get("hub.mode") === "subscribe" && safeEqual(url.searchParams.get("hub.verify_token") || "", env.WA_VERIFY_TOKEN))
      return new Response(url.searchParams.get("hub.challenge") || "", {status:200});
    return new Response("forbidden", {status:403});
  }
  if(req.method !== "POST") return new Response("method", {status:405});
  if(!env.WA_APP_SECRET) return new Response("not connected", {status:503});
  const raw = await req.arrayBuffer();
  if(raw.byteLength > 256 * 1024) return new Response("too large", {status:413});
  const sig = (req.headers.get("X-Hub-Signature-256") || "").replace(/^sha256=/, "");
  if(!sig || !safeEqual(await hmacHex(env.WA_APP_SECRET, raw), sig)) return new Response("bad signature", {status:401});
  let body: any; try{ body = JSON.parse(new TextDecoder().decode(raw)); }catch{ return new Response("bad json", {status:400}); }
  const owner = (env.OWNER_WHATSAPP || "").replace(/\D/g, "");
  const msgs: any[] = [];
  for(const e of body.entry || []) for(const ch of e.changes || []) for(const m of ch.value?.messages || []) msgs.push(m);
  for(const m of msgs){
    if(!owner || String(m.from || "").replace(/\D/g, "") !== owner) continue;      /* only the owner can answer */
    const text: string = m.text?.body || m.button?.text || m.interactive?.button_reply?.title || "";
    if(!text.trim()) continue;
    ctx.waitUntil(handleOwnerText(env, text, m.context?.id || null));
  }
  return json({ok:true});
}

async function handleOwnerText(env: Env, text: string, contextId: string | null){
  /* «#C34 …» — a message to a live conversation */
  const live = text.match(/^\s*#C(\d+)\s*[:\-–]?\s*([\s\S]+)$/i);
  if(live){
    const c = await env.DB.prepare("SELECT id FROM conversations WHERE id = ?").bind(+live[1]).first<{id:number}>();
    if(c){ await ownerMessage(env, c.id, live[2].trim()); await whatsappOwner(env, `✓ Отправлено в разговор #C${c.id}.`); }
    else await whatsappOwner(env, `Разговор #C${live[1]} не найден.`);
    return;
  }
  let id: number | null = null, answer = text.trim();
  const tag = text.match(/#Q(\d+)\s*[:\-–]?\s*([\s\S]*)$/i);
  if(tag){ id = +tag[1]; answer = tag[2].trim() || answer; }
  else if(contextId){ const q = await env.DB.prepare("SELECT id FROM owner_questions WHERE wa_msg_id = ?").bind(contextId).first<{id:number}>(); id = q?.id ?? null; }
  if(id == null){
    const open = (await env.DB.prepare("SELECT id FROM owner_questions WHERE status = 'open' ORDER BY id DESC LIMIT 2").all<{id:number}>()).results;
    if(open.length === 1) id = open[0].id;
    else{ await whatsappOwner(env, open.length ? `Не понял, к какому вопросу ответ. Начните сообщение с номера, например «#Q${open[0].id} …», или ответьте на сообщение с вопросом.` : "Сейчас нет открытых вопросов от Карло."); return; }
  }
  const q = await answerQuestion(env, id, answer, "whatsapp");
  await whatsappOwner(env, q ? `✓ Ответ на #Q${id} передан клиенту.` : `Вопрос #Q${id} не найден.`);
}

/* the owner writes into a conversation himself (from the admin panel or «#C34» in WhatsApp) */
export async function ownerMessage(env: Env, convId: number, text: string){
  const t = clip(text, 2000);
  await pushEvent(env, convId, "owner_message", t);
  await env.DB.prepare("UPDATE conversations SET owner_notes = COALESCE(owner_notes || char(10), '') || ?, updated = ? WHERE id = ?").bind(t, now(), convId).run();
}
