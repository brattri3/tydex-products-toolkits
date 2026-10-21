# Original User Request

## Initial Request — 2026-08-29T13:23:40Z

Conduct a comprehensive multi-role diagnostic dry-run across all specialized domains of the `tydex-products-toolkits` platform (R1 Physics, R2 Backend, R3 Frontend, R4 QA, R5 Lab Toolkits, R6 Docs).
Verify acceptance criteria:
- `npm run typecheck` exits with code 0.
- `npm run lint` exits with code 0 across both frontend and backend.
- `npm run test` executes all unit and integration tests successfully.
- `npm run docs:generate` builds without critical errors.
- Produce structured diagnostic reports for each role with detected warnings, edge cases, and prioritized recommendations.

## Follow-up — 2026-08-29T22:46:03Z

Elevate the visual design system and landing page architecture of the TYDEX Polarization Platform to 2025–2026 scientific deep-tech standards, featuring WCAG 2.2 AAA contrast compliance, a dual-font system (Inter + tabular monospace for numbers), and an interactive modular Bento Grid hero.

Working directory: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes
Integrity mode: development

## Requirements

### R1. Design System & WCAG 2.2 AAA Contrast Hierarchy
- Update Tailwind color tokens and CSS custom properties to provide distinct, non-vibrating surface elevation tiers (`surface-base`, `surface-panel`, `surface-elevated`, `surface-border`) for both Dark Mode (`midnight-900` `#0B111E` to `midnight-700` `#1A2639`) and Light Mode (`dusty-900` `#F8FAFC` to `dusty-700` `#F1F5F9`).
- Ensure all text-to-background contrast ratios strictly meet WCAG 2.2 AAA standards (>= 7:1 for body text, >= 4.5:1 for large text/headings, >= 3:1 for interactive borders and focus rings).
- Implement a dual-font hierarchy: proportional `Inter` / system sans-serif for UI copy and headings, paired with `font-mono tabular-nums` for all physical dimensions, wavelengths, frequencies, angles, matrix coefficients, and metrics.

### R2. Landing Page Bento Grid Architecture (`apps/web/src/components/HomePage.tsx`)
- Redesign the Hub landing page into a modular, responsive 4-cell Bento Grid:
  - **Cell 1 (Featured: Broadband Studio)**: Hero Bento card with live miniature Stokes / polarization ellipse visual teaser, capability tags (`Differential Evolution`, `Achromatic Optimization`, `Bootstrap Uncertainty`), and launch trigger.
  - **Cell 2 (Attenuator Studio)**: High-contrast card featuring the Menlo Systems TDS spectrometer calibration badge, `dB <-> %` conversion preview, and direct task rotator solver teaser.
  - **Cell 3 (Constructor Studio)**: Custom hardware builder card showcasing multi-plate crystal quartz schematics and real-time Jones calculus.
  - **Cell 4 (Platform Specifications & Capabilities Strip)**: 4-metric technical strip (`<10 ms Real-time Solver`, `0.1–3.0 THz TDS Calibrated Spectrum`, `100% Deterministic Jones Calculus`, `WCAG 2.2 Compliant`).
- Support 4-state interactivity on all cards and interactive controls: `default`, `hover` (ambient radial glow + border highlight), `active` (tactile press), and `focus-visible` (accessible high-contrast focus rings).

### R3. Internationalization & Design Token Consistency
- Expand `apps/web/src/i18n.ts` with complete Russian (`ru`) and English (`en`) translations for all hero copy, Bento card badges, feature descriptions, and technical spec labels.
- Ensure seamless visual consistency and typography across Light/Dark themes and RU/EN locales.

### R4. Automated Testing & Visual Verification
- Create an automated Playwright E2E visual test suite (`tests/e2e/landing_visual_standards.spec.ts`) validating contrast ratios, responsive layouts (Mobile 375px, 390px; Tablet 768px, 1024px; Desktop 1280px, 1440px, 1920px, 2560px), keyboard navigation focus rings, and theme/locale switching.
- Ensure zero TypeScript errors (`npm run typecheck`) and zero lint warnings (`npm run lint`).

## Acceptance Criteria

### Visual & Layout Integrity
- [ ] Landing page renders as a responsive Bento Grid across all viewport tiers (375px .. 2560px) with zero horizontal scrolling or layout shifts.
- [ ] Text contrast meets WCAG 2.2 standards in both Dark and Light themes across all text elements.
- [ ] All numerical values, units, and metrics use monospace tabular typography (`tabular-nums font-mono`).
- [ ] All interactive Bento cards and CTAs support `default`, `hover`, `active`, and `focus-visible` states.

### Localization & Quality Gates
- [ ] 100% of landing page strings translate reactively when toggling between RU and EN without missing keys or hardcoded English text.
- [ ] `npm run typecheck` passes with 0 errors.
- [ ] `npm run lint` passes with 0 warnings across frontend ESLint and backend Ruff.
- [ ] All Playwright E2E tests pass 100% green.

