#!/usr/bin/env python3
"""What the search and the messengers read on the main pages: title, description, preview card, data for Google. Run: python3 tools/seo/heads.py (after tools/app_page.py too)
One line per page below; never edit these tags in the pages by hand. The Finnish pages and the gift guides have theirs from pages.py.
The main pages change their language by script under ONE address, so they have one canonical address and no hreflang: that is right, do not add it."""
import json, re, os, html, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")); B = "https://karloworld.com/"
ORG = {"@id": B + "#studio"}
BIZ = {"@type": "LocalBusiness", "@id": B + "#studio", "name": "Karlo_design", "url": B, "image": B + "og-image.jpg", "logo": B + "apple-touch-icon.png", "telephone": "+358415778406",
  "address": {"@type": "PostalAddress", "streetAddress": "Keskustori 4", "postalCode": "33100", "addressLocality": "Tampere", "addressCountry": "FI"}, "areaServed": {"@type": "Country", "name": "Finland"},
  "knowsAbout": ["Laserleikkaus", "Laserkaiverrus", "Puutyöpaja lapsille", "Elokuvakurssi lapsille", "Personoidut lahjat", "Laser cutting", "Laser engraving"], "knowsLanguage": ["fi", "en", "ru", "uk"],
  "sameAs": ["https://www.instagram.com/karlo_design/"], "description": "Independent creative studio in Tampere, Finland. Wood. Media. Education."}
# page: (title, description, short title for the preview, type of the page's data)
P = {
 "index": ("Karlo_design – wood, laser and children’s workshops in Tampere", "Creative studio at Keskustori 4, Tampere: laser cutting and engraving, wooden gifts, woodworking workshops and film classes for children. Fi, En, Ru, Uk.", "Karlo_design: wood, media, education in Tampere", "home"),
 "production": ("Laser cutting, engraving and wooden gifts · Karlo_design, Tampere", "Karlo Production: laser cutting and engraving, signs with lighting, wooden gifts and keychains, designed and made in Tampere, Finland. See the catalogue.", "Laser cutting and engraving in Tampere", "service"),
 "workshop": ("Woodworking workshop for children in Tampere · Karlo Workshop", "Hands-on woodworking for children at Keskustori 4, Tampere. In 2 hours each child builds a piece and takes it home. No experience needed. Schedule and sign-up.", "Woodworking workshop for children, Tampere", "course"),
 "medialab": ("Film classes for children in Tampere · Karlo Media Lab", "Karlo Media Lab: participants write, film and edit their own film and show it at a premiere. Classes at Keskustori 4, Tampere, Finland. Watch our videos.", "Karlo Media Lab: imagine, create, film", "course"),
 "about": ("Who is Karlo? The design engineer behind Karlo_design, Tampere", "Karlo is a design engineer who has worked with wood since childhood. See his 3D models and how a small laser-cut construction kit grew into a studio in Tampere.", "Karlo, from the heart to the heart", "about"),
 "creator": ("Design your own wooden keychain, box or key holder · Karlo_design", "Three builders in your browser: a keychain with your text, a box to your size, a wall key holder with a theme. You see the result at once. Tampere, Finland.", "Design your own wooden piece", ""),
 "constructor": ("Keychain builder: a wooden keychain with your text · Karlo_design", "Design your own wooden keychain: choose one of 10 shapes, write your text and pick a font. Laser-engraved on birch plywood by Karlo_design, Tampere.", "Your own wooden keychain", ""),
 "box": ("Box builder: a wooden box to your own size, in 3D · Karlo_design", "Design a plywood box to the millimetre: hinged lid or drawers, dividers, 12 lid patterns and your text. See it in 3D. Karlo_design, Tampere, Finland.", "Your own wooden box, in 3D", ""),
 "keyholder": ("Key holder builder: your own wooden wall key holder · Karlo_design", "Design a wooden wall key holder: choose a theme or have one drawn, add hooks, a name and a font. See it in 3D. Karlo_design, Tampere, Finland.", "Your own wooden key holder", ""),
 "studio": ("My workshop: children design 3D plywood models · Karlo Workshop", "Karlo Workshop’s student room: children design a car, a motorcycle, a plane, a house or a box in 3D and see how it goes together. Tampere, Finland.", "My workshop: design a 3D plywood model", ""),
 "app": ("Karlo app for iPhone and Android, free · Karlo_design, Tampere", "Karlo Workshop on your phone: the student’s cabinet, 3D models, classes and games. Free, straight from the site, without an app store.", "Karlo on your phone", ""),
 "game": ("Snake for three: a live game on three phones · Karlo_design", "A live game of snake for three players on three phones. Gather two friends, play and win a discount on a keychain or a box from Karlo_design, Tampere.", "Snake for three: play and win a discount", ""),
 "game-laser": ("Laser cut: a free one-minute game · Karlo_design, Tampere", "Be the laser of the Karlo_design workshop: trace the outline and cut the piece out of plywood. A free one-minute game in your browser.", "Laser cut: a one-minute game", ""),
 "game-pack": ("Plywood packing: a falling-parts puzzle · Karlo_design, Tampere", "Laser-cut parts fall onto a plywood sheet 300 mm wide; stack them tight and the laser cuts off full rows. A free puzzle with a joystick.", "Plywood packing: a free puzzle", ""),
 "game-catch": ("Catch the parts: a free one-minute game · Karlo_design, Tampere", "Laser-cut parts fly off the table: catch them in a wooden box and dodge the embers. A free one-minute game in your browser.", "Catch the parts: a one-minute game", ""),
 "privacy": ("Privacy policy · Karlo_design, Tampere", "How Karlo_design in Tampere, Finland processes personal data under the GDPR: what is kept, why, for how long, and how to ask for it to be removed.", "Privacy policy", ""),
}
e = lambda s: html.escape(s, quote=True)
def text(s, key):
    m = re.search(r'data-i18n="%s"[^>]*>([^<]+)<' % key, s); return html.unescape(m[1]).strip() if m else ""
