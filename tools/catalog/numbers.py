"""Numbers and share pages of the catalog. Run after every import: python3 tools/catalog/numbers.py
  * gives every item of assets/data/catalog.json without one the next free number `no` (a number never changes and is never used twice);
  * writes p/<no>.html — a tiny page whose link shows the photo and the name of the piece in WhatsApp and mail, and opens it in the catalog;
    its picture is p/og/<no>.jpg, 1200x630, drawn by tools/seo/share.cjs;
  * writes p/<no>.jpg — the photo that goes with the order to the master's e-mail (site.js, window.KDItem)."""
import json, os, html
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); C = R + "/assets/data/catalog.json"
d = json.load(open(C, encoding="utf8")); I = d["items"]
top = max([d.get("lastNo", 0)] + [i.get("no", 0) for i in I]); new = 0
for i in I:
    if not i.get("no"): top += 1; i["no"] = top; new += 1
d["lastNo"] = top
json.dump(d, open(C, "w", encoding="utf8"), ensure_ascii=False, indent=1)
os.makedirs(R + "/p", exist_ok=True); n = 0
for i in I:
    no = "%03d" % i["no"]; src = R + "/assets/img/catalog/%s.webp" % i["id"]; img = "https://karloworld.com/og-image.jpg"; size = '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
    if os.path.exists(src):
        im = Image.open(src).convert("RGB"); im.thumbnail((620, 775)); im.save(R + "/p/%s.jpg" % no, quality=74, optimize=True, progressive=True)
        img = "https://karloworld.com/p/%s.jpg" % no; wh = im.size; n += 1
        if os.path.exists(R + "/p/og/%s.jpg" % no): img = "https://karloworld.com/p/og/%s.jpg" % no; wh = (1200, 630)   # wide picture for messengers
        else: print("no preview picture yet, run node tools/seo/share.cjs and this again:", no)
        size = '<meta property="og:image:width" content="%d"><meta property="og:image:height" content="%d">' % wh
    e = lambda s: html.escape(s or "", quote=True); name = i["name"].get("en") or i["name"]["ru"]; to = "../production.html#p=" + i["id"]
    text = (i.get("text") or {}).get("en") or ""; text = text if len(text) < 180 else text[:176].rsplit(" ", 1)[0] + "…"
    open(R + "/p/%s.html" % no, "w", encoding="utf8").write(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>№ {no} · {e(name)} — Karlo_design</title><meta name="robots" content="noindex,follow">
<meta property="og:type" content="website"><meta property="og:site_name" content="Karlo_design"><meta property="og:url" content="https://karloworld.com/p/{no}.html">
<meta property="og:title" content="№ {no} · {e(name)}"><meta property="og:description" content="{e(text)}">
<meta property="og:image" content="{img}">{size}<meta property="og:image:alt" content="{e(name)}"><meta name="twitter:card" content="summary_large_image">
<style>body{{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c0b0a}}a{{color:#d9a441;font:600 18px sans-serif}}</style>
</head><body><a href="{e(to)}">№ {no} · {e(name)}</a><script>location.replace({json.dumps(to)})</script></body></html>
''')
print("items", len(I), "new numbers", new, "last", top, "photos", n)
