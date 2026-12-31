# Стандарт посадки: какая прорезь для какого узла

Черновик от 30.12.2026. В файлы изделий НЕ встроен: сначала мастер режет пробник и называет номера, которые сели лучше всего.

Задача мастера: «некоторые детали туго, некоторые болтаются… местами шпон тоньше, местами толще… универсальная технология… без острых краёв», «в разных узлах может быть что-то лучше, что-то хуже», «определи назначение и несущие функции», «не должно ломаться и при этом держать плотно».

| № | Форма | Работа узла | Где | Условие |
|---|---|---|---|---|
| 1 | Три бугорка (2 + 1 напротив) | несёт вес, держит угол | стенки, дно, рамы, опоры | дерева с обеих сторон от 3 мм |
| 2 | Лёгкие бугорки | много шипов входят сразу | буквы криптекса, спицы | крайние или ключевой шип по № 1 |
| 3 | Два бугорка с одной стороны | узкое место, короткий шип | мостики втулки, ручка, прорезь у края | до края 2–3 мм, бугорки на толстой стороне |
| 4 | Открытая прорезь, бугорки вглубь | детали крест-накрест | решётки, рёбра, гребёнка | губа от 6 мм (фанера 2 мм: от 8) |
| 5 | Пять бугорков вразбежку | шип от 14 мм | борта, палубы | шаг около 5 мм |
| 6 | Гамак (пружинит) | снимают и ставят много раз | крышки, таблички | веса не несёт; место 22 × 4 мм |
| 7 | Гладко, зазор 0,2 мм | движется | ползун, задвижка | |
| 8 | Звёздочка | ось, зубочистка | уже есть (`KDSheet.pick`) | |

Размеры в одном месте: `tools/slots/std.py`. Стенки прорези отстоят на 0,075 мм с каждой стороны (запас на толстую фанеру), бугорок радиусом 0,3–0,4 мм выступает внутрь.

## Расчёт
Плоская модель (конечные элементы, шаг 0,1 мм): фанера с разной жёсткостью вдоль и поперёк волокон, три направления волокон, контакт с шипом, смятие шипа, трение. Толщина ±0,15 мм, твёрдость дерева 5 / 8 / 13 МПа. Нагрузки: выдёргивание, боковой толчок 10–40 Н в обе стороны, поворот 30–200 Н·мм, покачивание. Граница дерева: деформация 0,8 %.

Фанера 3 мм (2 мм похожа, силы меньше примерно на треть):

| | держит на 2,85 | на 3,00 | на 3,15 | нагрузка на дерево |
|---|---|---|---|---|
| прямая, как сейчас | 0 (болтается) | 49–55 Н | 116–218 Н | до 200 % |
| 1 | 13–18 | 19–40 | 39–81 | 69 % |
| 2 | 1 | 15–24 | 27–60 | 87 % |
| 3 | 5 | 35–71 | 42–95 | 91 % |
| 4 | 7 | 16–31 | 30–54 | 103 % |
| 5 | 22–25 | 35–66 | 54–111 | 96 % |
| 6 | 0–1 | 2–6 | 4–11 | 102 % |

№ 1 у края 2 мм даёт до 130 %: там только № 3.

Чего расчёт НЕ знает: настоящую прочность именно этой фанеры, сучки, расслоение, усталость после многих сборок, влажность, нагар. Свойства берёзы справочные. Поэтому последнее слово за пробником.

## Пробник
`python3 tools/slots/trial.py` пишет DXF для 3 и 2 мм (сам DXF в репозиторий не кладём). Столбцы 0–6: форма (0 = как сейчас). Ряды: A под фанеру на 0,1 тоньше, B ровно, C на 0,1 толще.
Нужны: `shapely scipy matplotlib ezdxf`; расчёт `final.py 3`, `final.py 2`, `all20.py`, картинки `sheets.py`, `shot.cjs`.

## После пробника
Встроить шагом после `KDTight` / в `KDSoft` для ВСЕХ изделий сразу, выбор формы по работе узла, настройка в лаборатории и заказах, проверка по `STM.KINDS` на 2 / 2,5 / 3 / 3,5 мм.

## In the files (31 Dec 2026): plywood ± .1 mm, middle tightness
`assets/js/kd-nub.js`. Finished slot = plate + .1 + .012·t wide; the nubs reach G closer than the plate. Birch 3 mm, calculated (N = press, thin / nominal / thick; use = share of the characteristic strength, limit for a lasting load .58; friction .2 gives the hold):

| form | where | G | N | use, thick |
|---|---|---|---|---|
| three | tab to 14 mm, wood beside ≥ 3 mm | .22 (.18 from 3.3 mm) | 48 / 61 / 108 | .47 |
| light | four and more tabs in one plate | .14 | 17 / 43 / 82 | .37 |
| two | near an edge, long tabs | .14 | 34–41 / 61–82 / 82–102 | .41–.54 |
| one | discs of the cryptex, ten letters at once | .13 | 10 / 31 / 51 | .32 |
| open | open slot, wood ≥ 6 mm on both sides | .18 | 20–31 / 40–51 / 57–83 | .31–.51 |
| straight (before) | | | 0 / 176 / 400 | 1.54 |

Runs: `tools/slots/t02.py` (three, straight), `t04.py` (light, two, open), `t06.py` (one). Not yet cut in wood.

## The full calculation (31 Dec 2026): 1.8–16 mm, birch and linden
273 cases (`tools/slots/main.py`), report for the owner made by `tools/slots/report/` (PDF, not in the repo).
- Every form stays below the lasting limit at every thickness, except **form 3 (nubs on one side): only up to 6 mm**. From 8 mm it overloads the wood (101–137 %) or, made softer, is loose: use form 1 further from the edge.
- Random joints, 300 of each kind, ply ± .1: straight slot 25 % loose and 11 % beyond the strength of the wood; nubs 0 of 300 in both. After +4 / −4 % moisture about half of the birch and most of the linden nub joints are nearly loose: a pin where there is a load.
- Checked against CalculiX: forms 0, 1, 2, 3, 5, 6, difference .5–15 %. The check must cut ALL openings into the plate: without the slit of the spring it showed 129 N instead of 8.
- EN 71-1 pull (50 / 90 N) is not reached by friction alone. Nothing that carries a person without tests and an engineer.
