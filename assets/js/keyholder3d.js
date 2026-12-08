/* Karlo_design — 3D preview of the key holder (keyholder.html), three.js.
   Every part is its laser outline extruded by the plywood thickness and put where it is in the owner's model
   (model mm: X right, Y up, Z out of the wall). Engraving is painted on the part's face.
   keyholder.js calls KH3D.show(model); KH3D.snapshot() gives a PNG for the order. */
import * as THREE from "./vendor/three.module.min.js";
import {OrbitControls} from "./vendor/OrbitControls.js";

const stage = document.getElementById("khStage");
const cv = document.createElement("canvas");
cv.className = "kh-gl"; cv.setAttribute("role", "img");
cv.setAttribute("aria-label", (window.KD && KD.t("stage_alt")) || "3D preview");
let renderer = null;
try{ renderer = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true, preserveDrawingBuffer:true}); }catch(e){}

if(renderer){
stage.prepend(cv);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 5, 6000);
scene.add(new THREE.HemisphereLight(0xfff1dc, 0x3a2614, 1.6));
const sun = new THREE.DirectionalLight(0xffe4bf, 2.4); sun.position.set(260, 420, 620); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = sun.shadow.camera.bottom = -300; sun.shadow.camera.right = sun.shadow.camera.top = 300; sun.shadow.bias = -.0005;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xbfd0ff, .5); fill.position.set(-400, 100, 300); scene.add(fill);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({opacity:.28}));
wall.receiveShadow = true; scene.add(wall);

const controls = new OrbitControls(camera, cv);
controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = .09;
controls.minAzimuthAngle = -1.3; controls.maxAzimuthAngle = 1.3;
cv.addEventListener("wheel", e => { if(!e.ctrlKey) e.stopImmediatePropagation(); }, {capture:true});

const WOOD = 0xdcc39a, DARK = 0x4a2e1a, EDGE = 0x8a5a32;
/* birch texture, the same as the box builder; the UV of every face is its own mm */
const woodImg = new Image(); let woodTx = null;
woodImg.onload = () => {
  woodTx = new THREE.Texture(woodImg); woodTx.wrapS = woodTx.wrapT = THREE.RepeatWrapping; woodTx.colorSpace = THREE.SRGBColorSpace;
  woodTx.repeat.set(1 / (woodImg.naturalWidth * .11), 1 / (woodImg.naturalHeight * .11)); woodTx.anisotropy = 8; woodTx.needsUpdate = true;
  mWood.map = woodTx; mWood.color.set(0xffffff); mWood.needsUpdate = true;
  if(last) build(last);
};
woodImg.src = "assets/img/birch.webp";
const mWood = new THREE.MeshStandardMaterial({color:WOOD, roughness:.8, side:THREE.DoubleSide});
const mDark = new THREE.MeshStandardMaterial({color:DARK, roughness:.85, side:THREE.DoubleSide});
const mEdge = new THREE.MeshStandardMaterial({color:EDGE, roughness:.9, side:THREE.DoubleSide});
let root = null, framed = "", needs = true, last = null, hover = null, tapped = false;
const trash = [];

const bbox = loops => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; loops.forEach(l => l.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })); return {x0, y0, x1, y1, w:x1 - x0, h:y1 - y0}; };
const V2 = ([x, y]) => new THREE.Vector2(x, y);

