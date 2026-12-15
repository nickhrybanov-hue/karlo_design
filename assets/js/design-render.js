/* Karlo_design — product photos of the design search: each version is rendered from its real model (the same outlines that go
   to the laser), one shared WebGL renderer off screen, one picture at a time (phones keep up), warm paper background,
   soft key light and shadow, 3/4 view; a box with compartments shows its lid half open, a chest its top drawer out.
   window.KDR.render(version, {w, h}) → Promise<dataURL>; KDR.ok = false when WebGL is not there. Pictures are cached by key. */
import * as THREE from "./vendor/three.module.min.js";
import {RoomEnvironment} from "./vendor/RoomEnvironment.js";
import {makeBox, LID_MAX} from "./box3d-parts.js?v=dg1b";

let R = null, scene, camera, sun, fill, rim, ground, ready = false;
const cache = new Map();
function setup(){
  if(R) return true;
  const cv = document.createElement("canvas");
  try{ R = new THREE.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true}); }catch(e){ R = null; return false; }
  R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .45;
  /* warm paper backdrop: light in the middle, a touch darker at the edges, like a product photo */
  const bc = document.createElement("canvas"); bc.width = bc.height = 512; const g = bc.getContext("2d");
  const gr = g.createRadialGradient(256, 210, 30, 256, 256, 380); gr.addColorStop(0, "#f7efe2"); gr.addColorStop(.55, "#e9dcc6"); gr.addColorStop(1, "#c9b393");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; scene.background = bt;
  camera = new THREE.PerspectiveCamera(28, 4 / 3, 1, 10000);
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6b5238, 1.0));
  sun = new THREE.DirectionalLight(0xfff0dc, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0015; sun.shadow.normalBias = .5; sun.shadow.radius = 9;
  scene.add(sun, sun.target);
  fill = new THREE.DirectionalLight(0xdfe6ff, .5); scene.add(fill);
  rim = new THREE.DirectionalLight(0xffe2b0, .7); scene.add(rim);
  ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({opacity:.26}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  return true;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* camera from the front-right, a little above; distance so the object fills ~84 % of the picture */
function frame(obj, w, h, view){
  obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(obj), c = bb.getCenter(V()), sz = bb.getSize(V()), Rm = Math.max(sz.x, sz.y, sz.z);
  camera.aspect = w / h; camera.near = Rm / 40; camera.far = Rm * 40; camera.updateProjectionMatrix();
  /* views of the KForge models (nose at −X): front, side, top, 3/4 from the front-left */
  const VW = {front:[-Math.PI / 2, 1.42], side:[0, 1.5], top:[0, .04], q34:[-.85, 1.08]}, [th, ph] = VW[view] || [.62, 1.08], dir = V(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
  const pts = []; for(let i = 0; i < 8; i++) pts.push(V(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z));
  let dist = Rm * 2.6;
  for(let k = 0; k < 4; k++){
    camera.position.copy(c).addScaledVector(dir, dist); camera.lookAt(c); camera.updateMatrixWorld(true);
    let ex = 0; pts.forEach(p => { const q = p.clone().project(camera); ex = Math.max(ex, Math.abs(q.x), Math.abs(q.y) * 1.08); });
    dist *= ex / .84;
  }
  camera.position.copy(c).addScaledVector(dir, dist); camera.lookAt(c);
  const S = Rm * 1.6;
  sun.position.set(c.x - S * .6, S * 2.6, c.z + S * .9); sun.target.position.copy(c);
  Object.assign(sun.shadow.camera, {left:-S, right:S, top:S, bottom:-S, near:S * .1, far:S * 6}); sun.shadow.camera.updateProjectionMatrix();
  fill.position.set(c.x + S, S * .5, c.z + S * .4); rim.position.set(c.x + S * .3, S * .8, c.z - S * 1.4);
  ground.scale.set(S * 10, S * 10, 1); ground.position.y = bb.min.y;
}
async function object(v){
  if(v.go === "box"){
    const st = v.state, wood = st.wood || "birch";
    let font = null;
    if(st.text && st.text.trim() && st.faces && st.faces.length){ try{ font = await KDBox.loadFont(st.font); }catch(e){ font = null; } }
    const img = await KDBox.loadImg(KDBox.WOODS[wood].img);
    const M = KDBox.model(st, font), B = makeBox(M, img, wood);
    if(B.lid) B.lid.rotation.x = -(st.dv.length || st.dh.length ? .55 : .2) * LID_MAX;
    if(B.drawers.length){ const g = B.drawers[B.drawers.length - 1]; g.position.y = -.6 * g.userData.max; }
    const holder = new THREE.Group(); holder.add(B.root);
    return {obj:holder, drop:() => B.disposables.forEach(d => d.dispose())};
  }
  if(!window.ST3D) throw new Error("no studio 3D");
  await ST3D.wood;
  const p = Object.assign({}, v.params, {lang:"en"}), m = v.go === "forge" ? v.model : STM.build(v.kind, p);
  const g = ST3D.meshes(m, {wood:p.wood, wheel:p.wheel, lit:true});
  /* parts cast their shadow on the table but not on each other: phones (iPhone GPUs) turned self-shadowed laser edges black */
  g.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = false; } });
  const holder = new THREE.Group(); holder.add(g); holder.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(V());
  g.position.set(-c.x, -bb.min.y, -c.z);
  return {obj:holder, drop:() => ST3D.drop(g)};
}
let chain = Promise.resolve();
function render(v, opt){
  opt = opt || {};
  const w = opt.w || 800, h = opt.h || 600, key = v.key + "|" + w + "x" + h + "|" + (opt.view || "");
  if(cache.has(key)) return Promise.resolve(cache.get(key));
  const job = chain.then(async () => {
    if(cache.has(key)) return cache.get(key);
    if(!setup()) throw new Error("WebGL");
    const {obj, drop} = await object(v);
    scene.add(obj); R.setSize(w, h, false); frame(obj, w, h, opt.view || (v.go === "forge" ? "q34" : ""));
    R.render(scene, camera);
    const url = R.domElement.toDataURL("image/jpeg", .86);
    scene.remove(obj); drop();
    cache.set(key, url);
    await new Promise(r => setTimeout(r, 0));   /* let the page breathe between pictures */
    return url;
  });
  chain = job.catch(() => {});
  return job;
}
/* one assembly step (kd-plan.js): the whole model frames the camera so every step is seen the same way; parts not yet built are hidden,
   the parts of this step glow gold; returns the picture and where each new part's number goes (px). KDR.shot(model, {show, hl, w, h}) */
