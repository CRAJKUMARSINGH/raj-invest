# Week 3 — ATR, drawdown, expectancy

## Scope

Three modules in one week because each is short and they share the "cheap to
get subtly wrong" property.

## Deliverables

- `engine/atr.ts` — `trueRange`, `wilderAtr` (seeded, NaN-safe), `atrStop`
- `engine/drawdown.ts` — `drawdown`, `requiredRecovery`, `streakEquity` (both
  fractional and fixed-cash), `recoveryTable`
- `engine/expectancy.ts` — `expectancy`, `breakEvenWinRate`, `profitFactor`,
  `evWithoutBestTrade`
- §2–4 fixtures pinned

## Exit criteria

- §2: stop 99.30, priceRisk 5.70, 34 units, 197.20 risked
- §3: 20% DD → 25% recovery; 2% × 10 → 20_426.82
- §4: (0.40, 2.5R) → +0.40R; break-even 28.571%; (0.80, 0.2R) → −0.04R
- `wilderAtr` emits `NaN` until the seed window closes (asserted)
- `evWithoutBestTrade` returns `null` under two samples, not `0`

## Tests

- One fixture per value above
- Property: expectancy monotone in `p`; `requiredRecovery(d) > d` for `0<d<1`;
  `streakEquity` strictly decreasing in `n`
- Cross-check `wilderAtr` against a hand-computed 20-bar series
- Assert `atrStop` flips sign for `short`
