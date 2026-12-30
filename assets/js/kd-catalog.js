/* Karlo_design — the product catalog on production.html (owner, Dec 17: «добавь в продукцию все фото… парами с описаниями,
   листая вниз… группы… похожее снизу… короткое описание в ленте, полное — когда выбирает»; then a second PDF:
   «чтобы не было повторений, группы, подгруппы»).
   Data: assets/data/catalog.json ({groups:[{id, name{ru,en,fi,uk}, subs?:[{id, name}]}], items:[{id, group, sub?, aud, kind:
   "product"|"scene"|"studio", w, h, name{…}, text{…}, pics?:[ids], facts?:{size, each, parts, cls}, soon?}]}),
   pictures assets/img/catalog/<id>.webp (detail) and <id>-s.webp (feed). Items with `soon` have no picture yet.
   Feed: «All» = every group with its first cards and «See all N»; a group = its subgroups, cards two in a row, «soon» tiles
   at the end; search filters every language. A card opens the detail window (photos, full text, facts, order, «similar»).
   Deep link #p=<id>. */
(() => {
"use strict";
const root = document.getElementById("catalog"); if(!root) return;
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
const UI = {
  ru:{hot:"Новое и популярное", hotd:"Новинки и то, что сейчас чаще ищут", fresh:"новинка", now:"ищут сейчас", k:"Каталог изделий", t:"Сделаем для <i>дома</i> и для <i>компании</i>", d:n => `${n} ${pl(n, "изделие", "изделия", "изделий")} из берёзовой фанеры: листайте ленту и выбирайте. Каждое режем и гравируем под вас — имя, дата, логотип или узор.`,
    all:"Все", n:n => n + " " + pl(n, "изделие", "изделия", "изделий"), q:"Найти изделие: ночник, ключница, пазл…", found:n => "Найдено: " + n, nofind:"Ничего не нашлось. Попробуйте другое слово — или напишите нам, сделаем по вашей идее.",
    ill:"Фото — иллюстрации изделий: каждое мы делаем под заказ. Названия компаний на изделиях — примеры.",
    more:"Подробнее", seeall:n => "Смотреть все " + n, use:"Где пригодится", pers:"Персонализация", order:"Заказать такое", ask:"Спросить о нём",
    price:"Цена — по запросу: напишите нам, и мы посчитаем.", sim:"Похожие изделия", close:"Закрыть", studio:"Открыть «Мою мастерскую»", ws:"Записаться в мастерскую",
    none:"В этой группе пока нет изделий.", badge:"иллюстрация", ai:"Иллюстрация создана нейросетью. Такое изделие мы можем сделать для вас на заказ.", realb:"фото нашей работы", real:"Настоящее фото нашей работы. Сделаем такое же или изменим под вас.", soonh:"Скоро в каталоге", soon:"визуализация готовится", soonl:"Картинка этого изделия готовится. Сделать его можно уже сейчас — напишите нам.",
    size:"Размер", mm:"мм", each:"каждая деталь", parts:"Деталей", cls:"Можно собрать на занятии в мастерской (2 ч)", photo:"Фото", of:"из", home:"Для дома", biz:"Для компаний"},
  uk:{hot:"Нове й популярне", hotd:"Новинки й те, що зараз частіше шукають", fresh:"новинка", now:"шукають зараз", k:"Каталог виробів", t:"Зробимо для <i>дому</i> і для <i>компанії</i>", d:n => `${n} ${pl(n, "виріб", "вироби", "виробів")} із березової фанери: гортайте стрічку й обирайте. Кожен ріжемо й гравіюємо під вас — ім'я, дата, логотип чи візерунок.`,
    all:"Усі", n:n => n + " " + pl(n, "виріб", "вироби", "виробів"), q:"Знайти виріб: нічник, ключниця, пазл…", found:n => "Знайдено: " + n, nofind:"Нічого не знайшлося. Спробуйте інше слово — або напишіть нам, зробимо за вашою ідеєю.",
    ill:"Фото — ілюстрації виробів: кожен ми робимо на замовлення. Назви компаній на виробах — приклади.",
    more:"Докладніше", seeall:n => "Дивитися всі " + n, use:"Де стане в пригоді", pers:"Персоналізація", order:"Замовити такий", ask:"Запитати про нього",
    price:"Ціна — за запитом: напишіть нам, і ми порахуємо.", sim:"Схожі вироби", close:"Закрити", studio:"Відкрити «Мою майстерню»", ws:"Записатися в майстерню",
    none:"У цій групі поки немає виробів.", badge:"ілюстрація", ai:"Ілюстрація створена нейромережею. Такий виріб ми можемо зробити для вас на замовлення.", realb:"фото нашої роботи", real:"Справжнє фото нашої роботи. Зробимо такий самий або змінимо під вас.", soonh:"Незабаром у каталозі", soon:"візуалізація готується", soonl:"Картинка цього виробу готується. Зробити його можна вже зараз — напишіть нам.",
    size:"Розмір", mm:"мм", each:"кожна деталь", parts:"Деталей", cls:"Можна зібрати на занятті в майстерні (2 год)", photo:"Фото", of:"з", home:"Для дому", biz:"Для компаній"},
  en:{hot:"New and popular", hotd:"New pieces and what people search for now", fresh:"new", now:"searched now", k:"Product catalog", t:"Made for your <i>home</i> and your <i>company</i>", d:n => `${n} pieces in birch plywood: scroll and pick. We cut and engrave every one for you — a name, a date, a logo or a pattern.`,
    all:"All", n:n => n + (n === 1 ? " piece" : " pieces"), q:"Find a piece: night light, key holder, puzzle…", found:n => "Found: " + n, nofind:"Nothing found. Try another word — or write to us and we will make your idea.",
    ill:"Photos are illustrations of the pieces: each one is made to order. Company names on them are examples.",
    more:"Details", seeall:n => "See all " + n, use:"Where it fits", pers:"Personalisation", order:"Order this", ask:"Ask about it",
    price:"Price on request: write to us and we will count it.", sim:"Similar pieces", close:"Close", studio:"Open «My workshop»", ws:"Book a workshop class",
    none:"No pieces in this group yet.", badge:"illustration", ai:"The illustration was made by a neural network. We can make this piece for you to order.", realb:"photo of our work", real:"A real photo of our work. We will make the same or change it for you.", soonh:"Coming to the catalog", soon:"picture in progress", soonl:"The picture of this piece is being made. You can order it already — write to us.",
    size:"Size", mm:"mm", each:"each piece", parts:"Parts", cls:"Can be built in a workshop class (2 h)", photo:"Photo", of:"of", home:"For home", biz:"For companies"},
  fi:{hot:"Uutta ja suosittua", hotd:"Uutuudet ja se, mitä nyt haetaan", fresh:"uutuus", now:"haetaan nyt", k:"Tuoteluettelo", t:"Teemme <i>kotiin</i> ja <i>yritykselle</i>", d:n => `${n} tuotetta koivuvanerista: selaa ja valitse. Leikkaamme ja kaiverramme jokaisen sinulle — nimi, päivämäärä, logo tai kuvio.`,
    all:"Kaikki", n:n => n + (n === 1 ? " tuote" : " tuotetta"), q:"Etsi tuote: yövalo, avainteline, palapeli…", found:n => "Löytyi: " + n, nofind:"Mitään ei löytynyt. Kokeile toista sanaa — tai kirjoita meille, teemme ideasi.",
    ill:"Kuvat ovat kuvituksia tuotteista: teemme jokaisen tilauksesta. Yritysten nimet tuotteissa ovat esimerkkejä.",
    more:"Lisää", seeall:n => "Näytä kaikki " + n, use:"Mihin sopii", pers:"Personointi", order:"Tilaa tämä", ask:"Kysy tästä",
    price:"Hinta pyynnöstä: kirjoita meille, niin laskemme sen.", sim:"Samankaltaiset", close:"Sulje", studio:"Avaa «Oma verstaani»", ws:"Ilmoittaudu verstaalle",
    none:"Tässä ryhmässä ei ole vielä tuotteita.", badge:"kuvitus", ai:"Kuvitus on tehty tekoälyllä. Voimme valmistaa tällaisen tuotteen sinulle tilauksesta.", realb:"kuva työstämme", real:"Aito kuva työstämme. Teemme samanlaisen tai muutamme sen toiveesi mukaan.", soonh:"Tulossa luetteloon", soon:"kuva tekeillä", soonl:"Tämän tuotteen kuva on tekeillä. Voit tilata sen jo nyt — kirjoita meille.",
    size:"Koko", mm:"mm", each:"jokainen osa", parts:"Osia", cls:"Voidaan koota verstaan tunnilla (2 h)", photo:"Kuva", of:"/", home:"Kotiin", biz:"Yrityksille"}
};
function pl(n, a, b, c){ const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; }
const lang = () => (window.KD && UI[KD.lang]) ? KD.lang : "en";
const u = k => UI[lang()][k];
const tx = o => (o && (o[lang()] || o.en || o.ru)) || "";
/* a full text → {main, use, pers}: the first PDF writes «Для чего: … Персонализация: …» (and the same words in uk / en / fi) */
const MARK = {use:/\s*(?:Для чего|Для чого|Where it fits|Mihin sopii)\s*:\s*/i, pers:/\s*(?:Персонализация|Персоналізація|Personalisation|Personalization|Personointi)\s*:\s*/i};
function parts(t){
  let main = String(t || ""), use = "", pers = "";
  const p = main.search(MARK.pers); if(p >= 0){ pers = main.slice(p).replace(MARK.pers, "").trim(); main = main.slice(0, p); }
  const q = main.search(MARK.use); if(q >= 0){ use = main.slice(q).replace(MARK.use, "").trim(); main = main.slice(0, q); }
  return {main:main.trim(), use:use.replace(/\.$/, ""), pers:pers.replace(/\.$/, "")};
}
const short = t => { const m = parts(t).main; const s = m.match(/^.{20,170}?[.!?](?=\s|$)/); return s ? s[0] : m.length > 170 ? m.slice(0, 165).replace(/\s+\S*$/, "") + "…" : m; };
const num = it => it.no ? "№ " + String(it.no).padStart(3, "0") : "";   /* the piece's own number (tools/catalog/numbers.py), never changes */
/* pieces of the photo agent (GET /api/catalog of the core) keep their pictures in the core */
const CORE = ((window.KD_CORES || [])[0] || "https://api.karloworld.com").replace(/\/+$/, "");
const pic = (id, big) => { const it = byId(id); return it && it.img ? `${CORE}/api/site/img/${big ? it.img.b : it.img.s}` : `assets/img/catalog/${id}${big ? "" : "-s"}.webp`; };
const PREVIEW = 6;       // cards of each group in the «All» feed

let data = {groups:[], items:[]}, grp = "all", sub = "", q = "", cur = null, shot = 0, dlg = null, pushed = false;
const byId = id => data.items.find(x => x.id === id);
const grpOf = id => data.groups.find(g => g.id === id);
const norm = s => String(s || "").toLowerCase().replace(/ё/g, "е");
const hay = it => norm([it.name.ru, it.name.en, it.name.fi, it.name.uk, tx(it.text), it.no ? "№" + it.no + " " + String(it.no).padStart(3, "0") : ""].join(" "));
const hit = it => { if(!q) return true; const h = hay(it); return norm(q).split(/\s+/).filter(Boolean).every(w => h.includes(w)); };
const shown = () => data.items.filter(it => (grp === "all" || it.group === grp) && (!sub || it.sub === sub) && hit(it));

function card(it, i){
  if(it.soon) return `<button type="button" class="cg-card cg-s" data-p="${esc(it.id)}"><span class="cg-sw" aria-hidden="true">${esc(tx(it.name).replace(/^[«"]/, "").charAt(0))}</span>
    <span class="cg-tx"><b>${esc(tx(it.name))}</b><small>${esc(short(tx(it.text)))}</small><span class="cg-tag">${esc(u("soon"))}</span></span></button>`;
  return `<button type="button" class="cg-card" data-p="${esc(it.id)}" style="--d:${(i % 2) * 60}ms">
    <span class="cg-ph"><img src="${pic(it.id)}" width="400" height="${Math.round(400 * (it.h || 5) / (it.w || 4))}" loading="lazy" decoding="async" alt="${esc(tx(it.name))}">${it.pics ? `<em class="cg-np">${it.pics.length + 1} ${esc(u("photo").toLowerCase())}</em>` : ""}</span>
    <span class="cg-tx"><b>${esc(tx(it.name))}</b><small>${esc(short(tx(it.text)))}</small><span class="cg-more">${esc(u("more"))}<span aria-hidden="true">→</span></span>${it.no ? `<em class="cg-n">${num(it)}</em>` : ""}</span></button>`;
}
const cards = its => { const a = its.filter(x => !x.soon), b = its.filter(x => x.soon);
  return (a.length ? `<div class="cg-grid">${a.map(card).join("")}</div>` : "") + (b.length ? `<div class="cg-soon"><h5>${esc(u("soonh"))}</h5><div class="cg-sg">${b.map(card).join("")}</div></div>` : ""); };
/* the first row (owner, Dec 30: «чтобы они в первую очередь показывались людям»): the newest pieces, then what the trend scout sees in demand (KD.hot, core/scout.mjs) */
function first(){
  const has = id => { const it = byId(id); return it && it.kind === "product" && !it.soon ? it : null; }, D = id => (/^(\d{4}-\d\d-\d\d)-/.exec(id) || [])[1] || "";
  const lim = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10), seen = {}, nu = data.items.filter(it => has(it.id) && (it.added || D(it.id)) >= lim).sort((a, b) => (b.added || D(b.id)).localeCompare(a.added || D(a.id))).filter(it => { const k = it.group + (it.sub || ""); return seen[k] ? false : (seen[k] = 1); }).slice(0, 4);
  const hot = ((window.KD && KD.hot) || []).map(has).filter(it => it && !nu.includes(it)).slice(0, 8 - nu.length), all = nu.map(x => [x, "fresh"]).concat(hot.map(x => [x, "now"]));
  return all.length < 4 ? "" : `<section class="cg-grp cg-hot" aria-labelledby="cgg-hot"><header class="cg-gh"><h3 id="cgg-hot">${esc(u("hot"))}</h3><span>${esc(u("hotd"))}</span></header><div class="cg-grid">${all.map(([it, k], i) => card(it, i).replace('<span class="cg-ph">', `<span class="cg-ph"><em class="cg-bd${k === "now" ? " cg-bn" : ""}">${esc(u(k))}</em>`)).join("")}</div></section>`;
}
function feed(){
  const list = shown(), box = $(".cg-feed", root);
  let html = "";
  if(q) html += `<p class="cg-found">${esc(u("found")(list.length))}</p>`;
  const groups = data.groups.filter(g => list.some(it => it.group === g.id));
  if(grp === "all" && !q) html += first();
  html += groups.map(g => {
    const its = list.filter(it => it.group === g.id), subs = (g.subs || []).filter(s => its.some(it => it.sub === s.id));
    const pv = its.some(x => !x.soon) ? its.filter(x => !x.soon) : its, many = grp === "all" && !q && its.length > Math.min(PREVIEW, pv.length);
    let body;
    if(grp === "all" && !q) body = cards(pv.slice(0, PREVIEW));
    else if(!sub && subs.length > 1) body = subs.map(s => { const ss = its.filter(it => it.sub === s.id);
        return `<div class="cg-sub"><h4><span>${esc(tx(s.name))}</span><i>${ss.length}</i></h4>${cards(ss)}</div>`; }).join("") + cards(its.filter(it => !it.sub));
    else body = cards(its);
    return `<section class="cg-grp" aria-labelledby="cgg-${esc(g.id)}"><header class="cg-gh"><h3 id="cgg-${esc(g.id)}">${esc(tx(g.name))}</h3><span>${esc(u("n")(its.length))}</span></header>
      ${body}${many ? `<button type="button" class="cg-all" data-g="${esc(g.id)}">${esc(u("seeall")(its.length))}<span aria-hidden="true">→</span></button>` : ""}</section>`;
  }).join("");
  box.innerHTML = groups.length ? html : `<p class="cg-none">${esc(q ? u("nofind") : u("none"))}</p>`;
  if(window.IntersectionObserver && !(window.KD && KD.reduce)){
    const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }), {rootMargin:"0px 0px -8% 0px"});
    box.querySelectorAll(".cg-card").forEach(c => io.observe(c));
  }else box.querySelectorAll(".cg-card").forEach(c => c.classList.add("in"));
}
function chips(){
  const n = g => data.items.filter(it => (g === "all" || it.group === g) && hit(it)).length;
  $(".cg-chips", root).innerHTML = [["all", u("all")]].concat(data.groups.map(g => [g.id, tx(g.name)])).filter(([id]) => id === "all" || n(id))
    .map(([id, name]) => `<button type="button" class="cg-chip${grp === id ? " on" : ""}" data-g="${esc(id)}" aria-pressed="${grp === id}">${esc(name)}<i>${n(id)}</i></button>`).join("");
  const g = grpOf(grp), subs = g && g.subs ? g.subs.filter(s => data.items.some(it => it.group === g.id && it.sub === s.id && hit(it))) : [];
  const sb = $(".cg-subs", root);
  sb.innerHTML = subs.length > 1 ? [["", u("all")]].concat(subs.map(s => [s.id, tx(s.name)])).map(([id, name]) =>
    `<button type="button" class="${sub === id ? "on" : ""}" data-s="${esc(id)}" aria-pressed="${sub === id}">${esc(name)}</button>`).join("") : "";
  sb.hidden = subs.length < 2;
}
function head(){
  $(".cg-k", root).textContent = u("k"); $(".cg-t", root).innerHTML = u("t"); $(".cg-d", root).textContent = u("d")(data.items.filter(x => x.kind === "product").length);
  $(".cg-ill", root).textContent = u("ill"); const i = $(".cg-q", root); i.placeholder = u("q"); i.setAttribute("aria-label", u("q"));
}
function draw(){ head(); chips(); feed(); if(cur) open(cur, true); }
function pick(g, s){
  grp = g; sub = s || ""; chips(); feed();
  const top = $(".cg-bar", root).getBoundingClientRect().top;
  if(top < 0 || top > innerHeight * .6) root.querySelector(".cg-bar").scrollIntoView({behavior:(window.KD && KD.reduce) ? "auto" : "smooth", block:"start"});
}

