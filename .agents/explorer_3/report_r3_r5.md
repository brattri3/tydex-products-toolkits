# Diagnostic Report: R3 (Frontend) & R5 (Lab Toolkits)

**Date**: 2026-08-29
**Agent**: Explorer 3
**Working Directory**: `.agents/explorer_3/`
**Target Workspace**: `tydex-products-toolkits`

---

## 1. Executive Summary

This diagnostic dry-run investigated the **R3 Frontend** (`apps/web/`, React 18, Vite, TypeScript, Tailwind CSS, Recharts, Plotly) and **R5 Lab Toolkits** (`toolkits/`, `data/calibrations/`, `apps/desktop/`). 

### Overall Health Summary
- **Acceptance Criteria**:
  - `npm run typecheck`: **PASSED (0 errors)**.
  - `npm run lint:frontend`: **PASSED (0 errors, 0 warnings)**.
  - `npm run lint:backend`: **PASSED (0 checks failed)**.
  - `npm run test:frontend`: **PASSED (7/7 tests passed in 2 suites)**.
  - `npm run test:backend`: **PASSED (79/79 tests passed, 88.38% coverage)**.
  - `npm run build`: **PASSED (Code 0, bundle generated in 1m51s)**.
  - `npm run docs:generate`: **PASSED (MkDocs built in 6.52s)**.
- **Identified Issues / Edge Cases**:
  1. **[R5 / Desktop Packaging]**: `apps/desktop/build_app.py` line 20 checks `os.path.exists("dist")` in current working directory (root) instead of `apps/web/dist`, which can lead to false build failures when run from project root.
  2. **[R3 / Theme Inconsistency]**: `AppCard.tsx`, `AppStatCard.tsx`, and `AppTabs.tsx` in `apps/web/src/components/ui/` use hardcoded `slate-*` classes without `dark:...` variant counterparts, whereas `AppInput`, `AppDualInput`, `AppButton`, and `AppToggle` properly implement the dual theme (`midnight-*` / `dusty-*`).
  3. **[R3 / Design System Orphan]**: `AppCard.tsx` exists as a standardized atomic component but is unused in application pages (`apps/web/src/`).
  4. **[R3 / Bundle Optimization]**: `plotly` bundle chunk (`4,868 kB`) exceeds Vite's 1000 kB limit warning; dynamic `React.lazy` loading would optimize initial page load.

---

## 2. Acceptance Criteria Verification

| Command | Target Scope | Result | Execution Time | Notes / Warnings |
|---|---|---|---|---|
| `npm run typecheck` | `apps/web` (TypeScript 5.2.2) | **PASS (Code 0)** | ~9s | 0 type errors |
| `npm run lint:frontend` | ESLint (TS, TSX) | **PASS (Code 0)** | ~6s | 0 warnings, 0 errors |
| `npm run lint:backend` | Ruff (`core/`, `tests/`, `toolkits/`, `apps/desktop/`) | **PASS (Code 0)** | ~2s | All checks passed |
| `npm run test:frontend` | Vitest (`apps/web/`) | **PASS (Code 0)** | ~3.3s | 7 passed (api.test.ts, InputPanel.test.tsx) |
| `npm run test:backend` | Pytest (`tests/unit/backend/`) | **PASS (Code 0)** | ~121s | 79 passed, 88.38% test coverage |
| `npm run build` | Vite + TypeScript compile | **PASS (Code 0)** | 111s | Dist generated at `apps/web/dist` |
| `npm run docs:generate` | MkDocs Material | **PASS (Code 0)** | ~6.5s | Site built at `site/` |

---

## 3. R3: Frontend & Visualization Audit

### 3.1 Design System & Atomic UI Component Matrix (`apps/web/src/components/ui/`)

