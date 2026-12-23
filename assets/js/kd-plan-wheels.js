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
})();
