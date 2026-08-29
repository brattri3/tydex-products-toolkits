# AI Agent & Vibe Coding Guidelines

> Operating instructions and domain boundaries for AI coding assistants (Antigravity, Cursor, Claude) working on the `tydex-products-toolkits` platform.

## 1. Core Principles (Vibe Coding Invariants)

1. **Strict Context & Domain Separation**:
   - **Never mix UI and Physics math in a single task or commit.**
   - First establish/verify the API contract and mathematical unit tests.
   - Only after tests are green, implement or adjust the Frontend UI.

2. **Test-Driven Physics (TDD)**:
   - All optical calculations (Jones matrices, Mueller calculus, Stokes vectors, Attenuator models, optimization objectives) must have explicit `pytest` coverage in `tests/unit/backend/`.
   - Confidence in physics is verified through tests, not by eyeball in the browser.

3. **Design System & UI Component Integrity**:
   - Do not create custom ad-hoc styled HTML elements where standardized components exist.
   - Always reuse the atomic components in `apps/web/src/components/ui/` (`AppInput`, `AppDualInput`, `AppButton`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`).
   - Every interactive component must support 4 states: `default`, `hover`, `active`, `disabled/loading`.
   - Support both Dark and Light themes natively via Tailwind utility classes (`dark:...`).

4. **Zero-Warning & Zero-Broken-Build Policy**:
   - Always run `npm run lint` and `npm run typecheck` after modifying TypeScript or Python files.
   - Code must pass with 0 lint errors and 0 type errors.

---

## 2. Directory & Knowledge Library Map

| Directory | Role / Responsibility | Key Technologies |
|---|---|---|
| `apps/web/` | Web UI & Visualization | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Plotly |
| `apps/desktop/` | Native Desktop Executable | PyInstaller, Python 3.10+ |
| `core/polarization_engine/` | Pure Physics Engine | Python, NumPy, SciPy (Vectorized, zero UI deps) |
| `core/api/` | REST API Backend | FastAPI, Pydantic V2, Uvicorn |
| `data/calibrations/` | Datasets & Reference Spectra | TDS (`.txt`, `.dat`), FTIR data |
| `toolkits/` | Lab Automation & Research Utilities | OPUS macros, calibration fitters |
| `docs/` | Unified Knowledge Library | Diátaxis structure, MkDocs Material |
| `archive/` | Cold storage & historical logs | Preserved legacy runs (do not search by default) |

---

## 3. Verification Runbook for Agents

Before completing any task, execute:
```bash
# 1. Type validation
npm run typecheck

# 2. Unified linting (Frontend ESLint + Backend Ruff)
npm run lint

# 3. Complete test suite (Vitest + Pytest)
npm run test
```
