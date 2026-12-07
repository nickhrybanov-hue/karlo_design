/* Karlo_design — «Snake for three» (game.html).
   A live game for three people on three phones. One player creates a room and sends the link; the others join.
   The creator's page runs the game (the «host»): it moves the snakes 8 times a second and sends the board to
   the others through a public MQTT broker over WebSocket (no server of our own is needed). The others only send
   their turns. After 90 seconds the places give discounts: 1st — 50 %, 2nd — 30 %, 3rd — 20 %.
   Every prize code is written to the «Игра» sheet by the order script, so it can be checked and used once. */
(() => {
"use strict";

const ORDER_ENDPOINT = "https://script.google.com/macros/s/AKfycbxRxy6rg3FuSNiE-lkOuybJczjOaHNdUdxenjx7NTnuYr3cEXYwpQUIsiIVgT-pBc8/exec";
/* public brokers, tried in this order by the creator; the link carries the one that worked */
const BROKERS = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt", "wss://test.mosquitto.org:8081/mqtt"];
const NS = "karlo-design/snake3/";
const NP = 3, COLS = 24, ROWS = 24, TICK = 125, RESPAWN = 2000, START = 4, PENALTY = 3;
const PRIZE = [50, 30, 20], MIN_SCORE = 5;   /* a prize needs at least this many points */
const COLORS = ["#d9a441", "#5fb3a8", "#e0745a"];
const $ = (s, r = document) => r.querySelector(s);

/* ---------- texts ---------- */
const T = {
en:{kick:"Karlo · Game",h1:"Snake <em>for three</em>",lead:"Gather two friends, play a live round of snake on your phones and win a discount on your order. Everyone who scores at least 5 points wins a prize.",
 p1:"1st place",p1d:"−50 % on a keychain or a box",p2:"2nd place",p2d:"−30 % on a keychain or a box",p3:"3rd place",p3d:"−20 % on a keychain or a box",
 nm:"Your name",nm_ph:"A nickname, e.g. Anna — no surname",create:"Create a game",join:"Join the game",joining:"Joining…",connecting:"Connecting…",
 e_name:"Please write your name.",e_net:"Could not connect to the game server. Check the internet and try again.",
 room:"Room",inv_t:"Invite two friends",inv_d:"Send them this link. The game starts when all three are here.",share:"Share",copy:"Copy link",copied:"Copied",
 wa:"WhatsApp",tg:"Telegram",inv_msg:"Let's play snake for three — the winner gets −50 % on a box or keychain from Karlo_design:",
 wait:"Waiting for players: {n} more",ready:"Everyone is here!",start:"Start the game",host_starts:"{name} starts the game",you:"you",empty:"free place",
 no_full:"This game already has three players.",no_dup:"This phone is already in the game. Each player needs their own phone.",no_started:"This game has already started.",
 host_lost:"The game's creator has left. Create a new game.",lost:"Connection lost. Trying again…",
 how:"Swipe on the board or use the arrows. Wooden hearts give 1 point, the golden box 3. Hit a wall or a snake and you lose {p} points and are back in 2 seconds.",
 go:"Go!",time:"Time",pts:"pts",out:"Back in a moment…",
 res_t:"Results",place:"place",your:"Your prize",code:"Your code",code_d:"Write it into the order: we check it and it works once, for 30 days.",
 code_saved:"The code is saved on this phone and will be added to your order on the site.",
 ord_box:"Order a box",ord_kc:"Order a keychain",again:"Play again",new_game:"New game",left:"left the game",noprize:"No prize: the player left before the end.",noprize_min:"No prize this time: you need at least {n} points. Try again!",
 ad:"Advertising",rules_t:"Rules",
 rules:["Three players, each on their own phone. The game lasts 90 seconds.","Eat wooden hearts (+1) and golden boxes (+3). Hitting a wall or a snake costs 3 points.","For a prize you need at least 5 points. Places are decided by points; with equal points — fewer crashes, then the longer snake.","One prize per person. A code works once, for 30 days, on one order of a keychain or a box.","We check every code when we confirm the order."],
 ads:[["Create your own box","Any size, your pattern and text — laser-cut in Tampere.","box.html","Open the builder"],["Your own keychain","Your name or your logo in real wood.","constructor.html","Make a keychain"],["Workshop for kids","Creative classes in the centre of Tampere.","workshop.html","Learn more"]],
 sb:"Box",kc:"Keychain"},
fi:{kick:"Karlo · Peli",h1:"Matopeli <em>kolmelle</em>",lead:"Kokoa kaksi kaveria, pelatkaa matopeliä puhelimilla ja voita alennus tilaukseen. Palkinnon saa jokainen, joka saa vähintään 5 pistettä.",
 p1:"1. sija",p1d:"−50 % avaimenperästä tai rasiasta",p2:"2. sija",p2d:"−30 % avaimenperästä tai rasiasta",p3:"3. sija",p3d:"−20 % avaimenperästä tai rasiasta",
 nm:"Nimesi",nm_ph:"Lempinimi, esim. Anna — ei sukunimeä",create:"Luo peli",join:"Liity peliin",joining:"Liitytään…",connecting:"Yhdistetään…",
 e_name:"Kirjoita nimesi.",e_net:"Pelipalvelimeen ei saatu yhteyttä. Tarkista netti ja yritä uudelleen.",
 room:"Huone",inv_t:"Kutsu kaksi kaveria",inv_d:"Lähetä heille tämä linkki. Peli alkaa, kun kaikki kolme ovat paikalla.",share:"Jaa",copy:"Kopioi linkki",copied:"Kopioitu",
 wa:"WhatsApp",tg:"Telegram",inv_msg:"Pelataan matopeliä kolmistaan — voittaja saa −50 % rasiasta tai avaimenperästä Karlo_designilta:",
 wait:"Odotetaan pelaajia: vielä {n}",ready:"Kaikki ovat paikalla!",start:"Aloita peli",host_starts:"{name} aloittaa pelin",you:"sinä",empty:"vapaa paikka",
 no_full:"Tässä pelissä on jo kolme pelaajaa.",no_dup:"Tämä puhelin on jo pelissä. Jokainen pelaa omalla puhelimellaan.",no_started:"Peli on jo alkanut.",
 host_lost:"Pelin luoja poistui. Luo uusi peli.",lost:"Yhteys katkesi. Yritetään uudelleen…",
 how:"Pyyhkäise pelilaudalla tai käytä nuolia. Puusydän antaa 1 pisteen, kultainen rasia 3. Seinään tai matoon törmääminen vie {p} pistettä, ja palaat 2 sekunnissa.",
 go:"Nyt!",time:"Aika",pts:"p",out:"Palaat pian…",
 res_t:"Tulokset",place:"sija",your:"Palkintosi",code:"Koodisi",code_d:"Kirjoita se tilaukseen: tarkistamme sen, ja se toimii kerran 30 päivän ajan.",
 code_saved:"Koodi on tallennettu tähän puhelimeen ja lisätään tilaukseesi sivustolla.",
 ord_box:"Tilaa rasia",ord_kc:"Tilaa avaimenperä",again:"Pelaa uudelleen",new_game:"Uusi peli",left:"poistui pelistä",noprize:"Ei palkintoa: pelaaja poistui ennen loppua.",noprize_min:"Ei palkintoa tällä kertaa: tarvitset vähintään {n} pistettä. Yritä uudelleen!",
 ad:"Mainos",rules_t:"Säännöt",
 rules:["Kolme pelaajaa, jokainen omalla puhelimellaan. Peli kestää 90 sekuntia.","Syö puusydämiä (+1) ja kultaisia rasioita (+3). Törmäys seinään tai matoon vie 3 pistettä.","Palkintoon tarvitaan vähintään 5 pistettä. Sijat ratkaisevat pisteet; tasapisteissä vähemmän törmäyksiä, sitten pidempi mato.","Yksi palkinto henkilöä kohden. Koodi toimii kerran, 30 päivää, yhteen avaimenperä- tai rasiatilaukseen.","Tarkistamme jokaisen koodin, kun vahvistamme tilauksen."],
 ads:[["Suunnittele oma rasia","Mikä tahansa koko, oma kuvio ja teksti — laserleikattu Tampereella.","box.html","Avaa suunnittelu"],["Oma avaimenperä","Nimesi tai logosi aidossa puussa.","constructor.html","Tee avaimenperä"],["Lasten työpaja","Luovia tunteja Tampereen keskustassa.","workshop.html","Lue lisää"]],
 sb:"Rasia",kc:"Avaimenperä"},
ru:{kick:"Karlo · Игра",h1:"Змейка <em>на троих</em>",lead:"Собери двух друзей, сыграйте вживую в змейку на телефонах и выиграй скидку на заказ. Приз получает каждый, кто наберёт хотя бы 5 очков.",
 p1:"1 место",p1d:"−50 % на брелок или коробочку",p2:"2 место",p2d:"−30 % на брелок или коробочку",p3:"3 место",p3d:"−20 % на брелок или коробочку",
 nm:"Твоё имя",nm_ph:"Ник, например Аня — без фамилии",create:"Создать игру",join:"Войти в игру",joining:"Входим…",connecting:"Подключаемся…",
 e_name:"Напиши своё имя.",e_net:"Не удалось подключиться к игре. Проверь интернет и попробуй ещё раз.",
 room:"Комната",inv_t:"Позови двух друзей",inv_d:"Отправь им эту ссылку. Игра начнётся, когда соберутся все трое.",share:"Поделиться",copy:"Скопировать ссылку",copied:"Скопировано",
 wa:"WhatsApp",tg:"Telegram",inv_msg:"Давай сыграем в змейку на троих — победитель получит −50 % на коробочку или брелок от Karlo_design:",
 wait:"Ждём игроков: ещё {n}",ready:"Все в сборе!",start:"Начать игру",host_starts:"Игру начнёт {name}",you:"ты",empty:"свободно",
 no_full:"В этой игре уже трое.",no_dup:"Этот телефон уже в игре. Каждый играет со своего телефона.",no_started:"Эта игра уже началась.",
 host_lost:"Создатель игры вышел. Создай новую игру.",lost:"Связь прервалась. Пробуем снова…",
 how:"Проводи пальцем по полю или жми стрелки. Деревянное сердечко — 1 очко, золотая коробочка — 3. Врезался в стену или змейку — минус {p} очка и через 2 секунды снова в игре.",
 go:"Поехали!",time:"Время",pts:"оч.",out:"Сейчас вернёшься…",
 res_t:"Итоги",place:"место",your:"Твой приз",code:"Твой код",code_d:"Укажи его в заказе: мы его проверим, он действует один раз, 30 дней.",
 code_saved:"Код сохранён на этом телефоне и сам добавится к заказу на сайте.",
 ord_box:"Заказать коробочку",ord_kc:"Заказать брелок",again:"Сыграть ещё",new_game:"Новая игра",left:"вышел из игры",noprize:"Без приза: игрок вышел до конца игры.",noprize_min:"В этот раз без приза: нужно набрать хотя бы {n} очков. Попробуй ещё!",
 ad:"Реклама",rules_t:"Правила",
 rules:["Трое игроков, каждый со своего телефона. Игра идёт 90 секунд.","Собирай деревянные сердечки (+1) и золотые коробочки (+3). Врезался в стену или змейку — минус 3 очка.","Для приза нужно набрать хотя бы 5 очков. Места — по очкам; при равенстве выше тот, кто меньше врезался, потом — у кого змейка длиннее.","Один приз на человека. Код действует один раз, 30 дней, на один заказ брелка или коробочки.","Каждый код мы проверяем, когда подтверждаем заказ."],
 ads:[["Создай свою коробочку","Любой размер, твой узор и надпись — вырежем лазером в Тампере.","box.html","Открыть конструктор"],["Брелок со своим именем","Имя или логотип в настоящем дереве.","constructor.html","Сделать брелок"],["Мастерская для детей","Творческие занятия в центре Тампере.","workshop.html","Подробнее"]],
 sb:"Коробочка",kc:"Брелок"},
uk:{kick:"Karlo · Гра",h1:"Змійка <em>на трьох</em>",lead:"Збери двох друзів, зіграйте наживо в змійку на телефонах і виграй знижку на замовлення. Приз отримує кожен, хто набере хоча б 5 очок.",
 p1:"1 місце",p1d:"−50 % на брелок або скриньку",p2:"2 місце",p2d:"−30 % на брелок або скриньку",p3:"3 місце",p3d:"−20 % на брелок або скриньку",
 nm:"Твоє ім’я",nm_ph:"Нік, наприклад Аня — без прізвища",create:"Створити гру",join:"Увійти в гру",joining:"Входимо…",connecting:"Підключаємося…",
 e_name:"Напиши своє ім’я.",e_net:"Не вдалося підключитися до гри. Перевір інтернет і спробуй ще раз.",
 room:"Кімната",inv_t:"Поклич двох друзів",inv_d:"Надішли їм це посилання. Гра почнеться, коли зберуться всі троє.",share:"Поділитися",copy:"Скопіювати посилання",copied:"Скопійовано",
 wa:"WhatsApp",tg:"Telegram",inv_msg:"Зіграймо в змійку на трьох — переможець отримає −50 % на скриньку або брелок від Karlo_design:",
 wait:"Чекаємо гравців: ще {n}",ready:"Усі зібралися!",start:"Почати гру",host_starts:"Гру почне {name}",you:"ти",empty:"вільно",
 no_full:"У цій грі вже троє.",no_dup:"Цей телефон уже в грі. Кожен грає зі свого телефона.",no_started:"Ця гра вже почалася.",
 host_lost:"Творець гри вийшов. Створи нову гру.",lost:"Зв’язок перервався. Пробуємо знову…",
 how:"Проводь пальцем по полю або тисни стрілки. Дерев’яне сердечко — 1 очко, золота скринька — 3. Врізався в стіну чи змійку — мінус {p} очки і за 2 секунди знову в грі.",
 go:"Поїхали!",time:"Час",pts:"оч.",out:"Зараз повернешся…",
 res_t:"Підсумки",place:"місце",your:"Твій приз",code:"Твій код",code_d:"Вкажи його в замовленні: ми його перевіримо, він діє один раз, 30 днів.",
 code_saved:"Код збережено на цьому телефоні, він сам додасться до замовлення на сайті.",
 ord_box:"Замовити скриньку",ord_kc:"Замовити брелок",again:"Зіграти ще",new_game:"Нова гра",left:"вийшов із гри",noprize:"Без призу: гравець вийшов до кінця гри.",noprize_min:"Цього разу без призу: треба набрати хоча б {n} очок. Спробуй ще!",
 ad:"Реклама",rules_t:"Правила",
 rules:["Троє гравців, кожен зі свого телефона. Гра триває 90 секунд.","Збирай дерев’яні сердечка (+1) і золоті скриньки (+3). Врізався в стіну чи змійку — мінус 3 очки.","Для призу треба набрати хоча б 5 очок. Місця — за очками; за рівності вище той, хто менше врізався, потім — у кого змійка довша.","Один приз на людину. Код діє один раз, 30 днів, на одне замовлення брелка або скриньки.","Кожен код ми перевіряємо, коли підтверджуємо замовлення."],
 ads:[["Створи свою скриньку","Будь-який розмір, твій візерунок і напис — виріжемо лазером у Тампере.","box.html","Відкрити конструктор"],["Брелок зі своїм ім’ям","Ім’я або логотип у справжньому дереві.","constructor.html","Зробити брелок"],["Майстерня для дітей","Творчі заняття в центрі Тампере.","workshop.html","Докладніше"]],
 sb:"Скринька",kc:"Брелок"}
};
KD.page(T);
const t = k => KD.t(k), esc = KD.esc, fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");

/* ---------- a tiny MQTT 3.1.1 client over WebSocket (QoS 0: connect, subscribe, publish, ping) ---------- */
function mqtt(url, onMsg){
  return new Promise((resolve, reject) => {
    let ws;
    try{ ws = new WebSocket(url, ["mqtt"]); }catch(e){ reject(e); return; }
    ws.binaryType = "arraybuffer";
    const enc = new TextEncoder(), dec = new TextDecoder();
    let buf = new Uint8Array(0), pid = 1, ping = 0, done = false;
    const str = s => { const b = enc.encode(s); const o = new Uint8Array(b.length + 2); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; };
    const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; a.forEach(x => { o.set(x, i); i += x.length; }); return o; };
    const vlen = n => { const o = []; do{ let d = n % 128; n = Math.floor(n / 128); if(n) d |= 128; o.push(d); }while(n); return Uint8Array.from(o); };
    const send = (h, body) => { if(ws.readyState === 1) ws.send(cat(Uint8Array.of(h), vlen(body.length), body)); };
    const api = {
      sub(topic){ send(0x82, cat(Uint8Array.of(pid >> 8, pid & 255), str(topic), Uint8Array.of(0))); pid = pid % 60000 + 1; },
      pub(topic, obj){ send(0x30, cat(str(topic), enc.encode(JSON.stringify(obj)))); },
      close(){ clearInterval(ping); try{ send(0xE0, new Uint8Array(0)); ws.close(); }catch(e){} },
      onclose:null
    };
    const timer = setTimeout(() => { if(!done){ done = true; try{ ws.close(); }catch(e){} reject(new Error("timeout")); } }, 7000);
    ws.onopen = () => {
      const id = "kd" + Math.random().toString(36).slice(2, 12);
      send(0x10, cat(str("MQTT"), Uint8Array.of(4, 2, 0, 30), str(id)));
    };
    ws.onerror = () => { if(!done){ done = true; clearTimeout(timer); reject(new Error("ws")); } };
    ws.onclose = () => { clearInterval(ping); if(!done){ done = true; clearTimeout(timer); reject(new Error("closed")); } else if(api.onclose) api.onclose(); };
    ws.onmessage = ev => {
      buf = cat(buf, new Uint8Array(ev.data));
      for(;;){
        if(buf.length < 2) return;
        let mul = 1, len = 0, i = 1, b;
        do{ if(i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; }while(b & 128);
        if(buf.length < i + len) return;
        const type = buf[0] >> 4, qos = (buf[0] >> 1) & 3, p = buf.subarray(i, i + len);
        buf = buf.slice(i + len);
        if(type === 2){
          if(!done){ done = true; clearTimeout(timer);
            if(p[1] === 0){ ping = setInterval(() => send(0xC0, new Uint8Array(0)), 20000); resolve(api); } else { ws.close(); reject(new Error("refused")); } }
        }else if(type === 3){
          const tl = (p[0] << 8) | p[1], topic = dec.decode(p.subarray(2, 2 + tl)), body = p.subarray(2 + tl + (qos ? 2 : 0));
          let o = null; try{ o = JSON.parse(dec.decode(body)); }catch(e){}
          if(o) onMsg(topic, o);
        }
      }
    };
  });
}

/* ---------- who am I ---------- */
const store = (k, v) => { try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){} return null; };
let DEV = store("kd_dev"); if(!DEV){ DEV = Math.random().toString(36).slice(2, 12); store("kd_dev", DEV); }
const qs = new URLSearchParams(location.search);
const ROOM_RX = /^[A-Z2-9]{5}$/;
const linkRoom = (qs.get("r") || "").toUpperCase();
const testBroker = /^ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/.test(qs.get("mq") || "") ? qs.get("mq") : null;
/* a short round only for tests on a local broker */
const ROUND = testBroker && +qs.get("rt") > 0 ? +qs.get("rt") : 90;
const ME = Math.random().toString(36).slice(2, 10);
const code5 = n => Array.from({length:n}, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.random() * 32 | 0]).join("");

