# E2E Test Infra: tydex-products-toolkits Restructuring Validation

## Test Philosophy
- Multi-tier validation verifying structural integrity, type soundness, runtime correctness, and code coverage.
- Opaque-box and white-box test verification matching all user acceptance criteria.

## Feature Inventory & Test Coverage Mapping
| # | Feature | Verification Mechanism | Target Command | Acceptance Criteria |
|---|---------|------------------------|----------------|---------------------|
| 1 | Structural Relocation & Git Rename Tracking | Git porcelain status check | `git status --porcelain` | Shows `R  old -> new`, 0 deleted/untracked code files |
| 2 | Artifact Hygiene & Cleanliness | Path check & git status | `Test-Path docs/*.aux`, `git status` | 0 intermediate LaTeX artifacts, redundant configs removed |
| 3 | Frontend Compilation & Bundling | TypeScript compiler & Vite build | `npm --workspace=apps/web run build` or `cd apps/web && npm run build` | Exit code 0, bundle emitted in `apps/web/dist` |
| 4 | Frontend Unit Tests | Vitest test runner | `cd apps/web && npm run test` | Exit code 0, 7/7 tests passed |
| 5 | Backend Unit Tests | Pytest unit test suite | `pytest tests/unit/backend -v` | Exit code 0, 68/68 passed, >=80% coverage |
| 6 | Backend Integration Tests | Pytest FastAPI integration | `pytest tests/integration -v` | Exit code 0, API integration tests pass |
| 7 | Benchmark Performance | Pytest benchmarks | `pytest tests/benchmarks -v --no-cov` | Exit code 0, 4/4 benchmark tests pass |
| 8 | Python Import & Package Discovery | Python runtime import assertion | `python -c "import sys; sys.path.insert(0, 'core'); import polarization_engine; import api"` | Exit code 0, successful imports |
| 9 | Calibration Dataset Access | Python filesystem assertion | `python -c "import os; assert len(os.listdir('data/calibrations/demo')) == 27"` | Exit code 0, all files accessible |
| 10 | Documentation Build | MkDocs site builder | `mkdocs build` | Exit code 0, clean build |

## Coverage Thresholds
- Backend Unit Test Coverage: >= 80% (measured on `core/polarization_engine`)
- Frontend TypeScript type check: 0 errors
- Frontend ESLint check: 0 errors, 0 warnings
