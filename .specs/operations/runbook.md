---
tier: ops
role: operations-runbook
depends-on: implementation/infrastructure.md · architecture/security_model.md · domain/nfr.md
feeds-into: operations/release_plan.md · operations/handoff.md
owner: AI-drafted · human-reviewed
updated: YYYY-MM-DD
---

# Operations runbook

> AI instruction: Write each procedure so that someone who did not build the system can follow it at 3 a.m. Every procedure has: trigger, impact, steps (exact commands from `implementation/infrastructure.md`), verification, and escalation. Test each procedure at least once before release.

---

## Service overview

| Component | Where it runs | Health check | Owner | Dashboards |
|---|---|---|---|---|
| | | | | |

## Routine procedures

### Deploy
Trigger · prerequisites · steps · verification · rollback.

### Rollback
Trigger · steps · expected duration · data considerations (migrations).

### Backup and restore
Schedule · location · retention · **restore rehearsal steps** · last rehearsed on.

### Rotate secrets and certificates
Inventory · schedule · steps · verification.

### Dependency and security updates
Cadence · process · who approves.

## Incidents

### Severity levels

| Severity | Definition | Response target | Who is paged |
|---|---|---|---|
| SEV1 | Service down or data at risk | | |
| SEV2 | Major feature impaired | | |
| SEV3 | Minor degradation | | |

### Incident response steps
1. Acknowledge and assign an incident lead.
2. Stabilize (rollback, feature flag off, scale up) before investigating.
3. Communicate status to affected users and stakeholders.
4. Preserve evidence (logs, timelines).
5. Resolve and verify.
6. Post-incident review within a set time; add lessons to `state/learning_log.md` and issues to `state/known_issues.md`.

### Security incident (suspected breach)
Contain · preserve · assess data exposure · notify as required by `domain/nfr.md` §Compliance · rotate secrets · review.

## Common problems (troubleshooting)

| Symptom | Likely cause | Fix | Verify |
|---|---|---|---|
| | | | |

## Alerts

| Alert | Condition | Action |
|---|---|---|
| | | |
