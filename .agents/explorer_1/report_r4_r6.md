# Comprehensive Diagnostic Report: Toolchain, QA (R4), Docs (R6) & Acceptance Criteria

**Platform:** `tydex-products-toolkits`  
**Date:** 2026-08-29  
**Investigator:** Explorer 1 (Toolchain, QA R4, Docs R6)  
**Status:** Completed  

---

## 1. Executive Summary

A thorough investigation of the `tydex-products-toolkits` repository was conducted to evaluate the health of its toolchain, acceptance criteria verification commands, Quality Assurance (R4) test suites, and Documentation architecture (R6).

### Key Takeaways:
1. **Core Acceptance Commands Pass:**
   - `npm run typecheck` exits with code `0` (0 TypeScript errors).
   - `npm run lint` exits with code `0` (ESLint and Ruff pass with 0 errors).
   - `npm run test` exits with code `0` (7 Vitest tests pass; 79 Pytest unit tests pass with **88.38%** coverage, exceeding the 80% threshold).
   - `npm run docs:generate` exits with code `0` (MkDocs build completes in ~3.7s).
2. **Sub-Suite Gaps & Failure Modes Identified:**
   - `npm run test:integration` fails (exit code 1) due to:
     a) A brittle wall-clock microsecond timing assertion in `test_optimization_loss_functions_non_interference` (`assert avg_time_us < 500` failed with 823.7 µs).
     b) Global `--cov-fail-under=80` defined in `pyproject.toml` [tool.pytest.ini_options] failing isolated integration and benchmark runs.
   - `npm run benchmark:backend` fails (exit code 1) for the same `--cov-fail-under=80` configuration conflict (coverage = 46.21% when running only benchmarks).
   - Frontend test suite is minimal (only 2 test files, 7 tests). Zero unit test coverage for atomic UI Design System components (`AppInput`, `AppDualInput`, `AppButton`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`), `AttenuatorStudio`, and Zustand state stores.
   - Documentation contains 13 unindexed markdown files omitted from `mkdocs.yml` navigation, several broken relative links, corrupted Cyrillic TOC anchors in `USER_MANUAL.md`, and incomplete API reference extraction (only `api.main` and `api.models` are mapped, omitting the core physics engine and routers).

---

## 2. Acceptance Criteria Verification Matrix

| # | Command | Execution Target | Output Status | Exit Code | Notes / Warnings |
|---|---|---|---|---|---|
| 1 | `npm run typecheck` | `apps/web` (tsc --noEmit) | **PASSED** | 0 | Clean run, 0 errors. |
| 2 | `npm run lint` | ESLint (web) + Ruff (Python) | **PASSED** | 0 | All checks passed cleanly. |
| 3 | `npm run test` | `test:frontend` + `test:backend` | **PASSED** | 0 | 7 Vitest tests + 79 Pytest unit tests. Backend coverage 88.38%. |
| 4 | `npm run docs:generate` | `mkdocs build` | **PASSED** | 0 | Built site in 3.70s; warnings on unindexed files & broken links. |
| 5 | `npm run test:integration` | `pytest tests/integration/` | **FAILED** | 1 | Wall-clock flake in `test_adversarial_m3.py` + global cov threshold. |
| 6 | `npm run benchmark:backend` | `pytest tests/benchmarks/` | **FAILED** | 1 | Failed on coverage threshold (46% < 80%). Benchmarks executed. |

---

## 3. Toolchain & Project Configuration Deep-Dive

### 3.1 Repository Structure & Package Configuration
- **Root `package.json`**:
  - npm workspaces configure `apps/web`.
  - Scripts cleanly decouple frontend and backend actions (`dev:frontend`, `dev:backend`, `lint:frontend`, `lint:backend`, etc.).
  - `lint-staged` and `husky` pre-commit hooks configured for Prettier and Ruff.
- **Python Configuration (`pyproject.toml`)**:
  - Package: `polarization-engine` v0.2.0.
  - Python requirement: `>=3.9` (tested under Python 3.13.6).
  - Dependencies: `numpy>=1.24.0`, `scipy>=1.10.0`, `matplotlib>=3.7.0`, `pydantic>=2.0.0`, `fastapi>=0.100.0`, `uvicorn[standard]>=0.23.0`.
  - Ruff settings: `line-length = 100`, `target-version = "py312"`.

### 3.2 Configuration Pitfall: Pytest `addopts` Global Coverage Conflict
In `pyproject.toml`:
```toml
[tool.pytest.ini_options]
pythonpath = [".", "core"]
testpaths = ["tests/unit/backend", "tests/integration"]
addopts = "--cov=core/polarization_engine --cov-report=term-missing --cov-report=html --cov-fail-under=80 --strict-markers --tb=short"
```
**Impact:** Any targeted test command (e.g., `uv run pytest tests/integration/`, `uv run pytest tests/benchmarks/`, or running a single unit test during development) triggers the 80% coverage check across `core/polarization_engine`. When running a subset of tests, coverage will inevitably fall below 80%, forcing Pytest to exit with code 1.
**Recommendation:** Move `--cov` flags out of global `addopts` and into dedicated npm/pytest scripts (e.g. `npm run test:coverage` or `npm run test:backend`), or set `--no-cov` in `test:integration` and `benchmark:backend`.

---

## 4. R4: Quality Assurance (QA) In-Depth Analysis

### 4.1 Frontend Testing Suite (`apps/web`)
- **Framework:** Vitest v4.1.9, JSDOM, React Testing Library.
- **Current Coverage:**
  - `src/lib/api.test.ts` (4 tests): Verifies fetch wrapper, retry on network errors, retry on 5xx, non-retry on 4xx.
  - `src/components/InputPanel.test.tsx` (3 tests): Verifies render, calculate button trigger, and change handler.
- **Critical QA Gaps:**
  1. **UI Design System Components:** AGENTS.md mandates strict component reuse (`AppInput`, `AppDualInput`, `AppButton`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`) and 4 interaction states (`default`, `hover`, `active`, `disabled/loading`). Currently, none of these components have unit test specs.
  2. **Attenuator Studio:** Zero component tests for attenuator controls, mode switching, or calculation displays.
  3. **Visualization & Plotting:** No component tests for Plotly / Recharts rendering wrappers or Poincaré sphere fallbacks.
  4. **State Management:** Zustand store actions, reset states, and parameter sync logic have no unit tests.

