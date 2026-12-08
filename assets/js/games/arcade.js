/* Karlo_design — shared core of the small single-player games (game-laser.html, game-pack.html, game-catch.html).
   KDArcade.start(dict, game): merges the common texts, builds the HUD (score · time · best), the start / result
   panels, sound (Web Audio, generated — no files), vibration (Android) and the iPhone haptic tick, the personal
   best in localStorage. A game object gives: id, time (seconds or 0), init(api), begin(), tick(dt), end().
   These games give no discount: the real codes come only from «Snake for three» (game.html), and the result panel says so. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const COMMON = {
en:{g_score:"Score",g_time:"Time",g_best:"Best",g_start:"Start",g_again:"Play again",g_newbest:"New personal best!",g_over:"Round over",
  g_yours:"Your score: {s}",g_bestis:"Your best: {b}",g_snake_t:"Want a real discount?",g_snake_d:"Play «Snake for three» with two friends — the top three win up to −50 % on a keychain or a box.",
  g_snake_b:"Play the snake",g_all:"All games",g_nodisc:"This game is just for fun — there is no prize in it.",g_paused:"Paused — tap to go on",g_sound:"Sound"},
fi:{g_score:"Pisteet",g_time:"Aika",g_best:"Paras",g_start:"Aloita",g_again:"Pelaa uudelleen",g_newbest:"Uusi oma ennätys!",g_over:"Kierros päättyi",
  g_yours:"Pisteesi: {s}",g_bestis:"Paras tuloksesi: {b}",g_snake_t:"Haluatko oikean alennuksen?",g_snake_d:"Pelaa «Matopeli kolmelle» kahden kaverin kanssa — kolme parasta voittaa jopa −50 % avaimenperästä tai rasiasta.",
  g_snake_b:"Pelaa matopeliä",g_all:"Kaikki pelit",g_nodisc:"Tämä peli on vain huvin vuoksi — siinä ei ole palkintoa.",g_paused:"Tauko — jatka napauttamalla",g_sound:"Ääni"},
ru:{g_score:"Очки",g_time:"Время",g_best:"Рекорд",g_start:"Начать",g_again:"Ещё раз",g_newbest:"Новый личный рекорд!",g_over:"Раунд окончен",
  g_yours:"Твой результат: {s}",g_bestis:"Твой рекорд: {b}",g_snake_t:"Хочешь настоящую скидку?",g_snake_d:"Сыграй в «Змейку на троих» с двумя друзьями — тройка лучших получает до −50 % на брелок или коробочку.",
  g_snake_b:"Играть в змейку",g_all:"Все игры",g_nodisc:"Эта игра просто для удовольствия — приза в ней нет.",g_paused:"Пауза — нажми, чтобы продолжить",g_sound:"Звук"},
uk:{g_score:"Очки",g_time:"Час",g_best:"Рекорд",g_start:"Почати",g_again:"Ще раз",g_newbest:"Новий особистий рекорд!",g_over:"Раунд завершено",
  g_yours:"Твій результат: {s}",g_bestis:"Твій рекорд: {b}",g_snake_t:"Хочеш справжню знижку?",g_snake_d:"Зіграй у «Змійку на трьох» з двома друзями — трійка найкращих отримує до −50 % на брелок або скриньку.",
  g_snake_b:"Грати в змійку",g_all:"Усі ігри",g_nodisc:"Ця гра просто для задоволення — призу в ній немає.",g_paused:"Пауза — натисни, щоб продовжити",g_sound:"Звук"}
};
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");

/* ---------- sound ---------- */
let ac = null, muted = false;
try{ muted = localStorage.getItem("kd_arcade_mute") === "1"; }catch(e){}
function audio(){
  try{
    if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(!C) return null;
      try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch(e){}
      ac = new C(); }
    if(ac.state !== "running"){ const r = ac.resume(); r && r.catch && r.catch(() => {}); }
    return ac;
  }catch(e){ return null; }
}
function unlock(){ const a = audio(); if(!a) return; try{ const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); }catch(e){} }
["touchend", "click", "keydown"].forEach(t => addEventListener(t, unlock, {capture:true, passive:true}));
/* a short tone: frequency, length, wave, volume, slide to (Hz) */
function tone(f, d, type, vol, to){
  if(muted) return; const a = audio(); if(!a || a.state !== "running") return;
  const t0 = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type || "sine"; o.frequency.setValueAtTime(f, t0); if(to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol || .2, t0 + .006); g.gain.exponentialRampToValueAtTime(.0008, t0 + d);
  o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + .02);
}
/* filtered noise: sawdust, laser hiss, a wooden knock */
function noise(d, freq, vol, q){
  if(muted) return; const a = audio(); if(!a || a.state !== "running") return;
  const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), c = b.getChannelData(0);
  for(let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; fl.type = "bandpass"; fl.frequency.value = freq || 1200; fl.Q.value = q || 1.2; g.gain.value = vol || .25;
  s.connect(fl); fl.connect(g); g.connect(a.destination); s.start();
}
/* the site's pentatonic (A major), so the games sound like the menu and the Workshop knob */
const PENTA = [0, 2, 4, 7, 9].map(d => 440 * Math.pow(2, d / 12));
const note = i => PENTA[((i % 5) + 5) % 5] * Math.pow(2, Math.floor(i / 5));
const SND = {
  tick: () => noise(.03, 2400, .12, 3),
  knock: () => { tone(180, .09, "sine", .3, 110); noise(.04, 900, .18, 2); },
  good: i => { tone(note(i || 0), .22, "triangle", .2); tone(note((i || 0) + 2) * 2, .12, "sine", .06); },
  bad: () => { tone(220, .25, "sawtooth", .08, 110); noise(.12, 400, .15, .8); },
  laser: () => tone(1600 + Math.random() * 300, .05, "square", .025, 2400),
  win: () => [0, 2, 4, 5, 7].forEach((k, i) => setTimeout(() => tone(note(k), .3, "triangle", .18), i * 90)),
  start: () => [0, 4].forEach((k, i) => setTimeout(() => tone(note(k), .16, "triangle", .16), i * 110))
};

