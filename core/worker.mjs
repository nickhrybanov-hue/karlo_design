/* Karlo Core on Cloudflare Workers: D1 database (binding DB) + R2 bucket for photos (binding BLOBS).
   Secrets: `npx wrangler secret put CORE_KEY` and `... TOKEN_KEY` (the same values on every core). */
import {makeCore} from "./app.mjs";
import {makeDesign} from "./design.mjs";

let core = null, design = null;
function get(env){
  if(core) return core;
  const d1 = db => ({
    run: async (sql, ...a) => { const r = await db.prepare(sql).bind(...a).run(); return {changes:(r.meta && r.meta.changes) || 0}; },
    all: async (sql, ...a) => (await db.prepare(sql).bind(...a).all()).results || [],
    first: async (sql, ...a) => (await db.prepare(sql).bind(...a).first()) || null
  });
  const store = d1(env.DB), copy = env.COPY ? d1(env.COPY) : null;   /* COPY: the second database, core/backup.mjs */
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
  core = makeCore({store, blobs, copy, env});
  /* the AI product designer (design.mjs) shares the database and the picture store */
  const ORIGINS = String(env.ALLOWED_ORIGINS || "").split(/[\s,]+/).filter(Boolean);
  const cors = req => { const o = req.headers.get("origin") || "";
    return ORIGINS.includes("*") || ORIGINS.includes(o) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)
      ? {"access-control-allow-origin":o, "access-control-allow-headers":"content-type", "access-control-allow-methods":"GET,POST,OPTIONS", "vary":"origin"} : {}; };
  design = Object.assign(makeDesign({store, blobs, env, cors}), {cors});
  return core;
}
async function route(req, env){
  const c = get(env), path = new URL(req.url).pathname.replace(/\/+$/, "");
  if(path.startsWith("/api/design/")){
    if(req.method === "OPTIONS") return new Response(null, {status:204, headers:design.cors(req)});
    try{ return await design.handle(req, path); }
    catch(e){ console.log("design error", e && e.stack || e); return new Response(JSON.stringify({error:"server"}), {status:500, headers:Object.assign({"content-type":"application/json"}, design.cors(req))}); }
  }
  return c.handle(req);
}
export default {
  /* waitUntil: when the phone drops the request half-way, the work is still finished (a record is never written by half) */
  fetch: (req, env, ctx) => { const p = route(req, env); ctx.waitUntil(p.then(() => {}, () => {})); return p; },
  scheduled: (ev, env, ctx) => ctx.waitUntil((async () => { const c = get(env); await c.syncOnce().catch(e => console.log("sync", e)); await c.closeDay().catch(e => console.log("stats", e)); await c.keepCopy().catch(e => console.log("copy", e)); await c.scoutTick().then(x => console.log("scout", x), e => console.log("scout", e && e.stack || e)); })())
};
