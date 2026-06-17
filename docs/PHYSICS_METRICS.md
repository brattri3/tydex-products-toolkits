# Physics Metrics & Performance Indicators

## Overview
The Polarization Toolkit uses several key metrics to evaluate the quality of an optical system design. These metrics help determine if the system meets the target polarization state across the required spectral range and how robust it is to manufacturing tolerances.

---

## 1. RMS Ellipticity (RMS)
**Definition:** Root Mean Square deviation of the output ellipticity from the target value across the selected spectrum.
- **Physical Sense:** It represents the "average error" of the device. If you want circular polarization (ellipticity = 1), but the system produces 0.99 at some wavelengths and 1.01 at others, RMS captures this variance.
- **Thresholds:**
    - **Excellent (< 0.005):** Practically perfect conversion for high-precision optics.
    - **Good (< 0.05):** Standard industrial grade. Visible spectral ripples might be present but acceptable.
    - **Critical (> 0.05):** Poor performance. The device fails to maintain the target state.

## 2. Bandwidth (Δλ)
**Definition:** The percentage of the spectral range where the error is below a defined threshold (standard is ±0.05 in ellipticity).
- **Physical Sense:** Shows how "achromatic" the device is. For a perfect achromatic waveplate, this should be 100%.
- **Thresholds:**
    - **Excellent (> 90%):** Flat response across nearly the entire range.
    - **Acceptable (> 50%):** Device works in the central part of the range but degrades at the edges.
    - **Narrowband (< 50%):** The device behaves more like a monochromatic waveplate.

## 3. Stability Index (Sensitivity)
**Definition:** The sensitivity of the system's performance to small angular misalignments of the individual plates (calculated for ±0.5° error).
- **Physical Sense:** High stability means the device is "easy to assemble." Low stability means even a microscopic error in plate orientation will ruin the output polarization.
- **Expectation:** Generally, the lower the index, the better. Complex multi-plate systems often sacrifice stability for bandwidth.

## 4. Purity Penalty
**Definition:** A measure of how much the output deviates from a purely polarized state (specifically, its proximity to a unitary rotation matrix).
- **Physical Sense:** In ideal non-absorbing crystals, this should be very low. Large values indicate non-physical or numerically unstable configurations, or potential parasitic effects.
- **Standard:** Should be kept below 0.01 for physical validity.

---

## Classification: Mandatory vs. Situational

To keep the interface clean, metrics are divided into two categories:

### 1. Mandatory (Core) Metrics - Always Visible
| Metric | Purpose | Importance |
| :--- | :--- | :--- |
| **RMS Ellipticity** | Accuracy | **Critical.** Primary target of any design. |
| **Bandwidth (Δλ)** | Utility | **High.** Determines how versatile the device is. |
| **Stability Index** | Manufacturing | **High.** Predicts production yield and alignment ease. |

### 2. Situational (Advanced) Metrics - Optional / Toggleable
| Metric | Purpose | Context |
| :--- | :--- | :--- |
| **Purity Penalty** | Diagnostics | Numerical stability check. High values signal model errors. |
| **Diattenuation** (Planned) | Real Physics | Crucial for lossy materials or high-angle incidence. |
| **Condition Number** (Planned) | Research | Used in polarimetry to evaluate noise robustness. |

---

## physicist's Commentary
> "In optical design, we live in a world of trade-offs. You rarely get high bandwidth and high stability simultaneously. By separating core metrics from situational ones, we allow the engineer to focus on the 'What' (Accuracy/Bandwidth) while keeping the 'How' (Stability/Diattenuation) available for the final production review."

---

## Future Metrics (Roadmap)
- **Diattenuation:** Measure of the maximum difference in transmission between two orthogonal polarization states. Crucial for high-loss or selective materials.
- **Condition Number:** Evaluates the signal-to-noise ratio in polarimetric measurements.

## Usage Scenarios
1. **Achromatic Design:** Prioritize high **Bandwidth** and low **RMS**. Use for broad-spectrum sources (e.g., THz spectrometers).
2. **Precision Monochromatics:** Prioritize absolute **RMS** and **Purity**. Use for laser-based applications where the wavelength is fixed.
3. **Mass Production:** Prioritize **Stability Index**. Ensures that manufacturing variations won't lead to high rejection rates.
