# CLAUDE.md — what every helper must know about Karlo_design

Read this file first. Keep it up to date: add what you learn.

## The project
- **Karlo_design** — creative studio of Mykola (Kolya) Hrybanov «Karlo», Tampere, Finland (Keskustori 4). Wood, media, education.
- Site address: **https://karloworld.com** (owner's domain, Cloudflare DNS → GitHub Pages; `CNAME` file). Site: plain HTML + CSS + JS, **no build step**, served by **GitHub Pages** from `main` (repo `karlo_design`). Public repository.
- Sections (the «3 worlds» + more):
  - **Karlo Production** (`production.html`) — laser cutting/engraving to order.
  - **Karlo Media Lab** (`medialab.html`) — media classes for children, **1.5 h**.
  - **Karlo Workshop** (`workshop.html`) — woodworking classes for children, **2 h**; star medallion programme; student room `studio.html` (3D plywood kit builders, «Choose for the class»), cabinet `cabinet.html`.
  - **About** (`about.html`) — Karlo, his 3D models (knob gallery with the neural-net knob), reviews, contacts.
  - **«I'm a creator»** (`creator.html`) — hub of builders: keychain `constructor.html`, box `box.html`, key holder `keyholder.html`.
  - **«Game — win a discount»** (`game.html`) — snake for three; codes checked by the Apps Script.
  - Also: `account.html`, `admin.html`, `privacy.html`, `karlo-ai-demo.html`, `index.html` (home).
- **Contact phone / WhatsApp: +358 41 577 8406** (wa.me/358415778406) — the only number on the site; the label is just «Запись / Bookings» (no names).
- **Schedule:** Google Calendar «Karlo Schedule», id in `CAL_ID` in `assets/js/home.js`; time zone **Europe/Helsinki**. Media Lab sessions 1.5 h, Workshop 2 h.

## Languages — always all four
- **ru, fi, uk, en** (`LANGS` in `assets/js/site.js`; English is the default; `?lang=` and `localStorage.lang`).
- Shared texts: `COMMON` in `site.js`. Page texts: the dictionary of each page script, registered with `KD.page(dict)`; HTML uses `data-i18n`, `data-i18n-html`, `data-i18n-attr="attr:key"`, `data-list`.
- **Any new visible text must be added in all 4 languages.** Scripts that render text call `KD.t(key)` and re-render in `KD.onLang(fn)`.
- Texts for the master/owner (e-mails, Apps Script, descriptions sent to the workshop) are in **Russian**.

## Style (the bar is «бомба»)
- Modern, simple, with illustrations; dark warm background, gold accent (`--gold`), wood textures. Fonts: Cormorant Garamond (display), Manrope (UI). Buttons: `.btn`, `.btn.pri`, `.lnk` — one style everywhere; 44 px touch targets; visible focus rings.
- Motion is welcome but must respect `prefers-reduced-motion` (`KD.reduce`). Sounds are generated with Web Audio (no audio files), unlocked on the first tap; vibration: Android `navigator.vibrate`, iPhone haptic tick via a hidden `<input type=checkbox switch>` (see `knob.js`, `joymenu.js`).
- **Children's faces in photos must be blurred** before a photo goes into the repo.
- Phones first: test at 390×844 (iPhone) and desktop 1280+.

