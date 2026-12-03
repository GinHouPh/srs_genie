---
tier: 0
role: risk-register
depends-on: foundation/brief.md · foundation/assumptions.md · foundation/research.md
feeds-into: execution/spikes.md · execution/milestones.md · operations/release_plan.md
owner: AI appends · human reviews
format: append-only — close items, never delete them
updated: YYYY-MM-DD
---

# Risk register

> AI instruction: Seed this in P1, extend it in P4 and P5, review it at every gate and milestone. Every risk rated High must have a mitigation that is a task, a spike, or an accepted decision. Do not confuse risks (things that might happen) with `state/known_issues.md` (things that already are).

---

## Scoring

| | Impact: Low | Impact: Medium | Impact: High |
|---|:-:|:-:|:-:|
| **Likelihood: High** | Medium | High | High |
| **Likelihood: Medium** | Low | Medium | High |
| **Likelihood: Low** | Low | Low | Medium |

## Format

```
## R-NNN: [Title]
Status: open | mitigated | accepted | occurred | closed
Category: technical | product | schedule | security | compliance | operational | dependency | people
Likelihood: low | medium | high      Impact: low | medium | high      Rating: low | medium | high
Description: [What could go wrong and why.]
Trigger / early warning: [How we would notice.]
Mitigation: [Task ID, spike ID, ADR, or accepted decision.]
Owner: [role]      Raised: YYYY-MM-DD      Review: [gate or milestone]
Resolution: [If closed: what happened.]
```

---

## Open risks

<!--
## R-001: [Example] Payment provider sandbox differs from production behavior
Status: open
Category: dependency
Likelihood: medium      Impact: high      Rating: high
Description: Webhook timing and retry behavior may differ in production, breaking subscription state.
Trigger / early warning: Spike SPK-002 shows differing event ordering.
Mitigation: SPK-002 (provider spike); idempotent webhook handler task in M1.
Owner: architect      Raised: YYYY-MM-DD      Review: G2
-->

*(none yet)*

---

## Closed risks

<!-- Keep for the audit trail. -->
