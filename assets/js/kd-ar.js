/* Karlo_design — «AR»: the piece built on the site, in its real size, on your real wall (or table), through the phone camera.
   The page marks its preview with data-tryon and gives window.KDAr = {place:"wall"|"floor", name, get()}:
     get() -> a three.js Object3D in millimetres (it is copied, the page's own scene is not touched),
           or {url, px} — a transparent picture and its mm per pixel (a flat piece, e.g. a keychain).
   The piece is turned into a glTF model here, in the browser, and shown with <model-viewer>:
     Android (Chrome, ARCore) — WebXR: point at the wall, the piece sticks to it, move it with a finger;
     iPhone / iPad (Safari) — AR Quick Look, with its own shutter button for photos.
   Nothing is uploaded anywhere. model-viewer (Apache-2.0) is loaded only when the button is pressed. */
import * as THREE from "./vendor/three.module.min.js";
import {GLTFExporter} from "./vendor/GLTFExporter.js";

const stage = document.querySelector("[data-tryon]");
const T = {
  en:{btn:"AR on the wall", btn_f:"AR on the table", title:"AR — real size", go:"Place on my wall", go_f:"Place on my table", wait:"Preparing the 3D model…",
    how:"Point the phone at the wall, wait for the mark, tap — the piece hangs there in its real size. Move it with a finger.",
    how_f:"Point the phone at the table, wait for the mark — the piece stands there in its real size. Move it with a finger, turn it with two.",
    shot_i:"Photo: the round shutter button in AR.", shot_a:"Photo: a screenshot (power + volume down).",
    no:"AR opens on a phone: Android with Chrome or iPhone with Safari. Here you can turn the 3D model; for a photo on your wall use «Try it on the wall».",
    close:"Close", size:"Size", err:"Could not make the 3D model.", order:"Order"},
  ru:{btn:"AR на стене", btn_f:"AR на столе", title:"AR — настоящий размер", go:"Повесить на мою стену", go_f:"Поставить на мой стол", wait:"Готовлю 3D-модель…",
    how:"Наведи телефон на стену, дождись метки и коснись — изделие повиснет там в настоящем размере. Двигай его пальцем.",
    how_f:"Наведи телефон на стол, дождись метки — изделие встанет там в настоящем размере. Двигай пальцем, поворачивай двумя.",
    shot_i:"Снимок: круглая кнопка затвора в AR.", shot_a:"Снимок: скриншот (кнопка питания + громкость вниз).",
    no:"AR открывается на телефоне: Android с Chrome или iPhone с Safari. Здесь можно покрутить 3D-модель; для снимка на твоей стене — «Примерить на стену».",
    close:"Закрыть", size:"Размер", err:"Не получилось собрать 3D-модель.", order:"Заказать"},
  uk:{btn:"AR на стіні", btn_f:"AR на столі", title:"AR — справжній розмір", go:"Повісити на мою стіну", go_f:"Поставити на мій стіл", wait:"Готую 3D-модель…",
    how:"Наведи телефон на стіну, дочекайся мітки й торкнись — виріб повисне там у справжньому розмірі. Рухай його пальцем.",
    how_f:"Наведи телефон на стіл, дочекайся мітки — виріб стане там у справжньому розмірі. Рухай пальцем, повертай двома.",
    shot_i:"Знімок: кругла кнопка затвора в AR.", shot_a:"Знімок: скриншот (кнопка живлення + гучність вниз).",
    no:"AR відкривається на телефоні: Android з Chrome або iPhone з Safari. Тут можна покрутити 3D-модель; для знімка на твоїй стіні — «Приміряти на стіну».",
    close:"Закрити", size:"Розмір", err:"Не вдалося зібрати 3D-модель.", order:"Замовити"},
  fi:{btn:"AR seinällä", btn_f:"AR pöydällä", title:"AR — oikea koko", go:"Ripusta seinälleni", go_f:"Aseta pöydälleni", wait:"Valmistellaan 3D-mallia…",
    how:"Osoita puhelimella seinää, odota merkkiä ja napauta — tuote on siinä oikeassa koossa. Siirrä sitä sormella.",
    how_f:"Osoita puhelimella pöytää, odota merkkiä — tuote on siinä oikeassa koossa. Siirrä sormella, käännä kahdella.",
    shot_i:"Kuva: pyöreä laukaisin AR-näkymässä.", shot_a:"Kuva: kuvakaappaus (virta + äänenvoimakkuus alas).",
    no:"AR avautuu puhelimessa: Android ja Chrome tai iPhone ja Safari. Täällä voit kääntää 3D-mallia; kuvaan omalla seinälläsi käytä «Sovita seinälle».",
    close:"Sulje", size:"Koko", err:"3D-mallin tekeminen ei onnistunut.", order:"Tilaa"}
};
const t = k => ((T[(window.KD && KD.lang) || "en"] || T.en)[k]) || T.en[k];
const conf = () => Object.assign({place:"wall", name:"karlo"}, window.KDAr || {});
const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const css = `
.ka-btn{position:absolute;right:12px;bottom:60px;z-index:5;display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border-radius:999px;border:1px solid var(--gold,#d9a441);
  background:var(--gold,#d9a441);color:#140f09;font:600 13px/1 var(--fb,system-ui);cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}
.ka-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7}
.ka{position:fixed;inset:0;z-index:1001;background:radial-gradient(120% 90% at 50% 35%,#3a2c1f,#0c0a08 70%);color:#f3ece2;display:flex;flex-direction:column;font:14px/1.4 var(--fb,system-ui)}
.ka[hidden]{display:none}
.ka-top{display:flex;justify-content:space-between;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 12px 6px}
.ka-top b{font-weight:500;letter-spacing:.04em}
.ka-x{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.4);color:#fff;font-size:20px;cursor:pointer}
.ka model-viewer{position:absolute;inset:0;width:100%;height:100%;--poster-color:transparent;background:transparent}
.ka-go{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);padding:14px 22px;border-radius:999px;border:0;background:var(--gold,#d9a441);color:#140f09;
  font:600 15px/1 var(--fb,system-ui);cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.45);white-space:nowrap}
.ka-info{padding:10px 16px calc(14px + env(safe-area-inset-bottom));display:grid;gap:6px;font-size:13px;color:#cbbfae;background:#0c0a08}
.ka-info b{color:#f3ece2;font-weight:500}
.ka-wait{position:absolute;inset:0;display:grid;place-items:center;color:#cbbfae;pointer-events:none}
`;

