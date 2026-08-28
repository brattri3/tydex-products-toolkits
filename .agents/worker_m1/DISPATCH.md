# DISPATCH

You are worker_m1 (Archetype: teamwork_preview_worker).
Your working directory is: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_m1
Project root: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes

Task: Execute Milestone 1 — Structural File Relocation & Redundant Artifact Cleanup according to:
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\PROJECT.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\coordination\restructuring_proposal.md`
- `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_miner_1\handoff.md`

Detailed instructions:
1. Create necessary destination directories:
   - `apps/web`
   - `apps/desktop`
   - `core/polarization_engine/analysis`
   - `core/api/routers`
   - `core/api/services`
   - `data/calibrations`
   - `toolkits/laboratory/opus_macros`
   - `toolkits/calibration`
   - `toolkits/utils`
   - `tests/unit/backend`
   - `tests/integration`
   - `tests/benchmarks`
   - `tests/e2e`
   - `docs/papers/src`
   - `docs/papers/compiled`
   - `docs/user_guide`
   - `docs/physics`

2. Execute `git mv` operations:
   - Frontend:
     `git mv src/ apps/web/src`
     `git mv public/ apps/web/public`
     `git mv index.html apps/web/index.html`
     `git mv vite.config.ts apps/web/vite.config.ts`
     `git mv tailwind.config.js apps/web/tailwind.config.js`
     `git mv postcss.config.js apps/web/postcss.config.js`
     `git mv tsconfig.json apps/web/tsconfig.json`
     `git mv tsconfig.node.json apps/web/tsconfig.node.json`
     `git mv .eslintrc.cjs apps/web/.eslintrc.cjs`
     `git mv .eslintignore apps/web/.eslintignore` (if present)
   - Desktop:
     `git mv scripts/build_app.py apps/desktop/build_app.py`
   - Core Physics:
     `git mv backend/physics/* core/polarization_engine/` (including `materials/`, `analysis/`, etc.)
   - Core API:
     `git mv backend/api/* core/api/`
     `git mv backend/main.py core/api/main.py`
   - Data:
     `git mv backend/data/calibrations/* data/calibrations/`
   - Toolkits:
     `git mv scripts/opus_macros/* toolkits/laboratory/opus_macros/`
     `git mv scripts/attenuator_calibration.py toolkits/calibration/attenuator_calibration.py`
     `git mv scripts/tds_attenuator_processing.py toolkits/calibration/tds_attenuator_processing.py`
     `git mv scripts/find_formulas.py toolkits/utils/find_formulas.py`
     `git mv scripts/read_pdf.py toolkits/utils/read_pdf.py`
   - QA / Tests:
     `git mv backend/tests/test_api_integration.py tests/integration/test_api_integration.py`
     `git mv backend/tests/* tests/unit/backend/` (all remaining unit tests and conftest.py)
     `git mv backend/benchmarks/* tests/benchmarks/`
     `git mv e2e/* tests/e2e/`
   - Documentation & Papers:
     `git mv docs/*.tex docs/papers/src/` (7 .tex files: achromatic_polarization_guide_ru.tex, azimuth_singularity_correction.tex, customer_explanatory_note_en.tex, customer_explanatory_note_ru.tex, ellipticity_anomalies_report.tex, ftir_ellipsometry_guide.tex, phonon_resonance.tex)
     `git mv docs/*.pdf docs/papers/compiled/` (3 .pdf files: achromatic_polarization_guide_ru.pdf, customer_explanatory_note_en.pdf, customer_explanatory_note_ru.pdf)
     `git mv` user guide markdown files to `docs/user_guide/` (`USER_MANUAL.md`, `ATTENUATOR_STUDIO.md`, `ATTENUATOR_CALIBRATION_GUIDE_RU.md`, `TUTORIALS.md`)
     `git mv` physics guide markdown files to `docs/physics/` (`PHYSICS_METRICS.md`, `PHYSICS_METRICS_RU.md`, `GUIDE_EXPERIMENT_SETUP.md`, `ftir_ellipsometry_guide.md`, `opus_dde_connection_guide.md`, `opus_macro_guidelines.md`)
   - Clean up remaining backend root:
     If `backend/__init__.py` remains, remove it using `git rm` or move/delete. Remove empty directories if needed.

3. Redundant file deletion:
   - `git rm vite.config.js` (if tracked) or delete
   - `git rm vite.config.d.ts` (if tracked) or delete
   - `git rm .eslintrc.json` (if tracked) or delete
   - Delete 10 intermediate LaTeX artifacts in `docs/`: `*.aux`, `*.log`, `*.out`, `*.toc`
   - Delete any `.coverage` or stale cache files.

4. Verify `git status` shows renamed files (`R  ... -> ...`).

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Write your report to `handoff.md` in your working directory and notify the parent orchestrator via `send_message`.
