/* Karlo_design — «Try it on»: see the piece you built on your own wall, through the phone camera or on a photo.
   A page marks its preview with data-tryon and defines window.KDTrySrc(yaw, pitch) -> {url (transparent PNG), px (mm per pixel)}
   (and window.KDTryInfo = {angles:bool, name:string} if it wants). The piece can be moved, sized (pinch / slider),
   turned to another angle, made lighter or darker to match the room; an A4 sheet outline helps get the real size.
   Shots are made and saved on the device: nothing is uploaded anywhere. */
(() => {
"use strict";
const stage = document.querySelector("[data-tryon]");
if(!stage) return;

const T = {
  en:{btn:"Try it on the wall", title:"Try it on", cam:"Camera", photo:"Photo of the wall", shot:"Take a picture", save:"Save", again:"One more",
    close:"Close", size:"Size", angle:"Angle", tilt:"Tilt", light:"Light", a4:"A4 sheet for the real size",
    a4_d:"Put an A4 sheet on the wall and size the dashed frame to it — the piece is then its real size.",
    hint:"Drag the piece with a finger, pinch to resize.", nocam:"The camera is not available. Choose a photo of the wall instead.",
    priv:"Pictures stay on your device.", wait:"Preparing…", real:"Real size"},
  ru:{btn:"Примерить на стену", title:"Примерка", cam:"Камера", photo:"Фото стены", shot:"Сделать снимок", save:"Сохранить", again:"Ещё снимок",
    close:"Закрыть", size:"Размер", angle:"Ракурс", tilt:"Наклон", light:"Свет", a4:"Лист A4 для настоящего размера",
    a4_d:"Приложи к стене лист A4 и подгони пунктирную рамку под него — изделие станет настоящего размера.",
    hint:"Двигай изделие пальцем, разводи двумя пальцами — меняется размер.", nocam:"Камера недоступна. Выбери фото стены.",
    priv:"Снимки остаются только на твоём устройстве.", wait:"Готовлю…", real:"Настоящий размер"},
  uk:{btn:"Приміряти на стіну", title:"Примірка", cam:"Камера", photo:"Фото стіни", shot:"Зробити знімок", save:"Зберегти", again:"Ще знімок",
    close:"Закрити", size:"Розмір", angle:"Ракурс", tilt:"Нахил", light:"Світло", a4:"Аркуш A4 для справжнього розміру",
    a4_d:"Приклади до стіни аркуш A4 і підгони пунктирну рамку під нього — виріб стане справжнього розміру.",
    hint:"Рухай виріб пальцем, розводь двома пальцями — змінюється розмір.", nocam:"Камера недоступна. Обери фото стіни.",
    priv:"Знімки лишаються тільки на твоєму пристрої.", wait:"Готую…", real:"Справжній розмір"},
  fi:{btn:"Sovita seinälle", title:"Sovitus", cam:"Kamera", photo:"Kuva seinästä", shot:"Ota kuva", save:"Tallenna", again:"Uusi kuva",
    close:"Sulje", size:"Koko", angle:"Kulma", tilt:"Kallistus", light:"Valo", a4:"A4-arkki oikeaa kokoa varten",
    a4_d:"Laita A4-arkki seinälle ja sovita katkoviivakehys siihen — tuote on silloin oikean kokoinen.",
    hint:"Siirrä tuotetta sormella, nipistä muuttaaksesi kokoa.", nocam:"Kamera ei ole käytettävissä. Valitse kuva seinästä.",
    priv:"Kuvat jäävät vain laitteellesi.", wait:"Valmistellaan…", real:"Oikea koko"}
};
const t = k => ((T[(window.KD && KD.lang) || "en"] || T.en)[k]) || T.en[k];
const info = () => Object.assign({angles:true, name:"karlo"}, window.KDTryInfo || {});

const css = `
.kt-btn{position:absolute;right:10px;top:10px;z-index:6;display:inline-flex;align-items:center;gap:5px;height:34px;padding:0 11px 0 9px;border-radius:999px;border:1px solid rgba(217,164,65,.75);
  background:rgba(12,10,8,.62);color:var(--gold,#d9a441);font:600 12px/1 var(--fb,system-ui);letter-spacing:.08em;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
#bxStage .bx3-tog{top:104px}
.kt-btn:hover{background:rgba(12,10,8,.85)}
.kt-btn svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.6}
.kt-ar{height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--gold,#d9a441);background:rgba(0,0,0,.4);color:var(--gold,#d9a441);font:600 12px/1 var(--fb,system-ui);cursor:pointer;margin-left:auto;margin-right:8px}
.kt{position:fixed;inset:0;z-index:1000;background:#000;color:#f3ece2;display:flex;flex-direction:column;font:14px/1.4 var(--fb,system-ui)}
.kt[hidden]{display:none}
.kt-view{position:relative;flex:1;overflow:hidden;touch-action:none;background:#111}
.kt-view video,.kt-view .kt-wall{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.kt-item{position:absolute;left:0;top:0;transform-origin:50% 50%;cursor:grab;user-select:none;-webkit-user-drag:none}
.kt-item img{display:block;width:100%;height:auto;pointer-events:none}
.kt-a4{position:absolute;border:2px dashed rgba(255,255,255,.9);box-shadow:0 0 0 1px rgba(0,0,0,.5);pointer-events:none;border-radius:2px}
.kt-a4 span{position:absolute;left:4px;top:2px;font-size:11px;color:#fff;text-shadow:0 1px 2px #000}
.kt-top{position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;
  background:linear-gradient(rgba(0,0,0,.6),transparent);z-index:2}
.kt-top b{font-weight:500;letter-spacing:.04em}
.kt-x{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.4);color:#fff;font-size:20px;cursor:pointer}
.kt-msg{position:absolute;left:12px;right:12px;top:calc(64px + env(safe-area-inset-top));text-align:center;font-size:13px;text-shadow:0 1px 3px #000;z-index:2}
.kt-ctl{background:#0c0a08;padding:10px 14px calc(12px + env(safe-area-inset-bottom));display:grid;gap:8px}
.kt-row{display:grid;grid-template-columns:5.2em 1fr;align-items:center;gap:10px;font-size:13px;color:#cbbfae}
.kt-row input{width:100%;accent-color:var(--gold,#d9a441)}
.kt-btns{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.kt-btns button,.kt-btns label{padding:10px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:none;color:#f3ece2;font:500 13px/1 var(--fb,system-ui);cursor:pointer}
.kt-btns .kt-go{border-color:var(--gold,#d9a441);background:var(--gold,#d9a441);color:#140f09;margin-left:auto}
.kt-btns input[type=file]{display:none}
.kt-a4l{display:flex;gap:8px;align-items:center;font-size:12px;color:#cbbfae}
.kt-shots{display:flex;gap:6px;overflow-x:auto}.kt-shots img{height:46px;border-radius:6px;cursor:pointer}
.kt-prev{position:absolute;inset:0;z-index:3;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px}
.kt-prev[hidden]{display:none}.kt-prev img{max-width:100%;max-height:70vh;border-radius:8px}
.kt-prev .kt-btns{justify-content:center}`;
const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

/* ---------- the button on the preview ---------- */
const btn = document.createElement("button");
btn.type = "button"; btn.className = "kt-btn";
btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3"/><path d="M8.5 10.5h7l1.5 3.5H7z"/><circle cx="12" cy="10" r="1"/></svg><span>VR</span>`;
if(getComputedStyle(stage).position === "static") stage.style.position = "relative";
stage.appendChild(btn);
const label = () => { btn.title = t("btn"); btn.setAttribute("aria-label", t("btn")); };
label(); if(window.KD && KD.onLang) KD.onLang(label);

/* ---------- the try-on screen ---------- */
const box = document.createElement("div");
box.className = "kt"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
box.innerHTML = `<div class="kt-view"><video playsinline muted autoplay></video><img class="kt-wall" alt="" hidden>
  <div class="kt-a4" hidden><span>A4</span></div><div class="kt-item"><img alt=""></div>
  <div class="kt-top"><b></b><button type="button" class="kt-ar" hidden>AR 3D</button><button type="button" class="kt-x" aria-label="">×</button></div><p class="kt-msg"></p>
  <div class="kt-prev" hidden><img alt=""><div class="kt-btns"><button type="button" class="kt-again"></button><button type="button" class="kt-go kt-save"></button></div></div></div>
  <div class="kt-ctl">
    <label class="kt-row"><span data-k="size"></span><input type="range" class="kt-size" min="10" max="300" value="100"></label>
    <label class="kt-row kt-ang"><span data-k="angle"></span><input type="range" class="kt-yaw" min="-45" max="45" value="0"></label>
    <label class="kt-row kt-ang"><span data-k="tilt"></span><input type="range" class="kt-pitch" min="-20" max="30" value="0"></label>
    <label class="kt-row"><span data-k="light"></span><input type="range" class="kt-light" min="55" max="140" value="100"></label>
    <label class="kt-a4l"><input type="checkbox" class="kt-a4c"> <span data-k="a4"></span></label>
    <div class="kt-btns"><button type="button" class="kt-cam" data-k="cam"></button><label><span data-k="photo"></span><input type="file" accept="image/*" class="kt-file"></label>
      <button type="button" class="kt-go kt-shot" data-k="shot"></button></div>
    <div class="kt-shots"></div>
  </div>`;
document.body.appendChild(box);
const $ = s => box.querySelector(s);
const view = $(".kt-view"), video = $("video"), wall = $(".kt-wall"), item = $(".kt-item"), itemImg = $(".kt-item img"), a4 = $(".kt-a4"), msg = $(".kt-msg");
function texts(){
  box.querySelectorAll("[data-k]").forEach(e => { e.textContent = t(e.dataset.k); });
  $(".kt-top b").textContent = t("title"); $(".kt-x").setAttribute("aria-label", t("close"));
  $(".kt-again").textContent = t("again"); $(".kt-save").textContent = t("save");
}

/* state: centre of the piece in view pixels, its width in view pixels, the picture's mm per pixel */
const P = {x:0, y:0, w:0, yaw:0, pitch:0, light:100, src:null, px:1, nat:[1, 1]};
let stream = null, busy = 0, lastShot = null, base = 1;
function place(){
  item.style.width = P.w + "px";
  item.style.transform = `translate(${P.x - P.w / 2}px, ${P.y - P.w * P.nat[1] / P.nat[0] / 2}px)`;
  item.style.filter = `brightness(${P.light}%) drop-shadow(0 ${Math.max(2, P.w * .02)}px ${Math.max(4, P.w * .03)}px rgba(0,0,0,.45))`;
  /* A4 at the same scale as the piece: view px per mm = P.w / (picture width in mm) */
  const k = P.w / (P.nat[0] * P.px), w4 = 210 * k, h4 = 297 * k;
  Object.assign(a4.style, {width:w4 + "px", height:h4 + "px", left:(P.x - P.w / 2 - w4 - 12) + "px", top:(P.y - h4 / 2) + "px"});
}
async function picture(){
  const my = ++busy; msg.textContent = t("wait");
  await new Promise(r => setTimeout(r, 30));
  let r = null; try{ r = window.KDTrySrc ? await window.KDTrySrc(P.yaw * Math.PI / 180, P.pitch * Math.PI / 180) : null; }catch(e){}
  if(my !== busy) return;
  if(!r || !r.url){ msg.textContent = ""; return; }
  const im = new Image(); im.src = r.url; await im.decode().catch(() => {});
  /* cut the empty margins off, keep the scale */
  const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext("2d"); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for(let j = 0; j < c.height; j += 2) for(let i = 0; i < c.width; i += 2) if(d[(j * c.width + i) * 4 + 3] > 8){ if(i < x0) x0 = i; if(i > x1) x1 = i; if(j < y0) y0 = j; if(j > y1) y1 = j; }
  if(x1 <= x0){ msg.textContent = ""; return; }
  const cw = x1 - x0 + 4, ch = y1 - y0 + 4, o = document.createElement("canvas"); o.width = cw; o.height = ch;
  o.getContext("2d").drawImage(c, x0 - 2, y0 - 2, cw, ch, 0, 0, cw, ch);
  const first = !P.src;
  P.src = o; P.px = r.px || 1; P.nat = [cw, ch];
  itemImg.src = o.toDataURL("image/png");
  if(first){ const vw = view.clientWidth, vh = view.clientHeight; P.w = Math.min(vw * .6, vh * .5 * cw / ch); base = P.w; P.x = vw / 2; P.y = vh * .45; $(".kt-size").value = 100; }
  else P.w = P.w;   /* keep the size the person chose */
  place(); msg.textContent = t("hint");
}

/* ---------- camera / photo ---------- */
async function camera(){
  stop(); wall.hidden = true; video.hidden = false;
  try{
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}, width:{ideal:1920}, height:{ideal:1080}}, audio:false});
    video.srcObject = stream; await video.play().catch(() => {});
  }catch(e){ video.hidden = true; msg.textContent = t("nocam"); }
}
function stop(){ if(stream){ stream.getTracks().forEach(k => k.stop()); stream = null; } video.srcObject = null; }
$(".kt-file").addEventListener("change", e => {
  const f = e.target.files && e.target.files[0]; if(!f) return;
  stop(); video.hidden = true; wall.hidden = false; wall.src = URL.createObjectURL(f); e.target.value = "";
});
$(".kt-cam").addEventListener("click", camera);

