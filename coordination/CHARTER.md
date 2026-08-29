# Antigravity Multi-Agent Charter — Tydex Products Toolkits

> Universal operating rules, domain invariants, and coordination protocols for AI agents (Antigravity 2.0, IDE, Subagents) and human architects working on the `tydex-products-toolkits` platform.

---

## 1. Core Operating Invariants

1. **Strict Separation of Concerns (Domain Isolation)**:
   - **Never mix UI and Physics math in a single task, commit, or prompt.**
   - Physics changes must be verified via `pytest` before backend serialization is added.
   - Frontend UI is modified only after API DTO contracts are green.

2. **Test-Driven Physics (TDD)**:
   - All optical calculations (Jones matrices, Mueller calculus, Stokes vectors, Attenuator models, optimization objectives) must have explicit `pytest` coverage in `tests/unit/backend/`.
   - Confidence in physics is verified through automated tests, not by visual inspection in the browser.

3. **Design System & Component Integrity**:
   - Do not create custom ad-hoc styled HTML elements where standardized components exist.
   - Always reuse atomic components in `apps/web/src/components/ui/` (`AppInput`, `AppDualInput`, `AppButton`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`).
   - Every interactive component must support 4 states: `default`, `hover`, `active`, `disabled/loading`.
   - Support both Dark and Light themes natively via Tailwind utility classes (`dark:...`).

4. **Multi-Tool Architecture & Feature Slicing**:
   - The platform hosts multiple independent optical products (`Polarization Analyzer`, `Attenuator Studio`, `Dielectric Coating Analyzer`, `Laboratory Toolkits`).
   - Each tool maintains its own API router (`core/api/routers/<tool>.py`), its own state store (`apps/web/src/store/<tool>Store.ts`), and isolated business logic.
   - Cross-product feature work must never introduce circular dependencies between tool-specific domains.

5. **Zero-Warning & Zero-Broken-Build Invariant**:
   - Always run `npm run typecheck` and `npm run lint` before declaring any task complete.
   - Code must pass with 0 type errors and 0 lint warnings.

---

## 2. Agent Identity & Role Boundaries

Each agent session must operate under a specific Role ID with explicit read/write boundaries:

| Role ID | Role Name | Primary Write Zone | Prohibited Write Zone |
|---|---|---|---|
| `ORCH` | Orchestrator / Lead Architect | `coordination/**`, `PROJECT.md`, `llms.txt` | Direct production code without planning |
| `PHYS` | Physics Engine Engineer | `core/polarization_engine/**`, `tests/unit/backend/**` | `apps/web/**`, `core/api/routers/**` |
| `BACK` | Backend & API Engineer | `core/api/**`, `tests/integration/**` | `core/polarization_engine/` algorithms, `apps/web/**` |
| `FRONT` | Frontend UI/UX Engineer | `apps/web/**` | `core/**`, `toolkits/**` |
| `QA` | Test & Quality Engineer | `tests/**`, `playwright.config.ts` | Production math algorithms without tests |
| `LAB` | Lab & Data Scientist | `toolkits/**`, `data/calibrations/**` | `apps/web/**`, `core/api/**` |
| `DOCS` | Technical Writer & Librarian | `docs/**`, `mkdocs.yml` | Production core source code |

---

## 3. Git Worktree & Parallel Execution Protocol

1. **Isolation in Worktrees**:
   - Subagents and parallel teams work in isolated Git Worktrees (`.gemini/antigravity/worktrees/...`).
   - The main workspace remains clean and protected while agents experiment and refactor in parallel branches.

2. **Atomic Commits & Handoffs**:
   - Commit messages must start with the role prefix: `[<ROLE_ID>] short description`.
   - When passing work between roles (e.g. `PHYS` -> `BACK`), record a typed handoff entry in `coordination/HANDOFFS.md`.

---

## 4. Definition of Done (DoD) Verification Runbook

Before closing any task or handing off to another agent, execute the verification runbook:

```bash
# 1. Type validation
npm run typecheck

# 2. Unified linting (Frontend ESLint + Backend Ruff)
npm run lint

# 3. Complete test suite (Vitest + Pytest)
npm run test

# 4. Code graph synchronization
npm run codegraph:sync
```
