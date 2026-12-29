import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { clampLimitPct, LIMIT_MAX, LIMIT_MIN, DEFAULT_LIMIT_PCT } from '../src/guardrail';

describe('clampLimitPct', () => {
  it('always lands inside range with one decimal', () => {
    fc.assert(
      fc.property(fc.double({ min: -100, max: 100, noNaN: true }), (v) => {
        const c = clampLimitPct(v);
        expect(c).toBeGreaterThanOrEqual(LIMIT_MIN);
        expect(c).toBeLessThanOrEqual(LIMIT_MAX);
        expect(Math.round(c * 10)).toBeCloseTo(c * 10, 9);
      }),
      { numRuns: 5_000 },
    );
  });

  it.each([
    [0, LIMIT_MIN], [0.04, LIMIT_MIN], [11, LIMIT_MAX],
    [Infinity, LIMIT_MAX], [-Infinity, LIMIT_MIN],
    [NaN, DEFAULT_LIMIT_PCT], [2.04, 2], [2.06, 2.1],
  ])('%s clamps to %s', (input, expected) => {
    expect(clampLimitPct(input as number)).toBe(expected);
  });

  it('is idempotent', () => {
    fc.assert(
      fc.property(fc.double({ min: -50, max: 50, noNaN: true }), (v) => {
        expect(clampLimitPct(clampLimitPct(v))).toBe(clampLimitPct(v));
      }),
      { numRuns: 5_000 },
    );
  });
});
