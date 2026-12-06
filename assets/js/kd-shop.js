/* Karlo_design — the account in the builders (constructor.html, box.html): «Add to cart», the details filled in from the
   profile, a certificate applied with one tap, and the order sent through the account (the server checks the certificate).
   Works with window.KDA (kd-account.js) and window.KDBuild (the builder). */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const T = {
  en:{cart:"Add to cart",added:"Added to the cart.",open:"Open the cart",in:"Signed in as {n} — your details are filled in.",guest:"Sign in — your details fill in by themselves and a certificate applies with one tap.",
    sign:"Sign in",certs:"Your certificates",none:"No active certificates.",use:"−{p} %",cert_q:"Sign in to apply the certificate {c}.",applied:"The certificate {c} applies: −{p} %.",e:"Could not add to the cart."},
  fi:{cart:"Lisää ostoskoriin",added:"Lisätty ostoskoriin.",open:"Avaa ostoskori",in:"Kirjautunut: {n} — tietosi on täytetty.",guest:"Kirjaudu — tietosi täyttyvät itsestään ja lahjakortin voi käyttää yhdellä napautuksella.",
    sign:"Kirjaudu",certs:"Lahjakorttisi",none:"Ei voimassa olevia lahjakortteja.",use:"−{p} %",cert_q:"Kirjaudu käyttääksesi lahjakorttia {c}.",applied:"Lahjakortti {c} on käytössä: −{p} %.",e:"Ostoskoriin lisääminen ei onnistunut."},
  ru:{cart:"В корзину",added:"Добавлено в корзину.",open:"Открыть корзину",in:"Ты вошёл(ла) как {n} — данные подставлены.",guest:"Войди в кабинет — данные подставятся сами, а сертификат применится одной кнопкой.",
    sign:"Войти",certs:"Твои сертификаты",none:"Активных сертификатов нет.",use:"−{p} %",cert_q:"Войди, чтобы применить сертификат {c}.",applied:"Сертификат {c} применён: −{p} %.",e:"Не удалось добавить в корзину."},
  uk:{cart:"У кошик",added:"Додано в кошик.",open:"Відкрити кошик",in:"Ти увійшов(ла) як {n} — дані підставлено.",guest:"Увійди в кабінет — дані підставляться самі, а сертифікат застосується однією кнопкою.",
    sign:"Увійти",certs:"Твої сертифікати",none:"Активних сертифікатів немає.",use:"−{p} %",cert_q:"Увійди, щоб застосувати сертифікат {c}.",applied:"Сертифікат {c} застосовано: −{p} %.",e:"Не вдалося додати в кошик."}
};
const t = k => (T[KD.lang] || T.en)[k], esc = KD.esc, fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] !== undefined ? o[k] : "");
const form = $("#kcForm"), send = $("#kcSend");
if(!form || !send) return;
const want = (new URLSearchParams(location.search).get("cert") || "").toUpperCase();
let certs = [], sel = "";

/* the panel above the order button and the «Add to cart» button next to it */
const box = document.createElement("div"); box.className = "kd-shop";
send.parentNode.insertBefore(box, send);
const add = document.createElement("button"); add.type = "button"; add.className = "btn magnetic kd-cart"; add.innerHTML = "<span></span>";
send.insertAdjacentElement("afterend", add);
const msg = document.createElement("p"); msg.className = "kd-shop-msg"; msg.setAttribute("aria-live", "polite"); add.insertAdjacentElement("afterend", msg);

function render(){
  $("span", add).textContent = t("cart");
  if(!window.KDA || !KDA.configured){ box.hidden = true; add.hidden = true; return; }
  box.hidden = false; add.hidden = false;
  if(!KDA.user || !KDA.profile){
    box.innerHTML = `<p>${esc(want ? fill(t("cert_q"), {c:want}) : t("guest"))} <a class="lnk" href="account.html">${esc(t("sign"))} →</a></p>`;
    return;
  }
  const p = KDA.profile;
  box.innerHTML = `<p>${esc(fill(t("in"), {n:p.name || KDA.user.email}))}</p><div class="kd-certs"><small>${esc(t("certs"))}</small>` +
    (certs.length ? certs.map(c => `<button type="button" class="kd-c${c.code === sel ? " on" : ""}" data-c="${esc(c.code)}" aria-pressed="${c.code === sel}"><b>${esc(fill(t("use"), {p:c.pct}))}</b><span>${esc(c.code)}</span></button>`).join("") : `<span class="kd-none">${esc(t("none"))}</span>`) +
    `</div>` + (sel ? `<p class="kd-ok">${esc(fill(t("applied"), {c:sel, p:(certs.find(c => c.code === sel) || {}).pct}))}</p>` : "");
}
/* the details from the profile, only into empty fields */
function prefill(){
  const p = KDA.profile; if(!p) return;
  const a = p.address || {}, set = (n, v) => { const el = form.elements[n]; if(el && v && !el.value.trim()) el.value = v; };
  set("name", p.name); set("phone", p.phone); set("email", p.email || KDA.user.email);
  set("street", a.street); set("zip", a.zip); set("city", a.city);
  if(a.country && form.elements.country) form.elements.country.value = a.country;
}
box.addEventListener("click", e => {
  const b = e.target.closest("[data-c]"); if(!b) return;
  sel = sel === b.dataset.c ? "" : b.dataset.c; render();
});
add.addEventListener("click", async () => {
  msg.textContent = ""; msg.classList.remove("bad");
  const B = window.KDBuild; if(!B || !B.ready()) return;
  const bad = B.check && B.check(); if(bad){ msg.textContent = bad; msg.classList.add("bad"); return; }
  try{
    const it = B.item(); it.qty = Math.max(1, Math.min(500, parseInt(form.elements.qty && form.elements.qty.value, 10) || 1));
    await KDA.cart.add(it);
    msg.innerHTML = `${esc(t("added"))} <a class="lnk" href="account.html#cart">${esc(t("open"))} →</a>`;
  }catch(e){ msg.textContent = t("e"); msg.classList.add("bad"); console.warn(e); }
});
async function refresh(){
  if(window.KDA && KDA.user && KDA.profile){
    prefill();
    certs = await KDA.activeCerts().catch(() => []);
    if(want && certs.some(c => c.code === want)) sel = want;
    else if(!certs.some(c => c.code === sel)) sel = "";
  }else { certs = []; sel = ""; }
  render();
}
document.addEventListener("kda:change", refresh);
KD.onLang(render);
render();

window.KDShop = {
  on:() => !!(window.KDA && KDA.user && KDA.profile),
  /* the builder's payload → one item through placeOrder; the answer looks like the old one ({ok, order, amount}) */
  async order(pl){
    const B = window.KDBuild, it = B.item();
    const customer = {name:pl.name, phone:pl.phone, address:{street:pl.street, zip:pl.zip, city:pl.city, country:pl.country}};
    const p = KDA.profile || {}, a = p.address || {};
    if(!a.street || !p.phone) KDA.saveProfile({name:p.name || pl.name, phone:p.phone || pl.phone, address:a.street ? a : customer.address}).catch(() => {});
    const desc = pl.comment ? it.note + "\n— " + pl.comment : it.note;
    const r = await KDA.call("placeOrder", {lang:KD.lang, cert:sel, customer,
      items:[Object.assign({}, it.payload, {kind:it.kind, qty:pl.qty || 1, wood:it.wood, title:it.title, desc})]});
    sel = ""; refresh();
    return {ok:true, order:r.order, amount:r.total};
  }
};
})();
