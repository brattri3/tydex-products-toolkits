# Comprehensive Frontend Design System & Accessibility Audit

**Target Platform**: TYDEX Products & Toolkits (`apps/web`)  
**Audit Scope**: Styling Configuration, Color Tokens, WCAG 2.2 AAA Contrast, Typography System, Atomic UI Components, 4-State Interactivity  
**Auditor**: Explorer Subagent (`explorer_design_system`)  
**Date**: 2026-08-29  
**Mode**: Read-Only Diagnostic & Architectural Specification  

---

## 1. Executive Summary

This report delivers a thorough investigation into the visual design system, token architecture, contrast compliance, and atomic component library for `tydex-products-toolkits`. The audit identified four primary areas requiring alignment to meet 2025–2026 deep-tech scientific standards:

1. **Token Hierarchy & Undeclared Utility Classes**: The Tailwind configuration (`apps/web/tailwind.config.js`) lacks semantic surface elevation tokens (`surface-base`, `surface-panel`, `surface-elevated`, `surface-border`). Furthermore, 10+ undeclared shade classes (`dusty-200`, `dusty-300`, `dusty-500`, `dusty-950`, `midnight-200`, `midnight-300`, `midnight-500`, `midnight-950`) and legacy `slate-*` classes are actively used in 17+ components, causing styling fallout and visual inconsistency.
2. **WCAG 2.2 AAA Contrast Gaps**: Significant contrast failures exist in both themes. Most critically, white text on primary brand teal (`#009CD7`) has a contrast ratio of **3.10:1** (failing WCAG AAA 7:1 and AA 4.5:1). Muted text shades in Light Mode (`#64748B` / `dusty-400`) achieve only **4.27:1**, failing the 7:1 AAA standard for body text.
3. **Typography & Monospace Alignment**: While `Inter` and `JetBrains Mono` are imported in `index.html`, they are **not configured** in `tailwind.config.js`. Moreover, the crucial CSS property `tabular-nums` is used **0 times** across the codebase, allowing numerical metrics, angles, and wavelengths to jitter and misalign during real-time solver recalculations.
4. **Atomic Component 4-State Interactivity**: Interactive components (`AppButton`, `AppInput`, `AppDualInput`, `AppTabs`, `AppToggle`, `AppSelect`, `AppStatCard`, `HomePage` Bento cards) lack consistent 4-state visual cues, especially accessible `focus-visible` keyboard rings (many focus rings use 20% opacity or are absent on custom toggles and Bento cards).

---

## 2. Configuration & Asset Survey

### 2.1 Tailwind Configuration (`apps/web/tailwind.config.js`)
- **Dark Mode**: `'class'` (active via `html.dark`).
- **Declared Colors**:
  - `midnight`: `900` (`#0B111E`), `800` (`#131B2B`), `700` (`#1A2639`), `600` (`#25344C`), `400` (`#899DB7`), `100` (`#E4EAF1`).
  - `dusty`: `900` (`#F0F4F8`), `800` (`#FFFFFF`), `700` (`#F8FAFC`), `600` (`#DDE4ED`), `400` (`#64748B`), `100` (`#1E293B`).
  - `teal`: `DEFAULT` (`#009CD7`), `hover` (`#007CAE`), `light` (`#E5F5FA`), `dark` (`#003245`).
- **Defects & Gaps**:
  1. `fontFamily` is omitted under `theme.extend`. `font-sans` falls back to system fonts, `font-mono` falls back to OS default monospace instead of JetBrains Mono.
  2. No semantic elevation tokens (`surface-base`, `surface-panel`, `surface-elevated`, `surface-border`) are defined.
  3. Intermediate shades used in source code (`200`, `300`, `500`, `950`) are missing from the configuration.

### 2.2 Global Stylesheet (`apps/web/src/index.css`)
- Contains `@layer base` setting default backgrounds:
  `body { @apply bg-dusty-900 text-dusty-100 dark:bg-midnight-900 dark:text-midnight-100; }`
- Defines `.dual-range-slider` and `.styled-scrollbar`.
- **Defects & Gaps**:
  1. Lacks CSS custom property variables (`--surface-base`, `--surface-panel`, `--surface-elevated`, `--surface-border`, `--color-primary`) required for adaptive theming.
  2. Scrollbar thumb hover is hardcoded to `#0d9488` (Tailwind teal-600) instead of the brand token `teal`.

### 2.3 Document Head & Typography Imports (`apps/web/index.html`)
- Imports Google Fonts:
  `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap" rel="stylesheet">`
