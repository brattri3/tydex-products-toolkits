## 2026-08-29T19:51:38Z
You are a Test Writer subagent for the tydex-products-toolkits platform.
Your working directory: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\test_writer_visual_standards
Your parent conversation ID: d4d7bc14-93e3-489f-9af7-1e7060970ce6

MANDATORY FIRST STEP: Read the authoritative files:
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\ORIGINAL_REQUEST.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\PROJECT.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\TEST_INFRA.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\AGENTS.md
- C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_i18n_testing\analysis.md

Scope of Exclusive Write Ownership:
- `tests/e2e/pages/HomePage.ts`
- `tests/e2e/landing_visual_standards.spec.ts`
- `TEST_READY.md` (at project root)

Tasks:
1. Update/create `tests/e2e/pages/HomePage.ts`:
   - Add locators for Bento cards (`bento-broadband`, `bento-attenuator`, `bento-constructor`, `bento-platform-strip`), capability tags, badges, metrics, and CTA triggers.
   - Implement helper methods: `assertNoHorizontalScroll()`, `evaluateWCAGContrast()`, `toggleTheme()`, `switchLanguage(lang)`.
2. Create `tests/e2e/landing_visual_standards.spec.ts` with comprehensive coverage:
   - Tier 1: Feature coverage (Bento card rendering, badges, metrics, launch triggers).
   - Tier 2: Boundary & Corner Cases (8-tier responsive viewports: 375px, 390px, 768px, 1024px, 1280px, 1440px, 1920px, 2560px with zero horizontal scroll assertions).
   - Tier 3: Cross-Feature Combinations (Theme toggle x Locale switch x Monospace tabular number verification x Keyboard Tab navigation and focus rings).
   - Tier 4: Real-World Scenarios (Complete user workflows).
3. Validate Playwright tests and typecheck (`npm run typecheck`).
4. Generate `TEST_READY.md` at project root with full coverage matrix and test command.
5. Write your handoff report to `C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\test_writer_visual_standards\handoff.md`.
6. Send a message to parent when complete with summary and artifact links.
