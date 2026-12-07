/* KARLO AI — Cloudflare Worker: the backend of the workshop's virtual employee.
   Public API for the chat on the website, the owner's admin panel (behind Cloudflare Access),
   the WhatsApp webhook for the owner's answers, and the scheduled clean-up. */
import Anthropic from "@anthropic-ai/sdk";
import {Env, SAY, SID_RE, addMessage, clip, conversation, cors, fileOk, fileUrl, integrations, ipHash, json, langOf, limit, now, originAllowed, pushEvent, randId, settings, turnstileOk, escHtml} from "./lib";
import {chatTurn, orderCard, ORDER_FIELDS} from "./chat";
import {emailOwner, whatsappOwner} from "./notify";
import {waWebhook} from "./wa";
import {tts, stt} from "./voice";
import {admin} from "./admin";
import {cron} from "./cron";

const IMG_MAX = 8 * 1024 * 1024;
function sniff(b: Uint8Array): string | null{
  const s = (o: number, t: string) => Array.from(t).every((ch, i) => b[o + i] === ch.charCodeAt(0));
  if(b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if(b[0] === 0x89 && s(1, "PNG")) return "image/png";
  if(s(0, "GIF8")) return "image/gif";
  if(s(0, "RIFF") && s(8, "WEBP")) return "image/webp";
  if(s(4, "ftyp") && ["heic", "heix", "hevc", "mif1", "msf1", "heif"].some(t => s(8, t))) return "image/heic";
  return null;
}
const baseOf = (env: Env, req: Request) => (env.PUBLIC_URL || new URL(req.url).origin).replace(/\/+$/, "");

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response>{
    const url = new URL(req.url), p = url.pathname;
    if(p.startsWith("/admin")) return admin(req, env, ctx);
    if(p === "/wa/webhook") return waWebhook(req, env, ctx);
    const C = cors(req, env);
    if(req.method === "OPTIONS") return new Response(null, {status:204, headers:C});
    if(p.startsWith("/api/") && !originAllowed(req, env)) return json({error:"origin"}, 403, C);
    try{
      const r = await route(req, env, ctx, url);
      const h = new Headers(r.headers); for(const [k, v] of Object.entries(C)) h.set(k, v);
      h.set("X-Content-Type-Options", "nosniff"); h.set("Referrer-Policy", "no-referrer");
      return new Response(r.body, {status:r.status, headers:h});
    }catch(e: any){
      console.error("fail", p, e?.stack || e);
      return json({error:"server"}, 500, C);
    }
  },
  async scheduled(ev: ScheduledController, env: Env, ctx: ExecutionContext){ ctx.waitUntil(cron(env, ev.cron)); },
};

