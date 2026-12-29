import type { Minor } from './money';
import type { Bar } from './atr';

/** Indices of swing highs: bar i is a high when it beats `window` neighbours. */
export function swingHighs(bars: readonly Bar[], window = 3): readonly number[] {
  const out: number[] = [];
  for (let i = window; i < bars.length - window; i++) {
    const h = bars[i]!.h;
    let ok = true;
    for (let j = i - window; j <= i + window; j++) {
      if (j !== i && bars[j]!.h >= h) { ok = false; break; }
    }
    if (ok) out.push(i);
  }
  return out;
}

export function swingLows(bars: readonly Bar[], window = 3): readonly number[] {
  const out: number[] = [];
  for (let i = window; i < bars.length - window; i++) {
    const l = bars[i]!.l;
    let ok = true;
    for (let j = i - window; j <= i + window; j++) {
      if (j !== i && bars[j]!.l <= l) { ok = false; break; }
    }
    if (ok) out.push(i);
  }
  return out;
}
