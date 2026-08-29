# Review Handoff Report: Milestone 3 (Mueller-Stokes Engine & Physics Metrics)

## 1. Observation

A full code quality, mathematical rigor, adversarial, and interface review was performed on the Milestone 3 implementation.

### Inspected Codebase Files & Tests:
1. `core/polarization_engine/mueller.py` (356 lines):
   - Definition of $4 \times 4$ Stokes basis change-of-basis matrix `T_MATRIX` and `T_MATRIX_INV = 0.5 * T_MATRIX.conj().T`.
   - `jones_to_mueller(jones_mat: NDArray) -> NDArray`: Vectorized analytical matrix transformation matching $M = T (J \otimes J^*) T^{-1}$ for shapes `(2, 2)`, `(N, 2, 2)`, and `(..., 2, 2)`.
   - `get_mueller_retarder(retardation_rad, azimuth_rad)`: Analytical Mueller retarder matrix supporting scalar and broadcasted NumPy arrays.
   - `get_mueller_polarizer(azimuth_rad, tp=1.0, ts=0.0)`: Analytical Mueller polarizer matrix for general transmission coefficients $T_p, T_s$.
   - `get_mueller_rotator(rotation_rad)`: $4 \times 4$ Mueller coordinate rotation matrix.
   - `get_mueller_system_matrix(thicknesses, angles_rad, wavelengths_um, dn_precalc)`: Multi-layer waveplate stack Mueller matrix computation.
   - `calculate_diattenuation(mueller_mat)`: Evaluates $D = \frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$ with division protection for $M_{00} \le 10^{-12}$ and clipping to $[0.0, 1.0]$.
   - `stokes_transform(mueller_mat, stokes_vec)`: Vectorized Stokes vector transformation through Mueller matrices via `np.einsum`/`np.matmul`.
2. `core/polarization_engine/__init__.py` (25 lines):
   - Clean public export of all 6 Mueller calculus and metric functions.
3. `core/polarization_engine/analysis/metrics.py` (321 lines):
   - `calculate_full_metrics`: Computes spectral condition number $\kappa(J) = \sigma_{\max}/\sigma_{\min}$ via `np.linalg.cond` and diattenuation $D(M)$ over active analysis band mask, returning them in output metric dictionary.
   - `get_spectral_arrays`: Computes spectral curves for `condition_number` and `diattenuation` over `wl_grid`.
4. `core/api/models.py` (194 lines):
   - `SpectralData` updated with `condition_number: Optional[List[float]] = None` and `diattenuation: Optional[List[float]] = None`.
   - `CalculationResult` Pydantic response model includes `metrics: Dict[str, float]` and `plots: SpectralData`.
5. `core/api/routers/polarization.py` (186 lines):
   - `result_to_dto`: Serializes `condition_number` and `diattenuation` spectral curves to Python lists, cleans metric floats for JSON serialization.
6. Test Suites:
   - `tests/unit/backend/test_mueller.py` (15 unit tests)
   - `tests/unit/backend/test_metrics.py` (5 unit tests)
   - `tests/integration/test_api_integration.py` (5 integration tests)

### Independent Verification Commands & Verbatim Outputs:
- `uv run pytest`:
  ```
  collected 84 items
  ================= 84 passed, 8 warnings in 174.77s =================
  TOTAL coverage: 87.68% (threshold >= 80% met)
  - core/polarization_engine/mueller.py: 99%
  - core/polarization_engine/analysis/metrics.py: 94%
  - core/polarization_engine/__init__.py: 100%
  ```
- `uv run ruff check`:
  ```
  All checks passed!
  ```

---

## 2. Logic Chain

1. **Mathematical Exactness of Mueller Matrix Transformations**:
   - The coherency tensor $\rho = E \otimes E^*$ transforms under Jones matrix $J$ as $\rho_{\text{out}} = (J \otimes J^*) \rho_{\text{in}}$.
   - Stokes vector $S = [S_0, S_1, S_2, S_3]^T$ relates to $\rho$ by $S = T \rho$, where:
     $$T = \begin{pmatrix} 1 & 0 & 0 & 1 \\ 1 & 0 & 0 & -1 \\ 0 & 1 & 1 & 0 \\ 0 & -i & i & 0 \end{pmatrix}, \quad T^{-1} = \frac{1}{2} T^\dagger = \frac{1}{2} \begin{pmatrix} 1 & 1 & 0 & 0 \\ 0 & 0 & 1 & i \\ 0 & 0 & 1 & -i \\ 1 & -1 & 0 & 0 \end{pmatrix}$$
   - Independent analytical expansion of $M = T (J \otimes J^*) T^{-1}$ for $J = \begin{pmatrix} a & b \\ c & d \end{pmatrix}$ confirms all 16 entries implemented in `jones_to_mueller`:
     - $M_{00} = \frac{1}{2}(|a|^2 + |b|^2 + |c|^2 + |d|^2)$
     - $M_{01} = \frac{1}{2}(|a|^2 - |b|^2 + |c|^2 - |d|^2)$
     - $M_{02} = \text{Re}(ab^* + cd^*)$
     - $M_{03} = -\text{Im}(ab^* + cd^*)$
     - $M_{10} = \frac{1}{2}(|a|^2 + |b|^2 - |c|^2 - |d|^2)$
     - $M_{11} = \frac{1}{2}(|a|^2 - |b|^2 - |c|^2 + |d|^2)$
     - $M_{12} = \text{Re}(ab^* - cd^*)$
     - $M_{13} = -\text{Im}(ab^* - cd^*)$
     - $M_{20} = \text{Re}(ac^* + bd^*)$
     - $M_{21} = \text{Re}(ac^* - bd^*)$
     - $M_{22} = \text{Re}(ad^* + bc^*)$
     - $M_{23} = -\text{Im}(ad^* + bc^*)$
     - $M_{30} = \text{Im}(ac^* + bd^*)$
     - $M_{31} = \text{Im}(ac^* - bd^*)$
     - $M_{32} = \text{Im}(ad^* + bc^*)$
     - $M_{33} = \text{Re}(ad^* - bc^*)$
   - Unit tests confirm $J = I_2 \implies M = I_4$, global phase invariance $M(J e^{i\phi}) = M(J)$, and identity preservation across arbitrary batch dimensions.

