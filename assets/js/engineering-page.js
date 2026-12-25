// engineering.html — master's tool page (Russian): material profile + calibration, joints, kerf bending.
// Everything is computed in the browser by the modules in /engineering (the same code the tests run).
import { PROFILES, profile, calibrate } from "../../engineering/material.mjs";
import { GENERATORS } from "../../engineering/joints.mjs";
import { hinge } from "../../engineering/kerf.mjs";
import { validateDesign, validatePart } from "../../engineering/validate.mjs";
import { couponSheet, kerfFromStrip, fitsFromComb } from "../../engineering/calib.mjs";
import { toSVG, toDXF } from "../../engineering/export.mjs?v=cl1";

const $ = id => document.getElementById(id);
const KEY = "kd_eng_measured";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let measured = load(), P;

const NAMES = { finger: "Шиповое (коробочное)", "tab-slot": "Шип в закрытом пазу", "cross-lap": "Крестовое (вполдерева)", "wedge-tenon": "Сквозной шип с клином", "snap-fit": "Защёлка-консоль", dovetail: "Ласточкин хвост в плоскости", "spring-tab": "Пружинный шип «гармошка»" };
const ST = { rejected: "отклонено", "needs-testing": "нужна проверка", "geometry-checked": "геометрия проверена", "construction-checked": "конструкция проверена" };
const TAG = { assumed: "стартовое", nominal: "номинал", measured: "измерено", rule: "правило", unknown: "не изучено" };
const ROWS = [["t_real", "Толщина, мм"], ["kerf", "Ширина реза (kerf), мм"], ["min_bridge", "Мин. перемычка дерева, мм"], ["min_hole", "Мин. отверстие, мм"], ["snap_strain", "Допустимая деформация защёлки"], ["hinge_min_radius", "Мин. радиус гибки, мм"], ["speed_power", "Режим реза"]];

