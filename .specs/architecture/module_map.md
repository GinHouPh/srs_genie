---
tier: 2
role: module-boundaries-and-owned-paths
depends-on: architecture/system_design.md
feeds-into: execution/tasks.md · execution/dependency_graph.md
updated: 2026-12-08
---

# Module Map & Owned Paths

Strict module boundaries prevent merge conflicts and keep HelpDesk cleanly decoupled from SRS generation.

| Module | Purpose | Owned Paths | Allowed Dependencies |
|---|---|---|---|
| **HelpDesk Types** | Shared TypeScript interfaces & enums | `types/helpdesk.ts` | None |
| **HelpDesk Domain Engines** | Pure TS SLA, Assignment, and KB Search logic | `services/helpdesk/slaCalculator.ts`, `services/helpdesk/assignmentEngine.ts`, `services/helpdesk/kbSearch.ts` | `types/helpdesk.ts` |
| **HelpDesk Store & API** | Dual-sync `/api/helpdesk/*` + `localStorage` store & seed data | `services/helpdesk/helpdeskApi.ts`, `services/helpdesk/helpdeskStore.ts`, `services/helpdesk/helpdeskSeed.ts` | `types/helpdesk.ts`, `services/helpdesk/*`, `services/authService.ts` |
| **HelpDesk UI — Core & Portal** | Shell, Customer Portal, Ticket Detail, Composer | `components/helpdesk/HelpDeskShell.tsx`, `components/helpdesk/CustomerPortal.tsx`, `components/helpdesk/TicketDetailView.tsx`, `components/helpdesk/NewTicketModal.tsx` | `types/helpdesk.ts`, `services/helpdesk/*`, `lucide-react`, `react-markdown` |
| **HelpDesk UI — Agent Desk** | Agent Queue (List/Kanban), Bulk Actions, Saved Replies, Views | `components/helpdesk/AgentDeskView.tsx`, `components/helpdesk/SavedRepliesModal.tsx`, `components/helpdesk/NotificationsBell.tsx` | `types/helpdesk.ts`, `services/helpdesk/*` |
| **HelpDesk UI — Knowledge Base** | KB Home, Category/Article Viewer, KB Editor | `components/helpdesk/KnowledgeBaseView.tsx`, `components/helpdesk/ArticleEditorModal.tsx` | `types/helpdesk.ts`, `services/helpdesk/*` |
| **HelpDesk UI — Admin & Analytics** | SLA/Team/Assignment/Template/Webhook Settings, Analytics, Call Logs | `components/helpdesk/HelpDeskAdminSettings.tsx`, `components/helpdesk/HelpDeskAnalyticsView.tsx`, `components/helpdesk/CallLogsView.tsx`, `components/helpdesk/CustomerOrgsView.tsx` | `types/helpdesk.ts`, `services/helpdesk/*` |
| **App Shell Integration** | Wire `AppState.HELPDESK` into navigation | `types.ts`, `App.tsx`, `components/Header.tsx` | `components/helpdesk/HelpDeskShell.tsx` |
| **Backend Schema & PHP API** | MySQL DDL & PHP `/api/helpdesk/*` reference endpoints | `api/helpdesk/schema.sql`, `api/helpdesk/index.php` | MySQL 8 / PHP 8 |
| **Tests** | Unit & smoke tests for HelpDesk | `scripts/test-helpdesk.mjs` | `services/helpdesk/*` |
