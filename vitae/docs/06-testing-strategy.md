# Testing strategy

## Gate order

`pnpm verify` is the local mirror of CI. Engine tests land before any UI work
consumes them. `engine-gate` fails the build under 95% line coverage **or**
92% mutation score in `packages/engine/`.

## Tiers

**1. Fixtures.** Every § in the math spec has a JSON fixture asserted by a
parametrised test. `fixture:check` hashes the fixture file; editing math
without editing fixtures fails.

```ts
it.each(fixtures.filter(f => f.group === 'sizing'))('$name', (f) => {
  const s = sizePosition(f.input);
  expect(s.units).toBe(f.expect.units);
  expect(s.lossAtStop).toBe(f.expect.lossAtStop);
  expect(s.skip).toBe(f.expect.skip);
});
```

**2. Properties.** fast-check, 5,000 runs, invariants from the math spec §
"Invariants". Any failure prints a shrunk case.

**3. Mutation.** Stryker on `packages/engine/src/**`, 92% floor, incremental
cache in CI. A surviving mutant is a test that lied.

**4. Golden replay.** Fixed 900-bar synthetic series, fixed seed, snapshot
committed. Catches fill-logic drift — where all three historical defects lived.

**5. Visual regression.** Playwright screenshots per region per breakpoint
(1440, 1024, 768, 375), `toHaveScreenshot` with 0.1% tolerance, baselines in
the PR diff.

**6. E2E.** Per region: happy, skip, breach, keyboard-only, read-only. Candles
intercepted. axe assertion in every spec.

**7. Contract.** Worker messages validated by guard functions; a fixture
round-trips each message shape.

## Rules

- Never snapshot a money value without a numeric assertion beside it
- Assert skip **reasons**, not `units === 0`
- `vi.setSystemTime` everywhere; random only through a seeded generator
- Flake budget: zero. A retried spec is quarantined with an issue within a day
- A test passing for the wrong reason is worse than no test

## Pre-tag manual pass

Every fixture re-read by eye in the browser against the spec. Automation pins
regression; the eye catches a stable wrong number.
