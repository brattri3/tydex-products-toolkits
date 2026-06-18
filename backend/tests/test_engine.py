import numpy as np
import pytest
from backend.physics.engine import PolarizationEngine, EngineResult
from backend.physics.config import AppConfig

def test_engine_init(app_config):
    engine = PolarizationEngine(app_config)
    assert engine.config == app_config

def test_engine_analysis_range(app_config):
    engine = PolarizationEngine(app_config)
    # Achromatic mode: same as input
    start, end = engine._get_analysis_range(160.0, 170.0, 'achromatic')
    assert start == 160.0
    assert end == 170.0
    
    # Mono mode: +/- 1.0 um (if within bounds)
    start_m, end_m = engine._get_analysis_range(200.0, 200.0, 'mono')
    assert start_m == 199.0
    assert end_m == 201.0

def test_run_direct_task(app_config):
    engine = PolarizationEngine(app_config)
    angles = np.array([0.0, 45.0])
    
    result = engine.run_direct_task(
        angles_deg=angles,
        az_in=0.0,
        ell_in=0.0,
        wl_start=160.0,
        wl_end=170.0,
        opt_mode="achromatic"
    )
    
    assert isinstance(result, EngineResult)
    assert len(result.angles) == 2
    assert "avg_purity" in result.metrics
    assert "azimuth" in result.spec_data
    assert "ellipticity" in result.spec_data
    assert len(result.wl_plot) == int(app_config.default_plot_wl_points)
