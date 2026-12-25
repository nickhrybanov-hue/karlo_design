/* Karlo_design — 10 different, sensible versions of what was asked (KDI.parse → here → design-render.js).
   Every version is a real parametric model that the builders cut: a box state for box.html (checked by KDBox.state and the
   builder's own limits), or a studio kit (STM.build) with its params. Deterministic: the same request gives the same ten;
   page 1, 2… («show 10 more») gives others. Makers per family in MAKE; design-gen.js adds its own with KDV.add(fam, fn).
   A version: {go:"box"|"kit", kind, state|params, hide:[…], name:{en,fi,ru,uk}, specs:[{en,fi,ru,uk}…], key}. */
(() => {
"use strict";
const T3 = 3;
const L4 = (en, fi, ru, uk) => ({en, fi, ru, uk});
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let h = 2166136261; for(const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const shuffle = (a, r) => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const MM = l => /^(ru|uk)$/.test(l) ? "мм" : "mm";
const each = f => L4(f("en"), f("fi"), f("ru"), f("uk"));

/* ---------- boxes (box.html) ---------- */
const NOUN = {
  tea:L4("Tea box", "Teelaatikko", "Чайная шкатулка", "Чайна скринька"),
  jewel:L4("Jewellery box", "Korurasia", "Шкатулка для украшений", "Скринька для прикрас"),
  pencil:L4("Pencil box", "Kynärasia", "Пенал", "Пенал"),
  cards:L4("Card box", "Korttirasia", "Коробка для карт", "Коробка для карт"),
  spice:L4("Spice box", "Maustelaatikko", "Коробка для специй", "Коробка для спецій"),
  many:L4("Organiser box", "Lokerorasia", "Коробка-органайзер", "Коробка-органайзер"),
  gift:L4("Gift box", "Lahjarasia", "Подарочная коробка", "Подарункова коробка"),
  box:L4("Box", "Rasia", "Коробочка", "Коробочка"),
  keep:L4("Keepsake box", "Muistorasia", "Шкатулка на память", "Скринька на згадку"),
  chest:L4("Chest of drawers", "Lipasto", "Комод", "Комод"),
  teachest:L4("Tea chest of drawers", "Teelipasto", "Чайный комод", "Чайний комод"),
  jchest:L4("Jewellery chest", "Korulipasto", "Комод для украшений", "Комод для прикрас"),
  combo:L4("Combo box: lid and drawers", "Yhdistelmälipas: kansi ja laatikot", "Комбо-шкатулка: крышка и ящики", "Комбо-скринька: кришка й шухляди")
};
const S_CELLS = n => each(l => n === 1 ? ({en:"1 compartment", fi:"1 lokero", ru:"1 отсек", uk:"1 відсік"})[l]
  : ({en:`${n} compartments`, fi:`${n} lokeroa`, ru:`${n} ${n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14) ? "отсека" : "отсеков"}`, uk:`${n} ${n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14) ? "відсіки" : "відсіків"}`})[l]);
const S_LID = L4("hinged lid", "saranakansi", "откидная крышка", "відкидна кришка");
const S_DR = n => each(l => n === 1 ? ({en:"1 drawer", fi:"1 laatikko", ru:"1 ящик", uk:"1 шухляда"})[l] : ({en:`${n} drawers`, fi:`${n} laatikkoa`, ru:`${n} ящика`, uk:`${n} шухляди`})[l]);
const S_DIM = (W, D, H) => each(l => `${W}×${D}×${H} ${MM(l)}`);
const S_CELL = (w, d) => each(l => ({en:"cell", fi:"lokero", ru:"ячейка", uk:"комірка"})[l] + ` ${w}×${d} ${MM(l)}`);
const S_TEXT = s => each(l => ({en:"engraved", fi:"kaiverrus", ru:"гравировка", uk:"гравіювання"})[l] + ` «${s}»`);
const WORD = {tea:L4("Tea", "Tee", "Чай", "Чай"), gift:L4("For you", "Sinulle", "Для тебя", "Для тебе"), jewel:L4("Karlo", "Karlo", "Karlo", "Karlo")};
/* cells per profile: [inner cell width, depth] and the layouts (cols × rows) worth showing */
const PROF = {
  tea:{cell:[72, 87], H:[68, 80], lay:[[2, 2], [2, 1], [1, 2], [3, 1], [1, 3], [2, 3], [3, 2], [3, 3]], pats:["none", "laurel", "frame", "flower", "geo", "swirl"], chest:"teachest"},
  jewel:{cell:[40, 40], H:[45, 60], lay:[[3, 3], [4, 3], [3, 2], [4, 4], [5, 3], [2, 2], [4, 2], [5, 4]], pats:["lace", "flower", "deco", "hearts", "laurel", "swirl"], chest:"jchest", cellAlt:[[34, 34], [46, 46], [52, 40]]},
  pencil:{cell:[200, 22], H:[35, 48], lay:[[1, 1], [1, 2], [1, 3], [2, 2], [1, 4], [2, 3], [2, 1], [3, 2]], pats:["none", "geo", "frame", "snow", "sun", "arch"], long:true},
  cards:{cell:[66, 92], H:[42, 50], lay:[[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [4, 1], [2, 1]], pats:["frame2", "deco", "geo", "none", "sun", "frame"]},
  spice:{cell:[50, 50], H:[70, 78], lay:[[3, 2], [4, 2], [3, 3], [4, 3], [5, 2], [2, 2], [5, 3], [2, 3]], pats:["none", "laurel", "flower", "frame", "geo", "sun"]},
  many:{cell:[45, 45], H:[50, 70], lay:[[2, 2], [3, 2], [3, 3], [2, 1], [4, 2], [3, 1], [4, 3], [2, 3]], pats:["none", "frame", "geo", "deco", "flower", "arch"]},
  none:{lay:[[120, 120, 70], [160, 100, 70], [100, 100, 100], [200, 120, 60], [80, 80, 60], [140, 140, 90], [180, 90, 50], [150, 110, 80], [220, 150, 70], [120, 90, 120]], pats:["flower", "hearts", "laurel", "deco", "lace", "frame2", "swirl", "sun", "snow", "arch"]}
};
const HANDLES = ["none", "arch", "wave", "leaf", "bracket", "cloud", "knob", "crown", "gothic", "saddle"];
function boxState(o){ return KDBox.state(o); }
function cellLayout(p, cols, rows, cell){
  const [cw, cd] = cell, W = Math.round(cols * cw + (cols - 1) * T3 + 2 * T3), D = Math.round(rows * cd + (rows - 1) * T3 + 2 * T3);
  if(W > 280 || D > 280 || W < 40 || D < 40) return null;
  const G = KDBox.G, dv = cols > 1 ? G.evenFr(cols - 1, W - 2 * T3, T3) : [], dh = rows > 1 ? G.evenFr(rows - 1, D - 2 * T3, T3) : [];
  return {W, D, dv, dh, n:cols * rows, cw, cd};
}
function boxes(I, r, page){
  const f = I.f || {}, out = [], lang = "en";
  let prof = I.fam === "chest" ? "chest" : f.cells || (f.use === "spice" ? "spice" : f.gift ? "none" : I.obj === "keys" || I.obj === "money" ? "none" : null);
  const mixed = !prof;
  const nounOf = k => NOUN[k] || NOUN.box;
  const add = (st, nm, specs, hide) => { const s = boxState(st); out.push({go:"box", state:s, hide:hide || ["type"], name:nm, specs, key:"box:" + JSON.stringify(s)}); };
  const text = (k, i) => f.gift || (k === "tea" && i % 3 === 1) ? (WORD[k] || WORD.gift) : null;
  const chests = (k, n0, list) => list.forEach(([W, D, dr], i) => {
    const hd = HANDLES[(i * 3 + page) % HANDLES.length];
    add({type:"chest", form:W === D ? "sq" : "rect", W, D, H:0, drawers:dr, pat:["laurel", "frame", "none", "deco"][i % 4], handle:hd, text:"", faces:[]}, nounOf(k === "tea" ? "teachest" : k === "jewel" ? "jchest" : "chest"),
      [S_DR(dr), S_DIM(W, D, KDBox.state({type:"chest", W, D, H:0, drawers:dr}).H)], ["type", "div"]);
  });
  /* the combo (Dec 25): a hinged lid with compartments on top, one or two drawers below */
  const combos = list => list.forEach(([W, D, H, dr, cols, rows], i) => { const E = (c, L) => c > 1 ? KDBox.G.evenFr(c - 1, L - 2 * T3, T3) : [];
    const st = {type:"combo", form:W === D ? "sq" : "rect", W, D, H, drawers:dr, dv:E(cols, W), dh:E(rows, D), pat:["frame", "laurel", "deco"][(i + page) % 3], handle:HANDLES[(i * 2 + page) % HANDLES.length], text:"", faces:[]};
    add(st, NOUN.combo, [S_LID, S_DR(dr)].concat(cols * rows > 1 ? [S_CELLS(cols * rows)] : [], [S_DIM(W, D, KDBox.state(st).H)]), ["type"]); });
  if(prof === "chest"){
    combos([[160, 120, 100, 1, 3, 1], [180, 140, 130, 2, 2, 2], [120, 120, 90, 1, 2, 1]]);
    const L = shuffle([[120, 110, 2], [160, 120, 3], [100, 100, 2], [200, 140, 3], [140, 140, 2], [240, 150, 3], [180, 120, 2], [110, 130, 3], [260, 180, 2], [150, 100, 3]], rng(hash("ch" + page)));
    chests("chest", 0, (f.n === 2 || f.n === 3 ? L.filter(x => x[2] === f.n).concat(L.filter(x => x[2] !== f.n)) : L).slice(0, 7));
    return out;
  }
  const doProf = (k, quota, skip) => {
    const P = PROF[k]; let lay = P.lay.slice(skip || 0);
    if(page) lay = shuffle(lay, r);
    if(f.n > 1 && k !== "none") lay.sort((a, b) => Math.abs(a[0] * a[1] - f.n) - Math.abs(b[0] * b[1] - f.n));
    let i = 0;
    for(const L of lay){
      if(out.length >= quota) break;
      const pat = P.pats[(i + page * 2) % P.pats.length], hd = HANDLES[(i * 2 + page + (k === "jewel" ? 1 : 0)) % HANDLES.length];
      if(k === "none"){
        const [W, D, H] = L, tx = text("gift", i) || (i % 2 ? WORD.jewel : null);
        add({type:"lid", form:W === D ? "sq" : "rect", W, D, H, pat, handle:hd, text:tx ? tx[I.lang || "en"] || tx.en : "", faces:tx ? [i % 4 === 3 ? "front" : "lid"] : [], dv:[], dh:[]},
          nounOf(f.gift ? "gift" : i % 3 === 2 ? "keep" : "box"), [S_LID, S_DIM(W, D, H)].concat(tx ? [S_TEXT(tx[I.lang || "en"] || tx.en)] : []), ["type", "div"]);
      }else{
        const cell = P.cellAlt && i % 3 === 2 ? P.cellAlt[(i + page) % P.cellAlt.length] : P.cell;
        const c = cellLayout(P, L[0], L[1], cell); if(!c){ i++; continue; }
        const H = P.H[0] + Math.round((P.H[1] - P.H[0]) * ((i * 7 + page * 3) % 5) / 4);
        const tx = text(k, i), tl = tx ? tx[I.lang || "en"] || tx.en : "";
        add({type:"lid", form:c.W === c.D ? "sq" : "rect", W:c.W, D:c.D, H, pat, handle:hd, text:tl, faces:tl ? [i % 2 ? "front" : "lid"] : [], dv:c.dv, dh:c.dh},
          nounOf(k), [S_CELLS(c.n), S_LID, S_DIM(c.W, c.D, H), S_CELL(c.cw, c.cd)].concat(tl ? [S_TEXT(tl)] : []), c.n > 1 ? ["type"] : ["type", "div"]);
      }
      i++;
    }
  };
  if(mixed){
    /* «a box», nothing more: one of each kind of box, so the person sees what is possible */
    const plan = shuffle(["none", "many", "tea", "jewel", "pencil", "none", "cards", "spice"], rng(hash("mix" + page)));
    const used = {};
    plan.forEach(k => { doProf(k, Math.min(8, out.length + 1), (used[k] = (used[k] || 0) + 1) - 1 + page); });
    combos([[160 + 20 * page % 60, 120, 110, 1 + page % 2, 3, 1]]);
    chests("chest", 0, [[180, 130, 3]].map(x => page ? [x[0] + 20 * page % 60, x[1], x[2]] : x));
  }else{
    const P = PROF[prof] || PROF.many;
    doProf(prof in PROF ? prof : "many", P.chest || f.drawers ? 8 : 10);
    if(prof === "jewel" || f.drawers) combos([[180, 130, 110, 1 + page % 2, 3, 2]]);
    if(out.length < 10 && (P.chest || f.drawers)) chests(prof, 0, prof === "tea" ? [[100, 112, 2], [96, 104, 3], [190, 112, 2]].slice(0, 10 - out.length) : [[140, 120, 3], [120, 100, 2], [180, 140, 3]].slice(0, 10 - out.length));
    if(out.length < 10) doProf("many", 10);
  }
  /* dedupe and cut to 10 */
  const seen = new Set();
  return fitDims(I, out).filter(v => !seen.has(v.key) && seen.add(v.key)).slice(0, 10);
}
/* the size the person wrote («коробка 100×80×60», «200 на 150 на 40 мм»): every box gets exactly it — dividers re-spread, a chest
   whose drawers need a taller body is left out rather than shown at a different size (master prompt: the request is the spec) */
const DIM_RX = /(\d{2,3})\s*(?:[x×хХX*]|на|by|kertaa)\s*(\d{2,3})(?:\s*(?:[x×хХX*]|на|by|kertaa)\s*(\d{2,3}))?/i;
function dimsOf(q){ const m = DIM_RX.exec(String(q || "")); return m ? [+m[1], +m[2], m[3] ? +m[3] : 0] : null; }
function fitDims(I, out){
  const d = dimsOf(I.q); if(!d) return out;
  const [W, D, H] = d, G = KDBox.G, res = [];
  out.forEach(v => {
    const s = v.state, cols = s.dv.length + 1, rows = s.dh.length + 1;
    const cw = (W - 2 * T3 - (cols - 1) * T3) / cols, cd = (D - 2 * T3 - (rows - 1) * T3) / rows;
    const keepDiv = cw >= 25 && cd >= 25;
    const o = Object.assign({}, s, {form:W === D ? "sq" : "rect", W, D, H:H || s.H,
      dv:keepDiv && cols > 1 ? G.evenFr(cols - 1, W - 2 * T3, T3) : [], dh:keepDiv && rows > 1 ? G.evenFr(rows - 1, D - 2 * T3, T3) : []});
    const n = KDBox.state(o);
    if(n.W !== W || n.D !== D || (H && Math.abs(n.H - H) > 0)) return;          /* outside the builder's limits: not this one */
    const nc = (n.dv.length + 1) * (n.dh.length + 1);
    const specs = [S_LID].concat(n.type === "chest" ? [S_DR(n.drawers)] : [], nc > 1 ? [S_CELLS(nc)] : [], [S_DIM(n.W, n.D, n.H)], n.text ? [S_TEXT(n.text)] : []);
    res.push(Object.assign({}, v, {state:n, specs:n.type === "chest" ? specs.slice(1) : specs, key:"box:" + JSON.stringify(n)}));
  });
  /* boxes that became the same at this size count once; fewer than ten: more lids of exactly this size with other patterns and handles */
  { const k = new Set(); for(let i = res.length - 1; i >= 0; i--){ if(k.has(res[i].key)) res.splice(i, 1); else k.add(res[i].key); } }
  const used = new Set(res.map(v => v.state.pat + "|" + v.state.handle));
  const pats = (KDBox.G.PATTERNS || []).filter(x => x !== "none");
  for(let i = 0; res.length < 10 && i < pats.length * 2; i++){
    const pat = pats[i % pats.length], handle = HANDLES[(i * 3 + 1) % HANDLES.length]; if(used.has(pat + "|" + handle)) continue; used.add(pat + "|" + handle);
    const n = KDBox.state({type:"lid", form:W === D ? "sq" : "rect", W, D, H:H || 60, pat, handle, text:"", faces:[]});
    if(n.W !== W || n.D !== D) break;
    res.push({go:"box", state:n, hide:["type", "div"], name:NOUN.box, specs:[S_LID, S_DIM(n.W, n.D, n.H)], key:"box:" + JSON.stringify(n)});
  }
  return res.length ? res : out;
}

/* ---------- studio kits ---------- */
const vField = k => { const K = STM.KINDS[k]; return ["type", "style", "scene"].find(f => Array.isArray(K[f]) && K[f].length > 1); };
function kits(I, r, page){
  const k = I.kind, K = STM.KINDS[k], f = vField(k), D = (window.STUDIO && STUDIO.D) || {}, OPT = (window.STUDIO && STUDIO.OPT) || {};
  const dict = (l, key) => (D[l] && D[l][key]) || (D.en && D.en[key]) || "";
  let vars = f ? K[f].slice() : [""];
  /* a named version («такси», «пожарная») comes first */
  const rest = (I.rest || []).concat(I.toks || []);
  const score = v => Math.max(0, ...rest.map(t => Math.max(0, ...["en", "fi", "ru", "uk"].map(l => Math.max(0, ...KDI.words(dict(l, (OPT[f] || f + "_") + v)).map(w => KDI.wscore(t, w)))))));
  vars.sort((a, b) => score(b) - score(a));
  if(page) vars = shuffle(vars, r);
  const woods = K.wood || ["birch"];
  return vars.slice(0, 10).map((v, i) => {
    const p = Object.assign(STM.defaults(k), f ? {[f]:v} : {}, {wood:"birch"});
    let m = null; try{ m = STM.build(k, Object.assign({}, p, {lang:"en"})); }catch(e){}
    const kn = each(l => dict(l, "k_" + k) || k), vn = each(l => f ? dict(l, (OPT[f] || f + "_") + v) || v : kn[l]);
    const specs = m ? [each(l => ({en:`${m.parts.length} parts`, fi:`${m.parts.length} osaa`, ru:`деталей: ${m.parts.length}`, uk:`деталей: ${m.parts.length}`})[l]),
      each(l => `${Math.round(m.size.w)}×${Math.round(m.size.d)}×${Math.round(m.size.h)} ${MM(l)}`), each(l => ({en:"plywood 3 mm", fi:"vaneri 3 mm", ru:"фанера 3 мм", uk:"фанера 3 мм"})[l])] : [];
    return {go:"kit", kind:k, params:p, name:each(l => f ? `${vn[l]} · ${kn[l]}` : kn[l]), specs, key:"kit:" + k + ":" + v + ":" + p.wood};
  });
}

/* engraving text that fits n characters: whole words only (never «настенный де»); a lone long word is left out */
function fitText(q, n){
  if(q.length <= n) return q;
  const ws = q.split(" ").filter(Boolean); let s = "";
  for(const w of ws){ const t = s ? s + " " + w : w; if(t.length > n) break; s = t; }
  if(s && s.length >= 3) return s;
  return ws.filter(w => w.length <= n).sort((a, b) => b.length - a.length)[0] || "";
}

/* ---------- anything else: never «nothing» — ten things the workshop can make now, personalised with the request ---------- */
function any(I, r, page){
  const q = String(I.q || "").trim().replace(/\s+/g, " "), word = fitText(q, 24), short = fitText(q, 12);
  const out = [];
  const box = (st, nm) => { const s = KDBox.state(st); out.push({go:"box", state:s, hide:["type", "div"], name:nm,
    specs:[s.type === "chest" ? S_DR(s.drawers) : S_LID, S_DIM(s.W, s.D, s.H)].concat(s.text ? [S_TEXT(s.text)] : []), key:"box:" + JSON.stringify(s)}); };
  const kit = (kind, f, v, nm) => { if(!STM.KINDS[kind]) return; const vs = kits({kind, rest:[], toks:[]}, r, 0).filter(x => !f || x.params[f] === v); const x = vs[0]; if(!x) return;
    if(short){ x.params.text = short; x.specs = x.specs.concat([S_TEXT(short)]); } x.key += ":" + short; if(nm) x.name = nm; out.push(x); };
  const plan = shuffle([
    () => box({type:"lid", form:"rect", W:180, D:120, H:60, pat:"frame2", text:word, faces:["lid"]}, L4("Keepsake box", "Muistorasia", "Шкатулка с надписью", "Скринька з написом")),
    () => box({type:"lid", form:"sq", W:120, D:120, H:70, pat:"laurel", text:word, faces:["lid"]}, NOUN.gift),
    () => box({type:"lid", form:"rect", W:220, D:140, H:50, pat:"deco", text:word, faces:["front"], handle:"arch"}, NOUN.keep),
    () => box({type:"chest", form:"rect", W:160, D:120, H:0, drawers:3, pat:"frame", text:word, faces:["lid"]}, NOUN.chest),
    /* owner: no unrelated toy (a dinosaur for «экскаватор»): only things that carry the request's own words */
    () => box({type:"lid", form:"rect", W:150, D:100, H:45, pat:"geo", text:word, faces:["lid", "front"]}, L4("Box with your words", "Rasia omilla sanoilla", "Коробочка с вашими словами", "Скринька з вашими словами")),
    () => box({type:"lid", form:"sq", W:100, D:100, H:100, pat:"flower", text:word, faces:["front"]}, L4("Tall gift box", "Korkea lahjarasia", "Высокая подарочная коробка", "Висока подарункова коробка")),
    /* + what the generator makes (design-gen.js): figures of the shapes the words name, a plate, a wall shelf, a photo stand */
    ...(window.KDV && KDV.extra ? (() => { try{ return KDV.extra(I, r, short).map(f => () => { const x = f(); if(x) out.push(x); }); }catch(e){ return []; } })() : [])
  ], rng(hash(q + page)));
  for(const f of plan){ if(out.length >= 10) break; try{ f(); }catch(e){} }
  /* still short of ten: the night lights with the words, then the rest */
  for(const f of [() => kit("lamp", "scene", "forest"), () => kit("lamp", "scene", "space"), () => kit("lamp", "scene", "sea")]){ if(out.length >= 10) break; try{ f(); }catch(e){} }
  return out.slice(0, 10);
}

const MAKE = {any, box:boxes, chest:boxes, house:kits, car:kits, moto:kits, bike:kits, plane:kits, dino:kits, tree:kits, lamp:kits};
/* → up to 10 versions; page 0, 1, 2… gives other ones */
function make(I, page){
  page = page || 0;
  const fn = MAKE[I.fam]; if(!fn) return [];
  const r = rng(hash(KDI.norm(I.q || "") + "|" + I.fam + "|" + page));
  try{ return fn(I, r, page) || []; }catch(e){ if(/^(localhost|127\.)/.test(location.hostname)) console.warn("KDV", e); return []; }
}
window.KDV = {make, add:(fam, fn) => { MAKE[fam] = fn; }, L4, each, rng, hash, shuffle, MM, S_DIM, S_TEXT, fitText};
})();
