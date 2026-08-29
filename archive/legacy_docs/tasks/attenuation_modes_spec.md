# Задача: Режимы затухания — Абсолютный / Относительный

## Контекст

Текущее состояние проекта: `tydex-products-toolkits`, ветка `main`.
Бэкенд: FastAPI (`backend/`), физическое ядро: `backend/physics/analysis/attenuator.py`.
Фронтенд: React + Vite (`src/`).
Документация к физической модели: `docs/references/ATTENUATOR_REFERENCE.md`.

Модель аттенюатора — **электродинамическая модель Бланко** для проволочной решётки:
- Шаг сетки P = 15.50 мкм, диаметр провода D = 5.67 мкм
- Потери: 0.255 dB/THz^1.58
- Детектор (ПКА) моделируется как идеальный поляризатор (Tp=1, Ts=0) — уже исправлено

---

## Что нужно реализовать

### Физический смысл двух режимов

**Абсолютный режим** (`reference_mode: "input"`) — уже существует:
- Референс = теоретический вход S₀ = 1.0 (100%)
- При α=0°: показывает Tp²(f) ≈ 88.45% @ 1.0 THz — реальные вставочные потери
- Формула: T_abs(α, f) = I_out(α, f) / I_in

**Относительный режим** (`reference_mode: "zero_angle"`) — нужно добавить:
- Референс = мощность при α=0° (параллельные поляризаторы, максимальное пропускание)
- При α=0°: всегда 0 dB / 100% по определению
- Формула: T_rel(α) = I_out(α) / I_out(0°) ≈ cos⁴(α - α₀)
- Частотная дисперсия Tp²(f) сокращается → результат практически не зависит от частоты

---

## Изменения в бэкенде

### 1. `backend/physics/analysis/attenuator.py`

**Метод `inverse_advanced()`** — добавить ветку для `reference_mode == "zero_angle"`:

```python
# Текущий код (строки 245–255):
if reference_mode == "input":
    I_base = I_in
else:  # "parallel" — старая логика, оставить для совместимости
    S_par = self.forward(S_in, target_azimuth, target_azimuth)
    if detector_type == "sensitive":
        M_det = self.rotated_polarizer(target_azimuth)
        S_det = M_det @ S_par
        I_base = S_det[0]
    else:
        I_base = S_par[0]

# Нужно заменить на:
if reference_mode == "input":
    I_base = I_in
elif reference_mode == "zero_angle":
    # Compute I at alpha1=0 (parallel polarizers) — physical maximum
    alpha2_ref = target_azimuth  # alpha2 same as solver will use
    S_zero = self.forward_advanced(S_in, 0.0, alpha2_ref, detector_type, target_azimuth)
    I_base = S_zero[0]
else:  # "parallel" — legacy, оставить
    S_par = self.forward(S_in, target_azimuth, target_azimuth)
    if detector_type == "sensitive":
        M_det = self.ideal_rotated_polarizer(target_azimuth)
        S_det = M_det @ S_par
        I_base = S_det[0]
    else:
        I_base = S_par[0]
```

> ВАЖНО: в `else` ("parallel") заменить `self.rotated_polarizer` на `self.ideal_rotated_polarizer` — это тот же баг с детектором, что уже исправлен в `forward_advanced`.

**Метод `inverse_advanced()` — возвращаемое значение:**
Вернуть дополнительно `I_base`, чтобы сервис мог передать его в ответ:
```python
# Было:
return res.x[0], alpha2, goal_intensity
# Стало:
return res.x[0], alpha2, goal_intensity, I_base
```

### 2. `backend/api/models.py`

**`AttenuatorApplyResponse`** — добавить поля:
```python
class AttenuatorApplyResponse(BaseModel):
    alpha1: float
    alpha2: float
    S_out: List[float]
    actual_intensity: float
    goal_intensity: float
    reference_intensity: Optional[float] = None   # ← НОВОЕ: I при α=0° (для relative mode)
    actual_db_relative: Optional[float] = None    # ← НОВОЕ: 10*log10(actual/reference)
```

**`AttenuatorApplyRequest`** — обновить комментарий к `reference_mode`:
```python
reference_mode: str = Field(default="input")
# Допустимые значения: "input" | "zero_angle" | "parallel"
```

### 3. `backend/api/services/attenuator.py`

**Метод `apply()`** — принять `I_base` из `inverse_advanced` и вернуть в ответе:
```python
a1, a2, goal_intensity, I_base = model.inverse_advanced(...)

import math
actual_db_rel = (10 * math.log10(max(S_final[0] / I_base, 1e-12))
                 if I_base > 0 else None)

return {
    "alpha1": float(a1),
    "alpha2": float(a2),
    "S_out": S_final.tolist(),
    "actual_intensity": float(S_final[0]),
    "goal_intensity": float(goal_intensity),
    "reference_intensity": float(I_base),
    "actual_db_relative": actual_db_rel,
}
```

---

## Изменения во фронтенде

### 4. `src/Attenuator.tsx`