let mvLoad = null;
const loadMV = () => mvLoad || (mvLoad = new Promise((ok, no) => {
  if(customElements.get("model-viewer")) return ok();
  const s = document.createElement("script"); s.type = "module"; s.src = new URL("./vendor/model-viewer.min.js?v=440", import.meta.url).href;
  s.onload = () => customElements.whenDefined("model-viewer").then(ok); s.onerror = no; document.head.appendChild(s);
}));

/* a flat piece (a picture with its real size) becomes a thin plate */
function plate(src){
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
      const w = img.naturalWidth * src.px, h = img.naturalHeight * src.px;
      const m = new THREE.MeshStandardMaterial({map:tex, transparent:true, alphaTest:.5, side:THREE.DoubleSide, roughness:.75});
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.position.y = h / 2;
      const g = new THREE.Group(); g.add(mesh); ok(g);
    };
    img.onerror = no; img.src = src.url;
  });
}

/* a copy of the piece in metres, without glow (the light in a room is real), ready for glTF */
async function toGLB(){
  let src = conf().get && conf().get();
  if(!src) throw new Error("no piece");
  if(src.url) src = await plate(src);
  src.updateMatrixWorld(true);
  const copy = src.clone(true), mats = new Map(), orig = [];
  src.traverse(o => orig.push(o));   /* clone() turns userData into plain JSON: the page's own materials are read from the original */
  let i = 0;
  copy.traverse(o => {
    const o0 = orig[i++];
    if(!o.isMesh) return;
    if(o0 && o0.userData.m0) o.material = o0.userData.m0;
    const one = m => { if(!mats.has(m)){ const c = m.clone(); if(c.emissive) c.emissive.setRGB(0, 0, 0); c.emissiveMap = null; c.emissiveIntensity = 1; mats.set(m, c); } return mats.get(m); };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    o.castShadow = o.receiveShadow = false;
  });
  copy.traverse(o => { if(!o.isMesh && !o.isGroup && o !== copy && !(o.isObject3D && o.children.length)) o.visible = false; });   /* lights, helpers */
  const wrap = new THREE.Group(); wrap.add(copy);
  /* put the copy back to its own place: the page may have moved the root */
  copy.matrixAutoUpdate = true; copy.position.copy(src.position); copy.quaternion.copy(src.quaternion); copy.scale.copy(src.scale);
  wrap.scale.setScalar(.001);   /* mm -> m: glTF is in metres, AR shows it in its real size */
  wrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(wrap), size = box.getSize(new THREE.Vector3());
  const glb = await new GLTFExporter().parseAsync(wrap, {binary:true, onlyVisible:true, maxTextureSize:2048});
  mats.forEach(m => m.dispose());
  return {blob:new Blob([glb], {type:"model/gltf-binary"}), mm:[size.x, size.y, size.z].map(v => Math.round(v * 1000))};
}

