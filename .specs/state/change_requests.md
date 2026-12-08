---
role: change-control-log
format: append-only — one entry per change request; update only the Decision and Outcome fields
read: before changing any contract, ADR, scope, budget or the critical path
owner: AI appends · architect/human decide
updated: YYYY-MM-DD
---

# Change requests

> AI instruction: Any request that touches scope, a frozen contract, an ADR, the budget or the critical path becomes a change request. Never edit a contract, spec or ADR silently. Do an **impact analysis on the traceability matrix**, then a **targeted replan** of only the affected slices and tasks; never replan the whole project for one change. Approved changes that alter the plan create a new baseline version (`baseline/vN+1`).

---

## Classes and approvers

| Class | Examples | Approver |
|---|---|---|
| Bug / clarification | A spec typo; an unclear rule resolved | Architect or analyst (auto-approved if no behavior change) |
| Technical change | Contract change, new dependency, ADR update | Architect (human for Gate G2 items) |
| Scope change | Add/remove/modify a capability or story | Human |
| Plan change | Reorder milestones, change budget or critical path | Human |

Small local changes (no contract, scope, budget or critical-path effect) are auto-approved within the tolerance the human set in `foundation/brief.md`.

## Format

```
## CR-NNN: [Title]
Status: proposed | approved | rejected | applied
Class: bug | technical | scope | plan
Proposed by: [role/session]   Date: YYYY-MM-DD   Raised from: [TASK-NNN | phase | human]
Change: [Exact change to the exact file/section]
Why: [Reason]
Impact analysis:
  Requirements/stories: [IDs]
  Slices and tasks: [IDs — in flight / not started / done]
  Contracts and ADRs: [files, ADR IDs]
  Tests: [affected]
  Effort / schedule / risk: [estimate with confidence]
Options: [A, B, C with trade-offs]
Recommended: [option]
Decision: [approver, date, chosen option, conditions]
Outcome: [PR link; new baseline version if any; messages sent (CONTRACT_CHANGE_APPLIED)]
```

---

## Open change requests

## CR-001: Plan-Based Model Commitment, Weighted Credits, Hybrid Routing & Admin Customer Overrides
Status: approved
Class: technical | scope
Proposed by: Antigravity   Date: 2026-12-09   Raised from: human
Change:
- `types.ts`: Add `ModelCommitmentPolicy`, `HybridRoutingConfig`, `creditWeight` / `costTier` on `AIModelDefinition`, `modelPolicy` on `PricingPlan`, and `modelPolicyOverride` on `SaaSCustomer` & `User`.
- `services/saasStore.ts`: Update `BASELINE_PLANS` to live site pricing (`trial_pro`: 1/$0, `free`/Starter: 3/$9, `pro`: 10/$29, `team`: 60/$175, `enterprise`: 200/$575), add `resolveModelPolicy()`, `getAllowedModelsForUser()`, `resolveModelForUser()`, and weighted credit enforcement in `checkSpecQuota()` / `trackSpecGeneration()`.
- `services/specAgent.ts`: Support `hybridRouting` in `SpecAgent` so `prd`, `architecture`, and `tech_spec` use `primaryModelId` while remaining strategic docs use `economyModelId`.
- `App.tsx` & `components/WizardForm.tsx`: Enforce resolved plan/customer policy in UI and generation submission.
- `components/admin/AdminConsole.tsx` & `components/admin/AdminAiProvidersView.tsx`: Add Admin controls for per-plan `modelPolicy`, per-model `creditWeight`/`costTier`, and per-customer `modelPolicyOverride` anytime.
Why: Margin optimization — full Sonnet runs (~$14/spec) exceed per-spec revenue (~$2.88–$3.00/spec) across paid plans; requires plan-based model commitment, weighted spec credits, hybrid phase routing, and admin per-customer overrides.
Impact analysis:
  Requirements/stories: Model entitlement & billing quota enforcement
  Slices and tasks: Follow-up enhancement on baseline/v1
  Contracts and ADRs: `types.ts`, `saasStore.ts`
  Tests: `npm run build` (`tsc && vite build`) + unit verification of policy resolution & quota weights
  Effort / schedule / risk: Low-medium risk; backward-compatible optional fields on existing plans/customers.
Options: A (Strict model lock), B (Weighted credits), C (Hybrid routing), D (Unified policy combining A+B+C with Admin per-customer overrides)
Recommended: Option D
Decision: Human, 2026-12-09, Option D approved ("sure proceed")
Outcome: Implementing in current session.

---

## Closed change requests

<!-- Keep for the audit trail. -->
