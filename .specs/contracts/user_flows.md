---
tier: 3
role: user-flows-and-navigation
depends-on: domain/user_stories.md · domain/workflows.md · domain/capabilities.md
feeds-into: contracts/ui_contracts.md · implementation/testing_strategy.md (end-to-end tests)
owner: AI-generated in P4 · human-reviewed
sync-rule: If a flow changes, regenerate the affected pages in ui_contracts.md and the end-to-end test list.
updated: YYYY-MM-DD
---

# User flows & navigation

> AI instruction: Each flow is a path a user takes to finish a task. Every Must story maps to at least one flow, and every flow maps to at least one end-to-end test. Use screen names exactly as they appear in `ui_contracts.md`.

---

## Navigation map

| Area | Entry points | Child screens | Visible to roles |
|---|---|---|---|
| | | | |

## Flow format

```
### FLOW-NNN: [Task the user completes]
Persona: [who]      Stories: US-NNN      Entry: [screen/route]
Preconditions: [state of data and session]
```

| Step | User action | System response | Next screen | Failure branch |
|---|---|---|---|---|
| 1 | | | | |

**Success outcome:** [what is true afterward]
**End-to-end test:** `[test name]`

## Flows

<!-- FLOW-001 … -->

## First-run and onboarding
[What a brand-new user sees first, and the shortest path to their first success.]

## Global states

| State | Behavior |
|---|---|
| Empty | |
| Loading | |
| Error (recoverable) | |
| Offline / network failure | |
| Permission denied | |
| Session expired | |
