import glob
import os
import re

import numpy as np
from scipy.optimize import minimize
from scipy.signal import savgol_filter


class TDSSignalProcessor:
    @staticmethod
    def load_td_file(filepath):
        parsed_data = []
        with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
            for line in f:
                parts = line.strip().split()
                if len(parts) >= 2:
                    try:
                        time_val = float(parts[0].replace(",", "."))
                        amp_val = float(parts[1].replace(",", "."))
                        parsed_data.append([time_val, amp_val])
                    except ValueError:
                        continue
        data = np.array(parsed_data)
        time_ps, e_field = data[:, 0], data[:, 1]
        return time_ps, e_field

    @staticmethod
    def compute_spectrum(time_ps, e_field, pad_factor=4):
        # Remove DC component
        e_field = e_field - np.mean(e_field)
        dt = np.mean(np.diff(time_ps))
        n_padded = len(e_field) * pad_factor
        freqs_THz = np.fft.rfftfreq(n_padded, d=dt)
        spectrum = np.fft.rfft(e_field, n=n_padded)
        return freqs_THz, spectrum


# --- Blanco Model Constants and Functions ---
P_EFF_DEFAULT = 15.50e-6  # 15.50 um in meters
D_EFF_DEFAULT = 5.67e-6  # 5.67 um in meters
LOSS_FACTOR_DEFAULT = 0.255  # dB / THz^1.58
LOSS_EXPONENT_DEFAULT = 1.58
ANGLE_OFFSET_DEFAULT = -0.45  # degrees
NOISE_DB_DEFAULT = -45.0  # dB

EPS = 1e-12


def compute_C(m: int, p_over_lambda: float) -> complex:
    """
    Computes C_m parameter for m-th harmonic of Blanco series.
    Includes regularizing imaginary term to prevent division by zero at resonance.
    """
    val = m**2 - p_over_lambda**2
    return np.sqrt(val + 1j * 1e-9)


def safe_log(x: float) -> float:
    return np.log(max(x, EPS))


def compute_A1(p_over_lambda: float, d_over_p: float, N: int = 15) -> float:
    if d_over_p <= 0 or d_over_p >= 1:
        return 1.0
    pi_d_over_lambda = np.pi * d_over_p * p_over_lambda
    log_arg = 1.0 / (np.pi * d_over_p)
    term2 = 0.5 * (pi_d_over_lambda) ** 2 * (safe_log(log_arg) + 0.75)
    sum_m = 0.0
    for m in range(1, N + 1):
        sum_m += 1.0 / compute_C(m, p_over_lambda) - 1.0 / m
    term3 = 0.5 * (pi_d_over_lambda) ** 2 * sum_m
    return 1.0 + term2 + term3


def compute_A2(p_over_lambda: float, d_over_p: float, N: int = 15) -> float:
    if d_over_p <= 0 or d_over_p >= 1:
        return 1.0
    pi_d_over_lambda = np.pi * d_over_p * p_over_lambda
    log_arg = 1.0 / (np.pi * d_over_p)
    term2 = 0.5 * (pi_d_over_lambda) ** 2 * (11.0 / 4.0 - safe_log(log_arg))
    term3 = (1.0 / 24.0) * (pi_d_over_lambda) ** 2
    sum_m = 0.0
    for m in range(1, N + 1):
        sum_m += m - 0.5 / m * (p_over_lambda) ** 2 - compute_C(m, p_over_lambda)
    term4 = -((pi_d_over_lambda) ** 2) * sum_m
    return 1.0 + term2 + term3 + term4


def compute_fa(p_over_lambda: float, d_over_p: float, N: int = 15) -> float:
    if d_over_p <= 0 or d_over_p >= 1:
        return 1e6
    A2 = compute_A2(p_over_lambda, d_over_p, N)
    if abs(A2) < EPS:
        return 1e6
    return 0.5 * p_over_lambda * (np.pi * d_over_p) ** 2 / A2


