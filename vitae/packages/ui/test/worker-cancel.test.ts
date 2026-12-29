import { describe, expect, it, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

class FakeWorker {
  static last: FakeWorker;
  listeners: ((e: MessageEvent) => void)[] = [];
  posted: unknown[] = [];
  terminated = false;
  constructor() { FakeWorker.last = this; }
  addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
  postMessage(m: unknown) { this.posted.push(m); }
  terminate() { this.terminated = true; }
  emit(m: unknown) { this.listeners.forEach((f) => f({ data: m } as MessageEvent)); }
}

vi.stubGlobal('Worker', FakeWorker);

it('terminates the worker on unmount', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { unmount } = renderHook(() => useSweep());
  const w = FakeWorker.last;
  unmount();
  expect(w.terminated).toBe(true);
});

it('ignores cells from a cancelled job', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  const w = FakeWorker.last;
  act(() => result.current.cancel());
  const staleJob = 1;
  act(() => w.emit({ type: 'sweep.cell', jobId: staleJob, index: 0,
                     cell: { ev: 1, stop: 1, target: 2, rewardRisk: 1,
                             breakeven: 0.5, belowBreakeven: false, marginal: false } }));
  expect(result.current.cells).toHaveLength(0);
  expect(result.current.status).toBe('idle');
});

it('discards malformed messages', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  const w = FakeWorker.last;
  act(() => w.emit({ type: 'sweep.cell' }));
  act(() => w.emit({ type: 'nonsense', jobId: 1 }));
  act(() => w.emit(null));
  expect(result.current.cells).toHaveLength(0);
});

it('moves to ready on done', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  act(() => FakeWorker.last.emit({ type: 'sweep.done', jobId: 1 }));
  await waitFor(() => expect(result.current.status).toBe('ready'));
});
