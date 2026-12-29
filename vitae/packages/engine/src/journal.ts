import type { Minor } from './money';
import { evWithoutBestTrade } from './expectancy';

export function realizedR(netPnl: Minor, dollarRisk: Minor): number {
  if (dollarRisk <= 0) return 0;
  return netPnl / dollarRisk;
}

export interface Audit {
  readonly n: number;
  readonly winRate: number;
  readonly netR: number;
  readonly profitFactor: number | null;
  readonly maxDrawdownR: number;
  readonly evWithoutBest: number | null;
}

/**
 * Audit a closed sample. `netPnl` are minor units, `dollarRisk` the per-trade
 * risk in the same units; R is derived, never stored.
 */
export function audit(netPnl: readonly Minor[], dollarRisk: Minor): Audit {
  const n = netPnl.length;
  if (n === 0 || dollarRisk <= 0) {
    return { n: 0, winRate: 0, netR: 0, profitFactor: null, maxDrawdownR: 0, evWithoutBest: null };
  }

  const rs = netPnl.map((p) => realizedR(p, dollarRisk));
  const wins = rs.filter((r) => r > 0).length;
  const netR = rs.reduce((a, b) => a + b, 0);

  let gross = 0;
  let loss = 0;
  for (const p of netPnl) {
    if (p > 0) gross += p;
    else loss += -p;
  }

  let cum = 0;
  let peak = 0;
  let maxDd = 0;
  for (const r of rs) {
    cum += r;
    peak = Math.max(peak, cum);
    maxDd = Math.max(maxDd, peak - cum);
  }

  return {
    n,
    winRate: wins / n,
    netR,
    profitFactor: loss === 0 ? (gross === 0 ? null : Infinity) : gross / loss,
    maxDrawdownR: maxDd,
    evWithoutBest: evWithoutBestTrade(netPnl, dollarRisk),
  };
}

/** Invalidation must be a real sentence, not a placeholder. */
export function invalidationValid(invalidation: string): boolean {
  return invalidation.trim().length >= 8;
}