### 4.2 Backend Unit Testing (`tests/unit/backend/`)
- **Framework:** Pytest 9.1.1, pytest-cov 7.1.0, pytest-html 4.2.0.
- **Test Inventory:** 79 tests across 17 test modules:
  - `test_attenuator.py` (11 tests): Single/dual plate models, transmission bounds, optimization modes.
  - `test_mueller.py` (15 tests): Depolarization, retarder/polarizer matrices, Stokes transformations.
  - `test_tds.py` (7 tests): Frequency filtering, phase unwrapping, refractive index extraction.
  - `test_stokes.py` (6 tests): Degree of polarization, Stokes normalization, transformations.
  - `test_metrics.py` (5 tests): RMS ellipticity, condition number, bandwidth metrics.
  - `test_objectives.py` (5 tests): Objective loss functions, weight prioritizations.
  - `test_jones.py` (4 tests): Phase retarders, rotation matrices, Jones-to-Mueller conversion.
  - `test_negative.py` (4 tests): Invalid inputs, physical singularity guards, out-of-bound errors.
  - `test_config.py` (3 tests): Config validation and serialization.
  - `test_engine.py` (3 tests): PolarizationEngine orchestration.
  - `test_ftir.py` (3 tests): FTIR ellipsometry parsing and calibration.
  - `test_materials.py` (3 tests): Quartz, Sapphire, and custom material birefringence.
  - `test_optimality.py` (3 tests): Differential evolution convergence under monochromatic & achromatic targets.
  - `test_solver.py` (2 tests): Global solver boundary checks.
  - `test_solver_metadata.py` (2 tests): Metadata extraction and execution logging.
  - `test_statistics.py` (2 tests): Bootstrap confidence intervals and variance metrics.
  - `test_direct_solver_bounds.py` (1 test): Direct solver angle boundary handling.
- **Coverage Summary:**
  - Total statements: 1,489
  - Missed statements: 173
  - Overall coverage: **88.38%** (Requirement: ≥80%).
- **Uncovered hotspots:**
  - `core/polarization_engine/logger.py`: 66% (colored console formatter fallback).
  - `core/polarization_engine/models.py`: 77% (Pydantic validator branches & helper properties).
  - `core/polarization_engine/analysis/attenuator.py`: 82% (multi-plate bounds and edge calibration fallbacks).

### 4.3 Integration & Adversarial Testing (`tests/integration/`)
- **Modules:** `test_api_integration.py` (5 tests) and `test_adversarial_m3.py` (20 tests).
- **Flaky / Brittle Test Discovered:**
  - `test_optimization_loss_functions_non_interference` in `test_adversarial_m3.py:430`:
    ```python
    assert avg_time_us < 500, f"Loss evaluation overhead too high: {avg_time_us} us"
    ```
    On Windows 11 with background workloads, evaluation ran at **823.7 µs/call**, causing an immediate test failure. Hardcoded wall-clock microsecond thresholds in integration test suites lead to non-deterministic CI failures.
