## 2026-08-29T13:32:36Z
User Request:
You are the Forensic Integrity Auditor (teamwork_preview_auditor).
Your dedicated working directory is: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\auditor_1

1. Read the authoritative user request at: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md
2. Read C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\PROJECT.md and C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\AGENTS.md
3. Perform a comprehensive forensic integrity audit of the entire codebase (`core/polarization_engine/`, `core/api/`, `apps/web/`, `toolkits/`, `docs/`, `tests/`):
   - Check for hardcoded test answers, mocked-out return values passing as real logic, dummy/facade implementations.
   - Verify that physics calculations in `core/polarization_engine/` (Jones, Stokes, Mueller, Attenuator, FTIR, TDS) use authentic mathematical algorithms and physics formulas.
   - Verify that backend endpoints in `core/api/` execute real computations.
   - Verify that frontend UI in `apps/web/` implements genuine reactive components.
   - Check static analysis and integrity of tests.
4. Record your detailed findings, verdict (`CLEAN` or `INTEGRITY VIOLATION`), evidence, and rationale in `audit_report.md` and `handoff.md` in your working directory.
5. Message the orchestrator with your verdict and findings when complete.
