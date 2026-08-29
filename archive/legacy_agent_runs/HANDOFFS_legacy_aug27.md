# HANDOFFS — cross-role requests (work outside your own zone)

## [2026-08-27] FROM ORCH TO FRONTEND — Fix TypeScript compilation errors in Attenuator Studio
- What: Fix 5 TypeScript compilation errors in `src/Attenuator.tsx` (lines 274, 281, 289, 307, 807) related to missing fields `reference_intensity`, `actual_db_relative` on type `AttenuatorApplyResponse` and type overlap check on `"v1"` vs `"v2"`.
- Context: Build audit (`npm run build` / `tsc`) failed with TS2339 and TS2367 errors, blocking production bundle and desktop packaging.
- Done when: `npx tsc --noEmit` and `npm run build` execute cleanly with 0 errors.
- **Status:** open

## [2026-08-27] FROM ORCH TO FRONTEND — Fix ESLint unused variable errors in Attenuator Studio
- What: Remove or appropriately handle unused variables `displayDbValue` (line 279) and `targetAz` (line 380) in `src/Attenuator.tsx`.
- Context: Frontend lint audit (`npm run lint`) failed with 2 `@typescript-eslint/no-unused-vars` errors.
- Done when: `npm run lint` executes cleanly with 0 errors.
- **Status:** open

## [2026-08-27] FROM ORCH TO DEVOPS — Fix Python venv paths and pytest command in package.json
- What: Update `package.json` scripts (`dev:backend`, `test:backend`, `build:exe`, `lint:backend`) to replace hardcoded `venv\Scripts\python.exe` and `pytest` with `.venv\Scripts\python.exe` and `uv run --extra dev pytest backend/tests/`, and add root `"test"` script.
- Context: Audit showed `npm run test:backend`, `npm run dev:backend`, and `npm test` fail because of incorrect directory name (`venv` instead of `.venv`) and missing `uv run` on Windows host.
- Done when: `npm run dev:backend`, `npm run test:backend`, and `npm test` execute successfully without path errors.
- **Status:** open

## [2026-08-27] FROM ORCH TO PHYSICS — Fix Ruff lint and formatting errors in backend physics and tests
- What: Resolve 20 Ruff lint errors (E701, W291, W293) and format files in `backend/physics/analysis/attenuator.py` and `backend/tests/test_attenuator.py`.
- Context: `uv run --extra dev ruff check backend/` and `uv run --extra dev ruff format backend/ --check` failed during audit.
- Done when: `uv run --extra dev ruff check backend/` and `uv run --extra dev ruff format backend/ --check` pass with 0 errors.
- **Status:** open

## [2026-08-27] FROM ORCH TO BACKEND — Configure benchmark pytest flags to decouple coverage gate from performance runs
- What: Adjust `pyproject.toml` or benchmark runner configuration so that `pytest backend/benchmarks/ --benchmark-only` can be run without failing the global `--cov-fail-under=80` threshold.
- Context: `uv run --extra dev pytest backend/benchmarks/ --benchmark-only` passed all 4 performance benchmarks but failed exit code 1 because coverage was 45.24% (< 80%).
- Done when: Running standalone benchmark suite completes with exit code 0.
- **Status:** open

## [2026-08-27] FROM ORCH TO QA — Resolve StarletteDeprecationWarning and differential_evolution warnings in Pytest suite
- What: Address 8 Pytest runtime warnings, specifically the `StarletteDeprecationWarning` (using `httpx` with `starlette.testclient`) and `UserWarning` in `differential_evolution` (workers overriding updating='immediate').
- Context: Backend test audit passed 68 tests but emitted 8 deprecation/configuration warnings.
- Done when: `uv run --extra dev pytest backend/tests/` passes with 0 warnings.
- **Status:** open

## [2026-08-27] FROM ORCH TO FRONTEND — Format frontend codebase with Prettier
- What: Run Prettier across all 54 frontend source files in `src/` to resolve code formatting discrepancies.
- Context: `npx prettier --check "src/**/*.{ts,tsx,css}"` failed during survey with formatting warnings across 54 files.
- Done when: `npx prettier --check "src/**/*.{ts,tsx,css}"` passes with 0 formatting discrepancies.
- **Status:** open

## [2026-08-27] FROM ORCH TO DEVOPS — Fix missing file in find_formulas.py and dependencies in read_pdf.py
- What: Provide `paper.content.txt` or gracefully handle its absence in `scripts/find_formulas.py`, and add missing PDF dependencies (`pypdf` / `pymupdf`) or remove unused `scripts/read_pdf.py`.
- Context: `scripts/find_formulas.py` fails with FileNotFoundError, and `scripts/read_pdf.py` fails with missing module `fitz`/`PyPDF2`.
- Done when: Standalone utility scripts in `scripts/` run without unhandled exceptions or missing dependencies.
- **Status:** open

## [2026-08-27] FROM ORCH TO FRONTEND — Integration of 3D Poincare Sphere visualization
- What: Implement the 3D Poincare Sphere visualization component using Three.js/WebGL in `src/components/visualization/PoincareSphere.tsx`.
- Context: Unfinished Phase 1 task migrated from legacy `PLANNER.md` (line 10).
- Done when: Component renders dynamic Stokes vectors ($S_1, S_2, S_3$) on a 3D sphere with interactive rotation and polarization state projection.
- **Status:** open

