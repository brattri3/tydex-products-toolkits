# Physics Metrics & Analysis Pipeline Survey Report

**Explorer:** Survey Explorer 2 (Physics Metrics & Analysis Pipeline)  
**Date:** 2026-08-27  
**Working Directory:** `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_2`  
**Target Milestone:** Advanced Matrix Calculations (Mueller) & New Physics Metrics (Condition Number, Diattenuation)

---

## 1. Observation

A detailed investigation was conducted into `core/polarization_engine/analysis/metrics.py`, `core/polarization_engine/jones.py`, `core/polarization_engine/stokes.py`, `core/polarization_engine/objectives.py`, `core/polarization_engine/engine.py`, `core/api/models.py`, `core/api/routers/polarization.py`, and corresponding backend unit tests (`tests/unit/backend/test_metrics.py`).

### 1.1 Existing Metrics in `core/polarization_engine/analysis/metrics.py`
In `core/polarization_engine/analysis/metrics.py`, the primary entry point is:
```python
def calculate_full_metrics(angles_deg: NDArray, task: OptimizationTask) -> dict[str, float]:
```
- **Inputs Received:**
  - `angles_deg`: `NDArray` representing the fast-axis azimuth angles (in degrees) for the waveplates in the stack.
  - `task`: `OptimizationTask` (immutable dataclass defined in `core/polarization_engine/models.py`) containing:
    - `thicknesses_um`: `NDArray` (plate thicknesses in $\mu\text{m}$)
    - `wavelengths_um`: `NDArray` (spectral calculation grid)
    - `v_in_jones`: `NDArray` (complex input Jones vector $[E_x, E_y]$, shape `(2,)`)
    - `target_azimuth_deg`: `float`
    - `target_ellipticity`: `float`
    - `target_az_dev`: `float`
    - `target_ell_dev`: `float`
    - `analysis_range`: `tuple[float, float]` ($[\lambda_{\min}, \lambda_{\max}]$)
    - `dn_values`: `NDArray` (precalculated birefringence dispersion)
- **Current Internal Pipeline in `calculate_full_metrics`:**
  1. Computes system Jones matrix stack across wavelengths:
     `m_sys_stack = get_system_matrix(task.thicknesses_um, angles_rad, wls, dn_precalc=task.dn_values)` $\rightarrow$ shape $(N, 2, 2)$.
  2. Applies Jones transformation to input vector:
     `v_out_stack = np.einsum("nij,j->ni", m_sys_stack, task.v_in_jones)` $\rightarrow$ shape $(N, 2)$.
  3. Converts output Jones vectors to normalized Stokes vectors:
     `stokes_stack = jones_to_stokes(v_out_stack)` $\rightarrow$ shape $(N, 3)$ ($[s_1, s_2, s_3]$ normalized by $s_0$).
  4. Extracts geometric polarization parameters:
     `azs, ells = get_params_from_stokes(stokes_stack)` $\rightarrow$ shape $(N,), (N,)$.
  5. Computes purity penalty per wavelength:
     `purity_vals = np.abs(m_sys_stack[:, 0, 1] - m_sys_stack[:, 1, 0])` $\rightarrow$ shape $(N,)$.
  6. Filters to the user's active analysis range ($\lambda_{\min} \le \lambda \le \lambda_{\max}$).
  7. Evaluates scalar performance summary metrics:
     - `rms_ell`: Root-mean-square error in ellipticity relative to `target_ellipticity`.
     - `rms_az`: Root-mean-square cyclic error in azimuth (using $2 - 2\cos(2(\psi - \psi_{\text{tgt}}))$ metric).
     - `avg_az_err_deg`: Mean angular error in degrees ($0.5 \arccos(1 - 0.5 \langle err\_az \rangle)$).
     - `avg_purity`: Mean rotational non-ideality / cross-talk ($|M_{01} - M_{10}|$).
     - `bandwidth_ell`: Percentage of working wavelengths meeting $|ell - target\_ell| < target\_ell\_dev$.
     - `bandwidth_az`: Percentage of working wavelengths meeting azimuth tolerance (with sigmoid smoothing for $<0.1^\circ$).
     - `bandwidth_pct`: Arithmetic mean of `bandwidth_ell` and `bandwidth_az`.
     - `stability_index`: Mean increase in `rms_ell` under $+0.5^\circ$ perturbation across each waveplate angle.
- **Current Dictionary Returned:**
  ```python
  return {
      "rms_ell": rms_ell,
      "rms_az": rms_az,
      "avg_az_err_deg": avg_az_err_deg,
      "avg_purity": avg_purity,
      "bandwidth_ell": bandwidth_ell,
      "bandwidth_az": bandwidth_az,
      "bandwidth_pct": (bandwidth_ell + bandwidth_az) / 2.0,
      "stability_index": float(max(0.0, stability_penalty / len(angles_deg))),
  }
  ```

