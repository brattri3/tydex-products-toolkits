# Handoff Report: Parser and Mutator Architecture for Multi-Agent Coordination

**Agent**: Explorer 2 (`teamwork_preview_explorer`)  
**Working Directory**: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_2`  
**Target Path**: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard`  
**Date**: 2026-08-27  

---

## 1. Observation

Direct observations from the target coordination files, existing tools, and architectural specifications:

### 1.1 `BOARD.md` Schema & Layout
- **File**: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\BOARD.md`
- **Lines 8–12**:
  ```markdown
  | Role | Status (date) | One-line summary |
  |---|---|---|
  | \<ID\> | active (YYYY-MM-DD) | what it's doing right now, in one line |
  | ORCH | active (YYYY-MM-DD) | coordination status |
  ```
- **Observations**:
  - The table has 3 canonical columns: `Role`, `Status (date)`, `One-line summary`.
  - The `Status (date)` field typically combines status keywords (`active`, `idle`, `stale`, `paused`) and an ISO date in parentheses (e.g. `active (2026-08-27)`).
  - The file contains markdown instructions before and after the table (lines 1–7, lines 13–16) that must remain untouched during role updates.

### 1.2 `QUESTIONS.md` Schema & Layout
- **File**: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\QUESTIONS.md`
- **Lines 20–26**:
  ```markdown
  ## Example batch — replace with your project's first real batch

  | # | Question | Owner's answer | Type | Status |
  |---|---|---|---|---|
  | Q-1 | *(example)* Should X or Y? | *(owner's actual answer, verbatim)* | blocking | resolved |
  | Q-2 | *(example)* Non-blocking question with a default | Took default `<D>` because `<reason>` | non-blocking | resolved |
  ```
- **Observations**:
  - Standard columns: `#` (ID), `Question`, `Owner's answer`, `Type` (`blocking` | `non-blocking`), `Status` (`open` | `resolved`).
  - May have multiple batch sections (`## Batch Title`) and descriptive text below tables (`### Follow-ups a resolved question implies`).
  - Contains inline markdown formatting (`*(example)*`, `` `<D>` ``) and potential pipes inside formulas or code spans.

### 1.3 `HANDOFFS.md` Schema & Layout
- **File**: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\HANDOFFS.md`
- **Lines 10–15 & 35–41**:
  ```markdown
  ## [ISO-date] FROM <ID> TO <ID> — title
  - What: the specific ask.
  - Context: links, why this is needed.
  - Done when: a checkable completion criterion.
  - **Status:** open|taken|done
  ```
  ```markdown
  ## [template]
  ## [YYYY-MM-DD] FROM A TO B — example: need a shared cache added to the core module
  - What: describe the specific change needed in the other role's zone.
  - Context: why this role can't just do it itself (zone boundary), links to relevant code.
  - Done when: a concrete, checkable criterion — not "looks right."
  - **Status:** open
  ```
- **Observations**:
  - Header structure: `## [<date>] FROM <from_role> TO <to_role> — <title>` (uses em-dash `—`, en-dash `–`, or hyphen `-`).
  - Strict status bullet line: `- **Status:** open|taken|done`.
  - Closing an entry requires updating only the `- **Status:** ` line in-place (`open` -> `done` or `open` -> `taken`).
  - Must filter out template markers (`[template]`, `[YYYY-MM-DD]`).