for n, (t, d, o, kind) in P.items():
    f = n + ".html"; s = open(f, encoding="utf8").read(); url = B + ("" if n == "index" else f); img = B + ("og-image.jpg" if n in ("index", "privacy") else f"assets/img/share/{n}.jpg")
    if not os.path.exists(img.replace(B, "")): sys.exit("no picture: node tools/seo/share.cjs " + n)
    if len(t) > 70 or len(d) > 165: print("long:", n, len(t), len(d))
    def put(rx, v):
        global s
        s, k = re.subn(rx, lambda m: m[1] + v + m[2], s, count=1)
        if not k: print("no tag", rx[:40], f)
    put(r"(<title>).*?(</title>)", e(t)); put(r'(name="description" content=")[^"]*(")', e(d)); put(r'(property="og:title" content=")[^"]*(")', e(o)); put(r'(property="og:description" content=")[^"]*(")', e(d)); put(r'(property="og:image" content=")[^"]*(")', img)
    crumb = {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Karlo_design", "item": B}, {"@type": "ListItem", "position": 2, "name": o, "item": url}]}
    page = {"@type": "AboutPage" if kind == "about" else "WebPage", "name": t, "url": url, "description": d, "isPartOf": {"@type": "WebSite", "@id": B + "#site", "name": "Karlo_design", "url": B}, "about": BIZ}
    if kind == "home": g = [BIZ, {"@type": "WebSite", "@id": B + "#site", "name": "Karlo_design", "alternateName": "Karlo World", "url": B, "publisher": ORG}]
    else: g = [page, crumb]
    if kind == "course": g.append({"@type": "Course", "name": o, "description": d, "url": url, "provider": ORG})
    if kind == "service": g.append({"@type": "Service", "name": "Laser cutting and engraving", "serviceType": "Laser cutting and engraving", "url": url, "description": d, "areaServed": {"@type": "Country", "name": "Finland"}, "provider": ORG})
    if n == "workshop":   # only the questions that stand on the page (tools/seo/bake.cjs writes them into the HTML)
        q = [(text(s, f"fq{i}_q"), text(s, f"fq{i}_a")) for i in range(1, 7)]
        if all(a and b for a, b in q): g.append({"@type": "FAQPage", "inLanguage": "en", "mainEntity": [{"@type": "Question", "name": a, "acceptedAnswer": {"@type": "Answer", "text": b}} for a, b in q]})
        else: print("workshop: questions are not in the HTML yet, run tools/seo/bake.cjs")
    ld = '<script type="application/ld+json">\n' + json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False) + "\n</script>\n"
    s = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', "", s, flags=re.S); i = s.index("</head>"); s = s[:i] + ld + s[i:]
    open(f, "w", encoding="utf8").write(s)
# the closed pages said «snake for three» in a preview
for f, o in {"account.html": "My account"}.items():
    s = open(f, encoding="utf8").read(); d = re.search(r'name="description" content="([^"]*)"', s)[1]
    s = re.sub(r'(property="og:title" content=")[^"]*', lambda m: m[1] + "Karlo_design: " + o.lower(), s); s = re.sub(r'(property="og:description" content=")[^"]*', lambda m: m[1] + d, s); open(f, "w", encoding="utf8").write(s)
print(len(P), "pages")
