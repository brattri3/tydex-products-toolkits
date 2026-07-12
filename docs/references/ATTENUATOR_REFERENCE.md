# ATTENUATOR_REFERENCE.md
# Справочник по ТГц-аттенюатору на основе проволочных поляризаторов
# Для разработчиков, не видевших исходный репозиторий

> **Статус:** Извлечено из репозитория THz-Manual (THz-Spectroscopy-Python-Manual2)  
> **Эталонный прибор:** ATT-11-16-CA85  
> **Калиброванные параметры:** P_eff = 15.50 мкм, D_eff = 5.67 мкм  

---

## 1. КРАТКОЕ ОПИСАНИЕ ПРОЕКТА

Данный репозиторий реализует полный научный конвейер для:

1. **Загрузки** временных ТГц-сигналов (THz-TDS) из текстовых файлов
2. **Обработки спектров** (БПФ, Гауссово окно, вычисление пропускания)
3. **Теоретического расчёта** пропускания системы из двух проволочных поляризаторов по модели Бланко (Blanco, 1986)
4. **Численного фитинга** — обратная задача: нахождение геометрических параметров решётки (P, D) из экспериментальных данных методом Нелдера-Мида
5. **Генерации паспортных графиков** для аттенюатора

**Физическая суть аттенюатора:** Два металлических проволочных поляризатора. Первый повёрнут на угол θ относительно второго. Изменяя θ, управляют мощностью пропускаемого ТГц-излучения.

**Рабочий диапазон:** 0.1 — 2.5 ТГц (ограничен снизу и сверху шумом спектрометра). Аномалия Вуда для P=16 мкм возникает на ~18.75 ТГц — далеко за рабочим диапазоном.

---

## 2. КЛЮЧЕВЫЕ ФИЗИЧЕСКИЕ ФОРМУЛЫ

### 2.1 Параметры решётки

| Параметр | Обозначение | Паспортное значение | Единица |
|---|---|---|---|
| Шаг решётки | P (или p) | 16.0 мкм | метры (в коде) |
| Диаметр проволоки | D (или d) | 11.0 мкм | метры (в коде) |
| Калиброванный шаг | P_eff | 15.50 мкм | мкм |
| Калиброванный диаметр | D_eff | 5.67 мкм | мкм |
| Масштаб периода | period_scale | 1.0 (ед.) | безразмерный |
| Коэффициент потерь | loss_factor | 0.0..0.255 | дБ/ТГц^γ |
| Показатель потерь | loss_exponent (γ) | 1.58 | безразмерный |
| Сдвиг нуля шкалы | angle_offset | -0.45° | градусы |

**Безразмерные параметры для теоретических расчётов:**
```
p_over_lambda = p / λ = p * freq_THz * 1e12 / 3e8
d_over_p = d / p
```

### 2.2 Коэффициент C_m (пространственные гармоники)

```
C_m = sqrt(m² - (p/λ)²)   — для m > p/λ вещественный
C_m = sqrt(m² - (p/λ)² + 1e-9·j)   — регуляризация на резонансе
```

Когда `m < p/λ`, C_m становится мнимым → гармоника распространяется (дифракция).  
Суммирование ограничивается N=15 членами ряда (достаточная сходимость).

### 2.3 Вспомогательные импедансные функции

**Для перпендикулярной поляризации (ёмкостный случай):**
```
f_a(p, d, λ) = (p/2λ) · (πd/p)² / A₂
f_b(p, d, λ) = (2λ/p) · (p/πd)² · A₁ - (p/4λ) · (πd/p)² / A₂
```

**Для параллельной поляризации (индуктивный случай):**
```
f_c(p, d, λ) = (p/λ) · [ln(p/πd) + Σ(1/C_m - 1/m)]
f_d(p, d, λ) = (p/λ) · (πd/p)²
```

**Геометрические коэффициенты A₁, A₂:**
```
A₁ = 1 + 0.5·(π·d/λ)²·[ln(p/πd) + 3/4] + 0.5·(π·d/λ)²·Σ(1/C_m - 1/m)

A₂ = 1 + 0.5·(π·d/λ)²·[11/4 - ln(p/πd)] + (1/24)·(πd/p)²
       - (πd/p)²·Σ[m - (1/2m)·(p/λ)² - C_m]
```

