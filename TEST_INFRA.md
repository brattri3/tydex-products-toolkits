# E2E Test Infra: TYDEX Polarization Platform Visual Standards

## Test Philosophy
- Opaque-box, requirement-driven. No dependency on implementation internals.
- Methodology: Category-Partition + Boundary Value Analysis + Viewport Matrix + WCAG 2.2 AAA Contrast Verification.

## Feature Inventory
| # | Feature | Source (Requirement) | Tier 1 | Tier 2 | Tier 3 |
|---|---------|----------------------|:------:|:------:|:------:|
| 1 | Surface Tokens & Contrast | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ |
| 2 | Dual-Font & Tabular Numbers | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ |
| 3 | 4-Cell Bento Grid Layout | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ |
| 4 | Bento Micro-teasers & Badges | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ |
| 5 | 4-State Interactivity & Focus Rings | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ |
| 6 | RU/EN Internationalization | ORIGINAL_REQUEST §R3 | 5 | 5 | ✓ |

## Test Architecture
- Test Runner: Playwright (`npx playwright test tests/e2e/landing_visual_standards.spec.ts`)
- Page Object Model: `tests/e2e/pages/HomePage.ts`
- Pass/Fail Semantics: Exit code 0, 0 test failures, 100% assertions green.

## Real-World Application Scenarios (Tier 4)
| # | Scenario | Features Exercised | Complexity |
|---|----------|--------------------|------------|
| 1 | Mobile Safari / Chrome Responsive Layout Check | F3, F4, F5 across 375px & 390px viewports (zero horizontal overflow) | Medium |
| 2 | High-Contrast Scientific Terminal Dark/Light Switch | F1, F2, F6 with dark/light mode toggling and mathematical contrast ratio calculation | High |
| 3 | Accessible Keyboard Traversal & Focus Ring Visibility | F1, F5 (Tab navigation across all interactive Bento cards and buttons) | Medium |
| 4 | Russian Optical Lab Locale Switch & Complete Translation | F4, F6 (switching to RU, verifying all headings, cards, badges, and specs) | Medium |
| 5 | Ultra-wide 2K Deep-Tech Workstation Layout (2560x1440) | F2, F3, F4 (responsive container max-width centering, crisp SVG scaling) | Medium |

## Coverage Thresholds
- Tier 1 (Feature Coverage): >= 5 tests per feature (Bento cards, tags, metrics, badges, buttons).
- Tier 2 (Boundary & Corner Cases): 8 responsive viewports (375px to 2560px), zero scroll overflow, extreme window resize.
- Tier 3 (Cross-Feature Combinations): Theme toggle x Locale switch x Keyboard navigation combinations.
- Tier 4 (Real-World Scenarios): 5 comprehensive end-to-end user workflows.
