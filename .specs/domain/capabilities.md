---
tier: 1
role: product-definition-and-scope
depends-on: foundation/brief.md · foundation/research.md · foundation/assumptions.md
feeds-into: domain/user_stories.md · execution/milestones.md · state/traceability.md
owner: AI-generated in P2 · human-approved at Gate G1
sync-rule: If scope changes, regenerate domain/user_stories.md (affected stories) and execution/milestones.md.
updated: 2026-12-08
---

# Capabilities & Scope

> AI instruction: This file defines what the product is and where it stops. Every capability must trace to an objective; cut or justify any that do not. Write non-goals explicitly — they prevent more scope creep than any other line in the specs. Scope changes after Gate G1 go through `state/change_requests.md`.

---

## Vision

Provide `srs_genie` clients and support staff with a complete, native React/TypeScript HelpDesk—covering dual portals, SLA-driven ticket management, automated routing, self-service Knowledge Base, and support analytics—modeled on Frappe Helpdesk without external Python/Frappe dependencies.

## Objectives

| ID | Objective | Metric | Target | How measured |
|---|---|---|---|---|
| **OBJ-001** | Enable clients to submit, track, and resolve support tickets inside `srs_genie` | End-to-end ticket creation, reply, CSAT, and status tracking | 100% of core ticket flows persisted via `/api/helpdesk/*` + `localStorage` fallback | Smoke/E2E tests & store verification |
| **OBJ-002** | Equip staff/admins with a full Agent Desk (triage, assignment, saved replies, views, analytics) | Agent desk feature coverage | Filter, custom views, assign, internal notes, saved replies, and analytics operational | Integration & UI tests |
| **OBJ-003** | Provide self-service Knowledge Base to deflect common tickets | KB category/article browse, access control & search | `Public`/`Customers`/`Private` access enforced; synonym/stopword search working | Access control & search tests |
| **OBJ-004** | Track SLA compliance & automation (working hours, breaks, holidays, assignment rules, email/call-log hooks) | SLA & routing accuracy | Working-hours/break/holiday clocks & round-robin/load-balance rules verified | Unit tests on SLA & assignment engines |

## Capability Map

| ID | Capability | Objective | Priority (MoSCoW) | Release | Stories |
|---|---|---|---|---|---|
| **CAP-001** | **Customer Ticket Portal** (create ticket, templates, attach files, reply, view status/timeline, CSAT feedback) | OBJ-001 | Must | R1 (MVP) | US-001, US-002, US-003, US-004 |
| **CAP-002** | **Agent Desk & Triage** (ticket list/kanban, filters, bulk actions, status/priority/type, public reply vs. internal note, reactions, activity timeline) | OBJ-002 | Must | R1 (MVP) | US-005, US-006, US-007, US-008 |
| **CAP-003** | **Persistence & API Bridge** (`/api/helpdesk/*` PHP/MySQL endpoints + `localStorage` fallback + tenant/role isolation) | OBJ-001, OBJ-002 | Must | R1 (MVP) | US-009 |
| **CAP-004** | **Teams, Agents & Assignment Rules** (`SupportTeam`, `SupportAgent` availability, Round-Robin & Load-Balancing auto-assignment) | OBJ-002, OBJ-004 | Must | R2 | US-010, US-011 |
| **CAP-005** | **SLA Engine & Working Hours** (SLA policies per priority, weekday working hours, breaks, holiday lists, pause-on-hold, outside-hours banner, response/resolution clocks) | OBJ-004 | Must | R2 | US-012, US-013 |
| **CAP-006** | **Saved Replies, Custom Views & Notifications** (personal/team canned responses with variables, saved filter/column views, in-app notification bell & global search) | OBJ-002 | Must | R2 | US-014, US-015, US-016 |
| **CAP-007** | **Knowledge Base & Search** (Categories, 1-level Subcategories, `General` fallback, Pinned categories/articles, Weights, `Public`/`Customers`/`Private` access, Archive/Restore, Feedback, Stopword/Synonym search) | OBJ-003 | Must | R3 | US-017, US-018, US-019, US-020 |
| **CAP-008** | **HelpDesk Analytics & Customer Orgs** (KPI dashboard, per-ticket SLA timeline & reply-gap metrics, Customer organization & member management) | OBJ-002, OBJ-004 | Must | R4 | US-021, US-022 |
| **CAP-009** | **Ticket Templates, Custom Fields & Form Scripts** (admin-configurable ticket types, custom fields, templates) | OBJ-001, OBJ-002 | Should | R4 | US-023 |
| **CAP-010** | **Email & Call-Log Integration Hooks** (outgoing/inbound email webhook settings + `/api/helpdesk/email-webhook`, Call Logs view + `/api/helpdesk/call-logs` webhook adapter) | OBJ-001, OBJ-002 | Should | R4 | US-024, US-025 |

