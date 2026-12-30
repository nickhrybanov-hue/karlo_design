#!/usr/bin/env python3
"""Finnish search pages + sitemap.xml. Run: python3 tools/seo/pages.py   (after a change of the catalogue, or of the shared header/footer in laserleikkaus-tampere.html)
The shell (head, header, menu, contacts, footer, scripts) is taken from laserleikkaus-tampere.html; the texts are here, straight in the HTML for Google.
Only facts the site already states: no prices, no delivery terms, no promises. A page's facts change here, not in the generated file."""
import json, re, html, subprocess, datetime, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
B, SRC = "https://karloworld.com/", "laserleikkaus-tampere.html"
T = open(SRC, encoding="utf8").read(); CAT = json.load(open("assets/data/catalog.json", encoding="utf8"))
IT = {i["id"]: i for i in CAT["items"] if not i.get("soon")}; e = html.escape
WA = "https://wa.me/358415778406"; FI = lambda o: o["fi"]
CUT = {"fi": "laserleikattu", "ru": "лазерная резка", "en": "laser-cut wood", "uk": "лазерне різання"}
def rows(l): return "".join(f'<div class="rv"><dt>{a}</dt><dd>{b}</dd></div>\n      ' for a, b in l)
def faq(k, h, l, cls="", id=""): return f'<section class="sec {cls}"{id}>\n  <div class="wrap">\n    <div class="kick rv">{k}</div>\n    <h2 class="h2" data-split>{h}</h2>\n    <dl class="lf-faq">\n      {rows(l)}</dl>\n  </div>\n</section>\n'
def steps(k, h, l): return f'<section class="sec wb">\n  <div class="wrap">\n    <div class="kick rv">{k}</div>\n    <h2 class="h2" data-split>{h}</h2>\n    <ol class="steps steps4">\n' + "".join(f'      <li class="rv"><span class="num">0{n+1}</span><h3>{a}</h3><p>{b}</p></li>\n' for n, (a, b) in enumerate(l)) + '    </ol>\n  </div>\n</section>\n'
def tile(i, big=False, L="fi"):
    p = IT[i]; FI = lambda o: o[L]; w, h = p.get("w", 640), p.get("h", 480)
    return f'<a class="lf-it" href="production.html?lang={L}#p={i}"><img src="assets/img/catalog/{i}{"" if big else "-s"}.webp" width="400" height="{round(400*h/w)}" loading="lazy" decoding="async" alt="{e(FI(p["name"]))} – {CUT[L]}, Karlo_design"><b>{e(FI(p["name"]))}</b><span>{e(FI(p["text"]))}</span></a>\n'
def grid(k, h, ids, lead="", cls="", id="", lang="fi"): return f'<section class="sec {cls}"{id}>\n  <div class="wrap">\n    <div class="kick rv">{k}</div>\n    <h2 class="h2" data-split>{h}</h2>\n    {f"<p class=lead>{lead}</p>" if lead else ""}\n    <div class="lf-grid">\n' + "".join(tile(i, L=lang) for i in ids) + '    </div>\n  </div>\n</section>\n'
def hero(k, h1, lead, img, alt, w, h, b1, b2=("Kysy WhatsAppissa", WA)):
    out = lambda u: ' target="_blank" rel="noopener"' if u.startswith("http") else ""
    return f'''<section class="sec wb pg-top">
  <div class="wrap feature">
    <div class="media"><div class="main blend reveal"><img src="{img}" width="{w}" height="{h}" fetchpriority="high" decoding="async" alt="{alt}"></div></div>
    <div>
      <div class="kick rv">{k}</div>
      <h1 class="h2 lf-h1" data-split>{h1}</h1>
      <p class="lead rv d1">{lead}</p>
      <div class="btns rv d2">
        <a class="btn pri magnetic" href="{b1[1]}"{out(b1[1])}><span>{b1[0]}</span><span class="ar"></span></a>
        <a class="btn magnetic" href="{b2[1]}"{out(b2[1])}>{b2[0]}</a>
      </div>
    </div>
  </div>
</section>
'''
TEST = ("Voinko jo tilata?", "Avaamme 15.2.2027 ja alamme silloin ottaa tilauksia vastaan. Suunnittelua voit kokeilla jo nyt, ja lisää voi kysyä WhatsAppissa.")
FILES = ("Missä muodossa tiedoston pitää olla?", "Vektoritiedosto, DXF tai SVG, on leikkaukseen paras. PDF-, PNG- ja JPG-tiedostoista voimme piirtää leikkausviivat.")
def pick(*g): return [i for i, p in IT.items() if p.get("kind") == "product" and (p["group"] in g or f'{p["group"]}/{p.get("sub")}' in g)]
def cat():
    out = ""
    for n, g in enumerate(CAT["groups"]):
        ids = pick(g["id"])
        if ids: out += grid("Puutuotteet", e(FI(g["name"])), ids, cls="wb" if n % 2 else "", id=f' id="{g["id"]}"')
    return out
