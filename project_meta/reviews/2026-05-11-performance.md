# Code Review: Производительность

**Дата:** 2026-05-11
**Агенты:** Frontend Expert, Physics Engine Expert, QA Tester, Senior Architect
**Статус:** ✅ Выполнено

---

## Обзор

Ревю производительности охватывает:
- Графики и визуализация (Plotly.js, Recharts)
- Auto-recalc механизм
- Бандл и сборка (Vite)
- Backend CPU/память
- Пулы процессов (ProcessPoolExecutor)

---

## Frontend: Графики и визуализация

### ✅ Хорошо

1. **Использование `useMemo` для данных графиков**
   - `PoincareSphere.tsx:32` - данные сферы мемоизированы
   - `PolarizationPlane.tsx:23` - dataLayout мемоизирован
   - `PolarizationEllipses.tsx:62` - dataLayout мемоизирован
   - `PlotPanel.tsx:178,199` - chartData и uncertaintyData мемоизированы

2. **Plotly.js минифицированная версия**
   - `package.json:22` - `plotly.js-dist-min` (~3MB вместо ~6MB полной версии)

3. **Recharts для 2D графиков**
   - Более лёгкая альтернатива Plotly для простых графиков
   - Используется в `PlotPanel.tsx` для спектральных данных

### ⚠️ Проблемы

1. **Отсутствие `React.memo` для компонентов**
   ```
   src/components/PoincareSphere.tsx:20
   src/components/PolarizationPlane.tsx:21
   src/components/PolarizationEllipses.tsx:1
   src/components/PlotPanel.tsx:123
   ```
   - Компоненты могут перерисовываться при изменении родительского state
   - Особенно критично для тяжёлых Plotly компонентов

2. **Plotly.js всё ещё тяжёлый**
   - Даже минифицированная версия ~3MB
   - Загружается синхронно при старте приложения
   - Нет lazy loading для визуализаций

3. **Нет code splitting**
   - `vite.config.ts` - базовая конфигурация без оптимизации
   - Весь бандл загружается сразу
   - Визуализации (самые тяжёлые части) не разделены

### 🔧 Рекомендации

```typescript
// 1. Добавить React.memo для компонентов графиков
export const PoincareSphere = React.memo<PoincareSphereProps>(({ input, target, targetTolerance, track }) => {
  // ...
});

// 2. Lazy loading для визуализаций
const PoincareSphere = React.lazy(() => import('./PoincareSphere'));
const PolarizationPlane = React.lazy(() => import('./PolarizationPlane'));

// 3. Code splitting в vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'plotly': ['react-plotly.js', 'plotly.js-dist-min'],
          'recharts': ['recharts'],
          'motion': ['motion/react']
        }
      }
    }
  }
});
```

---

## Frontend: Auto-recalc механизм

### ✅ Хорошо

1. **Debounce через setTimeout**
   ```typescript
   // src/App.tsx:344-360
   useEffect(() => {
     if (appState.autoRecalculate) {
       const timeoutId = setTimeout(() => {
         handleRecalculate(true);
       }, 50);
       return () => clearTimeout(timeoutId);
     }
   }, [appState.angles, appState.autoRecalculate]);
   ```

2. **Throttled logging**
   - Использует `lastLoggedAngles.current` для предотвращения спама логов
   - Не логирует каждое изменение при быстром движении слайдера

### ⚠️ Проблемы

1. **Фиксированный debounce 50ms**
   - Может быть слишком агрессивно для тяжёлых расчётов с bootstrap
   - Нет адаптивного debounce в зависимости от сложности задачи

2. **Нет отмены предыдущих запросов**
   - Если пользователь быстро двигает слайдер, может быть несколько параллельных запросов
   - Результаты могут прийти в неправильном порядке

3. **Нет индикации загрузки для auto-recalc**
   - Пользователь не видит, что расчёт в процессе
   - Может создать ощущение "залипания" интерфейса

### 🔧 Рекомендации

