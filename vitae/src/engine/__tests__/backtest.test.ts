import { describe, expect, it } from 'vitest';
import { runBacktest } from '../backtest';
import type { BacktestConfig } from '../backtest';
import { minor } from '../money';
import type { Bar } from '../types';

const lcg = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1_664_525 + 1_013_904_223) >>> 0;
    return s / 2 ** 32;
  };
};

function series(seed: number, n = 900, drift = 0.4): readonly Bar[] {
  const rnd = lcg(seed);
  let price = 10_000;
  const out: Bar[] = [];
  for (let i = 0; i < n; i++) {
    const shock = (rnd() - 0.5) * 120 + drift * Math.sin(i / 17) * 40;
    const o = price;
    const c = Math.max(500, price + shock);
    const h = Math.max(o, c) + rnd() * 40;
    const l = Math.min(o, c) - rnd() * 40;
    out.push({ t: i, o: minor(Math.round(o)), h: minor(Math.round(h)), l: minor(Math.round(l)), c: minor(Math.round(c)), v: 1_000 });
    price = c;
  }
  return out;
}

const config = (over: Partial<BacktestConfig> = {}): BacktestConfig => ({
  buffer: 0.5,
  targetR: 2.75,
  atrN: 14,
  swingWindow: 20,
  slippageBps: 5,
  feeBps: 5,
  riskFraction: 0.008,
  equity: minor(25_000_00),
  unitScale: 1,
  minTrades: 10,
  plan: 'A',
  ...over,
});

const golden = series(20260101);

describe('defect 1 — entry is never the signal close', () => {
  it('enters at the next bar open plus adverse slippage', () => {
    const { rows } = runBacktest(golden, config());
    const taken = rows.filter((r) => r.entry !== null);

    expect(taken.length).toBeGreaterThan(0);
    for (const row of taken.slice(0, 50)) {
      expect(row.entryIndex).toBe(row.signalIndex + 1);
      expect(row.entry).not.toBe(golden[row.signalIndex]!.c);
    }
  });
});

describe('defect 2 — shorts are never silently dropped', () => {
  it('logs short signals with a realized R on a declining series', () => {
    const falling = series(777, 900, -0.9);
    const { rows, stats } = runBacktest(falling, config());

    const shorts = rows.filter((r) => r.direction === 'short');
    expect(shorts.length).toBeGreaterThan(0);
    expect(shorts.some((r) => r.r !== null)).toBe(true);
    expect(stats.taken).toBeGreaterThan(0);
  });
});

describe('defect 3 — Plan A can never exceed targetR', () => {
  it('caps every taken trade at 2.75R', () => {
    const { rows } = runBacktest(golden, config({ targetR: 2.75 }));
    const taken = rows.filter((r) => r.r !== null);

    expect(taken.length).toBeGreaterThan(0);
    for (const row of taken) expect(row.r!).toBeLessThanOrEqual(2.75 + 1e-9);
  });
});

describe('logging completeness', () => {
  it('gives every row either an R or a skip reason', () => {
    const { rows } = runBacktest(golden, config());
    for (const row of rows) {
      const has = row.r !== null;
      expect(has || row.skippedReason !== null).toBe(true);
      expect(has && row.skippedReason !== null).toBe(false);
    }
  });
});

describe('golden replay', () => {
  it('reproduces the committed result for the fixed series', () => {
    const { stats } = runBacktest(golden, config());
    expect(stats).toMatchSnapshot();
  });
});

describe('cancellation', () => {
  it('stops early and reports cancelled', () => {
    let calls = 0;
    const { cancelled, rows } = runBacktest(golden, config(), {
      shouldCancel: () => ++calls > 40,
    });
    expect(cancelled).toBe(true);
    expect(rows.length).toBeLessThan(40);
  });
});

describe('trade floor', () => {
  it('flags a run under the floor', () => {
    const { stats } = runBacktest(golden, config({ minTrades: 10_000 }));
    expect(stats.meetsTradeFloor).toBe(false);
  });
});