NAV = " · ".join(f'<a href="#{g["id"]}">{e(FI(g["name"]))}</a>' for g in CAT["groups"] if pick(g["id"]))
P = [
 dict(f="laserleikkaus-suomi.html", s="Laserleikkaus Suomi", area="FI", svc="Laserleikkaus",
  t="Laserleikkaus netissä – vaneri mittojen mukaan, koko Suomi · Karlo_design",
  d="Laserleikkaus koivuvanerista: suunnittele rasia, avaimenperä tai naulakko itse selaimessa tai lähetä DXF- tai SVG-tiedosto. Karlo_design, Tampere.",
  body=lambda: hero("Karlo Production · Suomi", "Laserleikkaus <em>netissä</em>", "Asuitpa missä päin Suomea tahansa, laserleikattu työ alkaa ruudulta: suunnittele se itse selaimessa tai lähetä oma tiedosto. Leikkaamme koivuvaneria verstaallamme Tampereella.",
     "assets/img/works/qrstand.webp", "Laserilla kaiverrettu puinen QR-teline pöydällä", 1200, 1500, ("Avaa suunnittelu", "creator.html?lang=fi"))
   + faq("Suunnittele itse", "Kolme työkalua, <em>ei ohjelmia ladattavaksi</em>", [
     ("Rasia omilla mitoilla", 'Valitse koko, kansi, lokerot ja kuviot ja katso tulos 3D-mallina. <a href="box.html?lang=fi">Avaa rasian suunnittelu</a>.'),
     ("Avaimenperä nimellä", 'Valitse muoto, kirjoita teksti ja vaihda fontti. <a href="constructor.html?lang=fi">Avaa avaimenperän suunnittelu</a>.'),
     ("Avainnaulakko seinälle", 'Valitse aihe, koukut ja nimi. <a href="keyholder.html?lang=fi">Avaa avainnaulakon suunnittelu</a>.')])
   + steps("Oma tiedosto", "Näin <em>lähetät työn</em>", [("Lähetä kuva tai tiedosto", "DXF, SVG, PDF tai kuva WhatsAppissa. Myös käsin piirretty luonnos käy."), ("Kerro mitat", "Koko, määrä, vanerin paksuus ja käyttötarkoitus."), ("Tarkista piirustus", "Näet osat ja liitokset ennen leikkausta."), ("Leikkaus ja kaiverrus", "Samaan työhön voi leikata muodon ja kaivertaa tekstin tai logon.")])
   + grid("Esimerkkejä", "Mitä laserilla <em>voi tehdä</em>", ["k-6-01", "k-9-01", "2026-12-21-company-1", "k-4-01", "k-1-02", "k-3-02", "2026-12-17-home-1", "k-2-07"], 'Koko valikoima on sivulla <a href="puutuotteet.html">puutuotteet</a>.')
   + faq("Usein kysyttyä", "Laserleikkaus <em>verkossa</em>", [
     ("Voiko työn teettää muualta kuin Tampereelta?", "Suunnittelu ja yhteydenpito hoituvat verkossa ja WhatsAppissa. Työn voi noutaa Tampereen keskustasta, ja lähettämisestä ja sen hinnasta sovitaan erikseen."),
     ("Mitä materiaalia leikkaatte?", "Pääasiassa vaaleaa koivuvaneria. Suunnittelutyökalujemme työt tehdään 3 mm:n vanerista."), FILES,
     ("Paljonko laserleikkaus maksaa?", "Hintaan vaikuttavat koko, määrä, leikkausviivan pituus ja kaiverrus. Lähetä kuva ja mitat, niin saat arvion juuri sinun työstäsi."), TEST], "wb", ' id="kysymykset"')),
 dict(f="puutyopaja-lapsille-tampere.html", s="Puutyöpaja lapsille", area="Tampere", svc="Lasten puutyöpaja",
  t="Puutyöpaja lapsille Tampereella – oma työ kotiin · Karlo Workshop",
  home="workshop.html", alts={"fi": "puutyopaja-lapsille-tampere.html", "ru": "masterskaya-dlya-detey-tampere.html"}, course="Karlo Workshop – puutyöpaja lapsille", d="Lasten puutyöpaja Tampereen keskustassa: 2 tunnin aikana lapsi kokoaa oman työn vanerista ja vie sen kotiin. Aiempaa kokemusta ei tarvita. Keskustori 4.",
  body=lambda: hero("Karlo Workshop · Tampere", "Puutyöpaja <em>lapsille</em>", "Lapset tekevät puisia esineitä omin käsin ja lähtevät kotiin itse tekemänsä työn kanssa. Tunnit pidetään Tampereen keskustassa, Keskustori 4:ssä.",
     "assets/img/workshop-800.webp", "Lasten puutyöpajan osia ja työkaluja: linnunpönttö, vasara, viivain ja vanerilevyjä", 800, 800, ("Aikataulu ja ilmoittautuminen", "workshop.html?lang=fi"))
   + faq("Tunnin aikana", "Pienet kädet, <em>oikeaa puuta</em>", [("Uusi työ joka kerta", "Valaisin, laatikko, polkupyörä, pieni talo: ensimmäisen tason työt tehdään ohjelman mukaan yksi kerrallaan."), ("Kaksi tuntia", "Tunti kestää 2 tuntia. Työ valmistuu saman kerran aikana."), ("Ilman aiempaa kokemusta", "Aloitamme tutustumalla puutyöhön."), ("Medaljonki ja tähdet", "Jokainen lapsi saa puisen medaljongin, johon tulee jokaisesta tunnista kultainen tähti."),
     ("Oma malli tietokoneella", 'Lapsi voi suunnitella auton, moottoripyörän, lentokoneen tai talon itse 3D:nä. <a href="studio.html?lang=fi">Tutustu omaan työpajaan</a>.')])
   + '<section class="sec wb"><div class="wrap"><div class="kick rv">3D-mallit</div><h2 class="h2" data-split>Näitä lapset <em>suunnittelevat itse</em></h2><div class="lf-grid">' + "".join(f'<a class="lf-it" href="studio.html?lang=fi#make={k}"><img src="assets/img/kits/{k}.webp" width="900" height="675" loading="lazy" decoding="async" alt="{n} vanerista, lapsen itse suunnittelema malli"><b>{n}</b><span>{x}</span></a>\n' for k, n, x in [("car", "Puuauto", "Paloauto, bussi, jeeppi ja muita malleja."), ("moto", "Moottoripyörä", "Ohjaustanko, seisontatuki ja pyörät liikkuvat."), ("plane", "Lentokone", "Siivet rungon läpi ja pyörivä potkuri."), ("house", "Pieni talo", "Kymmenen tyyliä ja sormiliitokset.")]) + '</div></div></section>\n'
   + faq("Usein kysyttyä", "Vanhemmille <em>lyhyesti</em>", [("Minkä ikäisille tunnit ovat?", "Lapsille. Tarkista tarkka ikä ilmoittautuessasi."), ("Kuinka kauan työpaja kestää?", "2 tuntia."), ("Tarvitaanko kokemusta?", "Ei. Aloitamme tutustumalla puutyöhön."), ("Paljonko osallistuminen maksaa?", "Kysy hintaa ilmoittautuessasi."), ("Missä tunnit pidetään?", "Studiollamme osoitteessa Keskustori 4, Tampere."), ("Miten ilmoittaudun?", f'Katso ajat <a href="workshop.html?lang=fi">aikataulusta</a> tai kirjoita <a href="{WA}" target="_blank" rel="noopener">WhatsAppissa</a>.')], id=' id="kysymykset"')),
 dict(f="kyltit-ja-logot.html", s="Kyltit ja logot yrityksille", area="FI", svc="Puiset kyltit ja logot",
  t="Puiset kyltit ja logot yrityksille – laserleikkaus · Karlo_design",
  d="Puinen yrityskyltti, vanerilogo seinälle, ovikyltti, menuteline tai nimikyltti: laserleikkaus ja kaiverrus omalla logolla. Karlo_design, Tampere.",
  body=lambda: hero("Karlo Production · Yrityksille", "Kyltit ja logot <em>puusta</em>", "Vastaanottoon, kahvilaan, kauppaan ja toimistoon: leikkaamme ja kaiverramme yrityksen logon ja tekstit koivuvaneriin.",
     "assets/img/catalog/2026-12-21-company-1.webp", "Puinen yrityskyltti kaiverretulla logolla toimiston seinällä", IT["2026-12-21-company-1"].get("w", 640), IT["2026-12-21-company-1"].get("h", 800), ("Katso kyltit", "#biz-signs"))
   + grid("Kyltit", "Kyltit <em>ja opasteet</em>", pick("biz/signs"), id=' id="biz-signs"') + grid("Kahvila ja kauppa", "Telineet <em>pöydälle ja tiskille</em>", pick("biz/cafe"), cls="wb") + grid("Toimisto", "Vastaanotto <em>ja työpiste</em>", pick("biz/office")) + grid("Yrityslahjat", "Lahjat <em>omalla logolla</em>", pick("biz/cgift"), cls="wb")
   + faq("Usein kysyttyä", "Kyltti <em>yritykselle</em>", [("Millainen logo sopii laserille?", "Paras on vektoritiedosto (SVG, PDF tai DXF). Tarkasta kuvasta voimme piirtää leikkausviivat."), ("Leikkaus vai kaiverrus?", 'Leikatut kirjaimet nousevat pinnasta irti, <a href="laserkaiverrus-tampere.html">kaiverrus</a> tummentaa pinnan. Molemmat voi yhdistää samaan kylttiin.'), ("Voiko tilata pienen sarjan?", "Voi pyytää yhden koekappaleen ja sen jälkeen sarjan samoilla mitoilla, esimerkiksi pöytänumerot tai nimikyltit."), TEST], id=' id="kysymykset"')),
 dict(f="puiset-rakennussarjat.html", s="Puiset rakennussarjat", area="FI", svc="Puiset rakennussarjat",
  t="Puiset rakennussarjat ja 3D-palapelit lapsille · Karlo_design",
  d="Puinen rakennussarja vanerista: auto, lentokone, dinosaurus, juna, nukkekoti ja Suomen karttapalapeli. Laserleikatut osat liittyvät toisiinsa. Karlo_design.",
  body=lambda: hero("Lapsille · Karlo_design", "Puiset <em>rakennussarjat</em>", "Laserleikatut vaneriosat liittyvät toisiinsa: auto, lentokone, dinosaurus tai nukkekoti syntyy omin käsin. Osan malleista voi suunnitella itse 3D:nä.",
     "assets/img/catalog/k-3-02.webp", "Puinen lentokone, rakennussarja laserleikatusta vanerista", IT["k-3-02"].get("w", 640), IT["k-3-02"].get("h", 800), ("Suunnittele oma malli", "studio.html?lang=fi"))
   + grid("Lelut", "Lelut <em>ja rakennussarjat</em>", pick("kids/toys")) + grid("Oppiminen", "Palapelit <em>ja oppiminen</em>", pick("kids/learn", "kids/games"), cls="wb")
   + faq("Usein kysyttyä", "Rakennussarja <em>puusta</em>", [("Mistä osat tehdään?", "Vaaleasta koivuvanerista, tavallisesti 3 mm:n levystä."), ("Miten osat pysyvät yhdessä?", "Osissa on kielekkeet ja lovet, jotka painetaan toisiinsa."), ("Voiko lapsi suunnitella mallin itse?", 'Kyllä. <a href="studio.html?lang=fi">Omassa työpajassa</a> valitaan malli, koko ja nimi, ja tulos näkyy heti 3D:nä.'), ("Voiko mallin koota ohjatusti?", '<a href="puutyopaja-lapsille-tampere.html">Lasten puutyöpajassa</a> Tampereella työ kootaan yhdessä.'), TEST], id=' id="kysymykset"')),
 dict(f="puutuotteet.html", s="Puutuotteet", area="FI", svc="Laserleikatut puutuotteet",
  t="Puutuotteet vanerista – yli 150 laserleikattua mallia · Karlo_design",
  d="Yli 150 laserleikattua puutuotetta: rasiat, valaisimet, järjestelijät, lelut, joulukoristeet, lahjat nimellä ja kyltit yrityksille. Karlo_design, Tampere.",
  body=lambda: hero("Karlo Production", "Puutuotteet <em>vanerista</em>", "Rasiat, valaisimet, järjestelijät, lelut, joulukoristeet, lahjat ja kyltit. Mallit leikataan laserilla koivuvanerista, ja moneen voi kaivertaa nimen tai logon.",
     "assets/img/catalog/k-6-01.webp", "Puinen rasia, jonka kanteen on kaiverrettu lumihiutale", IT["k-6-01"].get("w", 640), IT["k-6-01"].get("h", 480), ("Selaa kuvastoa", "#home"))
   + f'<section class="sec"><div class="wrap"><p class="lead lf-nav">{NAV}</p></div></section>\n' + cat() + faq("Usein kysyttyä", "Puutuotteista <em>lyhyesti</em>", [("Saako tuotteen omalla nimellä?", 'Moneen malliin voi kaivertaa nimen, päivämäärän tai logon. Ideoita on sivulla <a href="personoidut-lahjat.html">personoidut lahjat</a>.'), ("Saako tuotteen omilla mitoilla?", 'Rasian mitat voit valita itse <a href="box.html?lang=fi">suunnittelussa</a>. Muista malleista voi kysyä WhatsAppissa.'), TEST], id=' id="kysymykset"')),
]
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import gifts
P += gifts.pages(hero, grid, faq, steps, pick, IT, TEST)
import more; P += more.pages(hero, grid, faq, steps, pick, IT, TEST)
LN = {p["f"]: p.get("lang", "fi") for p in P}
OLD = [("laserleikkaus-tampere.html", "Laserleikkaus Tampere"), ("laserkaiverrus-tampere.html", "Laserkaiverrus Tampere"), ("personoidut-lahjat.html", "Personoidut lahjat")]
ALL = OLD + [(p["f"], p["s"]) for p in P]
# in the footer stand only pages about the same thing (at most ten): a wall of twenty links helps nobody
LASER = "laserleikkaus-tampere laserkaiverrus-tampere laserleikkaus-suomi kyltit-ja-logot yrityslahjat-logolla puutuotteet"; MAKE = "avaimenpera-nimella puurasia-omilla-mitoilla puiset-rakennussarjat"
GIFT = "lahjaideat personoidut-lahjat lahja-miehelle lahja-naiselle lahja-lapselle haalahja-puusta valmistujaislahja"; KIDS = "puutyopaja-lapsille-tampere elokuvakurssi-lapsille-tampere masterskaya-dlya-detey-tampere puiset-rakennussarjat lahja-lapselle"; TONGUES = "podarki gift-ideas podarunky"
NEAR = {"index": "puutyopaja-lapsille-tampere elokuvakurssi-lapsille-tampere masterskaya-dlya-detey-tampere laserleikkaus-tampere laserkaiverrus-tampere puutuotteet lahjaideat " + TONGUES,
  "production": LASER + " personoidut-lahjat " + TONGUES, "workshop": KIDS, "medialab": KIDS, "constructor": "avaimenpera-nimella yrityslahjat-logolla " + GIFT, "box": "puurasia-omilla-mitoilla haalahja-puusta lahja-naiselle personoidut-lahjat laserleikkaus-suomi puutuotteet",
  "creator": MAKE + " laserleikkaus-suomi personoidut-lahjat lahjaideat", "keyholder": MAKE + " laserleikkaus-suomi personoidut-lahjat lahjaideat"}
