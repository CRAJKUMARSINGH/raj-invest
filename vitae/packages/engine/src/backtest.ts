import { bpsOf, minor, type Minor } from './money';
import { sizePosition, type Direction } from './sizing';
import { wilderAtr, type Bar } from './atr';
import { planB, type ExitBatch } from './exits';

/** A candle with open and volume — the backtester needs the next open. */
export interface Candle extends Bar {
  readonly t: number;
  readonly o: Minor;
  readonly v: number;
}

export interface BacktestConfig {
  readonly buffer: number;
  readonly targetR: number;
  readonly atrN: number;
  readonly swingWindow: number;
  readonly slippageBps: number;
  readonly feeBps: number;
  readonly riskFraction: number;
  readonly equity: Minor;
  readonly unitScale: number;
  readonly minTrades: number;
  readonly plan: 'A' | 'B';
  readonly batches?: readonly ExitBatch[];
}

export interface SimRow {
  readonly signalIndex: number;
  readonly direction: Direction;
  readonly entryIndex: number | null;
  readonly entry: Minor | null;
  readonly stop: Minor | null;
  readonly target: Minor | null;
  readonly units: number;
  readonly risk: Minor;
  readonly exitIndex: number | null;
  readonly exit: Minor | null;
  readonly pnl: Minor | null;
  readonly r: number | null;
  readonly skippedReason: string | null;
}

export interface BacktestStats {
  readonly signals: number;
  readonly taken: number;
  readonly netR: number;
  readonly avgR: number;
  readonly winRate: number;
  readonly profitFactor: number | null;
  readonly maxDrawdownR: number;
  readonly bestR: number | null;
  readonly meetsTradeFloor: boolean;
}

export interface BacktestResult {
  readonly rows: readonly SimRow[];
  readonly stats: BacktestStats;
  readonly cancelled: boolean;
}

export interface Hooks {
  readonly shouldCancel?: () => boolean;
  readonly onProgress?: (done: number, total: number) => void;
}

const skip = (
  base: Omit<SimRow, 'skippedReason' | 'exit' | 'exitIndex' | 'pnl' | 'r'>,
  reason: string,
): SimRow => ({
  ...base,
  exitIndex: null,
  exit: null,
  pnl: null,
  r: null,
  skippedReason: reason,
});

