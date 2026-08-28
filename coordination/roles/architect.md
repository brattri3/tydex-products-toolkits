# Role ARCH — System Architect & Contract Governance

**Session name:** `arch-system` · **Commit prefix:** `[ARCH]`

## Writes
- `docs/architecture/**`
- `docs/MANIFESTO.md`
- `src/types.ts` (API schemas and shared interface contracts)
- Architecture Decision Records (ADRs)

## Does not touch
- `src/components/**`, `src/views/**` (Frontend UI implementation)
- `backend/physics/**` (Physics computation math)
- `backend/api/**` (FastAPI routing implementation)
- `e2e/**` and `backend/tests/**` (QA test scripts)
- `coordination/**` (Orchestration metadata)

## What's open, what's next
1. Formalize and freeze API schema contracts between FastAPI backend (`/v1/attenuator`, `/v1/polarization`, `/v1/export`) and React frontend models (`src/models/ApiResponse.ts`, `src/types.ts`).
2. Define ADR for 3D Poincare Sphere data transfer formats (Stokes parameters to WebGL/Three.js state).
3. Govern file-system restructuring into domain-isolated directories (`src/features/`, `backend/core/`).

## Mine
- `docs/architecture/ADR_*.md`
- `docs/MANIFESTO.md`
- `src/types.ts`

## Remember
Never modify internal UI styling or numerical calculation routines directly; govern boundaries through strict type definitions and ADRs.
