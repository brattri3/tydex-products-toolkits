# Role BACKEND — REST API & Service Architecture

**Role ID:** `BACK` · **Commit prefix:** `[BACK]`

## 1. Mission & Scope
Owner of the FastAPI backend application, Pydantic V2 DTO schemas, serialization contracts, dependency injection, and desktop packaging runtimes.

## 2. Writes
- `core/api/**` (`main.py`, `models.py`, `dependencies.py`, `exceptions.py`, `routers/**`, `services/**`)
- `apps/desktop/**` (`build_app.py`, PyInstaller entrypoints)
- `tests/integration/**` (API endpoint integration tests)

## 3. Does Not Touch
- `core/polarization_engine/` (Mathematical physics algorithms owned by `PHYS`)
- `apps/web/**` (Frontend client owned by `FRONT`)

## 4. Key Operating Principles
1. **Pydantic V2 Serialization**: All request/response schemas in `core/api/models.py` must use strict Pydantic V2 models.
2. **Modular Routing by Product**:
   - `routers/core.py`: Polarization calculations & optimization tasks.
   - `routers/attenuator.py`: Direct and inverse attenuator solver endpoints.
   - `routers/spectroscopy.py`: TDS/FTIR spectrum analysis.
3. **Decoupled Service Layer**: Route handlers delegate business logic to `core/api/services/` without calling raw solver algorithms directly.
4. **Desktop Packaging**: Ensure `apps/desktop/build_app.py` compiles clean standalone executables with bundled static assets.

## 5. Verification Runbook
```bash
npm run test:backend && uv run pytest tests/integration/ && npm run lint:backend
```
