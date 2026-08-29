"""
Adversarial stress-testing suite for multi-agent coordination dashboard backend.
Tests:
1. CRLF vs LF preservation
2. UTF-8 & Unicode / Cyrillic / Emojis
3. Non-destructive line surgery & markdown preservation (comments, spacing, headers)
4. Multi-batch table mutations in QUESTIONS.md
5. Handoff parsing & mutation under adversarial formats
6. Git commit isolation with dirty working tree & staged files
7. Git lock contention retry & recovery
8. Non-git directory graceful handling
"""

import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
import threading

DASHBOARD_DIR = Path(r"C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard")
sys.path.insert(0, str(DASHBOARD_DIR))

import parser
import mutator
from git_service import GitService

def test_crlf_and_lf_preservation():
    print("--- Test 1: CRLF vs LF Preservation ---")
    with tempfile.TemporaryDirectory() as td:
        # Test CRLF
        p_crlf = Path(td) / "BOARD_CRLF.md"
        crlf_text = (
            "# BOARD\r\n"
            "\r\n"
            "<!-- preserved comment -->\r\n"
            "| Role | Status (date) | One-line summary |\r\n"
            "|---|---|---|\r\n"
            "| frontend | idle (2026-08-01) | Initial UI |\r\n"
            "\r\n"
            "Footer note\r\n"
        )
        p_crlf.write_bytes(crlf_text.encode("utf-8"))
        
        ok, msg = mutator.mutate_table_cell(p_crlf, "Role", "frontend", "Status (date)", "active (2026-08-27)")
        assert ok, msg
        raw_crlf = p_crlf.read_bytes()
        # Verify lines still end with \r\n
        lines = raw_crlf.split(b"\r\n")
        assert len(lines) >= 6, f"Expected CRLF splits, got {len(lines)}"
        assert b"\n" not in lines[0] # First line has no lone LF
        assert b"| frontend | active (2026-08-27) | Initial UI |" in raw_crlf
        assert b"<!-- preserved comment -->" in raw_crlf

        # Test LF
        p_lf = Path(td) / "BOARD_LF.md"
        lf_text = (
            "# BOARD\n"
            "\n"
            "<!-- preserved comment LF -->\n"
            "| Role | Status (date) | One-line summary |\n"
            "|---|---|---|\n"
            "| physics | idle (2026-08-01) | Engine |\n"
            "\n"
            "Footer note\n"
        )
        p_lf.write_bytes(lf_text.encode("utf-8"))
        
        ok, msg = mutator.mutate_table_cell(p_lf, "Role", "physics", "Status (date)", "active (2026-08-27)")
        assert ok, msg
        raw_lf = p_lf.read_bytes()
        assert b"\r" not in raw_lf, "Found unexpected CR in LF file"
        assert b"| physics | active (2026-08-27) | Engine |" in raw_lf
        print("[PASS] CRLF and LF line endings preserved faithfully.")

def test_utf8_cyrillic_emojis_and_escaped_pipes():
    print("--- Test 2: UTF-8, Cyrillic, Emojis, and Escaped Pipes ---")
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "QUESTIONS.md"
        content = (
            "# Вопросы и Решения 🤖\n\n"
            "<!-- Комментарий на русском -->\n"
            "| # | Question | Owner's answer | Type | Status |\n"
            "|---|---|---|---|---|\n"
            "| Q-1 | Интеграция формулы \\|x\\| и `a | b`? | — | blocking | open |\n"
            "| Q-2 | Тестирование эмодзи 🚀 | Старый ответ | non-blocking | resolved |\n"
        )
        p.write_text(content, encoding="utf-8")

        # Parse questions
        q_list = parser.parse_questions(p)
        assert len(q_list) == 2
        assert "Интеграция формулы" in q_list[0]["question"]
        assert q_list[0]["is_open"] is True

        # Mutate Q-1 with Cyrillic answer containing pipe
        ok, msg = mutator.mutate_table_cell(p, "#", "Q-1", "Owner's answer", "Использовать Canvas | WebGL2 (решено ✅)")
        assert ok, msg
        ok, msg = mutator.mutate_table_cell(p, "#", "Q-1", "Status", "resolved")
        assert ok, msg

        # Read raw content and verify pipes are escaped and Cyrillic is intact
        raw = p.read_text(encoding="utf-8")
        assert "Использовать Canvas \\| WebGL2 (решено ✅)" in raw
        assert "<!-- Комментарий на русском -->" in raw
        assert "# Вопросы и Решения 🤖" in raw

        # Re-parse to ensure parser decodes escaped pipe properly
        q_reparsed = parser.parse_questions(p)
        assert q_reparsed[0]["status"] == "resolved"
        assert "Canvas | WebGL2" in q_reparsed[0]["answer"]
        print("[PASS] UTF-8, Cyrillic, Emojis, and Escaped Pipes verified.")

