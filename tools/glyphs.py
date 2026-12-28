"""Karlo_design — assets/js/kd-glyphs.js: the letters of the cutting files as outlines (Liberation Sans Bold, SIL OFL), so no laser program sets them itself."""
import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
F = TTFont("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"); cm = F.getBestCmap(); gs = F.getGlyphSet(); U = F["head"].unitsPerEm / 1000
C = [*range(32, 127), *range(0xA0, 0x180), *range(0x400, 0x460), 0x490, 0x491, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x201E, 0x2022, 0x2026, 0x2116, 0x2212]
r = lambda p: f"{round(p[0] / U)} {round(p[1] / U)}"
out = {}
for c in C:
    if c not in cm: continue
    pen = DecomposingRecordingPen(gs); gs[cm[c]].draw(pen); s = ""
    for op, a in pen.value:
        if op == "moveTo": s += "M" + r(a[0])
        elif op == "lineTo": s += "L" + r(a[0])
        elif op == "qCurveTo":
            for i in range(len(a) - 1):
                e = a[-1] if i == len(a) - 2 else ((a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2)
                s += "Q" + r(a[i]) + " " + r(e)
        elif op == "closePath": s += "Z"
    out[chr(c)] = [round(gs[cm[c]].width / U), s]
js = '''/* Karlo_design — letters as outlines for the cutting files (KDGlyphs). MADE by tools/glyphs.py from Liberation Sans Bold (SIL Open Font License 1.1), do not edit by hand.
   A laser program sets a TEXT its own way (font, start point, base line), so a letter came out beside the middle of its part. rings(text, x, y, size) = closed rings in mm, y up:
   the middle of the drawn shape stands on x, y (a word: its width, and the height of its capitals). null = a sign that is not here: the caller keeps the plain text. */
(function(root){
"use strict";
const G = %s;
const FLAT = {};
function flat(c){
  if(FLAT[c]) return FLAT[c]; const out = []; let cur, at;
  (G[c][1].match(/[MLQZ][^MLQZ]*/g) || []).forEach(s => { const n = s.slice(1).split(" ").map(Number);
    if(s[0] === "M"){ cur = [at = n]; out.push(cur); } else if(s[0] === "L") cur.push(at = n);
    else if(s[0] === "Q"){ const a = at, N = Math.max(2, Math.min(8, Math.ceil(Math.hypot(n[2] - a[0], n[3] - a[1]) / 45))); for(let i = 1; i <= N; i++){ const t = i / N, u = 1 - t; cur.push([u * u * a[0] + 2 * u * t * n[0] + t * t * n[2], u * u * a[1] + 2 * u * t * n[1] + t * t * n[3]]); } at = [n[2], n[3]]; } });
  out.forEach(r => { const a = r[0], b = r[r.length - 1]; if(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1) r.pop(); });
  return FLAT[c] = out.filter(r => r.length > 2);
}
function rings(text, x, y, size){
  const T = [...String(text)]; if(!T.every(c => G[c])) return null; let w = 0; const R = [];
  T.forEach(c => { flat(c).forEach(r => R.push(r.map(p => [p[0] + w, p[1]]))); w += G[c][0]; }); if(!R.length) return [];
  let a = 1e9, b = -1e9, lo = 1e9, hi = -1e9; R.forEach(r => r.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }));
  const cx = (a + b) / 2, cy = T.length === 1 ? (lo + hi) / 2 : 344, k = size / 1000;
  return R.map(r => r.map(p => [x + (p[0] - cx) * k, y + (p[1] - cy) * k]));
}
root.KDGlyphs = {rings};
})(typeof window !== "undefined" ? window : globalThis);
''' % json.dumps(out, ensure_ascii=False, separators=(",", ":"))
open("assets/js/kd-glyphs.js", "w").write(js)
