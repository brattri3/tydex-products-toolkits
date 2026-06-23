import os
import re
import glob
import numpy as np
from scipy.optimize import minimize
from scipy.signal import savgol_filter
import matplotlib.pyplot as plt

class TDSSignalProcessor:
    @staticmethod
    def load_td_file(filepath):
        parsed_data = []
        with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
            for line in f:
                parts = line.strip().split()
                if len(parts) >= 2:
                    try:
                        time_val = float(parts[0].replace(',', '.'))
                        amp_val = float(parts[1].replace(',', '.'))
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

class MuellerAttenuatorModel:
    def __init__(self, Tp=1.0, Ts=0.0):
        self.Tp = Tp
        self.Ts = Ts

    def _polarizer_matrix(self):
        m00 = (self.Tp + self.Ts) / 2
        m01 = (self.Tp - self.Ts) / 2
        m22 = np.sqrt(self.Tp * self.Ts)
        return np.array([
            [m00, m01, 0, 0],
            [m01, m00, 0, 0],
            [0, 0, m22, 0],
            [0, 0, 0, m22]
        ])

    def rotation_matrix(self, theta_deg):
        th = np.deg2rad(theta_deg * 2)
        c_th, s_th = np.cos(th), np.sin(th)
        R = np.eye(4)
        R[1,1] = c_th
        R[1,2] = s_th
        R[2,1] = -s_th
        R[2,2] = c_th
        return R

    def rotated_polarizer(self, theta_deg):
        R_inv = self.rotation_matrix(-theta_deg)
        R = self.rotation_matrix(theta_deg)
        M = self._polarizer_matrix()
        return R_inv @ M @ R

    def forward(self, S_in, alpha1, alpha2):
        M1 = self.rotated_polarizer(alpha1)
        M2 = self.rotated_polarizer(alpha2)
        S_out = M2 @ M1 @ S_in
        return S_out

    def forward_advanced(self, S_in, alpha1, alpha2, detector_type, target_azimuth):
        S_out = self.forward(S_in, alpha1, alpha2)
        if detector_type == 'sensitive':
            M_det = self.rotated_polarizer(target_azimuth)
            S_det = M_det @ S_out
            return S_det
        return S_out

    def inverse_advanced(self, S_in, target_metric_mode, target_metric_value, reference_mode, detector_type, target_azimuth):
        I_in = S_in[0]
        
        # Determine Reference Base Intensity
        if reference_mode == 'input':
            I_base = I_in
        else:
            # Parallel rotators: alpha1 = target_azimuth, alpha2 = target_azimuth (to align with output)
            # Or alpha1 = target_azimuth, alpha2 = target_azimuth. Let's just assume simple 0 degrees if not specified, 
            # usually parallel means alpha1 = alpha2 = target_azimuth.
            S_par = self.forward(S_in, target_azimuth, target_azimuth)
            if detector_type == 'sensitive':
                M_det = self.rotated_polarizer(target_azimuth)
                S_det = M_det @ S_par
                I_base = S_det[0]
            else:
                I_base = S_par[0]
        
        # Calculate target transmission ratio
        if target_metric_mode == 'transmission':
            tr_ratio = target_metric_value / 100.0
        else: # attenuation in dB
            tr_ratio = 10 ** (target_metric_value / 10.0)
            
        goal_intensity = tr_ratio * I_base

        alpha2 = target_azimuth
        
        def error_func(angle):
            alpha1 = angle[0]
            S_final = self.forward_advanced(S_in, alpha1, alpha2, detector_type, target_azimuth)
            I_out = S_final[0]
            return (I_out - goal_intensity)**2

        res = minimize(error_func, x0=[45.0], bounds=[(-90, 90)])
        if res.success:
            return res.x[0], alpha2, goal_intensity
        else:
            # fallback to 0
            return 0.0, alpha2, goal_intensity


