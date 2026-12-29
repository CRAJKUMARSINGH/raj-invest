import { expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { sweepCells } from '../fixtures/sweep';

/** axe assertion shared by every spec. */
export async function axeCheck(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

/** Deterministic candle series for the chart specs. */
export function candleSeries(n = 60) {
  const bars = [];
  let price = 5000;
  for (let i = 0; i < n; i++) {
    const drift = ((i * 37) % 11) - 5;
    const open = price;
    const close = price + drift * 2;
    bars.push({
      t: 1_700_000_000_000 + i * 60_000,
      o: open, h: Math.max(open, close) + 3, l: Math.min(open, close) - 3, c: close,
      v: 1000 + (i % 7) * 100,
    });
    price = close;
  }
  return bars;
}

/** Intercept the candles endpoint with the deterministic series. */
export async function stubCandles(page: Page) {
  await page.route('**/api/candles*', (route) =>
    route.fulfill({ json: { bars: candleSeries() } }));
}

/** Same shape, different series — the visual signature must notice. */
export async function stubCandlesAlt(page: Page) {
  await page.route('**/api/candles*', (route) =>
    route.fulfill({ json: { bars: candleSeries().map((b, i) => ({
      ...b, c: b.c + (i % 3) * 9, h: b.h + 9, l: b.l - 9,
    })) } }));
}

/** Happy path: streams the fixture cells, then done. */
export async function stubSweep(page: Page) {
  const cells = sweepCells();
  await page.addInitScript((cellsJson) => {
    const cells = JSON.parse(cellsJson);
    class SweepWorker {
      listeners: ((e: MessageEvent) => void)[] = [];
      addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
      postMessage(m: { jobId: number }) {
        const emit = (d: unknown) =>
          this.listeners.forEach((f) => f({ data: d } as MessageEvent));
        cells.forEach((cell: unknown, index: number) =>
          emit({ type: 'sweep.cell', jobId: m.jobId, index, cell }));
        emit({ type: 'sweep.progress', jobId: m.jobId,
               done: cells.length, total: cells.length });
        emit({ type: 'sweep.done', jobId: m.jobId });
      }
      terminate() {}
    }
    // @ts-expect-error test shim
    window.Worker = SweepWorker;
  }, JSON.stringify(cells));
}

/** Every cell below break-even: the "nothing clears" state. */
export async function stubSweepAllNegative(page: Page) {
  const cells = sweepCells().map((c) => ({ ...c, ev: -0.4, belowBreakeven: true, marginal: false }));
  await page.addInitScript((cellsJson) => {
    const cells = JSON.parse(cellsJson);
    class SweepWorker {
      listeners: ((e: MessageEvent) => void)[] = [];
      addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
      postMessage(m: { jobId: number }) {
        const emit = (d: unknown) =>
          this.listeners.forEach((f) => f({ data: d } as MessageEvent));
        cells.forEach((cell: unknown, index: number) =>
          emit({ type: 'sweep.cell', jobId: m.jobId, index, cell }));
        emit({ type: 'sweep.done', jobId: m.jobId });
      }
      terminate() {}
    }
    // @ts-expect-error test shim
    window.Worker = SweepWorker;
  }, JSON.stringify(cells));
}

/** Hangs forever: emits nothing, so only the watchdogs can rescue it. */
export async function stubSweepHang(page: Page) {
  await page.addInitScript(() => {
    class HangWorker {
      listeners: ((e: MessageEvent) => void)[] = [];
      addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
      postMessage() {}
      terminate() {}
    }
    // @ts-expect-error test shim
    window.Worker = HangWorker;
  });
}

/** Emits one cell, then a coded error. */
export async function stubSweepError(page: Page, code: string) {
  await page.addInitScript((errorCode: string) => {
    class ErrorWorker {
      listeners: ((e: MessageEvent) => void)[] = [];
      addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
      postMessage(m: { jobId: number }) {
        const emit = (d: unknown) =>
          this.listeners.forEach((f) => f({ data: d } as MessageEvent));
        emit({ type: 'sweep.cell', jobId: m.jobId, index: 0,
               cell: { ev: -0.1, stop: 4850, target: 5450, rewardRisk: 1,
                       breakeven: 0.5, belowBreakeven: true, marginal: false } });
        emit({ type: 'sweep.error', jobId: m.jobId, code: errorCode });
      }
      terminate() {}
    }
    // @ts-expect-error test shim
    window.Worker = ErrorWorker;
  }, code);
}
