import { minor, type Minor } from './money';

export class InsufficientLiquidity extends Error {
  constructor(readonly unfilled: number) {
    super(`book short by ${unfilled} units`);
    this.name = 'InsufficientLiquidity';
  }
}

export interface BookLevel {
  readonly price: number;
  readonly size: number;
}

export interface WalkRequest {
  readonly side: 'buy' | 'sell';
  readonly qty: number;
  readonly mid: number;
  readonly levels: readonly BookLevel[];
  readonly feeBps?: number;
}

export interface WalkResult {
  readonly filled: number;
  readonly levelsConsumed: number;
  readonly notional: number;
  readonly avgFill: number;
  readonly fee: Minor;
  readonly costVsMid: number;
  readonly spreadBp: number;
}

/**
 * Walk the book best-first, `min(remaining, size)` per level. Throws
 * InsufficientLiquidity(unfilled) when depth runs out. Invariant: avgFill
 * always sits inside the touched price range.
 */
export function walkBook(req: WalkRequest): WalkResult {
  const { qty, mid, levels } = req;
  const feeBps = req.feeBps ?? 0;
  if (!Number.isFinite(qty) || qty <= 0) throw new RangeError('qty must be > 0');

  // Levels are consumed in the order given — the caller passes them
  // best-first for the side, so the touched prefix is levels[0..consumed].
  const ordered = levels;

  let remaining = qty;
  let notional = 0;
  let consumed = 0;
  let first = Infinity;
  let last = -Infinity;

  for (const level of ordered) {
    if (remaining <= 0) break;
    if (level.size <= 0) continue;
    const take = Math.min(remaining, level.size);
    notional += take * level.price;
    remaining -= take;
    consumed += 1;
    first = Math.min(first, level.price);
    last = Math.max(last, level.price);
  }

  if (remaining > 0) throw new InsufficientLiquidity(remaining);

  const filled = qty;
  return {
    filled,
    levelsConsumed: consumed,
    notional,
    avgFill: notional / filled,
    fee: minor(Math.round((notional * feeBps) / 10_000)),
    costVsMid: notional - qty * mid,
    spreadBp: mid > 0 && Number.isFinite(first) && Number.isFinite(last)
      ? ((last - first) / mid) * 10_000
      : 0,
  };
}