### 2.4 Амплитудные коэффициенты пропускания (модель Бланко)

**Перпендикулярная поляризация** t⊥ (ёмкостный барьер):
```
Za = -j/f_a,   Zb = -j/f_b

Z₁ = (Za² + Za·Zb + Za²·Zb) / (2·Za + Za² + Zb + Za·Zb)
Z₂ = Za / (1 + Za)

t⊥ = 2·Z₁·Z₂ / [(1 + Z₁)·(Zb + Z₂)]
```

**Параллельная поляризация** t‖ (индуктивный барьер):
```
Zc = j·f_c,   Zd = -j·f_d

den = 1 + Zc + Zd
Z₃ = (Zd + 2·Zc·Zd + Zd² + Zc) / den
Z₄ = (Zc + Zc·Zd) / den

t‖ = 2·Z₃·Z₄ / [(1 + Z₃)·(Zd + Z₄)·(1 + Zd)]
```

> **Физический смысл:** t⊥ ≈ 1 (поляризатор прозрачен), t‖ ≈ 0 (поляризатор непрозрачен) в рабочем диапазоне.

### 2.5 Матрица Джонса — система двух поляризаторов

Входной вектор (линейная горизонтальная поляризация):
```
E_in = [1, 0]ᵀ
```

Матрица поляризатора:
```
P = [[t⊥,  0  ],
     [0,   t‖ ]]
```

Матрица поворота на угол θ:
```
R(θ) = [[cos θ, -sin θ],
        [sin θ,  cos θ]]
```

Система двух поляризаторов (первый повёрнут на θ):
```
E_out = P · R(θ) · P · R(-θ) · E_in
```

Раскрытый вид:
```
E_out_x = t⊥ · (t⊥·cos²θ + t‖·sin²θ)
E_out_y = t‖ · (t⊥ - t‖) · sin θ · cos θ
```

### 2.6 Пропускание по мощности (Power Transmission)

**Общий случай (PCA-детектор, Сценарий A):**
```
E_out = cos²θ · t⊥_eff + sin²θ · t‖_eff    (скалярная компонента x)
T_total = |E_out|²
```

**Болометрический детектор (Сценарий B):**
```
T_total = |t⊥_eff|² · cos²θ + |t‖_eff|² · sin²θ
```

**Перевод в дБ:**
```
T_dB = 10 · log₁₀(T_total)   [дБ]
```

### 2.7 Закон ослабления (частотно-зависимые потери)

Омические + рассеяние по степенному закону:
```
t⊥_eff = t⊥ · exp(-0.5 · loss_factor_np · freq_THz^γ)
t‖_eff = t‖ · exp(-0.5 · loss_factor_np · freq_THz^γ)
```

где:
- `loss_factor_np = loss_factor / 4.343` — перевод из дБ/ТГц^γ в Непер/ТГц^γ
- `γ = loss_exponent` (обычно 1.58)
- Коэффициент 0.5 — потому что потери по амплитуде (по мощности умножатся на `exp(-loss_factor_np · freq^γ)`)

### 2.8 Ошибка аттенюации от люфта ротора

Для Сценария A (PCA):
```
ΔA ≈ (40 / ln(10)) · tan(θ) · Δθ   [дБ]
```

где Δθ — люфт в радианах. При Δθ = 0.5° ≈ 0.00873 рад:
- На θ = 45°: ΔA ≈ 0.78 дБ
- На θ = 80°: ΔA ≈ 2.2 дБ

### 2.9 Частота аномалии Вуда

```
f_Wood = c / P = 3e8 / 16e-6 ≈ 18.75 ТГц
```

Выше этой частоты поляризатор не работает как поляризатор.

---

## 3. АЛГОРИТМЫ

### 3.1 Прямая задача: расчёт пропускания

**Вход:** θ_deg (угол в градусах), p (шаг в метрах), d (диаметр в метрах), freq_THz (частота)  
**Выход:** T (линейное пропускание по мощности, 0..1) или T_dB (в дБ)