class THzAttenuatorCalibrator:
    def __init__(self, data_folder):
        self.data_folder = data_folder
        self.dark_spectrum = None
        self.bg_spectra = {}
        self.sample_spectra = {}
        self.freqs = None
        
    def parse_and_process(self):
        dark_files = glob.glob(os.path.join(self.data_folder, '*dark*.txt'))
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
                
            # Mean dark spectrum for subtracting baseline
            self.dark_spectrum = np.mean(dark_specs, axis=0)
            
            # If multiple dark files exist, compute dynamic range (based on std dev of noise)
            if len(dark_files) > 1:
                # DR ~ var(sample) / var(noise) or just based on std
                noise_std = np.std(dark_specs, axis=0)
                # We will pick a nominal dynamic range ~ 1 / mean(noise_std) or something 
                # similar depending on the bg spectra, but for now we store the noise standard deviation 
                # Let's save a placeholder or average DR across all frequencies:
                # We need bg to properly calculate DR, so we just set a flag or calculate later.
                self.noise_std = noise_std
            else:
                self.noise_std = None
        else:
            self.dark_spectrum = 0
            self.noise_std = None

        bg_files = glob.glob(os.path.join(self.data_folder, 'bg*.txt'))
        for f in bg_files:
            name = os.path.basename(f)
            bg_id_match = re.search(r'bg(\d+)', name)
            if bg_id_match:
                bg_id = bg_id_match.group(1)
                t, e = TDSSignalProcessor.load_td_file(f)
                _, spec = TDSSignalProcessor.compute_spectrum(t, e)
                self.bg_spectra[bg_id] = spec
                if self.freqs is None:
                    self.freqs, _ = TDSSignalProcessor.compute_spectrum(t, e)

        sample_files = glob.glob(os.path.join(self.data_folder, '*_bg*.txt'))
        pattern = re.compile(r'(-?\d+\.?\d*)_bg(\d+)')
        
        for f in sample_files:
            name = os.path.basename(f)
            match = pattern.search(name)
            if not match: continue
            
            angle_str, bg_id = match.groups()
            angle = float(angle_str)
            
            t, e = TDSSignalProcessor.load_td_file(f)
            _, spec = TDSSignalProcessor.compute_spectrum(t, e)
            
            bg_spec = self.bg_spectra.get(bg_id)
            if bg_spec is None:
                continue
                
            T_power = np.abs(spec - self.dark_spectrum)**2 / (np.abs(bg_spec - self.dark_spectrum)**2 + 1e-12)
            if angle not in self.sample_spectra:
                self.sample_spectra[angle] = []
            self.sample_spectra[angle].append(T_power)
            
        for a in self.sample_spectra:
            self.sample_spectra[a] = np.mean(self.sample_spectra[a], axis=0)

    def extract_calibration_curve(self, freq_target, freq_bandwidth=0.1, noise_method='dark'):
        if self.freqs is None:
            return np.array([]), np.array([]), None
        mask = (self.freqs >= freq_target - freq_bandwidth/2) & (self.freqs <= freq_target + freq_bandwidth/2)
        
        angles = []
        transmissions = []
        for angle, T_power_array in sorted(self.sample_spectra.items()):
            mean_T = np.mean(T_power_array[mask])
            angles.append(angle)
            transmissions.append(mean_T)
            
        # Optional: Calculate an estimated dynamic range at this frequency using bg and noise_std
        dr_db = None
        if len(self.bg_spectra) > 0:
            bg_specs_list = list(self.bg_spectra.values())
            mean_bg_spec = np.mean(bg_specs_list, axis=0)
            bg_spec_power = np.abs(mean_bg_spec)**2
            mean_bg_power = np.mean(bg_spec_power[mask])

            if noise_method == 'hf':
                hf_mask = self.freqs >= 4.0
                if np.any(hf_mask):
                    hf_noise_level = np.mean(np.abs(mean_bg_spec[hf_mask]))
                    mean_noise_power = hf_noise_level**2
                else:
                    mean_noise_power = 1e-12
            else:
                if hasattr(self, 'noise_std') and self.noise_std is not None:
                    noise_power = np.abs(self.noise_std)**2
                    mean_noise_power = np.mean(noise_power[mask])
                else:
                    mean_noise_power = 1e-12

            if mean_noise_power > 0:
                 # Standard DR calculation (power ratio in dB)
                 dr_db = 10 * np.log10(mean_bg_power / mean_noise_power)
                 
        return np.array(angles), np.array(transmissions), dr_db
        
    def get_spectral_curves(self, smooth_window=31, smooth_order=3, noise_method='dark'):
        if self.freqs is not None and len(self.freqs) > 10:
            # Real FFT data extraction
            # More conservative lower bound to avoid source spikes and artifacts near DC
            mask = (self.freqs >= 0.05) & (self.freqs <= 2.0)
            f = self.freqs[mask]
            
            # Determine actual window size for smoothing
            act_win = min(smooth_window, len(f) // 2)
            if act_win > 3:
                if act_win % 2 == 0: act_win += 1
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
                 bg_power = np.abs(mean_bg_spec)**2

                 if noise_method == 'hf':
                     hf_mask = self.freqs >= 4.0
                     if np.any(hf_mask):
                         hf_noise_level = np.mean(np.abs(mean_bg_spec[hf_mask]))
                         noise_power = np.full_like(bg_power, hf_noise_level**2)
                     else:
                         noise_power = np.full_like(bg_power, 1e-12)
                 else:
                     if hasattr(self, 'noise_std') and self.noise_std is not None:
                         noise_power = np.abs(self.noise_std)**2
                     else:
                         noise_power = np.full_like(bg_power, 1e-12)

                 with np.errstate(divide='ignore', invalid='ignore'):
                     dr_db_vals = -10 * np.log10(np.clip(bg_power[mask] / np.clip(noise_power[mask], 1e-12, None), 1e-10, None))
                 dr_db = np.nan_to_num(dr_db_vals, nan=-40.0)
                 if act_win > 3:
                     dr_db = np.minimum(savgol_filter(dr_db, act_win, smooth_order), 0)
                 
            return f.tolist(), spectra, dr_db.tolist()
        else:
            # MOCKUP GENERATOR FOR DEMO
            freqs = np.linspace(0.1, 1.5, 100)
            angles_to_plot = [20, 30, 40, 50, 60, 70, 80, 90]
            spectra = {}
            Tp = 0.95
            Ts = 0.005 # Realistic nonzero leakage
            for a in angles_to_plot:
                rad = np.deg2rad(a)
                base_t = Tp * (np.cos(rad)**4) + Ts * (np.sin(rad)**4)
                noise = np.random.normal(0, 0.001, len(freqs)) * (1.5 - freqs)
                t_spectrum_linear = np.clip(base_t + noise, 1e-6, 1)
                
                if a >= 80: # Subtly increase transmission at high freq due to grid leakage
                    t_spectrum_linear += 0.003 * freqs**2
                    
                spectra[str(a)] = (10 * np.log10(t_spectrum_linear)).tolist()
            
            dr_mock = -45.0 - 5.0 * np.sin(freqs*3) + 10.0 * (freqs - 0.1)
            dr_mock = dr_mock + np.random.normal(0, 0.8, len(freqs))
            return freqs.tolist(), spectra, dr_mock.tolist()

    def fit_physical_parameters(self, angles, transmissions):
        if len(angles) < 2 or (self.freqs is not None and len(self.freqs) < 10):
            return 0.95, 0.005, 0.0
        
        def error_params(params):
            Tp, Ts, alpha0 = params[0], params[1], params[2]
            if Tp < 0 or Ts < 0 or Ts > Tp or Tp > 1.0: return np.inf
            
            err = 0
            for i, a_rotated in enumerate(angles):
                # Simple Malus Law with offset
                rad = np.deg2rad(a_rotated - alpha0)
                T_model = Tp * (np.cos(rad)**4) + Ts * (np.sin(rad)**4)
                
                # Base weight to balance linear vs decibel space scale disparities.
                # Adding 0.002 prevents division by zero and stabilizes low-transmission regimes.
                weight = 1.0 / (transmissions[i] + 0.002)
                
                # Assign the highest weight to the point at 90 degrees to clamp Ts to physical values
                if abs(a_rotated - 90.0) < 1.0:
                    weight *= 120.0
                elif abs(a_rotated - 0.0) < 1.0:
                    weight *= 10.0
                
                err += weight * (T_model - transmissions[i])**2
            return err
            
        p0 = [max(0, np.max(transmissions)), max(0, np.min(transmissions)), 0.0]
        res = minimize(error_params, x0=p0, method='Nelder-Mead')
        
        return res.x[0], res.x[1], res.x[2]
