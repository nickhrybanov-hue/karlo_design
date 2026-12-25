/* Karlo_design — the box as three.js meshes: every part is the same outline that goes to the laser, extruded by the plywood
   thickness and put where it sits in the assembled box (moved out of box3d.js, so the design search can render boxes too).
   makeBox(M, img, wood) → {root, lid, drawers, disposables}: root is in scene units (mm, y up, centred on the box's footprint);
   lids = the hinged groups, one or two (userData.turn(0…1) opens), lid = the first of them, drawers = groups to slide along -y; meshes carry userData tag / eng / m0. */
import * as THREE from "./vendor/three.module.min.js";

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
function baseMats(img, walnut){
  const map = woodTex(img);
  return {
    wood:new THREE.MeshStandardMaterial({map, color:map ? (walnut ? 0xb89a80 : 0xffffff) : (walnut ? 0x5b3b28 : 0xdcc39a), roughness:.82, metalness:0}),
    edge:new THREE.MeshStandardMaterial({color:walnut ? 0x1c100a : 0x6e4526, roughness:.95, metalness:0})
  };
}
/* the engraved face of a part: wood, then the burnt pattern / letters, painted into its own texture */
function engraved(pt, list, img, walnut, disposables){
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
function geometry(pt, ctx){
  const {cache, t, disposables} = ctx;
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
  const {mats} = ctx;
  const cap = face ? face.mat : mats.wood, inner = mats.wood;
  const mesh = new THREE.Mesh(geometry(pt, ctx), face && face.outer === "top" ? [inner, mats.edge, cap] : [cap, mats.edge, inner]);
  mesh.matrixAutoUpdate = false;
  mesh.matrix.set(U[0], V[0], N[0], O[0], U[1], V[1], N[1], O[1], U[2], V[2], N[2], O[2], 0, 0, 0, 1);
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.tag = ctx.tag; mesh.userData.eng = ctx.eng; mesh.userData.m0 = mesh.material; ctx.eng = "";
  parent.add(mesh);
  return mesh;
}
/* a lid or a drawer has its own copies of the materials, so it can glow alone */
function own(ctx){
  const m = {wood:ctx.mats.wood.clone(), edge:ctx.mats.edge.clone()};
  ctx.disposables.push(m.wood, m.edge);
  return Object.assign(Object.create(ctx), {mats:m});
}
const glowMats = g => { const out = []; g.traverse(o => { if(o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if(!out.includes(m)) out.push(m); }); }); return out; };