for g, more_ in [(LASER, MAKE + " personoidut-lahjat"), (GIFT, MAKE), (TONGUES, TONGUES + " masterskaya-dlya-detey-tampere puutyopaja-lapsille-tampere lahjaideat"), (KIDS, "lahjaideat"), (MAKE, "laserleikkaus-suomi personoidut-lahjat lahjaideat haalahja-puusta")]:
    for x in g.split(): NEAR.setdefault(x, g + " " + more_)
links = lambda me: '<!--fi-links-->' + "".join(f'<a href="{f}" lang="{LN.get(f, "fi")}" hreflang="{LN.get(f, "fi")}">{s}</a>' for f, s in ALL if f != me and f[:-5] in NEAR[me[:-5]].split()) + '<!--/fi-links-->'
def put(s, me):
    """the block of Finnish links in a footer (replaces the old single links)"""
    s = re.sub(r'<!--fi-links-->.*?<!--/fi-links-->', '', s, flags=re.S); i = s.index('<nav aria-label="Footer">'); j = s.index("</nav>", i); nav = s[i:j]
    for f, _ in ALL: nav = re.sub(rf'<a href="{re.escape(f)}"[^>]*>.*?</a>', "", nav)
    return s[:i] + nav.rstrip() + links(me) + "\n      " + s[j:]
