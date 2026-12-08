---
tier: 1
role: workflows-and-state-machines
depends-on: domain/domain_rules.md · foundation/glossary.md
feeds-into: contracts/api_contracts.md · contracts/ui_contracts.md
updated: 2026-12-08
---

# Workflows, State Machines & Error Catalog

## 1. Ticket Lifecycle State Machine

```
  [New Ticket]
       │
       ▼
   ┌───────┐   Pause (Waiting on Customer / Hold)   ┌────────┐
   │ Open  │ ─────────────────────────────────────► │ Paused │
   │       │ ◄───────────────────────────────────── │        │
   └───────┘   Resume (Client reply / Agent action) └────────┘
       │                                                │
       │ Resolve / Close                                │ Resolve / Close
       ▼                                                ▼
  ┌──────────┐   Reopen (Client reply / Agent)     ┌────────┐
  │ Resolved │ ──────────────────────────────────► │  Open  │
  └──────────┘                                     └────────┘
```

- **Default statuses:** `Open` (`Open`), `In Progress` (`Open`), `Waiting on Customer` (`Paused`), `On Hold` (`Paused`), `Resolved` (`Resolved`), `Closed` (`Resolved`). Admins may add custom statuses mapped to one of the 3 `statusCategory` values.

## 2. SLA Clock State Machine

```
  [Ticket Created with SLA] ──► [Running] (counts working hours only)
                                  │   ▲
         statusCategory = Paused  │   │  statusCategory = Open
                                  ▼   │
                                [Paused] (accumulates totalHoldSeconds)
                                  │
         statusCategory = Resolved│
                                  ▼
                              [Stopped] (stamps resolutionDate, breached = resolutionDate > resolutionBy)
```

## 3. Knowledge Base Article State Machine

```
  [Draft] ──(Publish)──► [Published] ──(Unpublish)──► [Draft]
     ▲                       │
     │                       │ (Archive: clears categoryId & unpins)
     │                       ▼
     └────(Restore)──── [Archived]
```

## 4. Error Catalog (Standard HelpDesk Errors)

| Code | HTTP | Condition | User-facing message |
|---|---|---|---|
| `HD_UNAUTHORIZED` | 401 | Missing or invalid session | "Please sign in to access HelpDesk." |
| `HD_FORBIDDEN` | 403 | Client attempting agent-only action, viewing `Private` KB, or accessing another tenant's ticket | "You do not have permission to perform this action." |
| `HD_NOT_FOUND` | 404 | Ticket, article, category, or SLA ID does not exist | "The requested HelpDesk record was not found." |
| `HD_VALIDATION_ERROR` | 422 | Missing subject/description, nesting subcategory > 1 level, renaming/deleting `General`, break outside working hours | Specific field validation error message |
| `HD_CONFLICT` | 409 | Duplicate category slug or invalid state transition | "Action conflicts with the current record state." |
