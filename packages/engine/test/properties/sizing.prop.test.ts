import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { sizePosition } from '../../src/sizing';
import { anySizing, price, validLong } from '../arbitraries';
import { minor } from '../../src/money';

const RUNS = 5_000;

describe('sizing invariants', () => {
  it('never risks more than the budget', () => {
    fc.assert(
      fc.property(anySizing(), (input) => {
        const s = sizePosition(input);
        expect(s.lossAtStop).toBeLessThanOrEqual(s.riskBudget);
        expect(s.lossAtStop).toBeGreaterThanOrEqual(0);
      }),
      { numRuns: RUNS },
    );
  });

  it('skip is present exactly when units are zero', () => {
    fc.assert(
      fc.property(anySizing(), (input) => {
        const s = sizePosition(input);
        expect(s.skip !== null).toBe(s.unitsMicro === 0);
      }),
      { numRuns: RUNS },
    );
  });

  it('units are a whole multiple of unitScale', () => {
    fc.assert(
      fc.property(validLong(), (input) => {
        const s = sizePosition(input);
        if (s.skip !== null) return;
        expect(Number.isInteger(s.unitsMicro)).toBe(true);
        // units*unitScale round-trips through a double; allow float slack.
        expect(Math.abs(s.units * input.unitScale - s.unitsMicro))
          .toBeLessThanOrEqual(Math.max(1, s.unitsMicro * 1e-9));
      }),
      { numRuns: RUNS },
    );
  });

  it('notional tracks units within one minor unit', () => {
    fc.assert(
      fc.property(validLong(), (input) => {
        const s = sizePosition(input);
        if (s.skip !== null) return;
        const exact = (s.unitsMicro * input.entry) / input.unitScale;
        expect(Math.abs(s.notional - exact)).toBeLessThanOrEqual(0.5);
      }),
      { numRuns: RUNS },
    );
  });

  it('a wider stop never increases units', () => {
    fc.assert(
      fc.property(
        validLong(),
        fc.integer({ min: 0, max: 2_000 }),
        (input, widen) => {
          const wider = { ...input, stop: minor(Math.max(1, input.stop - widen)) };
          expect(sizePosition(wider).unitsMicro)
            .toBeLessThanOrEqual(sizePosition(input).unitsMicro);
        },
      ),
      { numRuns: RUNS },
    );
  });

  it('is direction-agnostic under mirroring', () => {
    fc.assert(
      fc.property(validLong(), (input) => {
        const mirrored = {
          ...input,
          direction: 'short' as const,
          stop: minor(2 * input.entry - input.stop),
        };
        const a = sizePosition(input);
        const b = sizePosition(mirrored);
        expect(b.unitsMicro).toBe(a.unitsMicro);
        expect(b.notional).toBe(a.notional);
        expect(b.lossAtStop).toBe(a.lossAtStop);
        expect(b.skip).toBe(a.skip);
      }),
      { numRuns: RUNS },
    );
  });

  it('zero cost never loses to a positive cost at the same stop', () => {
    fc.assert(
      fc.property(validLong(), fc.integer({ min: 1, max: 60 }), (input, costBps) => {
        const free = sizePosition({ ...input, costBps: 0 });
        const costed = sizePosition({ ...input, costBps });
        expect(free.unitsMicro).toBeGreaterThanOrEqual(costed.unitsMicro);
      }),
      { numRuns: RUNS },
    );
  });

  it('rewardRisk is null without a target and positive with one', () => {
    fc.assert(
      fc.property(validLong(), price(), (input, target) => {
        expect(sizePosition({ ...input, target: undefined }).rewardRisk).toBeNull();
        const s = sizePosition({ ...input, target });
        if (s.skip !== null) return;
        // A target closer than the round-trip cost has no reward left.
        if (Math.abs(target - input.entry) <= s.costPerUnit) return;
        expect(s.rewardRisk).toBeGreaterThan(0);
      }),
      { numRuns: RUNS },
    );
  });
});
