# Handoff Report — Build Systems, Test Suites & Health Survey

**Agent**: `explorer_survey_2`  
**Working Directory**: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_survey_2`  
**Date**: 2026-08-27  

---

## 1. Observation

### 1.1 Package & Build Configuration Files Discovered
1. **Node.js / Frontend Ecosystem**:
   - `package.json` (Root, 90 lines): Defines frontend and cross-system scripts, dependencies (`react`, `recharts`, `react-plotly.js`, `zustand`, `motion`, etc.), and devDependencies (`vite`, `vitest`, `playwright`, `eslint`, `prettier`, `typescript`, `@colbymchenry/codegraph`, etc.).
   - `package-lock.json` (Root, 387 KB)
   - `tsconfig.json` & `tsconfig.node.json` (Root): TypeScript compiler options (`target: ES2020`, `module: ESNext`, `strict: true`, `jsx: react-jsx`).
   - `vite.config.ts` & `vite.config.js` (Root): Vite + Vitest config (`environment: 'jsdom'`, manual rollup chunks for `plotly`, `recharts`, `motion`, proxy to `127.0.0.1:8005`).
   - `playwright.config.ts` (Root): E2E test configuration with chromium project targeting `http://localhost:3000` via webServer `npm run dev`.
   - `.eslintrc.cjs` & `.eslintrc.json`: ESLint config.
   - `.prettierrc`: Prettier formatting rules.
   - `tailwind.config.js` & `postcss.config.js`: Tailwind styling configuration.

2. **Python / Backend Ecosystem**:
   - `pyproject.toml` (Root, 61 lines): Setuptools-based build system for `polarization-engine` v0.2.0.
     - `dependencies`: `numpy>=1.24.0`, `scipy>=1.10.0`, `matplotlib>=3.7.0`, `pydantic>=2.0.0`, `fastapi>=0.100.0`, `uvicorn[standard]>=0.23.0`.
     - `optional-dependencies.dev`: `ruff>=0.3.5`, `pytest>=8.3.2`, `pytest-cov>=5.0.0`, `pytest-html>=4.1.1`, `pytest-benchmark>=4.0.0`, `httpx>=0.24.0`, `unittest-xml-reporting`, `mkdocs>=1.5.0`, `mkdocs-material>=9.4.0`, `mkdocstrings[python]>=0.24.0`.
     - `[tool.pytest.ini_options]`: `pythonpath = ["."]`, `testpaths = ["backend/tests"]`, `addopts = "--cov=backend/physics --cov-report=term-missing --cov-report=html --cov-fail-under=80 --strict-markers --tb=short"`.
     - `[tool.ruff]`: `line-length = 100`, `target-version = "py312"`.
   - `uv.lock` (Root, 1010 KB): Locked dependencies managed by `uv`.
   - `.venv/` (Root): Virtual environment containing Python 3.13.6 with runtime packages installed.

3. **Documentation Build**:
   - `mkdocs.yml` (Root, 49 lines): MkDocs configuration with Material theme, search plugin, and mkdocstrings python handler.

4. **Standalone Utility Scripts**:
   - `scripts/build_app.py`: Desktop executable packager invoking `npm install`, `npm run build`, and `pyinstaller`.
   - `scripts/attenuator_calibration.py`: Minimizer calibration test script.
   - `scripts/tds_attenuator_processing.py`: Attenuator TDS signal solver test script.
   - `scripts/find_formulas.py`: Regex extractor scanning `paper.content.txt`.
   - `scripts/read_pdf.py`: PDF reader test script using `fitz` or `PyPDF2`.
   - `scripts/setup_env.ps1` & `scripts/setup_env.sh`: Environment setup scripts.

---

### 1.2 Command Execution Matrix & Results

