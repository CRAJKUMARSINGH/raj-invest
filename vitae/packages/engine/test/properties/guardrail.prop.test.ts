import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { evaluateGuardrail, HYSTERESIS_PP } from '../../src/guardrail';
import { minor } from '../../src/money';

describe('guardrail hysteresis', () => {
  it('holds breach between limit and limit - hysteresis', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100_000, max: 500_000_000 }),
        fc.double({ min: 0.1, max: 10, noNaN: true }),
        (equity, limitPct) => {
          const limit = Math.round((equity * limitPct) / 100);
          const inside = minor(Math.floor(limit * (1 - HYSTERESIS_PP / limitPct / 2)));
          const g = evaluateGuardrail(inside, minor(equity), limitPct, true);
          expect(g.breach).toBe(true);
          expect(g.openRisk).toBeLessThanOrEqual(limit);
        },
      ),
      { numRuns: 5_000 },
    );
  });

  it('clears below the hysteresis band', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100_000, max: 500_000_000 }),
        fc.double({ min: 0.1, max: 10, noNaN: true }),
        (equity, limitPct) => {
          const limit = Math.round((equity * limitPct) / 100);
          const below = minor(Math.floor(limit * (1 - (2 * HYSTERESIS_PP) / limitPct)));
          expect(evaluateGuardrail(below, minor(equity), limitPct, true).breach).toBe(false);
        },
      ),
      { numRuns: 5_000 },
    );
  });

  it('enters breach above the limit from a clear state', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100_000, max: 500_000_000 }),
        fc.double({ min: 0.1, max: 10, noNaN: true }),
        fc.integer({ min: 1, max: 10_000 }),
        (equity, limitPct, over) => {
          const limit = Math.round((equity * limitPct) / 100);
          expect(evaluateGuardrail(minor(limit + over), minor(equity), limitPct, false).breach)
            .toBe(true);
        },
      ),
      { numRuns: 5_000 },
    );
  });
});