/* ---------- vibration: Android vibrate, iPhone haptic tick through a hidden switch (iOS 18+) ---------- */
const canVibrate = typeof navigator.vibrate === "function" && /Android/i.test(navigator.userAgent);
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let hap = null, lastBuzz = 0;
if(isIOS){
  hap = document.createElement("label"); hap.setAttribute("aria-hidden", "true");
  hap.style.cssText = "position:fixed;left:0;top:0;display:block;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none;z-index:-1";
  const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1; hap.appendChild(i);
  document.addEventListener("DOMContentLoaded", () => document.body.appendChild(hap));
}
function buzz(ms){
  const now = performance.now(); if(now - lastBuzz < 50) return; lastBuzz = now;
  if(canVibrate){ try{ navigator.vibrate(ms || 12); }catch(e){} }
  else if(hap && hap.isConnected){ try{ hap.click(); }catch(e){} }
}

/* ---------- the game shell ---------- */
window.KDArcade = {
  start(dict, G){
    const D = {};
    ["en", "fi", "ru", "uk"].forEach(l => { D[l] = Object.assign({}, COMMON[l], dict[l]); });
    KD.page(D);
    const t = k => KD.t(k), reduce = () => KD.reduce && KD.reduce.matches;
    const root = $(".ar-game"), stage = $(".ar-stage", root), cv = $("canvas", stage);
    const hud = {score:$(".ar-score b", root), time:$(".ar-time b", root), best:$(".ar-best b", root)};
    const over = $(".ar-over", root), intro = $(".ar-intro", root), pauseEl = $(".ar-pause", root), muteB = $(".ar-mute", root);
    const KEY = "kd_arcade_best_" + G.id;
    let best = 0; try{ best = +localStorage.getItem(KEY) || 0; }catch(e){}
    const S = {score:0, left:G.time || 0, on:false, paused:false};
    const g = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    function size(){
      dpr = Math.min(2, devicePixelRatio || 1); const r = stage.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if(G.resize) G.resize(W, H);
    }
    new ResizeObserver(() => { size(); if(!S.on && G.draw) G.draw(); }).observe(stage);
    const show = () => { hud.score.textContent = S.score; hud.best.textContent = best; hud.time.textContent = G.time ? Math.max(0, Math.ceil(S.left)) : (G.stat ? G.stat() : "—"); };
    const api = {
      g, get W(){ return W; }, get H(){ return H; }, cv, stage, S, t, reduce, SND, buzz, note,
      add(n){ S.score = Math.max(0, S.score + n); show(); if(n > 0){ hud.score.parentElement.classList.remove("pop"); void hud.score.offsetWidth; hud.score.parentElement.classList.add("pop"); } },
      over: finish, pause: on => pause(on),
      /* floating «+3» labels in the stage */
      float(x, y, txt, cls){ const el = document.createElement("i"); el.className = "ar-float " + (cls || ""); el.textContent = txt; el.style.left = x + "px"; el.style.top = y + "px"; stage.appendChild(el); setTimeout(() => el.remove(), 900); },
      shake(){ if(reduce()) return; stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake"); }
    };
    G.init(api); size(); show(); if(G.draw) G.draw();
    let raf = 0, last = 0;
    function loop(now){
      raf = 0; if(!S.on || S.paused) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if(G.time){ S.left -= dt; if(S.left <= 0){ S.left = 0; show(); finish(); return; } }
      G.tick(dt); show();
      raf = requestAnimationFrame(loop);
    }
    function begin(){
      S.score = 0; S.left = G.time || 0; S.on = true; S.paused = false; root.classList.remove("paused");
      intro.hidden = true; over.hidden = true; pauseEl.hidden = true; root.classList.add("playing");
      G.begin(); show(); SND.start(); buzz(15);
      last = performance.now(); if(!raf) raf = requestAnimationFrame(loop);
      cv.focus({preventScroll:true});
    }
    function finish(){
      if(!S.on) return; S.on = false; root.classList.remove("playing", "paused"); if(G.end) G.end();
      const nb = S.score > best; if(nb){ best = S.score; try{ localStorage.setItem(KEY, String(best)); }catch(e){} }
      $(".ar-nb", over).hidden = !nb; overTxt();
      over.hidden = false; show(); nb ? SND.win() : SND.knock(); buzz(nb ? 40 : 20);
      setTimeout(() => { const b = $(".ar-again", over); b && b.focus({preventScroll:true}); }, 60);
    }
    function pause(on){
      if(!S.on || S.paused === on) return; S.paused = on; pauseEl.hidden = !on; root.classList.toggle("paused", on); if(G.pause) G.pause(on);
      if(!on){ last = performance.now(); if(!raf) raf = requestAnimationFrame(loop); }
    }
    $(".ar-go", root).addEventListener("click", begin);
    $(".ar-again", root).addEventListener("click", begin);
    pauseEl.addEventListener("click", () => pause(false));
    document.addEventListener("visibilitychange", () => { if(document.hidden) pause(true); });
    const muteTxt = () => { muteB.setAttribute("aria-pressed", String(!muted)); muteB.classList.toggle("off", muted); muteB.setAttribute("aria-label", t("g_sound")); };
    muteB.addEventListener("click", () => { muted = !muted; try{ localStorage.setItem("kd_arcade_mute", muted ? "1" : "0"); }catch(e){} muteTxt(); if(!muted) SND.tick(); });
    /* the other games, from the shared list (games.js) */
    const more = $(".ar-more");
    const moreList = () => { if(!more || !window.KD_GAMES) return; const here = location.pathname.split("/").pop();
      more.innerHTML = KD_GAMES.filter(x => x.href.split("#")[0] !== here).map(x => `<a class="btn" href="${KD.esc(x.href)}"><span>${KD.esc(x.title[KD.lang] || x.title.en)}</span></a>`).join(""); };
    moreList();
    /* the result lines, also re-written when the language changes */
    function overTxt(){ $(".ar-res", over).textContent = fill(t("g_yours"), {s:S.score}); $(".ar-bst", over).textContent = fill(t("g_bestis"), {b:best}); }
    muteTxt(); KD.onLang(() => { muteTxt(); moreList(); show(); if(!over.hidden) overTxt(); if(G.lang) G.lang(); if(!S.on && G.draw) G.draw(); });
    /* the stage keeps the keys while a round runs */
    addEventListener("keydown", e => { if(S.on && !S.paused && G.key && G.key(e, true)) e.preventDefault(); else if(e.key === "Escape" && S.on) pause(!S.paused); });
    addEventListener("keyup", e => { if(S.on && G.key) G.key(e, false); });
  }
};
})();
