---
role: requirements-traceability-matrix
format: generated view — regenerate; do not hand-edit rows
read: when assessing the impact of a change, checking coverage, or preparing a release
owner: AI regenerates (planner or verifier)
updated: YYYY-MM-DD
---

# Traceability matrix

> AI instruction: This is a **derived view** of the links already written in the specs. It exists so impact analysis and coverage checks are lookups, not guesses. Regenerate it at: end of P6, each milestone exit, each change request, and release. If a link is missing from the source files, fix the source file, not this view.

**Chain:** Objective → Capability → Story / Requirement → Slice → Task → Test → Evidence.

---

## How to regenerate

1. Objectives and capabilities from `domain/capabilities.md`.
2. Stories and acceptance criteria from `domain/user_stories.md`; NFRs from `domain/nfr.md`; rules from `domain/domain_rules.md`.
3. Slices from `execution/milestones.md`; tasks from `execution/tasks.md` (`Governs`, `Tests first`, `Verification target`).
4. Evidence from the existence of `state/completed/TASK-NNN.md` and the test names cited in it.

## Matrix

| Objective | Capability | Story / NFR / Rule | Slice | Tasks | Tests | Done (evidence)? |
|---|---|---|---|---|---|---|
| OBJ-001 | CAP-001 | US-001 | S-001 | TASK-004, TASK-005 | `tests/...` | ☐ |

## Standard queries (answer these from the matrix)

| Question | How |
|---|---|
| Which tasks implement requirement X? | Rows where the Story column is X |
| Which Must requirements have no task? | Stories with an empty Tasks cell |
| Which tasks have no governing requirement? | Tasks absent from every row — scope creep candidates |
| Which slices lack acceptance tests? | Rows with an empty Tests cell |
| What is affected if contract Y changes? | Contract's dependents via `_index.md` regeneration rules, then rows whose tasks cite Y in `Spec refs` |
| Which objectives are not yet satisfied? | Objectives with any row whose Done cell is empty |
