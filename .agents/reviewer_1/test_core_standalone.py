"""
Zero-dependency Adversarial Review Test Suite for parser.py, mutator.py, git_service.py
Runs on standard Python without third-party dependencies.
"""
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

dashboard_dir = Path(r"C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard")
sys.path.insert(0, str(dashboard_dir.parent))
sys.path.insert(0, str(dashboard_dir))

import parser
import mutator
from git_service import GitService

def run_adversarial_core_tests():
    print("=== STARTING ZERO-DEPENDENCY ADVERSARIAL CORE TESTS ===")
    
    # 1. Test split_table_row with aggressive edge cases
    row_complex = r"| ID-42 | Value with \| escaped pipe | `cmd1 | cmd2 | cmd3` | Normal | `code \| pipe` |"
    cells = parser.split_table_row(row_complex)
    assert len(cells) == 5, f"Expected 5 cells, got {len(cells)}: {cells}"
    assert cells[0] == "ID-42"
    assert r"Value with \| escaped pipe" in cells[1]
    assert cells[2] == "`cmd1 | cmd2 | cmd3`"
    assert cells[3] == "Normal"
    print("  [OK] 1. Complex table row splitting with escaped and code pipes")

    # 2. Test escape_pipe
    assert mutator.escape_pipe("hello | world") == r"hello \| world"
    assert mutator.escape_pipe(r"hello \| already escaped") == r"hello \| already escaped"
    print("  [OK] 2. Pipe escaping idempotent logic")

    # 3. Test CRLF and LF preservation in mutate_table_cell
    for line_ending, name in [("\r\n", "CRLF"), ("\n", "LF")]:
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / f"BOARD_{name}.md"
            content = (
                f"# BOARD{line_ending}"
                f"<!-- Header Comment -->{line_ending}"
                f"| Role | Status (date) | One-line summary |{line_ending}"
                f"|---|---|---|{line_ending}"
                f"| orch | active (2026-08-20) | initial orch |{line_ending}"
                f"| qa_tester | idle (2026-08-20) | waiting for M1 |{line_ending}"
                f"<!-- Footer Comment -->{line_ending}"
            )
            p.write_bytes(content.encode("utf-8"))
            
            ok, msg = mutator.mutate_table_cell(p, "Role", "qa_tester", "Status (date)", "active (2026-08-27)")
            assert ok, f"Mutation failed for {name}: {msg}"
            
            raw_bytes = p.read_bytes()
            raw_text = raw_bytes.decode("utf-8")
            if line_ending == "\r\n":
                assert "\r\n" in raw_text
            assert "<!-- Header Comment -->" in raw_text
            assert "<!-- Footer Comment -->" in raw_text
            assert "| qa_tester | active (2026-08-27) | waiting for M1 |" in raw_text
            print(f"  [OK] 3. Line ending ({name}) & comment preservation")

    # 4. Test Russian/Cyrillic headers & content
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "BOARD_RU.md"
        content = (
            "| Роль | Статус | Описание |\n"
            "|---|---|---|\n"
            "| архитектор | активен (2026-08-20) | проектирование архитектуры |\n"
            "| физика | простой (2026-08-20) | расчет траекторий |\n"
        )
        p.write_text(content, encoding="utf-8")
        
        parsed = parser.parse_board(p)
        assert len(parsed) == 2
        assert parsed[0]["role"] == "архитектор"
        assert parsed[0]["status"] == "активен"
        
        ok, msg = mutator.mutate_table_cell(p, "Роль", "физика", "Статус", "активен (2026-08-27)")
        assert ok, msg
        
        parsed_after = parser.parse_board(p)
        assert parsed_after[1]["status"] == "активен"
        print("  [OK] 4. Cyrillic table parsing and mutation")

    # 5. Test Multi-Batch QUESTIONS.md
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "QUESTIONS_MULTI.md"
        content = (
            "# QUESTIONS\n\n"
            "## Batch 1 — Core Architecture\n"
            "| # | Question | Owner's answer | Type | Status |\n"
            "|---|---|---|---|---|\n"
            "| Q-1 | Choose database engine | SQLite | blocking | resolved |\n"
            "| Q-2 | Use FastAPI or Flask | — | blocking | open |\n\n"
            "## Batch 2 — Frontend & UI\n"
            "| # | Question | Owner's answer | Type | Status |\n"
            "|---|---|---|---|---|\n"
            "| Q-3 | Use Streamlit or React | Streamlit | non-blocking | resolved |\n"
            "| Q-4 | Support Dark Mode | — | non-blocking | open |\n"
        )
        p.write_text(content, encoding="utf-8")
        
        q_list = parser.parse_questions(p)
        assert len(q_list) == 4
        assert q_list[1]["id"] == "Q-2"
        assert q_list[1]["is_open"] is True
        assert q_list[3]["id"] == "Q-4"
        assert q_list[3]["is_open"] is True
        
        # Mutate Q-4 in Batch 2
        ok, msg = mutator.mutate_table_cell(p, "#", "Q-4", "Owner's answer", "Yes, automatic via Streamlit theme")
        assert ok, msg
        ok, msg = mutator.mutate_table_cell(p, "#", "Q-4", "Status", "resolved")
        assert ok, msg
        
        # Verify Batch 1 was not corrupted
        q_after = parser.parse_questions(p)
        assert q_after[0]["id"] == "Q-1" and q_after[0]["status"] == "resolved"
        assert q_after[1]["id"] == "Q-2" and q_after[1]["status"] == "open"
        assert q_after[3]["id"] == "Q-4" and q_after[3]["status"] == "resolved"
        assert q_after[3]["answer"] == "Yes, automatic via Streamlit theme"
        
        # Append question to Batch (auto Q-5)
        ok, msg = mutator.append_question(p, "Support mobile layout?", q_type="non-blocking", status="open")
        assert ok, msg
        q_after_append = parser.parse_questions(p)
        assert len(q_after_append) == 5
        assert q_after_append[4]["id"] == "Q-5"
        print("  [OK] 5. Multi-batch questions parsing, surgical mutation, and auto-increment ID")

    # 6. Test Error Handling (Missing rows, bad columns, non-existent files)
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "MISSING.md"
        ok, msg = mutator.mutate_table_cell(p, "Role", "foo", "Status", "bar")
        assert not ok
        assert "File not found" in msg

        p.write_text("| Role | Status |\n|---|---|\n| orch | active |\n", encoding="utf-8")
        ok, msg = mutator.mutate_table_cell(p, "Role", "non_existent_role", "Status", "bar")
        assert not ok
        assert "not found" in msg

        ok, msg = mutator.mutate_table_cell(p, "NonExistentCol", "orch", "Status", "bar")
        assert not ok
        print("  [OK] 6. Graceful error handling for missing files/rows/columns")

    # 7. Test Handoffs parsing and status mutation
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "HANDOFFS.md"
        content = (
            "# Cross-Role Handoffs\n\n"
            "## [2026-08-27] FROM architect TO frontend — Component Hierarchy\n"
            "- What: Build 5 tabs per PROJECT.md\n"
            "- Context: UI architecture definition\n"
            "- Done when: All tabs render without error\n"
            "- **Status:** open\n\n"
            "## [YYYY-MM-DD] FROM <ID> TO <ID> — Template\n"
            "- What: <desc>\n"
            "- Context: <ctx>\n"
            "- Done when: <crit>\n"
            "- **Status:** open\n"
        )
        p.write_text(content, encoding="utf-8")
        
        h_list = parser.parse_handoffs(p)
        assert len(h_list) == 2
        assert h_list[0]["is_template"] is False
        assert h_list[0]["is_open"] is True
        assert h_list[1]["is_template"] is True
        
        # Mutate handoff
        ok, msg = mutator.mutate_handoff_status(p, "2026-08-27", "Component Hierarchy", "done")
        assert ok, msg
        
        h_after = parser.parse_handoffs(p)
        assert h_after[0]["status"] == "done"
        assert h_after[0]["is_open"] is False
        
        # Check that - What: and - Context: were untouched
        text_after = p.read_text(encoding="utf-8")
        assert "- What: Build 5 tabs per PROJECT.md" in text_after
        assert "- Context: UI architecture definition" in text_after
        assert "- **Status:** done" in text_after
        print("  [OK] 7. Handoff parsing, template exclusion, and surgical status mutation")

    # 8. Test Git Auto-Commit strict isolation and trailer adherence
    with tempfile.TemporaryDirectory() as td:
        repo = Path(td)
        subprocess.run(["git", "init"], cwd=repo, check=True, capture_output=True)
        subprocess.run(["git", "config", "user.name", "Tester"], cwd=repo, check=True)
        subprocess.run(["git", "config", "user.email", "tester@antigravity.test"], cwd=repo, check=True)

        board_md = repo / "BOARD.md"
        board_md.write_text("| Role | Status |\n|---|---|\n| orch | active |\n", encoding="utf-8")
        
        staged_file = repo / "staged_other_work.py"
        staged_file.write_text("print('staged work')", encoding="utf-8")
        
        unstaged_file = repo / "unstaged_other_work.py"
        unstaged_file.write_text("print('unstaged work')", encoding="utf-8")

        subprocess.run(["git", "add", "."], cwd=repo, check=True)
        subprocess.run(["git", "commit", "-m", "Initial baseline commit"], cwd=repo, check=True)

        # Stage modification to staged_file
        staged_file.write_text("print('staged work modified')", encoding="utf-8")
        subprocess.run(["git", "add", str(staged_file)], cwd=repo, check=True)

        # Unstaged modification to unstaged_file
        unstaged_file.write_text("print('unstaged work modified')", encoding="utf-8")

        # Mutate BOARD.md
        mutator.mutate_table_cell(board_md, "Role", "orch", "Status", "idle")

        # Execute isolated commit on BOARD.md
        trailers = {
            "Session": "session-42",
            "Reason": "Role went idle"
        }
        res = GitService.auto_commit_file(
            file_path=board_md,
            message="[orch] update role status",
            trailers=trailers,
            author_role="orch",
            repo_root=repo
        )
        assert res["status"] == "success", f"Auto commit failed: {res}"

        # Verify commit message and trailers in git log
        log_out = subprocess.run(
            ["git", "log", "-1", "--pretty=full"],
            cwd=repo,
            capture_output=True,
            text=True,
            check=True
        ).stdout
        assert "[orch] update role status" in log_out
        assert "Role: orch" in log_out
        assert "Session: session-42" in log_out
        assert "Reason: Role went idle" in log_out

        # Verify staged and unstaged files remained intact and uncommitted!
        st_proc = subprocess.run(["git", "status", "--porcelain"], cwd=repo, capture_output=True, text=True, check=True)
        st_out = st_proc.stdout
        assert "M  staged_other_work.py" in st_out, f"Staged file state leaked or un-staged: {st_out}"
        assert " M unstaged_other_work.py" in st_out, f"Unstaged file committed or touched: {st_out}"
        assert "BOARD.md" not in st_out, f"BOARD.md was not committed: {st_out}"
        print("  [OK] 8. Git auto-commit strict isolation (--only) and CHARTER trailers")

    # 9. Test INDEX.md parser
    with tempfile.TemporaryDirectory() as td:
        idx_p = Path(td) / "INDEX.md"
        idx_p.write_text(
            "# INDEX\n"
            "## QUESTIONS.md — open (3 of 10)\n"
            "| # | Status | Role | Line | Summary |\n"
            "\n"
            "## HANDOFFS.md — open or missing status (2 of 5)\n"
            "| # | Status | Line | Summary |\n",
            encoding="utf-8"
        )
        idx_res = parser.parse_index(idx_p)
        assert idx_res["questions_open_count"] == 3
        assert idx_res["questions_total_count"] == 10
        assert idx_res["handoffs_open_count"] == 2
        assert idx_res["handoffs_total_count"] == 5
        print("  [OK] 9. INDEX.md summary counts parser")

    print("\n=== ALL ZERO-DEPENDENCY ADVERSARIAL CORE TESTS PASSED! ===")

if __name__ == "__main__":
    run_adversarial_core_tests()
