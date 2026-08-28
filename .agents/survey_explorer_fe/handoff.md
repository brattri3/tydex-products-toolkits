# Frontend Codebase & Configuration Survey Handoff Report

**Agent:** `survey_explorer_fe`  
**Working Directory:** `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\survey_explorer_fe`  
**Date:** 2026-08-27  

---

## 1. Observation

### 1.1 Current Frontend Directory & Configuration Inventory
- **Source Files (`src/`):** Contains 66 files across subdirectories `components/`, `components/ui/`, `data/`, `hooks/`, `lib/`, `locales/`, `models/`, `store/`, `utils/`, and root files `App.tsx`, `Attenuator.tsx`, `Constructor.tsx`, `i18n.ts`, `index.css`, `main.tsx`, `setupTests.ts`, `types.ts`.
- **Static Assets (`public/`):** Contains `public/logos/` with 8 SVG/PNG brand assets (`logo-full.svg`, `logo-icon.svg`, `logo-icon.png`, `logo-text.svg`, `logo-text.png`, `logo_horizon.png`, `logo_vert.png`, `README.md`).
- **HTML Entrypoint (`index.html`):** Located at root. Line 14: `<script type="module" src="/src/main.tsx"></script>`. Favicon link at Line 5: `<link rel="icon" type="image/svg+xml" href="/vite.svg" />` (note: `vite.svg` does not exist in `public/`).
- **Vite Configuration (`vite.config.ts`):** Located at root. Configures React plugin, manual chunks (`plotly`, `recharts`, `motion`), proxy `/api` -> `http://127.0.0.1:8005/api/v1`, and Vitest jsdom test runner (`exclude: ['node_modules', 'e2e', 'arhive', 'dist']`).
- **TypeScript Configurations:**
  - `tsconfig.json`: Root level, includes `["src", "App.tsx"]`, moduleResolution: `"Node"`, strict mode enabled.
  - `tsconfig.node.json`: Root level, includes `["vite.config.ts", "playwright.config.ts", "e2e"]`.
- **Styling Configurations:**
  - `tailwind.config.js`: Root level, content glob `["./index.html", "./src/**/*.{js,ts,jsx,tsx}"]`. Defines custom theme colors `midnight`, `dusty`, `teal`.
  - `postcss.config.js`: Root level, includes plugins `tailwindcss` and `autoprefixer`.
- **Linter & Code Style Configurations:**
  - `.eslintrc.cjs`: Extends `eslint:recommended`, `plugin:@typescript-eslint/recommended`, `plugin:react-hooks/recommended`.
  - `.eslintignore`: Contains `arhive/`.
  - `.prettierrc`: Prettier formatting rules.
- **Root `package.json`:** Currently monolithic, containing all frontend dependencies, devDependencies, backend scripts, and test scripts.

### 1.2 Build & Test Command Execution Observations
- **`npm run build` Execution Result:**
  - Command: `tsc && vite build`
  - Exit code: `1` (Failure)
  - Verbatim Output:
    ```
    src/Attenuator.tsx(274,23): error TS2339: Property 'reference_intensity' does not exist on type 'AttenuatorApplyResponse'.
    src/Attenuator.tsx(281,27): error TS2339: Property 'actual_db_relative' does not exist on type 'AttenuatorApplyResponse'.
    src/Attenuator.tsx(289,23): error TS2339: Property 'reference_intensity' does not exist on type 'AttenuatorApplyResponse'.
    src/Attenuator.tsx(307,25): error TS2339: Property 'actual_db_relative' does not exist on type 'AttenuatorApplyResponse'.
    src/Attenuator.tsx(807,28): error TS2367: This comparison appears to be unintentional because the types '"v1"' and '"v2"' have no overlap.
    ```
- **Discrepancy in `src/types.ts` vs Backend Contract:**
  - `src/types.ts` (lines 250-256):
    ```ts
    export interface AttenuatorApplyResponse {
      alpha1: number;
      alpha2: number;
      S_out: number[];
      actual_intensity: number;
      goal_intensity: number;
    }
    ```
  - `backend/api/models.py` (lines 160-167):
    ```python
    class AttenuatorApplyResponse(BaseModel):
        alpha1: float
        alpha2: float
        S_out: List[float]
        actual_intensity: float
        goal_intensity: float
        reference_intensity: Optional[float] = None
        actual_db_relative: Optional[float] = None
    ```
- **Type Narrowing Comparison in `src/Attenuator.tsx`:**
  - Line 715: `{(activeTab === 'analysis' || activeTab === 'inputs') && calibratedDs && activeInterfaceMode === 'v1' && (`
  - Line 807 (inside the `'v1'` block): `{activeInterfaceMode === 'v2' && attenuationDisplayMode === 'relative' ? 'Output Intensity (Relative)' : 'Output Intensity (Normalized)'}`
  - Because `activeInterfaceMode` is narrowed to `'v1'`, comparing with `'v2'` causes `TS2367`.
- **Vitest Execution Result (`npm run test:frontend`):**
  - Exit code: `0` (Success).
  - Output: `Test Files 2 passed (2), Tests 7 passed (7)`. Tested `src/lib/api.test.ts` and `src/components/InputPanel.test.tsx`.
- **ESLint Execution Result (`npm run lint`):**
  - Exit code: `1` (Failure).
  - Verbatim Output:
    ```
    src/Attenuator.tsx
      279:9   error  'displayDbValue' is assigned a value but never used  @typescript-eslint/no-unused-vars
      380:71  error  'targetAz' is defined but never used                 @typescript-eslint/no-unused-vars
    ```

