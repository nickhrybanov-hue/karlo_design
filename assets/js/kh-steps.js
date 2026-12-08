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

/* builders polish (assets/css/fx-make.css): a short pulse on the option just chosen, numbers that tick
   when they change, slider fill for the key holder ranges, an edge fade on rows that scroll sideways.
   The same block sits in constructor.js, box.js and kh-steps.js; whichever runs first does the work. */
(function(){
  "use strict";
  if(window.KDfx) return; window.KDfx = 1;
  const root = document.getElementById("build"); if(!root) return;
  const mq = matchMedia("(prefers-reduced-motion: reduce)"), still = () => (window.KD && KD.reduce || mq).matches;
  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  root.addEventListener("change", e => {
    const i = e.target; if(!i || i.type !== "radio" || !i.closest(".kc-opt") || still()) return;
    const sel = `input[name="${CSS.escape(i.name)}"][value="${CSS.escape(i.value)}"]`;
    requestAnimationFrame(() => {   /* the list may have been redrawn: find the option again */
      const o = (root.querySelector(sel) || i).closest(".kc-opt"); if(!o) return;
      replay(o, "fx-pick"); clearTimeout(o._fx); o._fx = setTimeout(() => o.classList.remove("fx-pick"), 700);
    });
  });
  /* one change: the number rolls in; many in a row (a slider): it just glows gold until it settles */
  const watch = (el, cls, live) => {
    let prev = el.textContent, last = 0, t = 0;
    new MutationObserver(() => {
      const v = el.textContent; if(v === prev) return; prev = v;
      const now = performance.now(), fast = now - last < 260; last = now;
      if(fast){ if(live) el.classList.add("fx-live"); }
      else if(!still()) replay(el, cls);
      clearTimeout(t); t = setTimeout(() => el.classList.remove("fx-live", cls), 650);
    }).observe(el, {childList:true, characterData:true, subtree:true});
  };
  root.querySelectorAll(".kc-size b, .bx-cnt output").forEach(el => watch(el, "fx-tick", true));
  document.querySelectorAll(".kc-price b").forEach(el => watch(el, "fx-tick", true));
  ["kcSum", "bxSum", "khSum"].forEach(id => { const el = document.getElementById(id); if(el) watch(el, "fx-fade", false); });
  /* key holder sliders: gold up to the thumb, like the box ones */
  const ranges = root.querySelectorAll(".kh-range input[type=range]");
  if(ranges.length){
    const fill = () => ranges.forEach(r => r.style.setProperty("--p", ((r.value - r.min) / ((r.max - r.min) || 1) * 100) + "%"));
    fill(); root.addEventListener("input", fill); root.addEventListener("click", () => requestAnimationFrame(fill));
  }
  /* rows that scroll sideways on a phone fade at the right edge until the end is reached */
  ["kcShapes", "bxPats"].forEach(id => { const sh = document.getElementById(id); if(!sh) return;
    const end = () => sh.classList.toggle("fx-end", sh.scrollLeft + sh.clientWidth >= sh.scrollWidth - 4);
    sh.addEventListener("scroll", end, {passive:true}); addEventListener("resize", end); addEventListener("load", end); end(); });
})();
