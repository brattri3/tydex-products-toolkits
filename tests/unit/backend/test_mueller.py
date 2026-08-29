import numpy as np
import pytest
from polarization_engine.jones import get_jones_matrix, get_system_matrix
from polarization_engine.mueller import (
    T_MATRIX,
    T_MATRIX_INV,
    calculate_diattenuation,
    get_mueller_polarizer,
    get_mueller_retarder,
    get_mueller_rotator,
    get_mueller_system_matrix,
    jones_to_mueller,
    stokes_transform,
)
from polarization_engine.stokes import create_jones_vector, jones_to_stokes


def test_t_matrix_properties():
    """Verify that T and T_inv form an exact unitary change-of-basis pair."""
    prod = T_MATRIX @ T_MATRIX_INV
    np.testing.assert_allclose(prod, np.eye(4), atol=1e-14)

    prod_rev = T_MATRIX_INV @ T_MATRIX
    np.testing.assert_allclose(prod_rev, np.eye(4), atol=1e-14)

    # T_inv is exactly 0.5 * T^\dagger
    t_dagger = 0.5 * np.conjugate(T_MATRIX.T)
    np.testing.assert_allclose(T_MATRIX_INV, t_dagger, atol=1e-14)


def test_jones_to_mueller_identity():
    """Jones identity matrix maps to 4x4 Mueller identity matrix."""
    j_eye = np.eye(2, dtype=np.complex128)
    m_eye = jones_to_mueller(j_eye)

    assert m_eye.shape == (4, 4)
    np.testing.assert_allclose(m_eye, np.eye(4), atol=1e-14)


def test_jones_to_mueller_global_phase_invariance():
    """Mueller matrix is invariant to global phase of Jones matrix."""
    j_base = get_jones_matrix(np.pi / 3, np.pi / 6)
    m_base = jones_to_mueller(j_base)

    for phi in [0.1, np.pi / 4, np.pi / 2, np.pi, 2.5]:
        j_phased = j_base * np.exp(1j * phi)
        m_phased = jones_to_mueller(j_phased)
        np.testing.assert_allclose(m_phased, m_base, atol=1e-14)


def test_jones_to_mueller_shapes():
    """Test scalar (2, 2), 1D batch (N, 2, 2), and multi-dim batch (B1, B2, 2, 2)."""
    # Single
    j_single = get_jones_matrix(np.pi / 2, 0.0)
    m_single = jones_to_mueller(j_single)
    assert m_single.shape == (4, 4)

    # 1D Batch
    deltas = np.linspace(0, 2 * np.pi, 15)
    thetas = np.linspace(0, np.pi, 15)
    j_batch = get_jones_matrix(deltas, thetas)
    assert j_batch.shape == (15, 2, 2)
    m_batch = jones_to_mueller(j_batch)
    assert m_batch.shape == (15, 4, 4)

    # Multi-dim batch
    j_multi = np.tile(j_batch.reshape(3, 5, 2, 2), (1, 1, 1, 1))
    assert j_multi.shape == (3, 5, 2, 2)
    m_multi = jones_to_mueller(j_multi)
    assert m_multi.shape == (3, 5, 4, 4)

    # Verify element consistency
    for i in range(3):
        for k in range(5):
            np.testing.assert_allclose(m_multi[i, k], jones_to_mueller(j_multi[i, k]), atol=1e-14)


def test_jones_to_mueller_invalid_shape():
    """Invalid array shapes raise ValueError."""
    with pytest.raises(ValueError):
        jones_to_mueller(np.zeros((3, 3)))

    with pytest.raises(ValueError):
        jones_to_mueller(np.zeros((2,)))

    with pytest.raises(ValueError):
        jones_to_mueller(np.zeros((5, 3, 3)))


def test_mueller_retarder_matches_jones_conversion():
    """Analytical get_mueller_retarder matches jones_to_mueller(get_jones_matrix) exactly."""
    test_deltas = [0.0, np.pi / 6, np.pi / 4, np.pi / 2, np.pi, 3 * np.pi / 2, 2 * np.pi]
    test_thetas = [0.0, np.pi / 8, np.pi / 6, np.pi / 4, np.pi / 3, np.pi / 2, 3 * np.pi / 4]

    for delta in test_deltas:
        for theta in test_thetas:
            m_direct = get_mueller_retarder(delta, theta)
            j_mat = get_jones_matrix(delta, theta)
            m_from_j = jones_to_mueller(j_mat)

            assert m_direct.shape == (4, 4)
            assert m_from_j.shape == (4, 4)
            np.testing.assert_allclose(m_direct, m_from_j, atol=1e-14)


