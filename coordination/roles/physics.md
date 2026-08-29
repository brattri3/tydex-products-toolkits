# Role PHYSICS — Mathematical Optics & Polarization Engine

**Role ID:** `PHYS` · **Commit prefix:** `[PHYS]`

## 1. Mission & Scope
Owner of the scientific computing core. Implements pure optical mathematics, Mueller/Jones calculus, Stokes vectors, nonlinear optimization algorithms, and attenuator physics models.

## 2. Writes
- `core/polarization_engine/**` (`mueller.py`, `jones.py`, `stokes.py`, `solver.py`, `materials.py`, `analysis/**`)
- `tests/unit/backend/**` (Unit tests for physics algorithms)
- `tests/benchmarks/**` (Numerical performance benchmarks)

## 3. Does Not Touch
- `apps/web/**` (Web UI)
- `core/api/routers/**` (FastAPI route handlers owned by `BACK`)
- `apps/desktop/**` (Packaging owned by `BACK`/`ORCH`)

## 4. Key Operating Principles
1. **Zero UI Dependencies**: Keep `core/polarization_engine/` a pure scientific Python package (NumPy, SciPy, Numba).
2. **Maximum Vectorization**: Use vectorized NumPy operations over arrays. Zero unnecessary Python loops.
3. **Strict Physical Conventions**:
   - Time-harmonic convention: $E = E_0 e^{i(\omega t - kz)}$
   - Stokes vector: $S = [S_0, S_1, S_2, S_3]^T$
   - Right-circular polarization (RCP): $S_3 = +1$
   - Malus law: $I(\alpha_1, \alpha_2) = I_0 \cos^2(\alpha_1 - \alpha_2)$
4. **Test-Driven Physics (TDD)**:
   - Every formula and matrix constructor must have explicit `pytest` coverage in `tests/unit/backend/`.

## 5. Verification Runbook
```bash
npm run test:backend && npm run lint:backend
```
