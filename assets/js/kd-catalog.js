/* Karlo_design — the product catalog on production.html (owner, Dec 17: «добавь в продукцию все фото… парами с описаниями,
   листая вниз… группы… похожее снизу… короткое описание в ленте, полное — когда выбирает»).
   Data: assets/data/catalog.json, made from the owner's portfolio PDF by tools/catalog/import.py
   ({groups:[{id, name{ru,en,fi,uk}}], items:[{id, group, aud:"home"|"biz", kind:"product"|"scene"|"studio", w, h,
   name{…}, text{…}}]}), pictures assets/img/catalog/<id>.webp (detail) and <id>-s.webp (feed).
   Feed: chips of the groups + «for home / for companies», cards two in a row with the short text; a card opens the
   detail window (full text, where it is used, personalisation, order button, «similar» below). Deep link #p=<id>. */
(() => {
"use strict";
const root = document.getElementById("catalog"); if(!root) return;
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
const UI = {
  ru:{k:"Каталог изделий", t:"Сделаем для <i>дома</i> и для <i>компании</i>", d:"Листайте ленту и выбирайте. Каждое изделие режем и гравируем под вас: ваше имя, дата, логотип или узор.",
    all:"Все", home:"Для дома", biz:"Для компаний", n:n => n + " " + pl(n, "изделие", "изделия", "изделий"),
    ill:"Фото — иллюстрации изделий: каждое мы делаем под заказ. Названия компаний на изделиях — примеры.",
    more:"Подробнее", use:"Где пригодится", pers:"Персонализация", order:"Заказать такое", price:"Цена — по запросу: напишите нам, и мы посчитаем.",
    sim:"Похожие изделия", close:"Закрыть", studio:"Открыть «Мою мастерскую»", ws:"Записаться в мастерскую", none:"В этой группе пока нет изделий.", badge:"иллюстрация"},
  uk:{k:"Каталог виробів", t:"Зробимо для <i>дому</i> і для <i>компанії</i>", d:"Гортайте стрічку й обирайте. Кожен виріб ріжемо й гравіюємо під вас: ваше ім'я, дата, логотип чи візерунок.",
    all:"Усі", home:"Для дому", biz:"Для компаній", n:n => n + " " + pl(n, "виріб", "вироби", "виробів"),
    ill:"Фото — ілюстрації виробів: кожен ми робимо на замовлення. Назви компаній на виробах — приклади.",
    more:"Докладніше", use:"Де стане в пригоді", pers:"Персоналізація", order:"Замовити такий", price:"Ціна — за запитом: напишіть нам, і ми порахуємо.",
    sim:"Схожі вироби", close:"Закрити", studio:"Відкрити «Мою майстерню»", ws:"Записатися в майстерню", none:"У цій групі поки немає виробів.", badge:"ілюстрація"},
  en:{k:"Product catalog", t:"Made for your <i>home</i> and your <i>company</i>", d:"Scroll and pick. We cut and engrave every piece for you: your name, a date, a logo or a pattern.",
    all:"All", home:"For home", biz:"For companies", n:n => n + (n === 1 ? " piece" : " pieces"),
    ill:"Photos are illustrations of the pieces: each one is made to order. Company names on them are examples.",
    more:"Details", use:"Where it fits", pers:"Personalisation", order:"Order this", price:"Price on request: write to us and we will count it.",
    sim:"Similar pieces", close:"Close", studio:"Open «My workshop»", ws:"Book a workshop class", none:"No pieces in this group yet.", badge:"illustration"},
  fi:{k:"Tuoteluettelo", t:"Teemme <i>kotiin</i> ja <i>yritykselle</i>", d:"Selaa ja valitse. Leikkaamme ja kaiverramme jokaisen tuotteen sinulle: nimi, päivämäärä, logo tai kuvio.",
    all:"Kaikki", home:"Kotiin", biz:"Yrityksille", n:n => n + (n === 1 ? " tuote" : " tuotetta"),
    ill:"Kuvat ovat kuvituksia tuotteista: teemme jokaisen tilauksesta. Yritysten nimet tuotteissa ovat esimerkkejä.",
    more:"Lisää", use:"Mihin sopii", pers:"Personointi", order:"Tilaa tämä", price:"Hinta pyynnöstä: kirjoita meille, niin laskemme sen.",
    sim:"Samankaltaiset", close:"Sulje", studio:"Avaa «Oma verstaani»", ws:"Ilmoittaudu verstaalle", none:"Tässä ryhmässä ei ole vielä tuotteita.", badge:"kuvitus"}
};
function pl(n, a, b, c){ const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; }
const lang = () => (window.KD && UI[KD.lang]) ? KD.lang : "en";
const u = k => UI[lang()][k];
const tx = o => (o && (o[lang()] || o.en || o.ru)) || "";
/* a full text → {main, use, pers}: the PDF writes «Для чего: … Персонализация: …» (and the same words in uk / en / fi) */
const MARK = {use:/\s*(?:Для чего|Для чого|Where it fits|Mihin sopii)\s*:\s*/i, pers:/\s*(?:Персонализация|Персоналізація|Personalisation|Personalization|Personointi)\s*:\s*/i};
function parts(t){
  let main = String(t || ""), use = "", pers = "";
  const p = main.search(MARK.pers); if(p >= 0){ pers = main.slice(p).replace(MARK.pers, "").trim(); main = main.slice(0, p); }
  const q = main.search(MARK.use); if(q >= 0){ use = main.slice(q).replace(MARK.use, "").trim(); main = main.slice(0, q); }
  return {main:main.trim(), use:use.replace(/\.$/, ""), pers:pers.replace(/\.$/, "")};
}
const short = t => { const m = parts(t).main; const s = m.match(/^.{20,170}?[.!?](?=\s|$)/); return s ? s[0] : m.length > 170 ? m.slice(0, 165).replace(/\s+\S*$/, "") + "…" : m; };
const pic = (it, big) => `assets/img/catalog/${it.id}${big ? "" : "-s"}.webp`;

let data = {groups:[], items:[]}, grp = "all", aud = "all", cur = null, dlg = null;
const byId = id => data.items.find(x => x.id === id);
const shown = () => data.items.filter(it => (grp === "all" || it.group === grp) && (aud === "all" || it.aud === aud || it.kind !== "product"));

function card(it, i){
  return `<button type="button" class="cg-card" data-p="${esc(it.id)}" style="--d:${(i % 2) * 60}ms">
    <span class="cg-ph"><img src="${pic(it)}" width="400" height="${Math.round(400 * (it.h || 5) / (it.w || 4))}" loading="lazy" decoding="async" alt="${esc(tx(it.name))}"></span>
    <span class="cg-tx"><b>${esc(tx(it.name))}</b><small>${esc(short(tx(it.text)))}</small><span class="cg-more">${esc(u("more"))}<span aria-hidden="true">→</span></span></span></button>`;
}
function feed(){
  const list = shown(), box = $(".cg-feed", root);
  const groups = data.groups.filter(g => list.some(it => it.group === g.id));
  box.innerHTML = groups.length ? groups.map(g => { const its = list.filter(it => it.group === g.id);
    return `<section class="cg-grp" aria-labelledby="cgg-${esc(g.id)}"><header class="cg-gh"><h3 id="cgg-${esc(g.id)}">${esc(tx(g.name))}</h3><span>${esc(u("n")(its.length))}</span></header>
      <div class="cg-grid">${its.map(card).join("")}</div></section>`; }).join("") : `<p class="cg-none">${esc(u("none"))}</p>`;
  if(window.IntersectionObserver && !(window.KD && KD.reduce)){
    const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }), {rootMargin:"0px 0px -8% 0px"});
    box.querySelectorAll(".cg-card").forEach(c => io.observe(c));
  }else box.querySelectorAll(".cg-card").forEach(c => c.classList.add("in"));
}
function chips(){
  const n = g => data.items.filter(it => (g === "all" || it.group === g) && (aud === "all" || it.aud === aud || it.kind !== "product")).length;
  $(".cg-chips", root).innerHTML = [["all", u("all")]].concat(data.groups.map(g => [g.id, tx(g.name)])).map(([id, name]) =>
    `<button type="button" class="cg-chip${grp === id ? " on" : ""}" data-g="${esc(id)}" aria-pressed="${grp === id}">${esc(name)}<i>${n(id)}</i></button>`).join("");
  $(".cg-aud", root).innerHTML = ["all", "home", "biz"].map(a => `<button type="button" data-a="${a}" class="${aud === a ? "on" : ""}" aria-pressed="${aud === a}">${esc(u(a))}</button>`).join("");
}
function head(){
  $(".cg-k", root).textContent = u("k"); $(".cg-t", root).innerHTML = u("t"); $(".cg-d", root).textContent = u("d"); $(".cg-ill", root).textContent = u("ill");
}
function draw(){ head(); chips(); feed(); if(cur) open(cur, true); }

