// KARLO BRAIN — the file store (Node). Entries live in brain/kb/<category>/<id>.json; the repo is the durable memory.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { check, revise } from "./schema.mjs";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const KB = join(ROOT, "kb");
const fileOf = e => join(KB, e.category, e.id + ".json");

export function all(dir = KB) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const c of readdirSync(dir, { withFileTypes: true })) if (c.isDirectory())
    for (const f of readdirSync(join(dir, c.name))) if (f.endsWith(".json")) out.push(JSON.parse(readFileSync(join(dir, c.name, f), "utf8")));
  return out.sort((a, b) => a.id.localeCompare(b.id));
}
export const get = (id, list = all()) => list.find(e => e.id === id) || null;

// write one entry (validated). Same content → no new version (so re-imports do not bump history).
export function put(entry, by, note, list = all()) {
  const old = get(entry.id, list);
  const strip = e => { const { version, history, at, updated, ...rest } = e || {}; return JSON.stringify(rest); };
  if (old && strip({ ...old, ...entry }) === strip(old)) return { entry: old, changed: false };
  const e = revise(old, entry, by, note);
  const bad = check(e); if (bad.length) throw new Error(`${entry.id}: ${bad.join(", ")}`);
  if (old && old.category !== e.category) throw new Error(`${e.id}: category cannot change (${old.category} → ${e.category})`);
  mkdirSync(dirname(fileOf(e)), { recursive: true });
  writeFileSync(fileOf(e), JSON.stringify(e, null, 1) + "\n");
  return { entry: e, changed: true };
}

// the research journal: one line per action (append-only text file, also in git)
export function journal(line) {
  const f = join(ROOT, "journal.ndjson");
  writeFileSync(f, JSON.stringify({ at: new Date().toISOString(), ...line }) + "\n", { flag: "a" });
}
