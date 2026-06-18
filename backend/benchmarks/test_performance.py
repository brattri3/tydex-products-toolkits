import pytest
import numpy as np
from backend.physics.engine import PolarizationEngine
from backend.physics.config import AppConfig

@pytest.fixture
def engine():
    config = AppConfig()
    # Фиксируем параметры для воспроизводимости бенчмарков
    config.default_opt_wl_points = 15
    config.default_plot_wl_points = 250
    return PolarizationEngine(config)

def test_direct_task_performance(benchmark, engine):
    """Бенчмарк прямой задачи: расчет спектров и метрик."""
    angles = np.array([10.0, 45.0, 80.0])
    
    benchmark(
        engine.run_direct_task,
        angles_deg=angles,
        az_in=0.0,
        ell_in=0.0,
        wl_start=160.0,
        wl_end=170.0,
        opt_mode="achromatic"
    )

def test_inverse_task_performance(benchmark, engine):
    """Бенчмарк обратной задачи: поиск оптимальных углов."""
    # Ограничиваем количество итераций для бенчмарка, чтобы он не шел вечно,
    # но давал представление о скорости одного прогона оптимизатора.
    engine.config.solver.popsize = 10
    engine.config.solver.tol = 0.01

    benchmark(
        engine.run_inverse_task,
        target_az=45.0,
        target_ell=0.0,
        az_in=0.0,
        ell_in=0.0,
        wl_start=160.0,
        wl_end=170.0,
        priority="accuracy",
        opt_mode="achromatic"
    )

def test_bootstrap_performance(benchmark, engine):
    """Бенчмарк статистического анализа (Bootstrap)."""
    angles = np.array([15.0, 30.0, 60.0])
    engine.config.bootstrap.n_iterations = 50
    
    benchmark(
        engine.run_direct_task,
        angles_deg=angles,
        az_in=0.0,
        ell_in=0.0,
        wl_start=160.0,
        wl_end=170.0,
        with_bootstrap=True
    )

def test_reachability_performance(benchmark, engine):
    """Бенчмарк генерации облака достижимых состояний."""
    benchmark(
        engine.calculate_reachability,
        az_in=0.0,
        ell_in=0.0,
        wavelength_um=165.0,
        n_samples=1000
    )
