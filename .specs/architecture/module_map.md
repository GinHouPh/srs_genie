---
tier: 2
role: module-boundaries-and-path-ownership
depends-on: architecture/system_design.md · domain/capabilities.md
feeds-into: execution/tasks.md (Scope boundary) · execution/dependency_graph.md · implementation/backend_guide.md · implementation/frontend_guide.md
owner: AI-generated in P4 · human-approved at Gate G2
sync-rule: If a module or path changes, regenerate the Scope boundary of every task that touches it and re-run `specs.sh check`.
updated: YYYY-MM-DD
---

# Module map & path ownership

> AI instruction: This file is the source for task **scope boundaries**. Every source path belongs to exactly one module. A task's `INCLUDED` paths must come from the paths below. Modules may depend only on the modules listed in `May depend on`; a dependency that is not listed is a defect. In multi-agent work, this map is what makes parallel tasks safe: two tasks that own different modules cannot conflict.

---

## Modules

| Module | Responsibility | Owned paths | May depend on | Exposes |
|---|---|---|---|---|
| `core` | Config, logging, errors, shared utilities | `src/core/**` | — | utilities, types |
| `[module-a]` | | `src/modules/[module-a]/**`, `tests/[module-a]/**` | `core` | API routes `/…` |

## Shared and restricted paths

Paths that no ordinary task may edit. Changes go through a change request and a dedicated task.

| Path | Why restricted | Who may change it |
|---|---|---|
| `contracts/**` (specs) | Contracts | Architect via change request |
| Lockfiles, CI config, infrastructure | Affect every task | Task with `Required capabilities: infrastructure` |
| Database migrations | Ordered, shared state | Task explicitly scoped to migrations |

## Dependency rules

1. Dependencies point inward: UI → API → services → repositories → database. No back-references.
2. A module never imports another module's internals; only its exposed interface.
3. Cross-module data access goes through the owning module.
4. Circular dependencies between modules are forbidden.

## Architecture fitness checks (automated where possible)

| Rule | Check | Where it runs |
|---|---|---|
| No forbidden imports between modules | Static check from the project's tooling | CI |
| No path owned by two modules | `specs.sh check` | CI |
| Coverage per module not below target | Test command | CI |

## Reuse

Shared components and libraries are listed here so builders reuse them instead of duplicating:

| Name | Path | Purpose |
|---|---|---|
| | | |
