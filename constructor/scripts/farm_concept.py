"""Concept sketch of the «farm» cap on parts 4 and 5 (shapes are placeholders, real drawings come later).
Part 4 (back, dark): one contour around everything + the barn, engraved, half hidden behind the field.
Part 5 (front, glued on 4): tractors (mirrored), trees, field — contour + engraving; windmill with cut-outs.
Small parts: windmill blades, hub and vane — cut separately and glued on."""
import math, ezdxf
from shapely.geometry import Polygon, Point, box, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt

# the real frames of parts 4 and 5 (270 × 90 mm), top edge of the plaque moved to y = 0
fr = [e for e in ezdxf.readfile("output/keyholder_base_frames.dxf").modelspace()]
outers = sorted([Polygon([p[:2] for p in e.get_points()]) for e in fr], key=lambda p: -p.area)[:2]
def norm(p, ref): x0, y0, x1, y1 = ref.bounds; return affinity.translate(p, -(x0 + x1) / 2, -y1)
frame4 = norm(outers[0], outers[0]); frame5 = norm(outers[1], outers[1])

def tractor(x0, flip=False):
    parts = [Point(18, 17).buffer(17, 48), Point(58, 11).buffer(11, 40),
             box(26, 12, 70, 34).buffer(3, 16), box(6, 20, 33, 62), box(3, 59, 36, 65), box(40, 33, 43, 50)]
    t = unary_union(parts).buffer(1, 16)
    if flip: t = affinity.scale(t, -1, 1, origin=(35, 0))
    return affinity.translate(t, x0, 0)
trL, trR = tractor(-135), tractor(65, True)
trees = unary_union([Point(-50, 52).buffer(14, 40), Point(-34, 60).buffer(16, 40), Point(-19, 50).buffer(12, 40),
                     box(-52, 20, -48, 45), box(-36, 20, -32, 48), box(-21, 20, -17, 42)])
field = Polygon([(-82, -1)] + [(x, 30 + 5 * math.cos(math.pi * x / 160) - (8 if abs(x) > 70 else 0)) for x in range(-80, 81, 4)] + [(82, -1)])
MX = 66
mill_tower = Polygon([(MX - 10, 25), (MX + 10, 25), (MX + 3, 95), (MX - 3, 95)])
mill_disc = Point(MX, 100).buffer(22, 60)           # the round background of the rotor on part 5
mill = unary_union([mill_tower, mill_disc, box(MX - 2, 95, MX + 2, 100)])
barn = unary_union([Polygon([(12, 0), (50, 0), (50, 44), (31, 62), (12, 44)]), box(10, 42, 52, 45)])
# the farmer: contour + engraving; the face is the part that changes for every customer
head = Point(0, 96).buffer(8.5, 40)
face = Point(0, 95).buffer(6.5, 40)
farmer = unary_union([head, box(-14, 104, 14, 107).buffer(1.5), Polygon([(-8, 106), (8, 106), (6, 116), (-6, 116)]),
                      box(-3.5, 82, 3.5, 88), Polygon([(-15, 20), (15, 20), (17, 80), (8, 86), (-8, 86), (-17, 80)]),
                      box(-19, 52, 19, 62).buffer(2)])

cap5 = unary_union([trL, trR, trees, field, mill, farmer, box(-130, -1, 130, 8)]).buffer(.01)   # a strip along the plaque joins everything
part5 = unary_union([frame5, cap5])
# cut-outs in the windmill: lattice windows in the tower, gaps between the blades
lat = []
for i in range(4):
    y0, y1 = 30 + i * 16, 42 + i * 16
    w0, w1 = (20 - 13 * (y0 - 25) / 70) / 2 - 3, (20 - 13 * (y1 - 25) / 70) / 2 - 3
    if w1 > 1: lat.append(Polygon([(MX - w0, y0), (MX + w0, y0), (MX, y1)]))
gaps = []
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2
    gaps.append(Polygon([(MX, 100), (MX + 19 * math.cos(a - .32), 100 + 19 * math.sin(a - .32)), (MX + 19 * math.cos(a + .32), 100 + 19 * math.sin(a + .32))]).difference(Point(MX, 100).buffer(5)))
part5_holes = lat + gaps
part4 = unary_union([frame4, cap5.buffer(4, 24), barn.buffer(4, 24)]).intersection(box(-200, frame4.bounds[1], 200, 200))
part4 = Polygon(part4.exterior) if part4.geom_type == "Polygon" else part4   # the back layer has no holes
# small parts glued on top of the windmill
blades = [affinity.rotate(box(MX - 3, 103, MX + 3, 121).buffer(.8), k * 90, origin=(MX, 100)) for k in range(4)]
hub, vane = Point(MX, 100).buffer(5, 32), Polygon([(MX, 98), (MX - 18, 96), (MX - 24, 104), (MX, 102)])
small = blades + [hub, vane]

C = {"dark": "#5e3a20", "dark_e": "#3a2212", "light": "#e9cc98", "light_e": "#9b6a3c", "small": "#f3dfb3", "cut": "#c0392b"}
def fill(ax, g, fc, ec, lw=.8, z=1, alpha=1):
    for q in (g.geoms if hasattr(g, "geoms") else [g]):
        x, y = q.exterior.xy; ax.fill(x, y, fc=fc, ec=ec, lw=lw, zorder=z, alpha=alpha)
        for h in q.interiors: x, y = h.xy; ax.fill(x, y, fc="white", ec=ec, lw=lw, zorder=z)
