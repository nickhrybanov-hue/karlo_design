/* Karlo_design — the «three worlds» planet on the home page: a see-through wireframe globe with a glowing rim,
   a tilted orbit and three buttons (Workshop, Media Lab, Production) joined to it by light beams. */
(() => {
"use strict";
const box = document.getElementById("go"), cv = box && box.querySelector(".planet");
if(!cv) return;
const ctx = cv.getContext("2d"), btns = Array.from(box.querySelectorAll(".ob"));
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const GOLD = "214,167,74", WARM = "255,214,150";
let W = 0, H = 0, dpr = 1, raf = 0, visible = true, t0 = performance.now(), hover = -1;

/* points of "cities" on the sphere (fibonacci), a few of them glow */
const PTS = [];
for(let i = 0, n = 150; i < n; i++){
  const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
  PTS.push([Math.cos(a) * r, y, Math.sin(a) * r, (i * 37) % 11 === 0]);
}
function size(){
  const r = box.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
  W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
}
const TILT = -.38;                                   /* the axis leans like the Earth's */
function proj(x, y, z, rot, R, cx, cy){
  const c = Math.cos(rot), s = Math.sin(rot);
  let X = x * c + z * s, Z = -x * s + z * c, Y = y;  /* spin around the axis */
  const ct = Math.cos(TILT), st = Math.sin(TILT);
  const X2 = X * ct - Y * st, Y2 = X * st + Y * ct;  /* lean */
  return [cx + X2 * R, cy - Y2 * R, Z];
}
function line(pts, front){
  ctx.beginPath(); let on = false;
  for(const p of pts){ const vis = front ? p[2] >= 0 : p[2] < 0;
    if(vis){ on ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); on = true; } else on = false; }
  ctx.stroke();
}
function orbit(cx, cy, rx, ry, rot, half){         /* half: 1 = front (lower) arc, -1 = back */
  ctx.beginPath();
  for(let i = 0; i <= 80; i++){
    const a = (half > 0 ? 0 : Math.PI) + Math.PI * i / 80;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    const px = cx + x * Math.cos(rot) - y * Math.sin(rot), py = cy + x * Math.sin(rot) + y * Math.cos(rot);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
}
function draw(now){
  const t = (now - t0) / 1000, rot = t * .12;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) * .3;
  if(R < 4) return;   /* canvas not laid out yet (hidden / zero size) */
  const orx = R * 1.62, ory = R * .42, orot = -.22;

  /* halo */
  let g = ctx.createRadialGradient(cx, cy, R * .6, cx, cy, Math.min(W, H) * .49);
  g.addColorStop(0, `rgba(${GOLD},.16)`); g.addColorStop(1, `rgba(${GOLD},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  /* back half of the orbit */
  ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${GOLD},.18)`; orbit(cx, cy, orx, ory, orot, -1);

  /* the see-through body */
  g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
  g.addColorStop(0, `rgba(${WARM},.16)`); g.addColorStop(.55, `rgba(${GOLD},.06)`); g.addColorStop(1, "rgba(10,8,6,.35)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

  /* wireframe: the back first, faint */
  const lat = [], lon = [];
  for(let la = -60; la <= 60; la += 30){ const p = [], y = Math.sin(la * Math.PI / 180), r = Math.cos(la * Math.PI / 180);
    for(let i = 0; i <= 72; i++){ const a = i / 72 * Math.PI * 2; p.push(proj(Math.cos(a) * r, y, Math.sin(a) * r, rot, R, cx, cy)); } lat.push(p); }
  for(let lo = 0; lo < 180; lo += 30){ const p = [], b = lo * Math.PI / 180;
    for(let i = 0; i <= 72; i++){ const a = i / 72 * Math.PI * 2; p.push(proj(Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b), rot, R, cx, cy)); } lon.push(p); }
  ctx.lineWidth = .8; ctx.strokeStyle = `rgba(${GOLD},.1)`;
  lat.concat(lon).forEach(p => line(p, false));
  ctx.lineWidth = 1; ctx.strokeStyle = `rgba(${GOLD},.38)`;
  lat.concat(lon).forEach(p => line(p, true));

  /* cities */
  for(const [x, y, z, big] of PTS){
    const [px, py, pz] = proj(x, y, z, rot, R, cx, cy); if(pz < 0) continue;
    ctx.fillStyle = big ? `rgba(${WARM},${.55 + .45 * Math.sin(t * 2 + x * 9)})` : `rgba(${GOLD},${.25 + pz * .4})`;
    ctx.beginPath(); ctx.arc(px, py, big ? 2.2 : 1.1, 0, Math.PI * 2); ctx.fill();
  }

  /* the glowing rim */
  ctx.save(); ctx.shadowColor = `rgba(${GOLD},.9)`; ctx.shadowBlur = 24;
  ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(${WARM},.75)`; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  g.addColorStop(0, `rgba(${WARM},.9)`); g.addColorStop(.5, `rgba(${WARM},0)`);
  ctx.lineWidth = 2.4; ctx.strokeStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R - 1, Math.PI * .95, Math.PI * 1.6); ctx.stroke();

  /* beams from the rim to each button */
  const br = box.getBoundingClientRect();
  btns.forEach((b, i) => {
    const r = b.getBoundingClientRect(), bx = r.left + r.width / 2 - br.left, by = r.top + r.height / 2 - br.top;
    const a = Math.atan2(by - cy, bx - cx), sx = cx + Math.cos(a) * R, sy = cy + Math.sin(a) * R;
    const ex = bx - Math.cos(a) * Math.min(r.width, r.height) * .5, ey = by - Math.sin(a) * Math.min(r.width, r.height) * .5;
    const on = hover === i, lg = ctx.createLinearGradient(sx, sy, ex, ey);
    lg.addColorStop(0, `rgba(${WARM},${on ? .95 : .6})`); lg.addColorStop(1, `rgba(${GOLD},${on ? .5 : .12})`);
    ctx.lineWidth = on ? 1.6 : 1; ctx.strokeStyle = lg; ctx.setLineDash([3, 5]); ctx.lineDashOffset = -t * 18;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.shadowColor = `rgba(${WARM},1)`; ctx.shadowBlur = on ? 18 : 10;
    ctx.fillStyle = `rgba(${WARM},1)`; ctx.beginPath(); ctx.arc(sx, sy, on ? 3.6 : 2.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });

  /* front half of the orbit with a moon */
  ctx.lineWidth = 1.2; ctx.strokeStyle = `rgba(${GOLD},.45)`; orbit(cx, cy, orx, ory, orot, 1);
  const ma = t * .35, mx = Math.cos(ma) * orx, my = Math.sin(ma) * ory;
  const px = cx + mx * Math.cos(orot) - my * Math.sin(orot), py = cy + mx * Math.sin(orot) + my * Math.cos(orot);
  if(Math.sin(ma) > 0 || Math.hypot(px - cx, py - cy) > R){
    ctx.save(); ctx.shadowColor = `rgba(${WARM},1)`; ctx.shadowBlur = 14; ctx.fillStyle = `rgba(${WARM},.95)`;
    ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}
function frame(now){ if(!document.documentElement.classList.contains("jm-open")) draw(now);   /* hidden under the open menu: rest */
  raf = visible && !reduce.matches ? requestAnimationFrame(frame) : 0; }
function start(){ if(!raf){ if(reduce.matches) draw(t0 + 4000); else raf = requestAnimationFrame(frame); } }
size(); start();
addEventListener("resize", () => { size(); if(!raf) draw(performance.now()); });
btns.forEach((b, i) => {
  b.addEventListener("pointerenter", () => { hover = i; }); b.addEventListener("pointerleave", () => { hover = -1; });
  b.addEventListener("focus", () => { hover = i; }); b.addEventListener("blur", () => { hover = -1; });
});
if("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; if(visible) start(); }).observe(box);
})();
