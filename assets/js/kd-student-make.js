/* Karlo_design — the student's cabinet, part 4: «Get ready for the class / Make your own model».
   studio.html (#me): a big button in #scActions → a wish window: the child writes what to make (домик, машинка, коробочка…)
   or taps a ready kind. The window REUSES the design search of the page (design-search.js: the #ss block is moved into the
   window while it is open, so it is the same 10 versions, joystick and «Choose this one»). «Choose» opens the existing
   editor with that item's own settings: a studio kit below (window.STUDIO), a box in box.html (#s=…).
   In the editor «Add to my works» saves a work for the parent to confirm (status "parent", no star):
     {id, name:{en,fi,ru,uk}, kind, design:{go:"kit", kind, params} | {go:"box", s, hide}, specs:[[label, value]…],
      sheets (the builder's own 300×300 nesting), thumb (JPEG/WebP ≤ 40 KB), status:"parent", created}
   then fires document event «kd:student-work» {detail:{id}} and goes back to the cabinet (#me) with a short note.
   box.html loads this file too (with kd-student-config.js + kd-student.js, which only keep the data there):
   the button shows when the box came from this window, saves through KDStudent.update and returns to studio.html#me.
   window.KDStudentMake.open(work | id) reopens a saved work in its editor; any [data-sc-open="<id>"] does the same. */
