---
tier: 0
role: source-of-truth
owner: human (AI drafts from the goal statement, human approves at Gate G1)
triggers-regen: all tiers below
updated: YYYY-MM-DD
---

# Product brief

> AI instruction: This is the root source of truth. Do not infer requirements that are not stated here. Draft it from the human's goal statement in P0–P2, mark every inferred item `[ASSUMED]` and copy it to `foundation/assumptions.md`. Ask the human only for what cannot be inferred or what is expensive to get wrong (see `agents/human_gates.md`). Every downstream spec derives from this file.

---

## Project control (decided at P0)

| Setting | Value | Notes |
|---|---|---|
| **Profile** | Light / Standard / Deep | Light: small, single-purpose, ≈ days · Standard: typical product, ≈ weeks · Deep: complex, regulated or large, ≈ months |
| **Autonomy level** | A1 / A2 / A3 | A1 ask before each phase · A2 gates only (default) · A3 gates only for irreversible/expensive items |
| **Mode now** | Plan / Build / Release | Mirrored in `state/current_state.md` |
| **Human attention budget** | e.g. 3 interactions before G3 | Questions are batched; see `agents/human_gates.md` |
| **Cost / time budget** | e.g. $50 model spend; 2 weeks elapsed | Agents stop and report at 80% |
| **Change tolerance** | e.g. auto-approve changes ≤ 1 task and no contract/scope effect | Used by `state/change_requests.md` |

---

## What it is

**Product name:** [Name]

**Description:** [What does a user actually do with it? No marketing language.]

**Goal statement (verbatim from the human):**
> [Paste the original request here. It is never edited.]

## The problem it solves

[One paragraph: what is painful or missing without this product?]

## Business context

| Item | Answer |
|---|---|
| Business model / why it matters | |
| Target market and size | |
| Competitors or alternatives | |
| Build vs. buy conclusion | |

## Who uses it (stakeholders)

| Role | Core need | Decision power |
|---|---|---|
| [Role 1] | | |
| [Role 2] | | |
| Sponsor / approver | | Approves gates |

## Objectives and success metrics

| ID | Objective | Metric | Target | How measured | Priority |
|---|---|---|---|---|---|
| OBJ-001 | | | | | Must |

Success criteria must be **measurable**. These feed `operations/release_plan.md` §6 (goal scorecard).

## Non-negotiable constraints

- [ ] [e.g. Must work offline]
- [ ] [e.g. Data must stay in a given country (residency)]
- [ ] [e.g. Must support Android 8+]
- [ ] [e.g. Budget ceiling, deadline, mandatory vendor, legal requirement]

## Tech stack (fixed decisions only)

<!-- List only what is already decided by the human. Leave blank otherwise — the architect proposes options at G2. -->

| Layer | Choice | Reason |
|---|---|---|
| Language(s) | | |
| Framework(s) | | |
| Database | | |
| Frontend | | |
| Auth | | |
| Hosting | | |
| CI/CD | | |

## Out of scope (this release)

- [Feature not being built]
- [Integration not being built]

## Team and resources

| Item | Answer |
|---|---|
| Humans available and roles | |
| Agent sessions / models available | |
| Tools, accounts, access to be provided by humans | |
