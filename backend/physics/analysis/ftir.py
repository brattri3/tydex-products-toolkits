import numpy as np

def analyze_ftir(
    freq_cm1: list,
    i_0: list,
    i_45: list,
    i_90: list,
    i_135: list
) -> dict:
    freq = np.array(freq_cm1)
    # Convert cm^-1 to THz
    # 1 cm^-1 = 29.9792458 GHz = 0.0299792458 THz
    freq_thz = freq * 0.0299792458

    s0 = np.array(i_0) + np.array(i_90)
    s1 = np.array(i_0) - np.array(i_90)
    s2 = np.array(i_45) - np.array(i_135)
    
    import scipy.ndimage as ndimage
    
    # Smooth Stokes conceptually to reduce noise and singularities
    sigma = 2.0
    s0_smooth = ndimage.gaussian_filter1d(s0, sigma)
    s1_smooth = ndimage.gaussian_filter1d(s1, sigma)
    s2_smooth = ndimage.gaussian_filter1d(s2, sigma)
    
    # Calculate |S3| based on smoothed parameters
    val = s0_smooth**2 - s1_smooth**2 - s2_smooth**2
    # Ensure no negative values inside sqrt due to noise
    val[val < 0] = 0
    s3_mod = np.sqrt(val)
    # the un-smoothed version is kept for returning exact raw values if requested,
    # but we compute final arrays with smoothed values.
    
    with np.errstate(divide='ignore', invalid='ignore'):
        ratio = s3_mod / (s0_smooth + 1e-12)
        ratio = np.nan_to_num(ratio, nan=0.0, posinf=0.0, neginf=0.0)
        
    eta_rad = 0.5 * np.arcsin(np.clip(ratio, -1.0, 1.0))
    eta_deg = np.degrees(eta_rad)
    
    # Azimuth with phase unwrapping
    psi_rad = 0.5 * np.arctan2(s2_smooth, s1_smooth)
    unwrapped_2psi = np.unwrap(2.0 * psi_rad)
    psi_rad = unwrapped_2psi / 2.0
    psi_rad_mapped = ((psi_rad + np.pi/2) % np.pi) - np.pi/2
    psi_deg = np.degrees(psi_rad_mapped)
    
    # Sort by frequency in case they are descending (often Bruker data is from 4000 to 400 cm-1)
    sort_idx = np.argsort(freq_thz)
    
    return {
        "frequency_thz": freq_thz[sort_idx].tolist(),
        "ellipticity_deg": eta_deg[sort_idx].tolist(),
        "azimuth_deg": psi_deg[sort_idx].tolist(),
        "transmission": s0[sort_idx].tolist(), 
        "s0": s0[sort_idx].tolist(),
        "s1": s1[sort_idx].tolist(),
        "s2": s2[sort_idx].tolist(),
        "s3_mod": s3_mod[sort_idx].tolist()
    }
