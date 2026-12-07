"""Parts 4 and 5 of the key holder without the theme cap: cut each outline at the top edge of the plaque.
Usage: python3 scripts/base_frames.py source/keyholder_crown.dxf  → output/keyholder_base_frames.(dxf|png)"""
import sys, runpy, json
from shapely.geometry import box, Polygon, MultiPolygon
import ezdxf

g = runpy.run_path("scripts/dxf_parts.py", run_name="parts")   # reuses the splitter: g["parts"]
parts = {p["n"]: p for p in g["parts"]}

def plaque_top(poly):
    """the highest long horizontal edge = the top of the plaque; the theme cap rises above it"""
    c = list(poly.exterior.coords); best = None
    for (x0, y0), (x1, y1) in zip(c, c[1:]):
        if abs(y1 - y0) < .05 and abs(x1 - x0) > 20: best = max(best or -1e9, y0)
    return best

frames = {}
for n in (4, 5):
    p = parts[n]; x0, y0, x1, y1 = p["outer"].bounds; top = plaque_top(p["outer"])
    keep = p["outer"].intersection(box(x0 - 1, y0 - 1, x1 + 1, top + .01))
    if isinstance(keep, MultiPolygon): keep = max(keep.geoms, key=lambda q: q.area)
    inner = [l["poly"] for l in p["inner"] if l["poly"].bounds[3] <= top + .01]
    frames[n] = {"outer": keep, "inner": inner, "top": top}
    print(f"part {n}: plaque top y={top:.2f}, frame {keep.bounds[2]-keep.bounds[0]:.1f}x{keep.bounds[3]-keep.bounds[1]:.1f} mm, inner {len(inner)} of {len(p['inner'])}")

doc = ezdxf.new(units=4); msp = doc.modelspace()
for n, f in frames.items():
    msp.add_lwpolyline(list(f["outer"].exterior.coords), close=True, dxfattribs={"layer": f"part{n}_cut"})
    for q in f["inner"]: msp.add_lwpolyline(list(q.exterior.coords), close=True, dxfattribs={"layer": f"part{n}_cut"})
doc.saveas("output/keyholder_base_frames.dxf")

import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(8, 8), dpi=160)
for n, f in frames.items():
    old = parts[n]["outer"]; x, y = old.exterior.xy; ax.plot(x, y, color="#bbb", lw=.6, ls="--")
    x, y = f["outer"].exterior.xy; ax.fill(x, y, color="#d9b27a", alpha=.35); ax.plot(x, y, color="black", lw=.8)
    for q in f["inner"]: x, y = q.exterior.xy; ax.plot(x, y, color="black", lw=.5)
    ax.axhline(f["top"], color="#c0392b", lw=.5)
    c = f["outer"].representative_point(); ax.text(c.x, c.y, str(n), fontsize=16, weight="bold", color="#c0392b", ha="center")
ax.set_aspect("equal"); ax.axis("off"); plt.savefig("output/keyholder_base_frames.png", bbox_inches="tight")