/* engraved face: base colour + burnt shapes, in a texture whose UV is the outline's own mm */
function engravedMat(loops, b, base, mirror, face){
  const k = Math.max(2, Math.min(8, 2048 / Math.max(b.w, b.h))), c = document.createElement("canvas");
  c.width = Math.ceil(b.w * k); c.height = Math.ceil(b.h * k);
  const x = c.getContext("2d"); x.fillStyle = "#" + base.toString(16).padStart(6, "0"); x.fillRect(0, 0, c.width, c.height);
  if(base === WOOD && woodImg.complete && woodImg.naturalWidth){
    const pat = x.createPattern(woodImg, "repeat"); if(pat.setTransform) pat.setTransform(new DOMMatrix().scale(.11 * k));
    x.fillStyle = pat; x.fillRect(0, 0, c.width, c.height);
  }
  const P = new Path2D();
  loops.forEach(l => l.forEach(([px, py], i) => (i ? P.lineTo : P.moveTo).call(P, (px - b.x0) * k, (b.y1 - py) * k)));
  x.shadowColor = "rgba(110,55,15,.5)"; x.shadowBlur = .6 * k; x.fillStyle = "rgba(52,26,8,.9)"; x.fill(P, "evenodd");
  if(face && face.prev){   // the visitor's photo, engraved in the oval
    const X = (face.cx - b.x0) * k, Y = (b.y1 - face.cy) * k;
    x.save(); x.shadowColor = "transparent"; x.beginPath(); x.ellipse(X, Y, face.rx * k, face.ry * k, 0, 0, 7); x.clip();
    x.imageSmoothingEnabled = true; x.drawImage(face.prev, X - face.rx * k, Y - face.ry * k, 2 * face.rx * k, 2 * face.ry * k); x.restore();
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  tx.repeat.set(1 / b.w, 1 / b.h); tx.offset.set(-b.x0 / b.w, -b.y0 / b.h);
  trash.push(tx);
  const m = new THREE.MeshStandardMaterial({map:tx, roughness:.8, side:THREE.DoubleSide}); trash.push(m);
  return m;
}

function extrude(loops, t){
  const sh = new THREE.Shape(loops[0].map(V2)); loops.slice(1).forEach(h => sh.holes.push(new THREE.Path(h.map(V2))));
  const g = new THREE.ExtrudeGeometry(sh, {depth:t, bevelEnabled:false, curveSegments:12});
  const [caps, sides] = g.groups, half = caps.count / 2;
  g.clearGroups(); g.addGroup(0, half, 0); g.addGroup(half, half, 2); g.addGroup(sides.start, sides.count, 1);   // 0 back, 2 front, 1 edges
  trash.push(g); return g;
}
/* (u, v) plane of each axis: 2 -> (X, Y), 1 -> (X, Z), 0 -> (Z, Y); the thickness goes along the axis from w0 */
function place(mesh, axis, w0, off){
  const m = mesh.matrix; mesh.matrixAutoUpdate = false;
  if(axis === 2) m.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, w0, 0, 0, 0, 1);
  else if(axis === 1) m.set(1, 0, 0, 0, 0, 0, 1, w0, 0, 1, 0, 0, 0, 0, 0, 1);
  else m.set(0, 0, 1, w0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  if(off){ const e = m.elements; e[12] += off[0]; e[13] += off[1]; e[14] += off[2]; }
}

/* the bent front: profile in (X, Z), extruded along Y */
function bent(p){
  const B = p.bent, t = p.t, r0 = B.r_in, r1 = r0 + t, zc = B.z1 - t - r0, xl = B.x0 + t + r0, xr = B.x1 - t - r0, W = p.size[1];
  const pts = [], arc = (cx, r, a0, a1) => { for(let i = 0; i <= 16; i++){ const a = a0 + (a1 - a0) * i / 16; pts.push([cx + r * Math.cos(a), zc + r * Math.sin(a)]); } };
  pts.push([B.x0, B.z0]); arc(xl, r1, Math.PI, Math.PI / 2); arc(xr, r1, Math.PI / 2, 0); pts.push([B.x1, B.z0], [B.x1 - t, B.z0]);
  arc(xr, r0, 0, Math.PI / 2); arc(xl, r0, Math.PI / 2, Math.PI); pts.push([B.x0 + t, B.z0]);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(V2)), {depth:W, bevelEnabled:false}); trash.push(g);
  const mesh = new THREE.Mesh(g, [mWood, mEdge]); place(mesh, 1, B.y0); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.place = "front";
  const grp = new THREE.Group(); grp.add(mesh); if(p.off) grp.position.set(...p.off);
  if(p.engrave && p.engrave.length){   // text on the front of the top: a thin decal over the flat part
    const b = {x0:p.top0, x1:p.top0 + p.top, y0:0, y1:W, w:p.top, h:W};
    const d = new THREE.Mesh(new THREE.PlaneGeometry(p.top, W), engravedMat(p.engrave, b, WOOD)); trash.push(d.geometry);
    d.position.set(xl + p.top / 2, B.y0 + W / 2, B.z1 + .05); d.userData.place = "front"; grp.add(d);
    d.material.map.repeat.set(1, 1); d.material.map.offset.set(0, 0);
  }
  return grp;
}

