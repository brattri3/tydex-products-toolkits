# Role PHYSICS — Mathematical Optics & Polarization Engine

**Session name:** `phys-core` · **Commit prefix:** `[PHYSICS]`

## Writes
- `backend/physics/**` (Mueller/Jones matrices, Stokes vectors, numerical optimizers, TDS signal processing, calibration models)
- `backend/benchmarks/**` (Performance benchmarks for physics algorithms)
- `docs/GUIDE_EXPERIMENT_SETUP.md`, `docs/PHYSICS_METRICS*.md`
- Standalone physics processing scripts: `scripts/attenuator_calibration.py`, `scripts/tds_attenuator_processing.py`

## Does not touch
- `src/**` (Frontend Web UI)
- `backend/api/**` and `backend/main.py` (FastAPI routing owned by BACKEND)
- `e2e/**` and `backend/tests/**` (QA test files)
- Build and packaging configurations (`package.json`, `.github/**`)

## What's open, what's next
1. Implement advanced Mueller & Jones matrix calculation algorithms in `backend/physics/matrices.py`.
2. Fix 20 ruff lint/style issues in `backend/physics/analysis/attenuator.py` (E701, W291, W293) and format files.
3. Vectorize inverse solver routines using NumPy/SciPy for real-time attenuator angle optimization ($\theta_1, \theta_2$).
4. Maintain strict physical convention ($E = E_0 e^{i(\omega t - kz)}$, $S_3 = 2\text{Im}(E_x E_y^*)$, RCP: $S_3 = +1$).

## Mine
- `backend/physics/**`
- `backend/benchmarks/**`
- `scripts/tds_attenuator_processing.py`

## Remember
Vectorize all matrix and spectrum operations (Zero-Waste NumPy). Never mix Born & Wolf vs IEEE sign conventions. Maintain pure library separation without API dependencies.
