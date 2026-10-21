---
name: ui-design-system
description: UI Design System guidelines, atomic component specifications, 4-state interactivity, and Dark/Light Tailwind tokens for web frontend.
---

# UI Design System Skill

Use this skill when building or editing React UI components in `apps/web/`.

## 1. Core Atomic Components (`apps/web/src/components/ui/`)
- `AppInput`: Stepper input with math expression evaluation (`parseMathExpression`), locked states, and slider drawer.
- `AppDualInput`: Dual tolerance input for range and $\pm$ parameters.
- `AppButton`: Framer Motion animated button supporting `isLoading`, `isLocked`, and 5 visual variants (primary, secondary, outline, ghost, danger).
- `AppTabs`: Multi-tab switcher with synchronized Dark and Light active card backgrounds.
- `AppToggle`: Animated switch with Spring physics and screen-reader support.
- `AppStatCard`: Metric presenter with title, value, unit, and subtitle.

## 2. 4-State Interaction Standard
Every interactive component must explicitly style:
1. `default`: Standard resting state.
2. `hover`: Visual response to cursor pointer.
3. `active / focus`: Focus ring (`focus:ring-2 focus:ring-teal`) and pressed state.
4. `disabled / loading`: Opacity reduced (`opacity-50 pointer-events-none`) or spinner animated.

## 3. Dark & Light Theme Tokens
- Light neutral: `bg-slate-100`, `text-slate-900`, `border-slate-200`.
- Dark neutral: `dark:bg-midnight-800`, `dark:text-midnight-100`, `dark:border-midnight-700`.
- Accent: `teal-600` / `teal-400` for primary actions.
