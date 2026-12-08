---
tier: 0
role: discovery-research
depends-on: foundation/brief.md
feeds-into: domain/capabilities.md · architecture/system_design.md · foundation/risks.md
updated: 2026-12-08
---

# Discovery & Context Research

## 1. Existing Assets: `d:\PROJECTS\srs_genie`

Scanned read-only on 2026-12-08:
- **Frontend Stack:** React `19.2.3`, TypeScript `~5.8.2`, Vite `^6.2.0`, `lucide-react` `^0.561.0`, `react-markdown` `^10.1.0`, `remark-gfm` `^4.0.1`, `jszip` `^3.10.2` (`package.json`).
- **Styling:** Custom design system (`agape-design-system.css`, `design-tokens.json`, `tailwind.preset.js`, `index.css`) using dark surface tokens (`bg-ink`, `bg-surface`, `bg-box`, `border-line`, `text-accent`, `font-display`).
- **Navigation & Routing:** State-driven `AppState` enum in `types.ts` and `App.tsx`, with top navigation in `components/Header.tsx` (`Dashboard`, `MCP Gateway`, `Admin Console` for `admin`/`staff`, `ClientBillingPage`, `UserProfilePage`).
- **Auth & RBAC (`types.ts`, `services/authService.ts`):**
  - `UserRole = 'admin' | 'staff' | 'client'`
  - `StaffRole = 'super_admin' | 'billing_manager' | 'support_lead' | 'tech_architect'` (note: `support_lead` already exists!)
  - `User` includes `id`, `name`, `email`, `role`, `staffRole?`, `tenantId?`, `company?`, `plan?`.
- **Persistence Pattern (`services/apiService.ts`, `services/saasStore.ts`, `services/projectStore.ts`):**
  - Frontend stores read/write to `localStorage` for instant offline/dev operation and sync with `/api/*` PHP/MySQL endpoints (`Serverbyt MySQL PHP backend`).
- **Testing:** `npm test` (`node scripts/run-smoke-tests.mjs`), `npm run build` (`tsc && vite build`), Playwright `^1.65.0` in `devDependencies`.

---

## 2. Reference Implementation Analysis: `D:\repos\Frappe\helpdesk`

Scanned read-only on 2026-12-08:
- **License:** **GNU Affero General Public License v3.0 (AGPL-3.0)** (`D:\repos\Frappe\helpdesk\LICENSE`).
  - **Constraint:** Do NOT copy code from `D:\repos\Frappe\helpdesk`. Use it strictly as a functional/domain blueprint for our native React/TypeScript + PHP/MySQL implementation.
- **Architecture:** Frappe Framework (Python + MariaDB/SQLite) backend with 36 HelpDesk DocTypes (`helpdesk/helpdesk/doctype/`), REST/RPC APIs (`helpdesk/api/`), and Vue 3 + `frappe-ui` + Pinia + TipTap + ECharts frontend (`desk/src/`).

### Complete Feature Inventory from `D:\repos\Frappe\helpdesk`