def test_mueller_retarder_vectorization():
    """Test get_mueller_retarder with array arguments."""
    deltas = np.array([np.pi / 2, np.pi, 3 * np.pi / 2])
    thetas = np.array([0.0, np.pi / 4, np.pi / 2])

    m_arr = get_mueller_retarder(deltas, thetas)
    assert m_arr.shape == (3, 4, 4)

    for i in range(3):
        m_single = get_mueller_retarder(deltas[i], thetas[i])
        np.testing.assert_allclose(m_arr[i], m_single, atol=1e-14)

    # Test broadcasting when delta is scalar and theta is array
    m_scalar_delta = get_mueller_retarder(np.pi / 2, thetas)
    assert m_scalar_delta.shape == (3, 4, 4)
    for i in range(3):
        np.testing.assert_allclose(
            m_scalar_delta[i], get_mueller_retarder(np.pi / 2, thetas[i]), atol=1e-14
        )

    # Test broadcasting when theta is scalar and delta is array
    m_scalar_theta = get_mueller_retarder(deltas, np.pi / 4)
    assert m_scalar_theta.shape == (3, 4, 4)
    for i in range(3):
        np.testing.assert_allclose(
            m_scalar_theta[i], get_mueller_retarder(deltas[i], np.pi / 4), atol=1e-14
        )


def test_mueller_retarder_rotator_equivalence():
    """Verify M_ret(delta, theta) == R(-theta) @ M_ret(delta, 0) @ R(theta)."""
    deltas = [np.pi / 4, np.pi / 2, np.pi]
    thetas = [np.pi / 6, np.pi / 4, np.pi / 3]

    for delta in deltas:
        for theta in thetas:
            m_ret = get_mueller_retarder(delta, theta)
            m_ret_0 = get_mueller_retarder(delta, 0.0)
            r_neg = get_mueller_rotator(-theta)
            r_pos = get_mueller_rotator(theta)

            m_rotated = r_neg @ m_ret_0 @ r_pos
            np.testing.assert_allclose(m_ret, m_rotated, atol=1e-14)


def test_ideal_mueller_polarizer_analytical():
    """Verify analytical Mueller matrices for ideal linear polarizers."""
    # Horizontal Polarizer (theta = 0)
    m_h = get_mueller_polarizer(0.0, tp=1.0, ts=0.0)
    expected_h = 0.5 * np.array(
        [
            [1.0, 1.0, 0.0, 0.0],
            [1.0, 1.0, 0.0, 0.0],
            [0.0, 0.0, 0.0, 0.0],
            [0.0, 0.0, 0.0, 0.0],
        ]
    )
    np.testing.assert_allclose(m_h, expected_h, atol=1e-14)

    # Vertical Polarizer (theta = pi / 2)
    m_v = get_mueller_polarizer(np.pi / 2, tp=1.0, ts=0.0)
    expected_v = 0.5 * np.array(
        [
            [1.0, -1.0, 0.0, 0.0],
            [-1.0, 1.0, 0.0, 0.0],
            [0.0, 0.0, 0.0, 0.0],
            [0.0, 0.0, 0.0, 0.0],
        ]
    )
    np.testing.assert_allclose(m_v, expected_v, atol=1e-14)

    # +45 deg Polarizer (theta = pi / 4)
    m_45 = get_mueller_polarizer(np.pi / 4, tp=1.0, ts=0.0)
    expected_45 = 0.5 * np.array(
        [
            [1.0, 0.0, 1.0, 0.0],
            [0.0, 0.0, 0.0, 0.0],
            [1.0, 0.0, 1.0, 0.0],
            [0.0, 0.0, 0.0, 0.0],
        ]
    )
    np.testing.assert_allclose(m_45, expected_45, atol=1e-14)

    # -45 deg Polarizer (theta = -pi / 4)
    m_m45 = get_mueller_polarizer(-np.pi / 4, tp=1.0, ts=0.0)
    expected_m45 = 0.5 * np.array(
        [
            [1.0, 0.0, -1.0, 0.0],
            [0.0, 0.0, 0.0, 0.0],
            [-1.0, 0.0, 1.0, 0.0],
            [0.0, 0.0, 0.0, 0.0],
        ]
    )
    np.testing.assert_allclose(m_m45, expected_m45, atol=1e-14)


