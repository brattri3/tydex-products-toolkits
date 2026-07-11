from __future__ import annotations

import numpy as np

try:
    from numpy.typing import NDArray
except ImportError:
    NDArray = np.ndarray
from dataclasses import dataclass
from typing import Any, Final

from .analysis.metrics import (
    calculate_full_metrics,
    calculate_reachability_cloud,
    get_spectral_arrays,
)
from .analysis.statistics import calculate_bootstrap_uncertainty
from .config import AppConfig
from .logger import log_execution_time, logger
from .materials import WL_MAX, WL_MIN, get_birefringence
from .models import OptimizationTask, SolverConfig
from .solver import PolarizationSolver
from .stokes import create_jones_vector

# Константы для исключения "магических чисел"
MONO_WL_STEP: Final[float] = 1.0
MONO_POINTS: Final[int] = 11


@dataclass(frozen=True)
class EngineResult:
    """
    Атомарный результат вычислений физического движка.

    Attributes
    ----------
    angles : NDArray
        Массив найденных или заданных углов пластин (в градусах).
    task : OptimizationTask
        Объект задачи с физическими параметрами расчета.
    metrics : dict[str, float | NDArray]
        Словарь рассчитанных интегральных метрик (purity, error и др.).
    spec_data : dict[str, NDArray]
        Спектральные зависимости для визуализации.
    uncertainty : dict[str, Any] | None
        Данные о погрешностях (результат Bootstrap) или None.
    wl_plot : NDArray
        Сетка длин волн, использованная для построения графиков.
    solver_message : str
        Статус завершения оптимизатора.
    solver_metadata : dict[str, Any] | None
        Расширенные данные о процессе оптимизации.
    """

    angles: NDArray
    task: OptimizationTask
    metrics: dict[str, float | NDArray]
    spec_data: dict[str, NDArray]
    uncertainty: dict[str, Any] | None
    wl_plot: NDArray
    solver_message: str = "Success"
    solver_metadata: dict[str, Any] | None = None


