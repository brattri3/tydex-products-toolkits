## 2026-08-28T00:45:53Z

You are Survey Explorer 1 (Polarization Engine Architecture & Mueller Matrix Math).
Your working directory is: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_1
Workspace root: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes

Task:
Read C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md (under header ## 2026-08-27T21:44:28Z).

Investigate the existing codebase in `core/polarization_engine/` and relevant files:
1. Examine existing matrix representation, optical elements, phase plates / retarders / polarizers, rotation matrices, and vectorization conventions (NumPy shapes: e.g., (..., 2, 2) or (N, 2, 2)).
2. Analyze mathematical formulas and implementation details needed for:
   - Converting 2x2 Jones matrices into 4x4 Mueller matrices (e.g. using standard transformation matrix T / Kronecker product $M = T (J \otimes J^*) T^{-1}$ or explicit element mappings). Ensure vectorized NumPy support for batch/multi-wavelength arrays.
   - Constructing 4x4 Mueller matrices directly for phase plates (retarders with retardance $\delta$ and fast axis angle $\theta$, ideal polarizers, etc.).
3. Identify file locations, module exports in `__init__.py`, and dependencies.
4. Produce a detailed survey report and handoff in your working directory at `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_1\handoff.md`.
5. Send a message to orchestrator with your findings.
