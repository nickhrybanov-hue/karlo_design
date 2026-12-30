/* Karlo_design — the student's cabinet in «My workshop» (studio.html), prototype on localStorage.
   Parts (kept apart on purpose):
   - settings: kd-student-config.js (window.KD_STUDENT_CFG) — levels, stars per level, prices;
   - store:    KDStudent.store — reads/writes the student's data in this browser.
               ▸ CLOUD: kd-student-cloud.js calls KDStudent.attach(backend, state) when the student signs in to Karlo Core
                 (store.save then goes to the backend, the stars come from the server); detach() = back to this browser;
   - progress: KDStudent.progress() — stars, levels, lit slots, computed only from the finished works
               (one finished work = one star, counted by its id: never twice);
   - view:     the profile, the medallions and the feed below (re-rendered on every change and language switch);
   - texts:    D below, 4 languages, merged into the studio dictionary (window.STUDIO_DICT, read by studio.js).
   Data shape: {v:1, profile:{first, last, photo}, works:[{id, name, kind, specs:[[label or text key «sc_…», value]…], sheets, status, created, done, photo}]}
   status: "done" = a finished work (with a photo); the other statuses come with the next stages.
   ?demo=student shows sample data kept under a separate key (real data is never touched). */
(() => {
"use strict";
const CFG = window.KD_STUDENT_CFG || {levels:[{id:"L1", stars:7}], price:{base:15, sheet:2}, storageKey:"kd_student_v1"};
const DEMO = /(?:^|[?&])demo=student\b/.test(location.search);
const KEY = CFG.storageKey + (DEMO ? "_demo" : "");

const D = {
en:{sc_t:"My cabinet",sc_note:"Kept in this browser on this device.",sc_photo_add:"Add a photo",sc_photo_new:"Change the photo",
  sc_first:"First name",sc_last:"Surname",sc_first_ph:"Your first name",sc_last_ph:"Your surname",sc_stars:"stars",
  sc_med_t:"Medallions",sc_lock:"Mission not completed yet",sc_full:"Level completed",sc_prog:"{n} of {m} ★",
  sc_karlo:"Papa Karlo",sc_med_alt:"Medallion {l}: {n} of {m} stars",sc_feed_t:"My works",
  sc_feed_empty:"No works of mine yet",sc_add:"Add a work",sc_add_d:"Choose a model to make in class",
  sc_size:"Size",sc_sheets:"Plywood",sc_sheet_n:"{n} sheet(s) 300×300",sc_done:"Finished",sc_saved:"Saved",
  sc_e_big:"This photo could not be read. Try another one.",sc_e_full:"The browser memory is full: the photo was not saved.",sc_demo:"Sample data (demo)"},
fi:{sc_t:"Oma huone",sc_note:"Tallennetaan tähän selaimeen tällä laitteella.",sc_photo_add:"Lisää kuva",sc_photo_new:"Vaihda kuva",
  sc_first:"Etunimi",sc_last:"Sukunimi",sc_first_ph:"Etunimesi",sc_last_ph:"Sukunimesi",sc_stars:"tähteä",
  sc_med_t:"Mitalit",sc_lock:"Tehtävä ei ole vielä suoritettu",sc_full:"Taso suoritettu",sc_prog:"{n}/{m} ★",
  sc_karlo:"Papa Karlo",sc_med_alt:"Mitali {l}: {n}/{m} tähteä",sc_feed_t:"Työni",
  sc_feed_empty:"Minulla ei ole vielä töitä",sc_add:"Lisää työ",sc_add_d:"Valitse malli, jonka teet tunnilla",
  sc_size:"Koko",sc_sheets:"Vaneri",sc_sheet_n:"{n} levy(ä) 300×300",sc_done:"Valmis",sc_saved:"Tallennettu",
  sc_e_big:"Kuvaa ei voitu lukea. Kokeile toista.",sc_e_full:"Selaimen muisti on täynnä: kuvaa ei tallennettu.",sc_demo:"Esimerkkitiedot (demo)"},
ru:{sc_t:"Мой кабинет",sc_note:"Хранится в этом браузере на этом устройстве.",sc_photo_add:"Добавить фото",sc_photo_new:"Заменить фото",
  sc_first:"Имя",sc_last:"Фамилия",sc_first_ph:"Твоё имя",sc_last_ph:"Твоя фамилия",sc_stars:"звёзд",
  sc_med_t:"Медальоны",sc_lock:"Миссия ещё не выполнена",sc_full:"Уровень пройден",sc_prog:"{n} из {m} ★",
  sc_karlo:"Папа Карло",sc_med_alt:"Медальон {l}: {n} звёзд из {m}",sc_feed_t:"Мои работы",
  sc_feed_empty:"Пока моих работ нет",sc_add:"Добавить работу",sc_add_d:"Выбери модель, которую сделаешь на занятии",
  sc_size:"Размер",sc_sheets:"Фанера",sc_sheet_n:"листов 300×300: {n}",sc_done:"Готово",sc_saved:"Сохранено",
  sc_e_big:"Не получилось прочитать это фото. Попробуй другое.",sc_e_full:"Память браузера заполнена: фото не сохранилось.",sc_demo:"Пример данных (демо)"},
uk:{sc_t:"Мій кабінет",sc_note:"Зберігається в цьому браузері на цьому пристрої.",sc_photo_add:"Додати фото",sc_photo_new:"Замінити фото",
  sc_first:"Ім'я",sc_last:"Прізвище",sc_first_ph:"Твоє ім'я",sc_last_ph:"Твоє прізвище",sc_stars:"зірок",
  sc_med_t:"Медальйони",sc_lock:"Місію ще не виконано",sc_full:"Рівень пройдено",sc_prog:"{n} з {m} ★",
  sc_karlo:"Тато Карло",sc_med_alt:"Медальйон {l}: {n} зірок з {m}",sc_feed_t:"Мої роботи",
  sc_feed_empty:"Поки моїх робіт немає",sc_add:"Додати роботу",sc_add_d:"Обери модель, яку зробиш на занятті",
  sc_size:"Розмір",sc_sheets:"Фанера",sc_sheet_n:"аркушів 300×300: {n}",sc_done:"Готово",sc_saved:"Збережено",
  sc_e_big:"Не вдалося прочитати це фото. Спробуй інше.",sc_e_full:"Пам'ять браузера заповнена: фото не збереглося.",sc_demo:"Приклад даних (демо)"}
};
Object.assign(D.en, {sc_name_ph:"Write your name", sc_edit:"Change the name", sc_ready:"Done"});
Object.assign(D.fi, {sc_name_ph:"Kirjoita nimesi", sc_edit:"Muuta nimeä", sc_ready:"Valmis"});
Object.assign(D.ru, {sc_name_ph:"Напиши своё имя", sc_edit:"Изменить имя", sc_ready:"Готово"});
Object.assign(D.uk, {sc_name_ph:"Напиши своє ім'я", sc_edit:"Змінити ім'я", sc_ready:"Готово"});
window.STUDIO_DICT = window.STUDIO_DICT || {};
Object.keys(D).forEach(l => { window.STUDIO_DICT[l] = Object.assign(window.STUDIO_DICT[l] || {}, D[l]); });

/* ---------- store (prototype: localStorage) ---------- */
const empty = () => ({v:1, profile:{first:"", last:"", photo:""}, works:[]});
/* a cloud copy (kd-student-cloud.js) can take over saving and the star count: KDStudent.attach(backend, state) */
let BACK = null;
const store = {
  load(){
    try{ const s = JSON.parse(localStorage.getItem(KEY) || "null"); if(s && s.v === 1 && Array.isArray(s.works)) return Object.assign(empty(), s); }catch(e){}
    return empty();
  },
  /* returns false when the browser has no room left (photos are the big part) */
  save(s){ if(BACK) return BACK.save(s); try{ localStorage.setItem(KEY, JSON.stringify(s)); return true; }catch(e){ return false; } }
};
let S = store.load();
if(DEMO && !S.works.length) S = demo();

/* ---------- progress: everything comes from the finished works ---------- */
function progress(){
  const seen = new Set(), done = [];
  S.works.forEach(w => { if(w && w.status === "done" && w.id && !seen.has(w.id)){ seen.add(w.id); done.push(w); } });
  /* in cloud mode the stars come from the server (finished works + the master's stars) */
  const stars = BACK && BACK.stars ? Math.max(0, BACK.stars(S, done) | 0) : done.length;
  const levels = levelsOf(stars);
  /* an active task (paid, not finished yet) makes the next free star blink */
  const tasks = S.works.filter(w => w && w.status === "task" && !w.hidden);
  const cur = levels.find(L => L.open && !L.full);
  if(cur && tasks.length) cur.next = cur.lit;
  return {stars, done, levels, tasks, level:cur || levels[levels.length - 1]};
}
/* the medallions for a number of stars (also used by the master page, master.js) */
function levelsOf(count){
  let left = Math.max(0, count | 0);
  const levels = CFG.levels.map((L, i) => {
    const lit = Math.max(0, Math.min(L.stars, left));
    left -= lit;
    return {id:L.id, n:i + 1, stars:L.stars, base:L.base, lit, open:false, full:lit === L.stars, next:-1};
  });
  /* a medallion is open from the start (L1) or when the one before it is full */
  levels.forEach((L, i) => { L.open = i === 0 || levels[i - 1].full; });
  return levels;
}

/* ---------- view ---------- */
const $ = (s, r = document) => r.querySelector(s);
const t = k => { let v; try{ v = window.KD && KD.t(k); }catch(e){} return v ?? D.en[k] ?? k; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
const loc = () => ({uk:"uk-UA", ru:"ru-RU", fi:"fi-FI"}[(window.KD && KD.lang) || "en"] || "en-GB");

function star(x, y, r1, r2){
  const p = []; for(let j = 0; j < 10; j++){ const r = j % 2 ? r2 : r1, a = -Math.PI / 2 + j * Math.PI / 5; p.push((x + Math.cos(a) * r).toFixed(1) + "," + (y + Math.sin(a) * r).toFixed(1)); }
  return p.join(" ");
}
/* a plywood medallion: coloured plywood ring (laser-dark edges), walnut veneer centre, engraved text, the stars in a ring */
function medal(L, pre){
  const id = (pre || "scm") + L.n, slots = [];
  for(let i = 0; i < L.stars; i++){
    const a = -Math.PI / 2 + i * Math.PI * 2 / L.stars, x = Math.cos(a) * 70, y = Math.sin(a) * 70, on = i < L.lit;
    slots.push(`<g class="sc-st${on ? " on" : ""}${i === L.next ? " next" : ""}"><polygon class="sc-cell" points="${star(x, y, 12.5, 5.6)}"/>${on ? `<polygon class="sc-lit" points="${star(x, y, 10, 4.4)}" style="--d:${(i * .06).toFixed(2)}s"/>` : ""}</g>`);
  }
  const lab = fill(t("sc_med_alt"), {l:L.id, n:L.lit, m:L.stars}) + ". " + (!L.open ? t("sc_lock") : L.full ? t("sc_full") : "");
  /* «mission not completed yet» wrapped to fit the walnut centre (≤ 12 letters a line) */
  const lock = t("sc_lock").split(" ").reduce((a, w) => { const l = a[a.length - 1]; if(l && (l + " " + w).length <= 12) a[a.length - 1] = l + " " + w; else a.push(w); return a; }, []);
  return `<svg viewBox="-100 -100 200 200" role="img" aria-label="${esc(lab)}"><defs>
    <radialGradient id="${id}p" cx="-.25" cy="-.35" r="1.15"><stop offset="0" stop-color="${L.base}" stop-opacity=".78"/><stop offset=".75" stop-color="${L.base}"/><stop offset="1" stop-color="#1c2a2a"/></radialGradient>
    <pattern id="${id}g" width="200" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><path d="M0 3c40-2 80 2 120 0s60 1 80 0" fill="none" stroke="#000" stroke-opacity=".09" stroke-width="1.2"/></pattern>
    <radialGradient id="${id}w" cx="-.2" cy="-.3" r="1.1"><stop offset="0" stop-color="#8a5a34"/><stop offset=".7" stop-color="#5e3a1f"/><stop offset="1" stop-color="#3e2512"/></radialGradient>
    <pattern id="${id}v" width="120" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(12)"><path d="M0 4c20-3 30 4 60 1s40 3 60 0M0 8c25 2 45-3 70 0s35-2 50 0" fill="none" stroke="#2a170a" stroke-opacity=".35" stroke-width=".9"/></pattern>
    <linearGradient id="${id}s"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff8e4" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="${id}c"><circle r="94"/></clipPath></defs>
    <circle r="96" fill="#1a1410"/><circle r="94" fill="url(#${id}p)"/><circle r="94" fill="url(#${id}g)"/>
    <circle r="94" fill="none" stroke="#2b1a0e" stroke-width="2.2"/><circle cy="-86" r="3.6" fill="#120d09"/>
    <circle r="49" fill="#2b1a0e"/><circle r="47" fill="url(#${id}w)"/><circle r="47" fill="url(#${id}v)"/>
    <text y="-4" text-anchor="middle" class="sc-ml">${esc(L.id)}</text>${L.open ? `<text y="19" text-anchor="middle" class="sc-ms">${esc(t("sc_karlo"))}</text>`
      : lock.map((l, j) => `<text y="${(13 + j * 9.5 - (lock.length > 2 ? 4 : 0)).toFixed(1)}" text-anchor="middle" class="sc-ms sc-mx">${esc(l)}</text>`).join("")}
    ${slots.join("")}
    <g clip-path="url(#${id}c)" aria-hidden="true"><g transform="rotate(22)"><rect class="sc-sheen" x="-30" y="-130" width="44" height="260" fill="url(#${id}s)"/></g></g></svg>`;
}

let root = null;
function build(){
  const host = $("#me .wrap"); if(!host) return false;
  const gate = document.getElementById("scc");   /* the core may answer before this runs: the sign-in card must not be wiped */
  host.innerHTML = `<div class="sc-head"><h2 class="st-h" id="scT" data-i18n="sc_t"></h2>${DEMO ? `<span class="sc-demo" data-i18n="sc_demo"></span>` : ""}</div>
  <article class="sc-prof">
    <div class="sc-ava"><div class="sc-pic" id="scPic"></div>
      <label class="sc-pbtn" id="scPhotoB"><input type="file" accept="image/*" id="scPhoto" class="sc-file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg></label></div>
    <div class="sc-who">
      <p class="sc-sn" aria-live="polite"><b id="scStars">0</b><span>★</span></p>
      <button type="button" class="sc-name" id="scName"></button>
      <form class="sc-names" id="scNames" hidden novalidate>
        <input id="scFirst" maxlength="40" autocomplete="given-name" data-i18n-attr="placeholder:sc_first_ph;aria-label:sc_first">
        <input id="scLast" maxlength="40" autocomplete="family-name" data-i18n-attr="placeholder:sc_last_ph;aria-label:sc_last">
        <button type="submit" class="sc-ready" data-i18n="sc_ready"></button>
      </form>
      <span class="sc-ok" id="scOk" hidden data-i18n="sc_saved"></span>
      <p class="err" id="scErr" role="alert"></p>
    </div>
  </article>
  <div class="sc-actions" id="scActions"></div>
  <h3 class="st-h3 sc-h" data-i18n="sc_med_t"></h3>
  <ol class="sc-meds" id="scMeds"></ol>
  <section class="sc-tasks" id="scTasks" aria-live="polite"></section>
  <h3 class="st-h3 sc-h sc-wh" data-i18n="sc_feed_t"></h3>
  <ol class="sc-feed" id="scFeed"></ol>`;
  if(gate) host.prepend(gate);
  /* «Add a work» (the last card of «My works») opens the wish window of kd-student-make.js */
  $("#scFeed").addEventListener("click", e => { if(!e.target.closest(".sc-add")) return;
    if(window.KDStudentMake) KDStudentMake.wish(); else { const b = document.getElementById("skmGo"); if(b) b.click(); } });
  root = host;
  $("#scFirst").value = S.profile.first || ""; $("#scLast").value = S.profile.last || "";
  let tm = 0;
  ["scFirst", "scLast"].forEach(id => $("#" + id).addEventListener("input", e => {
    S.profile[id === "scFirst" ? "first" : "last"] = e.target.value.trim().slice(0, 40);
    clearTimeout(tm); tm = setTimeout(() => { if(save()) flash(); }, 350);
  }));
  $("#scName").addEventListener("click", () => names(true));
  $("#scNames").addEventListener("submit", e => { e.preventDefault(); names(false); });
  $("#scPhoto").addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = ""; if(!f) return;
    try{
      const d = shrink(await readImg(f), 320, true, 90000); if(!d) throw 0;
      const old = S.profile.photo; S.profile.photo = d;
      if(!save()){ S.profile.photo = old; err(t("sc_e_full")); return; }
      err(""); render(); flash();
    }catch(x){ err(t("sc_e_big")); }
  });
  return true;
}
/* the name is shown in a script hand; tapping it opens the two fields */
function names(open){
  $("#scNames").hidden = !open; $("#scName").hidden = open;
  if(open){ $("#scFirst").value = S.profile.first || ""; $("#scLast").value = S.profile.last || ""; $("#scFirst").focus(); } else render();
}
function save(){ return store.save(S); }
function err(s){ const e = $("#scErr"); if(e) e.textContent = s; }
function flash(){ const o = $("#scOk"); if(!o) return; o.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => { o.hidden = true; }, 1600); }

