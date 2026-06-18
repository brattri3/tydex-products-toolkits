import pytest
import numpy as np
from backend.physics.analysis.statistics import (
    calculate_bootstrap_uncertainty,
    _bootstrap_worker
)
from backend.physics.models import OptimizationTask

def test_bootstrap_worker():
    noise = np.array([0.1, -0.1])
    angles = np.array([0.0, 45.0])
    thicknesses = np.array([1000.0, 1000.0])
    v_in = np.array([1.0, 0.0])
    sparse_wl = np.array([100.0, 200.0])
    dn_sparse = np.array([0.05, 0.05])
    
    res = _bootstrap_worker(
        noise, angles, thicknesses, v_in, sparse_wl, dn_sparse
    )
    
    assert res.shape == (4, 2)

def test_calculate_bootstrap_uncertainty():
    task = OptimizationTask(
        wavelengths_um=np.array([100.0, 150.0, 200.0]),
        thicknesses_um=np.array([1000.0]),
        v_in_jones=np.array([1.0, 0.0]),
        target_azimuth_deg=0.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(50.0, 250.0)
    )
    wl_grid = np.linspace(100, 200, 3)
    angles = np.array([0.0])
    bounds = calculate_bootstrap_uncertainty(
        angles, task, wl_grid, n_iterations=2, angle_error=0.1, n_sparse=3
    )
    
    assert "wl" in bounds
    assert "ellipticity" in bounds
    assert "azimuth" in bounds
    assert "retardation" in bounds
    assert "eoa" in bounds
    
    for key in ["ellipticity", "azimuth", "retardation", "eoa"]:
        assert "min" in bounds[key]
        assert "max" in bounds[key]
        assert len(bounds[key]["min"]) == 3
        
        # Max should be greater than or equal to min
        diff = np.array(bounds[key]["max"]) - np.array(bounds[key]["min"])
        assert np.all(diff >= -1e-6)
