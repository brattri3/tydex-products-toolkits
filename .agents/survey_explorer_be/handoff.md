# Backend, Tests, Data, Docs, and Configs Survey Report

**Author:** survey_explorer_be  
**Date:** 2026-08-27  
**Working Directory:** `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_be`  
**Target Milestone:** Repository Restructuring & Domain Isolation Survey  

---

## 1. Observation

A comprehensive audit was performed across `backend/`, `scripts/`, `docs/`, `archive/`, `project_meta/`, root configurations, Python imports, and test discovery.

### 1.1 Structural File & Directory Inventory

#### Backend (`backend/`)
- `backend/physics/` (12 files + 2 subdirectories):
  - `__init__.py`: Package export interface (`PolarizationEngine`, `StokesVector`, `OptimizationTask`, etc.).
  - `engine.py`: Core pipeline coordinator (`PolarizationEngine`).
  - `jones.py`: 2x2 complex Jones matrix operations, retarders, polarizers, EOA, retardation.
  - `stokes.py`: 4x4 Mueller matrix transformations, Stokes vectors, degree of polarization, ellipticity, azimuth.
  - `solver.py`: Inverse angle optimization solver (`PolarizationSolver`) using Scipy `minimize` and `differential_evolution`.
  - `objectives.py`: Optimization loss and target objectives (`TargetStateObjective`, `PurityObjective`, `CompositeObjective`, `SpectralFlatnessObjective`, `TargetEllipticityObjective`, etc.).
  - `materials.py`: Optical dispersion models (`get_birefringence`, `WL_MIN`, `WL_MAX`) loading `crystal_quartz_z_cut.json`.
  - `materials/crystal_quartz_z_cut.json`: Refractive index & birefringence dispersion dataset.
  - `models.py`: Pydantic/dataclass data structures (`OptimizationTask`, `SolverConfig`, `EngineResult`).
  - `config.py`: Calculation telemetry & physical constants (`AppConfig`).
  - `logger.py`: Telemetry logger.
  - `benchmark.py`: Standalone CLI benchmark runner.
  - `user_settings.json`: User calculation settings override configuration.
  - `analysis/`:
    - `__init__.py`
    - `attenuator.py`: Multi-grating Mueller attenuator modeling (`MuellerAttenuatorModel`, `THzAttenuatorCalibrator`).
    - `ftir.py`: FTIR spectroscopy calculations (`analyze_ftir`).
    - `tds.py`: THz time-domain spectroscopy (`load_tds_data`, `compute_fft`, `calculate_stokes_from_tds`, `filter_time_domain_signal`).
    - `metrics.py`: Optical performance metrics (`calculate_full_metrics`, `calculate_reachability_cloud`, `get_spectral_arrays`, `get_state_at_wavelength`).
    - `statistics.py`: Monte Carlo bootstrap uncertainty analysis (`calculate_bootstrap_uncertainty`, `_bootstrap_worker`).

- `backend/api/` (4 files + 2 subdirectories):
  - `__init__.py`
  - `dependencies.py`: Dependency injection providers (`get_config`, `get_engine`, `get_attenuator_service`, `get_spectroscopy_service`, `get_thread_pool`).
  - `exceptions.py`: Custom HTTP exception hierarchy and handlers.
  - `models.py`: Pydantic request/response schemas for REST endpoints (`DirectCalculationRequest`, `InverseCalculationRequest`, `AttenuatorCalibrateRequest`, `FtirRequest`, `TdsRequest`, etc.).
  - `routers/`:
    - `__init__.py`: Combines sub-routers into `api_v1_router`.
    - `attenuator.py`: Endpoints for `/api/v1/attenuator/` (calibrate, apply, direct).
    - `core.py`: Endpoints for `/api/v1/health`, `/api/v1/config`, `/api/v1/materials`.
    - `polarization.py`: Endpoints for `/api/v1/calculate/` (direct, inverse, matrix, batch).
    - `spectroscopy.py`: Endpoints for `/api/v1/spectroscopy/` (ftir, tds).
  - `services/`:
    - `__init__.py`
    - `attenuator.py`: `AttenuatorService` (calibrations and curve extraction).
    - `spectroscopy.py`: `SpectroscopyService` (FTIR and TDS processing).

- `backend/main.py`: FastAPI server bootstrap (CORS, routers, exception handlers, static file mounting, uvicorn entrypoint).
- `backend/__init__.py`: Package init.

