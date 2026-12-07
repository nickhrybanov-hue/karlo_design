/* KARLO AI — scheduled work.
   Every hour: questions the master has not answered in time → an honest note in the chat; answers that the visitor has not
   seen (left the site) → an e-mail, if the visitor gave an e-mail in a sent request.
   Every night: GDPR clean-up — conversations without a sent request are deleted after 90 days; old rate-limit rows go. */
import {Env, SAY, langOf, now, pushEvent, settings, escHtml} from "./lib";
import {email} from "./notify";
import {forget} from "./index";

export async function cron(env: Env, spec: string){
  const s = await settings(env), t = now();
  if(spec.startsWith("7 ") || spec === "manual-hourly" || spec === "manual"){
    const late = (await env.DB.prepare("SELECT q.id, q.conv_id, c.lang FROM owner_questions q JOIN conversations c ON c.id = q.conv_id WHERE q.status = 'open' AND q.timeout_sent = 0 AND q.created < ?")
      .bind(t - s.owner_timeout_min * 60000).all<{id:number; conv_id:number; lang:string}>()).results;
    for(const q of late){ await pushEvent(env, q.conv_id, "karlo_message", SAY.timeout[langOf(q.lang)]); await env.DB.prepare("UPDATE owner_questions SET timeout_sent = 1 WHERE id = ?").bind(q.id).run(); }
    const unseen = (await env.DB.prepare("SELECT q.id, q.question, q.answer, c.client_email, c.lang FROM owner_questions q JOIN conversations c ON c.id = q.conv_id WHERE q.status = 'answered' AND q.delivered = 0 AND q.client_notified = 0 AND c.client_email IS NOT NULL AND q.answered < ?")
      .bind(t - 30 * 60000).all<{id:number; question:string; answer:string; client_email:string; lang:string}>()).results;
    for(const q of unseen){
      const ru = langOf(q.lang) === "ru" || langOf(q.lang) === "uk";
      const subj = ru ? "Karlo_design: мастер ответил на ваш вопрос" : "Karlo_design: the master answered your question";
      const txt = (ru ? "Здравствуйте! Мастер ответил на ваш вопрос.\n\nВопрос: " : "Hello! The master answered your question.\n\nQuestion: ") + q.question + (ru ? "\nОтвет: " : "\nAnswer: ") + q.answer + "\n\n" + env.SITE_URL;
      const r = await email(env, q.client_email, subj, `<p>${escHtml(txt).replace(/\n/g, "<br>")}</p>`, txt);
      await env.DB.prepare("UPDATE owner_questions SET client_notified = ? WHERE id = ?").bind(r.ok ? 1 : 2, q.id).run();
    }
  }
  if(spec.startsWith("17 3") || spec === "manual"){
    const old = (await env.DB.prepare("SELECT id FROM conversations WHERE updated < ? AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.conv_id = conversations.id AND o.status != 'draft') LIMIT 500")
      .bind(t - 90 * 86400000).all<{id:number}>()).results;
    for(const c of old) await forget(env, c.id);
    await env.DB.prepare("DELETE FROM rl WHERE reset < ?").bind(t).run();
    await env.DB.prepare("DELETE FROM unresolved WHERE created < ?").bind(t - 180 * 86400000).run();
  }
}
