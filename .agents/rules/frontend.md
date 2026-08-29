---
trigger:
  paths:
    - "apps/web/**"
---

# Frontend Domain & UI Design Rules

1. **Atomic Components Standard**:
   - Always reuse components from `apps/web/src/components/ui/` (`AppInput`, `AppDualInput`, `AppButton`, `AppTabs`, `AppCard`, `AppStatCard`, `AppToggle`).
   - Do not write custom raw `<input>` or `<button>` elements with inline custom Tailwind unless creating a reusable atom.

2. **Tailwind CSS & Theming**:
   - Strictly support both light and dark modes using Tailwind `dark:` variants.
   - Use design system color palettes: `slate` / `dusty` for neutrals, `midnight` for dark theme backgrounds, `teal` / `blue` for accents.

3. **State Management & Data Flow**:
   - Global state lives in Zustand stores (`apps/web/src/store/`).
   - Keep chart calculations clean: perform unit conversions before passing data to plotting components (Recharts / Plotly).

4. **Strict TypeScript & React Hooks**:
   - Explicitly type all component props.
   - Exhaustive deps for all `useMemo` and `useEffect` hooks.
   - Zero ESLint warnings (`npm run lint:frontend`).