### 1.4 `build_index.py` Existing Parsing Logic
- **File**: `C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\build_index.py`
- **Lines 32–47**:
  ```python
  SEP_RE = re.compile(r"^:?-+:?$")
  STATUS_RE = re.compile(r"\*\*Status:?\*\*:?\s*`?([^`\n().]*)", re.IGNORECASE)
  HEADER_RE = re.compile(r"^## \[(\d{4}-\d{2}-\d{2})\]\s*(.*)$")

  def split_row(line):
      # `\|` inside inline code (e.g. an escaped pipe in a formula) is not a column separator.
      protected = line.strip("|").replace(r"\|", "\x00")
      return [c.replace("\x00", "|").strip() for c in protected.split("|")]
  ```
- **Observations**:
  - `build_index.py` uses regexes `SEP_RE`, `STATUS_RE`, `HEADER_RE` and protects escaped pipes `\|` with placeholder `\x00` before splitting.
  - When mutating, our parser/mutator must be fully compatible with `build_index.py` so that mutated files continue to produce 100% valid index outputs.

### 1.5 Git Worktree Porcelain Output
- `git worktree list --porcelain` emits blocks separated by blank lines:
  ```
  worktree C:/path/to/worktree
  HEAD 0123456789abcdef...
  branch refs/heads/main
  ```

---

## 2. Logic Chain

```
Observation 1.1-1.3 (Strict Markdown Structure)
    + Observation 1.4 (build_index.py Regex Requirements)
    + Cross-Platform Constraints (Windows CRLF vs Unix LF, UTF-8 Cyrillic/Emojis)
--------------------------------------------------------------------------------
--> STEP 1: Reject AST / Markdown Re-serialization
    Traditional Markdown AST parsers (mistletoe, markdown-it, mistune, etc.) re-emit markdown
    by rewriting the entire file AST. This destroys HTML/Markdown comments (`<!-- -->`), modifies
    blank line spacing, rewraps text, alters column alignments, converts CRLF/LF, and alters custom
    headers.
    --> Pure-Python line-oriented tokenization & surgical mutation is mandatory.

--> STEP 2: Line-Preserving Table Parsing & Cell Mutation Algorithm
    - Read file with `open(path, 'r', encoding='utf-8', newline='')` to preserve exact line endings.
    - Tokenize lines: identify header row, separator row, and data rows by checking `|` boundaries.
    - Parse cells with escaped pipe protection (`\|` -> protected placeholder).
    - To mutate a cell:
      1. Find target line index `L` matching `row[key_col] == key_val`.
      2. If `new_val` contains literal `|`, escape it to `\|`.
      3. Replace only the target column cell in line `L`.
      4. Format the line as `| col_1 | col_2 | ... |` retaining original line ending (`\r\n` or `\n`).
      5. Replace ONLY `lines[L]` in the array.
      6. Write back using `open(path, 'w', encoding='utf-8', newline='')`.
      --> Result: Zero byte alterations outside the modified line.

--> STEP 3: Line-Preserving Handoff Section Mutation Algorithm
    - Locate handoff block by scanning for `## [<date>] ... <title>`.
    - Find the `- **Status:** <status>` line inside that block boundary.
    - Replace the status value while preserving leading indentation, `- **Status:** `, and line ending.
    - Write back with `newline=''`.
    - To append handoff: construct strictly formatted 5-line block and append with proper blank line separation.

--> STEP 4: UTF-8 & Newline Cross-Platform Integrity
    - Explicit `encoding='utf-8'` ensures Cyrillic (`Статус`, `активен`), emojis (`✅`, `❌`), em-dashes (`—`), and unicode math are never corrupted.
    - Explicit `newline=''` in both `open(..., 'r')` and `open(..., 'w')` disables Python's universal newline translation on Windows, preventing accidental `\n` <-> `\r\n` churn.
```

---

## 3. Caveats

1. **Table Schema Drift**: While `BOARD.md` standard is `Role | Status (date) | One-line summary`, some user tables might use `Role | Status | Date | Summary` or `Роль | Статус`. The parser must match headers case-insensitively and support column mapping fallbacks.
2. **Multiple Tables in `QUESTIONS.md`**: Files can have multiple question tables across multiple sections (`## Batch 1`, `## Batch 2`). `mutate_table_cell` must scan all tables in the file until the matching row key is found.
3. **Escaped Pipes vs Backtick Spans**: In markdown, pipes inside code spans (e.g. `` `a | b` ``) might not be backslash-escaped by users. The tokenizer must track backtick quotes to prevent false column splitting.
4. **Handoff Title Em-dashes vs Hyphens**: Users frequently write `FROM A TO B — title` (em-dash `\u2014`), `FROM A TO B – title` (en-dash `\u2013`), or `FROM A TO B - title` (hyphen). Matching regex must accept any dash variant.
5. **Template Filtering**: `HANDOFFS.md` includes a template section `## [template]` or `## [YYYY-MM-DD]`. The parser must flag or exclude template entries so they don't appear as actionable items in the dashboard.

---

## 4. Conclusion & Algorithmic Blueprint

Below is the definitive algorithmic specification and design for `parser.py` and `mutator.py`.

### 4.1 Architecture of `parser.py`

```python
"""
parser.py - Safe, robust, tokenized parser for coordination files and git worktrees.
Preserves formatting, handles escaped pipes, unicode/Cyrillic, and CRLF/LF.
"""
from pathlib import Path
import re
import subprocess
from typing import Any, Dict, List, Optional, Tuple

SEP_RE = re.compile(r"^:?-+:?$")
STATUS_RE = re.compile(r"\*\*Status:?\*\*:?\s*`?([^`\n().]*)", re.IGNORECASE)
HEADER_RE = re.compile(r"^##\s+\[([^\]]+)\]\s*(?:FROM\s+(\S+)\s+TO\s+(\S+)\s*[-—–]\s*)?(.*)$", re.IGNORECASE)


def split_table_row(line: str) -> List[str]:
    """Splits a markdown table row into cells, handling escaped pipes \| and backtick spans."""
    content = line.strip()
    if content.startswith("|"):
        content = content[1:]
    if content.endswith("|"):
        content = content[:-1]
    
    cells: List[str] = []
    current: List[str] = []
    in_code = False
    i = 0
    n = len(content)
    while i < n:
        c = content[i]
        if c == "\\" and i + 1 < n and content[i + 1] == "|":
            current.append(r"\|")
            i += 2
        elif c == "`":
            in_code = not in_code
            current.append(c)
            i += 1
        elif c == "|" and not in_code:
            cells.append("".join(current).strip())
            current = []
            i += 1
        else:
            current.append(c)
            i += 1
    cells.append("".join(current).strip())
    return cells


def parse_board(path: Path) -> List[Dict[str, Any]]:
    """Parses BOARD.md into role status records."""
    if not path.exists():
        return []
    with open(path, "r", encoding="utf-8", newline="") as f:
        lines = f.readlines()
    
    rows: List[Dict[str, Any]] = []
    headers: Optional[List[str]] = None
    
    for idx, raw in enumerate(lines, start=1):
        line = raw.strip()
        if not line.startswith("|"):
            headers = None
            continue
        cells = split_table_row(line)
        if all(SEP_RE.match(c) for c in cells):
            continue
        if headers is None:
            # Check if this is the header row
            if any(h.lower() in ("role", "роль", "id", "status", "статус") for h in cells):
                headers = cells
                continue
        else:
            row_dict = dict(zip(headers, cells))
            role = row_dict.get("Role") or row_dict.get("роль") or row_dict.get("ID") or cells[0]
            if not role or role.startswith("<"):
                continue  # skip placeholder template
            status_date = row_dict.get("Status (date)") or row_dict.get("Status") or (cells[1] if len(cells) > 1 else "")
            summary = row_dict.get("One-line summary") or row_dict.get("Summary") or (cells[2] if len(cells) > 2 else "")
            
            # Extract status keyword and date
            status_match = re.match(r"^([A-Za-zА-Яа-я0-9_-]+)(?:\s*\(([^)]+)\))?", status_date.strip())
            status = status_match.group(1) if status_match else status_date.strip()
            date = status_match.group(2) if (status_match and status_match.group(2)) else ""
            
            rows.append({
                "role": role.strip("`* "),
                "status": status.strip(),
                "date": date.strip(),
                "status_date": status_date.strip(),
                "summary": summary.strip(),
                "line": idx,
                "raw_cells": row_dict
            })
    return rows


def parse_questions(path: Path) -> List[Dict[str, Any]]:
    """Parses QUESTIONS.md across all tables."""
    if not path.exists():
        return []
    with open(path, "r", encoding="utf-8", newline="") as f:
        lines = f.readlines()
    
    questions: List[Dict[str, Any]] = []
    headers: Optional[List[str]] = None
    
    for idx, raw in enumerate(lines, start=1):
        line = raw.strip()
        if not line.startswith("|"):
            headers = None
            continue
        cells = split_table_row(line)
        if all(SEP_RE.match(c) for c in cells):
            continue
        if headers is None:
            if cells and (cells[0] in ("#", "ID", "№") or "question" in [c.lower() for c in cells]):
                headers = cells
                continue
        else:
            row_dict = dict(zip(headers, cells))
            qid = (row_dict.get("#") or row_dict.get("ID") or row_dict.get("№") or cells[0]).strip("`* ")
            if not qid:
                continue
            question = (row_dict.get("Question") or row_dict.get("Вопрос") or (cells[1] if len(cells) > 1 else "")).replace(r"\|", "|")
            answer = (row_dict.get("Owner's answer") or row_dict.get("Answer") or row_dict.get("Ответ") or (cells[2] if len(cells) > 2 else "")).replace(r"\|", "|")
            q_type = row_dict.get("Type") or row_dict.get("Тип") or (cells[3] if len(cells) > 3 else "blocking")
            status = row_dict.get("Status") or row_dict.get("Статус") or (cells[4] if len(cells) > 4 else "open")
            who = row_dict.get("Role") or row_dict.get("To") or ""
            
            questions.append({
                "id": qid,
                "question": question.strip(),
                "answer": answer.strip(),
                "type": q_type.strip(),
                "status": status.strip("`* "),
                "who": who.strip(),
                "line": idx,
                "raw_cells": row_dict
            })
    return questions


def parse_handoffs(path: Path) -> List[Dict[str, Any]]:
    """Parses HANDOFFS.md into structured entry blocks."""
    if not path.exists():
        return []
    with open(path, "r", encoding="utf-8", newline="") as f:
        lines = f.readlines()
    
    entries: List[Dict[str, Any]] = []
    cur: Optional[Dict[str, Any]] = None
    
    for idx, raw in enumerate(lines, start=1):
        line = raw.rstrip("\r\n")
        m = HEADER_RE.match(line)
        if m:
            if cur:
                entries.append(cur)
            date_str = m.group(1).strip()
            from_role = m.group(2) or ""
            to_role = m.group(3) or ""
            title = m.group(4).strip()
            is_tmpl = "template" in date_str.lower() or "YYYY-MM-DD" in date_str or "<ID>" in line
            cur = {
                "date": date_str,
                "from_role": from_role,
                "to_role": to_role,
                "title": title,
                "what": "",
                "context": "",
                "done_when": "",
                "status": None,
                "start_line": idx,
                "status_line": None,
                "is_template": is_tmpl
            }
            continue
        
        if cur is not None:
            sm = STATUS_RE.search(line)
            if sm:
                cur["status"] = sm.group(1).strip("` ")
                cur["status_line"] = idx
            elif line.strip().startswith("- What:"):
                cur["what"] = line.strip()[7:].strip()
            elif line.strip().startswith("- Context:"):
                cur["context"] = line.strip()[10:].strip()
            elif line.strip().startswith("- Done when:"):
                cur["done_when"] = line.strip()[12:].strip()
    
    if cur:
        entries.append(cur)
    
    for e in entries:
        if e["status"] is None:
            e["status"] = "missing"
        e["is_open"] = e["status"].lower() in ("open", "taken", "missing", "in_progress")
        
    return entries


def parse_index(path: Path) -> Dict[str, Any]:
    """Parses INDEX.md summary information."""
    if not path.exists():
        return {
            "questions_open_count": 0,
            "questions_total_count": 0,
            "handoffs_open_count": 0,
            "handoffs_total_count": 0,
            "questions_open": [],
            "handoffs_open": [],
            "questions_closed": [],
            "handoffs_closed": []
        }
    with open(path, "r", encoding="utf-8", newline="") as f:
        content = f.read()
    
    # Extract counts from markdown headers e.g. '## QUESTIONS.md — open (1 of 3)'
    q_match = re.search(r"## QUESTIONS\.md\s*[-—–]\s*open\s*\((\d+)\s+of\s+(\d+)\)", content, re.IGNORECASE)
    h_match = re.search(r"## HANDOFFS\.md\s*[-—–]\s*(?:open|missing)[^(]*\((\d+)\s+of\s+(\d+)\)", content, re.IGNORECASE)
    
    q_open_cnt = int(q_match.group(1)) if q_match else 0
    q_tot_cnt = int(q_match.group(2)) if q_match else 0
    h_open_cnt = int(h_match.group(1)) if h_match else 0
    h_tot_cnt = int(h_match.group(2)) if h_match else 0
    
    return {
        "questions_open_count": q_open_cnt,
        "questions_total_count": q_tot_cnt,
        "handoffs_open_count": h_open_cnt,
        "handoffs_total_count": h_tot_cnt,
        "raw_content": content
    }


def parse_worktrees(repo_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    """Runs git worktree list --porcelain and returns structured worktree records."""
    cwd = str(repo_path) if repo_path else "."
    try:
        res = subprocess.run(
            ["git", "worktree", "list", "--porcelain"],
            cwd=cwd,
            capture_output=True,
            text=True,
            check=True
        )
        output = res.stdout
    except Exception:
        return []
    
    worktrees: List[Dict[str, Any]] = []
    current: Dict[str, Any] = {}
    for line in output.splitlines():
        line = line.strip()
        if not line:
            if current:
                worktrees.append(current)
                current = {}
            continue
        parts = line.split(" ", 1)
        key = parts[0]
        val = parts[1] if len(parts) > 1 else ""
        if key == "worktree":
            current["worktree"] = val
            current["bare"] = False
            current["locked"] = False
            current["prunable"] = False
        elif key == "HEAD":
            current["head"] = val
        elif key == "branch":
            current["branch"] = val.replace("refs/heads/", "")
        elif key == "bare":
            current["bare"] = True
        elif key == "locked":
            current["locked"] = True
        elif key == "prunable":
            current["prunable"] = True
    if current:
        worktrees.append(current)
    return worktrees
```

---

### 4.2 Architecture of `mutator.py`

```python
"""
mutator.py - Line-preserving, non-destructive mutator for Markdown tables and handoffs.
Preserves CRLF/LF line endings, escaped pipes, comments, and column formatting.
"""
from datetime import datetime
from pathlib import Path
import re
from typing import List, Optional, Tuple

from .parser import SEP_RE, split_table_row, HEADER_RE, STATUS_RE


def escape_pipe(text: str) -> str:
    """Ensures pipe characters in table cells are properly escaped as \|."""
    # Escape pipes that are not already preceded by a backslash
    return re.sub(r"(?<!\\)\|", r"\|", text)


def format_table_row(cells: List[str], line_ending: str = "\n") -> str:
    """Formats a list of cell values into a standard markdown table row with trailing line ending."""
    escaped_cells = [escape_pipe(c.strip()) for c in cells]
    return f"| {' | '.join(escaped_cells)} |{line_ending}"


def mutate_table_cell(
    file_path: Path,
    key_col: str,
    key_val: str,
    target_col: str,
    new_val: str
) -> Tuple[bool, str]:
    """
    Line-preserving table cell mutator.
    Finds row where row[key_col] == key_val and updates target_col to new_val.
    """
    if not file_path.exists():
        return False, f"File not found: {file_path}"
    
    with open(file_path, "r", encoding="utf-8", newline="") as f:
        lines = f.readlines()
    
    headers: Optional[List[str]] = None
    target_line_idx: Optional[int] = None
    target_col_idx: Optional[int] = None
    matched_cells: Optional[List[str]] = None
    
    key_col_clean = key_col.strip().lower()
    target_col_clean = target_col.strip().lower()
    key_val_clean = key_val.strip().lower()
    
    for idx, raw in enumerate(lines):
        line = raw.strip()
        if not line.startswith("|"):
            headers = None
            continue
        cells = split_table_row(line)
        if all(SEP_RE.match(c) for c in cells):
            continue
        
        if headers is None:
            # Check for header row match
            headers = cells
            # Find column indices
            header_map = {h.strip().lower(): i for i, h in enumerate(headers)}
            if key_col_clean in header_map and target_col_clean in header_map:
                key_col_idx = header_map[key_col_clean]
                curr_target_col_idx = header_map[target_col_clean]
            else:
                # Column names might not match in this table
                headers = None
                continue
        else:
            if len(cells) <= max(key_col_idx, curr_target_col_idx):
                continue
            row_key_val = cells[key_col_idx].strip("`* ").lower()
            if row_key_val == key_val_clean:
                target_line_idx = idx
                target_col_idx = curr_target_col_idx
                matched_cells = cells
                break
    
    if target_line_idx is None or target_col_idx is None or matched_cells is None:
        return False, f"Row with {key_col}='{key_val}' and column '{target_col}' not found"
    
    # Extract line ending from the target line
    orig_line = lines[target_line_idx]
    line_ending = "\r\n" if orig_line.endswith("\r\n") else "\n"
    
    # Mutate the cell
    matched_cells[target_col_idx] = new_val.strip()
    
    # Format and replace only this line
    new_line = format_table_row(matched_cells, line_ending=line_ending)
    lines[target_line_idx] = new_line
    
    with open(file_path, "w", encoding="utf-8", newline="") as f:
        f.writelines(lines)
    
    return True, f"Updated row '{key_val}' column '{target_col}' in {file_path.name}"


def mutate_handoff_status(
    file_path: Path,
    date: str,
    title: str,
    new_status: str
) -> Tuple[bool, str]:
    """
    Line-preserving status mutator for HANDOFFS.md.
    Locates entry by date + title and updates the - **Status:** line in place.
    """
    if not file_path.exists():
        return False, f"File not found: {file_path}"
    
    with open(file_path, "r", encoding="utf-8", newline="") as f:
        lines = f.readlines()
    
    entry_start: Optional[int] = None
    target_status_line: Optional[int] = None
    
    date_clean = date.strip().lower()
    title_clean = title.strip().lower()
    
    for idx, raw in enumerate(lines):
        line = raw.rstrip("\r\n")
        m = HEADER_RE.match(line)
        if m:
            if entry_start is not None and target_status_line is not None:
                # Found the status in previous entry
                break
            entry_date = m.group(1).strip().lower()
            entry_title = m.group(4).strip().lower()
            # Match date and title (substring match supported for resilience)
            if entry_date == date_clean and (title_clean in entry_title or entry_title in title_clean):
                entry_start = idx
                target_status_line = None
            else:
                entry_start = None
            continue
        
        if entry_start is not None:
            sm = STATUS_RE.search(line)
            if sm:
                target_status_line = idx
                break
    
    if target_status_line is None:
        return False, f"Handoff entry '{date}' - '{title}' status line not found"
    
    orig_line = lines[target_status_line]
    line_ending = "\r\n" if orig_line.endswith("\r\n") else "\n"
    
    # Extract leading whitespace if any
    leading_ws = len(orig_line) - len(orig_line.lstrip())
    indent = orig_line[:leading_ws]
    
    new_line = f"{indent}- **Status:** {new_status.strip()}{line_ending}"
    lines[target_status_line] = new_line
    
    with open(file_path, "w", encoding="utf-8", newline="") as f:
        f.writelines(lines)
    
    return True, f"Updated handoff '{title}' status to '{new_status}'"


def append_question(
    file_path: Path,
    question: str,
    q_type: str = "blocking",
    status: str = "open",
    qid: Optional[str] = None,
    answer: str = "—"
) -> Tuple[bool, str]:
    """Appends a new question to QUESTIONS.md with auto-generated Q-ID."""
    if not file_path.exists():
        return False, f"File not found: {file_path}"
    
    with open(file_path, "r", encoding="utf-8", newline="") as f:
        lines = f.readlines()
    
    line_ending = "\r\n" if any(l.endswith("\r\n") for l in lines) else "\n"
    
    # Find last question table and auto-generate ID if needed
    max_id_num = 0
    last_table_row_idx: Optional[int] = None
    
    for idx, raw in enumerate(lines):
        line = raw.strip()
        if line.startswith("|"):
            cells = split_table_row(line)
            if cells and not all(SEP_RE.match(c) for c in cells) and not cells[0] in ("#", "ID"):
                last_table_row_idx = idx
                m = re.search(r"Q-(\d+)", cells[0])
                if m:
                    max_id_num = max(max_id_num, int(m.group(1)))
    
    assigned_id = qid if qid else f"Q-{max_id_num + 1}"
    row_cells = [assigned_id, question, answer, q_type, status]
    new_row_str = format_table_row(row_cells, line_ending=line_ending)
    
    if last_table_row_idx is not None:
        lines.insert(last_table_row_idx + 1, new_row_str)
    else:
        # Append table header + row at end of file
        table_header = f"{line_ending}| # | Question | Owner's answer | Type | Status |{line_ending}|---|---|---|---|---|{line_ending}"
        lines.append(table_header)
        lines.append(new_row_str)
    
    with open(file_path, "w", encoding="utf-8", newline="") as f:
        f.writelines(lines)
    
    return True, f"Appended question {assigned_id}"


def append_handoff(
    file_path: Path,
    from_role: str,
    to_role: str,
    title: str,
    what: str,
    context: str,
    done_when: str,
    status: str = "open",
    date: Optional[str] = None
) -> Tuple[bool, str]:
    """Appends a new handoff entry to HANDOFFS.md in strict CHARTER format."""
    if not file_path.exists():
        return False, f"File not found: {file_path}"
    
    with open(file_path, "r", encoding="utf-8", newline="") as f:
        lines = f.readlines()
    
    line_ending = "\r\n" if any(l.endswith("\r\n") for l in lines) else "\n"
    date_str = date if date else datetime.now().strftime("%Y-%m-%d")
    
    block = [
        f"{line_ending}## [{date_str}] FROM {from_role.strip()} TO {to_role.strip()} — {title.strip()}{line_ending}",
        f"- What: {what.strip()}{line_ending}",
        f"- Context: {context.strip()}{line_ending}",
        f"- Done when: {done_when.strip()}{line_ending}",
        f"- **Status:** {status.strip()}{line_ending}"
    ]
    
    lines.extend(block)
    
    with open(file_path, "w", encoding="utf-8", newline="") as f:
        f.writelines(lines)
    
    return True, f"Appended handoff [{date_str}] FROM {from_role} TO {to_role}"
```

---

## 5. Verification Method

### 5.1 Comprehensive Test Matrix for Pytest (`tests/test_mutator.py` & `tests/test_parser.py`)

1. **Test `test_parse_and_mutate_board_preserves_comments_and_formatting`**:
   - Create mock `BOARD.md` containing comments `<!-- intro -->`, header `# BOARD`, a table with 3 roles, and trailing footnotes.
   - Mutate `Status (date)` of `ORCH` from `active (2026-08-20)` to `active (2026-08-27)`.
   - **Assertion**: Only line 11 changed. Comments, headers, footnotes, and whitespace are byte-identical.
2. **Test `test_escaped_pipe_handling_in_table_cells`**:
   - Table cell with `formula \|x\|` or code `` `a \| b` ``.
   - Mutate another cell in the same row.
   - **Assertion**: Escaped pipes remain `\|`, no additional columns are created, and `split_table_row` returns exact column count.
3. **Test `test_mutate_with_pipe_in_new_value_auto_escapes`**:
   - Mutate `One-line summary` to `"Choice A | Choice B"`.
   - **Assertion**: Mutator converts `|` to `\|`. Written line has proper column count.
4. **Test `test_crlf_preservation` and `test_lf_preservation`**:
   - Create file with `\r\n`. Mutate cell. Assert all line endings in file are still `\r\n`.
   - Create file with `\n`. Mutate cell. Assert all line endings in file are still `\n`.
5. **Test `test_utf8_cyrillic_and_emojis`**:
   - File with Cyrillic headers `| Роль | Статус |` and values `| ОРК | активен |` and emojis `✅ 🚀`.
   - Mutate status to `завершен`.
   - **Assertion**: File content decodes cleanly as UTF-8 with zero mojibake/corruption.
6. **Test `test_mutate_handoff_status_transitions`**:
   - Test transitions `open` -> `taken`, `taken` -> `done`, `done` -> `open`.
   - Verify bullet `- **Status:** taken` is updated without changing `- What:`, `- Context:`, `- Done when:`.
7. **Test `test_build_index_compatibility`**:
   - Run `build_index.py --out INDEX.md` on mutated files.
   - Verify index generation succeeds with correct counts.

### 5.2 Invalidation Conditions
- Any AST modification that rewrites untouched lines in the markdown file.
- Any failure to preserve escaped pipes `\|` resulting in split column counts.
- Any line ending conversion from LF to CRLF or vice versa during write operations.
