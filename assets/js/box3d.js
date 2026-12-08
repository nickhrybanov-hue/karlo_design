/* Karlo_design — real 3D preview for the box builder (box.html), three.js.
   Every part is the same outline that goes to the laser, extruded by the plywood thickness and put where
   it sits in the assembled box. Turn it with a finger or the mouse, pinch to zoom; tap the lid to open
   or close it, tap a drawer to pull it out or push it back. box.js calls BX3D.show(model, woodImage, wood). */
import * as THREE from "./vendor/three.module.min.js";
import {OrbitControls} from "./vendor/OrbitControls.js";

const stage = document.getElementById("bxStage");
const t_ = k => (window.KD ? KD.t(k) : k);
const cv = document.createElement("canvas");
cv.className = "bx-gl"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", t_("stage_alt"));

let renderer;
try{
  renderer = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true});
}catch(e){ renderer = null; }

if(renderer){
stage.insertBefore(cv, document.getElementById("bxPlan"));
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 5, 8000);
scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3a2614, 1.5));
const sun = new THREE.DirectionalLight(0xffe4bf, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .6; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xbfd0ff, .55); scene.add(fill);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({opacity:.5}));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

/* ---------- interaction ---------- */
cv.addEventListener("wheel", e => { if(!e.ctrlKey) e.stopImmediatePropagation(); }, {capture:true});   /* the wheel scrolls the page; pinch zooms */
const controls = new OrbitControls(camera, cv);
controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = .09; controls.rotateSpeed = .8;
controls.minPolarAngle = .12; controls.maxPolarAngle = 1.52;

