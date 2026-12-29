import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleInbound, runJob, setSink, TIMEOUT_MS, type Outbound } from '../src/worker';
import { MAX_CELLS } from '../src/sweep';

let out: Outbound[] = [];
beforeEach(() => { out = []; setSink((m) => out.push(m)); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const request = {
  entry: 5000, unitScale: 1, costBps: 20, direction: 'long' as const, winRate: 0.4,
  stops: [4900, 4850, 4800, 4750, 4700],
  targets: [5100, 5200, 5300, 5400, 5500],
};

const codes = () => out.filter((m) => m.type === 'sweep.error').map((m: any) => m.code);

describe('validation', () => {
  it('rejects a long whose stop sits above entry', async () => {
    await runJob(1, { ...request, stops: [5100] });
    expect(codes()).toEqual(['bad-input']);
    expect(out.some((m) => m.type === 'sweep.cell')).toBe(false);
  });

  it('rejects a zero unit scale', async () => {
    await runJob(1, { ...request, unitScale: 0 });
    expect(codes()).toEqual(['zero-scale']);
  });

  it('rejects empty axes', async () => {
    await runJob(1, { ...request, stops: [] });
    expect(codes()).toEqual(['empty-axes']);
  });

  it('rejects a grid over the cell budget', async () => {
    await runJob(1, { ...request, stops: Array.from({ length: 25 }, (_, i) => 4900 - i) });
    expect(codes()).toEqual(['over-budget']);
    expect(MAX_CELLS).toBe(100);
  });

  it('rejects a win rate above one', async () => {
    await runJob(1, { ...request, winRate: 1.4 });
    expect(codes()).toEqual(['bad-input']);
  });
});

describe('cancellation', () => {
  it('stops after the row in flight and reports cancelled', async () => {
    const p = runJob(7, request);
    await vi.runAllTimersAsync();
    handleInbound({ type: 'sweep.cancel', jobId: 7 });
    await p;
    const emitted = out.filter((m) => m.type === 'sweep.cell').length;
    expect(emitted).toBeLessThan(25);
    expect(out.at(-1)).toMatchObject({ type: 'sweep.cancelled' });
  });

  it('ignores a cancel for a different job', async () => {
    handleInbound({ type: 'sweep.cancel', jobId: 99 });
    await runJob(7, request);
    expect(out.some((m) => m.type === 'sweep.cancelled')).toBe(false);
  });
});

describe('timeout', () => {
  it('fires the watchdog, reports timeout, and stops emitting', async () => {
    const p = runJob(3, request);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS);
    await p;
    expect(out.some((m) => m.type === 'sweep.timeout')).toBe(true);
    expect(out.some((m) => m.type === 'sweep.done')).toBe(false);
  });

  it('does not fire after a completed job', async () => {
    await runJob(4, { ...request, stops: [4900], targets: [5100] });
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS * 2);
    expect(out.some((m) => m.type === 'sweep.timeout')).toBe(false);
    expect(out.at(-1)).toMatchObject({ type: 'sweep.done' });
  });

  it('ignores a duplicate start for the same job id', async () => {
    const p = runJob(5, request);
    handleInbound({ type: 'sweep.start', jobId: 5, request });
    await vi.runAllTimersAsync();
    await p;
    expect(out.filter((m) => m.type === 'sweep.done')).toHaveLength(1);
  });
});

describe('message guard', () => {
  it('drops malformed inbound messages', () => {
    for (const bad of [null, {}, { type: 'sweep.start' }, { type: 'nope', jobId: 1 },
                       { type: 'sweep.start', jobId: 1, request: {} }]) {
      expect(() => handleInbound(bad)).not.toThrow();
    }
    expect(out).toHaveLength(0);
  });
});
