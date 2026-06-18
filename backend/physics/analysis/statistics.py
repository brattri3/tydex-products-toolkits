from __future__ import annotations
import numpy as np
try:
    from numpy.typing import NDArray
except ImportError:
    NDArray = np.ndarray
from concurrent.futures import ProcessPoolExecutor
from functools import partial
import atexit
import os

from ..stokes import jones_to_stokes, get_params_from_stokes
from ..models import OptimizationTask
from ..jones import get_system_matrix, calculate_retardation, calculate_eoa

# Глобальный пул для повторного использования
cpu_count = os.cpu_count() or 4
_worker_pool = ProcessPoolExecutor(max_workers=max(1, cpu_count // 2))

@atexit.register
def _cleanup_pool():
    _worker_pool.shutdown(wait=True)

MAX_BOOTSTRAP_MEMORY_MB = 500


def _bootstrap_worker(
        noise_vector: NDArray,
        angles_deg: NDArray,
        thicknesses: NDArray,
        v_in: NDArray,
        sparse_wl: NDArray,
        dn_sparse: NDArray
) -> NDArray:
    """
    Воркер для одной итерации Bootstrap.
    
    Полностью векторизован: рассчитывает физику для всего спектра за один проход NumPy.

    Parameters
    ----------
    noise_vector : NDArray
        Вектор случайного шума в градусах.
    angles_deg : NDArray
        Массив центральных углов установки фазовых пластин в градусах.
    thicknesses : NDArray
        Массив толщин фазовых пластин.
    v_in : NDArray
        Входной вектор Джонса.
    sparse_wl : NDArray
        Массив разреженной сетки длин волн.
    dn_sparse : NDArray
        Массив двулучепреломления для разреженной сетки.

    Returns
    -------
    NDArray
        Стек результатов [эллиптичность, азимут, задержка, eoa] формы (4, N_wl).
    """
    # Генерируем зашумленные углы один раз для этой итерации
    perturbed_rad = np.radians(angles_deg + noise_vector)

    # Весь спектр за один вызов
    m_stack = get_system_matrix(thicknesses, perturbed_rad, sparse_wl, dn_precalc=dn_sparse)

    # 1. Параметры выходного вектора (Stokes)
    v_out_stack = np.einsum('nij,j->ni', m_stack, v_in)
    stokes_stack = jones_to_stokes(v_out_stack)
    az_arr, ell_arr = get_params_from_stokes(stokes_stack)

    # 2. Параметры системы (Инварианты)
    ret_arr = np.degrees(calculate_retardation(m_stack))
    eoa_arr = np.degrees(calculate_eoa(m_stack)) % 180.0

    # Возвращаем стек [параметр, длина_волны] -> (4, n_wl)
    return np.stack([ell_arr, az_arr, ret_arr, eoa_arr], axis=0)


def calculate_bootstrap_uncertainty(
        angles_deg: NDArray,
        task: OptimizationTask,
        wl_grid: NDArray,
        n_iterations: int = 100,
        angle_error: float = 0.5,
        n_sparse: int = 20
) -> dict:
    """
    Параллельный статистический анализ (метод Монте-Карло).

    Распараллеливание идет по итерациям шума. Каждое ядро процессора
    обрабатывает свой пакет случайных отклонений.

    Parameters
    ----------
    angles_deg : NDArray
        Базовые углы системы (в градусах).
    task : OptimizationTask
        Объект задачи оптимизации с конфигурацией.
    wl_grid : NDArray
        Полная сетка длин волн (мкм).
    n_iterations : int, optional
        Количество итераций метода Монте-Карло (по умолчанию 100).
    angle_error : float, optional
        Амплитуда равномерно распределенного шума в градусах (по умолчанию 0.5).
    n_sparse : int, optional
        Максимальное количество точек длины волны, для которых будет сделан расчет
        (по умолчанию 20).

    Returns
    -------
    dict
        Словарь словарей. Содержит массив длин волн ("wl"), 
        а также доверительные интервалы ("min", "max" 5-го и 95-го процентиля) 
        для ключей "ellipticity", "azimuth", "retardation" и "eoa".
    """
    # 0. Оценка памяти для предотвращения OOM
    # 4 параметра (ell, az, ret, eoa) * 8 байт (float64)
    estimated_memory = n_iterations * len(wl_grid) * 4 * 8 / (1024**2)
    if estimated_memory > MAX_BOOTSTRAP_MEMORY_MB:
        n_sparse = int(MAX_BOOTSTRAP_MEMORY_MB * (1024**2) / (n_iterations * 4 * 8))
        n_sparse = max(10, n_sparse)  # Хранимый минимум

    # 1. Подготовка разреженной сетки
    n_sparse_actual = min(n_sparse, len(wl_grid))
    sparse_indices = np.linspace(0, len(wl_grid) - 1, n_sparse_actual, dtype=int)
    sparse_wl = wl_grid[sparse_indices]

    # ... Generation
    noise_matrix = np.random.uniform(
        -angle_error,
        angle_error,
        size=(n_iterations, len(angles_deg))
    )

    from ..materials import get_birefringence
    dn_sparse = get_birefringence(sparse_wl)

    worker_func = partial(
        _bootstrap_worker,
        angles_deg=angles_deg,
        thicknesses=task.thicknesses_um,
        v_in=task.v_in_jones,
        sparse_wl=sparse_wl,
        dn_sparse=dn_sparse
    )

    # Используем глобальный ProcessPoolExecutor для переиспользования воркеров
    chunk_results = list(_worker_pool.map(worker_func, noise_matrix))

    # 4. Сборка результатов из списка в 3D массив: (параметр, wl, итерация)
    # chunk_results имеет форму [n_iterations, 4, n_sparse]
    # Нам нужно [4, n_sparse, n_iterations]
    combined_results = np.stack(chunk_results, axis=-1)

    # 5. Вычисление процентилей и интерполяция к основной сетке
    bounds: dict = {"wl": wl_grid.tolist()}
    keys = ["ellipticity", "azimuth", "retardation", "eoa"]

    for idx, key in enumerate(keys):
        data_slice = combined_results[idx]  # (n_sparse, n_iterations)
        p5 = np.percentile(data_slice, 5, axis=1)
        p95 = np.percentile(data_slice, 95, axis=1)
        
        # Интерполяция к исходной сетке wl_grid
        bounds[key] = {
            "min": np.interp(wl_grid, sparse_wl, p5).tolist(),
            "max": np.interp(wl_grid, sparse_wl, p95).tolist(),
        }

    return bounds