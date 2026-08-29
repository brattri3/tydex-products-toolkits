# Survey & Handoff Report: API Schema, Integration & Test Suite

## 1. Observation

### 1.1 API Schema & Serialization Architecture (`core/api/`)

- **Pydantic Response Models (`core/api/models.py`)**:
  - `CalculationResult` (lines 118-125):
    ```python
    class CalculationResult(BaseModel):
        angles: List[float]
        metrics: Dict[str, float]
        plots: SpectralData
        uncertainty: Optional[Dict] = None
        solver_message: str = "Success"
        solver_metadata: Optional[Dict] = None
    ```
  - `SpectralData` (lines 107-116):
    ```python
    class SpectralData(BaseModel):
        wavelengths: List[float]
        azimuth: List[float]
        ellipticity: List[float]
        retardation: Optional[List[float]] = None
        eoa: Optional[List[float]] = None
        purity: Optional[List[float]] = None
        transmission: Optional[List[float]] = None
        poincare_path: Optional[List[PathPoint]] = None
    ```
- **Serialization Flow in `core/api/routers/polarization.py`**:
  - In `result_to_dto` (lines 23-54):
    ```python
    def result_to_dto(res) -> CalculationResult:
        plots = SpectralData(
            wavelengths=res.wl_plot.tolist(),
            azimuth=res.spec_data["azimuth"].tolist(),
            ellipticity=res.spec_data["ellipticity"].tolist(),
            retardation=res.spec_data["retardation"].tolist() if "retardation" in res.spec_data else None,
            eoa=res.spec_data["eoa"].tolist() if "eoa" in res.spec_data else None,
            purity=res.spec_data["purity"].tolist() if "purity" in res.spec_data else None,
            transmission=res.spec_data["transmission"].tolist() if "transmission" in res.spec_data else None,
            poincare_path=res.spec_data["poincare_path"] if "poincare_path" in res.spec_data else None,
        )

        clean_metrics = {}
        for k, v in res.metrics.items():
            if isinstance(v, np.ndarray):
                clean_metrics[k] = float(v[0]) if v.size > 0 else 0.0
            else:
                clean_metrics[k] = float(v)

        return CalculationResult(
            angles=res.angles.tolist(),
            metrics=clean_metrics,
            plots=plots,
            uncertainty=res.uncertainty,
            solver_message=res.solver_message,
            solver_metadata=res.solver_metadata,
        )
    ```
  - Endpoint `/api/v1/calculate` (line 57) delegates computation to `engine.run_direct_task(...)` or `engine.run_inverse_task(...)` and passes `res: EngineResult` through `result_to_dto(res)`.

- **Frontend Expectations (`apps/web/src/types.ts`, `apps/web/src/models/ApiResponse.ts`)**:
  - `AppMetrics` interface in `apps/web/src/types.ts` (lines 18-28) defines:
    ```typescript
    export interface AppMetrics {
      rms_ell: number;
      rms_az?: number;
      avg_az_err_deg?: number;
      bandwidth_pct: number;
      bandwidth_az?: number;
      bandwidth_ell?: number;
      stability_index: number;
      avg_purity: number;
      merit_function: number;
    }
    ```
  - Adding `condition_number` and `diattenuation` to the backend metrics dictionary `res.metrics` propagates them automatically through `clean_metrics` to JSON `data.metrics.condition_number` and `data.metrics.diattenuation`.
  - Adding optional spectral curves `condition_number?: Optional[List[float]] = None` and `diattenuation?: Optional[List[float]] = None` to `SpectralData` in `core/api/models.py` allows optional spectral plot display.

### 1.2 Physics Engine Metrics Calculation (`core/polarization_engine/analysis/metrics.py`)

- **Current `calculate_full_metrics` (lines 15-130)**:
  - Takes `angles_deg: NDArray, task: OptimizationTask`.
  - Calculates `m_sys_stack = get_system_matrix(task.thicknesses_um, angles_rad, wls, dn_precalc=task.dn_values)`.
  - Applies working range filter `mask = (wls >= wl_min - 1e-6) & (wls <= wl_max + 1e-6)`.
  - Returns dictionary with:
    - `"rms_ell"`, `"rms_az"`, `"avg_az_err_deg"`, `"avg_purity"`, `"bandwidth_ell"`, `"bandwidth_az"`, `"bandwidth_pct"`, `"stability_index"`.
  - New metrics to be computed:
    - **Condition Number ($\kappa$)**: $\kappa = \frac{\sigma_{\max}}{\sigma_{\min}}$ of the system Jones matrix. For the working wavelength range, compute across `m_sys_stack[mask]` (using `np.linalg.cond(m_sys_stack[mask])` or SVD singular value ratio) and return `float(np.mean(cond_values))`. For unitary retarders, $\kappa = 1.0$.
    - **Diattenuation ($D$)**: $D = \frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$ from the 4x4 Mueller matrix. For working range Jones matrices, convert to Mueller, compute $D$ across `mask`, and return `float(np.mean(diatt_values))`. For unitary retarders, $D = 0.0$; for ideal polarizers, $D = 1.0$.

