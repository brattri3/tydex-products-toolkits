# Technical Survey & Architecture Report: Streamlit Multi-Agent Coordination Dashboard

**Explorer Agent:** `explorer_survey_2`  
**Date:** 2026-08-27  
**Target Repository:** `C:\GitHub\multi-agent-coordination-skill`  
**Target Directory:** `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard`  

---

## 1. Observation

Direct inspection of the repository structure and coordination files in `C:\GitHub\multi-agent-coordination-skill` revealed the following schemas, conventions, and operational tools:

### 1.1 Existing Coordination File Formats
1. **`BOARD.md` (`assets/coordination/BOARD.md`)**:
   - Single-line per role table format:
     ```markdown
     | Role | Status (date) | One-line summary |
     |---|---|---|
     | <ID> | active (YYYY-MM-DD) | what it's doing right now, in one line |
     | ORCH | active (YYYY-MM-DD) | coordination status |
     ```
   - Role statuses conventionally indicate liveness (`active`, `idle`, `stale`).

2. **`QUESTIONS.md` (`assets/coordination/QUESTIONS.md`)**:
   - Markdown tables grouped by batch headings (`## Example batch ...`):
     ```markdown
     | # | Question | Owner's answer | Type | Status |
     |---|---|---|---|---|
     | Q-1 | *(example)* Should X or Y? | *(owner's actual answer, verbatim)* | blocking | resolved |
     | Q-2 | *(example)* Non-blocking question with a default | Took default `<D>` because `<reason>` | non-blocking | resolved |
     ```
   - Schema expectations from `build_index.py`: Columns `#`, `Question`, `Owner's answer`, `Type`, `Status`.
   - Status values: `open`, `blocking`, `resolved`, `deferred`, `closed`.

