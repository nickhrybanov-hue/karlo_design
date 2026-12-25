/* Karlo_design — the children's page loads its 3D only when it is wanted (owner, Dec 22 2026: «на кнопках картинки, а когда нажимает, тогда открывается 3D»).
   KD3D.load() → Promise. Wanted = a tap or a key in the builders, «open» of a saved work. Before that the stage shows a small ready picture.
   Once the builders come near the screen the files are fetched quietly into the browser's cache, so the tap opens at once. */
(() => {
"use strict";
const MOD = JSON.parse(document.getElementById("kd3d").textContent), st = document.getElementById("stStage"); if(!st) return;
let p = null;
const load = () => p || (p = (async () => { st.classList.add("loading");
  try{ await import(new URL(MOD[0], location.href)); }catch(e){ p = null; st.classList.remove("loading"); throw e; }
  for(const m of MOD.slice(1)) import(new URL(m, location.href)).catch(() => 0);
  st.classList.remove("loading"); })());
window.KD3D = {load};
const T = {ru:"Открыть в 3D", uk:"Відкрити в 3D", fi:"Avaa 3D", en:"Open in 3D"}, b = document.createElement("button");
b.type = "button"; b.className = "st-go3"; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/></svg><span></span>'; st.appendChild(b);
const name = () => { b.lastChild.textContent = T[KD.lang] || T.en; }; name(); KD.onLang(name);
const want = e => { if(!e.isTrusted) return;   /* only a person opens the 3D, not a script that presses a tab; looking through the menu (kd-picker.js) does not either, its choice calls load() */ if(e.target.closest("#make,[data-sc-open]") && !e.target.closest(".st-tab-go,.pk")) load().catch(() => 0); };
["click", "input", "keydown"].forEach(k => document.addEventListener(k, want, true));
if(/make=|kit=/.test(location.hash)) load().catch(() => 0);
/* near the screen: the files into the cache, then the other builders' kits in the background */
const near = new IntersectionObserver(es => { if(!es.some(e => e.isIntersecting)) return; near.disconnect();
  if((navigator.connection || {}).saveData) return;
  const go = async () => { for(const u of ["vendor/three.module.min.js", "vendor/OrbitControls.js", "vendor/RoomEnvironment.js"].map(f => "assets/js/" + f).concat(MOD.slice(0, 1))) await fetch(u, {priority:"low"}).then(r => r.arrayBuffer()).catch(() => 0);
    if(window.KDWork) await KDWork.table;
    for(const t of document.querySelectorAll(".st-tab[data-k]")) if(window.STUDIO && STUDIO.kind !== t.dataset.k) await STUDIO.warm(t.dataset.k, window.KDKids && KDKids.sample ? KDKids.sample(t.dataset.k) : null); };
  "requestIdleCallback" in window ? requestIdleCallback(go, {timeout:2500}) : setTimeout(go, 900); }, {rootMargin:"600px"});
near.observe(document.getElementById("make"));
})();
