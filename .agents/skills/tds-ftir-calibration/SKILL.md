---
name: tds-ftir-calibration
description: Domain knowledge for processing experimental THz Time-Domain Spectroscopy (TDS) and FTIR data, baseline subtraction, and wire-grid fitting.
---

# TDS & FTIR Spectroscopy Calibration Skill

Use this skill when developing or analyzing experimental spectroscopy algorithms in `toolkits/` and `core/polarization_engine/analysis/`.

## 1. TDS Signal Processing Pipeline
1. **Raw Time-Domain Waveform**: Load $E(t)$ vs delay time (ps).
2. **Noise Subtraction**: Average multiple dark runs (`dark_1.txt` .. `dark_N.txt`) and subtract from sample/background scans.
3. **Time Windowing**: Apply Hann or Gaussian window centered on the main THz pulse to eliminate Fabry-Pérot internal reflections from substrate boundaries.
4. **FFT Transformation**: Convert $E(t) \to \tilde{E}(\omega)$ via `np.fft.rfft`.
5. **Power Transmission**:
   $$T(\omega) = \frac{|\tilde{E}_{sample}(\omega) - \tilde{E}_{dark}(\omega)|^2}{|\tilde{E}_{bg}(\omega) - \tilde{E}_{dark}(\omega)|^2}$$

## 2. Wire-Grid Attenuator Calibration
- Extract transmission at key frequencies ($\nu_0$).
- Fit intrinsic parameters (period $p_{eff}$, wire diameter $d_{eff}$, substrate loss $\alpha_0$) using Nelder-Mead optimization (`scipy.optimize.minimize(..., method='Nelder-Mead')`).
