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

Sentry-переменные перечислены в `docs/sentry.md`; `SENTRY_AUTH_TOKEN` — только в серверной/build-конфигурации Vercel и не имеет префикса `NEXT_PUBLIC_`.

Задайте секретные значения через настройки Vercel, а не в Git. После изменения переменных потребуется новая сборка/deployment.

## 2.1 Точные действия в Vercel

После отправки согласованной ветки в GitHub:

1. В Vercel выберите **Add New → Project**, импортируйте `lukiiich/training` и задайте Root Directory `.` (корень репозитория), Framework Preset `Next.js`, Node.js `24.x`.
2. Оставьте Install Command `npm install` (или `npm ci`) и Build Command `npm run build`; не задавайте Output Directory вручную.
3. До первого Preview deployment заполните **Settings → Environment Variables** для Preview значениями выделенного тестового Supabase-проекта: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Не используйте service role/secret key.
4. В Supabase test project откройте **Authentication → URL Configuration** и добавьте точный Preview origin в Redirect URLs; укажите Site URL тестового проекта и проверьте email confirmation. Не разрешайте произвольные wildcard-домены.
5. Создайте Preview deployment из ветки, откройте **Deployments → Preview → Visit**, проверьте `/api/health`, вход, наличие доступного тестового врача и полный сценарий из `docs/acceptance.md` на отдельном тестовом пациенте.
6. Если используется Sentry, добавьте только test-project DSN в Preview переменные `NEXT_PUBLIC_SENTRY_DSN` и `SENTRY_DSN`. Для загрузки sourcemaps добавьте `SENTRY_AUTH_TOKEN` как Secret и `SENTRY_ORG`, `SENTRY_PROJECT` как обычные build variables. После изменения переменных запустите новый Preview deployment и проверьте, что sourcemaps не доступны публично.
7. Перед Production выберите **Settings → Environment Variables → Production** и добавьте уже проверенные production Supabase значения и production Sentry DSN (если настроен). Настройте production Site URL/Redirect URLs в отдельном Supabase production-проекте, перепроверьте выбранный проект и сначала выполните production deploy через Vercel UI.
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
- проверить события Sentry только по инструкции `docs/sentry.md` и только в тестовом Sentry-проекте.

Не используйте реальные медицинские данные. CI уже выполняет typecheck, unit-тесты, build и Playwright smoke-тест; интеграционный сценарий с Supabase требует отдельного staging-прогона.
