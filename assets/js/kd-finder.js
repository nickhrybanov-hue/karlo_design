/* Karlo_design — the camera helper of the assembly guide (owner, Dec 23 2026: «не понимает, куда идёт эта деталька… наводит на детальку — и показывается, куда её вставить»).
   «📷 Where does this part go?» in the guide (kd-plan-ui.js) opens a full screen: the camera looks at one part on the table, a background thread (kd-finder-core.js)
   compares it with the kit's own drawings, and the child sees its number, the picture of its step and what it goes into. Not sure → up to four drawings to tap.
   No camera → a photo from the phone, or the list of all the parts. Whole units are chosen by eye from pictures: a flat outline cannot tell a 3D unit, and the screen says so.
   The pictures never leave the device: no upload, no server, nothing is kept.
   KDFind = {open(mode), close(), btn(work) → «🧩 I'm building» for a saved kit in the cabinet, build(id)} */
(() => {
"use strict";
const V = "?v=lc1", KEY = "kd_find_ok", $ = (s, r) => (r || document).querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
const TX = {
  ru:{go:"Куда эта деталь?", unit:"Это узел", part:"Деталь", list:"Все детали", x:"Закрыть", build:"Собираю",
    why:"Включу камеру, чтобы посмотреть на твою деталь.", safe:"Картинка остаётся на твоём устройстве: никуда не отправляется и не хранится.", on:"Включить камеру", photo:"Сделать фото", lay:"Положи одну деталь на тёмный стол или лист. Целиком в рамку!",
    learn:"Запоминаю детали твоей модели…", look:"Смотрю…", none:"Не вижу детали. Положи её в рамку.", edge:"Деталь не вся в рамке. Подними телефон выше.", small:"Поднеси телефон ближе.", weak:"Плохо видно край. Положи на тёмное, без яркого света.", unlike:"Не узнаю. Смотри прямо сверху, убери руки.", alike:"Почти получилось! Держи ровно, прямо сверху.",
    denied:"Камера не включилась. Сделай фото или найди деталь в списке.", broke:"Помощник не запустился. Найди деталь в списке.",
    is:"Это деталь {n}!", are:"Это деталь {n}!", same:"Такие детали одинаковые: {l}. Подходит на любое из этих мест.", into:"Вставь в деталь {g}.", intos:"Вставь в детали {g}.", first:"С неё начинаем. Положи на стол.", lone:"Поставь на место, как на картинке.", inu:"Она для узла {q}.",
    now:"Это как раз твой шаг!", later:"Это для шага {b}, а ты сейчас на шаге {a}. Сначала собери всё, что до него.", past:"Это шаг {b}. Он уже позади.", show:"Показать шаг {b}", mine:"К моему шагу {a}", more:"Другая деталь", mu:"Другой узел",
    which:"Какая похожа?", draw:"Какой рисунок на твоей?", hint:"Приложи линейку: длина подписана.", no:"Ни одна", cm:"{n} см", num:"№ {n}", pick:"Нажми на свою деталь.", ul:"Нажми на свой узел.", uh:"Узел объёмный, камера его пока не узнаёт. Выбери по картинке.", nou:"В этой модели нет отдельных узлов.", uis:"Это узел {q}!", us:"Таких узлов {n}, они одинаковые."},
  uk:{go:"Куди ця деталь?", unit:"Це вузол", part:"Деталь", list:"Усі деталі", x:"Закрити", build:"Збираю",
    why:"Увімкну камеру, щоб подивитися на твою деталь.", safe:"Картинка залишається на твоєму пристрої: нікуди не надсилається і не зберігається.", on:"Увімкнути камеру", photo:"Зробити фото", lay:"Поклади одну деталь на темний стіл або аркуш. Цілком у рамку!",
    learn:"Запам’ятовую деталі твоєї моделі…", look:"Дивлюся…", none:"Не бачу деталі. Поклади її в рамку.", edge:"Деталь не вся в рамці. Підніми телефон вище.", small:"Піднеси телефон ближче.", weak:"Погано видно край. Поклади на темне, без яскравого світла.", unlike:"Не впізнаю. Дивись прямо згори, прибери руки.", alike:"Майже вийшло! Тримай рівно, прямо згори.",
    denied:"Камера не ввімкнулася. Зроби фото або знайди деталь у списку.", broke:"Помічник не запустився. Знайди деталь у списку.",
    is:"Це деталь {n}!", are:"Це деталь {n}!", same:"Такі деталі однакові: {l}. Підходить на будь-яке з цих місць.", into:"Встав у деталь {g}.", intos:"Встав у деталі {g}.", first:"З неї починаємо. Поклади на стіл.", lone:"Постав на місце, як на малюнку.", inu:"Вона для вузла {q}.",
    now:"Це якраз твій крок!", later:"Це для кроку {b}, а ти зараз на кроці {a}. Спочатку збери все, що до нього.", past:"Це крок {b}. Він уже позаду.", show:"Показати крок {b}", mine:"До мого кроку {a}", more:"Інша деталь", mu:"Інший вузол",
    which:"Яка схожа?", draw:"Який малюнок на твоїй?", hint:"Приклади лінійку: довжина підписана.", no:"Жодна", cm:"{n} см", num:"№ {n}", pick:"Натисни на свою деталь.", ul:"Натисни на свій вузол.", uh:"Вузол об’ємний, камера його поки не впізнає. Обери за малюнком.", nou:"У цій моделі немає окремих вузлів.", uis:"Це вузол {q}!", us:"Таких вузлів {n}, вони однакові."},
  en:{go:"Where does this part go?", unit:"It is a unit", part:"Part", list:"All parts", x:"Close", build:"I’m building",
    why:"I will turn on the camera to look at your part.", safe:"The picture stays on your device: it is not sent anywhere and not kept.", on:"Turn on the camera", photo:"Take a photo", lay:"Put one part on a dark table or sheet. All of it inside the frame!",
    learn:"Learning the parts of your model…", look:"Looking…", none:"I see no part. Put it inside the frame.", edge:"The part is not all in the frame. Hold the phone higher.", small:"Bring the phone closer.", weak:"The edge is hard to see. Put it on something dark, no bright light.", unlike:"I don’t know this one. Look straight down, hands away.", alike:"Almost! Hold still, straight above.",
    denied:"The camera did not start. Take a photo or find the part in the list.", broke:"The helper did not start. Find the part in the list.",
    is:"This is part {n}!", are:"This is part {n}!", same:"These parts are the same: {l}. It fits any of these places.", into:"Push it into part {g}.", intos:"Push it into parts {g}.", first:"We start with it. Lay it on the table.", lone:"Put it in place like in the picture.", inu:"It is for unit {q}.",
    now:"This is your step right now!", later:"You need it later: in step {b}. You are at step {a}. Build the steps before it first.", past:"This is step {b}. You have already done it.", show:"Show step {b}", mine:"To my step {a}", more:"Another part", mu:"Another unit",
    which:"Which one looks like yours?", draw:"Which drawing is on yours?", hint:"Use a ruler: the length is written.", no:"None of these", cm:"{n} cm", num:"No. {n}", pick:"Tap your part.", ul:"Tap your unit.", uh:"A unit is 3D: the camera cannot recognise it yet. Choose it by the picture.", nou:"This model has no separate units.", uis:"This is unit {q}!", us:"There are {n} units like this, all the same."},
  fi:{go:"Mihin tämä osa kuuluu?", unit:"Se on kokonaisuus", part:"Osa", list:"Kaikki osat", x:"Sulje", build:"Kokoan",
    why:"Käynnistän kameran, jotta näen osasi.", safe:"Kuva pysyy laitteellasi: sitä ei lähetetä eikä tallenneta.", on:"Käynnistä kamera", photo:"Ota kuva", lay:"Laita yksi osa tummalle pöydälle tai arkille. Koko osa kehykseen!",
    learn:"Opettelen mallisi osia…", look:"Katson…", none:"En näe osaa. Laita se kehykseen.", edge:"Osa ei näy kokonaan. Nosta puhelinta ylemmäs.", small:"Tuo puhelin lähemmäs.", weak:"Reuna näkyy huonosti. Laita osa tummalle, vältä kirkasta valoa.", unlike:"En tunnista. Katso suoraan ylhäältä, kädet pois.", alike:"Melkein! Pidä paikallaan, suoraan yläpuolella.",
    denied:"Kamera ei käynnistynyt. Ota kuva tai etsi osa luettelosta.", broke:"Apuri ei käynnistynyt. Etsi osa luettelosta.",
    is:"Tämä on osa {n}!", are:"Tämä on osa {n}!", same:"Nämä osat ovat samanlaisia: {l}. Se sopii mihin tahansa näistä paikoista.", into:"Työnnä se osaan {g}.", intos:"Työnnä se osiin {g}.", first:"Tästä aloitetaan. Laita se pöydälle.", lone:"Aseta paikalleen kuten kuvassa.", inu:"Se kuuluu osakokonaisuuteen {q}.",
    now:"Tämä on juuri sinun vaiheesi!", later:"Tarvitset sitä myöhemmin: vaiheessa {b}. Olet nyt vaiheessa {a}. Kokoa ensin sitä edeltävät vaiheet.", past:"Tämä on vaihe {b}. Olet jo tehnyt sen.", show:"Näytä vaihe {b}", mine:"Omaan vaiheeseeni {a}", more:"Toinen osa", mu:"Toinen kokonaisuus",
    which:"Mikä näyttää samalta?", draw:"Mikä kuvio omassasi on?", hint:"Mittaa viivaimella: pituus on merkitty.", no:"Ei mikään näistä", cm:"{n} cm", num:"nro {n}", pick:"Napauta omaa osaasi.", ul:"Napauta omaa kokonaisuuttasi.", uh:"Osakokonaisuus on kolmiulotteinen: kamera ei vielä tunnista sitä. Valitse itse kuvasta.", nou:"Tässä mallissa ei ole erillisiä osakokonaisuuksia.", uis:"Tämä on osakokonaisuus {q}!", us:"Näitä on {n}, kaikki samanlaisia."}
};
const lang = () => (window.KD && TX[KD.lang] ? KD.lang : "en"), t = (k, o) => String((TX[lang()] || TX.en)[k] || TX.en[k] || k).replace(/\{(\w)\}/g, (_, c) => o && o[c] !== undefined ? o[c] : ""), calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>';

/* ---------- the background thread ---------- */
let bg = null, bgN = 0, kit = null, kitOf = null; const wait = new Map();
const src = f => { const s = [...document.scripts].find(x => (x.getAttribute("src") || "").split("?")[0].endsWith("/" + f)); return s ? s.src : new URL("assets/js/" + f + V, location.href).href; };
function ask(d, move){ return new Promise((ok, no) => {
  if(!bg){ bg = new Worker(new URL("assets/js/kd-finder-core.js" + V, location.href), {name:"kd-finder"}); bg.onmessage = e => { const w = wait.get(e.data.id); wait.delete(e.data.id); if(w) e.data.err ? w[1](new Error(e.data.err)) : w[0](e.data.r); }; bg.onerror = e => { if(e.preventDefault) e.preventDefault(); [...wait.values()].forEach(w => w[1](new Error("worker"))); wait.clear(); if(bg) bg.terminate(); bg = null; kitOf = null; };
    wait.set(++bgN, [() => 0, () => 0]); bg.postMessage({id:bgN, op:"init", libs:["vendor/polygon-clipping.umd.min.js", "kd-sheet.js", "kd-fit.js", "kd-tight.js", "kd-click.js"].map(src)}); }
  wait.set(++bgN, [ok, no]); bg.postMessage(Object.assign({id:bgN}, d), move || []); }); }
/* the kit's shapes: only what the thread needs (a model may carry functions) */
const bare = m => JSON.parse(JSON.stringify({kind:m.kind, moves:m.moves, size:m.size, order:m.order, parts:m.parts}));
function learn(){ const m = window.STUDIO && STUDIO.model; if(!m) return Promise.reject(new Error("no model")); if(kitOf === m && kit) return kit; kitOf = m; return kit = ask({op:"kit", kind:STUDIO.kind, model:bare(m)}).catch(e => { if(kitOf === m) kitOf = null; throw e; }); }

/* ---------- drawings of parts ---------- */
const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.outer.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return [a, b, c - a, d - b]; }, long = p => { const b = box(p); return Math.max(b[2], b[3]); };
function pic(p, room){   /* room = mm across the picture (several drawings in one scale) */
  const [x0, y0, w, h] = box(p), s = Math.max(w, h, room || 0) * 1.12, cx = x0 + w / 2, cy = y0 + h / 2, f = v => v.toFixed(2), P = R => "M" + R.map(q => f(q[0] - cx) + " " + f(cy - q[1])).join("L") + "Z", lw = s / 150;
  const mk = (p.marks || []).map(k => k.k === "line" ? `<path d="${P(k.pts).slice(0, -1)}"/>` : k.k === "poly" ? `<path d="${P(k.pts)}"${k.fill ? ' class="f"' : ""}/>` : k.k === "rings" ? `<path d="${k.rings.map(P).join("")}" fill-rule="evenodd"${k.fill ? ' class="f"' : ""}/>` : k.k === "circle" || k.k === "shield" ? `<circle cx="${f(k.x - cx)}" cy="${f(cy - k.y)}" r="${f(k.r)}"${k.fill ? ' class="f"' : ""}/>` : k.k === "rect" ? `<rect x="${f(k.x - cx)}" y="${f(cy - k.y - k.h)}" width="${f(k.w)}" height="${f(k.h)}"${k.fill ? ' class="f"' : ""}/>` : k.k === "text" ? `<text x="${f(k.x - cx)}" y="${f(cy - k.y)}" font-size="${f(k.size || 4)}">${esc(k.text)}</text>` : "").join("");
  return `<svg class="pfi-svg" viewBox="${f(-s / 2)} ${f(-s / 2)} ${f(s)} ${f(s)}" aria-hidden="true"><path class="pfi-w" fill-rule="evenodd" stroke-width="${f(lw * 1.6)}" d="${P(p.outer) + (p.holes || []).map(P).join("")}"/><g stroke-width="${f(lw)}">${mk}</g></svg>`;
}

/* ---------- the plan: where a part goes ---------- */
let pl = null, M = null;
const at = () => window.KDGuide ? KDGuide.at || 0 : 0, stepOf = i => pl.steps.findIndex(s => s.parts.includes(i)), list = ids => [...new Set(ids.map(i => pl.no[i]))].sort((a, b) => a - b);
const near = L => { const k = at(); return L.includes(k) ? k : L.filter(s => s > k).sort((a, b) => a - b)[0] ?? L.sort((a, b) => b - a)[0]; };   /* the child's own step first, then the next one, then one already done */

/* ---------- the screen ---------- */
let D = null, mode = "part", stream = null, live = 0, busy = false, seen = [], began = 0, sess = null, play = 0, rest = 0, turnNo = 0;
function dialog(){
  if(D) return D; D = document.createElement("dialog"); D.className = "pfi"; D.id = "pfiBox"; document.body.append(D);
  D.addEventListener("close", () => { off(); drop(); document.documentElement.classList.remove("pfi-on"); });
  D.addEventListener("click", e => { const b = e.target.closest("[data-f]"); if(!b) return; const f = b.dataset.f, v = b.dataset.v;
    if(f === "x") D.close(); else if(f === "mode") tab(v); else if(f === "cam"){ try{ localStorage.setItem(KEY, "1"); }catch(x){} camera(); } else if(f === "list") all(); else if(f === "pick") answer(v.split(",").map(Number)); else if(f === "unit") unit(+v); else if(f === "again") tab("part"); else if(f === "step"){ D.close(); KDGuide.go(+v); } });
  D.addEventListener("change", e => { const f = e.target.matches("input[type=file]") && e.target.files[0]; if(f) photo(f); e.target.value = ""; });
  return D;
}
function frame(){
  D.setAttribute("aria-label", t("go")); const tb = (v, s) => `<button type="button" data-f="mode" data-v="${v}" aria-pressed="${mode === v}">${esc(s)}</button>`;
  D.innerHTML = `<header class="pfi-top"><div class="pfi-tabs" role="group">${tb("part", t("part"))}${tb("unit", t("unit"))}</div><button type="button" class="pfi-x" data-f="x" aria-label="${esc(t("x"))}">✕</button></header>
    <div class="pfi-main"><div class="pfi-stage"><video playsinline muted></video><canvas class="pfi-still" hidden></canvas><svg class="pfi-out" aria-hidden="true"></svg><i class="pfi-c" aria-hidden="true"></i></div><section class="pfi-say" aria-live="polite"></section></div>`;
}
const say = h => { $(".pfi-say", D).innerHTML = h; $(".pfi-say", D).scrollTop = 0; };
const file = () => `<label class="pfi-b"><span>${esc(t("photo"))}</span><input type="file" accept="image/*" capture="environment"></label>`, listB = () => `<button type="button" class="pfi-b" data-f="list">${esc(t("list"))}</button>`, safe = () => `<p class="pfi-safe">🔒 ${esc(t("safe"))}</p>`;
async function open(md){
  M = window.STUDIO && STUDIO.model; if(!M || !window.KDPlan) return; pl = KDPlan.plan(M, lang());
  dialog(); mode = md || "part"; document.documentElement.classList.add("pfi-on"); if(!D.open) D.showModal(); learn().catch(() => 0); tab(mode);
}
function tab(v){ off(); drop(); mode = v; frame(); if(v === "unit") return units(); D.dataset.s = "ask"; let ok = false; try{ ok = localStorage.getItem(KEY) === "1"; }catch(e){}
  if(ok) return camera(); say(`<p class="pfi-big">${esc(t("why"))}</p><button type="button" class="pfi-b pfi-pri" data-f="cam">${CAM}<span>${esc(t("on"))}</span></button>${safe()}<div class="pfi-two">${file()}${listB()}</div>`); }
/* everything that eats the battery stops: the camera, the timer, the moving picture */
function off(){ turnNo++; clearTimeout(live); live = 0; busy = false; clearTimeout(rest); if(stream) stream.getTracks().forEach(x => x.stop()); stream = null; if(D){ const v = $("video", D); if(v) v.srcObject = null; } }
function drop(){ cancelAnimationFrame(play); play = 0; }
document.addEventListener("visibilitychange", () => { if(!D || !D.open) return; if(document.hidden){ const was = D.dataset.s; if(was === "live"){ off(); D.dataset.s = "slept"; } } else if(D.dataset.s === "slept") camera(); });
addEventListener("pagehide", off);

async function camera(){
  off(); const my = turnNo; D.dataset.s = "live"; $(".pfi-still", D).hidden = true; $(".pfi-out", D).innerHTML = "";
  say(`<p class="pfi-big">${esc(t("lay"))}</p><p class="pfi-st"><i></i><span>${esc(t("learn"))}</span></p><div class="pfi-two">${file()}${listB()}</div>${safe()}`);
  let s = null; try{ s = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}, width:{ideal:1280}, height:{ideal:720}}, audio:false}); }catch(e){ if(my === turnNo) nocam(); return; }
  if(my !== turnNo || !D.open){ s.getTracks().forEach(x => x.stop()); return; }
  stream = s; const v = $("video", D); v.srcObject = s; try{ await v.play(); }catch(e){}
  try{ await learn(); }catch(e){ if(my === turnNo){ off(); D.dataset.s = "ask"; say(`<p class="pfi-big">${esc(t("broke"))}</p><div class="pfi-two">${listB()}</div>`); } return; } if(my !== turnNo) return;
  status("look"); seen = []; began = performance.now(); loop(my);
}
const nocam = () => { D.dataset.s = "ask"; try{ localStorage.removeItem(KEY); }catch(e){} say(`<p class="pfi-big">${esc(t("denied"))}</p><div class="pfi-two">${file()}${listB()}</div>${safe()}`); };
const status = k => { const e = $(".pfi-st span", D); if(e && e.textContent !== t(k)) e.textContent = t(k); };
const cv = document.createElement("canvas"); cv.id = "pfiWork";
/* what the child sees in the window (the video is cropped to it) → a small picture for the thread. Its lens is counted for the whole picture of the camera */
function grab(v){ const W = v.videoWidth, H = v.videoHeight, r = v.getBoundingClientRect(); if(!W || !r.width) return null; const k = Math.max(r.width / W, r.height / H), sw = r.width / k, sh = r.height / k, z = Math.min(1, 800 / Math.max(sw, sh)), w = Math.round(sw * z), h = Math.round(sh * z); cv.width = w; cv.height = h; const g = cv.getContext("2d", {willReadFrequently:true}); g.drawImage(v, (W - sw) / 2, (H - sh) / 2, sw, sh, 0, 0, w, h); return {d:g.getImageData(0, 0, w, h), w, h, f:.8 * Math.max(W, H) * z / Math.max(w, h)}; }
function loop(my){
  if(my !== turnNo || !stream) return; const v = $("video", D), im = busy ? null : grab(v), t0 = performance.now(); if(!im){ live = setTimeout(() => loop(my), 200); return; } busy = true;
  ask({op:"see", data:im.d.data.buffer, w:im.w, h:im.h, f:im.f}, [im.d.data.buffer]).then(r => { busy = false; if(my !== turnNo) return; frameDone(r, im); if(my !== turnNo) return;
    live = setTimeout(() => loop(my), Math.max(160, 1.2 * (performance.now() - t0))); }, () => { busy = false; if(my === turnNo) live = setTimeout(() => loop(my), 800); });   /* the thread rests longer than it works: a phone stays cool */
}
/* one answer is not an answer: three of the last four must say the same shape and be sure */
function frameDone(r, im){
  const c = r.cands[0]; seen.push({r, sure:r.sure, id:c ? c.cls : -1}); if(seen.length > 24) seen.shift(); const last = seen.slice(-4), win = r.sure && last.filter(s => s.sure && s.id === c.cls).length >= 3;
  outline(r.sure || r.why === "alike" ? c.rings : null, im, r.sure); D.dataset.why = r.why || "sure"; if(win) return found(r, im);
  status(r.sure ? "alike" : r.why || "look");
  /* long enough and the same few shapes every time: let the child choose */
  const A = seen.filter(s => !s.sure && s.r.why === "alike"); if(A.length >= 7 && seen.slice(-3).every(s => s.r.why === "alike")) return choose(A.map(s => s.r), im);
}
function outline(R, im, sure){ const s = $(".pfi-out", D); s.setAttribute("viewBox", `0 0 ${im.w} ${im.h}`); s.setAttribute("preserveAspectRatio", D.dataset.s === "photo" ? "xMidYMid meet" : "xMidYMid slice"); s.classList.toggle("pfi-ok", !!sure); s.innerHTML = R ? `<path d="${R.map(q => "M" + q.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z").join("")}"/>` : ""; }
/* the picture stops at the answer, the camera goes off */
function freeze(im){ const s = $(".pfi-still", D); s.width = im.w; s.height = im.h; s.getContext("2d").drawImage(cv, 0, 0); s.hidden = false; $(".pfi-out", D).setAttribute("preserveAspectRatio", "xMidYMid meet"); }
async function found(r, im){ freeze(im); off(); if(D.dataset.s !== "photo") D.dataset.s = "found"; try{ if(!calm() && navigator.vibrate) navigator.vibrate(40); }catch(e){}
  const K = await learn(), c = K[r.cands[0].cls]; if(c.looks.length > 1) return cards(t("draw"), c.looks); answer(c.parts); }
