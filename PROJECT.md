# Project: Advanced Mueller Matrix Calculus & Physics Metrics

## Architecture
Vectorized Mueller calculus and optical physics metrics integration for the Python polarization engine, decoupled from optimization loss functions and serialized through FastAPI Pydantic response models.

```
tydex-products-toolkits/
├── core/
│   ├── polarization_engine/
│   │   ├── __init__.py              # Package exports (including new Mueller constructors)
│   │   ├── mueller.py               # 4x4 Mueller calculus & vectorized Jones-to-Mueller conversion
│   │   ├── jones.py                 # 2x2 Jones calculus & system matrix construction
│   │   ├── stokes.py                # Stokes vectors & polarization parameter conversions
│   │   └── analysis/
│   │       ├── metrics.py           # calculate_full_metrics (Condition Number, Diattenuation)
│   │       └── attenuator.py        # Attenuator models & calibration metrics
│   └── api/
│       ├── models.py                # FastAPI Pydantic response models (CalculationResult, SpectralData)
│       └── routers/
│           └── polarization.py      # result_to_dto serialization & /api/v1/calculate endpoint
└── tests/
    ├── unit/
    │   └── backend/
    │       ├── test_mueller.py      # Unit tests for Mueller calculus, conversions, vectorization
    │       ├── test_metrics.py      # Unit tests for condition number, diattenuation, full metrics
    │       └── test_jones.py        # Existing Jones calculus tests
    └── integration/
        ├── test_api_integration.py # API schema & endpoint integration tests
        └── test_adversarial_m3.py  # Adversarial & high-throughput vectorization stress tests
```

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Mueller Matrix Mathematics | Implement `core/polarization_engine/mueller.py` with `jones_to_mueller`, `get_mueller_retarder`, `get_mueller_polarizer`, `get_mueller_rotator`, `get_mueller_system_matrix`, `calculate_diattenuation`, and export via `__init__.py` | M1 | ORIGINAL_REQUEST §R1 |
| 2 | Physics Metrics (Condition Number & Diattenuation) | Update `core/polarization_engine/analysis/metrics.py` to compute system Jones condition number $\kappa$ and Mueller diattenuation $D$, returning them in `calculate_full_metrics` and `get_spectral_arrays` | M1 | ORIGINAL_REQUEST §R2 |
| 3 | API Schema & Serialization Integration | Update `core/api/models.py` and `core/api/routers/polarization.py` to serialize `condition_number` and `diattenuation` in `CalculationResult` and `SpectralData` | M1 | ORIGINAL_REQUEST §R3 |
| 4 | Comprehensive Unit & Integration Verification | Implement exhaustive tests in `tests/unit/backend/test_mueller.py`, `tests/unit/backend/test_metrics.py`, `tests/integration/test_api_integration.py`, and `tests/integration/test_adversarial_m3.py` verifying mathematical exactness, edge cases, and API serialization | M1 | Acceptance Criteria |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Mueller Matrix Calculus, Physics Metrics, API Integration & Tests | Implement `mueller.py`, update `metrics.py`, `__init__.py`, `models.py`, `routers/polarization.py`, write `test_mueller.py`, and update unit/integration tests | none | DONE |

## Interface Contracts
### `core/polarization_engine/mueller.py` ↔ `core/polarization_engine/analysis/metrics.py`
- `jones_to_mueller(jones_mat: NDArray) -> NDArray`: Converts complex Jones matrix `(..., 2, 2)` to real Mueller matrix `(..., 4, 4)`.
- `calculate_diattenuation(mueller_mat: NDArray) -> NDArray | float`: Computes $\frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$ with $M_{00} \le 10^{-12}$ division protection and $[0.0, 1.0]$ bounds clamping.
- `get_mueller_retarder(retardation_rad, azimuth_rad)`: Computes 4x4 Mueller retarder matrix.
- `get_mueller_polarizer(azimuth_rad, tp=1.0, ts=0.0)`: Computes 4x4 Mueller polarizer matrix.

### `core/polarization_engine/analysis/metrics.py` ↔ `core/api/routers/polarization.py`
- `calculate_full_metrics(...) -> dict[str, float]`: Returns dictionary containing `"condition_number"` and `"diattenuation"` alongside existing keys (`"rms_ell"`, `"rms_az"`, etc.).
- `get_spectral_arrays(...) -> dict[str, Any]`: Returns dictionary with `"condition_number"` and `"diattenuation"` spectral arrays.

### `core/api/routers/polarization.py` ↔ `core/api/models.py`
- `result_to_dto(res: EngineResult) -> CalculationResult`: Maps `res.metrics` to `CalculationResult.metrics: Dict[str, float]` and spectral arrays to `SpectralData(condition_number=..., diattenuation=...)`.

## Code Layout
- `core/polarization_engine/mueller.py`: Module for 4x4 Mueller matrix math and transformations.
- `core/polarization_engine/__init__.py`: Public exports for Mueller functions.
- `core/polarization_engine/analysis/metrics.py`: Metric calculation module.
- `core/api/models.py`: Pydantic models for API response schema.
- `core/api/routers/polarization.py`: Serialization mapper and endpoint handlers.
- `tests/unit/backend/test_mueller.py`: Unit tests for Mueller calculus.
- `tests/unit/backend/test_metrics.py`: Unit tests for condition number and diattenuation.
- `tests/integration/test_api_integration.py`: API integration tests for new response fields.
- `tests/integration/test_adversarial_m3.py`: Stress and performance benchmarks.