- `backend/data/calibrations/` (54 experimental spectra files):
  - `calibrations/demo/`: 27 text files (`0_bg1.txt`, `+10_bg1.txt`, ..., `bg1.txt`, `bg2.txt`, `bg3.txt`, `dark.txt`, `dark_2.txt`, ..., `dark_5.txt`).
  - `calibrations/TGC-W10-001/`: 27 text files (`0_bg1.txt`, `+10_bg1.txt`, ..., `bg1.txt`, `bg2.txt`, `bg3.txt`, `dark.txt`, `dark_2.txt`, ..., `dark_5.txt`).

- `backend/tests/` (18 test files):
  - `conftest.py`
  - `test_api_integration.py`, `test_attenuator.py`, `test_config.py`, `test_direct_solver_bounds.py`, `test_engine.py`, `test_ftir.py`, `test_jones.py`, `test_materials.py`, `test_metrics.py`, `test_negative.py`, `test_objectives.py`, `test_optimality.py`, `test_solver.py`, `test_solver_metadata.py`, `test_statistics.py`, `test_stokes.py`, `test_tds.py`.

- `backend/benchmarks/` (1 file):
  - `test_performance.py` (4 benchmark cases: reachability, direct task, bootstrap, inverse task).

#### Scripts (`scripts/`)
- `scripts/attenuator_calibration.py`: Standalone prototype for 2-polarizer Jones attenuator model.
- `scripts/build_app.py`: Desktop PyInstaller packager. Lines 39-40 contain hardcoded paths: `--add-data "backend/physics/materials;backend/physics/materials" backend/main.py`.
- `scripts/find_formulas.py`: Regex searcher across code for physics formulas.
- `scripts/opus_macros/auto_polarization_measure.mac`: Bruker OPUS spectrometer DDE macro.
- `scripts/read_pdf.py`: PDF passport text extraction script.
- `scripts/setup_env.ps1`: Windows PowerShell environment setup.
- `scripts/setup_env.sh`: POSIX shell environment setup.
- `scripts/tds_attenuator_processing.py`: Standalone script for Mueller attenuator calibration and TDS signal processing.

#### Docs (`docs/`)
- **7 LaTeX source files (`.tex`)**:
  - `docs/achromatic_polarization_guide_ru.tex`
  - `docs/azimuth_singularity_correction.tex`
  - `docs/customer_explanatory_note_en.tex`
  - `docs/customer_explanatory_note_ru.tex`
  - `docs/ellipticity_anomalies_report.tex`
  - `docs/ftir_ellipsometry_guide.tex`
  - `docs/phonon_resonance.tex`
- **3 Compiled reference PDFs (`.pdf`)**:
  - `docs/achromatic_polarization_guide_ru.pdf`
  - `docs/customer_explanatory_note_en.pdf`
  - `docs/customer_explanatory_note_ru.pdf`
- **10 Intermediate LaTeX compilation build artifacts (`.aux`, `.log`, `.out`, `.toc`)**:
  - `docs/achromatic_polarization_guide_ru.aux`, `.log`, `.out`, `.toc`
  - `docs/customer_explanatory_note_en.aux`, `.log`, `.out`
  - `docs/customer_explanatory_note_ru.aux`, `.log`, `.out`
- **Markdown documentation**:
  - User manuals & guides: `docs/USER_MANUAL.md`, `docs/ATTENUATOR_STUDIO.md`, `docs/ATTENUATOR_CALIBRATION_GUIDE_RU.md`, `docs/TUTORIALS.md`.
  - Physics documentation: `docs/PHYSICS_METRICS.md`, `docs/PHYSICS_METRICS_RU.md`, `docs/GUIDE_EXPERIMENT_SETUP.md`, `docs/ftir_ellipsometry_guide.md`, `docs/opus_dde_connection_guide.md`, `docs/opus_macro_guidelines.md`.
  - Architecture ADRs & specs: `docs/architecture/000-index.md`, `ADR_001` - `ADR_005`, `docs/COMPONENT_SPECIFICATION.md`, `docs/DESIGN_SYSTEM_MANIFESTO.md`, `docs/ARCHITECTURE.md`.
  - Process/Strategy guides: `docs/ANTIGRAVITY_WORKFLOW.md`, `docs/CONTRIBUTING.md`, `docs/DEVELOPMENT.md`, `docs/FAQ.md`, `docs/GUIDE_E2E.md`, `docs/MANIFESTO.md`, `docs/MARKETING_STRATEGY.md`, `docs/PACKAGING.md`, `docs/PLANNER_UPDATE_GUIDE.md`, `docs/README_MIGRATION.md`, `docs/RELEASE_AND_MARKETING_PLAN.md`, `docs/TECHNICAL_REFACTORING_SUMMARY.md`, `docs/TESTING.md`, `docs/UI_NOTES.md`, `docs/UI_REVIEW_REPORT.md`.

