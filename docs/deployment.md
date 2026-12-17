# Подготовка и проверка деплоя MedCare на Vercel

Инструкция описывает подготовку и проверку окружения. Она не публикует приложение и не применяет миграции к удалённой базе.

## 1. Конфигурация приложения

- Проект использует Next.js `16.4.6`, Node.js `24` (ограничение в `package.json` и `.nvmrc`), App Router и корневой `proxy.ts`.
- Build command: `npm run build`; запуск в production: `npm start` / `next start`. Указанный проектом bundler — Webpack.
- Для Vercel оставьте Framework Preset `Next.js`, команду установки `npm ci` и стандартный output. Отдельный `vercel.json` сейчас не нужен.
- Проверка локальной сборки и всех тестов описана в разделе «Проверки перед релизом».

## 2. Переменные окружения

В Vercel для Preview и Production добавьте значения из своего Supabase-проекта:

| Переменная | Область | Назначение |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | публичная конфигурация | URL Supabase-проекта |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | публичный ключ Supabase | доступ клиентского SDK; это publishable key, не service role |

В `.env.example` также указаны `ANTHROPIC_API_KEY` и `ANTHROPIC_MODEL`, но в текущем коде проекта обращений к ним не найдено. Не добавляйте их в Vercel, пока соответствующий LLM-сценарий не подключён к этому приложению.

Переменные GlitchTip через `@sentry/nextjs` перечислены в `docs/sentry.md`. `SENTRY_AUTH_TOKEN` — секрет только для загрузки sourcemaps в GlitchTip; `SENTRY_URL` задаёт адрес GlitchTip для upload и не имеет префикса `NEXT_PUBLIC_`.

Задайте секретные значения через настройки Vercel, а не в Git. После изменения переменных потребуется новая сборка/deployment.

## 2.1 Точные действия в Vercel

После отправки согласованной ветки в GitHub:

1. В Vercel выберите **Add New → Project**, импортируйте `lukiiich/training` и задайте Root Directory `.` (корень репозитория), Framework Preset `Next.js`, Node.js `24.x`.
2. Оставьте Install Command `npm install` (или `npm ci`) и Build Command `npm run build`; не задавайте Output Directory вручную.
3. До первого Preview deployment заполните **Settings → Environment Variables** для Preview значениями выделенного тестового Supabase-проекта: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Не используйте service role/secret key.
4. В Supabase test project откройте **Authentication → URL Configuration** и добавьте точный Preview origin в Redirect URLs; укажите Site URL тестового проекта и проверьте email confirmation. Не разрешайте произвольные wildcard-домены.
5. Создайте Preview deployment из ветки, откройте **Deployments → Preview → Visit**, проверьте `/api/health`, вход, наличие доступного тестового врача и полный сценарий из `docs/acceptance.md` на отдельном тестовом пациенте.
6. Если используется GlitchTip, добавьте только test-project DSN в Preview переменные `NEXT_PUBLIC_SENTRY_DSN` и `SENTRY_DSN`. Для загрузки sourcemaps дополнительно задайте `SENTRY_URL` (адрес GlitchTip), `SENTRY_AUTH_TOKEN` как Secret, `SENTRY_ORG` и `SENTRY_PROJECT` как build variables. После изменения переменных запустите новый Preview deployment и проверьте, что sourcemaps не доступны публично.
7. Перед Production выберите **Settings → Environment Variables → Production** и добавьте уже проверенные production Supabase значения и production GlitchTip DSN (если настроен). Настройте production Site URL/Redirect URLs в отдельном Supabase production-проекте, перепроверьте выбранный проект и сначала выполните production deploy через Vercel UI.
8. После deploy проверьте Production `/api/health`, вход и запись отдельной тестовой учётной записи. Не используйте тестовый E2E скрипт против Production.

Production migration/deploy остаётся отдельным решением владельца. Эта инструкция не разрешает применять миграции: сначала согласуйте целевой проект и SQL-план, применяйте изменения только после явного разрешения.

## 3. Supabase Auth URL

В Supabase Dashboard откройте **Authentication → URL Configuration**:

