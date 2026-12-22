/* Karlo_design — «Лаборатория Карло» (lab.html): the full studio with the AI design search, for the master only.
   Until the master's account is signed in (KDC.admin), everything under the sign-in card is hidden and a note says so.
   The page is a copy of studio.html; this file only gates it (the AI server keeps its own daily limits). */
(() => {
"use strict";
const st = document.createElement("style");
st.textContent = "html.lab-lock #me~section{display:none!important}.lab-note{margin:14px 0 0;padding:12px 16px;border:1px solid rgba(217,164,65,.4);border-radius:14px;color:#f5e2b0;font-size:14.5px;line-height:1.5;max-width:640px}";
document.head.appendChild(st);
document.documentElement.classList.add("lab-lock");
function gate(){
  const ok = !!(window.KDC && KDC.user && KDC.admin);
  document.documentElement.classList.toggle("lab-lock", !ok);
  let n = document.getElementById("labNote");
  if(!n){ const top = document.querySelector("#top .wrap"); if(!top) return; n = document.createElement("p"); n.id = "labNote"; n.className = "lab-note"; n.setAttribute("role", "status"); top.appendChild(n); }
  n.textContent = ok ? "Лаборатория Карло: здесь весь поиск с ИИ для проверки и экспериментов. Что видят ученики, решаете вы: под 3D-моделью есть кнопка «Добавить в мастерскую детей»."
    : window.KDC && KDC.user ? "Лаборатория только для мастера. Этот аккаунт — не мастер: выйдите и войдите аккаунтом мастера."
    : "Лаборатория Карло — только для мастера. Войдите аккаунтом мастера.";
}
document.addEventListener("kdc:change", gate);
/* inside the master's cabinet (master.html): tell the page our height; scrolling moves the cabinet page */
if(document.documentElement.classList.contains("embed")){
  const send = () => { const m = document.querySelector("main"); parent.postMessage({kd:"lab-h", h:Math.ceil(m ? m.getBoundingClientRect().height : document.body.scrollHeight)}, location.origin); };
  addEventListener("load", send); setInterval(send, 700);
  document.addEventListener("DOMContentLoaded", () => { const m = document.querySelector("main"); if(m && window.ResizeObserver) new ResizeObserver(send).observe(m); send(); });
  const own = window.scrollTo.bind(window);
  window.scrollTo = function(o, y){
    try{ const f = frameElement; if(!f) return own(o, y);
      const top = typeof o === "object" && o ? (+o.top || 0) : (+y || 0), hd = parent.document.querySelector(".hdr");
      parent.scrollTo({top:Math.max(0, f.getBoundingClientRect().top + parent.scrollY + top - (hd ? hd.offsetHeight : 0)), behavior:(o && o.behavior) || "auto"});
    }catch(e){ own(o, y); }
  };
}
document.addEventListener("DOMContentLoaded", () => { gate(); if(window.KDC && KDC.ready) KDC.ready.then(gate); });
})();
