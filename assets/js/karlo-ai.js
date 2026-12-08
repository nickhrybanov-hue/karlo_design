/* Karlo_design — KARLO AI, the virtual employee of the workshop (the chat on every page).
   - A small wooden master sits in the lower right corner, breathes, blinks and follows the pointer with his eyes.
   - Once (first visit) he offers help in a quiet bubble; «Not now» or × and he stays silent for the session.
   - The chat talks to the Worker (assets/js/karlo-config.js → api). The answer streams in (SSE).
     Without a server, or when the owner switched the assistant off, the chat is honest about it and offers WhatsApp.
   - Photos, works from the catalogue, a pre-order card that is sent only by the visitor's own button,
     questions handed to the master and his answers (polled), «start again», «delete my data».
   - Voice lives in karlo-voice.js and is loaded only when the visitor presses the microphone. */
(() => {
"use strict";
if(window.KarloAI) return;
const CFG = Object.assign({api:"", whatsapp:"358415778406", privacy:"privacy.html#karlo"}, window.KARLO_CFG || {});
const API = String(CFG.api || "").replace(/\/+$/, "");
const KD = window.KD;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TX = {
  ru:{name:"KARLO", role:"Помощник мастерской", on:"Online", standby:"Режим ожидания", off:"Отдыхает", live:"Мастер на связи",
    hi:"Привет! Я Карло, виртуальный помощник этой мастерской. Помогу придумать что-нибудь интересное из дерева. Если понадобится — просто позови меня.",
    hi_yes:"Давай поговорим", hi_no:"Не сейчас", open:"Открыть чат с Карло", close:"Закрыть", ph:"Напишите Карло…", send:"Отправить",
    photo:"Прикрепить фото", mic:"Говорить голосом", menu:"Ещё", restart:"Начать заново", forget:"Удалить мои данные",
    first:"Здравствуйте! Я Карло. Расскажите, что хотите сделать из дерева, — или спросите о мастерской, мастер-классах и заказах.",
    note:"Карло — AI-помощник. Заявку подтверждает мастер. Не пишите лишних личных данных.", privacy:"Конфиденциальность",
    off_t:"Сейчас я отдыхаю, но мастер на связи. Напишите ему в WhatsApp — я подготовил текст из вашего сообщения.",
    standby_t:"Я сейчас в режиме ожидания. Мастер ответит сам — напишите ему в WhatsApp.",
    wa:"Написать мастеру в WhatsApp", err:"Связь прервалась. Попробуйте ещё раз или напишите мастеру в WhatsApp.",
    limit:"На сегодня я наговорился — напишите мастеру в WhatsApp, он ответит.", master:"Мастер", you:"Вы",
    order_t:"Предварительная заявка", order_note:"Это предварительная заявка: цену, срок и возможность изготовления подтвердит мастер.",
    consent:"Согласен(на), чтобы мастер получил мои контакты для этой заявки", order_send:"Отправить мастеру", order_edit:"Изменить",
    order_ok:"Заявка {n} отправлена мастеру. Он свяжется с вами, чтобы подтвердить детали.", order_need:"Отметьте согласие, чтобы отправить заявку.",
    asked:"Передал вопрос мастеру. Как только он ответит, я покажу ответ здесь.", answered:"Мастер ответил",
    f_what:"Что сделать", f_for:"Для кого", f_size:"Размер", f_material:"Материал", f_engraving:"Гравировка", f_text:"Текст / изображение",
    f_photos:"Фото", f_budget:"Бюджет", f_date:"Срок", f_name:"Имя", f_contact:"Контакт",
    big:"Файл больше 8 МБ.", type:"Можно прикрепить только изображение (JPG, PNG, WebP, HEIC).", up:"Загружаю фото…",
    forget_q:"Удалить этот разговор и загруженные фото?", forgot:"Готово: разговор и фото удалены.", view:"Смотреть",
    wa_msg:"Здравствуйте! Пишу с сайта Karlo_design:\n"},
  en:{name:"KARLO", role:"Workshop assistant", on:"Online", standby:"Standby", off:"Resting", live:"The master is here",
    hi:"Hi! I'm Karlo, the virtual assistant of this workshop. I'll help you come up with something interesting made of wood. Just call me when you need me.",
    hi_yes:"Let's talk", hi_no:"Not now", open:"Open the chat with Karlo", close:"Close", ph:"Write to Karlo…", send:"Send",
    photo:"Attach a photo", mic:"Talk by voice", menu:"More", restart:"Start again", forget:"Delete my data",
    first:"Hello! I'm Karlo. Tell me what you'd like to make of wood — or ask about the workshop, the classes and orders.",
    note:"Karlo is an AI assistant. The master confirms every request. Please don't share more personal data than needed.", privacy:"Privacy",
    off_t:"I'm resting right now, but the master is reachable. Write to him on WhatsApp — I've prepared the text from your message.",
    standby_t:"I'm on standby. The master will answer himself — write to him on WhatsApp.",
    wa:"Message the master on WhatsApp", err:"The connection dropped. Try again or message the master on WhatsApp.",
    limit:"I've talked a lot today — please message the master on WhatsApp, he'll answer.", master:"Master", you:"You",
    order_t:"Pre-order request", order_note:"This is a pre-order request: the master will confirm the price, the date and whether it can be made.",
    consent:"I agree that the master receives my contact details for this request", order_send:"Send to the master", order_edit:"Change",
    order_ok:"Request {n} is sent to the master. He'll contact you to confirm the details.", order_need:"Please tick the consent box to send the request.",
    asked:"I've passed your question to the master. As soon as he answers, I'll show it here.", answered:"The master answered",
    f_what:"What", f_for:"For whom", f_size:"Size", f_material:"Material", f_engraving:"Engraving", f_text:"Text / image",
    f_photos:"Photos", f_budget:"Budget", f_date:"Needed by", f_name:"Name", f_contact:"Contact",
    big:"The file is larger than 8 MB.", type:"Only an image can be attached (JPG, PNG, WebP, HEIC).", up:"Uploading the photo…",
    forget_q:"Delete this conversation and the uploaded photos?", forgot:"Done: the conversation and photos are deleted.", view:"View",
    wa_msg:"Hello! I'm writing from the Karlo_design website:\n"},
  fi:{name:"KARLO", role:"Työpajan avustaja", on:"Paikalla", standby:"Valmiustila", off:"Lepää", live:"Mestari on paikalla",
    hi:"Hei! Olen Karlo, tämän työpajan virtuaalinen avustaja. Autan keksimään jotain kiinnostavaa puusta. Kutsu minua, kun tarvitset.",
    hi_yes:"Jutellaan", hi_no:"Ei nyt", open:"Avaa keskustelu Karlon kanssa", close:"Sulje", ph:"Kirjoita Karlolle…", send:"Lähetä",
    photo:"Liitä kuva", mic:"Puhu äänellä", menu:"Lisää", restart:"Aloita alusta", forget:"Poista tietoni",
    first:"Hei! Olen Karlo. Kerro, mitä haluaisit tehdä puusta — tai kysy työpajasta, kursseista ja tilauksista.",
    note:"Karlo on tekoälyavustaja. Mestari vahvistaa jokaisen pyynnön. Älä jaa tarpeettomia henkilötietoja.", privacy:"Tietosuoja",
    off_t:"Lepään nyt, mutta mestarin tavoittaa. Kirjoita hänelle WhatsAppissa — valmistelin tekstin viestistäsi.",
    standby_t:"Olen valmiustilassa. Mestari vastaa itse — kirjoita hänelle WhatsAppissa.",
    wa:"Kirjoita mestarille WhatsAppissa", err:"Yhteys katkesi. Yritä uudelleen tai kirjoita mestarille WhatsAppissa.",
    limit:"Olen puhunut tänään paljon — kirjoita mestarille WhatsAppissa, hän vastaa.", master:"Mestari", you:"Sinä",
    order_t:"Alustava tilaus", order_note:"Tämä on alustava tilaus: mestari vahvistaa hinnan, ajan ja toteutettavuuden.",
    consent:"Hyväksyn, että mestari saa yhteystietoni tätä pyyntöä varten", order_send:"Lähetä mestarille", order_edit:"Muuta",
    order_ok:"Pyyntö {n} on lähetetty mestarille. Hän ottaa yhteyttä vahvistaakseen yksityiskohdat.", order_need:"Rastita suostumus lähettääksesi pyynnön.",
    asked:"Välitin kysymyksesi mestarille. Näytän vastauksen täällä heti, kun hän vastaa.", answered:"Mestari vastasi",
    f_what:"Mitä", f_for:"Kenelle", f_size:"Koko", f_material:"Materiaali", f_engraving:"Kaiverrus", f_text:"Teksti / kuva",
    f_photos:"Kuvat", f_budget:"Budjetti", f_date:"Tarvitaan", f_name:"Nimi", f_contact:"Yhteystieto",
    big:"Tiedosto on yli 8 Mt.", type:"Vain kuvan voi liittää (JPG, PNG, WebP, HEIC).", up:"Ladataan kuvaa…",
    forget_q:"Poistetaanko tämä keskustelu ja ladatut kuvat?", forgot:"Valmis: keskustelu ja kuvat on poistettu.", view:"Katso",
    wa_msg:"Hei! Kirjoitan Karlo_design-sivustolta:\n"},
  uk:{name:"KARLO", role:"Помічник майстерні", on:"Online", standby:"Режим очікування", off:"Відпочиває", live:"Майстер на зв'язку",
    hi:"Привіт! Я Карло, віртуальний помічник цієї майстерні. Допоможу вигадати щось цікаве з дерева. Якщо знадобиться — просто поклич мене.",
    hi_yes:"Поговорімо", hi_no:"Не зараз", open:"Відкрити чат з Карло", close:"Закрити", ph:"Напишіть Карло…", send:"Надіслати",
    photo:"Додати фото", mic:"Говорити голосом", menu:"Ще", restart:"Почати знову", forget:"Видалити мої дані",
    first:"Вітаю! Я Карло. Розкажіть, що хочете зробити з дерева, — або запитайте про майстерню, майстер-класи й замовлення.",
    note:"Карло — AI-помічник. Заявку підтверджує майстер. Не пишіть зайвих особистих даних.", privacy:"Конфіденційність",
    off_t:"Зараз я відпочиваю, але майстер на зв'язку. Напишіть йому у WhatsApp — я підготував текст із вашого повідомлення.",
    standby_t:"Я зараз у режимі очікування. Майстер відповість сам — напишіть йому у WhatsApp.",
    wa:"Написати майстрові у WhatsApp", err:"Зв'язок перервався. Спробуйте ще раз або напишіть майстрові у WhatsApp.",
    limit:"На сьогодні я наговорився — напишіть майстрові у WhatsApp, він відповість.", master:"Майстер", you:"Ви",
    order_t:"Попередня заявка", order_note:"Це попередня заявка: ціну, термін і можливість виготовлення підтвердить майстер.",
    consent:"Згоден(на), щоб майстер отримав мої контакти для цієї заявки", order_send:"Надіслати майстрові", order_edit:"Змінити",
    order_ok:"Заявку {n} надіслано майстрові. Він зв'яжеться з вами, щоб підтвердити деталі.", order_need:"Позначте згоду, щоб надіслати заявку.",
    asked:"Передав питання майстрові. Щойно він відповість, я покажу відповідь тут.", answered:"Майстер відповів",
    f_what:"Що зробити", f_for:"Для кого", f_size:"Розмір", f_material:"Матеріал", f_engraving:"Гравіювання", f_text:"Текст / зображення",
    f_photos:"Фото", f_budget:"Бюджет", f_date:"Термін", f_name:"Ім'я", f_contact:"Контакт",
    big:"Файл більший за 8 МБ.", type:"Можна додати лише зображення (JPG, PNG, WebP, HEIC).", up:"Завантажую фото…",
    forget_q:"Видалити цю розмову й завантажені фото?", forgot:"Готово: розмову й фото видалено.", view:"Дивитися",
    wa_msg:"Вітаю! Пишу з сайту Karlo_design:\n"}
};
const lang = () => { const l = (KD && KD.lang) || document.documentElement.lang || "en"; return TX[l] ? l : (l === "ua" ? "uk" : "en"); };
const t = k => (TX[lang()] || TX.en)[k];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[c]);
/* a tiny, safe markdown: **bold**, line breaks; nothing else becomes HTML */
const fmt = s => esc(s).replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
const store = (o, k, v) => { try{ if(v === undefined) return o.getItem(k); if(v === null) o.removeItem(k); else o.setItem(k, v); }catch(e){} return null; };
const LS = (k, v) => store(localStorage, k, v), SS = (k, v) => store(sessionStorage, k, v);
const newSid = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join(""));
let sid = LS("kai_sid") || ""; if(!/^[\w-]{16,64}$/.test(sid)){ sid = newSid(); LS("kai_sid", sid); }
const waLink = text => "https://wa.me/" + CFG.whatsapp + "?text=" + encodeURIComponent(t("wa_msg") + (text || ""));