```
Алгоритм:
1. λ = c / (freq_THz * 1e12)
2. p_eff = p * period_scale
3. p_over_lambda = p_eff / λ
4. d_over_p = d / p_eff
5. Проверка: 0 < d_over_p < 1, freq_THz > 0
6. Вычислить C_m для m = 1..N (с комплексной регуляризацией)
7. Вычислить A₁(p_over_lambda, d_over_p)
8. Вычислить A₂(p_over_lambda, d_over_p)
9. Вычислить f_a, f_b → Za, Zb → t⊥
10. Вычислить f_c, f_d → Zc, Zd → t‖
11. Применить потери: t⊥_eff, t‖_eff
12. Построить матрицы Джонса P, R(θ), R(-θ)
13. M = P @ R @ P @ R_inv
14. E_out = M @ [1, 0]
15. T = |E_out[0]|² + |E_out[1]|²   (зажать в [0, 1])
16. T_dB = 10 * log₁₀(max(T, 1e-12))
```

### 3.2 Обработка экспериментальных данных (спектральный конвейер)

```
Алгоритм calculate_transmission(t_sig, E_sig, t_bg, E_bg):
1. E_sig_clean = E_sig - mean(E_sig)    # удаление DC
2. E_bg_clean  = E_bg  - mean(E_bg)
3. peak_idx = argmax(|E_bg_clean|)      # центр пика по фону
4. window = exp(-0.5 * ((t - t[peak_idx]) / sigma)²)  # sigma = 20 пс
5. E_sig_win = E_sig_clean * window
6. E_bg_win  = E_bg_clean  * window
7. spec_sig = |rfft(E_sig_win)|
8. spec_bg  = |rfft(E_bg_win)|
9. freqs = rfftfreq(N, d=dt)   # частоты в ТГц (dt в пс)
10. transmission = (spec_sig / max(spec_bg, 1e-10))²
```

### 3.3 Обратная задача: 2D-фитинг параметров решётки

**Оптимизируемые параметры:** [P_um, D_um, loss_factor, angle_offset]  
**Метод:** Nelder-Mead (безградиентный симплекс-метод)

```
Целевая функция loss_function_2d(params_scaled):
  1. Декодировать: p = P_um * 1e-6, d = D_um * 1e-6
  2. Физические ограничения (d < p, диапазоны → штраф 1e8)
  3. Вычислить t_perp_arr, t_par_arr для каждой частоты
  4. Скорректировать углы: adjusted_angles = angles - angle_offset
  5. Векторизованный расчёт T_ideal по всем (angle, freq)
  6. T_mod = T_ideal + t_noise
  7. Маска: valid = exp_linear > 1.5 * t_noise
  8. RMSE_lin + RMSE_dB с весами (w_linear=10.0, w_db=1.0)
```

### 3.4 Расчёт шумового пола (Noise Floor)

```
1. Усреднить все спектры фона: bg_avg
2. Взять хвост выше 3.0 ТГц
3. noise_floor_amplitude = mean(bg_avg[tail_indices])
4. t_noise = 1 / (bg_avg / noise_floor_amplitude)²
```

---

## 4. СТРУКТУРЫ ДАННЫХ

### 4.1 Сигнатуры ключевых функций

```python
# theoretical.py
compute_t_perp(p_over_lambda: float, d_over_p: float, N: int = 15) -> complex
compute_t_par(p_over_lambda:  float, d_over_p: float, N: int = 15) -> complex
transmission_two_polarizers(theta: float, p_over_lambda: float, d_over_p: float) -> float
transmission_db_modified(theta_deg, p, d, freq_THz, period_scale, loss_factor) -> float

# spectrum.py
calculate_transmission(t_sig, E_sig, t_bg, E_bg) -> (freqs, spec_sig, spec_bg, transmission)
process_dataset(data_store: dict) -> dict

# data_loader.py
load_tds_data(filepath) -> (t: ndarray, E: ndarray)
load_dataset_to_store(data_dir) -> dict

# fitting_2d.py
load_2d_experimental_data(repetition, freq_start, freq_end) -> (angles, freqs, exp_2d, exp_db_2d, t_noise)
compute_theoretical_grid_2d(angles_deg, freqs_thz, p, d, loss_factor, angle_offset, t_noise) -> ndarray
run_2d_optimization(angles, freqs, exp_linear, exp_db, t_noise) -> ([opt_p, opt_d, opt_loss, opt_offset], info)
```

### 4.2 Результат оптимизации

