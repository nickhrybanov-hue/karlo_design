/* Karlo_design — the first step of a guide by units (model.solo, kd-plan.js): «Sort the parts into piles» (owner, Dec 27, building the cryptex:
   «сначала логически разложить детали, держатели букв сгруппировать, отдельно сложить, чтобы они все сходились»).
   Every unit = one card with its parts drawn flat, all in one scale, the number UNDER the part (never on it). model.heaps = [[stages…], name{4}] = small groups in a card.
   KDPiles.html(model, plan, step) → HTML; used by the guide (kd-plan-ui.js) and the master's orders (kd-orders.js). Look: kd-plan.css (.kp-pl…). */
(() => {
"use strict";
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]), f = v => v.toFixed(1), K = 1.02;
const path = P => "M" + P.map(q => f(q[0]) + " " + f(-q[1])).join("L") + "Z";
function mark(k){
  if(k.k === "line") return `<polyline points="${k.pts.map(q => f(q[0]) + "," + f(-q[1])).join(" ")}" fill="none" stroke="#8a5a2b" stroke-width="${k.lw || .8}"/>`;
  if(k.k === "circle") return `<circle cx="${f(k.x)}" cy="${f(-k.y)}" r="${f(k.r)}" ${k.fill ? 'fill="#8a5a2b"' : 'fill="none" stroke="#8a5a2b" stroke-width=".6"'}/>`;
  if(k.k === "text") return `<text x="${f(k.x)}" y="${f(-k.y)}" font-family="Arial" font-weight="700" font-size="${f(k.size)}" text-anchor="middle" dominant-baseline="central" fill="#5b3413">${esc(k.text)}</text>`;
  return "";
}
function one(p, no){
  const x = p.outer.map(q => q[0]), y = p.outer.map(q => -q[1]), a = Math.min(...x) - 1, b = Math.min(...y) - 1, w = Math.max(...x) + 1 - a, h = Math.max(...y) + 1 - b, side = w > 130 && w > h, k = Math.min(K, 290 / w);
  return `<figure class="kp-pp${side ? " kp-pw" : ""}"><svg viewBox="${f(a)} ${f(b)} ${f(w)} ${f(h)}" width="${f(w * k)}" height="${f(h * k)}" aria-hidden="true"><path d="${path(p.outer) + (p.holes || []).map(path).join("")}" fill="#e9c88f" fill-rule="evenodd" stroke="#7a4d20" stroke-width=".7"/>${(p.marks || []).map(mark).join("")}</svg><figcaption>${no}</figcaption></figure>`;
}
const html = (m, pl, s) => `<div class="kp-pls">${s.piles.map(q => `<section class="kp-pl"><h4>${esc(q.name)}</h4>${q.heaps.map(h => `<div class="kp-ph">${h.name ? `<p>${esc(h.name)}</p>` : ""}<div>${h.parts.map(i => one(m.parts[i], pl.no[i])).join("")}</div></div>`).join("")}</section>`).join("")}</div>`;
window.KDPiles = {html};
})();
