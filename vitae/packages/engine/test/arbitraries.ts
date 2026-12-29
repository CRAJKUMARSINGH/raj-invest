import fc from 'fast-check';
import type { SizingInput } from '../src/sizing';
import { minor, type Minor } from '../src/money';

/** Prices in a plausible band, always safe integers. */
export const price = (): fc.Arbitrary<Minor> =>
  fc.integer({ min: 100, max: 5_000_000 }).map(minor);

export const unitScale = (): fc.Arbitrary<number> =>
  fc.constantFrom(1, 1, 1, 10, 1_000, 100_000_000);

export const riskFraction = (): fc.Arbitrary<number> =>
  fc.double({ min: 0.0001, max: 0.05, noNaN: true, noDefaultInfinity: true });

/** Well-formed long: stop strictly below entry. */
export const validLong = (): fc.Arbitrary<SizingInput> =>
  fc.tuple(price(), price(), riskFraction(), unitScale(), fc.integer({ min: 0, max: 60 }))
    .chain(([entry, stopRaw, riskFraction, unitScale, costBps]) => {
      const stop = minor(Math.max(1, Math.min(stopRaw, entry - 1)));
      return fc.record({
        equity: fc.integer({ min: 100_000, max: 500_000_000 }).map(minor),
        riskFraction: fc.constant(riskFraction),
        entry: fc.constant(entry),
        stop: fc.constant(stop),
        costBps: fc.constant(costBps),
        unitScale: fc.constant(unitScale),
        direction: fc.constant('long' as const),
      });
    });

/** Any shape, including wrong side and equal prices. */
export const anySizing = (): fc.Arbitrary<SizingInput> =>
  fc.record({
    equity: fc.integer({ min: 0, max: 500_000_000 }).map(minor),
    riskFraction: fc.double({ min: 0, max: 0.05, noNaN: true }),
    entry: price(),
    stop: price(),
    costBps: fc.integer({ min: 0, max: 60 }),
    unitScale: unitScale(),
    direction: fc.constantFrom('long' as const, 'short' as const),
    target: fc.option(price(), { nil: undefined }),
  });
