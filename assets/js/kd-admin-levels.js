/* Karlo_design — «Карло админ» → «Настройки» → «Изделия и уровни» (owner, Dec 25 2026: «возможность устанавливать, на каком уровне
   доступно изделие… чтоб я мог вручную это всё там выставлять, убирать, ставить»). For every piece: is it in the children's
   workshop (site setting kids:<kind>, the same as the card in the laboratory) and from which level a student may take it
   (level:<kind>, read by kd-levels.js and checked by the core). Every tap is saved at once.
   Later the same day: «чтобы я мог их все скрыть и раскрыть», «только те, которые уже есть в личном кабинете ученика… которые в
   лаборатории, там пусть не отображаются»: the list folds (remembered on the device) and holds only what the children have. A piece
   hidden here just now keeps its row until the list is folded or the page is left, so that a slip can be undone. */
(() => {
"use strict";
/* kinds, order and what is on without a setting: the same as CAN / BASE in kd-kids.js */
const LIST = [["car", "Машинка"], ["moto", "Мотоцикл"], ["bike", "Велосипед"], ["plane", "Самолёт"], ["house", "Домик"], ["box", "Коробка"], ["park", "Аттракционы"], ["tank", "Танк"], ["ship", "Корабль"], ["room", "Комната"],
  ["lamp", "Ночник"], ["tree", "Ёлка"], ["dino", "Динозавр"], ["stadium", "Стадион"], ["loco", "Паровоз"], ["cryptex", "Криптекс"], ["vinci", "Тележка Леонардо"], ["beat", "Барабан-автомат"], ["flyer", "Летающая машина"], ["track", "Гусеница"], ["blaster", "Резинкострелы"]], BASE = ["car", "moto", "bike", "plane", "house", "park", "box"];
const get = k => window.KD && KD.site ? KD.site.get(k) : null;
const on = k => { const v = k === "box" ? null : get("kids:" + k); return v ? !!v.on : BASE.includes(k); };
const FOLD = "kd_ka_levels";
let sec = null, busy = "", note = {}, open = false, kept = new Set();
try{ open = localStorage.getItem(FOLD) === "1"; }catch(e){}
const shown = () => LIST.filter(([k]) => on(k) || kept.has(k));
function fold(){
  const n = LIST.filter(([k]) => on(k)).length, b = sec.querySelector(".kl2-f");
  b.setAttribute("aria-expanded", open); b.querySelector("span").textContent = open ? "Скрыть список" : `Показать список (${n})`;
  sec.querySelector("#kl2List").hidden = !open;
}
const css = document.createElement("style");
css.textContent = `.ka-lvb{grid-column:1/-1}.kl2{display:grid;grid-template-columns:1fr;margin:0;padding:0;list-style:none}
.kl2-f{min-height:44px;margin:6px 0 12px}#kl2List[hidden]{display:none}
.kl2 li{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:8px 14px;align-items:center;padding:12px 0;border-top:1px solid var(--line2)}
.kl2 img{width:64px;height:48px;object-fit:cover;border-radius:10px;background:#eadcc0}.kl2 b{font:600 16px/1.25 var(--fb);color:var(--ww)}
.kl2 .off img,.kl2 .off .kl2-l{opacity:.45}
.kl2 button{min-height:44px;font:600 14px/1 var(--fb);cursor:pointer;color:var(--ww);background:rgba(255,255,255,.03);border:1px solid var(--line2);border-radius:999px;transition:background .2s,border-color .2s}
.kl2 button:focus-visible{outline:2px solid var(--gold);outline-offset:2px}.kl2 button:disabled{cursor:default}
.kl2 .kl2-s{padding:0 16px;min-width:118px}.kl2 .kl2-s[aria-pressed=true]{border-color:rgba(92,196,122,.6);color:#9be3b0;background:rgba(92,196,122,.1)}
.kl2-l{grid-column:1/-1;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.kl2-l>span{font-size:13px;color:var(--mut);margin-right:4px}.kl2-l button{width:44px;padding:0}
.kl2-l button[aria-pressed=true]{background:var(--gold);border-color:var(--gold);color:#1a120a}.kl2 small{grid-column:1/-1;font-size:13px;color:#f5e2b0}.kl2 small:empty{display:none}
@media (max-width:560px){.kl2-l>span{flex:1 1 100%}}
@media (min-width:1200px){.kl2{grid-template-columns:1fr 1fr;column-gap:36px}}`;
document.head.appendChild(css);
const cfg = () => window.KD_STUDENT_CFG || {levels:[]};
function draw(){
  if(!sec) return; fold();
  const f = document.activeElement, back = f && sec.contains(f) ? f.dataset.k + "|" + f.dataset.v : "";
  sec.querySelector("ul").innerHTML = shown().map(([k, n]) => { const y = on(k), lv = window.KDLevel ? KDLevel.need(k) : 1, dis = busy ? " disabled" : "";
    return `<li class="${y ? "" : "off"}"><img src="assets/img/${k === "box" ? "st-box.webp" : "kits/" + k + "-s.webp"}" alt="" width="64" height="48" loading="lazy"><b>${n}</b>
      ${k === "box" ? "<span></span>" : `<button type="button" class="kl2-s" data-k="${k}" data-v="on" aria-pressed="${y}" aria-label="${n}: ${y ? "есть у детей, убрать" : "нет у детей, добавить"}"${dis}>${y ? "✓ У детей" : "Скрыто"}</button>`}
      <div class="kl2-l" role="group" aria-label="${n}: с какого уровня"><span>С уровня</span>${cfg().levels.map((L, i) => `<button type="button" data-k="${k}" data-v="${i + 1}" aria-pressed="${lv === i + 1}"${dis}>${i + 1}</button>`).join("")}</div>
      <small role="status">${note[k] || ""}</small></li>`; }).join("");
  if(back && !busy){ const [k, v] = back.split("|"), b = sec.querySelector(`[data-k="${k}"][data-v="${v}"]`); if(b) b.focus({preventScroll:true}); }
}
async function tap(e){
  const b = e.target.closest("button[data-k]"); if(!b || busy) return;
  const k = b.dataset.k, sw = b.dataset.v === "on", key = (sw ? "kids:" : "level:") + k, was = get(key) ?? null;
  const v = sw ? {on:!on(k), p:(was || {}).p || null} : +b.dataset.v;
  if(!sw && KDLevel.need(k) === v) return;
  const focus = [k, b.dataset.v]; if(sw && !v.on) kept.add(k);
  busy = k; note = {[k]:"Сохраняю…"}; draw();
  try{
    await KDC.site.set([{k:key, v}]); KD.site.preview(key, v);
    try{ localStorage.setItem("kd_site_v1", JSON.stringify({at:Date.now(), site:KD.site.all})); }catch(x){}
    note[k] = sw ? (v.on ? "Сохранено: дети видят это изделие." : "Убрано у детей, сделанные работы остались. Вернуть можно здесь или позже в «Лаборатории».") : v === 1 ? "Сохранено: доступно всем сразу." : `Сохранено: заказать можно с${v === 2 ? "о" : ""} ${v} уровня.`;
  }catch(x){ note[k] = /auth|admin|forbidden/.test((x && (x.code || x.message)) || "") ? "Не сохранилось: войдите аккаунтом мастера." : "Не сохранилось: сервер не отвечает. Попробуйте через минуту."; }
  busy = ""; draw();
  const nb = sec.querySelector(`[data-k="${focus[0]}"][data-v="${focus[1]}"]`); if(nb) nb.focus({preventScroll:true});
}
window.KDAdminLevels = {mount(box){
  const host = box.querySelector(".ka-blks"); if(!host || sec) return;
  sec = document.createElement("section"); sec.className = "ka-blk ka-lvb"; sec.id = "kaLevels";
  let sum = 0; const stars = cfg().levels.map((L, i) => { const s = sum; sum += L.stars; return i ? `${i + 1} — ${s}★` : ""; }).filter(Boolean).join(", ");
  sec.innerHTML = `<header><span class="ka-ico" aria-hidden="true">🧩</span><div><h3>Изделия и уровни</h3><p>Что есть у детей и с какого уровня это можно добавить в работы. Смотреть и настраивать изделие ученик может раньше. Вам доступно всё. Сохраняется сразу после нажатия. Звёзд до уровня: ${stars}. Новое изделие появится здесь, когда вы добавите его детям в «Лаборатории».</p></div></header>
    <button type="button" class="btn kl2-f" aria-controls="kl2List"><span></span></button><div id="kl2List"><ul class="kl2"></ul></div>`;
  sec.querySelector(".kl2-f").addEventListener("click", () => { open = !open; if(!open){ kept.clear(); note = {}; } try{ localStorage.setItem(FOLD, open ? "1" : "0"); }catch(e){} draw(); });
  host.prepend(sec); sec.addEventListener("click", tap); draw();
}};
document.addEventListener("kd:site", () => { if(!busy) draw(); });
})();