async function route(req: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response>{
  const p = url.pathname, base = baseOf(env, req), I = integrations(env);
  if(p === "/" || p === "/health") return json({ok:true, name:"karlo-ai"});

  if(p === "/api/config" && req.method === "GET"){
    const s = await settings(env);
    const mode = !I.ai || !I.storage ? "off" : s.mode;
    return json({mode, voice:mode === "on" && s.voice_enabled && I.voice && !!s.voice_id, turnstile:I.turnstile ? env.TURNSTILE_SITEKEY : "", owner_live:false});
  }

  /* private files (photos) by signed link */
  const fm = p.match(/^\/f\/([\w-]{6,80})$/);
  if(fm && req.method === "GET"){
    if(!await fileOk(env, fm[1], url.searchParams.get("e") || "", url.searchParams.get("s") || "")) return new Response("Link expired", {status:403});
    const u = await env.DB.prepare("SELECT r2key, mime FROM uploads WHERE id = ? UNION ALL SELECT r2key, mime FROM kb_files WHERE id = ?").bind(fm[1], fm[1]).first<{r2key:string; mime:string}>();
    const obj = u && await env.FILES.get(u.r2key);
    if(!obj) return new Response("Not found", {status:404});
    return new Response(obj.body, {headers:{"Content-Type":u!.mime, "Cache-Control":"private, max-age=3600", "Content-Disposition":"inline", "Content-Security-Policy":"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'"}});
  }

  if(p === "/api/chat" && req.method === "POST"){
    const b = await req.json<any>().catch(() => null);
    if(!b || !SID_RE.test(b.sid || "")) return json({error:"bad request"}, 400);
    const lang = langOf(b.lang), text = clip(b.text, 2000);
    let atts: string[] = Array.isArray(b.attachments) ? b.attachments.filter((x: any) => typeof x === "string").slice(0, 4) : [];
    if(!text && !atts.length && !b.resume) return json({error:"empty"}, 400);
    const ip = await ipHash(env, req);
    if(!await limit(env, "chat:ip10m:" + ip, 30, 600) || !await limit(env, "chat:ipday:" + ip, 250, 86400) || !await limit(env, "chat:sid:" + b.sid, 120, 86400)) return json({error:"rate"}, 429);
    const s = await settings(env);
    const conv = (await conversation(env, b.sid, {lang, page:clip(b.page, 60), ip}))!;
    /* only this conversation's own uploads can be attached */
    if(atts.length){
      const own = new Set((await env.DB.prepare(`SELECT id FROM uploads WHERE conv_id = ? AND id IN (${atts.map(() => "?").join(",")})`).bind(conv.id, ...atts).all<{id:string}>()).results.map(r => r.id));
      atts = atts.filter(id => own.has(id));
      if(!text && !atts.length && !b.resume) return json({error:"empty"}, 400);
    }
    if(I.turnstile && !conv.verified){
      if(!await turnstileOk(env, clip(b.turnstile, 3000), req.headers.get("CF-Connecting-IP"))) return json({error:"turnstile"}, 403);
      await env.DB.prepare("UPDATE conversations SET verified = 1 WHERE id = ?").bind(conv.id).run();
    }
    const {readable, writable} = new TransformStream();
    const w = writable.getWriter(), te = new TextEncoder();
    let closed = false;
    const sse = async (event: string, data: unknown) => { if(closed) return; try{ await w.write(te.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); }catch{ closed = true; } };
    const run = async () => {
      try{
        const mode = !I.ai || !I.storage ? "off" : s.mode;
        if(conv.owner_live){
          if(!b.resume && (text || atts.length)){
            await addMessage(env, conv.id, "user", [{type:"text", text:text || "(фото)"}], {role:"user", text, uploads:atts});
            await env.DB.prepare("UPDATE conversations SET unread = unread + 1 WHERE id = ?").bind(conv.id).run();
            const what = (text ? text : "") + (atts.length ? `${text ? " " : ""}[фото: ${atts.length}]` : "");
            ctx.waitUntil(whatsappOwner(env, `KARLO · клиент (разговор #C${conv.id}) пишет: ${what}\nОтветьте в админ-панели: ${base}/admin`).catch(() => {}));
          }
          await sse("mode", {owner_live:true});
        }else if(mode !== "on"){
          await sse("mode", {mode}); await sse("text", {delta:SAY[mode === "standby" ? "standby" : "off"][lang]});
        }else{
          await chatTurn({env, conv, lang, base, sse, s}, {text, attachments:atts, resume:!!b.resume, page:clip(b.page, 60)});
        }
      }catch(e: any){
        console.error("chat", e?.status, e?.message);
        await sse("error", {message:SAY.error[lang], code:e instanceof Anthropic.APIError ? e.status : 0});
      }finally{
        await sse("done", {}); closed = true; try{ await w.close(); }catch{}
      }
    };
    ctx.waitUntil(run());
    return new Response(readable, {headers:{"Content-Type":"text/event-stream; charset=utf-8", "Cache-Control":"no-store", "X-Accel-Buffering":"no"}});
  }

  if(p === "/api/history" && req.method === "GET"){
    const sid = url.searchParams.get("sid") || ""; if(!SID_RE.test(sid)) return json({error:"bad request"}, 400);
    const conv = await conversation(env, sid); if(!conv) return json({messages:[], pending:false, last_event:0});
    const rows = (await env.DB.prepare("SELECT created, ui FROM messages WHERE conv_id = ? AND ui IS NOT NULL ORDER BY id").bind(conv.id).all<{created:number; ui:string}>()).results;
    const evs = (await env.DB.prepare("SELECT id, created, type, text FROM events WHERE conv_id = ? ORDER BY id").bind(conv.id).all<{id:number; created:number; type:string; text:string}>()).results;
    const out: any[] = [];
    for(const r of rows){
      const m = JSON.parse(r.ui); m.t = r.created;
      if(m.uploads && m.uploads.length){
        const own = (await env.DB.prepare(`SELECT id FROM uploads WHERE conv_id = ? AND id IN (${m.uploads.map(() => "?").join(",")})`).bind(conv.id, ...m.uploads).all<{id:string}>()).results;
        m.images = await Promise.all(own.map(r => fileUrl(env, base, r.id, 7))); delete m.uploads;
      }
      if(m.order){ const o = await env.DB.prepare("SELECT id, number, data, photos FROM orders WHERE id = ? AND conv_id = ?").bind(m.order.id, conv.id).first<any>(); if(!o) continue; m.order = await orderCard(env, base, o); }
      out.push(m);
    }
    for(const e of evs) if(e.type !== "info") out.push({role:e.type === "karlo_message" ? "karlo" : "owner", text:e.text, t:e.created});
    out.sort((a, b) => a.t - b.t);
    const pend = await env.DB.prepare("SELECT COUNT(*) n FROM owner_questions WHERE conv_id = ? AND (status = 'open' OR (status = 'answered' AND delivered = 0))").bind(conv.id).first<{n:number}>();
    return json({messages:out, pending:(pend?.n || 0) > 0, owner_live:!!conv.owner_live, last_event:evs.length ? evs[evs.length - 1].id : 0});
  }

  if(p === "/api/events" && req.method === "GET"){
    const sid = url.searchParams.get("sid") || ""; if(!SID_RE.test(sid)) return json({error:"bad request"}, 400);
    const ip = await ipHash(env, req);
    if(!await limit(env, "ev:" + ip, 120, 600)) return json({error:"rate"}, 429);
    const conv = await conversation(env, sid); if(!conv) return json({events:[], pending:false, owner_live:false});
    const after = Math.max(0, parseInt(url.searchParams.get("after") || "0", 10) || 0);
    const evs = (await env.DB.prepare("SELECT id, type, text FROM events WHERE conv_id = ? AND id > ? ORDER BY id LIMIT 50").bind(conv.id, after).all()).results;
    const pend = await env.DB.prepare("SELECT COUNT(*) n FROM owner_questions WHERE conv_id = ? AND (status = 'open' OR (status = 'answered' AND delivered = 0))").bind(conv.id).first<{n:number}>();
    return json({events:evs, pending:(pend?.n || 0) > 0, owner_live:!!conv.owner_live});
  }

  if(p === "/api/upload" && req.method === "POST"){
    if(!I.storage) return json({error:"not connected"}, 503);
    if(+(req.headers.get("Content-Length") || 0) > IMG_MAX + 64 * 1024) return json({error:"size"}, 413);
    const fd = await req.formData().catch(() => null);
    const sid = String(fd?.get("sid") || ""), f = fd?.get("file") as unknown as File | null;
    if(!SID_RE.test(sid) || !f || typeof f === "string") return json({error:"bad request"}, 400);
    const ip = await ipHash(env, req);
    if(!await limit(env, "up:" + ip, 30, 86400)) return json({error:"rate"}, 429);
    if(f.size > IMG_MAX) return json({error:"size"}, 413);
    const buf = new Uint8Array(await f.arrayBuffer()), mime = sniff(buf);
    if(!mime) return json({error:"type"}, 415);
    const conv = (await conversation(env, sid, {lang:"en", page:"", ip}))!;
    const n = await env.DB.prepare("SELECT COUNT(*) n FROM uploads WHERE conv_id = ?").bind(conv.id).first<{n:number}>();
    if((n?.n || 0) >= 20) return json({error:"rate"}, 429);
    const id = randId("up", 12), key = `u/${conv.id}/${id}`;
    await env.FILES.put(key, buf, {httpMetadata:{contentType:mime}});
    await env.DB.prepare("INSERT INTO uploads(id, conv_id, created, r2key, mime, size) VALUES (?, ?, ?, ?, ?, ?)").bind(id, conv.id, now(), key, mime, buf.length).run();
    return json({id, url:await fileUrl(env, base, id, 7)});
  }

  if(p === "/api/order" && req.method === "POST"){
    const b = await req.json<any>().catch(() => null);
    if(!b || !SID_RE.test(b.sid || "") || typeof b.id !== "string") return json({error:"bad request"}, 400);
    if(b.consent !== true) return json({error:"consent"}, 400);
    const ip = await ipHash(env, req);
    if(!await limit(env, "order:" + ip, 10, 86400)) return json({error:"rate"}, 429);
    const conv = await conversation(env, b.sid); if(!conv) return json({error:"not found"}, 404);
    const o = await env.DB.prepare("SELECT id, number, status, data, photos, created FROM orders WHERE id = ? AND conv_id = ?").bind(b.id, conv.id).first<any>();
    if(!o) return json({error:"not found"}, 404);
    if(o.status !== "draft") return json({number:o.number});
    const d = JSON.parse(o.data || "{}"); if(!d.what || !d.contact) return json({error:"incomplete"}, 400);
    const t = now();
    /* claim the draft first: a second click / tab gets the existing number, never a second one */
    const claim = await env.DB.prepare("UPDATE orders SET status = 'new', submitted = ?, updated = ?, consent = 1 WHERE id = ? AND status = 'draft'").bind(t, t, o.id).run();
    if(!claim.meta.changes){ await new Promise(r => setTimeout(r, 300)); const x = await env.DB.prepare("SELECT number FROM orders WHERE id = ?").bind(o.id).first<{number:string | null}>(); return json({number:x?.number || null}); }
    const year = new Date().getUTCFullYear();
    const c = await env.DB.prepare("INSERT INTO counters(name, value) VALUES (?, 1) ON CONFLICT(name) DO UPDATE SET value = value + 1 RETURNING value").bind("order-" + year).first<{value:number}>();
    const number = `KD-${year}-${String(c!.value).padStart(4, "0")}`;
    await env.DB.prepare("UPDATE orders SET number = ? WHERE id = ?").bind(number, o.id).run();
    const email = /[^\s@]+@[^\s@]+\.[^\s@]+/.exec(d.contact)?.[0] || null;
    await env.DB.prepare("UPDATE conversations SET client_email = COALESCE(?, client_email), status = 'order' WHERE id = ?").bind(email, conv.id).run();
    o.number = number;
    ctx.waitUntil(notifyOrder(env, base, conv.id, o, d, number));
    return json({number});
  }

  if(p === "/api/forget" && req.method === "POST"){
    const b = await req.json<any>().catch(() => null);
    if(!b || !SID_RE.test(b.sid || "")) return json({error:"bad request"}, 400);
    const conv = await conversation(env, b.sid); if(!conv) return json({ok:true});
    await forget(env, conv.id);
    return json({ok:true});
  }

  if(p === "/api/tts" && req.method === "POST") return tts(req, env);
  if(p === "/api/stt" && req.method === "POST") return stt(req, env);
  return json({error:"not found"}, 404);
}

/* the e-mail and WhatsApp to the owner about a new pre-order */
const LABEL: Record<string, string> = {what:"Что сделать", for:"Для кого", size:"Размер", material:"Материал", engraving:"Гравировка", text:"Текст / изображение", budget:"Бюджет", date:"Срок", name:"Имя", contact:"Контакт", notes:"Пожелания"};
export async function notifyOrder(env: Env, base: string, convId: number, o: any, d: any, number: string){
  const photos: string[] = JSON.parse(o.photos || "[]");
  const links = await Promise.all(photos.map(id => fileUrl(env, base, id, 30)));
  const rows = (await env.DB.prepare("SELECT created, ui FROM messages WHERE conv_id = ? AND ui IS NOT NULL ORDER BY id").bind(convId).all<{created:number; ui:string}>()).results;
  const evs = (await env.DB.prepare("SELECT created, type, text FROM events WHERE conv_id = ? AND type IN ('owner_answer','owner_message') ORDER BY id").bind(convId).all<{created:number; type:string; text:string}>()).results;
  const lines = rows.map(r => { const m = JSON.parse(r.ui); return {t:r.created, who:m.role === "user" ? "Клиент" : "Карло", text:m.text || (m.works ? "[показал работы: " + m.works.map((w: any) => w.title).join(", ") + "]" : m.order ? "[карточка заявки]" : "")}; })
    .concat(evs.map(e => ({t:e.created, who:"Мастер", text:e.text}))).filter(l => l.text).sort((a, b) => a.t - b.t);
  const fmtT = (t: number) => new Date(t).toLocaleString("ru-RU", {timeZone:"Europe/Helsinki"});
  const fields = ORDER_FIELDS.filter(k => d[k]);
  const text = `Новая предварительная заявка ${number}\n\n` + fields.map(k => `${LABEL[k]}: ${d[k]}`).join("\n") +
    (links.length ? `\n\nФото (ссылки действуют 30 дней):\n${links.join("\n")}` : "") +
    `\n\nАдмин-панель: ${base}/admin#order/${o.id}\n\nИстория разговора:\n` + lines.map(l => `[${fmtT(l.t)}] ${l.who}: ${l.text}`).join("\n");
  const html = `<div style="font:15px/1.5 -apple-system,Segoe UI,sans-serif;color:#1d1915;max-width:680px">
<h2 style="font:400 26px Georgia,serif;margin:0 0 6px">Заявка ${escHtml(number)}</h2>
<p style="color:#8a5a2e;margin:0 0 16px">Предварительная: цену, срок и возможность изготовления подтверждаете вы.</p>
<table style="border-collapse:collapse;width:100%">${fields.map(k => `<tr><td style="padding:6px 12px 6px 0;color:#7a6a58;vertical-align:top;white-space:nowrap">${LABEL[k]}</td><td style="padding:6px 0"><b>${escHtml(d[k])}</b></td></tr>`).join("")}</table>
${links.length ? `<p><b>Фото</b> (ссылки действуют 30 дней):<br>${links.map((l, i) => `<a href="${escHtml(l)}"><img src="${escHtml(l)}" alt="Фото ${i + 1}" width="140" style="border-radius:8px;margin:6px 6px 0 0"></a>`).join("")}</p>` : ""}
<p><a href="${escHtml(base)}/admin#order/${escHtml(o.id)}" style="display:inline-block;background:#D9A441;color:#140f08;padding:10px 18px;border-radius:99px;text-decoration:none">Открыть в админ-панели</a></p>
<h3 style="font:400 20px Georgia,serif;margin:24px 0 8px">История разговора</h3>
${lines.map(l => `<p style="margin:0 0 8px"><span style="color:#9a8a78;font-size:12px">${fmtT(l.t)}</span><br><b>${l.who}:</b> ${escHtml(l.text).replace(/\n/g, "<br>")}</p>`).join("")}
</div>`;
  const reply = /[^\s@]+@[^\s@]+\.[^\s@]+/.exec(d.contact)?.[0];
  const [em, wa] = await Promise.all([
    emailOwner(env, `KARLO · новая заявка ${number}: ${clip(d.what, 60)}`, html, text, reply),
    whatsappOwner(env, `KARLO · новая заявка ${number}\n${clip(d.what, 200)}\nКонтакт: ${clip(d.name ? d.name + ", " : "", 80)}${clip(d.contact, 120)}\nПодробности — на почте и в админ-панели.`),
  ]);
  await env.DB.prepare("UPDATE orders SET email_status = ?, wa_status = ? WHERE id = ?").bind(em.ok ? "sent" : "fail: " + em.why, wa.ok ? "sent" : "fail: " + wa.why, o.id).run();
}

export async function forget(env: Env, convId: number){
  const ups = (await env.DB.prepare("SELECT r2key FROM uploads WHERE conv_id = ? AND id NOT IN (SELECT value FROM orders, json_each(orders.photos) WHERE orders.conv_id = ? AND orders.status != 'draft')").bind(convId, convId).all<{r2key:string}>()).results;
  for(let i = 0; i < ups.length; i += 100) await env.FILES.delete(ups.slice(i, i + 100).map(u => u.r2key));
  await env.DB.batch([
    env.DB.prepare("DELETE FROM messages WHERE conv_id = ?").bind(convId),
    env.DB.prepare("DELETE FROM events WHERE conv_id = ?").bind(convId),
    env.DB.prepare("DELETE FROM uploads WHERE conv_id = ? AND id NOT IN (SELECT value FROM orders, json_each(orders.photos) WHERE orders.conv_id = ? AND orders.status != 'draft')").bind(convId, convId),
    env.DB.prepare("DELETE FROM owner_questions WHERE conv_id = ?").bind(convId),
    env.DB.prepare("DELETE FROM unresolved WHERE conv_id = ?").bind(convId),
    env.DB.prepare("DELETE FROM orders WHERE conv_id = ? AND status = 'draft'").bind(convId),
    env.DB.prepare("DELETE FROM conversations WHERE id = ? AND NOT EXISTS (SELECT 1 FROM orders WHERE conv_id = ?)").bind(convId, convId),
    env.DB.prepare("UPDATE conversations SET sid = ?, client_email = NULL WHERE id = ?").bind(randId("gone", 24) + "!", convId),   /* "!" never matches SID_RE: nobody can open it again */
  ]);
}
