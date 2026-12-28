/* Karlo_design — «Собрать моё изделие»: the child puts the saved piece together on the screen before the class (owner, Dec 25 2026: «он нажимает
   „Собрать моё изделие“… справа пластинки, пластина номер 1. Он выбирает детальки, они подсвечиваются, он выбирает и их соединяет… сможет отрепетировать»).
   The same parts and settings as the laser file (work.design), the same sheets (kd-sheet.js), the same order as the guide (kd-plan.js / kd-asm.js).
   Drag a glowing part from the sheet to the model: close to its place it clicks in by itself, a little farther it waits there and clicks when let go; elsewhere it goes back. Equal parts may go to any of
   their equal places. After a wrong try (or «Hint») the place shines. The step is remembered on this device per work. No star is given: stars are for real wood.
   KDAssemble.btn(work) → the button for a work's card, KDAssemble.open(id | work). The 3D (kd-assemble-3d.js) loads only after the tap. */
(() => {
"use strict";
/* which kits are on, and up to how many parts. The simplest first (owner: «начнём с самых примитивных»); add a kind here to widen the game */
const ON = {plane:40, house:40};
const V = "?v=as2", KEY = id => "kd_asm_" + id;
const TX = {
  en:{btn:"Build my piece", load:"Putting the parts on the sheets…", err:"It did not open. Check the internet and try again.", x:"Close", back:"Step back", hint:"Show the place", sheet:"Sheet {n}", turn:"Turn the phone sideways: there is more room.",
    first:"Take part {n} and drag it to the table.", part:"Take part {n} and drag it to its place.", parts:"Now parts {n}. Drag them one by one.", other:"This part is on sheet {s}.", unit:"The unit is ready! Drag it to the model.", node:"Now a small unit, separately on the table.", main:"Now the main build again.",
    later:"This part goes in later. Now we need {n}.", miss:"Not here. Look where it shines.", got:"{a} of {b}", done:"You did it!", done2:"All {n} parts are in place. Now you know how it goes together. See you in the workshop!", again:"Build again", spin:"Turn the model with your finger", card:"Finished unit"},
  fi:{btn:"Kokoa oma työni", load:"Laitan osat levyille…", err:"Ei avautunut. Tarkista verkkoyhteys ja yritä uudelleen.", x:"Sulje", back:"Askel taaksepäin", hint:"Näytä paikka", sheet:"Levy {n}", turn:"Käännä puhelin sivuttain: tilaa on enemmän.",
    first:"Ota osa {n} ja vedä se pöydälle.", part:"Ota osa {n} ja vedä se paikalleen.", parts:"Nyt osat {n}. Vedä ne yksi kerrallaan.", other:"Tämä osa on levyllä {s}.", unit:"Osakokonaisuus on valmis! Vedä se malliin.", node:"Nyt pieni osakokonaisuus erikseen pöydällä.", main:"Nyt taas pääkokoonpano.",
    later:"Tämä osa tulee myöhemmin. Nyt tarvitaan {n}.", miss:"Ei tähän. Katso, missä hohtaa.", got:"{a}/{b}", done:"Onnistui!", done2:"Kaikki {n} osaa ovat paikoillaan. Nyt tiedät, miten se kootaan. Nähdään työpajassa!", again:"Kokoa uudelleen", spin:"Pyöritä mallia sormella", card:"Valmis osakokonaisuus"},
  ru:{btn:"Собрать моё изделие", load:"Раскладываю детали по листам…", err:"Не открылось. Проверь интернет и попробуй ещё раз.", x:"Закрыть", back:"Шаг назад", hint:"Показать место", sheet:"Лист {n}", turn:"Поверни телефон боком: так больше места.",
    first:"Возьми деталь {n} и перетащи на стол.", part:"Возьми деталь {n} и перетащи на её место.", parts:"Теперь детали {n}. Перетаскивай по одной.", other:"Эта деталь на листе {s}.", unit:"Узел готов! Перетащи его к модели.", node:"Теперь маленький узел, отдельно на столе.", main:"Теперь снова главная сборка.",
    later:"Эта деталь пойдёт позже. Сейчас нужна {n}.", miss:"Не сюда. Смотри, где светится.", got:"{a} из {b}", done:"Получилось!", done2:"Все детали на месте: {n}. Теперь ты знаешь, как это собирается. До встречи в мастерской!", again:"Собрать ещё раз", spin:"Модель можно крутить пальцем", card:"Готовый узел"},
  uk:{btn:"Зібрати мій виріб", load:"Розкладаю деталі по аркушах…", err:"Не відкрилося. Перевір інтернет і спробуй ще раз.", x:"Закрити", back:"Крок назад", hint:"Показати місце", sheet:"Аркуш {n}", turn:"Поверни телефон боком: так більше місця.",
    first:"Візьми деталь {n} і перетягни на стіл.", part:"Візьми деталь {n} і перетягни на її місце.", parts:"Тепер деталі {n}. Перетягуй по одній.", other:"Ця деталь на аркуші {s}.", unit:"Вузол готовий! Перетягни його до моделі.", node:"Тепер маленький вузол, окремо на столі.", main:"Тепер знову головна збірка.",
    later:"Ця деталь піде пізніше. Зараз потрібна {n}.", miss:"Не сюди. Дивись, де світиться.", got:"{a} з {b}", done:"Вийшло!", done2:"Усі деталі на місці: {n}. Тепер ти знаєш, як це збирається. До зустрічі в майстерні!", again:"Зібрати ще раз", spin:"Модель можна крутити пальцем", card:"Готовий вузол"}
};
const t = (k, o) => { let s = (TX[(window.KD && KD.lang) || "en"] || TX.en)[k]; for(const q in o || {}) s = s.replace("{" + q + "}", o[q]); return s; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]), $ = (s, r) => (r || D).querySelector(s);
const can = w => !!(w && w.id && w.design && w.design.go === "kit" && ON[w.design.kind] && window.STM && STM.KINDS[w.design.kind]);
const partsOf = w => { const r = (w.specs || []).find(x => x && x[0] === "sc_mk_parts"); return r ? +r[1] || 0 : 0; };
const btn = w => can(w) && partsOf(w) <= ON[w.design.kind] ? `<button type="button" class="btn kas-go" data-kas="${esc(w.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4H4z"/></svg><span>${esc(t("btn"))}</span></button>` : "";
document.addEventListener("click", e => { const b = e.target.closest("[data-kas]"); if(b){ e.preventDefault(); e.stopPropagation(); open(b.dataset.kas); } });

let D = null, G = null, my = 0, tip = 0, ac = null;
const calm = () => !!(window.KD && KD.reduce && KD.reduce.matches);
/* a short wooden click, made on the spot */
function click(hi){
  try{ ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if(ac.state === "suspended") ac.resume(); const T = ac.currentTime, n = ac.createBuffer(1, ac.sampleRate * .05, ac.sampleRate), d = n.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * .006));
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; f.type = "bandpass"; f.frequency.value = hi ? 2100 : 1500; f.Q.value = 2.5; g.gain.value = .9; s.connect(f).connect(g).connect(ac.destination); s.start(T); }catch(e){}
  try{ if(navigator.vibrate) navigator.vibrate(12); }catch(e){} }
