import { minor } from './money';
import { sweepGrid, validateSweepRequest, type Cell, type SweepRequest } from './sweep';
import { SweepError, type SweepErrorCode } from './errors';

export const TIMEOUT_MS = 6_000;

export type Inbound =
  | { type: 'sweep.start'; jobId: number; request: SweepRequest }
  | { type: 'sweep.cancel'; jobId: number };

export type Outbound =
  | { type: 'sweep.cell'; jobId: number; index: number; cell: Cell }
  | { type: 'sweep.progress'; jobId: number; done: number; total: number }
  | { type: 'sweep.done'; jobId: number }
  | { type: 'sweep.cancelled'; jobId: number }
  | { type: 'sweep.timeout'; jobId: number }
  | { type: 'sweep.error'; jobId: number; code: SweepErrorCode };

const aborted = new Map<number, 'cancel' | 'timeout'>();
const running = new Set<number>();

interface WorkerScope {
  postMessage(m: unknown): void;
  addEventListener(type: 'message', fn: (e: MessageEvent) => void): void;
}

const workerScope = (): WorkerScope | null =>
  typeof self === 'undefined' ? null : (self as unknown as WorkerScope);

let sink: (m: Outbound) => void = (m) => {
  workerScope()?.postMessage(m);
};
export function setSink(fn: (m: Outbound) => void) { sink = fn; }
const post = (m: Outbound) => sink(m);

// A macrotask hop that fake timers cannot exhaust: MessageChannel is not a
// timer, so vi.useFakeTimers() leaves the queue yielding in real time.
const yieldToQueue = () => new Promise<void>((resolve) => {
  const channel = new MessageChannel();
  channel.port1.onmessage = () => {
    channel.port1.close();
    channel.port2.close();
    resolve();
  };
  channel.port2.postMessage(null);
});

export function isInbound(v: unknown): v is Inbound {
  if (typeof v !== 'object' || v === null) return false;
  const m = v as Record<string, unknown>;
  if (typeof m.jobId !== 'number') return false;
  if (m.type === 'sweep.cancel') return true;
  if (m.type !== 'sweep.start') return false;
  const r = m.request as Record<string, unknown> | undefined;
  return !!r && typeof r.entry === 'number' && Array.isArray(r.stops) && Array.isArray(r.targets);
}

export async function runJob(jobId: number, request: SweepRequest) {
  if (running.has(jobId)) return;          // double-start guard
  running.add(jobId);
  aborted.delete(jobId);

  // Polling watchdog: Date.now() is what fake timers advance, so
  // advanceTimersByTimeAsync(TIMEOUT_MS) still trips it without a real timer.
  const watchdog = (async () => {
    const started = Date.now();
    while (running.has(jobId)) {
      await yieldToQueue();
      if (Date.now() - started >= TIMEOUT_MS && !aborted.has(jobId)) {
        aborted.set(jobId, 'timeout');
        post({ type: 'sweep.timeout', jobId });
        return;
      }
    }
  })();

  try {
    validateSweepRequest(request);

    const input = {
      entry: minor(request.entry),
      unitScale: request.unitScale,
      costBps: request.costBps,
      direction: request.direction,
      winRate: request.winRate,
    };

    let index = 0;
    for (const cell of sweepGrid(input, request.stops.map(minor), request.targets.map(minor))) {
      const reason = aborted.get(jobId);
      if (reason) {
        // Timeout already posted by the watchdog; only cancel reports itself.
        if (reason === 'cancel') post({ type: 'sweep.cancelled', jobId });
        return;
      }
      post({ type: 'sweep.cell', jobId, index: index++, cell });
      if (index % request.targets.length === 0) {
        post({ type: 'sweep.progress', jobId, done: index,
               total: request.stops.length * request.targets.length });
        // A stall is what makes the timeout reachable in a test; it also
        // yields the queue on the default path. It polls the clock so an
        // abort is honoured without waiting out the full delay.
        if (request.delayMs !== undefined) {
          const until = Date.now() + request.delayMs;
          while (Date.now() < until && !aborted.has(jobId)) await yieldToQueue();
        } else {
          await yieldToQueue();
        }
      }
    }

    // A watchdog that fired during the final yield must win over done.
    if (aborted.get(jobId) === 'timeout') return;
    post({ type: 'sweep.done', jobId });
  } catch (err) {
    const code = err instanceof SweepError ? err.code : 'bad-input';
    post({ type: 'sweep.error', jobId, code });
  } finally {
    running.delete(jobId);
    aborted.delete(jobId);
    void watchdog;
  }
}

export function handleInbound(msg: unknown) {
  if (!isInbound(msg)) return;
  if (msg.type === 'sweep.cancel') {
    if (running.has(msg.jobId)) aborted.set(msg.jobId, 'cancel');
    return;
  }
  void runJob(msg.jobId, msg.request);
}

workerScope()?.addEventListener('message', (e: MessageEvent) => {
  handleInbound(e.data);
});
