---
tier: 5
role: canonical-task-definitions
depends-on: execution/milestones.md · domain/user_stories.md · architecture/module_map.md · all Tier 4 guides
feeds-into: execution/dependency_graph.md · coordination/task_board.md (derived) · state/traceability.md
owner: AI-generated in P6 · human-approved at Gate G3
updated: YYYY-MM-DD
---

# Task definitions

> AI instruction: This file holds task **definitions only**. It never holds live status. Status is derived from git (see `coordination/protocol.md`):
> `done` = `state/completed/TASK-NNN.md` exists · `claimed` = branch `claim/TASK-NNN` exists · otherwise `todo` (or `blocked` if a dependency is not done).
> Never edit a definition after baseline except through `state/change_requests.md`. Never start a task whose dependencies are not `done`. Work only inside `Scope boundary`.

## Complexity
`XS` (< 1h) · `S` (1–3h) · `M` (3–6h) · `L` (6–12h) · `XL` must be decomposed. Estimates are active effort; record the ratio in `state/learning_log.md`.

## Planning rules
1. **Vertical slices.** Tasks belong to a slice (`milestones.md`); a slice ends with an integration task and a demo task.
2. **Parallel by design.** Agree the contract first (a contract task or a frozen contract file), then let producer and consumer tasks run in parallel against it. Avoid a serial chain of layers.
3. **One owner module per task** where possible (`architecture/module_map.md`); disjoint `Scope boundary` sets for tasks that may run concurrently.
4. **Small.** If a task needs more than M, or more than ~8 files, split it.
5. **Tests first.** Every task lists the tests to write before the implementation.
6. **Self-contained context.** `Context pack` lists exactly what the builder must read; the builder should not need anything else.
7. **Rolling wave.** Tasks exist in full detail only for the current milestone and the next.

---

## Task contract template

