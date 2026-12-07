#!/usr/bin/env python3
"""The owner's royal key holder (their DXF + the crown engraving picture) -> assets/data/themes/royal.json.

Usage: python3 scripts/royal_theme.py ROYAL.dxf CROWN.jpg

The DXF has the whole kit; the theme takes from it:
  - rear sheet 13 with the crown silhouette on top          -> replaces part 13
  - main wall 1 with the two lion silhouettes on top          -> replaces part 1
  - the crown piece (cut, with windows), glued on 13's crown  -> engraved with CROWN.jpg (traced)
  - the two lions (outer line cut, inner lines engraved), glued on 1's lions
Everything is moved into the site's model coordinates (keyholder_base.json); the pieces are put
on their silhouettes by matching shapes (raster cross-correlation, mirror tried too).
"""
import json, os, subprocess, sys, tempfile
import numpy as np
import ezdxf
from PIL import Image, ImageDraw, ImageOps

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
BASE = json.load(open(os.path.join(ROOT, "assets", "data", "keyholder_base.json")))
OUT = os.path.join(ROOT, "assets", "data", "themes", "royal.json")


def bb(ls):
    xs = [x for l in ls for x, _ in l]; ys = [y for l in ls for _, y in l]
    return min(xs), min(ys), max(xs), max(ys)


def area(l):
    return .5 * sum(l[i][0] * l[i - 1][1] - l[i - 1][0] * l[i][1] for i in range(len(l)))


def inside(b, o, eps=.5):
    return b[0] >= o[0] - eps and b[1] >= o[1] - eps and b[2] <= o[2] + eps and b[3] <= o[3] + eps


def load(dxf):
    R = []
    for e in ezdxf.readfile(dxf).modelspace():
        p = [(float(q[0]), float(q[1])) for q in e.flattening(0.05)]
        if len(p) > 2:
            R.append({"c": e.dxf.get("color", 256), "p": p, "b": bb([p])})
    return R


def raster(loops, b, k=4):
    W, H = int((b[2] - b[0]) * k) + 3, int((b[3] - b[1]) * k) + 3
    im = Image.new("L", (W, H), 0); d = ImageDraw.Draw(im)
    for l in loops:   # even-odd by XOR
        m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon([((x - b[0]) * k, (b[3] - y) * k) for x, y in l], fill=255)
        im = Image.fromarray(np.bitwise_xor(np.array(im), np.array(m)))
    return np.array(im) > 0


