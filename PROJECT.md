# Project: tydex-products-toolkits Diagnostic Dry-Run

## Architecture
- `apps/web/`: Web UI & Visualization (React 18, TypeScript, Vite, Tailwind CSS, Recharts, Plotly)
- `apps/desktop/`: Native Desktop Executable (PyInstaller, Python 3.10+)
- `core/polarization_engine/`: Pure Physics Engine (Python, NumPy, SciPy, Vectorized, zero UI deps)
- `core/api/`: REST API Backend (FastAPI, Pydantic V2, Uvicorn)
- `data/calibrations/`: Datasets & Reference Spectra (TDS, FTIR data)
- `toolkits/`: Lab Automation & Research Utilities (OPUS macros, calibration fitters)
- `docs/`: Unified Knowledge Library (Diátaxis structure, MkDocs Material)

## Feature Inventory & Diagnostic Scope
| # | Domain / Role | Description | Assigned Milestone | Status | Key Finding |
|---|---------------|-------------|--------------------|--------|-------------|
| 1 | Acceptance Criteria | `npm run typecheck`, `npm run lint`, `npm run test`, `npm run docs:generate` | M0 - Verification | DONE | 100% Pass (0 errors) |
| 2 | R1: Physics | `core/polarization_engine`, optical calculus, tests | M1 - R1 Diagnostic | DONE | Verified Jones/Mueller/Stokes/Blanco math, 87.51% cov |
| 3 | R2: Backend | `core/api`, FastAPI endpoints, Pydantic schemas, routes | M2 - R2 Diagnostic | DONE | Clean separation, async threadpool, 0 ruff errors |
| 4 | R3: Frontend | `apps/web`, design system components, themes, visualization | M3 - R3 Diagnostic | DONE | 4-state compliant, dark/light theme verified |
| 5 | R4: QA | Vitest + Pytest suites, test coverage, edge cases | M4 - R4 Diagnostic | DONE | 104 total tests, timing tolerance recommendation |
| 6 | R5: Lab Toolkits | `toolkits/`, automation macros, data calibrations | M5 - R5 Diagnostic | DONE | OPUS macros & TDS processors authentic; build_app path noted |
| 7 | R6: Docs | `docs/`, MkDocs, docs generation pipelines | M6 - R6 Diagnostic | DONE | Built in 3.35s, unindexed nav items & API ref noted |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|--------------|--------|
| M0 | Acceptance & Toolchain Survey | Verify typecheck, lint, test, docs:generate commands | none | DONE |
| M1 | Deep Physics & Backend Diagnostic | R1 & R2 code analysis, test verification, edge cases | none | DONE |
| M2 | Frontend & Toolkits Diagnostic | R3 & R5 design system, theme, toolkit audit | none | DONE |
| M3 | Comprehensive Synthesis & Final Reporting | Collate diagnostic reports, verify 0 errors, generate output | M0, M1, M2 | DONE |
