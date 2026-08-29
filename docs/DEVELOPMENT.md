# Development Guide

## 1. Настройка окружения

Проект состоит из Backend (FastAPI + SciPy/NumPy) и Frontend (React + TypeScript). Мы используем менеджер пакетов `uv` для Python и `npm` workspaces для фронтенда.

### Предварительные условия
- Node.js (18+ рекомендуемо)
- Python 3.10+
- `uv` (рекомендуется для быстрого управления окружением Python)

### Установка зависимостей
1. Склонируйте репозиторий.
2. Подготовьте Python виртуальное окружение через `uv`:
   ```bash
   uv venv .venv
   uv sync
   ```
3. Подготовьте Frontend модули:
   ```bash
   npm install
   ```

---

## 2. Локальный запуск и NPM скрипты

```bash
npm run dev
```
Команда поднимет сразу два процесса через `concurrently` с цветным разделением логов (`API` и `WEB`):
- Frontend (Vite) на `http://localhost:3000`
- Backend (FastAPI / Uvicorn) на `http://localhost:8000` (с автоматической перезагрузкой `--reload`)

API документация (Swagger UI) доступна по адресу `http://localhost:8000/docs`.

---

### Полный список команд `npm run`

В `package.json` настроены следующие скрипты (запускаются через `npm run <имя_скрипта>`):

#### Разработка (Development)
- `dev` — Запуск всего проекта в режиме разработки (одновременно frontend и backend через `concurrently` с префиксами `[API]` и `[WEB]`).
- `dev:frontend` — Запуск локального сервера разработки frontend (Vite на порту 3000).
- `dev:backend` — Запуск сервера backend (FastAPI через `uv run python -u -m api.main`).

#### Сборка и Проверка типов (Build & Typecheck)
- `build` — Компиляция TypeScript и сборка production-версии frontend-приложения (результат в `apps/web/dist/`).
- `typecheck` — Быстрая проверка типов TypeScript (`tsc --noEmit`) без долгой сборки Vite.
- `build:exe` — Сборка всего приложения (клиента и сервера) в единый десктопный бинарный `.exe` файл с помощью PyInstaller (`uv run python apps/desktop/build_app.py`). Требует предварительно собранного frontend (`npm run build`).
- `preview` — Локальный запуск предпросмотра собранной production-версии frontend.

#### Качество кода и Форматирование (Lint & Format)
- `lint` — Комплексная проверка качества кода: запуск `lint:frontend` (ESLint) и `lint:backend` (Ruff).
- `lint:frontend` — Проверка кода React/TypeScript с помощью ESLint (`--max-warnings 0`).
- `lint:backend` — Проверка и авто-исправление Python-кода с помощью `ruff check --fix`.
- `format` — Форматирование всех файлов проекта (Prettier для фронтенда + Ruff Format для бэкенда).
- `format:frontend` — Форматирование `*.ts`, `*.tsx`, `*.css` файлов с помощью Prettier.
- `format:backend` — Форматирование Python-файлов (`core/`, `tests/`, `toolkits/`, `apps/desktop/`) с помощью Ruff.

#### Тестирование (Testing)
- `test` (или `test:all`) — Полный прогон всех тестов проекта (Vitest для фронтенда и Pytest для бэкенда).
- `test:frontend` — Одиночный запуск всех юнит-тестов frontend-части (Vitest).
- `test:frontend:watch` — Запуск тестов frontend в интерактивном режиме наблюдения за изменениями (watch mode).
- `test:frontend:coverage` — Запуск тестов frontend с формированием отчёта о покрытии кода тестами.
- `test:backend` — Запуск тестов backend (`uv run pytest tests/unit/backend/`) с генерацией HTML-отчёта (`tests/report.html`).
- `test:integration` — Запуск интеграционных тестов backend (`uv run pytest tests/integration/`).
- `test:e2e` — Запуск сквозных E2E-тестов браузера с помощью Playwright.
- `test:e2e:ui` — Интерактивный UI-режим Playwright для отладки сценариев.
- `benchmark:backend` — Запуск бенчмарка для оценки производительности алгоритмов физического движка (pytest-benchmark).

#### Документация (Documentation)
- `docs:generate` — Сборка статического сайта с документацией на основе Markdown файлов (MkDocs). Сгенерированные HTML-файлы сохраняются в папку `site/`.
- `docs:serve` — Запуск локального MkDocs сервера (на порту **8001**, чтобы не конфликтовать с backend) для живого просмотра документации.

#### Обслуживание (Maintenance)
- `clean` — Очистка временных директорий и артефактов сборки (`apps/web/dist`, `site`, `tests/report.html`, `.pytest_cache`).
- `prepare` — Инициализация Git-хуков (Husky + lint-staged).

---

## 3. Сборка для Desktop (exe)

Чтобы собрать независимый `.exe` файл с упакованным интерфейсом и сервером:
```bash
# 1. Собираем статику фронтенда (папка apps/web/dist)
npm run build

# 2. Вызываем PyInstaller через npm-скрипт
npm run build:exe
```
Собранный исполняемый файл будет сохранен в директории `dist/tydex_polarization.exe`.

---

## 4. Отладка и Логирование
При разработке ядра (`core/polarization_engine/`) логирование управляется пакетом `logging`. Убедитесь, что вы не оставляете громоздкие DataFrame-дампы в продакшене. Во фронтенде пользуйтесь React Developer Tools и панелью Network для отладки вызовов API.