/* ---------- markup ---------- */
const I = {
  close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>',
  photo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 6l1.5-2.5h4L15.5 6"/></svg>',
  mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  more:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/></svg>',
  wa:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7c-1.5 0-2.9-.4-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.2.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.3z"/></svg>'
};
const root = document.createElement("div");
root.className = "kai"; root.dataset.mode = API ? "loading" : "off";
root.innerHTML =
  '<button type="button" class="kai-l" aria-haspopup="dialog" aria-expanded="false"><span class="kai-lf"></span><i class="kai-dot" aria-hidden="true"></i></button>' +
  '<div class="kai-hi" hidden role="status"><button type="button" class="kai-hi-x"></button><p class="kai-hi-t"></p>' +
    '<div class="kai-hi-b"><button type="button" class="kai-btn pri kai-hi-yes"></button><button type="button" class="kai-btn kai-hi-no"></button></div></div>' +
  '<section class="kai-p" role="dialog" aria-modal="true" aria-labelledby="kaiName" hidden>' +
    '<header class="kai-h"><span class="kai-hf"></span><span class="kai-ht"><b id="kaiName"></b><small class="kai-st"><i></i><span></span></small></span>' +
      '<button type="button" class="kai-ib kai-more" aria-haspopup="menu" aria-expanded="false">' + I.more + '</button>' +
      '<button type="button" class="kai-ib kai-x">' + I.close + '</button>' +
      '<div class="kai-menu" role="menu" hidden><button type="button" role="menuitem" class="kai-restart"></button><button type="button" role="menuitem" class="kai-forget"></button></div></header>' +
    '<div class="kai-log" aria-live="polite"></div>' +
    '<div class="kai-att" hidden></div>' +
    '<form class="kai-f" autocomplete="off"><label class="kai-ib kai-ph"><input type="file" accept="image/*" hidden>' + I.photo + '</label>' +
      '<textarea rows="1" maxlength="2000" enterkeyhint="send"></textarea>' +
      '<button type="button" class="kai-ib kai-mic" hidden>' + I.mic + '</button>' +
      '<button type="submit" class="kai-ib kai-go">' + I.send + '</button></form>' +
    '<p class="kai-note"><span></span> <a target="_blank" rel="noopener"></a></p>' +
  '</section>';
