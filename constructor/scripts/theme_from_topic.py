#!/usr/bin/env python3
"""A key holder theme from one word: Gemini draws the cap picture, the site does the rest.

Usage:
  python3 scripts/theme_from_topic.py hockey --name "Хоккей" [--layout "two hockey players ... centre: crossed sticks"]
  python3 scripts/theme_from_topic.py farm --name "Ферма" --id farm

Writes assets/data/themes/<id>.png and adds/updates the theme in assets/data/themes/index.json.
On the site, kh-theme.js turns the picture into laser layers (pieces, dark back, engraving) — nothing else to do.
The key is read only from GEMINI_API_KEY; it is never printed or written to a file.
The same prompt is used by the Worker (worker/src/khtheme.ts) when a visitor types a word on the site.
"""
import argparse, base64, json, os, re, sys, urllib.request, urllib.error

API = "https://generativelanguage.googleapis.com/v1beta"
MODEL = os.environ.get("GEMINI_IMAGE_MODEL", "gemini-3-pro-image")
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")

# known themes: the layout the owner described (RULES.md); any other word gets the general layout
LAYOUTS = {
    "royal": "in the centre one large royal crown with jewels; on the left and on the right one standing heraldic lion, "
             "rearing on its hind legs, facing the crown (mirror images of each other)",
    "farm": "in the centre a friendly farmer seen from the front down to the hips (cowboy hat, beard, plaid shirt, overalls, arms crossed); "
            "on the left and on the right one small tractor facing the farmer (mirror images); a windmill and two trees behind them",
    "hockey": "in the centre two large crossed hockey sticks with a puck; on the left and on the right one hockey player "
              "in full gear skating towards the centre with his stick (mirror images of each other)",
}
GENERAL = ("in the centre one large emblem or object typical for «{topic}»; on the left and on the right one character typical "
           "for «{topic}» in a dynamic pose facing the centre (mirror images of each other)")

PROMPT = """Laser-engraving artwork for the top decoration of a wooden wall key holder. Theme: {topic}.
Composition (wide picture, about 25 : 11): {layout}.
Style rules — they are needed to cut the picture from plywood with a laser:
- pure black on pure white only: solid black shapes and bold black lines; no gray, no gradients, no shading dots, no texture;
- inner details (faces, folds, gear, patterns) are drawn as white lines and white areas inside the black shapes, clear and bold;
- the three groups (left, centre, right) touch or overlap a little, so together they form one connected silhouette;
- all figures stand on one straight horizontal line at the very bottom of the picture;
- no thin parts: nothing narrower than 1 % of the picture width; no tiny separate specks;
- no text, no letters, no numbers, no logos, no frame, no border, no background scenery, no ground, no sky;
- white background around everything, the art fills the picture width with a small white margin."""


def build_prompt(topic, layout=None, theme_id=None):
    lay = layout or LAYOUTS.get(theme_id or "") or LAYOUTS.get(topic.lower()) or GENERAL.format(topic=topic)
    return PROMPT.format(topic=topic, layout=lay)


def gemini(prompt, model):
    k = os.environ.get("GEMINI_API_KEY", "").strip()
    if not k:
        sys.exit("GEMINI_API_KEY is not set")
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "21:9"}}}
    req = urllib.request.Request(f"{API}/models/{model}:generateContent", data=json.dumps(body).encode(),
                                 headers={"x-goog-api-key": k, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            data = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"Gemini HTTP {e.code}: {e.read().decode(errors='replace')[:400]}")
    for c in data.get("candidates", []):
        for p in c.get("content", {}).get("parts", []):
            b = p.get("inline_data") or p.get("inlineData")
            if b:
                return base64.b64decode(b["data"]), b.get("mime_type") or b.get("mimeType")
    sys.exit("no image in the answer: " + json.dumps(data)[:400])


def to_bw_png(raw, out):
    """Clean the picture: grayscale, hard threshold, crop to the art, white margin. Keeps the site's job simple."""
    from io import BytesIO
    from PIL import Image, ImageOps
    im = ImageOps.grayscale(Image.open(BytesIO(raw)))
    bw = im.point(lambda v: 0 if v < 128 else 255)
    box = ImageOps.invert(bw).getbbox()
    if box:
        bw = bw.crop(box)
    m = max(8, bw.width // 60)
    canvas = Image.new("L", (bw.width + 2 * m, bw.height + 2 * m), 255); canvas.paste(bw, (m, m))
    if canvas.width > 2000:
        canvas = canvas.resize((2000, round(canvas.height * 2000 / canvas.width)), Image.LANCZOS).point(lambda v: 0 if v < 128 else 255)
    canvas.convert("1").save(out, optimize=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("topic"); ap.add_argument("--id"); ap.add_argument("--name", help="name on the site (Russian)")
    ap.add_argument("--layout"); ap.add_argument("--model", default=MODEL)
    a = ap.parse_args()
    tid = a.id or re.sub(r"[^a-z0-9]+", "-", a.topic.lower()).strip("-") or "theme"
    raw, _ = gemini(build_prompt(a.topic, a.layout, tid), a.model)
    d = os.path.join(ROOT, "assets", "data", "themes"); os.makedirs(d, exist_ok=True)
    out = os.path.join(d, tid + ".png"); to_bw_png(raw, out)
    open(os.path.join(d, tid + ".raw.png"), "wb").write(raw) if os.environ.get("KEEP_RAW") else None
    idx = os.path.join(d, "index.json"); T = json.load(open(idx)) if os.path.exists(idx) else []
    name = {"en": a.topic.capitalize(), "ru": a.name or a.topic, "uk": a.name or a.topic, "fi": a.topic.capitalize()}
    old = next((t for t in T if t["id"] == tid), None)
    if old:
        old.update(img=f"assets/data/themes/{tid}.png", demo=False); old["name"].update({k: v for k, v in name.items() if a.name or k == "en"})
    else:
        T.append({"id": tid, "name": name, "img": f"assets/data/themes/{tid}.png", "demo": False})
    json.dump(T, open(idx, "w"), ensure_ascii=False, indent=1)
    print("theme:", tid, "->", out)


if __name__ == "__main__":
    main()
