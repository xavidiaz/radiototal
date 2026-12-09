---
name: spec-driven-development
description: Spec-driven development (SDD) workflow for AI coding agents. Turns a vague request into an approved spec (scope, functional requirements, EARS acceptance criteria), a reviewed plan, small traceable tasks, verified code, and handles spec drift and requirement changes. Use when the user wants to plan or build a feature from a spec, write or review a spec.md, plan.md or tasks.md, write EARS acceptance criteria, add a feature to an existing (brownfield) codebase, coordinate several agents or services, or when code and spec disagree.
license: MIT
metadata:
  version: "1.0"
  based-on: "Pluralsight courses: Spec-driven Development with AI in Practice; Scaling Spec-Driven Development with AI"
---

# Spec-Driven Development (SDD)

Core idea: **every product decision left unstated becomes an implementation choice made by the agent.** The spec is the source of intent. Code is how the spec comes to life. Tests and verification are the evidence that it did.

This skill is tool-neutral. All artifacts are plain Markdown (plus OpenAPI / JSON Schema where useful) kept in version control, so any agent or person can read them.

## Golden rules (always apply)

1. **Never invent product decisions.** If a business rule, threshold, unit, time zone, format or owner is missing, stop and ask. Flagging ambiguity is the desired behavior.
2. **Precise where behavior is observable and risky; flexible where implementation does not affect the contract.** Specify thresholds, units, states, formats, errors. Do not prescribe classes, loops or queries.
3. **One authoritative source per fact.** Never copy a spec; link to it. Two copies = drift.
4. **Propagation order for any change:** decision → spec → plan → tasks → implementation → tests → verification. Never change code first and "update docs later".
5. **Never change an expected value in a test to make it pass.** If code and spec disagree, find which side is authoritative first.
6. **Retrieve before you generate.** If a contract/schema/rule already exists in the repo or registry, read it. Don't reconstruct it from "typical" patterns.
7. **Do not add scope.** Helpful-sounding extras (e.g. "add email notifications") are scope violations if the spec excludes them.
8. **Done ≠ Verified.** The agent reports *Done*; *Verified* requires evidence (test names, command output, manual check).

## Artifacts

Default layout (adapt to the repo; ask if one already exists):

```
AGENTS.md                      # working agreement (see assets/templates/AGENTS.md)
specs/
  constitution.md              # optional: project-wide principles
  <feature>/
    spec.md                    # WHAT: scope, FR, edge cases, NFR, EARS criteria
    plan.md                    # HOW: design, risks, test strategy, traceability
    tasks.md                   # small, linked, verifiable work items
    decisions.md               # decision log incl. rejected alternatives
    brownfield-context.md      # existing-system discovery (brownfield only)
changes/
  NNN-<name>.md                # change proposals (not authoritative until reconciled)
```

Templates live in `assets/templates/`. Copy them; do not invent new formats.

## Workflow

Identify the phase the user is in, then follow it. Each phase ends with a **gate**: show the result, ask for approval, record it. Skip phases only for tiny, low-risk changes, and say so.

### Phase 0 – Choose the path
- **Greenfield feature** → Phase 1.
- **Existing codebase** → do Brownfield discovery first (see `references/brownfield.md`), then Phase 1.
- **Requirement changed mid-project** → Phase 7.
- **Code and spec disagree** → Phase 6.
- **Several services/agents/teams** → also read `references/scaling.md`.

### Phase 1 – Scope
Fill the scope table in `spec.md`: in scope, **out of scope**, actors, inputs, outputs, assumptions. Turn every vague word ("close", "notify", "soon") into a defined term.
Then run the **ambiguity review** (prompt in `references/prompts.md`): return only unanswered product decisions, out-of-scope risks and conflicting terms. No implementation proposals.
**Gate:** user answers the questions that matter.

