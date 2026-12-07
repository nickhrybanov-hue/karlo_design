/* KARLO AI — shared helpers: environment, HTTP, security (CORS, rate limits, Turnstile, signed links, HMAC), settings. */

export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  /* plain variables (wrangler.toml [vars]) */
  ALLOWED_ORIGINS: string;          // comma-separated, e.g. https://nickhrybanov-hue.github.io
  PUBLIC_URL?: string;              // this Worker's public URL (for links in e-mails); falls back to the request origin
  SITE_URL: string;
  MODEL?: string;
  MAIL_FROM?: string;               // e.g. "KARLO AI <karlo@your-domain>"
  TURNSTILE_SITEKEY?: string;
  ACCESS_TEAM_DOMAIN?: string;      // e.g. karlo.cloudflareaccess.com
  WA_TEMPLATE?: string;             // approved WhatsApp template name for messages to the owner
  WA_TEMPLATE_LANG?: string;
  ENVIRONMENT?: string;             // "dev" only in local tests
  /* test-only overrides of the external services (never set in production) */
  ANTHROPIC_BASE_URL?: string; RESEND_BASE?: string; WA_BASE?: string; ELEVEN_BASE?: string; TWILIO_BASE?: string; TURNSTILE_BASE?: string;
  DEV_ADMIN_TOKEN?: string;
  /* secrets (wrangler secret put …) */
  APP_SECRET?: string;
  ANTHROPIC_API_KEY?: string;
  RESEND_API_KEY?: string;
  OWNER_EMAIL?: string;
  WA_TOKEN?: string; WA_PHONE_ID?: string; WA_APP_SECRET?: string; WA_VERIFY_TOKEN?: string; OWNER_WHATSAPP?: string;
  ELEVENLABS_API_KEY?: string;
  TURNSTILE_SECRET?: string;
  TWILIO_SID?: string; TWILIO_TOKEN?: string; TWILIO_FROM?: string; OWNER_PHONE?: string;
  ACCESS_AUD?: string;
}

export const now = () => Date.now();
export const day = (t = now()) => new Date(t).toISOString().slice(0, 10);
export const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
export const escHtml = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"} as Record<string, string>)[c]);
export const SID_RE = /^[\w-]{16,64}$/;
export const LANGS = ["ru", "en", "fi", "uk"] as const;
export type Lang = typeof LANGS[number];
export const langOf = (v: unknown): Lang => (LANGS as readonly string[]).includes(String(v)) ? v as Lang : "en";

/* ---------- integrations: what is connected ---------- */
export function integrations(env: Env){
  return {
    ai: !!env.ANTHROPIC_API_KEY,
    storage: !!env.APP_SECRET,
    email: !!(env.RESEND_API_KEY && env.OWNER_EMAIL && env.MAIL_FROM),
    whatsapp: !!(env.WA_TOKEN && env.WA_PHONE_ID && env.OWNER_WHATSAPP),
    whatsapp_replies: !!(env.WA_APP_SECRET && env.WA_VERIFY_TOKEN),
    voice: !!env.ELEVENLABS_API_KEY,
    calls: !!(env.TWILIO_SID && env.TWILIO_TOKEN && env.TWILIO_FROM && env.OWNER_PHONE),
    turnstile: !!(env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY),
    admin: !!(env.ACCESS_AUD && env.ACCESS_TEAM_DOMAIN) || (env.ENVIRONMENT === "dev" && !!env.DEV_ADMIN_TOKEN),
  };
}

/* ---------- HTTP ---------- */
export function cors(req: Request, env: Env): Record<string, string>{
  const o = req.headers.get("Origin") || "";
  const ok = env.ALLOWED_ORIGINS.split(",").map(s => s.trim()).filter(Boolean).includes(o);
  return ok ? {"Access-Control-Allow-Origin":o, "Vary":"Origin", "Access-Control-Allow-Methods":"GET,POST,OPTIONS", "Access-Control-Allow-Headers":"Content-Type", "Access-Control-Max-Age":"86400"} : {"Vary":"Origin"};
}
export const originAllowed = (req: Request, env: Env) => {
  const o = req.headers.get("Origin");
  return !o || env.ALLOWED_ORIGINS.split(",").map(s => s.trim()).includes(o);
};
export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {status, headers:{"Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store", ...headers}});

