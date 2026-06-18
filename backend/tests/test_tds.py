import numpy as np
import pytest
import os
import tempfile
from backend.physics.analysis.tds import (
    load_tds_data,
    gausswin,
    filter_time_domain_signal,
    compute_fft,
    calculate_stokes_from_tds
)

def test_load_tds_data():
    with tempfile.TemporaryDirectory() as tmpdir:
        filepath = os.path.join(tmpdir, "test.txt")
        data = np.array([[0.1, 10.0], [0.2, 15.0], [0.3, 20.0]])
        np.savetxt(filepath, data)
        
        time_ps, amplitude = load_tds_data(filepath)
        np.testing.assert_allclose(time_ps, [0.1, 0.2, 0.3])
        np.testing.assert_allclose(amplitude, [10.0, 15.0, 20.0])

def test_gausswin():
    win1 = gausswin(1)
    np.testing.assert_allclose(win1, [1.0])
    
    win3 = gausswin(3, alpha=4.0)
    assert len(win3) == 3
    assert np.isclose(win3[1], 1.0)
    assert win3[0] == win3[2]
    
    win4 = gausswin(4, alpha=4.0)
    assert len(win4) == 4
    assert win4[0] == win4[3]
    assert win4[1] == win4[2]

def test_filter_time_domain_signal_edges():
    sig = np.array([100.0, 50.0, 10.0, 0.0, 0.0])
    filtered, window = filter_time_domain_signal(sig, window_size=3)
    assert len(filtered) == 5
    assert window[0] > 0
    assert window[1] > 0
    assert window[4] == 0.0
    
    sig2 = np.array([0.0, 0.0, 10.0, 50.0, 100.0])
    filtered2, window2 = filter_time_domain_signal(sig2, window_size=3)
    assert len(filtered2) == 5
    assert window2[4] > 0
    assert window2[0] == 0.0

def test_filter_time_domain_no_window():
    sig = np.array([1.0, 2.0, 3.0])
    filtered, win = filter_time_domain_signal(sig, window_size=None)
    assert win is None
    np.testing.assert_allclose(filtered, sig)
    
    filtered2, win2 = filter_time_domain_signal(sig, window_size=0)
    assert win2 is None

def test_filter_time_domain_even_window():
    amp = np.zeros(10)
    amp[5] = 1.0
    amp_filtered, window = filter_time_domain_signal(amp, 2)
    # 2 becomes 3 internally (always odd)
    assert len(amp_filtered) == 10

def test_compute_fft():
    time_ps = np.linspace(0, 10, 100)
    amp = np.sin(2 * np.pi * 0.5 * time_ps)
    
    freq, e_freq = compute_fft(time_ps, amp)
    dt = time_ps[1] - time_ps[0]
    expected_freq = np.fft.rfftfreq(len(time_ps), d=dt)
    np.testing.assert_allclose(freq, expected_freq)
    
    idx = np.argmax(np.abs(e_freq))
    assert np.isclose(freq[idx], 0.5, atol=0.05)
    
    amp_peak = np.zeros(100)
    amp_peak[50] = 1.0
    freq2, e_freq2 = compute_fft(time_ps, amp_peak, window_size=10)
    assert len(freq2) == len(e_freq2)

def test_calculate_stokes_from_tds():
    sz = np.zeros(10, dtype=complex)
    res_zero = calculate_stokes_from_tds(sz, sz)
    np.testing.assert_allclose(res_zero['S0'], 0)
    np.testing.assert_allclose(res_zero['azimuth_deg'], 0)
    
    e45 = np.ones(10, dtype=complex)
    e315 = np.ones(10, dtype=complex)
    res_horz = calculate_stokes_from_tds(e45, e315)
    np.testing.assert_allclose(res_horz['Ex'], 2.0)
    np.testing.assert_allclose(res_horz['Ey'], 0.0)
    np.testing.assert_allclose(res_horz['S1'], res_horz['S0'])
    np.testing.assert_allclose(res_horz['S2'], 0.0, atol=1e-7)
    np.testing.assert_allclose(res_horz['S3'], 0.0, atol=1e-7)
    np.testing.assert_allclose(res_horz['azimuth_deg'], 0.0, atol=1e-7)
    np.testing.assert_allclose(res_horz['ellipticity_deg'], 0.0, atol=1e-7)

    res_vert = calculate_stokes_from_tds(np.array([0.5]), np.array([-0.5]))
    assert np.isclose(res_vert['azimuth_deg'][0], 90.0) or np.isclose(res_vert['azimuth_deg'][0], -90.0)
    assert np.isclose(res_vert['ellipticity_deg'][0], 0.0)

    res_circ = calculate_stokes_from_tds(np.array([0.5 - 0.5j]), np.array([0.5 + 0.5j]))
    assert np.isclose(res_circ['ellipticity_deg'][0], -45.0)

