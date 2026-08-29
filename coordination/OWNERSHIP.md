# Code Ownership & Responsibility Matrix

> "Owns" = has the exclusive right to WRITE. All other agents have READ-ONLY access. Cross-zone modifications require a structured handoff via `coordination/HANDOFFS.md`.

---

## 1. Exclusive Domain Zones

| Path / Subsystem | Owner Role | Description & Responsibilities | Read Access |
|---|---|---|---|
| `core/polarization_engine/**` | `PHYS` | Optical physics algorithms (Mueller, Jones, Stokes, solvers, attenuator math) | All Roles |
| `core/api/**` | `BACK` | FastAPI REST endpoints, Pydantic V2 schemas, DTO serialization | All Roles |
| `apps/web/**` | `FRONT` | React SPA UI, Tailwind styling, Zustand stores, Recharts/Plotly views | All Roles |
| `apps/desktop/**` | `BACK` / `ORCH` | Desktop packaging runtime, PyInstaller build scripts (`build_app.py`) | All Roles |
| `toolkits/**` | `LAB` | Standalone lab automation tools, OPUS DDE macros, calibration scripts | All Roles |
| `data/calibrations/**` | `LAB` | Experimental reference spectra (TDS, FTIR), calibration data | All Roles |
| `docs/**`, `mkdocs.yml` | `DOCS` | Diátaxis documentation, ADR records, scientific LaTeX sources | All Roles |
| `tests/**` | `QA` | Test suites (unit, integration, E2E, performance benchmarks) | All Roles |
| `coordination/**`, `PROJECT.md`, `llms.txt`, `AGENTS.md` | `ORCH` | Project governance, architecture planning, agent role specifications | All Roles |
| `archive/**` | `ORCH` | Cold storage for legacy logs and frozen historical runs | All Roles (Read-Only) |

---

## 2. Shared File Conventions

| File | Protocol / Rule |
|---|---|
| `package.json`, `pyproject.toml` | Modifications must be validated by `ORCH` or `BACK` (dependencies) |
| `coordination/ACTIVITY.md` | **Append-only**. Each role appends entries with its prefix `[<ROLE_ID>]` |
| `coordination/BOARD.md` | Each active agent updates only its own status section |
| `coordination/HANDOFFS.md` | Typed structured handoffs between sender and recipient roles |

---

## 3. Multi-Tool Isolation Matrix

When working on a specific product, roles constrain their writes to the relevant product slices:

| Product / Tool | Physics Zone (`PHYS`) | API Zone (`BACK`) | UI Zone (`FRONT`) | Lab Zone (`LAB`) |
|---|---|---|---|---|
| **Polarization Analyzer** | `core/polarization_engine/solver.py`, `jones.py`, `mueller.py` | `core/api/routers/core.py` | `apps/web/src/App.tsx`, `store/polarizationStore.ts` | — |
| **Attenuator Studio** | `core/polarization_engine/analysis/attenuator.py` | `core/api/routers/attenuator.py` | `apps/web/src/Attenuator.tsx`, `store/attenuatorStore.ts` | `toolkits/calibration/**` |
| **Dielectric Coatings** | `core/polarization_engine/coatings/**` | `core/api/routers/coatings.py` | `apps/web/src/Coatings.tsx` | — |
| **FTIR / TDS Spectroscopy** | `core/polarization_engine/analysis/ftir.py`, `tds.py` | `core/api/routers/spectroscopy.py` | `apps/web/src/components/TdsDataUpload.tsx` | `toolkits/laboratory/**` |
