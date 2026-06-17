# Code Review: Надёжность и контракты

**Дата:** 2026-05-11
**Агенты:** Senior Architect, Frontend Expert, QA Tester, DevOps Specialist
**Статус:** ⚠️

## Обзор

Проведён анализ надёжности системы TYDEX Polarization Toolkit с фокусом на контракты между фронтендом и бэкендом, обработку ошибок сети, таймауты, версионирование API и контракты физического движка. В целом система имеет базовую надёжность, но отсутствуют критические механизмы для production-окружения: retry-логика, таймауты, версионирование API и валидация входных данных.

---

## 1. Типизация и контракты

### ✅ Хорошо

- **Соответствие базовых типов**: `CalculationResult`, `SpectralData`, `ReachabilityRequest/Response` полностью соответствуют между `src/types.ts` и `backend/api/models.py`
- **Использование Pydantic**: Бэкенд использует Pydantic для валидации и сериализации данных
- **TypeScript интерфейсы**: Фронтенд использует строгую типизацию для всех API контрактов
- **Optional поля**: Корректно помечены необязательные поля (`target_az`, `target_ell`, `current_angles`)

### ⚠️ Проблемы

1. ~~**Несоответствие поля `priority`** (`src/types.ts:70` vs `backend/api/models.py:16`)~~ ✅ Выполнено
   - Frontend: `'stability' | 'accuracy' | 'transmission'`
   - Backend: `'stability' | 'accuracy' | 'transmission' | 'custom'`
   - **Риск**: Если фронтенд отправит `'custom'`, TypeScript не позволит это

2. ~~**Отсутствие валидации диапазонов** (`backend/api/models.py:8-22`)~~ ✅ Выполнено
   - Нет валидации для `wl_start`, `wl_end` (должны быть в пределах `WL_MIN` и `WL_MAX`)
   - Нет валидации для `az_in`, `ell_in` (азимут 0-180°, эллиптичность -1 до 1)
   - Нет валидации для `plot_wl_points` (может быть слишком большим)

3. ~~**Отсутствие типизации ошибок API** (`src/types.ts`)~~ ✅ Выполнено
   - Нет интерфейса для структурированных ошибок API
   - Ошибки передаются как plain text через `error.message`

4. **Несоответствие в поле `weights`** (`src/types.ts:186-192` vs `backend/api/models.py:19`)
   - Frontend отправляет объект с полями `ell`, `az`, `purity`, `flatness`, `robustness`
   - Backend ожидает `Dict[str, float]` без явной схемы
   - **Риск**: Опечатки в ключах не будут обнаружены

### 🔧 Рекомендации

```typescript
// src/types.ts - добавить типизацию ошибок
export interface ApiError {
  error: string;
  code: string;
  details?: Record<string, any>;
}

// src/types.ts - исправить priority
export interface CalculationRequest {
  // ...
  priority: 'stability' | 'accuracy' | 'transmission' | 'custom';
  // ...
}

// src/types.ts - типизировать weights
export interface OptimizationWeights {
  ell: number;
  az: number;
  purity: number;
  flatness?: number;
  robustness?: number;
}

export interface CalculationRequest {
  // ...
  weights?: OptimizationWeights;
  // ...
}
```

```python
# backend/api/models.py - добавить валидацию
from pydantic import BaseModel, Field, field_validator
from backend.physics.materials import WL_MIN, WL_MAX

class CalculationRequest(BaseModel):
    # ...
    wl_start: float = Field(default=160.0, ge=WL_MIN, le=WL_MAX)
    wl_end: float = Field(default=200.0, ge=WL_MIN, le=WL_MAX)
    az_in: float = Field(default=0.0, ge=0.0, le=180.0)
    ell_in: float = Field(default=0.0, ge=-1.0, le=1.0)
    plot_wl_points: Optional[int] = Field(default=None, ge=10, le=1000)
    
    @field_validator('wl_end')
    @classmethod
    def validate_wl_range(cls, v, info):
        if 'wl_start' in info.data and v < info.data['wl_start']:
            raise ValueError('wl_end must be >= wl_start')
        return v
```

---

## 2. Обработка ошибок сети

### ✅ Хорошо

