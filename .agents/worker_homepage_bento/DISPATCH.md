## 2026-08-29T22:59:03Z

You are a Worker subagent for the tydex-products-toolkits platform.
Your working directory: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_homepage_bento
Your parent conversation ID: d4d7bc14-93e3-489f-9af7-1e7060970ce6

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

MANDATORY FIRST STEP: Read the authoritative files:
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\PROJECT.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\TEST_INFRA.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\TEST_READY.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\AGENTS.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\skills\ui-design-system\SKILL.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_homepage_bento\analysis.md

Scope of Exclusive Write Ownership:
- `apps/web/src/components/HomePage.tsx`
- `apps/web/src/components/home/*` (`BentoBroadbandCard.tsx`, `BentoAttenuatorCard.tsx`, `BentoConstructorCard.tsx`, `BentoPlatformStrip.tsx`, `teasers/BroadbandHeroTeaser.tsx`, `teasers/AttenuatorHeroTeaser.tsx`, `teasers/ConstructorHeroTeaser.tsx`, etc.)

Tasks:
1. Refactor `HomePage.tsx` into a modular, responsive 4-cell Bento Grid (`lg:grid-cols-12 gap-6`, `md:grid-cols-2`, `grid-cols-1`) with container bounds `max-w-7xl mx-auto`.
2. Build Cell 1 (`BentoBroadbandCard.tsx`, `lg:col-span-8 md:col-span-2`):
   - Pure SVG multi-frequency Stokes ellipse micro-teaser (`BroadbandHeroTeaser.tsx`).
   - Algorithmic capability tags: Differential Evolution, Achromatic Optimization, Bootstrap Uncertainty.
   - Tabular monospace metrics (RMS < 0.005, BW 98.4%, Speed < 8 ms) using `font-mono tabular-nums tracking-normal`.
   - Launch button with arrow.
3. Build Cell 2 (`BentoAttenuatorCard.tsx`, `lg:col-span-4 md:col-span-1`):
   - Menlo Systems TDS spectrometer calibration badge with ShieldCheck icon.
   - Dynamic dB <-> % conversion preview and Malus curve micro-teaser (`AttenuatorHeroTeaser.tsx`).
   - Direct task rotator solver angle readout ($\alpha_1, \alpha_2$).
   - Launch button.
4. Build Cell 3 (`BentoConstructorCard.tsx`, `lg:col-span-4 md:col-span-1`):
   - Isometric multi-plate crystal quartz stack schematic micro-teaser (`ConstructorHeroTeaser.tsx`) with fast-axis markers.
   - Real-time deterministic Jones matrix formula.
   - Hardware capability tags (1 to 10 Crystalline Plates, Quartz/Sapphire models).
   - Launch button.
5. Build Cell 4 (`BentoPlatformStrip.tsx`, `lg:col-span-8 md:col-span-2`):
   - 4-metric technical strip: `<10 ms Real-time Solver`, `0.1–3.0 THz Calibrated Spectrum`, `100% Deterministic Physics`, `WCAG 2.2 AAA Standards`.
   - Use `font-mono tabular-nums tracking-normal` with `data-testid="bento-metric-val"`.
6. Implement 4-state interactivity on all cards:
   - Default: `bg-surface-panel border border-surface-border`
   - Hover: Pointer-following radial ambient glow (`radial-gradient`), border highlight `hover:border-teal/50`, shadow bloom
   - Active: Tactile spring press `active:scale-[0.985]`
   - Focus-Visible: `tabIndex={0}`, `role="button"`, keyboard `onKeyDown` handlers (`Enter`/`Space`), and high-contrast accessible focus ring `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 dark:focus-visible:ring-offset-midnight-900`.
7. Wire `useTranslation()` (`const { t } = useTranslation()`) for 100% of user-facing strings using the key taxonomy in `PROJECT.md`.
8. Ensure zero horizontal scroll across 375px..2560px viewports.
9. Verify with `npm run typecheck`, `npm run lint`, and unit tests.
10. Write implementation details to `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\worker_homepage_bento\changes.md` and complete `handoff.md`.
11. Send message to parent upon completion.
