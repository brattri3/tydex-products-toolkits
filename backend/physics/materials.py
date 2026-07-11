from __future__ import annotations

import logging

import numpy as np
from scipy.interpolate import interp1d

try:
    from numpy.typing import NDArray
except ImportError:
    NDArray = np.ndarray

import json
import os

_materials_dir = os.path.join(os.path.dirname(__file__), "materials")
_quartz_file = os.path.join(_materials_dir, "crystal_quartz_z_cut.json")

with open(_quartz_file, "r", encoding="utf-8") as f:
    _mat_data = json.load(f)

_WAVELENGTHS = np.array(_mat_data["wavelengths"])
_dn = np.array(_mat_data["dn"])

# Границы экспериментальных данных
WL_MIN = float(np.min(_WAVELENGTHS))
WL_MAX = float(np.max(_WAVELENGTHS))

try:
    from backend.physics.logger import logger

    file_name = os.path.splitext(os.path.basename(_quartz_file))[0]
    name_ru = _mat_data.get("name_ru")
    name_en = _mat_data.get("name_en")

    display_name = name_en if name_en else file_name

    logger.info(
        f"Refractive index measurements from {_mat_data.get('supplier', 'Unknown')} loaded: {display_name} ({WL_MIN:.1f} - {WL_MAX:.1f} um)"
    )
except ImportError:
    pass

logger_mod = logging.getLogger(__name__)

# Линейная интерполяция
_f_dn = interp1d(_WAVELENGTHS, _dn, kind="linear", fill_value="extrapolate")


def get_birefringence(wavelength_um: float | NDArray) -> float | NDArray:
    """
    Рассчитывает двулучепреломление (dn) для одной длины волны или массива (спектра).

    Выполняет кусочно-линейную интерполяцию табличных данных материала
    (например, кристаллический кварц). За пределами экспериментальных
    данных выполняет линейную экстраполяцию с записью предупреждения в лог.

    Parameters
    ----------
    wavelength_um : float | NDArray
        Длина волны или массив длин волн в микрометрах (мкм).

    Returns
    -------
    float | NDArray
        Вычисленное значение величины двулучепреломления (dn)
        для соответствующих длин волн. Скаляр, если на входе скаляр, и массив, если на входе массив.
    """
    dn = _f_dn(wavelength_um)

    if isinstance(wavelength_um, (int, float)):
        if wavelength_um < WL_MIN or wavelength_um > WL_MAX:
            logger_mod.warning(
                f"Wavelength {wavelength_um:.2f} um outside calibration range "
                f"({WL_MIN:.2f} - {WL_MAX:.2f} um). Using extrapolated dn."
            )
        return float(dn)

    # Для массивов
    wl_arr = np.array(wavelength_um)
    mask = (wl_arr < WL_MIN) | (wl_arr > WL_MAX)
    if np.any(mask):
        n_extrap = np.sum(mask)
        logger_mod.warning(
            f"{n_extrap} wavelengths outside calibration range "
            f"({WL_MIN:.2f} - {WL_MAX:.2f} um). Using extrapolated dn."
        )
    return dn
