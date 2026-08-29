"""
Verification script for worker_1 core implementations:
parser.py, mutator.py, git_service.py
"""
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

def test_split_table_row():
    # 1. Escaped pipe inside cell
    line1 = r"| Q-1 | Formula \|x\| | `a | b` | blocking | open |"
    c1 = parser.split_table_row(line1)
    assert len(c1) == 5, f"Expected 5 cells, got {len(c1)}: {c1}"
    assert c1[0] == "Q-1"
    assert r"Formula \|x\|" in c1[1]
    assert c1[2] == "`a | b`"
    assert c1[3] == "blocking"
    assert c1[4] == "open"
    print("[PASS] test_split_table_row passed")

def test_board_parsing_and_mutation():
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "BOARD.md"
        content = (
            "# BOARD — one line per role, at a glance\r\n"
            "\r\n"
            "<!-- intro comment -->\r\n"
            "| Role | Status (date) | One-line summary |\r\n"
            "|---|---|---|\r\n"
            "| ORCH | active (2026-08-20) | coordination status |\r\n"
            "| frontend | idle (2026-08-20) | UI in progress |\r\n"
            "| physics | active (2026-08-20) | math core |\r\n"
            "\r\n"
            "<!-- footer comment -->\r\n"
        )
        p.write_bytes(content.encode("utf-8"))

        # Parse
        roles = parser.parse_board(p)
        assert len(roles) == 3
        assert roles[0]["role"] == "ORCH"
        assert roles[0]["status"] == "active"
        assert roles[0]["date"] == "2026-08-20"
        assert roles[1]["role"] == "frontend"
        assert roles[1]["status"] == "idle"

        # Mutate
        ok, msg = mutator.mutate_table_cell(p, "Role", "frontend", "Status (date)", "active (2026-08-27)")
        assert ok, msg
        ok, msg = mutator.mutate_table_cell(p, "Role", "frontend", "One-line summary", "UI with Canvas | WebGL")
        assert ok, msg

        # Verify file content
        raw = p.read_bytes().decode("utf-8")
        assert "\r\n" in raw
        assert "<!-- intro comment -->" in raw
        assert "<!-- footer comment -->" in raw
        assert "| frontend | active (2026-08-27) | UI with Canvas \\| WebGL |" in raw

        # Re-parse
        roles_after = parser.parse_board(p)
        assert roles_after[1]["status"] == "active"
        assert roles_after[1]["date"] == "2026-08-27"
        assert "UI with Canvas | WebGL" in roles_after[1]["summary"] or "UI with Canvas \\| WebGL" in roles_after[1]["summary"]
        print("[PASS] test_board_parsing_and_mutation passed")

def test_questions_parsing_and_mutation():
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "QUESTIONS.md"
        content = (
            "# QUESTIONS\n\n"
            "## Batch 1 — Core Decisions\n\n"
            "| # | Question | Owner's answer | Type | Status |\n"
            "|---|---|---|---|---|\n"
            "| Q-1 | Choose schema A or B? | — | blocking | open |\n"
            "| Q-2 | Non-blocking question | Took default | non-blocking | resolved |\n"
        )
        p.write_text(content, encoding="utf-8")

        # Parse
        q_list = parser.parse_questions(p)
        assert len(q_list) == 2
        assert q_list[0]["id"] == "Q-1"
        assert q_list[0]["is_open"] is True
        assert q_list[0]["is_blocking"] is True

        # Mutate Status & Answer
        ok, msg = mutator.mutate_table_cell(p, "#", "Q-1", "Status", "resolved")
        assert ok, msg
        ok, msg = mutator.mutate_table_cell(p, "#", "Q-1", "Owner's answer", "Decided on Schema A")
        assert ok, msg

        q_after = parser.parse_questions(p)
        assert q_after[0]["status"] == "resolved"
        assert q_after[0]["answer"] == "Decided on Schema A"
        assert q_after[0]["is_open"] is False

        # Append new question
        ok, msg = mutator.append_question(p, "New question text?", q_type="blocking", status="open")
        assert ok, msg
        q_after_append = parser.parse_questions(p)
        assert len(q_after_append) == 3
        assert q_after_append[2]["id"] == "Q-3"
        assert q_after_append[2]["question"] == "New question text?"
        print("[PASS] test_questions_parsing_and_mutation passed")

