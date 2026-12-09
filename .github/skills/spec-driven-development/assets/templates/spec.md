# Spec: <feature name>

Status: Draft | Approved for planning
Owner (intent): <product owner> · Last updated: <YYYY-MM-DD>
Related: [plan](plan.md) · [tasks](tasks.md) · [decisions](decisions.md)

## Problem
<One short paragraph in the requester's words.>

## Scope

| | |
|---|---|
| **In scope** | <concrete capabilities> |
| **Out of scope** | <tempting things explicitly excluded, e.g. email delivery, recurrence, role admin> |
| **Actors** | <who/what uses it> |
| **Inputs** | <data in> |
| **Outputs** | <observable results> |
| **Assumptions** | <fixed lists, time zone, units, environment> |

## Glossary
| Term | Definition |
|---|---|
| <vague word, e.g. "close"> | <precise meaning, e.g. 0–3 working days before the effective due date> |

## Functional requirements
- **FR-001** THE SYSTEM SHALL <observable behavior>.
- **FR-00x** THE SYSTEM SHALL NOT <tempting addition>.

## Edge cases
- **EC-001** <inside of boundary>
- **EC-002** <outside of boundary (pair with EC-001)>
- **EC-00x** <invalid input, empty, duplicates, non-working days, time zones…>

## Non-functional requirements
- **NFR-001** <measurable constraint, stated as behavior, e.g. "current date must be controllable in tests">
- **NFR-002** <format, e.g. dates as ISO-8601; errors as Problem Details>

## Acceptance criteria (EARS)
- **AC-001** WHEN <trigger>, THE SYSTEM SHALL <response>.
- **AC-002** IF <invalid condition>, THEN THE SYSTEM SHALL <error response>.
- **AC-003** WHILE <state>, WHEN <trigger>, THE SYSTEM SHALL <response>.

## Test outline
| AC | Setup | Action | Expected observable result |
|---|---|---|---|
| AC-001 | | | |

## Open questions
- [ ] <question> – owner: <who>