def test_exact_line_preservation_and_no_collateral_damage():
    print("--- Test 3: Exact Line Preservation & Collateral Damage Check ---")
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "BOARD.md"
        orig_lines = [
            "# Multi-Agent Board\n",
            "\n",
            "```yaml\n",
            "config: test\n",
            "```\n",
            "\n",
            "| Role | Status (date) | One-line summary |\n",
            "|---|---|---|\n",
            "| ORCH | active (2026-08-20) | coordination master |\n",
            "| QA | idle (2026-08-20) | test executor |\n",
            "| UX | active (2026-08-20) | design tokens |\n",
            "\n",
            "## Extra Section\n",
            "- Bullet 1\n",
            "- Bullet 2\n"
        ]
        p.write_text("".join(orig_lines), encoding="utf-8")

        # Mutate only QA row
        ok, msg = mutator.mutate_table_cell(p, "Role", "QA", "Status (date)", "active (2026-08-27)")
        assert ok, msg

        modified_lines = p.read_text(encoding="utf-8").splitlines(keepends=True)
        assert len(modified_lines) == len(orig_lines)
        
        # Verify all lines except index 9 (QA row) are 100% identical
        for i in range(len(orig_lines)):
            if i == 9:
                assert modified_lines[i] == "| QA | active (2026-08-27) | test executor |\n"
            else:
                assert modified_lines[i] == orig_lines[i], f"Line {i} was corrupted! Expected {orig_lines[i]!r}, got {modified_lines[i]!r}"

        print("[PASS] Exact line preservation: only target row modified, zero collateral changes.")

def test_multi_batch_questions_mutation():
    print("--- Test 4: Multi-Batch Questions Mutation ---")
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "QUESTIONS.md"
        content = (
            "# QUESTIONS\n\n"
            "## Batch 1 — Early Decisions\n\n"
            "| # | Question | Owner's answer | Type | Status |\n"
            "|---|---|---|---|---|\n"
            "| Q-1 | First batch Q1 | Ans 1 | blocking | resolved |\n"
            "| Q-2 | First batch Q2 | Ans 2 | non-blocking | closed |\n\n"
            "## Batch 2 — Midstream Questions\n\n"
            "| # | Question | Owner's answer | Type | Status |\n"
            "|---|---|---|---|---|\n"
            "| Q-3 | Second batch Q3 | — | blocking | open |\n"
            "| Q-4 | Second batch Q4 | — | non-blocking | open |\n\n"
            "## Batch 3 — Late Questions\n\n"
            "| # | Question | Owner's answer | Type | Status |\n"
            "|---|---|---|---|---|\n"
            "| Q-5 | Third batch Q5 | Ans 5 | blocking | resolved |\n"
        )
        p.write_text(content, encoding="utf-8")

        # Mutate Q-4 in Batch 2
        ok, msg = mutator.mutate_table_cell(p, "#", "Q-4", "Status", "resolved")
        assert ok, msg
        ok, msg = mutator.mutate_table_cell(p, "#", "Q-4", "Owner's answer", "Batch 2 answer confirmed")
        assert ok, msg

        # Append new question (should detect max Q-ID = 5 and assign Q-6)
        ok, msg = mutator.append_question(p, "New late question?", q_type="blocking", status="open")
        assert ok, msg

        q_list = parser.parse_questions(p)
        assert len(q_list) == 6
        q4 = next(q for q in q_list if q["id"] == "Q-4")
        assert q4["status"] == "resolved"
        assert q4["answer"] == "Batch 2 answer confirmed"
        q6 = next(q for q in q_list if q["id"] == "Q-6")
        assert q6["question"] == "New late question?"
        assert q6["is_open"] is True
        print("[PASS] Multi-batch table mutations and auto-ID generation passed.")

