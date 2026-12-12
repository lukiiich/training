# Интеграция Sentry

В проект добавлен `@sentry/nextjs`. Конфигурация рассчитана на установленный Next.js 16 App Router и команды проекта с Webpack. Перед обновлением Next.js или переходом на Turbopack сверяйте настройки с официальными [инструкциями Sentry для Webpack](https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/webpack-setup/) и [общей настройкой Next.js](https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/).

## Файлы

- `instrumentation-client.ts` — инициализация браузера и App Router navigation hook.
- `sentry.server.config.ts`, `sentry.edge.config.ts` — серверные runtime-конфигурации.
- `instrumentation.ts` — регистрация runtime-конфигов и hook `onRequestError`.
- `app/global-error.tsx` — отображение ошибки корневого сегмента и передача её Sentry.
- `next.config.ts` — `withSentryConfig` для Webpack; health endpoint исключён из шумной автотрассировки.
- `app/api/sentry-test/route.ts` — намеренно ошибочный маршрут только для локального development при явном `SENTRY_TEST_MODE=true`; в production возвращает 404.

## Переменные окружения

| Переменная | Хранение | Назначение |
|---|---|---|
| `NEXT_PUBLIC_SENTRY_DSN` | Vercel test/Preview; DSN не является auth token | отправка клиентских событий в тестовый Sentry project |
| `SENTRY_DSN` | серверное окружение | отправка server/edge событий |
| `SENTRY_AUTH_TOKEN` | только секрет Vercel build environment | загрузка sourcemaps; при отсутствии загрузка отключена |
| `SENTRY_ORG`, `SENTRY_PROJECT` | Vercel build environment | идентификаторы проекта для sourcemap upload |
| `SENTRY_TEST_MODE` | только локальная тестовая среда | явно включает тестовый route, по умолчанию выключен |

Не задавайте DSN тестового проекта в Production. Auth token не публикуйте и не добавляйте в `NEXT_PUBLIC_`-переменные. Не добавляйте реальные данные пациента в тестовые запросы.

SDK настроен без Session Replay, без sampling трассировок и с выключенной передачей user info и HTTP body. Это снижает риск отправки чувствительных данных. Не добавляйте пользовательские данные, медицинские сведения, query-параметры или содержимое форм в breadcrumbs/tags.

## Безопасная проверка

1. Создайте отдельный Sentry test project либо используйте локальный DSN этого проекта; не берите production DSN.
2. Установите `SENTRY_DSN` и `NEXT_PUBLIC_SENTRY_DSN` в локальном `.env.local`, не показывая значения и не коммитя файл.
3. Запустите `npm run dev`, установите `SENTRY_TEST_MODE=true` только для этого локального процесса.
4. Откройте `/api/sentry-test`; ожидается HTTP 500 и событие тестового маршрута в тестовом Sentry project.
5. Проверьте запись события непосредственно в Sentry. Считайте событие подтверждённым только после наблюдения в test project.
6. Остановите dev-сервер и удалите временную тестовую настройку.

Без тестового DSN событие не отправляется. Во время подготовки проекта событие не генерировалось и не проверялось в Sentry.
