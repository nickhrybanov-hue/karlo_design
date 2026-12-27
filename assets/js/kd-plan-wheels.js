/* Karlo_design — what a sensible person builds first in the cars, motorcycles and bicycles (kd-plan.js reads it, kd-asm.js guarantees the free ways).
   KDStage[kind] = {rules:[[/part name/, stage, rank, unit?]], say:{stage:{ru, uk, en, fi}}}: first matching rule wins, small rank = early,
   unit = built on the table first and put in whole ($1 = the first group of the rule). Part names: studio-kits.js, STM fire() in studio-models.js. */
(() => {
"use strict";
const S = window.KDStage = window.KDStage || {}, say = (ru, uk, en, fi) => ({ru, uk, en, fi});

/* ---- cars: right side with its door → floor → plates across → left side → wheels → outside details ---- */
S.car = {rules:[
  [/^SR$/, "side", 1], [/^D\d*r$/, "door", 3], [/^KD\d*[tb]r$/, "rail", 2],
  [/^F$/, "floor", 4, "floor"], [/^AB\d[rl]$/, "axb", 5, "floor"],
  [/^WL\d$/, "wall", 6], [/^CW$/, "wall", 6],
  [/^BK$/, "hatch", 7], [/^K$/, "deck", 8], [/^FR$/, "body", 9], [/^R$/, "roof", 10],
  ...Array.from({length:9}, (_, i) => [new RegExp("^P" + i + "$"), "body", 7 + i]),
  [/^X[RLFNB]$/, "bed", 17, "bed"],
  [/^SL$/, "side2", 20, "left"], [/^D\d*l$/, "door", 22, "left"], [/^KD\d*[tb]l$/, "rail", 21, "left"],
  [/^FD[rl]$/, "fender", 28],
  [/^AX(\d)$/, "wheel", 30, "ax$1"], [/^W(\d)r$/, "wheel", 30.2, "ax$1"], [/^H(\d)r$/, "wheel", 30.4, "ax$1"], [/^W\dl$/, "wheel2", 32], [/^H\dl$/, "wheel2", 33],
  [/^B[FRU]$/, "bumper", 40], [/^HL/, "light", 42], [/^SPW$/, "spare", 44], [/^SPH$/, "spare", 45],
  [/^LB1$/, "bar", 46], [/^LB2$/, "bar", 47], [/^TS0$/, "sign", 46], [/^TS$/, "sign", 47],
  [/^RK[rl]$/, "rack", 48, "rack"], [/^RB\d$/, "rack", 48.5, "rack"],
  [/^EX[rl]?$/, "exhaust", 50], [/^WS[rl]$/, "wing", 52], [/^WG$/, "wing", 53],
  [/^TT$/, "turn", 60], [/^LC[rl]$/, "turn", 61], [/^LS$/, "rest", 62],
  [/^LR[rl]$/, "ladder", 64], [/^LP$/, "pin", 66], [/^LG\d+$/, "rung", 68]
], say:{
  side:say("🚗 Правый борт.", "🚗 Правий борт.", "🚗 The right side.", "🚗 Oikea kylki."),
  side2:say("🚗 Левый борт с дверью.", "🚗 Лівий борт із дверима.", "🚗 The left side with its door.", "🚗 Vasen kylki ovineen."),
  door:say("🚪 Дверь: язычки — в вырезы планок, изнутри.", "🚪 Двері: язички — у вирізи планок, зсередини.", "🚪 The door: its tongues go into the cut-outs of the strips, from the inside.", "🚪 Ovi: kielekkeet listojen koloihin, sisäpuolelta."),
  rail:say("🚪 Планки для двери: вставляй их изнутри наружу.", "🚪 Планки для дверей: вставляй їх зсередини назовні.", "🚪 Strips for the door: push them through from the inside out.", "🚪 Oven listat: työnnä ne sisältä ulospäin."),
  floor:say("🟫 Пол машины.", "🟫 Підлога машини.", "🟫 The floor of the car.", "🟫 Auton pohja."),
  axb:say("🔘 Держатели осей.", "🔘 Тримачі осей.", "🔘 These hold the axles.", "🔘 Akselien pitimet."),
  wall:say("🧱 Стенка внутри машины.", "🧱 Стінка всередині машини.", "🧱 A wall inside the car.", "🧱 Väliseinä auton sisälle."),
  hatch:say("🚪 Задняя дверца: язычки — в круглые дырочки.", "🚪 Задні дверцята: язички — у круглі дірочки.", "🚪 The back hatch: its tongues go into the round holes.", "🚪 Takaluukku: kielekkeet pyöreisiin reikiin."),
  deck:say("🟫 Крыша кузова.", "🟫 Дах кузова.", "🟫 The top of the body.", "🟫 Korin katto."),
  roof:say("🟫 Крыша кабины.", "🟫 Дах кабіни.", "🟫 The roof of the cab.", "🟫 Ohjaamon katto."),
  body:say("🚙 Кузов.", "🚙 Кузов.", "🚙 The body.", "🚙 Kori."),
  bed:say("🚚 Кузов самосвала: он поднимается.", "🚚 Кузов самоскида: він піднімається.", "🚚 The dump bed: it tips up.", "🚚 Kippilava: se nousee ylös."),
  fender:say("🛞 Крылья над большими колёсами.", "🛞 Крила над великими колесами.", "🛞 Fenders over the big wheels.", "🛞 Lokasuojat isojen pyörien päälle."),
  wheel:say("🛞 Колесо на оси.", "🛞 Колесо на осі.", "🛞 A wheel on its axle.", "🛞 Pyörä akselilla."),
  wheel2:say("🛞 Колёса с другой стороны.", "🛞 Колеса з іншого боку.", "🛞 The wheels on the other side.", "🛞 Pyörät toiselle puolelle."),
  bumper:say("🚗 Бампер.", "🚗 Бампер.", "🚗 The bumper.", "🚗 Puskuri."),
  light:say("💡 Фары.", "💡 Фари.", "💡 The headlights.", "💡 Ajovalot."),
  spare:say("🛞 Запасное колесо.", "🛞 Запасне колесо.", "🛞 The spare wheel.", "🛞 Varapyörä."),
  bar:say("🚨 Мигалка на крыше.", "🚨 Мигалка на даху.", "🚨 The flashing light on the roof.", "🚨 Vilkkuvalo katolle."),
  sign:say("🚕 Табличка «Такси».", "🚕 Табличка «Таксі».", "🚕 The taxi sign.", "🚕 Taksikyltti."),
  rack:say("🧳 Багажник на крышу.", "🧳 Багажник на дах.", "🧳 The roof rack.", "🧳 Kattoteline."),
  exhaust:say("💨 Выхлопная труба.", "💨 Вихлопна труба.", "💨 The exhaust pipe.", "💨 Pakoputki."),
  wing:say("🏁 Спойлер.", "🏁 Спойлер.", "🏁 The spoiler.", "🏁 Spoileri."),
  turn:say("🪜 Подставка для лестницы.", "🪜 Підставка для драбини.", "🪜 The stand for the ladder.", "🪜 Tikkaiden jalusta."),
  rest:say("🪜 На эту опору ляжет лестница.", "🪜 На цю опору ляже драбина.", "🪜 The ladder will rest on this.", "🪜 Tikkaat lepäävät tämän päällä."),
  ladder:say("🪜 Лестница.", "🪜 Драбина.", "🪜 The ladder.", "🪜 Tikkaat."),
  rung:say("🪜 Ступеньки.", "🪜 Щаблі.", "🪜 The rungs.", "🪜 Askelmat."),
  pin:say("📌 Эта планка держит лестницу: на ней она поднимается.", "📌 Ця планка тримає драбину: на ній вона піднімається.", "📌 This strip holds the ladder: it tips up on it.", "📌 Tämä tanko pitää tikkaat: niiden varassa ne nousevat.")
}};

/* ---- motorcycles and bicycles: right frame → spacers, bag or fender, seat, rear wheel → left frame with the stand → steering (from above the crown with the
   handlebar, from below the strip with the fender) → fork, front wheel → engine and exhaust, or chain and pedals → bags, sidecar, lights ---- */
const TWO = [
  [/^FR$/, "frame", 1], [/^SP\d$/, "spacer", 2], [/^BG$/, "bag", 3], [/^FB$/, "fender", 3, "tail"],
  [/^PP\d$/, "seatpin", 5], [/^ST\d$/, "post", 6],
  [/^AXR$/, "rear", 8, "rear"], [/^WR\d$/, "rear", 8.4, "rear"],
  [/^FL$/, "frame2", 14, "left"], [/^KP$/, "stand", 14.4, "left"], [/^KW$/, "stand", 14.6, "left"],
  [/^HDt$/, "ring", 20],
  [/^CT$/, "crown", 21, "head"], [/^HB$/, "bar", 21.2, "head"], [/^DB[rl]$/, "bar", 21.4, "head"], [/^LB$/, "lamp", 21.6, "head"], [/^LP$/, "lamp", 21.8, "head"],
  [/^STC$/, "steer", 23, "low"], [/^CB$/, "crown2", 23.3, "low"], [/^HDb$/, "ring", 23.6, "low"],
  [/^AXF$/, "axle", 25, "front"], [/^WF\d$/, "front", 25.2, "front"], [/^FH[rl]$/, "hub", 25.4, "front"], [/^FK[rl]$/, "fork", 25.6, "front"], [/^PG1/, "peg", 30],
  [/^T[C][rl]$/, "arm", 31], [/^TP[rl]$/, "pedal", 32], [/^TW[rl]$/, "rearout", 33],
  [/^SS\d$/, "seat", 35], [/^SC\d$/, "seat", 36], [/^RB$/, "bar2", 37],
  [/^EN[rl]$/, "engine", 40], [/^FP$/, "pegs", 41], [/^EXW$/, "exhaust", 42], [/^EX$/, "exhaust", 43], [/^KS$/, "leg", 45],
  [/^SPR$/, "gear", 46], [/^AXC\d$/, "crank", 47], [/^CR\d$/, "gear2", 48], [/^CH$/, "chain", 45.5], [/^CA\d[rl]$/, "arm", 50], [/^PD\d[rl]$/, "pedal", 51], [/^PG0/, "peg", 52],
  [/^BGS$/, "case0", 55], [/^X[RLFNB]([rl])$/, "case", 56, "case$1"], [/^X[RLFNB]$/, "box", 57, "box"],
  [/^PB$/, "blue", 3.2, "tail"], [/^PL[rl]$/, "blue", 3.4, "tail"],
  [/^SR\d$/, "strut", 65], [/^SCi$/, "boat", 66, "boat"], [/^SC[FN]$/, "boat", 66.3, "boat"], [/^SCo$/, "boat", 66.6, "boat"], [/^AXS$/, "boatw", 68], [/^SCW$/, "boatw", 69]
], TSAY = {
  frame:say("🏍 Правая половина рамы.", "🏍 Права половина рами.", "🏍 The right half of the frame.", "🏍 Rungon oikea puoli."),
  frame2:say("🏍 Левая половина рамы.", "🏍 Ліва половина рами.", "🏍 The left half of the frame.", "🏍 Rungon vasen puoli."),
  spacer:say("🔗 Перемычки: они соединят две половины рамы.", "🔗 Перемички: вони з'єднають дві половини рами.", "🔗 These bridges join the two halves of the frame.", "🔗 Välikappaleet yhdistävät rungon puolet."),
  bag:say("👜 Сумка в раме: надень её на перемычки.", "👜 Сумка в рамі: надінь її на перемички.", "👜 The frame bag: slide it on the bridges.", "👜 Runkolaukku: pujota se välikappaleille."),
  fender:say("🛞 Крыло над задним колесом.", "🛞 Крило над заднім колесом.", "🛞 The fender over the rear wheel.", "🛞 Takapyörän lokasuoja."),
  seatpin:say("📌 Эта планка держит сиденье.", "📌 Ця планка тримає сидіння.", "📌 This strip holds the seat.", "📌 Tämä tanko pitää satulan."),
  post:say("🪑 Стойка сиденья: надень её на планку.", "🪑 Стійка сидіння: надінь її на планку.", "🪑 The seat post: slide it on the strip.", "🪑 Satulatolppa: pujota se tangolle."),
  rear:say("🛞 Заднее колесо на оси.", "🛞 Заднє колесо на осі.", "🛞 The rear wheel on its axle.", "🛞 Takapyörä akselilla."),
  stand:say("🦵 Ось для подножки.", "🦵 Вісь для підніжки.", "🦵 The pin for the kickstand.", "🦵 Seisontatuen akseli."),
  leg:say("🦵 Подножка: на ней он стоит.", "🦵 Підніжка: на ній він стоїть.", "🦵 The kickstand: it keeps it standing.", "🦵 Seisontatuki: sen varassa se pysyy pystyssä."),
  ring:say("⭕ Кольцо, в котором поворачивается руль.", "⭕ Кільце, у якому повертається кермо.", "⭕ The ring in which the steering turns.", "⭕ Rengas, jossa ohjaus kääntyy."),
  crown:say("🧩 Верхняя часть руля.", "🧩 Верхня частина керма.", "🧩 The top of the steering.", "🧩 Ohjauksen yläosa."),
  crown2:say("🧩 Нижняя часть руля.", "🧩 Нижня частина керма.", "🧩 The lower part of the steering.", "🧩 Ohjauksen alaosa."),
  bar:say("🏍 Руль.", "🏍 Кермо.", "🏍 The handlebar.", "🏍 Ohjaustanko."),
  bar2:say("🚲 Второй руль.", "🚲 Друге кермо.", "🚲 The second handlebar.", "🚲 Toinen ohjaustanko."),
  lamp:say("💡 Фара.", "💡 Фара.", "💡 The headlight.", "💡 Ajovalo."),
  steer:say("🔄 Стержень руля: на нём всё поворачивается.", "🔄 Стрижень керма: на ньому все повертається.", "🔄 The steering strip: everything turns on it.", "🔄 Ohjausakseli: kaikki kääntyy sen varassa."),
  fork:say("🍴 Вилка: надень её на ось с двух сторон.", "🍴 Вилка: надінь її на вісь з двох боків.", "🍴 The fork: put it on the axle from both sides.", "🍴 Haarukka: pujota se akselille molemmilta puolilta."),
  front:say("🛞 Переднее колесо: надень его на середину оси.", "🛞 Переднє колесо: надінь його на середину осі.", "🛞 The front wheel: slide it to the middle of the axle.", "🛞 Etupyörä: pujota se akselin keskelle."),
  hub:say("⚪ Кружочки по бокам колеса.", "⚪ Кружечки з боків колеса.", "⚪ The discs beside the wheel.", "⚪ Kiekot pyörän molemmin puolin."),
  axle:say("➡️ Ось переднего колеса.", "➡️ Вісь переднього колеса.", "➡️ The axle of the front wheel.", "➡️ Etupyörän akseli."),
  rearout:say("🛞 Задние колёса.", "🛞 Задні колеса.", "🛞 The rear wheels.", "🛞 Takapyörät."),
  peg:say("🔩 Упоры для трюков.", "🔩 Упори для трюків.", "🔩 The pegs for tricks.", "🔩 Temppututit."),
  seat:say("🪑 Сиденье.", "🪑 Сидіння.", "🪑 The seat.", "🪑 Satula."),
  engine:say("⚙️ Мотор.", "⚙️ Мотор.", "⚙️ The engine.", "⚙️ Moottori."),
  pegs:say("👟 Подставка для ног: она держит мотор.", "👟 Підставка для ніг: вона тримає мотор.", "👟 The footrest: it holds the engine.", "👟 Jalkatappi: se pitää moottorin paikallaan."),
  exhaust:say("💨 Выхлопная труба.", "💨 Вихлопна труба.", "💨 The exhaust pipe.", "💨 Pakoputki."),
  gear:say("⚙️ Маленькая звёздочка.", "⚙️ Маленька зірочка.", "⚙️ The small chain wheel.", "⚙️ Pieni ratas."),
  gear2:say("⚙️ Большая звёздочка.", "⚙️ Велика зірочка.", "⚙️ The big chain wheel.", "⚙️ Iso ratas."),
  crank:say("➡️ Ось педалей.", "➡️ Вісь педалей.", "➡️ The axle of the pedals.", "➡️ Poljinten akseli."),
  chain:say("⛓️ Цепь: она держится на раме, а звёздочки будут крутиться в её окошках.", "⛓️ Ланцюг: він тримається на рамі, а зірочки крутитимуться в його віконцях.", "⛓️ The chain: it is held by the frame, the chain wheels will turn in its windows.", "⛓️ Ketju: se on kiinni rungossa, ja rattaat pyörivät sen aukoissa."),
  arm:say("🦶 Рычаги педалей.", "🦶 Важелі педалей.", "🦶 The arms of the pedals.", "🦶 Poljinten kammet."),
  pedal:say("🦶 Педали.", "🦶 Педалі.", "🦶 The pedals.", "🦶 Polkimet."),
  case0:say("📌 На этой планке висят сумки.", "📌 На цій планці висять сумки.", "📌 The side cases hang on this strip.", "📌 Sivulaukut roikkuvat tässä tangossa."),
  case:say("🧳 Боковая сумка.", "🧳 Бічна сумка.", "🧳 A side case.", "🧳 Sivulaukku."),
  box:say("🧺 Ящик для вещей.", "🧺 Ящик для речей.", "🧺 A box for your things.", "🧺 Tavaralaatikko."),
  blue:say("🚨 Мигалки.", "🚨 Мигалки.", "🚨 The flashing lights.", "🚨 Vilkkuvalot."),
  strut:say("🔗 Эти планки держат коляску.", "🔗 Ці планки тримають коляску.", "🔗 These strips hold the sidecar.", "🔗 Nämä tangot pitävät sivuvaunun."),
  boat:say("🛥 Коляска.", "🛥 Коляска.", "🛥 The sidecar.", "🛥 Sivuvaunu."),
  boatw:say("🛞 Колесо коляски.", "🛞 Колесо коляски.", "🛞 The wheel of the sidecar.", "🛞 Sivuvaunun pyörä.")
};
S.moto = {rules:TWO, say:TSAY};
S.bike = {rules:TWO, say:Object.assign({}, TSAY, {
  frame:say("🚲 Правая половина рамы.", "🚲 Права половина рами.", "🚲 The right half of the frame.", "🚲 Rungon oikea puoli."),
  frame2:say("🚲 Левая половина рамы.", "🚲 Ліва половина рами.", "🚲 The left half of the frame.", "🚲 Rungon vasen puoli."),
  bar:say("🚲 Руль.", "🚲 Кермо.", "🚲 The handlebar.", "🚲 Ohjaustanko.")})};
})();
