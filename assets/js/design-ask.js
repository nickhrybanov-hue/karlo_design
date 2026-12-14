/* KDAsk — what the request really asks (owner's brief «Генератор продуманных идей», step 1).
   From any of the 4 languages: the words that matter (filler words dropped), the names that must be kept
   (Porsche 911, Real Madrid, Тампереский собор), the product type, how many ideas, a trademark warning.
   KDAsk.local(r, a) says whether the workshop's own engine really understood EVERY word that matters —
   if not, the AI makes the ideas and nothing is replaced by a «similar» random shape. */
(function(){
"use strict";
const STOP = new Set(("создай создайте создать сделай сделайте сделать придумай придумайте придумать нарисуй хочу хотим нужно нужен нужна нужны надо можно " +
  "пожалуйста мне нам для из в во с со и или на по под к как вид виде форме формы фанеры фанера фанерный фанерная фанерное фанерные фанеровый " +
  "деревянный деревянная деревянное деревянные деревянных дерева дерево совершенно разных разные разный разного разными какой какие какую несколько " +
  "штук штуки вариант варианты вариантов идей идеи идею изделие изделия изделий красивый красивая красивое красивые очень самый самая лучший " +
  "лазер лазерной лазерный резки резка модель модели моделей новый новая новое новые " +
  "створи створіть зроби зробіть придумай придумайте хочу треба потрібно будь ласка з із у та і до фанери фанерний дерев'яний дерев’яний різних різні " +
  "make create design invent draw want need please some for from of with and or in on the a an to as shape shaped plywood wooden wood different " +
  "various few ideas idea items item product products model models laser cut new nice beautiful very " +
  "tee tehdä keksi suunnittele haluan tarvitsen kiitos ja tai jossa kanssa varten vanerista vaneri vanerinen puinen puusta erilaista erilaisia ideaa ideoita malli malleja").split(/\s+/));
const NUMW = {"один":1,"одну":1,"два":2,"две":2,"три":3,"четыре":4,"пять":5,"шесть":6,"семь":7,"восемь":8,"девять":9,"десять":10,
  "один":1,"дві":2,"чотири":4,"п'ять":5,"п’ять":5,"шість":6,"сім":7,"вісім":8,"дев'ять":9,"десять":10,
  "one":1,"two":2,"three":3,"four":4,"five":5,"six":6,"seven":7,"eight":8,"nine":9,"ten":10,
  "yksi":1,"kaksi":2,"kolme":3,"neljä":4,"viisi":5,"kuusi":6,"seitsemän":7,"kahdeksan":8,"yhdeksän":9,"kymmenen":10};
const TYPES = [["3d_puzzle", /пазл|головоломк|puzzle|palapeli|пазл/i], ["key_holder", /ключниц|для ключей|key\s?holder|key\s?rack|avainteline|avainkaappi|ключниц/i],
  ["minibar", /мини.?бар|бар\b|minibar|mini.?bar|baari/i], ["lamp", /ламп|светильник|ночник|led|подсветк|lamp|light|valaisin|yövalo|світильник|нічник/i],
  ["box", /шкатулк|коробк|короб|ларец|box|chest|rasia|laatikko|скриньк|коробк/i], ["organizer", /органайзер|organi[sz]er|järjestelijä|органайзер/i],
  ["sign", /вывеск|табличк|sign\b|plaque|kyltti|вивіск|табличк/i], ["toy", /игрушк|toy|lelu|іграшк/i], ["decor", /декор|украшен|decor|ornament|koriste|прикрас/i],
  ["gift", /подар|gift|lahja|подарун/i]];
/* names that are trademarks (brands, clubs, characters): ideas are for personal use, selling may need a licence */
const BRANDS = /porsche|ferrari|lamborghini|bmw|audi|mercedes|tesla|volvo|toyota|lego|disney|marvel|pokemon|pokémon|pikachu|minecraft|star\s?wars|harry\s?potter|real\s?madrid|barcelona|barça|juventus|manchester|liverpool|chelsea|arsenal|bayern|psg|milan|nhl|nba|nfl|fifa|uefa|nike|adidas|apple|coca.?cola|mickey|mario|sonic|batman|spider.?man|hello\s?kitty|moomin|муми|порше|феррари|ламборгини|реал\s?мадрид|барселон|лего|дисней|марвел|покемон|пикачу|майнкрафт|человек.паук|бэтмен|марио|соник/i;

const lower = s => String(s || "").toLowerCase().replace(/ё/g, "е");
const words = q => String(q || "").replace(/[«»"“”„()[\]{}!?.,;:]+/g, " ").split(/\s+/).filter(Boolean);

function parse(q){
  const ws = words(q), out = {q:String(q || "").trim(), keep:[], type:"", n:0, content:[], ip:false};
  /* how many ideas: «5 подарков», «five cars» (a number glued to a name, like «911», is a name, not a count) */
  ws.forEach((w, i) => { const l = lower(w);
    if(/^\d{1,2}$/.test(l) && +l >= 1 && +l <= 20){ const prev = ws[i - 1] || ""; if(!/[A-Za-z]$/.test(prev) || STOP.has(lower(prev))) { if(!out.n) out.n = Math.min(10, +l); return; } }
    if(NUMW[l] && !out.n) out.n = NUMW[l]; });
  /* names to keep: Latin words in a non-Latin request, models with numbers, capitalised words not at the start */
  const cyr = /[а-яёіїєґ]/i.test(q);
  for(let i = 0; i < ws.length; i++){
    const w = ws[i], l = lower(w);
    const latinName = cyr && /^[A-Za-z][A-Za-z0-9\-']*$/.test(w) && !STOP.has(l);
    const capName = i > 0 && /^[A-ZА-ЯЁІЇЄҐÄÖÅ]/.test(w) && !STOP.has(l) && w.length >= 3 && w !== w.toUpperCase();
    const model = /^\d{3,4}[a-z]?$/i.test(w) && i > 0 && /^[A-Za-zА-Яа-я]/.test(ws[i - 1]);
    if(latinName || capName || model){
      /* glue a run of names: «Real Madrid», «Porsche 911», «Тампереского собора» stays as said */
      let j = i, name = w;
      while(j + 1 < ws.length){ const nx = ws[j + 1], nl = lower(nx);
        if(STOP.has(nl)) break;
        if((cyr && /^[A-Za-z0-9]/.test(nx)) || /^\d{2,4}[a-z]?$/i.test(nx) || (/^[A-ZА-ЯЁ]/.test(nx) && nx !== nx.toUpperCase())) { name += " " + nx; j++; } else break; }
      if(!out.keep.some(k => lower(k) === lower(name))) out.keep.push(name);
      i = j;
    }
  }
  out.keep = out.keep.filter(k => !/^(LED|DIY|3D)$/i.test(k)).slice(0, 5);
  /* «Тампереского собора»: the capitalised adjective needs its noun */
  out.keep = out.keep.map(k => { const i = ws.indexOf(k.split(" ").pop()); const nx = ws[i + 1];
    return /[а-яё]+(ого|его|ой|ий|ый|ая|ое|ых|их)$/i.test(k) && nx && !STOP.has(lower(nx)) && /^[а-яё]/.test(nx) ? k + " " + nx : k; });
  const t = TYPES.find(([, rx]) => rx.test(q)); out.type = t ? t[0] : "";
  out.ip = BRANDS.test(q);
  out.content = ws.map(lower).filter(w => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w) && !NUMW[w]);
  return out;
}

/* the workshop's own engine understood the request only when every word that matters is known:
   a family/object/kind word of its tables, or a shape whose name matches that word well */
async function local(r, a){
  if(!r || !a) return false;
  if(a.keep.length) return false;                        /* a brand, a building, a club: only the AI can design it */
  if(a.n && a.n !== 10) return false;
  if(a.type && !["toy", "decor", "lamp", "box", "gift"].includes(a.type)) return false;
  const rest = (r.rest || []).map(lower).filter(w => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w) && !NUMW[w]);
  if(r.fam === "any" || !r.fam) return false;
  for(const w of rest){
    if(/^(объ[её]м|игрушк|фигурк|гравир|панно|картин|брел|подставк|держател|toy|figur|engrav|panel|wall|stand|holder|lelu|hahmo|kaiver|taulu|teline|іграшк|об.?єм|гравіюв|підставк)/i.test(w)) continue;
    let best = 0;
    try{ const f = window.KDSil ? await KDSil.find(w, 1) : []; best = f.length ? f[0].s : 0; }catch(e){}
    if(best < .9) return false;
  }
  return true;
}
window.KDAsk = {parse, local, STOP};
})();
