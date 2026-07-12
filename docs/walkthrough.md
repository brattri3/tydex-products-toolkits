# Walkthrough — Absolute/Relative Attenuation Modes

## ✅ Финальный статус верификации

| Тест | Результат |
|------|-----------|
| `pytest` backend | **68/68 passed**, coverage **84.47%** |
| `vitest` frontend | **7/7 passed** |
| `test_mueller_inverse_advanced_relative` | Успешно пройден (alpha1 ≈ 32.81° для 50% относительной цели) |

---

## Что было сделано

### 1. Физическое ядро и API-слой
- В [`attenuator.py`](file:///C:/Users/ps656/PycharmProjects/tydex-products-toolkits/backend/physics/analysis/attenuator.py) реализована новая опция `reference_mode: "zero_angle"`. В этом режиме рассчитывается базовая интенсивность `I_base` при параллельных поляризаторах ($\alpha_1 = 0^\circ$).
- Исправлен баг в legacy-цепочке `"parallel"` (для детектора теперь корректно используется `ideal_rotated_polarizer` без омических Blanco-потерь).
- Модель ответа [`AttenuatorApplyResponse`](file:///C:/Users/ps656/PycharmProjects/tydex-products-toolkits/backend/api/models.py) расширена полями `reference_intensity` (мощность $I_{\text{base}}$ при параллельных поляризаторах) и `actual_db_relative` (логарифмическое отношение $10 \lg(I_{\text{out}}/I_{\text{base}})$).
- В [`attenuator.py` (Service)](file:///C:/Users/ps656/PycharmProjects/tydex-products-toolkits/backend/api/services/attenuator.py) добавлено вычисление `actual_db_relative` с защитой от нулевого деления через `max(..., 1e-12)`.

### 2. Фронтенд-интерфейс
- В [`Attenuator.tsx`](file:///C:/Users/ps656/PycharmProjects/tydex-products-toolkits/src/Attenuator.tsx) добавлены вычисляемые реактивные переменные (`displayIntensity`, `displayDbValue`, `displayUncertainty`), которые при включении относительного режима динамически нормируют показатели на величину `reference_intensity`.
- В [`AttenuatorInputPanel.tsx`](file:///C:/Users/ps656/PycharmProjects/tydex-products-toolkits/src/components/AttenuatorInputPanel.tsx) в блоке `Solver Options` добавлен селектор выбора опорного режима:
  - **Абсолютный** (0 dB = теоретический вход 100%)
  - **Относительный** (0 dB = максимум при $\alpha = 0^\circ$)
- Добавлены переводы для интерфейса в [`ru.json`](file:///C:/Users/ps656/PycharmProjects/tydex-products-toolkits/src/locales/ru.json) и [`en.json`](file:///C:/Users/ps656/PycharmProjects/tydex-products-toolkits/src/locales/en.json).

---

## 🔬 Анализ физических результатов

При расчёте обратной задачи для частоты $1.0\text{ THz}$ и цели в $50\%$ передаваемой мощности:

1. **В абсолютном режиме:**
   - Для падения мощности до $50\%$ относительно гипотетического 100% источника ($I_{\text{base}} = 1.0$), угол $\alpha_1$ составляет около **$28.71^\circ$**.
   - Физический максимум пропускания с учётом Blanco-потерь составляет $88.45\%$.

2. **В относительном режиме:**
   - В качестве $I_{\text{base}}$ берётся $0.8845$ (реальная мощность при $\alpha_1=0$).
   - Целевая интенсивность становится равной $0.5 \times 0.8845 = 0.4422$.
   - Угол поворота $\alpha_1$ для достижения этого уровня составляет **$32.81^\circ$**.
   - Относительное затухание составляет ровно **$-3.01\text{ dB}$**.
