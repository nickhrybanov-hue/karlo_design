#!/usr/bin/env python3
"""Flat laser DXF files for the key holder parts, made from the owner's STEP model.

Usage:
  python3 scripts/keyholder_flat.py <model.stp> [--out output]

Writes:
  keyholder_part01_3mm.dxf  main wall (the 3 mm layer of part 1 in the model)
  keyholder_part16_2mm.dxf  overlay with slots (the 1 mm layer of part 1 in the model, cut from 2 mm)
  keyholder_part07_3mm.dxf  bent strip, unfolded, with a living hinge (kerf cuts) at each bend
  keyholder_flat_preview.png
Layers: CUT = outline and holes, HINGE = living hinge cuts.
Needs: cadquery-ocp, ezdxf, matplotlib.
"""
import argparse, math, os
import ezdxf
from OCP.STEPControl import STEPControl_Reader
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_SOLID, TopAbs_EDGE
from OCP.TopoDS import TopoDS
from OCP.BRepAlgoAPI import BRepAlgoAPI_Section
from OCP.gp import gp_Pln, gp_Pnt, gp_Dir
from OCP.BRepAdaptor import BRepAdaptor_Curve
from OCP.GeomAbs import GeomAbs_Line, GeomAbs_Circle
from OCP.GCPnts import GCPnts_QuasiUniformDeflection

# part 7 living hinge: kerf lines across the strip
HINGE_EXTRA = 10.0   # mm of hinge on each side of a bend (owner: "plus a centimetre each side")
HINGE_PITCH = 2.0    # mm between kerf lines
HINGE_BRIDGE = 3.0   # mm of uncut wood left in each row


def solids(path):
    r = STEPControl_Reader(); r.ReadFile(path); r.TransferRoots()
    ex = TopExp_Explorer(r.OneShape(), TopAbs_SOLID); out = []
    while ex.More():
        out.append(ex.Current()); ex.Next()
    return out


def section_edges(solid, z):
    """Edges of the cut through the solid at height z, as ('line'|'arc'|'poly', data) in XY."""
    s = BRepAlgoAPI_Section(solid, gp_Pln(gp_Pnt(0, 0, z), gp_Dir(0, 0, 1))); s.Build()
    ex = TopExp_Explorer(s.Shape(), TopAbs_EDGE); out = []
    while ex.More():
        c = BRepAdaptor_Curve(TopoDS.Edge(ex.Current())); ex.Next()
        a, b = c.FirstParameter(), c.LastParameter()
        if c.GetType() == GeomAbs_Line:
            p, q = c.Value(a), c.Value(b)
            out.append(("line", [(p.X(), p.Y()), (q.X(), q.Y())]))
        elif c.GetType() == GeomAbs_Circle:
            ci = c.Circle(); ctr = ci.Location(); R = ci.Radius()
            if abs(b - a - 2 * math.pi) < 1e-6:
                out.append(("circle", (ctr.X(), ctr.Y(), R)))
            else:
                pts = [c.Value(a + (b - a) * k / 2) for k in range(3)]
                out.append(("arc3", [(p.X(), p.Y()) for p in pts] + [(ctr.X(), ctr.Y(), R)]))
        else:
            d = GCPnts_QuasiUniformDeflection(c, 0.02)
            out.append(("poly", [(d.Value(i).X(), d.Value(i).Y()) for i in range(1, d.NbPoints() + 1)]))
    return out


def bbox(edges):
    xs, ys = [], []
    for kind, d in edges:
        if kind == "circle":
            x, y, R = d; xs += [x - R, x + R]; ys += [y - R, y + R]
        else:
            for p in (d[:3] if kind == "arc3" else d):
                xs.append(p[0]); ys.append(p[1])
    return min(xs), min(ys), max(xs), max(ys)


def write_section(edges, path):
    x0, y0, x1, y1 = bbox(edges)
    doc = ezdxf.new("R2010", setup=True); doc.units = ezdxf.units.MM
    doc.layers.add("CUT", color=1); msp = doc.modelspace(); a = {"layer": "CUT"}
    for kind, d in edges:
        if kind == "line":
            msp.add_line((d[0][0] - x0, d[0][1] - y0), (d[1][0] - x0, d[1][1] - y0), dxfattribs=a)
        elif kind == "circle":
            msp.add_circle((d[0] - x0, d[1] - y0), d[2], dxfattribs=a)
        elif kind == "arc3":
            p0, pm, p1, (cx, cy, R) = d
            ang = lambda p: math.degrees(math.atan2(p[1] - cy, p[0] - cx))
            s, m, e = ang(p0), ang(pm), ang(p1)
            # ARC goes counter-clockwise from start to end: pick the direction through the midpoint
            ccw = (m - s) % 360 < (e - s) % 360
            msp.add_arc((cx - x0, cy - y0), R, s if ccw else e, e if ccw else s, dxfattribs=a)
        else:
            msp.add_lwpolyline([(x - x0, y - y0) for x, y in d], dxfattribs=a)
    doc.saveas(path)
    return x1 - x0, y1 - y0


