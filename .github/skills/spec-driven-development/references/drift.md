# Verification and spec drift

**Spec drift** = divergence between approved intent and current behavior. Compiling code and green tests do not prove alignment.

## Layered verification

1. **Diff inspection** – scope creep, invented defaults, edits outside the task, dependency upgrades, migrations, accidental refactors.
2. **Criterion ↔ evidence** – every AC maps to an implementation and a test in the traceability table. Watch for weak tests: an assertion like `isNotNull()` proves the endpoint answers, not that the answer is right.
3. **Test runs** – focused tests for the task, then the full suite (baseline must be known).
4. **Observable behavior** – call the API / open the UI with fixed inputs (e.g. a controllable current date) so results are repeatable.
5. **Independent audit** – a different agent, model, tool or person returns PASS / FAIL / UNVERIFIED per AC with cited evidence. The implementer does not grade its own work.

Automated checks give repeatability; human review supplies business interpretation. You need both.

## Classify before fixing

| Type | Meaning | Action |
|---|---|---|
| Intentional change | A new product decision | Record decision → update spec → plan → tasks → code → tests |
| Undocumented decision | Might be right, nobody can tell | Make it explicit in decisions.md and spec, or revert |
| Accidental drift | Defect | Spec leads; fix the code; keep tests that expose it |

All three can look identical in a diff. The spec and decision log tell you which one it is.

## Common shapes of drift

- **Tests edited to match code** – the wrong rule is now protected by a test. Most dangerous.
- **Vocabulary mismatch** – spec says "working days", code says `hoursLeft < 48`. Visible before running tests.
- **Context fading** – 40 turns later the agent sorts by raw due date instead of effective due date.
- **Terminology drift** – spec "effective due date", code `deadline`, UI "due". Invites wrong field use.
- **Dependency behavior** – a library update changes serialization (ISO date → timestamp); only a format test catches it.
- **Distributed drift** (multi-service) – each component is locally plausible but they no longer agree.
- **Precedent drift** – one small deviation becomes an example the next agent copies.

## Repair pattern

1. Identify the authoritative artifact.
2. Change the smallest affected slice.
3. Rerun the evidence (focused tests, full suite, observable check, audit).

## Prevention habits

1. Keep tasks small and linked to criteria.
2. Use tight, independently testable acceptance criteria.
3. Approve the plan before implementing.
4. Verify behavior at task boundaries.
5. Propagate spec changes immediately (not "later in chat").
6. Keep the task list synchronized with evidence (`Verified` only with evidence).

Plus repository hygiene: specs in version control, spec changes reviewed like code changes in PRs, small diffs, and a working agreement (`AGENTS.md`).
