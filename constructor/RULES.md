# Karlo_design — product constructor: rules

The constructor for laser-cut products. It will later be connected to the «Я создатель» section of the site.

## Material
- Plywood 3 mm and 2 mm. Laser cutting and engraving.
- Which part is cut from which thickness: to be confirmed by the owner (from the full 3D model of the key holder).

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
