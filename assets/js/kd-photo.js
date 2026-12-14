/* KPhoto — Karlo's own visual engine, level 1 (owner's brief «собственный бесплатный визуал-движок»).
   The photo is built FROM THE REAL 3D MODEL (the same parts that go to the laser: KForge / STM models), never drawn by a neural net.
   - procedural birch plywood: light wood, soft grain, a different patch of grain per part, grain along the part's long side;
   - laser-cut edges: three veneer plies with darker glue lines, burnt brown by the beam;
   - engraving: dark brown, recessed (normal map from the engraving mask);
   - light: our own procedural HDR environments (studio softboxes, a window, a dark premium scene) — no download, free;
   - progressive path tracing (three-gpu-pathtracer 0.0.23, MIT): a raster preview at once, the photo «ripens» sample by sample;
     no WebGL2 float support → a raster photo with soft shadows.
   KPhoto.render(model, {scene, view, w, h, samples, paint, onStep}) → Promise<{url, ms, samples, mode}>; KPhoto.SCENES, KPhoto.VIEWS. */
import * as THREE from "./vendor/three.module.min.js";
import {WebGLPathTracer, ProceduralEquirectTexture, DenoiseMaterial} from "./vendor/three-gpu-pathtracer.module.js";
import {FullScreenQuad} from "./vendor/Pass.js";

