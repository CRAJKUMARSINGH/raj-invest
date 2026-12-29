import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { RiskwrightDb, SCHEMA_VERSION } from './schema';
import type { Trade } from '../engine/types';
import { minor } from '../engine/money';

const trade = (id: string): Trade => ({
  id,
  symbol: 'BTCUSDT',
  direction: 'long',
  setup: 'breakout',
  plannedEntry: minor(100_000_00),
  plannedStop: minor(99_900_00),
  plannedUnits: 3,
  target: minor(100_300_00),
  dollarRisk: minor(300_00),
  invalidation: 'closes back under the range',
  openedAt: 1_700_000_000_000,
  closedAt: null,
  netPnl: null,
  exitReason: null,
  note: '',
});

describe('schema v1', () => {
  let name: string;
  beforeEach(() => {
    name = `t-${crypto.randomUUID()}`;
  });

  it('writes, closes, reopens and reads back identically', async () => {
    const a = new RiskwrightDb(name);
    await a.trades.put({ ...trade('x1'), schema: SCHEMA_VERSION });
    a.close();

    const b = new RiskwrightDb(name);
    const rows = await b.trades.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.plannedEntry).toBe(100_000_00);
    expect(rows[0]!.invalidation).toBe('closes back under the range');
    expect(rows[0]!.schema).toBe(1);
    b.close();
  });

  it('indexes openedAt for ordering', async () => {
    const d = new RiskwrightDb(name);
    await d.trades.bulkPut([
      { ...trade('a'), openedAt: 3, schema: 1 },
      { ...trade('b'), openedAt: 1, schema: 1 },
    ]);
    const ordered = await d.trades.orderBy('openedAt').toArray();
    expect(ordered.map((r) => r.id)).toEqual(['b', 'a']);
    d.close();
  });
});
