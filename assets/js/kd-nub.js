/* Karlo_design — KDNub: a slot that holds although the plywood is thinner here and thicker there
   (owner, Dec 31: «сразу надо такие пазы, чтобы держали соединение со средней натяжкой и диапазоном перепада до 0,2 мм»).
   KDNub.use(model) → the same kit, only for the cutting files, after KDTight, KDClick and KDSoft. The walls of a press-fit slot step back a little (a thick
   tab still goes in) and low round nubs stand on them; the nubs dent the tab, so the force changes slowly with the thickness.
   Which form (sizes: tools/slots/t02-t04, docs/slot-standard.md; thickness ±SPREAD round the number typed in):
   · three: two nubs on the side with more wood, one opposite. Tab up to 14 mm, wood beside the slot ≥ 3 mm (or one plate);
   · two: small nubs near both ends, on the side with more wood; the other wall stays plain, so it bears evenly. Longer tabs and slots near an edge;
   · light: the three, lower. Four and more such tabs in one plate: they go in at the same time;
   · one: a single nub in the middle, for a plate that goes over ten letters at once and has play for that (part.ease + part.grip: the discs of the cryptex). Every letter sits, every disc stays the same part;
   · open: a slot open on one side with ≥ 6 mm of wood on both sides: two and one, nearer the middle.
   Not touched: slots with play on purpose (between the ends of a unit, lids, what turns), windows, bent plates, part.hard, tabs under 3.5 mm.
   KDNub.mode() / mode("on" | "off") = the master's choice on this device. model.nubs = {n, three, two, one, light, open, no} */
