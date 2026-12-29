import type { Page } from '@playwright/test';

/** The canonical grid: entry 50.00, five stops below, five targets above. */
export const sweepRequest = {
  entry: 5000,
  unitScale: 1,
  costBps: 20,
  direction: 'long' as const,
  winRate: 0.41,
  stops: [4900, 4850, 4800, 4750, 4700],
  targets: [5100, 5200, 5300, 5400, 5500],
};

/** Deterministic cells, row-major. Negative at wide stops, positive at far targets. */
export function sweepCells() {
  const cells = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const rewardRisk = (col + 1) / (5 - row);
      const ev = sweepRequest.winRate * rewardRisk - (1 - sweepRequest.winRate);
      const breakeven = 1 / (1 + rewardRisk);
      cells.push({
        stop: sweepRequest.stops[row],
        target: sweepRequest.targets[col],
        rewardRisk, ev, breakeven,
        belowBreakeven: ev < -0.005,
        marginal: Math.abs(ev) <= 0.005,
      });
    }
  }
  return cells;
}

/** The three known-clearing indices, so specs can assert tone without maths. */
export const CLEARING = [9, 14, 19, 24];
export const BELOW = [0, 1, 2, 5, 6];

/** Happy path: streams cells, then done. */
export async function stubSweep(page: Page) {
  await page.addInitScript((cells) => {
    class SweepWorker {
      listeners: ((e: MessageEvent) => void)[] = [];
      addEventListener(_: string, fn: (e: MessageEvent) => void) { this.listeners.push(fn); }
      postMessage(m: { jobId: number }) {
        const emit = (d: unknown) => this.listeners.forEach((f) => f({ data: d } as MessageEvent));
        cells.forEach((cell: unknown, index: number) =>
          emit({ type: 'sweep.cell', jobId: m.jobId, index, cell }));
        emit({ type: 'sweep.progress', jobId: m.jobId, done: cells.length, total: cells.length });
        emit({ type: 'sweep.done', jobId: m.jobId });
      }
      terminate() {}
    }
    // @ts-expect-error test shim
    window.Worker = SweepWorker;
  }, sweepCells());
}

export async function seedLevels(page: Page) {
  await page.getByLabel('Entry').fill('50.00');
  await page.getByLabel('Stop').fill('48.50');
  await page.getByLabel('Target').fill('54.50');
}
