---
tier: 5
role: dependency-graph
depends-on: execution/milestones.md · execution/tasks.md · architecture/module_map.md
feeds-into: coordination/task_board.md
updated: 2026-12-08
---

# Dependency Graph & Parallel Lanes

Computed from `Depends on` and `INCLUDED` paths in `execution/tasks.md`.

```mermaid
flowchart LR
  T1["TASK-001: HelpDesk Types & Seed Data"] --> T2["TASK-002: Dual-Sync Store & API Bridge"]
  T1 --> T3["TASK-003: MySQL Schema & PHP API"]
  T2 --> T4["TASK-004: AppShell & Header Integration"]
  T4 --> T5["TASK-005: Customer Ticket Portal"]
  T4 --> T6["TASK-006: Agent Desk & Triage"]
  T5 --> T7["TASK-007: M0-M1 Integration & Smoke Tests"]
  T6 --> T7
```

## Parallel Execution Lanes (M0–M1)

- **Lane A (Backend / Schema):** `TASK-003` (`api/helpdesk/*`) can run in parallel with `TASK-002` (`services/helpdesk/*`) once `TASK-001` (`types/helpdesk.ts`) is merged.
- **Lane B (Customer Portal UI):** `TASK-005` (`CustomerPortal.tsx`, `NewTicketModal.tsx`) runs in parallel with `TASK-006` (`AgentDeskView.tsx`) after `TASK-004` (`HelpDeskShell.tsx`, `TicketDetailView.tsx`).
- **Lane C (Verification):** `TASK-007` (`scripts/test-helpdesk.mjs`) runs after `TASK-005` & `TASK-006`.
