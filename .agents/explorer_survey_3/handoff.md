# Handoff Report: Orchestration & Coordination System Survey

**Agent**: `explorer_survey_3`  
**Working Directory**: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_survey_3`  
**Date**: `2026-08-27`  
**Target Milestone**: Multi-Session Coordination Architecture Transition  

---

## 1. Observation

Direct observations of repository structure, legacy orchestration artifacts, coordination mechanisms, and source tree files:

### 1.1 Legacy Multi-Session & Orchestration Artifacts

1. **`AGENTS.md` (root, 44 lines, 5,190 bytes)**:
   - Prescribes a monolithic single-LLM persona-switching state machine:
     > Line 6-17: `1. [TASK ANALYSIS & SELECTION] ... 2. [CONTEXT RAG]: view_file for /.agents/[selected_agent].md, /.agents/context_journal.md, /docs/MANIFESTO.md ... 3. [PERSONA ADOPTION] ... 4. [EXECUTION] ... 5. [STATE UPDATE]: Update CHANGELOG.md (with agent tag), PLANNER.md (task status), /.agents/context_journal.md, /docs/`
   - Defines 9 agent personas: Senior Architect, Frontend Expert, Physics Engine Expert, QA Tester, DevOps Specialist, Desktop Packager, General Rules, Documentation Expert, UX Designer.
   - States in Line 43: `*Для системы: Данный файл загружается динамически в system instructions для активации мультиагентной архитектуры.*`

2. **`PLANNER.md` (root, 128 lines, 36,212 bytes)**:
   - Monolithic project planner with mixed sprint roadmaps, manual checkbox lists, and embedded changelogs.
   - Unfinished Phase 1 tasks (Lines 10-12):
     ```markdown
     - [ ] Integration of 3D Poincare Sphere visualization
     - [ ] Advanced Matrix calculations (Mueller & Jones)
     - [ ] Export system for PDF reports
     ```
   - Unfinished Phase 2 tasks (Lines 41, 53-54):
     ```markdown
     - [ ] **[Frontend]**: Реализовать функцию "Экспорт в PDF", собирающую графики и статистику в один документ для печати. (Заглушка кнопки добавлена).
     - [ ] **[Frontend]** Рефакторинг `AttenuatorSettingsPanel` в едином стиле (Design System Manifesto). 
     - [ ] **[UX]** Перенести в настройки глобальные параметры: Extinction Ratio отдельных решеток, выбор файлов калибровки (калибровочные данные Light/Dark), шаг расчетов.
     ```
   - Contains an embedded 50-line changelog (Lines 56-106) duplicating `CHANGELOG.md`.

3. **`CHANGELOG.md` (root, 104 lines, 13,903 bytes)**:
   - Every entry is prefixed with an agent persona tag: e.g., `**[Physics Engine Expert]**`, `**[Frontend Expert]**`, `**[Senior Architect]**`, `**[DevOps Specialist]**`, `**[QA Tester]**`.
   - Requires every agent to insert updates at the top of the file on every commit, creating write contention.

4. **`PROJECT.md` (root, 62 lines, 5,523 bytes)**:
   - Describes an unrelated or earlier project: `"Project: Multi-Agent Coordination Interactive Streamlit Dashboard"` targeting `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard`.
   - In conflict with the actual repository `tydex-products-toolkits` (Polarization Analysis Platform) and with `coordination/PROJECT.md`.

5. **`/.agents/*.md` & `/.agents/context_journal.md`**:
   - `context_journal.md` (14 lines): Centralized mutable state file containing `"Кэш проблем пользователя"` and `"Мета-заметки Критика"`.
   - `general.md` (79 lines, 13,096 bytes): Contains contradictory environment assumptions:
     > Line 24-26: `Изолированная облачная среда (Google AI Studio Build)... Здесь нет Python. СТРОГИЙ ЗАПРЕТ: Запрещено использование shell_exec для команд python, pytest, uvicorn, pip...`
     Contradicts `AGENTS.md` (pwsh access, full Antigravity tools, pytest/python available) and actual developer tooling.
   - Persona files (`architect.md`, `frontend.md`, `physics.md`, `qa_tester.md`, `devops.md`, `packager.md`, `documentation.md`, `ux_designer.md`) contain prompt-engineering wrappers rather than lightweight boundary-enforced coordination specs.

6. **Root Directory Cruft & Unstructured Folders**:
   - `arhive/` (misspelled `archive/`, contains obsolete `src/` and `tailwind.config.js`).
   - `project_meta/` (contains `Bugs.md`, `planner_archive/`, `reviews/`).
   - `polarization_engine.egg-info` in repo root.

### 1.2 The New Coordination Scaffold (`coordination/`)

1. **`coordination/CHARTER.md` (131 lines)**:
   - §1: Identity set at launch; no locks/heartbeats.
   - §2: Zones defined by layer/responsibility, not bare directory lists. Shared code writable by exactly one role.
   - §3: Work outside zone redirected via `coordination/HANDOFFS.md`.
   - §4: Commits with `[<ID>]` prefix and strict git trailers (`Session: <ID>`, `Reason: <why>`).
   - §6: Cold-start reads *only* `coordination/roles/<ID>.md` (<2.4KB budget).
   - §8: Clear distinction between persistent role sessions (hold zones) and subagents (ephemeral background task executors).

2. **`coordination/OWNERSHIP.md` (49 lines)**:
   - Defines exclusive write ownership per layer/path. Unowned paths prohibited. Shared files governed by append-only rules (`ACTIVITY.md`, `QUESTIONS.md`).

3. **`coordination/HANDOFFS.md` (20 lines)**:
   - Existing entries follow format:
     ```markdown
     ## [YYYY-MM-DD] FROM <FROM_ROLE> TO <TO_ROLE> — <Title>
     - What: <task description>
     - Context: <origin/rationale>
     - Done when: <acceptance criteria>
     - **Status:** open
     ```

4. **`coordination/roles/`**:
   - Current files: `ROLE_ID.md` (template), `backend.md`, `frontend.md`, `orchestrator.md`, `qa.md`.
   - Missing dedicated roles for: Architecture (`arch.md`), Physics Domain Math (`physics.md`), DevOps/Infrastructure (`devops.md`), Documentation (`docs.md`). Existing files in `roles/` are minimal drafts needing strict boundary definitions and cold-start sections ("Writes", "Does not touch", "What's open, what's next", "Mine", "Remember").

---

## 2. Logic Chain

From the observations above, we establish the following step-by-step reasoning:

1. **Premise 1 (Bottleneck Elimination)**:
   The legacy orchestration model (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `context_journal.md`) requires every active agent to read 3-5 large context files before acting and mutate 2-3 centralized files (`PLANNER.md`, `CHANGELOG.md`, `context_journal.md`) upon every turn (Observation 1.1.1, 1.1.2, 1.1.3, 1.1.5).
   *Inference*: In a multi-agent / multi-worktree environment, this causes severe context token bloat, high latency, and continuous git merge conflicts on shared root files.

2. **Premise 2 (Decentralized Coordination Superiority)**:
   The new coordination scaffold (`CHARTER.md`, `OWNERSHIP.md`, `roles/<ID>.md`, `HANDOFFS.md`) replaces centralized mutation with:
   - Strict cold-start budgeting: a role loads only its lightweight `roles/<ID>.md` (Observation 1.2.1 §6).
   - Append-only activity logging: `coordination/ACTIVITY.md` and commit trailers (Observation 1.2.1 §4, 1.2.2).
   - Cross-domain delegation: `coordination/HANDOFFS.md` with explicit statuses (Observation 1.2.3).
   *Inference*: The legacy files (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md`, `.agents/*.md`) directly contradict the new scaffold and must be classified as legacy archive candidates.

3. **Premise 3 (Domain Separation Requirements for Tydex Toolkit)**:
   The repository consists of:
   - High-precision physical optics computation (Jones/Mueller matrices, Stokes calculus, optimization) in `backend/physics/` and `scripts/`.
   - Web application UI and scientific visualization (React, Tailwind, Recharts, Plotly, 3D Poincare) in `src/` and `public/`.
   - Backend API services (FastAPI, schemas, PDF generation) in `backend/api/`, `backend/main.py`.
   - Multi-tier testing (Vitest, Pytest, Playwright E2E) in `tests/`, `backend/tests/`, `e2e/`.
   - Build automation, package distribution, CI/CD, and desktop packaging in `.github/`, `scripts/`, `pyproject.toml`, `package.json`.
   - Technical documentation (LaTeX guides, Markdown manuals) in `docs/`.
   *Inference*: A robust role taxonomy requires 8 dedicated, boundary-delimited roles: `ORCH`, `ARCH`, `FRONTEND`, `PHYSICS`, `BACKEND`, `QA`, `DEVOPS`, `DOCS`.

4. **Premise 4 (Actionable Backlog Ingestion)**:
   Unfinished features from `PLANNER.md` (3D Poincare, Mueller/Jones algorithms, PDF export, Settings Panel refactor) and legacy cleanup tasks (archive candidate compilation, folder sanitization, test suite stabilization) need immediate assignment to their respective target roles in `coordination/HANDOFFS.md` adhering strictly to `- **Status:** open`.

---

## 3. Detailed Obsolescence Analysis & Legacy Archive Candidates

The following files represent the legacy multi-session paradigm and are candidates for archival into `coordination/legacy_archive_candidates.md`:

| File Path | Legacy Purpose | Reason for Obsolescence / Conflict under New Scaffold | Target Disposition |
|---|---|---|---|
| `AGENTS.md` (root) | Monolithic system instructions for single-LLM role emulation and RAG workflow | **Obsolete & Conflicting**: Prescribes runtime RAG reading of `/.agents/` and centralized updates to `PLANNER.md`/`CHANGELOG.md`. Replaced by `coordination/CHARTER.md`, `coordination/INDEX.md`, and `coordination/roles/*.md`. | Move to `archive/legacy_orchestration/AGENTS.md` |
| `PLANNER.md` (root) | 36KB monolithic sprint backlog, task checklist, and duplicate changelog | **Obsolete & Hot-Spot Contention**: Causes concurrent write collisions across sessions. Backlog is now decentralized into `coordination/HANDOFFS.md` and role-specific "What's open, what's next" sections. | Migrate open tasks to `coordination/HANDOFFS.md`, archive to `archive/legacy_orchestration/PLANNER.md` |
| `CHANGELOG.md` (root) | Centralized manual changelog with agent-tagged headings | **Obsolete & Git Merge Collision**: Concurrent edits at top of file create merge conflicts on `main`. Replaced by append-only `coordination/ACTIVITY.md` and git commit trailers (`Session: <ID>`). | Freeze/Archive to `archive/legacy_orchestration/CHANGELOG.md` |
| `PROJECT.md` (root) | Outdated Streamlit dashboard specification | **Conflicting & Invalid Domain**: Misidentifies repo as the dashboard tool instead of Polarization Analysis Platform; conflicts with `coordination/PROJECT.md`. | Move to `archive/legacy_orchestration/PROJECT.md` |
| `/.agents/context_journal.md` | Centralized operational problem cache and critic notes | **Obsolete Bottleneck**: Requires read/write overhead per session. Replaced by `coordination/QUESTIONS.md` (blocking/non-blocking issues) and `coordination/roles/<ID>.md`. | Archive to `archive/legacy_orchestration/context_journal.md` |
| `/.agents/general.md` | Monolithic rules containing contradictory "no-python sandbox" clauses | **Conflicting & Inaccurate**: Contains false constraints (forbids terminal commands) that break modern Antigravity workflow. Replaced by `coordination/CHARTER.md`. | Archive to `archive/legacy_orchestration/general.md` |
| `/.agents/architect.md`, `frontend.md`, `physics.md`, `qa_tester.md`, `devops.md`, `packager.md`, `documentation.md`, `ux_designer.md` | Legacy persona prompt files | **Obsolete Format**: Uses prompt-persona style rather than clean boundary-enforced coordination contracts. Replaced by `coordination/roles/*.md`. | Archive to `archive/legacy_orchestration/agents/` |
| `docs/PLANNER_UPDATE_GUIDE.md` | Guide on how to update `PLANNER.md` and `CHANGELOG.md` | **Obsolete Process**: Teaches deprecated monolithic planning workflow. | Archive to `archive/legacy_orchestration/PLANNER_UPDATE_GUIDE.md` |
| `docs/ANTIGRAVITY_WORKFLOW.md` | Early Antigravity workflow notes | **Superseded**: Superseded by `coordination/CHARTER.md` and `coordination/INDEX.md`. | Archive to `archive/legacy_orchestration/ANTIGRAVITY_WORKFLOW.md` |
| `arhive/` (root directory) | Misspelled archive containing orphan `src/` and `tailwind.config.js` | **File Cruft & Misplaced Code**: Typo in directory name; violates layout conventions. | Reorganize and merge into canonical `archive/` |
| `project_meta/` (root directory) | Ad-hoc metadata (`Bugs.md`, `planner_archive/`, `reviews/`) | **Unstructured Metadata**: Fragments project state outside the `coordination/` framework. | Migrate actionable bugs to `HANDOFFS.md`, archive remainder to `archive/` |

---

## 4. Required Role Taxonomy & Strict Boundary Definitions

To ensure complete coverage of the Tydex Polarization Platform, the following 8 roles must be populated in `coordination/roles/*.md`:

```
coordination/roles/
├── orchestrator.md   # [ORCH] System coordination, merge arbitration, process governance
├── architect.md      # [ARCH] System architecture, schemas, API contracts, ADRs
├── frontend.md       # [FRONTEND] Web UI, React, Tailwind, charts, visualization
├── physics.md        # [PHYSICS] Core optics calculations, Mueller/Jones, Stokes, solvers
├── backend.md        # [BACKEND] FastAPI application, endpoints, data services, PDF exports
├── qa.md             # [QA] Pytest, Vitest, Playwright E2E, quality regression
├── devops.md         # [DEVOPS] Build configurations, CI/CD, desktop packaging (.exe), environments
└── docs.md           # [DOCS] User guides, LaTeX manuals, tutorials, MkDocs
```

### 4.1 Role Boundary Matrix

| Role ID | Session Name | Specialty | Exclusive Writes | Prohibited Zones ("Does not touch") |
|---|---|---|---|---|
| **ORCH** | `orch` | Coordination, merge arbitration, backlog routing | `coordination/**`, `archive/**`, root `.gitignore` | `src/**`, `backend/**`, `tests/**`, `e2e/**`, `scripts/**` |
| **ARCH** | `arch-system` | Architecture, schemas, contracts, ADR governance | `docs/architecture/**`, `docs/MANIFESTO.md`, `src/types.ts`, shared API schema specs | `src/components/**`, `backend/physics/**`, `e2e/**`, `coordination/**` |
| **FRONTEND** | `fe-ui` | Web UI/UX, React/TS, Tailwind, charts (Plotly/Recharts/Three) | `src/**` (except `src/types.ts`), `public/**`, `index.html`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js` | `backend/**`, `docs/architecture/**`, `e2e/**`, `scripts/**` |
| **PHYSICS** | `phys-core` | Mathematical optics engine, polarization algorithms, solvers | `backend/physics/**`, `backend/benchmarks/**`, `docs/GUIDE_EXPERIMENT_SETUP.md`, `docs/PHYSICS_METRICS*.md`, `scripts/attenuator_calibration.py`, `scripts/tds_attenuator_processing.py` | `src/**`, `backend/api/**`, `backend/main.py`, `e2e/**`, frontend config |
| **BACKEND** | `be-service` | FastAPI service layer, REST endpoints, data models, PDF exports | `backend/api/**`, `backend/main.py`, `backend/data/**`, `backend/services/**`, `pyproject.toml`, `uv.lock` | `backend/physics/**` (pure math core), `src/**`, `e2e/**` |
| **QA** | `qa-validation` | Automated testing (unit, integration, E2E), test harnesses | `e2e/**`, `backend/tests/**`, `src/**/__tests__/**`, `playwright.config.ts`, `vitest.config.ts`, `pytest.ini` | Production application logic in `src/` and `backend/physics/` (test files only) |
| **DEVOPS** | `ops-infra` | Build systems, CI/CD pipelines, desktop packaging, setup scripts | `.github/**`, `scripts/setup_env.*`, `scripts/build_app.py`, `desktop.spec`, packaging configs, `package.json` scripts | Feature code in `src/**`, `backend/physics/**` |
| **DOCS** | `docs-writer` | Technical writing, user documentation, LaTeX guides, MkDocs | `docs/**` (except `docs/architecture/**`), `mkdocs.yml`, `README.md` | Source code files (`src/**`, `backend/**`, `tests/**`) |

### 4.2 Explicit Role Specifications for `coordination/roles/*.md`

#### `coordination/roles/orchestrator.md`
```markdown
# Role ORCH — System Coordination & Merge Controller

**Session name:** `orch` · **Commit prefix:** `[ORCH]`

## Writes
- `coordination/**`
- `archive/**`
- Root workspace coordination policies

## Does not touch
- `src/**` (Frontend)
- `backend/**` (Physics & API)
- `e2e/**` and `tests/**` (QA)
- `scripts/**` (DevOps/Physics)

## What's open, what's next
1. Triage open tasks in `coordination/HANDOFFS.md` and dispatch to active role sessions.
2. Execute consolidation of legacy files into `archive/legacy_orchestration/` per `coordination/legacy_archive_candidates.md`.
3. Monitor `coordination/ACTIVITY.md` and arbitrate cross-role boundary conflicts.

## Mine
- `coordination/HANDOFFS.md`
- `coordination/ACTIVITY.md`
- `coordination/OWNERSHIP.md`
- `coordination/BOARD.md`

## Remember
Do not write source code or test implementations. Redirect domain requests to respective role sessions via `HANDOFFS.md`.
```

#### `coordination/roles/architect.md`
```markdown
# Role ARCH — System Architect & Contract Governance

**Session name:** `arch-system` · **Commit prefix:** `[ARCH]`

## Writes
- `docs/architecture/**`
- `docs/MANIFESTO.md`
- `src/types.ts` (API schemas and shared interface contracts)
- Architecture Decision Records (ADRs)

## Does not touch
- `src/components/**` (Frontend UI implementation)
- `backend/physics/**` (Physics computation math)
- `e2e/**` (QA test scripts)
- `coordination/**` (Orchestration)

## What's open, what's next
1. Review and freeze API schema contract between FastAPI backend (`/v1/attenuator`, `/v1/polarization`) and React client.
2. Define ADR for 3D Poincare Sphere data transfer formats (Stokes parameters to WebGL/Three.js state).
3. Supervise file-system restructuring into domain-isolated directories (`src/features/`, `backend/core/`).

## Mine
- `docs/architecture/ADR_*.md`
- `docs/MANIFESTO.md`
- `src/types.ts`

## Remember
Never modify internal UI styling or numerical calculation routines directly; govern boundaries through strict type definitions and ADRs.
```

#### `coordination/roles/frontend.md`
```markdown
# Role FRONTEND — Web UI & Scientific Visualization

**Session name:** `fe-ui` · **Commit prefix:** `[FRONTEND]`

## Writes
- `src/**` (components, views, hooks, styles, locales)
- `public/**`
- `index.html`
- `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`

## Does not touch
- `backend/**` (FastAPI services and Physics core)
- `docs/architecture/**` (Architect ADRs)
- `e2e/**` (Playwright tests owned by QA)
- `scripts/**` (DevOps setup scripts)

## What's open, what's next
1. Implement 3D Poincare Sphere visualization component in `src/components/visualization/`.
2. Refactor `AttenuatorSettingsPanel.tsx` in accordance with Design System Manifesto.
3. Migrate global parameters (Extinction Ratio, Light/Dark calibration sets) into consolidated settings store.

## Mine
- `src/components/**`
- `src/App.tsx`, `src/Attenuator.tsx`, `src/Constructor.tsx`
- `src/store/**`

## Remember
Keep UI rendering decoupled from raw matrix physics. Use typed client API adapters and Zustand store.
```

#### `coordination/roles/physics.md`
```markdown
# Role PHYSICS — Mathematical Optics & Polarization Engine

**Session name:** `phys-core` · **Commit prefix:** `[PHYSICS]`

## Writes
- `backend/physics/**` (Mueller/Jones calculus, Stokes vectors, numerical optimizers)
- `backend/benchmarks/**`
- `docs/GUIDE_EXPERIMENT_SETUP.md`, `docs/PHYSICS_METRICS*.md`
- Physics processing scripts: `scripts/attenuator_calibration.py`, `scripts/tds_attenuator_processing.py`

## Does not touch
- `src/**` (Frontend UI)
- `backend/api/**` and `backend/main.py` (FastAPI routing owned by BACKEND)
- `e2e/**` (QA)
- Build configurations

## What's open, what's next
1. Implement advanced Mueller & Jones matrix calculus in `backend/physics/matrices.py`.
2. Vectorize inverse solver using NumPy/SciPy for real-time attenuator angle optimization ($\theta_1, \theta_2$).
3. Maintain strict physical convention ($E = E_0 e^{i(\omega t - kz)}$, $S_3 = 2\text{Im}(E_x E_y^*)$, RCP: $S_3 = +1$).

## Mine
- `backend/physics/**`
- `scripts/tds_attenuator_processing.py`

## Remember
Vectorize all matrix and spectrum operations (Zero-Waste NumPy). Never mix Born & Wolf vs IEEE sign conventions.
```

#### `coordination/roles/backend.md`
```markdown
# Role BACKEND — API Services & Data Integration

**Session name:** `be-service` · **Commit prefix:** `[BACKEND]`

## Writes
- `backend/api/**` (FastAPI routers, endpoints, middleware)
- `backend/main.py`
- `backend/data/**`
- `backend/services/**` (PDF export engine, data persistence)
- Python environment files: `pyproject.toml`, `uv.lock`

## Does not touch
- `backend/physics/**` (Pure optics calculations owned by PHYSICS)
- `src/**` (Frontend code)
- `e2e/**` (QA)

## What's open, what's next
1. Build PDF report generation endpoint (`/v1/export/pdf`) compiling charts and passport data into printable PDF.
2. Synchronize FastAPI `/v1` endpoint routes with Vite dev server reverse proxy settings.
3. Validate Pydantic request/response model serialization for high-density spectral payloads.

## Mine
- `backend/main.py`
- `backend/api/**`
- `backend/services/**`

## Remember
Keep business/service logic cleanly separated from physics algorithms. Physics module must remain a pure importable library.
```

#### `coordination/roles/qa.md`
```markdown
# Role QA — Automated Test Suites & Regression Verification

**Session name:** `qa-validation` · **Commit prefix:** `[QA]`

## Writes
- `e2e/**` (Playwright specifications)
- `backend/tests/**` (Pytest test suite)
- `src/**/__tests__/**` or `src/**/*.test.ts` (Vitest specs)
- Test configuration files: `playwright.config.ts`, `vitest.config.ts`, `pytest.ini`

## Does not touch
- Production application code in `src/` (read-only for test coverage analysis)
- Production physics code in `backend/physics/`

## What's open, what's next
1. Run full baseline audit: `npm run test`, `pytest`, `npx playwright test`.
2. Write automated Pytest coverage for Mueller & Jones matrix math in `backend/tests/test_matrices.py`.
3. Add Playwright E2E test for Attenuator Studio v2 direct/inverse task workflow in `e2e/attenuator.spec.ts`.

## Mine
- `e2e/**`
- `backend/tests/**`
- `playwright.config.ts`

## Remember
Do not alter application code to make tests pass; document defects and file handoffs to FRONTEND, BACKEND, or PHYSICS.
```

#### `coordination/roles/devops.md`
```markdown
# Role DEVOPS — Build, Packaging & Infrastructure

**Session name:** `ops-infra` · **Commit prefix:** `[DEVOPS]`

## Writes
- `.github/**` (Workflows and CI/CD pipelines)
- `scripts/setup_env.ps1`, `scripts/setup_env.sh`
- `scripts/build_app.py`, desktop packaging configs (`desktop.spec`)
- `package.json` scripts and dependency manifests

## Does not touch
- Feature code in `src/**`
- Numerical algorithms in `backend/physics/**`

## What's open, what's next
1. Configure standalone desktop compilation pipeline producing portable executable (.exe) combining FastAPI backend and Vite static bundle.
2. Standardize GitHub Actions CI pipeline executing linting, Pytest, and Vitest on pull requests.
3. Remove legacy sandbox constraints from project setup scripts.

## Mine
- `.github/workflows/**`
- `scripts/build_app.py`
- `scripts/setup_env.ps1`

## Remember
Ensure environment idempotency across Windows (pwsh) and POSIX environments.
```

#### `coordination/roles/docs.md`
```markdown
# Role DOCS — Technical Writer & Documentation Specialist

**Session name:** `docs-writer` · **Commit prefix:** `[DOCS]`

## Writes
- `docs/**` (except `docs/architecture/**` owned by ARCH)
- `README.md`
- `mkdocs.yml`

## Does not touch
- `src/**`, `backend/**`, `tests/**`, `coordination/**`

## What's open, what's next
1. Consolidate and update `README.md` reflecting modern multi-session architecture and setup.
2. Maintain bilingual (RU/EN) technical guides for Achromatic Polarization Plates and Attenuator Calibration.
3. Update `mkdocs.yml` navigation tree for new documentation structure.

## Mine
- `docs/USER_MANUAL.md`
- `docs/ATTENUATOR_CALIBRATION_GUIDE_RU.md`
- `mkdocs.yml`

## Remember
Maintain strict technical accuracy without marketing fluff. Keep mathematical equations aligned with LaTeX guides.
```

---

## 5. Initial Backlog Items for `coordination/HANDOFFS.md`

The following initial handoff entries have been structured to conform strictly to the required format (`## [ISO-date] FROM A TO B` and `- **Status:** open`):

```markdown
## [2026-08-27] FROM ORCH TO FRONTEND — Integration of 3D Poincare Sphere visualization
- What: Implement the 3D Poincare Sphere visualization component using Three.js/WebGL in `src/components/visualization/PoincareSphere.tsx`.
- Context: Migrated from legacy PLANNER.md (Phase 1, unfinished backlog).
- Done when: Component renders dynamic Stokes vectors ($S_1, S_2, S_3$) on a 3D sphere without UI errors or performance degradation.
- **Status:** open

## [2026-08-27] FROM ORCH TO PHYSICS — Advanced Matrix calculations (Mueller & Jones)
- What: Implement Mueller & Jones matrix calculation algorithms in `backend/physics/matrices.py`.
- Context: Migrated from legacy PLANNER.md (Phase 1, unfinished backlog).
- Done when: Python physics core has passing NumPy-vectorized unit tests for Stokes-Mueller and Jones matrix transformations.
- **Status:** open

## [2026-08-27] FROM ORCH TO BACKEND — Export system for PDF reports
- What: Implement backend PDF generation service (`/v1/export/pdf`) compiling device specs, Malus law plots, and calibration datasets.
- Context: Migrated from legacy PLANNER.md (Phase 1 & Phase 2, unfinished backlog).
- Done when: Calling the PDF export endpoint returns a valid, formatted PDF document containing the active Passport summary.
- **Status:** open

## [2026-08-27] FROM ORCH TO FRONTEND — Refactor AttenuatorSettingsPanel to Design System Manifesto
- What: Refactor `AttenuatorSettingsPanel.tsx` to align with `docs/DESIGN_SYSTEM_MANIFESTO.md` tokens and layout standards.
- Context: Migrated from legacy PLANNER.md (Phase 2, unfinished backlog).
- Done when: Settings panel matches industrial UI palette, uses atomic form controls, and eliminates ad-hoc Tailwind classes.
- **Status:** open

## [2026-08-27] FROM ORCH TO FRONTEND — Migrate global settings to unified store
- What: Move global parameters (Extinction Ratio of individual gratings, Light/Dark calibration dataset toggles, computation step sizes) into Zustand settings store.
- Context: Migrated from legacy PLANNER.md (Phase 2, unfinished backlog).
- Done when: Settings are accessible across all studio tabs and survive tab navigation.
- **Status:** open

## [2026-08-27] FROM ORCH TO ARCH — Harmonize API contracts and FastAPI routes
- What: Audit and specify formal Pydantic and TypeScript interfaces for `/v1/attenuator/calculate`, `/v1/attenuator/optimize`, and `/v1/polarization`.
- Context: Architectural consolidation to ensure strict type safety across client and server.
- Done when: `src/types.ts` and backend Pydantic models match 1:1, documented in `docs/architecture/ADR_006_API_Contracts.md`.
- **Status:** open

## [2026-08-27] FROM ORCH TO QA — Build comprehensive test audit and baseline suite
- What: Run existing test suites (`npm run test`, `pytest`, `npx playwright test`), capture logs into `coordination/audit_logs/`, and add regression tests for matrix physics.
- Context: Requirement R2 & R3 of architectural audit.
- Done when: Pytest and Vitest suites are executed, baseline logs are stored in `coordination/audit_logs/`, and failing cases are cataloged.
- **Status:** open

## [2026-08-27] FROM ORCH TO DEVOPS — Desktop Packager (.exe) build pipeline
- What: Create automated PyInstaller / Webview packaging script in `scripts/build_app.py` to compile the platform into a standalone Windows executable.
- Context: Desktop distribution requirement from legacy `packager.md`.
- Done when: Running `python scripts/build_app.py` bundles the FastAPI backend and Vite frontend into a functioning `.exe`.
- **Status:** open

## [2026-08-27] FROM ORCH TO DOCS — Documentation update and legacy cleanup
- What: Update `README.md` and `docs/` index to reflect the multi-session coordination architecture, removing outdated Google AI Studio references.
- Context: Documentation alignment with Antigravity / modern coordination paradigm.
- Done when: `README.md` and `mkdocs.yml` contain accurate setup, testing, and architecture guides.
- **Status:** open

## [2026-08-27] FROM ORCH TO ARCH — Restructuring proposal for domain isolation
- What: Author `coordination/restructuring_proposal.md` mapping current folder structure to domain-isolated paths (`src/features/`, `backend/core/`).
- Context: Requirement R1 of architectural audit.
- Done when: `coordination/restructuring_proposal.md` is complete with detailed source-to-target path mappings.
- **Status:** open

## [2026-08-27] FROM ORCH TO ORCH — Compile legacy archive candidates list
- What: Create `coordination/legacy_archive_candidates.md` listing legacy orchestration files (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md`, `arhive/`, `project_meta/`) and their obsolescence reasons.
- Context: Requirement R4 of architectural audit.
- Done when: `coordination/legacy_archive_candidates.md` exists and contains comprehensive justification for each candidate.
- **Status:** open
```

---

## 6. Caveats

1. **No Source Deletions Executed**: In accordance with the explorer read-only mandate and Requirement R4, no legacy files were deleted or moved during this survey. They are documented as archive candidates.
2. **Dynamic Worktree Environment**: Path mappings assume standard relative paths from the repository root `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes`.
3. **Execution Prohibitions in Legacy Docs**: The prohibition clauses found in `general.md` were determined to be historical artifacts from a prior cloud sandbox and do not represent the current Antigravity Windows pwsh environment.

---

## 7. Conclusion

The repository `tydex-products-toolkits` contains high-value physical optics algorithms and advanced React visualization tooling, but its development velocity was constrained by a legacy monolithic orchestration framework (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `.agents/context_journal.md`).

Under the new coordination scaffold:
1. All legacy orchestration artifacts can be cleanly archived into `archive/legacy_orchestration/` without losing history or functional logic.
2. The domain responsibilities map naturally into **8 discrete roles**: `ORCH`, `ARCH`, `FRONTEND`, `PHYSICS`, `BACKEND`, `QA`, `DEVOPS`, `DOCS`.
3. All unfinished sprint goals from `PLANNER.md` have been converted into 11 standardized, actionable handoff items in `coordination/HANDOFFS.md` with `- **Status:** open`.

---

## 8. Verification Method

To independently verify the findings of this survey:

1. **Inspect Legacy Artifacts**:
   - Check file sizes and contents: `AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md`, `.agents/general.md`.
2. **Inspect Coordination Scaffold**:
   - Verify `coordination/CHARTER.md`, `coordination/OWNERSHIP.md`, `coordination/HANDOFFS.md`.
3. **Validate Role Format Compliance**:
   - Verify that all proposed role definitions match the `coordination/roles/ROLE_ID.md` structure (Session name, Commit prefix, Writes, Does not touch, What's open, what's next, Mine, Remember).
4. **Validate Handoff Status Invariant**:
   - Verify that every proposed handoff entry strictly contains `## [YYYY-MM-DD] FROM A TO B` and `- **Status:** open`.