class PolarizationEngine:
    """
    Вычислительное ядро системы поляризационного анализа.

    Реализует Stateless-архитектуру: методы не изменяют состояние объекта,
    что позволяет использовать движок в многопоточных средах и UI-циклах.
    """

    def __init__(self, config: AppConfig):
        """
        Инициализация вычислительного ядра.

        Parameters
        ----------
        config : AppConfig
            Централизованная конфигурация приложения.
        """
        self.config = config

    @staticmethod
    def _get_analysis_range(wl_start: float, wl_end: float, opt_mode: str) -> tuple[float, float]:
        """
        Определяет границы длин волн для физического анализа.

        Для монохроматического режима расширяет диапазон для корректного
        отображения окрестности рабочей точки.

        Parameters
        ----------
        wl_start : float
            Начальная длина волны.
        wl_end : float
            Конечная длина волны.
        opt_mode : str
            Режим оптимизации ('mono' или 'achromatic').

        Returns
        -------
        tuple[float, float]
            Расширенный (или оригинальный) диапазон (start, end).
        """
        if opt_mode == "mono":
            return max(WL_MIN, wl_start - MONO_WL_STEP), min(WL_MAX, wl_start + MONO_WL_STEP)
        return wl_start, wl_end

    def _create_base_task(
        self,
        wavelengths: NDArray,
        v_in: NDArray,
        target_az: float,
        target_ell: float,
        analysis_range: tuple[float, float],
        target_az_dev: float | None = None,
        target_ell_dev: float | None = None,
        thicknesses: list[float] | None = None,
    ) -> OptimizationTask:
        """
        Внутренняя фабрика для создания объектов OptimizationTask.
        Централизует логику сборки параметров задачи и пре-расчет материалов.

        Parameters
        ----------
        wavelengths : NDArray
            Сетка длин волн.
        v_in : NDArray
            Входной вектор Джонса.
        target_az : float
            Целевой азимут.
        target_ell : float
            Целевая эллиптичность.
        analysis_range : tuple[float, float]
            Границы диапазона длин волн (начало, конец).
        target_az_dev : float | None
            Допустимое отклонение азимута.
        target_ell_dev : float | None
            Допустимое отклонение эллиптичности.

        Returns
        -------
        OptimizationTask
            Собранный объект задачи оптимизации.
        """
        return OptimizationTask(
            thicknesses_um=np.array(
                thicknesses if thicknesses is not None else self.config.thicknesses_um,
                dtype=np.float64,
            ),
            wavelengths_um=wavelengths,
            v_in_jones=v_in,
            analysis_range=analysis_range,
            target_azimuth_deg=target_az,
            target_ellipticity=target_ell,
            target_az_dev=target_az_dev if target_az_dev is not None else self.config.target_az_dev,
            target_ell_dev=target_ell_dev
            if target_ell_dev is not None
            else self.config.target_ell_dev,
            bandwidth_threshold=target_ell_dev
            if target_ell_dev is not None
            else self.config.bandwidth_threshold,
            dn_values=get_birefringence(wavelengths),
        )

    def run_direct_task(
        self,
        angles_deg: NDArray,
        az_in: float,
        ell_in: float,
        wl_start: float,
        wl_end: float,
        target_az: float = 0.0,
        target_ell: float = 0.0,
        target_az_dev: float | None = None,
        target_ell_dev: float | None = None,
        opt_mode: str = "achromatic",
        with_bootstrap: bool = False,
        bootstrap_iters: int | None = None,
        angle_error: float | None = None,
        sparse_pts: int | None = None,
        plot_range: tuple[float, float, int] | None = None,
        thicknesses: list[float] | None = None,
    ) -> EngineResult:
        """
        Выполняет прямой расчёт характеристик системы при заданных углах.

        Parameters
        ----------
        angles_deg : NDArray
            Массив углов установки фазовых пластин в градусах.
        az_in : float
            Входной азимут в градусах.
        ell_in : float
            Входная эллиптичность.
        wl_start : float
            Начальная длина волны в мкм.
        wl_end : float
            Конечная длина волны в мкм.
        target_az : float, optional
            Целевой азимут в градусах (по умолчанию 0.0).
        target_ell : float, optional
            Целевая эллиптичность (по умолчанию 0.0).
        opt_mode : str, optional
            Режим оптимизации ('mono' или 'achromatic', по умолчанию 'achromatic').
        with_bootstrap : bool, optional
            Выполнять ли оценку неопределенностей (расчет Bootstrap).
        plot_range : tuple[float, float, int] | None, optional
            Спектральный диапазон для графиков (мин, макс, число точек).

        Returns
        -------
        EngineResult
            Объект с результатами прямого расчета.
        """
        working_thicknesses = thicknesses if thicknesses is not None else self.config.thicknesses_um
        if len(angles_deg) != len(working_thicknesses):
            raise ValueError(
                f"Mismatch: {len(angles_deg)} angles vs {len(working_thicknesses)} thickness plates."
            )
        # Физическое ограничение точности входных углов
        angles_deg = np.round(
            np.array(angles_deg, dtype=np.float64), decimals=self.config.angle_precision_decimals
        )

        logger.info(
            f"Direct Calculation: angles={angles_deg.tolist()}, wl={wl_start}-{wl_end}, mode={opt_mode}"
        )
        v_in = create_jones_vector(az_in, ell_in)
        analysis_range = self._get_analysis_range(wl_start, wl_end, opt_mode)

        n_pts = MONO_POINTS if opt_mode == "mono" else int(self.config.default_opt_wl_points)
        wavelengths = np.linspace(analysis_range[0], analysis_range[1], n_pts)

        task = self._create_base_task(
            wavelengths,
            v_in,
            target_az,
            target_ell,
            analysis_range,
            target_az_dev=target_az_dev,
            target_ell_dev=target_ell_dev,
            thicknesses=thicknesses,
        )
        return self._perform_analysis(
            task,
            angles_deg,
            with_bootstrap,
            bootstrap_iters=bootstrap_iters,
            angle_error=angle_error,
            sparse_pts=sparse_pts,
            plot_range=plot_range,
        )

    def run_inverse_task(
        self,
        target_az: float,
        target_ell: float,
        az_in: float,
        ell_in: float,
        wl_start: float,
        wl_end: float,
        target_az_dev: float | None = None,
        target_ell_dev: float | None = None,
        priority: str = "auto",
        opt_mode: str = "achromatic",
        with_bootstrap: bool = False,
        bootstrap_iters: int | None = None,
        angle_error: float | None = None,
        sparse_pts: int | None = None,
        weights: dict[str, float] | None = None,
        plot_range: tuple[float, float, int] | None = None,
        thicknesses: list[float] | None = None,
    ) -> EngineResult:
        """
        Решает обратную задачу: поиск оптимальных углов для достижения цели.

        Parameters
        ----------
        target_az : float
            Целевой азимут в градусах.
        target_ell : float
            Целевая эллиптичность.
        az_in : float
            Входной азимут в градусах.
        ell_in : float
            Входная эллиптичность.
        wl_start : float
            Начальная длина волны (мкм).
        wl_end : float
            Конечная длина волны (мкм).
        priority : str, optional
            Приоритет оптимизации ('accuracy', 'stability' или 'custom').
        opt_mode : str, optional
            Режим оптимизации ('mono' или 'achromatic').
        with_bootstrap : bool, optional
            Выполнять ли анализ стабильности решения (Bootstrap).
        weights : dict[str, float] | None, optional
            Кастомные веса для метрик целевой функции (используется если priority='custom').
        plot_range : tuple[float, float, int] | None, optional
            Диапазон для выходных данных графиков (мин, макс, точки).

        Returns
        -------
        EngineResult
            Объект с найденными углами и характеристиками.
        """
        v_in = create_jones_vector(az_in, ell_in)

        # 1. Подготовка сетки для оптимизатора
        solver_wls = (
            np.array([wl_start])
            if opt_mode == "mono"
            else np.linspace(wl_start, wl_end, int(self.config.default_opt_wl_points))
        )

        solver_task = self._create_base_task(
            solver_wls,
            v_in,
            target_az,
            target_ell,
            (wl_start, wl_end),
            target_az_dev=target_az_dev,
            target_ell_dev=target_ell_dev,
            thicknesses=thicknesses,
        )

        # 2. Оптимизация
        if priority == "auto":
            solver_cfg = SolverConfig.auto_pick(solver_task)
        elif priority == "accuracy":
            solver_cfg = SolverConfig.preset_accuracy(solver_task)
        elif priority == "stability":
            solver_cfg = SolverConfig.preset_stability(solver_task)
        else:
            # Custom или ручное управление: используем адаптивные веса, умноженные на пользовательские коэффициенты
            w = weights or {}
            from .objectives import (
                PurityObjective,
                TargetAzimuthObjective,
                TargetEllipticityObjective,
            )

            solver_cfg = SolverConfig(
                objectives=[
                    TargetEllipticityObjective(
                        target_ellipticity=target_ell,
                        target_ell_dev=solver_task.target_ell_dev,
                        weight=w.get("ell", 1.0),
                    ),
                    TargetAzimuthObjective(
                        target_azimuth_deg=target_az,
                        target_az_dev=solver_task.target_az_dev,
                        weight=w.get("az", 0.4),
                    ),
                    PurityObjective(weight=w.get("purity", 0.1)),
                ]
            )

        # Накладываем модификаторы, если они переданы
        if weights:
            if weights.get("flatness", 0) > 0:
                solver_cfg.use_flatness = True
                solver_cfg.flatness_weight = weights["flatness"]
            if weights.get("robustness", 0) > 0:
                solver_cfg.use_robustness = True
                solver_cfg.robustness_weight = weights["robustness"]

        solver = PolarizationSolver(solver_task, solver_cfg)
        angles, _, message, metadata = solver.solve(intent="transform")

        # 3. Анализ результата
        if metadata is None:
            metadata = {}

        metadata["strategy"] = getattr(solver_cfg, "strategy_name", "custom")
        # Извлекаем веса из целей для наглядности в логах
        metadata["applied_weights"] = {
            obj.__class__.__name__.replace("Objective", ""): float(obj.weight)
            for obj in solver_cfg.objectives
        }

        analysis_range = self._get_analysis_range(wl_start, wl_end, opt_mode)
        n_pts = MONO_POINTS if opt_mode == "mono" else len(solver_wls)
        analysis_wls = np.linspace(analysis_range[0], analysis_range[1], n_pts)

        analysis_task = self._create_base_task(
            analysis_wls,
            v_in,
            target_az,
            target_ell,
            analysis_range,
            target_az_dev=target_az_dev,
            target_ell_dev=target_ell_dev,
            thicknesses=thicknesses,
        )

        result = self._perform_analysis(
            analysis_task,
            angles,
            with_bootstrap,
            solver_metadata=metadata,
            plot_range=plot_range,
            bootstrap_iters=bootstrap_iters,
            angle_error=angle_error,
            sparse_pts=sparse_pts,
        )
        return result

    def calculate_reachability(
        self, az_in: float, ell_in: float, wavelength_um: float, n_samples: int = 2000
    ) -> NDArray:
        """
        Рассчитывает облако достижимых состояний для визуализации на сфере Пуанкаре.

        Parameters
        ----------
        az_in : float
            Входной азимут (в градусах).
        ell_in : float
            Входная эллиптичность.
        wavelength_um : float
            Рабочая длина волны (мкм).
        n_samples : int, optional
            Количество случайных симуляций Монте-Карло (по умолчанию 2000).

        Returns
        -------
        NDArray
            Стек достижимых параметров Стокса размерностью (n_samples, 3).
        """
        v_in = create_jones_vector(az_in, ell_in)
        # Создаем фиктивную задачу для параметров
        task = self._create_base_task(
            np.array([wavelength_um]), v_in, 0.0, 0.0, (wavelength_um, wavelength_um)
        )
        return calculate_reachability_cloud(task, n_samples=n_samples, wavelength_um=wavelength_um)

    @log_execution_time
    def _perform_analysis(
        self,
        task: OptimizationTask,
        angles: NDArray[np.float64],
        with_bootstrap: bool,
        solver_metadata: dict[str, Any] | None = None,
        plot_range: tuple[float, float, int] | None = None,
        bootstrap_iters: int | None = None,
        angle_error: float | None = None,
        sparse_pts: int | None = None,
    ) -> EngineResult:
        """
        Внутренний конвейер обработки данных: метрики -> спектры -> статистика.

        Parameters
        ----------
        task : OptimizationTask
            Объект параметров текущего расчета.
        angles : NDArray[np.float64]
            Массив углов фазовых пластин (в градусах).
        with_bootstrap : bool
            Требуется ли выполнять Bootstrap-оценку неопределенности.
        solver_metadata : dict[str, Any] | None, optional
            Метаданные, переданные от оптимизационного решателя.
        plot_range : tuple[float, float, int] | None, optional
            Параметры сетки для спектральных графиков (начало, конец, количество).

        Returns
        -------
        EngineResult
            Сводный результат расчета, содержащий метрики, спектры массива и статистику.
        """
        # 1. Сетка для графиков (берем из конфига либо из переданных параметров)
        if plot_range:
            wl_plot = np.linspace(plot_range[0], plot_range[1], plot_range[2])
        else:
            wl_plot = np.linspace(
                float(self.config.default_plot_wl_start),
                float(self.config.default_plot_wl_end),
                int(self.config.default_plot_wl_points),
            )

        # 2. Расчет основных метрик (по рабочей зоне 'task')
        metrics = calculate_full_metrics(angles, task)

        logger.info(
            f"Analysis Results - RMS Ell: {metrics.get('rms_ell'):.6f}, "
            f"Purity: {metrics.get('avg_purity'):.6f}, "
            f"Stability: {metrics.get('stability_index'):.6f}, "
            f"BW: {metrics.get('bandwidth_pct'):.1f}%"
        )

        # 3. Расчет спектров для графиков (по всей сетке 'wl_plot')
        # Создаем временную задачу для спектров, чтобы не менять основную
        spec_data = get_spectral_arrays(angles, task, wl_plot)

        # 3. Расчет неопределенности (Bootstrap) - теперь опционально и потенциально параллельно
        # 4. Параллельный расчет неопределенности (только если запрошено)
        uncertainty = None
        if with_bootstrap:
            # Вызов теперь задействует ProcessPoolExecutor внутри statistics.py
            uncertainty = calculate_bootstrap_uncertainty(
                angles_deg=angles,
                task=task,
                wl_grid=wl_plot,
                n_iterations=bootstrap_iters
                if bootstrap_iters is not None
                else int(self.config.bootstrap.n_iterations),
                angle_error=angle_error
                if angle_error is not None
                else float(self.config.bootstrap.angle_error_deg),
                n_sparse=sparse_pts
                if sparse_pts is not None
                else int(self.config.bootstrap.n_sparse_wavelengths),
            )

        return EngineResult(
            angles=angles,
            task=task,
            metrics=metrics,
            spec_data=spec_data,
            uncertainty=uncertainty,
            wl_plot=wl_plot,
            solver_message=solver_metadata.get("termination_why", "Success")
            if solver_metadata
            else "Success",
            solver_metadata=solver_metadata,
        )
