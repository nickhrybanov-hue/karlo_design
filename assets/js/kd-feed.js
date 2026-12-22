/* Karlo_design — «Students' works» feed on «My workshop» (studio.html, section #feed, right under the sign-in).
   Random works of students from Karlo Core (GET /api/feed: drawn thumbnails only — no photos, no names of children),
   topped up with the workshop's own pieces (img/karlo, labelled as the workshop's) when there are few.
   A slowly moving ribbon (still with reduced motion), swipe/scroll by hand, pauses while touched or hovered.
   Texts go into window.STUDIO_DICT (studio.js merges them), so load this file before studio.js. */
(() => {
"use strict";
const TX = {
  en:{fd_ab_t:"What is «My workshop»", fd_ab:["Design your own piece before the class: a car, a little house or a box — in 3D, with your own settings.", "A parent checks it and confirms it.", "In class we cut it from plywood and you assemble it with the master.", "Every finished piece lights a star on your medallion."], fd_go:"Sign in or register", fd_go_d:"Students who already have a cabinet sign in; new students register — it takes a minute.", k_box:"Keepsake box & organizer", k_box_d:"With a lid or drawers, compartments and your own engraving", fd_k:"Karlo Workshop", fd_t:"Students' <em>works</em>", fd_d:"What our students design and build — a new mix every visit.", fd_done:"Made", fd_plan:"Designed", fd_ours:"Workshop piece", fd_more:"Show other works"},
  fi:{fd_ab_t:"Mikä on «Oma työpaja»", fd_ab:["Suunnittele oma työ ennen tuntia: auto, pikku talo tai rasia — 3D:nä, omilla asetuksilla.", "Vanhempi tarkistaa ja vahvistaa sen.", "Tunnilla leikkaamme sen vanerista ja kokoat sen mestarin kanssa.", "Jokainen valmis työ sytyttää tähden mitaliisi."], fd_go:"Kirjaudu tai rekisteröidy", fd_go_d:"Oppilaat, joilla on jo kabinetti, kirjautuvat; uudet rekisteröityvät — se vie minuutin.", k_box:"Lipas ja lokerikko", k_box_d:"Kansi tai laatikot, lokerot ja oma kaiverrus", fd_k:"Karlo Workshop", fd_t:"Oppilaiden <em>työt</em>", fd_d:"Mitä oppilaamme suunnittelevat ja rakentavat — uusi valikoima joka kerta.", fd_done:"Valmis", fd_plan:"Suunniteltu", fd_ours:"Työpajan työ", fd_more:"Näytä muita töitä"},
  ru:{fd_ab_t:"Что такое «Моя мастерская»", fd_ab:["Придумай своё изделие до занятия: машинку, домик или коробочку — в 3D, со своими настройками.", "Родитель проверяет и подтверждает его.", "На занятии мы вырезаем его из фанеры, и ты собираешь его вместе с мастером.", "Каждое готовое изделие зажигает звезду на твоём медальоне."], fd_go:"Войти или зарегистрироваться", fd_go_d:"Ученики, у которых уже есть кабинет, входят; новые — регистрируются, это займёт минуту.", k_box:"Шкатулка-органайзер", k_box_d:"С крышкой или ящичками, отсеками и твоей гравировкой", fd_k:"Karlo Workshop", fd_t:"Работы <em>учеников</em>", fd_d:"Что придумывают и собирают наши ученики — каждый раз новая подборка.", fd_done:"Сделано", fd_plan:"Проект", fd_ours:"Работа мастерской", fd_more:"Показать другие работы"},
  uk:{fd_ab_t:"Що таке «Моя майстерня»", fd_ab:["Вигадай свій виріб до заняття: машинку, будиночок або скриньку — у 3D, зі своїми налаштуваннями.", "Батьки перевіряють і підтверджують його.", "На занятті ми вирізаємо його з фанери, і ти збираєш його разом із майстром.", "Кожен готовий виріб запалює зірку на твоєму медальйоні."], fd_go:"Увійти або зареєструватися", fd_go_d:"Учні, які вже мають кабінет, входять; нові — реєструються, це займе хвилину.", k_box:"Скринька-органайзер", k_box_d:"З кришкою або шухлядками, відсіками і твоїм гравіюванням", fd_k:"Karlo Workshop", fd_t:"Роботи <em>учнів</em>", fd_d:"Що вигадують і збирають наші учні — щоразу нова добірка.", fd_done:"Зроблено", fd_plan:"Проєкт", fd_ours:"Робота майстерні", fd_more:"Показати інші роботи"}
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
  const ab = sec.querySelector(".fd-about");
  if(ab){ const L = (window.KD && KD.lang) || "en", pts = (TX[L] || TX.en).fd_ab;
    ab.innerHTML = `<h3 class="fd-abt">${KD.esc(t("fd_ab_t"))}</h3><ol class="fd-abl">${pts.map(x => `<li>${KD.esc(x)}</li>`).join("")}</ol>
      <a class="btn pri fd-go" href="#me"><span>${KD.esc(t("fd_go"))}</span><span class="ar"></span></a><p class="fd-god">${KD.esc(t("fd_go_d"))}</p>`; }
  if(!track) return;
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
  /* owner, Dec 15: the students' works ribbon is off for now — only «What is My workshop» stays for guests */
  if(!track){ draw(); KD.onLang(draw); sec.addEventListener("click", go); return; }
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
  sec.addEventListener("click", go);
}
function go(e){ if(!e.target.closest(".fd-go")) return; e.preventDefault();
  const me = document.getElementById("me"); if(!me) return; me.scrollIntoView({behavior:KD.reduce && KD.reduce.matches ? "auto" : "smooth", block:"start"});
  setTimeout(() => { const i = me.querySelector("#sccForm input"); if(i) i.focus({preventScroll:true}); }, 500); }
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