```typescript
// 1. Адаптивный debounce
const getDebounceTime = (complexity: 'simple' | 'complex') => {
  return complexity === 'simple' ? 50 : 300;
};

// 2. AbortController для отмены запросов
const abortControllerRef = useRef<AbortController | null>(null);

const handleRecalculate = async (isAuto = false) => {
  if (isAuto && abortControllerRef.current) {
    abortControllerRef.current.abort();
  }
  abortControllerRef.current = new AbortController();

  try {
    const response = await fetch('/api/calculate', {
      signal: abortControllerRef.current.signal,
      // ...
    });
  } catch (error) {
    if (error.name !== 'AbortError') {
      // Обработка реальных ошибок
    }
  }
};

// 3. Индикатор загрузки для auto-recalc
const [isAutoRecalculating, setIsAutoRecalculating] = useState(false);
```

---

## Backend: CPU и память

### ✅ Хорошо

1. **Полная векторизация NumPy**
   ```python
   # backend/physics/analysis/statistics.py:31-43
   m_stack = get_system_matrix(thicknesses, perturbed_rad, sparse_wl, dn_precalc=dn_sparse)
   v_out_stack = np.einsum('nij,j->ni', m_stack, v_in)
   ```
   - Все операции над массивами, не циклы
   - `np.einsum` для эффективных матричных операций

2. **Адаптивные настройки solver**
   ```python
   # backend/physics/solver.py:59-66
   is_mono = len(self.task.wavelengths_um) == 1
   pop_mult = 10 if is_mono else 15
   max_it = 250 if is_mono else 500
   ```
   - Монохроматический режим оптимизирован
   - Меньше итераций для простых задач

3. **Бенчмарки производительности**
   ```python
   # backend/physics/benchmark.py:24-41
   avg_forward = (end_time - start_time) / iterations * 1000
   print(f"  - Среднее время (achromatic, 100 pts): {avg_forward:.2f} ms")
   ```
   - Цель: < 50ms для real-time (строка 62)
   - Цель: < 10ms для прямой задачи (строка 24)

### ⚠️ Проблемы

1. **ProcessPoolExecutor создаётся каждый раз**
   ```python
   # backend/physics/analysis/statistics.py:88-91
   with ProcessPoolExecutor() as executor:
       chunk_results = list(executor.map(worker_func, noise_matrix))
   ```
   - Создание процесса дорого (~100-500ms)
   - Нет переиспользования воркеров

2. **Нет ограничения памяти**
   - Bootstrap может генерировать большие массивы
   - Нет контроля за потреблением памяти при больших `n_iterations`

3. **Solver использует все ядра по умолчанию**
   ```python
   # backend/physics/solver.py:84
   workers=workers,  # -1 по умолчанию
   ```
   - Может перегрузить систему при параллельных запросах
   - Нет контроля за количеством воркеров

### 🔧 Рекомендации

```python
# 1. Глобальный пул воркеров
from concurrent.futures import ProcessPoolExecutor
import atexit

# Создаём пул один раз при старте приложения
_worker_pool = ProcessPoolExecutor(max_workers=4)

@atexit.register
def _cleanup_pool():
    _worker_pool.shutdown(wait=True)

def calculate_bootstrap_uncertainty(...):
    # Используем глобальный пул
    with _worker_pool as executor:
        chunk_results = list(executor.map(worker_func, noise_matrix))

# 2. Ограничение памяти для bootstrap
MAX_BOOTSTRAP_MEMORY_MB = 500

def calculate_bootstrap_uncertainty(...):
    # Оценка памяти
    estimated_memory = n_iterations * n_sparse * 4 * 8 / (1024**2)  # MB
    if estimated_memory > MAX_BOOTSTRAP_MEMORY_MB:
        # Автоматически уменьшаем n_sparse
        n_sparse = int(MAX_BOOTSTRAP_MEMORY_MB / (n_iterations * 4 * 8 / (1024**2)))

# 3. Контроль воркеров для solver
def solve(self, workers: int = -1, ...):
    # Ограничиваем воркеры для многопользовательского режима
    import os
    cpu_count = os.cpu_count() or 4
    max_workers = max(1, cpu_count // 2)  # Не более половины ядер
    actual_workers = min(workers if workers > 0 else cpu_count, max_workers)
```

---

## Бандл и сборка

### ✅ Хорошо

1. **Vite для быстрой сборки**
   - Современный бандлер с HMR
   - Хорошая интеграция с React

2. **TypeScript для типизации**
   - `package.json:8` - `tsc && vite build`
   - Проверка типов при сборке

### ⚠️ Проблемы

1. **Нет оптимизации бандла**
   - `vite.config.ts` - базовая конфигурация
   - Нет manual chunks для разделения зависимостей
   - Нет tree shaking настроек