def hatch(ax, g, color, z=3, step=2.2, ang=35):
    """engraving shown as fine parallel lines"""
    x0, y0, x1, y1 = g.bounds; L = max(x1 - x0, y1 - y0) * 2; c = ((x0 + x1) / 2, (y0 + y1) / 2)
    from shapely.geometry import LineString
    for i in range(-int(L / step), int(L / step)):
        ln = affinity.rotate(LineString([(c[0] - L, c[1] + i * step), (c[0] + L, c[1] + i * step)]), ang, origin=c).intersection(g)
        for s in (ln.geoms if hasattr(ln, "geoms") else [ln]):
            if not s.is_empty and s.geom_type == "LineString": x, y = s.xy; ax.plot(x, y, color=color, lw=.35, zorder=z)
def label(ax, x, y, t, c="#222", s=8): ax.text(x, y, t, fontsize=s, color=c, ha="center", va="center", zorder=9,
                                            bbox=dict(boxstyle="round,pad=.25", fc="white", ec="none", alpha=.85))

fig, axs = plt.subplots(4, 1, figsize=(10, 19), dpi=150, gridspec_kw={"height_ratios": [1, 1, .55, 1]})
for a in axs: a.set_aspect("equal"); a.axis("off"); a.set_xlim(-150, 150)
# 1. part 4
a = axs[0]; a.set_title("Деталь 4 — задняя, тёмная: один общий контур + амбар (гравировка)", fontsize=12, loc="left")
fill(a, part4, C["dark"], C["cut"], 1.1); hatch(a, barn.intersection(part4), "#d8b48a", step=1.8, ang=0)
x, y = barn.exterior.xy; a.plot(x, y, color="#d8b48a", lw=.8, zorder=4)
fill(a, cap5, "none", "#d8b48a", .5, 5); a.plot([], [])
label(a, 31, 52, "амбар — гравировка\n(низ спрячется за полем)"); label(a, 0, -45, "рамка 270×90 — как была")
label(a, -100, 82, "контур вокруг всей сцены, +4 мм", C["cut"])
# 2. part 5
a = axs[1]; a.set_title("Деталь 5 — наклеивается на 4: контур + гравировка с фоном", fontsize=12, loc="left")
fill(a, part5, C["light"], C["cut"], 1.1)
for g in part5_holes: fill(a, g, "white", C["cut"], .9, 4)
for g, ang in ((trL, 30), (trR, -30), (trees, 60), (field, 0), (farmer.difference(face), 90)): hatch(a, g.intersection(part5), C["light_e"], ang=ang, step=2.6)
fill(a, face, "#f6dfb0", "#7a4a26", .8, 6); label(a, 0, 128, "фермер: контур + гравировка;\nлицо меняется под заказчика", "#7a4a26")
label(a, -100, 42, "трактор:\nконтур + гравировка"); label(a, 100, 42, "трактор (зеркальный)"); label(a, -34, 72, "деревья")
label(a, -45, 12, "поле: фон + гравировка"); label(a, MX + 40, 128, "мельница: вырезы в башне\nи между лопастями", C["cut"])
label(a, 0, -45, "рамка 270×90 + место под табличку")
# 3. small parts
a = axs[2]; a.set_title("Мелкие детали — режутся отдельно и наклеиваются на мельницу", fontsize=12, loc="left")
for i, g in enumerate(small):
    g2 = affinity.translate(g, -150 + i * 0 + (i % 6) * 0, 0)
lay = [affinity.translate(affinity.rotate(b, -k * 90, origin=(MX, 100)), -110 + k * 22 - MX, -100) for k, b in enumerate(blades)]
lay += [affinity.translate(hub, 10 - MX, -100), affinity.translate(vane, 60 - MX + 18, -100)]
for g in lay: fill(a, g, C["small"], C["cut"], .9)
label(a, -75, 30, "4 лопасти"); label(a, 10, 18, "ступица"); label(a, 75, 18, "хвост-флюгер")
a.set_ylim(-20, 40)
# 4. assembly
a = axs[3]; a.set_title("Сборка: 4 → 5 → мелкие детали (табличка и полка — как в основе)", fontsize=12, loc="left")
fill(a, part4, C["dark"], "#2a170b", .6, 1); hatch(a, barn.intersection(part4).difference(part5), "#d8b48a", step=1.8, ang=0, z=2)
fill(a, part5, C["light"], "#2a170b", .6, 3)
for g in part5_holes: fill(a, g, C["dark"], "#2a170b", .5, 4)
for g, ang in ((trL, 30), (trR, -30), (trees, 60), (field, 0), (farmer.difference(face), 90)): hatch(a, g.intersection(part5), C["light_e"], ang=ang, step=2.6, z=5)
fill(a, face, "#f6dfb0", "#7a4a26", .8, 6)
for b in blades + [vane, hub]: fill(a, b, C["small"], "#2a170b", .6, 6)
a.text(0, -40, "TERVETULOA", fontsize=20, ha="center", va="center", color="#7a4a26", family="serif", zorder=7)
plt.tight_layout(); plt.savefig("output/keyholder_farm_concept.png", bbox_inches="tight")
print("ok", round(part4.area), round(part5.area))
