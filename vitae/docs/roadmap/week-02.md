# Week 2 — Money and sizing

## Scope

The first real math. `sizePosition` and the widen-stop table, direction
agnostic, costs in basis points.

## Deliverables

- `engine/sizing.ts` — `sizePosition`, `checkAtStop`, `widenStopTable`
- Every `SkipReason` path implemented and returning a value, not throwing
- `docs/02-math-spec.md` §1 filled with the formula, the fixture, and the
  long-only bug note
- Property tests in `sizing.prop.test.ts`

## Exit criteria

- §1 fixture green: 125 units, 6_250_00 notional, 200_00 at stop, R/R 2.75
- Long and short at mirrored inputs produce identical unit counts
- Widen table with 48_50 / 47_60 / 46_10 → 125 / 80 / 50 units, monotone down
- 95% line coverage in `sizing.ts`

## Tests

- Fixture per §1
- Properties: `lossAtStop ≤ riskBudget`; wider stop ⇒ fewer or equal units;
  `units % unitScale === 0`; `skip` is non-null exactly when `units === 0`
- Each skip reason asserted by name, not by zero units
- Fuzz 5,000 random input tuples, assert no throw and no `NaN`
