import type { Minor } from './money';

/** EV = p·W − (1−p)·L, in R. */
export function expectancy(p: number, winR: number, lossR = 1): number {
  return p * winR - (1 - p) * lossR;
}

/** Break-even win rate = L/(W+L). */
export function breakeven(winR: number, lossR = 1): number {
  if (winR + lossR === 0) return 1;
  return lossR / (winR + lossR);
}

export const breakEvenWinRate = (lossR: number, winR: number) =>
  winR + lossR === 0 ? 1 : lossR / (winR + lossR);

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
 * Expectancy of the sample with the single largest winner deleted, in R.
 * Null under two remaining samples or a non-positive risk unit.
 */
export function evWithoutBestTrade(
  netPnls: readonly Minor[],
  dollarRisk: Minor,
): number | null {
  if (netPnls.length < 3 || dollarRisk <= 0) return null;

  let best = 0;
  for (let i = 1; i < netPnls.length; i++) {
    if (netPnls[i]! > netPnls[best]!) best = i;
  }
  const rest = netPnls.filter((_, i) => i !== best).map((p) => p / dollarRisk);
  return rest.reduce((a, b) => a + b, 0) / rest.length;
}