def compute_fb(p_over_lambda: float, d_over_p: float, N: int = 15) -> float:
    if d_over_p <= 0 or d_over_p >= 1:
        return -1e6
    A1 = compute_A1(p_over_lambda, d_over_p, N)
    A2 = compute_A2(p_over_lambda, d_over_p, N)
    if abs(A2) < EPS or abs(p_over_lambda) < EPS:
        return -1e6
    term1 = 2.0 / p_over_lambda * (1.0 / (np.pi * d_over_p)) ** 2 * A1
    term2 = -p_over_lambda / 4.0 * (np.pi * d_over_p) ** 2 / A2
    return term1 + term2


def compute_fc(p_over_lambda: float, d_over_p: float, N: int = 15) -> float:
    if d_over_p <= 0 or d_over_p >= 1:
        return 0.0
    sum_m = 0.0
    for m in range(1, N + 1):
        sum_m += 1.0 / compute_C(m, p_over_lambda) - 1.0 / m
    log_arg = 1.0 / (np.pi * d_over_p)
    return p_over_lambda * (safe_log(log_arg) + sum_m)


def compute_fd(p_over_lambda: float, d_over_p: float) -> float:
    if d_over_p <= 0 or d_over_p >= 1:
        return 0.0
    return p_over_lambda * (np.pi * d_over_p) ** 2


def compute_t_perp(p_over_lambda: float, d_over_p: float, N: int = 15) -> complex:
    fa = compute_fa(p_over_lambda, d_over_p, N)
    fb = compute_fb(p_over_lambda, d_over_p, N)
    Za = -1j / fa if abs(fa) > EPS else -1e9j
    Zb = -1j / fb if abs(fb) > EPS else -1e9j
    num1 = Za**2 + Za * Zb + (Za**2) * Zb
    den1 = 2.0 * Za + Za**2 + Zb + Za * Zb
    Z1 = num1 / den1 if abs(den1) > EPS else 0j
    Z2 = Za / (1.0 + Za) if abs(1.0 + Za) > EPS else 1.0 + 0j
    num_t = 2.0 * Z1 * Z2
    den_t = (1.0 + Z1) * (Zb + Z2)
    return num_t / den_t if abs(den_t) > EPS else 0j


def compute_t_par(p_over_lambda: float, d_over_p: float, N: int = 15) -> complex:
    fc = compute_fc(p_over_lambda, d_over_p, N)
    fd = compute_fd(p_over_lambda, d_over_p)
    Zc = 1j * fc
    Zd = -1j * fd
    den34 = 1.0 + Zc + Zd
    if abs(den34) < EPS:
        return 0.0
    Z3 = (Zd + 2.0 * Zc * Zd + Zd**2 + Zc) / den34
    Z4 = (Zc + Zc * Zd) / den34
    num_t = 2.0 * Z3 * Z4
    den_t = (1.0 + Z3) * (Zd + Z4) * (1.0 + Zd)
    return num_t / den_t if abs(den_t) > EPS else 0j


def get_blanco_tp_ts(
    freq_THz: float,
    p: float = P_EFF_DEFAULT,
    d: float = D_EFF_DEFAULT,
    loss_factor: float = LOSS_FACTOR_DEFAULT,
    loss_exponent: float = LOSS_EXPONENT_DEFAULT,
) -> tuple[float, float]:
    if freq_THz <= 0:
        return 0.0, 0.0
    c_light = 3e8
    lambda_m = c_light / (freq_THz * 1e12)
    p_over_lambda = p / lambda_m
    d_over_p = d / p

    t_perp = compute_t_perp(p_over_lambda, d_over_p)
    t_par = compute_t_par(p_over_lambda, d_over_p)

    loss_factor_np = loss_factor / 4.343
    exp_loss = np.exp(-0.5 * loss_factor_np * (freq_THz**loss_exponent))

    t_perp_eff = t_perp * exp_loss
    t_par_eff = t_par * exp_loss

    return float(np.abs(t_perp_eff) ** 2), float(np.abs(t_par_eff) ** 2)


