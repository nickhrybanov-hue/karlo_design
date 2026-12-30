/* Karlo Core — how many people visit the site (owner, Dec 30 2026: «чтобы я видел, сколько за день посещали сайт и с каких стран… сайт живёт или не живёт»).
   Our own counter: no cookies, nothing is stored on the visitor's device, no outside service, no names.
   · A visitor of one day = sha256(a random salt of that day + address + browser). At midnight (Helsinki) the salt and these marks are deleted,
     so nobody can be followed from day to day and nothing leads back to a person. Country = what Cloudflare sees by the address; the address itself is not kept.
   · The running day is counted in `stat`; a finished day becomes ONE event «stat.day» in the journal (so every copy of the workshop has it) → table `stat_day`.
   · Not counted: robots, and the master (his sign-in, or a device where «Карло админ» was open: assets/js/site.js). */
const ZONE = "Europe/Helsinki", day = t => new Date(t).toLocaleDateString("sv-SE", {timeZone:ZONE}), hour = t => new Date(t).toLocaleTimeString("sv-SE", {timeZone:ZONE, hour:"2-digit"}).slice(0, 2);
export const STAT_SCHEMA = `
CREATE TABLE IF NOT EXISTS stat(d TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, n INTEGER DEFAULT 0, PRIMARY KEY(d,k,v));
CREATE TABLE IF NOT EXISTS stat_seen(d TEXT NOT NULL, h TEXT NOT NULL, at INTEGER DEFAULT 0, n INTEGER DEFAULT 1, PRIMARY KEY(d,h));
CREATE TABLE IF NOT EXISTS stat_salt(d TEXT PRIMARY KEY, s TEXT);
CREATE TABLE IF NOT EXISTS stat_day(d TEXT NOT NULL, node TEXT NOT NULL, f TEXT DEFAULT '{}', PRIMARY KEY(d,node));
`;
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch|facebookexternalhit|whatsapp\/|telegram|phantom|scrap|http-?client|java\/|go-http/i;
const FROM = [[/(^|\.)google\./, "google"], [/(^|\.)bing\.com$/, "bing"], [/duckduckgo/, "duckduckgo"], [/(^|\.)(yandex|ya)\./, "yandex"], [/instagram/, "instagram"], [/(^|\.)(facebook\.com|fb\.me|fb\.com)$|messenger/, "facebook"],
  [/whatsapp|^wa\.me$/, "whatsapp"], [/(^|\.)(t\.me|telegram\.(org|me))$/, "telegram"], [/tiktok/, "tiktok"], [/youtu\.?be/, "youtube"], [/etsy/, "etsy"], [/(^|\.)(twitter|x|t)\.(com|co)$/, "x"], [/chatgpt|openai|claude\.ai|perplexity|gemini/, "ai"]];
const source = (ref, ua) => { if(/Instagram/.test(ua)) return "instagram"; if(/FBAN|FBAV/.test(ua)) return "facebook"; const h = String(ref || "").toLowerCase().replace(/^www\./, "").slice(0, 60); if(!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h)) return "direct"; const f = FROM.find(x => x[0].test(h)); return f ? f[1] : h; };
const device = ua => /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? "tablet" : /Mobi|iPhone|Android/i.test(ua) ? "phone" : "computer";

