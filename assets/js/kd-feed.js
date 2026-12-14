/* Karlo_design — «Students' works» feed on «My workshop» (studio.html, section #feed, right under the sign-in).
   Random works of students from Karlo Core (GET /api/feed: drawn thumbnails only — no photos, no names of children),
   topped up with the workshop's own pieces (img/karlo, labelled as the workshop's) when there are few.
   A slowly moving ribbon (still with reduced motion), swipe/scroll by hand, pauses while touched or hovered.
   Texts go into window.STUDIO_DICT (studio.js merges them), so load this file before studio.js. */
(() => {
"use strict";
const TX = {
  en:{k_box:"Box", k_box_d:"A box with a lid and your own engraving", fd_k:"Karlo Workshop", fd_t:"Students' <em>works</em>", fd_d:"What our students design and build — a new mix every visit.", fd_done:"Made", fd_plan:"Designed", fd_ours:"Workshop piece", fd_more:"Show other works"},
  fi:{k_box:"Rasia", k_box_d:"Kannellinen rasia omalla kaiverruksella", fd_k:"Karlo Workshop", fd_t:"Oppilaiden <em>työt</em>", fd_d:"Mitä oppilaamme suunnittelevat ja rakentavat — uusi valikoima joka kerta.", fd_done:"Valmis", fd_plan:"Suunniteltu", fd_ours:"Työpajan työ", fd_more:"Näytä muita töitä"},
  ru:{k_box:"Коробочка", k_box_d:"Коробочка с крышкой и твоей гравировкой", fd_k:"Karlo Workshop", fd_t:"Работы <em>учеников</em>", fd_d:"Что придумывают и собирают наши ученики — каждый раз новая подборка.", fd_done:"Сделано", fd_plan:"Проект", fd_ours:"Работа мастерской", fd_more:"Показать другие работы"},
  uk:{k_box:"Скринька", k_box_d:"Скринька з кришкою і твоїм гравіюванням", fd_k:"Karlo Workshop", fd_t:"Роботи <em>учнів</em>", fd_d:"Що вигадують і збирають наші учні — щоразу нова добірка.", fd_done:"Зроблено", fd_plan:"Проєкт", fd_ours:"Робота майстерні", fd_more:"Показати інші роботи"}
};
const D = window.STUDIO_DICT = window.STUDIO_DICT || {};
Object.keys(TX).forEach(l => { D[l] = Object.assign(D[l] || {}, TX[l]); });

const OURS = [["house", "Little house", "Pikku talo", "Домик", "Будиночок"], ["truck", "Fire truck", "Paloauto", "Пожарная машина", "Пожежна машина"],
  ["ball", "Christmas ball", "Joulupallo", "Ёлочный шар", "Ялинкова куля"], ["house2", "Cottage", "Mökki", "Коттедж", "Котедж"]]
  .map(([f, en, fi, ru, uk]) => ({name:{en, fi, ru, uk}, src:`img/karlo/${f}-600.webp`, ours:true}));
const LIM = 18;
let items = [], sec, track, busy = false;
const shuffle = a => { for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const t = k => (window.KD && KD.t(k)) || (TX[(window.KD && KD.lang) || "en"] || TX.en)[k] || "";
const nameOf = n => !n ? "" : typeof n === "string" ? n : n[KD.lang] || n.en || n.ru || Object.values(n)[0] || "";
const base = () => ((window.KD_CORES || [])[0] || "").replace(/\/+$/, "");

async function load(){
  let got = [];
  const b = base();
  if(b && !/\/exec$/.test(b)){
    try{
      const j = await (await fetch(b + "/api/feed", {signal:AbortSignal.timeout(8000)})).json();
      got = (j.works || []).filter(w => /^[0-9a-f]{64}$/.test(w.pic)).map(w => ({name:w.name, kind:w.kind, done:w.done, src:`${b}/api/feed/img/${w.pic}`}));
    }catch(e){}
  }
  items = shuffle(got).slice(0, LIM);
  if(items.length < 6) items = items.concat(shuffle(OURS.slice()));
}

function card(w){
  const kind = w.kind && KD.t("k_" + w.kind), title = nameOf(w.name) || kind || "";
  const tag = w.ours ? t("fd_ours") : w.done ? t("fd_done") : t("fd_plan");
  return `<li class="fd-c${w.ours ? " ours" : ""}"><figure><div class="fd-ph"><img src="${KD.esc(w.src)}" alt="${KD.esc(title)}" loading="lazy" decoding="async" onerror="this.closest('li').remove()"></div>
    <figcaption><b>${KD.esc(title)}</b><small><i class="${w.done || w.ours ? "ok" : ""}"></i>${KD.esc(tag)}${kind && kind !== title ? " · " + KD.esc(kind) : ""}</small></figcaption></figure></li>`;
}
function draw(){
  if(!sec) return;
  sec.querySelector(".fd-k").textContent = t("fd_k");
  sec.querySelector(".fd-t").innerHTML = t("fd_t");
  sec.querySelector(".fd-d").textContent = t("fd_d");
  sec.querySelector(".fd-more").textContent = t("fd_more");
  const one = items.map(card).join("");
  /* the list twice, so the moving ribbon loops without a gap; the copy is hidden from screen readers */
  track.innerHTML = `<ul class="fd-row" role="list">${one}</ul><ul class="fd-row" aria-hidden="true">${one}</ul>`;
  track.querySelectorAll('[aria-hidden="true"] img').forEach(i => { i.alt = ""; });
  track.style.setProperty("--fd-n", items.length);
}

/* the ribbon moves by itself (scrollLeft, so a finger or the mouse can still move it); stops while touched */
let hold = 0, last = 0, acc = 0;
function tick(ts){
  const dt = Math.min(64, ts - (last || ts)); last = ts;
  if(!hold && !(KD.reduce && KD.reduce.matches) && !document.hidden && track.scrollWidth > track.clientWidth){
    acc += dt * .03;
    if(acc >= 1){ const s = Math.floor(acc); acc -= s; track.scrollLeft += s; }
    const half = track.scrollWidth / 2;
    if(track.scrollLeft >= half) track.scrollLeft -= half;
  }
  requestAnimationFrame(tick);
}
const pause = ms => { hold++; setTimeout(() => { hold = Math.max(0, hold - 1); }, ms); };

async function start(){
  sec = document.getElementById("feed"); if(!sec) return;
  track = sec.querySelector(".fd-track");
  await load(); draw();
  track.addEventListener("pointerdown", () => pause(4000));
  track.addEventListener("wheel", () => pause(3000), {passive:true});
  track.addEventListener("touchstart", () => pause(4000), {passive:true});
  track.addEventListener("mouseenter", () => { hold++; });
  track.addEventListener("mouseleave", () => { hold = Math.max(0, hold - 1); });
  track.addEventListener("focusin", () => { hold++; });
  track.addEventListener("focusout", () => { hold = Math.max(0, hold - 1); });
  sec.querySelector(".fd-more").addEventListener("click", async () => {
    if(busy) return; busy = true; await load(); draw(); track.scrollLeft = 0; busy = false;
  });
  requestAnimationFrame(tick);
  KD.onLang(draw);
}
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
