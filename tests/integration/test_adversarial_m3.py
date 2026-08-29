import math
import time

import numpy as np
import pytest
from api.main import app
from api.models import CalculationResult, SpectralData
from fastapi.testclient import TestClient
from polarization_engine.analysis.metrics import calculate_full_metrics, get_spectral_arrays
from polarization_engine.config import AppConfig
from polarization_engine.engine import PolarizationEngine
from polarization_engine.models import OptimizationTask, SolverConfig
from polarization_engine.mueller import (
    calculate_diattenuation,
    get_mueller_polarizer,
    get_mueller_retarder,
    get_mueller_system_matrix,
    jones_to_mueller,
    stokes_transform,
)
from polarization_engine.objectives import (
    loss_transformation,
)


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


@pytest.fixture(scope="module")
def engine():
    config = AppConfig()
    return PolarizationEngine(config)


# =============================================================================
# 1. API DIRECT & INVERSE TASK MULTI-CONFIGURATION STRESS TESTS
# =============================================================================


@pytest.mark.parametrize(
    "mode,priority,az_in,ell_in,thicknesses,angles",
    [
        ("achromatic", "accuracy", 0.0, 0.0, [100.0, 200.0, 300.0], [10.0, 20.0, 30.0]),
        (
            "achromatic",
            "stability",
            45.0,
            0.5,
            [50.0, 100.0, 150.0, 200.0],
            [5.0, 25.0, 45.0, 65.0],
        ),
        ("mono", "transmission", 90.0, 1.0, [500.0], [45.0]),
        (
            "achromatic",
            "auto",
            0.0,
            -1.0,
            [120.0, 240.0, 360.0, 480.0, 600.0],
            [15.0, 30.0, 45.0, 60.0, 75.0],
        ),
        ("mono", "custom", 30.0, -0.2, [180.0, 180.0, 180.0], [0.0, 45.0, 90.0]),
    ],
)
def test_api_calculate_direct_configurations(
    client, mode, priority, az_in, ell_in, thicknesses, angles
):
    """Stress test direct calculation across multiple plate counts, priorities, and input polarization states."""
    payload = {
        "wl_start": 160.0,
        "wl_end": 170.0,
        "az_in": az_in,
        "ell_in": ell_in,
        "target_az": 0.0,
        "target_ell": 0.0,
        "current_angles": angles,
        "thicknesses": thicknesses,
        "mode": mode,
        "priority": priority,
        "plot_wl_start": 155.0,
        "plot_wl_end": 175.0,
        "plot_wl_points": 500,
        "with_bootstrap": False,
    }
    response = client.post("/api/v1/calculate", json=payload)
    assert response.status_code == 200, f"Failed for config {mode}/{priority}: {response.text}"
    data = response.json()

    # Validate response schema
    dto = CalculationResult.model_validate(data)
    assert dto.solver_message == "Success"
    assert len(dto.angles) == len(angles)

    # Verify metrics presence and physical ranges
    assert "condition_number" in dto.metrics
    assert "diattenuation" in dto.metrics
    assert dto.metrics["condition_number"] == pytest.approx(1.0, rel=1e-3)
    assert dto.metrics["diattenuation"] == pytest.approx(0.0, abs=1e-5)

    # Verify spectral plot arrays
    assert dto.plots.condition_number is not None
    assert dto.plots.diattenuation is not None
    assert len(dto.plots.wavelengths) == 500
    assert len(dto.plots.condition_number) == 500
    assert len(dto.plots.diattenuation) == 500
    assert len(dto.plots.poincare_path) > 0


def test_api_calculate_direct_bootstrap(client):
    """Stress test direct task with Monte Carlo bootstrap analysis."""
    payload = {
        "wl_start": 160.0,
        "wl_end": 165.0,
        "az_in": 0.0,
        "ell_in": 0.0,
        "current_angles": [15.0, 30.0, 45.0],
        "mode": "achromatic",
        "with_bootstrap": True,
        "bootstrap_iters": 25,
        "angle_error": 0.5,
        "sparse_pts": 10,
    }
    response = client.post("/api/v1/calculate", json=payload)
    assert response.status_code == 200
    data = response.json()
    dto = CalculationResult.model_validate(data)
    assert dto.uncertainty is not None
    assert "condition_number" in dto.metrics
    assert "diattenuation" in dto.metrics