export function makeStats({store, env, sha, rnd, emit, NODE}){
  const MOST = 300;   /* page views of one visitor in a day; more is a machine */
  async function hit({ip, ua, country, b, now = Date.now()}){
    if(!ua || BOT.test(ua)) return false;
    const page = String(b.p || ""); if(!/^[a-z0-9_-]{1,40}$/.test(page)) return false;
    const d = day(now); let salt = await store.first("SELECT s FROM stat_salt WHERE d=?", d);
    if(!salt){ await store.run("INSERT OR IGNORE INTO stat_salt(d,s) VALUES(?,?)", d, rnd(24)); await store.run("DELETE FROM stat_salt WHERE d<?", d); await store.run("DELETE FROM stat_seen WHERE d<?", d); salt = await store.first("SELECT s FROM stat_salt WHERE d=?", d); }
    const h = (await sha(salt.s + "|" + ip + "|" + ua)).slice(0, 24), first = (await store.run("INSERT OR IGNORE INTO stat_seen(d,h,at) VALUES(?,?,?)", d, h, now)).changes > 0;
    if(!first && !(await store.run("UPDATE stat_seen SET n=n+1, at=? WHERE d=? AND h=? AND n<?", now, d, h, MOST)).changes) return false;
    /* the catalogue: which piece was opened, which word was searched (short plain words only, never numbers or addresses) */
    if(b.seen || b.find){
      const k = b.seen ? "seen" : "find", v = String(b.seen || b.find).toLowerCase().replace(/\s+/g, " ").trim(); if(!(k === "seen" ? /^[a-z0-9-]{3,40}$/ : /^[\p{L}][\p{L} -]{2,29}$/u).test(v) || (await store.first("SELECT COUNT(*) AS c FROM stat WHERE d=? AND k=?", d, k)).c > 250) return false;
      await store.run("INSERT INTO stat(d,k,v,n) VALUES(?,?,?,1) ON CONFLICT(d,k,v) DO UPDATE SET n=n+1", d, k, v); return true;
    }
    const up = [["views", ""], ["page", page], ["hour", hour(now)]];
    if(first) up.push(["people", ""], ["country", /^[A-Z]{2}$/.test(country || "") && country !== "XX" ? country : "?"], ["lang", /^(ru|fi|uk|en)$/.test(b.l) ? b.l : "?"], ["device", device(ua)], ["from", source(b.r, ua)], ["start", page]);
    if(first && b.a) up.push(["app", ""]);
    await store.run(`INSERT INTO stat(d,k,v,n) VALUES ${up.map(() => "(?,?,?,1)").join(",")} ON CONFLICT(d,k,v) DO UPDATE SET n=n+1`, ...up.flatMap(([k, v]) => [d, k, v]));
    return true;
  }
  const pack = rows => { const f = {people:0, views:0, app:0}; rows.forEach(r => { if(r.v === "") f[r.k] = r.n; else (f[r.k] = f[r.k] || {})[r.v] = r.n; }); return f; };
  /* finished days go into the journal, then their loose counters are deleted */
  async function close(now = Date.now()){
    for(const {d} of await store.all("SELECT DISTINCT d FROM stat WHERE d<? ORDER BY d", day(now))){
      const f = pack(await store.all("SELECT k, v, n FROM stat WHERE d=?", d)); await emit("stat.day", {d, node:NODE, f}); await store.run("DELETE FROM stat WHERE d=?", d);
    }
    await store.run("DELETE FROM stat_seen WHERE d<?", day(now)); await store.run("DELETE FROM stat_salt WHERE d<?", day(now));
  }
  const apply = d => /^\d{4}-\d\d-\d\d$/.test(d.d) ? store.run("INSERT OR REPLACE INTO stat_day(d,node,f) VALUES(?,?,?)", d.d, String(d.node || ""), JSON.stringify(d.f || {})) : null;
  function add(a, b){ for(const [k, v] of Object.entries(b)){ if(typeof v === "number") a[k] = (a[k] || 0) + v; else { a[k] = a[k] || {}; add(a[k], v); } } return a; }
  /* the last n days, today included; now = people of the last five minutes */
  async function read(n, now = Date.now()){
    await close(now); n = Math.min(400, Math.max(1, n | 0 || 30)); const today = day(now), from = day(now - (n - 1) * 864e5), days = {};
    for(const r of await store.all("SELECT d, f FROM stat_day WHERE d>=? ORDER BY d", from)) days[r.d] = add(days[r.d] || {}, JSON.parse(r.f));
    days[today] = add(days[today] || {}, pack(await store.all("SELECT k, v, n FROM stat WHERE d=?", today)));
    const s = await store.first("SELECT MIN(d) AS d FROM stat_day"), on = await store.first("SELECT COUNT(*) AS c FROM stat_seen WHERE d=? AND at>?", today, now - 3e5);
    return {today, from, since:(s && s.d) || (days[today].views ? today : ""), now:on.c, days};
  }
  return {hit, close, apply, read};
}
