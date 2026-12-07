# ♟ ChessHub — Онлайн-платформа для игры в шахи в реальном времени

Курсовой проект по дисциплине «Веб-технології та веб-дизайн» (специальность 122 «Комп'ютерні науки»).

## Технологический стек
- **Frontend:** React 19, TypeScript, Vite, Socket.IO Client, `chess.js`
- **Backend:** NestJS, TypeScript, Socket.IO, Prisma ORM, JWT, `bcryptjs`
- **Database:** PostgreSQL 17 (Docker Compose)
- **Monorepo:** `pnpm` workspaces (`apps/api`, `apps/web`)

## Ключевой функционал
- Регистрация и JWT-автентификация пользователей (`PLAYER` и `ADMIN`).
- Игровое лобби: создание партий (`WAITING`) и присоединение соперника (`ACTIVE`).
- Шахматные партии в реальном времени через WebSocket с серверной валидацией правил (`chess.js`).
- Защита от конкурентных операций (Optimistic Concurrency Control по полю `version` в PostgreSQL-транзакции).
- Автоматический перерасчёт рейтинга Эло (`+15` / `-15`) при мате, ничьей или досрочной сдаче (`resign`).
- Таблица лидеров с серверной пагинацией и административная панель управления партиями.

## Запуск проекта локально

1. **Запустить базу данных PostgreSQL:**
   ```bash
   docker compose up -d db