const hint = document.createElement("div");
hint.className = "bx3-hint"; hint.hidden = true; hint.innerHTML = `<i aria-hidden="true"></i><span></span>`;
const rot = document.createElement("div");
rot.className = "bx3-rot"; rot.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg><span></span>`;
const tog = document.createElement("button");
tog.type = "button"; tog.className = "bx3-tog";
stage.append(hint, rot, tog);

let active = false, inView = true, needs = true, model = null, root = null, sizeKey = "", touched = false, tapped = false;
let lid = null, drawers = [], lidOpen = false, lidT = 0, hover = null;
const disposables = [];

/* ---------- materials ---------- */
const texCache = new Map();
function woodTex(img){
  if(!img) return null;
  if(!texCache.has(img)){
    const tx = new THREE.Texture(img); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace;
    tx.repeat.set(1 / (img.naturalWidth * .11), 1 / (img.naturalHeight * .11)); tx.anisotropy = 8; tx.needsUpdate = true;
    texCache.set(img, tx);
  }
  return texCache.get(img);
}
let M0 = null;
function baseMats(img, walnut){
  const map = woodTex(img);
  return {
    wood:new THREE.MeshStandardMaterial({map, color:map ? (walnut ? 0xb89a80 : 0xffffff) : (walnut ? 0x5b3b28 : 0xdcc39a), roughness:.82, metalness:0}),
    edge:new THREE.MeshStandardMaterial({color:walnut ? 0x1c100a : 0x6e4526, roughness:.95, metalness:0})
  };
}
/* the engraved face of a part: wood, then the burnt pattern / letters, painted into its own texture */
function engraved(pt, list, img, walnut){
  const k = Math.max(2, Math.min(8, 1536 / Math.max(pt.w, pt.h))), c = document.createElement("canvas");
  c.width = Math.ceil(pt.w * k); c.height = Math.ceil(pt.h * k);
  const x = c.getContext("2d"); x.scale(k, k);
  x.fillStyle = walnut ? "#5b3b28" : "#dcc39a"; x.fillRect(0, 0, pt.w, pt.h);
  if(img){ const pat = x.createPattern(img, "repeat"); if(pat.setTransform) pat.setTransform(new DOMMatrix().scale(.11)); x.fillStyle = pat; x.fillRect(0, 0, pt.w, pt.h); }
  if(walnut){ x.globalCompositeOperation = "multiply"; x.fillStyle = "#b89a80"; x.fillRect(0, 0, pt.w, pt.h); x.globalCompositeOperation = "source-over"; }
  list.forEach(([d, rule]) => {
    if(!d) return; const P = new Path2D(d);
    x.save(); x.shadowColor = walnut ? "rgba(0,0,0,.55)" : "rgba(110,55,15,.5)"; x.shadowBlur = .7 * k;
    x.fillStyle = walnut ? "rgba(10,4,1,.95)" : "rgba(58,28,8,.86)"; x.fill(P, rule); x.restore();
    x.save(); x.globalCompositeOperation = "multiply"; x.fillStyle = walnut ? "rgba(40,20,10,.5)" : "rgba(90,50,20,.3)"; x.fill(P, rule); x.restore();
  });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = false; tx.anisotropy = 8;
  tx.repeat.set(1 / pt.w, 1 / pt.h);
  disposables.push(tx);
  return new THREE.MeshStandardMaterial({map:tx, roughness:.82, metalness:0});
}

/* ---------- parts ---------- */
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], nY = [0, -1, 0], nZ = [0, 0, -1];
const V2 = ([x, y]) => new THREE.Vector2(x, y);
function geometry(pt, cache, t){
  if(cache.has(pt)) return cache.get(pt);
  const sh = new THREE.Shape(pt.pts.map(V2));
  (pt.holes || []).forEach(h => sh.holes.push(new THREE.Path(h.map(V2))));
  if(pt.hole){ const [hx, hy, r] = pt.hole, h = new THREE.Path(); h.absarc(hx, hy, r, 0, Math.PI * 2, true); sh.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(sh, {depth:t, bevelEnabled:false, curveSegments:24});
  /* ExtrudeGeometry puts both caps in group 0: split it, so the outer and the inner face can differ */
  const [caps, sides] = g.groups, half = caps.count / 2;
  g.clearGroups(); g.addGroup(0, half, 0); g.addGroup(half, half, 2); g.addGroup(sides.start, sides.count, 1);
  cache.set(pt, g); disposables.push(g);
  return g;
}
/* a part lies in its own (u, v) plane, y down like the cut file; O = corner in box mm, U / V = where u / v point, N = thickness */
function slab(parent, ctx, pt, O, U, V, N, face){
  const {mats, cache, t} = ctx;
  const cap = face ? face.mat : mats.wood, inner = mats.wood;
  const mesh = new THREE.Mesh(geometry(pt, cache, t), face && face.outer === "top" ? [inner, mats.edge, cap] : [cap, mats.edge, inner]);
  mesh.matrixAutoUpdate = false;
  mesh.matrix.set(U[0], V[0], N[0], O[0], U[1], V[1], N[1], O[1], U[2], V[2], N[2], O[2], 0, 0, 0, 1);
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.tag = TAG; mesh.userData.eng = ENG; mesh.userData.m0 = mesh.material; ENG = "";
  parent.add(mesh);
  return mesh;
}
/* a lid or a drawer has its own copies of the materials, so it can glow alone */
function own(ctx){
  const m = {wood:ctx.mats.wood.clone(), edge:ctx.mats.edge.clone()};
  disposables.push(m.wood, m.edge);
  return Object.assign({}, ctx, {mats:m});
}
const glowMats = g => { const out = []; g.traverse(o => { if(o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if(!out.includes(m)) out.push(m); }); }); return out; };

let TAG = "", ENG = "";
function build(M, img, wood){
  if(root){ scene.remove(root); }
  selMats.forEach(m => m.dispose()); selMats.clear();
  disposables.splice(0).forEach(d => d.dispose());
  const {p, parts} = M, walnut = wood === "walnut", t = p.t;
  const mats = baseMats(img, walnut); disposables.push(mats.wood, mats.edge);
  const ctx = {mats, cache:new Map(), t};
  const face = (pt, list, outer) => list.some(([d]) => d) ? {mat:engraved(pt, list, img, walnut), outer} : null;
  /* a wall that can carry the text: a turned-over part (pt.mir) starts at the far end of U and runs back */
  const put = (parent, c, f, O, U, V, N, outer) => {
    const pt = M.fp[f], e = M.eng[f];
    if(pt.mir){ O = O.map((v, i) => v + pt.w * U[i]); U = U.map(v => -v); }
    ENG = f; return slab(parent, c, pt, O, U, V, N, face(pt, [[e.pat, "evenodd"], [e.text]], outer));
  };
  root = new THREE.Group(); root.matrixAutoUpdate = false;
  root.matrix.set(1, 0, 0, -p.W / 2, 0, 0, 1, 0, 0, -1, 0, p.D / 2, 0, 0, 0, 1);   /* box mm (x right, y back, z up) → scene */
  lid = null; drawers = [];
  if(p.type === "chest"){
    const {W, D, H, Wd, Dd, Hd, c, hr} = p;
    TAG = "top"; put(root, ctx, "lid", [0, D, H - t], X, nY, Z, "top");
    TAG = "bottom"; put(root, ctx, "bottom", [0, D, 0], X, nY, Z, "bottom");
    TAG = "back"; put(root, ctx, "back", [0, D - t, H], X, nZ, Y, "top");
    TAG = "sideL"; put(root, ctx, "left", [0, 0, H], Y, nZ, X, "bottom"); TAG = "sideR"; put(root, ctx, "right", [W - t, 0, H], Y, nZ, X, "top");
    TAG = "shelf"; parts.shelves.forEach(s => slab(root, ctx, s, [0, 0, s.z - t], X, Y, Z));
    TAG = "rail"; parts.rails.forEach(r => slab(root, ctx, r, [r.x - t / 2, 2, r.z + hr], Y, nZ, X));
    const top = parts.drawers.length - 1, Xl = t + c;
    parts.drawers.forEach((d, i) => {
      const g = new THREE.Group(), o = own(ctx), z = d.z; TAG = "drawer";
      if(i === top) put(g, o, "front", [Xl, 0, z + Hd], X, nZ, Y, "bottom"); else slab(g, o, d.front, [Xl, 0, z + Hd], X, nZ, Y);
      slab(g, o, d.back, [Xl, Dd - t, z + Hd], X, nZ, Y);
      slab(g, o, d.side, [Xl, 0, z + Hd], Y, nZ, X); slab(g, o, d.side, [Xl + Wd - t, 0, z + Hd], Y, nZ, X);
      slab(g, o, d.bottom, [Xl, 0, z], X, Y, Z);
      if(p.hdl){ TAG = "handle"; const h = p.hdl; slab(g, o, h, [Xl + (Wd - h.w) / 2, -h.Hh, z + Hd - p.hv - t / 2], X, Y, Z); TAG = "drawer"; }
      const prev = model && model.p.type === "chest" ? drawerState[i] : null;
      const st = prev || {open:false, v:0};
      g.userData = {act:"dr", i, st, mats:glowMats(g), max:Dd * .55, at:[Xl + Wd / 2, 0, z + Hd * .55]};
      g.position.y = -st.v * g.userData.max;
      root.add(g); drawers.push(g);
    });
    drawerState = drawers.map(g => g.userData.st);
  }else{
    const {W, D, H, Hf, Hb, Dl, c, m, ya, za, hd} = p, cl = .2;
    TAG = "bottom"; put(root, ctx, "bottom", [0, 0, 0], X, Y, Z, "bottom");
    TAG = "front"; put(root, ctx, "front", [0, 0, Hf], X, nZ, Y, "bottom");
    TAG = "back"; put(root, ctx, "back", [0, D - t, Hb], X, nZ, Y, "top");
    TAG = "sideL"; put(root, ctx, "left", [0, 0, H], Y, nZ, X, "bottom"); TAG = "sideR"; put(root, ctx, "right", [W - t, 0, H], Y, nZ, X, "top");
    parts.divs.forEach(d => (TAG = "d" + d.dir) === "dv"
      ? slab(root, ctx, d, [t + d.at - t / 2, t + cl, t + hd], Y, nZ, X)
      : slab(root, ctx, d, [t + cl, t + d.at - t / 2, t + hd], X, nZ, Y));
    TAG = "lid"; lid = new THREE.Group(); lid.position.set(0, ya, za);     /* the hinge axis */
    const lo = own(ctx); put(lid, lo, "lid", [c, Dl - ya, H - m - t - za], X, nY, Z, "top");
    if(p.hdl){ TAG = "handle"; const h = p.hdl; slab(lid, lo, h, [(W - h.w) / 2, p.hf - t / 2 - ya, H - m + h.Hh - za], X, nZ, Y); }
    lid.userData = {act:"lid", mats:glowMats(lid), at:[W / 2, (Dl - ya) / 2 - Dl / 2, -t / 2]};
    lid.rotation.x = -lidT * LID_MAX;
    root.add(lid);
  }
  scene.add(root);
  root.updateMatrixWorld(true);
  applySel();
}
let drawerState = [];
/* engraving mode: every wall that can carry the text glows faintly, the chosen ones more, the one being placed pulses */
let engMode = false, engFaces = [], engAct = null, lookTo = null;
const selMats = new Map(), GLOW = [0, .1, .24, .3];
const glowOf = (m, lv) => { const k = m.uuid + lv;
  if(!selMats.has(k)){ const c = m.clone(); c.emissive = new THREE.Color(.95, .62, .2); c.emissiveIntensity = GLOW[lv]; c.userData.lv = lv; selMats.set(k, c); }
  return selMats.get(k); };
function applySel(){
  if(!root) return;
  root.traverse(o => { if(!o.isMesh) return; const e = engMode && o.userData.eng;
    const lv = !e ? 0 : e === engAct ? 3 : engFaces.includes(e) ? 2 : 1;
    o.material = lv ? o.userData.m0.map(m => glowOf(m, lv)) : o.userData.m0; });
  needs = true;
}
const VIEWS = {lid:[.3, .62], front:[.32, 1.22], back:[Math.PI - .32, 1.22], right:[1.25, 1.2], left:[-1.25, 1.2], bottom:[.4, 2.42]};
const LID_MAX = THREE.MathUtils.degToRad(104);

/* ---------- camera ---------- */
function frame(p, keepDir){
  const {W, D, H} = p, w = cv.clientWidth || 1, h = cv.clientHeight || 1;
  camera.aspect = w / h;
  /* fit the box with the lid open and the drawers out, so nothing leaves the picture when they move */
  const keep = [lid && lid.rotation.x].concat(drawers.map(g => g.position.y));
  if(lid) lid.rotation.x = -LID_MAX; drawers.forEach(g => { g.position.y = -g.userData.max; });
  root.updateMatrixWorld(true);
  const sph = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
  if(lid) lid.rotation.x = keep[0]; drawers.forEach((g, i) => { g.position.y = keep[i + 1]; });
  root.updateMatrixWorld(true);
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * camera.aspect);
  const dist = sph.radius / Math.sin(Math.min(vf, hf)) * .9;
  const target = sph.center.clone();
  let dir;
  if(keepDir) dir = camera.position.clone().sub(controls.target).normalize();
  else { const th = .62, ph = 1.02; dir = new THREE.Vector3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)); }
  controls.target.copy(target); camera.position.copy(target).addScaledVector(dir, dist);
  controls.minDistance = dist * .45; controls.maxDistance = dist * 2.6;
  camera.near = dist / 50; camera.far = dist * 10; camera.updateProjectionMatrix(); controls.update();
  /* light and shadow follow the box size */
  const S = Math.max(W, D, H) * 1.6;
  sun.position.set(-S * .55, S * 1.5, S * 1.05); sun.target.position.set(0, 0, 0);
  Object.assign(sun.shadow.camera, {left:-S, right:S, top:S, bottom:-S, near:S * .2, far:S * 5}); sun.shadow.camera.updateProjectionMatrix();
  fill.position.set(S, S * .6, -S);
  ground.scale.set(S * 8, S * 8, 1);
}
function resize(){
  const w = stage.clientWidth, h = stage.clientHeight; if(!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix(); needs = true;
}
new ResizeObserver(() => { resize(); if(model && !touched) frame(model.p, false); }).observe(stage);
new IntersectionObserver(es => { inView = es[0].isIntersecting; }).observe(stage);

/* ---------- picking ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e){
  if(!root) return null;
  const r = cv.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(root, true)[0];
  for(let o = hit && hit.object; o; o = o.parent) if(o.userData && o.userData.act) return o;
  return null;
}
function pickEng(e){
  if(!root) return null;
  const r = cv.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(root, true)[0];
  return hit && hit.object.userData.eng || null;
}
function toggle(g){
  if(g === lid) lidOpen = !lidOpen;
  else g.userData.st.open = !g.userData.st.open;
  tapped = true; hint.hidden = true; label(); needs = true;
}
let down = null;
cv.addEventListener("pointerdown", e => { down = {x:e.clientX, y:e.clientY, t:performance.now()}; });
cv.addEventListener("pointerup", e => {
  if(!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if(moved > 7){ if(!touched){ touched = true; rot.classList.add("gone"); } return; }
  if(dt > 600) return;
  if(engMode){ const k = pickEng(e); if(k){ document.dispatchEvent(new CustomEvent("bx3d:pick", {detail:k})); } return; }
  const g = pick(e); if(g) toggle(g);
});
cv.addEventListener("pointermove", e => {
  if(e.pointerType !== "mouse" || e.buttons) return;
  if(engMode){ cv.style.cursor = pickEng(e) ? "pointer" : ""; return; }
  const g = pick(e); if(g !== hover){ hover = g; cv.style.cursor = g ? "pointer" : ""; needs = true; }
});
cv.addEventListener("pointerleave", () => { if(hover){ hover = null; needs = true; } });
tog.addEventListener("click", () => {
  if(lid) lidOpen = !lidOpen;
  else { const open = !drawers.some(g => g.userData.st.open); drawers.forEach(g => { g.userData.st.open = open; }); }
  tapped = true; hint.hidden = true; label(); needs = true;
});
function anyOpen(){ return lid ? lidOpen : drawers.some(g => g.userData.st.open); }
function label(){
  const open = anyOpen();
  tog.classList.toggle("open", open);
  tog.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${lid ? (open ? '<path d="M4 19h16M5 15h14"/>' : '<path d="M4 19h16M6 15l13-7"/>') : (open ? '<path d="M4 6h16v12H4zM4 12h16"/>' : '<path d="M4 6h16v12H4zM4 12h16M9 12v5h10"/>')}</svg><span>${t_(open ? "g_close" : "g_open")}</span>`;
  hint.querySelector("span").textContent = t_(lid ? "g_lid" : "g_dr");
  rot.querySelector("span").textContent = t_("g_rot");
  cv.setAttribute("aria-label", t_("stage_alt"));
}
if(window.KD) KD.onLang(label);