## Files
- `assets/css/site.css` — the shared design system (big; append new rules near their section, or use a separate CSS file). Page-effect CSS: `fx-home.css`, `fx-make.css`, `fx-learn.css`, `fx-pages.css`; AI widget: `karlo-ai.css`.
- `assets/js/site.js` — KD core: languages, header, menu button `#mbtn`, transitions (`KD.leave`), reveals (`.rv`), order window, promo.
- `assets/js/joymenu.js` — the main menu as a **joystick** (shade, 4 sectors, windows per section, GAMES list, sounds and haptics). `window.KDJoy.toggle()` is called by `#mbtn`.
- `assets/js/knob.js` — rotary-knob galleries (`.knob-gal`, several per page); `neuro-knob.js` — the neural-net knob face.
- Builders: `constructor.js` (keychain), `box.js` + `box3d.js`, `keyholder*.js`, `kh-*.js`; AR/try-on `kd-ar.js`, `kd-tryon.js`.
- Workshop studio: `studio.js` (UI, sheets/prices, DXF/SVG, «Choose»), `studio-models.js` (STM: kinds, fire truck, geo helpers), `studio-kits.js` (STK: cars, motos, bikes), `studio-kits2.js` (adds to STK: night lights, dinos, planes, trees; robust polygon ops; `STM.legacy` maps old saved option values), `studio3d.js` (three.js renderer, moves, hinges), `studio-house.js` (STK.house: 10 house styles, finger-jointed walls, box-lid-hinge door; field labels per kind via `o_<kind>_<field>`). Search at the top of the studio: `studio-search.js` + `studio-search.css` (index from `STM.KINDS` + names from the studio dictionary in 4 languages + synonyms `KSYN`/`VSYN`/`STYLE_RX`; 2D plywood thumbnails from the parts; «size only» builder; `?q=`, `#make=kind&type=…`), wired through `window.STUDIO` in `studio.js`.
- **Design search («Моя мастерская», studio.html; replaced studio-search.js there):** any request → 10 rendered versions in a slider with the joystick rail → «Choose this one» opens the full editor. Files: `design-intents.js` (KDI: request → family / object / features / silhouettes, 4 languages; FAM/OBJ/MOD word tables), `design-variants.js` (KDV: ten versions per family; boxes from box-model.js, kits from STM; `any` = never «nothing»), `design-render.js` (KDR, module: one offscreen three.js renderer → JPEG per version, queued and cached), `design-search.js` + `design-search.css` (UI, joystick from svc-joy.css), `design-geo.js` (KDG: raster geometry — offsets, ≥4 mm bridges, toothpick spots, outlines), `design-gen.js` (the generator: kits `stand`, `shelf`, `feeder`, `tray`, `figure` (stand / layers / duo / panel / tag) built from construction methods; `theme` = a request whose words name shapes, e.g. «рыбалка» → fish, rod, boat made ten ways; KDSil). Box geometry lives in `box-model.js` (KDBox, shared by box.html and the search); box.html opens a chosen box from `#s=<base64url JSON {s:state, hide, q, name}>`.
- **Silhouettes:** `assets/data/silhouettes.json` — 580 outlines traced from the Noto Emoji font (Google, SIL OFL 1.1) with names from Unicode CLDR annotations (en/fi/ru/uk); units 0..500, y down; loaded only on the first search (`KDSil.load`). Rebuilt offline by a Node script (font → raster → KDG outlines), not at runtime.
- **Add a family to the design search:** (1) a kit: `STK.<kind> = o => model` + `STM.KINDS.<kind>` (chips = string arrays, sliders = [min, max, default, step]; the first of L/W/H is the size) + texts `k_<kind>`, `k_<kind>_d`, `o_<kind>_<field>`, option labels (`ty_`, `sy_`, … — check the prefix is not already used by another kind) in all 4 languages via `window.STUDIO_DICT` — see `design-gen.js`; load it before `studio.js`; (2) words in `FAM` (design-intents.js), `go:"gen"`/`"kit"`, `kind`; (3) ten versions: `KDV.add(fam, (I, rng, page) => [{go:"kit", kind, params, name:{en,fi,ru,uk}, specs:[…], key}])`. The 3D picture and the editor come for free.
- **Student cabinet prototype (studio.html `#me`, localStorage):** settings only in `kd-student-config.js` (`KD_STUDENT_CFG`: levels L1–L5 stars, prices base/sheet), logic + texts (`sc_*`, via `STUDIO_DICT`) in `kd-student.js` (`window.KDStudent`: store / progress / update / render), look in `kd-student.css`. Stars = finished works counted by id. `?demo=student` = sample data under a separate key. Owner's brief: student cabinet master prompt (stages 1–4, owner checks after each).
- **«Make your own model» (cabinet part 4):** `kd-student-make.js` + `.css` (studio.html and box.html). Big button in `#scActions` → wish window that MOVES the page's `#ss` design search into a `<dialog>` (same 10 versions / joystick / «Choose»; quick picks of the kinds) → existing editor; «Add to my works» saves `{id, name{4 langs}, kind, design:{go:"kit",kind,params}|{go:"box",s,hide}, specs, sheets, thumb, status:"parent", created}` via `KDStudent.update`, fires `kd:student-work`. Sheets come from `STUDIO.sheets()` (studio.js `layout`) / `BX.layout` (box.js). box.html shows the button only when the box came from the window (sessionStorage `kd_sc_make`). `KDStudentMake.open(id)` or `[data-sc-open=id]` reopens a work.
- **Karlo Core works API** (core/app.mjs + core/google/core.gs, client `kd-core.js`): `KDC.works.list()/put(work)/remove(id)` (thumb/photo as URLs, hashes in `thumbHash`/`photoHash`), `KDC.student.all()` (works summary + stars), `KDC.student.setStars(uid, count)`, `KDC.picture(hash)`, `KDC.refresh()`. A done work with a photo = one star (deterministic id, note `work:<id>`). Deploy: `.github/workflows/karlo-core-deploy.yml`, owner's steps `docs/karlo-core-setup.md` (https://api.karloworld.com). Tests: `node core/test/works.mjs`, `kdc.mjs`.
- Accounts: `kd-account.js` (Firebase), `firebase/` (rules, functions), `core/` (Karlo core server), `worker/` (Karlo AI Cloudflare Worker), `apps-script/Code.gs` (orders, requests, game codes, class orders — the owner redeploys it by hand).
- Vendored libraries in `assets/js/vendor/` (three.js r170, model-viewer, opentype, polygon-clipping, firebase) — do not update them casually.
- Cache busting: every `<script>`/`<link>` has `?v=...`; **bump the version on every page that loads a file you changed.**