/* ---------- similar: same group first, then the same audience and shared words of the name ---------- */
const words = it => new Set(String(it.name.ru + " " + it.name.en).toLowerCase().split(/[^a-zа-яё0-9]+/).filter(w => w.length > 3));
function similar(it){
  const w = words(it);
  return data.items.filter(x => x.id !== it.id && x.kind === "product").map(x => {
    let s = (x.group === it.group ? 10 : 0) + (x.aud === it.aud ? 3 : 0); words(x).forEach(v => { if(w.has(v)) s += 4; });
    return [s, x]; }).sort((a, b) => b[0] - a[0]).slice(0, 6).map(a => a[1]);
}
function open(id, quiet){
  const it = byId(id); if(!it) return;
  if(!dlg){ dlg = document.createElement("dialog"); dlg.className = "cg-dlg"; document.body.appendChild(dlg);
    dlg.addEventListener("click", e => {
      if(e.target === dlg || e.target.closest(".cg-x")){ close(); return; }
      const c = e.target.closest("[data-p]"); if(c){ open(c.dataset.p); dlg.querySelector(".cg-in").scrollTo({top:0, behavior:"smooth"}); }
    });
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(); }); }
  cur = id;
  const p = parts(tx(it.text)), g = data.groups.find(x => x.id === it.group), name = tx(it.name);
  const act = it.kind === "studio" ? `<a class="btn pri" href="studio.html"><span>${esc(u("studio"))}</span><span class="ar"></span></a>`
    : it.kind === "scene" ? `<a class="btn pri" href="workshop.html"><span>${esc(u("ws"))}</span><span class="ar"></span></a>`
    : `<a class="btn pri" href="#join" data-order="production" data-svc="${esc(it.name.ru)}" data-svcl="${esc(name)}"><span>${esc(u("order"))}</span><span class="ar"></span></a>`;
  const sim = similar(it);
  dlg.innerHTML = `<div class="cg-in" role="document"><button type="button" class="cg-x" aria-label="${esc(u("close"))}">×</button>
    <article class="cg-full"><figure class="cg-big"><img src="${pic(it, true)}" width="${it.w || 620}" height="${it.h || 775}" alt="${esc(name)}"><figcaption>${esc(u("badge"))}</figcaption></figure>
      <div class="cg-info"><span class="cg-gl">${esc(g ? tx(g.name) : "")} · ${esc(u(it.aud === "biz" ? "biz" : "home"))}</span><h3 id="cgT">${esc(name)}</h3><p class="cg-main">${esc(p.main)}</p>
        ${p.use ? `<p class="cg-row"><b>${esc(u("use"))}</b><span>${esc(p.use)}</span></p>` : ""}
        ${p.pers ? `<p class="cg-row"><b>${esc(u("pers"))}</b><span>${esc(p.pers)}</span></p>` : ""}
        ${it.kind === "product" ? `<p class="cg-price">${esc(u("price"))}</p>` : ""}<div class="btns">${act}</div></div></article>
    ${sim.length ? `<section class="cg-sim"><h4>${esc(u("sim"))}</h4><div class="cg-simr">${sim.map(card).join("")}</div></section>` : ""}</div>`;
  dlg.setAttribute("aria-labelledby", "cgT");
  dlg.querySelectorAll(".cg-card").forEach(c => c.classList.add("in"));
  if(!dlg.open){ dlg.showModal(); document.documentElement.classList.add("cg-lock"); }
  if(!quiet){ const h = "#p=" + encodeURIComponent(id); if(location.hash !== h) history[/^#p=/.test(location.hash) ? "replaceState" : "pushState"](null, "", h); }
}
function close(fromHash){
  if(!dlg || !dlg.open) return;
  dlg.close(); cur = null; document.documentElement.classList.remove("cg-lock");
  if(!fromHash && /^#p=/.test(location.hash)) history.back();
}
window.addEventListener("popstate", () => { const m = /^#p=(.+)$/.exec(location.hash); if(m) open(decodeURIComponent(m[1]), true); else close(true); });
document.addEventListener("click", e => { if(e.target.closest(".cg-dlg [data-order]")) close(); }, true);

root.addEventListener("click", e => {
  const c = e.target.closest("[data-p]"); if(c){ open(c.dataset.p); return; }
  const g = e.target.closest("[data-g]"); if(g){ grp = g.dataset.g; chips(); feed(); return; }
  const a = e.target.closest("[data-a]"); if(a){ aud = a.dataset.a; chips(); feed(); }
});
fetch("assets/data/catalog.json?v=c1").then(r => r.json()).then(j => {
  data = j; draw();
  const m = /^#p=(.+)$/.exec(location.hash); if(m) open(decodeURIComponent(m[1]), true);
}).catch(() => { $(".cg-feed", root).innerHTML = ""; });
if(window.KD && KD.onLang) KD.onLang(draw);
})();
