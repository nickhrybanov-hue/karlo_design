/* Karlo_design — the knob of the Media Lab gallery as a camera lens.
   The rotor is a lens barrel: a knurled grip, an engraved ring, an iris of seven blades and coated glass.
   Through the glass you look «at the molecular level»: a diamond-lattice crystal of atoms slowly turns in 3D,
   magnified by the lens (barrel distortion), with depth of field — near atoms sharp, far ones soft.
   Turning the knob clicks the iris shut for a moment, pulls focus and gives the crystal a spin.
   The canvas sits inside the rotor, so the barrel turns with the hand. */
(() => {
"use strict";
document.querySelectorAll(".kg-lens .knob-rotor").forEach(rotor => {
  const cv = document.createElement("canvas"); cv.className = "knob-net"; cv.setAttribute("aria-hidden", "true");
  rotor.prepend(cv);
  const g = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const knob = rotor.closest(".knob");
  let W = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = rotor.clientWidth; cv.width = Math.round(W * dpr); cv.height = Math.round(W * dpr); };
  size(); new ResizeObserver(size).observe(rotor);

  /* the crystal: diamond cubic lattice (fcc + the same shifted by a quarter), cut to a ball */
  const atoms = [], R0 = 1.35;
  for(let x = -2; x <= 2; x++) for(let y = -2; y <= 2; y++) for(let z = -2; z <= 2; z++)
    for(const b of [[0,0,0],[0,.5,.5],[.5,0,.5],[.5,.5,0]]) for(const o of [[0,0,0],[.25,.25,.25]]){
      const p = [x + b[0] + o[0] - .125, y + b[1] + o[1] - .125, z + b[2] + o[2] - .125];
      if(Math.hypot(p[0], p[1], p[2]) < R0) atoms.push({p, k:o[0] ? 1 : 0, glow:0});
    }
  const bonds = [];
  for(let i = 0; i < atoms.length; i++) for(let j = i + 1; j < atoms.length; j++){
    const a = atoms[i].p, b = atoms[j].p; if(Math.abs(Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]) - .433) < .02) bonds.push([i, j]);
  }
  const COL = [[255, 205, 130], [140, 215, 255]];   /* two kinds of atoms: gold and ice blue */

  /* state: slow tumble, a spin kick, the iris and the focus pull */
  let ax = .5, ay = .3, vy = .18, iris = 1, irisT = 1, focus = 0, last = performance.now(), live = true, raf = 0, idle = 0;
  if(knob) new MutationObserver(() => {
    vy += 1.6; irisT = .35; focus = 1;
    atoms[Math.floor(Math.random() * atoms.length)].glow = 1;
    if(calm) draw(0);
  }).observe(knob, {attributes:true, attributeFilter:["aria-valuenow"]});

  function step(now){
    raf = 0;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    ay += vy * dt; ax += .07 * dt; vy += (.18 - vy) * Math.min(1, dt * 1.8);
    iris += (irisT - iris) * Math.min(1, dt * 14); if(Math.abs(iris - irisT) < .02) irisT = 1;
    focus = Math.max(0, focus - dt * 1.3);
    idle -= dt; if(idle <= 0){ atoms[Math.floor(Math.random() * atoms.length)].glow = 1; idle = .4 + Math.random() * .8; }
    atoms.forEach(a => a.glow = Math.max(0, a.glow - dt * 1.1));
    draw(dt);
    if(live && !calm) raf = requestAnimationFrame(step);
  }

  function draw(){
    const s = W / 2 * dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(s, 0, 0, s, s, s);   /* unit disc */
    g.save(); g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.clip();

    /* barrel: dark metal with a knurled grip */
    const metal = g.createRadialGradient(0, 0, .6, 0, 0, 1);
    metal.addColorStop(0, "#1b1711"); metal.addColorStop(.85, "#0d0b08"); metal.addColorStop(1, "#050403");
    g.fillStyle = metal; g.fillRect(-1, -1, 2, 2);
    g.lineWidth = .012;
    for(let i = 0; i < 72; i++){
      const a = i / 72 * Math.PI * 2, c = Math.cos(a), si = Math.sin(a);
      g.strokeStyle = i % 2 ? "rgba(255,230,190,.10)" : "rgba(0,0,0,.6)";
      g.beginPath(); g.moveTo(c * .9, si * .9); g.lineTo(c * .99, si * .99); g.stroke();
    }
    /* engraved ring: lens markings in gold */
    g.strokeStyle = "rgba(214,167,74,.55)"; g.lineWidth = .006;
    g.beginPath(); g.arc(0, 0, .885, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(0, 0, .77, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(240,205,140,.85)"; g.font = "600 .062px Manrope, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    const txt = "KARLO · MEDIA LAB · 35 mm  f/1.4 · ∞ · ";
    for(let i = 0; i < txt.length; i++){
      const a = -Math.PI / 2 + (i - txt.length / 2) * .068;
      g.save(); g.rotate(a + Math.PI / 2); g.fillText(txt[i], 0, -.828); g.restore();
    }

    /* the glass: deep blue-black, the crystal seen through it */
    const GR = .72;
    g.save(); g.beginPath(); g.arc(0, 0, GR, 0, Math.PI * 2); g.clip();
    const glass = g.createRadialGradient(0, 0, 0, 0, 0, GR);
    glass.addColorStop(0, "#14202a"); glass.addColorStop(.7, "#0a0f14"); glass.addColorStop(1, "#030405");
    g.fillStyle = glass; g.fillRect(-1, -1, 2, 2);

    /* rotate and project the atoms; the lens magnifies towards the centre */
    const ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay);
    const zoom = .36 + focus * .05, P = atoms.map(a => {
      let [x, y, z] = a.p;
      const x1 = x * cb + z * sb, z1 = -x * sb + z * cb;
      const y1 = y * ca - z1 * sa, z2 = y * sa + z1 * ca;
      const f = 2.6 / (2.6 + z2), r2 = (x1 * x1 + y1 * y1) * f * f * zoom * zoom;
      const k = f * zoom * (1 + .55 * r2);     /* barrel distortion */
      return {x:x1 * k, y:y1 * k, z:z2, f, a};
    });
    g.globalCompositeOperation = "lighter";
    /* bonds */
    bonds.forEach(([i, j]) => {
      const a = P[i], b = P[j], d = (a.z + b.z) / 2, near = Math.max(0, Math.min(1, (1.4 - d) / 2.8));
      g.strokeStyle = `rgba(180,210,235,${(.05 + near * .22).toFixed(3)})`; g.lineWidth = .006 + near * .006;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    });
    /* atoms, far to near; depth of field: soft halo grows with distance from the focal plane */
    const fp = -.2 + focus * .9;
    P.sort((p, q) => q.z - p.z).forEach(p => {
      const c = COL[p.a.k], near = Math.max(0, Math.min(1, (1.4 - p.z) / 2.8)), blur = Math.min(1, Math.abs(p.z - fp) / 1.3);
      const r = (.028 + near * .03) * p.f, halo = r * (1.6 + blur * 2.4 + p.a.glow * 2), al = (.35 + near * .55) * (1 - blur * .45);
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, halo);
      gr.addColorStop(0, `rgba(255,250,240,${Math.min(1, al + p.a.glow * .5).toFixed(3)})`);
      gr.addColorStop(Math.max(.05, .35 - blur * .25), `rgba(${c[0]},${c[1]},${c[2]},${(al * .7).toFixed(3)})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, halo, 0, Math.PI * 2); g.fill();
    });
    g.globalCompositeOperation = "source-over";

    /* the iris: seven blades leave a heptagon whose size follows `iris` */
    const open = GR * (.42 + .58 * iris), n = 7, tw = (1 - iris) * .9;
    g.fillStyle = "rgba(8,7,6,.94)";
    g.beginPath(); g.arc(0, 0, GR + .01, 0, Math.PI * 2);
    for(let i = n; i >= 0; i--){ const a = i / n * Math.PI * 2 + tw; g.lineTo(Math.cos(a) * open, Math.sin(a) * open); }
    g.fill("evenodd");
    if(iris < .98){
      g.strokeStyle = "rgba(214,167,74,.25)"; g.lineWidth = .005;
      for(let i = 0; i < n; i++){ const a = i / n * Math.PI * 2 + tw, b = a + Math.PI * 2 / n;
        g.beginPath(); g.moveTo(Math.cos(a) * open, Math.sin(a) * open); g.lineTo(Math.cos(b + .5) * GR, Math.sin(b + .5) * GR); g.stroke(); }
    }
    /* coatings: violet and green reflections, a soft white glint */
    g.globalCompositeOperation = "screen";
    [["rgba(160,110,255,.22)", -.3, -.35, .5], ["rgba(90,230,170,.16)", .32, .28, .42], ["rgba(255,190,120,.12)", .1, -.5, .3]].forEach(([c, x, y, r]) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(-1, -1, 2, 2);
    });
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = .03; g.lineCap = "round";
    g.beginPath(); g.arc(0, 0, GR * .82, -2.5, -1.75); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.08)"; g.lineWidth = .012;
    g.beginPath(); g.arc(0, 0, GR * .6, .6, 1.1); g.stroke();
    g.restore();
    /* glass rim */
    const rim = g.createRadialGradient(0, 0, GR - .06, 0, 0, GR + .02);
    rim.addColorStop(0, "rgba(0,0,0,0)"); rim.addColorStop(.7, "rgba(0,0,0,.7)"); rim.addColorStop(1, "rgba(214,167,74,.4)");
    g.fillStyle = rim; g.beginPath(); g.arc(0, 0, GR + .02, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  /* only while it can be seen */
  new IntersectionObserver(es => { live = es[0].isIntersecting; if(live && !raf && !calm){ last = performance.now(); raf = requestAnimationFrame(step); } }).observe(rotor);
  step(performance.now());
});
})();
