---
tier: 1
role: product-definition-and-scope
depends-on: foundation/brief.md · foundation/research.md · foundation/assumptions.md
feeds-into: domain/user_stories.md · execution/milestones.md · state/traceability.md
owner: AI-generated in P2 · human-approved at Gate G1
sync-rule: If scope changes, regenerate domain/user_stories.md (affected stories) and execution/milestones.md.
updated: YYYY-MM-DD
---

# Capabilities & Scope

> AI instruction: This file defines what the product is and where it stops. Every capability must trace to an objective; cut or justify any that do not. Write non-goals explicitly — they prevent more scope creep than any other line in the specs. Scope changes after Gate G1 go through `state/change_requests.md`.

---

## Vision

[One sentence: who the product is for and the change it makes for them.]

## Objectives

| ID | Objective | Metric | Target | How measured |
|---|---|---|---|---|
| OBJ-001 | | | | |

## Capability map

Capabilities are product areas that users can do something with. Each is delivered by one or more slices.

| ID | Capability | Objective | Priority (MoSCoW) | Release | Stories |
|---|---|---|---|---|---|
| CAP-001 | | OBJ-001 | Must | MVP | US-001, US-002 |

## Scope

### MVP — the smallest set of Musts that proves the core value
- CAP-001 …

### Should / Could (after the MVP)
- 

### Non-goals (explicitly out of scope)
- [Things people might expect that we are deliberately not building, and why.]

## Roadmap (named, not detailed)

| Release | Theme | Capabilities |
|---|---|---|
| MVP | | |
| R2 | | |

## Personas that change a design decision

| Persona | Top jobs-to-be-done | Capabilities they use |
|---|---|---|
| | | |

## Traceability rules

- Objective → capability → story → task. A capability with no story, or a story with no capability, is a defect.
- Release membership of a story is inherited from its capability.