(function(root){
"use strict";
const SPREAD = .1, KERF = .15, KEY = "kd_nub", FOOT = .2, SHORT = 3.5, LONG = 14, MANY = 4;
const back = t => SPREAD + .012 * t;   /* the slot is this much wider than the plate */
const FORM = {
  three:t => ({r:.35 + .025 * t, g:t > 3.3 ? .18 : .22, at:.32, one:true}),
  light:t => ({r:.24 + .027 * t, g:.14, at:.32, one:true}),
  open:t => ({r:.27 + .023 * t, g:.18, at:.2, one:true}),
  two:() => ({r:.25, g:.14, at:.42, one:false}),
  one:() => ({r:.25, g:.13, at:0, one:false})};
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const inP = (P, x, y) => { let c = false; for(let i = 0, j = P.length - 1; i < P.length; j = i++){ const a = P[i], b = P[j]; if((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/* how far from the point q along d is the next outline (from .02 mm on) */
const ray = (Ps, q, d) => { let m = 99; Ps.forEach(P => P.forEach((a, i) => { const b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], k = d[0] * ey - d[1] * ex; if(Math.abs(k) < 1e-9) return; const s = ((a[0] - q[0]) * ey - (a[1] - q[1]) * ex) / k, w = ((a[0] - q[0]) * d[1] - (a[1] - q[1]) * d[0]) / k; if(s > .02 && w >= 0 && w <= 1) m = Math.min(m, s); })); return m; };
/* a nub as points [along, height over the wall], h high, tip radius r, soft at the foot */
function nub(h, r){
  const f = FOOT, k = f - h + r, x = Math.sqrt((r + f) * (r + f) - k * k), a = Math.atan2(x, k), out = [];   /* a = where the foot arc meets the tip arc */
  for(let i = 0; i <= 3; i++){ const g = a * i / 3; out.push([-x + f * Math.sin(g), f - f * Math.cos(g)]); }
  for(let i = 1; i < 8; i++){ const g = -a + 2 * a * i / 8; out.push([r * Math.sin(g), h - r + r * Math.cos(g)]); }
  for(let i = 3; i >= 0; i--){ const g = a * i / 3; out.push([x - f * Math.sin(g), f - f * Math.cos(g)]); }
  return {pts:out, half:x};
}
/* the wall edge i → i + 1 of P steps back by `off` (away from the slot, direction n) and carries the nubs L = [[distance along it, nub]…] */
function wall(P, i, n, off, L){
  const a = P[i], b = P[(i + 1) % P.length], l = len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (x, h) => [a[0] + u[0] * x + n[0] * (off - h), a[1] + u[1] * x + n[1] * (off - h)];
  return {a:at(0, 0), b:at(l, 0), mid:L.slice().sort((p, q) => p[0] - q[0]).flatMap(([x, N]) => N.pts.map(p => at(x + p[0], p[1])))};
}
function use(m, force){
  if(!m || !m.parts || !root.KDTight || m.nubs || (!force && mode() === "off")) return m;
  const J = root.KDTight.check(m, {deep:true}).joints, st = {n:0, three:0, two:0, one:0, light:0, open:0, no:0}, plan = [];
  J.forEach(j => {
    const B = j.B, t = j.A.t || 3; if(!j.hit.length) return; const rings = [B.outer, ...(B.holes || [])], N = j.nA, U = [-N[1], N[0]], [c, l, r] = j.hit[0], off = q => (q[0] - c[0]) * N[0] + (q[1] - c[1]) * N[1], along = q => (q[0] - j.spot[0]) * U[0] + (q[1] - j.spot[1]) * U[1];
    const hi = (B.holes || []).findIndex(h => inP(h, j.spot[0] + N[0] * (l + r) / 2, j.spot[1] + N[1] * (l + r) / 2)) + 1, P = rings[hi], find = v => { for(let i = 0; i < P.length; i++){ const a = P[i], b = P[(i + 1) % P.length], x = along(a), y = along(b); if(Math.abs(off(a) - v) < .03 && Math.abs(off(b) - v) < .03 && Math.min(x, y) < 0 && Math.max(x, y) > 0) return {i, x, y}; } return null; };
    const at = [c[0] + U[0] * along(c) * -1, c[1] + U[1] * along(c) * -1], side = (v, s) => Math.min(...[-.4, 0, .4].map(f => ray(rings, [at[0] + N[0] * v + U[0] * f * j.len, at[1] + N[1] * v + U[1] * f * j.len], [N[0] * s, N[1] * s])));
    const over = B.ease !== undefined && !!B.grip, press = !(B.hard || B.bend || j.A.bend || j.len < SHORT || j.sq < (over ? -.16 : -.051) || j.sq > .16);   /* only a press fit, or size to size */
    plan.push({over, j, B, t, hi, P, N, l, r, press, lo:find(l), up:find(r), side});
  });
  const count = new Map(); plan.forEach(p => { if(p.press) count.set(p.B, (count.get(p.B) || 0) + 1); });
  plan.forEach(p => {
    const {j, t} = p, L = j.len; if(!p.press || !p.lo || !p.up) return;
    const wl = p.side(p.l, -1), wr = p.side(p.r, 1), thin = Math.min(wl, wr), far = wr >= wl ? 1 : -1, k = p.over ? "one" : !p.hi ? (thin >= 6 ? "open" : "") : thin >= Math.max(3, t) && L <= LONG ? (count.get(p.B) >= MANY ? "light" : "three") : "two"; if(!k) return;
    const F = FORM[k](t), R = back(t), all = R + F.g, n = nub(F.one ? all / 2 : all, F.r + KERF / 2), q = L * F.at, two = q ? [-q, q] : [0], one = F.one ? [0] : [];
    /* everything on the wall must fit between its ends */
    const ok = (e, v) => v.every(x => x - n.half > Math.min(e.x, e.y) + .05 && x + n.half < Math.max(e.x, e.y) - .05), a = far > 0 ? one : two, b = far > 0 ? two : one; if(q && q < n.half + .05 || !ok(p.lo, a) || !ok(p.up, b)) return;
    p.k = k; p.wide = (t + R - KERF - (p.r - p.l)) / 2; p.nubs = [[p.lo, -1, a], [p.up, 1, b]].map(([e, s, v]) => ({e, s, v:v.map(x => [e.x < e.y ? x - e.x : e.x - x, n])}));
  });
  /* a wall belongs to every tab that stands at it: it steps back for all of them or for none */
  const E = new Map(), key = (p, e) => { if(!E.has(p.P)) E.set(p.P, new Map()); const M = E.get(p.P); if(!M.has(e.i)) M.set(e.i, []); return M.get(e.i); };
  plan.forEach(p => [p.lo, p.up].forEach(e => { if(e) key(p, e).push(p); }));
  for(let go = true; go;){ go = false; E.forEach(M => M.forEach((ps, i) => { if(!ps.some(p => p.k)) return; const L = ps.filter(p => p.k).flatMap(p => p.nubs.filter(w => w.e.i === i).flatMap(w => w.v)).sort((a, b) => a[0] - b[0]);
    if(ps.some(p => !p.k || Math.abs(p.wide - ps[0].wide) > .02) || L.some((a, q) => q && a[0] - L[q - 1][0] < a[1].half + L[q - 1][1].half + .05)){ ps.forEach(p => { p.k = ""; }); go = true; } })); }
  const W = new Map();   /* part → ring number → edge → the new wall */
  plan.forEach(p => { if(!p.press) return; if(!p.k){ st.no++; return; } st[p.k]++; st.n++; if(!W.has(p.B)) W.set(p.B, new Map()); const M = W.get(p.B); if(!M.has(p.hi)) M.set(p.hi, new Map()); const G = M.get(p.hi);
    p.nubs.forEach(w => { if(!G.has(w.e.i)) G.set(w.e.i, wall(p.P, w.e.i, [p.N[0] * w.s, p.N[1] * w.s], p.wide, key(p, w.e).flatMap(o => o.nubs.filter(z => z.e.i === w.e.i).flatMap(z => z.v)))); }); });
  const parts = m.parts.map(p => { const M = W.get(p); if(!M) return p; const q = Object.assign({}, p, {firm:p.firm || p}); delete q._sh; const build = (P, G) => { const out = []; P.forEach((v, i) => { const own = G.get(i), prev = G.get((i + P.length - 1) % P.length); if(own) out.push(own.a, ...own.mid); else out.push(prev ? prev.b : v); if(own && prev) out.splice(out.length - own.mid.length - 1, 0, prev.b); }); return out; };
    M.forEach((G, hi) => { if(!hi) q.outer = build(p.outer, G); else { if(q.holes === p.holes) q.holes = p.holes.slice(); q.holes[hi - 1] = build(p.holes[hi - 1], G); } }); return q; });
  return Object.assign({}, m, {raw:m.raw || m, parts, nubs:st});
}
function mode(v){ try{ if(v !== undefined) localStorage.setItem(KEY, v); return localStorage.getItem(KEY) === "off" ? "off" : "on"; }catch(e){ return "on"; } }
const TX = {
  ru:{t:"Пазы", on:"С бугорками, держат на перепаде 0,2 мм", off:"Прямые, как раньше", h:"Бугорки сминаются под толстым шипом и держат тонкий. Измерьте фанеру в 4–5 местах и впишите середину между самой тонкой и самой толстой."},
  uk:{t:"Пази", on:"З горбиками, тримають на перепаді 0,2 мм", off:"Прямі, як раніше", h:"Горбики мнуться під товстим шипом і тримають тонкий. Виміряйте фанеру в 4–5 місцях і впишіть середину між найтоншою та найтовщою."},
  fi:{t:"Kolot", on:"Nystyillä, pitävät 0,2 mm:n vaihtelussa", off:"Suorat, kuten ennen", h:"Nystyt painuvat paksun kielekkeen alla ja pitävät ohuen. Mittaa vaneri 4–5 kohdasta ja kirjoita ohuimman ja paksuimman puoliväli."},
  en:{t:"Slots", on:"With nubs, hold with a 0.2 mm spread", off:"Straight, as before", h:"The nubs give way under a thick tab and still hold a thin one. Measure the plywood in 4 to 5 places and type the middle between the thinnest and the thickest."}};
/* the choice as an element: the laboratory (kd-cut.js) */
function bar(o){
  const e = document.createElement("div"); e.className = "kd-pick kd-nub"; e.innerHTML = '<div><label class="kd-pl"><b></b><select><option value="on"></option><option value="off"></option></select></label></div><p></p>';
  const s = e.querySelector("select"), T = () => TX[o.lang || (root.KD && root.KD.lang)] || TX.en;
  e.kdDraw = () => { const t = T(); e.querySelector("b").textContent = t.t; s.options[0].textContent = t.on; s.options[1].textContent = t.off; e.querySelector("p").textContent = t.h; s.value = mode(); };
  s.addEventListener("change", x => { x.stopPropagation(); mode(s.value); if(o.change) o.change(); }); e.kdDraw(); return e;
}
root.KDNub = {use, mode, bar, nub, back, FORM, SPREAD, TX};
})(typeof window !== "undefined" ? window : globalThis);