const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/* ---------- birch plywood, drawn in code ---------- */
function birchCanvas(seed, tint){
  const W = 1024, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), r = rnd(seed * 7919 + 13);
  g.fillStyle = tint || "#ead6b0"; g.fillRect(0, 0, W, H);
  /* broad soft figure of rotary-cut birch: wide light/dark bands */
  for(let i = 0; i < 26; i++){ const y = r() * H, h = 30 + r() * 90, a = .035 + r() * .05;
    const gr = g.createLinearGradient(0, y - h, 0, y + h); gr.addColorStop(0, "rgba(150,100,55,0)"); gr.addColorStop(.5, `rgba(${r() < .5 ? "150,100,55" : "255,240,210"},${a})`); gr.addColorStop(1, "rgba(150,100,55,0)");
    g.fillStyle = gr; g.fillRect(0, y - h, W, 2 * h); }
  /* fine grain: long wavy lines along X */
  for(let i = 0; i < 260; i++){
    const y0 = r() * H, amp = 2 + r() * 9, f = .002 + r() * .006, ph = r() * 6.3, a = .04 + r() * .09;
    g.strokeStyle = `rgba(${120 + r() * 40 | 0},${78 + r() * 25 | 0},${40 + r() * 15 | 0},${a})`; g.lineWidth = .6 + r() * 1.6;
    g.beginPath(); for(let x = -10; x <= W + 10; x += 16){ const y = y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1 + ph * 2) * amp * .3; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  }
  /* pin knots and flecks, sparse */
  for(let i = 0; i < 18; i++){ const x = r() * W, y = r() * H, rr = 1 + r() * 2.5; g.fillStyle = `rgba(110,70,35,${.15 + r() * .2})`; g.beginPath(); g.ellipse(x, y, rr * 2.2, rr, 0, 0, 2 * PI); g.fill(); }
  return c;
}
/* the laser-cut edge: three plies (glue lines between), burnt caramel-brown, darker at both faces */
function edgeCanvas(){
  const c = document.createElement("canvas"); c.width = 256; c.height = 96; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, "#3d230f"); gr.addColorStop(.12, "#6a4022"); gr.addColorStop(.5, "#7b4d2a"); gr.addColorStop(.88, "#6a4022"); gr.addColorStop(1, "#3d230f");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 96);
  g.fillStyle = "rgba(35,18,6,.75)"; [32, 64].forEach(y => g.fillRect(0, y - 1.5, 256, 3));
  const r = rnd(7); for(let i = 0; i < 400; i++){ g.fillStyle = `rgba(${r() < .5 ? "30,15,5" : "150,95,55"},${.08 + r() * .12})`; g.fillRect(r() * 256, r() * 96, 1 + r() * 6, 1); }
  return c;
}
const texOf = (canvas, srgb) => { const t = new THREE.CanvasTexture(canvas); if(srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

/* engraving of one part: colour (burnt) + normal map (recessed), in the part's own mm */
function engraved(p, faceCanvas){
  const marks = (p.marks || []).filter(m => m.k !== "text");
  if(!marks.length) return null;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.outer.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const w = x1 - x0, h = y1 - y0, k = Math.max(2, Math.min(8, 1024 / Math.max(w, h)));
  const W = Math.ceil(w * k), H = Math.ceil(h * k), X = x => (x - x0) * k, Y = y => (y1 - y) * k;
  const mask = document.createElement("canvas"); mask.width = W; mask.height = H; const m = mask.getContext("2d");
  m.fillStyle = "#000"; m.fillRect(0, 0, W, H); m.strokeStyle = m.fillStyle = "#fff"; m.lineCap = m.lineJoin = "round";
  marks.forEach(q => { m.lineWidth = Math.max(1, (q.lw || .55) * 1.3 * k);
    if(q.k === "circle"){ m.beginPath(); m.arc(X(q.x), Y(q.y), q.r * k, 0, 2 * PI); q.fill ? m.fill() : m.stroke(); }
    else if(q.k === "rect"){ m.beginPath(); m.rect(X(q.x), Y(q.y + q.h), q.w * k, q.h * k); q.fill ? m.fill() : m.stroke(); }
    else if(q.k === "line" || q.k === "poly"){ m.beginPath(); q.pts.forEach(([x, y], i) => i ? m.lineTo(X(x), Y(y)) : m.moveTo(X(x), Y(y))); if(q.k === "poly") m.closePath(); q.fill ? m.fill() : m.stroke(); }
    else if(q.k === "rings"){ m.beginPath(); q.rings.forEach(r => { r.forEach(([x, y], i) => i ? m.lineTo(X(x), Y(y)) : m.moveTo(X(x), Y(y))); m.closePath(); }); q.fill ? m.fill("evenodd") : m.stroke(); }
  });
  /* colour: the birch patch under the part + the burnt marks */
  const col = document.createElement("canvas"); col.width = W; col.height = H; const g = col.getContext("2d");
  const pat = g.createPattern(faceCanvas, "repeat"); pat.setTransform && pat.setTransform(new DOMMatrix().scale(k * 200 / 1024 * 2, k * 200 / 1024 * 2));
  g.fillStyle = pat; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "multiply"; g.filter = `blur(${Math.max(.6, k * .25)}px)`; g.drawImage(tintMask(mask, "#5a3214"), 0, 0); g.filter = "none";
  g.globalCompositeOperation = "source-over";
  /* normal map from the mask: the engraving is a shallow groove */
  const md = m.getImageData(0, 0, W, H).data, nm = document.createElement("canvas"); nm.width = W; nm.height = H; const ng = nm.getContext("2d"), out = ng.createImageData(W, H);
  const at = (x, y) => md[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4] / 255;
  for(let y = 0; y < H; y++) for(let x = 0; x < W; x++){
    const dx = (at(x + 1, y) - at(x - 1, y)) * 1.6, dy = (at(x, y + 1) - at(x, y - 1)) * 1.6, i = (y * W + x) * 4;
    const n = V3(dx, -dy, 1).normalize(); out.data[i] = (n.x * .5 + .5) * 255; out.data[i + 1] = (n.y * .5 + .5) * 255; out.data[i + 2] = (n.z * .5 + .5) * 255; out.data[i + 3] = 255; }
  ng.putImageData(out, 0, 0);
  return {col, nm, x0, y0, w, h};
}
function tintMask(mask, color){
  const c = document.createElement("canvas"); c.width = mask.width; c.height = mask.height; const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; const tg = t.getContext("2d");
  tg.drawImage(mask, 0, 0); tg.globalCompositeOperation = "source-in"; tg.fillStyle = color; tg.fillRect(0, 0, t.width, t.height);
  /* mask is white-on-black: use it as alpha */
  const a = document.createElement("canvas"); a.width = c.width; a.height = c.height; const ag = a.getContext("2d");
  const d = mask.getContext("2d").getImageData(0, 0, a.width, a.height), o = ag.createImageData(a.width, a.height); const [r, gg, b] = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
  for(let i = 0; i < d.data.length; i += 4){ o.data[i] = r; o.data[i + 1] = gg; o.data[i + 2] = b; o.data[i + 3] = d.data[i] * .92; }
  ag.putImageData(o, 0, 0); g.drawImage(a, 0, 0); return c;
}

/* ---------- light: our own HDR environments, computed per direction ---------- */
const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
function box(dir, az, el, wAz, wEl){   /* a soft rectangular light seen at azimuth/elevation (radians), soft edges */
  const a = Math.atan2(dir.x, dir.z)   /* 0 = towards the camera of the «side» view (+z) */, e = Math.asin(Math.max(-1, Math.min(1, dir.y)));
  let da = Math.abs(a - az); if(da > PI) da = 2 * PI - da;
  return smooth(wAz, wAz * .7, da) * smooth(wEl, wEl * .7, Math.abs(e - el));
}
const ENV = {
  studio:d => { const up = Math.max(0, d.y); const base = .55 + .45 * up;
    const k = 9 * box(d, -.75, .6, .42, .3) + 3.2 * box(d, 1.2, .35, .5, .35) + 5 * box(d, 0, 1.35, .6, .25) + 2 * box(d, 2.6, .5, .4, .3);
    return [base * .98 + k, base * .95 + k * .97, base * .9 + k * .92]; },
  window:d => { const up = Math.max(0, d.y), base = .3 + .25 * up;
    const k = 16 * box(d, -1.1, .35, .38, .42), sky = 1.4 * box(d, -1.1, .9, .5, .3);
    return [base * 1.05 + k * 1.0 + sky * .8, base * .92 + k * .9 + sky * .9, base * .75 + k * .72 + sky * 1.1]; },
  shelf:d => { const up = Math.max(0, d.y), base = .5 + .35 * up; const k = 7 * box(d, -.5, .7, .5, .35) + 2.5 * box(d, 1.4, .3, .5, .4);
    return [base + k, base * .97 + k * .95, base * .92 + k * .88]; },
  dark:d => { const base = .02 + .03 * Math.max(0, d.y);
    const key = 7 * box(d, -.6, .8, .3, .22), rim = 9 * box(d, 2.5, .35, .25, .3), gold = 3 * box(d, 1.6, .15, .5, .2);
    return [base + key + rim * 1.0 + gold * 1.0, base + key * .97 + rim * .8 + gold * .72, base + key * .92 + rim * .5 + gold * .3]; },
};
ENV.assembly = ENV.studio;
function envTexture(kind){
  const t = new ProceduralEquirectTexture(512, 256);
  const f = ENV[kind] || ENV.studio, d = V3();
  t.generationCallback = (polar, uv, coord, color) => { d.setFromSpherical(polar); const [r, g, b] = f(d); color.setRGB(r, g, b); };
  t.update(); return t;
}

/* ---------- the set: backdrop, table, shelf, dark floor ---------- */
function oakCanvas(){
  const W = 1024, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), r = rnd(99);
  g.fillStyle = "#8a6440"; g.fillRect(0, 0, W, H);
  for(let i = 0; i < 380; i++){ const y0 = r() * H, amp = 3 + r() * 14, f = .003 + r() * .004, ph = r() * 6;
    g.strokeStyle = `rgba(${60 + r() * 50 | 0},${38 + r() * 25 | 0},${18 + r() * 10 | 0},${.12 + r() * .2})`; g.lineWidth = .8 + r() * 2.4;
    g.beginPath(); for(let x = -10; x <= W + 10; x += 14){ const y = y0 + Math.sin(x * f + ph) * amp; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  for(let b = 0; b < 6; b++){ g.fillStyle = "rgba(40,24,10,.35)"; g.fillRect(0, b * H / 6, W, 2); }   /* board joints */
  return c;
}
function setOf(kind, R, bb){
  const grp = new THREE.Group(), S = R * 14;
  if(kind === "studio" || kind === "assembly"){
    /* seamless backdrop: floor curving up into a wall */
    const sh = new THREE.Shape(); sh.moveTo(-S, 0); sh.lineTo(S, 0); sh.lineTo(S, 1); sh.lineTo(-S, 1);
    const pts = []; for(let i = 0; i <= 24; i++){ const a = i / 24 * PI / 2; pts.push(V3(0, R * 3 - Math.cos(a) * R * 3, -R * 2.2 - Math.sin(a) * R * 3)); }
    const curve = new THREE.CatmullRomCurve3([V3(0, 0, S), V3(0, 0, -R * 2.2), ...pts.slice(1), V3(0, S, -R * 5.2)]);
    const geo = new THREE.TubeGeometry(curve, 64, 1, 2, false);
    const pos = []; const N = 96; for(let i = 0; i <= N; i++){ const p = curve.getPoint(i / N); pos.push(p); }
    const g2 = new THREE.BufferGeometry(), v = [], idx = [];
    pos.forEach(p => { v.push(-S, p.y, p.z, S, p.y, p.z); });
    for(let i = 0; i < N; i++){ const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g2.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g2.setIndex(idx); g2.computeVertexNormals(); geo.dispose();
    grp.add(new THREE.Mesh(g2, new THREE.MeshPhysicalMaterial({color:0xefe8de, roughness:.92, side:THREE.DoubleSide})));
  }
  if(kind === "window"){
    const t = texOf(oakCanvas(), true); t.repeat.set(1 / (R * 2.2), 1 / (R * 1.1));
    const top = new THREE.Mesh(new THREE.BoxGeometry(R * 9, R * .12, R * 6), new THREE.MeshPhysicalMaterial({map:t, roughness:.55, clearcoat:.25, clearcoatRoughness:.4}));
    top.position.set(0, -R * .06, -R * .6); grp.add(top);
    fixUV(top.geometry);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshPhysicalMaterial({color:0xe9dfd0, roughness:.95})); wall.position.set(0, 0, -R * 3.6); grp.add(wall);
  }
  if(kind === "shelf"){
    const t = texOf(oakCanvas(), true); t.repeat.set(1 / (R * 2), 1 / R);
    const board = new THREE.Mesh(new THREE.BoxGeometry(R * 7, R * .14, R * 2.2), new THREE.MeshPhysicalMaterial({map:t, roughness:.6, color:0xd9c4a6}));
    board.position.set(0, -R * .07, -R * .2); grp.add(board); fixUV(board.geometry);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshPhysicalMaterial({color:0xdcd5c8, roughness:.97})); wall.position.set(0, 0, -R * 1.35); grp.add(wall);
    const floorShadow = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshPhysicalMaterial({color:0x6d5a48, roughness:.95})); floorShadow.rotation.x = -PI / 2; floorShadow.position.y = -R * 4; grp.add(floorShadow);
  }
  if(kind === "dark"){
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshPhysicalMaterial({color:0x0d0b09, roughness:.32, metalness:0, clearcoat:.6, clearcoatRoughness:.25}));
    fl.rotation.x = -PI / 2; grp.add(fl);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshPhysicalMaterial({color:0x0a0908, roughness:.9})); wall.position.set(0, 0, -R * 4); grp.add(wall);
  }
  return grp;
}
/* box UVs in world units so the oak texture keeps its scale */
function fixUV(geo){ const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for(let i = 0; i < p.count; i++){ const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.setXY(i, ay > .5 ? p.getX(i) : ax > .5 ? p.getZ(i) : p.getX(i), ay > .5 ? p.getZ(i) : p.getY(i)); } uv.needsUpdate = true; }

