/* Karlo_design — part numbers and a step-by-step assembly guide a child can follow, for every studio kit.
   KDPlan.plan(model, lang) → {steps:[{kind, node, parts:[i…], to:[i…], text}], no:[number of each part]}
   Numbers follow the assembly order: step 1 uses part 1, the next step the next numbers, so a child finds them in turn.
   The order comes from kd-asm.js: the model is taken apart part by part along free ways, and that read backwards is the guide, so every part really
   goes in at its step (owner, Dec 23: «деталька за деталькой, узел за узлом»). One part (or a pair of twins) a step; units (a chair, a cabin, a barrel)
   are built on the table first, equal units at once («сделай 8»), then put into the model. A step: {kind, parts (new numbers), put (a finished unit
   going in), look (what glows in the picture), show (what is already there), frame (what the picture is about), way:{part:[x,y,z] = where it comes from},
   node (number of the unit, 0 = the main build), times, text}. Pictures: KDR.guide (design-render.js).
   Geometry only — no names are invented: the guide speaks about the numbers the child sees on the sheet. */
(() => {
"use strict";
const TX = {
  ru:{mm:"мм", whole:"целая", pick:"Приготовь зубочистки", pickT:"Клея здесь нет, всё держат обычные деревянные зубочистки толщиной около 2 мм. Нужно примерно {N} штук, линейка и кусачки. Часть оставь целыми, часть нарежь, как на картинке. Острые кончики отрезай и не используй: они тонкие и не держат.", onpins:"Надень {D} на палочки и плотно прижми к {T}.", schemeU:"Все узлы готовы: {N}. На картинке светится место каждого узла. Теперь берём остальные детали и по одному добавляем к ним узлы.", sort:"Разложи детали по кучкам", sortT:"Сначала разложи детали. Номер выгравирован на каждой детали, он же есть на листе раскроя. На каждый узел своя кучка, как на картинках ниже: всего {N}. Клади кучки отдельно и не смешивай. Собирай по одной: взял кучку, собрал узел, взял следующую.", rest:"для общей сборки", one1:"деталь", plan:"Общая схема", first:"Сначала собираем узлы, каждый отдельно: всего {N}. Потом соединим их вместе.", scheme:"Все узлы готовы: {N}. Разложи их по порядку, как на схеме: {L}. Дальше соединяем их по одному.",
    many1:"детали", many1g:"детали", oneg:"деталь", one:"деталь", many:"детали", g1:"детали", gm:"деталей", and:" и ",
    from:{up:"сверху", down:"снизу", side:"сбоку"}, no1:"Начинаем!",
    base:"Возьми {D}. Положи на стол, как на картинке.",
    put:"Возьми {D}. Вставь {W} в {G}: шипы — в прорези. Нажми до упора.", lay:"Возьми {D}. Поставь {W} на место, как на картинке.",
    many:"Тут много шипов сразу. Сначала наметь все, потом нажимай по чуть-чуть с каждого края.",
    layer:"Вставь зубочистки в маленькие дырочки. Надень {D} и плотно прижми к {T}. Лишние кончики отломи.",
    run:"Надевай {D} по порядку номеров, одну за другой.", shaft:"Просунь {D} {W} в отверстие, как на картинке.", disc:"Надень {D} {W} на вал.",
    flip:"Переверни модель: эта деталь вставляется снизу.", bend:"Сначала чуть-чуть сдвинь деталь, потом заведи на место — смотри на картинку.", rot:"Поверни модель, как на картинке.",
    turns:"Покрути: должно крутиться легко.", steers:"Поверни руль: поворачивается?", to1:"детали", tom:"деталям", opens:"Открой и закрой: двигается?", slides:"Подвигай: ходит легко?",
    same:"Эти детали одинаковые.", pair:"По одной с каждой стороны.",
    ub:"Собираем отдельно на столе.", ux:"Сделай {N} одинаковых: из каждой группы бери по одной детали.", up:"Возьми готовый узел {Q}. Вставь его {W} в {G}. Нажми до упора.", ups:"Возьми готовые узлы {Q}. Вставь их {W}, как на картинке.",
    hint:"Не вставляется? Не дави. Сверь номер и поверни деталь, как на картинке.", node:"Узел {q}", body:"Главная сборка", next:"Дальше", prev:"Назад", again:"Показать ещё раз", all:"Все шаги", of:"{a} из {b}", x:"× {N}",
    puzzle:"Сложи картинку из деталей {L} внутри рамки.",
    done:"Готово! 🎉 Проверь, что все детали нажаты до конца, и покажи мастеру.",
    step:"Шаг {n}", unit:"Узел", parts:"Детали", title:"Как собрать", sheet:"Раскрой: номера деталей", sum:"📐 Раскрой с номерами и инструкция по сборке",
    note:"Номера синие — их не режут. Найди деталь по номеру на листе.", wait:"Рисую шаг…",
    U:{door:"🚪 Дверь.", hatch:"🪟 Люк.", wheel:"🛞 Колёса.", ladder:"🪜 Лестница.", steer:"🏍 Руль.", stand:"Подножка.", board:"Выдвижная дощечка.",
       gear:"⚙️ Шестерёнка.", prop:"🌀 Пропеллер.", elev:"✈️ Руль высоты.", leg:"🦖 Ноги.", jaw:"🦖 Пасть.", tail:"🦖 Хвост.", turn:"🔄 Поворотный круг.", unit:"⚙️ Подвижный узел."}},
  uk:{mm:"мм", whole:"ціла", pick:"Приготуй зубочистки", pickT:"Клею тут немає, усе тримають звичайні дерев’яні зубочистки завтовшки близько 2 мм. Потрібно приблизно {N} штук, лінійка і кусачки. Частину залиш цілими, частину наріж, як на малюнку. Гострі кінчики відрізай і не використовуй: вони тонкі й не тримають.", onpins:"Надягни {D} на палички і щільно притисни до {T}.", schemeU:"Усі вузли готові: {N}. На малюнку світиться місце кожного вузла. Тепер беремо решту деталей і по одному додаємо до них вузли.", sort:"Розклади деталі по купках", sortT:"Спочатку розклади деталі. Номер вигравірувано на кожній деталі, він є і на аркуші розкрою. На кожен вузол своя купка, як на малюнках нижче: усього {N}. Клади купки окремо й не змішуй. Збирай по одній: взяв купку, зібрав вузол, взяв наступну.", rest:"для загального збирання", one1:"деталь", plan:"Загальна схема", first:"Спочатку збери вузли, кожен окремо: {N}. Потім з’єднаємо їх разом.", scheme:"Усі вузли готові: {N}. Розклади їх за порядком, як на схемі: {L}. Далі з’єднуємо їх по одному.",
    many1:"деталі", many1g:"деталі", oneg:"деталь", one:"деталь", many:"деталі", g1:"деталі", gm:"деталей", and:" і ",
    from:{up:"зверху", down:"знизу", side:"збоку"}, no1:"Починаємо!",
    base:"Візьми {D}. Поклади на стіл, як на малюнку.",
    put:"Візьми {D}. Встав {W} у {G}: шипи — у прорізи. Натисни до упору.", lay:"Візьми {D}. Постав {W} на місце, як на малюнку.",
    many:"Тут багато шипів одразу. Спочатку наміть усі, потім натискай потроху з кожного краю.",
    layer:"Встав зубочистки в маленькі дірочки. Надягни {D} і щільно притисни до {T}. Зайві кінчики відламай.",
    run:"Надягай {D} за порядком номерів, одну за одною.", shaft:"Просунь {D} {W} в отвір, як на малюнку.", disc:"Надягни {D} {W} на вал.",
    flip:"Переверни модель: ця деталь вставляється знизу.", bend:"Спочатку трохи зсунь деталь, потім заведи на місце — дивись на малюнок.", rot:"Поверни модель, як на малюнку.",
    turns:"Покрути: має крутитися легко.", steers:"Поверни кермо: повертається?", to1:"деталі", tom:"деталей", opens:"Відкрий і закрий: рухається?", slides:"Посувай: ходить легко?",
    same:"Ці деталі однакові.", pair:"По одній з кожного боку.",
    ub:"Збираємо окремо на столі.", ux:"Зроби {N} однакових: з кожної групи бери по одній деталі.", up:"Візьми готовий вузол {Q}. Встав його {W} у {G}. Натисни до упору.", ups:"Візьми готові вузли {Q}. Встав їх {W}, як на малюнку.",
    hint:"Не вставляється? Не тисни. Звір номер і поверни деталь, як на малюнку.", node:"Вузол {q}", body:"Головна збірка", next:"Далі", prev:"Назад", again:"Показати ще раз", all:"Усі кроки", of:"{a} з {b}", x:"× {N}",
    puzzle:"Склади малюнок із деталей {L} усередині рамки.",
    done:"Готово! 🎉 Перевір, що всі деталі натиснуті до кінця, і покажи майстрові.",
    step:"Крок {n}", unit:"Вузол", parts:"Деталі", title:"Як зібрати", sheet:"Розкрій: номери деталей", sum:"📐 Розкрій з номерами та інструкція зі збирання",
    note:"Номери сині — їх не ріжуть. Знайди деталь за номером на аркуші.", wait:"Малюю крок…",
    U:{door:"🚪 Двері.", hatch:"🪟 Люк.", wheel:"🛞 Колеса.", ladder:"🪜 Драбина.", steer:"🏍 Кермо.", stand:"Підніжка.", board:"Висувна дощечка.",
       gear:"⚙️ Шестірня.", prop:"🌀 Пропелер.", elev:"✈️ Кермо висоти.", leg:"🦖 Ноги.", jaw:"🦖 Паща.", tail:"🦖 Хвіст.", turn:"🔄 Поворотне коло.", unit:"⚙️ Рухомий вузол."}},
  en:{mm:"mm", whole:"whole", pick:"Prepare the toothpicks", pickT:"There is no glue: ordinary wooden toothpicks, about 2 mm thick, hold everything. You need about {N} of them, a ruler and side cutters. Leave some whole and cut the others as in the picture. Cut off the sharp ends and do not use them: they are thin and do not hold.", onpins:"Put {D} on the pins and press it firmly to {G}.", schemeU:"All {N} units are ready. The picture shows the place of each unit. Now take the other parts and add the units to them one by one.", sort:"Sort the parts into piles", sortT:"First sort the parts. The number is engraved on every part, and it is on the cutting sheet too. Every unit has its own pile, like in the pictures below: {N} in all. Keep the piles apart and do not mix them. Build one at a time: take a pile, build the unit, take the next pile.", rest:"for the main build", one1:"part", plan:"The whole scheme", first:"First build {N} units, each one by itself. Then we join them.", scheme:"All {N} units are ready. Lay them out in order, like in the scheme: {L}. Now we join them one by one.",
    many1:"parts", many1g:"parts", oneg:"part", one:"part", many:"parts", g1:"part", gm:"parts", and:" and ",
    from:{up:"from above", down:"from below", side:"from the side"}, no1:"Let’s start!",
    base:"Take {D}. Lay it on the table like in the picture.",
    put:"Take {D}. Push {E} {W} into {G}: tabs into slots. Press all the way.", lay:"Take {D}. Put {E} in place {W}, like in the picture.",
    many:"Many tabs at once here. Line them all up first, then press a little at a time along every edge.",
    layer:"Put toothpicks into the small holes. Slide {D} on and press tight to {G}. Snap off the extra tips.",
    run:"Slide on {D} in the order of the numbers, one after another.", shaft:"Push {D} {W} through the hole, like in the picture.", disc:"Slide {D} {W} onto the shaft.",
    flip:"Turn the model over: this part goes in from below.", bend:"Shift the part a little first, then guide it into place — look at the picture.", rot:"Turn the model around like in the picture.",
    turns:"Spin it: it should turn easily.", steers:"Turn the handlebar: does it move?", opens:"Open and close it: does it move?", slides:"Move it: does it slide easily?",
    same:"These parts are the same.", pair:"One on each side.",
    ub:"Build this separately on the table.", ux:"Make {N} the same: take one part from every group.", up:"Take the finished unit {Q}. Push it {W} into {G}. Press all the way.", ups:"Take the finished units {Q}. Put them in {W}, like in the picture.",
    hint:"It does not go in? Do not force it. Check the number and turn the part like in the picture.", node:"Unit {q}", body:"Main build", next:"Next", prev:"Back", again:"Show again", all:"All steps", of:"{a} of {b}", x:"× {N}",
    puzzle:"Put the picture together from parts {L} inside the frame.",
    done:"Done! 🎉 Check that every part is pressed all the way and show it to the master.",
    step:"Step {n}", unit:"Unit", parts:"Parts", title:"How to build it", sheet:"Cutting sheet: part numbers", sum:"📐 Cutting sheet with numbers and assembly guide",
    note:"The numbers are blue — they are not cut. Find each part by its number on the sheet.", wait:"Drawing the step…",
    U:{door:"🚪 Door.", hatch:"🪟 Hatch.", wheel:"🛞 Wheels.", ladder:"🪜 Ladder.", steer:"🏍 Handlebar.", stand:"Kickstand.", board:"Sliding board.",
       gear:"⚙️ Gear.", prop:"🌀 Propeller.", elev:"✈️ Elevator.", leg:"🦖 Legs.", jaw:"🦖 Jaw.", tail:"🦖 Tail.", turn:"🔄 Turntable.", unit:"⚙️ Moving unit."}},
  fi:{mm:"mm", whole:"kokonainen", pick:"Valmistele hammastikut", pickT:"Liimaa ei tarvita: tavalliset, noin 2 mm paksut puiset hammastikut pitävät kaiken koossa. Tarvitset niitä noin {N}, viivaimen ja sivuleikkurit. Jätä osa kokonaisiksi ja leikkaa loput kuvan mukaan. Leikkaa terävät päät pois äläkä käytä niitä: ne ovat ohuita eivätkä pidä.", onpins:"Laita {D} tappien päälle ja paina tiukasti kiinni: {G}.", schemeU:"Kaikki {N} osakokonaisuutta ovat valmiina. Kuvassa hohtaa jokaisen paikka. Ota nyt muut osat ja lisää osakokonaisuudet niihin yksi kerrallaan.", sort:"Lajittele osat kasoihin", sortT:"Lajittele osat ensin. Numero on kaiverrettu jokaiseen osaan, ja se on myös leikkausarkilla. Jokaisella osakokonaisuudella on oma kasa, kuten alla olevissa kuvissa: yhteensä {N}. Pidä kasat erillään äläkä sekoita niitä. Kokoa yksi kerrallaan: ota kasa, kokoa se, ota seuraava.", rest:"loppukokoonpanoon", tag:"Osak. {q}", one1:"osa", plan:"Kokoamiskaavio", first:"Kokoa ensin {N} osakokonaisuutta, jokainen erikseen. Sitten liitämme ne yhteen.", scheme:"Kaikki {N} osakokonaisuutta ovat valmiina. Laita ne järjestykseen kuten kaaviossa: {L}. Nyt liitämme ne yksi kerrallaan.",
    many1:"osat", many1g:"osat", oneg:"osa", one:"osa", many:"osat", g1:"osan", gm:"osien", and:" ja ",
    from:{up:"ylhäältä", down:"alhaalta", side:"sivulta"}, no1:"Aloitetaan!",
    base:"Ota {D}. Laita pöydälle kuten kuvassa.",
    put:"Ota {D}. Työnnä {W} paikalleen ({G}): tapit rakoihin. Paina pohjaan asti.", lay:"Ota {D}. Aseta {W} paikalleen kuten kuvassa.",
    many:"Tässä on monta tappia yhtä aikaa. Kohdista ensin kaikki ja paina sitten vähän kerrallaan joka reunasta.",
    layer:"Laita hammastikut pieniin reikiin. Pujota {D} ja paina tiukasti kiinni ({G}). Katkaise ylimääräiset päät.",
    run:"Pujota {D} numerojärjestyksessä yksi kerrallaan.", shaft:"Työnnä {D} {W} reiän läpi kuten kuvassa.", disc:"Pujota {D} {W} akselille.",
    flip:"Käännä malli ylösalaisin: tämä osa tulee alhaalta.", bend:"Siirrä osaa ensin vähän ja ohjaa se sitten paikalleen — katso kuvaa.", rot:"Käännä malli kuten kuvassa.",
    turns:"Pyöritä: sen pitäisi pyöriä kevyesti.", steers:"Käännä ohjaustankoa: kääntyykö se?", opens:"Avaa ja sulje: liikkuuko?", slides:"Liikuta: liukuuko kevyesti?",
    same:"Nämä osat ovat samanlaisia.", pair:"Yksi kummallekin puolelle.",
    ub:"Kokoa tämä erikseen pöydällä.", ux:"Tee {N} samanlaista: ota jokaisesta ryhmästä yksi osa.", up:"Ota valmis osakokonaisuus {Q}. Työnnä se {W} paikalleen ({G}). Paina pohjaan asti.", ups:"Ota valmiit osakokonaisuudet {Q}. Laita ne paikalleen {W} kuten kuvassa.",
    hint:"Eikö mene paikalleen? Älä paina väkisin. Tarkista numero ja käännä osaa kuten kuvassa.", node:"Osakokonaisuus {q}", body:"Pääkokoonpano", next:"Seuraava", prev:"Takaisin", again:"Näytä uudelleen", all:"Kaikki vaiheet", of:"{a}/{b}", x:"× {N}",
    puzzle:"Kokoa kuva osista {L} kehyksen sisään.",
    done:"Valmista! 🎉 Tarkista, että kaikki osat on painettu pohjaan, ja näytä mestarille.",
    step:"Vaihe {n}", unit:"Osakokonaisuus", parts:"Osat", title:"Näin kokoat", sheet:"Leikkuuarkki: osien numerot", sum:"📐 Leikkuuarkki numeroineen ja kokoamisohje",
    note:"Numerot ovat sinisiä — niitä ei leikata. Etsi osa numeron mukaan arkilta.", wait:"Piirrän vaihetta…",
    U:{door:"🚪 Ovi.", hatch:"🪟 Luukku.", wheel:"🛞 Pyörät.", ladder:"🪜 Tikkaat.", steer:"🏍 Ohjaustanko.", stand:"Seisontatuki.", board:"Liukulevy.",
       gear:"⚙️ Hammaspyörä.", prop:"🌀 Potkuri.", elev:"✈️ Korkeusperäsin.", leg:"🦖 Jalat.", jaw:"🦖 Leuka.", tail:"🦖 Häntä.", turn:"🔄 Kääntölevy.", unit:"⚙️ Liikkuva osa."}}
};
const unitOf = key => { const k = String(key).toLowerCase();
  return /door|^d\d+[rl]$/.test(k) ? "door" : /hatch/.test(k) ? "hatch" : /ladder/.test(k) ? "ladder" : /steer/.test(k) ? "steer" : /stand/.test(k) ? "stand"
    : /board/.test(k) ? "board" : /^g\d/.test(k) ? "gear" : /prop/.test(k) ? "prop" : /elev/.test(k) ? "elev" : /leg/.test(k) ? "leg"
    : /jaw/.test(k) ? "jaw" : /tail/.test(k) ? "tail" : /turn/.test(k) ? "turn" : /^a\d|wheel|spin/.test(k) ? "wheel" : "unit"; };

const rx = a => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const ry = a => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const rz = a => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const mul = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
/* world box of a part: three.js Euler XYZ (matrix Rx·Ry·Rz), the plate extruded along its own z from 0 to t */
function wbox(p){
  /* three.js: order «XYZ» → matrix Rx·Ry·Rz, «ZYX» → Rz·Ry·Rx */
  const [a, b, c] = p.rot || [0, 0, 0], R1 = {X:rx(a), Y:ry(b), Z:rz(c)}, ord = (p.rotOrder || "XYZ").split("");
  const M = mul(mul(R1[ord[0]], R1[ord[1]]), R1[ord[2]]);
  const pos = (p.pos || [0, 0, 0]).map(v => isFinite(v) ? v : 0), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.outer.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(([x, y]) => [0, p.t || 3].forEach(z => {
    for(let i = 0; i < 3; i++){ const v = M[i][0] * x + M[i][1] * y + M[i][2] * z + pos[i]; lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }
  }));
  if(p.bend){ lo.fill(1e9); hi.fill(-1e9); KDFit.points(p).forEach(v => v.forEach((c, i) => { lo[i] = Math.min(lo[i], c); hi[i] = Math.max(hi[i], c); })); }
  return {lo, hi, w:x1 - x0, h:y1 - y0};
}
const touch = (A, B, tol) => [0, 1, 2].every(i => A.lo[i] <= B.hi[i] + tol && B.lo[i] <= A.hi[i] + tol);
function area(o){ let s = 0; for(let i = 0, n = o.length; i < n; i++){ const [x1, y1] = o[i], [x2, y2] = o[(i + 1) % n]; s += x1 * y2 - x2 * y1; } return Math.abs(s / 2); }
const base = n => String(n).replace(/[\s_-]*\d+$/, "").replace(/(?<=\w)[rl]$/, "").replace(/\d+[rl]?$/, "").replace(/[\s_-]+$/, "");
const tooth = p => (p.bend ? KDFit.real(p) : p.holes || []).some(h => { let x0 = 1e9, x1 = -1e9; h.forEach(([x]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }); return x1 - x0 < 2.2; });

function draft(model){
  const P = model.parts, N = P.length, B = P.map(wbox), A = P.map(p => area(p.outer)), T = P.map(p => p.t || 3);
  const moving = {}, still = [];   /* model.order = the kit's own order holds for the moving parts too (kd-blaster.js: wheel and trigger go in before the second side closes) */
  /* parts that go in after a moving unit (the door's hinge rails: door first, then the rails over its tongues) */
  const after = {};
  P.forEach((p, i) => { if(p.after && !p.move) (after[p.after] = after[p.after] || []).push(i); else if(p.move && !model.order) (moving[p.move] = moving[p.move] || []).push(i); else still.push(i); });
  const steps = [], got = new Set(), near = (i, set) => [...set].filter(j => touch(B[i], B[j], Math.max(T[i], T[j]) * .6 + .5));
  /* puzzle pieces: one «put the picture together» step at the end */
  const pieces = still.filter(i => /^piece\b/.test(P[i].name)), body = still.filter(i => !pieces.includes(i));
  /* a kit that knows its own order (kd-ship.js): part.seq = the step, part.stage + model.say = its name; long steps are cut into bites */
  if(body.length && body.every(i => P[i].seq !== undefined)){
    const by = {}; body.forEach(i => { const k = P[i].seq; (by[k] = by[k] || []).push(i); });
    /* model.run = stages whose parts simply follow one another (rings on a barrel, discs on a shaft): one long step instead of ten short ones, numbers in the order of the seq */
    const run = model.run || [], keys = Object.keys(by).map(Number).sort((a, b) => a - b); keys.slice().forEach((k, i) => { const h = keys[i - 1], q = h === undefined ? null : by[h]; if(q && run.includes(P[by[k][0]].stage) && P[q[0]].stage === P[by[k][0]].stage && (P[q[0]].unit || "") === (P[by[k][0]].unit || "") && P[q[0]].row === P[by[k][0]].row){ by[k] = q.concat(by[k]); delete by[h]; } });
    /* with model.run every step is about one thing: parts of different stages never share a step */
    Object.keys(by).map(Number).sort((a, b) => a - b).flatMap(k => model.run ? [...new Set(by[k].map(i => P[i].stage))].map(s => by[k].filter(i => P[i].stage === s)) : [by[k]]).forEach(ids => {
      const stage = P[ids[0]].stage, max = run.includes(stage) ? 8 : /^(shields|oars|guns|sail)$/.test(stage) ? 6 : /^(wheel|trigger)$/.test(stage) && model.order ? 8 : 4;
      for(let q = 0; q < ids.length; q += max){ const grp = ids.slice(q, q + max), to = [...new Set(grp.flatMap(i => near(i, got)))].slice(0, 3);
        const on = [...new Set(grp.map(i => P[i].dowel).filter(Boolean))].map(n => P.findIndex(q => q.name.replace(/[ab]$/, "") === n || q.name === n)).filter(i => i >= 0);   /* part.dowel = the part it lies on, on toothpicks */
        steps.push({kind:on.length ? "layer" : steps.length ? (to.length ? "join" : "joinf") : "base", parts:grp, to:on.length ? on : to, stage, own:true}); grp.forEach(i => got.add(i)); }
    });
  } else
  if(body.length){
    const first = body.slice().sort((a, b) => A[b] - A[a])[0];
    steps.push({kind:"base", parts:[first], to:[]}); got.add(first);
    let left = body.filter(i => i !== first);
    while(left.length){
      const cand = left.filter(i => near(i, got).length), pool = cand.length ? cand : left;
      const pick = pool.slice().sort((a, b) => A[b] - A[a])[0], bn = base(P[pick].name);
      const twins = pool.filter(i => i !== pick && base(P[i].name) === bn && Math.abs(A[i] - A[pick]) <= .12 * A[pick]).slice(0, 3);
      const grp = [pick, ...twins], to = [...new Set(grp.flatMap(i => near(i, got)))].slice(0, 3);
      const layer = grp.every(i => tooth(P[i])) && to.some(j => tooth(P[j]));
      steps.push({kind:layer ? "layer" : to.length ? "join" : "joinf", parts:grp, to});
      grp.forEach(i => got.add(i)); left = left.filter(i => !grp.includes(i));
    }
  }
  /* fewer, bigger steps for a child: neighbouring «push in» steps join while they only need parts built before them (≤ 4 parts a step) */
  for(let k = 1; k < steps.length; k++){
    const a = steps[k - 1], b = steps[k];
    if(a.own || a.kind === "base" || a.kind !== b.kind || a.parts.length + b.parts.length > 4) continue;
    if(b.to.some(j => a.parts.includes(j))) continue;
    a.parts = a.parts.concat(b.parts); a.to = [...new Set(a.to.concat(b.to))].slice(0, 3); steps.splice(k, 1); k--;
  }
  /* moving units: the axle strip first, then what slides on it; hinged parts: the door/lid itself */
  Object.keys(moving).forEach(key => {
    const ids = moving[key], mv = (model.moves || {})[key] || {};
    const strip = !mv.spin ? [] : ids.filter(i => Math.min(B[i].w, B[i].h) <= 2.6 * T[i] && Math.max(B[i].w, B[i].h) >= 4 * Math.min(B[i].w, B[i].h));
    const rest = ids.filter(i => !strip.includes(i)).sort((a, b) => A[b] - A[a]);
    const to = [...new Set(ids.flatMap(i => near(i, got)))].slice(0, 3);
    const kind = mv.spin ? (strip.length ? (got.size ? "axle" : "axle0") : "spin") : mv.open !== undefined ? (strip.length ? "axle" : "hinge") : "slide";
    const kk = after[key] && kind === "hinge" ? "door" : kind === "hinge" && ids.length > 2 ? "hinge2" : kind;
    steps.push({kind:kk, unit:unitOf(key), key, parts:[...strip, ...rest], strip, to});
    ids.forEach(i => got.add(i));
    if(after[key]){ steps.push({kind:"rail", parts:after[key], to:ids}); after[key].forEach(i => got.add(i)); }
  });
  if(pieces.length) steps.push({kind:"puzzle", parts:pieces, to:[]});
  return steps;
}

/* ---------- the guide ---------- */
const shape = p => { const o = p.axle ? [0, 1].map(k => Math.min(...p.outer.map(q => q[k]))) : [0, 0], f = P => P.map(q => q.map((v, k) => Math.round((v - o[k]) * 20 + (p.axle ? 1e-6 : 0))).join()).join(" ");   /* the discs of an axle are drawn at its place in the side: equal axles are equal wherever they stand */
  return p._sh || (Object.defineProperty(p, "_sh", {value:f(p.outer) + "|" + (p.holes || []).map(f).sort().join("|"), enumerable:false}), p._sh); };
const kept = new WeakMap();
/* part roles of a kit that has no stages of its own: window.KDStage[kind] = {rules:[[/name/, stage, rank, unit?]], say:{stage:{ru…}}} (kd-plan-kits.js) */
function roles(model){
  const T = (window.KDStage || {})[model.kind], P = model.parts, out = P.map(p => ({st:p.stage, r:p.seq, u:p.unit})); if(T) P.forEach((p, i) => { const h = T.rules.find(r => r[0].test(p.name)); if(!h) return; const m = p.name.match(h[0]); if(h[1]) out[i].st = h[1]; if(h[2] !== undefined && h[2] !== null) out[i].r = h[2]; if(h[3]) out[i].u = h[3].replace("$1", m[1] || ""); if(p.along) out[i].r += p.along * .001; /* on a shaft: from its widest place outwards (STM.mech.seat) */ });
  if(!out.every(o => o.r !== undefined)){ const d = draft(model), k = Math.max(0, ...out.map(o => o.r || 0)); d.forEach((s, n) => s.parts.forEach(i => { if(out[i].r === undefined) out[i].r = k + 1 + n; })); }
  return {R:out, say:Object.assign({}, model.say, T && T.say)};
}
/* a chain (kd-track.js: model.chain = {links:[{st, ids:[shoe, cheek, cheek], in:the way the cheeks look}], before:stage, join:{4 languages}}, its parts are the last ones):
   the machine without it is planned as always; then the links are made on the table, all of a kind together, and the chain goes on in one step */
/* units first, for EVERY kit (owner, Dec 27: «в инструкции мы сначала собираем узлы. Потом узлы добавляем к детали и таким образом собираем всю конструкцию»):
   all units are built on the table, then the scheme (where every finished unit goes), then the main build. model.solo (cryptex) = units are never merged, the scheme is drawn apart in the order of the build */
function first(model, steps, nodes, box){
  if(!nodes.length) return; const P = model.parts, pre = steps.filter(s => s.node), main = steps.filter(s => !s.node), all = P.map((p, i) => i), tags = []; let sch = null;
  if(model.solo){
    const fan = {}, B0 = [0, 1, 2].map(() => [1e9, -1e9]);
    main.forEach((s, n) => { const d = n ? s.way[s.look[0]] || [0, 1, 0] : [0, 0, 0], k = [0, 1, 2].reduce((a, b) => Math.abs(d[b]) > Math.abs(d[a]) ? b : a, 0), up = d[k] > 0, lo = Math.min(...s.look.map(i => box[i].lo[k])), hi = Math.max(...s.look.map(i => box[i].hi[k])), v = [0, 0, 0];
      if(n) v[k] = up ? Math.max(0, B0[k][1] + 13 - lo) : -Math.max(0, hi - B0[k][0] + 9);
      s.look.forEach(i => { fan[i] = v; [0, 1, 2].forEach(a => { B0[a][0] = Math.min(B0[a][0], box[i].lo[a] + v[a]); B0[a][1] = Math.max(B0[a][1], box[i].hi[a] + v[a]); }); }); tags.push({of:s.kind === "unit" ? s.of : 0, ids:s.look, low:k !== 0}); });
    sch = {kind:"scheme", parts:[], look:all, show:[], frame:all, way:{}, fan, tags, node:0, times:1, to:[]};
  } else {
    /* the finished model with its units shining: one label for each unit, at its first place */
    const u = main.filter(s => s.kind === "unit"), seen = new Set(), look = [...new Set(u.flatMap(s => s.look))], on = new Set(look); u.forEach(s => { if(!seen.has(s.of)){ seen.add(s.of); const c = nodes[s.of - 1].copies.find(c => c.every(i => s.look.includes(i))) || s.look; tags.push({of:s.of, ids:c}); } });
    if(tags.length > 1 && tags.length <= 12) sch = {kind:"scheme", parts:[], look, show:all.filter(i => !on.has(i)), frame:all, way:{}, tags, node:0, times:1, to:[]};
  }
  steps.splice(0, steps.length, ...pre, ...(sch ? [sch] : []), ...main);
}
function chained(model){
  const C = model.chain, ids = C.links.flatMap(l => l.ids), n0 = Math.min(...ids), B = build(Object.assign({}, model, {chain:null, raw:null, part:true, parts:model.parts.slice(0, n0)})), {R, say} = roles(model), steps = B.steps.slice(), nodes = B.nodes.slice();
  let at = steps.findIndex(s => s.stage === C.before); if(at < 0) at = steps.length; const rest = [...new Set(steps.slice(0, at).flatMap(s => s.parts))], add = [], way = {};
  [...new Set(C.links.map(l => l.st))].forEach(st => { const L = C.links.filter(l => l.st === st).sort((a, b) => a.flat - b.flat), a = L[0], q = nodes.length + 1; nodes.push({q, times:L.length, copies:L.map(l => l.ids), st, u:st});
    const g = {frame:a.ids, node:q, times:L.length, stage:st, via:{}, twins:"", many:false, pair:false, lock:false};
    add.push(Object.assign({kind:"base", parts:L.map(l => l.ids[0]), look:[a.ids[0]], show:[], way:{}, to:[]}, g), Object.assign({kind:"put", parts:L.flatMap(l => l.ids.slice(1)), look:a.ids.slice(1), show:[a.ids[0]], way:Object.fromEntries(a.ids.slice(1).map(i => [i, a.in])), to:[a.ids[0]]}, g)); });
  C.links.forEach(l => l.ids.forEach(i => { way[i] = l.in.map(v => -v); }));
  /* a tank has two tracks: one step for each side */
  [...new Set(C.links.map(l => l.side || 0))].forEach((sd, k, all) => { const L = C.links.filter(l => (l.side || 0) === sd), ids = L.flatMap(l => l.ids), rest0 = rest.concat(C.links.filter(l => all.indexOf(l.side || 0) < k).flatMap(l => l.ids));
  add.push({kind:"unit", chain:true, parts:[], put:ids, look:ids, show:rest0, frame:model.parts.map((p, i) => i), way, node:0, of:nodes.length, n:L.length, times:1, to:[], test:"turns"}); });
  steps.slice(at).forEach(s => { if(!s.node) s.show = s.show.concat(ids); });   /* not beside what is built on the table */ steps.splice(at, 0, ...add); first(model, steps, nodes, []);
  const no = new Array(model.parts.length).fill(0); let n = 0; steps.forEach(s => s.parts.forEach(i => { if(!no[i]) no[i] = ++n; }));
  const r = {steps, no, nodes, say, R, picks:C.pegs ? pegged(model, steps, nodes) : null}; kept.set(model, r); return r;
}
/* the toothpicks of a chain machine, step by step (kd-track.js: chain.pegs = the texts, chain.len = the lengths, part.peg = block | drum | lock with part.sticks). The new steps have no parts of their own: no number changes.
   step.tp = its text; step.props = toothpicks that move: {i: in the mm of this part, x, y, z0, z1, from | to: way along its z, tip}; step.hide = pins not yet there ("part:pin"); step.zoom = parts to look at from near */
function pegged(model, steps, nodes){
  const C = model.chain, P = model.parts, G = C.pegs, key = i => (P[i].sticks || []).map((q, k) => i + ":" + k), all = P.map((p, i) => i), sides = [...new Set(C.links.map(l => l.side || 0))], of = sd => C.links.filter(l => (l.side || 0) === sd), pinOf = l => l.ids.find(i => P[i].sticks);
  const face = (i, g) => { const [x, y] = P[i].rot || [0, 0]; return [Math.sin(y) * g, -Math.sin(x) * Math.cos(y) * g, Math.cos(x) * Math.cos(y) * g]; }, sum = {block:0, drum:0, lock:0, pin:0, close:0}, qOf = st => (nodes.find(n => n.st === st) || {}).q;
  const mk = (tp, o) => Object.assign({kind:"pins", tp:G[tp], len:C.len[tp] || C.len.pin, parts:[], look:[], show:[], way:{}, to:[], frame:all, node:0, times:1, props:[]}, o), into = (i, k, g, o) => { const s = P[i].sticks[k]; return Object.assign({i, x:s.x, y:s.y, z0:s.z0, z1:s.z1, from:g * (s.z1 - s.z0 + 16)}, o); };
  /* pins of the wheels and the side: right after the part that has their holes; the lock when the chain is closed */
  const peg = (tp, on, s) => { sum[tp] += on.length * P[on[0]].sticks.length * (s.node ? s.times : 1); const g = tp === "lock" ? -1 : 1; return mk(tp, {n:on.reduce((a, i) => a + P[i].sticks.length, 0), on, show:[...new Set(s.show.concat(s.look))], node:s.node, times:s.times, stage:s.stage, dir:face(on[0], g), zoom:tp === "block" ? null : on, props:on.flatMap(i => P[i].sticks.map((q, k) => into(i, k, g, tp === "block" ? {from:46} : null))), adds:on.flatMap(key)}); };
  for(let k = steps.length - 1; k >= 0; k--){ const on = steps[k].look.filter(i => steps[k].parts.includes(i) && P[i].peg && P[i].peg !== "lock"); if(on.length) steps.splice(k + 1, 0, peg(P[on[0]].peg, on, steps[k])); }
  /* the joint: two links, the pin, its ends cut off, the band. All on the lower run, there the shoes lie down */
  const L = of(sides[0]), n = L.length, flat = L.map(l => l.flat), w = L.map((l, i) => i).filter(i => pinOf(L[i]) !== undefined).sort((a, b) => Math.max(flat[a], flat[(a + 1) % n]) - Math.max(flat[b], flat[(b + 1) % n]))[0], v = (w + 1) % n, W = L[w], S = L[v], pin = pinOf(W);
  const at = i => P[i].pos, sub = (a, b) => { const d = [0, 1, 2].map(k => at(a)[k] - at(b)[k]), l = Math.hypot(...d); return d.map(x => x / l); }, way = (l, from) => { const d = sub(l.ids[0], from.ids[0]); return Object.fromEntries(l.ids.map(i => [i, d])); };
  /* which of the two pins of the wide link is the common one */
  const world = (i, q) => { const a = (P[i].rot || [0, 0, 0])[2], f = Math.cos((P[i].rot || [0])[0]) < 0 ? -1 : 1; return [at(i)[0] + q.x * Math.cos(a) - q.y * Math.sin(a), at(i)[1] + f * (q.x * Math.sin(a) + q.y * Math.cos(a))]; }, near = (l, to) => { const i = pinOf(l), c = at(to.ids[0]), d = P[i].sticks.map(q => { const p = world(i, q); return Math.hypot(p[0] - c[0], p[1] - c[1]); }); return d[0] < d[1] ? 0 : 1; };
  const k0 = near(W, S), q = P[pin].sticks[k0], mid = (q.z0 + q.z1) / 2, half = 32.5, two = W.ids.concat(S.ids), one = pin + ":" + k0, run = [w, v]; for(let g = 0; g < 5; g++){ const a = (run[0] + n - 1) % n, b = (run[run.length - 1] + 1) % n, c = flat[a] < flat[b] ? a : b; if(flat[c] > .3) break; if(c === a) run.unshift(a); else run.push(b); }
  const last = L[run[run.length - 1]], before = L[run[run.length - 2]], band = run.slice(0, -1).map(i => L[i]), vis = new Set(); band.forEach((l, i) => { [band[i - 1], band[i + 1]].forEach(o => { if(!o) return; const a = pinOf(l) !== undefined ? l : o, b = a === l ? o : l; vis.add(pinOf(a) + ":" + near(a, b)); }); });
  const seen = {dir:face(pin, 1)}, add = [mk("pair", Object.assign({kind:"joint", look:S.ids, show:W.ids, way:way(S, W), vis:[]}, seen)),
    mk("push", Object.assign({show:two, vis:[], props:[{i:pin, x:q.x, y:q.y, z0:mid - half, z1:mid + half, from:46, tip:3}]}, seen)),
    mk("trim", Object.assign({show:two, vis:[one], props:[{i:pin, x:q.x, y:q.y, z0:mid - half, z1:q.z0, to:-16, tip:1}, {i:pin, x:q.x, y:q.y, z0:q.z1, z1:mid + half, to:16, tip:2}]}, seen)),
    mk("band", Object.assign({kind:"joint", look:last.ids, show:band.flatMap(l => l.ids), way:way(last, before), vis:[...vis]}, seen))];
  const sg = i => i === undefined ? "" : i; add.forEach(s => { s.fill = {S:sg(qOf("slim")), W:sg(qOf("wide")), N:n}; });
  let k = steps.findIndex(s => s.chain); steps.splice(k, 0, ...add);
  sides.forEach(sd => { const A = of(sd), top = A.filter(l => pinOf(l) !== undefined).sort((a, b) => Math.abs(a.flat - 9) - Math.abs(b.flat - 9))[0], i = pinOf(top), j = A.indexOf(top), nb = A[(j + 1) % A.length], u = near(top, nb), id = i + ":" + u, c = steps.findIndex(s => s.chain && s.look.includes(i)), s = steps[c], got = [...new Set(s.show.concat(s.look))];
    s.adds = A.filter(l => pinOf(l) !== undefined).flatMap(l => key(pinOf(l))).filter(x => x !== id); s.test = ""; sum.pin += A.length - 1; sum.close++;
    steps.splice(c + 1, 0, mk("close", {show:got, zoom:top.ids.concat(nb.ids, A[(j + A.length - 1) % A.length].ids), dir:face(i, 1), props:[into(i, u, 1)], adds:[id]}));
    const lock = all.filter(x => P[x].peg === "lock" && got.includes(x) && (sides.length < 2 || at(x)[2] * at(i)[2] > 0)); if(lock.length) steps.splice(c + 2, 0, Object.assign(peg("lock", lock, {show:sides.length < 2 ? got : got.filter(x => P[x].unit === P[lock[0]].unit), look:[], node:0, times:1}), {test:"turns"})); });
  const own = all.filter(i => P[i].peg || C.links.some(l => l.ids.includes(i))).flatMap(key), done = new Set();
  steps.forEach(s => { if(s.kind === "scheme"){ s.hide = []; return; } const see = s.vis ? new Set(s.vis) : done; if(s.chain) s.adds.forEach(x => done.add(x)); s.hide = own.filter(x => !see.has(x)); (s.adds || []).forEach(x => done.add(x)); if(s.kind === "layer" && s.stage === "block") s.on2 = true; });
  /* how many to prepare: whole ones, and pieces out of the thick 52 mm of the others */
  const cut = [["drum", C.len.drum], ["close", C.len.pin], ["block", C.len.block]], bins = []; cut.forEach(([t, l]) => { for(let x = 0; x < sum[t]; x++){ const b = bins.findIndex(r => r >= l); if(b < 0) bins.push(52 - l); else bins[b] -= l; } });
  const L2 = [{l:0, n:sum.pin, use:G.use.pin}, {l:0, n:sum.lock, use:G.use.lock}, ...cut.map(([t, l]) => ({l, n:sum[t], use:G.use[t]}))].filter(x => x.n); return {list:L2, all:Math.ceil((sum.pin + sum.lock + bins.length) * 1.1 / 5) * 5};
}
function build(model){
  if(kept.has(model)) return kept.get(model);
  /* a model made ready for the laser (kd-tight.js, kd-click.js) keeps the numbers and the order of the plain one: the engraved numbers must be those of the child's guide */
  if(model.raw && model.raw.parts.length === model.parts.length){ const r = build(model.raw); kept.set(model, r); return r; }
  if(model.chain) return chained(model);
  const P = model.parts, N = P.length, {R, say} = roles(model), own = P.every(p => p.seq !== undefined), mv = model.moves || {}, run = model.run || [];
  const by = {}; P.forEach((p, i) => { const k = R[i].u || p.move || (own ? R[i].st + "|" + Math.floor(R[i].r) : ""); if(k) (by[k] = by[k] || []).push(i); });
  /* part.axle = a unit inside the unit: an axle with its bearings, built on the table */
  const ax2 = {}; P.forEach((p, i) => { if(p.axle){ const k = (p.unit || "") + p.axle; (ax2[k] = ax2[k] || []).push(i); if(!R[i].u && by[p.move]) by[p.move] = by[p.move].filter(j => j !== i); } }); const inAx = new Set(Object.values(ax2).flat()); Object.keys(by).forEach(k => { if(!P[by[k][0]] || !R[by[k][0]].u) by[k] = by[k].filter(i => !inAx.has(i)); });
  const {W, list} = KDAsm.order(model, R.map(o => o.r), Object.values(by).concat(Object.values(ax2)).filter(u => u.length > 2 || (u.length === 2 && R[u[0]].u)));
  const A = P.map(p => area(p.outer)), Amax = Math.max(...A), steps = [], nodes = []; let units = 0;
  /* from where: against what stops it, better from above, never from below if there is another way */
  /* a step of the shaft (.6 mm) is too low for the rays of kd-asm.js: would part i, coming from the side d, have to pass a place of a strip that is wider than its hole? */
  const shut = (i, d, rest) => { const B = W.Q[i], n = B.ax[2], s = Math.sign(dot(n, d)), t = (B.p.t || 3) / 2; if(Math.abs(dot(n, d)) < .98) return false;
    const loc = (A, q) => { const at = [0, 1, 2].map(r => A.p.pos[r] + A.ax[0][r] * q[0] + A.ax[1][r] * q[1] + A.ax[2][r] * (A.p.t || 3) / 2 - B.p.pos[r]); return [dot(at, B.ax[0]), dot(at, B.ax[1]), dot(at, n) - t]; };
    return (B.p.holes || []).some(h => { if(h.length < 4 || h.length > 13) return false; const lo = [0, 1].map(k => Math.min(...h.map(q => q[k]))), hi = [0, 1].map(k => Math.max(...h.map(q => q[k]))), c = lo.map((v, k) => (v + hi[k]) / 2), hw = lo.map((v, k) => (hi[k] - v) / 2);
      return rest.some(j => { const A = W.Q[j]; if(A.p.bend || (A.p.move || "") !== (B.p.move || "") || Math.abs(dot(A.ax[2], n)) > .02) return false; const Q = A.p.outer.map(q => loc(A, q)), off = v => Math.max(Math.abs(v[0] - c[0]) - hw[0], Math.abs(v[1] - c[1]) - hw[1]);
        const seg = Q.map((v, k) => [v, Q[(k + 1) % Q.length]]); if(!seg.some(([a, b]) => a[2] * b[2] <= 0 && Math.min(off(a), off(b)) < .3)) return false;   /* this strip runs through the hole */
        return seg.some(([a, b]) => [a, b].some(v => { const x = off(v); return v[2] * s > t + .1 && x > .3 && x < 4; })); }); }); };
  const way = (it, S, rest) => { const has = new Set(rest); let best = null, top = -1e9; it.out.forEach(k => { const d = W.dirs[k], o = W.blk[k ^ 1], stop = S.some(i => o[i] && [...o[i]].some(j => has.has(j))); const v = (stop ? 4 : 0) + (d[1] > .7 ? 2 : d[1] < -.7 ? -1 : 1) + (d[2] > .5 ? .5 : 0) + (k > 5 ? .6 : 0) + (S.length === 1 && it.out.length > 1 && shut(S[0], d, rest) ? -20 : 0) + (S.some(i => W.Q[i].p && W.Q[i].p.way && dot(W.Q[i].p.way, d) > .99) ? 20 : 0); if(v > top){ top = v; best = d; } }); return best; };
  const near = (S, rest) => { const n = new Map(), has = new Set(rest); S.forEach(i => W.touch[i].forEach(j => { if(has.has(j)) n.set(j, (n.get(j) || 0) + 1); })); /* what it is pushed into (the wood of one stands in the hollow of the other) comes before what it only leans on */
    const deep = j => S.some(i => [0, 1, 2].every(k => Math.min(W.box[i].hi[k], W.box[j].hi[k]) - Math.max(W.box[i].lo[k], W.box[j].lo[k]) > 1)), all = [...n.keys()].sort((a, b) => A[b] - A[a]), d = all.filter(deep); return d.length ? d : all; };
  const strip = (i, d) => { const q = W.Q[i], b = q.bb, w = b[2] - b[0], h = b[3] - b[1]; return (!(P[i].holes || []).length || P[i].axle && P[i].holes.length < 4) && Math.min(w, h) <= 5 * q.t && Math.max(w, h) >= 2 * Math.min(w, h) && (!d || Math.abs(dot(d, q.ax[w > h ? 0 : 1])) > .99); };
  const plain = n => String(n).replace(/\d+/g, "#").replace(/[rl]$/, "");
  const twin = (a, b) => plain(P[a].name) === plain(P[b].name) && R[a].st === R[b].st && Math.abs(A[a] - A[b]) <= .03 * A[a] && Math.abs(P[a].outer.length - P[b].outer.length) <= 2;
  const walk = (L, node, frame, times, map) => {
    const all = x => map ? map.map(M => M.get(x)) : [x], left = L.slice(), built = [];
    while(left.length){
      const it = left.shift(), rest = built.slice(), first = it.ids[0];
      if(it.sub){
        /* a unit: built on the table (equal ones together), then it goes in */
        let n = nodes.find(q => q.copies.some(c => c.length === it.ids.length && c.includes(first)));
        if(!n){
          const eq = [it], solo = model.solo, key = it.ids.slice().sort((a, b) => a - b), like = k => k.every((j, n) => plain(P[j].name) === plain(P[key[n]].name) && Math.abs(A[j] - A[key[n]]) < .5 * A[key[n]]) && k.filter((j, n) => shape(P[j]) === shape(P[key[n]])).length >= .6 * k.length; if(!map && !solo) left.forEach(o => { if(o.sub && o.ids.length === key.length && like(o.ids.slice().sort((a, b) => a - b))) eq.push(o); });
          const maps = eq.map(o => { const k = o.ids.slice().sort((a, b) => a - b); return new Map(key.map((x, i) => [x, k[i]])); });
          n = {q:++units, times:eq.length, copies:eq.map(o => o.ids), st:R[key[0]].st, u:R[key[0]].u, mv:P[key[0]].move}; nodes.push(n);
          if(map){ const mm = map.map(M => new Map(key.map(x => [x, M.get(x)]))); walk(it.sub, n.q, it.ids, times, mm); } else walk(it.sub, n.q, it.ids, eq.length, eq.length > 1 ? maps : null);
        }
        const put = [it]; while(!map && left.length && left[0].sub && n.copies.some(c => c.length === left[0].ids.length && c.includes(left[0].ids[0])) && put.length < 8) put.push(left.shift());
        const w = {}; put.forEach(o => { const d = way(o, o.ids, built.length ? built : o.ids); o.ids.forEach(i => { w[i] = d; }); }); const S = put.flatMap(o => o.ids);
        steps.push({kind:"unit", parts:[], put:S, look:S, show:rest, frame, way:w, node, of:n.q, n:put.length, times, to:near(S, rest).slice(0, 2)}); built.push(...S); continue;
      }
      const grp = [it], stage = R[first].st, lim = model.solo ? 12 : 8;
      if(built.length && !it.lock && !it.via) for(let k = 0; k < left.length && k < lim - 1 && grp.length < lim; k++){
        const o = left[k], j = o.ids[0]; if(o.sub || o.lock || o.via || (grp.length >= 4 && !run.includes(stage) && shape(P[j]) !== shape(P[first]))) continue;
        if(run.includes(stage) && k === 0 && R[j].st === stage && (R[j].u || "") === (R[first].u || "") && P[j].row === P[first].row){ grp.push(o); left.splice(k--, 1); continue; }
        if(!twin(first, j) || P[j].row !== P[first].row) continue;   /* part.row = one shaft: its rings are one step */
        /* a twin a little further on may go in now if nothing in between is shut out by it, and the twins do not stand in each other's way */
        const g = new Set(grp.map(x => x.ids[0])), near0 = [...W.touch[j]].some(x => built.includes(x));
        if(!near0 || !left.slice(0, k).every(x => KDAsm.free(W, new Set(x.ids), new Set([...x.rest, j, ...x.ids])).length)) continue;
        const f = KDAsm.free(W, new Set([j]), new Set([...built, ...g, j])); if(!f.length || !grp.every(x => KDAsm.free(W, new Set(x.ids), new Set([...built, ...g, j])).length)) continue;
        grp.push(Object.assign({}, o, {out:f})); left.splice(k--, 1);
      }
      const S = grp.flatMap(x => x.ids), w = {}, via = {}; grp.forEach(x => { const d = x.out.length ? way(x, x.ids, built) : null; x.ids.forEach(i => { w[i] = d; if(x.via) via[i] = x.via; }); });
      const to = near(S, rest), p = P[first], spin = p.move && (mv[p.move] || {}).spin, dir = w[first];
      const layer = built.length && tooth(p) && (p.dowel || to.some(j => tooth(P[j]) && Math.abs(dot(W.Q[j].ax[2], W.Q[first].ax[2])) > .99)) && (!dir || Math.abs(dot(dir, W.Q[first].ax[2])) > .99 || p.dowel);
      const ax = (spin || p.axle || to.some(j => P[j].axle)) && dir && Math.abs(dot(dir, W.Q[first].ax[2])) > .99, kind = !built.length ? "base" : run.includes(stage) && S.length > 2 ? "run" : layer ? "layer" : p.axle && strip(first) && rest.every(j => strip(j)) ? "lay" : spin && dir && strip(first, dir) ? "shaft" : ax && (p.holes || []).length && (p.hub || rest.some(j => P[j].move === p.move && strip(j, dir))) ? "disc" : to.length ? "put" : "lay";
      /* on toothpicks: straight along them, from the side away from the plate it lies on */
      if(kind === "layer") grp.forEach(x => { const i = x.ids[0], n = W.Q[i].ax[2], j = [...W.touch[i]].find(j => built.includes(j) && Math.abs(dot(W.Q[j].ax[2], n)) > .99); if(j === undefined || via[i]) return; const c = q => [0, 1, 2].map(k => (W.box[q].lo[k] + W.box[q].hi[k]) / 2), a = c(i), b = c(j), g = dot([a[0] - b[0], a[1] - b[1], a[2] - b[2]], n) < 0 ? -1 : 1, k = x.out.find(k => dot(W.dirs[k], n) * g > .99); if(k !== undefined) w[i] = W.dirs[k]; });
      steps.push({kind, parts:map ? S.flatMap(all) : S, look:S, show:rest, frame, way:w, via, node, times, to:(layer && p.dowel ? P.map((q, j) => j).filter(j => q0(P[j].name) === p.dowel || P[j].name === p.dowel).concat(to) : to).filter((x, n, a) => a.indexOf(x) === n).slice(0, 2), stage, many:to.length > 4 || (to.length > 3 && A[first] > .15 * Amax), twins:S.length > 1 ? (new Set(S.map(i => shape(P[i]))).size === 1 ? "same" : "") : "", pair:S.length === 2 && w[S[0]] && w[S[1]] && dot(w[S[0]], w[S[1]]) < -.9, lock:grp.some(x => x.lock)});
      built.push(...S);
    }
  };
  walk(list, 0, P.map((p, i) => i), 1, null);
  /* units are counted as they are built: a unit inside a unit comes first */
  { const seen = [...new Set(steps.map(s => s.node).filter(Boolean).concat(nodes.map(n => n.q)))], own = new Map(); steps.forEach((s, k) => { if(s.node) own.set(s.node, k); }); seen.sort((a, b) => own.get(a) - own.get(b));   /* by the last step of each */
    const to = new Map(seen.map((q, k) => [q, k + 1])); steps.forEach(s => { if(s.node) s.node = to.get(s.node); if(s.of) s.of = to.get(s.of); }); nodes.forEach(n => { n.q = to.get(n.q); }); nodes.sort((a, b) => a.q - b.q); }
  if(!model.part) first(model, steps, nodes, W.box);
  /* «does it turn?» after the last part of every moving unit */
  Object.keys(mv).forEach(k => { let s = null; steps.forEach(x => { if((x.put || x.parts).some(i => P[i].move === k)) s = x; }); if(s && (mv[k].spin || mv[k].step)) s.test = "turns"; else if(s && !s.test && typeof mv[k].open === "number") s.test = k === "steer" ? "steers" : mv[k].tab ? "slides" : "opens"; });
  const no = new Array(N).fill(0); let n = 0; steps.forEach(s => s.parts.forEach(i => { if(!no[i]) no[i] = ++n; })); P.forEach((p, i) => { if(!no[i]) no[i] = ++n; });
  const r = {steps, no, nodes, say, R}; kept.set(model, r); return r;
}
const q0 = n => String(n).replace(/[ab]$/, ""), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function plan(model, lang){
  const B = build(model), no = model.nos && model.nos.length === model.parts.length ? model.nos : B.no, L = TX[lang] || TX.en, P = model.parts, list = ids => {
    const v = [...new Set(ids.map(i => no[i]))].sort((a, b) => a - b), out = [];
    for(let i = 0; i < v.length; i++){ let j = i; while(j + 1 < v.length && v[j + 1] === v[j] + 1) j++; if(j - i >= 2){ out.push(v[i] + "–" + v[j]); i = j; } else out.push(String(v[i])); }
    return out.length > 1 ? out.slice(0, -1).join(", ") + L.and + out[out.length - 1] : out[0] || "";
  };
  const D = ids => (ids.length > 1 ? L.many1 : L.one) + " " + list(ids), G = ids => (ids.length > 1 ? L.many1g : L.oneg) + " " + list(ids), from = d => L.from[!d || d[1] > .7 ? "up" : d[1] < -.7 ? "down" : "side"];
  let said = "", yaw = 0;
  /* the side of the model we look at: it stays as it is until a part comes from behind; from below the model is laid on its head */
  const YAW = .62, sees = (y, d) => d[0] * Math.sin(YAW + y) + d[2] * Math.cos(YAW + y);
  B.steps.forEach((s, k) => { const d = s.dir ? s.dir : s.kind === "base" ? null : s.look.map(i => s.way[i]).find(v => v && Math.abs(v[1]) < .7), p = B.steps[k - 1]; if(!p || p.node !== s.node) yaw = 0; const was = yaw; s.flip = s.kind !== "base" && !s.tp && !(model.solo && s.kind === "unit") && s.look.every(i => s.way[i] && s.way[i][1] < -.7);
    if(d && sees(yaw, d) < (s.dir ? .3 : -.3) && !s.pair) yaw = [0, Math.PI / 2, -Math.PI / 2, Math.PI].reduce((a, y) => sees(y, d) > sees(a, d) + .01 ? y : a, 0); s.turn = yaw; s.turned = was !== yaw && !!p && p.node === s.node; if(s.fan) s.turn = -.35; });
  const steps = B.steps.map((s, k) => {
    const d = s.way[s.look[0]], nd = B.nodes[s.node - 1], fresh = s.node && (k === 0 || B.steps[k - 1].node !== s.node) && s.kind === "base", tx = [];
    const st = s.chain ? "" : s.kind === "unit" ? B.nodes[s.of - 1].st : s.stage, own = model.solo && (s.kind === "unit" ? B.say["put@" + B.nodes[s.of - 1].u] : B.say[st + "@" + B.R[s.look[0]].u] || B.say[st]), say = own ? null : st && B.say[st];
    const start = !k && B.nodes.length > 1; if(start) tx.push(L.first.replace("{N}", B.nodes.length));
    if(fresh && !(model.solo && !k)){ if(!start) tx.push(L.ub); if(s.times > 1) tx.push(L.ux.replace("{N}", s.times)); }
    if(say && s.kind !== "unit" && said !== st + s.node) tx.push(say[lang] || say.en); said = st + s.node;
    if(s.flip) tx.push(L.flip); else if(s.turned && s.kind !== "joint") tx.push(L.rot);
    const g = s.to.length ? s.to : s.show.slice(0, 1), W = s.kind === "base" ? "" : from(d);
    /* the kit's own full sentences: {D} parts, {Q} unit, {L} «number → letter» of engraved tiles */
    if(s.kind === "scheme" && !s.fan) tx.push(L.schemeU.replace("{N}", B.nodes.length)); else
    if(s.kind === "scheme") tx.push(L.scheme.replace("{N}", B.nodes.length).replace("{L}", s.tags.map(t => t.of ? L.node.replace("{q}", t.of) : L.one1 + " " + list(t.ids)).join(" → "))); else
    if(own) tx.push((own[lang] || own.en).replace("{D}", D(s.parts)).replace("{Q}", s.of || "").replace("{L}", s.parts.map(i => [no[i], ((P[i].marks || []).find(m => m.k === "text") || {}).text || ""]).sort((a, b) => a[0] - b[0]).map(x => x[0] + " → " + x[1]).join(", "))); else
    if(s.tp) tx.push((s.tp[lang] || s.tp.en).replace(/\{(\w)\}/g, (_, k) => k === "L" ? s.len : k === "n" ? s.n : k === "D" ? D(s.on) : s.fill[k])); else
    if(s.chain) tx.push(model.chain.join[lang] || model.chain.join.en); else
    if(s.kind === "run" && s.times > 1 && B.say["each@" + st]) tx.push((B.say["each@" + st][lang] || B.say["each@" + st].en).replace("{D}", D(s.parts)).replace("{n}", s.look.length)); else   /* {n} discs for each of the equal units */
    if(s.kind === "unit" && B.say["put@" + st]) tx.push((B.say["put@" + st][lang] || B.say["put@" + st].en).replace("{Q}", s.of + (s.n > 1 ? " (" + L.x.replace("{N}", s.n) + ")" : ""))); else
    tx.push((s.kind === "unit" ? (s.n > 1 ? L.ups : L.up).replace("{Q}", s.of + (s.n > 1 ? " (" + L.x.replace("{N}", s.n) + ")" : "")) : s.on2 ? L.onpins : L[s.kind]).replace("{T}", (g.length > 1 ? L.tom : L.to1) + " " + list(g)).replace("{D}", D(s.parts)).replace("{E}", s.parts.length > 1 ? "them" : "it").replace("{W}", W).replace("{G}", G(g)));
    if(!own && s.kind !== "unit" && s.parts.length > 1 && s.times < 2){ if(s.pair) tx.push(L.pair); else if(s.twins === "same") tx.push(L.same); }
    if(s.via && Object.keys(s.via).length) tx.push(L.bend); if(s.many && !own && s.kind !== "run" && s.kind !== "disc" && s.kind !== "shaft") tx.push(L.many); if(s.test && !own) tx.push(L[s.test]);
    const nm = nd && model.names && model.names[nd.u], say2 = !nm && nd && nd.st && B.say[nd.st], name = s.node ? L.node.replace("{q}", s.node) + (nd.times > 1 ? " · " + L.x.replace("{N}", nd.times) : "") + (nm ? " · " + (nm[lang] || nm.en) : "") : B.nodes.length ? s.kind === "scheme" ? L.plan : L.body : "";
    return Object.assign({}, s, s.tags ? {tags:s.tags.map(t => ({ids:t.ids, low:t.low, name:t.of ? (!s.fan && s.tags.length > 5 ? L.node[0] + "{q}" : L.tag || L.node).replace("{q}", t.of) : ""}))} : null, {unit:s.node ? "u" + s.node : "", title:name, sub:say2 ? (say2[lang] || say2.en).split(":")[0].split(".")[0] : "", text:tx.join(" ")});
  });
  const pz = steps.filter(s => s.parts.length && s.parts.every(i => /^piece\b/.test(P[i].name))); if(pz.length > 1){ const f = pz[0]; f.parts = pz.flatMap(s => s.parts); f.look = f.parts; f.kind = "puzzle"; f.text = L.puzzle.replace("{L}", list(f.parts)); f.way = {}; pz.slice(1).forEach(s => steps.splice(steps.indexOf(s), 1)); }
  steps.push({kind:"done", parts:[], look:[], put:[], to:[], show:P.map((p, i) => i), frame:P.map((p, i) => i), way:{}, node:0, title:"", text:L.done});
  /* first of all: every unit's parts in a pile of their own (kd-piles.js) */
  if(B.nodes.length){
    const byNo = (a, b) => no[a] - no[b], left = new Set(P.map((p, i) => i)), H = model.heaps || [], cap = s => s[0].toUpperCase() + s.slice(1);
    const heaps = ids => { const o = []; ids.sort(byNo).forEach(i => { const h = H.find(x => x[0].includes(P[i].stage)), n = h ? h[1][lang] || h[1].en : "", g = o.find(x => x.name === n); if(g) g.parts.push(i); else o.push({name:n, parts:[i]}); }); return o; };
    const piles = B.nodes.map((nd, q) => { const ids = [...new Set(steps.filter(s => s.node === q + 1).flatMap(s => s.parts))], nm = model.names && model.names[nd.u], sy = !nm && nd.st && B.say[nd.st], sub = nm ? nm[lang] || nm.en : sy ? (sy[lang] || sy.en).split(":")[0].split(".")[0] : ""; ids.forEach(i => left.delete(i)); return {name:L.node.replace("{q}", q + 1) + (nd.times > 1 ? " · " + L.x.replace("{N}", nd.times) : "") + (sub ? " · " + sub : ""), heaps:heaps(ids)}; });
    if(left.size) piles.push({name:cap(L.rest), heaps:heaps([...left])});
    steps.unshift({kind:"sort", piles, parts:[], look:[], put:[], to:[], show:[], frame:[], way:{}, node:0, title:L.sort, text:L.sortT.replace("{N}", piles.length)});
    if(B.picks) steps.splice(1, 0, {kind:"sort", piles:[], picks:B.picks.list.map(p => ({l:p.l, n:p.n, name:p.l ? p.l + " " + L.mm : L.whole, use:p.use[lang] || p.use.en})), parts:[], look:[], put:[], to:[], show:[], frame:[], way:{}, node:0, title:L.pick, text:L.pickT.replace("{N}", B.picks.all)});
  }
  return {steps, no, nodes:B.nodes, tx:L};
}
window.KDPlan = {plan, build, ready:m => kept.has(m), prime:(m, b) => { if(!kept.has(m)) kept.set(m, b); }, TX, wbox};
})();
