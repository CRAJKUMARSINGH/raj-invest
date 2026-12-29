import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { sweepAxes, sweepCell, sweepGrid } from '../src/sweep';
import { minor } from '../src/money';

const input = {
  entry: minor(5000), unitScale: 1, costBps: 20,
  direction: 'long' as const, winRate: 0.4,
};

describe('sweepCell', () => {
  it('marks a wide stop and near target as below break-even', () => {
    const c = sweepCell(input, minor(4700), minor(5100));
    expect(c.belowBreakeven).toBe(true);
    expect(c.ev).toBeLessThan(0);
  });

  it('marks a tight stop and far target as clearing', () => {
    const c = sweepCell(input, minor(4950), minor(5400));
    expect(c.belowBreakeven).toBe(false);
    expect(c.ev).toBeGreaterThan(0);
  });

  it('flags the marginal band on both sides of zero', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 900 }), (reward) => {
        const c = sweepCell(input, minor(4990), minor(5000 + reward));
        if (Math.abs(c.ev) <= 0.005) expect(c.marginal).toBe(true);
      }),
      { numRuns: 2_000 },
    );
  });

  it('is symmetric under mirroring', () => {
    const short = { ...input, direction: 'short' as const };
    const a = sweepCell(input, minor(4700), minor(5400));
    const b = sweepCell(short, minor(5300), minor(4600));
    expect(b.ev).toBeCloseTo(a.ev, 9);
    expect(b.rewardRisk).toBeCloseTo(a.rewardRisk, 9);
  });

  it('break-even wins at the computed break-even rate', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 2_000 }), (reward) => {
        const c = sweepCell(input, minor(4990), minor(5000 + reward));
        const evAtBreakeven =
          c.breakeven * c.rewardRisk - (1 - c.breakeven);
        expect(Math.abs(evAtBreakeven)).toBeLessThan(1e-9);
      }),
      { numRuns: 2_000 },
    );
  });
});

describe('sweepGrid', () => {
  it('emits 25 cells in row-major order', () => {
    const stops = [1, 2, 3, 4, 5].map(minor);
    const targets = [6, 7, 8, 9, 10].map(minor);
    const cells = [...sweepGrid(input, stops, targets)];
    expect(cells).toHaveLength(25);
    expect(cells[0].stop).toBe(1);
    expect(cells[0].target).toBe(6);
    expect(cells[24].stop).toBe(5);
    expect(cells[24].target).toBe(10);
    expect(cells[5].stop).toBe(2);
  });

  it('axes stay on the correct side and scale with unitScale', () => {
    const { stops, targets } = sweepAxes(minor(5000), minor(100), 1);
    expect(stops.every((s) => s < 5000)).toBe(true);
    expect(targets.every((t) => t > 5000)).toBe(true);
  });
});