/* ---------- the product: every part of the model, extruded 3 mm, birch faces, burnt edges ---------- */
const FACE = [], EDGE = {t:null};
function materials(){
  if(!FACE.length) for(let i = 0; i < 4; i++) FACE.push(birchCanvas(i + 1));
  if(!EDGE.t){ EDGE.c = edgeCanvas(); }
}
function product(model, paint, opened){
  const piv = {}, AXV = {x:V3(1, 0, 0), y:V3(0, 1, 0), z:V3(0, 0, 1)};
  materials();
  const grp = new THREE.Group(), own = [];
  const colors = paint && paint.colors && paint.colors.length ? paint.colors : null;
  model.parts.forEach((p, i) => {
    const sh = new THREE.Shape(p.outer.map(([x, y]) => new THREE.Vector2(x, y)));
    (p.holes || []).forEach(h => sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))));
    const geo = new THREE.ExtrudeGeometry(sh, {depth:p.t || 3, bevelEnabled:false, curveSegments:12});
    const [caps, sides] = geo.groups;
    /* the grain runs along the part's long side; each part shows its own patch of the sheet */
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.outer.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const tall = (y1 - y0) > (x1 - x0) * 1.15, r = rnd(i * 131 + 7);
    const fc = FACE[i % FACE.length];
    let map, nmap = null;
    const eng = engraved(p, fc);
    if(eng){ map = texOf(eng.col, true); map.repeat.set(1 / eng.w, 1 / eng.h); map.offset.set(-eng.x0 / eng.w, -eng.y0 / eng.h); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
      nmap = texOf(eng.nm, false); nmap.repeat.copy(map.repeat); nmap.offset.copy(map.offset); nmap.wrapS = nmap.wrapT = THREE.ClampToEdgeWrapping; }
    else { map = texOf(fc, true); map.repeat.set(1 / 200, 1 / 100); map.offset.set(r(), r()); if(tall){ map.rotation = PI / 2; } }
    own.push(map); if(nmap) own.push(nmap);
    const role = (p.name || "").split(" ")[0];
    const pc = colors ? new THREE.Color(colors[role === "wheel" ? 1 % colors.length : role === "wing" ? 2 % colors.length : 0]) : null;
    const face = new THREE.MeshPhysicalMaterial({map, roughness:.78, metalness:0, sheen:.15, sheenRoughness:.8, sheenColor:new THREE.Color(0xfff2dc)});
    if(nmap){ face.normalMap = nmap; face.normalScale = new THREE.Vector2(.9, .9); }
    if(pc){ face.color = pc.clone().lerp(new THREE.Color(0xffffff), .18); face.roughness = .62; }
    const et = texOf(EDGE.c, true); et.repeat.set(1 / 40, 1 / (p.t || 3)); et.offset.set(r(), -(1 - (p.t || 3)) / (p.t || 3)); own.push(et);
    const edge = new THREE.MeshPhysicalMaterial({map:et, roughness:.88, metalness:0});
    if(pc) edge.color = pc.clone().lerp(new THREE.Color(0x3a2210), .55);
    /* two meshes (faces / burnt edge): the path tracer mixes up materials of multi-material meshes */
    const h = new THREE.Group();
    [[caps, face], [sides, edge]].forEach(([gr, mat]) => { const m = new THREE.Mesh(slice(geo, gr.start, gr.count), mat); m.castShadow = m.receiveShadow = true; h.add(m); });
    geo.dispose(); h.position.set(...p.pos); if(p.rot) h.rotation.set(p.rot[0], p.rot[1], p.rot[2], p.rotOrder || "XYZ");
    /* «open» photo: doors, hood, trunk swung open about their hinge (the model's own moves) */
    const mv = opened && p.move && model.moves && model.moves[p.move];
    if(mv && mv.open){
      let g = piv[p.move];
      if(!g){ g = piv[p.move] = new THREE.Group(); g.position.set(...mv.origin); const ax = Array.isArray(mv.axis) ? V3(...mv.axis).normalize() : AXV[mv.axis || "y"];
        g.quaternion.setFromAxisAngle(ax, mv.open * (opened === true ? 1 : opened)); grp.add(g); }
      h.position.sub(g.position); g.add(h);
    } else grp.add(h);
  });
  return {grp, own};
}
function slice(geo, start, count){
  const g = new THREE.BufferGeometry();
  for(const k in geo.attributes){ const a = geo.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize)); }
  return g;
}
/* the «assembly» scene: the parts laid flat next to the model, as they come off the sheet */
function laidOut(model, R){
  const box = p => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.outer.forEach(([a, b]) => { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }); return {x0, y0, w:x1 - x0, h:y1 - y0}; };
  const bs = model.parts.map(box), gap = 5, area = bs.reduce((s, b) => s + (b.w + gap) * (b.h + gap), 0);
  const maxW = Math.max(R, Math.sqrt(area) * 1.35, ...bs.map(b => b.w));
  const order = bs.map((b, i) => i).sort((a, b) => bs[b].h - bs[a].h);   /* shelf packing, tallest first */
  const flat = {parts:[]}; let x = 0, z = 0, row = 0;
  order.forEach(i => { const p = model.parts[i], b = bs[i]; if(x + b.w > maxW){ x = 0; z += row + gap; row = 0; }
    flat.parts.push(Object.assign({}, p, {move:null, pos:[x - b.x0, 0, z - b.y0 + b.h], rot:[-PI / 2, 0, 0], rotOrder:"XYZ"})); x += b.w + gap; row = Math.max(row, b.h); });
  return flat;
}

