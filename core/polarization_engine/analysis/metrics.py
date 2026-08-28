from __future__ import annotations

import numpy as np

try:
    from numpy.typing import NDArray
except ImportError:
    NDArray = np.ndarray

from ..jones import calculate_eoa, calculate_retardation, get_system_matrix
from ..models import OptimizationTask
from ..mueller import calculate_diattenuation, jones_to_mueller
from ..stokes import get_params_from_stokes, jones_to_stokes


def calculate_full_metrics(angles_deg: NDArray, task: OptimizationTask) -> dict[str, float]:
    """
    Вычисляет физические метрики качества, используя полную векторизацию по длинам волн.

    Parameters
    ----------
    angles_deg : NDArray
        Массив углов установки фазовых пластин в градусах.
    task : OptimizationTask
        Объект задачи оптимизации, содержащий параметры целевой функции,
        входной вектор и спектральную сетку.

    Returns
    -------
    dict[str, float]
        Словарь с вычисленными метриками (RMS, средние ошибки, стабильность, Purity).
    """
    angles_rad = np.radians(angles_deg)
    wls = task.wavelengths_um

    if len(wls) == 0:
        raise ValueError("Wavelength array cannot be empty")

    # 1. Рассчитываем систему сразу для ВСЕХ длин волн спектра
    m_sys_stack = get_system_matrix(task.thicknesses_um, angles_rad, wls, dn_precalc=task.dn_values)

    # Пропускаем входной вектор через стек матриц: (N, 2, 2) @ (2,) -> (N, 2)
    # Используем einsum для гарантированно корректного векторизованного умножения
    v_out_stack = np.einsum("nij,j->ni", m_sys_stack, task.v_in_jones)

    # Преобразуем сразу весь стек векторов в параметры Стокса
    stokes_stack = jones_to_stokes(v_out_stack)
    azs, ells = get_params_from_stokes(stokes_stack)

    # Purity: (N,)
    purity_vals = np.abs(m_sys_stack[:, 0, 1] - m_sys_stack[:, 1, 0])

    # 2. Фильтрация по рабочему диапазону
    wl_min, wl_max = task.analysis_range
    mask = (wls >= wl_min - 1e-6) & (wls <= wl_max + 1e-6)

    if not np.any(mask):
        idx = np.abs(wls - wl_min).argmin()
        mask = np.zeros(len(wls), dtype=bool)
        mask[idx] = True

    working_azs = azs[mask]
    working_ells = ells[mask]
    working_purities = purity_vals[mask]

    # 3. Базовые метрики
    err_ell = (working_ells - task.target_ellipticity) ** 2

    # Расчет ошибки азимута с учетом периодичности 180 град
    # Ошибка = 2 - 2*cos(2*(psi - target_psi))
    target_az_rad = np.radians(task.target_azimuth_deg)
    working_az_rad = np.radians(working_azs)
    err_az = (np.sin(2 * working_az_rad) - np.sin(2 * target_az_rad)) ** 2 + (
        np.cos(2 * working_az_rad) - np.cos(2 * target_az_rad)
    ) ** 2

    rms_ell = float(np.sqrt(np.mean(err_ell)))
    rms_az = float(np.sqrt(np.mean(err_az)))  # Это метрика [0, 2]

    # Средняя угловая ошибка в градусах
    avg_az_err_deg = float(
        np.degrees(0.5 * np.arccos(np.clip(1.0 - 0.5 * np.mean(err_az), -1.0, 1.0)))
    )

    avg_purity = float(np.mean(working_purities))

    # Полоса (Bandwidth) - раздельная для Эллиптичности и Азимута
    good_points_ell = np.abs(working_ells - task.target_ellipticity) < task.target_ell_dev

    # Для экстремально малых допусков азимута (< 0.1°) применяем мягкий порог
    # (аппроксимация сигмоидой) для снижения шумов дискретизации на сетке.
    az_diff_deg = np.abs(np.degrees(0.5 * np.arccos(np.clip(1.0 - 0.5 * err_az, -1.0, 1.0))))
    if task.target_az_dev < 0.1:
        # width определяет крутизну спада "мягкого" попадания в полосу
        width = max(0.001, task.target_az_dev * 0.2)
        good_points_az = 1.0 / (1.0 + np.exp((az_diff_deg - task.target_az_dev) / width))
    else:
        good_points_az = az_diff_deg < task.target_az_dev

    bandwidth_ell = float(np.sum(good_points_ell) / len(working_ells) * 100)
    bandwidth_az = float(np.sum(good_points_az) / len(working_ells) * 100)

    # 4. Индекс стабильности (Sensitivity)
    stability_penalty = 0.0
    error_step_rad = np.radians(0.5)
    working_wls = wls[mask]

    for i in range(len(angles_deg)):
        perturbed_rad = angles_rad.copy()
        perturbed_rad[i] += error_step_rad

        m_pert_stack = get_system_matrix(
            task.thicknesses_um, perturbed_rad, working_wls, dn_precalc=task.dn_values[mask]
        )
        v_pert_out = np.einsum("nij,j->ni", m_pert_stack, task.v_in_jones)
        _, p_ells = get_params_from_stokes(jones_to_stokes(v_pert_out))

        p_rms = np.sqrt(np.mean((p_ells - task.target_ellipticity) ** 2))
        stability_penalty += p_rms - rms_ell

    # 5. Число обусловленности и диаттенюация в рабочем диапазоне
    working_m_sys = m_sys_stack[mask]
    cond_vals = np.linalg.cond(working_m_sys)
    avg_condition_number = float(np.mean(cond_vals))

    working_mueller = jones_to_mueller(working_m_sys)
    diatt_vals = calculate_diattenuation(working_mueller)
    avg_diattenuation = float(np.mean(diatt_vals))

    return {
        "rms_ell": rms_ell,
        "rms_az": rms_az,
        "avg_az_err_deg": avg_az_err_deg,
        "avg_purity": avg_purity,
        "bandwidth_ell": bandwidth_ell,
        "bandwidth_az": bandwidth_az,
        "bandwidth_pct": (bandwidth_ell + bandwidth_az) / 2.0,  # Совместимость со старым API
        "stability_index": float(max(0.0, stability_penalty / len(angles_deg))),
        "condition_number": avg_condition_number,
        "diattenuation": avg_diattenuation,
    }


