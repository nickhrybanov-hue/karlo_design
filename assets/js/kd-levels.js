/* Karlo_design — from which level a student may take a piece (owner, Dec 25 2026: «Танк можно заказать, когда ученик на 5 уровне…
   Аттракцион на 3 уровне», «возможность устанавливать, на каком уровне доступно изделие… в Карла админ»).
   Everyone may look, turn and set the piece up; «Add to my works» opens at the level. The master is never held.
   The level of a kind: the site setting level:<kind> (Karlo Core, set in «Карло админ» → «Настройки»), else KD_STUDENT_CFG.need,
   else 1. The core checks the same rule when a work is saved (core/app.mjs needLevel) — this file only shows it. */
(() => {
"use strict";
const CFG = window.KD_STUDENT_CFG || {levels:[]}, MAX = CFG.levels.length || 5;
const TX = {
  en:{at:"From level {n}", why:"«{k}» can be added to your works from level {n}. You are on level {c}, stars still to collect: {s}. You can already look at it and set it up."},
  fi:{at:"Tasolta {n}", why:"«{k}» voidaan lisätä omiin töihin tasolta {n} alkaen. Olet nyt tasolla {c}, tähtiä puuttuu vielä: {s}. Voit jo katsella ja muokata sitä."},
  ru:{at:"С{o} {n} уровня", why:"«{k}» можно добавить в свои работы с{o} {n} уровня. Сейчас у тебя уровень {c}, осталось собрать звёзд: {s}. Смотреть и настраивать можно уже сейчас."},
  uk:{at:"З {n} рівня", why:"«{k}» можна додати до своїх робіт з {n} рівня. Зараз у тебе рівень {c}, залишилося зібрати зірок: {s}. Дивитися й налаштовувати можна вже зараз."}
};
const LOCK = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const base = k => k === "chest" ? "box" : k;
const need = k => { k = base(k); const v = window.KD && KD.site ? KD.site.get("level:" + k) : null, n = Math.round(+(v == null ? (CFG.need || {})[k] : v)) || 1; return Math.max(1, Math.min(MAX, n)); };
const master = () => !!(window.KDC && KDC.user && KDC.admin);
const prog = () => { try{ return window.KDStudent ? KDStudent.progress() : null; }catch(e){ return null; } };
const now = () => { const p = prog(); return p && p.level ? p.level.n : 1; };
const ok = k => master() || now() >= need(k);
const left = k => { const p = prog(); return Math.max(0, CFG.levels.slice(0, need(k) - 1).reduce((a, L) => a + L.stars, 0) - (p ? p.stars : 0)); };
const say = (key, k, name) => ((TX[(window.KD && KD.lang) || "en"] || TX.en)[key]).replace("{k}", name || k).replace("{o}", need(k) === 2 ? "о" : "").replace("{n}", need(k)).replace("{c}", now()).replace("{s}", left(k));
window.KDLevel = {need, now, ok, max:MAX, at:k => say("at", k), why:(k, name) => say("why", k, name),
  badge:k => ok(k) ? "" : `<span class="kd-lk">${LOCK}<span>${say("at", k)}</span></span>`};

const st = document.createElement("style");
st.textContent = ".st-tab,.skm-im{position:relative}.kd-lk{position:absolute;z-index:2;left:8px;top:8px;display:inline-flex;align-items:center;gap:5px;max-width:calc(100% - 16px);padding:5px 10px 5px 8px;border-radius:999px;background:rgba(18,12,7,.88);border:1px solid rgba(217,164,65,.7);color:#f5e2b0;font:600 12.5px/1.15 var(--fb);letter-spacing:0;text-transform:none;white-space:nowrap}.kd-lk svg{flex:none;color:var(--gold)}.skm-add.kd-locked{opacity:.72}";
document.head.appendChild(st);
/* the tabs over the builder */
function tabs(){
  document.querySelectorAll(".st-tabs .st-tab").forEach(b => {
    const k = b.dataset.k || (b.classList.contains("st-tab-go") ? "box" : ""), o = b.querySelector(".kd-lk"), h = k ? window.KDLevel.badge(k) : "";
    if(o && o.outerHTML === h) return;
    if(o) o.remove(); if(h) b.insertAdjacentHTML("beforeend", h);
  });
}
/* kd:student fires at every drawing of the cabinet, kdc:change when somebody signs in, kd:site when the settings come */
const draw = () => { tabs(); document.dispatchEvent(new CustomEvent("kd:level")); };
["kd:student", "kdc:change", "kd:site", "st:model"].forEach(v => document.addEventListener(v, draw));
document.addEventListener("DOMContentLoaded", () => { draw(); if(window.KD && KD.onLang) KD.onLang(draw); });
})();
