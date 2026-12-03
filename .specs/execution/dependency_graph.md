---
tier: 5
role: task-ordering-lanes-and-critical-path
depends-on: execution/tasks.md · execution/milestones.md · architecture/module_map.md
feeds-into: execution/sprint_plan.md
owner: AI-generated · regenerate when tasks.md changes
updated: YYYY-MM-DD
---

# Dependency graph

> AI instruction: This file shows ordering; it does **not** show live status. To find unblocked work, run `bash .specs/tools/specs.sh next` (or derive from git: a task is ready when every dependency has `state/completed/TASK-NNN.md` and no `claim/TASK-NNN` branch exists). Regenerate this file when `tasks.md` changes. Check for cycles — `specs.sh check` does.

---

## Dependency tree (by slice)

```
S-000 Walking skeleton
TASK-001 (repo skeleton)
├── TASK-002 (CI)
└── TASK-003 (skeleton path)
    └── S-001
        TASK-004 (freeze contract)
        ├── TASK-005 (backend)  ──┐
        └── TASK-006 (frontend) ──┴── TASK-007 (integrate + e2e)
```

## Lanes (parallel work by owner module)

Tasks in different lanes with disjoint `Scope boundary` sets may run at the same time.

| Lane | Owner module | Tasks | Can start after |
|---|---|---|---|
| platform | build, CI | TASK-001, 002, 003 | — |
| contracts | contract files | TASK-004 | TASK-003 |
| backend | backend module | TASK-005 | TASK-004 |
| frontend | UI module | TASK-006 | TASK-004 |
| integration | e2e | TASK-007 | TASK-005, TASK-006 |

## Parallel groups

| Group | Tasks | Unblocked after |
|---|---|---|
| A | TASK-002, TASK-003 | TASK-001 |
| B | TASK-005, TASK-006 | TASK-004 |

## Shared-file hotspots

List files several tasks might touch (for example a router file, a dependency manifest). Assign each to one task, or make the integrator responsible, so parallel tasks never collide.

| File | Single owner task |
|---|---|
| | |

## Critical path

The longest chain; delays here delay the release. Re-calculate after each milestone using actual durations from `state/learning_log.md`.

```
TASK-001 → TASK-003 → TASK-004 → TASK-005 → TASK-007
    S          M          S          M          S
Total: ≈ [X] hours active on the critical path (range, confidence)
```