2. **Optical Component Constructors & Properties**:
   - `get_mueller_retarder`: Satisfies $M_{\text{ret}}(\delta, \theta) = R(-\theta) M_{\text{ret}}(\delta, 0) R(\theta)$ and matches $\text{jones\_to\_mueller}(J_{\text{ret}})$ with $< 10^{-14}$ residual error.
   - `get_mueller_polarizer`: Verified against analytical horizontal, vertical, and $\pm 45^\circ$ polarizers, as well as partial polarizers with arbitrary $T_p, T_s$.
   - `get_mueller_rotator`: Verified $R(0) = I_4$, $R(\theta)^T R(\theta) = I_4$, $R(-\theta) = R(\theta)^{-1}$, and $R(\theta_1) R(\theta_2) = R(\theta_1 + \theta_2)$.

3. **Condition Number ($\kappa$) and Diattenuation ($D$)**:
   - **Condition Number**: $\kappa(J) = \sigma_{\max}/\sigma_{\min}$ evaluates to $1.0$ for lossless unitary waveplates, $\sqrt{T_p/T_s}$ for partial polarizers, and $\infty$ for ideal singular polarizers.
   - **Diattenuation**: $D = \frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$ evaluates to $0.0$ for retarders, $1.0$ for ideal polarizers, and $(T_p - T_s)/(T_p + T_s)$ for partial polarizers.
   - Singularity and zero-transmission protection ($M_{00} \le 10^{-12}$) safely returns $0.0$ without zero-division runtime errors.

4. **Interface and Decoupling Verification**:
   - Optimization loss functions in `objectives.py` remain untouched and decoupled from visualization metrics.
   - Pydantic response models and FastAPI routers serialize the new metrics and spectral arrays without breaking backward compatibility.

5. **Integrity Violation Audit**:
   - No hardcoded test assertions embedded in production source code.
   - No mock/facade logic in lieu of genuine matrix calculus.
   - All tests run against dynamic input parameters and full numerical pipelines.

---

## 3. Caveats

- For standard lossless waveplate stacks, `condition_number` is identically $1.0$ and `diattenuation` is identically $0.0$ across the spectrum due to unitarity. When lossy elements (attenuators, polarizers) are introduced, non-trivial condition numbers and diattenuation values emerge.
- No other caveats identified.

---

## 4. Conclusion

**Verdict: APPROVE**

The Milestone 3 implementation fully meets all requirements specified in `ORIGINAL_REQUEST.md` (§R1, §R2, §R3) and `PROJECT.md`. The mathematical formulas are rigorous and exact, the codebase is clean and fully typed, the API serialization is robust, and the test suite achieves 87.68% coverage with 0 failures and 0 lint issues.

---

## 5. Verification Method

To independently verify the test suite, coverage, and linting:

1. **Run Full Test Suite with Coverage**:
   ```powershell
   uv run pytest
   ```
   *Expected Output*: 84 passed, coverage >= 80% (actual: 87.68%).

2. **Run Mueller Matrix Unit Tests**:
   ```powershell
   uv run pytest tests/unit/backend/test_mueller.py --no-cov
   ```
   *Expected Output*: 15 passed in ~0.1s.

3. **Run Metrics Unit Tests**:
   ```powershell
   uv run pytest tests/unit/backend/test_metrics.py --no-cov
   ```
   *Expected Output*: 5 passed in ~0.1s.

4. **Run API Integration Tests**:
   ```powershell
   uv run pytest tests/integration/test_api_integration.py --no-cov
   ```
   *Expected Output*: 5 passed in ~4s.

5. **Run Lint Check**:
   ```powershell
   uv run ruff check core/polarization_engine/mueller.py core/polarization_engine/__init__.py core/polarization_engine/analysis/metrics.py core/api/models.py core/api/routers/polarization.py tests/unit/backend/test_mueller.py tests/unit/backend/test_metrics.py tests/integration/test_api_integration.py
   ```
   *Expected Output*: `All checks passed!`.
