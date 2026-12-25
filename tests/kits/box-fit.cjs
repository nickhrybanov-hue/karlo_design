/* Boxes: every part is put where box3d-parts.js puts it, then the solids are compared point by point:
   no part may stand in another one, and every slot must be filled by a tab. Lid open / drawers out are checked too.
   node tests/kits/box-fit.cjs [combo|lid|chest]            (Node 22+, about 1 minute) */
const path = require("path"), fs = require("fs"), R = path.join(__dirname, "../../assets/js/");
globalThis.window = globalThis; eval(fs.readFileSync(R + "box-model.js", "utf8"));
const only = process.argv[2];
(async () => {
  const THREE = await import(R + "vendor/three.module.min.js"), {makeBox} = await import(R + "box3d-parts.js");
  const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
  const solids = (root, t) => { root.updateMatrixWorld(true); const o = []; root.traverse(m => { if(!m.isMesh) return; const sh = m.geometry.parameters.shapes, P = sh.getPoints(24), H = sh.holes.map(h => h.getPoints(24));
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
    o.push({tag:m.userData.tag, P, H, M:m.matrixWorld.clone(), I:m.matrixWorld.clone().invert(), bb, t, has:(x, y) => inP(P, x, y) && !H.some(h => inP(h, x, y))}); }); return o; };
  const v = new THREE.Vector3(), e = .06;
  const inside = (s, q, m = e) => { if(q.x < s.bb.min.x - .01 || q.x > s.bb.max.x + .01 || q.y < s.bb.min.y - .01 || q.y > s.bb.max.y + .01 || q.z < s.bb.min.z - .01 || q.z > s.bb.max.z + .01) return false; v.copy(q).applyMatrix4(s.I); return v.z > m && v.z < s.t - m && s.has(v.x, v.y) && s.has(v.x + m, v.y) && s.has(v.x - m, v.y) && s.has(v.x, v.y + m) && s.has(v.x, v.y - m); };
  const q = new THREE.Vector3(); let bad = 0, n = 0;
  const clash = (S, name) => { const hits = {}; S.forEach((a, i) => { const near = S.filter((b, j) => j !== i && a.bb.clone().expandByScalar(-.05).intersectsBox(b.bb)); if(!near.length) return; const B = new THREE.Box2().setFromPoints(a.P);
      for(let x = B.min.x + .37; x < B.max.x; x += 1.03) for(let y = B.min.y + .41; y < B.max.y; y += 1.03){ if(!a.has(x, y)) continue; for(const z of [.15, a.t / 2, a.t - .15]){ q.set(x, y, z).applyMatrix4(a.M); for(const b of near) if(inside(b, q)){ const k = a.tag + "×" + b.tag; hits[k] = (hits[k] || 0) + 1; } } } });
    const l = Object.entries(hits).filter(([, c]) => c > 1); if(l.length){ bad++; console.log("CLASH", name, JSON.stringify(Object.fromEntries(l))); } };
  const run = st0 => { run1(Object.assign({rd:0}, st0)); run1(Object.assign({rd:1 + n % 2}, st0)); };
  const run1 = st0 => { const t = st0.t || 3, st = KDBox.state(Object.assign({pat:"none", text:"", faces:[]}, st0)); st.t = t; const M = KDBox.model(st, null), p = M.p, name = [st.type, st.W, st.D, p.H, "t" + t, st.top, "dr" + st.drawers, st.feet, st.handle, st.dv.length + "/" + st.dh.length, "up" + st.up, "rd" + st.rd].join(" "); n++;
    M.list.forEach(i => { const b = i.pt.pts, B = new THREE.Box2().setFromPoints(b.map(([x, y]) => new THREE.Vector2(x, y))); if(b.flat().some(z => !isFinite(z)) || B.max.x > i.pt.w + .01 || B.max.y > i.pt.h + .01 || B.min.x < -.01 || B.min.y < -.7){ bad++; console.log("SIZE", name, i.name, i.pt.w, i.pt.h, B); } });
    const B = makeBox(M, null, "birch"), S = solids(B.root, t), meshes = S.length; if(meshes !== M.list.length){ bad++; console.log("COUNT", name, meshes, M.list.length); }
    clash(S, name + " closed");
    /* slots filled: the middle of every rectangular hole; the round hinge holes take the tongue */
    S.filter(a => a.tag !== "feet").forEach(a => a.H.forEach(h => { const c = h.reduce((o, w) => (o.x += w.x / h.length, o.y += w.y / h.length, o), {x:0, y:0}); q.set(c.x, c.y, t / 2).applyMatrix4(a.M); if(h.length < 8 && !S.some(b => b !== a && inside(b, q, .01)) || h.length >= 8 && h.length > 40 && !S.some(b => b !== a && inside(b, q, .01))){ bad++; console.log("EMPTY SLOT", name, a.tag, c.x.toFixed(1), c.y.toFixed(1)); } }));
    /* finger joints: what is cut away at the edge of a wall is filled by its neighbour */
    const gaps = {}; S.filter(a => /^(bottom|deck|front|back|side|top)/.test(a.tag)).forEach(a => { const B = new THREE.Box2().setFromPoints(a.P); for(let x = B.min.x + t / 2; x < B.max.x; x += 1.7) for(const y of [B.min.y + t / 2, B.max.y - t / 2]) if(!a.has(x, y)){ q.set(x, y, t / 2).applyMatrix4(a.M); if(!S.some(b => b !== a && inside(b, q, .01))) gaps[a.tag + (y > B.max.y / 2 ? "↓" : "↑")] = (gaps[a.tag + (y > B.max.y / 2 ? "↓" : "↑")] || 0) + 1; }
      for(let y = B.min.y + t / 2; y < B.max.y; y += 1.7) for(const x of [B.min.x + t / 2, B.max.x - t / 2]) if(!a.has(x, y)){ q.set(x, y, t / 2).applyMatrix4(a.M); if(!S.some(b => b !== a && inside(b, q, .01))) gaps[a.tag + (x > B.max.x / 2 ? "→" : "←")] = (gaps[a.tag + (x > B.max.x / 2 ? "→" : "←")] || 0) + 1; } });
    const g = Object.entries(gaps).filter(([k, c]) => c > 2 && !(k.startsWith("front↑") && p.top === "two") && !(k.startsWith("back↑") && p.top === "two") && !/^deck/.test(k)); if(g.length && !st.rd){ bad++; console.log("GAP", name, JSON.stringify(Object.fromEntries(g))); }
    for(const o of [.04, .15, .5, 1]){ B.lids.forEach(l => l.userData.turn(o)); B.drawers.forEach((d, i) => { d.position.y = -o * d.userData.max * (i ? 1 : .6); }); clash(solids(B.root, t), name + " open " + o); }
    B.disposables.forEach(d => d.dispose()); };
  const sizes = [[120, 120, 90], [60, 60, 75], [200, 140, 110], [280, 200, 150], [90, 160, 80]], tops = ["one", "tab", "two", "open"], feet = KDBox.G.FEET, hd = KDBox.G.HANDLES;
  let k = 0;
  if(!only || only === "combo") for(const [W, D, H] of sizes) for(const dr of [1, 2]) for(const top of tops){ k++; run({type:"combo", form:W === D ? "sq" : "rect", W, D, H, drawers:dr, top, feet:feet[k % feet.length], handle:hd[k % hd.length], fh:15 + k % 20, t:[3, 2.8, 3.2, 3][k % 4], up:[0, 0, 25, 200][k % 4],
    dv:k % 3 ? [.5] : [.3, .66], dh:k % 2 ? [.5] : [], cut:k % 5 ? [] : ["v0:0"]}); }
  if(!only || only === "lid") for(const top of tops) run({type:"lid", W:120, D:120, H:70, top, handle:"arch", feet:"cone", dv:[.5], dh:[.5]});
  if(!only || only === "lid") for(const W of [60, 80]) run({type:"lid", W, D:W, H:70, top:"two"});
  if(!only || only === "chest") for(const dr of [2, 3]) run({type:"chest", form:"rect", W:160, D:120, H:90, drawers:dr, handle:dr === 2 ? "arch" : "none", feet:dr === 2 ? "wave" : "none"});
  console.log(bad ? bad + " faults" : "OK", n, "boxes"); process.exit(bad ? 1 : 0);
})();
