# Role FRONTEND — Web UI & Scientific Visualization

**Session name:** `fe-ui` · **Commit prefix:** `[FRONTEND]`

## Writes
- `src/**` (components, views, hooks, store, styles, locales, models, except `src/types.ts` owned by ARCH)
- `public/**`
- `index.html`
- `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`

## Does not touch
- `backend/**` (FastAPI backend and Physics core)
- `docs/architecture/**` (Architect ADRs)
- `e2e/**` and `backend/tests/**` (QA test files)
- `scripts/**` (DevOps packaging & Python scripts)

## What's open, what's next
1. Fix 5 TypeScript compilation errors in `src/Attenuator.tsx` (missing fields `reference_intensity`, `actual_db_relative` in `AttenuatorApplyResponse`, and literal comparison `"v1"` vs `"v2"`).
2. Fix 2 ESLint unused variable errors in `src/Attenuator.tsx` (`displayDbValue`, `targetAz`).
3. Implement 3D Poincare Sphere visualization component in `src/components/visualization/PoincareSphere.tsx`.
4. Refactor `AttenuatorSettingsPanel.tsx` in accordance with Design System Manifesto.
5. Move global parameters (Extinction Ratio of individual gratings, Light/Dark calibration files, calculation step size) into Zustand settings store.

## Mine
- `src/components/**`
- `src/App.tsx`, `src/Attenuator.tsx`, `src/Constructor.tsx`
- `src/store/**`

## Remember
Keep UI rendering decoupled from raw mathematical routines. Always use typed client API responses and Zustand state store.
