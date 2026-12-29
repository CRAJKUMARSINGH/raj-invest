import { bpsOf, minor, ZERO, type Minor } from './money';

export type Direction = 'long' | 'short';

export type SkipReason =
  | 'stop-equals-entry' | 'empty-budget'
  | 'rounds-to-zero'    | 'stop-wrong-side';

export interface SizingInput {
  readonly equity: Minor;
  readonly riskFraction: number;
  readonly entry: Minor;
  readonly stop: Minor;
  readonly costBps: number;
  readonly unitScale: number;
  readonly direction: 'long' | 'short';
  readonly target?: Minor;
}

export interface Sizing {
  readonly riskBudget: Minor;
  readonly priceRisk: Minor;
  readonly costPerUnit: Minor;
  readonly lossPerUnit: Minor;
  readonly unitsMicro: number;
  readonly units: number;
  readonly notional: Minor;
  readonly capitalUsedPct: number;
  readonly rewardRisk: number | null;
  readonly lossAtStop: Minor;
  readonly skip: SkipReason | null;
}

const EMPTY: Sizing = {
  riskBudget: ZERO, priceRisk: ZERO, costPerUnit: ZERO, lossPerUnit: ZERO,
  unitsMicro: 0, units: 0, notional: ZERO, capitalUsedPct: 0, rewardRisk: null,
  lossAtStop: ZERO, skip: null,
};

export function sizePosition(i: SizingInput): Sizing {
  const d = minor(Math.abs(i.entry - i.stop));
  const c = bpsOf(minor(Math.abs(i.entry)), i.costBps);
  const budget = minor(Math.round(i.equity * i.riskFraction));
  const lossPerUnit = minor(d + c);
  const base: Sizing = {
    ...EMPTY, riskBudget: budget, priceRisk: d, costPerUnit: c, lossPerUnit,
  };

  // Equal-price check precedes the side check, otherwise this branch is dead.
  if (d === 0) return { ...base, skip: 'stop-equals-entry' };

  const wrongSide = i.direction === 'long' ? i.stop > i.entry : i.stop < i.entry;
  if (wrongSide) return { ...base, skip: 'stop-wrong-side' };
  if (lossPerUnit <= 0 || budget <= 0) return { ...base, skip: 'empty-budget' };

  // Integer numerator in micro-units; the single floored quantity.
  const unitsMicro = Math.floor((budget * i.unitScale) / lossPerUnit);
  if (unitsMicro <= 0) return { ...base, skip: 'rounds-to-zero' };

  const notional = minor(Math.round((unitsMicro * i.entry) / i.unitScale));
  const lossAtStop = minor(Math.round((unitsMicro * lossPerUnit) / i.unitScale));
  const rewardRisk =
    i.target === undefined
      ? null
      : (unitsMicro * (Math.abs(i.target - i.entry) - c)) / i.unitScale / budget;

  return {
    ...base, unitsMicro, units: unitsMicro / i.unitScale, notional, lossAtStop,
    rewardRisk, capitalUsedPct: (100 * notional) / i.equity, skip: null,
  };
}

export interface WidenRow {
  readonly stop: Minor;
  readonly units: number;
  readonly lossAtStop: Minor;
  readonly lossPct: number;
  readonly skip: SkipReason | null;
}

/** Size the same setup against a ladder of wider stops. */
export function widenStopTable(
  input: SizingInput,
  stops: readonly Minor[],
): readonly WidenRow[] {
  return stops.map((stop) => {
    const s = sizePosition({ ...input, stop });
    return {
      stop,
      units: s.units,
      lossAtStop: s.lossAtStop,
      lossPct: input.equity > 0 ? (s.lossAtStop / input.equity) * 100 : 0,
      skip: s.skip,
    };
  });
}

export interface StopCheck {
  readonly lossAtStop: Minor;
  readonly pctOfEquity: number;
}

/** Loss if `units` at `entry` are stopped at `stop`, as % of equity. */
export function checkAtStop(
  units: number,
  entry: Minor,
  stop: Minor,
  equity: Minor,
): StopCheck {
  const lossAtStop = minor(Math.abs(Math.round(units * (entry - stop))));
  return {
    lossAtStop,
    pctOfEquity: equity > 0 ? (lossAtStop / equity) * 100 : 0,
  };
}
