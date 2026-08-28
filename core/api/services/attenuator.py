import os

import numpy as np

from polarization_engine.analysis.attenuator import MuellerAttenuatorModel, THzAttenuatorCalibrator


class AttenuatorService:
    def __init__(self, base_dir: str):
        self.base_dir = base_dir

    def calibrate(
        self, serial: str, freq_target: float, freq_bandwidth: float, noise_method: str = "average"
    ):
        subfolder = serial if serial else "demo"
        folder_path = os.path.join(self.base_dir, "data", "calibrations", subfolder)

        if not os.path.exists(folder_path):
            folder_path = os.path.join(self.base_dir, "data", "calibrations")

        if not os.path.exists(folder_path):
            return {
                "angles": [],
                "transmissions": [],
                "tp": 1.0,
                "ts": 0.0,
                "alpha0": 0.0,
                "freqs": [],
                "spectra": {},
                "dr_spectrum": [],
            }

        calibrator = THzAttenuatorCalibrator(folder_path)
        calibrator.parse_and_process()

        angles, T_exp, dr_db = calibrator.extract_calibration_curve(
            freq_target, freq_bandwidth, noise_method=noise_method
        )
        Tp_extracted, Ts_extracted, alpha0_extracted = calibrator.fit_physical_parameters(
            angles, T_exp
        )

        freqs, spectra, dr_spectrum = calibrator.get_spectral_curves(noise_method=noise_method)

        return {
            "angles": angles.tolist(),
            "transmissions": T_exp.tolist(),
            "tp": float(Tp_extracted),
            "ts": float(Ts_extracted),
            "alpha0": float(alpha0_extracted),
            "dynamic_range": float(dr_db) if dr_db is not None else None,
            "freqs": freqs,
            "spectra": spectra,
            "dr_spectrum": dr_spectrum,
        }

    def apply(
        self,
        tp: float,
        ts: float,
        s_in: list[float],
        target_metric_mode: str,
        target_metric_value: float,
        reference_mode: str,
        detector_type: str,
        target_azimuth: float,
        freq_THz: float = 1.0,
        use_case_scenario: str = None,
        angle_offset: float = 0.0,
    ):
        if use_case_scenario in ["golay_monochrom", "golay_thermal"]:
            detector_type = "insensitive"

        model = MuellerAttenuatorModel(Tp=tp, Ts=ts, angle_offset=angle_offset)
        S_in = np.array(s_in)

        a1, a2, goal_intensity, I_base = model.inverse_advanced(
            S_in,
            target_metric_mode,
            target_metric_value,
            reference_mode,
            detector_type,
            target_azimuth,
        )
        S_final = model.forward_advanced(S_in, a1, a2, detector_type, target_azimuth)

        import math
        actual_db_rel = (
            10 * math.log10(max(S_final[0] / I_base, 1e-12))
            if I_base > 0
            else None
        )

        return {
            "alpha1": float(a1),
            "alpha2": float(a2),
            "S_out": S_final.tolist(),
            "actual_intensity": float(S_final[0]),
            "goal_intensity": float(goal_intensity),
            "reference_intensity": float(I_base),
            "actual_db_relative": actual_db_rel,
        }

    def direct(
        self,
        tp: float,
        ts: float,
        s_in: list[float],
        alpha1: float,
        alpha2: float,
        detector_type: str,
        target_azimuth: float,
        freq_THz: float = 1.0,
        use_case_scenario: str = None,
        angle_offset: float = 0.0,
    ):
        if use_case_scenario in ["golay_monochrom", "golay_thermal"]:
            detector_type = "insensitive"

        model = MuellerAttenuatorModel(Tp=tp, Ts=ts, angle_offset=angle_offset)
        S_in = np.array(s_in)

        S_final = model.forward_advanced(S_in, alpha1, alpha2, detector_type, target_azimuth)

        return {
            "alpha1": alpha1,
            "alpha2": alpha2,
            "S_out": S_final.tolist(),
            "actual_intensity": float(S_final[0]),
            "goal_intensity": float(S_final[0]),
        }
