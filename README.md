# MedCare

MedCare — веб-приложение для поиска врачей и записи на приём. Пациенты могут просматривать специалистов, создавать и отменять записи. Администраторы управляют врачами и статусами записей. AI-ассистент предназначен для помощи в выборе медицинской специализации и не ставит диагнозы.

## Требования

- Node.js 24 LTS
- npm
- Git
- Проект Supabase с настроенной схемой базы данных

## Установка

Склонируйте репозиторий и перейдите в его папку:

```bash
git clone https://github.com/lukiiich/training.git
cd training
npm ci
npx playwright install chromium
```

## Настройка окружения

Создайте локальный файл окружения на основе примера:

```powershell
Copy-Item .env.example .env.local
```

Заполните `.env.local` значениями своего окружения. Не публикуйте этот файл и не добавляйте его в Git.

### Переменные окружения

Основные переменные:

| Переменная | Назначение |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Публичный ключ Supabase |
| `ANTHROPIC_API_KEY` | Ключ API Anthropic, если используется LLM-интеграция |
| `ANTHROPIC_MODEL` | Идентификатор модели Anthropic |

Для мониторинга GlitchTip могут использоваться:

- `NEXT_PUBLIC_SENTRY_DSN`
- `SENTRY_DSN`
- `SENTRY_URL`
- `SENTRY_AUTH_TOKEN`
- `SENTRY_ORG`
- `SENTRY_PROJECT`

Для E2E-интеграции с выделенным тестовым проектом Supabase:

- `MEDCARE_E2E_TEST_PROJECT`
- `MEDCARE_E2E_PATIENT_EMAIL`
- `MEDCARE_E2E_PATIENT_PASSWORD`
- `MEDCARE_E2E_ALLOW_REMOTE_TEST_PROJECT`

Не публикуйте значения секретных переменных. Перечень следует сверять с актуальным `.env.example` и настройками конкретного окружения.

## Запуск

Режим разработки:

```bash
npm run dev
```

Приложение будет доступно по адресу http://localhost:3000.

Production-сборка и запуск:

```bash
npm run build
npm run start
```

## Проверки

Проверка типов TypeScript:

```bash
npm run typecheck
```

Unit-тесты:

```bash
npm test
```

Тесты в режиме наблюдения:

```bash
npm run test:watch
```

Все E2E-тесты:

```bash
npm run test:e2e
```

E2E-сценарий создания и отмены записи:

```bash
npm run test:e2e:appointments
```

## Структура проекта

- `app/` — страницы, API-маршруты и серверные действия.
- `components/` — интерфейсные компоненты.
- `lib/` — серверная логика, Supabase и вспомогательные функции.
- `supabase/migrations/` — миграции базы данных.
- `tests/unit/` — модульные тесты.
- `tests/e2e/` — сквозные тесты Playwright.
- `docs/` — техническая документация.
- `PRODUCT.md` — описание продукта.
- `CLAUDE.md` — правила работы AI-агента.
- `DECISIONS.md` — журнал архитектурных решений.

## Безопасность

- Не публикуйте `.env.local`, пароли, API-ключи и токены.
- Клиентский код должен использовать только публичный Supabase publishable key.
- Секретные ключи должны оставаться на сервере.
- Доступ к пользовательским данным ограничивается авторизацией и RLS.
- Не используйте реальные медицинские данные в тестах.
- AI-ассистент не заменяет консультацию врача и не должен ставить диагнозы.