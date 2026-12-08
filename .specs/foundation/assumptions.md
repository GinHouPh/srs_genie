---
tier: 0
role: assumptions-register
depends-on: foundation/brief.md
feeds-into: foundation/risks.md · execution/spikes.md · domain/capabilities.md
owner: AI appends · human reviews
format: append-only — close or supersede entries, never delete them
updated: 2026-12-08
---

# Assumptions register

> AI instruction: An unanswered question never blocks the pipeline. Record it here as an assumption, act on it, and schedule a re-check. Build-mode agents also add entries (via PR) when a spec is ambiguous but not blocking. Review low-confidence entries at each gate; any assumption that would break the plan if wrong needs a spike or a human answer before G3.

---

## Format

```
## A-NNN: [Short statement of what we are assuming]
Status: open | confirmed | broken | superseded
Raised: YYYY-MM-DD · by [role/session] · in [phase P0..P7 or task]
Confidence: high | medium | low
Impact if wrong: [what breaks, and how costly]
Re-check: [phase, spike, or human question that will resolve it]
Source: [question asked, research finding, or spec reference]
Resolution: [if confirmed/broken/superseded: what we learned, and the date]
```

---

## Open assumptions

## A-004: Existing srs_genie roles (`client`, `staff`, `admin`) map to Customer and Support Agent/Admin
Status: open
Raised: 2026-12-08 · orchestrator · P0
Confidence: high
Impact if wrong: Requires new role types in `authService.ts` and `types.ts`.
Re-check: P3 security_model
Source: `types.ts` line 1 (`UserRole = 'admin' | 'staff' | 'client'`; `StaffRole` includes `'support_lead'`).

## A-005: Tenant isolation scopes tickets to `user.tenantId` (or `user.id` for solo clients), while staff/admin see all tenant tickets they manage
Status: open
Raised: 2026-12-08 · orchestrator · P0
Confidence: medium
Impact if wrong: Data visibility leaks or overly restrictive ticket views across team members.
Re-check: P3 security_model / Gate G1
Source: `App.tsx` line 77 (`cur.tenantId`).

---

## Closed assumptions

## A-001: Native React/TypeScript module inside srs_genie rather than deploying Frappe Helpdesk separately
Status: confirmed
Raised: 2026-12-08 · orchestrator · P0
Confidence: high
Impact if wrong: Completely different architecture (Python/Frappe/MariaDB/Vue deployment + iframe/SSO instead of native React components in `srs_genie`).
Re-check: P0 question 1
Source: User requested native React build.
Resolution: Confirmed by user on 2026-12-08 ("we build natively with react").

## A-002: Persistence uses srs_genie's existing `/api/*` MySQL/PHP bridge with localStorage fallback
Status: confirmed
Raised: 2026-12-08 · orchestrator · P0
Confidence: high
Impact if wrong: Backend endpoints and schema migrations would target a different server/DB instead of `apiService.ts` + localStorage fallback.
Re-check: P0 question 2
Source: User selected Option A.
Resolution: Confirmed by user on 2026-12-08 ("option a").

## A-003: MVP scope focuses on Ticket Portal, Agent Desk, Knowledge Base, Saved Replies, and SLA tracking (no IMAP email server or Twilio voice in v1)
Status: superseded
Raised: 2026-12-08 · orchestrator · P0
Confidence: medium
Impact if wrong: Adds significant backend infrastructure and ~2–3 extra milestones.
Re-check: P0 question 3
Source: User requested full Frappe Helpdesk feature parity.
Resolution: Superseded on 2026-12-08 ("i want all features related to helpdesk from frappe"). Full feature set is structured into phased Milestones M1–M4 in `domain/capabilities.md` (with Email/Call-log webhook adapters for browser/PHP compatibility).