document.body.appendChild(root);
const $ = s => root.querySelector(s);
const L = $(".kai-l"), P = $(".kai-p"), LOG = $(".kai-log"), TA = $("textarea"), FORM = $(".kai-f"), HI = $(".kai-hi"), ATT = $(".kai-att");
const face = window.KarloFace ? window.KarloFace.mount($(".kai-lf")) : null;
const hface = window.KarloFace ? window.KarloFace.mount($(".kai-hf")) : null;
const faces = [face, hface].filter(Boolean);
const mood = s => faces.forEach(f => f.set(s));

function texts(){
  L.setAttribute("aria-label", t("open")); $("#kaiName").textContent = t("name");
  $(".kai-x").setAttribute("aria-label", t("close")); $(".kai-more").setAttribute("aria-label", t("menu"));
  $(".kai-restart").textContent = t("restart"); $(".kai-forget").textContent = t("forget");
  $(".kai-ph").setAttribute("aria-label", t("photo")); $(".kai-ph").title = t("photo");
  $(".kai-mic").setAttribute("aria-label", t("mic")); $(".kai-mic").title = t("mic");
  $(".kai-go").setAttribute("aria-label", t("send")); TA.placeholder = t("ph"); TA.setAttribute("aria-label", t("ph"));
  $(".kai-hi-t").textContent = t("hi"); $(".kai-hi-yes").textContent = t("hi_yes"); $(".kai-hi-no").textContent = t("hi_no");
  $(".kai-hi-x").setAttribute("aria-label", t("close")); $(".kai-hi-x").innerHTML = I.close;
  $(".kai-note span").textContent = t("note"); const a = $(".kai-note a"); a.textContent = t("privacy"); a.href = CFG.privacy;
  status();
}

