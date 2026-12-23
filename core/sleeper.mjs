/* Karlo Core — the SLEEPING LIZARD (method «Lizard», docs: the «Спящая ящерица» section).
   The live cores regrow a lost piece from each other. If ALL of them are lost at once, a sleeping clone wakes:
   a full snapshot of the journal and the photos, encrypted with LIZARD_KEY, kept outside Google
   (a GitHub Actions artifact, and a copy the master can keep on a flash drive).

   node core/sleeper.mjs cycle --prev lizard.bin --out out/
       the hourly cycle (.github/workflows/karlo-lizard.yml):
       1. wakes: every live core that has fewer records than the sleeping lizard gets them back (new or emptied cores);
       2. if no core answers at all — writes out/alarm.md (the workflow opens an issue, GitHub e-mails the master);
       3. a new lizard falls asleep: a fresh snapshot once a day, and right after a wake-up.
          A snapshot smaller than the one asleep never replaces it.
   node core/sleeper.mjs wake --file lizard.bin --to http://127.0.0.1:8790
       by hand: pours a lizard into a core (e.g. a core on the master's computer). Asks for the key if LIZARD_KEY is not set.

   Cores: assets/js/core-config.js + CORES env. Keys: CORE_KEY and LIZARD_KEY env (GitHub secrets). Nothing secret is printed. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const args = process.argv.slice(2), cmd = args[0], opt = k => { const i = args.indexOf("--" + k); return i > 0 ? args[i + 1] : ""; };
const KEY = process.env.CORE_KEY || "";
const DAY = 864e5, FRESH = 20 * 36e5, MAGIC = Buffer.from("LIZ1");
const say = s => console.log(s);

/* ---------- the lizard's skin: gzip + AES-256-GCM, key from LIZARD_KEY through scrypt ---------- */
const kdf = (pass, salt) => crypto.scryptSync(pass, salt, 32, {N:1 << 15, r:8, p:1, maxmem:64 << 20});
export function seal(obj, pass){
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", kdf(pass, salt), iv);
  const ct = Buffer.concat([c.update(zlib.gzipSync(Buffer.from(JSON.stringify(obj)))), c.final()]);
  return Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), ct]);
}
export function unseal(buf, pass){
  if(buf.length < 48 || !buf.subarray(0, 4).equals(MAGIC)) throw new Error("not a lizard file");
  const salt = buf.subarray(4, 20), iv = buf.subarray(20, 32), tag = buf.subarray(32, 48);
  const d = crypto.createDecipheriv("aes-256-gcm", kdf(pass, salt), iv); d.setAuthTag(tag);
  let plain; try{ plain = Buffer.concat([d.update(buf.subarray(48)), d.final()]); }catch(e){ throw new Error("wrong LIZARD_KEY or the file was changed"); }
  return JSON.parse(zlib.gunzipSync(plain).toString("utf8"));
}

