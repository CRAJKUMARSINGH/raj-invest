import type { Audit, Minor, Trade } from './types';
import { evWithoutBestTrade } from './expectancy';

export function realizedR(netPnl: Minor, dollarRisk: Minor): number {
  if (dollarRisk <= 0) return 0;
  return netPnl / dollarRisk;
}

export function audit(trades: readonly Trade[]): Audit {
  const closed = trades.filter((t) => t.netPnl !== null && t.dollarRisk > 0);
  const n = closed.length;
  if (n === 0) {
    return { n: 0, winRate: 0, netR: 0, profitFactor: null, maxDrawdownR: 0, evWithoutBest: null };
  }

  const rs = closed.map((t) => realizedR(t.netPnl!, t.dollarRisk));
  const wins = rs.filter((r) => r > 0).length;
  const netR = rs.reduce((a, b) => a + b, 0);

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

  return {
    n,
    winRate: wins / n,
    netR,
    profitFactor: loss === 0 ? (gross === 0 ? null : Infinity) : gross / loss,
    maxDrawdownR: maxDd,
    evWithoutBest: evWithoutBestTrade(
      closed.map((t) => t.netPnl!),
      closed[0]!.dollarRisk,
    ),
  };
}

export function invalidationValid(trade: Pick<Trade, 'invalidation'>): boolean {
  return trade.invalidation.trim().length >= 8;
}
