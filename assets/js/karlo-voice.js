/* KARLO AI — voice: the visitor speaks, Karlo answers aloud and moves his lips in time with the words.
   Loaded only when the owner has switched voice on (the microphone button is hidden otherwise).
   · Tap the microphone — conversation mode: Karlo listens, answers aloud, listens again, until you tap again or press Esc.
   · Press and hold — push-to-talk: recording while held, sent on release.
   Speech → text: the recording goes to the workshop's own server (/api/stt → ElevenLabs); the browser's built-in recognition
   is used only where recording is impossible. Text → speech: /api/tts returns audio + character timings → mouth shapes. */
(function(){
"use strict";
if(window.KarloVoice) return;

const TX = {
  ru:{listen:"Слушаю… Говорите.", denied:"Нет доступа к микрофону. Разрешите его в настройках браузера или напишите текстом.", none:"Не расслышал. Попробуйте ещё раз.", fail:"Голос сейчас недоступен — давайте текстом.", hint:"Нажмите — разговор голосом; удерживайте — сказать одну фразу."},
  en:{listen:"Listening… Go ahead.", denied:"No access to the microphone. Allow it in the browser settings or type instead.", none:"I didn't catch that. Please try again.", fail:"Voice is unavailable right now — let's use text.", hint:"Tap for a voice conversation; hold to say one phrase."},
  fi:{listen:"Kuuntelen… Puhu vain.", denied:"Mikrofoniin ei ole pääsyä. Salli se selaimen asetuksista tai kirjoita.", none:"En saanut selvää. Yritä uudelleen.", fail:"Ääni ei ole nyt käytettävissä — jatketaan tekstillä.", hint:"Napauta: puhekeskustelu; pidä pohjassa: yksi lause."},
  uk:{listen:"Слухаю… Говоріть.", denied:"Немає доступу до мікрофона. Дозвольте його в налаштуваннях браузера або напишіть.", none:"Не розчув. Спробуйте ще раз.", fail:"Голос зараз недоступний — давайте текстом.", hint:"Натисніть — розмова голосом; утримуйте — одна фраза."},
};
const BCP = {ru:"ru-RU", en:"en-US", fi:"fi-FI", uk:"uk-UA"};

let o = null;                 /* options from the widget: {api, sid, lang, faces, root, send, note} */
let ctx = null, stream = null, rec = null, chunks = [], vadRaf = 0, mode = "", holdT = 0, holding = false, justHeld = false;
let playing = null, queue = [], speakingGen = 0, lipRaf = 0;
const tx = k => (TX[o && o.lang] || TX.en)[k];
const mood = s => o && o.faces.forEach(f => f.set(s));
const mouth = v => o && o.faces.forEach(f => f.mouth(v));
const mic = () => o && o.root.querySelector(".kai-mic");
const note = t => { if(o && o.note) o.note(t); };
const ac = () => { if(!ctx){ const C = window.AudioContext || window.webkitAudioContext; ctx = C ? new C() : null; } if(ctx && ctx.state === "suspended") ctx.resume(); return ctx; };

/* ---------- listening ---------- */
let streamP = null;
const warm = () => stream && stream.active ? Promise.resolve(stream) : (streamP = streamP || navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true}}).then(s => (streamP = null, stream = s), e => { streamP = null; throw e; }));
async function listen(){
  stopSpeaking();
  if(!window.MediaRecorder || !navigator.mediaDevices) return webSpeech();
  try{ stream = await warm(); }
  catch(e){ note(tx("denied")); end(); return; }
  if(mode === "ptt" && !holding){ note(tx("hint")); end(); return; }     /* released before the microphone was ready */
  const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find(t => MediaRecorder.isTypeSupported(t)) || "";
  rec = new MediaRecorder(stream, type ? {mimeType:type} : undefined); chunks = [];
  rec.ondataavailable = e => { if(e.data.size) chunks.push(e.data); };
  rec.onstop = () => transcribe(new Blob(chunks, {type:rec.mimeType || "audio/webm"}));
  rec.start(250);
  mood("listen"); mic().classList.add("rec");
  if(!holding) vad();
}
/* end of phrase: 1.2 s of quiet after speech, or 20 s in total */
function vad(){
  const a = ac(); if(!a){ setTimeout(stopRec, 8000); return; }
  const src = a.createMediaStreamSource(stream), an = a.createAnalyser(); an.fftSize = 1024; src.connect(an);
  const buf = new Uint8Array(an.fftSize), t0 = performance.now(); let spoke = false, quietSince = 0;
  const tick = () => {
    if(!rec || rec.state !== "recording"){ src.disconnect(); return; }
    an.getByteTimeDomainData(buf); let s = 0; for(const v of buf){ const d = (v - 128) / 128; s += d * d; }
    const rms = Math.sqrt(s / buf.length), now = performance.now();
    if(rms > 0.035){ spoke = true; quietSince = 0; } else if(spoke && !quietSince) quietSince = now;
    if((spoke && quietSince && now - quietSince > 1200) || now - t0 > 20000 || (!spoke && now - t0 > 8000)){ src.disconnect(); stopRec(!spoke); return; }
    vadRaf = requestAnimationFrame(tick);
  };
  vadRaf = requestAnimationFrame(tick);
}
function stopRec(silent){
  cancelAnimationFrame(vadRaf); mic() && mic().classList.remove("rec");
  if(rec && rec.state === "recording"){ if(silent) rec.onstop = () => { note(tx("none")); end(); }; rec.stop(); }
}
async function transcribe(blob){
  mood("think");
  if(blob.size < 600){ note(tx("none")); return mode === "talk" ? setTimeout(listen, 400) : end(); }
  const fd = new FormData(); fd.append("sid", o.sid); fd.append("lang", o.lang); fd.append("audio", blob, "speech");
  try{
    const r = await fetch(o.api + "/api/stt", {method:"POST", body:fd});
    const j = await r.json();
    if(!r.ok) throw new Error(j.error);
    if(!(j.text || "").trim()){ note(tx("none")); return mode === "talk" ? listen() : end(); }
    o.send(j.text.trim());                 /* the widget answers, then calls KarloVoice.speak() */
  }catch(e){ note(tx("fail")); end(); }
}
/* fallback where recording is impossible (old browsers): the browser's own recognition */
function webSpeech(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){ note(tx("fail")); end(); return; }
  const r = new SR(); r.lang = BCP[o.lang] || "en-US"; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = e => { const t = e.results[0][0].transcript; mic().classList.remove("rec"); mood("think"); o.send(t); };
  r.onerror = e => { mic().classList.remove("rec"); note(e.error === "not-allowed" ? tx("denied") : tx("none")); end(); };
  r.onend = () => mic() && mic().classList.remove("rec");
  rec = {state:"recording", stop:() => r.stop()};
  mood("listen"); mic().classList.add("rec"); r.start();
}