Добавить состояние режима:
```tsx
const [attenuationDisplayMode, setAttenuationDisplayMode] =
  useState<'absolute' | 'relative'>('absolute');
```

Логика маппинга в `reference_mode` для API:
```tsx
// В handleApplyOptimizer и recalculateFromTarget:
reference_mode: attenuationDisplayMode === 'relative' ? 'zero_angle' : 'input',
```

Добавить отображение `reference_intensity` из ответа:
```tsx
// При получении applyResult показывать:
// В absolute mode: actual_intensity * 100 + "%"
// В relative mode: если есть reference_intensity → actual_intensity/reference_intensity * 100 + "%"
// (либо использовать готовое поле actual_db_relative)
```

### 5. `src/components/AttenuatorInputPanel.tsx`

Добавить в пропсы:
```tsx
attenuationDisplayMode: 'absolute' | 'relative';
setAttenuationDisplayMode: (val: 'absolute' | 'relative') => void;
```

Добавить UI-переключатель (toggle) в секцию настроек цели. Разместить рядом с полем `target_metric_value`:

```tsx
<div className="flex items-center gap-2 mb-3">
  <span className="text-xs text-muted-foreground">
    {t('attenuator.referenceMode.label')}
  </span>
  <RadioGroup
    value={attenuationDisplayMode}
    onChange={setAttenuationDisplayMode}
    options={[
      { value: 'absolute', label: t('attenuator.referenceMode.absolute') },
      { value: 'relative', label: t('attenuator.referenceMode.relative') },
    ]}
  />
</div>
```

Добавить подпись под переключателем:
- Абсолютный: *"0 dB = теоретический вход (100%)"*
- Относительный: *"0 dB = параллельные поляризаторы (α=0°)"*

### 6. `src/locales/ru.json` — добавить ключи:
```json
"attenuator": {
  "referenceMode": {
    "label": "Референс затухания",
    "absolute": "Абсолютный",
    "relative": "Относительный",
    "absoluteHint": "0 dB = теоретический вход (100%)",
    "relativeHint": "0 dB = максимум при α = 0°"
  }
}
```

### 7. `src/locales/en.json` — то же по-английски:
```json
"attenuator": {
  "referenceMode": {
    "label": "Attenuation reference",
    "absolute": "Absolute",
    "relative": "Relative",
    "absoluteHint": "0 dB = theoretical input (100%)",
    "relativeHint": "0 dB = maximum at α = 0°"
  }
}
```

---

## Требования к результату

1. API `POST /api/v1/attenuator/apply` с `reference_mode: "zero_angle"` вычисляет `I_base = I(α=0°)` из модели и возвращает:
   - `reference_intensity` — числовое значение I(α=0°)
   - `actual_db_relative` — затухание в дБ относительно этого референса

2. В UI переключатель **Абсолютный / Относительный** меняет `reference_mode` в запросе.

3. В относительном режиме отображение числа цели (и результата) показывает значение, нормированное на `reference_intensity`, а не на теоретический вход.

4. Все тесты `pytest backend/tests/` проходят без регрессий (67+ passed).

---

## Верификация (ожидаемые числа @ 1.0 THz, α=0°→32.81°)

```
reference_mode = "input"    → I_ref = 1.0,    actual @ 0° = 88.45%, actual @ 32.81° = 44.22%
reference_mode = "zero_angle" → I_ref = 0.8845, actual @ 0° = 100%,   actual @ 32.81° = 50.00%
                               actual_db_relative @ 32.81° ≈ -3.01 dB
```

---

## Файлы для изменения (summary)

| Файл | Тип изменения |
|------|---------------|
| `backend/physics/analysis/attenuator.py` | Добавить ветку `zero_angle` в `inverse_advanced()`, вернуть `I_base` |
| `backend/api/models.py` | Расширить `AttenuatorApplyResponse` новыми полями |
| `backend/api/services/attenuator.py` | Распаковать `I_base`, вычислить `actual_db_relative`, вернуть в ответ |
| `src/Attenuator.tsx` | Добавить state, передавать `reference_mode` в API, показывать нормированный результат |
| `src/components/AttenuatorInputPanel.tsx` | Добавить пропс и UI-переключатель |
| `src/locales/ru.json` | Добавить строки |
| `src/locales/en.json` | Добавить строки |

---

## Ссылки

- Физика модели: [`docs/references/ATTENUATOR_REFERENCE.md`](docs/references/ATTENUATOR_REFERENCE.md)
- Исходный код физического ядра: [`backend/physics/analysis/attenuator.py`](backend/physics/analysis/attenuator.py)
- API-модели: [`backend/api/models.py`](backend/api/models.py)
- Сервис: [`backend/api/services/attenuator.py`](backend/api/services/attenuator.py)
- Главный компонент UI: [`src/Attenuator.tsx`](src/Attenuator.tsx)
- Панель ввода: [`src/components/AttenuatorInputPanel.tsx`](src/components/AttenuatorInputPanel.tsx)
