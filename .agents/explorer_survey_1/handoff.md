# Comprehensive Structural Exploration and Restructuring Proposal

**Agent:** `explorer_survey_1`  
**Date:** 2026-08-27T15:15:00Z  
**Workspace:** `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes`  
**Mission:** Structural repository audit, domain mapping, coupling identification, and concrete restructuring proposal.

---

## 1. Observation

### 1.1 Repository Scale and Top-Level Inventory
Scanning the worktree root revealed **16 top-level directories** and **29 root files** (totaling over 260 tracked files, excluding `.git`, `node_modules`, and `.venv`).

| Top-Level Directory / File Group | File Count | Size (KB) | Primary Content |
|---|---|---|---|
| `(root)` files | 29 | 1,447.1 | Monolithic planners, configs, duplicate vite/eslint configs, package definitions |
| `src/` | 57 | 630.5 | React frontend (TypeScript, Tailwind, Lucide, Plotly, Recharts, Zustand) |
| `backend/` | 106 | 2,549.7 | FastAPI REST API, Core Vectorized Physics Engine, Analysis submodules, Calibration data, Pytest suite |
| `docs/` | 62 | 1,232.6 | MkDocs documentation, LaTeX scientific publications, TeX compilation artifacts (.aux, .log, .pdf), ADRs |
| `coordination/` | 36 | 250.3 | Multi-agent coordination scaffold (`BOARD.md`, `HANDOFFS.md`, `CHARTER.md`, roles, dashboard tool) |
| `.agents/` | 125 | 490.9 | Legacy & current subagent prompts, journals, and subagent workspaces |
| `project_meta/` | 32 | 352.8 | Historical reviews (2026-05, 2026-06), planner archives, bug tracking |
| `arhive/` | 37 | 351.7 | Misspelled legacy clone of early `src/` React components |
| `scripts/` | 8 | 32.5 | PyInstaller build script, environment setups, TDS calibration scripts, Bruker OPUS macro |
| `e2e/` | 3 | 7.9 | Playwright E2E test specs (`home.spec.ts`, `charts.spec.ts`, `network.spec.ts`) |
| `public/` | 8 | 39.0 | Brand logos (SVG, PNG) |
| `polarization_engine.egg-info/` | 5 | 7.0 | Committed Python build egg-info artifacts |
| `.claude/` | 3 | 4.4 | Context budget hooks and rule templates |
| `.github/` | 1 | 0.9 | CI workflow (`ci.yml`) |
| `.husky/` | 1 | 0.0 | Git pre-commit hook |
| `assets/` | 1 | 0.0 | `.aistudio/.gitignore` |

---

### 1.2 Direct File Observations & Evidence

1. **Root Directory Clutter & Duplicate Configs:**
   - **Vite Config Duplication:** Root contains `vite.config.ts` (1,148 bytes), `vite.config.js` (1,198 bytes), and `vite.config.d.ts` (78 bytes).
   - **ESLint Config Duplication:** Root contains both `.eslintrc.cjs` (547 bytes) and `.eslintrc.json` (513 bytes).
   - **Stale Root Tasks:** Root `ORIGINAL_REQUEST.md` (1,941 bytes) contains a past prompt for a Streamlit dashboard, whereas `.agents/ORIGINAL_REQUEST.md` contains the active architectural audit task.
   - **Root Monolith Files:** `PLANNER.md` is 36,212 bytes, `CHANGELOG.md` is 13,903 bytes, `AGENTS.md` is 5,190 bytes, and `PROJECT.md` is 5,523 bytes (which directly duplicates `coordination/PROJECT.md`).

2. **Frontend Physics Math Duplication:**
   - `src/utils/physicsUtils.ts` (lines 1–174) implements client-side optical matrix calculations:
     - `getPolarizerMatrix(tp, ts)` (lines 1–11)
     - `getRotationMatrix(thetaDeg)` (lines 13–23)
     - `multiplyMatrices(A, B)` (lines 25–39)
     - `multiplyMatrixVector(M, V)` (lines 41–51)
     - `getRotatedPolarizer(thetaDeg, tp, ts)` (lines 53–58)
     - `forwardAdvancedTS(...)` (lines 60–77)
     - `propagateUncertainty(...)` (lines 89–174)
   - These identical calculations are also implemented in Python in `backend/physics/stokes.py`, `backend/physics/engine.py`, and `backend/physics/analysis/attenuator.py`.

3. **Backend Data & Engine Coupling:**
   - `backend/data/calibrations/` contains 54 raw experimental text files across `demo/` (27 files) and `TGC-W10-001/` (27 files).
   - `pyproject.toml` packages `backend`, `backend.physics`, and `backend.physics.analysis`, coupling the core calculation package with experimental data files.