/* ---------- crypto ---------- */
const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmacKey(secret: string){ return crypto.subtle.importKey("raw", enc.encode(secret), {name:"HMAC", hash:"SHA-256"}, false, ["sign", "verify"]); }
export async function hmac(secret: string, data: string){ return b64url(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(data))); }
export async function hmacHex(secret: string, data: ArrayBuffer | string){
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret), typeof data === "string" ? enc.encode(data) : data);
  return Array.from(new Uint8Array(sig), b => b.toString(16).padStart(2, "0")).join("");
}
export function safeEqual(a: string, b: string){
  if(a.length !== b.length) return false;
  let r = 0; for(let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function ipHash(env: Env, req: Request){
  const ip = req.headers.get("CF-Connecting-IP") || req.headers.get("X-Forwarded-For")?.split(",")[0].trim() || "0";
  return (await hmac("ip:" + (env.APP_SECRET || "no-secret"), ip + ":" + day())).slice(0, 22);   /* rotates daily, cannot be reversed */
}
export const randId = (prefix: string, n = 18) => prefix + "_" + b64url(crypto.getRandomValues(new Uint8Array(n)).buffer);

/* signed, expiring links to private files */
export async function fileUrl(env: Env, base: string, id: string, days = 7){
  const e = Math.floor(now() / 1000) + days * 86400;
  return `${base}/f/${encodeURIComponent(id)}?e=${e}&s=${await hmac("file:" + env.APP_SECRET, id + "." + e)}`;
}
export async function fileOk(env: Env, id: string, e: string, s: string){
  if(!env.APP_SECRET || !/^\d+$/.test(e) || +e < now() / 1000) return false;
  return safeEqual(await hmac("file:" + env.APP_SECRET, id + "." + e), s);
}

/* ---------- rate limits (fixed windows in D1) ---------- */
export async function limit(env: Env, key: string, max: number, windowSec: number, inc = 1){
  const t = now(), reset = t + windowSec * 1000;
  const row = await env.DB.prepare(
    "INSERT INTO rl(key, count, reset) VALUES (?1, ?4, ?2) ON CONFLICT(key) DO UPDATE SET count = CASE WHEN reset < ?3 THEN ?4 ELSE count + ?4 END, reset = CASE WHEN reset < ?3 THEN ?2 ELSE reset END RETURNING count"
  ).bind(key, reset, t, inc).first<{count:number}>();
  return (row?.count ?? 0) <= max;
}

/* ---------- Turnstile ---------- */
export async function turnstileOk(env: Env, token: string, ip: string | null){
  if(!env.TURNSTILE_SECRET) return true;
  if(!token) return false;
  const fd = new FormData(); fd.append("secret", env.TURNSTILE_SECRET); fd.append("response", token); if(ip) fd.append("remoteip", ip);
  const r = await fetch((env.TURNSTILE_BASE || "https://challenges.cloudflare.com") + "/turnstile/v0/siteverify", {method:"POST", body:fd});
  const j = await r.json<{success:boolean}>().catch(() => ({success:false}));
  return !!j.success;
}

/* ---------- settings ---------- */
export type Settings = {
  mode:"on" | "standby" | "off"; voice_enabled:boolean; voice_id:string; calls_enabled:boolean;
  work_hours:{tz:string; days:number[]; from:string; to:string}; owner_timeout_min:number; daily_budget_usd:number;
  contacts:Record<string, string>;
};
export async function settings(env: Env): Promise<Settings>{
  const rows = (await env.DB.prepare("SELECT key, value FROM settings").all<{key:string; value:string}>()).results;
  const m = Object.fromEntries(rows.map(r => [r.key, r.value]));
  const j = (s: string | undefined, d: any) => { try{ return s ? JSON.parse(s) : d; }catch{ return d; } };
  return {
    mode:(["on", "standby", "off"].includes(m.mode) ? m.mode : "on") as Settings["mode"],
    voice_enabled:m.voice_enabled === "1", voice_id:m.voice_id || "", calls_enabled:m.calls_enabled === "1",
    work_hours:j(m.work_hours, {tz:"Europe/Helsinki", days:[1, 2, 3, 4, 5], from:"10:00", to:"18:00"}),
    owner_timeout_min:+m.owner_timeout_min || 120, daily_budget_usd:m.daily_budget_usd != null && m.daily_budget_usd !== "" && isFinite(+m.daily_budget_usd) ? +m.daily_budget_usd : 1,
    contacts:j(m.contacts, {}),
  };
}
export function workingNow(s: Settings, t = new Date()){
  const parts = new Intl.DateTimeFormat("en-GB", {timeZone:s.work_hours.tz, weekday:"short", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).formatToParts(t);
  const g = (k: string) => parts.find(p => p.type === k)?.value || "";
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday"));
  const hm = g("hour") + ":" + g("minute");
  return s.work_hours.days.includes(wd) &&   /* 0 = Sunday … 6 = Saturday, as in the admin panel */
     hm >= s.work_hours.from && hm < s.work_hours.to;
}
export function localTime(s: Settings, t = new Date()){
  return new Intl.DateTimeFormat("ru-RU", {timeZone:s.work_hours.tz, dateStyle:"full", timeStyle:"short"}).format(t);
}

/* ---------- token spend (rough, for the daily budget) ---------- */
/* USD per 1M tokens (prompts under 100K tokens); cache read = 0.1 × input, cache write = 1.25 × input */
const PRICES: Record<string, {input:number; output:number}> = {"claude-haiku-5-5":{input:0.1, output:0.5}, "claude-sonnet-5-5":{input:3, output:15}, "claude-opus-5-5":{input:4, output:20}};
const priceOf = (env: Env) => { const p = PRICES[env.MODEL || "claude-haiku-5-5"] || PRICES["claude-opus-5-5"]; return {...p, cache_read:p.input * 0.1, cache_write:p.input * 1.25}; };
export async function addUsage(env: Env, u: {input_tokens?:number; output_tokens?:number; cache_read_input_tokens?:number | null; cache_creation_input_tokens?:number | null}){
  await env.DB.prepare("INSERT INTO usage(day, input, output, cache_read, cache_write, requests) VALUES (?1, ?2, ?3, ?4, ?5, 1) ON CONFLICT(day) DO UPDATE SET input = input + ?2, output = output + ?3, cache_read = cache_read + ?4, cache_write = cache_write + ?5, requests = requests + 1")
    .bind(day(), u.input_tokens || 0, u.output_tokens || 0, u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0).run();
}
export async function spentToday(env: Env){
  const r = await env.DB.prepare("SELECT input, output, cache_read, cache_write FROM usage WHERE day = ?").bind(day()).first<{input:number; output:number; cache_read:number; cache_write:number}>();
  if(!r) return 0;
  const PRICE = priceOf(env);
  return (r.input * PRICE.input + r.output * PRICE.output + r.cache_read * PRICE.cache_read + r.cache_write * PRICE.cache_write) / 1e6;
}

/* ---------- conversations ---------- */
export type Conv = {id:number; sid:string; lang:string; verified:number; owner_live:number; status:string; client_email:string | null};
export async function conversation(env: Env, sid: string, create?: {lang:string; page:string; ip:string}): Promise<Conv | null>{
  let c = await env.DB.prepare("SELECT id, sid, lang, verified, owner_live, status, client_email FROM conversations WHERE sid = ?").bind(sid).first<Conv>();
  if(!c && create){
    const t = now();
    c = await env.DB.prepare("INSERT INTO conversations(sid, created, updated, lang, page, ip_hash) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, sid, lang, verified, owner_live, status, client_email")
      .bind(sid, t, t, create.lang, create.page, create.ip).first<Conv>();
  }
  return c;
}
export async function pushEvent(env: Env, convId: number, type: string, text: string){
  await env.DB.prepare("INSERT INTO events(conv_id, created, type, text) VALUES (?, ?, ?, ?)").bind(convId, now(), type, text).run();
}
export async function addMessage(env: Env, convId: number, role: string, api: unknown, ui: unknown){
  await env.DB.prepare("INSERT INTO messages(conv_id, created, role, api, ui) VALUES (?, ?, ?, ?, ?)")
    .bind(convId, now(), role, api == null ? null : JSON.stringify(api), ui == null ? null : JSON.stringify(ui)).run();
  await env.DB.prepare("UPDATE conversations SET updated = ? WHERE id = ?").bind(now(), convId).run();
}

/* short phrases the server itself says (not the model) */
export const SAY: Record<string, Record<Lang, string>> = {
  standby:{ru:"Я сейчас в режиме ожидания. Мастер ответит сам — напишите ему в WhatsApp.", en:"I'm on standby. The master will answer himself — write to him on WhatsApp.", fi:"Olen valmiustilassa. Mestari vastaa itse — kirjoita hänelle WhatsAppissa.", uk:"Я зараз у режимі очікування. Майстер відповість сам — напишіть йому у WhatsApp."},
  off:{ru:"Сейчас я отдыхаю, но мастер на связи. Напишите ему в WhatsApp.", en:"I'm resting right now, but the master is reachable. Write to him on WhatsApp.", fi:"Lepään nyt, mutta mestarin tavoittaa. Kirjoita hänelle WhatsAppissa.", uk:"Зараз я відпочиваю, але майстер на зв'язку. Напишіть йому у WhatsApp."},
  budget:{ru:"На сегодня я наговорился — напишите мастеру в WhatsApp, он ответит.", en:"I've talked a lot today — please message the master on WhatsApp, he'll answer.", fi:"Olen puhunut tänään paljon — kirjoita mestarille WhatsAppissa, hän vastaa.", uk:"На сьогодні я наговорився — напишіть майстрові у WhatsApp, він відповість."},
  refusal:{ru:"С этим я помочь не смогу. Давайте вернёмся к изделиям из дерева — или напишите мастеру в WhatsApp.", en:"I can't help with that. Let's get back to things made of wood — or message the master on WhatsApp.", fi:"En voi auttaa siinä. Palataan puutöihin — tai kirjoita mestarille WhatsAppissa.", uk:"З цим я допомогти не зможу. Повернімося до виробів з дерева — або напишіть майстрові у WhatsApp."},
  error:{ru:"Что-то пошло не так на моей стороне. Попробуйте ещё раз или напишите мастеру в WhatsApp.", en:"Something went wrong on my side. Try again or message the master on WhatsApp.", fi:"Jokin meni pieleen. Yritä uudelleen tai kirjoita mestarille WhatsAppissa.", uk:"Щось пішло не так з мого боку. Спробуйте ще раз або напишіть майстрові у WhatsApp."},
  timeout:{ru:"Мастер пока не ответил — он сейчас занят. Ответ появится здесь, как только он напишет.", en:"The master hasn't answered yet — he's busy right now. The answer will appear here as soon as he writes.", fi:"Mestari ei ole vielä vastannut — hän on nyt kiireinen. Vastaus näkyy täällä heti, kun hän kirjoittaa.", uk:"Майстер ще не відповів — він зараз зайнятий. Відповідь з'явиться тут, щойно він напише."},
  live:{ru:"Мастер подключился к разговору.", en:"The master has joined the conversation.", fi:"Mestari liittyi keskusteluun.", uk:"Майстер приєднався до розмови."},
  live_end:{ru:"Мастер вышел из разговора — я снова с вами.", en:"The master has left the conversation — I'm back with you.", fi:"Mestari poistui keskustelusta — olen taas täällä.", uk:"Майстер вийшов з розмови — я знову з вами."},
};
