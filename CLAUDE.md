# OlegAsana

Web-приложение для мониторинга загрузки сотрудников и управления задачами. Таймлайн с цветовыми блоками задач, привязка к портфолио и тегам, интеграция с Jira.

## Стек

- **Backend:** Python 3.11, FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL 16, structlog
- **Frontend:** TypeScript 5.9, React 19, Vite 8, MUI 7, TanStack Query 5, Axios, dayjs (русская локаль)
- **Тесты:** pytest + httpx (backend), vitest + React Testing Library (frontend)
- **Инфра:** Docker Compose, Nginx (продакшн)

## Команды

### Запуск всего (dev)

```bash
./dev.sh  # БД (docker) + backend (uvicorn) + frontend (vite)
```

### Backend

```bash
cd backend
poetry install
poetry run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
poetry run pytest tests/                 # тесты (нужна тестовая БД olegasana_test)
poetry run alembic check                 # сверить модели с миграциями
```

### Frontend

```bash
cd frontend
npm install
npm run dev       # dev-сервер на http://localhost:5173 (прокси /api -> :8000)
npm run build     # tsc + vite build
npm run lint      # eslint (включая FSD-границы через eslint-plugin-boundaries)
npm run test      # vitest run
```

### БД

```bash
docker-compose up -d db                                                # PostgreSQL на :5432
cd backend && poetry run alembic upgrade head                          # применить миграции
cd backend && poetry run alembic revision --autogenerate -m "описание" # новая миграция
docker exec olegasana-db-1 psql -U olegasana -c "CREATE DATABASE olegasana_test;"  # для тестов
```

### Продакшн

```bash
docker-compose up --build   # все сервисы, фронтенд на :80
```

## Структура

### Backend — модульный монолит

```
backend/app/
  core/                    # общая инфраструктура
    config.py              # Settings из .env
    database.py            # engine, SessionLocal, Base, get_db
    security.py            # JWT, bcrypt, set_auth_cookies
    errors.py              # DomainError/NotFoundError/ConflictError/IntegrationError + handlers
    logging.py             # structlog + RequestContextMiddleware (request_id)
  modules/                 # вертикальные срезы по фичам
    <feature>/
      models.py            # SQLAlchemy ORM
      schemas.py           # Pydantic
      service.py           # бизнес-логика (использует select(), не .query())
      router.py            # тонкий HTTP binding
      deps.py              # DI зависимости (только в auth/)
      integrations/        # внешние клиенты (jira_client, isdayoff_client)
    users/                 # User
    auth/                  # /api/auth/{register,login,refresh,logout,me}
    employees/             # /api/employees CRUD
    tags/                  # /api/tags CRUD
    tasks/                 # /api/tasks CRUD + move
    portfolios/            # /api/portfolios + /api/jira/status (с Jira интеграцией)
    calendar/              # /api/calendar (с isdayoff.ru интеграцией)
  main.py                  # регистрация роутеров + middleware + handlers
backend/tests/
  conftest.py              # фикстуры db_engine/db_session/client/auth_user/auth_client (SAVEPOINT-pattern)
  modules/test_<feature>.py
backend/alembic/           # миграции
```

### Frontend — Feature-Sliced Design

```
frontend/src/
  app/                     # инициализация приложения (нижние слои не импортируют)
    providers/             # QueryProvider, AuthProvider, theme
    router/                # ProtectedRoute
  pages/                   # страницы (login, timeline)
  widgets/                 # самостоятельные блоки страниц
    Layout/                # AppBar + слот children
    Timeline/              # таймлайн (композиция features + entities)
    EmployeePanel/         # Drawer
    TagPanel/              # Drawer
  features/                # пользовательские сценарии
    auth-login/
    employee-crud/
    tag-crud/
    portfolio-sync/
    task-create/           # drag-to-create + quick-create
    task-edit/             # TaskModal
    task-move/             # drag задач между сотрудниками
    task-resize/           # resize handle
    timeline-infinite-scroll/  # useInfiniteRange (range + getTaskPosition)
  entities/                # доменные сущности — UI и доступ к данным
    user/
    employee/
    tag/
    task/
    portfolio/
    calendar/
    <entity>/
      api/                 # axios + TanStack Query (queries.ts, mutations)
      lib/                 # типы + утилиты
      ui/                  # презентационные компоненты (TaskBlock, PortfolioRow, ...)
  shared/                  # переиспользуемое, без знаний о домене
    api/                   # axios instance + 401→refresh→retry interceptor; QueryClient
    config/                # константы (timeline DAY_WIDTH и т.п.)
  tests/                   # vitest setup
  App.tsx, main.tsx
```

**Правила импортов FSD** (`eslint-plugin-boundaries`, level=`error`): слой может импортировать только нижележащие. `app → pages → widgets → features → entities → shared`. Внутри слоя — slice не импортирует другой slice; общее выносим в `shared/` или соответствующую entity.

## Архитектура

- **Backend:** `router → service → ORM`. Роутеры только парсят запрос и вызывают сервис. Сервисы ходят в БД через SQLAlchemy 2.0 `select()`. Мульти-объектные операции (sync портфелей) пишутся как одна транзакция (один `commit()` в конце). JWT-аутентификация через httpOnly cookies (access 30мин / refresh 7дн); refresh — явный POST `/api/auth/refresh`. Все запросы фильтруются по `user_id` (мультитенантность). Логи — structlog с request_id middleware.

- **Frontend:** TanStack Query держит весь серверный state — `useTasksQuery({start, end})` с `keepPreviousData` для бесшовного infinite scroll, мутации инвалидируют `['tasks']` и т.п. AuthProvider — тонкая обёртка, при провале refresh интерцептор обнуляет `useCurrentUser` → ProtectedRoute редиректит на `/login`. Календарь грузится через `useCalendarDays(years[])` (один запрос на год, кеш бессрочный).

- **БД:** UUID первичные ключи. Каскадное удаление `User → Employee → Task` (delete-orphan на каждом уровне). Many-to-many `task ↔ tag` через `task_tags` (обе стороны `ondelete=CASCADE`). `task.portfolio_id` имеет `ondelete=SET NULL`.

## Переменные окружения (backend/.env)

```
DATABASE_URL=postgresql://olegasana:olegasana@localhost:5432/olegasana
TEST_DATABASE_URL=postgresql://olegasana:olegasana@localhost:5432/olegasana_test  # опц., для pytest
SECRET_KEY=change-me-to-a-random-secret-key
JIRA_BASE_URL=...       # опционально
JIRA_BOT_TOKEN=...      # опционально
LOG_LEVEL=INFO
LOG_JSON=false          # true для JSON-логов в проде
```

## API

Документация: http://localhost:8000/docs (Swagger UI)

Все маршруты под `/api/`: auth, employees, tasks, tags, portfolios, jira, calendar.

## Конвенции

- **Backend:** PEP 8, type hints, SQLAlchemy 2.0 (`Mapped`/`mapped_column`/`select()`), Pydantic v2 (`from_attributes=True`). Доменные исключения из `app.core.errors` вместо `HTTPException` в сервисах.
- **Frontend:** функциональные компоненты с хуками, строгий TypeScript (strict mode), MUI + Emotion для стилей. Запрещено импортировать слой выше своего (контролируется eslint-plugin-boundaries).
- **Тесты:** backend — pytest с фикстурами `auth_client`/`db_session`; внешние интеграции (Jira, isdayoff) мокаются на границе `integrations/`. Frontend — vitest + RTL, `api/queries.test.tsx` мокает axios-обёртки на уровне entity.
- **Язык интерфейса:** русский.
