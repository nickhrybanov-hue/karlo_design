/* Karlo_design — announcement «A named pen for every new student».
   A small glass label floats over the main picture: it appears in one corner, glides to another,
   then turns into a «breaking news» ticker. It is polite: it only moves while the reader is not scrolling,
   stops when the tab is hidden, stays still for reduced motion, and once it has been read it no longer
   performs — next visits show just a quiet ticker. When the picture is scrolled away the label
   docks as a tiny chip, and it hides itself near the contacts and the footer.
   A tap opens a card with the details (it grows out of the label); «Close» returns the reader to the page. */
(() => {
"use strict";
const host = document.querySelector("#workshop .pframe");
if(!host || !window.KD) return;
const TX = {
  en:{tag:"New", short:"A named pen — for every new student!", tick:"A named bamboo pen — a gift for every new student", chip:"Gift for newcomers",
      t:"A named pen <em>for every new student</em>", d:"Every new student receives a gift: a pen of natural bamboo with their own name on it.",
      d2:"A unique and useful present that stays as a keepsake of the workshop.", book:"Book a workshop", close:"Close", alt:"Bamboo pens engraved with names"},
  fi:{tag:"Uutta", short:"Nimikoitu kynä — jokaiselle uudelle oppilaalle!", tick:"Nimikoitu bambukynä — lahja jokaiselle uudelle oppilaalle", chip:"Lahja uusille",
      t:"Nimikoitu kynä <em>jokaiselle uudelle oppilaalle</em>", d:"Jokainen uusi oppilas saa lahjaksi luonnonbambusta tehdyn kynän omalla nimellään.",
      d2:"Ainutlaatuinen ja hyödyllinen lahja, joka jää muistoksi työpajasta.", book:"Ilmoittaudu", close:"Sulje", alt:"Bambukyniä, joihin on kaiverrettu nimet"},
  ru:{tag:"Новое", short:"Именная ручка — каждому новому ученику!", tick:"Именная ручка из бамбука — в подарок каждому новому ученику", chip:"Подарок новичку",
      t:"Именная ручка <em>каждому новому ученику</em>", d:"Каждый новый ученик получает в подарок именную ручку из натурального бамбука.",
      d2:"Уникальный и полезный подарок, который останется на память о мастер-классе.", book:"Записаться", close:"Закрыть", alt:"Ручки из бамбука с именами"},
  uk:{tag:"Нове", short:"Іменна ручка — кожному новому учню!", tick:"Іменна ручка з бамбука — у подарунок кожному новому учню", chip:"Подарунок новачку",
      t:"Іменна ручка <em>кожному новому учню</em>", d:"Кожен новий учень отримує в подарунок іменну ручку з натурального бамбука.",
      d2:"Унікальний і корисний подарунок, який залишиться на згадку про майстер-клас.", book:"Записатися", close:"Закрити", alt:"Ручки з бамбука з іменами"}
};
const tx = k => (TX[KD.lang] || TX.en)[k];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const KEY = "kd_pen_seen";
const seen = (() => { try{ return localStorage.getItem(KEY) === "1"; }catch(e){ return false; } })();
const markSeen = () => { try{ localStorage.setItem(KEY, "1"); }catch(e){} };

const pen = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 3.5l5 5L9 20H4v-5z"/><path d="M13 6l5 5"/></svg>';

/* the label */
const el = document.createElement("button");
el.type = "button"; el.className = "promo"; el.setAttribute("aria-haspopup", "dialog");
el.innerHTML = '<span class="pr-dot" aria-hidden="true"></span><span class="pr-ic">' + pen + '</span>' +
  '<span class="pr-tag"></span><span class="pr-txt"></span><span class="pr-run" aria-hidden="true"><span class="pr-track"></span></span>';
host.appendChild(el);

/* the docked chip */
const chip = document.createElement("button");
chip.type = "button"; chip.className = "promo-chip"; chip.setAttribute("aria-haspopup", "dialog");
chip.innerHTML = '<span class="pr-ic">' + pen + '</span><span class="pr-chip-t"></span>';
document.body.appendChild(chip);

/* the card */
const dlg = document.createElement("div");
dlg.className = "promo-dlg"; dlg.hidden = true;
dlg.innerHTML = '<div class="pd-back" data-close></div><div class="pd-card" role="dialog" aria-modal="true" aria-labelledby="pdT" tabindex="-1">' +
  '<div class="pd-img"><img src="assets/img/pen-gift.webp" width="720" height="450" alt="" loading="lazy"></div>' +
  '<div class="pd-body"><span class="pd-k"></span><h3 id="pdT"></h3><p class="pd-d"></p><p class="pd-d2"></p>' +
  '<div class="pd-btns"><button type="button" class="btn pri pd-book"><span></span><span class="ar"></span></button><button type="button" class="btn pd-close" data-close></button></div></div>' +
  '<button type="button" class="pd-x" data-close aria-label="Close">×</button></div>';
document.body.appendChild(dlg);

function texts(){
  el.querySelector(".pr-tag").textContent = tx("tag");
  el.querySelector(".pr-txt").textContent = tx("short");
  const one = '<span>' + tx("tick") + '</span><i>✦</i>';
  el.querySelector(".pr-track").innerHTML = one.repeat(4);
  el.setAttribute("aria-label", tx("short"));
  chip.querySelector(".pr-chip-t").textContent = tx("chip"); chip.setAttribute("aria-label", tx("short"));
  dlg.querySelector(".pd-k").textContent = tx("tag");
  dlg.querySelector("#pdT").innerHTML = tx("t");
  dlg.querySelector(".pd-d").textContent = tx("d");
  dlg.querySelector(".pd-d2").textContent = tx("d2");
  dlg.querySelector(".pd-book span").textContent = tx("book");
  dlg.querySelector(".pd-close").textContent = tx("close");
  dlg.querySelector(".pd-x").setAttribute("aria-label", tx("close"));
  dlg.querySelector(".pd-img img").alt = tx("alt");
}
texts(); KD.onLang(texts);

/* ---------- the polite choreography ---------- */
let lastScroll = 0, posterVisible = true, hiddenZone = false;
addEventListener("scroll", () => { lastScroll = performance.now(); }, {passive:true});
const quiet = () => performance.now() - lastScroll > 650 && !document.hidden;
/* wait until the reader is still, then do the next step */
const when = (ms, fn) => new Promise(res => {
  const t0 = performance.now();
  const tick = () => { if(performance.now() - t0 >= ms && quiet()) { fn(); res(); } else setTimeout(tick, 200); };
  setTimeout(tick, Math.min(ms, 200));
});
/* positions are measured from the picture, so every move is a smooth glide */
function place(){
  const s = el.dataset.s, W = host.clientWidth, H = host.clientHeight, m = Math.max(10, Math.min(18, W * .03));
  if(s === "ticker"){ el.style.width = (W - m * 2) + "px"; el.style.left = m + "px"; el.style.top = m + "px"; return; }
  el.style.width = ""; const w = el.offsetWidth, h = el.offsetHeight;
  if(s === "b"){ el.style.left = (W - w - m) + "px"; el.style.top = (H * .72 - h / 2) + "px"; }
  else { el.style.left = m + "px"; el.style.top = m + "px"; }
}
const set = s => { if(s === "ticker" && el.dataset.s && el.dataset.s !== "ticker") el.style.width = el.offsetWidth + "px";
  el.dataset.s = s; requestAnimationFrame(place); };
addEventListener("resize", () => requestAnimationFrame(place));

async function intro(){
  if(seen || reduce.matches){ set("ticker"); return; }
  set("off");
  await when(2800, () => set("a"));          /* appears top-left */
  await when(4200, () => set("b"));          /* glides to bottom-right */
  await when(4200, () => set("ticker"));     /* becomes the running line */
}
intro();

/* dock as a chip when the picture is out of view; hide near contacts / footer */
let miniT = 0;
const showChip = () => {
  const on = !posterVisible && !hiddenZone && dlg.hidden;
  chip.classList.toggle("on", on);
  /* on phones the label folds into a small round badge after a moment, so it never sits on top of text */
  if(on && !miniT) miniT = setTimeout(() => chip.classList.add("mini"), 4500);
};
if("IntersectionObserver" in window){
  new IntersectionObserver(es => { posterVisible = es[0].isIntersecting; el.classList.toggle("paused", !posterVisible); showChip(); }, {threshold:.15}).observe(host);
  const zones = Array.from(document.querySelectorAll("#contact, .foot"));
  const vis = new Set();
  const zo = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)); hiddenZone = vis.size > 0; showChip(); });
  zones.forEach(z => zo.observe(z));
}
document.addEventListener("visibilitychange", () => el.classList.toggle("paused", document.hidden || !posterVisible));