- **Try/catch блоки**: Присутствуют в `handleCalculate` (`src/App.tsx:168-259`) и `handleRecalculate` (`src/App.tsx:283-341`)
- **Логирование ошибок**: Ошибки логируются через `addLog` и `console.error`
- **Отображение пользователю**: Ошибки отображаются в лог-панели
- **Graceful degradation**: При ошибке загрузки материалов (`src/App.tsx:119-123`) приложение продолжает работу

### ⚠️ Проблемы

1. ~~**Отсутствие retry-логики** (`src/App.tsx:198-202`, `src/App.tsx:307-311`)~~ ✅ Выполнено
   - Нет автоматического повторного запроса при временных сбоях сети
   - Нет экспоненциального backoff
   - Нет ограничения на количество попыток

2. ~~**Нет таймаутов для fetch запросов** (`src/App.tsx:198-202`, `src/App.tsx:307-311`)~~ ✅ Выполнено
   - Запросы могут висеть бесконечно при проблемах с сетью
   - Нет сигнализации пользователю о долгом ожидании

3. ~~**Нет обработки специфических HTTP кодов** (`src/App.tsx:204`, `src/App.tsx:313`)~~ ✅ Выполнено
   - Все ошибки обрабатываются одинаково через `throw new Error(await response.text())`
   - Нет различия между 400, 404, 500, 503
   - Нет специальной обработки для 503 (Service Unavailable)

4. **Нет индикации загрузки для auto-recalculate** (`src/App.tsx:345-360`)
   - При автоматическом пересчёте нет визуальной индикации
   - Пользователь не видит, что идёт расчёт

5. ~~**Нет обработки ошибок парсинга JSON** (`src/App.tsx:205`, `src/App.tsx:314`)~~ ✅ Выполнено
   - Если API вернёт невалидный JSON, приложение упадёт

### 🔧 Рекомендации

```typescript
// src/utils/api.ts - создать утилиту для API запросов
export interface ApiRequestOptions {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit & { body?: any },
  apiOptions: ApiRequestOptions = {}
): Promise<T> {
  const { timeout = 30000, retries = 3, retryDelay = 1000 } = apiOptions;
  
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      const response = await fetch(url, {
        ...options,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: await response.text() }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }
      
      return await response.json();
    } catch (error: any) {
      lastError = error;
      
      // Не retry для ошибок клиента (4xx)
      if (error.message?.includes('HTTP 4')) {
        throw error;
      }
      
      // Retry для сетевых ошибок и 5xx
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, attempt)));
      }
    }
  }
  
  throw lastError;
}

// src/App.tsx - использовать apiRequest
const response = await apiRequest<CalculationResult>('/api/calculate', {
  method: 'POST',
  headers: API_HEADERS,
  body: request
}, { timeout: 60000, retries: 2 });
```

---

## 3. Таймауты и retry

### ✅ Хорошо

- **Настройки solver** (`backend/physics/config.py:34-40`): Есть параметры `tol`, `popsize` для контроля времени оптимизации
- **Адаптивные настройки** (`backend/physics/solver.py:60-66`): Монохроматический режим использует меньше итераций

### ⚠️ Проблемы

1. ~~**Нет таймаутов на бэкенде** (`backend/main.py:87-128`, `backend/main.py:130-143`)~~ ✅ Выполнено
   - Endpoints `/api/calculate` и `/api/reachability` не имеют ограничений по времени выполнения
   - Долгие расчёты могут блокировать сервер
   - Нет Circuit Breaker для защиты от перегрузки

2. ~~**Нет таймаутов на фронтенде** (см. раздел 2)~~ ✅ Выполнено
   - Fetch запросы могут висеть бесконечно

3. ~~**Нет retry-логики** (см. раздел 2)~~ ✅ Выполнено

4. ~~**Нет конфигурации таймаутов** (`backend/physics/config.py`)~~ ✅ Выполнено
   - Таймауты захардкожены в коде
   - Нет возможности настройки через конфиг

### 🔧 Рекомендации

```python
# backend/physics/config.py - добавить настройки таймаутов
@dataclass
class APISettings:
    """Настройки API сервера."""
    request_timeout_s: int = 120  # Максимальное время выполнения запроса
    health_check_interval_s: int = 30
    max_concurrent_requests: int = 5

@dataclass
class AppConfig:
    # ...
    api: APISettings = field(default_factory=APISettings)
```

