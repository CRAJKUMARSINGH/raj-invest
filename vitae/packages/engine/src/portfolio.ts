import { minor, type Minor } from './money';

export interface Position {
  readonly units: number;
  readonly entry: Minor;
  readonly stop: Minor;
}

/** openRisk = Σ unitsᵢ·|entryᵢ−stopᵢ|. */
export function openRisk(positions: readonly Position[]): Minor {
  let total = 0;
  for (const p of positions) total += Math.abs(p.units * (p.entry - p.stop));
  return minor(total);
}

export function openRiskPct(risk: Minor, equity: Minor): number {
  return equity > 0 ? (100 * risk) / equity : 0;
}

/** σ²p = wA²σA² + wB²σB² + 2wAwBρσAσB */
export function portfolioVariance(
  wA: number, sigmaA: number, wB: number, sigmaB: number, rho: number,
): number {
  return wA ** 2 * sigmaA ** 2 + wB ** 2 * sigmaB ** 2
       + 2 * wA * wB * rho * sigmaA * sigmaB;
}

export function twoAssetVol(
  wA: number, sigmaA: number, wB: number, sigmaB: number, rho: number,
): number {
  return Math.sqrt(Math.max(0, portfolioVariance(wA, sigmaA, wB, sigmaB, rho)));
}

export interface CorrelationRow {
  readonly rho: number;
  readonly volPct: number;
  readonly deltaVsZero: number;
}

export function correlationTable(
  wA: number, sigmaA: number, wB: number, sigmaB: number,
  rhos: readonly number[] = [-0.5, -0.25, 0, 0.25, 0.5, 0.75, 1],
): readonly CorrelationRow[] {
  const base = twoAssetVol(wA, sigmaA, wB, sigmaB, 0) * 100;
  return rhos.map((rho) => {
    const volPct = twoAssetVol(wA, sigmaA, wB, sigmaB, rho) * 100;
    return { rho, volPct, deltaVsZero: volPct - base };
  });
}
