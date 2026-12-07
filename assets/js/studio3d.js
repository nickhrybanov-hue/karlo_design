/* Karlo_design — Workshop studio: the 3D view of a layered plywood model (three.js).
   Each part is its laser outline (studio-models.js) extruded by the plywood thickness; the cut edges are darker,
   like real laser-burnt plywood. Turn with a finger or the mouse, pinch to zoom. studio.js calls ST3D.show(model, look). */
import * as THREE from "./vendor/three.module.min.js";
import {OrbitControls} from "./vendor/OrbitControls.js";

const stage = document.getElementById("stStage");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let renderer = null;
const cv = document.createElement("canvas");
cv.className = "st-gl"; cv.setAttribute("role", "img");
try{ renderer = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); }catch(e){ renderer = null; }

if(!renderer || !stage){
  window.ST3D = null;
  document.dispatchEvent(new CustomEvent("st3d:fail"));
}else{
stage.appendChild(cv);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;   /* the model and the sun stand still: the shadow is drawn once per model, not every frame */
cv.style.touchAction = "pan-y";           /* a finger moving up or down still scrolls the page */
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 5, 6000);
const hemi = new THREE.HemisphereLight(0xfff1dc, 0x3a2614, 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe4bf, 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0005; sun.shadow.normalBias = .5; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xbfd0ff, .5); scene.add(fill);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({opacity:.45}));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

cv.addEventListener("wheel", e => { if(!e.ctrlKey) e.stopImmediatePropagation(); }, {capture:true});   /* the wheel scrolls the page */
const controls = new OrbitControls(camera, cv);
controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = .09; controls.rotateSpeed = .8;
controls.minPolarAngle = .15; controls.maxPolarAngle = 1.5;
controls.autoRotate = false; controls.autoRotateSpeed = .7;
controls.addEventListener("start", () => { setSpin(false); wake(); });
/* the model turns by itself for a while after it changes, then rests (battery) */
let spinT = 0, userStop = false;
function setSpin(on, byUser){
  if(byUser !== undefined) userStop = !on && byUser;
  controls.autoRotate = !!on && !reduce.matches; clearTimeout(spinT);
  if(controls.autoRotate) spinT = setTimeout(() => setSpin(false), 40000);
  document.dispatchEvent(new CustomEvent("st3d:spin")); wake();
}

