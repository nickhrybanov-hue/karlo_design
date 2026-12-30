/* Karlo_design — the master's page (master.html, Russian only: the owner's tool, not in the menu or the sitemap).
   Karlo Core through window.KDC (kd-core.js): sign in with the master's account (KDC.admin), see every student
   (photo, name, medallion, stars, works), open one, check the works, change the stars by hand:
   +★ / −★ / «set N stars» (KDC.student.setStars) — what is set here shows in the student's cabinet (kd-student-cloud.js).
   The medallions are the cabinet's own drawing (KDStudent.medal / KDStudent.levels, kd-student.js) with the levels of
   kd-student-config.js. KDC not configured → a note with the setup guide, no fake data. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const SK = () => window.KDStudent;
const CFG = window.KD_STUDENT_CFG || {levels:[]};
/* the medallion texts come from the cabinet's dictionary (4 languages, follow the site language) */
const dict = {}; ["en", "fi", "ru", "uk"].forEach(l => { dict[l] = Object.assign({}, (window.STUDIO_DICT || {})[l]); });
if(window.KD && KD.page) KD.page(dict);

/* where each medallion starts: L1 0, L2 7, L3 16, … (from KD_STUDENT_CFG) */
const START = []; CFG.levels.reduce((a, L) => { START.push(a); return a + L.stars; }, 0);
const MAX = CFG.levels.reduce((a, L) => a + L.stars, 0);
const STATUS = {parent:["ждёт родителя", "wait"], task:["задание", "task"], done:["готово", "done"]};

let list = [], cur = "", busy = false;

/* ---------- small helpers ---------- */
const ms = v => { if(!v) return 0; const n = typeof v === "number" ? v : Date.parse(v); return isFinite(n) ? n : 0; };
const day = v => ms(v) ? new Date(ms(v)).toLocaleDateString("ru-RU", {day:"numeric", month:"short", year:"numeric"}) : "—";
const nameOf = s => [s.first, s.last].filter(Boolean).join(" ") || "Без имени";
const wname = w => w && typeof w.name === "object" && w.name ? (w.name.ru || w.name.en || Object.values(w.name)[0] || "") : ((w && w.name) || "Работа");
const stars = s => Array.isArray(s.stars) ? s.stars : [];
const works = s => Array.isArray(s.works) ? s.works : [];
const since = s => s.created || s.createdAt;
const last = s => Math.max(ms(since(s)), ...stars(s).map(x => ms(x.at)), ...works(s).map(w => Math.max(ms(w.created), ms(w.done))));
const uidOf = s => s.uid || s.id;
const levels = n => SK() ? SK().levels(n) : [];
const curLevel = n => { const L = levels(n); return L.find(x => x.open && !x.full) || L[L.length - 1]; };
function toast(t, bad){
  const o = $("#msToast"); o.textContent = t; o.hidden = false; o.classList.toggle("bad", !!bad);
  clearTimeout(toast.t); toast.t = setTimeout(() => { o.hidden = true; }, 3200);
}
function errText(e){
  const c = (e && e.code) || "";
  if(/invalid-credential|wrong-password|user-not-found/.test(c)) return "Неверный логин или пароль.";
  if(c === "auth/too-many-requests") return "Слишком много попыток. Подождите минуту.";
  if(c === "auth/weak-password") return "Пароль — не меньше 6 символов.";
  if(c === "unavailable" || c === "auth/network-request-failed") return "Нет связи с сервером. Попробуйте ещё раз.";
  if(c === "kd/cancel") return "";
  if(c === "kd/own-password") return "Свой пароль меняйте в разделе «Безопасность».";
  if(c === "kd/forbidden" || c === "kd/403") return "Нет доступа.";
  return "Не получилось (" + (c || "ошибка") + "). Попробуйте ещё раз.";
}
/* pictures are hashes: KDC.picture turns them into an address (fetched with the master's token) */
const pics = new Map();
function pic(h){
  if(!h) return Promise.resolve("");
  if(!pics.has(h)) pics.set(h, (window.KDC && KDC.picture ? KDC.picture(h) : Promise.resolve(/^[0-9a-f]{64}$/.test(h) ? "" : h)).catch(() => ""));
  return pics.get(h);
}
function loadPics(root){
  $$("img[data-h]", root).forEach(im => { const h = im.dataset.h; im.removeAttribute("data-h");
    pic(h).then(u => { if(u){ im.src = u; im.closest(".ms-ph") && im.closest(".ms-ph").classList.add("on"); } else im.remove(); }); });
}
const ava = s => `<span class="ms-ph">${s.photo ? `<img data-h="${esc(s.photo)}" alt="">` : ""}<i aria-hidden="true">${esc((s.first || "?").slice(0, 1).toUpperCase())}</i></span>`;