```python
opt_params = [opt_p, opt_d, opt_loss, opt_offset]
# opt_p      — шаг решётки, метры
# opt_d      — диаметр проволоки, метры
# opt_loss   — loss_factor, дБ/ТГц^γ
# opt_offset — сдвиг нуля шкалы углов, градусы

info = {
    'p_um': float,       # оптимальный P в мкм
    'd_um': float,       # оптимальный D в мкм
    'loss_factor': float,
    'angle_offset': float,
    'rmse_lin_pct': float,
    'rmse_db': float
}
```

---

## 5. ПАРАМЕТРЫ АТТЕНЮАТОРА

### 5.1 Конфигурация по умолчанию

```python
SIGMA_PS = 20.0          # ширина Гауссова окна (пс)
F_MIN = 0.1              # нижний рабочий предел (ТГц)
F_MAX = 2.0              # верхний рабочий предел (ТГц)
P_DEFAULT = 16.0e-6      # шаг решётки (м) = 16.0 мкм
D_DEFAULT = 11.0e-6      # диаметр проволоки (м) = 11.0 мкм
```

### 5.2 Калиброванные параметры реального прибора ATT-11-16-CA85

```python
P_eff = 15.50e-6         # 15.50 мкм (калибровка)
D_eff = 5.67e-6          # 5.67 мкм  (калибровка)
loss_factor = 0.255      # дБ/ТГц^γ
loss_exponent = 1.58     # γ
offset_deg = -0.45       # сдвиг нуля шкалы (°)
noise_db = -45.0         # уровень шума прибора (дБ)
```

### 5.3 Физический смысл углов

| Угол | Смысл |
|---|---|
| θ = 0° | Поляризаторы параллельны → T ≈ 1 (максимум) |
| θ = 45° | Полуперекрёстие → T ≈ 0.5 |
| θ = 90° | Скрещенные → T → min |

---

## 6. ПОЛЕЗНЫЕ СНИППЕТЫ КОДА

### 6.1 Полный расчёт T через матрицы Джонса

```python
import numpy as np

def transmission_two_polarizers(theta: float, p_over_lambda: float,
                                d_over_p: float, N: int = 15) -> float:
    """theta — угол в РАДИАНАХ"""
    t_perp = compute_t_perp(p_over_lambda, d_over_p, N)
    t_par  = compute_t_par(p_over_lambda, d_over_p, N)
    c, s = np.cos(theta), np.sin(theta)
    R     = np.array([[c, -s], [s, c]])
    R_inv = np.array([[c,  s], [-s, c]])
    P = np.array([[t_perp, 0.0], [0.0, t_par]])
    M = P @ R @ P @ R_inv
    E_out = M @ np.array([1.0, 0.0])
    return float(np.clip(np.abs(E_out[0])**2 + np.abs(E_out[1])**2, 0.0, 1.0))
```

### 6.2 Симуляция T с потерями (оба сценария)

```python
def simulate_T(angle_deg, freq_th, scenario='A'):
    """scenario='A': PCA-детектор  |  scenario='B': болометр"""
    angle_rad = np.radians(angle_deg - offset_deg)
    lambda_m = 3e8 / (freq_th * 1e12)
    t_perp = compute_t_perp(P_eff / lambda_m, D_eff / P_eff)
    t_par  = compute_t_par(P_eff / lambda_m, D_eff / P_eff)
    loss_factor_np = loss_factor / 4.343   # дБ → Непер
    exp_loss = np.exp(-0.5 * loss_factor_np * (freq_th ** loss_exponent))
    t_perp_eff = t_perp * exp_loss
    t_par_eff  = t_par  * exp_loss
    if scenario == 'B':
        T = np.abs(t_perp_eff)**2 * np.cos(angle_rad)**2 + \
            np.abs(t_par_eff)**2  * np.sin(angle_rad)**2
    else:
        E_out = np.cos(angle_rad)**2 * t_perp_eff + np.sin(angle_rad)**2 * t_par_eff
        T = np.abs(E_out)**2
    return T + 10**(noise_db / 10)   # + шумовой пол
```

### 6.3 Векторизованная 2D-сетка (быстрый расчёт карт)

