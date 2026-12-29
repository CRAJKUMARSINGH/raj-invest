import { minor } from './money';
import type { Bar, Direction, Minor } from './types';

export function trueRange(prevClose: Minor, high: Minor, low: Minor): Minor {
  return minor(
    Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose)),
  );
}

/**
 * Wilder ATR. Emits null until the seed window closes, so signals never fire
 * on a half-formed indicator. Index 0 is always null.
 */
export function wilderAtr(bars: readonly Bar[], n = 14): readonly (Minor | null)[] {
  if (n < 1) throw new RangeError('n must be >= 1');
  const out: (Minor | null)[] = [];
  let seeded: Minor | null = null;
  let seedSum = 0;

  for (let i = 0; i < bars.length; i++) {
    if (i === 0) {
      out.push(null);
      continue;
    }
    const tr = trueRange(bars[i - 1]!.c, bars[i]!.h, bars[i]!.l);

    if (seeded === null) {
      seedSum += tr;
      if (i === n) {
        seeded = minor(Math.round(seedSum / n));
        out.push(seeded);
      } else {
        out.push(null);
      }
      continue;
    }

    seeded = minor(Math.round((seeded * (n - 1) + tr) / n));
    out.push(seeded);
  }

  return out;
}

export function atrStop(
  swing: Minor,
  atr: Minor,
  buffer: number,
  direction: Direction,
): Minor {
  const pad = minor(Math.round(atr * buffer));
  return direction === 'long' ? minor(swing - pad) : minor(swing + pad);
}

export const ATR_BUFFERS = [0.5, 1.0, 1.5, 2.0] as const;