```markdown
### TASK-NNN: [Imperative title]
**Slice:** S-NNN              **Lane:** [module/owner]          **Complexity:** S
**Governs:** [US-NNN · DR-NNN · NFR-NNN]
**Objective:** [One sentence — the observable outcome.]
**Depends on:** [TASK-NNN, or —]
**Required capabilities:** [backend | frontend | database | testing | devops | security | docs]
**Execution mode:** [ai_executable | ai_assisted | human_required | external]
**Spec refs:** [Files and sections to read — contracts first]
**Context pack:** [Files/symbols to read, examples to copy the pattern from, relevant ADR IDs, gotchas]
**Scope boundary:**
  - INCLUDED: [Comma-separated repo-root-relative paths or globs, in backticks — e.g. `src/modules/x/**`. `specs.sh scope` enforces exactly these]
  - EXCLUDED: [Read-only — never modify; change by protocol only]
**Tests first:** [Test names/paths to write before implementing, derived from acceptance criteria incl. negative cases]
**Verification target:** [Exact commands from implementation/infrastructure.md → Project commands and pass criteria]
**Done when:** [Observable criteria; evidence file `state/completed/TASK-NNN.md`]
**Budget:** [time and/or token ceiling; stop and report at 80%]
**Review required:** yes | no          **Risk:** low | medium | high
**Notes:** [Gotchas, rollback, assumptions A-NNN]
```

Live fields (claimer, lease, status) are **not** in the task. They live in the claim branch and the session file.

---

## Sample tasks (replace in P6 — shown as vertical slices)

### Slice S-000 — Walking skeleton

### TASK-001: Create the repository skeleton with build, lint and test commands
**Slice:** S-000   **Lane:** platform   **Complexity:** S
**Governs:** Foundation
**Objective:** A clean checkout builds, lints and runs an empty test suite with the commands recorded in `implementation/infrastructure.md`.
**Depends on:** —
**Required capabilities:** devops
**Execution mode:** ai_executable
**Spec refs:** `implementation/coding_standards.md` · `implementation/infrastructure.md` · `architecture/module_map.md`
**Context pack:** Stack from ADRs in `state/decisions_log.md`; pin tool versions.
**Scope boundary:**
  - INCLUDED: `package.json`, `.gitignore`, `.editorconfig`, `src/**`, `tests/**`, `.specs/implementation/infrastructure.md` (Project commands table only)  <!-- replace with the real manifest/paths of the chosen stack -->
  - EXCLUDED: `.specs/**` other than the table above
**Tests first:** One placeholder test that runs and passes.
**Verification target:** The build, lint and test commands in the Project commands table all exit 0 from a clean checkout.
**Done when:** Commands documented and verified; evidence file written.
**Budget:** 1h
**Review required:** yes   **Risk:** low

### TASK-002: Add CI that runs build, lint, tests and scans on every push
**Slice:** S-000   **Lane:** platform   **Complexity:** S
**Governs:** Foundation · NFR (quality gates)
**Objective:** CI fails on any failing command or detected secret/vulnerability.
**Depends on:** TASK-001
**Required capabilities:** devops
**Execution mode:** ai_executable
**Spec refs:** `implementation/infrastructure.md` (CI/CD gates)
**Context pack:** Commands from the Project commands table only; do not hard-code commands in CI files that differ from it.
**Scope boundary:**
  - INCLUDED: `.github/workflows/**`  <!-- or the CI system's config path -->
  - EXCLUDED: source code, `.specs/**`
**Tests first:** Push a deliberately failing change on a throwaway branch and confirm CI fails.
**Verification target:** CI run green on `main`; red on the throwaway branch.
**Done when:** CI link in the evidence file.
**Budget:** 1h
**Review required:** yes   **Risk:** low

### TASK-003: Prove one request travels UI → API → database and back (skeleton path)
**Slice:** S-000   **Lane:** platform   **Complexity:** M
**Governs:** Architecture proof (ADRs)
**Objective:** A trivial read endpoint returns a row stored in the database and the UI displays it; covered by one end-to-end test.
**Depends on:** TASK-001
**Required capabilities:** backend, frontend, database
**Execution mode:** ai_executable
**Spec refs:** `architecture/system_design.md` · `contracts/api_contracts.md` · `contracts/database_schema.md`
**Context pack:** Use the simplest chosen components; no business logic.
**Scope boundary:**
  - INCLUDED: `src/health/**`, `migrations/**`, `src/pages/Health*`, `e2e/smoke/**`  <!-- replace with real paths -->
  - EXCLUDED: everything else
**Tests first:** `e2e/smoke` describing the path.
**Verification target:** Project commands: build, test, e2e all pass.
**Done when:** Demo steps for S-000 pass on integrated `main`.
**Budget:** 3h
**Review required:** yes   **Risk:** medium

### Slice S-001 — [First user-visible capability]

<!-- Contract first, then producer and consumer in parallel. -->

### TASK-004: Freeze the [resource] API and schema contract
**Slice:** S-001   **Lane:** contracts   **Complexity:** S
**Governs:** US-001 · DR-001
**Objective:** Endpoints and table definitions for [resource] exist in the contract files with examples and error cases, and are validated.
**Depends on:** TASK-003
**Required capabilities:** backend, database
**Execution mode:** ai_executable
**Spec refs:** `domain/user_stories.md` · `domain/domain_rules.md` · `architecture/data_model.md`
**Context pack:** Follow existing patterns in `contracts/api_contracts.md`.
**Scope boundary:**
  - INCLUDED: `.specs/contracts/api_contracts.md`, `.specs/contracts/database_schema.md` (the [resource] sections)
  - EXCLUDED: code
**Tests first:** Contract validation check (schema lint) passes.
**Verification target:** `specs.sh check` passes; contract reviewed by the architect.
**Done when:** Contract change recorded; `CONTRACT_CHANGE_APPLIED` sent.
**Budget:** 1.5h
**Review required:** yes   **Risk:** medium

### TASK-005: Implement the [resource] backend against the contract
**Slice:** S-001   **Lane:** backend   **Complexity:** M
**Governs:** US-001 · DR-001
**Objective:** Endpoints behave exactly as the contract, including validation and error cases.
**Depends on:** TASK-004
**Required capabilities:** backend, database
**Execution mode:** ai_executable
**Spec refs:** `contracts/api_contracts.md` · `contracts/database_schema.md` · `domain/domain_rules.md` · `implementation/backend_guide.md`
**Context pack:** Copy the structure of the skeleton endpoint from TASK-003.
**Scope boundary:**
  - INCLUDED: `src/modules/[resource]/**`, `migrations/[resource]*`, `tests/modules/[resource]/**`
  - EXCLUDED: other modules, frontend, `.specs/**`
**Tests first:** Contract tests for every endpoint and error code; unit tests for DR-001 including negative cases.
**Verification target:** Project commands: test (backend) passes, coverage per `implementation/testing_strategy.md`.
**Done when:** Evidence file lists tests and results.
**Budget:** 4h
**Review required:** yes   **Risk:** medium

### TASK-006: Implement the [resource] screens against the contract (parallel with TASK-005)
**Slice:** S-001   **Lane:** frontend   **Complexity:** M
**Governs:** US-001
**Objective:** UI matches `ui_contracts.md`, with loading, error and empty states, using a contract mock until the backend lands.
**Depends on:** TASK-004
**Required capabilities:** frontend
**Execution mode:** ai_executable
**Spec refs:** `contracts/ui_contracts.md` · `contracts/api_contracts.md` · `implementation/frontend_guide.md`
**Context pack:** Use the mock server or fixtures generated from the contract.
**Scope boundary:**
  - INCLUDED: `src/pages/[Resource]*`, `src/components/features/[resource]/**`, `tests/pages/[Resource]*`
  - EXCLUDED: backend, shared client core, `.specs/**`
**Tests first:** Component tests for each state; accessibility check per NFR.
**Verification target:** Project commands: test (frontend) passes.
**Done when:** Evidence file written.
**Budget:** 4h
**Review required:** yes   **Risk:** low

### TASK-007: Integrate [resource] slice and add end-to-end test
**Slice:** S-001   **Lane:** integration   **Complexity:** S
**Governs:** US-001
**Objective:** UI works against the real backend; the acceptance criteria of US-001 pass end to end.
**Depends on:** TASK-005, TASK-006
**Required capabilities:** testing
**Execution mode:** ai_executable
**Spec refs:** `domain/user_stories.md` · `contracts/user_flows.md`
**Scope boundary:**
  - INCLUDED: `e2e/[resource]/**`
  - EXCLUDED: feature code (file an issue or change request for defects)
**Tests first:** E2E scenarios from the acceptance criteria, including a negative case.
**Verification target:** Project commands: e2e passes.
**Done when:** Demo for S-001 recorded in the evidence file.
**Budget:** 2h
**Review required:** yes   **Risk:** low

---

## Task index

| ID | Title | Slice | Lane | Complexity | Depends on |
|---|---|---|---|:-:|---|
| TASK-001 | Repository skeleton | S-000 | platform | S | — |
| TASK-002 | CI | S-000 | platform | S | TASK-001 |
| TASK-003 | Skeleton path | S-000 | platform | M | TASK-001 |
| TASK-004 | Freeze [resource] contract | S-001 | contracts | S | TASK-003 |
| TASK-005 | [Resource] backend | S-001 | backend | M | TASK-004 |
| TASK-006 | [Resource] screens | S-001 | frontend | M | TASK-004 |
| TASK-007 | Integrate S-001 | S-001 | integration | S | TASK-005, TASK-006 |

*Status is not listed here. Run `bash .specs/tools/specs.sh status` or read the derived `coordination/task_board.md`.*