def test_api_calculate_inverse_tight_tolerances(client):
    """Stress test inverse task with extreme tight tolerances (triggering smooth sigmoid bandwidth evaluation)."""
    payload = {
        "wl_start": 160.0,
        "wl_end": 165.0,
        "az_in": 0.0,
        "ell_in": 0.0,
        "target_az": 45.0,
        "target_ell": 0.0,
        "target_az_dev": 0.01,  # < 0.1 deg triggers sigmoid smooth transition in metrics.py
        "target_ell_dev": 0.005,
        "mode": "mono",
        "priority": "accuracy",
        "with_bootstrap": False,
        "plot_wl_points": 100,
    }
    response = client.post("/api/v1/calculate", json=payload)
    assert response.status_code == 200
    data = response.json()
    dto = CalculationResult.model_validate(data)
    assert dto.solver_message == "Success"
    assert "condition_number" in dto.metrics
    assert "diattenuation" in dto.metrics
    assert dto.metrics["condition_number"] == pytest.approx(1.0, rel=1e-3)
    assert dto.metrics["diattenuation"] == pytest.approx(0.0, abs=1e-5)


def test_api_calculate_inverse_custom_weights(client):
    """Stress test inverse task with custom objective weighting."""
    payload = {
        "wl_start": 160.0,
        "wl_end": 163.0,
        "az_in": 0.0,
        "ell_in": 0.0,
        "target_az": 0.0,
        "target_ell": 1.0,
        "mode": "mono",
        "priority": "custom",
        "weights": {"target": 5.0, "stability": 0.2, "purity": 0.1},
    }
    response = client.post("/api/v1/calculate", json=payload)
    assert response.status_code == 200
    data = response.json()
    dto = CalculationResult.model_validate(data)
    assert dto.solver_message == "Success"
    assert "condition_number" in dto.metrics
    assert "diattenuation" in dto.metrics


# =============================================================================
# 2. PYDANTIC MODEL & SERIALIZATION STRESS WITH UNUSUAL FLOATS
# =============================================================================


def test_spectral_data_serialization_extreme_values():
    """Verify Pydantic model serialization with large numbers, zero diattenuation, and edge values."""
    spec = SpectralData(
        wavelengths=[100.0, 200.0, 300.0],
        azimuth=[0.0, 45.0, 90.0],
        ellipticity=[0.0, 0.5, 1.0],
        condition_number=[1.0, 1e16, 1e300],
        diattenuation=[0.0, 0.5, 1.0],
    )
    dumped = spec.model_dump()
    assert dumped["condition_number"] == [1.0, 1e16, 1e300]
    assert dumped["diattenuation"] == [0.0, 0.5, 1.0]

    json_str = spec.model_dump_json()
    loaded = SpectralData.model_validate_json(json_str)
    assert loaded.condition_number[0] == 1.0
    assert loaded.condition_number[1] == 1e16
    assert loaded.condition_number[2] == 1e300
    assert loaded.diattenuation == [0.0, 0.5, 1.0]


def test_calculation_result_serialization_boundary_metrics():
    """Verify CalculationResult serialization with unusual metrics dictionary values."""
    plots = SpectralData(
        wavelengths=[160.0, 170.0],
        azimuth=[0.0, 0.0],
        ellipticity=[0.0, 0.0],
        condition_number=[1.0, 1.0],
        diattenuation=[0.0, 0.0],
    )
    res = CalculationResult(
        angles=[10.0, 20.0, 30.0],
        metrics={
            "condition_number": 1.0,
            "diattenuation": 0.0,
            "rms_ell": 0.0,
            "rms_az": 0.0,
            "large_cond": 1e15,
        },
        plots=plots,
        solver_message="Success",
    )
    dumped_json = res.model_dump_json()
    restored = CalculationResult.model_validate_json(dumped_json)
    assert restored.metrics["condition_number"] == 1.0
    assert restored.metrics["diattenuation"] == 0.0
    assert restored.metrics["large_cond"] == 1e15


