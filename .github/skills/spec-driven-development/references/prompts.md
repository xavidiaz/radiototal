# Prompt library

Copy-ready prompts. Replace `<…>`. Each prompt limits scope and asks for ambiguity instead of assumptions. Use a **fresh session** for each role or task when possible.

## 1. Ambiguity review (scope)
```
Review the scope in <specs/feature/spec.md> for ambiguity.
Do not propose implementation.
Return only: unanswered product decisions, out-of-scope risks, and conflicting terms.
```

## 2. Requirements review
```
For each requirement in <spec.md>, identify whether it is functional, an edge case, or non-functional.
Flag vague verbs, untestable adjectives, and hidden implementation decisions.
Do not add requirements.
```

## 3. Create plan
```
Read the approved <spec.md>, <constitution.md> and the current repository structure.
Create <plan.md>: boundaries, dependencies, risks, test strategy, and a traceability table (AC → task → test).
Do not implement. Do not add scope. List open questions instead of guessing.
```

## 4. Plan review
```
Review <plan.md> against <spec.md>. Answer four questions:
1. What is missing? 2. What is invented? 3. What conflicts with an exclusion? 4. What is not observable?
Cite spec IDs. Do not edit files.
```

## 5. Break into tasks
```
Break the approved <plan.md> into independently reviewable tasks in <tasks.md>.
Each task: one outcome, inputs, linked spec IDs, dependencies, and a command or test that proves completion.
Do not add scope.
```

## 6. Implement one task
```
Implement only <T-003>.
Read: <spec.md>, <plan.md>, <tasks.md>, <decisions.md>.
Implement acceptance criteria <AC-003 to AC-006> in <location/module from T-002>.
Constraints: <e.g. keep public API unchanged; current date must be controllable in tests>.
Add tests named after the AC IDs, covering both sides of every boundary.
If anything is ambiguous, stop and report it instead of assuming.
When finished: set the task to Done (not Verified), list changed files and the test command.
```

## 7. Independent audit (different agent/model/tool than the implementer)
```
You did not implement this change.
Compare the current diff and test output with every acceptance criterion in <spec.md>
and the principles in <constitution.md / AGENTS.md>.
Return PASS, FAIL or UNVERIFIED for each criterion and cite the evidence (file, line, test name, output).
Do not edit files.
```

## 8. Fix accidental drift
```
<AC-003> and <AC-006> are authoritative. The implementation in <file> does not match them.
Correct the implementation. Preserve the public API.
Do not change expected values in tests. If a test must change, explain why before changing it.
Report every changed file.
```

## 9. Impact analysis (requirement change)
```
For decision <D-003> in <decisions.md>, list every artifact that must change
(spec, plan, contracts, tasks, code, tests) and every existing behavior that must remain unchanged.
Stop and ask when a product decision is required. Do not edit files.
```

## 10. Brownfield reconnaissance
```
Map the existing public behavior and constraints of this application.
Do not propose a redesign and do not edit files.
Report endpoints, request and response formats, data representations, persistence,
assumptions, test fixtures, and any undocumented behavior (rules that only exist as repeated code patterns or test names).
```

## 11. Brownfield spec update
```
Update the brownfield specification <spec.md> using <brownfield-context.md>.
Preserve all observed API contracts. Flag contradictions. Do not invent behavior.
```

## 12. Role-scoped agent (multi-agent)
```
Act as the <backend | frontend | test> agent for <system>.
Read these authoritative specifications: <list>. Treat them as authoritative.
Your responsibility is limited to <area>. Do not modify <other areas>. Do not change the specifications.
Analyze first; do not implement yet. Report affected components, required contract changes,
and clarifications needed. Report any conflict between specification and existing code.
```

## 13. Retrieve before generate
```
Before proposing anything, read <registry/path/contract.yaml> and <shared/schema.json> and treat them as authoritative.
Do not invent fields that are not in the specification.
```

## 14. Change proposal review (shared contract)
```
Review the proposal <changes/NNN-name.md>. Read the authoritative specifications it affects.
Do not modify files. Produce an impact analysis: affected components and consumers,
unresolved questions, and whether the proposed concept belongs where the proposal puts it
(e.g. is this a severity or an action?). Do not invent missing business rules.
```
