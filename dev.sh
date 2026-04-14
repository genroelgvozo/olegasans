#!/bin/bash

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Функция для вывода с цветом
log() {
  echo -e "${GREEN}[DEV]${NC} $1"
}

error() {
  echo -e "${RED}[ERROR]${NC} $1"
}

warn() {
  echo -e "${YELLOW}[WARN]${NC} $1"
}

# Проверка, что мы в корневой директории проекта
if [ ! -f "docker-compose.yml" ]; then
  error "docker-compose.yml не найден. Запустите скрипт из корневой директории проекта."
  exit 1
fi

# Обработка завершения скрипта
cleanup() {
  log "Остановка всех процессов..."

  # Остановить фоновые процессы
  jobs -p | xargs -r kill 2>/dev/null || true

  # Остановить Docker Compose
  log "Остановка Docker Compose..."
  docker-compose down 2>/dev/null || true

  log "Все сервисы остановлены."
  exit 0
}

trap cleanup SIGINT SIGTERM EXIT

log "Запуск проекта olegasana..."

# 1. Запуск БД через Docker Compose
log "1️⃣  Запуск PostgreSQL из docker-compose..."
docker-compose up -d db

if [ $? -ne 0 ]; then
  error "Ошибка при запуске БД"
  exit 1
fi

# Ожидание запуска БД
log "Ожидание готовности БД..."
sleep 5

# 2. Запуск бэкенда
log "2️⃣  Запуск бэкенда (FastAPI)..."
if [ -f "backend/pyproject.toml" ]; then
  cd backend

  # Проверка наличия виртуального окружения
  if [ ! -d ".venv" ]; then
    warn "Виртуальное окружение не найдено. Установите зависимости: poetry install"
  fi

  # Запуск uvicorn с горячей перезагрузкой
  poetry run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 &
  BACKEND_PID=$!

  cd ..
else
  error "Директория backend не найдена"
  exit 1
fi

# 3. Запуск фронтенда
log "3️⃣  Запуск фронтенда (React/Vite)..."
if [ -f "frontend/package.json" ]; then
  cd frontend

  # Проверка наличия node_modules
  if [ ! -d "node_modules" ]; then
    warn "node_modules не найден. Устанавливаю зависимости..."
    npm install
  fi

  # Запуск Vite dev сервера
  npm run dev &
  FRONTEND_PID=$!

  cd ..
else
  error "Директория frontend не найдена"
  exit 1
fi

log ""
log "════════════════════════════════════════════"
log "✅ Все сервисы запущены!"
log "════════════════════════════════════════════"
log ""
log "📱 Frontend: http://localhost:5173"
log "🔌 Backend API: http://localhost:8000"
log "📚 API Docs: http://localhost:8000/docs"
log "🗄️  PostgreSQL: localhost:5432"
log ""
log "Для остановки нажмите Ctrl+C"
log ""

# Ожидание завершения всех фоновых процессов
wait
