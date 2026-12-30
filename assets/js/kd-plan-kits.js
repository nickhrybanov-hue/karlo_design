/* Karlo_design — what a sensible person builds first (owner, Dec 23: «деталька за деталькой, узел за узлом»), for the kits that do not say it themselves:
   house, dino, plane, tree, lamp, tank. Read by kd-plan.js: KDStage[kind] = {rules:[[/part name/, stage, rank, unit?]…], say:{stage:{ru, uk, en, fi}}}.
   First rule that fits wins; small rank = built early. unit = a thing built on the table and put in whole ($1 = first group of the name); parts of one unit
   keep one rank span with nobody else's rank in between, otherwise the engine takes it for something built in several goes. kd-asm.js has the last word:
   what cannot go in at its rank goes in where its way is free. `say`: what stands before the first «:» or «.» is also the name of the unit. */
(() => {
"use strict";
const T = (ru, uk, en, fi) => ({ru, uk, en, fi});
const S = window.KDStage = window.KDStage || {};

S.house = {rules:[
  /* walls round the back wall, then what hangs on them, the door, the floor under it all, the roof, the chimney */
  [/^WB$/, "walls", 1], [/^WR$/, "walls", 2], [/^WL$/, "walls", 3], [/^WF$/, "walls", 4],
  [/^ED$/, "terrace", 5, "terrace"], [/^EL\d$/, "terrace", 5.1, "terrace"],
  [/^SC\d$/, "stack", 6, "stack"], [/^SF$/, "stack", 6.1, "stack"], [/^SK$/, "stack", 6.2, "stack"], [/^SP\d$/, "stack", 6.3, "stack"],
  [/^BF$/, "balcony", 6, "balcony"], [/^B[CS]\d$/, "balcony", 6.1, "balcony"], [/^BR$/, "balcony", 6.2, "balcony"],
  [/^DK\d?$/, "canopy", 7], [/^D\d$/, "door", 8], [/^B[ab]?$/, "floor", 9],
  [/^ST\d$/, "steps", 10], [/^LT$/, "arbor", 11], [/^LA$/, "arbor", 11.1],
  [/^CB\d$/, "awning", 12], [/^CR$/, "awning", 12.1], [/^PB\d$/, "porch", 12], [/^HB[12]$/, "awning", 12], [/^PR$/, "porch", 12.1], [/^HR$/, "awning", 12.1],
  [/^CW$/, "carport", 13],
  [/^BB\d$/, "gable", 14.2], [/^R1b$/, "roof", 14], [/^R1f$/, "roof", 14.1], [/^R2[fb]$/, "roof", 14.3], [/^(RF|SL)[ab]?$/, "roof", 14], [/^RG$/, "ridge", 15], [/^HB$/, "beam", 15.5],
  [/^CH\d$/, "chimney", 17, "chimney"], [/^CHF\d$/, "chimney", 17.1, "chimney"], [/^CHC$/, "chimney", 17.2]
], say:{
  walls:T("🧱 Стены: ставим одну за другой.", "🧱 Стіни: ставимо одну за одною.", "🧱 The walls: one after another.", "🧱 Seinät: yksi kerrallaan."),
  terrace:T("🪵 Терраса у входа.", "🪵 Тераса біля входу.", "🪵 The terrace by the door.", "🪵 Terassi oven edessä."),
  balcony:T("🌷 Балкон.", "🌷 Балкон.", "🌷 The balcony.", "🌷 Parveke."),
  canopy:T("☂️ Козырёк: он держит дверь сверху.", "☂️ Козирок: він тримає двері зверху.", "☂️ The canopy: it holds the door at the top.", "☂️ Katos: se pitää ovea ylhäältä."),
  door:T("🚪 Дверь: её шип входит в круглую дырочку над проёмом.", "🚪 Двері: їхній шип входить у круглу дірочку над отвором.", "🚪 The door: its peg goes into the round hole above the opening.", "🚪 Ovi: sen tappi menee pyöreään reikään oviaukon yläpuolella."),
  floor:T("🏠 Пол: он держит все стены вместе.", "🏠 Підлога: вона тримає всі стіни разом.", "🏠 The floor: it holds all the walls together.", "🏠 Lattia: se pitää kaikki seinät yhdessä."),
  steps:T("👣 Крыльцо у двери.", "👣 Ґанок біля дверей.", "👣 The front steps.", "👣 Portaat oven edessä."),
  arbor:T("🌿 Навес над входом.", "🌿 Навіс над входом.", "🌿 The shade over the entrance.", "🌿 Varjokatos sisäänkäynnin yllä."),
  awning:T("☔ Навес над входом.", "☔ Навіс над входом.", "☔ The roof over the entrance.", "☔ Sisäänkäynnin katos."),
  porch:T("🚶 Крыльцо с крышей.", "🚶 Ґанок із дахом.", "🚶 The porch with its roof.", "🚶 Kuisti ja sen katto."),
  carport:T("🚗 Навес для машины.", "🚗 Навіс для машини.", "🚗 The carport.", "🚗 Autokatos."),
  gable:T("✨ Украшения на краю крыши.", "✨ Прикраси на краю даху.", "✨ The trim on the edge of the roof.", "✨ Katon reunan koristeet."),
  roof:T("🏠 Крыша.", "🏠 Дах.", "🏠 The roof.", "🏠 Katto."),
  ridge:T("🐴 Конёк: самый верх крыши.", "🐴 Гребінь: самий верх даху.", "🐴 The ridge: the very top of the roof.", "🐴 Harja: katon ylin kohta."),
  beam:T("🪝 Балка под крышей.", "🪝 Балка під дахом.", "🪝 The beam under the roof.", "🪝 Palkki katon alla."),
  stack:T("🧱 Большая труба.", "🧱 Великий димар.", "🧱 The big chimney.", "🧱 Iso savupiippu."),
  chimney:T("💨 Труба.", "💨 Димар.", "💨 The chimney.", "💨 Savupiippu.")
}};

S.dino = {rules:[
  [/^BD$/, "spine", 1], [/^SHf$/, "wings", 2, "wings"], [/^WI[RL]$/, "wings", 2.1, "wings"], [/^SHb$/, "wings", 2.2, "wings"], [/^RB\d+$/, "ribs", 3],
  [/^SFtail$/, "tail", 4], [/^CHtailr$/, "tail", 4.1], [/^SPtail$|^TAIL$|^HUSPtail/, "tail", 4.2, "tail"], [/^CHtaill$/, "tail", 4.3],
  [/^SFjaw$/, "jaw", 5], [/^CHjawr$/, "jaw", 5.1], [/^JAW$|^SPjaw$|^HUSPjaw/, "jaw", 5.2, "jaw"], [/^CHjawl$/, "jaw", 5.3],
  [/^SL0$|^LG0r$/, "legB", 6, "legB"], [/^HUSL0/, "legB", 6.05], [/^LG0l$/, "legB", 6.1], [/^SL1$|^LG1r$/, "legF", 7, "legF"], [/^HUSL1/, "legF", 7.05], [/^LG1l$/, "legF", 7.1]
], say:{
  spine:T("🦴 Спина и голова.", "🦴 Спина і голова.", "🦴 The back and the head.", "🦴 Selkä ja pää."),
  wings:T("🪽 Крылья на плечах: они машут.", "🪽 Крила на плечах: вони махають.", "🪽 The wings in their shoulders: they flap.", "🪽 Siivet hartioissa: ne räpyttävät."),
  ribs:T("🦖 Рёбра: с ними он становится объёмным.", "🦖 Ребра: з ними він стає об'ємним.", "🦖 The ribs: they give it a round body.", "🦖 Kylkiluut: ne tekevät vartalosta pyöreän."),
  tail:T("🦎 Хвост: он будет качаться.", "🦎 Хвіст: він буде гойдатися.", "🦎 The tail: it will swing.", "🦎 Häntä: se heiluu."),
  jaw:T("🦷 Пасть: она будет открываться.", "🦷 Паща: вона буде відкриватися.", "🦷 The mouth: it will open.", "🦷 Suu: se aukeaa."),
  legB:T("🦵 Задние ноги.", "🦵 Задні ноги.", "🦵 The back legs.", "🦵 Takajalat."),
  legF:T("🐾 Передние ноги.", "🐾 Передні ноги.", "🐾 The front legs.", "🐾 Etujalat.")
}};

S.plane = {rules:[
  [/^FU[ab]?$/, "body", 1], [/^BH\d$/, "ribs", 2], [/^LY1[rl]$/, "skin", 3], [/^LY2[rl]$/, "skin", 3.1], [/^EN[rl]$/, "jets", 6],
  [/^WG0[ab]$/, "wing", 4, "wing"], [/^WG0$/, "wing", 4], [/^WG1[ab]?$/, "topwing", 5, "topwing"], [/^SR\d[rl]$/, "topwing", 5.1, "topwing"], [/^MS[rl]$/, "rockets", 6],
  [/^ST$/, "stub", 7], [/^PW$/, "wall", 7.3, "under"], [/^FL([rl])$/, "floats", 7.4, "under"], [/^F[OI]([rl])$/, "floats", 7.41, "under"], [/^FP\d[oi]([rl])$/, "stops", 7.42, "under"],
  [/^SK([rl])$/, "skids", 7.5, "skid$1"], [/^SC([rl])$/, "stops2", 7.51, "skid$1"], [/^[CN]C[rl]$/, "cheeks", 1.5], [/^GL([rl])$/, "gear", 8, "leg$1"], [/^GC([rl])$/, "stops2", 8.01, "leg$1"],
  [/^AXwheels$|^WHwheelsr$/, "wheels", 8.1, "wheels"], [/^HUAXwheels-(FU[ab]?|GLr|GCr|CCr)$/, "hubs", 8.1, "wheels"], [/^HUAXwheels-(GLl|GCl|CCl)$/, "hubs", 8.15], [/^WHwheelsl$/, "wheels", 8.2], [/^AXwheelsN$|^WHwheelsNr$/, "nosewheel", 8.3, "nosewheel"], [/^HUAXwheelsN-/, "hubs", 8.3, "nosewheel"], [/^WHwheelsNl$/, "nosewheel", 8.4],
  [/^EL$/, "tail", 9],
  ...["0r", "0l", "1r", "1l"].flatMap((q, n) => ["SX", "WS", "HUSX", "EP", "PR", "SN"].map((a, k) => [new RegExp("^" + a + "prop" + q + "(-|$)"), "engine", 10 + n * .1 + k * .01, "engine" + q])),   /* one whole engine after another */
  [/^SXprop$/, "prop", 11, "prop"], [/^WSprop$/, "prop", 11.1, "prop"], [/^HUSXprop/, "hubs", 11.2, "prop"], [/^NP$/, "prop", 11.3, "prop"], [/^PRprop$/, "prop", 11.4, "prop"], [/^SNprop$/, "prop", 11.5, "prop"],
  [/^T[SR]$/, "tailrotor", 2.5, "tailrotor"], [/^HUTS/, "hubs", 2.5, "tailrotor"], [/^TW$/, "tailrotor", 2.6],
  [/^MS$/, "rotor", 13, "rotor"], [/^HUMS/, "hubs", 13.1, "rotor"], [/^WS$/, "rotor", 13.2, "rotor"], [/^RF$/, "rotor", 13.3, "rotor"], [/^RT$/, "rotor", 13.4, "rotor"], [/^HB$/, "rotor", 13.5, "rotor"]
], say:{
  hubs:T("⚪ Круглая втулка: до ступеньки вала. Она крутится в круглом отверстии.", "⚪ Кругла втулка: до сходинки вала. Вона крутиться в круглому отворі.", "⚪ A round hub: up to the step of the shaft. It turns in the round hole.", "⚪ Pyöreä napa: akselin olakkeeseen asti. Se pyörii pyöreässä reiässä."),
  body:T("✈️ Корпус: на нём держится всё.", "✈️ Корпус: на ньому тримається все.", "✈️ The body: everything sits on it.", "✈️ Runko: kaikki kiinnittyy siihen."),
  ribs:T("🦴 Рёбра корпуса.", "🦴 Ребра корпусу.", "🦴 The ribs of the body.", "🦴 Rungon kaaret."),
  skin:T("🛡️ Бока корпуса.", "🛡️ Боки корпусу.", "🛡️ The sides of the body.", "🛡️ Rungon kyljet."),
  wing:T("🛫 Крыло.", "🛫 Крило.", "🛫 The wing.", "🛫 Siipi."),
  topwing:T("🛩️ Верхнее крыло со стойками.", "🛩️ Верхнє крило зі стійками.", "🛩️ The top wing and its struts.", "🛩️ Yläsiipi ja sen tuet."),
  rockets:T("🚀 Ракеты под крылом.", "🚀 Ракети під крилом.", "🚀 The rockets under the wing.", "🚀 Raketit siiven alla."),
  jets:T("🔥 Двигатели под крылом.", "🔥 Двигуни під крилом.", "🔥 The engines under the wing.", "🔥 Moottorit siiven alla."),
  stub:T("🔩 Площадка снизу: к ней крепятся опоры.", "🔩 Майданчик знизу: до нього кріпляться опори.", "🔩 The plate at the bottom: it holds the legs.", "🔩 Alalevy: siihen kiinnittyvät jalat."),
  floats:T("🌊 Поплавки: у каждого три слоя на зубочистках.", "🌊 Поплавці: у кожного три шари на зубочистках.", "🌊 The floats: three layers each, on toothpicks.", "🌊 Kellukkeet: kummassakin kolme kerrosta hammastikuilla."),
  stops:T("🛑 Ограничители на стойки, с двух сторон. Нижний край стоит на поплавке, верхний упрётся в площадку: стойка не пройдёт насквозь.", "🛑 Обмежувачі на стійки, з двох боків. Нижній край стоїть на поплавці, верхній упреться в майданчик: стійка не пройде наскрізь.", "🛑 Stops on the posts, on both sides. The lower end stands on the float, the upper end meets the plate: the post cannot go through.", "🛑 Rajoittimet tukiin, molemmin puolin. Alapää seisoo kellukkeella, yläpää osuu levyyn: tuki ei mene läpi."),
  wall:T("🧱 Перегородка между поплавками: она держит их ровно.", "🧱 Перегородка між поплавцями: вона тримає їх рівно.", "🧱 The partition between the floats: it keeps them straight.", "🧱 Väliseinä kellukkeiden välissä: se pitää ne suorassa."),
  skids:T("⛷️ Лыжи: на них он стоит.", "⛷️ Лижі: на них він стоїть.", "⛷️ The skids: it stands on them.", "⛷️ Jalakset: se seisoo niiden päällä."),
  stops2:T("🛑 Второй слой: он упрётся верхним краем и не даст стойке пройти насквозь.", "🛑 Другий шар: він упреться верхнім краєм і не дасть стійці пройти наскрізь.", "🛑 The second layer: its upper edge is the stop: it does not let the leg go through.", "🛑 Toinen kerros: sen yläreuna pysäyttää eikä päästä jalkaa läpi."),
  cheeks:T("🛡️ Щёки стойки колеса: по одной с каждой стороны, на зубочистках.", "🛡️ Щоки стійки колеса: по одній з кожного боку, на зубочистках.", "🛡️ The cheeks of the wheel leg: one on each side, on toothpicks.", "🛡️ Pyörän jalan posket: yksi kummallekin puolelle, hammastikuilla."),
  gear:T("🦿 Стойки для колёс: шип сверху, плечи упираются.", "🦿 Стійки для коліс: шип зверху, плечі впираються.", "🦿 The legs for the wheels: the tab on top, the shoulders are the stop.", "🦿 Pyörien jalat: tappi ylhäällä, olakkeet pysäyttävät."),
  wheels:T("🛞 Колёса на оси.", "🛞 Колеса на осі.", "🛞 The wheels on their axle.", "🛞 Pyörät akselilla."),
  nosewheel:T("🛞 Маленькие колёса спереди.", "🛞 Маленькі колеса спереду.", "🛞 The small wheels at the front.", "🛞 Pienet pyörät edessä."),
  tail:T("🪶 Крылышки на хвосте: они качаются.", "🪶 Крильця на хвості: вони гойдаються.", "🪶 The little wings on the tail: they tilt.", "🪶 Pyrstön pikkusiivet: ne kallistuvat."),
  engine:T("⚙️ Мотор с винтом.", "⚙️ Мотор із гвинтом.", "⚙️ An engine with its propeller.", "⚙️ Moottori ja potkuri."),
  prop:T("🌀 Винт.", "🌀 Гвинт.", "🌀 The propeller.", "🌀 Potkuri."),
  tailrotor:T("🌀 Маленький винт на хвосте.", "🌀 Маленький гвинт на хвості.", "🌀 The small rotor on the tail.", "🌀 Pieni roottori pyrstössä."),
  rotor:T("🚁 Большой винт.", "🚁 Великий гвинт.", "🚁 The big rotor.", "🚁 Iso roottori.")
}};

S.tree = {rules:[
  [/^BT$/, "stand", 1], [/^BS[rl]$/, "stand", 1.1], [/^BF$/, "stand", 1.2], [/^BK$/, "stand", 1.3],
  [/^TA$/, "tree", 2], [/^TB$/, "tree", 2.1], [/^HU$/, "hub", 2.9], [/^WS$/, "ring", 3], [/^SR$/, "star", 4]
], say:{
  stand:T("🎁 Подставка.", "🎁 Підставка.", "🎁 The stand.", "🎁 Jalusta."),
  tree:T("🎄 Ёлка: две половинки крест-накрест.", "🎄 Ялинка: дві половинки навхрест.", "🎄 The tree: two halves crossed.", "🎄 Kuusi: kaksi puolikasta ristiin."),
  hub:T("⚙️ Круглая втулка на ствол снизу до упора: ёлка на ней крутится.", "⚙️ Кругла втулка на стовбур знизу до упору: ялинка на ній крутиться.", "⚙️ The round hub on the trunk from below, up to the stop: the tree turns on it.", "⚙️ Pyöreä holkki runkoon alhaalta vasteeseen asti: kuusi pyörii sen varassa."),
  ring:T("🔒 Кольцо снизу: ёлка не выпадет.", "🔒 Кільце знизу: ялинка не випаде.", "🔒 The ring at the bottom: the tree cannot fall out.", "🔒 Rengas alhaalla: kuusi ei putoa."),
  star:T("⭐ Верхушка.", "⭐ Верхівка.", "⭐ The top.", "⭐ Latva.")
}};

S.lamp = {rules:[
  [/^CKr$/, "box", 1], [/^TP$/, "box", 1.1], [/^S[FB]$/, "box", 1.2], [/^NB$/, "board", 1.3], [/^CKl$/, "box", 1.4],
  [/^GL$/, "back", 2], [/^LY2$/, "picture", 3], [/^LY1$/, "picture", 3.1], [/^LY0$/, "picture", 3.2], [/^LY\d$/, "picture", 3]
], say:{
  box:T("📦 Подставка: в ней будет свет.", "📦 Підставка: у ній буде світло.", "📦 The base: the light goes in here.", "📦 Jalusta: valo tulee tähän."),
  board:T("🏷️ Табличка: она откидывается.", "🏷️ Табличка: вона відкидається.", "🏷️ The sign: it tips open.", "🏷️ Kyltti: se kääntyy auki."),
  back:T("🌙 Задняя стенка.", "🌙 Задня стінка.", "🌙 The back wall.", "🌙 Takaseinä."),
  picture:T("🖼️ Картина: слой за слоем.", "🖼️ Картина: шар за шаром.", "🖼️ The picture: layer by layer.", "🖼️ Kuva: kerros kerrokselta.")
}};

/* the tank says its order itself (kd-tank.js: seq, stage, unit on every part) */
})();