// check messages come in English from the engine; the master reads Russian
const RU = [
  [/^finger widths do not give the wanted fit$/, "ширина пальцев не даёт нужной посадки"],
  [/^finger pitch ([\d.]+) mm is outside 2–3·T \(([\d.]+)–([\d.]+)\)$/, "шаг пальцев $1 мм вне 2–3·T ($2–$3)"],
  [/^end fingers are narrower than the 4 mm bridge$/, "крайние пальцы уже 4 мм"],
  [/^(\d+) fingers, pitch ([\d.]+) mm, length = T_real ([\d.]+) mm \(flush\)$/, "$1 пальцев, шаг $2 мм, длина = толщина $3 мм (заподлицо)"],
  [/^tab\/slot sizes do not give the wanted fits$/, "размеры шипа и паза не дают нужной посадки"],
  [/^tab ([\d.]+) mm: DOC recommends 8–15 mm$/, "шип $1 мм: рекомендовано 8–15 мм"],
  [/^slot is closer than 4 mm to the wall edge$/, "паз ближе 4 мм к краю стенки"],
  [/^wood between slots < 4 mm$/, "дерево между пазами меньше 4 мм"],
  [/^one long tab skews: two tabs per edge are better$/, "один длинный шип перекашивает: лучше два на кромку"],
  [/^slot width does not give the wanted fit$/, "ширина паза не даёт нужной посадки"],
  [/^wood left under a slot < 4 mm$/, "под пазом осталось меньше 4 мм дерева"],
  [/^slot closer than 4 mm to the side$/, "паз ближе 4 мм к боку детали"],
  [/^slot depths do not add up to the overlap height$/, "глубины пазов не складываются в высоту перекрытия"],
  [/^window does not hold the wedge with the wanted fit$/, "окно не держит клин с нужной посадкой"],
  [/^wood between the window and the tenon tip < 4 mm$/, "между окном и концом шипа меньше 4 мм"],
  [/^tenon cheeks beside the window < 4 mm$/, "щёчки шипа у окна тоньше 4 мм"],
  [/^wedge taper outside 1:8–1:10$/, "конусность клина вне 1:8–1:10"],
  [/^wedge narrow end < 4 mm$/, "узкий конец клина меньше 4 мм"],
  [/^wedge narrow end < 6 mm \(DOC recommends ≥ 6\)$/, "узкий конец клина меньше 6 мм (рекомендовано ≥ 6)"],
  [/^tenon sticks out ([\d.]+) mm .*$/, "шип выступает на $1 мм: правило «T + 4…6» мало для клина с 4 мм дерева за окном — длина посчитана"],
  [/^strain ([\d.]+) % > ([\d.]+) %: .*$/, "деформация $1 % больше допустимой $2 %: сломается — удлините балку"],
  [/^beam narrower than 4 mm — .*$/, "балка уже 4 мм — гибкая зона, только берёза"],
  [/^ε = ([\d.]+) %, minimum length ([\d.]+) mm$/, "деформация $1 %, минимальная длина балки $2 мм"],
  [/^pin and socket do not give the wanted fit$/, "выступ и гнездо не дают нужной посадки"],
  [/^dovetail angle outside 8–14°$/, "угол хвоста вне 8–14°"],
  [/^neck < 4 mm$/, "шейка меньше 4 мм"],
  [/^wood beside the socket < 4 mm$/, "дерево рядом с гнездом меньше 4 мм"],
  [/^add a cover strip .*$/, "добавьте накладку или поперечную планку: плоский хвост гнётся"],
  [/^beam strain ([\d.]+) % > ([\d.]+) %$/, "деформация балок $1 % больше допустимой $2 %"],
  [/^slit shorter than 6 mm: .*$/, "прорезь короче 6 мм: балки слишком жёсткие"],
  [/^beam ([\d.]+) mm outside 1.2–1.5 mm$/, "балка $1 мм вне 1,2–1,5 мм"],
  [/^bridge at the slit end < 1.2 mm$/, "перемычка в конце прорези меньше 1,2 мм"],
  [/^drawn tab ([\d.]+) mm for a ([\d.]+) mm slot, beam ([\d.]+) mm, ε = ([\d.]+) %$/, "шип нарисован $1 мм под паз $2 мм, балка $3 мм, деформация $4 %"],
  [/^the strip falls into (\d+) pieces — .*$/, "полоса распадается на $1 куска — рез проходит насквозь"],
  [/^wood between cut lines ([\d.]+) mm < 1.2 mm — will break$/, "дерево между линиями $1 мм меньше 1,2 мм — сломается"],
  [/^wood between cut lines ([\d.]+) mm < 1.5 mm — .*$/, "дерево между линиями $1 мм меньше 1,5 мм — только лучшая берёза"],
  [/^link ([\d.]+) mm < 3 mm .*$/, "перемычка $1 мм меньше 3 мм (старт 3–5 мм)"],
  [/^cut length ([\d.]+) mm outside .*$/, "длина реза $1 мм вне стартовых 15–25 мм"],
  [/^pitch ([\d.]+) mm outside .*$/, "шаг $1 мм вне стартовых 1,5–2,5 мм"],
  [/^pads thinner than ([\d.]+) mm$/, "площадки тоньше $1 мм"],
  [/^(\d+) lines, (\d+) cuts; 90° needs a zone ≈ ([\d.]+) mm at R ([\d.]+) mm .*$/, "$1 линий, $2 резов; на 90° нужна зона ≈ $3 мм при радиусе $4 мм (радиус стартовый — проверьте пробой)"],
  [/^(.*): fewer than 3 points — .*$/, "$1: меньше 3 точек — контур не замкнут"],
  [/^(.*): zero area$/, "$1: нулевая площадь"],
  [/^(.*): repeated point .*$/, "$1: повтор точки (двойной рез)"],
  [/^(.*): crosses itself$/, "$1: контур пересекает сам себя"],
  [/^hole (\d+) is not inside the outline$/, "отверстие $1 не внутри детали"],
  [/^hole (\d+) ([\d.]+) mm < ([\d.]+) mm$/, "отверстие $1: $2 мм меньше $3 мм"],
  [/^holes (\d+) and (\d+) overlap$/, "отверстия $1 и $2 пересекаются"],
  [/^cut (\d+) leaves the part$/, "рез $1 выходит за деталь"],
  [/^part ([\d.]+)×([\d.]+) mm does not fit .*$/, "деталь $1×$2 мм не помещается на лист 300 с полями 5 мм"],
  [/^part narrower than ([\d.]+) mm$/, "деталь уже $1 мм"],
  [/^after cutting the part falls into (\d+) pieces$/, "после реза деталь распадается на $1 частей"],
  [/^wood thinner than ([\d.]+) mm \(([\d.]+) mm²\)$/, "дерево тоньше $1 мм (участок $2 мм²)"],
  [/^has a flex zone: .*$/, "есть гибкая зона: тонкое дерево намеренно — берёза без пустот"],
];
const NOTE = { "real 3 mm sheets are 2.7–3.2 mm: measure 4 corners": "реальный лист «3 мм» бывает 2,7–3,2: измерьте 4 угла", "diode kerf on 3 mm ply 0.1–0.25 mm": "рез диодного лазера на 3 мм фанере 0,1–0,25 мм", "owner's rule: wood between cuts and to the edge ≥ 4 mm": "правило мастерской: дерево между резами и до края ≥ 4 мм", "conservative estimate, verify on samples": "осторожная оценка, проверить на образцах", "≈15–25 mm for 3 mm, depends on pattern": "≈15–25 мм для 3 мм, зависит от рисунка", "nominal thickness, not measured": "номинальная толщина, не измерена", "not studied yet — cut the calibration coupon": "ещё не изучено — вырежьте калибровочный лист", "7–8 mm/s, 75–85 %, 1 pass, air assist": "7–8 мм/с, 75–85 %, 1 проход, обдув" };
const ru = m => { for (const [rx, t] of RU) if (rx.test(m)) return m.replace(rx, t); return m; };

