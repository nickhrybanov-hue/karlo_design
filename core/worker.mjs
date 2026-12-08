/* Karlo Core on Cloudflare Workers: D1 database (binding DB) + R2 bucket for photos (binding BLOBS).
   Secrets: `npx wrangler secret put CORE_KEY` and `... TOKEN_KEY` (the same values on every core). */
import {makeCore} from "./app.mjs";

let core = null;
function get(env){
  if(core) return core;
  const store = {
    run: async (sql, ...a) => { const r = await env.DB.prepare(sql).bind(...a).run(); return {changes:(r.meta && r.meta.changes) || 0}; },
    all: async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [],
    first: async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).first()) || null
  };
  const blobs = {
    has: async h => !!(await env.BLOBS.head(h)),
    get: async h => { const o = await env.BLOBS.get(h); return o ? new Uint8Array(await o.arrayBuffer()) : null; },
    put: async (h, b) => { await env.BLOBS.put(h, b); }
  };
  return core = makeCore({store, blobs, env});
}
export default {
  fetch: (req, env) => get(env).handle(req),
  scheduled: (ev, env, ctx) => ctx.waitUntil(get(env).syncOnce())
};
