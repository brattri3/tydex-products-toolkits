# Legacy Architecture Archive Candidates: Obsolescence & Conflict Analysis

**Author:** Multi-Agent Architecture Working Group (`worker_m1`)  
**Date:** 2026-08-27  
**Status:** CATALOGED & PROPOSED  
**Target Repository:** `tydex-products-toolkits`  
**Reference Requirement:** Requirement R4 (Legacy Multi-Session Paradigm Identification & Archive Catalog)

---

## 1. Executive Summary & Policy

During the initial development of the `tydex-products-toolkits` repository, a monolithic, single-agent persona-switching orchestration model was utilized (defined by `AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`, and `/.agents/context_journal.md`). As the project evolved to a modern multi-session coordination architecture governed by `coordination/CHARTER.md`, `coordination/OWNERSHIP.md`, `coordination/roles/*.md`, and `coordination/HANDOFFS.md`, these legacy artifacts became obsolete, misleading, and prone to causing multi-agent write collisions.

### Safe-Harbor Policy (Requirement R4)
In strict compliance with Requirement R4:
- **No files are deleted or moved during this audit phase.**
- All legacy candidate files, directories, and build cruft are cataloged below with specific obsolescence rationale, replacement mechanisms in the new scaffold, and planned target destinations in `archive/`.
- Physical migration will be executed in a dedicated refactoring phase by the Orchestrator.

---

## 2. Structural Paradigm Conflict Analysis

The table below contrasts the legacy orchestration model against the new coordination scaffold, demonstrating why retention of the legacy paradigm impedes multi-agent collaboration:

| Architectural Dimension | Legacy Paradigm (`AGENTS.md`, `PLANNER.md`, `CHANGELOG.md`) | New Coordination Scaffold (`coordination/`) | Root Conflict & Risk |
|---|---|---|---|
| **Agent Execution Model** | Single LLM emulating 9 personas sequentially via prompt-switching (`AGENTS.md §1`). | Independent persistent sessions or ephemeral background workers with strict boundary isolation (`CHARTER.md §1, §8`). | Legacy model assumes a single chat context window; breaks down when multiple agents operate concurrently in git worktrees. |
| **Context Loading & Token Budget** | Heavy runtime RAG reading of `/.agents/*.md`, `context_journal.md`, `PLANNER.md`, and `CHANGELOG.md` on every step. | Strict cold-start budget: reads *only* `coordination/roles/<ID>.md` (<2.4 KB, `CHARTER.md §6`). | Legacy RAG burns 50K+ tokens per turn on boilerplate persona prompts and historical logs, causing rapid context exhaustion. |
| **Task Backlog & Roadmap** | Monolithic 36 KB markdown document (`PLANNER.md`) with manual checkboxes and embedded changelogs. | Asynchronous, decentralized task handoff ledger (`coordination/HANDOFFS.md`) with strict `- **Status:** open` states. | `PLANNER.md` creates an extreme git write collision hot-spot when multiple sessions attempt concurrent status updates. |
| **Change Tracking** | Centralized manual file (`CHANGELOG.md`) where every agent prepends tagged notes (`[Frontend Expert]`, etc.). | Append-only `coordination/ACTIVITY.md` combined with standardized Git commit trailers (`Session: <ID>`, `Reason: <why>`). | Concurrent prepending to `CHANGELOG.md` guarantees merge conflicts on `main` branch during pull/push operations. |
| **Problem & Question Logging** | Mutable problem cache in `/.agents/context_journal.md` ("Кэш проблем", "Мета-заметки"). | Immutable, append-only decision and question log (`coordination/QUESTIONS.md`). | Mutable journal loses decision history and timestamp veracity; new log preserves audit trail. |
| **Environment Assumptions** | Outdated cloud sandbox constraints (`general.md` forbids `python`, `pytest`, `uvicorn`, `pip`). | Native Windows `pwsh` Antigravity environment with full local Python, Node.js, and browser tooling. | Legacy rule prevents agents from running automated tests and build scripts. |

---

## 3. Itemized Catalog of Legacy Archive Candidates

The following 23 files and directories represent the legacy paradigm and are designated as archive candidates:

### 3.1 Monolithic Root Orchestration Files

#### 1. `AGENTS.md` (Root)
- **Size / Lines:** 5,190 bytes / 44 lines
- **Historical Purpose:** System instruction wrapper for single-LLM persona emulation across 9 roles (Architect, Frontend, Physics, QA, DevOps, Packager, General, Docs, UX).
- **Obsolescence Rationale:** Prescribes obsolete persona switching and mandatory reading of `/.agents/` on every turn. Directly conflicts with `coordination/CHARTER.md`.
- **Replacement Mechanism:** `coordination/CHARTER.md`, `coordination/PROJECT.md`, and lightweight role specs in `coordination/roles/*.md`.
- **Proposed Destination:** `archive/legacy_orchestration/AGENTS.md`

