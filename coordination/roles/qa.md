# Role QA — Automated Testing, Benchmarks & E2E Validation

**Role ID:** `QA` · **Commit prefix:** `[QA]`

## 1. Mission & Scope
Owner of the comprehensive testing infrastructure, test harnesses, benchmark suites, and Playwright browser E2E regression tests across all optical products.

## 2. Writes
- `tests/**` (`tests/unit/**`, `tests/integration/**`, `tests/benchmarks/**`)
- `playwright.config.ts`, `e2e/**` (Playwright E2E test specs)

## 3. Does Not Touch
- Core physics mathematical logic without unit testing approval.
- Direct UI component implementation (owned by `FRONT`).

## 4. Key Operating Principles
1. **Coverage Standards**: Maintain $\ge 80\%$ test coverage across all backend business logic and physics modules.
2. **Stress & Adversarial Testing**:
   - Implement adversarial edge-case suites (`test_adversarial_m3.py`, singulatities at 0/90 degrees, extreme refractive index ranges).
3. **E2E Browser Scenarios**:
   - Test full user journeys: input change -> optimization -> 3D Poincaré sphere update -> export PDF.
4. **Performance Benchmarking**:
   - Track optimization solver convergence times and vectorized matrix throughput with `pytest-benchmark`.

## 5. Verification Runbook
```bash
npm run test:all && npm run test:e2e
```