4. **Script Layer Heterogeneity:**
   - `scripts/` contains a mixture of 4 unrelated domains:
     - Application packaging: `build_app.py`
     - Shell environments: `setup_env.ps1`, `setup_env.sh`
     - Hardware laboratory spectrometer macros: `scripts/opus_macros/auto_polarization_measure.mac`
     - TDS experimental signal processing: `attenuator_calibration.py`, `tds_attenuator_processing.py`
     - Ad-hoc utility scripts: `find_formulas.py`, `read_pdf.py`

5. **Documentation Pollution and Build Artifacts:**
   - `docs/` contains 62 files where raw markdown guides are intermingled with:
     - 7 LaTeX publication source files (`.tex`)
     - 10+ LaTeX intermediate build artifacts: `.aux`, `.log`, `.out`, `.toc` (e.g., `achromatic_polarization_guide_ru.log` is 33.9 KB, `customer_explanatory_note_ru.log` is 28.9 KB)
     - 3 compiled PDF documents committed into Git (`achromatic_polarization_guide_ru.pdf` 386.5 KB, `customer_explanatory_note_ru.pdf` 217.6 KB, `customer_explanatory_note_en.pdf`)

6. **Dead Code & Misspelled Archives:**
   - `arhive/` (37 files, 351.7 KB) contains an entire copy of old React components and configs from an early iteration. In `vite.config.ts` (line 10), vitest explicitly adds `'arhive'` to the exclude list to avoid test crashes.
   - `polarization_engine.egg-info/` contains 5 build files committed to version control.
   - `coordination/tools/dashboard/.coverage` is a binary SQLite test coverage file committed to Git.

---

## 2. Logic Chain

1. **Premise 1 (Separation of Concerns):** A robust multi-agent architecture requires that each domain agent (Frontend, Core Physics, QA, Orchestration, Toolkits, Docs) has an unambiguous, isolated write zone and clear boundaries to eliminate context pollution, merge conflicts, and accidental regressions.
2. **Premise 2 (Domain Misalignment Observed):**
   - Frontend and backend currently duplicate polarization physics logic (`src/utils/physicsUtils.ts` vs `backend/physics/`), leading to risk of calculation divergence.
   - Laboratory hardware automation (`scripts/opus_macros/`) and calibration datasets (`backend/data/calibrations/`) are mixed with developer build scripts and engine code.
   - Root is congested with conflicting multi-agent system paradigms (legacy `AGENTS.md`/`PLANNER.md` vs modern `coordination/`), redundant build configs (`vite.config.*`, `.eslintrc.*`), and dead code (`arhive/`, `.egg-info/`).
   - Documentation contains generated build artifacts (`.aux`, `.log`, `.pdf`) directly alongside source markdown files.
3. **Inference 1 (Monolith Decomposition):** The repository must be restructured into clear domain packages:
   - `apps/web/` for the React/Vite frontend application.
   - `core/` for the pure mathematical polarization engine and FastAPI backend.
   - `data/` for experimental calibration datasets and laboratory spectra.
   - `toolkits/` for laboratory automation (OPUS macros, TDS calibration scripts) and utilities.
   - `tests/` unified test directory housing unit, integration, e2e, and benchmark suites.
   - `docs/` cleaned of compilation artifacts with subdirectories for user guides, architecture ADRs, and LaTeX scientific papers (`docs/papers/`).
   - `coordination/` as the single authoritative multi-agent scaffold.
   - `archive/` consolidating legacy planners, obsolete reviews, and old code snapshots.
4. **Inference 2 (Role Alignment):** Role definitions in `coordination/roles/` must match this restructured layout with explicit path ownership in `coordination/OWNERSHIP.md`.

---

## 3. Caveats

- **No source code was moved or edited during this phase** (strictly adhering to the read-only exploration constraint).
- **Import paths & build scripts:** Restructuring will require updating TypeScript path aliases (`tsconfig.json`, `vite.config.ts`), Python package definitions (`pyproject.toml`), and test discovery paths (`pytest.ini_options`, `playwright.config.ts`).
- **Git Worktree compatibility:** All directory movements should be performed via `git mv` in planned refactoring steps to preserve full Git commit history.

---

## 4. Conclusion & Concrete Restructuring Proposal

### 4.1 Domain Mapping Matrix

