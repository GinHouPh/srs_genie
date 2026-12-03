---
tier: 1
role: workflows-state-machines-and-error-catalog
depends-on: domain/user_stories.md · domain/domain_rules.md · foundation/glossary.md
feeds-into: architecture/data_model.md · contracts/api_contracts.md · implementation/backend_guide.md · implementation/testing_strategy.md
owner: AI-generated in P3 · human-reviewed
sync-rule: If a state or transition changes, regenerate data_model.md status fields, api_contracts.md error codes, and the affected tests.
updated: YYYY-MM-DD
---

# Workflows, state machines & error catalog

> AI instruction: Define every entity or process whose behavior depends on state as an explicit state machine. A transition not listed here is **forbidden**. Use only terms and status values from `foundation/glossary.md`.

---

## State machine format

```
### WF-NNN: [Entity or process] lifecycle
Governs: US-NNN · DR-NNN
States: draft → submitted → approved → archived ...
```

| From | Event / action | Guard (rule) | To | Side effects | Allowed roles |
|---|---|---|---|---|---|
| draft | submit | DR-001 | submitted | notify reviewer | owner |

**Forbidden transitions:** [list any transition people might expect but that must be rejected, with the error code].

## Workflows

<!-- WF-001 … One per business process (approval, onboarding, checkout, import). -->

## Error and exception catalog

Business-level failures, each mapped to an API error code in `contracts/api_contracts.md`.

| Code | Situation | Rule | User-facing message | Retryable? |
|---|---|---|---|---|
| | | DR-NNN | | |

## Data flows (imports, exports, migrations)

| Flow | Source → destination | Format | Validation | Failure handling |
|---|---|---|---|---|
| | | | | |

## Feature specifications (complex features only)

<!-- Detailed behavior for features that need more than a story: inputs, outputs, edge cases, examples. -->