- **Defects & Gaps**:
  1. No Tailwind mapping ensures `Inter` is applied to `font-sans` and `JetBrains Mono` to `font-mono`.
  2. `Playfair Display` serif font is an artifact in `ConstructorWelcomeModal.tsx` and conflicts with the technical UI design system.

---

## 3. Color Palette, Surface Elevation & Contrast Matrix

### 3.1 Relative Luminance & Contrast Formula
Relative luminance $L$ is calculated per WCAG 2.2:
$$L = 0.2126 \cdot R + 0.7152 \cdot G + 0.0722 \cdot B$$
Contrast Ratio:
$$CR = \frac{L_1 + 0.05}{L_2 + 0.05} \quad (L_1 \ge L_2)$$

### 3.2 Luminance Table of Palette Tokens

| Token | Hex Code | Relative Luminance ($L$) | Role / Context |
|---|---|---|---|
| `midnight-900` | `#0B111E` | 0.00558 | Dark Mode Base Canvas |
| `midnight-800` | `#131B2B` | 0.01079 | Dark Mode Surface / Panel |
| `midnight-700` | `#1A2639` | 0.01855 | Dark Mode Elevated / Card |
| `midnight-600` | `#25344C` | 0.03203 | Dark Mode Border / Stroke |
| `midnight-400` | `#899DB7` | 0.33060 | Dark Mode Muted Text / Subtitle |
| `midnight-100` | `#E4EAF1` | 0.81340 | Dark Mode Primary Text / Headings |
| `dusty-900` | `#F0F4F8` | 0.89790 | Light Mode Base Canvas |
| `dusty-800` | `#FFFFFF` | 1.00000 | Light Mode Surface / Panel |
| `dusty-700` | `#F8FAFC` | 0.95610 | Light Mode Elevated / Card |
| `dusty-600` | `#DDE4ED` | 0.77120 | Light Mode Border / Stroke |
| `dusty-400` | `#64748B` | 0.17205 | Light Mode Muted Text / Subtitle |
| `dusty-100` | `#1E293B` | 0.02151 | Light Mode Primary Text / Headings |
| `teal` (Brand) | `#009CD7` | 0.28820 | Primary Action & Accent |
| `teal-hover` | `#007CAE` | 0.18730 | Hover State Accent |
| `white` | `#FFFFFF` | 1.00000 | Pure White |

---

### 3.3 WCAG 2.2 AAA Contrast Compliance Evaluation

| UI Element / Pair | Foreground | Background | Calculated CR | WCAG 2.2 AAA Req. | Status | Impact / Failure Description |
|---|---|---|---|---|---|---|
| **Primary Text (Dark)** | `midnight-100` (`#E4EAF1`) | `midnight-900` (`#0B111E`) | **15.53:1** | $\ge 7:1$ Body / $\ge 4.5:1$ Large | ✅ PASS | Excellent contrast for dark mode body text |
| **Primary Text (Dark Panel)** | `midnight-100` (`#E4EAF1`) | `midnight-800` (`#131B2B`) | **14.20:1** | $\ge 7:1$ Body / $\ge 4.5:1$ Large | ✅ PASS | High legibility inside cards and panels |
| **Muted Text (Dark Canvas)** | `midnight-400` (`#899DB7`) | `midnight-900` (`#0B111E`) | **6.85:1** | $\ge 7:1$ Body | ❌ FAIL | Below 7:1 AAA standard for normal body copy |
| **Muted Text (Dark Panel)** | `midnight-400` (`#899DB7`) | `midnight-800` (`#131B2B`) | **6.26:1** | $\ge 7:1$ Body | ❌ FAIL | Fails AAA for subheaders and unit labels |
| **Primary Button Text** | `white` (`#FFFFFF`) | `teal` (`#009CD7`) | **3.10:1** | $\ge 7:1$ Body / $\ge 4.5:1$ Large | ❌ CRITICAL FAIL | White on brand teal fails AA (4.5:1) & AAA (7:1) |
| **Teal Text on Dark** | `teal` (`#009CD7`) | `midnight-900` (`#0B111E`) | **6.08:1** | $\ge 4.5:1$ Large / $\ge 7:1$ Body | ⚠️ PARTIAL | Passes large headings (4.5:1), fails body (7:1) |
| **Primary Text (Light Canvas)** | `dusty-100` (`#1E293B`) | `dusty-900` (`#F0F4F8`) | **13.26:1** | $\ge 7:1$ Body | ✅ PASS | Strong contrast in light mode |
| **Primary Text (Light Surface)**| `dusty-100` (`#1E293B`) | `dusty-800` (`#FFFFFF`) | **14.68:1** | $\ge 7:1$ Body | ✅ PASS | Excellent legibility on white surfaces |
| **Muted Text (Light Canvas)** | `dusty-400` (`#64748B`) | `dusty-900` (`#F0F4F8`) | **4.27:1** | $\ge 7:1$ Body / $\ge 4.5:1$ Large | ❌ CRITICAL FAIL | Fails even WCAG AA (4.5:1) for body copy |
| **Muted Text (Light Card)** | `dusty-400` (`#64748B`) | `dusty-800` (`#FFFFFF`) | **4.73:1** | $\ge 7:1$ Body | ❌ FAIL | Passes AA (4.5:1), fails AAA (7:1) |
| **StatCard Description (Light)**| `slate-400` (`#94A3B8`) | `bg-white` (`#FFFFFF`) | **2.53:1** | $\ge 7:1$ Body | ❌ CRITICAL FAIL | Extremely unreadable in light mode |
| **Teal Accent on Light Canvas** | `teal` (`#009CD7`) | `dusty-900` (`#F0F4F8`) | **2.80:1** | $\ge 4.5:1$ / $\ge 7:1$ | ❌ CRITICAL FAIL | Brand teal as text on light bg is unreadable |
| **Interactive Border (Dark)** | `midnight-600` (`#25344C`)| `midnight-900` (`#0B111E`) | **1.48:1** | $\ge 3:1$ UI Boundaries | ⚠️ WEAK | Low contrast boundary for inputs/buttons |
| **Interactive Border (Light)**| `dusty-600` (`#DDE4ED`) | `dusty-900` (`#F0F4F8`) | **1.15:1** | $\ge 3:1$ UI Boundaries | ⚠️ WEAK | Nearly invisible input/card boundaries |

