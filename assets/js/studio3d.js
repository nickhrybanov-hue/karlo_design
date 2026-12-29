/* Karlo_design — Workshop studio: the 3D view of a plywood model (three.js).
   Each part is its laser outline (studio-models.js) extruded by the plywood thickness: a real birch photo on the faces,
   laser-burnt edges with the ply layers, engraving burnt into the face itself (part.marks: lines, rings, plates, text).
   Parts with part.move belong to a moving group of model.moves: doors and hatches swing open, a ladder lifts,
   wheels turn — tap them. Only flat parts: nothing round is added (model.extras are ignored). Turn the model with a finger or the mouse, pinch to zoom. studio.js calls ST3D.show(model, look). */
import * as THREE from "./vendor/three.module.min.js";
import {OrbitControls} from "./vendor/OrbitControls.js";
import {RoomEnvironment} from "./vendor/RoomEnvironment.js";

const stage = document.getElementById("stStage");
let renderer = null;
const cv = document.createElement("canvas");
cv.className = "st-gl"; cv.setAttribute("role", "img");
try{ renderer = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true, preserveDrawingBuffer:true}); }catch(e){ renderer = null; }

if(!renderer || !stage){
  window.ST3D = null;
  document.dispatchEvent(new CustomEvent("st3d:fail"));
}else{
stage.appendChild(cv);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia("(pointer:coarse)").matches ? 1.75 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;   /* soft studio reflections, no hard plastic look */
scene.environmentIntensity = .55;
const camera = new THREE.PerspectiveCamera(30, 1, 5, 6000);
const hemi = new THREE.HemisphereLight(0xfff3e2, 0x4a3220, .8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0dc, 2.3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .4; sun.shadow.radius = 5; sun.shadow.autoUpdate = false;   /* the shadow is drawn again only when a part has moved: half the work of a frame */
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xc9d6ff, .45); scene.add(fill);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({opacity:.42}));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

cv.addEventListener("wheel", e => { if(!e.ctrlKey) e.stopImmediatePropagation(); }, {capture:true});   /* the wheel scrolls the page */
const controls = new OrbitControls(camera, cv);
controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = .09; controls.rotateSpeed = .8;
controls.minPolarAngle = .15; controls.maxPolarAngle = 1.52;
controls.autoRotate = true; controls.autoRotateSpeed = .7;
controls.addEventListener("start", () => { controls.autoRotate = false; wake(); });

