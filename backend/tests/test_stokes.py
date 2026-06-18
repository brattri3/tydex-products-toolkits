import numpy as np
import pytest
from backend.physics.stokes import (
    jones_to_stokes,
    get_params_from_stokes,
    create_jones_vector,
    get_stokes_from_params
)

def test_jones_to_stokes_single():
    # Linear horizontal
    vec_h = np.array([1, 0])
    s_h = jones_to_stokes(vec_h)
    np.testing.assert_allclose(s_h, [1.0, 0.0, 0.0])

    # Linear vertical
    vec_v = np.array([0, 1])
    s_v = jones_to_stokes(vec_v)
    np.testing.assert_allclose(s_v, [-1.0, 0.0, 0.0])

    # Linear +45
    vec_p45 = np.array([1, 1]) / np.sqrt(2)
    s_p45 = jones_to_stokes(vec_p45)
    np.testing.assert_allclose(s_p45, [0.0, 1.0, 0.0])

    # RCP
    vec_rcp = np.array([1, -1j]) / np.sqrt(2)
    s_rcp = jones_to_stokes(vec_rcp)
    np.testing.assert_allclose(s_rcp, [0.0, 0.0, 1.0])

    # Degenerate (zeros)
    vec_z = np.array([0, 0])
    s_z = jones_to_stokes(vec_z)
    np.testing.assert_allclose(s_z, [0.0, 0.0, 0.0])

def test_jones_to_stokes_stack():
    vecs = np.array([
        [1, 0],
        [0, 1],
        [1/np.sqrt(2), -1j/np.sqrt(2)]
    ])
    stokes = jones_to_stokes(vecs)
    assert stokes.shape == (3, 3)
    np.testing.assert_allclose(stokes[0], [1.0, 0.0, 0.0])
    np.testing.assert_allclose(stokes[1], [-1.0, 0.0, 0.0])
    np.testing.assert_allclose(stokes[2], [0.0, 0.0, 1.0])

def test_get_params_from_stokes():
    # Linear H: az=0, ell=0
    az, ell = get_params_from_stokes(np.array([1.0, 0.0, 0.0]))
    assert np.isclose(az, 0.0)
    assert np.isclose(ell, 0.0)

    # Linear V: az=90 or -90, ell=0
    az, ell = get_params_from_stokes(np.array([-1.0, 0.0, 0.0]))
    assert np.isclose(np.abs(az), 90.0)
    assert np.isclose(ell, 0.0)

    # RCP: ell=1.0
    az, ell = get_params_from_stokes(np.array([0.0, 0.0, 1.0]))
    assert np.isclose(ell, 1.0)

def test_get_params_from_stokes_stack():
    stokes = np.array([
        [1.0, 0.0, 0.0],
        [-1.0, 0.0, 0.0],
        [0.0, 0.0, 1.0]
    ])
    azs, ells = get_params_from_stokes(stokes)
    assert azs.shape == (3,)
    assert ells.shape == (3,)
    assert np.isclose(azs[0], 0.0)
    assert np.isclose(np.abs(azs[1]), 90.0)
    assert np.isclose(ells[2], 1.0)

def test_create_jones_vector():
    # Az=0, Ell=0
    v1 = create_jones_vector(0.0, 0.0)
    np.testing.assert_allclose(v1, [1.0, 0.0])

    # Az=90, Ell=0
    v2 = create_jones_vector(90.0, 0.0)
    np.testing.assert_allclose(v2, [0.0, 1.0], atol=1e-7)

    # Az=0, Ell=1 (RCP) -> Ex=1/sqrt(2), Ey=-i/sqrt(2) Wait, my create_jones_vector implementation checks:
    # chi = arctan(1) = pi/4. ex = cos(pi/4)*1, ey = cos(pi/4)*0 - i*sin(pi/4)*1 ?
    # Let's check with get_stokes_from_params instead of guessing the phase.
    v_rcp = create_jones_vector(0.0, 1.0)
    s_rcp = jones_to_stokes(v_rcp)
    np.testing.assert_allclose(s_rcp, [0.0, 0.0, 1.0], atol=1e-7)

def test_get_stokes_from_params():
    # Az=0, Ell=0
    s1 = get_stokes_from_params(0.0, 0.0)
    np.testing.assert_allclose(s1, [1.0, 0.0, 0.0], atol=1e-7)

    # Az=45, Ell=0
    s2 = get_stokes_from_params(45.0, 0.0)
    np.testing.assert_allclose(s2, [0.0, 1.0, 0.0], atol=1e-7)

    # RCP (Ell=1)
    s3 = get_stokes_from_params(0.0, 1.0)
    np.testing.assert_allclose(s3, [0.0, 0.0, 1.0], atol=1e-7)

    # Test vectorization
    s_stack = get_stokes_from_params([0.0, 45.0], [0.0, 0.0])
    assert s_stack.shape == (2, 3)
    np.testing.assert_allclose(s_stack[0], [1.0, 0.0, 0.0], atol=1e-7)
    np.testing.assert_allclose(s_stack[1], [0.0, 1.0, 0.0], atol=1e-7)