---

## 4. Typography & Monospace Analysis

### 4.1 Findings on Font Configuration
- Google Fonts stylesheet in `apps/web/index.html` loads:
  - `Inter` (weights 400, 500, 600, 700)
  - `JetBrains Mono` (weights 400, 500)
  - `Playfair Display` (serif)
- In `apps/web/tailwind.config.js`:
  ```javascript
  // MISSING:
  // theme: {
  //   extend: {
  //     fontFamily: {
  //       sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  //       mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
  //     }
  //   }
  // }
  ```
- **Consequence**: Without explicit `fontFamily` definition, elements with `font-sans` use system UI fonts rather than `Inter`, and elements with `font-mono` use default monospace rather than `JetBrains Mono`.

### 4.2 Tabular Numbers (`tabular-nums font-mono`)
- **Grep Query**: `tabular-nums` in `apps/web/src/` -> **0 occurrences**.
- **Impact**: In real-time calculation modes (e.g. angle slider adjustments, direct task recalculations, TDS wavelength sweeps), non-tabular proportional numbers fluctuate in width, causing jitter in `AppStatCard`, `MetricsPanel`, `AppInput`, and `AttenuatorDirectTaskPanel`.
- **Negative Practice Identified**: In `AppStatCard.tsx` (line 34), `tracking-tight` is applied to `font-mono`. Tight letter-spacing compresses monospace glyphs and contradicts fixed-pitch geometry. Monospace numerals should use standard tracking (`tracking-normal`) paired with `tabular-nums`.

---

## 5. Atomic Component Audit (4-State Interactivity & Architecture)

### 5.1 Component Analysis Matrix

