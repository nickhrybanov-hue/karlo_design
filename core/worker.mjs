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
  /* photos in R2 when it is connected; otherwise right in D1 (free, no bank card needed; 5 GB ≈ 40 000 report photos) */
  const blobs = env.BLOBS ? {
    has: async h => !!(await env.BLOBS.head(h)),
    get: async h => { const o = await env.BLOBS.get(h); return o ? new Uint8Array(await o.arrayBuffer()) : null; },
    put: async (h, b) => { await env.BLOBS.put(h, b); }
  } : {
    has: async h => { await store.run("CREATE TABLE IF NOT EXISTS blobs(h TEXT PRIMARY KEY, b BLOB)"); return !!(await store.first("SELECT 1 AS x FROM blobs WHERE h=?", h)); },
    get: async h => { const r = await store.first("SELECT b FROM blobs WHERE h=?", h).catch(() => null); return r ? new Uint8Array(r.b) : null; },
    put: async (h, b) => { await store.run("CREATE TABLE IF NOT EXISTS blobs(h TEXT PRIMARY KEY, b BLOB)"); await store.run("INSERT OR IGNORE INTO blobs(h,b) VALUES(?,?)", h, b); }
  };
  return core = makeCore({store, blobs, env});
}
export default {
  fetch: (req, env) => get(env).handle(req),
  scheduled: (ev, env, ctx) => ctx.waitUntil(get(env).syncOnce())
};
