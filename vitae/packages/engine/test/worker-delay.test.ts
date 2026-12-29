import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runJob, handleInbound, setSink, TIMEOUT_MS, type Outbound } from '../src/worker';

let out: Outbound[] = [];
beforeEach(() => { out = []; setSink((m) => out.push(m)); vi.useFakeTimers(); });
afterEach(() => vi.useRealTimers());

const request = {
  entry: 5000, unitScale: 1, costBps: 20, direction: 'long' as const, winRate: 0.4,
  stops: [4900, 4850, 4800, 4750, 4700],
  targets: [5100, 5200, 5300, 5400, 5500],
  delayMs: 2_000,
};

it('a stalled job still trips the watchdog', async () => {
  const p = runJob(1, request);
  await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 1);
  await p;
  expect(out.some((m) => m.type === 'sweep.timeout')).toBe(true);
  expect(out.some((m) => m.type === 'sweep.done')).toBe(false);
});

it('rejects a negative delay', async () => {
  await runJob(2, { ...request, delayMs: -1 });
  expect(out).toContainEqual({ type: 'sweep.error', jobId: 2, code: 'bad-input' });
});

it('a cancel arriving during a stall is honoured on the next row', async () => {
  const p = runJob(3, { ...request, delayMs: 100 });
  await vi.advanceTimersByTimeAsync(150);
  const before = out.filter((m) => m.type === 'sweep.cell').length;
  await vi.advanceTimersByTimeAsync(150);
  handleInbound({ type: 'sweep.cancel', jobId: 3 });
  await p;
  expect(out.filter((m) => m.type === 'sweep.cell').length).toBeGreaterThanOrEqual(before);
  expect(out.at(-1)).toMatchObject({ type: 'sweep.cancelled' });
});
