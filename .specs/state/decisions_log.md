---
role: architecture-decision-records
format: append-only — never edit past entries
read: scan at session start · read fully before making architectural decisions
owner: AI appends · human reviews
---

# Architecture Decisions Log (ADR)

> AI instruction: Before making any architectural decision, scan this log.
> If a relevant past decision exists, follow it — do not relitigate it.
> If you make a new decision during a session, append it here immediately.
> Every ADR must declare session/agent attribution (`Decided by` and `Proposed in`).
> Never edit or delete past entries. Mark superseded decisions as [SUPERSEDED by ADR-NNN].

---

## ADR Format

```markdown
## ADR-NNN: [Decision title]
Date: YYYY-MM-DD
Status: accepted | superseded by ADR-NNN | deprecated
Decided by: [Human | Session ID]
Proposed in: [MSG-NNN / session_id / issue]
Reviewers: [List of reviewing agents or human]
Context: [What situation forced this decision? 2–3 sentences.]
Options considered:
  A. [Option] — [tradeoff]
  B. [Option] — [tradeoff]
  C. [Option] — [tradeoff]
Decision: [Which option, and the one-sentence reason.]
Consequences: [What does this decision make easier? What does it make harder?]
Reversibility: reversible | costly-to-reverse | irreversible   (irreversible/costly decisions need human approval at G2)
Requirements/NFRs driving it: [US-NNN · NFR-NNN]
Affects: [Which spec files reflect this decision]
Revisit if: [Trigger that would reopen it, e.g. a spike result]
```

---

## Gate Decisions & ADRs

