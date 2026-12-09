# Brownfield SDD (existing codebases)

Brownfield SDD starts with **discovery**, not design. The risk is breaking something nobody wrote down: a legacy JSON field, a test fixture, a rule that only lives in a code pattern.

## Steps

1. **Baseline** – run the full test suite before touching anything. Record the count and result. Without it you can't tell if a later failure is yours.
2. **Discovery** – inspect repository structure, build, tests, public endpoints, data model, configuration, recent history, documentation. Then run the reconnaissance prompt (`prompts.md` #10). Ask the agent to be descriptive, not to redesign.
3. **Save the findings** in `brownfield-context.md` so they are reviewable and version controlled. Look especially for **undocumented rules** (e.g. soft-delete filtering done in every service method, stated only in a test name). New code that bypasses the pattern will silently break the rule.
4. **Record conflicts, don't fix them on the way past.** Observed behavior is evidence, not necessarily the desired contract (e.g. non-ISO dates, plain-text errors). Clients may depend on it.
5. **Write the spec with two parts:**
   - **Existing behavior to preserve** (contracts, formats, hidden rules) with their own ACs (e.g. `AC-N03`).
   - **New behavior** (the feature).
6. **Decide consistency vs best practice** for new endpoints and record it in `decisions.md`, including the postponed cleanup as a follow-up. Usually consistency wins when clients already parse the existing formats.
7. **Research tasks first** for unknowns (e.g. "does the nightly job change the status of records the feature relies on?").
8. Plan, task and implement with the normal workflow.

## Validation must prove two things

1. The new behavior works.
2. The old behavior did not change.

So: run the **full** suite (original + new tests), check the API directly before and after, and inspect the diff for scope signals (accidental refactoring, migration changes, dependency upgrades, edits outside approved tasks).

Trade-off: a longer spec and preserved awkward legacy choices, but much cheaper than an accidental breaking change for clients you can't see.
