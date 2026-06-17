# THz Precision Attenuator Studio: Technical Documentation

## 1. Overview
The **THz Precision Attenuator Studio** is a specialized module designed for the calibration and control of high-precision terahertz attenuators based on rotating polarizers. It allows users to process raw TDS (Time-Domain Spectroscopy) data, extract the physical characteristics of the polarizers, and solve the inverse problem for precise attenuation control.

---

## 2. Core Algorithms

### 2.1 Spectral Data Processing
The system processes input `.txt` or `.da` files from THz-TDS systems.
- **Time-to-Frequency Conversion**: A Fast Fourier Transform (FFT) is applied with a padding factor of 4 to improve spectral resolution.
- **Baseline Subtraction**: The "Dark Signal" (blocked beam) is subtracted from both the background (BG) and sample signals to eliminate electronic noise and offsets.
- **Transmission Calculation**: 
  $$T(\omega) = \frac{|E_{sample}(\omega) - E_{dark}(\omega)|^2}{|E_{bg}(\omega) - E_{dark}(\omega)|^2}$$
- **Averaging**: Multiple measurements at the same angle are automatically grouped and averaged to reduce stochastic noise.

### 2.2 Calibration & Physical Modeling
Calibration determines the non-ideal properties of the attenuator's internal polarizers.
- **Target Extraction**: Transmission is averaged over a user-defined window $[f_0 - \Delta f/2, f_0 + \Delta f/2]$.
- **Extended Malus Law**: The model fits experimental data using a modified Malus Law:
  $$T(\alpha) = T_p \cos^2(\alpha - \alpha_0) + T_s \sin^2(\alpha - \alpha_0)$$
  - **$T_p$ (Intrinsic Transmission)**: The maximum possible transmission of the polarizer pair.
  - **$T_s$ (Extinction Leakage)**: The residual transmission when polarizers are crossed (minimum).
  - **$\alpha_0$ (Angular Offset)**: Represents the installation error (misalignment of the polarizer's grid axis relative to the rotator's zero position).

### 2.3 Dynamic Range (DR) Evaluation
Two methods are available for determining the signal-to-noise limit:
1. **Dark Signal Method**: DR is calculated as the ratio of the background spectral power to the standard deviation of the dark measurements.
2. **High-Frequency (HF) Noise Floor**: The noise level is estimated as the mean spectral amplitude at frequencies above 4 THz, where the THz-TDS signal is physically negligible.

### 2.4 Inverse Problem Solver
Determines the required rotation angles ($\alpha_1, \alpha_2$) to achieve a target attenuation for a specific input polarization state.
- **Formalism**: Mueller Matrix Calculus.
- **Optimization**: Uses the **Nelder-Mead** simplex algorithm to minimize the error between the simulated output intensity and the target transmission goal.
- **Projection Control**: The user sets a target "Output Projection Azimuth", which defines the plane of polarization for the transmitted beam.

---

## 3. User Interface Description

### 3.1 Spectral Attenuation Map (Main Chart)
Visualizes the attenuation (in dB) across the entire THz spectrum for different polarizer angles.
- **Folded Angles**: For clarity, the UI "folds" positive and negative measurements ($20^\circ$ and $-20^\circ$ for example) by averaging them into a single absolute angle trace.
- **Dynamic Range overlay**: A dashed line indicates the estimated measurement limit (noise floor).

### 3.2 Angular Transmission Model
A secondary chart focused on the selected frequency index.
- **Theory vs Experiment**: Overlays the fitted Malus Law curve on individual experimental points.
- **Folding Mode**: Shows data from 0 to 90 degrees. If an angular offset $\alpha_0$ exists, the "folded" theory represents the averaged response $(\text{Theory}(+\alpha) + \text{Theory}(-\alpha)) / 2$.

### 3.3 Solver Settings Sidebar
- **Input Polarization**:
  - **Physical Mode**: Define intensity ($S_0$), Degree of Polarization (DOP), Azimuth ($\psi$), and Ellipticity ($\chi$).
  - **Stokes Mode**: Direct entry of the 4 Stokes parameters.
- **Target Objectives**: UI for setting the desired transmission coefficient (0.0 to 1.0) and the final exit polarization plane.

### 3.4 Calibration Status
Displays the computed physical constants ($T_p, T_s, \alpha_0$) and the peak Dynamic Range for the current frequency setting.

---

## 4. Operating Procedures

1. **Data Upload**: Place measurement logs in the data folder. Files should follow the naming convention `angle_bgID.txt` (e.g., `45_bg1.txt`).
2. **Frequency Selection**: Adjust the **Central Frequency** slider to the region of interest for your experiment.
3. **Model Verification**: Check the "Angular Transmission Model" chart. If the experimental points deviate significantly from the theoretical line, check for polarizer quality or alignment issues ($\alpha_0$ indicator).
4. **Inverse Solving**: Enter the polarization state of your source, set the desired attenuation, and click **SOLVE INVERSE PROBLEM** to get motor coordinates.
