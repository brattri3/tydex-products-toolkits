## 2026-08-27T21:45:53Z
You are Survey Explorer 2 (Physics Metrics & Analysis Pipeline).
Your working directory is: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_2
Workspace root: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes

Task:
Read C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md (under header ## 2026-08-27T21:44:28Z).

Investigate `core/polarization_engine/analysis/` and metrics calculations:
1. Examine `core/polarization_engine/analysis/metrics.py` and `calculate_full_metrics`:
   - What metrics currently exist? How are inputs passed (Jones matrix, Mueller matrix, Stokes vectors, etc.)?
   - How is `calculate_full_metrics` structured, what does it accept and what dictionary does it return?
2. Analyze the mathematical formulations and edge cases for:
   - **Condition Number**: The condition number ($\kappa$) of the system's Jones matrix (ratio of largest to smallest singular value via `np.linalg.svd` or `np.linalg.cond`). How to handle singular/degenerate matrices (e.g. ideal polarizer where smallest SV is 0 -> condition number is $\infty$ or defined behavior).
   - **Diattenuation**: $D = \frac{\sqrt{M_{01}^2 + M_{02}^2 + M_{03}^2}}{M_{00}}$ computed from the first row $(M_{00}, M_{01}, M_{02}, M_{03})$ of the 4x4 Mueller matrix. How to handle $M_{00} = 0$ or unpolarized / ideal polarizer ($D=1.0$) / pure phase plate ($D=0.0$).
3. Identify how metrics interact with optimization loss function (confirm they are read-only display metrics).
4. Produce a detailed survey report and handoff in your working directory at `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_2\handoff.md`.
5. Send a message to orchestrator with your findings.