/* ---------- screens ---------- */
const box = $("#gm"), scr = {};
["start", "lobby", "play", "res"].forEach(k => { scr[k] = $(`[data-scr=${k}]`, box); });
function show(k){
  const was = box.dataset.scr;
  Object.keys(scr).forEach(n => { scr[n].hidden = n !== k; }); box.dataset.scr = k;
  /* bring the new screen into view (the board must be fully visible on a phone) */
  if(was && was !== k) requestAnimationFrame(() => { const r = box.getBoundingClientRect(), top = scrollY + r.top - (k === "play" ? 8 : 90);
    if(k === "play" || r.top < 60 || r.top > innerHeight * .4) scrollTo({top, behavior:KD.reduce && KD.reduce.matches ? "auto" : "smooth"}); });
}
const msg = (el, s, bad) => { el.textContent = s || ""; el.classList.toggle("bad", !!bad); };

let net = null, room = "", bIdx = 0, host = false, myName = "";
let players = [];          /* [{id, name, dev, seen}] — the order is the colour */
let phase = "start";       /* start | lobby | count | play | end */
let hostId = "", lastHost = 0, hostName = "";
const topicH = () => NS + room + "/h", topicC = () => NS + room + "/c";
const pubH = o => net && net.pub(topicH(), o), pubC = o => net && net.pub(topicC(), Object.assign({id:ME}, o));