(() => {
"use strict";
const TX = {
  en:{tap:"Tap the picture you like", s1:"Choose", s2:"Make it yours", s3:"Save", lv1:"Easy", lv2:"Medium", lv3:"Tricky", other:"Another one", free:"Change it any way you like", fin:"Done! Save it",
    lead2:"Choose what you will make: a car, a little house or a box. Then set it up in the builder.", go:"Get ready for the class", go2:"Make your own model", t:"What would you like to make?",
    lead:"Write it in your own words — a little house, a car, a box, anything. Karlo draws 10 versions, you choose one.",
    or:"Or tap one:", x:"Close", add:"Add to my works", adding:"Saving…", addeda:"Added to «My works». Now check it and confirm it: tap the card.", addedf:"Added. It is your task now: make it in class and add a photo.", added:"Added to «My works». Now a parent has to confirm it — then it becomes your task for the class.",
    full:"The browser memory is full: the work was not saved.", none:"Open a model in the editor first.",
    box:"Keepsake box", combo:"Combo box", chest:"Chest of drawers", caddy:"Desk organiser", type:"Type", pat:"Pattern", text:"Engraving", drawers:"Drawers", div:"Compartments", parts:"Parts", special:"Special order"},
  fi:{tap:"Napauta kuvaa, josta pidät", s1:"Valitse", s2:"Muokkaa", s3:"Tallenna", lv1:"Helppo", lv2:"Keskitaso", lv3:"Haastava", other:"Valitse toinen", free:"Muokkaa mallia niin kuin haluat", fin:"Valmis! Tallenna",
    lead2:"Valitse, mitä teet: auto, pieni talo tai rasia. Sitten muokkaat sen rakentajassa.", go:"Valmistaudu tunnille", go2:"Tee oma malli", t:"Mitä haluaisit tehdä?",
    lead:"Kirjoita omin sanoin — pieni talo, auto, rasia, mitä vain. Karlo piirtää 10 versiota, sinä valitset yhden.",
    or:"Tai napauta:", x:"Sulje", add:"Lisää omiin töihin", adding:"Tallennetaan…", addeda:"Lisätty omiin töihin. Tarkista ja vahvista se nyt: napauta korttia.", addedf:"Lisätty. Tämä on nyt tehtäväsi: tee se tunnilla ja lisää kuva.", added:"Lisätty «Omiin töihin». Nyt vanhemman pitää vahvistaa se — sitten siitä tulee tehtäväsi tunnille.",
    full:"Selaimen muisti on täynnä: työtä ei tallennettu.", none:"Avaa ensin malli editoriin.",
    box:"Lipas", combo:"Yhdistelmälipas", chest:"Laatikosto", caddy:"Järjestelijä", type:"Tyyppi", pat:"Kuvio", text:"Kaiverrus", drawers:"Laatikot", div:"Lokerot", parts:"Osia", special:"Erikoistilaus"},
  ru:{tap:"Нажми на картинку, которая нравится", s1:"Выбери", s2:"Настрой", s3:"Сохрани", lv1:"Легко", lv2:"Средне", lv3:"Сложно", other:"Выбрать другое", free:"Меняй всё, что хочешь", fin:"Готово! Сохранить",
    lead2:"Выбери, что будешь делать: машинку, домик или шкатулку. Потом настроишь её в конструкторе.", go:"Подготовиться к мастер-классу", go2:"Создать свою модель", t:"Что ты хочешь сделать?",
    lead:"Напиши своими словами — домик, машинку, шкатулку, что угодно. Карло нарисует 10 вариантов, а ты выберешь один.",
    or:"Или выбери сразу:", x:"Закрыть", add:"Добавить в мои работы", adding:"Сохраняю…", addeda:"Добавлено в «Мои работы». Теперь проверьте и подтвердите: нажмите на карточку.", addedf:"Добавлено. Это теперь твоё задание: сделай на занятии и добавь фото.", added:"Добавлено в «Мои работы». Теперь родитель должен подтвердить — и это станет твоим заданием на мастер-класс.",
    full:"Память браузера заполнена: работа не сохранилась.", none:"Сначала открой модель в редакторе.",
    box:"Шкатулка", combo:"Комбо-шкатулка", chest:"Комод", caddy:"Органайзер", type:"Тип", pat:"Узор", text:"Надпись", drawers:"Ящики", div:"Отсеки", parts:"Деталей", special:"Особый заказ"},
  uk:{tap:"Натисни на картинку, яка подобається", s1:"Обери", s2:"Налаштуй", s3:"Збережи", lv1:"Легко", lv2:"Середньо", lv3:"Складно", other:"Обрати інше", free:"Змінюй усе, що хочеш", fin:"Готово! Зберегти",
    lead2:"Обери, що робитимеш: машинку, будиночок або скриньку. Потім налаштуєш її в конструкторі.", go:"Підготуватися до майстер-класу", go2:"Створити свою модель", t:"Що ти хочеш зробити?",
    lead:"Напиши своїми словами — будиночок, машинку, скриньку, що завгодно. Карло намалює 10 варіантів, а ти обереш один.",
    or:"Або обери одразу:", x:"Закрити", add:"Додати до моїх робіт", adding:"Зберігаю…", addeda:"Додано до «Моїх робіт». Тепер перевірте й підтвердьте: натисніть на картку.", addedf:"Додано. Це тепер твоє завдання: зроби на занятті й додай фото.", added:"Додано до «Моїх робіт». Тепер батьки мають підтвердити — і це стане твоїм завданням на майстер-клас.",
    full:"Пам'ять браузера заповнена: роботу не збережено.", none:"Спершу відкрий модель у редакторі.",
    box:"Скринька", combo:"Комбо-скринька", chest:"Комод", caddy:"Органайзер", type:"Тип", pat:"Візерунок", text:"Напис", drawers:"Шухляди", div:"Відділення", parts:"Деталей", special:"Особливе замовлення"}
};
const LANGS = ["en", "fi", "ru", "uk"];
/* the button and the note also live in the cabinet's own text pass (kd-student.js applyTexts → KD.t): sc_mk_* via STUDIO_DICT */
window.STUDIO_DICT = window.STUDIO_DICT || {};
LANGS.forEach(l => { window.STUDIO_DICT[l] = Object.assign(window.STUDIO_DICT[l] || {}, {sc_mk_go:TX[l].go, sc_mk_go2:TX[l].go2, sc_mk_add:TX[l].add, sc_mk_parts:TX[l].parts}); });

const L = () => (window.KD && KD.lang) || "en";
const tx = (k, l) => (TX[l || L()] || TX.en)[k];
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const calm = () => !!(window.KD && KD.reduce && KD.reduce.matches);
const uid = () => "mk" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const MM = () => /^(ru|uk)$/.test(L()) ? "мм" : "mm";
const FLAG = "kd_sc_make", DONE = "kd_sc_added";   /* sessionStorage: «this box came from the wish window» / «a work was just added on box.html» */
const ss = {get(k){ try{ return JSON.parse(sessionStorage.getItem(k) || "null"); }catch(e){ return null; } },
  set(k, v){ try{ sessionStorage.setItem(k, JSON.stringify(v)); }catch(e){} }, rm(k){ try{ sessionStorage.removeItem(k); }catch(e){} }};
const b64 = s => { const u = new TextEncoder().encode(s); let b = ""; u.forEach(c => { b += String.fromCharCode(c); }); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const go = href => { if(window.KD && KD.leave) KD.leave(href); else location.href = href; };

/* a small picture for the cabinet: ≤ 40 KB, WebP where the browser can, else JPEG */
function thumb(src, w){
  return new Promise(res => {
    if(!src) return res("");
    const im = new Image();
    im.onload = () => {
      const W = w || 320, H = Math.round(W * .75), c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d"), s = Math.min(W / im.naturalWidth, H / im.naturalHeight);
      g.fillStyle = "#16110c"; g.fillRect(0, 0, W, H);
      g.drawImage(im, (W - im.naturalWidth * s) / 2, (H - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
      const type = c.toDataURL("image/webp", .6).startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
      let q = .8, out = c.toDataURL(type, q);
      while(out.length > 40000 && q > .3){ q -= .1; out = c.toDataURL(type, q); }
      res(out.length > 40000 ? "" : out);
    };
    im.onerror = () => res("");
    im.src = src;
  });
}
/* REP: the parent pressed «Change» on a work under review — the new version replaces it (same place in «My works») */
const REP = "kd_sc_replace";
const held = k => !!window.KDLevel && !KDLevel.ok(k);   /* the piece opens at a higher level (kd-levels.js) */
function save(work){
  if(!window.KDStudent) return false;
  const rp = ss.get(REP);
  /* the changed version keeps its id and day: for the core it is the same work, not a second one */
  const ok = KDStudent.update(S => { const o = rp && S.works.find(x => x && x.id === rp && x.status === "parent"); if(o){ const id = o.id, at = o.created; Object.keys(o).forEach(k => delete o[k]); Object.assign(o, work, {id, created:at}); work.id = id; } else if(!S.works.some(x => x && x.id === work.id)) S.works.push(work); });
  if(ok) ss.rm(REP);
  return ok;
}
/* one piece at a time, one a week: the window says why (kd-week.js). In the frame of «My workshop» the page around it knows better */
const wait = () => { let W = window.KDWeek; try{ if(parent !== window && parent.KDWeek) W = parent.KDWeek; }catch(e){} return !!(W && W.stop(null, ss.get(REP))); };
const fired = id => document.dispatchEvent(new CustomEvent("kd:student-work", {detail:{id}}));

/* ================= box.html ================= */
if(document.getElementById("bxStage")){
  const flag = ss.get(FLAG);
  const EMB = document.documentElement.classList.contains("embed");   /* inside «My workshop» (kd-studio-box.js) */
  if(EMB){ const send = () => { const m = document.querySelector("main"); parent.postMessage({kd:"box-h", h:Math.ceil(m ? m.getBoundingClientRect().height : document.body.scrollHeight)}, location.origin); };
    if("ResizeObserver" in window) new ResizeObserver(send).observe(document.body); addEventListener("load", send); setTimeout(send, 800); }
  if(!EMB && (!flag || (!/(?:^#|&)s=/.test(location.hash) && !flag.fresh))) return;   /* fresh: a new box picked in the wish window */
  const start = () => {
    /* embedded: the button stands on its own above the builder (the side panel scrolls and would hide it) */
    const from = EMB ? $("#build .kc") : ($(".bx-from") || $(".bx-tabs")); if(!from) return;
    const w = document.createElement("div"); w.className = "skm-bx";
    w.innerHTML = `<button type="button" class="btn pri skm-add" id="skmAdd"><span></span><span class="ar"></span></button><p class="note skm-msg" role="status" aria-live="polite"></p>`;
    if(EMB) from.before(w); else from.after(w);
    const b = $("#skmAdd"), put = () => { const h = held("box"); $("span", b).textContent = h ? "🔒 " + KDLevel.at("box") : tx("add"); b.classList.toggle("kd-locked", h); };
    document.addEventListener("kd:level", () => { if(!b.disabled) put(); });
    put(); if(window.KD && KD.onLang) KD.onLang(put);
    b.addEventListener("click", async () => {
      const X = window.BX, M = X && X.model && X.model();
      if(!M){ $(".skm-msg", w).textContent = tx("none"); return; }
      if(held("box")){ $(".skm-msg", w).textContent = KDLevel.why("box", tx("box")); return; }
      if(wait()) return;
      b.disabled = true; $("span", b).textContent = tx("adding");
      const S = X.state, p = M.p, chest = S.type === "chest", bt = S.type === "lid" ? "box" : S.type, Ly = X.layout(M);
      const nm = {}; LANGS.forEach(l => { nm[l] = tx(bt, l) + (S.text && S.text.trim() ? " «" + S.text.trim() + "»" : ""); });
      const specs = [["sc_size", `${S.W} × ${S.D} × ${p.HT || p.H} ${MM()}`], [tx("type"), KD.t(bt)]];
      if(S.type !== "lid") specs.push([tx("drawers"), String(S.drawers)]);
      if(!chest && (S.dv.length || S.dh.length)) specs.push([tx("div"), String((S.dv.length + 1) * (S.dh.length + 1))]);
      if(S.pat && S.pat !== "none") specs.push([tx("pat"), KD.t("p_" + S.pat)]);
      if(S.text && S.text.trim() && S.faces && S.faces.length) specs.push([tx("text"), "«" + S.text.trim() + "»"]);
      if(!Ly.sheets) specs.push([tx("special"), "> 280 × 280 " + MM()]);
      let png = ""; try{ png = X.png() || ""; }catch(e){}
      const work = {id:uid(), name:nm, kind:chest ? "chest" : "box",
        design:{go:"box", s:JSON.parse(JSON.stringify(S)), hide:flag && Array.isArray(flag.hide) ? flag.hide : []},
        specs, sheets:Ly.sheets ? Ly.n : 0, thumb:await thumb(png, 320), status:"parent", created:Date.now()};
      if(!save(work)){ work.thumb = ""; if(!save(work)){ $(".skm-msg", w).textContent = tx("full"); b.disabled = false; put(); return; } }
      fired(work.id);
      ss.rm(FLAG); ss.set(DONE, {id:work.id});
      if(EMB) parent.postMessage({kd:"box-added", id:work.id}, location.origin); else go("studio.html#me");
    });
  };
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(start)); else setTimeout(start);
  return;
}

/* ================= studio.html ================= */
const me = document.getElementById("me");
if(!me) return;
const KN = {lamp:"💡", car:"🚗", moto:"🏍️", bike:"🚲", dino:"🦖", plane:"✈️", tree:"🎄", house:"🏠", room:"☕", park:"🎡", blaster:"🎯", tank:"🛡️", track:"⛓️", stadium:"🏟️", loco:"🚂", cryptex:"🔐", vinci:"🧭", beat:"🥁", flyer:"🪽", ship:"🚢", box:"📦", chest:"🗄️", stand:"📱", shelf:"📚", feeder:"🐦", tray:"🍽️", figure:"🦒"};
/* how hard: by the number of parts of the ready model (1 up to 25, 2 up to 55, 3 more); the easy ones come first */
const LV = {tray:1, figure:1, stand:1, box:1, shelf:1, feeder:1, tree:1, lamp:1, chest:1, dino:1, house:1, plane:1, moto:2, bike:2, car:2, ship:3, room:3, tank:3, park:3, blaster:2, track:3, stadium:3, loco:3, cryptex:3, vinci:3, beat:3, flyer:3};
const PIC = {box:"st-box.webp"}; ["lamp", "car", "moto", "bike", "dino", "plane", "tree", "house", "tank", "ship", "room", "park", "blaster", "track", "stadium", "loco", "cryptex", "vinci", "beat", "flyer"].forEach(k => { PIC[k] = "kits/" + k + ".webp"; });
let dlg = null, home = null, made = false, lastMsg = "";
const SD = l => (window.STUDIO && STUDIO.D && STUDIO.D[l]) || {};
const kname = (k, l) => /^(box|chest|caddy)$/.test(k) ? tx(k, l) : (SD(l)["k_" + k] || (SD("en")["k_" + k]) || k);
/* «My workshop» for the children has no AI search (it lives in the master's lab.html): only these, opened straight away */
const KIDS = ["car", "moto", "bike", "plane", "house", "box"];
const noSearch = () => !document.getElementById("ss");
const picks = () => noSearch() ? (window.KDKids ? KDKids.list().concat("box") : KIDS).filter(k => k === "box" || (window.STM && STM.KINDS[k])) : Object.keys(KN).filter(k => /^(box|chest)$/.test(k) || (window.STM && STM.KINDS[k]));

/* the big button (and the note after a save) in the cabinet's empty slot */
function actions(){
  const a = document.getElementById("scActions"); if(!a) return;
  if(!$("#skmGo", a)){
    a.insertAdjacentHTML("beforeend", `<button type="button" class="btn pri skm-go" id="skmGo" aria-haspopup="dialog"><span class="skm-gi" aria-hidden="true"><img src="assets/img/kits/house-s.webp" alt="" width="220" height="165" decoding="async"></span><span class="skm-gt"><b data-i18n="sc_mk_go2"></b><small data-i18n="sc_mk_go"></small></span><span class="ar"></span></button><p class="note skm-done" id="skmDone" role="status" aria-live="polite"></p>`);
    $("#skmGo", a).addEventListener("click", open);
  }
  $("#skmGo b", a).textContent = tx("go2"); $("#skmGo small", a).textContent = tx("go");
  $("#skmDone", a).textContent = lastMsg ? tx(window.KDC && KDC.user && KDC.nopc ? KDC.nopay ? "addedf" : "addeda" : "added") : "";
}
document.addEventListener("kd:student", actions);

function dialog(){
  if(dlg) return dlg;
  dlg = document.createElement("dialog"); dlg.className = "skm"; dlg.setAttribute("aria-labelledby", "skmT");
  dlg.innerHTML = `<div class="skm-in"><div class="skm-hd"><h2 class="skm-t" id="skmT" tabindex="-1" autofocus></h2><button type="button" class="skm-x" id="skmX"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <ol class="skm-st" id="skmSt"></ol><p class="skm-lead" id="skmLead"></p><div class="skm-ss" id="skmSs"></div>
    <p class="skm-or" id="skmOr"></p><div class="skm-picks" id="skmPicks" role="group" aria-labelledby="skmOr"></div></div>`;
  /* the quick picks go right under the field, above the ten versions */
  dlg.addEventListener("submit", () => follow(), true);
  document.body.appendChild(dlg);
  $("#skmX", dlg).addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", restore);
  dlg.addEventListener("click", e => {
    if(e.target === dlg){ dlg.close(); return; }   /* a tap on the backdrop */
    const p = e.target.closest("[data-skm]");
    if(p){ if(noSearch()) direct(p.dataset.skm); else ask(kname(p.dataset.skm, L())); return; }
    /* the order window and «Choose this one» leave this window: close it first, the search goes on with its own code */
    if(e.target.closest("[data-order]")) dlg.close();
    if(e.target.closest(".ds-pick")) chosen();
  }, true);
  dlg.addEventListener("keydown", e => { if(e.key === "Enter" && e.target.closest(".sj-knob")) chosen(); }, true);
  return dlg;
}
function texts(){
  if(!dlg) return;
  $("#skmT", dlg).textContent = tx("t"); $("#skmLead", dlg).textContent = tx(noSearch() ? "tap" : "lead"); $("#skmOr", dlg).textContent = noSearch() ? "" : tx("or");
  $("#skmX", dlg).setAttribute("aria-label", tx("x")); dlg.classList.toggle("skm-kids", noSearch());
  $("#skmSt", dlg).innerHTML = steps(1);
  /* many pieces: under the names of their groups (kd-picker.js), easy ones first in each */
  const all = picks(), gr = window.KDPick && all.length > 8 ? k => KDPick.place(k).gi : () => 0; let gn = -1;
  $("#skmPicks", dlg).innerHTML = all.map((k, i) => [k, i]).sort((a, b) => gr(a[0]) - gr(b[0]) || (LV[a[0]] || 2) - (LV[b[0]] || 2) || a[1] - b[1]).map(([k]) => { const v = LV[k] || 2, hd = window.KDPick && all.length > 8 && gr(k) !== gn ? `<p class="skm-gr">${esc(KDPick.name(k))}</p>` : ""; gn = gr(k);
    return hd + `<button type="button" class="skm-p" data-skm="${k}"><span class="skm-im">${PIC[k] ? `<img src="assets/img/${PIC[k]}" alt="" width="900" height="675" decoding="async"${k === "box" ? ' class="skm-nz"' : ""}>` : `<i aria-hidden="true">${KN[k]}</i>`}${window.KDLevel ? KDLevel.badge(k) : ""}</span><b>${esc(kname(k, L()))}</b><small class="skm-lv" data-v="${v}"><i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i>${esc(tx("lv" + v))}</small></button>`; }).join("");
}
/* the way in three steps: choose → make it yours → save (in the window step 1, above the builder step 2) */
const steps = n => ["s1", "s2", "s3"].map((k, i) => `<li${i + 1 === n ? ' class="on" aria-current="step"' : i + 1 < n ? ' class="ok"' : ""}><i aria-hidden="true">${i + 1 < n ? "✓" : i + 1}</i><span>${esc(tx(k))}</span></li>`).join("");
let bar = null, barBox = false;
function way(box){
  if(!noSearch()) return; const b = document.getElementById("stBuilder"); if(!b) return;
  if(box !== undefined) barBox = box;
  if(!bar){ bar = document.createElement("div"); bar.className = "skm-way"; bar.innerHTML = '<ol class="skm-st"></ol><p></p><div><button type="button" class="btn" data-w="other"></button><button type="button" class="btn pri skm-add" data-w="fin"></button></div>';
    b.before(bar);
    bar.addEventListener("click", e => { const w = e.target.closest("[data-w]"); if(!w) return; if(w.dataset.w === "other") open(); else document.getElementById("skmAdd").click(); }); }
  $("ol", bar).innerHTML = steps(2); const kd = window.STUDIO && STUDIO.kind, hold = !barBox && kd && held(kd); $("p", bar).textContent = hold ? KDLevel.why(kd, kname(kd, L())) : tx("free"); $("[data-w=other]", bar).textContent = "‹ " + tx("other"); const f = $("[data-w=fin]", bar); f.textContent = hold ? "🔒 " + KDLevel.at(kd) : tx("fin"); f.classList.toggle("kd-locked", !!hold); f.hidden = barBox;   /* the box has its own button in its frame */
}
const toWay = () => { const el = bar || document.getElementById("stStage") || document.getElementById("make"); if(el) el.scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"start"}); };
/* the search block of the page goes into the window and back (same element: its own listeners and state stay) */
function open(){
  lastMsg = ""; actions();
  const host = document.getElementById("ss");
  dialog(); texts();
  if(host && !home){ home = document.createComment("ss"); host.before(home); $("#skmSs", dlg).append(host); }
  const f = host && host.querySelector("form"), pk = $("#skmPicks", dlg);
  if(f){ f.after($("#skmOr", dlg), pk); }
  dlg.showModal();
  const q = document.getElementById("dsQ");
  if(q && !matchMedia("(max-width:700px)").matches) setTimeout(() => q.focus({preventScroll:true}), calm() ? 0 : 60);
}
/* after a request: bring the ten versions, the joystick and «Choose» into view inside the window */
function follow(){
  let n = 0;
  const step = () => {
    const r = dlg.querySelector(".ds-res"), m = dlg.querySelector(".ds-msg");
    if(r && !r.hidden && m){ const top = m.getBoundingClientRect().top - dlg.getBoundingClientRect().top + dlg.scrollTop - 8;
      dlg.scrollTo({top:Math.max(0, top), behavior:calm() ? "auto" : "smooth"}); return; }
    if(++n < 40) setTimeout(step, 100);
  };
  setTimeout(step, 60);
}
function restore(){
  const host = document.getElementById("ss");
  if(host && dlg){ $(".skm-in", dlg).append($("#skmOr", dlg), $("#skmPicks", dlg)); }
  if(home && host){ home.replaceWith(host); home = null; }
}
function ask(q){
  const inp = document.getElementById("dsQ"), f = inp && inp.form; if(!f) return;
  inp.value = q; inp.dispatchEvent(new Event("input", {bubbles:true}));
  f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit", {cancelable:true}));
}
/* no search on the page: a pick opens its builder at once (the box: box.html, with «Add to my works») */
function direct(k){
  dlg.close();
  if(k === "box"){ if(window.KDStudioBox){ KDStudioBox.open(); way(true); setTimeout(toWay, 60);
    /* the frame grows while it loads and moves the page: come back to the steps once, unless the child has already scrolled */
    const f = $(".st-boxf"); let own = false; ["touchstart", "wheel", "keydown"].forEach(v => addEventListener(v, () => { own = true; }, {once:true, passive:true})); if(f) f.addEventListener("load", () => setTimeout(() => { if(!own && barBox) toWay(); }, 900), {once:true}); return; } ss.set(FLAG, {hide:[], fresh:true, demo:/[?&]demo=student\b/.test(location.search)}); go("box.html"); return; }
  if(!window.STUDIO || !STM.KINDS[k]) return;
  if(window.KDStudioBox) KDStudioBox.close();
  const smp = window.KDKids && KDKids.sample && KDKids.sample(k); if(smp) STUDIO.openExact(k, smp); else STUDIO.open(k);   /* the master's sample first */
  if(window.KD3D) KD3D.load().catch(() => 0); made = true; mark(); way(false); toWay();
}
/* «Choose this one» in the window: remember it was the child's own model; boxes leave for box.html (with the flag) */
function chosen(){
  const v = window.KDS && KDS.versions[KDS.cur]; if(!v) return;
  if(v.go === "box") ss.set(FLAG, {hide:v.hide || [], demo:/[?&]demo=student\b/.test(location.search)});
  else made = true;
  if(dlg.open) dlg.close();
  mark();
}
/* «Add to my works» in the studio editor */
function addBtn(){
  const acts = $("#make .st-acts"); if(!acts) return;
  let b = document.getElementById("skmAdd");
  if(!b){
    b = document.createElement("button"); b.type = "button"; b.className = "btn pri skm-add"; b.id = "skmAdd";
    b.innerHTML = `<span></span><span class="ar"></span>`; acts.prepend(b);
    b.addEventListener("click", addKit);
  }
  const kd = window.STUDIO && STUDIO.kind, h = kd && held(kd);
  $("span", b).textContent = h ? "🔒 " + KDLevel.at(kd) : tx("add"); b.classList.toggle("kd-locked", !!h);
}
const mark = () => { const b = document.getElementById("skmAdd"); if(b) b.classList.toggle("skm-hot", made); };
async function addKit(){
  const b = document.getElementById("skmAdd"), msg = document.getElementById("stSaveMsg");
  const ST = window.STUDIO; if(ST && !ST.model && ST.ready) await ST.ready(); if(!ST || !ST.model){ if(msg) msg.textContent = tx("none"); return; }
  if(held(ST.kind)){ if(msg) msg.textContent = KDLevel.why(ST.kind, kname(ST.kind, L())); addBtn(); return; }
  if(msg) msg.textContent = "";
  if(wait()) return;
  b.disabled = true; $("span", b).textContent = tx("adding");
  await (ST.ready ? ST.ready() : new Promise(r => setTimeout(r, 140)));   /* the editor rebuilds after the last change: take the piece as it is now */
  if(window.KD3D && !window.ST3D) try{ await KD3D.load(); await new Promise(r => setTimeout(r, 300)); }catch(e){}   /* for the picture of the work */
  const kind = ST.kind, P = ST.params, m = ST.model, K = STM.KINDS[kind], sk = ST.sizeKey(kind), lg = L();
  const lab = (l, k) => SD(l)[k] || SD("en")[k] || k;
  const chip = (l, f) => lab(l, ST.oKey(f, P[f]));
  const main = ["type", "style", "scene", "shape"].find(f => Array.isArray(K[f]) && typeof K[f][0] !== "number" && K[f].length > 1);
  const nm = {}; LANGS.forEach(l => { nm[l] = kname(kind, l) + (main ? " · " + chip(l, main) : "") + (P.text ? " «" + P.text + "»" : ""); });
  const s = m.size, specs = [["sc_size", `${Math.round(s.w)} × ${Math.round(s.d)} × ${Math.round(s.h)} ${MM()}`]];
  const t = k => lab(lg, k), more = [];
  if(main) more.push([ST.kLab(t, main), chip(lg, main)]);
  if(P.text) more.push([t("o_text"), "«" + P.text + "»"]);
  Object.keys(K).forEach(f => {   /* the kind's own settings, in its own order (sizes, rooms, layers, patterns…) */
    if(f === sk || f === main || /^(ply|wood|wheel)$/.test(f)) return;
    const v = K[f];
    if(typeof v[0] === "number") more.push([t("o_" + kind + "_" + f) !== "o_" + kind + "_" + f ? t("o_" + kind + "_" + f) : t("o_" + f), String(P[f])]);
    else if(v.length > 1) more.push([ST.kLab(t, f), chip(lg, f)]);
  });
  specs.push(...more.slice(0, 3), ["sc_mk_parts", String(m.parts.length)]);
  const work = {id:uid(), name:nm, kind, design:{go:"kit", kind, params:Object.assign({}, P)}, specs, sheets:ST.sheets(),
    thumb:await thumb(ST.snap(480), 320), status:"parent", created:Date.now()};
  if(!save(work)){ work.thumb = ""; if(!save(work)){ if(msg) msg.textContent = tx("full"); b.disabled = false; addBtn(); return; } }
  fired(work.id);
  made = false; mark(); b.disabled = false; addBtn();
  back();
}
/* back to the cabinet with the note */
function back(){
  lastMsg = "1"; actions();
  history.replaceState(history.state, "", location.pathname + location.search + "#me");
  me.scrollIntoView({behavior:calm() ? "auto" : "smooth"});
  const d = document.getElementById("skmDone");
  if(d && !calm()){ d.classList.remove("skm-pop"); void d.offsetWidth; d.classList.add("skm-pop"); }
}
/* reopen a saved work («parent» / «task») in its editor */
function reopen(w, opt){
  if(typeof w === "string") w = window.KDStudent && KDStudent.state().works.find(x => x.id === w);
  const d = w && w.design; if(!d) return false;
  if(opt && opt.replace && w.status === "parent") ss.set(REP, w.id); else ss.rm(REP);
  if(d.go === "box"){
    ss.set(FLAG, {hide:d.hide || [], demo:/[?&]demo=student\b/.test(location.search)});
    const hs = "#s=" + b64(JSON.stringify({s:d.s, hide:d.hide || [], name:typeof w.name === "object" ? (w.name[L()] || w.name.en) : w.name}));
    if(window.KDStudioBox) KDStudioBox.open(hs); else go("box.html" + hs);
    return true;
  }
  if(window.KDStudioBox) KDStudioBox.close();
  if(d.go !== "kit" || !window.STUDIO || !STM.KINDS[d.kind]) return false;
  const mk = document.getElementById("make"); if(mk) mk.classList.remove("ds-off");
  (STUDIO.openExact || STUDIO.open)(d.kind, Object.assign({}, d.params));
  if(window.KD3D) KD3D.load().catch(() => 0);
  made = true; mark();
  const st = document.getElementById("stStage") || mk; if(st) st.scrollIntoView({behavior:calm() ? "auto" : "smooth", block:"start"});
  return true;
}
document.addEventListener("click", e => { const o = e.target.closest("[data-sc-open]"); if(o && reopen(o.dataset.scOpen)) e.preventDefault(); });
window.KDStudentMake = {open:reopen, wish:open};

document.addEventListener("DOMContentLoaded", () => {
  actions(); addBtn();
  if(window.KD && KD.onLang) KD.onLang(() => { actions(); addBtn(); if(dlg && dlg.open) texts(); if(bar) way(); });
  document.addEventListener("kd:level", () => { const b = document.getElementById("skmAdd"); if(!b || !b.disabled) addBtn(); if(bar) way(); if(dlg && dlg.open) texts(); });
  /* a tap on a tab above the builder: the bar follows (the box saves in its own frame) */
  document.addEventListener("click", e => { const t = e.target.closest(".st-tab"); if(t && bar) setTimeout(() => way(t.classList.contains("st-tab-go"))); }, true);
  /* a work was just added on box.html: tell the other cabinet parts and show the note */
  const done = ss.get(DONE);
  if(done && done.id){ ss.rm(DONE); setTimeout(() => { fired(done.id); back(); }, 0); }
});
})();
