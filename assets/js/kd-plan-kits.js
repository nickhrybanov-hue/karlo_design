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
  [/^EL\d$/, "terrace", 5, "terrace"], [/^ED$/, "terrace", 5.1, "terrace"],
  [/^SC\d$/, "stack", 6, "stack"], [/^SF$/, "stack", 6.1, "stack"], [/^SK$/, "stack", 6.2, "stack"], [/^SP\d$/, "stack", 6.3, "stack"],
  [/^BF$/, "balcony", 6, "balcony"], [/^B[CS]\d$/, "balcony", 6.1, "balcony"], [/^BR$/, "balcony", 6.2, "balcony"],
  [/^DK\d?$/, "canopy", 7], [/^D\d$/, "door", 8], [/^B[ab]?$/, "floor", 9],
  [/^ST\d$/, "steps", 10], [/^LT$/, "arbor", 11], [/^LA$/, "arbor", 11.1],
  [/^CB\d$/, "awning", 12], [/^CR$/, "awning", 12.1], [/^PB\d$/, "porch", 12], [/^HB[12]$/, "awning", 12], [/^PR$/, "porch", 12.1], [/^HR$/, "awning", 12.1],
  [/^CW$/, "carport", 13],
  [/^BB\d$/, "gable", 14.2], [/^R1b$/, "roof", 14], [/^R1f$/, "roof", 14.1], [/^R2[fb]$/, "roof", 14.3], [/^(RF|SL)[ab]?$/, "roof", 14], [/^RG$/, "ridge", 15], [/^HB$/, "beam", 15.5],
  [/^CH\d$/, "chimney", 17, "chimney"], [/^CHF\d$/, "chimney", 17.1, "chimney"], [/^CHC$/, "chimney", 17.2, "chimney"]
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
  [/^SFtail$/, "tail", 4], [/^CHtailr$/, "tail", 4.1], [/^(SP|)tail$|^TAIL$/i, "tail", 4.2], [/^CHtaill$/, "tail", 4.3],
  [/^SFjaw$/, "jaw", 5], [/^CHjawr$/, "jaw", 5.1], [/^(JAW|SPjaw)$/, "jaw", 5.2], [/^CHjawl$/, "jaw", 5.3],
  [/^SL0$/, "legB", 6], [/^LG0[rl]$/, "legB", 6.1], [/^SL1$/, "legF", 7], [/^LG1[rl]$/, "legF", 7.1]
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
  [/^ST$/, "stub", 7], [/^FL[rl]$/, "floats", 7.5], [/^SK[rl]$/, "skids", 7.5], [/^GL[rl]?$/, "gear", 8], [/^AXwheels$/, "wheels", 8.1], [/^WHwheels[rl]$/, "wheels", 8.2], [/^AXwheelsN$/, "nosewheel", 8.3], [/^WHwheelsN[rl]$/, "nosewheel", 8.4],
  [/^EL$/, "tail", 9],
  ...["0r", "0l", "1r", "1l"].flatMap((q, n) => ["EP", "WS", "SX", "PR", "SN"].map((a, k) => [new RegExp("^" + a + "prop" + q + "$"), "engine", 10 + n * .1 + k * .01, "engine" + q])),   /* one whole engine after another */
  [/^NP$/, "prop", 11], [/^WSprop$/, "prop", 11.1], [/^SXprop$/, "prop", 11.2], [/^PRprop$/, "prop", 11.3], [/^SNprop$/, "prop", 11.4],
  [/^TS$/, "tailrotor", 2.5], [/^T[RW]$/, "tailrotor", 2.6],
  [/^RF$/, "rotor", 13], [/^WS$/, "rotor", 13.1], [/^RT$/, "rotor", 13.2], [/^HB$/, "rotor", 13.3], [/^MS$/, "rotor", 13.4]
], say:{
  body:T("✈️ Корпус: на нём держится всё.", "✈️ Корпус: на ньому тримається все.", "✈️ The body: everything sits on it.", "✈️ Runko: kaikki kiinnittyy siihen."),
  ribs:T("🦴 Рёбра корпуса.", "🦴 Ребра корпусу.", "🦴 The ribs of the body.", "🦴 Rungon kaaret."),
  skin:T("🛡️ Бока корпуса.", "🛡️ Боки корпусу.", "🛡️ The sides of the body.", "🛡️ Rungon kyljet."),
  wing:T("🛫 Крыло.", "🛫 Крило.", "🛫 The wing.", "🛫 Siipi."),
  topwing:T("🛩️ Верхнее крыло со стойками.", "🛩️ Верхнє крило зі стійками.", "🛩️ The top wing and its struts.", "🛩️ Yläsiipi ja sen tuet."),
  rockets:T("🚀 Ракеты под крылом.", "🚀 Ракети під крилом.", "🚀 The rockets under the wing.", "🚀 Raketit siiven alla."),
  jets:T("🔥 Двигатели под крылом.", "🔥 Двигуни під крилом.", "🔥 The engines under the wing.", "🔥 Moottorit siiven alla."),
  stub:T("🔩 Площадка снизу: к ней крепятся опоры.", "🔩 Майданчик знизу: до нього кріпляться опори.", "🔩 The plate at the bottom: it holds the legs.", "🔩 Alalevy: siihen kiinnittyvät jalat."),
  floats:T("🌊 Поплавки: на них он садится на воду.", "🌊 Поплавці: на них він сідає на воду.", "🌊 The floats: with them it lands on water.", "🌊 Kellukkeet: niillä se laskeutuu veteen."),
  skids:T("⛷️ Лыжи: на них он стоит.", "⛷️ Лижі: на них він стоїть.", "⛷️ The skids: it stands on them.", "⛷️ Jalakset: se seisoo niiden päällä."),
  gear:T("🦿 Стойки для колёс.", "🦿 Стійки для коліс.", "🦿 The legs for the wheels.", "🦿 Pyörien jalat."),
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
  [/^TA$/, "tree", 2], [/^TB$/, "tree", 2.1], [/^WS$/, "ring", 3], [/^SR$/, "star", 4]
], say:{
  stand:T("🎁 Подставка.", "🎁 Підставка.", "🎁 The stand.", "🎁 Jalusta."),
  tree:T("🎄 Ёлка: две половинки крест-накрест.", "🎄 Ялинка: дві половинки навхрест.", "🎄 The tree: two halves crossed.", "🎄 Kuusi: kaksi puolikasta ristiin."),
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

S.tank = {rules:[   /* unit names must differ from the names of moving units (model.moves: tur, gun): parts without a unit fall under those */
  /* the turret turns on a shaft whose retainer sits under the deck: it is built together with the deck before the second side closes the hull */
  [/^SR$/, "hull", 1], [/^F$/, "hull", 1.1], [/^P0$/, "hull", 1.2], [/^P[3-9]$/, "hull", 1.3],
  [/^P2$/, "turret", 2, "turret"], [/^PVr$/, "turret", 2.01, "turret"], [/^PVh$/, "turret", 2.02, "turret"], [/^PV(\d)$/, "turret", 2.03, "turret"], [/^TF$/, "turret", 2.04, "turret"], [/^PVs$/, "turret", 2.05, "turret"],
  [/^TSR$/, "turret", 2.06, "turret"], [/^TP\d$/, "turret", 2.07, "turret"], [/^TSL$/, "turret", 2.08, "turret"], [/^CU\d$/, "turret", 2.09, "turret"], [/^PS$/, "turret", 2.1, "turret"],
  [/^SL$/, "close", 3], [/^P1$/, "close", 3.1], [/^BM\d$/, "beams", 4],
  ...["r", "l"].flatMap((q, n) => { const R = (re, st, r, u) => [new RegExp("^" + re + q + "$"), st, r + n * .4, u + q], W = "(?:RW|SP|ID)\\d+";   /* right, then left: a whole one at a time */
    return [R("TI", "track", 5, "track"), R(W + "s", "track", 5.01, "track"), R(W + "b", "track", 5.02, "track"), R(W + "a", "track", 5.03, "track"), R(W + "c", "track", 5.04, "track"), R("TK\\d+", "track", 5.05, "track"), R("TO", "track", 5.06, "track"),
      R("FN", "fender", 6, "fender"), R("BX\\d+[a-c]", "fender", 6.01, "fender")]; }),
  [/^G\d?v$/, "gun", 7, "barrel"], [/^G\d?h$/, "gun", 7.1, "barrel"], [/^MT\d$/, "gun", 7.2, "barrel"], [/^G\d?[CMR]\d$/, "gun", 7.3, "barrel"],
  [/^GT$/, "tilt", 8], [/^GH[rl]$/, "tilt", 8.1], [/^GR[rl]$/, "tilt", 8.2]
], say:{
  hull:T("🛡️ Корпус танка.", "🛡️ Корпус танка.", "🛡️ The hull of the tank.", "🛡️ Panssarivaunun runko."),
  turret:T("🏰 Башня: собираем её вместе с палубой.", "🏰 Башта: збираємо її разом із палубою.", "🏰 The turret: we build it together with the deck.", "🏰 Torni: kootaan se yhdessä kannen kanssa."),
  close:T("🛡️ Второй борт: закрываем корпус.", "🛡️ Другий борт: закриваємо корпус.", "🛡️ The second side: it closes the hull.", "🛡️ Toinen kylki: se sulkee rungon."),
  beams:T("🔩 Балки: на них держатся гусеницы.", "🔩 Балки: на них тримаються гусениці.", "🔩 The beams: they carry the tracks.", "🔩 Palkit: ne kantavat telaketjuja."),
  track:T("🛞 Гусеница с колёсами.", "🛞 Гусениця з колесами.", "🛞 A track with its wheels.", "🛞 Telaketju ja pyörät."),
  fender:T("🧰 Крыло над гусеницей.", "🧰 Крило над гусеницею.", "🧰 The fender over the track.", "🧰 Lokasuoja telaketjun yllä."),
  gun:T("🎯 Пушка.", "🎯 Гармата.", "🎯 The gun.", "🎯 Tykki."),
  tilt:T("↕️ Ось пушки: ствол будет подниматься.", "↕️ Вісь гармати: ствол буде підніматися.", "↕️ The axle of the gun: the barrel will tilt.", "↕️ Tykin akseli: putki nousee ja laskee.")
}};
})();