const PLACE_OF = n => n === 7 ? "front" : n === 16 ? "back" : n === 13 ? "inside" : n >= 20 ? "cap" : null;
function build(model){
  last = model;
  if(root){ scene.remove(root); trash.splice(0).forEach(o => o.dispose && o.dispose()); }
  root = new THREE.Group();
  model.parts.forEach(p => {
    if(p.bent) return root.add(bent(p));
    const b = bbox(p.loops), base = p.dark ? DARK : WOOD;
    const front = (p.engrave && p.engrave.length) || p.faceImg ? engravedMat(p.engrave || [], b, base, false, p.faceImg) : (p.dark ? mDark : mWood);
    const back = p.engraveBack && p.engraveBack.length ? engravedMat(p.engraveBack, b, base) : (p.dark ? mDark : mWood);
    const mesh = new THREE.Mesh(extrude(p.loops, p.t), [back, mEdge, front]);
    place(mesh, p.axis, p.w0, p.off); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
    mesh.userData.place = PLACE_OF(p.n);
  });
  /* the parts a text can go on get their own materials, so they can glow on their own */
  root.traverse(o => { if(o.isMesh && o.userData.place){
    o.material = (Array.isArray(o.material) ? o.material : [o.material]).map(m => { const c = m.clone(); trash.push(c); return c; });
    if(o.material.length === 1) o.material = o.material[0];
  } });
  scene.add(root);
  const box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  wall.position.set(c.x, c.y, box.min.z - 1);
  const key = [Math.round(s.x / 20), Math.round(s.y / 20)].join();
  if(key !== framed){   // keep the person's view while only details change
    framed = key; controls.target.copy(c);
    const d = Math.max(s.x, s.y * 1.3) / (2 * Math.tan(camera.fov * Math.PI / 360)) * 1.25;
    camera.position.set(c.x + d * .28, c.y + d * .18, c.z + d * .94); camera.near = d / 50; camera.far = d * 10; camera.updateProjectionMatrix();
  }
  needs = true;
}