- **API Coverage Gaps:**
  - FastAPI endpoints for `/api/v1/attenuator/*` and `/api/v1/spectroscopy/*` are not exercised in `test_api_integration.py` (only `/api/v1/calculate`, `/api/v1/reachability`, `/api/v1/health` are covered).

### 4.4 End-to-End (E2E) & Benchmarks
- **E2E (Playwright):**
  - Specs: `home.spec.ts`, `charts.spec.ts`, `network.spec.ts`.
  - Configured with webServer autostart on port 3000.
- **Benchmarks (`tests/benchmarks/`):**
  - `benchmark_solvers.py`: Measures direct solver ops/sec (>120 ops/sec) and inverse solver execution time.
  - `test_performance.py`: Benchmarks reachability (1.1 ms median), direct task (7.9 ms median), bootstrap (33.3 ms median), inverse task (1.96 s median).

---

## 5. R6: Documentation Architecture & Diátaxis Compliance

### 5.1 Diátaxis Model Mapping

| Quadrant | Purpose | Current Repository Files | Status & Gaps |
|---|---|---|---|
| **Tutorials** | Learning-oriented (Step-by-step for beginners) | `docs/user_guide/TUTORIALS.md`, `docs/user_guide/walkthrough.md` | Well written; `walkthrough.md` is orphaned from navigation. |
| **How-To Guides** | Problem-oriented (Practical task recipes) | `docs/DEVELOPMENT.md`, `docs/TESTING.md`, `docs/PACKAGING.md`, `docs/GUIDE_E2E.md`, `docs/CONTRIBUTING.md`, `docs/ANTIGRAVITY_WORKFLOW.md`, `docs/physics/GUIDE_EXPERIMENT_SETUP.md`, `docs/physics/opus_dde_connection_guide.md`, `docs/physics/opus_macro_guidelines.md`, `docs/user_guide/ATTENUATOR_CALIBRATION_GUIDE_RU.md` | Comprehensive developer and lab guides; experiment setup and DDE guide omitted from nav. |
| **Reference** | Information-oriented (Technical specs, formulas, APIs) | `docs/api.md`, `docs/references/ATTENUATOR_REFERENCE.md`, `docs/COMPONENT_SPECIFICATION.md`, `docs/physics/PHYSICS_METRICS.md`, `docs/physics/PHYSICS_METRICS_RU.md` | `api.md` is severely incomplete (only 2 classes referenced); `ATTENUATOR_REFERENCE.md` unindexed. |
| **Explanation** | Understanding-oriented (Architecture, theory, ADRs) | `docs/ARCHITECTURE.md`, `docs/architecture/000-index.md`, `docs/architecture/ADR_001_` through `005_`, `docs/physics/physics.md`, `docs/physics/ftir_ellipsometry_guide.md`, `docs/DESIGN_SYSTEM_MANIFESTO.md`, `docs/MANIFESTO.md`, `docs/user_guide/FAQ.md` | Excellent ADR structure and physics documentation. |

### 5.2 MkDocs Navigation Audit (Orphaned Files)
The following 13 markdown documents exist under `docs/` but are omitted from `mkdocs.yml` `nav`:
1. `docs/MANIFESTO.md`
2. `docs/MARKETING_STRATEGY.md`
3. `docs/PLANNER_UPDATE_GUIDE.md`
4. `docs/README_MIGRATION.md`
5. `docs/RELEASE_AND_MARKETING_PLAN.md`
6. `docs/TECHNICAL_REFACTORING_SUMMARY.md`
7. `docs/UI_REVIEW_REPORT.md`
8. `docs/physics/GUIDE_EXPERIMENT_SETUP.md`
9. `docs/physics/opus_dde_connection_guide.md`
10. `docs/references/ATTENUATOR_REFERENCE.md`
11. `docs/tasks/IDE_PROMPT_attenuation_modes.md`
12. `docs/tasks/attenuation_modes_spec.md`
13. `docs/user_guide/walkthrough.md`

### 5.3 Link Integrity & Markdown Anchor Diagnostics
1. **Absolute link warning in `DESIGN_SYSTEM_MANIFESTO.md`:**
   - Link: `/docs/COMPONENT_SPECIFICATION.md` -> Should be `COMPONENT_SPECIFICATION.md`.
