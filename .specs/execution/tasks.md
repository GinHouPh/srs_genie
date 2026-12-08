---
tier: 5
role: task-contracts
depends-on: execution/milestones.md · architecture/module_map.md · contracts/api_contracts.md · contracts/database_schema.md · contracts/ui_contracts.md
feeds-into: coordination/task_board.md · state/traceability.md
updated: 2026-12-08
---

# Task Contracts

> Rolling-wave plan: **M0 & M1** are fully detailed into atomic task contracts (`TASK-001`–`TASK-007`). **M2–M4** are defined at slice level and detailed when M1 nears completion.

---

## M0 & M1 Task Contracts (Detailed)

### TASK-001: HelpDesk Domain Types & Default Seed Data
- **Milestone / Slice:** M0 / `SL-001`
- **Governed requirements:** `CAP-001`, `CAP-002`, `CAP-003`, `DR-005`
- **Spec refs:** `architecture/data_model.md`, `domain/domain_rules.md`
- **INCLUDED:** `types/helpdesk.ts`, `services/helpdesk/helpdeskSeed.ts`
- **Depends on:** —
- **Tests first:** Type-check `types/helpdesk.ts` with `npx tsc --noEmit`; verify seed data includes default statuses (`Open`, `In Progress`, `Waiting on Customer`, `On Hold`, `Resolved`, `Closed`), priorities (`Low`, `Medium`, `High`, `Urgent`), `General` KB category, and sample SLA policy.
- **Done criteria:** All HelpDesk interfaces (`HelpDeskTicket`, `TicketComment`, `TicketActivity`, `SLAPolicy`, `KBCategory`, `KBArticle`, `SupportTeam`, `AssignmentRule`, `SavedReply`, `CustomView`, `CallLog`, etc.) exported cleanly; `npx tsc --noEmit` passes.
- **Verification target:** `npx tsc --noEmit`
- **Execution mode:** Single agent · **Budget / Estimate:** XS (1–2h, high confidence)

### TASK-002: Dual-Sync HelpDesk Store & `/api/helpdesk/*` Client Bridge
- **Milestone / Slice:** M0 / `SL-001`
- **Governed requirements:** `US-009`, `DR-001`–`DR-004`, `NFR-004`, `NFR-006`
- **Spec refs:** `contracts/api_contracts.md`, `architecture/security_model.md`, `services/apiService.ts`
- **INCLUDED:** `services/helpdesk/helpdeskApi.ts`, `services/helpdesk/helpdeskStore.ts`
- **Depends on:** `TASK-001`
- **Tests first:** Unit test `helpdeskStore` offline `localStorage` fallback, tenant isolation for `client` role, stripping `isInternal` comments for `client`, and immutable `TicketActivity` logging on status/priority/assignee changes.
- **Done criteria:** CRUD for tickets, comments, reactions, merge/link, and activity timeline works via `/api/helpdesk/*` with automatic `localStorage` (`srs_hd_*`) fallback and zero uncaught errors when API is offline.
- **Verification target:** `npx tsc --noEmit` and `node scripts/test-helpdesk.mjs`
- **Execution mode:** Single agent · **Budget / Estimate:** M (4–6h, high confidence)

### TASK-003: MySQL `hd_*` Schema & PHP `/api/helpdesk/*` Reference Endpoints
- **Milestone / Slice:** M0 / `SL-001`
- **Governed requirements:** `US-009`, `DR-001`, `DR-002`
- **Spec refs:** `contracts/database_schema.md`, `contracts/api_contracts.md`, `architecture/security_model.md`
- **INCLUDED:** `api/helpdesk/schema.sql`, `api/helpdesk/index.php`
- **Depends on:** `TASK-001`
- **Tests first:** Validate SQL DDL syntax and verify PHP router handles all contracted `/api/helpdesk/*` routes, enforces `client` tenant scoping, strips `isInternal` notes and `Private` KB articles for `client`, and validates `X-HelpDesk-Secret` on webhooks.
- **Done criteria:** Complete `api/helpdesk/schema.sql` and `api/helpdesk/index.php` matching `contracts/database_schema.md` and `contracts/api_contracts.md`.
- **Verification target:** `npm run build`
- **Execution mode:** Single agent · **Budget / Estimate:** M (4–6h, medium confidence)

### TASK-004: AppState, Header Navigation & HelpDeskShell Skeleton
- **Milestone / Slice:** M0 / `SL-001`
- **Governed requirements:** `NFR-008`, `NFR-009`
- **Spec refs:** `contracts/ui_contracts.md`, `architecture/module_map.md`
- **INCLUDED:** `types.ts`, `App.tsx`, `components/Header.tsx`, `components/helpdesk/HelpDeskShell.tsx`, `components/helpdesk/TicketDetailView.tsx`
- **Depends on:** `TASK-002`
- **Tests first:** Verify `AppState.HELPDESK` renders `CustomerPortal` for `client` and `AgentDeskView` for `staff`/`admin`, and `Header.tsx` shows `Support` (`client`) or `HelpDesk` (`staff`/`admin`) without breaking existing routes.
- **Done criteria:** `HelpDeskShell` and `TicketDetailView` render cleanly in `srs_genie` dark design system (`bg-ink`, `bg-surface`, `text-accent`, `react-markdown`), with role-gated tabs.
- **Verification target:** `npm run build`
- **Execution mode:** Single agent · **Budget / Estimate:** S (2–4h, high confidence)

