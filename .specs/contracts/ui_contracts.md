---
tier: 3
role: ui-contract
depends-on: domain/capabilities.md · architecture/module_map.md · domain/nfr.md
feeds-into: components/helpdesk/* · execution/tasks.md
updated: 2026-12-08
---

# UI Contracts

## 1. Navigation & Shell (`Header.tsx`, `HelpDeskShell.tsx`)

- **Header Entry:** Add `Support` (for `client`) / `HelpDesk` (for `staff`/`admin`) button in `Header.tsx` switching `AppState.HELPDESK`.
- **HelpDeskShell Tabs:**
  - `client`: **My Tickets** (`CustomerPortal`) · **Knowledge Base** (`KnowledgeBaseView`) · `NotificationsBell`
  - `staff` / `admin`: **Agent Desk** (`AgentDeskView`) · **Knowledge Base** (`KnowledgeBaseView`) · **Customers** (`CustomerOrgsView`) · **Call Logs** (`CallLogsView`) · **Analytics** (`HelpDeskAnalyticsView`) · **Settings** (`HelpDeskAdminSettings`, `admin` edit / `staff` read) · `NotificationsBell`
- **Visual Tokens:** Strictly use `srs_genie` dark theme (`bg-ink`, `bg-surface`, `bg-box`, `border-line`, `text-accent`, `font-display`, `badge--on`).

## 2. Key Interactive Views

1. **`CustomerPortal`:** Outside-hours SLA banner (when applicable), ticket list with status/priority badges, "New Ticket" modal (with Template & Custom Fields), and `TicketDetailView` (public replies, attachments, CSAT 1–5 star widget on resolved tickets, Reopen button).
2. **`AgentDeskView`:** Saved Custom Views sidebar/chips, Search + Filters (status, priority, assignee, team, SLA breached), List/Kanban toggle, bulk selection action bar, and `TicketDetailView` (Public Reply vs. Internal Note toggle, Saved Reply picker with variable preview, KB Article citation picker, Merge/Link modal, Activity Timeline & Per-Ticket SLA Timeline tab).
3. **`KnowledgeBaseView`:** Category cards (Pinned first, 1-level subcategories), Featured / Popular / Latest tabs, Synonym/Stopword search bar, Article reader (`react-markdown`) with Helpful/Not Helpful buttons, and Agent KB Editor modal (Access, Weight, Pin, Draft/Publish/Archive).
4. **`HelpDeskAdminSettings`:** Sub-tabs for SLAs & Working Hours (with Break & Holiday List editor), Teams & Agent Availability, Assignment Rules, Ticket Statuses/Priorities/Types/Templates, KB Search Synonyms/Stopwords, and Email/Call-Log Webhook Settings.