/* ---------- views ---------- */
function view(v){ $$("[data-ms]").forEach(n => { n.hidden = n.dataset.ms !== v; }); }

async function route(){
  if(!window.KDC || !KDC.configured){ view("off"); return; }
  view("wait");
  await KDC.ready;
  if(!KDC.user){
    let up = true;
    for(let i = 0; i < 3; i++){                       /* a sleeping server can take a few seconds to wake: ask again before saying it is down */
      try{ up = (await KDC.student.cores()).some(c => c && c.up); }catch(e){ up = false; }
      if(up) break; await new Promise(r => setTimeout(r, 2500 * (i + 1)));
    }
    view(up ? "auth" : "down"); if(up) setTimeout(() => { const i = $("#msLogin input"); if(i) i.focus(); }); return;
  }
  if(!KDC.admin){ $("#msWho").textContent = KDC.user.name || "ученик"; view("deny"); return; }
  $("#msMe").textContent = "Мастер: " + (KDC.user.name || "");
  await reload();
  const m = /^#u=(.+)$/.exec(location.hash);
  if(m && list.some(s => uidOf(s) === decodeURIComponent(m[1]))) open(decodeURIComponent(m[1]), true); else showList();
}
async function reload(){
  for(let i = 0; ; i++){
    try{ list = ((await KDC.student.all()) || []).filter(s => s && !s.admin); break; }      /* the master's own account is not a student */
    catch(e){
      if(i < 2 && !e.final){ await new Promise(r => setTimeout(r, 2500 * (i + 1))); continue; }   /* slow server: try again, quietly */
      toast(errText(e), true); if(!list.length){ view("down"); } return false;
    }
  }
  return true;
}

/* ---------- the grid ---------- */
function sorted(){
  const q = ($("#msQ").value || "").trim().toLowerCase(), by = $("#msSort").value;
  const a = list.filter(s => !q || (nameOf(s) + " " + (s.contact || "")).toLowerCase().includes(q));
  const cmp = {name:(x, y) => nameOf(x).localeCompare(nameOf(y), "ru"), stars:(x, y) => stars(y).length - stars(x).length || nameOf(x).localeCompare(nameOf(y), "ru"),
    new:(x, y) => ms(since(y)) - ms(since(x)), act:(x, y) => last(y) - last(x)}[by] || (() => 0);
  return a.sort(cmp);
}
const yrs = n => n + " " + (n % 10 === 1 && n % 100 !== 11 ? "год" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "года" : "лет");
const start = t => new Date(t).toLocaleDateString("ru-RU", {day:"numeric", month:"long", timeZone:"Europe/Helsinki"});
function showList(){
  cur = ""; view("list");
  const a = sorted();
  $("#msSum").textContent = list.length ? `Учеников: ${list.length}${a.length !== list.length ? ` · найдено: ${a.length}` : ""} · звёзд всего: ${list.reduce((n, s) => n + stars(s).length, 0)}` : "";
  /* before the launch: who waits, one tap lets in (owner, Dec 30 2026) */
  const W = list.filter(s => s.wait), box = $("#msWait"); box.hidden = !W.length;
  box.innerHTML = W.length ? `<h3>Ждут старта ${esc(start(W[0].wait))}</h3><p class="ms-hint">Сейчас они могут только смотреть. Нажмите «Открыть доступ», и ученик сможет создавать и сохранять работы уже сегодня.</p><ul>${W.map(s => `<li><b>${esc(nameOf(s))}</b><button type="button" class="btn pri" data-letin="1" data-u="${esc(uidOf(s))}"><span>Открыть доступ</span></button></li>`).join("")}</ul>` : "";
  $("#msGrid").innerHTML = a.map(s => {
    const n = stars(s).length, L = curLevel(n), u = uidOf(s);
    return `<li><button type="button" class="ms-card" data-uid="${esc(u)}">
      ${ava(s)}
      <span class="ms-cm" aria-hidden="true">${L && SK() ? SK().medal(L, "mc" + safe(u)) : ""}</span>
      <span class="ms-ct"><b>${esc(nameOf(s))}</b>
        <small class="ms-lv">${L ? `${esc(L.id)} · ${L.lit} из ${L.stars}` : ""} · <span class="ms-st">★ ${n}</span></small>
        <small>Работ: ${works(s).length}${works(s).filter(w => w.status === "done").length ? ` (готово ${works(s).filter(w => w.status === "done").length})` : ""} · ${esc(day(last(s)))}</small>${s.wait ? `<small>🔒 ждёт старта</small>` : s.early ? `<small>🔓 доступ открыт раньше</small>` : ""}${s.adult ? `<small>взрослый</small>` : s.age ? `<small>${esc(yrs(s.age))}</small>` : ""}${s.nopay ? `<small>🎁 бесплатно</small>` : ""}${s.nopc ? s.adult ? "" : `<small>без родительского контроля</small>` : ""}</span>
    </button></li>`;
  }).join("") || `<li class="ms-none">${list.length ? "Никого не найдено." : "Пока нет ни одного ученика. Когда ребёнок зарегистрируется в «Моей мастерской», он появится здесь."}</li>`;
  loadPics($("#msGrid"));
}
const safe = u => String(u).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24);