| Current Path | Domain / Responsibility | Proposed Restructured Path | Rationale |
|---|---|---|---|
| `src/` | Frontend Application | `apps/web/src/` | Isolates UI application, components, stores, and assets |
| `public/` | Frontend Static Assets | `apps/web/public/` | Co-locates static assets with the web application |
| `index.html` | Web App Entry HTML | `apps/web/index.html` | Standard monorepo web app entry point |
| `vite.config.ts` | Frontend Build Config | `apps/web/vite.config.ts` | Single canonical build config inside web app package |
| `tailwind.config.js` | Frontend Styling Config | `apps/web/tailwind.config.js` | Co-located with web app |
| `postcss.config.js` | CSS Processor Config | `apps/web/postcss.config.js` | Co-located with web app |
| `tsconfig.json`, `tsconfig.node.json` | TypeScript Configs | `apps/web/tsconfig.json` | Web application TypeScript configuration |
| `backend/physics/` | Core Polarization Engine | `core/polarization_engine/` | Pure vectorized mathematical physics engine |
| `backend/api/` | REST API Layer | `core/api/` | FastAPI routers, models, and dependencies |
| `backend/main.py` | Backend Entry Point | `core/api/main.py` | FastAPI application bootstrap |
| `backend/data/calibrations/` | Experimental Data | `data/calibrations/` | Decouples laboratory data from core engine package |
| `backend/tests/` | Backend QA / Tests | `tests/unit/backend/` & `tests/integration/` | Unified test hierarchy |
| `backend/benchmarks/` | Solver Benchmarks | `tests/benchmarks/` | Performance benchmark isolation |
| `e2e/` | E2E QA Tests | `tests/e2e/` | End-to-end Playwright test suite |
| `src/**/*.test.ts*` | Frontend Unit Tests | `tests/unit/frontend/` | Explicit unit test grouping |
| `scripts/build_app.py` | Desktop Packaging | `apps/desktop/build_app.py` | Dedicated desktop packaging app |
| `scripts/opus_macros/` | Lab Spectrometer Macros | `toolkits/laboratory/opus_macros/` | Hardware automation domain |
| `scripts/attenuator_calibration.py` | Calibration Processing | `toolkits/calibration/` | Offline calibration toolkit |
| `scripts/tds_attenuator_processing.py`| TDS Processing | `toolkits/calibration/` | Time-domain spectroscopy toolkit |
| `scripts/find_formulas.py`, `read_pdf.py`| Helper Utilities | `toolkits/utils/` | Ad-hoc CLI tools |
| `scripts/setup_env.*` | Environment Bootstrapping | `scripts/` | Project root environment setup scripts |
| `docs/architecture/` | Architecture ADRs | `docs/architecture/` | Architecture Decision Records |
| `docs/*.tex` | LaTeX Scientific Papers | `docs/papers/src/` | Clean separation of academic TeX papers |
| `docs/*.pdf` | Compiled Scientific Papers | `docs/papers/compiled/` | Isolated from markdown source |
| `docs/*.aux`, `.log`, `.out`, `.toc` | LaTeX Build Artifacts | *Delete / Gitignore* | Stale compilation noise removed |
| `docs/*.md` (User manuals & guides) | User Documentation | `docs/user_guide/` | Organized user-facing documentation |
| `coordination/` | Multi-Agent Coordination | `coordination/` | Single source of truth for agent orchestration |
| `AGENTS.md`, `PLANNER.md`, `CHANGELOG.md` | Legacy Agent Artifacts | `archive/legacy_orchestration/` | Preserved for history without polluting active workflow |
| `project_meta/` | Historical Reviews & Planners | `archive/project_meta/` | Archived historical reviews and old planners |
| `arhive/` | Stale Prototype Code | `archive/legacy_prototype/` | Archived old prototype snapshot |
| `polarization_engine.egg-info/` | Build Artifact | *Delete / Gitignore* | Regenerated automatically on build |
| `vite.config.js`, `vite.config.d.ts` | Duplicate Vite Configs | *Delete* | Redundant artifacts removed |
| `.eslintrc.json` | Duplicate ESLint Config | *Delete* | Keep `.eslintrc.cjs` |

---

### 4.2 Target File Tree