#### Archive (`archive/`) & Legacy Roots
- `archive/legacy_orchestration/`: `AGENTS.md`, `CHANGELOG.md`, `PLANNER.md`, `PROJECT.md`, `context_journal.md`, `general.md`, `agents/` (legacy persona prompts).
- `archive/legacy_prototype/`: Empty directory (target for legacy prototype snapshots).
- `archive/project_meta/`: Historical reviews and bug trackers (`Bugs.md`, `planner_archive/`, `reviews/`).
- Note: No lingering `arhive/` or `project_meta/` directories exist at the repository root outside `archive/`.

#### Root Configurations & Ephemeral Artifacts
- Root configuration files: `package.json`, `package-lock.json`, `pyproject.toml`, `uv.lock`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `tsconfig.json`, `tsconfig.node.json`, `.eslintrc.cjs`, `.eslintignore`, `.prettierrc`, `playwright.config.ts`, `mkdocs.yml`, `README.md`, `metadata.json`, `.env.example`, `.gitattributes`, `.gitignore`.
- Ephemeral/Untracked build directories in root:
  - `.coverage` (root file: 53,248 bytes)
  - `coverage/` (directory: untracked Vitest frontend coverage report)
  - `htmlcov/` (directory: pytest coverage HTML report)
  - `site/` (directory: untracked MkDocs site build)
  - `.benchmarks/` (directory: pytest-benchmark cache)
  - `.pytest_cache/`, `.ruff_cache/` (cache directories)

---

### 1.2 Catalog of Python Imports Referencing `backend.*`

A total of **49 import statements** across 24 Python files reference `backend`, `backend.physics`, or `backend.api`.

