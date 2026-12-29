# Week 8 — Backtest worker and honest fills

## Scope

The week where the Python build's three historical defects get encoded as
tests so they cannot come back.

## Deliverables

- `engine/backtest.ts` — signal scan, direction-aware replay, `SimOutcome`
- Fill model: entry at **next bar's open**, adverse slippage, stop checked
  before target within every bar
- `engine/worker.ts` — request/response, progress messages, cancellable
- `ui/screens/Backtest.tsx` — config, progress, result table, R-curve
- `backtest.test.ts` golden replay over the fixed 900-bar series

## Exit criteria

- **Defect 1:** entry is never the signal close — asserted directly
- **Defect 2:** shorts are counted, never silently skipped — assert a known
  short signal appears in the log with a non-null `realizedR`
- **Defect 3:** no trade returns `> 2.75R` on a Plan A run — asserted, since
  an over-cap average was the tell for the inverted target check
- Golden replay matches its committed snapshot exactly

## Tests

- Golden replay snapshot
- Three named defect tests above
- Property: every logged row has either `realizedR` or `skippedReason`
- E2E: start a run, cancel mid-way, results table stays consistent