async function connect(list){
  for(const i of list){
    try{ const c = await mqtt(testBroker || BROKERS[i], onMsg); bIdx = i; return c; }catch(e){}
    if(testBroker) break;
  }
  throw new Error("net");
}
function link(){ return location.origin + location.pathname + `?r=${room}` + (bIdx ? `&b=${bIdx}` : "") + (testBroker ? `&mq=${encodeURIComponent(testBroker)}` : ""); }

/* start screen */
const nameIn = $("#gmName"), startMsg = $("#gmStartMsg"), goBtn = $("#gmGo");
nameIn.value = store("kd_gname") || "";
function startLabel(){ goBtn.querySelector("span").textContent = t(ROOM_RX.test(linkRoom) ? "join" : "create"); }
goBtn.addEventListener("click", async () => {
  myName = nameIn.value.trim().replace(/\s+/g, " ").slice(0, 16);
  if(!myName){ msg(startMsg, t("e_name"), true); nameIn.focus(); return; }
  store("kd_gname", myName);
  goBtn.disabled = true; msg(startMsg, t("connecting"));
  const joining = ROOM_RX.test(linkRoom);
  try{
    const b = Math.max(0, Math.min(BROKERS.length - 1, parseInt(qs.get("b"), 10) || 0));
    net = await connect(joining ? [b] : BROKERS.map((_, i) => i));
  }catch(e){ msg(startMsg, t("e_net"), true); goBtn.disabled = false; return; }
  net.onclose = () => { if(phase !== "end") msg($("#gmLobbyMsg"), t("lost"), true); reconnect(); };
  goBtn.disabled = false; msg(startMsg, "");
  if(joining){ room = linkRoom; host = false; net.sub(topicH()); helloLoop(); show("lobby"); phase = "lobby"; renderLobby(); }
  else { room = code5(5); host = true; hostId = ME; hostName = myName; players = [{id:ME, name:myName, dev:DEV, seen:Date.now()}];
    net.sub(topicC()); history.replaceState(null, "", link().replace(location.origin, "")); show("lobby"); phase = "lobby"; renderLobby(); lobbyLoop(); }
});
async function reconnect(){
  for(let k = 0; k < 5 && phase !== "end"; k++){
    await new Promise(r => setTimeout(r, 1500));
    try{ net = await mqtt(testBroker || BROKERS[bIdx], onMsg); net.sub(host ? topicC() : topicH()); msg($("#gmLobbyMsg"), "");
      net.onclose = () => { if(phase !== "end") reconnect(); }; return; }catch(e){}
  }
}

