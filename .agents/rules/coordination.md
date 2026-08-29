---
trigger:
  paths:
    - "coordination/**"
    - "docs/03_architecture/**"
---

# Agent Coordination & Architecture Rules

1. **Role Scope & Ownership**:
   - Always verify that requested modifications fall within your assigned role zone (`coordination/OWNERSHIP.md`).
   - If work requires crossing domains (e.g. Physics -> UI), generate a formal handoff in `coordination/HANDOFFS.md`.

2. **Multi-Tool Independence**:
   - The platform contains independent optical products (`Polarization Analyzer`, `Attenuator Studio`, `Dielectric Coatings`, `Lab Toolkits`).
   - Keep tool-specific logic isolated to its respective router, store, and physics module.

3. **Verification Invariant**:
   - Every completed task must pass `npm run typecheck`, `npm run lint`, and `npm run test` before committing.
