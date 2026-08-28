# Role ORCH — System Coordination & Merge Controller

**Session name:** `orch` · **Commit prefix:** `[ORCH]`

## Writes
- `coordination/**` (except individual role files `coordination/roles/<other>.md`)
- `archive/**`
- Root workspace coordination policies and cross-cutting arbitration

## Does not touch
- `src/**` (Frontend Web UI)
- `backend/**` (Physics Engine & API Services)
- `e2e/**` and `backend/tests/**` (QA Test Suites)
- `docs/**` (Architecture ADRs and Documentation)
- `scripts/**` (DevOps & Physics utility scripts)

## What's open, what's next
1. Triage open tasks in `coordination/HANDOFFS.md` and monitor execution across active role sessions.
2. Coordinate legacy file archival into `archive/legacy_orchestration/` according to `coordination/legacy_archive_candidates.md`.
3. Monitor `coordination/ACTIVITY.md` and arbitrate cross-role boundary conflicts.

## Mine
- `coordination/HANDOFFS.md`
- `coordination/ACTIVITY.md`
- `coordination/OWNERSHIP.md`
- `coordination/BOARD.md`

## Remember
Do not write application source code or test implementations. Redirect domain requests to respective role sessions via `HANDOFFS.md`.
