import ast
import numpy as np
import pytest

from polarization_engine.mueller import (
    T_MATRIX,
    T_MATRIX_INV,
    jones_to_mueller,
    get_mueller_retarder,
    get_mueller_polarizer,
    get_mueller_rotator,
    get_mueller_system_matrix,
    calculate_diattenuation,
    stokes_transform,
)
from polarization_engine.jones import get_jones_matrix, get_system_matrix
from polarization_engine.stokes import jones_to_stokes, create_jones_vector, get_params_from_stokes
from polarization_engine.analysis.metrics import calculate_full_metrics, get_spectral_arrays
from polarization_engine.models import OptimizationTask
from api.models import CalculationResult, SpectralData
from api.routers.polarization import result_to_dto
from polarization_engine.engine import PolarizationEngine
from polarization_engine.config import AppConfig


def test_ast_no_facades_or_hardcoding():
    files_to_check = [
        'core/polarization_engine/mueller.py',
        'core/polarization_engine/analysis/metrics.py',
        'core/api/models.py',
        'core/api/routers/polarization.py',
    ]
    for file_path in files_to_check:
        with open(file_path, 'r', encoding='utf-8') as f:
            tree = ast.parse(f.read(), filename=file_path)
        for node in ast.walk(tree):
            if isinstance(node, ast.FunctionDef):
                non_docstring = [
                    s for s in node.body
                    if not (isinstance(s, ast.Expr) and isinstance(s.value, ast.Constant))
                ]
                assert len(non_docstring) > 0, f'Empty function {node.name} in {file_path}'
                if len(non_docstring) == 1:
                    stmt = non_docstring[0]
                    assert not isinstance(stmt, ast.Pass), f'Pass-only stub {node.name} in {file_path}'
                    if isinstance(stmt, ast.Return):
                        assert not isinstance(stmt.value, ast.Constant), (
                            f'Hardcoded constant return in {node.name} in {file_path}'
                        )


def test_kronecker_product_equivalence_exhaustive():
    np.random.seed(1337)
    for _ in range(2000):
        j_rand = (np.random.randn(2, 2) + 1j * np.random.randn(2, 2))
        j_kron = np.kron(j_rand, np.conj(j_rand))
        m_kron = np.real(T_MATRIX @ j_kron @ T_MATRIX_INV)
        m_fast = jones_to_mueller(j_rand)
        np.testing.assert_allclose(m_fast, m_kron, atol=1e-13)


def test_mueller_retarder_all_angles_and_phases():
    deltas = np.linspace(-np.pi, 3 * np.pi, 25)
    thetas = np.linspace(-np.pi, np.pi, 25)
    for delta in deltas:
        for theta in thetas:
            m_ret = get_mueller_retarder(delta, theta)
            j_ret = get_jones_matrix(delta, theta)
            m_from_j = jones_to_mueller(j_ret)
            np.testing.assert_allclose(m_ret, m_from_j, atol=1e-13)


def test_mueller_polarizer_all_transmittances_and_angles():
    tp_values = [1.0, 0.9, 0.7, 0.3, 0.0]
    ts_values = [0.0, 0.1, 0.3, 0.5, 0.0]
    thetas = np.linspace(0, np.pi, 12)

    for tp, ts in zip(tp_values, ts_values):
        if tp < ts:
            continue
        for theta in thetas:
            m_pol = get_mueller_polarizer(theta, tp=tp, ts=ts)
            cos_t, sin_t = np.cos(theta), np.sin(theta)
            rot = np.array([[cos_t, -sin_t], [sin_t, cos_t]], dtype=np.complex128)
            j_diag = np.diag([np.sqrt(tp), np.sqrt(ts)]).astype(np.complex128)
            j_pol = rot @ j_diag @ rot.T
            m_from_j = jones_to_mueller(j_pol)
            np.testing.assert_allclose(m_pol, m_from_j, atol=1e-13)


