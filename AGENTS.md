<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
# Правила проекта MedCare

## О проекте
MedCare — приложение для поиска врачей и записи на приём. ИИ-помощник помогает
пользователю определить подходящую медицинскую специализацию по описанию проблемы,
но не ставит диагнозы.

## Технологический стек
- Node.js: 24.x
- Next.js: 16.4.6
- React: 19.2.0
- TypeScript: 5.9
- Tailwind CSS: 4.1
- Supabase JS: 2.80
- Vitest: 4.x
- Playwright: 1.56

Не меняй версии зависимостей без необходимости и предварительного согласования.

## Команды проекта
- `npm ci` — установка зависимостей.
- `npm run dev` — запуск локального сервера.
- `npm run typecheck` — проверка типов.
- `npm test` — запуск unit-тестов.
- `npm run build` — сборка проекта.
- `npm run test:e2e` — запуск end-to-end тестов.

## Правила работы
- Перед изменением файлов сначала изучи структуру проекта.
- Перед реализацией предложи план и дождись подтверждения.
- Не изменяй файлы, не относящиеся к текущей задаче.
- После реализации проверь изменения через diff.
- Не добавляй зависимости без необходимости.
- Делай небольшие логически завершённые изменения.
- Используй понятные названия переменных и компонентов.
- Не коммить изменения без проверки.

## Запреты
- Не удаляй и не изменяй существующие тесты без согласования.
- Не добавляй секреты, API-ключи и пароли в исходный код.
- Не используй `any` в TypeScript без обоснованной необходимости.
- Не создавай функцию постановки медицинского диагноза.
- Не представляй рекомендации ИИ как замену консультации врача.
- Не добавляй вымышленные отзывы и медицинские данные без явного обозначения,
  что они демонстрационные.

## Правила Git
- Один коммит должен содержать одно логически завершённое изменение.
- Используй сообщения коммитов, описывающие суть изменения.
- В сообщении коммита обязательно указывай, зачем сделано изменение.
- Не используй `git push --force`.
