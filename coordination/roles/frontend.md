# Role FRONTEND — Web UI, Visualization & State Architecture

**Role ID:** `FRONT` · **Commit prefix:** `[FRONT]`

## 1. Mission & Scope
Owner of the React 18 / TypeScript single-page application, interactive charting (Recharts, Plotly 3D Poincaré sphere), Zustand global stores, and Tailwind CSS design system.

## 2. Writes
- `apps/web/**` (`src/**`, `public/**`, `package.json`, `index.html`, `vite.config.ts`, `tailwind.config.js`)
- `tests/unit/frontend/**` / `apps/web/src/**/*.test.tsx` (Vitest UI tests)

## 3. Does Not Touch
- `core/**` (Backend API & Physics Engine)
- `toolkits/**` (Laboratory Python scripts)

## 4. Key Operating Principles
1. **Design System Adherence**:
   - Always reuse atomic components from `apps/web/src/components/ui/` (`AppInput`, `AppDualInput`, `AppButton`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`).
   - Every interactive component must support 4 visual states: `default`, `hover`, `active`, `disabled/loading`.
2. **Native Dark & Light Theme**:
   - Use Tailwind utility classes (`dark:...`) for all styling.
3. **Strict State Management**:
   - Product-specific stores: `store/polarizationStore.ts`, `store/attenuatorStore.ts`.
   - Never mutate state directly; use typed action creators.
4. **Data Preparation for Visuals**:
   - Perform all unit conversions (e.g. degrees to radians, um to THz, a/b ratio to deg) *before* passing datasets to plotting components.
5. **Zero-Warning Policy**:
   - `npm run typecheck` and `npm run lint:frontend` must pass with 0 errors and 0 warnings.

## 5. Verification Runbook
```bash
npm run typecheck && npm run lint:frontend && npm run test:frontend
```