export function runBacktest(
  candles: readonly Candle[],
  config: BacktestConfig,
  hooks: Hooks = {},
): BacktestResult {
  const atr = wilderAtr(candles, config.atrN);
  const warmup = Math.max(config.atrN + 1, config.swingWindow + 2) + 1;
  const rows: SimRow[] = [];
  let cancelled = false;

  for (let i = warmup; i < candles.length - 1; i++) {
    if (hooks.shouldCancel?.()) { cancelled = true; break; }
    if (i % 200 === 0) hooks.onProgress?.(i, candles.length);

    const a = atr[i];
    if (a === null) continue;

    const window = candles.slice(i - config.swingWindow, i);
    const highest = Math.max(...window.map((b) => b.h));
    const lowest = Math.min(...window.map((b) => b.l));
    const pad = Math.round(a * config.buffer);
    const close = candles[i]!.c;

    const long = close > highest + pad;
    const short = close < lowest - pad;
    if (!long && !short) continue;

    const direction: Direction = long ? 'long' : 'short';
    const base = {
      signalIndex: i,
      direction,
      units: 0,
      risk: minor(0),
    } as const;

    const open = candles[i + 1]!.o;
    const slip = bpsOf(minor(open), config.slippageBps);
    // DEFECT 1: entry is the NEXT bar's open, never this bar's close.
    const entry = minor(long ? open + slip : open - slip);
    const stop = minor(long ? lowest - pad : highest + pad);

    const sized = sizePosition({
      equity: config.equity,
      riskFraction: config.riskFraction,
      entry,
      stop,
      costBps: config.feeBps + config.slippageBps,
      unitScale: config.unitScale,
      direction,
    });

    if (sized.skip !== null) {
      rows.push(skip({ ...base, entryIndex: i + 1, entry, stop, target: null }, sized.skip));
      continue;
    }

    // Whole units only: Plan B's batch coverage check needs integers, and a
    // floored count can only ever under-risk, never over.
    const units = Math.floor(sized.units);
    if (units <= 0) {
      rows.push(skip({ ...base, entryIndex: i + 1, entry, stop, target: null }, 'rounds-to-zero'));
      continue;
    }
    const risk = minor(Math.round(units * sized.lossPerUnit));

    const priceRisk = Math.abs(entry - stop);
    const target = minor(Math.round(
      long ? entry + config.targetR * priceRisk : entry - config.targetR * priceRisk,
    ));
    const sign = long ? 1 : -1;

    let exitIndex: number | null = null;
    let exit: Minor | null = null;
    let pnl: Minor | null = null;

    if (config.plan === 'B' && config.batches) {
      const staged = planB({ units, entry, stop, target, direction, batches: config.batches });
      pnl = minor(Math.round(staged.pnl));
      exitIndex = i + 1;
      exit = entry;
    } else {
      for (let j = i + 1; j < candles.length; j++) {
        const bar = candles[j]!;
        const stopHit = long ? bar.l <= stop : bar.h >= stop;
        const targetHit = long ? bar.h >= target : bar.l <= target;

        // DEFECT 3: stop is checked before target inside the bar.
        if (stopHit) {
          const raw = minor(long ? Math.min(bar.o, stop) : Math.max(bar.o, stop));
          exit = minor(long ? raw + slip : raw - slip);
          exitIndex = j;
          break;
        }
        if (targetHit) {
          // Fill at target, never better, so Plan A can never exceed targetR.
          exit = target;
          exitIndex = j;
          break;
        }
      }
    }

    if (exitIndex === null || exit === null) {
      rows.push(skip({ ...base, entryIndex: i + 1, entry, stop, target, units, risk }, 'open-at-end'));
      continue;
    }

    if (pnl === null) {
      const fee = minor(Math.round((units * exit * config.feeBps) / 10_000));
      pnl = minor(Math.round((exit - entry) * sign * units - fee));
    }

    rows.push({
      signalIndex: i,
      direction,
      entryIndex: i + 1,
      entry,
      stop,
      target,
      units,
      risk,
      exitIndex,
      exit,
      pnl,
      r: risk > 0 ? pnl / risk : 0,
      skippedReason: null,
    });
  }

  hooks.onProgress?.(candles.length, candles.length);
  return { rows, stats: stats(rows, config.minTrades), cancelled };
}

function stats(rows: readonly SimRow[], minTrades: number): BacktestStats {
  const taken = rows.filter((r) => r.r !== null);
  const rs = taken.map((r) => r.r!);

  let gross = 0;
  let loss = 0;
  for (const r of rs) {
    if (r > 0) gross += r;
    else loss += -r;
  }

  let cum = 0;
  let peak = 0;
  let maxDd = 0;
  for (const r of rs) {
    cum += r;
    peak = Math.max(peak, cum);
    maxDd = Math.max(maxDd, peak - cum);
  }

  const netR = rs.reduce((a, b) => a + b, 0);

  return {
    signals: rows.length,
    taken: taken.length,
    netR,
    avgR: rs.length === 0 ? 0 : netR / rs.length,
    winRate: rs.length === 0 ? 0 : rs.filter((r) => r > 0).length / rs.length,
    profitFactor: loss === 0 ? (gross === 0 ? null : Infinity) : gross / loss,
    maxDrawdownR: maxDd,
    bestR: rs.length === 0 ? null : Math.max(...rs),
    meetsTradeFloor: taken.length >= minTrades,
  };
}

export function trainTestSplit(candles: readonly Candle[], trainPct = 0.7, warmup = 35) {
  const cut = Math.floor(candles.length * trainPct);
  return {
    train: candles.slice(0, cut),
    test: candles.slice(Math.max(0, cut - warmup)),
  };
}

export function bestCells(
  results: readonly { config: BacktestConfig; stats: BacktestStats }[],
) {
  return [...results]
    .filter((r) => r.stats.meetsTradeFloor)
    .sort((a, b) => (b.stats.profitFactor ?? 0) - (a.stats.profitFactor ?? 0));
}
