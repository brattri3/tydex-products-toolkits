import numpy as np
import pytest

from polarization_engine.jones import get_jones_matrix
from polarization_engine.objectives import (
    ComponentEOAObjective,
    ComponentRetardationObjective,
    CompositeObjective,
    PurityObjective,
    TargetEllipticityObjective,
    TargetStateObjective,
)


def test_target_state_objective():
    # Target: Horizontal (0 deg, 0 ell)
    obj = TargetStateObjective(target_azimuth_deg=0.0, target_ellipticity=0.0, weight=1.0)

    # Identity matrix should yield Horizontal if input is Horizontal
    m_stack = np.array([np.eye(2, dtype=np.complex128)])
    v_in = np.array([1, 0], dtype=np.complex128)

    error = obj.evaluate(m_stack, v_in)
    assert pytest.approx(error[0]) == 0.0


def test_purity_objective():
    obj = PurityObjective(weight=1.0)
    # Pure retarder from Jones generator: m01 == m10
    m_pure = np.array([get_jones_matrix(np.pi / 2, np.pi / 4)])
    assert pytest.approx(obj.evaluate(m_pure, np.array([1, 0]))[0]) == 0.0

    # Non-pure (manual bad matrix): m01 != m10
    m_impure = np.array([[[1, 1], [-1, 1]]], dtype=np.complex128)
    assert obj.evaluate(m_impure, np.array([1, 0]))[0] > 0.0


def test_composite_objective():
    obj1 = TargetEllipticityObjective(target_ellipticity=0.5, weight=1.0)
    obj2 = PurityObjective(weight=2.0)
    composite = CompositeObjective([obj1, obj2])

    m_stack = np.array([np.eye(2, dtype=np.complex128)])
    v_in = np.array([1, 0], dtype=np.complex128)

    # Identity -> ell=0. Ell error = (0 - 0.5)^2 = 0.25
    # Identity -> purity=0.
    # Total = 1*0.25 + 2*0 = 0.25
    error = composite.evaluate(m_stack, v_in)
    assert pytest.approx(error[0]) == 0.25


def test_spectral_flatness_objective():
    from polarization_engine.objectives import SpectralFlatnessObjective, TargetEllipticityObjective

    # Base objective: ell error
    base = TargetEllipticityObjective(target_ellipticity=0.0)
    flat = SpectralFlatnessObjective(base, weight=1.0)

    # Simulation: 2 wavelengths.
    # WL 1: ell=0 (error=0)
    # WL 2: ell=0.1 (error=0.01)
    # Variance of [0, 0.01] is ((0-0.005)^2 + (0.01-0.005)^2)/2 = 0.000025

    m_stack = np.array(
        [
            np.eye(2, dtype=np.complex128),  # ell=0
            get_jones_matrix(np.pi / 10, np.pi / 4),  # retarder that gives some ell != 0
        ]
    )
    v_in = np.array([1, 0], dtype=np.complex128)

    _err_base = base.evaluate(m_stack, v_in)  # [0, small_val]
    err_flat = flat.evaluate(m_stack, v_in)

    # Flatness objective returns the same variance for all points in stack
    assert len(err_flat) == 2
    assert err_flat[0] == err_flat[1]
    assert err_flat[0] > 0.0  # Non-zero variance


def test_component_objectives():
    # Generate a proper QWP at 0 deg
    m_qwp = np.array([get_jones_matrix(np.pi / 2, 0.0)])

    obj_ret = ComponentRetardationObjective(target_retardation_rad=np.pi / 2)
    assert pytest.approx(obj_ret.evaluate(m_qwp, None)[0]) == 0.0

    obj_eoa = ComponentEOAObjective(target_eoa_deg=0.0)
    assert pytest.approx(obj_eoa.evaluate(m_qwp, None)[0]) == 0.0
