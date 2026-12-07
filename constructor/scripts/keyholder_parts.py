#!/usr/bin/env python3
"""All key holder parts from the owner's STEP model -> flat outlines (exact, from the big face of each part).

Usage:
  python3 scripts/keyholder_parts.py <model.stp> [--out output] [--site ../assets/data/keyholder_base.json]

Writes:
  output/keyholder_partNN_<t>mm.dxf   one DXF per part (layer CUT; part 7 also HINGE)
  output/keyholder_sheet_3mm.svg/.dxf, keyholder_sheet_2mm.svg/.dxf   all parts laid out per plywood thickness
  <site json>   outlines + where each part sits in the assembly (for the 3D preview on the site)
Real thickness: every part 3 mm, part 16 = 2 mm (see RULES.md). Part 1 in the model is the 3 mm wall with the
1 mm overlay fused on its front: they are split into part 1 and part 16. Part 7 is bent: it is unfolded.
"""
import argparse, json, math, os
import ezdxf
from OCP.STEPControl import STEPControl_Reader
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_SOLID, TopAbs_FACE, TopAbs_WIRE, TopAbs_EDGE
from OCP.TopoDS import TopoDS
from OCP.BRepAdaptor import BRepAdaptor_Surface, BRepAdaptor_Curve
from OCP.BRepTools import BRepTools, BRepTools_WireExplorer
from OCP.GeomAbs import GeomAbs_Plane
from OCP.GCPnts import GCPnts_QuasiUniformDeflection
from OCP.GProp import GProp_GProps
from OCP.BRepGProp import BRepGProp
from OCP.Bnd import Bnd_Box
from OCP.BRepBndLib import BRepBndLib

THICK = {16: 2.0}            # everything else 3 mm
NAMES = {1: "main wall", 2: "wall", 3: "wall", 4: "side end", 5: "side end", 6: "hook", 7: "bent strip",
         8: "hook", 9: "hook", 10: "hook", 11: "hook rail", 12: "plaque", 13: "rear sheet", 14: "wall hanger",
         15: "wall hanger", 16: "overlay"}
HINGE_EXTRA, HINGE_PITCH, HINGE_BRIDGE = 10.0, 2.0, 3.0
AX = {0: ((0, 0, 1), (0, 1, 0)), 1: ((1, 0, 0), (0, 0, 1)), 2: ((1, 0, 0), (0, 1, 0))}   # normal axis -> (u, v)


def solids(path):
    r = STEPControl_Reader(); r.ReadFile(path); r.TransferRoots()
    ex = TopExp_Explorer(r.OneShape(), TopAbs_SOLID); out = []
    while ex.More():
        out.append(ex.Current()); ex.Next()
    return out


def bbox(s):
    b = Bnd_Box(); BRepBndLib.Add_s(s, b, True); p, q = b.CornerMin(), b.CornerMax()
    return (p.X(), p.Y(), p.Z()), (q.X(), q.Y(), q.Z())


def planar_faces(s, axis):
    """Planar faces whose normal is along the axis: [(level, area, face)]."""
    out = []; ex = TopExp_Explorer(s, TopAbs_FACE)
    while ex.More():
        f = TopoDS.Face(ex.Current()); ex.Next(); a = BRepAdaptor_Surface(f)
        if a.GetType() != GeomAbs_Plane:
            continue
        pl = a.Plane(); n = pl.Axis().Direction(); nn = (n.X(), n.Y(), n.Z())
        if abs(abs(nn[axis]) - 1) > 1e-6:
            continue
        g = GProp_GProps(); BRepGProp.SurfaceProperties_s(f, g)
        loc = pl.Location(); out.append((round((loc.X(), loc.Y(), loc.Z())[axis], 3), g.Mass(), f))
    return out


def face_loops(f, u, v):
    """Closed loops of the face in (u, v) coordinates; outer loop first."""
    outer = BRepTools.OuterWire_s(f); loops = []
    ex = TopExp_Explorer(f, TopAbs_WIRE)
    while ex.More():
        w = TopoDS.Wire(ex.Current()); ex.Next(); pts = []
        we = BRepTools_WireExplorer(w, f)
        while we.More():
            e = we.Current(); c = BRepAdaptor_Curve(e)
            d = GCPnts_QuasiUniformDeflection(c, 0.02)
            P = [d.Value(i) for i in range(1, d.NbPoints() + 1)]
            if e.Orientation() == 1:   # REVERSED
                P = P[::-1]
            seg = [(p.X() * u[0] + p.Y() * u[1] + p.Z() * u[2], p.X() * v[0] + p.Y() * v[1] + p.Z() * v[2]) for p in P]
            pts += seg if not pts else seg[1:]
            we.Next()
        loops.append((w.IsSame(outer), [(round(x, 3), round(y, 3)) for x, y in pts]))
    loops.sort(key=lambda l: not l[0])
    return [l[1] for l in loops]