strip = lambda x: re.sub(r"<[^>]+>", "", x)
def tongue(s, p):
    """the language of a gift guide: <html lang>, og:locale, hreflang, and the language buttons lead to the same guide in another language"""
    L = p.get("lang", "fi"); G = gifts.GUIDE
    s = s.replace('<html lang="fi"', f'<html lang="{L}"', 1).replace('content="fi_FI"', 'content="%s"' % {"fi": "fi_FI", "ru": "ru_RU", "en": "en_GB", "uk": "uk_UA"}[L])
    if p.get("group"): s = s.replace('<meta name="theme-color"', "".join(f'<link rel="alternate" hreflang="{l}" href="{B}{f}">\n' for l, f in list(G.items()) + [("x-default", G["en"])]) + '<meta name="theme-color"', 1)
    if p.get("alts"): s = s.replace('<meta name="theme-color"', "".join(f'<link rel="alternate" hreflang="{l}" href="{B}{f}">\n' for l, f in p["alts"].items()) + '<meta name="theme-color"', 1)
    if p.get("home"):   # the language buttons lead to the page of the same thing
        to = lambda l: (p.get("alts") or {}).get(l) or f'{p["home"]}?lang={l}'
        b = "".join(f'<a class="on" href="{p["f"]}" lang="{l}" aria-current="page">{n}</a>' if l == L else f'<a href="{to(l)}" lang="{l}" hreflang="{l}">{n}</a>' for l, n in [("en", "EN"), ("fi", "FI"), ("ru", "RU"), ("uk", "UA")])
        s = re.sub(r'(<div class="langs"[^>]*>\s*).*?(\s*</div>)', lambda m: m[1] + b + m[2], s, flags=re.S)
    if p.get("group") or p["f"] in GF:
        b = "".join(f'<a class="on" href="{p["f"]}" lang="{l}" aria-current="page">{n}</a>' if l == L else f'<a href="{G[l]}" lang="{l}" hreflang="{l}">{n}</a>' for l, n in [("en", "EN"), ("fi", "FI"), ("ru", "RU"), ("uk", "UA")])
        s = re.sub(r'(<div class="langs"[^>]*>\s*).*?(\s*</div>)', lambda m: m[1] + b + m[2], s, flags=re.S)
    return s
