import { minor } from './money';
import type { Batch, Direction, ExitPlan, Minor } from './types';

const signOf = (d: Direction) => (d === 'long' ? 1 : -1);

function plan(
  entry: Minor,
  stop: Minor,
  units: number,
  direction: Direction,
  legs: readonly Batch[],
): ExitPlan {
  const s = signOf(direction);
  const risk = minor(Math.abs(units * (entry - stop)));
  if (risk <= 0) throw new RangeError('risk must be > 0');

  let pnl = 0;
  for (const leg of legs) pnl += (leg.price - entry) * s * leg.units;

  return { pnl: minor(Math.round(pnl)), r: pnl / risk, risk };
}

export function planA(
  entry: Minor,
  stop: Minor,
  target: Minor,
  units: number,
  direction: Direction,
): ExitPlan {
  return plan(entry, stop, units, direction, [{ price: target, units }]);
}

export function planB(
  entry: Minor,
  stop: Minor,
  units: number,
  direction: Direction,
  batches: readonly Batch[],
): ExitPlan {
  const total = batches.reduce((a, b) => a + b.units, 0);
  if (total !== units) throw new RangeError(`batches cover ${total} of ${units}`);
  return plan(entry, stop, units, direction, batches);
}

/**
 * P&L in R for each k where the rally dies after k batches. The remainder
 * gives back `giveback` beyond the last filled price — the red-ink question
 * page 7 poses and never answers.
 */
export function failedRallyPaths(
  entry: Minor,
  stop: Minor,
  units: number,
  direction: Direction,
  batches: readonly Batch[],
  giveback: Minor,
): readonly ExitPlan[] {
  const s = signOf(direction);
  const risk = minor(Math.abs(units * (entry - stop)));
  if (risk <= 0) throw new RangeError('risk must be > 0');

  return batches.map((_, k) => {
    let pnl = 0;
    let filled = 0;
    for (let i = 0; i < k; i++) {
      const b = batches[i]!;
      pnl += (b.price - entry) * s * b.units;
      filled += b.units;
    }
    const remaining = units - filled;
    if (remaining > 0) {
      const anchor = k === 0 ? entry : batches[k - 1]!.price;
      const exit = minor(anchor - s * giveback);
      pnl += (exit - entry) * s * remaining;
    }
    return { pnl: minor(Math.round(pnl)), r: pnl / risk, risk };
  });
}

export const DEFAULT_GIVEBACK = minor(40);