/* lobby */
let helloT = 0, lobbyT = 0;
function helloLoop(){
  clearInterval(helloT);
  const hi = () => pubC({t:"hi", name:myName, dev:DEV});
  hi(); helloT = setInterval(() => {
    if(phase === "lobby" || phase === "end") hi(); else pubC({t:"ping"});
    if(lastHost && Date.now() - lastHost > 9000 && phase !== "start"){ hostGone(); }
  }, 2000);
}
function lobbyLoop(){
  clearInterval(lobbyT);
  lobbyT = setInterval(() => {
    const now = Date.now();
    if(phase === "lobby" || phase === "end"){
      const before = players.length;
      players = players.filter(p => p.id === ME || now - p.seen < 7000);
      if(players.length !== before) renderLobby();
      sendLobby();
    }else players.forEach(p => { if(p.id !== ME && now - p.seen > 7000) p.off = true; });
    pubH({t:"ping"});
  }, 2000);
}
const sendLobby = () => pubH({t:"lobby", host:ME, hostName:myName, players:players.map(p => ({id:p.id, name:p.name})), phase});
function renderLobby(){
  $("#gmRoom").textContent = room;
  $("#gmLink").value = link();
  const slots = Array.from({length:NP}, (_, i) => players[i]);
  $("#gmSlots").innerHTML = slots.map((p, i) => `<li class="${p ? "on" : ""}" style="--c:${COLORS[i]}"><i></i><b>${p ? esc(p.name) : esc(t("empty"))}</b>${p && p.id === ME ? `<small>${esc(t("you"))}</small>` : ""}</li>`).join("");
  const n = NP - players.length, st = $("#gmLobbyState");
  st.textContent = n > 0 ? fill(t("wait"), {n}) : t("ready");
  const sb = $("#gmStart");
  sb.hidden = !host; sb.disabled = players.length < NP;
  $("#gmHostNote").hidden = host || !hostName; $("#gmHostNote").textContent = fill(t("host_starts"), {name:hostName});
  $("#gmInvite").hidden = players.length >= NP;
}
$("#gmStart").addEventListener("click", () => { if(host && players.length === NP) countdown(); });
$("#gmCopy").addEventListener("click", async () => {
  try{ await navigator.clipboard.writeText(link()); }catch(e){ $("#gmLink").select(); document.execCommand("copy"); }
  const b = $("#gmCopy span"); b.textContent = t("copied"); setTimeout(() => { b.textContent = t("copy"); }, 1600);
});
$("#gmShare").addEventListener("click", () => {
  const text = t("inv_msg");
  if(navigator.share) navigator.share({title:"Karlo_design", text, url:link()}).catch(() => {});
  else window.open("https://wa.me/?text=" + encodeURIComponent(text + " " + link()), "_blank", "noopener");
});
$("#gmWa").addEventListener("click", () => window.open("https://wa.me/?text=" + encodeURIComponent(t("inv_msg") + " " + link()), "_blank", "noopener"));
$("#gmTg").addEventListener("click", () => window.open("https://t.me/share/url?url=" + encodeURIComponent(link()) + "&text=" + encodeURIComponent(t("inv_msg")), "_blank", "noopener"));
$("#gmShare").hidden = !navigator.share;

