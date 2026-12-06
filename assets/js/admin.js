/* Karlo_design — admin (admin.html): all players and certificates, orders, CSV for Excel.
   Only for accounts that have a document admins/{uid} (the Firestore rules check it, not this page). */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const RU = {kick:"Karlo · Админка",h1:"Участники <em>и заказы</em>",
  wait:"Загружаем…",need:"Войдите в кабинет под аккаунтом владельца.",go:"Войти",deny:"У этого аккаунта нет доступа к админке.",
  t_people:"Участники",t_orders:"Заказы",game:"Игра",all:"Все игры",from:"С",to:"По",q:"Код или e-mail",csv:"Скачать CSV (Excel)",
  h:["Имя","E-mail","Телефон","Игра","Дата","Место","Код","Скидка","Статус","Заказ",""],
  st_active:"активен",st_used:"использован",st_expired:"истёк",none:"Ничего не найдено.",
  mark:"Отметить использованным",mark_q:"Номер заказа, в котором использован сертификат:",n:"Найдено: {n}",
  oh:["Заказ","Дата","Клиент","Адрес","Состав","Сертификат","Скидка","Итого","Статус"],box:"коробка — цену считаете вы"};
const T = {en:RU, fi:RU, ru:RU, uk:RU};
KD.page(T);
const t = k => KD.t(k), esc = KD.esc;
const STATUSES = ["Ожидает оплаты", "Оплачен", "Новый", "В работе", "Отправлен", "Отменён"];
const eur = v => v === null || v === undefined ? "—" : (Math.round(v * 100) / 100).toFixed(2).replace(".", ",") + " €";
let rows = [], orders = [];
const view = k => $$("[data-v]").forEach(el => { el.hidden = el.dataset.v !== k; });