## Scope

### R1 (MVP) — Core Support Loop
- **CAP-001** Customer Ticket Portal (submit, view, reply, CSAT)
- **CAP-002** Agent Desk & Triage (list/kanban, public vs. internal notes, activity timeline)
- **CAP-003** `/api/helpdesk/*` + `localStorage` persistence & RBAC

### R2–R4 — Full Frappe Helpdesk Feature Parity
- **R2 (Automation & SLA):** CAP-004 Teams & Assignment Rules, CAP-005 SLA & Working Hours Engine, CAP-006 Saved Replies, Custom Views & Notifications
- **R3 (Self-Service):** CAP-007 Knowledge Base (Categories, Subcategories, Access levels, Weights, Pinning, Feedback, Search)
- **R4 (Analytics & Extensibility):** CAP-008 Analytics & Customer Orgs, CAP-009 Ticket Templates & Custom Fields, CAP-010 Email & Call-Log Webhook Adapters

### Non-goals (explicitly out of scope)
- **Copying AGPL-3.0 code or assets** from `D:\repos\Frappe\helpdesk` (clean-room React/TS/PHP implementation only).
- **Running a Python/Frappe/MariaDB/Redis server** alongside `srs_genie`.
- **Embedded IMAP polling daemon or native SIP/PBX telephony server** (replaced by clean `/api/helpdesk/email-webhook` and `/api/helpdesk/call-logs` adapters + settings UI).
- **Real-time Socket.IO server** (use polling/optimistic UI updates compatible with PHP/MySQL hosting).

## Roadmap

| Release | Theme | Capabilities |
|---|---|---|
| **R1 (M1)** | Core Tickets & Dual Portals | CAP-001, CAP-002, CAP-003 |
| **R2 (M2)** | SLA, Routing & Agent Productivity | CAP-004, CAP-005, CAP-006 |
| **R3 (M3)** | Knowledge Base & Smart Search | CAP-007 |
| **R4 (M4)** | Analytics, Templates, Email & Call Logs | CAP-008, CAP-009, CAP-010 |

## Personas that change a design decision

| Persona | Top jobs-to-be-done | Capabilities they use |
|---|---|---|
| **Client / Customer** (`role: 'client'`) | Report issues quickly, see only my/my tenant's tickets, get timely replies, browse KB before filing a ticket | CAP-001, CAP-007 |
| **Support Agent** (`role: 'staff'`) | Triage incoming queue, use Saved Replies & KB links, write Internal Notes hidden from clients, meet SLA deadlines | CAP-002, CAP-004, CAP-005, CAP-006, CAP-007, CAP-008, CAP-010 |
| **Support Admin** (`role: 'admin'`) | Configure SLAs, working hours, holidays, teams, assignment rules, ticket templates, KB structure, email/call webhooks | CAP-004, CAP-005, CAP-007, CAP-008, CAP-009, CAP-010 |

## Traceability Rules

Every `CAP-NNN` maps to one or more `OBJ-NNN` above and one or more `US-NNN` in `domain/user_stories.md`. No capability exists without an objective.