/* ---------- plywood textures, drawn once ---------- */
const texCache = {};
function woodTex(kind){
  if(texCache[kind]) return texCache[kind];
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
  const base = kind === "walnut" ? [92, 60, 36] : [226, 196, 150];
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 512, 512);
  let s = kind === "walnut" ? 7 : 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for(let i = 0; i < 140; i++){
    const y = r() * 512, a = .04 + r() * .09, d = kind === "walnut" ? -28 : -34, w = 1 + r() * 3;
    g.strokeStyle = `rgba(${base[0] + d},${base[1] + d},${base[2] + d},${a})`; g.lineWidth = w; g.beginPath();
    for(let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x / 70 + i) * 6 + Math.sin(x / 23 + i * 3) * 1.5);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 160, 1 / 160);
  t.anisotropy = 4; return (texCache[kind] = t);
}
const edgeMat = new THREE.MeshStandardMaterial({color:0x3b2414, roughness:.9});
const mats = {};
function faceMat(kind, glow){
  const key = kind + (glow ? "g" + glow : "");
  if(mats[key]) return mats[key];
  const m = new THREE.MeshStandardMaterial({map:woodTex(kind), roughness:.78, metalness:0});
  if(glow){ m.emissive = new THREE.Color(glow); m.emissiveIntensity = .55; m.emissiveMap = woodTex(kind); }
  return (mats[key] = m);
}
/* engraving: dark burnt letters on a transparent decal */
function engraveMesh(e, depthZ){
  const px = 8, c = document.createElement("canvas"), fs = e.size * px;
  const g0 = c.getContext("2d"); g0.font = `600 ${fs}px Manrope, Arial, sans-serif`;
  const w = Math.ceil(g0.measureText(e.text).width + fs * .6), h = Math.ceil(fs * 1.5);
  c.width = w; c.height = h; const g = c.getContext("2d");
  g.font = `600 ${fs}px Manrope, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "rgba(48,26,10,.92)"; g.fillText(e.text, w / 2, h / 2 + fs * .05);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / px, h / px), new THREE.MeshStandardMaterial({map:tex, transparent:true, roughness:.95, depthWrite:false}));
  m.position.set(e.x, e.y, depthZ + .06); return m;
}
const shapeOf = p => {
  const sh = new THREE.Shape(p.outer.map(([x, y]) => new THREE.Vector2(x, y)));
  (p.holes || []).forEach(h => sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))));
  return sh;
};

let group = null, glowLight = null, lightOn = true, current = null;
function clear(){
  if(!group) return;
  const shared = Object.values(texCache);
  group.traverse(o => {
    if(o.geometry) o.geometry.dispose();
    const m = o.material; if(!m || Array.isArray(m)) return;           /* wood materials are shared and cached */
    if(m.map && !shared.includes(m.map)){ m.map.dispose(); m.dispose(); }   /* engraving decals */
    else if(!Object.values(mats).includes(m) && m !== edgeMat) m.dispose();
  });
  scene.remove(group); group = null; glowLight = null;
}
function show(model, look){
  clear(); current = {model, look};
  group = new THREE.Group();
  model.parts.forEach(p => {
    const geo = new THREE.ExtrudeGeometry(shapeOf(p), {depth:p.t, bevelEnabled:false, curveSegments:8});
    const kind = p.mat === "wheel" ? look.wheel || "walnut" : p.mat === "wood2" ? (look.wood === "birch" ? "walnut" : "birch") : look.wood || "birch";
    const glow = p.mat === "glow" && lightOn ? model.light && model.light.color : 0;
    const mesh = new THREE.Mesh(geo, [faceMat(kind, glow), edgeMat]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    const holder = new THREE.Group(); holder.add(mesh);
    if(p.engrave) holder.add(engraveMesh(p.engrave, p.t));
    if(p.hub){ const ring = new THREE.Mesh(new THREE.RingGeometry(4.5, 5.2, 28), new THREE.MeshBasicMaterial({color:0x2a1608, transparent:true, opacity:.7}));
      ring.position.z = p.t + .05; holder.add(ring); }
    holder.position.set(...p.pos); if(p.rot) holder.rotation.set(...p.rot);
    group.add(holder);
  });
  (model.extras || []).forEach(x => {
    if(x.type !== "axle") return;
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(x.r, x.r, x.len, 16), new THREE.MeshStandardMaterial({color:0xd9b27a, roughness:.7}));
    ax.rotation.x = Math.PI / 2; ax.position.set(x.x, x.y, 0); ax.castShadow = true; group.add(ax);
  });
  if(model.light){
    glowLight = new THREE.PointLight(model.light.color, lightOn ? 2.2 : 0, model.size.h * 3, 1.4);
    glowLight.position.set(...model.light.pos); group.add(glowLight);
  }
  /* sit the model on the floor, centred */
  const bb = new THREE.Box3().setFromObject(group), c = bb.getCenter(new THREE.Vector3());
  group.position.set(-c.x, -bb.min.y, -c.z);
  scene.add(group);
  const sz = bb.getSize(new THREE.Vector3()), R = Math.max(sz.x, sz.y, sz.z);
  ground.scale.set(R * 6, R * 6, 1);
  sun.position.set(R * 1.2, R * 2.2, R * 1.6); sun.target.position.set(0, 0, 0);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 1; sc.far = R * 6; sc.updateProjectionMatrix();
  fill.position.set(-R, R * .6, -R);
  if(!look.keepCam){
    controls.target.set(0, sz.y * .45, 0);
    camera.position.set(R * 1.25, sz.y * .45 + R * .55, R * 1.9);
    controls.minDistance = R * .9; controls.maxDistance = R * 5;
  }
  cv.setAttribute("aria-label", look.alt || "");
  hemi.intensity = model.light && lightOn ? .75 : 1.35;
  renderer.shadowMap.needsUpdate = true;
  if(!look.keepCam && !userStop) setSpin(true);
  wake();
}
function setLight(on){ lightOn = on; if(current) show(current.model, Object.assign({}, current.look, {keepCam:true})); }

/* ---------- size & loop (sleeps when nothing moves or the view is off screen) ---------- */
function resize(){
  const r = stage.getBoundingClientRect(); if(!r.width) return;
  renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); wake();
}
new ResizeObserver(resize).observe(stage);
let raf = 0, idle = 0, visible = true, lost = false;
const lastPos = new THREE.Vector3();
reduce.addEventListener("change", () => { if(reduce.matches) setSpin(false); });
function loop(){
  raf = 0; if(lost) return;
  controls.update();
  renderer.render(scene, camera);
  /* asleep after 30 still frames: measured on the camera itself (the damping tail of OrbitControls flickers) */
  const moved = camera.position.distanceToSquared(lastPos) > 1e-4; lastPos.copy(camera.position);
  if(moved || controls.autoRotate) idle = 0; else idle++;
  if(visible && !document.hidden && idle < 30) raf = requestAnimationFrame(loop);
}
function wake(){ idle = 0; if(!raf && visible) raf = requestAnimationFrame(loop); }
new IntersectionObserver(es => { visible = es[0].isIntersecting; if(visible) wake(); }).observe(stage);
document.addEventListener("visibilitychange", wake);
resize();
/* the GPU can take the canvas away (memory, driver reset): say so, and come back when it returns */
cv.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; stage.classList.add("lost"); });
cv.addEventListener("webglcontextrestored", () => { lost = false; stage.classList.remove("lost"); if(current) show(current.model, Object.assign({}, current.look, {keepCam:true})); wake(); });

window.ST3D = {
  show, setLight, get lightOn(){ return lightOn; },
  /* a small picture of the current view for «My works» */
  snap(w){
    renderer.render(scene, camera);
    const c = document.createElement("canvas"), W = w || 320, H = Math.round(W * .75); c.width = W; c.height = H;
    const g = c.getContext("2d"), s = cv.width / cv.height > W / H ? H / cv.height : W / cv.width;
    g.fillStyle = "#16110c"; g.fillRect(0, 0, W, H);
    g.drawImage(cv, (W - cv.width * s) / 2, (H - cv.height * s) / 2, cv.width * s, cv.height * s);
    return c.toDataURL("image/jpeg", .82);
  },
  spin(on){ setSpin(on, true); }, get spinning(){ return controls.autoRotate; }
};
document.dispatchEvent(new CustomEvent("st3d:ready"));
}