2. **Broken relative links in `docs/tasks/`:**
   - `tasks/IDE_PROMPT_attenuation_modes.md` references `docs/references/ATTENUATOR_REFERENCE.md` instead of `../references/ATTENUATOR_REFERENCE.md`.
   - `tasks/attenuation_modes_spec.md` references code paths (`backend/physics/analysis/attenuator.py`, `src/Attenuator.tsx`) as documentation links.
3. **Cyrillic Anchor Mismatches in `docs/user_guide/USER_MANUAL.md`:**
   - Table of contents links (`#обзор-интерфейса`, `#входные-параметры-и-режимы`, etc.) produce broken anchor warnings when built with standard Python Markdown slugify rules.
4. **MkDocstrings Coverage:**
   - `docs/api.md` currently contains only:
     ```markdown
     ::: api.main
     ::: api.models
     ```
   - Missing complete docstring generation for `polarization_engine.engine`, `polarization_engine.jones`, `polarization_engine.mueller`, `polarization_engine.stokes`, `polarization_engine.solver`, `polarization_engine.objectives`, `polarization_engine.materials`, `polarization_engine.analysis.*`, and API routers.

---

## 6. Detected Warnings, Anomalies & Failure Modes

1. **Vite Deprecation Warning on Build/Test:**
   - `[vite] warning: 'esbuild' option was specified by 'vite:react-babel' plugin. This option is deprecated, please use 'oxc' instead.`
2. **FastAPI TestClient Deprecation:**
   - `StarletteDeprecationWarning: Using 'httpx' with 'starlette.testclient' is deprecated; install 'httpx2' instead.`
3. **SciPy Differential Evolution Worker Warning:**
   - `UserWarning: differential_evolution: the 'workers' keyword has overridden updating='immediate' to updating='deferred'`
4. **Desktop App Build Script Path Bug (`apps/desktop/build_app.py`):**
   - Line 20 checks `os.path.exists("dist")` after `npm run build`, but Vite outputs to `apps/web/dist`.
5. **MkDocs 2.0 Material Plugin Deprecation Notice:**
   - Material for MkDocs upstream announcement regarding future architecture changes in MkDocs 2.0.

---

## 7. Prioritized Recommendations

### Priority 0 (P0 — Immediate Blockers & CI Stability)
1. **Fix Flaky Microsecond Assertion in `test_adversarial_m3.py`:**
   - Relax `assert avg_time_us < 500` to a benchmark-only threshold or `assert avg_time_us < 5000` for general CI stability.
2. **Resolve Pytest Global Coverage Failures on Subsets:**
   - Decouple `--cov-fail-under=80` from `pyproject.toml` `addopts`. Apply coverage enforcement specifically to the full backend test runner (`npm run test:backend`), and pass `--no-cov` to `test:integration` and `benchmark:backend`.

### Priority 1 (P1 — High Value QA & Docs Improvements)
3. **Expand Frontend Unit Test Suite:**
   - Add unit test specifications for atomic UI components in `apps/web/src/components/ui/` (`AppInput`, `AppDualInput`, `AppButton`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`) verifying all 4 states (`default`, `hover`, `active`, `disabled`).
   - Add unit tests for `AttenuatorStudio` and state stores.
4. **Complete API Reference Documentation (`docs/api.md`):**
   - Add mkdocstrings directives for all `polarization_engine` core modules (`engine`, `jones`, `mueller`, `stokes`, `solver`, `objectives`, `materials`, `analysis.attenuator`, `analysis.tds`, `analysis.ftir`) and FastAPI routers.
5. **Clean Up MkDocs Navigation & Broken Links:**
   - Include relevant unindexed docs (`GUIDE_EXPERIMENT_SETUP.md`, `ATTENUATOR_REFERENCE.md`, `walkthrough.md`) in `mkdocs.yml` `nav`.
   - Move internal planning/task files (`tasks/`, `MARKETING_STRATEGY.md`, etc.) to an internal `internal/` or `archive/` folder excluded from MkDocs build, or fix relative link references.
   - Fix `/docs/` absolute path in `DESIGN_SYSTEM_MANIFESTO.md` and anchor links in `USER_MANUAL.md`.

### Priority 2 (P2 — Toolchain & Packaging Polish)
6. **Fix `apps/desktop/build_app.py` dist check:**
   - Update `os.path.exists("dist")` to `os.path.exists("apps/web/dist")`.
7. **Address SciPy & Starlette Test Warnings:**
   - Update `workers` / `updating` parameter in solver configuration to suppress SciPy warnings.
