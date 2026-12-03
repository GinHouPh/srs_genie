---
tier: ops
role: release-readiness-and-goal-scorecard
depends-on: domain/capabilities.md · domain/nfr.md · implementation/infrastructure.md · execution/milestones.md
feeds-into: operations/handoff.md · state/learning_log.md
owner: verifier collects evidence · AI-drafted · human approves at Gate G4
updated: YYYY-MM-DD
---

# Release plan & goal scorecard

> AI instruction: Release proves the **whole product** meets the goal, not only that each task passed. The verifier gathers evidence for every row in the checklist; the critic reviews it; the human decides at Gate G4. Production deployment always requires human approval at every autonomy level.

---

## 1. Release checklist (evidence required for each row)

| Check | Evidence | Status |
|---|---|---|
| Requirement coverage: every Must story traced to code and a passing test | `state/traceability.md` + test report | ☐ |
| Acceptance: full end-to-end suite on a production-like environment | CI run link | ☐ |
| Non-functional: performance, accessibility, resilience against `domain/nfr.md` numbers | Test reports | ☐ |
| Security: dependency and secret scans, static analysis, threat-model mitigations verified, permission matrix tested | Scan reports | ☐ |
| Data: migrations tested forward and back; backup and restore rehearsed | Rehearsal log | ☐ |
| Operations: monitoring, alerts, runbook, rollback procedure tested | `operations/runbook.md`, rollback test | ☐ |
| Documentation: README, setup, API reference, architecture summary, user guide, changelog | Links | ☐ |
| Compliance: license report; privacy and policy items from research closed | Report | ☐ |
| Known issues reviewed; no open `critical` or `high` issue without an accepted risk | `state/known_issues.md` | ☐ |

## 2. UAT (user acceptance)

| Scenario | Persona | Source flow / story | Result | Signed off by |
|---|---|---|---|---|
| | | FLOW-NNN / US-NNN | | |

## 3. Rollout strategy

Staged where possible: staging → limited exposure → full. Define the **automatic rollback trigger** (for example, error rate above X% for Y minutes) and the **manual rollback procedure** (steps, owner, expected duration). Pair with `implementation/infrastructure.md` → Release and rollback.

## 4. Readiness (go / no-go)

| Criterion | Threshold | Current | Go? |
|---|---|---|---|
| Open critical defects | 0 | | |
| Must requirements verified | 100% | | |
| NFR targets met | all `must` | | |
| Rollback tested | yes | | |
| On-call and support ready | yes | | |

## 5. Release notes

Version, date, highlights, fixes, known issues, upgrade notes. Generated from merged task evidence files and the decisions log.

## 6. Goal scorecard (goal-to-delivery comparison)

| Objective | Metric | Target | Delivered / measured | Evidence | Met? |
|---|---|---|---|---|---|
| OBJ-001 | | | | | |

| Capability | Stories done / total | Notes |
|---|---|---|
| CAP-001 | | |

The scorecard is what the human reviews at Gate G4, together with unresolved risks and known issues.
