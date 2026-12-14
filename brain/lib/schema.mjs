// KARLO BRAIN — knowledge entry schema (shared by Node scripts, the core and the site).
// One entry = one JSON file brain/kb/<category>/<id>.json. Git history of that file = the change log and the way back.

export const CATEGORIES = {
  materials: "Материалы и их свойства",
  processing: "Технологии обработки",
  joints: "Типы соединений",
  elements: "Конструктивные элементы",
  volumes: "Объёмные конструкции",
  mechanisms: "Механизмы",
  motion: "Подвижные системы",
  assembly: "Методы сборки",
  calculations: "Инженерные расчёты",
  geometry: "Геометрические алгоритмы",
  design: "Дизайнерские принципы",
  projects: "Готовые конструктивные проекты",
  failed: "Неудачные эксперименты",
  errors: "Найденные ошибки",
  fixes: "Способы исправления",
  inventions: "Новые изобретения",
  research: "Исследовательские материалы",
};

// The validator's ladder. Never claim more than was done: a program check is SIMULATED, never VERIFIED.
export const STATUS = {
  VERIFIED: "подтверждено испытанием или надёжной документацией",
  SIMULATED: "прошло программную / геометрическую проверку",
  RESEARCHED: "изучено по внешним источникам",
  EXPERIMENTAL: "разработана экспериментальная конструкция",
  HYPOTHESIS: "идея, требует проверки",
  FAILED: "эксперимент выявил ошибку",
};

const req = ["id", "title", "category", "summary", "status", "version", "at", "sources"];
export function check(e) {
  const bad = [];
  for (const k of req) if (e[k] == null || e[k] === "") bad.push("missing " + k);
  if (e.id && !/^[a-z0-9][a-z0-9-]{1,80}$/.test(e.id)) bad.push("id must be kebab-case");
  if (e.category && !CATEGORIES[e.category]) bad.push("unknown category " + e.category);
  if (e.status && !STATUS[e.status]) bad.push("unknown status " + e.status);
  if (!Array.isArray(e.sources) || !e.sources.length) bad.push("no source");
  else for (const s of e.sources) if (!s.ref && !s.url) bad.push("source without ref/url");
  if (e.related && !Array.isArray(e.related)) bad.push("related must be a list");
  return bad;
}

// change an entry: version +1, a history line; a VERIFIED entry is never changed by a machine
export function revise(old, patch, by, note) {
  if (old && old.status === "VERIFIED" && by !== "owner") throw new Error(`${old.id} is VERIFIED: only the owner may change it`);
  const now = new Date().toISOString();
  const e = { ...(old || {}), ...patch, at: (old && old.at) || now, updated: now, version: ((old && old.version) || 0) + 1 };
  e.history = [...((old && old.history) || []), { v: e.version, at: now, by, note }].slice(-30);
  return e;
}
