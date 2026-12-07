# KARLO AI — как подключить

Ключи вводятся только в **Cloudflare** (Workers → karlo-ai → Settings → Variables and Secrets → *Secret*)
или командой `npx wrangler secret put ИМЯ`. Их нельзя класть в чат, в код сайта, в HTML или в репозиторий.
Пока ключа нет, функция честно показана как «не подключено»: в админке (вкладка «Подключения») и в чате, где Карло предлагает написать мастеру в WhatsApp.

Порядок ниже — от обязательного к необязательному. Каждый шаг можно сделать отдельно, сайт при этом продолжает работать.

## 1. Cloudflare: Worker, база, хранилище (обязательно)

1. Зарегистрируйтесь на cloudflare.com (бесплатного тарифа хватает для начала).
2. На компьютере, в папке репозитория:
   ```bash
   cd worker && npm ci && npx wrangler login
   ```
   ```bash
   npx wrangler d1 create karlo-ai --location=weur
   ```
   Скопируйте `database_id` из ответа в `worker/wrangler.toml` (вместо нулей) — или в переменную GitHub `KARLO_D1_ID` (шаг 9).
   ```bash
   npx wrangler r2 bucket create karlo-ai-files --jurisdiction eu
   ```
   ```bash
   npm run migrate:remote && npm run seed:remote
   ```
3. Секрет для подписи ссылок на фото — любая длинная случайная строка:
   ```bash
   openssl rand -base64 48 | npx wrangler secret put APP_SECRET
   ```
4. Опубликуйте Worker: `npx wrangler deploy`. В ответе будет адрес вида `https://karlo-ai.<ваш-аккаунт>.workers.dev`.
5. Впишите этот адрес в `assets/js/karlo-config.js` → `api: "https://karlo-ai.…workers.dev"` (это не секрет) и опубликуйте сайт.
   Если адрес сайта другой, поправьте `ALLOWED_ORIGINS` и `SITE_URL` в `worker/wrangler.toml`.

## 2. ИИ — Anthropic (обязательно для ответов Карло)

1. console.anthropic.com → войдите → Settings → Billing: пополните баланс (оплата по факту использования).
2. Settings → API keys → Create key (название «karlo-ai»).
3. `npx wrangler secret put ANTHROPIC_API_KEY` — вставьте ключ в терминал.
4. Settings → Limits: поставьте месячный лимит расходов. Дневной лимит Карло (по умолчанию $1) меняется в админке → «Настройки».

Модель — `claude-haiku-5-5`, самая дешёвая ($0.10 / $0.50 за 1 млн токенов на входе / выходе). Сильнее, но примерно в 40 раз дороже — `claude-opus-5-5` (`MODEL` в `wrangler.toml`).

## 3. Админ-панель — Cloudflare Access (обязательно, чтобы открыть /admin)

1. Cloudflare → Zero Trust (бесплатно до 50 человек) → придумайте имя команды, например `karlo` → адрес будет `karlo.cloudflareaccess.com`.
2. Access → Applications → Add → *Self-hosted*: домен — адрес Worker, путь `admin` (защитит `/admin` и `/admin/api/*`).
   Policy: *Allow*, Include → *Emails* → ваш e-mail. Вход — по одноразовому коду на почту.
3. На странице приложения скопируйте *Application Audience (AUD) Tag*.
4. `npx wrangler secret put ACCESS_AUD` — вставьте AUD. В `wrangler.toml` впишите `ACCESS_TEAM_DOMAIN = "karlo.cloudflareaccess.com"`.
5. Откройте `https://karlo-ai.…workers.dev/admin`. Worker сам проверяет подпись Access, поэтому без входа админка не откроется, даже если правило настроено неверно.

## 4. Почта — Resend (письма о заявках)

1. resend.com → Domains → Add domain → добавьте DNS-записи у регистратора вашего домена → дождитесь «Verified».
2. API Keys → Create (права: *Sending access*).
3. `npx wrangler secret put RESEND_API_KEY`, `npx wrangler secret put OWNER_EMAIL` (куда присылать заявки).
4. В `wrangler.toml`: `MAIL_FROM = "KARLO AI <karlo@ваш-домен>"`.
5. Админка → «Подключения» → «проверить» у почты: придёт тестовое письмо.

