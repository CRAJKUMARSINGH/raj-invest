import { minor } from './money';
import { InsufficientLiquidity } from './types';
import type { BookLevel, Fill, Minor } from './types';

export function walkBook(
  qty: number,
  levels: readonly BookLevel[],
  feeBps: number,
): Fill {
  let remaining = qty;
  let notional = 0;

  for (const level of levels) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, level.size);
    notional += take * level.price;
    remaining -= take;
  }

  if (remaining > 0) throw new InsufficientLiquidity(remaining);

  const filled = qty;
  return {
    filled,
    notional: minor(notional),
    avgFill: notional / filled,
    fee: minor(Math.round((notional * feeBps) / 10_000)),
  };
}

export function spreadBps(bid: Minor, ask: Minor): number {
  const mid = (bid + ask) / 2;
  if (mid <= 0) return 0;
  return ((ask - bid) / mid) * 10_000;
}

export function costVsMid(notional: Minor, qty: number, mid: Minor): Minor {
  return minor(Math.round(notional - qty * mid));
}