1. Установите **Site URL** на основной HTTPS-домен production.
2. Добавьте точный production redirect URL, нужный для email confirmation и reset flow.
3. Для Preview добавляйте только нужные Vercel preview URL и ограничьте wildcard командой/slug. Не используйте открытый `**` для production.
4. Проверьте письмо подтверждения регистрации и возврат на разрешённый домен.

Сейчас `supabase/config.jsonc` описывает только локальную конфигурацию (`127.0.0.1`). Регистрация в `app/login/page.tsx` не передаёт `emailRedirectTo`, поэтому production-поведение зависит от Site URL и шаблона email в Supabase.

## 4. Миграции Supabase

В репозитории есть две миграции: начальная схема/политики и изменение проверки отмены ожидающей записи. До деплоя:

1. Просмотрите SQL и сопоставьте последовательность миграций с историей проекта Supabase.
2. Убедитесь, что staging и production целевые проекты различаются и выбран верный проект.
3. Сначала примените миграции на отдельной staging-базе, проверьте RLS, вход, создание и отмену записей.
4. Для production подготовьте резервное копирование и план совместимости приложения со схемой.
5. Production-миграции запускайте только после отдельного явного разрешения владельца проекта.

В рамках этой подготовки удалённая база не подключалась и миграции не применялись.

## 5. Проверки перед релизом

GitHub Actions использует нерабочие локальные placeholder-значения Supabase только для prerender/build и smoke E2E; CI не подключается к Supabase. Полный интеграционный Playwright-тест требует выделенного Supabase test project и отдельного тестового пациента. Для Vercel всегда указывайте реальные значения выбранного test/staging или production Supabase-проекта.

Обычная локальная проверка:

```powershell
npm ci
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Полный браузерный сценарий создания и отмены записи запускайте только с переменными выделенного test Supabase-проекта и тестовой учётной записи. Перед `npm run build` передайте `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `MEDCARE_E2E_TEST_PROJECT=true`, `MEDCARE_E2E_PATIENT_EMAIL` и `MEDCARE_E2E_PATIENT_PASSWORD` в окружение процесса. Для удалённого non-production проекта дополнительно задайте `MEDCARE_E2E_ALLOW_REMOTE_TEST_PROJECT=true`, затем выполните:

```powershell
npm run build
npm run test:e2e:appointments
```

Тест создаёт динамический будущий слот, подтверждает его отображение и отменяет запись. Отменённая запись остаётся в test database; тест не удаляет данные. Без тестовых env-переменных integration test пропускается, smoke E2E продолжает выполняться.

Затем на Preview deployment:

- проверить `/api/health`;
- зарегистрировать/войти тестовым пациентом;
- выбрать врача, создать запись на доступный будущий слот и убедиться, что запись видна в «Мои записи»;
- проверить отказ на некорректное время и конфликт занятого слота;
- проверить logout и повторный вход;
- проверить события GlitchTip только по инструкции `docs/sentry.md` и только в тестовом GlitchTip-проекте.

Не используйте реальные медицинские данные. CI уже выполняет typecheck, unit-тесты, build и Playwright smoke-тест; интеграционный сценарий с Supabase требует отдельного staging-прогона.

## 6. Подготовка Render Web Service

Приложение использует динамический App Router, Supabase SSR, корневой `proxy.ts`, Server Actions и Route Handlers. Поэтому на Render нужен **Node Web Service**, не Static Site. Next.js 16 поддерживает полный набор функций через обычный Node.js server (`next start`); Render также описывает Next.js Web Service с командами установки/сборки и запуска. Текущая конфигурация проекта совместима с этим способом: `next.config.ts` не включает static export, а `package.json` содержит production build/start scripts. Дополнительный custom server и настройки `next.config.ts` не нужны.

В корне репозитория подготовлен `render.yaml` для Web Service `medcare`:

- ветка: `codex/glitchtip-integration`;
- Build Command: `npm ci && npm run build`;
- Start Command: `npm run start`;
- health check: `/api/health`;
- Node.js: версия `24` из существующих `.nvmrc` и ограничения `engines` в `package.json`;
- автоматический deploy при последующих push отключён (`autoDeployTrigger: "off"`).

