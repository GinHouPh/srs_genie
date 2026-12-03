---
tier: 5
role: current-time-box-scope
depends-on: execution/milestones.md · execution/tasks.md · execution/dependency_graph.md
feeds-into: state/current_state.md
owner: human-curated · AI-drafted
updated: YYYY-MM-DD
---

# Sprint plan (optional time-box view)

> AI instruction: Use this file only when the human works in time-boxes. The authoritative order is `execution/milestones.md` and `execution/dependency_graph.md`. This file lists **which task IDs are in scope for the current time-box**; it holds no live status. Only claim tasks listed here. If a task outside the sprint is required, post an `ASSUMPTION_RAISED` or `ESCALATION` message rather than pulling it in silently.

---

## Current time-box

**Name:** Sprint 1 — Milestone M0 (walking skeleton)  
**Start:** YYYY-MM-DD   **End:** YYYY-MM-DD  
**Goal:** A request travels UI → API → database with CI green.  
**Capacity:** [sessions × hours, or token budget]

## In scope

| Task ID | Title | Slice | Priority |
|---|---|---|:-:|
| TASK-001 | Repository skeleton | S-000 | P0 |
| TASK-002 | CI | S-000 | P0 |
| TASK-003 | Skeleton path | S-000 | P0 |

(Live status: `bash .specs/tools/specs.sh status`.)

## Out of scope this time-box

- TASK-004 … TASK-007 — next time-box
- [Deferred feature]

## Time-box definition of done

- [ ] Every in-scope task has `state/completed/TASK-NNN.md` evidence
- [ ] Reviews approved where `Review required: yes`
- [ ] CI green on `main`; slice demo passes on integrated `main`
- [ ] New decisions recorded in `state/decisions_log.md`; changes in `state/change_requests.md`
- [ ] `state/current_state.md` updated; retrospective entry in `state/learning_log.md`
