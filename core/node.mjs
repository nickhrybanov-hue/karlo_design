/* Karlo Core on any computer with Node.js 22+: a server, a VPS, a mini-PC or a Raspberry Pi in the workshop.
   Data: one SQLite file + a folder of photos (DATA_DIR). Copy that folder and you have a full copy of the core.
   Settings come from the environment (see core/README.md): NODE_NAME, PORT, DATA_DIR, CORE_KEY, TOKEN_KEY, PEERS,
   ADMINS, ALLOWED_ORIGINS, SYNC_SECONDS. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {DatabaseSync} from "node:sqlite";
import {makeCore} from "./app.mjs";

const env = process.env;
const DIR = path.resolve(env.DATA_DIR || "./karlo-core-data"), BLOBS = path.join(DIR, "blobs");
fs.mkdirSync(BLOBS, {recursive:true});
if(!env.CORE_KEY || !env.TOKEN_KEY){ console.error("Set CORE_KEY and TOKEN_KEY (the same on every core). See core/README.md."); process.exit(1); }

const open = f => { const db = new DatabaseSync(f);
db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;");
return {
  run: async (sql, ...a) => { const r = db.prepare(sql).run(...a); return {changes:Number(r.changes)}; },
  all: async (sql, ...a) => db.prepare(sql).all(...a),
  first: async (sql, ...a) => db.prepare(sql).get(...a) || null
}; };
const store = open(path.join(DIR, "core.sqlite"));
/* COPY_FILE: a second database that always follows this one (best on another disk), core/backup.mjs */
const copy = env.COPY_FILE ? open(path.resolve(env.COPY_FILE)) : null;
const file = h => path.join(BLOBS, h.slice(0, 2), h);
const blobs = {
  has: async h => fs.existsSync(file(h)),
  get: async h => { try{ return new Uint8Array(fs.readFileSync(file(h))); }catch(e){ return null; } },
  put: async (h, b) => { fs.mkdirSync(path.dirname(file(h)), {recursive:true}); const t = file(h) + ".part"; fs.writeFileSync(t, b); fs.renameSync(t, file(h)); }
};
const core = makeCore({store, blobs, copy, env});
await core.init();

const PORT = +env.PORT || 8790;
http.createServer(async (req, res) => {
  try{
    const chunks = []; let size = 0;
    for await (const c of req){ size += c.length; if(size > 1600000){ res.writeHead(413).end(); return; } chunks.push(c); }
    const headers = new Headers(); for(const [k, v] of Object.entries(req.headers)) if(typeof v === "string") headers.set(k, v);
    headers.set("x-real-ip", req.socket.remoteAddress || "");
    const r = await core.handle(new Request(`http://${req.headers.host || "localhost"}${req.url}`, {method:req.method, headers,
      body:["GET", "HEAD", "OPTIONS"].includes(req.method) ? undefined : Buffer.concat(chunks)}));
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  }catch(e){ console.error(e); res.writeHead(500).end(); }
}).listen(PORT, () => console.log(`Karlo Core «${core.node}» on :${PORT}, data in ${DIR}`));

/* keep in step with the other cores */
const every = Math.max(5, +env.SYNC_SECONDS || 60) * 1000;
const tick = async () => { const r = await core.syncOnce().catch(e => [{err:String(e)}]); if(r.some(x => x.got || x.err)) console.log(new Date().toISOString(), "sync", JSON.stringify(r)); await core.closeDay().catch(() => 0); await core.keepCopy().catch(e => console.error("copy", e)); await core.scoutTick().catch(e => console.error("scout", e)); };
setTimeout(tick, 1500); setInterval(tick, every);
