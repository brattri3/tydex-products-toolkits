import os
from pathlib import Path
import subprocess
import sys
import tempfile

dashboard_dir = Path(r"C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard")
sys.path.insert(0, str(dashboard_dir))

from parser import split_table_row, parse_board, parse_questions, parse_handoffs, parse_index, parse_worktrees
from mutator import mutate_table_cell, mutate_handoff_status, append_question, append_handoff
from git_service import GitService
from dashboard import rebuild_index_file

print("=== RUNNING DEEP EDGE CASE VERIFICATION ===")

with tempfile.TemporaryDirectory() as tmpdir:
    repo_path = Path(tmpdir) / "repo"
    repo_path.mkdir()

    # Git init
    subprocess.run(["git", "init", "-b", "main"], cwd=repo_path, check=True, capture_output=True)
    subprocess.run(["git", "config", "user.name", "Auditor"], cwd=repo_path, check=True, capture_output=True)
    subprocess.run(["git", "config", "user.email", "auditor@victory.local"], cwd=repo_path, check=True, capture_output=True)
    subprocess.run(["git", "config", "commit.gpgsign", "false"], cwd=repo_path, check=True, capture_output=True)

    coord_dir = repo_path / "assets" / "coordination"
    coord_dir.mkdir(parents=True)

    # 1. CRLF + Cyrillic + Escaped pipes in QUESTIONS.md
    q_content_crlf = (
        "# ВОПРОСЫ И РЕШЕНИЯ ❓\r\n\r\n"
        "<!-- Header Comment -->\r\n\r\n"
        "| # | Question | Owner's answer | Type | Status |\r\n"
        "|---|---|---|---|---|\r\n"
        r"| Q-1 | Формула $\|a\| + \|b\|$ и cat \| grep? | Pending | blocking | open |" "\r\n"
        "| Q-2 | Русский вопрос 🚀 | Ответ разработчика | non-blocking | open |\r\n"
        "\r\n<!-- Footer Comment -->\r\n"
    )
    q_file = coord_dir / "QUESTIONS.md"
    q_file.write_bytes(q_content_crlf.encode("utf-8"))

    # 2. HANDOFFS.md with CRLF
    h_content_crlf = (
        "# ПЕРЕДАЧИ ЗАДАЧ 🤝\r\n\r\n"
        "## [2026-08-27] FROM архитектор TO разработчик — Интеграция парсера\r\n"
        "- What: Реализация parser.py\r\n"
        "- Context: Мульти-агентная координация\r\n"
        "- Done when: 100% тестов зеленые\r\n"
        "- **Status:** taken\r\n"
    )
    h_file = coord_dir / "HANDOFFS.md"
    h_file.write_bytes(h_content_crlf.encode("utf-8"))

    # Initial commit
    subprocess.run(["git", "add", "."], cwd=repo_path, check=True, capture_output=True)
    subprocess.run(["git", "commit", "-m", "initial coordination state"], cwd=repo_path, check=True, capture_output=True)

    # Create unrelated staged file
    unrelated = repo_path / "UNRELATED.txt"
    unrelated.write_text("Should not be committed", encoding="utf-8")
    subprocess.run(["git", "add", "UNRELATED.txt"], cwd=repo_path, check=True, capture_output=True)

    # Edge Test 1: Mutate Q-1 with unescaped pipes in answer -> should auto-escape
    print("Test 1: Mutate cell with unescaped pipe input...")
    ok, msg = mutate_table_cell(q_file, "#", "Q-1", "Owner's answer", "Result: A | B | C")
    assert ok, msg
    ok_st, msg_st = mutate_table_cell(q_file, "#", "Q-1", "Status", "resolved")
    assert ok_st, msg_st

    # Assert CRLF preserved byte-for-byte
    q_bytes = q_file.read_bytes()
    assert b"\r\n" in q_bytes
    assert b"\n" not in q_bytes.replace(b"\r\n", b"")
    q_text = q_bytes.decode("utf-8")
    assert "<!-- Header Comment -->" in q_text
    assert "<!-- Footer Comment -->" in q_text
    assert r"Result: A \| B \| C" in q_text
    print("  [PASS] CRLF preserved, comments intact, pipes safely escaped.")

    # Edge Test 2: Auto-commit Q-1 and verify git isolation & trailers
    print("Test 2: Isolated git auto-commit...")
    c_res = GitService.auto_commit_file(
        file_path=q_file,
        message="decision: resolve Q-1",
        trailers={"Role": "lead", "Session": "audit", "Reason": "verified"},
        repo_root=repo_path
    )
    assert c_res["status"] == "success", c_res

    # Check git status: UNRELATED.txt must still be staged
    git_st = subprocess.run(["git", "status", "--porcelain"], cwd=repo_path, capture_output=True, text=True, check=True).stdout
    assert "A  UNRELATED.txt" in git_st or "A  \"UNRELATED.txt\"" in git_st

    # Check trailers in git log
    git_log = subprocess.run(["git", "log", "-1", "--format=%B"], cwd=repo_path, capture_output=True, text=True, check=True).stdout
    assert "decision: resolve Q-1" in git_log
    assert "Role: lead" in git_log
    assert "Session: audit" in git_log
    assert "Reason: verified" in git_log
    print("  [PASS] Git isolation and CHARTER trailers verified.")

    # Edge Test 3: Mutate Handoff status
    print("Test 3: Handoff lifecycle mutation...")
    h_ok, h_msg = mutate_handoff_status(h_file, "2026-08-27", "Интеграция парсера", "done")
    assert h_ok, h_msg
    h_bytes = h_file.read_bytes()
    assert b"\r\n" in h_bytes
    assert b"\n" not in h_bytes.replace(b"\r\n", b"")
    h_parsed = parse_handoffs(h_file)
    assert len(h_parsed) == 1
    assert h_parsed[0]["status"] == "done"
    assert h_parsed[0]["is_open"] is False
    print("  [PASS] Handoff mutation and CRLF preservation verified.")

    # Edge Test 4: Rebuild INDEX.md
    print("Test 4: Rebuild INDEX.md from mutated journals...")
    rebuilt = rebuild_index_file(coord_dir)
    assert rebuilt.exists()
    idx_parsed = parse_index(rebuilt)
    assert idx_parsed["questions_open_count"] == 1  # Only Q-2 open
    assert idx_parsed["questions_total_count"] == 2
    assert idx_parsed["handoffs_open_count"] == 0  # Handoff marked done
    assert idx_parsed["handoffs_total_count"] == 1
    print("  [PASS] INDEX.md rebuilt accurately reflecting mutated state.")

print("=== ALL EDGE CASE VERIFICATIONS PASSED ===")