async function choose(rs, im){
  freeze(im); off(); if(D.dataset.s !== "photo") D.dataset.s = "found"; const K = await learn(), sum = new Map(); rs.forEach(r => K.forEach(c => { const h = r.cands.find(x => x.cls === c.id); sum.set(c.id, (sum.get(c.id) || 0) + Math.min(60, h ? h.E : 60)); }));
  /* the likely ones; among equals the shape of the child's own step comes first */
  const L = [...sum].map(([id, e]) => ({c:K[id], e:e / rs.length - (pl.steps[at()].parts.some(i => K[id].parts.includes(i)) ? 6 : 0)})).sort((a, b) => a.e - b.e).filter((x, i) => i < 2 || x.e < 45).slice(0, 4); outline(null, im);
  cards(t("which"), L.flatMap(x => x.c.looks).slice(0, 4), true);
}
const cap = ids => { const n = list(ids); return t("num", {n:n.length > 3 ? n.slice(0, 2).join(", ") + " … " + n[n.length - 1] : n.join(", ")}); };
const card = (ids, room) => `<button type="button" class="pfi-card" data-f="pick" data-v="${ids.join()}">${pic(M.parts[ids[0]], room)}<b>${esc(t("cm", {n:(long(M.parts[ids[0]]) / 10).toFixed(1).replace(".", lang() === "en" ? "." : ",")}))}</b><small>${esc(cap(ids))}</small></button>`;
function cards(title, L, ruler){ const room = Math.max(...L.map(g => long(M.parts[g[0]]))), R = L.map(g => Math.max(room * (long(M.parts[g[0]]) < room * .4 ? long(M.parts[g[0]]) / room / .4 : 1), 1));
  say(`<h2>${esc(title)}</h2>${ruler ? `<p>${esc(t("hint"))}</p>` : ""}<div class="pfi-grid">${L.map((g, i) => card(g, R[i])).join("")}</div><div class="pfi-two"><button type="button" class="pfi-b" data-f="again">${esc(t("more"))}</button><button type="button" class="pfi-b" data-f="list">${esc(t("no"))}</button></div>`); }
