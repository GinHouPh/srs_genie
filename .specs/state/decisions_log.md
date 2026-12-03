---
role: architecture-decision-records
format: append-only — never edit past entries
read: scan at session start · read fully before making architectural decisions
owner: AI appends · human reviews
---

# Architecture Decisions Log (ADR)

> AI instruction: Before making any architectural decision, scan this log.
> If a relevant past decision exists, follow it — do not relitigate it.
> If you make a new decision during a session, append it here immediately.
> Every ADR must declare session/agent attribution (`Decided by` and `Proposed in`).
> Never edit or delete past entries. Mark superseded decisions as [SUPERSEDED by ADR-NNN].

---

## ADR Format

```markdown
## ADR-NNN: [Decision title]
Date: YYYY-MM-DD
Status: accepted | superseded by ADR-NNN | deprecated
Decided by: [Human | Session ID]
Proposed in: [MSG-NNN / session_id / issue]
Reviewers: [List of reviewing agents or human]
Context: [What situation forced this decision? 2–3 sentences.]
Options considered:
  A. [Option] — [tradeoff]
  B. [Option] — [tradeoff]
  C. [Option] — [tradeoff]
Decision: [Which option, and the one-sentence reason.]
Consequences: [What does this decision make easier? What does it make harder?]
Reversibility: reversible | costly-to-reverse | irreversible   (irreversible/costly decisions need human approval at G2)
Requirements/NFRs driving it: [US-NNN · NFR-NNN]
Affects: [Which spec files reflect this decision]
Revisit if: [Trigger that would reopen it, e.g. a spike result]
```

---

## ADR-001: Modular Monolith over Microservices for v1
**Date:** YYYY-MM-DD  
**Status:** accepted  
**Decided by:** Human Architect  
**Proposed in:** Project Scaffolding  
**Reviewers:** Human Team  

**Context:** Team is small (1–3 engineers or parallel AI sessions). Splitting into distributed microservices would add deployment, network, and operational complexity before domain boundaries stabilize.

**Options considered:**
- A. Microservices — independent deployment, but high operational overhead and network latency.
- B. Modular monolith — single deployable artifact, strict module boundaries enforced by directory layout.
- C. Fully flat monolith — simple to start, but difficult to refactor or untangle later.

**Decision:** Option B (Modular Monolith). Clean module boundaries enforced via folder structure (`src/modules/[resource]`) make future service splits tractable while keeping CI/CD, local testing, and Docker setup simple.

**Consequences:** Simplifies CI/CD and local development. Agents must strictly enforce module boundaries — no cross-module imports except through defined public interfaces and shared types.

**Reversibility:** costly-to-reverse (splitting later is possible but expensive)  
**Requirements/NFRs driving it:** small team; simple operations  
**Revisit if:** a module needs independent scaling or deploy cadence  
**Affects:** `architecture/system_design.md` · `implementation/backend_guide.md`

---

## ADR-002: Git-native multi-agent coordination (System 2 architecture)
**Date:** 2026-11-23  
**Status:** accepted (revised in v2.0.0 — claims, done-marker and merge authority redefined; see `.specs/CHANGELOG.md`)  
**Decided by:** Human Project Owner  
**Proposed in:** Specification re-engineering initiative  

**Context:** Coordination among independent AI coding tools (Codex, Claude Code, Cursor, Windsurf, Copilot, Gemini CLI) without a proprietary central orchestrator. v1 used shared markdown files for claims and status, which cannot be atomic and collides on merge.

**Options considered:**
- A. Shared markdown files for status — simple, but non-atomic claims and constant merge conflicts.
- B. Central orchestration server — strong guarantees, but new infrastructure and vendor coupling.
- C. Git as the coordination substrate — worktree isolation, claim branches (`claim/TASK-NNN`, atomic via push), completion files, per-session append-only streams, integrator-only merges.

**Decision:** Option C. `AGENTS.md` is the universal entry point; the only shared mutable truth is git refs and files owned by exactly one writer.

**Reversibility:** reversible.  
**Consequences:** Vendor-neutral parallel work; no central service. Requires discipline (one writer per file) and the optional `specs.sh` helper to be convenient. Board views are derived and may lag a push.  
**Affects:** `AGENTS.md` · `.specs/coordination/**` · `.specs/agents/**` · `.specs/execution/tasks.md` · `.specs/state/**`

---

## ADR-003: Two-mode spec system with an embedded planning pipeline
**Date:** YYYY-MM-DD  
**Status:** accepted  
**Decided by:** Human Project Owner  
**Proposed in:** v2.0.0 upgrade  

**Context:** v1 covered execution well but left planning (discovery, architecture options, risks, validation) to the human.
**Options considered:**
- A. Keep specs execution-only — human plans everything.
- B. Add a planning pipeline (P0–P7) with gates, profiles, validators and a critic, driven by the same files.

**Decision:** Option B. Plan mode creates the specs; Build mode executes tasks; Release mode verifies and hands off. Four human gates; profiles Light/Standard/Deep scale the ceremony.
**Reversibility:** reversible.  
**Consequences:** More files, scaled by profile. A goal statement can start the whole process.  
**Affects:** `.specs/agents/planning_pipeline.md` · `human_gates.md` · `plan_validation.md` · `foundation/component_catalog.md`

---

<!-- Append new ADRs below this line. Increment the number. -->