/* ---------- speaking ---------- */
const sentences = text => (String(text).replace(/\*\*|[#*_`>]/g, "").replace(/https?:\/\/\S+/g, "").match(/[^.!?…\n]+[.!?…]*\s*/g) || [])
  .reduce((a, s) => { s = s.trim(); if(!s) return a; if(a.length && (a[a.length - 1] + " " + s).length < 220) a[a.length - 1] += " " + s; else a.push(s); return a; }, []).slice(0, 12);

function viseme(ch){
  ch = (ch || "").toLowerCase();
  if(/[аaяä]/.test(ch)) return "A";
  if(/[оуюёoöuy]/.test(ch)) return "O";
  if(/[еэиыіїєeij]/.test(ch)) return "E";
  if(/[мбпmbpвфvfw]/.test(ch)) return "M";
  if(/[\s,.!?;:—–-]/.test(ch)) return "rest";
  return "small";
}
async function fetchTts(text){
  const r = await fetch(o.api + "/api/tts", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({sid:o.sid, text, lang:o.lang})});
  if(!r.ok) throw new Error("tts " + r.status);
  const j = await r.json(), a = ac();
  const bin = atob(j.audio), u = new Uint8Array(bin.length); for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return {buf:await a.decodeAudioData(u.buffer), al:j.alignment};
}
async function speak(text, lang){
  if(!o) return;
  if(lang) o.lang = lang;
  const gen = ++speakingGen, parts = sentences(text);
  if(!parts.length || !ac()) return after(gen);
  let next = fetchTts(parts[0]).catch(() => null);
  for(let i = 0; i < parts.length; i++){
    const cur = await next;
    if(gen !== speakingGen) return;
    if(!cur){ if(i === 0) note(tx("fail")); break; }
    if(i + 1 < parts.length) next = fetchTts(parts[i + 1]).catch(() => null);
    await play(cur, gen);
    if(gen !== speakingGen) return;
  }
  after(gen);
}
function play({buf, al}, gen){
  return new Promise(res => {
    const a = ac(), src = a.createBufferSource(), an = a.createAnalyser(); an.fftSize = 512;
    src.buffer = buf; src.connect(an); an.connect(a.destination);
    const t0 = a.currentTime + 0.05; src.start(t0); playing = src; mood("speak");
    const chars = al && al.characters, starts = al && al.character_start_times_seconds;
    const amp = new Uint8Array(an.fftSize); let k = 0, last = "";
    const tick = () => {
      if(gen !== speakingGen) return;
      const t = a.currentTime - t0; let v = "rest";
      if(chars && starts){ while(k + 1 < starts.length && starts[k + 1] <= t) k++; v = t >= 0 ? viseme(chars[k]) : "rest"; }
      else { an.getByteTimeDomainData(amp); let m = 0; for(const x of amp) m = Math.max(m, Math.abs(x - 128)); v = m > 40 ? "A" : m > 22 ? "E" : m > 9 ? "small" : "rest"; }
      if(v !== last){ mouth(v); last = v; }
      lipRaf = requestAnimationFrame(tick);
    };
    lipRaf = requestAnimationFrame(tick);
    src.onended = () => { cancelAnimationFrame(lipRaf); mouth("rest"); playing = null; res(); };
  });
}
function after(gen){
  if(gen !== speakingGen) return;
  mood("idle");
  if(mode === "ptt") mode = "";
  if(mode === "talk") setTimeout(() => { if(mode === "talk" && !playing) listen(); }, 350);
}
function stopSpeaking(){ speakingGen++; cancelAnimationFrame(lipRaf); if(playing){ try{ playing.stop(); }catch(e){} playing = null; } }

/* ---------- control ---------- */
function end(){
  mode = ""; stopRec(); cancelAnimationFrame(vadRaf);
  if(stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
  mic() && mic().classList.remove("rec");
  if(o && o.faces[0] && o.faces[0].state !== "speak") mood("idle");
}
function stop(){ stopSpeaking(); end(); mood("idle"); }
function done(){ after(speakingGen); }

/* tap = conversation; press and hold = push-to-talk */
function bind(btn){
  if(btn.dataset.kv) return; btn.dataset.kv = "1"; btn.title = tx("hint");
  btn.addEventListener("pointerdown", e => { try{ btn.setPointerCapture(e.pointerId); }catch(x){} if(navigator.mediaDevices) warm().catch(() => {}); holdT = setTimeout(() => { holding = justHeld = true; stopSpeaking(); mode = "ptt"; ac(); listen(); }, 380); });
  const up = () => { clearTimeout(holdT); if(holding){ holding = false; stopRec(); } };
  btn.addEventListener("pointerup", up); btn.addEventListener("pointercancel", up);
  btn.addEventListener("contextmenu", e => e.preventDefault());
}
function init(opts){ o = Object.assign(o || {}, opts); if(mic()) bind(mic()); }
function toggle(opts){
  o = Object.assign(o || {}, opts);
  bind(mic());
  if(justHeld){ justHeld = false; return; }        /* the click that ends a hold is not a tap */
  if(mode === "ptt") return;
  if(mode === "talk" || playing){ stop(); return; }
  ac(); mode = "talk"; note(tx("listen")); listen();
}

window.KarloVoice = {init, toggle, speak, stop, done, active:() => !!mode || !!playing, _viseme:viseme, _sentences:sentences};
})();