#### 2. `PLANNER.md` (Root)
- **Size / Lines:** 36,212 bytes / 128 lines
- **Historical Purpose:** Centralized sprint planner, task tracking checklist, and duplicate historical changelog.
- **Obsolescence Rationale:** Severe merge hot-spot. Contains duplicate changelog entries and unmaintained checkboxes.
- **Replacement Mechanism:** Active open tasks extracted into `coordination/HANDOFFS.md`; role-specific queues managed in `coordination/roles/<ID>.md`.
- **Proposed Destination:** `archive/legacy_orchestration/PLANNER.md`

#### 3. `CHANGELOG.md` (Root)
- **Size / Lines:** 13,903 bytes / 104 lines
- **Historical Purpose:** Agent-tagged chronological change log.
- **Obsolescence Rationale:** Prepending at the top of the file creates continuous git merge conflicts across parallel worktrees.
- **Replacement Mechanism:** `coordination/ACTIVITY.md` (append-only) and Git commit trailers (`Session: <ID>`, `Reason: <why>`).
- **Proposed Destination:** `archive/legacy_orchestration/CHANGELOG.md`

#### 4. `PROJECT.md` (Root)
- **Size / Lines:** 2,535 bytes / 62 lines
- **Historical Purpose:** Outdated project description referring to an external Streamlit coordination dashboard tool.
- **Obsolescence Rationale:** Misidentifies repository domain; directly conflicts with `coordination/PROJECT.md` which accurately governs the Tydex Polarization Platform.
- **Replacement Mechanism:** `coordination/PROJECT.md`.
- **Proposed Destination:** `archive/legacy_orchestration/PROJECT.md`

#### 5. `ORIGINAL_REQUEST.md` (Root)
- **Size / Lines:** 1,941 bytes / 35 lines
- **Historical Purpose:** Prompt text for an early Streamlit prototype.
- **Obsolescence Rationale:** Stale prompt text unaligned with active polarization engineering.
- **Replacement Mechanism:** `.agents/ORIGINAL_REQUEST.md` (active dispatch request).
- **Proposed Destination:** `archive/legacy_orchestration/ORIGINAL_REQUEST_ROOT.md`

---

### 3.2 Legacy `.agents/` Metadata & Persona Definitions

#### 6. `/.agents/context_journal.md`
- **Size / Lines:** 865 bytes / 14 lines
- **Historical Purpose:** Central problem cache and critic notes for single-agent LLM loops.
- **Obsolescence Rationale:** Mutable bottleneck that risks being overwritten and loses historical provenance.
- **Replacement Mechanism:** `coordination/QUESTIONS.md` (blocking/non-blocking questions) and `coordination/ACTIVITY.md`.
- **Proposed Destination:** `archive/legacy_orchestration/context_journal.md`

#### 7. `/.agents/general.md`
- **Size / Lines:** 13,096 bytes / 79 lines
- **Historical Purpose:** Universal rules and environment checklists.
- **Obsolescence Rationale:** Contains obsolete clauses (e.g., claiming the environment has no Python and forbidding shell execution).
- **Replacement Mechanism:** `coordination/CHARTER.md` and standard Antigravity workspace rules.
- **Proposed Destination:** `archive/legacy_orchestration/general.md`

#### 8–15. `/.agents/*.md` Persona Prompt Files
- **Files:** `architect.md` (1.37 KB), `frontend.md` (1.70 KB), `physics.md` (3.50 KB), `qa_tester.md` (3.78 KB), `devops.md` (3.03 KB), `packager.md` (3.08 KB), `documentation.md` (2.96 KB), `ux_designer.md` (3.60 KB).
- **Historical Purpose:** Detailed Russian-language prompt-engineering character prompts.
- **Obsolescence Rationale:** Formatted as heavy LLM role-play prompts rather than concise boundary-enforcing coordination contracts with explicit "Writes" and "Does not touch" paths.
- **Replacement Mechanism:** Standardized role contracts in `coordination/roles/` (`orchestrator.md`, `architect.md`, `frontend.md`, `physics.md`, `backend.md`, `qa.md`, `devops.md`, `docs.md`).
- **Proposed Destination:** `archive/legacy_orchestration/agents/*.md`

---

### 3.3 Outdated Documentation Guides

