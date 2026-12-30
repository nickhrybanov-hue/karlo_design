/* Karlo_design — film of a kit: the laser cuts the sheet, the parts fly out and build the piece, a last look in the evening light (owner, Dec 30 2026, a reel of a cut-out tower: «вот такие, но с лучшей визуализацией»).
   Everything is the REAL kit: the outlines, engraving, places on the sheet (KDSheet.layout) and the order of the guide (KDPlan) are those of the cutting files.
   film.html?kind=plane&type=bi&L=200 → window.film = {frames, fps, W, H, marks, draw(i)}; tools/film/render.cjs makes the video of it, tools/film/sound.py the sound.
   A frame = N passes added up in linear light; every pass has its own point of the lens (depth of field), of the lamps (soft shadows, soft sky light in the corners) and of the shutter (blur of motion). */
import * as THREE from "../../assets/js/vendor/three.module.min.js";
const Q = new URLSearchParams(location.search), num = (k, d) => Q.has(k) ? +Q.get(k) : d, V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const W = num("w", 1080), H = num("h", 1920), N = num("n", 12), FPS = 30, kind = Q.get("kind") || "plane";
const rnd = s => () => ((s = s * 16807 % 2147483647) - 1) / 2147483646, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, io = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if(srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------- the kit ---------- */
const P = STM.defaults(kind); for(const [k, v] of Q) if(k in P) P[k] = typeof P[k] === "number" ? +v : v;
const model = STM.build(kind, P), plan = KDPlan.plan(model, "en"), sheets = KDSheet.layout(model).sheets, SH = 300, T3 = model.parts[0].t || 3;

/* ---------- renderer ---------- */
const R = new THREE.WebGLRenderer({antialias:false, preserveDrawingBuffer:true}); R.setPixelRatio(1); R.setSize(W, H, false); document.body.appendChild(R.domElement);
R.shadowMap.enabled = true; R.shadowMap.type = Q.has("pcf") ? THREE.PCFShadowMap : THREE.BasicShadowMap;   /* one look-up: the many places of the lamps make the shadow soft, and a processor without a graphics card is three times faster */ R.autoClear = false; R.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), back = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, W / H, 20, 6000);

