/* Karlo_design — the knob of Karlo's 3D gallery (about.html) as a living neural net.
   Neurons drift all the time, link to their neighbours with glowing threads, and signals run along the threads:
   a neuron that receives one flashes and sometimes passes it on. Turning the knob fires a burst from the centre.
   The canvas sits inside the knob's rotor, so the whole net turns with the hand. */
(() => {
"use strict";
document.querySelectorAll(".kg-neuro .knob-rotor").forEach(rotor => {
  const cv = document.createElement("canvas"); cv.className = "knob-net"; cv.setAttribute("aria-hidden", "true");
  rotor.prepend(cv);
  const g = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const knob = rotor.closest(".knob");
  let W = 0, R = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = rotor.clientWidth; R = W / 2; cv.width = Math.round(W * dpr); cv.height = Math.round(W * dpr); };
  size(); new ResizeObserver(size).observe(rotor);

  /* neurons: a home spot in the disc and a slow wander round it (two sines each, their own speed and phase) */
  const N = 40, rnd = Math.random, GOLD = [255, 205, 130], BLUE = [130, 215, 255];
  const nodes = Array.from({length:N}, (_, i) => {
    const a = rnd() * Math.PI * 2, r = i === 0 ? 0 : Math.sqrt(.02 + rnd() * .98) * .9;
    return {hx:Math.cos(a) * r, hy:Math.sin(a) * r, ax:.05 + rnd() * .08, ay:.05 + rnd() * .08, fx:.15 + rnd() * .35, fy:.15 + rnd() * .35,
      px:rnd() * 6.3, py:rnd() * 6.3, x:0, y:0, glow:0, c:rnd() < .3 ? BLUE : GOLD, sz:.6 + rnd() * .7};
  });
  nodes[0].sz = 1.6; nodes[0].c = GOLD;
  const pulses = [];
  const LINK = .42;                       /* threads between neurons closer than this (in radii) */
  const near = i => nodes.map((n, j) => j).filter(j => j !== i && Math.hypot(nodes[j].x - nodes[i].x, nodes[j].y - nodes[i].y) < LINK);
  function fire(i, depth){
    nodes[i].glow = 1;
    const nb = near(i); if(!nb.length) return;
    const k = depth > 0 ? Math.min(nb.length, 1 + (rnd() < .5)) : 1;
    for(let q = 0; q < k; q++) pulses.push({a:i, b:nb[Math.floor(rnd() * nb.length)], t:0, v:.9 + rnd() * .9, d:depth});
  }
  /* turning the knob: a burst from the centre that spreads through the net */
  let burst = 0;
  if(knob) new MutationObserver(() => { fire(0, 3); burst = 1; }).observe(knob, {attributes:true, attributeFilter:["aria-valuenow"]});

  let last = performance.now(), live = true, raf = 0, idle = 0;
  function step(now){
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    nodes.forEach(n => { n.x = n.hx + Math.sin(t * n.fx + n.px) * n.ax; n.y = n.hy + Math.cos(t * n.fy + n.py) * n.ay; n.glow = Math.max(0, n.glow - dt * 1.4); });
    idle -= dt; if(idle <= 0){ fire(Math.floor(rnd() * N), 1); idle = .25 + rnd() * .6; }   /* the net is never quiet */
    burst = Math.max(0, burst - dt * 1.6);
    draw(dt);
    if(live && !calm) raf = requestAnimationFrame(step);
  }
  function draw(dt){
    const s = R * dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(s, 0, 0, s, s, s);   /* unit disc: centre 0,0, radius 1 */
    g.save(); g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.clip();
    /* deep background with a soft inner light */
    const bg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    bg.addColorStop(0, `rgba(48,36,22,${.95})`); bg.addColorStop(.6, "rgba(18,14,10,1)"); bg.addColorStop(1, "rgba(6,5,4,1)");
    g.fillStyle = bg; g.fillRect(-1, -1, 2, 2);
    g.globalCompositeOperation = "lighter";
    /* threads */
    for(let i = 0; i < N; i++) for(let j = i + 1; j < N; j++){
      const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y); if(d > LINK) continue;
      const k = (1 - d / LINK), lit = Math.max(a.glow, b.glow);
      g.strokeStyle = `rgba(${a.c[0]},${a.c[1]},${a.c[2]},${(.08 + k * .22 + lit * .35).toFixed(3)})`;
      g.lineWidth = (.006 + k * .008) * (1 + lit);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    /* signals running along the threads */
    for(let i = pulses.length - 1; i >= 0; i--){
      const p = pulses[i]; p.t += dt * p.v * 1.6;
      const a = nodes[p.a], b = nodes[p.b];
      if(p.t >= 1){ pulses.splice(i, 1); nodes[p.b].glow = 1; if(p.d > 0 && rnd() < .7) fire(p.b, p.d - 1); continue; }
      const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t, c = a.c;
      const gr = g.createRadialGradient(x, y, 0, x, y, .07);
      gr.addColorStop(0, `rgba(255,250,235,.95)`); gr.addColorStop(.3, `rgba(${c[0]},${c[1]},${c[2]},.6)`); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, .07, 0, Math.PI * 2); g.fill();
    }
    if(pulses.length > 80) pulses.splice(0, pulses.length - 80);
    /* neurons: a halo and a bright core, brighter when they fire */
    nodes.forEach(n => {
      const r = (.035 + n.glow * .07) * n.sz, c = n.c;
      const gr = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 2.6);
      gr.addColorStop(0, `rgba(255,248,230,${(.55 + n.glow * .45).toFixed(3)})`); gr.addColorStop(.25, `rgba(${c[0]},${c[1]},${c[2]},${(.45 + n.glow * .4).toFixed(3)})`); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(n.x, n.y, r * 2.6, 0, Math.PI * 2); g.fill();
    });
    if(burst > 0){ const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, `rgba(255,220,160,${(burst * .35).toFixed(3)})`); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); }
    g.globalCompositeOperation = "source-over";
    /* glass: a soft highlight and a dark rim */
    const gl = g.createRadialGradient(-.35, -.45, 0, -.35, -.45, .9);
    gl.addColorStop(0, "rgba(255,245,225,.16)"); gl.addColorStop(1, "rgba(255,245,225,0)"); g.fillStyle = gl; g.fillRect(-1, -1, 2, 2);
    const rim = g.createRadialGradient(0, 0, .72, 0, 0, 1); rim.addColorStop(0, "rgba(0,0,0,0)"); rim.addColorStop(1, "rgba(0,0,0,.55)"); g.fillStyle = rim; g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  /* only while it can be seen */
  new IntersectionObserver(es => { live = es[0].isIntersecting; if(live && !raf && !calm){ last = performance.now(); raf = requestAnimationFrame(step); } }).observe(rotor);
  step(performance.now());
});
})();