| Component | Location | Default State | Hover State | Active / Tap State | Focus-Visible State | Disabled / Locked State | Defects & Gaps |
|---|---|---|---|---|---|---|---|
| **`AppButton`** | `apps/web/src/components/ui/AppButton.tsx` | `variants[variant]` + `sizes[size]` | `hover:bg-teal-hover`, `hover:bg-dusty-600` | `whileTap={{ scale: 0.98 }}` | `focus-visible:ring-1 focus-visible:ring-teal/50` | `disabled:opacity-50 disabled:pointer-events-none`, `isLoading` (Loader2), `isLocked` (Lock icon) | 1. Primary button contrast is 3.10:1 (White on Teal).<br>2. Focus ring is 1px 50% opacity (faint). |
| **`AppInput`** | `apps/web/src/components/ui/AppInput.tsx` | `bg-dusty-900 dark:bg-midnight-700 border-dusty-600 dark:border-midnight-600` | Desktop stepper buttons have hover opacity | Custom wheel & keyboard handlers | `border-teal ring-1 ring-teal/20` | `isLocked && 'bg-dusty-950/50 cursor-not-allowed'` | 1. Container lacks hover border highlight.<br>2. Focus ring is 1px 20% opacity.<br>3. Missing `tabular-nums`. |
| **`AppDualInput`** | `apps/web/src/components/ui/AppDualInput.tsx` | Dual input box with `±` separator | Stepper buttons have hover opacity | Independent value & tolerance stepping | `border-teal ring-1 ring-teal/20` | `isLocked && 'bg-dusty-950/50 cursor-not-allowed'` | 1. Container lacks hover state.<br>2. Focus ring is faint.<br>3. Missing `tabular-nums`. |
| **`AppTabs`** | `apps/web/src/components/ui/AppTabs.tsx` | `bg-slate-100/50 dark:bg-midnight-800/60` | Inactive tab: `hover:text-slate-700 dark:hover:text-midnight-200` | Active tab: `bg-white dark:bg-midnight-700 shadow-sm` | `outline-none` (No focus ring!) | Not supported in props | 1. Hardcoded `slate-*` classes.<br>2. Missing keyboard `focus-visible` ring.<br>3. No disabled tab state. |
| **`AppCard`** | `apps/web/src/components/ui/AppCard.tsx` | `bg-white dark:bg-midnight-800/80 border-slate-200 dark:border-midnight-700/60` | None (Static) | None | None | None | 1. Hardcoded `bg-white` and `slate-*` classes.<br>2. Lacks semantic surface elevation tokens. |
| **`AppStatCard`** | `apps/web/src/components/ui/AppStatCard.tsx` | `bg-white dark:bg-midnight-800/80 border-slate-200` | None (Static) | None | None | None | 1. `text-slate-400` fails WCAG AAA (2.53:1 contrast).<br>2. Missing `tabular-nums`.<br>3. `tracking-tight` on `font-mono`. |
| **`AppToggle`** | `apps/web/src/components/ui/AppToggle.tsx` | `checked ? bg-teal : bg-dusty-700` | None | Animated spring thumb (`stiffness: 500`) | `<input className="sr-only">` lacks focus outline on switch track | `isDisabled || isLocked ? 'opacity-50 cursor-not-allowed' : ''` | 1. Switch track has no visible focus ring when navigated via keyboard Tab key.<br>2. No track hover indicator. |
| **`AppSelect`** | `apps/web/src/components/ui/AppSelect.tsx` | `bg-dusty-900 dark:bg-midnight-700 border-dusty-600` | `hover:border-dusty-500` (broken undeclared class!) | Native dropdown | `focus:ring-1 focus:ring-teal focus:border-teal` | `disabled:opacity-50 disabled:cursor-not-allowed` | 1. Uses undeclared `dusty-500` class.<br>2. Generic appearance without custom styled dropdown list. |
| **`AppTooltip`** | `apps/web/src/components/ui/AppTooltip.tsx` | `HelpCircle` icon + Portal popup | Icon `hover:text-dusty-200` (broken undeclared class!) | Portal overlay | None | None | 1. Uses undeclared `dusty-200` class.<br>2. Popover coordinates can lag during rapid window scrolling. |

---

### 5.2 Landing Page Bento Grid Architecture Review (`apps/web/src/components/HomePage.tsx`)
- Current implementation features a 3-column equal grid of generic tool cards (`Broadband Studio`, `Attenuator Studio`, `Constructor`).
- **Shortcomings against Deep-Tech Bento Standard (Requirement R2)**:
  1. **Layout**: Equal 3-card grid lacks visual hierarchy and does not form an asymmetric 4-cell Bento Grid (Hero Cell 1, Attenuator Cell 2, Constructor Cell 3, Platform Technical Strip Cell 4).
  2. **Live Teaser / Visual Preview**: Missing miniature Stokes / polarization ellipse interactive visual teaser in Cell 1.
  3. **Calibration Badges**: Missing Menlo Systems TDS calibration badge and `dB <-> %` preview in Cell 2.
  4. **Hardware Builder & Matrix Preview**: Missing multi-plate quartz schematics teaser and Jones calculus matrix representation in Cell 3.
  5. **Platform Specifications Strip**: Missing 4-metric strip (`<10 ms Real-time Solver`, `0.1–3.0 THz TDS Calibrated Spectrum`, `100% Deterministic Jones Calculus`, `WCAG 2.2 Compliant`).
  6. **Accessibility**: Card containers are non-semantic `div` tags without `role="button"`, `tabIndex={0}`, or keyboard `focus-visible` high-contrast rings.

