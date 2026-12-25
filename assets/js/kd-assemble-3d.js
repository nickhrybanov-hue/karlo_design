/* Karlo_design — the 3D table of the assembly game (kd-assemble.js loads this file after a tap, never before).
   create(canvas, model) → the child's own model as separate parts (ST3D.meshes: the same outlines as the laser file):
     step({show, look, turn, flip, frame}) shows what is built and moves the camera · drag(ids, x, y, lift) lets parts hang under the finger → {d, near}
     snap(ids, ways) → Promise, the parts fly home · hide(ids) · ghost(ids | null) shows the place · thumb(ids) → picture of a unit · drop() frees all */
import * as THREE from "./vendor/three.module.min.js";
import {OrbitControls} from "./vendor/OrbitControls.js";
import {RoomEnvironment} from "./vendor/RoomEnvironment.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export async function create(cv, model, calm){
  await ST3D.wood;
  const R = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true});
  const LOWS = [1.5, 1.2, 1, .8].filter(x => x < (devicePixelRatio || 1)); let sharp = Math.min(devicePixelRatio || 1, matchMedia("(pointer:coarse)").matches ? 1.75 : 2), slow = 0, fast = 0, prev = 0, span = 0; const best = sharp; let pr = sharp; try{ sharp = Math.min(sharp, +localStorage.getItem("kd_asm_px") || 9); }catch(e){}   /* what this phone managed last time */
  const px = n => { if(pr !== n){ pr = n; R.setPixelRatio(n); R.setSize(size[0], size[1], false); } }; R.setPixelRatio(sharp);
  R.shadowMap.enabled = true; R.shadowMap.type = matchMedia("(pointer:coarse)").matches ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;   /* the shadow is drawn again only when a part comes or goes, never while the child turns the model */
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .82;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(R), env = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environment = env; scene.environmentIntensity = .4;
  const cam = new THREE.PerspectiveCamera(30, 1, 5, 9000), ctl = new OrbitControls(cam, cv);
  ctl.enablePan = false; ctl.enableDamping = !calm; ctl.dampingFactor = .12; ctl.minPolarAngle = .12; ctl.maxPolarAngle = 1.9;
  scene.add(new THREE.HemisphereLight(0xfff3e2, 0x4a3220, .7)); const sun = new THREE.DirectionalLight(0xfff0dc, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .5; scene.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({opacity:.38})); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const g = ST3D.meshes(model, {lit:false}), turn = new THREE.Group(), flip = new THREE.Group(), kids = g.children.slice(), home = kids.map(m => m.position.clone()), plain = kids.map(m => m.material), own = new Map();
  /* parts throw a shadow on the table, not on each other (design-render.js: iPhone GPUs flicker); all textures go to the GPU now, not at the moment a part appears */
  kids.forEach(m => { m.receiveShadow = false; (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => { if(x.map){ if(matchMedia("(pointer:coarse)").matches) x.map.anisotropy = 2; R.initTexture(x.map); } }); });
  turn.add(g); flip.add(turn); scene.add(flip); g.updateMatrixWorld(true);
  { const c = new THREE.Box3().setFromObject(g).getCenter(V()); g.position.copy(c.negate()); flip.updateMatrixWorld(true); }
  const S = {show:new Set(), held:new Set(), q:null, cam:null, fly:null}, ghostMat = new THREE.MeshBasicMaterial({color:0xff9a1a, transparent:true, opacity:.7, toneMapped:false, depthTest:false, depthWrite:false}); let ghosts = [], raf = 0, dead = false, size = [1, 1], idle = 0;
  const wbox = ids => { const b = new THREE.Box3(); flip.updateMatrixWorld(true); ids.forEach(i => { const m = kids[i], p = m.position.clone(); m.position.copy(home[i]); m.updateMatrixWorld(true); b.expandByObject(m); m.position.copy(p); m.updateMatrixWorld(true); }); return b; };
  const glow = (i, on) => { if(on && !own.has(i)){ const a = plain[i].map(x => { const y = x.clone(); y.emissive = new THREE.Color(0xd99a2b); y.emissiveIntensity = .75; return y; }); own.set(i, a); kids[i].material = a; } else if(!on && own.has(i)){ own.get(i).forEach(x => x.dispose()); own.delete(i); kids[i].material = plain[i]; } };
  let seen = ""; const see = () => { const k = [...S.show].join() + "|" + [...S.held].join(); if(k === seen) return; seen = k; kids.forEach((m, i) => { m.visible = S.show.has(i) || S.held.has(i); m.castShadow = !S.held.has(i); }); R.shadowMap.needsUpdate = true; }, ease = t => t * t * (3 - 2 * t);
  const wake = () => { idle = 0; if(!raf) px(sharp); if(!raf && !dead) raf = requestAnimationFrame(loop); };
  /* a slow phone: fewer pixels instead of a jerky picture */
  function pace(now){ const d = now - prev; prev = now; if(d > 2500 || idle) return; if(d > 27) slow++; else fast++; span += d; if(slow + fast < 6 || (slow + fast < 24 && span < 500)) return; const bad = slow > fast; span = 0; slow = fast = 0; const n = bad && LOWS.find(x => x < sharp); if(n){ sharp = n; px(n); try{ localStorage.setItem("kd_asm_px", n); }catch(e){} } }
  function loop(now){ raf = 0; if(dead) return; let busy = false; pace(now);
    if(S.q){ const t = Math.min(1, (now - S.q.t) / 500), e = ease(t); turn.rotation.y = S.q.a[0] + (S.q.b[0] - S.q.a[0]) * e; flip.rotation.x = S.q.a[1] + (S.q.b[1] - S.q.a[1]) * e; if(t === 1) S.q = null; busy = true; R.shadowMap.needsUpdate = true; }
    if(S.cam){ const c = S.cam, t = Math.min(1, (now - c.t) / 500), e = ease(t); ctl.target.lerpVectors(c.a, c.b, e); cam.position.copy(ctl.target).addScaledVector(c.dir, c.d0 + (c.d1 - c.d0) * e); ground.position.y = c.g0 + (c.g1 - c.g0) * e; if(t === 1) S.cam = null; busy = true; }
    if(S.fly){ const f = S.fly, t = Math.min(1, (now - f.t) / f.ms), k = .55; f.ids.forEach((i, n) => { const a = f.from[n], b = f.wait[n]; if(t < k) kids[i].position.lerpVectors(a, b, ease(t / k)); else kids[i].position.lerpVectors(b, home[i], ease((t - k) / (1 - k))); }); busy = true; if(t === 1){ S.fly = null; f.done(); } }
    if(ctl.update()) busy = true; if(idle === 7 && !busy) px(best);   /* at rest the picture is always sharp */
    R.render(scene, cam); idle = busy ? 0 : idle + 1; if(idle < 8) raf = requestAnimationFrame(loop); }
  ctl.addEventListener("change", wake); ctl.addEventListener("start", () => { S.cam = null; wake(); });
  function resize(){ const r = cv.parentElement.getBoundingClientRect(); if(!r.width || !r.height) return; size = [r.width, r.height]; R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.setViewOffset(r.width, r.height, 0, 18, r.width, r.height); if(S.frame) fit(S.frame, true); wake(); }
  const ro = new ResizeObserver(resize); ro.observe(cv.parentElement);
  /* the camera keeps the side the child has turned to; only the distance and the middle follow the work */
  function fit(ids, now){
    const b = wbox(ids), c = b.getCenter(V()), s = b.getSize(V()), rad = Math.max(s.length() / 2, 14), h = Math.tan(cam.fov * Math.PI / 360), d1 = rad / Math.min(h, h * cam.aspect) * 1.06 + rad * .25;
    const dir = S.frame0 ? cam.position.clone().sub(ctl.target).normalize() : V(.5, .55, .85).normalize(); S.frame0 = true; const L = Math.max(s.x, s.y, s.z, 40) * 1.6;
    sun.position.set(c.x + L * .7, c.y + L * 2, c.z + L); sun.target.position.copy(c); Object.assign(sun.shadow.camera, {left:-L, right:L, top:L, bottom:-L, near:1, far:L * 6}); sun.shadow.camera.updateProjectionMatrix(); ground.scale.set(L * 2.4, L * 2.4, 1);
    cam.near = d1 * .08; cam.far = d1 * 14; cam.updateProjectionMatrix(); R.shadowMap.needsUpdate = true; ctl.minDistance = d1 * .35; ctl.maxDistance = d1 * 2.2; const g1 = b.min.y - .2;
    if(now || calm){ S.cam = null; ctl.target.copy(c); cam.position.copy(c).addScaledVector(dir, d1); ground.position.y = g1; ctl.update(); } else S.cam = {t:performance.now(), a:ctl.target.clone(), b:c, dir, d0:cam.position.distanceTo(ctl.target), d1, g0:ground.position.y, g1}; wake(); }
  const ghost = ids => { ghosts.forEach(m => m.parent && m.parent.remove(m)); ghosts = (ids || []).map(i => { const m = new THREE.Mesh(kids[i].geometry, ghostMat); m.position.copy(home[i]); m.quaternion.copy(kids[i].quaternion); m.renderOrder = 5; g.add(m); return m; }); wake(); };
  const toPx = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * size[0], (1 - q.y) / 2 * size[1]]; };
  return {resize, ghost,
    step(o){ ghost(null); S.held.forEach(i => { kids[i].position.copy(home[i]); glow(i, false); }); S.held.clear(); S.show = new Set(o.show); see();
      const to = [-(o.turn || 0), o.flip ? Math.PI : 0], from = [turn.rotation.y, flip.rotation.x]; turn.rotation.y = to[0]; flip.rotation.x = to[1]; S.frame = o.frame; fit(o.frame, !S.frame0 || calm);
      if(!calm && (to[0] !== from[0] || to[1] !== from[1])){ turn.rotation.y = from[0]; flip.rotation.x = from[1]; S.q = {t:performance.now(), a:from, b:to}; } wake(); },
    /* places on the screen (px in the canvas), so the finger can find the nearest of several equal places */
    at(ids){ if(S.q){ turn.rotation.y = S.q.b[0]; flip.rotation.x = S.q.b[1]; S.q = null; } if(S.cam){ const m = S.cam; S.cam = null; ctl.target.copy(m.b); cam.position.copy(m.b).addScaledVector(m.dir, m.d1); ground.position.y = m.g1; ctl.update(); } cam.updateMatrixWorld(true); const b = wbox(ids), c = b.getCenter(V()), p = toPx(c), r = b.getSize(V()).length() / 2, e = toPx(c.clone().add(V(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(r))); return {x:p[0], y:p[1], r:Math.hypot(e[0] - p[0], e[1] - p[1])}; },
    drag(ids, x, y, near, ways){
      const old = [...S.held].filter(i => !ids.includes(i)); old.forEach(i => { kids[i].position.copy(home[i]); glow(i, false); S.held.delete(i); });
      ids.forEach(i => { S.held.add(i); glow(i, true); }); see();
      const c = wbox(ids).getCenter(V()), n = V(); cam.getWorldDirection(n); let v;
      if(near && ways) v = null; else { const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / size[0] * 2 - 1, 1 - y / size[1] * 2), cam); const hit = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, c), V()); v = hit ? hit.sub(c).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()).invert()) : V(); }
      ids.forEach(i => kids[i].position.copy(home[i]).add(v || out(i, ways, ids))); wake(); },
    snap(ids, ways, start){ ids.forEach(i => { if(!S.held.has(i)){ S.held.add(i); kids[i].position.copy(home[i]).add(out(i, ways, ids).multiplyScalar(start || 1)); } }); see();
      return new Promise(done => { const end = () => { ids.forEach(i => { kids[i].position.copy(home[i]); glow(i, false); S.held.delete(i); S.show.add(i); }); see(); wake(); done(); };
        if(calm) return end(); S.fly = {t:performance.now(), ms:300, ids, from:ids.map(i => kids[i].position.clone()), wait:ids.map(i => home[i].clone().add(out(i, ways, ids))), done:end}; const f = S.fly; setTimeout(() => { if(S.fly === f){ S.fly = null; end(); } }, 1500); wake(); }); },
    let(){ [...S.held].forEach(i => { kids[i].position.copy(home[i]); glow(i, false); }); S.held.clear(); see(); wake(); },
    thumb(ids){ const vis = kids.map(m => m.visible), T = new THREE.PerspectiveCamera(30, 4 / 3, 1, 9000), b = wbox(ids), c = b.getCenter(V()), r = b.getSize(V()).length() / 2; kids.forEach((m, i) => { m.visible = ids.includes(i); }); ground.visible = false;
      T.position.copy(c).addScaledVector(V(.5, .5, .85).normalize(), r / Math.tan(Math.PI / 12) * 1.02); T.lookAt(c); R.setPixelRatio(1); R.setSize(320, 240, false); R.render(scene, T); const u = cv.toDataURL("image/png");
      kids.forEach((m, i) => { m.visible = vis[i]; }); ground.visible = true; R.setPixelRatio(pr); R.setSize(size[0], size[1], false); R.render(scene, cam); return u; },
    drop(){ dead = true; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); ghost(null); own.forEach(a => a.forEach(x => x.dispose())); ghostMat.dispose(); ST3D.drop(g); env.dispose(); pm.dispose(); R.dispose(); R.forceContextLoss(); }
  };
  /* where a part waits before it is pushed in: a little way back along its free way */
  function out(i, ways, ids){ const d = ways && ways[i], b = wbox(ids), s = Math.max(14, Math.min(40, b.getSize(V()).length() * .3)); return d ? V(d[0], d[1], d[2]).multiplyScalar(s) : V(0, s * .6, 0); }
}