function hostGone(){
  if(phase === "start" || host) return;
  phase = "start"; clearInterval(helloT); stopDraw();
  show("start"); msg(startMsg, t("host_lost"), true);
  history.replaceState(null, "", location.pathname); goBtn.querySelector("span").textContent = t("create");
  try{ net.close(); }catch(e){} net = null; lastHost = 0;
}

/* ---------- messages ---------- */
function onMsg(topic, o){
  if(host && topic === topicC()) return hostMsg(o);
  if(!host && topic === topicH()) return clientMsg(o);
}
function hostMsg(o){
  if(!o.id || o.id === ME) return;
  let p = players.find(x => x.id === o.id);
  if(o.t === "hi"){
    if(!p){
      const name = String(o.name || "").slice(0, 16) || "?";
      if(phase !== "lobby" && phase !== "end") return pubH({t:"no", to:o.id, why:"started"});
      if(players.length >= NP) return pubH({t:"no", to:o.id, why:"full"});
      if(players.some(x => x.dev === o.dev)) return pubH({t:"no", to:o.id, why:"dup"});
      p = {id:o.id, name, dev:o.dev}; players.push(p); renderLobby();
    }
    p.seen = Date.now(); sendLobby(); return;
  }
  if(!p) return;
  p.seen = Date.now();
  if(o.t === "dir" && G) turn(players.indexOf(p), o.d);
  if(o.t === "bye"){ if(phase === "lobby" || phase === "end"){ players = players.filter(x => x !== p); renderLobby(); sendLobby(); } else p.off = true; }
}
function clientMsg(o){
  lastHost = Date.now();
  if(o.t === "no"){ if(o.to === ME){ phase = "start"; clearInterval(helloT); show("start"); msg(startMsg, t("no_" + o.why), true); try{ net.close(); }catch(e){} net = null; } return; }
  if(o.t === "lobby"){
    hostId = o.host; hostName = o.hostName || "";
    players = o.players;
    if(phase === "lobby") renderLobby();
    if(phase === "end" && !players.some(p => p.id === ME)) return;
    return;
  }
  if(o.t === "count"){ startCount(o.n); return; }
  if(o.t === "s"){ if(phase !== "play"){ phase = "play"; show("play"); startDraw(); } recv(o); return; }
  if(o.t === "end"){ results(o); return; }
  if(o.t === "lobbyAgain"){ phase = "lobby"; show("lobby"); renderLobby(); return; }
}
window.addEventListener("pagehide", () => { if(net && !host) pubC({t:"bye"}); });

