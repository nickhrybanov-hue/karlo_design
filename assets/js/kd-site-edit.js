/* Karlo_design — edit mode of a page inside «Карло админ» (master.html → «Страницы», the page in a frame with ?kaedit=1).
   Loaded by site.js only in a frame. It changes nothing by itself: every change is shown here at once (KD.site.preview) and
   sent to the admin page (postMessage, same origin), which saves it to Karlo Core with the master's sign-in (the core checks).
   - a text: click it and type (Enter = new line in a heading, Esc = undo), it is saved for the language shown;
   - a block (a <section> of <main>): ↑ ↓ move it, 👁 hides it from visitors (here it stays, dimmed);
   - a picture of <main>: click it → the admin page asks for a new photo. Links and buttons do not work in this mode. */
(() => {
"use strict";
if(!window.KD || !KD.site || window.parent === window) return;
const H = document.documentElement, ORIGIN = location.origin, S = KD.site, PAGE = S.page;
const send = m => window.parent.postMessage(Object.assign({ka:1, page:PAGE, lang:KD.lang}, m), ORIGIN);
H.classList.add("ka-edit");
const css = document.createElement("style");
css.textContent = `
html.ka-edit [data-i18n],html.ka-edit [data-i18n-html]{outline:1px dashed rgba(217,164,65,.55);outline-offset:3px;cursor:text;border-radius:2px}
html.ka-edit [data-i18n]:hover,html.ka-edit [data-i18n-html]:hover{outline:2px solid #d9a441}
html.ka-edit [contenteditable=true]{outline:2px solid #d9a441!important;background:rgba(217,164,65,.12);caret-color:#d9a441}
html.ka-edit main img[data-ka-n]{outline:2px dashed rgba(120,190,255,.7);outline-offset:-2px;cursor:pointer}
html.ka-edit main img[data-ka-n]:hover{outline:3px solid #78beff}
html.ka-edit .ka-off{display:revert!important;opacity:.35;filter:grayscale(1)}
html.ka-edit main>section{position:relative}
html.ka-edit main>section:hover{box-shadow:inset 0 0 0 2px rgba(217,164,65,.5)}
.ka-bar{position:absolute;top:8px;right:8px;z-index:60;display:flex;gap:6px;align-items:center;padding:6px;border-radius:12px;background:rgba(20,14,8,.92);border:1px solid #d9a441;font:600 13px/1 Manrope,system-ui,sans-serif;color:#f5e2b0;box-shadow:0 6px 20px rgba(0,0,0,.5)}
.ka-bar b{max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 6px;font-weight:600}
.ka-bar button{min-width:36px;height:36px;border-radius:9px;border:1px solid rgba(217,164,65,.5);background:none;color:#f5e2b0;font:600 15px/1 system-ui;cursor:pointer}
.ka-bar button:hover{background:#d9a441;color:#1b120a}
.ka-bar button:disabled{opacity:.3;cursor:default;background:none;color:#f5e2b0}
.ka-tag{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9999;padding:10px 16px;border-radius:999px;background:#d9a441;color:#1b120a;font:600 13px/1.2 Manrope,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.5);pointer-events:none}
html.ka-edit .rv,html.ka-edit [data-split] span{opacity:1!important;transform:none!important}`;
document.head.appendChild(css);
const tag = document.createElement("div"); tag.className = "ka-tag"; tag.textContent = "Режим правки · нажмите на текст, блок или фото"; document.body.appendChild(tag);

/* ---------- texts ---------- */
const keyOf = el => el.dataset.i18n || el.dataset.i18nHtml, isHtml = el => !el.dataset.i18n && !!el.dataset.i18nHtml;
const settingKey = k => "text:" + (S.common(k) ? "all" : PAGE) + ":" + k + ":" + KD.lang;
/* what the editor typed → a value: <div>/<p> become line breaks, only em/b/i/strong/br stay (site.js checks again) */
function clean(el){
  const c = el.cloneNode(true);
  c.querySelectorAll("div,p").forEach(d => { d.insertAdjacentHTML("beforebegin", "<br>"); d.replaceWith(...d.childNodes); });
  let h = c.innerHTML.replace(/<span[^>]*>|<\/span>/gi, "").replace(/&nbsp;/g, " ");
  h = h.replace(/<(\/?)(em|b|i|strong|br)\b[^>]*>/gi, "\u0001$1$2\u0002").replace(/<[^>]*>/g, "").replace(/\u0001/g, "<").replace(/\u0002/g, ">");
  return h.replace(/^(<br>)+|(<br>)+$/g, "").trim();
}
let cur = null, before = "";
function start(el){
  if(cur === el) return;
  if(cur) finish(cur);
  cur = el; const k = keyOf(el), v = KD.t(k);
  before = typeof v === "string" ? v : el.innerHTML;
  if(isHtml(el)) el.innerHTML = before; else el.textContent = before;   /* the words of [data-split] back as plain text */
  el.contentEditable = "true"; el.focus();
  const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
}
function finish(el, undo){
  el.contentEditable = "false"; el.removeAttribute("contenteditable"); cur = null;
  const k = keyOf(el);
  let v = undo ? before : isHtml(el) ? clean(el) : el.textContent.replace(/\s+/g, " ").trim();
  if(v === before){ S.preview("__noop", null); return; }   /* re-render the page's own text (split words etc.) */
  const base = S.raw(k), sk = settingKey(k);
  if(typeof base === "string" && v === base) v = null;     /* typed back the original: no setting needed */
  if(!v && v !== null) v = null;
  S.preview(sk, v); send({t:"set", k:sk, v});
}
document.addEventListener("keydown", e => {
  if(!cur) return;
  if(e.key === "Escape"){ e.preventDefault(); const el = cur; finish(el, true); }
  if(e.key === "Enter" && !e.shiftKey && !isHtml(cur)){ e.preventDefault(); cur.blur(); }
  /* a space inside a link or a button would «press» it: type it ourselves */
  if(e.key === " " && cur.closest("a,button,summary,label")){ e.preventDefault(); document.execCommand("insertText", false, " "); }
}, true);
document.addEventListener("focusout", e => { if(cur && e.target === cur) finish(cur); }, true);

/* ---------- clicks: texts, pictures; links and buttons are quiet ---------- */
document.addEventListener("click", e => {
  if(e.target.closest(".ka-bar")) return;
  const tx = e.target.closest("[data-i18n],[data-i18n-html]");
  const img = e.target.closest("main img[data-ka-n]");
  if(e.target.closest("a,button,label,summary,input,select,textarea") || tx || img) e.preventDefault();   /* the caret is placed on mousedown already */
  if(img && !tx){ e.stopPropagation(); send({t:"img", n:+img.dataset.kaN, src:img.currentSrc || img.src}); return; }
  if(tx){ e.stopPropagation(); start(tx); }
}, true);
document.addEventListener("submit", e => e.preventDefault(), true);

/* ---------- blocks ---------- */
const secs = () => Array.from(document.querySelectorAll("main>section[data-ka-b]"));
function state(){
  const B = S.get("blocks:" + PAGE) || {};
  return {order:secs().map(e => e.dataset.kaB), hide:secs().filter(e => e.classList.contains("ka-off")).map(e => e.dataset.kaB), was:B};
}
function title(e){
  const h = e.querySelector("h1,h2,h3,.kick"); const t = (h ? h.textContent : "").replace(/\s+/g, " ").trim();
  return t ? t.slice(0, 40) : "Блок " + (secs().indexOf(e) + 1);
}
function bars(){
  const all = secs();
  all.forEach((e, i) => {
    let b = e.querySelector(":scope>.ka-bar");
    if(!b){ b = document.createElement("div"); b.className = "ka-bar";
      b.innerHTML = `<b></b><button type="button" data-ka="up" title="Выше">↑</button><button type="button" data-ka="down" title="Ниже">↓</button><button type="button" data-ka="hide"></button>`;
      e.prepend(b); }
    b.querySelector("b").textContent = (i + 1) + ". " + title(e);
    b.querySelector("[data-ka=up]").disabled = i === 0;
    b.querySelector("[data-ka=down]").disabled = i === all.length - 1;
    const off = e.classList.contains("ka-off"), hb = b.querySelector("[data-ka=hide]");
    hb.textContent = off ? "🙈" : "👁"; hb.title = off ? "Скрыт от посетителей — показать" : "Скрыть от посетителей";
  });
}
document.addEventListener("click", e => {
  const btn = e.target.closest(".ka-bar button"); if(!btn) return;
  e.preventDefault(); e.stopPropagation();
  const sec = btn.closest("main>section"), st = state(), id = sec.dataset.kaB, i = st.order.indexOf(id);
  if(btn.dataset.ka === "up" && i > 0) st.order.splice(i - 1, 0, st.order.splice(i, 1)[0]);
  if(btn.dataset.ka === "down" && i < st.order.length - 1) st.order.splice(i + 1, 0, st.order.splice(i, 1)[0]);
  if(btn.dataset.ka === "hide"){ const h = st.hide.indexOf(id); if(h >= 0) st.hide.splice(h, 1); else st.hide.push(id); }
  const v = {order:st.order, hide:st.hide}, k = "blocks:" + PAGE;
  S.preview(k, v); send({t:"set", k, v});
  sec.scrollIntoView({block:"nearest"});
}, true);
document.addEventListener("kd:site", () => setTimeout(bars));

/* ---------- from the admin page: changes not saved yet, a new photo shown before it is saved ---------- */
addEventListener("message", e => {
  if(e.origin !== ORIGIN || e.source !== window.parent || !e.data || e.data.ka !== 2) return;
  const d = e.data;
  if(d.t === "pending") Object.entries(d.set || {}).forEach(([k, v]) => S.preview(k, v));
  if(d.t === "photo"){
    const img = document.querySelector(`main img[data-ka-n="${+d.n}"]`);
    if(img && typeof d.url === "string" && /^(data:image\/|https:\/\/|blob:)/.test(d.url)){ const pic = img.closest("picture"); if(pic) pic.querySelectorAll("source").forEach(x => x.remove()); img.removeAttribute("srcset"); img.src = d.url; }
    if(img && d.reset) S.preview("img:" + PAGE + ":" + d.n, null);
  }
});
bars();
send({t:"ready", blocks:secs().map(e => ({id:e.dataset.kaB, title:title(e)})), imgs:document.querySelectorAll("main img[data-ka-n]").length});
})();
