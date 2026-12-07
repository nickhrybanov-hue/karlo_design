# Karlo_design — product constructor: rules

The constructor for laser-cut products. It will later be connected to the «Я создатель» section of the site.

## Material
- The workshop uses plywood 3 mm and 2 mm. Laser cutting and engraving.
- The key holder is 3 mm plywood, except one part: the overlay 16 (see below) is 2 mm (confirmed by the owner).

## Base template from the owner's 3D model (`Шаблон_Ключница.stp`, Autodesk Inventor 2024)
15 solids. Thickness in the model was measured between the two big faces; part roles are a first guess, to be confirmed by the owner.
Real thickness of every part is 3 mm, except part 16 = 2 mm (owner). The model has parts at 2.9, 4.0 and 1.0 mm: when making laser files, they are cut at their real thickness (slots and tabs sized for it).
In the model, part 1 is two parts fused together (owner): the main wall (3 mm layer) and an extruded overlay on its front (1 mm layer) — they are split into part 1 and part 16.

| # | Inventor name | Size, mm | Thickness in the model | Guessed role |
|---|---|---|---|---|
| 1 | (Деталь14?) | 270 × 90 | 4.0 mm (3 + 1 fused) | main wall, 3 mm: outer contour, 2 oval holes with 4 small holes, 2 vertical slots, 1 long horizontal slot |
| 16 | new, cut out of part 1 | 250 × 65.2 | — | overlay on the front of part 1, **2 mm**: outline with rounded top corners, 2 slots open from the bottom edge |
| 2, 3 | (Деталь15, Деталь15_1?) | 250 × 60 | 2.9 mm | two parallel walls |
| 4, 5 | Деталь16 ×2 | 54 × 47 | 2.9 mm | side ends |
| 6, 8, 9, 10 | Деталь17 ×4 | 35 × 30 | 3.0 mm | hooks |
| 7 | Деталь19 | 256 × 60, bent; strip 30 mm wide | 3.0 mm | bent strip, 3 mm plywood (owner): cut flat, 351.7 × 30 mm unfolded (legs 37, top 210.2, two 90° bends, inner radius 20); living hinge (kerf cuts, «гармошка») over each bend plus 10 mm on each side |
| 11 | (Деталь20?) | 201 × 18 | 3.0 mm | hook rail |
| 12 | Деталь21 | 183 × 29 | 3.0 mm | plaque |
| 13 | Деталь22 | 270 × 90 | 1.0 mm | rearmost sheet behind the main wall, 3 mm (owner) |
| 14, 15 | Деталь23 ×2 | 45 × 25 | 3.0 mm | wall hangers |

Open questions: the roles of the parts; where the theme cap is attached.

Flat laser files: `scripts/keyholder_flat.py <model.stp>` writes `output/keyholder_part01_3mm.dxf`, `keyholder_part16_2mm.dxf`, `keyholder_part07_3mm.dxf` and a preview (layers CUT and HINGE; private, not committed). Hinge: kerf lines 2 mm apart, 3 mm bridges, alternating rows — to be checked on a test piece.

## First product: wall key holder
- The base is always the same.
- The top part (the «cap») changes with the theme.
- Source: `source/keyholder_crown.dxf` (the «royal» version), split into 20 numbered parts by `scripts/dxf_parts.py`.

### What is fixed and what changes
- Fixed base: every part except 1, 2, 3 — the shelf, hooks, side ends, hinge strip, plaque with the text, and the frames of parts 4 and 5.
- Parts 4 and 5 keep only their frame (270 × 90 mm, everything up to the top edge of the plaque, with its holes and slots).
  `scripts/base_frames.py` cuts them.
- The theme cap sits on top of the frames of parts 4 and 5 and changes with the theme:
  - royal: crown (part 1, engraved; the crown silhouette on part 4) and two lions (on part 5, engraving 2 and 3);
  - farm:
    - part 4 (back, dark): one contour around the whole scene (about +4 mm), the barn engraved on it, its bottom hidden behind the field;
    - part 5 (glued on 4): two tractors (mirrored), trees, field — contour + engraving with background, each with its own engraving file;
      the farmer in the middle — contour + engraving; everything stays the same, only the face changes for every customer;
      the windmill — silhouette with cut-outs;
    - small parts cut separately and glued on the windmill (blades, hub, vane — to be confirmed).

## Where things live
- Everything for the constructor is in `/constructor`:
  - `scripts/` — scripts;
  - `source/` — source DXF files;
  - `generated/` — generated pictures;
  - `output/` — finished layouts.
- The site (index.html and the other pages) is not touched without the owner's request.

## Secrets
- The repository is public.
- `GEMINI_API_KEY` is read only from the environment variable.
- The key is never written to files, never committed and never printed in logs.

## Source DXF
- Source DXF files are not committed without the owner's confirmation (`source/*.dxf` is in `.gitignore`).