```python
def compute_theoretical_grid_2d(angles_deg, freqs_thz, p, d,
                                loss_factor, angle_offset, t_noise, N=15):
    d_over_p = d / p
    t_perp_arr = np.array([compute_t_perp(p / (3e8 / (f * 1e12)), d_over_p, N) for f in freqs_thz])
    t_par_arr  = np.array([compute_t_par(p  / (3e8 / (f * 1e12)), d_over_p, N) for f in freqs_thz])
    cos_a = np.cos(np.deg2rad(angles_deg - angle_offset))[:, np.newaxis]
    sin_a = np.sin(np.deg2rad(angles_deg - angle_offset))[:, np.newaxis]
    loss_np = loss_factor / 4.343
    t_perp_eff = t_perp_arr[np.newaxis, :] * np.exp(-0.5 * loss_np * freqs_thz)
    t_par_eff  = t_par_arr[np.newaxis, :]  * np.exp(-0.5 * loss_np * freqs_thz)
    E_out = cos_a**2 * t_perp_eff + sin_a**2 * t_par_eff
    T_ideal = np.abs(E_out)**2
    return np.clip(T_ideal + t_noise[np.newaxis, :], 0.0, 20.0)
```

---

## 7. ЧТО МОЖНО ПЕРЕИСПОЛЬЗОВАТЬ В НАШЕМ ПРОЕКТЕ

### 7.1 Готовые к переиспользованию функции

| Функция | Из файла | Назначение |
|---|---|---|
| `compute_t_perp` | theoretical.py | **Ядро расчёта** t⊥ |
| `compute_t_par` | theoretical.py | **Ядро расчёта** t‖ |
| `transmission_two_polarizers` | theoretical.py | Прямая задача T(θ) |
| `simulate_T` | generate_passport_plots.py | Оба сценария + потери |
| `compute_theoretical_grid_2d` | fitting_2d.py | Быстрые карты пропускания |
| `run_2d_optimization` | fitting_2d.py | **Калибровка прибора** |
| `calculate_transmission` | spectrum.py | Обработка данных |

### 7.2 Критически важные детали реализации

1. **Для PCA-детектора всегда Сценарий A:**  
   `E_out = cos²θ·t⊥ + sin²θ·t‖` → `T = |E_out|²`

2. **Правильный перевод потерь:**  
   `loss_factor_np = loss_factor / 4.343` (из `generate_passport_plots.py`, НЕ из `transmission_db_modified`)

3. **Шумовой пол обязателен:**  
   `T_total += 10^(noise_db/10)` чтобы кривые не уходили в -∞ дБ

4. **Угловое смещение:**  
   `angle_physical = angle_display - offset_deg` перед любым расчётом

5. **Единицы:**  
   p, d в **метрах** | freq в **ТГц** | time в **пс** | T в **дБ** (factor=10)

### 7.3 Известные проблемы и решения

| Проблема | Решение |
|---|---|
| T > 1 при малых θ | `np.clip(T, 0.0, 1.0)` |
| Деление на 0 при p ≈ λ | Регуляризация: `C_m = sqrt(... + 1e-9j)` |
| Оптимизатор застревает | Стартовать с паспортных значений |
| T_dB → -∞ | `np.maximum(T, 1e-12)` перед log10 |
| d_over_p ≥ 1 | Штраф 1e8 в целевой функции |

### 7.4 Рекомендованная последовательность разработки

```
1. Задать P_eff, D_eff из паспорта прибора
2. Реализовать compute_t_perp / compute_t_par (из theoretical.py)
3. Реализовать simulate_T(angle, freq, scenario='A')
4. Генерировать калибровочные кривые T(θ) на 0.5 и 1.0 ТГц
5. Если есть данные — запустить run_2d_optimization для уточнения параметров
6. Обновить калиброванные константы
7. Генерировать паспортные графики
```

---

## 8. АРХИТЕКТУРА ИСХОДНОГО ПРОЕКТА

```
main.py                        ← оркестратор (5 шагов)
├── data_loader.py             ← загрузка txt-файлов → data_store dict
├── spectrum.py                ← DC-removal, Gauss-window, FFT, T=(Esig/Ebg)²
├── theoretical.py             ← модель Бланко: fa,fb,fc,fd → t⊥,t‖ → T(θ)
├── plots.py                   ← интерактивный GUI (matplotlib widgets)
├── fitting_2d.py              ← 2D-фитинг (Nelder-Mead, 4 параметра)
├── frequency_analysis.py      ← покадровая оптимизация по частоте
├── generate_passport_plots.py ← паспортные кривые для ATT-11-16-CA85
└── config.py                  ← константы (P, D, sigma, F_MIN, F_MAX)
```