/* ---------- similar: same subgroup, then group, shared words of the name; pieces with a picture first ---------- */
const words = it => new Set(norm(it.name.ru + " " + it.name.en).split(/[^a-zа-я0-9]+/).filter(w => w.length > 3));
function similar(it){
  const w = words(it);
  return data.items.filter(x => x.id !== it.id && x.kind === "product").map(x => {
    let s = (x.group === it.group ? 8 : 0) + (it.sub && x.sub === it.sub ? 6 : 0) + (x.aud === it.aud ? 2 : 0) + (x.soon ? -5 : 0);
    words(x).forEach(v => { if(w.has(v)) s += 4; });
    return [s, x]; }).sort((a, b) => b[0] - a[0]).slice(0, 6).map(a => a[1]);
}
function facts(it){
  const f = it.facts || {}, r = [];
  if(f.size) r.push(`<li><b>${esc(u("size"))}</b><span>${esc(f.size.replace(/×/g, " × "))} ${esc(u("mm"))}${f.each ? ", " + esc(u("each")) : ""}</span></li>`);
  if(f.parts) r.push(`<li><b>${esc(u("parts"))}</b><span>${f.parts}</span></li>`);
  return (r.length ? `<ul class="cg-facts">${r.join("")}</ul>` : "") + (f.cls ? `<p class="cg-cls">${esc(u("cls"))}</p>` : "");
}
function gallery(it, name){
  if(it.soon) return `<figure class="cg-big cg-sb"><span class="cg-sw" aria-hidden="true">${esc(name.replace(/^[«"]/, "").charAt(0))}</span><figcaption>${esc(u("soon"))}</figcaption></figure>`;
  const ids = [it.id].concat(it.pics || []), i = Math.min(shot, ids.length - 1);
  return `<div class="cg-gal"><figure class="cg-big"><img src="${pic(ids[i], true)}" width="${it.w || 620}" height="${it.h || 775}" alt="${esc(name)}"><figcaption>${esc(u(it.real ? "realb" : "badge"))}</figcaption></figure><p class="cg-ai">${esc(u(it.real ? "real" : "ai"))}</p>
    ${ids.length > 1 ? `<div class="cg-th" role="group">${ids.map((id, k) => `<button type="button" data-shot="${k}" class="${k === i ? "on" : ""}" aria-label="${esc(u("photo"))} ${k + 1} ${esc(u("of"))} ${ids.length}" aria-pressed="${k === i}"><img src="${pic(id)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}</div>`;
}
function open(id, quiet){
  const it = byId(id); if(!it) return;
  if(!dlg){ dlg = document.createElement("dialog"); dlg.className = "cg-dlg"; document.body.appendChild(dlg);
    dlg.addEventListener("click", e => {
      if(e.target === dlg || e.target.closest(".cg-x")){ close(); return; }
      const s = e.target.closest("[data-shot]"); if(s){ shot = +s.dataset.shot; const it2 = byId(cur), g = dlg.querySelector(".cg-gal"); if(it2 && g) g.outerHTML = gallery(it2, tx(it2.name)); return; }
      const c = e.target.closest("[data-p]"); if(c){ open(c.dataset.p); dlg.querySelector(".cg-in").scrollTo({top:0, behavior:"smooth"}); }
    });
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(); }); }
  if(cur !== id){ shot = 0; if(window.KD && KD.track) KD.track({seen:id}); }
  cur = id;
  if(window.KDItem && it.no && it.kind === "product") KDItem.set({no:it.no, id:it.id, name:it.name, pic:it.soon ? "" : new URL(pic(it.id), location.href).href.replace(location.origin + "/", "")});
  const p = parts(tx(it.text)), g = grpOf(it.group), s = g && g.subs && g.subs.find(x => x.id === it.sub), name = tx(it.name);
  const act = it.kind === "studio" ? `<a class="btn pri" href="studio.html"><span>${esc(u("studio"))}</span><span class="ar"></span></a>`
    : it.kind === "scene" ? `<a class="btn pri" href="workshop.html"><span>${esc(u("ws"))}</span><span class="ar"></span></a>`
    : `<a class="btn pri" href="#join" data-order="production" data-item="${it.no || ""}" data-svc="${esc(it.name.ru)}" data-svcl="${esc(name)}"><span>${esc(u(it.soon ? "ask" : "order"))}</span><span class="ar"></span></a>${window.KDItem && it.no ? `<a class="btn" href="${esc(KDItem.wa(it))}" data-item="${it.no}" target="_blank" rel="noopener"><span>WhatsApp</span></a>` : ""}`;
  const sim = similar(it);
  dlg.innerHTML = `<div class="cg-in" role="document"><button type="button" class="cg-x" aria-label="${esc(u("close"))}">×</button>
    <article class="cg-full">${gallery(it, name)}
      <div class="cg-info"><span class="cg-gl">${esc(g ? tx(g.name) : "")}${s ? " · " + esc(tx(s.name)) : ""}</span>${it.no ? `<span class="cg-no">${num(it)}</span>` : ""}<h3 id="cgT">${esc(name)}</h3><p class="cg-main">${esc(p.main)}</p>
        ${it.soon ? `<p class="cg-cls">${esc(u("soonl"))}</p>` : ""}
        ${p.use ? `<p class="cg-row"><b>${esc(u("use"))}</b><span>${esc(p.use)}</span></p>` : ""}
        ${p.pers ? `<p class="cg-row"><b>${esc(u("pers"))}</b><span>${esc(p.pers)}</span></p>` : ""}
        ${facts(it)}
        ${it.kind === "product" ? `<p class="cg-price">${esc(u("price"))}</p>` : ""}<div class="btns">${act}</div></div></article>
    ${sim.length ? `<section class="cg-sim"><h4>${esc(u("sim"))}</h4><div class="cg-simr">${sim.map(card).join("")}</div></section>` : ""}</div>`;
  dlg.setAttribute("aria-labelledby", "cgT");
  dlg.querySelectorAll(".cg-card").forEach(c => c.classList.add("in"));
  if(!dlg.open){ dlg.showModal(); document.documentElement.classList.add("cg-lock"); }
  if(!quiet){ const h = "#p=" + encodeURIComponent(id); if(location.hash !== h){ const r = /^#p=/.test(location.hash); history[r ? "replaceState" : "pushState"](null, "", h); if(!r) pushed = true; } }
}
function close(fromHash){
  if(!dlg || !dlg.open) return;
  dlg.close(); cur = null; document.documentElement.classList.remove("cg-lock");
  /* back only over the entry this window pushed; a window opened from a link (#p=… on load) just drops the hash */
  if(!fromHash && /^#p=/.test(location.hash)){ if(pushed) history.back(); else history.replaceState(null, "", location.pathname + location.search); }
  pushed = false;
}
window.addEventListener("popstate", () => { const m = /^#p=(.+)$/.exec(location.hash); if(m) open(decodeURIComponent(m[1]), true); else close(true); });
document.addEventListener("click", e => { if(e.target.closest(".cg-dlg [data-order]")) close(); }, true);

root.addEventListener("click", e => {
  const c = e.target.closest("[data-p]"); if(c){ open(c.dataset.p); return; }
  const g = e.target.closest("[data-g]"); if(g){ pick(g.dataset.g); return; }
  const s = e.target.closest("[data-s]"); if(s){ pick(grp, s.dataset.s); }
});
let qt = 0, qs = 0;
document.addEventListener("kd:hot", () => { if(data.items.length && grp === "all" && !q && scrollY < root.offsetTop - innerHeight) feed(); });
root.addEventListener("input", e => { if(!e.target.closest(".cg-q")) return; clearTimeout(qt);
  qt = setTimeout(() => { q = e.target.value.trim(); if(q){ grp = "all"; sub = ""; } chips(); feed(); clearTimeout(qs); if(q.length > 2) qs = setTimeout(() => { if(window.KD && KD.track) KD.track({find:q}); }, 2500); }, 180); });
root.addEventListener("keydown", e => { if(e.target.closest(".cg-q") && e.key === "Enter") e.target.blur(); });
fetch("assets/data/catalog.json?v=c3").then(r => r.json()).then(j => {
  data = j; draw();
  const m = /^#p=(.+)$/.exec(location.hash); if(m) open(decodeURIComponent(m[1]), true);
  fetch(CORE + "/api/catalog", {signal:AbortSignal.timeout(12000)}).then(r => r.json()).then(a => {
    if(!a.items || !a.items.length) return; data.items = a.items.concat(data.items);
    if(a.items.some(x => x.group === "works")) data.groups.unshift({id:"works", name:{ru:"Наши работы", uk:"Наші роботи", en:"Our work", fi:"Töitämme"}});
    if(!cur && scrollY < root.offsetTop + 200 || /^#p=f-/.test(location.hash)) draw(); else { head(); chips(); }
    const m = /^#p=(f-\d+)$/.exec(location.hash); if(m && !cur) open(m[1], true);
  }).catch(() => {});
}).catch(() => { $(".cg-feed", root).innerHTML = ""; });
if(window.KD && KD.onLang) KD.onLang(draw);
})();