async function all(){ off(); D.dataset.s = "list"; let L; try{ L = (await learn()).flatMap(c => c.looks); }catch(e){ L = M.parts.map((_, i) => [i]); } if(D.dataset.s !== "list") return;
  L = L.slice().sort((a, b) => Math.min(...a.map(stepOf)) - Math.min(...b.map(stepOf))); say(`<h2>${esc(t("list"))}</h2><p>${esc(t("pick"))} ${esc(t("hint"))}</p><div class="pfi-grid pfi-many">${L.map(g => card(g)).join("")}</div>`); }

/* a photo from the phone (no camera in the page, or not allowed) */
async function photo(f){
  off(); const my = turnNo; D.dataset.s = "photo"; say(`<p class="pfi-st"><i></i><span>${esc(t("look"))}</span></p>`);
  try{ const u = URL.createObjectURL(f), im = new Image(); im.src = u; await im.decode(); URL.revokeObjectURL(u); await learn(); if(my !== turnNo) return; const z = Math.min(1, 960 / Math.max(im.naturalWidth, im.naturalHeight)); cv.width = Math.round(im.naturalWidth * z); cv.height = Math.round(im.naturalHeight * z); const g = cv.getContext("2d", {willReadFrequently:true}); g.drawImage(im, 0, 0, cv.width, cv.height); const d = g.getImageData(0, 0, cv.width, cv.height), I = {w:cv.width, h:cv.height}; freeze(I);
    const r = await ask({op:"see", data:d.data.buffer, w:I.w, h:I.h, f:.8}, [d.data.buffer]); if(my !== turnNo) return; D.dataset.why = r.why || "sure"; outline(r.sure ? r.cands[0].rings : null, I, r.sure); if(r.sure) return found(r, I); if(r.why === "alike") return choose([r], I);
    say(`<p class="pfi-big">${esc(t(r.why || "none"))}</p><p>${esc(t("lay"))}</p><div class="pfi-two">${file()}${listB()}</div>`); }
  catch(e){ if(my === turnNo) say(`<p class="pfi-big">${esc(t("broke"))}</p><div class="pfi-two">${file()}${listB()}</div>`); }
}