| Component | 4-State Compliance (Default, Hover, Active, Disabled/Loading) | Theme Support (`dark:...`) | Math Expression Parser | Accessibility & Key Controls | Status |
|---|---|---|---|---|---|
| `AppInput.tsx` | **Full**: Hover states, active ring focus, `isLocked` disabled state | **Full**: `dusty-*` and `midnight-*` classes | **Yes**: `parseMathExpression` (pi, math ops) | Desktop stepper arrows + Touch `+/-` stepper + Slider drawer | **Healthy** |
| `AppDualInput.tsx` | **Full**: Hover states, active ring focus, `isLocked` disabled state | **Full**: `dusty-*` and `midnight-*` classes | **Yes**: Synchronized $\pm$ tolerance & value | Desktop/touch controls, mouse wheel step, dual sliders | **Healthy** |
| `AppButton.tsx` | **Full**: Hover variants, `whileTap` scale spring, `isLoading` with spinner, `isLocked` with lock icon & shake | **Full**: Primary, secondary, ghost, outline, danger dark/light variants | N/A | Motion-backed button with forwardRef | **Healthy** |
| `AppToggle.tsx` | **Full**: Default, hover, active spring slider, `isDisabled`/`isLocked` | **Full**: `dusty-700 dark:bg-midnight-600` | N/A | Screen-reader input with custom animated thumb | **Healthy** |
| `AppTooltip.tsx` | **Full**: Pointer hover/leave/click | **Full**: `bg-midnight-700 border-dusty-600 dark:border-midnight-600` | N/A | Portal-rendered with dynamic viewport bounding | **Healthy** |
| `AppTabs.tsx` | **Partial**: Default, hover, active tab card | **Incomplete**: Missing `dark:` classes (`bg-slate-100/50`, `text-slate-900`) | N/A | Keyboard navigable tab buttons | **Warning: Theme Gap** |
| `AppStatCard.tsx` | **Partial**: Static card display | **Incomplete**: Missing `dark:` classes (`bg-white`, `text-slate-900`) | N/A | Reusable metric presenter | **Warning: Theme Gap** |
| `AppCard.tsx` | **Partial**: Static card container | **Incomplete**: Missing `dark:` classes (`bg-white`, `text-slate-900`) | N/A | Orphan component (not imported in pages) | **Warning: Unused & Theme Gap** |

### 3.2 Page & Routing Architecture

1. **`HomePage.tsx` (`/`)**:
   - Navigation launchpad to tools: Broadband Solver, Plate Constructor, THz Attenuator.
   - Fully styled with dark/light themes and localized translation support.
2. **`App.tsx` (`/broadband`)**:
   - **Inverse Optimization**: Achromatic & monochromatic solvers via `/api/calculate`, Nelder-Mead/Differential Evolution with merit function weighting (ellipticity, azimuth, purity, flatness, robustness).
   - **Direct Simulation**: Real-time multi-angle waveplate simulation with throttled auto-recalculation.
   - **Uncertainty Analysis**: Monte Carlo bootstrap simulation with confidence intervals.
   - **Visualizations**: 3D Poincare Sphere, Polarization Plane, Polarization Ellipses, Spectral Plots (Recharts & Plotly).
   - **Export & Log Facility**: CSV export (`generateSpectralDataCSV`), snapshot restoration, live console.
3. **`Constructor.tsx` (`/constructor`)**:
   - Dynamic multi-layer retarder stack builder (1 to 10 quartz plates).
   - Independent angle and thickness sliders, real-time recalculation, direct spectral graphing.
4. **`Attenuator.tsx` (`/attenuator`)**:
   - **Dual Interface Modes**:
     - **v1 Legacy Mode**: Direct/inverse optimization for Stokes parameters, transmission %, attenuation dB.
     - **v2 Experimental Scenarios Mode**: TDS PCA horizontal/vertical/custom emitter-detector geometry, Golay cell monochromatic/thermal configurations, absolute vs relative reference modes.
   - **Uncertainty Engine**: Live error propagation (`propagateUncertainty`) tracking polarizer angle tolerances and intensity noise.
   - **Product Passport**: Calibration dataset visualizer and report viewer.

---

## 4. R5: Lab Toolkits, Calibrations & Desktop Packaging Audit

### 4.1 Bruker OPUS Spectroscopy Macros (`toolkits/laboratory/opus_macros/auto_polarization_measure.mac`)
- **Control Interface**: Scripted automation for Bruker FTIR spectrometers.
- **Motor Control**: Interacts with sample rotator via DC52 motor controller command (`mot62=<Ang_num>`) with encoder ratio scaling (`<AngleOffset> * 4`).
- **Measurement Protocol**:
  1. Prompts operator to remove sample for initial 5-scan Background calibration (`SNM='Background'`).
  2. Executes parameterized rotation loops across angle table (`Angles.txt`) and accumulation count (`Number of Samples.txt`).
  3. Formats and exports `.dpt` ASCII spectral data files (`SaveAs` with tab delimiters).
  4. Robust failure handling (`AbortMacro` label): automatically acquires post-abort background baseline (`SNM='Background_Aborted'`).
  5. Concludes with final background drift measurement (`SNM='Background_Final'`).

### 4.2 Calibration Fitters & Signal Processing (`toolkits/calibration/`)
- **`tds_attenuator_processing.py`**:
  - `TDSSignalProcessor`: Loads raw time-domain waveforms (ps vs amplitude) and computes Fourier transform spectra via `np.fft.rfft`.
  - `MuellerAttenuatorModel`: Stokes vector rotation ($R(\theta)$) and wire-grid Mueller calculus ($M_{pol}$). Implements inverse solver for target intensity and azimuth.
  - `THzAttenuatorCalibrator`: Automatic batch processor for directory datasets (`*dark*.txt`, `bg*.txt`, `<angle>_bg<id>.txt`). Computes frequency-dependent power transmission $T(\omega) = \frac{|E_{sample} - E_{dark}|^2}{|E_{bg} - E_{dark}|^2}$, extracts frequency slices, and fits intrinsic wire-grid transmission ($T_p$) and extinction leakage ($T_s$) using Nelder-Mead optimization.