def test_handoff_stress_and_status_variants():
    print("--- Test 5: Handoff Parsing and Status Mutation ---")
    with tempfile.TemporaryDirectory() as td:
        p = Path(td) / "HANDOFFS.md"
        content = (
            "# HANDOFFS\n\n"
            "## [2026-08-27] FROM physics TO frontend — Trajectory Overlay\n"
            "  - What: Add 60fps trajectory canvas\n"
            "  - Context: Vector calculations ready\n"
            "  - Done when: Canvas draws without lag\n"
            "  - **Status:** OPEN (in progress)\n\n"
            "## [2026-08-27] FROM frontend TO qa_tester — Visual Regression Suite\n"
            "    - What: Run playwright snapshots\n"
            "    - Context: Need baseline images\n"
            "    - Done when: 100% snapshots match\n"
            "    - **Status:** `open`\n\n"
            "## [YYYY-MM-DD] Template\n"
            "- What: <placeholder>\n"
            "- **Status:** <placeholder>\n"
        )
        p.write_text(content, encoding="utf-8")

        handoffs = parser.parse_handoffs(p)
        assert len(handoffs) == 3
        # Template detection
        assert handoffs[2]["is_template"] is True
        assert handoffs[0]["is_template"] is False

        # Status normalization
        assert handoffs[0]["status"] == "open"
        assert handoffs[0]["is_open"] is True
        assert handoffs[1]["status"] == "open"

        # Mutate second handoff (Visual Regression Suite) with indented status line
        ok, msg = mutator.mutate_handoff_status(p, "2026-08-27", "Visual Regression", "done")
        assert ok, msg

        raw = p.read_text(encoding="utf-8")
        assert "    - **Status:** done" in raw, "Indentation was lost on handoff status mutation"

        handoffs_after = parser.parse_handoffs(p)
        assert handoffs_after[1]["status"] == "done"
        assert handoffs_after[1]["is_open"] is False
        print("[PASS] Handoff parsing, template filtering, indentation preservation verified.")

def test_git_service_isolation_and_trailers():
    print("--- Test 6: Git Service Commit Isolation & Trailers ---")
    with tempfile.TemporaryDirectory() as td:
        repo = Path(td)
        subprocess.run(["git", "init"], cwd=repo, check=True, capture_output=True)
        subprocess.run(["git", "config", "user.name", "Tester"], cwd=repo, check=True)
        subprocess.run(["git", "config", "user.email", "tester@test.local"], cwd=repo, check=True)

        # Create files
        f_staged = repo / "staged.md"
        f_unstaged = repo / "unstaged.md"
        f_target = repo / "target.md"
        f_staged.write_text("staged v1", encoding="utf-8")
        f_unstaged.write_text("unstaged v1", encoding="utf-8")
        f_target.write_text("target v1", encoding="utf-8")

        subprocess.run(["git", "add", "."], cwd=repo, check=True)
        subprocess.run(["git", "commit", "-m", "Initial baseline commit"], cwd=repo, check=True)

        # Stage changes in staged.md
        f_staged.write_text("staged v2 MODIFIED", encoding="utf-8")
        subprocess.run(["git", "add", "staged.md"], cwd=repo, check=True)

        # Modify unstaged.md (do NOT stage)
        f_unstaged.write_text("unstaged v2 DIRTY", encoding="utf-8")

        # Modify target.md (do NOT stage)
        f_target.write_text("target v2 MUTATED BY DASHBOARD", encoding="utf-8")

        # Commit target.md via GitService
        trailers = {
            "Session": "dashboard-review",
            "Reason": "Adversarial isolation test"
        }
        res = GitService.auto_commit_file(
            file_path=f_target,
            message="[ORCH] Update target via dashboard",
            trailers=trailers,
            author_role="ORCH",
            repo_root=repo
        )
        assert res["status"] == "success", f"Auto commit failed: {res}"

        # Inspect git commit message and trailers
        log = subprocess.run(["git", "log", "-1", "--pretty=fuller"], cwd=repo, capture_output=True, text=True).stdout
        assert "Role: ORCH" in log
        assert "Session: dashboard-review" in log
        assert "Reason: Adversarial isolation test" in log

        # Inspect git status: staged.md MUST still be staged, unstaged.md MUST still be unstaged!
        status_out = subprocess.run(["git", "status", "--porcelain"], cwd=repo, capture_output=True, text=True).stdout
        status_lines = [l.rstrip() for l in status_out.splitlines()]
        
        # 'M  staged.md' (staged in index)
        # ' M unstaged.md' (modified in worktree, unstaged)
        # target.md should NOT appear in status
        assert any(l.startswith("M ") and "staged.md" in l for l in status_lines), f"staged.md lost staged state: {status_out}"
        assert any(l.startswith(" M") and "unstaged.md" in l for l in status_lines), f"unstaged.md was accidentally staged: {status_out}"
        assert not any("target.md" in l for l in status_lines), f"target.md still in status: {status_out}"
        print("[PASS] Git commit isolation verified: only target file committed, other dirty files untouched.")

