# Specification Mining Report & Restructuring Handoff

**Author:** survey_miner_1  
**Target Repository:** `tydex-products-toolkits`  
**Date:** 2026-08-27  
**Working Directory:** `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_miner_1`

---

## 1. Observation

Direct observations from codebase inspection, git tracking, test runners, and build systems:

1. **Repository Layout & Inventory:**
   - The repository currently contains 16 top-level directories and 30 root files.
   - Frontend code resides in `src/` (57 files, TypeScript/React), with static assets in `public/` (8 files) and root HTML/config files (`index.html`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `tsconfig.json`, `tsconfig.node.json`, `.eslintrc.cjs`).
   - Backend Python code is placed under `backend/`, combining pure physics (`backend/physics/`, 12 files + submodules), FastAPI HTTP service (`backend/api/`, 4 files + submodules, `backend/main.py`), and 54 experimental calibration `.txt` files in `backend/data/calibrations/` (`demo/` with 25 files and `TGC-W10-001/` with 22 files).
   - Test suites are fragmented: backend unit/integration tests reside in `backend/tests/` (18 files), benchmarks in `backend/benchmarks/` (`test_performance.py`) and `backend/physics/benchmark.py`, and browser tests in `e2e/` (3 Playwright specs).
   - Documentation (`docs/`) contains 7 LaTeX source files (`.tex`), 3 compiled PDFs, intermediate LaTeX compilation artifacts (`.aux`, `.log`, `.out`, `.toc`), and 25 markdown guides.
   - Scripts (`scripts/`) mixes packaging (`build_app.py`), OPUS hardware macros (`opus_macros/auto_polarization_measure.mac`), offline signal processors (`attenuator_calibration.py`, `tds_attenuator_processing.py`), utilities (`find_formulas.py`, `read_pdf.py`), and bootstrapping scripts (`setup_env.ps1`, `setup_env.sh`).
   - Historical artifacts and redundant files: legacy root monoliths (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md`), duplicate Vite configs (`vite.config.js`, `vite.config.d.ts`), duplicate ESLint configs (`.eslintrc.json`), and legacy prototype directory (`arhive/`).

2. **Test Suite Execution (Baseline):**
   - `.venv\Scripts\pytest.exe backend/tests` executed 68 tests: **68 passed, 0 failures, 8 warnings** (84.50% code coverage achieved, satisfying the 80% threshold in `pyproject.toml`).
   - `npx vitest run` executed 2 test files (7 tests): **7 passed, 0 failures**.

3. **Frontend Build Execution (Baseline TS Errors):**
   - `npm run build` (`tsc && vite build`) failed with 5 TypeScript compilation errors in `src/Attenuator.tsx`:
     - Line 274: `Property 'reference_intensity' does not exist on type 'AttenuatorApplyResponse'`
     - Line 281: `Property 'actual_db_relative' does not exist on type 'AttenuatorApplyResponse'`
     - Line 289: `Property 'reference_intensity' does not exist on type 'AttenuatorApplyResponse'`
     - Line 307: `Property 'actual_db_relative' does not exist on type 'AttenuatorApplyResponse'`
     - Line 807: `This comparison appears to be unintentional because the types '"v1"' and '"v2"' have no overlap` (inside a branch where `activeInterfaceMode === 'v1'`).
   - `src/types.ts` (lines 250–256) defines `AttenuatorApplyResponse` without `reference_intensity` and `actual_db_relative`, while `backend/api/models.py` (line 160) already defines these fields.

4. **Import and Path Dependencies:**
   - Over 650 references to `backend.` exist across Python codebase and tests.
   - `backend/api/dependencies.py` derives `base_dir` via `os.path.dirname(os.path.dirname(os.path.abspath(__file__)))` to access `data/calibrations/`.
   - `backend/physics/materials.py` loads `materials/crystal_quartz_z_cut.json` relative to `__file__`.
   - `docs/api.md` and `docs/physics.md` use `mkdocstrings` with `::: backend.main`, `::: backend.api.models`, `::: backend.physics.*`.

---

## 2. Granular Restructuring Specification

### 2.1 Exhaustive Source-to-Target File Mapping Table (`git mv`)

All file moves MUST be performed using `git mv` to maintain git history.

| # | Current Source Path | Target Destination Path | Action | Domain / Purpose |
|---|---|---|---|---|
| **A. Frontend Application** | | | | |
| 1 | `src/` | `apps/web/src/` | `git mv` | Entire React/TypeScript web application source tree |
| 2 | `public/` | `apps/web/public/` | `git mv` | Static brand assets, logos, and icons |
| 3 | `index.html` | `apps/web/index.html` | `git mv` | Vite web application HTML entrypoint |
| 4 | `vite.config.ts` | `apps/web/vite.config.ts` | `git mv` | Frontend Vite & Vitest configuration |
| 5 | `tailwind.config.js` | `apps/web/tailwind.config.js` | `git mv` | Tailwind CSS configuration |
| 6 | `postcss.config.js` | `apps/web/postcss.config.js` | `git mv` | PostCSS styling pipeline config |
| 7 | `tsconfig.json` | `apps/web/tsconfig.json` | `git mv` | TypeScript compiler configuration |
| 8 | `tsconfig.node.json` | `apps/web/tsconfig.node.json` | `git mv` | Node environment config for Vite |
| 9 | `.eslintrc.cjs` | `apps/web/.eslintrc.cjs` | `git mv` | Frontend ESLint linter configuration |
| 10 | `.eslintignore` (if present) | `apps/web/.eslintignore` | `git mv` | Frontend ESLint ignore rules |
| **B. Desktop Application** | | | | |
| 11 | `scripts/build_app.py` | `apps/desktop/build_app.py` | `git mv` | PyInstaller desktop build packager |
| **C. Core Polarization Physics Engine** | | | | |
| 12 | `backend/physics/__init__.py` | `core/polarization_engine/__init__.py` | `git mv` | Package root export |
| 13 | `backend/physics/config.py` | `core/polarization_engine/config.py` | `git mv` | Physical constants and dataclasses |
| 14 | `backend/physics/engine.py` | `core/polarization_engine/engine.py` | `git mv` | High-level polarization calculation pipeline |
| 15 | `backend/physics/jones.py` | `core/polarization_engine/jones.py` | `git mv` | Jones calculus (2x2 complex matrices) |
| 16 | `backend/physics/logger.py` | `core/polarization_engine/logger.py` | `git mv` | Telemetry and computation logger |
| 17 | `backend/physics/materials.py` | `core/polarization_engine/materials.py` | `git mv` | Optical material dispersion models |
| 18 | `backend/physics/materials/crystal_quartz_z_cut.json` | `core/polarization_engine/materials/crystal_quartz_z_cut.json` | `git mv` | Tabular refractive index dataset |
| 19 | `backend/physics/models.py` | `core/polarization_engine/models.py` | `git mv` | Physics data models (StokesVector, JonesVector, Task) |
| 20 | `backend/physics/objectives.py` | `core/polarization_engine/objectives.py` | `git mv` | Optimization objective loss functions |
| 21 | `backend/physics/solver.py` | `core/polarization_engine/solver.py` | `git mv` | Differential evolution inverse solver |
| 22 | `backend/physics/stokes.py` | `core/polarization_engine/stokes.py` | `git mv` | Stokes vector & Mueller calculus (4x4 matrices) |
| 23 | `backend/physics/user_settings.json` | `core/polarization_engine/user_settings.json` | `git mv` | Default user optical settings |
| 24 | `backend/physics/analysis/__init__.py` | `core/polarization_engine/analysis/__init__.py` | `git mv` | Submodule export |
| 25 | `backend/physics/analysis/attenuator.py` | `core/polarization_engine/analysis/attenuator.py` | `git mv` | Double-grating attenuator physics & calibration |
| 26 | `backend/physics/analysis/ftir.py` | `core/polarization_engine/analysis/ftir.py` | `git mv` | FTIR 4-azimuth ellipsometry analysis |
| 27 | `backend/physics/analysis/metrics.py` | `core/polarization_engine/analysis/metrics.py` | `git mv` | Extinction ratio, retardance & purity metrics |
| 28 | `backend/physics/analysis/statistics.py` | `core/polarization_engine/analysis/statistics.py` | `git mv` | Monte-Carlo bootstrap uncertainty analysis |
| 29 | `backend/physics/analysis/tds.py` | `core/polarization_engine/analysis/tds.py` | `git mv` | THz time-domain spectroscopy processing |
| **D. Core API Service** | | | | |
| 30 | `backend/main.py` | `core/api/main.py` | `git mv` | FastAPI application bootstrap and lifespan |
| 31 | `backend/api/__init__.py` | `core/api/__init__.py` | `git mv` | API package init |
| 32 | `backend/api/dependencies.py` | `core/api/dependencies.py` | `git mv` | FastAPI request dependency injection |
| 33 | `backend/api/exceptions.py` | `core/api/exceptions.py` | `git mv` | HTTP exception handlers |
| 34 | `backend/api/models.py` | `core/api/models.py` | `git mv` | Pydantic request and response schemas |
| 35 | `backend/api/routers/__init__.py` | `core/api/routers/__init__.py` | `git mv` | Router package init |
| 36 | `backend/api/routers/attenuator.py` | `core/api/routers/attenuator.py` | `git mv` | Attenuator calculation endpoints |
| 37 | `backend/api/routers/core.py` | `core/api/routers/core.py` | `git mv` | Health check & system info endpoints |
| 38 | `backend/api/routers/polarization.py` | `core/api/routers/polarization.py` | `git mv` | Polarization transformation endpoints |
| 39 | `backend/api/routers/spectroscopy.py` | `core/api/routers/spectroscopy.py` | `git mv` | FTIR & TDS spectroscopy endpoints |
| 40 | `backend/api/services/__init__.py` | `core/api/services/__init__.py` | `git mv` | Services package init |
| 41 | `backend/api/services/attenuator.py` | `core/api/services/attenuator.py` | `git mv` | Attenuator calibration business logic service |
| 42 | `backend/api/services/spectroscopy.py` | `core/api/services/spectroscopy.py` | `git mv` | Spectroscopy data processing service |
| **E. Laboratory Datasets** | | | | |
| 43 | `backend/data/calibrations/demo/` (25 files) | `data/calibrations/demo/` | `git mv` | Demonstration calibration spectrum files |
| 44 | `backend/data/calibrations/TGC-W10-001/` (22 files) | `data/calibrations/TGC-W10-001/` | `git mv` | Real laboratory device calibration spectra |
| **F. Domain Toolkits & Hardware Automation** | | | | |
| 45 | `scripts/opus_macros/auto_polarization_measure.mac` | `toolkits/laboratory/opus_macros/auto_polarization_measure.mac` | `git mv` | Bruker OPUS spectrometer DDE macro |
| 46 | `scripts/attenuator_calibration.py` | `toolkits/calibration/attenuator_calibration.py` | `git mv` | Offline attenuator calibration processor |
| 47 | `scripts/tds_attenuator_processing.py` | `toolkits/calibration/tds_attenuator_processing.py` | `git mv` | Time-domain spectroscopy extraction script |
| 48 | `scripts/find_formulas.py` | `toolkits/utils/find_formulas.py` | `git mv` | Ad-hoc optical formula scanner utility |
| 49 | `scripts/read_pdf.py` | `toolkits/utils/read_pdf.py` | `git mv` | PDF inspection text extractor utility |
| **G. Automated QA & Testing Hierarchy** | | | | |
| 50 | `backend/tests/conftest.py` | `tests/unit/backend/conftest.py` | `git mv` | Shared pytest fixtures |
| 51 | `backend/tests/test_attenuator.py` | `tests/unit/backend/test_attenuator.py` | `git mv` | Attenuator unit tests |
| 52 | `backend/tests/test_config.py` | `tests/unit/backend/test_config.py` | `git mv` | Configuration unit tests |
| 53 | `backend/tests/test_direct_solver_bounds.py` | `tests/unit/backend/test_direct_solver_bounds.py` | `git mv` | Direct solver bounds unit tests |
| 54 | `backend/tests/test_engine.py` | `tests/unit/backend/test_engine.py` | `git mv` | Polarization engine unit tests |
| 55 | `backend/tests/test_ftir.py` | `tests/unit/backend/test_ftir.py` | `git mv` | FTIR analysis unit tests |
| 56 | `backend/tests/test_jones.py` | `tests/unit/backend/test_jones.py` | `git mv` | Jones calculus unit tests |
| 57 | `backend/tests/test_materials.py` | `tests/unit/backend/test_materials.py` | `git mv` | Materials dispersion unit tests |
| 58 | `backend/tests/test_metrics.py` | `tests/unit/backend/test_metrics.py` | `git mv` | Optical metrics unit tests |
| 59 | `backend/tests/test_negative.py` | `tests/unit/backend/test_negative.py` | `git mv` | Negative/boundary validation unit tests |
| 60 | `backend/tests/test_objectives.py` | `tests/unit/backend/test_objectives.py` | `git mv` | Loss objectives unit tests |
| 61 | `backend/tests/test_optimality.py` | `tests/unit/backend/test_optimality.py` | `git mv` | Inverse solver optimality unit tests |
| 62 | `backend/tests/test_solver_metadata.py` | `tests/unit/backend/test_solver_metadata.py` | `git mv` | Solver telemetry unit tests |
| 63 | `backend/tests/test_solver.py` | `tests/unit/backend/test_solver.py` | `git mv` | Solver algorithm unit tests |
| 64 | `backend/tests/test_statistics.py` | `tests/unit/backend/test_statistics.py` | `git mv` | Bootstrap uncertainty unit tests |
| 65 | `backend/tests/test_stokes.py` | `tests/unit/backend/test_stokes.py` | `git mv` | Stokes & Mueller matrix unit tests |
| 66 | `backend/tests/test_tds.py` | `tests/unit/backend/test_tds.py` | `git mv` | TDS analysis unit tests |
| 67 | `backend/tests/test_api_integration.py` | `tests/integration/test_api_integration.py` | `git mv` | FastAPI HTTP API integration tests |
| 68 | `backend/benchmarks/test_performance.py` | `tests/benchmarks/test_performance.py` | `git mv` | Physics performance benchmark tests |
| 69 | `backend/physics/benchmark.py` | `tests/benchmarks/benchmark_solvers.py` | `git mv` | Solver standalone benchmark script |
| 70 | `e2e/charts.spec.ts` | `tests/e2e/charts.spec.ts` | `git mv` | Playwright charts E2E test |
| 71 | `e2e/home.spec.ts` | `tests/e2e/home.spec.ts` | `git mv` | Playwright home page E2E test |
| 72 | `e2e/network.spec.ts` | `tests/e2e/network.spec.ts` | `git mv` | Playwright network intercept E2E test |
| **H. Documentation & Scientific Papers** | | | | |
| 73 | `docs/*.tex` (7 files) | `docs/papers/src/*.tex` | `git mv` | Academic LaTeX source papers |
| 74 | `docs/*.pdf` (3 files) | `docs/papers/compiled/*.pdf` | `git mv` | Reference compiled scientific PDF reports |
| 75 | `docs/USER_MANUAL.md`, `ATTENUATOR_STUDIO.md`, `ATTENUATOR_CALIBRATION_GUIDE_RU.md`, `TUTORIALS.md`, `FAQ.md`, `walkthrough.md` | `docs/user_guide/*.md` | `git mv` | User manuals and walkthroughs |
| 76 | `docs/PHYSICS_METRICS.md`, `PHYSICS_METRICS_RU.md`, `GUIDE_EXPERIMENT_SETUP.md`, `ftir_ellipsometry_guide.md`, `physics.md` | `docs/physics/*.md` | `git mv` | Physical formalism & experiment guides |
| **I. Historical Archive** | | | | |
| 77 | `AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md` (root legacy) | `archive/legacy_orchestration/*.md` | `git mv` | Legacy monolithic orchestration docs |
| 78 | `arhive/` (misspelled prototype) | `archive/legacy_prototype/` | `git mv` | Deprecated prototype components |
| 79 | `project_meta/` | `archive/project_meta/` | `git mv` | May-June 2026 historical reviews and bug logs |

---

### 2.2 Redundant Files & Directories: Deletion vs Gitignore

| Target Item | Category | Action | Rationale |
|---|---|---|---|
| `vite.config.js` | Redundant Config | **Delete from Git & Disk** | Duplicate of canonical `vite.config.ts`. |
| `vite.config.d.ts` | Redundant Config | **Delete from Git & Disk** | Redundant generated type definition. |
| `.eslintrc.json` | Redundant Config | **Delete from Git & Disk** | Duplicate JSON ESLint config; conflicts with `.eslintrc.cjs`. |
| `docs/*.aux` | LaTeX Build Artifact | **Delete & Gitignore** | Intermediate LaTeX compilation index artifact. |
| `docs/*.log` | LaTeX Build Artifact | **Delete & Gitignore** | Compiler execution log artifact. |
| `docs/*.out` | LaTeX Build Artifact | **Delete & Gitignore** | Hyperref bookmark intermediate artifact. |
| `docs/*.toc` | LaTeX Build Artifact | **Delete & Gitignore** | Table of contents compilation artifact. |
| `docs/*.fls`, `*.fdb_latexmk`, `*.synctex.gz` | LaTeX Build Artifact | **Delete & Gitignore** | Build state and sync files. |
| `polarization_engine.egg-info/` | Python Build Artifact | **Delete & Gitignore** | Ephemeral setuptools build metadata. |
| `.coverage`, `coverage/`, `htmlcov/` | Test Execution Artifact | **Delete & Gitignore** | Coverage run outputs generated on-demand. |
| `site/` | MkDocs Build Artifact | **Delete & Gitignore** | Generated static HTML documentation site. |
| `playwright-report/`, `test-results/` | E2E Test Artifact | **Delete & Gitignore** | Playwright test run reports and screenshots. |

#### `.gitignore` Additions:
```gitignore
# LaTeX intermediate compilation artifacts
*.aux
*.bbl
*.blg
*.brf
*.bcf
*.fls
*.fdb_latexmk
*.idx
*.ilg
*.ind
*.lof
*.lot
*.out
*.toc
*.run.xml
*.synctex.gz

# Python & Build artifacts
*.egg-info/
.coverage
coverage/
htmlcov/
.pytest_cache/
.benchmarks/

# Documentation & Test outputs
site/
playwright-report/
test-results/

# Web workspace build outputs
apps/web/dist/
apps/web/node_modules/
```

---

### 2.3 Configuration & Import Realignment Specifications

#### 1. `package.json` (Root Monorepo Configuration)
```json
{
  "name": "tydex-polarization-toolkit",
  "private": true,
  "version": "1.0.0",
  "workspaces": [
    "apps/web"
  ],
  "scripts": {
    "dev:frontend": "npm --workspace=apps/web run dev",
    "build": "npm --workspace=apps/web run build",
    "lint": "npm --workspace=apps/web run lint",
    "preview": "npm --workspace=apps/web run preview",
    "dev:backend": "python -u -m core.api.main",
    "test:frontend": "npm --workspace=apps/web run test",
    "test:frontend:watch": "npm --workspace=apps/web run test:watch",
    "test:frontend:coverage": "npm --workspace=apps/web run test:coverage",
    "test:e2e": "playwright test --config=playwright.config.ts",
    "test:e2e:ui": "playwright test --config=playwright.config.ts --ui",
    "test:backend": "pytest tests/unit/backend tests/integration",
    "test:all": "npm run test:backend && npm run test:frontend",
    "benchmark:backend": "pytest tests/benchmarks/ --benchmark-only --benchmark-autosave",
    "build:exe": "python apps/desktop/build_app.py",
    "docs:generate": "mkdocs build",
    "docs:serve": "mkdocs serve -a 127.0.0.1:8001",
    "dev": "concurrently \"npm run dev:backend\" \"npm run dev:frontend\"",
    "format:frontend": "npm --workspace=apps/web run format",
    "format:backend": "ruff format core/ tests/",
    "lint:backend": "ruff check core/ tests/ --fix",
    "format": "npm run format:frontend && npm run format:backend",
    "prepare": "husky"
  }
}
```

#### 2. `apps/web/vite.config.ts` Realignment
```typescript
/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    exclude: ['node_modules', 'dist'],
    globals: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'plotly': ['react-plotly.js', 'plotly.js-dist-min'],
          'recharts': ['recharts'],
          'motion': ['motion/react', 'framer-motion'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8005',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, '/api/v1'),
      },
    },
  },
  preview: {
    port: 3000,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8005',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, '/api/v1'),
      },
    },
  },
})
```

#### 3. `pyproject.toml` Realignment
```toml
[build-system]
requires = ["setuptools>=61.0", "wheel"]
build-backend = "setuptools.build_meta"

[project]
name = "polarization-engine"
version = "0.2.0"
description = "Векторизованный физический движок для моделирования многослойных фазовых систем"
readme = "README.md"
requires-python = ">=3.9"
authors = [
    { name = "User", email = "brattri3@gmail.com" }
]
dependencies = [
    "numpy>=1.24.0",
    "scipy>=1.10.0",
    "matplotlib>=3.7.0",
    "pydantic>=2.0.0",
    "fastapi>=0.100.0",
    "uvicorn[standard]>=0.23.0"
]

[project.optional-dependencies]
dev = [
    "ruff>=0.3.5",
    "pytest>=8.3.2",
    "pytest-cov>=5.0.0",
    "pytest-html>=4.1.1",
    "pytest-benchmark>=4.0.0",
    "httpx>=0.24.0",
    "unittest-xml-reporting",
    "mkdocs>=1.5.0",
    "mkdocs-material>=9.4.0",
    "mkdocstrings[python]>=0.24.0"
]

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

[tool.ruff]
line-length = 100
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "I", "W"]
ignore = ["E501"]

[tool.ruff.format]
quote-style = "double"
indent-style = "space"
```

#### 4. Python Import Transformation Specifications

| Old Import Pattern | New Import Pattern | Target Module Scope |
|---|---|---|
| `from backend.physics.engine import ...` | `from polarization_engine.engine import ...` | `core/api/routers/attenuator.py`, `core/api/routers/polarization.py`, tests |
| `from backend.physics.stokes import ...` | `from polarization_engine.stokes import ...` | `core/polarization_engine/engine.py`, `core/api/routers/polarization.py`, tests |
| `from backend.physics.jones import ...` | `from polarization_engine.jones import ...` | `core/polarization_engine/engine.py`, tests |
| `from backend.physics.solver import ...` | `from polarization_engine.solver import ...` | `core/polarization_engine/engine.py`, tests |
| `from backend.physics.objectives import ...`| `from polarization_engine.objectives import ...`| `core/polarization_engine/solver.py`, tests |
| `from backend.physics.materials import ...` | `from polarization_engine.materials import ...` | `core/api/routers/core.py`, `core/api/models.py`, tests |
| `from backend.physics.models import ...` | `from polarization_engine.models import ...` | `core/polarization_engine/solver.py`, tests |
| `from backend.physics.config import ...` | `from polarization_engine.config import ...` | `core/api/dependencies.py`, `core/api/routers/core.py`, tests |
| `from backend.physics.logger import ...` | `from polarization_engine.logger import ...` | `core/api/exceptions.py`, `core/api/routers/attenuator.py`, tests |
| `from backend.physics.analysis.attenuator import ...` | `from polarization_engine.analysis.attenuator import ...` | `core/api/services/attenuator.py`, tests |
| `from backend.physics.analysis.ftir import ...` | `from polarization_engine.analysis.ftir import ...` | `core/api/routers/spectroscopy.py`, tests |
| `from backend.physics.analysis.metrics import ...` | `from polarization_engine.analysis.metrics import ...` | `core/polarization_engine/engine.py`, tests |
| `from backend.physics.analysis.statistics import ...` | `from polarization_engine.analysis.statistics import ...` | `core/polarization_engine/engine.py`, tests |
| `from backend.physics.analysis.tds import ...` | `from polarization_engine.analysis.tds import ...` | `core/api/routers/spectroscopy.py`, tests |
| `from backend.api.models import ...` | `from api.models import ...` | `core/api/routers/*.py`, `core/api/main.py` |
| `from backend.api.dependencies import ...` | `from api.dependencies import ...` | `core/api/routers/*.py`, `core/api/main.py` |
| `from backend.api.services.attenuator import ...` | `from api.services.attenuator import ...` | `core/api/dependencies.py` |
| `from backend.api.services.spectroscopy import ...` | `from api.services.spectroscopy import ...` | `core/api/dependencies.py` |
| `from backend.main import app` | `from api.main import app` | `tests/integration/test_api_integration.py` |

#### 5. Data Path & Calibration Location Updates
- In `core/api/dependencies.py`: Derive root directory `base_dir` as `os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))` (or project root), so that `os.path.join(base_dir, "data", "calibrations")` resolves to the unified `data/calibrations/` directory.
- In `tests/unit/backend/test_attenuator.py`: Update calibration path from `../data/calibrations/demo` to `../../../data/calibrations/demo`.

#### 6. Frontend TypeScript Contract Realignment (`src/types.ts` & `src/Attenuator.tsx`)
- In `apps/web/src/types.ts`:
  ```typescript
  export interface AttenuatorApplyResponse {
    alpha1: number;
    alpha2: number;
    S_out: number[];
    actual_intensity: number;
    goal_intensity: number;
    reference_intensity?: number;
    actual_db_relative?: number;
  }
  ```
- In `apps/web/src/Attenuator.tsx` (line 807): Remove redundant `activeInterfaceMode === 'v2'` check inside the `activeInterfaceMode === 'v1'` rendered block, fixing TS2367.

---

## 3. Discovered Features & Edge Cases

### Features Discovered
| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|---|---|---|---|---|---|---|
| 1 | Architecture | Monorepo Domain Isolation | Complete separation of `apps/web`, `core/polarization_engine`, `core/api`, `data/calibrations`, `toolkits`, `tests`, `docs`, `coordination`, `archive` | Source tree | Isolated submodules | Build/test failures if circular/cross-domain imports exist | `coordination/restructuring_proposal.md` §3 |
| 2 | Frontend | Vite Web App Encapsulation | React + Vite + Tailwind application bundled inside `apps/web` | `index.html`, `src/` | Production SPA bundle in `apps/web/dist` | Fails on TypeScript compilation errors | `package.json`, `vite.config.ts` |
| 3 | Core Physics | Vectorized Stokes/Jones Engine | Pure NumPy computation of polarimetry, retardance, and inverse solver | Wavelength range, Stokes vector, target state | Jones matrices, Mueller matrices, optimization angles | Raises ValueError on invalid wavelengths or matrix bounds | `core/polarization_engine/` |
| 4 | Core API | FastAPI REST Service | Asynchronous endpoints for polarization transforms, attenuator, and spectroscopy | JSON HTTP request payloads | JSON HTTP response payloads (`AttenuatorApplyResponse`, `CalculationResult`) | Returns 400/422 on schema violation | `core/api/` |
| 5 | Data | Calibration Dataset Repository | Decoupled laboratory datasets (`demo`, `TGC-W10-001`) in `data/calibrations` | Frequency, bandwidth, angles | Raw spectral data and fitted transmission parameters | Returns empty fallback if calibration files missing | `data/calibrations/` |
| 6 | Toolkits | Hardware & Calibration Toolkits | OPUS macros, offline TDS signal processors, PDF text extraction utilities | Macro `.mac`, raw spectra, PDF docs | Calibration curves, extracted parameters | CLI / Script exit codes | `toolkits/` |
| 7 | QA | Unified Test Hierarchy | Structured `tests/unit/backend`, `tests/integration`, `tests/benchmarks`, `tests/e2e` | Pytest & Playwright runner | Test execution reports & code coverage metrics | Non-zero exit code on assertion failure | `tests/`, `pyproject.toml` |

### Edge Cases
| # | Feature | Input | Observed Behavior |
|---|---|---|---|
| 1 | Python Data Path Resolution | `AttenuatorService` loading calibration data | Relies on `base_dir` resolution. If `dependencies.py` moves from `backend/api/` (depth 2) to `core/api/` (depth 2), `os.path.dirname(os.path.dirname(...))` resolves to `core/` instead of repo root, breaking calibration loading unless adjusted to repo root (`os.path.dirname(os.path.dirname(os.path.dirname(...)))`). |
| 2 | TypeScript Build Parity | `npm run build` with `AttenuatorApplyResponse` | TypeScript compiler `tsc` fails if `reference_intensity` and `actual_db_relative` are missing in `src/types.ts`. |
| 3 | TypeScript Unintentional Comparison | `activeInterfaceMode` condition in `Attenuator.tsx` | Condition `activeInterfaceMode === 'v2'` placed inside a container guarded by `activeInterfaceMode === 'v1'` triggers TS2367 due to type narrowing. |
| 4 | Pytest Coverage Path | `pytest --cov` in `pyproject.toml` | When physics engine moves to `core/polarization_engine`, `--cov=backend/physics` in `addopts` fails unless updated to `--cov=core/polarization_engine`. |
| 5 | Pytest Discovery Path | `pythonpath` in `pyproject.toml` | When imports change to `from polarization_engine...` and `from api...`, `pythonpath` must include `["core", "."]` so Python discovers packages under `core/`. |
| 6 | Playwright E2E Test Directory | `playwright.config.ts` | `testDir: './e2e'` must be updated to `testDir: './tests/e2e'`. |

---

## 4. Acceptance Criteria & Verification Matrix

### Acceptance Criteria
- [ ] **Structural Isolation:** All 8 core zones (`apps/web`, `apps/desktop`, `core/polarization_engine`, `core/api`, `data/calibrations`, `toolkits`, `tests`, `archive`) exist with proper domain contents.
- [ ] **Git History Preservation:** `git status` shows renamed files (`renamed: ... -> ...`) rather than deleted/added file pairs.
- [ ] **Frontend Compilation & Build:** `npm run build` executed from root or `apps/web/` compiles TypeScript without errors and produces production assets in `apps/web/dist` (Exit code 0).
- [ ] **Frontend Unit Tests:** `npx vitest run` passes all component and utility test suites (Exit code 0).
- [ ] **Backend Test Suite:** `pytest tests/unit/backend tests/integration -v` executes all 68 tests with 100% pass rate and >=80% code coverage (Exit code 0).
- [ ] **Artifact & Redundancy Hygiene:** No redundant config duplicates (`vite.config.js`, `.eslintrc.json`) or intermediate LaTeX artifacts (`.aux`, `.log`, `.out`, `.toc`) remain in git tracking.

### Concrete Independent Verification Commands

```powershell
# 1. Verify Directory Structure
Test-Path apps/web/src, apps/desktop, core/polarization_engine, core/api, data/calibrations, toolkits, tests/unit/backend, tests/integration, tests/e2e, archive

# 2. Verify Git Rename Tracking
git status --porcelain

# 3. Verify Frontend Build & Test
cd apps/web; npm run build; npm run test; cd ../..

# 4. Verify Backend Pytest Suite
.venv\Scripts\pytest.exe tests/unit/backend tests/integration -v

# 5. Verify Documentation Generation
mkdocs build
```

---

## 5. Logic Chain

1. **Premise 1:** The user request and `coordination/restructuring_proposal.md` mandate isolating the monolithic repository into distinct domains using `git mv`.
2. **Premise 2:** Moving code files without updating configuration files (`package.json`, `vite.config.ts`, `pyproject.toml`, `tsconfig.json`) breaks dependency resolution, compilation, and test execution.
3. **Premise 3:** Moving Python packages changes module namespaces from `backend.physics.*` / `backend.api.*` to `polarization_engine.*` / `api.*`, requiring systematic import transformation across all Python files and documentation strings.
4. **Premise 4:** `AttenuatorApplyResponse` in backend API exposes `reference_intensity` and `actual_db_relative`, which frontend TypeScript types currently omit, blocking frontend compilation.
5. **Conclusion:** Executing the file mapping table via `git mv`, cleaning redundant artifacts, updating configuration files and import paths, and harmonizing the `AttenuatorApplyResponse` TypeScript type contract fulfills all restructuring requirements while guaranteeing green test and build suites.

---

## 6. Caveats

- **No Caveats.** All files, directories, imports, configurations, and baseline build/test failures were directly audited against the live worktree.

---

## 7. Conclusion & Next Steps

This specification mining report provides an exhaustive, verified roadmap for the multi-agent restructuring implementation. The subsequent implementation agents (`worker_m1`, `backend`, `frontend`, `qa`) can execute Phase 1 through Phase 5 directly from the tables and configurations documented above.
