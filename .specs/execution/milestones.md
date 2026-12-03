---
tier: 5
role: milestones-and-vertical-slices
depends-on: domain/capabilities.md · foundation/risks.md · execution/spikes.md
feeds-into: execution/tasks.md · execution/dependency_graph.md · execution/sprint_plan.md · operations/release_plan.md
owner: AI-generated in P6 (planner) · human-approved at Gate G3
sync-rule: If a slice or exit criterion changes, regenerate the affected tasks and dependency graph.
updated: YYYY-MM-DD
---

# Milestones & vertical slices

> AI instruction: The planning hierarchy is **Project → Milestone → Slice → Task**. A **slice** is a user-visible capability delivered across data, API, UI and tests; it is demoable and shippable on its own. Plan with **rolling-wave detail**: Milestone 1 is fully tasked, Milestone 2 stays at slice level, later milestones stay at capability level and are detailed when the previous milestone nears completion. Order slices by value and risk (riskiest and most valuable first). Every slice ends with an **integration task** and a **demo task**.

---

## Milestone overview

| Milestone | Goal | Exit criteria | Detail level | Target range | Status |
|---|---|---|---|---|---|
| **M0 Walking skeleton** | Thinnest end-to-end path through every layer, with CI and a deployable environment | CI green from a clean checkout; one real request travels UI → API → database and back; health check; one e2e test | Full tasks | | planned |
| **M1** | First usable slice(s) of the MVP | A real user could try it; slice demos pass on `main` | Full tasks | | planned |
| **M2** | | | Slice level | | planned |
| **M3+** | | | Capability level | | planned |

Target ranges are ranges with a confidence (for example, "3–5 weeks, 60%"), never single dates.

## M0 — Walking skeleton (required in every profile)

The skeleton proves the architecture with running code before volume work. It must contain:
1. Repository layout, build, lint, format and type checks (commands recorded in `implementation/infrastructure.md` → Project commands).
2. CI on every commit: build, tests, static analysis, dependency and secret scanning.
3. One deployed (or reproducibly local) environment reachable by one command.
4. Test harness with unit, integration and one end-to-end test.
5. Structured logging and a health endpoint.
6. One trivial vertical path UI → API → database → back, covered by the e2e test.

## Slice format

```
### S-NNN: [User-visible outcome, one sentence]
Milestone: M1      Capability: CAP-NNN      Stories: US-NNN, US-NNN
Acceptance tests: [paths or names — derived from the stories' acceptance criteria]
Demo: [script path or numbered steps a verifier can run against integrated main]
Depends on slices: S-NNN
Tasks: TASK-NNN … (see execution/tasks.md)
Risk level: low | medium | high      Spikes: SPK-NNN
```

## Slices

<!-- S-000 is the walking skeleton. -->

### S-000: A request travels from the UI through the API to the database and back
Milestone: M0      Capability: —      Stories: —
Acceptance tests: `e2e/smoke`
Demo: `scripts/demo_s000.sh` (or numbered steps) — start environment, open the app, see data from the database
Depends on slices: —
Tasks: see `execution/tasks.md` (S-000)
Risk level: medium      Spikes: —

<!-- Add S-001 … -->

## Milestone exit review

At each milestone's end the verifier runs the milestone checklist (all slice demos on integrated `main`, NFR spot checks, security scan), records `state/completed/MILESTONE-Mn.md`, and the planner runs a retrospective (`state/learning_log.md`) before detailing the next milestone.
