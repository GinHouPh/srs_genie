---
tier: 0
role: risk-register
depends-on: foundation/brief.md · foundation/research.md
feeds-into: architecture/system_design.md · execution/spikes.md
updated: 2026-12-08
---

# Risk Register

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| **RSK-001** | **AGPL-3.0 License Contamination:** Copying code or assets from `D:\repos\Frappe\helpdesk` would subject `srs_genie` to AGPL-3.0 copyleft requirements. | Low | Critical | Use `D:\repos\Frappe\helpdesk` strictly as a behavioral/domain reference; write 100% original TypeScript/React/PHP/SQL code in `srs_genie`. | Architect / Reviewer |
| **RSK-002** | **Internal Note / Private KB Leakage:** A `client` user seeing agent-only `Internal Note` comments or `Private` KB articles due to missing client-side/API filtering. | Medium | High | Enforce role filtering in both backend API responses and frontend selectors; add dedicated negative RBAC tests. | Security / Backend |
| **RSK-003** | **Offline `localStorage` vs. MySQL `/api/helpdesk/*` Drift:** Concurrent edits or offline mode causing desync between `localStorage` cache and PHP/MySQL backend. | Medium | Medium | Mirror `apiService.ts` pattern: server-authoritative when `/api/helpdesk/*` is reachable, graceful `localStorage` fallback with clear sync/offline indicator. | Backend / Frontend |
| **RSK-004** | **SLA Working-Hours Calculation Bugs:** Incorrect due dates across weekends, breaks, holidays, timezones, and `Paused` hold intervals. | Medium | Medium | Isolate SLA math in a pure, deterministic `slaCalculator.ts` utility with comprehensive unit tests covering breaks, holidays, and pauses. | Domain / Testing |
| **RSK-005** | **Scope Creep from Full Frappe Feature Parity:** Implementing all 10 HelpDesk subsystems at once risks bloated PRs and unfinished slices. | High | Medium | Deliver in vertical, demoable Milestones (M1 Core Tickets & Portals → M2 SLA, Teams & Assignment → M3 Knowledge Base & Search → M4 Analytics, Templates, Email/Call-Log Hooks). | Orchestrator |