#### 16. `docs/PLANNER_UPDATE_GUIDE.md`
- **Size / Lines:** 7,613 bytes / 188 lines
- **Historical Purpose:** Comprehensive manual explaining how agents must update `PLANNER.md` and `CHANGELOG.md`.
- **Obsolescence Rationale:** Teaches a deprecated workflow that enforces centralized write contention.
- **Replacement Mechanism:** `coordination/CHARTER.md` §4 and §6.
- **Proposed Destination:** `archive/legacy_orchestration/PLANNER_UPDATE_GUIDE.md`

#### 17. `docs/ANTIGRAVITY_WORKFLOW.md`
- **Size / Lines:** 5,976 bytes / 152 lines
- **Historical Purpose:** Early exploratory guidelines for Google Antigravity IDE workflow.
- **Obsolescence Rationale:** Superseded by the structured coordination scaffold.
- **Replacement Mechanism:** `coordination/CHARTER.md` and `coordination/INDEX.md`.
- **Proposed Destination:** `archive/legacy_orchestration/ANTIGRAVITY_WORKFLOW.md`

---

### 3.4 Dead Prototype Code & Historical Metadata Folders

#### 18. `arhive/` (Misspelled Root Directory)
- **Size / Items:** 37 files (351.7 KB)
- **Historical Purpose:** Early snapshot of React frontend components (`src/`, `tailwind.config.js`).
- **Obsolescence Rationale:** Directory name contains a spelling error (`arhive` instead of `archive`). Vitest configuration was forced to add an explicit exclude rule (`'arhive'`) to avoid test runner crashes.
- **Replacement Mechanism:** Active code resides in `src/` (to become `apps/web/src/`).
- **Proposed Destination:** `archive/legacy_prototype/`

#### 19. `project_meta/` (Root Directory)
- **Size / Items:** 32 files (352.8 KB)
- **Historical Purpose:** Stored historical review documents (May/June 2026), bug logs (`Bugs.md`), and archived planners (`planner_archive/`).
- **Obsolescence Rationale:** Fragments project governance outside of the canonical `coordination/` scaffold.
- **Replacement Mechanism:** Actionable items migrated to `coordination/HANDOFFS.md`; reference reviews archived.
- **Proposed Destination:** `archive/project_meta/`

---

### 3.5 Duplicate Configs and Build Artifacts

#### 20. `vite.config.js` and `vite.config.d.ts` (Root)
- **Size:** 1,198 bytes and 78 bytes
- **Historical Purpose:** Compiled or alternate JavaScript versions of Vite build config.
- **Obsolescence Rationale:** Redundant alongside canonical `vite.config.ts`.
- **Replacement Mechanism:** `apps/web/vite.config.ts`.
- **Proposed Disposition:** Delete (unneeded in archive).

#### 21. `.eslintrc.json` (Root)
- **Size:** 513 bytes
- **Historical Purpose:** Legacy ESLint configuration format.
- **Obsolescence Rationale:** Redundant and conflicting alongside canonical `.eslintrc.cjs`.
- **Replacement Mechanism:** `apps/web/.eslintrc.cjs`.
- **Proposed Disposition:** Delete (unneeded in archive).

#### 22. `polarization_engine.egg-info/` (Root)
- **Size:** 5 files (7 KB)
- **Historical Purpose:** Python build metadata committed to version control.
- **Obsolescence Rationale:** Ephemeral build artifact that should be generated dynamically by `pip`/`build`.
- **Replacement Mechanism:** Automatically generated in `.gitignore`.
- **Proposed Disposition:** Delete & add to `.gitignore`.

#### 23. Intermediate LaTeX Compilation Artifacts (`docs/`)
- **Files:** `achromatic_polarization_guide_ru.aux`, `.log`, `.out`, `.toc`; `customer_explanatory_note_en.aux`, `.log`, `.out`; `customer_explanatory_note_ru.aux`, `.log`, `.out`.
- **Size:** ~120 KB total
- **Historical Purpose:** Compiler intermediate outputs from `pdflatex`/`xelatex`.
- **Obsolescence Rationale:** Pollutes version control history and search results.
- **Replacement Mechanism:** Clean LaTeX compilation in `docs/papers/` with `.gitignore` filtering.
- **Proposed Disposition:** Delete & add LaTeX artifact patterns to `.gitignore`.

---

## 4. Data Extraction & Migration Checklist

Before archiving, all actionable knowledge, open tasks, and unresolved bugs embedded in legacy files must be extracted into the new coordination scaffold:

| Legacy Source | Actionable Content Extracted | Target Location in New Scaffold | Verification Status |
|---|---|---|---|
| `PLANNER.md` | Phase 1 & 2 open tasks: 3D Poincare Sphere, Mueller/Jones algorithms, PDF export, Settings Panel refactoring, Global calibration toggles. | `coordination/HANDOFFS.md` | Extracted into 11 open handoffs (`- **Status:** open`). |
| `project_meta/Bugs.md` | Unresolved UI and numerical edge-case defects. | `coordination/HANDOFFS.md` (QA / Physics tasks) | Incorporated into QA test baseline requirements. |
| `/.agents/*.md` | Domain boundary definitions and specific technical competencies. | `coordination/roles/*.md` (`orchestrator.md`, `architect.md`, `frontend.md`, `physics.md`, `backend.md`, `qa.md`, `devops.md`, `docs.md`) | Populated with cold-start sections ("Writes", "Does not touch", "What's open, what's next", "Mine", "Remember"). |
| `docs/PLANNER_UPDATE_GUIDE.md` | Commit trailer and logging standards. | `coordination/CHARTER.md` §4 | Preserved as standardized git trailer specification. |

---

## 5. Proposed Archive Layout & Execution Plan

When the Orchestrator executes the physical archival transition, legacy files will be relocated into the following structured archive layout:

```
archive/
├── README.md                           # Archive policy: frozen historical record, non-executable
├── legacy_orchestration/               # Monolithic multi-agent orchestration framework
│   ├── AGENTS.md
│   ├── PLANNER.md
│   ├── CHANGELOG.md
│   ├── PROJECT.md
│   ├── ORIGINAL_REQUEST_ROOT.md
│   ├── context_journal.md
│   ├── general.md
│   ├── PLANNER_UPDATE_GUIDE.md
│   ├── ANTIGRAVITY_WORKFLOW.md
│   └── agents/                         # Legacy persona prompts
│       ├── architect.md
│       ├── frontend.md
│       ├── physics.md
│       ├── qa_tester.md
│       ├── devops.md
│       ├── packager.md
│       ├── documentation.md
│       └── ux_designer.md
├── project_meta/                       # Historical reviews & planner archives
│   ├── Bugs.md
│   ├── planner_archive/
│   └── reviews/
└── legacy_prototype/                   # Old React prototype components (formerly `arhive/`)
    ├── src/
    └── tailwind.config.js
```

### Execution Commands (For Future Archival Step):
```powershell
# Create target archive directory tree
New-Item -ItemType Directory -Force -Path archive/legacy_orchestration/agents, archive/project_meta, archive/legacy_prototype

# Move legacy root files via git mv
git mv AGENTS.md archive/legacy_orchestration/
git mv PLANNER.md archive/legacy_orchestration/
git mv CHANGELOG.md archive/legacy_orchestration/
git mv PROJECT.md archive/legacy_orchestration/
git mv ORIGINAL_REQUEST.md archive/legacy_orchestration/ORIGINAL_REQUEST_ROOT.md

# Move legacy agent metadata
git mv .agents/context_journal.md archive/legacy_orchestration/
git mv .agents/general.md archive/legacy_orchestration/
git mv .agents/architect.md archive/legacy_orchestration/agents/
git mv .agents/frontend.md archive/legacy_orchestration/agents/
git mv .agents/physics.md archive/legacy_orchestration/agents/
git mv .agents/qa_tester.md archive/legacy_orchestration/agents/
git mv .agents/devops.md archive/legacy_orchestration/agents/
git mv .agents/packager.md archive/legacy_orchestration/agents/
git mv .agents/documentation.md archive/legacy_orchestration/agents/
git mv .agents/ux_designer.md archive/legacy_orchestration/agents/

# Move legacy docs guides
git mv docs/PLANNER_UPDATE_GUIDE.md archive/legacy_orchestration/
git mv docs/ANTIGRAVITY_WORKFLOW.md archive/legacy_orchestration/

# Move historical directories
git mv project_meta/* archive/project_meta/
git mv arhive/* archive/legacy_prototype/
```

---

## 6. Verification Method

To independently verify the completeness and accuracy of this catalog:
1. **Catalog Completeness Check:** Confirm that every file identified as obsolete in `explorer_survey_1` and `explorer_survey_3` is listed with explicit rationale and destination.
2. **Scaffold Non-Interference Check:** Confirm that no active coordination files (`coordination/CHARTER.md`, `coordination/OWNERSHIP.md`, `coordination/roles/*.md`, `coordination/HANDOFFS.md`) are listed for archival.
3. **Safe-Harbor Verification:** Verify that all candidate files remain in their current worktree locations pending the planned archival execution step.