/* ---------- the game (runs on the host) ---------- */
const DIRS = {u:[0, -1], d:[0, 1], l:[-1, 0], r:[1, 0]}, OPP = {u:"d", d:"u", l:"r", r:"l"};
const SPAWN = [[[4, 5], "r"], [[19, 12], "l"], [[4, 18], "r"]];
let G = null, tickT = 0;
function countdown(){
  phase = "count"; pubH({t:"count", n:3}); startCount(3);
  setTimeout(() => newGame(), 3000);
}
function startCount(n){
  phase = "count"; show("play"); startDraw();
  const el = $("#gmCount"); el.hidden = false;
  let k = n; el.textContent = k;
  const iv = setInterval(() => { k--; if(k > 0) el.textContent = k; else { el.textContent = t("go"); clearInterval(iv); setTimeout(() => { el.hidden = true; }, 700); } }, 1000);
}
function body(at, dir, len){ const [dx, dy] = DIRS[dir]; return Array.from({length:len}, (_, i) => [at[0] - dx * i, at[1] - dy * i]); }
function newGame(){
  G = {t0:Date.now(), end:Date.now() + ROUND * 1000, food:[], gold:0,
       sn:players.map((p, i) => ({body:body(SPAWN[i][0], SPAWN[i][1], START), dir:SPAWN[i][1], q:[], alive:true, wait:0, score:0, crash:0, grow:0}))};
  for(let k = 0; k < 3; k++) addFood(0);
  phase = "play"; show("play"); startDraw();
  clearInterval(tickT); tickT = setInterval(step, TICK);
}
const occ = () => { const s = new Set(); G.sn.forEach(n => { if(n.alive) n.body.forEach(([x, y]) => s.add(x + y * COLS)); }); G.food.forEach(f => s.add(f[0] + f[1] * COLS)); return s; };
function freeCell(){ const s = occ(); for(let k = 0; k < 400; k++){ const x = Math.random() * COLS | 0, y = Math.random() * ROWS | 0; if(!s.has(x + y * COLS)) return [x, y]; } return null; }
function addFood(kind){ const c = freeCell(); if(c) G.food.push([c[0], c[1], kind, kind ? Date.now() + 6500 : 0]); }
function turn(i, d){
  if(!G || !DIRS[d]) return; const s = G.sn[i]; if(!s) return;
  const last = s.q.length ? s.q[s.q.length - 1] : s.dir;
  if(d !== last && d !== OPP[last] && s.q.length < 3) s.q.push(d);
}
function respawn(s){
  const s0 = occ();
  for(let k = 0; k < 300; k++){
    const d = "udlr"[Math.random() * 4 | 0], [dx, dy] = DIRS[d], x = 4 + Math.random() * (COLS - 8) | 0, y = 4 + Math.random() * (ROWS - 8) | 0;
    const b = body([x, y], d, START); let ok = true;
    for(let j = -START; j <= 6 && ok; j++){ const cx = x + dx * j, cy = y + dy * j; if(s0.has(cx + cy * COLS)) ok = false; }
    if(ok){ s.body = b; s.dir = d; s.q = []; s.alive = true; return; }
  }
  s.wait = 500;
}
function step(){
  const now = Date.now();
  G.food = G.food.filter(f => !f[2] || f[3] > now);
  if(!G.food.some(f => f[2]) && now - G.gold > 9000 && Math.random() < .04){ addFood(1); G.gold = now; }
  /* players who left stay out */
  players.forEach((p, i) => { if(p.off && G.sn[i].alive){ G.sn[i].alive = false; G.sn[i].gone = true; G.sn[i].wait = 1e12; } });
  G.sn.forEach(s => { if(!s.alive && !s.gone){ s.wait -= TICK; if(s.wait <= 0) respawn(s); } });
  const live = G.sn.filter(s => s.alive);
  live.forEach(s => { if(s.q.length) s.dir = s.q.shift(); const [dx, dy] = DIRS[s.dir]; s.next = [s.body[0][0] + dx, s.body[0][1] + dy];
    const fi = G.food.findIndex(f => f[0] === s.next[0] && f[1] === s.next[1]); s.eat = fi; });
  /* cells taken after this move: everybody's body without the tail of a snake that does not grow */
  const cells = new Map();
  live.forEach(s => { const keep = s.eat >= 0 || s.grow > 0 ? s.body.length : s.body.length - 1; for(let j = 0; j < keep; j++) cells.set(s.body[j][0] + s.body[j][1] * COLS, 1); });
  const heads = new Map(); live.forEach(s => { const k = s.next[0] + s.next[1] * COLS; heads.set(k, (heads.get(k) || 0) + 1); });
  const crashed = live.filter(s => { const [x, y] = s.next, k = x + y * COLS; return x < 0 || y < 0 || x >= COLS || y >= ROWS || cells.has(k) || heads.get(k) > 1; });
  live.forEach(s => {
    if(crashed.includes(s)){ s.alive = false; s.wait = RESPAWN; s.crash++; s.score = Math.max(0, s.score - PENALTY); s.dead = now; return; }
    s.body.unshift(s.next);
    if(s.eat >= 0){ const f = G.food[s.eat]; s.score += f[2] ? 3 : 1; s.grow += f[2] ? 2 : 0; f.taken = 1; }
    else if(s.grow > 0) s.grow--;
    else s.body.pop();
  });
  const eaten = G.food.filter(f => f.taken);
  G.food = G.food.filter(f => !f.taken);
  eaten.forEach(f => { if(!f[2]) addFood(0); });
  const left = Math.max(0, G.end - now);
  const st = {t:"s", tl:Math.ceil(left / 100), sn:G.sn.map(s => ({b:s.body.map(([x, y]) => x + y * COLS), a:s.alive ? 1 : 0, s:s.score, g:s.gone ? 1 : 0, d:s.dir})),
              f:G.food.map(f => [f[0], f[1], f[2]])};
  pubH(st); recv(st);
  if(!left) finish();
}
function rank(){
  return G.sn.map((s, i) => ({i, id:players[i].id, name:players[i].name, score:s.score, crash:s.crash, len:s.body.length, gone:!!s.gone || !!players[i].off}))
    .sort((a, b) => a.gone - b.gone || b.score - a.score || a.crash - b.crash || b.len - a.len || a.i - b.i)
    .map((r, k) => Object.assign(r, {place:k + 1, pct:r.gone || r.score < MIN_SCORE ? 0 : PRIZE[k]}));
}
function finish(){
  clearInterval(tickT);
  const res = rank(), gid = room + "-" + Date.now().toString(36).toUpperCase();
  const o = {t:"end", res, gid};
  pubH(o); setTimeout(() => pubH(o), 600); setTimeout(() => pubH(o), 1500);
  results(o);
}

