import { describe, expect, it } from 'vitest';
import { swingHighs, swingLows } from './levels';
import { minor } from './money';
import type { Bar } from './types';

const bar = (h: number, l: number, i: number): Bar => ({
  t: i,
  o: minor(h),
  h: minor(h),
  l: minor(l),
  c: minor(l),
  v: 1,
});

const series = [
  bar(10, 8, 0), bar(11, 9, 1), bar(12, 10, 2), bar(13, 11, 3), bar(20, 12, 4),
  bar(13, 11, 5), bar(12, 10, 6), bar(11, 9, 7), bar(10, 8, 8),
];

describe('pivots', () => {
  it('finds the single peak', () => {
    expect(swingHighs(series, 3)).toEqual([4]);
  });

  it('finds the single trough', () => {
    const inverted = series.map((b, i) => bar(-b.h, -b.l, i));
    expect(swingLows(inverted, 3)).toEqual([4]);
  });

  it('skips edges where the window is incomplete', () => {
    const found = swingHighs(series, 3);
    expect(found.every((i) => i >= 3 && i <= series.length - 4)).toBe(true);
  });

  it('requires strict dominance, not a tie', () => {
    const flat = Array.from({ length: 7 }, (_, i) => bar(10, 9, i));
    expect(swingHighs(flat, 3)).toEqual([]);
  });

  it('widens the window and drops pivots', () => {
    const saw = [
      ...Array.from({ length: 6 }, (_, i) => bar(10, 9, i)),
      bar(20, 12, 6),
      ...Array.from({ length: 6 }, (_, i) => bar(10, 9, i + 7)),
    ];
    expect(swingHighs(saw, 3)).toEqual([6]);
    expect(swingHighs(saw, 7)).toEqual([6]);
  });

  it('rejects a zero window', () => {
    expect(() => swingHighs(series, 0)).toThrow(/window/);
  });
});