/* ---------- loop ---------- */
const v3 = new THREE.Vector3();
let last = performance.now();
function tick(now){
  requestAnimationFrame(tick);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if(!active || !inView || !root) return;
  let dirty = controls.update() || needs; needs = false;
  const ease = 1 - Math.exp(-dt * 7.5);
  if(lid){
    const to = lidOpen ? 1 : 0;
    if(Math.abs(to - lidT) > .0005){ lidT += (to - lidT) * ease; if(Math.abs(to - lidT) < .001) lidT = to; lid.rotation.x = -lidT * LID_MAX; dirty = true; }
  }
  drawers.forEach(g => { const st = g.userData.st, to = st.open ? 1 : 0;
    if(Math.abs(to - st.v) > .0005){ st.v += (to - st.v) * ease; if(Math.abs(to - st.v) < .001) st.v = to; g.position.y = -st.v * g.userData.max; dirty = true; } });
  /* glow: a soft pulse on what can be tapped until the first tap, steady under the mouse */
  const targets = lid ? [lid] : drawers, pulse = !tapped ? .5 + .5 * Math.sin(now / 420) : 0;
  targets.forEach((g, i) => {
    const on = g === hover ? .32 : (!tapped && (lid || i === drawers.length - 1) ? .06 + .2 * pulse : 0);
    g.userData.mats.forEach(m => { if(m.emissiveIntensity !== on || !m.emissive.r){ m.emissive.setRGB(.95, .66, .26); m.emissiveIntensity = on; } });
  });
  if((!tapped && !engMode) || hover) dirty = true;
  if(engMode && selMats.size){ const v = .26 + .24 * (.5 + .5 * Math.sin(now / 380)); selMats.forEach(m => { if(m.userData.lv === 3) m.emissiveIntensity = v; }); dirty = true; }
  if(lookTo){
    const off = camera.position.clone().sub(controls.target), sp = new THREE.Spherical().setFromVector3(off);
    let dth = lookTo[0] - sp.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
    const dph = lookTo[1] - sp.phi, k = 1 - Math.exp(-dt * 5);
    sp.theta += dth * k; sp.phi += dph * k;
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sp)); dirty = true;
    if(Math.abs(dth) < .004 && Math.abs(dph) < .004) lookTo = null;
  }
  /* the «tap me» label follows the lid / the top drawer */
  if(!tapped && !engMode && targets.length){
    const g = targets[targets.length - 1], a = g.userData.at;
    v3.set(a[0], a[1], a[2]); g.localToWorld(v3);
    if(g === lid){ v3.set(model.p.W / 2, model.p.D * .45, model.p.H); root.localToWorld(v3); }
    v3.project(camera);
    hint.style.left = ((v3.x + 1) / 2 * cv.clientWidth) + "px"; hint.style.top = ((1 - v3.y) / 2 * cv.clientHeight) + "px";
    hint.hidden = false;
  }
  if(dirty) renderer.render(scene, camera);
}
requestAnimationFrame(tick);

