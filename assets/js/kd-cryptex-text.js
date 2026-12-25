/* The cryptex (kd-cryptex.js): all texts in 4 languages and ten versions for the design search. Loaded right after kd-cryptex.js.
   Other builders have styles of the same words (pirate ship, space shooter): here they are ty_cryptex_<value> (studio.js, oKey). STM.TEXTLEN.cryptex = the code word: 3 to 7 letters or digits (studio.js). */
(function(root){
"use strict";
const STM = root.STM; if(!STM || !STM.KINDS || !STM.KINDS.cryptex) return;
root.STUDIO_OPT = Object.assign(root.STUDIO_OPT || {}, {csym:"cxn_", crim:"cxr_", cgrip:"cxg_", cart:"cxa_", cstand:"cxs_"});
STM.TEXTLEN = Object.assign(STM.TEXTLEN || {}, {cryptex:[3, 7]});
const DICT = {
  en:{k_cryptex:"Cryptex", k_cryptex_d:"A safe for a note: it opens only with your secret word", o_cryptex_type:"Style", o_cryptex_text:"Secret word (3–7 letters)", o_cryptex_text_ph:"KARLO", o_cryptex_text_no:"The word needs 3 to 7 letters or digits.", o_csym:"Symbols on each ring", o_crim:"Edge of the caps", o_cgrip:"Handle", o_cart:"Picture on the cap", o_cstand:"Stand",
    ty_cryptex_davinci:"Renaissance", ty_cryptex_steam:"Steam and gears", ty_cryptex_pirate:"Captain", ty_cryptex_castle:"Castle", ty_cryptex_space:"Space", ty_cryptex_magic:"Wizard", ty_cryptex_pharaoh:"Pharaoh", ty_cryptex_forest:"Forest",
    cxn_8:"8 symbols", cxn_10:"10 symbols", cxn_12:"12 symbols", cxr_auto:"As the style", cxr_round:"Round", cxr_gear:"Gear", cxr_scallop:"Wavy", cxr_poly:"Facets", cxg_auto:"As the style", cxg_rings:"Rings", cxg_cross:"Cross", cxg_star:"Star", cxa_auto:"As the style", cxa_none:"No picture", cxa_compass:"Compass", cxa_rose:"Rose", cxa_sun:"Sun", cxa_gear:"Gear", cxa_star:"Star", cxa_owl:"Owl", cxs_cradle:"With a stand", cxs_none:"No stand",
    cx_pc:"{n} parts", cx_w:"secret word {w}", cx_pl:"plywood 3 mm, no glue, the rings turn"},
  fi:{k_cryptex:"Kryptex", k_cryptex_d:"Kassakaappi viestille: aukeaa vain salaisella sanallasi", o_cryptex_type:"Tyyli", o_cryptex_text:"Salainen sana (3–7 kirjainta)", o_cryptex_text_ph:"KARLO", o_cryptex_text_no:"Sanassa pitää olla 3–7 kirjainta tai numeroa.", o_csym:"Merkkejä renkaassa", o_crim:"Päätyjen reuna", o_cgrip:"Kahva", o_cart:"Kuva päädyssä", o_cstand:"Teline",
    ty_cryptex_davinci:"Renessanssi", ty_cryptex_steam:"Höyry ja rattaat", ty_cryptex_pirate:"Kapteeni", ty_cryptex_castle:"Linna", ty_cryptex_space:"Avaruus", ty_cryptex_magic:"Velho", ty_cryptex_pharaoh:"Faarao", ty_cryptex_forest:"Metsä",
    cxn_8:"8 merkkiä", cxn_10:"10 merkkiä", cxn_12:"12 merkkiä", cxr_auto:"Tyylin mukaan", cxr_round:"Pyöreä", cxr_gear:"Ratas", cxr_scallop:"Aalto", cxr_poly:"Särmät", cxg_auto:"Tyylin mukaan", cxg_rings:"Renkaat", cxg_cross:"Risti", cxg_star:"Tähti", cxa_auto:"Tyylin mukaan", cxa_none:"Ei kuvaa", cxa_compass:"Kompassi", cxa_rose:"Ruusu", cxa_sun:"Aurinko", cxa_gear:"Ratas", cxa_star:"Tähti", cxa_owl:"Pöllö", cxs_cradle:"Teline", cxs_none:"Ei telinettä",
    cx_pc:"{n} osaa", cx_w:"salainen sana {w}", cx_pl:"vaneri 3 mm, ei liimaa, renkaat pyörivät"},
  ru:{k_cryptex:"Криптекс", k_cryptex_d:"Сейф для записки: открывается только твоим секретным словом", o_cryptex_type:"Стиль", o_cryptex_text:"Секретное слово (3–7 букв)", o_cryptex_text_ph:"KARLO", o_cryptex_text_no:"В слове должно быть от 3 до 7 букв или цифр.", o_csym:"Знаков на кольце", o_crim:"Край крышек", o_cgrip:"Ручка", o_cart:"Рисунок на крышке", o_cstand:"Подставка",
    ty_cryptex_davinci:"Ренессанс", ty_cryptex_steam:"Пар и шестерни", ty_cryptex_pirate:"Капитан", ty_cryptex_castle:"Крепость", ty_cryptex_space:"Космос", ty_cryptex_magic:"Волшебник", ty_cryptex_pharaoh:"Фараон", ty_cryptex_forest:"Лес",
    cxn_8:"8 знаков", cxn_10:"10 знаков", cxn_12:"12 знаков", cxr_auto:"Как у стиля", cxr_round:"Круглый", cxr_gear:"Зубцы", cxr_scallop:"Волна", cxr_poly:"Грани", cxg_auto:"Как у стиля", cxg_rings:"Кольца", cxg_cross:"Крест", cxg_star:"Звезда", cxa_auto:"Как у стиля", cxa_none:"Без рисунка", cxa_compass:"Компас", cxa_rose:"Роза", cxa_sun:"Солнце", cxa_gear:"Шестерня", cxa_star:"Звезда", cxa_owl:"Сова", cxs_cradle:"С подставкой", cxs_none:"Без подставки",
    cx_pc:"деталей: {n}", cx_w:"секретное слово {w}", cx_pl:"фанера 3 мм, без клея, кольца крутятся"},
  uk:{k_cryptex:"Криптекс", k_cryptex_d:"Сейф для записки: відкривається лише твоїм секретним словом", o_cryptex_type:"Стиль", o_cryptex_text:"Секретне слово (3–7 літер)", o_cryptex_text_ph:"KARLO", o_cryptex_text_no:"У слові має бути від 3 до 7 літер або цифр.", o_csym:"Знаків на кільці", o_crim:"Край кришок", o_cgrip:"Ручка", o_cart:"Малюнок на кришці", o_cstand:"Підставка",
    ty_cryptex_davinci:"Ренесанс", ty_cryptex_steam:"Пара й шестерні", ty_cryptex_pirate:"Капітан", ty_cryptex_castle:"Фортеця", ty_cryptex_space:"Космос", ty_cryptex_magic:"Чарівник", ty_cryptex_pharaoh:"Фараон", ty_cryptex_forest:"Ліс",
    cxn_8:"8 знаків", cxn_10:"10 знаків", cxn_12:"12 знаків", cxr_auto:"Як у стилю", cxr_round:"Круглий", cxr_gear:"Зубці", cxr_scallop:"Хвиля", cxr_poly:"Грані", cxg_auto:"Як у стилю", cxg_rings:"Кільця", cxg_cross:"Хрест", cxg_star:"Зірка", cxa_auto:"Як у стилю", cxa_none:"Без малюнка", cxa_compass:"Компас", cxa_rose:"Троянда", cxa_sun:"Сонце", cxa_gear:"Шестерня", cxa_star:"Зірка", cxa_owl:"Сова", cxs_cradle:"З підставкою", cxs_none:"Без підставки",
    cx_pc:"деталей: {n}", cx_w:"секретне слово {w}", cx_pl:"фанера 3 мм, без клею, кільця крутяться"}
};
root.STUDIO_DICT = root.STUDIO_DICT || {};
for(const l in DICT) root.STUDIO_DICT[l] = Object.assign(root.STUDIO_DICT[l] || {}, DICT[l]);
/* «криптекс» → ten versions: every style with a word of its own, then two more mixes; the word is in the language of the page */
const WORDS = {
  en:["KARLO", "ENGINE", "CAPTAIN", "KNIGHT", "COSMOS", "MAGIC", "NILE", "FOX", "SECRET", "OWL"],
  fi:["KARLO", "RATAS", "MERI", "LINNA", "KUU", "TAIKA", "NIILI", "KETTU", "AARRE", "HUHU"],
  ru:["KARLO", "МОТОР", "КАПИТАН", "РЫЦАРЬ", "КОСМОС", "МАГИЯ", "ФАРАОН", "ЛИСА", "ТАЙНА", "СОВА"],
  uk:["KARLO", "МОТОР", "КАПІТАН", "ЛИЦАР", "КОСМОС", "МАГІЯ", "ФАРАОН", "ЛИС", "СКАРБ", "СОВА"]};
const MIX = [["davinci", {}], ["steam", {csym:"12"}], ["pirate", {cart:"compass"}], ["castle", {}], ["space", {cstand:"none"}], ["magic", {csym:"12"}], ["pharaoh", {}], ["forest", {csym:"8"}], ["davinci", {crim:"gear", cart:"rose", cgrip:"star"}], ["magic", {crim:"poly", cart:"owl", cgrip:"cross"}]];
const reg = () => { const V = root.KDV; if(!V || reg.done) return; reg.done = true; const d = (l, k) => (DICT[l] || DICT.en)[k] || k, ty = (l, v) => d(l, "ty_cryptex_" + v);
  V.add("cryptex", (I, r, page) => { const g = page || 0, sz = [80, 88, 76], lg = (root.KD && root.KD.lang) || "en", w = WORDS[lg] || WORDS.en, out = [], all = MIX.map((q, i) => [q, i]); (g ? V.shuffle(all, r) : all).forEach(([[type, more], i]) => {
    const text = w[(i + g * 3) % w.length], params = Object.assign(STM.defaults("cryptex"), {type, W:sz[g % 3]}, more, {text}); let m = null; try{ m = STM.build("cryptex", Object.assign({}, params, {lang:"en"})); }catch(e){ return; }
    out.push({go:"kit", kind:"cryptex", params, key:"kit:cryptex:" + type + i + params.W + text, name:V.each(l => ty(l, type) + " · " + d(l, "k_cryptex")), specs:[V.each(l => d(l, "cx_w").replace("{w}", text)), V.each(l => d(l, "cx_pc").replace("{n}", m.parts.length)), V.each(l => [m.size.w, m.size.d, m.size.h].map(Math.round).join("×") + " " + V.MM(l)), V.each(l => d(l, "cx_pl"))]}); }); return out; }); };
if(root.document){ reg(); root.document.addEventListener("DOMContentLoaded", reg); }
})(window);