def register(piece, target, clip, k=4):
    """best (dx, dy, mirror) putting the piece's outline onto the target silhouette, only inside the clip box"""
    best = None
    for mir in (False, True):
        pl = [[(-x, y) for x, y in piece]] if mir else [piece]
        pb, tb = bb(pl), clip
        P = raster(pl, pb, k).astype(float); T = raster([target], tb, k).astype(float)
        H, W = T.shape[0] + P.shape[0], T.shape[1] + P.shape[1]
        F = np.fft.irfft2(np.fft.rfft2(T, (H, W)) * np.conj(np.fft.rfft2(P, (H, W))), (H, W))
        # penalise piece pixels outside the silhouette: score = 2*overlap - piece area
        sc = 2 * F - P.sum()
        i = np.unravel_index(np.argmax(sc), sc.shape)
        oy, ox = [v if v < s // 2 + 1 else v - s for v, s in zip(i, sc.shape)]
        if best is None or sc[i] > best[0]:
            dx = tb[0] + ox / k - pb[0]; dy = (tb[3] - oy / k) - pb[3]
            best = (sc[i] / P.sum(), dx, dy, mir)
    return best


def tf(l, dx, dy, mir=False):
    return [((-x if mir else x) + dx, y + dy) for x, y in l]


def r3(ls):
    out = []
    for l in ls:
        q = [[round(x, 2), round(y, 2)] for x, y in l]
        d = [q[0]] + [p for i, p in enumerate(q[1:], 1) if p != q[i - 1]]
        if len(d) > 2: out.append(d)
    return out


def trace(jpg, outline_bb, windows):
    """the crown picture -> engraving polygons, scaled and moved so its arches match the piece's cut windows"""
    from scipy import ndimage
    im = ImageOps.grayscale(Image.open(jpg)); bw = np.array(im) < 140
    t = tempfile.mkdtemp(); pbm = os.path.join(t, "c.pbm"); Image.fromarray(~bw).convert("1").save(pbm)
    subprocess.run(["potrace", pbm, "-b", "geojson", "-t", "6", "-a", "1", "-O", "0.4", "-o", os.path.join(t, "c.json")], check=True)
    G = json.load(open(os.path.join(t, "c.json")))
    loops = [ring for f in G["features"] for poly in ([f["geometry"]["coordinates"]] if f["geometry"]["type"] == "Polygon" else f["geometry"]["coordinates"]) for ring in poly]
    # white areas enclosed by ink (the arches): where the windows must go
    lab, _ = ndimage.label(~bw); outside = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    holes = ~bw & ~np.isin(lab, outside); holes = ndimage.binary_opening(holes, iterations=3)
    H0 = Image.fromarray((holes * 255).astype(np.uint8))
    k = 3; wb = bb(windows); Wm = raster(windows, wb, k).astype(float)
    jb = bb(loops); s0 = min((outline_bb[2] - outline_bb[0]) / (jb[2] - jb[0]), (outline_bb[3] - outline_bb[1]) / (jb[3] - jb[1]))
    best = None
    for f in np.linspace(.7, 1.15, 46):
        s = s0 * f
        Hs = (np.array(H0.resize((max(1, int(H0.width * s * k)), max(1, int(H0.height * s * k))), Image.BILINEAR)) > 127).astype(float)
        Hh, Hw = Hs.shape[0] + Wm.shape[0], Hs.shape[1] + Wm.shape[1]
        # windows over arch holes count, windows over ink are penalised
        F = np.fft.irfft2(np.fft.rfft2(2 * Hs - 1, (Hh, Hw)) * np.conj(np.fft.rfft2(Wm, (Hh, Hw))), (Hh, Hw))
        i = np.unravel_index(np.argmax(F), F.shape); sc = F[i] / max(Wm.sum(), 1)
        if best is None or sc > best[0]: best = (sc, s, i)
    sc, s, (oy, ox) = best
    print("crown engraving fit", round(sc, 3), "scale", round(s, 4))
    img_h = H0.height
    def map_(x, y):   # geojson: image px, y up from the bottom; the windows' top-left sits at holes px (ox, oy)/k
        return (wb[0] + x * s - ox / k, wb[3] - ((img_h - y) * s - oy / k))
    return [[map_(x, y) for x, y in l] for l in loops if abs(area(l)) * s * s > .05]


def clip_to(loops, cut):
    """engraving kept only on the piece (inside its outline, out of its windows), 0.4 mm in from the edge"""
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    piece = Polygon(cut[0]).buffer(0)
    for w in cut[1:]: piece = piece.difference(Polygon(w).buffer(0))
    piece = piece.buffer(-.4)
    ink = None
    for l in loops:   # even-odd: XOR of all the traced rings
        g = Polygon(l).buffer(0); ink = g if ink is None else ink.symmetric_difference(g)
    g = ink.intersection(piece)
    out = []
    for poly in getattr(g, "geoms", [g]):
        if poly.geom_type != "Polygon" or poly.area < .05: continue
        out.append(list(poly.exterior.coords)[:-1]); out += [list(r.coords)[:-1] for r in poly.interiors]
    return out


def main(dxf, jpg):
    R = load(dxf)
    big = sorted(R, key=lambda o: -(o["b"][2] - o["b"][0]) * (o["b"][3] - o["b"][1]))
    part = {p["n"]: p for p in BASE["parts"]}
    plates = [o for o in big if o["c"] == 250 and abs(o["b"][2] - o["b"][0] - 270) < 1][:2]
    A = max(plates, key=lambda o: o["b"][1]); B = min(plates, key=lambda o: o["b"][1])   # A: 13 + crown, B: 1 + lions
    res = {"id": "royal", "replace": {}, "pieces": []}
    for n, pl in ((13, A), (1, B)):
        pb = bb([part[n]["loops"][0]]); dx, dy = pb[0] - pl["b"][0], pb[1] - pl["b"][1]
        holes = [o["p"] for o in R if o is not pl and o["c"] == 250 and inside(o["b"], pl["b"])]
        res["replace"][n] = r3([tf(pl["p"], dx, dy)] + [tf(h, dx, dy) for h in holes])
        pl["move"] = (dx, dy)
        print(f"part {n}: {len(holes)} holes (base has {len(part[n]['loops']) - 1})")
    # crown piece: the open outline above everything, closed at the bottom; its windows are the closed blue loops inside
    crown = max((o for o in R if o["c"] == 250 and o["b"][1] > A["b"][3]), key=lambda o: (o["b"][2] - o["b"][0]) * (o["b"][3] - o["b"][1]))
    co = crown["p"] + [crown["p"][0]]
    win = [o["p"] for o in R if o is not crown and o["c"] == 250 and inside(o["b"], crown["b"]) and len(o["p"]) > 20]
    o13 = res["replace"][13][0]; b13 = bb([o13]); top13 = bb([part[13]["loops"][0]])[3]
    sc, dx, dy, mir = register(co, o13, (b13[0], top13 + .5, b13[2], b13[3]))
    print("crown fit", round(sc, 3), round(dx, 1), round(dy, 1), mir)
    cut = [tf(co, dx, dy, mir)] + [tf(w, dx, dy, mir) for w in win]
    res["pieces"].append({"on": 13, "name": "crown", "cut": r3(cut), "engrave": r3(clip_to(trace(jpg, bb([cut[0]]), cut[1:]), cut))})
    # lions: red groups above the kit; outer loop = cut, the rest inside it = engraved lines
    lions = sorted([o for o in R if o["c"] == 256 and o["b"][1] > 300 and len(o["p"]) > 1500 and (o["b"][2] - o["b"][0]) > 65], key=lambda o: o["b"][0])
    top1 = bb([part[1]["loops"][0]])[3]
    o1 = res["replace"][1][0]; b1 = bb([o1])
    for L in lions:
        inner = [o["p"] for o in R if o is not L and o["c"] == 256 and inside(o["b"], L["b"])]
        best = None
        for half in (-1, 1):   # each lion on its own side of the wall
            clip = (b1[0], top1 + .5, 0, b1[3]) if half < 0 else (0, top1 + .5, b1[2], b1[3])
            f = register(L["p"], o1, clip)
            if best is None or f[0] > best[0][0]: best = (f, half)
        (sc, dx, dy, mir), half = best
        print("lion fit", round(sc, 3), half, round(dx, 1), round(dy, 1), mir)
        res["pieces"].append({"on": 1, "name": "lion", "cut": r3([tf(L["p"], dx, dy, mir)]), "engrave": r3([tf(l, dx, dy, mir) for l in [L["p"]] + inner])})
    json.dump(res, open(OUT, "w"), separators=(",", ":"))
    print("->", OUT, os.path.getsize(OUT) // 1024, "KB")


if __name__ == "__main__":
    main(*sys.argv[1:3])
