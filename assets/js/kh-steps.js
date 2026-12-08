/* Key holder builder: the panel works like the box builder — tabs with icons, one step at a time,
   swipe or «Next» between steps, «1 / 4» counter, the last «Next» leads to the order form. */
(function(){
  "use strict";
  const panesEl = document.getElementById("bxPanes");
  if(!panesEl) return;
  const panes = Array.from(panesEl.querySelectorAll(".bx-pane"));
  const tabsEl = document.querySelector(".bx-tabs");
  const tabs = Array.from(tabsEl.querySelectorAll("[role=tab]"));
  const line = tabsEl.querySelector(".bx-tabline");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let pane = 0;
  panes.forEach((p, i) => { const d = p.querySelector(".bx-dots"); if(d) d.textContent = (i + 1) + " / " + panes.length; });
  function fit(){ const p = panes[pane]; if(p) panesEl.style.height = p.offsetHeight + "px"; }
  function mark(i){
    pane = i;
    tabs.forEach((b, j) => { b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; });
    panes.forEach((p, j) => { p.inert = j !== i; });
    const b = tabs[i];
    if(b && line){ line.style.width = b.offsetWidth + "px"; line.style.transform = `translateX(${b.offsetLeft}px)`; }
    fit();
  }
  function go(i, smooth = true){
    i = Math.max(0, Math.min(panes.length - 1, i));
    panesEl.scrollTo({left: panes[i].offsetLeft - panes[0].offsetLeft, behavior: smooth && !reduce.matches ? "smooth" : "auto"});
    mark(i);
    const tb = tabsEl.getBoundingClientRect(), top = panesEl.getBoundingClientRect().top;
    if(top < tb.bottom - 1 || top > innerHeight * .8) window.scrollBy({top: top - tb.bottom - 8, behavior: "smooth"});
  }
  tabs.forEach((b, i) => b.addEventListener("click", () => go(i)));
  tabsEl.addEventListener("keydown", e => {
    const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if(!d) return;
    e.preventDefault(); go(pane + d); tabs[pane].focus();
  });
  let st = 0;
  panesEl.addEventListener("scroll", () => { clearTimeout(st); st = setTimeout(() => {
    const i = Math.round(panesEl.scrollLeft / panesEl.clientWidth); if(i !== pane) mark(i); }, 80); }, {passive: true});
  panesEl.addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if(!b) return;
    if(+b.dataset.go > 0 && pane === panes.length - 1){ const o = document.getElementById("order"); if(o) o.scrollIntoView({behavior: "smooth"}); return; }
    go(pane + +b.dataset.go);
  });
  if("ResizeObserver" in window){
    new ResizeObserver(fit).observe(panesEl);
    panes.forEach(p => new ResizeObserver(() => { if(p === panes[pane]) fit(); }).observe(p));
  }
  addEventListener("resize", () => { panesEl.scrollLeft = panes[pane].offsetLeft - panes[0].offsetLeft; mark(pane); });
  addEventListener("load", () => mark(pane));
  mark(0);
})();