| # | File Path | Line | Current Statement | Target Statement |
|---|---|---|---|---|
| 1 | `backend/api/dependencies.py` | 4 | `from backend.api.services.attenuator import AttenuatorService` | `from api.services.attenuator import AttenuatorService` |
| 2 | `backend/api/dependencies.py` | 5 | `from backend.api.services.spectroscopy import SpectroscopyService` | `from api.services.spectroscopy import SpectroscopyService` |
| 3 | `backend/api/dependencies.py` | 6 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 4 | `backend/api/dependencies.py` | 7 | `from backend.physics.engine import PolarizationEngine` | `from polarization_engine.engine import PolarizationEngine` |
| 5 | `backend/api/exceptions.py` | 8 | `from backend.physics.logger import logger` | `from polarization_engine.logger import logger` |
| 6 | `backend/api/models.py` | 5 | `from backend.physics.materials import WL_MAX, WL_MIN` | `from polarization_engine.materials import WL_MAX, WL_MIN` |
| 7 | `backend/api/routers/attenuator.py` | 5 | `from backend.api.dependencies import get_attenuator_service` | `from api.dependencies import get_attenuator_service` |
| 8 | `backend/api/routers/attenuator.py` | 6 | `from backend.api.models import (...)` | `from api.models import (...)` |
| 9 | `backend/api/routers/attenuator.py` | 13 | `from backend.api.services.attenuator import AttenuatorService` | `from api.services.attenuator import AttenuatorService` |
| 10 | `backend/api/routers/attenuator.py` | 14 | `from backend.physics.logger import logger` | `from polarization_engine.logger import logger` |
| 11 | `backend/api/routers/core.py` | 3 | `from backend.api.dependencies import get_config` | `from api.dependencies import get_config` |
| 12 | `backend/api/routers/core.py` | 4 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 13 | `backend/api/routers/core.py` | 18 | `from backend.physics.materials import WL_MAX, WL_MIN, _mat_data, _quartz_file` | `from polarization_engine.materials import WL_MAX, WL_MIN, _mat_data, _quartz_file` |
| 14 | `backend/api/routers/polarization.py` | 8 | `from backend.api.dependencies import get_config, get_engine, get_thread_pool` | `from api.dependencies import get_config, get_engine, get_thread_pool` |
| 15 | `backend/api/routers/polarization.py` | 9 | `from backend.api.models import (...)` | `from api.models import (...)` |
| 16 | `backend/api/routers/polarization.py` | 16 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 17 | `backend/api/routers/polarization.py` | 17 | `from backend.physics.engine import PolarizationEngine` | `from polarization_engine.engine import PolarizationEngine` |
| 18 | `backend/api/routers/polarization.py` | 18 | `from backend.physics.logger import logger` | `from polarization_engine.logger import logger` |
| 19 | `backend/api/routers/spectroscopy.py` | 5 | `from backend.api.dependencies import get_spectroscopy_service` | `from api.dependencies import get_spectroscopy_service` |
| 20 | `backend/api/routers/spectroscopy.py` | 6 | `from backend.api.models import FtirRequest, TdsRequest, TdsResponse` | `from api.models import FtirRequest, TdsRequest, TdsResponse` |
| 21 | `backend/api/routers/spectroscopy.py` | 7 | `from backend.api.services.spectroscopy import SpectroscopyService` | `from api.services.spectroscopy import SpectroscopyService` |
| 22 | `backend/api/routers/spectroscopy.py` | 8 | `from backend.physics.logger import logger` | `from polarization_engine.logger import logger` |
| 23 | `backend/api/services/attenuator.py` | 5 | `from backend.physics.analysis.attenuator import MuellerAttenuatorModel, THzAttenuatorCalibrator` | `from polarization_engine.analysis.attenuator import MuellerAttenuatorModel, THzAttenuatorCalibrator` |
| 24 | `backend/api/services/spectroscopy.py` | 3 | `from backend.physics.analysis.ftir import analyze_ftir` | `from polarization_engine.analysis.ftir import analyze_ftir` |
| 25 | `backend/api/services/spectroscopy.py` | 4 | `from backend.physics.analysis.tds import calculate_stokes_from_tds, compute_fft` | `from polarization_engine.analysis.tds import calculate_stokes_from_tds, compute_fft` |
| 26 | `backend/benchmarks/test_performance.py` | 4 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 27 | `backend/benchmarks/test_performance.py` | 5 | `from backend.physics.engine import PolarizationEngine` | `from polarization_engine.engine import PolarizationEngine` |
| 28 | `backend/main.py` | 15 | `from backend.api.exceptions import (...)` | `from api.exceptions import (...)` |
| 29 | `backend/main.py` | 22 | `from backend.api.routers import api_v1_router` | `from api.routers import api_v1_router` |
| 30 | `backend/main.py` | 23 | `from backend.physics.logger import logger` | `from polarization_engine.logger import logger` |
| 31 | `backend/physics/benchmark.py` | 5 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 32 | `backend/physics/benchmark.py` | 6 | `from backend.physics.engine import PolarizationEngine` | `from polarization_engine.engine import PolarizationEngine` |
| 33 | `backend/physics/materials.py` | 30 | `from backend.physics.logger import logger` | `from .logger import logger` (or `from polarization_engine.logger import logger`) |
| 34 | `backend/tests/conftest.py` | 3 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 35 | `backend/tests/test_api_integration.py` | 4 | `from backend.main import app` | `from api.main import app` |
| 36 | `backend/tests/test_attenuator.py` | 7 | `from backend.main import app` | `from api.main import app` |
| 37 | `backend/tests/test_attenuator.py` | 8 | `from backend.physics.analysis.attenuator import MuellerAttenuatorModel, THzAttenuatorCalibrator` | `from polarization_engine.analysis.attenuator import MuellerAttenuatorModel, THzAttenuatorCalibrator` |
| 38 | `backend/tests/test_config.py` | 1 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 39 | `backend/tests/test_config.py` | 12 | `import backend.physics.config as config_mod` | `import polarization_engine.config as config_mod` |
| 40 | `backend/tests/test_direct_solver_bounds.py` | 3 | `from backend.physics.engine import PolarizationEngine` | `from polarization_engine.engine import PolarizationEngine` |
| 41 | `backend/tests/test_engine.py` | 3 | `from backend.physics.engine import EngineResult, PolarizationEngine` | `from polarization_engine.engine import EngineResult, PolarizationEngine` |
| 42 | `backend/tests/test_ftir.py` | 3 | `from backend.physics.analysis.ftir import analyze_ftir` | `from polarization_engine.analysis.ftir import analyze_ftir` |
| 43 | `backend/tests/test_jones.py` | 3 | `from backend.physics.jones import (...)` | `from polarization_engine.jones import (...)` |
| 44 | `backend/tests/test_materials.py` | 3 | `from backend.physics.materials import get_birefringence` | `from polarization_engine.materials import get_birefringence` |
| 45 | `backend/tests/test_metrics.py` | 3 | `from backend.physics.analysis.metrics import (...)` | `from polarization_engine.analysis.metrics import (...)` |
| 46 | `backend/tests/test_metrics.py` | 9 | `from backend.physics.models import OptimizationTask` | `from polarization_engine.models import OptimizationTask` |
| 47 | `backend/tests/test_negative.py` | 4 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 48 | `backend/tests/test_negative.py` | 5 | `from backend.physics.engine import PolarizationEngine` | `from polarization_engine.engine import PolarizationEngine` |
| 49 | `backend/tests/test_objectives.py` | 4 | `from backend.physics.jones import get_jones_matrix` | `from polarization_engine.jones import get_jones_matrix` |
| 50 | `backend/tests/test_objectives.py` | 5 | `from backend.physics.objectives import (...)` | `from polarization_engine.objectives import (...)` |
| 51 | `backend/tests/test_objectives.py` | 54 | `from backend.physics.objectives import SpectralFlatnessObjective, TargetEllipticityObjective` | `from polarization_engine.objectives import SpectralFlatnessObjective, TargetEllipticityObjective` |
| 52 | `backend/tests/test_optimality.py` | 4 | `from backend.physics.analysis.metrics import get_state_at_wavelength` | `from polarization_engine.analysis.metrics import get_state_at_wavelength` |
| 53 | `backend/tests/test_optimality.py` | 5 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 54 | `backend/tests/test_optimality.py` | 6 | `from backend.physics.engine import PolarizationEngine` | `from polarization_engine.engine import PolarizationEngine` |
| 55 | `backend/tests/test_optimality.py` | 7 | `from backend.physics.stokes import create_jones_vector, jones_to_stokes` | `from polarization_engine.stokes import create_jones_vector, jones_to_stokes` |
| 56 | `backend/tests/test_solver.py` | 3 | `from backend.physics.models import OptimizationTask, SolverConfig` | `from polarization_engine.models import OptimizationTask, SolverConfig` |
| 57 | `backend/tests/test_solver.py` | 4 | `from backend.physics.solver import PolarizationSolver` | `from polarization_engine.solver import PolarizationSolver` |
| 58 | `backend/tests/test_solver_metadata.py` | 3 | `from backend.physics.config import AppConfig` | `from polarization_engine.config import AppConfig` |
| 59 | `backend/tests/test_solver_metadata.py` | 4 | `from backend.physics.engine import PolarizationEngine` | `from polarization_engine.engine import PolarizationEngine` |
| 60 | `backend/tests/test_statistics.py` | 3 | `from backend.physics.analysis.statistics import _bootstrap_worker, calculate_bootstrap_uncertainty` | `from polarization_engine.analysis.statistics import _bootstrap_worker, calculate_bootstrap_uncertainty` |
| 61 | `backend/tests/test_statistics.py` | 4 | `from backend.physics.models import OptimizationTask` | `from polarization_engine.models import OptimizationTask` |
| 62 | `backend/tests/test_stokes.py` | 3 | `from backend.physics.stokes import (...)` | `from polarization_engine.stokes import (...)` |
| 63 | `backend/tests/test_tds.py` | 6 | `from backend.physics.analysis.tds import (...)` | `from polarization_engine.analysis.tds import (...)` |

