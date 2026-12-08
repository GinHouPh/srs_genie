---
tier: 0
role: source-of-truth
owner: human (AI drafts from the goal statement, human approves at Gate G1)
triggers-regen: all tiers below
updated: 2026-12-08
---

# Product brief

> AI instruction: This is the root source of truth. Do not infer requirements that are not stated here. Draft it from the human's goal statement in P0–P2, mark every inferred item `[ASSUMED]` and copy it to `foundation/assumptions.md`. Ask the human only for what cannot be inferred or what is expensive to get wrong (see `agents/human_gates.md`). Every downstream spec derives from this file.

---

## Project control (decided at P0)

| Setting | Value | Notes |
|---|---|---|
| **Profile** | Standard | Scope breadth (2) + Novelty (0) + Integrations (1) + Data sensitivity (1) + Scale (1) + Interface complexity (2) = 7 (Standard: 4–8) |
| **Autonomy level** | A2 | Gated: confirm at G1–G4 and always-ask items |
| **Mode now** | Plan | Extension of existing `srs_genie` codebase (`state/current_state.md`) |
| **Human attention budget** | 3–4 interactions before G3 | Questions batched (max 5 per batch) |
| **Cost / time budget** | `[ASSUMED]` Standard feature extension (~1–3 weeks elapsed) | Re-check at G1/G3 |
| **Change tolerance** | Auto-approve changes ≤ 1 task with no contract/scope effect | Used by `state/change_requests.md` |

---

## What it is

**Product name:** SRS Genie — HelpDesk Module

**Description:** An integrated customer and client support HelpDesk module inside `srs_genie`, modeled on the core workflows of Frappe Helpdesk (`D:\repos\Frappe\helpdesk`): dual Customer Portal and Agent/Staff Desk views, ticket lifecycle management, threaded replies & internal notes, SLA tracking, saved replies, team/agent assignment, and a self-service Knowledge Base.

**Goal statement (verbatim from the human):**
> HelpDesk Module:
>
> analyze the project D:\repos\Frappe\helpdesk
>
> lets add in this project for my client or customer support

## The problem it solves

`srs_genie` currently provides SRS generation, client billing, user profiles, and an admin console (`AdminConsole`), but lacks a dedicated support ticketing and self-service knowledge base system for clients/customers to report issues, track resolutions, and find help articles, or for staff/admins to triage, assign, and resolve support requests with SLA visibility.

## Business context

| Item | Answer |
|---|---|
| Business model / why it matters | SaaS client retention & support efficiency within `srs_genie` |
| Target market and size | `[ASSUMED]` Existing and new `srs_genie` clients (customers) and internal support staff/admins |
| Competitors or alternatives | Self-hosted Frappe Helpdesk (Python/Vue/AGPL-3.0), Zendesk, Freshdesk, Intercom |
| Build vs. buy conclusion | `[ASSUMED]` Build a native React 19 + TypeScript module inside `srs_genie` using Frappe Helpdesk as a domain/UX reference (avoiding AGPL-3.0 code copying and separate Python/MariaDB infrastructure) |

## Who uses it (stakeholders)

| Role | Core need | Decision power |
|---|---|---|
| **Client / Customer** (`user` role in `srs_genie`) | Submit support tickets, attach context, reply to agents, track status, browse Knowledge Base articles | End user |
| **Support Agent / Staff** (`staff` / `admin` role in `srs_genie`) | Triage, filter, assign, reply (public vs. internal note), use Saved Replies, manage KB articles, monitor SLAs | Operational user |
| **Admin / Owner** (`admin` role) | Configure SLAs, teams, ticket priorities/types/statuses, and monitor support analytics | Approves gates & settings |

## Objectives and success metrics

| ID | Objective | Metric | Target | How measured | Priority |
|---|---|---|---|---|---|
| OBJ-001 | Enable clients to submit and track support tickets inside `srs_genie` | End-to-end ticket creation & reply flow | 100% of core ticket states & replies persisted | Smoke/E2E tests & DB/store verification | Must |
| OBJ-002 | Equip staff/admins to triage, assign, and resolve tickets efficiently | Agent desk workflow coverage | Filter, assign, status/priority update, saved replies working | Integration & UI tests | Must |
| OBJ-003 | Provide self-service Knowledge Base to deflect common tickets | KB category/article browse & search | Public/Customer/Private access levels enforced | Access control & search tests | Should |
| OBJ-004 | Track SLA compliance (First Response & Resolution due times) | SLA calculation accuracy | Working hours & priority targets applied to tickets | Unit tests on SLA calculator | Should |

## Non-negotiable constraints

- [x] **No AGPL-3.0 contamination:** `D:\repos\Frappe\helpdesk` is licensed under AGPL-3.0; use it strictly as a domain/feature reference, not by copying code.
- [x] **Existing stack compatibility:** Must integrate into `srs_genie` (React 19, TypeScript, Vite, Tailwind/design tokens, `authService` roles/tenants, `apiService.ts` PHP/MySQL bridge with `localStorage` offline fallback).
- [ ] `[ASSUMED]` **No external Python/Frappe runtime required** for `srs_genie` deployment.

## Tech stack (fixed decisions only)

| Layer | Choice | Reason |
|---|---|---|
| Language(s) | TypeScript 5.8 (Frontend), PHP / SQL (`[ASSUMED]` for Serverbyt backend) | Existing `srs_genie` stack (`package.json`, `apiService.ts`) |
| Framework(s) | React 19 + Vite 6 | Existing `srs_genie` frontend |
| Database | MySQL (via `/api/*` PHP bridge) + `localStorage` fallback | Existing `srs_genie` persistence pattern (`apiService.ts`) |
| Frontend | React + `lucide-react` + `react-markdown` + `agape-design-system.css` / `design-tokens.json` | Existing `srs_genie` UI system |
| Auth | Existing `authService.ts` (`User` with `role: 'user' | 'staff' | 'admin'`, `tenantId`) | Existing `srs_genie` auth & RBAC |
| Hosting | Existing `srs_genie` hosting (Serverbyt / Vite static + `/api/*`) | Existing deployment (`deploy.sh`, `deploy-local.ps1`) |
| CI/CD | Existing `npm run build` (`tsc && vite build`), `npm test` | `package.json` |

## Out of scope (this release)

- `[ASSUMED]` Inbound/outbound IMAP/SMTP email piping server (Phase 2 / future integration)
- `[ASSUMED]` Live Twilio voice/call-logs integration (`call-logs` in Frappe Helpdesk)
- `[ASSUMED]` Real-time WebSocket push server (use polling/optimistic UI initially)

## Team and resources

| Item | Answer |
|---|---|
| Humans available and roles | Product owner / developer (approves gates G1–G4) |
| Agent sessions / models available | AI coding agent (Plan + Build mode) |
| Tools, accounts, access to be provided by humans | Local workspace `d:\PROJECTS\srs_genie`, reference repo `D:\repos\Frappe\helpdesk` |