## G1-DECISION: Approve HelpDesk Module Scope (Phased R1–R4)
Date: 2026-12-08
Status: accepted
Decided by: Human (Product Owner)
Proposed in: Gate G1
Decision: Approved phased scope — R1 (Customer Portal, Agent Desk, /api/helpdesk/* + localStorage), R2 (Teams, Assignment Rules, SLA Working Hours, Saved Replies, Views, Notifications), R3 (Knowledge Base & Smart Search), R4 (Analytics, Customer Orgs, Templates, Email/Call-Log Webhook Adapters), with non-goals (no AGPL-3.0 code copying, no Python/Frappe server, no embedded IMAP/SIP daemon).

---

## G3-DECISION: Approve HelpDesk Planning Baseline (v1)
Date: 2026-12-08
Status: accepted
Decided by: Human (Product Owner)
Proposed in: Gate G3
Decision: Approved M0–M4 milestones, M0–M1 task contracts (TASK-001..TASK-007), and transition to Build Mode (`baseline/v1`).

---

## G2-DECISION: Approve HelpDesk Architecture
Date: 2026-12-08
Status: accepted
Decided by: Human (Product Owner)
Proposed in: Gate G2
Decision: Approved ADR-002 (Native React/TS module + `/api/helpdesk/*` PHP/MySQL + `localStorage` fallback), ADR-003 (Pure TS SLA/Assignment/KB engines), `hd_*` MySQL schema, tenant isolation, and RBAC security posture.

---

## ADR-002: Native Modular React/TS + /api/helpdesk/* PHP/MySQL Bridge with localStorage Fallback
Date: 2026-12-08
Status: accepted
Decided by: Architect (pending Gate G2 human approval)
Proposed in: P4 Architecture
Context: `srs_genie` is a React 19 + TypeScript + Vite SaaS app backed by Serverbyt PHP/MySQL (`/api/*`) with `localStorage` offline fallback (`apiService.ts`), whereas `D:\repos\Frappe\helpdesk` is AGPL-3.0 Python/MariaDB/Vue.
Options considered:
  A. Native modular React/TS (`components/helpdesk/`, `services/helpdesk/`) + `/api/helpdesk/*` PHP/MySQL + `localStorage` fallback.
  B. Sidecar Frappe Helpdesk server embedded via iframe/SSO.
  C. Separate Node.js/PostgreSQL microservice.
Decision: Option A — clean-room native React/TS module matching `srs_genie`'s existing stack, auth, design system, and hosting.
Consequences: Zero new runtime dependencies, no AGPL-3.0 contamination, works offline in local dev; requires implementing SLA/assignment/KB logic in TS & PHP.
Reversibility: costly-to-reverse
Requirements/NFRs driving it: OBJ-001..OBJ-004 · NFR-003 · NFR-004 · RSK-001
Affects: system_design.md, module_map.md, api_contracts.md, database_schema.md

## ADR-003: Pure TypeScript Domain Engines (SLA, Assignment, KB Search)
Date: 2026-12-08
Status: accepted
Decided by: Architect (pending Gate G2 human approval)
Proposed in: P4 Architecture
Context: SLA working-hours/breaks/holidays, assignment rules, and KB synonym/stopword search must work identically in both online `/api/helpdesk/*` mode and offline `localStorage` mode, and be unit-testable without a database.
Options considered:
  A. Pure TypeScript engines (`slaCalculator.ts`, `assignmentEngine.ts`, `kbSearch.ts`) executed client-side and mirrored in PHP where needed.
  B. Server-only PHP calculation (breaks offline/local dev mode).
Decision: Option A — pure TS domain engines ensure deterministic behavior and 100% unit testability in `npm test`.
Consequences: Both local and API-backed flows compute identical SLA due dates and search rankings.
Reversibility: reversible
Requirements/NFRs driving it: NFR-004 · NFR-005 · RSK-004
Affects: module_map.md, testing_strategy.md

---

## ADR-001: Modular Monolith over Microservices for v1
**Date:** YYYY-MM-DD  
**Status:** accepted  
**Decided by:** Human Architect  
**Proposed in:** Project Scaffolding  
**Reviewers:** Human Team  

**Context:** Team is small (1–3 engineers or parallel AI sessions). Splitting into distributed microservices would add deployment, network, and operational complexity before domain boundaries stabilize.

**Options considered:**
- A. Microservices — independent deployment, but high operational overhead and network latency.
- B. Modular monolith — single deployable artifact, strict module boundaries enforced by directory layout.
- C. Fully flat monolith — simple to start, but difficult to refactor or untangle later.

**Decision:** Option B (Modular Monolith). Clean module boundaries enforced via folder structure (`src/modules/[resource]`) make future service splits tractable while keeping CI/CD, local testing, and Docker setup simple.

**Consequences:** Simplifies CI/CD and local development. Agents must strictly enforce module boundaries — no cross-module imports except through defined public interfaces and shared types.

**Reversibility:** costly-to-reverse (splitting later is possible but expensive)  
**Requirements/NFRs driving it:** small team; simple operations  
**Revisit if:** a module needs independent scaling or deploy cadence  
**Affects:** `architecture/system_design.md` · `implementation/backend_guide.md`

---

## ADR-002: Git-native multi-agent coordination (System 2 architecture)
**Date:** 2026-11-23  
**Status:** accepted (revised in v2.0.0 — claims, done-marker and merge authority redefined; see `.specs/CHANGELOG.md`)  
**Decided by:** Human Project Owner  
**Proposed in:** Specification re-engineering initiative  

**Context:** Coordination among independent AI coding tools (Codex, Claude Code, Cursor, Windsurf, Copilot, Gemini CLI) without a proprietary central orchestrator. v1 used shared markdown files for claims and status, which cannot be atomic and collides on merge.

**Options considered:**
- A. Shared markdown files for status — simple, but non-atomic claims and constant merge conflicts.
- B. Central orchestration server — strong guarantees, but new infrastructure and vendor coupling.
- C. Git as the coordination substrate — worktree isolation, claim branches (`claim/TASK-NNN`, atomic via push), completion files, per-session append-only streams, integrator-only merges.

**Decision:** Option C. `AGENTS.md` is the universal entry point; the only shared mutable truth is git refs and files owned by exactly one writer.

**Reversibility:** reversible.  
**Consequences:** Vendor-neutral parallel work; no central service. Requires discipline (one writer per file) and the optional `specs.sh` helper to be convenient. Board views are derived and may lag a push.  
**Affects:** `AGENTS.md` · `.specs/coordination/**` · `.specs/agents/**` · `.specs/execution/tasks.md` · `.specs/state/**`

---

## ADR-003: Two-mode spec system with an embedded planning pipeline
**Date:** YYYY-MM-DD  
**Status:** accepted  
**Decided by:** Human Project Owner  
**Proposed in:** v2.0.0 upgrade  

**Context:** v1 covered execution well but left planning (discovery, architecture options, risks, validation) to the human.
**Options considered:**
- A. Keep specs execution-only — human plans everything.
- B. Add a planning pipeline (P0–P7) with gates, profiles, validators and a critic, driven by the same files.

**Decision:** Option B. Plan mode creates the specs; Build mode executes tasks; Release mode verifies and hands off. Four human gates; profiles Light/Standard/Deep scale the ceremony.
**Reversibility:** reversible.  
**Consequences:** More files, scaled by profile. A goal statement can start the whole process.  
**Affects:** `.specs/agents/planning_pipeline.md` · `human_gates.md` · `plan_validation.md` · `foundation/component_catalog.md`

---

<!-- Append new ADRs below this line. Increment the number. -->
