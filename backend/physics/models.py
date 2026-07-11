from dataclasses import dataclass, field
from typing import Sequence

import numpy as np

from .objectives import (
    ComponentEOAObjective,
    ComponentRetardationObjective,
    CompositeObjective,
    Objective,
    PurityObjective,
    TargetAzimuthObjective,
    TargetEllipticityObjective,
    TargetStateObjective,
)


@dataclass(frozen=True)
class OptimizationTask:
    """
    Описание физической задачи поляризационной трансформации.

    Объект является неизменяемым (frozen), что предотвращает случайное
    искажение входных данных в процессе расчетов.

    Attributes
    ----------
    thicknesses_um : np.ndarray
        Список толщин волновых пластин в микрометрах.
    wavelengths_um : np.ndarray
        Массив длин волн для расчета (диапазон оптимизации).
    v_in_jones : np.ndarray
        Входной вектор Джонса (комплексный массив размера 2).
    target_azimuth_deg : float
        Целевой азимут выходной поляризации в градусах (0..180).
        (используется для базовых метрик и legacy-совместимости)
    target_ellipticity : float
        Целевая эллиптичность выходной поляризации (b/a) от -1 до 1.
    bandwidth_threshold: float
        Порог отклонения эллиптичности (на порядки меньше 1)
    """

    thicknesses_um: np.ndarray
    wavelengths_um: np.ndarray
    v_in_jones: np.ndarray
    target_azimuth_deg: float = 0.0
    target_ellipticity: float = 0.0
    target_az_dev: float = 2.0
    target_ell_dev: float = 0.05
    analysis_range: tuple[float, float] = (0.0, 0.0)
    bandwidth_threshold: float = 0.05
    dn_values: np.ndarray = field(default_factory=lambda: np.array([], dtype=np.float64))

    def __post_init__(self):
        if len(self.thicknesses_um) == 0:
            raise ValueError("Thicknesses array cannot be empty.")
        if np.any(np.array(self.thicknesses_um) <= 0):
            raise ValueError("All plate thicknesses must be strictly positive.")
        if len(self.wavelengths_um) == 0:
            raise ValueError("Wavelength array cannot be empty.")
        if np.any(np.array(self.wavelengths_um) <= 0):
            raise ValueError("Wavelengths must be strictly positive.")