function render(){
  if(!root && !build()) return;
  applyTexts(root);
  const P = progress();
  $("#scStars").textContent = P.stars;
  $("#me .sc-sn").setAttribute("aria-label", P.stars + " " + t("sc_stars"));
  const full = [S.profile.first, S.profile.last].filter(Boolean).join(" "), nb = $("#scName");
  nb.textContent = full || t("sc_name_ph"); nb.classList.toggle("empty", !full); nb.title = t("sc_edit");
  const pic = $("#scPic"), nm = (S.profile.first || "?").slice(0, 1).toUpperCase();
  pic.innerHTML = S.profile.photo ? `<img src="${esc(S.profile.photo)}" alt="">` : `<span aria-hidden="true">${esc(nm === "?" ? "★" : nm)}</span>`;
  $("#scPhotoB").title = t(S.profile.photo ? "sc_photo_new" : "sc_photo_add"); $("#scPhoto").setAttribute("aria-label", $("#scPhotoB").title);
  $("#scMeds").innerHTML = P.levels.map(L => `<li class="sc-med${L.open ? "" : " lock"}${L.full ? " full" : ""}">
    <div class="sc-mi">${medal(L)}</div></li>`).join("");
  const done = P.done.filter(w => !w.hidden).sort((a, b) => (b.done || 0) - (a.done || 0));
  $("#scFeed").innerHTML = done.map(w => `<li class="sc-work">
    <div class="sc-wimg">${w.photo ? `<img src="${esc(w.photo)}" alt="" loading="lazy" decoding="async">` : ""}${window.KDStudentParent ? KDStudentParent.rmBtn(w) : ""}</div>
    <div class="sc-wtx"><b>${esc(nameOf(w))}</b><small>${esc(t("sc_done"))} · ${esc(w.done ? new Date(w.done).toLocaleDateString(loc(), {day:"numeric", month:"long", year:"numeric"}) : "")}</small>
    <dl>${(w.specs || []).map(([k, v]) => `<div><dt>${esc(txt(k))}</dt><dd>${esc(txt(v))}</dd></div>`).join("")}${w.sheets ? `<div><dt>${esc(t("sc_sheets"))}</dt><dd>${esc(fill(t("sc_sheet_n"), {n:w.sheets}))}</dd></div>` : ""}</dl>${window.KDFind ? KDFind.btn(w) : ""}${window.KDAssemble ? KDAssemble.btn(w) : ""}</div></li>`).join("");
  /* owner, Dec 15: «My works» — empty: «No works of mine yet» + «Add a work»; then the works and «Add a work» under the last one */
  $("#scFeed").insertAdjacentHTML("beforeend", `<li class="sc-addi${done.length ? "" : " only"}"><button type="button" class="sc-add">
    <span class="sc-addp" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>
    ${done.length ? "" : `<span class="sc-adde">${esc(t("sc_feed_empty"))}</span>`}<b>${esc(t("sc_add"))}</b><small>${esc(t("sc_add_d"))}</small></button></li>`);
  pill(P);
  /* other cabinet scripts (kd-student-make.js, kd-student-parent.js) draw their parts on this */
  document.dispatchEvent(new CustomEvent("kd:student", {detail:P}));
}
/* a short way in at the top of the page: photo, «My cabinet», the stars and the current level → scrolls to the cabinet */
function pill(P){
  let a = $("#scPill");
  if(!a){
    const h = $(".st-hero h1"); if(!h) return;
    a = document.createElement("a"); a.id = "scPill"; a.className = "sc-pill"; a.href = "#me";
    a.addEventListener("click", e => { e.preventDefault(); $("#me").scrollIntoView({behavior:window.KD && KD.reduce && KD.reduce.matches ? "auto" : "smooth"}); });
    h.after(a);
  }
  const L = P.levels.filter(x => x.open).pop() || P.levels[0], nm = (S.profile.first || "").slice(0, 1).toUpperCase();
  const name = [S.profile.first, S.profile.last].filter(Boolean).join(" ");
  a.innerHTML = `<span class="sc-pa">${S.profile.photo ? `<img src="${esc(S.profile.photo)}" alt="">` : esc(nm || "★")}</span>
    <span class="sc-pt"><b>${esc(t("sc_t"))}</b><small>${esc(name ? name + " · " : "")}${esc(L.id)} · ${esc(fill(t("sc_prog"), {n:L.lit, m:L.stars}))}</small></span><span class="sc-pg" aria-hidden="true">↓</span>`;
}
/* a spec label or value: a text key «sc_…», plain text, or {en, fi, ru, uk} */
const txt = v => v && typeof v === "object" ? (v[(window.KD && KD.lang) || "en"] || v.en || "") : (typeof v === "string" && /^s[cp]_/.test(v) ? t(v) : v);
/* a work's name: plain text, or {en, fi, ru, uk} */
const nameOf = w => typeof w.name === "object" && w.name ? (w.name[(window.KD && KD.lang) || "en"] || w.name.en || "") : (w.name || "");
/* the site's own data-i18n pass, for the nodes made here */
function applyTexts(r){
  r.querySelectorAll("[data-i18n]").forEach(n => { n.textContent = t(n.dataset.i18n); });
  r.querySelectorAll("[data-i18n-attr]").forEach(n => n.dataset.i18nAttr.split(";").forEach(p => { const [a, k] = p.split(":"); if(a && k) n.setAttribute(a.trim(), t(k.trim())); }));
}