def test_partial_mueller_polarizer():
    """Verify partial polarizer with known Tp and Ts transmittances."""
    tp, ts = 0.8, 0.2
    theta = 0.0
    m_part = get_mueller_polarizer(theta, tp=tp, ts=ts)

    # Jones matrix along X for partial polarizer: diag(sqrt(0.8), sqrt(0.2))
    j_part = np.diag([np.sqrt(tp), np.sqrt(ts)])
    m_from_j = jones_to_mueller(j_part)

    np.testing.assert_allclose(m_part, m_from_j, atol=1e-14)

    # Diattenuation = (Tp - Ts) / (Tp + Ts) = (0.8 - 0.2) / (0.8 + 0.2) = 0.6
    d = calculate_diattenuation(m_part)
    np.testing.assert_allclose(d, 0.6, atol=1e-14)


def test_mueller_rotator():
    """Verify Mueller rotator algebraic and geometric properties."""
    # Identity at 0
    np.testing.assert_allclose(get_mueller_rotator(0.0), np.eye(4), atol=1e-14)

    # Orthogonality: R(theta)^T @ R(theta) = I
    for theta in [np.pi / 8, np.pi / 4, np.pi / 3, 1.2]:
        r = get_mueller_rotator(theta)
        np.testing.assert_allclose(r.T @ r, np.eye(4), atol=1e-14)
        np.testing.assert_allclose(r @ get_mueller_rotator(-theta), np.eye(4), atol=1e-14)

    # Additivity: R(a) @ R(b) = R(a + b)
    r1 = get_mueller_rotator(0.3)
    r2 = get_mueller_rotator(0.5)
    r12 = get_mueller_rotator(0.8)
    np.testing.assert_allclose(r1 @ r2, r12, atol=1e-14)

    # Vectorized
    thetas = np.array([0.1, 0.2, 0.3])
    r_batch = get_mueller_rotator(thetas)
    assert r_batch.shape == (3, 4, 4)


def test_get_mueller_system_matrix():
    """Verify multi-plate Mueller system matrix matches cascaded Jones system."""
    thicknesses = np.array([1000.0, 500.0, 250.0])
    angles_rad = np.radians([15.0, 45.0, 75.0])
    wls = np.linspace(160.0, 200.0, 10)

    m_sys_stack = get_mueller_system_matrix(thicknesses, angles_rad, wls)
    assert m_sys_stack.shape == (10, 4, 4)

    j_sys_stack = get_system_matrix(thicknesses, angles_rad, wls)
    m_from_j = jones_to_mueller(j_sys_stack)

    np.testing.assert_allclose(m_sys_stack, m_from_j, atol=1e-14)

    # Test scalar wavelength
    m_sys_single = get_mueller_system_matrix(thicknesses, angles_rad, 180.0)
    assert m_sys_single.shape == (4, 4)
    j_sys_single = get_system_matrix(thicknesses, angles_rad, 180.0)
    np.testing.assert_allclose(m_sys_single, jones_to_mueller(j_sys_single), atol=1e-14)


def test_calculate_diattenuation():
    """Verify calculate_diattenuation on waveplates, polarizers, and edge cases."""
    # Retarders / Waveplates: Diattenuation = 0.0
    for delta in [np.pi / 4, np.pi / 2, np.pi]:
        m_ret = get_mueller_retarder(delta, np.pi / 6)
        assert calculate_diattenuation(m_ret) == pytest.approx(0.0, abs=1e-12)

    # Ideal Polarizers: Diattenuation = 1.0
    for theta in [0.0, np.pi / 6, np.pi / 4, np.pi / 2]:
        m_pol = get_mueller_polarizer(theta, tp=1.0, ts=0.0)
        assert calculate_diattenuation(m_pol) == pytest.approx(1.0, abs=1e-12)

    # Zero / Complete Extinction Matrix (M00 = 0): returns 0.0 without ZeroDivisionError
    m_zero = np.zeros((4, 4))
    assert calculate_diattenuation(m_zero) == 0.0

    # Stack of shapes (N, 4, 4)
    m_stack = np.zeros((3, 4, 4))
    m_stack[0] = get_mueller_retarder(np.pi / 2, 0.0)
    m_stack[1] = get_mueller_polarizer(0.0, tp=1.0, ts=0.0)
    m_stack[2] = get_mueller_polarizer(0.0, tp=0.9, ts=0.1)

    d_stack = calculate_diattenuation(m_stack)
    assert d_stack.shape == (3,)
    np.testing.assert_allclose(d_stack, [0.0, 1.0, 0.8], atol=1e-12)

    # Invalid shape
    with pytest.raises(ValueError):
        calculate_diattenuation(np.zeros((3, 3)))