### 1.2 Other Functions in `metrics.py`
- `calculate_reachability_cloud(task, n_samples, wavelength_um)`: Monte Carlo sampling of reachable Poincaré sphere coordinates $(s_1, s_2, s_3)$.
- `get_spectral_arrays(angles_deg, task, wl_grid)`: Computes spectral curves for UI plotting (`stokes`, `wavelengths`, `ellipticity`, `azimuth`, `retardation`, `eoa`, `transmission`, `poincare_path`).
- `get_state_at_wavelength(angles_deg, task, wl)`: Returns output Jones vector for a single wavelength.

### 1.3 Optimization Loss Function Decoupling
In `core/polarization_engine/objectives.py` and `core/polarization_engine/solver.py`:
- `loss_transformation` and `loss_component` evaluate `CompositeObjective.evaluate(m_sys_stack, task.v_in_jones)`.
- The objective hierarchy consists of:
  - `TargetStateObjective`
  - `TargetEllipticityObjective`
  - `TargetAzimuthObjective`
  - `PurityObjective`
  - `ComponentRetardationObjective`
  - `ComponentEOAObjective`
  - `SpectralFlatnessObjective`
  - `RobustnessObjective`
- `calculate_full_metrics` is **never called** inside the optimizer inner loops. It is invoked only post-optimization in `engine.py` (`PolarizationEngine.run_inverse_task` and `PolarizationEngine.run_direct_task`) to populate telemetry and UI display dictionaries.

---

## 2. Logic Chain

### 2.1 Mathematical Formulation of Condition Number ($\kappa$)
- **Physical Interpretation:**
  The condition number $\kappa(J)$ of a $2 \times 2$ complex Jones matrix $J$ (or system matrix $M_{\text{sys}}$) quantifies the amplification of noise/uncertainty and the degree of anisotropy/polarizing selectivity in the optical transformation:
  $$\kappa(J) = \frac{\sigma_{\max}(J)}{\sigma_{\min}(J)} = \|J\|_2 \cdot \|J^{-1}\|_2$$
  where $\sigma_{\max} \ge \sigma_{\min} \ge 0$ are the singular values of $J$.
- **Vectorized Computation:**
  Given a stack of system Jones matrices $M_{\text{sys}}(\lambda)$ of shape $(N, 2, 2)$:
  ```python
  def calculate_condition_number(j_stack: NDArray) -> NDArray:
      # j_stack shape: (N, 2, 2) or (2, 2)
      is_single = j_stack.ndim == 2
      stack = j_stack[np.newaxis, ...] if is_single else j_stack
      # SVD returns singular values in descending order: s[:, 0] = sigma_max, s[:, 1] = sigma_min
      s = np.linalg.svd(stack, compute_uv=False)
      s_max = s[:, 0]
      s_min = s[:, 1]
      
      # Protect against division by zero for singular/degenerate matrices
      eps = 1e-12
      cond = np.where(s_min > eps, s_max / s_min, np.inf)
      return float(cond[0]) if is_single else cond
  ```
  Alternatively, `np.linalg.cond(stack)` directly calculates the 2-norm condition number for arbitrary batch dimensions in NumPy.
- **Edge Cases & Behavior:**
  1. **Unitary / Pure Retarder System ($J^\dagger J = I$):**
     Singular values are $\sigma_1 = \sigma_2 = 1.0 \implies \kappa = 1.0$. This is the theoretical minimum condition number.
  2. **Ideal Polarizer ($J = \begin{pmatrix} 1 & 0 \\ 0 & 0 \end{pmatrix}$):**
     Singular values are $\sigma_1 = 1.0, \sigma_2 = 0.0 \implies \kappa = \infty$ (`np.inf` / `float('inf')`).
  3. **Partial Polarizer / Diattenuating Element ($\tau_x \ne \tau_y > 0$):**
     $\kappa = \frac{\max(\tau_x, \tau_y)}{\min(\tau_x, \tau_y)} \in (1.0, \infty)$.
  4. **Degenerate / Total Extinction ($J = 0$):**
     $\sigma_1 = \sigma_2 = 0 \implies \kappa = \infty$ (`np.inf`).

