# Karlo_design — product constructor: rules

The constructor for laser-cut products. It will later be connected to the «Я создатель» section of the site.

## Material
- Plywood 3 mm. Laser cutting and engraving.

## First product: wall key holder
- The base is always the same.
- The top part (the «cap») changes with the theme.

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
