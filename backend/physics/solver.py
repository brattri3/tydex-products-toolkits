from __future__ import annotations
import numpy as np
import time
from .logger import logger
try:
    from numpy.typing import NDArray
except ImportError:
    NDArray = np.ndarray
from scipy.optimize import differential_evolution
from .models import OptimizationTask, SolverConfig
from .objectives import loss_transformation, loss_component


class PolarizationSolver:
    """
    Класс для решения обратной задачи: поиска оптимальных углов установки пластин.

    Использует алгоритм дифференциальной эволюции для глобального поиска
    минимума функции потерь в многомерном пространстве углов.
    """

    def __init__(self, task: OptimizationTask, config: SolverConfig):
        """
        Инициализация решателя.

        Parameters
        ----------
        task : OptimizationTask
            Объект с физическими параметрами (толщины, входной вектор, цели).
        config : SolverConfig
            Настройки весов оптимизатора (приоритеты азимута, эллиптичности и т.д.).
        """
        self.task = task
        self.config = config

    def solve(self,
              intent: str = "transform",
              workers: int = -1,
              seed: int | None = 42) -> tuple[NDArray, float, str, dict]:
        """
        Запускает процесс глобальной оптимизации.

        Parameters
        ----------
        intent : str, optional
            Тип функции потерь ("transform" для целевой поляризации
            или "component" для анализа свойств системы). По умолчанию "transform".
        workers : int, optional
            Количество ядер для параллельного расчета. -1 использует все ядра. По умолчанию -1.
        seed : int | None, optional
            Зерно генератора случайных чисел для воспроизводимости. По умолчанию 42.

        Returns
        -------
        tuple[NDArray, float, str, dict]
            Кортеж со следующими значениями:
            - best_angles: Найденные углы в градусах (NDArray).
            - min_loss: Минимальное достигнутое значение функции потерь (float).
            - message: Статус завершения, 'Success' или описание ошибки (str).
            - metadata: Расширенные данные о процессе оптимизации (dict).
        """
        # Выбор целевой функции
        loss_func = loss_transformation if intent == "transform" else loss_component

        # Определение границ поиска (0-180 градусов для каждой пластины)
        bounds = [(0.0, 180.0)] * len(self.task.thicknesses_um)

        # Запуск дифференциальной эволюции
        start_time = time.perf_counter()
        
        # Адаптивные настройки для ускорения монохромата
        n_plates = len(self.task.thicknesses_um)
        is_mono = len(self.task.wavelengths_um) == 1
        
        # Для N пластин popsize=15 дает 15*N особей. 
        # Монохромату достаточно 10*N для гарантированного нахождения экстремума.
        pop_mult = 10 if is_mono else 15
        max_it = 250 if is_mono else 500
        
        obj_strings = [f"{o.__class__.__name__}(w={o.weight})" for o in self.config.objectives]
        logger.info(
            f"Starting optimization: intent={intent}, popsize={pop_mult}, "
            f"maxiter={max_it}, complexity={n_plates} plates\n"
            f"  [Objectives] {', '.join(obj_strings)}"
        )
        if self.config.use_flatness:
            logger.info(f"  [Penalty] SpectralFlatnessObjective(w={self.config.flatness_weight})")
        if getattr(self.config, 'use_robustness', False):
            logger.info(f"  [Penalty] RobustnessObjective(w={self.config.robustness_weight})")

        result = differential_evolution(
            loss_func,
            bounds=bounds,
            args=(self.task, self.config),
            popsize=pop_mult,
            mutation=(0.5, 1.0),
            recombination=0.7,
            tol=1e-2,
            atol=1e-4,
            maxiter=max_it,
            polish=True,
            workers=workers,
            seed=seed
        )

        duration = time.perf_counter() - start_time
        best_angles = np.array(result.x, dtype=np.float64)
        # Физическое ограничение точности
        best_angles = np.round(best_angles, decimals=self.config.angle_precision_decimals if hasattr(self.config, 'angle_precision_decimals') else 3)
        
        status = str(result.message if hasattr(result, 'message') else "Success")
        if status == "Optimization terminated successfully.":
            status = "Success" # Normalize common scipy message for cleaner UI
            
        # Вычисляем достигнутые параметры на центральной длине волны (или первой в списке)
        from .analysis.metrics import get_state_at_wavelength
        v_out_best = get_state_at_wavelength(best_angles, self.task, self.task.wavelengths_um[len(self.task.wavelengths_um)//2])
        from .stokes import jones_to_stokes, get_params_from_stokes
        achieved_az, achieved_ell = get_params_from_stokes(jones_to_stokes(v_out_best))
        
        # Предупреждение о физической недостижимости
        if result.fun > 0.05:
            logger.warning(
                f"Physical unreachability detected! Min Loss ({result.fun:.4f}) is suspiciously high.\n"
                f"Target (ell={self.task.target_ellipticity}, az={self.task.target_azimuth_deg}) "
                f"may not be achievable with {n_plates} material plates in this bandwidth.\n"
                f"Achieved on central wl: ell={achieved_ell:.3f}, az={achieved_az:.1f}°"
            )

        metadata = {
            "duration_s": float(duration),
            "iterations": int(result.nit),
            "nfev": int(result.nfev),
            "success": bool(result.success),
            "termination_why": status,
            "final_loss": float(result.fun),
            "achieved": {
                "az": float(achieved_az),
                "ell": float(achieved_ell)
            },
            "input_params": {
                "intent": intent,
                "target_az": float(self.task.target_azimuth_deg),
                "target_ell": float(self.task.target_ellipticity),
            }
        }

        logger.info(
            f"Optimization finished in {duration:.3f}s. "
            f"Status: {status}. Iterations: {result.nit}, Evaluations: {result.nfev}. "
            f"Min Loss: {result.fun:.6f}. Result Angles: {best_angles.tolist()}"
        )

        return (
            best_angles,
            float(result.fun),
            status,
            metadata
        )

    def update_config(self, new_config: SolverConfig) -> None:
        """
        Обновляет веса оптимизатора без пересоздания экземпляра солвера.
        
        Полезно при динамической смене приоритетов в UI.

        Parameters
        ----------
        new_config : SolverConfig
            Новый конфигурационный объект.
        """
        self.config = new_config