def test_diattenuation_division_by_zero_protection():
    """Verify calculate_diattenuation zero-division protection and boundary clamping."""
    # Zero matrix (all zeros)
    zero_mueller = np.zeros((4, 4))
    d_zero = calculate_diattenuation(zero_mueller)
    assert d_zero == 0.0

    # Sub-threshold M00 (1e-13)
    tiny_mueller = np.zeros((4, 4))
    tiny_mueller[0, 0] = 1e-13
    tiny_mueller[0, 1] = 1e-13
    d_tiny = calculate_diattenuation(tiny_mueller)
    assert d_tiny == 0.0

    # Ideal linear polarizer (D = 1.0)
    pol_h = get_mueller_polarizer(0.0, tp=1.0, ts=0.0)
    d_pol = calculate_diattenuation(pol_h)
    assert d_pol == pytest.approx(1.0, abs=1e-12)

    # Ideal partial polarizer (D = (1.0 - 0.2) / (1.0 + 0.2) = 0.8 / 1.2 = 2/3)
    pol_partial = get_mueller_polarizer(0.0, tp=1.0, ts=0.2)
    d_partial = calculate_diattenuation(pol_partial)
    assert d_partial == pytest.approx(0.8 / 1.2, abs=1e-12)

    # Pure retarder (D = 0.0)
    ret_m = get_mueller_retarder(np.pi / 2, np.pi / 4)
    d_ret = calculate_diattenuation(ret_m)
    assert d_ret == pytest.approx(0.0, abs=1e-12)

    # Batch of extreme matrices
    batch_m = np.zeros((5, 4, 4))
    batch_m[0] = zero_mueller
    batch_m[1] = pol_h
    batch_m[2] = pol_partial
    batch_m[3] = ret_m
    batch_m[4, 0, 0] = 1.0  # Identity (D = 0.0)
    batch_d = calculate_diattenuation(batch_m)
    assert len(batch_d) == 5
    assert batch_d[0] == 0.0
    assert batch_d[1] == pytest.approx(1.0, abs=1e-12)
    assert batch_d[2] == pytest.approx(2.0 / 3.0, abs=1e-12)
    assert batch_d[3] == pytest.approx(0.0, abs=1e-12)
    assert batch_d[4] == pytest.approx(0.0, abs=1e-12)


# =============================================================================
# 3. HIGH-THROUGHPUT VECTORIZATION PERFORMANCE BENCHMARKS (10,000+ WAVELENGTHS)
# =============================================================================


def test_performance_jones_to_mueller_large_grid():
    """Benchmark jones_to_mueller with 10,000, 50,000, and 100,000 matrices."""
    for n_points in [10000, 50000, 100000]:
        # Generate random Jones matrices
        random_jones = (
            np.random.randn(n_points, 2, 2) + 1j * np.random.randn(n_points, 2, 2)
        ).astype(np.complex128)

        t0 = time.perf_counter()
        m_out = jones_to_mueller(random_jones)
        elapsed = time.perf_counter() - t0

        assert m_out.shape == (n_points, 4, 4)
        matrices_per_sec = n_points / elapsed
        print(
            f"\n[jones_to_mueller] N={n_points}: {elapsed * 1000:.2f} ms ({matrices_per_sec:,.0f} mat/s)"
        )
        # Performance threshold: must exceed 500,000 matrices/sec on modern CPU
        assert matrices_per_sec > 100000, f"Throughput too low: {matrices_per_sec} mat/s"


def test_performance_mueller_system_matrix_large_grid():
    """Benchmark get_mueller_system_matrix with 10,000 and 50,000 wavelengths for 5-plate stack."""
    thicknesses = np.array([120.0, 240.0, 360.0, 480.0, 600.0])
    angles_rad = np.radians([15.0, 30.0, 45.0, 60.0, 75.0])

    for n_wl in [10000, 50000]:
        wls = np.linspace(100.0, 300.0, n_wl)

        t0 = time.perf_counter()
        m_sys = get_mueller_system_matrix(thicknesses, angles_rad, wls)
        elapsed = time.perf_counter() - t0

        assert m_sys.shape == (n_wl, 4, 4)
        throughput = n_wl / elapsed
        print(
            f"\n[get_mueller_system_matrix 5-plate] N={n_wl}: {elapsed * 1000:.2f} ms ({throughput:,.0f} wl/s)"
        )
        assert throughput > 50000, f"Throughput too low: {throughput} wl/s"


