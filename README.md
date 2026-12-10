# ♟ ChessHub

Вебплатформа для онлайн-гри в шахи в реальному часі. Курсовий проєкт з дисципліни
«Веб-технології та веб-дизайн» (спеціальність 122 «Комп'ютерні науки», ДУІТЗ).

**Робоча версія:** https://chesshub-seven.vercel.app/ · **API health:** `/health`

## Стек
- **Frontend:** React 19, TypeScript, Vite, Socket.IO Client, chess.js
- **Backend:** NestJS, TypeScript (strict), Socket.IO, Prisma ORM, JWT, bcrypt
- **БД:** PostgreSQL 17
- **Інструменти:** pnpm workspaces, Docker Compose, Vitest, oxlint, GitHub Actions

## Можливості
- Реєстрація та вхід (JWT), ролі `PLAYER` і `ADMIN`
- Лобі: створення партії (`WAITING`) та приєднання суперника (`ACTIVE`)
- Партія в реальному часі через WebSocket; усі ходи перевіряються на сервері (chess.js)
- Захист від конкурентних операцій: оптимістичне блокування за полем `version`
  у транзакції Prisma; приєднання до партії — атомарне умовне оновлення за статусом
- Автоматичний перерахунок рейтингу за формулою Ело (K = 32) у тій самій транзакції
- Таблиця лідерів і адмін-панель із серверною пагінацією (`page`, `limit ≤ 100`);
  стабільне сортування (завершується унікальним `id`, сторінки не дублюються);
  пошук гравця `GET /users/leaderboard?search=…` і фільтр партій
  `GET /users/admin/games?status=WAITING|ACTIVE|FINISHED|CANCELLED`
- Повторний `POST /games` не створює дубль: користувач із партією в очікуванні отримує її ж
- Доступність: семантичні заголовки, підписи полів, `aria-label` та керування з клавіатури на дошці

## Швидкий старт (розробка)

```bash
cp apps/api/.env.example apps/api/.env        # відредагуйте JWT_SECRET
docker compose up -d db                       # PostgreSQL на порту 5433
pnpm install
pnpm --filter api exec prisma migrate deploy  # міграції з нуля
pnpm seed                                     # тестові дані; локально admin@chesshub.com / password123, у production задайте SEED_ADMIN_PASSWORD
pnpm dev:api                                  # http://localhost:3000
pnpm dev:web                                  # http://localhost:5173
```

## Повний стек в Docker однією командою

```bash
JWT_SECRET=$(openssl rand -hex 32) docker compose --profile full up --build
# фронтенд: http://localhost:8080 · API: http://localhost:3000/health
```

## Тести та перевірки

```bash
pnpm --filter api test        # модульні тести (Ело, ходи, приєднання, пагінація, DTO)
pnpm --filter api test:e2e    # наскрізний сценарій; потрібні БД і міграції
pnpm --filter api lint
pnpm --filter web lint && pnpm --filter web build
```
CI (`.github/workflows/ci.yml`) запускає типи, лінтер, тести й e2e на кожен pull request.

## API: контракт і конвенції

- Специфікація OpenAPI 3.1: `docs/openapi.json` (оновлення: `pnpm --filter api openapi`, типи фронтенду: `pnpm --filter web gen:api`; CI перевіряє, що файли актуальні).
- Усі помилки — `application/problem+json` (RFC 9457) зі стабільним `type`, `status`, `detail`, `instance` та `correlationId`.
- Кожна відповідь має заголовок `x-correlation-id` (клієнтський приймається лише у форматі `[A-Za-z0-9._-]{8,64}`); логи — JSON, по одному рядку на запит.
- Чужа партія завжди `404` (існування не розкривається); дія над неактивною партією — `409`.
- `POST /games` ідемпотентний за станом: поки у гравця є власна партія у статусі `WAITING`, повторний запит повертає її.
- Діаграми алгоритмів: `docs/diagrams/`.

## Резервна копія та відновлення БД

```bash
docker exec chesshub-db pg_dump -U chesshub -Fc chesshub > chesshub.dump
docker exec -i chesshub-db pg_restore -U chesshub -d chesshub --clean --if-exists < chesshub.dump
```

## Змінні оточення
Див. `apps/api/.env.example`: `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `PORT`.
Для фронтенду — `VITE_API_URL`. Реальні значення в репозиторій не комітяться.

## Архітектурні рішення
Документи ADR: [`docs/adr`](docs/adr).
