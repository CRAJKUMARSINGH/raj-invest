import { describe, expect, it } from 'vitest';
import { minor } from '../money';
import { checkAtStop, sizePosition, widenStopTable } from '../sizing';
import type { SizingInput } from '../types';

/**
 * Fixtures are pinned to docs/02-math-spec.md §1.
 * Changing a number here means changing the spec in the same commit.
 *
 * §1 prose fixture: E=25_000_00, r=0.008, entry=50_00, stop=48_50, c=0_10
 *   cost is expressed in the fixture as 0_10 per unit; at entry 50_00 that is
 *   20 bps, so costBps=20 reproduces it exactly.
 */

const base: SizingInput = {
  equity: minor(25_000_00),
  riskFraction: 0.008,
  entry: minor(50_00),
  stop: minor(48_50),
  costBps: 20,
  unitScale: 1,
  direction: 'long',
};

describe('sizePosition — §1 fixture', () => {
  it('sizes the notes example to the decimal', () => {
    const s = sizePosition(base);

    expect(s.riskBudget).toBe(200_00);
    expect(s.priceRisk).toBe(1_50);
    expect(s.costPerUnit).toBe(0_10);
    expect(s.lossPerUnit).toBe(1_60);
    expect(s.units).toBe(125);
    expect(s.notional).toBe(6_250_00);
    expect(s.capitalUsedPct).toBe(25);
    expect(s.lossAtStop).toBe(200_00);
    expect(s.skip).toBeNull();
  });

  it('reports reward/risk from the target', () => {
    // SPEC-ROUNDED: the spec says 2.75; 2.75 x 150 is 412.5 minor units, so a
    // whole-minor target of 5_412 yields 2.7467. The spec rounds it.
    const s = sizePosition({ ...base, target: minor(5_412) });
    expect(s.rewardRisk).toBeCloseTo(2.7467, 4);
  });

  it('returns null rewardRisk when no target is given', () => {
    expect(sizePosition(base).rewardRisk).toBeNull();
  });
});

describe('sizePosition — direction symmetry', () => {
  it('produces identical units for a mirrored short', () => {
    const long = sizePosition(base);
    const short = sizePosition({
      ...base,
      direction: 'short',
      entry: minor(50_00),
      stop: minor(51_50),
    });

    expect(short.units).toBe(long.units);
    expect(short.notional).toBe(long.notional);
    expect(short.lossPerUnit).toBe(long.lossPerUnit);
    expect(short.skip).toBeNull();
  });

  it('skips when the stop is on the wrong side for the direction', () => {
    const long = sizePosition({ ...base, stop: minor(51_50) });
    const short = sizePosition({ ...base, direction: 'short', stop: minor(48_50) });

    expect(long.skip).toBe('stop-wrong-side');
    expect(short.skip).toBe('stop-wrong-side');
    expect(long.units).toBe(0);
  });
});

describe('sizePosition — skip reasons', () => {
  it('skips on stop equal to entry', () => {
    const s = sizePosition({ ...base, stop: minor(50_00) });
    expect(s.skip).toBe('stop-equals-entry');
    expect(s.units).toBe(0);
  });

  it('skips on a zero or negative budget', () => {
    expect(sizePosition({ ...base, riskFraction: 0 }).skip).toBe('empty-budget');
    expect(sizePosition({ ...base, equity: minor(0) }).skip).toBe('empty-budget');
  });

  it('skips when the position rounds to zero units', () => {
    // budget 25 minor, loss per unit 160 -> 0.156 units
    const s = sizePosition({ ...base, equity: minor(25) });
    expect(s.skip).toBe('rounds-to-zero');
    expect(s.units).toBe(0);
  });

  it('keeps the budget and loss fields populated on a skip', () => {
    const s = sizePosition({ ...base, equity: minor(25) });
    expect(s.riskBudget).toBe(0);
    expect(s.lossPerUnit).toBe(1_60);
  });
});

describe('sizePosition — widen stop table', () => {
  it('reproduces the spec table without float drift', () => {
    const rows = widenStopTable(base, [minor(48_50), minor(47_60), minor(46_10)]);

    expect(rows.map((r) => r.units)).toEqual([125, 80, 50]);
    expect(rows.map((r) => r.lossAtStop)).toEqual([200_00, 200_00, 200_00]);
  });

  it('regresses the 49.99999999999999 bug', () => {
    // 200_00 / 400 must be exactly 50, not 49.999... floored to 49.
    const [row] = widenStopTable(base, [minor(46_10)]);
    expect(row!.units).toBe(50);
    expect(row!.units).not.toBe(49);
  });

  it('never increases units as the stop widens', () => {
    const stops = Array.from({ length: 40 }, (_, i) => minor(48_50 - i * 10));
    const units = widenStopTable(base, stops).map((r) => r.units);
    const sorted = [...units].sort((a, b) => b - a);
    expect(units).toEqual(sorted);
  });
});

describe('sizePosition — unitScale', () => {
  it('floors to the instrument unit scale', () => {
    // crypto: 1e8 scale, stop distance 0.10 -> 10_000_000 scaled units per unit
    const s = sizePosition({
      ...base,
      entry: minor(100_000_00),
      stop: minor(99_999_90),
      costBps: 0,
      unitScale: 1e8,
    });

    expect(s.units % 1e8).toBe(0);
    expect(s.units).toBeGreaterThan(0);
  });

  it('skips when the scaled size rounds below one unit', () => {
    const s = sizePosition({
      ...base,
      entry: minor(100_000_00),
      stop: minor(99_999_99),
      costBps: 0,
      unitScale: 1e8,
      riskFraction: 0.0000001,
    });
    expect(s.skip).toBe('rounds-to-zero');
  });
});

describe('checkAtStop', () => {
  it('reports the loss and the equity fraction', () => {
    const c = checkAtStop(125, minor(50_00), minor(48_50), minor(25_000_00));
    expect(c.lossAtStop).toBe(1_87_50);
    expect(c.pctOfEquity).toBeCloseTo(0.75, 6);
  });

  it('is direction agnostic', () => {
    const c = checkAtStop(125, minor(50_00), minor(51_50), minor(25_000_00));
    expect(c.lossAtStop).toBe(1_87_50);
  });
});