function showProfile() {
  P = calibrate($("prof").value, measured[$("prof").value] || {});
  $("profTab").innerHTML = ROWS.map(([k, name]) => { const f = P[k]; const v = f.v == null ? "—" : esc(NOTE[f.v] || f.v); return `<tr><td>${name}</td><td>${v}<span class="tag ${f.status}">${TAG[f.status] || f.status}</span>${f.note ? `<br><small>${esc(NOTE[f.note] || f.note)}</small>` : ""}</td></tr>`; }).join("")
    + `<tr><td>Посадки (реальный зазор, мм)</td><td>${Object.entries(P.fits).map(([k, f]) => `${{ press: "натяг", friction: "трение", slide: "скольжение", turn: "вращение" }[k] || k} ${f.gap}`).join(" · ")}</td></tr>`;
}
const W_RU = { finger: "палец", notch: "гнездо", tab: "шип", slot: "паз", sheet: "лист", wedge: "клин", window: "окно", tenon: "шипа", pin: "выступ", socket: "гнездо", length: "по длине", width: "по ширине", wall: "стенка", shelf: "полка" };
const wru = s => String(s).replace(/[a-z]+/g, w => W_RU[w] || w);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function list(el, checks) { el.innerHTML = checks.map(c => `<li class="${c.level}">${esc(ru(c.msg))}</li>`).join(""); }
function status(el, s) { el.innerHTML = `<b class="st st-${s}">${ST[s] || s}</b>`; }
function guardMsg(view) { view.innerHTML = `<p style="color:#5a3a20;padding:12px">Для этого листа ещё нет замера реза (kerf). Вырежьте калибровочный лист и впишите замеры в пункте 1.</p>`; }

