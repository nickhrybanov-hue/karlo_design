/* The picture stays, the settings slide in under it (owner, Dec 24 2026: «3D-модель не пряталась вверх, она была на месте, а за это окошко
   заезжали вот эти функции и выезжали»). Used by kd-dock.js (all kits) and box.html. The page itself scrolls: position:sticky does the work.
   Inside a frame that is as tall as its content (the lab in «Карло админ», the box in «My workshop») nothing sticks,
   there the picture and the tabs are moved along with the scrolling of the outer page.
   Also: while a person is at the settings on a phone, the site's header, the floating menu and Karlo step aside (html.ks-top / html.ks-on).
   KDStick({stage, tabs, ctrl, off}) — elements or functions; off() = true: do nothing (the editor is open). → {update, toPanel(panel)} */
(function(){
"use strict";
const css = `@media(max-width:959px){.ks-top .hdr{transform:translateY(calc(-100% - var(--tmh,0px)))!important}.ks-top .ka-side{visibility:hidden!important}
.ks-on .wdock,.ks-on .kai-l{opacity:0!important;pointer-events:none!important;visibility:hidden!important}}`;
const host = (() => { try{ return window.top !== window.self && window.frameElement ? window.frameElement : null; }catch(e){ return null; } })();
const W = host ? host.ownerDocument.defaultView : window, R = document.documentElement, HR = W.document.documentElement;
[document, W.document].forEach(d => { if(d.getElementById("ksCss")) return; const s = d.createElement("style"); s.id = "ksCss"; s.textContent = css; d.head.append(s); });
/* the height of the real window: inside a tall frame «vh» is the height of the frame. Not on every move of the browser's bars: the picture must not jump */
let ww = 0; function vh(){ if(ww === W.innerWidth) return; ww = W.innerWidth; if(host) R.style.setProperty("--ksvh", W.innerHeight / 100 + "px"); }
vh();
const el = x => typeof x === "function" ? x() : x;
window.KDStick = o => {
  let y = 0, raf = 0, mine = false;
  const small = () => W.innerWidth < 960, flat = () => innerWidth >= 600 && W.innerHeight <= 500;   /* small: the outer page has the phone look; one: the builder is one column (its own width) */
  const one = () => innerWidth < 960;
  const bar = () => { const b = W.document.querySelector(".tm-bar"); return b ? b.offsetHeight : 0; };
  const line = () => bar() + (small() ? 0 : ((W.document.querySelector(".hdr") || {}).offsetHeight || 0) + 24);
  function update(){
    raf = 0; vh(); const s = el(o.stage), t = el(o.tabs), c = el(o.ctrl); if(!s || !c) return;
    const idle = (o.off && o.off()) || !c.getClientRects().length || !s.getClientRects().length, f = host ? host.getBoundingClientRect().top : 0;
    if(idle){ if(y){ y = 0; s.style.transform = ""; if(t) t.style.transform = ""; } if(mine){ mine = false; HR.classList.remove("ks-top", "ks-on"); } return; }   /* another builder on the page may be at work */
    const a = s.getBoundingClientRect(), e = c.getBoundingClientRect(), under = one() && !flat(), L = line(), top = f + a.top - y;
    if(host){
      const room = e.bottom - (a.bottom - y) - (under && t ? t.offsetHeight + 60 : 0), n = Math.round(Math.max(0, Math.min(room, L - top)));
      if(n !== y){ y = n; const v = y ? `translateY(${y}px)` : ""; s.style.transform = v; if(t) t.style.transform = under && y ? `translateY(${y - 2}px)` : ""; }
    }
    const at = small() && top < L + 90 && f + e.bottom > L + a.height + 40;
    const on = at || (small() && f + e.top < W.innerHeight * .8 && f + e.bottom > L + a.height + 40);
    if(on || mine){ mine = on; HR.classList.toggle("ks-top", at); HR.classList.toggle("ks-on", on); }
  }
  const later = () => { if(!raf) raf = requestAnimationFrame(update); };
  /* in a frame at once, without waiting for a picture: less trembling */
  W.addEventListener("scroll", host ? update : later, {passive:true}); W.addEventListener("resize", later); if(host) addEventListener("resize", later);
  if(window.ResizeObserver){ const r = new ResizeObserver(later); [o.stage, o.ctrl].forEach(x => { const e = el(x); if(e) r.observe(e); }); }
  if(host) addEventListener("pagehide", () => { try{ HR.classList.remove("ks-top", "ks-on"); }catch(e){} });
  later();
  /* another group was opened while the page stood far down: its beginning comes right under the tabs */
  function toPanel(p){ const s = el(o.stage), t = el(o.tabs); if(!s || !t || (o.off && o.off())) return; /* where the tabs end once they stick */
    const f = host ? host.getBoundingClientRect().top : 0, d = f + (one() ? p : el(o.ctrl)).getBoundingClientRect().top - line() - (one() ? (flat() ? 0 : s.offsetHeight) + t.offsetHeight : 0);
    if(d < -4) W.scrollBy({top:d - 10, behavior:"auto"}); }
  return {update, toPanel};
};
})();
