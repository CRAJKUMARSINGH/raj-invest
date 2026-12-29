import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { minor } from '../money';
import { sizePosition } from '../sizing';
import type { SizingInput } from '../types';

const arb: fc.Arbitrary<SizingInput> = fc
  .record({
    equity: fc.integer({ min: 0, max: 100_000_000 }),
    riskBps: fc.integer({ min: 0, max: 500 }),
    entry: fc.integer({ min: 1, max: 10_000_000 }),
    risk: fc.integer({ min: 1, max: 100_000 }),
    costBps: fc.integer({ min: 0, max: 200 }),
    unitScale: fc.constantFrom(1, 100, 1e8),
  })
  .map((r) => ({
    equity: minor(r.equity),
    riskFraction: r.riskBps / 10_000,
    entry: minor(r.entry),
    stop: minor(Math.max(1, r.entry - r.risk)),
    costBps: r.costBps,
    unitScale: r.unitScale,
    direction: 'long' as const,
  }));

const RUNS = 5_000;

describe('sizing invariants', () => {
  it('never risks more than the budget', () => {
    fc.assert(
      fc.property(arb, (input) => {
        const s = sizePosition(input);
        expect(s.lossAtStop).toBeLessThanOrEqual(s.riskBudget);
      }),
      { numRuns: RUNS },
    );
  });

  it('never increases units when the stop widens', () => {
    fc.assert(
      fc.property(arb, fc.integer({ min: 1, max: 50_000 }), (input, extra) => {
        const wide = sizePosition({ ...input, stop: minor(Math.max(1, input.stop - extra)) });
        expect(wide.units).toBeLessThanOrEqual(sizePosition(input).units);
      }),
      { numRuns: RUNS },
    );
  });

  it('always returns units as a multiple of unitScale', () => {
    fc.assert(
      fc.property(arb, (input) => {
        expect(sizePosition(input).units % input.unitScale).toBe(0);
      }),
      { numRuns: RUNS },
    );
  });

  it('sets a skip reason exactly when units is zero', () => {
    fc.assert(
      fc.property(arb, (input) => {
        const s = sizePosition(input);
        if (s.units === 0) expect(s.skip).not.toBeNull();
        else expect(s.skip).toBeNull();
      }),
      { numRuns: RUNS },
    );
  });

  it('never throws and never emits NaN', () => {
    fc.assert(
      fc.property(arb, (input) => {
        const s = sizePosition(input);
        expect(Number.isNaN(s.units)).toBe(false);
        expect(Number.isNaN(s.lossAtStop)).toBe(false);
        expect(Number.isNaN(s.notional)).toBe(false);
        expect(Number.isFinite(s.capitalUsedPct)).toBe(true);
      }),
      { numRuns: RUNS },
    );
  });

  it('is monotone in risk fraction', () => {
    fc.assert(
      fc.property(arb, fc.integer({ min: 1, max: 400 }), (input, bumpBps) => {
        const bigger = sizePosition({
          ...input,
          riskFraction: input.riskFraction + bumpBps / 10_000,
        });
        expect(bigger.units).toBeGreaterThanOrEqual(sizePosition(input).units);
      }),
      { numRuns: RUNS },
    );
  });
});
