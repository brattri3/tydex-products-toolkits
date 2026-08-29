#!/usr/bin/env python3
"""
Forensic Auditor Test Suite for Coordination Dashboard.
Runs extensive adversarial, unit, integration, and integrity checks on:
- parser.py
- mutator.py
- git_service.py
- components.py
- dashboard.py
"""

import ast
import io
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import traceback

if sys.stdout and hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if sys.stderr and hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

DASHBOARD_DIR = Path(r"C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard")
if str(DASHBOARD_DIR) not in sys.path:
    sys.path.insert(0, str(DASHBOARD_DIR))

import parser
import mutator
from git_service import GitService
import components
import dashboard


class ForensicTester:
    def __init__(self):
        self.results = []
        self.failures = []

    def record(self, test_name: str, passed: bool, details: str = ""):
        self.results.append((test_name, passed, details))
        status = "PASS" if passed else "FAIL"
        print(f"[{status}] {test_name}: {details}")
        if not passed:
            self.failures.append((test_name, details))

    def run_all(self):
        print("=== 1. AST & STATIC CODE INTEGRITY SCAN ===")
        self.check_ast_and_static_integrity()

        print("\n=== 2. PARSER ROBUSTNESS & ADVERSARIAL TESTS ===")
        self.test_parser_split_table_row()
        self.test_parser_board()
        self.test_parser_questions()
        self.test_parser_handoffs()
        self.test_parser_index()
        self.test_parser_worktrees()

        print("\n=== 3. MUTATOR SURGICAL ACCURACY & PRESERVATION TESTS ===")
        self.test_mutator_escape_pipe()
        self.test_mutator_table_cell()
        self.test_mutator_handoff_status()
        self.test_mutator_append_question()
        self.test_mutator_append_handoff()

        print("\n=== 4. GIT SERVICE & SUBPROCESS ISOLATION TESTS ===")
        self.test_git_service_in_temp_repo()

        print("\n=== 5. REBUILD INDEX LOGIC TEST ===")
        self.test_rebuild_index()

        print("\n=== 6. STREAMLIT COMPONENTS & DASHBOARD DISCOVERY ===")
        self.test_components_and_discovery()

        print("\n==========================================")
        print(f"Total Checks: {len(self.results)}")
        print(f"Passed: {len(self.results) - len(self.failures)}")
        print(f"Failed: {len(self.failures)}")
        print("==========================================")

    def check_ast_and_static_integrity(self):
        files_to_check = [
            "__init__.py",
            "parser.py",
            "mutator.py",
            "git_service.py",
            "components.py",
            "dashboard.py"
        ]

        for fname in files_to_check:
            fpath = DASHBOARD_DIR / fname
            if not fpath.exists():
                self.record(f"File Existence: {fname}", False, "File does not exist")
                continue
            
            with open(fpath, "r", encoding="utf-8") as f:
                content = f.read()

            # 1. AST parse check
            try:
                tree = ast.parse(content, filename=str(fpath))
                self.record(f"AST Syntax Valid: {fname}", True, f"{len(content.splitlines())} lines parsed cleanly")
            except SyntaxError as e:
                self.record(f"AST Syntax Valid: {fname}", False, f"SyntaxError: {e}")
                continue

            # 2. Check for suspicious hardcoded bypasses / dummy facades
            for node in ast.walk(tree):
                if isinstance(node, ast.FunctionDef):
                    if len(node.body) == 1 and isinstance(node.body[0], ast.Return):
                        ret_val = node.body[0].value
                        if isinstance(ret_val, ast.Constant):
                            self.record(
                                f"Facade Detection: {fname}::{node.name}",
                                False,
                                f"Suspicious function body returning constant literal: {ret_val.value}"
                            )

            # 3. Check for fake test outputs or bypass strings
            suspicious_patterns = [
                r"pytest_result\s*=\s*['\"]PASSED['\"]",
                r"fake_git",
                r"mock_bypass",
                r"disable_verification"
            ]
            found_suspicious = False
            for pat in suspicious_patterns:
                if re.search(pat, content, re.IGNORECASE):
                    self.record(f"Suspicious Pattern: {fname}", False, f"Matched pattern '{pat}'")
                    found_suspicious = True
            if not found_suspicious:
                self.record(f"Clean Source Integrity: {fname}", True, "No suspicious bypass patterns detected")

    def test_parser_split_table_row(self):
        # 1. Basic row
        r1 = "| Role | Status | Summary |"
        c1 = parser.split_table_row(r1)
        self.record("split_table_row: basic", c1 == ["Role", "Status", "Summary"], f"Got {c1}")

        # 2. Escaped pipe
        r2 = r"| math | formula with \| pipe | ok |"
        c2 = parser.split_table_row(r2)
        self.record("split_table_row: escaped pipe", c2 == ["math", r"formula with \| pipe", "ok"], f"Got {c2}")

        # 3. Pipe in backticks
        r3 = "| cmd | `git branch | grep main` | run it |"
        c3 = parser.split_table_row(r3)
        self.record("split_table_row: code span pipe", c3 == ["cmd", "`git branch | grep main`", "run it"], f"Got {c3}")

        # 4. Russian / Unicode
        r4 = "| Физика | active (2026-08-27) | Расчёт дифференциалов |"
        c4 = parser.split_table_row(r4)
        self.record("split_table_row: Cyrillic unicode", c4 == ["Физика", "active (2026-08-27)", "Расчёт дифференциалов"], f"Got {c4}")

    def test_parser_board(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            board_path = Path(tmpdir) / "BOARD.md"
            content = (
                "# BOARD\n\n"
                "| Role | Status (date) | One-line summary |\n"
                "|---|---|---|\n"
                "| <ID> | active (YYYY-MM-DD) | template |\n"
                "| ORCH | active (2026-08-27) | Coordination status |\n"
                "| frontend | stale (2026-08-20) | Waiting for API |\n"
                "| `physics` | blocked (2026-08-25) | Need ODE solver |\n"
            )
            board_path.write_text(content, encoding="utf-8")
            rows = parser.parse_board(board_path)

            self.record("parse_board: row count (excludes template <ID>)", len(rows) == 3, f"Got {len(rows)} rows")
            roles = [r["role"] for r in rows]
            self.record("parse_board: extracted roles", roles == ["ORCH", "frontend", "physics"], f"Got {roles}")
            orch = next(r for r in rows if r["role"] == "ORCH")
            self.record("parse_board: status & date parsing", orch["status"] == "active" and orch["date"] == "2026-08-27", f"Got status={orch['status']}, date={orch['date']}")

    def test_parser_questions(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            q_path = Path(tmpdir) / "QUESTIONS.md"
            content = (
                "# QUESTIONS\n\n"
                "| # | Question | Owner's answer | Type | Status |\n"
                "|---|---|---|---|---|\n"
                "| Q-1 | Should we use Canvas or SVG? | Use SVG | blocking | resolved |\n"
                "| Q-2 | Choice of matrix solver (A \\| B)? | — | non-blocking | open |\n"
                "| Q-3 | Is Cyrillic (Вопрос) supported? | Да | non-blocking | taken |\n"
            )
            q_path.write_text(content, encoding="utf-8")
            questions = parser.parse_questions(q_path)

            self.record("parse_questions: count", len(questions) == 3, f"Got {len(questions)}")
            q1 = questions[0]
            self.record("parse_questions: q1 resolved", not q1["is_open"] and q1["is_blocking"], f"is_open={q1['is_open']}, is_blocking={q1['is_blocking']}")
            q2 = questions[1]
            self.record("parse_questions: q2 escaped pipe in text", "|" in q2["question"] and q2["is_open"], f"Question='{q2['question']}', is_open={q2['is_open']}")
            q3 = questions[2]
            self.record("parse_questions: q3 taken is considered open", q3["is_open"], f"is_open={q3['is_open']}")

    def test_parser_handoffs(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            h_path = Path(tmpdir) / "HANDOFFS.md"
            content = (
                "# HANDOFFS\n\n"
                "## [template]\n"
                "## [YYYY-MM-DD] FROM A TO B — template example\n"
                "- What: template\n"
                "- Context: template\n"
                "- Done when: template\n"
                "- **Status:** open\n\n"
                "## [2026-08-26] FROM frontend TO physics — Need collision box\n"
                "- What: compute AABB\n"
                "- Context: rendering overlap\n"
                "- Done when: unit tests pass\n"
                "- **Status:** open\n\n"
                "## [2026-08-25] FROM physics TO ORCH — Milestone 1 completed\n"
                "- What: review results\n"
                "- Context: math validated\n"
                "- Done when: approved\n"
                "- **Status:** done\n"
            )
            h_path.write_text(content, encoding="utf-8")
            handoffs = parser.parse_handoffs(h_path)

            tmpl_entries = [h for h in handoffs if h["is_template"]]
            non_tmpl = [h for h in handoffs if not h["is_template"]]
            self.record("parse_handoffs: template detection", len(tmpl_entries) >= 1 and len(non_tmpl) == 2, f"Got {len(tmpl_entries)} templates, {len(non_tmpl)} non-templates")
            h1 = non_tmpl[0]
            self.record("parse_handoffs: open handoff details", h1["from_role"] == "frontend" and h1["to_role"] == "physics" and h1["status"] == "open" and h1["is_open"], f"Got {h1}")
            h2 = non_tmpl[1]
            self.record("parse_handoffs: done handoff details", h2["status"] == "done" and not h2["is_open"], f"Got status={h2['status']}")

    def test_parser_index(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            idx_path = Path(tmpdir) / "INDEX.md"
            content = (
                "# INDEX\n"
                "## QUESTIONS.md — open (3 of 10)\n"
                "## HANDOFFS.md — open or missing status (2 of 5)\n"
            )
            idx_path.write_text(content, encoding="utf-8")
            parsed = parser.parse_index(idx_path)
            self.record(
                "parse_index: counts match",
                parsed["questions_open_count"] == 3 and parsed["questions_total_count"] == 10 and
                parsed["handoffs_open_count"] == 2 and parsed["handoffs_total_count"] == 5,
                f"Got {parsed}"
            )

    def test_parser_worktrees(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            td = Path(tmpdir)
            subprocess.run(["git", "init", "-b", "main"], cwd=td, check=True, capture_output=True)
            subprocess.run(["git", "config", "user.name", "Auditor"], cwd=td, check=True)
            subprocess.run(["git", "config", "user.email", "auditor@test.com"], cwd=td, check=True)
            (td / "README.md").write_text("# Test", encoding="utf-8")
            subprocess.run(["git", "add", "README.md"], cwd=td, check=True)
            subprocess.run(["git", "commit", "-m", "Initial commit"], cwd=td, check=True)

            wt_dir = td / "assets" / ".worktrees" / "qa_tester"
            subprocess.run(["git", "worktree", "add", "-b", "role/qa_tester", str(wt_dir)], cwd=td, check=True, capture_output=True)

            wts = parser.parse_worktrees(td)
            self.record("parse_worktrees: count worktrees", len(wts) == 2, f"Got {len(wts)}")
            roles = [w.get("role") for w in wts if w.get("role")]
            self.record("parse_worktrees: extracted role branch", "qa_tester" in roles, f"Roles: {roles}")

    def test_mutator_escape_pipe(self):
        raw = "a | b | c"
        escaped = mutator.escape_pipe(raw)
        self.record("escape_pipe: unescaped pipes", escaped == r"a \| b \| c", f"Got {escaped}")

        already_escaped = r"a \| b | c"
        escaped2 = mutator.escape_pipe(already_escaped)
        self.record("escape_pipe: preserves existing escapes", escaped2 == r"a \| b \| c", f"Got {escaped2}")

    def test_mutator_table_cell(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            board_path = Path(tmpdir) / "BOARD.md"
            initial_content = (
                "<!-- Top Comment -->\r\n"
                "# BOARD\r\n\r\n"
                "| Role | Status (date) | One-line summary |\r\n"
                "|---|---|---|\r\n"
                "| ORCH | active (2026-08-20) | Old summary |\r\n"
                "| frontend | idle (2026-08-20) | UI design |\r\n\r\n"
                "<!-- Bottom Note -->\r\n"
            )
            with open(board_path, "wb") as bf:
                bf.write(initial_content.encode("utf-8"))

            # Mutate ORCH status
            ok1, msg1 = mutator.mutate_table_cell(
                file_path=board_path,
                key_col="Role",
                key_val="ORCH",
                target_col="Status (date)",
                new_val="active (2026-08-27)"
            )
            self.record("mutate_table_cell: update status return", ok1, msg1)

            # Mutate ORCH summary with pipe
            ok2, msg2 = mutator.mutate_table_cell(
                file_path=board_path,
                key_col="Role",
                key_val="ORCH",
                target_col="One-line summary",
                new_val="Updated coordination | new phase"
            )
            self.record("mutate_table_cell: update summary with pipe", ok2, msg2)

            with open(board_path, "rb") as bf:
                res_bytes = bf.read()
            res_text = res_bytes.decode("utf-8")

            self.record(
                "mutate_table_cell: preserved top/bottom comments and CRLF",
                "<!-- Top Comment -->" in res_text and "<!-- Bottom Note -->" in res_text and b"\r\n" in res_bytes,
                "Structure and CRLF line endings preserved"
            )
            self.record(
                "mutate_table_cell: correct new values and pipe escaping",
                "| active (2026-08-27) |" in res_text and r"Updated coordination \| new phase" in res_text,
                "Values and pipe escaping verified"
            )
            self.record(
                "mutate_table_cell: untouched frontend line preserved",
                "| frontend | idle (2026-08-20) | UI design |" in res_text,
                "Untouched row intact"
            )

    def test_mutator_handoff_status(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            h_path = Path(tmpdir) / "HANDOFFS.md"
            content = (
                "# HANDOFFS\n\n"
                "## [2026-08-27] FROM ORCH TO frontend — Build UI\n"
                "- What: create components\n"
                "- Context: design system\n"
                "- Done when: test pass\n"
                "- **Status:** open\n\n"
                "## [2026-08-27] FROM frontend TO qa_tester — Test UI\n"
                "- What: run e2e\n"
                "- Context: regression check\n"
                "- Done when: 0 errors\n"
                "- **Status:** open\n"
            )
            h_path.write_text(content, encoding="utf-8")

            # Mutate first handoff to taken
            ok1, m1 = mutator.mutate_handoff_status(
                file_path=h_path,
                date="2026-08-27",
                title="Build UI",
                new_status="taken"
            )
            self.record("mutate_handoff_status: update to taken", ok1, m1)

            # Mutate second handoff to done
            ok2, m2 = mutator.mutate_handoff_status(
                file_path=h_path,
                date="2026-08-27",
                title="Test UI",
                new_status="done"
            )
            self.record("mutate_handoff_status: update to done", ok2, m2)

            entries = parser.parse_handoffs(h_path)
            self.record(
                "mutate_handoff_status: accurate surgical update without crosstalk",
                entries[0]["status"] == "taken" and entries[1]["status"] == "done",
                f"Entries statuses: {[e['status'] for e in entries]}"
            )

    def test_mutator_append_question(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            q_path = Path(tmpdir) / "QUESTIONS.md"
            content = (
                "# QUESTIONS\n\n"
                "| # | Question | Owner's answer | Type | Status |\n"
                "|---|---|---|---|---|\n"
                "| Q-1 | First? | Yes | blocking | resolved |\n"
            )
            q_path.write_text(content, encoding="utf-8")

            ok, msg = mutator.append_question(
                file_path=q_path,
                question="Second question with | pipe character?",
                q_type="blocking",
                status="open"
            )
            self.record("append_question: append auto-increment ID", ok, msg)

            questions = parser.parse_questions(q_path)
            self.record(
                "append_question: parsed new Q-2 with escaped pipe",
                len(questions) == 2 and questions[1]["id"] == "Q-2" and "Second question with | pipe character?" in questions[1]["question"],
                f"Got questions: {questions}"
            )

    def test_mutator_append_handoff(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            h_path = Path(tmpdir) / "HANDOFFS.md"
            h_path.write_text("# HANDOFFS\n", encoding="utf-8")

            ok, msg = mutator.append_handoff(
                file_path=h_path,
                from_role="ORCH",
                to_role="physics",
                title="Integrate Runge-Kutta",
                what="Implement RK4 solver",
                context="Accuracy requirement",
                done_when="Error < 1e-5",
                status="open",
                date="2026-08-27"
            )
            self.record("append_handoff: append valid block", ok, msg)

            entries = parser.parse_handoffs(h_path)
            self.record(
                "append_handoff: parsed back appended block",
                len(entries) == 1 and entries[0]["title"] == "Integrate Runge-Kutta" and entries[0]["what"] == "Implement RK4 solver",
                f"Got entries: {entries}"
            )

    def test_git_service_in_temp_repo(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            td = Path(tmpdir)
            subprocess.run(["git", "init", "-b", "main"], cwd=td, check=True, capture_output=True)
            subprocess.run(["git", "config", "user.name", "Auditor"], cwd=td, check=True)
            subprocess.run(["git", "config", "user.email", "auditor@test.com"], cwd=td, check=True)

            f1 = td / "BOARD.md"
            f2 = td / "OTHER.md"
            f1.write_text("initial board", encoding="utf-8")
            f2.write_text("initial other", encoding="utf-8")
            subprocess.run(["git", "add", "."], cwd=td, check=True)
            subprocess.run(["git", "commit", "-m", "Initial"], cwd=td, check=True)

            root = GitService.get_repo_root(f1)
            self.record("GitService.get_repo_root", root == td.resolve(), f"Got {root}")

            f1.write_text("updated board", encoding="utf-8")
            f2.write_text("staged other changes", encoding="utf-8")
            subprocess.run(["git", "add", "OTHER.md"], cwd=td, check=True)

            trailers = {
                "Session": "audit_session",
                "Reason": "Verification test"
            }
            res = GitService.auto_commit_file(
                file_path=f1,
                message="[ORCH] update BOARD.md",
                trailers=trailers,
                author_role="ORCH",
                repo_root=td
            )
            self.record("GitService.auto_commit_file: success status", res["status"] == "success", f"Result: {res}")

            log_proc = subprocess.run(
                ["git", "show", "--name-only", "HEAD"],
                cwd=td,
                capture_output=True,
                text=True,
                check=True
            )
            self.record(
                "GitService.auto_commit_file: commit isolation (--only)",
                "BOARD.md" in log_proc.stdout and "OTHER.md" not in log_proc.stdout,
                f"Committed files: {log_proc.stdout}"
            )

            log_body = subprocess.run(
                ["git", "log", "-1", "--format=%B"],
                cwd=td,
                capture_output=True,
                text=True,
                check=True
            ).stdout
            self.record(
                "GitService.auto_commit_file: trailers present in commit body",
                "Role: ORCH" in log_body and "Session: audit_session" in log_body and "Reason: Verification test" in log_body,
                "Trailers verified in commit body"
            )

            res_noop = GitService.auto_commit_file(
                file_path=f1,
                message="duplicate commit",
                repo_root=td
            )
            self.record("GitService.auto_commit_file: no-op detection", res_noop["status"] == "noop", f"Result: {res_noop}")

            res_wt = GitService.create_worktree("physics", repo_root=td)
            self.record("GitService.create_worktree: creation", res_wt["status"] == "success", f"Result: {res_wt}")
            wts = GitService.list_worktrees(repo_root=td)
            self.record("GitService.list_worktrees: list parsed", any(w.get("role") == "physics" for w in wts), f"Worktrees count={len(wts)}")

    def test_rebuild_index(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            coord_dir = Path(tmpdir)
            q_file = coord_dir / "QUESTIONS.md"
            h_file = coord_dir / "HANDOFFS.md"
            q_file.write_text(
                "| # | Question | Owner's answer | Type | Status |\n"
                "|---|---|---|---|---|\n"
                "| Q-1 | Test Q? | — | blocking | open |\n"
                "| Q-2 | Closed Q? | Solved | non-blocking | closed |\n",
                encoding="utf-8"
            )
            h_file.write_text(
                "## [2026-08-27] FROM A TO B — Task 1\n"
                "- What: do it\n"
                "- Context: none\n"
                "- Done when: done\n"
                "- **Status:** open\n",
                encoding="utf-8"
            )
            idx_file = dashboard.rebuild_index_file(coord_dir)
            self.record("rebuild_index_file: created file", idx_file.exists(), f"Path: {idx_file}")
            content = idx_file.read_text(encoding="utf-8")
            self.record(
                "rebuild_index_file: content accuracy",
                "QUESTIONS.md — open (1 of 2)" in content and "HANDOFFS.md — open or missing status (1 of 1)" in content,
                "Content structure verified"
            )

    def test_components_and_discovery(self):
        s_badge = components.render_status_badge("open")
        self.record("components.render_status_badge: open", "OPEN" in s_badge, "Badge rendered")
        t_badge = components.render_type_badge("blocking")
        self.record("components.render_type_badge: blocking", "Blocking" in t_badge, "Badge rendered")
        r_badge = components.render_role_badge("active")
        self.record("components.render_role_badge: active", "Active" in r_badge, "Badge rendered")

        found = dashboard.discover_coordination_dir()
        self.record("dashboard.discover_coordination_dir", found is not None and found.exists(), f"Discovered: {found}")


if __name__ == "__main__":
    tester = ForensicTester()
    tester.run_all()
    if tester.failures:
        print(f"\nAUDIT FAILED with {len(tester.failures)} issues!")
        sys.exit(1)
    else:
        print("\nAUDIT COMPLETED: ALL INTEGRITY CHECKS PASSED CLEANLY.")
        sys.exit(0)
