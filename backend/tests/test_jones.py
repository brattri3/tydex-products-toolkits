import pytest
import numpy as np
from backend.physics.jones import (
    get_jones_matrix,
    get_system_matrix,
    calculate_retardation,
    calculate_eoa
)

def test_get_jones_matrix():
    # 1. Identity Matrix (ret=0, az=0)
    m_id = get_jones_matrix(0.0, 0.0)
    np.testing.assert_allclose(m_id, np.eye(2), atol=1e-7)

    # 2. Half wave plate horizontal (ret=pi, az=0)
    m_hwp_0 = get_jones_matrix(np.pi, 0.0)
    # expected: [[i, 0], [0, -i]] -> effectively shifts phase by pi
    # Check formula: c_half = cos(pi/2)=0, s_half=sin(pi/2)=1
    # cos2t = 1, sin2t = 0
    # diag_val = i, m[0,0] = i, m[1,1] = -i
    # Notice it is equivalent to standard up to a global phase.
    expected_hwp_0 = np.array([[1j, 0], [0, -1j]])
    np.testing.assert_allclose(m_hwp_0, expected_hwp_0, atol=1e-7)

    # 3. Vectorization logic
    ret_arr = np.array([np.pi, 0.0])
    az_arr = np.array([0.0, 0.0])
    m_stack = get_jones_matrix(ret_arr, az_arr)
    assert m_stack.shape == (2, 2, 2)
    np.testing.assert_allclose(m_stack[0], expected_hwp_0, atol=1e-7)
    np.testing.assert_allclose(m_stack[1], np.eye(2), atol=1e-7)

def test_get_system_matrix():
    thicknesses = np.array([100.0, 200.0])
    angles = np.array([0.0, np.pi/4])
    wave = 100.0
    
    # Run calculating one
    m_sys = get_system_matrix(thicknesses, angles, wave)
    assert m_sys.shape == (2, 2)
    
    # Run calculating an array
    wls = np.array([100.0, 200.0, 300.0])
    m_sys_stack = get_system_matrix(thicknesses, angles, wls)
    assert m_sys_stack.shape == (3, 2, 2)
    
    # If using precalc dn:
    dn_precalc = np.array([0.01, 0.01, 0.01])
    m_sys_stack2 = get_system_matrix(thicknesses, angles, wls, dn_precalc=dn_precalc)
    assert m_sys_stack2.shape == (3, 2, 2)

def test_calculate_retardation():
    # Retardation of identity is 0
    m_id = np.eye(2)
    ret = calculate_retardation(m_id)
    np.testing.assert_allclose(ret, 0.0)

    # Retardation of HWP is pi
    m_hwp = get_jones_matrix(np.pi, 0.0)
    ret_hwp = calculate_retardation(m_hwp)
    np.testing.assert_allclose(ret_hwp, np.pi)

    # Verify vectorization
    m_stack = np.stack([m_id, m_hwp])
    ret_stack = calculate_retardation(m_stack)
    assert ret_stack.shape == (2,)
    np.testing.assert_allclose(ret_stack, [0.0, np.pi])

def test_calculate_eoa():
    # m_id eoa should be well behaving (actually t1=0, t2->0, we used protection 1e-12)
    m_id = np.eye(2)
    eoa_id = calculate_eoa(m_id)
    # Expect 0
    np.testing.assert_allclose(eoa_id, 0.0, atol=1e-7)

    # HWP at az = pi/8
    m_hwp = get_jones_matrix(np.pi, np.pi/8)
    eoa_hwp = calculate_eoa(m_hwp)
    
    # Check shape
    m_stack = np.stack([m_id, m_hwp])
    eoa_stack = calculate_eoa(m_stack)
    assert eoa_stack.shape == (2,)
