/* Karlo_design — «Карло админ» → «Страницы» (master.html #pages): the master changes the site's pages himself.
   The page is shown in a frame in edit mode (?kaedit=1 → kd-site-edit.js): click a text and type, move / hide blocks, replace
   photos. Changes wait here (shown in the frame at once) until «Сохранить»: then they go to Karlo Core (KDC.site.set, the core
   checks that this is the master) and every visitor sees them on the next page load. Photos are made smaller here (JPEG,
   ≤ 1600 px) and uploaded at once; they become public when saved. «Вернуть как было» removes this page's settings. Russian only. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), H = document.documentElement, ORIGIN = location.origin;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
const PAGES = [["index", "Главная"], ["production", "Karlo Production"], ["medialab", "Media Lab"], ["workshop", "Workshop"], ["about", "О студии"],
  ["creator", "«Я творец»"], ["box", "Конструктор коробки"], ["constructor", "Конструктор брелока"], ["keyholder", "Ключница"], ["game", "Игра"],
  ["studio", "«Моя мастерская»"], ["privacy", "Конфиденциальность"]];
const LANGS = [["ru", "RU"], ["fi", "FI"], ["uk", "UA"], ["en", "EN"]];
const admin = () => !!(window.KDC && KDC.user && KDC.admin);
let page = "index", lang = "ru", phone = false, pending = {}, built = false, frame = null, info = null;
try{ const s = JSON.parse(sessionStorage.getItem("kd_ka_pages") || "{}"); if(s.page) page = s.page; if(s.lang) lang = s.lang; if(s.pending) pending = s.pending; }catch(e){}
const keep = () => { try{ sessionStorage.setItem("kd_ka_pages", JSON.stringify({page, lang, pending})); }catch(e){} };
const mine = k => k === "price" ? false : (k.startsWith("blocks:" + page) || k.startsWith("img:" + page + ":") || k.startsWith("text:" + page + ":") || k.startsWith("text:all:"));
const count = () => Object.keys(pending).length;

function toast(t, bad){
  const o = $("#kaPgToast"); if(!o) return; o.textContent = t; o.hidden = false; o.classList.toggle("bad", !!bad);
  clearTimeout(toast.t); toast.t = setTimeout(() => { o.hidden = true; }, 4200);
}
function build(){
  const box = $("#kaPg"); if(!box || built) return; built = true;
  box.innerHTML = `
    <p class="ka-note ka-how"><b>Как править.</b> Нажмите на любой текст на странице и пишите прямо в нём. Наведите на блок — <b>↑ ↓</b> меняют порядок, <b>👁</b> прячет блок от посетителей. Нажмите на фото — замените его. Правки сначала видите только вы; <b>«Сохранить»</b> — и их увидят все. Текст меняется для выбранного языка.</p>
    <div class="ka-pg-bar">
      <label class="ka-pg-sel"><span>Страница</span><select id="kaPgPage">${PAGES.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join("")}</select></label>
      <div class="ka-seg" role="group" aria-label="Язык">${LANGS.map(([v, n]) => `<button type="button" data-kl="${v}">${n}</button>`).join("")}</div>
      <div class="ka-seg" role="group" aria-label="Экран"><button type="button" data-kv="desk">🖥 Компьютер</button><button type="button" data-kv="phone">📱 Телефон</button></div>
      <span class="ka-pg-sp"></span>
      <button type="button" class="btn" id="kaPgUndo"><span>Отменить правки</span></button>
      <button type="button" class="btn pri" id="kaPgSave"><span>Сохранить</span><span class="ar"></span></button>
    </div>
    <div class="ka-pg-photo" id="kaPgPhoto" hidden></div>
    <div class="ka-pg-wrap"><iframe id="kaPgF" title="Страница сайта в режиме правки" loading="lazy"></iframe></div>
    <p class="ka-pg-foot"><a class="lnk" id="kaPgOpen" target="_blank" rel="noopener">Открыть страницу как посетитель →</a> · <button type="button" class="lnk" id="kaPgReset">Вернуть эту страницу как было</button></p>
    <input type="file" id="kaPgFile" accept="image/*" hidden>
    <p class="ms-toast" id="kaPgToast" role="status" aria-live="polite" hidden></p>`;
  frame = $("#kaPgF");
  frame.addEventListener("load", () => { if(count()) post({t:"pending", set:pending}); });
  load();
}
function sync(){
  const sel = $("#kaPgPage"); if(sel) sel.value = page;
  document.querySelectorAll("[data-kl]").forEach(b => b.classList.toggle("on", b.dataset.kl === lang));
  document.querySelectorAll("[data-kv]").forEach(b => b.classList.toggle("on", (b.dataset.kv === "phone") === phone));
  const n = count(), s = $("#kaPgSave"); if(s){ s.disabled = !n; s.firstElementChild.textContent = n ? `Сохранить (${n})` : "Сохранено"; }
  const u = $("#kaPgUndo"); if(u) u.disabled = !n;
  const w = $(".ka-pg-wrap"); if(w) w.classList.toggle("phone", phone);
  const o = $("#kaPgOpen"); if(o) o.href = page + ".html?lang=" + (lang === "uk" ? "uk" : lang);
}
function load(){ if(!frame) return; info = null; $("#kaPgPhoto").hidden = true; frame.src = page + ".html?kaedit=1&lang=" + lang; sync(); keep(); }
const post = m => { try{ frame.contentWindow.postMessage(Object.assign({ka:2}, m), ORIGIN); }catch(e){} };

/* a photo: smaller JPEG in the browser, uploaded at once (public only after «Сохранить») */
function shrink(file){
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      let q = .86, d = c.toDataURL("image/jpeg", q); while(d.length > 1300000 && q > .4){ q -= .12; d = c.toDataURL("image/jpeg", q); }
      res(d);
    };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error("Это не картинка")); };
    img.src = u;
  });
}
let photoN = -1;
function photoPanel(n, src){
  photoN = n; const p = $("#kaPgPhoto"), k = "img:" + page + ":" + n, has = pending[k] !== undefined ? !!pending[k] : !!(window.KD && KD.site && KD.site.get(k));
  p.innerHTML = `<img alt="" src="${esc(src || "")}"><div><b>Фото №${n + 1} на этой странице</b><small>Подойдёт JPEG, PNG или WebP; сайт сам уменьшит до 1600 px.</small></div>
    <button type="button" class="btn pri" data-ph="pick"><span>Выбрать новое фото</span></button>${has ? `<button type="button" class="btn" data-ph="reset"><span>Вернуть исходное</span></button>` : ""}<button type="button" class="ka-ib" data-ph="x" aria-label="Закрыть">✕</button>`;
  p.hidden = false; p.scrollIntoView({block:"nearest", behavior:"smooth"});
}
addEventListener("message", e => {
  if(e.origin !== ORIGIN || !frame || e.source !== frame.contentWindow || !e.data || e.data.ka !== 1) return;
  const d = e.data; if(d.page !== page) return;
  if(d.t === "ready"){ info = d; sync(); }
  if(d.t === "set" && typeof d.k === "string"){ pending[d.k] = d.v === undefined ? null : d.v; keep(); sync(); }
  if(d.t === "img") photoPanel(d.n, d.src);
});
document.addEventListener("change", async e => {
  if(e.target.id === "kaPgPage"){
    if(count() && !confirm("Есть несохранённые правки. Перейти на другую страницу? Они останутся в списке и сохранятся вместе со следующими.")){ e.target.value = page; return; }
    page = e.target.value; load();
  }
  if(e.target.id === "kaPgFile"){
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if(!f || photoN < 0) return;
    const n = photoN;
    try{
      toast("Загружаю фото…");
      const url = await shrink(f), h = await KDC.site.img(url);
      pending["img:" + page + ":" + n] = {h}; keep(); sync();
      post({t:"photo", n, url}); $("#kaPgPhoto").hidden = true; toast("Фото заменено. Нажмите «Сохранить», чтобы его увидели все.");
    }catch(err){ toast("Фото не загрузилось: " + (err.message || err), true); }
  }
});
document.addEventListener("click", async e => {
  const l = e.target.closest("[data-kl]"); if(l){ lang = l.dataset.kl; load(); return; }
  const v = e.target.closest("[data-kv]"); if(v){ phone = v.dataset.kv === "phone"; sync(); return; }
  const ph = e.target.closest("[data-ph]");
  if(ph){
    if(ph.dataset.ph === "pick") $("#kaPgFile").click();
    if(ph.dataset.ph === "reset"){ const k = "img:" + page + ":" + photoN; pending[k] = null; keep(); sync(); post({t:"photo", n:photoN, reset:true}); $("#kaPgPhoto").hidden = true; load(); }
    if(ph.dataset.ph === "x") $("#kaPgPhoto").hidden = true;
    return;
  }
  if(e.target.closest("#kaPgUndo")){ if(!confirm("Отменить все несохранённые правки?")) return; pending = {}; keep(); load(); toast("Правки отменены."); return; }
  if(e.target.closest("#kaPgSave")){
    const list = Object.entries(pending).map(([k, v]) => ({k, v})); if(!list.length) return;
    const b = $("#kaPgSave"); b.disabled = true;
    try{
      await KDC.site.set(list);
      /* this browser shows the new settings at once (other visitors: on their next visit) */
      try{ const c = JSON.parse(localStorage.getItem("kd_site_v1") || "{}"), s = c.site || {}; list.forEach(({k, v}) => { if(v === null) delete s[k]; else s[k] = v; }); localStorage.setItem("kd_site_v1", JSON.stringify({at:Date.now(), site:s})); }catch(err){}
      pending = {}; keep(); sync(); toast(`Сохранено: ${list.length}. Посетители увидят это при следующем открытии страницы.`);
    }catch(err){ sync(); toast("Не сохранилось: " + (err.message || err) + ". Правки не потеряны — попробуйте ещё раз.", true); }
    return;
  }
  if(e.target.closest("#kaPgReset")){
    if(!confirm("Вернуть эту страницу как было? Ваши тексты, порядок блоков и фото на ней будут удалены (общие тексты меню и подвала останутся).")) return;
    try{
      const all = await KDC.site.all(), list = Object.keys(all).filter(k => k.startsWith("blocks:" + page) || k.startsWith("img:" + page + ":") || k.startsWith("text:" + page + ":")).map(k => ({k, v:null}));
      Object.keys(pending).filter(k => mine(k) && !k.startsWith("text:all:")).forEach(k => delete pending[k]);
      if(list.length) await KDC.site.set(list);
      try{ const c = JSON.parse(localStorage.getItem("kd_site_v1") || "{}"), s = c.site || {}; list.forEach(({k}) => delete s[k]); localStorage.setItem("kd_site_v1", JSON.stringify({at:Date.now(), site:s})); }catch(err){}
      keep(); load(); toast(list.length ? `Страница возвращена: убрано настроек ${list.length}.` : "На этой странице не было изменений.");
    }catch(err){ toast("Не получилось: " + (err.message || err), true); }
  }
});
addEventListener("beforeunload", e => { if(count()){ e.preventDefault(); e.returnValue = ""; } });
function onTab(t){
  const el = document.getElementById("kaPages"); if(el) el.hidden = !admin();
  if(t === "pages" && admin()){ build(); sync(); }
}
document.addEventListener("mt:tab", e => onTab(e.detail));
document.addEventListener("kdc:change", () => onTab(H.classList.contains("mt-pages") ? "pages" : ""));
})();
