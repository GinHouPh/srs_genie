---
tier: 1
role: user-requirements
depends-on: foundation/brief.md · foundation/glossary.md · domain/capabilities.md
feeds-into: domain/domain_rules.md · contracts/api_contracts.md · contracts/ui_contracts.md · execution/tasks.md · implementation/testing_strategy.md
owner: AI-generated · human-reviewed
updated: 2026-12-08
---

# User Stories

---

## Personas

1. **Client / Customer (`client`):** Authenticated `srs_genie` client user submitting/tracking tickets and reading `Public`/`Customers` KB articles.
2. **Support Agent (`staff`):** Support team member triaging tickets, replying publicly or via internal notes, applying saved replies, and managing KB articles.
3. **Support Admin (`admin`):** System owner configuring SLAs, working hours, teams, assignment rules, custom ticket fields/templates, and monitoring analytics.

---

## Epic 1: Customer Ticket Portal (`CAP-001`)

### US-001: Submit Support Ticket
As a Client, I want to create a support ticket with subject, description, priority, type/template, and attachments so that support can resolve my issue.
- **Capability:** `CAP-001` · **Priority:** Must
- **Acceptance criteria:**
  - Given an authenticated Client on the HelpDesk Portal, when they enter a subject, description, priority, and submit, then a ticket is created with ID `TKT-NNNN`, `statusCategory = 'Open'`, `source = 'Portal'`, and SLA due dates computed.
  - Negative: Given an empty subject or description, when the Client clicks Submit, then submission is blocked with `HD_VALIDATION_ERROR` inline feedback.
  - Edge: Given a ticket template with custom fields, when selected, then custom field values are validated and stored on the ticket.

