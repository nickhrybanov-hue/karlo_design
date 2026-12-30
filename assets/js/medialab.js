/* Karlo_design — Media Lab page: texts (EN/FI/RU/UA), videos and gallery. */
(() => {
"use strict";
const esc = KD.esc;

/* Gallery: photos in img/medialab/ (name.webp 1200 px + name-600.webp), listed here without extension.
   Children's faces are blurred — the repository is public. */
const GALLERY = ["lab-01","lab-02","lab-03","lab-05","lab-06","lab-07"];
const PLACEHOLDERS = 6;

/* VIDEOS — add an object to add a card.
   type: "mp4"     → src: "video/name.mp4", poster: "video/name.jpg" (optional)
   type: "youtube" → id: "YouTube video id" (e.g. from youtube.com/shorts/ID)
   type: "instagram" → id: the code from instagram.com/reel/CODE/ (shown with Instagram's own player)
   ratio: optional, "9/16" (default, Reels/Shorts) or "16/9"
   insta: link to the Reel, e.g. "https://www.instagram.com/reel/XXXX/"
   An entry with no src/id is shown as a placeholder. */
const VIDEOS = [
  { type: "instagram", id: "DgmZWWKugOd", insta: "https://www.instagram.com/reel/DgmZWWKugOd/",
    title: { en: "Karlo Media Lab", fi: "Karlo Media Lab", ru: "Karlo Media Lab", uk: "Karlo Media Lab" },
    desc:  { en: "A reel from Karlo Media Lab on our Instagram.", fi: "Karlo Media Labin video Instagramissamme.",
             ru: "Ролик Karlo Media Lab из нашего Instagram.", uk: "Ролик Karlo Media Lab з нашого Instagram." } },
  { type: "instagram", id: "DgC292BsO9J", insta: "https://www.instagram.com/reel/DgC292BsO9J/",
    title: { en: "Karlo Media Lab", fi: "Karlo Media Lab", ru: "Karlo Media Lab", uk: "Karlo Media Lab" },
    desc:  { en: "A reel from Karlo Media Lab on our Instagram.", fi: "Karlo Media Labin video Instagramissamme.",
             ru: "Ролик Karlo Media Lab из нашего Instagram.", uk: "Ролик Karlo Media Lab з нашого Instagram." } },
  { type: "instagram", id: "DgSRqUusVTe", insta: "https://www.instagram.com/reel/DgSRqUusVTe/",
    title: { en: "Karlo Media Lab", fi: "Karlo Media Lab", ru: "Karlo Media Lab", uk: "Karlo Media Lab" },
    desc:  { en: "A reel from Karlo Media Lab on our Instagram.", fi: "Karlo Media Labin video Instagramissamme.",
             ru: "Ролик Karlo Media Lab из нашего Instagram.", uk: "Ролик Karlo Media Lab з нашого Instagram." } }
];

const T = {
en:{n_concept:"Concept",n_proj:"Projects",n_vid:"Videos",n_gal:"Gallery",
 kick:"Karlo Media Lab · Tampere",slogan:"Imagine. Create. Film.",watch:"Watch our videos",
 lead:"A film studio where participants develop their own projects and learn through practice — from the first idea to the premiere.",
 mq:["Imagine","Create","Film"],
 concept_k:"Concept",concept_t:"Your own project, <em>learned through practice</em>",
 concept_d:"From an idea to the big screen: participants go through every step of making a film themselves.",
 concept_l:[["Creative thinking","Inventing stories, characters and worlds."],["Script","Turning an idea into scenes and lines."],["Video production","Planning a shoot like a real film crew."],
  ["Camera confidence","Feeling at ease in front of the lens."],["Acting","Playing a role with voice, face and body."],["Filming","Framing, light and movement — on camera and phone."],
  ["Editing","Building the film from the footage, with music and sound."],["Teamwork","Every film is made together."],["Final Premiere Day","The finished films are shown on the big day."]],
 how_k:"Step by step",how_t:"How a session <em>works</em>",
 s1_t:"Idea and script",s1_d:"We invent a story and characters and write a short script.",
 s2_t:"Filming",s2_d:"We film on camera and phone: choosing the shot, the light and the place.",
 s3_t:"Editing and sound",s3_d:"We put the footage together into a film and add music and sound.",
 s4_t:"<em>Premiere</em>",s4_d:"We watch the finished film together — that's our premiere.",
 proj_k:"Our projects",proj_t:"What we <em>film</em>",
 pr1_k:"Project",pr1_t:"My favourite place",pr1_d:"Everyone films their own favourite place and tells what makes it special to them.",
 pr2_k:"Series",pr2_t:"Operation",pr2_d:"A serious delivery, like a real news report — with funny comments.",
 vid_k:"Video",vid_t:"Our <em>films</em>",vid_d:"Tap a video to turn the sound on; tap again to pause.",ig:"Watch on Instagram",vph:"Video coming soon",snd_on:"Turn sound on",snd_off:"Pause",
 kg_aria:"Turn the lens to change the photo", gal_k:"Gallery",gal_t:"Shots from the <em>studio</em>",gal_d:"Moments from Karlo Media Lab sessions: ideas, filming and premieres.",gal_alt:"Karlo Media Lab session in Tampere",ph:"Photos coming soon",
 form_t_lab:"Sign up for <em>Media Lab</em>"},
fi:{n_concept:"Konsepti",n_proj:"Projektit",n_vid:"Videot",n_gal:"Galleria",
 kick:"Karlo Media Lab · Tampere",slogan:"Keksi. Luo. Kuvaa.",watch:"Katso videomme",
 lead:"Elokuvastudio, jossa osallistujat kehittävät omia projektejaan ja oppivat tekemällä – ensimmäisestä ideasta ensi-iltaan.",
 mq:["Keksi","Luo","Kuvaa"],
 concept_k:"Konsepti",concept_t:"Oma projekti, <em>opittu tekemällä</em>",
 concept_d:"Ideasta valkokankaalle: osallistujat käyvät itse läpi elokuvan teon jokaisen vaiheen.",
 concept_l:[["Luova ajattelu","Tarinoiden, hahmojen ja maailmojen keksiminen."],["Käsikirjoitus","Idea muuttuu kohtauksiksi ja repliikeiksi."],["Videotuotanto","Kuvauksen suunnittelu kuin oikealla kuvausryhmällä."],
  ["Varmuutta kameran edessä","Rentoutta ja rohkeutta linssin edessä."],["Näytteleminen","Roolin tekeminen äänellä, ilmeillä ja keholla."],["Kuvaaminen","Rajaus, valo ja liike – kameralla ja puhelimella."],
  ["Editointi","Elokuva kootaan kuvatusta materiaalista musiikin ja äänen kanssa."],["Tiimityö","Jokainen elokuva tehdään yhdessä."],["Ensi-iltapäivä","Valmiit elokuvat esitetään suurena päivänä."]],
 how_k:"Vaihe vaiheelta",how_t:"Miten tunti <em>etenee</em>",
 s1_t:"Idea ja käsikirjoitus",s1_d:"Keksimme tarinan ja hahmot ja kirjoitamme lyhyen käsikirjoituksen.",
 s2_t:"Kuvaus",s2_d:"Kuvaamme kameralla ja puhelimella: valitsemme kuvakulman, valon ja paikan.",
 s3_t:"Editointi ja ääni",s3_d:"Kokoamme kuvatun materiaalin elokuvaksi ja lisäämme musiikin ja äänet.",
 s4_t:"<em>Ensi-ilta</em>",s4_d:"Katsomme valmiin elokuvan yhdessä – se on meidän ensi-iltamme.",
 proj_k:"Projektimme",proj_t:"Mitä <em>kuvaamme</em>",
 pr1_k:"Projekti",pr1_t:"Lempipaikkani",pr1_d:"Jokainen kuvaa oman lempipaikkansa ja kertoo, miksi se on hänelle erityinen.",
 pr2_k:"Sarja",pr2_t:"Operaatio",pr2_d:"Vakava esitystapa kuin oikeassa reportaasissa – ja hauskat kommentit.",
 vid_k:"Video",vid_t:"Meidän <em>elokuvamme</em>",vid_d:"Napauta videota laittaaksesi äänen päälle; uudelleen – tauko.",ig:"Katso Instagramissa",vph:"Video tulossa pian",snd_on:"Ääni päälle",snd_off:"Tauko",
 kg_aria:"Käännä objektiivia vaihtaaksesi kuvaa", gal_k:"Galleria",gal_t:"Kuvia <em>studiolta</em>",gal_d:"Hetkiä Karlo Media Labin tunneilta: ideoita, kuvauksia ja ensi-iltoja.",gal_alt:"Karlo Media Labin tunti Tampereella",ph:"Kuvat tulossa pian",
 form_t_lab:"Ilmoittaudu <em>Media Labiin</em>"},
ru:{n_concept:"Концепция",n_proj:"Проекты",n_vid:"Ролики",n_gal:"Галерея",
 kick:"Karlo Media Lab · Тампере",slogan:"Придумывай. Создавай. Снимай.",watch:"Смотреть ролики",
 lead:"Киностудия, где участники развивают собственные проекты и учатся на практике — от первой идеи до премьеры.",
 mq:["Придумывай","Создавай","Снимай"],
 concept_k:"Концепция",concept_t:"Свой проект — <em>и обучение на практике</em>",
 concept_d:"От идеи до большого экрана: каждый шаг создания фильма участники проходят сами.",
 concept_l:[["Креативное мышление","Придумываем истории, героев и миры."],["Сценарий","Превращаем идею в сцены и реплики."],["Видеопроизводство","Планируем съёмку, как настоящая съёмочная группа."],
  ["Уверенность перед камерой","Чувствовать себя свободно перед объективом."],["Актёрское мастерство","Играем роль голосом, мимикой и движением."],["Съёмка","Кадр, свет и движение — на камеру и телефон."],
  ["Монтаж","Собираем фильм из отснятого, добавляем музыку и звук."],["Работа в команде","Каждый фильм мы делаем вместе."],["Финальный день премьеры","Готовые фильмы показываем в большой день."]],
 how_k:"Шаг за шагом",how_t:"Как проходит <em>занятие</em>",
 s1_t:"Идея и сценарий",s1_d:"Придумываем историю и героев, записываем короткий сценарий.",
 s2_t:"Съёмка",s2_d:"Снимаем на камеру и телефон: выбираем кадр, свет и место.",
 s3_t:"Монтаж и звук",s3_d:"Собираем отснятое в фильм, добавляем музыку и звук.",
 s4_t:"<em>Премьера</em>",s4_d:"Вместе смотрим готовый фильм — это наша премьера.",
 proj_k:"Наши проекты",proj_t:"Что мы <em>снимаем</em>",
 pr1_k:"Проект",pr1_t:"Моё любимое место",pr1_d:"Каждый снимает своё любимое место и рассказывает, чем оно для него особенное.",
 pr2_k:"Рубрика",pr2_t:"Операция",pr2_d:"Серьёзная подача, как в настоящем репортаже, — и смешные комментарии.",
 vid_k:"Видео",vid_t:"Наши <em>фильмы</em>",vid_d:"Нажмите на видео, чтобы включить звук; ещё раз — пауза.",ig:"Смотреть в Instagram",vph:"Скоро здесь ролик",snd_on:"Включить звук",snd_off:"Пауза",
 kg_aria:"Поверните объектив, чтобы сменить фото", gal_k:"Галерея",gal_t:"Кадры из <em>студии</em>",gal_d:"Моменты с занятий Karlo Media Lab: идеи, съёмки и премьеры.",gal_alt:"Занятие Karlo Media Lab в Тампере",ph:"Скоро здесь фото",
 form_t_lab:"Запись в <em>Media Lab</em>"},
uk:{n_concept:"Концепція",n_proj:"Проєкти",n_vid:"Ролики",n_gal:"Галерея",
 kick:"Karlo Media Lab · Тампере",slogan:"Вигадуй. Створюй. Знімай.",watch:"Дивитися ролики",
 lead:"Кіностудія, де учасники розвивають власні проєкти й навчаються на практиці — від першої ідеї до прем'єри.",
 mq:["Вигадуй","Створюй","Знімай"],
 concept_k:"Концепція",concept_t:"Власний проєкт — <em>і навчання на практиці</em>",
 concept_d:"Від ідеї до великого екрана: кожен крок створення фільму учасники проходять самі.",
 concept_l:[["Креативне мислення","Вигадуємо історії, героїв і світи."],["Сценарій","Перетворюємо ідею на сцени й репліки."],["Відеовиробництво","Плануємо зйомку, як справжня знімальна група."],
  ["Впевненість перед камерою","Почуватися вільно перед об'єктивом."],["Акторська майстерність","Граємо роль голосом, мімікою й рухом."],["Зйомка","Кадр, світло й рух — на камеру й телефон."],
  ["Монтаж","Збираємо фільм із відзнятого, додаємо музику й звук."],["Робота в команді","Кожен фільм ми робимо разом."],["Фінальний день прем'єри","Готові фільми показуємо у великий день."]],
 how_k:"Крок за кроком",how_t:"Як проходить <em>заняття</em>",
 s1_t:"Ідея та сценарій",s1_d:"Вигадуємо історію та героїв, записуємо короткий сценарій.",
 s2_t:"Зйомка",s2_d:"Знімаємо на камеру й телефон: обираємо кадр, світло й місце.",
 s3_t:"Монтаж і звук",s3_d:"Збираємо відзняте у фільм, додаємо музику й звук.",
 s4_t:"<em>Прем'єра</em>",s4_d:"Разом дивимося готовий фільм — це наша прем'єра.",
 proj_k:"Наші проєкти",proj_t:"Що ми <em>знімаємо</em>",
 pr1_k:"Проєкт",pr1_t:"Моє улюблене місце",pr1_d:"Кожен знімає своє улюблене місце й розповідає, чим воно для нього особливе.",
 pr2_k:"Рубрика",pr2_t:"Операція",pr2_d:"Серйозна подача, як у справжньому репортажі, — і смішні коментарі.",
 vid_k:"Відео",vid_t:"Наші <em>фільми</em>",vid_d:"Натисніть на відео, щоб увімкнути звук; ще раз — пауза.",ig:"Дивитися в Instagram",vph:"Незабаром тут ролик",snd_on:"Увімкнути звук",snd_off:"Пауза",
 kg_aria:"Поверніть об’єктив, щоб змінити фото", gal_k:"Галерея",gal_t:"Кадри зі <em>студії</em>",gal_d:"Моменти із занять Karlo Media Lab: ідеї, зйомки й прем'єри.",gal_alt:"Заняття Karlo Media Lab у Тампере",ph:"Незабаром тут фото",
 form_t_lab:"Запис до <em>Media Lab</em>"}
};

const CAM = '<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="16" width="44" height="30" rx="6"/><path d="M20 16l3-6h10l3 6"/><circle cx="28" cy="31" r="8"/></svg>';
/* soft staggered entrance for the rendered gallery and film cards (CSS: .fx / .fx-on in fx-pages.css) */
const fxIO = "IntersectionObserver" in window && !KD.reduce.matches
  ? new IntersectionObserver(es => es.forEach(e => {
      if(!e.isIntersecting) return;
      const el = e.target; fxIO.unobserve(el);
      el.style.transitionDelay = (Number(el.dataset.fxi) % 3) * .1 + "s";
      el.classList.add("fx-on");
      el.addEventListener("transitionend", () => { el.style.transitionDelay = ""; }, {once: true});
    }), {rootMargin: "0px 0px -8% 0px", threshold: .08})
  : null;
function fx(els, seen){
  els.forEach((el, i) => {
    el.classList.add("fx"); el.dataset.fxi = i;
    if(seen || !fxIO) el.classList.add("fx-on"); else fxIO.observe(el);
  });
}
function gallery(){
  const g = document.getElementById("grid"); if(!g) return;   /* the gallery is now the lens-knob gallery in the HTML */
  const seen = !!g.querySelector(".fx-on");
  g.innerHTML = GALLERY.length
    ? GALLERY.map(n => '<figure class="ph" data-lb="img/medialab/' + n + '.webp"><img src="img/medialab/' + n + '-600.webp" srcset="img/medialab/' + n + '-600.webp 600w, img/medialab/' + n + '.webp 1200w" sizes="(min-width:900px) 25vw, 50vw" width="600" height="750" alt="' + esc(KD.t("gal_alt")) + '" loading="lazy" decoding="async"></figure>').join("")
    : Array.from({length: PLACEHOLDERS}, () => '<div class="ph empty"><div>' + CAM + '<span>' + esc(KD.t("ph")) + '</span></div></div>').join("");
  fx(Array.from(g.children), seen);
}
/* ---------- videos ---------- */
const IG_URL = "https://www.instagram.com/karlo_design/";
const IG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>';
const SND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path class="x" d="M17 9l5 6M22 9l-5 6"/><path class="w" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z" fill="#090909"/></svg>';
const VCAM = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="18" width="36" height="28" rx="6"/><path d="M42 28l14-8v24l-14-8"/><circle cx="16" cy="27" r="2.5" fill="#e2412a" stroke="none"/></svg>';
const reduceMotion = KD.reduce.matches;
const players = [];
let ytQueue = [], ytLoading = false;

function loadYT(cb){
  if(window.YT && YT.Player) return cb();
  ytQueue.push(cb);
  if(ytLoading) return; ytLoading = true;
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => { prev && prev(); ytQueue.splice(0).forEach(f => f()); };
  const t = document.createElement("script"); t.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(t);
}

/* Each player: {box, mode:"muted"|"sound"|"paused", api:{play,pause,mute,unmuteRestart}} */
function setMode(pl, mode){
  pl.mode = mode;
  pl.box.classList.toggle("on", mode === "sound");
  pl.box.classList.toggle("paused", mode === "paused");
  pl.hit.setAttribute("aria-label", KD.t(mode === "sound" ? "snd_off" : "snd_on"));
}
function tap(pl){
  if(!pl.ready) return;
  if(pl.mode === "sound"){ pl.api.pause(); setMode(pl, "paused"); return; }
  players.forEach(o => { if(o !== pl && o.mode === "sound"){ o.api.mute(); if(reduceMotion || !o.visible){ o.api.pause(); setMode(o, "paused"); } else setMode(o, "muted"); } });
  if(pl.mode === "paused" && pl.heard) pl.api.resume(); else pl.api.unmuteRestart();
  pl.heard = true;
  setMode(pl, "sound");
}
function mp4Api(v){
  return {
    play(){ v.muted = true; const p = v.play(); p && p.catch(() => {}); },
    pause(){ v.pause(); },
    mute(){ v.muted = true; },
    resume(){ v.muted = false; v.play().catch(() => {}); },
    unmuteRestart(){ v.muted = false; v.currentTime = 0; v.play().catch(() => {}); }
  };
}
function ytApi(p){
  return {
    play(){ p.mute(); p.playVideo(); },
    pause(){ p.pauseVideo(); },
    mute(){ p.mute(); },
    resume(){ p.unMute(); p.setVolume(100); p.playVideo(); },
    unmuteRestart(){ p.unMute(); p.setVolume(100); p.seekTo(0, true); p.playVideo(); }
  };
}

function videos(){
  const wrap = document.getElementById("vids");
  wrap.innerHTML = "";
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
    const pl = players.find(x => x.box === e.target); if(!pl) return;
    pl.visible = e.isIntersecting;
    if(!pl.ready) return;
    if(!e.isIntersecting && pl.mode !== "paused"){ pl.api.pause(); if(pl.mode === "sound") setMode(pl, "paused"); else pl.idle = true; }
    else if(e.isIntersecting && pl.idle && pl.mode === "muted"){ pl.idle = false; pl.api.play(); }
  }), {threshold: .25}) : null;

  VIDEOS.forEach((v, i) => {
    const card = document.createElement("article"); card.className = "vcard";
    const box = document.createElement("div"); box.className = "vbox";
    if(v.ratio) box.style.aspectRatio = v.ratio;
    const has = v.type === "youtube" || v.type === "instagram" ? !!v.id : !!v.src;
    if(v.type === "instagram" && has){
      box.classList.add("ig-embed");
      /* the player of Instagram loads only on a tap: nothing is asked from Instagram before (offices often block it) */
      box.innerHTML = '<button type="button" class="ig-tap" aria-label="Karlo Media Lab — Instagram"><img src="assets/img/medialab-800.webp" alt="" loading="lazy" decoding="async"><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg></span></button>';
      box.firstChild.addEventListener("click", () => {
        box.innerHTML = '<iframe src="https://www.instagram.com/reel/' + encodeURIComponent(v.id) + '/embed/" allowtransparency="true" allow="autoplay; encrypted-media; picture-in-picture" title="Karlo Media Lab — Instagram"></iframe>'; });
    } else if(!has){
      box.classList.add("ph");
      box.innerHTML = '<div>'+VCAM+'<span data-i18n="vph">'+esc(KD.t("vph"))+'</span></div>';
    } else {
      box.innerHTML = '<button class="vhit" type="button"></button><span class="snd">'+SND+'</span><span class="vplay">'+PLAY+'</span>';
      const pl = {box, hit: box.querySelector(".vhit"), mode: reduceMotion ? "paused" : "muted", ready: false, visible: true, idle: false, heard: false};
      players.push(pl);
      pl.hit.addEventListener("click", () => tap(pl));
      if(v.type === "youtube"){
        const holder = document.createElement("div"); holder.className = "yt"; box.prepend(holder);
        loadYT(() => {
          const yp = new YT.Player(holder, {
            videoId: v.id, host: "https://www.youtube-nocookie.com",
            playerVars: {autoplay: reduceMotion ? 0 : 1, mute: 1, loop: 1, playlist: v.id, playsinline: 1, controls: 0, rel: 0, modestbranding: 1, disablekb: 1},
            events: {
              onReady: () => { pl.api = ytApi(yp); pl.ready = true; yp.mute(); if(pl.mode === "muted" && pl.visible) yp.playVideo(); },
              onStateChange: e => { if(e.data === 0){ yp.seekTo(0, true); yp.playVideo(); } }
            }
          });
        });
      } else {
        const vid = document.createElement("video");
        vid.muted = true; vid.defaultMuted = true; vid.loop = true; vid.playsInline = true;
        vid.setAttribute("muted", ""); vid.setAttribute("playsinline", ""); vid.setAttribute("loop", "");
        vid.preload = reduceMotion ? "metadata" : "auto";
        if(!reduceMotion) vid.autoplay = true;
        if(v.poster) vid.poster = v.poster;
        vid.src = v.src;
        box.prepend(vid);
        pl.api = mp4Api(vid); pl.ready = true;
        vid.addEventListener("ended", () => { vid.currentTime = 0; vid.play().catch(() => {}); });
      }
      setMode(pl, pl.mode);
      io && io.observe(box);
    }
    card.appendChild(box);
    const body = document.createElement("div"); body.className = "body";
    body.innerHTML = '<h3 data-vt="'+i+'"></h3><p data-vd="'+i+'"></p>'+
      '<a class="btn ig" target="_blank" rel="noopener" href="'+esc(v.insta || IG_URL)+'">'+IG_ICON+'<span data-i18n="ig">'+esc(KD.t("ig"))+'</span></a>';
    card.appendChild(body);
    wrap.appendChild(card);
  });
  fx(Array.from(wrap.children), false);
  videoText();
}
function videoText(){
  document.querySelectorAll("[data-vt]").forEach(el => { const t = VIDEOS[el.dataset.vt].title; el.textContent = t[KD.lang] || t.en || ""; });
  document.querySelectorAll("[data-vd]").forEach(el => { const d = VIDEOS[el.dataset.vd].desc; el.textContent = d[KD.lang] || d.en || ""; });
  players.forEach(pl => setMode(pl, pl.mode));
}
videos();
KD.onLang(() => { gallery(); videoText(); });
KD.page(T);
})();