/* ---------- tap a part to put the text there (like the lid of the box builder) ---------- */
const hint = document.createElement("div");
hint.className = "bx3-hint"; hint.hidden = true; hint.innerHTML = `<i aria-hidden="true"></i><span></span>`;
stage.append(hint);
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e){
  if(!root) return null;
  const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObject(root, true)[0]; if(!h) return null;
  let pl = h.object.userData.place || null;
  if(pl === "inside" && last && h.point.y > last.top13 + 2) pl = "cap";   // the cap's back above the rear sheet
  return pl;
}
let down = null;
cv.addEventListener("pointerdown", e => { down = {x:e.clientX, y:e.clientY, t:performance.now()}; });
cv.addEventListener("pointerup", e => {
  if(!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 600){ down = null; return; }
  down = null; const pl = pick(e); if(!pl || !window.KH || !KH.setPlace) return;
  tapped = true; hint.hidden = true; KH.setPlace(pl); needs = true;
});
cv.addEventListener("pointermove", e => {
  if(e.pointerType !== "mouse" || e.buttons) return;
  const pl = pick(e); if(pl !== hover){ hover = pl; cv.style.cursor = pl ? "pointer" : ""; needs = true; }
});
cv.addEventListener("pointerleave", () => { if(hover){ hover = null; needs = true; } });
const v3 = new THREE.Vector3();
function glow(now){
  if(!root) return false;
  const sel = window.KH && KH.S ? KH.S.place : null, pulse = .5 + .5 * Math.sin(now / 380);
  root.traverse(o => {
    if(!o.isMesh || !o.userData.place) return;
    const pl = o.userData.place;
    const on = pl === hover ? .34 : pl === sel ? .1 + .22 * pulse : (!tapped && (pl === "front" || pl === "back") ? .04 + .14 * pulse : 0);
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.emissive.setRGB(.95, .64, .22); m.emissiveIntensity = on; });
  });
  const typed = !!(window.KH && KH.S && KH.S.text.trim());
  if(typed && !hint.hidden) hint.hidden = true;
  if(!tapped && !typed){   // the bubble over the bent front band
    const f = []; root.traverse(o => { if(o.isMesh && o.userData.place === "front") f.push(o); });
    if(f.length){
      new THREE.Box3().setFromObject(f[0]).getCenter(v3); v3.project(camera);
      hint.querySelector("span").textContent = (window.KD && KD.t("tap_txt")) || "Tap where the text goes";
      hint.style.left = ((v3.x + 1) / 2 * cv.clientWidth) + "px"; hint.style.top = ((1 - v3.y) / 2 * cv.clientHeight) + "px"; hint.hidden = false;
    }
  }
  return true;
}

function resize(){
  const w = stage.clientWidth, h = stage.clientHeight; if(!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); needs = true;
}
new ResizeObserver(resize).observe(stage);
controls.addEventListener("change", () => { needs = true; });
(function loop(now){ requestAnimationFrame(loop); const anim = glow(now || 0); controls.update(); if(needs || anim){ renderer.render(scene, camera); needs = false; } })();

window.KH3D = {
  show(m){ build(m); },
  root(){ return root; },
  snapshot(){ renderer.render(scene, camera); try{ return cv.toDataURL("image/png"); }catch(e){ return ""; } },
  /* for «try it on the wall» (kd-tryon.js): the key holder alone on a transparent background, seen from `yaw` (radians)
     and `pitch`, with its own shadow on the wall; `px` = mm per output pixel, so the picture knows its real size */
  cutout(yaw = 0, pitch = 0){
    if(!root) return null;
    const S = 1400, pr = renderer.getPixelRatio(), keep = {pos:camera.position.clone(), t:controls.target.clone(), a:camera.aspect, n:camera.near, f:camera.far};
    const off = []; root.traverse(o => { if(o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { off.push([m, m.emissiveIntensity]); m.emissiveIntensity = 0; }); });
    root.updateMatrixWorld(true);
    const bx = new THREE.Box3().setFromObject(root), c = bx.getCenter(new THREE.Vector3()), sph = bx.getBoundingSphere(new THREE.Sphere());
    const dist = sph.radius / Math.sin(camera.fov * Math.PI / 360) * 1.02;
    renderer.setPixelRatio(1); renderer.setSize(S, S, false); camera.aspect = 1;
    camera.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.near = dist / 50; camera.far = dist * 10; camera.lookAt(c); camera.updateProjectionMatrix();
    hint.hidden = true; renderer.render(scene, camera);
    let url = ""; try{ url = cv.toDataURL("image/png"); }catch(e){}
    const px = 2 * dist * Math.tan(camera.fov * Math.PI / 360) / S;
    off.forEach(([m, v]) => { m.emissiveIntensity = v; });
    renderer.setPixelRatio(pr); camera.position.copy(keep.pos); controls.target.copy(keep.t); camera.near = keep.n; camera.far = keep.f; camera.lookAt(keep.t);
    resize();
    return url ? {url, px} : null;
  }
};
if(window.KH && window.KH.model) build(window.KH.model);
}
