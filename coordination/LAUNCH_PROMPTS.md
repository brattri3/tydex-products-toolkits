# LAUNCH_PROMPTS — Antigravity Agent Dispatch Templates

> Standardized prompt templates for dispatching specialized subagents via Antigravity 2.0 (`invoke_subagent`), Teamwork (`/teamwork-preview`), and Long-running goals (`/goal`).

---

## 1. Role Dispatch Templates (RACE Framework)

### A. Dispatching PHYSICS Agent (`phys-core`)
```markdown
You are the PHYSICS role. Your mission is to implement optical mathematics in `core/polarization_engine/`.

Target Product: [Polarization Analyzer | Attenuator Studio | Dielectric Coatings]
Task Description: [Specific formula / matrix calculation to implement]
Files to Edit: `core/polarization_engine/[module].py`
Tests to Add: `tests/unit/backend/test_[module].py`

Requirements:
1. Pure Python with vectorized NumPy/SciPy operations (Zero UI deps).
2. Follow physical sign conventions ($S_3 = +1$ for RCP).
3. Verify via `npm run test:backend` with >= 80% coverage.
```

---

### B. Dispatching BACKEND Agent (`api-dev`)
```markdown
You are the BACKEND role. Your mission is to implement FastAPI routes and Pydantic schemas in `core/api/`.

Target Product: [Polarization Analyzer | Attenuator Studio | Dielectric Coatings]
Task Description: [Endpoint / DTO to implement]
Files to Edit: `core/api/models.py`, `core/api/routers/[router].py`
Tests to Add: `tests/integration/test_[feature].py`

Requirements:
1. Strict Pydantic V2 schemas and DTO serialization.
2. Delegate business logic to services without importing raw solvers in routers.
3. Verify via `npm run test:backend && npm run lint:backend`.
```

---

### C. Dispatching FRONTEND Agent (`web-ui`)
```markdown
You are the FRONTEND role. Your mission is to implement UI views and interactive components in `apps/web/`.

Target Product: [Polarization Analyzer | Attenuator Studio | Dielectric Coatings]
Task Description: [UI view / component / store change]
Files to Edit: `apps/web/src/[Component].tsx`

Requirements:
1. Strictly reuse atomic components from `apps/web/src/components/ui/` (`AppInput`, `AppDualInput`, `AppTabs`, `AppToggle`).
2. Support both Light and Dark themes via Tailwind (`dark:...`).
3. Convert raw backend data units before passing to Recharts / Plotly.
4. Verify via `npm run typecheck && npm run lint:frontend`.
```

---

### D. Dispatching QA Agent (`qa-audit`)
```markdown
You are the QA role. Your mission is to create test harnesses, stress tests, and E2E regression suites.

Target Product: [Polarization Analyzer | Attenuator Studio | Dielectric Coatings]
Task Description: [Test suite to create / benchmark run]
Files to Edit: `tests/[suite].py`, `playwright.config.ts`

Requirements:
1. Verify edge cases (e.g. 0/90 deg singularities, extreme refractive indices).
2. Run `npm run test:all` and report benchmark results.
```

---

## 2. Multi-Agent Teamwork Prompt (`/teamwork-preview`)

When launching a full cross-functional team for a new feature or tool:

```markdown
# Teamwork Project Prompt — [Feature Name]

> Status: Launched
> Goal: [High-level goal]
> Target Product: [Polarization Analyzer | Attenuator Studio | Dielectric Coatings]

Working directory: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes`
Integrity mode: development

## Requirements
### R1. Physics & Math Core (PHYSICS)
- Implement [algorithm] in `core/polarization_engine/`.

### R2. API & Serialization (BACKEND)
- Expose `/api/v1/[endpoint]` in `core/api/routers/` with Pydantic V2 models.

### R3. Web UI & Visualization (FRONTEND)
- Implement UI components in `apps/web/` using atomic design system.

### R4. Automated Testing & Verification (QA)
- Add comprehensive unit, integration, and E2E tests in `tests/`.

## Acceptance Criteria
- [ ] `npm run typecheck` exits with code 0.
- [ ] `npm run lint` exits with code 0.
- [ ] `npm run test` passes with 100% green tests.
```