/* ---------- server state ---------- */
let voiceLoaded = false;
let conf = {mode: API ? "loading" : "off", voice:false, turnstile:"", owner_live:false};
function status(){
  const m = conf.owner_live ? "live" : conf.mode === "on" ? "on" : conf.mode === "standby" ? "standby" : conf.mode === "loading" ? "on" : "off";
  root.dataset.mode = m; $(".kai-st span").textContent = t(m);
  $(".kai-mic").hidden = !(conf.voice && conf.mode === "on");
  if(conf.voice && conf.mode === "on" && !voiceLoaded){ voiceLoaded = true; voiceReady(); }
}
async function api(path, opt){
  const r = await fetch(API + path, Object.assign({headers:{"Content-Type":"application/json"}}, opt));
  let j = null; try{ j = await r.json(); }catch(e){}
  if(!r.ok) throw Object.assign(new Error((j && j.error) || ("HTTP " + r.status)), {status:r.status, body:j});
  return j;
}
async function loadConf(){
  if(!API){ conf.mode = "off"; status(); return; }
  try{ conf = Object.assign(conf, await api("/api/config?lang=" + lang(), {method:"GET", headers:{}})); }
  catch(e){ conf.mode = "off"; }
  status();
}

/* ---------- the log ---------- */
let history = [];   /* what is on screen: {role, text, works, order, number} */
function bubble(m){
  const d = document.createElement("div");
  d.className = "kai-m " + m.role;
  if(m.role === "owner") d.innerHTML = '<span class="kai-who">' + esc(t("master")) + '</span>';
  const b = document.createElement("div"); b.className = "kai-b"; b.innerHTML = fmt(m.text || "");
  d.appendChild(b);
  if(m.images && m.images.length) d.insertAdjacentHTML("beforeend", '<div class="kai-imgs">' + m.images.map(u => '<img src="' + esc(u) + '" alt="" loading="lazy">').join("") + '</div>');
  if(m.wa) d.insertAdjacentHTML("beforeend", '<a class="kai-btn wa" target="_blank" rel="noopener" href="' + esc(waLink(m.wa === true ? "" : m.wa)) + '">' + I.wa + '<span>' + esc(t("wa")) + '</span></a>');
  LOG.appendChild(d); scrollEnd(); return b;
}
function works(items){
  if(!items || !items.length) return;
  const d = document.createElement("div"); d.className = "kai-works";
  d.innerHTML = items.map(w => '<a class="kai-w" href="' + esc(w.url || "#") + '"' + (/^https?:/.test(w.url || "") ? ' target="_blank" rel="noopener"' : "") + '>' +
    (w.img ? '<img src="' + esc(w.img) + '" alt="' + esc(w.title) + '" loading="lazy">' : "") +
    '<b>' + esc(w.title) + '</b>' + (w.desc ? '<small>' + esc(w.desc) + '</small>' : "") + '</a>').join("");
  LOG.appendChild(d); scrollEnd();
}
const FIELDS = ["what", "for", "size", "material", "engraving", "text", "budget", "date", "name", "contact"];
function orderCard(o){
  const old = LOG.querySelector('.kai-order[data-id="' + CSS.escape(o.id) + '"]'); if(old) old.remove();
  const d = document.createElement("div"); d.className = "kai-order"; d.dataset.id = o.id;
  const rows = FIELDS.filter(k => o[k]).map(k => '<dt>' + esc(t("f_" + k)) + '</dt><dd>' + esc(o[k]) + '</dd>').join("");
  const ph = (o.photos || []).map(u => '<img src="' + esc(u) + '" alt="" loading="lazy">').join("");
  d.innerHTML = '<b class="kai-ot">' + esc(t("order_t")) + '</b><dl>' + rows + '</dl>' + (ph ? '<div class="kai-imgs">' + ph + '</div>' : "") +
    '<p class="kai-on">' + esc(t("order_note")) + '</p>' +
    (o.number ? '<p class="kai-ok">' + esc(t("order_ok").replace("{n}", o.number)) + '</p>' :
    '<label class="kai-cons"><input type="checkbox"> <span>' + esc(t("consent")) + '</span> <a target="_blank" rel="noopener" href="' + esc(CFG.privacy) + '">' + esc(t("privacy")) + '</a></label>' +
    '<div class="kai-ob"><button type="button" class="kai-btn pri kai-osend">' + esc(t("order_send")) + '</button><button type="button" class="kai-btn kai-oedit">' + esc(t("order_edit")) + '</button></div>');
  LOG.appendChild(d); scrollEnd();
  const s = d.querySelector(".kai-osend"); if(!s) return;
  s.addEventListener("click", async () => {
    if(!d.querySelector(".kai-cons input").checked){ d.querySelector(".kai-cons").classList.add("need"); bubble({role:"karlo sys", text:t("order_need")}); return; }
    s.disabled = true; mood("think");
    try{
      const r = await api("/api/order", {method:"POST", body:JSON.stringify({sid, id:o.id, consent:true, lang:lang()})});
      o.number = r.number; orderCard(o); mood("happy"); setTimeout(() => mood("idle"), 2600);
    }catch(e){ s.disabled = false; mood("sorry"); bubble({role:"karlo", text:t("err"), wa:true}); setTimeout(() => mood("idle"), 2500); }
  });
  d.querySelector(".kai-oedit").addEventListener("click", () => { TA.value = t("order_edit") + ": "; TA.focus(); grow(); });
}
const scrollEnd = () => requestAnimationFrame(() => { LOG.scrollTop = LOG.scrollHeight; });
function render(msgs){
  LOG.innerHTML = ""; history = msgs || [];
  bubble({role:"karlo", text:t("first")});
  history.forEach(m => { if(m.text || (m.images && m.images.length)) bubble(m); if(m.works) works(m.works); if(m.order) orderCard(m.order); });
}

