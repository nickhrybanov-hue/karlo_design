/* Karlo_design — the first step of a guide by units (model.solo, kd-plan.js): «Sort the parts into piles» (owner, Dec 27, building the cryptex:
   «сначала логически разложить детали, держатели букв сгруппировать, отдельно сложить, чтобы они все сходились»).
   Every unit = one card with its parts drawn flat, all in one scale, the number UNDER the part. model.heaps = [[stages…], name{4}] = small groups in a card.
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
/* equal parts are drawn once, with all their numbers */
const nums = L => { const v = [...new Set(L)].sort((a, b) => a - b), o = []; for(let i = 0; i < v.length; i++){ let j = i; while(j + 1 < v.length && v[j + 1] === v[j] + 1) j++; if(j - i > 1){ o.push(v[i] + "–" + v[j]); i = j; } else o.push(v[i]); } return o.join(", "); };
const heap = (m, pl, ids) => { const by = new Map(); ids.forEach(i => { const p = m.parts[i], k = JSON.stringify([p.outer, p.holes || 0, p.marks || 0, p.engrave || 0], (_, v) => typeof v === "number" ? Math.round(v * 50) / 50 : v); if(!by.has(k)) by.set(k, []); by.get(k).push(i); }); return [...by.values()].map(L => one(m.parts[L[0]], nums(L.map(i => pl.no[i])) + (L.length > 2 ? " (×" + L.length + ")" : ""))).join(""); };
/* toothpicks to prepare (step.picks, kd-plan.js): each length once, with its measure */
const pick = q => { const K = 4, l = q.l || 65, w = l * K, y = 12, h = 4, b = q.l ? `M6 ${y - h}h${w}v${2 * h}h${-w}Z` : `M6 ${y}L38 ${y - h}H${w - 26}L${w + 6} ${y}L${w - 26} ${y + h}H38Z`; return `<section class="kp-pl"><h4>${esc(q.name)} × ${q.n}</h4><svg viewBox="0 0 280 44" width="280" height="44" style="max-width:100%;height:auto" aria-hidden="true"><path d="${b}" fill="#f3dfb4" stroke="#7a4d20" stroke-width="1.2" stroke-linejoin="round"/>${q.l ? `<path d="M6 25v14M${w + 6} 25v14M6 32h${w}M12 28l-6 4 6 4M${w} 28l6 4-6 4" fill="none" stroke="#7a4d20" stroke-width="1.4"/>` : ""}</svg><p style="margin:.2rem 0 0">${esc(q.use)}</p></section>`; };
const html = (m, pl, s) => s.picks ? `<div class="kp-pls">${s.picks.map(pick).join("")}</div>` : `<div class="kp-pls">${s.piles.map((q, i, L) => `<section class="kp-pl${i === L.length - 1 ? " kp-plr" : ""}"><h4>${esc(q.name)}</h4>${q.heaps.map(h => `<div class="kp-ph">${h.name ? `<p>${esc(h.name)}</p>` : ""}<div>${heap(m, pl, h.parts)}</div></div>`).join("")}</section>`).join("")}</div>`;
window.KDPiles = {html};
})();
