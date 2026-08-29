# Quality & Adversarial Review Report: Physics Formalism, Vectorization & API Contracts

## 1. Observation
An exhaustive review and programmatic verification were conducted on the Phase 3 implementation across all core modules, test suites, and API contracts:

1. **Physics Formalism (`core/polarization_engine/mueller.py`, `jones.py`, `stokes.py`)**:
   - `T_MATRIX` and `T_MATRIX_INV` define the exact Stokes basis transformation where $T^{-1} = 0.5 T^\dagger$.
   - `jones_to_mueller(jones_mat)` implements the exact analytical expansion of $M = T (J \otimes J^*) T^{-1}$ with global phase invariance.
   - `get_mueller_retarder(retardation_rad, azimuth_rad)` accurately matches $R(-\theta) M_{\text{ret}}(\delta, 0) R(\theta)$ and $\text{jones\_to\_mueller}(J(\delta, \theta))$ within $< 10^{-14}$ absolute tolerance.
   - `get_mueller_polarizer(azimuth_rad, tp, ts)` accurately implements standard partial and ideal linear polarizers with $q = (t_p + t_s)/2, r = (t_p - t_s)/2, p = \sqrt{t_p t_s}$.
   - `calculate_diattenuation(mueller_mat)` implements $D = \frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$ with safe division handling for $M_{00} \le 10^{-12}$ and physical $[0.0, 1.0]$ bounds clipping.
   - `stokes_transform(mueller_mat, stokes_vec)` implements $S_{\text{out}} = M S_{\text{in}}$ consistently across $(4,), (N, 4)$, and multi-dimensional tensor batches.

2. **NumPy Vectorization & Tensor Broadcasting**:
   - Vectorization operates across shapes $(2, 2)$, $(N, 2, 2)$, $(..., 2, 2)$ for Jones matrices and $(4, 4)$, $(N, 4, 4)$, $(..., 4, 4)$ for Mueller matrices.
   - Cross-broadcasting between scalar and 1D/N-D arrays is tested and operational for retardances, azimuths, and wavelengths.

3. **Decoupling of Metrics from Loss Functions (`core/polarization_engine/objectives.py`)**:
   - Optimization loss functions (`loss_transformation`, `loss_component`, `TargetStateObjective`, `TargetEllipticityObjective`, `TargetAzimuthObjective`, `PurityObjective`, `ComponentRetardationObjective`, `ComponentEOAObjective`, `SpectralFlatnessObjective`) remain independent of `condition_number` and `diattenuation`.
   - `condition_number` and `diattenuation` are computed strictly for analysis display in `metrics.py` and `get_spectral_arrays`.

4. **API Contracts & Serialization (`core/api/models.py`, `core/api/routers/polarization.py`)**:
   - `SpectralData` defines `condition_number: Optional[List[float]] = None` and `diattenuation: Optional[List[float]] = None`.
   - `CalculationResult` includes `metrics: Dict[str, float]` and `plots: SpectralData`.
   - `result_to_dto` cleans NumPy scalar types to standard Python floats for reliable JSON serialization.

5. **Test Suite Execution & Lint Verification**:
   - Executed `uv run pytest`: **84 passed in 169.31s**, with overall backend coverage **87.68%** (threshold: 80%).
     - `core/polarization_engine/mueller.py`: 99% coverage
     - `core/polarization_engine/analysis/metrics.py`: 94% coverage
     - `core/polarization_engine/__init__.py`: 100% coverage
     - `core/polarization_engine/jones.py`: 96% coverage
     - `core/polarization_engine/stokes.py`: 93% coverage
   - Executed `uv run ruff check`: 0 lint errors across all modified/new files.
   - Zero integrity violations detected (no hardcoded test results, facade logic, or test bypasses).

---

## 2. Logic Chain

