# Handoff Report — explorer_design_system

**Agent Role**: Explorer (Frontend Styling, Design System & WCAG 2.2 AAA Accessibility Audit)  
**Date**: 2026-08-29  
**Status**: Hard Handoff (Investigation Complete)  
**Report File**: `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_design_system\analysis.md`

---

## 1. Observation

1. **Tailwind Config Token Omissions**:
   - `apps/web/tailwind.config.js` (lines 8–36) defines only raw `midnight` (`900`, `800`, `700`, `600`, `400`, `100`), `dusty` (`900`, `800`, `700`, `600`, `400`, `100`), and `teal` (`DEFAULT`, `hover`, `light`, `dark`).
   - Semantic elevation tokens (`surface-base`, `surface-panel`, `surface-elevated`, `surface-border`) are completely absent.
   - `fontFamily` configuration under `theme.extend` is completely omitted.

2. **Undeclared Tailwind Utility Classes Across 17+ Files**:
   - Grep search for `(dusty|midnight)-(200|300|500|950)` identified active usages of undeclared classes in `apps/web/src/App.tsx:634`, `apps/web/src/Attenuator.tsx:951,1087,1090`, `apps/web/src/components/AttenuatorDirectTaskPanel.tsx:612,626,632,638,644`, `apps/web/src/components/AttenuatorPassportPanel.tsx:350,359,371`, `apps/web/src/components/ui/AppSelect.tsx:67` (`hover:border-dusty-500`), `apps/web/src/components/ui/AppTooltip.tsx:61` (`hover:text-dusty-200`).
   - Grep search for `slate-` revealed 17 files mixing legacy `slate-*` classes with `dusty-*` and `midnight-*` (e.g. `AppCard.tsx:24`, `AppStatCard.tsx:24`, `AppTabs.tsx:22`, `ConstructorWelcomeModal.tsx:69`).

3. **WCAG 2.2 AAA Contrast Calculations**:
   - **Primary Action Text**: White text (`#FFFFFF`, $L=1.0$) on primary brand teal (`#009CD7`, $L=0.2882$) yields a contrast ratio of $CR = (1.0 + 0.05) / (0.2882 + 0.05) = 1.05 / 0.3382 = \mathbf{3.10:1}$, failing WCAG AA (4.5:1) and AAA (7:1) for body/button copy.
   - **Light Mode Muted Text**: `dusty-400` (`#64748B`, $L=0.17205$) on `dusty-900` (`#F0F4F8`, $L=0.8979$) yields $CR = (0.8979 + 0.05) / (0.17205 + 0.05) = 0.9479 / 0.22205 = \mathbf{4.27:1}$, failing WCAG AAA (7:1) and AA (4.5:1).
   - **Light Mode Stat Description**: `slate-400` (`#94A3B8`, $L=0.3644$) on `bg-white` (`#FFFFFF`, $L=1.0$) yields $CR = 1.05 / 0.4144 = \mathbf{2.53:1}$, a severe contrast failure in `AppStatCard.tsx:45`.
   - **Dark Mode Muted Text**: `midnight-400` (`#899DB7`, $L=0.3306$) on `midnight-900` (`#0B111E`, $L=0.00558$) yields $CR = 0.3806 / 0.05558 = \mathbf{6.85:1}$, failing the 7:1 AAA standard for normal text.

4. **Monospace & Numerical Typography**:
   - Grep search for `tabular-nums` across `apps/web/src` returned **0 matches**.
   - `AppStatCard.tsx:34` uses `tracking-tight` on `font-mono`, causing compressed glyph distortion.

