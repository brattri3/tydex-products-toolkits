import pytest
import numpy as np
from backend.physics.analysis.ftir import analyze_ftir

def test_analyze_ftir_basic():
    # Provide synthetic FTIR intensities for testing
    freq_cm1 = [100.0, 200.0, 300.0]
    
    # Pure horizontal linear polarization initially
    # i_0 (horizontal) = 1.0, i_90 (vertical) = 0.0
    # i_45 = 0.5, i_135 = 0.5
    i_0 = [1.0, 1.0, 1.0]
    i_45 = [0.5, 0.5, 0.5]
    i_90 = [0.0, 0.0, 0.0]
    i_135 = [0.5, 0.5, 0.5]
    
    res = analyze_ftir(freq_cm1, i_0, i_45, i_90, i_135)
    
    assert "frequency_thz" in res
    assert "ellipticity_deg" in res
    assert "azimuth_deg" in res
    
    # 100 cm^-1 is ~ 2.9979 THz
    assert np.isclose(res["frequency_thz"][0], 100.0 * 0.0299792458)
    
    # Check stokes derived parameters
    stokes0 = np.array(res["s0"])
    stokes1 = np.array(res["s1"])
    stokes2 = np.array(res["s2"])
    
    np.testing.assert_allclose(stokes0, [1.0, 1.0, 1.0])
    np.testing.assert_allclose(stokes1, [1.0, 1.0, 1.0])
    np.testing.assert_allclose(stokes2, [0.0, 0.0, 0.0])
    
    # For fully horizontally polarized, azimuth is ~0, ellipticity is ~0
    np.testing.assert_allclose(res["azimuth_deg"], [0.0, 0.0, 0.0])
    np.testing.assert_allclose(res["ellipticity_deg"], [0.0, 0.0, 0.0])

def test_analyze_ftir_circular():
    # RCP: S0=1, S1=0, S2=0, S3=1
    # i_0 = 0.5, i_90 = 0.5 -> s0=1, s1=0
    # i_45 = 0.5, i_135 = 0.5 -> s2=0
    # S3 = sqrt(S0^2 - S1^2 - S2^2) = 1
    freq_cm1 = [100.0, 200.0]
    i_0 = [0.5, 0.5]
    i_90 = [0.5, 0.5]
    i_45 = [0.5, 0.5]
    i_135 = [0.5, 0.5]
    
    res = analyze_ftir(freq_cm1, i_0, i_45, i_90, i_135)
    np.testing.assert_allclose(res["s0"], [1.0, 1.0])
    np.testing.assert_allclose(res["s1"], [0.0, 0.0])
    np.testing.assert_allclose(res["s2"], [0.0, 0.0])
    np.testing.assert_allclose(res["s3_mod"], [1.0, 1.0])
    
    # ellipticity should be 45 deg (from S3_mod / S0) (actually it strictly finds |S3| so +45)
    np.testing.assert_allclose(res["ellipticity_deg"], [45.0, 45.0], atol=1e-4)

def test_analyze_ftir_sorting():
    freq_cm1 = [300.0, 100.0, 200.0]  # Out of order
    i_0 = [1, 2, 3]
    i_45 = [0, 0, 0]
    i_90 = [0, 0, 0]
    i_135 = [0, 0, 0]
    res = analyze_ftir(freq_cm1, i_0, i_45, i_90, i_135)
    
    # Input was sorted 300, 100, 200
    # Output should sort by frequency: 100, 200, 300
    # corresponding i_0 values: 2, 3, 1
    assert res["s0"] == [2, 3, 1]
    sorted_freqs = [100.0 * 0.0299792458, 200.0 * 0.0299792458, 300.0 * 0.0299792458]
    np.testing.assert_allclose(res["frequency_thz"], sorted_freqs)
