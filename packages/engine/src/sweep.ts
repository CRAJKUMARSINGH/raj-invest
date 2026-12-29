import { minor, type Minor } from './money';
import { SweepError } from './errors';

export const MAX_CELLS = 100;

export interface SweepRequest {
  readonly entry: number;
  readonly unitScale: number;
  readonly costBps: number;
  readonly direction: 'long' | 'short';
  readonly winRate: number;
  readonly stops: readonly number[];
  readonly targets: readonly number[];
  /** Test hook: milliseconds to stall after each row. Defaults to 0. */
  readonly delayMs?: number;
}

/** Throws a coded error before any work starts. */
export function validateSweepRequest(r: SweepRequest): void {
  if (!Number.isFinite(r.entry) || r.entry <= 0) throw new SweepError('bad-input');
  if (!Number.isFinite(r.costBps) || r.costBps < 0 || r.costBps > 10_000)
    throw new SweepError('bad-input');
  if (!Number.isFinite(r.winRate) || r.winRate < 0 || r.winRate > 1)
    throw new SweepError('bad-input');
  if (r.direction !== 'long' && r.direction !== 'short') throw new SweepError('bad-input');
  if (!Number.isInteger(r.unitScale) || r.unitScale <= 0) throw new SweepError('zero-scale');
  if (r.stops.length === 0 || r.targets.length === 0) throw new SweepError('empty-axes');
  if (r.stops.length * r.targets.length > MAX_CELLS) throw new SweepError('over-budget');
  if (r.delayMs !== undefined && (!Number.isFinite(r.delayMs) || r.delayMs < 0))
    throw new SweepError('bad-input');

  const side = r.direction === 'long' ? 1 : -1;
  for (const s of r.stops) if (Math.sign(r.entry - s) !== side) throw new SweepError('bad-input');
  for (const t of r.targets) if (Math.sign(t - r.entry) !== side) throw new SweepError('bad-input');
}

export interface SweepInput {
  readonly entry: Minor;
  readonly unitScale: number;
  readonly costBps: number;
  readonly direction: 'long' | 'short';
  readonly winRate: number;
}

export interface Cell {
  readonly stop: Minor;
  readonly target: Minor;
  readonly rewardRisk: number;
  readonly ev: number;
  readonly breakeven: number;
  readonly belowBreakeven: boolean;
  readonly marginal: boolean;
}

export const MARGINAL_BAND = 0.005;

/** Five stops and five targets, symmetric around entry, ATR-scaled. */
export function sweepAxes(entry: Minor, atr: Minor, unitScale: number) {
  const step = Math.max(unitScale, Math.round(atr / 2 / unitScale) * unitScale);
  const stops = Array.from({ length: 5 }, (_, i) => minor(entry - step * (i + 1)));
  const targets = Array.from({ length: 5 }, (_, i) => minor(entry + step * (i + 2)));
  return { stops, targets };
}

/**
 * One cell. Pure, so it is testable and mutation-checkable without a worker.
 * R-multiples are dimensionless: the unitScale cancels out of rewardRisk.
 */
export function sweepCell(
  input: SweepInput, stop: Minor, target: Minor,
): Cell {
  const risk = Math.abs(input.entry - stop) / input.unitScale;
  const cost = (Math.abs(input.entry) * input.costBps) / 10_000 / input.unitScale;
  const reward = Math.abs(target - input.entry) / input.unitScale - cost;
  const lossPerUnit = risk + cost;

  const rewardRisk = lossPerUnit === 0 ? 0 : reward / lossPerUnit;
  const breakeven = rewardRisk <= -1 ? 1 : 1 / (1 + rewardRisk);
  const ev = input.winRate * rewardRisk - (1 - input.winRate);

  return {
    stop, target, rewardRisk, ev, breakeven,
    belowBreakeven: ev < -MARGINAL_BAND,
    marginal: Math.abs(ev) <= MARGINAL_BAND,
  };
}

/** Row-major, stop outer and target inner, matching the grid index. */
export function* sweepGrid(
  input: SweepInput, stops: readonly Minor[], targets: readonly Minor[],
): Generator<Cell> {
  for (const stop of stops) {
    for (const target of targets) yield sweepCell(input, stop, target);
  }
}
