---
tier: 5
role: spike-plan-and-results
depends-on: foundation/risks.md · foundation/assumptions.md · foundation/research.md · architecture/system_design.md
feeds-into: state/decisions_log.md · execution/milestones.md · foundation/risks.md
owner: architect plans · architect or builder executes · AI appends results
format: results are append-only
updated: YYYY-MM-DD
---

# Spikes

> AI instruction: A spike is a **time-boxed experiment** that answers one question about a high-uncertainty item (third-party API, performance target, hard algorithm, tenancy approach, model quality). Write the pass criteria **before** you run it. Spike code is throwaway; only the learning is kept. When a result overturns an ADR, reopen only that ADR and its dependents (cascade rules in `_index.md`). A spike counts against the budget like any task; stop when its box is reached.

---

## Format

```
### SPK-NNN: [The question, phrased so the answer is yes/no or a number]
Status: planned | running | done
Why: [risk R-NNN / assumption A-NNN / ADR ADR-NNN]
Method: [Smallest experiment that answers it]
Box: [max hours and max cost]
Pass criteria: [Measurable, written before the experiment]
Owner: [role/session]
Result: [Measured outcome and date]
Outcome: confirmed | adjust design | pivot
Follow-up: [ADR updated / task added / risk closed]
```

---

## Planned and completed spikes

<!--
### SPK-001: Can the chosen queue deliver 500 jobs/min with at-least-once semantics on the planned hosting tier?
Status: planned
Why: R-003, A-004
Method: Publish 10,000 jobs from a script; consume with the planned worker; measure throughput and loss.
Box: 4 hours, $0
Pass criteria: ≥ 500 jobs/min sustained for 10 minutes, 0 lost, duplicates handled by the idempotency key.
Owner: architect
Result: —
Outcome: —
Follow-up: —
-->

*(none yet — select candidates from the "Top unknowns" in `foundation/research.md`)*

---

## Rules

1. One question per spike. Split a spike that asks two.
2. Do not merge spike code into `main`; keep it on a branch tagged `spike/SPK-NNN` for reference, or in a scratch directory outside the repository.
3. Report with a `SPIKE_RESULT` message and update `foundation/risks.md` and `foundation/assumptions.md`.
4. A spike that cannot pass inside its box is a result: record "inconclusive", the reason, and either a bigger box (needs approval) or an accepted risk.