def test_diattenuation_empirical_properties():
    # Unitary matrices -> 0.0
    for _ in range(50):
        z = np.random.randn(2, 2) + 1j * np.random.randn(2, 2)
        q, _ = np.linalg.qr(z)
        d = calculate_diattenuation(jones_to_mueller(q))
        assert abs(d) < 1e-12

    # Partial polarizers
    for tp in [1.0, 0.8, 0.5]:
        for ts in [0.0, 0.2, 0.4]:
            m_pol = get_mueller_polarizer(0.5, tp=tp, ts=ts)
            d = calculate_diattenuation(m_pol)
            assert d == pytest.approx((tp - ts) / (tp + ts), abs=1e-12)

    # Edge cases
    assert calculate_diattenuation(np.zeros((4, 4))) == 0.0
    m_tiny = np.zeros((4, 4))
    m_tiny[0, 0] = 1e-15
    assert calculate_diattenuation(m_tiny) == 0.0

    # Batch (4, 5, 4, 4)
    m_batch = np.zeros((4, 5, 4, 4))
    m_batch[:, :] = get_mueller_polarizer(0.0, tp=0.8, ts=0.2)
    d_batch = calculate_diattenuation(m_batch)
    assert d_batch.shape == (4, 5)
    np.testing.assert_allclose(d_batch, 0.6, atol=1e-12)


def test_condition_number_empirical_properties():
    # Unitary matrices -> kappa == 1.0
    for _ in range(50):
        z = np.random.randn(2, 2) + 1j * np.random.randn(2, 2)
        q, _ = np.linalg.qr(z)
        assert np.linalg.cond(q) == pytest.approx(1.0, abs=1e-12)

    # Partial polarizers -> kappa == sqrt(tp / ts)
    for tp in [0.9, 0.8]:
        for ts in [0.1, 0.2]:
            j_part = np.diag([np.sqrt(tp), np.sqrt(ts)])
            assert np.linalg.cond(j_part) == pytest.approx(np.sqrt(tp / ts), abs=1e-12)


def test_stokes_transform_energy_and_polarization():
    for _ in range(20):
        az = float(np.random.uniform(0, 180))
        ell = float(np.random.uniform(-1, 1))
        v_in = create_jones_vector(az, ell)
        s_in_3 = jones_to_stokes(v_in)
        s_in_4 = np.array([1.0, s_in_3[0], s_in_3[1], s_in_3[2]])

        m = get_mueller_retarder(np.random.uniform(0, 2 * np.pi), np.random.uniform(0, np.pi))
        s_out = stokes_transform(m, s_in_4)
        assert s_out.shape == (4,)
        # Normalized degree of polarization conserved for pure retarder
        dop = np.sqrt(s_out[1]**2 + s_out[2]**2 + s_out[3]**2) / s_out[0]
        assert dop == pytest.approx(1.0, abs=1e-10)


def test_metrics_calculation_integrity():
    wls = np.linspace(150.0, 200.0, 15)
    task = OptimizationTask(
        wavelengths_um=wls,
        thicknesses_um=np.array([1000.0, 500.0]),
        dn_values=np.full_like(wls, 0.04),
        v_in_jones=np.array([1.0, 0.0]),
        target_azimuth_deg=45.0,
        target_ellipticity=0.0,
        target_az_dev=2.0,
        target_ell_dev=0.1,
        analysis_range=(160.0, 190.0),
    )
    angles = np.array([30.0, 60.0])
    res = calculate_full_metrics(angles, task)

    assert isinstance(res['condition_number'], float)
    assert isinstance(res['diattenuation'], float)
    assert res['condition_number'] == pytest.approx(1.0, abs=1e-6)
    assert res['diattenuation'] == pytest.approx(0.0, abs=1e-6)

    spec = get_spectral_arrays(angles, task, wls)
    assert isinstance(spec['condition_number'], np.ndarray)
    assert isinstance(spec['diattenuation'], np.ndarray)
    assert len(spec['condition_number']) == len(wls)
    assert len(spec['diattenuation']) == len(wls)


def test_api_serialization_integrity():
    engine = PolarizationEngine(AppConfig())
    res = engine.run_direct_task(
        angles_deg=np.array([15.0, 30.0, 45.0]),
        az_in=0.0,
        ell_in=0.0,
        wl_start=160.0,
        wl_end=180.0,
        target_az=45.0,
        target_ell=0.0,
        plot_range=(160.0, 180.0, 10),
    )
    dto = result_to_dto(res)
    assert isinstance(dto, CalculationResult)
    assert 'condition_number' in dto.metrics
    assert 'diattenuation' in dto.metrics
    assert dto.plots.condition_number is not None
    assert dto.plots.diattenuation is not None
    assert len(dto.plots.condition_number) == 10
    assert len(dto.plots.diattenuation) == 10

    # Ensure JSON serializable
    json_str = dto.model_dump_json()
    assert '"condition_number":' in json_str
    assert '"diattenuation":' in json_str