`render.yaml` не содержит секретов. Blueprint запросит значения двух обязательных переменных как `sync: false`. Render выполняет первый deploy при создании/синхронизации сервиса; не подтверждайте создание сервиса, пока не готовы проверить Preview/test окружение и вручную добавить его переменные. Файл описывает конфигурацию, но не создаёт сервис и не публикует приложение.

### Подключение после push согласованной ветки

1. В Render выберите **New → Blueprint**, подключите GitHub-репозиторий `lukiiich/training` и укажите файл `render.yaml` в ветке `codex/glitchtip-integration`. Для подключения GitHub Render потребует вход и разрешение доступа к репозиторию — выполните это действие в своём аккаунте.
2. При настройке Blueprint укажите значения только отдельного **test/staging Supabase** проекта для `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Не используйте service role/secret key. Если выбранные переменные ещё не готовы, остановитесь до подтверждения создания ресурса.
3. Проверьте конфигурацию сервиса: runtime `Node`, ветка `codex/glitchtip-integration`, команды выше, Node 24, health check `/api/health`, авто-деплой выключен. Выберите подходящий план/регион и проверьте стоимость до подтверждения создания.
4. Создание Blueprint/Web Service запускает первый deploy. Дождитесь статуса Live и откройте выданный Render URL. Проверьте `/api/health`, затем вход тестового пациента и полный сценарий из `docs/acceptance.md` на отдельной тестовой учётной записи и базе.
5. В Supabase test project откройте **Authentication → URL Configuration**. Установите Site URL на точный Render URL и добавьте необходимые точные Redirect URLs для email confirmation/reset. Не добавляйте широкие wildcard домены. Проверьте подтверждение почты и возврат на разрешённый адрес.
6. Для GlitchTip задайте только тестовые `NEXT_PUBLIC_SENTRY_DSN` и `SENTRY_DSN` через Render **Environment**. Если нужна загрузка source maps при сборке, дополнительно задайте `SENTRY_URL` (URL сервера GlitchTip), `SENTRY_AUTH_TOKEN` (Secret), `SENTRY_ORG` и `SENTRY_PROJECT`. После изменения build/runtime переменных выполните ручной deploy из Render Dashboard, затем проверьте функциональность и мониторинг.
7. Перед использованием Production создайте/проверьте отдельную конфигурацию с production Supabase и production GlitchTip проектами, URL/Redirect URLs и резервным планом. Явно проверьте выбранные значения и целевые ресурсы. Не переносите в production test credentials и не запускайте production миграции без отдельного согласования.

Render Blueprint и Dashboard могут запустить первый deploy при создании сервиса. На этапе подготовки Blueprint GitHub ещё не подключали, Render Service не создавали, приложение не публиковали, удалённую базу не меняли и миграции не применяли. Позднее production deployment и его rollback отражены ниже. Инструкции Vercel выше остаются действительными для Vercel и не заменяются этой секцией.

## 7. Фактический Production rollback Render

15.12.2026 Render выполнил rollback с версии приложения `bfed01a` на предыдущую успешную `5547bf5`. В Render → Deploys операция отображается с Trigger `Rollback`, восстановленный deployment успешен. Длительность операции — 21,7 секунды.

После rollback публичный endpoint [`/api/health`](https://medcare-odyr.onrender.com/api/health) вернул HTTP 200 и JSON с `ok: true`. Это единственная подтверждённая после rollback проверка: авторизация и создание/отмена записи повторно не проверялись.

Rollback Render переключает версию приложения и не откатывает базу Supabase: её схема, миграции и данные требуют отдельного плана. В рамках указанной операции rollback Supabase не заявляется; совместимость приложения с текущей схемой/данными после rollback отдельно не проверялась. Подробная запись находится в `DECISIONS.md`.

Проверяемые ссылки: [Render: Deploy a Next.js App](https://render.com/docs/deploy-nextjs-app), [Render: Setting Your Node.js Version](https://render.com/docs/node-version), [Render Blueprint specification](https://render.com/docs/blueprint-spec), [Next.js: Deploying to Platforms](https://nextjs.org/docs/app/guides/deploying-to-platforms).