GF = ["lahja-miehelle.html", "lahja-naiselle.html", "lahja-lapselle.html", "yrityslahjat-logolla.html"]
PROV = {"@type": "LocalBusiness", "@id": B + "#studio", "name": "Karlo_design", "url": B, "image": B + "og-image.jpg", "telephone": "+358415778406", "address": {"@type": "PostalAddress", "streetAddress": "Keskustori 4", "postalCode": "33100", "addressLocality": "Tampere", "addressCountry": "FI"}, "sameAs": ["https://www.instagram.com/karlo_design/"]}
def ld_of(p, body, qs):
    """what the page is, where it stands, and the questions that are really on it. No Product data: without a price or a review Google calls it an error"""
    L = p.get("lang", "fi"); g = [
      {"@type": "Service", "name": p["svc"], "serviceType": p["svc"], "url": B + p["f"], "image": B + re.search(r'<img src="([^"]+)"', body)[1], "description": p["d"], "areaServed": {"@type": "Country", "name": "Finland"} if p["area"] == "FI" else {"@type": "City", "name": p["area"]}, "provider": PROV},
      {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Karlo_design", "item": B}, {"@type": "ListItem", "position": 2, "name": p["s"], "item": B + p["f"]}]},
      {"@type": "FAQPage", "inLanguage": L, "mainEntity": [{"@type": "Question", "name": strip(a), "acceptedAnswer": {"@type": "Answer", "text": strip(b)}} for a, b in qs]}]
    if p.get("course"): g.insert(1, {"@type": "Course", "name": p["course"], "description": p["d"], "url": B + p["f"], "provider": {"@id": B + "#studio"}})
    return {"@context": "https://schema.org", "@graph": g}
def ldput(s, ld): return re.sub(r'(<script type="application/ld\+json">\n?).*?(\n?</script>)', lambda m: m[1] + json.dumps(ld, ensure_ascii=False) + m[2], s, count=1, flags=re.S)
def share(s, f):
    """the page's own preview picture (tools/seo/share.cjs draws it)"""
    i = "assets/img/share/" + f.replace(".html", ".jpg")
    if not os.path.exists(i): print("no share picture yet, run node tools/seo/share.cjs:", f); return s
    return re.sub(r'(property="og:image" content=")[^"]*', lambda m: m[1] + B + i, s)
QS = lambda body: re.findall(r"<dt>(.*?)</dt><dd>(.*?)</dd>", body[body.index('id="kysymykset"'):], re.S)
for p in P:
    s = T; body = p["body"](); od = re.search(r'name="description" content="([^"]*)"', T)[1]; ot = re.search(r"<title>(.*?)</title>", T)[1]
    qs = QS(body)
    s = ldput(s, ld_of(p, body, qs))
    a, b = s.index('<main id="main">') + len('<main id="main">\n'), s.index('<section class="sec" id="contact">'); note = f'<section class="sec"><div class="wrap"><p class="lead">{gifts.NOTE[p.get("lang", "fi")]}</p></div></section>\n' if p["f"] in GF or p.get("group") or p.get("note") else ""; s = s[:a] + body + note + s[b:]
    s = s.replace(ot, p["t"]).replace(od, p["d"])
    h, f = s.split("<main", 1); h = h.replace(SRC, p["f"]); s = tongue(h + "<main" + f, p)
    s = re.sub(r"laser-fi\.css\?v=\w+", "laser-fi.css?v=3", s); s = re.sub(r"laser-fi\.js\?v=\w+", "laser-fi.js?v=2", s)
    open(p["f"], "w", encoding="utf8").write(share(put(s, p["f"]), p["f"]))
SVC = {"laserleikkaus-tampere.html": "Laserleikkaus", "laserkaiverrus-tampere.html": "Laserkaiverrus", "personoidut-lahjat.html": "Personoidut lahjat puusta"}
for f, n in OLD:   # the three pages written by hand: only their data, preview picture and the answer about the opening
    s = open(f, encoding="utf8").read(); s = re.sub(r"<dt>Voinko jo tilata\?</dt><dd>.*?</dd>", lambda m: f"<dt>{TEST[0]}</dt><dd>{TEST[1]}</dd>", s); m = s[s.index("<main"):s.index("</main>")]
    s = ldput(s, ld_of(dict(f=f, s=n, svc=SVC[f], area="Tampere", d=re.search(r'name="description" content="([^"]*)"', s)[1]), m, QS(m)))
    open(f, "w", encoding="utf8").write(share(s, f))
for f in ["index.html", "production.html", "constructor.html", "workshop.html", "box.html", "creator.html", "medialab.html", "keyholder.html"] + [x for x, _ in OLD]:
    s = open(f, encoding="utf8").read()
    if '<nav aria-label="Footer">' in s: open(f, "w", encoding="utf8").write(put(s, f))
    else: print("no footer nav:", f)
# sitemap with dates and pictures
main = ["", "production.html", "creator.html", "constructor.html", "box.html", "keyholder.html", "workshop.html", "studio.html", "app.html", "medialab.html", "about.html", "game.html", "game-laser.html", "game-pack.html", "game-catch.html", "privacy.html"]
out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
for f in main + [x for x, _ in ALL]:
    n = f or "index.html"; dirty = subprocess.run(["git", "status", "--porcelain", n], capture_output=True, text=True).stdout
    d = datetime.date.today().isoformat() if dirty else subprocess.run(["git", "log", "-1", "--format=%cs", "--", n], capture_output=True, text=True).stdout.strip()
    s = open(n, encoding="utf8").read(); im = []
    if any(f == x for x, _ in ALL) or f == "production.html": im = list(dict.fromkeys(re.sub(r"-(600|640|800)\.webp", ".webp", x) if f == "production.html" else re.sub(r"(catalog/.*?)-s\.webp", r"\1.webp", x) for x in re.findall(r'<img src="(assets/[^"?]+)', s)))
    out.append(f"  <url><loc>{B}{f}</loc><lastmod>{d}</lastmod>" + "".join(f"<image:image><image:loc>{B}{x}</image:loc></image:image>" for x in im) + "</url>")
open("sitemap.xml", "w", encoding="utf8").write("\n".join(out + ["</urlset>\n"]))
for p in P: print(p["f"], "title", len(p["t"]), "desc", len(p["d"]))
