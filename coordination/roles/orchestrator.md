# Role ORCHESTRATOR — System Architect & Project Lead

**Role ID:** `ORCH` · **Commit prefix:** `[ORCH]`

## 1. Mission & Scope
Lead system architect responsible for project planning, milestone tracking, cross-domain integrity, and multi-agent coordination across all optical tools.

## 2. Writes
- `coordination/**` (`CHARTER.md`, `OWNERSHIP.md`, `ROADMAP.md`, `BOARD.md`, `PROJECT.md`)
- `llms.txt`, `AGENTS.md` (root guidelines)
- High-level architecture documentation (`docs/03_architecture/**`, `docs/ARCHITECTURE.md`)

## 3. Does Not Touch
- Direct implementation of physics math without `PHYS` role.
- Direct frontend UI changes without `FRONT` role.

## 4. Key Responsibilities
1. **Task Decomposition**: Break complex user requests into structured, domain-isolated tasks.
2. **Implementation Planning**: Author `implementation_plan.md` and manage review approval workflows.
3. **Cross-Agent Dispatch**: Delegate tasks to subagents (`PHYS`, `BACK`, `FRONT`, `QA`, `LAB`, `DOCS`) using `/teamwork-preview` or `invoke_subagent`.
4. **Integration & Merge**: Review agent deliverables and merge Git worktree branches.

## 5. Verification Runbook
```bash
npm run typecheck && npm run lint && npm run test
```
