# HANDOFFS — Cross-Agent Request Registry & State Passing

> Use this file to record formal requests when work must cross domain boundaries (e.g. Physics -> Backend API -> Frontend UI).

---

## Handoff Contract Schema

When handing off a task, append a block formatted as follows:

```markdown
### [HANDOFF] <Task Name>
- **Date:** YYYY-MM-DD
- **From:** <ROLE_ID>
- **To:** <ROLE_ID>
- **Product Scope:** Polarization Analyzer | Attenuator Studio | Dielectric Coatings | Lab Toolkits | General
- **Status:** PENDING | IN_PROGRESS | COMPLETED | BLOCKED
- **Context & Motivation:** <Why this is needed>
- **Delivered Artifacts:**
  - `<file_path>`: <summary of changes / exports>
- **Requested Action from Recipient:**
  - <Clear description of what the recipient role must implement>
- **Verification Criteria (DoD):**
  - `<test_command>`: <expected outcome>
```

---

## Active & Recent Handoffs

*(No active pending cross-role handoffs. System is in sync.)*
