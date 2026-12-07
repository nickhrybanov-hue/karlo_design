/* Karlo_design — the personal account (account.html): sign-in, profile with the delivery address,
   certificates (open with the laser animation, PNG / PDF), game history, orders and the cart on this device. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const T = {
en:{kick:"Karlo · Account",h1:"My <em>account</em>",
 off:"The account is not connected yet. It will appear here soon.",
 in_t:"Sign in",in_d:"You need an account to play and to keep your certificates. No password: we send a sign-in link to your e-mail, or use Google.",
 email:"E-mail",send:"Send me a link",sending:"Sending…",google:"Continue with Google",or:"or",
 consent:"I agree that Karlo_design processes my data (name, e-mail, phone, address, games and orders) as described in the",privacy:"privacy policy",
 e_consent:"Please tick the consent first.",e_email:"Please check the e-mail.",e_net:"Something went wrong. Please try again.",
 sent:"Done! Open the e-mail from us on this device and tap the link — you will be signed in.",
 link_email:"Confirm your e-mail to finish signing in",finish:"Sign in",
 need_consent:"One last step: please confirm the consent to create your account.",create:"Create my account",
 tab_profile:"Profile",tab_certs:"Certificates",tab_games:"Games",tab_orders:"Orders",tab_cart:"Cart",
 hi:"Hello, {n}",out:"Sign out",
 p_t:"My details",p_d:"Fill them once — the order forms take them from here.",name:"Name",phone:"Phone",street:"Street and house",zip:"Postcode",city:"City",country:"Country",save:"Save",saved:"Saved",
 del_t:"Delete my account and data",del_d:"Your profile, certificates that are not used and the game history are deleted at once. Orders stay with us as bookkeeping law requires.",del:"Delete my account",del_q:"Delete the account and the data? This cannot be undone.",deleted:"Your account has been deleted.",
 c_none:"No certificates yet. Play a game with two friends — every place wins a discount.",c_play:"Play",
 st_active:"active",st_used:"used",st_expired:"expired",until:"valid until {d}",used_in:"used in order {o}",
 open:"Open",png:"Download PNG",pdf:"Download PDF",use:"Use it",close:"Close",
 g_none:"No games yet.",place:"place",no_prize:"no certificate",
 o_none:"No orders yet.",o_total:"Total",o_by:"price after we calculate the box",o_cert:"certificate",
 cart_none:"The cart is empty. Add a keychain or a box from the builders.",kc:"Keychain builder",box:"Box builder",qty:"Qty",rm:"Remove",
 cert_pick:"Certificate",cert_no:"Without a certificate",sum:"Keychains",disc:"Discount",tot:"To pay",box_note:"Boxes: the price is calculated by the workshop, the discount is taken off it.",
 addr:"Delivery",addr_edit:"Change",addr_need:"Fill your name, phone and address in the profile first.",
 order:"Place the order",ordering:"Sending…",ordered:"Thank you! Order {n} is received. We have sent you an e-mail.",
 e_cert:"This certificate can no longer be used.",admin:"Admin"},
fi:{kick:"Karlo · Tili",h1:"Oma <em>tili</em>",
 off:"Tiliä ei ole vielä yhdistetty. Se tulee tähän pian.",
 in_t:"Kirjaudu",in_d:"Tili tarvitaan pelaamiseen ja lahjakorttien säilyttämiseen. Ei salasanaa: lähetämme kirjautumislinkin sähköpostiisi, tai käytä Googlea.",
 email:"Sähköposti",send:"Lähetä linkki",sending:"Lähetetään…",google:"Jatka Googlella",or:"tai",
 consent:"Hyväksyn, että Karlo_design käsittelee tietojani (nimi, sähköposti, puhelin, osoite, pelit ja tilaukset) kuten kerrotaan",privacy:"tietosuojaselosteessa",
 e_consent:"Hyväksy ensin suostumus.",e_email:"Tarkista sähköposti.",e_net:"Jokin meni pieleen. Yritä uudelleen.",
 sent:"Valmis! Avaa meiltä tullut sähköposti tällä laitteella ja napauta linkkiä — kirjaudut sisään.",
 link_email:"Vahvista sähköpostisi kirjautuaksesi",finish:"Kirjaudu",
 need_consent:"Viimeinen vaihe: vahvista suostumus luodaksesi tilin.",create:"Luo tili",
 tab_profile:"Profiili",tab_certs:"Lahjakortit",tab_games:"Pelit",tab_orders:"Tilaukset",tab_cart:"Ostoskori",
 hi:"Hei, {n}",out:"Kirjaudu ulos",
 p_t:"Omat tiedot",p_d:"Täytä kerran — tilauslomakkeet ottavat ne tästä.",name:"Nimi",phone:"Puhelin",street:"Katuosoite",zip:"Postinumero",city:"Kaupunki",country:"Maa",save:"Tallenna",saved:"Tallennettu",
 del_t:"Poista tilini ja tietoni",del_d:"Profiili, käyttämättömät lahjakortit ja pelihistoria poistetaan heti. Tilaukset säilytämme kirjanpitolain mukaan.",del:"Poista tili",del_q:"Poistetaanko tili ja tiedot? Tätä ei voi perua.",deleted:"Tilisi on poistettu.",
 c_none:"Ei vielä lahjakortteja. Pelaa kahden kaverin kanssa — jokainen sija voittaa alennuksen.",c_play:"Pelaa",
 st_active:"voimassa",st_used:"käytetty",st_expired:"vanhentunut",until:"voimassa {d} asti",used_in:"käytetty tilauksessa {o}",
 open:"Avaa",png:"Lataa PNG",pdf:"Lataa PDF",use:"Käytä",close:"Sulje",
 g_none:"Ei vielä pelejä.",place:"sija",no_prize:"ei lahjakorttia",
 o_none:"Ei vielä tilauksia.",o_total:"Yhteensä",o_by:"hinta, kun laskemme rasian",o_cert:"lahjakortti",
 cart_none:"Ostoskori on tyhjä. Lisää avaimenperä tai rasia suunnittelutyökaluista.",kc:"Avaimenperät",box:"Rasiat",qty:"Kpl",rm:"Poista",
 cert_pick:"Lahjakortti",cert_no:"Ilman lahjakorttia",sum:"Avaimenperät",disc:"Alennus",tot:"Maksettavaa",box_note:"Rasiat: hinnan laskee työpaja, alennus vähennetään siitä.",
 addr:"Toimitus",addr_edit:"Muuta",addr_need:"Täytä ensin nimi, puhelin ja osoite profiiliin.",
 order:"Tilaa",ordering:"Lähetetään…",ordered:"Kiitos! Tilaus {n} on vastaanotettu. Lähetimme sinulle sähköpostin.",
 e_cert:"Tätä lahjakorttia ei voi enää käyttää.",admin:"Ylläpito"},
ru:{kick:"Karlo · Кабинет",h1:"Личный <em>кабинет</em>",
 off:"Кабинет ещё не подключён. Скоро он появится здесь.",
 in_t:"Вход",in_d:"Аккаунт нужен, чтобы играть и хранить сертификаты. Без пароля: пришлём ссылку для входа на e-mail, или войди через Google.",
 email:"E-mail",send:"Прислать ссылку",sending:"Отправляем…",google:"Войти через Google",or:"или",
 consent:"Я согласен(на), что Karlo_design обрабатывает мои данные (имя, e-mail, телефон, адрес, игры и заказы), как описано в",privacy:"политике конфиденциальности",
 e_consent:"Сначала поставь галочку согласия.",e_email:"Проверь e-mail.",e_net:"Что-то пошло не так. Попробуй ещё раз.",
 sent:"Готово! Открой наше письмо на этом устройстве и нажми ссылку — ты войдёшь в кабинет.",
 link_email:"Подтверди e-mail, чтобы закончить вход",finish:"Войти",
 need_consent:"Последний шаг: подтверди согласие, чтобы создать аккаунт.",create:"Создать аккаунт",
 tab_profile:"Профиль",tab_certs:"Сертификаты",tab_games:"Игры",tab_orders:"Заказы",tab_cart:"Корзина",
 hi:"Привет, {n}",out:"Выйти",
 p_t:"Мои данные",p_d:"Заполни один раз — формы заказа возьмут их отсюда.",name:"Имя",phone:"Телефон",street:"Улица и дом",zip:"Индекс",city:"Город",country:"Страна",save:"Сохранить",saved:"Сохранено",
 del_t:"Удалить мой аккаунт и данные",del_d:"Профиль, неиспользованные сертификаты и история игр удаляются сразу. Заказы остаются у нас, как требует закон о бухгалтерии.",del:"Удалить аккаунт",del_q:"Удалить аккаунт и данные? Это нельзя отменить.",deleted:"Аккаунт удалён.",
 c_none:"Сертификатов пока нет. Сыграй с двумя друзьями — скидку получает каждое место.",c_play:"Играть",
 st_active:"активен",st_used:"использован",st_expired:"истёк",until:"действует до {d}",used_in:"использован в заказе {o}",
 open:"Открыть",png:"Скачать PNG",pdf:"Скачать PDF",use:"Использовать",close:"Закрыть",
 g_none:"Игр пока нет.",place:"место",no_prize:"без сертификата",
 o_none:"Заказов пока нет.",o_total:"Итого",o_by:"цена после расчёта коробочки",o_cert:"сертификат",
 cart_none:"Корзина пуста. Добавь брелок или коробочку из конструкторов.",kc:"Конструктор брелоков",box:"Конструктор коробочек",qty:"Кол-во",rm:"Убрать",
 cert_pick:"Сертификат",cert_no:"Без сертификата",sum:"Брелоки",disc:"Скидка",tot:"К оплате",box_note:"Коробочки: цену считает мастерская, скидку вычтем из неё.",
 addr:"Доставка",addr_edit:"Изменить",addr_need:"Сначала заполни имя, телефон и адрес в профиле.",
 order:"Оформить заказ",ordering:"Отправляем…",ordered:"Спасибо! Заказ {n} принят. Мы отправили тебе письмо.",
 e_cert:"Этот сертификат уже нельзя использовать.",admin:"Админка"},
uk:{kick:"Karlo · Кабінет",h1:"Особистий <em>кабінет</em>",
 off:"Кабінет ще не підключено. Незабаром він з’явиться тут.",
 in_t:"Вхід",in_d:"Акаунт потрібен, щоб грати й зберігати сертифікати. Без пароля: надішлемо посилання для входу на e-mail, або увійди через Google.",
 email:"E-mail",send:"Надіслати посилання",sending:"Надсилаємо…",google:"Увійти через Google",or:"або",
 consent:"Я погоджуюся, що Karlo_design обробляє мої дані (ім’я, e-mail, телефон, адресу, ігри та замовлення), як описано в",privacy:"політиці конфіденційності",
 e_consent:"Спершу постав позначку згоди.",e_email:"Перевір e-mail.",e_net:"Щось пішло не так. Спробуй ще раз.",
 sent:"Готово! Відкрий наш лист на цьому пристрої й натисни посилання — ти увійдеш у кабінет.",
 link_email:"Підтверди e-mail, щоб завершити вхід",finish:"Увійти",
 need_consent:"Останній крок: підтверди згоду, щоб створити акаунт.",create:"Створити акаунт",
 tab_profile:"Профіль",tab_certs:"Сертифікати",tab_games:"Ігри",tab_orders:"Замовлення",tab_cart:"Кошик",
 hi:"Привіт, {n}",out:"Вийти",
 p_t:"Мої дані",p_d:"Заповни один раз — форми замовлення візьмуть їх звідси.",name:"Ім’я",phone:"Телефон",street:"Вулиця й будинок",zip:"Індекс",city:"Місто",country:"Країна",save:"Зберегти",saved:"Збережено",
 del_t:"Видалити мій акаунт і дані",del_d:"Профіль, невикористані сертифікати й історія ігор видаляються одразу. Замовлення лишаються в нас, як вимагає закон про бухгалтерію.",del:"Видалити акаунт",del_q:"Видалити акаунт і дані? Це не можна скасувати.",deleted:"Акаунт видалено.",
 c_none:"Сертифікатів поки немає. Зіграй із двома друзями — знижку отримує кожне місце.",c_play:"Грати",
 st_active:"активний",st_used:"використаний",st_expired:"закінчився",until:"діє до {d}",used_in:"використаний у замовленні {o}",
 open:"Відкрити",png:"Завантажити PNG",pdf:"Завантажити PDF",use:"Використати",close:"Закрити",
 g_none:"Ігор поки немає.",place:"місце",no_prize:"без сертифіката",
 o_none:"Замовлень поки немає.",o_total:"Разом",o_by:"ціна після розрахунку скриньки",o_cert:"сертифікат",
 cart_none:"Кошик порожній. Додай брелок або скриньку з конструкторів.",kc:"Конструктор брелоків",box:"Конструктор скриньок",qty:"К-сть",rm:"Прибрати",
 cert_pick:"Сертифікат",cert_no:"Без сертифіката",sum:"Брелоки",disc:"Знижка",tot:"До сплати",box_note:"Скриньки: ціну рахує майстерня, знижку віднімемо від неї.",
 addr:"Доставка",addr_edit:"Змінити",addr_need:"Спершу заповни ім’я, телефон і адресу в профілі.",
 order:"Оформити замовлення",ordering:"Надсилаємо…",ordered:"Дякуємо! Замовлення {n} прийнято. Ми надіслали тобі лист.",
 e_cert:"Цей сертифікат уже не можна використати.",admin:"Адмінка"}
};
KD.page(T);
const t = k => KD.t(k), esc = KD.esc, fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");
const eur = v => (Math.round(v * 100) / 100).toFixed(2).replace(".", ",") + " €";
const root = $("#acc");
let tab = (location.hash || "").replace("#", "") || "profile";

function view(name){ $$("[data-v]", root).forEach(el => { el.hidden = el.dataset.v !== name; }); }
const busy = (b, on, label) => { b.disabled = on; const s = $("span", b) || b; if(on){ b.dataset.l = s.textContent; s.textContent = label; } else if(b.dataset.l) s.textContent = b.dataset.l; };
const note = (el, s, bad) => { el.textContent = s || ""; el.classList.toggle("bad", !!bad); };

/* ---------- sign-in ---------- */
$("#accSend").addEventListener("click", async e => {
  const b = e.currentTarget, m = $("#accInMsg"), em = $("#accEmail").value.trim();
  if(!$("#accConsent").checked){ note(m, t("e_consent"), true); return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){ note(m, t("e_email"), true); return; }
  KDA.consent(); busy(b, true, t("sending"));
  try{ await KDA.sendLink(em); note(m, t("sent")); }catch(err){ note(m, t("e_net"), true); console.warn(err); }
  busy(b, false);
});
$("#accGoogle").addEventListener("click", async () => {
  const m = $("#accInMsg");
  if(!$("#accConsent").checked){ note(m, t("e_consent"), true); return; }
  KDA.consent();
  try{ await KDA.google(); }catch(err){ if(err && err.code !== "auth/popup-closed-by-user") note(m, t("e_net"), true); }
});
$("#accFinish").addEventListener("click", async () => {
  const em = $("#accLinkEmail").value.trim();
  try{ await KDA.finishLink(em); }catch(err){ note($("#accLinkMsg"), t("e_net"), true); }
});
$("#accCreate").addEventListener("click", async () => {
  if(!$("#accConsent2").checked){ note($("#accCMsg"), t("e_consent"), true); return; }
  try{ await KDA.createProfile(); }catch(err){ note($("#accCMsg"), t("e_net"), true); }
});

