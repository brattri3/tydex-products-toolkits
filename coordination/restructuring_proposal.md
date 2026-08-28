# Repository Restructuring Proposal: Domain Isolation & Architectural Deepening

**Author:** Multi-Agent Architecture Working Group (`worker_m1`)  
**Date:** 2026-08-27  
**Status:** PROPOSED  
**Target Repository:** `tydex-products-toolkits`  
**Reference Requirement:** Requirement R1 (Structural Audit & Concrete Restructuring Proposal)

---

## 1. Executive Summary & Problem Statement

A thorough structural and semantic audit of the `tydex-products-toolkits` repository revealed significant architectural debt, domain coupling, and workspace clutter resulting from rapid prototyping and paradigm transitions. 

### Key Audit Findings:
1. **Frontend & Backend Math Duplication:** Client-side TypeScript code (`src/utils/physicsUtils.ts`) duplicates pure optical matrix calculations (Jones/Stokes transformations, Malus law, Mueller calculus, uncertainty propagation) already implemented in Python (`backend/physics/`). This creates a critical risk of numerical divergence between offline UI calculations and server-side engine results.
2. **Data & Calculation Engine Coupling:** Experimental calibration spectra (54 `.txt` files in `backend/data/calibrations/`) are embedded inside the backend code tree rather than residing in a dedicated data layer.
3. **Script Layer Heterogeneity:** `scripts/` mixes laboratory spectrometer hardware macros (`opus_macros/`), offline signal processing scripts (`attenuator_calibration.py`, `tds_attenuator_processing.py`), application desktop packaging (`build_app.py`), and environment bootstrapper scripts (`setup_env.*`).
4. **Documentation & Scientific Paper Build Noise:** `docs/` mixes user-facing markdown guides with LaTeX scientific papers and over 10 intermediate LaTeX compilation artifacts (`.aux`, `.log`, `.out`, `.toc`, `.pdf`).
5. **Root Directory Congestion & Duplicate Configurations:** The project root contains redundant configurations (`vite.config.ts`, `vite.config.js`, `vite.config.d.ts`; `.eslintrc.cjs`, `.eslintrc.json`), dead prototype code (`arhive/`), committed build artifacts (`polarization_engine.egg-info/`, `.coverage`), and monolithic legacy orchestration files (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md`).

This proposal defines a target deepened layout that strictly isolates zones of responsibility: **Frontend (`apps/web/`)**, **Core Physics (`core/polarization_engine/`, `core/api/`)**, **Laboratory Data (`data/`)**, **Toolkits (`toolkits/`)**, **QA (`tests/`)**, **Documentation (`docs/`)**, **Orchestration (`coordination/`)**, and **Archive (`archive/`)**.

---

## 2. Comprehensive Current Repository State Audit

The current repository contains 16 top-level directories and 30 root files. The following table provides a complete structural inventory and domain assessment of every top-level entry:

| Current Directory / File | Type | Item Count / Size | Domain Assessment & Current Issues |
|---|---|---|---|
| `(root configs & monoliths)` | Files | 30 files (~1.45 MB) | Monolithic planning files (`PLANNER.md`, `CHANGELOG.md`, `AGENTS.md`), duplicate Vite and ESLint configs, committed coverage and metadata files. |
| `src/` | Directory | 57 files (630 KB) | React/TypeScript web frontend. Contains duplicated optical physics algorithms in `src/utils/physicsUtils.ts`. |
| `backend/` | Directory | 106 files (2.55 MB) | FastAPI REST service, pure NumPy physics calculations, and embedded experimental calibration datasets. |
| `backend/physics/` | Directory | 12 files + subdirs | High-precision Stokes/Jones polarimetry algorithms and numerical optimizers. |
| `backend/api/` | Directory | 4 files + subdirs | FastAPI routing endpoints and Pydantic schemas. |
| `backend/data/` | Directory | 54 files | Experimental calibration files (`calibrations/demo/`, `calibrations/TGC-W10-001/`). Coupled with Python module code. |
| `backend/tests/` | Directory | 10 files | Pytest test suite co-located in backend directory instead of a unified test hierarchy. |
| `backend/benchmarks/` | Directory | 2 files | Physics benchmark scripts. |
| `docs/` | Directory | 62 files (1.23 MB) | Markdown guides mixed with LaTeX academic source files and intermediate compilation outputs (`.aux`, `.log`, `.out`, `.toc`, `.pdf`). |
| `scripts/` | Directory | 8 files (32.5 KB) | Uncategorized assortment of OPUS spectrometer macros, calibration scripts, packaging scripts, and environment setups. |
| `e2e/` | Directory | 3 files (7.9 KB) | Playwright end-to-end test suite (`home.spec.ts`, `charts.spec.ts`, `network.spec.ts`). |
| `public/` | Directory | 8 files (39 KB) | Static web brand assets and icons. |
| `coordination/` | Directory | 13 files + subdirs | Multi-agent coordination scaffold (`BOARD.md`, `HANDOFFS.md`, `CHARTER.md`, `OWNERSHIP.md`, `roles/`). |
| `.agents/` | Directory | 38 items (490 KB) | Subagent working folders and legacy prompt definitions. |
| `project_meta/` | Directory | 32 files (352 KB) | Historical project reviews, bug trackers, and planner archives from May/June 2026. |
| `arhive/` | Directory | 37 files (351 KB) | Misspelled legacy clone of early `src/` React components. Excluded in vitest config to avoid test crashes. |
| `polarization_engine.egg-info/`| Directory | 5 files (7 KB) | Committed Python build egg-info metadata. |
| `.claude/` | Directory | 3 files | Token budget hooks and rule configurations. |
| `.github/` | Directory | 1 file | GitHub Actions CI workflow definition (`ci.yml`). |
| `.husky/` | Directory | 1 file | Git pre-commit hooks. |
| `assets/` | Directory | 1 file | Historical AI Studio gitignore artifact. |

---

## 3. Target Domain Architecture

The proposed restructuring moves the repository to a clean monorepo architecture with strict layer decoupling and single write ownership per domain.

```
tydex-products-toolkits/
├── apps/                               # Application delivery layer
│   ├── web/                            # React + Vite + Tailwind Web Application
│   │   ├── public/                     # Static assets (logos, icons)
│   │   ├── src/                        # Frontend source code
│   │   │   ├── components/             # Reusable UI components
│   │   │   │   ├── attenuator/         # Attenuator Studio components
│   │   │   │   ├── constructor/        # Optical Scheme Constructor components
│   │   │   │   ├── visualization/      # 2D/3D Plotly, Recharts & Three.js Poincare
│   │   │   │   ├── layout/             # Header, Navigation, MainLayout
│   │   │   │   └── ui/                 # Atomic UI elements (buttons, modals, inputs)
│   │   │   ├── hooks/                  # Custom React hooks
│   │   │   ├── locales/                # Internationalization dictionaries (RU/EN)
│   │   │   ├── models/                 # Client UI state models
│   │   │   ├── store/                  # Zustand global state stores
│   │   │   ├── types/                  # TypeScript interface contracts
│   │   │   ├── utils/                  # Client-side UI utilities (export, formatting)
│   │   │   ├── App.tsx                 # Root application component
│   │   │   └── main.tsx                # React DOM entrypoint
│   │   ├── index.html                  # HTML template
│   │   ├── package.json                # Web app dependencies and scripts
│   │   ├── vite.config.ts              # Canonical Vite build configuration
│   │   ├── tailwind.config.js          # Tailwind CSS styling configuration
│   │   ├── postcss.config.js           # PostCSS configuration
│   │   └── tsconfig.json               # Frontend TypeScript configuration
│   └── desktop/                        # Standalone Desktop Distribution
│       ├── build_app.py                # PyInstaller packaging script
│       └── desktop.spec                # PyInstaller specification
│
├── core/                               # Core Python computation and API service
│   ├── polarization_engine/            # Pure Vectorized Mathematical Physics Core
│   │   ├── __init__.py                 # Package exports
│   │   ├── engine.py                   # High-level polarization calculation pipeline
│   │   ├── jones.py                    # Jones calculus (2x2 complex matrices)
│   │   ├── stokes.py                   # Stokes calculus & Mueller matrices (4x4)
│   │   ├── solver.py                   # Inverse angle optimization solver (Scipy/NumPy)
│   │   ├── objectives.py               # Objective functions for optimization
│   │   ├── materials.py                # Optical material dispersion models
│   │   ├── models.py                   # Core mathematical data structures
│   │   ├── config.py                   # Physical constants & calculation parameters
│   │   ├── logger.py                   # Calculation telemetry logger
│   │   └── analysis/                   # Specialized optical analysis submodules
│   │       ├── __init__.py
│   │       ├── attenuator.py           # Multi-grating attenuator physics
│   │       ├── ftir.py                 # Fourier-transform infrared spectroscopy
│   │       ├── tds.py                  # Terahertz time-domain spectroscopy
│   │       ├── metrics.py              # Optical performance metrics (ER, Phase)
│   │       └── statistics.py           # Uncertainty and tolerance analysis
│   ├── api/                            # FastAPI HTTP Application Service Layer
│   │   ├── __init__.py
│   │   ├── main.py                     # FastAPI application bootstrap & lifespan
│   │   ├── dependencies.py             # Request dependency injection
│   │   ├── exceptions.py               # Custom HTTP exception handlers
│   │   ├── models.py                   # Pydantic request/response schemas
│   │   ├── routers/                    # Endpoint routers
│   │   │   ├── __init__.py
│   │   │   ├── attenuator.py           # Attenuator direct & inverse endpoints
│   │   │   ├── polarization.py         # Stokes & Jones transformation endpoints
│   │   │   ├── spectroscopy.py         # FTIR & TDS analysis endpoints
│   │   │   └── core.py                 # Health and system info endpoints
│   │   └── services/                   # Business & data service orchestration
│   │       ├── __init__.py
│   │       ├── pdf_export.py           # PDF report generation engine
│   │       └── data_service.py         # Data persistence & caching adapter
│   └── pyproject.toml                  # Python package definition (uv/pip)
│
├── data/                               # Laboratory and Experimental Datasets
│   ├── calibrations/                   # Attenuator & Grating Calibration Spectra
│   │   ├── demo/                       # Synthetic & reference demonstration spectra
│   │   └── TGC-W10-001/                # Real laboratory calibration dataset (54 files)
│   └── materials/                      # Optical material refractive index tables (.csv/.json)
│
├── toolkits/                           # Domain Toolkits & Hardware Automation
│   ├── laboratory/                     # Spectrometer Hardware Automation
│   │   └── opus_macros/                # Bruker OPUS Spectrometer DDE Macros
│   │       └── auto_polarization_measure.mac
│   ├── calibration/                    # Offline Calibration Processing
│   │   ├── attenuator_calibration.py   # Baseline calibration processor
│   │   └── tds_attenuator_processing.py# TDS signal extraction & filtering
│   └── utils/                          # CLI and developer utilities
│       ├── find_formulas.py            # Optical formula scanner
│       └── read_pdf.py                 # PDF passport text extractor
│
├── tests/                              # Unified Automated Testing & QA Hierarchy
│   ├── unit/                           # Fast Unit Tests
│   │   ├── backend/                    # Core Python physics & API unit tests
│   │   └── frontend/                   # React component & utility Vitest tests
│   ├── integration/                    # Backend API & Calculation integration tests
│   ├── e2e/                            # Playwright Browser End-to-End Tests
│   │   ├── charts.spec.ts
│   │   ├── home.spec.ts
│   │   └── network.spec.ts
│   └── benchmarks/                     # Solver & Matrix Performance Benchmarks
│       └── benchmark_solvers.py
│
├── docs/                               # Documentation & Scientific Publications
│   ├── user_guide/                     # End-user manuals and walkthroughs
│   │   ├── USER_MANUAL.md
│   │   ├── ATTENUATOR_STUDIO.md
│   │   ├── ATTENUATOR_CALIBRATION_GUIDE_RU.md
│   │   └── TUTORIALS.md
│   ├── architecture/                   # Architecture Decision Records (ADRs) & Specs
│   │   ├── ADR_001_*.md
│   │   ├── COMPONENT_SPECIFICATION.md
│   │   └── DESIGN_SYSTEM_MANIFESTO.md
│   ├── physics/                        # Mathematical & Optical Formalism Guides
│   │   ├── PHYSICS_METRICS.md
│   │   ├── PHYSICS_METRICS_RU.md
│   │   └── GUIDE_EXPERIMENT_SETUP.md
│   ├── papers/                         # Scientific Papers & Formal Reports
│   │   ├── src/                        # LaTeX source files (.tex)
│   │   │   ├── achromatic_polarization_guide_ru.tex
│   │   │   ├── customer_explanatory_note_en.tex
│   │   │   ├── customer_explanatory_note_ru.tex
│   │   │   ├── azimuth_singularity_correction.tex
│   │   │   ├── ellipticity_anomalies_report.tex
│   │   │   ├── ftir_ellipsometry_guide.tex
│   │   │   └── phonon_resonance.tex
│   │   └── compiled/                   # Compiled reference PDFs
│   │       ├── achromatic_polarization_guide_ru.pdf
│   │       ├── customer_explanatory_note_en.pdf
│   │       └── customer_explanatory_note_ru.pdf
│   ├── mkdocs.yml                      # MkDocs configuration
│   └── index.md                        # Documentation portal entry
│
├── coordination/                       # Multi-Agent Coordination Scaffold
│   ├── BOARD.md                        # Single-line role status board
│   ├── HANDOFFS.md                     # Decentralized cross-role task backlog
│   ├── QUESTIONS.md                    # Blocking & non-blocking question log
│   ├── ACTIVITY.md                     # Append-only chronological activity log
│   ├── CHARTER.md                      # Core multi-agent operating rules
│   ├── OWNERSHIP.md                    # Path-by-path write ownership registry
│   ├── PROJECT.md                      # Project scope & role boundary matrix
│   ├── INDEX.md                        # Coordination document index
│   ├── audit_logs/                     # Baseline test and build execution logs
│   ├── roles/                          # Role boundary & cold-start definitions
│   │   ├── orchestrator.md             # [ORCH] System controller
│   │   ├── architect.md                # [ARCH] System architecture & contracts
│   │   ├── frontend.md                 # [FRONTEND] Web UI & visualization
│   │   ├── physics.md                  # [PHYSICS] Optics & polarization engine
│   │   ├── backend.md                  # [BACKEND] FastAPI & data services
│   │   ├── qa.md                       # [QA] Automated test suites & verification
│   │   ├── devops.md                   # [DEVOPS] Build, packaging, CI/CD
│   │   └── docs.md                     # [DOCS] Technical writing & manuals
│   └── tools/                          # Coordination dashboard tooling
│       └── dashboard/
│
├── archive/                            # Immutable Historical Archive
│   ├── legacy_orchestration/           # Archived legacy multi-agent framework
│   │   ├── AGENTS.md
│   │   ├── PLANNER.md
│   │   ├── CHANGELOG.md
│   │   ├── PROJECT.md
│   │   ├── context_journal.md
│   │   ├── general.md
│   │   └── agents/                     # Legacy persona prompts
│   ├── project_meta/                   # May-June 2026 reviews & historical bug logs
│   │   ├── Bugs.md
│   │   ├── planner_archive/
│   │   └── reviews/
│   └── legacy_prototype/               # Deprecated prototype components (`arhive/`)
│
├── scripts/                            # Environment & Developer Setup Scripts
│   ├── setup_env.ps1                   # Windows PowerShell environment initializer
│   └── setup_env.sh                    # POSIX environment initializer
│
├── .github/                            # CI/CD workflows
│   └── workflows/ci.yml
├── .gitignore                          # Worktree Git ignore rules
└── README.md                           # Master repository overview
```

---

## 4. Source-to-Target File Mapping Matrix

The following comprehensive matrix maps every single file and folder in the current repository to its target path with explicit rationale for each move:

| # | Current Path | Domain / Responsibility | Proposed Target Path | Action | Detailed Rationale & Coupling Resolution |
|---|---|---|---|---|---|
| 1 | `src/` | Frontend Web UI | `apps/web/src/` | Move (`git mv`) | Encapsulates React web application inside `apps/web/` workspace package. |
| 2 | `public/` | Frontend Static Assets | `apps/web/public/` | Move (`git mv`) | Co-locates static assets (SVG, PNG) with Vite web application. |
| 3 | `index.html` | Web App HTML Entry | `apps/web/index.html` | Move (`git mv`) | Standard Vite root location inside `apps/web/`. |
| 4 | `vite.config.ts` | Vite Build Config | `apps/web/vite.config.ts` | Move (`git mv`) | Canonical TypeScript Vite configuration co-located with web application. |
| 5 | `vite.config.js` | Redundant Vite Config | *None* | Delete | Duplicate of `vite.config.ts`. Removes configuration confusion. |
| 6 | `vite.config.d.ts` | Redundant Vite Type Def | *None* | Delete | Redundant generated artifact. |
| 7 | `tailwind.config.js` | Tailwind CSS Config | `apps/web/tailwind.config.js` | Move (`git mv`) | Web app styling configuration. |
| 8 | `postcss.config.js` | PostCSS Config | `apps/web/postcss.config.js` | Move (`git mv`) | Web app CSS processing configuration. |
| 9 | `tsconfig.json` | Web TypeScript Config | `apps/web/tsconfig.json` | Move (`git mv`) | Isolated web app TypeScript configuration. |
| 10 | `tsconfig.node.json` | Vite Node Config | `apps/web/tsconfig.node.json` | Move (`git mv`) | Node environment configuration for Vite. |
| 11 | `.eslintrc.cjs` | ESLint Linter Config | `apps/web/.eslintrc.cjs` | Move (`git mv`) | Canonical ESLint configuration for frontend codebase. |
| 12 | `.eslintrc.json` | Redundant ESLint Config | *None* | Delete | Duplicate JSON ESLint config; conflicts with `.eslintrc.cjs`. |
| 13 | `backend/physics/` | Physics Calculation Core | `core/polarization_engine/` | Move (`git mv`) | Separates pure vectorized mathematical engine from API and transport layer. |
| 14 | `backend/physics/analysis/`| Optical Submodules | `core/polarization_engine/analysis/` | Move (`git mv`) | Houses attenuator, FTIR, TDS, metrics, and statistical analysis modules. |
| 15 | `backend/api/` | FastAPI Service Layer | `core/api/` | Move (`git mv`) | Separates HTTP routing, Pydantic schemas, and endpoints from physics engine. |
| 16 | `backend/main.py` | FastAPI App Bootstrap | `core/api/main.py` | Move (`git mv`) | Dedicated HTTP server bootstrap entrypoint. |
| 17 | `backend/data/calibrations/`| Experimental Spectra | `data/calibrations/` | Move (`git mv`) | Decouples laboratory spectra from backend Python package distribution. |
| 18 | `backend/tests/` | Backend QA Tests | `tests/unit/backend/` & `tests/integration/` | Move (`git mv`) | Unifies backend unit and integration tests into the central `tests/` hierarchy. |
| 19 | `backend/benchmarks/` | Solver Benchmarks | `tests/benchmarks/` | Move (`git mv`) | Isolates performance and optimization benchmarks from production code. |
| 20 | `e2e/` | Playwright E2E Tests | `tests/e2e/` | Move (`git mv`) | Groups all automated browser tests in standard test root. |
| 21 | `scripts/build_app.py` | Desktop Packager | `apps/desktop/build_app.py` | Move (`git mv`) | Establishes dedicated desktop packaging target alongside web app. |
| 22 | `scripts/opus_macros/` | Lab Hardware Automation | `toolkits/laboratory/opus_macros/` | Move (`git mv`) | Isolates Bruker OPUS spectrometer macros in laboratory toolkit domain. |
| 23 | `scripts/attenuator_calibration.py`| Calibration Processor | `toolkits/calibration/attenuator_calibration.py` | Move (`git mv`) | Offline calibration signal extraction toolkit. |
| 24 | `scripts/tds_attenuator_processing.py`| TDS Signal Toolkit | `toolkits/calibration/tds_attenuator_processing.py` | Move (`git mv`) | Time-domain spectroscopy analysis script. |
| 25 | `scripts/find_formulas.py` | Utility Script | `toolkits/utils/find_formulas.py` | Move (`git mv`) | Ad-hoc formula analysis utility. |
| 26 | `scripts/read_pdf.py` | Utility Script | `toolkits/utils/read_pdf.py` | Move (`git mv`) | PDF inspection utility. |
| 27 | `scripts/setup_env.ps1` | Windows Setup Script | `scripts/setup_env.ps1` | Retain / Clean | Developer environment bootstrapper. |
| 28 | `scripts/setup_env.sh` | POSIX Setup Script | `scripts/setup_env.sh` | Retain / Clean | Developer environment bootstrapper. |
| 29 | `docs/architecture/` | Architecture ADRs | `docs/architecture/` | Retain | Architecture Decision Records and specifications. |
| 30 | `docs/*.tex` (7 files) | Academic LaTeX Papers | `docs/papers/src/` | Move (`git mv`) | Groups TeX source files into dedicated scientific papers directory. |
| 31 | `docs/*.pdf` (3 files) | Compiled Academic Papers| `docs/papers/compiled/` | Move (`git mv`) | Isolates compiled binary PDF documents from markdown user guides. |
| 32 | `docs/*.aux`, `.log`, `.out`, `.toc` | LaTeX Build Artifacts | *None* | Delete & Gitignore | Removes intermediate LaTeX compiler noise from version control. |
| 33 | `docs/*.md` (Guides/Manuals)| User Documentation | `docs/user_guide/` & `docs/physics/` | Move (`git mv`) | Structures user manuals, walkthroughs, and physics references cleanly. |
| 34 | `AGENTS.md` | Legacy Persona Prompt | `archive/legacy_orchestration/AGENTS.md` | Move (`git mv`) | Deprecated by `coordination/CHARTER.md` and `roles/*.md`. |
| 35 | `PLANNER.md` | Monolithic Planner | `archive/legacy_orchestration/PLANNER.md` | Move (`git mv`) | Deprecated by `coordination/HANDOFFS.md` and `coordination/BOARD.md`. |
| 36 | `CHANGELOG.md` | Persona Changelog | `archive/legacy_orchestration/CHANGELOG.md` | Move (`git mv`) | Deprecated by git trailers and `coordination/ACTIVITY.md`. |
| 37 | `PROJECT.md` (root) | Outdated Dashboard Spec | `archive/legacy_orchestration/PROJECT.md` | Move (`git mv`) | Replaced by canonical `coordination/PROJECT.md`. |
| 38 | `arhive/` | Misspelled React Clone | `archive/legacy_prototype/` | Move (`git mv`) | Archived historical prototype code snapshot; fixes directory typo. |
| 39 | `project_meta/` | May/June 2026 Archives | `archive/project_meta/` | Move (`git mv`) | Archives historical reviews and bug logs into the consolidated archive. |
| 40 | `polarization_engine.egg-info/`| Build Artifact | *None* | Delete & Gitignore | Regenerated automatically during package build. |
| 41 | `.coverage`, `coverage/`, `htmlcov/` | Test Coverage Files | *None* | Delete & Gitignore | Ephemeral test execution artifacts. |

---

## 5. Migration Strategy & Step-by-Step Execution Plan

The restructuring is structured into 5 atomic phases to guarantee zero data loss, maintain full Git commit history via `git mv`, and ensure that build and test pipelines remain green.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       RESTRUCTURING EXECUTION PHASES                        │
├─────────────────┬─────────────────┬──────────────────┬──────────────────────┤
│ Phase 1: Move   │ Phase 2: Config │ Phase 3: Imports │ Phase 4 & 5: QA & CI │
│ Git History     │ Realignment     │ Transformation   │ Verification & Clean │
│ (git mv)        │ (Configs & TS)  │ (Python/TS code) │ (Pytest/Vitest/E2E)  │
└─────────────────┴─────────────────┴──────────────────┴──────────────────────┘
```

### Phase 1: Structural File Moves (`git mv`)
1. Create new top-level directories: `apps/web`, `apps/desktop`, `core`, `data`, `toolkits`, `tests`, `archive`.
2. Move frontend assets and source into `apps/web/` using `git mv`.
3. Move Python physics modules into `core/polarization_engine/` and API modules into `core/api/` using `git mv`.
4. Move experimental calibrations to `data/calibrations/`.
5. Move scripts into categorized subfolders under `toolkits/` and `apps/desktop/`.
6. Consolidate legacy orchestration and historical metadata into `archive/`.

### Phase 2: Configuration & Path Alias Realignment
1. **Frontend (`apps/web/`):**
   - Update `apps/web/vite.config.ts` to set `root: '.'` and path alias `@` -> `resolve(__dirname, './src')`.
   - Update root `package.json` with npm workspace configuration or root proxy scripts:
     ```json
     {
       "workspaces": ["apps/web"],
       "scripts": {
         "dev": "npm --workspace=apps/web run dev",
         "build": "npm --workspace=apps/web run build",
         "test": "npm --workspace=apps/web run test",
         "e2e": "playwright test --config=tests/e2e/playwright.config.ts"
       }
     }
     ```
2. **Backend (`core/pyproject.toml`):**
   - Update package discovery in `pyproject.toml`:
     ```toml
     [build-system]
     requires = ["setuptools>=61.0"]
     build-backend = "setuptools.build_meta"

     [project]
     name = "polarization_engine"
     version = "0.2.0"
     description = "High-precision vectorized polarization optics engine"
     dependencies = [
         "numpy>=1.24.0",
         "scipy>=1.10.0",
         "fastapi>=0.100.0",
         "pydantic>=2.0.0",
         "uvicorn>=0.22.0"
     ]

     [tool.setuptools.packages.find]
     where = ["."]
     include = ["polarization_engine*", "api*"]
     ```

### Phase 3: Import Path Transformation
1. **Python Imports:**
   - Update all backend imports referencing `backend.physics.*` to `polarization_engine.*`:
     - `from backend.physics.engine import ...` -> `from polarization_engine.engine import ...`
     - `from backend.physics.stokes import ...` -> `from polarization_engine.stokes import ...`
     - `from backend.physics.analysis.attenuator import ...` -> `from polarization_engine.analysis.attenuator import ...`
   - Update API router imports:
     - `from backend.api.models import ...` -> `from api.models import ...`
2. **Frontend Physics Utils Harmonization:**
   - Refactor `src/utils/physicsUtils.ts` to act as an explicit client-side preview adapter with clear comments documenting parity against `core/polarization_engine/`.

### Phase 4: Test Suite & Tooling Realignment
1. Update `pytest.ini` / `pyproject.toml` test discovery path to `tests/unit/backend` and `tests/integration`.
2. Update `playwright.config.ts` test directory to `tests/e2e`.
3. Update Vitest configuration in `apps/web/vite.config.ts` to point to `tests/unit/frontend/` and `apps/web/src/**/*.test.ts`.

### Phase 5: Build Artifact Hygiene & Gitignore Tightening
1. Add `.egg-info/`, `.aux`, `.log`, `.out`, `.toc`, `.coverage`, `coverage/`, and `htmlcov/` to root `.gitignore`.
2. Remove deleted redundant files (`vite.config.js`, `.eslintrc.json`, intermediate LaTeX logs).

---

## 6. Import Path Impacts & Detailed Code Adjustments

### Python Import Mapping Table
| Old Import Path | New Import Path | Affected Files |
|---|---|---|
| `backend.physics.engine` | `polarization_engine.engine` | `core/api/routers/attenuator.py`, `core/api/routers/polarization.py` |
| `backend.physics.stokes` | `polarization_engine.stokes` | `core/polarization_engine/engine.py`, `core/api/routers/polarization.py` |
| `backend.physics.jones` | `polarization_engine.jones` | `core/polarization_engine/engine.py` |
| `backend.physics.solver` | `polarization_engine.solver` | `core/polarization_engine/engine.py`, `core/api/routers/attenuator.py` |
| `backend.physics.analysis.*` | `polarization_engine.analysis.*` | `core/api/routers/spectroscopy.py`, `core/api/routers/attenuator.py` |
| `backend.api.models` | `api.models` | `core/api/routers/*.py`, `core/api/main.py` |
| `backend.api.dependencies` | `api.dependencies` | `core/api/routers/*.py` |

### TypeScript Import Mapping Table
| Old Import Path | New Import Path | Affected Files |
|---|---|---|
| `src/components/*` | `@/components/*` (via alias) | All frontend views (`App.tsx`, `Attenuator.tsx`, `Constructor.tsx`) |
| `src/types` | `@/types` | All UI components, store modules |
| `src/store/*` | `@/store/*` | All UI panels and hooks |
| `src/utils/*` | `@/utils/*` | Export and formatting components |

---

## 7. Independent Verification Methods & Acceptance Criteria

To independently verify the restructuring proposal and validate successful future migration:

### 1. Structural Layout Verification Command (PowerShell):
```powershell
# Verify existence of all 8 core zones
Test-Path apps/web, apps/desktop, core/polarization_engine, core/api, data/calibrations, toolkits, tests, docs, coordination, archive
```

### 2. Frontend Build & Test Verification:
```powershell
cd apps/web
npm run build
npm run test
```

### 3. Backend Physics & API Test Verification:
```powershell
# In root or core/ with virtualenv active
pytest tests/unit/backend tests/integration -v
```

### 4. End-to-End Test Verification:
```powershell
npx playwright test --config=tests/e2e/playwright.config.ts
```

### Invalidation Conditions:
- If any file in `apps/web/` directly imports from `core/polarization_engine/` (violating process boundary).
- If any experimental dataset is stored inside `core/polarization_engine/` rather than `data/calibrations/`.
- If any multi-agent orchestration instructions exist outside of `coordination/` or `archive/legacy_orchestration/`.
