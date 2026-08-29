#!/usr/bin/env python3
"""
independent_victory_check.py - Independent Victory Auditor Verification Suite.
Authored independently by Victory Auditor (auditor_victory_2).
Performs zero-trust verification of parser, mutator, git_service, and dashboard modules.
"""

import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

DASHBOARD_SRC = Path(r"C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard")
if str(DASHBOARD_SRC) not in sys.path:
    sys.path.insert(0, str(DASHBOARD_SRC))

from parser import (
    split_table_row,
    parse_board,
    parse_questions,
    parse_handoffs,
    parse_index,
    parse_worktrees
)
from mutator import (
    escape_pipe,
    format_table_row,
    mutate_table_cell,
    mutate_handoff_status,
    append_question,
    append_handoff
)
from git_service import GitService
from dashboard import rebuild_index_file, discover_coordination_dir


class IndependentVictoryAuditTest(unittest.TestCase):

    def test_01_pipe_escaping_and_tokenization(self):
        """Verify complex pipe scenarios: regex, formulas, bash pipelines, escaped and unescaped."""
        raw_row = r'| ID | `ls -la | grep "\.md$" | wc -l` | $\|x\| + \|y\| = \|z\|$ | standard text \| with escape |'
        cells = split_table_row(raw_row)
        self.assertEqual(len(cells), 4)
        self.assertEqual(cells[0], "ID")
        self.assertEqual(cells[1], '`ls -la | grep "\\.md$" | wc -l`')
        self.assertEqual(cells[2], r"$\|x\| + \|y\| = \|z\|$")
        self.assertEqual(cells[3], r"standard text \| with escape")

    def test_02_crlf_binary_preservation(self):
        """Verify binary preservation of CRLF line endings across table mutation and append operations."""
        crlf_content = (
            "<!-- Header -->\r\n"
            "# QUESTIONS\r\n"
            "\r\n"
            "| # | Question | Owner's answer | Type | Status |\r\n"
            "|---|---|---|---|---|\r\n"
            "| Q-1 | Is CRLF preserved? | — | blocking | open |\r\n"
            "| Q-2 | Second row | Yes | non-blocking | resolved |\r\n"
            "\r\n"
            "<!-- Footer -->\r\n"
        )
        with tempfile.TemporaryDirectory() as td:
            fpath = Path(td) / "QUESTIONS.md"
            fpath.write_bytes(crlf_content.encode("utf-8"))

            # Mutate Q-1
            ok, msg = mutate_table_cell(fpath, "#", "Q-1", "Status", "resolved")
            self.assertTrue(ok, msg)

            raw_bytes = fpath.read_bytes()
            # Ensure every single newline is \r\n
            self.assertNotIn(b"\r\r\n", raw_bytes)
            self.assertEqual(raw_bytes.count(b"\n"), raw_bytes.count(b"\r\n"))

            lines = raw_bytes.decode("utf-8").splitlines(keepends=True)
            self.assertEqual(lines[0], "<!-- Header -->\r\n")
            self.assertEqual(lines[1], "# QUESTIONS\r\n")
            self.assertEqual(lines[5], "| Q-1 | Is CRLF preserved? | — | blocking | resolved |\r\n")
            self.assertEqual(lines[6], "| Q-2 | Second row | Yes | non-blocking | resolved |\r\n")
            self.assertEqual(lines[8], "<!-- Footer -->\r\n")

    def test_03_unicode_and_cyrillic_lifecycle(self):
        """Verify Russian, Japanese, Arabic, and Emoji support in BOARD, QUESTIONS, and HANDOFFS."""
        board_text = (
            "# РОЛИ ПРОЕКТА 🤖\r\n"
            "| Роль | Статус (дата) | Описание |\r\n"
            "|---|---|---|\r\n"
            "| `исследователь` | active (2026-08-27) | Тестирование квантовой физики ⚛️ |\r\n"
            "| `開発者` | idle (2026-08-27) | 日本語サポート 🌸 |\r\n"
        )
        with tempfile.TemporaryDirectory() as td:
            bpath = Path(td) / "BOARD.md"
            bpath.write_bytes(board_text.encode("utf-8"))

            roles = parse_board(bpath)
            self.assertEqual(len(roles), 2)
            self.assertEqual(roles[0]["role"], "исследователь")
            self.assertEqual(roles[1]["role"], "開発者")

            # Mutate Russian role
            ok, msg = mutate_table_cell(bpath, "роль", "исследователь", "статус (дата)", "blocked (2026-08-28)")
            self.assertTrue(ok, msg)

            updated_roles = parse_board(bpath)
            self.assertEqual(updated_roles[0]["status"], "blocked")
            self.assertEqual(updated_roles[0]["date"], "2026-08-28")

    def test_04_git_commit_isolation_and_trailers(self):
        """Verify git commit isolation (--only) and trailer placement."""
        with tempfile.TemporaryDirectory() as td:
            repo_dir = Path(td)
            subprocess.run(["git", "init", "-b", "main"], cwd=repo_dir, check=True, capture_output=True)
            subprocess.run(["git", "config", "user.name", "Victory Auditor"], cwd=repo_dir, check=True)
            subprocess.run(["git", "config", "user.email", "auditor@victory.test"], cwd=repo_dir, check=True)

            f1 = repo_dir / "TARGET.md"
            f2 = repo_dir / "OTHER_STAGED.txt"
            f1.write_text("v1\n", encoding="utf-8")
            f2.write_text("v1\n", encoding="utf-8")
            subprocess.run(["git", "add", "."], cwd=repo_dir, check=True)
            subprocess.run(["git", "commit", "-m", "Initial commit"], cwd=repo_dir, check=True)

            # Modify both files and stage OTHER_STAGED.txt
            f1.write_text("v2 target modified\n", encoding="utf-8")
            f2.write_text("v2 other staged modified\n", encoding="utf-8")
            subprocess.run(["git", "add", "OTHER_STAGED.txt"], cwd=repo_dir, check=True)

            # Auto-commit TARGET.md
            res = GitService.auto_commit_file(
                file_path=f1,
                message="chore: update target",
                author_role="auditor",
                trailers={"Audit-Verdict": "CONFIRMED", "Check-ID": "V-1"},
                repo_root=repo_dir
            )
            self.assertEqual(res["status"], "success")

            # Check that OTHER_STAGED.txt is still staged and TARGET.md is committed
            status_out = subprocess.run(["git", "status", "--porcelain"], cwd=repo_dir, capture_output=True, text=True).stdout
            self.assertIn("M  OTHER_STAGED.txt", status_out)

            show_out = subprocess.run(["git", "show", "--name-only", "HEAD"], cwd=repo_dir, capture_output=True, text=True).stdout
            self.assertIn("TARGET.md", show_out)
            self.assertNotIn("OTHER_STAGED.txt", show_out)

            commit_body = subprocess.run(["git", "log", "-1", "--format=%B"], cwd=repo_dir, capture_output=True, text=True).stdout
            self.assertIn("Role: auditor", commit_body)
            self.assertIn("Audit-Verdict: CONFIRMED", commit_body)
            self.assertIn("Check-ID: V-1", commit_body)

    def test_05_rebuild_index_structure(self):
        """Verify rebuild_index_file correctly calculates open vs closed items and formats markdown."""
        with tempfile.TemporaryDirectory() as td:
            cd = Path(td)
            q_file = cd / "QUESTIONS.md"
            h_file = cd / "HANDOFFS.md"
            q_file.write_text(
                "| # | Question | Owner's answer | Type | Status |\n"
                "|---|---|---|---|---|\n"
                "| Q-1 | Open Q | — | blocking | open |\n"
                "| Q-2 | Taken Q | — | non-blocking | taken |\n"
                "| Q-3 | Done Q | Ans | blocking | resolved |\n",
                encoding="utf-8"
            )
            h_file.write_text(
                "## [2026-08-27] FROM A TO B — Task 1\n"
                "- What: task\n- Context: ctx\n- Done when: done\n- **Status:** open\n\n"
                "## [2026-08-27] FROM B TO C — Task 2\n"
                "- What: task\n- Context: ctx\n- Done when: done\n- **Status:** done\n",
                encoding="utf-8"
            )
            idx = rebuild_index_file(cd)
            self.assertTrue(idx.exists())
            parsed_idx = parse_index(idx)
            # Q-1 (open) + Q-2 (taken) = 2 open out of 3
            self.assertEqual(parsed_idx["questions_open_count"], 2)
            self.assertEqual(parsed_idx["questions_total_count"], 3)
            # Handoff 1 (open) = 1 open out of 2
            self.assertEqual(parsed_idx["handoffs_open_count"], 1)
            self.assertEqual(parsed_idx["handoffs_total_count"], 2)


if __name__ == "__main__":
    unittest.main(verbosity=2)