### 2.2 Mathematical Formulation of 4x4 Mueller Matrix & Diattenuation ($D$)
- **Jones-to-Mueller Conversion:**
  For any $2 \times 2$ Jones matrix $J = \begin{pmatrix} j_{00} & j_{01} \\ j_{10} & j_{11} \end{pmatrix}$, the corresponding $4 \times 4$ real Mueller matrix $M$ is defined via the Pauli matrix basis:
  $$M_{k, l} = \frac{1}{2} \operatorname{Tr}\left( \sigma_k J \sigma_l J^\dagger \right) \quad (k, l \in \{0, 1, 2, 3\})$$
  Vectorized element formulas for shape $(N, 4, 4)$ or $(4, 4)$:
  $$\begin{aligned}
  M_{00} &= \frac{1}{2}\left(|j_{00}|^2 + |j_{01}|^2 + |j_{10}|^2 + |j_{11}|^2\right) \\
  M_{01} &= \frac{1}{2}\left(|j_{00}|^2 - |j_{01}|^2 + |j_{10}|^2 - |j_{11}|^2\right) \\
  M_{02} &= \operatorname{Re}\left(j_{00} j_{01}^* + j_{10} j_{11}^*\right) \\
  M_{03} &= \operatorname{Im}\left(j_{00} j_{01}^* + j_{10} j_{11}^*\right) \\
  M_{10} &= \frac{1}{2}\left(|j_{00}|^2 + |j_{01}|^2 - |j_{10}|^2 - |j_{11}|^2\right) \\
  M_{11} &= \frac{1}{2}\left(|j_{00}|^2 - |j_{01}|^2 - |j_{10}|^2 + |j_{11}|^2\right) \\
  M_{12} &= \operatorname{Re}\left(j_{00} j_{01}^* - j_{10} j_{11}^*\right) \\
  M_{13} &= \operatorname{Im}\left(j_{00} j_{01}^* - j_{10} j_{11}^*\right) \\
  M_{20} &= \operatorname{Re}\left(j_{00} j_{10}^* + j_{01} j_{11}^*\right) \\
  M_{21} &= \operatorname{Re}\left(j_{00} j_{10}^* - j_{01} j_{11}^*\right) \\
  M_{22} &= \operatorname{Re}\left(j_{00} j_{11}^* + j_{01} j_{10}^*\right) \\
  M_{23} &= \operatorname{Im}\left(j_{00} j_{11}^* - j_{01} j_{10}^*\right) \\
  M_{30} &= \operatorname{Im}\left(j_{10} j_{00}^* + j_{11} j_{01}^*\right) \\
  M_{31} &= \operatorname{Im}\left(j_{10} j_{00}^* - j_{11} j_{01}^*\right) \\
  M_{32} &= \operatorname{Im}\left(j_{11} j_{00}^* + j_{10} j_{01}^*\right) \\
  M_{33} &= \operatorname{Re}\left(j_{00} j_{11}^* - j_{01} j_{10}^*\right)
  \end{aligned}$$
- **Diattenuation ($D$):**
  Diattenuation measures the normalized differential transmission between orthogonal polarization states:
  $$D = \frac{T_{\max} - T_{\min}}{T_{\max} + T_{\min}} = \frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$$
  where $(M_{00}, M_{01}, M_{02}, M_{03})$ is the first row of the Mueller matrix.
- **Edge Cases & Behavior:**
  1. **Pure Phase Retarder / Unitary Waveplate Stack:**
     $T_{\max} = T_{\min} = 1.0 \implies M_{00} = 1.0$, $M_{01} = M_{02} = M_{03} = 0.0 \implies D = 0.0$.
  2. **Ideal Polarizer (Linear, Circular, or Elliptical):**
     $T_{\max} = 1.0, T_{\min} = 0.0 \implies M_{00} = 0.5$, $\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2} = 0.5 \implies D = 1.0$.
  3. **Unpolarized / Isotropic Attenuator:**
     $T_{\max} = T_{\min} = T_0 \implies M_{01} = M_{02} = M_{03} = 0.0 \implies D = 0.0$.
  4. **Degenerate / Total Extinction ($M_{00} \le 10^{-12}$):**
     When total transmission is zero, the diattenuation ratio $0/0$ is mathematically indeterminate.
     Handling: Safeguard with `np.where(m00 > 1e-12, np.sqrt(...) / m00, 0.0)`.
  5. **Numerical Bound Clamping:**
     To guard against floating-point roundoff noise (e.g. $1.0000000000000002$), output must be clipped: `D = np.clip(D, 0.0, 1.0)`.

