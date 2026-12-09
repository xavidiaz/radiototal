# Agent working agreement

This file is read by coding agents and humans. It applies to every change in this repository.
(Some tools read a different file name, e.g. CLAUDE.md or .github/copilot-instructions.md. Point those to this file.)

## Authoritative artifacts
- Intent: `specs/<feature>/spec.md` (and shared contracts in `<spec-registry/ or contracts/>`)
- Design: `specs/<feature>/plan.md`
- Work: `specs/<feature>/tasks.md`
- Decisions: `specs/<feature>/decisions.md`
- Principles: `specs/constitution.md`


## Skills
- spec-driven-development: `.github/skills/spec-driven-development/SKILL.md`
If code and spec disagree, the spec leads unless `decisions.md` records a newer decision. Never copy specs; link to them.

## Scope
- Work on one task ID at a time. Do not edit files outside that task.
- Do not add features, integrations or dependencies that the spec does not require.
- **Never change an expected value in a test to make it pass.**
- Do not weaken validation gates, contract tests or acceptance criteria.
- Consumers must not recalculate values owned by another component.

## Evidence
- Name tests after acceptance criteria IDs (e.g. `AC003_…`).
- Test both sides of every boundary.
- Task status: `Todo` → `Done` (agent) → `Verified` (only with evidence: test names + command output) / `Obsolete`.
- Report changed files and the command that proves completion.

## Stop and ask when
- A business rule, threshold, unit, format, time zone or owner is missing or ambiguous.
- The spec conflicts with existing code or another spec.
- A change would affect another service's contract or a shared schema.
- The task needs a product decision, a new dependency, a migration, or work outside its scope.

## Changing requirements
Order: decision → spec → plan → tasks → code → tests → verification. Never implement a requirement that exists only in chat.

## Commands
- Build: none. No build step; `src/` is served as-is (ES modules, plain CSS).
- Full test suite: none yet. There are no automated tests; until there are, verify changes in a browser and record the evidence in `tasks.md`.
- Run locally: `cd src && npx serve .` (or `bunx serve .`), then open the printed address. Do not open `index.html` from disk: ES modules need HTTP.