## [2026-08-27] FROM ORCH TO PHYSICS — Advanced Matrix calculations (Mueller & Jones)
- What: Implement Mueller & Jones matrix calculation algorithms in `backend/physics/matrices.py` for comprehensive polarimetric modeling.
- Context: Unfinished Phase 1 task migrated from legacy `PLANNER.md` (line 11).
- Done when: Python physics core has passing NumPy-vectorized unit tests for Stokes-Mueller transformations and Jones calculus.
- **Status:** open

## [2026-08-27] FROM ORCH TO BACKEND — Export system for PDF reports
- What: Implement backend PDF generation service (`/v1/export/pdf`) compiling device specifications, Malus law curves, and calibration datasets into a printable document.
- Context: Unfinished Phase 1 & Phase 2 task migrated from legacy `PLANNER.md` (lines 12, 41).
- Done when: Calling the PDF export endpoint returns a valid, formatted PDF document containing the active Passport summary.
- **Status:** open

## [2026-08-27] FROM ORCH TO FRONTEND — Refactor AttenuatorSettingsPanel to Design System Manifesto
- What: Refactor `AttenuatorSettingsPanel.tsx` in accordance with `docs/DESIGN_SYSTEM_MANIFESTO.md` tokens, atomic controls, and layout guidelines.
- Context: Unfinished Phase 2 task migrated from legacy `PLANNER.md` (line 53).
- Done when: Settings panel matches industrial UI palette, uses structured form controls, and eliminates ad-hoc CSS.
- **Status:** open

## [2026-08-27] FROM ORCH TO FRONTEND — Migrate global parameters to unified settings store
- What: Move global parameters (Extinction Ratio of individual gratings, Light/Dark calibration datasets, calculation step) into unified Zustand settings store.
- Context: Unfinished Phase 2 task migrated from legacy `PLANNER.md` (line 54).
- Done when: Global parameters are shared across all tabs and persist across workspace sessions.
- **Status:** open

## [2026-08-27] FROM ORCH TO ARCH — Restructuring proposal for domain isolation
- What: Author `coordination/restructuring_proposal.md` mapping current folder structure to domain-isolated paths (`src/features/`, `backend/core/`).
- Context: Requirement R1 of architectural audit to improve separation of concerns across multi-agent roles.
- Done when: `coordination/restructuring_proposal.md` is complete with detailed source-to-target path mappings.
- **Status:** open

## [2026-08-27] FROM ORCH TO ARCH — Harmonize API contracts and FastAPI routes
- What: Audit and specify formal Pydantic and TypeScript interfaces for `/v1/attenuator/calculate`, `/v1/attenuator/optimize`, and `/v1/polarization`.
- Context: Architectural consolidation to ensure strict type safety across client and server.
- Done when: `src/types.ts` and backend Pydantic models match 1:1, documented in `docs/architecture/ADR_006_API_Contracts.md`.
- **Status:** open

## [2026-08-27] FROM ORCH TO ORCH — Compile legacy archive candidates list
- What: Create `coordination/legacy_archive_candidates.md` listing legacy orchestration files (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md`, `arhive/`, `project_meta/`) and their obsolescence reasons.
- Context: Requirement R4 of architectural audit.
- Done when: `coordination/legacy_archive_candidates.md` exists and contains comprehensive justification for each candidate.
- **Status:** open

## [2026-08-27] FROM ORCH TO QA — Add End-to-End Playwright test suite for Attenuator Studio
- What: Author comprehensive Playwright E2E tests in `e2e/attenuator.spec.ts` covering direct transmission calculation, inverse angle optimization, and calibration data import.
- Context: Quality assurance requirement to safeguard critical optical calculation workflows against UI regressions.
- Done when: `npx playwright test` runs against `npm run dev` and passes all scenarios.
- **Status:** open

## [2026-08-27] FROM ORCH TO DEVOPS — Desktop Packager (.exe) build pipeline
- What: Create automated PyInstaller / Webview packaging script in `scripts/build_app.py` to compile the platform into a standalone Windows executable.
- Context: Desktop distribution deliverable from legacy `packager.md`.
- Done when: Executing `python scripts/build_app.py` bundles the FastAPI backend and Vite frontend into a functioning `.exe`.
- **Status:** open

## [2026-08-27] FROM ORCH TO DOCS — Documentation update and legacy cleanup
- What: Update `README.md` and `docs/` index to reflect the multi-session coordination architecture, removing outdated Google AI Studio references.
- Context: Documentation alignment with modern multi-agent coordination architecture.
- Done when: `README.md` and `mkdocs.yml` contain accurate setup, testing, and architecture guides.
- **Status:** open

## [2026-08-27] FROM ORCH TO PHYSICS — Implement Diattenuation and Condition Number metrics
- What: Add calculation algorithms for Diattenuation (диаттенюация) and Condition Number (число обусловленности) to the physics engine.
- Context: Missing requirement from legacy `RELEASE_AND_MARKETING_PLAN.md`. Critical for accurate analysis of multi-component optical systems in Phase 1 (Alpha).
- Done when: Physics core calculates and exposes these metrics, with passing unit tests verifying their correctness against theoretical limits.
- **Status:** open
