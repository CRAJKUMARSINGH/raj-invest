# Math spec

Source: eight pages of notes. Each section pins a fixture from
`packages/engine/fixtures/notes.json`. The fixture file is checksummed in CI —
editing a formula without editing its fixture fails `fixture:check`.

Conventions: money is `Minor` (integer), `unitScale` for fractional
instruments, `floor` at every unit count, `sign = +1` long / `-1` short.

## §1 Sizing — page 1

```
B = E·r   d = |entry−stop|   c = costBps/10_000·entry
units = floor( B/(d+c) / unitScale ) · unitScale
```

Direction-agnostic by `abs`. Skip reasons are return values, never throws:
`stop-equals-entry`, `empty-budget`, `rounds-to-zero`, `stop-wrong-side`.

Fixture `size.basic`: `E 25_000_00, r 0.008, entry 50_00, stop 48_50, c 0_10`
→ budget `200_00`, lossPerUnit `1_60`, units `125`, notional `6_250_00`,
capital `25.0%`, R/R `2.75`, lossAtStop `200_00`.

## §2 ATR and stops — page 2

```
TR = max(H−L, |H−C₋₁|, |L−C₋₁|)
ATR = (ATR₋₁·(n−1) + TR)/n      seed = mean(TR₁..TRₙ)
stop = swingLow − buffer·ATR    short: swingHigh + buffer·ATR
```

True Wilder smoothing, `NaN` until the seed closes.

Fixture `atr.example`: 105 / 101 / 3.40 / 0.5 → stop `99.30`, priceRisk `5.70`,
budget `200_00` → `34` units, risked `197_20`.

## §3 Drawdown — page 3

`D = 1 − E/H` · required `= D/(1−D)` · fractional `Eₙ = E₀(1−f)ⁿ` · fixed
`Eₙ = E₀ − n·B`. Fixture `dd.recovery`: 0.20 → 0.25. Fixture `streak`: 2% ×10
→ `20_426_82`.

## §4 Expectancy — page 4

`EV = pW − (1−p)L` · break-even `= L/(W+L)`.

Fixtures: `(0.40, 2.5)` → `+0.40`; break-even `(2.5)` → `0.285714…`;
`(0.80, 0.2)` → `−0.04` (the trap, rendered as a red banner).
`evWithoutBestTrade` deletes the largest winner; `null` under two samples.

## §5 Portfolio — page 5

`σ²p = wA²σA² + wB²σB² + 2wAwBρσAσB` · `openRisk = Σ unitsᵢ·|entryᵢ−stopᵢ|`.

Fixtures: openRisk `337_50` = `1.35%`; ρ=0 → `1.414214%`. Guardrail default
2.0%. Correlation is not a loss limit and the UI says so.

## §6 Execution — page 6

Walk the book best-first, `min(remaining, size)`, throw
`InsufficientLiquidity(unfilled)`. `costVsMid = Σ(q·p) − q·mid`, spread bp =
`(ask−bid)/mid·10_000`.

Fixture `book.walk`: buy 150 → avgFill `100.206667`, fee `7_5155`, costVsMid
`31_00`, spread `20`.

## §7 Exits — page 7

`planA` = all at target. `planB` = batches `[(price, units)]`, remainder keeps
the original stop. `failedRallyPaths` returns R per batch-failure point.

Fixture `exits.sample`: 100 / 50 / 48 / 56 → A `+3.0R`, B `+1.8R`, paths
`−0.20 / +1.00 / +1.80R`.

## §8 Journal — page 8

`realizedR = netPnl / dollarRisk`, derived never stored. Invalidation required
before entry (store rejects). Audit returns n, winRate, netR, PF, maxDD,
evWithoutBestTrade.

Fixture `journal.audit`: `[400,−200,−100,300,−200,100]` at risk 200 → winRate
`0.5`, netR `1.5`, PF `1.60`, maxDD `1.5R`.

## Invariants (property-tested)

1. `lossAtStop ≤ riskBudget` on every sized result
2. wider stop ⇒ units never increase
3. `units % unitScale === 0`
4. `skip !== null` iff `units === 0`
5. `requiredRecovery(d) > d` for `0 < d < 1`
6. Plan A R equals Plan B R when batches collapse to one at target
7. `walkBook` returns `avgFill` inside the touched price range, or throws

## Purity

No clock, no `Math.random`, no `Date`, no `Intl` in `packages/engine/**`
(lint-enforced). Every export is `(readonly inputs) => Result`, and results
echo their inputs so an export row is self-describing.