| # | Command Executed | Exit Code | Status | Key Output / Error Signature |
|---|---|---|---|---|
| 1 | `uv run --extra dev pytest backend/tests/` | **0** | **PASS** | `68 passed, 8 warnings in 59.88s`. Coverage: 84.50% (threshold >=80% satisfied). |
| 2 | `npm run test:frontend` (`vitest run`) | **0** | **PASS** | `2 passed (2 test files, 7 tests passed) in 3.15s`. |
| 3 | `npm run test:frontend:coverage` | **0** | **PASS** | `7 passed in 3.28s`. Line coverage: 45.4% across tested units. |
| 4 | `uv run --extra dev mkdocs build` | **0** | **PASS** | Built in 3.44s to `site/`. |
| 5 | `.\.venv\Scripts\python.exe scripts/attenuator_calibration.py` | **0** | **PASS** | Scenario 1 (Horizontal) & Scenario 2 (Elliptical) angle optimization passed. |
| 6 | `.\.venv\Scripts\python.exe scripts/tds_attenuator_processing.py` | **0** | **PASS** | Demo synthesized data generated and solved successfully. |
| 7 | `npm run build` (`tsc && vite build`) | **1** | **FAIL** | 5 TypeScript compile errors in `src/Attenuator.tsx` (missing fields `reference_intensity`, `actual_db_relative`, and invalid literal comparison `"v1"` vs `"v2"`). |
| 8 | `npm run lint` (`eslint . ...`) | **1** | **FAIL** | 2 ESLint errors in `src/Attenuator.tsx`: unused vars `displayDbValue` (line 279), `targetAz` (line 380). |
| 9 | `npx prettier --check "src/**/*.{ts,tsx,css}"` | **1** | **FAIL** | Formatting issues in 54 frontend source files. |
| 10 | `uv run --extra dev ruff check backend/` | **1** | **FAIL** | 20 style/lint errors in `backend/physics/analysis/attenuator.py` & `backend/tests/test_attenuator.py` (E701, W291, W293). |
| 11 | `uv run --extra dev ruff format backend/ --check` | **1** | **FAIL** | 3 files require formatting (`backend/physics/analysis/attenuator.py`, `backend/tests/test_attenuator.py`). |
| 12 | `uv run --extra dev pytest backend/benchmarks/ --benchmark-only` | **1** | **FAIL (Coverage)** | All 4 benchmarks passed, but global `--cov-fail-under=80` in `pyproject.toml` triggered failure on benchmark-only run (45.24% < 80%). |
| 13 | `npm test` | **1** | **FAIL** | `Missing script: "test"` in `package.json`. |
| 14 | `npm run test:backend` | **1** | **FAIL** | `"pytest" is not recognized` because npm invokes un-prefixed `pytest` on Windows host. |
| 15 | `npm run dev:backend` / `npm run build:exe` / `npm run lint:backend` | **1** | **FAIL** | Hardcoded path `venv\Scripts\python.exe` instead of `.venv\Scripts\python.exe`. |
| 16 | `.\.venv\Scripts\python.exe scripts/find_formulas.py` | **1** | **FAIL** | `FileNotFoundError: 'paper.content.txt'` missing from root. |
| 17 | `.\.venv\Scripts\python.exe scripts/read_pdf.py` | **0** | **FAIL (Runtime)** | Handled exception: `FAILED No module named 'fitz' No module named 'PyPDF2'`. |

---

### 1.3 Verbatim Error Signatures

#### A. Frontend TypeScript Compilation Errors (`npm run build` / `tsc`):
```text
src/Attenuator.tsx(274,23): error TS2339: Property 'reference_intensity' does not exist on type 'AttenuatorApplyResponse'.
src/Attenuator.tsx(281,27): error TS2339: Property 'actual_db_relative' does not exist on type 'AttenuatorApplyResponse'.
src/Attenuator.tsx(289,23): error TS2339: Property 'reference_intensity' does not exist on type 'AttenuatorApplyResponse'.
src/Attenuator.tsx(307,25): error TS2339: Property 'actual_db_relative' does not exist on type 'AttenuatorApplyResponse'.
src/Attenuator.tsx(807,28): error TS2367: This comparison appears to be unintentional because the types '"v1"' and '"v2"' have no overlap.
```

#### B. Frontend ESLint Errors (`npm run lint`):
```text
C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\src\Attenuator.tsx
  279:9   error  'displayDbValue' is assigned a value but never used  @typescript-eslint/no-unused-vars
  380:71  error  'targetAz' is defined but never used                 @typescript-eslint/no-unused-vars

✖ 2 problems (2 errors, 0 warnings)
```

#### C. Backend Pytest Warnings & Coverage Check:
```text
StarletteDeprecationWarning: Using `httpx` with `starlette.testclient` is deprecated; install `httpx2` instead.
UserWarning: differential_evolution: the 'workers' keyword has overridden updating='immediate' to updating='deferred'
Required test coverage of 80% reached. Total coverage: 84.50%
======================= 68 passed, 8 warnings in 59.88s =======================
```

#### D. Raw Audit Logs Stored:
Raw audit log files have been created in `coordination/audit_logs/`:
- `coordination/audit_logs/pytest_backend_tests.log`
- `coordination/audit_logs/pytest_backend_benchmarks.log`
- `coordination/audit_logs/vitest_frontend_tests.log`
- `coordination/audit_logs/vitest_frontend_coverage.log`
- `coordination/audit_logs/npm_run_build_failure.log`
- `coordination/audit_logs/eslint_frontend.log`
- `coordination/audit_logs/prettier_frontend.log`
- `coordination/audit_logs/ruff_backend_lint.log`
- `coordination/audit_logs/mkdocs_build.log`
- `coordination/audit_logs/scripts_python_audit.log`
- `coordination/audit_logs/npm_scripts_path_audit.log`

---

## 2. Logic Chain