3. **`HANDOFFS.md` (`assets/coordination/HANDOFFS.md`)**:
   - Block entry structure:
     ```markdown
     ## [YYYY-MM-DD] FROM <FROM_ROLE> TO <TO_ROLE> — <title>
     - What: <the specific ask>
     - Context: <links, why this is needed>
     - Done when: <checkable completion criterion>
     - **Status:** open|taken|done
     ```
   - Strict status regex in `build_index.py`: `\*\*Status:?\*\*:?\s*`?([^`\n().]*)` (case-insensitive).
   - Status transitions: `open` ➔ `taken` ➔ `done` (or `reopen`).

4. **`INDEX.md` and `tools/build_index.py`**:
   - Generates summary index with open/closed counts, jumps to lines, and collapsible `<details>` tags for closed entries.

5. **Active Git Worktrees (`tools/status.py`, `tools/worktree_launcher.py`)**:
   - `git worktree list --porcelain` output structure:
     ```
     worktree <absolute_path>
     HEAD <commit_hash>
     branch <refs/heads/branch_name>
     ```
   - Worktrees are located at root or in `assets/.worktrees/<role>`.

6. **Target Directory Status**:
   - `assets/coordination/tools/dashboard` does not exist yet and will be created as the dedicated package for the Streamlit dashboard.

---

## 2. Logic Chain

From the observations and project requirements (R1: Visualization, R2: Interactive State Mutation, R3: Safe Markdown Mutation & Git Auto-Commit), we derive the following architectural decisions:

1. **Decoupling Data/Logic Layer from Streamlit UI**:
   - To ensure automated testability via `pytest` without needing a running browser or Streamlit session, all Markdown parsing, mutation algorithms, and Git operations must reside in pure Python modules (`parser.py`, `mutator.py`, `git_utils.py`).
   - `dashboard.py` serves strictly as the presentation and event-handling layer.

2. **Streamlit Execution & State Lifecycle**:
   - Streamlit re-executes the entire script on each user interaction (`st.button`, `st.selectbox`, etc.).
   - Actions (mutations) must execute before data fetching or trigger an immediate `st.rerun()` so that UI widgets always display the fresh on-disk state.
   - Session state (`st.session_state`) will store transient UI parameters: active tabs, selected items for editing, filter values, search terms, and notification toasts.

3. **UI Layout Strategy (R1)**:
   - **Wide Page Layout** (`st.set_page_config(layout="wide")`) to maximize readability for multi-column tables and handoff cards.
   - **Top KPI Metric Bar**: High-level counters (Active Roles, Open Questions, Open Handoffs, Active Worktrees).
   - **Sidebar**:
     - Workspace / Repo path configuration with auto-detection.
     - Auto-commit toggle and Git status info.
     - Global role and status filters.
     - Refresh (`st.button("🔄 Refresh")`) and Index Sync (`st.button("⚡ Rebuild INDEX.md")`) buttons.
   - **Main Area (Tabs)**:
     - Tab 1: 📋 **Roles Board** (`BOARD.md`)
     - Tab 2: ❓ **Decision Queue** (`QUESTIONS.md`)
     - Tab 3: 🤝 **Handoffs** (`HANDOFFS.md`)
     - Tab 4: 🌳 **Git Worktrees** (`git worktree list`)
     - Tab 5: 📑 **Backlog & Index** (`INDEX.md`)

4. **Interactive Mutation Strategy (R2 & R3)**:
   - **QUESTIONS.md Mutation**:
     - Provide an inline expander or modal for resolving open questions.
     - Form includes: `Owner's answer` text area, `Status` selectbox (`resolved`, `closed`, `deferred`), and a submit button.
     - Form to add new questions to the latest batch.
   - **HANDOFFS.md Mutation**:
     - Status transition action buttons on each handoff card (`[🚀 Take Handoff]`, `[✅ Mark Done]`, `[↩️ Reopen]`).
     - Form to create a new handoff request (`From`, `To`, `Title`, `What`, `Context`, `Done when`).
   - **BOARD.md Mutation**:
     - Form to update a role's status (`active`, `idle`, `stale`), date (defaults to today `YYYY-MM-DD`), and summary.
     - Form to register a new role line.
   - **Git Auto-Commit Flow**:
     - Every mutation writes the exact target row in the Markdown file, formats columns, stages the file (`git add <path>`), and creates a descriptive commit (`git commit -m "[<ROLE_OR_TAG>] <action>"`).
     - UI displays feedback via `st.toast()` and triggers `st.rerun()`.

---

## 3. Detailed Component & UI Architecture

### 3.1 Directory Structure
```
assets/coordination/tools/dashboard/
├── __init__.py
├── dashboard.py          # Streamlit UI entry point and layout
├── parser.py             # Pure Python parsers for BOARD, QUESTIONS, HANDOFFS, INDEX, Git worktrees
├── mutator.py            # Strict Markdown table & block mutators
├── git_utils.py          # Git repository detection, worktree parser, auto-commit execution
├── components.py         # Streamlit UI reusable widgets (cards, forms, metric displays)
└── tests/
    ├── conftest.py       # Mock fixtures for temporary git repos and markdown files
    ├── test_parser.py    # Unit tests for parsing edge cases
    ├── test_mutator.py   # Unit tests for strict markdown row/block mutation
    └── test_git_utils.py # Unit tests for git commit execution and worktree listing
```

### 3.2 UI Wireframes & Layout Specification

#### Top KPI Metric Header:
```
+-------------------+-------------------+-------------------+-------------------+
|  Active Roles: 4  | Open Questions: 2 | Open Handoffs: 1  | Worktrees: 2      |
+-------------------+-------------------+-------------------+-------------------+
```

#### Tab 1: 📋 Roles Board (`BOARD.md`)
- **Visuals**:
  - Interactive table / card view listing each role, badge for status (`active` in green, `stale` in yellow, `idle` in gray), updated date, and one-line summary.
- **Controls (R2)**:
  - `st.expander("✏️ Update Role Status")`:
    - Dropdown: Select Role (`ORCH`, `frontend`, `physics`, etc.).
    - Selectbox: Status (`active`, `idle`, `stale`).
    - Date Input: defaults to current date.
    - Text Input: One-line summary.
    - Submit Button: `[Update Role & Commit]`.
  - `st.expander("➕ Register New Role")`:
    - Inputs for Role ID, initial status, and summary.

#### Tab 2: ❓ Questions & Decision Queue (`QUESTIONS.md`)
- **Visuals**:
  - Filter chips / tabs: `All`, `Open / Blocking (Urgent)`, `Resolved`.
  - Color-coded badges: `blocking` (red), `non-blocking` (blue), `open` (amber), `resolved` (green).
  - Cards or Dataframe display with columns: `#`, `Question`, `Type`, `Status`, `Owner's answer`.
- **Controls (R2)**:
  - For each open question, an interactive card with:
    - Text: Full Question text and metadata.
    - `st.expander("💡 Resolve Question")`:
      - Text area: `Owner's Answer` (pre-filled if existing).
      - Selectbox: `Status` (`resolved`, `deferred`, `closed`).
      - Button: `[💾 Record Decision & Commit]`.
  - `st.expander("➕ Ask New Question")`:
    - Inputs for Question text, Type (`blocking` / `non-blocking`), target Batch heading.

#### Tab 3: 🤝 Handoffs & Cross-Role Tasks (`HANDOFFS.md`)
- **Visuals**:
  - Categorized sections: **Active Requests (`open` / `taken`)** vs **Completed (`done`)**.
  - Card Layout:
    ```
    +-------------------------------------------------------------------------+
    | [2026-08-27] FROM: physics  ➔  TO: frontend | Status: [ OPEN ]          |
    | Title: Need interactive canvas component for trajectory preview         |
    |-------------------------------------------------------------------------|
    | What: Add Canvas2D overlay in React view for real-time physics vectors. |
    | Context: Physics module exposes vector tuples; needs 60fps rendering.   |
    | Done when: Trajectory line renders without frame drops on canvas.       |
    |-------------------------------------------------------------------------|
    | Actions: [ 🚀 Take Handoff (Mark Taken) ]  [ ✅ Complete (Mark Done) ]    |
    +-------------------------------------------------------------------------+
    ```
- **Controls (R2)**:
  - Single-click action buttons on cards:
    - If `open`: `[🚀 Take Handoff]` ➔ sets status to `taken`, commits with message `"[HANDOFFS] taken: <title>"`.
    - If `taken`: `[✅ Mark Done]` ➔ sets status to `done`, commits with message `"[HANDOFFS] done: <title>"`.
    - If `done`: `[↩️ Reopen]` ➔ sets status to `open`, commits with message `"[HANDOFFS] reopen: <title>"`.
  - `st.expander("➕ Create New Handoff")`:
    - Fields: `From Role`, `To Role`, `Title`, `What`, `Context`, `Done when`.

#### Tab 4: 🌳 Git Worktrees (`git worktree list`)
- **Visuals**:
  - Table of active worktrees with Path, Branch, Commit Hash, and Worktree Type (`Main`, `Role Worktree`, `Detached`).
- **Controls (R2)**:
  - Quick Worktree Launch Form:
    - Text Input: Role ID (e.g. `qa_tester`).
    - Button: `[🚀 Create Worktree]` ➔ invokes `worktree_launcher.py` logic (`git worktree add assets/.worktrees/<role> -b role/<role>`).
    - Helper command output display ("To enter session: `cd assets/.worktrees/<role> && claude`").

#### Tab 5: 📑 Backlog & Index Summary (`INDEX.md`)
- **Visuals**:
  - Unified view of open items across all channels.
  - Rendered `INDEX.md` preview.
- **Controls**:
  - Button: `[⚡ Rebuild INDEX.md]` ➔ triggers `build_index.py` parsing and updates `INDEX.md` with auto-commit.

---

## 4. Error Handling & Resilience Matrix

| Scenario | Risk | Mitigation in Dashboard |
|---|---|---|
| **Coordination Directory Not Found** | Crash on startup | Detect root dynamically; if not found, prompt user in sidebar with file path input selector and create default templates button. |
| **Missing Markdown File (`BOARD.md`, etc.)** | `FileNotFoundError` | Parser returns empty dataset with warning banner (`st.warning("BOARD.md not found. Click to initialize template.")`). |
| **Malformed Markdown Table / Drift** | Parsing crash | Line-by-line fallback parser. Malformed lines logged as raw text; valid rows parsed normally. No crash. |
| **Git Command Failure (e.g. detached HEAD, lock)** | Silent failure / partial write | Mutator writes file atomically (`.tmp` write + atomic rename); Git committer captures `subprocess.CalledProcessError` and displays detailed `st.error(stderr)`. |
| **Missing Git Repository** | `git` commands fail | Feature flag `git_enabled = is_git_repo(path)`. If not in git repo, file mutations succeed and UI alerts that auto-commit was skipped. |
| **Concurrent File Modifications** | Overwrite race condition | Re-read target file from disk immediately prior to mutation, verify row exists, and perform atomic update. |

---

## 5. State Management & Reactivity

1. **Execution Model**:
   - All mutation actions (form submissions, button clicks) execute at the top of the Streamlit script before data extraction.
   - Upon completing a mutation and git commit:
     ```python
     st.toast(f"✅ Updated {target_item} and committed to git!", icon="💾")
     st.rerun()
     ```
2. **Session State Usage**:
   - `st.session_state.selected_tab`: Active tab navigation.
   - `st.session_state.role_filter`: Selected role in sidebar.
   - `st.session_state.status_filter`: Selected status filter.
   - `st.session_state.search_query`: Keyword query string.
   - `st.session_state.active_edit_id`: ID of question/handoff currently being edited.

3. **Performance & Caching**:
   - Since Markdown journals are compact (~few KB to hundreds of lines), direct parsing per run provides sub-millisecond execution times without risk of stale caching bugs.

---

## 6. Caveats

1. **Python Environment**:
   - Global Python 3.14 on host does not have `streamlit` in its global site-packages, but `uv` is installed and functional.
   - Execution command: `uv run --with streamlit streamlit run assets/coordination/tools/dashboard/dashboard.py` or standard `streamlit run dashboard.py` when running within a configured virtual environment.
2. **Line Ending & Markdown Encoding**:
   - File reads and writes must explicitly use `encoding="utf-8"` and preserve system line endings (`\n` vs `\r\n`).
3. **Table Column Delimiter Preservation**:
   - Table mutators must preserve column pipes (`|`), padding whitespace, and header separator styles (`|---|---|`).

---

## 7. Conclusion

The Streamlit dashboard architecture for `assets/coordination/tools/dashboard` is fully specified:
1. Pure Python modules (`parser.py`, `mutator.py`, `git_utils.py`) handle data extraction, strict Markdown table rewriting, and Git auto-commit operations.
2. Streamlit UI layer (`dashboard.py`, `components.py`) provides an intuitive, high-visibility 5-tab interface for R1 (Visualization) and R2 (Interactive State Mutation).
3. The design is completely resilient to missing files, malformed formatting, and Git environment variations, with full programmatic testability via `pytest`.

---

## 8. Verification Method

1. **Programmatic Verification (Test Suite)**:
   - Run unit tests:
     ```powershell
     uv run pytest assets/coordination/tools/dashboard/tests/ -v
     ```
   - Asserts:
     - `test_parser.py`: Parses sample `BOARD.md`, `QUESTIONS.md`, `HANDOFFS.md`, and `git worktree list --porcelain`.
     - `test_mutator.py`: Mutates mock question status (`open` ➔ `resolved`), handoff status (`open` ➔ `taken` ➔ `done`), role status without corrupting Markdown table layout or surrounding text.
     - `test_git_utils.py`: Verifies `git commit` is invoked with correct flags and messages in an isolated temporary Git repo.

2. **Streamlit UI Verification**:
   - Launch application:
     ```powershell
     uv run --with streamlit streamlit run assets/coordination/tools/dashboard/dashboard.py
     ```
   - Verify all 5 tabs render, KPI metric counters match journal contents, and mutation buttons update underlying Markdown files and execute git commits.
