---
tier: 5
role: milestones-and-slices
depends-on: domain/capabilities.md · architecture/module_map.md
feeds-into: execution/tasks.md · execution/dependency_graph.md
updated: 2026-12-08
---

# Milestones & Vertical Slices

| Milestone | Theme | Capabilities | Target Slices |
|---|---|---|---|
| **M0** | **Walking Skeleton & Contracts** | `CAP-003` | `SL-001` Types, Dual-Sync Store, PHP/MySQL Schema, `AppState.HELPDESK` Shell & Test Harness |
| **M1** | **Core Tickets & Dual Portals (MVP)** | `CAP-001`, `CAP-002`, `CAP-003` | `SL-002` Customer Portal (Create/View/Reply/CSAT/Reopen) · `SL-003` Agent Desk (List/Kanban, Bulk, Public vs. Internal Notes, Timeline, Merge/Link) |
| **M2** | **SLA, Routing & Productivity** | `CAP-004`, `CAP-005`, `CAP-006` | `SL-004` Teams, Agent Availability & Assignment Rules · `SL-005` SLA Engine (Working Hours/Breaks/Holidays/Hold) · `SL-006` Saved Replies, Custom Views & Notifications |
| **M3** | **Knowledge Base & Smart Search** | `CAP-007` | `SL-007` KB Categories (`General`, 1-level Subcategories, Pinned) & Articles (`Public`/`Customers`/`Private`, Weights, Archive) · `SL-008` Portal Browse, Feedback, Stopword/Synonym Search & Ticket Citation |
| **M4** | **Analytics, Templates & Webhooks** | `CAP-008`, `CAP-009`, `CAP-010` | `SL-009` HelpDesk Analytics & Customer Orgs · `SL-010` Ticket Templates & Custom Fields · `SL-011` Email & Call-Log Webhook Adapters + Views |
