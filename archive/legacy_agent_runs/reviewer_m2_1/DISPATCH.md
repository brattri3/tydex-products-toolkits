# DISPATCH

You are reviewer_m2_1 (Archetype: teamwork_preview_reviewer).
Your working directory is: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\reviewer_m2_1
Project root: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes

Task: Review Milestone 2 & Final Acceptance Criteria.
Read:
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\PROJECT.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\TEST_INFRA.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_m2\handoff.md`

Examine & Verify:
1. Frontend Workspace & Configuration: Verify root `package.json` (`workspaces: ["apps/web"]`), `apps/web/package.json`, `@` path alias in `apps/web/vite.config.ts` and `apps/web/tsconfig.json`.
2. Frontend Type Contract & Component Fixes: Check `AttenuatorApplyResponse` in `apps/web/src/types.ts` and `apps/web/src/Attenuator.tsx`. Run `npm run build` in `apps/web/` (or `npm --workspace=apps/web run build`), `npm run test:frontend`, and `npm run lint`.
3. Backend Discovery & Pyproject: Check `pyproject.toml` (`[tool.setuptools.packages.find]` where `where = ["core"]`, `pythonpath = [".", "core"]`). Run `pytest tests/unit/backend` and `pytest tests/integration`.
4. Python Imports: Verify all references to `backend.physics` and `backend.api` were cleanly updated to `polarization_engine` and `api`.
5. Calibration Data Resolution: Verify `core/api/dependencies.py` and `tests/unit/backend/test_attenuator.py` resolve to `data/calibrations/`.
6. Clean `.gitignore` & `mkdocs build`.

Provide your verdict: `APPROVE` or `REQUEST_CHANGES` in `handoff.md` and notify parent via `send_message`.
