import { describe, expect, it } from 'vitest';
import notes from '../../fixtures/notes.json';
import { sizePosition } from '../../src/sizing';
import { deriveStop, trueRange, atrFromCount } from '../../src/atr';

const sizing = notes.fixtures.filter((f) => f.group === 'sizing');

describe('sizing fixtures', () => {
  it.each(sizing)('$name — $note', (f) => {
    const s = sizePosition(f.input as never);
    expect(s.riskBudget).toBe(f.expect.riskBudget);
    expect(s.priceRisk).toBe(f.expect.priceRisk);
    expect(s.costPerUnit).toBe(f.expect.costPerUnit);
    expect(s.lossPerUnit).toBe(f.expect.lossPerUnit);
    expect(s.unitsMicro).toBe(f.expect.unitsMicro);
    expect(s.units).toBeCloseTo(f.expect.units as number, 8);
    expect(s.notional).toBe(f.expect.notional);
    expect(s.lossAtStop).toBe(f.expect.lossAtStop);
    expect(s.skip).toBe(f.expect.skip);
    if (f.expect.rewardRisk === null) expect(s.rewardRisk).toBeNull();
    else expect(s.rewardRisk).toBeCloseTo(f.expect.rewardRisk as number, 9);
    if (f.expect.capitalUsedPct !== undefined)
      expect(s.capitalUsedPct).toBeCloseTo(f.expect.capitalUsedPct, 2);
  });

  it('every skip reason has at least one fixture', () => {
    const reasons = sizing.map((f) => f.expect.skip).filter(Boolean);
    expect(new Set(reasons).size).toBe(4);
  });
});

describe('atr fixtures', () => {
  const atr = notes.fixtures.filter((f) => f.group === 'atr');

  it.each(atr.filter((f) => f.expect.stop !== undefined))('$name', (f) => {
    expect(deriveStop(f.input as never)).toBe(f.expect.stop);
  });

  it('takes the gap in true range', () => {
    const f = atr.find((x) => x.name === 'atr.trueRangeGap')!;
    expect(trueRange(f.input as never)).toBe(f.expect.tr);
  });

  it('returns null before the seed closes', () => {
    const f = atr.find((x) => x.name === 'atr.nullBeforeSeed')!;
    expect(atrFromCount((f.input as { bars: number }).bars, (f.input as { period: number }).period)).toBeNull();
  });
});
