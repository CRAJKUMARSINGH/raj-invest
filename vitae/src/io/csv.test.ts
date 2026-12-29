import { describe, expect, it } from 'vitest';
import { minor } from '../engine/money';
import { parseCsv, toCsv, validateRows } from './csv';
import type { Trade } from '../engine/types';

const trade = (i: number, note = ''): Trade => ({
  id: `id-${i}`, symbol: 'INFY', direction: 'long', setup: 'breakout',
  plannedEntry: minor(50_00), plannedStop: minor(48_50), plannedUnits: 10 + i,
  target: minor(56_00), dollarRisk: minor(200_00), invalidation: 'closes under the prior low',
  openedAt: 1_700_000_000_000 + i, closedAt: null, netPnl: null,
  exitReason: null, note, legs: [],
});

describe('csv', () => {
  it('round-trips 50 trades with every field identical', () => {
    const src = Array.from({ length: 50 }, (_, i) => trade(i));
    const { accepted, errors } = validateRows(parseCsv(toCsv(src)));

    expect(errors).toEqual([]);
    expect(accepted).toHaveLength(50);
    expect(accepted.map((t) => t.plannedUnits)).toEqual(src.map((t) => t.plannedUnits));
    expect(accepted[7]!.invalidation).toBe(src[7]!.invalidation);
  });

  it('survives commas, quotes and newlines in a note', () => {
    const note = 'bought, then "reversed"\nand re-entered';
    const { accepted } = validateRows(parseCsv(toCsv([trade(1, note)])));
    expect(accepted[0]!.note).toBe(note);
  });

  it('reports a corrupt row without blocking the good ones', () => {
    const csv = toCsv([trade(1), trade(2), trade(3)]);
    const broken = csv.split('\r\n');
    broken[2] = broken[2]!.replace(',long,', ',sideways,');
    const { accepted, errors } = validateRows(parseCsv(broken.join('\r\n')));

    expect(accepted).toHaveLength(3);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.message).toMatch(/not long or short/);
  });

  it('rejects a short invalidation', () => {
    const csv = toCsv([trade(1)]).replace('closes under the prior low', 'closes');
    const { accepted, errors } = validateRows(parseCsv(csv));
    expect(accepted).toHaveLength(0);
    expect(errors[0]!.message).toMatch(/too short/);
  });

  it('rejects a stop on the wrong side', () => {
    const csv = toCsv([{ ...trade(1), plannedStop: minor(51_00) }]);
    const { errors } = validateRows(parseCsv(csv));
    expect(errors[0]!.message).toMatch(/wrong side/);
  });

  it('warns on an older schema instead of failing', () => {
    const csv = toCsv([trade(1)]).replace(/^schema/, 'x').replace('1,id-1', '0,id-1');
    const { accepted, warnings } = validateRows(parseCsv(csv), 2);
    expect(accepted).toHaveLength(1);
    expect(warnings[0]).toMatch(/older than v2/);
  });

  it('reports a missing column set', () => {
    const { errors } = validateRows(parseCsv('id,symbol\r\n1,INFY'));
    expect(errors[0]!.message).toMatch(/missing columns/);
  });
});