### 1.3 Test Suite Status & Infrastructure (`tests/`)

- **Pytest Configuration (`pyproject.toml`)**:
  - `pythonpath = [".", "core"]`
  - `testpaths = ["tests/unit/backend", "tests/integration"]`
  - `addopts = "--cov=core/polarization_engine --cov-report=term-missing --cov-report=html --cov-fail-under=80 --strict-markers --tb=short"`
- **Baseline Test Execution**:
  - Command: `uv run pytest`
  - Execution Result: **68 passed in 80.55s**, **86.35% code coverage** (exceeds the 80% threshold).
  - Fast Single-File Execution: `uv run pytest tests/unit/backend/test_metrics.py --no-cov` executes in 0.12s.
- **Existing Backend Fixtures (`tests/unit/backend/conftest.py`)**:
  - `show_plots`: boolean fixture from `--plot` CLI option.
  - `app_config`: default `AppConfig(thicknesses_um=[1000.0, 500.0], default_opt_wl_start=160.0, default_opt_wl_end=170.0, bandwidth_threshold=0.1)`.
- **Existing Integration Fixtures (`tests/integration/test_api_integration.py`)**:
  - `client`: `TestClient(app)` from `api.main.app`.

---

## 2. Logic Chain

1. **API Schema Evolution**:
   - `CalculationResult.metrics` in `core/api/models.py` is typed as `Dict[str, float]`.
   - When `calculate_full_metrics` outputs `"condition_number"` and `"diattenuation"`, `result_to_dto` in `core/api/routers/polarization.py` iterates over `res.metrics.items()`, converting values to floats and placing them in `clean_metrics`.
   - To make the schema explicit and strictly validated, `core/api/models.py` should define or document `condition_number` and `diattenuation` fields (or add an explicit model `CalculationMetrics(BaseModel)` while maintaining dictionary compatibility for frontend clients).
   - If spectral curves for condition number and diattenuation are computed in `get_spectral_arrays`, `SpectralData` in `core/api/models.py` can include optional fields:
     - `condition_number: Optional[List[float]] = None`
     - `diattenuation: Optional[List[float]] = None`

2. **Mueller Matrix Math (`mueller.py`) Integration**:
   - A dedicated module `core/polarization_engine/mueller.py` (or extending `jones.py`/`stokes.py`) will provide:
     - `jones_to_mueller(jones_mat: NDArray) -> NDArray`: Vectorized conversion using the standard unitary transformation $M = \frac{1}{2} T (J \otimes J^*) T^\dagger$ (or direct analytical expansion of elements).
     - `get_mueller_retarder(retardation_rad: NDArray | float, azimuth_rad: NDArray | float) -> NDArray`: 4x4 Mueller matrix for ideal retarder with retardance $\delta$ and fast axis $\theta$.
     - `get_mueller_polarizer(tp: float = 1.0, ts: float = 0.0, azimuth_rad: float = 0.0) -> NDArray`: 4x4 Mueller matrix for linear polarizer.
     - `calculate_diattenuation(mueller_mat: NDArray) -> NDArray | float`: Computes $\frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$ with $M_{00} \le 10^{-12}$ zero-division protection.

3. **Metrics Integration**:
   - In `core/polarization_engine/analysis/metrics.py`:
     - Calculate $\kappa = \text{cond}(J)$ for each wavelength in `m_sys_stack[mask]`.
     - Calculate $D$ from the corresponding Mueller matrices for each wavelength in `m_sys_stack[mask]`.
     - Return `"condition_number": float(np.mean(cond_vals))` and `"diattenuation": float(np.mean(diatt_vals))` in `calculate_full_metrics`.
   - In `get_spectral_arrays`:
     - Optionally compute `condition_number` and `diattenuation` arrays across `wl_grid` for spectral visualization.