### 1.3 Import Analysis
- All TypeScript imports across `src/` use relative paths (`../`, `../../`, `./`).
- No direct filesystem imports point outside `src/` to `backend/`, `core/`, or root files.
- No `@/` path alias is currently in use in `src/`.

---

## 2. Logic Chain

1. **Monorepo Encapsulation:**
   - To achieve complete domain isolation for the frontend application according to `coordination/restructuring_proposal.md`, all UI code, web static assets, and web build tooling must reside inside `apps/web/`.
   - Files to move via `git mv`:
     - `src/` -> `apps/web/src/`
     - `public/` -> `apps/web/public/`
     - `index.html` -> `apps/web/index.html`
     - `vite.config.ts` -> `apps/web/vite.config.ts`
     - `tailwind.config.js` -> `apps/web/tailwind.config.js`
     - `postcss.config.js` -> `apps/web/postcss.config.js`
     - `tsconfig.json` -> `apps/web/tsconfig.json`
     - `tsconfig.node.json` -> `apps/web/tsconfig.node.json`
     - `.eslintrc.cjs` -> `apps/web/.eslintrc.cjs`
     - `.eslintignore` -> `apps/web/.eslintignore`

2. **NPM Workspaces Setup:**
   - The root `package.json` should declare `"workspaces": ["apps/web"]`.
   - The root `package.json` should retain repo-level devDependencies (`concurrently`, `husky`, `lint-staged`, `@playwright/test`, `@colbymchenry/codegraph`) and provide top-level scripts that delegate to `apps/web` (e.g. `"build": "npm --workspace=apps/web run build"`, `"test:frontend": "npm --workspace=apps/web run test"`, `"dev:frontend": "npm --workspace=apps/web run dev"`).
   - An `apps/web/package.json` package must be created with package name `@tydex/web` (or `web`), containing all React runtime and development dependencies (`react`, `react-dom`, `lucide-react`, `zustand`, `recharts`, `plotly.js-dist-min`, `react-plotly.js`, `tailwindcss`, `vite`, `vitest`, `eslint`, `typescript`, etc.).

3. **Vite & TypeScript Path Alias Alignment:**
   - Adding `resolve: { alias: { '@': resolve(__dirname, './src') } }` in `apps/web/vite.config.ts` and `"baseUrl": "."`, `"paths": { "@/*": ["src/*"] }` in `apps/web/tsconfig.json` establishes canonical path alias support without breaking existing relative imports.
   - `apps/web/tsconfig.json` include should be updated from `["src", "App.tsx"]` to `["src"]`.
   - `apps/web/tsconfig.node.json` include should be updated to `["vite.config.ts"]` (since `e2e` moves to root `tests/e2e/`).

4. **Green Build Resolution Prerequisites:**
   - `src/types.ts`: Add `reference_intensity?: number;` and `actual_db_relative?: number;` to interface `AttenuatorApplyResponse`.
   - `src/Attenuator.tsx`: Fix line 807 by removing unreachable `'v2'` check within the `'v1'` block, and clean up the unused variables on lines 279 and 380 to pass both `npm run build` and `npm run lint`.

---

## 3. Caveats

1. **Favicon Reference:** `index.html` references `/vite.svg`, but `public/` only contains `logos/`. While this does not break `vite build`, replacing the favicon link with `/logos/logo-icon.svg` will prevent 404s in runtime browser consoles.
2. **Playwright E2E Tests:** `playwright.config.ts` and `e2e/` reside at root. In the target monorepo, `e2e/` moves to `tests/e2e/`. `playwright.config.ts` can either reside at root with `testDir: './tests/e2e'` or inside `tests/e2e/`.
3. **Prettier Config:** `.prettierrc` can remain at repository root so it formats both frontend and backend files, or be symlinked/copied if workspace-isolated tooling requires it.

---

## 4. Conclusion

The frontend codebase is well-structured and already cleanly decoupled from the backend Python layer (zero direct Python/backend dependencies in `src/`). To execute the restructuring cleanly:
1. Move frontend files into `apps/web/` using `git mv`.
2. Configure NPM workspaces in root `package.json` and create `apps/web/package.json`.
3. Configure path alias `@` in `apps/web/vite.config.ts` and `apps/web/tsconfig.json`.
4. Fix the 5 TypeScript errors and 2 ESLint warnings in `src/types.ts` and `src/Attenuator.tsx` so that `npm run build` inside `apps/web/` exits with code 0.

---

## 5. Verification Method

### 5.1 Verification Commands
Once the restructuring and type fixes are executed:

1. **Verify Frontend Build inside `apps/web/`:**
   ```powershell
   cd apps/web
   npm run build
   ```
   *Expected:* Exit code 0, dist bundle emitted in `apps/web/dist/`.

2. **Verify Frontend Unit Tests:**
   ```powershell
   cd apps/web
   npm run test
   ```
   *Expected:* Exit code 0, all 7 tests in 2 test files pass.

3. **Verify Frontend Linter:**
   ```powershell
   cd apps/web
   npm run lint
   ```
   *Expected:* Exit code 0, 0 errors, 0 warnings.

4. **Verify Root Workspace Proxy Scripts:**
   ```powershell
   npm run build
   npm run test:frontend
   ```
   *Expected:* Exit code 0 from root repository directory.

### 5.2 Invalidation Conditions
- Any file in `apps/web/src/` attempts to import from `core/` or `backend/` across the workspace process boundary.
- `npm run build` fails inside `apps/web/` due to unresolved TypeScript errors or missing packages.
- Root scripts fail to locate `apps/web` workspace tasks.