/* photos are made small in the browser (localStorage holds about 5 MB in all) */
function readImg(file){
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("img")); }; im.src = u; });
}
function shrink(im, max, square, limit){
  let w = im.naturalWidth, h = im.naturalHeight, sx = 0, sy = 0, sw = w, sh = h;
  if(square){ const s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2; sw = sh = s; w = h = Math.min(max, s); }
  else{ const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); }
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.fillStyle = "#15120f"; g.fillRect(0, 0, w, h); g.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
  const type = c.toDataURL("image/webp", .5).startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
  let q = .8, out = c.toDataURL(type, q);
  while(out.length > limit && q > .4){ q -= .08; out = c.toDataURL(type, q); }
  return out.length > limit ? null : out;
}

/* sample data for ?demo=student: Karlo's own pieces, 9 finished works (L1 full, L2 started) */
function demo(){
  const s = empty(), day = 864e5, now = Date.now();
  s.profile = {first:"Alex", last:"Demo", photo:""};
  const N = {house:["Little house", "Pikku talo", "Домик", "Будиночок"], truck:["Fire truck", "Paloauto", "Пожарная машина", "Пожежна машина"],
    ball:["Christmas ball", "Joulupallo", "Ёлочный шар", "Ялинкова куля"], house2:["Cottage", "Mökki", "Коттедж", "Котедж"]};
  const P = [["house", "120 × 90 × 110 mm", 2], ["truck", "160 × 70 × 80 mm", 2], ["ball", "Ø 90 mm", 1], ["house2", "110 × 80 × 100 mm", 2],
    ["house", "100 × 80 × 90 mm", 1], ["ball", "Ø 110 mm", 1], ["truck", "180 × 80 × 90 mm", 3], ["house2", "130 × 90 × 120 mm", 2], ["ball", "Ø 80 mm", 1]];
  s.works = P.map(([img, size, sh], i) => ({id:"demo" + i, name:{en:N[img][0], fi:N[img][1], ru:N[img][2], uk:N[img][3]}, kind:"demo", status:"done", sheets:sh,
    specs:[["sc_size", size]], created:now - (40 - i * 4) * day, done:now - (38 - i * 4) * day, photo:`img/karlo/${img}-600.webp`}));
  return s;
}

window.KDStudent = {cfg:CFG, store, progress, state:() => S, render, txt, demo:DEMO,
  levels:levelsOf, medal,
  /* cloud mode: the backend saves ({save(S) → true/false, stars(S, done) → count}), the state comes from the server */
  attach(back, state){ BACK = back; S = Object.assign(empty(), state); render(); },
  detach(){ BACK = null; S = store.load(); if(DEMO && !S.works.length) S = demo(); render(); },
  cloud:() => !!BACK,
  local:() => store.load(),          /* this device's own copy (never the cloud one) */
  /* for the next stages: change the data, then save and show it everywhere at once */
  update(fn){ const was = JSON.stringify(S); fn(S); const ok = save(); if(!ok) S = JSON.parse(was); render(); return ok; }};
document.addEventListener("DOMContentLoaded", () => { render(); if(window.KD && KD.onLang) KD.onLang(render); });
})();
