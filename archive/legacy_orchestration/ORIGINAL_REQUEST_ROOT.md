# Original User Request

## 2026-08-27T10:26:09Z

Create a Streamlit-based interactive dashboard to visualize and manage the multi-agent coordination status. The application must display current state, allow users to modify state (e.g., mark a task as "done"), and automatically commit those changes back to the underlying Markdown files (e.g., `QUESTIONS.md`, `HANDOFFS.md`) without corrupting their strict formatting.

Working directory: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard`
Integrity mode: benchmark

## Requirements

### R1. Dashboard Visualization
The Streamlit app must aggregate and display the current status of roles (from `BOARD.md`), the backlog of open items (from `INDEX.md`, `QUESTIONS.md`, `HANDOFFS.md`), and active git worktrees (`git worktree list`).

### R2. Interactive State Mutation
The UI must provide controls (e.g., buttons or dropdowns) to change the status of items (e.g., close an open question, mark a handoff as taken/done).

### R3. Safe Markdown Mutation & Git Auto-Commit
When a user changes a status in the UI, the application must safely rewrite the corresponding row in the target Markdown file (preserving its table/header format strictly) and automatically execute a `git commit` to capture the change.

## Acceptance Criteria

### Automated Verification (Test Suite)
- [ ] A `pytest` test suite exists that programmatically mutates a mock Markdown journal via the app's internal logic and verifies the markdown table structure remains perfectly valid.
- [ ] A test asserts that making a state change correctly executes a `git commit` command (can be mocked/checked in a dummy repo).

### Core Functionality
- [ ] The app successfully runs via `streamlit run dashboard.py` and displays the sections without errors.
- [ ] Modifying an item in the UI changes the exact target row in the `.md` file without stripping surrounding text or breaking column alignment.
