# DISPATCH

You are worker_m2 (Archetype: teamwork_preview_worker).
Your working directory is: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_m2
Project root: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes

Task: Execute Milestone 2 — Config, Import, Path Aliases & Type Realignment according to:
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\PROJECT.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\TEST_INFRA.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_miner_1\handoff.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_fe\handoff.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_be\handoff.md`

Actions required:
1. **Frontend Workspace & Configs (`apps/web/` & Root `package.json`)**:
   - Update root `package.json` to configure `"workspaces": ["apps/web"]` and top-level proxy scripts (`build`, `dev`, `lint`, `test:frontend`, `test:backend`, `test:e2e`, `dev:frontend`, `dev:backend`).
   - Create/update `apps/web/package.json` with frontend dependencies, devDependencies, and scripts (`build: "tsc && vite build"`, `test: "vitest run"`, `lint: "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0"`, `dev: "vite"`).
   - In `apps/web/vite.config.ts`: add `@` path alias (`resolve: { alias: { '@': resolve(__dirname, './src') } }`), update vitest exclude (`['node_modules', 'dist']`).
   - In `apps/web/tsconfig.json`: add `"baseUrl": "."`, `"paths": { "@/*": ["src/*"] }`, update include to `["src"]`.
   - In `apps/web/tsconfig.node.json`: update include to `["vite.config.ts"]`.
   - In `playwright.config.ts`: update `testDir: './tests/e2e'`.

2. **Frontend Type Contract & Component Fixes**:
   - In `apps/web/src/types.ts`: add `reference_intensity?: number;` and `actual_db_relative?: number;` to interface `AttenuatorApplyResponse`.
   - In `apps/web/src/Attenuator.tsx`:
     - Fix line 807 type narrowing error (inside `'v1'` block, change to `attenuationDisplayMode === 'relative' ? 'Output Intensity (Relative)' : 'Output Intensity (Normalized)'`).
     - Remove unused variables (`displayDbValue`, `targetAz`) to ensure `npm run lint` and `npm run build` pass cleanly.

3. **Backend `pyproject.toml` Configuration**:
   - Configure `[tool.setuptools.packages.find]` where `where = ["core"]` and `include = ["polarization_engine*", "api*"]`.
   - Configure `[tool.pytest.ini_options]` with `pythonpath = [".", "core"]`, `testpaths = ["tests/unit/backend", "tests/integration"]`, and `addopts = "--cov=core/polarization_engine --cov-report=term-missing --cov-report=html --cov-fail-under=80 --strict-markers --tb=short"`.

4. **Python Import Realignment**:
   - Across ALL files in `core/polarization_engine/`, `core/api/`, `tests/`, `toolkits/`, `apps/desktop/`:
     - Replace all `from backend.physics.*` / `import backend.physics.*` with `from polarization_engine.*` / `import polarization_engine.*`.
     - Replace all `from backend.api.*` / `import backend.api.*` with `from api.*` / `import api.*`.
     - Replace `from backend.main import app` with `from api.main import app`.
     - In `core/polarization_engine/materials.py`: ensure logger import is `from .logger import logger` (or `from polarization_engine.logger import logger`).
     - In `apps/desktop/build_app.py`: update paths to `core/polarization_engine/materials` and `core/api/main.py`.

5. **Data Path Resolution**:
   - In `core/api/dependencies.py`: ensure root directory `base_dir` resolves to repository root (`os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))`), so `os.path.join(base_dir, "data", "calibrations")` finds the calibration datasets.
   - In `tests/unit/backend/test_attenuator.py`: update `demo_folder` path to point to `data/calibrations/demo`.

6. **`.gitignore` Consolidation**:
   - Ensure clean, de-duplicated `.gitignore` ignoring LaTeX intermediate files (`*.aux`, `*.log`, `*.out`, `*.toc`), Python/coverage artifacts (`*.egg-info/`, `.coverage`, `coverage/`, `htmlcov/`, `.benchmarks/`), documentation site (`site/`), and web build (`apps/web/dist/`, `apps/web/node_modules/`).

7. **Verification Checks**:
   - Run `npm run build` in `apps/web/` (or `npm --workspace=apps/web run build`) to verify exit code 0.
   - Run `pytest tests/unit/backend` to verify all 68 tests pass with >=80% coverage.
   - Run `pytest tests/integration` to verify API integration tests pass.
   - Run `npm run test` in `apps/web/` to verify frontend tests pass.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Write your handoff report to `handoff.md` in your working directory and notify parent with `send_message`.