/* ---------- the account ---------- */
function goTab(k){
  tab = k;
  $$(".acc-tabs [data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === k));
  $$("[data-pane]", root).forEach(p => { p.hidden = p.dataset.pane !== k; });
  history.replaceState(null, "", location.pathname + location.search + "#" + k);
  ({profile:fillProfile, certs:loadCerts, games:loadGames, orders:loadOrders, cart:loadCart}[k] || (() => {}))();
}
$$(".acc-tabs [data-tab]").forEach(b => b.addEventListener("click", () => goTab(b.dataset.tab)));
$("#accOut").addEventListener("click", () => KDA.signOut());

function fillProfile(){
  const p = KDA.profile || {}, a = p.address || {}, f = $("#accProfile");
  f.elements.name.value = p.name || ""; f.elements.phone.value = p.phone || "";
  ["street", "zip", "city", "country"].forEach(k => { f.elements[k].value = a[k] || ""; });
  $("#accMail").textContent = KDA.user ? KDA.user.email : "";
}
$("#accProfile").addEventListener("submit", async e => {
  e.preventDefault(); const f = e.currentTarget, b = $("button[type=submit]", f), m = $("#accPMsg");
  const v = k => f.elements[k].value.trim();
  busy(b, true, "…");
  try{ await KDA.saveProfile({name:v("name"), phone:v("phone"), address:{street:v("street"), zip:v("zip"), city:v("city"), country:v("country")}}); note(m, t("saved")); }
  catch(err){ note(m, t("e_net"), true); }
  busy(b, false);
});
$("#accDel").addEventListener("click", async e => {
  if(!confirm(t("del_q"))) return;
  const b = e.currentTarget; busy(b, true, "…");
  try{ await KDA.call("deleteAccount", {}); await KDA.signOut().catch(() => {}); alert(t("deleted")); }
  catch(err){ alert(t("e_net")); }
  busy(b, false);
});

/* certificates */
const certCard = c => {
  const st = KDA.state(c), until = KDCert.date(c.expiresAt);
  return `<li class="acc-cert st-${st}" data-code="${esc(c.code)}">
    <canvas width="1080" height="1350" aria-hidden="true"></canvas>
    <div><b>−${c.pct} %</b><span>${esc(KDCert.gameName(c.game, KD.lang))} · ${c.place} ${esc(t("place"))}</span>
    <code>${esc(c.code)}</code><small class="st">${esc(t("st_" + st))} · ${st === "used" ? esc(fill(t("used_in"), {o:c.usedOrder || "—"})) : esc(fill(t("until"), {d:until}))}</small>
    <button type="button" class="btn sm" data-open="${esc(c.code)}"><span>${esc(t("open"))}</span></button></div></li>`;
};
let certs = [];
async function loadCerts(){
  certs = (await KDA.mine("certs")).sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
  const ul = $("#accCerts");
  ul.innerHTML = certs.length ? certs.map(certCard).join("") : `<li class="acc-none">${esc(t("c_none"))} <a class="lnk" href="game.html">${esc(t("c_play"))} →</a></li>`;
  $$("li[data-code]", ul).forEach(li => { const c = certs.find(x => x.code === li.dataset.code); KDCert.draw($("canvas", li), c, KD.lang); });
  const want = new URLSearchParams(location.search).get("open");
  if(want && certs.some(c => c.code === want)) openCert(want);
}
$("#accCerts").addEventListener("click", e => { const b = e.target.closest("[data-open]"); if(b) openCert(b.dataset.open); });
const dlg = $("#accDlg");
function openCert(code){
  const c = certs.find(x => x.code === code); if(!c) return;
  dlg.dataset.code = code;
  $("#accUse").hidden = KDA.state(c) !== "active";
  $("#accUse").href = "constructor.html?cert=" + encodeURIComponent(code);
  dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
  KDCert.animate($("canvas", dlg), c, KD.lang);
}
$("#accPng").addEventListener("click", () => { const c = certs.find(x => x.code === dlg.dataset.code); if(c) KDCert.png(c, KD.lang); });
$("#accPdf").addEventListener("click", () => { const c = certs.find(x => x.code === dlg.dataset.code); if(c) KDCert.pdf(c, KD.lang); });
$("#accClose").addEventListener("click", () => dlg.close ? dlg.close() : dlg.removeAttribute("open"));
dlg.addEventListener("click", e => { if(e.target === dlg) dlg.close(); });

/* games */
async function loadGames(){
  const g = (await KDA.mine("plays")).filter(p => p.status === "done").sort((a, b) => b.at.toMillis() - a.at.toMillis());
  $("#accGames").innerHTML = g.length ? g.map(p => `<li><b>${esc(KDCert.gameName(p.game, KD.lang))}</b><span>${KDCert.date(p.at)}</span><em>${p.place} ${esc(t("place"))}</em>` +
    `<span>${p.cert ? `<code>${esc(p.cert)}</code> −${p.pct} %` : esc(t("no_prize"))}</span></li>`).join("") : `<li class="acc-none">${esc(t("g_none"))}</li>`;
}
/* orders */
async function loadOrders(){
  const o = (await KDA.mine("orders")).sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
  $("#accOrders").innerHTML = o.length ? o.map(x => `<li><div><b>${esc(x.num)}</b><span>${KDCert.date(x.createdAt)}</span><em class="acc-st">${esc(x.status)}</em></div>
    <ul>${(x.items || []).map(i => `<li>${esc(i.title || i.kind)} × ${i.qty}${i.sum !== null && i.sum !== undefined ? " · " + eur(i.sum) : ""}</li>`).join("")}</ul>
    <p>${x.cert ? `${esc(t("o_cert"))} <code>${esc(x.cert)}</code> −${x.pct} % · ` : ""}${esc(t("o_total"))}: <b>${x.total === null || x.total === undefined ? (x.knownTotal ? eur(x.knownTotal) + " + " : "") + esc(t("o_by")) : eur(x.total)}</b></p></li>`).join("")
    : `<li class="acc-none">${esc(t("o_none"))}</li>`;
}
/* the cart on this device */
let cartItems = [], cartCerts = [];
async function loadCart(){
  cartItems = await KDA.cart.list();
  cartCerts = KDA.user ? await KDA.activeCerts() : [];
  const ul = $("#accCart"), box = $("#accCheckout");
  if(!cartItems.length){ ul.innerHTML = `<li class="acc-none">${esc(t("cart_none"))} <a class="lnk" href="constructor.html">${esc(t("kc"))} →</a> <a class="lnk" href="box.html">${esc(t("box"))} →</a></li>`; box.hidden = true; return; }
  box.hidden = false;
  ul.innerHTML = cartItems.map(i => `<li data-id="${i.id}"><img src="${i.png}" alt=""><div><b>${esc(i.title)}</b><small>${esc(i.desc || "")}</small></div>
    <label>${esc(t("qty"))} <input type="number" min="1" max="500" value="${i.qty}" data-qty></label>
    <strong>${i.kind === "keychain" ? eur(unit(i) * i.qty) : "—"}</strong><button type="button" class="acc-x" data-rm aria-label="${esc(t("rm"))}">×</button></li>`).join("");
  const pre = new URLSearchParams(location.search).get("cert");
  $("#accCertPick").innerHTML = `<option value="">${esc(t("cert_no"))}</option>` + cartCerts.map(c => `<option value="${esc(c.code)}"${c.code === pre ? " selected" : ""}>${esc(c.code)} · −${c.pct} % · ${esc(fill(t("until"), {d:KDCert.date(c.expiresAt)}))}</option>`).join("");
  if(!pre && cartCerts.length) $("#accCertPick").value = cartCerts.slice().sort((a, b) => b.pct - a.pct)[0].code;
  sums();
}
const unit = i => KDA.PRICE.keychain + (i.wood === "walnut" ? KDA.PRICE.walnut : 0);
function sums(){
  const known = cartItems.filter(i => i.kind === "keychain").reduce((n, i) => n + unit(i) * i.qty, 0), hasBox = cartItems.some(i => i.kind === "box");
  const c = cartCerts.find(x => x.code === $("#accCertPick").value), pct = c ? c.pct : 0, d = Math.round(known * pct) / 100;
  $("#accSum").innerHTML = (known ? `<p><span>${esc(t("sum"))}</span><b>${eur(known)}</b></p>` : "") + (pct ? `<p><span>${esc(t("disc"))} −${pct} %</span><b>−${eur(d)}</b></p>` : "") +
    `<p class="tot"><span>${esc(t("tot"))}</span><b>${eur(known - d)}${hasBox ? " + …" : ""}</b></p>` + (hasBox ? `<small>${esc(t("box_note"))}</small>` : "");
  const p = KDA.profile || {}, a = p.address || {}, ok = p.name && p.phone && a.street && a.zip && a.city && a.country;
  $("#accAddr").innerHTML = ok ? `<b>${esc(p.name)}</b> · ${esc(p.phone)}<br>${esc([a.street, a.zip + " " + a.city, a.country].join(", "))} <button type="button" class="lnk" data-goto="profile">${esc(t("addr_edit"))}</button>`
    : `<span class="bad">${esc(t("addr_need"))}</span> <button type="button" class="lnk" data-goto="profile">${esc(t("addr_edit"))}</button>`;
  $("#accOrder").disabled = !ok;
}
$("#accCart").addEventListener("change", async e => { const li = e.target.closest("[data-id]"); if(li && e.target.matches("[data-qty]")){ await KDA.cart.qty(li.dataset.id, +e.target.value); loadCart(); } });
$("#accCart").addEventListener("click", async e => { const li = e.target.closest("[data-id]"); if(li && e.target.closest("[data-rm]")){ await KDA.cart.remove(li.dataset.id); loadCart(); } });
$("#accCertPick").addEventListener("change", sums);
root.addEventListener("click", e => { const g = e.target.closest("[data-goto]"); if(g) goTab(g.dataset.goto); });
$("#accOrder").addEventListener("click", async e => {
  const b = e.currentTarget, m = $("#accOMsg"), p = KDA.profile;
  busy(b, true, t("ordering")); note(m, "");
  try{
    const r = await KDA.call("placeOrder", {lang:KD.lang, cert:$("#accCertPick").value, customer:{name:p.name, phone:p.phone, address:p.address},
      items:cartItems.map(i => Object.assign({}, i.payload, {kind:i.kind, qty:i.qty, wood:i.wood, title:i.title, desc:i.note || i.desc}))});
    await KDA.cart.clear();
    note(m, fill(t("ordered"), {n:r.order})); loadCart();
  }catch(err){ note(m, String(err && err.message || "").includes("cert") ? t("e_cert") : t("e_net"), true); console.warn(err); }
  busy(b, false);
});
document.addEventListener("kda:cart", () => { cartBadge(); if(tab === "cart" && KDA.user) loadCart(); });
async function cartBadge(){ const n = await KDA.cart.count().catch(() => 0); const el = $("#accCartN"); el.textContent = n || ""; el.hidden = !n; }

/* ---------- which screen ---------- */
async function render(){
  if(!window.KDA || !KDA.configured){ view("off"); return; }
  if(!KDA.user){
    if(KDA.linkPending()){
      const em = KDA.linkEmail();
      if(em){ try{ await KDA.finishLink(em); return; }catch(e){} }
      view("link"); return;
    }
    view("in"); return;
  }
  if(!KDA.profile){ view("consent"); return; }
  view("acc");
  $("#accHi").textContent = fill(t("hi"), {n:KDA.profile.name || KDA.user.email});
  $("#accAdmin").hidden = !KDA.admin;
  cartBadge(); goTab(["profile", "certs", "games", "orders", "cart"].includes(tab) ? tab : "profile");
}
document.addEventListener("kda:change", render);
/* came here from «My workshop» to sign in: go back there once signed in with a profile */
document.addEventListener("kda:change", () => {
  let next = ""; try{ next = localStorage.getItem("kd_next") || ""; }catch(e){}
  if(next === "studio.html" && KDA.user && KDA.profile){ try{ localStorage.removeItem("kd_next"); }catch(e){} location.href = next; }
});
KD.onLang(() => { if(KDA && KDA.user && KDA.profile) goTab(tab); });
if(!window.KDA) view("wait");
})();