function shot(model, opt){
  const w = opt.w || 640, h = opt.h || 480;
  const job = chain.then(async () => {
    if(!setup()) throw new Error("WebGL");
    if(!window.ST3D) throw new Error("no studio 3D");
    await ST3D.wood;
    const g = ST3D.meshes(model, {wood:opt.wood, wheel:opt.wheel, lit:false}), own = [];
    g.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = false; } });
    const holder = new THREE.Group(); holder.add(g); holder.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(V());
    g.position.set(-c.x, -bb.min.y, -c.z); holder.updateMatrixWorld(true);
    scene.add(holder); R.setSize(w, h, false);
    /* pad = an empty strip left and right for the numbers: the model is framed into the middle, the picture keeps its full width */
    const pad = Math.max(0, Math.min(opt.pad || 0, w / 4)); frame(holder, w - 2 * pad, h, opt.view || "");
    if(pad){ camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const show = new Set(opt.show || []), hl = new Set(opt.hl || []), pts = [];
    g.children.forEach((m, i) => {
      m.visible = show.has(i) || hl.has(i);
      if(hl.has(i)){
        m.material = m.material.map(x => { const y = x.clone(); y.emissive = new THREE.Color(0xd99a2b); y.emissiveIntensity = .55; own.push(y); return y; });
        const q = new THREE.Box3().setFromObject(m).getCenter(V()).project(camera);
        pts.push({i, x:(q.x + 1) / 2 * w, y:(1 - q.y) / 2 * h});
      }
    });
    R.render(scene, camera);
    const url = R.domElement.toDataURL("image/jpeg", .85);
    scene.remove(holder); ST3D.drop(g); own.forEach(x => x.dispose());
    await new Promise(r => setTimeout(r, 0));
    return {url, pts, w, h, pad};
  });
  chain = job.catch(() => {});
  return job;
}
/* assembly-guide callouts (owner: numbers never on the parts): the numbers stand in a neat column in the empty strip
   on the left and the right, sorted top to bottom so no lines cross, each joined to its part by a thin line with a dot;
   parts with the same number share one label. callouts({pts, w, h, pad}, i => number) → SVG to lay over the picture */