/* ---------- views ---------- */
const VIEWS = {q34:[-.85, 1.1, 1], side:[0, 1.5, 1], top:[-.3, .25, 1], close:[-.7, 1.18, .55], front:[-PI / 2, 1.38, 1]};
function aim(cam, bb, view, w, h){
  const c = bb.getCenter(V3()), sz = bb.getSize(V3()), R = Math.max(sz.x, sz.y, sz.z);
  const [th, ph, zoom] = VIEWS[view] || VIEWS.q34, dir = V3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)).normalize();
  cam.aspect = w / h; cam.near = R / 50; cam.far = R * 60; cam.updateProjectionMatrix();
  const pts = []; for(let i = 0; i < 8; i++) pts.push(V3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z));
  const target = view === "close" ? V3(bb.min.x + sz.x * .3, bb.min.y + sz.y * .55, c.z) : c;
  let dist = R * 2.6;
  for(let k = 0; k < 5; k++){ cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld(true);
    let ex = 0; pts.forEach(p => { const q = p.clone().project(cam); ex = Math.max(ex, Math.abs(q.x), Math.abs(q.y) * 1.06); }); dist *= ex / (.8 / zoom); }
  cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target);
}

/* ---------- the renderer ---------- */
let R3 = null, PT = null, ptOK = true;
function setup(){
  if(R3) return R3;
  const cv = document.createElement("canvas");
  R3 = new THREE.WebGLRenderer({canvas:cv, antialias:true, preserveDrawingBuffer:true});
  R3.toneMapping = THREE.ACESFilmicToneMapping; R3.toneMappingExposure = .82; R3.outputColorSpace = THREE.SRGBColorSpace;
  R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.VSMShadowMap;
  const gl = R3.getContext(); ptOK = !!(gl && gl instanceof WebGL2RenderingContext && gl.getExtension("EXT_color_buffer_float"));
  return R3;
}
const phone = () => /iPhone|iPad|Android/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
let chain = Promise.resolve();
function render(model, o){
  o = Object.assign({scene:"studio", view:"q34", w:1024, h:768, samples:phone() ? 48 : 128}, o || {});
  const job = chain.then(() => run(model, o)); chain = job.catch(() => {}); return job;
}
async function run(model, o){
  const t0 = performance.now(), R = setup();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, o.w / o.h, 1, 1e5);
  const {grp, own} = product(model, o.paint, o.open);
  /* the model on the floor, centred */
  grp.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(grp); const c = bb.getCenter(V3());
  grp.position.set(-c.x, -bb.min.y, -c.z); grp.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(grp);
  const sz = bb.getSize(V3()), Rm = Math.max(sz.x, sz.y, sz.z);
  if(model.light && o.led !== false){
    const led = new THREE.Mesh(new THREE.SphereGeometry(Math.max(5, Rm * .07), 16, 12), new THREE.MeshStandardMaterial({color:0x000000, emissive:new THREE.Color(model.light.color), emissiveIntensity:o.scene === "dark" ? 14 : 7}));
    led.userData.led = 1; led.position.set(...model.light.pos); led.position.add(grp.position); scene.add(led);
  }
  scene.add(grp);
  let extra = null; const mb = bb.clone();
  if(o.scene === "assembly"){
    const flat = product(laidOut(model, Rm), o.paint); flat.grp.updateMatrixWorld(true);
    const fb = new THREE.Box3().setFromObject(flat.grp); flat.grp.position.set(-(fb.min.x + fb.max.x) / 2, -fb.min.y, bb.max.z + Rm * .12 - fb.min.z); scene.add(flat.grp); extra = flat;
    flat.grp.updateMatrixWorld(true); bb.union(new THREE.Box3().setFromObject(flat.grp));
  }
  scene.add(setOf(o.scene, Rm, bb));
  const env = envTexture(o.scene); scene.environment = env; scene.background = new THREE.Color(o.scene === "dark" ? 0x070605 : 0xe9e1d6);
  scene.environmentIntensity = o.scene === "dark" ? 1.2 : 1;
  R.setSize(o.w, o.h, false); R.setPixelRatio(1);
  aim(cam, o.view === "close" ? mb : bb, o.view, o.w, o.h);
  let url, samples = 0, mode = "pathtrace";
  if(ptOK && o.samples > 0){
    try{
      if(!PT){ PT = new WebGLPathTracer(R); }
      PT.tiles.set(phone() ? 2 : 1, phone() ? 2 : 1); PT.renderDelay = 0; PT.fadeDuration = 0; PT.minSamples = 1; PT.bounces = 6; PT.filterGlossyFactor = .5;
      PT.renderScale = 1; PT.dynamicLowRes = false; PT.textureSize.set(phone() ? 512 : 1024, phone() ? 512 : 1024);
      /* instant preview (raster, environment light only) while the path tracer builds its scene */
      if(o.onStep){ R.setRenderTarget(null); R.render(scene, cam); const pv = R.domElement.toDataURL("image/jpeg", .8); o.onStep({samples:0, of:o.samples, ms:performance.now() - t0, url:() => pv}); }
      PT.setScene(scene, cam);
      const tFirst = performance.now();
      while(PT.samples < o.samples){
        PT.renderSample();
        if(o.onStep && (Math.floor(PT.samples) % 8 === 0)){ o.onStep({samples:PT.samples, of:o.samples, ms:performance.now() - t0, url:() => R.domElement.toDataURL("image/jpeg", .85)}); }
        if(performance.now() - tFirst > (o.maxMs || (phone() ? 15000 : 9000))) break;      /* the time budget wins over the sample count */
        await new Promise(r => requestAnimationFrame(r));
      }
      samples = Math.floor(PT.samples);
      /* final touch: an edge-keeping denoise of the last noise (stronger when there were few samples) */
      if(!o.raw){ const dn = new DenoiseMaterial({map:PT.target.texture, sigma:samples < 24 ? 4.5 : samples < 64 ? 3.2 : samples < 160 ? 2.2 : 1.4, threshold:samples < 24 ? .2 : samples < 64 ? .13 : .07, kSigma:1});
        const q = new FullScreenQuad(dn); R.setRenderTarget(null); R.autoClear = true; q.render(R); q.dispose(); dn.dispose(); }
      url = R.domElement.toDataURL(o.png ? "image/png" : "image/jpeg", .92);
    }catch(e){ console.warn("KPhoto: path tracing failed, raster photo", e); ptOK = false; }
  }
  if(!url){   /* raster photo: soft shadows from a key light, environment light from our HDR */
    mode = "raster";
    const key = new THREE.DirectionalLight(0xfff1df, 1.6); key.position.set(-Rm * 1.2, Rm * 2.4, Rm * 1.4); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.blurSamples = 16; key.shadow.bias = -.0004;
    Object.assign(key.shadow.camera, {left:-Rm * 2, right:Rm * 2, top:Rm * 2, bottom:-Rm * 2, near:1, far:Rm * 8}); scene.add(key);
    scene.traverse(q => { if(q.isMesh && !q.userData.led){ q.castShadow = true; q.receiveShadow = true; } });
    if(model.light && o.led !== false){ const pl = new THREE.PointLight(model.light.color, Rm * 40, Rm * 3, 1.6); pl.position.set(...model.light.pos).add(grp.position); scene.add(pl); }
    R.render(scene, cam); url = R.domElement.toDataURL(o.png ? "image/png" : "image/jpeg", .92);
  }
  const ms = performance.now() - t0;
  scene.traverse(q => { if(q.geometry) q.geometry.dispose(); if(q.material) (Array.isArray(q.material) ? q.material : [q.material]).forEach(m => m.dispose()); });
  own.concat(extra ? extra.own : []).forEach(t => t.dispose()); env.dispose();
  return {url, ms, samples, mode};
}
window.KPhoto = {render, SCENES:["studio", "window", "shelf", "dark", "assembly"], VIEWS:Object.keys(VIEWS)};
document.dispatchEvent(new CustomEvent("kphoto:ready"));