def flat_part(s, n_hint=None):
    lo, hi = bbox(s); size = [hi[i] - lo[i] for i in range(3)]
    axis = n_hint if n_hint is not None else size.index(min(size))
    u, v = AX[axis]
    faces = planar_faces(s, axis)
    return axis, u, v, faces, lo, hi


def strip_part(width, legs, top, r_in, t):
    arc = math.pi / 2 * (r_in + t / 2); L = legs[0] + 2 * arc + top + legs[1]
    bends = [(legs[0], legs[0] + arc), (legs[0] + arc + top, legs[0] + 2 * arc + top)]
    hinge = []; B = HINGE_BRIDGE
    for a, b in bends:
        s, e = a - HINGE_EXTRA, b + HINGE_EXTRA; n = int((e - s) / HINGE_PITCH)
        x = s + ((e - s) - n * HINGE_PITCH) / 2
        for i in range(n + 1):
            if i % 2 == 0:
                hinge.append([(x, B), (x, width - B)])
            else:
                hinge += [[(x, 0), (x, width / 2 - B / 2)], [(x, width / 2 + B / 2), (x, width)]]
            x += HINGE_PITCH
    return [[(0, 0), (L, 0), (L, width), (0, width), (0, 0)]], hinge, L


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("model"); ap.add_argument("--out", default="output")
    ap.add_argument("--site"); a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    S = solids(a.model); parts = []
    for i, s in enumerate(S, 1):
        if i == 7:   # bent strip: legs along Z, top along X, strip width along Y
            lo, hi = bbox(s)
            loops, hinge, L = strip_part(round(hi[1] - lo[1], 2), (37.0, 37.0), 210.2, 20.0, 3.0)
            parts.append(dict(n=7, name=NAMES[7], t=3.0, loops=loops, hinge=hinge,
                              bent=dict(x0=lo[0], x1=hi[0], y0=lo[1], y1=hi[1], z0=lo[2], z1=hi[2], r_in=20.0)))
            continue
        axis, u, v, faces, lo, hi = flat_part(s)
        faces.sort(key=lambda f: -f[1])
        if i == 1:   # fused: back face of the 3 mm wall, front face of the 1 mm overlay
            lv = sorted({f[0] for f in faces})          # -18.46, -15.46, -14.46
            back = max((f for f in faces if f[0] == lv[0]), key=lambda f: f[1])
            front = max((f for f in faces if f[0] == lv[-1]), key=lambda f: f[1])
            parts.append(dict(n=1, name=NAMES[1], t=3.0, loops=face_loops(back[2], u, v), axis=axis, w0=lv[0]))
            # the overlay becomes 2 mm: it sits on the front of the wall, 1 mm thicker than in the model
            parts.append(dict(n=16, name=NAMES[16], t=2.0, loops=face_loops(front[2], u, v), axis=axis, w0=lv[1]))
            continue
        f = faces[0]; levels = sorted({x[0] for x in faces})
        parts.append(dict(n=i, name=NAMES[i], t=THICK.get(i, 3.0), loops=face_loops(f[2], u, v), axis=axis,
                          w0=levels[0], model_t=round(levels[-1] - levels[0], 2)))
    parts.sort(key=lambda p: p["n"])
    for p in parts:
        xs = [x for l in p["loops"] for x, _ in l]; ys = [y for l in p["loops"] for _, y in l]
        p["min"] = (min(xs), min(ys)); p["size"] = (round(max(xs) - min(xs), 1), round(max(ys) - min(ys), 1))
        doc = ezdxf.new("R2010"); doc.units = ezdxf.units.MM; doc.layers.add("CUT", color=1); doc.layers.add("HINGE", color=5)
        m = doc.modelspace(); ox, oy = p["min"]
        for l in p["loops"]:
            m.add_lwpolyline([(x - ox, y - oy) for x, y in l], close=True, dxfattribs={"layer": "CUT"})
        for l in p.get("hinge", []):
            m.add_line(*[(x - ox, y - oy) for x, y in l], dxfattribs={"layer": "HINGE"})
        fn = os.path.join(a.out, f"keyholder_part{p['n']:02d}_{p['t']:g}mm.dxf"); doc.saveas(fn)
        print(f"part {p['n']:>2} {p['name']:11} {p['t']:g} mm  {p['size'][0]:6.1f} x {p['size'][1]:5.1f}  loops={len(p['loops'])}  -> {fn}")
    sheets(parts, a.out)
    if a.site:
        site_json(parts, a.site)