const files = {};
function render() {
  showProfile();
  if (!P.ready) { ["calView", "jView", "hView"].forEach(id => guardMsg($(id))); ["jChecks", "hChecks", "jStatus", "hStatus"].forEach(id => $(id).innerHTML = ""); return; }
  const sheet = couponSheet(P);
  files["cal-svg"] = ["karlo-calibration.svg", toSVG(sheet, { placed: true, title: "Karlo calibration sheet" })];
  files["cal-dxf"] = ["karlo-calibration.dxf", toDXF(sheet, { placed: true })];
  $("calView").innerHTML = files["cal-svg"][1];
  renderJoint(); renderHinge();
}
function renderJoint() {
  const id = $("joint").value, d = GENERATORS[id](P), v = validateDesign(d, P);
  files["j-svg"] = [`karlo-${id}.svg`, toSVG(d.parts)]; files["j-dxf"] = [`karlo-${id}.dxf`, toDXF(d.parts)];
  $("jView").innerHTML = files["j-svg"][1];
  status($("jStatus"), v.status);
  const mates = d.mates.map(m => ({ level: m.ok ? "info" : "error", msg: `${wru(m.a)} ↔ ${wru(m.b)}: реальный зазор ${m.realGap} мм (${{ press: "натяг", friction: "трение", slide: "скольжение", turn: "вращение" }[m.fit] || m.fit})` }));
  list($("jChecks"), [...d.checks, ...mates, ...v.parts.flatMap(p => p.checks.map(c => ({ ...c, msg: `${wru(p.name)}: ${ru(c.msg)}` })))]);
}
function renderHinge() {
  const n = id => +$(id).value;
  let h; try { h = hinge(P, { kind: $("hKind").value, s: n("hS"), cut: n("hCut"), link: n("hLink"), zone: n("hZone"), H: n("hH"), amp: ["zigzag", "wave"].includes($("hKind").value) ? Math.min(0.6, n("hS") / 3) : 0 }); }
  catch (e) { $("hView").textContent = e.message; return; }
  const v = validatePart(h.parts[0], P);
  files["h-svg"] = ["karlo-hinge.svg", toSVG(h.parts)]; files["h-dxf"] = ["karlo-hinge.dxf", toDXF(h.parts)];
  $("hView").innerHTML = files["h-svg"][1];
  const st = h.status === "rejected" || v.status === "rejected" ? "rejected" : h.checks.some(c => c.level === "warn") || v.status === "needs-testing" ? "needs-testing" : "geometry-checked";
  status($("hStatus"), st);
  list($("hChecks"), [...h.checks, ...v.checks]);
}

function save() {
  const num = id => { const v = parseFloat(String($(id).value).replace(",", ".")); return Number.isFinite(v) ? v : null; };
  const id = $("prof").value, base = profile(id), m = {};
  const T = num("mT"), M = num("mM");
  if (T != null) { if (T < base.t_nom * 0.8 || T > base.t_nom * 1.2) return msg("Толщина не похожа на этот лист — проверьте число."); m.t_real = T; }
  if (M != null) { const k = kerfFromStrip(M); if (k <= 0 || k > 0.5) return msg("Kerf получился " + k + " мм — так не бывает, перемерьте полоски."); m.kerf = k; }
  const picks = {}; [["press", "mPress"], ["friction", "mFric"], ["slide", "mSlide"]].forEach(([f, el]) => { const v = num(el); if (v != null) picks[f] = v; });
  if (Object.keys(picks).length) m.fits = fitsFromComb(base, picks, m.t_real ?? base.t_real.v, m.kerf ?? base.kerf.v ?? 0.15);
  measured[id] = m; localStorage.setItem(KEY, JSON.stringify(measured)); msg("Сохранено в этом браузере. Все чертежи пересчитаны."); render();
}
const msg = t => { $("mMsg").textContent = t; };

$("prof").innerHTML = Object.entries(PROFILES).map(([id, p]) => `<option value="${id}">${p.material}, ${p.t_nom} мм · ${p.machine}</option>`).join("");
$("joint").innerHTML = Object.keys(GENERATORS).map(id => `<option value="${id}">${NAMES[id] || id}</option>`).join("");
$("prof").addEventListener("change", render);
$("joint").addEventListener("change", () => P.ready && renderJoint());
["hKind", "hS", "hCut", "hLink", "hZone", "hH"].forEach(id => $(id).addEventListener("input", () => P.ready && renderHinge()));
$("mSave").addEventListener("click", save);
$("mReset").addEventListener("click", () => { delete measured[$("prof").value]; localStorage.setItem(KEY, JSON.stringify(measured)); msg("Возвращены стартовые значения."); render(); });
document.addEventListener("click", e => { const b = e.target.closest("[data-dl]"); if (!b || !files[b.dataset.dl]) return; const [name, body] = files[b.dataset.dl]; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: name.endsWith(".svg") ? "image/svg+xml" : "application/dxf" })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
render();