4. **Test Suite Implementation Strategy**:
   - **Unit Tests for Mueller Math (`tests/unit/backend/test_mueller.py`)**:
     - Analytical conversion tests: Identity matrix, Half-Wave Plate ($\delta=\pi, \theta=0$), Quarter-Wave Plate ($\delta=\pi/2, \theta=0$), $45^\circ$ rotated HWP/QWP, Linear Polarizers (Horizontal, Vertical, $\pm 45^\circ$).
     - Vectorization tests: Batch input of shape `(N, 2, 2)` -> output shape `(N, 4, 4)`.
     - Equivalence test: `get_mueller_retarder(\delta, \theta)` matches `jones_to_mueller(get_jones_matrix(\delta, \theta))`.
   - **Unit Tests for Metrics (`tests/unit/backend/test_metrics.py`)**:
     - Test condition number for lossless retarder system ($= 1.0$).
     - Test condition number for singular polarizer ($= \infty$ / high value).
     - Test diattenuation for ideal retarder ($= 0.0$).
     - Test diattenuation for ideal polarizer ($= 1.0$).
     - Test diattenuation for partial polarizer with known $T_p, T_s$.
     - Test `calculate_full_metrics` dictionary output for existence and correctness of `"condition_number"` and `"diattenuation"`.
   - **Integration Tests for API Schema (`tests/integration/test_api_integration.py`)**:
     - `test_calculate_direct_metrics`: Verify response JSON contains `data["metrics"]["condition_number"]` and `data["metrics"]["diattenuation"]`.
     - `test_calculate_inverse_metrics`: Verify inverse optimization response contains valid float values for the new metrics.
     - Schema assertion: Verify serialized response strictly validates against `CalculationResult` Pydantic model.

---

## 3. Caveats

1. **Singular Matrix Condition Number Handling**:
   - For an ideal polarizer ($J = \begin{pmatrix} 1 & 0 \\ 0 & 0 \end{pmatrix}$), $\sigma_2 = 0$, so $\kappa = \infty$ or `np.linalg.cond` returns a very large number (e.g. $> 10^{15}$). In `calculate_full_metrics`, phase plates are unitary so $\kappa = 1.0$, but edge cases or numerical approximations should clamp/handle $\infty$ gracefully without throwing runtime warnings.
2. **Pytest Coverage Requirement**:
   - Running `pytest` enforces `--cov-fail-under=80`. Any new module (`mueller.py`) and modified files (`metrics.py`, `models.py`) must have comprehensive test coverage (target $\ge 90\%$) to keep overall coverage above 80%.
3. **Pydantic Model Extra Fields**:
   - Frontend and backend communicate JSON over HTTP. If a dedicated Pydantic model is created for `metrics` instead of generic `Dict[str, float]`, it should include `model_config = ConfigDict(extra="allow")` to prevent backwards-incompatibility if additional experimental metrics are added.

---

## 4. Conclusion

- The API serialization and endpoint infrastructure in `core/api/` and `core/polarization_engine/` is clean, modular, and ready for the integration of Mueller calculus and the new physics metrics (`condition_number`, `diattenuation`).
- The test suite is fully functional (`uv run pytest` passing 68/68 tests with 86.35% coverage).
- Recommended implementation steps:
  1. Add `core/polarization_engine/mueller.py` with `jones_to_mueller`, `get_mueller_retarder`, `get_mueller_polarizer`, `calculate_diattenuation` supporting full NumPy vectorization.
  2. Update `core/polarization_engine/analysis/metrics.py` in `calculate_full_metrics` to compute and return `"condition_number"` and `"diattenuation"`, and optionally update `get_spectral_arrays`.
  3. Update `core/api/models.py` (`SpectralData` / `CalculationResult`) and `core/api/routers/polarization.py` (`result_to_dto`) to explicitly map and serialize the new metrics.
  4. Implement unit tests in `tests/unit/backend/test_mueller.py` and `tests/unit/backend/test_metrics.py`, plus integration tests in `tests/integration/test_api_integration.py`.

---

## 5. Verification Method

- **Full Test Suite & Coverage**:
  ```powershell
  uv run pytest
  ```
  *Expected*: 100% passing tests (68+ items) with code coverage $\ge 80\%$.

- **Targeted Unit Tests**:
  ```powershell
  uv run pytest tests/unit/backend/test_metrics.py tests/unit/backend/test_jones.py --no-cov
  ```

- **Targeted Integration Tests**:
  ```powershell
  uv run pytest tests/integration/test_api_integration.py --no-cov
  ```

- **Files to Inspect**:
  - `core/polarization_engine/mueller.py`
  - `core/polarization_engine/analysis/metrics.py`
  - `core/api/models.py`
  - `core/api/routers/polarization.py`
  - `tests/unit/backend/test_mueller.py`
  - `tests/unit/backend/test_metrics.py`
  - `tests/integration/test_api_integration.py`
