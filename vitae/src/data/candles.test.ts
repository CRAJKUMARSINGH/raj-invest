import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearCache, DataUnavailable, fetchCandles } from './candles';

const ok = (candles: unknown[]) => ({ ok: true, json: async () => ({ candles }) });
const row = (t: number) => ({ t, o: 100, h: 101, l: 99, c: 100, v: 10 });

describe('fetchCandles', () => {
  beforeEach(() => {
    clearCache();
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('normalises and sorts ascending', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ok([row(3), row(1), row(2)])));
    const { candles, stale } = await fetchCandles('BTCUSDT', 0, 10);
    expect(candles.map((c) => c.t)).toEqual([1, 2, 3]);
    expect(stale).toBe(false);
  });

  it('serves from cache inside the freshness window', async () => {
    const spy = vi.fn(async () => ok([row(1)]));
    vi.stubGlobal('fetch', spy);

    await fetchCandles('BTCUSDT', 0, 10);
    vi.advanceTimersByTime(60_000);
    await fetchCandles('BTCUSDT', 0, 10);

    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('returns stale candles rather than throwing when the refetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ok([row(1)])));
    await fetchCandles('BTCUSDT', 0, 10);

    vi.advanceTimersByTime(10 * 60_000);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 502 })));

    const res = await fetchCandles('BTCUSDT', 0, 10);
    expect(res.stale).toBe(true);
    expect(res.candles).toHaveLength(1);
  });

  it('throws DataUnavailable with no cache and a bad status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 502 })));
    await expect(fetchCandles('BTCUSDT', 0, 10)).rejects.toBeInstanceOf(DataUnavailable);
  });

  it('rejects a malformed symbol before fetching', async () => {
    const spy = vi.fn();
    vi.stubGlobal('fetch', spy);
    await expect(fetchCandles('a b', 0, 10)).rejects.toBeInstanceOf(DataUnavailable);
    expect(spy).not.toHaveBeenCalled();
  });

  it('drops rows with h < l and rows with non-finite fields', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ok([
      row(1),
      { t: 2, o: 100, h: 98, l: 99, c: 100, v: 1 },
      { t: 3, o: 100, h: 101, l: 99, c: 'x', v: 1 },
    ])));
    const { candles } = await fetchCandles('BTCUSDT', 0, 10);
    expect(candles).toHaveLength(1);
  });
});