async function load(){
  const {collection, getDocs, query} = KDA.fs, db = KDA.db();
  const get = async c => (await getDocs(query(collection(db, c)))).docs.map(d => Object.assign({id:d.id}, d.data()));
  const [plays, certs, users, ords] = await Promise.all([get("plays"), get("certs"), get("users"), get("orders")]);
  const U = Object.fromEntries(users.map(u => [u.id, u])), C = Object.fromEntries(certs.map(c => [c.code, c]));
  rows = plays.filter(p => p.status === "done").map(p => {
    const c = p.cert ? C[p.cert] : null, u = U[p.uid] || {};
    return {name:p.name || (c && c.name) || "", email:u.email || (c && c.email) || "", phone:u.phone || (c && c.phone) || "", game:p.game, at:p.at.toMillis(),
      place:p.place, code:p.cert || "", pct:p.pct || 0, status:c ? KDA.state(c) : "", order:c && c.usedOrder || ""};
  });
  /* certificates whose play was anonymised still count */
  certs.filter(c => !rows.some(r => r.code === c.code)).forEach(c => rows.push({name:c.name, email:c.email || "", phone:c.phone || "", game:c.game, at:c.createdAt.toMillis(),
    place:c.place, code:c.code, pct:c.pct, status:KDA.state(c), order:c.usedOrder || ""}));
  rows.sort((a, b) => b.at - a.at);
  orders = ords.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
  const games = [...new Set(rows.map(r => r.game))];
  $("#adGame").innerHTML = `<option value="">${esc(t("all"))}</option>` + games.map(g => `<option value="${esc(g)}">${esc(KDCert.gameName(g, "ru"))}</option>`).join("");
  table(); orderTable();
}
function filtered(){
  const g = $("#adGame").value, q = $("#adQ").value.trim().toLowerCase();
  const f = $("#adFrom").value ? new Date($("#adFrom").value).getTime() : 0, to = $("#adTo").value ? new Date($("#adTo").value).getTime() + 864e5 : Infinity;
  return rows.filter(r => (!g || r.game === g) && r.at >= f && r.at < to && (!q || r.code.toLowerCase().includes(q) || r.email.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)));
}
function table(){
  const list = filtered();
  $("#adN").textContent = t("n").replace("{n}", list.length);
  $("#adPeople tbody").innerHTML = list.length ? list.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td>${esc(r.phone)}</td><td>${esc(KDCert.gameName(r.game, "ru"))}</td>
    <td>${KDCert.date(r.at)}</td><td>${r.place}</td><td><code>${esc(r.code)}</code></td><td>${r.pct ? "−" + r.pct + " %" : "—"}</td>
    <td>${r.status ? `<span class="ad-st st-${r.status}">${esc(t("st_" + r.status))}</span>` : "—"}</td><td>${esc(r.order)}</td>
    <td>${r.status === "active" ? `<button type="button" class="lnk" data-mark="${esc(r.code)}">${esc(t("mark"))}</button>` : ""}</td></tr>`).join("")
    : `<tr><td colspan="11">${esc(t("none"))}</td></tr>`;
}
function orderTable(){
  $("#adOrders tbody").innerHTML = orders.length ? orders.map(o => { const c = o.customer || {}, a = c.address || {};
    return `<tr><td><b>${esc(o.num)}</b></td><td>${KDCert.date(o.createdAt)}</td><td>${esc(c.name)}<br><small>${esc(c.email)}<br>${esc(c.phone)}</small></td>
    <td><small>${esc([a.street, (a.zip || "") + " " + (a.city || ""), a.country].join(", "))}</small></td>
    <td><small>${(o.items || []).map(i => `${esc(i.title || i.kind)} × ${i.qty}${i.sum !== null && i.sum !== undefined ? " · " + eur(i.sum) : ""}`).join("<br>")}</small></td>
    <td>${o.cert ? `<code>${esc(o.cert)}</code>` : "—"}</td><td>${o.pct ? "−" + o.pct + " % (" + eur(o.discount) + ")" : "—"}</td>
    <td>${o.hasBox ? `${eur(o.knownTotal)} + <small>${esc(t("box"))}</small>` : eur(o.total)}</td>
    <td><select data-order="${esc(o.num)}">${STATUSES.map(s => `<option${s === o.status ? " selected" : ""}>${esc(s)}</option>`).join("")}</select></td></tr>`; }).join("")
    : `<tr><td colspan="9">${esc(t("none"))}</td></tr>`;
}
const csvCell = v => { const s = String(v === undefined || v === null ? "" : v); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
$("#adCsv").addEventListener("click", () => {
  const head = t("h").slice(0, 10), list = filtered();
  const lines = [head].concat(list.map(r => [r.name, r.email, r.phone, KDCert.gameName(r.game, "ru"), KDCert.date(r.at), r.place, r.code, r.pct ? r.pct + "%" : "", r.status ? t("st_" + r.status) : "", r.order]));
  const blob = new Blob(["﻿" + lines.map(l => l.map(csvCell).join(";")).join("\r\n")], {type:"text/csv;charset=utf-8"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `karlo-uchastniki-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove();
});
["#adGame", "#adFrom", "#adTo"].forEach(s => $(s).addEventListener("change", table));
$("#adQ").addEventListener("input", table);
$("#adPeople").addEventListener("click", async e => {
  const b = e.target.closest("[data-mark]"); if(!b) return;
  const num = prompt(t("mark_q")); if(num === null) return;
  const {doc, updateDoc, serverTimestamp} = KDA.fs;
  await updateDoc(doc(KDA.db(), "certs", b.dataset.mark), {status:"used", usedOrder:num.trim().slice(0, 20) || "вручную", usedAt:serverTimestamp(), usedBy:"admin"});
  await load();
});
$("#adOrders").addEventListener("change", async e => {
  const s = e.target.closest("[data-order]"); if(!s) return;
  const {doc, updateDoc, serverTimestamp} = KDA.fs;
  await updateDoc(doc(KDA.db(), "orders", s.dataset.order), {status:s.value, statusAt:serverTimestamp()});
});
$$(".acc-tabs [data-tab]").forEach(b => b.addEventListener("click", () => {
  $$(".acc-tabs [data-tab]").forEach(x => x.setAttribute("aria-selected", x === b));
  $$("[data-pane]").forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab; });
}));
document.addEventListener("kda:change", () => {
  if(!KDA.configured || !KDA.user){ view("need"); return; }
  if(!KDA.admin){ view("deny"); return; }
  view("ok"); load().catch(err => { console.warn(err); view("deny"); });
});
})();