---

*Документ создан автоматически на основе анализа репозитория THz-Manual.*  
*Исходный код доступен в `docs/references/THz-Manual/src/`*

---

## 9. ПАРАМЕТРЫ РЕФЕРЕНСНОГО ПАСПОРТА ИЗ ФАЙЛА `passport.tex`

Ниже приведены точные калибровочные параметры из файла `docs/references/THz-Manual/text/passport.tex` для прибора **ATT-11-16-CA85** (Серийный номер **#02721**):

*   **Номинальный период сетки $P$ / диаметр проволоки $D$:** $16.0\,\mu\text{m}$ / $11.0\,\mu\text{m}$
*   **Геометрический период $P_{\text{geom}}$ (по фото):** $15.93 \pm 5.03\,\mu\text{m}$
*   **Рабочий диапазон калибровки:** 0.05 – 2.0 THz
*   **Эффективный период Blanco $P_{\text{eff}}$:** $15.50 \pm 0.05\,\mu\text{m}$
*   **Эффективная ширина полосы $D_{\text{eff}}$:** $5.67 \pm 0.08\,\mu\text{m}$ (соответствует эквивалентной плоской ленте $d \approx D/2$ по теории Бланко)
*   **Омический коэффициент потерь ($loss\_factor$):** $0.255 \pm 0.035\,\text{dB/THz}^{1.58}$ (показатель степени $\gamma = 1.58$)
*   **Систематический угловой сдвиг $\theta_{\text{offset}}$:** $-0.45^\circ \pm 0.08^\circ$ (для компенсации люфта)
*   **Среднеквадратичная ошибка аппроксимации (RMSE):** $\pm 1.39$ dB (при динамическом диапазоне до $-45$ dB)

---

## 10. ПРОМПТ ДЛЯ СЛЕДУЮЩЕГО СЕАНСА РЕФАКТОРИНГА

Скопируйте следующий текст в новый чат для запуска автоматического рефакторинга:

```text
Мы переходим к этапу точной настройки физического движка и расчетов в Attenuator Studio. Нам необходимо заменить феноменологическую модель (которая использует статические коэффициенты Tp и Ts) на полноценную электродинамическую модель Бланко (Blanco Model, 1986) с поглощением для всех основных расчетов в приложении (включая прямую и обратную задачи).

Выполни следующие задачи:
1. Перенеси формулы модели Бланко (расчет пространственных гармоник C_m, коэффициентов A1/A2, емкостных/индуктивных импедансов f_a/f_b/f_c/f_d и амплитудных коэффициентов t_perp и t_par) в бэкенд проекта (backend/physics/analysis/attenuator.py или вспомогательный модуль). Формулы и сниппеты кода задокументированы в docs/references/ATTENUATOR_REFERENCE.md.
2. Интегрируй в модель Blanco физическое поглощение (омические потери и рассеяние) по степенному закону. Коэффициент потерь должен переводиться в Неперы: loss_factor_np = loss_factor / 4.343.
3. Задай для модели Blanco калибровочные параметры по умолчанию из референсного паспорта прибора ATT-11-16-CA85 (Serial #02721):
   - P_eff = 15.50 мкм (15.50e-6 м)
   - D_eff = 5.67 мкм (5.67e-6 м)
   - loss_factor = 0.255 дБ/ТГц^1.58 (loss_exponent = 1.58)
   - angle_offset = -0.45 градусов
   - noise_db = -45.0 дБ (шумовой пол по мощности = 10^(noise_db / 10))
4. Настрой бэкенд-сервис (apply/direct/calibrate) так, чтобы все расчеты в основном меню велись динамически на основе Blanco-модели с поглощением (расчет Tp(f) и Ts(f) на лету для заданной частоты/диапазона), а не по статическим константам. Обрати внимание на поддержку обоих сценариев: Scenario A (PCA-детектор с E_out) и Scenario B (болометр/Golay cell с интенсивностью).
5. Задачи верстки и паспорта прибора отложи как второстепенные. Сфокусируйся на точности физики и расчетов в рабочей области. Убедись, что все тесты проходят успешно (npm run test:all).
```
