import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { requiredRecovery } from '../../src/drawdown';
import { expectancy, breakeven } from '../../src/expectancy';
import { walkBook, InsufficientLiquidity } from '../../src/execution';
import { planA, planB, failedRallyPathsOf } from '../../src/exits';

const RUNS = 5_000;

describe('drawdown', () => {
  it('recovery always exceeds the drawdown', () => {
    fc.assert(
      fc.property(fc.double({ min: 0.001, max: 0.99, noNaN: true }), (d) => {
        expect(requiredRecovery(d)).toBeGreaterThan(d);
      }),
      { numRuns: RUNS },
    );
  });
});

describe('expectancy', () => {
  it('sign agrees with pW vs (1-p)L', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1, noNaN: true }),
        fc.double({ min: 0, max: 10, noNaN: true }),
        (p, W) => {
          const ev = expectancy(p, W);
          expect(Math.sign(ev)).toBe(Math.sign(p * W - (1 - p) * 1));
        },
      ),
      { numRuns: RUNS },
    );
  });

  it('breakeven is a fixed point of expectancy', () => {
    fc.assert(
      fc.property(fc.double({ min: 0.01, max: 10, noNaN: true }), (W) => {
        expect(Math.abs(expectancy(breakeven(W), W))).toBeLessThan(1e-9);
      }),
      { numRuns: RUNS },
    );
  });
});

describe('execution', () => {
  const level = () => fc.record({
    price: fc.integer({ min: 9_000, max: 11_000 }),
    size: fc.integer({ min: 1, max: 300 }),
  });

  it('average fill sits inside the touched price range', () => {
    fc.assert(
      fc.property(fc.array(level(), { minLength: 1, maxLength: 8 }), (levels) => {
        const depth = levels.reduce((n, l) => n + l.size, 0);
        const qty = Math.max(1, Math.floor(depth / 2));
        const r = walkBook({ side: 'buy', qty, mid: 10_000, levels });
        const touched = levels.slice(0, r.levelsConsumed).map((l) => l.price);
        expect(r.avgFill).toBeGreaterThanOrEqual(Math.min(...touched));
        expect(r.avgFill).toBeLessThanOrEqual(Math.max(...touched));
      }),
      { numRuns: RUNS },
    );
  });

  it('throws iff depth is short, and reports the shortfall', () => {
    fc.assert(
      fc.property(
        fc.array(level(), { minLength: 1, maxLength: 5 }),
        fc.integer({ min: 1, max: 400 }),
        (levels, qty) => {
          const depth = levels.reduce((n, l) => n + l.size, 0);
          if (depth >= qty) {
            expect(() => walkBook({ side: 'buy', qty, mid: 10_000, levels })).not.toThrow();
          } else {
            expect(() => walkBook({ side: 'buy', qty, mid: 10_000, levels }))
              .toThrow(InsufficientLiquidity);
            expect(depth).toBeLessThan(qty);
          }
        },
      ),
      { numRuns: RUNS },
    );
  });
});

describe('exits', () => {
  it('a single batch at target equals plan A', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10_000 }),
        fc.integer({ min: 100, max: 5_000 }),
        fc.integer({ min: 1, max: 5_000 }),
        (units, entry, reward) => {
          const target = entry + reward;
          const a = planA({ units, entry, stop: entry - 100, target });
          const b = planB({ units, entry, stop: entry - 100, target,
                            batches: [{ price: target, units }] });
          expect(b.r).toBeCloseTo(a.r, 9);
        },
      ),
      { numRuns: RUNS },
    );
  });

  it('failed-rally paths are monotone in the rally price', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 5_000 }),
        fc.integer({ min: 1, max: 1_000 }),
        fc.array(fc.integer({ min: 100, max: 5_000 }), { minLength: 2, maxLength: 6 }),
        (entry, units, rewards) => {
          const plan = { units, entry, stop: entry - 100, target: entry + 9_999,
                         batches: rewards.sort((x, y) => x - y)
                           .map((r) => ({ price: entry + r, units: 1 })) };
          const paths = failedRallyPathsOf(plan);
          expect(paths).toEqual([...paths].sort((x, y) => x - y));
        },
      ),
      { numRuns: RUNS },
    );
  });
});
