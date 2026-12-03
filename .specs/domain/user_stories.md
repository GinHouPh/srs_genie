---
tier: 1
role: user-requirements
depends-on: foundation/brief.md · foundation/glossary.md · domain/capabilities.md
feeds-into: domain/domain_rules.md · contracts/api_contracts.md · contracts/ui_contracts.md · execution/tasks.md · implementation/testing_strategy.md
owner: AI-generated · human-reviewed
updated: YYYY-MM-DD
---

# User stories

> AI instruction: Every story must trace to a user role in `brief.md` **and** to a capability in `domain/capabilities.md` (`Capability:` field). Acceptance criteria are written as Given/When/Then and include at least one negative or edge case; they become the tests in `testing_strategy.md` and the E2E scenarios of the slice. Priority uses MoSCoW (Must/Should/Could/Won't). Add persona and journey notes below when the profile is Standard or Deep.
> Do not invent roles or stories not implied by the brief. Each story must have
> acceptance criteria — these become the basis for test cases in `testing_strategy.md`.

---

## Story format

```
US-[NNN]: [Title]
As a [role from glossary],
I want to [action],
So that [outcome].

Acceptance criteria:
- [ ] [Specific, testable condition]
- [ ] [Specific, testable condition]

Capability: [CAP-NNN]
Acceptance criteria (Given/When/Then):
- [ ] Given [state], when [action], then [observable result]
- [ ] Negative: given [invalid state/input], when [action], then [error/rejection]
- [ ] Edge: [boundary or empty case]

Priority: [Must / Should / Could / Won't (P0 = Must, P1 = Should, P2 = Could)]
Depends on: [US-NNN or —]
```

---

## Epic: [Epic name — group stories by major feature area]

### US-001: [Story title]
As a [role],
I want to [action],
So that [outcome].

**Acceptance criteria:**
- [ ] [Condition]
- [ ] [Condition]
- [ ] [Condition]

**Priority:** P0
**Depends on:** —

---

### US-002: [Story title]
As a [role],
I want to [action],
So that [outcome].

**Acceptance criteria:**
- [ ] [Condition]
- [ ] [Condition]

**Priority:** P0
**Depends on:** US-001

---

## Epic: [Next epic]

### US-003: [Story title]
As a [role],
I want to [action],
So that [outcome].

**Acceptance criteria:**
- [ ] [Condition]

**Priority:** P1
**Depends on:** US-001

---

## Story index

| ID | Title | Role | Priority | Status |
|----|-------|------|----------|--------|
| US-001 | [Title] | [Role] | P0 | todo |
| US-002 | [Title] | [Role] | P0 | todo |
| US-003 | [Title] | [Role] | P1 | todo |

---

## Personas and journeys (Standard / Deep)

| Persona | Goals | Pain points | Key journey (see `contracts/user_flows.md`) |
|---|---|---|---|
| | | | |

Journey notes: describe the end-to-end path across stories, including the first-time and error paths.

## Won't-do (this release)

List stories deliberately excluded, with the reason — mirrors "Out of scope" in `foundation/brief.md`.
