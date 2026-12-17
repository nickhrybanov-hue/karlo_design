#!/usr/bin/env python3
"""Karlo_design — import a «Каталог Karlo_design» PDF (cards «N.NN · Раздел», Russian + Finnish name, text, size, parts…)
into a DRAFT for assets/data/catalog.json. Second format of the owner's PDFs (the first, «№ N ·» portfolio, is import.py).

  python3 -I tools/catalog/import_cards.py <pdf> <outdir>      (needs: pip install pymupdf pillow)

What it does, so that the owner's new PDFs land in the catalog without repeats:
  * reads every card with its picture by position on the page (a card without a picture = «визуализация готовится»);
  * puts each card into a group/subgroup of the catalog by the words of its section and name (SECTION / WORDS below;
    unknown → «?» in the report, a helper decides);
  * finds REPEATS: the same product already in catalog.json (or twice in the PDF) by the words of the names
    (score ≥ 0.6 → «повтор», the new picture becomes an extra photo of the existing card);
  * writes <outdir>/draft.json (cards with group, sub, facts, picture file, possible repeat) and <outdir>/img/*.
The helper then checks every picture (no children's faces, birch only), writes en/uk texts and the fi texts, and merges
the draft (see the build script pattern in CLAUDE.md «Product catalog»). Internal notes of the PDF («Под мою технологию»,
«Статус», thickness 4/6 mm, kerf bending) never go to the site.
"""
import json, os, re, sys
from difflib import SequenceMatcher

SECTION = [  # words of the PDF section → group/sub of the site catalog
    (r"декор", "home/decor"), (r"свет|ночник|фонар|ламп", "home/light"), (r"игрушк|конструктор", "kids/toys"),
    (r"обуча", "kids/learn"), (r"игр", "kids/games"), (r"органайзер", "desk/org"), (r"шкатул|коробк", "boxes"),
    (r"кухн", "kitchen"), (r"сезон|праздн", "holiday/year"), (r"подар|персонал", "gifts/pers"), (r"бизнес|компан|офис", "biz/office"),
    (r"питом|животн", "pets")]
WORDS = [  # words of a NAME that override the section
    (r"рождеств|ёлк|елк|снежин|адвент|новогод", "holiday/xmas"), (r"свад|день рождения|топпер", "holiday/party"),
    (r"ключниц|прихож|ванн", "home/store"), (r"кафе|меню|касс", "biz/cafe"), (r"вывеск|логотип", "biz/signs")]
STOP = {"для", "с", "и", "на", "из", "в", "под", "с", "набор", "фанеры", "деревянная", "деревянный"}


def words(s):
    return {w for w in re.findall(r"[а-яёa-z]+", s.lower().replace("ё", "е")) if len(w) > 2 and w not in STOP}


def same(a, b):
    wa, wb = words(a), words(b)
    if not wa or not wb:
        return 0
    return max(len(wa & wb) / min(len(wa), len(wb)) * .8, SequenceMatcher(None, a.lower(), b.lower()).ratio())


def place(section, name):
    for rx, g in WORDS:
        if re.search(rx, name.lower()):
            return g
    for rx, g in SECTION:
        if re.search(rx, section.lower()):
            return g
    return "?"


def read(pdf, out):
    import pymupdf
    doc = pymupdf.open(pdf)
    os.makedirs(out + "/img", exist_ok=True)
    cards = []
    for pno in range(len(doc)):
        bl = doc[pno].get_text("dict")["blocks"]
        text = lambda b: " ".join("".join(s["text"] for s in l["spans"]) for l in b["lines"]).strip()
        heads = sorted((b["bbox"][1], *m.groups()) for b in bl if b["type"] == 0
                       for m in [re.match(r"^(\d+\.\d\d) · (.+)$", text(b))] if m)
        for i, (y, num, sec) in enumerate(heads):
            y0, y1 = y - 15, (heads[i + 1][0] - 15 if i + 1 < len(heads) else 10 ** 6)
            inside = [b for b in bl if y0 <= b["bbox"][1] < y1]
            right = [[ "".join(s["text"] for s in l["spans"]) for l in b["lines"]] for b in inside if b["type"] == 0 and b["bbox"][0] > 235]
            img = next((b for b in inside if b["type"] == 1), None)
            if len(right) < 4:
                continue
            meta = re.sub(r"\s+", " ", " ".join(" ".join(x) for x in right[4:]))
            get = lambda k: (re.search(k + r":\s*(.+?)(?=\s(?:Покупатель|Размер|Технология|Деталей|Сложность|Под мою технологию|Статус|Листы):|$)", meta) or [None, ""])[1]
            c = {"num": num, "section": sec, "name": " ".join(right[1]), "fi": " ".join(right[2]), "text": " ".join(right[3]),
                 "size": get("Размер"), "parts": get("Деталей"), "level": get("Сложность"), "note": get("Под мою технологию")}
            if img:
                c["img"] = f"img/{num}.{img['ext']}"
                open(f"{out}/{c['img']}", "wb").write(img["image"])
            cards.append(c)
    return cards


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    pdf, out = sys.argv[1], sys.argv[2]
    cat = json.load(open(os.path.join(os.path.dirname(__file__), "../../assets/data/catalog.json")))
    cards = read(pdf, out)
    for i, c in enumerate(cards):
        c["place"] = place(c["section"], c["name"])
        best = max(((same(c["name"], it["name"]["ru"]), it["id"]) for it in cat["items"]), default=(0, None))
        twin = max(((same(c["name"], d["name"]), d["num"]) for d in cards[:i]), default=(0, None))
        rep = max(best, twin)
        if rep[0] >= .6:
            c["repeat"] = {"of": rep[1], "score": round(rep[0], 2)}
        if re.search(r"шпон|вишн|ореховы|из ореха", c["name"] + c["text"] + c["size"], re.I):
            c["warn"] = "не берёза — спросить владельца"
        if re.search(r"kerf|баян", c["text"], re.I):
            c["warn"] = "гибка «баян» — проверить, писать «живая петля»"
    json.dump(cards, open(out + "/draft.json", "w"), ensure_ascii=False, indent=1)
    print(f"{len(cards)} карточек, с картинкой {sum(1 for c in cards if c.get('img'))}")
    for c in cards:
        flag = (" ПОВТОР " + c["repeat"]["of"] if "repeat" in c else "") + (" ⚠ " + c["warn"] if "warn" in c else "")
        print(f"{c['num']:>6} {'*' if c.get('img') else '-'} {c['place']:<14} {c['name']}{flag}")


if __name__ == "__main__":
    main()
