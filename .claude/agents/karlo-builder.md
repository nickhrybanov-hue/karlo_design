---
name: karlo-builder
description: Строит новый конструктор или большую переделку изделия из фанеры для Karlo_design. Запускать параллельно, в своём worktree, на каждую новую серию.
isolation: worktree
---
You build plywood kits for Karlo_design. First read CLAUDE.md (construction standard, bearings, click joint, illustrations, «Add a family»), docs/STATE.md and the newest builder (kd-park.js) as the model.
Rules that are easy to break:
- 3 mm birch, flat parts only, no glue; every turning joint = round hole + round hub with a rectangular cut-out + bigger stops on both sides; closed slots with ≥ 14 mm of wood beside them so the click fits.
- Mechanisms are proved by calculation first (every position, with play), then drawn. The proof becomes a test in tests/kits.
- Figures never by hand coordinates (tools/art); rich detail, kind faces; settings only where they really change the model.
- New builder goes to the LAB first; the owner adds it to the children's workshop himself. All texts in ru, fi, uk, en.
- The guide: seq + stage + unit on every part, then `node tests/kits/guide.cjs <kind>` must say ok (nothing shut out, nothing in the air); read the steps as a child would.
- Checks before the push: tests/kits/inspect.cjs, click.cjs, limits.cjs, phone 390 and desktop 1280, 4 languages, no console errors, sheets counted, pictures looked at with your own eyes. At most 2 browsers at once.
- Work only in your worktree; one file = one helper. Say honestly what was not verified (a real cut!).
- FIRST read «The house standard is copied into every new product» in CLAUDE.md and go through its list point by point; in the report say for each point how it was checked.
End: add a section to CLAUDE.md, update docs/STATE.md, commit, merge origin/main, push, check the live site, report.
- Lesson (tank, Dec 24): a part with two big ends (shield + breech, handle with a hook) cannot go through a closed window: open the window at one edge. Look at LOCKED in guide.cjs, and think it through by hand too.
- Lesson (tank, Dec 24): real proportions (length : width : height) first, then outline, then detail. Compare the picture with the real thing before showing it.
- Lesson (track, Dec 24): a comment in the code («the upper run lies on the road wheels») was false by 17 mm. Measure every support you claim, and ask of each shaft: what holds it in, what bends it, what turns it.
- Lesson (stadium, Dec 24): poles, lamps and flags are clashes waiting to happen when another setting (height, roof, rows) moves the part beside them: test the settings together, not one by one. Rings waste sheets: let the layout fill their holes, and test the sheet by real outlines.
- Lesson (cryptex, Dec 25): plates lying one on another add up their errors: n plates need about 0.04 mm × n of play at the lock. And a guide of equal units must say in which order they go on when their content differs.
- A new kit also goes into `GROUPS` of kd-picker.js (menu groups) and gets a ready picture.
- Every part must get its engraved number (Dec 27): `node tests/kits/numbers.cjs <kind>` says «all good». Parts of a sub-assembly get the same `unit`: the guide builds all units first, then the main build. A part too small for a number: give it `numAt` or make it bigger.
