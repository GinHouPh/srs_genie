---
tier: 3
role: api-contract
depends-on: architecture/data_model.md · architecture/security_model.md · domain/workflows.md
feeds-into: services/helpdesk/helpdeskApi.ts · api/helpdesk/index.php · execution/tasks.md
updated: 2026-12-08
---

# API Contracts (`/api/helpdesk/*`)

All endpoints return JSON `{ success: boolean, data?: T, error?: { code: string, message: string } }`.
When `/api/helpdesk/*` is unavailable (404 / network error), `helpdeskStore.ts` transparently falls back to `localStorage`.

## 1. Tickets & Comments
- `GET /api/helpdesk/tickets?status=&priority=&assignee=&team=&q=` — Lists tickets (auto-scoped by `tenantId`/`raisedByUserId` for `client`).
- `POST /api/helpdesk/tickets` — Creates ticket, runs `assignmentEngine` & `slaCalculator`, logs initial activity.
- `GET /api/helpdesk/tickets/:id` — Returns ticket + comments (strips `isInternal` for `client`) + activities.
- `PATCH /api/helpdesk/tickets/:id` — Updates status, priority, assignee, team, tags, or CSAT; logs `TicketActivity` and updates SLA hold/resolution.
- `POST /api/helpdesk/tickets/bulk` — Bulk status/priority/assignee update (`staff`/`admin` only).
- `POST /api/helpdesk/tickets/:id/merge` — Merges secondary ticket into primary (`staff`/`admin` only).
- `POST /api/helpdesk/tickets/:id/comments` — Adds comment (`isInternal` rejected with `403` for `client`); stamps `firstRespondedOn` on first agent public reply.
- `POST /api/helpdesk/tickets/:id/comments/:commentId/react` — Toggles emoji reaction.

## 2. Teams, Agents, Assignment & SLA
- `GET / PUT /api/helpdesk/teams` — List / upsert `SupportTeam` (`admin` write).
- `GET / PATCH /api/helpdesk/agents` — List agents / update `availability` (`staff` self, `admin` all).
- `GET / PUT / DELETE /api/helpdesk/assignment-rules` — Manage `AssignmentRule` (`admin` write).
- `GET / PUT / DELETE /api/helpdesk/slas` & `/api/helpdesk/holiday-lists` — Manage `SLAPolicy` & `HolidayList` (`admin` write).

## 3. Knowledge Base & Productivity
- `GET / POST / PATCH / DELETE /api/helpdesk/kb/categories` — Enforces 1-level subcategory rule & `General` protection.
- `GET / POST / PATCH /api/helpdesk/kb/articles` — Enforces `Public`/`Customers`/`Private` access filtering.
- `POST /api/helpdesk/kb/articles/:id/feedback` — Records helpful/not-helpful vote.
- `GET / POST / DELETE /api/helpdesk/saved-replies` — Personal & team canned replies (`staff`/`admin`).
- `GET / POST / DELETE /api/helpdesk/views` — Saved filter/column views (`staff`/`admin`).
- `GET / POST /api/helpdesk/notifications/read` — List & mark notifications read.

## 4. Analytics, Customers, Settings & Webhooks
- `GET /api/helpdesk/analytics` — KPI summary + per-ticket SLA metrics (`staff`/`admin`).
- `GET / POST / PATCH /api/helpdesk/customers` — Customer orgs & members (`staff`/`admin`).
- `GET / PUT /api/helpdesk/settings` — Statuses, priorities, types, templates, KB stopwords/synonyms, webhook secrets (`admin`).
- `POST /api/helpdesk/email-webhook` — Inbound email -> create ticket or public reply (requires `X-HelpDesk-Secret`).
- `GET / POST /api/helpdesk/call-logs` — List/log calls (POST webhook requires `X-HelpDesk-Secret` or authenticated `staff`/`admin`).
