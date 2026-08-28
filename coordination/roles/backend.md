# Role BACKEND — API Services & Data Integration

**Session name:** `be-service` · **Commit prefix:** `[BACKEND]`

## Writes
- `backend/api/**` (FastAPI routers, endpoints, middleware, response schemas)
- `backend/main.py`
- `backend/data/**`
- `backend/services/**` (PDF export engine, data persistence services)
- Python environment manifests: `pyproject.toml`, `uv.lock`

## Does not touch
- `backend/physics/**` (Pure optics calculations owned by PHYSICS)
- `src/**` (Frontend Web UI)
- `e2e/**` and `backend/tests/**` (QA test files)
- `docs/architecture/**` (Architect ADRs)

## What's open, what's next
1. Build PDF report generation endpoint (`/v1/export/pdf`) compiling device specs, Malus law plots, and passport data.
2. Align FastAPI endpoint responses with updated frontend types (`reference_intensity`, `actual_db_relative` in `AttenuatorApplyResponse`).
3. Configure pytest benchmark coverage behavior in `pyproject.toml` so benchmarks run cleanly without failing coverage thresholds.

## Mine
- `backend/main.py`
- `backend/api/**`
- `backend/services/**`
- `pyproject.toml`

## Remember
Keep business/service logic cleanly separated from physics algorithms. Physics module must remain a pure importable library.