```python
# backend/main.py - добавить таймауты
from contextlib import asynccontextmanager
import asyncio

@asynccontextmanager
async def timeout_context(seconds: int):
    try:
        yield
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Request timeout")

@app.post("/api/calculate", response_model=CalculationResult)
async def calculate(req: CalculationRequest):
    async with timeout_context(config.api.request_timeout_s):
        # ... существующий код ...
```

---

## 4. Версионирование API

### ✅ Хорошо

- **Health check с версией** (`backend/main.py:67-69`): Endpoint `/api/health` возвращает версию `"1.0.0"`

### ⚠️ Проблемы

1. **Нет версии в URL endpoints**
   - Endpoints не содержат версию: `/api/calculate`, `/api/reachability`
   - Нет возможности поддерживать несколько версий API одновременно
   - Сложно делать breaking changes

2. **Нет документации изменений API**
   - Нет CHANGELOG для API
   - Нет описания версий и совместимости

3. **Нет механизма обратной совместимости**
   - При изменении контрактов старые клиенты сломаются
   - Нет deprecation warnings

4. **Нет OpenAPI/Swagger документации**
   - Нет автоматической генерации документации
   - Нет схемы для валидации контрактов

### 🔧 Рекомендации

```python
# backend/main.py - добавить версионирование
app = FastAPI(
    title="TYDEX Polarization Toolkit API",
    version="1.0.0",
    docs_url="/api/v1/docs",
    redoc_url="/api/v1/redoc"
)

@app.get("/api/v1/health")
async def health_check():
    return {"status": "ok", "version": "1.0.0"}

@app.post("/api/v1/calculate", response_model=CalculationResult)
async def calculate(req: CalculationRequest):
    # ...

# Для обратной совместимости можно добавить прокси
@app.post("/api/calculate", response_model=CalculationResult, include_in_schema=False)
async def calculate_legacy(req: CalculationRequest):
    return await calculate(req)
```

```yaml
# API_CHANGELOG.md
# Changelog of API changes

## [1.0.0] - 2026-05-11
### Added
- Initial API release
- POST /api/v1/calculate
- POST /api/v1/reachability
- GET /api/v1/health
- GET /api/v1/materials

## [Unreleased]
### Planned
- Add WebSocket support for real-time updates
- Add batch calculation endpoint
```

---

## 5. Контракты физического движка

### ✅ Хорошо

- **Frozen dataclass** (`backend/physics/models.py:9-40`): `OptimizationTask` неизменяем, предотвращает искажение данных
- **Явные типы возвращаемых значений** (`backend/physics/engine.py:24-46`): `EngineResult` имеет чётко определённую структуру
- **Логирование** (`backend/physics/engine.py:116`, `backend/physics/solver.py:68-71`): Ключевые операции логируются
- **Обработка исключений** (`backend/main.py:126-128`, `backend/main.py:141-143`): Ошибки движка перехватываются и логируются

### ⚠️ Проблемы

1. ~~**Нет валидации входных параметров в движке** (`backend/physics/engine.py:97-124`)~~ ✅ Выполнено
   - Нет проверки, что `angles_deg` имеет правильную длину
   - Нет проверки диапазонов длин волн
   - Нет проверки корректности входного вектора Джонса

2. ~~**Нет обработки некорректных входных данных** (`backend/physics/engine.py:76-95`)~~ ✅ Выполнено
   - `_create_base_task` не валидирует параметры
   - Нет проверки на `NaN` или `inf` в входных данных

3. **Нет гарантий возвращаемых значений** (`backend/physics/engine.py:208-250`)
   - `_perform_analysis` может вернуть `None` в некоторых полях
   - Нет гарантии, что `metrics` содержит все ожидаемые ключи

4. **Нет обработки исключений в физическом ядре** (`backend/physics/solver.py:73-86`)
   - `differential_evolution` может выбросить различные исключения
   - Нет обработки `ValueError`, `RuntimeError` от SciPy

5. **Нет валидации результатов оптимизации** (`backend/physics/solver.py:89-91`)
   - Углы округляются до 3 знаков, но не проверяются на физическую корректность
   - Нет проверки на сходимость оптимизации

### 🔧 Рекомендации

