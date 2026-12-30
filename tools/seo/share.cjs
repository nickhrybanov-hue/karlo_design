/* Preview pictures 1200x630 for links sent in WhatsApp, Telegram, Facebook (og:image). Drawn by the browser from our own photos and fonts.
   node tools/seo/share.cjs          only what is missing      node tools/seo/share.cjs all | <name> …   again
   Pages: assets/img/share/<page>.jpg (texts below). Catalogue: p/og/<no>.jpg, without words, so one picture suits every language.
   No people's faces here: these pictures travel far. After it: python3 tools/seo/pages.py, tools/seo/heads.py, tools/catalog/numbers.py */
const {chromium} = require("playwright"), {spawn} = require("child_process"), fs = require("fs"), path = require("path"), R = path.join(__dirname, "../.."), PORT = 8898;
const C = i => "assets/img/catalog/" + i + ".webp", K = i => "assets/img/kits/" + i + ".webp", A = i => "assets/img/" + i + ".webp";
/* page: [small line, title, line under it, picture, place of the picture] */
const PAGES = {
  production:["Karlo Production", "Laser cutting <em>& engraving</em>", "Wooden gifts, signs and pieces to order", C("2026-12-19-home-1")],
  workshop:["Karlo Workshop", "Woodworking <em>for children</em>", "2 hours · every child takes the piece home", A("workshop")],
  medialab:["Karlo Media Lab", "Imagine. Create. <em>Film.</em>", "Film classes for children", A("medialab")],
  about:["About the studio", "Karlo, <em>from the heart</em>", "Wood · Media · Education", A("laser"), "60% 50%"],
  creator:["I’m a creator", "Design it <em>yourself</em>", "Keychain, box or key holder, right in the browser", A("cr-box")],
  constructor:["Keychain builder", "Your own <em>keychain</em>", "Shape, text, font: you see it at once", C("k-9-01")],
  box:["Box builder", "Your own <em>box</em>", "Any size, lid or drawers, in 3D", A("cr-box")],
  keyholder:["Key holder builder", "Your own <em>key holder</em>", "Theme, hooks and a name", C("2026-12-13-b")],
  studio:["Karlo Workshop", "My <em>workshop</em>", "3D models children design and build", K("car")],
  app:["Free · no app store", "Karlo <em>on your phone</em>", "Cabinet, 3D models, classes and games", K("plane")],
  game:["Play", "Snake <em>for three</em>", "Three players, three phones", K("dino")],
  "game-laser":["Play", "Laser <em>cut</em>", "A free one-minute game", A("laser"), "60% 50%"],
  "game-pack":["Play", "Plywood <em>packing</em>", "A free puzzle", A("about")],
  "game-catch":["Play", "Catch <em>the parts</em>", "A free one-minute game", A("cr-box-open")],
  "laserleikkaus-tampere":["Karlo Production", "Laserleikkaus <em>Tampereella</em>", "Koivuvaneri, omasta tiedostosta tai ideasta", A("laser"), "60% 50%"],
  "laserkaiverrus-tampere":["Karlo Production", "Laserkaiverrus <em>Tampereella</em>", "Nimet, logot ja lahjat puuhun", A("production")],
  "personoidut-lahjat":["Karlo Production", "Personoidut <em>lahjat</em>", "Nimi, päivämäärä tai oma lause", C("2026-12-19-home-1")],
  "laserleikkaus-suomi":["Koko Suomi", "Laserleikkaus <em>netissä</em>", "Suunnittele itse tai lähetä tiedosto", C("k-6-01")],
  "puutyopaja-lapsille-tampere":["Karlo Workshop", "Puutyöpaja <em>lapsille</em>", "2 tuntia · oma työ kotiin", A("workshop")],
  "masterskaya-dlya-detey-tampere":["Karlo Workshop", "Мастерская <em>для детей</em>", "2 часа · своё изделие домой", A("workshop")],
  "elokuvakurssi-lapsille-tampere":["Karlo Media Lab", "Elokuvakurssi <em>lapsille</em>", "Ideasta ensi-iltaan", A("medialab")],
  "kyltit-ja-logot":["Yrityksille", "Kyltit ja logot <em>puusta</em>", "Vastaanottoon, kahvilaan ja oveen", C("2026-12-17-company-1")],
  "puiset-rakennussarjat":["Lapsille", "Puiset <em>rakennussarjat</em>", "Autoja, lentokoneita, palapelejä", K("car")],
  puutuotteet:["Kuvasto", "Puutuotteet <em>vanerista</em>", "Rasiat, valaisimet, lelut, kyltit", C("2026-12-17-home-1")],
  lahjaideat:["Lahjaideat", "Tehty juuri <em>hänelle</em>", "Puinen lahja, jossa on nimi", C("2026-12-19-home-1")],
  podarki:["Идеи подарков", "Подарок для <em>одного человека</em>", "Имя, дата или своя фраза на дереве", C("2026-12-19-home-1")],
  podarunky:["Ідеї подарунків", "Подарунок для <em>однієї людини</em>", "Ім’я, дата або власна фраза на дереві", C("2026-12-19-home-1")],
  "gift-ideas":["Gift ideas", "Made for <em>one person</em>", "A name, a date or your own line in wood", C("2026-12-19-home-1")],
  "lahja-miehelle":["Lahjaideat", "Lahja <em>miehelle</em>", "Esine, jossa on hänen nimensä", C("2026-12-17-home-2")],
  "lahja-naiselle":["Lahjaideat", "Lahja <em>naiselle</em>", "Rasia, kehys tai valo omalla nimellä", C("2026-12-19-home-3")],
  "lahja-lapselle":["Lahjaideat", "Lahja <em>lapselle</em>", "Koottavaa, pohdittavaa, omalla nimellä", K("plane")],
  "yrityslahjat-logolla":["Yrityksille", "Yrityslahjat <em>omalla logolla</em>", "Koivuvaneria, kaiverruksella", C("2026-12-19-company-2")],
  "avaimenpera-nimella":["Suunnittele itse", "Avaimenperä <em>nimellä</em>", "10 muotoa, oma teksti", C("k-9-01")],
  "puurasia-omilla-mitoilla":["Suunnittele itse", "Puurasia <em>omilla mitoilla</em>", "Millin tarkkuudella, 3D-mallina", A("cr-box")],
  "haalahja-puusta":["Lahjaideat", "Häälahja <em>puusta</em>", "Kaksi nimeä ja yksi päivä", C("2026-12-19-home-4")],
  valmistujaislahja:["Lahjaideat", "Valmistujaislahja <em>nimellä</em>", "Nimi ja vuosi, jotka jäävät", C("2026-12-17-home-1")],
};
const CSS = `*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#0c0a08;color:#f6efe4;font-family:Manrope;position:relative}
.p{position:absolute;right:0;top:0;width:690px;height:630px;background-size:cover}.p::after{content:"";position:absolute;inset:0 0 0 -2px;background:linear-gradient(90deg,#0c0a08 0,rgba(12,10,8,.93) 9%,rgba(12,10,8,.72) 19%,rgba(12,10,8,.4) 30%,rgba(12,10,8,.14) 42%,rgba(12,10,8,0) 54%)}
.t{position:absolute;left:72px;top:0;bottom:0;width:520px;display:flex;flex-direction:column;justify-content:center}.k{font-size:23px;letter-spacing:.14em;text-transform:uppercase;color:#d9a441;font-weight:600}
h1{font:400 80px/1 "Cormorant Garamond";margin:22px 0 26px;text-wrap:balance}h1 em{color:#e9c27a}.d{font-size:27px;line-height:1.4;color:#d8cfc2;max-width:440px}
.w{margin-top:46px;display:flex;align-items:center;gap:18px;font-size:22px;color:#f6efe4;font-weight:600}.w i{width:56px;height:2px;background:#d9a441}
.b{position:absolute;inset:-60px;background-size:cover;background-position:center;filter:blur(38px) brightness(.42)}.s{position:absolute;right:56px;top:35px;height:560px;border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.55)}
.o{position:absolute;left:72px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center}.o b{font:400 92px/.96 "Cormorant Garamond"}.o span{font-size:26px;color:#e9c27a;font-weight:600;margin-top:28px}.o small{font-size:22px;margin-top:10px;color:#e6ddd0}`;
const wrap = b => `<!DOCTYPE html><meta charset="utf-8"><base href="http://localhost:${PORT}/"><link rel="stylesheet" href="assets/css/fonts.css"><style>${CSS}</style>${b}`;
(async () => {
  const arg = process.argv.slice(2), want = (n, f) => arg.includes("all") || arg.includes(n) || !arg.length && !fs.existsSync(f);
  const jobs = Object.entries(PAGES).map(([n, [k, h, d, i, at]]) => [n, `${R}/assets/img/share/${n}.jpg`, `<div class="p" style="background-image:url(${i});background-position:${at || "50% 50%"}"></div><div class="t"><div class="k">${k}</div><h1>${h}</h1><div class="d">${d}</div><div class="w"><i></i>Karlo_design · Tampere</div></div>`, 82]);
  for(const x of JSON.parse(fs.readFileSync(R + "/assets/data/catalog.json", "utf8")).items) if(fs.existsSync(R + "/" + C(x.id))) jobs.push([String(x.no).padStart(3, "0"), `${R}/p/og/${String(x.no).padStart(3, "0")}.jpg`, `<div class="b" style="background-image:url(${C(x.id)})"></div><img class="s" src="${C(x.id)}"><div class="o"><b>Karlo<br>_design</b><span>№ ${String(x.no).padStart(3, "0")}</span><small>Tampere · Finland</small></div>`, 72]);
  fs.mkdirSync(R + "/assets/img/share", {recursive:true}); fs.mkdirSync(R + "/p/og", {recursive:true});
  const todo = jobs.filter(j => want(j[0], j[1])), sv = spawn("python3", ["-m", "http.server", String(PORT), "-d", R], {stdio:"ignore"}); await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch(), p = await b.newPage({viewport:{width:1200, height:630}}); let kb = 0; await p.goto(`http://localhost:${PORT}/robots.txt`);
  for(const [n, f, body, quality] of todo){ await p.setContent(wrap(body), {waitUntil:"load"}); await p.evaluate(() => document.fonts.ready);
    if(await p.evaluate(() => { const t = document.querySelector(".t"), h = document.querySelector("h1"); return !!t && (h.scrollWidth > 521 || t.scrollHeight > 631); })) console.log("too long:", n);
    await p.screenshot({path:f, type:"jpeg", quality}); kb += fs.statSync(f).size / 1024; }
  await b.close(); sv.kill(); console.log(todo.length, "pictures,", Math.round(kb), "KB");
})();