def test_git_lock_contention_and_recovery():
    print("--- Test 7: Git Lock Contention & Retry Recovery ---")
    with tempfile.TemporaryDirectory() as td:
        repo = Path(td)
        subprocess.run(["git", "init"], cwd=repo, check=True, capture_output=True)
        subprocess.run(["git", "config", "user.name", "Tester"], cwd=repo, check=True)
        subprocess.run(["git", "config", "user.email", "tester@test.local"], cwd=repo, check=True)

        f = repo / "test.md"
        f.write_text("v1", encoding="utf-8")
        subprocess.run(["git", "add", "."], cwd=repo, check=True)
        subprocess.run(["git", "commit", "-m", "init"], cwd=repo, check=True)

        f.write_text("v2", encoding="utf-8")

        # Create lock file
        lock_file = repo / ".git" / "index.lock"
        lock_file.write_text("LOCKED", encoding="utf-8")

        def release_lock_after_delay():
            time.sleep(0.15)
            if lock_file.exists():
                try:
                    lock_file.unlink()
                except OSError:
                    pass

        t = threading.Thread(target=release_lock_after_delay)
        t.start()

        # Attempt auto-commit with retries
        res = GitService.auto_commit_file(
            file_path=f,
            message="[ORCH] Commit after lock contention",
            repo_root=repo,
            max_retries=5,
            retry_delay=0.1
        )
        t.join()

        assert res["status"] == "success", f"Failed to recover from lock contention: {res}"
        print("[PASS] Git lock contention retry recovery verified.")

def test_non_git_and_out_of_repo_handling():
    print("--- Test 8: Non-Git & Out of Repo Handling ---")
    # Path directly under C:/ where no parent has .git
    isolated_dir = Path("C:/test_isolated_non_git_dir_9999")
    try:
        isolated_dir.mkdir(exist_ok=True)
        f = isolated_dir / "file.md"
        f.write_text("hello", encoding="utf-8")

        # get_repo_root should return None
        root = GitService.get_repo_root(f)
        assert root is None, f"Expected None for isolated non-git dir, got {root}"

        # auto_commit_file should return graceful error dict, not raise exception
        res = GitService.auto_commit_file(f, "test commit")
        assert res["status"] == "error"
        assert "Not inside a git repository" in res["message"]

        # list_worktrees should return empty list
        wts = GitService.list_worktrees(isolated_dir)
        assert wts == []

        print("[PASS] Non-git directories handled gracefully without uncaught exceptions.")
    finally:
        if (isolated_dir / "file.md").exists():
            (isolated_dir / "file.md").unlink()
        if isolated_dir.exists():
            try:
                isolated_dir.rmdir()
            except OSError:
                pass

if __name__ == "__main__":
    test_crlf_and_lf_preservation()
    test_utf8_cyrillic_emojis_and_escaped_pipes()
    test_exact_line_preservation_and_no_collateral_damage()
    test_multi_batch_questions_mutation()
    test_handoff_stress_and_status_variants()
    test_git_service_isolation_and_trailers()
    test_git_lock_contention_and_recovery()
    test_non_git_and_out_of_repo_handling()
    print("\n[SUCCESS] ALL 8 ADVERSARIAL STRESS TESTS PASSED 100%!")
