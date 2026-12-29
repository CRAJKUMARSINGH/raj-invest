import type { Minor } from './money';

export const DEFAULT_LIMIT_PCT = 2.0;
export const HYSTERESIS_PP = 0.1;
export const LIMIT_MIN = 0.1;
export const LIMIT_MAX = 10;
export const LIMIT_WARN = 5;

/** One decimal place, always inside range. NaN falls back to default. */
export function clampLimitPct(value: number): number {
  if (Number.isNaN(value)) return DEFAULT_LIMIT_PCT;
  const rounded = Math.round(value * 10) / 10;
  return Math.min(LIMIT_MAX, Math.max(LIMIT_MIN, rounded));
}

export interface Guardrail {
  readonly openRisk: Minor;
  readonly limit: Minor;
  readonly pct: number;
  readonly limitPct: number;
  readonly headroom: Minor;
  readonly breach: boolean;
}

/**
 * Breach enters at the limit and clears only `HYSTERESIS_PP` below it, so a
 * position sized exactly at the limit cannot flap the meter on every keystroke.
 */
export function evaluateGuardrail(
  openRisk: Minor,
  equity: Minor,
  limitPct: number,
  wasBreached: boolean,
): Guardrail {
  const limit = Math.round((equity * limitPct) / 100) as Minor;
  const pct = equity === 0 ? 0 : (100 * openRisk) / equity;
  const breach = wasBreached ? openRisk > limit * (1 - HYSTERESIS_PP / limitPct) : openRisk > limit;

  return { openRisk, limit, pct, limitPct, headroom: (limit - openRisk) as Minor, breach };
}
