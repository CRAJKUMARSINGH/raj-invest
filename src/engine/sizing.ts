import { bpsOf, minor } from './money';
import type {
  Minor,
  Sizing,
  SizingInput,
  SkipReason,
  WidenRow,
} from './types';

const ZERO_SIZING: Sizing = {
  riskBudget: minor(0),
  priceRisk: minor(0),
  costPerUnit: minor(0),
  lossPerUnit: minor(0),
  units: 0,
  notional: minor(0),
  capitalUsedPct: 0,
  rewardRisk: null,
  lossAtStop: minor(0),
  skip: null,
};

export function sizePosition(input: SizingInput): Sizing {
  const scale = Math.max(1, input.unitScale);
  const priceRisk = minor(Math.abs(input.entry - input.stop));
  const budget = minor(Math.max(0, Math.round(input.equity * input.riskFraction)));
  const costPerUnit = bpsOf(minor(Math.abs(input.entry)), Math.max(0, input.costBps));
  const lossPerUnit = minor(priceRisk + costPerUnit);

  const blank: Sizing = {
    ...ZERO_SIZING,
    riskBudget: budget,
    priceRisk,
    costPerUnit,
    lossPerUnit,
  };

  const wrongSide =
    (input.direction === 'long' && input.stop >= input.entry) ||
    (input.direction === 'short' && input.stop <= input.entry);

  if (priceRisk === 0) return { ...blank, skip: 'stop-equals-entry' };
  if (wrongSide) return { ...blank, skip: 'stop-wrong-side' };
  if (budget <= 0 || lossPerUnit <= 0) return { ...blank, skip: 'empty-budget' };

  const units = Math.floor(budget / lossPerUnit / scale) * scale;
  if (units <= 0) return { ...blank, skip: 'rounds-to-zero' };

  const notional = minor(units * input.entry);
  const lossAtStop = minor(units * lossPerUnit);

  const reward = input.target === undefined
    ? null
    : Math.abs(input.target - input.entry);

  return {
    ...blank,
    units,
    notional,
    lossAtStop,
    capitalUsedPct: input.equity > 0 ? (notional / input.equity) * 100 : 0,
    rewardRisk: reward === null ? null : reward / priceRisk,
    skip: null,
  };
}

export interface StopCheck {
  readonly lossAtStop: Minor;
  readonly pctOfEquity: number;
}

export function checkAtStop(
  units: number,
  entry: Minor,
  stop: Minor,
  equity: Minor,
): StopCheck {
  const lossAtStop = minor(Math.abs(units * (entry - stop)));
  return {
    lossAtStop,
    pctOfEquity: equity > 0 ? (lossAtStop / equity) * 100 : 0,
  };
}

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

export function describeSkip(reason: SkipReason): string {
  switch (reason) {
    case 'stop-equals-entry':
      return 'Stop equals entry, so there is no distance to size against.';
    case 'empty-budget':
      return 'Risk budget is zero. Check equity and risk percent.';
    case 'rounds-to-zero':
      return 'The budget is smaller than one unit at this stop distance.';
    case 'stop-wrong-side':
      return 'The stop is on the wrong side of entry for this direction.';
  }
}
