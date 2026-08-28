# Independent Review & Adversarial Critic Report: Requirements R1 & R4

**Reviewer:** reviewer_1  
**Target Artifacts:** `coordination/restructuring_proposal.md`, `coordination/legacy_archive_candidates.md`  
**Contract Reference:** `.agents/ORIGINAL_REQUEST.md` (Requirements R1, R4; Acceptance Criteria)  
**Date:** 2026-08-27  
**Verdict:** **APPROVE**

---

## 1. Observation

### Observation 1.1: Verification of `coordination/restructuring_proposal.md` (Requirement R1 & Agent-as-Judge)
- **Path:** `coordination/restructuring_proposal.md`
- **File Metrics:** 423 lines, 31,604 bytes. Non-empty, structurally complete.
- **Content Overview:**
  - **§1 Executive Summary & Problem Statement (lines 11–23):** Identifies 5 critical architectural issues: (1) Frontend/backend math duplication in `src/utils/physicsUtils.ts`, (2) Calibration data coupling in `backend/data/calibrations/`, (3) Script layer heterogeneity in `scripts/`, (4) Documentation and LaTeX compilation noise in `docs/`, (5) Root directory congestion and duplicate configs.
  - **§2 Current Repository State Audit (lines 26–54):** Complete inventory of 16 top-level directories and 30 root files with size, item counts, and domain assessments.
  - **§3 Target Domain Architecture (lines 56–231):** Monorepo structure strictly segregating 8 isolated domains:
    1. **Frontend:** `apps/web/` (React + Vite + Tailwind UI, stores, hooks, components) and `apps/desktop/` (PyInstaller packager).
    2. **Core Physics & API:** `core/polarization_engine/` (pure vectorized Stokes/Jones optics, solvers, analysis) and `core/api/` (FastAPI routing, models, services).
    3. **Laboratory Data:** `data/calibrations/` (experimental spectra: `demo/`, `TGC-W10-001/`) and `data/materials/`.
    4. **Toolkits:** `toolkits/laboratory/opus_macros/`, `toolkits/calibration/`, `toolkits/utils/`.
    5. **QA & Testing:** `tests/unit/backend/`, `tests/unit/frontend/`, `tests/integration/`, `tests/e2e/`, `tests/benchmarks/`.
    6. **Documentation:** `docs/user_guide/`, `docs/architecture/`, `docs/physics/`, `docs/papers/src/`, `docs/papers/compiled/`.
    7. **Orchestration:** `coordination/` (scaffold, roles, handoffs, activity, audit logs).
    8. **Archive:** `archive/legacy_orchestration/`, `archive/project_meta/`, `archive/legacy_prototype/`.
  - **§4 Source-to-Target File Mapping Matrix (lines 235–282):** 41 itemized entries mapping every file/folder with action type (`git mv`, Delete, Retain) and explicit rationale for coupling resolution.
  - **§5 Migration Strategy & Step-by-Step Execution Plan (lines 285–366):** 5-phase atomic migration (Structural moves via `git mv`, Config realignment with Vite workspace and `pyproject.toml` snippets, Import path transformation, QA test suite realignment, Build artifact hygiene).
  - **§6 Import Path Impacts & Detailed Code Adjustments (lines 368–389):** Explicit Python import mapping table (`backend.physics.*` -> `polarization_engine.*`, `backend.api.*` -> `api.*`) and TypeScript path alias mappings (`@/*`).
  - **§7 Independent Verification Methods & Acceptance Criteria (lines 391–423):** PowerShell verification commands and 3 invalidation conditions.

