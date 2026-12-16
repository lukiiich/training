# Стартовый проект · Техническая грамотность

Это содержимое GitHub template для индивидуального проекта по силлабусу. Работает без базы и ключей. Здесь намеренно нет готовой фичи, авторизации и LLM: их вы создаёте на занятиях.

## Первые пять минут
Node 24 LTS и git. Нажмите Use this template → создайте свой репозиторий. Склонируйте его, перейдите в папку:

```text
npm ci
npm run dev
```

Откройте адрес из терминала (обычно http://localhost:3000). PowerShell: при блокировке npm.ps1 используйте npm.cmd. Для Git откройте второй терминал. Измените заголовок в app/page.tsx и цвет --color-primary в app/globals.css руками.

## Проверки
```text
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

CI запускает эти же проверки на push/PR. E2E поднимает свой сервер на 3100. Smoke-тест — пример инструмента, не закрывает будущий сценарий КТ-4.

## Карта
- app/page.tsx — старт; app/api/health/route.ts — серверный маршрут для Network.
- components/course-card.tsx — компонент с props для МЗ-2, не button.tsx.
- components/ui/button.tsx — локальная адаптация shadcn/ui на Radix с asChild.
- app/globals.css — токены Tailwind 4 через @theme.
- PRODUCT.md, CLAUDE.md, DESIGN.md, DECISIONS.md — заполнить под свой продукт.
- tests/unit и tests/e2e, .github/workflows/ci.yml — работающие примеры проверок.
- docs и supabase/migrations — заготовки следующей работы.

Не коммитить реальные .env, ключи и тестовые пароли. .env.example содержит только имена. Публикация репозитория на GitHub не заменяет деплой на Vercel. Баллы и сроки — по выданному силлабусу.

## MedCare: AI-ассистент (КТ-5)

Страница `/assistant` (для вошедшего пациента, ссылка в личном кабинете): пациент описывает жалобы, ассистент предлагает специализацию и ведёт в каталог `/appointments?specialty=...`. Не ставит диагноз и не назначает лечение. Подробности: [спецификация](docs/specs/llm-assistant.md), [тест-набор](docs/llm-evals.md), решение о провайдере в DECISIONS.md.

Переменные окружения (`.env.local`, имена — в `.env.example`):

| Переменная | Где используется | Обязательна |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | клиент и сервер, Supabase | да |
| `LLM_PROVIDER` | только сервер | нет: `ollama` по умолчанию, `anthropic` — Claude API |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_NUM_THREAD` | только сервер | нет: `http://127.0.0.1:11434`, `qwen2.5:3b`, потоки CPU |
| `ANTHROPIC_API_KEY` | только сервер | только при `LLM_PROVIDER=anthropic` |
| `ANTHROPIC_MODEL` | только сервер | нет, по умолчанию `claude-opus-5-5` |
| `LLM_TIMEOUT_MS` | только сервер | нет: 120000 для Ollama, 25000 для Anthropic |
| `LLM_MODE=fixture` | e2e, ответы без сети | нет, только для тестов |

Ключ модели нельзя называть с префиксом `NEXT_PUBLIC_`: такие переменные попадают в браузер.

Локальная модель (по умолчанию): установить [Ollama](https://ollama.com), затем `ollama pull qwen2.5:3b`. Ollama должна быть запущена на той же машине, что и `npm run dev`. Если она недоступна, ассистент показывает «временно недоступен», остальной MedCare работает.

Запуск и проверка:

```text
npm ci
npm run dev            # http://localhost:3000/assistant
npm test               # unit, включая серверную логику ассистента
npm run evals          # тест-набор на реальной модели (Ollama или Anthropic)
```

Состояния экрана без входа и без вызова модели: `/assistant?llm=loading`, `?llm=error`, `?llm=timeout`, `?llm=success`, `?llm=insufficient`, `?llm=emergency`.

[Карта пяти пар](docs/course-map.md) · [Результат проверки исходной заготовки](docs/verification.md).
