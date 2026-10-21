# Test Suite Specification & Readiness Report: Landing Page Visual Standards & Bento Architecture

> **Target Suite**: `tests/e2e/landing_visual_standards.spec.ts`  
> **Page Object**: `tests/e2e/pages/HomePage.ts`  
> **Test Framework**: Playwright Test (`@playwright/test ^1.60.0`)  
> **Date**: 2026-08-29  
> **Author**: Test Writer Subagent (`test_writer_visual_standards`)  
> **Target Milestone**: Visual Design System, Bento Grid Hero & WCAG 2.2 AAA Standards  

---

## 1. Test Architecture & Execution Commands

### Primary E2E Test Command
```bash
# Run the complete visual standards & Bento architecture test suite
npx playwright test tests/e2e/landing_visual_standards.spec.ts

# Run the existing hub smoke tests
npx playwright test tests/e2e/home.spec.ts

# Validate TypeScript compilation across all tests
npm run typecheck
```

---

## 2. 4-Tier Test Coverage Matrix

| Tier | Test ID | Description | Features Exercised | Viewport / Conditions | Expected Outcome | Baseline Status |
|:---:|:---:|---|---|---|---|:---:|
| **Tier 1** | `T1.1` | Hero header, branding badge, and typography rendering | Hero Title, Subtitle, Badge | 1440x900 (Desktop) | Visible, non-empty, title matches TYDEX | **PASS** |
| **Tier 1** | `T1.2` | Broadband Studio Bento Card rendering | Title, Description, Launch CTA | 1440x900 (Desktop) | Card, title, description, launch trigger visible | **PASS** |
| **Tier 1** | `T1.3` | Attenuator Studio Bento Card rendering | Title, Description, Launch CTA | 1440x900 (Desktop) | Card, title, description, launch trigger visible | **PASS** |
| **Tier 1** | `T1.4` | Constructor Studio Bento Card rendering | Title, Description, Launch CTA | 1440x900 (Desktop) | Card, title, description, launch trigger visible | **PASS** |
| **Tier 1** | `T1.5` | Navigation routing to all studio modules | Navigation routes (`/broadband`, `/attenuator`, `/constructor`) | 1440x900 (Desktop) | Exact URL match on click | **PASS** |
| **Tier 1** | `T1.6` | Footer metadata and branding | Footer text | 1440x900 (Desktop) | Contains TYDEX Optics / 2026 | **PASS** |
| **Tier 2** | `T2.1` | Zero horizontal overflow on iPhone SE | Layout stability, `scrollWidth <= clientWidth + 1` | 375x667 (Mobile Compact) | `scrollX === 0`, zero overflow, cards within bounds | **PASS** |
| **Tier 2** | `T2.2` | Zero horizontal overflow on iPhone 14/15 | Layout stability, `scrollWidth <= clientWidth + 1` | 390x844 (Mobile Standard) | `scrollX === 0`, zero overflow, cards within bounds | **PASS** |
| **Tier 2** | `T2.3` | Zero horizontal overflow on iPad Portrait | Layout stability, `scrollWidth <= clientWidth + 1` | 768x1024 (Tablet Portrait) | `scrollX === 0`, zero overflow, cards within bounds | **PASS** |
| **Tier 2** | `T2.4` | Zero horizontal overflow on iPad Landscape | Layout stability, `scrollWidth <= clientWidth + 1` | 1024x768 (Tablet Landscape) | `scrollX === 0`, zero overflow, cards within bounds | **PASS** |
| **Tier 2** | `T2.5` | Zero horizontal overflow on MacBook Standard | Layout stability, `scrollWidth <= clientWidth + 1` | 1280x800 (Desktop Standard) | `scrollX === 0`, zero overflow, cards within bounds | **PASS** |
| **Tier 2** | `T2.6` | Zero horizontal overflow on Widescreen HD | Layout stability, `scrollWidth <= clientWidth + 1` | 1440x900 (Desktop Wide) | `scrollX === 0`, zero overflow, cards within bounds | **PASS** |
| **Tier 2** | `T2.7` | Zero horizontal overflow on 1080p FHD | Layout stability, `scrollWidth <= clientWidth + 1` | 1920x1080 (Full HD) | `scrollX === 0`, zero overflow, cards within bounds | **PASS** |
| **Tier 2** | `T2.8` | Zero horizontal overflow on 2K QHD Display | Layout stability, `scrollWidth <= clientWidth + 1` | 2560x1440 (Ultra-wide 2K) | `scrollX === 0`, zero overflow, cards within bounds | **PASS** |
| **Tier 2** | `T2.9` | Rapid multi-tier window resize stress test | Layout elasticity | 375px $\to$ 2560px $\to$ 768px $\to$ 390px | Zero overflow after every resize step | **PASS** |
| **Tier 3** | `T3.1` | Dark Theme WCAG 2.2 contrast evaluation | Mathematical contrast ratio ($CR \ge 7:1$ body, $\ge 4.5:1$ large) | 1440x900 (Dark Mode) | All text elements pass WCAG contrast | *TDD Target (M1)* |
| **Tier 3** | `T3.2` | Light Theme WCAG 2.2 contrast evaluation | Mathematical contrast ratio ($CR \ge 7:1$ body, $\ge 4.5:1$ large) | 1440x900 (Light Mode) | All text elements pass WCAG contrast | *TDD Target (M1)* |
| **Tier 3** | `T3.3` | Theme Toggle x Locale Switch Matrix | Matrix: {Dark, Light} $\times$ {EN, RU} | 1440x900 (Dual Theme & Locale) | No missing dictionary keys (`bento_*`, `landing_*`) | **PASS** |
| **Tier 3** | `T3.4` | Dual-Font hierarchy & tabular numbers | `Inter` / sans for copy, `font-mono tabular-nums` for metrics | 1440x900 (Desktop) | Computed font family matches standard | **PASS** |
| **Tier 3** | `T3.5` | Keyboard Tab sequence & focus state | Keyboard focus ring visibility, `toBeFocused()` | 1280x800 (Desktop) | Interactive cards receive focus on `Tab` | *TDD Target (M2)* |
| **Tier 4** | `S1` | Scenario 1: Mobile Safari / Chrome Layout Check | Vertical card stacking, touch target visibility, navigation | 390x844 (Mobile) | Strict vertical sequence (BB < Att < Const) + launch | **PASS** |
| **Tier 4** | `S2` | Scenario 2: High-Contrast Scientific Terminal Switch | Theme toggle, palette transition (`#0B111E` $\leftrightarrow$ `#F0F4F8`) | 1440x900 (Dark $\to$ Light) | Instant palette switch + contrast compliance | *TDD Target (M1)* |
| **Tier 4** | `S3` | Scenario 3: Accessible Keyboard Traversal & Launch | Full keyboard navigation and activation via `Enter` | 1280x800 (Keyboard only) | Card focused and activates navigation | *TDD Target (M2)* |
| **Tier 4** | `S4` | Scenario 4: Russian Optical Lab Locale Switch | Complete translation of all headings, cards, and specs to RU | 1440x900 (RU Locale) | Cyrillic copy rendered reactively across page | *TDD Target (M3)* |
| **Tier 4** | `S5` | Scenario 5: Ultra-wide 2K Deep-Tech Workstation | Container centering, max-width bounds ($w \le 1600\text{px}$) | 2560x1440 (Ultra-wide 2K) | Centered container, zero horizontal overflow | **PASS** |

