# Development Guide

## 1. Настройка окружения

Проект состоит из Backend (FastAPI + SciPy) и Frontend (React + TypeScript). Мы используем `concurrently` для удобного локального запуска.

### Предварительные условия
- Node.js (16+ рекомендуемо)
- Python 3.10+

### Установка зависимостей
1. Склонируйте репозиторий.
2. Подготовьте Python виртуальное окружение:
   ```bash
   python -m venv venv
   # Windows
   .\venv\Scripts\activate
   # Linux/macOS
   source venv/bin/activate
   
   pip install -e "."
   ```
3. Подготовьте Frontend модули:
   ```bash
   npm install
   ```

## 2. Локальный запуск и NPM скрипты

```bash
npm run dev
```
Команда поднимет сразу два процесса:
- Frontend (Vite) на `http://localhost:3000`
- Backend (Uvicorn) на `http://localhost:8000` (подключенный горячей перезагрузкой `--reload`)

API документация (Swagger) доступна по адресу `http://localhost:8000/docs`.

### Полный список команд `npm run`

В `package.json` настроены следующие скрипты (запускаются через `npm run <имя_скрипта>`):

#### Разработка (Development)
- `dev` — Запуск всего проекта в режиме разработки (одновременно frontend и backend через `concurrently`).
- `dev:frontend` — Запуск локального сервера разработки frontend (Vite).
- `dev:backend` — Запуск сервера backend (FastAPI).

#### Сборка (Build)
- `build` — Компиляция TypeScript и валидация, затем сборка production-версии frontend-приложения (результат в папке `dist/`).
- `build:exe` — Сборка всего приложения (клиента и сервера) в единый десктопный бинарный .exe файл с помощью Python скрипта. Требует предварительно собранного frontend (`npm run build`).
- `preview` — Локальный запуск предпросмотра уже собранной production-версии frontend.

#### Тестирование (Testing)
- `test:frontend` — Одиночный запуск всех юнит-тестов frontend-части (Vitest).
- `test:frontend:watch` — Запуск тестов frontend в интерактивном режиме наблюдения за изменениями (watch mode).
- `test:frontend:coverage` — Запуск тестов frontend с формированием отчёта о покрытии кода тестами.
- `test:backend` — Запуск тестов backend (pytest) с генерацией HTML-отчёта (`backend/tests/report.html`).
- `test:all` — Последовательный запуск всех тестов проекта (сначала backend, затем frontend).
- `benchmark:backend` — Запуск бенчмарка для оценки производительности алгоритмов физического движка (pytest-benchmark).

#### Документация (Documentation)
- `docs:generate` — Сборка статического сайта с документацией на основе Markdown файлов (MkDocs). Сгенерированные HTML-файлы сохраняются в папку `site/`.
- `docs:serve` — Запуск локального MkDocs сервера (по умолчанию на порту **8001**, чтобы не конфликтовать с backend) для удобного просмотра и редактирования документации на лету с горячей перезагрузкой.

#### Качество кода (Lint)
- `lint` — Проверка кода frontend (React/TypeScript) на соответствие стандартам форматирования с помощью ESLint.

## 3. Сборка для Desktop (exe)

Чтобы собрать независимый .exe файл с упакованным интерфейсом и сервером:
```bash
# 1. Собираем статику фронтенда (папка dist)
npm run build

# 2. Вызываем PyInstaller
python scripts/build_app.py
```
Собранный исполняемый файл будет лежать в директории `dist/tydex_polarization.exe`.

## 4. Тестирование

- **Backend**: используется `pytest` (см. папку `backend/tests`, если существует).
- В процессе сборки исполняемого файла выполняется его базовый тестовый прогон `tydex_polarization.exe --test`.

## 5. Отладка и Логирование
При разработке оптимизатора Backend (`solver.py`) логирование управляется пакетом `logging`. Убедитесь, что вы не оставляете громоздкие DataFrame-дампы в продакшене. Во фронтенде пользуйтесь React Developer Tools и панелью Network для отладки вызовов API.
