import { minor, type Minor } from './money';

export interface Bar {
  readonly h: Minor;
  readonly l: Minor;
  readonly c: Minor;
}

export interface TrueRangeInput {
  readonly high: number;
  readonly low: number;
  readonly prevClose: number;
}

export interface DeriveStopInput {
  readonly atr: number;
  readonly swing: number;
  readonly buffer: number;
  readonly direction: 'long' | 'short';
}

/** TR = max(H−L, |H−C₋₁|, |L−C₋₁|). The gap counts. */
export function trueRange(i: TrueRangeInput): Minor {
  return minor(Math.max(
    i.high - i.low,
    Math.abs(i.high - i.prevClose),
    Math.abs(i.low - i.prevClose),
  ));
}

/**
 * Wilder ATR over `Bar[]`. Emits null until the seed window of `period`
 * true ranges has closed, so nothing trades on a half-formed indicator.
 */
export function wilderAtr(bars: readonly Bar[], period = 14): readonly (Minor | null)[] {
  if (period < 1) throw new RangeError('period must be >= 1');
  const out: (Minor | null)[] = [];
  let atr: Minor | null = null;
  let seedSum = 0;

  for (let i = 0; i < bars.length; i++) {
    if (i === 0) {
      out.push(null);
      continue;
    }
    const tr = minor(Math.max(
      bars[i]!.h - bars[i]!.l,
      Math.abs(bars[i]!.h - bars[i - 1]!.c),
      Math.abs(bars[i]!.l - bars[i - 1]!.c),
    ));

    if (atr === null) {
      seedSum += tr;
      if (i === period) {
        atr = minor(Math.round(seedSum / period));
      }
      out.push(atr);
      continue;
    }
    atr = minor(Math.round((atr * (period - 1) + tr) / period));
    out.push(atr);
  }
  return out;
}

/**
 * How many ATR readings `bars` bars can produce at `period`. Null until the
 * seed window closes — the fixture pins the 13-bar/14-period case.
 */
export function atrFromCount(bars: number, period: number): number | null {
  if (!Number.isInteger(bars) || !Number.isInteger(period) || period < 1) return null;
  return bars - 1 >= period ? bars - period : null;
}

/** stop = swing ∓ buffer·ATR. Long stops below the swing, short above it. */
export function deriveStop(i: DeriveStopInput): Minor {
  const pad = Math.round(i.atr * i.buffer);
  return minor(i.direction === 'long' ? i.swing - pad : i.swing + pad);
}

export function atrStop(swing: Minor, atr: Minor, buffer: number, direction: 'long' | 'short'): Minor {
  return deriveStop({ atr, swing, buffer, direction });
}

export const ATR_BUFFERS = [0.5, 1.0, 1.5, 2.0] as const;