const lib = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });

function dialog(){
  if(D) return D; D = document.createElement("dialog"); D.className = "kas"; D.setAttribute("aria-labelledby", "kasT");
  D.innerHTML = `<div class="kas-in"><header class="kas-hd"><b id="kasT"></b><span class="kas-pr"><i></i></span><small class="kas-n"></small><button type="button" class="kas-x" data-a="x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <div class="kas-st"><canvas></canvas><p class="kas-say" role="status" aria-live="polite"></p><div class="kas-b"><button type="button" data-a="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7l-5 5 5 5M4 12h10a5 5 0 0 1 0 10"/></svg><span></span></button><button type="button" data-a="hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3z"/></svg><span></span></button></div></div>
    <aside class="kas-sd"><p class="kas-tr"></p><div class="kas-tabs" role="tablist"></div><div class="kas-sh"></div></aside>
    <div class="kas-end" hidden><h2></h2><p></p><div><button type="button" class="btn pri" data-a="x"></button><button type="button" class="btn" data-a="again"></button></div></div><div class="kas-wait"></div></div><div class="kas-gh" hidden></div>`;
  document.body.appendChild(D);
  D.addEventListener("click", e => { const b = e.target.closest("[data-a]"), s = e.target.closest("[data-s]"); if(s && G){ G.sheet = +s.dataset.s; draw(); return; } if(!b) return; const a = b.dataset.a;
    if(a === "x") D.close(); else if(!G) return; else if(a === "back") go(G.done.length ? G.s : G.s - 1); else if(a === "hint"){ G.miss = 9; shine(); if(!here()) G.sheet = G.at.get(need()[0]) ?? G.sheet; draw(); } else if(a === "again"){ G.item = G.item.map((_, i) => i); go(0); } });
  D.addEventListener("close", shut); $(".kas-sh").addEventListener("pointerdown", grab);
  /* the phone must not take the finger for scrolling: it would cut the drag half-way (pointercancel) */
  $(".kas-sh").addEventListener("touchstart", e => { if(e.cancelable) e.preventDefault(); }, {passive:false}); D.addEventListener("touchmove", e => { if(e.cancelable) e.preventDefault(); }, {passive:false});
  $(".kas-sh").addEventListener("keydown", e => { if(e.key !== "Enter" && e.key !== " ") return; const p = e.target.closest("[data-i],[data-u]"); if(!p) return; e.preventDefault(); if(p.dataset.u) put(-1, G.todo[0]); else { const i = +p.dataset.i, k = G.todo.find(k => same(k[0], i)); k ? put(i, k) : later(); } });
  if(window.KD && KD.onLang) KD.onLang(() => { if(D.open){ words(); draw(); say(); } });
  return D;
}
function words(){ $("[data-a=x].kas-x").setAttribute("aria-label", t("x")); $("[data-a=back] span").textContent = t("back"); $("[data-a=hint] span").textContent = t("hint"); $(".kas-tr").textContent = t("turn");
  const e = $(".kas-end"); $("h2", e).textContent = t("done"); $("p", e).textContent = t("done2", {n:G ? G.m.parts.length : ""}); $("[data-a=x]", e).textContent = t("x"); $("[data-a=again]", e).textContent = t("again");
  if(G) $("#kasT").textContent = typeof G.w.name === "object" ? G.w.name[KD.lang] || G.w.name.en : G.w.name || t("btn"); }

