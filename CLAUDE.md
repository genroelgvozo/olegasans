# OlegAsana

Web-приложение для мониторинга загрузки сотрудников и управления задачами. Таймлайн с цветовыми блоками задач, привязка к портфолио и тегам, интеграция с Jira.

## Стек

- **Backend:** Python 3.11, FastAPI, SQLAlchemy 2.0, Alembic, PostgreSQL 16
- **Frontend:** TypeScript 5.9, React 19, Vite 8, MUI 7, Axios, dayjs (русская локаль)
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
```

### Frontend

```bash
cd frontend
npm install
npm run dev       # dev-сервер на http://localhost:5173 (прокси /api -> :8000)
npm run build     # tsc + vite build
npm run lint      # eslint
```

### БД

```bash
docker-compose up -d db                              # PostgreSQL на :5432
cd backend && poetry run alembic upgrade head         # применить миграции
cd backend && poetry run alembic revision --autogenerate -m "описание"  # новая миграция
```

### Продакшн

```bash
docker-compose up --build   # все сервисы, фронтенд на :80
```

## Структура

```
backend/
  app/
    models/       # SQLAlchemy модели (user, employee, task, tag, portfolio)
    routers/      # FastAPI эндпоинты (auth, employees, tasks, tags, portfolios, jira)
    schemas/      # Pydantic схемы запросов/ответов
    services/     # Бизнес-логика (auth_service, jira_service)
    main.py       # Инициализация FastAPI-приложения
    config.py     # Настройки из .env
    database.py   # Подключение SQLAlchemy
    dependencies.py  # DI: сессия БД и текущий пользователь
  alembic/        # Миграции

frontend/
  src/
    components/   # React-компоненты (Auth/, Timeline/, TaskModal, EmployeePanel, TagPanel)
    store/        # React Context (AuthContext, DataContext)
    api/          # Axios-клиент и эндпоинты
    hooks/        # useTimeline
    types/        # TypeScript-интерфейсы
    theme.ts      # MUI-тема
```

## Архитектура

- **Backend:** Роутеры -> Сервисы -> Модели. JWT-аутентификация (access 30мин / refresh 7дн). Все запросы фильтруются по `user_id` (мультитенантность).
- **Frontend:** Context API для стейта (AuthContext + DataContext). Axios-интерцептор автоматически добавляет Bearer-токен и обновляет при 401.
- **БД:** UUID первичные ключи. Каскадное удаление (employee -> tasks). Many-to-many для task-tag через `task_tags`.

## Переменные окружения (backend/.env)

```
DATABASE_URL=postgresql://olegasana:olegasana@localhost:5432/olegasana
SECRET_KEY=change-me-to-a-random-secret-key
JIRA_BASE_URL=...       # опционально
JIRA_BOT_TOKEN=...      # опционально
```

## API

Документация: http://localhost:8000/docs (Swagger UI)

Все маршруты под `/api/`: auth, employees, tasks, tags, portfolios, jira.

## Конвенции

- Backend: PEP 8, type hints, SQLAlchemy 2.0 (Mapped/mapped_column), Pydantic v2 (`from_attributes=True`)
- Frontend: функциональные компоненты с хуками, строгий TypeScript (strict mode), MUI + Emotion для стилей
- Язык интерфейса: русский
