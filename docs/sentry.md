# GlitchTip с Sentry SDK

MedCare отправляет ошибки в GlitchTip через совместимый SDK `@sentry/nextjs` (в lockfile установлен `11.27.0`). GlitchTip рекомендует официальный Sentry Next.js SDK. Проект остаётся на Next.js `16.4.6`, App Router и Webpack; SDK подключается через текущие Next.js instrumentation hooks.

## Файлы интеграции

- `instrumentation-client.ts` — браузерная инициализация и App Router navigation hook. В Next.js 16 это имя файла для client instrumentation; отдельного `sentry.client.config.ts` в проекте нет и он не нужен.
- `sentry.server.config.ts`, `sentry.edge.config.ts` — server и edge runtime инициализация.
- `instrumentation.ts` — загружает соответствующий runtime-конфиг и передаёт серверные request errors в `Sentry.captureRequestError`.
- `app/global-error.tsx` — передаёт ошибку корневого сегмента в SDK.
- `next.config.ts` — `withSentryConfig` для Webpack и настройка URL GlitchTip для source-map upload.
- `app/api/sentry-test/route.ts` — тестовый маршрут: намеренно бросает исключение только при `NODE_ENV=development` и `SENTRY_TEST_MODE=true`; в остальных случаях отвечает 404.
- `lib/observability/appointment-actions.ts` — Server Actions передают только безопасное общее сообщение и имя действия, без аргументов, ответа, текста ошибки Supabase и пользовательских данных.

Next.js вызывает `onRequestError` для ошибок Route Handlers, а SDK `captureRequestError` фиксирует событие. Локальная проверка с фиктивным DSN и mock HTTP-приёмником подтвердила, что `/api/sentry-test` вернул 500 и отправил envelope с тестовым событием. Внешнее событие GlitchTip не отправлялось и не подтверждалось.

## Переменные окружения

| Переменная | Где задавать | Назначение |
|---|---|---|
| `NEXT_PUBLIC_SENTRY_DSN` | Render/Vercel Environment для целевого окружения | DSN GlitchTip для браузерного SDK; DSN не является auth token |
| `SENTRY_DSN` | Render/Vercel Environment для целевого окружения | DSN GlitchTip для server/edge SDK |
| `SENTRY_URL` | Render/Vercel build environment, только если включена загрузка sourcemaps | Base URL GlitchTip; направляет build plugin на правильный сервер вместо `sentry.io` |
| `SENTRY_AUTH_TOKEN` | Secret в Render/Vercel build environment, только для sourcemaps | GlitchTip auth token для upload; не добавлять в `NEXT_PUBLIC_` |
| `SENTRY_ORG`, `SENTRY_PROJECT` | Render/Vercel build environment, только для sourcemaps | Идентификаторы организации и проекта GlitchTip |
| `SENTRY_TEST_MODE` | Только локальный development процесс | Явно включает тестовый endpoint; в production он всегда закрыт |

Для приёма ошибок достаточно двух DSN. Загрузка source maps включается только при одновременном наличии `SENTRY_URL`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` и `SENTRY_PROJECT`; если хотя бы одного значения нет, upload отключён. В `next.config.ts` `SENTRY_URL` передаётся SDK как `sentryUrl`. Если sourcemaps не нужны, не создавайте и не задавайте build auth token.

В конфигурации выключены performance traces, не подключены Session Replay и сбор user info; тела HTTP-запросов не передаются. Не добавляйте заголовки авторизации, query-параметры, пароли, медицинские сведения или другие персональные данные в события, breadcrumbs и tags. На Render храните значения только в Environment, не в Git.

## Как проверить тестовое событие

Проверяйте только локально и только с DSN отдельного GlitchTip test project. Не используйте production DSN. Не помещайте DSN в код, историю команд, issue или чат; задайте его в окружении локального процесса через свой менеджер секретов. Например, в PowerShell переменные процесса должны содержать значения `NEXT_PUBLIC_SENTRY_DSN` и `SENTRY_DSN`, а также:

```powershell
$env:SENTRY_TEST_MODE = "true"
npm run dev
```

Затем отправьте **GET** на `http://localhost:3000/api/sentry-test` без query string и тела. Ожидается HTTP 500. В GlitchTip откройте проект test и проверьте наличие issue с исключением `Sentry test event from local development`. Считайте реальную доставку подтверждённой только после того, как событие видно в GlitchTip. Без DSN проверяется лишь локальный маршрут/сборка, а не внешний приём событий.

`SENTRY_TEST_MODE` действует только в локальном development; на production сборке endpoint возвращает 404 даже при случайно заданном флаге. Не включайте его для production. Сам маршрут создаёт только одно тестовое исключение и не содержит данных пользователя.

## Проверка ошибки из продуктового сценария

1. Используйте отдельные GlitchTip и Supabase test projects и тестового пациента. DSN задайте только локальному процессу или Render тестовому окружению.
2. В изолированной локальной среде вызовите неожиданный отказ PostgREST после входа и отправьте действие создания/отмены записи. Не меняйте production зависимости, схему или данные.
3. Продукт должен показать безопасное общее сообщение; Server Action отправляет событие `Unexpected MedCare server action failure` с тегом действия. Конфликты слота, ошибки валидации и отказ входа не отправляются как неожиданные ошибки.
4. Подтвердите событие непосредственно в GlitchTip. Если Auth недоступен и действие не доходит до PostgREST, это не проверяет capture-путь Server Action.

Не проводите эту проверку с production Supabase и не останавливайте production сервисы. Внешнее GlitchTip событие из продуктового сценария отдельно не генерировалось и не подтверждалось.

## Источники

- [GlitchTip: Next.js SDK](https://glitchtip.com/sdkdocs/javascript-nextjs/)
- [GlitchTip: JavaScript SDK](https://glitchtip.com/sdkdocs/javascript/)
- [GlitchTip: Sentry API compatibility](https://glitchtip.com/documentation/integrations/)
- [Next.js: instrumentation file convention](https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation)