/* ---------- drawing (everyone) ---------- */
const cv = $("#gmCanvas"), cx = cv.getContext("2d");
let S0 = null, S1 = null, at1 = 0, raf = 0;
function recv(st){ S0 = S1; S1 = st; at1 = performance.now(); hud(st); }
function hud(st){
  const tl = st.tl / 10;
  $("#gmTime").textContent = `${Math.floor(tl / 60)}:${String(Math.floor(tl % 60)).padStart(2, "0")}`;
  $("#gmScores").innerHTML = players.map((p, i) => { const s = st.sn[i] || {}; return `<li class="${p.id === ME ? "me" : ""}${s.g ? " gone" : ""}" style="--c:${COLORS[i]}"><i></i><span>${esc(p.name)}</span><b>${s.s || 0}</b></li>`; }).join("");
  const mi = players.findIndex(p => p.id === ME), me = st.sn[mi];
  $("#gmOut").hidden = !me || !!me.a || !!me.g;
}
function startDraw(){ if(!raf){ fit(); raf = requestAnimationFrame(draw); } }
function stopDraw(){ cancelAnimationFrame(raf); raf = 0; }
function fit(){
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d);
  if(cv.width !== w){ cv.width = w; cv.height = w; }
}
new ResizeObserver(fit).observe(cv);
const heart = (x, y, r) => { cx.beginPath(); cx.moveTo(x, y + r * .75); cx.bezierCurveTo(x - r * 1.3, y - r * .1, x - r * .6, y - r * 1.05, x, y - r * .35);
  cx.bezierCurveTo(x + r * .6, y - r * 1.05, x + r * 1.3, y - r * .1, x, y + r * .75); cx.fill(); };
function draw(now){
  raf = requestAnimationFrame(draw);
  const W = cv.width, c = W / COLS;
  cx.fillStyle = "#16110c"; cx.fillRect(0, 0, W, W);
  cx.fillStyle = "rgba(217,164,65,.09)";
  for(let y = 0; y < ROWS; y++) for(let x = 0; x < COLS; x++) cx.fillRect((x + .5) * c - c * .05, (y + .5) * c - c * .05, c * .1, c * .1);
  if(!S1) return;
  const a = Math.min(1, (now - at1) / TICK);
  /* food */
  S1.f.forEach(([x, y, k]) => {
    const px = (x + .5) * c, py = (y + .5) * c;
    if(k){ const s = c * (.62 + .06 * Math.sin(now / 160)); cx.fillStyle = "#d9a441"; cx.fillRect(px - s / 2, py - s / 2, s, s); cx.fillStyle = "#8a6020"; cx.fillRect(px - s / 2, py - s * .14, s, s * .12); }
    else { cx.fillStyle = "#c79a68"; heart(px, py + c * .05, c * .36); }
  });
  /* snakes: each segment slides from where it was to where it is */
  S1.sn.forEach((s, i) => {
    if(!s.b.length) return;
    const prev = S0 && S0.sn[i] ? S0.sn[i].b : null, dead = !s.a;
    const P = s.b.map((k, j) => {
      const x = k % COLS, y = k / COLS | 0;
      if(!prev || dead) return [x, y];
      const pk = prev[j] !== undefined ? prev[j] : prev[prev.length - 1]; if(pk === undefined) return [x, y];
      const px = pk % COLS, py = pk / COLS | 0;
      if(Math.abs(px - x) + Math.abs(py - y) > 1) return [x, y];
      return [px + (x - px) * a, py + (y - py) * a];
    });
    cx.globalAlpha = s.g ? .15 : dead ? .3 + .2 * Math.sin(now / 90) : 1;
    cx.strokeStyle = COLORS[i]; cx.lineCap = cx.lineJoin = "round"; cx.lineWidth = c * .72;
    cx.beginPath(); P.forEach(([x, y], j) => { const X = (x + .5) * c, Y = (y + .5) * c; j ? cx.lineTo(X, Y) : cx.moveTo(X, Y); });
    if(P.length === 1) cx.lineTo((P[0][0] + .5) * c + .01, (P[0][1] + .5) * c);
    cx.stroke();
    /* the head: a darker ring and two eyes looking ahead */
    const [hx, hy] = P[0], X = (hx + .5) * c, Y = (hy + .5) * c, [dx, dy] = DIRS[s.d] || [1, 0];
    cx.fillStyle = COLORS[i]; cx.beginPath(); cx.arc(X, Y, c * .46, 0, 7); cx.fill();
    cx.fillStyle = "#16110c";
    [-1, 1].forEach(sd => { cx.beginPath(); cx.arc(X + dx * c * .16 - dy * sd * c * .17, Y + dy * c * .16 + dx * sd * c * .17, c * .09, 0, 7); cx.fill(); });
    if(players[i] && players[i].id === ME && !dead){ cx.strokeStyle = "rgba(255,255,255,.55)"; cx.lineWidth = Math.max(1, c * .07); cx.beginPath(); cx.arc(X, Y, c * .62, 0, 7); cx.stroke(); }
    cx.globalAlpha = 1;
  });
}

