"""Read a DXF of splines, join them into closed loops, group loops into parts (outer contour + what lies inside).
Output: tmp/parts.json and a numbered preview picture. Usage: python3 scripts/dxf_parts.py source/file.dxf"""
import sys, json, math, ezdxf
from shapely.geometry import Polygon, LineString
from shapely.ops import linemerge, polygonize, unary_union

src = sys.argv[1] if len(sys.argv) > 1 else "source/keyholder_crown.dxf"
doc = ezdxf.readfile(src)
TOL = 0.05
segs = []
for e in doc.modelspace():
    if e.dxftype() != "SPLINE": continue
    pts = [(p[0], p[1]) for p in e.flattening(0.05)]
    if len(pts) < 2: continue
    segs.append({"pts": pts, "color": e.dxf.get("color", 256), "closed": e.closed or math.dist(pts[0], pts[-1]) < TOL})
print("splines", len(segs), "closed by themselves", sum(s["closed"] for s in segs))

def loops_of(group):
    """closed loops from a set of polylines: closed ones as they are, open ones joined end to end"""
    rings, lines = [], []
    for s in group:
        if s["closed"] and len(s["pts"]) >= 4: rings.append(Polygon(s["pts"]).buffer(0))
        else: lines.append(LineString(s["pts"]))
    # open pieces: chain them end to end (ends closer than SNAP mm count as joined) until a chain closes
    SNAP = 0.2
    pool = [list(l.coords) for l in lines]; left = 0
    while pool:
        chain = pool.pop(0); grown = True
        while grown and math.dist(chain[0], chain[-1]) > SNAP:
            grown = False
            for i, q in enumerate(pool):
                if math.dist(chain[-1], q[0]) <= SNAP: chain += q[1:]
                elif math.dist(chain[-1], q[-1]) <= SNAP: chain += q[::-1][1:]
                elif math.dist(chain[0], q[-1]) <= SNAP: chain = q[:-1] + chain
                elif math.dist(chain[0], q[0]) <= SNAP: chain = q[::-1][:-1] + chain
                else: continue
                pool.pop(i); grown = True; break
        if math.dist(chain[0], chain[-1]) <= SNAP and len(chain) >= 4: rings.append(Polygon(chain).buffer(0))
        else: left += 1
    return [r for r in rings if r.area > 0.5], left

by_color = {}
for s in segs: by_color.setdefault(s["color"], []).append(s)
for col, g in by_color.items():
    loops, n_open = loops_of(g)
    print("color", col, "splines", len(g), "loops", len(loops), "open lines left", n_open)

# ---------- every closed loop, from both colours; then parts = loops not inside another loop ----------
from shapely.geometry import Point
from shapely.strtree import STRtree
allloops = []
for col, g in by_color.items():
    ls, _ = loops_of(g)
    for l in ls:
        for g in (l.geoms if hasattr(l, "geoms") else [l]):
            if g.area > .5: allloops.append({"poly": Polygon(g.exterior), "color": col})
allloops.sort(key=lambda l: -l["poly"].area)
parts = []
for l in allloops:
    rp = l["poly"].representative_point()
    host = next((p for p in parts if p["outer"].contains(rp) and p["outer"].area > l["poly"].area), None)
    if host: host["inner"].append(l)
    else: parts.append({"outer": l["poly"], "color": l["color"], "inner": [], "open": 0})
# open cut lines (living hinge etc.) go to the part that holds them
for s in segs:
    if s["closed"] or LineString(s["pts"]).length > 40: continue
    mid = LineString(s["pts"]).interpolate(.5, normalized=True)
    host = next((p for p in parts if p["outer"].contains(mid)), None)
    if host: host["open"] += 1
# reading order: rows from top to bottom, then left to right
parts.sort(key=lambda p: (-round(p["outer"].bounds[3] / 25), p["outer"].bounds[0]))
out = []
for i, p in enumerate(parts, 1):
    x0, y0, x1, y1 = p["outer"].bounds
    p["n"] = i
    out.append({"n": i, "w": round(x1 - x0, 1), "h": round(y1 - y0, 1), "inner": len(p["inner"]), "open_lines": p["open"],
                "color": p["color"], "bounds": [round(v, 2) for v in (x0, y0, x1, y1)]})
json.dump(out, open("tmp/parts.json", "w"), indent=1)
for o in out: print(o["n"], f'{o["w"]}x{o["h"]} mm', "inner", o["inner"], "open", o["open_lines"], "col", o["color"])

import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(10, 20), dpi=200)
cmap = plt.get_cmap("tab20")
for p in parts:
    c = cmap(p["n"] % 20)
    x, y = p["outer"].exterior.xy; ax.fill(x, y, color=c, alpha=.18, lw=0); ax.plot(x, y, color="black", lw=.6)
    for l in p["inner"]:
        x, y = l["poly"].exterior.xy; ax.plot(x, y, color="#555", lw=.35)
    rp = p["outer"].representative_point()
    ax.text(rp.x, rp.y, str(p["n"]), fontsize=13, weight="bold", ha="center", va="center", color="white",
            bbox=dict(boxstyle="circle,pad=.25", fc="#c0392b", ec="none"))
for s in segs:
    if not s["closed"] and LineString(s["pts"]).length <= 40: x, y = zip(*s["pts"]); ax.plot(x, y, color="#555", lw=.35)
ax.set_aspect("equal"); ax.axis("off")
plt.savefig("tmp/parts_numbered.png", bbox_inches="tight")