/* ---------- attachments ---------- */
let attach = [];   /* {id, url} */
const OK_TYPES = /^image\/(jpeg|png|webp|heic|heif|gif)$/;
$(".kai-ph input").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if(!f) return;
  if(!OK_TYPES.test(f.type)){ bubble({role:"karlo sys", text:t("type")}); return; }
  if(f.size > 8 * 1024 * 1024){ bubble({role:"karlo sys", text:t("big")}); return; }
  if(!API || conf.mode !== "on"){ bubble({role:"karlo", text:t(conf.mode === "standby" ? "standby_t" : "off_t"), wa:true}); return; }
  const chip = document.createElement("span"); chip.className = "kai-chip up"; chip.textContent = t("up"); ATT.hidden = false; ATT.appendChild(chip);
  try{
    const fd = new FormData(); fd.append("sid", sid); fd.append("file", f, f.name);
    const r = await fetch(API + "/api/upload", {method:"POST", body:fd}); const j = await r.json().catch(() => ({}));
    if(!r.ok) throw new Error(j.error || "upload");
    attach.push({id:j.id, url:j.url});
    chip.className = "kai-chip"; chip.innerHTML = '<img src="' + esc(j.url) + '" alt=""><button type="button" aria-label="×">×</button>';
    chip.querySelector("button").onclick = () => { attach = attach.filter(a => a.id !== j.id); chip.remove(); ATT.hidden = !ATT.children.length; };
  }catch(err){ chip.remove(); ATT.hidden = !ATT.children.length; bubble({role:"karlo sys", text:err.message === "type" ? t("type") : t("err")}); }
});

