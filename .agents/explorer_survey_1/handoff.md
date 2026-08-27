# Handoff Report: Multi-Agent Coordination Dashboard Survey

## 1. Observation

### Target Environment & Repository Layout
- **Repository Path**: `C:\GitHub\multi-agent-coordination-skill`
- **Active Git Branch**: `feature/antigravity-crossplatform-evolution` (HEAD at `c287869`)
- **Git Worktree Status**:
  - `C:/GitHub/multi-agent-coordination-skill` (`feature/antigravity-crossplatform-evolution`)
  - `C:/GitHub/multi-agent-coordination-skill/assets/.worktrees/dummy_role` (`role/dummy_role`)
- **Target Dashboard Path**: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard` (currently directory does not exist yet; will be created for the Streamlit dashboard).
- **Installed Tooling**:
  - Python 3.14.4 (`C:\Python314\python.exe`) and Python 3.13.6 (`C:\Users\pop\AppData\Local\Programs\Python\Python313\python.exe`)
  - `uv` 0.11.28 (`C:\Users\pop\.local\bin\uv.exe`)
  - `git` 2.45.1.windows.1
  - Verified `uv run --with pytest pytest` runs `pytest 9.1.1` cleanly.

### Coordination File Schemas & Verbatim Formats

#### 1. `BOARD.md` (`assets/coordination/BOARD.md`)
- **Header**: `# BOARD — one line per role, at a glance`
- **Markdown Table Schema**:
  ```markdown
  | Role | Status (date) | One-line summary |
  |---|---|---|
  | <ID> | active (YYYY-MM-DD) | what it's doing right now, in one line |
  | ORCH | active (YYYY-MM-DD) | coordination status |
  ```
- **Access Rule**: Each role maintains only its own row. Status format: `<status_word> (YYYY-MM-DD)`.

#### 2. `QUESTIONS.md` (`assets/coordination/QUESTIONS.md`)
- **Header**: `# QUESTIONS — decision queue and recorded owner decisions`
- **Markdown Table Schema**:
  ```markdown
  | # | Question | Owner's answer | Type | Status |
  |---|---|---|---|---|
  | Q-1 | *(example)* Should X or Y? | *(owner's actual answer, verbatim)* | blocking | resolved |
  | Q-2 | *(example)* Non-blocking question with a default | Took default `<D>` because `<reason>` | non-blocking | resolved |
  ```
- **Constraints**:
  - Append-only except when closing a question row.
  - Column schema must contain `Status` and `#` / `Question` columns as expected by `build_index.py`.
  - Canonical status values: `open`, `pending`, `resolved`, `closed`. Types: `blocking`, `non-blocking`.

#### 3. `HANDOFFS.md` (`assets/coordination/HANDOFFS.md`)
- **Header**: `# HANDOFFS — cross-role requests (work outside your own zone)`
- **Entry Block Format**:
  ```markdown
  ## [YYYY-MM-DD] FROM <ID> TO <ID> — title
  - What: the specific ask.
  - Context: links, why this is needed.
  - Done when: a checkable completion criterion.
  - **Status:** open|taken|done
  ```
