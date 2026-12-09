# Scaling SDD: multiple agents, services and teams

At scale the problem is not only writing a good spec. It is making sure every person and every agent works from **compatible interpretations** of related specs.

## Distributed spec drift
Components stay plausible locally but stop agreeing globally (e.g. one agent models severity as an enum, another as free strings).

## Multi-agent orchestration
- Give agents **specialized roles** (backend, frontend, test, architect/planner) with bounded responsibility.
- Each agent receives the **minimum authoritative context** for its role. The frontend agent needs the feature spec and API contract, not the backend's history.
- **Handoffs happen through durable artifacts** (specs, contracts, acceptance criteria, implementation summaries), never through a growing shared chat.
- Ask each role to **analyze before implementing** and to list clarifications.
- **Ownership is architecture:** the service that owns a decision computes it; consumers display/consume it and must not recalculate it (otherwise you get a second implementation of the rule and a new drift source).
- The **test agent** gets the spec independently of the implementers. Its job is to check the code against approved intent, not to prove the generated code correct. It must report mismatches first and never weaken criteria or change production code to make tests pass.

Use extra agents only when specialization, context isolation or independent verification adds value. Each agent boundary is another handoff and another chance for inconsistency. For a small change in one place, one well-controlled agent is simpler.

## Constrain the decisions that matter across boundaries
When two agents could reasonably disagree, the spec must decide: allowed values, type and wire representation (e.g. "enum in code, enum name as JSON string, no numeric values"), ordering, and **who owns the computation**. Leave internal details free.

## Spec registry
A discoverable, governed location for shared specifications (start with a git repo or a `spec-registry/` folder). It holds OpenAPI contracts, JSON Schemas, domain definitions, architectural constraints, acceptance criteria and shared vocabulary.

Every entry should have:
- **Identity** – what is it?
- **Version** – which revision is authoritative?
- **Ownership** – who may change it?
- **Discovery** – how do agents find it?
- **Dependencies** – who consumes it?
- **Validation** – is it machine-checkable (OpenAPI / JSON Schema)?

Suggested layout:
```
spec-registry/
  README.md                 # index: id, version, owner, consumers
  shared/                   # cross-service concepts (e.g. severity.schema.json)
  <service-a>/api.yaml
  <service-a>/features/<feature>.md
  <service-b>/api.yaml
```

**Retrieve before you generate.** Retrieve only the relevant entries, not the whole registry.

## Pattern gravity
Models have strong priors toward common patterns (typical REST, naming, error handling). The further your architecture is from those patterns (**atypicality**), the more the model fills gaps with generic choices. Without retrieval you get *a* reasonable contract. With retrieval you get *your* contract. More active constraints in context also spread attention thinner, so decompose: minimal context, minimal invariants, minimal output scope per step.

## Spec-first vs spec-as-source
- **Spec-first:** start from a spec, then drift back to patching code. Eventually code becomes the real truth.
- **Spec-as-source:** the spec stays authoritative for the system's lifetime. Changes start in the spec; affected artifacts are derived or updated from it.
- Regenerate selectively where the relationship is clean: DTOs/interfaces from OpenAPI, validation from schemas, tests from acceptance criteria, docs from contracts. Don't blindly regenerate complex domain logic.
- Anti-pattern: changing a derived artifact first (e.g. adding a value to an enum in code) → two competing truths.

## Governance through CI/CD
Treat generated output as untrusted until it passes **validation gates** ("entropy filters"):
1. Does the spec itself validate (OpenAPI/JSON Schema lint)?
2. Does the implementation conform to the contract (contract/conformance tests)?
3. Do acceptance tests still represent the specified behavior?
4. Are architectural rules preserved (architecture tests)?
5. Are dependent services still compatible (consumer contract tests)?

Prefer validating directly against OpenAPI/JSON Schema instead of hand-copying field lists into tests (that would be another source of truth).

**Constraint adherence vs invariant preservation:** explicit constraints are easy to check; architectural invariants are implicit and cross-cutting. Green tests are not proof the architecture is intact. Architectural drift is an evolution-time phenomenon: v1 compliant, v2 one local deviation, v3 builds on it. Detect early, before a deviation becomes precedent.

When a gate fails, decide which side is authoritative: either the implementation is wrong, or the requirement changed. Never silently change one to match the other.

## Proposal-based change (shared contracts)
1. Write `changes/NNN-<name>.md` (template in assets). A proposal is **not** the spec.
2. Run impact analysis (prompt #14): consumers, affected artifacts, open questions, domain-model fit.
3. **Reconcile** ambiguities at the intent level (e.g. "IMMEDIATE" is not a severity; it is a recommended action → separate concept).
4. Resolve missing business rules in the spec (never inside a code conditional).
5. Update authoritative specs and shared schemas; then plan, per-role implementation, independent tests, gates.

## Control loop
Spec defines intent → implementation realizes it → validation compares → drift? correct/regenerate from spec → requirement changed? governed spec change and run again.

## Adoption path (don't do everything at once)
1. Better specs before AI implementation.
2. Make specs authoritative.
3. Add ownership, versioning and automated validation.
4. Orchestrate agents and services as systems grow.
5. Spec-as-source/regeneration where the spec–artifact mapping is clean.

## Avoid tool lock-in
Keep durable assets portable (Markdown, OpenAPI, JSON Schema, YAML, git history, executable tests). Agent configs, IDE rules and workflow syntax are tool-specific; fine to use, but never the only place where architectural intent lives. Evaluate tools by: explicit specs? retrievable by agents? versioned and reviewable? validatable? CI/CD integration? portable to another environment?