| Domain Area | Frappe Helpdesk Reference (`D:\repos\Frappe\helpdesk`) | Native `srs_genie` Target Equivalent |
|---|---|---|
| **1. Dual Portals** | Customer Portal (`CustomerTicketView`) + Agent Desk (`AgentListView`, `home`, `ticket`, `dashboard`) | `HelpDeskPortal` (Client view) + `HelpDeskDesk` (Agent/Staff view) + Admin Settings tab |
| **2. Ticket Core (`hd_ticket`)** | Subject, description, raised_by, customer, contact, status (`hd_ticket_status`), status_category (`Open`, `Paused`, `Resolved`), priority (`hd_ticket_priority`), ticket_type (`hd_ticket_type`), source (`Portal`, `Email`, `Phone`, etc.), tags, attachments, custom fields/templates (`hd_ticket_template`, `hd_field_layout`), feedback/CSAT (`hd_ticket_feedback_option`, `hd_email_feedback`), split/merge/duplicate awareness | Full `HelpDeskTicket` entity with customizable statuses, priorities, types, templates, tags, attachments, CSAT rating/feedback, and ticket linking |
| **3. Conversation & Activity** | `hd_ticket_comment` (internal agent-only notes vs. customer-visible replies), `hd_comment_reaction` (emoji reactions), `hd_ticket_activity` (status/assignee/priority audit timeline) | Threaded `TicketComment` (Public Reply vs. Internal Note), reactions, and chronological `TicketActivity` timeline |
| **4. Teams, Agents & Assignment** | `hd_team`, `hd_team_member`, `hd_agent`, `hd_agent_status` (Available/Offline/Busy), `assignment_rule.py` (auto-assign by priority/type/round-robin/load-balancing) | `SupportTeam`, `SupportAgent` (mapped to `staff`/`admin` users with availability status), and configurable `AssignmentRule` engine |
| **5. SLA & Working Hours** | `hd_service_level_agreement`, `hd_service_level_priority` (first response & resolution targets per priority), `hd_service_day` (per-weekday start/end + optional break), `hd_service_holiday_list`, `hd_holiday`, `on_hold_since` / `total_hold_time`, outside-hours banner | Deterministic TypeScript SLA engine (`slaCalculator.ts`) supporting working hours, breaks, holidays, pause-on-hold, response-by & resolution-by clocks, and outside-hours indicator |
| **6. Knowledge Base** | `hd_article_category` (top-level + 1-level subcategory, `General` reserved category, pinned categories), `hd_article` (`Public` / `Customers` / `Private` access, weight ordering, pinned/featured tab, Draft/Published/Archived), `hd_article_feedback`, `search.py` (`hd_stopword`, `hd_synonym`) | Full `KnowledgeBaseView` + KB Editor: categories, 1-level subcategories, `General` fallback, access-controlled articles, weights, featured/popular/latest tabs, feedback, archive/restore, synonym/stopword-aware search |
| **7. Productivity & Views** | `hd_saved_reply`, `hd_saved_reply_team` (canned responses with placeholders), `hd_view` (saved custom filter/column views), `hd_notification` (in-app notification bell & unread state), `SearchAgent.vue` | Saved Replies (personal & team-scoped with `{{ticket.id}}` / `{{customer.name}}` variables), Saved Views, In-app Notifications, Global Search |
| **8. Customers & Contacts** | `hd_customer`, `hd_customer_member`, `contact.py`, `customer.py` (organization grouping & customer managers) | Mapped to `srs_genie` `SaaSCustomer` / `tenantId` + multi-member organization view (`HelpDeskCustomer`) |
| **9. Analytics & Dashboard** | `ticket_analytics.py` (per-ticket SLA timeline, reply-gap metrics, conversation summary), `ticket_stats.py` & `dashboard.py` (open/resolved/breached counts, avg first response, avg resolution, agent workload) | HelpDesk Analytics Dashboard (KPIs, SLA compliance rate, ticket volume by status/priority/type, per-ticket SLA timeline) |
| **10. Email & Call Log Hooks** | Email piping & outgoing notifications (`hd_settings`, `notifications.py`), Telephony/Call Logs (`pages/call-logs`) | Outgoing/Inbound Email & Webhook integration settings UI + `/api/helpdesk/email-webhook` & `/api/helpdesk/call-logs` adapters (manual + webhook-driven call log tracking, no embedded SIP/IMAP daemon) |

---

## 3. Top Three Unknowns (candidates for P5 Spikes)

1. **PHP/MySQL Backend Endpoint Availability:** Whether `/api/helpdesk/*` PHP endpoints live in this repo or are deployed separately on Serverbyt (need to inspect existing `/api` or `deploy.sh` / `vite.config.ts` proxy).
2. **SLA Working-Hours Edge Cases:** Handling timezone offsets, breaks inside workdays, holiday lists, and pause-on-hold transitions deterministically in TypeScript.
3. **Client vs. Staff/Admin Navigation Integration:** Cleanest UX for `client` users (Support Portal + KB tab) vs. `staff`/`admin` users (Agent Desk + Admin HelpDesk Settings) without cluttering `Header.tsx`.