- **`attenuator_calibration.py`**:
  - Jones calculus modeling ($J_2 J_1 E_{in}$) with `scipy.optimize.minimize` for angle optimization.

### 4.3 Calibration Reference Datasets (`data/calibrations/`)
- **Repositories**: `data/calibrations/demo/` and `data/calibrations/TGC-W10-001/`.
- **Dataset Structure**:
  - 27 files per unit: $-90^\circ$ to $+90^\circ$ in $10^\circ$ steps.
  - 3 background runs (`bg1.txt`, `bg2.txt`, `bg3.txt`) to account for atmospheric drift during measurement sweeps.
  - 5 dark runs (`dark.txt` - `dark_5.txt`) for accurate noise floor and dynamic range subtraction.
  - Format: 3-column tab-delimited ASCII (time in ps, detected signal, motor coordinate).

### 4.4 Desktop Executable Packaging (`apps/desktop/build_app.py`)
- **Functionality**: Bundles FastAPI API backend, compiled React frontend, and polarization materials database into a single standalone executable using PyInstaller.
- **Detected Bug / Defect**:
  - Line 18 runs `npm run build`, which creates build assets in `apps/web/dist`.
  - Line 20 performs:
    ```python
    if not os.path.exists("dist"):
        print("Frontend build failed: 'dist' folder not found.")
        sys.exit(1)
    ```
  - When executed from the repository root, `dist` does not exist at root (it is located at `apps/web/dist`), causing the packaging script to abort prematurely before invoking PyInstaller.
  - **Proposed Fix**: Change `if not os.path.exists("dist"):` to `if not os.path.exists(os.path.join("apps", "web", "dist")):` or check both locations.

---

## 5. Detected Warnings & Edge Cases Summary

| ID | Domain | File / Location | Issue Description | Severity | Recommendation |
|---|---|---|---|---|---|
| **W-R5-01** | R5 Desktop | `apps/desktop/build_app.py:20` | Checks `"dist"` at root instead of `"apps/web/dist"` after `npm run build`. | **HIGH** | Update path check to `apps/web/dist` in `build_app.py`. |
| **W-R3-01** | R3 Frontend | `apps/web/src/components/ui/AppTabs.tsx:22-39` | Uses hardcoded `bg-slate-100/50`, `text-slate-900`, `text-slate-500` without dark mode classes. | **MEDIUM** | Add `dark:bg-midnight-800 dark:border-midnight-600 dark:text-midnight-100`. |
| **W-R3-02** | R3 Frontend | `apps/web/src/components/ui/AppStatCard.tsx:24-38` | Uses `bg-white`, `text-slate-900` without dark mode classes. | **MEDIUM** | Add `dark:bg-midnight-800 dark:border-midnight-600 dark:text-midnight-100`. |
| **W-R3-03** | R3 Frontend | `apps/web/src/components/ui/AppCard.tsx` | Standard card component is unused in frontend pages and lacks dark mode classes. | **LOW** | Standardize card containers across `App.tsx` and `Attenuator.tsx` or update styling. |
| **W-R3-04** | R3 Frontend | `apps/web/vite.config.ts` | Plotly vendor chunk is 4.86 MB minified, triggering Rollup chunk size warnings. | **LOW** | Consider `React.lazy` code splitting for `PlotPanel` and `PoincareSphere`. |
| **W-R3-05** | R3 Frontend | `apps/web/src/` | Frontend test suite has only 2 test files (7 tests). | **LOW** | Expand Vitest test coverage for `AppDualInput`, `AppButton`, `Constructor`. |

---

## 6. Prioritized Recommendations

### Priority 1: Fix Desktop Packaging Path Check
- In `apps/desktop/build_app.py`:
  ```python
  # Before:
  if not os.path.exists("dist"):
      print("Frontend build failed: 'dist' folder not found.")
      sys.exit(1)

  # After:
  frontend_dist = os.path.join("apps", "web", "dist")
  if not os.path.exists(frontend_dist) and not os.path.exists("dist"):
      print(f"Frontend build failed: neither '{frontend_dist}' nor 'dist' folder found.")
      sys.exit(1)
  ```

### Priority 2: Update `AppTabs`, `AppStatCard`, and `AppCard` for Dark Theme Parity
- Add Tailwind dark mode classes matching the `midnight-*` palette established in `tailwind.config.js`.

### Priority 3: Frontend Test Suite Expansion
- Add Vitest unit tests for `AppDualInput` (tolerance math parsing and clamping), `AppButton` (loading/locked states), and `Constructor` plate management.
