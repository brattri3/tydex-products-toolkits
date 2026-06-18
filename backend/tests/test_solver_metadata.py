import numpy as np
import pytest
from backend.physics.engine import PolarizationEngine
from backend.physics.config import AppConfig

def test_inverse_task_returns_solver_metadata():
    """
    Верификация того, что обратная задача (оптимизация) возвращает 
    расширенные мета-данные о процессе поиска.
    """
    config = AppConfig.load_from_file()
    engine = PolarizationEngine(config)
    
    # Запускаем обратную задачу
    res = engine.run_inverse_task(
        target_az=45.0,
        target_ell=0.0,
        az_in=0.0,
        ell_in=0.0,
        wl_start=170.0,
        wl_end=190.0,
        priority="accuracy",
        opt_mode="achromatic",
        with_bootstrap=False
    )
    
    # Проверяем наличие мета-данных
    assert res.solver_metadata is not None
    assert "duration_s" in res.solver_metadata
    assert "iterations" in res.solver_metadata
    assert "nfev" in res.solver_metadata
    assert "final_loss" in res.solver_metadata
    assert res.solver_metadata["iterations"] > 0
    assert res.solver_metadata["nfev"] > 0
    
    # Проверяем корректность типов
    assert isinstance(res.solver_metadata["duration_s"], float)
    assert isinstance(res.solver_metadata["iterations"], int)
    
def test_direct_task_has_no_solver_metadata():
    """
    Прямая задача не использует солвер, поэтому мета-данные должны быть None.
    """
    config = AppConfig.load_from_file()
    engine = PolarizationEngine(config)
    
    res = engine.run_direct_task(
        angles_deg=np.array([15.0, 15.0, 15.0]),
        az_in=0.0,
        ell_in=0.0,
        wl_start=170.0,
        wl_end=190.0
    )
    
    assert res.solver_metadata is None