def write_strip(path, legs, top, r_in, thick, width):
    """Unfold the bent strip: leg, 90° bend, top, 90° bend, leg. Hinge kerfs over each bend + extra."""
    arc = math.pi / 2 * (r_in + thick / 2)          # neutral line of the bend
    L = legs[0] + arc + top + arc + legs[1]
    bends = [(legs[0], legs[0] + arc), (legs[0] + arc + top, legs[0] + 2 * arc + top)]
    doc = ezdxf.new("R2010", setup=True); doc.units = ezdxf.units.MM
    doc.layers.add("CUT", color=1); doc.layers.add("HINGE", color=5); msp = doc.modelspace()
    msp.add_lwpolyline([(0, 0), (L, 0), (L, width), (0, width)], close=True, dxfattribs={"layer": "CUT"})
    h = {"layer": "HINGE"}; kerfs = 0; B = HINGE_BRIDGE
    for a, b in bends:
        s, e = a - HINGE_EXTRA, b + HINGE_EXTRA
        n = int((e - s) / HINGE_PITCH)
        x = s + ((e - s) - n * HINGE_PITCH) / 2
        for i in range(n + 1):
            if i % 2 == 0:   # one long kerf, bridges at both edges
                msp.add_line((x, B), (x, width - B), dxfattribs=h); kerfs += 1
            else:            # two kerfs from the edges, bridge in the middle
                msp.add_line((x, 0), (x, width / 2 - B / 2), dxfattribs=h)
                msp.add_line((x, width / 2 + B / 2), (x, width), dxfattribs=h); kerfs += 2
            x += HINGE_PITCH
    doc.saveas(path)
    return L, bends, kerfs


def preview(files, png):
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    from ezdxf import path as dpath
    col = {"CUT": "#c62828", "HINGE": "#1565c0"}
    sizes = []
    for f, _ in files:
        doc = ezdxf.readfile(f); pts = []
        for e in doc.modelspace():
            pts += [tuple(v)[:2] for v in dpath.make_path(e).flattening(0.05)]
        xs, ys = zip(*pts); sizes.append((max(xs) - min(xs), max(ys) - min(ys)))
    W = max(w for w, _ in sizes) + 30
    fig, axs = plt.subplots(len(files), 1, figsize=(13, sum(h + 30 for _, h in sizes) / W * 13 + 1.2 * len(files)),
                            gridspec_kw={"height_ratios": [h + 30 for _, h in sizes]})
    for ax, (f, title), (w, h) in zip(axs, files, sizes):
        doc = ezdxf.readfile(f)
        for e in doc.modelspace():
            v = [tuple(p)[:2] for p in dpath.make_path(e).flattening(0.05)]
            if len(v) > 1:
                ax.plot(*zip(*v), color=col.get(e.dxf.layer, "k"), lw=0.9)
        ax.set_xlim(-10, W - 10); ax.set_ylim(-14, h + 8); ax.set_aspect("equal"); ax.axis("off")
        ax.text(w / 2, -4, f"{w:.1f} мм", ha="center", va="top", fontsize=10)
        ax.text(w + 3, h / 2, f"{h:.1f} мм", va="center", fontsize=10)
        ax.set_title(title, loc="left", fontsize=13)
    plt.tight_layout(); plt.savefig(png, dpi=120, facecolor="white")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("model"); ap.add_argument("--out", default="output")
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    S = solids(a.model)
    p1 = S[0]   # part 1 in the model: 3 mm wall (z -18.46..-15.46) + 1 mm overlay (z -15.46..-14.46)
    f1 = os.path.join(a.out, "keyholder_part01_3mm.dxf"); w, hh = write_section(section_edges(p1, -17.0), f1)
    print(f"part 1 : {w:.1f} x {hh:.1f} mm  -> {f1}")
    f16 = os.path.join(a.out, "keyholder_part16_2mm.dxf"); w, hh = write_section(section_edges(p1, -14.96), f16)
    print(f"part 16: {w:.1f} x {hh:.1f} mm  -> {f16}")
    # part 7 in the model: legs 37 mm, top 210.2 mm, inner radius 20 mm, 3 mm thick, 30 mm wide
    f7 = os.path.join(a.out, "keyholder_part07_3mm.dxf")
    L, bends, k = write_strip(f7, (37.0, 37.0), 210.2, 20.0, 3.0, 30.0)
    print(f"part 7 : {L:.1f} x 30.0 mm, bends at {[(round(x, 1), round(y, 1)) for x, y in bends]}, {k} kerf lines -> {f7}")
    png = os.path.join(a.out, "keyholder_flat_preview.png")
    preview([(f1, "Деталь 1 — стенка, 3 мм"), (f16, "Деталь 16 — накладка, 2 мм"),
             (f7, "Деталь 7 — развёртка гнутой полосы, 3 мм, с «гармошкой» (синие линии)")], png)
    print("preview:", png)
