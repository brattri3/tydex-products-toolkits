import numpy as np
import pytest
from polarization_engine.analysis.metrics import (
    calculate_full_metrics,
    calculate_reachability_cloud,
    get_spectral_arrays,
    get_state_at_wavelength,
)
from polarization_engine.models import OptimizationTask
from polarization_engine.mueller import (
    calculate_diattenuation,
    jones_to_mueller,
)


def test_calculate_full_metrics():
    # Setup a dummy task
    task = OptimizationTask(
        wavelengths_um=np.array([100.0, 200.0, 300.0]),
        thicknesses_um=np.array([1000.0, 1000.0]),
        dn_values=np.array([0.05, 0.05, 0.05]),
        v_in_jones=np.array([1.0, 0.0]),
        target_azimuth_deg=90.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(50.0, 400.0),
    )

    # Angles for half-wave plate / quarter-wave plate logic etc
    angles = np.array([45.0, 0.0])  # Just some physical values

    metrics = calculate_full_metrics(angles, task)

    assert "rms_ell" in metrics
    assert "rms_az" in metrics
    assert "avg_az_err_deg" in metrics
    assert "avg_purity" in metrics
    assert "bandwidth_ell" in metrics
    assert "bandwidth_az" in metrics
    assert "bandwidth_pct" in metrics
    assert "stability_index" in metrics
    assert "condition_number" in metrics
    assert "diattenuation" in metrics

    assert metrics["bandwidth_ell"] >= 0.0

    # For lossless waveplate stacks (unitary Jones matrices):
    # Condition number should be 1.0 (singular values sigma1 = sigma2 = 1.0)
    assert metrics["condition_number"] == pytest.approx(1.0, abs=1e-6)
    # Diattenuation should be 0.0 (no polarization-dependent loss)
    assert metrics["diattenuation"] == pytest.approx(0.0, abs=1e-6)


def test_calculate_metrics_physics_corner_cases():
    """Verify condition number and diattenuation formulas on analytical optical elements."""
    # 1. Retarder / Unitary Matrix (sigma1 = sigma2 = 1.0)
    j_ret = np.array(
        [[np.exp(1j * np.pi / 4), 0.0], [0.0, np.exp(-1j * np.pi / 4)]], dtype=np.complex128
    )
    cond_ret = np.linalg.cond(j_ret)
    diatt_ret = calculate_diattenuation(jones_to_mueller(j_ret))
    assert cond_ret == pytest.approx(1.0, abs=1e-12)
    assert diatt_ret == pytest.approx(0.0, abs=1e-12)

    # 2. Ideal Polarizer (sigma1 = 1.0, sigma2 = 0.0) -> cond = inf, diatt = 1.0
    j_pol = np.array([[1.0, 0.0], [0.0, 0.0]], dtype=np.complex128)
    cond_pol = np.linalg.cond(j_pol)
    diatt_pol = calculate_diattenuation(jones_to_mueller(j_pol))
    assert np.isinf(cond_pol) or cond_pol > 1e14
    assert diatt_pol == pytest.approx(1.0, abs=1e-12)

    # 3. Partial Polarizer with known Tp=0.9, Ts=0.1
    # Amplitude transmittances = sqrt(0.9), sqrt(0.1)
    j_partial = np.diag([np.sqrt(0.9), np.sqrt(0.1)]).astype(np.complex128)
    cond_partial = np.linalg.cond(j_partial)
    expected_cond = np.sqrt(0.9) / np.sqrt(0.1)  # 3.0
    diatt_partial = calculate_diattenuation(jones_to_mueller(j_partial))
    expected_diatt = (0.9 - 0.1) / (0.9 + 0.1)  # 0.8
    assert cond_partial == pytest.approx(expected_cond, abs=1e-12)
    assert diatt_partial == pytest.approx(expected_diatt, abs=1e-12)


def test_calculate_reachability_cloud():
    task = OptimizationTask(
        wavelengths_um=np.array([100.0]),
        thicknesses_um=np.array([1000.0, 1000.0]),
        dn_values=np.array([0.05]),
        v_in_jones=np.array([1.0, 0.0]),
        target_azimuth_deg=0.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(50.0, 150.0),
    )

    # generate cloud
    stokes_cloud = calculate_reachability_cloud(task, n_samples=10, wavelength_um=100.0)

    assert stokes_cloud.shape == (10, 3)
    # verify normalization of Stokes parameters
    s0_squared = np.sum(stokes_cloud**2, axis=1)
    np.testing.assert_allclose(s0_squared, 1.0, atol=1e-5)


def test_get_spectral_arrays():
    wl_grid = np.linspace(100.0, 200.0, 10)
    task = OptimizationTask(
        wavelengths_um=wl_grid,
        thicknesses_um=np.array([500.0]),
        v_in_jones=np.array([1.0, 0.0]),
        target_azimuth_deg=0.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(100.0, 200.0),
    )

    angles = np.array([30.0])
    res = get_spectral_arrays(angles, task, wl_grid)

    assert "stokes" in res
    assert "ellipticity" in res
    assert "azimuth" in res
    assert "poincare_path" in res
    assert "transmission" in res
    assert "retardation" in res
    assert "eoa" in res
    assert "condition_number" in res
    assert "diattenuation" in res

    assert len(res["stokes"]) == 10
    assert len(res["transmission"]) == 10
    assert len(res["condition_number"]) == 10
    assert len(res["diattenuation"]) == 10

    # Lossless waveplates: condition_number is 1.0 and diattenuation is 0.0 across all wavelengths
    np.testing.assert_allclose(res["condition_number"], 1.0, atol=1e-6)
    np.testing.assert_allclose(res["diattenuation"], 0.0, atol=1e-6)


def test_get_state_at_wavelength():
    task = OptimizationTask(
        wavelengths_um=np.array([100.0]),
        thicknesses_um=np.array([500.0]),
        v_in_jones=np.array([1.0, 0.0]),
        target_azimuth_deg=0.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(50.0, 150.0),
    )

    angles = np.array([45.0])  # 45 degrees
    v_out = get_state_at_wavelength(angles, task, wl=100.0)

    assert v_out.shape == (2,)
    # Input is horizontal [1, 0]. Output is complex.
    # Energy is conserved.
    energy = np.abs(v_out[0]) ** 2 + np.abs(v_out[1]) ** 2
    np.testing.assert_allclose(energy, 1.0, atol=1e-5)