def sheets(parts, out, gap=4.0, width=600.0):
    """Shelf layout per thickness. The laser bed width is a guess (600 mm): change `width` if needed."""
    for t in sorted({p["t"] for p in parts}):
        P = sorted([p for p in parts if p["t"] == t], key=lambda p: -p["size"][1])
        x = y = gap; row = 0; place = []
        for p in P:
            w, h = p["size"]
            if w > h * 1.0 and w + 2 * gap > width:
                pass
            if x + w + gap > width:
                x = gap; y += row + gap; row = 0
            place.append((p, x, y)); x += w + gap; row = max(row, h)
        H = y + row + gap
        svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}mm" height="{H:.1f}mm" viewBox="0 0 {width} {H:.1f}">',
               f'<!-- Karlo_design key holder, plywood {t:g} mm. red 0.1 mm = cut, blue = living hinge (cut) -->']
        doc = ezdxf.new("R2010"); doc.units = ezdxf.units.MM; doc.layers.add("CUT", color=1); doc.layers.add("HINGE", color=5)
        m = doc.modelspace()
        for p, px, py in place:
            ox, oy = p["min"]; h = p["size"][1]
            T = lambda q: (q[0] - ox + px, h - (q[1] - oy) + py)   # SVG y goes down
            svg.append(f'<g id="part{p["n"]:02d}">')
            for l in p["loops"]:
                svg.append('<path fill="none" stroke="#ff0000" stroke-width="0.1" d="M' + " L".join(f"{T(q)[0]:.3f},{T(q)[1]:.3f}" for q in l) + 'Z"/>')
                m.add_lwpolyline([(q[0] - ox + px, q[1] - oy + (H - py - h)) for q in l], close=True, dxfattribs={"layer": "CUT"})
            for l in p.get("hinge", []):
                svg.append('<path fill="none" stroke="#0000ff" stroke-width="0.1" d="M' + " L".join(f"{T(q)[0]:.3f},{T(q)[1]:.3f}" for q in l) + '"/>')
                m.add_line(*[(q[0] - ox + px, q[1] - oy + (H - py - h)) for q in l], dxfattribs={"layer": "HINGE"})
            svg.append("</g>")
        svg.append("</svg>")
        base = os.path.join(out, f"keyholder_sheet_{t:g}mm")
        open(base + ".svg", "w").write("\n".join(svg)); doc.saveas(base + ".dxf")
        print(f"sheet {t:g} mm: {width:.0f} x {H:.0f} mm, {len(place)} parts -> {base}.svg/.dxf")


def site_json(parts, path):
    """Outlines for the site: loops simplified to 0.05 mm, plus where each part sits (model mm, Y up, Z out of the wall)."""
    def simp(l, tol=0.05):
        out = [l[0]]
        for i in range(1, len(l) - 1):
            a, b, c = out[-1], l[i], l[i + 1]
            cr = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
            if cr / (math.hypot(c[0] - a[0], c[1] - a[1]) or 1) > tol:
                out.append(b)
        out.append(l[-1]); return [[round(x, 2), round(y, 2)] for x, y in out]
    J = []
    for p in parts:
        q = {k: p[k] for k in ("n", "name", "t", "size")}
        q["loops"] = [simp(l) for l in p["loops"]]
        if "hinge" in p:
            q["hinge"] = [[[round(x, 2), round(y, 2)] for x, y in l] for l in p["hinge"]]
        if "bent" in p:
            q["bent"] = {k: round(v, 2) for k, v in p["bent"].items()}
        else:
            q["axis"] = p["axis"]; q["w0"] = p["w0"]
        J.append(q)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump({"units": "mm", "note": "Karlo_design wall key holder, base parts. axis: 0=X,1=Y,2=Z normal; "
               "outline coords are (u,v): axis 2 -> (X,Y), axis 1 -> (X,Z), axis 0 -> (Z,Y); w0 = back face level on the axis.",
               "parts": J}, open(path, "w"), separators=(",", ":"))
    print("site json:", path, os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
