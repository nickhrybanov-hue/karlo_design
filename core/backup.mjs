/* Karlo Core — COPIES of the workshop's data (owner, Dec 23 2026: «надо делать всё, чтобы мы ничего не потеряли»).
   The journal + the photos in use are everything: any core rebuilds itself from them. Three independent places:
   1. «cloud»  — a second D1 database (binding COPY), filled by the worker itself every 5 minutes (keepCopy);
   2. «google» — a small script on the owner's Google Drive (core/google/keeper.gs), every night, with a READ-ONLY key made in
                 «Карло админ» → «Обзор» → «Копии»; a new key switches the old one off; only its fingerprint is stored;
   3. «file»   — the button «Скачать копию» there.
   A copy only grows: when the main journal is emptied or replaced, the second database keeps what it has and reports it.
   Cloudflare's free plan allows 50 database queries per call, so every step here is small and goes on next time. */
const HEX = /^[0-9a-f]{64}$/;
const COPY_SCHEMA = ["CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, at INTEGER, node TEXT, type TEXT, data TEXT, nonce TEXT, prev TEXT, hash TEXT)",
  "CREATE TABLE IF NOT EXISTS blobs(h TEXT PRIMARY KEY, b BLOB)"];
const HEAD = "SELECT seq, hash FROM events ORDER BY seq DESC LIMIT 1";

