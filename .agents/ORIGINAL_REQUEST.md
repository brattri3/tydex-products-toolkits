# Original User Request

## 2026-08-27T18:11:17Z

# Teamwork Project Prompt — Draft

> Status: Launched
> Goal: Craft prompt → get user approval → delegate to teamwork_preview
> Requested team: [none — teamwork routes from the description]

Execute the repository restructuring and domain isolation according to the existing proposal. 

Working directory: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes`
Integrity mode: development

## Requirements

### R1. Move files into the new Monorepo structure
Following `coordination/restructuring_proposal.md`, use `git mv` to move all frontend code into `apps/web/`, backend physics into `core/polarization_engine/`, API code into `core/api/`, data into `data/calibrations/`, and tests into `tests/`.

### R2. Realign Configurations and Imports
Update `package.json`, `vite.config.ts`, and `pyproject.toml` to reflect the new structure. Update all Python imports (replace `backend.physics` with `polarization_engine` and `backend.api` with `api`).

### R3. Maintain green build and test suites
Ensure that the frontend builds successfully and that the backend test suite continues to pass after the move. Remove redundant configs and intermediate LaTeX build artifacts, updating `.gitignore`.

## Acceptance Criteria

### Programmatic Verification
- [ ] `npm run build` inside `apps/web/` executes successfully with exit code 0.
- [ ] `pytest tests/unit/backend` executes successfully with exit code 0.
- [ ] Running `git status` shows renamed files rather than deleted/added files (confirming `git mv` was used).

## 2026-08-27T21:44:28Z

# Teamwork Project Prompt — Draft

> Status: Launched
> Goal: Craft prompt → get user approval → delegate to teamwork_preview
> Requested team: Full team

Implement advanced matrix calculations (Mueller) and new physical metrics (Condition Number, Diattenuation) in the Python polarization engine. These metrics are read-only for user display and do not affect the optimization loss function.

Working directory: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes`
Integrity mode: development

## Requirements

### R1. Implement Mueller Matrix Math
In the `core/polarization_engine/` package (either in a new `mueller.py` or existing files), implement functions to construct 4x4 Mueller matrices for phase plates and to convert 2x2 Jones matrices into 4x4 Mueller matrices. Ensure operations support NumPy vectorization where applicable.

### R2. Implement New Physics Metrics
In `core/polarization_engine/analysis/metrics.py`, add calculations for:
- **Condition Number**: The condition number ($\kappa$) of the system's Jones matrix (ratio of largest to smallest singular value).
- **Diattenuation**: Calculated from the first row of the Mueller matrix.
Update `calculate_full_metrics` to return these new values in its output dictionary.

### R3. API Integration
Update the FastAPI Pydantic response models in `core/api/models.py` to include `condition_number` and `diattenuation` so the frontend can read them.

## Acceptance Criteria

### Programmatic Verification
- [ ] `pytest tests/unit/backend` executes successfully with exit code 0.
- [ ] New unit tests explicitly verify the math: e.g., converting a known Jones matrix to Mueller matches the analytical 4x4 matrix, and an ideal polarizer returns a diattenuation of 1.0.
- [ ] The API response schema tests pass, confirming the new fields are successfully serialized.
