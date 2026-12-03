---
tier: 1
role: non-functional-requirements
depends-on: foundation/brief.md · domain/capabilities.md · foundation/research.md
feeds-into: architecture/system_design.md · architecture/security_model.md · implementation/testing_strategy.md · implementation/infrastructure.md · operations/release_plan.md
owner: AI-generated in P3 · human-reviewed
sync-rule: If a target changes, re-check system_design.md quality decisions and testing_strategy.md non-functional tests.
updated: YYYY-MM-DD
---

# Non-functional requirements

> AI instruction: Every requirement here has a **number** and a **measurement method**. "Fast", "secure" and "scalable" are not requirements; the ambiguity linter (`agents/plan_validation.md` §3) rejects them. Each NFR is verified by a named test or check in `implementation/testing_strategy.md` and is part of the release scorecard.

---

## Format

```
### NFR-NNN: [Title]
Category: performance | availability | security | privacy | accessibility | localization | usability | reliability | maintainability | compliance | observability
Requirement: [Measurable statement, e.g. "p95 API latency under 300 ms at 200 concurrent users"]
Measured by: [tool / test / audit and where it runs]
Priority: must | should | could
Applies to: [capabilities, endpoints, pages, or whole system]
Verified in: [test name or checklist item]
```

## Performance and capacity
Expected load, data volume and growth (the **capacity model**), plus the performance budget.

| Metric | Target | Measured by |
|---|---|---|
| Expected concurrent users | | |
| Data volume at launch / after 12 months | | |
| API latency p95 | | |
| Page load (LCP) | | |
| Bundle size budget | | |

## Availability and reliability (SLOs)

| Objective | Target | Measured by |
|---|---|---|
| Availability | | |
| Recovery time objective (RTO) | | |
| Recovery point objective (RPO) | | |
| Error budget | | |

## Security and privacy
Requirements that are testable properties (for example, "all endpoints reject requests without a valid token"). The threat model and controls are in `architecture/security_model.md`.

## Accessibility
Target standard and level (for example, WCAG 2.2 AA), supported assistive technology, keyboard-only coverage.

## Localization
Languages, text direction, locale formats (dates, currency, numbers), time-zone handling.

## Compliance
Applicable regulations and standards, evidence required, approval owner. Source: `foundation/research.md`.

## Reporting and analytics

| Report or metric | Audience | Source data | Refresh |
|---|---|---|---|
| | | | |

## Usability and maintainability
Task success targets, onboarding time, supported browsers and devices, code health limits (complexity, duplication) enforced in CI.

## Requirements list

<!-- NFR-001 … -->