/* ---------- the answer ---------- */
function place(k, extra){   /* what to do now: the child's step, a later one, one already done */
  const a = at(), b = k + 1; return k === a ? `<p class="pfi-now">⭐ ${esc(t("now"))}</p>${extra}<button type="button" class="pfi-b pfi-pri" data-f="step" data-v="${k}">${esc(t("show", {b}))}</button>`
    : k > a ? `${extra}<p class="pfi-later">⏳ ${esc(t("later", {a:a + 1, b}))}</p><button type="button" class="pfi-b pfi-pri" data-f="step" data-v="${a}">${esc(t("mine", {a:a + 1}))}</button><button type="button" class="pfi-b" data-f="step" data-v="${k}">${esc(t("show", {b}))}</button>`
    : `${extra}<p class="pfi-later">${esc(t("past", {b}))}</p><button type="button" class="pfi-b pfi-pri" data-f="step" data-v="${k}">${esc(t("show", {b}))}</button>`; }
const goes = s => { const g = list(s.to || []); return s.kind === "base" ? t("first") : g.length ? t(g.length > 1 ? "intos" : "into", {g:g.join(", ")}) : t("lone"); };
const view = p => `<div class="pfi-pic">${p ? pic(p) : ""}<canvas width="960" height="660" hidden aria-hidden="true"></canvas><div class="pfi-ov"></div></div>`;
function answer(ids){
  off(); const S = [...new Set(ids.map(stepOf))].filter(k => k >= 0); if(!S.length) return; const k = near(S), s = pl.steps[k], mine = ids.filter(i => s.parts.includes(i)), i = mine[0], L = list(ids), unit = s.node ? `<p>🧩 ${esc(t("inu", {q:s.node}))}</p>` : "";
  D.dataset.s = D.dataset.s === "live" ? "found" : D.dataset.s; D.dataset.no = pl.no[i]; D.dataset.step = k;
  say(`<h2>${esc(t("is", {n:pl.no[i]}))}</h2>${view(M.parts[i])}<p class="pfi-big">${esc(goes(s))}</p>${unit}${L.length > 1 ? `<p>${esc(t("same", {l:short(L)}))}</p>` : ""}${place(k, "")}<button type="button" class="pfi-b" data-f="again">${esc(t("more"))}</button>`); fly(s);
}
const short = L => { const o = []; for(let i = 0; i < L.length; i++){ let j = i; while(L[j + 1] === L[j] + 1) j++; if(j - i > 1){ o.push(L[i] + "–" + L[j]); i = j; } else o.push(L[i]); } return o.join(", "); };
/* the part flies to its place: the same picture as in the guide */
async function pictures(){ if(window.KD3D && (!window.KDR || !window.ST3D)){ KD3D.load().catch(() => 0); for(let i = 0; i < 60 && !window.KDR; i++) await new Promise(r => setTimeout(r, 150)); } if(!window.KDR || !KDR.ok || !KDR.guide) return null; if(sess && sess.m === M) return sess.g; if(sess) sess.g.drop(); sess = null; const look = STUDIO.look || {}, m = M, g = await KDR.guide(m, {wood:look.wood, wheel:look.wheel}); sess = {m, g}; return g; }
async function fly(s){
  drop(); const my = turnNo; let g = null; try{ g = await pictures(); }catch(e){} const P = $(".pfi-pic", D); if(!g || my !== turnNo || !P) return; const c = $("canvas", P), ov = $(".pfi-ov", P), sv = $("svg", P), x = c.getContext("2d"), r = g.set(s, 960, 660, 92);
  if(sv) sv.remove(); c.hidden = false; ov.innerHTML = g.over(r, i => pl.no[i]); g.draw(x, r.arrows.length ? 0 : 1); if(!r.arrows.length || calm()) return; const t0 = performance.now(); let was = 0;
  const tick = n => { if(my !== turnNo || !D.open || !c.isConnected) return; const e = n - t0, u = e % 3800, v = u < 1400 ? 0 : u < 2700 ? (u - 1400) / 1300 : 1; if(e > 3800 * 4){ g.set(s, 960, 660, 92); g.draw(x, 0); ov.style.opacity = 1; return; } ov.style.opacity = v ? 0 : 1; if(v !== was){ g.draw(x, v); was = v; } play = requestAnimationFrame(tick); }; play = requestAnimationFrame(tick);
}
/* ---------- units: chosen by eye ---------- */
const putAt = q => pl.steps.findIndex(s => s.kind === "unit" && s.of === q);
async function units(){
  D.dataset.s = "list"; const N = pl.nodes.map(n => ({n, k:putAt(n.q)})).filter(x => x.k >= 0), a = at(); if(!N.length) return say(`<p class="pfi-big">${esc(t("nou"))}</p><button type="button" class="pfi-b" data-f="again">${esc(t("part"))}</button>`);
  N.sort((x, y) => (x.k < a) - (y.k < a) || x.k - y.k); say(`<h2>${esc(t("ul"))}</h2><p>${esc(t("uh"))}</p><div class="pfi-grid pfi-many">${N.map(({n}) => `<button type="button" class="pfi-card pfi-u" data-f="unit" data-v="${n.q}"><span class="pfi-im"></span><b>${esc(pl.tx.node.replace("{q}", n.q))}${n.times > 1 ? " · × " + n.times : ""}</b></button>`).join("")}</div>`);
  const my = turnNo; let g = null; try{ g = await pictures(); }catch(e){} if(!g) return;
  for(const {n} of N){ if(my !== turnNo) return; const e = $(`.pfi-u[data-v="${n.q}"] .pfi-im`, D); if(!e) return; const r = g.still({kind:"base", parts:[], look:[], put:[], to:[], show:n.copies[0], way:{}}, 420, 320, 0, () => null); e.innerHTML = `<img alt="" src="${r.url}">`; await new Promise(q => setTimeout(q, 0)); }
}
function unit(q){ const k = putAt(q), s = pl.steps[k], n = pl.nodes.find(x => x.q === q); if(!s) return; D.dataset.step = k; D.dataset.unit = q; say(`<h2>${esc(t("uis", {q}))}</h2>${view()}<p class="pfi-big">${esc(goes(s))}</p>${s.node ? `<p>🧩 ${esc(t("inu", {q:s.node}))}</p>` : ""}${n.times > 1 ? `<p>${esc(t("us", {n:n.times}))}</p>` : ""}${place(k, "")}<button type="button" class="pfi-b" data-f="mode" data-v="unit">${esc(t("mu"))}</button>`); fly(s); }