function callouts(r, no){
  if(!r || !r.pts || !r.pts.length) return "";
  const w = r.w, h = r.h, pad = r.pad || Math.round(w * .09), by = new Map();
  r.pts.forEach(p => { const n = no(p.i); if(n == null) return; const g = by.get(n) || {n, a:[]}; g.a.push(p); by.set(n, g); });
  const gs = [...by.values()].map(g => ({...g, x:g.a.reduce((s, p) => s + p.x, 0) / g.a.length, y:g.a.reduce((s, p) => s + p.y, 0) / g.a.length}));
  const L = [], Rt = [];
  gs.sort((a, b) => a.x - b.x).forEach(g => (g.x < w / 2 ? L : Rt).push(g));
  /* a crowded side hands its innermost labels to the other one */
  while(Math.abs(L.length - Rt.length) > 1 && Math.max(L.length, Rt.length) > 6){ if(L.length > Rt.length) Rt.unshift(L.pop()); else L.push(Rt.shift()); }
  const most = Math.max(L.length, Rt.length, 1), m = 8, rad = Math.max(10, Math.min(pad * .36, ((h - 2 * m) / most - 6) / 2)), gap = 2 * rad + 6;
  const col = (list, cx) => {
    list.sort((a, b) => a.y - b.y);
    const ys = list.map(g => Math.min(h - m - rad, Math.max(m + rad, g.y)));
    for(let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] + gap);
    if(ys.length && ys[ys.length - 1] > h - m - rad){ ys[ys.length - 1] = h - m - rad; for(let k = ys.length - 2; k >= 0; k--) ys[k] = Math.min(ys[k], ys[k + 1] - gap); }
    return list.map((g, k) => ({g, cx, cy:ys[k]}));
  };
  const items = [...col(L, pad / 2), ...col(Rt, w - pad / 2)], f = v => v.toFixed(1);
  let lines = "", halo = "", dots = "", tags = "";
  items.forEach(({g, cx, cy}) => g.a.forEach(p => {
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1, sx = cx + dx / d * rad, sy = cy + dy / d * rad;
    const seg = `M${f(sx)} ${f(sy)}L${f(p.x)} ${f(p.y)}`; halo += seg; lines += seg;
    dots += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="3.2"/>`;
  }));
  items.forEach(({g, cx, cy}) => { tags += `<g><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rad)}"/><text x="${f(cx)}" y="${f(cy)}" font-size="${f(rad * (String(g.n).length > 2 ? .8 : 1))}">${g.n}</text></g>`; });
  return `<svg class="kp-co" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="kp-co-h" d="${halo}"/><path class="kp-co-l" d="${lines}"/><g class="kp-co-d">${dots}</g><g class="kp-co-n">${tags}</g></svg>`;
}
const probe = (() => { try{ const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }catch(e){ return false; } })();
window.KDR = {render, shot, callouts, ok:probe, cache};
document.dispatchEvent(new CustomEvent("kdr:ready"));