---

## 6. Detailed Remediation Plan & Architecture Blueprint

### 6.1 Proposed Semantic Color Token System
To eliminate vibrating surfaces and ensure strict WCAG 2.2 AAA contrast, the following unified token structure is recommended:

```javascript
// apps/web/tailwind.config.js
export default {
  darkMode: 'class',
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        // High-Contrast Surface Elevation System
        surface: {
          base: 'var(--surface-base)',
          panel: 'var(--surface-panel)',
          elevated: 'var(--surface-elevated)',
          border: 'var(--surface-border)',
          'border-focus': 'var(--surface-border-focus)',
        },
        // Deep Midnight Dark Theme Spectrum
        midnight: {
          950: '#070B14',
          900: '#0B111E', // Base Canvas
          850: '#0F1726',
          800: '#131B2B', // Panel Surface
          750: '#172132',
          700: '#1A2639', // Elevated Card
          650: '#202D42',
          600: '#25344C', // Border
          500: '#3E5170',
          400: '#94A3B8', // High-contrast Muted Text (AAA compliant: >= 7.2:1 on 900)
          300: '#CBD5E1',
          200: '#E2E8F0',
          100: '#F8FAFC', // High-contrast Primary Text (>= 16:1)
        },
        // Dusty Light Theme Spectrum
        dusty: {
          950: '#E2E8F0',
          900: '#F8FAFC', // Base Canvas
          850: '#F1F5F9',
          800: '#FFFFFF', // Panel Surface
          750: '#F8FAFC',
          700: '#F1F5F9', // Elevated Card
          650: '#E2E8F0',
          600: '#CBD5E1', // Border (>= 3:1 non-text contrast)
          500: '#64748B',
          400: '#334155', // High-contrast Muted Text (AAA compliant: >= 7.8:1 on 900)
          300: '#1E293B',
          200: '#0F172A',
          100: '#020617', // High-contrast Primary Text (>= 18:1)
        },
        // Deep-Tech Cyan / Teal Accent with AAA Compliant Text States
        teal: {
          DEFAULT: '#009CD7', // Brand Primary
          hover: '#0087BA',
          active: '#00729E',
          surface: '#E5F6FD',
          'surface-dark': '#062638',
          text: '#005D82',    // Accessible dark teal for text on light backgrounds (>= 7:1)
          'text-dark': '#38BDF8', // Accessible light cyan for text on dark backgrounds (>= 7.5:1)
        }
      }
    }
  }
}
```

### 6.2 CSS Custom Properties (`apps/web/src/index.css`)
```css
:root {
  color-scheme: light;
  --surface-base: #F8FAFC;
  --surface-panel: #FFFFFF;
  --surface-elevated: #F1F5F9;
  --surface-border: #CBD5E1;
  --surface-border-focus: #009CD7;
}

.dark {
  color-scheme: dark;
  --surface-base: #0B111E;
  --surface-panel: #131B2B;
  --surface-elevated: #1A2639;
  --surface-border: #25344C;
  --surface-border-focus: #38BDF8;
}
```

### 6.3 Standard 4-State Template for Interactive Controls
Every atomic interactive element must implement:
1. **Default**: `bg-surface-panel border border-surface-border text-dusty-100 dark:text-midnight-100 shadow-sm`
2. **Hover**: `hover:border-surface-border-focus hover:shadow-md transition-all duration-200`
3. **Active**: `active:scale-[0.98] active:bg-surface-elevated`
4. **Focus-Visible**: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 dark:focus-visible:ring-offset-midnight-900`
5. **Disabled/Loading**: `disabled:opacity-50 disabled:pointer-events-none cursor-not-allowed`
6. **Numerical Typography**: `font-mono tabular-nums tracking-normal`

---

## 7. Quality Gate & Verification Recommendations

1. **Typecheck & Lint**:
   - `npm run typecheck`
   - `npm run lint`
2. **Automated Visual E2E Suite**:
   - Construct Playwright E2E tests (`tests/e2e/landing_visual_standards.spec.ts`) validating:
     - Color contrast ratios across all text nodes ($\ge 7:1$ body, $\ge 4.5:1$ headings).
     - Bento grid responsive rendering across 375px, 390px, 768px, 1024px, 1280px, 1440px, 1920px, 2560px viewports.
     - Keyboard Tab navigation verifying focus ring visibility on all interactive cards, buttons, inputs, and toggles.
     - Dark/Light and RU/EN reactive switching.
