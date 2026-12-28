/* «Мастерская детей»: which builders the children have (owner, Dec 22 2026: «добавь функцию лично для моего кабинета: добавить в
   мастерскую детей… и это изделие автоматически переходит в мастерскую»). One site setting per builder in Karlo Core, written only by
   the master (the core checks): kids:<kind> = {on:true|false, p:{the settings the children start with}}.
     lab.html    → a card under the 3D view: add · update the sample · take away
     studio.html → the tabs follow the settings (car, motorcycle, bicycle, airplane, house are there without any setting) */
(() => {
"use strict";
if(!window.KD || !KD.site) return;
const BASE = ["car", "moto", "bike", "plane", "house", "park"], CAN = ["park", "lamp", "car", "moto", "bike", "dino", "plane", "tree", "tank", "ship", "room", "house", "blaster", "track", "stadium", "loco", "cryptex", "vinci", "beat", "flyer"];
const LAB = !!document.querySelector('script[src*="kd-lab.js"]'), key = k => "kids:" + k, get = k => KD.site.get(key(k)) || null;
const on = k => { const v = get(k); return v ? !!v.on : BASE.includes(k); };
const $ = s => document.querySelector(s);
window.KDKids = {on, can:k => CAN.includes(k), start:k => (get(k) || {}).p || null, list:() => CAN.filter(k => on(k) && window.STM && STM.KINDS[k])};

/* ---------- the children's page ---------- */
if(!LAB){
  /* a sample keeps only what the builder still knows */
  const clean = (k, p) => { const K = STM.KINDS[k], o = STM.fill(k, STM.OLD[k] ? STM.OLD[k](p || {}) : {}); for(const f in p || {}) if(K[f] && (typeof K[f][0] === "number" ? isFinite(+p[f]) : K[f].includes(p[f]))) o[f] = typeof K[f][0] === "number" ? +p[f] : p[f]; o.text = ""; return o; };
  const open = k => { const p = KDKids.start(k); if(p && window.STUDIO) STUDIO.openExact(k, clean(k, p)); };
  KDKids.sample = k => KDKids.start(k) && window.STM ? clean(k, KDKids.start(k)) : null;
  const tabs = $(".st-tabs"), last = tabs && tabs.querySelector(".st-tab-go");
  let seen = "", first1 = true;
  const draw = () => {
    if(!tabs || !window.STM || !window.STUDIO) return; const sig = JSON.stringify(CAN.map(get)); if(sig === seen) return; seen = sig;
    CAN.forEach(k => { let b = tabs.querySelector(`[data-k="${k}"]`); const yes = on(k) && !!STM.KINDS[k];
      if(!yes){ if(b) b.remove(); return; }
      if(b) return;
      b = document.createElement("button"); b.type = "button"; b.className = "st-tab"; b.dataset.k = k; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "stBuilder"); b.setAttribute("aria-selected", "false"); b.tabIndex = -1;
      b.innerHTML = '<b data-i18n="k_' + k + '"></b><small data-i18n="k_' + k + '_d"></small>'; b.children[0].textContent = KD.t("k_" + k); b.children[1].textContent = KD.t("k_" + k + "_d");
      b.addEventListener("click", () => { if(!KDKids.start(k)) STUDIO.openExact(k, STM.defaults(k)); }); tabs.insertBefore(b, last || null); });
    const first = tabs.querySelector(".st-tab[data-k]"); if(first && !tabs.querySelector(`[data-k="${STUDIO.kind}"]`)) first.click();
    const h = (location.hash.match(/make=(\w+)/) || [])[1];
    if(first1){ if(h && tabs.querySelector(`[data-k="${h}"]`) && STUDIO.kind !== h) tabs.querySelector(`[data-k="${h}"]`).click(); else if(tabs.querySelector(`[data-k="${STUDIO.kind}"]`)) open(STUDIO.kind); }
    first1 = false;
    document.dispatchEvent(new CustomEvent("st:model"));   /* pictures on the new tabs (kd-chip-pics.js) */
  };
  if(tabs) tabs.addEventListener("click", e => { const b = e.target.closest(".st-tab[data-k]"); if(b) setTimeout(() => open(b.dataset.k)); });
  document.addEventListener("kd:site", draw); if(document.readyState === "complete") draw(); else addEventListener("load", draw); setTimeout(draw, 400);
  return;
}

/* ---------- the laboratory: the master's card ---------- */
const T = {
  en:{t:"Children's workshop", off:"«{k}» is only here, in the laboratory. The children do not see it yet.", on:"The children have «{k}» in «My workshop».", smp:"They start with your sample.", add:"Add to the children's workshop", upd:"Save these settings as the sample", del:"Take away from the children", wait:"Saving…", added:"Done: «{k}» is in the children's workshop.", upded:"The sample is saved.", gone:"«{k}» is taken away. The works already made stay.", err:"Not saved: the server does not answer. Try again in a minute.", auth:"Sign in with the master's account.", see:"See it as the children do", sure:"Take «{k}» away from the children?"},
  fi:{t:"Lasten työpaja", off:"«{k}» on vain täällä laboratoriossa. Lapset eivät näe sitä vielä.", on:"Lapsilla on «{k}» omassa työpajassa.", smp:"He aloittavat sinun mallistasi.", add:"Lisää lasten työpajaan", upd:"Tallenna nämä asetukset malliksi", del:"Poista lapsilta", wait:"Tallennetaan…", added:"Valmis: «{k}» on lasten työpajassa.", upded:"Malli on tallennettu.", gone:"«{k}» on poistettu. Tehdyt työt säilyvät.", err:"Ei tallennettu: palvelin ei vastaa. Yritä minuutin päästä.", auth:"Kirjaudu mestarin tilillä.", see:"Katso kuten lapset", sure:"Poistetaanko «{k}» lapsilta?"},
  ru:{t:"Мастерская детей", off:"«{k}» пока только здесь, в лаборатории. Дети его не видят.", on:"«{k}» есть у детей в «Моей мастерской».", smp:"Дети начинают с вашего образца.", add:"Добавить в мастерскую детей", upd:"Сохранить эти настройки как образец", del:"Убрать у детей", wait:"Сохраняю…", added:"Готово: «{k}» теперь в мастерской детей.", upded:"Образец сохранён.", gone:"«{k}» убран у детей. Уже сделанные работы остались.", err:"Не сохранилось: сервер не отвечает. Попробуйте через минуту.", auth:"Войдите аккаунтом мастера.", see:"Посмотреть, как у детей", sure:"Убрать «{k}» из мастерской детей?"},
  uk:{t:"Майстерня дітей", off:"«{k}» поки тільки тут, у лабораторії. Діти його не бачать.", on:"«{k}» є в дітей у «Моїй майстерні».", smp:"Діти починають з вашого зразка.", add:"Додати в майстерню дітей", upd:"Зберегти ці налаштування як зразок", del:"Прибрати в дітей", wait:"Зберігаю…", added:"Готово: «{k}» тепер у майстерні дітей.", upded:"Зразок збережено.", gone:"«{k}» прибрано в дітей. Уже зроблені роботи залишилися.", err:"Не збереглося: сервер не відповідає. Спробуйте за хвилину.", auth:"Увійдіть акаунтом майстра.", see:"Подивитися, як у дітей", sure:"Прибрати «{k}» з майстерні дітей?"}};
const tx = (s, k) => ((T[KD.lang] || T.en)[s] || "").replace("{k}", KD.t("k_" + k));
const st = document.createElement("style");
st.textContent = ".kk{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin-top:12px;padding:14px 16px;border:1px solid rgba(217,164,65,.45);border-radius:20px;background:rgba(214,167,74,.07)}.kk[hidden]{display:none}.kk i{font:normal 30px/1 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif}.kk p{flex:1 1 240px;margin:0;font-size:14px;line-height:1.45;color:var(--mut)}.kk p b{display:block;font:400 20px/1.2 var(--fd);color:var(--gold)}.kk div{display:flex;flex-wrap:wrap;gap:8px}.kk .btn{min-height:46px;padding:0 18px;font-size:12.5px}.kk [role=status]{flex:1 1 100%;color:#f5e2b0}.kk [role=status]:empty{display:none}.kk a{color:var(--gold)}.dk-fs .kk{display:none}";
document.head.appendChild(st);
const card = document.createElement("section"); card.className = "kk"; card.id = "kkCard"; card.hidden = true;
card.innerHTML = '<i aria-hidden="true">🧒</i><p></p><div></div><span role="status" aria-live="polite"></span>';
const info = $("#stInfo"); if(!info) return; info.before(card);
let busy = false, msg = "", shown = "";
const master = () => !!(window.KDC && KDC.user && KDC.admin);
function draw(){
  const k = window.STUDIO && STUDIO.kind; card.hidden = !k || !CAN.includes(k) || !master(); if(card.hidden) return;
  if(k !== shown){ shown = k; msg = ""; }
  const yes = on(k), esc = s => s.replace(/[&<>]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;"})[c]);
  card.children[1].innerHTML = "<b>" + esc(tx("t", k)) + "</b>" + esc(tx(yes ? "on" : "off", k) + (yes && KDKids.start(k) ? " " + tx("smp", k) : ""));
  card.children[2].innerHTML = yes ? `<button type="button" class="btn pri" data-a="upd">${esc(tx("upd", k))}</button><button type="button" class="btn" data-a="del">${esc(tx("del", k))}</button>` : `<button type="button" class="btn pri" data-a="add">+ ${esc(tx("add", k))}</button>`;
  card.querySelectorAll("button").forEach(b => { b.disabled = busy; });
  card.children[3].innerHTML = esc(msg) + (yes && msg && !busy ? ` <a href="studio.html#make=${k}" target="_blank" rel="noopener">${esc(tx("see", k))}</a>` : "");
}
card.addEventListener("click", async e => {
  const b = e.target.closest("button[data-a]"); if(!b || busy) return; const k = STUDIO.kind, a = b.dataset.a;
  if(!master()){ msg = tx("auth", k); draw(); return; }
  if(a === "del" && !confirm(tx("sure", k))) return;
  const P = Object.assign({}, STUDIO.params); delete P.text; delete P.lang;
  const v = a === "del" ? {on:false, p:(get(k) || {}).p || null} : {on:true, p:P};
  busy = true; msg = tx("wait", k); draw();
  try{ await KDC.site.set([{k:key(k), v}]); KD.site.preview(key(k), v); try{ localStorage.setItem("kd_site_v1", JSON.stringify({at:Date.now(), site:KD.site.all})); }catch(x){} msg = tx(a === "del" ? "gone" : a === "upd" ? "upded" : "added", k); }
  catch(x){ msg = tx(/auth|admin|permission|forbidden/.test((x && (x.code || x.message)) || "") ? "auth" : "err", k); }
  busy = false; draw();
});
["st:model", "kdc:change", "kd:site"].forEach(v => document.addEventListener(v, () => { if(!busy) draw(); })); KD.onLang(draw); draw();
})();
