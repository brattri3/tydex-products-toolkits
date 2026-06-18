import numpy as np
from typing import Optional

def load_tds_data(filepath: str):
    """
    Loads THz-TDS data from a text file.
    Assumes columns: Time(ps), Amplitude, [Optional Position/Index]
    """
    data = np.loadtxt(filepath)
    time_ps = data[:, 0]
    amplitude = data[:, 1]
    return time_ps, amplitude

def gausswin(N: int, alpha: float = 4.0):
    n = np.arange(N)
    half_length = (N - 1) / 2.0
    if half_length == 0:
        return np.ones(N)
    return np.exp(-0.5 * (alpha * (n - half_length) / half_length) ** 2)

def filter_time_domain_signal(amplitude: np.ndarray, window_size: Optional[int] = None):
    if window_size is None or window_size <= 0:
        return amplitude, None
    
    L = len(amplitude)
    if window_size % 2 == 1:
        window_size += 1
        
    idx = np.argmax(np.abs(amplitude))
    window = np.zeros(L)
    
    start_sig = idx - window_size // 2
    end_sig = start_sig + window_size + 1
    
    start_gw = 0
    end_gw = window_size + 1
    
    if start_sig < 0:
        start_gw = -start_sig
        start_sig = 0
        
    if end_sig > L:
        end_gw = (window_size + 1) - (end_sig - L)
        end_sig = L
        
    gw = gausswin(window_size + 1, 4.0)
    window[start_sig:end_sig] = gw[start_gw:end_gw]
    
    amplitude_filtered = amplitude * window
    return amplitude_filtered, window

def compute_fft(time_ps: np.ndarray, amplitude: np.ndarray, window_size: Optional[int] = None):
    """
    Computes the positive frequency spectrum using FFT.
    Optionally applies a Gaussian time-domain filter first.
    Returns frequency in THz and the complex FFT spectrum.
    """
    dt = time_ps[1] - time_ps[0]
    n = len(time_ps)
    freq_thz = np.fft.rfftfreq(n, d=dt)
    
    if window_size is not None and window_size > 0:
        amplitude_filtered, _ = filter_time_domain_signal(amplitude, window_size)
    else:
        amplitude_filtered = amplitude
        
    # Remove DC component
    amplitude_filtered = amplitude_filtered - np.mean(amplitude_filtered)
    
    e_freq = np.fft.rfft(amplitude_filtered)
    return freq_thz, e_freq

def calculate_stokes_from_tds(e45_freq: np.ndarray, e315_freq: np.ndarray):
    """
    Calculates Stokes parameters, azimuth, and ellipticity
    from E45 and E315 complex spectra.
    """
    # 1. Reconstruct orthogonal components
    ex = e45_freq + e315_freq
    ey = e45_freq - e315_freq

    # 2. Compute Stokes parameters
    s0 = np.abs(ex)**2 + np.abs(ey)**2
    s1 = np.abs(ex)**2 - np.abs(ey)**2
    
    ex_conj = np.conj(ex)
    s2 = 2 * np.real(ex_conj * ey)
    s3 = 2 * np.imag(ex_conj * ey)

    # 3. Calculate Azimuth and Ellipticity
    # To reduce low-frequency SNR issues and singularity noise (where S1, S2 -> 0),
    # we can slightly smooth the Stokes vector. This preserves the physical polarization
    # state better than smoothing the angles directly.
    import scipy.ndimage as ndimage
    
    # We apply a slight frequency smoothing, e.g., sigma=2 points
    sigma = 2.0
    s1_smooth = ndimage.gaussian_filter1d(s1, sigma)
    s2_smooth = ndimage.gaussian_filter1d(s2, sigma)
    s3_smooth = ndimage.gaussian_filter1d(s3, sigma)
    s0_smooth = ndimage.gaussian_filter1d(s0, sigma)

    with np.errstate(divide='ignore', invalid='ignore'):
        # Calculate raw azimuth
        azimuth_rad = 0.5 * np.arctan2(s2_smooth, s1_smooth)
        
        # Unwrap phase continuous across 180-deg phase boundaries
        # Because arctan2 returns [-pi, pi], multiplying by 2 preserves full phase cycle
        unwrapped_2az = np.unwrap(2.0 * azimuth_rad)
        azimuth_rad = unwrapped_2az / 2.0
        
        # Map back to standard physical interval [-90, 90) or [-pi/2, pi/2).
        # This fixes topological ambiguity where 180 degrees equals 0 degrees
        # (which users often see as a discrepancy).
        azimuth_rad_mapped = ((azimuth_rad + np.pi/2) % np.pi) - np.pi/2
        
        # Clip S3/S0 to valid range for arcsin to prevent floating point math errors
        sin_2chi = np.clip(s3_smooth / (s0_smooth + 1e-12), -1.0, 1.0)
        ellipticity_rad = 0.5 * np.arcsin(sin_2chi)

    azimuth_deg = np.degrees(azimuth_rad_mapped)
    ellipticity_deg = np.degrees(ellipticity_rad)

    # Ensure clean 0.0 values where signal is completely zero
    mask = s0 == 0
    if np.any(mask):
        azimuth_deg[mask] = 0.0
        ellipticity_deg[mask] = 0.0

    return {
        'Ex': ex, 
        'Ey': ey,
        'S0': s0, 
        'S1': s1, 
        'S2': s2, 
        'S3': s3,
        'azimuth_deg': azimuth_deg,
        'ellipticity_deg': ellipticity_deg
    }