@dataclass
class SolverConfig:
    """
    Конфигурация параметров для оптимизатора с поддержкой композитных целей.

    Attributes
    ----------
    objectives : Sequence[Objective]
        Список метрик функции потерь (целей оптимизации).
    use_flatness : bool
        Использовать ли штраф за спектральную неравномерность (дисперсию ошибки).
    use_robustness : bool
        Использовать ли расчет робастности в целевой функции (в текущей версии заглушка).
    flatness_weight : float
        Весовой коэффициент для штрафа спектральной неравномерности.
    robustness_weight : float
        Весовой коэффициент для штрафа за нестабильность.
    strategy_name : str
        Имя стратегии оптимизации (для логов).
    """

    objectives: Sequence[Objective] = field(default_factory=list)
    use_flatness: bool = False
    use_robustness: bool = False
    flatness_weight: float = 0.5
    robustness_weight: float = 0.5
    strategy_name: str = "custom"

    @classmethod
    def auto_pick(cls, task: OptimizationTask):
        """
        Интеллектуальный выбор стратегии на основе параметров задачи.
        """
        # Сценарий 1: Чистая круговая поляризация (|ell| > 0.98)
        # Азимут вырожден (физически не имеет смысла), фокусируемся на эллиптичности.
        if abs(task.target_ellipticity) > 0.98:
            return cls(
                strategy_name="auto_circular",
                objectives=[
                    TargetEllipticityObjective(
                        target_ellipticity=task.target_ellipticity,
                        target_ell_dev=task.target_ell_dev,
                        weight=1.0,
                    ),
                    PurityObjective(weight=0.1),
                ],
            )

        # Сценарий 2: Экстремально жесткий допуск на азимут при умеренном на эллиптичность.
        # Если пользователю важен угол с точностью до 0.1 градуса.
        if task.target_az_dev < 0.2 and task.target_ell_dev >= 0.05:
            return cls(
                strategy_name="auto_high_az_precision",
                objectives=[
                    TargetAzimuthObjective(
                        target_azimuth_deg=task.target_azimuth_deg,
                        target_az_dev=task.target_az_dev,
                        weight=1.0,
                    ),
                    TargetEllipticityObjective(
                        target_ellipticity=task.target_ellipticity,
                        target_ell_dev=task.target_ell_dev,
                        weight=0.2,  # Пониженный приоритет
                    ),
                    PurityObjective(weight=0.5),
                ],
            )

        # Сценарий 3: По умолчанию используем максимально точный адаптивный пресет
        cfg = cls.preset_accuracy(task)
        # Если вызван из auto_pick, меняем имя
        object.__setattr__(cfg, "strategy_name", "auto_accuracy")
        return cfg

    @classmethod
    def preset_accuracy(cls, task: OptimizationTask):
        """
        Пресет: Максимальное соответствие целевому состоянию поляризации.
        С использованием адаптивного взвешивания по допускам.
        """
        return cls(
            strategy_name="accuracy",
            objectives=[
                TargetStateObjective(
                    target_azimuth_deg=task.target_azimuth_deg,
                    target_ellipticity=task.target_ellipticity,
                    target_az_dev=task.target_az_dev,
                    target_ell_dev=task.target_ell_dev,
                    weight=1.0,
                ),
                PurityObjective(weight=0.01),
            ],
        )

    @classmethod
    def preset_stability(cls, task: OptimizationTask):
        """
        Пресет: Поиск решения с минимальным влиянием ротатора (физическая стабильность).
        Учитывает допуски для балансировки вклада параметров.
        """
        return cls(
            strategy_name="stability",
            objectives=[
                TargetEllipticityObjective(
                    target_ellipticity=task.target_ellipticity,
                    target_ell_dev=task.target_ell_dev,
                    weight=1.0,
                ),
                TargetAzimuthObjective(
                    target_azimuth_deg=task.target_azimuth_deg,
                    target_az_dev=task.target_az_dev,
                    weight=0.4,
                ),
                PurityObjective(weight=1.0),
            ],
        )

    @classmethod
    def preset_component_synthesis(cls, target_retardation_rad: float, target_eoa_deg: float):
        """
        Пресет: Синтез оптического компонента.

        Оптимизация для достижения заданной эффективной фазовой задержки
        и заданного угла эффективной оптической оси.

        Parameters
        ----------
        target_retardation_rad : float
            Целевая задержка фазы (в радианах).
        target_eoa_deg : float
            Целевой угол эффективной оптической оси (в градусах).

        Returns
        -------
        SolverConfig
            Конфигурация для синтеза компонента.
        """
        return cls(
            objectives=[
                ComponentRetardationObjective(
                    target_retardation_rad=target_retardation_rad, weight=1.0
                ),
                ComponentEOAObjective(target_eoa_deg=target_eoa_deg, weight=1.0),
                PurityObjective(weight=1.0),
            ]
        )

    def get_composite_objective(self) -> CompositeObjective:
        """
        Собирает все сконфигурированные цели в единый композитный объект.

        Returns
        -------
        CompositeObjective
            Композитная функция потерь, готовая для расчета через evaluate.
        """
        final_list = list(self.objectives)
        if self.use_flatness and self.objectives:
            from .objectives import SpectralFlatnessObjective

            # Применяем выравнивание к первой (основной) цели
            final_list.append(
                SpectralFlatnessObjective(self.objectives[0], weight=self.flatness_weight)
            )
        return CompositeObjective(objectives=final_list)
