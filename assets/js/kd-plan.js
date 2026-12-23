/* Karlo_design — part numbers and a step-by-step assembly guide a child can follow, for every studio kit.
   KDPlan.plan(model, lang) → {steps:[{kind, node, parts:[i…], to:[i…], text}], no:[number of each part]}
   Numbers follow the assembly order: step 1 uses part 1, the next step the next numbers, so a child finds them in turn.
   Steps: the base first, then the parts that slot into what is built (pairs left/right together), layers on toothpicks,
   then every moving unit (axle with wheels, door on its hinge, drawer…) as its own «unit» step. Pictures: KDR.shot (design-render.js).
   Geometry only — no names are invented: the guide speaks about the numbers the child sees on the sheet. */
(() => {
"use strict";
const TX = {
  ru:{one:"деталь", many:"детали", g1:"детали", gm:"деталей", and:" и ",
    base:"Возьми {D}. Это основа. Положи её на стол рисунком вверх.",
    join:"Найди {D}. Вставь шипы в прорези {G}. Нажми до упора — клей не нужен!",
    joinf:"Найди {D}. Поставь на место, как на картинке, и нажми до упора.",
    layer:"Надень {D} на зубочистки. Плотно прижми к {G}.",
    axle:"{U} Просунь ось {A} в круглые дырочки {G}. Надень {D} на ось. Покрути — крутится?",
    axle0:"{U} Надень {D} на ось {A}. Вставь её в круглые дырочки {G}. Покрути — крутится?",
    door:"{U} Поставь {D} в проём — один язычок вверх, другой вниз.",
    rail:"Вдвинь {D} изнутри в длинные щели, пока не упрутся, — язычки двери зайдут в их дырочки. Открой и закрой дверь — двигается?",
    hinge:"{U} Вставь квадратные язычки {D1} в круглые дырочки {G}. Открой и закрой — двигается?",
    hinge2:"{U} Сложи {D} вместе, как на картинке. Потом вставь квадратные язычки в круглые дырочки {G}. Открой и закрой — двигается?",
    spin:"{U} Надень {D} на ось, как на картинке. Покрути — крутится легко?",
    slide:"{U} Вставь {D} на место, как на картинке. Подвигай — ходит легко?",
    puzzle:"Сложи картинку из деталей {L} внутри рамки.",
    done:"Готово! 🎉 Проверь, что все детали нажаты до конца, и покажи мастеру.",
    step:"Шаг {n}", unit:"Узел", parts:"Детали", title:"Как собрать", sheet:"Раскрой: номера деталей", sum:"📐 Раскрой с номерами и инструкция по сборке",
    note:"Номера синие — их не режут. Найди деталь по номеру на листе.", wait:"Рисую шаг…",
    U:{door:"🚪 Дверь.", hatch:"🪟 Люк.", wheel:"🛞 Колёса.", ladder:"🪜 Лестница.", steer:"🏍 Руль.", stand:"Подножка.", board:"Выдвижная дощечка.",
       gear:"⚙️ Шестерёнка.", prop:"🌀 Пропеллер.", elev:"✈️ Руль высоты.", leg:"🦖 Ноги.", jaw:"🦖 Пасть.", tail:"🦖 Хвост.", turn:"🔄 Поворотный круг.", unit:"⚙️ Подвижный узел."}},
  uk:{one:"деталь", many:"деталі", g1:"деталі", gm:"деталей", and:" і ",
    base:"Візьми {D}. Це основа. Поклади її на стіл малюнком догори.",
    join:"Знайди {D}. Встав шипи в прорізи {G}. Натисни до упору — клей не потрібен!",
    joinf:"Знайди {D}. Постав на місце, як на малюнку, і натисни до упору.",
    layer:"Надягни {D} на зубочистки. Щільно притисни до {G}.",
    axle:"{U} Просунь вісь {A} у круглі дірочки {G}. Надягни {D} на вісь. Покрути — крутиться?",
    axle0:"{U} Надягни {D} на вісь {A}. Встав її в круглі дірочки {G}. Покрути — крутиться?",
    door:"{U} Постав {D} у проріз — один язичок вгору, інший вниз.",
    rail:"Всунь {D} зсередини в довгі щілини до упору — язички дверей зайдуть у їхні дірочки. Відкрий і закрий двері — рухаються?",
    hinge:"{U} Встав квадратні язички {D1} у круглі дірочки {G}. Відкрий і закрий — рухається?",
    hinge2:"{U} Склади {D} разом, як на малюнку. Потім встав квадратні язички в круглі дірочки {G}. Відкрий і закрий — рухається?",
    spin:"{U} Надягни {D} на вісь, як на малюнку. Покрути — крутиться легко?",
    slide:"{U} Встав {D} на місце, як на малюнку. Посувай — ходить легко?",
    puzzle:"Склади малюнок із деталей {L} усередині рамки.",
    done:"Готово! 🎉 Перевір, що всі деталі натиснуті до кінця, і покажи майстрові.",
    step:"Крок {n}", unit:"Вузол", parts:"Деталі", title:"Як зібрати", sheet:"Розкрій: номери деталей", sum:"📐 Розкрій з номерами та інструкція зі збирання",
    note:"Номери сині — їх не ріжуть. Знайди деталь за номером на аркуші.", wait:"Малюю крок…",
    U:{door:"🚪 Двері.", hatch:"🪟 Люк.", wheel:"🛞 Колеса.", ladder:"🪜 Драбина.", steer:"🏍 Кермо.", stand:"Підніжка.", board:"Висувна дощечка.",
       gear:"⚙️ Шестірня.", prop:"🌀 Пропелер.", elev:"✈️ Кермо висоти.", leg:"🦖 Ноги.", jaw:"🦖 Паща.", tail:"🦖 Хвіст.", turn:"🔄 Поворотне коло.", unit:"⚙️ Рухомий вузол."}},
  en:{one:"part", many:"parts", g1:"part", gm:"parts", and:" and ",
    base:"Take {D}. This is the base. Lay it on the table, picture up.",
    join:"Find {D}. Push the tabs into the slots of {G}. Press all the way — no glue needed!",
    joinf:"Find {D}. Put it in place like in the picture and press all the way.",
    layer:"Put {D} on the toothpicks. Press it tight to {G}.",
    axle:"{U} Push axle {A} through the round holes of {G}. Slide {D} onto the axle. Spin it — does it turn?",
    axle0:"{U} Slide {D} onto axle {A}. Put it into the round holes of {G}. Spin it — does it turn?",
    door:"{U} Set {D} into the opening — one tongue up, the other down.",
    rail:"Push {D} from inside into the long slots as far as they go — the door's tongues slip into their holes. Open and close the door — does it move?",
    hinge:"{U} Put the square tongues of {D1} into the round holes of {G}. Open and close it — does it move?",
    hinge2:"{U} Put {D} together like in the picture. Then put the square tongues into the round holes of {G}. Open and close it — does it move?",
    spin:"{U} Slide {D} onto the axle like in the picture. Spin it — does it turn easily?",
    slide:"{U} Put {D} in place like in the picture. Move it — does it slide easily?",
    puzzle:"Put the picture together from parts {L} inside the frame.",
    done:"Done! 🎉 Check that every part is pressed all the way and show it to the master.",
    step:"Step {n}", unit:"Unit", parts:"Parts", title:"How to build it", sheet:"Cutting sheet: part numbers", sum:"📐 Cutting sheet with numbers and assembly guide",
    note:"The numbers are blue — they are not cut. Find each part by its number on the sheet.", wait:"Drawing the step…",
    U:{door:"🚪 Door.", hatch:"🪟 Hatch.", wheel:"🛞 Wheels.", ladder:"🪜 Ladder.", steer:"🏍 Handlebar.", stand:"Kickstand.", board:"Sliding board.",
       gear:"⚙️ Gear.", prop:"🌀 Propeller.", elev:"✈️ Elevator.", leg:"🦖 Legs.", jaw:"🦖 Jaw.", tail:"🦖 Tail.", turn:"🔄 Turntable.", unit:"⚙️ Moving unit."}},
  fi:{one:"osa", many:"osat", g1:"osan", gm:"osien", and:" ja ",
    base:"Ota {D}. Se on pohja. Laita se pöydälle kuva ylöspäin.",
    join:"Etsi {D}. Työnnä tapit {G} rakoihin. Paina pohjaan asti — liimaa ei tarvita!",
    joinf:"Etsi {D}. Laita paikalleen kuten kuvassa ja paina pohjaan asti.",
    layer:"Pujota {D} hammastikkuihin. Paina tiukasti kiinni: {G}.",
    axle:"{U} Työnnä akseli {A} {G} pyöreisiin reikiin. Pujota {D} akseliin. Pyöritä — pyöriikö?",
    axle0:"{U} Pujota {D} akseliin {A}. Laita se {G} pyöreisiin reikiin. Pyöritä — pyöriikö?",
    door:"{U} Aseta {D} aukkoon — toinen kieli ylös, toinen alas.",
    rail:"Työnnä {D} sisältä pitkiin rakoihin pohjaan asti — oven kielet menevät niiden reikiin. Avaa ja sulje ovi — liikkuuko?",
    hinge:"{U} Laita {D1} neliökielet pyöreisiin reikiin: {G}. Avaa ja sulje — liikkuuko?",
    hinge2:"{U} Kokoa {D} yhteen kuten kuvassa. Laita sitten neliökielet pyöreisiin reikiin: {G}. Avaa ja sulje — liikkuuko?",
    spin:"{U} Pujota {D} akseliin kuten kuvassa. Pyöritä — pyöriikö kevyesti?",
    slide:"{U} Laita {D} paikalleen kuten kuvassa. Liikuta — liukuuko kevyesti?",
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
  return {lo, hi, w:x1 - x0, h:y1 - y0};
}
const touch = (A, B, tol) => [0, 1, 2].every(i => A.lo[i] <= B.hi[i] + tol && B.lo[i] <= A.hi[i] + tol);
function area(o){ let s = 0; for(let i = 0, n = o.length; i < n; i++){ const [x1, y1] = o[i], [x2, y2] = o[(i + 1) % n]; s += x1 * y2 - x2 * y1; } return Math.abs(s / 2); }
const base = n => String(n).replace(/[\s_-]*\d+$/, "").replace(/(?<=\w)[rl]$/, "").replace(/\d+[rl]?$/, "").replace(/[\s_-]+$/, "");
const tooth = p => (p.holes || []).some(h => { let x0 = 1e9, x1 = -1e9; h.forEach(([x]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }); return x1 - x0 < 2.2; });

function plan(model, lang){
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
    const run = model.run || [], keys = Object.keys(by).map(Number).sort((a, b) => a - b); keys.slice().forEach((k, i) => { const h = keys[i - 1], q = h === undefined ? null : by[h]; if(q && run.includes(P[by[k][0]].stage) && P[q[0]].stage === P[by[k][0]].stage && (P[q[0]].unit || "") === (P[by[k][0]].unit || "")){ by[k] = q.concat(by[k]); delete by[h]; } });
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
  /* numbers in the order of the steps */
  const no = new Array(N).fill(0); let n = 0;
  steps.forEach(s => s.parts.forEach(i => { if(!no[i]) no[i] = ++n; }));
  P.forEach((p, i) => { if(!no[i]) no[i] = ++n; });
  const L = TX[lang] || TX.en, list = ids => {
    const v = [...new Set(ids.map(i => no[i]))].sort((a, b) => a - b), out = [];
    for(let i = 0; i < v.length; i++){ let j = i; while(j + 1 < v.length && v[j + 1] === v[j] + 1) j++; if(j - i >= 2){ out.push(v[i] + "–" + v[j]); i = j; } else out.push(String(v[i])); }
    return out.length > 1 ? out.slice(0, -1).join(", ") + L.and + out[out.length - 1] : out[0] || "";
  };
  const D = ids => (ids.length > 1 ? L.many : L.one) + " " + list(ids), G = ids => (ids.length > 1 ? L.gm : L.g1) + " " + list(ids);
  steps.forEach(s => {
    const own = s.strip && s.strip.length ? s.parts.filter(i => !s.strip.includes(i)) : s.parts;
    s.text = (L[s.kind] || L.joinf).replace("{U}", s.unit ? L.U[s.unit] : "").replace("{A}", s.strip ? list(s.strip) : "")
      .replace("{D1}", G(s.parts)).replace("{D}", D(own.length ? own : s.parts)).replace("{G}", s.to.length ? G(s.to) : G(s.parts)).replace("{L}", list(s.parts)).trim();
    const say = s.stage && model.say && model.say[s.stage]; if(say) s.text = (say[lang] || say.en) + " " + s.text;
  });
  steps.push({kind:"done", parts:[], to:[], text:L.done});
  return {steps, no, tx:L};
}
window.KDPlan = {plan, TX, wbox};
})();
