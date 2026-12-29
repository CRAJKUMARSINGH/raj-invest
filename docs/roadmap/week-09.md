# Week 9 — Sweep and walk-forward

## Scope

Grid search plus the protocol that keeps it honest: chronological split,
optimise on train, freeze, run test once.

## Deliverables

- `engine/sweep.ts` — `sweep`, `trainTestSplit` (chronological, with warmup
  overlap), `walkForward`, `bestCells`
- `ui/screens/Sweep.tsx` — buffer × target grid, PF heatmap, train/test panels
- Frozen-parameter panel that shows test results side by side
- Trade floor (default 10) enforced; cells below it render as `—`, not `0`

## Exit criteria

- Split is chronological — asserted by index, never shuffled
- Warmup overlap present so the test half's first signals aren't NaN-starved
- A cell under the trade floor never reports a PF
- Frozen panel cannot be re-tuned without an explicit "unfreeze" action

## Tests

- Split integrity: `train.index.max() < test.index.max()`, overlap ≥ 35 bars
- Best cell selection deterministic under a fixed seed
- Property: sweep result count equals `buffers × targets × plans`
- E2E: run a sweep on intercepted candles, confirm heatmap cell count
