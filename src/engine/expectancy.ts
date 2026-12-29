import type { Minor } from './types';

export function expectancy(p: number, winR: number, lossR: number): number {
  return p * winR - (1 - p) * lossR;
}

export function breakEvenWinRate(lossR: number, winR: number): number {
  if (winR + lossR === 0) return 1;
  return lossR / (winR + lossR);
}

export function profitFactor(netPnls: readonly Minor[]): number | null {
  let gross = 0;
  let loss = 0;
  for (const p of netPnls) {
    if (p > 0) gross += p;
    else loss += -p;
  }
  if (loss === 0) return gross === 0 ? null : Infinity;
  return gross / loss;
}

/**
 * Deletes the single largest winner and recomputes expectancy from the
 * remaining sample. Null when fewer than two rows remain.
 */
export function evWithoutBestTrade(
  netPnls: readonly Minor[],
  risk: Minor,
): number | null {
  if (netPnls.length < 3 || risk <= 0) return null;

  let bestIdx = 0;
  for (let i = 1; i < netPnls.length; i++) {
    if (netPnls[i]! > netPnls[bestIdx]!) bestIdx = i;
  }

  const rest = netPnls.filter((_, i) => i !== bestIdx);
  const wins = rest.filter((p) => p > 0);
  const losses = rest.filter((p) => p <= 0);
  if (wins.length === 0) return -1;

  const avgWin = wins.reduce<number>((a, b) => a + b, 0) / wins.length / risk;
  const avgLoss = losses.length === 0
    ? 0
    : -losses.reduce<number>((a, b) => a + b, 0) / losses.length / risk;

  return expectancy(wins.length / rest.length, avgWin, avgLoss);
}