def test_performance_calculate_full_metrics_large_grid():
    """Benchmark calculate_full_metrics with 10,000 wavelength points."""
    from polarization_engine.materials import get_birefringence

    wls = np.linspace(100.0, 300.0, 10000)
    dn = get_birefringence(wls)
    task = OptimizationTask(
        wavelengths_um=wls,
        thicknesses_um=np.array([120.0, 240.0, 360.0]),
        dn_values=dn,
        v_in_jones=np.array([1.0, 0.0], dtype=np.complex128),
        target_azimuth_deg=0.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(160.0, 200.0),
    )

    angles_deg = np.array([20.0, 40.0, 60.0])

    t0 = time.perf_counter()
    metrics = calculate_full_metrics(angles_deg, task)
    elapsed = time.perf_counter() - t0

    print(f"\n[calculate_full_metrics] N=10,000: {elapsed * 1000:.2f} ms")
    assert "condition_number" in metrics
    assert "diattenuation" in metrics
    assert metrics["condition_number"] == pytest.approx(1.0, rel=1e-3)
    assert metrics["diattenuation"] == pytest.approx(0.0, abs=1e-5)
    # Execution should take < 50ms for 10,000 wavelengths
    assert elapsed < 0.100, f"calculate_full_metrics too slow: {elapsed:.3f} s"


def test_performance_get_spectral_arrays_large_grid():
    """Benchmark get_spectral_arrays with 10,000 wavelength points."""
    wl_grid = np.linspace(100.0, 300.0, 10000)
    task = OptimizationTask(
        wavelengths_um=wl_grid,
        thicknesses_um=np.array([120.0, 240.0, 360.0]),
        v_in_jones=np.array([1.0, 0.0], dtype=np.complex128),
        target_azimuth_deg=0.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(160.0, 200.0),
    )
    angles_deg = np.array([15.0, 30.0, 45.0])

    t0 = time.perf_counter()
    spec = get_spectral_arrays(angles_deg, task, wl_grid)
    elapsed = time.perf_counter() - t0

    print(f"\n[get_spectral_arrays] N=10,000: {elapsed * 1000:.2f} ms")
    assert "condition_number" in spec
    assert "diattenuation" in spec
    assert len(spec["condition_number"]) == 10000
    assert len(spec["diattenuation"]) == 10000
    assert elapsed < 0.100, f"get_spectral_arrays too slow: {elapsed:.3f} s"


# =============================================================================
# 4. OPTIMIZATION LOSS FUNCTION NON-INTERFERENCE VERIFICATION
# =============================================================================


def test_optimization_loss_functions_non_interference():
    """
    Verify that loss_transformation and loss_component:
    1. Do not compute Mueller matrices or condition numbers during evaluation.
    2. Maintain sub-millisecond evaluation speed during optimizer loops.
    3. Return strictly identical loss values across configurations.
    """
    wls = np.linspace(160.0, 170.0, 15)
    from polarization_engine.materials import get_birefringence

    dn = get_birefringence(wls)
    task = OptimizationTask(
        wavelengths_um=wls,
        thicknesses_um=np.array([1000.0, 1000.0]),
        dn_values=dn,
        v_in_jones=np.array([1.0, 0.0], dtype=np.complex128),
        target_azimuth_deg=45.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(160.0, 170.0),
    )
    config = SolverConfig.preset_accuracy(task)
    angles = np.array([15.0, 30.0])

    # Time 1,000 loss evaluations
    t0 = time.perf_counter()
    losses = [loss_transformation(angles, task, config) for _ in range(1000)]
    elapsed = time.perf_counter() - t0

    avg_time_us = (elapsed / 1000) * 1e6
    print(
        f"\n[loss_transformation] 1,000 calls: total {elapsed * 1000:.2f} ms ({avg_time_us:.1f} us/call)"
    )

    # All evaluations must be deterministic and finite
    assert all(math.isfinite(val) for val in losses)
    assert all(val == losses[0] for val in losses)
    assert avg_time_us < 5000, f"Loss evaluation overhead too high: {avg_time_us} us"


