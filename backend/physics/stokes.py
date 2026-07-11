import numpy as np


def jones_to_stokes(jones_vec: np.ndarray) -> np.ndarray:
    """
    Преобразует вектор Джонса в нормированный вектор Стокса (s1, s2, s3).

    Поддерживает вычисление для одиночного вектора и для стека векторов.

    Parameters
    ----------
    jones_vec : np.ndarray
        Вектор Джонса (комплексный) формы (2,) или (N, 2).

    Returns
    -------
    np.ndarray
        Нормированный вектор Стокса формы (3,) или (N, 3).
    """
    # Гарантируем форму (N, 2)
    is_single = jones_vec.ndim == 1
    v = jones_vec[np.newaxis, :] if is_single else jones_vec

    s0 = np.sum(np.abs(v) ** 2, axis=1)

    # Защита от деления на ноль (для вырожденных случаев)
    s0_safe = np.where(s0 < 1e-12, 1.0, s0)

    s1 = (np.abs(v[:, 0]) ** 2 - np.abs(v[:, 1]) ** 2) / s0_safe
    s2 = (2.0 * np.real(v[:, 0] * np.conj(v[:, 1]))) / s0_safe
    s3 = (2.0 * np.imag(v[:, 0] * np.conj(v[:, 1]))) / s0_safe

    res = np.stack([s1, s2, s3], axis=-1)

    # Если s0 был слишком мал, зануляем результат
    res[s0 < 1e-12] = 0.0

    return res[0] if is_single else res


def get_params_from_stokes(stokes: np.ndarray) -> tuple[float | np.ndarray, float | np.ndarray]:
    """
    Извлекает геометрические параметры из вектора Стокса.

    Поддерживает одиночные векторы и стеки векторов.

    Parameters
    ----------
    stokes : np.ndarray
        Вектор Стокса формы (3,) или (N, 3).

    Returns
    -------
    tuple[float | np.ndarray, float | np.ndarray]
        Кортеж (azimuth_deg, ellipticity). Если на входе был одиночный вектор,
        возвращаются числа (float), иначе — массивы (np.ndarray).
    """
    is_single = stokes.ndim == 1
    s = stokes[np.newaxis, :] if is_single else stokes

    s1, s2, s3 = s[:, 0], s[:, 1], s[:, 2]

    # Азимут
    az_rad = 0.5 * np.arctan2(s2, s1)
    az_deg = np.degrees(az_rad)

    # Эллиптичность
    chi = 0.5 * np.arcsin(np.clip(s3, -1.0, 1.0))
    ellipticity = np.tan(chi)

    if is_single:
        return float(az_deg[0]), float(ellipticity[0])
    return az_deg, ellipticity


def create_jones_vector(
    azimuth_deg: float | np.ndarray, ellipticity: float | np.ndarray
) -> np.ndarray:
    """
    Создаёт нормированный вектор Джонса по заданным азимуту и эллиптичности.

    Поддерживает векторизацию при передаче массивов параметров.

    Parameters
    ----------
    azimuth_deg : float | np.ndarray
        Азимут эллипса поляризации в градусах.
    ellipticity : float | np.ndarray
        Эллиптичность (от -1 до 1).

    Returns
    -------
    np.ndarray
        Нормированный вектор Джонса. Возвращает массив формы (2,)
        для скалярных параметров или (N, 2) для массивов.
    """
    az_arr = np.atleast_1d(azimuth_deg)
    ell_arr = np.atleast_1d(ellipticity)

    n = max(az_arr.size, ell_arr.size)
    if az_arr.size != n:
        az_arr = np.full(n, az_arr[0])
    if ell_arr.size != n:
        ell_arr = np.full(n, ell_arr[0])

    psi = np.radians(az_arr)
    chi = np.arctan(ell_arr)

    ex = np.cos(chi) * np.cos(psi) + 1j * (np.sin(chi) * np.sin(psi))
    ey = np.cos(chi) * np.sin(psi) - 1j * (np.sin(chi) * np.cos(psi))

    vec = np.stack([ex, ey], axis=-1)

    # Нормировка
    norm = np.sqrt(np.sum(np.abs(vec) ** 2, axis=1, keepdims=True))
    vec = np.where(norm > 1e-12, vec / norm, vec)

    return vec[0] if np.isscalar(azimuth_deg) and np.isscalar(ellipticity) else vec


def get_stokes_from_params(
    azimuth_deg: float | np.ndarray, ellipticity: float | np.ndarray
) -> np.ndarray:
    """
    Прямое вычисление вектора Стокса из азимута и эллиптичности.

    Поддерживает векторизацию при передаче массивов параметров.

    Parameters
    ----------
    azimuth_deg : float | np.ndarray
        Азимут эллипса поляризации в градусах.
    ellipticity : float | np.ndarray
        Эллиптичность (от -1 до 1).

    Returns
    -------
    np.ndarray
        Вектор Стокса (s1, s2, s3). Возвращает массив формы (3,)
        для скалярных параметров или (N, 3) для массивов.
    """
    az_arr = np.atleast_1d(azimuth_deg)
    ell_arr = np.atleast_1d(ellipticity)

    n = max(az_arr.size, ell_arr.size)
    if az_arr.size != n:
        az_arr = np.full(n, az_arr[0])
    if ell_arr.size != n:
        ell_arr = np.full(n, ell_arr[0])

    psi = np.radians(az_arr)
    chi = np.arctan(ell_arr)

    s1 = np.cos(2.0 * chi) * np.cos(2.0 * psi)
    s2 = np.cos(2.0 * chi) * np.sin(2.0 * psi)
    s3 = np.sin(2.0 * chi)

    res = np.stack([s1, s2, s3], axis=-1)
    return res[0] if np.isscalar(azimuth_deg) and np.isscalar(ellipticity) else res
