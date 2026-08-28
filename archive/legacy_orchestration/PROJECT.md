# Project: tydex-products-toolkits Architectural Audit & Coordination Scaffold

## Architecture
- Multi-session Coordination Architecture (`coordination/`) separating zones of responsibility:
  - `apps/web/`: React/Vite Frontend
  - `core/`: Pure vectorized mathematical physics engine & FastAPI API layer
  - `data/`: Experimental datasets and laboratory calibration spectra
  - `toolkits/`: Laboratory automation and offline calibration scripts
  - `tests/`: Unified QA test suite (Unit, Integration, E2E, Benchmarks)
  - `docs/`: User guides, ADRs, and LaTeX scientific papers
  - `coordination/`: Role boundaries (`roles/*.md`), backlog (`HANDOFFS.md`), and system charter
  - `archive/`: Legacy orchestration artifacts preserved under safe-harbor

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---|---|---|---|
| 1 | R1 Restructuring Proposal | Detailed folder/file migration map for domain isolation | M1 | survey (explorer_1), worker_m1 |
| 2 | R2 Build & Test Audit Logs | Capture raw outputs of build and test suites | M1 | survey (explorer_2) |
| 3 | R3 Scaffold Roles Population | Complete 8 role definitions in coordination/roles/*.md | M2 | survey (explorer_3), worker_m2 |
| 4 | R3 Backlog & Handoffs Population | Extract build/test failures, migrations, and backlog into coordination/HANDOFFS.md with strict formatting | M2 | survey (explorer_3, explorer_2), worker_m2 |
| 5 | R4 Legacy Archive Candidates | Catalog legacy multi-session files and reasons for obsolescence | M1 | survey (explorer_3), worker_m1 |
| 6 | Verification & Audit Gate | Multi-reviewer, challenger, and forensic audit gate | M3 | reviewer_1, reviewer_2, challenger_1, challenger_2, auditor_1 |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | M1: Restructuring & Legacy Archive Documentation | Produce `coordination/restructuring_proposal.md`, `coordination/legacy_archive_candidates.md`, and verify `coordination/audit_logs/` | Survey Complete | DONE |
| 2 | M2: Scaffold Roles & Backlog Handoffs Population | Produce `coordination/roles/*.md` and `coordination/HANDOFFS.md` | Survey Complete | DONE |
| 3 | M3: Review, Challenger, & Forensic Audit Gate | Independent verification of deliverables and criteria | M1, M2 | DONE (PASS) |

## Code Layout
- `coordination/restructuring_proposal.md`: Comprehensive domain restructuring specification (423 lines, 31.6 KB)
- `coordination/legacy_archive_candidates.md`: Obsolete multi-session paradigm file catalog (264 lines, 17.0 KB)
- `coordination/audit_logs/`: 11 raw execution logs of build/test commands
- `coordination/roles/*.md`: 8 boundary-enforced role contracts (`orchestrator.md`, `architect.md`, `frontend.md`, `physics.md`, `backend.md`, `qa.md`, `devops.md`, `docs.md`)
- `coordination/HANDOFFS.md`: Active cross-agent task backlog (19 open items with strict formatting)