2. **Нет анализа бандла**
   - Нет `rollup-plugin-visualizer`
   - Невозможно увидеть размер зависимостей

3. **Нет сжатия для продакшена**
   - Нет явной настройки compression
   - Vite делает это по умолчанию, но не настроено явно

### 🔧 Рекомендации

```typescript
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  plugins: [
    react(),
    visualizer({
      filename: 'dist/stats.html',
      open: true,
      gzipSize: true
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'plotly': ['react-plotly.js', 'plotly.js-dist-min'],
          'recharts': ['recharts'],
          'motion': ['motion/react'],
          'i18n': ['react-i18next', 'i18next']
        }
      }
    },
    chunkSizeWarningLimit: 1000,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,  // Убрать console.log в проде
        drop_debugger: true
      }
    }
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
});
```

---

## Метрики и мониторинг

### ✅ Хорошо

1. **Бенчмарки для backend**
   - `backend/physics/benchmark.py` - измерение времени прямой/обратной задачи
   - `backend/tests/test_performance.py` - pytest-benchmark

2. **Логирование времени выполнения**
   ```python
   # backend/physics/solver.py:88
   duration = time.perf_counter() - start_time
   ```

### ⚠️ Проблемы

1. **Нет мониторинга в продакшене**
   - Нет метрик CPU/памяти
   - нет трекинга времени ответов API

2. **Нет frontend performance monitoring**
   - Нет измерения времени рендеринга
   - нет трекинга FPS для графиков

3. **Бенчмарки не интегрированы в CI**
   - Нет автоматической проверки регрессии производительности
   - Нет пороговых значений

### 🔧 Рекомендации

```python
# 1. Добавить метрики в API
from prometheus_client import Counter, Histogram, generate_latest

REQUEST_COUNT = Counter('api_requests_total', 'Total API requests')
REQUEST_DURATION = Histogram('api_request_duration_seconds', 'API request duration')

@app.post("/api/calculate")
async def calculate(request: CalculationRequest):
    with REQUEST_DURATION.time():
        # ... логика
        REQUEST_COUNT.inc()
        return result

@app.get("/metrics")
async def metrics():
    return Response(generate_latest(), media_type="text/plain")

# 2. Добавить CI проверку производительности
# .github/workflows/performance.yml
name: Performance Tests
on: [push, pull_request]
jobs:
  benchmark:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Run benchmarks
        run: |
          pytest backend/tests/test_performance.py --benchmark-only
      - name: Check regression
        run: |
          # Сравнить с baseline и fail если > 10% regression
```

---

## Итоговая оценка

| Категория | Оценка | Статус |
|-----------|--------|--------|
| Frontend оптимизации | ⚠️ 6/10 | Требует улучшений |
| Backend производительность | ✅ 8/10 | Хорошо |
| Бандл и сборка | ⚠️ 5/10 | Требует улучшений |
| Мониторинг | ❌ 3/10 | Критично |

### Критические проблемы

1. **Нет React.memo** - лишние перерисовки графиков
2. **ProcessPoolExecutor пересоздаётся** - потеря производительности
3. **Нет code splitting** - тяжёлый бандл
4. **Нет мониторинга** - невозможно отследить регрессии

### Приоритетные действия

1. **Высокий приоритет:**
   - Добавить `React.memo` для компонентов графиков
   - Настроить code splitting в Vite
   - Создать глобальный пул воркеров для bootstrap

2. **Средний приоритет:**
   - Добавить AbortController для auto-recalc
   - Настроить мониторинг (Prometheus)
   - Добавить CI проверки производительности

3. **Низкий приоритет:**
   - Lazy loading для визуализаций
   - Адаптивный debounce
   - Анализ бандла (rollup-plugin-visualizer)

---

## Связанные файлы

- `src/App.tsx` - auto-recalc логика
- `src/components/PlotPanel.tsx` - Recharts графики
- `src/components/PoincareSphere.tsx` - Plotly 3D
- `src/components/PolarizationPlane.tsx` - Plotly 2D
- `backend/physics/analysis/statistics.py` - ProcessPoolExecutor
- `backend/physics/solver.py` - оптимизация solver
- `backend/physics/benchmark.py` - бенчмарки
- `vite.config.ts` - конфигурация сборки
- `package.json` - зависимости
