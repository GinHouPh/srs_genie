---
role: project-state-and-handoff-ledger
read: start of EVERY session (immediately after _index.md)
write: only at phase changes, milestone changes, and by the integrator at merge time
owner: AI writes · human reviews
format: short, pruned, no per-session blocks
updated: 2026-12-08 23:05 UTC
---

# Current State

> AI instruction: Read this at the start of every session. It answers four questions: what phase is the project in, what is the active milestone, what is blocked, and what should happen next.
>
> **Do not write per-session progress here.** Session progress belongs in your own message stream and session file (`coordination/messages/`, `coordination/sessions/`). Editing one shared ledger from many agents causes merge conflicts. This file changes rarely.

---

## Quick Context

**Phase:** `building`  <!-- planning | building | releasing | maintaining -->
**Planning stage:** complete  <!-- P0..P7; only meaningful while Phase = planning -->
**Project profile:** `Standard`  <!-- Light | Standard | Deep, set in P0, see foundation/brief.md -->
**Autonomy level:** `A2`  <!-- A1 guided | A2 gated (default) | A3 autonomous; see agents/human_gates.md -->
**Active milestone:** `M1–M4 Complete (Core + Parity Implemented)`  <!-- see execution/milestones.md -->
**Baseline:** baseline/v1  <!-- latest git tag baseline/vN, set at Gate G3 -->
**Trunk status:** `main` passing all lint and test gates
**Next recommended action:** Run `npm run dev` to test HelpDesk interactively in the browser (Support / HelpDesk nav button), or deploy `api/helpdesk/schema.sql` & `api/helpdesk/index.php` to Serverbyt.

---

## Open Gates & Pending Decisions

<!-- One line per item. Remove when decided. Format: G# | question | recommended default | asked at -->
*(none)*

---

## Persistent State

### What's working (confirmed)
- Native React/TypeScript HelpDesk Module (`components/helpdesk/*`, `services/helpdesk/*`, `types/helpdesk.ts`, `api/helpdesk/*`) compiled via `npm run build` (`tsc && vite build`) and verified with `node scripts/test-helpdesk.mjs` (19/19 passed).

### What's broken or incomplete
- Source code not started. See `state/known_issues.md`.

### Active constraints
- Git worktree isolation is mandatory for parallel sessions.
- Zero out-of-scope modifications during task execution.
- Contracts change only through `state/change_requests.md`.

---

## Session Start Checklist

- [ ] Read `AGENTS.md` and `_index.md`.
- [ ] Read this file; note the Phase and which mode you are in.
- [ ] **Plan mode:** follow `agents/planning_pipeline.md` from the current planning stage.
- [ ] **Build mode:** run `agents/onboarding.md` (worktree, session file, message stream), then claim a task with `specs.sh next` / `specs.sh claim`.
- [ ] Implement only within the task's `INCLUDED` scope; verify; write the evidence file; open the PR.
