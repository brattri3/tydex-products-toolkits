# Role QA — Automated Test Suites & Regression Verification

**Session name:** `qa-validation` · **Commit prefix:** `[QA]`

## Writes
- `e2e/**` (Playwright specifications and test fixtures)
- `backend/tests/**` (Pytest test suite)
- `src/**/__tests__/**` or `src/**/*.test.ts` (Vitest unit and component specs)
- Test runner configs: `playwright.config.ts`, `vitest.config.ts`, `pytest.ini`

## Does not touch
- Production application code in `src/` (read-only for test coverage analysis)
- Production physics code in `backend/physics/`
- Production API code in `backend/api/`

## What's open, what's next
1. Address Pytest deprecation warnings (`StarletteDeprecationWarning` for httpx vs starlette TestClient, `differential_evolution` workers warning).
2. Fix ruff lint/formatting issues in `backend/tests/test_attenuator.py`.
3. Write automated unit tests for Mueller & Jones matrix math in `backend/tests/test_matrices.py`.
4. Add Playwright E2E test for Attenuator Studio direct/inverse workflows in `e2e/attenuator.spec.ts`.
5. Expand frontend component test coverage above 80% (currently 45.4%).

## Mine
- `e2e/**`
- `backend/tests/**`
- `playwright.config.ts`

## Remember
Do not modify production application logic to force tests to pass; file clear, reproducible defect handoffs to FRONTEND, BACKEND, or PHYSICS.