## Key holder builder on the site (`keyholder.html`)
- Files: `keyholder.html`, `assets/js/keyholder.js` (UI, model, laser SVG, order), `assets/js/keyholder3d.js` (3D, three.js),
  `assets/js/kh-theme.js` (theme picture -> laser layers), `assets/data/keyholder_base.json` (body, from `scripts/keyholder_parts.py`),
  `assets/data/themes/` (themes: `index.json` + one picture each), fonts in `assets/fonts/` (10, Latin + Cyrillic, see FONTS.md).
- The body never changes. The person changes: theme (cap), hooks 1–7 (slots in parts 2, 3, 11 are respaced evenly, max ±90 mm),
  height of the bent front (part 7, the rim of the shelf): 30 mm ±15 (owner), text (up to 30 characters) with its place and one of 10 fonts.
- Text places (owner): «cap» = name plate glued on the cap; «front» = the bent strip 7; «back cover» = the 2 mm overlay 16; «inside» = the rear sheet 13.
- Assembly (worked out from the joints, `ASM` in keyholder.js): from the wall — hangers 14/15, rear sheet 13, main wall 1, overlay 16.
  The shelf is walls 3 (bottom) + 2 (top) stacked, their 180 mm tab in the long slot of part 1 (5.8 mm = 2 × 2.9).
  Hooks: flange in wall 2, neck in wall 3, tail in the rail 11 under the shelf. Plate 12 closes the box under the shelf between part 1 and the rail.
  Side ends 4/5 go down through both shelf walls and with their tab into the vertical slots of part 1. The bent strip 7 wraps the shelf (inner radius 20 = shelf corners).
- Laser SVG per thickness: red 0.1 mm = cut, blue = living hinge (cut), black = engrave, green = engrave on the back side. Sheet width 600 mm (`SHEET_W`).

## Theme template (the system for every theme)
- A theme is ONE picture: black art on white (PNG, JPG or SVG), wide (about 25 : 11).
- Layout: left figure, centre object, right figure (mirror images), all standing on one line at the bottom, touching each other. No text in the picture.
- The site does the rest automatically (`kh-theme.js`): every dark area = engraving; each separate figure (holes filled, gaps under 1.5 mm closed,
  parts under 2 mm removed) = a 3 mm piece glued on the cap; the cap back = 4 mm contour around all pieces (gaps up to 6 mm bridged),
  joined to part 13 and cut with it (dark); a back island that does not reach part 13 gets a 10 mm bridge.
- The art is fitted into 250 × 110 mm, centred, its bottom on the top edge of part 13.
- New theme from one word: `GEMINI_API_KEY=… python3 scripts/theme_from_topic.py <word> --id <id> --name "<name>"`
  (writes `assets/data/themes/<id>.png`, adds it to `index.json`). Layouts for royal, farm, hockey are in the script.
- On the site, «Theme in one word» calls the Worker `POST /api/kh-theme` (needs KARLO_CFG.api and the Worker deployed with GEMINI_API_KEY).
- Gemini image generation needs billing on the Google AI Studio project: on the free tier the image quota is 0.
- royal, hockey, farm are demo SVG themes drawn by hand until Gemini can draw them.

## Royal theme (owner's own drawing)
- Source: the owner's DXF of the whole royal kit + the crown engraving picture (not committed). `scripts/royal_theme.py DXF JPG` → `assets/data/themes/royal.json`.
- Rear sheet 13 gets the crown silhouette, main wall 1 gets the two lion silhouettes (outlines replaced).
- Crown piece (3 mm): contour cut with its windows + engraving of the owner's crown picture (traced, fitted to the windows, clipped to the piece). Glued on 13's crown, flush with wall 1.
- Lions (3 mm): outer line cut, inner lines engraved. Glued on wall 1's lion silhouettes.
- A theme with `vec` in index.json is a ready vector theme; the site does not trace it.

## Farm theme (owner's mock-up)
- `scripts/farm_theme.py MOCKUP.jpg` → `assets/data/themes/farm.json`: dark back (whole outline, joined to rear sheet 13, contour cut) + light piece 2.5 mm smaller (contour cut + engraving).
- With a ready (vector) theme the text goes to the 2 mm front cover 16 by default; the cap is full of art.
- Your face (farm): the visitor uploads any photo; the browser (free, nothing sent anywhere) crops it to the farmer's face oval (12.6 × 15.6 mm), levels it and dithers it to 1-bit dots, 10 px/mm. The drawn face is cut out of the engraving by the oval (`engraveNoFace`), the photo goes in its place. In the laser SVG it is an embedded 1-bit PNG clipped to the oval = raster engrave.
- AI face (farm): «Draw the face with AI» sends the photo (≤768 px JPEG) to the Apps Script (`kind:"face"`), which calls Pollinations `kontext` (/v1/images/edits) with the key from Script Properties `POLLINATIONS_KEY` and a daily cap `FACE_DAILY` (default 40). The answer (front-facing woodcut portrait) is cropped to the oval and thresholded (clean lines, no dots). The key is never in the site code.