def test_stokes_transform_equivalence():
    """Verify S_out = M @ S_in matches v_out = J @ v_in for all polarization states."""
    # Test states: Horizontal, Vertical, +45, -45, Right Circular, Left Circular
    test_states = [
        (0.0, 0.0),  # Horizontal
        (90.0, 0.0),  # Vertical
        (45.0, 0.0),  # +45
        (-45.0, 0.0),  # -45
        (0.0, 1.0),  # RCP
        (0.0, -1.0),  # LCP
    ]

    # Test elements: QWP at 0, QWP at 45, HWP at 22.5, Polarizer at 30
    test_elements = [
        ("QWP_0", get_jones_matrix(np.pi / 2, 0.0), get_mueller_retarder(np.pi / 2, 0.0)),
        (
            "QWP_45",
            get_jones_matrix(np.pi / 2, np.pi / 4),
            get_mueller_retarder(np.pi / 2, np.pi / 4),
        ),
        ("HWP_22.5", get_jones_matrix(np.pi, np.pi / 8), get_mueller_retarder(np.pi, np.pi / 8)),
        (
            "POL_30",
            np.array(
                [
                    [np.cos(np.pi / 6) ** 2, np.cos(np.pi / 6) * np.sin(np.pi / 6)],
                    [np.cos(np.pi / 6) * np.sin(np.pi / 6), np.sin(np.pi / 6) ** 2],
                ],
                dtype=np.complex128,
            ),
            get_mueller_polarizer(np.pi / 6, tp=1.0, ts=0.0),
        ),
    ]

    for state_az, state_ell in test_states:
        v_in = create_jones_vector(state_az, state_ell)
        s_in_3 = jones_to_stokes(v_in)
        s_in_4 = np.array([1.0, s_in_3[0], s_in_3[1], s_in_3[2]])

        for name, j_elem, m_elem in test_elements:
            v_out = j_elem @ v_in
            s_out_expected_3 = jones_to_stokes(v_out)
            s0_expected = np.sum(np.abs(v_out) ** 2)
            s_out_expected_4 = np.array(
                [
                    s0_expected,
                    s_out_expected_3[0] * s0_expected,
                    s_out_expected_3[1] * s0_expected,
                    s_out_expected_3[2] * s0_expected,
                ]
            )

            s_out_mueller = stokes_transform(m_elem, s_in_4)
            np.testing.assert_allclose(s_out_mueller, s_out_expected_4, atol=1e-12)


def test_stokes_transform_vectorization():
    """Test stokes_transform with batch Mueller and batch Stokes vectors."""
    m_batch = get_mueller_retarder(np.linspace(0, np.pi, 5), np.zeros(5))
    s_single = np.array([1.0, 1.0, 0.0, 0.0])

    # (5, 4, 4) with (4,) -> (5, 4)
    res1 = stokes_transform(m_batch, s_single)
    assert res1.shape == (5, 4)

    # (5, 4, 4) with (5, 4) -> (5, 4)
    s_batch = np.tile(s_single, (5, 1))
    res2 = stokes_transform(m_batch, s_batch)
    assert res2.shape == (5, 4)
    np.testing.assert_allclose(res1, res2, atol=1e-14)

    # Multi-dimensional batch (2, 3, 4, 4) with (2, 3, 4) -> (2, 3, 4)
    m_multi = np.tile(m_batch[:1].reshape(1, 1, 4, 4), (2, 3, 1, 1))
    s_multi = np.tile(s_single.reshape(1, 1, 4), (2, 3, 1))
    res3 = stokes_transform(m_multi, s_multi)
    assert res3.shape == (2, 3, 4)

    # Invalid input shapes raise ValueError
    with pytest.raises(ValueError):
        stokes_transform(np.zeros((3, 3)), np.zeros(4))

    with pytest.raises(ValueError):
        stokes_transform(np.zeros((4, 4)), np.zeros(3))