- **Strict Parsing Rule** (`HANDOFFS.md` lines 17-23 & `build_index.py` line 33):
  - Last line MUST match `- **Status:** open|taken|done` with no variant phrasing.
  - Regex: `\*\*Status:?\*\*:?\s*`?([^`\n().]*)`
  - Valid status values: `open`, `taken`, `done`.

#### 4. `INDEX.md` & `build_index.py` (`assets/coordination/tools/build_index.py`)
- `build_index.py` parses `QUESTIONS.md` and `HANDOFFS.md` and generates `INDEX.md`.
- `INDEX.md` provides counts and tables of open vs closed items (`## QUESTIONS.md — open (N of M)`, `## HANDOFFS.md — open or missing status (N of M)`, and `<details><summary>... closed ...</summary>`).

#### 5. `status.py` (`assets/coordination/tools/status.py`)
- Existing CLI dashboard displaying:
  1. `[ROLES BOARD]` via `coordination/BOARD.md`
  2. `[OPEN BACKLOG]` via `coordination/INDEX.md`
  3. `[ACTIVE WORKTREES]` via `git worktree list`

---

## 2. Logic Chain

1. **Requirement Mapping**:
   - The user request requires a Streamlit dashboard located at `assets\coordination\tools\dashboard` that reads `BOARD.md`, `INDEX.md`, `QUESTIONS.md`, `HANDOFFS.md`, and `git worktree list`.
   - The existing `status.py` tool already establishes the exact triad of data sources: Roles Board, Open Backlog, and Active Worktrees.
2. **Safe Mutation Logic**:
   - For `QUESTIONS.md`: Parsing must parse line-by-line, locating table rows by matching `#` (e.g. `Q-1`). Mutation must replace only the `Status` and/or `Owner's answer` cell in the pipe-delimited line, preserving all spacing, surrounding markdown notes, and table headers.
   - For `HANDOFFS.md`: Parsing identifies section blocks starting with `^## \[(\d{4}-\d{2}-\d{2})\]\s*(.*)$`. Mutation targets specifically the `- **Status:** ...` line within that block, replacing it with the new status (e.g. `- **Status:** done`).
   - For `BOARD.md`: Parsing matches the `Role` column in the board table, replacing the status or summary while maintaining table integrity.
3. **Git Auto-Commit Logic**:
   - When a status change is submitted via the UI, a git commit must be executed targeting only the modified markdown file:
     ```bash
     git add <path/to/modified_file.md>
     git commit -m "[ORCH] Update status of <item_id> in <filename>" -m "Session: dashboard" -m "Reason: Status updated via interactive dashboard"
     ```
   - Commit trailers should follow `CHARTER.md §4` formatting (`Session: <ID>`, `Reason: <why>`).
   - The git operations must be modularized into a helper class/function that supports dry-run/mocking for tests and returns clear status/error feedback in the UI.
4. **Testing Architecture**:
   - `pytest` suite will test:
     a) Markdown parsing functions for `BOARD.md`, `QUESTIONS.md`, `HANDOFFS.md`.
     b) Mutation functions ensuring exact line/row replacement without breaking table pipes or stripping surrounding content.
     c) Integration tests using a temporary mock git repository (`tmp_path`) verifying git auto-commit execution and commit message/trailers.

---

## 3. Caveats

- **Path Resolution**: When the dashboard runs within the skill repo, coordination files are at `assets/coordination/`. When the skill is instantiated into an end-user project, coordination files are at `coordination/`. The dashboard should implement automatic path discovery: checking CLI args (`--coord-dir`), environment variables (`COORD_DIR`), `assets/coordination`, and `coordination/` relative to the repository root.
- **Git Commit in Non-Git or Clean Worktrees**: In edge cases where git is not installed, the directory is not a git repo, or user email/name is unconfigured, git commits may fail. The app must catch `subprocess.CalledProcessError` and display a clear warning/notification in the UI without crashing.

---

## 4. Conclusion

The repository and coordination formats are fully surveyed and unambiguous:
1. `BOARD.md`, `QUESTIONS.md`, `HANDOFFS.md`, and `build_index.py` define strict, machine-parsable formats.
2. The dashboard components can be cleanly decomposed into:
   - `parser.py` / `mutator.py`: Safe Markdown parsing and table/line rewriting engine.
   - `git_ops.py`: Git worktree discovery and auto-commit execution.
   - `dashboard.py`: Streamlit multi-tab/multi-section reactive interface.
   - `test_dashboard.py`: Comprehensive test suite runnable via `uv run pytest`.
3. All dependencies (`streamlit`, `pytest`) can be executed seamlessly via `uv run`.

---

## 5. Verification Method

- **Environment Verification**:
  ```powershell
  uv run --with pytest pytest --version
  uv run --python 3.13 --with streamlit streamlit --version
  ```
- **Markdown Integrity Verification**:
  - Test parser against existing template files in `assets/coordination/`.
  - Mutate mock files in `pytest` test suite and assert roundtrip markdown validity.
- **Worktree Verification**:
  ```powershell
  git worktree list --porcelain
  ```
