---
tier: 0
role: assumptions-register
depends-on: foundation/brief.md
feeds-into: foundation/risks.md · execution/spikes.md · domain/capabilities.md
owner: AI appends · human reviews
format: append-only — close or supersede entries, never delete them
updated: YYYY-MM-DD
---

# Assumptions register

> AI instruction: An unanswered question never blocks the pipeline. Record it here as an assumption, act on it, and schedule a re-check. Build-mode agents also add entries (via PR) when a spec is ambiguous but not blocking. Review low-confidence entries at each gate; any assumption that would break the plan if wrong needs a spike or a human answer before G3.

---

## Format

```
## A-NNN: [Short statement of what we are assuming]
Status: open | confirmed | broken | superseded
Raised: YYYY-MM-DD · by [role/session] · in [phase P0..P7 or task]
Confidence: high | medium | low
Impact if wrong: [what breaks, and how costly]
Re-check: [phase, spike, or human question that will resolve it]
Source: [question asked, research finding, or spec reference]
Resolution: [if confirmed/broken/superseded: what we learned, and the date]
```

---

## Open assumptions

<!--
## A-001: [Example] Users sign in with email and password; no social login in the MVP
Status: open
Raised: YYYY-MM-DD · analyst · P0
Confidence: medium
Impact if wrong: Adds an identity-provider integration to the auth slice (about one extra slice)
Re-check: Gate G1 question 2
Source: Brief does not mention social login
-->

*(none yet)*

---

## Closed assumptions

<!-- Moved here when status becomes confirmed, broken or superseded. Keep for the audit trail. -->
