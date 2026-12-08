---
tier: 1
role: non-functional-requirements
depends-on: foundation/brief.md · domain/capabilities.md
feeds-into: architecture/system_design.md · implementation/testing_strategy.md
updated: 2026-12-08
---

# Non-Functional Requirements (NFRs)

## 1. Performance

- **NFR-001 (UI Responsiveness):** Ticket list filtering, tab switching, and KB search over 500 local/cached records MUST complete in **≤ 100 ms** on the client.
- **NFR-002 (API Latency Target):** `/api/helpdesk/*` PHP/MySQL read endpoints MUST respond in **≤ 400 ms** p95 under normal load (≤ 50 concurrent users).
- **NFR-003 (Bundle Size):** Adding the HelpDesk module MUST NOT increase the production gzipped JS bundle by more than **80 KB** (no heavy chart/editor libraries; reuse `lucide-react` and `react-markdown`).

## 2. Reliability & Offline Fallback

- **NFR-004 (Graceful Offline Fallback):** When `/api/helpdesk/*` is unreachable (e.g., local Vite dev without PHP), all HelpDesk stores MUST seamlessly fall back to `localStorage` without uncaught exceptions, mirroring `apiService.ts`.
- **NFR-005 (Deterministic SLA Math):** `slaCalculator.ts` MUST be a pure, side-effect-free TypeScript module with **100% pass rate** on unit tests covering working hours, breaks, holidays, and hold pauses.

## 3. Security & Privacy

- **NFR-006 (Zero Cross-Tenant / Internal Note Leakage):** 0% of `client` API responses or UI state selectors may expose `isInternal = true` comments, `Private` KB articles, or other tenants' tickets.
- **NFR-007 (XSS Prevention):** Ticket descriptions, comments, and KB article markdown MUST be rendered safely via `react-markdown` (no raw `dangerouslySetInnerHTML` on untrusted user input).

## 4. Accessibility & UX

- **NFR-008 (Design System Consistency):** All HelpDesk views MUST use `srs_genie` tokens (`bg-ink`, `bg-surface`, `bg-box`, `border-line`, `text-accent`, `font-display`) and support keyboard navigation + ARIA labels on interactive controls.
- **NFR-009 (Responsive Layout):** Customer Portal, Agent Desk, and Knowledge Base MUST be usable on desktop (`≥ 1280px`) and mobile (`≥ 375px`) viewports without horizontal overflow.
