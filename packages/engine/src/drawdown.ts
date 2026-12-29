import type { Minor } from './money';

/** D = 1 − E/H, expressed as a fraction of the peak. */
export function drawdown(peak: Minor, equity: Minor): number {
  if (peak <= 0) return 0;
  return 1 - equity / peak;
}

/** Required recovery = D/(1−D). Always exceeds D for 0 < D < 1. */
export function requiredRecovery(d: number): number {
  if (d <= 0) return 0;
  if (d >= 1) return Infinity;
  return d / (1 - d);
}

/** Fractional decay: Eₙ = E₀(1−f)ⁿ. */
export function streakEquity(equity: Minor, fraction: number, n: number): Minor {
  return Math.round(equity * (1 - fraction) ** n) as Minor;
}

/** Fixed-budget decay: Eₙ = E₀ − n·B, floored at zero. */
export function streakEquityFixed(equity: Minor, budget: Minor, n: number): Minor {
  return Math.max(0, equity - budget * n) as Minor;
}

export interface RecoveryRow {
  readonly n: number;
  readonly equity: Minor;
  readonly lossPct: number;
}

export function recoveryTable(
  equity: Minor,
  fraction: number,
  maxN: number,
): readonly RecoveryRow[] {
  return Array.from({ length: maxN + 1 }, (_, n) => {
    const e = streakEquity(equity, fraction, n);
    return { n, equity: e, lossPct: equity > 0 ? (1 - e / equity) * 100 : 0 };
  });
}