export function makeBackup({store, blobs, copy, sha, rnd, append, eventId, used, log}){
  let ready = false;                           /* a plain flag, never a shared promise: see init in app.mjs */
  const init = async () => { if(ready) return;
    await store.run("CREATE TABLE IF NOT EXISTS backups(place TEXT PRIMARY KEY, at INTEGER DEFAULT 0, seq INTEGER DEFAULT 0, photos INTEGER DEFAULT 0, err TEXT DEFAULT '', k TEXT DEFAULT '')");
    if(copy) for(const q of COPY_SCHEMA) await copy.run(q);
    ready = true;
  };
  const mark = (place, seq, photos, err) => store.run(`INSERT INTO backups(place,at,seq,photos,err) VALUES(?,?,?,?,?)
    ON CONFLICT(place) DO UPDATE SET at=excluded.at, seq=excluded.seq, photos=excluded.photos, err=excluded.err`, place, Date.now(), seq, photos, err || "");
  const head = async s => await s.first(HEAD) || {seq:0, hash:"genesis"};

  /* the second database catches up: up to 300 records and 6 photos per call */
  async function keepCopy(){
    if(!copy) return null;
    await init();
    let err = "", c = await head(copy);
    const m = await head(store), at = c.seq ? await store.first("SELECT hash FROM events WHERE seq=?", c.seq) : {hash:"genesis"};
    if(!at || at.hash !== c.hash) err = "differs";                 /* the main journal is not the one we copied: keep the old copy whole */
    else for(let i = 0; i < 1 && c.seq < m.seq; i++){
      const rows = await store.all("SELECT seq,id,at,node,type,data,nonce,prev,hash FROM events WHERE seq>? ORDER BY seq LIMIT 300", c.seq);
      if(!rows.length) break;
      for(const e of rows) if(e.id !== await eventId(e) || e.hash !== await sha(e.prev + e.id)){ err = "damaged record " + e.seq; break; }
      if(err) break;
      /* one query for all rows; cut into pieces of about 1 MB */
      for(let a = 0; a < rows.length;){
        let b = a, size = 0; while(b < rows.length && (b === a || size + rows[b].data.length < 900000)) size += rows[b++].data.length + 400;
        await copy.run(`INSERT OR IGNORE INTO events(seq,id,at,node,type,data,nonce,prev,hash) SELECT value->>'seq', value->>'id', value->>'at', value->>'node',
          value->>'type', value->>'data', value->>'nonce', value->>'prev', value->>'hash' FROM json_each(?)`, JSON.stringify(rows.slice(a, b)));
        a = b;
      }
      const n = await head(copy); if(n.seq === c.seq) break; c = n;
    }
    const have = new Set((await copy.all("SELECT h FROM blobs")).map(r => r.h));
    if(!err) for(const h of (await used()).filter(h => !have.has(h)).slice(0, 6)){
      const b = await blobs.get(h); if(!b || await sha(b) !== h) continue;
      await copy.run("INSERT OR IGNORE INTO blobs(h,b) VALUES(?,?)", h, b); have.add(h);
    }
    const old = await store.first("SELECT * FROM backups WHERE place='cloud'");
    if(!old || old.seq !== c.seq || old.photos !== have.size || old.err !== err || Date.now() - old.at > 36e5) await mark("cloud", c.seq, have.size, err);
    if(err) log("backup: " + err);
    return {seq:c.seq, photos:have.size, err};
  }

  async function keyOk(k){ if(!HEX.test(k || "")) return false; await init(); const r = await store.first("SELECT k FROM backups WHERE place='google'"); return !!(r && r.k && r.k === await sha(k)); }
  const pic = async (h, src) => { if(src === "copy"){ const r = copy && await copy.first("SELECT b FROM blobs WHERE h=?", h); return r ? new Uint8Array(r.b) : null; } return blobs.get(h); };

  /* reading a copy out: the master, or the owner's Google script with its key. → an object, bytes, or null (no such address) */
  async function read(path, q){
    await init();
    const src = q.get("src") === "copy" && copy ? "copy" : "main", s = src === "copy" ? copy : store;
    if(path === "/api/backup/pull"){
      const after = Math.max(0, +q.get("after") || 0), lim = Math.min(300, Math.max(1, +q.get("limit") || 300)), h = await head(s);
      return {seq:h.seq, head:h.hash, events:await s.all("SELECT seq,id,at,node,type,data,nonce FROM events WHERE seq>? ORDER BY seq LIMIT ?", after, lim)};
    }
    if(path === "/api/backup/pics") return {pics:src === "copy" ? (await copy.all("SELECT h FROM blobs")).map(r => r.h) : await used()};
    const m = /^\/api\/backup\/pic\/([0-9a-f]{64})$/.exec(path);
    return m ? await pic(m[1], src) : null;
  }
  async function done(place, b){ await init(); await mark(place, Math.max(0, Math.floor(+b.seq) || 0), Math.max(0, Math.floor(+b.photos) || 0), ""); return {ok:true}; }

  async function state(){
    await init();
    const m = await head(store), places = {};
    for(const r of await store.all("SELECT place, at, seq, photos, err, k FROM backups")) places[r.place] = {at:r.at, seq:r.seq, photos:r.photos, err:r.err, key:!!r.k};
    return {seq:m.seq, photos:(await used()).length, copy:!!copy, places};
  }
  /* a new read-only key for the Google script: shown once, stored as a fingerprint, the old one stops working */
  async function newKey(){
    await init(); const k = rnd(32);
    await store.run("INSERT INTO backups(place,k) VALUES('google',?) ON CONFLICT(place) DO UPDATE SET k=excluded.k", await sha(k));
    return {key:k};
  }
  /* a copy comes back: records are checked by their fingerprint and only ADDED; what is there already stays. Up to 3 records or 2 photos per call */
  async function restore(b){
    let got = 0, pics = 0;
    const list = Array.isArray(b.events) ? b.events.slice(0, 3) : [];
    for(const e of list){
      const ev = {at:+e.at, node:String(e.node), type:String(e.type), data:String(e.data), nonce:String(e.nonce)};
      ev.id = await eventId(ev); if(ev.id !== e.id) return {error:"bad-event"};
      if(await append(ev)) got++;
    }
    for(const b64 of (Array.isArray(b.pics) ? b.pics : []).slice(0, 2)){
      let bin; try{ bin = atob(String(b64)); }catch(e){ return {error:"bad-pic"}; }
      const u = Uint8Array.from(bin, c => c.charCodeAt(0)), h = await sha(u);
      if(!(await used()).includes(h)) continue;                    /* a stray picture is not a photo of the workshop */
      if(!(await blobs.has(h))){ await blobs.put(h, u); pics++; }
    }
    return {ok:true, got, pics};
  }
  /* for /core/health and the watchdog: figures only */
  async function health(){ if(!copy) return null; await init(); const r = await store.first("SELECT at, seq, photos, err FROM backups WHERE place='cloud'"); return r || {at:0, seq:0, photos:0, err:""}; }
  return {health, keepCopy, keyOk, read, done, state, newKey, restore};
}