### Observation 1.2: Verification of `coordination/legacy_archive_candidates.md` (Requirement R4)
- **Path:** `coordination/legacy_archive_candidates.md`
- **File Metrics:** 264 lines, 17,047 bytes. Non-empty, structurally complete.
- **Content Overview:**
  - **§1 Safe-Harbor Policy (lines 15–20):** Explicitly establishes non-deletion policy: *"No files are deleted or moved during this audit phase. All legacy candidate files... are cataloged below... Physical migration will be executed in a dedicated refactoring phase by the Orchestrator."*
  - **§2 Structural Paradigm Conflict Analysis (lines 23–36):** Compares legacy single-agent prompt-switching model (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`) against new coordination scaffold (`coordination/`) across 6 dimensions: Execution Model, Context Loading & Token Budget, Task Backlog & Roadmap, Change Tracking, Problem & Question Logging, and Environment Assumptions.
  - **§3 Itemized Catalog of Legacy Archive Candidates (lines 38–173):** Itemizes 23 files and directories across 5 categories:
    1. *Monolithic Root Files:* `AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md`, `ORIGINAL_REQUEST.md` (root).
    2. *Legacy `.agents/` Metadata:* `context_journal.md`, `general.md`, 8 persona prompts (`architect.md`, `frontend.md`, `physics.md`, `qa_tester.md`, `devops.md`, `packager.md`, `documentation.md`, `ux_designer.md`).
    3. *Outdated Documentation Guides:* `docs/PLANNER_UPDATE_GUIDE.md`, `docs/ANTIGRAVITY_WORKFLOW.md`.
    4. *Dead Prototype Code & Metadata:* `arhive/`, `project_meta/`.
    5. *Duplicate Configs & Artifacts:* `vite.config.js`, `vite.config.d.ts`, `.eslintrc.json`, `polarization_engine.egg-info/`, LaTeX compilation artifacts (`.aux`, `.log`, `.out`, `.toc`).
    - Every candidate includes: Size/Lines, Historical Purpose, Obsolescence Rationale, Replacement Mechanism, and Proposed Destination.
  - **§4 Data Extraction & Migration Checklist (lines 175–186):** Verifies that all open tasks, bug logs, role contracts, and commit standards were preserved and migrated to `coordination/HANDOFFS.md` (with `- **Status:** open`), `coordination/roles/*.md`, and `coordination/CHARTER.md`.
  - **§5 Proposed Archive Layout & Execution Plan (lines 188–255):** Full destination tree and complete PowerShell `git mv` command sequence for the future refactoring phase.

### Observation 1.3: Direct Filesystem Verification of Safe-Harbor / Non-Deletion Policy
- Executed `Get-ChildItem -Path .` and `Get-ChildItem -Path .agents`:
  - `AGENTS.md` (5,190 bytes) — Present in root.
  - `PLANNER.md` (36,212 bytes) — Present in root.
  - `CHANGELOG.md` (13,903 bytes) — Present in root.
  - `PROJECT.md` (2,535 bytes) — Present in root.
  - `ORIGINAL_REQUEST.md` (1,941 bytes) — Present in root.
  - `arhive/` (37 files) — Present in root.
  - `project_meta/` (32 files) — Present in root.
  - `.agents/context_journal.md` — Present in `.agents/`.
  - `.agents/general.md` — Present in `.agents/`.
  - `.agents/*.md` (8 persona files) — Present in `.agents/`.
  - **Finding:** Zero legacy files were prematurely deleted or moved. The safe-harbor rule was strictly followed.

---

## 2. Logic Chain

1. **Requirement R1 Compliance:**
   - *Premise:* R1 requires analyzing repository structure and producing `coordination/restructuring_proposal.md` mapping current structure to a deepened structure strictly separating zones (Frontend, Core Physics, QA, Orchestration, Toolkits, Data, Docs, Archive).
   - *Observation:* `coordination/restructuring_proposal.md` exists, is 423 lines / 31.6 KB, and provides a 41-item source-to-target mapping covering all 8 zones with concrete rationale, migration phases, and import path mappings (Observation 1.1).
   - *Deduction:* Requirement R1 is fully met.

2. **Agent-as-Judge Confirmation:**
   - *Premise:* The Acceptance Criteria requires an independent review agent to confirm that the restructuring proposal clearly defines moving specific files/folders to new domain-isolated paths.
   - *Observation:* Section 4 and Section 3 of `restructuring_proposal.md` clearly define specific path moves (e.g. `src/` -> `apps/web/src/`, `backend/physics/` -> `core/polarization_engine/`, `backend/api/` -> `core/api/`, `backend/data/calibrations/` -> `data/calibrations/`, `scripts/opus_macros/` -> `toolkits/laboratory/opus_macros/`, `backend/tests/` -> `tests/unit/backend/` & `tests/integration/`, `e2e/` -> `tests/e2e/`, `docs/*.tex` -> `docs/papers/src/`, `AGENTS.md` -> `archive/legacy_orchestration/AGENTS.md`).
   - *Deduction:* Confirmed as Agent-as-Judge.

3. **Requirement R4 Compliance & Non-Deletion Adherence:**
   - *Premise:* R4 requires identifying existing multi-session paradigm files (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, `PROJECT.md`, `/.agents/*`, etc.) without deleting them, compiling reasons for obsolescence into `coordination/legacy_archive_candidates.md`.
   - *Observation:* `coordination/legacy_archive_candidates.md` catalogs 23 legacy candidates with detailed obsolescence justifications, replacement mechanisms, and destination paths (Observation 1.2). Direct filesystem queries confirm zero premature deletions (Observation 1.3).
   - *Deduction:* Requirement R4 and the non-deletion policy are strictly adhered to.

4. **Integrity & Quality Assessment:**
   - *Premise:* Must verify absence of integrity violations (dummy implementations, hardcoded shortcuts, fabricated logs).
   - *Observation:* Both documents contain rich, factual, repository-specific analysis derived from actual code and directory structures, fully cross-referenced with `coordination/HANDOFFS.md` and `coordination/roles/*.md`.
   - *Deduction:* Integrity is 100% sound.

---

## 3. Caveats

1. **Execution Scope:** Physical execution of `git mv` file relocations and import refactoring is deferred to the planned migration/refactoring phase. This is by design to maintain stability during the multi-agent audit milestone.
2. **Path Alias Dependencies:** When `apps/web/` is relocated in Phase 1-2, frontend tests in Vitest and E2E will require path alias updates (`@/` alias configuration in `vite.config.ts` and `tsconfig.json`). These dependencies are clearly documented in §5 Phase 2 and §6 of the proposal.

---

## 4. Conclusion & Formal Verdict

- **Requirement R1:** SATISFIED (Comprehensive, high-quality, actionable restructuring proposal).
- **Requirement R4:** SATISFIED (Exhaustive legacy catalog with sound obsolescence rationales and strict non-deletion compliance).
- **Agent-as-Judge Evaluation:** CONFIRMED & APPROVED.
- **Integrity Check:** PASSED (No integrity violations, no dummy facades).

### **Verdict: APPROVE**

---

## 5. Verification Method

To independently verify this evaluation:
1. **Verify Deliverable Existence & Content:**
   ```powershell
   Test-Path coordination/restructuring_proposal.md
   Test-Path coordination/legacy_archive_candidates.md
   (Get-Content coordination/restructuring_proposal.md).Length
   (Get-Content coordination/legacy_archive_candidates.md).Length
   ```
2. **Verify Non-Deletion Safe-Harbor:**
   ```powershell
   Test-Path AGENTS.md, PLANNER.md, CHANGELOG.md, PROJECT.md, arhive, project_meta, .agents/context_journal.md, .agents/architect.md
   # Expected result: All True
   ```
3. **Verify Target Domain Completeness in Proposal:**
   - Inspect `coordination/restructuring_proposal.md` Section 3 and Section 4 to ensure coverage of `apps/web/`, `apps/desktop/`, `core/`, `data/`, `toolkits/`, `tests/`, `docs/`, `coordination/`, and `archive/`.
