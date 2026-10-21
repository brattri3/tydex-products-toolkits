# Project: TYDEX Polarization Platform — Visual Design System & Bento Grid Hero

## Architecture
The platform is an industrial deep-tech suite for THz optics, simulation, inverse optimization, and hardware calibration of TYDEX multi-plate polarization devices.
- **Frontend Architecture**: React 18, TypeScript, Vite, Tailwind CSS 3.4, Lucide React, Framer Motion.
- **Backend Architecture**: Python 3.10+, FastAPI, NumPy, SciPy (pure vectorized physics engine with zero UI dependencies).
- **Design System Standards**: 2025–2026 scientific deep-tech aesthetic, WCAG 2.2 AAA contrast hierarchy, dual-font system (`Inter` UI copy + `JetBrains Mono` / `font-mono tabular-nums` for scientific values), 4-state interactivity, and reactive internationalization (`i18next` with `ru` and `en`).

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Surface Elevation Tokens | Add semantic surface tokens (`surface-base`, `surface-panel`, `surface-elevated`, `surface-border`, `surface-border-focus`) for Dark (`midnight-950..100`) and Light (`dusty-950..100`) palettes in `tailwind.config.js` and `index.css` | M1 | Survey |
| 2 | Dual-Font Typography System | Map `Inter` to `font-sans` and `JetBrains Mono` to `font-mono` in `tailwind.config.js`; enforce `font-mono tabular-nums` for all physical dimensions, wavelengths, frequencies, angles, matrix coefficients, and metrics | M1 | Survey |
| 3 | WCAG 2.2 AAA Contrast Hierarchy | Ensure all text-to-background contrast ratios strictly meet WCAG 2.2 AAA (>= 7:1 for body copy, >= 4.5:1 for headings/large text, >= 3:1 for interactive borders and focus rings) | M1 | Survey |
| 4 | Atomic Component 4-State Upgrade | Upgrade `AppButton`, `AppInput`, `AppDualInput`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`, `AppSelect`, `AppTooltip` with 4 states (`default`, `hover`, `active`, `focus-visible`), WCAG AAA contrast, and `tabular-nums` | M1 | Survey |
| 5 | Modular Bento Grid Layout | Refactor `apps/web/src/components/HomePage.tsx` into a responsive 4-cell Bento Grid (`lg:grid-cols-12`) with fluid scaling from 375px to 2560px and zero horizontal overflow | M2 | Survey |
| 6 | Cell 1: Broadband Studio Hero Card | Featured 8-col card with live SVG multi-frequency Stokes / polarization ellipse micro-teaser, capability tags (`Differential Evolution`, `Achromatic Optimization`, `Bootstrap Uncertainty`), RMS/BW/Speed metrics, and launch CTA | M2 | Survey |
| 7 | Cell 2: Attenuator Studio Card | High-contrast 4-col card with certified Menlo Systems TDS spectrometer calibration badge, dynamic dB <-> % conversion preview, direct task rotator solver teaser, and launch CTA | M2 | Survey |
| 8 | Cell 3: Constructor Studio Card | 4-col optical CAD card with isometric multi-plate crystal quartz stack schematic, real-time Jones calculus formula display, plate tags, and launch CTA | M2 | Survey |
| 9 | Cell 4: Platform Technical Strip | 8-col horizontal ribbon with 4 verified metrics (`<10 ms Real-time Solver`, `0.1–3.0 THz TDS Calibrated Spectrum`, `100% Deterministic Jones Calculus`, `WCAG 2.2 AAA Standards`) | M2 | Survey |
| 10 | 4-State Tactile Bento Interactivity | Implement pointer-tracking radial ambient glow (`radial-gradient`), border highlight, tactile active press (`active:scale-[0.985]`), and accessible focus rings on all Bento cards | M2 | Survey |
| 11 | Complete RU / EN Localization | Add 28 dictionary keys to `en.json` and `ru.json` covering all landing page copy, hero headings, Bento card descriptions, capability tags, calibration badges, and metrics | M3 | Survey |
| 12 | Reactive Locale & Theme Consistency | Wire `useTranslation()` across all landing components and ensure 100% reactive switching between RU/EN and Dark/Light modes with zero hardcoded English strings | M3 | Survey |
| 13 | Playwright Visual Standards E2E Suite | Create `tests/e2e/landing_visual_standards.spec.ts` testing contrast ratios, 8 viewports (375px to 2560px), tabular monospace metrics, focus rings, and RU/EN/Dark/Light toggling | E2E | Survey |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Design Tokens & WCAG 2.2 AAA Hierarchy | `apps/web/tailwind.config.js`, `apps/web/src/index.css`, `apps/web/src/components/ui/*` | none | IN_PROGRESS |
| M2 | Landing Page Bento Grid Architecture | `apps/web/src/components/HomePage.tsx`, `apps/web/src/components/home/*` | M1 | PLANNED |
| M3 | Internationalization & Design Consistency | `apps/web/src/locales/en.json`, `apps/web/src/locales/ru.json`, `apps/web/src/components/HomePage.tsx` | M1, M2 | PLANNED |
| E2E | Playwright Visual Standards Test Suite | `tests/e2e/pages/HomePage.ts`, `tests/e2e/landing_visual_standards.spec.ts` | none (opaque-box) | IN_PROGRESS |
| M4 | Final Integration & Adversarial Hardening | Full verification runbook (`typecheck`, `lint`, `test`, Playwright visual suite), forensic audit, multi-review | M1, M2, M3, E2E | PLANNED |

## Interface Contracts
### Design Tokens ↔ UI Components & Bento Cards
- Tailwind Classes: `bg-surface-base`, `bg-surface-panel`, `bg-surface-elevated`, `border-surface-border`, `hover:border-surface-border-focus`.
- Dark palette text: `text-midnight-100` (primary, >= 15:1), `text-midnight-400` (muted, >= 7:1).
- Light palette text: `text-dusty-100` (primary, >= 14:1), `text-dusty-400` (muted, >= 7:1).
- Brand Teal: `#009CD7` (accent/border), `#005D82` (`teal-text` light mode text), `#38BDF8` (`teal-text-dark` dark mode text).
- Numeric styling: `font-mono tabular-nums`.

### Bento Grid ↔ Internationalization (`apps/web/src/i18n.ts`)
- All user-facing strings must use `t('key')` from `useTranslation()`.
- Standard key prefixes: `landing_*`, `bento_*`, `nav_*`, `btn_*`.

### Testing Contract ↔ Landing Page (`tests/e2e/`)
- Test IDs / Selectors:
  - `data-testid="bento-broadband"` / `bento-broadband-card`
  - `data-testid="bento-attenuator"` / `bento-attenuator-card`
  - `data-testid="bento-constructor"` / `bento-constructor-card`
  - `data-testid="bento-platform-strip"` / `bento-platform-strip`
  - `data-testid="bento-metric-val"` for tabular numeric values

## Code Layout
- `apps/web/tailwind.config.js`: Tailwind theme extensions, semantic colors, font families.
- `apps/web/src/index.css`: Root CSS custom properties, global resets, scrollbars.
- `apps/web/src/components/ui/`: Atomic design system components (`AppButton`, `AppInput`, `AppDualInput`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`, `AppSelect`, `AppTooltip`).
- `apps/web/src/components/HomePage.tsx`: Main Hub landing page container.
- `apps/web/src/components/home/`: Bento card modular subcomponents (`BentoBroadbandCard.tsx`, `BentoAttenuatorCard.tsx`, `BentoConstructorCard.tsx`, `BentoPlatformStrip.tsx`).
- `apps/web/src/components/home/teasers/`: Pure SVG micro-teasers (`BroadbandHeroTeaser.tsx`, `AttenuatorHeroTeaser.tsx`, `ConstructorHeroTeaser.tsx`).
- `apps/web/src/locales/en.json`, `apps/web/src/locales/ru.json`: Locale dictionary bundles.
- `tests/e2e/pages/HomePage.ts`: Playwright Page Object Model.
- `tests/e2e/landing_visual_standards.spec.ts`: Visual standards & WCAG 2.2 AAA E2E test suite.
