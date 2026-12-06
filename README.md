# Karlo_design

Static website of Karlo_design, a creative studio in Tampere, Finland (Production · Media Lab · Workshop).
It is plain HTML, CSS and JS, with no build step. It is served by GitHub Pages.

## Structure
- `index.html`: home page (hero with a live laser-engraving animation, three experiences, Production, Media Lab, Workshop, schedule, About, sign-up form, contacts)
- `medialab.html`: Karlo Media Lab page (concept, session steps, projects, videos, gallery, sign-up)
- `assets/css/site.css`: the shared design system (palette, typography, components, animations)
- `assets/js/site.js`: shared behaviour (languages EN/FI/RU/UA, menu, transitions, reveals, form → WhatsApp/SMS)
- `assets/js/home.js`, `assets/js/medialab.js`: page texts in 4 languages and page-specific scripts
- `assets/img/`: visual library (WebP + AVIF, 800 and 1600 px)

## Editing content
- **Texts:** edit the `T` dictionaries in `assets/js/home.js` / `assets/js/medialab.js`. Shared texts (menu, form, contacts) are in `assets/js/site.js`.
- **Videos (Media Lab):** add an entry to `VIDEOS` in `assets/js/medialab.js`. Use an mp4 in `video/` or a YouTube id.
- **Gallery (Media Lab):** put photos in `img/medialab/` and list their file names in `GALLERY`. The repository is public, so blur children's faces first.
- **Images:** the pictures in `assets/img/` are digital renders made for this site, not photographs. To use real photos, replace the files and keep the same names and sizes (1600×1200 and 800×600).