### Phase 2 – Requirements and acceptance criteria
- Separate **functional requirements** (observable behavior), **edge cases** (include both sides of every boundary), and **non-functional requirements** (measurable constraints, stated as behavior, not implementation).
- Write acceptance criteria in **EARS** style with IDs (`AC-001`…). See `references/ears.md`.
- Add negative requirements for tempting additions ("THE SYSTEM SHALL NOT send notifications").
- Run the **requirements review** prompt: classify each item, flag vague verbs, untestable adjectives, hidden implementation decisions. Do not add requirements.
**Gate:** status `Draft` → `Approved for planning`.

### Phase 3 – Plan
From the approved spec, write `plan.md`: architecture/boundaries, dependencies, risks, test strategy, and a **traceability table** (AC → task → test → evidence). Do not build yet.
Review with four questions: **What is missing? What is invented? What conflicts with an exclusion? What is not observable?**
**Gate:** status `Approved for tasking`; record approval in `decisions.md`.

### Phase 4 – Tasks
Break the plan into tasks in `tasks.md`. A good task has: one meaningful outcome, explicit inputs, linked spec IDs, dependencies, and a verification command/test. It fits one focused agent turn and one focused review. ~5–15 tasks per feature; not 1, not 90.
Put core business rules in tasks that do not depend on the API/UI so they can be verified first.
Task statuses: `Todo` → `Done` (agent) → `Verified` (evidence) → or `Obsolete`.

### Phase 5 – Implement one task at a time
Use the **implement-task** prompt: one task ID, the files to read (spec, plan, tasks, decisions), the ACs it covers, constraints, required tests, and "report ambiguity instead of assuming". Keep diffs small. Do not touch other tasks.
Long sessions fade context: start a fresh session per task, and re-read the spec.

### Phase 6 – Verify, then detect and fix drift
Verify in layers (details in `references/drift.md`):
1. Inspect the diff for scope creep and invented defaults.
2. Compare every AC with its implementation and its evidence. Weak tests (e.g. only `not null`) don't count; test both sides of each boundary.
3. Run focused and full test suites.
4. Check observable behavior (API/UI) with fixed inputs, e.g. a controllable current date.
5. **Independent audit** by an agent/model/person that did *not* write the code: PASS / FAIL / UNVERIFIED per AC, with cited evidence.

When something disagrees, classify it before fixing: **intentional change** (update artifacts via Phase 7), **undocumented decision** (make it explicit), or **accidental drift** (a defect: fix code, spec leads). Repair: identify the authoritative artifact → change the smallest affected slice → rerun the evidence.

### Phase 7 – Change a requirement
Record the decision first (`decisions.md`, with who, why, and rejected alternatives). Then update spec → plan (status `Changes requested` → re-approved) → tasks → code → tests → verification. Run the **impact analysis** prompt: list every artifact that must change and every behavior that must stay unchanged; stop when a product decision is required.
For shared contracts across services use a **change proposal** in `changes/` and reconcile it before touching the authoritative spec (see `references/scaling.md`).

## Roles and ownership
- Product owner approves changes to **intent** (spec).
- Developers own and approve **plan** and **tasks**. They don't quietly change what the product does while reviewing how it's built.
- The whole team reads the spec. A chat transcript is context, not an approval record.

## When NOT to use the full ceremony
For a one-line, low-risk change, skip the plan and EARS overhead: still state the expected behavior and add a test. Use the full workflow for rules with real consequences (money, legal, safety, cross-service contracts).

## Reference files (load when needed)
- `references/ears.md` – EARS patterns, examples, boundary wording, test outlines.
- `references/prompts.md` – copy-ready prompts for every phase.
- `references/drift.md` – verification layers, drift types and repair.
- `references/brownfield.md` – SDD on existing codebases.
- `references/scaling.md` – multi-agent orchestration, spec registries, CI gates, spec-as-source.
- `assets/templates/` – AGENTS.md, constitution.md, spec.md, plan.md, tasks.md, decisions.md, brownfield-context.md, change-proposal.md.
