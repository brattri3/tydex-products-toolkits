# Orchestrator Execution Plan

## Phase 1: Exploration & Codebase Context Survey
- Spawn 3 Explorers (`teamwork_preview_explorer`) to:
  1. Explorer 1: Inspect `C:\GitHub\multi-agent-coordination-skill` coordination files structure (`docs/coordination/` or similar, `BOARD.md`, `QUESTIONS.md`, `HANDOFFS.md`, `INDEX.md`), sample formatting, trailers convention in `CHARTER.md`, and any existing dashboard files.
  2. Explorer 2: Deeply inspect parser/mutator requirements, table structure, escaped pipes handling, column alignment preservation, unicode/Cyrillic support, line endings (CRLF/LF).
  3. Explorer 3: Inspect GitService auto-commit architecture (`git commit --only`, worktree list/create), Streamlit UI requirements (`dashboard.py`, `components.py`), and test harness requirements (`conftest.py`, pytest fixtures).

## Phase 2: Core Dashboard Implementation (M1)
- Synthesize explorer findings.
- Spawn Worker (`teamwork_preview_worker`) with Explorer synthesis and PROJECT.md specifications to implement `__init__.py`, `parser.py`, `mutator.py`, `git_service.py`, `components.py`, `dashboard.py`.
- Spawn Reviewers (2) and Challengers (2) and Forensic Auditor to verify M1.

## Phase 3: Automated Pytest Test Suite (M2)
- Spawn Test Writer / Worker (`teamwork_preview_worker`) to implement `tests/conftest.py`, `tests/test_parser.py`, `tests/test_mutator.py`, `tests/test_git_service.py`, `tests/test_dashboard_e2e.py`.
- Run and execute tests via worker.
- Spawn Reviewers (2) and Challengers (2) and Forensic Auditor to verify M2.

## Phase 4: Full Verification, Hardening & Acceptance (M3)
- Run full pytest test suite across all edge cases (escaped pipes, unicode, CRLF, git commit execution, table formatting preservation).
- Perform adversarial tests and Streamlit headless checks.
- Obtain clean audit from `teamwork_preview_auditor`.
- Synthesize completion report and report back to parent.
