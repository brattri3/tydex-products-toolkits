# Промт для Antigravity IDE

## Задача

Реализуй два режима отображения затухания в Attenuator Studio:
**Абсолютный** и **Относительный**.

Полная техническая спецификация с кодом, ожидаемыми числами и списком файлов:
→ [`docs/references/ATTENUATOR_REFERENCE.md`](docs/references/ATTENUATOR_REFERENCE.md) — физика модели
→ Спек задачи лежит в репозитории по пути, переданному вместе с этим промтом.

---

## Суть изменений

### Абсолютный режим (уже есть, `reference_mode: "input"`)
Референс = теоретический вход (100%). При α=0° показывает **88.45%** @ 1 THz (реальные вставочные потери решётки Бланко).

### Относительный режим (добавить, `reference_mode: "zero_angle"`)
Референс = мощность при α=0° (физический максимум установки). При α=0° всегда **100% / 0 dB**. Последующие углы показывают затухание **от этого максимума**.

---

## Конкретные шаги

### 1. Бэкенд — `backend/physics/analysis/attenuator.py`
В методе `inverse_advanced()` добавь ветку:
```python
elif reference_mode == "zero_angle":
    S_zero = self.forward_advanced(S_in, 0.0, target_azimuth, detector_type, target_azimuth)
    I_base = S_zero[0]
```
Верни `I_base` из метода (4-й элемент кортежа):
```python
return res.x[0], alpha2, goal_intensity, I_base
```

### 2. Бэкенд — `backend/api/models.py`
В `AttenuatorApplyResponse` добавь два необязательных поля:
```python
reference_intensity: Optional[float] = None
actual_db_relative: Optional[float] = None
```

### 3. Бэкенд — `backend/api/services/attenuator.py`
В методе `apply()` распакуй новый кортеж из `inverse_advanced`, вычисли и верни поля:
```python
a1, a2, goal_intensity, I_base = model.inverse_advanced(...)
actual_db_rel = 10 * math.log10(max(S_final[0] / I_base, 1e-12)) if I_base > 0 else None
# добавь в return dict: "reference_intensity": float(I_base), "actual_db_relative": actual_db_rel
```

### 4. Фронтенд — `src/Attenuator.tsx`
- Добавь state: `attenuationDisplayMode: 'absolute' | 'relative'` (default: `'absolute'`)
- В `handleApplyOptimizer` и `recalculateFromTarget` передавай:
  `reference_mode: attenuationDisplayMode === 'relative' ? 'zero_angle' : 'input'`
- В отображении результата: в relative-режиме нормируй `actual_intensity` на `reference_intensity`

### 5. Фронтенд — `src/components/AttenuatorInputPanel.tsx`
- Добавь пропсы `attenuationDisplayMode` и `setAttenuationDisplayMode`
- Добавь RadioGroup-переключатель "Абсолютный / Относительный" в секцию Target рядом с полем ввода значения
- Добавь подпись-hint под переключателем

### 6. i18n — `src/locales/ru.json` и `src/locales/en.json`
Добавь ключи `attenuator.referenceMode.{label, absolute, relative, absoluteHint, relativeHint}`.

---

## Проверка после реализации

Запусти:
```bash
pytest backend/tests/ -q
```
Должно пройти **67+ тестов** без регрессий.

Затем вручную:
```
POST /api/v1/attenuator/apply
{
  "tp": 0.9405, "ts": 0.000188,
  "S_in": [1.0, 1.0, 0.0, 0.0],
  "target_metric_mode": "transmission",
  "target_metric_value": 50.0,
  "reference_mode": "zero_angle",
  "detector_type": "sensitive",
  "target_azimuth": 0.0,
  "freq_THz": 1.0,
  "angle_offset": -0.45
}
```

Ожидаемый ответ:
```json
{
  "alpha1": ~32.81,
  "actual_intensity": ~0.4422,
  "reference_intensity": ~0.8845,
  "actual_db_relative": ~-3.01
}
```

---

## Не трогать

- Логику `reference_mode: "input"` — она работает корректно
- Файлы `backend/tests/` — только добавить новые тесты если нужно, не менять существующие
- `AttenuatorPassportPanel.tsx` — паспортная панель вне scope этой задачи
