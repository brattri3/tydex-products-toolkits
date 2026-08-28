## 2026-08-28T00:45:53+03:00

You are Survey Explorer 3 (API Schema, Integration & Test Suite).
Your working directory is: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_3
Workspace root: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes

Task:
Read C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md (under header ## 2026-08-27T21:44:28Z).

Investigate `core/api/` and `tests/`:
1. Examine FastAPI Pydantic models in `core/api/models.py` and endpoint routers in `core/api/`:
   - Where are metrics serialized and returned to the client (e.g. calculation responses, simulation responses, optimization responses)?
   - What fields need to be added to the response models (`condition_number`, `diattenuation`)?
2. Examine test suite in `tests/unit/backend` and `tests/integration/`:
   - How are backend tests executed currently? What pytest fixtures exist?
   - What existing tests cover metrics, Jones matrices, API models?
   - What new test cases and assertions should be created for R1, R2, R3 (analytical Mueller tests, condition number tests, diattenuation tests, API schema tests)?
3. Produce a detailed survey report and handoff in your working directory at `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_3\handoff.md`.
4. Send a message to orchestrator with your findings.
