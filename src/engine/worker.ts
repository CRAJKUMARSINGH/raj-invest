/// <reference lib="webworker" />
import { runBacktest } from './backtest';
import type { BacktestConfig, BacktestResult } from './backtest';
import type { Bar } from './types';

export type WorkerRequest =
  | { readonly type: 'run'; readonly id: string; readonly candles: readonly Bar[]; readonly config: BacktestConfig }
  | { readonly type: 'cancel'; readonly id: string };

export type WorkerResponse =
  | { readonly type: 'progress'; readonly id: string; readonly done: number; readonly total: number }
  | { readonly type: 'done'; readonly id: string; readonly result: BacktestResult }
  | { readonly type: 'error'; readonly id: string; readonly message: string };

const cancelled = new Set<string>();
const post = (m: WorkerResponse) => (self as unknown as Worker).postMessage(m);

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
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