/* ---------- plywood: the birch photo (walnut = the same grain, stained), burnt edges with the ply layers ---------- */
const birch = new Image(); let birchOK = false, woodReady = null;
const woodP = new Promise(r => { woodReady = r; });
birch.onerror = () => woodReady();
birch.onload = () => { woodReady(); birchOK = true; Object.values(mats).forEach(m => m.dispose()); for(const k in mats) delete mats[k]; for(const k in faceTex) delete faceTex[k]; if(current) show(current.model, Object.assign({}, current.look, {keepCam:true})); };
birch.src = "assets/img/birch.webp";
const MM = .11;                                   /* mm per photo pixel */
const TONE = {birch:null, walnut:"rgba(70,36,14,.62)"};
const BASE = {birch:"#dcc39a", walnut:"#6b4426"};
const faceTex = {};
function woodTex(kind){
  if(faceTex[kind]) return faceTex[kind];
  const c = document.createElement("canvas");
  if(birchOK){ c.width = birch.naturalWidth; c.height = birch.naturalHeight; } else { c.width = c.height = 64; }
  const g = c.getContext("2d"); g.fillStyle = BASE[kind] || BASE.birch; g.fillRect(0, 0, c.width, c.height);
  if(birchOK){ g.drawImage(birch, 0, 0); if(TONE[kind]){ g.globalCompositeOperation = "multiply"; g.fillStyle = TONE[kind]; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / (c.width * MM), 1 / (c.height * MM)); t.anisotropy = 8;
  return (faceTex[kind] = t);
}
const edgeTex = {};
function edgeMat(t){
  const key = "e" + t; if(mats[key]) return mats[key];
  const c = document.createElement("canvas"); c.width = 16; c.height = 96; const g = c.getContext("2d");
  const plies = t <= 2 ? 3 : 3, h = 96 / plies;
  for(let i = 0; i < plies; i++){
    const gr = g.createLinearGradient(0, i * h, 0, (i + 1) * h);
    gr.addColorStop(0, "#5a3418"); gr.addColorStop(.18, "#86552d"); gr.addColorStop(.5, "#946035"); gr.addColorStop(.82, "#82522b"); gr.addColorStop(1, "#5a3418");
    g.fillStyle = gr; g.fillRect(0, i * h, 16, h);
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1 / 8, 1 / t);
  edgeTex[key] = tx;
  /* a little own glow: a laser-cut edge stays warm brown in any light (never a black outline on phones) */
  return (mats[key] = new THREE.MeshStandardMaterial({map:tx, roughness:.92, metalness:0, emissive:new THREE.Color(0x5a3418), emissiveIntensity:.35}));
}
const SMALL = matchMedia("(pointer:coarse)").matches;   /* phones: lighter engraving textures */
const mats = {};
function faceMat(kind, glow){
  const key = kind + (glow ? "g" + glow : "");
  if(mats[key]) return mats[key];
  const m = new THREE.MeshStandardMaterial({map:woodTex(kind), roughness:.72, metalness:0});
  if(glow){ m.emissive = new THREE.Color(glow); m.emissiveIntensity = .55; m.emissiveMap = woodTex(kind); }
  return (mats[key] = m);
}

/* ---------- engraving: drawn into the face texture, in the part's own mm ---------- */
function burnt(g, k){
  g.strokeStyle = "rgba(58,28,8,.9)"; g.fillStyle = "rgba(58,28,8,.9)";
  g.shadowColor = "rgba(120,60,15,.45)"; g.shadowBlur = Math.max(1, .5 * k);
}
function drawMarks(g, marks, X, Y, k){
  burnt(g, k);
  marks.forEach(m => {
    g.lineWidth = Math.max(.7, (m.lw || .55) * 1.45) * k; g.lineCap = "round"; g.lineJoin = "round";
    if(m.k === "line" || m.k === "poly"){ g.beginPath(); m.pts.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); if(m.k === "poly") g.closePath(); m.fill ? g.fill() : g.stroke(); }
    else if(m.k === "rings"){ g.beginPath(); m.rings.forEach(r => { r.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); }); m.fill ? g.fill("evenodd") : g.stroke(); }   /* a picture: several rings, even-odd */
    else if(m.k === "circle"){ g.beginPath(); g.arc(X(m.x), Y(m.y), m.r * k, 0, Math.PI * 2); m.fill ? g.fill() : g.stroke(); }
    else if(m.k === "rect"){
      const r = Math.min(m.r || 0, m.w / 2, m.h / 2) * k, x = X(m.x), y = Y(m.y + m.h), w = m.w * k, h = m.h * k;
      g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); m.fill ? g.fill() : g.stroke();
    }else if(m.k === "shield"){   /* a fire-brigade badge: shield, cross, ring */
      const x = X(m.x), y = Y(m.y), r = m.r * k;
      g.beginPath(); g.moveTo(x - r * .85, y - r); g.lineTo(x + r * .85, y - r); g.lineTo(x + r * .85, y - r * .1);
      g.quadraticCurveTo(x + r * .8, y + r * .75, x, y + r * 1.1); g.quadraticCurveTo(x - r * .8, y + r * .75, x - r * .85, y - r * .1); g.closePath(); g.stroke();
      g.lineWidth = r * .22; g.beginPath(); g.moveTo(x, y - r * .65); g.lineTo(x, y + r * .55); g.moveTo(x - r * .5, y - r * .1); g.lineTo(x + r * .5, y - r * .1); g.stroke();
    }else if(m.k === "text"){
      const fs = m.size * k; g.font = `700 ${fs}px Manrope, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      const b = g.measureText(m.text), one = [...String(m.text)].length === 1;   /* a single letter stands by its own middle, as in the cutting files */
      g.fillText(m.text, X(m.x) + (one ? (b.actualBoundingBoxLeft - b.actualBoundingBoxRight) / 2 : 0), Y(m.y) + (one ? (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2 : fs * .04));
    }
  });
}
function markedMat(p, kind, glow){
  const marks = [...(p.marks || [])];
  if(p.engrave) marks.push({k:"text", text:p.engrave.text, x:p.engrave.x, y:p.engrave.y, size:p.engrave.size});
  if(p.hub) marks.push({k:"circle", x:0, y:0, r:4.8, lw:.7});
  if(!marks.length) return faceMat(kind, glow);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.outer.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const w = x1 - x0, h = y1 - y0, k = Math.max(3, Math.min(12, (SMALL ? 900 : 1400) / Math.max(w, h)));
  const c = document.createElement("canvas"); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
  const g = c.getContext("2d"); g.fillStyle = BASE[kind] || BASE.birch; g.fillRect(0, 0, c.width, c.height);
  if(birchOK){   /* the same grain as the plain faces: the photo at the same scale, shifted to the part's mm */
    const src = woodTex(kind).image, pat = g.createPattern(src, "repeat");
    if(pat.setTransform) pat.setTransform(new DOMMatrix().translate(-x0 * k, y1 * k).scale(MM * k, MM * k));
    g.fillStyle = pat; g.fillRect(0, 0, c.width, c.height);
  }
  drawMarks(g, marks, x => (x - x0) * k, y => (y1 - y) * k, k);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  tx.repeat.set(1 / w, 1 / h); tx.offset.set(-x0 / w, -y0 / h);
  const m = new THREE.MeshStandardMaterial({map:tx, roughness:.72, metalness:0});
  if(glow){ m.emissive = new THREE.Color(glow); m.emissiveIntensity = .55; m.emissiveMap = tx; }
  m.userData.own = true; return m;
}
const shapeOf = p => {
  const sh = new THREE.Shape(p.outer.map(([x, y]) => new THREE.Vector2(x, y)));
  (p.holes || []).forEach(h => sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))));
  return sh;
};
/* toothpicks that are the pins of a chain (kd-track.js): bought, not cut; part.sticks = [{x, y, z0, z1}] in the part's own mm */
const pickMat = new THREE.MeshStandardMaterial({color:0xe9cf9c, roughness:.65});
function sticks(p, mesh, move){ p.sticks.forEach(s => { const g = new THREE.CylinderGeometry(.9, .9, s.z1 - s.z0, 12); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, pickMat); m.position.set(s.x, s.y, (s.z0 + s.z1) / 2); m.castShadow = true; m.userData.stick = true; if(move) m.userData.move = move; mesh.add(m); }); }
/* a string (the bow of the crossbow): the child's own rubber bands, not cut; part.cords = [[[x, y, z], …], …] in the part's own mm */
const cordMat = new THREE.MeshStandardMaterial({color:0x8a3b1e, roughness:.8});
function cords(p, mesh, move){ p.cords.forEach(c => { const path = new THREE.CurvePath(); c.slice(1).forEach((v, i) => path.add(new THREE.LineCurve3(new THREE.Vector3(...c[i]), new THREE.Vector3(...v)))); const m = new THREE.Mesh(new THREE.TubeGeometry(path, (c.length - 1) * 4, .8, 8), cordMat); m.castShadow = true; m.userData.stick = true; if(move) m.userData.move = move; mesh.add(m); }); }
/* a plate with flex cuts bent over ribs (part.bend = {r, a}, the formula of kd-fit.js): the triangles of the flat plate are cut along x so that none runs straight
   across the curve (neighbours are cut at the same places: no cracks), then every point and every normal goes round. The texture keeps the flat mm: engraving bends too */
function bendGeo(g, p){
  const {r, a} = p.bend, L = r * a, n = Math.max(2, Math.ceil(2 * a / .05)), st = 2 * L / n, P = [], N = [], U = [], src = [g.attributes.position, g.attributes.normal, g.attributes.uv];
  const slab = x => x <= -L + 1e-6 ? -1 : x >= L - 1e-6 ? n : Math.min(n - 1, Math.floor((x + L) / st + 1e-6)), groups = g.groups.map(k => Object.assign({}, k));
  const put = v => { const f = Math.max(-a, Math.min(a, v[0] / r)), c = Math.cos(f), s = Math.sin(f), d = v[0] - f * r, q = r + v[2] - p.t / 2; P.push(q * s + d * c, v[1], q * c - d * s - r + p.t / 2); N.push(v[3] * c + v[5] * s, v[4], v[5] * c - v[3] * s); U.push(v[6], v[7]); };
  const half = (T, x, sg) => { const o = []; T.forEach((q, i) => { const w = T[(i + 1) % T.length], A = (q[0] - x) * sg, B = (w[0] - x) * sg; if(A >= -1e-7) o.push(q); if(A > 1e-7 && B < -1e-7 || A < -1e-7 && B > 1e-7) o.push(q.map((v, k) => v + (w[k] - v) * A / (A - B))); }); return o; };
  groups.forEach(k => { const at = P.length / 3; for(let i = k.start; i < k.start + k.count; i += 3){
      let T = [0, 1, 2].map(j => src.flatMap(s => Array.from({length:s.itemSize}, (_, c) => s.array[(i + j) * s.itemSize + c])));
      const x = T.map(v => v[0]), s0 = slab(Math.min(...x) + 2e-6), to = Math.max(s0, slab(Math.max(...x) - 2e-6)); for(let s = s0; s <= to && T.length > 2; s++){ const e = -L + st * (s + 1), F = s < to ? half(T, e, -1) : T; for(let j = 1; j + 1 < F.length; j++) [F[0], F[j], F[j + 1]].forEach(put); if(s < to) T = half(T, e, 1); } }
    k.start = at; k.count = P.length / 3 - at; });
  const o = new THREE.BufferGeometry(); [["position", P, 3], ["normal", N, 3], ["uv", U, 2]].forEach(([k, v, s]) => o.setAttribute(k, new THREE.Float32BufferAttribute(v, s))); groups.forEach(k => o.addGroup(k.start, k.count, k.materialIndex)); g.dispose(); return o;
}
function extrude(p){
  const g = new THREE.ExtrudeGeometry(shapeOf(p), {depth:p.t, bevelEnabled:false, curveSegments:10});
  const [caps, sides] = g.groups, half = caps.count / 2;
  g.clearGroups(); g.addGroup(0, half, 0); g.addGroup(half, half, 2); g.addGroup(sides.start, sides.count, 1);   /* 0 back, 2 front (engraved), 1 edges */
  return p.bend ? bendGeo(g, p) : g;
}

/* ---------- the model ---------- */
let warned = false, group = null, glowLight = null, lightOn = true, current = null, pivots = {}, hint = null;
function clear(){
  if(!group) return;
  group.traverse(o => {
    if(o.geometry) o.geometry.dispose();
    (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(m => { if(m.userData.own){ m.map && m.map.dispose(); m.dispose(); } });
  });
  scene.remove(group); group = null; glowLight = null; pivots = {};
}
const AX = {x:new THREE.Vector3(1, 0, 0), y:new THREE.Vector3(0, 1, 0), z:new THREE.Vector3(0, 0, 1)};
function show(model, look){
  const keep = {}; for(const k in pivots) keep[k] = {on:pivots[k].on, cur:pivots[k].cur, at:pivots[k].at || 0};
  const sameModel = current && current.model && model.moves && current.model.moves && Object.keys(model.moves).join() === Object.keys(current.model.moves).join();
  clear(); current = {model, look};
  group = new THREE.Group();
  const moves = model.moves || {};
  for(const k in moves){
    /* a move may ride on another one (the tank gun on its turret): its group sits in the parent's group */
    const mv = moves[k], g = new THREE.Group(), par = mv.parent && pivots[mv.parent];
    if(par){ g.position.set(mv.origin[0] - par.origin[0], mv.origin[1] - par.origin[1], mv.origin[2] - par.origin[2]); par.g.add(g); }
    else { g.position.set(...mv.origin); group.add(g); }
    pivots[k] = Object.assign({cur:0, on:false}, mv, sameModel && keep[k] ? keep[k] : {}, {g, home:null, axis:Array.isArray(mv.axis) ? new THREE.Vector3(...mv.axis).normalize() : AX[mv.axis || "y"]});
  }
  model.parts.forEach(p => {
    const kind = "birch" /* owner, Dec 15: birch only, no walnut anywhere */;
    const glow = p.mat === "glow" && lightOn ? model.light && model.light.color : 0;
    const mesh = new THREE.Mesh(extrude(p), [faceMat(kind, glow), edgeMat(p.t), markedMat(p, kind, glow)]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    if(p.sticks) sticks(p, mesh, p.move); if(p.cords) cords(p, mesh, p.move);
    const holder = new THREE.Group(); holder.add(mesh);
    const pv = p.move && pivots[p.move];
    holder.position.set(...p.pos); if(p.rot) holder.rotation.set(p.rot[0], p.rot[1], p.rot[2], p.rotOrder || "XYZ");
    if(pv){ holder.position.sub(new THREE.Vector3(...pv.origin)); pv.g.add(holder); mesh.userData.move = p.move; }
    else group.add(holder);
  });
  /* no volumes (the owner's standard): shafts are plywood strips among the parts; old round extras are ignored */
  if(model.extras && model.extras.length && !warned && /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname)){ warned = true; console.warn("ST3D: model.extras ignored (no cylinders) — make shafts with STM.mech.axle"); }
  if(model.light){
    glowLight = new THREE.PointLight(model.light.color, lightOn ? 2.2 : 0, model.size.h * 3, 1.4);
    glowLight.position.set(...model.light.pos); group.add(glowLight);
  }
  /* a machine shows at once what it can do: its handle turns by itself for a while (model.auto = the key; owner, Dec 23: «сразу появлялось восхищение») */
  if(model.auto && pivots[model.auto] && !sameModel && !look.keepCam && !reduce.matches){ for(const k in pivots) if(pivots[k].spin) pivots[k].on = true; autoOff = performance.now() + 24000; } else if(!model.auto) autoOff = 0;
  /* a cryptex shows itself: the rings run from wrong letters to the word one after another, the drawer comes out and goes home */
  if(model.demo && pivots[model.demo] && !sameModel && !look.keepCam && !reduce.matches){ const d = pivots[model.demo]; d.locks.forEach((k, i) => { const p = pivots[k]; p.cur = -p.step * (2 + (i * 3 + 1) % 5); p.wait = 700 + i * 450; }); d.show = 700 + d.locks.length * 450 + 900; }
  for(const k in pivots) pose(pivots[k]);
  /* sit the model on the floor, centred (measured closed, so opening a door does not move it) */
  const opened = {}; for(const k in pivots){ opened[k] = pivots[k].cur; pivots[k].cur = 0; pose(pivots[k]); }
  group.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(group), c = bb.getCenter(new THREE.Vector3());
  for(const k in pivots){ pivots[k].cur = opened[k]; pose(pivots[k]); }
  group.position.set(-c.x, -bb.min.y, -c.z);
  scene.add(group);
  const sz = bb.getSize(new THREE.Vector3()), R = Math.max(sz.x, sz.y, sz.z);
  ground.scale.set(R * 8, R * 8, 1);
  sun.position.set(R * 1.1, R * 2.4, R * 1.5); sun.target.position.set(0, 0, 0);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -R * 1.3; sc.right = sc.top = R * 1.3; sc.near = 1; sc.far = R * 6; sc.updateProjectionMatrix();
  fill.position.set(-R, R * .6, -R);
  if(!look.keepCam){
    const cx = (model.cam || {}).x || 0;   /* room on the side where something comes out (the drawer of the cryptex) */
    controls.target.set(cx, sz.y * .42, 0);
    const K = (model.cam || {}).k || 1, up = (model.cam || {}).up || .5;   /* a kit as deep as it is wide (the room) asks to stand further back */
    camera.position.set(cx + R * 1.3 * K, sz.y * .42 + R * up * K, R * 1.75 * K);   /* up: a bowl is looked into from higher (the stadiums) */
    controls.minDistance = R * 1.15; controls.maxDistance = R * 5;   /* a pinch never goes inside the model */
  }
  cv.setAttribute("aria-label", look.alt || "");
  const lit = model.light && lightOn;
  hemi.intensity = lit ? .35 : .8; sun.intensity = lit ? 1.1 : 2.3; scene.environmentIntensity = lit ? .25 : .55;
  if(!hint){ hint = document.createElement("div"); hint.className = "st-tap"; stage.appendChild(hint); }
  sun.shadow.needsUpdate = true; if(controls.autoRotate && !userSpin) turnTo = performance.now() + 9000;
  hint.textContent = look.tap || ""; hint.hidden = !(model.moves && Object.keys(model.moves).length && look.tap);
  wake();
}
function setLight(on){ lightOn = on; if(current) show(current.model, Object.assign({}, current.look, {keepCam:true})); }

/* ---------- moving parts ---------- */
const q = new THREE.Quaternion();
/* a move with a table (rods and levers of the park): its angle and its shift are read from it over one turn of its gear */
const tabAt = (T, th) => { const n = T.a.length - 1, u = ((th / (2 * Math.PI)) % 1 + 1) % 1 * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, g = v => v ? v[i] + (v[i + 1] - v[i]) * f : 0; return [g(T.a), g(T.x), g(T.y)]; };
function pose(p){ if(!p.tab){ p.g.quaternion.copy(q.setFromAxisAngle(p.axis, p.cur)); return; }
  const [a, x, y] = tabAt(p.tab, p.cur); if(!p.home) p.home = p.g.position.clone(); p.g.quaternion.copy(q.setFromAxisAngle(p.axis, a)); p.g.position.set(p.home.x + x, p.home.y + y, p.home.z); }
function animate(dt){
  let busy = false;
  for(const k in pivots){
    const p = pivots[k];
    if(p.follow) continue;   /* goes together with another one (the catch with the magazine) */
    if(p.spin){ if(p.on){ p.cur -= dt * 4.2 * (typeof p.spin === "number" ? p.spin : 1); pose(p); busy = true; } continue; }   /* spin: a number = speed ratio (gear trains) */
    if(p.after){ busy = true; if(p.after.cur > 0) continue; p.after = null; }
    if(p.wait > 0){ p.wait -= dt * 1000; busy = true; continue; }
    if(p.show){ p.show -= dt * 1000; busy = true; if(p.show <= 0){ if(!p.on){ p.on = true; p.show = 3200; } else { p.on = false; p.show = 0; } } }
    if(p.inside && p.on && pivots[p.inside].cur < pivots[p.inside].far * .97){ busy = true; continue; }   /* the lid waits until the drawer is right out */
    if(p.jam && p.on && (p.far || p.open) * p.jam / p.tab.x[1] - p.cur < .004){ p.on = false; busy = true; }   /* locked: it moves as far as the tooth lets it and springs back */
    const to = p.step ? p.step * (p.at || 0) : p.on ? p.jam ? (p.far || p.open) * p.jam / p.tab.x[1] : p.far && Object.values(pivots).some(q => q.inside === k && (q.on || q.cur > 0)) ? p.far : p.open : 0, d = to - p.cur;
    if(Math.abs(d) > .002){ p.cur += d * Math.min(1, dt * 6); pose(p); busy = true; }
    else if(p.cur !== to){ p.cur = to; pose(p); }
    if(p.step && p.at >= p.n && p.cur === to){ p.at -= p.n; p.cur = p.step * p.at; pose(p); }   /* once round = home */
    if(p.pulse && p.on && Math.abs(p.open - p.cur) < p.open * .02){ p.on = false; busy = true; }   /* pulled back, it runs home by itself (the bolt) */
  }
  for(const k in pivots){ const p = pivots[k], q = p.follow && pivots[p.follow]; if(q && p.cur !== q.cur){ p.cur = q.cur; pose(p); } }
  return busy;
}
const JAM = 1, LURE = 2.3;   /* mm a locked drawer gives; with every wrong ring on a false gate (p.lure) a little more */
/* a lid inside a drawer (move.inside = the key of the drawer): it closes first, then the drawer goes home */
function shut(key){ for(const k in pivots) if(pivots[k].inside === key){ pivots[k].on = false; if(pivots[k].cur > 0) pivots[key].after = pivots[k]; } }
function toggle(key){
  const p = pivots[key]; if(!p) return;
  if(p.step || p.locks){   /* the cryptex: a tap turns a ring by one letter; the drawer comes only when every ring is home */
    const D = p.locks ? p : Object.values(pivots).find(q => q.locks && q.locks.includes(key)); for(const k of D ? D.locks : []) pivots[k].wait = 0; if(D) D.show = 0;
    if(p.locks){ if(p.on){ p.on = false; shut(key); } else { const bad = p.locks.map(k => [k, ((pivots[k].at || 0) % pivots[k].n + pivots[k].n) % pivots[k].n]).filter(q => q[1]); p.jam = !bad.length ? 0 : p.lure && bad.every(q => (p.lure[q[0]] || []).includes(q[1])) ? LURE : JAM; p.on = true; } }
    else { p.at = (p.at || 0) + 1; if(D && (D.on || D.cur > 0)){ D.on = false; shut(Object.keys(pivots).find(k => pivots[k] === D)); p.after = D; } }   /* the teeth stand in the gates: first the drawer goes home, then the ring turns */
    if(hint) hint.classList.add("gone"); controls.autoRotate = false; wake(); return;
  }
  if(p.follow) return toggle(p.follow);
  if(p.inside && pivots[p.inside] && !(pivots[p.inside].on && !pivots[p.inside].jam)) return toggle(p.inside);   /* a tap on the lid of a closed drawer: first the drawer */
  if(p.needs && pivots[p.needs]) pivots[p.needs].on = false;   /* the bolt moves only when the lever is down */
  autoOff = 0;
  if(p.spin){ const on = !p.on; for(const k in pivots) if(pivots[k].spin) pivots[k].on = on; }
  else p.on = !p.on;
  if(hint) hint.classList.add("gone");
  controls.autoRotate = false; wake();
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null;
cv.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
cv.addEventListener("pointerup", e => {
  if(!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !group) return;
  const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(group, true).find(h => h.object.isMesh);
  if(hit && hit.object.userData.move) toggle(hit.object.userData.move);
});
cv.addEventListener("pointermove", e => {
  if(e.pointerType !== "mouse" || !group || !Object.keys(pivots).length) return;
  const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(group, true).find(h => h.object.isMesh);
  cv.style.cursor = hit && hit.object.userData.move ? "pointer" : "";
});

/* ---------- size & loop (sleeps when nothing moves or the view is off screen) ---------- */
function resize(){
  const r = stage.getBoundingClientRect(); if(!r.width) return;
  renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); wake();
}
new ResizeObserver(resize).observe(stage);
let raf = 0, idle = 0, visible = true, last = 0, turnTo = 0, userSpin = false, autoOff = 0;   /* turnTo: a new piece turns by itself for a while, then the page rests */
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
if(reduce.matches) controls.autoRotate = false;
function loop(now){
  raf = 0;
  const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
  if(autoOff && now > autoOff){ autoOff = 0; for(const k in pivots) if(pivots[k].spin) pivots[k].on = false; }
  if(turnTo && now > turnTo){ turnTo = 0; if(!userSpin) controls.autoRotate = false; }
  const moved = controls.update(), anim = animate(dt); if(anim) sun.shadow.needsUpdate = true;
  renderer.render(scene, camera);
  if(moved || anim || controls.autoRotate) idle = 0; else idle++;
  if(visible && !document.hidden && !gameOn() && idle < 30) raf = requestAnimationFrame(loop); else last = 0;
}
const gameOn = () => document.documentElement.classList.contains("kas-on");   /* the assembly game covers the page: this view rests */
document.addEventListener("kas:shut", () => wake());
function wake(){ idle = 0; if(!raf && visible && !gameOn()) raf = requestAnimationFrame(loop); }
new IntersectionObserver(es => { visible = es[0].isIntersecting; if(visible) wake(); }).observe(stage);
document.addEventListener("visibilitychange", wake);
resize();

/* the model as a plain group of meshes (no moving parts, no scene): the design search renders it with its own renderer.
   ST3D.meshes(model, look) → THREE.Group; ST3D.drop(group) frees what it owns; ST3D.wood = a promise: the birch photo is in */
function meshes(model, look){
  const g = new THREE.Group();
  model.parts.forEach(p => {
    const kind = "birch" /* owner, Dec 15: birch only, no walnut anywhere */;
    const glow = p.mat === "glow" && look.lit ? model.light && model.light.color : 0;
    const mesh = new THREE.Mesh(extrude(p), [faceMat(kind, glow), edgeMat(p.t), markedMat(p, kind, glow)]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    if(p.sticks) sticks(p, mesh); if(p.cords) cords(p, mesh);
    mesh.position.set(...p.pos); if(p.rot) mesh.rotation.set(p.rot[0], p.rot[1], p.rot[2], p.rotOrder || "XYZ");
    g.add(mesh);
  });
  return g;
}
function drop(g){
  g.traverse(o => { if(o.geometry) o.geometry.dispose();
    (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(m => { if(m.userData.own){ m.map && m.map.dispose(); m.dispose(); } }); });
}

window.ST3D = {
  meshes, drop, wood:woodP, root:() => group,
  /* the model alone on a transparent picture, seen from yaw / pitch, no perspective: {url, px = mm per pixel} («VR», kd-tryon.js) */
  cut(yaw, pitch){
    if(!group) return null; const W = 1200, b = new THREE.Box3().setFromObject(group), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2 * 1.04;
    const cam = new THREE.OrthographicCamera(-r, r, r, -r, 1, r * 6), e = Math.max(-1.4, Math.min(1.4, pitch)), off = [], size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
    cam.position.set(c.x + r * 3 * Math.sin(yaw) * Math.cos(e), c.y + r * 3 * Math.sin(e), c.z + r * 3 * Math.cos(yaw) * Math.cos(e)); cam.lookAt(c);
    scene.children.forEach(o => { if(o !== group && !o.isLight && o.visible){ o.visible = false; off.push(o); } });
    renderer.setPixelRatio(1); renderer.setSize(W, W, false); renderer.render(scene, cam); const url = cv.toDataURL("image/png");
    off.forEach(o => { o.visible = true; }); renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); renderer.render(scene, camera);
    return {url, px:2 * r / W};
  },
  show, setLight, get lightOn(){ return lightOn; },
  /* open or close every moving part at once (doors, hatch, ladder); wheels keep their own state */
  openAll(on){ for(const k in pivots) if(!pivots[k].spin && !pivots[k].step){ if(pivots[k].locks){ if(pivots[k].on !== !!on) toggle(k); } else if(!(on && pivots[k].inside)) pivots[k].on = on; } wake(); },
  toggle,
  state(key){ const p = pivots[key]; return p && {cur:p.cur, on:p.on, at:p.at || 0}; },   /* for the tests */
  /* turn a moving part to an angle (a «live» slider, e.g. the tank turret); 0 = home position */
  aim(key, a){ const p = pivots[key]; if(!p || p.spin) return; if(a){ p.open = a; p.on = true; } else { p.on = false; if(p.tap !== undefined) p.open = p.tap; } wake(); },   /* 0 = home; a tap then opens to `tap` */
  get moving(){ return Object.keys(pivots).length > 0; },
  /* a small picture of the current view for «My works» */
  snap(w){
    renderer.render(scene, camera);
    const c = document.createElement("canvas"), W = w || 320, H = Math.round(W * .75); c.width = W; c.height = H;
    const g = c.getContext("2d"), s = cv.width / cv.height > W / H ? H / cv.height : W / cv.width;
    g.fillStyle = "#16110c"; g.fillRect(0, 0, W, H);
    g.drawImage(cv, (W - cv.width * s) / 2, (H - cv.height * s) / 2, cv.width * s, cv.height * s);
    return c.toDataURL("image/jpeg", .82);
  },
  spin(on){ userSpin = !!on; controls.autoRotate = !!on && !reduce.matches; wake(); }
};
document.dispatchEvent(new CustomEvent("st3d:ready"));
}
