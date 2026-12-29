import { runBacktest } from './backtest';
import type { BacktestConfig, BacktestResult, Candle } from './backtest';

export type BacktestWorkerRequest =
  | { readonly type: 'run'; readonly id: string; readonly candles: readonly Candle[]; readonly config: BacktestConfig }
  | { readonly type: 'cancel'; readonly id: string };

export type BacktestWorkerResponse =
  | { readonly type: 'progress'; readonly id: string; readonly done: number; readonly total: number }
  | { readonly type: 'done'; readonly id: string; readonly result: BacktestResult }
  | { readonly type: 'error'; readonly id: string; readonly message: string };

const cancelled = new Set<string>();

// Only attach inside a real worker scope — `importScripts` exists on workers
// and `window` does not. Importing this module on the main thread (or in
// node tests) must be side-effect free.
const g = globalThis as {
  self?: unknown; window?: unknown; importScripts?: unknown;
};
const isWorker = typeof g.self !== 'undefined'
  && typeof g.window === 'undefined'
  && typeof g.importScripts === 'function';

if (isWorker) {
  const scope = self as unknown as Worker;
  const post = (m: BacktestWorkerResponse) => scope.postMessage(m);

  scope.onmessage = (event: MessageEvent<BacktestWorkerRequest>) => {
    const msg = event.data;

    if (msg.type === 'cancel') {
      cancelled.add(msg.id);
      return;
    }

    try {
      const result = runBacktest(msg.candles, msg.config, {
        shouldCancel: () => cancelled.has(msg.id),
        onProgress: (done, total) => post({ type: 'progress', id: msg.id, done, total }),
      });
      post({ type: 'done', id: msg.id, result });
    } catch (err) {
      post({ type: 'error', id: msg.id, message: (err as Error).message });
    } finally {
      cancelled.delete(msg.id);
    }
  };
}