/* ---------- Turnstile (only if the server asks for it) ---------- */
let tsToken = "", tsReady = null, tsWidget = null, tsRes = null;
/* a token works once: after it is used the widget is reset, so a new conversation ("Start again") gets a fresh one */
function turnstile(){
  if(!conf.turnstile) return Promise.resolve("");
  if(tsToken) return Promise.resolve(tsToken);
  if(tsReady) return tsReady;
  tsReady = new Promise(res => {
    tsRes = tok => { tsRes = null; if(tok) tsToken = tok; else tsReady = null; res(tok || ""); };
    setTimeout(() => { if(tsRes) tsRes(""); }, 15000);      /* never hang the chat: the server then answers 403 and the visitor gets the WhatsApp link */
    if(tsWidget != null && window.turnstile){ window.turnstile.reset(tsWidget); return; }
    window.__kaiTs = () => {
      const box = document.createElement("div"); box.className = "kai-ts"; P.appendChild(box);
      tsWidget = window.turnstile.render(box, {sitekey:conf.turnstile, appearance:"interaction-only", callback:tok => tsRes && tsRes(tok), "error-callback":() => tsRes && tsRes("")});
    };
    if(window.turnstile) window.__kaiTs();
    else { const sc = document.createElement("script"); sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__kaiTs"; sc.async = true; sc.onerror = () => tsRes && tsRes(""); document.head.appendChild(sc); }
  });
  return tsReady;
}
function tsUsed(){ tsToken = ""; tsReady = null; }

/* ---------- talking ---------- */
let busy = false, resumeLater = false;
async function send(text, opts){
  text = String(text || "").trim(); opts = opts || {};
  if(busy){ if(opts.resume) resumeLater = true; else voiceEnd(opts, false); return; }
  if(!text && !attach.length && !opts.resume) return;
  if(API && conf.mode === "loading") await loadConf();
  const imgs = attach.map(a => a.url), ids = attach.map(a => a.id);
  attach = []; ATT.innerHTML = ""; ATT.hidden = true;
  if(!opts.silent) bubble({role:"user", text, images:imgs});
  if(!API || conf.mode !== "on" || conf.owner_live && opts.resume){
    if(opts.resume) return;
    bubble({role:"karlo", text:t(conf.mode === "standby" ? "standby_t" : "off_t"), wa:text || true}); mood("sorry"); setTimeout(() => mood("idle"), 2200); voiceEnd(opts, false); return;
  }
  busy = true; root.classList.add("busy"); mood("think");
  let b = null, acc = "", spoken = "";
  try{
    const tok = await turnstile();
    const r = await fetch(API + "/api/chat", {method:"POST", headers:{"Content-Type":"application/json", "Accept":"text/event-stream"},
      body:JSON.stringify({sid, text, resume:!!opts.resume, attachments:ids, lang:lang(), page:location.pathname.split("/").pop() || "index.html", turnstile:tok, voice:!!opts.voice})});
    if(r.status === 429){ bubble({role:"karlo", text:t("limit"), wa:text}); mood("sorry"); voiceEnd(opts, false); return; }
    if(!r.ok || !r.body) throw new Error("HTTP " + r.status);
    tsUsed();
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "";
    for(;;){
      const {value, done} = await rd.read(); if(done) break;
      buf += dec.decode(value, {stream:true});
      let i;
      while((i = buf.indexOf("\n\n")) >= 0){
        const raw = buf.slice(0, i); buf = buf.slice(i + 2);
        let ev = "message", data = "";
        raw.split("\n").forEach(l => { if(l.startsWith("event:")) ev = l.slice(6).trim(); else if(l.startsWith("data:")) data += l.slice(5).trim(); });
        let j = {}; try{ j = data ? JSON.parse(data) : {}; }catch(e){ continue; }
        if(ev === "text"){ if(!b){ b = bubble({role:"karlo", text:""}); mood("idle"); } acc += j.delta || ""; b.innerHTML = fmt(acc); scrollEnd(); }
        else if(ev === "break"){ if(acc){ spoken += acc + "\n"; } b = null; acc = ""; }
        else if(ev === "state"){ if(j.face) mood(j.face); }
        else if(ev === "works") works(j.items);
        else if(ev === "order") orderCard(j.order);
        else if(ev === "owner"){ bubble({role:"karlo sys", text:t("asked")}); pending = true; poll(); }
        else if(ev === "mode"){ conf = Object.assign(conf, j); status(); }
        else if(ev === "error"){ bubble({role:"karlo", text:j.message || t("err"), wa:text}); mood("sorry"); }
      }
    }
    spoken += acc;
    if(faces[0] && faces[0].state === "think") mood("idle");
    if(opts.voice && spoken && window.KarloVoice) window.KarloVoice.speak(spoken, lang());
    else voiceEnd(opts, true);
  }catch(e){
    bubble({role:"karlo", text:t("err"), wa:text}); mood("sorry"); setTimeout(() => mood("idle"), 2500); voiceEnd(opts, false);
  }finally{
    busy = false; root.classList.remove("busy");
    if(resumeLater){ resumeLater = false; setTimeout(() => send("", {silent:true, resume:true}), 0); }
  }
}
/* a voice message that got no spoken answer: keep listening (ok) or stop the voice mode (error) */
function voiceEnd(opts, ok){ if(opts.voice && window.KarloVoice) ok ? window.KarloVoice.done() : window.KarloVoice.stop(); }

/* the master's answers and his live messages (polled) */
let pending = false, pollT = 0, lastEv = LS("kai_ev") || "0";
async function poll(){
  clearTimeout(pollT);
  if(!API || conf.mode === "off") return;
  try{
    const j = await api("/api/events?sid=" + encodeURIComponent(sid) + "&after=" + encodeURIComponent(lastEv), {method:"GET", headers:{}});
    (j.events || []).forEach(e => {
      lastEv = String(e.id); LS("kai_ev", lastEv);
      if(e.type === "owner_message" || e.type === "owner_answer"){
        if(P.hidden) root.classList.add("news");
        bubble({role:"owner", text:e.text});
        if(e.type === "owner_answer" && conf.mode === "on" && !conf.owner_live) send("", {silent:true, resume:true});
      }else if(e.type === "karlo_message"){ bubble({role:"karlo", text:e.text}); }
    });
    if(typeof j.owner_live === "boolean" && j.owner_live !== conf.owner_live){ conf.owner_live = j.owner_live; status(); }
    pending = !!j.pending;
  }catch(e){}
  const delay = !P.hidden ? (pending || conf.owner_live ? 8000 : 30000) : (pending ? 60000 : 0);
  if(delay) pollT = setTimeout(poll, delay);
}

/* ---------- open / close ---------- */
let loaded = false, lastFocus = null;
async function open(){
  HI.hidden = true; root.classList.add("open"); root.classList.remove("news");
  P.hidden = false; L.setAttribute("aria-expanded", "true"); lastFocus = document.activeElement;
  document.documentElement.classList.add("kai-lock");
  requestAnimationFrame(() => P.classList.add("in"));
  mood("greet"); setTimeout(() => { if(faces[1] && faces[1].state === "greet") mood("idle"); }, 1600);
  if(!loaded){
    loaded = true; render([]);
    await loadConf();
    if(API && conf.mode !== "off"){
      try{ const j = await api("/api/history?sid=" + encodeURIComponent(sid), {method:"GET", headers:{}}); if(j && j.messages) render(j.messages); pending = !!(j && j.pending);
        if(j && j.last_event != null && +j.last_event > +lastEv){ lastEv = String(j.last_event); LS("kai_ev", lastEv); } }catch(e){}
    }
  }
  poll(); vv();
  if(matchMedia("(hover:hover)").matches) TA.focus({preventScroll:true});
}
function close(){
  P.classList.remove("in"); L.setAttribute("aria-expanded", "false"); root.classList.remove("open");
  document.documentElement.classList.remove("kai-lock");
  $(".kai-menu").hidden = true;
  if(window.KarloVoice) window.KarloVoice.stop();
  setTimeout(() => { P.hidden = true; }, reduce ? 0 : 320);
  mood("idle"); (lastFocus && lastFocus.focus ? lastFocus : L).focus({preventScroll:true});
  clearTimeout(pollT); if(pending) pollT = setTimeout(poll, 60000);
}
L.addEventListener("click", () => P.hidden ? open() : close());
$(".kai-x").addEventListener("click", close);
document.addEventListener("keydown", e => {
  if(P.hidden) return;
  if(e.key === "Escape"){ if(window.KarloVoice && window.KarloVoice.active()) window.KarloVoice.stop(); else close(); }
  if(e.key === "Tab"){
    const f = Array.from(P.querySelectorAll("button:not([hidden]),textarea,a[href],input[type=checkbox],.kai-ph")).filter(x => x.offsetParent && !x.closest("[hidden]"));
    const i = f.indexOf(document.activeElement);
    if(e.shiftKey && i <= 0){ e.preventDefault(); f[f.length - 1].focus(); } else if(!e.shiftKey && i === f.length - 1){ e.preventDefault(); f[0].focus(); }
  }
});
const grow = () => { TA.style.height = "auto"; TA.style.height = Math.min(120, TA.scrollHeight) + "px"; };
TA.addEventListener("input", grow);
TA.addEventListener("keydown", e => { if(e.key === "Enter" && !e.shiftKey && !e.isComposing){ e.preventDefault(); FORM.requestSubmit(); } });
FORM.addEventListener("submit", e => { e.preventDefault(); const v = TA.value; TA.value = ""; grow(); send(v); });

/* menu: start again / delete my data */
const MENU = $(".kai-menu"), MB = $(".kai-more");
MB.addEventListener("click", () => { MENU.hidden = !MENU.hidden; MB.setAttribute("aria-expanded", String(!MENU.hidden)); if(!MENU.hidden) MENU.querySelector("button").focus(); });
$(".kai-restart").addEventListener("click", () => { MENU.hidden = true; sid = newSid(); LS("kai_sid", sid); LS("kai_ev", "0"); lastEv = "0"; pending = false; render([]); });
$(".kai-forget").addEventListener("click", async () => {
  MENU.hidden = true; if(!confirm(t("forget_q"))) return;
  if(API){ try{ await api("/api/forget", {method:"POST", body:JSON.stringify({sid})}); }catch(e){} }
  sid = newSid(); LS("kai_sid", sid); LS("kai_ev", "0"); lastEv = "0"; pending = false; render([]); bubble({role:"karlo sys", text:t("forgot")});
});

/* voice: the module is loaded only when the visitor asks for it */
$(".kai-mic").addEventListener("click", async () => {
  if(!window.KarloVoice){
    await new Promise((res, rej) => { const s = document.createElement("script"); s.src = (document.querySelector('script[src*="karlo-ai.js"]') || {src:""}).src.replace("karlo-ai.js", "karlo-voice.js"); s.onload = res; s.onerror = rej; document.head.appendChild(s); }).catch(() => {});
  }
  if(window.KarloVoice) window.KarloVoice.toggle(voiceOpts());
});
function voiceOpts(){ return {api:API, sid, lang:lang(), faces, root, send:txt => send(txt, {voice:true}), note:txt => bubble({role:"karlo sys", text:txt})}; }
/* when the owner has switched voice on, load the module ahead so the microphone reacts at once (audio must start inside the tap) */
function voiceReady(){
  if(window.KarloVoice){ window.KarloVoice.init(voiceOpts()); return; }
  const s = document.createElement("script"); s.src = (document.querySelector('script[src*="karlo-ai.js"]') || {src:""}).src.replace("karlo-ai.js", "karlo-voice.js");
  s.onload = () => window.KarloVoice && window.KarloVoice.init(voiceOpts()); document.head.appendChild(s);
}

/* ---------- the first-visit offer (once, quietly) ---------- */
function offer(){
  if(LS("kai_hi") || SS("kai_quiet") || !P.hidden) return;
  let last = performance.now();
  const touch = () => { last = performance.now(); };
  addEventListener("scroll", touch, {passive:true}); addEventListener("pointerdown", touch, {passive:true});
  const check = () => {
    if(!P.hidden || SS("kai_quiet") || document.querySelector("[data-kai-noffer]")) return;   /* e.g. the game: never pop up over the controls */
    /* not while the person is filling in a form: wait until no form is on screen */
    const formOnScreen = [...document.querySelectorAll("main form")].some(f => { const r = f.getBoundingClientRect(); return r.height && r.bottom > 0 && r.top < innerHeight; });
    if(performance.now() - last < 2500 || document.hidden || formOnScreen || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)){ setTimeout(check, 1200); return; }
    LS("kai_hi", "1"); HI.hidden = false; requestAnimationFrame(() => HI.classList.add("in")); mood("greet");
    setTimeout(() => mood("idle"), 1800);
    setTimeout(() => { if(!HI.hidden) quiet(); }, 16000);
  };
  setTimeout(check, 8000);
}
function quiet(){ SS("kai_quiet", "1"); HI.classList.remove("in"); setTimeout(() => { HI.hidden = true; }, 300); }
$(".kai-hi-yes").addEventListener("click", open);
$(".kai-hi-no").addEventListener("click", quiet);
$(".kai-hi-x").addEventListener("click", quiet);