/* ---------- opening ---------- */
async function open(w){
  if(typeof w === "string") w = window.KDStudent && KDStudent.state().works.find(x => x && x.id === w); if(!can(w)) return false;
  const me = ++my, kind = w.design.kind; dialog(); G = null; $(".kas-in").classList.add("wait"); $(".kas-end").hidden = true; $(".kas-wait").textContent = t("load"); $("#kasT").textContent = t("btn"); words(); if(!D.open) D.showModal();
  document.documentElement.classList.add("kas-on");
  /* a phone: the whole screen, lying on its side where the browser can (Android); an iPhone is asked in words */
  if(matchMedia("(pointer:coarse)").matches) try{ const f = document.documentElement.requestFullscreen; if(f) f.call(document.documentElement).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape")).catch(() => 0); }catch(e){}
  try{
    const p = STM.fill(kind, w.design.params), lg = (STM.legacy || {})[kind] || {}; for(const f in lg) if(p[f] in lg[f]) p[f] = lg[f][p[f]]; p.lang = KD.lang;
    const bg = window.KDWork && KDWork.ok(kind);
    const [m, plan, eng] = await Promise.all([bg ? KDWork.build(kind, p).catch(() => STM.build(kind, p)) : STM.build(kind, p), bg ? KDWork.guide(kind, p).catch(() => null) : null,
      (window.KD3D ? KD3D.load() : Promise.resolve()).then(() => import(new URL("assets/js/kd-assemble-3d.js" + V, location.href))), window.KDSheet ? 0 : lib("assets/js/kd-sheet.js?v=pk1")]);
    if(me !== my || !D.open) return; if(plan && plan.n === m.parts.length) KDPlan.prime(m, plan.b);
    const pl = KDPlan.plan(m, KD.lang), L = KDSheet.layout(m), old = $(".kas-st canvas"), cv = document.createElement("canvas"); old.replaceWith(cv);
    const E = await eng.create(cv, m, calm()); if(me !== my || !D.open){ E.drop(); return; }
    const at = new Map(), idx = new Map(m.parts.map((q, i) => [q, i])); L.sheets.forEach((s, k) => s.place.forEach(q => at.set(idx.get(q.p), k)));
    G = {w, m, no:pl.no, steps:pl.steps.filter(s => !["done", "sort", "scheme", "pins", "joint"].includes(s.kind)), L, at, idx, E, s:0, sheet:0, done:[], todo:[], miss:0, item:m.parts.map((_, i) => i), sig:"u2" + kind + JSON.stringify(w.design.params || {}) + m.parts.length, key:m.parts.map(q => JSON.stringify([q.outer, (q.holes || []).map(h => JSON.stringify(h)).sort(), q.marks || 0, q.engrave || 0]))};
    let sv = null; try{ sv = JSON.parse(localStorage.getItem(KEY(w.id)) || "null"); }catch(e){} if(sv && sv.sig === G.sig && Array.isArray(sv.item) && sv.item.length === m.parts.length){ G.item = sv.item; G.s = Math.min(sv.s | 0, G.steps.length); }
    $(".kas-in").classList.remove("wait"); words(); E.resize(); go(G.s);
  }catch(e){ if(me === my){ $(".kas-wait").textContent = t("err"); console.warn("KDAssemble", e); } }
  return true;
}
function shut(){ my++; document.documentElement.classList.remove("kas-on"); document.dispatchEvent(new Event("kas:shut")); drop(); if(G){ keep(); G.E.drop(); G = null; } if(document.fullscreenElement) document.exitFullscreen().catch(() => 0); }
function keep(){ if(G) try{ localStorage.setItem(KEY(G.w.id), JSON.stringify({sig:G.sig, s:G.s, item:G.item})); }catch(e){} }

/* ---------- the steps ---------- */
const same = (slot, piece) => G.key[slot] === G.key[piece], step = () => G.steps[G.s], isUnit = () => step() && step().kind === "unit";
const need = () => isUnit() || !step() ? [] : G.todo.map(k => G.item[k[0]]), here = () => isUnit() || need().some(i => G.at.get(i) === G.sheet);
const nums = a => [...new Set(a.map(i => G.no[i]))].sort((x, y) => x - y).join(", ");
function used(){ const u = new Set(); G.steps.slice(0, G.s).forEach(s => s.parts.forEach(k => u.add(G.item[k]))); G.done.forEach(k => u.add(G.item[k])); return u; }
function go(s){
  G.s = Math.max(0, Math.min(G.steps.length, s)); G.done = []; G.miss = 0; keep(); clearTimeout(tip); const S = step(), end = !S; $(".kas-end").hidden = !end; $(".kas-in").classList.toggle("fin", end);
  if(end){ const all = G.m.parts.map((_, i) => i); G.todo = []; G.E.step({show:all, frame:all}); draw(); say(t("spin")); return; }
  G.todo = S.kind === "unit" ? [S.put.slice()] : S.look.map(i => [i]);   /* a unit made several times: the child builds one, the others are taken as made */
  G.E.step({show:S.show, turn:S.turn, flip:S.flip, frame:S.node ? S.frame : [...new Set(S.show.concat(G.todo.flat()))]});
  if(!isUnit()) G.sheet = here() || G.s === 0 ? (here() ? G.sheet : G.at.get(need()[0])) : G.sheet;
  G.pic = isUnit() ? G.E.thumb(S.put) : ""; draw(); const p = G.steps[G.s - 1]; say(null, p && !isUnit() && !!p.node !== !!S.node ? t(S.node ? "node" : "main") + " " : S.node && G.s === 0 ? t("node") + " " : "");
}
function say(msg, pre){ const S = step(); let s = msg; if(!s && S){ const n = need(); s = (pre || "") + (isUnit() ? t("unit") : t(!S.show.length && !G.done.length ? "first" : n.length > 1 ? "parts" : "part", {n:nums(n)})); if(!here()) s += " " + t("other", {s:G.at.get(n[0]) + 1}); } $(".kas-say").textContent = s || ""; }
const tell = msg => { say(msg); clearTimeout(tip); tip = setTimeout(() => G && step() && say(), 3200); };
const later = () => tell(isUnit() ? t("unit") : t("later", {n:nums(need())}));
const shine = () => { if(G.todo.length) G.E.ghost(G.todo[0]); };
async function put(piece, slot){
  const g = G, S = step(), W = S.way || {}; if(g.busy) return; g.busy = true;
  if(piece >= 0 && g.item[slot[0]] !== piece){ const o = g.item.indexOf(piece); g.item[o] = g.item[slot[0]]; g.item[slot[0]] = piece; }   /* equal parts changed places */
  g.E.ghost(null); await g.E.snap(slot, W); if(G !== g) return; g.busy = false; click(isUnit()); g.done.push(...(isUnit() ? [] : slot)); g.todo = g.todo.filter(k => k !== slot); g.miss = 0;
  if(g.todo.length){ draw(); say(); return; }
  if(g.s === g.steps.length - 1){ for(let i = 1; i < 4; i++) setTimeout(() => click(i % 2), i * 130); } go(g.s + 1);
}

/* ---------- the sheets ---------- */
/* engraving in the part's own mm (y up) */
function marks(p){ const P = a => a.map(q => q.map(v => v.toFixed(2)).join(" ")).join("L"), f = k => k.fill ? 'class="mf"' : `class="ml" stroke-width="${k.lw || .8}"`, tx = k => `<text transform="translate(${k.x} ${k.y}) scale(1 -1)" font-size="${k.size}">${esc(k.text)}</text>`;
  return (p.marks || []).map(k => k.k === "line" ? `<path class="ml" stroke-width="${k.lw || .8}" d="M${P(k.pts)}"/>` : k.k === "poly" ? `<path ${f(k)} d="M${P(k.pts)}Z"/>` : k.k === "rings" ? `<path ${f(k)} fill-rule="evenodd" d="${k.rings.map(r => "M" + P(r) + "Z").join("")}"/>` : k.k === "circle" || k.k === "shield" ? `<circle ${f(k)} cx="${k.x}" cy="${k.y}" r="${k.r}"/>` : k.k === "rect" ? `<rect ${f(k)} x="${k.x}" y="${k.y}" width="${k.w}" height="${k.h}" rx="${k.r || 0}"/>` : k.k === "text" ? tx(k) : "").join("") + (p.engrave ? tx(p.engrave) : ""); }
const line = p => [p.outer, ...(p.holes || [])].map(r => "M" + r.map(q => q[0].toFixed(2) + " " + q[1].toFixed(2)).join("L") + "Z").join("");
const place = q => q.flip ? (q.rot ? `matrix(0 1 1 0 ${q.x - q.b.y} ${q.y - q.b.x})` : `matrix(-1 0 0 1 ${q.x + q.b.w + q.b.x} ${q.y - q.b.y})`) : q.rot ? `matrix(0 -1 -1 0 ${q.x + q.b.h + q.b.y} ${q.y + q.b.w + q.b.x})` : `matrix(1 0 0 -1 ${q.x - q.b.x} ${q.y + q.b.h + q.b.y})`;
/* the sheet with its engraving as one picture, kept for the whole game */
function paint(cv, P){ const g = G, k = G.sheet, put = im => { if(cv.isConnected) cv.getContext("2d").drawImage(im, 0, 0, 1000, 1000); }; g.pics = g.pics || {}; if(g.pics[k]) return put(g.pics[k]);
  const css = "path{fill:#c8a874;stroke:#7b5027;stroke-width:.6}.ml{fill:none;stroke:#4a2810}.mf{fill:#4a2810;stroke:none}text{font-family:Arial,sans-serif;font-weight:700;text-anchor:middle;dominant-baseline:central;fill:#4a2810}circle.ml,rect.ml{fill:none}";
  const u = URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 300 300"><style>${css}</style><rect width="300" height="300" rx="3" fill="#d9bd8b"/>${P.map(q => `<g transform="${place(q)}"><path fill-rule="evenodd" d="${line(q.p)}"/>${marks(q.p)}</g>`).join("")}</svg>`], {type:"image/svg+xml"})), im = new Image();
  im.onload = () => { g.pics[k] = im; put(im); URL.revokeObjectURL(u); }; im.src = u; }
function draw(){
  if(!G) return; const U = used(), n = need(), N = new Set(n), S = step(), tot = G.m.parts.length, cnt = U.size;
  $(".kas-pr i").style.width = cnt / tot * 100 + "%"; $(".kas-n").textContent = t("got", {a:cnt, b:tot}); $("[data-a=back]").disabled = !G.s && !G.done.length;
  $(".kas-tabs").innerHTML = G.L.sheets.map((s, k) => `<button type="button" role="tab" data-s="${k}" aria-selected="${k === G.sheet}" class="${n.some(i => G.at.get(i) === k) ? "hot" : ""}">${esc(t("sheet", {n:k + 1}))}</button>`).join("");
  const P = G.L.sheets[G.sheet].place, box = $(".kas-sh"), at = q => { const w = q.rot ? q.b.h : q.b.w, h = q.rot ? q.b.w : q.b.h; return {w, h, r:Math.max(4, Math.min(8, Math.min(w, h) * .32))}; };
  /* three layers: the engraved sheet = a picture drawn once; the parts for the finger; the glow = its own layer that only changes its opacity (the whole engraved sheet drawn anew 60 times a second stopped phones) */
  if(box.dataset.k !== G.sheet + "|" + G.sig || !$(".kas-pl")){ box.innerHTML = `<div class="kas-pw"><canvas width="1000" height="1000"></canvas><svg viewBox="0 0 300 300" class="kas-hot"></svg><svg viewBox="0 0 300 300" class="kas-pl"></svg></div>`; box.dataset.k = G.sheet + "|" + G.sig; paint($("canvas", box), P); }
  $(".kas-pl").innerHTML = P.map(q => { const i = G.idx.get(q.p), gone = U.has(i), hot = N.has(i), o = at(q);
    return gone ? `<g transform="${place(q)}"><path class="gone" fill-rule="evenodd" d="${line(q.p)}"/></g>` : `<g class="pc${hot ? " hot" : ""}" data-i="${i}" role="button" aria-label="${G.no[i]}"${hot ? ' tabindex="0"' : ""}><g transform="${place(q)}"><path class="hit" d="${line(q.p)}"/></g><g class="nm" transform="translate(${q.x + o.w / 2} ${q.y + o.h / 2})"><circle r="${o.r}"/><text font-size="${o.r * 1.15}">${G.no[i]}</text></g></g>`; }).join("");
  $(".kas-hot").innerHTML = P.filter(q => N.has(G.idx.get(q.p))).map(q => `<g transform="${place(q)}"><path fill-rule="evenodd" d="${line(q.p)}"/></g>`).join("");
  const un = $(".kas-un"); if(un) un.remove(); if(isUnit()) box.insertAdjacentHTML("beforeend", `<button type="button" class="kas-un" data-u="1"><img src="${G.pic}" alt="" draggable="false"><b>${esc(t("card"))}</b></button>`);
}

/* ---------- the finger ---------- */
let H = null;
function grab(e){
  if(!G || G.busy || H || !step() || (e.button || 0) > 0) return; let el = e.target.closest("[data-i],[data-u]");
  /* small parts on a small screen: a touch beside a glowing part takes it */
  if((!el || (el.dataset.i && !el.classList.contains("hot"))) && !isUnit()){ let best = 26; D.querySelectorAll(".pc.hot").forEach(p => { const r = p.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if(d < best && (!el || d < 12)){ best = d; el = p; } }); }
  if(!el) return; e.preventDefault();
  if(e.pointerId !== undefined) try{ $(".kas-sh").setPointerCapture(e.pointerId); }catch(x){}
  const unit = !!el.dataset.u, i = unit ? -1 : +el.dataset.i, r = el.getBoundingClientRect(), gh = $(".kas-gh"), k = $(".kas-pl").getBoundingClientRect().width / 300;
  if(unit) gh.innerHTML = `<img src="${G.pic}" alt="" style="width:150px">`; else { const q = G.L.sheets[G.sheet].place.find(q => G.idx.get(q.p) === i), w = q.rot ? q.b.h : q.b.w, h = q.rot ? q.b.w : q.b.h; gh.innerHTML = `<svg style="width:${w * k + 8}px;height:${h * k + 8}px" viewBox="${q.x - 4 / k} ${q.y - 4 / k} ${w + 8 / k} ${h + 8 / k}"><g class="pc hot"><g transform="${place(q)}"><path fill-rule="evenodd" d="${line(q.p)}"/>${marks(q.p)}</g></g></svg>`; }
  H = {id:e.pointerId, i, unit, el, ok:unit ? G.todo.slice() : G.todo.filter(s => same(s[0], i)), lift:e.pointerType === "mouse" ? 0 : 46, x0:e.clientX, y0:e.clientY, near:null, on:false}; el.classList.add("held"); gh.hidden = false; follow(e);
  addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
}
/* a phone sends moves faster than it can draw: only the newest one counts, once per frame */
function move(e){ if(!H || e.pointerId !== H.id) return; H.e = {clientX:e.clientX, clientY:e.clientY}; if(!H.raf) H.raf = requestAnimationFrame(() => { if(H){ H.raf = 0; follow(H.e); } }); }
function follow(e){
  const gh = $(".kas-gh"), c = $(".kas-st").getBoundingClientRect(), x = e.clientX, y = e.clientY - Math.min(H.lift, Math.max(0, innerHeight - e.clientY)) /* the part hangs above the finger; at the lower edge it comes down to it */, on = x > c.left && x < c.right && y > c.top && y < c.bottom; H.moved = H.moved || Math.hypot(x - H.x0, e.clientY - H.y0) > 8;
  gh.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; H.on = on && H.moved; const was = H.near; H.near = null;
  if(!on || !H.moved || !H.ok.length){ gh.hidden = false; if(H.in){ G.E.let(); H.in = false; } return; }
  const px = x - c.left, py = y - c.top, fy = e.clientY - c.top, free = !step().show.length && !G.done.length; let best = null, bd = 1e9;
  /* the child may bring the part or the finger to the place: both are right */
  H.ok.forEach(s => { const a = G.E.at(s), d = Math.min(Math.hypot(a.x - px, a.y - py), Math.hypot(a.x - px, a.y - fy)); if(d < bd){ bd = d; best = {s, a}; } });
  const lim = Math.max(60, Math.min(110, best.a.r * .65)), tight = Math.max(34, Math.min(64, best.a.r * .4));
  const near = free || bd < (was === best.s ? lim * 1.35 : lim);   /* once caught it does not jump back and forth at the edge */
  if(near) H.near = best.s; gh.hidden = true; H.in = true;
  if(bd < tight && Math.hypot(x - H.x0, e.clientY - H.y0) > 30){ const h = H; G.E.drag(best.s, px, py, !free, step().way || {}); drop(true); put(h.i, h.near); return; }   /* click, by itself */
  G.E.drag(best.s, px, py, near && !free, step().way || {});
}
function up(e){ if(!H || e.pointerId !== H.id) return; const id = H; follow(e.type === "pointercancel" ? H.e || e : e); if(H !== id) return; const h = H; drop(true);
  if(h.near){ put(h.i, h.near); return; } G.E.let();
  if(!h.ok.length){ later(); return; } if(h.on){ G.miss++; shine(); tell(t("miss")); } else if(!h.moved) say(); }
function drop(keepIt){ if(!H) return; const h = H; H = null; cancelAnimationFrame(h.raf); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); h.el.classList.remove("held"); $(".kas-gh").hidden = true; if(keepIt !== true && G) G.E.let(); }

window.KDAssemble = {ON, btn, open, get game(){ return G; }};
})();