export function makeBox(M, img, wood){
  const {p, parts} = M, walnut = false /* birch only */, t = p.t, disposables = [];
  const mats = baseMats(img, walnut); disposables.push(mats.wood, mats.edge);
  const ctx = {mats, cache:new Map(), t, disposables, tag:"", eng:""};
  const face = (pt, list, outer) => list.some(([d]) => d) ? {mat:engraved(pt, list, img, walnut, disposables), outer} : null;
  /* a wall that can carry the text: a turned-over part (pt.mir) starts at the far end of U and runs back */
  const put = (parent, c, f, O, U, V, N, outer) => {
    const pt = M.fp[f], e = M.eng[f];
    if(pt.mir){ O = O.map((v, i) => v + pt.w * U[i]); U = U.map(v => -v); }
    c.eng = f; return slab(parent, c, pt, O, U, V, N, face(pt, [[e.pat, "evenodd"], [e.text]], outer));
  };
  const tag = (c, s) => { c.tag = s; ctx.tag = s; };
  const root = new THREE.Group(); root.matrixAutoUpdate = false;
  root.matrix.set(1, 0, 0, -p.W / 2, 0, 0, 1, p.fh || 0, 0, -1, 0, p.D / 2, 0, 0, 0, 1);   /* box mm (x right, y back, z up) → scene */
  let lid = null; const drawers = [], lids = [];
  tag(ctx, "feet"); parts.feet.forEach(f => slab(root, ctx, f.pt, f.O, f.dir === "h" ? X : Y, nZ, f.dir === "h" ? Y : X));
  if(p.type === "chest"){
    const {W, D, H} = p;
    tag(ctx, "top"); put(root, ctx, "lid", [0, D, H - t], X, nY, Z, "top");
    tag(ctx, "bottom"); put(root, ctx, "bottom", [0, D, 0], X, nY, Z, "bottom");
    tag(ctx, "back"); put(root, ctx, "back", [0, D - t, H], X, nZ, Y, "top");
    tag(ctx, "sideL"); put(root, ctx, "left", [0, 0, H], Y, nZ, X, "bottom"); tag(ctx, "sideR"); put(root, ctx, "right", [W - t, 0, H], Y, nZ, X, "top");
  }else{
    const {W, D, H, Hf, Hb, Dl, c, m, ya, za, hd} = p, two = p.top === "two", combo = p.type === "combo", zf = combo ? p.z0 : t;
    tag(ctx, "bottom"); if(combo) put(root, ctx, "bottom", [0, D, 0], X, nY, Z, "bottom"); else put(root, ctx, "bottom", [0, 0, 0], X, Y, Z, "bottom");
    if(combo){ tag(ctx, "deck"); slab(root, ctx, parts.deck, [0, 0, p.zd], X, Y, Z); }
    tag(ctx, "front"); put(root, ctx, "front", [0, 0, two ? H : Hf], X, nZ, Y, "bottom");
    tag(ctx, "back"); put(root, ctx, "back", [0, D - t, two ? H : Hb], X, nZ, Y, "top");
    tag(ctx, "sideL"); put(root, ctx, "left", [0, 0, two ? Hb : H], Y, nZ, X, "bottom"); tag(ctx, "sideR"); put(root, ctx, "right", [W - t, 0, two ? Hb : H], Y, nZ, X, "top");
    parts.divs.forEach(d => { tag(ctx, "d" + d.dir); d.dir === "v"
      ? slab(root, ctx, d, [t + d.at - t / 2, t + d.from, zf + hd], Y, nZ, X)
      : slab(root, ctx, d, [t + d.from, t + d.at - t / 2, zf + hd], X, nZ, Y); });
    if(two) parts.leaves.forEach((l, i) => {      /* two leaves, each on its own hinge: the left one on the left, the right one on the right */
      const g = new THREE.Group(), ax = i ? W - p.xh : p.xh, lo = own(ctx), x0 = l.x0 - ax; g.position.set(ax, 0, za);
      tag(lo, "lid"); lo.eng = "lid"; slab(g, lo, l, [x0, D + p.lip, H - m - t - za], X, nY, Z, face(l, [[l.eng.pat, "evenodd"], [l.eng.text]], "top"));
      if(p.hdl){ tag(lo, "handle"); const h = p.hdl; slab(g, lo, h, [x0 + (i ? p.hf : l.w - p.hf) - t / 2, (D - h.w) / 2, H - m + h.Hh - za], Y, nZ, X); }
      g.userData = {act:"lid", mats:glowMats(g), at:[0, 0, 0], turn:v => { g.rotation.y = (i ? 1 : -1) * v * LID_MAX; }}; root.add(g); lids.push(g);
    });
    else if(p.top !== "open"){
    lid = new THREE.Group(); lid.position.set(0, ya, za);     /* the hinge axis */
    const lo = own(ctx); tag(lo, "lid"); put(lid, lo, "lid", [c, Dl - ya, H - m - t - za], X, nY, Z, "top");
    if(p.hdl){ tag(lo, "handle"); const h = p.hdl; slab(lid, lo, h, [(W - h.w) / 2, p.hf - t / 2 - ya, H - m + h.Hh - za], X, nZ, Y); }
    lid.userData = {act:"lid", mats:glowMats(lid), at:[W / 2, (Dl - ya) / 2 - Dl / 2, -t / 2], turn:v => { lid.rotation.x = -v * LID_MAX; }};
    root.add(lid); lids.push(lid); }
  }
  if(parts.drawers){                                       /* a chest, or the lower part of a combo */
    const {W, Wd, Dd, Hd, hr} = p;
    tag(ctx, "shelf"); parts.shelves.forEach(s => slab(root, ctx, s, [0, 0, s.z - t], X, Y, Z));
    tag(ctx, "rail"); parts.rails.forEach(r => slab(root, ctx, r, [r.x - t / 2, 2, r.z + hr], Y, nZ, X));
    const top = parts.drawers.length - 1, Xl = t + (p.dc || p.c), fk = p.type === "combo" ? "drawer" : "front";
    parts.drawers.forEach((d, i) => {
      const g = new THREE.Group(), o = own(ctx), z = d.z; tag(o, "drawer");
      if(i === top) put(g, o, fk, [Xl, 0, z + Hd], X, nZ, Y, "bottom"); else slab(g, o, d.front, [Xl, 0, z + Hd], X, nZ, Y);
      slab(g, o, d.back, [Xl, Dd - t, z + Hd], X, nZ, Y);
      slab(g, o, d.side, [Xl, 0, z + Hd], Y, nZ, X); slab(g, o, d.side, [Xl + Wd - t, 0, z + Hd], Y, nZ, X);
      slab(g, o, d.bottom, [Xl, 0, z], X, Y, Z);
      if(p.hdd){ tag(o, p.type === "combo" ? "handle2" : "handle"); const h = p.hdd; slab(g, o, h, [Xl + (Wd - h.w) / 2, -h.Hh, z + Hd - p.hv - t / 2], X, Y, Z); tag(o, "drawer"); }
      g.userData = {act:"dr", i, mats:glowMats(g), max:Dd * .55, at:[Xl + Wd / 2, 0, z + Hd * .55]};
      root.add(g); drawers.push(g);
    });
  }
  return {root, lid:lids[0] || null, lids, drawers, disposables};
}
export const LID_MAX = THREE.MathUtils.degToRad(104);