---

## 3. TDD Pass/Fail Breakdown & Milestone Handover

### Current Execution Summary
- **Total Test Cases**: 25
- **Passing (Baseline Verified)**: 19
- **Failing (Awaiting Implementation Milestones M1–M3)**: 6

### Milestone Target Escalation Map

1. **Milestone 1: Design Tokens & WCAG 2.2 AAA Contrast Hierarchy**
   - Failing tests: `T3.1`, `T3.2`, `S2`
   - Cause: Pre-redesign palette in `HomePage.tsx` uses muted text color `#64748B` on `#F0F4F8` ($CR \approx 4.27:1$), failing WCAG AA 4.5:1 / AAA 7.0:1.
   - Resolution: Update Tailwind tokens and `HomePage` muted classes to compliant high-contrast tokens.

2. **Milestone 2: Landing Page Bento Grid Architecture & 4-State Interactivity**
   - Failing tests: `T3.5`, `S3`
   - Cause: Current `HomePage.tsx` wraps cards in `<div>` without `tabIndex={0}` or accessible button semantics.
   - Resolution: Add `tabIndex={0}`, accessible roles, and `focus-visible:ring-2 focus-visible:ring-teal` to all interactive Bento cards.

3. **Milestone 3: Internationalization & Design Token Consistency**
   - Failing tests: `S4`
   - Cause: Current `HomePage.tsx` contains hardcoded English text and does not yet bind `useTranslation()`.
   - Resolution: Expand `en.json` / `ru.json` with 28 new keys and bind all hero, card, and metric labels to `t('...')`.

---

## 4. Verification Check
- TypeScript compilation (`npm run typecheck`): **0 errors (Exit code 0)**.
- Baseline hub test (`npx playwright test tests/e2e/home.spec.ts`): **2 passed (Exit code 0)**.
