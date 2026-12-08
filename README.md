# Стартовый проект · Техническая грамотность

Это содержимое GitHub template для индивидуального проекта по силлабусу. Работает без базы и ключей. Здесь намеренно нет готовой фичи, авторизации и LLM: их вы создаёте на занятиях.

## Первые пять минут
Node 24 LTS и git. Нажмите Use this template → создайте свой репозиторий. Склонируйте его, перейдите в папку.

### Git Bash в папке проекта (Windows)
1. Откройте папку проекта в Проводнике.
2. Щёлкните правой кнопкой по пустому месту → **Open Git Bash here**. Если пункта нет: Shift + правая кнопка → **Открыть Git Bash здесь** или в VS Code — Terminal → New Terminal → Git Bash. Git Bash устанавливается вместе с Git for Windows.
3. Проверьте, что терминал открыт в корне проекта:

```text
pwd
ls package.json package-lock.json
```

`pwd` печатает текущий путь, в Git Bash он выглядит как `/c/ITMO/training-git`. Если это не корень проекта, перейдите в него командой `cd /c/ITMO/training-git` — обратные слэши Windows в Git Bash не работают.

`npm ci` запускается только в папке, где лежат **и** `package.json`, **и** `package-lock.json`, — это корень проекта, а не `app/` и не папка уровнем выше. `npm ci` ставит версии строго по lock-файлу и пересоздаёт `node_modules`.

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

[Карта пяти пар](docs/course-map.md) · [Результат проверки исходной заготовки](docs/verification.md).
