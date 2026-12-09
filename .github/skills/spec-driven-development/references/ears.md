# EARS – Easy Approach to Requirements Syntax

EARS gives every acceptance criterion a predictable shape: **when** it applies, **under what condition**, and **what the system must do**. Think of it as a grammar checker for requirements: it doesn't decide if a rule is right, but it makes missing parts visible.

## The five patterns

| Pattern | Keyword | Use for | Shape |
|---|---|---|---|
| Ubiquitous | (none) | Always true | THE SYSTEM SHALL <response> |
| Event-driven | WHEN | Something happens | WHEN <trigger>, THE SYSTEM SHALL <response> |
| State-driven | WHILE | As long as a state holds | WHILE <state>, THE SYSTEM SHALL <response> |
| Unwanted behavior | IF … THEN | Errors, invalid input, exceptions | IF <condition>, THEN THE SYSTEM SHALL <response> |
| Optional feature | WHERE | Only if a feature is included | WHERE <feature is included>, THE SYSTEM SHALL <response> |

Patterns can be combined: `WHILE <state>, WHEN <trigger>, THE SYSTEM SHALL <response>`.

Choose the pattern by meaning: normal behavior that just looks unusual (e.g. a due date on a Saturday rolls forward to Monday) is **WHEN**, not IF/THEN. IF/THEN is for invalid or exceptional cases.

## Bad → good

Bad: `The system should handle deadlines correctly.`
- When? Unknown. Condition? Unknown. What does "correctly" look like? Unknown. Invalid input? Not mentioned.

Bad: `The app should warn users about deadlines.`
Good: `THE SYSTEM SHALL expose an obligation as AT_RISK WHEN its effective due date is between 0 and 3 working days (inclusive) from the current date in Europe/Amsterdam time.`
→ threshold, unit, time zone, observable result. Class design and query strategy stay open.

## Boundary wording

Write boundaries so both sides are unambiguous:
- "between 0 and 3 working days inclusive" (not "three working days", which can be read as "exactly 3" or "after 3 full days").
- Pair criteria: one for the inside of the boundary (3 days → AT_RISK), one for the outside (4 days → ON_TRACK).
- State units (working vs calendar days, hours), time zone, inclusive/exclusive, sort direction (earliest first).

## Example set (domain-neutral shape)

```
AC-001 (event)    WHEN a client creates an item with a valid due date and a non-blank owner,
                  THE SYSTEM SHALL store it with a server-assigned ID and return 201 with the item.
AC-002 (unwanted) IF the due date is invalid OR the owner is blank,
                  THEN THE SYSTEM SHALL reject the request with 400 and a Problem Details body naming the field.
AC-003 (state+event) WHILE an item is open, WHEN its effective due date is 0–3 working days away,
                  THE SYSTEM SHALL report deadlineState=AT_RISK.
AC-004 (event)    WHEN the due date falls on a non-working day,
                  THE SYSTEM SHALL use the next working day as the effective due date.
AC-005 (state)    WHILE the effective due date is more than 3 working days away,
                  THE SYSTEM SHALL report deadlineState=ON_TRACK.
AC-006 (state)    WHILE the effective due date is before the current date,
                  THE SYSTEM SHALL report deadlineState=OVERDUE.
AC-007 (ubiquitous) THE SYSTEM SHALL NOT send notifications.
```

## Test outline per criterion

| AC | Setup (fixed current date) | Action | Expected observable result |
|---|---|---|---|
| AC-003 | today = Mon; due = Thu (3 working days) | GET item | deadlineState=AT_RISK, effectiveDueDate=Thu |
| AC-005 | today = Mon; due = next Fri (4 working days) | GET item | deadlineState=ON_TRACK |

Put the AC ID in the test name (e.g. `AC003_atRisk_whenThreeWorkingDaysLeft`) so a failing test tells you which promise broke.

## Scenarios vs EARS

Given/When/Then scenarios **illustrate** a rule; EARS **states** it precisely. Keep EARS as the authoritative text and let scenarios be examples. Don't let scenario style replace EARS.

## Cost

EARS adds writing overhead. Worth it for rules with legal, financial or safety consequences; possibly not for a one-line change.
