# KARLO FREE INFRASTRUCTURE MAP

Первоначальная карта (мастер-промпт, ч. 12.6). Условия бесплатных тарифов меняются — проверять перед опорой на них.

| Направление | Основной вариант (сейчас) | Альтернатива | Собственное решение |
|---|---|---|---|
| Сайт | GitHub Pages (бесплатно, статический) | Cloudflare Pages | локальный `python3 -m http.server` |
| Хранение проектов | localStorage + Karlo Core (works API) | IndexedDB, Google Drive (план) | KARLO Storage (план) |
| База знаний | `engineering/kb/*.json`, `kb/archetypes.json` в репозитории | Hugging Face Hub | KARLO Knowledge |
| Код | GitHub | Codeberg / GitLab | локальный Git |
| AI-текст | Cloudflare Workers AI (бесплатный лимит ~10k нейронов/день) | Pollinations (из браузера посетителя) | правила KDI + генераторы (работают без ИИ) |
| AI-картинки | Workers AI FLUX | Pollinations | 3D-рендер мастерской (design-render.js), KPhoto |
| 3D | three.js r170 (MIT, в vendor/) | — | KARLO Geometry (STM, KDBox, KGear) |
| 2D-булевы | polygon-clipping (MIT, в vendor/) | Clipper2 (план) | KDG (растровые смещения) |
| Раскрой | строки на листе 300×300 (studio.js) | SVGnest-подход (план) | KARLO Nesting |
| Экспорт | свой SVG/DXF R12 | maker.js | — |
| Вычисления | устройство посетителя | бесплатные квоты Workers | KARLO Local Engine (план) |

Платных сервисов нет. Ключи не хранятся в репозитории (правило дома).
