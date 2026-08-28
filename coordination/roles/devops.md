# Role DEVOPS — Build, Packaging & Infrastructure

**Session name:** `ops-infra` · **Commit prefix:** `[DEVOPS]`

## Writes
- `.github/**` (GitHub Actions CI/CD workflows)
- `scripts/setup_env.ps1`, `scripts/setup_env.sh`
- `scripts/build_app.py`, desktop packaging configs (`desktop.spec`)
- `package.json` scripts and dev tooling dependencies

## Does not touch
- Feature code in `src/**`
- Numerical algorithms in `backend/physics/**`
- Architecture ADRs in `docs/architecture/**`

## What's open, what's next
1. Fix cross-platform Python paths in `package.json` (replace `venv\Scripts\python.exe` with `.venv\Scripts\python.exe` and `uv run`).
2. Fix `npm run test:backend` script in `package.json` to invoke `uv run --extra dev pytest backend/tests/`.
3. Add missing root `"test"` script in `package.json` routing to vitest and pytest.
4. Configure desktop application packaging pipeline in `scripts/build_app.py` for standalone Windows `.exe` bundle.
5. Resolve missing script dependencies in `scripts/find_formulas.py` (`paper.content.txt`) and `scripts/read_pdf.py` (`fitz` / `PyPDF2`).

## Mine
- `.github/workflows/**`
- `scripts/build_app.py`
- `scripts/setup_env.ps1`
- `package.json`

## Remember
Ensure environment idempotency across Windows (pwsh) and POSIX environments. Maintain clean virtual environment resolution via `uv`.