### 2.3 Integration into `calculate_full_metrics`
In `calculate_full_metrics`:
1. Extract `working_m_sys = m_sys_stack[mask]`.
2. Convert `working_m_sys` to Mueller stack `working_mueller = jones_to_mueller(working_m_sys)`.
3. Compute condition number per wavelength: `cond_stack = np.linalg.cond(working_m_sys)`.
4. Compute diattenuation per wavelength: `diatt_stack = calculate_diattenuation(working_mueller)`.
5. Aggregate across working band:
   - `avg_condition_number = float(np.mean(cond_stack))`
   - `avg_diattenuation = float(np.mean(diatt_stack))`
6. Add keys `"condition_number"` and `"diattenuation"` to the returned dictionary.

### 2.4 API Schema Synchronization
In `core/api/models.py`:
- `CalculationResult.metrics` is typed as `Dict[str, float]`, which automatically accommodates new dictionary keys.
- For strict schema validation and frontend TypeScript compatibility, ensure `condition_number: Optional[float] = None` and `diattenuation: Optional[float] = None` are documented or added where structured metric schemas are declared.

---

## 3. Caveats

1. **Wavelength-Averaged Scalar vs. Spectral Array:**
   `calculate_full_metrics` produces scalar summary indicators for display in `MetricsPanel` (mean across `task.analysis_range`). In `get_spectral_arrays`, full spectral arrays can also be exported if the frontend or downstream tools require wavelength-resolved condition number and diattenuation curves.
2. **Behavior on Lossless Retarder Models:**
   Current `get_system_matrix` in `jones.py` models non-absorbing anisotropic quartz plates (unitary Jones matrices). Consequently, for all waveplate designs, the theoretical values will be:
   - `condition_number` $= 1.0$
   - `diattenuation` $= 0.0$
   These metrics will actively deviate from $1.0$ and $0.0$ when lossy materials, polarizers (e.g. wire-grid attenuator models), or non-unitary components are simulated.
3. **Singular Value Infinite Representation:**
   When an ideal polarizer ($\sigma_{\min} = 0$) is passed, `condition_number` evaluates to `inf` (`float('inf')` or `np.inf`). JSON serialization in standard FastAPI/Pydantic converts `inf` to `Infinity` or may require string/fallback handling if non-standard JSON clients are used.

---

## 4. Conclusion

1. **New Functions to Expose:**
   - In `core/polarization_engine/mueller.py` (or `stokes.py` / `analysis/metrics.py`):
     - `jones_to_mueller(j_matrix: NDArray) -> NDArray` (supporting shape `(2, 2)` and `(N, 2, 2)`).
     - `get_mueller_matrix(retardation_rad, azimuth_rad)` (direct 4x4 retarder Mueller matrix).
     - `calculate_condition_number(j_matrix: NDArray) -> NDArray | float`.
     - `calculate_diattenuation(m_matrix: NDArray) -> NDArray | float`.
2. **`calculate_full_metrics` Output Contract Update:**
   Add `"condition_number"` and `"diattenuation"` keys to `calculate_full_metrics` returned dictionary.
3. **Loss Function Invariance:**
   Confirmed that metrics calculations are 100% read-only and decoupled from `objectives.py` / `solver.py`.

---

## 5. Verification Method

### 5.1 Automated Test Execution
Run the full backend test suite:
```bash
uv run pytest tests/unit/backend
```

### 5.2 Unit Test Benchmark Verification
Execute targeted unit tests verifying analytical corner cases:
1. **Identity & Waveplates:**
   - Single waveplate ($\delta = \pi/2, \theta = 45^\circ$): `condition_number == 1.0`, `diattenuation == 0.0`.
   - Stack of $K$ waveplates: `condition_number == 1.0`, `diattenuation == 0.0`.
2. **Ideal Linear Polarizer:**
   - $J = \begin{pmatrix} 1 & 0 \\ 0 & 0 \end{pmatrix} \implies M = \begin{pmatrix} 0.5 & 0.5 & 0 & 0 \\ 0.5 & 0.5 & 0 & 0 \\ 0 & 0 & 0 & 0 \\ 0 & 0 & 0 & 0 \end{pmatrix}$.
   - `condition_number == inf`, `diattenuation == 1.0`.
3. **Partial Polarizer / Diattenuator:**
   - $J = \begin{pmatrix} 1 & 0 \\ 0 & 0.5 \end{pmatrix} \implies M_{00} = 0.625, M_{01} = 0.375 \implies D = \frac{0.375}{0.625} = 0.60$.
   - Singular values: $\sigma_1 = 1.0, \sigma_2 = 0.5 \implies \kappa = 2.0$.
4. **Degenerate Element ($J = 0$):**
   - Handled cleanly without `ZeroDivisionError` or unhandled exceptions ($D = 0.0$).
5. **API Model Serialization:**
   - Verify `CalculationResult` correctly serializes `condition_number` and `diattenuation` in `test_api_integration.py`.
