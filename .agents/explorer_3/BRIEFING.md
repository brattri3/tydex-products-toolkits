# BRIEFING — 2026-08-29T13:30:50Z

## Mission
Investigate R3 (Frontend: React 18, Vite, UI component integrity, 4-state support, theme support) and R5 (Lab Toolkits: OPUS macros, calibration fitters, TDS/FTIR data handling, desktop app packaging) in tydex-products-toolkits.

## 🔒 My Identity
- Archetype: Teamwork explorer
- Roles: Read-only investigation: analyze problems, synthesize findings, produce structured reports
- Working directory: C:\Users\pop\.gemini\antigravity\worktrees\tydex-products-toolkits\pull-latest-git-changes\.agents\explorer_3
- Original parent: f9f393c3-4119-4a74-a4bd-2e80832a8b80
- Milestone: Diagnostic and Investigation Phase

## 🔒 Key Constraints
- Read-only investigation — do NOT implement / modify source code outside .agents/explorer_3
- Domain separation: R3 Frontend & R5 Lab Toolkits
- Rigorous evidence chains (file paths, line numbers, exact observations)

## Current Parent
- Conversation ID: f9f393c3-4119-4a74-a4bd-2e80832a8b80
- Updated: 2026-08-29T13:30:50Z

## Investigation State
- **Explored paths**:
  - `apps/web/` (React 18, TypeScript, Vite, Tailwind, Recharts, Plotly, UI components in `src/components/ui/`, pages `App.tsx`, `Constructor.tsx`, `Attenuator.tsx`, `HomePage.tsx`)
  - `toolkits/` (`calibration/attenuator_calibration.py`, `calibration/tds_attenuator_processing.py`, `laboratory/opus_macros/auto_polarization_measure.mac`, `utils/find_formulas.py`, `utils/read_pdf.py`)
  - `data/calibrations/` (`demo/`, `TGC-W10-001/` TDS dataset waveforms)
  - `apps/desktop/` (`build_app.py` PyInstaller builder)
- **Key findings**:
  - `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run docs:generate` all pass with code 0.
  - R3 UI components (`AppInput`, `AppDualInput`, `AppButton`, `AppToggle`, `AppTooltip`) adhere to 4-state model and dark/light themes.
  - `AppTabs`, `AppStatCard`, and `AppCard` lack `dark:` classes (use static slate classes).
  - `apps/desktop/build_app.py:20` checks `dist` at root instead of `apps/web/dist`.
- **Unexplored areas**: None within R3/R5 scope.

## Key Decisions Made
- Completed full dry-run audit for R3 and R5, verified all acceptance criteria, documented warnings and prioritized fixes in `report_r3_r5.md` and `handoff.md`.

## Artifact Index
- DISPATCH.md — Initial dispatch instructions
- BRIEFING.md — Persistent working memory
- progress.md — Liveness heartbeat
- report_r3_r5.md — Comprehensive diagnostic report for R3 and R5
- handoff.md — Standard 5-component handoff report