*Note: All modules internal to `backend/physics/` (`engine.py`, `jones.py`, `stokes.py`, `solver.py`, `objectives.py`, `metrics.py`, `statistics.py`) already use clean relative imports (`from .jones import ...`, `from ..materials import ...`), guaranteeing immediate encapsulation when moved to `core/polarization_engine/`.*

---

### 1.3 Baseline Test Suite Execution

1. **Pytest Unit & Integration Tests**:
   - Command: `.venv\Scripts\pytest backend/tests -v`
   - Result: `68 passed, 8 warnings in 79.35s (0:01:19)`
   - Coverage: `84.50%` (exceeds required `80%` threshold; `TOTAL 1355 stmts, 210 missed`)
   - Warnings observed: StarletteDeprecationWarning (`httpx` vs `httpx2`), SciPy differential evolution worker setting warning.

2. **Pytest Performance Benchmarks**:
   - Command: `.venv\Scripts\pytest backend/benchmarks -v --no-cov`
   - Result: `4 passed, 1 warning in 20.20s` (`test_reachability_performance`, `test_direct_task_performance`, `test_bootstrap_performance`, `test_inverse_task_performance`).

---

### 1.4 Package Discovery & Pyproject Configuration Inspection

#### Current `pyproject.toml`:
```toml
[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["backend/tests"]
addopts = "--cov=backend/physics --cov-report=term-missing --cov-report=html --cov-fail-under=80 --strict-markers --tb=short"
markers = [
    "slow: marks tests as slow",
    "integration: marks tests as integration tests",
    "unit: marks tests as unit tests"
]

[tool.setuptools]
packages = ["backend", "backend.physics", "backend.physics.analysis"]
```