/* ---------- ways in ---------- */
/* the guide was drawn (kd-plan-ui.js): the big button under «Next» and one at the top */
document.addEventListener("kp:draw", () => { const b = window.KDGuide && KDGuide.box; if(!b || !window.Worker) return; b.querySelectorAll(".pfi-go").forEach(x => x.remove()); const h = `<button type="button" class="pfi-go">${CAM}<span>${esc(t("go"))}</span></button>`, one = $(".kp-one .kp-tx", b), top = $(".kp-note", b); if(one) one.insertAdjacentHTML("afterend", h); if(top) top.insertAdjacentHTML("beforebegin", h); });
document.addEventListener("click", e => { if(e.target.closest(".pfi-go")) return open(); const b = e.target.closest("[data-build]"); if(b){ e.preventDefault(); build(b.dataset.build); } });
/* the cabinet: «🧩 I'm building» on a kit the child has got → that exact piece, its guide at the step where the child stopped */
const btn = w => w && w.id && w.design && w.design.go === "kit" && window.STM && STM.KINDS[w.design.kind] ? `<button type="button" class="btn pfi-bld" data-build="${esc(w.id)}">🧩 <span>${esc(t("build"))}</span></button>` : "";
async function build(id){ if(!window.KDStudentMake || !KDStudentMake.open(id)) return; if(STUDIO.ready) await STUDIO.ready(); for(let i = 0; i < 100 && !STUDIO.model; i++) await new Promise(r => setTimeout(r, 150)); if(window.KDGuide && KDGuide.open) KDGuide.open(); }
window.KDFind = {get last(){ return seen.length ? seen[seen.length - 1].r : null; }, open, close:() => D && D.close(), btn, build, TX};
})();