### US-002: View My / Tenant Tickets
As a Client, I want to view my (and my tenant's) tickets with status, priority, and SLA status so that I know where my requests stand.
- **Capability:** `CAP-001` · **Priority:** Must
- **Acceptance criteria:**
  - Given a Client with `tenantId = T1`, when they open the Ticket List, then only tickets matching `tenantId = T1` (or `raisedBy = user.id`) are displayed.
  - Negative: Given a ticket belonging to `tenantId = T2`, when Client T1 requests it directly, then `HD_FORBIDDEN` (403) is returned.

### US-003: Public Replies & Timeline (No Internal Notes)
As a Client, I want to post public replies and see agent replies on my ticket without seeing internal notes so that we can collaborate on a resolution.
- **Capability:** `CAP-001` · **Priority:** Must
- **Acceptance criteria:**
  - Given an open or paused ticket, when a Client posts a reply, then a comment with `isInternal = false` is appended and if `statusCategory === 'Paused'`, status resumes to `Open`.
  - Negative: Given a ticket with `isInternal = true` agent notes, when a Client views the ticket, then zero internal notes are returned or rendered.

### US-004: CSAT Feedback & Reopen
As a Client, I want to submit CSAT feedback and reopen a resolved ticket if the issue persists so that my problem is truly solved.
- **Capability:** `CAP-001` · **Priority:** Must
- **Acceptance criteria:**
  - Given a `Resolved` ticket, when a Client submits a 1–5 star rating and feedback comment, then CSAT is saved on the ticket.
  - Given a `Resolved` ticket, when a Client clicks Reopen (or replies when reopen is enabled), then status transitions to `ticket_reopen_status` (`Open`) and an activity entry is logged.
  - Negative: Given an `Open` ticket, when a Client attempts to submit final CSAT, then CSAT form is disabled until resolved.

---

## Epic 2: Agent Desk & Triage (`CAP-002`, `CAP-003`)

### US-005: Agent Queue (List/Kanban & Bulk Actions)
As a Support Agent, I want to view all tickets in filterable List and Kanban views with bulk status/assignee/priority actions so that I can triage efficiently.
- **Capability:** `CAP-002` · **Priority:** Must
- **Acceptance criteria:**
  - Given a `staff`/`admin` user, when they open Agent Desk, then they can filter by status, priority, assignee, team, SLA breach, and toggle List/Kanban views.
  - Given 2+ selected tickets, when the Agent applies a bulk status or assignee change, then all selected tickets update and log `TicketActivity`.
  - Negative: Given a `client` user navigating to Agent Desk routes, then access is denied (`HD_FORBIDDEN`).

### US-006: Public Reply, Internal Note & Reactions
As a Support Agent, I want to post either a Public Reply or an Internal Note and react to comments so that I can collaborate privately with teammates.
- **Capability:** `CAP-002` · **Priority:** Must
- **Acceptance criteria:**
  - Given an Agent on a ticket, when they toggle "Internal Note" and submit, then `isInternal = true` is saved and `firstRespondedOn` is NOT stamped.
  - Given an Agent posting a Public Reply on a ticket with no prior agent public reply, then `firstRespondedOn` is stamped.
  - Negative: Given an empty comment body, when submitted, then `HD_VALIDATION_ERROR` prevents saving.

### US-007: Activity Timeline
As a Support Agent, I want to see a chronological Ticket Activity timeline of all status, priority, assignee, and SLA changes so that I have full context.
- **Capability:** `CAP-002` · **Priority:** Must
- **Acceptance criteria:**
  - Given any status, priority, or assignee mutation, when viewing the ticket timeline, then an immutable `TicketActivity` row shows actor, field, old/new values, and timestamp.
  - Negative: Agents cannot delete or edit past `TicketActivity` entries.

### US-008: Split / Link / Merge Duplicate Tickets
As a Support Agent, I want to link or merge duplicate tickets so that duplicate requests are consolidated cleanly.
- **Capability:** `CAP-002` · **Priority:** Should
- **Acceptance criteria:**
  - Given two tickets, when an Agent merges secondary into primary, then secondary becomes `Resolved` with a link to primary and an activity note is added to both.
  - Negative: Merging a ticket into itself is rejected with `HD_VALIDATION_ERROR`.

### US-009: Dual Persistence (`/api/helpdesk/*` + `localStorage` Fallback)
As a User/Agent, I want HelpDesk data to persist via `/api/helpdesk/*` (MySQL/PHP) with automatic `localStorage` fallback so that it works locally and in production.
- **Capability:** `CAP-003` · **Priority:** Must
- **Acceptance criteria:**
  - Given `/api/helpdesk/*` is reachable, when tickets/comments/KB are saved, then data is persisted via API and mirrored to `localStorage`.
  - Edge/Negative: Given `/api/helpdesk/*` returns network error or 404 (local Vite dev), when mutations occur, then `localStorage` persists cleanly with zero uncaught errors.

---

## Epic 3: Teams, Assignment, SLAs & Productivity (`CAP-004`, `CAP-005`, `CAP-006`)

### US-010: Teams & Agent Availability
As a Support Admin, I want to manage Support Teams, Agents, and Agent Availability (`Available`/`Busy`/`Offline`) so that work is routed to active staff.
- **Capability:** `CAP-004` · **Priority:** Must
- **Acceptance criteria:**
  - Given an Admin, when they add a `staff`/`admin` user to a Support Team and set availability to `Available`, then that agent appears in assignment dropdowns and auto-assignment pools.
  - Negative: Assigning a `client` user as a Support Agent is rejected (`HD_VALIDATION_ERROR`).

### US-011: Assignment Rules (Round Robin / Load Balance)
As a Support Admin, I want to configure Assignment Rules by priority, type, or team so that new tickets are auto-assigned fairly.
- **Capability:** `CAP-004` · **Priority:** Must
- **Acceptance criteria:**
  - Given an enabled Round-Robin rule matching `priority = High`, when a High priority ticket is created, then the next `Available` agent in the rule's pool is assigned automatically.
  - Edge: Given all agents in the pool are `Offline`, when a ticket is created, then it remains unassigned without failing ticket creation.

### US-012: SLA Policies, Working Hours, Breaks & Holidays
As a Support Admin, I want to configure SLAs with per-priority response/resolution targets, weekday working hours, breaks, and holiday lists so that targets reflect business hours.
- **Capability:** `CAP-005` · **Priority:** Must
- **Acceptance criteria:**
  - Given an SLA with Mon–Fri 09:00–18:00 and a 13:00–14:00 break, when a ticket is created Friday at 17:30 with a 2-hour response target, then `responseBy` is Monday 10:30 (skipping weekend).
  - Negative: Saving a `ServiceDay` where `breakStart` or `breakEnd` falls outside `[startTime, endTime]` is rejected (`HD_VALIDATION_ERROR`).

### US-013: Live SLA Clocks, Pause-on-Hold & Outside-Hours Banner
As a Support Agent/Client, I want to see live SLA due times, paused hold states, and outside-hours banners so that expectations are clear.
- **Capability:** `CAP-005` · **Priority:** Must
- **Acceptance criteria:**
  - Given a ticket moved to `Waiting on Customer` (`Paused`), when time elapses, then `totalHoldSeconds` accumulates on resume and `resolutionBy` shifts forward.
  - Given a Client viewing the portal outside working hours, then an outside-hours banner is shown.

### US-014: Saved Replies
As a Support Agent, I want to create and insert Saved Replies (personal or team-scoped, with placeholders) so that I answer common questions fast.
- **Capability:** `CAP-006` · **Priority:** Must
- **Acceptance criteria:**
  - Given a Saved Reply containing `{{customer_name}}` and `{{ticket_id}}`, when inserted into the reply composer, then placeholders resolve to the active ticket's values.
  - Negative: A `client` user cannot view or insert Saved Replies.

### US-015: Custom Views
As a Support Agent, I want to save Custom Views (filters, sort, columns) so that I can switch between my personal queues in one click.
- **Capability:** `CAP-006` · **Priority:** Must
- **Acceptance criteria:**
  - Given active filters (`status = Open`, `priority = Urgent`), when an Agent saves a Custom View, then clicking that view restores the exact filter/sort state.
  - Negative: Saving a view with an empty name is rejected.

### US-016: In-App Notifications & Global Search
As a Support Agent/Client, I want in-app notifications and global ticket/KB search so that I never miss updates.
- **Capability:** `CAP-006` · **Priority:** Must
- **Acceptance criteria:**
  - Given a new agent reply on a Client's ticket, when the Client opens HelpDesk, then an unread notification badge appears and clicking it navigates to the ticket and marks it read.

---

## Epic 4: Knowledge Base & Smart Search (`CAP-007`)

### US-017: KB Categories, 1-Level Subcategories & `General`
As a Support Agent/Admin, I want to organize KB Categories (with 1-level Subcategories, `General` fallback, and Pinned categories) so that help content is structured.
- **Capability:** `CAP-007` · **Priority:** Must
- **Acceptance criteria:**
  - Given a top-level Category `Billing`, when an Agent creates a Subcategory `Invoices` under it, then it appears nested under `Billing`.
  - Negative: Attempting to create a Subcategory under `Invoices` (2nd-level nesting) or deleting/renaming `General` is rejected (`HD_VALIDATION_ERROR`).

### US-018: KB Articles, Access Levels, Weights, Pinning & Archive
As a Support Agent/Admin, I want to author, weight, pin, publish, and archive KB Articles with `Public`, `Customers`, or `Private` access so that right audiences see right docs.
- **Capability:** `CAP-007` · **Priority:** Must
- **Acceptance criteria:**
  - Given a `Published` article with `access = 'Private'`, when a `client` queries KB, then the article is excluded; when `staff`/`admin` queries KB, it is included.
  - Given a `Published` pinned article, when it is archived, then `categoryId` clears, it unpins automatically, and existing ticket links still resolve its title/archived state.

### US-019: KB Portal Browse, Feedback & Stopword/Synonym Search
As a Client/Guest, I want to browse Featured/Popular/Latest articles, search with synonym/stopword matching, and rate helpfulness so that I can self-serve.
- **Capability:** `CAP-007` · **Priority:** Must
- **Acceptance criteria:**
  - Given a synonym pair (`invoice` ↔ `bill`), when a Client searches `bill`, then articles containing `invoice` are matched; stopwords (`the`, `is`) are ignored.
  - Given a Published article, when a Client clicks Helpful / Not Helpful, then feedback count increments (one vote per user/article).

### US-020: Cite KB Article in Ticket Reply
As a Support Agent, I want to cite/insert KB article links directly into ticket replies so that customers get immediate documentation.
- **Capability:** `CAP-007` · **Priority:** Must
- **Acceptance criteria:**
  - Given an Agent composing a reply, when they pick a `Public`/`Customers` KB article from the "Insert Article" picker, then its markdown link is inserted and cited on the ticket.
  - Negative: `Private` articles are flagged with a warning if an Agent attempts to insert them into a Public Reply.

---

## Epic 5: Analytics, Templates & Integration Hooks (`CAP-008`, `CAP-009`, `CAP-010`)

### US-021: HelpDesk Analytics & Per-Ticket SLA Timeline
As a Support Admin/Agent, I want a HelpDesk Analytics dashboard and per-ticket SLA timeline so that I can measure support health.
- **Capability:** `CAP-008` · **Priority:** Must
- **Acceptance criteria:**
  - Given resolved and open tickets, when an Agent opens Analytics, then Open/Resolved/Breached counts, Avg First Response, Avg Resolution (business hours), and per-ticket reply-gap timeline render accurately.
  - Negative: `client` users cannot access the Agent Analytics view.

### US-022: Customer Organizations & Members
As a Support Agent/Admin, I want to view Customer Organizations (`HelpDeskCustomer`) and their members/tickets so that I can support B2B accounts holistically.
- **Capability:** `CAP-008` · **Priority:** Must
- **Acceptance criteria:**
  - Given a Customer Organization mapped to `tenantId`, when an Agent opens it, then all member contacts and open/resolved tickets for that organization are listed.

### US-023: Ticket Templates & Custom Fields
As a Support Admin, I want to configure Ticket Templates and Custom Fields so that specific issue types capture structured data.
- **Capability:** `CAP-009` · **Priority:** Should
- **Acceptance criteria:**
  - Given a Ticket Template with custom fields (`Environment`, `Module`), when a Client selects that template, then those fields render and validate on submit.

### US-024: Email Notification & Inbound Webhook Settings
As a Support Admin, I want Email Notification & Inbound Email Webhook settings (`/api/helpdesk/email-webhook`) so that email-based support plugs in cleanly.
- **Capability:** `CAP-010` · **Priority:** Should
- **Acceptance criteria:**
  - Given a valid inbound email webhook payload, when posted to `/api/helpdesk/email-webhook`, then a ticket (`source = 'Email'`) or public reply on an existing ticket is created.
  - Negative: Invalid webhook secret returns `HD_UNAUTHORIZED` (401).

### US-025: Call Logs & Telephony Webhook Adapter
As a Support Agent, I want a Call Logs view and `/api/helpdesk/call-logs` webhook adapter so that phone interactions link to tickets.
- **Capability:** `CAP-010` · **Priority:** Should
- **Acceptance criteria:**
  - Given a call log entry (logged manually or via `/api/helpdesk/call-logs`), when linked to a ticket or customer, then duration, direction, caller, and recording/notes appear in the Call Logs view and ticket timeline.
