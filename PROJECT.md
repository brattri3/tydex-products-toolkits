# Project: Multi-Agent Coordination Interactive Streamlit Dashboard

## Architecture
- **Target Path**: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard`
- **Decoupled 3-Layer Design**:
  1. **Core Data & Mutation Layer** (`parser.py`, `mutator.py`): Pure-Python tokenized line-preserving parser and table/block mutator. Preserves markdown formatting, escaped pipes, headers, comments, column alignment, CRLF/LF endings, and UTF-8 encoding without AST destruction.
  2. **Git Auto-Commit Service** (`git_service.py`): Repo/worktree discovery (`git rev-parse --show-toplevel`), strict file isolation (`git commit --only`), trailer formatting per CHARTER.md §4, retry on lock contention, and no-op change detection.
  3. **Streamlit UI Layer** (`dashboard.py`, `components.py`): 5-tab reactive interface (Roles Board, Decision Queue, Handoffs, Git Worktrees, Backlog/Index) with KPI cards, interactive buttons, modal expanders, toasts, and immediate rerun.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---|---|---|---|
| 1 | F1: Coordination File & Worktree Parsers | Parse `BOARD.md`, `QUESTIONS.md`, `HANDOFFS.md`, `INDEX.md`, and `git worktree list --porcelain` | M1 | Survey |
| 2 | F2: Safe Markdown Mutator | Mutate table cells (`BOARD.md`, `QUESTIONS.md`) and status lines (`HANDOFFS.md`) preserving exact formatting, column alignment, and surrounding content | M1 | Survey |
| 3 | F3: Git Auto-Commit Engine | Automatically execute isolated git commits (`git commit --only`) with commit messages and trailers on file modification | M1 | Survey |
| 4 | F4: Dashboard Visualization (R1) | Streamlit dashboard aggregating Roles Board, Questions Backlog, Handoffs, Git Worktrees, and Index with KPI metrics | M2 | ORIGINAL_REQUEST R1 |
| 5 | F5: Interactive State Mutation (R2 & R3) | UI controls (buttons, dropdowns, expanders) to update role status, resolve questions, transition handoff states (take/done/reopen), and launch worktrees with git auto-commit feedback | M2 | ORIGINAL_REQUEST R2, R3 |
| 6 | F6: Automated Pytest Test Suite | Comprehensive pytest suite testing markdown table integrity, escaped pipes, Cyrillic/unicode, handoff mutation, and git auto-commit execution in isolated temp repos | M3 | ORIGINAL_REQUEST AC |
| 7 | F7: Streamlit Launch & E2E Verification | Ensure `streamlit run dashboard.py` runs cleanly without errors, full verification against real coordination files | M4 | ORIGINAL_REQUEST AC |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | M1: Core Engine | Implement `parser.py`, `mutator.py`, and `git_service.py` with zero external dependencies beyond standard library | none | PLANNED |
| 2 | M2: Streamlit Dashboard UI | Implement `dashboard.py` and `components.py` with full 5-tab layout and interactive controls | M1 | PLANNED |
| 3 | M3: E2E Test Suite | Implement comprehensive `pytest` test suite in `tests/` asserting parser, mutator, git auto-commit, and UI integration | M1, M2 | PLANNED |
| 4 | M4: Final Verification & Hardening | Full end-to-end verification, adversarial test pass, clean streamlit run check | M1, M2, M3 | PLANNED |

## Code Layout
Target Directory: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard`
- `__init__.py`: Package init.
- `parser.py`: Line & table parser for `BOARD.md`, `QUESTIONS.md`, `HANDOFFS.md`, `INDEX.md`, `git worktree list`.
- `mutator.py`: Line-preserving tokenized table and block mutator with column width recalculation and CRLF/LF preservation.
- `git_service.py`: Subprocess git wrapper with repo root discovery, `git commit --only`, trailers, and error resilience.
- `components.py`: Streamlit custom widget helpers (KPI cards, badge formatters, status buttons, mutation forms).
- `dashboard.py`: Main Streamlit app (`streamlit run dashboard.py`) with 5 tabs and sidebar.
- `tests/`:
  - `conftest.py`: Fixtures for mock git repos (`tmp_path`) and sample markdown journals.
  - `test_parser.py`: Unit tests for parsing logic across all formats.
  - `test_mutator.py`: Unit tests for table and handoff mutation integrity.
  - `test_git_service.py`: Unit tests for git commit execution, isolation, and trailers.
  - `test_dashboard_e2e.py`: Integration tests asserting end-to-end mutation + commit workflows.

## Interface Contracts
### `parser.py`
- `parse_board(path: Path) -> List[Dict[str, str]]`
- `parse_questions(path: Path) -> List[Dict[str, str]]`
- `parse_handoffs(path: Path) -> List[Dict[str, Any]]`
- `parse_index(path: Path) -> Dict[str, Any]`
- `parse_worktrees(repo_path: Optional[Path] = None) -> List[Dict[str, str]]`

### `mutator.py`
- `mutate_table_cell(file_path: Path, key_col: str, key_val: str, target_col: str, new_val: str) -> Tuple[bool, str]`
- `mutate_handoff_status(file_path: Path, date: str, title: str, new_status: str) -> Tuple[bool, str]`
- `append_question(file_path: Path, question: str, q_type: str = "blocking", status: str = "open") -> Tuple[bool, str]`
- `append_handoff(file_path: Path, from_role: str, to_role: str, title: str, what: str, context: str, done_when: str, status: str = "open") -> Tuple[bool, str]`

### `git_service.py`
- `GitService.get_repo_root(start_path: Path) -> Optional[Path]`
- `GitService.auto_commit_file(file_path: Path, message: str, trailers: Optional[Dict[str, str]] = None, repo_root: Optional[Path] = None) -> Dict[str, Any]`
- `GitService.create_worktree(role: str, repo_root: Optional[Path] = None) -> Dict[str, Any]`
