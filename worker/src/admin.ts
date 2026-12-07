/* KARLO AI — the owner's admin panel, served by the Worker at /admin.
   Protection: Cloudflare Access in front of /admin* (Zero Trust → Access → Application). The Worker also verifies the
   Access JWT itself (signature via the team's JWKS, audience, issuer, expiry), so a misconfigured Access rule does not open it.
   Locally (ENVIRONMENT=dev) a DEV_ADMIN_TOKEN header replaces Access. POST requests must carry X-KA: 1 (a custom header the
   browser never sends cross-site without CORS, which /admin does not grant) — protection against CSRF. */
import Anthropic from "@anthropic-ai/sdk";
import {Env, SAY, clip, fileUrl, integrations, json, langOf, now, pushEvent, randId, safeEqual, settings, spentToday} from "./lib";
import {answerQuestion, ownerMessage} from "./wa";
import {forget} from "./index";
import {orderCard, MODEL_DEFAULT} from "./chat";
import {email, whatsappOwner, callOwner} from "./notify";
import {voices} from "./voice";
import {ADMIN_HTML} from "./admin-ui";

/* ---------- Access JWT ---------- */
let jwks: {at:number; keys:any[]} | null = null;
const b64d = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));

async function accessUser(req: Request, env: Env): Promise<string | null>{
  if(env.ENVIRONMENT === "dev" && env.DEV_ADMIN_TOKEN){
    const t = req.headers.get("X-Dev-Token") || "";
    return t && safeEqual(t, env.DEV_ADMIN_TOKEN) ? "dev" : null;
  }
  if(!env.ACCESS_AUD || !env.ACCESS_TEAM_DOMAIN) return null;
  const tok = req.headers.get("Cf-Access-Jwt-Assertion") || "";
  const [h, p, s] = tok.split(".");
  if(!h || !p || !s) return null;
  try{
    const head = JSON.parse(new TextDecoder().decode(b64d(h))), body = JSON.parse(new TextDecoder().decode(b64d(p)));
    if(head.alg !== "RS256") return null;
    const iss = "https://" + env.ACCESS_TEAM_DOMAIN.replace(/^https?:\/\//, "").replace(/\/$/, "");
    if(body.iss !== iss) return null;
    const aud = Array.isArray(body.aud) ? body.aud : [body.aud];
    if(!aud.includes(env.ACCESS_AUD)) return null;
    const t = Math.floor(now() / 1000);
    if(!body.exp || body.exp < t || (body.nbf && body.nbf > t + 60)) return null;
    if(!jwks || now() - jwks.at > 3600000 || !jwks.keys.some(k => k.kid === head.kid)){
      const r = await fetch(iss + "/cdn-cgi/access/certs");
      if(!r.ok) return null;
      jwks = {at:now(), keys:((await r.json<any>()).keys || [])};
    }
    const jwk = jwks.keys.find(k => k.kid === head.kid); if(!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, {name:"RSASSA-PKCS1-v1_5", hash:"SHA-256"}, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64d(s), new TextEncoder().encode(h + "." + p));
    return ok ? String(body.email || body.sub || "owner") : null;
  }catch{ return null; }
}

const SEC = {"X-Frame-Options":"DENY", "Referrer-Policy":"no-referrer", "X-Content-Type-Options":"nosniff", "Cache-Control":"no-store"};

export async function admin(req: Request, env: Env, ctx: ExecutionContext): Promise<Response>{
  const url = new URL(req.url), p = url.pathname, base = (env.PUBLIC_URL || url.origin).replace(/\/+$/, "");
  if(p === "/admin" || p === "/admin/"){
    if(!integrations(env).admin) return new Response("Админ-панель не подключена: настройте Cloudflare Access (см. docs/karlo-ai-setup.md).", {status:503, headers:{"Content-Type":"text/plain; charset=utf-8", ...SEC}});
    if(env.ENVIRONMENT !== "dev" && !await accessUser(req, env)) return new Response("forbidden", {status:403, headers:SEC});
    const nonce = randId("n", 12);
    return new Response(ADMIN_HTML.replace(/__NONCE__/g, nonce).replace("__DEV__", env.ENVIRONMENT === "dev" ? "1" : ""), {headers:{
      "Content-Type":"text/html; charset=utf-8", ...SEC,
      "Content-Security-Policy":`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self' https: data:; media-src 'self' https:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    }});
  }
  if(!p.startsWith("/admin/api/")) return new Response("not found", {status:404});
  const who = await accessUser(req, env);
  if(!who) return json({error:"unauthorized"}, 401, SEC);
  if(req.method === "POST" && req.headers.get("X-KA") !== "1") return json({error:"csrf"}, 403, SEC);
  try{ return await api(req, env, ctx, p.slice(11), url, base); }
  catch(e: any){ console.error("admin", e?.message); return json({error:"server"}, 500, SEC); }
}

const all = async <T = any>(env: Env, sql: string, ...b: unknown[]) => (await env.DB.prepare(sql).bind(...b).all<T>()).results;
const one = <T = any>(env: Env, sql: string, ...b: unknown[]) => env.DB.prepare(sql).bind(...b).first<T>();
const run = (env: Env, sql: string, ...b: unknown[]) => env.DB.prepare(sql).bind(...b).run();
const ORDER_ST = ["new", "in_progress", "waiting_client", "confirmed", "done", "cancelled", "spam"];
const SETTING_KEYS = ["mode", "voice_enabled", "voice_id", "calls_enabled", "work_hours", "owner_timeout_min", "daily_budget_usd", "contacts"];

async function api(req: Request, env: Env, ctx: ExecutionContext, r: string, url: URL, base: string): Promise<Response>{
  const body = req.method === "POST" && (req.headers.get("Content-Type") || "").includes("json") ? await req.json<any>().catch(() => ({})) : {};
  const m = (re: RegExp) => r.match(re);
  let x: RegExpMatchArray | null;

  if(r === "overview"){
    const s = await settings(env), I = integrations(env);
    const [ord, q, un, conv] = await Promise.all([
      one(env, "SELECT COUNT(*) n FROM orders WHERE status = 'new'"), one(env, "SELECT COUNT(*) n FROM owner_questions WHERE status = 'open'"),
      one(env, "SELECT COUNT(*) n FROM unresolved WHERE status = 'open'"), one(env, "SELECT COUNT(*) n FROM conversations WHERE updated > ?", now() - 86400000),
    ]);
    const usage = await all(env, "SELECT * FROM usage ORDER BY day DESC LIMIT 14");
    return json({integrations:I, settings:s, counts:{orders:ord?.n || 0, questions:q?.n || 0, unresolved:un?.n || 0, convs24h:conv?.n || 0},
      spent_today:await spentToday(env), usage, model:env.MODEL || MODEL_DEFAULT, base});
  }

  /* orders */
  if(r === "orders"){
    const st = url.searchParams.get("status");
    const rows = await all(env, `SELECT id, number, status, created, submitted, updated, data, conv_id, email_status, wa_status FROM orders WHERE status != 'draft' ${st ? "AND status = ?" : ""} ORDER BY submitted DESC LIMIT 300`, ...(st ? [st] : []));
    return json({orders:rows.map(o => ({...o, data:JSON.parse(o.data)}))});
  }
  if((x = m(/^order\/([\w-]+)$/))){
    const o = await one(env, "SELECT * FROM orders WHERE id = ?", x[1]); if(!o) return json({error:"not found"}, 404);
    if(req.method === "POST"){
      if(body.status && !ORDER_ST.includes(body.status)) return json({error:"status"}, 400);
      await run(env, "UPDATE orders SET status = COALESCE(?, status), owner_note = COALESCE(?, owner_note), updated = ? WHERE id = ?", body.status || null, body.note == null ? null : clip(body.note, 4000), now(), o.id);
      return json({ok:true});
    }
    const card = await orderCard(env, base, o);
    return json({order:{...o, data:JSON.parse(o.data), photos:card.photos}});
  }

  /* conversations */
  if(r === "convs"){
    const rows = await all(env, `SELECT c.id, c.created, c.updated, c.lang, c.page, c.owner_live, c.status, c.verified,
      (SELECT COUNT(*) FROM messages WHERE conv_id = c.id AND ui IS NOT NULL) n,
      (SELECT json_extract(ui, '$.text') FROM messages WHERE conv_id = c.id AND role = 'user' AND ui IS NOT NULL ORDER BY id DESC LIMIT 1) last,
      (SELECT COUNT(*) FROM owner_questions WHERE conv_id = c.id AND status = 'open') q,
      (SELECT number FROM orders WHERE conv_id = c.id AND status != 'draft' LIMIT 1) ord
      FROM conversations c ORDER BY c.updated DESC LIMIT 200`);
    return json({convs:rows});
  }
  if((x = m(/^conv\/(\d+)(?:\/(\w+))?$/))){
    const id = +x[1], act = x[2] || "";
    const c = await one(env, "SELECT id, created, updated, lang, page, owner_live, status, verified, client_email FROM conversations WHERE id = ?", id);
    if(!c) return json({error:"not found"}, 404);
    if(!act){
      const rows = await all(env, "SELECT created, ui FROM messages WHERE conv_id = ? AND ui IS NOT NULL ORDER BY id", id);
      const evs = await all(env, "SELECT created, type, text FROM events WHERE conv_id = ? AND type IN ('owner_answer','owner_message','karlo_message') ORDER BY id", id);
      const msgs: any[] = [];
      for(const row of rows){
        const u = JSON.parse(row.ui); u.t = row.created;
        if(u.uploads?.length){ u.images = await Promise.all(u.uploads.map((f: string) => fileUrl(env, base, f, 1))); delete u.uploads; }
        msgs.push(u);
      }
      for(const e of evs) msgs.push({role:e.type === "karlo_message" ? "karlo" : "owner", text:e.text, t:e.created});
      msgs.sort((a, b) => a.t - b.t);
      const questions = await all(env, "SELECT id, created, question, status, answer FROM owner_questions WHERE conv_id = ? ORDER BY id", id);
      const orders = await all(env, "SELECT id, number, status FROM orders WHERE conv_id = ? AND status != 'draft'", id);
      return json({conv:c, messages:msgs, questions, orders});
    }
    if(req.method !== "POST" && act !== "export") return json({error:"method"}, 405);
    if(act === "live"){
      const on = !!body.on;
      if(!!c.owner_live !== on){
        await run(env, "UPDATE conversations SET owner_live = ? WHERE id = ?", on ? 1 : 0, id);
        await pushEvent(env, id, "karlo_message", SAY[on ? "live" : "live_end"][langOf(c.lang)]);
      }
      return json({ok:true});
    }
    if(act === "say"){
      const t = clip(body.text, 2000); if(!t) return json({error:"empty"}, 400);
      await ownerMessage(env, id, t); await run(env, "UPDATE conversations SET unread = 0 WHERE id = ?", id);
      return json({ok:true});
    }
    if(act === "status"){ await run(env, "UPDATE conversations SET status = ? WHERE id = ?", ["open", "closed", "spam"].includes(body.status) ? body.status : "open", id); return json({ok:true}); }
    if(act === "delete"){ await forget(env, id); return json({ok:true}); }
    if(act === "export"){
      const data = {
        conversation:c,
        messages:(await all(env, "SELECT created, role, ui FROM messages WHERE conv_id = ? AND ui IS NOT NULL ORDER BY id", id)).map(r => ({created:r.created, role:r.role, ...JSON.parse(r.ui)})),
        events:await all(env, "SELECT created, type, text FROM events WHERE conv_id = ? ORDER BY id", id),
        questions:await all(env, "SELECT * FROM owner_questions WHERE conv_id = ?", id),
        orders:(await all(env, "SELECT * FROM orders WHERE conv_id = ?", id)).map(o => ({...o, data:JSON.parse(o.data)})),
      };
      return new Response(JSON.stringify(data, null, 2), {headers:{"Content-Type":"application/json", "Content-Disposition":`attachment; filename="karlo-conversation-${id}.json"`, ...SEC}});
    }
    return json({error:"not found"}, 404);
  }

  /* questions to the owner */
  if(r === "questions"){
    return json({questions:await all(env, "SELECT q.id, q.conv_id, q.created, q.question, q.context, q.urgent, q.status, q.answer, q.answered, q.channel, q.notified, q.timeout_sent FROM owner_questions q ORDER BY (q.status = 'open') DESC, q.id DESC LIMIT 200")});
  }
  if((x = m(/^question\/(\d+)$/)) && req.method === "POST"){
    const a = clip(body.answer, 2000); if(!a) return json({error:"empty"}, 400);
    const q = await answerQuestion(env, +x[1], a, "admin"); if(!q) return json({error:"not found"}, 404);
    if(body.to_kb){
      const qq = await one(env, "SELECT question FROM owner_questions WHERE id = ?", +x[1]);
      await run(env, "INSERT INTO kb_items(section, title, body, tags, verified, published, source, updated) VALUES ('faq', ?, ?, '', 1, 1, 'owner', ?)", clip(qq?.question, 300), a, now());
    }
    return json({ok:true});
  }

  /* unanswered searches */
  if(r === "unresolved") return json({items:await all(env, "SELECT id, conv_id, created, query, status FROM unresolved ORDER BY (status = 'open') DESC, id DESC LIMIT 300")});
  if((x = m(/^unresolved\/(\d+)$/)) && req.method === "POST"){ await run(env, "UPDATE unresolved SET status = ? WHERE id = ?", body.status === "open" ? "open" : "done", +x[1]); return json({ok:true}); }

  /* knowledge base */
  if(r === "kb") return json({items:await all(env, "SELECT id, section, title, body, tags, price, image, url, verified, published, source, updated FROM kb_items ORDER BY section, id"),
    files:await all(env, "SELECT id, name, mime, size, created, status, length(text) chars FROM kb_files ORDER BY created DESC")});
  if(r === "kb/save" && req.method === "POST"){
    const v = {section:clip(body.section, 40) || "faq", title:clip(body.title, 300), body:clip(body.body, 20000), tags:clip(body.tags, 500),
      price:clip(body.price, 200) || null, image:clip(body.image, 500) || null, url:clip(body.url, 500) || null, verified:body.verified ? 1 : 0, published:body.published === false ? 0 : 1};
    if(!v.title) return json({error:"title"}, 400);
    for(const k of ["image", "url"] as const) if(v[k] && !/^https:\/\//.test(v[k]!)) return json({error:k}, 400);
    if(body.id) await run(env, "UPDATE kb_items SET section=?, title=?, body=?, tags=?, price=?, image=?, url=?, verified=?, published=?, updated=? WHERE id = ?", v.section, v.title, v.body, v.tags, v.price, v.image, v.url, v.verified, v.published, now(), +body.id);
    else await run(env, "INSERT INTO kb_items(section, title, body, tags, price, image, url, verified, published, source, updated) VALUES (?,?,?,?,?,?,?,?,?,'owner',?)", v.section, v.title, v.body, v.tags, v.price, v.image, v.url, v.verified, v.published, now());
    return json({ok:true});
  }
  if((x = m(/^kb\/(\d+)\/delete$/)) && req.method === "POST"){ await run(env, "DELETE FROM kb_items WHERE id = ?", +x[1]); return json({ok:true}); }
  if(r === "kb/file" && req.method === "POST") return kbFile(req, env);
  if((x = m(/^kb\/file\/([\w-]+)\/(\w+)$/)) && req.method === "POST"){
    const f = await one(env, "SELECT * FROM kb_files WHERE id = ?", x[1]); if(!f) return json({error:"not found"}, 404);
    if(x[2] === "delete"){ await env.FILES.delete(f.r2key); await run(env, "DELETE FROM kb_files WHERE id = ?", f.id); return json({ok:true}); }
    if(x[2] === "publish"){
      if(!f.text) return json({error:"no text"}, 400);
      await run(env, "INSERT INTO kb_items(section, title, body, tags, verified, published, source, updated) VALUES ('docs', ?, ?, '', 1, 1, ?, ?)", f.name, clip(f.text, 20000), "file:" + f.id, now());
      await run(env, "UPDATE kb_files SET status = 'published' WHERE id = ?", f.id);
      return json({ok:true});
    }
    return json({error:"not found"}, 404);
  }
  if((x = m(/^kb\/file\/([\w-]+)$/))){ const f = await one(env, "SELECT id, name, text FROM kb_files WHERE id = ?", x[1]); return f ? json({file:f, url:await fileUrl(env, base, f.id, 1)}) : json({error:"not found"}, 404); }

  /* settings */
  if(r === "settings" && req.method === "POST"){
    const st: [string, string][] = [];
    for(const k of SETTING_KEYS) if(k in body){
      let v = body[k];
      if(k === "mode" && !["on", "standby", "off"].includes(v)) return json({error:k}, 400);
      if(k === "voice_enabled" || k === "calls_enabled") v = v ? "1" : "0";
      if(k === "voice_id") v = clip(v, 60).replace(/[^\w]/g, "");
      if(k === "owner_timeout_min") v = String(Math.min(1440, Math.max(10, +v || 120)));
      if(k === "daily_budget_usd") v = String(Math.min(200, Math.max(0, +v || 0)));
      if(k === "work_hours"){ if(!v || !/^\d\d:\d\d$/.test(v.from) || !/^\d\d:\d\d$/.test(v.to) || !Array.isArray(v.days)) return json({error:k}, 400); v = JSON.stringify({tz:clip(v.tz, 40) || "Europe/Helsinki", days:v.days.map(Number).filter((d: number) => d >= 0 && d <= 6), from:v.from, to:v.to}); }
      if(k === "contacts"){ if(typeof v !== "object") return json({error:k}, 400); v = JSON.stringify(Object.fromEntries(Object.entries(v).slice(0, 12).map(([a, b]) => [clip(a, 30), clip(b, 200)]))); }
      st.push([k, String(v)]);
    }
    await env.DB.batch(st.map(([k, v]) => env.DB.prepare("INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(k, v)));
    return json({ok:true});
  }
  if(r === "voices") return json(await voices(env));

  /* honest tests of the integrations: each really sends something to the owner */
  if((x = m(/^test\/(\w+)$/)) && req.method === "POST"){
    const I = integrations(env), stamp = new Date().toLocaleString("ru-RU", {timeZone:"Europe/Helsinki"});
    switch(x[1]){
      case "email": return json(I.email ? await email(env, env.OWNER_EMAIL!, "KARLO AI · проверка почты", `<p>Проверка почты KARLO AI — ${stamp}. Всё работает.</p>`, `Проверка почты KARLO AI — ${stamp}.`) : {ok:false, why:"не подключено"});
      case "whatsapp": return json(I.whatsapp ? await whatsappOwner(env, `KARLO AI · проверка WhatsApp — ${stamp}.`) : {ok:false, why:"не подключено"});
      case "call": return json(I.calls ? await callOwner(env, "Здравствуйте! Это Карло. Проверка звонка. Всё работает.") : {ok:false, why:"не подключено"});
      case "voice": { const v = await voices(env); return json(v.ok ? {ok:true, why:`голосов: ${v.voices.length}`} : {ok:false, why:I.voice ? "ключ не принят" : "не подключено"}); }
      case "ai": {
        if(!I.ai) return json({ok:false, why:"не подключено"});
        try{ await ai(env).models.retrieve(env.MODEL || MODEL_DEFAULT); return json({ok:true, why:"ключ принят, модель доступна"}); }
        catch(e: any){ return json({ok:false, why:"ответ " + (e?.status || "ошибка")}); }
      }
    }
    return json({error:"not found"}, 404);
  }
  return json({error:"not found"}, 404);
}

/* ---------- knowledge-base files: stored in R2, text extracted for review before it goes into the base ---------- */
async function kbFile(req: Request, env: Env){
  const fd = await req.formData().catch(() => null);
  const f = fd?.get("file") as unknown as File | null;
  if(!f || typeof f === "string") return json({error:"no file"}, 400);
  if(f.size > 15 * 1024 * 1024) return json({error:"size"}, 413);
  const name = clip(f.name, 160) || "file", ext = (name.split(".").pop() || "").toLowerCase();
  const buf = await f.arrayBuffer();
  let text: string | null = null, status = "new";
  if(["txt", "md", "csv", "json"].includes(ext)) text = new TextDecoder().decode(buf);
  else if(ext === "docx") text = await docxText(buf).catch(() => null);
  else if(ext === "pdf") text = await pdfText(env, buf).catch(() => null);
  if(text == null) status = ext === "pdf" && !env.ANTHROPIC_API_KEY ? "no_text: для PDF нужен ключ ИИ" : "no_text";
  const id = randId("k", 12), key = "kb/" + id + "." + ext.replace(/[^\w]/g, "");
  await env.FILES.put(key, buf, {httpMetadata:{contentType:f.type || "application/octet-stream"}});
  await run(env, "INSERT INTO kb_files(id, name, r2key, mime, size, created, text, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", id, name, key, f.type || "application/octet-stream", f.size, now(), text ? clip(text, 60000) : null, status);
  return json({ok:true, id, chars:text?.length || 0, status});
}

/* DOCX = ZIP; read word/document.xml from the central directory and inflate it */
async function docxText(buf: ArrayBuffer){
  const u = new Uint8Array(buf), dv = new DataView(buf);
  let eocd = -1; for(let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if(dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  if(eocd < 0) return null;
  let p = dv.getUint32(eocd + 16, true); const n = dv.getUint16(eocd + 10, true);
  for(let k = 0; k < n; k++){
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const fname = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
    if(fname === "word/document.xml"){
      const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), data = u.subarray(start, start + csize);
      const xml = method === 0 ? new TextDecoder().decode(data) : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      return xml.replace(/<\/w:p>/g, "\n").replace(/<w:tab\/>/g, "\t").replace(/<[^>]+>/g, "")
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/\n{3,}/g, "\n\n").trim();
    }
    p += 46 + nl + xl + cl;
  }
  return null;
}

/* PDF: the model reads the document and returns its plain text (no external PDF library in the Worker) */
async function pdfText(env: Env, buf: ArrayBuffer){
  if(!env.ANTHROPIC_API_KEY || buf.byteLength > 10 * 1024 * 1024) return null;
  let bin = ""; const u = new Uint8Array(buf); for(let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000));
  const msg = await ai(env).messages.create({model:env.MODEL || MODEL_DEFAULT, max_tokens:16000, output_config:{effort:"low"}, messages:[{role:"user", content:[
    {type:"document", source:{type:"base64", media_type:"application/pdf", data:btoa(bin)}},
    {type:"text", text:"Перепиши текст этого документа как обычный текст, без комментариев и без пересказа. Таблицы — строками «колонка: значение»."},
  ]}]});
  if(msg.stop_reason === "refusal") return null;
  return msg.content.filter(b => b.type === "text").map(b => (b as Anthropic.TextBlock).text).join("\n").trim() || null;
}
const ai = (env: Env) => new Anthropic({apiKey:env.ANTHROPIC_API_KEY, ...(env.ANTHROPIC_BASE_URL ? {baseURL:env.ANTHROPIC_BASE_URL} : {}), maxRetries:2});