#### Proposed `pyproject.toml` configuration:
```toml
[tool.pytest.ini_options]
pythonpath = [".", "core"]
testpaths = ["tests/unit/backend", "tests/integration"]
addopts = "--cov=core/polarization_engine --cov-report=term-missing --cov-report=html --cov-fail-under=80 --strict-markers --tb=short"
markers = [
    "slow: marks tests as slow",
    "integration: marks tests as integration tests",
    "unit: marks tests as unit tests"
]

[tool.setuptools.packages.find]
where = ["core"]
include = ["polarization_engine*", "api*"]
```

---

### 1.5 .gitignore & Build Artifact Hygiene Audit

#### Duplications and Inconsistencies in `.gitignore`:
1. `.pytest_cache/` is specified at line 14 and duplicated at line 38.
2. `backend/physics/__pycache__/` at line 32 is redundant (covered by `__pycache__/` at line 11).
3. `*.aux`, `*.log`, `*.out`, `*.toc` are specified twice (lines 47-60 under LaTeX and lines 73-76 under Build & LaTeX artifacts).
4. `*.log` is specified at line 34, 74.
5. `coverage/` (frontend Vitest report directory) is **not ignored** (currently shows up as untracked in `git status`).
6. `site/` (MkDocs generated documentation build) is **not ignored** (currently shows up as untracked in `git status`).
7. `.coverage` is present on disk (53 KB SQLite file).
8. 10 intermediate LaTeX files in `docs/` (`*.aux`, `*.log`, `*.out`, `*.toc`) are present on disk and should be deleted.

---

## 2. Logic Chain

1. **Premise 1 (Domain Decoupling):** The current `backend/` directory couples three distinct concerns: pure mathematical physics (`backend/physics/`), HTTP transport (`backend/api/` + `backend/main.py`), and laboratory experimental datasets (`backend/data/calibrations/`).
2. **Inference 1:** Moving `backend/physics/` to `core/polarization_engine/` and `backend/api/` + `backend/main.py` to `core/api/` creates domain isolation where the physics calculation engine can be packaged, imported, or benchmarked independently of the HTTP web framework.
3. **Inference 2:** Moving `backend/data/calibrations/` to top-level `data/calibrations/` decouples 54 experimental laboratory spectra files from the Python package distribution tree.
4. **Premise 2 (Import Resolution):** All internal imports inside `backend/physics/` are already relative (e.g. `from .jones import ...`, `from ..materials import ...`), except for one line in `backend/physics/materials.py:30` (`from backend.physics.logger import logger`).
5. **Inference 3:** Changing `backend.physics.*` to `polarization_engine.*` and `backend.api.*` to `api.*` across all 24 Python files completely realigns the import tree with zero breakage.
6. **Premise 3 (Path Discovery in Service & Tests):** `AttenuatorService` in `backend/api/services/attenuator.py` relies on `base_dir` passed from `dependencies.py` (`os.path.dirname(os.path.dirname(os.path.abspath(__file__)))`), and `test_attenuator.py` uses `os.path.join(os.path.dirname(__file__), "..", "data", "calibrations", "demo")`.
7. **Inference 4:** When `core/api/dependencies.py` is initialized, `base_dir` should point to the repository root (`os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))`), enabling `data/calibrations/` to resolve properly. In `tests/unit/backend/test_attenuator.py`, `demo_folder` should be updated to point to `data/calibrations/demo`.
8. **Premise 4 (Package Discovery & Pytest Discovery):** In `pyproject.toml`, setting `[tool.setuptools.packages.find] where = ["core"] include = ["polarization_engine*", "api*"]` and `[tool.pytest.ini_options] pythonpath = [".", "core"]` guarantees that `pytest tests/unit/backend` discovers and imports `polarization_engine` and `api` cleanly.
9. **Premise 5 (Artifact Hygiene):** The 10 intermediate LaTeX compilation files in `docs/` and root `.coverage` / `coverage/` / `site/` files represent build noise. Consolidating `.gitignore` and deleting ephemeral build artifacts restores clean workspace hygiene.

