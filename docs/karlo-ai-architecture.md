# KARLO AI — архитектура (этап 1)

## Что есть на сайте
- Статика на GitHub Pages, без сборки: 12 HTML-страниц, `assets/css/site.css` (дизайн-система), `assets/js/site.js` (общий: `window.KD`, языки en/fi/ru/uk, меню, анимации).
- Палитра: `--bk #090909`, `--wb #15120F`, `--gold #D9A441`, `--ww #F5F1E9`, `--wood #704323`, `--gray #A7A29B`.
  Шрифты: Cormorant Garamond (`--fd`, заголовки, курсив `<em>`), Manrope (`--fb`, текст и UI). Плёночное зерно поверх всего (`body::after`, z-index 150).
- Плавающие элементы, которые нельзя перекрывать: `.wdock` (низ по центру, z 90, на страницах с `data-world`), `.promo-chip` (Workshop), кнопка «Наверх» в подвале, ручка-крутилка галереи.
- Уже есть бэкенд на Firebase (`firebase/`, `kd-account.js`, `admin.html`): аккаунты, игры, сертификаты, заказы из конструкторов через Apps Script. Конфиг Firebase пока не заполнен.

## Решение
KARLO AI — **независимый модуль**: отдельный Cloudflare Worker и отдельная админка `karlo-admin.html`.
Почему не Firebase: Cloud Functions требуют тариф Blaze (карта), Firebase ещё не настроен, а KARLO должен заработать сам по себе.
Cloudflare: бесплатный уровень, данные в ЕС, SSE-стрим, cron, D1/R2/KV рядом, Access для админки. Существующий `admin.html` (сертификаты) не трогаем.

```
GitHub Pages                              Cloudflare Worker «karlo-ai» (TypeScript, EU)
assets/js/karlo-ai.js  ── HTTPS/SSE ──▶   /api/config     настройки для виджета (вкл/выкл, голос)
  персонаж SVG, чат, голос, lip-sync       /api/chat       цикл Claude + инструменты, стрим
karlo-admin.html ── Access JWT ──▶        /api/upload     фото → R2
                                          /api/order      подтверждение заявки (кнопка клиента)
                                          /api/history    восстановление диалога, удаление данных
                                          /api/tts        голос ElevenLabs (с метками времени)
                                          /api/stt        распознавание (запасной путь)
                                          /wa/webhook     ответы владельца из WhatsApp
                                          /admin/*        админка (Cloudflare Access)
                                          cron            очистка через 90 дней, напоминания
                                          D1: conversations, messages, orders, owner_questions, kb_items, settings
                                          R2: фото клиентов и файлы базы знаний; KV: лимиты
```

## LLM
- `@anthropic-ai/sdk`, модель `claude-opus-5-5` (по скиллу claude-api), `effort: low` для живого чата, стрим.
- Собственный цикл инструментов (нужен для human-in-the-loop, логирования и запрета отправки заявки без кнопки клиента).
- Системный промпт + база знаний в начале запроса с `cache_control` (prompt caching).
- `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`) на случай отказа модели.
- Дневной бюджет токенов в D1; при превышении — честный режим «напишите мастеру в WhatsApp».

## Безопасность и GDPR
CORS только для сайта, Turnstile, лимиты по IP (хэш с солью) и по сессии, проверка файлов по magic bytes, подписанные ссылки R2, экранирование, проверка подписи вебхука WhatsApp, проверка JWT Access в админке. Согласие перед отправкой контактов, раздел в `privacy.html`, удаление/экспорт, автоочистка через 90 дней.
