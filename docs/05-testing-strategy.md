# Testing strategy

## The gate order

Math lands before UI. In CI, `engine-gate` runs on every PR and fails under
95% line coverage in `src/engine/`. UI work cannot merge ahead of a green gate.

## Four tiers

### 1. Fixtures — the notes' own numbers

Every §  in `02-math-spec.md` has a fixture. These are the first tests written
and the last deleted. They encode the notes' arithmetic exactly:

```ts
it('sizes the notes example', () => {
  const s = sizePosition({
    equity: minor(25_000_00), riskFraction: 0.008,
    entry: minor(50_00), stop: minor(48_50),
    costBps: 0, unitScale: 1,
  });
  expect(s.units).toBe(125);
  expect(s.notional).toBe(6_250_00);
  expect(s.lossAtStop).toBe(200_00);
});
```

### 2. Property tests — fast-check

Invariants that must hold for *any* input:

- `lossAtStop ≤ riskBudget` for all sized results
- doubling the stop distance never increases units
- `units` is always a multiple of `unitScale`
- expectancy is monotonic in win rate
- `planA + planB` R at the same target are equal when batches collapse to one
- `requiredRecovery(drawdown)` is always `> drawdown` for `0 < d < 1`

### 3. Golden replays

A fixed 900-bar synthetic candle set with a fixed seed. Backtests run against
it and compare to a committed JSON snapshot. Catches fill-logic drift, which
is where every historical bug lived — three separate "profitable" runs were
later exposed as fill defects.

```ts
it('replays the golden series identically', () => {
  const out = runBacktest(goldenCandles, goldenConfig);
  expect(out.results).toMatchSnapshot();
});
```

### 4. E2E — Playwright

Per screen: happy path, skip path, guardrail breach, keyboard-only, export
round-trip. Axe assertion on each. No network in E2E — candles are intercepted
with `page.route`.

## Rules

- Never `toMatchSnapshot` a money value without also asserting it numerically
- A test that passes for the wrong reason is worse than no test — assert the
  skip reason, not just `units === 0`
- Fixed clock everywhere: `vi.setSystemTime`
- Random only via a seeded generator

## Manual pass before tag

Re-run every §  fixture in the browser and read the numbers against the spec
by eye. Automation pins regression; the eye catches a wrong-but-stable fixture.