window.BX3D = {
  root(){ return root; },
  show(M, img, wood){
    const key = [M.p.type, M.p.W, M.p.D, M.p.H].join();
    const typeChanged = !model || model.p.type !== M.p.type;
    if(typeChanged){ tapped = false; hover = null; lidOpen = false; lidT = 0; drawerState = []; }
    build(M, img, wood); model = M;
    if(typeChanged || key !== sizeKey){ resize(); frame(M.p, !typeChanged && touched); }
    sizeKey = key; label(); needs = true;
  },
  /* pictures for the printed assembly guide: steps = [{show:[tags], hi:[tags], lid:0..1, dr:0..1, th:angle}] */
  snap(M, img, wood, steps, opt){
    opt = opt || {};
    const keepM = model, w0 = stage.clientWidth, h0 = stage.clientHeight, keepPos = camera.position.clone(), keepT = controls.target.clone(), keepNF = [camera.near, camera.far];
    build(M, img, wood);
    const W = opt.w || 960, H = opt.h || 680; renderer.setPixelRatio(1); renderer.setSize(W, H, false); camera.aspect = W / H;
    const keepLid = lidT, keepDr = drawers.map(g => g.position.y);
    if(lid) lid.rotation.x = -LID_MAX; drawers.forEach(g => { g.position.y = -g.userData.max; });
    root.updateMatrixWorld(true);
    const sph = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
    const vf = THREE.MathUtils.degToRad(camera.fov) / 2, dist = sph.radius / Math.sin(vf) * .98;
    camera.near = dist / 50; camera.far = dist * 10; camera.updateProjectionMatrix();
    const bg = scene.background; scene.background = opt.bg === "none" ? null : new THREE.Color(opt.bg === undefined ? 0xf6f1e8 : opt.bg);
    const hiMat = new Map(), hi = m => { if(!hiMat.has(m)){ const c = m.clone(); c.emissive = new THREE.Color(.95, .6, .15); c.emissiveIntensity = .38; hiMat.set(m, c); } return hiMat.get(m); };
    const meshes = []; root.traverse(o => { if(o.isMesh) meshes.push([o, o.userData.m0 || o.material]); });
    const out = steps.map(st => {
      meshes.forEach(([o, m]) => { o.visible = st.show === "all" || st.show.includes(o.userData.tag); o.material = (st.hi || []).includes(o.userData.tag) ? m.map(hi) : m; });
      if(lid) lid.rotation.x = -(st.lid || 0) * LID_MAX;
      drawers.forEach(g => { g.position.y = -(st.dr || 0) * g.userData.max; });
      const th = st.th === undefined ? .62 : st.th, ph = st.ph === undefined ? .98 : st.ph, bx = new THREE.Box3();
      root.updateMatrixWorld(true);
      meshes.forEach(([o]) => { if(o.visible){ o.geometry.computeBoundingBox(); bx.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
      const c = bx.isEmpty() ? sph.center : bx.getCenter(new THREE.Vector3());
      camera.position.copy(c).addScaledVector(new THREE.Vector3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)), dist);
      camera.lookAt(c);
      renderer.render(scene, camera);
      const url = cv.toDataURL(opt.type || "image/jpeg", .86);
      return opt.px ? {url, px:2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / H} : url;
    });
    hiMat.forEach(m => m.dispose());
    meshes.forEach(([o, m]) => { o.visible = true; o.material = m; }); applySel();
    scene.background = bg;
    if(lid) lid.rotation.x = -keepLid * LID_MAX; drawers.forEach((g, i) => { g.position.y = keepDr[i]; });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w0, h0, false); camera.aspect = w0 / h0;
    camera.position.copy(keepPos); controls.target.copy(keepT); [camera.near, camera.far] = keepNF; camera.lookAt(keepT); camera.updateProjectionMatrix();
    if(keepM) model = keepM;
    needs = true;
    return out;
  },
  engrave(on, faces, act, look){
    engMode = !!on; engFaces = faces || []; engAct = act || null; const sel = engAct;
    controls.maxPolarAngle = engMode ? 2.75 : 1.52;
    if(engMode){ hint.hidden = true; hover = null; }
    else if(active) hint.hidden = tapped;
    if(engMode && look && VIEWS[sel]) lookTo = VIEWS[sel];
    if(!engMode) lookTo = null;
    applySel();
  },
  active(on){
    active = on; cv.hidden = !on; hint.hidden = !on || tapped || engMode; rot.hidden = !on; tog.hidden = !on;
    if(on){ resize(); needs = true; }
  }
};
document.dispatchEvent(new Event("bx3d:ready"));
}
