/* Karlo_design — product photos of the design search: each version is rendered from its real model (the same outlines that go
   to the laser), one shared WebGL renderer off screen, one picture at a time (phones keep up), warm paper background,
   soft key light and shadow, 3/4 view; a box with compartments shows its lid half open, a chest its top drawer out.
   window.KDR.render(version, {w, h}) → Promise<dataURL>; KDR.ok = false when WebGL is not there. Pictures are cached by key. */
import * as THREE from "./vendor/three.module.min.js";
import {RoomEnvironment} from "./vendor/RoomEnvironment.js";
import {makeBox} from "./box3d-parts.js?v=cb1";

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
function frame(obj, w, h, view, tilt){
  obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(obj), c = bb.getCenter(V()), sz = bb.getSize(V()), Rm = Math.max(sz.x, sz.y, sz.z);
  camera.aspect = w / h; camera.near = Rm / 40; camera.far = Rm * 40; camera.updateProjectionMatrix();
  /* views of the KForge models (nose at −X): front, side, top, 3/4 from the front-left */
  const VW = {front:[-Math.PI / 2, 1.42], side:[0, 1.5], top:[0, .04], q34:[-.85, 1.08]}, [th, ph] = VW[view] || [.62, tilt || 1.08], dir = V(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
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
    B.lids.forEach(l => l.userData.turn(st.dv.length || st.dh.length ? .55 : .2));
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
  return {obj:holder, ph:(m.cam || {}).ph, drop:() => ST3D.drop(g)};
}
let chain = Promise.resolve();
function render(v, opt){
  opt = opt || {};
  const w = opt.w || 800, h = opt.h || 600, key = v.key + "|" + w + "x" + h + "|" + (opt.view || "");
  if(cache.has(key)) return Promise.resolve(cache.get(key));
  const job = chain.then(async () => {
    if(cache.has(key)) return cache.get(key);
    if(!setup()) throw new Error("WebGL");
    const {obj, drop, ph} = await object(v);
    scene.add(obj); R.setSize(w, h, false); frame(obj, w, h, opt.view || (v.go === "forge" ? "q34" : ""), ph);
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
/* the scheme of the whole (step.tags): the units in a row above, single parts in a row below, both from left to right, so no lines cross */
function rows(q0, no){
  const z = q0.w / 960, r = {w:960, h:q0.h / z, pts:q0.pts.map(p => Object.assign({}, p, {x:p.x / z, y:p.y / z}))};   /* always drawn 960 wide, the picture may be smaller */
  const f = v => v.toFixed(1), top = [], low = []; r.pts.forEach(p => (p.tag && !p.low ? top : low).push({p, n:p.tag || no(p.i)})); let o = "", n = "";
  [[top, 34], [low, r.h - 34]].forEach(([L, y]) => { L.sort((a, b) => a.p.x - b.p.x); const wd = L.map(q => String(q.n).length * 15 + 26), xs = L.map(q => q.p.x); xs.forEach((x, k) => { xs[k] = Math.max(k ? xs[k - 1] + (wd[k - 1] + wd[k]) / 2 + 6 : wd[0] / 2 + 6, x); });
    for(let k = xs.length - 1; k >= 0; k--) xs[k] = Math.min(xs[k], k < xs.length - 1 ? xs[k + 1] - (wd[k] + wd[k + 1]) / 2 - 6 : r.w - wd[k] / 2 - 6);
    L.forEach((q, k) => { const yy = y + (y < r.h / 2 ? 23 : -23); o += `M${f(xs[k])} ${f(yy)}L${f(q.p.x)} ${f(q.p.y)}`; n += `<circle cx="${f(q.p.x)}" cy="${f(q.p.y)}" r="5"/><rect x="${f(xs[k] - wd[k] / 2)}" y="${f(y - 23)}" width="${f(wd[k])}" height="46" rx="14"/><text x="${f(xs[k])}" y="${f(y)}" font-size="25">${q.n}</text>`; }); });
  return `<svg class="kp-co" viewBox="0 0 ${r.w} ${r.h}" aria-hidden="true"><path class="kp-co-h" d="${o}"/><path class="kp-co-l" d="${o}"/><g class="kp-co-n">${n}</g></svg>`;
}
function callouts(r, no){
  if(r && r.rows) return rows(r, no);
  if(!r || !r.pts || !r.pts.length) return "";
  const w = r.w, h = r.h, pad = r.pad || Math.round(w * .09), by = new Map();
  r.pts.forEach(p => { const n = p.tag || no(p.i); if(n == null) return; const g = by.get(n) || {n, a:[]}; g.a.push(p); by.set(n, g); });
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
/* the moving picture of the guide (kd-plan-ui.js, kd-orders.js; owner, Dec 23: «максимально понятно… деталька за деталькой, узел за узлом»):
   what is built so far, the new part hovering where it comes from, an arrow, and the part flying to its place. One set of meshes for all the steps.
   KDR.guide(model, {wood, wheel}) → Promise of {set(step, w, h, pad) → {pts, arrows}, draw(ctx, t 0…1), still(step, w, h, pad, no) → {url, svg}, drop()} */
async function guide(model, look){
  if(!setup()) throw new Error("WebGL"); if(!window.ST3D) throw new Error("no studio 3D"); await ST3D.wood;
  const g = ST3D.meshes(model, {wood:look && look.wood, wheel:look && look.wheel, lit:false}), turn = new THREE.Group(), flip = new THREE.Group(), kids = g.children.slice(), home = kids.map(m => m.position.clone()), plain = kids.map(m => m.material);
  g.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = false; } }); turn.add(g); flip.add(turn);
  const own = new Set(), tint = (m, c, k) => m.material = [].concat(m.material).map(x => { const y = x.clone(); y.emissive = new THREE.Color(c); y.emissiveIntensity = k; own.add(y); return y; });
  const pin = new THREE.MeshStandardMaterial({color:0xf3dfb4, roughness:.7}), pins = [], props = []; let S = null, W = 0, H = 0, off = new Map(), cam = null, gy = 0, lamps = null;
  const clean = () => { own.forEach(x => x.dispose()); own.clear(); kids.forEach((m, i) => { m.material = plain[i]; m.position.copy(home[i]); }); props.length = 0; pins.splice(0).forEach(c => { g.remove(c); c.geometry.dispose(); }); };
  const vec = a => V(a[0], a[1], a[2]), box = ids => { const b = new THREE.Box3(); ids.forEach(i => b.expandByObject(kids[i])); return b; };
  const at = t => { const e = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); S.look.forEach(i => { const o = off.get(i); kids[i].position.copy(home[i]); if(!o) return; if(o.via){ if(e < .75) kids[i].position.add(o.via).addScaledVector(o.v, 1 - e / .75); else kids[i].position.addScaledVector(o.via, 1 - (e - .75) / .25); } else kids[i].position.addScaledVector(o.v, 1 - e); }); props.forEach(q => q.m.position.copy(q.home).addScaledVector(q.n, q.to ? q.to * e : q.from * (1 - e))); };
  const stage = f => { const keep = scene.children.includes(flip); scene.add(flip); try{ return f(); }finally{ if(!keep) scene.remove(flip); } };
  function set(step, w, h, pad){
    clean(); S = step; W = w; H = h; off = new Map(); pad = step.tags ? 14 : pad || 0;
    turn.rotation.y = -(step.turn || 0); flip.rotation.x = step.flip ? Math.PI : 0; flip.updateMatrixWorld(true);
    const on = new Set(step.show.concat(step.look)), hid = step.hide ? new Set(step.hide) : null; kids.forEach((m, i) => { m.visible = on.has(i); let n = 0; m.children.forEach(c => { if(c.userData.stick) c.visible = hid ? !hid.has(i + ":" + n++) : !step.node; }); });   /* the pins of a chain come when the links are joined, not while a link is made */
    const all = box([...on]), size = Math.max(...all.getSize(V()).toArray(), 12);
    /* how far out: clear of what is built, but not out of the picture. All in the model's own axes (g is only turned and moved) */
    const raw = new THREE.Box3(), rb = i => { const b = new THREE.Box3(), m = kids[i], q = m.geometry; if(!q.boundingBox) q.computeBoundingBox(); m.updateMatrix(); return b.copy(q.boundingBox).applyMatrix4(m.matrix); }; step.show.forEach(i => raw.union(rb(i)));
    step.look.forEach(i => { const d = (step.way || {})[i]; if(!d || !step.show.length) return; const v = vec(d), b = rb(i); let clear = 0; if(!raw.isEmpty()) [0, 1, 2].forEach(k => { const c = v.getComponent(k); if(Math.abs(c) < .4) return; const need = (c > 0 ? raw.max.getComponent(k) - b.min.getComponent(k) : b.max.getComponent(k) - raw.min.getComponent(k)) / Math.abs(c); clear = clear ? Math.min(clear, need) : need; });
      const s = Math.max(16, size * .26, Math.min(clear + size * .1, size * .75)); off.set(i, {v:v.multiplyScalar(s), via:step.via && step.via[i] ? vec(step.via[i]) : null}); });
    /* the scheme of the whole: everything drawn apart in its order */
    if(step.fan) step.look.forEach(i => { const v = vec(step.fan[i]); if(v.length() > .1) off.set(i, {v}); });
    if(step.kind === "unit") { let m = 0; off.forEach(o => { m = Math.max(m, o.v.length()); }); off.forEach(o => o.v.setLength(m)); }
    if(!step.fan) step.look.forEach(i => tint(kids[i], 0xd99a2b, .55)); (step.to || []).forEach(i => { if(on.has(i) && !step.look.includes(i)) tint(kids[i], 0x2f6fd6, .2); });
    if(step.kind === "layer") step.look.forEach(i => { const p = model.parts[i], t = p.t || 3; (p.holes || []).forEach(q => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; q.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); if(c - a > 2.2 || d - b > 2.2) return; const m = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 5 * t, 10), pin); kids[i].updateMatrix(); m.position.set((a + c) / 2, (b + d) / 2, t / 2).applyMatrix4(kids[i].matrix); m.quaternion.copy(kids[i].quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)); m.castShadow = true; g.add(m); pins.push(m); }); });
    /* toothpicks on their way (step.props, kd-plan.js): tip 1 = sharp at z0, 2 = at z1, 3 = both */
    (step.props || []).forEach(q => { const l = q.z1 - q.z0, c = Math.min(9, l / 2), r = .95, pf = [[0, 0]]; if(q.tip & 1) pf.push([.2, 0], [r, c]); else pf.push([r, 0]); if(q.tip & 2) pf.push([r, l - c], [.2, l]); else pf.push([r, l]); pf.push([0, l]);
      const m = new THREE.Mesh(new THREE.LatheGeometry(pf.map(p => new THREE.Vector2(p[0], p[1])), 12), pin), K = kids[q.i], n = V(0, 0, 1).applyQuaternion(K.quaternion); K.updateMatrix(); m.position.set(q.x, q.y, q.z0).applyMatrix4(K.matrix); m.quaternion.copy(K.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)); m.castShadow = true; m.material = new THREE.MeshStandardMaterial({color:0xe08a1e, roughness:.7, emissive:0xa85a00, emissiveIntensity:.35}); own.add(m.material); g.add(m); pins.push(m); props.push({m, home:m.position.clone(), n, from:q.from || 0, to:q.to || 0, l}); });
    const zone = step.zoom || [...on], room = () => { const b = box(zone); props.forEach(q => b.expandByObject(q.m)); return b; };
    /* frame: what is there + where the new part starts */
    g.position.set(0, 0, 0); at(0); flip.updateMatrixWorld(true); const bb = room(); at(1); flip.updateMatrixWorld(true); bb.union(room());
    const fake = new THREE.Mesh(new THREE.BoxGeometry(...bb.getSize(V()).toArray().map(x => Math.max(x, 1)))); fake.position.copy(bb.getCenter(V())); fake.updateMatrixWorld(true); frame(fake, w - 2 * pad, h, ""); camera.aspect = w / h; camera.updateProjectionMatrix(); fake.geometry.dispose();
    /* closer: the corners of every part, at the start and at the end of its way, fill the picture between the two strips for the numbers */
    const pts3 = []; for(const t of [0, 1]){ at(t); flip.updateMatrixWorld(true); zone.map(i => kids[i]).concat(props.map(q => q.m)).forEach(o => { const b = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox); for(let c = 0; c < 8; c++) pts3.push(V(c & 1 ? b.max.x : b.min.x, c & 2 ? b.max.y : b.min.y, c & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld)); }); }
    const fx = .97 * (1 - 2 * pad / w), fy = step.tags ? .66 : .9, right = V(), up = V(), fwd = V(), mid0 = V(); bb.getCenter(mid0); let dist = camera.position.distanceTo(mid0);
    for(let k = 0; k < 5; k++){ camera.updateMatrixWorld(true); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; pts3.forEach(p => { const q = p.clone().project(camera); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
      camera.matrixWorld.extractBasis(right, up, fwd); const th = Math.tan(camera.fov * Math.PI / 360); camera.position.addScaledVector(right, (x0 + x1) / 2 * th * camera.aspect * dist).addScaledVector(up, (y0 + y1) / 2 * th * dist);
      const z = Math.max((x1 - x0) / 2 / fx, (y1 - y0) / 2 / fy), nd = dist * z; camera.position.addScaledVector(fwd, nd - dist); dist = nd; }
    at(1); flip.updateMatrixWorld(true); gy = box(step.show.length ? step.show : step.look).min.y; camera.updateMatrixWorld(true); cam = {p:camera.position.clone(), q:camera.quaternion.clone(), a:camera.aspect, n:camera.near, f:camera.far}; lamps = [sun.position.clone(), sun.target.position.clone(), Object.assign({}, ...["left", "right", "top", "bottom", "near", "far"].map(k => ({[k]:sun.shadow.camera[k]}))), fill.position.clone(), rim.position.clone(), ground.scale.clone(), ground.position.clone()]; lamps[6].y = gy;
    const px = o => { const q = o.clone().project(camera); return {x:(q.x + 1) / 2 * w, y:(1 - q.y) / 2 * h}; }, mid = i => new THREE.Box3().setFromObject(kids[i]).getCenter(V()), end = new Map(step.look.map(i => [i, mid(i)]));
    at(0); flip.updateMatrixWorld(true); const pts = [], arrows = [], start = new Map(step.look.map(i => [i, mid(i)])); (step.parts.length ? step.look : []).forEach(i => pts.push(Object.assign({i}, px(start.get(i)))));
    (step.tags || []).forEach(t => { const c = V(); t.ids.forEach(i => c.add(start.get(i))); pts.push(Object.assign({i:t.ids[0], tag:t.name, low:t.low}, px(c.multiplyScalar(1 / t.ids.length)))); });
    const seen = []; const arrow = ids => { const a = V(), b = V(); ids.forEach(i => { a.add(start.get(i)); b.add(end.get(i)); }); a.multiplyScalar(1 / ids.length); b.multiplyScalar(1 / ids.length); if(a.distanceTo(b) < 2) return; const p = px(a), q = px(b), l = Math.hypot(q.x - p.x, q.y - p.y); if(l < 14) return; if(seen.some(s => Math.hypot(s.x - p.x, s.y - p.y) < 26)) return; seen.push(p); arrows.push([p, q]); };
    if(step.kind === "unit"){ const by = new Map(); step.look.forEach(i => { const k = (step.way[i] || []).join(); if(!by.has(k)) by.set(k, []); by.get(k).push(i); }); by.forEach(v => arrow(v)); } else if(!step.fan) step.look.filter(i => off.has(i)).forEach(i => arrow([i]));
    if(props.length){ const c = () => props.map(q => new THREE.Box3().setFromObject(q.m).getCenter(V())), a = c(); at(1); flip.updateMatrixWorld(true); const b = c(); at(0); flip.updateMatrixWorld(true); props.forEach((q, i) => { const p = px(a[i]), e = px(b[i]); if(Math.hypot(e.x - p.x, e.y - p.y) > 14) arrows.push([p, e]); }); }
    return {pts, arrows, w, h, pad, rows:!!step.tags};
  }
  function draw(ctx, t){
    if(!S) return; stage(() => { at(t); flip.updateMatrixWorld(true); R.setSize(W, H, false); camera.position.copy(cam.p); camera.quaternion.copy(cam.q); camera.aspect = cam.a; camera.near = cam.n; camera.far = cam.f; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      sun.position.copy(lamps[0]); sun.target.position.copy(lamps[1]); Object.assign(sun.shadow.camera, lamps[2]); sun.shadow.camera.updateProjectionMatrix(); fill.position.copy(lamps[3]); rim.position.copy(lamps[4]); ground.scale.copy(lamps[5]); ground.position.copy(lamps[6]);
      R.render(scene, camera); if(ctx) ctx.drawImage(R.domElement, 0, 0, W, H, 0, 0, ctx.canvas.width, ctx.canvas.height); });
  }
  const over = (r, no) => arrowsSvg(r) + callouts(r, no);
  return {set, draw, over, still(step, w, h, pad, no){ const r = set(step, w, h, pad); draw(null, 0); return {url:R.domElement.toDataURL("image/jpeg", .85), svg:over(r, no), w, h}; }, drop(){ clean(); pin.dispose(); ST3D.drop(g); }};
}
/* the arrows «this way»: from the hovering part to its place, thick, orange, white edge */
function arrowsSvg(r){
  if(!r.arrows || !r.arrows.length) return ""; const f = v => v.toFixed(1); let d = "", h = "";
  r.arrows.forEach(([a, b]) => { const l = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, s = Math.min(l * .3, 26), len = Math.min(l * .72, 150), x0 = a.x + ux * s, y0 = a.y + uy * s, x1 = a.x + ux * Math.max(len, s + 12), y1 = a.y + uy * Math.max(len, s + 12), k = 13; d += `M${f(x0)} ${f(y0)}L${f(x1 - ux * k * .8)} ${f(y1 - uy * k * .8)}`; h += `M${f(x1)} ${f(y1)}L${f(x1 - ux * k * 1.5 - uy * k)} ${f(y1 - uy * k * 1.5 + ux * k)}L${f(x1 - ux * k * 1.5 + uy * k)} ${f(y1 - uy * k * 1.5 - ux * k)}Z`; });
  return `<svg class="kp-co kp-ar" viewBox="0 0 ${r.w} ${r.h}" aria-hidden="true"><path class="kp-ar-h" d="${d}"/><path class="kp-ar-h" d="${h}"/><path class="kp-ar-l" d="${d}"/><path class="kp-ar-t" d="${h}"/></svg>`;
}
const probe = (() => { try{ const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }catch(e){ return false; } })();
window.KDR = {render, shot, guide, callouts, ok:probe, cache};
document.dispatchEvent(new CustomEvent("kdr:ready"));
