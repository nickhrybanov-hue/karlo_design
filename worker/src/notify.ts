/* KARLO AI — messages to the owner: e-mail (Resend), WhatsApp (Meta Cloud API), a phone call (Twilio, optional).
   Every function returns what really happened ({ok:false, why:"not connected"} when the keys are missing). Nothing is faked. */
import {Env, escHtml} from "./lib";

export type Sent = {ok:boolean; id?:string; why?:string};

export async function email(env: Env, to: string, subject: string, html: string, text: string, replyTo?: string): Promise<Sent>{
  if(!env.RESEND_API_KEY || !env.MAIL_FROM) return {ok:false, why:"email not connected"};
  const r = await fetch((env.RESEND_BASE || "https://api.resend.com") + "/emails", {
    method:"POST", headers:{"Authorization":"Bearer " + env.RESEND_API_KEY, "Content-Type":"application/json"},
    body:JSON.stringify({from:env.MAIL_FROM, to:[to], subject, html, text, ...(replyTo ? {reply_to:replyTo} : {})})
  });
  const j = await r.json<any>().catch(() => ({}));
  return r.ok ? {ok:true, id:j.id} : {ok:false, why:"resend " + r.status + " " + (j.message || "")};
}
export const emailOwner = (env: Env, subject: string, html: string, text: string, replyTo?: string) =>
  env.OWNER_EMAIL ? email(env, env.OWNER_EMAIL, subject, html, text, replyTo) : Promise.resolve<Sent>({ok:false, why:"OWNER_EMAIL not set"});

/* WhatsApp to the owner. Outside the 24-hour window Meta only delivers an approved template, so if WA_TEMPLATE is set
   we always use it (one body parameter = the message); otherwise a plain text message (works inside the window). */
export async function whatsappOwner(env: Env, text: string): Promise<Sent>{
  if(!env.WA_TOKEN || !env.WA_PHONE_ID || !env.OWNER_WHATSAPP) return {ok:false, why:"whatsapp not connected"};
  const to = env.OWNER_WHATSAPP.replace(/\D/g, "");
  const body = env.WA_TEMPLATE
    ? {messaging_product:"whatsapp", to, type:"template", template:{name:env.WA_TEMPLATE, language:{code:env.WA_TEMPLATE_LANG || "ru"},
        components:[{type:"body", parameters:[{type:"text", text:text.replace(/\s*\n\s*/g, " · ").slice(0, 1000)}]}]}}
    : {messaging_product:"whatsapp", to, type:"text", text:{body:text.slice(0, 4000), preview_url:false}};
  const r = await fetch(`${env.WA_BASE || "https://graph.facebook.com"}/v21.0/${env.WA_PHONE_ID}/messages`, {
    method:"POST", headers:{"Authorization":"Bearer " + env.WA_TOKEN, "Content-Type":"application/json"}, body:JSON.stringify(body)
  });
  const j = await r.json<any>().catch(() => ({}));
  return r.ok ? {ok:true, id:j.messages?.[0]?.id} : {ok:false, why:"whatsapp " + r.status + " " + (j.error?.message || "")};
}

/* a short call that reads the question aloud and asks to answer in WhatsApp (only when enabled, in working hours, for urgent questions) */
export async function callOwner(env: Env, sayText: string, lang = "ru-RU"): Promise<Sent>{
  if(!env.TWILIO_SID || !env.TWILIO_TOKEN || !env.TWILIO_FROM || !env.OWNER_PHONE) return {ok:false, why:"calls not connected"};
  const twiml = `<Response><Say language="${lang}">${escHtml(sayText.slice(0, 600))}</Say><Pause length="1"/><Say language="${lang}">${escHtml(sayText.slice(0, 600))}</Say></Response>`;
  const fd = new URLSearchParams({To:env.OWNER_PHONE, From:env.TWILIO_FROM, Twiml:twiml});
  const r = await fetch(`${env.TWILIO_BASE || "https://api.twilio.com"}/2010-04-01/Accounts/${env.TWILIO_SID}/Calls.json`, {
    method:"POST", headers:{"Authorization":"Basic " + btoa(env.TWILIO_SID + ":" + env.TWILIO_TOKEN), "Content-Type":"application/x-www-form-urlencoded"}, body:fd
  });
  const j = await r.json<any>().catch(() => ({}));
  return r.ok ? {ok:true, id:j.sid} : {ok:false, why:"twilio " + r.status + " " + (j.message || "")};
}