/* ---------- wood ---------- */
function birch(g, S, seed){ const r = rnd(seed); g.fillStyle = "#e6cfa4"; g.fillRect(0, 0, S, S); const k = S / 1024;
  for(let i = 0; i < 40; i++){ const y = r() * S, h = (30 + r() * 100) * k, a = .04 + r() * .07, G = g.createLinearGradient(0, y - h, 0, y + h), c = r() < .55 ? "150,98,50" : "255,241,212"; G.addColorStop(0, `rgba(${c},0)`); G.addColorStop(.5, `rgba(${c},${a})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(0, y - h, S, 2 * h); }
  /* cathedral figure of rotary-cut birch */
  for(let q = 0; q < 5; q++){ const cx = r() * S, cy = r() * S; for(let j = 1; j < 13; j++){ g.strokeStyle = `rgba(140,90,46,${.05 + r() * .06})`; g.lineWidth = (1 + r() * 2.4) * k; g.beginPath(); g.ellipse(cx, cy, j * 34 * k * (3 + r() * .3), j * 6.5 * k, (r() - .5) * .04, 0, 2 * PI); g.stroke(); } }
  for(let i = 0; i < 900; i++){ const y0 = r() * S, a = (1 + r() * 6) * k, f = (.002 + r() * .005) / k, p = r() * 6.3, x0 = r() * S, len = (200 + r() * 900) * k; g.strokeStyle = `rgba(${118 + r() * 40 | 0},${76 + r() * 25 | 0},${38 + r() * 15 | 0},${.05 + r() * .12})`; g.lineWidth = (.4 + r() * 1.1) * k; g.beginPath(); for(let x = x0; x <= x0 + len; x += 12 * k){ const y = y0 + Math.sin(x * f + p) * a; x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  for(let i = 0; i < 2600; i++){ g.fillStyle = `rgba(120,76,38,${.08 + r() * .16})`; g.fillRect(r() * S, r() * S, (4 + r() * 14) * k, (.5 + r() * .7) * k); } }
function walnut(){ const [c, g] = canvas(2048, 2048), r = rnd(41); for(let b = 0; b < 5; b++){ const y = b * 410, L = 24 + r() * 7; g.fillStyle = `hsl(${21 + r() * 5},${38 + r() * 8}%,${L}%)`; g.fillRect(0, y, 2048, 410); g.save(); g.beginPath(); g.rect(0, y, 2048, 410); g.clip();
    for(let i = 0; i < 260; i++){ const y0 = y + r() * 410, a = 4 + r() * 18, f = .0012 + r() * .003, p = r() * 6; g.strokeStyle = r() < .7 ? `rgba(28,14,6,${.08 + r() * .22})` : `rgba(190,120,66,${.04 + r() * .1})`; g.lineWidth = .8 + r() * 4; g.beginPath(); for(let x = -10; x < 2060; x += 18){ const v = y0 + Math.sin(x * f + p) * a + Math.sin(x * f * 3.7 + p) * a * .2; x < 0 ? g.moveTo(x, v) : g.lineTo(x, v); } g.stroke(); }
    for(let i = 0; i < 700; i++){ g.fillStyle = `rgba(20,10,4,${.1 + r() * .25})`; g.fillRect(r() * 2048, y + r() * 410, 8 + r() * 40, 1); } g.restore(); g.fillStyle = "rgba(8,4,2,.85)"; g.fillRect(0, y - 2, 2048, 4); } return c; }

/* one big picture for each sheet: grain, engraving, burnt cuts; and the mask of the lines for the glow */
const S = 4096, K = S / SH;
const sheetTex = sheets.map((sh, si) => { const [plain, g0] = canvas(S, S); birch(g0, S, 77 + si * 13); const [done, g] = canvas(S, S); g.drawImage(plain, 0, 0); const [mask, gm] = canvas(2048, 2048); gm.fillStyle = "#000"; gm.fillRect(0, 0, 2048, 2048); const km = 2048 / SH;
  sh.place.forEach(q => { const tf = KDSheet.tf(q, 0), path = (c, pts, k, open) => { tf(pts).forEach(([x, y], i) => i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k)); if(!open) c.closePath(); };
    const both = f => { f(g, K, "#4a2710"); f(gm, km, "#fff"); };
    (q.p.marks || []).concat(q.p.engrave ? [Object.assign({k:"text"}, q.p.engrave)] : []).forEach(m => both((c, k, ink) => { c.strokeStyle = c.fillStyle = ink; c.lineJoin = c.lineCap = "round"; c.lineWidth = Math.max(.34, (m.lw || .5) * .8) * k; c.beginPath();
      if(m.k === "circle" || m.k === "shield") path(c, Array.from({length:72}, (_, i) => [m.x + m.r * Math.cos(i * PI / 36), m.y + m.r * Math.sin(i * PI / 36)]), k); else if(m.k === "rect") path(c, [[m.x, m.y], [m.x + m.w, m.y], [m.x + m.w, m.y + m.h], [m.x, m.y + m.h]], k); else if(m.k === "rings") m.rings.forEach(r => path(c, r, k)); else if(m.k === "text") (KDGlyphs.rings(m.text, m.x, m.y, m.size) || []).forEach(r => path(c, r, k)); else if(m.pts) path(c, m.pts, k, m.k === "line"); m.fill || m.k === "text" ? c.fill("evenodd") : c.stroke(); }));
    [q.p.outer, ...(q.p.holes || [])].forEach(r => { g.save(); g.globalCompositeOperation = "multiply"; [[2.2, .18], [1.1, .3]].forEach(([w, a]) => { g.strokeStyle = `rgba(120,66,26,${a})`; g.lineWidth = w * K; g.beginPath(); path(g, r, K); g.stroke(); }); g.restore(); both((c, k, ink) => { c.strokeStyle = ink === "#fff" ? ink : "#2e1608"; c.lineWidth = .32 * k; c.beginPath(); path(c, r, k); c.stroke(); }); }); });
  return {plain:tex(plain), done:tex(done), mask:tex(mask, false)}; });

const [ec, eg] = canvas(512, 96); { const G = eg.createLinearGradient(0, 0, 0, 96); G.addColorStop(0, "#3a200d"); G.addColorStop(.14, "#74471f"); G.addColorStop(.5, "#8d5a2e"); G.addColorStop(.86, "#74471f"); G.addColorStop(1, "#3a200d"); eg.fillStyle = G; eg.fillRect(0, 0, 512, 96); eg.fillStyle = "rgba(34,17,6,.7)"; [32, 64].forEach(y => eg.fillRect(0, y - 2, 512, 4)); const r = rnd(5); for(let i = 0; i < 900; i++){ eg.fillStyle = `rgba(${r() < .5 ? "28,13,4" : "190,130,78"},${.06 + r() * .14})`; eg.fillRect(r() * 512, r() * 96, 1 + r() * 2, 4 + r() * 30); } }
const edgeT = tex(ec); edgeT.wrapS = edgeT.wrapT = THREE.RepeatWrapping; edgeT.repeat.set(1 / 60, 1 / T3);
const GLOW = {sweep:{value:-50}, hot:{value:0}};
/* faces take their colour from the place on the sheet (attribute su = place on the sheet 0…1), behind the beam the lines still glow */
function faceMat(tx, uncut, cold){ const m = new THREE.MeshStandardMaterial({map:uncut ? tx.plain : tx.done, roughness:.74, metalness:0}); m.onBeforeCompile = s => { s.uniforms.uSweep = GLOW.sweep; s.uniforms.uHot = cold ? {value:0} : GLOW.hot; s.uniforms.uMask = {value:tx.mask}; s.fragmentShader = "uniform float uSweep, uHot; uniform sampler2D uMask;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", `
    float yy = (1. - vMapUv.y) * 300.; ${uncut ? "if(yy < uSweep) discard;" : ""}
    float dd = uSweep - yy, ln = texture2D(uMask, vMapUv).r;
    float hot = dd > 0. ? exp(-dd / 9.) * 9. + exp(-dd / 45.) * .9 : exp(dd / 2.5) * 1.;
    totalEmissiveRadiance += uHot * (ln * hot * 2.6 * vec3(1., .27, .035) + vec3(1., .3, .05) * exp(-abs(dd) / .9) * 5. + vec3(1., .3, .06) * exp(-abs(dd) / 14.) * .22);`); }; m.customProgramCacheKey = () => (uncut ? "uncut" : "cut") + !!cold; return m; }
const FM = sheetTex.map((t, i) => faceMat(t, false, i > 0)), BM = sheetTex.map(t => new THREE.MeshStandardMaterial({map:t.plain, roughness:.78})), EM = new THREE.MeshStandardMaterial({map:edgeT, roughness:.86});

/* a plate: face, back and burnt edge; uv of the faces = place on the sheet */
function plate(outer, holes, t, si, uvOf){
  const sh = new THREE.Shape(outer.map(q => new THREE.Vector2(...q))); (holes || []).forEach(h => sh.holes.push(new THREE.Path(h.map(q => new THREE.Vector2(...q)))));
  const e = .22, geo = new THREE.ExtrudeGeometry(sh, {depth:t, bevelEnabled:false, curveSegments:4}), p = geo.attributes.position, n = geo.attributes.normal, g = new THREE.Group(), B = {f:[], b:[], e:[]};
  for(let i = 0; i < p.count; i += 3){ const z = n.getZ(i); (z > .5 ? B.f : z < -.5 ? B.b : B.e).push(i, i + 1, i + 2); }
  const make = (L, mat, face) => { const a = new Float32Array(L.length * 3), b = new Float32Array(L.length * 3), u = new Float32Array(L.length * 2); L.forEach((i, k) => { const x = p.getX(i), y = p.getY(i); a.set([x, y, p.getZ(i)], k * 3); b.set([n.getX(i), n.getY(i), n.getZ(i)], k * 3); if(face){ const [U, W] = uvOf([x, y]); u[k * 2] = U / SH; u[k * 2 + 1] = 1 - W / SH; } else { u[k * 2] = geo.attributes.uv.getX(i); u[k * 2 + 1] = geo.attributes.uv.getY(i); } });
    if(!face) for(let k = 0; k < L.length; k++){ const i = L[k], nx = Math.abs(n.getX(i)) > Math.abs(n.getY(i)); u[k * 2] = nx ? p.getY(i) : p.getX(i); u[k * 2 + 1] = p.getZ(i); }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(a, 3)); q.setAttribute("normal", new THREE.BufferAttribute(b, 3)); q.setAttribute("uv", new THREE.BufferAttribute(u, 2)); const m = new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = true; g.add(m); };
  make(B.f, FM[si], true); make(B.b, BM[si], true); make(B.e, EM, false); geo.dispose(); return g;
}

/* ---------- the sheets on the table ---------- */
const SX = -150, SZ = -30, SY = .3, placeOf = [], sheetG = [];
sheets.forEach((sh, si) => { const G = new THREE.Group(), y = SY, X0 = SX + (si ? (si % 2 ? 1 : -1) * Math.ceil(si / 2) * 318 : 0); G.position.set(X0, y, SZ); scene.add(G); sheetG.push({G, y});
  const holes = sh.place.map(q => KDSheet.tf(q, 0)(q.p.outer).map(([x, y]) => [x, -y])), board = plate([[0, 0], [SH, 0], [SH, -SH], [0, -SH]], holes, T3, si, ([x, y]) => [x, -y]); board.rotation.x = -PI / 2; G.add(board);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(SH, SH), faceMat(sheetTex[si], true)); top.rotation.x = -PI / 2; top.position.set(SH / 2, T3 + .06, SH / 2); top.receiveShadow = true; if(si === 0) G.add(top); G.userData.top = top;
  sh.place.forEach(q => { const tf = KDSheet.tf(q, 0), [o, ex, ey] = tf([[0, 0], [1, 0], [0, 1]]), X = V(ex[0] - o[0], 0, ex[1] - o[1]), Y = V(ey[0] - o[0], 0, ey[1] - o[1]), Z = X.clone().cross(Y); placeOf[model.parts.indexOf(q.p)] = {si, tf, pos:V(X0 + o[0], y, SZ + o[1]), q:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z))}; }); });

/* ---------- where the piece is built ---------- */
const mir = new THREE.Group(); scene.add(mir);   /* only for the arithmetic of places */
const box = new THREE.Box3(), end = model.parts.map((p, i) => { const o = new THREE.Object3D(); o.position.set(...p.pos); if(p.rot) o.rotation.set(p.rot[0], p.rot[1], p.rot[2], p.rotOrder || "XYZ"); o.updateMatrix(); p.outer.forEach(q => [0, p.t || 3].forEach(z => box.expandByPoint(V(q[0], q[1], z).applyMatrix4(o.matrix)))); return {pos:o.position.clone(), q:o.quaternion.clone()}; });
const mid = box.getCenter(V(0, 0, 0)), size = box.getSize(V(0, 0, 0)), house = kind === "house", YAW = num("yaw", house ? .16 : kind === "cryptex" ? -.42 : -.62), SPOT = V(0, 0, -(52 + Math.abs(size.x / 2 * Math.sin(YAW)) + Math.abs(size.z / 2 * Math.cos(YAW)))), HOVER = num("hover", kind === "plane" ? 34 : 50) /* what comes from below needs air */, ZZ = SPOT.z + 175;
const parts = model.parts.map((p, i) => { const g = plate(p.outer, p.holes, p.t || 3, placeOf[i].si, q => placeOf[i].tf([q])[0]); scene.add(g); return g; });
const baseM = (lift, tilt, out) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, YAW, tilt || 0, "YXZ")); return out.compose(SPOT.clone().add(V(0, lift, 0)), q, V(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z)); };

/* ---------- the timetable ---------- */
const beats = plan.steps.filter(s => s.kind !== "sort" && s.kind !== "scheme" && s.kind !== "done").length;
const CUT0 = .35, CUT1 = 3.15, START = 3.35, BEAT = num("beat", clamp(11 / beats, .11, .5)), PACE = BEAT / .46, FLY = 1.25, IN = .3, fly = [], units = [], hits = []; let t = START;
const steps = plan.steps, main = steps.filter(s => !s.node && (s.parts.length || (s.put || []).length) && s.kind !== "scheme" && s.kind !== "done" && s.kind !== "sort"), wayOf = (s, i) => { const w = s.way && s.way[i]; return w ? V(...w) : null; };
const launch = (s, unit) => { const L = s.parts; L.forEach((i, k) => { const at = t + k * Math.min(.13, .5 / L.length) * Math.min(1, PACE + .25); fly[i] = {t0:at, way:wayOf(s, i), unit}; hits.push({t:at + FLY, k:"click", s:Math.sqrt(Math.abs(THREE.ShapeUtils.area(model.parts[i].outer.map(q => new THREE.Vector2(...q)))))}); }); t += BEAT + (L.length - 1) * .1 * Math.min(1, PACE); };
main.forEach(s => { if(s.kind !== "unit"){ launch(s, null); return; }
  const own = steps.filter(q => q.node && q.parts.length && q.parts.every(i => s.put.includes(i))), w = wayOf(s, s.put[0]) || V(0, 1, 0), u = {ids:s.put, way:w, t:0}; own.forEach(q => launch(q, u)); u.t = t - BEAT + FLY + .12; units.push(u); hits.push({t:u.t + .5, k:"clack", s:60}); t = Math.max(t, u.t + .62 - FLY * .55); });
const built = Math.max(...fly.map(f => f.t0 + FLY), ...units.map(u => u.t + .5)), LAND = built + .15, DOWN = LAND + (HOVER ? .7 : .25), DUR = DOWN + num("hero", kind === "cryptex" ? 8.6 : 5.4); if(HOVER) hits.push({t:DOWN, k:"land", s:90});
/* what the finished piece shows: a propeller turns; doors open; the cryptex: the rings turn away and back to the word, the drawer comes out, its lid opens. show(t) → {move: angle} as in the 3D view */
const MV = model.moves || {}, rings = Object.keys(MV).filter(k => MV[k].step), doors = Object.keys(MV).filter(k => /^door/.test(k) && typeof MV[k].open === "number");
const RT = rings.map((k, i) => { const n = [3, -4, 2, -3, 4, -2, 3][i % 7], a = DOWN + .25 + i * .13, b = a + .75, c = DOWN + 1.75 + i * .33, d = c + .5; for(let q = 0; q < Math.abs(n); q++) hits.push({t:c + .5 * (q + .7) / Math.abs(n), k:"tick", s:30}); return {k, n, a, b, c, d}; }), OUT = rings.length ? RT[RT.length - 1].d + .25 : 0; if(OUT && MV.box) hits.push({t:OUT + .02, k:"clack", s:50}, {t:OUT + 2.05, k:"click", s:36}); doors.forEach((k, i) => hits.push({t:DOWN + .75 + i * .15, k:"tick", s:70}));
function show(t){ const o = {}; RT.forEach(q => { o[q.k] = q.n * MV[q.k].step * (io(clamp((t - q.a) / (q.b - q.a))) - io(clamp((t - q.c) / (q.d - q.c)))); }); if(OUT && MV.box){ o.box = MV.box.far * io(clamp((t - OUT) / 1.25)) * .999; if(MV.lid) o.lid = MV.lid.open * io(clamp((t - OUT - 1.3) / .75)); } doors.forEach((k, i) => { o[k] = MV[k].open * .92 * io(clamp((t - DOWN - .75 - i * .15) / 1.5)); }); return o; }
const NAME = OUT ? OUT + 1.1 : DOWN + 1.5, ax3 = a => Array.isArray(a) ? V(...a).normalize() : a === "x" ? V(1, 0, 0) : a === "z" ? V(0, 0, 1) : V(0, 1, 0);
function moved(k, o, L, q){ for(let g = 0; k && MV[k] && g < 4; k = MV[k].parent, g++){ const v = o[k]; if(!v) continue; const m = MV[k], c = V(...m.origin); if(m.tab && !m.spin){ const T = m.tab.x, u = clamp(v / (2 * PI)) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(u)); L.x += T[i] + (T[i + 1] - T[i]) * (u - i); continue; } const r = new THREE.Quaternion().setFromAxisAngle(ax3(m.axis), v); L.sub(c).applyQuaternion(r).add(c); q.premultiply(r); } }
const spins = Object.entries(model.moves || {}).filter(([k, m]) => m.spin && !/wheel/i.test(k)).map(([k]) => k), rolls = Object.entries(model.moves || {}).filter(([k, m]) => m.spin && /wheel/i.test(k)).map(([k]) => k);

/* ---------- the table and what lies on it ---------- */
const std = (c, r = .6, m = 0, o) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:r, metalness:m}, o)), add = (s, g, m, p, r) => { const q = new THREE.Mesh(g, m); q.position.set(...p); if(r) q.rotation.set(...r); q.castShadow = q.receiveShadow = true; s.add(q); return q; };
const wt = tex(walnut()); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 3); wt.offset.set(.1, .27); add(scene, new THREE.PlaneGeometry(2400, 2000), new THREE.MeshStandardMaterial({map:wt, roughness:.66}), [0, 0, 0], [-PI / 2, 0, 0]).castShadow = false;
if(sheets.length < 2){ const [c, g] = canvas(2048, 128); g.fillStyle = "#c9ccd0"; g.fillRect(0, 0, 2048, 128); g.fillStyle = "#26282b"; for(let i = 0; i <= 300; i++) g.fillRect(24 + i * 6.66, 0, 1.6, i % 10 ? i % 5 ? 26 : 38 : 54); g.font = "600 34px sans-serif"; for(let i = 0; i <= 30; i++) g.fillText(i, 28 + i * 66.6, 92); add(scene, new THREE.BoxGeometry(310, 1.2, 28), [std(0xaaaaaa, .35, .8), std(0xaaaaaa, .35, .8), new THREE.MeshStandardMaterial({map:tex(c), roughness:.34, metalness:.55}), std(0x888888), std(0xaaaaaa, .35, .8), std(0xaaaaaa, .35, .8)], [-236, .7, 170], [0, 1.66, 0]); }
const pencil = (s, p, ry, col) => { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(3.6, 3.6, 150, 6), std(col, .45), [0, 0, 0]); add(g, new THREE.ConeGeometry(3.6, 16, 12), std(0xe3c08c, .8), [0, 83, 0]); add(g, new THREE.ConeGeometry(1.1, 5, 8), std(0x222222), [0, 89.4, 0]); g.position.set(...p); g.rotation.set(0, ry, PI / 2, "YXZ"); s.add(g); return g; };
if(sheets.length < 2) pencil(scene, [214, 3.7, 150], 1.3, 0xc8862a); if(sheets.length < 2) pencil(scene, [232, 3.7, 120], 1.52, 0x23303a);
{ /* a mug */ const pr = [[0, 0], [30, 0], [36, 4], [38, 40], [38, 84], [35, 84], [34, 12], [0, 10]].map(q => new THREE.Vector2(...q)), g = new THREE.Group(); add(g, new THREE.LatheGeometry(pr, 40), std(0x33474a, .3), [0, 0, 0]); add(g, new THREE.CircleGeometry(34.6, 32), std(0x2a1409, .15), [0, 70, 0], [-PI / 2, 0, 0]); add(g, new THREE.TorusGeometry(22, 5, 10, 24, PI), std(0x33474a, .3), [37, 44, 0], [0, 0, -PI / 2]); g.position.set(-250, 0, -330); scene.add(g); }
{ /* books on the table */ const r = rnd(9); let y = 0; [[200, 26, 140, 0x6d2222], [190, 20, 132, 0x1e3a48], [176, 24, 126, 0xb98a3a]].forEach(([w, h, d, c], i) => { const g = new THREE.Group(), a = (r() - .5) * .3; add(g, new THREE.BoxGeometry(w, h, d), std(c, .7), [0, h / 2, 0]); add(g, new THREE.BoxGeometry(w - 5, h - 6, d + .6), std(0xe8dcc0, .9), [3, h / 2, 1.2]); g.position.set(270, y, -430); g.rotation.y = -.35 + a; scene.add(g); y += h; }); }

/* ---------- far away: shelf, lamp, strings of bulbs (drawn small and blurred as a lens does) ---------- */
{ const r = rnd(123), wall = add(back, new THREE.PlaneGeometry(5000, 3000), std(0x43505a, .95), [0, 900, -1500], null); wall.castShadow = false; const f = add(back, new THREE.PlaneGeometry(5000, 1700), std(0x24140b, .6), [0, -1, -800], [-PI / 2, 0, 0]);
  for(let s = 0; s < 3; s++){ add(back, new THREE.BoxGeometry(2600, 22, 240), std(0x4a2c17, .7), [0, 40 + s * 400, -1300]); let x = -1250; while(x < 1250){ const w = 26 + r() * 46, h = 190 + r() * 120; if(r() < .13){ x += 60 + r() * 120; continue; } add(back, new THREE.BoxGeometry(w - 2, h, 170), std([0x7a2a22, 0x23485a, 0xb5893c, 0x5b6a44, 0xd9c7a0, 0x3a2c44, 0x8a4b22][r() * 7 | 0], .75), [x + w / 2, 51 + s * 400 + h / 2, -1290], [0, 0, r() < .08 ? .16 : 0]); x += w; } } }
const lampG = new THREE.Group(), shade = new THREE.MeshStandardMaterial({color:0x8a5a22, emissive:0xffa24a, emissiveIntensity:1, side:THREE.DoubleSide}); { add(lampG, new THREE.CylinderGeometry(9, 9, 330, 16), std(0xb98a3a, .3, .8), [0, 165, 0]); add(lampG, new THREE.CylinderGeometry(70, 80, 18, 32), std(0xb98a3a, .3, .8), [0, 9, 0]); add(lampG, new THREE.CylinderGeometry(70, 150, 150, 40, 1, true), shade, [0, 380, 0]); lampG.position.set(-640, -215, -900); back.add(lampG); }
const bulbM = new THREE.MeshBasicMaterial({color:0xffffff}), bulbs = []; { const r = rnd(31); [[620, -1050, 160], [500, -950, 210], [760, -1180, 130]].forEach(([y, z, sag], k) => { for(let i = 0; i < 15; i++){ const u = i / 14 * 2 - 1, b = new THREE.Mesh(new THREE.SphereGeometry(13, 12, 8), bulbM); b.position.set(u * 900 + r() * 30, y - sag * (1 - u * u) + (k % 2 ? 60 * u : -40 * u), z); back.add(b); bulbs.push(b); } }); }

/* ---------- light ---------- */
const key = new THREE.DirectionalLight(0xffe2bd, 2.6), sky = new THREE.DirectionalLight(0xe4e2ea, 1), rim = new THREE.DirectionalLight(0xffa860, .8), beam = new THREE.PointLight(0xff7a24, 0, 500, 1.4);
[key, sky, rim].forEach((l, i) => { l.castShadow = true; l.shadow.mapSize.set(num("sm", 1408), num("sm", 1408)); Object.assign(l.shadow.camera, {left:-560, right:560, top:560, bottom:-560, near:50, far:2600}); l.shadow.bias = -.0006; l.shadow.normalBias = .35; scene.add(l, l.target); l.target.position.set(0, 30, -20); });
scene.add(beam); scene.add(new THREE.AmbientLight(0xffe6cc, .22));
{ const e = new THREE.Scene(); e.background = new THREE.Color(.05, .055, .07); [[[-6, 7, 4], [5, 5], [14, 11, 8]], [[7, 4, -3], [3, 6], [9, 5, 2]], [[0, 9, -4], [8, 2], [3, 3.6, 5]]].forEach(([p, s, c]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...s), new THREE.MeshBasicMaterial({color:new THREE.Color(...c), side:THREE.DoubleSide})); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); }); const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(e, .03).texture; scene.environmentIntensity = .3; }
const bk = new THREE.DirectionalLight(0xffd2a0, .8), bl = new THREE.PointLight(0xffa24a, 1, 1500, .8), bh = new THREE.HemisphereLight(0xa8bfe0, 0x3a2414, .8); bk.position.set(-400, 900, 600); bl.position.set(-640, 200, -800); back.add(bk, bl, bh);

/* a light in the windows of a house */
const home = new THREE.PointLight(0xffb45e, 0, 420, 1.1); if(house){ home.castShadow = true; home.shadow.mapSize.set(512, 512); home.shadow.camera.near = 1.5; home.shadow.camera.far = 600; home.shadow.bias = -.004; scene.add(home); }
/* sparks of the beam */
const spark = new THREE.Mesh(new THREE.SphereGeometry(.55, 6, 5), new THREE.MeshBasicMaterial({color:new THREE.Color(30, 13, 3)})), SP = new THREE.InstancedMesh(spark.geometry, spark.material, 90); SP.frustumCulled = false; scene.add(SP); const spD = (() => { const r = rnd(8); return Array.from({length:90}, (_, i) => ({o:r(), x:r() * 280 + 10, vx:(r() - .5) * 90, vy:40 + r() * 130, vz:(r() - .5) * 90 - 25, l:.25 + r() * .35})); })();

/* ---------- the camera ---------- */
const big = Math.max(size.x, size.z), k0 = clamp(Math.max(Math.hypot(size.x, size.z) / (house ? 206 : 258), size.y / 135), .68, 1.7), hy = size.y;
const CAM = [[0, [60, 890, 660], [-16, 0, 92]], [CUT1, [-50, 800, 690], [0, 0, 84]], [START + 1.7, [-230, 420, 640], [0, 34, -40]], [lerp(START, built, .36), [-310 * k0, 235, 490 * k0], [0, HOVER + hy * .42, -140]], [lerp(START, built, .68), [130 * k0, 150, 470 * k0], [6, HOVER + hy * .4, -160]], [built, [225 * k0, 165, 520 * k0 - 50], [4, HOVER + hy * .45, -168]], [DOWN + .6, [270 * k0, 146, 530 * k0 - 80], [0, hy * .7, -175]], [DUR, [345 * k0, 112, 480 * k0 - 100], [0, hy * .8 + 6, -175]]];
if(rings.length) CAM.splice(5, CAM.length - 5, [DOWN + .3, [-70, 175, 400], [2, 48, -168]], [OUT - .5, [-30, 168, 385], [4, 48, -168]], [OUT + 1.3, [395, 190, 400], [34, 50, -150]], [DUR, [440, 172, 420], [36, 60, -150]]);
CAM.forEach((c, i) => { if(i > 2){ c[1][2] += ZZ; c[2][2] += ZZ; } });
function view(t, eye, at){ let i = 0; while(i < CAM.length - 2 && t > CAM[i + 1][0]) i++; const g = j => CAM[clamp(j, 0, CAM.length - 1)], a = g(i), b = g(i + 1), h = b[0] - a[0], u = clamp((t - a[0]) / h), slope = (j, w, k) => { if(j <= 0 || j >= CAM.length - 1) return 0; const p = g(j - 1), q = g(j + 1); return (q[w][k] - p[w][k]) / (q[0] - p[0]); };
  const f = w => [0, 1, 2].map(k => { const p0 = a[w][k], p1 = b[w][k], m0 = slope(i, w, k) * h, m1 = slope(i + 1, w, k) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * p1 + (u3 - u2) * m1; }); eye.set(...f(1)); at.set(...f(2)); }

/* ---------- the state at the time t ---------- */
const M = new THREE.Matrix4(), MQ = new THREE.Quaternion(), tmp = new THREE.Matrix4(), E1 = {p:V(0, 0, 0), q:new THREE.Quaternion(), s:V(1, 1, 1)};
function pose(t){
  GLOW.sweep.value = lerp(-6, 312, clamp((t - CUT0) / (CUT1 - CUT0))); GLOW.hot.value = ss(CUT0 - .1, CUT0 + .1, t) * (1 - ss(CUT1, CUT1 + .7, t)); const on = GLOW.hot.value * (t < CUT1 ? 1 : 0); sheetG[0].G.userData.top.visible = t < CUT1;
  beam.intensity = on * 1100; beam.position.set(SX + 150 + 60 * Math.sin(t * 9), 40, SZ + GLOW.sweep.value);
  spD.forEach((s, i) => { const per = .7, u = ((t / per + s.o) % 1) * per, born = t - u, sw = lerp(-6, 312, clamp((born - CUT0) / (CUT1 - CUT0))), ok = u < s.l && born > CUT0 + .05 && born < CUT1 - .05; const c = ok ? 1 - u / s.l : 0; tmp.makeScale(c, c, c).setPosition(SX + s.x + s.vx * u, 4 + s.vy * u - 260 * u * u, SZ + sw + s.vz * u); SP.setMatrixAt(i, tmp); }); SP.instanceMatrix.needsUpdate = true;
  const down = clamp((t - LAND) / (DOWN - LAND)), b = t > DOWN ? Math.exp(-(t - DOWN) * 9) * Math.abs(Math.sin((t - DOWN) * 15)) * 5 : 0, lift = HOVER * (1 - down * down) + b + (t < LAND ? Math.sin(t * 1.7) * 1.6 : 0);
  baseM(lift, 0, M); M.decompose(E1.p, MQ, E1.s);
  units.forEach(u => { const k = clamp((t - u.t) / .5); u.off = 62 * (1 - io(k)); });
  const turn = t > DOWN ? show(t) : {}; spins.forEach(k => { const s = Math.max(0, t - DOWN - .1), v = ss(0, 1.6, s); turn[k] = 15 * (s < 1.6 ? s * v * .5 : s - .8); });
  parts.forEach((g, i) => { const f = fly[i], A = placeOf[i], p = model.parts[i]; if(!f || t <= f.t0){ g.position.copy(A.pos); g.quaternion.copy(A.q); return; }
    const u = (t - f.t0) / FLY, a = clamp(u / (1 - IN)), c = clamp((u - (1 - IN)) / IN), w = f.way ? f.way.clone() : V(0, 1, 0), L = V(0, 0, 0).copy(end[i].pos), q = end[i].q.clone();
    if(p.move) moved(p.move, turn, L, q);
    if(f.unit) L.addScaledVector(f.unit.way, f.unit.off); L.addScaledVector(w, 46 * (1 - c * c)); L.applyMatrix4(M); q.premultiply(MQ);
    if(a < 1){ const k = io(a), up = Math.sin(PI * a) * 70 + ss(0, .16, a) * 14 * (1 - a); g.position.lerpVectors(A.pos, L, k); g.position.y += up; g.quaternion.slerpQuaternions(A.q, q, ss(.08, .95, a)); } else { g.position.copy(L); g.quaternion.copy(q); } });
}

/* ---------- a frame ---------- */
const HF = {type:THREE.HalfFloatType, format:THREE.RGBAFormat, minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter}, one = new THREE.WebGLRenderTarget(W, H, HF), sum = new THREE.WebGLRenderTarget(W, H, {type:THREE.FloatType, format:THREE.RGBAFormat, minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter, depthBuffer:false}), bw = W >> 2, bhh = H >> 2, far1 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, HF), far2 = new THREE.WebGLRenderTarget(bw, bhh, HF), blA = new THREE.WebGLRenderTarget(bw, bhh, HF), blB = new THREE.WebGLRenderTarget(bw, bhh, HF);
const FS = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), QS = new THREE.Scene(); QS.add(quad); quad.frustumCulled = false;
const vs = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", shader = (u, fs, o) => new THREE.ShaderMaterial(Object.assign({uniforms:u, vertexShader:vs, fragmentShader:"varying vec2 v; " + fs, depthTest:false, depthWrite:false}, o)), pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(QS, FS); };
const addM = shader({a:{value:one.texture}, k:{value:1 / N}}, "uniform sampler2D a; uniform float k; void main(){ gl_FragColor = vec4(min(texture2D(a, v).rgb, vec3(40.)) * k, k); }", {blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, transparent:true});
const copyM = shader({a:{value:far2.texture}}, "uniform sampler2D a; void main(){ gl_FragColor = vec4(texture2D(a, v).rgb, 1.); }");
const discM = shader({a:{value:far1.texture}, r:{value:.03}, q:{value:W / H}}, "uniform sampler2D a; uniform float r, q; void main(){ vec3 s = vec3(0.); float n = 0.; for(int i = 0; i < 110; i++){ float f = float(i) + .5, d = sqrt(f / 110.), g = f * 2.39996; vec3 c = min(texture2D(a, v + vec2(cos(g), sin(g) * q) * d * r).rgb, vec3(14.)); float w = .75 + .5 * d; s += c * w; n += w; } gl_FragColor = vec4(s / n, 1.); }");
const brightM = shader({a:{value:sum.texture}}, "uniform sampler2D a; void main(){ vec3 c = texture2D(a, v).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(min(c, vec3(12.)) * smoothstep(.95, 2.2, l), 1.); }");
const gaussM = shader({a:{value:null}, d:{value:new THREE.Vector2()}}, "uniform sampler2D a; uniform vec2 d; void main(){ vec3 s = vec3(0.); float n = 0.; for(int i = -14; i <= 14; i++){ float w = exp(-float(i * i) / 60.); s += texture2D(a, v + d * float(i)).rgb * w; n += w; } gl_FragColor = vec4(s / n, 1.); }");
const [oc, og] = canvas(W, H), OT = tex(oc, false); OT.minFilter = THREE.LinearFilter; OT.generateMipmaps = false;
const outM = shader({a:{value:sum.texture}, b:{value:blA.texture}, o:{value:OT}, oa:{value:0}, ex:{value:1}, sd:{value:0}, fade:{value:1}}, `uniform sampler2D a, b, o; uniform float oa, ex, sd, fade;
  vec3 aces(vec3 x){ x *= .72; const mat3 A = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), B = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x = A * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081); return clamp(B * x, 0., 1.); }
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + sd) * 43758.5453); }
  void main(){ vec3 c = texture2D(a, v).rgb + texture2D(b, v).rgb * .42; vec2 q = v - .5; c *= ex * (1. - dot(q, q) * .85); c = aces(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
    vec4 k = texture2D(o, v); c *= 1. - oa * .72 * smoothstep(.66, .84, v.y) ; c = mix(c, k.rgb / max(k.a, .001), k.a * oa); c += (h(gl_FragCoord.xy) - .5) * .018; gl_FragColor = vec4(c * fade, 1.); }`);
function title(){ og.clearRect(0, 0, W, H); const u = W / 1080; og.textAlign = "center"; og.fillStyle = "#f6e7c8"; og.shadowColor = "rgba(0,0,0,.55)"; og.shadowBlur = 24 * u; og.font = `600 ${124 * u}px FilmTitle, Georgia, serif`; og.fillText("Karlo_design", W / 2, 330 * u); og.fillStyle = "#e0ad55"; og.fillRect(W / 2 - 70 * u, 372 * u, 140 * u, 3 * u); og.font = `500 ${46 * u}px Inter, Helvetica, Arial, sans-serif`; og.fillStyle = "#f1e3c6"; og.fillText("karloworld.com", W / 2, 446 * u); OT.needsUpdate = true; }
const hal = (i, b) => { let f = 1, r = 0; while(i > 0){ f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const eye = V(0, 0, 0), at = V(0, 0, 0), side = V(0, 0, 0), upv = V(0, 0, 0), dir = V(0, 0, 0);
function draw(f){ const t0 = f / FPS, eve = ss(built - 1.5, DOWN + 1.2, t0), r = rnd(f * 131 + 17), j0 = r(), j1 = r(), hero = ss(DOWN - .4, DOWN + 1, t0);
  R.setRenderTarget(sum); R.setClearColor(0, 0); R.clear();
  /* far away once per frame: small, then through a round opening */
  view(t0, eye, at); cam.position.copy(eye); cam.lookAt(at); cam.clearViewOffset(); cam.updateMatrixWorld(true); bk.intensity = lerp(3.4, .5, eve); bh.intensity = lerp(2.6, .7, eve); bl.intensity = lerp(60, 420, eve); shade.emissiveIntensity = lerp(.6, 2., eve); bulbs.forEach((b, i) => { b.visible = true; }); const bv = lerp(.6, 7, ss(i0(eve), 1, eve)); bulbM.color.setRGB(bv, bv * .5, bv * .16);
  R.setRenderTarget(far1); R.setClearColor(0x0b0f15, 1); R.clear(); R.render(back, cam); discM.uniforms.r.value = lerp(.02, .034, eve); pass(discM, far2);
  key.intensity = lerp(3.5, 3.6, eve); key.color.setRGB(1, lerp(.91, .82, eve), lerp(.8, .6, eve)); rim.intensity = lerp(.7, 2., eve); const skyI = lerp(2.4, 1.35, eve);
  if(house){ home.intensity = 900 * ss(built, DOWN + 1.4, t0); home.position.set(SPOT.x, size.y * .3, SPOT.z); }
  const lens = lerp(4, 5.2, eve), foc = eye.distanceTo(at) - 8;
  for(let n = 0; n < N; n++){ const a = hal(n + 1, 2), b = hal(n + 1, 3), c = hal(n + 1, 5), d = hal(n + 1, 7), e = (a + j0) % 1, g = (b + j1) % 1; const t = t0 + ((n + .5) / N - .5) * .5 / FPS; pose(t); view(t, eye, at);
    dir.subVectors(at, eye).normalize(); side.crossVectors(dir, V(0, 1, 0)).normalize(); upv.crossVectors(side, dir); const lr = Math.sqrt((n + .5) / N) * lens, la = n * 2.39996 + j0 * 6.28; cam.position.copy(eye).addScaledVector(side, lr * Math.cos(la)).addScaledVector(upv, lr * Math.sin(la)); cam.lookAt(V(0, 0, 0).copy(eye).addScaledVector(dir, foc)); cam.setViewOffset(W, H, a - .5, b - .5, W, H); cam.updateMatrixWorld(true);
    key.position.set(lerp(-460, 330, eve) + (e - .5) * 200, lerp(760, 520, eve) + (c - .5) * 140, lerp(330, 620, eve) + (g - .5) * 200); rim.position.set(-560 + (g - .5) * 260, 420 + (e - .5) * 160, -760 + (c - .5) * 200);
    /* sky: one direction of the upper half for each pass, more from above */
    const st = Math.sqrt(e) * .97, sa = g * 6.283; sky.position.set(Math.cos(sa) * st * 900, Math.sqrt(1 - st * st) * 900 + 40, Math.sin(sa) * st * 900 - 20); sky.intensity = skyI;
    R.setRenderTarget(one); R.setClearColor(0, 1); R.clear(); pass(copyM, one); R.setRenderTarget(one); R.clearDepth(); R.render(scene, cam); pass(addM, sum); }
  pass(brightM, blA); [[1, 0], [0, 1], [2.6, 0], [0, 2.6]].forEach(([x, y], i) => { gaussM.uniforms.a.value = (i % 2 ? blB : blA).texture; gaussM.uniforms.d.value.set(x / bw, y / bhh); pass(gaussM, i % 2 ? blA : blB); });
  outM.uniforms.oa.value = ss(NAME, NAME + .9, t0); outM.uniforms.ex.value = lerp(1.25, 1.3, eve); outM.uniforms.sd.value = f % 97; outM.uniforms.fade.value = ss(0, .25, t0 + .12) * (1 - ss(DUR - .35, DUR, t0)); pass(outM, null); R.getContext().finish(); }
const i0 = () => .15;
/* fonts, if they are given beside this file */
await Promise.all([["FilmTitle", "../../assets/fonts/playfair.ttf"]].map(([n, f]) => new FontFace(n, `url(${f})`).load().then(q => document.fonts.add(q)).catch(() => {}))); title();
window.film = {frames:Math.round(DUR * FPS), fps:FPS, W, H, draw, marks:{cut:[CUT0, CUT1], hits:hits.sort((a, b) => a.t - b.t), lifts:fly.map(f => f.t0), land:DOWN, spin:spins.length ? DOWN + .1 : 0, dur:DUR}, parts:parts.length};