### TASK-005: Customer Ticket Portal (`US-001`–`US-004`)
- **Milestone / Slice:** M1 / `SL-002`
- **Governed requirements:** `US-001`, `US-002`, `US-003`, `US-004`, `DR-001`–`DR-003`
- **Spec refs:** `domain/user_stories.md`, `contracts/ui_contracts.md`
- **INCLUDED:** `components/helpdesk/CustomerPortal.tsx`, `components/helpdesk/NewTicketModal.tsx`
- **Depends on:** `TASK-004`
- **Tests first:** Verify ticket creation validation (empty subject/description blocked), tenant-scoped ticket list, public reply posting, CSAT 1–5 rating on resolved tickets, Reopen flow, and zero internal note visibility.
- **Done criteria:** All acceptance criteria for `US-001`–`US-004` pass; responsive on desktop & mobile.
- **Verification target:** `npm run build`
- **Execution mode:** Single agent · **Budget / Estimate:** M (3–5h, high confidence)

### TASK-006: Agent Desk & Triage (`US-005`–`US-008`)
- **Milestone / Slice:** M1 / `SL-003`
- **Governed requirements:** `US-005`, `US-006`, `US-007`, `US-008`, `DR-002`, `DR-004`, `DR-009`
- **Spec refs:** `domain/user_stories.md`, `contracts/ui_contracts.md`
- **INCLUDED:** `components/helpdesk/AgentDeskView.tsx`
- **Depends on:** `TASK-004`
- **Tests first:** Verify List & Kanban views, multi-filter bar, bulk status/priority/assignee actions, Public Reply vs. Internal Note toggle (confirming `firstRespondedOn` stamps only on first agent Public Reply), comment reactions, Activity Timeline, and Merge/Link duplicate tickets.
- **Done criteria:** All acceptance criteria for `US-005`–`US-008` pass; `client` role blocked from Agent Desk.
- **Verification target:** `npm run build`
- **Execution mode:** Single agent · **Budget / Estimate:** M (4–6h, high confidence)

### TASK-007: M0–M1 Integration & HelpDesk Smoke Test Suite
- **Milestone / Slice:** M1 / `SL-002`, `SL-003`
- **Governed requirements:** `OBJ-001`, `OBJ-002`, `NFR-004`, `NFR-006`
- **Spec refs:** `domain/user_stories.md`, `implementation/infrastructure.md`
- **INCLUDED:** `scripts/test-helpdesk.mjs`, `package.json` (add `test:helpdesk` script if desired)
- **Depends on:** `TASK-005`, `TASK-006`
- **Tests first:** Automated assertions covering `DR-001` (tenant isolation), `DR-002` (internal note stripping), `DR-004` (activity audit), `DR-009` (first response stamp), and `US-008` (merge validation).
- **Done criteria:** `npm run build`, `npm test`, and `node scripts/test-helpdesk.mjs` all pass with 0 errors.
- **Verification target:** `npm run build` && `node scripts/test-helpdesk.mjs`
- **Execution mode:** Single agent · **Budget / Estimate:** S (2h, high confidence)

---

## M2–M4 Slice Summary (Rolling-Wave — Detailed after M1)

- **M2 (`SL-004`–`SL-006`):** `slaCalculator.ts` (working hours, breaks, holidays, pause-on-hold, outside-hours banner), `assignmentEngine.ts` (Round-Robin & Load-Balance), `SavedRepliesModal.tsx`, Custom Views, `NotificationsBell.tsx`.
- **M3 (`SL-007`–`SL-008`):** `kbSearch.ts` (stopwords & synonyms), `KnowledgeBaseView.tsx`, `ArticleEditorModal.tsx` (`General`, 1-level subcategories, `Public`/`Customers`/`Private`, weights, pinning, archive/restore, feedback, ticket citation).
- **M4 (`SL-009`–`SL-011`):** `HelpDeskAnalyticsView.tsx` (KPIs + per-ticket SLA timeline), `CustomerOrgsView.tsx`, `HelpDeskAdminSettings.tsx` (templates, custom fields, SLA/team/rule/webhook config), `CallLogsView.tsx`, email & call-log webhook adapters.

**Active Effort Estimate (M0–M4 total):** ~35–50 active agent hours · **Elapsed Range:** 3–7 days (high confidence for M0–M1, medium for M2–M4).
