from __future__ import annotations
import numpy as np
try:
    from numpy.typing import NDArray
except ImportError:
    NDArray = np.ndarray
from .materials import get_birefringence


def get_jones_matrix(retardation_rad: NDArray | float, azimuth_rad: NDArray | float) -> NDArray:
    """
    Создает унитарную матрицу Джонса или стек матриц (N, 2, 2).

    Использует векторизованные операции NumPy для обработки массивов углов и фаз.

    Parameters
    ----------
    retardation_rad : NDArray | float
        Фазовая задержка (скаляр или массив размера N).
    azimuth_rad : NDArray | float
        Угол быстрой оси (скаляр или массив размера N).

    Returns
    -------
    NDArray
        Матрица Джонса 2x2 или стек матриц формы (N, 2, 2).
    """
    # Приводим к массивам для векторизации, если поданы скаляры
    ret_arr = np.atleast_1d(retardation_rad)
    az_arr = np.atleast_1d(azimuth_rad)
    
    # Если один из аргументов - массив, а другой - нет, расширяем до нужного размера
    n = max(ret_arr.size, az_arr.size)
    if ret_arr.size != n: ret_arr = np.full(n, ret_arr[0])
    if az_arr.size != n: az_arr = np.full(n, az_arr[0])

    c_half = np.cos(ret_arr / 2.0)
    s_half = np.sin(ret_arr / 2.0)
    cos2t = np.cos(2.0 * az_arr)
    sin2t = np.sin(2.0 * az_arr)

    diag_val = c_half + 1j * (s_half * cos2t)
    off_diag_val = 1j * (s_half * sin2t)

    # Формируем стек (N, 2, 2)
    m = np.zeros((n, 2, 2), dtype=np.complex128)
    m[:, 0, 0] = diag_val
    m[:, 0, 1] = off_diag_val
    m[:, 1, 0] = off_diag_val
    m[:, 1, 1] = diag_val.conjugate()

    # Если на входе были скаляры, возвращаем 2x2, иначе (N, 2, 2)
    return m[0] if np.isscalar(retardation_rad) and np.isscalar(azimuth_rad) else m


def get_system_matrix(
        thicknesses: NDArray,
        angles_rad: NDArray,
        wavelengths_um: NDArray | float,
        dn_precalc: NDArray | float | None = None
) -> NDArray:
    """
    Вычисляет результирующую матрицу системы для одной длины волны или целого спектра.

    Parameters
    ----------
    thicknesses : NDArray
        Массив толщин пластин.
    angles_rad : NDArray
        Массив углов установки пластин в радианах.
    wavelengths_um : NDArray | float
        Длина волны (мкм) или массив длин волн.
    dn_precalc : NDArray | float | None, optional
        Опциональный массив заранее рассчитанного двулучепреломления (dn).
        По умолчанию None.

    Returns
    -------
    NDArray
        Итоговая матрица формы (2, 2) или стек матриц формы (N_wl, 2, 2).
    """
    wls = np.atleast_1d(wavelengths_um)
    n_wl = wls.size
    
    # Инициализация результирующего стека (N, 2, 2) единичными матрицами
    res = np.zeros((n_wl, 2, 2), dtype=np.complex128)
    res[:, 0, 0] = 1.0
    res[:, 1, 1] = 1.0
    
    # Оптимизация: используем предрассчитанный dn, если есть
    dn = dn_precalc if dn_precalc is not None else get_birefringence(wls)
    phase_coeff = (2.0 * np.pi * dn) / wls

    for d, theta in zip(thicknesses, angles_rad):
        delta = phase_coeff * d
        # Создаем матрицы для всех длин волн для текущей пластины
        m_plate = get_jones_matrix(delta, theta)
        # Векторизованное матричное перемножение (N, 2, 2) @ (N, 2, 2)
        res = m_plate @ res

    return res[0] if np.isscalar(wavelengths_um) else res


def calculate_retardation(m: NDArray) -> NDArray | float:
    """
    Рассчитывает эффективную фазовую задержку. 
    
    Поддерживает работу с одиночной матрицей и стеком матриц.

    Parameters
    ----------
    m : NDArray
        Матрица системы формы (2, 2) или стек матриц формы (N, 2, 2).

    Returns
    -------
    NDArray | float
        Эффективная фазовая задержка в радианах.
    """
    # Гарантируем работу со стеком (N, 2, 2)
    is_single = (m.ndim == 2)
    m_stack = m[np.newaxis, ...] if is_single else m
    
    trace_real = m_stack[:, 0, 0].real + m_stack[:, 1, 1].real
    cos_half_delta = np.clip(trace_real / 2.0, -1.0, 1.0)
    res = 2.0 * np.arccos(cos_half_delta)

    return float(res[0]) if is_single else res


def calculate_eoa(m: NDArray) -> NDArray | float:
    """
    Рассчитывает угол эффективной оптической оси (EOA).
    
    Поддерживает работу с одиночной матрицей и стеком матриц.

    Parameters
    ----------
    m : NDArray
        Матрица системы (2, 2) или стек матриц (N, 2, 2).

    Returns
    -------
    NDArray | float
        Угол эффективной оптической оси в радианах.
    """
    is_single = (m.ndim == 2)
    m_stack = m[np.newaxis, ...] if is_single else m
    
    m00 = m_stack[:, 0, 0]
    m01 = m_stack[:, 0, 1]

    t1 = m01.imag * m00.real + m01.real * m00.imag
    t2 = m00.imag * m00.real - m01.real * m01.imag
    
    # Защита от сингулярности (идеальные полуволновые пластинки)
    t2_safe = np.where(np.abs(t2) < 1e-12, 1e-12, t2)
    res = 0.5 * np.arctan2(t1, t2_safe)

    return float(res[0]) if is_single else res