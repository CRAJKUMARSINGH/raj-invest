import { describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

let constructed = 0;
class FakeWorker {
  static last: FakeWorker;
  listeners: ((e: MessageEvent) => void)[] = [];
  constructor() { constructed += 1; FakeWorker.last = this; }
  addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
  postMessage() {}
  terminate() {}
  emit(m: unknown) { this.listeners.forEach((f) => f({ data: m } as MessageEvent)); }
}
vi.stubGlobal('Worker', FakeWorker);

it('a second start in the same tick spawns no second worker', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  constructed = 0;
  act(() => { result.current.retry(); result.current.retry(); });
  expect(constructed).toBe(1);
});

it('retry works again once the job finished', async () => {
  const { useSweep } = await import('../src/sweep/useSweep');
  const { result } = renderHook(() => useSweep());
  act(() => FakeWorker.last.emit({ type: 'sweep.done', jobId: 1 }));
  constructed = 0;
  act(() => result.current.retry());
  expect(constructed).toBe(1);
});