```python
# backend/physics/engine.py - добавить валидацию
def _validate_angles(self, angles: NDArray) -> None:
    """Валидация массива углов."""
    if len(angles) != len(self.config.thicknesses_um):
        raise ValueError(
            f"Expected {len(self.config.thicknesses_um)} angles, got {len(angles)}"
        )
    if np.any(np.isnan(angles)) or np.any(np.isinf(angles)):
        raise ValueError("Angles contain NaN or Inf values")
    if np.any((angles < 0) | (angles > 180)):
        raise ValueError("Angles must be in range [0, 180] degrees")

def _validate_wavelengths(self, wl_start: float, wl_end: float) -> None:
    """Валидация диапазона длин волн."""
    if wl_start < WL_MIN or wl_end > WL_MAX:
        raise ValueError(f"Wavelengths must be in range [{WL_MIN}, {WL_MAX}]")
    if wl_start >= wl_end:
        raise ValueError("wl_start must be < wl_end")

def run_direct_task(self, ...):
    # Добавить валидацию
    self._validate_wavelengths(wl_start, wl_end)
    self._validate_angles(angles_deg)
    # ...
```

```python
# backend/physics/solver.py - добавить обработку исключений
def solve(self, ...):
    try:
        result = differential_evolution(...)
    except ValueError as e:
        logger.error(f"Optimization failed with ValueError: {e}")
        raise RuntimeError(f"Invalid optimization parameters: {e}")
    except RuntimeError as e:
        logger.error(f"Optimization failed with RuntimeError: {e}")
        raise RuntimeError(f"Optimization runtime error: {e}")
    except Exception as e:
        logger.error(f"Unexpected optimization error: {e}")
        raise RuntimeError(f"Optimization failed: {str(e)}")
    
    # Проверка сходимости
    if not result.success and result.fun > 1.0:
        logger.warning(f"Optimization did not converge. Final loss: {result.fun}")
    
    # ...
```

---

## Итоговая оценка

| Категория | Оценка | Комментарий |
|-----------|--------|-------------|
| Типизация и контракты | 7/10 | Базовая типизация хороша, но есть несоответствия и нет валидации |
| Обработка ошибок сети | 5/10 | Есть try/catch, но нет retry и таймаутов |
| Таймауты и retry | 3/10 | Критически отсутствуют |
| Версионирование API | 2/10 | Только версия в health check, нет версионирования endpoints |
| Контракты физического движка | 6/10 | Хорошая структура, но нет валидации входных данных |

**Общая оценка:** 4.6/10

---

## Критические проблемы

1. **Отсутствие таймаутов** - запросы могут висеть бесконечно
2. **Отсутствие retry-логики** - временные сбои сети не обрабатываются
3. **Нет версионирования API** - невозможно делать breaking changes
4. **Нет валидации входных данных** - некорректные запросы могут привести к падению
5. **Несоответствие типов** - поле `priority` отличается между фронтендом и бэкендом

---

## Приоритетные действия

### P0 (Критично, до релиза)

1. ~~**Добавить таймауты для fetch запросов** (30-60 секунд)~~ ✅ Выполнено
2. ~~**Добавить валидацию диапазонов в Pydantic моделях** (длины волн, углы)~~ ✅ Выполнено
3. ~~**Исправить несоответствие поля `priority`**~~ ✅ Выполнено
4. ~~**Добавить обработку ошибок парсинга JSON**~~ ✅ Выполнено

### P1 (Важно, в ближайшем будущем)

5. ~~**Добавить retry-логику с экспоненциальным backoff**~~ ✅ Выполнено
6. ~~**Добавить таймауты на бэкенде для API endpoints**~~ ✅ Выполнено
7. **Добавить версионирование API** (`/api/v1/...`)
8. ~~**Добавить валидацию входных параметров в физическом движке**~~ ✅ Выполнено

### P2 (Желательно, для улучшения надёжности)

9. **Добавить OpenAPI/Swagger документацию**
10. **Добавить Circuit Breaker для защиты от перегрузки**
11. ~~**Добавить типизацию ошибок API**~~ ✅ Выполнено
12. **Создать CHANGELOG для API**
13. **Добавить обработку исключений в solver**
14. **Добавить валидацию результатов оптимизации**

---

## Заключение

Система имеет базовую надёжность для разработки, но не готова к production-использованию. Критически отсутствуют механизмы обработки сетевых сбоев (таймауты, retry), нет версионирования API и недостаточная валидация входных данных. Рекомендуется приоритетно реализовать P0 задачи перед релизом.
