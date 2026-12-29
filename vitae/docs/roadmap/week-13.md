# Week 13 — Post-1.0: scenario save and compare

## Scope

Let a user keep two configurations side by side without re-typing.

## Deliverables

- Named scenarios in `settings` (equity, risk, cost, buffer, target)
- Compare view: two scenarios, unit counts and R/R in parallel columns
- Scenario import/export alongside the journal

## Exit criteria

- Scenarios persist across reload
- Compare view shows the delta in units and in R
- A scenario carrying a deprecated field imports with a warning

## Tests

- Persistence round-trip
- Delta arithmetic fixture
- E2E: save, reload, compare, export