/* ---------- one student ---------- */
function open(u, quiet){
  cur = u;
  if(!quiet && location.hash !== "#u=" + encodeURIComponent(u)) history.pushState(null, "", "#u=" + encodeURIComponent(u));
  draw();
  window.scrollTo({top:Math.max(0, $("#ms").getBoundingClientRect().top + scrollY - 90), behavior:"auto"});
}
function draw(){
  const s = list.find(x => uidOf(x) === cur); if(!s){ showList(); return; }
  view("one");
  const n = stars(s).length, L = levels(n), C = curLevel(n), u = uidOf(s);
  const W = works(s).slice().sort((a, b) => Math.max(ms(b.done), ms(b.created)) - Math.max(ms(a.done), ms(a.created)));
  const byWork = Object.fromEntries(works(s).map(w => [w.id, w]));
  const note = x => { const v = String(x.note || ""); if(v === "мастер" || !v) return "от мастера"; const m = /^work:(.+)$/.exec(v);
    return m ? `за работу «${wname(byWork[m[1]]) || m[1]}»` : v; };
  const S = stars(s).slice().sort((a, b) => ms(b.at) - ms(a.at));
  $("#msOne").innerHTML = `
    <header class="ms-oh">${ava(s)}<div><h2>${esc(nameOf(s))}</h2>
      <p>${s.contact ? esc(s.contact) + " · " : ""}${s.adult ? "взрослый · " : s.age ? esc(yrs(s.age)) + " при регистрации · " : ""}с нами с ${esc(day(since(s)))}</p>
      <p class="ms-big"><b>★ ${n}</b> <span>${C ? `${esc(C.id)}: ${C.lit} из ${C.stars}` : ""}${n >= MAX ? " · все медальоны собраны" : ""}</span></p></div></header>
    <ol class="ms-meds">${L.map(x => `<li class="${x.open ? "" : "lock"}${x.full ? " full" : ""}">${SK().medal(x, "mo" + safe(u))}<small>${esc(x.id)} · ${x.lit}/${x.stars}</small></li>`).join("")}</ol>

    ${s.wait || s.early ? `<section class="ms-panel" aria-labelledby="msOp"><h3 id="msOp">Доступ до старта</h3><div class="ms-row"><p class="ms-hint">${s.wait ? `Ученик пока только смотрит, до ${esc(start(s.wait))}.` : "Доступ открыт: ученик уже может создавать и сохранять работы."}</p><button type="button" class="btn${s.wait ? " pri" : ""}" data-letin="${s.wait ? 1 : 0}" data-u="${esc(u)}"><span>${s.wait ? "Открыть доступ" : "Закрыть до старта"}</span></button></div></section>` : ""}
    <section class="ms-panel" aria-labelledby="msRu"><h3 id="msRu">Правила для этого ученика</h3>
      ${[["nopay", "Оплата", "Работу оплачивает родитель.", "Бесплатно: платить не нужно."], ["nopc", "Родительский контроль", "Родитель подтверждает работу своим паролем.", "Выключен: пароль не спрашивается."]].map(([k, h, a, b]) => `<div class="ms-rule"><p><b id="msR${k}">${h}</b><small>${s[k] ? b : a}</small></p><button type="button" class="ms-sw" role="switch" aria-checked="${!s[k]}" aria-labelledby="msR${k}" data-rule="${k}"><i aria-hidden="true"></i><span>${s[k] ? "Выкл" : "Вкл"}</span></button></div>`).join("")}
      <p class="ms-hint">${s.nopay && s.nopc ? "Работа этого ученика сразу приходит к вам в «Заказы», в «Новые»." : "Если выключить оба, работа сразу приходит к вам в «Заказы» без подтверждения."}</p>
    </section>
    <section class="ms-panel" aria-labelledby="msSt">
      <h3 id="msSt">Звёзды</h3>
      <div class="ms-row">
        <button type="button" class="ms-sb" data-act="take"${n ? "" : " disabled"} aria-label="Убрать одну звезду">−★</button>
        <span class="ms-n" aria-live="polite">${n}</span>
        <button type="button" class="ms-sb" data-act="give" aria-label="Добавить звезду">+★</button>
        <label class="ms-why"><span class="ms-sr">За что (необязательно)</span><input id="msWhy" maxlength="120" placeholder="за что (необязательно)"></label>
      </div>
      <form class="ms-row ms-set" id="msSet" novalidate>
        <label>Установить звёзд: <input type="number" id="msN" min="0" max="${MAX}" step="1" value="${n}" inputmode="numeric"></label>
        <button type="submit" class="btn pri ms-go"><span>Установить</span></button>
        <span class="ms-prev" id="msPrev" aria-live="polite"></span>
      </form>
      <p class="ms-hint">${CFG.levels.map((x, i) => `${esc(x.id)} = ${START[i] ? START[i] + " + n" : "n"} (n до ${x.stars})`).join(" · ")}</p>
      <div class="ms-chips">${CFG.levels.map((x, i) => `<button type="button" class="ms-chip" data-n="${START[i]}">начало ${esc(x.id)} · ${START[i]}</button>`).join("")}<button type="button" class="ms-chip" data-n="${MAX}">всё · ${MAX}</button></div>
    </section>

    <section class="ms-panel" aria-labelledby="msWt">
      <h3 id="msWt">Работы <small>${W.length}</small></h3>
      ${W.length ? `<ol class="ms-works">${W.map(w => { const st = STATUS[w.status] || [w.status || "—", "x"];
        return `<li class="ms-w"><div class="ms-wi">${w.photo || w.thumb ? `<img data-h="${esc(w.photo || w.thumb)}" alt="${esc(wname(w))}" loading="lazy">` : `<span aria-hidden="true">✦</span>`}</div>
        <div class="ms-wt"><b>${esc(wname(w))}</b><span class="ms-tag ${st[1]}">${esc(st[0])}</span>
          <small>создана ${esc(day(w.created))}${w.done ? ` · готова ${esc(day(w.done))}` : ""}${w.sheets ? ` · листов: ${esc(w.sheets)}` : ""}</small>
          ${w.photo && w.thumb ? `<button type="button" class="lnk ms-alt" data-h="${esc(w.thumb)}">эскиз</button>` : ""}</div></li>`; }).join("")}</ol>`
        : `<p class="ms-empty">Работ пока нет.</p>`}
    </section>

    <section class="ms-panel" aria-labelledby="msSl">
      <h3 id="msSl">Список звёзд <small>${n}</small></h3>
      ${S.length ? `<ol class="ms-stars">${S.map(x => `<li><span class="ms-si" aria-hidden="true">★</span><span>${esc(note(x))}</span><small>${esc(day(x.at))}</small>
        <button type="button" class="ms-x" data-take="${esc(x.id)}" aria-label="Убрать эту звезду">×</button></li>`).join("")}</ol>` : `<p class="ms-empty">Звёзд пока нет.</p>`}
    </section>

    <section class="ms-panel" aria-labelledby="msPw">
      <h3 id="msPw">Пароль ученика</h3>
      <form class="ms-row" id="msPass" novalidate>
        <label class="ms-why"><span class="ms-sr">Новый пароль</span><input id="msNewPw" minlength="6" maxlength="200" placeholder="новый пароль (от 6 символов)" autocomplete="new-password"></label>
        <button type="submit" class="btn ms-go"><span>Сменить пароль</span></button>
      </form>
      <p class="ms-hint">Скажите ученику (или родителю) новый пароль: старый перестанет работать.</p>
    </section>`;
  preview();
  loadPics($("#msOne"));
}
function preview(){
  const i = $("#msN"), p = $("#msPrev"); if(!i || !p) return;
  const v = Math.round(+i.value);
  if(!(v >= 0 && v <= MAX)){ p.textContent = `от 0 до ${MAX}`; return; }
  const C = curLevel(v); p.textContent = C ? `→ ${C.id}: ${C.lit} из ${C.stars}` : "";
}

