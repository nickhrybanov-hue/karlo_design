/* Karlo_design — «Найти деталь»: type the number of a part and it lights up on the cutting sheets, the rest goes pale (owner, Dec 28 2026: «ввожу номер детальки 89,
   а она в макете должна подсвечиваться»). Works on any sheet picture whose parts are <g data-no="89"> (kd-sheet.js preview, box.js plan); data-s = the sheet, if one picture holds several.
   KDPartFind.bar({root:() => element with the pictures, lang, near:the bar stands beside the pictures, the page need not move}) → the bar; call bar.kdDraw() after the pictures were drawn anew: the found part stays lit. */
(root => {
"use strict";
const TX = {
  ru:{l:"Найти деталь по номеру", p:"89", x:"Очистить", one:"Деталь {n}: лист {s}", many:"Деталь {n}: {c} шт., лист {s}", sm:"листы {s}", no:"Детали {n} нет. Номера от {a} до {b}"},
  uk:{l:"Знайти деталь за номером", p:"89", x:"Очистити", one:"Деталь {n}: аркуш {s}", many:"Деталь {n}: {c} шт., аркуш {s}", sm:"аркуші {s}", no:"Деталі {n} немає. Номери від {a} до {b}"},
  en:{l:"Find a part by its number", p:"89", x:"Clear", one:"Part {n}: sheet {s}", many:"Part {n}: {c} pcs, sheet {s}", sm:"sheets {s}", no:"There is no part {n}. Numbers go from {a} to {b}"},
  fi:{l:"Etsi osa numerolla", p:"89", x:"Tyhjennä", one:"Osa {n}: levy {s}", many:"Osa {n}: {c} kpl, levy {s}", sm:"levyt {s}", no:"Osaa {n} ei ole. Numerot {a}–{b}"}
};
const NS = "http://www.w3.org/2000/svg";
function bar(o){
  const e = document.createElement("div"); e.className = "kd-find"; let tm = 0;
  e.innerHTML = '<label><b></b><span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg><input type="text" inputmode="numeric" autocomplete="off" maxlength="6" enterkeyhint="search"><button type="button" hidden>×</button></span></label><p role="status" aria-live="polite"></p>';
  const ip = e.querySelector("input"), x = e.querySelector("button"), msg = e.querySelector("p");
  /* the ring round the found part: a small part is seen at once too */
  const ring = g => { const s = g.ownerSVGElement, m = s.getScreenCTM(), b = g.getBoundingClientRect(); if(!m || !b.width) return; const k = 1 / m.a, w = b.width * k, h = b.height * k, V = s.viewBox.baseVal, p = 4, c = document.createElementNS(NS, "rect");
    const q = Math.max(0, V.height * .07 - Math.max(w, h)) / 2 + p; [["class", "kdf-ring"], ["x", (b.left - m.e) * k - q], ["y", (b.top - m.f) * k - q], ["width", w + 2 * q], ["height", h + 2 * q], ["rx", Math.min(8, q + 2)]].forEach(([a, v]) => c.setAttribute(a, v)); s.appendChild(c); };
  e.kdDraw = go => {
    const T = TX[o.lang || (root.KD && KD.lang)] || TX.en, r = o.root(), n = parseInt(ip.value.replace(/\D/g, ""), 10);
    e.querySelector("b").textContent = T.l; ip.placeholder = T.p; x.setAttribute("aria-label", T.x); x.hidden = !ip.value; msg.textContent = ""; e.classList.remove("no"); if(!r) return;
    r.querySelectorAll(".kdf-ring").forEach(q => q.remove()); r.querySelectorAll(".kdf-on").forEach(q => q.classList.remove("kdf-on")); r.classList.remove("kdf-has"); if(!n) return;
    const all = [...r.querySelectorAll("g[data-no]")], hit = all.filter(g => +g.dataset.no === n), S = [...r.querySelectorAll("svg")], N = all.map(g => +g.dataset.no); if(!all.length) return;
    if(!hit.length){ e.classList.add("no"); msg.textContent = T.no.replace("{n}", n).replace("{a}", Math.min(...N)).replace("{b}", Math.max(...N)); return; }
    r.classList.add("kdf-has"); hit.forEach(g => { g.classList.add("kdf-on"); ring(g); });
    const sh = [...new Set(hit.map(g => +g.dataset.s || S.indexOf(g.ownerSVGElement) + 1))];
    let t = hit.length > 1 ? T.many : T.one; if(sh.length > 1) t = t.replace(/[^ ]+ \{s\}/, T.sm); msg.textContent = t.replace("{n}", n).replace("{c}", hit.length).replace("{s}", sh.join(", "));
    if(!go) return; const to = b => hit[0].scrollIntoView({block:o.near ? "nearest" : "center", inline:"center", behavior:b}); to(root.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth");
    /* pictures that load on the way make the page longer and the smooth way ends short: look once more, unless the person scrolls */
    clearTimeout(tm); const stop = () => clearTimeout(tm); ["wheel", "touchmove"].forEach(k => addEventListener(k, stop, {once:true, passive:true}));
    tm = setTimeout(() => { const q = hit[0].getBoundingClientRect(), w = r.getBoundingClientRect(); if(hit[0].isConnected && (q.bottom < 90 || q.top > innerHeight - 20 || q.right < w.left + 10 || q.left > w.right - 10)) to("auto"); }, 900);
  };
  /* lights at once; the page moves to the part after a short stop, so «8» on the way to «89» does not pull it about */
  ip.addEventListener("input", () => { clearTimeout(tm); e.kdDraw(); tm = setTimeout(() => e.kdDraw(true), 700); });
  ip.addEventListener("keydown", v => { if(v.key === "Enter"){ v.preventDefault(); clearTimeout(tm); e.kdDraw(true); ip.blur(); } });
  x.addEventListener("click", () => { clearTimeout(tm); ip.value = ""; e.kdDraw(); ip.focus({preventScroll:true}); });
  ["input", "change", "keydown"].forEach(k => e.addEventListener(k, v => v.stopPropagation()));   /* the search is not a setting of the work */
  e.kdDraw(); return e;
}
if(root.document && document.head){ const st = document.createElement("style"); st.textContent = `.kd-find{position:sticky;top:var(--kdf-top,0px);z-index:1;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:flex-end;margin:0 0 12px;padding:10px 12px;border-radius:16px;border:1px solid rgba(217,164,65,.35);background:#1b130d}
.kd-find[hidden]{display:none}.kd-find label{display:grid;gap:5px;margin:0}.kd-find b{font:600 12px/1.3 var(--fb);color:var(--gold);letter-spacing:0;text-transform:none}.kd-find span{position:relative;display:block;width:170px}
.kd-find svg{position:absolute;left:12px;top:12px;width:22px;height:22px;fill:none;stroke:var(--gold);stroke-width:2;stroke-linecap:round;pointer-events:none}
.kd-find input{width:100%!important;min-height:46px;box-sizing:border-box;padding:0 46px 0 44px!important;border-radius:14px;border:1px solid var(--line2);background:rgba(0,0,0,.35);color:var(--ww);font:700 18px/1 var(--fb)!important;letter-spacing:0}.kd-find input::placeholder{color:rgba(255,255,255,.3)}
.kd-find button{position:absolute;right:1px;top:1px;width:44px;height:44px;border:0;background:none;color:var(--ww);font:400 24px/1 var(--fb);cursor:pointer}.kd-find button[hidden]{display:none}
.kd-find p{flex:1 1 150px;margin:0;min-height:46px;display:flex;align-items:center;font:600 15px/1.35 var(--fb);color:var(--ww)}.kd-find.no p{color:#ffb59e}
.kp .kd-find{top:calc(var(--hdr,70px) + 8px)}.dk-ctrl>.kd-find,.bx-ctrl>.kd-find{position:static;margin:0 0 12px}@media(max-width:959px){.dk-ctrl>.kd-find{margin-top:12px}.bx-ctrl>.kd-find{margin-top:52px}}
.kdf-has g[data-no]{opacity:.3}.kdf-has g.kdf-on{opacity:1}.kdf-on>path:first-child,.kdf-on>g:first-child>path:first-child{fill:#ffb300!important;stroke:#c62828!important;stroke-width:1.2!important}.kdf-ring{fill:none;stroke:#e02020;stroke-width:2;pointer-events:none}
@media (prefers-reduced-motion:no-preference){.kdf-ring{animation:kdfR 1s ease-in-out infinite alternate}@keyframes kdfR{to{stroke-opacity:.35}}}
@media (max-width:620px){.kd-find{padding:8px 10px}.kd-find span{width:150px}.kd-find p{flex-basis:120px;font-size:14px}}`; document.head.appendChild(st); }
root.KDPartFind = {bar};
})(window);