def calculate_reachability_cloud(
    task: OptimizationTask, n_samples: int = 2000, wavelength_um: float | None = None
) -> NDArray:
    """
    Генерирует облако достижимых состояний на сфере Пуанкаре (метод Монте-Карло).

    Parameters
    ----------
    task : OptimizationTask
        Задача оптимизации, описывающая конфигурацию системы
        (материал, толщины пластин, входная поляризация).
    n_samples : int, optional
        Количество случайных симуляций (точек облака). По умолчанию 2000.
    wavelength_um : float | None, optional
        Длина волны в мкм, для которой строится облако. Если None,
        будет использована центральная длина волны из массива задачи.

    Returns
    -------
    NDArray
        Стек параметров Стокса (s1, s2, s3) размерностью (n_samples, 3).
    """
    wl = (
        wavelength_um
        if wavelength_um is not None
        else task.wavelengths_um[len(task.wavelengths_um) // 2]
    )

    # Генерируем случайные углы для N попыток
    rand_angles_deg = np.random.uniform(0, 180, size=(n_samples, len(task.thicknesses_um)))
    rand_angles_rad = np.radians(rand_angles_deg)

    # Векторизованный расчет dn
    from ..materials import get_birefringence

    dn = get_birefringence(wl)
    phase_coeff = (2.0 * np.pi * dn) / wl

    # Инициализируем стек матриц (N, 2, 2) единичными
    res_stack = np.zeros((n_samples, 2, 2), dtype=np.complex128)
    res_stack[:, 0, 0] = 1.0
    res_stack[:, 1, 1] = 1.0

    # Перемножаем матрицы пластин для всех случайных наборов углов
    from ..jones import get_jones_matrix

    for i, d in enumerate(task.thicknesses_um):
        delta = phase_coeff * d
        m_plate = get_jones_matrix(delta, rand_angles_rad[:, i])
        res_stack = m_plate @ res_stack

    v_out_stack = np.einsum("nij,j->ni", res_stack, task.v_in_jones)
    stokes_stack = jones_to_stokes(v_out_stack)

    return stokes_stack


def get_spectral_arrays(
    angles_deg: NDArray, task: OptimizationTask, wl_grid: NDArray
) -> dict[str, NDArray | list[dict]]:
    """
    Генерирует массивы спектральных параметров для визуализации без использования циклов.

    Parameters
    ----------
    angles_deg : NDArray
        Массив углов установки пластин (в градусах).
    task : OptimizationTask
        Объект задачи со структурой оптической системы.
    wl_grid : NDArray
        Массив длин волн (мкм) для расчета спектральных данных.

    Returns
    -------
    dict[str, NDArray | list[dict]]
        Словарь, содержащий графические и спектральные массивы (параметры Стокса,
        эллиптичность, азимут, задержку, EOA) а также путь по сфере Пуанкаре.
    """
    angles_rad = np.radians(angles_deg)

    # Один вызов для всего спектра
    m_stack = get_system_matrix(task.thicknesses_um, angles_rad, wl_grid)

    # Выходные параметры поляризации
    v_out_stack = np.einsum("nij,j->ni", m_stack, task.v_in_jones)
    stokes_stack = jones_to_stokes(v_out_stack)
    az_arr, ell_arr = get_params_from_stokes(stokes_stack)

    # Инварианты системы
    ret_arr = calculate_retardation(m_stack)
    eoa_arr = calculate_eoa(m_stack)

    # Расчет потерь (Transmission %) по эмпирической модели из статьи
    nu = 299.792458 / wl_grid  # THz
    n_eff = 2.11 + 0.0003 * nu
    alpha_eff = 0.0225 * nu**2  # cm^-1
    R = ((n_eff - 1.0) / (n_eff + 1.0)) ** 2
    T_fresnel = (1.0 - R) ** (2 * len(task.thicknesses_um))
    T_abs = np.exp(-alpha_eff * (np.sum(task.thicknesses_um) * 1e-4))
    transmission_arr = T_fresnel * T_abs * 100.0

    # Расчет пошагового трека поляризации для целевой длины волны
    poincare_path = []
    if len(task.analysis_range) == 2:
        wl_center = (task.analysis_range[0] + task.analysis_range[1]) / 2.0
        from ..jones import get_jones_matrix
        from ..materials import get_birefringence

        dn = get_birefringence(wl_center)
        # S0
        s0_az_arr, s0_ell_arr = get_params_from_stokes(jones_to_stokes(task.v_in_jones))
        s0_az = float(np.atleast_1d(s0_az_arr)[0])
        s0_ell = float(np.atleast_1d(s0_ell_arr)[0])
        poincare_path.append({"az": s0_az, "ell": s0_ell, "type": "boundary"})

        current_v = task.v_in_jones.copy()

        for d, ang_rad in zip(task.thicknesses_um, angles_rad):
            ret = 2.0 * np.pi * dn * d / wl_center
            # Промежуточные шаги внутри пластинки для плавной отрисовки
            steps = 20
            for step in range(1, steps + 1):
                M_step = get_jones_matrix(ret * (step / steps), ang_rad)
                v_step = M_step @ current_v
                az_step_arr, ell_step_arr = get_params_from_stokes(jones_to_stokes(v_step))
                az_s = float(np.atleast_1d(az_step_arr)[0])
                ell_s = float(np.atleast_1d(ell_step_arr)[0])
                pt_type = "boundary" if step == steps else "path"
                poincare_path.append({"az": az_s, "ell": ell_s, "type": pt_type})
            # Обновляем текущее состояние после прохождения всей пластинки
            M_full = get_jones_matrix(ret, ang_rad)
            current_v = M_full @ current_v

    # Спектральные массивы числа обусловленности и диаттенюации
    cond_arr = np.linalg.cond(m_stack)
    mueller_stack = jones_to_mueller(m_stack)
    diatt_arr = calculate_diattenuation(mueller_stack)

    return {
        "stokes": stokes_stack,
        "wavelengths": wl_grid,
        "ellipticity": ell_arr,
        "azimuth": az_arr,
        "retardation": np.degrees(ret_arr),
        "eoa": np.degrees(eoa_arr) % 180.0,
        "transmission": transmission_arr,
        "poincare_path": poincare_path,
        "condition_number": cond_arr,
        "diattenuation": diatt_arr,
    }


def get_state_at_wavelength(angles_deg: NDArray, task: OptimizationTask, wl: float) -> NDArray:
    """
    Рассчитывает комплексный вектор Джонса на выходе системы для конкретной длины волны.

    Parameters
    ----------
    angles_deg : NDArray
        Массив углов установки пластинок в градусах.
    task : OptimizationTask
        Конфигурация оптимизационной задачи (толщины пластин, входная поляризация).
    wl : float
        Целевая длина волны в мкм.

    Returns
    -------
    NDArray
        Комплексный вектор Джонса на выходе (размерность (2,)).
    """
    from ..jones import get_system_matrix
    from ..materials import get_birefringence

    angles_rad = np.radians(angles_deg)
    dn = get_birefringence(wl)
    m_sys = get_system_matrix(task.thicknesses_um, angles_rad, wl, dn_precalc=dn)
    return m_sys @ task.v_in_jones
