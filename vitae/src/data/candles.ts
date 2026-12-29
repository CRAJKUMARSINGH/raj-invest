import type { Bar } from '../engine/types';

export class DataUnavailable extends Error {
  constructor(readonly cause: string) {
    super(`candles unavailable: ${cause}`);
    this.name = 'DataUnavailable';
  }
}

interface Entry {
  readonly candles: readonly Bar[];
  readonly fetchedAt: number;
}

const cache = new Map<string, Entry>();
const STALE_MS = 5 * 60_000;
const TIMEOUT_MS = 10_000;

const keyOf = (symbol: string, from: number, to: number, interval: string) =>
  `${symbol}|${from}|${to}|${interval}`;

export interface CandleResult {
  readonly candles: readonly Bar[];
  readonly stale: boolean;
  readonly fetchedAt: number;
}

export async function fetchCandles(
  symbol: string,
  from: number,
  to: number,
  interval = '1d',
  signal?: AbortSignal,
): Promise<CandleResult> {
  const key = keyOf(symbol, from, to, interval);
  const hit = cache.get(key);

  if (hit && Date.now() - hit.fetchedAt < STALE_MS) {
    return { candles: hit.candles, stale: false, fetchedAt: hit.fetchedAt };
  }

  try {
    const candles = await request(symbol, from, to, interval, signal);
    const entry = { candles, fetchedAt: Date.now() };
    cache.set(key, entry);
    return { candles, stale: false, fetchedAt: entry.fetchedAt };
  } catch (err) {
    if (hit) return { candles: hit.candles, stale: true, fetchedAt: hit.fetchedAt };
    if (err instanceof DataUnavailable) throw err;
    if ((err as Error).name === 'AbortError') throw err;
    throw new DataUnavailable((err as Error).message);
  }
}

async function request(
  symbol: string,
  from: number,
  to: number,
  interval: string,
  signal?: AbortSignal,
): Promise<readonly Bar[]> {
  if (!/^[A-Z0-9._-]{2,20}$/.test(symbol)) {
    throw new DataUnavailable(`bad symbol ${symbol}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  signal?.addEventListener('abort', () => controller.abort(), { once: true });

  try {
    const qs = new URLSearchParams({
      symbol,
      from: String(from),
      to: String(to),
      interval,
    });
    const res = await fetch(`/api/candles?${qs}`, { signal: controller.signal });
    if (!res.ok) throw new DataUnavailable(`http ${res.status}`);

    const body = (await res.json()) as { candles?: unknown };
    if (!Array.isArray(body.candles)) throw new DataUnavailable('malformed body');
    return normalise(body.candles);
  } finally {
    clearTimeout(timer);
  }
}

function normalise(raw: readonly unknown[]): readonly Bar[] {
  const out: Bar[] = [];
  for (const row of raw) {
    if (typeof row !== 'object' || row === null) continue;
    const r = row as Record<string, unknown>;
    const nums = [r.t, r.o, r.h, r.l, r.c, r.v];
    if (!nums.every((n) => Number.isFinite(n))) continue;
    if ((r.h as number) < (r.l as number)) continue;
    out.push({
      t: r.t as number,
      o: r.o as Bar['o'],
      h: r.h as Bar['h'],
      l: r.l as Bar['l'],
      c: r.c as Bar['c'],
      v: r.v as number,
    });
  }
  if (out.length === 0) throw new DataUnavailable('no usable rows');
  return out.sort((a, b) => a.t - b.t);
}

export function clearCache(): void {
  cache.clear();
}