/* ---------- controls: arrows / WASD, swipe on the board, the pad ---------- */
function myTurn(d){
  if(phase !== "play" && phase !== "count") return;
  if(host){ turn(0, d); } else pubC({t:"dir", d});
}
const KEYS = {ArrowUp:"u", ArrowDown:"d", ArrowLeft:"l", ArrowRight:"r", w:"u", s:"d", a:"l", d:"r", W:"u", S:"d", A:"l", D:"r"};
document.addEventListener("keydown", e => { if(KEYS[e.key] && (phase === "play" || phase === "count") && !/INPUT|TEXTAREA/.test(e.target.tagName)){ e.preventDefault(); myTurn(KEYS[e.key]); } });
let sw = null;
cv.addEventListener("pointerdown", e => { sw = {x:e.clientX, y:e.clientY}; cv.setPointerCapture(e.pointerId); });
cv.addEventListener("pointermove", e => {
  if(!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if(Math.hypot(dx, dy) > 22){ myTurn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : (dy > 0 ? "d" : "u")); sw = {x:e.clientX, y:e.clientY}; }
});
cv.addEventListener("pointerup", () => { sw = null; });
cv.addEventListener("pointercancel", () => { sw = null; });
document.querySelectorAll("[data-dir]").forEach(b => b.addEventListener("pointerdown", e => { e.preventDefault(); myTurn(b.dataset.dir); }));

/* ---------- results and the prize code ---------- */
let lastGid = "";
function results(o){
  if(lastGid === o.gid) return; lastGid = o.gid;
  phase = "end"; clearInterval(tickT); stopDraw(); show("res");
  const mine = o.res.find(r => r.id === ME), nowin = o.res.every(r => !r.pct);
  /* nobody reached the minimum: no podium, just the scores */
  $("#gmPod").classList.toggle("nowin", nowin);
  $("#gmPod").innerHTML = o.res.map(r => `<li class="${nowin ? "pl0" : "pl" + r.place}${r.id === ME ? " me" : ""}" style="--c:${COLORS[r.i]}"><em>${nowin ? "·" : r.place}</em><i></i><span>${esc(r.name)}${r.id === ME ? ` <small>${esc(t("you"))}</small>` : ""}</span><b>${r.score} ${esc(t("pts"))}</b>${r.gone ? `<small class="gone">${esc(t("left"))}</small>` : !r.pct ? `<small class="gone">—</small>` : `<strong>−${r.pct} %</strong>`}</li>`).join("");
  const pz = $("#gmPrize");
  if(mine && mine.pct){
    const code = "KD" + mine.place + "-" + code5(6);
    store("kd_promo", JSON.stringify({code, pct:mine.pct, until:Date.now() + 30 * 864e5}));
    pz.hidden = false;
    $("#gmPrizeT").textContent = t("p" + mine.place + "d");
    $("#gmCode").textContent = code;
    $("#gmBox").href = "box.html?promo=" + code; $("#gmKc").href = "constructor.html?promo=" + code;
    /* the code goes to the «Игра» sheet, so it can be checked and used once */
    try{ fetch(ORDER_ENDPOINT, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"},
      body:JSON.stringify({kind:"game", code, pct:mine.pct, place:mine.place, name:myName, game:o.gid, dev:DEV, lang:KD.lang,
        players:o.res.map(r => `${r.place}. ${r.name} — ${r.score}`).join("; ")})}).catch(() => {}); }catch(e){}
  }else { pz.hidden = true; }
  const np = $("#gmNoPrize"); np.hidden = !(mine && !mine.pct);
  if(mine && !mine.pct) np.textContent = fill(t(mine.gone ? "noprize" : "noprize_min"), {n:MIN_SCORE});
  $("#gmAgain").hidden = !host;
}
$("#gmAgain").addEventListener("click", () => {
  if(!host) return;
  players = players.filter(p => !p.off && (p.id === ME || Date.now() - p.seen < 7000)); players.forEach(p => { delete p.off; });
  G = null; S0 = S1 = null; phase = "lobby"; pubH({t:"lobbyAgain"}); sendLobby(); show("lobby"); renderLobby();
});
$("#gmNew").addEventListener("click", () => {
  if(net){ if(!host) pubC({t:"bye"}); try{ net.close(); }catch(e){} } net = null;
  clearInterval(helloT); clearInterval(lobbyT); clearInterval(tickT);
  location.href = location.pathname + (testBroker ? `?mq=${encodeURIComponent(testBroker)}` : "");
});

/* ---------- our own ads between and during games (a place for a real ad network later) ---------- */
let adI = Math.random() * 3 | 0;
function ads(){
  const list = t("ads");
  document.querySelectorAll(".gm-ad").forEach((el, k) => {
    const [h, d, href, cta] = list[(adI + k) % list.length];
    el.innerHTML = `<small>${esc(t("ad"))}</small><b>${esc(h)}</b><span>${esc(d)}</span><a href="${href}" target="_blank" rel="noopener">${esc(cta)} →</a>`;
  });
}
setInterval(() => { adI++; ads(); }, 20000);

function texts(){
  startLabel(); ads();
  $("#gmHow").textContent = fill(t("how"), {p:PENALTY});
  $("#gmRules").innerHTML = t("rules").map(r => `<li>${esc(r)}</li>`).join("");
  if(phase === "lobby") renderLobby();
}
KD.onLang(texts); texts();
show("start");
if(ROOM_RX.test(linkRoom)) nameIn.focus({preventScroll:true});
window.KDGAME = {state:() => ({phase, host, room, players:players.map(p => p.name), G:!!G})};
})();
