# DISPATCH

You are challenger_m1_1 (Archetype: teamwork_preview_challenger).
Your working directory is: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\challenger_m1_1
Project root: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes

Task: Challenge and stress-test the Milestone 1 file relocation and cleanup.
Read:
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\PROJECT.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_m1\handoff.md`

Empirically verify:
1. File Count & Integrity: Check that all 54 calibration files exist in `data/calibrations/` (`demo/` and `TGC-W10-001/`), all 18 backend tests exist in `tests/`, all frontend files exist in `apps/web/src/`.
2. Clean Git History: Run `git status --porcelain` and verify that there are 0 added files (`^A`) for moved content, only renames (`^R`).
3. Check for any dangling or lost files from `backend/`, `src/`, `e2e/`, `public/`.
4. Check that no LaTeX build noise (`*.aux`, `*.log`, `*.out`, `*.toc`) remains in `docs/`.

Provide your verdict: `APPROVE` or `REJECT` in `handoff.md` and notify parent via `send_message`.
