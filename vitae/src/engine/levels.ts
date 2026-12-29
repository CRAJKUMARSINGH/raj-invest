import type { Bar } from './types';

/**
 * Centred-window pivots. A bar is a swing high only if its high is strictly
 * greater than every high in `window` bars either side. Edges are skipped
 * because a centred window is incomplete there.
 */
export function swingHighs(bars: readonly Bar[], window = 3): readonly number[] {
  return pivots(bars, window, (a, b) => a.h > b.h, (b) => b.h);
}

export function swingLows(bars: readonly Bar[], window = 3): readonly number[] {
  return pivots(bars, window, (a, b) => a.l < b.l, (b) => b.l);
}

function pivots(
  bars: readonly Bar[],
  window: number,
  beats: (a: Bar, b: Bar) => boolean,
  _pick: (b: Bar) => number,
): readonly number[] {
  if (window < 1) throw new RangeError('window must be >= 1');
  const out: number[] = [];

  for (let i = window; i < bars.length - window; i++) {
    let ok = true;
    for (let j = i - window; j <= i + window; j++) {
      if (j === i) continue;
      if (!beats(bars[i]!, bars[j]!)) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(i);
  }

  return out;
}