```
tydex-products-toolkits/
├── apps/
│   ├── web/                     # React + Vite + Tailwind Frontend
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── locales/
│   │   │   ├── store/
│   │   │   ├── types/
│   │   │   ├── utils/           # Client-side UI utilities (export, formatters)
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.js
│   │   └── tsconfig.json
│   └── desktop/                 # PyInstaller / Desktop Packager
│       └── build_app.py
│
├── core/                        # Core Python Engine & API Service
│   ├── polarization_engine/     # Pure Vectorized Physics Engine
│   │   ├── __init__.py
│   │   ├── engine.py
│   │   ├── jones.py
│   │   ├── stokes.py
│   │   ├── solver.py
│   │   ├── objectives.py
│   │   ├── materials.py
│   │   ├── models.py
│   │   └── analysis/
│   │       ├── attenuator.py
│   │       ├── ftir.py
│   │       ├── metrics.py
│   │       ├── statistics.py
│   │       └── tds.py
│   ├── api/                     # FastAPI Service
│   │   ├── main.py
│   │   ├── dependencies.py
│   │   ├── exceptions.py
│   │   ├── models.py
│   │   ├── routers/
│   │   └── services/
│   ├── data/
│   │   └── materials/
│   └── pyproject.toml
│
├── data/                        # Experimental & Calibration Datasets
│   └── calibrations/
│       ├── demo/
│       └── TGC-W10-001/
│
├── toolkits/                    # Domain Toolkits & Laboratory Automation
│   ├── laboratory/
│   │   └── opus_macros/         # Bruker OPUS Spectrometer Macros
│   │       └── auto_polarization_measure.mac
│   ├── calibration/             # Calibration Data Processing
│   │   ├── attenuator_calibration.py
│   │   └── tds_attenuator_processing.py
│   └── utils/                   # CLI Tools
│       ├── find_formulas.py
│       └── read_pdf.py
│
├── tests/                       # QA & Automated Verification Suites
│   ├── unit/
│   │   ├── backend/
│   │   └── frontend/
│   ├── integration/
│   ├── e2e/
│   └── benchmarks/
│
├── docs/                        # Documentation & Scientific Publications
│   ├── user_guide/
│   ├── architecture/            # ADRs
│   ├── physics/
│   ├── papers/                  # Scientific Papers
│   │   ├── src/                 # .tex files
│   │   └── compiled/            # .pdf files
│   ├── mkdocs.yml
│   └── index.md
│
├── coordination/                # Active Multi-Agent Scaffold
│   ├── BOARD.md
│   ├── HANDOFFS.md
│   ├── QUESTIONS.md
│   ├── ACTIVITY.md
│   ├── CHARTER.md
│   ├── OWNERSHIP.md
│   ├── PROJECT.md
│   ├── INDEX.md
│   ├── roles/
│   │   ├── backend.md
│   │   ├── frontend.md
│   │   ├── qa.md
│   │   └── orchestrator.md
│   └── tools/
│       └── dashboard/
│
├── archive/                     # Consolidated Archive
│   ├── legacy_orchestration/    # AGENTS.md, PLANNER.md, CHANGELOG.md
│   ├── project_meta/            # Historical reviews & planner archives
│   └── legacy_prototype/        # Old React prototype (arhive)
│
├── scripts/                     # Environment Setup Scripts
│   ├── setup_env.ps1
│   └── setup_env.sh
│
├── .github/
│   └── workflows/ci.yml
├── .gitignore
└── README.md
```

---

## 5. Verification Method

To verify the observations and structural analysis independently:

1. **Verify Root Directory Clutter & Duplicate Configs:**
   ```powershell
   Get-ChildItem -Path . -File | Select-Object Name, Length
   Test-Path vite.config.ts, vite.config.js, vite.config.d.ts, .eslintrc.cjs, .eslintrc.json
   ```
2. **Verify Physics Duplication in Frontend & Backend:**
   ```powershell
   # Inspect TS implementation
   Get-Content src/utils/physicsUtils.ts -TotalCount 75
   # Inspect Python backend implementation
   Get-Content backend/physics/stokes.py -TotalCount 75
   ```
3. **Verify Calibration Data Placement:**
   ```powershell
   Get-ChildItem -Path backend/data/calibrations -Recurse -File | Measure-Object
   # Should confirm 54 .txt files in backend/data/calibrations
   ```
4. **Verify LaTeX Artifacts in Docs:**
   ```powershell
   Get-ChildItem -Path docs -Include *.aux,*.log,*.out,*.toc,*.pdf -Recurse | Select-Object Name, Length
   ```
5. **Verify Dead Code / 'arhive' Exclusion in Vitest:**
   ```powershell
   Select-String -Path vite.config.ts -Pattern "arhive"
   ```

### Invalidation Conditions
- If `src/utils/physicsUtils.ts` is required for offline-only standalone client rendering without backend availability, the client-side physics module should be formally designated as an offline preview adapter rather than ad-hoc duplicate logic.
- If backend calibration files are required as package distribution data for wheel packaging, they must be declared in `pyproject.toml` under `package-data` rather than loosely stored in the source tree.