let dlg = null, url = "";
function open(){
  const c = conf(), floor = c.place === "floor";
  if(!dlg){
    document.head.appendChild(Object.assign(document.createElement("style"), {textContent:css}));
    dlg = document.createElement("div"); dlg.className = "ka"; dlg.hidden = true; dlg.setAttribute("role", "dialog");
    dlg.innerHTML = `<div class="ka-top"><b class="ka-t"></b><button class="ka-x" type="button">×</button></div>
      <div class="ka-mv" style="position:relative;flex:1;display:flex;min-height:0"><div class="ka-wait"></div></div><div class="ka-info"></div>`;
    document.body.appendChild(dlg);
    dlg.querySelector(".ka-x").onclick = close;
    addEventListener("keydown", e => { if(e.key === "Escape" && !dlg.hidden) close(); });
  }
  dlg.querySelector(".ka-t").textContent = t("title");
  dlg.querySelector(".ka-x").setAttribute("aria-label", t("close"));
  const wait = dlg.querySelector(".ka-wait"); wait.textContent = t("wait"); wait.hidden = false;
  dlg.querySelector(".ka-info").textContent = "";
  dlg.querySelectorAll("model-viewer").forEach(m => m.remove());
  dlg.hidden = false; document.documentElement.style.overflow = "hidden";
  Promise.all([loadMV(), toGLB()]).then(([, r]) => {
    if(dlg.hidden) return;
    if(url) URL.revokeObjectURL(url); url = URL.createObjectURL(r.blob);
    const mv = document.createElement("model-viewer");
    Object.entries({src:url, alt:c.name, ar:"", "ar-modes":"webxr quick-look", "ar-placement":floor ? "floor" : "wall", "ar-scale":"fixed",
      "camera-controls":"", "touch-action":"pan-y", "shadow-intensity":"1", "shadow-softness":".8", exposure:"1.05", "tone-mapping":"aces",
      "environment-image":"neutral", "camera-orbit":floor ? "30deg 65deg auto" : "20deg 80deg auto", "interaction-prompt":"none"}).forEach(([k, v]) => mv.setAttribute(k, v));
    mv.innerHTML = `<button slot="ar-button" class="ka-go" type="button">${floor ? t("go_f") : t("go")}</button>`;
    dlg.querySelector(".ka-mv").appendChild(mv);
    const info = dlg.querySelector(".ka-info");
    const sizeLine = `<div><b>${t("size")}:</b> ${r.mm.filter(v => v > 0).join(" × ")} mm</div>`;
    mv.addEventListener("load", () => {
      wait.hidden = true;
      info.innerHTML = sizeLine + (mv.canActivateAR ? `<div>${floor ? t("how_f") : t("how")}</div><div>${iOS ? t("shot_i") : t("shot_a")}</div>` : `<div>${t("no")}</div>`);
    }, {once:true});
    mv.addEventListener("error", () => { wait.textContent = t("err"); }, {once:true});
  }).catch(e => { console.warn("AR:", e); wait.textContent = t("err"); });
}
function close(){
  dlg.hidden = true; document.documentElement.style.overflow = "";
  dlg.querySelectorAll("model-viewer").forEach(m => m.remove());
  if(url){ URL.revokeObjectURL(url); url = ""; }
}

if(stage){
  if(getComputedStyle(stage).position === "static") stage.style.position = "relative";
  const b = document.createElement("button"); b.type = "button"; b.className = "ka-btn";
  const label = () => { b.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 2.5 3.5 7v10L12 21.5 20.5 17V7z"/><path d="M3.5 7 12 11.5 20.5 7M12 11.5v10"/></svg><span>${conf().place === "floor" ? t("btn_f") : t("btn")}</span>`; };
  label(); b.onclick = open;
  document.head.appendChild(Object.assign(document.createElement("style"), {textContent:css}));
  document.addEventListener("kd:lang", label);
  window.KDARopen = open;
  window.KDARglb = toGLB;   /* for checks */
}
