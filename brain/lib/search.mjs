// KARLO BRAIN — search by meaning that works with no network: BM25 over stemmed words + a bilingual
// synonym table (ru/uk/fi/en → one concept). Online, the core can add embedding search (bge-m3) on top.
// Works in Node and in the browser (no dependencies).

// concept groups: any word of a group finds the others (паз = slot = uraa…)
const GROUPS = [
  ["паз", "пазы", "прорезь", "slot", "slots", "uura", "паз"],
  ["шип", "шипы", "tab", "tabs", "tenon", "finger", "пальц", "палец", "tappi"],
  ["соединен", "соединение", "соединения", "joint", "joints", "joinery", "liitos", "з'єднання", "зєднан"],
  ["гибк", "гибка", "изгиб", "kerf", "living", "hinge", "bending", "bend", "taivutus", "гнучк"],
  ["петл", "петля", "hinge", "hinges", "сарнир", "шарнир", "sarana"],
  ["клей", "glue", "glued", "liima", "без клея"],
  ["клин", "wedge", "wedges", "kiila"],
  ["защелк", "защёлк", "snap", "clip", "napsautus"],
  ["вал", "ось", "axle", "shaft", "akseli", "вісь"],
  ["шестерн", "gear", "gears", "hammaspyörä", "шестерн"],
  ["механизм", "mechanism", "mechanisms", "mekanismi", "кулачок", "cam", "crank", "кривошип"],
  ["колес", "колёса", "wheel", "wheels", "pyörä", "колес"],
  ["слой", "слои", "layer", "layers", "kerros", "шар"],
  ["зубочистк", "toothpick", "dowel", "нагел", "hammastikku"],
  ["фанер", "plywood", "vaneri", "фанера", "berch", "birch", "берез", "берёз", "koivu"],
  ["лазер", "laser", "лазерн", "резк", "cutting", "cut", "leikkaus"],
  ["гравир", "engrave", "engraving", "kaiverrus", "гравіюв"],
  ["kerf", "рез", "ширин", "beam", "керф"],
  ["посадк", "fit", "fits", "натяг", "press", "interference", "зазор", "gap", "clearance", "sovite"],
  ["калибр", "calibration", "calibrate", "coupon", "гребенк", "гребёнк", "comb", "kalibrointi"],
  ["объем", "объём", "volume", "3d", "объемн", "объёмн", "tilavuus", "об'єм"],
  ["каркас", "frame", "skeleton", "runko", "рам"],
  ["ребр", "рёбр", "ribs", "rib", "sliceform", "ripa"],
  ["сегмент", "segment", "segments", "кольц", "ring"],
  ["светильник", "ночник", "lamp", "lantern", "light", "lamppu", "фонар", "нічник"],
  ["ошибк", "error", "errors", "mistake", "проблем", "virhe", "помилк"],
  ["исправлен", "fix", "fixes", "correction", "korjaus"],
  ["пружин", "spring", "гармошк", "accordion", "jousi"],
  ["dxf", "svg", "чертеж", "чертёж", "drawing", "export", "экспорт"],
  ["раскро", "nesting", "лист", "sheet", "levy"],
  ["безопасн", "safety", "turvallisuus", "безпек"],
  ["дизайн", "design", "стиль", "style", "muotoilu"],
  ["сборк", "assembly", "assemble", "kokoonpano", "збірк"],
  ["материал", "material", "materials", "materiaali"],
  ["пазл", "puzzle", "jigsaw", "palapeli"],
];
// light stemming: Russian/Ukrainian endings, English plurals; Finnish words are matched by their start
const CYR_END = /(иями|ями|ами|ого|ему|ому|ыми|ими|ией|ией|ая|яя|ое|ее|ые|ие|ый|ий|ой|ей|ом|ем|ам|ям|ах|ях|ою|ею|ов|ев|ам|ия|ья|ие|ье|ю|я|ы|и|а|о|е|у|ь|й)$/;
export function stem(w) {
  w = w.toLowerCase().replace(/ё/g, "е");
  if (/[а-яіїєґ]/.test(w)) return w.length > 4 ? w.replace(CYR_END, "") : w;
  if (w.length > 4) w = w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "");
  return w;
}
const CANON = new Map();
GROUPS.forEach((g, i) => g.forEach(w => CANON.set(stem(w), "§" + i)));
export const tokens = s => String(s || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1).map(stem);
// a word's concept: exact stem, or a group word that starts it (гибкая → гибк)
function concept(t) {
  if (CANON.has(t)) return CANON.get(t);
  for (const [k, v] of CANON) if (k.length >= 3 && t.startsWith(k)) return v;
  return null;
}
const terms = s => { const out = []; for (const t of tokens(s)) { out.push(t); const c = concept(t); if (c) out.push(c); } return out; };

const textOf = e => [e.title, e.title_en, e.summary, e.principle, e.use, (e.tags || []).join(" "), e.category, typeof e.params === "object" ? JSON.stringify(e.params) : ""].join(" ");

// build a compact index (stored as brain/index.json for the site)
export function buildIndex(entries) {
  const docs = entries.map(e => { const tf = {}; for (const t of terms(textOf(e))) tf[t] = (tf[t] || 0) + 1; return { id: e.id, tf, len: Object.values(tf).reduce((a, b) => a + b, 0) }; });
  const df = {}; docs.forEach(d => Object.keys(d.tf).forEach(t => { df[t] = (df[t] || 0) + 1; }));
  const avg = docs.reduce((a, d) => a + d.len, 0) / Math.max(1, docs.length);
  return { n: docs.length, avg, df, docs };
}
export function search(index, q, { limit = 10, filter } = {}) {
  const qt = [...new Set(terms(q))], k1 = 1.4, b = .75, out = [];
  for (const d of index.docs) {
    if (filter && !filter(d.id)) continue;
    let s = 0;
    for (const t of qt) { const f = d.tf[t]; if (!f) continue; const idf = Math.log(1 + (index.n - index.df[t] + .5) / (index.df[t] + .5)); s += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * d.len / index.avg)) * (t[0] === "§" ? .8 : 1); }
    if (s > 0) out.push({ id: d.id, score: Math.round(s * 100) / 100 });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