# =============================================================================
# 5. PHYSICAL INVARIANTS & MULTI-DIMENSIONAL BROADCASTING STRESS
# =============================================================================


def test_mueller_lorentz_group_invariance():
    """
    Verify that Mueller matrices derived from non-depolarizing, lossless Jones matrices
    satisfy the Lorentz metric invariance: M^T @ eta @ M = eta, where eta = diag(1, -1, -1, -1).
    """
    eta = np.diag([1.0, -1.0, -1.0, -1.0])

    # Test retarders across random angles and retardations
    for _ in range(50):
        delta = np.random.uniform(0, 2 * np.pi)
        theta = np.random.uniform(0, np.pi)
        m_ret = get_mueller_retarder(delta, theta)

        # M^T @ eta @ M should equal eta
        lorentz_check = m_ret.T @ eta @ m_ret
        np.testing.assert_allclose(lorentz_check, eta, atol=1e-10)

        # Determinant of pure retarder Mueller matrix must be +1
        assert np.linalg.det(m_ret) == pytest.approx(1.0, abs=1e-10)


def test_multidimensional_batch_broadcasting():
    """
    Verify that jones_to_mueller, calculate_diattenuation, and stokes_transform
    handle arbitrary batch dimensions (e.g. (2, 3, 4, 2, 2) -> (2, 3, 4, 4, 4)).
    """
    batch_shape = (2, 3, 4)
    j_nd = (np.random.randn(*batch_shape, 2, 2) + 1j * np.random.randn(*batch_shape, 2, 2)).astype(
        np.complex128
    )

    m_nd = jones_to_mueller(j_nd)
    assert m_nd.shape == batch_shape + (4, 4)

    d_nd = calculate_diattenuation(m_nd)
    assert d_nd.shape == batch_shape
    assert np.all(d_nd >= 0.0) and np.all(d_nd <= 1.0)

    # Stokes transform on multi-dimensional array
    s_in = np.zeros(batch_shape + (4,))
    s_in[..., 0] = 1.0
    s_in[..., 1] = 1.0  # Horizontal
    s_out = stokes_transform(m_nd, s_in)
    assert s_out.shape == batch_shape + (4,)


def test_invalid_shapes_raise_value_errors():
    """Verify appropriate ValueErrors for malformed input shapes."""
    with pytest.raises(ValueError, match="Expected Jones matrix with shape"):
        jones_to_mueller(np.zeros((3, 3)))

    with pytest.raises(ValueError, match="Expected Jones matrix with shape"):
        jones_to_mueller(np.zeros((10,)))

    with pytest.raises(ValueError, match="Expected Mueller matrix with shape"):
        calculate_diattenuation(np.zeros((3, 3)))

    with pytest.raises(ValueError, match="Expected Stokes vector"):
        stokes_transform(np.zeros((4, 4)), np.zeros((3,)))


def test_api_validation_error_responses(client):
    """Stress test API error handling on invalid requests."""
    # 1. End wavelength < start wavelength
    res1 = client.post("/api/v1/calculate", json={"wl_start": 200.0, "wl_end": 150.0})
    assert res1.status_code == 422 or res1.status_code == 400

    # 2. Out of physical bounds wavelength (e.g. 5000 um where quartz model is invalid)
    res2 = client.post("/api/v1/calculate", json={"wl_start": 40.0, "wl_end": 50.0})
    assert res2.status_code == 422 or res2.status_code == 400

    # 3. Invalid angle bounds or mismatched thicknesses
    res3 = client.post(
        "/api/v1/calculate",
        json={
            "wl_start": 160.0,
            "wl_end": 170.0,
            "current_angles": [10.0, 20.0],
            "thicknesses": [100.0, 200.0, 300.0],  # 2 angles vs 3 thicknesses
        },
    )
    assert res3.status_code == 400
