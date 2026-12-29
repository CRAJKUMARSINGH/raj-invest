import { describe, expect, it } from 'vitest';
import { minor } from '../money';
import { legPnl, netPnl, realizedR, remainingUnits, isClosed } from '../journal';
import { walkBook } from '../execution';
import type { CloseLeg, Trade } from '../types';

const trade = (legs: CloseLeg[] = []): Trade => ({
  id: 't', symbol: 'INFY', direction: 'long', setup: 'x',
  plannedEntry: minor(50_00), plannedStop: minor(48_50), plannedUnits: 100,
  target: minor(56_00), dollarRisk: minor(200_00), invalidation: 'closes under low',
  openedAt: 1, closedAt: null, netPnl: null, exitReason: null, note: '',
  legs,
});

const leg = (units: number, price: number, fee = 0): CloseLeg => ({
  units, price: minor(price), fee: minor(fee), at: 1, reason: 'manual',
});

describe('fill accounting', () => {
  it('nets a long leg against entry with the fee deducted', () => {
    expect(legPnl(minor(50_00), 'long', leg(40, 52_00, 10))).toBe(40 * 200 - 10);
  });

  it('nets a short leg in the right direction', () => {
    expect(legPnl(minor(50_00), 'short', leg(40, 48_00, 10))).toBe(40 * 200 - 10);
  });

  it('sums partial legs into net P&L', () => {
    const t = trade([leg(40, 52_00), leg(60, 54_00)]);
    expect(netPnl(t)).toBe(40 * 200 + 60 * 400);
  });

  it('derives R from net P&L, not gross', () => {
    const t = trade([leg(100, 52_00, 100)]);
    expect(realizedR(t)).toBeCloseTo((100 * 200 - 100) / 200_00, 6);
  });

  it('tracks remaining units and closure', () => {
    expect(remainingUnits(trade([leg(40, 52_00)]))).toBe(60);
    expect(isClosed(trade([leg(100, 52_00)]))).toBe(true);
    expect(isClosed(trade([leg(99, 52_00)]))).toBe(false);
  });

  it('throws when the book is short', () => {
    expect(() => walkBook(150, [{ price: minor(100), size: 40 }], 0)).toThrow(/short by 110/);
  });
});
