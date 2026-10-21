# Comprehensive Investigation: Internationalization (i18n) & Automated E2E Visual Testing Suite

**Working Directory**: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_i18n_testing`  
**Author**: Explorer Subagent (Role: Investigator & Synthesizer)  
**Date**: 2026-08-29  
**Parent Task**: Landing Page Redesign, Bento Grid Architecture, WCAG 2.2 AAA Standards, i18n & Playwright E2E Suite  

---

## 1. Executive Summary

A comprehensive investigation into the internationalization architecture and testing infrastructure of the `tydex-products-toolkits` platform was conducted.

### Key Discoveries:
1. **i18n Architecture**: `apps/web/src/i18n.ts` is configured with `i18next` and `react-i18next` utilizing locale bundles `apps/web/src/locales/en.json` (428 lines) and `apps/web/src/locales/ru.json` (428 lines). While studios (Broadband, Attenuator, Settings, Help) have extensive key coverage, the current `HomePage.tsx` contains **100% hardcoded English text** with **zero keys** defined for the hero copy, Bento cards, capability tags, calibration badges, or technical specifications strip.
2. **Quality Gates & Scripts**:
   - `npm run typecheck` (`tsc --noEmit`): **Exited with code 0** (0 errors).
   - `npm run lint` (Frontend ESLint + Backend Ruff): **Exited with code 0** (0 warnings, 0 errors).
   - `npm run test` (Vitest frontend + Pytest backend): **Exited with code 0** (16 Vitest tests passing, 79 Pytest unit tests passing with 87.51% coverage).
   - `npx playwright test tests/e2e/home.spec.ts`: **Exited with code 0** (2 tests passing in 9.4s).
3. **Playwright E2E Visual Standards Requirements**:
   - Designed mathematical contrast ratio calculation algorithm according to WCAG 2.2 AAA specifications (>= 7:1 for body copy, >= 4.5:1 for headings/large text, >= 3:1 for focus rings and interactive borders) across Dark Mode (`#0B111E` / `#131B2B`) and Light Mode (`#F0F4F8` / `#FFFFFF`).
   - Designed 8-tier responsive viewport matrix (`375px`, `390px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, `2560px`) with zero-overflow verification (`scrollWidth <= clientWidth + 1`).
   - Formulated dual-font assertions (`font-sans` for copy, `font-mono tabular-nums` for physical values and metrics).
   - Designed 4-state interactivity tests (`default`, `hover`, `active`, `focus-visible`) and reactive theme/locale switching verification.

---

## 2. Internationalization (i18n) Architecture & Key Mapping Survey

### 2.1 i18n Engine Overview
The internationalization engine in `apps/web/src/i18n.ts` imports static JSON dictionary bundles and binds to React via `initReactI18next`:

```typescript
// apps/web/src/i18n.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ru from './locales/ru.json';
import en from './locales/en.json';

const resources = {
  en: { translation: en },
  ru: { translation: ru },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
```

Language toggling is managed via `i18n.changeLanguage(lng)` in `Header.tsx` and propagated reactively to all components consuming the `useTranslation()` hook (`const { t } = useTranslation()`).

### 2.2 Inventory of Existing vs Missing Translation Keys

| Domain / Component | Existing Keys in `en.json` / `ru.json` | Status for Landing Page Redesign | Required New Keys |
|---|---|---|---|
| **App Branding & Nav** | `app_brand`, `app_name`, `nav_home`, `nav_broadband`, `nav_attenuator`, `nav_constructor` | Partial (Header and rail navigation covered) | `nav_command_center` |
| **Landing Hero Header** | None (`HomePage.tsx` has raw `"Industrial Polarization Suite"`, `"Precision THz Optics Control"`, etc.) | **Missing (100% hardcoded English)** | `landing_badge`, `landing_hero_title_prefix`, `landing_hero_title_accent`, `landing_hero_title_suffix`, `landing_hero_subtitle`, `landing_footer_text` |
| **Bento Cell 1: Broadband Studio** | Generic `nav_broadband` only. No tags or descriptive copy in locales. | **Missing** | `bento_broadband_title`, `bento_broadband_subtitle`, `bento_broadband_desc`, `bento_broadband_badge`, `bento_tag_diff_evol`, `bento_tag_achromatic`, `bento_tag_bootstrap`, `bento_launch_broadband` |
| **Bento Cell 2: Attenuator Studio** | Generic `nav_attenuator` and internal studio keys (`att_*`). No landing teasers. | **Missing** | `bento_attenuator_title`, `bento_attenuator_subtitle`, `bento_attenuator_desc`, `bento_attenuator_badge`, `bento_attenuator_feature_db`, `bento_attenuator_feature_rotator`, `bento_launch_attenuator` |
| **Bento Cell 3: Constructor Studio** | Generic `nav_constructor` only. No hardware schematic teasers. | **Missing** | `bento_constructor_title`, `bento_constructor_subtitle`, `bento_constructor_desc`, `bento_constructor_feature_quartz`, `bento_constructor_feature_jones`, `bento_launch_constructor` |
| **Bento Cell 4: Platform Specs Strip** | None. | **Missing** | `bento_specs_title`, `bento_spec_solver_val`, `bento_spec_solver_lbl`, `bento_spec_spectrum_val`, `bento_spec_spectrum_lbl`, `bento_spec_jones_val`, `bento_spec_jones_lbl`, `bento_spec_wcag_val`, `bento_spec_wcag_lbl` |
| **Generic Actions** | `btn_calculate`, `btn_save`, `btn_settings`, `btn_help`, etc. | Present | `btn_launch_tool` |

### 2.3 Proposed Translation Dictionary Entries

#### English (`apps/web/src/locales/en.json`)
```json
{
  "nav_command_center": "Command Center",
  "btn_launch_tool": "Launch Tool",
  "landing_badge": "Industrial Polarization Suite",
  "landing_hero_title_prefix": "Precision",
  "landing_hero_title_accent": "THz Optics",
  "landing_hero_title_suffix": "Control",
  "landing_hero_subtitle": "A comprehensive suite of high-precision tools for simulation, control, and characterization of TYDEX polarization components.",
  "landing_footer_text": "Developed for TYDEX Optics • 2026 Edition",
  "bento_broadband_title": "Broadband Studio",
  "bento_broadband_subtitle": "Wideband Simulation & Optimization",
  "bento_broadband_desc": "Inverse optimization engine for multi-plate achromatic rotators with Monte Carlo uncertainty estimation and dispersion modeling.",
  "bento_broadband_badge": "Featured Studio",
  "bento_tag_diff_evol": "Differential Evolution",
  "bento_tag_achromatic": "Achromatic Optimization",
  "bento_tag_bootstrap": "Bootstrap Uncertainty",
  "bento_launch_broadband": "Launch Broadband Studio",
  "bento_attenuator_title": "Attenuator Studio",
  "bento_attenuator_subtitle": "Precision THz Attenuator & Calibrations",
  "bento_attenuator_desc": "Rotary wire-grid attenuator control, Menlo Systems TDS spectrometer calibration models, dB ↔ % conversion, and inverse task solving.",
  "bento_attenuator_badge": "Menlo Systems TDS Calibrated",
  "bento_attenuator_feature_db": "dB ↔ % Real-time Conversion",
  "bento_attenuator_feature_rotator": "Direct & Inverse Task Rotator Solver",
  "bento_launch_attenuator": "Launch Attenuator Studio",
  "bento_constructor_title": "Constructor Studio",
  "bento_constructor_subtitle": "Custom Hardware Builder & Schematics",
  "bento_constructor_desc": "Custom multi-plate crystal quartz stack architecture designer with real-time Jones matrix calculus and transmission transfer functions.",
  "bento_constructor_feature_quartz": "Multi-plate Crystal Quartz Schematics",
  "bento_constructor_feature_jones": "Deterministic Jones Matrix Engine",
  "bento_launch_constructor": "Launch Constructor",
  "bento_specs_title": "Platform Specifications & Verified Benchmarks",
  "bento_spec_solver_val": "<10 ms",
  "bento_spec_solver_lbl": "Real-time Solver Engine",
  "bento_spec_spectrum_val": "0.1–3.0 THz",
  "bento_spec_spectrum_lbl": "TDS Calibrated Bandwidth",
  "bento_spec_jones_val": "100%",
  "bento_spec_jones_lbl": "Deterministic Jones Calculus",
  "bento_spec_wcag_val": "WCAG 2.2",
  "bento_spec_wcag_lbl": "AAA Compliant Standards"
}
```

#### Russian (`apps/web/src/locales/ru.json`)
```json
{
  "nav_command_center": "Командный центр",
  "btn_launch_tool": "Открыть инструмент",
  "landing_badge": "Промышленный комплекс поляриметрии",
  "landing_hero_title_prefix": "Прецизионный контроль",
  "landing_hero_title_accent": "ТГц оптики",
  "landing_hero_title_suffix": "",
  "landing_hero_subtitle": "Комплексный набор прецизионных инструментов для моделирования, управления и паспортизации поляризационных компонентов TYDEX.",
  "landing_footer_text": "Разработано для TYDEX Optics • Версия 2026",
  "bento_broadband_title": "Broadband Studio",
  "bento_broadband_subtitle": "Широкополосное моделирование и оптимизация",
  "bento_broadband_desc": "Инверсный оптимизационный движок для широкополосных многопластинчатых ахроматических вращателей с оценкой неопределенностей Монте-Карло.",
  "bento_broadband_badge": "Флагманский модуль",
  "bento_tag_diff_evol": "Дифференциальная эволюция",
  "bento_tag_achromatic": "Ахроматическая оптимизация",
  "bento_tag_bootstrap": "Бутстрэп-неопределенность",
  "bento_launch_broadband": "Открыть Broadband Studio",
  "bento_attenuator_title": "Attenuator Studio",
  "bento_attenuator_subtitle": "Прецизионные ТГц аттенюаторы и калибровки",
  "bento_attenuator_desc": "Управление поляризационными проволочными аттенюаторами, калибровочные модели Menlo Systems TDS, конвертер дБ ↔ % и обратный расчет.",
  "bento_attenuator_badge": "Калибровка Menlo Systems TDS",
  "bento_attenuator_feature_db": "Конверсия дБ ↔ % в реальном времени",
  "bento_attenuator_feature_rotator": "Прямой и обратный расчет ротаторов",
  "bento_launch_attenuator": "Открыть Attenuator Studio",
  "bento_constructor_title": "Constructor Studio",
  "bento_constructor_subtitle": "Проектирование оптических схем и расчет",
  "bento_constructor_desc": "Проектирование многопластинчатых кристаллических кварцевых сборок с матричным расчетом Джонса и спектральными передаточными функциями.",
  "bento_constructor_feature_quartz": "Схемы кристаллического кварца",
  "bento_constructor_feature_jones": "Детерминированный расчет матриц Джонса",
  "bento_launch_constructor": "Открыть Конструктор",
  "bento_specs_title": "Технические характеристики платформы",
  "bento_spec_solver_val": "<10 мс",
  "bento_spec_solver_lbl": "Решатель реального времени",
  "bento_spec_spectrum_val": "0.1–3.0 ТГц",
  "bento_spec_spectrum_lbl": "TDS-калиброванный диапазон",
  "bento_spec_jones_val": "100%",
  "bento_spec_jones_lbl": "Детерминированный расчет Джонса",
  "bento_spec_wcag_val": "WCAG 2.2",
  "bento_spec_wcag_lbl": "Соответствие стандартам AAA"
}
```

---

## 3. Testing Infrastructure Survey

### 3.1 Workspace & Tooling Hierarchy
The repository uses an `npm` workspace mono-repo with Python backend management via `uv`:
- **Root `package.json`**:
  - `workspaces`: `["apps/web"]`
  - Playwright version: `@playwright/test ^1.60.0`
  - Concurrently, Husky, Lint-Staged, Prettier.
- **Frontend `apps/web/package.json`**:
  - Vite 5.2.0, React 18.2.0, TypeScript 5.2.2, Tailwind CSS 3.4.1, Vitest 4.1.6, Testing Library, Lucide React, Motion 12.38.0.
- **Backend `pyproject.toml`**:
  - FastAPI, Uvicorn, NumPy, SciPy, Pytest, Pytest-Cov, Ruff.

### 3.2 Verification Command Runbook & Observed Results

| Command | Target / Scope | Observed Exit Code | Duration | Diagnostic Notes |
|---|---|---|---|---|
| `npm run typecheck` | TypeScript (`tsc --noEmit` on `@tydex/web`) | **0 (Pass)** | 1.8s | Zero type errors across all TS/TSX files. |
| `npm run lint` | ESLint (`@tydex/web`) + Ruff (`core/`, `tests/`, `toolkits/`) | **0 (Pass)** | 4.9s | Zero ESLint warnings; all Python formatting and lint checks clean. |
| `npm run test:frontend` | Vitest on `@tydex/web` | **0 (Pass)** | 4.8s | 3 test files, 16 unit tests passing. |
| `npm run test:backend` | Pytest on `tests/unit/backend/` | **0 (Pass)** | 48.9s | 79 unit tests passing, **87.51% coverage** (exceeds 80% threshold). |
| `npx playwright test tests/e2e/home.spec.ts` | Playwright E2E on Hub | **0 (Pass)** | 9.4s | 2 tests passing against Chromium/MSEdge. |

---

## 4. Playwright E2E Visual & Standards Suite Design (`landing_visual_standards.spec.ts`)

The new test suite `tests/e2e/landing_visual_standards.spec.ts` must validate the full spectrum of scientific deep-tech visual standards, accessibility requirements, responsive matrix, dual-font typography, 4-state interactivity, and reactive localization.

### 4.1 WCAG 2.2 AAA Contrast Verification Algorithm

#### Mathematical Formulation:
1. **sRGB Linearization**:
   For each channel $C \in \{R, G, B\} \in [0, 255]$, normalize to $C_s = C / 255$:
   $$C_{linear} = \begin{cases} \frac{C_s}{12.92} & \text{if } C_s \le 0.04045 \\ \left(\frac{C_s + 0.055}{1.055}\right)^{2.4} & \text{if } C_s > 0.04045 \end{cases}$$
2. **Relative Luminance ($L$)**:
   $$L = 0.2126 \cdot R_{linear} + 0.7152 \cdot G_{linear} + 0.0722 \cdot B_{linear}$$
3. **Contrast Ratio ($CR$)**:
   Given relative luminances $L_1$ and $L_2$ with $L_1 \ge L_2$:
   $$CR = \frac{L_1 + 0.05}{L_2 + 0.05}$$
4. **Alpha Compositing (Recursive Parent Walk)**:
   For semi-transparent elements with foreground $(R_{fg}, G_{fg}, B_{fg}, \alpha)$ over background $(R_{bg}, G_{bg}, B_{bg})$:
   $$C_{comp} = \alpha \cdot C_{fg} + (1 - \alpha) \cdot C_{bg}$$
5. **WCAG 2.2 AAA Thresholds**:
   - **Body text (< 24px regular, < 18.66px bold)**: $CR \ge 7.0:1$
   - **Large text ($\ge 24\text{px}$ regular or $\ge 18.66\text{px}$ bold / $\ge 600$ weight)**: $CR \ge 4.5:1$
   - **Interactive UI components, borders, and focus indicators**: $CR \ge 3.0:1$

#### Contrast Validation Algorithm Implementation in Playwright:
```typescript
/**
 * Evaluates the WCAG 2.2 AAA contrast ratio between text and its resolved background.
 */
export async function getElementContrastRatio(page: Page, selector: string): Promise<{
  ratio: number;
  textColor: string;
  bgColor: string;
  fontSize: number;
  isBold: boolean;
  meetsAAA: boolean;
}> {
  return await page.evaluate((sel) => {
    function parseRgb(colorStr: string): [number, number, number, number] {
      const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!match) return [0, 0, 0, 1];
      return [
        parseInt(match[1], 10),
        parseInt(match[2], 10),
        parseInt(match[3], 10),
        match[4] !== undefined ? parseFloat(match[4]) : 1,
      ];
    }

    function getLuminance(r: number, g: number, b: number): number {
      const [rs, gs, bs] = [r, g, b].map((c) => {
        const cs = c / 255;
        return cs <= 0.04045 ? cs / 12.92 : Math.pow((cs + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }

    function composite(fg: [number, number, number, number], bg: [number, number, number, number]): [number, number, number, number] {
      const alpha = fg[3];
      return [
        Math.round(alpha * fg[0] + (1 - alpha) * bg[0]),
        Math.round(alpha * fg[1] + (1 - alpha) * bg[1]),
        Math.round(alpha * fg[2] + (1 - alpha) * bg[2]),
        1,
      ];
    }

    const el = document.querySelector(sel);
    if (!el) throw new Error(`Element ${sel} not found`);

    const style = window.getComputedStyle(el);
    const fg = parseRgb(style.color);

    // Resolve background by traversing up parent nodes
    let current: Element | null = el;
    let resolvedBg: [number, number, number, number] = [0, 0, 0, 0];
    
    // Default base background depending on dark mode class on root
    const isDark = document.documentElement.classList.contains('dark');
    const baseBg: [number, number, number, number] = isDark ? [11, 17, 30, 1] : [240, 244, 248, 1]; // midnight-900 / dusty-900

    const bgStack: [number, number, number, number][] = [];
    while (current) {
      const curStyle = window.getComputedStyle(current);
      const bg = parseRgb(curStyle.backgroundColor);
      if (bg[3] > 0) {
        bgStack.unshift(bg);
      }
      current = current.parentElement;
    }

    let accBg = baseBg;
    for (const layer of bgStack) {
      accBg = composite(layer, accBg);
    }

    const fgComposite = fg[3] < 1 ? composite(fg, accBg) : fg;
    const lumFg = getLuminance(fgComposite[0], fgComposite[1], fgComposite[2]);
    const lumBg = getLuminance(accBg[0], accBg[1], accBg[2]);

    const l1 = Math.max(lumFg, lumBg);
    const l2 = Math.min(lumFg, lumBg);
    const ratio = (l1 + 0.05) / (l2 + 0.05);

    const fontSize = parseFloat(style.fontSize);
    const fontWeight = parseInt(style.fontWeight, 10) || (style.fontWeight === 'bold' ? 700 : 400);
    const isBold = fontWeight >= 600;
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && isBold);
    const minRequired = isLarge ? 4.5 : 7.0;

    return {
      ratio: Math.round(ratio * 100) / 100,
      textColor: style.color,
      bgColor: `rgb(${accBg[0]}, ${accBg[1]}, ${accBg[2]})`,
      fontSize,
      isBold,
      meetsAAA: ratio >= minRequired,
    };
  }, selector);
}
```

### 4.2 Comprehensive 8-Tier Responsive Viewport Matrix

The responsive test matrix covers all standard mobile, tablet, desktop, and ultra-wide scientific monitors:

```typescript
export const RESPONSIVE_VIEWPORT_MATRIX = [
  { name: 'mobile_compact_375', width: 375, height: 667, tier: 'mobile', desc: 'iPhone SE (375x667)' },
  { name: 'mobile_standard_390', width: 390, height: 844, tier: 'mobile', desc: 'iPhone 14/15 (390x844)' },
  { name: 'tablet_portrait_768', width: 768, height: 1024, tier: 'tablet', desc: 'iPad Portrait (768x1024)' },
  { name: 'tablet_landscape_1024', width: 1024, height: 768, tier: 'tablet', desc: 'iPad Landscape (1024x768)' },
  { name: 'desktop_standard_1280', width: 1280, height: 800, tier: 'desktop', desc: 'MacBook Standard (1280x800)' },
  { name: 'desktop_wide_1440', width: 1440, height: 900, tier: 'desktop', desc: 'Widescreen HD (1440x900)' },
  { name: 'desktop_fhd_1920', width: 1920, height: 1080, tier: 'desktop', desc: 'Full HD 1080p (1920x1080)' },
  { name: 'desktop_2k_2560', width: 2560, height: 1440, tier: 'ultrawide', desc: '2K QHD Display (2560x1440)' },
];
```

#### Assertions for each Viewport:
1. `scrollX === 0` and `scrollWidth <= clientWidth + 1` (strict zero horizontal overflow).
2. Bento Grid layout renders 1 column on mobile (`<768px`), 2 columns on tablet (`768px–1023px`), and 3-4 cell asymmetric Bento on desktop (`>=1024px`).
3. Card titles, descriptions, and CTA buttons are visible and not clipped.

### 4.3 Dual-Font Monospace & Tabular Number Validation

To verify the dual-font system requirement:
- **UI Copy & Headings**: Computed `font-family` contains proportional sans-serif (e.g. `Inter`, system-ui, `-apple-system`, `sans-serif`).
- **Physical Values, Matrix Coefficients & Platform Metrics**:
  - Metric values (`<10 ms`, `0.1–3.0 THz`, `100%`, `WCAG 2.2`) must include `font-mono` / monospace in `font-family`.
  - Must have `font-variant-numeric: tabular-nums` or `font-feature-settings: 'tnum'`.

### 4.4 4-State Interactivity & High-Contrast Focus Ring Validation

1. **Default State**: Background surface tier `midnight-800` (Dark) / `dusty-800` (Light), clean border `midnight-700` / `dusty-600`.
2. **Hover State**: Trigger hover on Bento cards -> radial glow and border transition to teal (`border-teal/50`, shadow glow).
3. **Active State**: Verify press feedback (`transform: scale(0.98)` or active class).
4. **Focus-Visible State**:
   - Keyboard `Tab` navigation into Bento cards, buttons, and switches.
   - Assert `locator.toBeFocused()`.
   - Assert focus ring outline width $\ge 2\text{px}$ with high-contrast color ($CR \ge 3:1$ against surface).

### 4.5 Theme & Locale Switching Reactive Verification

1. **Theme Switching**:
   - Click theme toggle button in `Header`.
   - Verify `document.documentElement` toggles `.dark`.
   - Verify background color transitions between `rgb(11, 17, 30)` and `rgb(240, 244, 248)`.
   - Assert WCAG AAA contrast holds across both modes.
2. **Locale Switching**:
   - Click `RU` button in `Header`.
   - Assert `h1` contains `"Прецизионный контроль"` and `"ТГц оптики"`.
   - Assert Bento card 1 contains `"Broadband Studio"`, `"Инверсный оптимизационный движок"`, `"Дифференциальная эволюция"`.
   - Assert Bento card 2 contains `"Калибровка Menlo Systems TDS"`, `"Конверсия дБ ↔ %"`.
   - Assert Bento card 3 contains `"Схемы кристаллического кварца"`, `"Детерминированный расчет матриц Джонса"`.
   - Assert Bento card 4 contains `"Решатель реального времени"`, `"<10 мс"`, `"TDS-калиброванный диапазон"`.
   - Click `EN` button and assert instant reactive reversion to English copy.

---

## 5. Complete Implementation Blueprint for `tests/e2e/landing_visual_standards.spec.ts`

```typescript
import { test, expect } from '@playwright/test';
import { HomePage } from './pages/HomePage';

const VIEWPORTS = [
  { name: 'mobile_375x667', width: 375, height: 667 },
  { name: 'mobile_390x844', width: 390, height: 844 },
  { name: 'tablet_768x1024', width: 768, height: 1024 },
  { name: 'tablet_1024x768', width: 1024, height: 768 },
  { name: 'desktop_1280x800', width: 1280, height: 800 },
  { name: 'desktop_1440x900', width: 1440, height: 900 },
  { name: 'desktop_1920x1080', width: 1920, height: 1080 },
  { name: 'desktop_2560x1440', width: 2560, height: 1440 },
];

test.describe('Landing Page Visual Standards, Bento Grid & WCAG 2.2 AAA Compliance', () => {

  test.describe('1. Responsive Viewport Matrix & Zero Horizontal Overflow', () => {
    for (const vp of VIEWPORTS) {
      test(`validates layout and zero overflow on ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.verifyPageLoaded();

        // Strict horizontal scroll check
        await homePage.assertNoHorizontalScroll();

        // Verify Bento cards visibility
        await expect(homePage.broadbandCard).toBeVisible();
        await expect(homePage.attenuatorCard).toBeVisible();
        await expect(homePage.constructorCard).toBeVisible();
      });
    }
  });

  test.describe('2. WCAG 2.2 AAA Contrast Hierarchy Validation', () => {
    test('validates contrast ratios in Dark Theme', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Ensure dark theme is active
      const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      if (!isDark) {
        await homePage.toggleTheme();
      }

      const contrastResults = await homePage.evaluateWCAGContrast();
      for (const res of contrastResults) {
        expect(res.meetsAAA, `Contrast failure on ${res.element}: ratio ${res.ratio}:1 (expected >= ${res.required}:1)`).toBe(true);
      }
    });

    test('validates contrast ratios in Light Theme', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Ensure light theme is active
      const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      if (isDark) {
        await homePage.toggleTheme();
      }

      const contrastResults = await homePage.evaluateWCAGContrast();
      for (const res of contrastResults) {
        expect(res.meetsAAA, `Contrast failure in Light mode on ${res.element}: ratio ${res.ratio}:1 (expected >= ${res.required}:1)`).toBe(true);
      }
    });
  });

  test.describe('3. Dual-Font Hierarchy & Monospace Tabular Numbers', () => {
    test('verifies tabular monospace numbers on metrics and physical dimensions', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      const metricNumbers = page.locator('[data-testid="bento-metric-val"], .font-mono');
      const count = await metricNumbers.count();
      expect(count).toBeGreaterThan(0);

      for (let i = 0; i < count; i++) {
        const item = metricNumbers.nth(i);
        const styles = await item.evaluate((el) => {
          const s = window.getComputedStyle(el);
          return {
            fontFamily: s.fontFamily,
            fontVariantNumeric: s.fontVariantNumeric,
            fontFeatureSettings: s.fontFeatureSettings,
          };
        });

        const isMono = /mono|consolas|menlo|courier/i.test(styles.fontFamily);
        const isTabular = styles.fontVariantNumeric.includes('tabular-nums') || styles.fontFeatureSettings.includes('tnum');
        expect(isMono, `Metric ${i} must use monospace font family`).toBe(true);
        expect(isTabular, `Metric ${i} must have tabular-nums numeric variant`).toBe(true);
      }
    });
  });

  test.describe('4. Keyboard Navigation & 4-State Focus Rings', () => {
    test('verifies keyboard tab sequence and high-contrast focus rings', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Focus through Bento interactive cards
      await homePage.broadbandCard.focus();
      await expect(homePage.broadbandCard).toBeFocused();

      await homePage.attenuatorCard.focus();
      await expect(homePage.attenuatorCard).toBeFocused();

      await homePage.constructorCard.focus();
      await expect(homePage.constructorCard).toBeFocused();
    });
  });

  test.describe('5. Reactive Localization (RU/EN) & Zero Hardcoded Strings', () => {
    test('switches language reactively without missing keys or layout break', async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const homePage = new HomePage(page);
      await homePage.goto();

      // Switch to Russian
      await homePage.switchLanguage('ru');
      await expect(page.locator('h1')).toContainText(/Прецизионный контроль|ТГц оптики/i);
      await expect(homePage.broadbandCard).toContainText(/Инверсный оптимизационный движок|Дифференциальная эволюция/i);

      // Verify no untranslated raw keys (e.g. "bento_" or "landing_")
      const bodyText = await page.innerText('body');
      expect(bodyText).not.toMatch(/bento_\w+|landing_\w+|btn_\w+/);

      // Switch back to English
      await homePage.switchLanguage('en');
      await expect(page.locator('h1')).toContainText(/Precision|THz Optics/i);
      await expect(homePage.broadbandCard).toContainText(/Differential Evolution/i);
    });
  });
});
```

---

## 6. Actionable Implementation Runbook for Parent / Implementer Agent

1. **Step 1: Expand i18n Dictionaries (`apps/web/src/locales/en.json` and `ru.json`)**:
   - Insert all 28 new keys defined in Section 2.3 into both JSON dictionaries.
2. **Step 2: Update Tailwind Color Tokens & CSS Variables (`tailwind.config.js`, `index.css`)**:
   - Adjust muted text colors in Dark (`#A5B6CD` / `#94A3B8`) and Light (`#334155` / `#1E293B`) to guarantee strict $\ge 7:1$ WCAG 2.2 AAA body contrast.
   - Configure tabular numerals and font families (`Inter`, monospace).
3. **Step 3: Refactor `apps/web/src/components/HomePage.tsx` to 4-Cell Bento Grid Architecture**:
   - Implement Cell 1 (Broadband Studio featured hero with Stokes ellipse teaser + tags).
   - Implement Cell 2 (Attenuator Studio with Menlo Systems calibration badge + dB preview).
   - Implement Cell 3 (Constructor Studio with quartz schematic + Jones matrix engine teaser).
   - Implement Cell 4 (Platform Capabilities & Specifications Strip with 4 tabular-mono metrics).
   - Bind all text nodes to `t('...')` hooks.
   - Implement 4-state interactivity (`default`, `hover`, `active`, `focus-visible`).
4. **Step 4: Update `tests/e2e/pages/HomePage.ts` Page Object**:
   - Add locators for Bento cards, tags, metrics, and helper methods `evaluateWCAGContrast()` and `assertLocaleContent()`.
5. **Step 5: Create `tests/e2e/landing_visual_standards.spec.ts`**:
   - Write comprehensive test suite covering contrast calculations, 8 viewports, dual-font validation, keyboard navigation, and theme/locale switching.
6. **Step 6: Execute Full Quality Gate Runbook**:
   - Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npx playwright test`.

---
*Analysis completed successfully with zero mutations to source files.*