1. **Theoretical Consistency**:
   $S = T (E \otimes E^*)$ with $T$ mapping field coherency $\rho$ to the Stokes vector $[S_0, S_1, S_2, S_3]^T$. The transformation $M = T (J \otimes J^*) T^{-1}$ satisfies $(J e^{i\phi}) \otimes (J e^{i\phi})^* = J \otimes J^*$, which guarantees global phase invariance. The analytical expansion in `jones_to_mueller` directly computes each entry $M_{ij}$ from components of $J$, eliminating tensor product overhead while guaranteeing exact parity with numerical Kronecker product computation.

2. **Optical Invariants**:
   For lossless retarder stacks, the system Jones matrix $J_{\text{sys}}$ is unitary ($J^\dagger J = I$), giving singular values $\sigma_1 = \sigma_2 = 1 \implies \kappa(J) = 1.0$. The corresponding Mueller matrix is orthogonal in $SO^+(1, 3)$, with $M_{00} = 1$ and $M_{01} = M_{02} = M_{03} = 0$, yielding diattenuation $D = 0.0$. For ideal polarizers, $\sigma_2 = 0 \implies \kappa(J) \to \infty$ and $M_{01} = 0.5, M_{00} = 0.5 \implies D = 1.0$. These theoretical invariants are satisfied across all test cases.

3. **Numerical Robustness & Edge Cases**:
   - When $M_{00} \le 10^{-12}$ (e.g. opaque media or total extinction), `np.where(m00 > 1e-12, ...)` safely yields $0.0$ and prevents zero division.
   - For partial polarizers, $D = \frac{T_p - T_s}{T_p + T_s}$ and $\kappa = \sqrt{\frac{T_p}{T_s}}$ match analytical predictions.
   - Multi-wavelength batches `(N, 4, 4)` and multi-dimensional batches `(..., 4, 4)` evaluate without shape degeneration.

4. **Architectural Decoupling**:
   Optimization objectives in `objectives.py` evaluate solely on user-targeted polarization properties (Stokes parameters, ellipticity, azimuth, purity, retardation, EOA). The inclusion of condition number and diattenuation does not alter solver convergence trajectories or add computational overhead during gradient/differential-evolution loops.

---

## 3. Caveats
- For ideal polarizing elements or singular systems, the Jones condition number evaluates to $\infty$ or very large values ($\sim 10^{16}$). The API serialization layer safely converts these floats into standard numeric JSON floats.
- For standard quartz waveplate stacks modeled without loss, diattenuation is identically zero and condition number is identically 1.0; they become dynamic when attenuator components or lossy polarizers are evaluated.

---

## 4. Conclusion

**Verdict: APPROVE**

The implementation meets all requirements:
1. Physics formalism is rigorous and mathematically sound across Jones, Stokes, and Mueller representations.
2. Full NumPy tensor vectorization and broadcasting are supported across all batch shapes.
3. Display metrics are completely decoupled from optimization objectives.
4. FastAPI Pydantic schema and DTO serialization are compliant and validated.
5. All 84 unit and integration tests pass with 87.68% coverage, with zero linter errors.

---

## 5. Verification Method

To independently reproduce the verification results:

1. **Execute Complete Test Suite with Coverage**:
   ```powershell
   uv run pytest
   ```
   *Expected Output*: 84 passed, coverage >= 80% (actual: 87.68%).

2. **Execute Targeted Mueller Matrix Tests**:
   ```powershell
   uv run pytest tests/unit/backend/test_mueller.py --no-cov
   ```
   *Expected Output*: 15 passed in ~0.10s.

3. **Execute Targeted Metrics Tests**:
   ```powershell
   uv run pytest tests/unit/backend/test_metrics.py --no-cov
   ```
   *Expected Output*: 5 passed in ~0.10s.

4. **Execute API Integration Tests**:
   ```powershell
   uv run pytest tests/integration/test_api_integration.py --no-cov
   ```
   *Expected Output*: 5 passed in ~4s.

5. **Execute Linter**:
   ```powershell
   uv run ruff check core/polarization_engine/mueller.py core/polarization_engine/__init__.py core/polarization_engine/analysis/metrics.py core/api/models.py core/api/routers/polarization.py tests/unit/backend/test_mueller.py tests/unit/backend/test_metrics.py tests/integration/test_api_integration.py
   ```
   *Expected Output*: All checks passed.
