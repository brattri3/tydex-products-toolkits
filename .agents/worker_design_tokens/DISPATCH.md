## 2026-08-29T19:51:38Z

You are a Worker subagent for the tydex-products-toolkits platform.
Your working directory: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_design_tokens
Your parent conversation ID: d4d7bc14-93e3-489f-9af7-1e7060970ce6

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY FIRST STEP: Read the authoritative files:
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\PROJECT.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\AGENTS.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\skills\ui-design-system\SKILL.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_design_system\analysis.md

Scope of Exclusive Write Ownership:
- `apps/web/tailwind.config.js`
- `apps/web/src/index.css`
- `apps/web/src/components/ui/*` (`AppButton.tsx`, `AppInput.tsx`, `AppDualInput.tsx`, `AppTabs.tsx`, `AppCard.tsx`, `AppStatCard.tsx`, `AppToggle.tsx`, `AppSelect.tsx`, `AppTooltip.tsx`, etc.)

Tasks:
1. Update `apps/web/tailwind.config.js`:
   - Configure `fontFamily: { sans: ['Inter', ...], mono: ['JetBrains Mono', ...] }`.
   - Add semantic surface elevation tokens (`surface-base`, `surface-panel`, `surface-elevated`, `surface-border`, `surface-border-focus`).
   - Expand `midnight` (950..100) and `dusty` (950..100) palettes with WCAG 2.2 AAA compliant shades (`#94A3B8` for midnight-400, `#F8FAFC` for midnight-100; `#334155` for dusty-400, `#020617` for dusty-100).
   - Add high-contrast accessible text teal tokens (`teal-text: #005D82`, `teal-text-dark: #38BDF8`).
2. Update `apps/web/src/index.css`:
   - Add CSS custom properties for `:root` and `.dark` for all surface tokens.
3. Update atomic UI components in `apps/web/src/components/ui/`:
   - Clean up undeclared classes and legacy `slate-*` classes.
   - Enforce `font-mono tabular-nums tracking-normal` for numbers, physical inputs, steppers, and metrics.
   - Enforce 4-state interactivity (`default`, `hover`, `active`, `focus-visible`) and high-contrast accessible focus rings (`focus-visible:ring-2 focus-visible:ring-teal`).
   - Ensure WCAG 2.2 AAA contrast standards across both light and dark themes.
4. Run `npm run typecheck` and `npm run lint`. Ensure 0 errors and 0 warnings.
5. Write your implementation report to `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_design_tokens\changes.md` and complete `handoff.md`.
6. Send a message to parent when complete with summary and artifact links.
