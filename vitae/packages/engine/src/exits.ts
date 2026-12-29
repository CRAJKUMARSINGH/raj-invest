export interface ExitBatch {
  readonly price: number;
  readonly units: number;
}

export interface ExitPlanInput {
  readonly units: number;
  readonly entry: number;
  readonly stop: number;
  readonly target: number;
  readonly direction?: 'long' | 'short';
}

export interface ExitPlan {
  readonly pnl: number;
  readonly r: number;
  readonly risk: number;
}

const signOf = (d: 'long' | 'short' | undefined) => (d === 'short' ? -1 : 1);

function riskOf(i: ExitPlanInput): number {
  return Math.abs(i.units * (i.entry - i.stop));
}

/** Plan A: the whole position exits at target. */
export function planA(i: ExitPlanInput): ExitPlan {
  const s = signOf(i.direction);
  const risk = riskOf(i);
  if (risk <= 0) throw new RangeError('risk must be > 0');
  const pnl = (i.target - i.entry) * s * i.units;
  return { pnl, r: pnl / risk, risk };
}

/** Plan B: staged batches; the remainder keeps the original stop. */
export function planB(i: ExitPlanInput & { batches: readonly ExitBatch[] }): ExitPlan {
  const s = signOf(i.direction);
  const risk = riskOf(i);
  if (risk <= 0) throw new RangeError('risk must be > 0');
  const total = i.batches.reduce((a, b) => a + b.units, 0);
  if (total !== i.units) {
    throw new RangeError(`batches cover ${total} of ${i.units}`);
  }
  const pnl = i.batches.reduce(
    (a, b) => a + (b.price - i.entry) * s * b.units, 0);
  return { pnl, r: pnl / risk, risk };
}

/**
 * R for each point where the rally dies after k batches: the filled batches
 * keep their prices, the remainder is stopped out. Returned ascending — the
 * sorted order is the assertion, not an implementation detail.
 */
export function failedRallyPathsOf(
  i: ExitPlanInput & { batches: readonly ExitBatch[] },
): readonly number[] {
  const s = signOf(i.direction);
  const risk = riskOf(i);
  if (risk <= 0) throw new RangeError('risk must be > 0');
  const rs: number[] = [];
  let filled = 0;
  let pnl = 0;
  for (let k = 0; k <= i.batches.length; k++) {
    if (k > 0) {
      const b = i.batches[k - 1]!;
      pnl += (b.price - i.entry) * s * b.units;
      filled += b.units;
    }
    const remaining = i.units - filled;
    const stopPnl = remaining > 0 ? (i.stop - i.entry) * s * remaining : 0;
    rs.push((pnl + stopPnl) / risk);
  }
  return rs.sort((a, b) => a - b);
}
