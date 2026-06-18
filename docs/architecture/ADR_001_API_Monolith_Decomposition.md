# ADR 001: Декомпозиция монолита API

## Title
Декомпозиция файла `backend/main.py` на изолированные Router-модули и внедрение Dependency Injection (DI) через `fastapi.Depends`.

## Context
В изначальной версии архитектуры все REST endpoints (`/api/calculate`, `/api/reachability`, `/api/tds/analyze`, `/api/attenuator/*`) были объявлены в корневом файле `backend/main.py`. Это создавало следующие архитектурные долги:
1.  **Высокая связность (High Coupling)**: Физическое ядро, модели и API маршруты смешивались в одном файле.
2.  **Глобальное состояние**: `PolarizationEngine`, `ThreadPoolExecutor` и настройки `config` создавались как глобальные переменные в `main.py`, что нарушает принципы масштабируемости и усложняет изолированное тестирование (mocking).
3.  **Сложность навигации**: Файл достигал 400+ строк, из-за чего анализ графа вызовов (`.codegraph`) указывал на него как на "God Object".

## Decision
В рамках "Шага 1 Рефакторинга" было принято решение:
1.  **Создать структуру роутеров** (`/backend/api/routers/`):
    *   `core.py`: Базовые эндпоинты (health, materials, config).
    *   `polarization.py`: Вызовы математического физического движка (calculate, reachability).
    *   `spectroscopy.py`: Обработка TDS и FTIR спектров (tds, ftir).
    *   `attenuator.py`: Логика калибровки поляризационного аттенюатора (calibrate, apply, direct).
2.  **Внедрить Dependency Injection (DI)** в файле `/backend/api/dependencies.py`. Глобальные синглтоны теперь возвращаются через функции (например, `get_engine()`, `get_config()`, `get_thread_pool()`) и внедряются через механизмы FastAPI (`Depends(...)`).

## Consequences
**Позитивные:**
*   **Чистота модуля**: `backend/main.py` сжат до 80 строк: инициализация FastAPI, `include_router`, статика, lifespan/startup, и запуск uvicorn. 
*   **Тестируемость**: Используя DI (`Depends`), можно легко переопределять конфигурацию или движок (`app.dependency_overrides`) при написании тестов в `/backend/tests/`.
*   **Слабая связность**: Каждый модуль API теперь независим от инициализации сервера.

**Негативные/Риски:**
*   Незначительно разрастается файловое дерево (что ожидаемо для микросервисо-подобной архитектуры). Потребуется строгая дисциплина импортов, чтобы не допускать циклических зависимостей между `.models` и `.dependencies`.
