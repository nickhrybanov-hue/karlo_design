/* Karlo_design — «My workshop» search: «дом», «такси», «plane», «auto», «літак»…
   One line at the top of the studio. The index is built from STM.KINDS (every kind and every variant: type/style/scene)
   with the names from the studio dictionary in all 4 languages + the synonyms below. Tolerant matching: case, ё=е, і/ї/и/ы,
   ä=a, word stems, prefixes and 1–2 typos. A query that names a kind shows all its variants (up to 10 cards with a
   plywood preview drawn in 2D from the real parts); a named variant comes first. Picking a card opens the builder in
   «size only» mode (3 mm plywood, every other option hidden; «All options» shows them). URLs: ?q=дом, #make=car&type=taxi.
   Needs studio.js (window.STUDIO). New kind → nothing to do here except, optionally, synonyms in KSYN / VSYN / STYLE_RX. */
(() => {
"use strict";
if(!window.STUDIO || !window.STM || !document.getElementById("ss")) return;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = KD.esc, LANGS = ["ru", "fi", "uk", "en"], KINDS = STM.KINDS, ST = window.STUDIO;
const calm = () => KD.reduce.matches;

/* ---------- texts (all 4 languages) ---------- */
const TX = {
  en:{ph:"What shall we make? A house, a car, a dinosaur…", lbl:"Search the builders", clr:"Clear", go:"Search", try:"Try:",
    head:"{k}: {n} versions. Pick one — then only the size is left to set.", hv:"Found «{v}» — and the other versions of {k}:",
    all:"all versions", also:"Also found:", none:"Karlo will design «{q}» for you.", near:"Ready to make right now:",
    ord:"Karlo will design it for you: a new kit from 3 mm plywood.", ordb:"Create «{q}»", ordn:"New kit: {q}", back:"Back to results", more:"All options", less:"Size only",
    ply:"Plywood 3 mm", open:"Open: {v} ({k})"},
  fi:{ph:"Mitä tehdään? Talo, auto, dinosaurus…", lbl:"Hae rakentajista", clr:"Tyhjennä", go:"Hae", try:"Kokeile:",
    head:"{k}: {n} versiota. Valitse yksi — sitten säädät vain koon.", hv:"Löytyi «{v}» — ja muut {k}-versiot:",
    all:"kaikki versiot", also:"Löytyi myös:", none:"Karlo suunnittelee «{q}» sinulle.", near:"Valmiina tehtäväksi heti:",
    ord:"Karlo suunnittelee sen sinulle: uusi sarja 3 mm vanerista.", ordb:"Luo «{q}»", ordn:"Uusi sarja: {q}", back:"Takaisin tuloksiin", more:"Kaikki asetukset", less:"Vain koko",
    ply:"Vaneri 3 mm", open:"Avaa: {v} ({k})"},
  ru:{ph:"Что сделаем? Дом, машина, динозавр…", lbl:"Поиск по конструкторам", clr:"Очистить", go:"Найти", try:"Попробуй:",
    head:"{k}: вариантов — {n}. Выбери один — останется задать только размер.", hv:"Нашлось «{v}» — и другие варианты ({k}):",
    all:"все варианты", also:"Ещё нашлось:", none:"Карло спроектирует «{q}» для вас.", near:"Уже сейчас можно сделать:",
    ord:"Карло создаст его для вас: новый набор из фанеры 3 мм.", ordb:"Создать «{q}»", ordn:"Новый набор: {q}", back:"К результатам", more:"Все настройки", less:"Только размер",
    ply:"Фанера 3 мм", open:"Открыть: {v} ({k})"},
  uk:{ph:"Що зробимо? Будинок, машина, динозавр…", lbl:"Пошук у конструкторах", clr:"Очистити", go:"Знайти", try:"Спробуй:",
    head:"{k}: варіантів — {n}. Обери один — залишиться задати тільки розмір.", hv:"Знайшлося «{v}» — та інші варіанти ({k}):",
    all:"усі варіанти", also:"Ще знайшлося:", none:"Карло спроєктує «{q}» для вас.", near:"Вже зараз можна зробити:",
    ord:"Карло створить його для вас: новий набір із фанери 3 мм.", ordb:"Створити «{q}»", ordn:"Новий набір: {q}", back:"До результатів", more:"Усі налаштування", less:"Тільки розмір",
    ply:"Фанера 3 мм", open:"Відкрити: {v} ({k})"}
};
const tx = k => (TX[KD.lang] || TX.en)[k];
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");

/* ---------- synonyms: add words for a new kind here (any language, any case; ё/і/typos are handled) ---------- */
const KSYN = {
  car:["машина", "машинка", "машинки", "авто", "автомобиль", "автомобильчик", "тачка", "грузовик", "car", "cars", "auto", "automobile", "vehicle", "truck",
    "autot", "henkilöauto", "pikkuauto", "автомобіль", "автівка", "машини", "вантажівка"],
  moto:["мотоцикл", "мото", "байк", "мотик", "мопед", "motorcycle", "motorbike", "moto", "moottoripyörä", "moottoripyora", "mopo", "prätkä", "мотоцикли"],
  bike:["велосипед", "велик", "велосипедик", "bicycle", "bike", "cycle", "polkupyörä", "pyörä", "fillari", "велосипеди", "ровер"],
  lamp:["ночник", "ночничок", "светильник", "лампа", "лампочка", "фонарик", "night light", "nightlight", "lamp", "light", "yövalo", "valaisin", "lamppu",
    "нічник", "світильник", "лампа", "лампочка"],
  dino:["динозавр", "дино", "динозаврик", "динозавры", "ящер", "тираннозавр", "тирекс", "dinosaur", "dino", "dinosaurs", "trex", "dinosaurus", "dinot",
    "діно", "динозаври", "ящір"],
  plane:["самолёт", "самолет", "самолётик", "самолетик", "лайнер", "авиа", "plane", "airplane", "aeroplane", "aircraft", "lentokone", "lentsikka", "kone",
    "літак", "літачок", "літаки"],
  tree:["ёлка", "елка", "ёлочка", "елочка", "новогодняя", "новый год", "рождество", "рождественская", "christmas tree", "christmas", "xmas", "tree", "fir",
    "joulukuusi", "kuusi", "joulu", "ялинка", "ялиночка", "новорічна", "різдво", "новий рік"],
  house:["дом", "домик", "домишко", "дома", "house", "houses", "home", "cottage", "talo", "talot", "mökki", "koti", "будинок", "будиночок", "хата", "хатинка", "дім"]
};
const VSYN = {
  "car.fire":["пожарка", "пожарная машина", "fire engine", "firetruck", "paloauto", "пожежна машина"],
  "car.police":["полицейская", "police car", "poliisiauto", "поліцейська"],
  "car.ambulance":["скорая помощь", "ambulance", "ambulanssi", "швидка допомога"],
  "car.bus":["bus", "bussi", "linja-auto", "автобус"],
  "car.taxi":["такси", "taxi", "cab", "taksi", "таксі"],
  "car.jeep":["внедорожник", "suv", "offroad", "maastoauto", "позашляховик"],
  "car.pickup":["pickup", "пикап", "пікап"],
  "car.dump":["самосвал", "dump truck", "tipper", "kippiauto", "kuorma-auto", "самоскид"],
  "car.tractor":["трактор", "tractor", "traktori"],
  "car.race":["гоночная", "гонка", "болид", "формула", "racing", "race car", "kilpa-auto", "гоночна", "перегони"],
  "moto.sport":["спортбайк", "sportbike"], "moto.scooter":["мопед", "skootteri"], "moto.cross":["мотокросс", "dirt bike", "motocross", "мотокрос"],
  "moto.sidecar":["коляска", "коляской", "коляскою"],
  "bike.balance":["беговел", "runbike", "potkupyörä", "біговел"], "bike.trike":["трехколесный", "tricycle", "kolmipyörä", "триколісний"],
  "bike.mtb":["горный", "маунтинбайк", "mountain bike", "maastopyörä"], "bike.road":["шоссейный", "road bike", "maantiepyörä"],
  "dino.rex":["тирекс", "ти-рекс", "тираннозавр", "t-rex", "trex", "tyrannosaurus", "тиранозавр"],
  "dino.ptero":["птерозавр", "летающий", "pterosaur"], "dino.brachio":["длинношеий", "longneck"], "dino.diplo":["длинношеий", "longneck"],
  "plane.heli":["вертолет", "вертолётик", "helicopter", "chopper", "helikopteri", "гелікоптер", "вертоліт"],
  "plane.jet":["реактивный", "jet"], "plane.liner":["пассажирский", "airliner", "passenger", "matkustajakone", "пасажирський"],
  "plane.fighter":["истребитель", "военный", "fighter", "hävittäjä", "винищувач"], "plane.sea":["гидросамолет", "гідролітак"], "plane.bi":["кукурузник", "биплан"],
  "lamp.space":["ракета", "звезды", "планеты", "rocket", "planets", "raketti", "ракета", "зірки"], "lamp.sea":["океан", "корабль", "кит", "ocean", "ship", "valtameri", "корабель"],
  "lamp.castle":["принцесса", "рыцарь", "princess", "knight", "prinsessa", "принцеса"], "lamp.farm":["деревня", "village", "kylä", "село"],
  "lamp.winter":["снег", "snow", "lumi", "сніг"], "lamp.safari":["африка", "жираф", "слон", "лев", "africa", "giraffe", "elephant", "afrikka", "африка"],
  "lamp.forest":["лиса", "деревья", "fox", "trees", "kettu", "ліс"],
  "tree.snow":["снег", "snow", "lumi"], "tree.deer":["олень", "санта", "reindeer", "santa", "poro", "олень"], "tree.stars":["звезда", "star", "tähti", "зірка"]
};
/* house styles: whatever ids the house kit uses, these words find them */
const STYLE_RX = [
  [/scand|nord/, "скандинавский скандинавия нордический scandinavian nordic skandinaavinen pohjoismainen скандинавський"],
  [/euro/, "европейский европа european europe eurooppalainen європейський"],
  [/fairy|tale|skaz/, "сказочный сказка fairy tale satu казковий казка"],
  [/log|izb|cabin|hut|izba/, "изба избушка сруб бревенчатый log cabin hirsitalo хата зруб"],
  [/modern|cube|hitech/, "современный модерн modern moderni сучасний"],
  [/castle|tower/, "замок башня castle tower linna torni"],
  [/chalet|alp/, "шале альпийский chalet alpine alppi"],
  [/japan|pagoda/, "японский пагода japanese japanilainen японський"],
  [/barn|farm/, "амбар ферма barn farm maatila ферма"],
  [/tudor|engl|brit/, "английский english englantilainen англійський"],
  [/dutch|holl|amst|canal/, "голландский амстердам dutch hollantilainen голландський"],
  [/victor/, "викторианский victorian viktoriaaninen вікторіанський"],
  [/finn|suomi/, "финский finnish suomalainen фінський"],
  [/mill/, "мельница windmill mylly млин"], [/light|mayak|beacon/, "маяк lighthouse majakka"],
  [/church|chapel/, "церковь church kirkko церква"], [/tree/, "на дереве treehouse puumaja на дереві"],
  [/ginger/, "пряничный gingerbread piparkakku пряниковий"], [/igloo/, "иглу igloo"]
];

/* ---------- normalising and matching ---------- */
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[ыі]/g, "и").replace(/[єэ]/g, "е").replace(/ґ/g, "г").replace(/[ъь'’ʼ`]/g, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = s => norm(s).split(" ").filter(w => w.length >= 2);
/* optimal string alignment distance, stops past `max` */
function osa(a, b, max){
  if(Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({length:b.length + 1}, (_, j) => j);
  for(let i = 1; i <= a.length; i++){
    const c = [i]; let lo = i;
    for(let j = 1; j <= b.length; j++){
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if(p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c.push(v); lo = Math.min(lo, v);
    }
    if(lo > max) return max + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}
function wscore(tok, w){
  if(tok === w) return 1;
  const lt = tok.length, lw = w.length;
  if(lt >= 2 && w.startsWith(tok)) return lt >= 3 ? .9 : .75;              /* typing: «ма» → машина */
  if(lw >= 3 && tok.startsWith(w) && lt - lw <= 3) return .85;            /* endings: дома, машину, autoa */
  let cp = 0; while(cp < lt && cp < lw && tok[cp] === w[cp]) cp++;
  if(cp >= 4 && cp >= Math.min(lt, lw) - 2) return .8;                    /* stems: самолеты / самолет */
  if(lt >= 4){
    const d = osa(tok, w, 2);
    if(d <= 1) return .7;
    if(d === 2 && lt >= 7) return .55;
    if(lw > lt && lt >= 5 && osa(tok, w.slice(0, lt), 1) <= 1) return .6;  /* a typo while typing */
  }
  return 0;
}
const best = (tok, ws) => { let b = 0; for(const w of ws){ const s = wscore(tok, w); if(s > b){ b = s; if(b === 1) break; } } return b; };

/* ---------- the index ---------- */
const OPT = ST.OPT || {}, D = ST.D || {};
const dict = (l, k) => (D[l] && D[l][k]) || (D.en && D.en[k]) || "";
const vField = k => ["type", "style", "scene"].find(f => Array.isArray(KINDS[k][f]) && KINDS[k][f].length > 1)
  || Object.keys(KINDS[k]).find(f => typeof KINDS[k][f][0] !== "number" && KINDS[k][f].length > 1 && !["wood", "wheel", "light", "ply"].includes(f));
const vKey = (k, v) => (OPT[vField(k)] || vField(k) + "_") + v;
const kName = (k, l) => dict(l || KD.lang, "k_" + k) || KD.t("k_" + k) || k;
const vName = (k, v, l) => dict(l || KD.lang, vKey(k, v)) || v;
let IDX = null;
function index(){
  const out = [];
  for(const k of Object.keys(KINDS)){
    const kw = new Set();
    LANGS.forEach(l => words(kName(k, l)).forEach(w => kw.add(w)));
    (KSYN[k] || []).forEach(s => words(s).forEach(w => kw.add(w)));
    words(k).forEach(w => kw.add(w));
    const f = vField(k), vars = f ? KINDS[k][f] : [];
    out.push({k, f, vars, ws:[...kw], v:vars.map(v => {
      const s = new Set();
      LANGS.forEach(l => words(vName(k, v, l)).forEach(w => s.add(w)));
      (VSYN[k + "." + v] || []).forEach(x => words(x).forEach(w => s.add(w)));
      if(k === "house") STYLE_RX.forEach(([rx, list]) => { if(rx.test(v)) words(list).forEach(w => s.add(w)); });
      words(v).forEach(w => s.add(w));
      return {v, ws:[...s]};
    })});
  }
  return out;
}
/* → {main:{k, f, cards:[{v, s}]}, also:[{k, v}], sugg:[…]} or null */
function search(q){
  IDX = IDX || index();
  const toks = words(q); if(!toks.length) return null;
  const R = IDX.map(e => {
    const kt = toks.map(t => best(t, e.ws)), ks = kt.reduce((a, b) => a + (b >= .55 ? b : 0), 0);
    const vs = e.v.map((x, i) => {
      const s = toks.reduce((a, t, j) => { const b = best(t, x.ws); return a + (b >= .55 && b > kt[j] ? b : 0); }, 0);
      return {v:x.v, s, i};
    });
    const vb = Math.max(0, ...vs.map(x => x.s));
    return {e, ks, vs, total:ks + vb};
  }).filter(r => r.total > 0).sort((a, b) => b.total - a.total || b.ks - a.ks);
  if(!R.length) return {q, none:true, toks};
  const m = R[0];
  const cards = m.vs.slice().sort((a, b) => b.s - a.s || a.i - b.i).slice(0, 10);
  const also = [];
  R.slice(1).forEach(r => r.vs.filter(x => x.s >= .7).sort((a, b) => b.s - a.s).forEach(x => also.push({k:r.e.k, f:r.e.f, v:x.v, s:x.s})));
  R.slice(1).filter(r => r.ks >= .7 && !also.some(a => a.k === r.e.k)).forEach(r => also.push({k:r.e.k, s:r.ks}));
  const sugg = [];
  R.slice(0, 3).forEach(r => {
    if(r.ks > 0) sugg.push({k:r.e.k, s:r.ks + .01});
    r.vs.filter(x => x.s > 0).forEach(x => sugg.push({k:r.e.k, f:r.e.f, v:x.v, s:x.s}));
  });
  sugg.sort((a, b) => b.s - a.s);
  if(!sugg.some(x => !x.v && x.k === m.e.k)) sugg.push({k:m.e.k, s:0});
  return {q, toks, main:{k:m.e.k, f:m.e.f, named:m.ks > 0, cards, hit:cards[0] && cards[0].s > 0 ? cards[0].v : ""}, also:also.slice(0, 5), sugg:sugg.slice(0, 7)};
}
/* «nothing found»: the kinds whose names look closest (letter pairs in common) */
function closest(toks){
  const big = s => { const o = new Set(); for(let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
  const dice = (a, b) => { const A = big(a), B = big(b); let n = 0; A.forEach(x => B.has(x) && n++); return A.size + B.size ? 2 * n / (A.size + B.size) : 0; };
  IDX = IDX || index();
  return IDX.map(e => ({k:e.k, s:Math.max(0, ...toks.map(t => Math.max(0, ...e.ws.map(w => dice(t, w)))))}))
    .sort((a, b) => b.s - a.s).slice(0, 4).map(x => x.k);
}

/* ---------- 2D plywood preview from the real parts (no WebGL: the 3D view stays the only canvas) ---------- */
const C = (() => { const c = [1.3, .62, 1.75], l = Math.hypot(...c); return c.map(x => x / l); })();
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const RIGHT = nrm(cross(C.map(x => -x), [0, 1, 0])), UP = cross(RIGHT, C.map(x => -x));
const LIGHT = nrm([1.1, 2.4, 1.5]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function rotM(r, order){
  let M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  if(!r) return M;
  const mul = (A, B) => A.map((row, i) => [0, 1, 2].map(j => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));
  for(const ax of (order || "XYZ")){
    const a = r["XYZ".indexOf(ax)] || 0, c = Math.cos(a), s = Math.sin(a);
    M = mul(M, ax === "X" ? [[1, 0, 0], [0, c, -s], [0, s, c]] : ax === "Y" ? [[c, 0, s], [0, 1, 0], [-s, 0, c]] : [[c, -s, 0], [s, c, 0], [0, 0, 1]]);
  }
  return M;
}
const WOOD = {birch:[228, 198, 152], walnut:[132, 88, 56], glow:[255, 222, 160]};
function draw(model, look, W, H){
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const parts = model.parts.map(p => {
    const M = rotM(p.rot, p.rotOrder), o = p.pos || [0, 0, 0];
    const tf = (x, y, z) => [M[0][0] * x + M[0][1] * y + M[0][2] * z + o[0], M[1][0] * x + M[1][1] * y + M[1][2] * z + o[1], M[2][0] * x + M[2][1] * y + M[2][2] * z + o[2]];
    const n = [M[0][2], M[1][2], M[2][2]], t = p.t || 3;
    const face = z => [p.outer, ...(p.holes || [])].map(r => r.map(([x, y]) => tf(x, y, z)));
    const f0 = face(0), f1 = face(t);
    let dep = 0; f1[0].forEach(q => dep += dot(q, C)); dep /= f1[0].length || 1;
    const front = dot(n, C) >= 0;
    const kind = p.mat === "glow" ? "glow" : p.mat === "wheel" ? look.wheel || "walnut" : p.mat === "wood2" ? (look.wood === "birch" ? "walnut" : "birch") : look.wood || "birch";
    return {back:front ? f0 : f1, top:front ? f1 : f0, dep, lit:.52 + .55 * Math.abs(dot(n, LIGHT)), col:WOOD[kind] || WOOD.birch};
  }).sort((a, b) => a.dep - b.dep);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const pr = q => [dot(q, RIGHT), dot(q, UP)];
  parts.forEach(p => p.top[0].forEach(q => { const [x, y] = pr(q); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
  const s = Math.min(W * .84 / (x1 - x0 || 1), H * .78 / (y1 - y0 || 1)), ox = W / 2 - (x0 + x1) / 2 * s, oy = H * .52 + (y0 + y1) / 2 * s;
  const bg = g.createRadialGradient(W / 2, H * .45, H * .1, W / 2, H * .5, W * .7);
  bg.addColorStop(0, "#2a2018"); bg.addColorStop(1, "#140f0b"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const sh = g.createRadialGradient(W / 2, oy - y0 * s, 2, W / 2, oy - y0 * s, (x1 - x0) * s * .55);
  sh.addColorStop(0, "rgba(0,0,0,.55)"); sh.addColorStop(1, "rgba(0,0,0,0)");
  g.save(); g.translate(0, oy - y0 * s); g.scale(1, .18); g.fillStyle = sh; g.beginPath(); g.arc(W / 2, 0, (x1 - x0) * s * .6, 0, 7); g.fill(); g.restore();
  const path = rings => { g.beginPath(); rings.forEach(r => r.forEach((q, i) => { const [x, y] = pr(q); g[i ? "lineTo" : "moveTo"](ox + x * s, oy - y * s); })); };
  g.lineJoin = "round";
  parts.forEach(p => {
    path(p.back); g.fillStyle = "#4a2c18"; g.fill("evenodd");
    path(p.top); const [r, gg, b] = p.col.map(c => Math.min(255, Math.round(c * p.lit)));
    g.fillStyle = `rgb(${r},${gg},${b})`; g.fill("evenodd");
    g.strokeStyle = "rgba(70,40,20,.55)"; g.lineWidth = .8; g.stroke();
  });
  return cv;
}
const thumbs = new Map(), queue = [];
let busy = false;
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, {timeout:200}) : f => setTimeout(f, 30);
function paint(host, src){
  const c = document.createElement("canvas"); c.width = src.width; c.height = src.height;
  c.getContext("2d").drawImage(src, 0, 0); host.appendChild(c); host.classList.add("on");
}
function pump(){
  if(busy || !queue.length) return;
  busy = true;
  idle(() => {
    const j = queue.shift();
    try{
      let cv = thumbs.get(j.key);
      if(!cv){
        const p = Object.assign(STM.defaults(j.k), j.f ? {[j.f]:j.v} : {}, {lang:"en"});
        cv = draw(STM.build(j.k, p), {wood:p.wood, wheel:p.wheel}, 360, 270); thumbs.set(j.key, cv);
      }
      $$(`[data-th="${CSS.escape(j.key)}"]`).forEach(h => { if(!h.querySelector("canvas")) paint(h, cv); });
    }catch(e){ $$(`[data-th="${CSS.escape(j.key)}"]`).forEach(h => h.classList.add("fail")); }
    busy = false; pump();
  });
}
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
  if(!e.isIntersecting) return; io.unobserve(e.target); want(e.target);
}), {rootMargin:"200px 0px"}) : null;
function want(h){
  const key = h.dataset.th, c = thumbs.get(key);
  if(c){ if(!h.querySelector("canvas")) paint(h, c); return; }
  if(!queue.some(j => j.key === key)){ const [k, v] = key.split("."); queue.push({key, k, v, f:v ? vField(k) : ""}); }
  pump();
}

/* ---------- the UI ---------- */
const box = $("#ss");
box.innerHTML = `<form class="ss-f" role="search" novalidate>
  <label class="ss-l" for="ssQ"></label>
  <div class="ss-box"><svg class="ss-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>
    <input id="ssQ" type="search" name="q" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ssList" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" maxlength="60">
    <button type="button" class="ss-x" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <ul class="ss-list" id="ssList" role="listbox" hidden></ul></form>
  <div class="ss-try"></div><div class="ss-res" id="ssRes" aria-live="polite"></div>`;
const inp = $("#ssQ"), list = $("#ssList"), res = $("#ssRes"), xb = $(".ss-x", box), make = $("#make");
const bar = document.createElement("div"); bar.className = "ss-bar"; bar.hidden = true;
bar.innerHTML = `<button type="button" class="lnk ss-back"><span aria-hidden="true">←</span> <span></span></button><b class="ss-what"></b><span class="ss-ply"></span><button type="button" class="lnk ss-all" aria-pressed="false"></button>`;
$("#stBuilder").before(bar);

let cur = null, sel = -1, opened = null, pushed = false;
function cardsHtml(r){
  const m = r.main;
  const items = m.f ? m.cards : [{v:"", s:0}];
  return `<ul class="ss-grid">${items.map((c, i) => {
    const key = m.k + (c.v ? "." + c.v : ""), nm = c.v ? vName(m.k, c.v) : kName(m.k);
    return `<li style="--i:${i}"><button type="button" class="ss-card${c.s > 0 ? " hit" : ""}" data-k="${esc(m.k)}" data-v="${esc(c.v)}" aria-label="${esc(fill(tx("open"), {v:nm, k:kName(m.k)}))}">
      <span class="ss-th" data-th="${esc(key)}"></span><b>${esc(nm)}</b><small>${esc(kName(m.k))}</small></button></li>`;
  }).join("")}</ul>`;
}
function render(){
  const q = inp.value.trim();
  xb.hidden = !q;
  box.classList.toggle("has", norm(q).length >= 2);
  if(norm(q).length < 2){ res.innerHTML = ""; cur = null; return; }
  const r = cur = search(q);
  if(r.none){
    res.innerHTML = `<div class="ss-none"><p class="ss-h"><b>${esc(fill(tx("none"), {q}))}</b> ${esc(tx("near"))}</p>
      <div class="ss-chips">${closest(r.toks).map(k => `<button type="button" class="ss-chip" data-q="${esc(kName(k))}">${esc(kName(k))}</button>`).join("")}</div>
      <p class="ss-ord">${esc(tx("ord"))} <button type="button" class="btn pri" data-order="studio-search" data-svc="${esc(q)}" data-svcl="${esc(fill(tx("ordn"), {q}))}">${esc(fill(tx("ordb"), {q}))}</button></p></div>`;
    return;
  }
  const m = r.main, n = m.f ? m.cards.length : 1;
  res.innerHTML = `<p class="ss-h">${esc(m.hit ? fill(tx("hv"), {v:vName(m.k, m.hit), k:kName(m.k)}) : fill(tx("head"), {k:kName(m.k), n}))}</p>${cardsHtml(r)}`
    + (r.also.length ? `<p class="ss-also"><span>${esc(tx("also"))}</span>${r.also.map(a => `<button type="button" class="ss-chip" data-k="${esc(a.k)}" data-v="${esc(a.v || "")}">${esc(a.v ? vName(a.k, a.v) + " · " + kName(a.k) : kName(a.k))}</button>`).join("")}</p>` : "");
  $$("[data-th]", res).forEach(h => { if(thumbs.has(h.dataset.th) || !io) want(h); else io.observe(h); });
  if(!calm()){ res.classList.remove("in"); void res.offsetWidth; res.classList.add("in"); }
}
function suggest(){
  const r = cur;
  if(!r || r.none || document.activeElement !== inp){ list.innerHTML = ""; list.hidden = true; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); return; }
  sel = -1;
  list.innerHTML = r.sugg.map((x, i) => `<li role="option" id="ssO${i}" aria-selected="false" data-k="${esc(x.k)}" data-v="${esc(x.v || "")}" data-kind="${x.v ? "" : "1"}">
    <b>${esc(x.v ? vName(x.k, x.v) : kName(x.k))}</b><small>${esc(x.v ? kName(x.k) : tx("all"))}</small></li>`).join("");
  list.hidden = false; inp.setAttribute("aria-expanded", "true");
}
function hideList(){ list.hidden = true; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); sel = -1; }
function setUrl(hash, push){
  const u = new URL(location.href), q = inp.value.trim();
  if(q) u.searchParams.set("q", q); else u.searchParams.delete("q");
  u.hash = hash || "";
  if(u.href === location.href) return;
  history[push ? "pushState" : "replaceState"](history.state, "", u);
}
let deb = 0;
inp.addEventListener("input", () => {
  clearTimeout(deb);
  deb = setTimeout(() => { render(); suggest(); setUrl(""); }, 140);
});
inp.addEventListener("focus", () => { if(cur) suggest(); });
inp.addEventListener("blur", () => setTimeout(hideList, 160));
inp.addEventListener("keydown", e => {
  const opts = $$("[role=option]", list);
  if(e.key === "ArrowDown" || e.key === "ArrowUp"){
    if(list.hidden || !opts.length) return;
    e.preventDefault(); const n = opts.length;
    sel = e.key === "ArrowDown" ? (sel + 1 >= n ? -1 : sel + 1) : (sel - 1 < -1 ? n - 1 : sel - 1);
    opts.forEach((o, i) => o.setAttribute("aria-selected", i === sel));
    if(sel >= 0) inp.setAttribute("aria-activedescendant", opts[sel].id); else inp.removeAttribute("aria-activedescendant");
  }else if(e.key === "Escape"){ if(!list.hidden){ e.preventDefault(); hideList(); } }
  else if(e.key === "Enter"){
    e.preventDefault(); clearTimeout(deb);
    if(sel >= 0 && opts[sel]){ choose(opts[sel]); return; }
    render(); hideList(); setUrl(""); inp.blur();
    const c = $(".ss-card", res); if(c && !calm()) res.scrollIntoView({behavior:"smooth", block:"nearest"});
  }
});
function choose(o){
  hideList();
  if(o.dataset.kind){ inp.value = kName(o.dataset.k); render(); setUrl(""); inp.blur(); return; }
  open(o.dataset.k, o.dataset.v, true);
}
list.addEventListener("pointerdown", e => e.preventDefault());   /* keep the focus in the field until the click */
list.addEventListener("click", e => { const o = e.target.closest("[role=option]"); if(o) choose(o); });
xb.addEventListener("click", () => { inp.value = ""; render(); hideList(); setUrl(""); inp.focus(); });
$(".ss-f", box).addEventListener("submit", e => e.preventDefault());
box.addEventListener("click", e => {
  const c = e.target.closest(".ss-card, .ss-chip[data-k]"), q = e.target.closest("[data-q]");
  if(c){ open(c.dataset.k, c.dataset.v, true); return; }
  if(q){ inp.value = q.dataset.q; render(); setUrl(""); if(!calm()) res.scrollIntoView({behavior:"smooth", block:"nearest"}); }
  if(e.target.closest("[data-order]")){   /* the request window opens (site.js); the query becomes its description */
    const v = inp.value.trim();
    setTimeout(() => { const d = $("#rq [name=desc]"); if(d && !d.value) d.value = v; }, 60);
  }
});

/* ---------- size-only builder ---------- */
function mode(on){
  make.classList.toggle("ss-so", on);
  bar.hidden = !opened;
  $(".ss-all", bar).setAttribute("aria-pressed", String(!on));
  texts();
}
function open(k, v, push){
  if(!KINDS[k]) return;
  const f = v ? vField(k) : "";
  ST.open(k, f ? {[f]:v} : {});
  opened = {k, v};
  make.dataset.sk = ST.sizeKey(k) || "";
  mode(true);
  if(push){ setUrl("make=" + encodeURIComponent(k) + (f ? "&" + f + "=" + encodeURIComponent(v) : ""), true); pushed = true; }
  bar.scrollIntoView({behavior:calm() ? "auto" : "smooth"});
}
function leave(){ opened = null; mode(false); }
$(".ss-all", bar).addEventListener("click", () => mode(!make.classList.contains("ss-so")));
$(".ss-back", bar).addEventListener("click", () => {
  if(pushed && /make=/.test(location.hash)){ history.back(); return; }
  box.scrollIntoView({behavior:calm() ? "auto" : "smooth"}); inp.focus({preventScroll:true});
});
/* choosing a kind on the tabs or opening a saved work is the full builder again */
document.addEventListener("click", e => { if(opened && e.target.closest(".st-tab, #stWorks [data-open]")) leave(); }, true);

function texts(){
  inp.placeholder = tx("ph"); $(".ss-l", box).textContent = tx("lbl"); xb.setAttribute("aria-label", tx("clr"));
  const ks = Object.keys(KINDS);
  $(".ss-try", box).innerHTML = `<span>${esc(tx("try"))}</span>` + ks.map(k => `<button type="button" class="ss-chip" data-q="${esc(kName(k))}">${esc(kName(k))}</button>`).join("");
  $(".ss-back span:last-child", bar).textContent = tx("back");
  $(".ss-ply", bar).textContent = tx("ply");
  $(".ss-all", bar).textContent = make.classList.contains("ss-so") ? tx("more") : tx("less");
  $(".ss-what", bar).textContent = opened ? (opened.v ? vName(opened.k, opened.v) + " · " : "") + kName(opened.k) : "";
}

/* ---------- URLs: ?q=дом, #make=house&style=scandi; back returns to the results ---------- */
function fromUrl(first){
  const u = new URL(location.href), q = u.searchParams.get("q") || "";
  if(q !== inp.value){ inp.value = q; render(); }
  const h = new URLSearchParams(location.hash.slice(1)), k = h.get("make");
  if(k && KINDS[k]){
    const f = vField(k), v = f && h.get(f);
    if(v && KINDS[k][f].includes(v)){ if(!opened || opened.k !== k || opened.v !== v) open(k, v, false); else bar.scrollIntoView(); }
    else if(ST.kind !== k) ST.open(k, {});   /* a kind the studio's own start does not know yet */
    if(first) requestAnimationFrame(() => (opened ? bar : make).scrollIntoView());
  }else if(!first){
    (q ? box : $("#top")).scrollIntoView({behavior:calm() ? "auto" : "smooth"});
  }
}
window.addEventListener("popstate", () => fromUrl(false));
KD.onLang(() => { texts(); if(cur) render(); });
texts(); fromUrl(true);
})();
