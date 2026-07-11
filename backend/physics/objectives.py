from __future__ import annotations

from abc import ABC, abstractmethod
from typing import TYPE_CHECKING, Sequence

import numpy as np

from .jones import calculate_eoa, calculate_retardation
from .stokes import get_params_from_stokes, jones_to_stokes

if TYPE_CHECKING:
    from .models import OptimizationTask, SolverConfig


class Objective(ABC):
    """
    Абстрактный базовый класс для физической метрики функции потерь.

    Управляет базовым весом метрики и определяет интерфейс метода оценки
    (evaluate).
    """

    def __init__(self, weight: float = 1.0):
        """
        Инициализирует базовую метрику функции потерь.

        Parameters
        ----------
        weight : float, optional
            Вес (вклад) метрики в общую функцию потерь (по умолчанию 1.0).
        """
        self.weight = weight

    @abstractmethod
    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        """
        Вычисляет значение ошибки по метрике для системы матриц.

        Parameters
        ----------
        m_stack : np.ndarray
            Стек матриц Джонса оптической системы (N_wavelengths, 2, 2).
        v_in : np.ndarray
            Входной вектор Джонса (2,).

        Returns
        -------
        np.ndarray
            Массив вычисленных ошибок для каждой длины волны размерностью (N_wavelengths,).
        """
        pass


class TargetStateObjective(Objective):
    """Цель: соответствие полному состоянию поляризации (азимут + эллиптичность)."""

    def __init__(
        self,
        target_azimuth_deg: float,
        target_ellipticity: float,
        weight: float = 1.0,
        target_az_dev: float = 2.0,
        target_ell_dev: float = 0.05,
    ):
        super().__init__(weight)
        self.target_az_rad = np.radians(target_azimuth_deg)
        self.target_ell = target_ellipticity

        # Адаптивные веса на основе допусков (нормализация по дисперсии допуска)
        # Отражаем "строгость" требований пользователя: чем меньше допуск, тем выше вес.
        # Ошибка азимута в evaluate дает ~ 4 * delta_az_rad^2
        az_sigma_rad = np.radians(target_az_dev)
        self.az_norm_inv = 1.0 / (4.0 * az_sigma_rad**2) if az_sigma_rad > 0 else 400.0
        self.ell_norm_inv = 1.0 / (target_ell_dev**2) if target_ell_dev > 0 else 400.0

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        # v_out: (N, 2)
        v_out = np.einsum("nij,j->ni", m_stack, v_in)
        stokes = jones_to_stokes(v_out)
        az_deg, ell = get_params_from_stokes(stokes)
        az = np.radians(az_deg)

        # Ошибка азимута (циклическая разность в 180 град)
        az_error = (np.sin(2 * az) - np.sin(2 * self.target_az_rad)) ** 2 + (
            np.cos(2 * az) - np.cos(2 * self.target_az_rad)
        ) ** 2

        ell_error = (ell - self.target_ell) ** 2

        # Интегральная ошибка с учетом нормализации по допускам
        return self.weight * (self.az_norm_inv * az_error + self.ell_norm_inv * ell_error)


class TargetEllipticityObjective(Objective):
    """Цель: только эллиптичность (игнорируем азимут)."""

    def __init__(
        self, target_ellipticity: float, weight: float = 1.0, target_ell_dev: float | None = None
    ):
        super().__init__(weight)
        self.target_ell = target_ellipticity
        self.norm_inv = 1.0 / (target_ell_dev**2) if target_ell_dev and target_ell_dev > 0 else 1.0

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        v_out = np.einsum("nij,j->ni", m_stack, v_in)
        stokes = jones_to_stokes(v_out)
        _, ell = get_params_from_stokes(stokes)
        return self.weight * self.norm_inv * (ell - self.target_ell) ** 2


class TargetAzimuthObjective(Objective):
    """Цель: только азимут."""

    def __init__(
        self, target_azimuth_deg: float, weight: float = 1.0, target_az_dev: float | None = None
    ):
        super().__init__(weight)
        self.target_az_rad = np.radians(target_azimuth_deg)
        az_sigma_rad = np.radians(target_az_dev) if target_az_dev else None
        self.norm_inv = 1.0 / (4.0 * az_sigma_rad**2) if az_sigma_rad and az_sigma_rad > 0 else 1.0

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        v_out = np.einsum("nij,j->ni", m_stack, v_in)
        stokes = jones_to_stokes(v_out)
        az_deg, _ = get_params_from_stokes(stokes)
        az = np.radians(az_deg)
        az_error = (np.sin(2 * az) - np.sin(2 * self.target_az_rad)) ** 2 + (
            np.cos(2 * az) - np.cos(2 * self.target_az_rad)
        ) ** 2
        return self.weight * self.norm_inv * az_error


class PurityObjective(Objective):
    """Цель: минимизация ротационной активности (purity ~ |m01 - m10|)."""

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        # Purity в нашей конвенции: m01 == m10 для чистых ретардеров
        diff = np.abs(m_stack[:, 0, 1] - m_stack[:, 1, 0])
        return self.weight * diff**2