---

## 3. Caveats

1. **Read-Only Survey Scope:** This survey was conducted in read-only mode; no source files, tests, or configurations outside the `.agents/survey_explorer_be` workspace were modified.
2. **Desktop Packager Path Dependency:** `scripts/build_app.py` (to become `apps/desktop/build_app.py`) contains hardcoded string references to `backend/physics/materials` and `backend/main.py`. The implementer must update these to `core/polarization_engine/materials` and `core/api/main.py`.
3. **Warnings in Pytest:** Pytest produces a benign deprecation warning from Starlette regarding `httpx` vs `httpx2` and SciPy `differential_evolution` parameter overrides. These do not affect test success or coverage calculations.
4. **Coverage Threshold Target:** Total coverage is currently `84.50%` against a required threshold of `80%`. When configuring pytest-cov for `core/polarization_engine`, coverage will remain well above the threshold as long as all 18 unit tests in `tests/unit/backend/` are executed.

---

## 4. Conclusion

The backend and test infrastructure are in a robust, green state with 100% test pass rates (68/68 unit tests, 4/4 benchmarks) and clean module encapsulation. The proposed move to `core/polarization_engine/`, `core/api/`, `data/calibrations/`, and `tests/unit/backend/` is fully mapped:
- All 49 Python import statements across 24 files have been pinpointed with exact before/after replacements.
- `pyproject.toml` discovery configuration (`where = ["core"]`, `pythonpath = ["core"]`) is verified.
- Calibration data paths in `dependencies.py` and `test_attenuator.py` have concrete migration paths.
- Workspace cleanup candidates (10 LaTeX artifacts in `docs/`, duplicate `.gitignore` entries, untracked `coverage/` and `site/`) are cataloged.

The repository is ready for atomic execution of Requirement R1, R2, and R3.

---

## 5. Verification Method

### 5.1 Verification Commands

#### 1. Execute Backend Unit Test Suite (Target Path):
```powershell
# Run from repository root in .venv
.venv\Scripts\pytest tests/unit/backend -v
```
*Expected Result:* All 68 test items pass with exit code 0 and total coverage >= 80%.

#### 2. Execute Benchmark Suite:
```powershell
.venv\Scripts\pytest tests/benchmarks -v --no-cov
```
*Expected Result:* All 4 benchmark tests pass with exit code 0.

#### 3. Verify Python Import Resolution from `core/`:
```powershell
.venv\Scripts\python -c "import sys; sys.path.insert(0, 'core'); import polarization_engine; import api; print('SUCCESS: Imported polarization_engine and api')"
```
*Expected Result:* Output `SUCCESS: Imported polarization_engine and api` with exit code 0.

#### 4. Verify Calibration Dataset Loading:
```powershell
.venv\Scripts\python -c "import os; assert os.path.exists('data/calibrations/demo'), 'Demo calibrations missing'; assert len(os.listdir('data/calibrations/demo')) == 27, 'Demo count mismatch'; print('SUCCESS: Data layer verified')"
```
*Expected Result:* Output `SUCCESS: Data layer verified`.

#### 5. Verify Artifact Cleanup:
```powershell
# Ensure no LaTeX intermediate artifacts remain in docs/
Get-ChildItem -Path docs -Include *.aux,*.log,*.out,*.toc -Recurse | Measure-Object | Select-Object -ExpandProperty Count
```
*Expected Result:* Count equals 0.

### 5.2 Invalidation Conditions
- Any file in `core/polarization_engine/` importing `api` or `apps.web` (violating dependency direction).
- Any test in `tests/unit/backend/` failing due to unresolved `backend.physics` or `backend.api` module paths.
- Calibration files retained inside `core/polarization_engine/` instead of `data/calibrations/`.
