/* Karlo_design — «what does the person want to make?»: a request in any of the 4 languages → a product family + features.
   Data-driven: FAM (families: words in ru/uk/en/fi + where they are built), OBJ («for what»: tea, phone, spices…, with the
   features they bring), MOD (modifiers: drawers, lid, compartments, gift, small/big, numbers…). Matching is tolerant:
   case, ё/і/ї, word endings (stems), Finnish compounds (teelaatikko = tee + laatikko), 1–2 typos.
   Words the tables do not know can still name a silhouette (KDSil, design-gen.js: 580 shapes with CLDR names in 4 languages):
   «жираф» → the figure family with 🦒. Add a family: one line in FAM (+ a maker in design-variants.js / design-gen.js).
   KDI.parse(q) → Promise<{fam, kind, obj, f:{…}, sil:[…], conf, toks, rest}> or {fam:null, near:[fam ids]}. */
(() => {
"use strict";
const LANGS = ["ru", "uk", "en", "fi"];
/* ---------- tables ---------- */
/* go: "box" = box.html (KDBox), "kit" = a studio kit (STM.KINDS[kind]), "gen" = a generated kit (design-gen.js) */
const FAM = [
  {id:"box", go:"box", w:"коробка коробочка коробок шкатулка шкатулочка ящик ящичек короб бокс футляр контейнер сундук сундучок упаковка | коробка коробочка скринька скриньочка шкатулка ящик ящичок футляр скриня | box boxes casket case container chest trunk crate | laatikko laatikot rasia rasiat lipas arkku kotelo purkki"},
  {id:"chest", go:"box", w:"комод комодик ящики выдвижные тумбочка картотека | комод комодик шухляди шухляда тумбочка | drawers dresser cabinet | lipasto laatikosto vetolaatikko vetolaatikot"},
  {id:"caddy", go:"gen", kind:"caddy", w:"органайзер органайзеры стакан стаканчик карандашница лоток | органайзер органайзери стакан стаканчик олівечниця лоток | organizer organiser caddy tidy holder-box tray-organizer desk | järjestäjä järjestelijä säilytin kynäteline lokerikko"},
  {id:"stand", go:"gen", kind:"stand", w:"подставка подставочка держатель стойка подпорка мольберт | підставка підставочка тримач стійка мольберт | stand holder rest easel dock cradle | teline jalusta pidike tuki"},
  {id:"shelf", go:"gen", kind:"shelf", w:"полка полочка стеллаж этажерка книжная | полиця поличка стелаж етажерка | shelf shelves rack bookcase bookshelf | hylly hyllykkö teline-hylly kirjahylly maustehylly"},
  {id:"feeder", go:"gen", kind:"feeder", w:"кормушка кормушки скворечник скворечня птичий | годівниця годівничка шпаківня | feeder birdfeeder birdhouse nestbox | lintulauta ruokinta-automaatti linnunpönttö pönttö"},
  {id:"tray", go:"gen", kind:"tray", w:"тарелка тарелочка поднос подносик блюдо блюдце подстаканник подставка-под-кружку миска мисочка менажница | тарілка тарілочка піднос блюдо блюдце підстаканник миска мисочка | plate tray dish saucer coaster bowl platter | lautanen tarjotin vati lasinalunen kulho aluslautanen"},
  {id:"figure", go:"gen", kind:"figure", w:"фигура фигурка статуэтка сувенир игрушка декор украшение | фігура фігурка статуетка сувенір іграшка декор прикраса | figure figurine statue toy ornament decoration sculpture | hahmo figuuri patsas lelu koriste"},
  {id:"house", go:"kit", kind:"house", w:"дом домик домишко дома хата избушка | будинок будиночок хата хатинка дім | house houses home cottage cabin | talo talot mökki koti"},
  {id:"car", go:"kit", kind:"car", w:"машина машинка машинки авто автомобиль тачка грузовик автобус трактор такси пожарная | машина автомобіль автівка вантажівка автобус трактор таксі | car cars auto automobile vehicle truck bus tractor taxi | auto autot henkilöauto pikkuauto bussi traktori taksi"},
  {id:"moto", go:"kit", kind:"moto", w:"мотоцикл мото байк мотик мопед скутер | мотоцикл мопед скутер | motorcycle motorbike moto scooter | moottoripyörä mopo skootteri prätkä"},
  {id:"bike", go:"kit", kind:"bike", w:"велосипед велик беговел | велосипед велік біговел | bicycle bike cycle | polkupyörä pyörä fillari potkupyörä"},
  {id:"plane", go:"kit", kind:"plane", w:"самолёт самолет самолётик самолетик вертолёт вертолет лайнер | літак літачок гелікоптер вертоліт | plane airplane aeroplane aircraft helicopter jet | lentokone lentsikka helikopteri"},
  {id:"dino", go:"kit", kind:"dino", w:"динозавр динозаврик дино тираннозавр тирекс ящер | динозавр діно ящір | dinosaur dino trex | dinosaurus dino"},
  {id:"tree", go:"kit", kind:"tree", w:"ёлка елка ёлочка елочка новогодняя рождественская | ялинка ялиночка новорічна | christmas-tree xmas-tree fir | joulukuusi kuusi"},
  {id:"keyholder", go:"kit", kind:"keyholder", w:"ключница ключницу ключницы вешалка-для-ключей ключник крючки-для-ключей | ключниця ключницю вішалка-для-ключів | key-holder keyholder key-rack key-hook keyrack | avainteline avainnaulakko avainkoukku"},
  {id:"frame", go:"kit", kind:"frame", w:"рамка рамку рамочка рамочку фоторамка фоторамку | рамка рамку рамочка фоторамка | frame photo-frame picture-frame photoframe | kehys kehykset valokuvakehys taulunkehys"},
  {id:"stadium", go:"kit", kind:"stadium", w:"стадион стадионы стадиона арена арены колизей трибуна трибуны футбол | стадіон стадіони арена колізей трибуни | stadium stadiums arena colosseum football soccer | stadion stadionit areena jalkapallo katsomo | уэмбли вембли вемблі маракана альянц вестфаленштадион колізей wembley maracana allianz westfalenstadion"},
  {id:"loco", go:"kit", kind:"loco", w:"паровоз паровозы паровоза паровозик паровозики поезд поезда поездов локомотив локомотивы | паротяг паротяги паротяга потяг потяги потяга локомотив | steam-engine locomotive locomotives train trains steam-train | höyryveturi höyryveturit juna junat junan veturi veturit höyryjuna"},
  {id:"flyer", go:"kit", kind:"flyer", w:"летающая летающую машущие машет махолёт махолет орнитоптер крылья аэроплан | літальна літальну махоліт орнітоптер крила аероплан | ornithopter flapping flying-machine wings | ornitopteri räpyttävä räpyttää siivet lentolaite"},
  {id:"beat", go:"kit", kind:"beat", w:"барабан барабаны барабана барабан-автомат шарманка шарманку ксилофон музыкальный музыкальная музыкальную мелодия мелодию молоточки | барабани катеринка катеринку музичний музична музичну мелодія мелодію | drum drums drummer barrel-organ xylophone melody musical glockenspiel | rumpu rummut rumpuautomaatti posetiivi ksylofoni soittorasia sävelmä"},
  {id:"vinci", go:"kit", kind:"vinci", w:"тележка тележки тележку тележек леонардо винчи самоходка самоходная повозка повозки | візок візки візка возик леонардо вінчі самохідка самохідний | cart carts leonardo vinci self-propelled | vaunu vaunut vaunun kärry kärryt leonardo leonardon"},
  {id:"cryptex", go:"kit", kind:"cryptex", strict:true, w:"криптекс криптексы криптекса сейф сейфы сейфик тайник тайники тайничок шифр шифры шифром кодовый кодовая секрет секретный секретная секретом | криптекс криптекси сейф схованка схованку тайник шифр кодовий кодова секрет секретний таємний таємниця | cryptex cryptexes cipher safe vault secret secrets code combination | kryptex kryptexit cryptex salakirjoitus salalokero salainen salaisuus kassakaappi koodilukko numerolukko koodi"},
  {id:"track", go:"kit", kind:"track", w:"гусеница гусеницы гусеницу гусеничный трак траки | гусениця гусениці гусеницю | track tracks caterpillar treads | telaketju telaketjut tela"},
  {id:"tank", go:"kit", kind:"tank", w:"танк танки танка танку танком танчик танчики танковый бронетехника самоходка | танк танки танка танчик | tank tanks panzer | panssarivaunu panssarivaunut tankki tankit"},
  {id:"ship", go:"kit", kind:"ship", w:"корабль корабля кораблик кораблики корабли кораблём корабли драккар ладья галеон каравелла парусник клипер фрегат джонка галера пароход паром траулер яхта яхту бригантина викинг викинги викингов | корабель кораблик кораблі драккар галеон каравела вітрильник кліпер фрегат джонка галера пароплав траулер яхта вікінг вікінги | ship ships longship galleon caravel clipper frigate junk galley steamer trawler yacht sailboat viking vikings | laiva laivat laivan viikinkilaiva purjelaiva kaljuuna karavelli klipperi fregatti kaleeri höyrylaiva troolari purjevene viikinki viikingit"},
  {id:"park", go:"kit", kind:"park", w:"аттракцион аттракционы аттракциона парк карусель карусели каруселька чёртово-колесо чертово-колесо колесо-обозрения мельница мельницу часы-с-шестернями ярмарка луна-парк | атракціон атракціони карусель чортове-колесо оглядове-колесо млин ярмарок | amusement-park ferris-wheel carousel merry-go-round windmill fairground funfair | huvipuisto maailmanpyörä karuselli tuulimylly tivoli"},
  {id:"blaster", go:"kit", kind:"blaster", w:"пистолет пистолеты пистолетик резинкострел резинкострелы револьвер автомат автоматы пулемёт пулемет винтовка снайперская ружьё ружье бластер оружие арбалет арбалеты арбалета самострел | арбалет самостріл пістолет пістолети резинкостріл револьвер автомат кулемет гвинтівка рушниця бластер зброя | pistol gun rifle revolver blaster shotgun crossbow crossbows rubber-band-gun | varsijousi varsijouset pistooli pyssy kuminauhapyssy revolveri kivääri konepistooli konekivääri"},
  {id:"room", go:"kit", kind:"room", w:"комната комнату комнаты комнатка румбокс диорама диораму кофейня кофейню кафе кафешка уголок цветочная-лавка | кімната кімнату румбокс діорама кав'ярня кафе куточок | room roombox diorama coffee-shop coffeeshop cafe miniature-room | huone huoneen nukkekoti kahvila dioraama nurkkahuone"},
  {id:"orb", go:"kit", kind:"orb", w:"планета планету планеты планет шар шарик шары сфера сферу глобус луна луну сатурн юпитер марс земля мяч мячик яйцо яйца тыква тыкву яблоко яблоки | планета планети куля кулька глобус місяць сатурн юпітер марс земля м'яч яйце гарбуз яблуко | planet planets sphere ball globe moon saturn jupiter mars earth egg pumpkin apple | planeetta pallo kuu saturnus jupiter mars maapallo muna kurpitsa omena"},
  {id:"puzzle", go:"kit", kind:"puzzle", w:"пазл пазлы пазлик паззл головоломка мозаика | пазл пазли головоломка мозаїка | puzzle jigsaw puzzles | palapeli palapelit"},
  {id:"gears", go:"kit", kind:"gears", w:"шестерёнка шестеренка шестерёнки шестеренки шестерня шестерни зубчатая зубчатое передача редуктор механизм | шестірня шестірні шестерня зубчаста передача редуктор механізм | gear gears gearbox cog cogs gearwheel gear-train | hammaspyörä hammaspyörät ratas rattaat vaihteisto mekanismi"},
  {id:"lamp", go:"kit", kind:"lamp", w:"ночник ночничок светильник лампа фонарик | нічник світильник лампа ліхтарик | nightlight night-light lamp lantern | yövalo valaisin lamppu"}
];
/* «for what»: words of the object (after «для / for / varten», or the first half of a Finnish compound) → families it suits + features */
const OBJ = [
  {id:"tea", fam:["box", "chest"], w:"чай чая чаю чайная чайный чайные пакетики | чай чаю чайна | tea teabag teabags | tee teepussi teepussit", f:{cells:"tea"}},
  {id:"jewel", fam:["box", "chest", "tray"], w:"украшения украшений бижутерия бижутерии кольца колец серьги серёжек прикрасы ювелирная | прикраси прикрас біжутерія каблучки сережки | jewelry jewellery jewels rings earrings trinkets | korut korulipas korurasia korut sormukset", f:{cells:"jewel"}},
  {id:"pencil", fam:["caddy", "box"], w:"карандаш карандаши карандашей ручки ручек пенал канцелярия кисти кистей | олівці олівців ручки пенал канцелярія пензлі | pencil pencils pens pen brushes stationery | kynät kynä lyijykynät sivellin", f:{cells:"pencil"}},
  {id:"spice", fam:["shelf", "box"], w:"специи специй пряности приправы баночки | спеції спецій прянощі приправи баночки | spice spices herbs jars | mauste mausteet purkit", f:{use:"spice"}},
  {id:"phone", fam:["stand"], w:"телефон телефона телефонов смартфон смартфона мобильник айфон | телефон телефона смартфон мобільний | phone smartphone mobile iphone | puhelin kännykkä älypuhelin", f:{use:"phone"}},
  {id:"tablet", fam:["stand"], w:"планшет планшета айпад | планшет | tablet ipad | tabletti", f:{use:"tablet"}},
  {id:"book", fam:["stand", "shelf"], w:"книга книги книг книжка рецепты кулинарная | книга книги книжка рецепти | book books cookbook recipe | kirja kirjat keittokirja", f:{use:"book"}},
  {id:"plate", fam:["stand"], w:"тарелка тарелки тарелок блюдо | тарілка тарілки | plate plates dish | lautanen lautaset", f:{use:"plate"}},
  {id:"photo", fam:["stand"], w:"фото фотографии фотография открытка открытки картина | фото фотографії листівка картина | photo photos picture postcard | valokuva kuva kortti", f:{use:"photo"}},
  {id:"remote", fam:["caddy", "stand"], w:"пульт пульта пультов пульты | пульт пульта | remote remotes controller | kaukosäädin kaukosäätimet", f:{use:"remote"}},
  {id:"cards", fam:["box", "caddy"], w:"карты карт карточки визитки визиток | карти картки візитки | cards card business-cards | kortit pelikortit käyntikortit", f:{cells:"cards"}},
  {id:"cutlery", fam:["caddy"], w:"приборы приборов вилки ложки столовые | прибори виделки ложки | cutlery forks spoons | aterimet", f:{use:"cutlery"}},
  {id:"cosmetics", fam:["caddy", "box"], w:"косметика косметики кисточки | косметика | cosmetics makeup | kosmetiikka meikit", f:{use:"cosmetics"}},
  {id:"bird", fam:["feeder"], w:"птиц птицы птичек птичья | птахів птахи пташок | bird birds | lintu linnut", f:{}},
  {id:"cup", fam:["tray"], w:"кружка кружки чашка чашки стакан | кружка чашка | cup mug cups mugs | muki kuppi", f:{use:"coaster"}},
  {id:"keys", fam:["keyholder", "box", "tray"], w:"ключи ключей мелочь мелочи | ключі дрібниці | keys key coins | avaimet kolikot", f:{}},
  {id:"money", fam:["box"], w:"деньги денег копилка | гроші скарбничка | money piggy savings | rahat säästölipas", f:{cells:"none"}},
  {id:"sew", fam:["box", "chest"], w:"шитья нитки ниток рукоделия | шиття нитки рукоділля | sewing threads | ompelu langat", f:{cells:"jewel"}}
];
/* modifiers */
const MOD = [
  {w:"ящиками ящики выдвижными выдвижной ящичками | шухлядами шухляди | drawers drawer | laatikoilla vetolaatikko", f:{drawers:1}},
  {w:"крышкой крышка откидной | кришкою кришка | lid hinged | kannella kansi", f:{lid:1}},
  {w:"отсеками отсеки отделениями отделения ячейками ячейки перегородками секциями | відсіками відділеннями комірками перегородками | compartments compartment sections dividers cells | lokeroilla lokerot väliseinät", f:{cells:"many"}},
  {w:"подарок подарочная подарочный подарка подарить именная именной надписью гравировкой | подарунок подарункова іменна написом гравіюванням | gift present personalised personalized engraved name | lahja lahjarasia nimellä kaiverrettu", f:{gift:1}},
  {w:"маленькая маленький маленькую небольшая мини | маленька маленький невелика міні | small little mini tiny | pieni pikku mini", f:{size:"s"}},
  {w:"большая большой большую крупная | велика великий | big large huge | iso suuri", f:{size:"l"}},
  {w:"настенная настенный на-стену висячая подвесная | настінна настінний | wall hanging | seinä seinälle", f:{wall:1}},
  {w:"многослойная многослойный слоями объёмная объемная 3d | багатошарова об'ємна | layered 3d | kerroksellinen", f:{layers:1}}
];
const STOP = new Set("для в во на с со и из под над к по от до в-виде в-форме форме виде форма вигляді формі з із та до від у for with and of the a an in on to shape shaped like varten ja kanssa muotoinen".split(" ").map(w => w.replace(/-/g, " ")));

/* ---------- normalising and matching (same rules as the studio search) ---------- */
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[ыі]/g, "и").replace(/[єэ]/g, "е").replace(/ґ/g, "г").replace(/[ъь'’ʼ`]/g, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = s => norm(s).split(" ").filter(w => w.length >= 2);
function osa(a, b, max){
  if(Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({length:b.length + 1}, (_, j) => j);
  for(let i = 1; i <= a.length; i++){
    const c = [i]; let lo = i;
    for(let j = 1; j <= b.length; j++){
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if(p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c.push(v); lo = Math.min(lo, v);
    }
    if(lo > max) return max + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}
/* how well token `tok` names word `w`: 1 exact … 0; part = "head" / "tail" when it matches a half of a compound */
function wscore(tok, w){
  if(tok === w) return 1;
  const lt = tok.length, lw = w.length;
  if(lw >= 3 && tok.startsWith(w) && lt - lw <= 3) return .88;              /* endings: коробочку, laatikon */
  if(lt >= 3 && w.startsWith(tok) && lw - lt <= 3) return lt >= 4 ? .85 : .6;
  let cp = 0; while(cp < lt && cp < lw && tok[cp] === w[cp]) cp++;
  if(cp >= 4 && cp >= Math.min(lt, lw) - 2) return .8;                     /* stems: коробки / коробка */
  if(lt >= 4 && lw >= 4){
    const d = osa(tok, w, 2);
    if(d <= 1 && (lt >= 6 || tok[0] === w[0])) return .7;          /* котик ≠ мотик: a short word must at least start the same */
    if(d === 2 && lt >= 7) return .55;
  }
  return 0;
}
/* Finnish (and German-like) compounds: teelaatikko → tee + laatikko; puhelinteline → puhelin + teline */
function halves(tok){
  const out = [];
  for(let i = 3; i <= tok.length - 3; i++) out.push([tok.slice(0, i), tok.slice(i)]);
  return out;
}
const prep = list => list.map(e => Object.assign(e, {ws:{}, all:[]})).map(e => {
  const parts = e.w.split("|"); LANGS.forEach((l, i) => { e.ws[l] = words(parts[i] || "").map(x => x); e.all.push(...e.ws[l]); });
  e.all = e.all.map(x => x.replace(/ /g, "")); return e; });
prep(FAM); prep(OBJ); prep(MOD);
/* strict: a short word must not be a guess («look», «sale» are not «lock», «safe») */
const best = (tok, ws, strict) => { let b = 0; for(const w of ws){ const s = wscore(tok, w); if(strict && s < .8 && tok.length < 6) continue; if(s > b){ b = s; if(b === 1) break; } } return b; };
const NUMW = {"два":2, "две":2, "двух":2, "три":3, "трех":3, "трёх":3, "четыре":4, "четырех":4, "пять":5, "шесть":6, "восемь":8, "девять":9, "дві":2, "двох":2, "чотири":4, "two":2, "three":3, "four":4, "five":5, "six":6, "eight":8, "nine":9, "kaksi":2, "kolme":3, "neljä":4, "nelja":4, "viisi":5, "kuusi":6};

/* ---------- parsing ---------- */
function scan(q){
  const raw = norm(q), toks = raw.split(" ").filter(Boolean);
  const out = {toks, fam:{}, obj:{}, f:{}, used:new Set(), num:0};
  let after = false;
  toks.forEach((tok, i) => {
    if(/^\d+$/.test(tok)){ const n = +tok; if(n >= 1 && n <= 12) out.num = n; out.used.add(i); return; }
    if(NUMW[tok]){ out.num = NUMW[tok]; out.used.add(i); return; }
    if(STOP.has(tok) || tok.length < 2){ if(/^(для|for|varten|под|під)$/.test(tok)) after = true; out.used.add(i); return; }
    const fam = FAM.map(e => [e, best(tok, e.all, e.strict)]).sort((a, b) => b[1] - a[1])[0];
    const obj = OBJ.map(e => [e, best(tok, e.all)]).sort((a, b) => b[1] - a[1])[0];
    const mod = MOD.map(e => [e, best(tok, e.all)]).sort((a, b) => b[1] - a[1])[0];
    let took = false;
    if(mod[1] >= .8 && mod[1] >= fam[1] && mod[1] >= obj[1]){ Object.assign(out.f, mod[0].f); took = true; }
    else if(obj[1] >= .7 && (after || obj[1] > fam[1])){ out.obj[obj[0].id] = Math.max(out.obj[obj[0].id] || 0, obj[1]); took = true; }
    else if(fam[1] >= .7){ out.fam[fam[0].id] = Math.max(out.fam[fam[0].id] || 0, fam[1]); if(obj[1] >= .7) out.alsoObj = obj[0].id; took = true; }
    else if(tok.length >= 6){   /* a compound: object/modifier head + family tail, or family head + object tail */
      for(const [a, b] of halves(tok)){
        const ft = FAM.map(e => [e, best(b, e.all)]).sort((x, y) => y[1] - x[1])[0];
        const oh = OBJ.map(e => [e, best(a, e.all)]).sort((x, y) => y[1] - x[1])[0];
        if(ft[1] >= .85 && b.length >= 4){ out.fam[ft[0].id] = Math.max(out.fam[ft[0].id] || 0, ft[1] * .95); if(oh[1] >= .85) out.obj[oh[0].id] = oh[1]; took = true; break; }
      }
    }
    if(took) out.used.add(i);
  });
  /* one word that is both a family and an object («тарелка»): a family when nothing else names one */
  if(!Object.keys(out.fam).length && Object.keys(out.obj).length){
    const id = Object.keys(out.obj)[0], twin = FAM.find(e => e.all.some(w => OBJ.find(o => o.id === id).all.includes(w)));
    if(twin && out.toks.length <= 2){ out.fam[twin.id] = out.obj[id]; delete out.obj[id]; }
  }
  return out;
}
function decide(s){
  const fams = Object.keys(s.fam).filter(ready).sort((a, b) => s.fam[b] - s.fam[a]);   /* families whose kit is on the page */
  const objs = Object.keys(s.obj).sort((a, b) => s.obj[b] - s.obj[a]);
  const o = objs[0] ? OBJ.find(e => e.id === objs[0]) : null;
  let fam = fams[0] || null;
  if(fam && o && !o.fam.includes(fam) && fams.length > 1){ const f2 = fams.find(f => o.fam.includes(f)); if(f2) fam = f2; }
  if(fam && o && o.fam[0] !== fam && fams.includes(o.fam[0]) && s.fam[o.fam[0]] >= s.fam[fam] - .05) fam = o.fam[0];   /* «органайзер для карандашей»: the object's own family wins a tie */
  if(fam === "cryptex" && !s.toks.some(t => /^[ck]r[iy]pt|^крипт/.test(t)) && (fams.length > 1 || o || s.f.gift)) fam = fams[1] || null;   /* «шкатулка с секретом», «сейф для украшений»: the named thing beats the word «secret» */
  if(fam === "figure" && fams.length > 1) fam = fams[1];          /* «toy car»: the named thing beats the generic «toy» */
  if(!fam && o) fam = o.fam.find(ready) || null;                 /* «для чая» alone → a tea box */
  if(!fam && s.f.gift && ready("box")) fam = "box";                /* «подарок маме»: a gift box with the words */
  if(fam === "box" && s.f.drawers) fam = "chest";
  if(fam === "house" && o && o.id === "bird") fam = "feeder";   /* «домик для птиц»: a bird house (a plain «домик» is a house) */
  const f = Object.assign({}, o ? o.f : {}, s.f);
  if(s.num) f.n = s.num;
  const e = fam && FAM.find(x => x.id === fam);
  return {fam, go:e && e.go, kind:e && e.kind, obj:o ? o.id : null, f, conf:fam ? (s.fam[fam] || .7) : 0};
}
/* is a family usable now (its kit is on the page)? */
const ready = fam => { const e = FAM.find(x => x.id === fam); if(!e) return false;
  if(e.go === "box") return !!window.KDBox; return !!(window.STM && STM.KINDS[e.kind]); };

async function parse(q){
  const s = scan(q), d = decide(s);
  d.toks = s.toks; d.q = q;
  const rest = s.toks.filter((t, i) => !s.used.has(i));
  d.rest = rest;
  /* words left over can name a shape: «жираф», «подставка для телефона кот», «тарелка рыба» */
  d.sil = [];
  if(rest.length && window.KDSil && (!d.fam || ["figure", "tray", "stand", "shelf", "feeder", "caddy"].includes(d.fam))){
    try{ d.sil = await KDSil.find(rest.join(" "), 6); }catch(e){ d.sil = []; }
    /* no family word, but the words name shapes («рыбалка», «космос»): a theme — the shapes made ten different ways */
    if(!d.fam && d.sil.length) Object.assign(d, {fam:"theme", go:"gen", kind:"figure", conf:d.sil[0].s});
  }
  /* only an object guessed from a near word («космос» ~ косметика) and the words name shapes much better: a theme */
  if(d.fam && !s.fam[d.fam] && d.obj && (s.obj[d.obj] || 0) < .95 && window.KDSil){
    let sl = []; try{ sl = await KDSil.find(s.toks.join(" "), 6); }catch(e){}
    if(sl.length && sl[0].s >= .9) Object.assign(d, {fam:"theme", go:"gen", kind:"figure", obj:null, f:{}, sil:sl, rest:s.toks, conf:sl[0].s});
  }
  if(d.fam && !(d.fam === "theme" ? ready("figure") : ready(d.fam))) d.fam = null;
  if(!d.fam) d.near = near(s.toks);
  return d;
}
/* nothing matched: the families whose words look closest (letter pairs in common) */
function near(toks){
  const big = s => { const o = new Set(); for(let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
  const dice = (a, b) => { const A = big(a), B = big(b); let n = 0; A.forEach(x => B.has(x) && n++); return A.size + B.size ? 2 * n / (A.size + B.size) : 0; };
  return FAM.filter(e => ready(e.id)).map(e => ({id:e.id, s:Math.max(0, ...toks.map(t => Math.max(0, ...e.all.map(w => dice(t, w)))))}))
    .sort((a, b) => b.s - a.s).slice(0, 5).map(x => x.id);
}
window.KDI = {parse, scan, near, ready, norm, words, wscore, STOP, FAM, OBJ, MOD};
})();
