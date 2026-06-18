import numpy as np
import pytest
from backend.physics.solver import PolarizationSolver
from backend.physics.models import OptimizationTask, SolverConfig

def test_solver_basic():
    # Simple task: find 0 deg for a plate to keep horizontal polarization
    task = OptimizationTask(
        thicknesses_um=np.array([500.0]),
        wavelengths_um=np.array([200.0]),
        v_in_jones=np.array([1, 0], dtype=np.complex128),
        target_azimuth_deg=0.0,
        target_ellipticity=0.0,
        dn_values=np.array([0.01])
    )
    
    config = SolverConfig.preset_accuracy(task)
    solver = PolarizationSolver(task, config)
    
    best_angles, min_loss, message, _ = solver.solve(seed=42)
    
    assert message == "Success"
    # Loss should be very small
    assert min_loss < 1e-4

def test_solver_component_preset():
    task = OptimizationTask(
        thicknesses_um=np.array([1000.0]),
        wavelengths_um=np.array([200.0]),
        v_in_jones=np.array([1, 0], dtype=np.complex128),
        dn_values=np.array([0.01])
    )
    # Target: Zero retardation (identity)
    config = SolverConfig.preset_component_synthesis(
        target_retardation_rad=0.0,
        target_eoa_deg=0.0
    )
    
    solver = PolarizationSolver(task, config)
    best_angles, min_loss, message, _ = solver.solve(intent="component", seed=42)
    
    assert message == "Success"
    # Для одной пластины с фиксированной толщиной 1000мкм недостижим 0 рад, 
    # проверяем что найден глобальный минимум (остаточная фаза ~0.1)
    assert min_loss < 0.15
