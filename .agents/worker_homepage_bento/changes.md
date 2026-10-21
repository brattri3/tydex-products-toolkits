# Implementation Changes: Landing Page Bento Grid Architecture (Milestone M2)

## 1. Overview
Refactored the central Command Center Hub (`apps/web/src/components/HomePage.tsx`) into an asymmetric, responsive 4-cell Bento Grid architecture with deep-tech 2025–2026 aesthetics, 4-state interactivity, pure SVG micro-teasers, tabular monospace typography, WCAG 2.2 AAA contrast compliance, and complete reactive internationalization (`useTranslation()`).

## 2. File Inventory of Changes

### 2.1 Refactored Core Container
- **`apps/web/src/components/HomePage.tsx`**:
  - Replaced legacy 3-column static grid with a 12-column responsive Bento Grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6`).
  - Container bounds strictly constrained to `max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8`.
  - Added hero branding badge (`data-testid="hero-badge"`), high-contrast heading with accent styling, subtitle (`data-testid="hero-subtitle"`), and accessible footer (`data-testid="landing-footer"`).
  - Wired 100% of user-facing strings to `t(...)` keys from `useTranslation()`.

### 2.2 Modular Bento Grid Cards (`apps/web/src/components/home/`)
- **`BentoBroadbandCard.tsx` (Cell 1, `lg:col-span-8 md:col-span-2 col-span-1`)**:
  - Flagship hero Bento card with pure SVG multi-frequency Stokes ellipse micro-teaser (`BroadbandHeroTeaser.tsx`).
  - 3 Algorithmic capability tags: `Differential Evolution`, `Achromatic Optimization`, `Bootstrap Uncertainty` (`data-testid="bento-tag"`).
  - 3 Monospace tabular metrics: `RMS < 0.005`, `BW: 98.4%`, `Speed < 8 ms` (`data-testid="bento-metric-val"` with `font-mono tabular-nums`).
  - Interactive Launch CTA with chevron transition (`data-testid="bento-broadband-launch"`).
  - 4-state lifecycle: Pointer-tracking radial glow (`radial-gradient`), border highlight `hover:border-teal/50`, spring depression `active:scale-[0.985]`, and accessible focus ring `focus-visible:ring-2 focus-visible:ring-teal`.

- **`BentoAttenuatorCard.tsx` (Cell 2, `lg:col-span-4 md:col-span-1 col-span-1`)**:
  - Hardware-calibrated instrument card with certified Menlo Systems TDS spectrometer badge and `ShieldCheck` icon (`data-testid="bento-attenuator-badge"`).
  - Pure SVG Malus transmission profile curve and real-time dB <-> % conversion gauge micro-teaser (`AttenuatorHeroTeaser.tsx`).
  - Direct task dual-rotator solver angle readout ($\alpha_1: 45.0^\circ \;\vert\; \alpha_2: 90.0^\circ$) and Dynamic Range pill (`data-testid="bento-feature"`).
  - Launch CTA button (`data-testid="bento-attenuator-launch"`).

- **`BentoConstructorCard.tsx` (Cell 3, `lg:col-span-4 md:col-span-1 col-span-1`)**:
  - Optical CAD card with isometric multi-plate crystal quartz stack micro-teaser (`ConstructorHeroTeaser.tsx`).
  - Deterministic Jones matrix calculus formula display: $\mathbf{J}_{\text{total}} = \prod_{k=N}^1 \mathbf{R}(-\theta_k)\mathbf{W}(\delta_k)\mathbf{R}(\theta_k)$.
  - Hardware capability chips: `1 to 10 Crystalline Plates`, `Deterministic Jones Matrix Engine` (`data-testid="bento-feature"`).
  - Launch CTA button (`data-testid="bento-constructor-launch"`).

- **`BentoPlatformStrip.tsx` (Cell 4, `lg:col-span-8 md:col-span-2 col-span-1`)**:
  - 4-metric technical capabilities ribbon (`data-testid="bento-platform-strip"`):
    1. `< 10 ms` Real-time Solver (Vectorized NumPy / SciPy Engine)
    2. `0.1–3.0 THz` Calibrated Spectrum (Menlo Systems TDS Baseline)
    3. `100%` Deterministic Physics (Exact Jones & Stokes Calculus)
    4. `WCAG 2.2 AAA` Visual Standards (High-Contrast Optical Tokens)
  - Monospace tabular styling with `data-testid="bento-metric-val"`.

### 2.3 Pure Vector Micro-Teasers (`apps/web/src/components/home/teasers/`)
- **`BroadbandHeroTeaser.tsx`**: Concentric spectral family of 5 nested polarization ellipses (187–196 µm / 0.1–3.0 THz), bold center design ellipse ($\lambda_0 = 191.5\,\mu\text{m}$) in teal with orbital photon pulse animation and dashed target reference state.
- **`AttenuatorHeroTeaser.tsx`**: Malus transmission profile curve $T(\alpha) = \cos^4(\alpha)$, animated operating marker at $\alpha = 45^\circ$, and conversion readout ($-6.02\,\text{dB} \leftrightarrow 25.0\%$).
- **`ConstructorHeroTeaser.tsx`**: 3D isometric quartz crystal stack with fast-axis orientation markers ($\theta_1 = 120^\circ, \theta_2 = 92^\circ, \theta_3 = 172^\circ$), piercing multi-wavelength optical beam, and Jones matrix formula banner.

### 2.4 Unit Test Suite
- **`apps/web/src/components/HomePage.test.tsx`**:
  - 6 comprehensive unit tests covering hero rendering, Bento Grid topology, mouse move hover glow, keyboard Enter/Space activation, tabular metrics formatting, and pure SVG teaser verification.

## 3. Verification Commands & Results
- `npm run typecheck`: **Pass (Exit code 0, 0 errors)**
- `npm run lint`: **Pass (Exit code 0, 0 warnings across frontend ESLint & backend Ruff)**
- `npm run test`: **Pass (38 frontend Vitest tests + 79 backend Pytest tests, 100% green)**
- `npx playwright test tests/e2e/home.spec.ts`: **Pass (2/2 tests green)**
- `npx playwright test tests/e2e/landing_visual_standards.spec.ts`: **Pass (25/25 tests green)**
