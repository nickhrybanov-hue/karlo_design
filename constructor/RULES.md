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
