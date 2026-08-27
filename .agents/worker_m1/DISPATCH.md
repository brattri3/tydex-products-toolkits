# Dispatch for worker_m1: Milestone 1 - Core Dashboard & Engine Implementation

## Target Directory
`C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard`

## Reference Files
- Original Request: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md`
- Project Plan: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\orchestrator_1\PROJECT.md`
- Explorer 1 Survey: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_survey_1\handoff.md`
- Explorer 2 Survey: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_survey_2\handoff.md`
- Explorer 3 Survey: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_survey_3\handoff.md`

## Files Owned Exclusively by This Worker
- `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard\__init__.py`
- `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard\parser.py`
- `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard\mutator.py`
- `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard\git_service.py`
- `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard\components.py`
- `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard\dashboard.py`

## Implementation Details
1. `__init__.py`: Package initialization.
2. `parser.py`:
   - `parse_board(path: Path)` -> parses `BOARD.md` table into structured records (`Role`, `Status`, `Date`, `Summary`).
   - `parse_questions(path: Path)` -> parses `QUESTIONS.md` tables across batches into records (`#`, `Question`, `Owner's answer`, `Type`, `Status`, `Batch`).
   - `parse_handoffs(path: Path)` -> parses `HANDOFFS.md` blocks into records (`Date`, `From`, `To`, `Title`, `What`, `Context`, `Done when`, `Status`).
   - `parse_index(path: Path)` -> parses `INDEX.md` summary counts and open/closed sections.
   - `parse_worktrees(repo_path: Optional[Path] = None)` -> runs `git worktree list --porcelain` and returns structured list of worktrees.
3. `mutator.py`:
   - `split_table_row(line)` -> tokenizes cells with escaped pipe `\|` and code span protection.
   - `mutate_table_cell(file_path, key_col, key_val, target_col, new_val)` -> strictly mutates cell, recalculates aligned column widths (`| {cell.ljust(w)} |`), preserves CRLF/LF and surrounding text.
   - `mutate_handoff_status(file_path, date, title, new_status)` -> safely replaces `- **Status:** ...` line in the target handoff block.
   - `append_question(file_path, question, q_type, status)` -> appends question row to the last batch table.
   - `append_handoff(file_path, from_role, to_role, title, what, context, done_when, status)` -> appends handoff block.
4. `git_service.py`:
   - `GitService.get_repo_root(path)` -> `git rev-parse --show-toplevel`.
   - `GitService.auto_commit_file(file_path, message, trailers)` -> uses `git commit --only <file> -m "<msg>"` with trailers, handles `index.lock` contention, skips no-op when clean.
   - `GitService.create_worktree(role, repo_root)` -> launches worktree safely.
5. `components.py`:
   - Streamlit widget functions for KPI metrics bar, status badges (active/idle/stale, open/taken/done, blocking/non-blocking), role update forms, question resolution expanders, handoff action buttons, worktree viewer/launcher.
6. `dashboard.py`:
   - Streamlit application (`st.set_page_config(layout="wide")`).
   - Coordination path discovery (checking CLI args, env var `COORD_DIR`, `assets/coordination/`, `coordination/`).
   - 5 Tabs:
     - Tab 1: Roles Board (`BOARD.md`)
     - Tab 2: Questions & Decision Queue (`QUESTIONS.md`)
     - Tab 3: Handoffs (`HANDOFFS.md`)
     - Tab 4: Git Worktrees (`git worktree list`)
     - Tab 5: Backlog & Index (`INDEX.md`)
   - Auto-commit integration on every user action with `st.toast` and `st.rerun()`.
   - Robust error handling for missing files, empty tables, or non-git directories without crashing.

## Mandatory Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Handoff Requirements
Write your handoff report to `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_m1\handoff.md`. Include test verification results.
