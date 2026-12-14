// Karlo engineering — SVG and DXF (R12) export. Cut = red hairline, engrave = black text.
// SVG units are millimetres (width="…mm"), which xTool Creative Space and LightBurn import 1:1.
import { partBox, movePart, r3 } from "./geom.mjs";

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const d = (p, close = true) => "M" + p.map(([x, y]) => `${r3(x)} ${r3(y)}`).join("L") + (close ? "Z" : "");

// lay parts in a row (simple strip layout; real nesting is a later stage)
export function row(parts, gap = 4) {
  let x = 0; return parts.map(p => { const b = partBox(p); const q = movePart(p, x - b.x0, -b.y0); x += b.w + gap; return q; });
}

export function toSVG(parts, { gap = 4, pad = 2, title = "", placed = false } = {}) {
  const laid = placed ? parts : row(parts, gap);
  const all = laid.map(partBox);
  const X0 = Math.min(0, ...all.map(b => b.x0)), Y0 = Math.min(0, ...all.map(b => b.y0));
  const W = Math.max(...all.map(b => b.x1)) - X0 + 2 * pad, H = Math.max(...all.map(b => b.y1)) - Y0 + 2 * pad;
  const body = laid.map(p => {
    const cut = [d(p.outer), ...(p.holes || []).map(h => d(h)), ...(p.cuts || []).map(c => d(c, false))].join("");
    const txt = (p.engrave || []).map(e => `<text x="${r3(e.x)}" y="${r3(e.y)}" font-size="${e.h}" font-family="Arial, sans-serif" text-anchor="${e.anchor || "middle"}" fill="#000">${esc(e.text)}</text>`).join("");
    return `<g><title>${esc(p.name || "")}</title><path d="${cut}" fill="none" stroke="#ff0000" stroke-width="0.1"/>${txt}</g>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${r3(W)}mm" height="${r3(H)}mm" viewBox="${r3(X0 - pad)} ${r3(Y0 - pad)} ${r3(W)} ${r3(H)}">${title ? `<title>${esc(title)}</title>` : ""}\n${body}\n</svg>\n`;
}

// DXF R12: closed POLYLINEs for contours/holes, open ones for single cuts; text on layer ENGRAVE.
// DXF y grows up: we flip y so the drawing is not mirrored.
export function toDXF(parts, { gap = 4, placed = false } = {}) {
  const laid = placed ? parts : row(parts, gap), L = [];
  const H = Math.max(...laid.map(p => partBox(p).y1));
  const pl = (p, closed, layer = "CUT") => { L.push("0", "POLYLINE", "8", layer, "66", "1", "70", closed ? "1" : "0"); for (const [x, y] of p) L.push("0", "VERTEX", "8", layer, "10", String(r3(x)), "20", String(r3(H - y))); L.push("0", "SEQEND", "8", layer); };
  for (const p of laid) {
    pl(p.outer, true); (p.holes || []).forEach(h => pl(h, true)); (p.cuts || []).forEach(c => pl(c, false));
    for (const e of p.engrave || []) L.push("0", "TEXT", "8", "ENGRAVE", "10", String(r3(e.x)), "20", String(r3(H - e.y)), "40", String(e.h), "1", e.text);
  }
  return ["0", "SECTION", "2", "HEADER", "9", "$INSUNITS", "70", "4", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES", ...L, "0", "ENDSEC", "0", "EOF"].join("\n") + "\n";
}