/* ---------- moving and sizing with fingers ---------- */
const pts = new Map(); let g0 = null;
view.addEventListener("pointerdown", e => {
  if(e.target.closest(".kt-top,.kt-prev")) return;
  view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); g0 = null;
});
view.addEventListener("pointermove", e => {
  if(!pts.has(e.pointerId)) return;
  const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  if(pts.size === 1){ P.x += e.clientX - prev[0]; P.y += e.clientY - prev[1]; }
  else{
    const [a, b] = [...pts.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if(g0) P.w = Math.max(30, Math.min(view.clientWidth * 3, P.w * dist / g0));
    g0 = dist; $(".kt-size").value = Math.round(P.w / base * 100);
  }
  place();
});
const up = e => { pts.delete(e.pointerId); g0 = null; };
view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
view.addEventListener("wheel", e => { e.preventDefault(); P.w = Math.max(30, P.w * (e.deltaY < 0 ? 1.06 : .94)); $(".kt-size").value = Math.round(P.w / base * 100); place(); }, {passive:false});
$(".kt-size").addEventListener("input", e => { P.w = base * e.target.value / 100; place(); });
$(".kt-light").addEventListener("input", e => { P.light = +e.target.value; place(); });
$(".kt-a4c").addEventListener("change", e => { a4.hidden = !e.target.checked; msg.textContent = e.target.checked ? t("a4_d") : t("hint"); });
let tm = 0;
const turn = () => { clearTimeout(tm); tm = setTimeout(picture, 120); };
$(".kt-yaw").addEventListener("input", e => { P.yaw = +e.target.value; turn(); });
$(".kt-pitch").addEventListener("input", e => { P.pitch = +e.target.value; turn(); });

/* ---------- a picture: the wall at full resolution + the piece where it stands on the screen ---------- */
$(".kt-shot").addEventListener("click", async () => {
  if(!P.src) return;
  const src = !video.hidden && video.videoWidth ? video : (!wall.hidden && wall.naturalWidth ? wall : null);
  const vw = view.clientWidth, vh = view.clientHeight;
  let sw, sh, k, c, x;
  if(src){
    const nw = src.videoWidth || src.naturalWidth, nh = src.videoHeight || src.naturalHeight;
    k = Math.max(vw / nw, vh / nh); sw = vw / k; sh = vh / k;              /* the part of the wall the screen shows (object-fit: cover) */
    c = document.createElement("canvas"); c.width = Math.round(sw); c.height = Math.round(sh); x = c.getContext("2d");
    x.drawImage(src, (nw - sw) / 2, (nh - sh) / 2, sw, sh, 0, 0, sw, sh);
  }else{ k = 1; c = document.createElement("canvas"); c.width = vw * 2; c.height = vh * 2; k = .5; x = c.getContext("2d"); x.fillStyle = "#2a2622"; x.fillRect(0, 0, c.width, c.height); }
  const w = P.w / k, h = w * P.nat[1] / P.nat[0];
  x.save(); x.filter = `brightness(${P.light}%)`; x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = Math.max(4, w * .03); x.shadowOffsetY = Math.max(2, w * .02);
  x.drawImage(P.src, P.x / k - w / 2, P.y / k - h / 2, w, h); x.restore();
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .92));
  lastShot = blob; const url = URL.createObjectURL(blob);
  $(".kt-prev img").src = url; $(".kt-prev").hidden = false;
  const th = document.createElement("img"); th.src = url; th.alt = ""; th.addEventListener("click", () => { lastShot = blob; $(".kt-prev img").src = url; $(".kt-prev").hidden = false; });
  $(".kt-shots").prepend(th);
});
$(".kt-again").addEventListener("click", () => { $(".kt-prev").hidden = true; });
$(".kt-save").addEventListener("click", async () => {
  if(!lastShot) return;
  const name = `karlo-${info().name}-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.jpg`;
  const file = new File([lastShot], name, {type:"image/jpeg"});
  if(navigator.canShare && navigator.canShare({files:[file]})){ try{ await navigator.share({files:[file]}); return; }catch(e){ if(e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(lastShot); a.download = name; document.body.appendChild(a); a.click(); a.remove();
});

/* ---------- open / close ---------- */
function open(){
  texts(); box.hidden = false; document.documentElement.style.overflow = "hidden";
  box.querySelectorAll(".kt-ang").forEach(e => { e.hidden = !info().angles; });
  P.src = null; P.yaw = 0; P.pitch = 0; $(".kt-yaw").value = 0; $(".kt-pitch").value = 0; $(".kt-prev").hidden = true;
  $(".kt-ar").hidden = !window.KDARopen;
  camera(); picture();
}
function close(){ stop(); box.hidden = true; document.documentElement.style.overflow = ""; }
btn.addEventListener("click", open);
$(".kt-x").addEventListener("click", close);
/* the true AR (kd-ar.js, model-viewer): a 3D model fixed to the wall by the phone itself */
$(".kt-ar").addEventListener("click", () => { if(window.KDARopen){ close(); KDARopen(); } });
document.addEventListener("keydown", e => { if(e.key === "Escape" && !box.hidden) close(); });
addEventListener("resize", () => { if(!box.hidden && P.src) place(); });
})();