/* ---------- eyes follow the pointer (calm, throttled) ---------- */
let raf = 0, px = 0, py = 0;
addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; if(raf) return;
  raf = requestAnimationFrame(() => { raf = 0; const r = L.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if(face) face.look((px - cx) / 500, (py - cy) / 400); if(hface && !P.hidden){ const h = $(".kai-hf").getBoundingClientRect(); hface.look((px - h.left - 28) / 400, (py - h.top - 28) / 300); } }); }, {passive:true});

/* ---------- keep clear of the dock and the keyboard ---------- */
function place(){
  const dock = document.querySelector(".wdock");
  let b = 16;
  if(dock && !dock.classList.contains("away") && getComputedStyle(dock).opacity !== "0"){
    const d = dock.getBoundingClientRect(), l = L.getBoundingClientRect();
    if(d.right > l.left - 6 && d.height) b = Math.max(b, innerHeight - d.top + 10);
  }
  root.style.setProperty("--kai-b", b + "px");
  /* step aside (fade) while an important button sits right under the launcher, e.g. the planet links on the home page */
  const l = L.getBoundingClientRect();
  const under = [...document.querySelectorAll("[data-kai-avoid], main form button[type=submit], #kcAgain")].some(el => { const r = el.getBoundingClientRect();
    return r.width && r.right > l.left - 4 && r.left < l.right + 4 && r.bottom > l.top - 4 && r.top < l.bottom + 4; });
  L.classList.toggle("shy", under && P.hidden);
}
function vv(){
  const v = window.visualViewport; if(!v) return;
  const kb = Math.max(0, innerHeight - v.height - v.offsetTop);
  root.style.setProperty("--kai-kb", kb + "px"); root.style.setProperty("--kai-vh", v.height + "px");
  if(kb && !P.hidden) scrollEnd();
}
addEventListener("resize", place); addEventListener("scroll", () => requestAnimationFrame(place), {passive:true});
setInterval(place, 1500);
/* the dock slides in after the loader: move out of its way at once, not on the next tick */
document.addEventListener("transitionend", e => { if(e.target.classList && e.target.classList.contains("wdock")) place(); });
[300, 900, 1800, 2600].forEach(t => setTimeout(place, t));
if(window.visualViewport){ visualViewport.addEventListener("resize", vv); visualViewport.addEventListener("scroll", vv); }

texts(); if(KD && KD.onLang) KD.onLang(texts);
place(); vv(); offer();
if(API) loadConf().then(() => { if(conf.mode !== "off" && LS("kai_ev") && LS("kai_ev") !== "0") poll(); });
requestAnimationFrame(() => root.classList.add("ready"));
window.KarloAI = {open, close, send, get sid(){ return sid; }, get conf(){ return conf; }};
})();
