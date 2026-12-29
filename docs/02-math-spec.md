# Math spec

Source: eight pages of lecture notes. Each section cites its page and pins a
worked example. **These examples are the test fixtures.** Changing a formula
means changing the fixture in the same commit.

Conventions: money in minor units, `unitScale` for fractional instruments,
`floor` on every unit count, `sign = +1` long / `-1` short.

## §1 Risk budget and sizing — page 1

```
B      = E · r
d      = |entry − stop|
c      = costBps / 10_000 · entry
units  = floor( B / (d + c) / unitScale ) · unitScale
```

Direction-agnostic via `abs`. The long-only version silently discarded every
short signal in an earlier Python build — a bug found only by auditing counts.

```ts
export function sizePosition(i: SizingInput): Sizing {
  const d = Math.abs(i.entry - i.stop);
  const c = bpsOf(minor(Math.abs(i.entry)), i.costBps);
  const budget = Math.round(i.equity * i.riskFraction);
  const lossPerUnit = d + c;
  const blank = { ...ZERO_SIZING, riskBudget: budget, priceRisk: d, costPerUnit: c };

  if (d === 0) return { ...blank, skip: 'stop-equals-entry' };
  if (lossPerUnit <= 0 || budget <= 0) return { ...blank, skip: 'empty-budget' };

  const raw = budget / lossPerUnit;
  const units = Math.floor(raw / i.unitScale) * i.unitScale;
  if (units <= 0) return { ...blank, skip: 'rounds-to-zero' };

  return { ...blank, units, notional: units * i.entry, skip: null };
}
```

**Fixture:** `E=25_000_00, r=0.008, entry=50_00, stop=48_50, c=0_10` →
`budget 200_00`, `lossPerUnit 1_60`, `units 125`, `notional 6_250_00`,
`capitalUsedPct 25.0`, `R/R 2.75`, `lossAtStop 200_00`.

**Skip reasons are values, not exceptions** — `stop-equals-entry`,
`empty-budget`, `rounds-to-zero`, `stop-wrong-side`. Every skip is logged.

## §2 True range and ATR — page 2

```
TR  = max(H−L, |H−C₋₁|, |L−C₋₁|)
ATR = (ATR₋₁·(n−1) + TR) / n      seeded with mean(TR₁..TRₙ)
stop = swingLow − buffer·ATR      (short: swingHigh + buffer·ATR)
```

True Wilder smoothing, not an `ewm` approximation. NaN until the seed window
closes so signals never fire on a half-formed indicator.

**Fixture:** entry 105, swingLow 101, ATR 3.40, buffer 0.5 → stop 99.30,
priceRisk 5.70, budget 200 → **34 units**, risked 197.20.

## §3 Drawdown — page 3

```
D = 1 − E/H          required gain = D / (1 − D)
fractional streak:   Eₙ = E₀ · (1 − f)ⁿ
fixed-cash streak:   Eₙ = E₀ − n·B
```

**Fixture:** D 0.20 → required 0.25 (25%). 2% × 10 losses → 20_426.82.

## §4 Expectancy — page 4

```
EV = p·W − (1−p)·L        breakEven = L / (W + L)
```

**Fixtures:** (0.40, 2.5R) → +0.40R. breakEven(2.5) → 28.571%. (0.80, 0.2R) →
**−0.04R** — the high-win-rate trap the UI shows as a red banner.

Best-trade sensitivity deletes the single largest winner and recomputes EV.

## §5 Portfolio — page 5

```
σ²p = wA²σA² + wB²σB² + 2·wA·wB·ρ·σA·σB
openRisk = Σ unitsᵢ · |entryᵢ − stopᵢ|
```

**Fixtures:** openRisk 337_50 = 1.35% of 25_000. ρ=0, σ=2% each, w=0.5 →
1.4142%. Guardrail default 2.0% open risk, breached at 2.0.

Correlation is **not** a loss limit — the UI says so next to the number,
because both legs gap together in a real crash.

## §6 Execution — page 6

Walk the book level by level, best first, `min(remaining, size)`. Throw
`InsufficientLiquidity` on a short book. `costVsMid = Σ(qty·price) − qty·mid`.
Spread in bp = `(ask−bid)/mid · 10_000`.

**Fixture:** buy 150 against `[(100.10,40),(100.20,60),(100.30,100)]` →
avgFill 100.206667, fee 7.5155, costVsMid 31_00, spread 20bp.

## §7 Exits — page 7

`planA` = all units at target, R = (target−entry)·sign / risk.
`planB` = batches `[(price, units)]`, remainder keeps the original stop.
`failedRallyPaths` returns P&L in R for each k where the rally dies after k
batches — the red-ink question the page poses and never answers.

**Fixture:** 100 units, 50→48, target 56 → Plan A **+3.0R**; batches
(52,40)(54,40)(56,20) → Plan B **+1.8R**; failed paths −0.20R / +1.00R / +1.80R.

## §8 Journal — page 8

`realizedR = netPnl / dollarRisk`. Invalidation is **required before entry** —
the store rejects a trade without one. Audit returns n, winRate, netR, PF,
maxDD in R, and `evWithoutBestTrade`.

**Fixture:** `[400,−200,−100,300,−200,100]` over 200 risk → winRate 0.5,
netR +1.5, PF 1.60, maxDD 1.5R.

## Signatures

Every export is `(...readonly inputs) => Result`. No mutation, no clock, no
`Math.random`, no `Date`. Results carry the inputs back so a CSV row is
self-describing.