/* ---------- actions (each one reloads everything) ---------- */
async function act(fn, ok){
  if(busy) return; busy = true; document.body.classList.add("ms-busy");
  try{ await fn(); await reload(); toast(ok); }
  catch(e){ toast(errText(e), true); await reload(); }
  busy = false; document.body.classList.remove("ms-busy");
  if(cur) draw(); else showList();
}
async function setStars(u, n){
  if(KDC.student.setStars) return KDC.student.setStars(u, n);
  /* older core client: the same result with single stars */
  const s = list.find(x => uidOf(x) === u), have = stars(s).slice().sort((a, b) => ms(b.at) - ms(a.at));
  for(let i = have.length; i < n; i++) await KDC.student.give(u, "мастер");
  for(let i = 0; i < have.length - n; i++) await KDC.student.take(u, have[i].id);
}

document.addEventListener("click", e => {
  const c = e.target.closest(".ms-card"); if(c){ open(c.dataset.uid); return; }
  if(e.target.closest(".ms-back")){ if(location.hash.startsWith("#u=")) history.back(); else showList(); return; }
  if(e.target.closest(".ms-reload")){ act(async () => {}, "Обновлено"); return; }
  if(e.target.closest(".ms-retry")){ route(); return; }
  if(e.target.closest(".ms-out")){ KDC.signOut(); return; }
  const op = e.target.closest("[data-letin]"); if(op){ const s = list.find(x => uidOf(x) === op.dataset.u), on = op.dataset.letin === "1"; act(() => KDC.student.letIn(op.dataset.u, on), `${nameOf(s)}: ${on ? "доступ открыт" : "доступ закрыт до старта"}`); return; }
  const ru = e.target.closest("[data-rule]"); if(ru && cur){ const s = list.find(x => uidOf(x) === cur), k = ru.dataset.rule, off = !s[k]; act(() => KDC.student.rule(cur, k, off), `${nameOf(s)}: ${k === "nopay" ? "оплата" : "родительский контроль"} ${off ? (k === "nopay" ? "выключена" : "выключен") : (k === "nopay" ? "включена" : "включён")}`); return; }
  const g = e.target.closest("[data-act]");
  if(g && cur){
    const s = list.find(x => uidOf(x) === cur);
    if(g.dataset.act === "give"){ const why = ($("#msWhy").value || "").trim(); act(() => KDC.student.give(cur, why || "мастер"), "+1 ★"); }
    else{ const S = stars(s).slice().sort((a, b) => ms(b.at) - ms(a.at)); if(S[0]) act(() => KDC.student.take(cur, S[0].id), "−1 ★"); }
    return;
  }
  const tk = e.target.closest("[data-take]"); if(tk && cur){ act(() => KDC.student.take(cur, tk.dataset.take), "Звезда убрана"); return; }
  const ch = e.target.closest(".ms-chip"); if(ch){ $("#msN").value = ch.dataset.n; preview(); $("#msN").focus(); return; }
  const alt = e.target.closest(".ms-alt"); if(alt){ const im = alt.closest(".ms-w").querySelector("img"); if(im){ const h = alt.dataset.h; alt.remove(); pic(h).then(u => { if(u) im.src = u; }); } }
});
document.addEventListener("input", e => {
  if(e.target.id === "msN") preview();
  if(e.target.id === "msQ") showList();
});
document.addEventListener("change", e => { if(e.target.id === "msSort") showList(); });
document.addEventListener("submit", e => {
  const f = e.target;
  if(f.id === "msLogin"){
    e.preventDefault();
    const c = f.elements.contact.value.trim(), p = f.elements.pw.value, er = $("#msLoginErr"), isNew = f.classList.contains("new");
    if(!c || !p){ er.textContent = "Введите логин и пароль."; return; }
    if(isNew && p.length < 6){ er.textContent = "Пароль — не короче 6 символов."; return; }
    if(isNew && p !== f.elements.pw2.value){ er.textContent = "Пароли не совпадают."; return; }
    er.textContent = ""; f.querySelector("button[type=submit]").disabled = true;
    /* the master's own account: no child's name, no form — just the login and a password */
    (isNew ? KDC.pw.join(c, p, "Мастер", "") : KDC.pw.login(c, p))
      .catch(x => { er.textContent = x && /exists|already-in-use/.test(x.code || "") ? "Аккаунт с этим логином уже есть — нажмите «Уже есть аккаунт? Войти»." : errText(x); })
      .finally(() => { f.querySelector("button[type=submit]").disabled = false; });
  }
  if(f.id === "msSet" && cur){
    e.preventDefault();
    const n = Math.round(+$("#msN").value);
    if(!(n >= 0 && n <= MAX)){ toast(`Число звёзд — от 0 до ${MAX}.`, true); return; }
    const u = cur; act(() => setStars(u, n), `Готово: ★ ${n}`);
  }
  if(f.id === "msPass" && cur){
    e.preventDefault();
    const p = $("#msNewPw").value;
    if(p.length < 6){ toast("Пароль — не меньше 6 символов.", true); return; }
    const s = list.find(x => uidOf(x) === cur);
    act(() => KDC.student.password(cur, p), `Пароль для ${nameOf(s)} изменён. Скажите его ученику.`);
  }
});
window.addEventListener("popstate", () => {
  const m = /^#u=(.+)$/.exec(location.hash);
  if(m && list.some(s => uidOf(s) === decodeURIComponent(m[1]))) open(decodeURIComponent(m[1]), true);
  else if(!$("[data-ms=one]").hidden) showList();
});
let routedFor = null;
document.addEventListener("kdc:change", () => { const k = window.KDC && KDC.user ? KDC.user.uid + (KDC.admin ? "!" : "") : ""; if(routedFor !== null && k !== routedFor) route(); routedFor = k; });
if(window.KD && KD.onLang) KD.onLang(() => { if(!$("[data-ms=one]").hidden) draw(); else if(!$("[data-ms=list]").hidden) showList(); });
const go = () => { routedFor = window.KDC && KDC.user ? KDC.user.uid + (KDC.admin ? "!" : "") : ""; route().finally(() => { routedFor = window.KDC && KDC.user ? KDC.user.uid + (KDC.admin ? "!" : "") : ""; }); };
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(go)); else setTimeout(go);
})();

/* the sign-in form switches to «create the master's account» and back */
document.addEventListener("click", e => {
  const b = e.target.closest(".ms-mode"); if(!b) return;
  const f = document.getElementById("msLogin"), on = !f.classList.contains("new");
  f.classList.toggle("new", on);
  f.querySelectorAll(".ms-new").forEach(x => { x.hidden = !on; });
  f.querySelector(".ms-go").textContent = on ? "Создать аккаунт" : "Войти";
  f.querySelector(".ms-h").textContent = on ? "Новый аккаунт мастера" : "Вход мастера";
  f.elements.pw.autocomplete = on ? "new-password" : "current-password";
  b.textContent = on ? "Уже есть аккаунт? Войти" : "Первый раз здесь? Создать аккаунт мастера";
  document.getElementById("msLoginErr").textContent = "";
  f.elements.contact.focus();
});
