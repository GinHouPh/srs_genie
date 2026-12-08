---
tier: 2
role: architecture-overview
depends-on: foundation/brief.md · domain/nfr.md · domain/capabilities.md
feeds-into: architecture/module_map.md · contracts/api_contracts.md · contracts/database_schema.md
updated: 2026-12-08
---

# System Design — SRS Genie HelpDesk Module

## 1. Architectural Style & Options Considered

We evaluated three architectural options for adding full Frappe Helpdesk capabilities to `srs_genie`:

| Option | Description | Pros | Cons | Verdict |
|---|---|---|---|---|
| **A. Native Modular React/TS + PHP/MySQL Bridge** | Build HelpDesk as a self-contained module (`components/helpdesk/`, `services/helpdesk/`) inside `srs_genie` using existing React 19, `agape-design-system.css`, and `/api/helpdesk/*` PHP/MySQL with `localStorage` fallback. | Zero extra runtime; consistent UX & auth (`authService`); clean-room MIT/proprietary code; works offline in dev. | Requires implementing SLA/assignment/KB logic in TS & PHP. | **Chosen (ADR-002)** |
| **B. Sidecar Frappe Helpdesk (Python/MariaDB/Vue)** | Host Frappe Helpdesk separately and embed via iframe/SSO. | Instant Frappe features. | AGPL-3.0 licensing risk; separate Python/Redis/MariaDB stack; disjointed UI. | Rejected |
| **C. Separate Node/Postgres Microservice** | New backend service just for HelpDesk. | Modern TS backend. | Violates Serverbyt PHP/MySQL hosting (`apiService.ts`); adds deployment complexity. | Rejected |

## 2. System Context & Component Diagram

```mermaid
flowchart LR
  Client["Client User (role: client)"] --> Header["Header.tsx / App.tsx (AppState.HELPDESK)"]
  Agent["Staff / Admin (role: staff | admin)"] --> Header
  Header --> HDModule["HelpDeskShell (Portal | Desk | KB | Analytics | Settings)"]
  HDModule --> DomainEngines["Pure TS Engines: slaCalculator.ts · assignmentEngine.ts · kbSearch.ts"]
  HDModule --> Store["helpdeskStore.ts (State + Optimistic Cache)"]
  Store -->|"Primary (when /api/helpdesk/* available)"| ApiBridge["helpdeskApi.ts -> /api/helpdesk/* (PHP + MySQL)"]
  Store -->|"Fallback (offline / local Vite dev)"| LocalStorage["localStorage (srs_hd_*)"]
  EmailSys["External Email / Telephony"] -->|"Webhook + Secret"| ApiBridge
```

## 3. Cross-Cutting Concerns

- **Dual-Sync Persistence:** `helpdeskStore.ts` mirrors `srs_genie`'s `apiService.ts` pattern: every read/write attempts `/api/helpdesk/*` first; if `/api/helpdesk/*` is unreachable (network error or 404 in local dev), it reads/writes `localStorage` (`srs_hd_*` keys) seamlessly and surfaces a subtle `"Local Mode"` indicator in the Desk header.
- **Navigation Integration:** Add `AppState.HELPDESK` (and `AppState.HELPDESK_KB` / sub-tabs) to `types.ts`, `App.tsx`, and `Header.tsx`:
  - `client` users see **Support** (Customer Ticket Portal + Knowledge Base).
  - `staff` / `admin` users see **HelpDesk** (Agent Desk, Knowledge Base, Analytics, Call Logs, and Admin Settings).
- **Deterministic Business Logic:** `slaCalculator.ts`, `assignmentEngine.ts`, and `kbSearch.ts` are pure, framework-free TypeScript modules so they can be unit-tested directly with `node` / `npm test` without DOM or DB dependencies.
- **Markdown & XSS Safety:** All ticket descriptions, comments, and KB articles render via `react-markdown` + `remark-gfm` (no `dangerouslySetInnerHTML`).