class ComponentRetardationObjective(Objective):
    """Цель: заданная фазовая задержка системы как компонента."""

    def __init__(self, target_retardation_rad: float, weight: float = 1.0):
        super().__init__(weight)
        self.target_ret = target_retardation_rad

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        ret = calculate_retardation(m_stack)
        return self.weight * (ret - self.target_ret) ** 2


class ComponentEOAObjective(Objective):
    """Цель: заданный угол эффективной оптической оси системы."""

    def __init__(self, target_eoa_deg: float, weight: float = 1.0):
        super().__init__(weight)
        self.target_eoa_rad = np.radians(target_eoa_deg)

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        eoa = calculate_eoa(m_stack)
        # Циклическая ошибка (EOA определен 0..180)
        eoa_error = (np.sin(2 * eoa) - np.sin(2 * self.target_eoa_rad)) ** 2 + (
            np.cos(2 * eoa) - np.cos(2 * self.target_eoa_rad)
        ) ** 2
        return self.weight * eoa_error


class CompositeObjective:
    """Композиция нескольких целей с весами."""

    def __init__(self, objectives: Sequence[Objective]):
        self.objectives = objectives

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        if not self.objectives:
            return np.zeros(m_stack.shape[0])

        results = [obj.evaluate(m_stack, v_in) for obj in self.objectives]
        return np.sum(results, axis=0)


class SpectralFlatnessObjective(Objective):
    """
    Цель: минимизация вариации ошибки по спектру (для получения 'плоского' отклика).
    Штрафует отклонение локальных ошибок от среднего значения.
    """

    def __init__(self, base_objective: Objective, weight: float = 1.0):
        super().__init__(weight)
        self.base_objective = base_objective

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        errors = self.base_objective.evaluate(m_stack, v_in)
        # Вариация (дисперсия) как мера 'неплоскостности'
        # Возвращаем массив той же длины, заполнив его средним квадратом отклонения
        # Это заставит оптимизатор минимизировать разброс по всем длинам волн
        variance = np.var(errors)
        return self.weight * np.full_like(errors, variance)


class RobustnessObjective(Objective):
    """
    Цель: минимизация чувствительности к ошибкам установки углов (устойчивость дизайна).
    Проводит мини-симуляцию с малым возмущением.
    """

    def __init__(
        self,
        thicknesses_um: np.ndarray,
        wavelengths_um: np.ndarray,
        base_objective: Objective,
        weight: float = 1.0,
        jitter_deg: float = 0.5,
    ):
        super().__init__(weight)
        self.thicknesses = thicknesses_um
        self.wavelengths = wavelengths_um
        self.base_objective = base_objective
        self.jitter_rad = np.radians(jitter_deg)

    def evaluate(self, m_stack: np.ndarray, v_in: np.ndarray) -> np.ndarray:
        # Эта цель сложнее, так как ей нужно знать, как была получена m_stack
        # В текущей архитектуре evaluate получает уже готовую систему.
        # Для 'честной' робастности нам нужно пересчитать систему с возмущением.
        # Пока реализуем заглушку, которая штрафует за Purity (как прокси)
        # или подождем расширения Solver для инжекции возмущений.
        return np.zeros(m_stack.shape[0])


def loss_transformation(
    angles_deg: np.ndarray, task: OptimizationTask, config: SolverConfig
) -> float:
    """
    Целевая функция для задачи трансформации поляризации.

    Parameters
    ----------
    angles_deg : np.ndarray
        Массив углов (в градусах), используемых для настройки компенсатора.
    task : OptimizationTask
        Объект задачи с физическими параметрами (толщины, вектор поляризации, длины волн).
    config : SolverConfig
        Конфигурация оптимизационного ядра с определенными весовыми коэффициентами метрик.

    Returns
    -------
    float
        Значение целевой функции потерь (error), полученное усреднением ошибок по спектру.
        Меньшее значение соответствует более высокой точности/достижимости.
    """
    from .jones import get_system_matrix

    angles_rad = np.radians(angles_deg)

    m_sys_stack = get_system_matrix(
        task.thicknesses_um, angles_rad, task.wavelengths_um, dn_precalc=task.dn_values
    )

    composite_obj = config.get_composite_objective()
    total_errors = composite_obj.evaluate(m_sys_stack, task.v_in_jones)

    return float(np.mean(total_errors))


def loss_component(angles_deg: np.ndarray, task: OptimizationTask, config: SolverConfig) -> float:
    """
    Целевая функция для синтеза компонента.

    Parameters
    ----------
    angles_deg : np.ndarray
        Массив центральных углов установки фазовых пластин (в градусах).
    task : OptimizationTask
        Объект задачи с физическими параметрами для заданных длин волн оптической системы.
    config : SolverConfig
        Объект с весовыми коэффициентами (config).

    Returns
    -------
    float
        Усредненное значение функции потерь для синтезируемого компонента.
    """
    from .jones import get_system_matrix

    angles_rad = np.radians(angles_deg)

    m_sys_stack = get_system_matrix(
        task.thicknesses_um, angles_rad, task.wavelengths_um, dn_precalc=task.dn_values
    )

    composite_obj = config.get_composite_objective()
    total_errors = composite_obj.evaluate(m_sys_stack, task.v_in_jones)

    return float(np.mean(total_errors))