/* ---------- talking to the cores (Google cores take the key in the address / body) ---------- */
const isGas = u => /\/macros\/s\/[^/]+\/exec$/.test(u);
const addr = (u, p) => u + p + (isGas(u) ? (p.includes("?") ? "&" : "?") + "k=" + encodeURIComponent(KEY) : "");
async function get(u, p, raw){
  const r = await fetch(addr(u, p), {headers:{"x-core-key":KEY}, signal:AbortSignal.timeout(60000)});
  if(raw) return r;
  const j = await r.json(); if(j.error) throw new Error(j.error); return j;
}
async function post(u, p, body){
  const r = await fetch(addr(u, p), {method:"POST", headers:{"content-type":isGas(u) ? "text/plain;charset=utf-8" : "application/json", "x-core-key":KEY},
    body:JSON.stringify(body), signal:AbortSignal.timeout(120000)});
  const j = await r.json().catch(() => ({error:"http " + r.status})); if(j.error) throw new Error(j.error); return j;
}
function coreList(){
  let cfg = "";
  if(!process.env.CORES_ONLY) try{ cfg = fs.readFileSync(path.join(root, "assets/js/core-config.js"), "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").split("KD_CORES")[1].split("]")[0]; }catch(e){}
  return [...new Set([...(cfg.match(/"https?:\/\/[^"]+"/g) || []).map(s => s.slice(1, -1)), ...String(process.env.CORES || "").split(/[\s,]+/).filter(Boolean)])]
    .map(u => u.replace(/\/+$/, ""));
}
const eventId = e => crypto.createHash("sha256").update(JSON.stringify([e.at, e.node, e.type, e.data, e.nonce])).digest("hex");

/* the photos a journal points at */
function photoHashes(events){
  const hs = new Set();
  for(const e of events){
    let d; try{ d = JSON.parse(e.data); }catch(x){ continue; }
    if(e.type === "post.new" && d.img) hs.add(d.img);
    if(e.type === "acc.set" && d.photo) hs.add(d.photo);
    if(e.type === "work.set" && d.f){ if(d.f.thumb) hs.add(d.f.thumb); if(d.f.photo) hs.add(d.f.photo); }
  }
  return [...hs].filter(h => /^[0-9a-f]{64}$/.test(h));
}

/* a new lizard: the whole journal (every record checked) and every photo, from one live core */
export async function snapshot(core){
  const events = []; let after = 0;
  for(;;){
    const j = await get(core.url, `/core/pull?after=${after}&limit=500`);
    for(const e of j.events){
      if(e.id !== eventId(e)) throw new Error("a changed record in " + core.node + " — the lizard does not take it");
      events.push({id:e.id, at:e.at, node:e.node, type:e.type, data:e.data, nonce:e.nonce}); after = e.seq;
    }
    if(j.events.length < 500) break;
  }
  const blobs = {};
  for(const h of photoHashes(events)){
    const r = await get(core.url, "/core/blob/" + h, true).catch(() => null);
    if(!r || !r.ok) continue;
    let b;
    if(/json/.test(r.headers.get("content-type") || "")){ const j = await r.json().catch(() => ({})); if(!j.b64) continue; b = Buffer.from(j.b64, "base64"); }
    else b = Buffer.from(await r.arrayBuffer());
    if(crypto.createHash("sha256").update(b).digest("hex") === h) blobs[h] = b.toString("base64");
  }
  return {lizard:1, at:Date.now(), from:core.node || core.url, events, blobs};
}

/* wake: pour a lizard into a core — records in batches, photos one by one (each core checks every id and hash itself) */
export async function pour(url, liz){
  let got = 0, pics = 0;
  for(let i = 0; i < liz.events.length; i += 200) got += (await post(url, "/core/import", {events:liz.events.slice(i, i + 200)})).got;
  for(const [h, b64] of Object.entries(liz.blobs || {})) pics += (await post(url, "/core/import", {blobs:{[h]:b64}})).pics;
  return {got, pics};
}

async function probe(urls){
  return Promise.all(urls.map(async url => {
    try{ const h = await get(url, "/core/health"); return {url, up:true, node:h.node, seq:+h.seq || 0}; }
    catch(e){ return {url, up:false, err:e.message}; }
  }));
}
function output(k, v){ if(process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); }

async function cycle(){
  const pass = process.env.LIZARD_KEY || "", out = opt("out") || ".", prevFile = opt("prev");
  fs.mkdirSync(out, {recursive:true});
  const urls = coreList();
  if(!urls.length){ say("Lizard: no cores configured yet (assets/js/core-config.js) — nothing to keep."); return; }
  if(!KEY || !pass){ say("Lizard: secrets CORE_KEY and LIZARD_KEY are not set yet — the lizard cannot sleep without them."); return; }
  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  say(`## 🦎 Спящая ящерица — ${now} UTC\n`);

  let prev = null;
  if(prevFile && fs.existsSync(prevFile)){
    try{ prev = unseal(fs.readFileSync(prevFile), pass); say(`Спит ящерица от ${new Date(prev.at).toISOString().slice(0, 16).replace("T", " ")} UTC: ${prev.events.length} записей, ${Object.keys(prev.blobs).length} фото.`); }
    catch(e){ say(`⚠️ Спящую ящерицу не открыть: ${e.message}.`); output("problem", 1); }
  }else say("Спящей ящерицы ещё нет — сейчас родится первая.");

  let cores = await probe(urls);
  const alive = cores.filter(c => c.up);
  for(const c of cores) say(`- ${c.node || c.url}: ${c.up ? `✅ живо, ${c.seq} записей` : "❌ молчит"}`);

  /* every core lost: the sleeping lizard waits for a place to wake in */
  if(!alive.length){
    output("dead", 1);
    const alarm = [`## 🦎 Все ядра молчат — спящая ящерица ждёт места, чтобы проснуться`, "",
      prev ? `Ящерица цела: ${prev.events.length} записей, ${Object.keys(prev.blobs).length} фото, снимок от ${new Date(prev.at).toISOString().slice(0, 10)}.` : "⚠️ Спящей ящерицы нет: снимков ещё не было.",
      "", "Как разбудить:",
      "1. Поставь любое новое ядро: Google-аккаунт (core/README.md → «Ядро на Google») или ядро на компьютере (`node core/node.mjs`).",
      "2. Впиши его адрес в `assets/js/core-config.js` (или попроси Claude).",
      "3. Через час ящерица сама проснётся в нём: вольёт все записи и фото, потом оживут остальные ядра.",
      "   Сразу, с компьютера: скачай артефакт `lizard` со страницы Actions и выполни",
      "   `node core/sleeper.mjs wake --file lizard.bin --to http://127.0.0.1:8790` (ключ ящерицы спросит сам)."].join("\n");
    fs.writeFileSync(path.join(out, "alarm.md"), alarm + "\n");
    say("\n" + alarm);
    return;
  }

  /* wake: cores that have less than the sleeping lizard get everything back */
  let woke = 0;
  if(prev) for(const c of alive) if(c.seq < prev.events.length){
    try{ const r = await pour(c.url, prev); woke++; say(`🦎 Ящерица проснулась в ${c.node || c.url}: вернула ${r.got} записей и ${r.pics} фото.`); }
    catch(e){ say(`⚠️ Не удалось разбудить в ${c.node || c.url}: ${e.message}`); output("problem", 1); }
  }
  if(woke){ output("woke", woke); cores = await probe(urls); }

  /* a new lizard falls asleep: once a day, right after a wake-up, or when there is none */
  const due = !prev || woke || Date.now() - prev.at > FRESH || opt("force") === "yes";
  if(!due){ say("\nСвежий снимок ещё спит — новый не нужен."); return; }
  const best = cores.filter(c => c.up).sort((a, b) => b.seq - a.seq)[0];
  const liz = await snapshot(best);
  if(prev && liz.events.length < prev.events.length){
    say(`\n⚠️ У живых ядер меньше записей (${liz.events.length}), чем у спящей ящерицы (${prev.events.length}) — старая ящерица остаётся спать.`);
    output("problem", 1); return;
  }
  fs.writeFileSync(path.join(out, "lizard.bin"), seal(liz, pass));
  output("snap", 1);
  say(`\n🦎 Новая ящерица уснула: ${liz.events.length} записей, ${Object.keys(liz.blobs).length} фото (из ${liz.from}).`);
}

async function wake(){
  const file = opt("file"), to = (opt("to") || "").replace(/\/+$/, "");
  if(!file || !/^https?:\/\//.test(to)) throw new Error("usage: node core/sleeper.mjs wake --file lizard.bin --to <core address>");
  if(!KEY) throw new Error("set CORE_KEY (the cores' shared key) first");
  let pass = process.env.LIZARD_KEY || "";
  if(!pass){
    process.stdout.write("Ключ ящерицы (LIZARD_KEY): ");
    pass = await new Promise(res => { let s = ""; process.stdin.setEncoding("utf8"); process.stdin.on("data", d => { s += d; if(s.includes("\n")){ process.stdin.pause(); res(s.split("\n")[0].trim()); } }); });
  }
  const liz = unseal(fs.readFileSync(file), pass);
  const r = await pour(to, liz);
  say(`🦎 Ящерица проснулась в ${to}: ${r.got} новых записей, ${r.pics} фото (в снимке ${liz.events.length} записей).`);
}

if(process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)){
  (cmd === "cycle" ? cycle() : cmd === "wake" ? wake() : Promise.reject(new Error("commands: cycle, wake")))
    .catch(e => { console.error("Lizard: " + e.message); process.exit(1); });
}
