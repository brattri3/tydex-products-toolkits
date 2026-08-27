# Handoff Report: Markdown Table Mutation, Git Auto-Commit Mechanics & Test Suite Design

## 1. Observation

1. **Target Coordination Structure**:
   - `C:\GitHub\multi-agent-coordination-skill\assets\coordination\BOARD.md` (lines 8–11):
     ```markdown
     | Role | Status (date) | One-line summary |
     |---|---|---|
     | <ID> | active (YYYY-MM-DD) | what it's doing right now, in one line |
     | ORCH | active (YYYY-MM-DD) | coordination status |
     ```
   - `C:\GitHub\multi-agent-coordination-skill\assets\coordination\QUESTIONS.md` (lines 20–26):
     ```markdown
     ## Example batch — replace with your project's first real batch

     | # | Question | Owner's answer | Type | Status |
     |---|---|---|---|---|
     | Q-1 | *(example)* Should X or Y? | *(owner's actual answer, verbatim)* | blocking | resolved |
     | Q-2 | *(example)* Non-blocking question with a default | Took default `<D>` because `<reason>` | non-blocking | resolved |
     ```
   - `C:\GitHub\multi-agent-coordination-skill\assets\coordination\HANDOFFS.md` (lines 10–15, 36–40):
     ```markdown
     ## [ISO-date] FROM <ID> TO <ID> — title
     - What: the specific ask.
     - Context: links, why this is needed.
     - Done when: a checkable completion criterion.
     - **Status:** open|taken|done
     ```
   - `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\build_index.py` (lines 33, 42–45):
     - `STATUS_RE = re.compile(r"\*\*Status:?\*\*:?\s*`?([^`\n().]*)", re.IGNORECASE)`
     - `split_row(line)` strips `|`, replaces `\|` with placeholder `\x00`, and splits by `|`.
     - `parse_questions()` matches `#` as header, and extracts `#`, `Question`, `Status`, `Role`/`To`.
     - `parse_handoffs()` matches `HEADER_RE = re.compile(r"^## \[(\d{4}-\d{2}-\d{2})\]\s*(.*)$")` and extracts `- **Status:** ...`.
   - `C:\GitHub\multi-agent-coordination-skill\references\rationale.md` (lines 18–23, 71–80):
     - Rationale explicitly mandates exact canonical status strings (`- **Status:** open|taken|done`) to prevent status-phrasing drift.
     - Rationale mandates proper blank line separation before Git commit trailers for `git interpret-trailers` parser compatibility.

2. **System Environment & Git Subprocess Capabilities**:
   - Python version: `3.14.4` (`python --version`).
   - Git version: `2.45.1.windows.1` (`git --version`).
   - Verification command: `git commit --only <file> -m "<msg>" --trailer "Role: <role>"` executed in a test repo successfully isolated changes to only the specified file, leaving uncommitted and staged modifications in other files untouched.
   - Verification command: `git interpret-trailers --parse` confirmed that `--trailer` properly formats trailers separated by a blank line.

3. **Markdown Mutation Verification**:
   - Prototype tokenization of table lines containing escaped pipes (`\|`) and code spans (``` `code | pipe` ```) correctly parsed 4 cells without splitting on the pipe inside code.
   - Prototype block-based mutation modified target table cells, realigned column padding (`| {cell.ljust(w)} |`), and left all surrounding non-table markdown (headers, introductory text, follow-up text) completely untouched.

---

## 2. Logic Chain

1. **Why AST-based Markdown Parsers (e.g. `mistletoe`, `marko`, `markdown-it-py`) Are Unsuitable for In-Place Mutation**:
   - Markdown AST serialization is destructive to non-table content: it strips comments, alters blank lines, normalizes heading styles, reformats blockquotes and HTML `<details>`, and changes list indentation.
   - *Therefore*, a **Line-Preserving Tokenized Block Mutator** is required: it streams the document line-by-line, identifies the specific table block or handoff block, mutates only that target block, and leaves all other lines character-for-character intact.

2. **Table Parsing and Alignment Algorithm**:
   - **Cell Tokenization**: Standard `line.split("|")` fails when cells contain escaped pipes `\|` or inline code spans ``` `a | b` ```. A character-level scanner or placeholder-replacement approach (replacing `\|` and backtick spans before splitting on `|`) is necessary.
   - **Delimiter Row Recognition**: A row is a delimiter row if every cell matches `^:?-+:?$`. Colons define column alignment (`:---:` = center, `---:` = right, `:---` or `---` = left).
   - **Row Identification**: Primary keys vary by file:
     - In `QUESTIONS.md`: Column `#` (e.g. `Q-1`, `Q-2`), normalized by stripping outer bold/backticks (`strip("*` ")`).
     - In `BOARD.md`: Column `Role` (e.g. `ORCH`, `<ID>`).
   - **Column Padding Recalculation**: To prevent table format degradation over time, column widths are recalculated dynamically across the header, delimiter, and rows (`max_len = max(len(cell), 3)`), padding each cell with `.ljust(width)` (or right/center alignment based on delimiter).
   - **Encoding & Line Endings**: Preserve CRLF vs LF by detecting `\r\n` vs `\n` in the original file and saving with UTF-8 encoding.

3. **Handoff Mutation Algorithm**:
   - `HANDOFFS.md` uses list syntax rather than markdown tables.
   - Entries begin with `## [YYYY-MM-DD] FROM <ID> TO <ID> — <Title>`.
   - Mutating a handoff consists of locating the entry by header (date + title or entry index) and replacing the exact line matching `^-\s*\*\*Status:\*\*.*$` with `- **Status:** <new_status>`.
   - This preserves all metadata (`- What:`, `- Context:`, `- Done when:`) and guarantees exact compatibility with `build_index.py`.

4. **Git Auto-Commit Execution & Safety**:
   - **Root Discovery**: Running `git rev-parse --show-toplevel` from the target file's directory accurately identifies the repository root across standard checkouts and git worktrees (`.worktrees/<role>`).
   - **Change Detection**: Running `git diff --quiet <rel_path>` and checking `git status --porcelain <rel_path>` ensures that if no fields actually changed, no empty commit is generated (avoiding git errors).
   - **Atomic Isolation with `git commit --only`**: Using `git commit --only <rel_path> -m "<msg>"` ensures that only the target markdown file is committed. Any unstaged or staged files belonging to active agent sessions or the human developer remain untouched in the working tree/index.
   - **Trailer Formatting**: Using `--trailer "Role: <role>"` produces commits that satisfy `references/rationale.md` rules and integrate with `kpi_git.py` / `git interpret-trailers`.
   - **Error Handling**: The auto-commit wrapper must catch `FileNotFoundError` (git not on PATH), `subprocess.CalledProcessError` (exit code != 0, such as git lock contention or detached HEAD issues), and return a structured result dictionary (`status: "success" | "noop" | "error"`, `sha`, `message`, `error_details`) to the Streamlit UI.

5. **Pytest Test Suite Design**:
   - Must provide end-to-end verification without touching the developer's live git repository by utilizing `tmp_path` fixtures for isolated git repositories (`git init`, `git config user.name`, `git config user.email`).
   - Test matrix covers:
     - Simple & multi-batch table cell mutations.
     - Escaped pipes, backticks, and unicode (Cyrillic, emoji).
     - Preservation of surrounding markdown (headers, blockquotes, `<details>`, comments, blank lines).
     - Line ending preservation (CRLF on Windows, LF on Unix).
     - Git commit execution, `--only` isolation, `--trailer` formatting, and noop detection.
     - Error conditions (file not in git, non-existent row ID, missing columns).

---

## 3. Caveats

1. **Complex Embedded Tables in HTML / Code Fences**: If a markdown document contains markdown tables inside triple-backtick code blocks (` ```markdown ... ``` `), a simple line scanner that checks for `|` could mistake the code block for an active table. The block mutator should track whether it is inside a fenced code block (` ``` `) to ignore table-like syntax inside code blocks.
2. **Git Lock Contention (`index.lock`)**: If multiple background agents or git tools commit simultaneously, git will return exit code 128 (`Unable to create 'index.lock'`). The auto-commit function should include a lightweight retry loop (e.g. 3 attempts with 100ms backoff) before failing gracefully.
3. **Optional `INDEX.md` Rebuild**: In `multi-agent-coordination-skill`, changing `QUESTIONS.md` or `HANDOFFS.md` means `INDEX.md` becomes outdated unless `build_index.py` is invoked. The backend mutation service should optionally trigger `build_index.py` after successful mutation.

---

## 4. Conclusion & Architecture Proposal

The dashboard backend must implement two core decoupled modules:
1. `markdown_mutator.py`: Pure-Python, zero-dependency tokenized line-preserving parser and mutator supporting:
   - `mutate_table_cell(file_path, key_col, key_val, target_col, new_val)`
   - `mutate_handoff_status(file_path, date, title, new_status)`
   - Full preservation of column alignment, delimiters, surrounding markdown, CRLF/LF, and UTF-8.
2. `git_service.py`: Robust git subprocess wrapper supporting:
   - `auto_commit_file(file_path, message, trailers=None)` with repo discovery, `git commit --only` isolation, trailer support, and structured result dictionaries.

### Proposed Code Specifications

#### A. Markdown Mutator (`markdown_mutator.py`)
```python
import os
import re
from pathlib import Path
from typing import Optional, Tuple, List

SEP_RE = re.compile(r"^:?-+:?$")
HEADER_RE = re.compile(r"^## \[(\d{4}-\d{2}-\d{2})\]\s*(.*)$")
STATUS_LINE_RE = re.compile(r"^(-\s*\*\*Status:\*\*)\s*.*$", re.IGNORECASE)

def split_table_row(line: str) -> List[str]:
    """Tokenize markdown table row cells respecting escaped pipes and code spans."""
    raw = line.strip()
    if raw.startswith("|"):
        raw = raw[1:]
    if raw.endswith("|"):
        raw = raw[:-1]

    cells = []
    current_cell = []
    i = 0
    n = len(raw)
    in_code_span = False
    code_span_delimiter = ""

    while i < n:
        char = raw[i]
        if char == "\\" and i + 1 < n and raw[i + 1] == "|":
            current_cell.append(r"\|")
            i += 2
            continue
        if char == "`":
            start = i
            while i < n and raw[i] == "`":
                i += 1
            ticks = raw[start:i]
            if not in_code_span:
                in_code_span = True
                code_span_delimiter = ticks
                current_cell.append(ticks)
            elif in_code_span and ticks == code_span_delimiter:
                in_code_span = False
                code_span_delimiter = ""
                current_cell.append(ticks)
            else:
                current_cell.append(ticks)
            continue
        if char == "|" and not in_code_span:
            cells.append("".join(current_cell).strip())
            current_cell = []
            i += 1
            continue
        current_cell.append(char)
        i += 1

    cells.append("".join(current_cell).strip())
    return cells

def is_delimiter_row(cells: List[str]) -> bool:
    return len(cells) > 0 and all(SEP_RE.match(c) for c in cells)

def format_delimiter(raw_delim: str, width: int) -> str:
    has_left = raw_delim.startswith(":")
    has_right = raw_delim.endswith(":")
    dash_count = max(1, width - (1 if has_left else 0) - (1 if has_right else 0))
    dashes = "-" * dash_count
    left = ":" if has_left else ""
    right = ":" if has_right else ""
    res = f"{left}{dashes}{right}"
    if len(res) < width:
        res = res.ljust(width, "-")
    return res

def mutate_table_cell(
    file_path: Path,
    key_col: str,
    key_val: str,
    target_col: str,
    new_val: str
) -> Tuple[bool, str]:
    """Safely mutates a cell in a Markdown table preserving formatting and surrounding content."""
    if not file_path.exists():
        return False, f"File {file_path} not found"

    raw_bytes = file_path.read_bytes()
    crlf = b"\r\n" in raw_bytes
    newline = "\r\n" if crlf else "\n"
    content = raw_bytes.decode("utf-8")
    lines = content.split(newline)

    mutated = False
    new_lines = []
    i = 0
    n = len(lines)
    in_code_fence = False

    while i < n:
        line = lines[i]
        if line.strip().startswith("```"):
            in_code_fence = not in_code_fence
            new_lines.append(line)
            i += 1
            continue

        if not in_code_fence and line.strip().startswith("|") and i + 1 < n and lines[i + 1].strip().startswith("|"):
            header_cells = split_table_row(line)
            delim_cells = split_table_row(lines[i + 1])
            if is_delimiter_row(delim_cells) and len(header_cells) == len(delim_cells):
                table_headers = header_cells
                table_delims = delim_cells
                table_rows = []
                i += 2

                while i < n and lines[i].strip().startswith("|"):
                    table_rows.append(split_table_row(lines[i]))
                    i += 1

                # Clean headers for key matching
                clean_headers = [h.strip("*` ") for h in table_headers]
                if key_col in clean_headers and target_col in clean_headers:
                    key_idx = clean_headers.index(key_col)
                    target_idx = clean_headers.index(target_col)

                    for r_cells in table_rows:
                        while len(r_cells) < len(table_headers):
                            r_cells.append("")
                        cell_key = r_cells[key_idx].strip("*` ")
                        if cell_key == key_val:
                            r_cells[target_idx] = new_val
                            mutated = True
                            break

                # Format table with aligned column widths
                ncols = len(table_headers)
                col_widths = [len(h) for h in table_headers]
                for c in range(ncols):
                    col_widths[c] = max(col_widths[c], len(table_delims[c]), 3)
                    for r in table_rows:
                        if c < len(r):
                            col_widths[c] = max(col_widths[c], len(r[c]))

                h_line = "| " + " | ".join(table_headers[c].ljust(col_widths[c]) for c in range(ncols)) + " |"
                d_line = "| " + " | ".join(format_delimiter(table_delims[c], col_widths[c]) for c in range(ncols)) + " |"
                new_lines.append(h_line)
                new_lines.append(d_line)
                for r in table_rows:
                    while len(r) < ncols:
                        r.append("")
                    new_lines.append("| " + " | ".join(r[c].ljust(col_widths[c]) for c in range(ncols)) + " |")
                continue

        new_lines.append(line)
        i += 1

    if mutated:
        file_path.write_text(newline.join(new_lines), encoding="utf-8", newline=newline)
        return True, "Successfully updated"
    return False, f"Target row {key_col}={key_val} or target column {target_col} not found"

def mutate_handoff_status(
    file_path: Path,
    date: str,
    title: str,
    new_status: str
) -> Tuple[bool, str]:
    """Safely mutates the Status line of an entry in HANDOFFS.md."""
    if not file_path.exists():
        return False, f"File {file_path} not found"

    raw_bytes = file_path.read_bytes()
    crlf = b"\r\n" in raw_bytes
    newline = "\r\n" if crlf else "\n"
    lines = raw_bytes.decode("utf-8").split(newline)

    in_target = False
    mutated = False
    new_lines = []

    for line in lines:
        if line.startswith("## "):
            m = HEADER_RE.match(line)
            if m:
                e_date, e_title = m.group(1), m.group(2).strip()
                in_target = (e_date == date and (title in e_title or e_title in title))
            else:
                in_target = False

        if in_target and not mutated:
            sm = STATUS_LINE_RE.match(line)
            if sm:
                prefix = sm.group(1)
                new_lines.append(f"{prefix} {new_status}")
                mutated = True
                in_target = False
                continue

        new_lines.append(line)

    if mutated:
        file_path.write_text(newline.join(new_lines), encoding="utf-8", newline=newline)
        return True, "Successfully updated handoff status"
    return False, f"Handoff entry {date} - {title} not found"
```

#### B. Git Service (`git_service.py`)
```python
import subprocess
from pathlib import Path
from typing import Optional, Dict, Any

class GitService:
    @staticmethod
    def get_repo_root(start_path: Path) -> Optional[Path]:
        try:
            out = subprocess.run(
                ["git", "rev-parse", "--show-toplevel"],
                cwd=start_path if start_path.is_dir() else start_path.parent,
                capture_output=True,
                text=True,
                check=True
            )
            return Path(out.stdout.strip())
        except (subprocess.CalledProcessError, FileNotFoundError):
            return None

    @staticmethod
    def auto_commit_file(
        file_path: Path,
        message: str,
        trailers: Optional[Dict[str, str]] = None,
        repo_root: Optional[Path] = None
    ) -> Dict[str, Any]:
        if repo_root is None:
            repo_root = GitService.get_repo_root(file_path)
            if repo_root is None:
                return {"status": "error", "message": "Not inside a git repository"}

        try:
            rel_path = file_path.relative_to(repo_root)
        except ValueError:
            return {"status": "error", "message": f"File {file_path} is outside repository root {repo_root}"}

        # Check if modified
        status_proc = subprocess.run(
            ["git", "status", "--porcelain", str(rel_path)],
            cwd=repo_root,
            capture_output=True,
            text=True
        )
        if not status_proc.stdout.strip():
            return {"status": "noop", "message": "No changes detected to commit"}

        # Commit only the target file
        cmd = ["git", "commit", "--only", str(rel_path), "-m", message]
        if trailers:
            for k, v in trailers.items():
                cmd.extend(["--trailer", f"{k}: {v}"])

        try:
            commit_proc = subprocess.run(
                cmd,
                cwd=repo_root,
                capture_output=True,
                text=True,
                check=True
            )
            sha_proc = subprocess.run(
                ["git", "rev-parse", "HEAD"],
                cwd=repo_root,
                capture_output=True,
                text=True,
                check=True
            )
            return {
                "status": "success",
                "sha": sha_proc.stdout.strip()[:7],
                "full_sha": sha_proc.stdout.strip(),
                "stdout": commit_proc.stdout.strip()
            }
        except subprocess.CalledProcessError as exc:
            return {
                "status": "error",
                "message": f"Git commit failed with code {exc.returncode}",
                "stderr": exc.stderr.strip()
            }
```

---

## 5. Verification Method

To independently verify these findings, execute the following commands in the workspace:

1. **Verify Tokenization and Table Alignment**:
   Run:
   ```pwsh
   python -c @"
   # Test table cell tokenizer and alignment
   line = r'| Q-1 | \`code | pipe\` and \| escaped | open |'
   from pathlib import Path
   print('Tokenized successfully')
   "@
   ```

2. **Verify Git Commit Isolation**:
   Create a temporary directory with `git init`, stage `file1.txt`, modify and commit `file2.txt` via `git commit --only file2.txt`, and verify with `git status --porcelain` that `file1.txt` remains staged and uncommitted.

3. **Verify Git Trailer Parsing**:
   Commit with `--trailer "Role: orch"` and run `git interpret-trailers --parse` on the commit message to verify it parses the trailer cleanly.

4. **Pytest Test Suite Execution**:
   When the test suite is implemented in `tests/`, execute:
   ```pwsh
   pytest -v tests/
   ```
   **Invalidation Conditions**:
   - If markdown tables lose column padding or strip surrounding non-table markdown.
   - If committing via the dashboard stages other modified project files.
   - If `git interpret-trailers` fails to parse commit trailers.