**Design search master brief: `docs/karlo-design-intelligence.md`** (AI designer in the studio search bar: real AI images, QC, memory, iteration — read before touching design search).

**Owner's design brief: `docs/karlo-designer-brief.md`** (industrial designer + engineer role, recognisable originals, RANDOM 10, full project package per item). Read it before any product work.

## Rules of the house
- Never put keys or secrets in JS, HTML, the repo or session env (GEMINI_API_KEY only from the environment, never logged). The owner enters service keys himself. Never ask for a key in chat.
- Do not commit source DXF files without the owner's OK. Temporary files go to the scratchpad, not the repo.
- Do not fake features, prices or sizes. Do not hack or bypass services.
- **Prices are hidden on the site for now** (owner): the block at the end of `site.css` and `SHOW_PRICES` in `studio.js`. Do not show any € amounts to visitors until the owner says so (e-mails to the owner still carry them).
- Do not break: the 4 languages, the order flows (Apps Script `REQ_ENDPOINT`/`ENDPOINT`), the game codes, accounts/Firebase rules, AR, existing saved designs in `localStorage` (map old types to new ones).
- **Plywood is always 3 mm** (studio and box builders: no thickness choice).
- Workshop plywood rules: sheet 300×300 (`SHEET_W/H` in `studio.js`), class 15 € incl. one sheet, +2 € per extra sheet with parent consent (`KD_STUDENT_CFG.price` in kd-student-config.js — the one place; studio.js reads it); biggest part ≤ sheet, smallest part ≥ 4 mm; **plywood only — no cylinders**: shafts are strips of one layer, parts fitted on them have rectangular holes, they turn in round holes; hinges like the box lid (square tongue in a round hole).
- Plywood mechanisms are shared in `STM.mech` (`studio-models.js`): `shaft`/`shaftHole`/`shaftR` (one-ply axle strips), `hingeDoor`/`tongueR`/`knuckleR`/`hingeOff` (box-lid hinges), `keepIn` (trims holes so `WOOD` = 4 mm of wood stays round them). Car plate slots sit `E = max(t, 4)` from the side edges.
- Standard joints in `STM.mech`: **`axle({name, key, x, y, t, hubR, bearings:[{z, ret, wheel}], moves})`** → shaft strips (1 strip AXW×t below `HUB_BIG` = 10 mm hub radius, else 2 strips AXW2×2t) + hub in each bearing plate + retainer (hole + 4 mm) + optional wheel, all `move:key` (spin about Z), **no glue**: cut-outs are press fits; cut the returned `hole` (hub + `FIT_TURN`) in every bearing plate and keep wood to `plateR`. **`round(poly, r, holes)`** fillets convex outer corners (skips edges < max(3r, 8 mm), never touches holes); `STM.build` applies it to every part (`roundR`: 3 mm, ~8 % of a small part's short side), unless `part.sharp` (own radius: `part.round`); `STM.raw` = the kit unrounded. 3D draws flat parts only: `model.extras` are ignored. Fits (3 mm ply, glue-free assembly): `KERF` .15, `FIT_PRESS` .1 per side (holes/slots drawn smaller than what goes in), `FIT_TURN` .25 radial play.
- **The owner's construction standard (Papa Carlo quality — engineered, not just drawn):**
  - Everything is cut flat from one 3 mm plywood; no volumes of any kind (no cylinders, spheres, turned parts) — not even in the 3D view.
  - Joints like the box: finger joints / tabs in closed slots, box-lid hinges (square tongue turning in a round hole).
  - **Rotation:** the shaft is a long plywood rectangle (strip). A round hub with a rectangular cut-out is slid onto it — **1 strip for small sizes, 2 parallel strips for big ones**. That hub turns inside a round hole of a second part (the bearing plate / body). It must not fall out: **a bigger round retainer** (also with the rectangular cut-out) sits on the shaft outside, and the wheel/part closes the other side.
  - **Glue-free assembly** (like the leading mechanical plywood kits): press fits, locking keys/pins through the strip shaft, wedges, snap tabs — no glue anywhere. Methods and tolerances: `docs/plywood-construction.md`.
  - **Layers (night lights, stacked parts):** layers pressed tightly face to face are aligned by **toothpicks as dowels** (owner's method): 2–4 round holes for a toothpick (**toothpick Ø 1.8 mm** = `TOOTHPICK_D`; drawn hole `TOOTHPICK_HOLE` = 1.7 mm, the laser kerf ~0.15 mm opens it to ≈1.85 mm: a snug guide), placed in solid wood of every layer, ≥4 mm from edges, at the same spots through the whole stack. Layers that are NOT tight (spaced apart) need no dowels: they stand in **slots like the box**, held by **tabs with an accordion (zigzag spring) cut** that press-fit into the slots.
  - **Every part is anchored and the kit must really assemble** (owner): nothing floats. Hinge brackets have tabs pressed into closed slots of the body and a round hole; the door/lid has a square finger (tongue) top and bottom that turns in that hole. Think through the assembly order (insert lower bracket → door finger into it → upper bracket over the upper finger), no part has to pass through another, swing clearance FIT_TURN.
  - **Rounded corners** on plywood parts (outer silhouette corners filleted; tabs and slots stay square).
  - Layered night lights and decorative parts: real, well-drawn scenes (clean silhouettes, believable shapes), with **engraving** in places (details, textures, names) — never vague blobs.
- **Owner (Dec 2026): no approvals needed — ship every small finished stage straight to the live site (main); the owner checks on the site and says what to change. Think spatially, find another path instead of stopping.** If a resource is missing (memory, compute, storage, an AI model), find a free one — combine many small free places (browser cache, IndexedDB, CDN-hosted files, free tiers, GitHub Pages, the visitor's own device/WebGPU) — always within each service's terms (no hacking or bypassing). Still: test before each push (phone + desktop, 4 languages, no console errors) and never break what works.
- Commits: clear message, end with the attribution lines given in the session. Helpers commit on their own branch/worktree; the lead merges into `main`.
- Teamwork: two helpers never edit the same file at the same time — split code into separate files and wire them in.

## Testing
- Serve the repo: `python3 -m http.server <port>` from the repo root; Playwright + Chromium are preinstalled (`require('playwright')`), WebGL via `--use-gl=swiftshader`.
- Check: phone (iPhone 13 profile) and desktop, all 4 languages, no console errors, reduced motion.
- Same-document hash links do not reload the page: click the UI instead.
