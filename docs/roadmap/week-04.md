# Week 4 — Portfolio, execution, exits

## Scope

The three modules that make the app more than a calculator. This is the
heaviest math week.

## Deliverables

- `engine/portfolio.ts` — `openRisk`, `openRiskPct`, `twoAssetVol`,
  `portfolioVariance`, `correlationTable`
- `engine/execution.ts` — `walkBook` (throws `InsufficientLiquidity`),
  `spreadBps`, `costVsMid`
- `engine/exits.ts` — `planA`, `planB`, `failedRallyPaths`, both directions
- §5–7 fixtures pinned

## Exit criteria

- §5: openRisk 337_50 = 1.35%; ρ=0 → 1.4142% vol; guardrail trips at 2.0%
- §6: buy 150 → avgFill 100.206667, fee 7.5155, costVsMid 31_00, 20bp
- §7: Plan A +3.0R, Plan B +1.8R, failed paths −0.20 / +1.00 / +1.80R
- `walkBook` throws on a short book with the exact unfilled count

## Tests

- Fixture per value above
- Property: Plan A R equals Plan B R when batches collapse to one at target;
  `failedRallyPaths` last entry equals Plan B's R; variance is symmetric in
  `wA/wB`; `walkBook` never returns `avgFill` outside the touched range
- Fuzz `walkBook` over random books and assert total filled equals `qty` or it
  throws
