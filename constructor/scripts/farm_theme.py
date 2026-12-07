#!/usr/bin/env python3
"""Farm theme from the owner's mock-up picture -> assets/data/themes/farm.json (a ready vector theme).

Usage: python3 scripts/farm_theme.py MOCKUP.jpg
Layers (as in the mock-up):
  - dark back: the outline of the whole cap, joined to the rear sheet 13 (13 is dark) — contour cut;
  - light piece: the same outline 2.5 mm smaller, glued on the back — contour cut + engraving
    (farmer, tractors, barn, windmill, trees, field, fence).
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage
from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
BASE = json.load(open(os.path.join(ROOT, "assets", "data", "keyholder_base.json")))
OUT = os.path.join(ROOT, "assets", "data", "themes", "farm.json")
CAP_W = 250.0


def mask(path):
    im = Image.open(path).convert("RGB")
    im = im.rotate(-3.6, resample=Image.BICUBIC, center=(650, 370), fillcolor=(128, 128, 128)).crop((70, 15, 1170, 372))
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    hsv = np.asarray(im.convert("HSV")).astype(float); S, V = hsv[..., 1], hsv[..., 2]
    obj = (S > 70) | (V < 55)
    obj = ndimage.binary_closing(obj, iterations=4); obj = ndimage.binary_fill_holes(obj); obj = ndimage.binary_opening(obj, iterations=4)
    lab, n = ndimage.label(obj); obj = lab == 1 + np.argmax(ndimage.sum(obj, lab, range(1, n + 1)))
    obj = ndimage.gaussian_filter(obj.astype(float), 6) > .5          # smooth the outline for the laser
    obj[-30:] |= obj[-31]                                              # it stands on the key holder
    L = np.asarray(im.convert("L")).astype(float)
    ink = (L < ndimage.uniform_filter(L, 25) - 14) | (L < 95)
    light = ndimage.binary_erosion(obj, iterations=22)
    ink = ndimage.binary_opening(ink & light, iterations=1)
    lab, n = ndimage.label(ink); ink = np.isin(lab, 1 + np.nonzero(ndimage.sum(ink, lab, range(1, n + 1)) >= 12)[0])
    return obj, light, ink


def trace(m, turd=10, opt=.4):
    t = tempfile.mkdtemp(); p = os.path.join(t, "m.pbm")
    Image.fromarray(~m).convert("1").save(p)
    subprocess.run(["potrace", p, "-b", "geojson", "-t", str(turd), "-a", "1", "-O", str(opt), "-o", p + ".json"], check=True)
    G = json.load(open(p + ".json")); g = []
    for f in G["features"]:
        polys = [f["geometry"]["coordinates"]] if f["geometry"]["type"] == "Polygon" else f["geometry"]["coordinates"]
        for poly in polys:
            P = Polygon(poly[0], poly[1:]).buffer(0)
            if not P.is_empty: g.append(P)
    return unary_union(g) if g else None


def loops(g, tol=.05):
    out = []
    for p in getattr(g, "geoms", [g]):
        if p.geom_type != "Polygon" or p.area < .05: continue
        p = p.simplify(tol)
        out.append([[round(x, 2), round(y, 2)] for x, y in list(p.exterior.coords)[:-1]])
        out += [[[round(x, 2), round(y, 2)] for x, y in list(r.coords)[:-1]] for r in p.interiors]
    return [l for l in out if len(l) > 2]


def main(src):
    obj, light, ink = mask(src)
    H, W = obj.shape; s = CAP_W / W
    part = {p["n"]: p for p in BASE["parts"]}
    top1 = max(y for x, y in part[1]["loops"][0])
    from shapely import affinity
    def mm(g, y0):   # geojson px (y up from the image bottom) -> model mm, the bottom row at y0
        return affinity.affine_transform(g, [s, 0, 0, s, -W * s / 2, y0])
    back = mm(trace(obj, 40, 1), top1 - 8)          # reaches 8 mm down into the rear sheet, behind wall 1
    o13 = part[13]["loops"]
    sheet = Polygon(o13[0]).buffer(0).union(back).buffer(0)
    if sheet.geom_type != "Polygon": sheet = max(sheet.geoms, key=lambda q: q.area)
    rep13 = loops(Polygon(sheet.exterior.coords), .08) + [l for l in o13[1:]]
    lp = mm(trace(light, 40, 1), top1 - 8).buffer(0)
    lp = lp.intersection(Polygon([(-200, top1 + .3), (200, top1 + .3), (200, 400), (-200, 400)]))   # above wall 1
    if lp.geom_type != "Polygon": lp = max(lp.geoms, key=lambda q: q.area)
    eng = mm(trace(ink, 4, .3), top1 - 8).intersection(lp.buffer(-.3))
    res = {"id": "farm", "dark": [13], "replace": {"13": rep13},
           "pieces": [{"on": 13, "name": "farm", "cut": loops(lp, .08), "engrave": loops(eng, .03)}]}
    # the farmer's face: an oval where a visitor's photo can be engraved instead (px of the 2x mock-up crop)
    from shapely.geometry import Point
    F = {"cx": round(1171 * s - W * s / 2, 2), "cy": round((H - 193) * s + top1 - 8, 2), "rx": 6.3, "ry": 7.8}
    ell = affinity.scale(Point(F["cx"], F["cy"]).buffer(1, resolution=32), F["rx"], F["ry"])
    res["pieces"][0].update(face=F, engraveNoFace=loops(eng.difference(ell), .03))
    json.dump(res, open(OUT, "w"), separators=(",", ":"))
    print("cap", round(W * s), "x", round(H * s), "mm ->", OUT, os.path.getsize(OUT) // 1024, "KB")


if __name__ == "__main__":
    main(sys.argv[1])