1. **Backend Unit & Integration Health**:
   - Running `pytest backend/tests/` through the Python 3.13.6 virtual environment executes 68 unit and integration tests across 18 test files (`test_api_integration.py`, `test_attenuator.py`, `test_engine.py`, `test_jones.py`, `test_solver.py`, `test_stokes.py`, `test_tds.py`, etc.).
   - All 68 tests pass with 0 failures. Physics engine code coverage reaches 84.50%, which satisfies the strict `--cov-fail-under=80` requirement.
   - Hence, backend core physics calculation, solver algorithms, and API endpoints are logically sound and structurally functional.

2. **Backend Benchmark Execution**:
   - The 4 performance benchmarks in `backend/benchmarks/test_performance.py` (`test_reachability_performance`, `test_direct_task_performance`, `test_bootstrap_performance`, `test_inverse_task_performance`) compute correct metrics and pass runtime execution.
   - However, when run in isolation with `pytest backend/benchmarks/ --benchmark-only`, pytest inherits `addopts = "--cov-fail-under=80"` from `pyproject.toml`, achieving only 45.24% coverage across un-exercised physics modules and failing the coverage gate.

3. **Frontend Unit Health**:
   - `vitest run` executes 7 unit tests in `src/lib/api.test.ts` and `src/components/InputPanel.test.tsx`, all passing in 3.15s.

4. **Frontend Build & Lint Blockers**:
   - `npm run build` fails at the TypeScript compilation step (`tsc`) due to 5 type mismatch errors in `src/Attenuator.tsx`. `AttenuatorApplyResponse` in `src/models/ApiResponse.ts` does not define `reference_intensity` and `actual_db_relative`.
   - `npm run lint` fails due to 2 unused variables in `src/Attenuator.tsx`.
   - `scripts/build_app.py` fails downstream because it depends on `npm run build` creating the `dist/` bundle before invoking PyInstaller.

5. **Cross-Platform Script Path Discrepancy in `package.json`**:
   - The virtual environment folder is named `.venv/`, but `package.json` hardcodes `venv\\Scripts\\python.exe` and `venv/Scripts/python.exe` on lines 11, 20, 27, 28, 85.
   - `package.json` line 17 (`test:backend`) hardcodes `pytest` without path prefix or `uv run`, causing failure when invoked in environments where pytest is not in the system PATH.
   - `package.json` lacks a root `"test"` script.

---

## 3. Caveats

1. **No Code Modification**: Per instructions, no production or test code was modified during this survey.
2. **E2E Test Execution**: Full Playwright browser run (`playwright test`) was verified at the configuration and test listing level (3 tests across 3 spec files: `charts.spec.ts`, `home.spec.ts`, `network.spec.ts`), but full browser execution requires running `npm run dev`, which currently blocks on `npm run build` and `package.json` path fixes.
3. **PyInstaller Binary**: The full `.exe` binary generation was not run to completion because `build_app.py` halts on `npm run build` failure.

---

## 4. Conclusion

1. **Core Physics Engine & Backend API**: Fully functional, verified healthy (68/68 tests pass, 84.50% coverage).
2. **Frontend Unit Tests**: Fully functional (7/7 tests pass).
3. **Documentation Suite**: Fully functional (MkDocs Material builds in 3.44s).
4. **Current Build Blockers Identified**:
   - **Critical (Frontend Build)**: 5 TypeScript errors in `src/Attenuator.tsx` prevent `tsc && vite build` and downstream desktop packaging (`build_app.py`).
   - **High (Frontend Lint)**: 2 unused variables in `src/Attenuator.tsx` fail `eslint`.
   - **Medium (Tooling Configuration)**: `package.json` path references `venv` instead of `.venv`, and `test:backend` assumes global `pytest`.
   - **Low (Formatting & Lints)**: Backend Python style issues (20 ruff errors in `attenuator.py`) and frontend prettier formatting (54 files).
   - **Low (Benchmark Invocation)**: `pyproject.toml` global `--cov-fail-under=80` requires `--no-cov` flag when running benchmarks independently.

---

## 5. Verification Method

To independently verify all findings and reproduce results:

```powershell
# 1. Verify Backend Tests & Coverage (68 passed, 84.5% coverage):
uv run --extra dev pytest backend/tests/

# 2. Verify Frontend Vitest Suite (7 passed):
npm run test:frontend

# 3. Reproduce Frontend Build Type Check Failure:
npx tsc --noEmit

# 4. Reproduce Frontend ESLint Failure:
npm run lint

# 5. Verify Documentation Generation:
uv run --extra dev mkdocs build

# 6. Reproduce Standalone Python Scripts:
.\.venv\Scripts\python.exe scripts/attenuator_calibration.py
.\.venv\Scripts\python.exe scripts/tds_attenuator_processing.py

# 7. Check Saved Audit Logs:
Get-ChildItem coordination/audit_logs/
```
