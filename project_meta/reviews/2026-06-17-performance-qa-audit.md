# Аудит Производительности Бэкенда (Этап 5)

**Дата:** 2026-06-17
**Агенты:** [Performance Engineer], [QA Tester]
**Связь с Эпиками:** Epic 5 (Performance)

## Цель и Область покрытия (Scope)
Оценка вычислительной производительности бэкенда (`backend/physics/engine.py`) перед внедрением модулей лицензирования и генерации отчетов. Проверка Pydantic валидации и асинхронных контуров FastAPI.

## Выявленные проблемы (Findings)

### 1. Отсутствие аппаратного ускорения (`Numba`)
* **Проблема:** Матричные вычисления (Джонс, Мюллер) и циклы Bootstrap (Monte-Carlo) в `engine.py` и `statistics.py` работают исключительно на стандартном `NumPy`. Из-за GIL в Python операции интенсивно утилизируют CPU в `ThreadPoolExecutor`.
* **Вывод:** Требуется JIT компиляция (Just-in-Time) математического ядра.

### 2. Узкое горлышко Pydantic в API 
* **Файл:** `backend/main.py`.
* **Проблема:** Метод `result_to_dto(res)` переводит сотни точек графиков из `numpy.ndarray` в Python `list` для сериализации в JSON. При расширении модулей (например "Dielectric Coating Analyzer" с 5000+ точек) это создаст большую задержку в API Gateway.

### 3. Инфраструктурные риски B2B
* **Угроза:** Запросы к `/api/calculate` в режиме Inverse Task могут занимать до 2 минут. В SaaS среде (Cloud Run) без кеширования это приведет к исчерпанию пула воркеров.

## Предложения по рефакторингу (Refactoring Plan)

### Фаза 1: Ускорение Ядра (Math Core)
1. Интегрировать библиотеку `numba` для JIT компиляции в файлах `materials.py`, `jones.py`. Использовать декоратор `@njit(fastmath=True)` для базовых операций перемножения.

### Фаза 2: Оптимизация JSON Serialization
1. Внедрить `ORJSONResponse` из библиотеки `orjson` в FastAPI (быстрее стандартного `json` в `Pydantic` в ~2-3 раза для массивов float).
2. Закешировать результаты `/api/calculate` с использованием `functools.lru_cache` или Redis (если планируется облако). Для Standalone exe-версии подойдет In-Memory `TTLCache` (через `cachetools`).
