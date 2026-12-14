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
  n.textContent = ok ? "Лаборатория Карло: здесь весь поиск с ИИ для проверки и экспериментов. Ученики видят только домик, коробочку и машинку."
    : window.KDC && KDC.user ? "Лаборатория только для мастера. Этот аккаунт — не мастер: выйдите и войдите аккаунтом мастера."
    : "Лаборатория Карло — только для мастера. Войдите аккаунтом мастера.";
}
document.addEventListener("kdc:change", gate);
document.addEventListener("DOMContentLoaded", () => { gate(); if(window.KDC && KDC.ready) KDC.ready.then(gate); });
})();