class MuellerAttenuatorModel:
    def __init__(
        self,
        Tp=None,
        Ts=None,
        freq_THz=None,
        p=P_EFF_DEFAULT,
        d=D_EFF_DEFAULT,
        loss_factor=LOSS_FACTOR_DEFAULT,
        loss_exponent=LOSS_EXPONENT_DEFAULT,
        angle_offset=0.0,
    ):
        self.angle_offset = angle_offset
        if freq_THz is not None:
            tp_calc, ts_calc = get_blanco_tp_ts(freq_THz, p, d, loss_factor, loss_exponent)
            self.Tp = tp_calc
            self.Ts = ts_calc
        else:
            self.Tp = Tp if Tp is not None else 1.0
            self.Ts = Ts if Ts is not None else 0.0

    def _polarizer_matrix(self):
        m00 = (self.Tp + self.Ts) / 2
        m01 = (self.Tp - self.Ts) / 2
        m22 = np.sqrt(self.Tp * self.Ts)
        return np.array([[m00, m01, 0, 0], [m01, m00, 0, 0], [0, 0, m22, 0], [0, 0, 0, m22]])

    def _ideal_polarizer_matrix(self):
        """Ideal wire-grid polarizer: Tp=1, Ts=0 (no Blanco losses).
        Used to model the TDS detector (photoconductive antenna) which
        projects E-field onto its axis without absorptive losses.
        """
        return np.array([[0.5, 0.5, 0, 0], [0.5, 0.5, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])

    def ideal_rotated_polarizer(self, theta_deg):
        """Rotated ideal polarizer (Tp=1, Ts=0) — for the detector axis."""
        physical_theta = theta_deg - self.angle_offset
        R_inv = self.rotation_matrix(-physical_theta)
        R = self.rotation_matrix(physical_theta)
        M = self._ideal_polarizer_matrix()
        return R_inv @ M @ R

    def rotation_matrix(self, theta_deg):
        th = np.deg2rad(theta_deg * 2)
        c_th, s_th = np.cos(th), np.sin(th)
        R = np.eye(4)
        R[1, 1] = c_th
        R[1, 2] = s_th
        R[2, 1] = -s_th
        R[2, 2] = c_th
        return R

    def rotated_polarizer(self, theta_deg):
        physical_theta = theta_deg - self.angle_offset
        R_inv = self.rotation_matrix(-physical_theta)
        R = self.rotation_matrix(physical_theta)
        M = self._polarizer_matrix()
        return R_inv @ M @ R

    def forward(self, S_in, alpha1, alpha2):
        M1 = self.rotated_polarizer(alpha1)
        M2 = self.rotated_polarizer(alpha2)
        S_out = M2 @ M1 @ S_in
        return S_out

    def forward_advanced(self, S_in, alpha1, alpha2, detector_type, target_azimuth):
        S_out = self.forward(S_in, alpha1, alpha2)
        if detector_type == "sensitive":
            # The TDS detector (photoconductive antenna) is modeled as an
            # ideal polarizer (Tp=1, Ts=0): it projects E-field onto its axis
            # without wire-grid Blanco absorption losses.
            M_det = self.ideal_rotated_polarizer(target_azimuth)
            S_det = M_det @ S_out
            return S_det
        return S_out

    def inverse_advanced(
        self,
        S_in,
        target_metric_mode,
        target_metric_value,
        reference_mode,
        detector_type,
        target_azimuth,
    ):
        I_in = S_in[0]

        # Determine Reference Base Intensity
        if reference_mode == "input":
            I_base = I_in
        elif reference_mode == "zero_angle":
            # Compute I at alpha1=0 (parallel polarizers) — physical maximum
            alpha2_ref = target_azimuth
            S_zero = self.forward_advanced(S_in, 0.0, alpha2_ref, detector_type, target_azimuth)
            I_base = S_zero[0]
        else:  # "parallel" — legacy
            S_par = self.forward(S_in, target_azimuth, target_azimuth)
            if detector_type == "sensitive":
                M_det = self.ideal_rotated_polarizer(target_azimuth)
                S_det = M_det @ S_par
                I_base = S_det[0]
            else:
                I_base = S_par[0]

        # Calculate target transmission ratio
        if target_metric_mode == "transmission":
            tr_ratio = target_metric_value / 100.0
        else:  # attenuation in dB
            tr_ratio = 10 ** (target_metric_value / 10.0)

        goal_intensity = tr_ratio * I_base

        alpha2 = target_azimuth

        def error_func(angle):
            alpha1 = angle[0]
            S_final = self.forward_advanced(S_in, alpha1, alpha2, detector_type, target_azimuth)
            I_out = S_final[0]
            return (I_out - goal_intensity) ** 2

        res = minimize(error_func, x0=[45.0], bounds=[(-90, 90)])
        if res.success:
            return res.x[0], alpha2, goal_intensity, I_base
        else:
            return 0.0, alpha2, goal_intensity, I_base


class THzAttenuatorCalibrator:
    def __init__(self, data_folder):
        self.data_folder = data_folder
        self.dark_spectrum = None
        self.bg_spectra = {}
        self.sample_spectra = {}
        self.freqs = None
        self.calibrated_p = P_EFF_DEFAULT
        self.calibrated_d = D_EFF_DEFAULT
        self.calibrated_loss = LOSS_FACTOR_DEFAULT
        self.calibrated_offset = ANGLE_OFFSET_DEFAULT

    def parse_and_process(self):
        dark_files = glob.glob(os.path.join(self.data_folder, "*dark*.txt"))
        self.dynamic_range = None

        if dark_files:
            dark_specs = []
            for dfile in dark_files:
                t, e = TDSSignalProcessor.load_td_file(dfile)
                if self.freqs is None:
                    self.freqs, spec = TDSSignalProcessor.compute_spectrum(t, e)
                else:
                    _, spec = TDSSignalProcessor.compute_spectrum(t, e)
                dark_specs.append(spec)

            self.dark_spectrum = np.mean(dark_specs, axis=0)

            if len(dark_files) > 1:
                self.noise_std = np.std(dark_specs, axis=0)
            else:
                self.noise_std = None
        else:
            self.dark_spectrum = 0
            self.noise_std = None

        bg_files = glob.glob(os.path.join(self.data_folder, "bg*.txt"))
        for f in bg_files:
            name = os.path.basename(f)
            bg_id_match = re.search(r"bg(\d+)", name)
            if bg_id_match:
                bg_id = bg_id_match.group(1)
                t, e = TDSSignalProcessor.load_td_file(f)
                _, spec = TDSSignalProcessor.compute_spectrum(t, e)
                self.bg_spectra[bg_id] = spec
                if self.freqs is None:
                    self.freqs, _ = TDSSignalProcessor.compute_spectrum(t, e)

        sample_files = glob.glob(os.path.join(self.data_folder, "*_bg*.txt"))
        pattern = re.compile(r"(-?\d+\.?\d*)_bg(\d+)")

        for f in sample_files:
            name = os.path.basename(f)
            match = pattern.search(name)
            if not match:
                continue

            angle_str, bg_id = match.groups()
            angle = float(angle_str)

            t, e = TDSSignalProcessor.load_td_file(f)
            _, spec = TDSSignalProcessor.compute_spectrum(t, e)

            bg_spec = self.bg_spectra.get(bg_id)
            if bg_spec is None:
                continue

            T_power = np.abs(spec - self.dark_spectrum) ** 2 / (
                np.abs(bg_spec - self.dark_spectrum) ** 2 + 1e-12
            )
            if angle not in self.sample_spectra:
                self.sample_spectra[angle] = []
            self.sample_spectra[angle].append(T_power)

        for a in self.sample_spectra:
            self.sample_spectra[a] = np.mean(self.sample_spectra[a], axis=0)

    def extract_calibration_curve(self, freq_target, freq_bandwidth=0.1, noise_method="dark"):
        self.freq_target = freq_target
        if self.freqs is None:
            return np.array([]), np.array([]), None
        mask = (self.freqs >= freq_target - freq_bandwidth / 2) & (
            self.freqs <= freq_target + freq_bandwidth / 2
        )

        angles = []
        transmissions = []
        for angle, T_power_array in sorted(self.sample_spectra.items()):
            mean_T = np.mean(T_power_array[mask])
            angles.append(angle)
            transmissions.append(mean_T)

        dr_db = None
        if len(self.bg_spectra) > 0:
            bg_specs_list = list(self.bg_spectra.values())
            mean_bg_spec = np.mean(bg_specs_list, axis=0)
            bg_spec_power = np.abs(mean_bg_spec) ** 2
            mean_bg_power = np.mean(bg_spec_power[mask])

            if noise_method == "hf":
                hf_mask = self.freqs >= 4.0
                if np.any(hf_mask):
                    hf_noise_level = np.mean(np.abs(mean_bg_spec[hf_mask]))
                    mean_noise_power = hf_noise_level**2
                else:
                    mean_noise_power = 1e-12
            else:
                if hasattr(self, "noise_std") and self.noise_std is not None:
                    noise_power = np.abs(self.noise_std) ** 2
                    mean_noise_power = np.mean(noise_power[mask])
                else:
                    mean_noise_power = 1e-12

            if mean_noise_power > 0:
                dr_db = 10 * np.log10(mean_bg_power / mean_noise_power)

        return np.array(angles), np.array(transmissions), dr_db

    def get_spectral_curves(self, smooth_window=31, smooth_order=3, noise_method="dark"):
        if self.freqs is not None and len(self.freqs) > 10:
            mask = (self.freqs >= 0.05) & (self.freqs <= 2.0)
            f = self.freqs[mask]

            act_win = min(smooth_window, len(f) // 2)
            if act_win > 3:
                if act_win % 2 == 0:
                    act_win += 1
            else:
                act_win = 0

            spectra = {}
            for ang, sp_array in self.sample_spectra.items():
                sp_db = 10 * np.log10(np.clip(sp_array[mask], 1e-10, 1))
                if act_win > 3:
                    sp_db = savgol_filter(sp_db, act_win, smooth_order)
                spectra[str(int(ang))] = sp_db.tolist()

            dr_db = np.full_like(f, 40.0)
            if len(self.bg_spectra) > 0:
                bg_specs_list = list(self.bg_spectra.values())
                mean_bg_spec = np.mean(bg_specs_list, axis=0)
                bg_power = np.abs(mean_bg_spec) ** 2

                if noise_method == "hf":
                    hf_mask = self.freqs >= 4.0
                    if np.any(hf_mask):
                        hf_noise_level = np.mean(np.abs(mean_bg_spec[hf_mask]))
                        noise_power = np.full_like(bg_power, hf_noise_level**2)
                    else:
                        noise_power = np.full_like(bg_power, 1e-12)
                else:
                    if hasattr(self, "noise_std") and self.noise_std is not None:
                        noise_power = np.abs(self.noise_std) ** 2
                    else:
                        noise_power = np.full_like(bg_power, 1e-12)

                with np.errstate(divide="ignore", invalid="ignore"):
                    dr_db_vals = -10 * np.log10(
                        np.clip(
                            bg_power[mask] / np.clip(noise_power[mask], 1e-12, None), 1e-10, None
                        )
                    )
                dr_db = np.nan_to_num(dr_db_vals, nan=-40.0)
                if act_win > 3:
                    dr_db = np.minimum(savgol_filter(dr_db, act_win, smooth_order), 0)

            return f.tolist(), spectra, dr_db.tolist()
        else:
            # Blanco Model Generator for Demo
            freqs = np.linspace(0.1, 2.5, 100)
            angles_to_plot = [0, 20, 30, 40, 50, 60, 70, 80, 90]
            spectra = {}

            p = getattr(self, "calibrated_p", P_EFF_DEFAULT)
            d = getattr(self, "calibrated_d", D_EFF_DEFAULT)
            loss_factor = getattr(self, "calibrated_loss", LOSS_FACTOR_DEFAULT)
            angle_offset = getattr(self, "calibrated_offset", ANGLE_OFFSET_DEFAULT)
            t_noise = 10 ** (NOISE_DB_DEFAULT / 10)

            for a in angles_to_plot:
                angle_rad = np.radians(a - angle_offset)
                spec_db = []
                for f in freqs:
                    tp_f, ts_f = get_blanco_tp_ts(f, p, d, loss_factor, LOSS_EXPONENT_DEFAULT)
                    t_perp_eff = np.sqrt(tp_f)
                    t_par_eff = np.sqrt(ts_f)
                    T = (
                        t_perp_eff * (np.cos(angle_rad) ** 2) + t_par_eff * (np.sin(angle_rad) ** 2)
                    ) ** 2
                    T_with_noise = np.clip(T + t_noise, 1e-12, 1.0)
                    spec_db.append(float(10 * np.log10(T_with_noise)))
                spectra[str(a)] = spec_db

            dr_db = []
            for f in freqs:
                dr = 60.0 - 15.0 * f
                dr_db.append(max(dr, 10.0))
            return freqs.tolist(), spectra, dr_db

    def fit_physical_parameters(self, angles, transmissions):
        freq_target = getattr(self, "freq_target", 1.0)
        t_noise = 10 ** (NOISE_DB_DEFAULT / 10)

        if len(angles) < 2 or (self.freqs is not None and len(self.freqs) < 10):
            self.calibrated_p = P_EFF_DEFAULT
            self.calibrated_d = D_EFF_DEFAULT
            self.calibrated_loss = LOSS_FACTOR_DEFAULT
            self.calibrated_offset = ANGLE_OFFSET_DEFAULT

            Tp_opt, Ts_opt = get_blanco_tp_ts(
                freq_target,
                P_EFF_DEFAULT,
                D_EFF_DEFAULT,
                LOSS_FACTOR_DEFAULT,
                LOSS_EXPONENT_DEFAULT,
            )
            return Tp_opt, Ts_opt, ANGLE_OFFSET_DEFAULT

        def error_params(params):
            p_um, d_um, loss_val, alpha0 = params[0], params[1], params[2], params[3]
            if p_um < 5.0 or p_um > 30.0:
                return 1e8
            if d_um < 1.0 or d_um > p_um:
                return 1e8
            if loss_val < 0.0 or loss_val > 2.0:
                return 1e8
            if abs(alpha0) > 10.0:
                return 1e8

            p_m = p_um * 1e-6
            d_m = d_um * 1e-6

            tp_blanco, ts_blanco = get_blanco_tp_ts(
                freq_target, p_m, d_m, loss_val, LOSS_EXPONENT_DEFAULT
            )
            t_perp_val = np.sqrt(tp_blanco)
            t_par_val = np.sqrt(ts_blanco)

            err = 0.0
            for i, a_rotated in enumerate(angles):
                rad = np.deg2rad(a_rotated - alpha0)
                # Scenario A
                T_model = (
                    t_perp_val * (np.cos(rad) ** 2) + t_par_val * (np.sin(rad) ** 2)
                ) ** 2 + t_noise

                weight = 1.0 / (transmissions[i] + 0.002)
                if abs(a_rotated - 90.0) < 1.0:
                    weight *= 120.0
                elif abs(a_rotated - 0.0) < 1.0:
                    weight *= 10.0

                err += weight * (T_model - transmissions[i]) ** 2
            return err

        p0 = [P_EFF_DEFAULT * 1e6, D_EFF_DEFAULT * 1e6, LOSS_FACTOR_DEFAULT, ANGLE_OFFSET_DEFAULT]
        res = minimize(error_params, x0=p0, method="Nelder-Mead")

        self.calibrated_p = res.x[0] * 1e-6
        self.calibrated_d = res.x[1] * 1e-6
        self.calibrated_loss = res.x[2]
        self.calibrated_offset = res.x[3]

        Tp_opt, Ts_opt = get_blanco_tp_ts(
            freq_target,
            self.calibrated_p,
            self.calibrated_d,
            self.calibrated_loss,
            LOSS_EXPONENT_DEFAULT,
        )
        return Tp_opt, Ts_opt, self.calibrated_offset
