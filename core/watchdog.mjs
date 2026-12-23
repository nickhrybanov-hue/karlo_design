/* Karlo Core — the WATCHDOG. Asks every core and the guardian how they are, checks every journal chain,
   tells the cores to pull from each other right now, and prints a report (Markdown).
   Exit code 1 when something is wrong — the GitHub workflow then opens an alarm issue (GitHub e-mails the owner).
   Cores: from assets/js/core-config.js (+ CORES env); guardian: GUARDIAN_URL env; key: CORE_KEY env (a GitHub secret). */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const cfg = process.env.CORES_ONLY ? "" : fs.readFileSync(path.join(root, "assets/js/core-config.js"), "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").split("KD_CORES")[1].split("]")[0];
const cores = [...new Set([...(cfg.match(/"https?:\/\/[^"]+"/g) || []).map(s => s.slice(1, -1)), ...String(process.env.CORES || "").split(/[\s,]+/).filter(Boolean)])]
  .map(u => u.replace(/\/+$/, ""));
const guardian = (process.env.GUARDIAN_URL || "").replace(/\/+$/, ""), KEY = process.env.CORE_KEY || "";
const withKey = (u, p) => u + p + (/\/exec$/.test(u) ? (p.includes("?") ? "&" : "?") + "k=" + encodeURIComponent(KEY) : "");
const get = async (u, p, opt = {}) => { const r = await fetch(withKey(u, p), {method:opt.method || "GET", headers:KEY ? {"x-core-key":KEY} : {}, signal:AbortSignal.timeout(30000)}); return r.json(); };

const all = cores.map(u => ({url:u})).concat(guardian ? [{url:guardian, guardian:true}] : []);
if(!all.length){ console.log("Karlo Core: no cores configured yet (assets/js/core-config.js) — nothing to watch."); process.exit(0); }
const lines = [], problems = [];
for(const c of all){
  try{
    const h = await get(c.url, "/core/health");
    if(h.error) throw new Error(h.error);
    c.up = true; c.node = h.node; c.seq = h.seq; c.accounts = h.accounts;
    if(h.copy){                                  /* the second database (core/backup.mjs): it may be a few minutes behind, not hours */
      const old = Date.now() - (h.copy.at || 0) > 3 * 36e5;
      if(h.copy.err || old) problems.push(`${h.node}: the second database is not keeping up (${h.copy.err || "no fresh copy for 3 hours"}). See docs/RESTORE.md.`);
      else lines.push(`Second database: ${h.copy.seq} of ${h.seq} records, ${h.copy.photos} photos.`);
    }
    if(KEY && !c.guardian){
      const v = await get(c.url, "/core/verify");
      c.chain = v.ok; c.events = v.events;
      if(!v.ok) problems.push(`${c.node}: journal chain broken at record ${v.at}`);
      const s = await get(c.url, "/core/sync", {method:"POST"}).catch(() => null);
      c.peers = s && s.sync ? s.sync.map(x => x.err ? "✗" : "✓").join("") : "";
    }
  }catch(e){ c.up = false; problems.push(`${c.url}: not answering (${e.message})`); }
}
const counts = all.filter(c => c.up && c.events !== undefined).map(c => c.events);
if(counts.length > 1 && Math.max(...counts) !== Math.min(...counts)) lines.push(`ℹ️ Cores differ in the number of records (${counts.join(" / ")}) — normal for a few minutes while they catch up.`);
console.log(`## Karlo Core — ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC\n`);
console.log("| Core | State | Records | Students | Chain | Peers |\n|---|---|---|---|---|---|");
for(const c of all) console.log(`| ${c.node || c.url} ${c.guardian ? "(guardian)" : ""} | ${c.up ? "✅ up" : "❌ down"} | ${c.events ?? c.seq ?? "—"} | ${c.accounts ?? "—"} | ${c.chain === undefined ? "—" : c.chain ? "✅" : "❌"} | ${c.peers || "—"} |`);
if(lines.length) console.log("\n" + lines.join("\n"));
if(problems.length){ console.log("\n### Problems\n" + problems.map(p => "- " + p).join("\n")); process.exit(1); }
console.log("\nAll cores are alive.");