5. **Atomic Component 4-State Interactivity**:
   - `AppButton.tsx:63`: Focus ring is `ring-1 ring-teal/50` (50% opacity 1px ring).
   - `AppInput.tsx:235` and `AppDualInput.tsx:208`: Focus ring is `ring-1 ring-teal/20` (20% opacity 1px ring, virtually invisible). Container lacks hover border highlight.
   - `AppTabs.tsx:33`: Buttons have `outline-none` with no `focus-visible` ring.
   - `AppToggle.tsx:33`: Hidden `<input className="sr-only">` lacks any focus ring reflection on the outer switch track.
   - `HomePage.tsx:69`: Hero tool cards are non-semantic `div` elements lacking `role="button"`, `tabIndex={0}`, and accessible focus rings.

---

## 2. Logic Chain

1. **From Observation 1 & 2**: The absence of semantic surface tokens and missing intermediate shades in `tailwind.config.js` led developers to write ad-hoc classes (`slate-*`, `dusty-500`, `midnight-200`). Because Tailwind ignores undeclared classes, these elements render without expected styles or fall back to inconsistent browser defaults.
2. **From Observation 3**: The existing color values for text and interactive buttons (`#009CD7` with `#FFFFFF`, `#64748B` on `#F0F4F8`, `#94A3B8` on `#FFFFFF`) produce mathematical contrast ratios between 2.53:1 and 4.27:1. Under WCAG 2.2 AAA guidelines, normal body text requires $\ge 7:1$, meaning these elements are non-compliant and create severe legibility issues in bright ambient light or for low-vision users.
3. **From Observation 4**: Because `tabular-nums` is not applied anywhere, numbers in numerical displays (`AppStatCard`, `MetricsPanel`, `AppInput`) shift width as values change dynamically during solver calculations, causing visual layout vibration.
4. **From Observation 5**: Because `focus-visible` styling is either missing (in `AppTabs`, `AppToggle`, `HomePage` Bento cards) or configured with ultra-low opacity (`ring-teal/20` in `AppInput` and `AppDualInput`), keyboard-only users cannot navigate the interface accessibly.

---

## 3. Caveats

- **No Caveats**: The entire frontend codebase (`apps/web/src/`, `tailwind.config.js`, `index.css`, `index.html`) was directly inspected. The investigation remained strictly read-only per system constraints.

---

## 4. Conclusion

The frontend styling configuration requires an architectural overhaul focused on:
1. **Adding semantic surface elevation tokens** (`surface-base`, `surface-panel`, `surface-elevated`, `surface-border`) and full shade spectra in `tailwind.config.js` and `apps/web/src/index.css`.
2. **Adjusting text and button colors** to satisfy WCAG 2.2 AAA contrast standards ($\ge 7:1$ for body copy, $\ge 4.5:1$ for headings, $\ge 3:1$ for borders and accessible focus rings).
3. **Configuring font families** in `tailwind.config.js` (`Inter` for `font-sans`, `JetBrains Mono` for `font-mono`) and enforcing `font-mono tabular-nums` across all numerical inputs, metrics, and cards.
4. **Standardizing 4-state interactivity** (`default`, `hover`, `active`, `focus-visible`/`disabled`) across all atomic UI components and redesigning `HomePage.tsx` into a responsive 4-cell Bento Grid hero with live miniature previews and technical spec strips.

---

## 5. Verification Method

To verify these findings independently:
1. **Inspect Configuration & Components**:
   - View `apps/web/tailwind.config.js` to verify missing `fontFamily`, missing `surface-*` tokens, and missing shades.
   - View `apps/web/src/components/ui/AppStatCard.tsx`, `AppButton.tsx`, `AppToggle.tsx` to verify missing `tabular-nums`, weak focus rings, and contrast values.
2. **Contrast Validation**:
   - Run contrast checks on `#009CD7` vs `#FFFFFF` (CR: 3.10:1), `#64748B` vs `#F0F4F8` (CR: 4.27:1), `#94A3B8` vs `#FFFFFF` (CR: 2.53:1).
3. **Type & Lint Baseline Verification**:
   - Execute `npm run typecheck` in terminal to confirm 0 TypeScript errors.
   - Execute `npm run lint` to confirm zero lint regressions.
