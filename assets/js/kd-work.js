/* Karlo_design — KDWork: the page's side of the background thread (kd-work-bg.js).
     KDWork.ok(kind) → can the thread build it? · build(kind, p) · limits(kind, p) · fit(kind, p) · guide(kind, p) → Promises (reject = do it on the page)
   What the page asks last is done first; the last 40 answers are kept, so going back to a builder is instant.
   assets/data/studio-limits.json = the size ranges of every model with usual settings, worked out beforehand (tests/kits/limits.cjs; its `v` must match
   the versions of the kit scripts, otherwise the table is ignored and the thread finds the range). */
(() => {
"use strict";
const KIND = ["lamp", "car", "moto", "bike", "dino", "plane", "tree", "house", "tank", "ship", "room", "park", "blaster", "track", "stadium", "loco", "cryptex", "vinci", "beat", "flyer"];
const FILES = ["vendor/polygon-clipping.umd.min.js", "studio-models.js", "studio-kits.js", "studio-kits2.js", "studio-house.js", "design-geo.js", "design-gen.js", "kd-ship-fig.js", "kd-ship.js", "kd-art.js", "kd-room-fig.js", "kd-room.js", "kd-gears.js", "kd-park-art.js", "kd-park.js", "kd-blaster.js", "kd-blaster-rich.js", "kd-blaster-rich2.js", "kd-track.js", "kd-tank.js", "kd-stadium-art.js", "kd-stadium.js", "kd-loco.js", "kd-cryptex.js", "kd-vinci.js", "kd-vinci-text.js", "kd-beat-art.js", "kd-beat.js", "kd-beat-text.js", "kd-flyer.js", "kd-flyer-text.js"];
const src = f => { const s = [...document.scripts].find(x => (x.getAttribute("src") || "").split("?")[0].endsWith("/" + f)); return s ? s.src : ""; };
const V = "?v=tp1", libs = FILES.map(src).filter(Boolean), sig = libs.map(u => u.split("/").pop()).join(" ");
const kept = new Map(), u = f => new URL("assets/js/" + f, location.href).href; let dead = !window.Worker || libs.length < 5;
/* two threads: pieces to show in one, the long sums (size ranges, assembly check) in the other, so a sum never holds up a piece */
function lane(){
  let w = null, n = 0, run = null; const Q = [], wait = new Map();
  const fail = () => { dead = true; if(w) w.terminate(); w = null; [...wait.values()].concat(Q).forEach(j => j.no(new Error("worker"))); wait.clear(); Q.length = 0; run = null; };
  const next = () => { if(run || !w || !Q.length) return; let i = 0; Q.forEach((j, k) => { if(j.pr >= Q[i].pr) i = k; }); const j = Q.splice(i, 1)[0]; run = ++n; wait.set(run, j); w.postMessage(Object.assign({id:run}, j.d)); };
  const start = () => { if(w || dead) return;
    try{ w = new Worker("assets/js/kd-work-bg.js" + V); }catch(e){ dead = true; return; }
    w.onerror = fail;
    w.onmessage = e => { const j = wait.get(e.data.id); wait.delete(e.data.id); run = null; if(j) e.data.err ? j.no(new Error(e.data.err)) : j.ok(e.data.r); next(); };
    run = 1; wait.set(0, {ok(){}, no:fail}); w.postMessage({id:0, op:"init", libs:libs.concat(["kd-sheet.js?v=pk3", "kd-fit.js?v=lc1", "kd-asm.js" + V, "kd-plan-wheels.js" + V, "kd-plan-kits.js" + V, "kd-plan.js" + V, "kd-limits.js" + V].map(u))}); };
  return {start, Q, add(j){ start(); if(!w) return j.no(new Error("page")); Q.push(j); next(); }};
}
const show = lane(), sums = lane();
function ask(d, pr){
  if(dead || !KIND.includes(d.kind)) return Promise.reject(new Error("page"));
  const L = d.op === "build" ? show : sums, key = JSON.stringify(d);
  if(kept.has(key)){ const p = kept.get(key), q = L.Q.find(j => j.key === key); kept.delete(key); kept.set(key, p); if(q) q.pr = Math.max(q.pr, pr); return p; }
  const p = new Promise((ok, no) => L.add({d, key, pr, ok, no})); kept.set(key, p); p.catch(() => kept.delete(key)); if(kept.size > 40) kept.delete(kept.keys().next().value); return p;
}
/* the ranges worked out beforehand + those this device already found */
const LS = "kd_lim_" + (() => { let h = 0; for(const c of sig) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); })(), T = {}; let mine = {};
try{ Object.keys(localStorage).filter(k => /^kd_lim_/.test(k) && k !== LS).forEach(k => localStorage.removeItem(k)); mine = JSON.parse(localStorage.getItem(LS) || "{}"); }catch(e){}
const table = fetch("assets/data/studio-limits.json" + V).then(r => r.ok ? r.json() : null).then(j => { if(j && j.v === sig) Object.assign(T, j.t); }).catch(() => 0);
const unpack = (k, a) => a && {sk:a[0], lo:a[1], hi:a[2], one:a[3]};
window.KDWork = {sig, table, ok:k => !dead && KIND.includes(k),
  build:(kind, p, low) => ask({op:"build", kind, p}, low ? 0 : 3), fit:(kind, p) => ask({op:"fit", kind, p}, 1), guide:(kind, p) => ask({op:"guide", kind, p}, 4),
  known:key => unpack(key, T[key] || mine[key]),
  near:kind => { const k = Object.keys(T).find(x => x.startsWith(kind + "[")); return k ? unpack(k, T[k]) : null; },
  limits:(kind, p) => ask({op:"limits", kind, p}, 2).then(r => { if(r){ mine[KDLimits.key(kind, p)] = [r.sk, r.lo, r.hi, r.one]; const ks = Object.keys(mine); if(ks.length > 120) delete mine[ks[0]]; try{ localStorage.setItem(LS, JSON.stringify(mine)); }catch(e){} } return r; })};
show.start();
})();