/* ---------- the card ---------- */
let opener = null;
function open(from){
  opener = from; markSeen();
  const r = from.getBoundingClientRect();
  dlg.style.setProperty("--ox", (r.left + r.width / 2) + "px"); dlg.style.setProperty("--oy", (r.top + r.height / 2) + "px");
  dlg.hidden = false; document.documentElement.classList.add("pd-lock"); showChip();
  requestAnimationFrame(() => requestAnimationFrame(() => { dlg.classList.add("open"); dlg.querySelector(".pd-card").focus({preventScroll:true}); }));
}
function close(){
  if(dlg.hidden) return;
  dlg.classList.remove("open"); document.documentElement.classList.remove("pd-lock");
  setTimeout(() => { dlg.hidden = true; showChip(); if(opener) opener.focus({preventScroll:true}); }, reduce.matches ? 0 : 420);
  if(el.dataset.s !== "ticker") set("ticker");
}
el.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); open(el); });
chip.addEventListener("click", () => open(chip));
dlg.addEventListener("click", e => { if(e.target.closest("[data-close]")) close(); });
document.addEventListener("keydown", e => {
  if(dlg.hidden) return;
  if(e.key === "Escape") close();
  if(e.key === "Tab"){ const f = Array.from(dlg.querySelectorAll("button")); const i = f.indexOf(document.activeElement);
    if(e.shiftKey && i <= 0){ e.preventDefault(); f[f.length - 1].focus(); } else if(!e.shiftKey && i === f.length - 1){ e.preventDefault(); f[0].focus(); } }
});
dlg.querySelector(".pd-book").addEventListener("click", () => {
  close();
  const b = document.getElementById("bookBtn");
  if(b){ setTimeout(() => { b.scrollIntoView({behavior: reduce.matches ? "auto" : "smooth", block:"center"}); if(b.getAttribute("aria-expanded") !== "true") b.click(); }, 450); }
});
})();
