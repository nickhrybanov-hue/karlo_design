#!/usr/bin/env python3
"""Karlo_design — import a portfolio PDF (the owner's «karlo-portfolio.pdf» format) into the site catalog.

  python3 -I tools/catalog/import.py <portfolio.pdf> [--out assets/data/catalog.json] [--img assets/img/catalog]

The PDF layout it reads: a section header line «<Group> — <Section> (date)   KARLO_DESIGN» on every page,
cards «№ N · Karlo_design» / name / «Файл / File / Tiedosto: <file>.jpg» / «RU …» / «EN <Title.> …» / «FI …» /
«Цена уточняйте…», one photo per card in reading order (pdfimages; page 1 = cover, skipped).
For every card: two WebP pictures (up to 1200 px for the detail view, 400 px for the feed) and one entry {id, sec, file, name, text}
— languages that the PDF does not give (uk; fi names) are left empty for a person to fill in
(the site falls back to English and never shows an empty card). Existing entries (same id) keep their
edited texts; only new cards are added. Needs poppler-utils (pdftotext, pdfimages) and Pillow."""
import json, os, re, subprocess, sys, tempfile
from PIL import Image

def run(*a): return subprocess.run(a, check=True, capture_output=True, text=True).stdout
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]")

def cards(txt):
    out, sec = [], ""
    lines = [EMOJI.sub("", l).rstrip() for l in txt.split("\n")]
    i = 0
    while i < len(lines):
        l = lines[i].strip()
        m = re.match(r"^(.+?)\s{3,}KARLO_DESIGN$", l)
        if m: sec = m.group(1).strip()
        m = re.match(r"^№\s*(\d+)\s*·", l)
        if m:
            c = {"n": int(m.group(1)), "sec": sec, "name": "", "file": "", "ru": "", "en": "", "fi": ""}
            cur = None; i += 1
            while i < len(lines):
                s = lines[i].strip()
                if s.startswith("Цена уточняйте") or re.match(r"^№\s*\d+\s*·", s) or s.startswith("https://karloworld.com"): break
                if not s: i += 1; continue
                f = re.match(r"^Файл / File / Tiedosto:\s*(\S+)", s)
                if f: c["file"] = f.group(1); i += 1; continue
                lg = re.match(r"^(RU|EN|FI)\s+(.*)$", s)
                if lg: cur = lg.group(1).lower(); c[cur] = lg.group(2); i += 1; continue
                if cur: c[cur] = (c[cur] + " " + s).strip()
                elif not c["name"]: c["name"] = s
                i += 1
            for k in ("ru", "en", "fi"): c[k] = re.sub(r"\s{2,}", " ", c[k]).replace(" — ", " — ").strip()
            out.append(c); continue
        i += 1
    return out

GROUPS = [   # PDF section words → site group (new words make a new group; its names in other languages are filled by hand)
 ("desk", ("порядок на столе",), {"ru":"Порядок на столе","en":"Tidy desk","fi":"Siisti pöytä","uk":"Порядок на столі"}),
 ("kitchen", ("кухня",), {"ru":"Кухня и кафе","en":"Kitchen and cafe","fi":"Keittiö ja kahvila","uk":"Кухня й кафе"}),
 ("gifts", ("подарк",), {"ru":"Подарки","en":"Gifts","fi":"Lahjat","uk":"Подарунки"}),
 ("storage", ("хранени",), {"ru":"Хранение","en":"Storage","fi":"Säilytys","uk":"Зберігання"}),
 ("work", ("рабочее место",), {"ru":"Рабочее место","en":"Workplace","fi":"Työpiste","uk":"Робоче місце"}),
 ("winter", ("рождеств", "зима", "новый год"), {"ru":"Рождество и зима","en":"Christmas and winter","fi":"Joulu ja talvi","uk":"Різдво й зима"}),
 ("workshop", ("конструктор", "мастерск"), {"ru":"Из мастерской","en":"From the workshop","fi":"Verstaalta","uk":"З майстерні"}),
]
def group_of(sec, data):
    s = re.sub(r"\(.*?\)", "", sec).split("—")[-1].strip().lower()
    for gid, words, names in GROUPS:
        if any(w in s for w in words):
            if not any(g["id"] == gid for g in data["groups"]): data["groups"].append({"id": gid, "name": names})
            return gid
    gid = re.sub(r"[^a-z0-9]+", "-", s.encode("ascii", "ignore").decode()).strip("-") or "g%d" % (len(data["groups"]) + 1)
    if not any(g["id"] == gid for g in data["groups"]):
        data["groups"].append({"id": gid, "name": {"ru": s[:1].upper() + s[1:], "en": "", "fi": "", "uk": ""}})
    return gid
FICT = re.compile(r"\s*[—–-]?\s*(?:здесь|в примере)\s+только\s+вымышленное\s+название\s+[^.,;]+?(?:,\s*для внутреннего использования)?(?=\.|$)")
def clean_ru(t):   # internal notes of the PDF never reach the site
    t = FICT.sub("; название в примере вымышленное", t)
    t = re.sub(r"вымышленн\w+ (названи\w+|кафе|студи\w+|офис\w*|компани\w+) ", r"\1 ", t)
    return re.sub(r"\s+;", ";", t).replace(";;", ";")

def slug(f): return re.sub(r"[^a-z0-9-]", "", os.path.splitext(f)[0].lower().replace("photo-", ""))

def main():
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(1)
    pdf = a[0]; out = "assets/data/catalog.json"; imgd = "assets/img/catalog"
    if "--out" in a: out = a[a.index("--out") + 1]
    if "--img" in a: imgd = a[a.index("--img") + 1]
    os.makedirs(imgd, exist_ok=True)
    cs = cards(run("pdftotext", "-layout", pdf, "-"))
    tmp = tempfile.mkdtemp()
    run("pdfimages", "-j", "-p", pdf, os.path.join(tmp, "x"))
    pics = sorted(f for f in os.listdir(tmp) if not f.startswith("x-001-"))
    if len(pics) != len(cs): sys.exit(f"pictures {len(pics)} ≠ cards {len(cs)}: check the PDF")
    data = json.load(open(out)) if os.path.exists(out) else {"groups": [], "items": []}
    data.setdefault("groups", []); data.setdefault("items", [])
    have = {it["id"] for it in data["items"]}; added = 0
    for c, p in zip(cs, pics):
        iid = slug(c["file"]) or f"n{c['n']}"
        im = Image.open(os.path.join(tmp, p)).convert("RGB")
        for w, suf in ((1200, ""), (400, "-s")):
            r = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            r.save(os.path.join(imgd, iid + suf + ".webp"), "WEBP", quality=82, method=6)
        if iid in have: continue
        en = c["en"]; m = re.match(r"^([^.]{3,80}\.)\s*(.*)$", en)
        g = group_of(c["sec"], data)
        data["items"].append({"id": iid, "group": g, "aud": "biz" if "company" in c["file"] else "home", "kind": "product",
            "file": c["file"], "w": im.width, "h": im.height,
            "name": {"ru": c["name"], "en": (m.group(1)[:-1] if m else ""), "fi": "", "uk": ""},
            "text": {"ru": clean_ru(c["ru"]), "en": (m.group(2) if m else en), "fi": c["fi"], "uk": ""}})
        added += 1
    json.dump(data, open(out, "w"), ensure_ascii=False, indent=1)
    print(f"{len(cs)} cards, {added} new → {out}; pictures in {imgd}")

if __name__ == "__main__": main()
