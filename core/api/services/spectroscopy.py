import numpy as np

from polarization_engine.analysis.ftir import analyze_ftir
from polarization_engine.analysis.tds import calculate_stokes_from_tds, compute_fft


class SpectroscopyService:
    def analyze_tds(
        self,
        time_ps: list[float],
        e45_amplitude: list[float],
        e315_amplitude: list[float],
        window_size: int = None,
    ):
        time_ps_arr = np.array(time_ps)
        e45 = np.array(e45_amplitude)
        e315 = np.array(e315_amplitude)

        if not (len(time_ps_arr) == len(e45) == len(e315)):
            raise ValueError("Arrays must have the same length")

        freq_thz, e45_freq = compute_fft(time_ps_arr, e45, window_size)
        _, e315_freq = compute_fft(time_ps_arr, e315, window_size)

        stokes = calculate_stokes_from_tds(e45_freq, e315_freq)

        return {
            "frequency_thz": freq_thz.tolist(),
            "S0": stokes["S0"].tolist(),
            "S1": stokes["S1"].tolist(),
            "S2": stokes["S2"].tolist(),
            "S3": stokes["S3"].tolist(),
            "azimuth_deg": stokes["azimuth_deg"].tolist(),
            "ellipticity_deg": stokes["ellipticity_deg"].tolist(),
        }

    def analyze_ftir(
        self,
        frequency_cm1: list[float],
        i_0: list[float],
        i_45: list[float],
        i_90: list[float],
        i_135: list[float],
    ):
        res = analyze_ftir(frequency_cm1, i_0, i_45, i_90, i_135)
        return {
            "frequency_thz": res["frequency_thz"],
            "S0": res["s0"],
            "S1": res["s1"],
            "S2": res["s2"],
            "S3": res["s3_mod"],
            "azimuth_deg": res["azimuth_deg"],
            "ellipticity_deg": res["ellipticity_deg"],
            "transmission": res["transmission"],
        }