## 5. WhatsApp — сообщения вам и ваши ответы (WhatsApp Cloud API)

1. developers.facebook.com → My Apps → Create app → *Business* → добавьте продукт **WhatsApp**.
2. WhatsApp → API Setup: добавьте и подтвердите номер, с которого будет писать Карло (это не может быть номер, уже работающий в обычном WhatsApp на телефоне). Скопируйте *Phone number ID*.
3. Постоянный токен: Business Settings → System users → создайте пользователя → Generate token (права `whatsapp_business_messaging`).
4. Секреты:
   - `WA_TOKEN` — токен; `WA_PHONE_ID` — Phone number ID;
   - `OWNER_WHATSAPP` — ваш личный номер, только цифры (`358405832066`);
   - `WA_APP_SECRET` — App settings → Basic → App secret;
   - `WA_VERIFY_TOKEN` — придумайте любую строку.
5. WhatsApp → Configuration → Webhook: URL `https://karlo-ai.…workers.dev/wa/webhook`, Verify token — тот же, что в `WA_VERIFY_TOKEN`; подпишитесь на поле `messages`.
6. Шаблон: WhatsApp разрешает писать вам первым только в течение 24 часов после вашего последнего сообщения этому номеру. Чтобы уведомления приходили всегда, создайте шаблон (Message templates → категория *Utility*, текст `KARLO: {{1}}`), дождитесь одобрения и впишите его имя в `WA_TEMPLATE` (`wrangler.toml`).
7. Как отвечать: ответьте («Ответить» / свайп) на сообщение с вопросом, или начните текст с номера: `#Q12 Да, успею к пятнице`. Написать клиенту в открытый разговор: `#C34 текст`.

## 6. Голос — ElevenLabs (необязательно)

1. elevenlabs.io → Profile → API Keys → Create (права: Text to Speech, Speech to Text, Voices — read).
2. `npx wrangler secret put ELEVENLABS_API_KEY`.
3. Админка → «Настройки» → «Показать голоса» → прослушайте и выберите → включите «Голос Карло» → «Сохранить».
   До этого кнопка микрофона на сайте скрыта.

## 7. Звонок по срочным вопросам — Twilio (необязательно)

1. twilio.com → купите номер с функцией Voice.
2. Секреты: `TWILIO_SID` (Account SID), `TWILIO_TOKEN` (Auth Token), `TWILIO_FROM` (купленный номер, `+1…`), `OWNER_PHONE` (ваш телефон, `+358…`).
3. Админка → «Настройки» → «Звонить мне по срочным вопросам». Звонок — только в рабочие часы.

## 8. Защита от ботов — Cloudflare Turnstile (рекомендуется)

1. Cloudflare → Turnstile → Add widget → домен сайта (`nickhrybanov-hue.github.io`) → режим *Managed*.
2. Site key — в `TURNSTILE_SITEKEY` (`wrangler.toml`, не секрет). Secret key — `npx wrangler secret put TURNSTILE_SECRET`.

## 9. Автоматическая публикация из GitHub (необязательно)

GitHub → Settings → Secrets and variables → Actions:
- *Secret* `CLOUDFLARE_API_TOKEN`: Cloudflare → My Profile → API Tokens → шаблон «Edit Cloudflare Workers» + права D1 Edit.
- *Variables*: `CLOUDFLARE_ACCOUNT_ID` (Workers → справа «Account ID»), `KARLO_D1_ID`.

После этого каждый push в `main` с изменениями в `worker/` проверяет типы, применяет миграции и публикует Worker (`.github/workflows/karlo-worker.yml`).
Без них workflow только проверяет код и пишет, что публикация не подключена.

## Проверка без реальных сервисов

```bash
cd worker && cp .dev.vars.example .dev.vars && npm run migrate:local && npm run seed:local
```
```bash
node test/mock.mjs & npx wrangler dev --local --port 8787 --test-scheduled
```
```bash
node test/scenarios.mjs
```
Все внешние сервисы заменены заглушкой `test/mock.mjs`; денег это не тратит.