def test_handoffs_parsing_and_mutation():
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "HANDOFFS.md"
        content = (
            "# HANDOFFS\n\n"
            "## [2026-08-27] FROM physics TO frontend — Trajectory Preview\n"
            "- What: Add Canvas overlay.\n"
            "- Context: Physics exposes vector tuples.\n"
            "- Done when: 60fps trajectory rendered.\n"
            "- **Status:** open\n\n"
            "## [2026-08-26] FROM frontend TO qa_tester — UI Test Plan\n"
            "- What: Write E2E test plan.\n"
            "- Context: Need UI coverage.\n"
            "- Done when: Merged in tests/.\n"
            "- **Status:** done\n"
        )
        p.write_text(content, encoding="utf-8")

        # Parse
        h_list = parser.parse_handoffs(p)
        assert len(h_list) == 2
        assert h_list[0]["title"] == "Trajectory Preview"
        assert h_list[0]["from_role"] == "physics"
        assert h_list[0]["to_role"] == "frontend"
        assert h_list[0]["status"] == "open"
        assert h_list[0]["is_open"] is True

        # Mutate status open -> taken
        ok, msg = mutator.mutate_handoff_status(p, "2026-08-27", "Trajectory Preview", "taken")
        assert ok, msg
        h_after1 = parser.parse_handoffs(p)
        assert h_after1[0]["status"] == "taken"
        assert h_after1[0]["is_open"] is True

        # Mutate status taken -> done
        ok, msg = mutator.mutate_handoff_status(p, "2026-08-27", "Trajectory Preview", "done")
        assert ok, msg
        h_after2 = parser.parse_handoffs(p)
        assert h_after2[0]["status"] == "done"
        assert h_after2[0]["is_open"] is False

        # Append handoff
        ok, msg = mutator.append_handoff(
            p,
            from_role="orch",
            to_role="physics",
            title="Benchmark Simulation",
            what="Run ODE solver benchmark",
            context="Need baseline timing",
            done_when="Report saved to docs/",
            status="open",
            date="2026-08-27"
        )
        assert ok, msg
        h_after3 = parser.parse_handoffs(p)
        assert len(h_after3) == 3
        assert h_after3[2]["title"] == "Benchmark Simulation"
        assert h_after3[2]["status"] == "open"
        print("[PASS] test_handoffs_parsing_and_mutation passed")

def test_git_service():
    with tempfile.TemporaryDirectory() as td:
        repo = Path(td)
        subprocess.run(["git", "init"], cwd=repo, check=True, capture_output=True)
        subprocess.run(["git", "config", "user.name", "Test Committer"], cwd=repo, check=True)
        subprocess.run(["git", "config", "user.email", "committer@test.local"], cwd=repo, check=True)

        # Root discovery
        root = GitService.get_repo_root(repo)
        assert root == repo.resolve()

        sub = repo / "sub" / "folder"
        sub.mkdir(parents=True)
        root_from_sub = GitService.get_repo_root(sub)
        assert root_from_sub == repo.resolve()

        # Commit test
        f1 = repo / "file1.txt"
        f2 = repo / "file2.txt"
        f1.write_text("1", encoding="utf-8")
        f2.write_text("2", encoding="utf-8")
        subprocess.run(["git", "add", "."], cwd=repo, check=True)
        subprocess.run(["git", "commit", "-m", "Initial commit"], cwd=repo, check=True)

        # Stage f1
        f1.write_text("1_mod", encoding="utf-8")
        subprocess.run(["git", "add", "file1.txt"], cwd=repo, check=True)

        # Modify f2 (unstaged)
        f2.write_text("2_mod", encoding="utf-8")

        # Auto-commit only f2
        trailers = {
            "Session": "dashboard",
            "Reason": "Verified isolated commit"
        }
        res = GitService.auto_commit_file(
            file_path=f2,
            message="[ORCH] Update file2",
            trailers=trailers,
            author_role="ORCH",
            repo_root=repo
        )
        assert res["status"] == "success", f"Failed: {res}"
        assert len(res["sha"]) == 7

        # Check git status
        st = subprocess.run(["git", "status", "--porcelain"], cwd=repo, capture_output=True, text=True).stdout
        assert "M  file1.txt" in st, f"file1 state changed: {st}"
        assert "file2.txt" not in st, f"file2 not committed: {st}"

        # No-op check
        res_noop = GitService.auto_commit_file(
            file_path=f2,
            message="[ORCH] Update file2 again",
            repo_root=repo
        )
        assert res_noop["status"] == "noop"
        print("[PASS] test_git_service passed")

if __name__ == "__main__":
    test_split_table_row()
    test_board_parsing_and_mutation()
    test_questions_parsing_and_mutation()
    test_handoffs_parsing_and_mutation()
    test_git_service()
    print("\n================ ALL CORE TESTS PASSED 100%! ================")
