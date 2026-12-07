/* Karlo_design — the top 30% of the Workshop poster assembles itself from sawdust when the page opens.
   Thousands of warm wood specks drift in like dust in a workshop, swirl a little and settle exactly where
   their pixel belongs, taking its colour; then the real picture fades in under them. ~2.5 s, once per visit. */
(() => {
"use strict";
const main = document.querySelector("#workshop .main.poster"), img = main && main.querySelector("img");
if(!img || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
const PART = .3;                                    /* the share of the picture that assembles */
main.classList.add("sd-run");                       /* hides the top of the picture (see CSS) */
const cv = document.createElement("canvas"); cv.className = "sd-cv"; cv.setAttribute("aria-hidden", "true");
main.appendChild(cv);
const done = () => { main.classList.add("sd-end"); setTimeout(() => { cv.remove(); main.classList.remove("sd-run", "sd-end"); }, 700); };

function start(){
  const W = main.clientWidth, H = main.clientHeight; if(!W || !H) return done();
  const dpr = Math.min(2, devicePixelRatio || 1), R = Math.round(H * PART);
  const cw = Math.round(W * dpr), ch = Math.round(R * dpr);
  cv.width = cw; cv.height = ch; cv.style.height = R + "px";
  /* the picture as it is drawn on the page (object-fit: cover) */
  const off = document.createElement("canvas"); off.width = cw; off.height = Math.round(H * dpr);
  const o = off.getContext("2d"), ir = img.naturalWidth / img.naturalHeight, br = W / H;
  let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
  if(ir > br){ sw = sh * br; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / br; sy = (img.naturalHeight - sh) / 2; }
  try{ o.drawImage(img, sx, sy, sw, sh, 0, 0, off.width, off.height); }catch(e){ return done(); }
  let src; try{ src = o.getImageData(0, 0, cw, ch).data; }catch(e){ return done(); }

  /* one speck per grid cell */
  const step = Math.max(2, Math.round((W > 500 ? 4 : 3) * dpr)), sz = step + 1;
  const P = [];
  for(let y = 0; y < ch; y += step) for(let x = 0; x < cw; x += step){
    const i = (y * cw + x) * 4;
    const sawd = 170 + Math.random() * 70;                    /* sawdust: light wood tones */
    const ang = Math.random() * Math.PI * 2, far = (.35 + Math.random() * .9) * cw;
    P.push({tx:x, ty:y, r:src[i], g:src[i + 1], b:src[i + 2],
      sx:cw / 2 + Math.cos(ang) * far, sy:ch * .55 + Math.sin(ang) * far * .6 - ch * .4,
      cr:sawd, cg:sawd * .78, cb:sawd * .52,
      sw:(Math.random() - .5) * cw * .25,                    /* a little swirl on the way */
      d:.08 + (y / ch) * .55 + Math.random() * .45, dur:.9 + Math.random() * .5});
  }
  const ctx = cv.getContext("2d"), buf = ctx.createImageData(cw, ch), px = buf.data;
  const ease = t => 1 - Math.pow(1 - t, 3);
  const T = 2.05; let t0 = 0;
  function frame(now){
    if(!t0) t0 = now; const t = (now - t0) / 1000;
    px.fill(0);
    for(const p of P){
      let k = (t - p.d) / p.dur; if(k <= 0) continue; if(k > 1) k = 1;
      const e = ease(k), side = Math.sin(Math.PI * e) * (1 - e);
      const x = Math.round(p.sx + (p.tx - p.sx) * e + p.sw * side), y = Math.round(p.sy + (p.ty - p.sy) * e - side * ch * .15);
      if(x < 0 || y < 0 || x >= cw || y >= ch) continue;
      const c = e * e * e * e, a = Math.min(1, k * 5) * 255;
      const r = p.cr + (p.r - p.cr) * c, g = p.cg + (p.g - p.cg) * c, b = p.cb + (p.b - p.cb) * c;
      const s = k < 1 ? Math.max(1, Math.round(sz * (.45 + .55 * e))) : sz;
      for(let yy = y, ye = Math.min(ch, y + s); yy < ye; yy++){
        let j = (yy * cw + x) * 4;
        for(let xx = x, xe = Math.min(cw, x + s); xx < xe; xx++, j += 4){ px[j] = r; px[j + 1] = g; px[j + 2] = b; px[j + 3] = a; }
      }
    }
    ctx.putImageData(buf, 0, 0);
    if(t < T) requestAnimationFrame(frame); else done();
  }
  requestAnimationFrame(frame);
}
const go = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => requestAnimationFrame(start));
if(img.complete && img.naturalWidth) go(); else { img.addEventListener("load", go, {once:true}); img.addEventListener("error", done, {once:true}); }
setTimeout(() => { if(main.classList.contains("sd-run") && !cv.width) done(); }, 4000);   /* never leave the picture hidden */
})();
