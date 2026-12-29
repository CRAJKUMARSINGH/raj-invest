import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { STALL_MS, HARD_MS } from '../src/sweep/useSweep';

class FakeWorker {
  static last: FakeWorker;
  listeners: ((e: MessageEvent) => void)[] = [];
  terminated = false;
  constructor() { FakeWorker.last = this; }
  addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
  postMessage() {}
  terminate() { this.terminated = true; }
  emit(m: unknown) { this.listeners.forEach((f) => f({ data: m } as MessageEvent)); }
}
vi.stubGlobal('Worker', FakeWorker);

const cell = { type: 'sweep.cell', jobId: 1, index: 0,
  cell: { ev: -0.1, stop: 1, target: 2, rewardRisk: 1, breakeven: 0.5,
          belowBreakeven: true, marginal: false } };

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('reports stalled after the stall window and keeps partials', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  act(() => FakeWorker.last.emit(cell));
  act(() => { vi.advanceTimersByTime(STALL_MS + 500); });
  expect(result.current.status).toBe('stalled');
  expect(result.current.cells).toHaveLength(1);
});

it('recovers from stalled on the next cell', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  act(() => { vi.advanceTimersByTime(STALL_MS + 500); });
  act(() => FakeWorker.last.emit(cell));
  expect(result.current.status).toBe('computing');
});

it('terminates the worker and errors past the hard limit', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  const w = FakeWorker.last;
  act(() => { vi.advanceTimersByTime(HARD_MS + 1_000); });
  expect(w.terminated).toBe(true);
  expect(result.current.status).toBe('error');
  expect(result.current.error).toBe('timeout');
  expect(result.current.incomplete).toBe(true);
});

it('marks partial results incomplete on a coded error', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  act(() => FakeWorker.last.emit(cell));
  act(() => FakeWorker.last.emit({ type: 'sweep.error', jobId: 1, code: 'over-budget' }));
  expect(result.current.cells).toHaveLength(1);
  expect(result.current.incomplete).toBe(true);
  expect(result.current.error).toBe('over-budget');
});

it('clears the watchdog on unmount so no timer leaks', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { unmount } = renderHook(() => useSweep());
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
